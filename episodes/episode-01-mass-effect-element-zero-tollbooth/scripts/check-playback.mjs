import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { openBrowser } from "@remotion/renderer";

// Run against Studio, not the render server: rendering deliberately uses a manual loop.
const url = process.argv[2] ?? "http://localhost:3000/VectorAudit";
const baseline = process.argv.includes("--baseline");
const browser = await openBrowser("chrome", {
  browserExecutable: process.env.BROWSER_EXECUTABLE || undefined,
  chromiumOptions: { gl: "angle" },
});

try {
  // This browser interface is supplied by the pinned Remotion renderer version.
  const page = await browser.newPage({
    context: () => null,
    logLevel: "error",
    indent: false,
    pageIndex: 0,
    onBrowserLog: null,
    onLog: () => {},
  });
  await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1 });
  await page.goto({ url, timeout: 30_000 });
  await page.evaluate(async () => {
    const deadline = performance.now() + 30_000;
    while (
      !document.querySelector('button[aria-label="Play"]') ||
      !document.querySelector("canvas")
    ) {
      if (performance.now() > deadline)
        throw new Error("Studio did not load the composition");
      await new Promise(requestAnimationFrame);
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
    const canvas = document.querySelector("canvas");
    const gl = canvas.getContext("webgl2");
    if (!gl) throw new Error("The composition must have a WebGL2 canvas");
    const debug = gl.getExtension("WEBGL_debug_renderer_info");
    window.__playbackCheck = {
      draws: 0,
      frames: [],
      renderer: debug
        ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)
        : "unknown",
      resolution: [canvas.width, canvas.height],
    };
    for (const name of [
      "drawElements",
      "drawArrays",
      "drawElementsInstanced",
      "drawArraysInstanced",
    ]) {
      const original = gl[name].bind(gl);
      gl[name] = (...args) => {
        window.__playbackCheck.draws++;
        return original(...args);
      };
    }
  });

  const idleDraws = await page.evaluate(async () => {
    window.__playbackCheck.draws = 0;
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return window.__playbackCheck.draws;
  });
  console.log(JSON.stringify({ idleDraws }));
  if (!baseline)
    assert.equal(
      idleDraws,
      0,
      "Paused playback must stop submitting WebGL draws",
    );

  const hashes = [];
  const seekDraws = [];
  for (const frame of [0, 89, 90, 900, 1799, 0]) {
    const result = await page.evaluate(async (target) => {
      const state = window.__playbackCheck;
      state.draws = 0;
      window.remotion_setFrame(target, "VectorAudit", 0);
      const deadline = performance.now() + 5000;
      while (
        ![...document.querySelectorAll("span")].some(
          (el) => el.textContent === `FRM_${String(target).padStart(4, "0")}`,
        )
      ) {
        if (performance.now() > deadline)
          throw new Error(`Seek failed: ${target}`);
        await new Promise(requestAnimationFrame);
      }
      await new Promise((resolve) => setTimeout(resolve, 150));
      const rect = document.querySelector("canvas").getBoundingClientRect();
      return {
        draws: state.draws,
        clip: {
          x: rect.x + rect.width * 0.2,
          y: rect.y + rect.height * 0.35,
          width: rect.width * 0.6,
          height: rect.height * 0.3,
          scale: 1,
        },
      };
    }, frame);
    const {
      value: { data },
    } = await page
      ._client()
      .send("Page.captureScreenshot", { format: "png", clip: result.clip });
    hashes.push(
      createHash("sha256").update(Buffer.from(data, "base64")).digest("hex"),
    );
    seekDraws.push(result.draws);
    if (hashes.length > 1)
      assert.ok(
        result.draws > 0,
        `Seeking to frame ${frame} must redraw the scene`,
      );
  }
  assert.equal(
    hashes[0],
    hashes.at(-1),
    "Seeking back to frame 0 must reproduce the same geometry",
  );
  assert.notEqual(
    hashes[0],
    hashes[3],
    "The 3D viewport must animate, not freeze while the HUD advances",
  );

  const playback = await page.evaluate(async () => {
    const state = window.__playbackCheck;
    const label = [...document.querySelectorAll("span")].find((el) =>
      /^FRM_/.test(el.textContent),
    );
    const observer = new MutationObserver(() =>
      state.frames.push({
        time: performance.now(),
        frame: Number(label.textContent.slice(4)),
      }),
    );
    observer.observe(label, {
      subtree: true,
      childList: true,
      characterData: true,
    });
    state.draws = 0;
    document.querySelector('button[aria-label="Play"]').click();
    await new Promise((resolve) => setTimeout(resolve, 6000));
    document.querySelector('button[aria-label="Pause"]').click();
    observer.disconnect();
    const elapsed = (state.frames.at(-1).time - state.frames[0].time) / 1000;
    const result = {
      renderer: state.renderer,
      resolution: state.resolution,
      elapsed,
      frameUpdates: state.frames.length,
      effectiveFps: (state.frames.length - 1) / elapsed,
      drawCalls: state.draws,
      drawsPerUpdate: state.draws / state.frames.length,
    };
    // Allow the final frame to settle, then ensure pause stops the loop again.
    await new Promise((resolve) => setTimeout(resolve, 150));
    state.draws = 0;
    await new Promise((resolve) => setTimeout(resolve, 500));
    return { ...result, drawsAfterPause: state.draws };
  });
  const drawsPerScene = Math.min(...seekDraws.filter((draws) => draws > 0));
  console.log(
    JSON.stringify(
      { seekFrames: [0, 89, 90, 900, 1799, 0], drawsPerScene, playback },
      null,
      2,
    ),
  );
  assert.ok(
    playback.effectiveFps >= 27,
    "Preview must deliver at least 90% of its 30fps target on this machine",
  );
  if (!baseline) {
    assert.ok(
      playback.drawsPerUpdate <= drawsPerScene * 1.25,
      "Playback must not render duplicate scenes between video frames",
    );
    assert.equal(
      playback.drawsAfterPause,
      0,
      "Pausing after playback must stop the loop",
    );
  }
  console.log(
    baseline
      ? "Baseline measured (continuous rendering allowed)"
      : "Playback checks passed",
  );
} finally {
  await browser.close({ silent: true });
}

import { spawnSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const node = process.execPath;
const remotion = path.join(here, "node_modules", ".bin", process.platform === "win32" ? "remotion.cmd" : "remotion");

const run = (command, args, label) => {
  console.log(`\n== ${label} ==`);
  const result = spawnSync(command, args, {
    cwd: here,
    stdio: "inherit",
    shell: process.platform === "win32" && command.toLowerCase().endsWith(".cmd"),
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${label} failed with exit code ${result.status}.`);
};

await mkdir(path.join(here, "out"), { recursive: true });
run(node, ["scripts/generate-assets.mjs"], "6b/6c — free TTS and local word timestamps");
run(remotion, ["still", "VectorAudit", "out/f-000.png", "--frame=0"], "7 — frame 0 still");
run(remotion, ["still", "VectorAudit", "out/f-900.png", "--frame=900"], "7 — midpoint still");
run(remotion, ["still", "VectorAudit", "out/f-1799.png", "--frame=1799"], "7 — final still");
run(node, ["scripts/vision-qa.mjs"], "7 — free Vision QA gate");
run(remotion, ["render", "VectorAudit", "out/vector-audit.mp4", "--codec=h264"], "7 — H.264 render after QA pass");
console.log("\nEpisode build complete: out/vector-audit.mp4");

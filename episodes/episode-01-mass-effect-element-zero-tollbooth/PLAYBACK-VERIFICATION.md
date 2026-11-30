# Episode 01 playback verification

Verified on 2026-11-30, Windows, Node 26.13.1, Intel Iris Xe through ANGLE/D3D11, device pixel ratio 1. The composition remains 1080 x 1920, 1800 frames, 30 fps.

## Root cause and change

The live `ThreeCanvas` inherited React Three Fiber's continuous render loop. It redrew the unchanged scene at display refresh rate, including while paused. Each scene requires 12 WebGL draw calls; at 60 Hz the paused composition submitted 720 calls per second. The video clock only changes the scene 30 times per second. This extra GPU submission is unnecessary preview work, not an MP4 decoding problem.

Set `frameloop="demand"`. Frame-derived props already invalidate the scene when it changes. Seeking, playback, and prop updates therefore still redraw it; pausing stops GPU submission. Remotion already overrides this prop with its manual `never` loop during export, so export scheduling is unchanged. See the [Remotion ThreeCanvas documentation](https://www.remotion.dev/docs/three-canvas) and [React Three Fiber performance documentation](https://r3f.docs.pmnd.rs/advanced/scaling-performance).

No geometry simplification, lower pixel ratio, antialiasing reduction, timing change, caption edit, or narration regeneration was used. The pre-existing `makeDefault` prop on the intrinsic `perspectiveCamera` caused TS2322 and was removed to permit type checking. It was an inert property on the Three.js object, rather than a supported camera-selection prop; rendered stills remain byte-identical. Wiring a different active camera would change the episode's framing and is outside this playback fix.

## Reproduction and playback checks

From this episode directory:

```powershell
npm.cmd run dev -- --port=3100 --no-open
# In another terminal, without a render running:
npm.cmd run test:playback -- http://localhost:3100/VectorAudit
```

The regression command was run against the original continuous loop and failed with `720 !== 0` at `Paused playback must stop submitting WebGL draws`. A diagnostic run with `--baseline` collected playback numbers without enforcing the idle/draw-budget assertions. The fixed version passed the normal command, including after the final regression assertions were added.

Sequential baseline/fixed measurements using the same renderer, viewport, and six-second playback window:

| Measurement | Continuous baseline | Demand rendering |
| --- | ---: | ---: |
| Paused draw calls over 1 second | 636 | 0 |
| Playback draw calls per delivered frame update | 23.85 | 12.00 |
| Delivered frame updates per second | 27.73 | 28.68 |
| Draw calls in 0.5 seconds after pausing | 360 | 0 |

The GPU submission count per frame was reduced by about 50%. Frame-rate improvement is modest on this machine and varies with system load; this is not a claim that all remaining React/browser overhead has been eliminated. The final normal regression run delivered 28.37 fps, 12 measured calls per scene, and zero idle/post-pause calls.

The browser regression also seeks to frames `0, 89, 90, 900, 1799, 0`, checks actual GPU submission on each changed seek, verifies the 3D viewport changes at the midpoint, and compares screenshot hashes when returning to frame 0. During playback it enforces a draw budget derived from a single scene render, plus a 27 fps floor. A concurrent still-render trial fell to 22.91 fps and failed that floor; timing checks must run without competing renders. No performance threshold was relaxed to make that trial pass.

## Rendering and content preservation

Commands that passed:

```powershell
npm.cmd run lint
npm.cmd run build
node_modules\.bin\remotion.cmd still VectorAudit out/f-000.png --frame=0 --log=error
node_modules\.bin\remotion.cmd still VectorAudit out/f-900.png --frame=900 --log=error
node_modules\.bin\remotion.cmd still VectorAudit out/f-1799.png --frame=1799 --log=error
git diff --check
```

`lint` runs both ESLint and TypeScript. All three final PNGs exactly match the original local project's previously rendered PNGs:

| Frame | SHA-256 (before and after) |
| --- | --- |
| 0 | `173d69e8dbfad53b074258a8512c428097fdeff9496a7188433ea6c3ec00615e` |
| 900 | `656d5555a8e4a820db80883eb8c889d7ea19c0205b2aa2f08d027443dbc91535` |
| 1799 | `29e4eced6f18240db12d87dcc2f321ebbf5ef672b763a6e5f702607e73c93b87` |

For each PNG, a Pillow pixel count found exactly 248400 pixels of RGB `(7,13,10)` in the top 230 rows and 311040 pixels of that same color in the bottom 288 rows. Every pixel in both safe bands is the required void background. Manual inspection also confirmed the visible wireframe, captions, and HUD. The runtime source contains no `useFrame()`, `Math.random()`, `Date.now()`, `setTimeout()`, or temporary debug instrumentation.

The original MP4 was checked independently:

```powershell
ffprobe -v error -show_entries stream=codec_name,profile,pix_fmt,width,height,r_frame_rate,avg_frame_rate,duration,nb_frames,bit_rate -show_entries format=duration,size,bit_rate -of json <original-episode>/out/vector-audit.mp4
ffmpeg -hide_banner -benchmark -v info -i <original-episode>/out/vector-audit.mp4 -f null -
```

It contains 1800 H.264 High-profile frames at 1080 x 1920 / 30 fps, AAC audio, and 60.011 seconds of container duration. Full decode completed in 2.159 seconds (834 fps / 27.8x realtime), with no decode error. A muted browser-native video check over 12.0014 seconds decoded 360 frames, dropped zero, advanced 11.9622 seconds, and reported no media error. One `waiting` event occurred during the initial seek/start. These measurements rule out decoding as the observed machine's bottleneck; they are not universal device-compatibility guarantees.

## Remaining limitations

- Fresh `node scripts/vision-qa.mjs` runs rejected the safe bands twice, despite byte-identical images and the full pixel counts above. Both responses marked the hook legible and the wireframe unclipped. The older, local `out/vision-qa.json` had approved those exact pixels. The new responses are preserved locally in `out/vision-qa-rejected.json` and `out/vision-qa.json`, and the prior approval in `out/vision-qa-original.json`. This is an inconsistent external vision judgment; the gate was not bypassed or weakened. No fresh final MP4 render was attempted after rejection. The original final MP4 is unchanged.
- The complete TTS/transcription/build pipeline was not rerun because that would regenerate episode content. The existing narration and captions were preserved. Verification used the existing installed dependencies; a clean `npm ci` was not exercised.
- Preview performance was measured on one GPU/browser setup. Lower-powered hardware, higher device pixel ratios, background work, and software WebGL can still reduce playback rate. The regression harness uses the pinned Remotion browser interface and should be reviewed when upgrading Remotion.
- `origin/main` initially contained only LICENSE. Commit `ee86611` imports the existing local episode as a baseline; the following commit contains the focused fix, test, and this report. Untracked root PRD/specification documents, dependencies, caches, build output, and the rendered output directory were not added to the PR.

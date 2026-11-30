# Episode 01 — Mass Effect: The Element Zero Tollbooth

This is the first renderable `vector-audit` episode. It follows the root `PROMPT.md` and locked `design.md` tokens. The episode keeps the requested title and tollbooth metaphor, while the narration makes clear that Mass Relays do not charge a literal fare.

## Build

Requirements: Node.js 20.19+, FFmpeg, an OpenRouter API key in `OPENROUTER_API_KEY`, and the local Whisper.cpp model cache (downloaded by the build script on first run).

```powershell
npm.cmd run build:episode
```

The ordered pipeline generates free TTS, converts the MP3 to 44.1 kHz, creates word timestamps with local Whisper.cpp `medium.en`, renders stills at frames 0/900/1799, runs the free OpenRouter vision gate, and renders H.264 only when the gate returns `{"pass":true}`.

The output is `out/vector-audit.mp4`. Episode source files and the machine-readable packet are beside this README. Set `OPENROUTER_API_KEY` in the shell before building; it is never written into this folder.

## Preview playback checks

Start Studio with `npm.cmd run dev -- --port=3100 --no-open`, then run this in another terminal:

```powershell
npm.cmd run test:playback -- http://localhost:3100/VectorAudit
```

The browser check measures actual WebGL draws, verifies that pause stops rendering, seeks across a cut and back to frame 0, compares viewport screenshots for animation and determinism, and checks six seconds of playback. It expects at least 27 delivered frames per second on the test machine; run it without simultaneous renders or other heavy work. Set `BROWSER_EXECUTABLE` to use an existing Chromium installation, or let Remotion use its headless browser. `--baseline` allows continuous drawing solely for collecting before/after measurements.

The canvas renders on demand from frame-derived props. Geometry, antialiasing, pixel ratio, episode timing, captions, and narration retain their original settings. See [PLAYBACK-VERIFICATION.md](PLAYBACK-VERIFICATION.md) for measurements and the remaining Vision QA limitation.

## Why the argument is refined

Citadel Credits are described as the primary monetary unit in the Mass Effect 3 manual. The game codex describes Eezo's mass-changing effect and the relays as transit technology far beyond living species. The episode therefore treats credits as the exchange layer, Eezo as a scarce capability input, and relay engineering as the infrastructure bottleneck. “Tollbooth” is a metaphor for strategic dependence, not a fee paid per jump.

Sources: [Mass Effect Codex: Technology](https://masseffect.fandom.com/wiki/Codex/Technology) · [Mass Effect 3 manual](https://eaassets-a.akamaihd.net/eahelp/manuals/mass-effect-3-manuals_PC.pdf).

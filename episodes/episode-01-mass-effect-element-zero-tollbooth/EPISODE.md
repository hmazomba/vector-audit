# 🎬 VECTOR-AUDIT // MASS EFFECT — The Element Zero Standard

**Episode title:** EPISODE 01 // MASS EFFECT — The Element Zero Tollbooth

## Part 1 — Argument Lock

```json
{
  "one_idea": "Citadel Credits are a valid exchange currency, but Eezo scarcity and the irreproducible Mass Relay network set the real ceiling on interstellar mobility.",
  "open_loop": "If Eezo can be mined, why can't any species build a Mass Relay?",
  "tension_gap": "Viewers treat Credits as the underlying wealth and relays as free public roads; the real constraint is scarce Eezo plus network technology no current species can reproduce."
}
```

**Argument refinement:** the requested title and tollbooth metaphor remain. The script does not say Citadel Credits are worthless or that a fare is collected. The Mass Effect 3 manual calls Credits the primary monetary unit; the game codex describes Eezo's mass-changing effect and the relay network as technology beyond living species. See [the episode README](README.md#why-the-argument-is-refined).

## Part 2 — Locked Direction Spec

- **Geometry grammar:** three nested counter-rotating `<torusGeometry>` rings frame a distinct `#FF5E1A` Eezo core on an axial transit vector. The constrained 1.5% pinch communicates the bottleneck without overwhelming the core. The closing shot returns to the opening camera pose.
- **Motion:** `cubic-bezier(0.22,1,0.36,1)`; 0.3s atomic unit; 60ms/2f HUD hierarchy; hard or match cuts every 90f; no crossfades or fade-from-black.
- **Palette:** `#070D0A` void; `#16E06B` phosphor edges; `#D2DCE2` frosted slate; `#FF5E1A` scarcity; `#E2F7EB` telemetry.
- **Hierarchy:** HERO = relay rings and Eezo; SUPPORT = seeded transit packets and ledger state; TEXTURE = grid, registration crosses, and CRT scanlines.
- **Safe area:** top 230px and bottom 288px clear; center 80% width reserved for content.

## Part 3 — Timed Script

127 words total for 60s (`round(60 × 2.3 × 0.92) = 127`). Per-beat counts are calculated from whitespace-delimited narration tokens.

- **[00:00–00:03] Hook — 7 words:** Eezo is mineable. Why no homebuilt relays?
- **[00:03–00:06] Setup — 6 words:** A deposit cannot copy a shortcut.
- **[00:06–00:20] Metric — 40 words:** Element Zero is rare. It forms when supernova energy strikes solid matter. Deposits must be mined and refined before sale. Electricity makes Eezo alter mass. Drive cores use that field for FTL; biotics need Eezo too. Refined material becomes capability.
- **[00:20–00:45] Mechanism — 42 words:** Mass Relays fling ships across distant systems faster than ordinary FTL. Reapers built them; modern species use them, but cannot reproduce the design. More Eezo improves ships, not relay engineering. Nobody pays a fare. Tollbooth means strategic dependence on the inherited shortcut.
- **[00:45–00:52] Payoff — 18 words:** That answers it: eezo supplies capability; missing engineering blocks homebuilt relays. The monopoly is infrastructure, not a fee.
- **[00:52–01:00] Loop / CTA — 14 words:** Citadel Credits still buy goods. Eezo buys capability. Relays buy reach. Re-run the audit.

The frame-0 HUD hook is `EEZO IS MINEABLE. RELAYS AREN'T.` The opening question stays unanswered until the payoff. One analogy only: tollbooth as dependence, with the literal-fee distinction made explicit.

## Part 4 — Storyboard & Procedural Visual Manifest

The 20-shot, exact-frame JSON is [`storyboard.json`](storyboard.json). Each cut is 90 frames (3s at 30fps); camera position and FOV interpolate per shot. BPM lock is omitted because this episode has no beat track.

| Shot | Frames | VO beat | Camera & wireframe action | Interrupt |
|---:|---:|---|---|---|
| 1 | 0–89 | Hook | Compact rings and lit core; opening camera pose | Frame-0 question |
| 2 | 90–179 | Setup | Left-offset match cut; packets move on axis | Input ≠ network |
| 3 | 180–269 | Metric | Core edges sharpen | Rare Eezo |
| 4 | 270–359 | Metric | Small drift; constrained pulse | Eezo origin |
| 5 | 360–449 | Metric | Shallow right angle; field passes through core | Mass effect |
| 6 | 450–539 | Metric | Axial packets cross the ring silhouette | Drive cores / FTL |
| 7 | 540–629 | Metric / Mechanism | Alternating packet lanes | Biotics as another use |
| 8 | 630–719 | Mechanism | Centered resource-to-capability route | Refining value path |
| 9 | 720–809 | Mechanism | Full relay silhouette; route extends past core | Relay advantage |
| 10 | 810–899 | Mechanism | Right-offset cut; cadence changes | Ordinary FTL comparison |
| 11 | 900–989 | Mechanism | Wider view of inherited network | Reaper origin |
| 12 | 990–1079 | Mechanism | Eezo core holds center while rings turn | Operation ≠ reproduction |
| 13 | 1080–1169 | Mechanism | More packets; no new ring appears | More Eezo ≠ new relay |
| 14 | 1170–1259 | Mechanism | Uncluttered assembly and open axis | No fare collected |
| 15 | 1260–1349 | Mechanism / Payoff | Rings align around core | Tollbooth metaphor |
| 16 | 1350–1439 | Payoff | Stable relay silhouette | Engineering bottleneck |
| 17 | 1440–1529 | Payoff | Currency and infrastructure labels separate | Credits are real currency |
| 18 | 1530–1619 | Payoff / Loop | Core detail; return to opening pose begins | Close open loop |
| 19 | 1620–1709 | Loop / CTA | Camera returns toward opening | Eezo / relay value contrast |
| 20 | 1710–1799 | Loop / CTA | Opening pose and headline restored | Match-cut loop |

**Procedural assets:** Three.js primitives only: nested tori, a clear Eezo octahedron, axial vector, deterministic `instancedMesh` packets, and `<gridHelper>`. No `.gltf` assets or paid generation. Animation is derived from `useCurrentFrame()`; no `useFrame`, `Math.random`, `Date.now`, or `setTimeout`.

**Audio:** TTS primary `fish-audio/s2.1-pro-free:free`, fallback `deepgram/flux-tts:free`; MP3 normalized to 44.1kHz. Captions use local `whisper.cpp medium.en` token timestamps and 1–3 word karaoke pages. No hand-guessed timings. See [`audio-manifest.json`](audio-manifest.json) after generation.

**Remotion component:** [`src/VectorAuditTerminal.tsx`](src/VectorAuditTerminal.tsx), composition [`src/Root.tsx`](src/Root.tsx).

## Build and Vision QA

Run `npm.cmd run build:episode` from this folder. The command synthesizes and transcribes first, renders stills for frames 0/900/1799, requires a free OpenRouter Vision result of `{"pass":true}`, then renders H.264 at `out/vector-audit.mp4`.

- [x] Argument, direction, timed script, exact-frame storyboard
- [x] Hook visible at frame 0; safe-area layout; procedural geometry
- [x] Deterministic animation; no forbidden APIs or external models
- [x] Free TTS MP3 generated with `fish-audio/s2.1-pro-free:free`, normalized to 44.1kHz
- [x] Local `medium.en` word-level timings generated; 127 words mapped to script spelling and 123 non-overlapping 1–3 word caption pages (200–500ms)
- [x] Stills at frames 0/900/1799 passed free Vision QA (`out/vision-qa.json`)
- [x] H.264 MP4 rendered after QA pass: `out/vector-audit.mp4`, 1080×1920, 30fps, 60 seconds

**Rendered artifacts:** [`out/vector-audit.mp4`](out/vector-audit.mp4), [`out/vision-qa.json`](out/vision-qa.json), [`audio-manifest.json`](audio-manifest.json), and [`src/captions.json`](src/captions.json).

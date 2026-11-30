import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const episodeRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const apiKey = process.env.OPENROUTER_API_KEY;
if (!apiKey) throw new Error("OPENROUTER_API_KEY is required for the free Vision QA stage.");

const stills = [
  { frame: 0, path: "out/f-000.png" },
  { frame: 900, path: "out/f-900.png" },
  { frame: 1799, path: "out/f-1799.png" },
];
const content = [
  {
    type: "text",
    text: [
      "Audit these three ordered stills from one vertical 1080x1920 episode: frame 0, midpoint frame 900, and final frame 1799.",
      "Return one JSON object with pass (boolean), frame0_hook_legible (boolean), wireframe_visible_and_unclipped (boolean), top_230px_clear (boolean), bottom_288px_clear (boolean), and concise_notes (string).",
      "Pass only if frame 0 is non-black and the VECTOR-AUDIT hook is legible, green and orange wireframe geometry is visible and not clipped, and the top 230px and bottom 288px contain no text or graphics in all three frames.",
      "Ignore registration crosshairs only if they are outside those safe bands. Do not infer missing content.",
    ].join(" "),
  },
];

for (const still of stills) {
  const image = await readFile(path.join(episodeRoot, still.path));
  content.push({ type: "text", text: `Frame ${still.frame}:` });
  content.push({ type: "image_url", image_url: { url: `data:image/png;base64,${image.toString("base64")}` } });
}

const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    models: ["nvidia/nemotron-3.5-super-vl:free", "google/gemma-4-31b-it:free"],
    messages: [{ role: "user", content }],
    response_format: { type: "json_object" },
    temperature: 0,
  }),
});

if (!response.ok) {
  throw new Error(`Vision QA returned HTTP ${response.status}: ${await response.text()}`);
}
const payload = await response.json();
const rawContent = payload.choices?.[0]?.message?.content;
const result = JSON.parse(typeof rawContent === "string" ? rawContent : JSON.stringify(rawContent));
const qa = {
  ...result,
  model: payload.model ?? payload.choices?.[0]?.model ?? "OpenRouter model fallback",
  generationId: payload.id ?? "not-returned",
  frames: stills.map(({ frame }) => frame),
};

await mkdir(path.join(episodeRoot, "out"), { recursive: true });
await writeFile(path.join(episodeRoot, "out", "vision-qa.json"), `${JSON.stringify(qa, null, 2)}\n`);
console.log(JSON.stringify(qa, null, 2));
if (qa.pass !== true) {
  throw new Error("Vision QA did not return pass:true; final MP4 render is blocked.");
}

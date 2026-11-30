import { execFileSync } from "node:child_process";
import { access, mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(here, "public");
const whisperDir = path.join(here, ".cache", "whisper.cpp");
const apiKey = process.env.OPENROUTER_API_KEY;
const playbackRate = 1.03;

if (!apiKey) {
  throw new Error("OPENROUTER_API_KEY is required for the free TTS stage.");
}

const voiceover = JSON.parse(await readFile(path.join(here, "voiceover.json"), "utf8"));
const narration = voiceover.beats.map((beat) => beat.text).join(" ");
const sourceWords = narration.trim().split(/\s+/u);
if (sourceWords.length !== voiceover.targetWords) {
  throw new Error(`Voiceover has ${sourceWords.length} words; expected ${voiceover.targetWords}.`);
}

await mkdir(publicDir, { recursive: true });
const rawPath = path.join(publicDir, "voiceover.raw.mp3");
const normalizedPath = path.join(publicDir, "voiceover.normalized.mp3");
const outputPath = path.join(publicDir, "voiceover.mp3");
const wavPath = path.join(publicDir, "voiceover-16k.wav");
const modelDir = path.join(whisperDir, "models");
const manifestPath = path.join(here, "audio-manifest.json");

let existingManifest;
let existingCaptions;
try {
  existingManifest = JSON.parse(await readFile(manifestPath, "utf8"));
  existingCaptions = JSON.parse(await readFile(path.join(here, "src", "captions.json"), "utf8"));
} catch {
  existingManifest = undefined;
  existingCaptions = undefined;
}
const audioExists = async () => access(outputPath).then(() => true, () => false);
const captionsMatchSource = existingCaptions?.words?.length === sourceWords.length &&
  existingCaptions.words.every((word, index) => word.word === sourceWords[index]);
if (existingManifest?.sourceText === narration && existingManifest?.sampleRateHz === 44100 && existingManifest?.playbackRate === playbackRate && captionsMatchSource && await audioExists()) {
  console.log("Audio and word timestamps already match this script; reusing the generated assets.");
  process.exit(0);
}

const ttsModels = [
  { model: "fish-audio/s2.1-pro-free:free" },
  { model: "deepgram/flux-tts:free", voice: "flux-alexis-en" },
];
let generatedBy = existingManifest?.sourceText === narration ? existingManifest.ttsModel : undefined;
let generationId = existingManifest?.sourceText === narration ? existingManifest.generationId : undefined;
let contentType = existingManifest?.sourceText === narration ? existingManifest.responseContentType : undefined;
let lastError;

for (const candidate of generatedBy ? [] : ttsModels) {
  try {
    const response = await fetch("https://openrouter.ai/api/v1/audio/speech", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...candidate,
        input: narration,
        response_format: "mp3",
      }),
    });
    contentType = response.headers.get("content-type") ?? "";
    if (!response.ok) {
      throw new Error(`${candidate.model} returned HTTP ${response.status}: ${await response.text()}`);
    }
    if (!contentType.toLowerCase().includes("audio")) {
      throw new Error(`${candidate.model} returned non-audio content (${contentType}).`);
    }
    const audioBytes = Buffer.from(await response.arrayBuffer());
    if (audioBytes.byteLength <= 1024) {
      throw new Error(`${candidate.model} returned only ${audioBytes.byteLength} bytes.`);
    }
    await writeFile(rawPath, audioBytes);
    generatedBy = candidate.model;
    generationId = response.headers.get("x-generation-id") ?? "not-returned";
    console.log(`TTS ready: ${generatedBy}; ${audioBytes.byteLength} bytes.`);
    break;
  } catch (error) {
    lastError = error;
    console.warn(`TTS model failed (${candidate.model}); trying configured fallback.`);
  }
}

if (!generatedBy) {
  throw lastError ?? new Error("No TTS model succeeded.");
}

const rawAudioExists = await access(rawPath).then(() => true, () => false);
const existingAudioNeedsTempo = existingManifest?.sourceText === narration && existingManifest?.playbackRate !== playbackRate && await audioExists();
const audioToNormalize = rawAudioExists ? rawPath : existingAudioNeedsTempo ? outputPath : undefined;
if (audioToNormalize) {
  execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", audioToNormalize, "-vn", "-filter:a", `atempo=${playbackRate}`, "-ar", "44100", "-ac", "1", "-b:a", "128k", normalizedPath], { stdio: "inherit" });
  await rename(normalizedPath, outputPath);
  if (rawAudioExists) await unlink(rawPath);
}
const mediaInfo = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-select_streams", "a:0", "-show_entries", "stream=codec_name,sample_rate:format=duration", "-of", "json", outputPath], { encoding: "utf8" }));
const stream = mediaInfo.streams?.[0];
const durationSeconds = Number(mediaInfo.format?.duration);
if (stream?.codec_name !== "mp3" || stream?.sample_rate !== "44100") {
  throw new Error(`Normalized audio failed validation: ${JSON.stringify(stream)}`);
}
if (!Number.isFinite(durationSeconds) || durationSeconds > 60.05) {
  throw new Error(`Normalized audio is ${durationSeconds}s; it must fit inside the 60-second composition.`);
}

// Word timings come from local Whisper.cpp. No offsets are guessed by hand.
const { installWhisperCpp, downloadWhisperModel, transcribe, toCaptions } = await import("@remotion/install-whisper-cpp");
await installWhisperCpp({ to: whisperDir, version: "1.5.5", printOutput: true });
await mkdir(modelDir, { recursive: true });
await downloadWhisperModel({ model: "medium.en", folder: modelDir, printOutput: true });
execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", outputPath, "-ar", "16000", "-ac", "1", "-sample_fmt", "s16", wavPath], { stdio: "inherit" });
const whisperCppOutput = await transcribe({
  inputPath: wavPath,
  whisperPath: whisperDir,
  modelFolder: modelDir,
  whisperCppVersion: "1.5.5",
  model: "medium.en",
  tokenLevelTimestamps: true,
  language: "English",
  additionalArgs: ["--prompt", "Mass Effect, Element Zero, Eezo, Mass Relays, Citadel Credits, Reapers"],
  printOutput: true,
});
const { captions } = toCaptions({ whisperCppOutput });
const timedWords = captions
  .map((caption) => ({
    word: String(caption.text).trim(),
    startMs: caption.startMs,
    endMs: caption.endMs,
  }))
  .filter((caption) => caption.word.length > 0);
if (timedWords.length < 60 || timedWords.some((caption) => !Number.isFinite(caption.startMs) || !Number.isFinite(caption.endMs) || caption.endMs <= caption.startMs)) {
  throw new Error("Whisper returned incomplete or invalid word-level timestamps.");
}
if (timedWords.length !== sourceWords.length) {
  throw new Error(`Whisper returned ${timedWords.length} words for a ${sourceWords.length}-word script; refusing to guess a caption alignment.`);
}
timedWords.forEach((caption, index) => {
  caption.word = sourceWords[index];
});

const captionPages = [];
let currentPage = [];
let lastCaptionEndMs = 0;
const flushPage = () => {
  if (currentPage.length === 0) return;
  const startMs = Math.max(currentPage[0].startMs, lastCaptionEndMs);
  const endMs = Math.max(
    startMs + 200,
    Math.min(startMs + 500, currentPage[currentPage.length - 1].endMs),
  );
  captionPages.push({
    text: currentPage.map((word) => word.word).join(" "),
    startMs,
    endMs,
    wordCount: currentPage.length,
  });
  lastCaptionEndMs = endMs;
  currentPage = [];
};
for (const word of timedWords) {
  if (currentPage.length > 0) {
    const spanIfAdded = word.endMs - currentPage[0].startMs;
    if (currentPage.length >= 3 || spanIfAdded > 500) flushPage();
  }
  currentPage.push(word);
  const currentSpan = currentPage[currentPage.length - 1].endMs - currentPage[0].startMs;
  if (currentSpan >= 200 && currentSpan <= 500) flushPage();
}
flushPage();

await writeFile(path.join(here, "src", "captions.json"), `${JSON.stringify({ text: narration, model: "whisper.cpp medium.en", words: timedWords, pages: captionPages }, null, 2)}\n`);
await writeFile(manifestPath, `${JSON.stringify({
  sourceText: narration,
  ttsModel: generatedBy,
  fallback: "deepgram/flux-tts:free",
  generationId,
  responseContentType: contentType,
  responseFormat: "mp3",
  codec: stream.codec_name,
  sampleRateHz: Number(stream.sample_rate),
  playbackRate,
  durationSeconds,
  bytes: (await readFile(outputPath)).byteLength,
  transcription: { method: "local whisper.cpp", model: "medium.en", wordCount: timedWords.length, captionPageCount: captionPages.length },
}, null, 2)}\n`);
await unlink(wavPath);
console.log(`Audio normalized to 44.1 kHz MP3; ${timedWords.length} word timestamps saved.`);

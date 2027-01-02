import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, "..", "client", "public", "audios");

const tracks = [
  { file: "morning-meditation.wav", seconds: 12, freqs: [196, 247, 294] },
  { file: "breathing-techniques.wav", seconds: 12, freqs: [174, 220, 261] },
  { file: "evening-calm.wav", seconds: 12, freqs: [146, 185, 220] },
  { file: "positive-affirmations.wav", seconds: 12, freqs: [220, 277, 330] },
  { file: "nature-sounds.wav", seconds: 12, freqs: [164, 196, 246] },
  { file: "focus-music.wav", seconds: 12, freqs: [208, 262, 311] },
];

function writeWav(filePath, seconds, freqs) {
  const sampleRate = 8000;
  const numSamples = sampleRate * seconds;
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const fadeIn = Math.min(1, t / 0.4);
    const fadeOut = Math.min(1, (seconds - t) / 0.6);
    const envelope = fadeIn * fadeOut;
    const breath = 0.55 + 0.45 * Math.sin(2 * Math.PI * 0.12 * t);
    let sample = 0;
    for (const freq of freqs) {
      sample += Math.sin(2 * Math.PI * freq * t);
    }
    sample = (sample / freqs.length) * envelope * breath * 0.28;
    buffer.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(sample * 32767))), 44 + i * 2);
  }

  fs.writeFileSync(filePath, buffer);
}

fs.mkdirSync(outDir, { recursive: true });
for (const track of tracks) {
  writeWav(path.join(outDir, track.file), track.seconds, track.freqs);
}

console.log(`Wrote ${tracks.length} audio files to ${outDir}`);

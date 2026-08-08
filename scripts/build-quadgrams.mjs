// Quantizes the English quadgram corpus (practicalcryptography.com) into a
// compact binary asset consumed by the in-browser substitution solver.
//
// Layout: Uint8Array of length 26^4. Index = a*17576 + b*676 + c*26 + d.
// Each byte is a log10 probability linearly quantized into [0, 255]:
//   score = LO + (byte / 255) * (HI - LO)
// LO/HI are embedded in the first 16 bytes of the file as two float64s.
//
// Usage: node scripts/build-quadgrams.mjs

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "legacy", "01-substitution", "quadgrams.txt");

const lines = readFileSync(src, "utf8").split("\n");
const counts = new Float64Array(26 ** 4);
let total = 0;

for (const line of lines) {
  const [gram, countStr] = line.trim().split(/\s+/);
  if (!gram || gram.length !== 4) continue;
  const count = Number(countStr);
  let idx = 0;
  let ok = true;
  for (let i = 0; i < 4; i++) {
    const c = gram.charCodeAt(i) - 65;
    if (c < 0 || c > 25) { ok = false; break; }
    idx = idx * 26 + c;
  }
  if (!ok) continue;
  counts[idx] = count;
  total += count;
}

// Unseen quadgrams get a floor of log10(0.01 / total).
const floor = Math.log10(0.01 / total);
let hi = -Infinity;
const scores = new Float64Array(counts.length);
for (let i = 0; i < counts.length; i++) {
  scores[i] = counts[i] > 0 ? Math.log10(counts[i] / total) : floor;
  if (scores[i] > hi) hi = scores[i];
}
const lo = floor;

const bytes = new Uint8Array(16 + counts.length);
new DataView(bytes.buffer).setFloat64(0, lo, true);
new DataView(bytes.buffer).setFloat64(8, hi, true);
for (let i = 0; i < scores.length; i++) {
  bytes[16 + i] = Math.round(((scores[i] - lo) / (hi - lo)) * 255);
}

mkdirSync(join(root, "public"), { recursive: true });
writeFileSync(join(root, "public", "quadgrams.bin"), bytes);
console.log(
  `Wrote public/quadgrams.bin — ${bytes.length} bytes, lo=${lo.toFixed(4)}, hi=${hi.toFixed(4)}, total=${total}`
);

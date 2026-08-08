// Quadgram log-probability scorer. The corpus ships as a quantized binary
// (see scripts/build-quadgrams.mjs) and is fetched once, on demand.

export interface QuadgramModel {
  /** Dequantized log10 probabilities, indexed a*17576 + b*676 + c*26 + d. */
  scores: Float32Array;
}

export function parseQuadgramBinary(buffer: ArrayBuffer): QuadgramModel {
  const view = new DataView(buffer);
  const lo = view.getFloat64(0, true);
  const hi = view.getFloat64(8, true);
  const bytes = new Uint8Array(buffer, 16);
  const scores = new Float32Array(bytes.length);
  const scale = (hi - lo) / 255;
  for (let i = 0; i < bytes.length; i++) scores[i] = lo + bytes[i] * scale;
  return { scores };
}

let cached: Promise<QuadgramModel> | null = null;

/** Fetches and caches the quadgram model (works in window and worker scope). */
export function loadQuadgrams(baseUrl = ""): Promise<QuadgramModel> {
  if (!cached) {
    cached = fetch(`${baseUrl}/quadgrams.bin`)
      .then((r) => {
        if (!r.ok) throw new Error(`quadgrams.bin: HTTP ${r.status}`);
        return r.arrayBuffer();
      })
      .then(parseQuadgramBinary);
  }
  return cached;
}

/** Total quadgram log-probability of a letter-code sequence. Higher is better. */
export function quadgramScore(model: QuadgramModel, codes: number[]): number {
  if (codes.length < 4) return -Infinity;
  let score = 0;
  let idx = codes[0] * 676 + codes[1] * 26 + codes[2];
  for (let i = 3; i < codes.length; i++) {
    idx = (idx % 17576) * 26 + codes[i];
    score += model.scores[idx];
  }
  return score;
}

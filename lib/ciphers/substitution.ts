import { ALPHABET, restoreLayout, toCodes } from "../english";
import { QuadgramModel, quadgramScore } from "../quadgrams";

/** Validates a 26-letter substitution key (ciphertext alphabet for A–Z). */
export function normalizeKey(key: string): string {
  const k = key.toUpperCase().replace(/[^A-Z]/g, "");
  if (k.length !== 26 || new Set(k).size !== 26)
    throw new Error("Key must be a permutation of all 26 letters");
  return k;
}

export function substitutionEncrypt(text: string, key: string): string {
  const k = normalizeKey(key);
  const letters = toCodes(text)
    .map((c) => k[c])
    .join("");
  return restoreLayout(text, letters);
}

export function substitutionDecrypt(text: string, key: string): string {
  const k = normalizeKey(key);
  const inverse = new Array<string>(26);
  for (let i = 0; i < 26; i++) inverse[k.charCodeAt(i) - 65] = ALPHABET[i];
  const letters = toCodes(text)
    .map((c) => inverse[c])
    .join("");
  return restoreLayout(text, letters);
}

export interface SubstitutionBreakResult {
  key: string;
  plaintext: string;
  score: number;
  restarts: number;
  iterations: number;
}

/**
 * Hill-climbing quadgram attack on a monoalphabetic substitution cipher —
 * the same strategy as the original CS641 Python solver: random restarts,
 * swap two key letters, keep the swap if the quadgram score improves,
 * restart when stuck.
 *
 * `onProgress` fires periodically so a UI thread can render best-so-far.
 */
export function substitutionBreak(
  text: string,
  model: QuadgramModel,
  options: {
    restarts?: number;
    maxStale?: number;
    onProgress?: (best: SubstitutionBreakResult) => void;
    random?: () => number;
  } = {}
): SubstitutionBreakResult {
  const { restarts = 24, maxStale = 1200, onProgress, random = Math.random } = options;
  const cipherCodes = toCodes(text);
  if (cipherCodes.length < 40)
    throw new Error("Need at least 40 letters of ciphertext for the quadgram attack");

  // key[i] = plaintext letter for ciphertext letter i (decryption mapping).
  const scoreKey = (key: number[]): number =>
    quadgramScore(model, cipherCodes.map((c) => key[c]));

  let globalBest: { key: number[]; score: number } | null = null;
  let totalIterations = 0;

  for (let r = 0; r < restarts; r++) {
    const key = [...Array(26).keys()];
    for (let i = 25; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [key[i], key[j]] = [key[j], key[i]];
    }
    let score = scoreKey(key);
    let stale = 0;

    while (stale < maxStale) {
      const i = Math.floor(random() * 26);
      let j = Math.floor(random() * 26);
      while (j === i) j = Math.floor(random() * 26);
      [key[i], key[j]] = [key[j], key[i]];
      const next = scoreKey(key);
      totalIterations++;
      if (next > score) {
        score = next;
        stale = 0;
      } else {
        [key[i], key[j]] = [key[j], key[i]]; // revert
        stale++;
      }
    }

    if (!globalBest || score > globalBest.score) {
      globalBest = { key: [...key], score };
      if (onProgress) onProgress(finishResult(text, globalBest, r + 1, totalIterations));
    }
  }

  return finishResult(text, globalBest!, restarts, totalIterations);
}

function finishResult(
  text: string,
  best: { key: number[]; score: number },
  restarts: number,
  iterations: number
): SubstitutionBreakResult {
  // Convert decryption mapping to the conventional encryption key
  // (ciphertext alphabet listed under ABCDEFG...).
  const encKey = new Array<string>(26);
  for (let c = 0; c < 26; c++) encKey[best.key[c]] = ALPHABET[c];
  const key = encKey.join("");
  const letters = toCodes(text)
    .map((c) => ALPHABET[best.key[c]])
    .join("");
  return {
    key,
    plaintext: restoreLayout(text, letters),
    score: best.score,
    restarts,
    iterations,
  };
}

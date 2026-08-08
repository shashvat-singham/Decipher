import {
  chiSquared,
  ENGLISH_IOC,
  indexOfCoincidence,
  restoreLayout,
  toCodes,
} from "../english";

function keyCodes(key: string): number[] {
  const codes = toCodes(key);
  if (!codes.length) throw new Error("Key must contain at least one letter");
  return codes;
}

export function vigenereEncrypt(text: string, key: string): string {
  const k = keyCodes(key);
  const letters = toCodes(text)
    .map((c, i) => String.fromCharCode(65 + (c + k[i % k.length]) % 26))
    .join("");
  return restoreLayout(text, letters);
}

export function vigenereDecrypt(text: string, key: string): string {
  const k = keyCodes(key);
  const letters = toCodes(text)
    .map((c, i) => String.fromCharCode(65 + ((c - k[i % k.length]) % 26 + 26) % 26))
    .join("");
  return restoreLayout(text, letters);
}

/**
 * Estimates key length via average index of coincidence per column,
 * preferring the shortest length whose IoC approaches English.
 */
export function estimateKeyLengths(
  codes: number[],
  maxLen = 20
): { length: number; ioc: number }[] {
  const results: { length: number; ioc: number }[] = [];
  for (let len = 1; len <= Math.min(maxLen, Math.floor(codes.length / 2)); len++) {
    let sum = 0;
    for (let col = 0; col < len; col++) {
      const column: number[] = [];
      for (let i = col; i < codes.length; i += len) column.push(codes[i]);
      sum += indexOfCoincidence(column);
    }
    results.push({ length: len, ioc: sum / len });
  }
  return results;
}

export interface VigenereBreakResult {
  key: string;
  plaintext: string;
  keyLength: number;
  iocByLength: { length: number; ioc: number }[];
}

/**
 * Breaks a Vigenère cipher: key length by IoC analysis, then each key
 * letter independently by chi-squared fit of its column.
 */
export function vigenereBreak(text: string, forcedKeyLength?: number): VigenereBreakResult {
  const codes = toCodes(text);
  if (codes.length < 20)
    throw new Error("Need at least 20 letters of ciphertext for reliable analysis");

  const iocByLength = estimateKeyLengths(codes);
  let keyLength = forcedKeyLength ?? 0;
  if (!keyLength) {
    // Shortest length whose IoC is close to English beats a longer, marginally
    // better one (multiples of the true length also score high).
    const threshold = ENGLISH_IOC - 0.006;
    const good = iocByLength.find((r) => r.ioc >= threshold);
    keyLength = good
      ? good.length
      : iocByLength.reduce((best, r) => (r.ioc > best.ioc ? r : best)).length;
  }

  let key = "";
  for (let col = 0; col < keyLength; col++) {
    const column: number[] = [];
    for (let i = col; i < codes.length; i += keyLength) column.push(codes[i]);
    let bestShift = 0;
    let bestChi = Infinity;
    for (let shift = 0; shift < 26; shift++) {
      const shifted = column.map((c) => (c - shift + 26) % 26);
      const chi = chiSquared(shifted);
      if (chi < bestChi) {
        bestChi = chi;
        bestShift = shift;
      }
    }
    key += String.fromCharCode(65 + bestShift);
  }

  return { key, plaintext: vigenereDecrypt(text, key), keyLength, iocByLength };
}

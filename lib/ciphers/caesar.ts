import { chiSquared, restoreLayout, toCodes } from "../english";

function shiftLetters(text: string, shift: number): string {
  const codes = toCodes(text).map((c) => (c + shift + 26) % 26);
  const letters = codes.map((c) => String.fromCharCode(65 + c)).join("");
  return restoreLayout(text, letters);
}

export function caesarEncrypt(text: string, shift: number): string {
  return shiftLetters(text, shift);
}

export function caesarDecrypt(text: string, shift: number): string {
  return shiftLetters(text, -shift);
}

export interface CaesarCandidate {
  shift: number;
  plaintext: string;
  chi: number;
}

/** Brute-forces all 26 shifts, ranked by chi-squared English fit. */
export function caesarBreak(text: string): CaesarCandidate[] {
  const candidates: CaesarCandidate[] = [];
  for (let shift = 0; shift < 26; shift++) {
    const plaintext = caesarDecrypt(text, shift);
    candidates.push({ shift, plaintext, chi: chiSquared(toCodes(plaintext)) });
  }
  return candidates.sort((a, b) => a.chi - b.chi);
}

export function atbash(text: string): string {
  const letters = toCodes(text)
    .map((c) => String.fromCharCode(65 + (25 - c)))
    .join("");
  return restoreLayout(text, letters);
}

// --- Affine: E(x) = ax + b mod 26, gcd(a, 26) = 1 ---

const AFFINE_AS = [1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25];

function modInverse26(a: number): number {
  for (let x = 1; x < 26; x++) if ((a * x) % 26 === 1) return x;
  throw new Error(`a=${a} is not coprime with 26`);
}

export function affineEncrypt(text: string, a: number, b: number): string {
  if (!AFFINE_AS.includes(((a % 26) + 26) % 26))
    throw new Error("'a' must be coprime with 26 (1,3,5,7,9,11,15,17,19,21,23,25)");
  const letters = toCodes(text)
    .map((c) => String.fromCharCode(65 + ((a * c + b) % 26 + 26) % 26))
    .join("");
  return restoreLayout(text, letters);
}

export function affineDecrypt(text: string, a: number, b: number): string {
  const inv = modInverse26(((a % 26) + 26) % 26);
  const letters = toCodes(text)
    .map((c) => String.fromCharCode(65 + ((inv * (c - b)) % 26 + 26) % 26))
    .join("");
  return restoreLayout(text, letters);
}

export interface AffineCandidate {
  a: number;
  b: number;
  plaintext: string;
  chi: number;
}

/** Brute-forces all 312 affine keys, ranked by chi-squared English fit. */
export function affineBreak(text: string): AffineCandidate[] {
  const candidates: AffineCandidate[] = [];
  for (const a of AFFINE_AS) {
    for (let b = 0; b < 26; b++) {
      const plaintext = affineDecrypt(text, a, b);
      candidates.push({ a, b, plaintext, chi: chiSquared(toCodes(plaintext)) });
    }
  }
  return candidates.sort((a, b) => a.chi - b.chi);
}

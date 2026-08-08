// English language statistics used across scoring and cryptanalysis.

/** Relative letter frequencies for English text (A–Z), summing to ~1. */
export const ENGLISH_FREQ: number[] = [
  0.08167, 0.01492, 0.02782, 0.04253, 0.12702, 0.02228, 0.02015, 0.06094,
  0.06966, 0.00153, 0.00772, 0.04025, 0.02406, 0.06749, 0.07507, 0.01929,
  0.00095, 0.05987, 0.06327, 0.09056, 0.02758, 0.00978, 0.0236, 0.0015,
  0.01974, 0.00074,
];

/** Index of coincidence for English plaintext. Random text is ~0.0385. */
export const ENGLISH_IOC = 0.0667;

export const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** Uppercase A–Z codes of a string, everything else dropped. */
export function toCodes(text: string): number[] {
  const codes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i) & ~32; // fold case
    if (c >= 65 && c <= 90) codes.push(c - 65);
  }
  return codes;
}

/** Letter counts (A–Z) of a string. */
export function letterCounts(text: string): number[] {
  const counts = new Array(26).fill(0);
  for (const c of toCodes(text)) counts[c]++;
  return counts;
}

/**
 * Chi-squared statistic of observed letters against English frequencies.
 * Lower is more English-like.
 */
export function chiSquared(codes: number[]): number {
  const n = codes.length;
  if (n === 0) return Infinity;
  const counts = new Array(26).fill(0);
  for (const c of codes) counts[c]++;
  let chi = 0;
  for (let i = 0; i < 26; i++) {
    const expected = ENGLISH_FREQ[i] * n;
    const diff = counts[i] - expected;
    chi += (diff * diff) / expected;
  }
  return chi;
}

/** Index of coincidence of a letter-code sequence. */
export function indexOfCoincidence(codes: number[]): number {
  const n = codes.length;
  if (n < 2) return 0;
  const counts = new Array(26).fill(0);
  for (const c of codes) counts[c]++;
  let sum = 0;
  for (let i = 0; i < 26; i++) sum += counts[i] * (counts[i] - 1);
  return sum / (n * (n - 1));
}

/** Shannon entropy in bits per symbol over the raw characters of the text. */
export function shannonEntropy(text: string): number {
  if (!text.length) return 0;
  const counts = new Map<string, number>();
  for (const ch of text) counts.set(ch, (counts.get(ch) ?? 0) + 1);
  let h = 0;
  for (const count of counts.values()) {
    const p = count / text.length;
    h -= p * Math.log2(p);
  }
  return h;
}

/**
 * Re-applies the casing and non-letter layout of `template` onto `letters`,
 * a string of plain letters produced by a cipher operation.
 */
export function restoreLayout(template: string, letters: string): string {
  let out = "";
  let j = 0;
  for (let i = 0; i < template.length; i++) {
    const ch = template[i];
    const code = template.charCodeAt(i) & ~32;
    if (code >= 65 && code <= 90 && j < letters.length) {
      const isLower = ch >= "a" && ch <= "z";
      out += isLower ? letters[j].toLowerCase() : letters[j].toUpperCase();
      j++;
    } else {
      out += ch;
    }
  }
  return out;
}

import { chiSquared, toCodes } from "../english";

function railPattern(length: number, rails: number): number[] {
  const pattern: number[] = [];
  let rail = 0;
  let dir = 1;
  for (let i = 0; i < length; i++) {
    pattern.push(rail);
    if (rail === 0) dir = 1;
    else if (rail === rails - 1) dir = -1;
    rail += dir;
  }
  return pattern;
}

export function railFenceEncrypt(text: string, rails: number): string {
  if (rails < 2) throw new Error("Need at least 2 rails");
  if (rails >= text.length) return text;
  const pattern = railPattern(text.length, rails);
  let out = "";
  for (let r = 0; r < rails; r++) {
    for (let i = 0; i < text.length; i++) {
      if (pattern[i] === r) out += text[i];
    }
  }
  return out;
}

export function railFenceDecrypt(text: string, rails: number): string {
  if (rails < 2) throw new Error("Need at least 2 rails");
  if (rails >= text.length) return text;
  const pattern = railPattern(text.length, rails);
  const result = new Array<string>(text.length);
  let idx = 0;
  for (let r = 0; r < rails; r++) {
    for (let i = 0; i < text.length; i++) {
      if (pattern[i] === r) result[i] = text[idx++];
    }
  }
  return result.join("");
}

export interface RailFenceCandidate {
  rails: number;
  plaintext: string;
  chi: number;
}

/** Tries every rail count from 2–12, ranked by chi-squared English fit. */
export function railFenceBreak(text: string): RailFenceCandidate[] {
  const candidates: RailFenceCandidate[] = [];
  for (let rails = 2; rails <= Math.min(12, text.length - 1); rails++) {
    const plaintext = railFenceDecrypt(text, rails);
    candidates.push({ rails, plaintext, chi: chiSquared(toCodes(plaintext)) });
  }
  return candidates.sort((a, b) => a.chi - b.chi);
}

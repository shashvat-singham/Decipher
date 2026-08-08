import {
  ENGLISH_IOC,
  indexOfCoincidence,
  letterCounts,
  shannonEntropy,
  toCodes,
} from "./english";

export interface TextStats {
  length: number;
  letters: number;
  ioc: number;
  entropy: number;
  uniqueChars: number;
  letterCounts: number[];
  looksLikeHex: boolean;
  looksLikeBase64: boolean;
}

export function analyzeText(text: string): TextStats {
  const codes = toCodes(text);
  const cleanHex = text.replace(/\s/g, "");
  return {
    length: text.length,
    letters: codes.length,
    ioc: indexOfCoincidence(codes),
    entropy: shannonEntropy(text),
    uniqueChars: new Set(text).size,
    letterCounts: letterCounts(text),
    looksLikeHex: cleanHex.length >= 8 && cleanHex.length % 2 === 0 && /^[0-9a-fA-F]+$/.test(cleanHex),
    looksLikeBase64: cleanHex.length >= 8 && /^[A-Za-z0-9+/]+={0,2}$/.test(cleanHex),
  };
}

export interface CipherSuggestion {
  cipher: string;
  label: string;
  confidence: number; // 0–1
  reason: string;
}

/**
 * Heuristic classifier that ranks likely ciphers from ciphertext statistics.
 * Meant to orient the analyst, not to be authoritative.
 */
export function suggestCiphers(text: string): CipherSuggestion[] {
  const stats = analyzeText(text);
  const suggestions: CipherSuggestion[] = [];
  const ioc = stats.ioc;

  if (stats.looksLikeHex) {
    suggestions.push({
      cipher: "xor",
      label: "XOR / block cipher (hex)",
      confidence: 0.7,
      reason: "Input is valid hexadecimal — likely raw cipher bytes (XOR, DES, AES).",
    });
    suggestions.push({
      cipher: "des",
      label: "DES (hex)",
      confidence: 0.4,
      reason: `Hex length ${text.replace(/\s/g, "").length / 2} bytes${
        (text.replace(/\s/g, "").length / 2) % 8 === 0 ? ", a multiple of 8 (DES block size)" : ""
      }.`,
    });
  }

  if (stats.letters >= 20) {
    // Monoalphabetic ciphers preserve English's letter-frequency lumpiness,
    // so IoC stays near 0.066. Polyalphabetic flattens it toward 0.038.
    if (ioc >= ENGLISH_IOC - 0.01) {
      suggestions.push({
        cipher: "substitution",
        label: "Monoalphabetic substitution / Caesar / Affine",
        confidence: Math.min(0.9, 0.5 + (ioc - 0.05) * 8),
        reason: `Index of coincidence ${ioc.toFixed(4)} ≈ English (0.0667) — a one-to-one letter mapping.`,
      });
      suggestions.push({
        cipher: "caesar",
        label: "Caesar shift",
        confidence: 0.5,
        reason: "Try the 26 shifts first — it's the cheapest monoalphabetic case.",
      });
    } else if (ioc <= 0.05) {
      suggestions.push({
        cipher: "vigenere",
        label: "Vigenère / polyalphabetic",
        confidence: Math.min(0.9, 0.5 + (ENGLISH_IOC - ioc) * 6),
        reason: `Low index of coincidence ${ioc.toFixed(4)} — letter frequencies flattened by a repeating key.`,
      });
    } else {
      suggestions.push({
        cipher: "vigenere",
        label: "Vigenère (short key) or transposition",
        confidence: 0.45,
        reason: `Index of coincidence ${ioc.toFixed(4)} sits between mono- and poly-alphabetic.`,
      });
    }

    // A transposition preserves the exact letter distribution, so its IoC
    // matches English while quadgram/word structure is scrambled.
    if (ioc >= ENGLISH_IOC - 0.008) {
      suggestions.push({
        cipher: "railfence",
        label: "Transposition (Rail Fence)",
        confidence: 0.4,
        reason: "English letter frequencies intact — could be a transposition rather than substitution.",
      });
    }
  }

  return suggestions.sort((a, b) => b.confidence - a.confidence);
}

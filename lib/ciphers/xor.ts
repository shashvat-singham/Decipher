// XOR ciphers over raw bytes, with hex/UTF-8 helpers and statistical attacks.

export function utf8ToBytes(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

export function bytesToUtf8(bytes: Uint8Array): string {
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.replace(/[^0-9a-fA-F]/g, "");
  if (clean.length % 2 !== 0) throw new Error("Hex input must have an even number of digits");
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return bytes;
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function xorBytes(data: Uint8Array, key: Uint8Array): Uint8Array {
  if (!key.length) throw new Error("Key must not be empty");
  const out = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) out[i] = data[i] ^ key[i % key.length];
  return out;
}

/** Scores how English-like a byte buffer is (printable ratio + letter freq). */
function englishByteScore(bytes: Uint8Array): number {
  let score = 0;
  for (const b of bytes) {
    if (b === 32) score += 5;
    else if ((b >= 97 && b <= 122) || (b >= 65 && b <= 90)) score += 3;
    else if (b >= 48 && b <= 57) score += 1;
    else if (b === 10 || b === 13 || (b >= 33 && b <= 126)) score += 0.5;
    else score -= 8;
  }
  return score / bytes.length;
}

export interface XorCandidate {
  key: number;
  plaintext: string;
  score: number;
}

/** Brute-forces a single-byte XOR key, ranked by English-likeness. */
export function xorBreakSingle(data: Uint8Array): XorCandidate[] {
  const candidates: XorCandidate[] = [];
  for (let key = 0; key < 256; key++) {
    const out = xorBytes(data, Uint8Array.of(key));
    candidates.push({ key, plaintext: bytesToUtf8(out), score: englishByteScore(out) });
  }
  return candidates.sort((a, b) => b.score - a.score).slice(0, 10);
}

export interface RepeatingXorResult {
  key: Uint8Array;
  keyText: string;
  plaintext: string;
  keyLength: number;
}

function hammingDistance(a: Uint8Array, b: Uint8Array): number {
  let dist = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    let x = a[i] ^ b[i];
    while (x) {
      dist += x & 1;
      x >>= 1;
    }
  }
  return dist;
}

/**
 * Breaks repeating-key XOR: key length by normalized Hamming distance,
 * then each key byte independently by English-likeness of its column.
 */
export function xorBreakRepeating(data: Uint8Array, maxKeyLen = 32): RepeatingXorResult {
  if (data.length < 40) throw new Error("Need at least 40 bytes of ciphertext");

  const lengths: { len: number; dist: number }[] = [];
  for (let len = 2; len <= Math.min(maxKeyLen, Math.floor(data.length / 4)); len++) {
    let dist = 0;
    let pairs = 0;
    for (let i = 0; i + 2 * len <= data.length && pairs < 8; i += len, pairs++) {
      dist += hammingDistance(data.subarray(i, i + len), data.subarray(i + len, i + 2 * len));
    }
    lengths.push({ len, dist: dist / pairs / len });
  }
  lengths.sort((a, b) => a.dist - b.dist);
  const keyLength = lengths[0].len;

  const key = new Uint8Array(keyLength);
  for (let col = 0; col < keyLength; col++) {
    const column: number[] = [];
    for (let i = col; i < data.length; i += keyLength) column.push(data[i]);
    let bestKey = 0;
    let bestScore = -Infinity;
    for (let k = 0; k < 256; k++) {
      const out = new Uint8Array(column.map((b) => b ^ k));
      const score = englishByteScore(out);
      if (score > bestScore) {
        bestScore = score;
        bestKey = k;
      }
    }
    key[col] = bestKey;
  }

  return {
    key,
    keyText: bytesToUtf8(key),
    plaintext: bytesToUtf8(xorBytes(data, key)),
    keyLength,
  };
}

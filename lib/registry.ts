// Static metadata for every cipher, shared by the landing page and workbench.
// The actual encrypt/decrypt/break logic lives in ./ciphers and is wired into
// the workbench UI; this file is intentionally free of heavy imports so it can
// be used from server components.

export interface CipherMeta {
  id: string;
  name: string;
  category: "substitution" | "polyalphabetic" | "transposition" | "block" | "public-key";
  tagline: string;
  canBreak: boolean;
}

export const CIPHERS: CipherMeta[] = [
  {
    id: "caesar",
    name: "Caesar & Atbash",
    category: "substitution",
    tagline: "The classic shift cipher and its mirror. Brute-forced across all 26 keys instantly.",
    canBreak: true,
  },
  {
    id: "affine",
    name: "Affine",
    category: "substitution",
    tagline: "E(x) = ax + b mod 26. All 312 keys ranked by English fit.",
    canBreak: true,
  },
  {
    id: "vigenere",
    name: "Vigenère",
    category: "polyalphabetic",
    tagline: "Repeating-key polyalphabetic. Key length by index of coincidence, key by χ².",
    canBreak: true,
  },
  {
    id: "substitution",
    name: "Monoalphabetic Substitution",
    category: "substitution",
    tagline: "Arbitrary 26-letter mapping, broken keylessly by quadgram hill-climbing.",
    canBreak: true,
  },
  {
    id: "railfence",
    name: "Rail Fence",
    category: "transposition",
    tagline: "Zig-zag transposition. Every rail count tried and scored automatically.",
    canBreak: true,
  },
  {
    id: "playfair",
    name: "Playfair",
    category: "substitution",
    tagline: "Digraph cipher on a 5×5 keyed grid. Encrypt and decrypt with any keyword.",
    canBreak: false,
  },
  {
    id: "xor",
    name: "XOR",
    category: "block",
    tagline: "Single-byte and repeating-key XOR over raw bytes, with Hamming-distance key recovery.",
    canBreak: true,
  },
  {
    id: "des",
    name: "DES",
    category: "block",
    tagline: "Full FIPS 46-3 DES in ECB and CBC modes, built from scratch over the bit tables.",
    canBreak: false,
  },
  {
    id: "rsa",
    name: "RSA",
    category: "public-key",
    tagline: "Educational attacks: factor the modulus, or take the e-th root of a low-exponent message.",
    canBreak: true,
  },
];

export function getCipher(id: string | null | undefined): CipherMeta | undefined {
  return CIPHERS.find((c) => c.id === id);
}

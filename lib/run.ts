// Uniform encrypt/decrypt/break dispatch over every cipher, plus the field
// schema the workbench renders. Keeps the React component free of cipher math.

import {
  affineBreak,
  affineDecrypt,
  affineEncrypt,
  atbash,
  caesarBreak,
  caesarDecrypt,
  caesarEncrypt,
} from "./ciphers/caesar";
import { desDecryptText, desEncryptText, DesMode } from "./ciphers/des";
import { playfairDecrypt, playfairEncrypt } from "./ciphers/playfair";
import {
  bigintToText,
  factorModulus,
  lowExponentAttack,
  parseBigInt,
  recoverPrivateKey,
  rsaDecryptWithD,
  textToBigint,
} from "./ciphers/rsa";
import { railFenceBreak, railFenceDecrypt, railFenceEncrypt } from "./ciphers/railfence";
import { substitutionDecrypt, substitutionEncrypt } from "./ciphers/substitution";
import { vigenereBreak, vigenereDecrypt, vigenereEncrypt } from "./ciphers/vigenere";
import {
  bytesToHex,
  bytesToUtf8,
  hexToBytes,
  utf8ToBytes,
  xorBreakRepeating,
  xorBreakSingle,
  xorBytes,
} from "./ciphers/xor";

export interface Field {
  key: string;
  label: string;
  placeholder?: string;
  hint?: string;
  type?: "text" | "number" | "select";
  options?: { value: string; label: string }[];
  default?: string;
}

export interface CipherRunner {
  id: string;
  supports: { encrypt: boolean; decrypt: boolean; break: boolean };
  /** true when breaking is handed to the Web Worker rather than run inline. */
  breakUsesWorker?: boolean;
  fields: Field[];
  sample?: { input: string; params?: Record<string, string> };
  encrypt?: (input: string, p: Record<string, string>) => string;
  decrypt?: (input: string, p: Record<string, string>) => string;
  /** Inline break: returns a headline plaintext plus optional ranked table. */
  break?: (input: string, p: Record<string, string>) => BreakOutput;
}

export interface BreakRow {
  label: string;
  plaintext: string;
  score: string;
  best?: boolean;
}

export interface BreakOutput {
  headline: string;
  summary: string;
  rows?: BreakRow[];
}

const num = (p: Record<string, string>, k: string, d: number) => {
  const v = Number(p[k]);
  return Number.isFinite(v) ? v : d;
};

export const RUNNERS: Record<string, CipherRunner> = {
  caesar: {
    id: "caesar",
    supports: { encrypt: true, decrypt: true, break: true },
    fields: [{ key: "shift", label: "Shift", type: "number", default: "3", hint: "0–25" }],
    sample: { input: "wkh vshoo lv eurnhq dqg brx duh iuhh", params: { shift: "3" } },
    encrypt: (t, p) => caesarEncrypt(t, num(p, "shift", 3)),
    decrypt: (t, p) => caesarDecrypt(t, num(p, "shift", 3)),
    break: (t) => {
      const c = caesarBreak(t);
      return {
        headline: c[0].plaintext,
        summary: `Best fit at shift ${c[0].shift} (χ² = ${c[0].chi.toFixed(1)}).`,
        rows: c.slice(0, 8).map((r, i) => ({
          label: `shift ${r.shift}`,
          plaintext: r.plaintext,
          score: r.chi.toFixed(1),
          best: i === 0,
        })),
      };
    },
  },
  affine: {
    id: "affine",
    supports: { encrypt: true, decrypt: true, break: true },
    fields: [
      { key: "a", label: "a (coprime w/ 26)", type: "number", default: "5" },
      { key: "b", label: "b", type: "number", default: "8" },
    ],
    sample: { input: " padkk margkkacku hgcsndirectk", params: { a: "5", b: "8" } },
    encrypt: (t, p) => affineEncrypt(t, num(p, "a", 5), num(p, "b", 8)),
    decrypt: (t, p) => affineDecrypt(t, num(p, "a", 5), num(p, "b", 8)),
    break: (t) => {
      const c = affineBreak(t);
      return {
        headline: c[0].plaintext,
        summary: `Best fit at a=${c[0].a}, b=${c[0].b} (χ² = ${c[0].chi.toFixed(1)}).`,
        rows: c.slice(0, 8).map((r, i) => ({
          label: `a=${r.a}, b=${r.b}`,
          plaintext: r.plaintext,
          score: r.chi.toFixed(1),
          best: i === 0,
        })),
      };
    },
  },
  vigenere: {
    id: "vigenere",
    supports: { encrypt: true, decrypt: true, break: true },
    fields: [
      { key: "key", label: "Keyword", placeholder: "LEMON", default: "" },
      {
        key: "forceLen",
        label: "Force key length (optional)",
        type: "number",
        hint: "leave blank to auto-detect",
      },
    ],
    sample: {
      input:
        "lxfopvefrnhr wksdfjkldsu ejtpwqmxz cpqhfkq wvijklmnop qrstuvwxab cdefghij klmnop",
    },
    encrypt: (t, p) => vigenereEncrypt(t, p.key || "KEY"),
    decrypt: (t, p) => vigenereDecrypt(t, p.key || "KEY"),
    break: (t, p) => {
      const forced = p.forceLen ? num(p, "forceLen", 0) : undefined;
      const r = vigenereBreak(t, forced);
      return {
        headline: r.plaintext,
        summary: `Recovered key "${r.key}" (length ${r.keyLength}) via index-of-coincidence analysis.`,
        rows: r.iocByLength
          .slice()
          .sort((a, b) => b.ioc - a.ioc)
          .slice(0, 6)
          .map((row) => ({
            label: `key length ${row.length}`,
            plaintext: `IoC ${row.ioc.toFixed(4)}`,
            score: row.ioc.toFixed(4),
            best: row.length === r.keyLength,
          })),
      };
    },
  },
  substitution: {
    id: "substitution",
    supports: { encrypt: true, decrypt: true, break: true },
    breakUsesWorker: true,
    fields: [
      {
        key: "key",
        label: "Cipher alphabet (26 letters)",
        placeholder: "QWERTYUIOPASDFGHJKLZXCVBNM",
        hint: "the letters A–Z map to, in order",
      },
    ],
    sample: {
      input:
        "vig pxkdvqk clm dbf qkirkj jmxk gktrxsog. vig xkdvqk lqhqzk jgigjl dgv fxx cmkjl. vig hkbcirg mc vig ekxzsm sl esvi hexqvz.",
    },
    encrypt: (t, p) => substitutionEncrypt(t, p.key || "QWERTYUIOPASDFGHJKLZXCVBNM"),
    decrypt: (t, p) => substitutionDecrypt(t, p.key || "QWERTYUIOPASDFGHJKLZXCVBNM"),
    // break handled by the worker in the component.
  },
  railfence: {
    id: "railfence",
    supports: { encrypt: true, decrypt: true, break: true },
    fields: [{ key: "rails", label: "Rails", type: "number", default: "3" }],
    sample: { input: "Ta cnb oe yorfnpiti ihsa erdcpe", params: { rails: "3" } },
    encrypt: (t, p) => railFenceEncrypt(t, num(p, "rails", 3)),
    decrypt: (t, p) => railFenceDecrypt(t, num(p, "rails", 3)),
    break: (t) => {
      const c = railFenceBreak(t);
      return {
        headline: c[0].plaintext,
        summary: `Best fit with ${c[0].rails} rails (χ² = ${c[0].chi.toFixed(1)}).`,
        rows: c.slice(0, 8).map((r, i) => ({
          label: `${r.rails} rails`,
          plaintext: r.plaintext,
          score: r.chi.toFixed(1),
          best: i === 0,
        })),
      };
    },
  },
  playfair: {
    id: "playfair",
    supports: { encrypt: true, decrypt: true, break: false },
    fields: [{ key: "key", label: "Keyword", placeholder: "MONARCHY", default: "" }],
    sample: { input: "Hide the gold in the tree stump", params: { key: "PLAYFAIR EXAMPLE" } },
    encrypt: (t, p) => playfairEncrypt(t, p.key || "MONARCHY"),
    decrypt: (t, p) => playfairDecrypt(t, p.key || "MONARCHY"),
  },
  xor: {
    id: "xor",
    supports: { encrypt: true, decrypt: true, break: true },
    fields: [
      { key: "key", label: "Key (text)", placeholder: "SECRET", default: "" },
      {
        key: "format",
        label: "Ciphertext format",
        type: "select",
        default: "hex",
        options: [
          { value: "hex", label: "Hex" },
          { value: "utf8", label: "UTF-8 text" },
        ],
      },
    ],
    sample: {
      input: "1b37373331363f78151b7f2b783431333d78397828372d363c78373e783a393b3736",
      params: { key: "ICE", format: "hex" },
    },
    encrypt: (t, p) => {
      const out = xorBytes(utf8ToBytes(t), utf8ToBytes(p.key || "KEY"));
      return p.format === "utf8" ? bytesToUtf8(out) : bytesToHex(out);
    },
    decrypt: (t, p) => {
      const data = p.format === "utf8" ? utf8ToBytes(t) : hexToBytes(t);
      return bytesToUtf8(xorBytes(data, utf8ToBytes(p.key || "KEY")));
    },
    break: (t, p) => {
      const data = p.format === "utf8" ? utf8ToBytes(t) : hexToBytes(t.trim());
      const repeating = xorBreakRepeating(data);
      const single = xorBreakSingle(data);
      return {
        headline: repeating.plaintext,
        summary: `Repeating-key attack found a ${repeating.keyLength}-byte key: "${repeating.keyText}".`,
        rows: [
          {
            label: `repeating (len ${repeating.keyLength})`,
            plaintext: repeating.plaintext,
            score: repeating.keyText,
            best: true,
          },
          ...single.slice(0, 5).map((s) => ({
            label: `single byte 0x${s.key.toString(16).padStart(2, "0")}`,
            plaintext: s.plaintext,
            score: s.score.toFixed(2),
          })),
        ],
      };
    },
  },
  des: {
    id: "des",
    supports: { encrypt: true, decrypt: true, break: false },
    fields: [
      { key: "key", label: "Key (16 hex digits / 8 bytes)", placeholder: "133457799BBCDFF1", default: "" },
      {
        key: "mode",
        label: "Mode",
        type: "select",
        default: "ecb",
        options: [
          { value: "ecb", label: "ECB" },
          { value: "cbc", label: "CBC" },
        ],
      },
      { key: "iv", label: "IV (16 hex, CBC only)", placeholder: "0000000000000000" },
    ],
    sample: { input: "Your secret message", params: { key: "133457799BBCDFF1", mode: "ecb" } },
    encrypt: (t, p) => desEncryptText(t, p.key || "0123456789ABCDEF", (p.mode as DesMode) || "ecb", p.iv),
    decrypt: (t, p) => desDecryptText(t.trim(), p.key || "0123456789ABCDEF", (p.mode as DesMode) || "ecb", p.iv),
  },
  rsa: {
    id: "rsa",
    supports: { encrypt: true, decrypt: true, break: true },
    fields: [
      { key: "N", label: "Modulus N", placeholder: "3233", default: "" },
      { key: "e", label: "Public exponent e", placeholder: "17", default: "" },
      { key: "d", label: "Private exponent d (decrypt only)", placeholder: "auto if blank" },
    ],
    sample: { input: "Hi", params: { N: "3233", e: "17" } },
    encrypt: (t, p) => {
      const N = parseBigInt(p.N || "3233");
      const e = parseBigInt(p.e || "17");
      const m = textToBigint(t);
      if (m >= N) throw new Error("Message is larger than the modulus — use a bigger N");
      let r = 1n;
      let base = m % N;
      let exp = e;
      while (exp > 0n) {
        if (exp & 1n) r = (r * base) % N;
        exp >>= 1n;
        base = (base * base) % N;
      }
      return r.toString();
    },
    decrypt: (t, p) => {
      const N = parseBigInt(p.N || "3233");
      let d: bigint;
      if (p.d && p.d.trim()) d = parseBigInt(p.d);
      else d = recoverPrivateKey(N, parseBigInt(p.e || "17")).d;
      const c = parseBigInt(t);
      return bigintToText(rsaDecryptWithD(c, d, N));
    },
    break: (t, p) => {
      const N = parseBigInt(p.N || "3233");
      const e = parseBigInt(p.e || "17");
      const c = parseBigInt(t);
      const rows: BreakRow[] = [];

      // Attack 1: low public exponent — c is a perfect e-th power.
      const low = lowExponentAttack(c, e);
      if (low.exact) {
        rows.push({
          label: "low-exponent (e-th root)",
          plaintext: `${low.message}  →  "${safeText(low.message)}"`,
          score: "exact",
          best: true,
        });
      }

      // Attack 2: factor the modulus, recover d, decrypt.
      try {
        const { p: pf, q, d, method, iterations } = recoverPrivateKey(N, e);
        const m = rsaDecryptWithD(c, d, N);
        rows.push({
          label: `factored (${method})`,
          plaintext: `${m}  →  "${safeText(m)}"`,
          score: `${iterations} it`,
          best: rows.length === 0,
        });
        return {
          headline: safeText(m),
          summary: `N = ${pf} × ${q}; recovered d = ${d} via ${method}. ${
            low.exact ? "The low-exponent root also succeeds." : ""
          }`,
          rows,
        };
      } catch (err) {
        if (low.exact) {
          return {
            headline: safeText(low.message),
            summary:
              "Modulus resisted factoring within budget, but the low-exponent (e-th root) attack recovered the message.",
            rows,
          };
        }
        throw err;
      }
    },
  },
};

function safeText(m: bigint): string {
  try {
    return bigintToText(m);
  } catch {
    return "(non-text)";
  }
}

export { factorModulus };

// Educational RSA cryptanalysis over BigInt. Demonstrates the classic
// weaknesses probed in legacy/06-rsa-coppersmith: factoring a small modulus
// and the low-public-exponent (e-th root) attack on unpadded messages.

function abs(n: bigint): bigint {
  return n < 0n ? -n : n;
}

function gcd(a: bigint, b: bigint): bigint {
  a = abs(a);
  b = abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

/** Integer square root via Newton's method. */
export function isqrt(n: bigint): bigint {
  if (n < 0n) throw new Error("isqrt of negative");
  if (n < 2n) return n;
  let x = n;
  let y = (x + 1n) >> 1n;
  while (y < x) {
    x = y;
    y = (x + n / x) >> 1n;
  }
  return x;
}

/** Integer k-th root, returned with whether it is exact. */
export function iroot(n: bigint, k: bigint): { root: bigint; exact: boolean } {
  if (n < 0n) throw new Error("iroot of negative");
  if (n < 2n) return { root: n, exact: true };
  let lo = 0n;
  let hi = 1n;
  while (hi ** k <= n) hi <<= 1n;
  while (lo < hi) {
    const mid = (lo + hi + 1n) >> 1n;
    if (mid ** k <= n) lo = mid;
    else hi = mid - 1n;
  }
  return { root: lo, exact: lo ** k === n };
}

function modpow(base: bigint, exp: bigint, mod: bigint): bigint {
  let result = 1n;
  base %= mod;
  while (exp > 0n) {
    if (exp & 1n) result = (result * base) % mod;
    exp >>= 1n;
    base = (base * base) % mod;
  }
  return result;
}

function modInverse(a: bigint, m: bigint): bigint {
  let [old_r, r] = [a % m, m];
  let [old_s, s] = [1n, 0n];
  while (r !== 0n) {
    const q = old_r / r;
    [old_r, r] = [r, old_r - q * r];
    [old_s, s] = [s, old_s - q * s];
  }
  if (old_r !== 1n) throw new Error("No modular inverse — value not coprime with modulus");
  return ((old_s % m) + m) % m;
}

export interface FactorResult {
  method: "trial-division" | "fermat";
  p: bigint;
  q: bigint;
  iterations: number;
}

/**
 * Factors a modulus N = p·q. Trial division handles a small factor; Fermat's
 * method handles p and q that lie close together. Bounded so it never hangs.
 */
export function factorModulus(N: bigint, maxIterations = 5_000_000): FactorResult {
  if (N < 4n) throw new Error("Modulus too small to factor");
  if (N % 2n === 0n) return { method: "trial-division", p: 2n, q: N / 2n, iterations: 1 };

  // Fermat: N = a^2 - b^2 = (a-b)(a+b). Fast when p, q are close.
  let a = isqrt(N);
  if (a * a < N) a += 1n;
  for (let i = 0; i < Math.min(maxIterations, 2_000_000); i++, a++) {
    const b2 = a * a - N;
    const b = isqrt(b2);
    if (b * b === b2) {
      const p = a - b;
      const q = a + b;
      if (p > 1n && p < N) return { method: "fermat", p, q, iterations: i + 1 };
    }
  }

  // Trial division fallback for a genuinely small factor.
  const limit = isqrt(N);
  let d = 3n;
  let iter = 0;
  const cap = BigInt(maxIterations);
  while (d <= limit && iter < maxIterations) {
    if (N % d === 0n) return { method: "trial-division", p: d, q: N / d, iterations: iter + 1 };
    d += 2n;
    iter++;
    if (BigInt(iter) >= cap) break;
  }
  throw new Error(
    "Could not factor within the iteration budget — the modulus is likely genuinely hard (large, balanced primes)."
  );
}

export interface RsaRecovery {
  p: bigint;
  q: bigint;
  phi: bigint;
  d: bigint;
  method: string;
  iterations: number;
}

/** Recovers the private exponent by factoring the modulus. */
export function recoverPrivateKey(N: bigint, e: bigint): RsaRecovery {
  const { p, q, method, iterations } = factorModulus(N);
  const phi = (p - 1n) * (q - 1n);
  const d = modInverse(e, phi);
  return { p, q, phi, d, method, iterations };
}

export function rsaDecryptWithD(c: bigint, d: bigint, N: bigint): bigint {
  return modpow(c, d, N);
}

export interface LowExponentResult {
  message: bigint;
  exact: boolean;
}

/**
 * Low-exponent attack: if m^e < N (small e, unpadded m), then c = m^e over the
 * integers and m is just the exact e-th root of c — no key needed.
 */
export function lowExponentAttack(c: bigint, e: bigint): LowExponentResult {
  const { root, exact } = iroot(c, e);
  return { message: root, exact };
}

/** Decodes a BigInt back to text, big-endian bytes (RSA convention). */
export function bigintToText(m: bigint): string {
  if (m < 0n) throw new Error("Negative message");
  const bytes: number[] = [];
  let n = m;
  while (n > 0n) {
    bytes.unshift(Number(n & 0xffn));
    n >>= 8n;
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(Uint8Array.from(bytes));
}

export function textToBigint(text: string): bigint {
  let n = 0n;
  for (const b of new TextEncoder().encode(text)) n = (n << 8n) | BigInt(b);
  return n;
}

export function parseBigInt(input: string): bigint {
  const s = input.trim();
  if (!s) throw new Error("Empty value");
  if (/^0x/i.test(s)) return BigInt(s);
  if (!/^\d+$/.test(s)) throw new Error(`Not a valid integer: ${s.slice(0, 20)}…`);
  return BigInt(s);
}

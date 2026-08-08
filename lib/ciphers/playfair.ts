// Playfair digraph cipher on the standard 5×5 grid (J folded into I).

function buildGrid(key: string): { grid: string; pos: Map<string, [number, number]> } {
  const seen = new Set<string>();
  let grid = "";
  const source = (key.toUpperCase().replace(/[^A-Z]/g, "") + "ABCDEFGHIKLMNOPQRSTUVWXYZ").replace(
    /J/g,
    "I"
  );
  for (const ch of source) {
    if (!seen.has(ch)) {
      seen.add(ch);
      grid += ch;
    }
  }
  const pos = new Map<string, [number, number]>();
  for (let i = 0; i < 25; i++) pos.set(grid[i], [Math.floor(i / 5), i % 5]);
  return { grid, pos };
}

function toDigraphs(text: string): string[] {
  const letters = text.toUpperCase().replace(/[^A-Z]/g, "").replace(/J/g, "I");
  const pairs: string[] = [];
  let i = 0;
  while (i < letters.length) {
    const a = letters[i];
    const b = letters[i + 1];
    if (b === undefined) {
      pairs.push(a + "X");
      i += 1;
    } else if (a === b) {
      pairs.push(a + (a === "X" ? "Q" : "X"));
      i += 1;
    } else {
      pairs.push(a + b);
      i += 2;
    }
  }
  return pairs;
}

function transform(text: string, key: string, dir: 1 | -1): string {
  const { grid, pos } = buildGrid(key);
  const pairs =
    dir === 1
      ? toDigraphs(text)
      : (text.toUpperCase().replace(/[^A-Z]/g, "").replace(/J/g, "I").match(/../g) ?? []);
  let out = "";
  for (const pair of pairs) {
    if (pair.length < 2) break;
    const [ra, ca] = pos.get(pair[0])!;
    const [rb, cb] = pos.get(pair[1])!;
    if (ra === rb) {
      out += grid[ra * 5 + ((ca + dir + 5) % 5)] + grid[rb * 5 + ((cb + dir + 5) % 5)];
    } else if (ca === cb) {
      out += grid[((ra + dir + 5) % 5) * 5 + ca] + grid[((rb + dir + 5) % 5) * 5 + cb];
    } else {
      out += grid[ra * 5 + cb] + grid[rb * 5 + ca];
    }
  }
  return out;
}

export function playfairEncrypt(text: string, key: string): string {
  if (!text.replace(/[^A-Za-z]/g, "").length) throw new Error("Text must contain letters");
  return transform(text, key, 1);
}

export function playfairDecrypt(text: string, key: string): string {
  const clean = text.replace(/[^A-Za-z]/g, "");
  if (clean.length % 2 !== 0)
    throw new Error("Playfair ciphertext must have an even number of letters");
  return transform(text, key, -1);
}

/** The 5×5 grid for a key, for display purposes. */
export function playfairGrid(key: string): string[][] {
  const { grid } = buildGrid(key);
  return Array.from({ length: 5 }, (_, r) => grid.slice(r * 5, r * 5 + 5).split(""));
}

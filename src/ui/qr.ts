/** A small QR encoder: bytes, error correction L, version 3 (up to 53 characters), mask 0. Enough for one web address. */
const N = 29, DATA = 55, ECC = 15;
const mul = (a: number, b: number) => { let r = 0; for (; b; b >>= 1) { if (b & 1) r ^= a; a = a << 1 ^ (a & 128 ? 0x11d : 0); } return r; };
export function qr(text: string): boolean[][] {
  const by = [...new TextEncoder().encode(text)]; if (by.length > DATA - 2) throw new Error('Too long for this code'); const bits: number[] = [], put = (v: number, n: number) => { for (let i = n - 1; i >= 0; i--) bits.push(v >> i & 1); }; put(4, 4); put(by.length, 8); by.forEach(b => put(b, 8)); put(0, Math.min(4, DATA * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const d: number[] = []; for (let i = 0; i < bits.length; i += 8) d.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let p = 0xec; d.length < DATA; p ^= 0xec ^ 0x11) d.push(p);
  let gen = [1]; for (let i = 0, a = 1; i < ECC; i++, a = mul(a, 2)) { const n = [...gen, 0]; gen.forEach((g, j) => { n[j + 1] ^= mul(g, a); }); gen = n; } const rem = [...d, ...Array(ECC).fill(0)]; for (let i = 0; i < DATA; i++) { const f = rem[i]; if (f) gen.forEach((g, j) => { rem[i + j] ^= mul(g, f); }); }
  const all = [...d, ...rem.slice(DATA)].flatMap(b => Array.from({ length: 8 }, (_, i) => b >> 7 - i & 1)); const m: (boolean | null)[][] = Array.from({ length: N }, () => Array(N).fill(null)), set = (x: number, y: number, v: boolean) => { if (x >= 0 && y >= 0 && x < N && y < N) m[y][x] = v; };
  for (const [cx, cy] of [[3, 3], [N - 4, 3], [3, N - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const r = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, r !== 2 && r !== 4); }
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(22 + x, 22 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); for (let i = 8; i < N - 8; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); }
  const F = 0b111011111000100, f = (i: number) => !!(F >> i & 1); /* level L, mask 0 */ for (let i = 0; i < 6; i++) set(8, i, f(i)); set(8, 7, f(6)); set(8, 8, f(7)); set(7, 8, f(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, f(i)); for (let i = 0; i < 8; i++) set(N - 1 - i, 8, f(i)); for (let i = 8; i < 15; i++) set(8, N - 15 + i, f(i)); set(8, N - 8, true);
  let k = 0; for (let r = N - 1, up = true; r > 0; r -= 2, up = !up) { if (r === 6) r--; for (let i = 0; i < N; i++) { const y = up ? N - 1 - i : i; for (const x of [r, r - 1]) if (m[y][x] === null) m[y][x] = !!((all[k++] || 0) ^ ((x + y) % 2 === 0 ? 1 : 0)); } } return m as boolean[][];
}

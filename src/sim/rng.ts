export function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** RNG whose state lives in the save file, so a loaded game continues identically. */
export class StateRng {
  constructor(private s: { rng: number }) {}
  next() { this.s.rng = (this.s.rng + 0x6D2B79F5) | 0; let t = Math.imul(this.s.rng ^ (this.s.rng >>> 15), 1 | this.s.rng); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  range(a: number, b: number) { return a + this.next() * (b - a); }
  int(n: number) { return Math.floor(this.next() * n); }
  chance(p: number) { return this.next() < p; }
  pick<T>(a: readonly T[]): T { return a[this.int(a.length)]; }
  weighted<T>(a: T[], w: (x: T) => number): T | undefined { let s = 0; const ws = a.map(x => { const v = Math.max(0, w(x)); s += v; return v; }); if (s <= 0) return undefined; let r = this.next() * s; for (let i = 0; i < a.length; i++) { r -= ws[i]; if (r <= 0) return a[i]; } return a[a.length - 1]; }
}
export function makeNoise(seed: number) {
  const r = mulberry(seed), p = new Uint8Array(512), g = new Float32Array(256);
  for (let i = 0; i < 256; i++) { p[i] = i; g[i] = r() * 2 - 1; }
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = p[i]; p[i] = p[j]; p[j] = t; }
  for (let i = 0; i < 256; i++) p[i + 256] = p[i];
  const n = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const X = xi & 255, Y = yi & 255, X1 = (X + 1) & 255, Y1 = (Y + 1) & 255;
    const a = g[p[p[X] + Y]], b = g[p[p[X1] + Y]], c = g[p[p[X] + Y1]], d = g[p[p[X1] + Y1]];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x: number, y: number, o = 4) => { let s = 0, a = .5, m = 0; for (let i = 0; i < o; i++) { s += n(x, y) * a; m += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= .5; } return s / m; };
  const ridge = (x: number, y: number, o = 4) => { let s = 0, a = .5, m = 0; for (let i = 0; i < o; i++) { const v = 1 - Math.abs(n(x, y)) * 1.7; s += Math.max(0, v) * a; m += a; x = x * 2.1 + 5.3; y = y * 2.1 + 31.7; a *= .5; } return s / m; };
  return { n, fbm, ridge };
}

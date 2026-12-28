import type { Geo, Terrain } from './worldgen';
/** Every province has its own name, so that "the jungle" is never one of nine jungles. Worked out from the world alone; nothing is saved. */
const A = 'Kar Bel Osh Tam Vel Mor Ash Dun Fen Gal Hol Ith Jas Kes Lor Mir Nal Orv Pel Quen Ros Sab Tor Ul Ver Wen Yar Zan Bri Cal Der El Far Gor'.split(' '), B = 'ra an mere ova ith und ella ow ari enna ock ulu essa imar ona eth umba yre ador ish'.split(' ');
const NOUN: Record<Terrain, string[]> = { plains: ['Plains', 'Fields'], grass: ['Meadows', 'Downs'], forest: ['Forest', 'Woods'], jungle: ['Jungle'], desert: ['Desert', 'Sands'], tundra: ['Tundra', 'Barrens'], hills: ['Hills', 'Heights'], mountain: ['Mountains', 'Peaks'], sea: ['Bay', 'Sound', 'Strait'], ocean: ['Sea', 'Deep'] };
const memo = new WeakMap<Geo, string[]>();
export function names(geo: Geo): string[] {
  let l = memo.get(geo); if (l) return l; const n = A.length * B.length, step = 277, off = Math.round((geo.provs[0]?.x || 0) * 91 + (geo.provs[1]?.z || 0) * 53 + geo.landCount * 7) % n; // 277 shares no factor with 680, so no word comes twice
  l = geo.provs.map((p, i) => { const k = (((off + i * step) % n) + n) % n, w = A[k % A.length] + B[Math.floor(k / A.length)], q = NOUN[p.terrain]; return `${i >= n ? 'New ' : ''}${w} ${q[i % q.length]}`; }); memo.set(geo, l); return l;
}
export const provName = (g: { geo: Geo }, p: number) => names(g.geo)[p] || 'the open sea';
/** The province somebody means when they write its name, or only its first word. */
export function provIn(g: { geo: Geo }, s: string): number { const l = names(g.geo), t = ' ' + s.toLowerCase() + ' '; const full = l.findIndex(n => t.includes(' ' + n.toLowerCase() + ' ')); return full >= 0 ? full : l.findIndex(n => t.includes(' ' + n.toLowerCase().split(' ').slice(0, -1).join(' ') + ' ')); }

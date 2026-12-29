import { mulberry, makeNoise } from './rng';
import { NATURAL, RESOURCES } from '../data/events';
export type Terrain = 'plains' | 'grass' | 'forest' | 'jungle' | 'desert' | 'tundra' | 'hills' | 'mountain' | 'sea' | 'ocean';
export interface Prov { id: number; x: number; z: number; land: boolean; terrain: Terrain; coast: boolean; river: boolean; nb: number[]; res: string | null; site: string | null; nat: string | null; mass: number }
export interface Geo { seed: number; W: number; H: number; R: number; rw: number; rh: number; pid: Uint16Array; provs: Prov[]; starts: number[]; villages: number[]; landCount: number }
export interface MapOpts { seed: number; size: string; civs: number; geography: string; abundance: number }
export const SIZES: Record<string, { n: number; name: string }> = { small: { n: 200, name: 'Small' }, standard: { n: 310, name: 'Standard' }, large: { n: 440, name: 'Large' }, huge: { n: 600, name: 'Huge' } };
export const TERRAIN_INFO: Record<Terrain, { name: string; move: number; def: number; y: Record<string, number>; dev: string }> = {
  plains: { name: 'Plains', move: 1, def: 0, y: { food: 3, gold: .5 }, dev: 'Farmland' }, grass: { name: 'Grassland', move: 1, def: 0, y: { food: 3.5 }, dev: 'Farmland' },
  forest: { name: 'Forest', move: 1.35, def: .15, y: { wood: 3.5, food: .5 }, dev: 'Lumber camp' }, jungle: { name: 'Jungle', move: 1.6, def: .2, y: { wood: 2.5, food: 1.5 }, dev: 'Lumber camp' },
  desert: { name: 'Desert', move: 1.2, def: 0, y: { gold: 1.5 }, dev: 'Trading outpost' }, tundra: { name: 'Tundra', move: 1.25, def: .05, y: { food: 1, gold: .5 }, dev: 'Trapping post' },
  hills: { name: 'Hills', move: 1.45, def: .25, y: { stone: 3, ore: .8 }, dev: 'Quarry' }, mountain: { name: 'Mountains', move: 2.1, def: .4, y: { stone: 2.5, ore: 2.5 }, dev: 'Deep mine' },
  sea: { name: 'Coastal Water', move: 1, def: 0, y: {}, dev: '' }, ocean: { name: 'Open Ocean', move: 1.1, def: 0, y: {}, dev: '' },
};
export const isMajorLand = (p: Prov) => p.land && p.terrain !== 'mountain';

/** The shapes of the lands of the last few worlds: working them out is slow, and a new world asks for them twice. */
const shapes = new Map<string, Uint16Array>();
export function generateWorld(o: MapOpts): Geo {
  const rnd = mulberry(o.seed * 7919 + 13), N = SIZES[o.size].n, area = N * 150, W = Math.round(Math.sqrt(area * 1.6)), H = Math.round(W / 1.6);
  const noise = makeNoise(o.seed + 1), n2 = makeNoise(o.seed + 77), n3 = makeNoise(o.seed + 191);
  // jittered hex-ish sites, relaxed a little by construction
  const rows = Math.round(Math.sqrt(N / 1.6 * 1.05)), cols = Math.round(N / rows), cw = W / cols, ch = H / rows;
  const sx: number[] = [], sz: number[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { sx.push((c + .5 + (r % 2 ? .25 : -.25) + (rnd() - .5) * .62) * cw); sz.push((r + .5 + (rnd() - .5) * .62) * ch); }
  const count = sx.length, R = 4, rw = W * R, rh = H * R, pid = new Uint16Array(rw * rh);
  const key = o.seed + '/' + o.size, known = shapes.get(key); if (known) pid.set(known); else {
  for (let j = 0; j < rh; j++) {
    for (let i = 0; i < rw; i++) {
      const x0 = i / R, z0 = j / R;
      const x = x0 + noise.n(x0 * .16, z0 * .16) * 3 + noise.n(x0 * .6 + 40, z0 * .6) * .9, z = z0 + n2.n(x0 * .16, z0 * .16) * 3 + n2.n(x0 * .6, z0 * .6 + 40) * .9;
      const c0 = Math.floor(x / cw), r0 = Math.floor(z / ch); let best = 0, bd = 1e9;
      for (let r = Math.max(0, r0 - 2); r <= Math.min(rows - 1, r0 + 2); r++) for (let c = Math.max(0, c0 - 2); c <= Math.min(cols - 1, c0 + 2); c++) { const k = r * cols + c, dx = sx[k] - x, dz = sz[k] - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; best = k; } }
      pid[j * rw + i] = best;
    }
  }
  if (shapes.size > 2) shapes.delete(shapes.keys().next().value!); shapes.set(key, pid.slice()); }
  // centroids
  const ax = new Float64Array(count), az = new Float64Array(count), an = new Float64Array(count);
  for (let j = 0; j < rh; j += 2) for (let i = 0; i < rw; i += 2) { const k = pid[j * rw + i]; ax[k] += i / R; az[k] += j / R; an[k]++; }
  const provs: Prov[] = [];
  for (let k = 0; k < count; k++) provs.push({ id: k, x: an[k] ? ax[k] / an[k] : sx[k], z: an[k] ? az[k] / an[k] : sz[k], land: false, terrain: 'sea', coast: false, river: false, nb: [], res: null, site: null, nat: null, mass: -1 });
  const adj = new Map<number, number>();
  for (let j = 0; j < rh - 1; j++) for (let i = 0; i < rw - 1; i++) { const a = pid[j * rw + i], b = pid[j * rw + i + 1], c = pid[(j + 1) * rw + i]; if (a !== b) { const q = a < b ? a * 4096 + b : b * 4096 + a; adj.set(q, (adj.get(q) || 0) + 1); } if (a !== c) { const q = a < c ? a * 4096 + c : c * 4096 + a; adj.set(q, (adj.get(q) || 0) + 1); } }
  for (const [q, len] of adj) if (len > 7) { const a = Math.floor(q / 4096), b = q % 4096; provs[a].nb.push(b); provs[b].nb.push(a); }
  // land
  const frac = o.geography === 'islands' ? .4 : o.geography === 'pangaea' ? .5 : .47, freq = (o.geography === 'islands' ? 5.2 : o.geography === 'pangaea' ? 2 : 3.1) / W;
  const val = provs.map(p => {
    const u = p.x / W * 2 - 1, v = p.z / H * 2 - 1, e = Math.max(Math.abs(u), Math.abs(v)), edge = Math.max(0, (e - .72) / .28);
    let q = noise.fbm(p.x * freq + 9, p.z * freq * 1.15 + 4, 3) * 1.5 - edge * edge * 1.6; if (o.geography === 'pangaea') q += .7 - Math.hypot(u, v) * 1.1; return q;
  });
  const sorted = [...val].sort((a, b) => b - a), thr = sorted[Math.floor(count * frac)];
  provs.forEach((p, i) => { p.land = val[i] > thr && p.x > cw * .8 && p.x < W - cw * .8 && p.z > ch * .8 && p.z < H - ch * .8; });
  provs.forEach(p => { p.coast = p.land && p.nb.some(n => !provs[n].land); if (!p.land) p.terrain = p.nb.some(n => provs[n].land) ? 'sea' : 'ocean'; });
  // climate
  for (const p of provs) if (p.land) {
    const lat = Math.abs(p.z / H * 2 - 1), temp = 1 - lat * 1.05 + noise.n(p.x * .03, p.z * .03) * .25, wet = .5 + n2.fbm(p.x * .028, p.z * .028, 2) * .75, rug = n3.fbm(p.x * .045, p.z * .045, 2) + (rnd() - .5) * .25;
    p.terrain = rug > .36 ? 'mountain' : rug > .16 ? 'hills' : temp < .2 ? 'tundra' : temp > .72 && wet > .55 ? 'jungle' : temp > .52 && wet < .36 ? 'desert' : wet > .58 ? 'forest' : wet > .44 ? 'grass' : 'plains';
  }
  let mass = 0; const massSize: number[] = [];
  for (const p of provs) if (p.land && p.mass < 0) { const q = [p.id]; p.mass = mass; let n = 0; while (q.length) { const c = q.pop()!; n++; for (const m of provs[c].nb) if (provs[m].land && provs[m].mass < 0) { provs[m].mass = mass; q.push(m); } } massSize[mass++] = n; }
  // starts: spread out, on decent land
  const landNb = (p: Prov) => p.nb.filter(n => provs[n].land && provs[n].terrain !== 'mountain').length;
  let cand = provs.filter(p => p.land && !['mountain', 'desert', 'tundra'].includes(p.terrain) && landNb(p) >= 3 && massSize[p.mass] >= 7);
  if (cand.length < o.civs * 2) cand = provs.filter(p => p.land && p.terrain !== 'mountain' && landNb(p) >= 2);
  const starts: number[] = [];
  const big = massSize.indexOf(Math.max(...massSize)), first = cand.filter(p => p.mass === big);
  starts.push((first.length ? first : cand)[Math.floor(rnd() * (first.length || cand.length))].id);
  while (starts.length < o.civs && cand.length) { let best = -1, bs = -1; for (const p of cand) { let d = 1e9; for (const s of starts) d = Math.min(d, Math.hypot(provs[s].x - p.x, provs[s].z - p.z)); d *= .86 + rnd() * .28; if (d > bs) { bs = d; best = p.id; } } if (bs < 16) break; starts.push(best); }
  // The human start goes to whoever has a neighbor within reach and room to grow.
  const reach = starts.map(s => { const p = provs[s]; let near = 1e9; for (const q of starts) if (q !== s && provs[q].mass === p.mass) near = Math.min(near, Math.hypot(provs[q].x - p.x, provs[q].z - p.z)); return Math.abs(near - 48) + (near > 1e8 ? 1e6 : 0) - landNb(p) * 6 - (p.coast ? 8 : 0); });
  const pi = reach.indexOf(Math.min(...reach)); [starts[0], starts[pi]] = [starts[pi], starts[0]];
  for (const s of starts) { provs[s].terrain = 'grass'; const nb = provs[s].nb.filter(n => provs[n].land); if (nb[0] !== undefined) { provs[nb[0]].res = 'wheat'; if (provs[nb[0]].terrain === 'mountain') provs[nb[0]].terrain = 'plains'; } if (nb[1] !== undefined) provs[nb[1]].terrain = 'forest'; if (nb[2] !== undefined) { provs[nb[2]].terrain = 'hills'; } }
  const dStart = (p: Prov) => Math.min(...starts.map(s => Math.hypot(provs[s].x - p.x, provs[s].z - p.z)));
  const taken = new Set<number>(starts);
  // independent settlements; one deliberately within easy reach of the player
  const villages: number[] = [], vWant = Math.round(N / 24);
  const vc = provs.filter(p => p.land && p.terrain !== 'mountain' && dStart(p) > 20).sort((a, b) => (Math.hypot(a.x - provs[starts[0]].x, a.z - provs[starts[0]].z)) - (Math.hypot(b.x - provs[starts[0]].x, b.z - provs[starts[0]].z)));
  if (vc[0]) { const v = vc.find(p => p.mass === provs[starts[0]].mass) || vc[0]; villages.push(v.id); taken.add(v.id); }
  for (let t = 0; t < 400 && villages.length < vWant; t++) { const p = vc[Math.floor(rnd() * vc.length)]; if (p && !taken.has(p.id) && villages.every(v => Math.hypot(provs[v].x - p.x, provs[v].z - p.z) > 26)) { villages.push(p.id); taken.add(p.id); } }
  // natural wonders, discoveries, resources
  const nats = Object.keys(NATURAL);
  for (const k of nats) for (let t = 0; t < 200; t++) { const p = provs[Math.floor(rnd() * count)]; if (p.land && !taken.has(p.id) && dStart(p) > 22 && (k !== 'volcano' || ['hills', 'mountain'].includes(p.terrain))) { p.nat = k; taken.add(p.id); break; } }
  for (const p of provs) {
    if (!p.land || taken.has(p.id)) continue; const near = dStart(p), r = rnd();
    if (r < (near < 30 ? .42 : .26)) { const q = rnd(); p.site = q < .2 ? 'ruins' : q < .4 ? 'cache' : q < .55 ? 'hermit' : q < .68 ? 'survivors' : q < .82 ? 'relic' : near > 14 ? 'raiders' : 'cache'; }
  }
  const opts: Record<string, string[]> = { plains: ['wheat', 'horses', 'game'], grass: ['wheat', 'horses', 'game'], forest: ['timber', 'game', 'spices'], jungle: ['spices', 'gems', 'timber'], desert: ['goldvein', 'spices', 'gems'], tundra: ['game', 'copper', 'gems'], hills: ['copper', 'marble', 'goldvein'], mountain: ['copper', 'gems', 'marble'] };
  for (const p of provs) if (p.land && !p.res && !p.nat && !starts.includes(p.id) && rnd() < .3 * o.abundance) { const l = p.coast && rnd() < .3 ? ['fish'] : opts[p.terrain]; p.res = l[Math.floor(rnd() * l.length)]; if (!RESOURCES[p.res]) p.res = null; }
  // guarantee: something to discover right next to the player, and ore + horses nearby
  const home = provs[starts[0]], ring2 = [...new Set(home.nb.flatMap(n => provs[n].land ? provs[n].nb : []))].map(i => provs[i]).filter(p => p.land && p.id !== home.id && !home.nb.includes(p.id) && !taken.has(p.id));
  if (ring2[0]) ring2[0].site = 'cache'; if (ring2[1]) ring2[1].site = 'ruins'; if (ring2[2]) { ring2[2].site = 'raiders'; } if (ring2[3]) ring2[3].res = 'horses';
  for (const p of provs) if (p.land && !['desert', 'tundra', 'mountain'].includes(p.terrain) && rnd() < .3) p.river = true;
  return { seed: o.seed, W, H, R, rw, rh, pid, provs, starts, villages, landCount: provs.filter(p => p.land).length };
}

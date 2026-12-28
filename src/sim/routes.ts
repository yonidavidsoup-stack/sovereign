import type { Army, Game } from './core'; import { partners, tradeValue } from './econ'; import { provName } from './places'; import { isFleet, isScout } from './war';
/** Trade roads. A trade agreement opens a road between the two capitals. Its income depends on who owns the land along it and on who rules the water it crosses. */
export const OWN = .08, OWN_MAX = .64, GUARD = .3, CUT = .6, ROBBED = .3, PRIZE = .5;
const memo = new WeakMap<object, Map<string, number[]>>();
/** Every province on the way from one capital to the other, both capitals included. The same road in both directions. */
export function roadPath(g: Game, a: number, b: number): number[] {
  let A = g.civ(a).capital, B = g.civ(b).capital; const flip = A > B; if (flip) [A, B] = [B, A]; let M = memo.get(g.geo); if (!M) memo.set(g.geo, M = new Map()); const k = A + '_' + B; let r = M.get(k);
  if (!r) { const P = g.geo.provs, D = new Map<number, number>([[A, 0]]), prev = new Map<number, number>(), open = new Set([A]); r = []; while (open.size) { let c = -1, d = 1e9; for (const o of open) if (D.get(o)! < d) { d = D.get(o)!; c = o; } open.delete(c); if (c === B) { let q = B; r = [B]; while (prev.has(q)) { q = prev.get(q)!; r.push(q); } r.reverse(); break; } for (const n of P[c].nb) { const w = d + Math.hypot(P[n].x - P[c].x, P[n].z - P[c].z) / 12 * (P[n].land ? P[n].terrain === 'mountain' ? 2.6 : 1 : .8) + (P[n].land !== P[c].land ? 1.2 : 0); if (w < (D.get(n) ?? 1e9)) { D.set(n, w); prev.set(n, c); open.add(n); } } } M.set(k, r); }
  return flip ? [...r].reverse() : r;
}
/** Fleets by the water they stand in or beside. Built once per recount. */
export function fleets(g: Game) { const m = new Map<number, Army[]>(); for (const a of Object.values(g.s.armies)) if (isFleet(a)) for (const p of [a.prov, ...g.geo.provs[a.prov].nb]) if (!g.geo.provs[p].land) { const l = m.get(p); if (l) l.push(a); else m.set(p, [a]); } return m; }
export interface Road { who: number; path: number[]; /** Land between the two capitals. */ land: number[]; sea: number[]; /** Pieces of that land you own. */ mine: number[]; /** Free land on the way. */ free: number[]; guard: boolean; /** The nation whose ships cut the road. */ cut: number; /** Where raiders or hostile soldiers rob the traders, or -1. */ robbed: number; mul: number; base: number; gold: number }
export function road(g: Game, me: number, who: number, F = fleets(g)): Road {
  const path = roadPath(g, me, who), mid = path.slice(1, -1), P = g.geo.provs, land = mid.filter(p => P[p].land), sea = mid.filter(p => !P[p].land), mine = land.filter(p => g.s.provs[p].o === me), free = land.filter(p => g.s.provs[p].o < 0); let guard = false, cut = -1, robbed = -1;
  for (const p of sea) for (const a of F.get(p) || []) { if (a.civ === me || a.civ === who || g.allied(a.civ, me)) guard = true; else if (g.hostile(a.civ, me) || g.hostile(a.civ, who)) cut = a.civ; } if (guard) cut = -1; if (land.length) { const on = new Set(land); for (const p of land) if (g.s.provs[p].site === 'raiders') robbed = p; for (const id in g.s.armies) { const a = g.s.armies[id]; if (on.has(a.prov) && !isScout(a) && (g.hostile(a.civ, me) || g.hostile(a.civ, who)) && a.civ !== who) robbed = a.prov; } }
  const mul = (1 + Math.min(OWN_MAX, mine.length * OWN) + (guard ? GUARD : 0)) * (cut >= 0 ? 1 - CUT : 1) * (robbed >= 0 ? 1 - ROBBED : 1), base = tradeValue(g, me, who) * (1 + g.mod(me, 'tradePct')); return { who, path, land, sea, mine, free, guard, cut, robbed, mul, base, gold: base * mul };
}
export const roads = (g: Game, me: number) => { const F = fleets(g); return partners(g, me).map(o => road(g, me, o, F)).sort((a, b) => b.gold - a.gold); };
/** What is good or bad about a road, in words. */
export function roadNotes(g: Game, r: Road): { t: string; good: boolean }[] {
  const l: { t: string; good: boolean }[] = [], pc = (n: number) => Math.round(n * 100) + '%'; if (r.mine.length) l.push({ t: `You own ${r.mine.length} of ${r.land.length} pieces of land along it: +${pc(Math.min(OWN_MAX, r.mine.length * OWN))}`, good: true }); if (r.guard) l.push({ t: `Friendly ships guard it: +${pc(GUARD)}`, good: true });
  if (r.cut >= 0) l.push({ t: `Ships of ${g.nameFor(g.s.player, r.cut)} stop your traders: -${pc(CUT)}`, good: false }); if (r.robbed >= 0) l.push({ t: `Traders are robbed at ${provName(g, r.robbed)}: -${pc(ROBBED)}`, good: false }); return l;
}
/** Traders draw maps: both sides see the land along a new road. */
export function mapRoad(g: Game, a: number, b: number) { for (const p of roadPath(g, a, b)) for (const x of [a, b]) g.civ(x).explored[p] = 1; }

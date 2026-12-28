import type { Army, City, Game } from './core';
import * as W from './war'; import * as E from './econ'; import { warBlock } from './dip'; import { guardOf, placeName } from './ally'; import { odds, powerOf, seaRisk, type ODDS } from './advice'; import { dread, haul } from './plunder'; import { UNITS } from '../data/units'; import { TECHS } from '../data/techs';
/** What you could do to another nation, and how it would probably go. Changes nothing. */
type Odds = (typeof ODDS)[number];
export interface Strike { prov: number; name: string; def: number; o: Odds; t: number; sea: number; ids: number[]; pw: number; /** You can see the place right now. */ seen: boolean }
export interface Foray extends Strike { gold: number; food: number; /** How many of their provinces could be pillaged. */ n: number }
export interface Plan { civ: number; war: boolean; /** Why war is impossible, or empty. */ block: string; nap: boolean; mine: number; theirs: number; allies: string[]; tribute: { v: number; paid: boolean }; city: Strike | null; raid: Foray | null; /** Why there is nothing to attack. */ why: string; /** Units to train before their easiest city is a likely win. */ more: number; raiding: Army[]; busy: Army[] }

/** Paths and defenders depend on being at war, so the question is asked as if war had begun. The state is put back at once. */
function asIfWar<R>(g: Game, a: number, b: number, f: () => R): R { const p = g.pair(a, b), was = p.war, tr = p.tr; if (was) return f(); try { p.war = true; p.tr = {}; return f(); } finally { p.war = was; p.tr = tr; } }
export const soldiers = (g: Game) => g.c(g.s.player).armies.filter(a => !W.isScout(a) && !W.isFleet(a));
const flat = (g: Game, a: number, b: number) => Math.hypot(g.geo.provs[a].x - g.geo.provs[b].x, g.geo.provs[a].z - g.geo.provs[b].z);

export function warPlan(g: Game, f: number): Plan {
  const me = g.s.player, c = g.player, F = g.civ(f), p = g.pair(me, f), all = soldiers(g), l = all.filter(a => !a.battle), vis = g.c(me).vis;
  const out: Plan = { civ: f, war: p.war, block: p.war ? '' : warBlock(g, me, f), nap: !!p.tr.nap, mine: Math.round(powerOf(g, all)), theirs: Math.round(g.c(f).power), allies: g.s.civs.filter(x => x.alive && x.id !== f && x.id !== me && g.pair(f, x.id).tr.ally).map(x => g.nameFor(me, x.id)), tribute: { v: dread(g, me, f), paid: (F.next['trib' + me] || 0) > g.s.time }, city: null, raid: null, why: '', more: 0, raiding: all.filter(a => a.auto && a.mode === 'raid'), busy: l.filter(a => a.path.length > 0) };
  const known = g.c(f).cities.filter(x => c.explored[x.prov]); if (!l.length) { out.why = all.length ? 'All your soldiers are fighting.' : 'You have no soldiers yet.'; return out; } const lead = [...l].sort((a, b) => g.armyPower(b) - g.armyPower(a))[0], pw = powerOf(g, l), ids = l.map(a => a.id);
  asIfWar(g, me, f, () => {
    const look = (x: City): Strike | null => { const r = x.prov === lead.prov ? [] : W.findPath(g, lead, x.prov); if (!r) return null; const def = guardOf(g, me, x.prov), sea = seaRisk(g, l, r), land = odds(pw, def); return { prov: x.prov, name: x.name, def, o: sea && sea.o.r < land.r ? sea.o : land, t: W.eta(g, lead, r), sea: sea?.foe || 0, ids, pw, seen: !!vis[x.prov] }; };
    out.city = known.sort((a, b) => flat(g, a.prov, lead.prov) - flat(g, b.prov, lead.prov)).slice(0, 5).map(look).filter(x => x !== null).sort((a, b) => b.o.r - a.o.r || a.t - b.t)[0] || null;
    const mass = (a: number) => g.geo.provs[a].mass, land = g.c(f).provs.filter(x => c.explored[x] && !g.cityAt(x) && g.geo.provs[x].land && (g.s.provs[x].raid || 0) <= g.s.time); let bw = 0;
    for (const a of l) { const ap = g.armyPower(a), near = land.filter(x => mass(x) === mass(a.prov)).sort((x, y) => flat(g, x, a.prov) - flat(g, y, a.prov)); for (const x of near.slice(0, 5)) { const def = guardOf(g, me, x), o = odds(ap, def); if (o.r < 1.15) continue; const r = x === a.prov ? [] : W.findPath(g, a, x); if (!r) continue; const t = W.eta(g, a, r), h = haul(g, { ...a, prov: x }), w = h.gold / (t + 15); if (w > bw) { bw = w; out.raid = { prov: x, name: placeName(g, x), def, o, t, sea: 0, ids: [a.id], pw: ap, seen: !!vis[x], ...h, n: near.length }; } } }
  });
  if (!out.city) out.why = !known.length ? 'You have not found any of their cities. Send a scout.' : !g.mod(me, 'embark') ? `Your soldiers cannot reach them. Crossing water needs ${TECHS.find(t => t.mods?.embark)?.name || 'a later technology'}.` : 'There is no open way to their cities. The land between may belong to somebody else.';
  else if (out.city.o.r < 1.15) { const n = l.reduce((s, a) => s + a.units.length, 0); out.more = Math.max(1, Math.ceil((out.city.def * 1.2 - pw) / Math.max(1, pw / n))); }
  return out;
}
/** The best soldiers your cities can start training now, spread over them. */
export function recruits(g: Game, n: number): { city: number; u: string }[] {
  const me = g.s.player, left: Record<string, number> = { ...g.player.res }, out: { city: number; u: string }[] = [], wait: Record<number, number> = {}, cs = g.c(me).cities; let turn = 0;
  while (out.length < n && turn < cs.length) { const x = [...cs].sort((a, b) => a.tq.length + (wait[a.id] || 0) - b.tq.length - (wait[b.id] || 0))[turn], u = x.tq.length + (wait[x.id] || 0) > 5 ? undefined : UNITS.filter(u => ['melee', 'spear', 'ranged', 'mounted'].includes(u.cls) && !E.unitAvail(g, x, u.id) && Object.entries(E.unitCost(g, me, u.id)).every(([k, v]) => left[k] >= v!)).sort((a, b) => b.age - a.age || b.atk + b.def - a.atk - a.def)[0]; if (!u) { turn++; continue; } for (const [k, v] of Object.entries(E.unitCost(g, me, u.id))) left[k] -= v!; wait[x.id] = (wait[x.id] || 0) + 1; out.push({ city: x.id, u: u.id }); }
  return out;
}

import type { Deal, Game } from './core'; import type { Cost } from '../data/types'; import { RESOURCES } from '../data/events'; import { NATURAL } from '../data/events'; import * as E from './econ'; import { price } from './market'; import { dealIssue } from './dip'; import { road, roads, OWN } from './routes'; import { provName } from './places';
/** Land you can get right now, and what it costs: free land from the wild, and land another nation would sell. */
export interface Plot { p: number; name: string; /** Seller, or -1 for free land. */ who: number; cost: Cost; gold: number; ok: boolean; d?: Deal; why: string[]; score: number }
/** The offer that `who` would sign for one province, or the reason why not. */
export function landOffer(g: Game, p: number): { d?: Deal; gold: number; no: string } {
  const me = g.s.player, who = g.s.provs[p].o; if (who < 0 || who === me) return { gold: 0, no: 'Nobody owns this land.' }; const F = g.civ(who); if (F.kind === 'barb') return { gold: 0, no: 'Raiders do not sell land.' }; if (!g.knows(me, who)) return { gold: 0, no: 'You have not met its owner.' }; if (g.pair(me, who).war) return { gold: 0, no: 'You are at war with its owner. Take it, or make peace first.' }; if (p === F.capital) return { gold: 0, no: 'No nation sells its capital.' };
  const base: Deal = { from: me, to: who, give: [], get: [{ k: 'prov', n: p }] }, no = dealIssue(g, base); if (no) return { gold: 0, no }; const gold = Math.max(5, price(g, base)); return { d: { ...base, give: [{ k: 'gold', n: gold }] }, gold, no: '' };
}
const text = (c: Cost) => c.gold || 0;
/** Why this piece of land is worth having, the best reason first. */
export function landWhy(g: Game, p: number, on = onRoads(g)): string[] {
  const G = g.geo.provs[p], me = g.s.player, c = g.player, out: string[] = []; for (const who of on.get(p) || []) out.push(`On your trade road with ${g.civ(who).name}: +${Math.round(OWN * 100)}% income from it`); if (G.nat) out.push(`${NATURAL[G.nat].name}: ${NATURAL[G.nat].text}`); if (G.res && RESOURCES[G.res] && (!RESOURCES[G.res].tech || c.techs[RESOURCES[G.res].tech!])) out.push(`${RESOURCES[G.res].name}: ${RESOURCES[G.res].text}`);
  if (G.coast && !g.c(me).provs.some(x => g.geo.provs[x].coast)) out.push('Your first coast. A city there can build ships'); if (G.terrain !== 'mountain' && !g.cityAt(p) && !G.nb.some(n => g.cityAt(n))) out.push('Room for a new city'); return out;
}
export function onRoads(g: Game) { const m = new Map<number, number[]>(); for (const r of roads(g, g.s.player)) for (const p of r.land) m.set(p, [...(m.get(p) || []), r.who]); return m; }
export function plots(g: Game): Plot[] {
  const me = g.s.player, c = g.player, on = onRoads(g), reach = E.reach(g, me), out: Plot[] = [];
  for (const [p, d] of reach) { if (!d || !g.geo.provs[p].land) continue; const o = g.s.provs[p].o; if (o === me) continue; const why = landWhy(g, p, on), G = g.geo.provs[p], base = (on.get(p)?.length || 0) * 40 + (G.nat ? 45 : 0) + (G.res ? 22 : 0) + why.length * 6 - d * 7;
    if (o < 0) { if (E.canClaim(g, me, p)) continue; const cost = E.claimCost(g, me, p); out.push({ p, name: provName(g, p), who: -1, cost, gold: text(cost), ok: g.can(me, cost), why, score: base + 20 }); }
    else if (d <= 2 || on.has(p)) { const x = landOffer(g, p); if (!x.d) continue; out.push({ p, name: g.cityAt(p)?.name || provName(g, p), who: o, cost: { gold: x.gold }, gold: x.gold, ok: c.res.gold >= x.gold, d: x.d, why: g.cityAt(p) ? ['A whole city, with its people and buildings', ...why] : why, score: base + (g.cityAt(p) ? -30 : 0) }); } }
  return out.sort((a, b) => (b.ok ? 25 : 0) + b.score - (a.ok ? 25 : 0) - a.score);
}
export { road };

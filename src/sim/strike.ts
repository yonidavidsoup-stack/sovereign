import type { Army, Game } from './core'; import * as W from './war'; import { warBlock } from './dip'; import { guardOf, placeName } from './ally'; import { forecast, odds, ODDS, powerOf } from './advice';
/** Attacking whatever was clicked: which armies would go, what they would meet, and what it would start. */
export interface Strike { p: number; name: string; /** Owner of the target, or -1. */ who: number; /** This attack would begin a war. */ war: boolean; ids: number[]; mine: number; def: number; o: (typeof ODDS)[number]; t: number; sea: number; /** What else would happen, in plain words. */ also: string[]; no: string }
/** The nation that is hit by an attack on a place. `who` names the owner of an army that stands there. */
const victim = (g: Game, p: number, who = -1) => { const me = g.s.player, o = who >= 0 ? who : g.cityAt(p)?.civ ?? g.s.provs[p].o; if (o >= 0 && o !== me) return o; return Object.values(g.s.armies).find(a => a.prov === p && g.hostile(me, a.civ))?.civ ?? -1; };
/** Reads the map as it would be once the war has begun. Puts everything back. */
function asIfWar<T>(g: Game, who: number, f: () => T): T { const me = g.s.player; if (who < 0 || g.civ(who).kind === 'barb' || g.pair(me, who).war) return f(); const p = g.pair(me, who); p.war = true; try { return f(); } finally { p.war = false; } }
/** Nearest armies first, until there are enough of them. */
export function planStrike(g: Game, p: number, pick?: number[], owner = -1): Strike {
  const me = g.s.player, who = victim(g, p, owner), peace = who >= 0 && g.civ(who).kind !== 'barb' && !g.pair(me, who).war, out: Strike = { p, name: g.cityAt(p)?.name || placeName(g, p), who, war: peace, ids: [], mine: 0, def: 0, o: ODDS[4], t: 0, sea: 0, also: [], no: '' };
  if (!g.geo.provs[p].land && !(pick || []).length) { /* fleets are sent by hand */ return { ...out, no: 'Pick a fleet first, then click here.' }; } if (who < 0) return { ...out, no: 'Nobody to attack here.' }; if (!g.player.explored[p]) return { ...out, no: 'You have not seen this place yet.' };
  if (peace) { const b = warBlock(g, me, who); if (b) return { ...out, no: b }; }
  return asIfWar(g, who, () => {
    const land = !!g.geo.provs[p].land, all = g.c(me).armies.filter(a => !a.battle && !W.isScout(a) && W.isFleet(a) !== land && (!pick || pick.includes(a.id))); if (!all.length) return { ...out, no: pick ? 'These cannot fight here.' : 'You have no soldiers. Train some in a city first.' };
    const near = all.map(a => ({ a, r: a.prov === p ? [] as number[] : W.findPath(g, a, p) })).filter((x): x is { a: Army; r: number[] } => !!x.r).map(x => ({ a: x.a, t: x.r.length ? W.eta(g, x.a, x.r) : 0 })).sort((x, y) => x.t - y.t); if (!near.length) return { ...out, no: 'Your soldiers cannot get there yet. Water or closed land lies in between.' };
    const def = guardOf(g, me, p), use: Army[] = []; for (const x of near) { if (!pick && use.length && powerOf(g, use) >= def * 1.7) break; use.push(x.a); }
    const f = forecast(g, use, p), also: string[] = [];
    if (peace) { const F = g.civ(who), pr = g.pair(me, who), pals = g.s.civs.filter(c => c.alive && c.id !== me && c.id !== who && c.kind === 'major' && g.pair(c.id, who).tr.ally && !g.pair(c.id, me).war); if (pr.tr.nap) also.push('You break a pact. Every nation will trust you less.'); if (pr.tr.trade) also.push(`Your trade with ${F.name} ends.`); if (pals.length) also.push(`${pals.map(c => g.nameFor(me, c.id)).join(' and ')} may join ${F.name}.`); const r = g.c(who).power / Math.max(1, g.c(me).power); if (r > 1.25) also.push(`Their whole army is ${r >= 10 ? 'far' : r.toFixed(1) + ' times'} ${r >= 10 ? 'stronger than' : 'as strong as'} yours.`); }
    if (f.sea) also.push(`Enemies with ${Math.round(f.sea)} strength wait at sea on the way.`);
    return { ...out, ids: use.map(a => a.id), mine: f.mine, def, o: odds(f.mine, def), t: f.t, sea: f.sea, also };
  });
}

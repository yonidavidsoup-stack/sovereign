import { Game, type Army, type City } from './core'; import type { ResId } from '../data/types';
import { UNIT } from '../data/units'; import { BLD } from '../data/buildings'; import { wealth } from '../data/ages'; import { RESOURCES } from '../data/events';
import { adjacent, stats } from './dip'; import { bump, giveXp } from './econ'; import { isFleet, isScout, score } from './war'; import { placeName, type Fx } from './ally';
/** Taking things from people: threats, pillage and sacked cities. */

// ---------------------------------------------------------------- threats
/** Seconds after a refused demand in which the threat must be carried out, or it counts as a bluff. */
export const BLUFF = 120, BLUFF_MEMORY = 900;
export const bluffs = (g: Game, me: number) => Object.entries(g.civ(me).next).filter(([k, t]) => k.startsWith('bluff') && t < g.s.time && t > g.s.time - BLUFF_MEMORY).length;
/** Nations that paid you lately. The others hear of it, and dig in. */
export const squeezed = (g: Game, me: number) => g.s.civs.filter(c => c.alive && (c.next['trib' + me] || 0) > g.s.time).length;
/** How ready a nation is to pay up. Above zero they do. */
export function dread(g: Game, me: number, to: number) { let help = 0; for (const c of g.s.civs) if (c.alive && c.id !== me && c.id !== to && g.pair(c.id, to).tr.ally) help += g.c(c.id).power * .4; const r = g.c(me).power / Math.max(8, g.c(to).power + help); return Math.min(120, (r - 1.15) * 55) + (adjacent(g, to, me) ? 12 : -18) - bluffs(g, me) * 25 - squeezed(g, me) * 9 - (g.persona(to).war - .8) * 16 + (stats(g, to, me).fear - 40) * .2; }
/** Answers "pay me or else". The state changes only through the returned effects. */
export function demand(g: Game, me: number, to: number, n: number, r: ResId): { yes: boolean; txt: string; mood: number; fx: Fx[] } {
  const L = g.civ(to), C = g.civ(me), paid = (L.next['trib' + me] || 0) - g.s.time, no = (txt: string, mood = -12, fx: Fx[] = []) => ({ yes: false, txt, mood, fx });
  if (g.allied(me, to)) return no('We are allies. I will pretend I did not hear that.', -10); if (paid > 0) return no(`We have already paid you. Come back in ${Math.ceil(paid / 48)} year${paid > 48 ? 's' : ''}, or do not.`, -6);
  if (dread(g, me, to) < 0) { const mine = Math.round(g.c(to).power), yours = Math.round(g.c(me).power), b = bluffs(g, me); return no(b ? 'You have threatened people before, and then nothing happened. We pay nothing.' : yours < mine * 1.2 ? `You have ${yours} strength, and we have ${mine}. We pay nothing.` : !adjacent(g, to, me) ? 'Your army is a long way from here. We pay nothing.' : 'We would rather fight than pay.', -12, [{ k: 'bluff' }]); }
  const cap = Math.floor(Math.min(L.res[r] * .45, 160 * wealth(L.age) * (L.kind === 'minor' ? .8 : 1.4)) / 5) * 5; if (cap < 15) return no(`There is nothing to take. We have ${Math.floor(L.res[r])} ${r}.`, -6); const pay = Math.min(n || cap, cap); return { yes: true, txt: `${pay < n ? `We can give you ${pay} ${r}, and not more.` : `Take your ${pay} ${r}.`} Now leave us alone.`, mood: 0, fx: [{ k: 'tribute', r, n: pay }] };
}
export function takeTribute(g: Game, from: number, me: number, r: ResId, n: number) { const L = g.civ(from); n = Math.min(n, Math.floor(L.res[r])); if (n <= 0) return; L.res[r] -= n; g.civ(me).res[r] += n; L.next['trib' + me] = g.s.time + 288; g.addMem(from, me, 'war', -14, `${g.civ(me).name} squeezed tribute out of us`); bump(g.civ(me), 'tributes'); giveXp(g, g.civ(me), 8); g.news('loot', `${L.name} paid ${n} ${r} in tribute.`, { civ: from }); }

// ---------------------------------------------------------------- pillage
/** Seconds before a pillaged province has anything worth taking again. It yields little until then. */
export const REST = 240;
export function pillageIssue(g: Game, me: number, a: Army): string {
  const P = g.s.provs[a.prov]; if (a.battle) return 'In battle.'; if (isFleet(a) || isScout(a)) return 'Only soldiers can pillage.'; if (P.o < 0 || P.o === me || !g.hostile(me, P.o) || g.civ(P.o).kind === 'barb') return 'March onto enemy land first.'; if (a.path.length) return 'Halt the army first.'; if (g.cityAt(a.prov)) return 'Take the city first.'; if (g.s.battles.some(b => !b.over && b.prov === a.prov)) return 'There is a battle here.'; return (P.raid || 0) > g.s.time ? 'Nothing is left to take here.' : '';
}
/** What this army would carry off. Riders carry more, and a lone unit cannot carry much. */
export function haul(g: Game, a: Army) { const P = g.s.provs[a.prov], G = g.geo.provs[a.prov], F = g.civ(P.o), ride = a.units.filter(u => UNIT[u.t].cls === 'mounted').length / Math.max(1, a.units.length), v = (60 + P.dev * 32 + (G.res && RESOURCES[G.res] ? 26 : 0)) * wealth(F?.age || 0) * (1 + ride * .5) * Math.min(1, .3 + a.units.length * .2) * (1 + g.mod(a.civ, 'lootPct')); return { gold: Math.round(v), food: Math.round(v * .6) }; }
export function pillage(g: Game, a: Army) {
  const P = g.s.provs[a.prov], F = g.civ(P.o), C = g.civ(a.civ), l = haul(g, a), pl = g.s.player; g.gain(C.id, l); g.gain(F.id, { gold: -Math.round(l.gold * .6), food: -l.food }); P.raid = g.s.time + REST; if (P.dev > 0 && g.rng.chance(.5)) P.dev--; a.hold = 2.5; for (const u of a.units) u.xp += 3; F.weary += 1; C.weary = Math.max(0, C.weary - 1.5); score(g, C.id, F.id, 2); g.addMem(F.id, C.id, 'war', -4, `${C.name} pillaged our land`); bump(C, 'pillaged'); giveXp(g, C, 6); g.dirty = true;
  if (C.id === pl) { g.signal({ k: 'loot', prov: a.prov, txt: `Pillaged ${placeName(g, a.prov)}: +${l.gold} gold, +${l.food} food.` }); g.news('loot', `You pillaged ${placeName(g, a.prov)} for ${l.gold} gold and ${l.food} food.`, { prov: a.prov, civ: pl, hist: false }); } else if (F.id === pl) g.news('war', `${C.name} pillaged ${placeName(g, a.prov)}. It yields little for a while.`, { prov: a.prov, civ: C.id, big: !(F.next.raided > g.s.time), hist: false }); if (F.id === pl) F.next.raided = g.s.time + 30;
}

// ---------------------------------------------------------------- sacked cities
/** Seconds after the fall of a city in which it can still be sacked. */
export const SACK = 120;
export const sackIssue = (g: Game, me: number, c: City) => c.civ !== me ? 'Not your city.' : !c.taken || g.s.time - c.taken > SACK ? 'Only a city you have just conquered can be sacked.' : '';
export const sackGold = (g: Game, c: City) => Math.round((150 + c.pop * 10) * wealth(g.civ(c.orig)?.age ?? g.civ(c.civ).age) * (1 + g.mod(c.civ, 'lootPct')));
export function sack(g: Game, c: City) {
  const C = g.civ(c.civ), n = sackGold(g, c); g.gain(C.id, { gold: n }); c.pop = Math.max(2, c.pop * .5); c.loyal = Math.max(15, c.loyal - 12); delete c.taken; const keep = c.b.filter(b => BLD[b.id].wonder), rest = c.b.filter(b => !BLD[b.id].wonder); c.b = [...keep, ...rest.filter(() => !g.rng.chance(.4))]; bump(C, 'sacked'); giveXp(g, C, 15); for (const m of C.met) if (g.civ(m).alive && g.civ(m).kind !== 'barb') g.addMem(m, C.id, 'war', m === c.orig ? -20 : -6 * Math.max(.3, 1.6 - g.persona(m).war), `${C.name} sacked ${c.name}`);
  g.news('loot', `${C.name} sacked ${c.name} and carried off ${n} gold.`, { big: C.id === g.s.player || c.orig === g.s.player, prov: c.prov, civ: C.id }); g.dirty = true;
}

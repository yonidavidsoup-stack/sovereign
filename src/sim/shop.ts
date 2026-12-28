import type { Civ, Game } from './core'; import type { Cost } from '../data/types'; import * as E from './econ'; import { GOOD, GOODS, SHOP, type GoodDef } from '../data/goods'; import { TECHS } from '../data/techs';
/** The market where nations buy lasting treasures. Its stock changes with the age and grows as the age goes on. */
export const shopName = (c: Civ) => SHOP[c.age] || SHOP[SHOP.length - 1];
/** Technologies of one age that a nation knows, whatever age it is in now. */
export const learned = (c: Civ, age: number) => TECHS.reduce((n, t) => n + (t.age === age && c.techs[t.id] ? 1 : 0), 0);
export const goodCost = (g: Game, d: GoodDef): Cost => ({ gold: Math.max(5, Math.round(d.price * E.costMul(g))) });
/** Empty when it can be bought, apart from the price. */
export function goodIssue(c: Civ, id: string): string {
  const d = GOOD[id]; if (!d) return 'Nobody sells that.'; if (c.goods?.includes(id)) return 'You have it already.'; if (d.age > c.age) return 'Nobody has made one yet.';
  const n = d.at - learned(c, d.age); return d.age === c.age && n > 0 ? `Arrives after ${n} more ${n > 1 ? 'technologies' : 'technology'} of this age.` : '';
}
/** What the market shows: everything you can buy, the newest first, and what arrives next. */
export function stock(c: Civ): { now: GoodDef[]; soon: GoodDef[] } { const l = GOODS.filter(d => d.age <= c.age && !c.goods?.includes(d.id)); return { now: l.filter(d => !goodIssue(c, d.id)).reverse(), soon: l.filter(d => goodIssue(c, d.id)) }; }
export function buyGood(g: Game, c: Civ, id: string): string {
  const e = goodIssue(c, id); if (e) return e; const d = GOOD[id], cost = goodCost(g, d); if (!g.can(c.id, cost)) return 'Not enough gold.'; g.spend(c.id, cost); (c.goods ||= []).push(id);
  if (c.id === g.s.player) g.news('trade', `${c.name} bought ${d.name}. ${d.text}`, { civ: c.id }); g.dirty = true; return '';
}

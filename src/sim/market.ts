import type { Civ, Deal, Game, Item } from './core';
import { TREATY, dealIssue, evaluate, legal, worth } from './dip'; import { canAge, techCost, tradeValue } from './econ'; import type { ResId } from '../data/types'; import { TECHS, TECH } from '../data/techs';
/** The trade table: every deal other leaders would sign now, with its price. Reads only; the deals are signed through the normal `deal` command. */

/** One seller of a technology. `gold` is what they ask; `swap` is one of your own technologies they would take instead. */
export interface Seller { who: number; gold: number; d: Deal; /** You have the gold. */ ok: boolean; swap?: string; sd?: Deal }
export interface Learn { id: string; sellers: Seller[] }
export interface Teach { id: string; who: number; gold: number; d: Deal }
export interface Pact { k: Item['k']; who: number; gold: number; d: Deal; ok: boolean; /** Gold a month, for trade agreements. */ inc: number }
export interface Table { learn: Learn[]; teach: Teach[]; pacts: Pact[]; /** Nations at the table. */ open: number; /** Nations that will not trade because you are at war. */ shut: number }

const step5 = (n: number) => Math.ceil(n / 5) * 5;
/** The gold that must be added before `d.to` signs. */
export function price(g: Game, d: Deal): number { const v = evaluate(g, d); if (v >= 0) return 0; const each = worth(g, d.to, d.from, { k: 'gold', n: 100 }, true) / 100; return step5(-v / each + .01); }
/** The most gold `d.to` would pay for what is offered. They keep some for themselves. */
export function pays(g: Game, d: Deal): number { const v = evaluate(g, d), each = -worth(g, d.to, d.from, { k: 'gold', n: 100 }, false) / 100; return Math.floor(Math.min(v / each - .01, g.civ(d.to).res.gold * .6) / 5) * 5; }
const withGold = (d: Deal, n: number): Deal => n ? { ...d, give: [...d.give, { k: 'gold', n }] } : d;

export function sellersOf(g: Game, id: string, l: Civ[]): Seller[] {
  const me = g.s.player, c = g.player, out: Seller[] = [];
  for (const F of l) {
    if (legal(g, F.id, me, { k: 'tech', id })) continue; const base: Deal = { from: me, to: F.id, give: [], get: [{ k: 'tech', id }] }, gold = Math.max(5, price(g, base)), s: Seller = { who: F.id, gold, d: withGold(base, gold), ok: c.res.gold >= gold }, short = -evaluate(g, base);
    const mine = TECHS.filter(t => c.techs[t.id] && !legal(g, me, F.id, { k: 'tech', id: t.id })).map(t => ({ id: t.id, w: worth(g, F.id, me, { k: 'tech', id: t.id }, true) })).filter(t => t.w >= short).sort((a, b) => a.w - b.w)[0]; if (mine) { s.swap = mine.id; s.sd = { ...base, give: [{ k: 'tech', id: mine.id }] }; } out.push(s);
  }
  return out.sort((a, b) => a.gold - b.gold);
}
export const tradersOf = (g: Game) => g.player.met.map(m => g.civ(m)).filter(x => x.alive && x.kind === 'major');
export function tradeTable(g: Game): Table {
  const me = g.s.player, c = g.player, all = tradersOf(g), l = all.filter(x => !g.pair(me, x.id).war);
  const learn = TECHS.filter(t => !c.techs[t.id] && l.some(x => x.techs[t.id])).map(t => ({ id: t.id, sellers: sellersOf(g, t.id, l) })).filter(x => x.sellers.length).sort((a, b) => (b.sellers[0].ok ? 1 : 0) - (a.sellers[0].ok ? 1 : 0) || TECH[b.id].age - TECH[a.id].age || a.sellers[0].gold / techCost(g, me, a.id) - b.sellers[0].gold / techCost(g, me, b.id));
  const teach: Teach[] = []; for (const F of l) for (const t of TECHS) if (c.techs[t.id] && !legal(g, me, F.id, { k: 'tech', id: t.id })) { const base: Deal = { from: me, to: F.id, give: [{ k: 'tech', id: t.id }], get: [] }, gold = pays(g, base); if (gold >= 10) teach.push({ id: t.id, who: F.id, gold, d: { ...base, get: [{ k: 'gold', n: gold }] } }); } teach.sort((a, b) => b.gold - a.gold);
  const pacts: Pact[] = []; for (const F of c.met.map(m => g.civ(m)).filter(x => x.alive && x.kind !== 'barb' && !g.pair(me, x.id).war)) for (const k of Object.keys(TREATY) as Item['k'][]) { const base: Deal = { from: me, to: F.id, give: [{ k }], get: [] }; if (dealIssue(g, base)) continue; const gold = price(g, base); if (gold > Math.max(60, c.res.gold)) continue; pacts.push({ k, who: F.id, gold, d: withGold(base, gold), ok: c.res.gold >= gold, inc: k === 'trade' ? tradeValue(g, me, F.id) : 0 }); }
  const order = ['trade', 'research', 'ally', 'nap', 'open']; pacts.sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k) || b.inc - a.inc || a.gold - b.gold); return { learn, teach, pacts, open: l.length, shut: all.length - l.length };
}
/** The next deal the player's envoys would sign by themselves: free agreements first, then technologies that are cheap for you. Never while you save up for something. */
export function envoyDeal(g: Game): Deal | null { const c = g.player, t = tradeTable(g), p = t.pacts.find(p => !p.gold && (p.k === 'trade' || p.k === 'research')); if (p) return p.d; if (c.goal || canAge(g, c)) return null; return t.learn.find(l => l.sellers[0].gold <= c.res.gold * .2)?.sellers[0].d || null; }
export const freePacts = (t: Table) => t.pacts.filter(p => !p.gold && p.k !== 'open');
export interface Supply { r: ResId; n: number; gold: number; d: Deal; buy: boolean }
/** Food, wood, stone and ore that one leader would sell or buy now. */
export function supplies(g: Game, who: number): Supply[] {
  const me = g.s.player, F = g.civ(who), c = g.player, out: Supply[] = []; if (g.pair(me, who).war) return out; const n = [50, 100, 200, 400, 600, 900, 1500, 2500, 4000, 6000, 9000, 14000, 20000, 30000, 45000, 70000][c.age];
  for (const r of ['food', 'wood', 'stone', 'ore'] as ResId[]) { const a: Deal = { from: me, to: who, give: [], get: [{ k: 'res', r, n }] }, gold = F.res[r] >= n * 2 ? Math.max(5, price(g, a)) : 0; if (gold && gold <= c.res.gold) out.push({ r, n, gold, d: withGold(a, gold), buy: true }); if (c.res[r] >= n * 3) { const b: Deal = { from: me, to: who, give: [{ k: 'res', r, n }], get: [] }, get = pays(g, b); if (get >= 10) out.push({ r, n, gold: get, d: { ...b, get: [{ k: 'gold', n: get }] }, buy: false }); } } return out;
}
/** Deals worth a badge: free pacts, and technologies you can pay for without emptying the treasury. */
export const goodDeals = (g: Game, t: Table) => t.pacts.filter(p => !p.gold && p.k !== 'open').length + t.learn.filter(x => x.sellers[0].gold <= g.player.res.gold * .5).length;

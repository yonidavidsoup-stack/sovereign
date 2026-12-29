import type { Civ, Deal, Game, Item } from './core'; import type { ResId } from '../data/types';
import { TREATY, attitude, dealIssue, evaluate, execDeal, itemText, legal, worth } from './dip'; import { price, pays } from './market'; import { TECHS } from '../data/techs'; import { wealth } from '../data/ages'; import { HAGGLE_LINES, mannerOf } from './haggletalk';
/** Haggling over one big deal. Small trades have a fixed price and one button; here the price is what you make of it.
 * `fair` is the price of the trade table. The leader opens worse than that and has a hidden limit that is better. */
export interface Haggle { who: number; give: Item[]; get: Item[]; /** They pay you. */ sell: boolean; fair: number; ask: number; limit: number; mood: number; mood0: number; round: number; last: boolean; charms: number; walks: number; twist?: { i: Item; ask: number }; twisted: boolean; extra: Item[]; bid: number; name?: string; log: { me: boolean; txt: string }[]; end?: { ok: boolean; gold: number } }
export type Move = { k: 'offer'; n: number } | { k: 'charm' } | { k: 'walk' } | { k: 'twist' } | { k: 'add'; i: Item } | { k: 'take' } | { k: 'close' };
export interface Big { key: string; give: Item[]; get: Item[]; sell: boolean; fair: number; name: string }
/** What is exchanged, without the gold that the talks are about. */
export interface Stake { give: Item[]; get: Item[] }
/** Deals below this are not worth a leader's time. */
export const bigSum = (c: Civ) => 300 * wealth(c.age);
const r5 = (n: number) => Math.max(5, Math.round(n / 5) * 5);
export const haggleWait = (g: Game, who: number) => Math.max(0, Math.ceil((g.player.next['haggle' + who] || 0) - g.s.time));
const nameOf = (g: Game, i: Item) => i.k === 'war' ? `joining your war on ${g.nameFor(g.s.player, i.to!)}` : TREATY[i.k] ? `the ${TREATY[i.k].name.toLowerCase()}` : itemText(g, i);
/** Turns anything you could put on the table into something to haggle over, or says why not. */
export function stakeDeal(g: Game, who: number, s: Stake): Big | string {
  const give = s.give.filter(i => i.k !== 'gold'), get = s.get.filter(i => i.k !== 'gold'), all = [...give, ...get], F = g.civ(who); if (!F?.alive || F.kind === 'barb') return 'They do not trade.'; if (!all.length) return 'Put something on the table first.'; if (g.pair(g.s.player, who).war) return 'Make peace first.';
  const d: Deal = { from: g.s.player, to: who, give, get }, no = dealIssue(g, d); if (no) return no; const sell = evaluate(g, d) >= 0; if (sell && all.some(i => TREATY[i.k] || i.k === 'join')) return 'They would sign this for free already.';
  const fair = sell ? pays(g, d) : price(g, d); if (!isFinite(fair)) return 'They would never agree to this.'; if (fair < 20) return sell ? 'They would hardly pay anything for this.' : `They only want ${fair} gold. That is too little to argue over.`;
  return { key: 'own', give, get, sell, fair, name: (sell ? give : get.length ? get : give).map(i => nameOf(g, i)).join(' and ') };
}
/** Why you cannot sit down with this leader now, or ''. */
export const haggleIssue = (g: Game, who: number) => g.player.haggle && !g.player.haggle.end ? 'Finish the deal you are in first.' : haggleWait(g, who) ? `${g.civ(who).leader.split(' ')[0]} needs a break from haggling: ${haggleWait(g, who)} seconds.` : '';
/** The big things one leader could sell you or buy from you now. */
export function bigDeals(g: Game, who: number): Big[] {
  const c = g.player, me = c.id, F = g.civ(who), out: Big[] = [], min = bigSum(c), reach = c.res.gold * 1.5; if (!F?.alive || F.kind !== 'major' || g.pair(me, who).war) return out;
  const buy = (key: string, give: Item[], get: Item[]) => { const d: Deal = { from: me, to: who, give, get }; if (dealIssue(g, d)) return; const fair = price(g, d); if (fair >= min && fair <= reach && isFinite(fair)) out.push({ key, give, get, sell: false, fair, name: nameOf(g, get[0] || give[0]) }); };
  const tech = TECHS.filter(t => !legal(g, who, me, { k: 'tech', id: t.id })).map(t => ({ id: t.id, v: price(g, { from: me, to: who, give: [], get: [{ k: 'tech', id: t.id }] }) })).sort((a, b) => b.v - a.v); for (const t of tech) buy('t' + t.id, [], [{ k: 'tech', id: t.id }]); out.splice(4);
  buy('ally', [{ k: 'ally' }], []); for (const w of g.wars(me)) if (g.civ(w).kind === 'major' && F.met.includes(w)) buy('w' + w, [], [{ k: 'war', to: w }]);
  const land = g.c(who).provs.filter(p => p !== F.capital && g.geo.provs[p].nb.some(n => g.s.provs[n].o === me)), rank = (p: number) => g.s.provs[p].dev + (g.geo.provs[p].res ? 2 : 0), town = land.find(p => g.cityAt(p)), field = land.filter(p => !g.cityAt(p)).sort((a, b) => rank(b) - rank(a))[0]; for (const p of [town, field]) if (p !== undefined) buy('p' + p, [], [{ k: 'prov', n: p }]);
  const sell = TECHS.filter(t => c.techs[t.id] && !legal(g, me, who, { k: 'tech', id: t.id })).map(t => ({ id: t.id, v: pays(g, { from: me, to: who, give: [{ k: 'tech', id: t.id }], get: [] }) })).filter(t => t.v >= min).sort((a, b) => b.v - a.v)[0]; if (sell) out.push({ key: 's' + sell.id, give: [{ k: 'tech', id: sell.id }], get: [], sell: true, fair: sell.v, name: nameOf(g, { k: 'tech', id: sell.id }) });
  return out;
}
const say = (g: Game, h: Haggle, beat: Parameters<typeof HAGGLE_LINES>[1], n = h.ask) => { const x = h.name || nameOf(g, h.sell ? h.give[0] : h.get[0] || h.give[0]); h.log.push({ me: false, txt: g.rng.pick(HAGGLE_LINES(mannerOf(g.civ(h.who).culture), beat)).replace('{n}', String(n)).replace('{r}', h.twist ? itemText(g, h.twist.i) : '').replace(/\{x\}/g, x).replace(/^[a-z]/, a => a.toUpperCase()) }); if (h.log.length > 24) h.log.shift(); };
const want = (g: Game, h: Haggle, i: Item) => Math.max(0, worth(g, h.who, g.s.player, i, true));
/** The deal as it stands, with the leader's present sum. */
export const onTable = (g: Game, h: Haggle, n = h.ask): Deal => { const gold: Item = { k: 'gold', n }; return { from: g.s.player, to: h.who, give: [...h.give, ...h.extra, ...(h.sell ? [] : [gold])], get: [...h.get, ...(h.sell ? [gold] : [])] }; };
/** Things you could add that this leader has a use for: surplus supplies, and a technology they lack. */
export function sweeteners(g: Game, h: Haggle): { i: Item; v: number }[] {
  const c = g.player, n = [50, 100, 200, 400, 600, 900, 1500, 2500, 4000, 6000, 9000, 14000, 20000, 30000, 45000, 70000][c.age], has = (i: Item) => [...h.extra, ...h.give, ...h.get].some(x => x.k === i.k && x.r === i.r && x.id === i.id), out: { i: Item; v: number }[] = []; if (h.extra.length >= 3) return out;
  for (const r of ['food', 'wood', 'stone', 'ore'] as ResId[]) if (c.res[r] >= n * 2) out.push({ i: { k: 'res', r, n }, v: 0 });
  if (!h.sell) { const t = TECHS.filter(t => !legal(g, c.id, h.who, { k: 'tech', id: t.id })).map(t => ({ i: { k: 'tech', id: t.id } as Item, v: 0 })).map(x => ({ ...x, v: want(g, h, x.i) })).filter(x => x.v < h.limit * .7).sort((a, b) => b.v - a.v)[0]; if (t && ![...h.extra, ...h.give].some(x => x.k === 'tech')) out.push(t); }
  return out.filter(x => !has(x.i)).map(x => ({ i: x.i, v: Math.round(want(g, h, x.i)) })).filter(x => x.v > 0);
}
/** What their face tells you. Honest, but vague. */
export function readFace(h: Haggle): string { const room = Math.abs(h.ask - h.limit) / h.fair; return h.last ? 'This is their last word.' : room > .3 ? 'They expect you to haggle. There is a lot of room.' : room > .12 ? 'They could still move a fair bit.' : room > .04 ? 'They are close to their limit.' : 'They will hardly move any more.'; }
export function startHaggle(g: Game, who: number, key: string, own?: Stake): string {
  const c = g.player; if (c.haggle && !c.haggle.end) return 'You are already in the middle of a deal.'; if (haggleWait(g, who)) return `${g.civ(who).leader.split(' ')[0]} needs a break from haggling. Try again in ${haggleWait(g, who)} seconds.`; const b = key === 'own' ? stakeDeal(g, who, own || { give: [], get: [] }) : bigDeals(g, who).find(b => b.key === key); if (!b) return 'That is no longer for sale.'; if (typeof b === 'string') return b;
  const P = g.persona(who), att = Math.max(-40, Math.min(60, attitude(g, who, c.id))), soft = .16 + att * .0015 + g.rng.range(-.05, .1) - (P.trade > 1.4 ? .03 : 0), s = b.sell ? -1 : 1, cap = b.sell ? g.civ(who).res.gold * .9 : 1e12;
  const limit = r5(Math.min(cap, b.fair * (1 - s * Math.max(.06, soft)))), ask = r5(b.sell ? Math.min(limit, b.fair * g.rng.range(.62, .74)) : b.fair * g.rng.range(1.26, 1.4)), mood = 5 + (att > 25 ? 1 : 0) - (att < -10 ? 1 : 0);
  c.haggle = { who, give: b.give, get: b.get, sell: b.sell, fair: b.fair, ask, limit, mood, mood0: mood + 1, round: 0, last: false, charms: 0, walks: 0, twisted: false, extra: [], bid: 0, name: b.name, log: [] }; say(g, c.haggle, b.sell ? 'bid' : 'open'); return '';
}
/** Plays one move. Returns a problem, or ''. */
export function haggle(g: Game, m: Move): string {
  const c = g.player, h = c.haggle; if (!h) return 'You are not haggling with anyone.'; if (m.k === 'close') { if (!h.end) finish(g, h, false); delete c.haggle; return ''; } if (h.end) return 'This deal is over.'; if (g.pair(c.id, h.who).war || !g.civ(h.who).alive) { delete c.haggle; return 'These talks are over.'; }
  const s = h.sell ? -1 : 1, room = () => s * (h.ask - h.limit), move = (f: number, to = h.limit) => { h.ask = r5(h.ask - (h.ask - to) * f); }, me = (txt: string) => { h.log.push({ me: true, txt }); };
  const strike = (n: number) => { const d = onTable(g, h, n), e = dealIssue(g, d); if (e) return e + '.'; h.ask = n; const x = execDeal(g, d); if (x) return x; if (h.round) me(h.sell ? `${n} gold. Agreed.` : `${n} gold it is.`); say(g, h, 'done'); finish(g, h, true); return ''; };
  const tire = (n: number) => { h.mood -= n; if (h.mood <= 0) { if (h.last || n > 2) { say(g, h, 'end'); finish(g, h, false); g.addMem(h.who, c.id, 'talk', -5, `${c.name} wasted our time at the table`); return true; } h.mood = 1; h.last = true; say(g, h, 'last'); return true; } return false; };
  if (m.k === 'take') return strike(h.ask);
  if (m.k === 'twist') { if (!h.twist) return 'There is no such offer.'; const t = h.twist, d = onTable(g, { ...h, extra: [...h.extra, t.i] } as Haggle, t.ask), e = dealIssue(g, d); if (e) return e + '.'; h.extra.push(t.i); h.ask = t.ask; delete h.twist; return strike(h.ask); }
  if (m.k === 'offer') {
    const n = Math.round(m.n); if (!isFinite(n) || n < 5 || n > 1e9) return 'Name a sum.'; if (!h.sell && n > c.res.gold) return 'You do not have that much gold.'; if (s * (n - h.ask) >= 0) return strike(h.ask); if (h.bid && s * (n - h.bid) < 0) return 'You cannot go back on your last offer.';
    h.round++; h.bid = n; delete h.twist; if (s * (n - h.limit) >= 0) return strike(n); me(h.sell ? `I want ${n} gold.` : `I offer ${n} gold.`);
    if (h.sell ? n > h.fair * 1.75 : n < h.fair * .5) { h.bid = 0; say(g, h, 'low'); tire(2); return ''; } if (h.last) { tire(9); return ''; }
    const near = 1 - Math.min(1, Math.abs(n - h.limit) / (h.fair * .6)); move(.22 + near * .38); if (tire(1)) return ''; const r = room() / h.fair;
    const res = (['food', 'wood', 'stone', 'ore'] as ResId[]).filter(r => ![...h.extra, ...h.give, ...h.get].some(x => x.r === r)).map(r => ({ r, n: r5(h.fair * .22) })).filter(x => c.res[x.r] >= x.n * 1.5); if (!h.twisted && h.round >= 2 && res.length && g.rng.chance(.6)) { const x = g.rng.pick(res), i: Item = { k: 'res', r: x.r, n: x.n }; h.twisted = true; h.twist = { i, ask: r5(Math.max(5, h.ask - s * (want(g, h, i) * .9 + room() * .55))) }; if (h.sell) h.twist.ask = r5(Math.min(h.twist.ask, g.civ(h.who).res.gold * .9)); say(g, h, 'twist', h.twist.ask); return ''; }
    say(g, h, r < .05 ? 'firm' : 'down'); return '';
  }
  if (m.k === 'charm') { if (h.last) return 'They want a yes or a no.'; if (h.charms > 1) return 'They have heard enough stories.'; h.round++; h.charms++; me(g.rng.pick(['Did I ever tell you how much my people admire yours?', 'Nobody in the world runs a country like you do.', 'You remind me of my favorite uncle. The rich one.'])); if (g.rng.chance(charmOdds(g, h))) { h.mood = Math.min(h.mood0, h.mood + 1); h.limit = r5(h.limit - s * h.fair * .02); if (s * (h.ask - h.limit) < 0) h.ask = h.limit; move(.25); say(g, h, 'charmed'); } else { say(g, h, 'cold'); tire(1); } return ''; }
  if (m.k === 'walk') { h.round++; h.walks++; delete h.twist; me('Then we have no deal. Good day.'); if (g.rng.chance(walkOdds(g, h))) { move(.65); h.last = h.walks > 1; say(g, h, 'stay'); } else { say(g, h, 'go'); finish(g, h, false); } return ''; }
  const x = sweeteners(g, h).find(x => x.i.k === m.i.k && x.i.r === m.i.r && x.i.id === m.i.id); if (!x) return 'They have no use for that.'; delete h.twist; h.extra.push(x.i); const v = x.v * .95, top = h.sell ? g.civ(h.who).res.gold * .9 : 1e12; h.limit = r5(Math.min(top, h.limit - s * v)); h.ask = r5(Math.min(top, h.ask - s * v)); h.bid = 0; me(`And I add ${itemText(g, x.i)}.`); say(g, h, 'sweet'); return '';
}
export const charmOdds = (g: Game, h: Haggle) => Math.max(.15, Math.min(.85, .5 + attitude(g, h.who, g.s.player) * .006 + (g.persona(h.who).peace - 1) * .15 - h.charms * .15));
export const walkOdds = (g: Game, h: Haggle) => Math.max(.08, Math.min(.85, .4 + g.persona(h.who).trade * .12 + Math.abs(h.ask - h.limit) / h.fair * .6 - (h.walks ? .35 : 0) - (h.last ? .15 : 0)));
function finish(g: Game, h: Haggle, ok: boolean) { h.end = { ok, gold: ok ? h.ask : 0 }; delete h.twist; g.player.next['haggle' + h.who] = g.s.time + (ok ? 60 : 45); }

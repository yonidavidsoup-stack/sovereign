import type { Army, Civ, Game } from './core'; import * as E from './econ'; import * as W from './war'; import { CARD, CARDS, SUITS } from '../data/cards'; import { FOOT, wealth } from '../data/ages'; import { UNITS } from '../data/units'; import { provName } from './places';
/** What keeps a campaign lively: powers that fill up as you play, cards to pick, and adventures on the map.
 *  Only the player has these. Chance comes from its own dice, so the rest of the world stays as it was. */
const dice = (g: Game, n: number) => { let x = (Math.imul(g.s.settings.seed + 77, 0x9e3779b1) ^ Math.imul(n + 1, 0x85ebca6b)) >>> 0; x = Math.imul(x ^ x >>> 15, 0x2c1b3c6d); x = Math.imul(x ^ x >>> 12, 0x297a2d39); return ((x ^ x >>> 15) >>> 0) / 4294967296; };
const roll = (g: Game) => dice(g, g.player.st.dice = (g.player.st.dice || 0) + 1);
const pick = <T>(g: Game, l: T[]): T => l[Math.min(l.length - 1, Math.floor(roll(g) * l.length))];

/* ---- Powers ---- */
export type PowerId = 'hands' | 'idea' | 'harvest' | 'drums' | 'feast' | 'golden';
export interface Power { id: PowerId; name: string; cost: number; age: number; icon: string; text: string }
export const POWERS: Power[] = [
  { id: 'hands', name: 'All hands', cost: 45, age: 0, icon: 'wood', text: 'Every city finishes what it is building, at once. A wonder gets a quarter of the way.' },
  { id: 'idea', name: 'Bright idea', cost: 55, age: 0, icon: 'research', text: 'Everything you are studying jumps ahead by a third.' },
  { id: 'harvest', name: 'Great harvest', cost: 60, age: 0, icon: 'food', text: 'Ten months of income, right now.' },
  { id: 'drums', name: 'War drums', cost: 60, age: 1, icon: 'power', text: 'All armies heal by a third. For 60 seconds they march 50% faster and hit 20% harder.' },
  { id: 'feast', name: 'World feast', cost: 75, age: 2, icon: 'stability', text: '+12 stability, less war weariness, and every leader you are at peace with likes you more.' },
  { id: 'golden', name: 'Golden days', cost: 100, age: 3, icon: 'gold', text: 'For 60 seconds, 50% more gold and research, and building goes 50% faster.' },
];
export const POWER = Object.fromEntries(POWERS.map(p => [p.id, p])) as Record<PowerId, Power>;
/** How much each deed fills the bar. */
export const ZEAL: Record<string, number> = { built: 3, upgrades: 2, techs: 6, claims: 4, devs: 3, trained: 1, deals: 2, wins: 10, discoveries: 8, captures: 20, founded: 12, wonders: 25, pillaged: 5, adventures: 15 };
const deeds = (c: Civ) => { let n = 0; for (const k in ZEAL) n += (c.st[k] || 0) * ZEAL[k]; return n; };
export function powerIssue(g: Game, id: PowerId): string {
  const c = g.player, p = POWER[id]; if (!p) return 'There is no such power.'; if (c.age < p.age) return 'You learn this in a later age.'; if ((c.zeal || 0) < p.cost) return `Needs ${Math.ceil(p.cost - (c.zeal || 0))} more. Building, learning, exploring and winning all fill the bar.`;
  if (id === 'hands' && !g.c(c.id).cities.some(x => x.q.length)) return 'No city is building anything.'; if (id === 'idea' && !c.research.length) return 'You are not studying anything.'; if (id === 'drums' && !g.c(c.id).armies.length) return 'You have no army.'; return '';
}
export function usePower(g: Game, id: PowerId): string {
  const e = powerIssue(g, id); if (e) return e; const c = g.player, cc = g.c(c.id), P = POWER[id]; c.zeal = c.zeal! - P.cost; E.bump(c, 'powers'); const boost = (k: string, v: number) => { c.temp = c.temp.filter(t => !(t.n === P.name && t.k === k)); c.temp.push({ k, v, until: g.s.time + 60, n: P.name }); }; let txt = '';
  if (id === 'hands') { let n = 0; for (const x of cc.cities) { const q = x.q[0]; if (!q) continue; if (E.BLD[q.b].wonder) q.p = Math.min(q.t, q.p + q.t * .25); else q.p = q.t; n++; } txt = `Work done in ${n} ${n > 1 ? 'cities' : 'city'}.`; }
  else if (id === 'idea') { for (const r of c.research) r.p += E.techCost(g, c.id, r.id) / 3; txt = 'Your scholars run through the streets.'; }
  else if (id === 'harvest') { const r: Record<string, number> = {}; for (const k of E.RES) r[k] = Math.round(Math.max(k === 'ore' ? 0 : 5, cc.inc[k] || 0) * 10); g.gain(c.id, r); txt = Object.entries(r).filter(([, v]) => v > 0).map(([k, v]) => `+${v} ${k}`).join(', ') + '.'; }
  else if (id === 'drums') { for (const a of cc.armies) for (const u of a.units) u.hp = Math.min(1, u.hp + .34); boost('movePct', .5); boost('atk', .2); txt = 'Every army is on its feet.'; }
  else if (id === 'feast') { c.stability = Math.min(100, c.stability + 12); c.weary = Math.max(0, c.weary - 15); for (const m of c.met) if (g.civ(m).alive && g.civ(m).kind !== 'barb' && !g.pair(c.id, m).war) g.addMem(m, c.id, 'gift', 8, `${c.name} invited us to a feast`); txt = 'The guests stay for three days.'; }
  else { boost('goldPct', .5); boost('researchPct', .5); boost('buildPct', .5); txt = 'Everything goes right for a while.'; }
  g.news('power', `${P.name}! ${txt}`, { big: true, civ: c.id, hist: false }); g.signal({ k: 'power', id, txt: P.name }); g.dirty = true; return '';
}

/* ---- Cards ---- */
export const REDRAW = 60;
export const redrawCost = (g: Game) => ({ gold: Math.round(REDRAW * wealth(g.player.age) * E.costMul(g)) });
/** Lays out three cards. Rare ones become likelier in later ages, and legendary ones for beaten warlords. */
function lay(g: Game, skip: string[] = []) {
  const c = g.player, left = CARDS.filter(x => !c.deck?.includes(x.id) && !skip.includes(x.id)), out: string[] = [];
  while (out.length < 3 && left.length) { const r = roll(g), want = r < .06 + c.age * .008 ? 2 : r < .34 + c.age * .015 ? 1 : 0, p = left.filter(x => x.rare === want), x = pick(g, p.length ? p : left); out.push(x.id); left.splice(left.indexOf(x), 1); } c.draft = out.length ? out : undefined;
}
/** Hands the player a pick of one card out of three. */
export function giveDraw(g: Game, why: string) {
  const c = g.player; if ((c.deck?.length || 0) + (c.draws || 0) >= CARDS.length) { g.gain(c.id, { gold: Math.round(200 * wealth(c.age)) }); return; } c.draws = (c.draws || 0) + 1; if (!c.draft) lay(g); g.news('card', `${why} Pick a card.`, { big: true, civ: c.id, hist: false }); g.signal({ k: 'card' });
}
export function takeCard(g: Game, id: string): string {
  const c = g.player; if (!c.draws || !c.draft?.includes(id)) return 'That card is not on the table.'; (c.deck ||= []).push(id); c.draws--; c.st.redraws = 0; delete c.draft; if (c.draws) lay(g); const s = CARD[id].suit, n = c.deck.filter(x => CARD[x].suit === s).length; g.dirty = true; E.bump(c, 'cards');
  if (n === 3 || n === 5) g.news('card', `${n} ${SUITS[s].name} cards: a set bonus is yours.`, { big: true, civ: c.id, hist: false }); return '';
}
export function redraw(g: Game): string { const c = g.player; if (!c.draws || !c.draft) return 'There is nothing to swap.'; if (c.st.redraws) return 'Only once for each pick.'; const k = redrawCost(g); if (!g.can(c.id, k)) return 'Not enough gold.'; g.spend(c.id, k); c.st.redraws = 1; lay(g, c.draft); return ''; }

/* ---- Adventures ---- */
export type QuestKind = 'boss' | 'hoard' | 'star' | 'lost';
export interface Quest { k: QuestKind; p: number; until: number; t0: number; name: string; /** The warlord's army. */ a?: number; /** Another nation that is after it too. */ rival?: number }
export const QUEST: Record<QuestKind, { what: string; prop: string; text: string; prize: string }> = {
  boss: { what: 'Warlord', prop: 'raiders', text: 'has made camp here and dares anyone to come.', prize: 'A card, gold and a trophy' },
  hoard: { what: 'Treasure', prop: 'chest', text: 'Someone sold you a map. It might even be real.', prize: 'Gold and supplies' },
  star: { what: 'Falling star', prop: 'crystal', text: 'It is still warm. Your scholars are already packing.', prize: 'A lot of research' },
  lost: { what: 'Lost caravan', prop: 'camp', text: 'Merchants who took a wrong turn a week ago. Bring them home.', prize: 'New people and supplies' },
};
const WARLORDS = ['Grub the Loud', 'Old Marrow', 'The Tin Duke', 'Sister Thistle', 'Bram Nine-Fingers', 'The Mud King', 'Hob Ironbelly', 'Lady Wasp', 'Cold Pell', 'The Laughing Ox', 'Rook Halfmoon', 'Mother Flint', 'Big Quiet', 'The Goat Prince', 'Vex of the Fens', 'Captain Nobody', 'Red Osric', 'The Last Uncle', 'Dame Cinder', 'Tully Longknife'];
const PLACES = ['The Tin Box', "A Miser's Chest", 'The Drowned Coins', "Grandmother's Secret", 'The Tax Collector Who Ran', 'Seven Locked Jars'];
/** Soldiers who could go: whole armies for a warlord, anybody at all for the rest. */
export const goers = (g: Game, q: Quest): Army[] => g.c(g.s.player).armies.filter(a => !W.isFleet(a) && !a.battle && (q.k !== 'boss' || !W.isScout(a)) && (a.prov === q.p || !!W.findPath(g, a, q.p)));
/** Whom one press sends: everybody free against a warlord, otherwise whoever is there first. */
export function sendees(g: Game, q: Quest): Army[] { const l = goers(g, q); if (q.k === 'boss') return l.filter(a => a.units.reduce((s, u) => s + u.hp, 0) / a.units.length > .4); const far = (a: Army) => a.prov === q.p ? 0 : W.eta(g, a, W.findPath(g, a, q.p)!); return l.sort((a, b) => far(a) - far(b)).slice(0, 1); }
const later = (g: Game, a: number, b: number) => { g.player.next.quest = g.s.time + a + roll(g) * (b - a); };
function place(g: Game): number {
  const me = g.s.player, P = g.geo.provs, c = g.player, bad = new Set(Object.values(g.s.armies).map(a => a.prov)), seen = new Set<number>(), opts: number[] = [], near: number[] = []; let fr = g.c(me).cities.map(x => x.prov); fr.forEach(p => seen.add(p));
  for (let d = 1; d <= 5; d++) { const nx: number[] = []; for (const p of fr) for (const n of P[p].nb) { if (seen.has(n) || !P[n].land || !c.explored[n]) continue; seen.add(n); const S = g.s.provs[n]; if (S.o >= 0 && S.o !== me || S.site === 'raiders') continue; nx.push(n); if (!S.site && !S.job && !P[n].nat && !g.cityAt(n) && !bad.has(n)) (d > 1 ? opts : near).push(n); } fr = nx; }
  const wild = opts.filter(p => g.s.provs[p].o < 0); const l = wild.length ? wild : opts.length ? opts : near; return l.length ? pick(g, l) : -1;
}
function begin(g: Game) {
  const me = g.s.player, c = g.player, p = place(g); if (p < 0) { later(g, 12, 20); return; } const men = g.c(me).armies.filter(a => !W.isScout(a) && !W.isFleet(a)), pw = men.reduce((s, a) => s + g.armyPower(a), 0), n = c.st.adventures || 0; let k = pick<QuestKind>(g, ['hoard', 'star', 'lost', 'boss', 'boss']); if (n < 1 && k === 'boss' || !men.length) k = 'hoard'; if (k === c.st.lastQ as unknown) k = 'star';
  const q: Quest = { k, p, t0: g.s.time, until: g.s.time + (k === 'boss' ? 240 : 110), name: k === 'boss' ? WARLORDS.filter(w => !c.trophies?.some(t => t.name === w))[Math.floor(roll(g) * 97) % Math.max(1, WARLORDS.length - (c.trophies?.length || 0))] || pick(g, WARLORDS) + ' II' : k === 'hoard' ? pick(g, PLACES) : QUEST[k].what };
  if (k === 'boss') { const barb = g.s.civs.find(x => x.kind === 'barb'); if (!barb) return later(g, 60, 90); const age = c.age, foot = FOOT[age], bow = UNITS.filter(u => u.cls === 'ranged' && u.age <= age).sort((a, b) => b.age - a.age)[0]?.id || foot, goal = Math.max(5, pw * (.45 + roll(g) * .3)), id = g.id(), a: Army = { id, civ: barb.id, name: q.name, units: [], prov: p, path: [], prog: 0, cmd: 0, auto: false, battle: 0, hold: 0 }; do a.units.push(E.newUnit(g, barb, a.units.length % 3 === 2 ? bow : foot)); while (g.armyPower(a) < goal && a.units.length < 14); const over = g.armyPower(a) / goal; if (over > 1.15) for (const u of a.units) u.hp = Math.max(.4, u.hp / over); g.s.armies[id] = a; q.a = id; }
  else { const near = c.met.filter(m => g.civ(m).alive && g.civ(m).kind === 'major'); if (near.length && roll(g) < .45) q.rival = pick(g, near); }
  g.s.quest = q; c.st.lastQ = k as unknown as number; g.dirty = true; g.news('quest', k === 'boss' ? `${q.name} ${QUEST.boss.text}` : `${QUEST[k].what} near your land!${q.rival !== undefined ? ` ${g.civ(q.rival).name} is after it too.` : ''}`, { big: true, prov: p, civ: me, hist: false }); g.signal({ k: 'quest', prov: p, id: k });
}
/** A prize worth about `m` months of income, and never nothing. */
const purse = (g: Game, k: 'gold' | 'food' | 'wood' | 'stone', m: number, min: number) => Math.round(Math.max(min * wealth(g.player.age), (g.c(g.s.player).inc[k] || 0) * m) * (1 + .15 * Math.min(6, g.player.st.streak || 0)) * (1 + (g.mod(g.s.player, 'discoveryPct') || 0) * .5));
function won(g: Game, q: Quest) {
  const me = g.s.player, c = g.player; let txt = ''; delete g.s.quest; E.bump(c, 'adventures'); c.st.streak = (c.st.streak || 0) + 1; c.st.bestStreak = Math.max(c.st.bestStreak || 0, c.st.streak);
  if (q.k === 'boss') { const gold = purse(g, 'gold', 14, 90); g.gain(me, { gold }); (c.trophies ||= []).push({ name: q.name, t: g.s.time, where: provName(g, q.p) }); txt = `${q.name} is beaten! +${gold} gold.`; if (q.a) delete g.s.armies[q.a]; }
  else if (q.k === 'hoard') { const r = { gold: purse(g, 'gold', 9, 60), wood: purse(g, 'wood', 6, 40), stone: purse(g, 'stone', 6, 30) }; g.gain(me, r); txt = `The map was real: +${r.gold} gold, +${r.wood} wood, +${r.stone} stone.`; }
  else if (q.k === 'star') { const n = Math.round(Math.max(20, (g.c(me).inc.research || 0) * 9) * (1 + .15 * Math.min(6, c.st.streak - 1))); E.addResearch(g, c, n); txt = `The star is yours: ${n} research.`; }
  else { const x = g.c(me).cities[0], food = purse(g, 'food', 6, 50); if (x) x.pop += 2 + c.age; g.gain(me, { food }); txt = `The merchants are safe, and some stay in ${x?.name || 'your land'}. +${food} food.`; }
  E.giveXp(g, c, q.k === 'boss' ? 30 : 15); if (c.st.streak > 1) txt += ` ${c.st.streak} in a row!`; g.news('quest', txt, { big: true, prov: q.p, civ: me, hist: q.k === 'boss' }); g.signal({ k: 'prize', prov: q.p, txt }); g.dirty = true; if (q.k === 'boss') giveDraw(g, `You took ${q.name}'s banner.`); later(g, 45, 80);
}
function lost(g: Game, q: Quest) { const c = g.player; delete g.s.quest; c.st.streak = 0; if (q.a && g.s.armies[q.a]) { delete g.s.armies[q.a]; g.dirty = true; } g.news('quest', q.k === 'boss' ? `${q.name} got bored and left.` : q.rival !== undefined ? `${g.civ(q.rival).name} got there first.` : `Too late. The ${QUEST[q.k].what.toLowerCase()} is gone.`, { prov: q.p, civ: c.id, hist: false }); later(g, 35, 65); }
function questTick(g: Game) {
  const c = g.player, q = g.s.quest; if (!q) { if (c.next.quest === undefined) later(g, 55, 75); else if (g.s.time >= c.next.quest) begin(g); return; }
  if (q.k === 'boss') { const a = g.s.armies[q.a!]; if (a?.battle) return; if (!a || a.prov !== q.p || a.units.every(u => u.hp <= .09)) { const mine = g.s.reports.find(r => r.prov === q.p && r.t >= q.t0); if (mine?.win || Object.values(g.s.armies).some(x => x.civ === c.id && x.prov === q.p)) won(g, q); else lost(g, q); return; } }
  else if (g.c(c.id).armies.some(a => a.prov === q.p && !a.battle)) { won(g, q); return; }
  const o = g.s.provs[q.p].o; if (g.s.time > q.until || q.k !== 'boss' && o >= 0 && o !== c.id) lost(g, q);
}
/** Runs once a second. */
export function funTick(g: Game) {
  const c = g.player; if (!c.alive || g.s.settings.mode === 'observer' || !g.s.settings.events) return;
  const n = deeds(c); if (c.zeal === undefined) { c.zeal = 45; c.st.deeds = n; c.st.cardAge = c.age; c.st.cardGoal = c.done.length; } else if (n > c.st.deeds) { c.zeal = Math.min(100, c.zeal + n - c.st.deeds); c.st.deeds = n; }
  if (c.age > c.st.cardAge) { c.st.cardAge = c.age; giveDraw(g, 'A new age begins.'); } const goals = c.done.length - c.st.cardGoal, due = goals < 2 ? 0 : 1 + Math.floor((goals - 2) / 5); if (due > (c.st.goalDraws || 0)) { c.st.goalDraws = (c.st.goalDraws || 0) + 1; giveDraw(g, goals < 7 ? 'A good start.' : 'Five more goals reached.'); }
  questTick(g);
}
/** Sends the right soldiers to the adventure. */
export const questArmies = (g: Game) => g.s.quest ? sendees(g, g.s.quest).map(a => a.id) : [];

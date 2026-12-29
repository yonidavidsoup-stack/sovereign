import type { Civ, Game } from './core'; import { attitude } from './dip'; import { mannerOf } from './haggletalk'; import { wealth } from '../data/ages';
/** A friendly bet with another leader: who gains more of something before the time is up. Winner takes the stake. */
export type WagerKind = 'land' | 'tech' | 'build';
export interface Wager { who: number; k: WagerKind; stake: number; /** The offer lapses at this time, or the race ends. */ until: number; on: boolean; a: number; b: number; txt: string }
export const RACE = 180, OFFER = 60, GAP = 420;
export const WAGER: Record<WagerKind, { what: string; how: string }> = { land: { what: 'new provinces', how: 'Buy land.' }, tech: { what: 'new technologies', how: 'Research, or buy technologies from others.' }, build: { what: 'new buildings and upgrades', how: 'Build in your cities.' } };
const LINES: Record<string, Record<WagerKind, string>> = {
  easy: { land: 'Bet you {n} gold I grab more land than you. You in?', tech: 'Hey, brainy. {n} gold says my people learn more than yours. Deal?', build: 'I feel like building. {n} gold to whoever builds more. Come on, it will be fun.' },
  formal: { land: 'I propose a wager of {n} gold: whose borders will grow more?', tech: 'My scholars claim to be quicker than yours. Shall we say {n} gold?', build: 'Let us see whose masons are busier. I stake {n} gold on mine.' },
};
export const count = (g: Game, civ: number, k: WagerKind) => k === 'land' ? g.s.provs.reduce((n, p) => n + (p.o === civ ? 1 : 0), 0) : k === 'tech' ? Object.keys(g.civ(civ).techs).length : Object.values(g.s.cities).reduce((n, c) => n + (c.civ === civ ? c.b.reduce((s, b) => s + b.lv, 0) : 0), 0);
export const gains = (g: Game, w: Wager) => ({ you: count(g, g.s.player, w.k) - w.a, they: count(g, w.who, w.k) - w.b });
const relaxed = (c: Civ) => mannerOf(c.culture) !== 'formal';
/** Offers a bet now and then, and settles the one that is running. */
export function wagerTick(g: Game) {
  const c = g.player, me = c.id, t = g.s.time, w = c.wager; if (!c.alive || g.s.settings.mode === 'observer') return;
  if (w) {
    const F = g.civ(w.who); if (!F.alive || g.pair(me, w.who).war) { delete c.wager; c.next.wager = t + GAP; if (w.on) g.news('wager', `Your bet with ${F.leader} is off.`, { civ: me, big: true, hist: false }); return; }
    if (t < w.until) return; delete c.wager; c.next.wager = t + GAP; if (!w.on) return; const r = gains(g, w);
    if (r.you === r.they) { g.news('wager', `Your bet with ${F.leader} ended in a draw, ${r.you} each. Nobody pays.`, { civ: me, big: true, hist: false }); return; }
    const won = r.you > r.they, from = won ? F : c, to = won ? c : F, n = Math.min(w.stake, Math.max(0, Math.floor(from.res.gold))); from.res.gold -= n; to.res.gold += won ? w.stake : n; g.addMem(w.who, me, 'wager', won ? 3 : 6, won ? 'you won our bet fair and square' : 'you paid your bet like a good neighbor');
    g.news('wager', won ? `You won the bet with ${F.leader}, ${r.you} to ${r.they}, and get ${w.stake} gold.` : `${F.leader} won your bet, ${r.they} to ${r.you}. You pay ${n} gold.`, { civ: me, big: true }); return;
  }
  if (c.next.wager === undefined) { c.next.wager = t + 200; return; } if (t < c.next.wager) return; const l = c.met.filter(i => { const F = g.civ(i); return F.alive && F.kind === 'major' && !g.pair(me, i).war && attitude(g, i, me) > -25; }); c.next.wager = t + 60; if (!l.length) return;
  // taken in turn, so that the bet does not disturb the dice of the rest of the world
  const n = c.st.bets = (c.st.bets || 0) + 1, who = l[(n * 2 + g.s.settings.seed) % l.length], k = (['build', 'tech', 'land'] as const)[n % 3], stake = Math.max(20, Math.round(Math.min(110 * wealth(c.age), c.res.gold * .3) / 10) * 10); if (c.res.gold < stake) return;
  c.wager = { who, k, stake, until: t + OFFER, on: false, a: 0, b: 0, txt: LINES[relaxed(g.civ(who)) ? 'easy' : 'formal'][k].replace('{n}', String(stake)) }; g.news('wager', `${g.civ(who).leader} offers you a bet.`, { civ: me, big: true, hist: false });
}
export function answerWager(g: Game, yes: boolean): string { const c = g.player, w = c.wager; if (!w || w.on) return 'There is no bet to answer.'; if (!yes) { delete c.wager; c.next.wager = g.s.time + GAP * 1.5; return ''; } if (c.res.gold < w.stake) return `You need ${w.stake} gold to take this bet.`; w.on = true; w.until = g.s.time + RACE; w.a = count(g, c.id, w.k); w.b = count(g, w.who, w.k); return ''; }

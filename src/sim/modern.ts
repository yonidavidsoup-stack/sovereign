import { Game, gentle, type Army, type Civ } from './core'; import { UNIT } from '../data/units'; import { TECH } from '../data/techs'; import { bump, costMul, giveXp, grow, learn } from './econ'; import { warScore } from './war'; import type { Cost } from '../data/types';
/** Air raids, nuclear weapons and espionage: everything that reaches past the front line. */
const dist = (g: Game, a: number, b: number) => { const P = g.geo.provs; return Math.hypot(P[a].x - P[b].x, P[a].z - P[b].z); };
const count = (g: Game, i: number, b: string) => g.c(i).cities.reduce((n, c) => n + c.b.filter(x => x.id === b).length, 0);

// ---------------------------------------------------------------- bombing raids
export const bombersIn = (a: Army) => a.units.filter(u => UNIT[u.t].abil.includes('bomb'));
export const strikeRange = (a: Army) => Math.max(0, ...bombersIn(a).map(u => 16 + UNIT[u.t].range * 6));
export const REARM = 24;
export function strikeIssue(g: Game, me: number, a: Army, p: number): string {
  if (!bombersIn(a).length) return 'This army has no bombers.'; if (a.battle) return 'In battle.'; if ((a.air || 0) > g.s.time) return `Bombers are refueling. Ready in ${Math.ceil(a.air! - g.s.time)} seconds.`;
  if (dist(g, a.prov, p) > strikeRange(a)) return 'Out of range.'; if (!g.c(me).vis[p]) return 'You cannot see that province.'; const city = g.cityAt(p); if (!(city && g.hostile(me, city.civ)) && !Object.values(g.s.armies).some(x => x.prov === p && g.hostile(me, x.civ))) return 'No enemy there.'; return '';
}
export function airStrike(g: Game, me: number, a: Army, p: number): string {
  const e = strikeIssue(g, me, a, p); if (e) return e; const m = g.civ(me), cmd = m.cmds.find(c => c.id === a.cmd), bs = bombersIn(a), city = g.cityAt(p), foes = Object.values(g.s.armies).filter(x => x.prov === p && g.hostile(me, x.civ)); const foe = city && g.hostile(me, city.civ) ? city.civ : foes[0].civ;
  let guard = 0; for (const f of foes) for (const u of f.units) { const d = UNIT[u.t]; if (d.abil.includes('flak') || d.abil.includes('dogfight')) guard += g.unitStats(f.civ, u).atk * u.hp * (d.abil.includes('flak') ? 1.2 : 1); } const radar = !!city?.b.some(b => b.id === 'radar'); if (city) guard += (g.ct[city.id]?.def || 0) * city.wall * .06 * (radar ? 2 : 1);
  const escort = a.units.filter(u => UNIT[u.t].abil.includes('dogfight')).reduce((s, u) => s + g.unitStats(me, u, cmd).atk * u.hp, 0); guard = Math.max(guard * .15, guard - escort * .7); const punch = bs.reduce((s, u) => s + g.unitStats(me, u, cmd).atk * (.4 + .6 * u.hp), 0), through = punch / (punch + guard) * (radar ? .5 : 1);
  a.air = g.s.time + REARM; let lost = 0; for (const u of bs) { const miss = UNIT[u.t].abil.includes('stealth') ? .4 : 1; u.hp -= Math.min(.6, guard / (punch + guard) * .5 * miss * (.6 + g.rng.next() * .8)); u.xp += 10; if (u.hp < .08) { a.units.splice(a.units.indexOf(u), 1); lost++; } } if (!a.units.length) { const c = m.cmds.find(c => c.id === a.cmd); if (c) c.army = 0; delete g.s.armies[a.id]; }
  let hit = 0; const pool = foes.flatMap(f => f.units); if (pool.length) { const dmg = punch * through * 2.2 / pool.length; for (const f of foes) { for (const u of [...f.units]) { u.hp -= Math.min(.5, dmg / g.unitStats(f.civ, u).hp); if (u.hp < .06) { f.units.splice(f.units.indexOf(u), 1); hit++; } } if (!f.units.length && !f.battle) { const c = g.civ(f.civ).cmds.find(c => c.id === f.cmd); if (c) c.army = 0; delete g.s.armies[f.id]; } } }
  let txt = pool.length ? `${hit ? `${hit} enemy unit${hit > 1 ? 's' : ''} destroyed` : 'enemy troops battered'}` : ''; if (city && city.civ === foe) { const d = Math.min(.55, punch * through / Math.max(60, g.ct[city.id]?.def || 60) * .9); city.wall = Math.max(.05, city.wall - d); city.pop = Math.max(2, city.pop * (1 - d * .12)); g.civ(foe).weary += 1.5; txt += `${txt ? ', ' : ''}defenses of ${city.name} down ${Math.round(d * 100)}%`; }
  if (lost) txt += `. ${lost} bomber${lost > 1 ? 's' : ''} lost`; bump(m, 'raids'); giveXp(g, m, 8); const pr = g.pair(me, foe); if (pr.war) pr.score = Math.max(-100, Math.min(100, pr.score + (me < foe ? 2 : -2))); g.dirty = true; g.signal({ k: 'strike', prov: p, n: a.prov, civ: me });
  const pl = g.s.player; if (me === pl || foe === pl) g.news('war', `${me === pl ? 'Bombing raid' : `${m.name} bombed your forces`}: ${txt}.`, { big: foe === pl, prov: p, civ: me, hist: false }); return '';
}

// ---------------------------------------------------------------- nuclear weapons
export const warheads = (c: Civ) => c.st.nukes || 0; export const warheadCap = (g: Game, i: number) => count(g, i, 'silo') * 2;
export const warheadCost = (g: Game, i: number): Cost => ({ gold: Math.round(2400 * grow(g.civ(i).age) * costMul(g)), ore: Math.round(1200 * grow(g.civ(i).age) * costMul(g)) }); export const WARHEAD_T = 30;
export function buildWarhead(g: Game, me: number): string { const c = g.civ(me); if (!c.techs.atombomb) return 'Needs The Atomic Bomb.'; if (!warheadCap(g, me)) return 'Needs a Missile Silo.'; if (c.next.warhead) return 'A warhead is already being assembled.'; if (warheads(c) >= warheadCap(g, me)) return 'Every silo is full.'; const cost = warheadCost(g, me); if (!g.can(me, cost)) return 'Not enough gold or ore.'; g.spend(me, cost); c.next.warhead = g.s.time + WARHEAD_T; return ''; }
export function nukeIssue(g: Game, me: number, p: number): string {
  const c = g.civ(me), city = g.cityAt(p), o = g.s.provs[p].o; if (!warheads(c)) return 'You have no warheads.'; if (o < 0 || o === me || !g.pair(me, o).war) return 'Only possible against a nation you are at war with.'; if (g.civ(o).kind !== 'major') return 'No nation would forgive that.'; if (!c.explored[p]) return 'Unexplored.'; if (!city && !Object.values(g.s.armies).some(a => a.prov === p && a.civ === o)) return 'Choose a city or an army.';
  if (!c.techs.icbm && !g.c(me).cities.some(x => dist(g, x.prov, p) < 60)) return 'Out of range. Ballistic Missiles reach the whole world.'; return '';
}
export const shieldOf = (g: Game, i: number) => Math.min(.75, g.mod(i, 'intercept'));
export function launch(g: Game, me: number, p: number, answer = false): string {
  const e = nukeIssue(g, me, p); if (e) return e; const c = g.civ(me), foe = g.s.provs[p].o; answer ||= (g.civ(foe).st.nuked || 0) > 0; const F = g.civ(foe), city = g.cityAt(p), pl = g.s.player; c.st.nukes--; bump(c, 'nuked'); const stopped = g.rng.chance(shieldOf(g, foe)); g.signal({ k: stopped ? 'nukeStop' : 'nuke', prov: p, n: c.capital, civ: me });
  if (!stopped) {
    const blast = (q: number, k: number) => { const x = g.cityAt(q); if (x) { x.pop = Math.max(2, x.pop * (1 - .6 * k)); x.wall = Math.max(.05, x.wall - k); x.q = []; x.loyal = Math.max(20, x.loyal - 20 * k); if (k === 1) for (let i = 0; i < 4 && x.b.length > 4; i++) { const l = x.b.filter(b => !WONDER(b.id) && b.id !== 'house'); if (l.length) x.b.splice(x.b.indexOf(g.rng.pick(l)), 1); } } for (const a of Object.values(g.s.armies)) if (a.prov === q && !a.battle) { for (const u of a.units) u.hp -= .8 * k * (.7 + g.rng.next() * .6); a.units = a.units.filter(u => u.hp > .05); if (!a.units.length) { const m = g.civ(a.civ).cmds.find(m => m.id === a.cmd); if (m) m.army = 0; delete g.s.armies[a.id]; } } const P = g.s.provs[q]; P.fall = g.s.time + 90 * k; if (k === 1) P.dev = 0; };
    blast(p, 1); for (const n of g.geo.provs[p].nb) if (g.geo.provs[n].land && g.s.provs[n].o !== me) blast(n, .35); F.stability = Math.max(5, F.stability - 18); F.weary += 25;
  }
  g.news('war', stopped ? `${F.name}'s missile shield stopped a warhead launched by ${c.name}.` : `${c.name} used a nuclear weapon against ${city ? city.name : F.name}. The world holds its breath.`, { big: true, prov: p, civ: me });
  // The world remembers who went first.
  if (!answer) { c.stability = Math.max(5, c.stability - 15); for (const o of g.s.civs) if (o.alive && o.kind === 'major' && o.id !== me && g.knows(o.id, me)) g.addMem(o.id, me, 'nuke', o.id === foe ? -90 : -55, `${c.name} used nuclear weapons first`); } else g.addMem(foe, me, 'nuke', -40, `${c.name} answered with nuclear weapons`);
  if (foe !== pl && F.alive && warheads(F)) { const x = [...g.c(me).cities].sort((a, b) => b.pop - a.pop).find(x => !nukeIssue(g, foe, x.prov)); if (x) F.next.answer = g.s.time + 6; } g.dirty = true; return '';
}
import { BLD } from '../data/buildings'; const WONDER = (id: string) => !!BLD[id].wonder;

// ---------------------------------------------------------------- espionage
export const SPY: Record<string, { name: string; text: string; base: number; cost: number }> = {
  intel: { name: 'Map their forces', text: 'Shows all their lands and armies for a year.', base: .8, cost: 500 }, tech: { name: 'Steal research', text: 'Learn a technology they know, or gain a burst of research.', base: .5, cost: 1100 },
  sabotage: { name: 'Sabotage production', text: 'Cancels work in their largest city and damages its defenses.', base: .55, cost: 900 }, unrest: { name: 'Stir up unrest', text: 'Lowers their stability and the loyalty of their weakest city.', base: .55, cost: 900 },
};
export const spyCost = (g: Game, i: number, k: string) => ({ gold: Math.round(SPY[k].cost * grow(g.civ(i).age) * costMul(g) * .6) });
export const spyOdds = (g: Game, me: number, to: number, k: string) => Math.max(.1, Math.min(.92, SPY[k].base + g.mod(me, 'spyPct') + Math.min(.2, count(g, me, 'intel') * .1) - Math.min(.3, count(g, to, 'intel') * .1) - (g.civ(to).techs.cyber ? .08 : 0)));
export function spy(g: Game, me: number, to: number, k: string): string {
  const c = g.civ(me), T = g.civ(to); if (!SPY[k]) return 'Unknown mission.'; if (!c.techs.espionage) return 'Needs Espionage.'; if (to === me || !T.alive || T.kind !== 'major' || !g.knows(me, to)) return 'Not possible.'; if ((c.next.spy || 0) > g.s.time) return `Your agents are lying low for ${Math.ceil(c.next.spy - g.s.time)} seconds.`; const cost = spyCost(g, me, k); if (!g.can(me, cost)) return 'Not enough gold.'; g.spend(me, cost); c.next.spy = g.s.time + 30; const pl = g.s.player;
  if (!g.rng.chance(spyOdds(g, me, to, k))) { g.addMem(to, me, 'spy', -14, `${c.name} was caught spying on us`); if (me === pl) g.news('spy', `Your agent was caught in ${T.name}. ${T.leader} is not amused.`, { big: true, civ: to, hist: false }); else if (to === pl) g.news('spy', `A spy from ${c.name} was caught in ${g.c(to).cities[0]?.name || 'your capital'}.`, { big: true, civ: me, hist: false }); return ''; }
  bump(c, 'spies'); giveXp(g, c, 20); let txt = '';
  if (k === 'intel') { for (const p of g.c(to).provs) c.explored[p] = 1; c.next['intel' + to] = g.s.time + 48; txt = `Every army of ${T.name} is on your map for a year.`; }
  else if (k === 'tech') { const l = Object.keys(T.techs).filter(t => !c.techs[t] && TECH[t].age <= c.age && TECH[t].pre.every(p => c.techs[p])); if (l.length) { const t = g.rng.pick(l); learn(g, c, t, ` from ${T.name}`); txt = `Your agents bring home the plans for ${TECH[t].name}.`; } else { const n = Math.round(g.c(to).inc.research * 4); c.st.bank = (c.st.bank || 0) + n; txt = `Your agents copied ${n} research.`; } }
  else { const l = [...g.c(to).cities]; if (k === 'sabotage') { const x = l.sort((a, b) => b.pop - a.pop)[0]; if (x) { x.q = x.q.filter(q => q.up || BLD[q.b].wonder); x.tq = []; x.wall = Math.max(.1, x.wall - .35); txt = `Fires in ${x.name}. Work has stopped.`; } } else { T.stability = Math.max(5, T.stability - 9); const x = l.sort((a, b) => a.loyal - b.loyal)[0]; if (x) { x.loyal = Math.max(5, x.loyal - 22); txt = `Protests fill the streets of ${x.name}.`; } } if (to === pl) g.news('spy', k === 'sabotage' ? 'Sabotage! Work has stopped in your largest city. Nobody claims responsibility.' : 'Strange leaflets stir up unrest in your cities.', { big: true, hist: false }); }
  if (me === pl) g.news('spy', `Mission complete. ${txt}`, { big: true, civ: to, hist: false }); g.dirty = true; return '';
}

// ---------------------------------------------------------------- rivals
export function aiModern(g: Game, c: Civ) {
  const me = c.id, wars = g.wars(me).filter(w => g.civ(w).kind === 'major'), pl = g.s.player, P = g.persona(me);
  for (const a of g.c(me).armies) if (!a.battle && wars.length && bombersIn(a).length && (a.air || 0) <= g.s.time) { const r = strikeRange(a), t = wars.flatMap(w => [...g.c(w).cities.map(x => x.prov), ...g.c(w).armies.map(x => x.prov)]).filter(p => dist(g, a.prov, p) < r); if (t.length) airStrike(g, me, a, g.rng.pick(t)); }
  if (c.techs.atombomb && !c.next.warhead && warheads(c) < warheadCap(g, me) && c.res.gold > (warheadCost(g, me).gold || 0) * 2.5) buildWarhead(g, me);
  if (warheads(c) && wars.length) { const ans = c.next.answer; if (ans && ans <= g.s.time) { delete c.next.answer; const by = wars.filter(w => (g.civ(w).st.nuked || 0) > 0).flatMap(w => g.c(w).cities).filter(x => !nukeIssue(g, me, x.prov)).sort((a, b) => b.pop - a.pop)[0]; if (by) launch(g, me, by.prov, true); return; }
    // A first strike is rare, desperate, and never aimed at the player on Easy or Normal.
    for (const w of wars) if (!(w === pl && gentle(g)) && warScore(g, me, w) < -55 && P.war > .8 && !warheads(g.civ(w)) && g.rng.chance(.08)) { const x = [...g.c(w).cities].sort((a, b) => b.pop - a.pop).find(x => !nukeIssue(g, me, x.prov)); if (x) { launch(g, me, x.prov); return; } } }
  if (c.techs.espionage && (c.next.spy || 0) <= g.s.time && g.rng.chance(.12 * (P.honor < .6 ? 2 : 1))) { const o = c.met.filter(m => g.civ(m).alive && g.civ(m).kind === 'major' && !g.pair(me, m).tr.ally && !(m === pl && gentle(g) && g.rng.chance(.7))); if (o.length) { const to = g.rng.pick(o), k = g.pair(me, to).war ? g.rng.pick(['sabotage', 'unrest']) : 'tech'; if (c.res.gold > spyCost(g, me, k).gold * 4) spy(g, me, to, k); } }
}

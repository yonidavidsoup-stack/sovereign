import { Game, type Civ } from './core'; import type { Cost, ResId } from '../data/types'; import { BLD } from '../data/buildings'; import { autoPlot, bldAvail, buildCost, buildTime, costMul, bump, giveXp, plotFree } from './econ'; import { PERKS } from '../data/progress';
/** Long plans: saving up for one building, and great works that turn full stores into a perk. */

/** Starts setting supplies aside. Whatever was saved for an earlier plan comes back. */
export function setGoal(g: Game, c: Civ, city: number, b: string, x?: number, y?: number, up = false): string {
  const C = g.s.cities[city], d = BLD[b]; if (!C || C.civ !== c.id || !d) return 'Not possible.'; if (up) { const q = C.b.find(q => q.x === x && q.y === y && q.id === b); if (!q || d.wonder || q.lv >= Math.min(3, 1 + c.age + (d.age === 0 ? 1 : 0))) return 'It cannot be upgraded now.'; const cost = buildCost(g, C, b, q.lv + 1); dropGoal(g, c); c.goal = { city, b, x: q.x, y: q.y, up, cost, paid: {} }; return ''; }
  const e = bldAvail(g, C, b); if (e) return e; const p = x === undefined || y === undefined ? autoPlot(g, C, b) : [x, y]; if (!p || !plotFree(g, C, p[0], p[1], b)) return 'No free plot. Advance an age to open more land.'; const cost = buildCost(g, C, b); dropGoal(g, c); c.goal = { city, b, x: p[0], y: p[1], up, cost, paid: {} }; return '';
}
export function dropGoal(g: Game, c: Civ) { if (c.goal) g.gain(c.id, c.goal.paid); delete c.goal; }
export const goalLeft = (c: Civ) => c.goal ? Object.entries(c.goal.cost).map(([k, v]) => [k as ResId, Math.max(0, v! - ((c.goal!.paid as any)[k] || 0))] as const).filter(x => x[1] > .01) : [];
/** Seconds until everything is there, at the current income. */
export function goalTime(g: Game, c: Civ) { let t = 0; for (const [k, n] of goalLeft(c)) { const i = g.c(c.id).inc[k] || 0, miss = n - c.res[k] * .8; if (miss > 0) t = Math.max(t, i > .1 ? miss / i * 4 : Infinity); } return t; }
export function goalStep(g: Game, c: Civ) {
  const G = c.goal; if (!G) return; const C = g.s.cities[G.city], me = c.id === g.s.player; if (!C || C.civ !== c.id) { dropGoal(g, c); return; } const paid = G.paid as Record<string, number>;
  // A share of the stores each step, so that some is always left for everything else.
  for (const [k, n] of goalLeft(c)) { const t = Math.min(n, Math.max(c.res[k] * .02, Math.min(c.res[k], .5))); c.res[k] -= t; paid[k] = (paid[k] || 0) + t; } if (goalLeft(c).length) { if (!G.up && BLD[G.b].wonder && g.s.wonders[G.b] !== undefined) lost(g, c, me, bldAvail(g, C, G.b)); return; } if (C.q.length >= 8) return;
  const old = G.up ? C.b.find(b => b.x === G.x && b.y === G.y && b.id === G.b) : undefined, why = G.up ? old && old.lv < 3 && !C.q.some(q => q.up && q.x === G.x && q.y === G.y) ? '' : 'It is no longer needed.' : bldAvail(g, C, G.b); if (why) { lost(g, c, me, why); return; } let p: [number, number] | null = [G.x, G.y]; if (!G.up && !plotFree(g, C, G.x, G.y, G.b)) p = autoPlot(g, C, G.b); if (!p) { lost(g, c, me, 'No free plot is left.'); return; }
  C.q.push({ b: G.b, x: p[0], y: p[1], p: 0, t: buildTime(g, C, G.b, G.up ? old!.lv + 1 : 1), up: G.up }); delete c.goal; if (me) g.news('build', `Everything for ${BLD[G.b].name} is ready. Work begins in ${C.name}.`, { big: true, prov: C.prov, hist: false });
}
function lost(g: Game, c: Civ, me: boolean, why: string) { const n = c.goal!.b; dropGoal(g, c); if (me) g.news('build', `You no longer save for ${BLD[n].name}. ${why.replace(/\.?$/, '.')} All supplies were returned.`, { big: true, hist: false }); }

export const WORKS = ['The Great Census', 'The King\'s Road', 'The Thousand Wells', 'The Grand Canal', 'The Royal Granaries', 'The Long Bridge', 'The Lamplit Streets', 'The People\'s Gardens', 'The Deep Harbor', 'The Hall of Records', 'The Mountain Tunnel', 'The Great Survey'];
export const workName = (n: number) => WORKS[n % WORKS.length] + (n >= WORKS.length ? ' ' + 'I'.repeat(Math.min(3, 1 + Math.floor(n / WORKS.length))) : '');
/** Each great work costs 40% more than the one before. */
export const workCost = (g: Game, c: Civ): Cost => { const f = Math.pow(1.4, c.st.works || 0) * Math.max(.2, costMul(g)); return { food: Math.round(1500 * f), wood: Math.round(1100 * f), stone: Math.round(500 * f), gold: Math.round(1200 * f) }; };
export function greatWork(g: Game, c: Civ): string { if (c.perks.length + c.perkPts >= PERKS.length) return 'Your nation has every perk there is.'; const cost = workCost(g, c); if (!g.can(c.id, cost)) return 'Not enough ' + Object.keys(cost).filter(k => c.res[k as ResId] < (cost as any)[k]).join(' or ') + '.'; g.spend(c.id, cost); const n = workName(c.st.works || 0); bump(c, 'works'); c.perkPts++; c.st.culture = (c.st.culture || 0) + 50; giveXp(g, c, 20); g.news('wonder', `${c.name} finished a great work: ${n}.${c.id === g.s.player ? ' You have a new perk to choose.' : ''}`, { big: c.id === g.s.player, civ: c.id, prov: c.capital }); return ''; }

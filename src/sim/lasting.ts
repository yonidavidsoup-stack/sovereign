import { YEAR, type Game } from './core'; import * as E from './econ'; import { FOOT, wealth } from '../data/ages'; import type { ResId } from '../data/types';
/** The world never ends: people work on while you are away, and a fallen nation can rise again. */
const MAX_AWAY = 8 * 3600, PER_HOUR = 30, LEAST = 300;
/** What your people put aside while the game was closed. Nobody attacks in that time; the clock of the world stands still. */
export function away(g: Game, seconds: number): Partial<Record<ResId | 'research', number>> | null {
  const c = g.player; if (!(seconds >= LEAST) || !c.alive) return null; const months = Math.min(MAX_AWAY, seconds) / 3600 * PER_HOUR, cc = g.c(c.id), cap = E.storeCap(g, c), out: Partial<Record<ResId | 'research', number>> = {};
  for (const r of E.RES) { const n = Math.floor(Math.min(Math.max(0, cc.inc[r]) * months, Math.max(0, cap - c.res[r]))); if (n > 0) { c.res[r] += n; out[r] = n; } } const n = Math.floor(cc.inc.research * months * .5); if (n > 0) { E.addResearch(g, c, n); out.research = n; }
  for (const a of cc.armies) if (!a.battle) for (const u of a.units) u.hp = Math.min(1, u.hp + seconds / 3600); g.stale = true; return Object.keys(out).length ? out : null;
}
/** Your people found a new capital somewhere in the same world and keep everything they know. */
export function rebirth(g: Game): string {
  const s = g.s, me = s.player, c = g.player, P = g.geo.provs; if (Object.values(s.cities).some(x => x.civ === me)) return 'Your people still have a home.';
  const near = (p: number) => Object.values(s.cities).reduce((d, x) => Math.min(d, Math.hypot(P[x.prov].x - P[p].x, P[x.prov].z - P[p].z)), 60); let best = -1, bw = -1e9; for (const p of P) { if (!p.land || p.terrain === 'mountain' || s.provs[p.id].o >= 0 || s.provs[p.id].site === 'raiders' || g.cityAt(p.id) || p.nb.some(n => g.cityAt(n))) continue; const w = p.nb.filter(n => P[n].land && s.provs[n].o < 0).length * 6 + (p.coast ? 5 : 0) + Math.min(40, near(p.id)) * .5 + (c.explored[p.id] ? 4 : 0); if (w > bw) { bw = w; best = p.id; } }
  let rose = ''; if (best < 0) { const l = Object.values(s.cities).filter(x => g.civ(x.civ).capital !== x.prov).sort((a, b) => a.loyal - b.loyal); const x = l[0] || Object.values(s.cities)[0]; if (!x) return 'There is no place left.'; rose = g.civ(x.civ).name; x.civ = me; x.orig = me; x.loyal = 90; x.q = []; x.tq = []; best = x.prov; }
  c.alive = true; c.weary = 0; c.stability = 65; c.loans = []; c.temp = []; c.ageP = 0; c.capital = best; const f = wealth(c.age) * E.costMul(g); for (const r of E.RES) c.res[r] = Math.max(c.res[r], Math.round((r === 'gold' ? 250 : 220) * f)); s.provs[best].site = null; g.setOwner(best, me);
  let x = Object.values(s.cities).find(x => x.prov === best); if (!x) { x = E.makeCity(g, me, best, E.nameCity(g, c, E.syllables(c)), 8 + c.age * 4); for (const b of ['house', 'house', 'lodge', 'lumber', 'farm', 'market', 'barracks']) { const q = E.autoPlot(g, x, b); if (q) x.b.push({ id: b, x: q[0], y: q[1], lv: 1 }); } } if (c.help?.city) x.auto = true;
  for (const n of P[best].nb.filter(n => P[n].land && s.provs[n].o < 0).slice(0, 4)) { s.provs[n].site = null; g.setOwner(n, me); } for (const n of [best, ...P[best].nb]) c.explored[n] = 1; for (const o of s.civs) if (o.id !== me && o.kind !== 'barb') { const p = g.pair(me, o.id); p.war = false; p.score = 0; p.truce = s.time + YEAR * 10; }
  for (let i = 0; i < 3 + Math.min(3, c.age); i++) E.placeUnit(g, me, best, E.newUnit(g, c, FOOT[c.age])); E.placeUnit(g, me, best, E.newUnit(g, c, 'scout')).auto = !!c.help?.scout; c.st.reborn = (c.st.reborn || 0) + 1; g.dirty = g.stale = true; E.refresh(g); E.refresh(g);
  g.news('city', rose ? `${x.name} rises against ${rose} and flies the flag of ${c.name} again.` : `${c.name} lights its fire again at ${x.name}. Nobody may attack for ten years.`, { big: true, prov: best, civ: me }); return '';
}

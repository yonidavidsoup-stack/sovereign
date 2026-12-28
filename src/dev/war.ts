/** Dev helper, never shipped: stages a battle between two chosen armies. In the console: await war(8, ['heavytank'], ['motorinf']) */
import { store } from '../store'; import { DEFAULTS } from '../sim/engine'; import * as E from '../sim/econ'; import { declareWar } from '../sim/dip'; import type { Army, Civ } from '../sim/core'; import { stage } from '../render/stage';
const nap = (n: number) => new Promise(r => setTimeout(r, n));
export async function war(age: number, mine: string[], theirs: string[], wait = 5000, seed = 4242) {
  store.start({ ...DEFAULTS, seed, culture: 'aurelia', startAge: age, events: false }); store.set({ modal: null }); await nap(1200);
  const g = store.game!, me = g.s.player, F = g.s.civs.find(x => x.alive && x.kind === 'major' && x.id !== me)!, ct = g.c(me).cities[0], sea = E.newUnit(g, g.player, mine[0], ct) && /naval/.test((await import('../data/units')).UNIT[mine[0]].cls);
  const ok = (n: number) => sea ? !g.geo.provs[n].land && !Object.values(g.s.armies).some(a => a.prov === n) : g.geo.provs[n].land && !g.cityAt(n); let near = -1, far = -1;
  for (const p of g.geo.provs) if (ok(p.id) && (sea || p.nb.includes(ct.prov))) { const n = p.nb.find(ok); if (n !== undefined) { near = p.id; far = n; break; } }
  const put = (c: Civ, p: number, l: string[]) => { let a: Army | null = null; for (const t of l) { const u = E.newUnit(g, c, t, g.c(c.id).cities[0]); if (!a) a = E.placeUnit(g, c.id, p, u) as Army; else if (!a.units.includes(u)) a.units.push(u); } return a!; };
  const B = put(F, far, theirs), A = put(g.player, near, mine); E.refresh(g); declareWar(g, me, F.id); store.do({ c: 'move', a: A.id, p: B.prov }); store.set({ paused: false, speed: 4, modal: null }); const own = () => g.s.battles.find(b => b.a.civ === me || b.d.civ === me); for (let i = 0; i < 400 && !own(); i++) await nap(60);
  const b = own(); if (b) { store.set({ speed: 1 }); store.go('battle', { battle: b.id }); await nap(wait); } store.toasts = []; store.bump(); return `${b ? 'battle' : 'no battle'}, ${Math.round(stage?.fps || 0)} fps`;
}

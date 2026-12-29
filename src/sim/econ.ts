import { goalStep } from './plans'; import { isFleet, isScout, order } from './war'; import { CUT, PRIZE, fleets, road } from './routes'; import { BLOCKADE, blockader } from './sea';
import { Game, MONTH, DT, GRID, MID, type Army, type City, type Civ, type CityCache, type Unit, type PlacedB } from './core';
import { BLD, FOCUSES } from '../data/buildings'; import { TECH, TECHS } from '../data/techs'; import { UNIT } from '../data/units'; import { AGES, LAST_AGE, wealth } from '../data/ages'; import { RESOURCES } from '../data/events';
import { TERRAIN_INFO } from './worldgen'; import type { Cost, ResId } from '../data/types'; import { GOV } from '../data/progress'; import { VOICES } from '../data/voices';
const firstWords = (o: Civ) => (VOICES[o.culture] || VOICES.m0).meet;
export const RES: ResId[] = ['gold', 'food', 'wood', 'stone', 'ore'];
export const LV_MULT = [0, 1, 1.7, 2.5]; const HOUSE_MULT = [0, 1, 1.6, 2.2];
/** Income multiplier by age, so that stockpiles stay in step with prices. See BALANCE.md. */
const BULK: Record<string, number[]> = { gold: [.9, .6, .45, .42], wood: [1.15, 1.05, 1, .95], stone: [.75, .5, .4, .38], ore: [.8, .55, .42, .4] };
/** From the Renaissance on, every income (and what people eat) grows with the age, in step with prices. */
export const grow = (age: number) => age <= 3 ? 1 : Math.pow(1.28, age - 3);
const bulk = (k: string, age: number) => ((k === 'stone' && age > 3 ? .6 : BULK[k]?.[Math.min(3, age)]) ?? 1) * (k === 'culture' ? Math.sqrt(grow(age)) : grow(age));
const BUILD_AGE = [1, 1.5, 2.1, ...Array(13).fill(2.8)];
/** Fortifications keep pace with the guns pointed at them. */
const fort = (age: number) => Math.pow(1.28, Math.max(0, age - 3));
export const TAXES = [{ name: 'Low', gold: .7, happy: 2 }, { name: 'Normal', gold: 1, happy: 0 }, { name: 'High', gold: 1.35, happy: -3 }, { name: 'Crushing', gold: 1.7, happy: -7 }];

export const cityRadius = (g: Game, c: City) => Math.min(5, 2 + g.civ(c.civ).age);
export function plotFree(g: Game, c: City, x: number, y: number, b?: string) {
  if (b === 'walls') return true;
  if (b === 'harbor') return x === GRID && y === MID;
  if (x === MID && y === MID) return false; const r = cityRadius(g, c); if (Math.abs(x - MID) > r || Math.abs(y - MID) > r) return false;
  return !c.b.some(q => q.x === x && q.y === y) && !c.q.some(q => !q.up && q.x === x && q.y === y);
}
/** Best open plot for a building: prefers neighbors it likes, otherwise close to the center. */
export function autoPlot(g: Game, c: City, b: string): [number, number] | null {
  if (b === 'walls') return [-1, -1]; if (b === 'harbor') return [GRID, MID];
  const r = cityRadius(g, c); let best: [number, number] | null = null, bs = -1e9; const outer = ['farm', 'lodge', 'lumber', 'quarry', 'mine', 'windmill'].includes(b);
  for (let y = MID - r; y <= MID + r; y++) for (let x = MID - r; x <= MID + r; x++) if (plotFree(g, c, x, y, b)) {
    const d = Math.max(Math.abs(x - MID), Math.abs(y - MID)); let s = outer ? -Math.abs(d - Math.min(r, 3)) * .6 : -d * .5; s += likes(c, b, x, y) * 2 + ((x * 7 + y * 13) % 5) * .05; if (s > bs) { bs = s; best = [x, y]; }
  }
  return best;
}
export function likes(c: City, id: string, x: number, y: number) { const l = BLD[id].likes; if (!l || x < 0) return 0; let n = 0; for (const b of c.b) if (b.x >= 0 && Math.abs(b.x - x) <= 1 && Math.abs(b.y - y) <= 1 && (b.x !== x || b.y !== y) && l.includes(b.id)) n++; return Math.min(4, n); }
export const costMul = (g: Game) => Math.pow(g.speedPace, .55) / g.s.settings.production;
export const timeMul = (g: Game) => Math.pow(g.speedPace, .45) / g.s.settings.production;
const scale = (c: Cost, f: number): Cost => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, Math.round(v! * f)]));
export function buildCost(g: Game, c: City, id: string, lv = 1): Cost { const d = BLD[id], n = c.b.filter(b => b.id === id).length; return scale(d.cost, costMul(g) * BUILD_AGE[d.age] * (lv === 1 ? (d.max > 1 ? 1 + n * .16 : 1) : lv === 2 ? 2.6 : 6.5)); }
export function buildTime(g: Game, c: City, id: string, lv = 1) { const d = BLD[id], m = g.c(c.civ).mods; let s = 1 + (m.buildPct || 0) + (FOCUSES[c.focus].mods.build || 0) + c.b.reduce((q, b) => q + (BLD[b.id].mods?.cityBuild || 0), 0); if (d.wonder) s += m.wonderPct || 0; return d.time * timeMul(g) * (lv === 1 ? 1 : lv === 2 ? 1.6 : 2.4) / Math.max(.3, s); }
export function unitCost(g: Game, _civ: number, id: string): Cost { return scale(UNIT[id].cost, costMul(g)); }
export function trainTime(g: Game, c: City, id: string) { const m = g.c(c.civ).mods; const s = 1 + (m.trainPct || 0) + (FOCUSES[c.focus].mods.train || 0) + c.b.reduce((q, b) => q + (BLD[b.id].mods?.trainPct || 0) * LV_MULT[b.lv], 0); return UNIT[id].time * timeMul(g) / s; }
/** Later ages have far larger economies behind them; this keeps each age near its target length. */
export const TECH_MUL = [5, 6.3, 5.6, 3.9, 4.4, 5, 5.6, 6.2, 6.8, 7.4, 7.4, 10, 13, 16.5, 20, 24];
export function techCost(g: Game, civ: number, id: string) {
  const c = g.civ(civ), t = TECH[id]; let known = 0; for (const m of c.met) if (g.civ(m).kind === 'major' && g.civ(m).alive && g.civ(m).techs[id]) known++;
  return t.cost * (t.age === 0 && c.age === 0 ? Math.min(10, 1 + (c.st.techs || 0) * .85) : TECH_MUL[t.age]) * g.speedPace / g.s.settings.research * (1 + .05 * Math.max(0, (g.c(civ)?.cities.length || 1) - 1)) * (1 - Math.min(.55, known * (t.age > 2 ? .08 : .05)));
}
/** Provinces you could settle, with their distance from your land in steps. Settlers cross water once your people can. */
export function reach(g: Game, civ: number): Map<number, number> { const P = g.geo.provs, c = g.civ(civ), max = 3 + Math.min(4, Math.floor(c.age / 2)), sail = !!g.mod(civ, 'embark'), d = new Map<number, number>(); let fr = [...g.c(civ).provs]; for (const p of fr) d.set(p, 0); for (let k = 1; k <= max; k++) { const nx: number[] = []; for (const p of fr) for (const n of P[p].nb) if (!d.has(n) && c.explored[n] && (P[n].land || sail)) { d.set(n, k); nx.push(n); } fr = nx; } return d; }
/** 0 for land no settler can reach, 1 for land at your border or under your soldiers' feet. */
export function steps(g: Game, civ: number, p: number): number { if (g.geo.provs[p].nb.some(n => g.s.provs[n].o === civ) || Object.values(g.s.armies).some(a => a.civ === civ && a.prov === p && !a.path.length)) return 1; return reach(g, civ).get(p) || 0; }
/** Every step away from your border adds two fifths to the price. */
export function claimCost(g: Game, civ: number, p = -1): Cost { const n = g.c(civ).provs.length, f = Math.max(.35, 1 + g.mod(civ, 'claimPct')) * costMul(g) * grow(g.civ(civ).age) * (p < 0 ? 1 : 1 + .4 * (Math.max(1, steps(g, civ, p)) - 1)); return { gold: Math.round((18 + Math.max(0, n - 3) * 9 + Math.max(0, n - 12) * 14) * f), food: Math.round((10 + n * 3) * f) }; }
export function cityCost(g: Game, civ: number): Cost { const n = g.c(civ).cities.length, f = costMul(g) * Math.pow(n, 1.35) * grow(g.civ(civ).age); return { food: Math.round(90 * f), wood: Math.round(100 * f), gold: Math.round((n > 1 ? 50 : 20) * f) }; }
export function devCost(g: Game, lv: number, age = 0): Cost { return scale([{ wood: 30 }, { wood: 110, stone: 50 }, { wood: 320, stone: 300, gold: 120 }][lv] || { gold: 1e9 }, costMul(g) * grow(age)); }
export function canClaim(g: Game, civ: number, p: number): string { const P = g.s.provs[p], G = g.geo.provs[p]; if (!G.land) return 'Water cannot be claimed.'; if (P.o >= 0) return 'Already owned.'; if (P.job) return 'Someone is already settling here.'; if (P.site === 'raiders' || Object.values(g.s.armies).some(a => a.prov === p && g.hostile(a.civ, civ))) return 'Drive out the hostile forces first.'; if (!g.civ(civ).explored[p]) return 'Unexplored.'; if (!steps(g, civ, p)) return 'Too far away. Claim something in between first, or send an army there.'; return ''; }
export function canFound(g: Game, civ: number, p: number): string { const P = g.s.provs[p], G = g.geo.provs[p]; if (P.o !== civ) return 'You must own the province.'; if (P.job) return 'Work is already under way here.'; if (G.terrain === 'mountain') return 'Mountains are too steep for a city.'; if (g.cityAt(p) || G.nb.some(n => g.cityAt(n) || g.s.provs[n].job?.k === 'city')) return 'Too close to another city.'; return ''; }
export function bldAvail(g: Game, c: City, id: string): string {
  const d = BLD[id], civ = g.civ(c.civ); if (d.tech && !civ.techs[d.tech]) return `Needs ${TECH[d.tech].name}`; if (d.needs === 'coast' && !g.geo.provs[c.prov].coast) return 'Needs a coastal city';
  if (d.wonder) { if (g.s.wonders[id] !== undefined) return 'Already completed by ' + (g.s.cities[g.s.wonders[id]] ? g.civ(g.s.cities[g.s.wonders[id]].civ).name : 'a lost city'); for (const o of g.c(c.civ).cities) if (o.q.some(q => q.b === id)) return 'Already under construction'; }
  const n = c.b.filter(b => b.id === id).length + c.q.filter(q => q.b === id && !q.up).length; if (n >= d.max) return d.max > 1 ? `Limit of ${d.max} reached` : 'Already built here'; return '';
}
export function unitAvail(g: Game, c: City, id: string): string { const d = UNIT[id], civ = g.civ(c.civ); if (d.tech && !civ.techs[d.tech]) return `Needs ${TECH[d.tech].name}`; if (d.cls === 'naval' && !g.geo.provs[c.prov].coast) return 'Needs a coastal city'; if (d.bld && !c.b.some(b => b.id === d.bld)) return `Needs a ${BLD[d.bld].name}`; return ''; }

export function cityCalc(g: Game, c: City): CityCache {
  const civ = g.civ(c.civ), m = g.c(c.civ).mods, G = g.geo.provs[c.prov], f = FOCUSES[c.focus].mods; const raw: Record<string, number> = { food: 7, wood: 4, stone: 1.5, gold: 5, ore: civ.techs.copper ? 1 : 0, research: 3 + civ.age * 2, culture: 1 };
  let jobs = 0, housing = 7 + civ.age * 4 + (m.housing || 0), def = (20 + Math.min(3, civ.age) * 25) * fort(civ.age), bh = 0; const pop = c.pop;
  for (const b of c.b) jobs += BLD[b.id].jobs * (1 + (b.lv - 1) * .5); const eff = jobs ? Math.min(1, .25 + .75 * pop * .62 / jobs) : 1;
  for (const b of c.b) {
    const d = BLD[b.id], lm = LV_MULT[b.lv] * (1 + likes(c, b.id, b.x, b.y) * .1); if (d.housing) housing += d.housing * HOUSE_MULT[b.lv] * (1 + civ.age * .08 + (civ.age < 4 ? civ.age * .02 : .06)); if (d.defense) def += d.defense * LV_MULT[b.lv] * (1 + Math.min(3, civ.age) * .35) * (d.age > 3 ? fort(civ.age) : fort(Math.min(6, civ.age))); if (d.happy) bh += d.happy * (1 + (b.lv - 1) * .5);
    if (b.id === 'house') bh += likes(c, 'house', b.x, b.y) * .08;
    if (d.yields) for (const k in d.yields) raw[k] = (raw[k] || 0) + (d.yields as any)[k] * lm * (d.jobs ? eff : 1) * (b.id === 'farm' ? 1 + (m.farmPct || 0) : 1);
  }
  if (G.river) raw.food *= 1.15; raw.gold += pop * .16 * TAXES[civ.tax].gold; raw.research += pop * .09;
  const why = [{ l: 'Base contentment', v: 5 }, { l: 'Buildings', v: bh * .6 }, { l: 'Rising expectations', v: -Math.min(3, civ.age) * 2.5 - Math.max(0, civ.age - 3) * 1.8 }, { l: 'Traditions, technology and luxuries', v: m.happy || 0 }, { l: 'Crowding', v: -pop * .13 / (1 + Math.max(0, civ.age - 3) * .15) }, { l: 'Taxes', v: TAXES[civ.tax].happy }, { l: 'War weariness', v: -civ.weary * .1 }, { l: 'City focus', v: f.happy || 0 }];
  if (pop > housing) why.push({ l: 'Not enough housing', v: -Math.min(6, (pop - housing) * .5) }); if (civ.res.food <= 0) why.push({ l: 'Starvation', v: -8 }); if (!settled(c) && c.loyal < SETTLED) why.push({ l: 'Recently conquered', v: -4 }); const extra = g.c(c.civ).cities.length; if (extra > 4) why.push({ l: 'Large empire', v: -(extra - 4) * .5 });
  const happy = why.reduce((s, x) => s + x.v, 0), hf = Math.max(.65, Math.min(1.25, 1 + happy * .02)), y: Record<string, number> = {};
  for (const k in raw) { let v = raw[k] * (1 + (m[k + 'Pct'] || 0) + (f[k] || 0)); if (k !== 'food' && k !== 'culture') v *= hf; v *= bulk(k, civ.age); if (c.loyal < 40) v *= .5; y[k] = v; }
  if ((g.s.provs[c.prov].fall || 0) > g.s.time) for (const k in y) y[k] *= .4;
  const room = Math.max(-.2, 1 - pop / Math.max(1, housing)), cg = c.b.reduce((s, b) => s + (BLD[b.id].mods?.cityGrowth || 0) * (.5 + b.lv * .5), 0);
  const growth = civ.res.food <= 0 ? -.12 : (.34 + pop * .008) * room * 1.5 * (1 + (m.growth || 0) + cg + (f.growth || 0)) * hf / Math.pow(g.speedPace, .5) - ((g.s.provs[c.prov].fall || 0) > g.s.time ? .6 : 0);
  return { y, happy, why: why.filter(w => Math.abs(w.v) > .04), housing: Math.floor(housing), def: def * (1 + (m.cityDef || 0) + (f.def || 0)), jobs: Math.ceil(jobs), eff, growth };
}
export function provYield(g: Game, p: number, civ: number): Record<string, number> {
  const G = g.geo.provs[p], P = g.s.provs[p], m = g.c(civ)?.mods || {}, C = g.civ(civ), y: Record<string, number> = {}; if ((P.fall || 0) > g.s.time) return y; const lv = .7 + P.dev * .6;
  for (const [k, v] of Object.entries(TERRAIN_INFO[G.terrain].y)) if (k !== 'ore' || C.techs.copper) y[k] = v * lv;
  if (m.grassFood && (G.terrain === 'grass' || G.terrain === 'plains')) y.food = (y.food || 0) + m.grassFood * lv; if (m.desertGold && G.terrain === 'desert') y.gold = (y.gold || 0) + m.desertGold; if (m.tundraFood && G.terrain === 'tundra') y.food = (y.food || 0) + m.tundraFood;
  if (G.res) { const r = RESOURCES[G.res]; if (!r.tech || C.techs[r.tech]) for (const k in r.yields) y[k] = (y[k] || 0) + r.yields[k] * (.8 + P.dev * .4); }
  if (P.dev) y.gold = (y.gold || 0) + P.dev * .7; if ((P.raid || 0) > g.s.time) for (const k in y) y[k] *= .35; return y;
}
export const tradeValue = (g: Game, a: number, b: number) => { const ia = g.c(a), ib = g.c(b); if (!ia || !ib) return 0; const d = Math.hypot(g.geo.provs[g.civ(a).capital]?.x - g.geo.provs[g.civ(b).capital]?.x || 0, g.geo.provs[g.civ(a).capital]?.z - g.geo.provs[g.civ(b).capital]?.z || 0); return (3 + Math.sqrt(Math.min(ia.pop, ib.pop)) * 1.1 + Math.sqrt(Math.max(ia.pop, ib.pop)) * .4) * (1 + Math.min(.6, d / 250)) * (g.s.crisis > g.s.time ? .6 : 1) * grow(Math.min(g.civ(a).age, g.civ(b).age + 2)); };
/** War weariness stops here, so that a long war hurts without making a nation ungovernable. */
export const MAX_WEARY = 80;
export const tradeSlots = (g: Game, i: number) => 2 + g.mod(i, 'tradeSlots');
export const partners = (g: Game, i: number) => g.s.civs.filter(c => c.alive && c.id !== i && c.kind !== 'barb' && g.pair(i, c.id).tr.trade).map(c => c.id);

/** What the storehouses can hold. Anything above it slowly goes to waste. */
export const storeCap = (g: Game, c: Civ) => Math.round((c.age <= 3 ? 4000 * wealth(c.age) : 16000 * Math.pow(1.35, c.age - 3)) * Math.max(1, costMul(g)));

/** Quick recount after armies move or land changes hands: who owns what and where. Incomes and sight follow with the full refresh, once a second. */
export function relist(g: Game) {
  g.cityIdx.clear(); for (const c of g.s.civs) { const q = g.cc[c.id]; q.provs = []; q.cities = []; q.armies = []; q.pop = 0; q.power = 0; q.units = 0; }
  g.s.provs.forEach((p, i) => { if (p.o >= 0) g.cc[p.o].provs.push(i); }); for (const id in g.s.cities) { const c = g.s.cities[id], q = g.cc[c.civ]; g.cityIdx.set(c.prov, c); q.cities.push(c); q.pop += c.pop; if (!g.ct[c.id]) g.ct[c.id] = cityCalc(g, c); }
  for (const id in g.s.armies) { const a = g.s.armies[id], q = g.cc[a.civ]; q.armies.push(a); q.units += a.units.length; q.power += g.armyPower(a); } g.dirty = false;
}
export function refresh(g: Game) {
  g.cityIdx.clear(); for (const c of Object.values(g.s.cities)) g.cityIdx.set(c.prov, c);
  for (const c of g.s.civs) { const old = g.cc[c.id]; g.cc[c.id] = { mods: {}, inc: {}, why: {}, provs: [], cities: [], armies: [], power: 0, vis: old?.vis || new Uint8Array(g.geo.provs.length), score: 0, happy: 0, pop: 0, routes: 0, units: 0 }; }
  g.s.provs.forEach((p, i) => { if (p.o >= 0) g.cc[p.o].provs.push(i); }); for (const c of Object.values(g.s.cities)) { g.cc[c.civ].cities.push(c); g.cc[c.civ].pop += c.pop; } for (const a of Object.values(g.s.armies)) g.cc[a.civ].armies.push(a);
  for (const c of g.s.civs) if (c.alive) g.cc[c.id].mods = g.computeMods(c); const F = fleets(g), prize: [number, number][] = [];
  for (const c of g.s.civs) {
    if (!c.alive || c.kind === 'barb') { if (c.kind === 'barb') for (const a of g.cc[c.id].armies) g.cc[c.id].power += g.armyPower(a); continue; }
    const cc = g.cc[c.id], m = cc.mods, why: Record<string, { l: string; v: number }[]> = {}; const add = (k: string, l: string, v: number) => { if (Math.abs(v) < .005) return; const L = why[k] ||= []; const e = L.find(x => x.l === l); if (e) e.v += v; else L.push({ l, v }); };
    let hs = 0; for (const city of cc.cities) { const q = g.ct[city.id] = cityCalc(g, city); hs += q.happy * city.pop; for (const k in q.y) add(k, city.name, q.y[k]); if (F.size && q.y.gold > 0 && blockader(g, city, F) >= 0) add('gold', 'Harbors shut by enemy ships', -q.y.gold * BLOCKADE); add('food', 'Population eats', -city.pop * .62 * grow(c.age)); } cc.happy = cc.pop ? hs / cc.pop : 0;
    for (const p of cc.provs) { const y = provYield(g, p, c.id); for (const k in y) add(k, 'Provinces', y[k] * bulk(k, c.age) * (1 + (m[k + 'Pct'] || 0)) * (c.weary > 60 ? .85 : 1)); }
    if (m.goldFlat) add('gold', 'Technology and perks', m.goldFlat); if (m.researchFlat) add('research', 'Technology and perks', m.researchFlat);
    const ps = partners(g, c.id); cc.routes = ps.length; for (const p of ps) { const r = road(g, c.id, p, F); add('gold', 'Trade with ' + g.civ(p).name, r.gold); if (r.cut >= 0 && g.hostile(r.cut, c.id)) prize.push([r.cut, r.base * CUT * PRIZE]); if (g.pair(c.id, p).tr.research) add('research', 'Joint research', (2 + cc.pop * .05) * grow(c.age)); }
    for (const o of g.s.civs) if (o.alive && o.id !== c.id && o.kind === 'major' && !g.pair(c.id, o.id).tr.trade && g.pair(c.id, o.id).tr.research) add('research', 'Joint research', (2 + cc.pop * .05) * grow(c.age));
    let ug = 0, uf = 0; for (const a of cc.armies) { const cmd = c.cmds.find(x => x.id === a.cmd), f = cmd?.skills.includes('logistics') ? .8 : 1; for (const u of a.units) { ug += UNIT[u.t].upkeep.gold * f; uf += UNIT[u.t].upkeep.food * f; cc.units++; } cc.power += g.armyPower(a); } const up = Math.max(.3, 1 + (m.upkeepPct || 0)) * (c.kind === 'minor' ? .3 : 1); add('gold', 'Army upkeep', -ug * up); add('food', 'Army rations', -uf * up);
    if (cc.cities.length > 2) add('gold', 'City administration', -(cc.cities.length - 2) * (2 + Math.min(3, c.age) * 1.5) * grow(c.age)); if (c.cmds.length) add('gold', 'Commander salaries', -c.cmds.length * 1.5 * grow(c.age));
    for (const p of g.s.pay) { if (p.from === c.id) add('gold', 'Payments to ' + g.civ(p.to).name, -p.n); if (p.to === c.id) add('gold', 'Payments from ' + g.civ(p.from).name, p.n); } for (const l of c.loans) add('gold', 'Loan repayment', -l.per);
    // Hoards leak: this keeps late stockpiles meaningful without punishing saving for the next big thing.
    const hoard = storeCap(g, c); if (c.res.gold > hoard) add('gold', 'Corruption', -(c.res.gold - hoard) * .025);
    for (const r of ['food', 'wood', 'stone', 'ore'] as ResId[]) if (c.res[r] > hoard) add(r, 'Spoilage and waste', -(c.res[r] - hoard) * .05);
    cc.why = why; for (const k of [...RES, 'research', 'culture']) cc.inc[k] = (why[k] || []).reduce((s, x) => s + x.v, 0); cc.inc.research = Math.max(1, cc.inc.research);
    cc.score = Math.round(cc.pop * 2 + cc.provs.length * 6 + cc.cities.length * 20 + Object.keys(c.techs).length * 8 + (c.st.wonders || 0) * 60 + cc.power * .4 + (c.st.culture || 0) * .05 + c.age * 80);
  }
  for (const [i, n] of prize) { const cc = g.cc[i], w = cc.why.gold ||= [], e = w.find(x => x.l === 'Captured cargo'); if (e) e.v += n; else w.push({ l: 'Captured cargo', v: n }); cc.inc.gold += n; }
  vision(g); g.dirty = g.stale = false;
}
export function vision(g: Game) {
  const { provs } = g.geo;
  for (const c of g.s.civs) {
    if (!c.alive || c.kind === 'barb') continue; const cc = g.cc[c.id], v = cc.vis, ex = c.explored; v.fill(0); const bonus = cc.mods.vision || 0;
    const mark = (p: number, r: number) => { let fr = [p]; if (!v[p]) v[p] = 1; const seen = new Set(fr); for (let k = 0; k < r; k++) { const nx: number[] = []; for (const f of fr) for (const n of provs[f].nb) if (!seen.has(n)) { seen.add(n); v[n] = 1; nx.push(n); } fr = nx; } };
    for (const p of cc.provs) mark(p, 1 + (g.cityAt(p) ? Math.min(2, bonus) : 0)); for (const a of cc.armies) mark(a.prov, (a.units.some(u => UNIT[u.t].cls === 'recon') ? 2 : 1) + Math.min(2, bonus));
    for (const o of c.met) if ((c.next['intel' + o] || 0) > g.s.time) { for (const p of g.cc[o].provs) v[p] = 1; for (const a of g.cc[o].armies) v[a.prov] = 1; }
    if (c.kind !== 'major') { for (let i = 0; i < v.length; i++) if (v[i]) ex[i] = 1; continue; }
    for (let i = 0; i < v.length; i++) if (v[i]) { if (!ex[i]) { ex[i] = 1; if (c.id === g.s.player) g.signal({ k: 'explore', prov: i }); } const o = g.s.provs[i].o; if (o >= 0 && o !== c.id && !c.met.includes(o) && g.civ(o).alive) meet(g, c.id, o); }
    for (const a of Object.values(g.s.armies)) if (v[a.prov] && a.civ !== c.id && g.civ(a.civ).kind !== 'barb' && !c.met.includes(a.civ)) meet(g, c.id, a.civ);
  }
}
export function meet(g: Game, a: number, b: number) {
  const A = g.civ(a), B = g.civ(b); A.met.push(b); if (!B.met.includes(a)) B.met.push(a); bump(A, 'met', B.kind === 'major' ? 1 : 0); bump(B, 'met', A.kind === 'major' ? 1 : 0);
  const pl = g.s.player, o = a === pl ? B : b === pl ? A : null; if (!o) return;
  if (o.kind === 'major') { g.news('meet', `You have met ${o.leader}, ${o.title} of ${o.name}.`, { big: true, prov: o.capital, civ: o.id }); g.gain(pl, { gold: 25 }); g.signal({ k: 'meet', civ: o.id }); g.s.inbox.push({ id: g.id(), from: o.id, t: g.s.time, me: false, read: false, txt: firstWords(o) }); }
  else g.news('meet', `Your people have reached the independent settlement of ${o.name}.`, { big: true, prov: o.capital, civ: o.id });
}
export const bump = (c: Civ, k: string, n = 1) => { c.st[k] = (c.st[k] || 0) + n; };
export function giveXp(g: Game, c: Civ, n: number) { c.xp += n; let need = xpNeed(c.level); while (c.xp >= need) { c.xp -= need; c.level++; c.perkPts++; if (c.id === g.s.player) { g.news('level', `${c.name} reached civilization level ${c.level}. A new perk point is ready.`, { big: true, hist: false }); g.signal({ k: 'level', n: c.level }); } need = xpNeed(c.level); } }
export const xpNeed = (lv: number) => Math.round(55 + lv * 45 + lv * lv * 6);

export const canTech = (c: Civ, id: string) => !c.techs[id] && TECH[id].pre.every(p => c.techs[p]) && TECH[id].age <= c.age;
export const ageTechs = (c: Civ) => TECHS.filter(t => t.age === c.age && c.techs[t.id]).length;
export const canAge = (g: Game, c: Civ) => c.age < LAST_AGE && !c.ageP && ageTechs(c) >= AGES[c.age].need;
export const ageCost = (g: Game, c: Civ): Cost => scale(AGES[c.age].cost, costMul(g) * 1.4);
export const slots = (g: Game, i: number) => 1 + g.mod(i, 'researchSlots');
export function learn(g: Game, c: Civ, id: string, how = '') {
  if (c.techs[id]) return; c.techs[id] = 1; c.research = c.research.filter(r => r.id !== id); c.rq = c.rq.filter(r => r !== id); bump(c, 'techs'); giveXp(g, c, 12 + TECH[id].age * 14); g.dirty = true;
  if (c.id === g.s.player) { g.news('tech', `${TECH[id].name} learned${how}.`, { civ: c.id }); g.signal({ k: 'tech', id }); }
  if (TECH[id].mods?.equipTier) g.signal({ k: 'equip', civ: c.id });
}
export function addResearch(g: Game, c: Civ, n: number) { fillResearch(g, c); const r = c.research[0]; if (r) r.p += n; else c.st.bank = (c.st.bank || 0) + n; }
export function fillResearch(g: Game, c: Civ) {
  const n = slots(g, c.id); while (c.research.length < n) { const i = c.rq.findIndex(q => canTech(c, q)); if (i < 0) break; const [id] = c.rq.splice(i, 1); if (!c.research.some(r => r.id === id)) c.research.push({ id, p: c.st['p_' + id] || 0 }); }
  if (c.research[0] && c.st.bank) { c.research[0].p += c.st.bank; c.st.bank = 0; }
}
export function newUnit(g: Game, c: Civ, t: string, city?: City): Unit { const xp = (city?.focus === 'military' ? 30 : 0) + (city?.b.some(b => b.id === 'armory') ? 30 : 0); return { id: g.id(), t, hp: 1, xp, name: '', kills: 0, battles: 0, born: g.s.time, from: city?.name || c.name }; }

export function placeUnit(g: Game, civ: number, prov: number, u: Unit) {
  const naval = UNIT[u.t].cls === 'naval', recon = UNIT[u.t].cls === 'recon', cap = g.armyCap(civ); let where = prov;
  if (naval) { const w = g.geo.provs[prov].nb.filter(n => !g.geo.provs[n].land); if (w.length) where = w[0]; }
  let a = recon ? undefined : Object.values(g.s.armies).find(a => a.civ === civ && a.prov === where && !a.path.length && !a.battle && a.units.length < cap && UNIT[a.units[0].t].cls !== 'recon' && (UNIT[a.units[0].t].cls === 'naval') === naval);
  if (!a) { a = { id: g.id(), civ, name: recon ? 'Scouts' : freeName(g, civ, naval), units: [], prov: where, path: [], prog: 0, cmd: 0, auto: false, battle: 0, hold: 0 }; g.s.armies[a.id] = a; }
  a.units.push(u); g.dirty = true; return a;
}
/** The lowest number no army of this nation uses. */
export function freeName(g: Game, civ: number, naval = false) { const k = naval ? ' Fleet' : ' Army', used = new Set<string>(); for (const id in g.s.armies) if (g.s.armies[id].civ === civ) used.add(g.s.armies[id].name); let n = 1; while (used.has(ord(n) + k)) n++; return ord(n) + k; }
export const ord = (n: number) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
export function nameCity(g: Game, c: Civ, syl: [string[], string[]]) { const used = new Set(Object.values(g.s.cities).map(x => x.name)); for (let i = 0; i < 60; i++) { const n = g.rng.pick(syl[0]) + g.rng.pick(syl[1]); if (!used.has(n)) return n; } return 'New ' + c.name; }
export function makeCity(g: Game, civ: number, prov: number, name: string, pop: number): City {
  const c: City = { id: g.id(), name, civ, orig: civ, prov, pop, b: [], q: [], tq: [], focus: 'balanced', auto: false, loyal: 100, wall: 1, founded: g.s.time }; g.s.cities[c.id] = c; g.cityIdx.set(prov, c); g.dirty = true; return c;
}

export function econStep(g: Game) {
  const f = DT / MONTH, s = g.s;
  for (const c of s.civs) {
    if (!c.alive || c.kind === 'barb') continue; const cc = g.cc[c.id];
    for (const r of RES) c.res[r] = Math.max(0, c.res[r] + cc.inc[r] * f);
    if (c.res.gold <= 0 && cc.inc.gold < 0) { c.stability -= .02; if (c.id === s.player && !(s.time < (c.next.broke || 0))) { c.next.broke = s.time + 60; g.news('warn', 'The treasury is empty. Soldiers are going unpaid and stability is falling.', { big: true, hist: false }); } if (g.rng.chance(.002)) { const a = cc.armies.find(a => a.units.length && !a.battle); if (a) { a.units.pop(); if (!a.units.length) delete s.armies[a.id]; g.dirty = true; if (c.id === s.player) g.news('warn', 'An unpaid unit has deserted.', { hist: false }); } } }
    if (c.res.food <= 0 && c.id === s.player && !(s.time < (c.next.hungry || 0))) { c.next.hungry = s.time + 60; g.news('warn', 'Food has run out and your cities are shrinking. Build farms or lodges, or buy food in Economy.', { big: true, hist: false }); }
    if (c.next.warhead && c.next.warhead <= s.time) { delete c.next.warhead; bump(c, 'nukes'); if (c.id === s.player) g.news('war', 'A nuclear warhead is ready. Rivals will think twice before attacking you.', { big: true, hist: false }); }
    c.st.goldPeak = Math.max(c.st.goldPeak || 0, c.res.gold); c.st.culture = (c.st.culture || 0) + cc.inc.culture * f;
    for (const l of c.loans) l.left -= l.per * f; if (c.loans.some(l => l.left <= 0)) c.loans = c.loans.filter(l => l.left > 0);
    if (c.goal) goalStep(g, c);
    // research
    fillResearch(g, c); const n = c.research.length;
    if (n) { const each = cc.inc.research * (1 + .35 * (n - 1)) / n * f; for (const r of [...c.research]) { r.p += each; if (r.p >= techCost(g, c.id, r.id)) learn(g, c, r.id); } } else if (c.kind === 'major') c.st.bank = Math.min(cc.inc.research * 30, (c.st.bank || 0) + cc.inc.research * f);
    if (c.govT > 0) { c.govT -= DT; if (c.govT <= 0) { g.dirty = true; if (c.id === s.player) g.news('gov', `${c.name} is now governed as a ${GOV[c.gov].name}.`, { big: true, civ: c.id }); } }
    if (c.temp.length) { const k = c.temp.length; c.temp = c.temp.filter(t => t.until > s.time); if (c.temp.length !== k) g.dirty = true; }
    // ageing
    if (c.ageP > 0) { c.ageP -= DT; if (c.ageP <= 0) { c.ageP = 0; c.age++; g.dirty = true; giveXp(g, c, 60 * c.age); const first = !s.civs.some(o => o.id !== c.id && o.age >= c.age && o.kind === 'major'); if (c.age === 2 && first) bump(c, 'firstClassical'); g.news('age', `${c.name} entered the ${AGES[c.age].name}${first ? ', the first in the world' : ''}.`, { big: c.id !== s.player && first && g.knows(s.player, c.id), civ: c.id, prov: c.capital }); if (c.id === s.player) g.signal({ k: 'age', n: c.age }); } }
    // stability
    const target = 58 + (cc.mods.stability || 0) + cc.happy * 2.2 - c.weary * .35 - Math.max(0, cc.provs.length - cc.cities.length * 9) * .8 - (c.res.gold <= 0 ? 20 : 0); c.stability += Math.max(-1, Math.min(1, (target - c.stability) * .05)) * f; c.stability = Math.max(0, Math.min(100, c.stability)); c.st.stabTarget = Math.max(0, Math.min(100, target));
    c.weary = Math.max(0, Math.min(MAX_WEARY, c.weary) - (g.wars(c.id).length ? 0 : 1.2 * f));
  }
  s.pay = s.pay.filter(p => p.until > s.time && s.civs[p.from].alive && s.civs[p.to].alive && !g.pair(p.from, p.to).war);
  for (const k in s.market) s.market[k] += (1 - s.market[k]) * .006 * f * 4;
  // provinces
  s.provs.forEach((P, i) => {
    const j = P.job; if (!j) return; if (!s.civs[j.civ].alive || (j.k !== 'claim' && P.o !== j.civ) || (j.k === 'claim' && P.o >= 0)) { P.job = null; return; } j.p += DT; if (j.p < j.t) return; P.job = null; const c = s.civs[j.civ];
    if (j.k === 'claim') { g.setOwner(i, j.civ); bump(c, 'claims'); giveXp(g, c, 5); if (c.id === s.player) g.signal({ k: 'claimed', prov: i }); if (P.site && P.site !== 'raiders') discover(g, j.civ, i); }
    else if (j.k === 'dev') { P.dev++; bump(c, 'devs'); giveXp(g, c, 4); g.dirty = true; g.signal({ k: 'dev', prov: i, civ: j.civ }); }
    else { const syl = syllables(c); const city = makeCity(g, j.civ, i, nameCity(g, c, syl), 3 + (g.mod(j.civ, 'newCityPop')) + c.age * 2); if (c.id !== s.player || c.help?.city) city.auto = true; bump(c, 'founded'); giveXp(g, c, 25); g.news('city', `${c.name} founded the city of ${city.name}.`, { big: c.id === s.player, prov: i, civ: c.id }); g.signal({ k: 'city', prov: i, civ: j.civ, city: city.id }); }
  });
  for (const c of Object.values(s.cities)) cityStep(g, c, f);
}
import { CULTURE } from '../data/civs';
export const syllables = (c: Civ): [string[], string[]] => CULTURE[c.culture]?.syl || [['Oak', 'Reed', 'Salt', 'Thorn'], ['ford', 'mere', 'wick', 'ton']];
/** Soldiers in a city keep it loyal: 6 points for each unit, up to 24. */
export const garrison = (g: Game, c: City) => Math.min(24, 6 * g.c(c.civ).armies.reduce((s, a) => s + (a.prov === c.prov && !isScout(a) && !isFleet(a) ? a.units.length : 0), 0));
/** A conquered city accepts its new nation for good at this loyalty. */
export const SETTLED = 60;
/** Founded, bought or won over: such a city never rebels by itself. */
export const settled = (c: City) => c.orig === c.civ || c.home === c.civ;
export const settle = (g: Game, c: City) => { if (settled(c) || c.loyal < SETTLED) return; c.home = c.civ; delete g.civ(c.civ).next['rev' + c.id]; if (c.civ === g.s.player) g.news('info', `${c.name} has settled down. It is yours for good.`, { big: g.s.time - (c.taken ?? 0) < 600, prov: c.prov, civ: c.civ, hist: false }); };
/** The loyalty a city moves toward. Settled cities stay above 50, and two units are enough to win over any other. */
export const loyalTarget = (g: Game, c: City) => { const civ = g.civ(c.civ); const own = settled(c), gar = garrison(g, c); return Math.max(own ? 50 : gar >= 12 ? 75 : 0, Math.min(100, 60 + (g.ct[c.id]?.happy || 0) * 3 + (civ.stability - 50) * .4 + c.b.reduce((s, b) => s + (BLD[b.id].mods?.cityLoyal || 0), 0) + (own ? 15 : -10) + gar)); };
/** Gifts and privileges: loyalty at once, for gold. */
export const calmCost = (g: Game, c: City): Cost => ({ gold: Math.round((60 + c.pop * 5) * wealth(g.civ(c.civ).age) * costMul(g)) });
export const calmIssue = (g: Game, c: City) => { const t = (g.civ(c.civ).next['calm' + c.id] || 0) - g.s.time; return c.loyal > 85 ? 'They are loyal already.' : t > 0 ? `They had gifts not long ago. Again in ${Math.ceil(t)} seconds.` : ''; };
function cityStep(g: Game, c: City, f: number) {
  const q = g.ct[c.id]; if (!q) return; const civ = g.civ(c.civ), m = g.c(c.civ).mods; c.pop = Math.max(1, c.pop + q.growth * f); civ.st.bigCity = Math.max(civ.st.bigCity || 0, c.pop);
  if (c.wall < 1 && !g.s.battles.some(b => b.city === c.id)) c.wall = Math.min(1, c.wall + .02 * f);
  const lt = loyalTarget(g, c); c.loyal += Math.max(-1.2, Math.min(1.2, (lt - c.loyal) * .06)) * f * (c.loyal < lt && civ.gov === 'empire' && !settled(c) ? .6 : 1); settle(g, c);
  if (c.q.length) delete c.idle; else c.idle ??= g.s.time; const par = 1 + (m.buildSlots || 0); let changed = false;
  for (let i = 0; i < Math.min(par, c.q.length); i++) c.q[i].p += DT;
  for (const it of [...c.q]) if (it.p >= it.t) {
    c.q.splice(c.q.indexOf(it), 1); changed = true; const d = BLD[it.b];
    if (it.up) { const b = c.b.find(b => b.x === it.x && b.y === it.y && b.id === it.b); if (b) b.lv++; bump(civ, 'upgrades'); }
    else {
      if (d.wonder) { if (g.s.wonders[it.b] !== undefined) { g.gain(c.civ, { gold: 200 }); continue; } g.s.wonders[it.b] = c.id; bump(civ, 'wonders'); if (it.b === 'moonshot') bump(civ, 'moon'); giveXp(g, civ, 120); g.news('wonder', `${civ.name} completed ${d.name.startsWith('The ') ? d.name : 'the ' + d.name} in ${c.name}.`, { big: true, prov: c.prov, civ: c.civ }); if (c.civ === g.s.player) g.signal({ k: 'wonder', id: it.b, city: c.id }); for (const o of Object.values(g.s.cities)) if (o.q.some(x => x.b === it.b)) { const lost = o.q.find(x => x.b === it.b)!; o.q = o.q.filter(x => x !== lost); g.gain(o.civ, scale(d.cost, .6 * costMul(g))); if (o.civ === g.s.player) g.news('wonder', `Work on ${d.name} in ${o.name} stops. 60% of the materials were recovered.`, { big: true }); } }
      c.b.push({ id: it.b, x: it.x, y: it.y, lv: 1 }); bump(civ, 'built');
    }
    giveXp(g, civ, 5 + d.age * 4); if (c.civ === g.s.player) { g.signal({ k: 'built', city: c.id, id: it.b, prov: c.prov }); if (!d.wonder && !it.up) g.news('build', `${d.name} completed in ${c.name}.`, { prov: c.prov, hist: false }); }
  }
  if (c.tq[0]) { const t = c.tq[0]; t.p += DT; if (t.p >= t.t) { c.tq.shift(); const u = newUnit(g, civ, t.u, c); const a = placeUnit(g, c.civ, c.prov, u); if (civ.rally !== undefined && UNIT[t.u].cls !== 'recon' && UNIT[t.u].cls !== 'naval') toRally(g, civ, a, u); bump(civ, 'trained'); if (UNIT[t.u].cls === 'naval') bump(civ, 'ships'); if (UNIT[t.u].abil.includes('armor')) bump(civ, 'tanks'); if (UNIT[t.u].cls === 'air') bump(civ, 'wings'); giveXp(g, civ, 3); if (c.civ === g.s.player) { g.signal({ k: 'trained', id: t.u, city: c.id, prov: a.prov }); g.news('unit', `${UNIT[t.u].name} ready in ${c.name}.`, { prov: c.prov, hist: false }); if (UNIT[t.u].cls === 'recon') a.auto = true; } } }
  if (changed) g.dirty = true;
}
/** Sends a new soldier to the muster point, where it joins whoever waits there. */
function toRally(g: Game, c: Civ, a: Army, u: Unit) {
  const p = c.rally!; if (g.s.provs[p].o !== c.id) { delete c.rally; return; } if (a.prov === p) return; let b = a; if (a.units.length > 1) { a.units = a.units.filter(x => x !== u); b = { id: g.id(), civ: c.id, name: freeName(g, c.id), units: [u], prov: a.prov, path: [], prog: 0, cmd: 0, auto: false, battle: 0, hold: 0 }; g.s.armies[b.id] = b; }
  if (order(g, b, p)) return; const to = Object.values(g.s.armies).find(x => x !== b && x.civ === c.id && x.units.length < g.armyCap(c.id) && !isScout(x) && !isFleet(x) && !x.join && (x.path.length ? x.path.at(-1) === p : x.prov === p)); if (to) b.join = to.id; g.dirty = true;
}
export function discover(g: Game, civ: number, p: number) {
  const P = g.s.provs[p], k = P.site; if (!k) return; P.site = null; const c = g.civ(civ), f = (1 + g.mod(civ, 'discoveryPct')) * (c.age <= 3 ? 1 + c.age * 1.4 : 5.2 * grow(c.age)), me = civ === g.s.player; bump(c, 'discoveries'); giveXp(g, c, 12); let txt = '';
  if (k === 'ruins') { const n = Math.round(28 * f); addResearch(g, c, n * Math.sqrt(g.speedPace)); txt = `Ancient ruins: the carvings give ${n} research.`; }
  else if (k === 'cache') { const r = { food: Math.round(50 * f), wood: Math.round(50 * f) }; g.gain(civ, r); txt = `Abandoned camp: +${r.food} food and +${r.wood} wood.`; }
  else if (k === 'hermit') { const opts = TECHS.filter(t => canTech(c, t.id)).sort((a, b) => a.cost - b.cost); if (opts[0]) { learn(g, c, opts[0].id, ' from the hermit'); txt = `The hermit teaches your people ${opts[0].name}.`; } else { g.gain(civ, { gold: Math.round(60 * f) }); txt = `The hermit has nothing left to teach, and pays for the company.`; } }
  else if (k === 'survivors') { const city = g.c(civ).cities[0]; if (city) city.pop += 2; txt = `Families from a lost village join ${city?.name || 'you'}: +2 population.`; }
  else if (k === 'relic') { const n = Math.round(70 * f); g.gain(civ, { gold: n }); txt = `Hidden vault: +${n} gold.`; }
  else if (k === 'raiders') { const n = Math.round(65 * f); g.gain(civ, { gold: n, food: Math.round(40 * f), ore: c.techs.copper ? 25 : 0 }); txt = `Raider hoard recovered: +${n} gold and supplies.`; }
  if (me) { g.news('discover', txt, { big: true, prov: p }); g.signal({ k: 'discover', prov: p, id: k, txt }); } g.dirty = true;
}
export { TECH, UNIT, BLD }; export type { PlacedB };

import { Game, DT, gentle, type Army, type Battle, type BUnit, type Civ, type City, type Commander, type Side, type Unit } from './core';
import { UNIT, RANK_XP } from '../data/units'; import { BLD } from '../data/buildings'; import { FOOT, wealth } from '../data/ages'; import { TERRAIN_INFO } from './worldgen'; import { bump, discover, grow, giveXp, newUnit } from './econ'; import { SKILLS, CMD_TITLES, CMD_TRAITS } from '../data/progress'; import { FIRST, LAST } from '../data/civs'; import { makePeace } from './dip'; import { FIRE, seaFire } from './sea';
export const COUNTER: Record<string, string> = { charge: 'flank', flank: 'volley', volley: 'hold', hold: 'charge' };
export const TACTICS: Record<string, { name: string; text: string }> = {
  charge: { name: 'Charge', text: '+18% melee attack, -10% defense. Beats Flank.' }, flank: { name: 'Flank', text: 'Mounted +30% and reach the back line. Beats Volley.' },
  volley: { name: 'Volley', text: '+28% ranged attack. Beats Hold.' }, hold: { name: 'Hold', text: '+22% defense, -8% attack. Beats Charge.' },
};
export const isShip = (u: Unit) => UNIT[u.t].cls === 'naval';
export const isFleet = (a: Army) => a.units.some(isShip) && a.units.every(isShip);
export const isScout = (a: Army) => a.units.every(u => UNIT[u.t].cls === 'recon');
export function canEnter(g: Game, a: Army, p: number): boolean {
  const G = g.geo.provs[p], m = g.c(a.civ).mods, fleet = isFleet(a), civ = g.civ(a.civ);
  if (civ.kind === 'barb') return G.land; if (fleet) { if (G.land) return false; return G.terrain === 'sea' || !!m.ocean; }
  if (!G.land) { if (!m.embark) return false; return G.terrain === 'sea' || !!m.ocean; }
  const o = g.s.provs[p].o; if (o < 0 || o === a.civ || g.hostile(a.civ, o) || g.allied(a.civ, o)) return true; return isScout(a) || !!g.pair(a.civ, o).tr.open || g.s.provs[a.prov].o === o;
}
export function findPath(g: Game, a: Army, to: number, limit = 1e9): number[] | null {
  if (to === a.prov) return []; const P = g.geo.provs, dist = new Map<number, number>([[a.prov, 0]]), prev = new Map<number, number>(), open: [number, number][] = [[0, a.prov]];
  const ex = g.civ(a.civ).explored, T = P[to];
  while (open.length) { let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i; const [, c] = open.splice(bi, 1)[0]; if (c === to) { const r = [to]; let k = to; while (prev.has(k)) { k = prev.get(k)!; if (k !== a.prov) r.push(k); } return r.reverse(); }
    const d = dist.get(c)!; if (d > limit) continue;
    for (const n of P[c].nb) { if (!canEnter(g, a, n)) continue; if (!ex[n] && n !== to && !isScout(a)) continue; const cost = d + TERRAIN_INFO[P[n].terrain].move * Math.hypot(P[n].x - P[c].x, P[n].z - P[c].z) / 12 + (P[n].land !== P[c].land ? .8 : 0); if (cost < (dist.get(n) ?? 1e9)) { dist.set(n, cost); prev.set(n, c); open.push([cost + Math.hypot(P[n].x - T.x, P[n].z - T.z) / 14, n]); } } }
  return null;
}
export function legTime(g: Game, a: Army, to: number) {
  const A = g.geo.provs[a.prov], B = g.geo.provs[to], m = g.c(a.civ).mods; let sp = Math.min(...a.units.map(u => UNIT[u.t].speed)); if (!isFinite(sp)) sp = 1;
  const cmd = g.civ(a.civ).cmds.find(c => c.id === a.cmd), sea = !B.land; if (!isFleet(a) && sea) sp = 1; const f = sp * (1 + (sea ? m.seaMovePct || 0 : m.movePct || 0) + (cmd?.skills.includes('logistics') ? .2 : 0)) * g.s.settings.movement * (g.s.provs[to].o === a.civ ? 1.2 : 1);
  return Math.max(1.4, 3.7 * Math.hypot(A.x - B.x, A.z - B.z) / 12 * TERRAIN_INFO[B.terrain].move / f);
}
export function order(g: Game, a: Army, to: number) {
  if (a.battle) return 'In battle.'; let p = findPath(g, a, to); if (!p) return 'No route there. It may be closed territory or water you cannot cross yet.';
  // more than halfway to the next place already: go on to it and turn there, instead of throwing the walk away
  const nx = a.path[0]; if (a.civ === g.s.player && nx !== undefined && a.prog >= .5 && p[0] !== nx && canEnter(g, a, nx) && !Object.values(g.s.armies).some(o => o.prov === nx && g.hostile(a.civ, o.civ)) && !(g.cityAt(nx) && g.hostile(a.civ, g.cityAt(nx)!.civ))) { const q = findPath(g, { ...a, prov: nx }, to); if (q) p = [nx, ...q]; }
  const keep = a.path[0] !== undefined && p[0] === a.path[0] ? a.prog : 0; a.path = p; a.prog = keep; delete a.delay; delete a.join; return ''; }
/** Seconds of marching left along a path. */
export function eta(g: Game, a: Army, path = a.path) { let t = 0, at = a.prov; path.forEach((p, i) => { t += legTime(g, { ...a, prov: at }, p) * (i || path !== a.path ? 1 : 1 - a.prog); at = p; }); return t + (path === a.path ? a.delay || 0 : 0); }
/** Moves b's units and commander into a. The caller has checked that this is allowed. */
export function mergeInto(g: Game, a: Army, b: Army) { const c = g.civ(a.civ); a.units.push(...b.units); if (b.cmd) { const x = c.cmds.find(x => x.id === b.cmd); if (x && !a.cmd) { a.cmd = b.cmd; x.army = a.id; } else if (x) x.army = 0; } delete g.s.armies[b.id]; g.dirty = true; }
function joinUp(g: Game, a: Army) { const t = g.s.armies[a.join!]; if (!t || t.civ !== a.civ || t.units.length + a.units.length > g.armyCap(a.civ)) { delete a.join; return; } if (t.prov !== a.prov) { const id = t.id; if (order(g, a, t.prov)) delete a.join; else a.join = id; return; } if (!t.battle && !t.path.length) mergeInto(g, t, a); }

export function moveStep(g: Game) {
  for (const a of Object.values(g.s.armies)) {
    if (!a.units.length) { delete g.s.armies[a.id]; g.dirty = true; continue; } if (a.battle) continue;
    if (!a.path.length) { if (a.join) { joinUp(g, a); if (!g.s.armies[a.id] || a.path.length) continue; } heal(g, a); if (a.hold > 0) a.hold -= DT; else occupy(g, a); continue; }
    if (a.delay) { a.delay = Math.max(0, a.delay - DT); if (a.delay > 0) continue; delete a.delay; }
    const to = a.path[0]; if (!canEnter(g, a, to)) { a.path = []; a.prog = 0; if (a.civ === g.s.player) g.news('unit', `${a.name} stopped: the way ahead is closed.`, { hist: false }); continue; }
    // soldiers on their way through, or on their way to join others, do not walk into a much stronger army by themselves
    if (!a.prog && a.civ === g.s.player && (a.join || a.path.length > 1) && !isScout(a) && !isFleet(a) && g.c(a.civ).vis[to] && !g.s.battles.some(b => b.prov === to && !b.over)) { const f = Object.values(g.s.armies).filter(o => o.prov === to && !isScout(o) && g.hostile(a.civ, o.civ)).reduce((s, o) => s + g.armyPower(o), 0); if (f > g.armyPower(a) * 1.6) { a.path = []; delete a.delay; delete a.join; g.news('unit', `${a.name} stopped: a stronger enemy is in the way.`, { hist: false, prov: a.prov }); continue; } }
    a.prog += DT / legTime(g, a, to); if (a.prog < 1) continue; a.prog = 0; a.prov = to; a.path.shift(); arrive(g, a);
  }
}
function arrive(g: Game, a: Army) {
  const p = a.prov, foes = Object.values(g.s.armies).filter(o => o.prov === p && o.id !== a.id && g.hostile(a.civ, o.civ)); const ongoing = g.s.battles.find(b => b.prov === p && !b.over);
  if (ongoing) { if (isScout(a)) return; const side = g.allied(a.civ, ongoing.a.civ) && g.hostile(a.civ, ongoing.d.civ) ? ongoing.a : g.allied(a.civ, ongoing.d.civ) && g.hostile(a.civ, ongoing.a.civ) ? ongoing.d : null; if (side && !isFleet(a)) { joinSide(g, ongoing, side, a); return; } }
  const real = foes.filter(f => !isScout(f)); for (const f of foes) if (isScout(f) && !isScout(a)) { flee(g, f, true); }
  const city = g.cityAt(p), hostileCity = city && g.hostile(a.civ, city.civ);
  if (real.length || (hostileCity && !isFleet(a))) { if (isScout(a)) { flee(g, a, false); return; } startBattle(g, a, real, hostileCity ? city : undefined); return; }
  if (!isFleet(a)) { if (g.s.provs[p].site && g.s.provs[p].site !== 'raiders' && g.s.provs[p].o < 0) discover(g, a.civ, p); a.hold = 2.5; }
  g.dirty = true;
}
/** Seconds an army must stand on an enemy province to take it. */
export const OCCUPY = 9;
function occupy(g: Game, a: Army) { const P = g.s.provs[a.prov]; if (P.o >= 0 && P.o !== a.civ && !isFleet(a) && !isScout(a) && g.hostile(a.civ, P.o) && g.civ(a.civ).kind !== 'barb' && !g.cityAt(a.prov) && !g.s.battles.some(b => b.prov === a.prov)) { const loser = P.o; if (!P.occ || P.occ.by !== a.civ || P.occ.from !== loser || g.s.time - P.occ.t > OCCUPY + 6) { P.occ = { by: a.civ, from: loser, t: g.s.time }; return; } if (g.s.time - P.occ.t < OCCUPY) return; g.setOwner(a.prov, a.civ); score(g, a.civ, loser, 4); g.civ(loser).weary += 1.5; } }
export const score = (g: Game, w: number, l: number, n: number) => { const p = g.pair(w, l); if (!p.war) return; p.score += w < l ? n : -n; p.score = Math.max(-100, Math.min(100, p.score)); };
export const warScore = (g: Game, a: number, b: number) => g.pair(a, b).score * (a < b ? 1 : -1);
function heal(g: Game, a: Army) { const o = g.s.provs[a.prov].o, dock = isFleet(a) && g.geo.provs[a.prov].nb.some(n => g.cityAt(n)?.civ === a.civ); const r = (dock ? .05 : o === a.civ ? (g.cityAt(a.prov) ? .05 : .03) : g.allied(a.civ, o) ? .02 : .008) * (1 + g.mod(a.civ, 'healPct') + (g.civ(a.civ).cmds.find(c => c.id === a.cmd)?.skills.includes('surgeon') ? .5 : 0)); for (const u of a.units) if (u.hp < 1) u.hp = Math.min(1, u.hp + r * DT / 2); }
export function flee(g: Game, a: Army, hurt: boolean) { const P = g.geo.provs; const opts = P[a.prov].nb.filter(n => canEnter(g, a, n) && !Object.values(g.s.armies).some(o => o.prov === n && g.hostile(o.civ, a.civ)) && !(g.cityAt(n) && g.hostile(a.civ, g.cityAt(n)!.civ))); opts.sort((x, y) => rate(y) - rate(x)); function rate(n: number) { const o = g.s.provs[n].o; return (o === a.civ ? 3 : o < 0 ? 1 : 0) + (P[n].land === P[a.prov].land ? 1.5 : 0) + (g.cityAt(n)?.civ === a.civ ? 2 : 0); } if (hurt) for (const u of a.units) u.hp = Math.max(.08, u.hp * .85); a.path = []; a.prog = 0; if (opts[0] === undefined) { delete g.s.armies[a.id]; g.dirty = true; return false; } a.prov = opts[0]; a.hold = 6; g.dirty = true; return true; }

function side(g: Game, civ: number, armies: Army[]): Side {
  const units: BUnit[] = armies.flatMap(a => a.units.map(u => ({ u, army: a.id, dmg: 0 }))); const cmds = armies.map(a => g.civ(civ).cmds.find(c => c.id === a.cmd)).filter(Boolean).sort((a, b) => b!.lv - a!.lv); const cmd = cmds[0];
  const ranged = units.filter(b => UNIT[b.u.t].cls === 'ranged').length, mounted = units.filter(b => UNIT[b.u.t].cls === 'mounted').length; const tactic = cmd ? CMD_TRAITS[cmd.trait].tactic : ranged > units.length * .45 ? 'volley' : mounted > units.length * .4 ? 'flank' : 'charge';
  return { civ, units, tactic, morale: 0, morale0: 0, hp0: 0, cmd: cmd?.id || 0, rally: false, cool: 0, dealt: 0 };
}
const cmdOf = (g: Game, s: Side) => g.civ(s.civ).cmds.find(c => c.id === s.cmd);
const militiaT = ['clubman', 'spearman', 'phalanx', 'halberdier', ...FOOT.slice(4)];
function startBattle(g: Game, a: Army, foes: Army[], city?: City) {
  const dc = city ? city.civ : foes[0].civ, A = side(g, a.civ, [a]), mine = foes.filter(f => f.civ === dc || g.allied(f.civ, dc)); const D = side(g, dc, mine);
  if (city) { const n = Math.min(7, 2 + Math.floor(city.pop / 12) + (g.civ(dc).kind === 'minor' ? 1 : 0)); for (let i = 0; i < n; i++) { const u = newUnit(g, g.civ(dc), militiaT[g.civ(dc).age]); u.name = 'City Militia'; u.hp = .85; D.units.push({ u, army: 0, mil: true, dmg: 0 }); } D.tactic = 'hold'; }
  if (!D.units.length) return;
  const mor = (s: Side) => { const c = cmdOf(g, s), civ = g.civ(s.civ); s.morale = s.morale0 = s.units.reduce((q, b) => q + g.unitStats(s.civ, b.u, c).morale, 0) / s.units.length + (civ.stability - 50) * .15 - civ.weary * .15 + (c ? c.lv * 2 : 0); s.hp0 = s.units.reduce((q, b) => q + g.unitStats(s.civ, b.u, c).hp * b.u.hp, 0); };
  mor(A); mor(D); const w = city ? (g.ct[city.id]?.def || 40) * city.wall : 0;
  const b: Battle = { id: g.id(), prov: a.prov, city: city?.id || 0, a: A, d: D, t: 0, round: 0, wall: w, wall0: w, over: false, winner: -1, hits: [], quick: false, endT: 0, factors: [] }; a.battle = b.id; for (const f of mine) { f.battle = b.id; f.path = []; f.prog = 0; } g.s.battles.push(b);
  b.factors = factors(g, b); const pl = g.s.player; const sm = minorFight(g, b); if (a.civ === pl || dc === pl) { g.signal({ k: 'battle', n: b.id, prov: a.prov, id: sm ? 'small' : '' }); g.news('war', a.civ === pl ? `${a.name} attacks ${city ? city.name : g.civ(dc).name}.` : `${g.civ(a.civ).name} attacks ${city ? city.name : mine[0]?.name || 'your forces'}!`, { big: !sm, prov: a.prov, hist: false }); }
}
/** Once a nation knows war, a clash of a few units is no headline. It is still in the log. */
const minorFight = (g: Game, b: Battle) => !b.city && b.a.units.length + b.d.units.length <= 4 && (g.player.st.wins || 0) + (g.player.st.losses || 0) >= 5;
function joinSide(g: Game, b: Battle, s: Side, a: Army) { for (const u of a.units) s.units.push({ u, army: a.id, dmg: 0 }); a.battle = b.id; a.path = []; s.morale += 12; if (!s.cmd && a.cmd && s.civ === a.civ) s.cmd = a.cmd; const c = cmdOf(g, s); s.hp0 += a.units.reduce((q, u) => q + g.unitStats(a.civ, u, c).hp * u.hp, 0); }
export function strength(g: Game, s: Side) { const c = cmdOf(g, s); return s.units.filter(b => !b.dead).reduce((q, b) => { const x = g.unitStats(s.civ, b.u, c); return q + (x.atk + x.def) * .5 * Math.sqrt(x.hp / 60) * (.3 + .7 * b.u.hp); }, 0); }
export function terrainDef(g: Game, b: Battle) { const G = g.geo.provs[b.prov]; return TERRAIN_INFO[G.terrain].def + (G.river ? .08 : 0); }
export function factors(g: Game, b: Battle) {
  const f: { t: string; good: boolean }[] = [], A = strength(g, b.a), D = strength(g, b.d), r = A / Math.max(1, D), G = g.geo.provs[b.prov]; // phrased from the attacker's side
  f.push({ t: r > 1 ? `Attackers were ${r.toFixed(1)}x as strong` : `Defenders were ${(1 / r).toFixed(1)}x as strong`, good: r > 1 }); if (seaFire(g, b.a.civ, b.prov)) f.push({ t: `Warships supported the attack: +${Math.round(FIRE * 100)}%`, good: true }); if (seaFire(g, b.d.civ, b.prov)) f.push({ t: `Warships supported the defense: +${Math.round(FIRE * 100)}%`, good: false }); const td = terrainDef(g, b); if (td > 0) f.push({ t: `${TERRAIN_INFO[G.terrain].name}${G.river ? ' and river' : ''} gave defenders +${Math.round(td * 100)}%`, good: false });
  if (b.wall0 > 0) f.push({ t: `City walls (${Math.round(b.wall0)}) shielded the defenders`, good: false }); if (COUNTER[b.a.tactic] === b.d.tactic) f.push({ t: `${TACTICS[b.a.tactic].name} beat ${TACTICS[b.d.tactic].name}`, good: true }); if (COUNTER[b.d.tactic] === b.a.tactic) f.push({ t: `${TACTICS[b.d.tactic].name} beat ${TACTICS[b.a.tactic].name}`, good: false });
  const ca = cmdOf(g, b.a), cd = cmdOf(g, b.d); if ((ca?.lv || 0) !== (cd?.lv || 0)) f.push({ t: (ca?.lv || 0) > (cd?.lv || 0) ? `${ca!.name} led the attack` : `${cd!.name} led the defense`, good: (ca?.lv || 0) > (cd?.lv || 0) });
  const xa = avgRank(g, b.a), xd = avgRank(g, b.d); if (Math.abs(xa - xd) > .6) f.push({ t: xa > xd ? 'Attackers were more experienced' : 'Defenders were more experienced', good: xa > xd });
  const mA = has(b.a, 'mounted'), sD = has(b.d, 'spear'), mD = has(b.d, 'mounted'), sA = has(b.a, 'spear'); if (mA && sD) f.push({ t: modern(b.d) ? 'Anti-tank teams stopped the attacking armor' : 'Defending spears punished mounted attackers', good: false }); if (mD && sA) f.push({ t: modern(b.a) ? 'Anti-tank teams broke the defending armor' : 'Attacking spears punished mounted defenders', good: true });
  const air = (s: Side) => s.units.filter(q => UNIT[q.u.t].cls === 'air').length, aa = (s: Side) => s.units.some(q => UNIT[q.u.t].abil.some(x => x === 'flak' || x === 'dogfight')); if (air(b.a) && !aa(b.d)) f.push({ t: 'Attackers ruled the sky', good: true }); if (air(b.d) && !aa(b.a)) f.push({ t: 'Defenders ruled the sky', good: false }); return f;
}
const modern = (s: Side) => s.units.some(q => UNIT[q.u.t].age > 5);
const has = (s: Side, c: string) => s.units.filter(b => UNIT[b.u.t].cls === c).length > s.units.length * .25; const avgRank = (g: Game, s: Side) => s.units.reduce((q, b) => q + g.rank(b.u), 0) / Math.max(1, s.units.length);
export const alive = (s: Side) => s.units.filter(b => !b.dead);
export const isBack = (b: BUnit) => { const c = UNIT[b.u.t]; if (c.age >= 4) return ['ranged', 'support', 'siege', 'air'].includes(c.cls); return c.range > 0 && c.cls !== 'naval' || c.cls === 'support' || c.cls === 'siege'; };
function strike(g: Game, b: Battle, S: Side, T: Side, atkIsA: boolean) {
  const mine = alive(S), foes = alive(T); if (!foes.length || !mine.length) return; const cs = cmdOf(g, S), ct = cmdOf(g, T), front = foes.filter(f => !isBack(f)), back = foes.filter(isBack), myFront = mine.filter(x => !isBack(x)), width = 7; const opening = b.round < 4, clash = b.round >= 4 && b.round < 8;
  const supp = foes.some(q => UNIT[q.u.t].abil.includes('suppress')), inspire = mine.some(x => UNIT[x.u.t].abil.includes('inspire')) ? .12 : 0, ctr = COUNTER[S.tactic] === T.tactic ? .14 : 0, mf = .55 + .45 * Math.max(0, Math.min(1, S.morale / 60)), td = atkIsA ? terrainDef(g, b) : 0, amb = ['forest', 'jungle', 'hills'].includes(g.geo.provs[b.prov].terrain), sea = !g.geo.provs[b.prov].land, guns = !sea && seaFire(g, S.civ, b.prov) ? 1 + FIRE : 1;
  const act = [...myFront.slice(0, width), ...mine.filter(isBack).slice(0, 7)];
  for (const x of act) {
    const d = UNIT[x.u.t], air = d.cls === 'air', rng = d.range > 0 && (d.age < 4 || d.cls === 'naval' || isBack(x)); if (opening && !d.range) continue; const early = opening && !isBack(x) && d.cls !== 'naval' && !d.abil.includes('antitank') ? .45 : 1; const st = g.unitStats(S.civ, x.u, cs); let atk = st.atk * (.45 + .55 * x.u.hp) * mf * (1 + inspire + ctr) * early * guns * (.85 + g.rng.next() * .3);
    if (S.tactic === 'charge' && !rng) atk *= 1.18; if (S.tactic === 'volley' && rng) atk *= 1.28; if (S.tactic === 'hold') atk *= .92; if (S.tactic === 'flank' && d.cls === 'mounted') atk *= 1.3; if (clash && d.abil.includes('charge')) atk *= supp ? 1.15 : 1.5; if (opening && d.abil.includes('sub')) atk *= 1.6; if (d.abil.includes('suppress')) T.morale -= .9; if (supp && !air && !isBack(x) && !d.abil.includes('armor')) atk *= .72; if (amb && d.abil.includes('ambush')) atk *= 1.3; if (sea && d.cls !== 'naval' && !air) atk *= .35;
    if (d.cls === 'support') { atk *= .5; if (d.abil.includes('mend')) { const w = mine.filter(m => m.u.hp < .95).sort((p, q) => p.u.hp - q.u.hp)[0]; if (w) w.u.hp = Math.min(1, w.u.hp + .05); } }
    if (atkIsA && b.wall > 0) { const siege = d.abil.includes('siege'); if (siege || !rng) { const w = atk * (siege ? 2.6 : .5); b.wall = Math.max(0, b.wall - w); S.dealt += w * .3; b.hits.push([x.u.id, -1, Math.round(w), b.t]); if (b.wall <= 0) { T.morale -= 12; g.signal({ k: 'breach', n: b.id, prov: b.prov }); } continue; } atk *= .6; } else if (d.abil.includes('siege')) atk *= air ? .8 : d.cls === 'mounted' || d.cls === 'melee' ? 1 : d.age > 3 ? .6 : .45;
    let pool = front.length ? front.slice(0, width) : back; if (S.tactic === 'flank' && d.cls === 'mounted' && back.length && g.rng.chance(.6)) pool = back; else if (rng && back.length && g.rng.chance(d.abil.includes('bomb') ? .5 : .25)) pool = back; if (d.abil.includes('flak') || d.abil.includes('dogfight')) { const up = foes.filter(f => !f.dead && UNIT[f.u.t].cls === 'air'); if (up.length) pool = up; } pool = pool.filter(f => !f.dead); if (!pool.length) pool = alive(T); if (!pool.length) return;
    const hit = (y: BUnit, f: number) => { const yd = UNIT[y.u.t], ys = g.unitStats(T.civ, y.u, ct); let def = ys.def * (1 + td), A = atk * f; if (T.tactic === 'hold') def *= 1.22; if (T.tactic === 'charge') def *= .9; if (d.abil.includes('antimount') && yd.cls === 'mounted') A *= 1.6; if (yd.abil.includes('antimount') && d.cls === 'mounted') def *= 1.3; if (d.abil.includes('pierce')) def *= .5; if (yd.abil.includes('stealth') && g.rng.chance(.35)) return; if (d.abil.includes('antitank') && (yd.abil.includes('armor') || yd.cls === 'mounted')) A *= 1.7; else if (yd.abil.includes('armor') && !d.abil.includes('armor') && !d.abil.includes('siege') && !air) A *= .55; if (yd.cls === 'air') A *= d.abil.includes('flak') ? 2 : d.abil.includes('dogfight') ? 1.6 : air ? 1 : .4; if (atkIsA && yd.abil.includes('entrench')) def *= 1.35; if (rng && yd.abil.includes('shield')) A *= .65; if (!rng && yd.abil.includes('kite') && g.rng.chance(.25)) return; if (!atkIsA && b.wall > 0 && d.range > 0) A *= 1.2;
      const dmg = A * 1.15 * A / (A + def); y.u.hp -= dmg / ys.hp; x.dmg += dmg; S.dealt += dmg; x.tgt = y.u.id; b.hits.push([x.u.id, y.u.id, Math.round(dmg), b.t]); T.morale -= dmg / Math.max(40, T.hp0) * 62 * (inspireT ? .75 : 1); if (y.u.hp <= .02) { y.dead = true; y.u.hp = 0; x.u.kills++; T.morale -= 40 / Math.max(3, T.units.length); S.morale = Math.min(S.morale0 + 10, S.morale + 2); } };
    const inspireT = foes.some(q => !q.dead && UNIT[q.u.t].abil.includes('inspire')); const y = g.rng.pick(pool); hit(y, 1); if (d.abil.includes('trample')) { T.morale -= 1.5; const z = pool.find(q => q !== y && !q.dead); if (z) hit(z, .45); }
  }
}
/** The tactic that suits this side's soldiers best against what the other side is doing. */
export function bestTactic(b: Battle, S: Side, T: Side): string { const l = alive(S), n = Math.max(1, l.length), part = (f: (u: BUnit) => boolean) => l.filter(f).length / n, far = part(x => UNIT[x.u.t].range > 0 && isBack(x)), ride = part(x => UNIT[x.u.t].cls === 'mounted'), atk = S === b.a, wall = atk && b.wall > 0; const w: Record<string, number> = { charge: .18 * (1 - far) - .04, flank: .3 * ride, volley: .28 * far, hold: wall ? -.2 : atk ? -.1 : .09 }; for (const k in w) { if (COUNTER[k] === T.tactic) w[k] += .14; if (COUNTER[T.tactic] === k) w[k] -= .14; } return Object.keys(w).sort((a, b) => w[b] - w[a])[0]; }
export function battleRound(g: Game, b: Battle) {
  b.hits.length = 0; b.round++; strike(g, b, b.a, b.d, true); strike(g, b, b.d, b.a, false); if (b.round > 60) { b.a.morale -= 4; }
  for (const [S, T] of [[b.a, b.d], [b.d, b.a]] as [Side, Side][]) { if (S.cool > 0) S.cool--; if (S.civ === g.s.player && !S.hand) { if (S.cool <= 0 && b.round % 5 === 3) { const k = bestTactic(b, S, T); if (k !== S.tactic) { S.tactic = k; S.cool = 6; b.factors = factors(g, b); } } if (!S.rally && S.morale < 25) { S.rally = true; S.morale += 16 + (cmdOf(g, S)?.lv || 0) * 2; } } if (S.civ !== g.s.player && S.cool <= 0 && b.round % 6 === 5 && COUNTER[T.tactic] === S.tactic && g.rng.chance(.45)) { S.tactic = Object.keys(COUNTER).find(k => COUNTER[k] === T.tactic)!; S.cool = 6; } if (S.civ !== g.s.player && !S.rally && S.morale < 25 && S.cmd) { S.rally = true; S.morale += 18; } }
  const unbreak = (s: Side) => alive(s).some(x => UNIT[x.u.t].abil.includes('unbreak')); const ad = !alive(b.a).length || (b.a.morale <= 0 && !(unbreak(b.a) && b.a.morale > -25)), dd = !alive(b.d).length || (b.d.morale <= 0 && !(unbreak(b.d) && b.d.morale > -25) && !(b.city && b.wall > 0));
  if (ad || dd) endBattle(g, b, dd && (!ad || b.d.morale < b.a.morale) ? 'a' : 'd');
}
/** Seconds per round. Firearms strike from the first round, so later battles take fewer rounds; slower ones leave time to give orders. */
const roundTime = (b: Battle) => [b.a, b.d].some(s => s.units.some(q => UNIT[q.u.t].age > 3)) ? 1.5 : 1;
export function battleStep(g: Game) {
  for (const b of g.s.battles) { if (b.over) continue; b.t += DT; if (b.quick) { let n = 0; while (!b.over && n++ < 200) battleRound(g, b); } else if (Math.floor(b.t / roundTime(b)) > b.round) battleRound(g, b); }
  if (g.s.battles.some(b => b.over && g.s.time > b.endT + 5)) g.s.battles = g.s.battles.filter(b => !(b.over && g.s.time > b.endT + 5));
}
export function retreat(g: Game, b: Battle, who: 'a' | 'd') { if (!b.over) { for (const x of alive(b[who])) x.u.hp *= .88; endBattle(g, b, who === 'a' ? 'd' : 'a'); } }
function endBattle(g: Game, b: Battle, w: 'a' | 'd') {
  b.over = true; b.endT = g.s.time; b.winner = b[w].civ; const W = b[w], L = b[w === 'a' ? 'd' : 'a'], lost = (s: Side) => s.units.filter(x => x.dead && !x.mil).length, city = b.city ? g.s.cities[b.city] : undefined, wc = g.civ(W.civ), lc = g.civ(L.civ);
  const lostW = lost(W), lostL = lost(L), before = (s: Side) => new Set(s.units.map(x => x.army).filter(Boolean)); const F = b.factors.length ? [...b.factors] : factors(g, b); if (W.morale > 0 && L.morale <= 0 && alive(L).length) F.push({ t: `${w === 'a' ? 'Defenders' : 'Attackers'} broke and ran`, good: w === 'a' });
  for (const S of [W, L]) { const xf = 1 + g.mod(S.civ, 'xpPct') + (cmdOf(g, S)?.skills.includes('mentor') ? .5 : 0); for (const x of S.units) if (!x.dead && !x.mil) { const old = g.rank(x.u); x.u.battles++; x.u.xp += (S === W ? 14 : 7) * xf * (1 + Math.min(2, x.dmg / 60)); const r = g.rank(x.u); if (r > old && S.civ === g.s.player && r >= 3) { g.news('unit', `${x.u.name || UNIT[x.u.t].name + ' of ' + x.u.from} is now ${['', '', '', 'Veteran', 'Elite', 'Legendary'][r]}.`, { hist: r > 3 }); } } }
  for (const id of new Set([...before(W), ...before(L)])) { const a = g.s.armies[id]; if (!a) continue; a.battle = 0; a.units = a.units.filter(u => u.hp > .02); if (!a.units.length) { const c = g.civ(a.civ).cmds.find(c => c.id === a.cmd); if (c) { c.army = 0; if (g.rng.chance(.3)) { g.civ(a.civ).cmds = g.civ(a.civ).cmds.filter(q => q !== c); if (a.civ === g.s.player) g.news('cmd', `${c.name} fell in battle.`, { big: true }); } } delete g.s.armies[id]; } }
  for (const id of before(L)) { const a = g.s.armies[id]; if (a) flee(g, a, true); }
  const cw = cmdOf(g, W); if (cw) { cw.wins++; cmdXp(g, wc, cw, 25 + lostL * 10); } const cl = cmdOf(g, L); if (cl) cmdXp(g, lc, cl, 8);
  bump(wc, 'wins'); bump(lc, 'losses'); giveXp(g, wc, 12 + lostL * 5); wc.weary += .5 + lostW * 1.2; lc.weary += 1.5 + lostL * 1.6; score(g, W.civ, L.civ, 5 + lostL * 2);
  let what = '';
  if (w === 'a') { const P = g.s.provs[b.prov]; if (city) { what = captureCity(g, city, W.civ); } else if (P.site === 'raiders') { discover(g, W.civ, b.prov); } }
  const pl = g.s.player; if (W.civ === pl || L.civ === pl) { const win = W.civ === pl, atk = b.a.civ === pl; const r = { id: b.id, t: g.s.time, prov: b.prov, title: city ? `${b.a.civ === W.civ ? 'Fall' : 'Defense'} of ${city.name}` : `Battle in the ${TERRAIN_INFO[g.geo.provs[b.prov].terrain].name}`, win, you: g.civ(pl).name, them: (win ? lc : wc).name, lostYou: win ? lostW : lostL, lostThem: win ? lostL : lostW, factors: F.map(f => ({ t: f.t, good: atk ? f.good : !f.good })), city: what }; g.s.reports.unshift(r); g.s.reports.length = Math.min(30, g.s.reports.length); g.signal({ k: win ? 'win' : 'loss', n: b.id, prov: b.prov }); g.news('war', `${win ? 'Victory' : 'Defeat'}: ${r.title}. ${what}`, { big: !minorFight(g, b), prov: b.prov, civ: W.civ }); }
  else if (city && w === 'a') g.news('war', city.name === lc.name ? `${wc.name} conquered the settlement of ${city.name}.` : `${wc.name} captured ${city.name} from ${lc.name}.`, { big: g.knows(pl, wc.id) || g.knows(pl, lc.id), prov: b.prov, civ: W.civ });
  g.dirty = true;
}
export function captureCity(g: Game, c: City, to: number) {
  const from = c.civ, F = g.civ(from), T = g.civ(to); if (T.kind === 'barb') { c.pop = Math.max(2, c.pop * .7); g.gain(from, { gold: -100 }); return `${c.name} was sacked.`; }
  if (from === g.s.player && gentle(g) && g.c(from).cities.length <= 1) { const gold = Math.round(F.res.gold * .4); F.res.gold -= gold; T.res.gold += gold; c.pop = Math.max(3, c.pop * .8); c.wall = .5; const taken = g.geo.provs[c.prov].nb.filter(n => g.s.provs[n].o === from && !g.cityAt(n)).slice(0, 2); for (const n of taken) g.setOwner(n, to); for (const w of g.wars(from)) if (g.civ(w).kind !== 'barb') makePeace(g, from, w); g.news('war', `${c.name} yielded to ${T.name}. You keep your last city, but lose ${gold} gold${taken.length ? ` and ${taken.length} province${taken.length > 1 ? 's' : ''}` : ''}. The truce is your chance to rebuild.`, { big: true, prov: c.prov, civ: to }); return `${c.name} was spared for ${gold} gold.`; }
  const taken = Math.round(Math.min(F.res.gold * .35, (60 + c.pop * 6) * grow(F.age))), loot = taken + c.b.length * 10 * wealth(F.age); F.res.gold -= taken; T.res.gold += loot; c.civ = to; c.pop = Math.max(2, c.pop * .75); c.loyal = c.orig === to ? 70 : 35; delete c.home; c.wall = .25; if (c.orig === to) delete c.taken; else c.taken = g.s.time; c.q = []; c.tq = []; c.auto = to !== g.s.player; if (c.b.length > 3 && g.rng.chance(.7)) { const k = c.b.filter(b => !BLDW.has(b.id)); if (k.length) c.b.splice(c.b.indexOf(g.rng.pick(k)), 1); }
  g.cityIdx.set(c.prov, c); g.setOwner(c.prov, to); for (const n of g.geo.provs[c.prov].nb) if (g.s.provs[n].o === from && !g.cityAt(n)) g.setOwner(n, to); bump(T, 'captures'); score(g, to, from, 22); F.weary += 10; F.stability = Math.max(5, F.stability - 6); T.weary += 5; giveXp(g, T, 40); g.signal({ k: 'capture', prov: c.prov, civ: to, city: c.id });
  const left = Object.values(g.s.cities).filter(x => x.civ === from); if (F.capital === c.prov) { const n = left.sort((a, b) => b.pop - a.pop)[0]; if (n) F.capital = n.prov; F.stability = Math.max(5, F.stability - 8); } if (!left.length) killCiv(g, from, to); return `${loot} gold seized.`;
}
const BLDW = { has: (id: string) => !!BLD[id]?.wonder };
export function killCiv(g: Game, i: number, by: number) {
  const c = g.civ(i); if (!c.alive) return; if (i === g.s.player) { const nc = g.s.civs.filter(x => x.alive && x.id !== i).length; g.signal({ k: 'defeat', n: nc }); g.news('fall', `${c.name} has fallen. Its people remember, and so does the map.`, { big: true, civ: i }); }
  c.alive = false; for (const a of Object.values(g.s.armies)) if (a.civ === i) delete g.s.armies[a.id]; g.s.provs.forEach((p, k) => { if (p.o === i) g.setOwner(k, by >= 0 && g.rng.chance(.6) ? by : -1); }); for (const k in g.s.pairs) { const [a, b] = k.split('_').map(Number); if (a === i || b === i) { g.s.pairs[k].war = false; g.s.pairs[k].tr = {}; } }
  if (i !== g.s.player) g.news('fall', `${c.name} is no more${by >= 0 ? `, swallowed by ${g.civ(by).name}` : ''}.`, { big: c.kind === 'major' && g.knows(g.s.player, i), civ: i }); g.dirty = true;
}
export function cmdXp(g: Game, c: Civ, m: Commander, n: number) { m.xp += n; const need = 40 + m.lv * 45; if (m.xp >= need && m.lv < 7) { m.xp -= need; const old = CMD_TITLES[m.lv]; m.lv++; m.medals += m.lv % 2; const pool = SKILLS.filter(s => !m.skills.includes(s.id)); if (c.id !== g.s.player) m.skills.push(g.rng.pick(pool).id); else { m.loyal = Math.min(100, m.loyal + 5); if (CMD_TITLES[m.lv] !== old) m.bio.push(`Year ${g.year()}: named ${CMD_TITLES[m.lv]}.`); g.news('cmd', `${m.name} reached level ${m.lv}. Choose a new skill in Military.`, { hist: false }); } } }
export function makeCommander(g: Game, c: Civ): Commander { const m = { id: g.id(), name: g.rng.pick(FIRST) + ' ' + g.rng.pick(LAST), trait: g.rng.pick(Object.keys(CMD_TRAITS)), lv: 1, xp: 0, skills: [g.rng.pick(SKILLS).id], loyal: 70 + g.rng.int(25), seed: g.rng.int(1e9), army: 0, wins: 0, medals: 0, bio: [`Year ${g.year()}: entered the service of ${c.name}.`] }; c.cmds.push(m); bump(c, 'commanders'); return m; }
export const cmdCost = (g: Game, c: Civ) => ({ gold: Math.round((60 + c.cmds.length * 60) * (1 + Math.min(3, c.age) * .8) * grow(c.age)) }); export const cmdCap = (c: Civ) => Math.min(8, 2 + c.age);
export const skillsOwed = (m: Commander) => m.lv - m.skills.length;
export { RANK_XP };

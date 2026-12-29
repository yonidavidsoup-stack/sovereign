import type { Mods, ResId, Cost } from '../data/types';
import { TECH } from '../data/techs'; import { UNIT } from '../data/units'; import { BLD } from '../data/buildings'; import { CULTURE, PERSONAS } from '../data/civs';
import { PERK, GOV, SKILL, RANKS_XP } from './tables'; import { GOOD } from '../data/goods'; import { CARD, setMods } from '../data/cards'; import { NATURAL, RESOURCES } from '../data/events';
import { generateWorld, type Geo } from './worldgen'; import { StateRng } from './rng';

export const MONTH = 4, YEAR = 48, DT = .25, GRID = 11, MID = 5;
/** On Easy and Normal, rivals give warning before attacking the player and never end the campaign by force. */
export const gentle = (g: { s: { settings: Settings } }) => ['easy', 'normal'].includes(g.s.settings.difficulty);
export interface Settings { seed: number; size: string; civs: number; geography: string; length: string; difficulty: string; aggression: number; abundance: number; research: number; production: number; movement: number; startAge: number; events: boolean; culture: string; name: string; leader: string; color: string; mode: string; tutorial: boolean; victories: Record<string, boolean>; startRes: number }
export interface Unit { id: number; t: string; hp: number; xp: number; name: string; kills: number; battles: number; born: number; from: string }
export interface Army { id: number; civ: number; name: string; units: Unit[]; prov: number; path: number[]; prog: number; cmd: number; auto: boolean; battle: number; hold: number; air?: number; /** Control group 1-6. */ grp?: number; /** Standing order used while `auto` is on. */ mode?: 'guard' | 'hunt' | 'raid'; /** Seconds to wait before marching, so that a group arrives together. */ delay?: number; /** Army to merge into on arrival. */ join?: number }
export interface Commander { id: number; name: string; trait: string; lv: number; xp: number; skills: string[]; loyal: number; seed: number; army: number; wins: number; medals: number; bio: string[] }
export interface PlacedB { id: string; x: number; y: number; lv: number }
export interface QItem { b: string; x: number; y: number; p: number; t: number; up: boolean }
export interface City { id: number; name: string; civ: number; orig: number; prov: number; pop: number; b: PlacedB[]; q: QItem[]; tq: { u: string; p: number; t: number }[]; focus: string; auto: boolean; loyal: number; wall: number; founded: number; /** When it was last conquered. */ taken?: number; /** The conqueror it has accepted for good. */ home?: number; /** When it last ran out of things to build. */ idle?: number }
export interface Civ {
  id: number; kind: 'major' | 'minor' | 'barb'; name: string; adj: string; culture: string; leader: string; title: string; seed: number; color: string; color2: string; emblem: number; personality: string; ambition: string; alive: boolean;
  res: Record<ResId, number>; techs: Record<string, 1>; research: { id: string; p: number }[]; rq: string[]; fav: string[]; age: number; ageP: number; xp: number; level: number; perkPts: number; perks: string[]; /** Treasures bought at the market. */ goods?: string[]; /** Spirit, spent on powers. */ zeal?: number; deck?: string[]; /** The three cards on the table, and how many picks are open. */ draft?: string[]; draws?: number; trophies?: { name: string; t: number; where: string }[]; gov: string; govT: number; tax: number; stability: number; weary: number;
  capital: number; explored: number[]; met: number[]; temp: { k: string; v: number; until: number; n: string }[]; perm: Mods; done: string[]; ach: string[]; st: Record<string, number>; cmds: Commander[]; eq: Record<string, number>; loans: { left: number; per: number }[]; next: Record<string, number>; pact: Record<number, number>; lastWar: number; autoR: boolean; /** How this leader takes the way the player talks. */ bond?: import('./persona').Bond; /** What the scholars should aim for: a branch, or 'age' for the next age. */ aim?: string; /** What runs by itself for the player. */ /** Talks over a big deal. */ haggle?: import('./bargain').Haggle; help?: { city?: boolean; trade?: boolean; scout?: boolean; heal?: boolean }; /** A bet offered by, or running with, another leader. */ wager?: import('./wager').Wager; /** A favor promised to an ally: these armies are lent until it is done. */ req?: { k: 'defend' | 'attack'; p: number; by: number; until: number; a: number[] }; /** What this leader calls the player. */ alias?: string; /** A building the nation is saving for. */ goal?: { city: number; b: string; x: number; y: number; up: boolean; cost: Cost; paid: Cost }; /** Province where new soldiers gather. */ rally?: number
}
export interface CouncilMsg { id: number; from: number; t: number; txt: string; read: boolean; prov?: number; deal?: Deal; state?: Msg['state'] }
export interface Council { name: string; log: CouncilMsg[]; next: number; seen: Record<string, number> }
export interface Mem { t: number; k: string; v: number; txt: string }
export interface Pair { war: boolean; since: number; score: number; tr: Record<string, number>; truce: number }
export interface Item { k: 'gold' | 'res' | 'gpm' | 'tech' | 'trade' | 'nap' | 'open' | 'ally' | 'research' | 'peace' | 'prov' | 'war' | 'map' | 'join'; n?: number; r?: ResId; id?: string; to?: number }
export interface Deal { from: number; to: number; give: Item[]; get: Item[] }
export interface Msg { id: number; from: number; t: number; me: boolean; txt: string; deal?: Deal; state?: 'open' | 'accepted' | 'declined' | 'expired'; read: boolean; /** Small talk: the language model may find other words for it. */ free?: 1 }
export interface BUnit { u: Unit; army: number; mil?: boolean; out?: boolean; dead?: boolean; dmg: number; tgt?: number }
export interface Side { civ: number; units: BUnit[]; tactic: string; morale: number; morale0: number; hp0: number; cmd: number; rally: boolean; cool: number; dealt: number; /** The player gives the orders in this battle. */ hand?: boolean }
export interface Battle { id: number; prov: number; city: number; a: Side; d: Side; t: number; round: number; wall: number; wall0: number; over: boolean; winner: number; hits: [number, number, number, number][]; quick: boolean; endT: number; factors: { t: string; good: boolean }[] }
export interface Report { id: number; t: number; prov: number; title: string; win: boolean; you: string; them: string; lostYou: number; lostThem: number; factors: { t: string; good: boolean }[]; city: string }
export interface News { id: number; t: number; k: string; txt: string; big: boolean; prov: number; civ: number }
export interface GState {
  v: number; settings: Settings; time: number; rng: number; nid: number; player: number; provs: { o: number; dev: number; site: string | null; fall?: number; /** Pillaged until this time. */ raid?: number; occ?: { by: number; from: number; t: number }; job: null | { k: 'claim' | 'dev' | 'city'; civ: number; p: number; t: number } }[];
  civs: Civ[]; cities: Record<number, City>; armies: Record<number, Army>; battles: Battle[]; ops: Record<string, Mem[]>; pairs: Record<string, Pair>; inbox: Msg[]; pay: { from: number; to: number; n: number; until: number }[];
  news: News[]; hist: { t: number; k: string; civ: number; txt: string }[]; own: number[]; reports: Report[]; wonders: Record<string, number>; event: null | { id: string; ctx: Record<string, string>; ids: Record<string, number> }; seenEv: string[]; nextEvent: number; samples: { t: number; v: number[][] }[]; victory: null | { civ: number; k: string }; victoryOff: boolean; /** Victories that somebody has had already. The world goes on. */ past?: string[]; market: Record<string, number>; crisis: number; council?: Council; /** Cargo adrift at sea: where, how much gold, and until when. */ wreck?: { p: number; n: number; t: number }; /** The adventure on the map. */ quest?: import('./fun').Quest
}
/** Presentation signals. The simulation never waits for them. */
export interface Signal { k: string; civ?: number; prov?: number; city?: number; txt?: string; id?: string; n?: number }

export interface CivCache { mods: Mods; inc: Record<string, number>; why: Record<string, { l: string; v: number }[]>; provs: number[]; cities: City[]; armies: Army[]; power: number; vis: Uint8Array; score: number; happy: number; pop: number; routes: number; units: number }
export interface CityCache { y: Record<string, number>; happy: number; why: { l: string; v: number }[]; housing: number; def: number; jobs: number; eff: number; growth: number }

export class Game {
  geo: Geo; rng: StateRng; cc: Record<number, CivCache> = {}; ct: Record<number, CityCache> = {}; sig: Signal[] = []; dirty = true; /** Forces a full recount on the next step. Set after player orders, and when saving so that a loaded game continues exactly like the original. */ stale = true; speedPace: number;
  constructor(public s: GState) {
    this.geo = generateWorld(s.settings); this.rng = new StateRng(s);
    this.speedPace = ({ blitz: .5, standard: 1, epic: 3, marathon: 7, endless: 1.5 } as Record<string, number>)[s.settings.length] ?? 1;
  }
  get player() { return this.s.civs[this.s.player]; }
  id() { return ++this.s.nid; }
  signal(x: Signal) { if (this.sig.length < 400) this.sig.push(x); }
  civ(i: number) { return this.s.civs[i]; }
  c(i: number): CivCache { return this.cc[i]; }
  mod(i: number, k: string) { return this.cc[i]?.mods[k] || 0; }
  pair(a: number, b: number): Pair { const k = a < b ? a + '_' + b : b + '_' + a; return this.s.pairs[k] ||= { war: false, since: 0, score: 0, tr: {}, truce: 0 }; }
  hostile(a: number, b: number) { if (a === b || a < 0 || b < 0) return false; if (this.s.civs[a].kind === 'barb' || this.s.civs[b].kind === 'barb') return true; return this.pair(a, b).war; }
  allied(a: number, b: number) { return a === b || (a >= 0 && b >= 0 && !!this.pair(a, b).tr.ally); }
  wars(i: number) { return this.s.civs.filter(c => c.alive && c.kind !== 'barb' && c.id !== i && this.pair(i, c.id).war).map(c => c.id); }
  cityAt(prov: number): City | undefined { return this.cityIdx.get(prov); }
  cityIdx = new Map<number, City>();
  year(t = this.s.time) { return Math.floor(t / YEAR) + 1; }
  can(i: number, cost: Cost) { const r = this.s.civs[i].res; for (const k in cost) if (r[k as ResId] < (cost as any)[k]) return false; return true; }
  spend(i: number, cost: Cost) { const r = this.s.civs[i].res; for (const k in cost) r[k as ResId] -= (cost as any)[k]; }
  gain(i: number, cost: Cost) { const r = this.s.civs[i].res; for (const k in cost) if (k in r) r[k as ResId] = Math.max(0, r[k as ResId] + (cost as any)[k]); }
  news(k: string, txt: string, o: { big?: boolean; prov?: number; civ?: number; hist?: boolean } = {}) {
    this.s.news.push({ id: this.id(), t: this.s.time, k, txt, big: !!o.big, prov: o.prov ?? -1, civ: o.civ ?? -1 }); if (this.s.news.length > 140) this.s.news.splice(0, 40);
    if (o.hist !== false) { this.s.hist.push({ t: this.s.time, k, civ: o.civ ?? -1, txt }); if (this.s.hist.length > 1500) this.s.hist.splice(100, 200); }
    if (o.big) this.signal({ k: 'big', txt, prov: o.prov, civ: o.civ, id: k });
  }
  setOwner(p: number, civ: number) { this.s.provs[p].o = civ; this.s.own.push(Math.round(this.s.time), p, civ); this.dirty = true; this.signal({ k: 'owner', prov: p, civ }); }
  addMem(from: number, to: number, k: string, v: number, txt: string) { const key = from + '>' + to, l = this.s.ops[key] ||= []; l.push({ t: this.s.time, k, v, txt }); if (l.length > 24) l.shift(); }
  knows(a: number, b: number) { return this.s.civs[a].met.includes(b); }
  /** Exploration-aware display name. */
  nameFor(viewer: number, b: number) { return b === viewer || this.knows(viewer, b) || this.s.civs[b].kind === 'barb' ? this.s.civs[b].name : 'an unknown nation'; }

  computeMods(c: Civ): Mods {
    const m: Mods = {}; const add = (x?: Mods, f = 1) => { if (x) for (const k in x) m[k] = (m[k] || 0) + x[k] * f; };
    add(CULTURE[c.culture]?.mods); add(c.perm); for (const t in c.techs) add(TECH[t].mods); for (const p of c.perks) add(PERK[p].mods); for (const x of c.goods || []) add(GOOD[x]?.mods); if (c.deck) { for (const x of c.deck) add(CARD[x]?.mods); for (const x of setMods(c.deck)) add(x); }
    if (c.govT <= 0) add(GOV[c.gov].mods); for (const t of c.temp) m[t.k] = (m[t.k] || 0) + t.v;
    for (const city of this.cc[c.id]?.cities || []) for (const b of city.b) if (BLD[b.id].wonder) add(BLD[b.id].mods);
    (this.cc[c.id]?.provs || []).forEach(i => { if (this.s.provs[i].o === c.id) { const g = this.geo.provs[i]; if (g.nat) add(NATURAL[g.nat].mods); if (g.res && RESOURCES[g.res].mods) add(RESOURCES[g.res].mods); } });
    if (c.kind === 'major' && c.id !== this.s.player) { const d = this.s.settings.difficulty, v = ({ easy: -.22, normal: 0, hard: .2, brutal: .45 } as any)[d] ?? 0; for (const k of ['goldPct', 'foodPct', 'woodPct', 'stonePct', 'orePct', 'researchPct']) m[k] = (m[k] || 0) + v; }
    if (c.id === this.s.player && this.s.settings.difficulty === 'easy') { m.goldPct = (m.goldPct || 0) + .15; m.researchPct = (m.researchPct || 0) + .1; m.def = (m.def || 0) + .1; }
    return m;
  }
  unitStats(civ: number, u: Unit, cmd?: Commander) {
    const d = UNIT[u.t], m = this.cc[civ]?.mods || {}, rank = this.rank(u), eq = this.s.civs[civ]?.eq[d.cls] || 0, cs: Mods = {};
    if (cmd) for (const s of cmd.skills) for (const k in SKILL[s].mods) cs[k] = (cs[k] || 0) + SKILL[s].mods[k];
    const pick = (k: string) => (m[k] || 0) + (cs[k] || 0);
    const clsK = d.cls === 'spear' ? 'melee' : d.cls;
    return { atk: d.atk * (1 + pick('atk') + pick('atk_' + clsK) + rank * .07 + eq * .1), def: d.def * (1 + pick('def') + rank * .06 + eq * .1), hp: d.hp * (1 + pick('hp')), morale: d.morale + rank * 4 + (cs.morale || 0), rank };
  }
  rank(u: Unit) { let r = 0; for (let i = 0; i < RANKS_XP.length; i++) if (u.xp >= RANKS_XP[i]) r = i; return r; }
  armyPower(a: Army) { const cmd = this.s.civs[a.civ].cmds.find(c => c.id === a.cmd); let p = 0; for (const u of a.units) { if (UNIT[u.t].cls === 'recon') continue; const s = this.unitStats(a.civ, u, cmd); p += (s.atk + s.def) * .5 * Math.sqrt(s.hp / 60) * (.3 + .7 * u.hp); } return p * (1 + (cmd ? cmd.lv * .04 : 0)); }
  armyCap(civ: number) { return 6 + (this.s.civs[civ].age > 5 ? 5 : this.s.civs[civ].age) * 2 + this.mod(civ, 'armyCap'); }
  persona(i: number) { return PERSONAS[this.s.civs[i].personality]; }
}

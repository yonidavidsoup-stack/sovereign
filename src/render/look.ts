import type { Civ } from '../sim/core'; import { AGES } from '../data/ages'; import { learned } from '../sim/shop';
/** How far a nation's streets have moved from the last age into this one: a quarter on the first day, everything once the age is well studied. */
export const progress = (c: Civ) => c.age === 0 ? 1 : .25 + .75 * Math.min(1, learned(c, c.age) / ((AGES[c.age].need || 9) * 1.1));
/** A fixed number from 0 to 1 for one house, lamp, car or person, so each changes at its own moment and never back. */
export const chance = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** The age that one thing looks like. */
export const lookAge = (age: number, p: number, h: number) => p >= h ? age : Math.max(0, age - 1);
/** Which of four stages a city on the world map is in. */
export const stage = (c: Civ) => Math.max(1, Math.min(4, Math.floor(progress(c) * 4 + .001)));
const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/** A color on its way from the last age to this one. */
export function blend(l: string[], age: number, p: number): string { const f = Math.max(0, Math.min(1, (p - .25) / .75)), A = rgb(l[Math.max(0, age - 1)]), B = rgb(l[age]); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * f).toString(16).padStart(2, '0')).join(''); }
/** Fighter and bomber that a nation of this age shows over its cities and targets. */
export const fighter = (a: number) => ['biplane', 'fighter', 'jetfighter', 'stealthfighter', 'hunterdrone', 'scramjet', 'starfighter', 'voidinterceptor', 'cometfighter'][Math.max(0, a - 7)];
export const bomber = (a: number) => ['biplane', 'bomber', 'stratbomber', 'stealthbomber', 'stealthbomber', 'skyfortress', 'dropship', 'starcorvette', 'starcruiser'][Math.max(0, a - 7)];
export const ROAD = ['#a07c50', '#b09262', '#c4b79c', '#a8a294', '#b8ac94', '#a8a294', '#8a857a', '#66666a', '#5c5d60', '#58595c', '#525458', '#d5dedb', '#dcc392', '#8fa0cc', '#cf9478', '#c3b2e6'];
export const DIRT = ['#a88658', '#bfa070', '#cdbf9e', '#a59c88', '#b9ab90', '#a59f92', '#8d887e', '#6e6d6b', '#5f6062', '#58595c', '#4e5155', '#dde5e2', '#d9c49c', '#8a96b8', '#bd8a70', '#b7a8da'];
export const EDGE = ['#97764a', '#ab8c5c', '#b8a987', '#8f8674', '#a5967c', '#c4bcaa', '#b0a998', '#b6b1a4', '#b4b1a8', '#b2b1ab', '#c0c4c4', '#7fd8bc', '#f0c060', '#86acf4', '#ffa070', '#dcb4fa'];
export const PAVE = [...DIRT.slice(0, 5), '#b0a890', '#a39d8e', '#a8a294', '#a6a398', '#9fa08f', '#aab0a6', '#c4d0cb', '#d2c1a0', '#a3aec8', '#c8a088', '#cdc1e4'];
/** Sky by age: clear at first, hazy in the age of coal, then clean again, and in the end not quite our own. */
export const SKY = ['#4f8ac4', '#4f8ac4', '#4f8ac4', '#4f8ac4', '#4f8ac4', '#5a8cc0', '#6d90ac', '#7190a6', '#7792a4', '#5f90bc', '#4f8fd0', '#459cc6', '#5f8ec4', '#3f62b8', '#8a6c9e', '#5a4aa8'];
export const HAZE = ['#cfe0e8', '#cfe0e8', '#cfe0e8', '#cfe0e8', '#cfe0e8', '#d2dde0', '#d8d4c6', '#d0ccc0', '#cbc8bc', '#d0dbe0', '#d4e6f0', '#d4f0ea', '#f4e0bc', '#c8d4f4', '#f2c8aa', '#e2ccf4'];

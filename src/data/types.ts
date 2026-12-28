export type ResId = 'gold' | 'food' | 'wood' | 'stone' | 'ore';
export type Cost = Partial<Record<ResId, number>>;
export type Mods = Record<string, number>;
export type Branch = 'military' | 'economy' | 'science' | 'civics' | 'diplomacy' | 'government';
export interface TechDef { id: string; name: string; branch: Branch; age: number; cost: number; pre: string[]; mods?: Mods; text: string; art: string }
export type UnitCls = 'melee' | 'spear' | 'ranged' | 'mounted' | 'siege' | 'support' | 'recon' | 'naval' | 'air';
export interface UnitLook { arm?: string; shield?: number; armor?: number; helm?: number; mount?: string; engine?: string; ship?: string; cloak?: boolean; veh?: string; green?: boolean; pack?: boolean; drone?: boolean }
export interface UnitDef {
  id: string; name: string; cls: UnitCls; age: number; tech?: string; bld?: string; atk: number; def: number; hp: number; speed: number; range: number; morale: number;
  cost: Cost; upkeep: { gold: number; food: number }; time: number; up?: string; abil: string[]; text: string; look: UnitLook; elite?: boolean; needs?: string
}
export interface BuildingDef {
  id: string; name: string; cat: string; age: number; tech?: string; cost: Cost; time: number; jobs: number; max: number; yields?: Partial<Record<ResId | 'research' | 'culture', number>>;
  mods?: Mods; housing?: number; happy?: number; defense?: number; likes?: string[]; text: string; needs?: 'coast' | 'hills'; wonder?: boolean
}
export interface FxChoice { label: string; text: string; fx: Record<string, number | string>; cost?: Cost; needsPersonality?: string }
export interface EventDef { id: string; title: string; text: string; art: string; weight: number; minTime?: number; once?: boolean; minAge?: number; maxAge?: number; cond?: string; choices: FxChoice[] }

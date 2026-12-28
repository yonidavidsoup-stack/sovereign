import type { Civ, Game } from './core'; import { isScout } from './war';
/** Parts of the realm that can run by themselves. The work is done in `delegated` (ai.ts). */
export type HelpId = 'city' | 'research' | 'trade' | 'scout';
export const HELP: Record<HelpId, { name: string; text: string }> = {
  city: { name: 'Cities build by themselves', text: 'Governors choose buildings and soldiers in every city, new ones too. You can still build anything yourself.' },
  research: { name: 'Scholars choose', text: 'They always study something useful. Tell them what you want most on the Research screen.' },
  trade: { name: 'Envoys trade for you', text: 'They sign trade and research agreements that cost nothing, and buy technologies when these cost less than a fifth of your gold.' },
  scout: { name: 'Scouts explore', text: 'Scouts look for treasure, land and other nations by themselves.' },
};
export const helping = (_: Game, c: Civ, k: HelpId) => k === 'research' ? c.autoR : !!c.help?.[k];
export function setHelp(g: Game, c: Civ, k: HelpId, on: boolean): string {
  if (!HELP[k]) return 'Unknown helper.'; if (k === 'research') { c.autoR = on; if (!on) delete c.aim; return ''; } c.help = { ...c.help, [k]: on };
  if (k === 'city') for (const x of g.c(c.id).cities) x.auto = on; if (k === 'scout') for (const a of g.c(c.id).armies) if (isScout(a) && !a.battle) { a.auto = on; } return '';
}

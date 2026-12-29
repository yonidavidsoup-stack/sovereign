import type { Mods } from './types';
/** Cards are picked one out of three and last for the whole campaign. Several of one suit give a bonus on top. */
export type Suit = 'crown' | 'sword' | 'coin' | 'star' | 'leaf';
export interface CardDef { id: string; name: string; suit: Suit; /** 0 common, 1 rare, 2 legendary. */ rare: 0 | 1 | 2; mods: Mods; text: string }
export const RARE = ['Common', 'Rare', 'Legendary'];
export const SUITS: Record<Suit, { name: string; icon: string; three: Mods; five: Mods }> = {
  crown: { name: 'Crown', icon: 'stability', three: { stability: 8, happy: 1 }, five: { culturePct: .3, diplo: 12, happy: 2 } },
  sword: { name: 'Sword', icon: 'power', three: { atk: .06, def: .06 }, five: { atk: .1, hp: .1, armyCap: 2 } },
  coin: { name: 'Coin', icon: 'gold', three: { goldPct: .08, tradeSlots: 1 }, five: { goldPct: .15, upkeepPct: -.15 } },
  star: { name: 'Star', icon: 'research', three: { researchPct: .08, vision: 1 }, five: { researchPct: .1, researchSlots: 1 } },
  leaf: { name: 'Leaf', icon: 'food', three: { foodPct: .1, growth: .15 }, five: { buildSlots: 1, buildPct: .15 } },
};
const k = (suit: Suit, rows: [string, 0 | 1 | 2, Mods, string][]): CardDef[] => rows.map(([name, rare, mods, text], i) => ({ id: suit + i, name, suit, rare, mods, text }));
export const CARDS: CardDef[] = [
  ...k('crown', [['A Good Song', 0, { happy: 1 }, 'Everybody hums it. Nobody admits who wrote it.'], ['Open Court', 0, { stability: 6 }, 'Anyone may complain, one at a time.'], ['Family Dinner', 0, { diplo: 6 }, 'Foreign leaders keep asking for the recipe.'], ['Royal Wedding', 1, { diplo: 10, happy: 1 }, 'The cake needed its own carriage.'], ['Old Stories', 1, { culturePct: .3, stability: 4 }, 'They get better every time.'], ['Beloved Ruler', 2, { happy: 3, stability: 12, diplo: 8 }, 'People name their children after you. All of them.']]),
  ...k('sword', [['Sharp Stones', 0, { atk: .04 }, 'Simple, and it works.'], ['Thick Hides', 0, { def: .05 }, 'Smelly, and it works.'], ['Fast Boots', 0, { movePct: .12 }, 'Nobody asks where the boots came from.'], ['Night Training', 1, { trainPct: .25, xpPct: .3 }, 'The neighbors have moved away.'], ['Field Kitchen', 1, { healPct: .5, upkeepPct: -.1 }, 'Armies march on soup.'], ['The Unbeaten', 2, { atk: .12, hp: .1, armyCap: 1 }, 'Their banner has never touched the ground.']]),
  ...k('coin', [['Lucky Coin', 0, { goldPct: .06 }, 'It always lands on its edge.'], ['Cheap Rope', 0, { claimPct: -.15 }, 'Marking out new land costs less.'], ['Honest Miller', 0, { upkeepPct: -.1 }, 'The army bread is all bread now.'], ['Night Market', 1, { goldPct: .08, tradePct: .2 }, 'Open until the last lantern goes out.'], ['Silver Tongue', 1, { giftPct: .5, tradePct: .25 }, 'Could sell sand in a desert.'], ['The Golden Goose', 2, { goldPct: .2, tradeSlots: 1 }, 'Please do not look inside the goose.']]),
  ...k('star', [['Curious Child', 0, { researchPct: .05 }, 'Asks why, eleven times in a row.'], ['Better Maps', 0, { vision: 1 }, 'The dragons have been moved to the edge.'], ['Treasure Nose', 0, { discoveryPct: .4 }, 'Finds things that were not lost.'], ['Night Owls', 1, { researchPct: .1 }, 'The library ran out of candles again.'], ['Tinkerers', 1, { buildPct: .15, orePct: .15 }, 'It was not broken, but now it is better.'], ['The Great Mind', 2, { researchPct: .18, researchSlots: 1 }, 'Forgets lunch, remembers everything else.']]),
  ...k('leaf', [['Early Birds', 0, { buildPct: .08 }, 'Half the wall was up before breakfast.'], ['Fat Hens', 0, { foodPct: .08 }, 'They run the farm, really.'], ['Straight Trees', 0, { woodPct: .1, stonePct: .1 }, 'Easy to cut, easy to stack.'], ['Big Families', 1, { growth: .25, housing: 2 }, 'There is always room for one more.'], ['Deep Wells', 1, { foodPct: .12, happy: 1 }, 'Cold water, long gossip.'], ['Land of Plenty', 2, { foodPct: .2, growth: .3, buildSlots: 1 }, 'Even the scarecrow has put on weight.']]),
];
export const CARD: Record<string, CardDef> = Object.fromEntries(CARDS.map(c => [c.id, c]));
/** Bonuses for owning three and five cards of one suit. */
export function setMods(deck: string[]): Mods[] { const out: Mods[] = []; for (const s in SUITS) { const n = deck.filter(id => CARD[id]?.suit === s).length; if (n >= 3) out.push(SUITS[s as Suit].three); if (n >= 5) out.push(SUITS[s as Suit].five); } return out; }

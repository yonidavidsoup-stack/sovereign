import type { EventDef } from './types';
/** fx keys are interpreted by sim/events.ts applyFx(). `{city}`, `{rival}`, `{commander}`, `{leader}` are filled from world state. */
export const EVENTS: EventDef[] = [
  { id: 'pamphlets', title: 'Everybody Has Read It', art: 'b:printing:4:1', weight: 6, minAge: 4, maxAge: 5, text: 'An anonymous pamphlet about you is all over {city}. It is rude, well argued and beautifully printed.', choices: [
    { label: 'Print a reply', text: 'Costs gold, +7 stability', fx: { goldS: -.5, stability: 7 } }, { label: 'Hire the author', text: 'Gain research, costs gold', fx: { goldS: -.8, researchS: 2 } }, { label: 'Close the presses', text: '+4 stability, -8% research for a while', fx: { stability: 4, t_researchPct: -.08 } }] },
  { id: 'masterpiece', title: 'The Ceiling Is Finished', art: 'w:granddome:4:1', weight: 5, minAge: 4, maxAge: 5, text: 'After four years on a scaffold in {city}, the painter has come down, asked for wine and presented a bill.', choices: [
    { label: 'Pay in full', text: 'Costs gold, +6 happiness for a while', fx: { goldS: -1, t_happy: 6 } }, { label: 'Offer them a school', text: '+10% culture for a while', fx: { t_culturePct: .1 } }] },
  { id: 'treasurefleet', title: 'Sails, Riding Low', art: 'u:frigate', weight: 6, minAge: 5, maxAge: 6, text: 'A merchant convoy limps home to {city} two years late, half the crew, twice the cargo.', choices: [
    { label: 'Tax the cargo', text: 'Gain gold', fx: { goldS: 2 } }, { label: 'Buy the ship\'s charts', text: 'Gain research', fx: { researchS: 2 } }, { label: 'Let the crew keep it', text: '+5 happiness for a while', fx: { t_happy: 5 } }] },
  { id: 'strike6', title: 'The Whistle Blew and Nobody Came', art: 'b:factory:6:1', weight: 7, minAge: 6, maxAge: 9, text: 'The factories of {city} stand silent. The strikers have a list of demands, a brass band and a great many friends.', choices: [
    { label: 'Shorter hours', text: '-6% gold for a while, +8 stability', fx: { t_goldPct: -.06, stability: 8 } }, { label: 'Raise their wages', text: 'Costs gold, +5 happiness for a while', fx: { goldS: -1.2, t_happy: 5 } }, { label: 'Wait them out', text: 'Risky: could go either way', fx: { gamble_stability: 14 } }] },
  { id: 'inventor', title: 'It Moves by Itself', art: 'p:car', weight: 6, minAge: 6, maxAge: 7, text: 'Someone in {city} has fitted an engine to a carriage. It has frightened eleven horses and one bishop.', choices: [
    { label: 'Fund a workshop', text: 'Costs gold, big research gain', fx: { goldS: -.8, researchS: 2.5 } }, { label: 'Buy one', text: '+4 happiness for a while', fx: { t_happy: 4 } }] },
  { id: 'letters', title: 'Letters Home', art: 'u:trenchinf', weight: 6, minAge: 7, maxAge: 8, text: 'The censors in {city} have opened ten thousand letters from soldiers. They would like you to read a few.', choices: [
    { label: 'Send winter coats and leave', text: 'Costs gold, all units gain experience, +4 stability', fx: { goldS: -1, armyXp: 20, stability: 4 } }, { label: 'Publish them', text: '-3 happiness for a while, +8 stability', fx: { t_happy: -3, stability: 8 } }, { label: 'Print posters instead', text: '+12% attack for a while', fx: { t_atk: .12 } }] },
  { id: 'rations', title: 'One Egg a Week', art: 'p:wheat', weight: 5, minAge: 7, maxAge: 8, text: 'Shops in {city} are running short, and someone has written a surprisingly good cookbook about turnips.', choices: [
    { label: 'Ration fairly', text: 'Gain food, -2 happiness for a while', fx: { foodS: 2, t_happy: -2 } }, { label: 'Dig up the parks', text: 'Gain food, costs wood', fx: { foodS: 1.4, woodS: -.6 } }] },
  { id: 'codebreak', title: 'The Machine That Reads Minds', art: 'p:chip', weight: 5, minAge: 8, maxAge: 9, text: 'Mathematicians in a cold hut outside {city} claim they can read enemy messages before the enemy does.', choices: [
    { label: 'Give them everything', text: 'Costs gold, big research gain', fx: { goldS: -1.2, researchS: 3 } }, { label: 'Send it to the generals', text: '+15% attack for a while', fx: { t_atk: .15 } }] },
  { id: 'hotline', title: 'The Red Telephone', art: 'p:handshake', weight: 6, minAge: 9, maxAge: 9, cond: 'met', text: 'At three in the morning the telephone rings. It is {rival}. There has been a radar error, a flock of geese, and a very tense hour.', choices: [
    { label: 'Laugh about it', text: '{rival} likes you more', fx: { rel: 18 } }, { label: 'Agree on a permanent line', text: 'Costs gold, everyone you know likes you more', fx: { goldS: -.6, relAll: 7 } }, { label: 'Raise the alert level', text: '+15% defense for a while, {rival} likes you less', fx: { t_def: .15, rel: -10 } }] },
  { id: 'spacerace', title: 'A Small Beeping Ball', art: 'w:moonshot:9:1', weight: 6, minAge: 9, maxAge: 9, once: true, text: 'Something is passing over {city} every ninety minutes, and it is beeping. The newspapers want to know why it is not yours.', choices: [
    { label: 'Fund the engineers', text: 'Costs gold, huge research gain', fx: { goldS: -1.6, researchS: 4 } }, { label: 'Teach more science', text: '+10% research for a while', fx: { t_researchPct: .1 } }, { label: 'Shrug', text: '-4 stability', fx: { stability: -4 } }] },
  { id: 'concert', title: 'Three Days in a Muddy Field', art: 'b:broadcast:9:1', weight: 5, minAge: 9, maxAge: 10, text: 'Four hundred thousand people have come to a farm near {city} to hear guitars. The farmer seems fine with it.', choices: [
    { label: 'Send food and water', text: 'Lose food, +7 happiness for a while', fx: { foodS: -1, t_happy: 7 } }, { label: 'Sell the recording', text: 'Gain gold', fx: { goldS: 1.5 } }] },
  { id: 'outage', title: 'The Cloud Is Down', art: 'b:datacenter:10:1', weight: 6, minAge: 10, text: 'One update has switched off half of {city}. People are talking to their neighbors. Some of them like it.', choices: [
    { label: 'Pay for repairs', text: 'Costs gold, +5 stability', fx: { goldS: -1, stability: 5 } }, { label: 'Declare a holiday', text: '-6% gold for a while, +6 happiness for a while', fx: { t_goldPct: -.06, t_happy: 6 } }] },
  { id: 'startup', title: 'Two Friends and a Garage', art: 'p:chip', weight: 6, minAge: 10, text: 'Two students in {city} are worth more than your navy. They would like to discuss taxes.', choices: [
    { label: 'Tax them anyway', text: 'Gain gold, -3 stability', fx: { goldS: 2, stability: -3 } }, { label: 'Give them a campus', text: 'Costs gold, big research gain', fx: { goldS: -.8, researchS: 3 } }] },
  { id: 'climate', title: 'The Warmest Year Yet', art: 'b:solarfarm:10:1', weight: 5, minAge: 10, text: 'The harbormaster of {city} has moved the high-water mark again. The scientists would like a word.', choices: [
    { label: 'Invest in clean power', text: 'Costs gold, +10% research for a while', fx: { goldS: -1.4, t_researchPct: .1 } }, { label: 'Build sea walls', text: 'Costs stone, +5 stability', fx: { stoneS: -1.2, stability: 5 } }, { label: 'Hold a conference', text: 'Everyone you know likes you more', fx: { relAll: 5 } }] },
  { id: 'strangers', title: 'Strangers at the Fire', art: 'p:fire', weight: 9, maxAge: 1, once: true, text: 'A band of forty wanderers arrives at {city} at dusk. They are thin, polite, and carrying seeds nobody here has seen.', choices: [
    { label: 'Give them a place', text: '+3 population in {city}, -30 food', fx: { pop: 3, food: -30 } },
    { label: 'Trade for the seeds', text: '+20 research, +40 food, -20 gold', fx: { research: 20, food: 40, gold: -20 } },
    { label: 'Ask who can fight', text: 'A free unit joins you', fx: { unit: 1 } }] },
  { id: 'path', title: 'What Will We Be?', art: 'p:crown', weight: 100, once: true, minTime: 150, maxAge: 0, text: 'The settlement has outgrown its first arguments. The elders ask you to say, plainly, what kind of people you are becoming.', choices: [
    { label: 'Warriors', text: 'Permanent: +10% attack, +10% training speed', fx: { perm_atk: .1, perm_trainPct: .1 } },
    { label: 'Builders', text: 'Permanent: +12% wood and stone, +10% building speed', fx: { perm_woodPct: .12, perm_stonePct: .12, perm_buildPct: .1 } },
    { label: 'Thinkers', text: 'Permanent: +12% research', fx: { perm_researchPct: .12 } },
    { label: 'Traders', text: 'Permanent: +10% gold, better relations', fx: { perm_goldPct: .1, perm_diplo: 6 } }] },
  { id: 'harvest', title: 'A Ridiculous Harvest', art: 'p:basket', weight: 6, text: 'The granaries of {city} are full, the baskets are full, and someone is storing turnips in the shrine.', choices: [
    { label: 'Hold a feast', text: '+6 happiness for a while', fx: { t_happy: 6 } }, { label: 'Store it', text: 'Gain food', fx: { foodS: 1.5 } }, { label: 'Sell it', text: 'Gain gold', fx: { goldS: 1 } }] },
  { id: 'genius', title: 'The Odd One', art: 'p:scroll', weight: 6, text: 'A young tinkerer in {city} has not slept in three days and insists the results were worth it.', choices: [
    { label: 'Fund the work', text: 'Costs gold, big research gain', fx: { goldS: -.6, researchS: 2 } }, { label: 'Let them teach', text: '+10% research for a while', fx: { t_researchPct: .1 } }, { label: 'Prescribe sleep', text: '+3 happiness for a while', fx: { t_happy: 3 } }] },
  { id: 'storm', title: 'The Long Storm', art: 'p:water', weight: 5, text: 'Three days of wind tear through {city}. Roofs are gone, and the river is where the market used to be.', choices: [
    { label: 'Rebuild properly', text: 'Costs wood and gold, +4 stability', fx: { woodS: -1, goldS: -.4, stability: 4 } }, { label: 'Everyone pitches in', text: 'Lose food, -2 happiness for a while', fx: { foodS: -.7, t_happy: -2 } }] },
  { id: 'vein', title: 'Something Glitters', art: 'p:chest', weight: 5, text: 'Workers near {city} strike a seam that nobody can stop talking about.', choices: [
    { label: 'Dig deep', text: 'Gain ore and stone', fx: { oreS: 1.4, stoneS: 1 } }, { label: 'Sell the rights', text: 'Gain gold now', fx: { goldS: 1.6 } }] },
  { id: 'rival_claim', title: 'A Voice in the Square', art: 'p:mask', weight: 6, minAge: 1, text: 'A popular speaker in {city} is asking why anyone should listen to you. The crowd is larger than yesterday.', choices: [
    { label: 'Offer them a post', text: 'Costs gold, +8 stability', fx: { goldS: -.8, stability: 8 } }, { label: 'Debate them', text: 'Risky: could go either way', fx: { gamble_stability: 14 } }, { label: 'Have them removed', text: '+4 stability now, -4 happiness for a while', fx: { stability: 4, t_happy: -4 } }] },
  { id: 'hero', title: 'The Name on Every Tongue', art: 'p:shield', weight: 6, maxAge: 5, cond: 'commander', text: '{commander} is being sung about in every tavern in {city}. Some of the verses are even accurate.', choices: [
    { label: 'Hold a triumph', text: 'Costs gold, commander gains a level, +4 happiness for a while', fx: { goldS: -.5, cmdLevel: 1, t_happy: 4 } }, { label: 'Send them to teach', text: 'All units gain experience', fx: { armyXp: 25 } }] },
  { id: 'comet', title: 'A Second Moon', art: 'p:stars', weight: 3, maxAge: 5, once: true, text: 'A bright tail hangs across the night for a week. Everyone has an explanation. None of them match.', choices: [
    { label: 'Study it', text: 'Gain research', fx: { researchS: 2 } }, { label: 'Call it a blessing', text: '+8 stability', fx: { stability: 8 } }, { label: 'Call it a warning', text: '+15% attack for a while', fx: { t_atk: .15 } }] },
  { id: 'plague', title: 'The Coughing Sickness', art: 'b:healer', weight: 5, minAge: 1, maxAge: 6, text: 'It started at the docks. Now one house in five in {city} has a cloth on the door.', choices: [
    { label: 'Close the gates', text: 'Lose some trade income for a while, fewer deaths', fx: { t_goldPct: -.12, pop: -2 } }, { label: 'Spend whatever it takes', text: 'Costs gold, nobody else falls ill', fx: { goldS: -1.4, stability: 3 } }, { label: 'Pray', text: 'Population falls', fx: { pop: -6, t_happy: -2 } }] },
  { id: 'gift_rival', title: 'An Unexpected Gift', art: 'p:gift', weight: 6, cond: 'met', text: 'Riders from {rival} bring a carved chest and a careful letter. {leader} hopes it finds you well.', choices: [
    { label: 'Send something better', text: 'Costs gold, {rival} is delighted', fx: { goldS: -.6, rel: 22 } }, { label: 'Thank them warmly', text: '{rival} likes you more', fx: { rel: 10 } }, { label: 'Keep it, say nothing', text: 'Gain gold, {rival} is offended', fx: { goldS: .7, rel: -10 } }] },
  { id: 'spy', title: 'The Quiet Clerk', art: 'p:seal', weight: 5, cond: 'met', minAge: 1, text: 'A clerk in {city} has been copying your maps for {rival}.', choices: [
    { label: 'Make it public', text: '{rival} loses face; relations fall', fx: { rel: -18, stability: 5 } }, { label: 'Feed them nonsense', text: 'Gain research', fx: { researchS: 1.2 } }, { label: 'Send the clerk home quietly', text: '{rival} owes you one', fx: { rel: 14 } }] },
  { id: 'caravan', title: 'Lost Caravan', art: 'p:caravan', weight: 5, text: 'A caravan is found on the road near {city}. The animals are fine. There is nobody with them.', choices: [
    { label: 'Search for the owners', text: '+5 stability, +15 civilization experience', fx: { stability: 5, xp: 15 } }, { label: 'Take the goods', text: 'Gain gold', fx: { goldS: 1.1 } }] },
  { id: 'deserters', title: 'Swords Without a Banner', art: 'u:clubman', weight: 5, text: 'Soldiers from somewhere else are camped outside {city}. They say they are finished with whoever they were fighting for.', choices: [
    { label: 'Hire them', text: 'Costs gold, two units join you', fx: { goldS: -.7, unit: 2 } }, { label: 'Give them land', text: '+2 population', fx: { pop: 2 } }, { label: 'Move them along', text: '+2 stability', fx: { stability: 2 } }] },
  { id: 'games', title: 'The Great Games', art: 'b:arena', weight: 4, minAge: 1, maxAge: 6, cond: 'met', text: 'Runners arrive proposing games between all peoples. {rival} is already boasting.', choices: [
    { label: 'Host them', text: 'Costs a lot of gold, everyone likes you more, +60 experience', fx: { goldS: -1.5, relAll: 10, xp: 60 } }, { label: 'Send your best', text: 'You might win', fx: { gamble_xp: 70 } }, { label: 'Decline', text: 'Nothing happens, loudly', fx: { t_happy: -1 } }] },
  { id: 'miners', title: 'Tools Down', art: 'p:axe', weight: 4, minAge: 2, text: 'The workshops of {city} are silent. The workers would like to discuss hours, pay, and the thing that happened with the crane.', choices: [
    { label: 'Agree to terms', text: 'Costs gold, +5 happiness for a while', fx: { goldS: -.8, t_happy: 5 } }, { label: 'Wait them out', text: '-20% build speed for a while', fx: { t_buildPct: -.2 } }] },
  { id: 'library_find', title: 'Behind the False Wall', art: 'b:library', weight: 4, minAge: 1, text: 'Renovations in {city} uncover a sealed room of tablets. Half are tax records. The other half are not.', choices: [
    { label: 'Translate them', text: 'Gain a lot of research', fx: { researchS: 2.4 } }, { label: 'Read the tax records', text: 'Gain gold', fx: { goldS: 1.3 } }] },
  { id: 'boom', title: 'Market Fever', art: 'p:coins', weight: 4, minAge: 2, text: 'Everyone in {city} is buying dyed cloth because everyone in {city} is buying dyed cloth.', choices: [
    { label: 'Let it run', text: '+20% gold for a while, then who knows', fx: { t_goldPct: .2, gamble_stability: 6 } }, { label: 'Tax it', text: 'Gain gold, -2 happiness for a while', fx: { goldS: 1.8, t_happy: -2 } }] },
];
export const SITES: Record<string, { name: string; prop: string; text: string; good: string }> = {
  ruins: { name: 'Ancient Ruins', prop: 'ruins', text: 'Toppled columns and a stair that goes down.', good: 'research' },
  cache: { name: 'Abandoned Camp', prop: 'camp', text: 'Cold ashes, full baskets, no footprints leaving.', good: 'supplies' },
  hermit: { name: "Hermit's Tower", prop: 'tower', text: 'The hermit is delighted to have visitors and will not stop talking.', good: 'insight' },
  survivors: { name: 'Lost Village', prop: 'hut', text: 'Families living quietly off the map. They would like to come home with you.', good: 'people' },
  relic: { name: 'Hidden Vault', prop: 'chest', text: 'Someone buried this carefully and never came back.', good: 'gold' },
  raiders: { name: 'Raider Camp', prop: 'raiders', text: 'Rough people, stolen goods. Defeat them to claim the hoard.', good: 'battle' },
};
export const NATURAL: Record<string, { name: string; text: string; mods: Record<string, number>; prop: string }> = {
  worldtree: { name: 'The Worldtree', text: 'A tree so large it has weather. +2 happiness and +10% food for its owner.', mods: { happy: 2, foodPct: .1 }, prop: 'worldtree' },
  crystal: { name: 'The Singing Crystals', text: 'They hum before rain. +10% research for their owner.', mods: { researchPct: .1 }, prop: 'crystal' },
  volcano: { name: 'Mount Ashenheart', text: 'Asleep, mostly. +20% ore and +5% attack for its owner.', mods: { orePct: .2, atk: .05 }, prop: 'volcano' },
  springs: { name: 'The Azure Springs', text: 'Warm water, clear skies. +15% growth and faster healing for their owner.', mods: { growth: .15, healPct: .25 }, prop: 'springs' },
  arch: { name: "Giant's Arch", text: 'Nobody has a good explanation. +15% gold for its owner.', mods: { goldPct: .15 }, prop: 'arch' },
};
export const RESOURCES: Record<string, { name: string; text: string; yields: Record<string, number>; mods?: Record<string, number>; tech?: string; prop: string }> = {
  wheat: { name: 'Wild Wheat', text: '+5 food', yields: { food: 5 }, prop: 'wheat' }, game: { name: 'Game Herds', text: '+4 food, +1 gold', yields: { food: 4, gold: 1 }, prop: 'deer' },
  horses: { name: 'Horses', text: '+2 food, +10% mounted attack', yields: { food: 2 }, mods: { atk_mounted: .1 }, prop: 'horse' }, timber: { name: 'Hardwood', text: '+5 wood', yields: { wood: 5 }, prop: 'logs' },
  marble: { name: 'Marble', text: '+5 stone, +10% wonder speed', yields: { stone: 5 }, mods: { wonderPct: .1 }, prop: 'marble' }, copper: { name: 'Rich Ore', text: '+6 ore', yields: { ore: 6 }, tech: 'copper', prop: 'ore' },
  goldvein: { name: 'Gold Vein', text: '+6 gold', yields: { gold: 6 }, prop: 'goldore' }, gems: { name: 'Gemstones', text: '+4 gold, +1 happiness', yields: { gold: 4 }, mods: { happy: 1 }, prop: 'gems' },
  spices: { name: 'Spices', text: '+4 gold, +8% trade income', yields: { gold: 4 }, mods: { tradePct: .08 }, prop: 'spices' }, fish: { name: 'Fishing Grounds', text: '+6 food', yields: { food: 6 }, prop: 'fish' },
};

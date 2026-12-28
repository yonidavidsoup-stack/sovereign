import { TECHS } from './techs';
import type { Mods, Cost } from './types';
export interface PerkDef { id: string; name: string; branch: string; tier: number; mods: Mods; text: string }
const k = (branch: string, rows: [string, string, Mods, string][]): PerkDef[] => rows.map(([id, name, mods, text], i) => ({ id, name, branch, tier: i, mods, text }));
export const PERK_BRANCHES = ['Military', 'Economy', 'Science', 'Expansion', 'Diplomacy', 'Culture', 'Production', 'Exploration'];
export const PERKS: PerkDef[] = [
  ...k('Military', [['m1', 'Drill Yards', { trainPct: .25 }, 'Units train 25% faster.'], ['m2', 'Blooded', { xpPct: .5, atk: .05 }, '+50% unit experience, +5% attack.'], ['m3', 'Grand Host', { armyCap: 3 }, 'Armies can hold three more units.'], ['m4', 'Warrior Nation', { atk: .12, def: .08 }, '+12% attack, +8% defense.']]),
  ...k('Economy', [['e1', 'Honest Scales', { goldPct: .1 }, '+10% gold.'], ['e2', 'Open Markets', { tradePct: .3 }, '+30% trade income.'], ['e3', 'Trade Network', { tradeSlots: 1 }, 'One extra trade route.'], ['e4', 'Golden Hoard', { goldPct: .15, upkeepPct: -.15 }, '+15% gold, -15% upkeep.']]),
  ...k('Science', [['s1', 'Curious Minds', { researchPct: .1 }, '+10% research.'], ['s2', 'Shared Notes', { researchFlat: 6 }, '+6 research a month.'], ['s3', 'Parallel Study', { researchSlots: 1 }, 'One extra research slot.'], ['s4', 'Age of Reason', { researchPct: .2 }, '+20% research.']]),
  ...k('Expansion', [['x1', 'Pioneers', { claimPct: -.2 }, 'Claiming land costs 20% less.'], ['x2', 'Homesteads', { growth: .25 }, 'Cities grow 25% faster.'], ['x3', 'Frontier Towns', { newCityPop: 4 }, 'New cities start with more people.'], ['x4', 'Manifest', { claimPct: -.2, housing: 5 }, 'Cheaper claims, bigger cities.']]),
  ...k('Diplomacy', [['d1', 'Good Neighbors', { diplo: 8 }, 'Leaders like you more.'], ['d2', 'Generous Hand', { giftPct: .5 }, 'Gifts count 50% more.'], ['d3', 'Peacemaker', { stability: 8 }, '+8 stability.'], ['d4', 'World Voice', { diplo: 15, tradeSlots: 1 }, 'Much better relations, one extra route.']]),
  ...k('Culture', [['c1', 'Festivals', { happy: 2 }, '+2 happiness.'], ['c2', 'Storykeepers', { culturePct: .3 }, '+30% culture.'], ['c3', 'Living Heritage', { stability: 6, happy: 1 }, '+6 stability, +1 happiness.'], ['c4', 'Golden Age', { culturePct: .4, goldPct: .08, researchPct: .08 }, 'Culture lifts everything.']]),
  ...k('Production', [['p1', 'Good Tools', { woodPct: .15, stonePct: .15 }, '+15% wood and stone.'], ['p2', 'Work Crews', { buildPct: .2 }, 'Build 20% faster.'], ['p3', 'Second Shift', { buildSlots: 1 }, 'One extra construction at a time in each city.'], ['p4', 'Wonderwrights', { wonderPct: .4, orePct: .25 }, 'Wonders rise 40% faster, +25% ore.']]),
  ...k('Exploration', [['r1', 'Long Sight', { vision: 1 }, 'See one province further.'], ['r2', 'Fleet of Foot', { movePct: .2 }, 'Armies move 20% faster.'], ['r3', 'Relic Hunters', { discoveryPct: .6 }, 'Discoveries give 60% more.'], ['r4', 'World Walkers', { movePct: .2, goldFlat: 10 }, 'Faster armies, +10 gold a month.']]),
];
export const PERK: Record<string, PerkDef> = Object.fromEntries(PERKS.map(x => [x.id, x]));

export interface GovDef { id: string; name: string; tech?: string; mods: Mods; good: string; bad: string; ruler: string }
export const GOVS: GovDef[] = [
  { id: 'tribal', name: 'Tribal Leadership', ruler: 'Chief', mods: { growth: .05 }, good: 'No upkeep, no paperwork.', bad: 'No particular strengths.' },
  { id: 'monarchy', name: 'Monarchy', tech: 'kingship', ruler: 'Monarch', mods: { stability: 10, armyCap: 1, goldPct: .08 }, good: '+10 stability, +8% gold, larger armies.', bad: '-5% research.', },
  { id: 'republic', name: 'Republic', tech: 'republic', ruler: 'Consul', mods: { researchPct: .12, goldPct: .12, happy: 2, stability: -5 }, good: '+12% research and gold, +2 happiness.', bad: '-5 stability; elections every few years, and wars are unpopular.' },
  { id: 'empire', name: 'Empire', tech: 'empire', ruler: 'Emperor', mods: { atk: .1, armyCap: 3, claimPct: -.2, happy: -1 }, good: '+10% attack, larger armies, cheaper expansion.', bad: '-1 happiness. Conquered cities resent you longer.' },
  { id: 'feudal', name: 'Feudal Crown', tech: 'feudalism', ruler: 'Liege', mods: { upkeepPct: -.3, trainPct: .25, def: .08, researchPct: -.05 }, good: '-30% upkeep, faster training, +8% defense.', bad: '-5% research.' },
  { id: 'theocracy', name: 'Theocracy', tech: 'theology', ruler: 'High Priest', mods: { stability: 18, culturePct: .4, happy: 2, researchPct: -.1 }, good: '+18 stability, +40% culture, +2 happiness.', bad: '-10% research.' },
  { id: 'constitutional', name: 'Constitutional Rule', tech: 'constitution', ruler: 'Chancellor', mods: { stability: 12, goldPct: .15, researchPct: .1, atk: -.05 }, good: '+12 stability, +15% gold, +10% research.', bad: '-5% attack.' },
  { id: 'democracy', name: 'Democracy', tech: 'suffrage', ruler: 'President', mods: { goldPct: .2, researchPct: .15, happy: 4, trainPct: -.15 }, good: '+20% gold, +15% research, +4 happiness.', bad: 'Units train 15% slower; elections every few years.' },
  { id: 'command', name: 'Command Economy', tech: 'wareconomy', ruler: 'Premier', mods: { orePct: .25, stonePct: .25, buildPct: .3, trainPct: .4, upkeepPct: -.2, happy: -3, goldPct: -.05 }, good: '+25% ore and stone, much faster building and training, -20% upkeep.', bad: '-3 happiness, -5% gold.' },
  { id: 'technocracy', name: 'Technocracy', tech: 'opendata', ruler: 'Director', mods: { researchPct: .35, goldPct: .1, buildPct: .15, culturePct: -.15 }, good: '+35% research, +10% gold, +15% build speed.', bad: '-15% culture.' },
];
GOVS[1].mods.researchPct = -.05;
export const GOV: Record<string, GovDef> = Object.fromEntries(GOVS.map(x => [x.id, x]));

export interface SkillDef { id: string; name: string; text: string; mods: Mods }
export const SKILLS: SkillDef[] = [
  { id: 'assault', name: 'Assault', text: '+12% attack', mods: { atk: .12 } }, { id: 'bulwark', name: 'Bulwark', text: '+12% defense', mods: { def: .12 } },
  { id: 'logistics', name: 'Logistics', text: '+20% speed, -20% upkeep', mods: { movePct: .2, upkeepPct: -.2 } }, { id: 'inspiring', name: 'Inspiring', text: '+15 morale', mods: { morale: 15 } },
  { id: 'cavalier', name: 'Cavalier', text: '+25% mounted attack', mods: { atk_mounted: .25 } }, { id: 'fletcher', name: 'Fletcher', text: '+20% ranged attack', mods: { atk_ranged: .2 } },
  { id: 'besieger', name: 'Besieger', text: '+40% siege attack', mods: { atk_siege: .4 } }, { id: 'admiral', name: 'Admiral', text: '+25% naval attack', mods: { atk_naval: .25 } },
  { id: 'mentor', name: 'Mentor', text: '+50% unit experience', mods: { xpPct: .5 } }, { id: 'surgeon', name: 'Field Medic', text: '+50% healing', mods: { healPct: .5 } },
];
export const SKILL: Record<string, SkillDef> = Object.fromEntries(SKILLS.map(x => [x.id, x]));
export const CMD_TRAITS: Record<string, { name: string; text: string; tactic: string }> = {
  bold: { name: 'Bold', text: 'Prefers to charge.', tactic: 'charge' }, careful: { name: 'Careful', text: 'Prefers to hold the line.', tactic: 'hold' },
  cunning: { name: 'Cunning', text: 'Prefers to flank.', tactic: 'flank' }, precise: { name: 'Precise', text: 'Prefers volleys.', tactic: 'volley' },
};
export const CMD_TITLES = ['Captain', 'Captain', 'Warden', 'General', 'High General', 'Marshal', 'Grand Marshal', 'Living Legend'];

export interface ObjectiveDef { id: string; name: string; term: 'short' | 'medium' | 'long'; stat: string; goal: number; reward: Cost & { xp?: number; research?: number }; pre?: string; age?: number; hint: string; go?: string }
const o = (id: string, term: ObjectiveDef['term'], name: string, stat: string, goal: number, reward: ObjectiveDef['reward'], hint: string, pre?: string, age?: number, go?: string): ObjectiveDef => ({ id, term, name, stat, goal, reward, hint, pre, age, go });
export const OBJECTIVES: ObjectiveDef[] = [
  o('o_tech1', 'short', 'Learn your first technology', 'techs', 1, { xp: 15, food: 30 }, 'Open Research and pick anything that glows.', undefined, 0, 'research'),
  o('o_build1', 'short', 'Construct a building', 'built', 1, { xp: 15, wood: 40 }, 'Enter your city and place a building on an empty plot.', undefined, 0, 'city'),
  o('o_unit1', 'short', 'Recruit a unit', 'trained', 1, { xp: 15, food: 40 }, 'In your city, open the Recruit tab.', 'o_build1', 0, 'city'),
  o('o_disc1', 'short', 'Make a discovery', 'discoveries', 1, { xp: 20, gold: 40 }, 'Send your Scout to a glowing marker, or set it to auto-explore.', undefined, 0, 'world'),
  o('o_claim1', 'short', 'Claim a new province', 'claims', 1, { xp: 20, wood: 50 }, 'Click a province next to your border and choose Claim.', 'o_disc1', 0, 'world'),
  o('o_dev1', 'short', 'Develop two provinces', 'devs', 2, { xp: 20, food: 60 }, 'Click a province you own and choose Develop.', 'o_claim1', 0, 'world'),
  o('o_upgrade', 'short', 'Upgrade a building', 'upgrades', 1, { xp: 20, stone: 40 }, 'Click a building in your city and upgrade it.', 'o_build1', 0, 'city'),
  o('o_meet1', 'short', 'Meet another civilization', 'met', 1, { xp: 30, gold: 50 }, 'Explore until you find foreign borders.', 'o_disc1', 0, 'world'),
  o('o_city2', 'medium', 'Rule two cities', 'cities', 2, { xp: 50, food: 100, wood: 100 }, 'Found a city on a province you own, or win over a settlement.', 'o_claim1', 0, 'world'),
  o('o_perk1', 'short', 'Choose a national perk', 'perks', 1, { xp: 20, gold: 50 }, 'You earn a perk point with each civilization level.', 'o_tech1', 0, 'profile'),
  o('o_trade1', 'medium', 'Sign a trade agreement', 'trades', 1, { xp: 40, gold: 100 }, 'Research Barter, then speak to a leader in Diplomacy.', 'o_meet1', 0, 'diplomacy'),
  o('o_tech10', 'medium', 'Complete ten technologies', 'techs', 10, { xp: 50, research: 60 }, 'Queue several technologies at once.', 'o_tech1', 0, 'research'),
  o('o_age1', 'medium', 'Enter the Ancient Age', 'age', 1, { xp: 80, gold: 150 }, 'Learn nine tribal technologies, then advance from the age badge at the top.', 'o_tech1', 0, 'research'),
  o('o_win1', 'medium', 'Win a battle', 'wins', 1, { xp: 40, gold: 60 }, 'Raider camps on the map make good practice.', 'o_unit1', 0, 'world'),
  o('o_cmd', 'short', 'Recruit a commander', 'commanders', 1, { xp: 30, gold: 60 }, 'Research Council of Chiefs, then visit Military.', 'o_unit1', 0, 'military'),
  o('o_prov10', 'medium', 'Control ten provinces', 'provs', 10, { xp: 60, food: 150, stone: 80 }, 'Claim, develop, repeat.', 'o_claim1', 0, 'world'),
  o('o_city3', 'medium', 'Establish three cities', 'cities', 3, { xp: 80, gold: 150 }, 'Cities need to be at least two provinces apart.', 'o_city2', 0, 'world'),
  o('o_met5', 'medium', 'Discover five civilizations', 'met', 5, { xp: 80, gold: 200 }, 'Raftcraft and Sailing open up the rest of the world.', 'o_meet1', 0, 'world'),
  o('o_gov', 'medium', 'Adopt a new government', 'reforms', 1, { xp: 60, gold: 150 }, 'Research Kingship, then choose a government under Rule.', 'o_age1', 1, 'government'),
  o('o_naval', 'medium', 'Launch a warship', 'ships', 1, { xp: 40, wood: 150 }, 'Raftcraft opens the War Canoe in coastal cities.', 'o_unit1', 0, 'city'),
  o('o_wonder', 'long', 'Complete a world wonder', 'wonders', 1, { xp: 150, gold: 250 }, 'Only one civilization can finish each wonder.', 'o_tech10', 0, 'city'),
  o('o_pop50', 'medium', 'Reach a population of 5,000', 'pop', 50, { xp: 70, food: 250 }, 'More housing and more food.', 'o_build1', 0, 'city'),
  o('o_trade3', 'medium', 'Run three trade agreements', 'trades', 3, { xp: 100, gold: 300 }, 'Extra routes come from Caravans and Merchant Leagues.', 'o_trade1', 1, 'diplomacy'),
  o('o_ally', 'long', 'Form an alliance', 'allies', 1, { xp: 120, gold: 300 }, 'Research Royal Envoys and build up trust.', 'o_trade1', 1, 'diplomacy'),
  o('o_win5', 'medium', 'Win five battles', 'wins', 5, { xp: 100, ore: 100 }, 'Veterans matter more than numbers.', 'o_win1', 0, 'military'),
  o('o_vet', 'medium', 'Raise a Veteran unit', 'veterans', 1, { xp: 80, gold: 120 }, 'Units gain experience in every battle they survive.', 'o_win1', 0, 'military'),
  o('o_age2', 'long', 'Enter the Classical Age', 'age', 2, { xp: 150, gold: 500 }, 'Learn eleven ancient technologies.', 'o_age1', 1, 'research'),
  o('o_firstage', 'long', 'Reach the Classical Age before anyone else', 'firstClassical', 1, { xp: 200, research: 300 }, 'Lead the world in knowledge.', 'o_age1', 1, 'research'),
  o('o_city5', 'long', 'Rule five cities', 'cities', 5, { xp: 150, gold: 400 }, 'Settle, persuade or conquer.', 'o_city3', 1, 'world'),
  o('o_conquer', 'long', 'Capture an enemy city', 'captures', 1, { xp: 150, gold: 300 }, 'Bring siege units against walls.', 'o_win1', 0, 'world'),
  o('o_peace', 'long', 'Keep the peace for twenty years', 'peaceYears', 20, { xp: 180, gold: 400 }, 'No wars of any kind, however tempting.', 'o_meet1', 1, 'diplomacy'),
  o('o_pop150', 'long', 'Reach a population of 15,000', 'pop', 150, { xp: 200, gold: 500 }, 'Aqueducts change everything.', 'o_pop50', 2, 'city'),
  o('o_top', 'long', 'Become the strongest economy', 'econRank1', 1, { xp: 200, gold: 500 }, 'Compare incomes in the Profile rankings.', 'o_trade1', 1, 'economy'),
  o('o_age3', 'long', 'Enter the Medieval Age', 'age', 3, { xp: 300, gold: 1500 }, 'Learn thirteen classical technologies.', 'o_age2', 2, 'research'),
  o('o_wonder3', 'long', 'Complete three wonders', 'wonders', 3, { xp: 300, gold: 1000 }, 'Specialize an industrial city.', 'o_wonder', 1, 'city'),
  o('o_prov30', 'long', 'Control thirty provinces', 'provs', 30, { xp: 300, gold: 1000 }, 'An empire, by any measure.', 'o_prov10', 1, 'world'),
  o('o_legend', 'long', 'Raise a Legendary unit', 'legends', 1, { xp: 300, gold: 800 }, 'Keep your best unit alive.', 'o_vet', 2, 'military'),
  o('o_age4', 'long', 'Enter the Renaissance Age', 'age', 4, { xp: 320, gold: 2500 }, 'Learn twelve medieval technologies.', 'o_age3', 3, 'research'),
  o('o_age5', 'long', 'Enter the Age of Exploration', 'age', 5, { xp: 350, gold: 3500 }, 'Learn nine Renaissance technologies.', 'o_age4', 4, 'research'),
  o('o_age6', 'long', 'Enter the Industrial Age', 'age', 6, { xp: 380, gold: 5000 }, 'Steam changes everything.', 'o_age5', 5, 'research'),
  o('o_age7', 'long', 'Enter the Great War Age', 'age', 7, { xp: 420, gold: 7500 }, 'Tanks, aircraft and trenches are waiting.', 'o_age6', 6, 'research'),
  o('o_age8', 'long', 'Enter the World War Age', 'age', 8, { xp: 460, gold: 11000 }, 'Learn ten technologies of the Great War.', 'o_age7', 7, 'research'),
  o('o_age9', 'long', 'Enter the Cold War Age', 'age', 9, { xp: 500, gold: 16000 }, 'Two keys, one button.', 'o_age8', 8, 'research'),
  o('o_age10', 'long', 'Enter the Information Age', 'age', 10, { xp: 600, gold: 24000 }, 'Welcome to the present day.', 'o_age9', 9, 'research'),
  o('o_tanks', 'medium', 'Build three tanks', 'tanks', 3, { xp: 150, ore: 3000 }, 'Research Landships, then build a Tank Works.', undefined, 7, 'city'),
  o('o_air', 'medium', 'Raise three air wings', 'wings', 3, { xp: 150, gold: 4000 }, 'Research Powered Flight, then build an Airfield.', undefined, 7, 'city'),
  o('o_raid', 'medium', 'Launch a bombing raid', 'raids', 1, { xp: 200, gold: 6000 }, 'Select an army with bombers during a war and choose Bomb.', 'o_air', 8, 'military'),
  o('o_spy', 'medium', 'Complete a secret mission', 'spies', 1, { xp: 200, research: 4000 }, 'Research Espionage, then open a rival in Diplomacy.', undefined, 9, 'diplomacy'),
  o('o_moon', 'long', 'Reach the Moon', 'moon', 1, { xp: 600, gold: 20000 }, 'Complete the Moonshot before anyone else.', undefined, 9, 'city'),
];
export interface AchDef { id: string; name: string; stat: string; goal: number; text: string; medal: number }
const a = (id: string, name: string, stat: string, goal: number, medal: number, text: string): AchDef => ({ id, name, stat, goal, medal, text });
export const ACHIEVEMENTS: AchDef[] = [
  a('a1', 'First Spark', 'techs', 1, 0, 'Learn a technology.'), a('a2', 'Well Read', 'techs', 20, 1, 'Learn 20 technologies.'), a('a3', 'Polymath', 'techs', 50, 2, 'Learn 50 technologies.'), a('a4', 'Nothing Left to Teach', 'techs', TECHS.length, 3, 'Learn every technology.'),
  a('b1', 'Groundbreaking', 'built', 1, 0, 'Construct a building.'), a('b2', 'City Planner', 'built', 25, 1, 'Construct 25 buildings.'), a('b3', 'Skyline', 'built', 80, 2, 'Construct 80 buildings.'),
  a('c1', 'First Blood', 'wins', 1, 0, 'Win a battle.'), a('c2', 'Warlord', 'wins', 15, 1, 'Win 15 battles.'), a('c3', 'Undefeated in Memory', 'wins', 50, 2, 'Win 50 battles.'),
  a('d1', 'Curious', 'discoveries', 1, 0, 'Make a discovery.'), a('d2', 'Cartographer', 'discoveries', 10, 1, 'Make 10 discoveries.'), a('d3', 'Nothing Unseen', 'exploredPct', 95, 3, 'Explore 95% of the world.'),
  a('e1', 'Pen Pals', 'met', 1, 0, 'Meet another civilization.'), a('e2', 'Well Connected', 'met', 7, 1, 'Meet seven civilizations.'), a('e3', 'Silver Tongue', 'deals', 15, 2, 'Sign 15 agreements.'),
  a('f1', 'Coin Purse', 'goldPeak', 1000, 0, 'Hold 1,000 gold.'), a('f2', 'Dragon Behavior', 'goldPeak', 10000, 2, 'Hold 10,000 gold.'),
  a('g1', 'Wonderful', 'wonders', 1, 1, 'Complete a wonder.'), a('g2', 'Seven Would Be Enough', 'wonders', 7, 3, 'Complete seven wonders.'),
  a('h1', 'Conqueror', 'captures', 1, 1, 'Capture a city.'), a('h2', 'Empire Builder', 'cities', 10, 2, 'Rule ten cities.'), a('h3', 'Won Without a Sword', 'annexed', 2, 2, 'Win over two independent settlements peacefully.'),
  a('i1', 'Old Guard', 'veterans', 5, 1, 'Have five Veteran units.'), a('i2', 'They Sing About This One', 'legends', 1, 3, 'Raise a Legendary unit.'),
  a('j1', 'New Dawn', 'age', 1, 0, 'Enter the Ancient Age.'), a('j2', 'Marble and Iron', 'age', 2, 1, 'Enter the Classical Age.'), a('j3', 'Crown and Castle', 'age', 3, 2, 'Enter the Medieval Age.'),
  a('j4', 'Loud Ideas', 'age', 4, 2, 'Enter the Renaissance Age.'), a('j5', 'Full Steam', 'age', 6, 2, 'Enter the Industrial Age.'), a('j6', 'The Atomic Age', 'age', 9, 3, 'Enter the Cold War Age.'), a('j7', 'Here and Now', 'age', 10, 3, 'Reach the present day.'), a('l1', 'Giant Leap', 'moon', 1, 3, 'Complete the Moonshot.'), a('l2', 'Now I Am Become', 'nuked', 1, 0, 'Use a nuclear weapon. History will not be kind.'), a('l3', 'Nobody Saw Anything', 'spies', 10, 2, 'Complete ten secret missions.'),
  a('k1', 'Long Peace', 'peaceYears', 40, 3, 'Keep the peace for 40 years.'), a('k2', 'Metropolis', 'bigCity', 60, 2, 'Grow one city to 6,000 people.'), a('k3', 'Betrayer', 'betrayals', 1, 0, 'Break a treaty. History noticed.'), a('k4', 'Sovereign', 'victory', 1, 3, 'Win a campaign.'),
];

import type { Cost } from './types';
export interface AgeDef { id: string; name: string; playable: boolean; need: number; cost: Cost; time: number; blurb: string; preview: string[]; accent: string }
/** `need` = technologies of this age required before advancing OUT of it. */
export const AGES: AgeDef[] = [
  { id: 'tribal', name: 'Tribal Age', playable: true, need: 9, cost: { food: 350, wood: 300, gold: 200 }, time: 14, accent: '#c98a4b', blurb: 'Firelight, hide tents and a horizon nobody has walked beyond.', preview: ['Hunting lodges', 'War bands', 'Stone circles'] },
  { id: 'ancient', name: 'Ancient Age', playable: true, need: 11, cost: { food: 900, wood: 700, stone: 500, gold: 700 }, time: 18, accent: '#d9a441', blurb: 'Bronze, brick and the first written laws. Villages become cities.', preview: ['Bronze swordsmen', 'Chariots', 'Libraries', 'Kingship'] },
  { id: 'classical', name: 'Classical Age', playable: true, need: 13, cost: { food: 2200, wood: 1600, stone: 1600, gold: 2200, ore: 400 }, time: 22, accent: '#d8c9a0', blurb: 'Marble forums, marching legions and philosophers who argue with both.', preview: ['Legions', 'Catapults', 'Republics and empires', 'Aqueducts'] },
  { id: 'medieval', name: 'Medieval Age', playable: true, need: 12, cost: { gold: 4000, food: 4000, stone: 3000, ore: 1200 }, time: 20, accent: '#8fa7c9', blurb: 'Castles crown the hills, guilds fill the streets, knights fill the songs.', preview: ['Knights', 'Castles', 'Universities', 'Banks'] },
  { id: 'renaissance', name: 'Renaissance Age', playable: true, need: 9, cost: { gold: 7000, food: 7000, stone: 5000, ore: 2200 }, time: 20, accent: '#b77fc4', blurb: 'Printing, perspective and gunpowder. The world is redrawn, and then blown up.', preview: ['Arquebusiers', 'Cannons', 'Printing houses', 'Star forts'] },
  { id: 'exploration', name: 'Age of Exploration', playable: true, need: 9, cost: { gold: 11000, food: 11000, wood: 9000, ore: 4000 }, time: 20, accent: '#4bb3b0', blurb: 'Every blank edge of the map is a promise, and every coast has a cannon.', preview: ['Line infantry', 'Ships of the line', 'Trading companies', 'Colonies'] },
  { id: 'industrial', name: 'Industrial Age', playable: true, need: 10, cost: { gold: 18000, food: 17000, stone: 11000, ore: 7000 }, time: 20, accent: '#c9713f', blurb: 'Coal, steam and the clock. The night sky turns orange.', preview: ['Railways', 'Factories', 'Ironclads', 'Gatling guns'] },
  { id: 'greatwar', name: 'Great War Age', playable: true, need: 10, cost: { gold: 28000, food: 26000, stone: 16000, ore: 11000 }, time: 20, accent: '#a39a62', blurb: 'World War I. Whole nations mobilize, and the front line does not move.', preview: ['Trenches', 'Machine guns', 'The first tanks', 'Biplanes', 'U-boats'] },
  { id: 'worldwar', name: 'World War Age', playable: true, need: 11, cost: { gold: 44000, food: 40000, stone: 24000, ore: 18000 }, time: 20, accent: '#7f9a5b', blurb: 'World War II. Radar, armor and aircraft, from one end of the earth to the other.', preview: ['Tank armies', 'Bombers', 'Aircraft carriers', 'Paratroopers'] },
  { id: 'coldwar', name: 'Cold War Age', playable: true, need: 11, cost: { gold: 68000, food: 60000, stone: 36000, ore: 28000 }, time: 20, accent: '#d1b545', blurb: 'Two keys, one button and a great many spies. Peace, held very carefully.', preview: ['Nuclear weapons', 'Jets', 'Espionage', 'The Moonshot'] },
  { id: 'information', name: 'Information Age', playable: true, need: 0, cost: {}, time: 0, accent: '#4b9be8', blurb: 'The present day. Everything talks to everything, including the tanks.', preview: ['Drones', 'Stealth', 'Data centers', 'The World Network'] },
  { id: 'future', name: 'Future Age', playable: false, need: 0, cost: {}, time: 0, accent: '#6be0c0', blurb: 'Cities that think, machines that dream.', preview: ['Megacities', 'Fusion', 'Exo-suits'] },
  { id: 'space', name: 'Space Age', playable: false, need: 0, cost: {}, time: 0, accent: '#9a8cff', blurb: 'One world was only the beginning.', preview: ['Orbital docks', 'Colony ships', 'Star fleets'] },
];
export const LAST_AGE = 10;
/** How much stronger armies are in each age, relative to tribal ones. */
export const might = (a: number) => a <= 3 ? 1 + a * .8 : 3.4 * Math.pow(1.45, a - 3);
/** How much larger economies are in each age. */
export const wealth = (a: number) => a <= 3 ? 1 + a : 4 * Math.pow(1.5, a - 3);
/** The ordinary foot soldier of each age, used for militia, rebels and volunteers. */
export const FOOT = ['clubman', 'spearman', 'legionary', 'manatarms', 'landsknecht', 'lineinf', 'rifleman', 'trenchinf', 'motorinf', 'mechinf', 'netinf'];

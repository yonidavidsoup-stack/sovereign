import type { Cost } from './types';
export interface AgeDef { id: string; name: string; playable: boolean; need: number; cost: Cost; time: number; blurb: string; preview: string[]; accent: string }
/** `need` = technologies of this age required before advancing OUT of it. */
export const AGES: AgeDef[] = [
  { id: 'tribal', name: 'Tribal Age', playable: true, need: 9, cost: { food: 350, wood: 300, gold: 200 }, time: 14, accent: '#c98a4b', blurb: 'Firelight, hide tents and a horizon nobody has walked beyond.', preview: ['Hunting lodges', 'War bands', 'Stone circles'] },
  { id: 'ancient', name: 'Ancient Age', playable: true, need: 11, cost: { food: 900, wood: 700, stone: 500, gold: 700 }, time: 18, accent: '#d9a441', blurb: 'Bronze, brick and the first written laws. Villages become cities.', preview: ['Bronze swordsmen', 'Chariots', 'Libraries', 'Kingship'] },
  { id: 'classical', name: 'Classical Age', playable: true, need: 13, cost: { food: 2200, wood: 1600, stone: 1600, gold: 2200, ore: 400 }, time: 22, accent: '#d8c9a0', blurb: 'Marble forums, marching legions and philosophers who argue with both.', preview: ['Legions', 'Catapults', 'Republics and empires', 'Aqueducts'] },
  { id: 'medieval', name: 'Medieval Age', playable: true, need: 15, cost: { gold: 6000, food: 6000, stone: 5000, ore: 2000 }, time: 30, accent: '#8fa7c9', blurb: 'Castles crown the hills, guilds fill the streets, knights fill the songs.', preview: ['Knights', 'Castles', 'Universities', 'Banks'] },
  { id: 'renaissance', name: 'Renaissance Age', playable: false, need: 0, cost: {}, time: 0, accent: '#b77fc4', blurb: 'Printing, perspective and gunpowder.', preview: ['Printing houses', 'Musketeers', 'Grand patrons'] },
  { id: 'exploration', name: 'Age of Exploration', playable: false, need: 0, cost: {}, time: 0, accent: '#4bb3b0', blurb: 'Every blank edge of the map is a promise.', preview: ['Galleons', 'Trading companies', 'Colonies'] },
  { id: 'industrial', name: 'Industrial Age', playable: false, need: 0, cost: {}, time: 0, accent: '#b5673a', blurb: 'Coal, steam and the clock.', preview: ['Railways', 'Factories', 'Ironclads'] },
  { id: 'conflict', name: 'World Conflict Age', playable: false, need: 0, cost: {}, time: 0, accent: '#8c8f5a', blurb: 'Whole nations mobilise at once.', preview: ['Armour', 'Air wings', 'Radio'] },
  { id: 'atomic', name: 'Atomic Age', playable: false, need: 0, cost: {}, time: 0, accent: '#c9c04b', blurb: 'Limitless power, held very carefully.', preview: ['Reactors', 'Satellites', 'World councils'] },
  { id: 'information', name: 'Information Age', playable: false, need: 0, cost: {}, time: 0, accent: '#4b8fd9', blurb: 'Everything talks to everything.', preview: ['Networks', 'Robotics', 'Global markets'] },
  { id: 'future', name: 'Future Age', playable: false, need: 0, cost: {}, time: 0, accent: '#6be0c0', blurb: 'Cities that think, machines that dream.', preview: ['Megacities', 'Fusion', 'Exo-suits'] },
  { id: 'space', name: 'Space Age', playable: false, need: 0, cost: {}, time: 0, accent: '#9a8cff', blurb: 'One world was only the beginning.', preview: ['Orbital docks', 'Colony ships', 'Star fleets'] },
];
export const LAST_AGE = 3;

import { LINES, MANNER, type Beat, type Manner } from '../data/haggling';
export const mannerOf = (culture: string): Manner => MANNER[culture] || 'formal';
export const HAGGLE_LINES = (m: Manner, b: Beat) => LINES[m][b].split('|');

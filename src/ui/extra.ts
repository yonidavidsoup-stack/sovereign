import { CULTURE } from '../data/civs'; export const TRAIT = (id: string) => CULTURE[id] ? `${CULTURE[id].trait}: ${CULTURE[id].traitText}` : '';

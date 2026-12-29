/** How a leader feels about the way you talk to them, what you told them, and how they answer anything that is not business. Also writes the briefing for the optional language model (src/ai.ts). */
import type { Civ, Game, Msg } from './core'; import { attitude, moodWord, TREATY } from './dip'; import { FAV, TONES, type Tone } from '../data/tones'; import { VOICES } from '../data/voices';
export interface Chat { role: 'system' | 'user' | 'assistant'; content: string }
/** Kept on the leader and saved: h = still hurt, j = jokes around with you, f = you speak formally, told = things you told them. */
export interface Bond { h: number; j: number; f: number; n: number; told: { x: string; t: number; b?: 1 }[] }
export type Air = 'rude' | 'kind' | 'joking' | 'formal' | 'plain';
export const bondOf = (L: Civ): Bond => L.bond ? { ...L.bond, told: [...L.bond.told] } : { h: 0, j: 0, f: 0, n: 0, told: [] };
export const toneOf = (c: { culture: string; seed: number }): Tone => TONES[c.culture] || TONES['m' + (c.seed % 2)];
const RUDE = /\b(fool|stupid|coward|pathetic|idiot|worthless|dumb|loser|moron|clown|trash|garbage|sucks?|shut up|hate you|screw you|fuck (you|off)|bitch|asshole|noob|liar|ugly)\b/, NOT = /\b(not|never|is not|are not) (a |an |so |that )?(fool|stupid|coward|pathetic|idiot|worthless|dumb|loser|moron|clown|trash|garbage|noob|liar|ugly)\b/;
const KIND = /\b(thanks|thank|please|sorry|appreciate|friend|love|great|amazing|awesome|wise|beautiful|respect|proud of)\b/, JOKE = /\b(lol|sup|yo|bro|bruh|dude|homie|joke|funny|dawg|fam)\b/, FORM = /\b(greetings|your (majesty|highness|excellency|grace)|esteemed|honou?red|humbly|shall we|i would be|pleasure to|salutations|permit me|allow me|good (day|evening|morning))\b/;
export const air = (n: string): Air => RUDE.test(n) && !NOT.test(n) ? 'rude' : FORM.test(n) ? 'formal' : JOKE.test(n) ? 'joking' : KIND.test(n) ? 'kind' : 'plain';
export function hear(b: Bond, a: Air, sorry: boolean) { b.n++; const lim = (v: number) => Math.max(0, Math.min(6, v)); if (a === 'rude') b.h = lim(b.h + 2); else if (sorry) b.h = lim(b.h - 4); else b.h = lim(b.h - (a === 'kind' ? 1 : .25)); b.j = lim(b.j + (a === 'joking' ? 1 : -.2)); b.f = lim(b.f + (a === 'formal' ? 1 : -.2)); return b; }

const FLIP: Record<string, string> = { i: 'you', me: 'you', my: 'your', mine: 'yours', myself: 'yourself', we: 'you', us: 'you', our: 'your', ours: 'yours', you: 'me', your: 'my', yours: 'mine', yourself: 'myself', am: 'are', "i'll": 'you will' };
/** Turns the player's words around: "my dog bit me" becomes "your dog bit you". Names keep their capitals. */
export function flip(t: string, raw: string) { const caps = new Map([...raw.matchAll(/(?<=\S\s+)([A-Z][\p{L}'-]+)/gu)].map(m => [m[1].toLowerCase(), m[1]])); return t.trim().split(/\s+/).map((w, i, l) => w === 'you' && (i === 0 || /^(that|if|when|why|how|because|and)$/.test(l[i - 1])) ? 'I' : w === 'was' && l[i - 1] === 'i' ? 'were' : w === 'are' && l[i - 1] === 'you' ? 'am' : FLIP[w] || caps.get(w) || w).join(' '); }
const FILL = /\b(so|well|oh|um|uh|really|actually|just|like|even|please|then|now|though|bro|man|dude|bruh|lol|hey|yo|today|ever|anyway)$/;
const cut = (t: string, max = 7) => { let w = t.trim().replace(/^(so|well|oh|um|uh|and|but|please|really|actually|even|just|ever)\s+/g, ''); for (let i = 0; i < 3; i++) w = w.replace(FILL, '').trim(); const l = w.split(/\s+/); if (l.length > max) return ''; return w; };
export type Ask = { k: 'taste' | 'can' | 'are' | 'wh' | 'tell' | 'pick' | 'fav'; x: string; y?: string; i?: number };
/** What the player is talking about, in their own words. */
export function subject(said: string, raw: string): Ask | null {
  const n = said.replace(/^((so|well|oh|man|bro|bruh|dude|buddy|mate|friend|listen|guess what|ok|and|but|lol|there|my friend|my guy) )+/, '');
  let m: RegExpExecArray | null; const F = (t: string, max?: number) => { const c = cut(t, max); return c && !/^(it|that|this|he|she|they|them|so|to|of|do|be)$/.test(c) ? flip(c, raw) : ''; };
  if ((m = /\b(?:favou?rite|favorite) (.+)$/.exec(n)) && /\b(your|you)\b/.test(n)) { const i = FAV.find(([r]) => r.test(m![1]))?.[1]; return { k: 'fav', x: m[1], i: i ?? 5 }; }
  if ((m = /\b(?:do you (?:like|love|enjoy|hate|prefer|want)|are you into|have you (?:tried|seen)|(?:what|how) (?:do you (?:think|feel)|is your opinion|are your thoughts)(?: of| about| on)?|thoughts on|opinion on|ever tried) (.+)$/.exec(n)) || (m = /^(?:would you rather|which is better) (.+)$/.exec(n))) { const o = /^(.+?) or (.+)$/.exec(m[1]); if (o) { const x = F(o[1], 4), y = F(o[2], 4); if (x && y) return { k: 'pick', x, y }; } const x = F(m[1], 5); if (x) return { k: 'taste', x }; }
  if ((m = /^([a-z' ]{2,22}) or ([a-z' ]{2,22})$/.exec(n)) && !/^(yes|no|deal|peace)\b/.test(n)) { const x = F(m[1], 3), y = F(m[2], 3); if (x && y) return { k: 'pick', x, y }; }
  if ((m = /^(?:can|could|will|would|do) you (?:ever )?(.+)$/.exec(n))) { const x = F(m[1], 6); if (x && !/^(know|have|think|remember|mean|believe)\b/.test(x)) return { k: 'can', x }; if (x) return { k: 'wh', x: x.replace(/^(know|have|think|remember|mean|believe)( about| of| that)? /, '') }; }
  if ((m = /^are you (?:a |an |the )?(.+)$/.exec(n))) { const x = F(/^are you ((?:a |an |the )?.+)$/.exec(n)![1], 5); if (x) return { k: 'are', x }; }
  if ((m = /\b(?:about|heard of|know what) (.+)$/.exec(n)) && /^(what|how|who|tell|have|do|did|let)\b/.test(n)) { const x = F(m[1], 6); if (x) return { k: 'wh', x }; }
  if ((m = /^(what|who) (?:is|are|was|were) (.+)$/.exec(n))) { const x = F(m[2], 6); if (x) return { k: 'wh', x }; }
  if ((m = /^(why|how|where|when) (is|are|was|were|do|does|did|can|will|would|should) (.+)$/.exec(n))) { const l = cut(m[3], 8).split(' '), at = /^(the|a|an|my|your|our|this|that|these|those|his|her)$/.test(l[0]) ? 2 : 1; if (l[0]) { const ax = /^(do|does|did)$/.test(m[2]) ? [] : [m[2]]; return { k: 'wh', x: flip([m[1], ...l.slice(0, at), ...ax, ...l.slice(at)].join(' '), raw) }; } }
  if (/^(i|my|we|our|there|the|a|an|today|yesterday|this|someone|somebody|people|he|she|they|it)\b/.test(n) && n.split(' ').length > 2) { const x = F(n, 12); if (x) return { k: 'tell', x }; }
  return null;
}
/** The thing in a statement that is worth asking about later: "your dog". */
export function thing(n: string, raw: string) { const m = /\b(my|our|a|an) ((?:new|old|little|big|best|first|own|favorite) )?([a-z]{3,})\b/.exec(n); if (!m || /^(lot|bit|few|little|while|good|bad|man|day|way|thing|name|very|really|nation|people|army|friend|new|old|big|treaty|deal)$/.test(m[3])) return ''; return flip(`${/^an?$/.test(m[1]) ? 'that' : m[1]} ${m[2] || ''}${m[3]}`, raw); }
/** True when a text copies one of the written lines: then the written answer is just as good. */
export const copied = (L: Civ, s: string) => { const t = s.toLowerCase(); return Object.values(toneOf(L)).flatMap(v => Array.isArray(v) ? v : v.split('|')).some(l => l.toLowerCase().split(/\{[xy]\}/).some((p: string) => p.trim().length > 24 && t.includes(p.trim()))); };
export const tidy = (s: string) => s.replace(/(^|[.!?]\s+|\.\.\.\s+)([a-z])/g, (_, a, b) => a + b.toUpperCase()).replace(/\bi\b(?!\.)/g, 'I').replace(/\s+/g, ' ').trim();
export const fill = (line: string, x: string, y = '') => tidy(line.replaceAll('{x}', x).replaceAll('{y}', y));
/** A steady opinion: the same leader always likes, or always dislikes, the same thing. */
export const likes = (L: Civ, x: string) => { let h = L.seed * 31 + 7; for (const c of x.toLowerCase()) h = (h * 33 + c.charCodeAt(0)) >>> 0; return h % 100 < 58; };

const YOU: Record<Air, string> = { rude: 'They just insulted you. Snap back, wounded or icy, in your own way.', kind: 'They are being kind. Be warmer than usual.', joking: 'They are joking around and casual. Loosen up and joke back.', formal: 'They speak formally. Answer with a little more ceremony, in your own way.', plain: 'Match their energy.' };
/** The briefing for the language model. Short, because small models lose track of long ones. */
export function persona(g: Game, me: number, who: number, m: Msg, a: Air): Chat[] {
  const L = g.civ(who), P = g.civ(me), t = toneOf(L), v = VOICES[L.culture] || VOICES['m' + (L.seed % 2)], p = g.pair(me, who), att = attitude(g, who, me), b = bondOf(L), log = g.s.inbox.filter(x => x.from === who), at = log.indexOf(m), past = log.slice(Math.max(0, at - 7), at), wars = g.wars(who).filter(w => w !== me), tr = Object.keys(p.tr).filter(k => TREATY[k]).map(k => TREATY[k].name.toLowerCase());
  const mem = (g.s.ops[who + '>' + me] || []).filter(x => x.k !== 'talk').slice(-2).map(x => x.txt), pick = (s: string, i = 0) => { const l = s.split('|'); return l[i % l.length]; };
  const sys = [`You are ${L.leader}, ${L.title} of ${L.name}, a character in a strategy game. You are ${t.soul}.`, `You are talking with ${L.alias || P.leader}, ruler of ${P.name}. You feel ${moodWord(att).toLowerCase()} toward them.${p.war ? ' You are at war with them.' : tr.length ? ` You share: ${tr.join(', ')}.` : ''}${b.h >= 2 ? ' You are still hurt by an insult.' : ''}`,
    `The year is ${g.year(g.s.time)}.${wars.length ? ` You are also at war with ${wars.map(w => g.civ(w).name).join(' and ')}.` : ''}${mem.length ? ` You remember: ${mem.join('; ')}.` : ''}${b.told.length ? ` They once mentioned ${b.told.slice(-3).map(x => x.x.replace(/^your /, 'their ')).join(', ')}.` : ''}`,
    `${YOU[a]} React to exactly what they said and answer their question, with one funny detail of your own. At most two short sentences, only spoken words. Speak only as ${L.leader.split(' ')[0]}. Never offer, accept or promise gold, land, treaties, war or peace. No actions, no brackets.`].join('\n');
  const out: Chat[] = [{ role: 'system', content: sys }, { role: 'user', content: 'My horse ran away this morning.' }, { role: 'assistant', content: fill(pick(t.tell), 'your horse ran away') }, { role: 'user', content: 'Do you like rain?' }, { role: 'assistant', content: fill(pick(likes(L, 'rain') ? t.pro : t.con), 'rain') }]; for (const x of past) { const role = x.me ? 'user' : 'assistant', last = out.at(-1)!; if (last.role === role) last.content += ' ' + x.txt; else out.push({ role, content: x.txt }); } return out;
}

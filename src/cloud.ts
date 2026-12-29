/** One world on several devices. The world is packed and stored under a secret code; whoever has the code plays the same world.
 * The storage is a Firebase Realtime Database, used through plain web requests. Its rules (docs/sync-rules.json) only take version n + 1
 * on top of version n, so two devices can never overwrite each other without noticing. */
import type { GState } from './sim/core'; import { validate } from './persistence';
/** The address of the storage. Empty: syncing is not offered anywhere in the game. */
export const CLOUD: string = (import.meta.env?.VITE_CLOUD as string | undefined) ?? '';
export interface About { /** Which device wrote it. */ dev: string; at: number; civ: string; year: number }
/** `n` is the version this device last saw, `dirty` says that it has played on since then. */
export interface Link { code: string; n: number; dirty: boolean; dev: string }
const KEY = 'sov_link', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', LEN = 12;
export const newCode = () => [...crypto.getRandomValues(new Uint8Array(LEN))].map(b => ABC[b & 31]).join('');
/** Accepts what people type: small letters, spaces and dashes are fine. */
export const cleanCode = (t: string) => { const c = t.toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === LEN && [...c].every(x => ABC.includes(x)) ? c : ''; };
export const showCode = (c: string) => c.replace(/(.{4})(?=.)/g, '$1-');
export function getLink(): Link | null { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } }
export function setLink(l: Link | null) { try { if (l) localStorage.setItem(KEY, JSON.stringify(l)); else localStorage.removeItem(KEY); } catch { /* blocked */ } }
const through = async (b: Blob, s: any) => new Uint8Array(await new Response(b.stream().pipeThrough(s)).arrayBuffer());
/** Packed to about a seventh. Browsers without compression send it plain. */
export async function pack(txt: string) { if (typeof CompressionStream === 'undefined') return '0' + txt; const u = await through(new Blob([txt]), new CompressionStream('gzip')); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return '1' + btoa(s); }
export async function unpack(d: string) { if (d[0] === '0') return d.slice(1); return new TextDecoder().decode(await through(new Blob([Uint8Array.from(atob(d.slice(1)), c => c.charCodeAt(0))]), new DecompressionStream('gzip'))); }
const url = (code: string, part = '') => `${CLOUD}/w/${code}${part}.json`;
async function get(u: string) { const r = await fetch(u, { cache: 'no-store', signal: AbortSignal.timeout(12e3) }); if (!r.ok) throw new Error('The sync service did not answer.'); return r.json(); }
/** The newest version number and who wrote it, without the world itself. */
export async function peek(code: string): Promise<{ n: number; m: About } | null> { const m = await get(url(code, '/m')); return m ? { n: m.n, m } : null; }
export async function pull(code: string): Promise<{ n: number; m: About; s: GState } | null> { const x = await get(url(code)); return x ? { n: x.n, m: x.m, s: validate(await unpack(x.d)) } : null; }
/** Stores version n. False: another device was faster. Throws without a connection. */
export async function push(code: string, n: number, m: About, txt: string): Promise<boolean> {
  const body = JSON.stringify({ n, m: { ...m, n }, d: await pack(txt) }), r = await fetch(url(code), { method: 'PUT', body, keepalive: body.length < 60e3, signal: AbortSignal.timeout(20e3) });
  if (r.ok) return true; if (r.status === 400 || r.status === 401 || r.status === 403) return false; throw new Error('The sync service did not answer.');
}

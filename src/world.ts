import { store } from './store'; import * as saves from './persistence'; import type { SaveMeta } from './persistence'; import type { Settings } from './sim/core';
/** Your one lasting world. It opens by itself, keeps itself, and is never replaced unless you ask for that in Settings. */
const ID = 'auto', EVERY = 25e3;
export const world: { state: 'loading' | 'new' | 'ready' | 'broken' | 'elsewhere'; why: string; away: { s: number; got: Record<string, number> } | null; kept: number } = { state: 'loading', why: '', away: null, kept: 0 };
const set = (x: Partial<typeof world>) => { Object.assign(world, x); store.bump(); };
/** Set by the sync, so that it hears about every save. */
export const after: { save: () => void } = { save: () => { } };
let busy: Promise<unknown> | null = null, at = -1, warned = false; const tab = Math.random().toString(36).slice(2); const talk = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('sovereign');
/** Writes the world down. Calls that overlap share one write. */
export async function keep(force = false): Promise<boolean> {
  const g = store.game; if (!g || world.state !== 'ready' || g.s.settings.mode === 'observer') return false; if (busy) { await busy; if (!force) return true; } if (!force && g.s.time === at) return true;
  at = g.s.time; const p = saves.save(ID, g, 'Your world').then(() => { world.kept = Date.now(); warned = false; return true; }, () => { if (!warned) { warned = true; store.toast('Your browser refuses to store the game. Private windows often do. Download a copy in Settings to be safe.', 'error'); } return false; }); busy = p; const ok = await p; busy = null; if (ok) after.save(); return ok;
}
export async function openWorld() {
  if (!talk) { /* very old browser: no check for a second tab */ } else { talk.onmessage = e => { if (e.data !== tab && world.state === 'ready') { store.paused = true; set({ state: 'elsewhere' }); } }; }
  addEventListener('visibilitychange', () => { if (document.hidden) void keep(); }); addEventListener('pagehide', () => { void keep(); }); setInterval(() => { void keep(); }, EVERY); void navigator.storage?.persist?.().catch(() => { });
  const l = (await saves.list()).sort((a, b) => (a.id === 'safe' ? 1 : 0) - (b.id === 'safe' ? 1 : 0) || b.when - a.when || (a.id === ID ? -1 : 1)); if (!l.length) return set({ state: 'new' });
  // The world is the save that was played last. An older autosave that would be written over is put aside first.
  for (const m of l) try { const s = await saves.read(m.id); if (m.id !== ID && l.some(x => x.id === ID)) await saves.copy(ID, 'old-' + Date.now(), 'An earlier world'); if (s.settings.mode === 'observer') continue; store.loadState(s); ready((Date.now() - m.when) / 1000); await saves.copy(m.id, 'safe', 'Your world at the last visit').catch(() => { }); return; } catch (e) { console.error(e); }
  set({ state: 'broken', why: 'None of the stored worlds could be read. They are still there.' });
}
function ready(gone = 0) { world.state = 'ready'; talk?.postMessage(tab); const g = store.game!, was = { ...g.player.res }; at = -1; if (gone > 300 && g.player.alive) { store.do({ c: 'away', s: Math.round(gone) }, true); const got: Record<string, number> = {}; for (const k in was) { const n = Math.floor(g.player.res[k as 'gold'] - was[k as 'gold']); if (n > 0) got[k] = n; } if (Object.keys(got).length) { world.away = { s: gone, got }; store.set({ modal: 'away' }); } } if (!g.player.alive) store.set({ modal: 'defeat' }); store.bump(); }
/** The first world, or a fresh one. What was there before is put aside, not deleted. */
export async function begin(s: Settings) { if (store.game && world.state === 'ready') { await keep(true); await saves.copy(ID, 'old-' + Date.now(), `${store.game.player.name}, year ${store.game.year()}`); } store.start(s); world.state = 'ready'; talk?.postMessage(tab); at = -1; await keep(true); }
export const earlier = async (): Promise<SaveMeta[]> => (await saves.list()).filter(m => m.id !== ID && m.id !== 'safe');
/** Goes back to a world that was put aside. The present one takes its place on the shelf. */
export async function goBack(id: string) { const s = await saves.read(id); await keep(true); await saves.copy(ID, 'old-' + Date.now(), store.game ? `${store.game.player.name}, year ${store.game.year()}` : 'An earlier world'); store.loadState(s); ready(); if (await keep(true)) await saves.remove(id); }
/** Shows a newer state of the same world, from another device. */
export async function swap(s: any, gone = 0) { const v = store.view, f = store.paused; store.loadState(s); ready(gone); if (f) store.paused = true; if (v !== 'menu' && v !== 'battle' && v !== 'city') store.view = v; at = store.game!.s.time; await saves.save(ID, store.game!, 'Your world').catch(() => { }); }
export async function bring(txt: string, gone = 0) { const s = saves.validate(txt); if (world.state === 'ready' && store.game) { await keep(true); await saves.copy(ID, 'old-' + Date.now(), `${store.game.player.name}, year ${store.game.year()}`); } store.loadState(s); ready(gone); await keep(true); }
/** Takes the world over from another tab: the newest state is read from storage first. */
export const here = () => location.reload();

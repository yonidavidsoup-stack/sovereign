import { store } from './store'; import * as saves from './persistence';
declare const __BUILD__: string;
/** Set when the site holds a newer build than the one that is running. */
export const fresh = { ready: false, off: false };
const EVERY = 4 * 60e3; let last = 0;
async function look() { if (fresh.ready || Date.now() - last < 30e3) return; last = Date.now(); try { const r = await fetch(`./version.json?t=${last}`, { cache: 'no-store' }); if (!r.ok) return; const v = await r.json(); if (typeof v?.build === 'string' && v.build !== __BUILD__) { fresh.ready = true; store.bump(); } } catch { /* offline, or a portal without the file */ } }
/** Asks the game's own server, and nobody else, whether a newer build is out. */
export function watchVersion() { if (import.meta.env.DEV) return; setTimeout(look, 5e3); setInterval(look, EVERY); addEventListener('visibilitychange', () => { if (!document.hidden) look(); }); }
/** Saves, then loads the new build. */
export async function update() { const g = store.game; if (g) try { await saves.save('auto', g); } catch { store.toast('The game could not be saved, so nothing was reloaded.', 'error'); return; } location.reload(); }

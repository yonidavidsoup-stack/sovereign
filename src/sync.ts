/** Keeps the world the same on every linked device: sends it while you play, fetches it when you come back. */
import { store } from './store'; import { bring, keep, swap, world } from './world'; import * as cloud from './cloud'; import { CLOUD, getLink, setLink, type About } from './cloud';
export const sync: { state: '' | 'ok' | 'offline'; at: number; /** Another device has played on. */ moved: About | null; /** A code from a scanned link, waiting for a yes. */ ask: string } = { state: '', at: 0, moved: null, ask: '' };
export const linked = () => CLOUD ? getLink() : null;
const about = (dev: string): About => { const g = store.game!; return { dev, at: Date.now(), civ: g.player.name, year: g.year() }; };
const put = (x: Partial<typeof sync>) => { Object.assign(sync, x); store.bump(); };
let line: Promise<unknown> = Promise.resolve();
/** One thing at a time, in order. */
const queue = <T>(f: () => Promise<T>): Promise<T> => { const p = line.then(f, f); line = p.catch(() => { }); return p; };
/** Called after every save on this device. */
export function changed() { const l = linked(); if (!l || sync.moved) return; if (!l.dirty) setLink({ ...l, dirty: true }); void tick(); }
/** Sends what is new here, or looks whether something is new elsewhere. */
export const tick = () => queue(async () => {
  const l = linked(); if (!l || sync.moved || world.state !== 'ready' || !store.game) return;
  try {
    if (l.dirty) { store.game.stale = true; const txt = JSON.stringify(store.game.s); setLink({ ...l, dirty: false }); let ok = false; try { ok = await cloud.push(l.code, l.n + 1, about(l.dev), txt); } catch (e) { setLink({ ...getLink()!, dirty: true }); throw e; } if (ok) { setLink({ ...getLink()!, n: l.n + 1 }); return put({ state: 'ok', at: Date.now() }); } setLink({ ...getLink()!, dirty: true }); }
    const p = await cloud.peek(l.code); if (p && p.n > l.n) { if (p.m.dev === l.dev) { setLink({ ...getLink()!, n: p.n }); return; } /* our own, whose answer got lost */ if (getLink()!.dirty) { store.paused = true; return put({ state: 'ok', moved: p.m }); } await load(l.code); return; } put({ state: 'ok', at: Date.now() });
  } catch { if (sync.state !== 'offline') put({ state: 'offline' }); }
});
async function load(code: string) { const r = await cloud.pull(code); if (!r) throw new Error('There is no world with this code.'); const l = getLink(); await swap(r.s, Math.max(0, (Date.now() - r.m.at) / 1000)); setLink({ code, n: r.n, dirty: false, dev: l?.dev || cloud.newCode() }); put({ state: 'ok', at: Date.now(), moved: null }); }
/** Starts sharing this world. Returns the code for the other device. */
export const share = () => queue(async () => { if (!await keep(true)) throw new Error('The game could not be saved.'); const code = cloud.newCode(), dev = cloud.newCode(); store.game!.stale = true; if (!await cloud.push(code, 1, about(dev), JSON.stringify(store.game!.s))) throw new Error('The sync service said no. Please try again later.'); setLink({ code, n: 1, dirty: false, dev }); put({ state: 'ok', at: Date.now(), moved: null }); return code; });
/** Opens the world of another device here. The one that was here is put aside. */
export const join = (code: string) => queue(async () => { const r = await cloud.pull(code); if (!r) throw new Error('There is no world with this code. Check the letters.'); setLink(null); await bring(JSON.stringify(r.s), Math.max(0, (Date.now() - r.m.at) / 1000)); setLink({ code, n: r.n, dirty: false, dev: cloud.newCode() }); put({ state: 'ok', at: Date.now(), moved: null, ask: '' }); });
export function unlink() { setLink(null); put({ state: '', moved: null }); }
/** Both devices went on separately. Take the other one's world (this one is put aside)... */
export const takeOther = () => queue(async () => { const l = getLink()!; const r = await cloud.pull(l.code); if (!r) throw new Error('The other world is gone.'); await bring(JSON.stringify(r.s), Math.max(0, (Date.now() - r.m.at) / 1000)); setLink({ ...l, n: r.n, dirty: false }); store.paused = false; put({ moved: null, state: 'ok', at: Date.now() }); });
/** ...or go on with this one everywhere. */
export async function keepThis() { const l = getLink()!, p = await cloud.peek(l.code); setLink({ ...l, n: p?.n ?? l.n, dirty: true }); store.paused = false; put({ moved: null }); await tick(); }
/** The device you open last is the one that counts: it fetches the newest state, then says that it goes on from there. Another one that is still running stops and asks. */
export async function claim() { await tick(); const l = linked(); if (l && !sync.moved && sync.state === 'ok') { setLink({ ...l, dirty: true }); await tick(); } }
/** Before the first picture: is there something newer than what is stored here? */
export async function atStart() {
  if (!CLOUD) return; const h = cloud.cleanCode(location.hash.slice(1)); if (h) { history.replaceState(null, '', location.pathname + location.search); if (h !== getLink()?.code) { if (world.state === 'new') { try { await join(h); } catch (e: any) { store.toast(e.message, 'error'); } } else put({ ask: h }); } }
  addEventListener('visibilitychange', () => { if (!document.hidden) void claim(); }); addEventListener('online', () => { void tick(); }); setInterval(() => { if (!document.hidden) void tick(); }, 20e3); await claim();
}

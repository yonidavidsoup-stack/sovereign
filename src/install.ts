import { store } from './store';
/** Installing the game as an app, and playing without a connection. Skipped inside a portal's frame. */
let ask: any = null; const ios = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1; export const isIos = ios; const framed = () => { try { return self !== top; } catch { return true; } };
export const isApp = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches && !document.fullscreenElement || !!(navigator as any).standalone;
export const canInstall = () => !framed() && (!!ask || ios());
export async function install() { if (ask) { const a = ask; ask = null; await a.prompt(); store.bump(); } else store.toast('Press the Share button of your browser, then "Add to Home Screen".', 'goal'); }
export function setupInstall() {
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; store.bump(); }); addEventListener('appinstalled', () => { ask = null; store.bump(); });
  if (!import.meta.env.DEV && !framed() && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => { /* the game works without it */ });
}

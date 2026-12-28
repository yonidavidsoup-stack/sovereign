/** Seam for game portals (Poki, CrazyGames, itch.io). Every method is safe to call when no portal SDK is present.
 *  To ship on Poki: load their SDK script in index.html and set window.PokiSDK; nothing else in the game needs to change. */
const sdk = () => (globalThis as any).PokiSDK;
export const portal = { init: async () => { try { await sdk()?.init?.(); } catch { /* ad blockers make init reject; the game still runs */ } }, loaded: () => sdk()?.gameLoadingFinished?.(), gameplayStart: () => sdk()?.gameplayStart?.(), gameplayStop: () => sdk()?.gameplayStop?.() };

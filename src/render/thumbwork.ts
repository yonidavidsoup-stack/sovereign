/** Draws icons and portraits away from the game itself, so that the map never stops for them, and keeps them on the device until the next version. */
import { draw } from './thumbs'; import { tDet, tWav } from './detail';
declare const __BUILD__: string;
const NAME = 'sov-pictures-' + __BUILD__; let store: Cache | null = null;
const ready = (async () => { try { for (const k of await caches.keys()) if (k.startsWith('sov-pictures-') && k !== NAME) await caches.delete(k); store = await caches.open(NAME); } catch { /* private window: drawn again next time */ } })();
interface Ask { k: string; id: string; tint: string; size: number }
/* small icons first: they are quick, and they are on every screen */
const line: Ask[] = []; let busy = false;
async function go() { if (busy) return; busy = true; while (line.length) { const i = line.findIndex(a => a.id.startsWith('p:')); await one(line.splice(Math.max(0, i), 1)[0]); await new Promise(r => setTimeout(r)); } busy = false; }
async function one({ k, id, tint, size }: Ask) {
  await ready; const key = './picture?' + encodeURIComponent(k); let b: Blob | null = null;
  try { const hit = await store?.match(key); if (hit) b = await hit.blob(); } catch { /* drawn again */ }
  if (!b) { try { b = await (draw(id, tint, size) as OffscreenCanvas).convertToBlob({ type: 'image/png' }); void store?.put(key, new Response(b)).catch(() => { /* full */ }); } catch { b = null; } }
  postMessage({ k, b });
}
/** The fine detail of ground and water, for the game itself and for the pictures drawn here. */
async function detail() {
  await ready; const got = async (n: string) => { try { const r = await store?.match('./picture?' + n); return r ? new Uint8Array(await r.arrayBuffer()) : null; } catch { return null; } }, det = await got('det'), wav = await got('wav');
  const D = det || new Uint8Array(tDet().image.data as any), V = wav || new Uint8Array(tWav().image.data as any); if (!det || !wav) { void store?.put('./picture?det', new Response(D as any)).catch(() => { /* full */ }); void store?.put('./picture?wav', new Response(V as any)).catch(() => { /* full */ }); } postMessage({ det: D, wav: V });
}
onmessage = e => { if (e.data.detail) { void detail(); return; } line.push(e.data); void go(); };

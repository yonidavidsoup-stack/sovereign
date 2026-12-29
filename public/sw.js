/* Keeps the game playable without a connection. The page itself is asked for from the network first, so that a new version always wins; files with a fingerprint in their name never change and come from the cache. */
const C = 'sovereign-1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(first().catch(() => { /* next visit */ })); });
/* The first visit already stores everything, so that the second one needs no connection. */
async function first() {
  const c = await caches.open(C), res = await fetch('./', { cache: 'no-cache' }); if (!res.ok) return; const page = await res.clone().text(); await c.put('./', res); const names = t => [...new Set(t.match(/assets\/[\w.-]+/g) || [])];
  for (const n of names(page)) { const f = await fetch('./' + n); if (!f.ok) continue; if (n.endsWith('.css')) for (const m of (await f.clone().text()).matchAll(/url\(["']?(?:\.\/)?([\w.-]+\.woff2)/g)) await c.add('./assets/' + m[1]).catch(() => {}); await c.put('./' + n, f); }
}
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('version.json')) return;
  const keep = async res => { if (res.ok) { const c = await caches.open(C); await c.put(r, res.clone()); } return res; };
  if (u.pathname.includes('/assets/')) e.respondWith(caches.match(r).then(x => x || fetch(r).then(keep)));
  else e.respondWith(fetch(r).then(async res => { await keep(res); if (r.mode === 'navigate' && res.ok) void tidy(res.clone()); return res; }).catch(() => caches.match(r, { ignoreSearch: true }).then(x => x || Response.error())));
});
/* Files that the new page no longer names are thrown away, apart from fonts and other files that styles ask for. */
async function tidy(res) { const t = await res.text(), c = await caches.open(C); for (const k of await c.keys()) { const n = k.url.split('/').pop(); if (/\/assets\/index-.*\.(js|css)$/.test(k.url) && !t.includes(n)) await c.delete(k); } }

/** A stand-in for the online storage, with the same rules as docs/sync-rules.json. For tests only. */
import http from 'http';
export function serve(port: number) { const db = new Map<string, any>(); let off = false; const s = http.createServer((q, a) => {
  const h = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET,PUT,OPTIONS', 'access-control-allow-headers': '*', 'content-type': 'application/json' }, end = (c: number, x: unknown) => { a.writeHead(c, h); a.end(JSON.stringify(x)); };
  if (q.method === 'OPTIONS') return end(200, null); if (off) return end(503, null); const m = /^\/w\/([^/]+?)(\/m)?\.json$/.exec(q.url!); if (!m || m[1].length !== 12) return end(401, { error: 'Permission denied' }); if (q.method === 'GET') { const v = db.get(m[1]) ?? null; return end(200, m[2] ? v?.m ?? null : v); }
  let b = ''; q.on('data', c => b += c); q.on('end', () => { const v = JSON.parse(b), old = db.get(m[1]); if (v?.n !== (old ? old.n + 1 : 1) || v.m?.n !== v.n || typeof v.d !== 'string' || v.d.length >= 600000) return end(401, { error: 'Permission denied' }); db.set(m[1], v); end(200, v); });
}).listen(port); return { db, close: () => s.close(), set off(v: boolean) { off = v; } }; }
if (process.argv[1]?.endsWith('syncserver.ts')) { serve(+(process.argv[2] || 5199)); console.log('ready'); }

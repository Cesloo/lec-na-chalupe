// Uloží hru do prohlížeče: soubory mají v adrese otisk obsahu, po nové verzi se stáhnou jen ty změněné
const K = 'lec-soubory';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // stránka: nejdřív ze sítě, bez připojení ta uložená
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(K).then(q => q.put('stranka', c))); } return r; }).catch(async () => (await (await caches.open(K)).match('stranka')) || Response.error())); return; }
  if (!/^\?[0-9a-f]{8}$/.test(u.search)) return;
  e.respondWith(caches.open(K).then(async q => { const m = await q.match(e.request.url); if (m) return m; const r = await fetch(e.request); if (r.ok && r.status === 200) e.waitUntil(q.put(e.request.url, r.clone())); return r; }));
});
// stránka po načtení pošle seznam platných souborů, staré verze se smažou
self.addEventListener('message', e => { const P = e.data?.platne; if (!P) return; const S = new Set(P.map(f => new URL(f, registration.scope).href)); e.waitUntil(caches.open(K).then(async q => { for (const r of await q.keys()) if (/\?[0-9a-f]{8}$/.test(r.url) && !S.has(r.url)) await q.delete(r); for (const f of S) if (!await q.match(f)) { const r = await fetch(f).catch(() => null); if (r && r.ok) await q.put(f, r); } })); });

// Idikkalam service worker: always the newest version when online, saved copy when offline.
// When a new version is published it takes over at once and reloads open pages, so nobody stays on an old copy.
const CACHE = 'idikkalam-1b3286caa9';
self.addEventListener('install', e => { e.waitUntil((async () => {
  if (self.registration.active) { const f = await caches.open('idikkalam-flags'); await f.put('updating', new Response('1')); }
  await self.skipWaiting(); })()); });
self.addEventListener('activate', e => { e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE && k !== 'idikkalam-flags') await caches.delete(k);
  await self.clients.claim();
  const f = await caches.open('idikkalam-flags'), up = await f.match('updating'); await f.delete('updating');
  if (up) for (const c of await self.clients.matchAll({ type: 'window' })) { try { c.navigate(c.url); } catch (err) {} }
})()); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const fresh = e.request.mode === 'navigate' || /\.(html|json|webmanifest)$|\/$/.test(u.pathname);
  e.respondWith(fetch(fresh ? new Request(u.href, { cache: 'no-cache' }) : e.request)
    .then(r => { if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
});

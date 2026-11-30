// Offline cache + "no data leaves this PC" guard.
const VERSION = '18341d021465';
const CACHE = 'sdw-app-' + VERSION;
const FILES = ["./","app.css","app.js","duckdb/duckdb-browser-eh.worker.js","duckdb/duckdb-eh.wasm","duckdb/ext/v1.4.3/wasm_eh/json.duckdb_extension.wasm","duckdb/ext/v1.4.3/wasm_eh/parquet.duckdb_extension.wasm","icon-192.png","icon-512.png","manifest.webmanifest","xlsx-worker.js"];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('sdw-app-') && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // Block every request to another site, from the page and from its workers.
  if (url.origin !== self.location.origin) {
    event.respondWith(Response.error());
    return;
  }
  if (event.request.method !== 'GET') return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(event.request, { ignoreSearch: true });
    if (hit) return hit;
    try {
      return await fetch(event.request);
    } catch (err) {
      const scope = new URL(self.registration.scope);
      if (event.request.mode === 'navigate' && url.pathname === scope.pathname) {
        const page = await cache.match('./');
        if (page) return page;
      }
      throw err;
    }
  })());
});

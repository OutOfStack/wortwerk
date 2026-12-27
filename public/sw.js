// Offline copy of the app. Online visits always fetch first, so a deploy is live on the next load;
// the cache only answers when the network fails. Progress API calls pass straight through:
// app.js keeps signed-in progress on the device and syncs it when the connection returns.
// ponytail: superseded /_next/static/ files stay cached; prune them if storage ever matters.
const CACHE = 'wortwerk-offline';
const FONT_FILES = 'https://fonts.gstatic.com';
const CACHED_ORIGINS = [location.origin, 'https://fonts.googleapis.com', FONT_FILES];
const cacheable = url => CACHED_ORIGINS.includes(url.origin) && !(url.origin === location.origin && url.pathname.startsWith('/api/'));

self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const { request } = event, url = new URL(request.url);
  if (request.method === 'GET' && cacheable(url)) event.respondWith(respond(event, request, url));
});
// Cache the first page before optional downloads. Older pages send just the URL array.
self.addEventListener('message', event => {
  const { shell, media = [] } = Array.isArray(event.data) ? { shell: event.data } : event.data || {};
  if (!Array.isArray(shell) || !Array.isArray(media)) return;
  const urls = paths => paths.map(path => new URL(path, location.origin)).filter(cacheable);
  event.waitUntil(caches.open(CACHE).then(async cache => {
    await Promise.allSettled(urls(shell).map(url => cache.add(url)));
    if (!media.length) return;
    const cached = new Set((await cache.keys()).map(request => request.url));
    const pending = urls(media).filter(url => !cached.has(url.href));
    // A slow file occupies one slot without blocking the rest of the queue.
    await Promise.all(Array.from({ length: 8 }, async () => {
      while (pending.length) await cache.add(pending.shift()).catch(() => {});
    }));
  }));
});

async function respond(event, request, url) {
  const cache = await caches.open(CACHE);
  // Font file URLs are versioned, so a cached copy never goes stale.
  if (url.origin === FONT_FILES) { const hit = await cache.match(request); if (hit) return hit; }
  try {
    const response = await fetch(request);
    if (response.ok && response.status !== 206) event.waitUntil(cache.put(request, response.clone()));
    return response;
  } catch (error) {
    // The first visit caches URLs with cache.add(). Browser preloads can send a different
    // Origin header on reload. Only same-origin static files have identical content across origins.
    const asset = url.origin === location.origin && /\.(?:js|css|svg|png|mp3)$/.test(url.pathname);
    const hit = await cache.match(request) || (asset && await cache.match(request, { ignoreVary: true }))
      || (request.mode === 'navigate' && await cache.match('/'));
    if (hit) return hit;
    throw error;
  }
}

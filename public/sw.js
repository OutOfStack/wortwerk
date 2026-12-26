// Offline copy of the app. Online visits always fetch first, so a deploy is live on the next load;
// the cache only answers when the network fails. Progress API calls pass straight through:
// app.js keeps signed-in progress on the device and syncs it when the connection returns.
// ponytail: superseded /_next/static/ files stay cached; prune them if storage ever matters.
const CACHE = 'wortwerk-offline';
const FONT_FILES = 'https://fonts.gstatic.com';
const CACHED_ORIGINS = [location.origin, 'https://fonts.googleapis.com', FONT_FILES];
const cacheable = url => CACHED_ORIGINS.includes(url.origin) && !(url.origin === location.origin && url.pathname.startsWith('/api/'));

self.addEventListener('install', event => {
  self.skipWaiting();
  // Media requests often fetch only a byte range. Cache each complete clip independently.
  const clips = Array.from({ length: 50 }, (_, i) => `/audio/${i < 6 ? 'cafe' : 'listen'}-${i + 1}.mp3`);
  event.waitUntil(caches.open(CACHE).then(cache => Promise.allSettled(clips.map(url => cache.add(url)))));
});
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const { request } = event, url = new URL(request.url);
  if (request.method === 'GET' && cacheable(url)) event.respondWith(respond(event, request, url));
});
// app.js sends the files its first visit loaded before this worker was running.
self.addEventListener('message', event => {
  if (!Array.isArray(event.data)) return;
  const urls = event.data.map(value => new URL(value, location.origin)).filter(cacheable);
  event.waitUntil(caches.open(CACHE).then(cache => Promise.all(urls.map(url => cache.add(url).catch(() => {})))));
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
    const hit = await cache.match(request) || (request.mode === 'navigate' && await cache.match('/'));
    if (hit) return hit;
    throw error;
  }
}

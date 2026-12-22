// Lets the app open with no signal. Always tries the network first, so an
// update shows up straight away. Never touches GitHub's API or the log.
const CACHE = 'nine-lochs';

const SHELL = ['./', 'css/app.css', 'js/app.js', 'js/challenge.js', 'js/store.js', 'js/scene.js', 'js/lochs.js', 'js/finds.js', 'js/weather.js',
  'fonts/cabin.woff2', 'fonts/league-spartan.woff2', 'manifest.webmanifest'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
});
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const fresh = await fetch(request, { signal: AbortSignal.timeout(4000) });
      if (fresh.ok) event.waitUntil(cache.put(request, fresh.clone()));
      return fresh;
    } catch (error) {
      const kept = await cache.match(request, { ignoreSearch: true });
      if (kept) return kept;
      throw error;
    }
  })());
});

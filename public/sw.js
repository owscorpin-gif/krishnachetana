const CACHE_NAME = 'krishna-chetana-v3';
const ASSETS_TO_CACHE = [
  '/manifest.json',
  '/logo.png'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    Promise.all([
      self.clients.claim(),
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME) {
              return caches.delete(cacheName);
            }
          })
        );
      })
    ])
  );
});

self.addEventListener('fetch', (event) => {
  // Only handle GET requests
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // 1. SKIP caching for API calls, Supabase, and Next.js internal data
  // These should always come from the network to ensure data freshness.
  if (
    url.hostname.includes('supabase.co') || 
    url.pathname.startsWith('/api/') || 
    url.pathname.startsWith('/_next/data/') ||
    url.pathname.includes('chrome-extension')
  ) {
    return;
  }

  // 2. Network-First strategy for everything else
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // If it's a valid response for a non-API asset, cache it for offline use
        if (response && response.status === 200 && response.type === 'basic') {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return response;
      })
      .catch(() => {
        // If network fails, fall back to cache
        return caches.match(event.request);
      })
  );
});

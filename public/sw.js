const CACHE_NAME = 'uj-ai-shell-v7-static-allowlist';
const APP_SHELL = [
  '/',
  '/index.html',
  '/app.css',
  '/app.js',
  '/uj-avatar.js',
  '/uj-background.js',
  '/jarvis-voice.js',
  '/file_000000003c9c8211894f36c6a489dae1.png',
  '/manifest.webmanifest',
  '/icon.svg',
  '/icon-192.png',
  '/icon-512.png'
];
const APP_SHELL_PATHS = new Set(APP_SHELL);

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);

  // Only cache the fixed, versioned app shell. Authenticated API calls,
  // account routes, query-string URLs and third-party requests stay network-only.
  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api/') ||
    url.search ||
    !APP_SHELL_PATHS.has(url.pathname)
  ) return;

  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response.ok && response.type !== 'opaque') {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(request, copy)));
      }
      return response;
    } catch {
      const cached = await caches.match(request);
      if (cached) return cached;

      // Only navigations may fall back to the app shell. Returning HTML for a
      // missing JS/CSS/image request causes misleading MIME and runtime errors.
      if (request.mode === 'navigate') {
        const shell = await caches.match('/index.html');
        if (shell) return shell;
      }
      return Response.error();
    }
  })());
});

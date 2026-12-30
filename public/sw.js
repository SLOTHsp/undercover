// Réseau d’abord, copie locale en secours : le mode un téléphone marche hors ligne.
const CACHE = 'undercover-v11';
const FILES = [
  './', 'index.html', 'styles.css', 'fonts.css', 'manifest.webmanifest', 'icons/icon.svg',
  'js/app.js', 'js/dom.js', 'js/components.js', 'js/solo.js', 'js/multi.js', 'js/effects.js', 'js/timer.js', 'js/awake.js',
  'shared/game.js', 'shared/questions.js',
  ...['bodoni-moda-latin-400-normal', 'bodoni-moda-latin-400-italic', 'bodoni-moda-latin-500-normal',
    'instrument-sans-latin-400-normal', 'instrument-sans-latin-500-normal', 'instrument-sans-latin-600-normal',
  ].map((name) => `fonts/${name}.woff2`),
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith('/socket.io') || url.pathname === '/healthz') return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((c) => c.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true })),
  );
});

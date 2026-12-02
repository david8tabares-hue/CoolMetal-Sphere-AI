/* =========================================================================
   RAZONA STEM — sw.js (v1.4)
   Service worker: guarda todo el juego en caché la primera vez para que
   funcione sin conexión (laboratorios con mala red). Al publicar una
   versión nueva, cambia VERSION y el navegador descarga la nueva copia.
   ========================================================================= */
var VERSION = 'razona-stem-2.8.0';
var FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/accessibility.css',
  'css/animations.css',
  'css/main.css',
  'css/responsive.css',
  'css/variables.css',
  'js/achievements.js',
  'js/animations.js',
  'js/audio.js',
  'js/characters.js',
  'js/config.js',
  'js/game-state.js',
  'js/interactions.js',
  'js/main.js',
  'js/question-bank.js',
  'js/results.js',
  'js/scenes.js',
  'js/scoring.js',
  'js/short-steps.js',
  'js/spells.js',
  'js/storage.js',
  'js/timer.js',
  'js/villains.js',
  'js/world.js',
  'js/epic.js',
  'js/buddies.js',
  'js/cameos.js',
  'assets/og-image.jpg',
  'assets/icons/favicon.svg',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/logo.svg',
  'assets/fonts/fredoka-latin-600-normal.woff2',
  'assets/fonts/fredoka-latin-700-normal.woff2',
  'assets/fonts/nunito-latin-400-normal.woff2',
  'assets/fonts/nunito-latin-700-normal.woff2'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

/* v1.9: primero la red (siempre la versión más reciente) y se guarda una
   copia; la caché solo se usa sin conexión. */
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(fetch(req).then(function (res) {
    if (res && res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      if (req.mode === 'navigate') return caches.match('index.html');
      return Response.error();
    });
  }));
});

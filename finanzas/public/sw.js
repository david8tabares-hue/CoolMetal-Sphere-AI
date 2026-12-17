/* Service worker: hace la app instalable y abre rápido desde la pantalla de inicio.
   - Archivos de la interfaz: primero la red (siempre la última versión) y, sin conexión, la copia guardada.
   - /api (tus datos) NUNCA se guarda en caché: siempre se lee de la base de datos. */
const CACHE = 'mis-finanzas-v1';
const SHELL = [
  '/', '/index.html', '/styles.css', '/app.js', '/theme.js', '/vendor/chart.umd.min.js',
  '/manifest.webmanifest', '/icons/icon-192.png', '/icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request).then((hit) => hit || caches.match('/index.html'))),
  );
});

// Journal – Service Worker: macht die App offline nutzbar.
const VERSION = 'journal-v147';
// Stile und Skripte tragen die Versionsnummer im Namen (index.html: styles.css?v=NN, js/*.js?v=NN) – so passen Seite,
// Stile und Skripte immer zusammen, auch wenn GitHub Pages einzelne Dateien noch bis zu 10 Minuten zwischenspeichert
// (vorher konnte eine alte Seite mit neuen Stilen zusammenkommen).
const V = VERSION.split('-v').pop(),
  VQ = (f) => (/^(styles\.css|js\/.+\.js)$/.test(f) ? f + '?v=' + V : f);
const SHELL = [
  './',
  'index.html',
  'styles.css',
  'js/core.js',
  'js/home.js',
  'js/calendar.js',
  'js/side.js',
  'js/entry.js',
  'js/save.js',
  'js/nav.js',
  'js/ui.js',
  'js/gestures.js',
  'js/band.js',
  'js/io.js',
  'js/sync.js',
  'js/start.js',
  'js/intro.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  'icons/icon-maskable-512.png',
  'impulse.json',
  'fonts/fonts.css',
  'fonts/instrument-serif-latin-400-italic.woff2',
  'fonts/instrument-serif-latin-400-normal.woff2',
  'fonts/newsreader-latin-opsz-italic.woff2',
  'fonts/newsreader-latin-opsz-normal.woff2'
];

self.addEventListener('install', (e) => {
  // reload: nie eine alte Fassung aus dem HTTP-Zwischenspeicher übernehmen
  e.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.addAll(SHELL.map((f) => new Request(VQ(f), { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Seite selbst: erst Netz (für Updates); antwortet es nicht binnen 2,5 s, kommt der Cache
  if (req.mode === 'navigate') {
    // no-cache: immer beim Server nachfragen (ETag), nie eine 10 Minuten alte Seite
    const net = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then((res) => {
      const ct = res.headers.get('content-type') || '';
      if (res.ok && res.type === 'basic' && new URL(res.url).origin === location.origin && ct.includes('text/html')) {
        const copy = res.clone();
        caches
          .open(VERSION)
          .then((c) => c.put('index.html', copy))
          .catch(() => {});
      }
      return res;
    });
    const cached = () => caches.match('index.html');
    const timer = new Promise((resolve) => setTimeout(() => resolve(null), 2500));
    e.respondWith(
      Promise.race([net.catch(() => null), timer])
        .then(async (res) => (res && res.ok ? res : (await cached()) || res || net))
        .catch(async () => (await cached()) || Response.error())
    );
    e.waitUntil(net.catch(() => {}));
    return;
  }

  // Eigene Dateien: aus dem Cache, im Hintergrund auffrischen (nur erfolgreiche Antworten)
  if (url.origin === location.origin) {
    e.respondWith(
      caches.open(VERSION).then(async (c) => {
        const hit = await c.match(req);
        // no-cache: immer beim Server nachfragen (ETag), nie eine 10 Minuten alte Datei aus dem HTTP-Zwischenspeicher
        const net = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })
          .then((res) => {
            if (res && res.ok) c.put(req, res.clone());
            return res;
          })
          .catch(() => hit);
        return hit || net;
      })
    );
  }
});

/* أطلال — service worker: offline after first load (web preview only; the APK bundles everything) */
const CACHE = 'atlal-v3.1';
const ASSETS = [
  './', './index.html', './css/app.css',
  './js/app.js', './js/data.js', './js/prosody.js', './js/places.js',
  './img/card-bg.jpg',
  './fonts/ScheherazadeNew-Regular.ttf', './fonts/ScheherazadeNew-Bold.ttf',
  './fonts/ArefRuqaa-Regular.ttf', './fonts/ArefRuqaa-Bold.ttf',
  './fonts/Amiri-Regular.ttf', './fonts/Amiri-Bold.ttf',
  './fonts/NotoKufiArabic[wght].ttf',
  './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});

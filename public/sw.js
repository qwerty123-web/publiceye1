/* Keeps the app's own files so it opens without internet. The network always comes first, so a new version is never held back.
   Rides, complaints and every other answer from the server are never kept here. */
'use strict';
const BOX = 'public-eye-9', FILES = ['./', 'style.css', 'places.js', 'pois.js', 'roads.js', 'core.js', 'seed.js', 'kannada.js', 'ui.js', 'device.js', 'passenger.js', 'driver.js', 'police.js', 'features.js', 'call.js', 'hire.js', 'tour.js', 'main.js', 'icon.svg', 'icon-192.png', 'app.webmanifest', 'vendor/leaflet.js', 'vendor/leaflet.css', 'vendor/qrcode.js', 'vendor/jsQR.js', 'vendor/sql-wasm.js', 'vendor/sql-wasm.wasm'];
self.addEventListener('install', e => { e.waitUntil(caches.open(BOX).then(c => Promise.allSettled(FILES.map(f => c.add(f)))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('public-eye-') && k !== BOX).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok && r.status === 200) { const copy = r.clone(); e.waitUntil(caches.open(BOX).then(c => c.put(e.request, copy)).catch(() => { })); } return r; })
    .catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await caches.match('./')) || Response.error()));
});

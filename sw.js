/* Chipline service worker: the game opens offline (against the computer and pass-and-play). */
var CACHE = 'chipline-v1';
var CORE = ['/', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/icon.svg', '/favicon.ico'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('chipline-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return; // online play goes straight to the network
  var key = url.origin + url.pathname; // invite links and ?source= share one saved copy
  function save(res) { if (res.ok && !res.redirected) { var copy = res.clone(); e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(key, copy); })); } return res; }
  if (req.mode === 'navigate') {
    // Pages: newest version when online, saved copy when offline.
    e.respondWith(fetch(req).then(save).catch(function () { return caches.match(key).then(function (r) { return r || caches.match('/'); }); }));
    return;
  }
  if (CORE.indexOf(url.pathname) < 1) return;
  e.respondWith(fetch(req).then(save).catch(function () { return caches.match(key).then(function (r) { return r || Response.error(); }); }));
});

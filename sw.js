/* Afro Vibe app-shell service worker */
var CACHE = 'afro-vibe-v21-shell';
var SHELL = ['/app/', '/app/index.html', '/app/av-cloud.js', '/app/av-welcome.js', '/app/av-calls.js', '/app/av-v12.js', '/app/av-africa-data.js', '/app/av-africa.js', '/app/vendor/supabase-js.js', '/offline.html', '/manifest.webmanifest', '/icon.svg', '/icon-192.png', '/icon-512.png', '/icon-180.png', '/icon-sos-192.png'];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) { return cache.addAll(SHELL); }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf('/img/') === 0) return;
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) {
          return hit || caches.match('/offline.html') || caches.match('/app/index.html');
        });
      })
    );
    return;
  }
  event.respondWith(
    caches.match(req).then(function (hit) { return hit || fetch(req); })
  );
});

self.addEventListener('push', function (event) {
  var data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) {
    try { data = { title: 'Afro Vibe', body: event.data ? event.data.text() : '' }; } catch (e2) { data = {}; }
  }
  var title = data.title || 'Afro Vibe';
  var opts = {
    body: data.body || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    data: data.data || data
  };
  event.waitUntil(self.registration.showNotification(title, opts));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var data = (event.notification && event.notification.data) || {};
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if (c.url && c.url.indexOf(self.registration.scope) === 0) {
          c.postMessage({ type: 'vc-open', data: data });
          if (c.focus) return c.focus();
        }
      }
      var q = [];
      if (data.screen) q.push('open=' + encodeURIComponent(data.screen));
      if (data.groupId) q.push('group=' + encodeURIComponent(data.groupId));
      if (data.chat) q.push('chat=' + encodeURIComponent(data.chat));
      if (data.eventId) q.push('event=' + encodeURIComponent(data.eventId));
      var url = '/app/' + (q.length ? '#' + q.join('&') : '');
      return self.clients.openWindow(url);
    })
  );
});

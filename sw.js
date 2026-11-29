const CACHE_NAME = 'shiksha-aps-v7.1';
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './logo.png'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS).catch(() => {}))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.map((k) => k !== CACHE_NAME && caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  const payload = event && event.data;
  if (!payload || payload.type !== 'SHOW_NOTIFICATION') return;
  const title = payload.title || 'SHIKSHA Coaching Institute';
  const options = {
    body: payload.body || 'New update on SHIKSHA ERP.',
    icon: './logo.png',
    badge: './logo.png',
    tag: payload.tag || 'shiksha-erp-alert',
    renotify: true,
    vibrate: [200, 100, 200]
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('push', (event) => {
  let data = {
    title: 'SHIKSHA Coaching Institute',
    body: 'New update available in SHIKSHA ERP.',
    tag: 'shiksha-push'
  };
  try {
    if (event.data) {
      const parsed = event.data.json();
      data = {
        title: parsed.title || data.title,
        body: parsed.body || data.body,
        tag: parsed.tag || data.tag
      };
    }
  } catch (_) {
    if (event.data && event.data.text) {
      data.body = event.data.text();
    }
  }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: './logo.png',
      badge: './logo.png',
      tag: data.tag,
      renotify: true,
      vibrate: [200, 100, 200]
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow('./index.html');
      }
    })
  );
});

self.addEventListener('fetch', (event) => {
  const reqUrl = new URL(event.request.url);
  if (
    event.request.method !== 'GET' ||
    reqUrl.hostname.includes('script.google.com') ||
    reqUrl.hostname.includes('script.googleusercontent.com') ||
    reqUrl.hostname.includes('firebasedatabase.app') ||
    reqUrl.hostname.includes('api.ocr.space') ||
    reqUrl.hostname.includes('generativelanguage.googleapis.com')
  ) {
    return;
  }

  if (reqUrl.origin === self.location.origin) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          return res;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});

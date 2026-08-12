self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/app';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }

      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    }),
  );
});

self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload = {};
  try {
    payload = event.data.json();
  } catch {
    payload = { data: { body: event.data.text() } };
  }

  const title = payload.notification?.title || payload.data?.title || 'CareLoop';
  const body = payload.notification?.body || payload.data?.body || 'You have a new CareLoop update.';
  const url = payload.data?.url || '/app';

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/careloop-logo.svg',
      badge: '/careloop-logo.svg',
      data: { url },
      tag: payload.data?.tag || 'careloop-update',
    }),
  );
});

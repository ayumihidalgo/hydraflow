const CHANNEL_NAME = 'hydraflow-channel';
const channel = 'BroadcastChannel' in self ? new BroadcastChannel(CHANNEL_NAME) : null;

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

async function notifyClients(payload) {
  if (channel) {
    channel.postMessage(payload);
  }

  const clientList = await clients.matchAll({
    type: 'window',
    includeUncontrolled: true
  });

  for (const client of clientList) {
    client.postMessage(payload);
  }

  return clientList;
}

self.addEventListener('notificationclick', (event) => {
  const action = event.action;
  const notificationData = event.notification?.data || {};
  event.notification.close();

  event.waitUntil((async () => {
    if (action === 'drink') {
      await notifyClients({
        type: 'LOG_WATER',
        delta: notificationData.delta || 1,
        source: 'notification'
      });
      return;
    }

    if (action === 'snooze') {
      await notifyClients({
        type: 'SNOOZE_REMINDER',
        minutes: 5,
        source: 'notification'
      });
      return;
    }

    const clientList = await clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    });

    for (const client of clientList) {
      if ('focus' in client) {
        await client.focus();
        client.postMessage({ type: 'TRIGGER_POPUP' });
        if (channel) channel.postMessage({ type: 'TRIGGER_POPUP' });
        return;
      }
    }

    if (clients.openWindow) {
      const opened = await clients.openWindow('/?popup=1');
      if (opened) {
        setTimeout(() => {
          opened.postMessage({ type: 'TRIGGER_POPUP' });
          if (channel) channel.postMessage({ type: 'TRIGGER_POPUP' });
        }, 1200);
      }
    }
  })());
});

self.addEventListener('notificationclose', (event) => {
  event.waitUntil(
    notifyClients({
      type: 'NOTIFICATION_DISMISSED',
      tag: event.notification?.tag || 'hydraflow-reminder'
    })
  );
});
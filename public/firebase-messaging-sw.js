/* eslint-disable no-undef */
importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-messaging-compat.js');

// Note: Files in /public are static. You must manually update these placeholders
// with your actual Firebase config values for background notifications to work.
firebase.initializeApp({
  apiKey: 'YOUR_FIREBASE_API_KEY',
  authDomain: 'nvxo-spaces-92ab0.firebaseapp.com',
  projectId: 'nvxo-spaces-92ab0',
  storageBucket: 'nvxo-spaces-92ab0.firebasestorage.app',
  messagingSenderId: '632374357439',
  appId: 'YOUR_FIREBASE_APP_ID',
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[SW] Received background message:', payload);
  const { title, body } = payload.notification || {};
  const data = payload.data || {};
  
  if (title) {
    const isCall = data.type === 'incoming_call';
    self.registration.showNotification(title, {
      body: body || '',
      icon: '/placeholder.svg',
      tag: isCall ? 'incoming-call' : 'message',
      requireInteraction: isCall,
      data: data,
    });
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(self.location.origin)) {
          return client.focus();
        }
      }
      return clients.openWindow('/');
    })
  );
});

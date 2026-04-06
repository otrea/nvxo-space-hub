/* eslint-disable no-undef */
importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'placeholder-api-key',
  authDomain: 'nvxo-spaces-92ab0.firebaseapp.com',
  projectId: 'nvxo-spaces-92ab0',
  storageBucket: 'nvxo-spaces-92ab0.firebasestorage.app',
  messagingSenderId: '632374357439',
  appId: '1:632374357439:web:placeholder',
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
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

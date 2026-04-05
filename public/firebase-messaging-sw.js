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
  if (title) {
    self.registration.showNotification(title, {
      body: body || '',
      icon: '/placeholder.svg',
    });
  }
});

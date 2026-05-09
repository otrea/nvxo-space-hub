import { initializeApp } from 'firebase/app';
import { getMessaging, getToken, onMessage, type Messaging } from 'firebase/messaging';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'nvxo-spaces-92ab0.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'nvxo-spaces-92ab0',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'nvxo-spaces-92ab0.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_SENDER_ID || '632374357439',
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

if (!firebaseConfig.apiKey || !firebaseConfig.appId) {
  console.error('[Firebase] Missing API Key or App ID. Push notifications will not work.');
}

const app = initializeApp(firebaseConfig);

let messaging: Messaging | null = null;

export function getMessagingInstance(): Messaging | null {
  if (!('Notification' in window) || !('serviceWorker' in navigator)) {
    console.warn('Push notifications not supported in this browser');
    return null;
  }
  if (!messaging) {
    messaging = getMessaging(app);
  }
  return messaging;
}

export { getToken, onMessage };

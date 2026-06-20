import { useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { getMessagingInstance, getToken, onMessage } from '@/lib/firebase';
import { toast } from 'sonner';

export function usePushNotifications(userId: string | undefined) {
  const registered = useRef(false);

  useEffect(() => {
    if (!userId || registered.current) return;

    const setup = async () => {
      console.log('[Push] Starting push notification setup for user:', userId);
      try {
        if (!('Notification' in window) || !('serviceWorker' in navigator)) {
          console.warn('[Push] Notifications or Service Workers not supported');
          return;
        }

        console.log('[Push] Requesting permission...');
        const permission = await Notification.requestPermission();
        console.log('[Push] Permission state:', permission);
        if (permission !== 'granted') return;

        console.log('[Push] Registering service worker...');
        const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
        console.log('[Push] Service worker registered');

        const messaging = getMessagingInstance();
        if (!messaging) {
          console.error('[Push] Failed to get messaging instance');
          return;
        }

        const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
        console.log('[Push] Fetching FCM token...');
        const token = await getToken(messaging, {
          vapidKey,
          serviceWorkerRegistration: registration,
        });

        if (token) {
          console.log('[Push] FCM token obtained:', token.substring(0, 10) + '...');
          await supabase
            .from('profiles')
            .update({ fcm_token: token } as any)
            .eq('user_id', userId);
          registered.current = true;
          console.log('[Push] Token saved to profile');
        } else {
          console.warn('[Push] No FCM token returned');
        }

        onMessage(messaging, (payload) => {
          console.log('[Push] Foreground message received:', payload);
          const { title, body } = payload.notification || {};
          if (title) {
            toast(title, { description: body });
          }
        });
      } catch (err) {
        console.error('[Push] Push notification setup failed:', err);
      }
    };

    setup();
  }, [userId]);
}

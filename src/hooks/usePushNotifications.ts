import { useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { getMessagingInstance, getToken, onMessage } from '@/lib/firebase';
import { toast } from 'sonner';

export function usePushNotifications(userId: string | undefined) {
  const registered = useRef(false);

  useEffect(() => {
    if (!userId || registered.current) return;

    const setup = async () => {
      try {
        if (!('Notification' in window) || !('serviceWorker' in navigator)) return;

        const permission = await Notification.requestPermission();
        if (permission !== 'granted') return;

        const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');

        const messaging = getMessagingInstance();
        if (!messaging) return;

        const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
        const token = await getToken(messaging, {
          vapidKey,
          serviceWorkerRegistration: registration,
        });

        if (token) {
          await supabase
            .from('profiles')
            .update({ fcm_token: token } as any)
            .eq('user_id', userId);
          registered.current = true;
        }

        onMessage(messaging, (payload) => {
          const { title, body } = payload.notification || {};
          if (title) {
            toast(title, { description: body });
          }
        });
      } catch (err) {
        console.error('Push notification setup failed:', err);
      }
    };

    setup();
  }, [userId]);
}

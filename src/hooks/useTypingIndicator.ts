import { useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export function useTypingIndicator(channelName: string, userId: string | undefined) {
  const [isPartnerTyping, setIsPartnerTyping] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const channelRef = useRef<ReturnType<typeof supabase.channel>>();
  const lastBroadcast = useRef(0);

  useEffect(() => {
    if (!channelName || !userId) return;

    const channel = supabase.channel(`typing-${channelName}`);
    channelRef.current = channel;

    channel
      .on('broadcast', { event: 'typing' }, (payload) => {
        if (payload.payload?.user_id !== userId) {
          setIsPartnerTyping(true);
          clearTimeout(timeoutRef.current);
          timeoutRef.current = setTimeout(() => setIsPartnerTyping(false), 3000);
        }
      })
      .subscribe();

    return () => {
      clearTimeout(timeoutRef.current);
      supabase.removeChannel(channel);
    };
  }, [channelName, userId]);

  const broadcastTyping = useCallback(() => {
    if (!channelRef.current || !userId) return;
    const now = Date.now();
    if (now - lastBroadcast.current < 2000) return; // throttle
    lastBroadcast.current = now;
    channelRef.current.send({
      type: 'broadcast',
      event: 'typing',
      payload: { user_id: userId },
    });
  }, [userId]);

  return { isPartnerTyping, broadcastTyping };
}

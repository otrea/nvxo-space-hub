import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

type CallState = 'idle' | 'outgoing' | 'incoming' | 'connected';

interface CallInfo {
  callerId: string;
  callerName: string;
  callerAvatar: string;
  callerInitials: string;
  sdp?: RTCSessionDescriptionInit;
}

interface UseWebRTCCallOptions {
  userId?: string;
  userName?: string;
  userAvatar?: string;
  userInitials?: string;
}

function getCallChannel(a: string, b: string) {
  return `call-${[a, b].sort().join('-')}`;
}

export function useWebRTCCall({ userId, userName, userAvatar, userInitials }: UseWebRTCCallOptions) {
  const [callState, setCallState] = useState<CallState>('idle');
  const [incomingCall, setIncomingCall] = useState<CallInfo | null>(null);
  const [remotePartnerId, setRemotePartnerId] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stateRef = useRef<CallState>('idle');
  const iceCandidateBuffer = useRef<RTCIceCandidateInit[]>([]);

  useEffect(() => { stateRef.current = callState; }, [callState]);

  const cleanup = useCallback(() => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    pcRef.current?.close(); pcRef.current = null;
    localStreamRef.current?.getTracks().forEach(t => t.stop()); localStreamRef.current = null;
    if (channelRef.current) { supabase.removeChannel(channelRef.current); channelRef.current = null; }
    iceCandidateBuffer.current = [];
    setCallState('idle'); setIncomingCall(null); setRemotePartnerId(null); setDuration(0);
    stateRef.current = 'idle';
  }, []);

  const startTimer = useCallback(() => {
    setDuration(0);
    timerRef.current = setInterval(() => setDuration(d => d + 1), 1000);
  }, []);

  const getMic = useCallback(async () => {
    try {
      localStreamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      return true;
    } catch { toast.error('Microphone access denied'); return false; }
  }, []);

  const flushIceBuffer = useCallback(async (pc: RTCPeerConnection) => {
    const buffered = iceCandidateBuffer.current.splice(0);
    for (const c of buffered) {
      try { await pc.addIceCandidate(new RTCIceCandidate(c)); } catch {}
    }
  }, []);

  const makePc = useCallback((channel: ReturnType<typeof supabase.channel>, partnerId: string) => {
    const pc = new RTCPeerConnection(ICE_SERVERS);
    pcRef.current = pc;
    iceCandidateBuffer.current = [];

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        channel.send({ type: 'broadcast', event: 'ice_candidate', payload: { candidate: e.candidate.toJSON(), senderId: userId } });
      }
    };

    pc.ontrack = (e) => {
      const audio = new Audio();
      audio.srcObject = e.streams[0];
      audio.autoplay = true;
      audio.play().catch(() => {});
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') cleanup();
    };

    localStreamRef.current?.getTracks().forEach(track => pc.addTrack(track, localStreamRef.current!));

    channel.on('broadcast', { event: 'call_end' }, ({ payload }) => {
      if (payload.senderId === partnerId) cleanup();
    });

    // Buffer ICE candidates if remoteDescription not yet set
    channel.on('broadcast', { event: 'ice_candidate' }, async ({ payload }) => {
      if (payload.senderId !== partnerId) return;
      if (pc.remoteDescription) {
        try { await pc.addIceCandidate(new RTCIceCandidate(payload.candidate)); } catch {}
      } else {
        iceCandidateBuffer.current.push(payload.candidate);
      }
    });

    return pc;
  }, [userId, cleanup]);

  // --- Initiate call ---
  const callUser = useCallback(async (partnerId: string) => {
    if (!userId || !userName || stateRef.current !== 'idle') return;
    if (!(await getMic())) return;

    setCallState('outgoing'); setRemotePartnerId(partnerId); stateRef.current = 'outgoing';

    supabase.functions.invoke('send-push', {
      body: {
        recipientUserId: partnerId,
        title: `${userName} is calling...`,
        body: 'Tap to answer the call',
        data: { type: 'incoming_call', callerId: userId, callerName: userName },
      },
    }).catch((err) => console.warn('[Call] Push notification failed:', err));

    const channelName = getCallChannel(userId, partnerId);
    const channel = supabase.channel(channelName);
    channelRef.current = channel;
    const pc = makePc(channel, partnerId);

    channel.on('broadcast', { event: 'call_answer' }, async ({ payload }) => {
      if (payload.senderId === partnerId) {
        await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
        // Flush any buffered ICE candidates now
        await flushIceBuffer(pc);
        setCallState('connected'); stateRef.current = 'connected'; startTimer();
      }
    });
    channel.on('broadcast', { event: 'call_decline' }, ({ payload }) => {
      if (payload.senderId === partnerId) { toast('Call declined'); cleanup(); }
    });

    channel.subscribe((status) => {
      if (status !== 'SUBSCRIBED') return;

      (async () => {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        const offerPayload = {
          sdp: offer, senderId: userId,
          callerName: userName, callerAvatar: userAvatar || '', callerInitials: userInitials || '',
        };

        channel.send({ type: 'broadcast', event: 'call_offer', payload: offerPayload });

        console.log('[Call] Subscribing to partner notification channel:', `user-calls-${partnerId}`);
        const pCh = supabase.channel(`user-calls-${partnerId}`);
        pCh.subscribe((s) => {
          console.log('[Call] Partner notification channel status:', s);
          if (s !== 'SUBSCRIBED') return;
          const doSend = () => {
            console.log('[Call] Sending call_offer to partner channel');
            pCh.send({ type: 'broadcast', event: 'call_offer', payload: offerPayload });
          };
          doSend();
          const retryId = setInterval(() => {
            if (stateRef.current !== 'outgoing') { clearInterval(retryId); supabase.removeChannel(pCh); return; }
            doSend();
          }, 2000);
          setTimeout(() => { clearInterval(retryId); supabase.removeChannel(pCh); }, 30000);
        });
      })();
    });
  }, [userId, userName, userAvatar, userInitials, getMic, makePc, cleanup, startTimer, flushIceBuffer]);

  // --- Accept incoming ---
  const acceptCall = useCallback(async () => {
    if (!incomingCall || !userId || stateRef.current !== 'incoming') return;
    if (!(await getMic())) { cleanup(); return; }

    const partnerId = incomingCall.callerId;
    const channelName = getCallChannel(userId, partnerId);
    const channel = supabase.channel(channelName);
    channelRef.current = channel;
    const pc = makePc(channel, partnerId);

    channel.subscribe((status) => {
      if (status !== 'SUBSCRIBED') return;

      (async () => {
        if (incomingCall.sdp) {
          await pc.setRemoteDescription(new RTCSessionDescription(incomingCall.sdp));
          // Flush any ICE candidates that arrived before remoteDescription was set
          await flushIceBuffer(pc);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          channel.send({ type: 'broadcast', event: 'call_answer', payload: { sdp: answer, senderId: userId } });
          setCallState('connected'); stateRef.current = 'connected'; setRemotePartnerId(partnerId); startTimer();
        }
      })();
    });
  }, [incomingCall, userId, getMic, makePc, cleanup, startTimer, flushIceBuffer]);

  // --- Decline ---
  const declineCall = useCallback(() => {
    if (!incomingCall || !userId) return;
    const partnerId = incomingCall.callerId;
    const channelName = getCallChannel(userId, partnerId);
    const ch = supabase.channel(channelName);
    ch.subscribe((s) => {
      if (s !== 'SUBSCRIBED') return;
      ch.send({ type: 'broadcast', event: 'call_decline', payload: { senderId: userId } });
      setTimeout(() => supabase.removeChannel(ch), 500);
    });
    setCallState('idle'); setIncomingCall(null); stateRef.current = 'idle';
  }, [incomingCall, userId]);

  // --- Hang up ---
  const hangUp = useCallback(() => {
    if (channelRef.current && userId) {
      channelRef.current.send({ type: 'broadcast', event: 'call_end', payload: { senderId: userId } });
    }
    cleanup();
  }, [userId, cleanup]);

  // --- Listen for incoming calls on personal channel ---
  useEffect(() => {
    if (!userId) return;
    console.log('[Call] Subscribing to personal call channel:', `user-calls-${userId}`);
    const ch = supabase.channel(`user-calls-${userId}`, {
      config: { broadcast: { self: false } },
    });
    ch.on('broadcast', { event: 'call_offer' }, ({ payload }) => {
      console.log('[Call] Received call_offer on personal channel', payload.callerName);
      if (stateRef.current !== 'idle') return;
      setIncomingCall({
        callerId: payload.senderId,
        callerName: payload.callerName,
        callerAvatar: payload.callerAvatar,
        callerInitials: payload.callerInitials,
        sdp: payload.sdp,
      });
      setCallState('incoming'); stateRef.current = 'incoming';
    });
    ch.subscribe((status) => {
      console.log('[Call] Personal channel status:', status);
    });
    return () => { supabase.removeChannel(ch); };
  }, [userId]);

  return { callState, incomingCall, remotePartnerId, duration, callUser, acceptCall, declineCall, hangUp };
}

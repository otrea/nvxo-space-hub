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
  const callStateRef = useRef<CallState>('idle');

  useEffect(() => { callStateRef.current = callState; }, [callState]);

  const cleanup = useCallback(() => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    if (pcRef.current) { pcRef.current.close(); pcRef.current = null; }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(t => t.stop());
      localStreamRef.current = null;
    }
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }
    setCallState('idle');
    setIncomingCall(null);
    setRemotePartnerId(null);
    setDuration(0);
    callStateRef.current = 'idle';
  }, []);

  const startTimer = useCallback(() => {
    setDuration(0);
    timerRef.current = setInterval(() => setDuration(d => d + 1), 1000);
  }, []);

  const setupPeerConnection = useCallback((channel: ReturnType<typeof supabase.channel>) => {
    const pc = new RTCPeerConnection(ICE_SERVERS);
    pcRef.current = pc;

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        channel.send({
          type: 'broadcast',
          event: 'ice_candidate',
          payload: { candidate: e.candidate.toJSON(), senderId: userId },
        });
      }
    };

    pc.ontrack = (e) => {
      const audio = new Audio();
      audio.srcObject = e.streams[0];
      audio.autoplay = true;
      audio.play().catch(() => {});
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
        cleanup();
      }
    };

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => {
        pc.addTrack(track, localStreamRef.current!);
      });
    }

    return pc;
  }, [userId, cleanup]);

  const getMicrophone = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;
      return true;
    } catch {
      toast.error('Microphone access denied');
      return false;
    }
  }, []);

  const callUser = useCallback(async (partnerId: string) => {
    if (!userId || !userName || callStateRef.current !== 'idle') return;

    const hasMic = await getMicrophone();
    if (!hasMic) return;

    setCallState('outgoing');
    setRemotePartnerId(partnerId);
    callStateRef.current = 'outgoing';

    const channelName = getCallChannel(userId, partnerId);
    const channel = supabase.channel(channelName);
    channelRef.current = channel;

    const pc = setupPeerConnection(channel);

    channel.on('broadcast', { event: 'call_answer' }, async ({ payload }) => {
      if (payload.senderId === partnerId) {
        await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
        setCallState('connected');
        callStateRef.current = 'connected';
        startTimer();
      }
    });

    channel.on('broadcast', { event: 'ice_candidate' }, async ({ payload }) => {
      if (payload.senderId === partnerId && pc.remoteDescription) {
        try { await pc.addIceCandidate(new RTCIceCandidate(payload.candidate)); } catch {}
      }
    });

    channel.on('broadcast', { event: 'call_decline' }, ({ payload }) => {
      if (payload.senderId === partnerId) {
        toast('Call declined');
        cleanup();
      }
    });

    channel.on('broadcast', { event: 'call_end' }, ({ payload }) => {
      if (payload.senderId === partnerId) {
        cleanup();
      }
    });

    await channel.subscribe();

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    channel.send({
      type: 'broadcast',
      event: 'call_offer',
      payload: {
        sdp: offer,
        senderId: userId,
        callerName: userName,
        callerAvatar: userAvatar || '',
        callerInitials: userInitials || '',
      },
    });

    const partnerChannel = supabase.channel(`user-calls-${partnerId}`);
    await partnerChannel.subscribe();
    partnerChannel.send({
      type: 'broadcast',
      event: 'call_offer',
      payload: {
        sdp: offer,
        senderId: userId,
        callerName: userName,
        callerAvatar: userAvatar || '',
        callerInitials: userInitials || '',
      },
    });
    setTimeout(() => supabase.removeChannel(partnerChannel), 1000);
  }, [userId, userName, userAvatar, userInitials, getMicrophone, setupPeerConnection, cleanup, startTimer]);

  const acceptIncoming = useCallback(async () => {
    if (!incomingCall || !userId || callStateRef.current !== 'incoming') return;

    const hasMic = await getMicrophone();
    if (!hasMic) { cleanup(); return; }

    const partnerId = incomingCall.callerId;
    const channelName = getCallChannel(userId, partnerId);
    const channel = supabase.channel(channelName);
    channelRef.current = channel;

    const pc = setupPeerConnection(channel);

    channel.on('broadcast', { event: 'ice_candidate' }, async ({ payload }) => {
      if (payload.senderId === partnerId && pc.remoteDescription) {
        try { await pc.addIceCandidate(new RTCIceCandidate(payload.candidate)); } catch {}
      }
    });

    channel.on('broadcast', { event: 'call_end' }, ({ payload }) => {
      if (payload.senderId === partnerId) { cleanup(); }
    });

    await channel.subscribe();

    const offerSdp = incomingCall.sdp;
    if (offerSdp) {
      await pc.setRemoteDescription(new RTCSessionDescription(offerSdp));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      channel.send({
        type: 'broadcast',
        event: 'call_answer',
        payload: { sdp: answer, senderId: userId },
      });

      setCallState('connected');
      callStateRef.current = 'connected';
      setRemotePartnerId(partnerId);
      startTimer();
    }
  }, [incomingCall, userId, getMicrophone, setupPeerConnection, cleanup, startTimer]);

  const declineCall = useCallback(() => {
    if (!incomingCall || !userId) return;

    const partnerId = incomingCall.callerId;
    const channelName = getCallChannel(userId, partnerId);
    const channel = supabase.channel(channelName);
    channel.subscribe().then(() => {
      channel.send({
        type: 'broadcast',
        event: 'call_decline',
        payload: { senderId: userId },
      });
      setTimeout(() => supabase.removeChannel(channel), 500);
    });

    setCallState('idle');
    setIncomingCall(null);
    callStateRef.current = 'idle';
  }, [incomingCall, userId]);

  const hangUp = useCallback(() => {
    if (channelRef.current && userId) {
      channelRef.current.send({
        type: 'broadcast',
        event: 'call_end',
        payload: { senderId: userId },
      });
    }
    cleanup();
  }, [userId, cleanup]);

  useEffect(() => {
    if (!userId) return;

    const personalChannel = supabase.channel(`user-calls-${userId}`);

    personalChannel.on('broadcast', { event: 'call_offer' }, ({ payload }) => {
      if (callStateRef.current !== 'idle') return;
      setIncomingCall({
        callerId: payload.senderId,
        callerName: payload.callerName,
        callerAvatar: payload.callerAvatar,
        callerInitials: payload.callerInitials,
        sdp: payload.sdp,
      });
      setCallState('incoming');
      callStateRef.current = 'incoming';
    });

    personalChannel.subscribe();

    return () => {
      supabase.removeChannel(personalChannel);
    };
  }, [userId]);

  return {
    callState,
    incomingCall,
    remotePartnerId,
    duration,
    callUser,
    acceptCall: acceptIncoming,
    declineCall,
    hangUp,
  };
}

import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export type CallType = 'voice' | 'video';
type CallState = 'idle' | 'outgoing' | 'incoming' | 'connected';

interface CallInfo {
  callerId: string;
  callerName: string;
  callerAvatar: string;
  callerInitials: string;
  callType: CallType;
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
  const [callType, setCallType] = useState<CallType>('voice');
  const [incomingCall, setIncomingCall] = useState<CallInfo | null>(null);
  const [remotePartnerId, setRemotePartnerId] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stateRef = useRef<CallState>('idle');
  const incomingCallRef = useRef<CallInfo | null>(null);
  const iceCandidateBuffer = useRef<RTCIceCandidateInit[]>([]);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const callRecordIdRef = useRef<string | null>(null);
  const callStartTimeRef = useRef<number | null>(null);

  useEffect(() => { stateRef.current = callState; }, [callState]);
  useEffect(() => { incomingCallRef.current = incomingCall; }, [incomingCall]);

  const cleanup = useCallback(() => {
    console.log('[WebRTC] Cleaning up call state');
    // Log call end to database
    if (callRecordIdRef.current && callStartTimeRef.current) {
      const elapsed = Math.floor((Date.now() - callStartTimeRef.current) / 1000);
      const mm = Math.floor(elapsed / 60).toString().padStart(2, '0');
      const ss = (elapsed % 60).toString().padStart(2, '0');
      supabase.from('calls').update({ status: 'completed', duration: `${mm}:${ss}` })
        .eq('id', callRecordIdRef.current).then(() => {});
    } else if (callRecordIdRef.current) {
      supabase.from('calls').update({ status: 'missed' })
        .eq('id', callRecordIdRef.current).then(() => {});
    }
    callRecordIdRef.current = null;
    callStartTimeRef.current = null;

    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    pcRef.current?.close(); pcRef.current = null;
    localStreamRef.current?.getTracks().forEach(t => t.stop()); localStreamRef.current = null;
    if (channelRef.current) { supabase.removeChannel(channelRef.current); channelRef.current = null; }
    iceCandidateBuffer.current = [];
    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = null;
      remoteAudioRef.current.remove();
      remoteAudioRef.current = null;
    }
    setCallState('idle'); setIncomingCall(null); setRemotePartnerId(null); setDuration(0);
    setLocalStream(null); setRemoteStream(null); setCallType('voice');
    stateRef.current = 'idle';
  }, []);

  const startTimer = useCallback(() => {
    setDuration(0);
    timerRef.current = setInterval(() => setDuration(d => d + 1), 1000);
  }, []);

  const getMedia = useCallback(async (type: CallType) => {
    try {
      console.log('[WebRTC] Requesting media constraints for:', type);
      const constraints: MediaStreamConstraints = { audio: true };
      if (type === 'video') constraints.video = { facingMode: 'user' };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      localStreamRef.current = stream;
      setLocalStream(stream);
      return true;
    } catch (err) {
      console.error('[Call] getUserMedia error:', err);
      toast.error(type === 'video' ? 'Camera/microphone access denied' : 'Microphone access denied');
      return false;
    }
  }, []);

  const flushIceBuffer = useCallback(async (pc: RTCPeerConnection) => {
    const buffered = iceCandidateBuffer.current.splice(0);
    for (const c of buffered) {
      try { await pc.addIceCandidate(new RTCIceCandidate(c)); } catch {}
    }
  }, []);

  // Pre-create a reusable audio element on user gesture so iOS allows playback later
  const ensureAudioElement = useCallback(() => {
    if (remoteAudioRef.current) return remoteAudioRef.current;
    const el = document.createElement('audio');
    el.autoplay = true;
    el.setAttribute('playsinline', 'true');
    el.setAttribute('webkit-playsinline', 'true');
    el.setAttribute('data-webrtc-remote', 'true');
    // iOS: play a silent buffer during user gesture to "unlock" the element
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioCtx) {
      try {
        const ctx = new AudioCtx();
        const buf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(0);
        ctx.close().catch(() => {});
      } catch {}
    }
    document.body.appendChild(el);
    remoteAudioRef.current = el;
    return el;
  }, []);

  const makePc = useCallback((channel: ReturnType<typeof supabase.channel>, partnerId: string) => {
    console.log('[WebRTC] Creating PeerConnection to:', partnerId);
    const pc = new RTCPeerConnection(ICE_SERVERS);
    pcRef.current = pc;
    iceCandidateBuffer.current = [];

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        console.log('[WebRTC] Sending ICE candidate');
        channel.send({ type: 'broadcast', event: 'ice_candidate', payload: { candidate: e.candidate.toJSON(), senderId: userId } });
      }
    };

    pc.onnegotiationneeded = async () => {
      try {
        if (pc.signalingState !== 'stable') return;
        console.log('[WebRTC] Negotiation needed, creating offer');
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        channel.send({
          type: 'broadcast',
          event: 'call_offer',
          payload: { sdp: offer, senderId: userId, isRenegotiation: true }
        });
      } catch (err) {
        console.error('[WebRTC] Negotiation error:', err);
      }
    };

    // Use the pre-unlocked audio element
    const remoteAudioEl = ensureAudioElement();

    const remoteMs = new MediaStream();
    setRemoteStream(remoteMs);
    pc.ontrack = (e) => {
      console.log('[WebRTC] Received remote track:', e.track.kind);
      e.streams[0].getTracks().forEach(track => remoteMs.addTrack(track));
      setRemoteStream(new MediaStream(remoteMs.getTracks()));
      // Assign all tracks (not just audio) to the element — iOS needs srcObject set
      remoteAudioEl.srcObject = new MediaStream(remoteMs.getAudioTracks());
      remoteAudioEl.play().catch(() => {
        // Retry on next user interaction
        const retry = () => { remoteAudioEl.play().catch(() => {}); document.removeEventListener('touchstart', retry); };
        document.addEventListener('touchstart', retry, { once: true });
      });
    };

    pc.onconnectionstatechange = () => {
      console.log('[WebRTC] Connection state changed:', pc.connectionState);
      if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') cleanup();
    };

    localStreamRef.current?.getTracks().forEach(track => {
      console.log('[WebRTC] Adding local track:', track.kind);
      pc.addTrack(track, localStreamRef.current!);
    });

    channel.on('broadcast', { event: 'call_offer' }, async ({ payload }) => {
      if (payload.senderId !== partnerId || !payload.isRenegotiation) return;
      console.log('[WebRTC] Received renegotiation offer');
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        channel.send({
          type: 'broadcast',
          event: 'call_answer',
          payload: { sdp: answer, senderId: userId, isRenegotiation: true }
        });
      } catch (err) {
        console.error('[WebRTC] Renegotiation offer error:', err);
      }
    });

    channel.on('broadcast', { event: 'call_answer' }, async ({ payload }) => {
      if (payload.senderId !== partnerId || !payload.isRenegotiation) return;
      console.log('[WebRTC] Received renegotiation answer');
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
      } catch (err) {
        console.error('[WebRTC] Renegotiation answer error:', err);
      }
    });

    channel.on('broadcast', { event: 'call_end' }, ({ payload }) => {
      if (payload.senderId === partnerId) {
        console.log('[WebRTC] Partner ended call');
        cleanup();
      }
    });

    channel.on('broadcast', { event: 'ice_candidate' }, async ({ payload }) => {
      if (payload.senderId !== partnerId) return;
      console.log('[WebRTC] Received remote ICE candidate');
      if (pc.remoteDescription) {
        try { await pc.addIceCandidate(new RTCIceCandidate(payload.candidate)); } catch {}
      } else {
        iceCandidateBuffer.current.push(payload.candidate);
      }
    });

    return pc;
  }, [userId, cleanup, ensureAudioElement]);

  // --- Initiate call ---
  const callUser = useCallback(async (partnerId: string, type: CallType = 'voice') => {
    if (!userId || !userName || stateRef.current !== 'idle') return;
    if (!(await getMedia(type))) return;

    setCallType(type);
    setCallState('outgoing'); setRemotePartnerId(partnerId); stateRef.current = 'outgoing';
    console.log('[WebRTC] Initiating outgoing call to:', partnerId);

    // Log call to database
    supabase.from('profiles').select('display_name, avatar_color').eq('user_id', partnerId).single().then(({ data: partnerProfile }) => {
      supabase.from('calls').insert({
        caller_name: userName,
        caller_avatar: userAvatar || '',
        receiver_name: partnerProfile?.display_name || 'Unknown',
        receiver_avatar: partnerProfile?.avatar_color || '',
        call_type: type,
        status: 'ongoing',
        participants: [userId, partnerId],
      }).select('id').single().then(({ data: callRow }) => {
        if (callRow) callRecordIdRef.current = callRow.id;
      });
    });

    supabase.functions.invoke('send-push', {
      body: {
        recipientUserId: partnerId,
        title: `${userName} is calling...`,
        body: type === 'video' ? 'Incoming video call' : 'Tap to answer the call',
        data: { type: 'incoming_call', callerId: userId, callerName: userName, callType: type },
      },
    }).catch((err) => console.warn('[Call] Push notification failed:', err));

    const channelName = getCallChannel(userId, partnerId);
    const channel = supabase.channel(channelName);
    channelRef.current = channel;
    const pc = makePc(channel, partnerId);

    channel.on('broadcast', { event: 'call_answer' }, async ({ payload }) => {
      if (payload.senderId === partnerId && !payload.isRenegotiation) {
        console.log('[WebRTC] Call answered');
        await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
        await flushIceBuffer(pc);
        setCallState('connected'); stateRef.current = 'connected'; startTimer();
        callStartTimeRef.current = Date.now();
      }
    });
    channel.on('broadcast', { event: 'call_decline' }, ({ payload }) => {
      if (payload.senderId === partnerId) {
        console.log('[WebRTC] Call declined by partner');
        toast('Call declined');
        cleanup();
      }
    });

    channel.subscribe((status) => {
      if (status !== 'SUBSCRIBED') return;

      (async () => {
        console.log('[WebRTC] Creating initial offer');
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        const offerPayload = {
          sdp: offer, senderId: userId, callType: type,
          callerName: userName, callerAvatar: userAvatar || '', callerInitials: userInitials || '',
        };

        channel.send({ type: 'broadcast', event: 'call_offer', payload: offerPayload });

        const pCh = supabase.channel(`user-calls-${partnerId}`);
        pCh.subscribe((s) => {
          if (s !== 'SUBSCRIBED') return;
          const doSend = () => {
            if (stateRef.current !== 'outgoing') return;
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
  }, [userId, userName, userAvatar, userInitials, getMedia, makePc, cleanup, startTimer, flushIceBuffer]);

  // --- Accept incoming ---
  const acceptCall = useCallback(async () => {
    if (!incomingCall || !userId || stateRef.current !== 'incoming') return;
    if (!(await getMedia(incomingCall.callType))) { cleanup(); return; }

    setCallType(incomingCall.callType);
    const partnerId = incomingCall.callerId;
    console.log('[WebRTC] Accepting call from:', partnerId);
    const channelName = getCallChannel(userId, partnerId);
    const channel = supabase.channel(channelName);
    channelRef.current = channel;
    const pc = makePc(channel, partnerId);

    channel.subscribe((status) => {
      if (status !== 'SUBSCRIBED') return;

      (async () => {
        if (incomingCall.sdp) {
          await pc.setRemoteDescription(new RTCSessionDescription(incomingCall.sdp));
          await flushIceBuffer(pc);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          channel.send({ type: 'broadcast', event: 'call_answer', payload: { sdp: answer, senderId: userId } });
          setCallState('connected'); stateRef.current = 'connected'; setRemotePartnerId(partnerId); startTimer();
          callStartTimeRef.current = Date.now();
        }
      })();
    });
  }, [incomingCall, userId, getMedia, makePc, cleanup, startTimer, flushIceBuffer]);

  // --- Decline ---
  const declineCall = useCallback(() => {
    if (!incomingCall || !userId) return;
    const partnerId = incomingCall.callerId;
    console.log('[WebRTC] Declining call from:', partnerId);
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
    console.log('[WebRTC] Hanging up. State:', stateRef.current);
    if (channelRef.current && userId) {
      channelRef.current.send({ type: 'broadcast', event: 'call_end', payload: { senderId: userId } });
    }
    // If we cancel an outgoing call before it's connected, notify partner personal channel
    if (stateRef.current === 'outgoing' && remotePartnerId && userId) {
      const pCh = supabase.channel(`user-calls-${remotePartnerId}`);
      pCh.subscribe((s) => {
        if (s === 'SUBSCRIBED') {
          pCh.send({ type: 'broadcast', event: 'call_end', payload: { senderId: userId } });
          setTimeout(() => supabase.removeChannel(pCh), 1000);
        }
      });
    }
    cleanup();
  }, [userId, remotePartnerId, cleanup]);

  // --- Toggle camera mid-call ---
  const toggleCamera = useCallback(async () => {
    const pc = pcRef.current;
    if (!pc) return;
    const videoTrack = localStreamRef.current?.getVideoTracks()[0];
    if (videoTrack) {
      console.log('[WebRTC] Toggling camera OFF');
      videoTrack.stop();
      pc.getSenders().forEach(s => { if (s.track?.kind === 'video') pc.removeTrack(s); });
      localStreamRef.current = new MediaStream(localStreamRef.current!.getAudioTracks());
      setLocalStream(localStreamRef.current);
      setCallType('voice');
    } else {
      console.log('[WebRTC] Toggling camera ON');
      try {
        const vs = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } });
        const newTrack = vs.getVideoTracks()[0];
        const newStream = new MediaStream([...localStreamRef.current!.getAudioTracks(), newTrack]);
        localStreamRef.current = newStream;
        setLocalStream(newStream);
        pc.addTrack(newTrack, newStream);
        setCallType('video');
      } catch { toast.error('Camera access denied'); }
    }
  }, []);

  // --- Toggle mic mid-call ---
  const toggleMic = useCallback(() => {
    const audioTrack = localStreamRef.current?.getAudioTracks()[0];
    if (audioTrack) {
      console.log('[WebRTC] Toggling mic:', !audioTrack.enabled ? 'ON' : 'OFF');
      audioTrack.enabled = !audioTrack.enabled;
    }
  }, []);

  // --- Listen for incoming calls on personal channel ---
  useEffect(() => {
    if (!userId) return;
    console.log('[WebRTC] Subscribing to personal signaling channel');
    const ch = supabase.channel(`user-calls-${userId}`, {
      config: { broadcast: { self: false } },
    });
    ch.on('broadcast', { event: 'call_offer' }, ({ payload }) => {
      if (stateRef.current !== 'idle') {
        console.log('[WebRTC] Ignoring call offer, state not idle:', stateRef.current);
        return;
      }
      console.log('[WebRTC] Received incoming call offer from:', payload.callerName);
      setIncomingCall({
        callerId: payload.senderId,
        callerName: payload.callerName,
        callerAvatar: payload.callerAvatar,
        callerInitials: payload.callerInitials,
        callType: payload.callType || 'voice',
        sdp: payload.sdp,
      });
      setCallState('incoming'); stateRef.current = 'incoming';
    });
    ch.on('broadcast', { event: 'call_end' }, ({ payload }) => {
      console.log('[WebRTC] Received call_end on personal channel from:', payload.senderId);
      if (stateRef.current === 'incoming' && incomingCallRef.current?.callerId === payload.senderId) {
        cleanup();
      }
    });
    ch.subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [userId, cleanup]);

  return {
    callState, callType, incomingCall, remotePartnerId, duration,
    localStream, remoteStream,
    callUser, acceptCall, declineCall, hangUp, toggleCamera, toggleMic,
  };
}

import { PhoneOff, Mic, MicOff, Video, VideoOff, Volume2, VolumeOff } from 'lucide-react';
import AvatarCircle from '@/components/AvatarCircle';
import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { startRingtone, stopRingtone } from '@/lib/ringtone';
import type { CallType } from '@/hooks/useWebRTCCall';

interface ActiveCallOverlayProps {
  partnerName: string;
  partnerInitials: string;
  partnerAvatar: string;
  duration: number;
  onHangUp: () => void;
  isOutgoing?: boolean;
  callType?: CallType;
  localStream?: MediaStream | null;
  remoteStream?: MediaStream | null;
  onToggleCamera?: () => void;
  onToggleMic?: () => void;
}

function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export default function ActiveCallOverlay({
  partnerName, partnerInitials, partnerAvatar, duration, onHangUp, isOutgoing,
  callType = 'voice', localStream, remoteStream, onToggleCamera, onToggleMic,
}: ActiveCallOverlayProps) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const [micOn, setMicOn] = useState(true);
  const [speakerOn, setSpeakerOn] = useState(true);

  useEffect(() => {
    if (isOutgoing) {
      startRingtone();
      return () => stopRingtone();
    }
  }, [isOutgoing]);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
      localVideoRef.current.play().catch(() => {});
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
      remoteVideoRef.current.play().catch(() => {});
    }
  }, [remoteStream]);

  const hasRemoteVideo = remoteStream && remoteStream.getVideoTracks().length > 0;
  const hasLocalVideo = localStream && localStream.getVideoTracks().length > 0;
  const isVideo = callType === 'video';

  const handleToggleMic = () => {
    onToggleMic?.();
    setMicOn(!micOn);
  };

  const handleToggleSpeaker = () => {
    // Toggle speaker/earpiece by setting audio output or muting remote audio
    const audioEl = document.querySelector('audio[data-webrtc-remote]') as HTMLAudioElement | null;
    if (audioEl) {
      // Try setSinkId for devices that support it (speaker vs earpiece)
      if ('setSinkId' in audioEl) {
        const nextSpeaker = !speakerOn;
        // Default '' = speaker, 'communications' hints earpiece on supported devices
        (audioEl as any).setSinkId(nextSpeaker ? '' : 'communications').catch(() => {
          // Fallback: just toggle volume
          audioEl.volume = nextSpeaker ? 1 : 0.15;
        });
        setSpeakerOn(nextSpeaker);
      } else {
        // Fallback for iOS Safari: toggle volume between loud and quiet
        const nextSpeaker = !speakerOn;
        audioEl.volume = nextSpeaker ? 1 : 0.15;
        setSpeakerOn(nextSpeaker);
      }
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex flex-col"
      style={{ background: '#0A0B0F' }}
    >
      {/* Video area */}
      {isVideo && !isOutgoing ? (
        <div className="flex-1 relative">
          {/* Remote video (full screen) */}
          {hasRemoteVideo ? (
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <AvatarCircle initials={partnerInitials} colorClass={partnerAvatar} size="xl" showStatus={false} />
            </div>
          )}

          {/* Local video (PiP) */}
          {hasLocalVideo && (
            <div className="absolute top-4 right-4 w-28 h-40 rounded-xl overflow-hidden border-2 border-white/20 shadow-lg">
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
                style={{ transform: 'scaleX(-1)' }}
              />
            </div>
          )}

          {/* Name & duration overlay */}
          <div className="absolute top-4 left-4">
            <h2 className="text-lg font-bold" style={{ color: '#FFFFFF' }}>{partnerName}</h2>
            <p className="text-sm font-mono" style={{ color: '#58F9B0' }}>
              {isOutgoing ? 'Calling...' : formatDuration(duration)}
            </p>
          </div>
        </div>
      ) : (
        /* Voice call or outgoing: centered avatar */
        <div className="flex-1 flex flex-col items-center justify-center">
          <AvatarCircle initials={partnerInitials} colorClass={partnerAvatar} size="xl" showStatus={false} />
          <h2 className="text-xl font-bold mt-4" style={{ color: '#FFFFFF' }}>{partnerName}</h2>
          <p className="text-sm font-mono mt-2" style={{ color: '#58F9B0' }}>
            {isOutgoing ? (isVideo ? 'Video calling...' : 'Calling...') : formatDuration(duration)}
          </p>
        </div>
      )}

      {/* Controls */}
      <div className="flex items-center justify-center gap-6 px-4 py-6 shrink-0">
        <button
          onClick={handleToggleMic}
          className="w-14 h-14 rounded-full flex items-center justify-center"
          style={{ background: micOn ? 'rgba(88,249,176,0.15)' : '#374151' }}
        >
          {micOn ? <Mic size={22} style={{ color: '#58F9B0' }} /> : <MicOff size={22} style={{ color: '#9CA3AF' }} />}
        </button>

        {!isOutgoing && (
          <button
            onClick={onToggleCamera}
            className="w-14 h-14 rounded-full flex items-center justify-center"
            style={{ background: isVideo ? 'rgba(88,249,176,0.15)' : '#374151' }}
          >
            {isVideo ? <Video size={22} style={{ color: '#58F9B0' }} /> : <VideoOff size={22} style={{ color: '#9CA3AF' }} />}
          </button>
        )}

        <button
          onClick={onHangUp}
          className="w-16 h-16 rounded-full flex items-center justify-center"
          style={{ background: '#EF4444' }}
        >
          <PhoneOff size={28} style={{ color: '#FFFFFF' }} />
        </button>
      </div>
    </motion.div>
  );
}

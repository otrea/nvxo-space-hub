import { PhoneOff, Phone } from 'lucide-react';
import AvatarCircle from '@/components/AvatarCircle';
import { motion } from 'framer-motion';
import { useEffect } from 'react';
import { startRingtone, stopRingtone } from '@/lib/ringtone';
import type { CallType } from '@/hooks/useWebRTCCall';

interface IncomingCallOverlayProps {
  callerName: string;
  callerInitials: string;
  callerAvatar: string;
  callType?: CallType;
  onAccept: () => void;
  onDecline: () => void;
}

export default function IncomingCallOverlay({ callerName, callerInitials, callerAvatar, callType = 'voice', onAccept, onDecline }: IncomingCallOverlayProps) {
  useEffect(() => {
    startRingtone();
    return () => stopRingtone();
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center"
      style={{ background: 'linear-gradient(180deg, #0A0B0F 0%, #1A1B2E 100%)' }}
    >
      <div className="flex flex-col items-center gap-4">
        <div className="animate-pulse">
          <AvatarCircle initials={callerInitials} colorClass={callerAvatar} size="xl" showStatus={false} />
        </div>
        <h2 className="text-xl font-bold" style={{ color: '#FFFFFF' }}>{callerName}</h2>
        <p className="text-sm" style={{ color: '#9CA3AF' }}>
          {callType === 'video' ? 'Incoming video call...' : 'Incoming voice call...'}
        </p>
      </div>

      <div className="flex items-center gap-12 mt-16">
        <button
          onClick={onDecline}
          className="w-16 h-16 rounded-full flex items-center justify-center"
          style={{ background: '#EF4444' }}
        >
          <PhoneOff size={28} style={{ color: '#FFFFFF' }} />
        </button>
        <button
          onClick={onAccept}
          className="w-16 h-16 rounded-full flex items-center justify-center"
          style={{ background: '#22C55E' }}
        >
          <Phone size={28} style={{ color: '#FFFFFF' }} />
        </button>
      </div>
    </motion.div>
  );
}

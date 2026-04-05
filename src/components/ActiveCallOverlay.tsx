import { PhoneOff } from 'lucide-react';
import AvatarCircle from '@/components/AvatarCircle';
import { motion } from 'framer-motion';
import { useEffect } from 'react';
import { startRingtone, stopRingtone } from '@/lib/ringtone';

interface ActiveCallOverlayProps {
  partnerName: string;
  partnerInitials: string;
  partnerAvatar: string;
  duration: number;
  onHangUp: () => void;
  isOutgoing?: boolean;
}

function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export default function ActiveCallOverlay({ partnerName, partnerInitials, partnerAvatar, duration, onHangUp, isOutgoing }: ActiveCallOverlayProps) {
  useEffect(() => {
    if (isOutgoing) {
      startRingtone();
      return () => stopRingtone();
    }
  }, [isOutgoing]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center"
      style={{ background: 'linear-gradient(180deg, #0A0B0F 0%, #1A1B2E 100%)' }}
    >
      <div className="flex flex-col items-center gap-4">
        <AvatarCircle initials={partnerInitials} colorClass={partnerAvatar} size="xl" showStatus={false} />
        <h2 className="text-xl font-bold" style={{ color: '#FFFFFF' }}>{partnerName}</h2>
        <p className="text-sm font-mono" style={{ color: '#58F9B0' }}>
          {isOutgoing ? 'Calling...' : formatDuration(duration)}
        </p>
      </div>

      <div className="mt-16">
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

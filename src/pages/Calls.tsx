import { calls, getRelativeTime } from '@/data/mockData';
import AvatarCircle from '@/components/AvatarCircle';
import { Phone, Video, PhoneIncoming, PhoneMissed, PhoneOff } from 'lucide-react';

const statusBadge = (status: string) => {
  switch (status) {
    case 'completed': return <span className="text-[10px] px-2 py-0.5 rounded-full bg-secondary/20 text-secondary font-medium">Completed</span>;
    case 'missed': return <span className="text-[10px] px-2 py-0.5 rounded-full bg-destructive/20 text-destructive font-medium">Missed</span>;
    case 'ongoing': return <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/20 text-primary font-medium">Ongoing</span>;
    default: return null;
  }
};

export default function Calls() {
  return (
    <div className="px-4 pb-4">
      <h2 className="text-lg font-bold text-foreground mb-3">Calls</h2>
      <div className="space-y-1">
        {calls.map(call => (
          <div key={call.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
            <div className="relative">
              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                {call.callType === 'video' ? <Video size={18} className="text-nvxo-blue" /> : <Phone size={18} className="text-nvxo-green" />}
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-foreground">{call.callerName}</span>
                <span className="text-muted-foreground text-xs">→</span>
                <span className="text-sm text-muted-foreground">{call.receiverName}</span>
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                {statusBadge(call.status)}
                {call.duration && <span className="text-[10px] text-muted-foreground">{call.duration}</span>}
                <span className="text-[10px] text-muted-foreground">{getRelativeTime(call.createdAt)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

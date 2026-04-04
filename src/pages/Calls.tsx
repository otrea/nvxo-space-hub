import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { getRelativeTime } from '@/data/mockData';
import { Phone, Video, PhoneIncoming, PhoneMissed } from 'lucide-react';

const statusBadge = (status: string) => {
  switch (status) {
    case 'completed': return <span className="text-[10px] px-2 py-0.5 rounded-full bg-secondary/20 text-secondary font-medium">Completed</span>;
    case 'missed': return <span className="text-[10px] px-2 py-0.5 rounded-full bg-destructive/20 text-destructive font-medium">Missed</span>;
    case 'ongoing': return <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/20 text-primary font-medium">Ongoing</span>;
    default: return null;
  }
};

export default function Calls() {
  const [calls, setCalls] = useState<any[]>([]);

  useEffect(() => {
    supabase.from('calls').select('*').order('created_at', { ascending: false }).then(({ data }) => {
      if (data) setCalls(data);
    });
  }, []);

  return (
    <div className="px-4 pb-4">
      <h2 className="text-lg font-bold text-foreground mb-3">Calls</h2>
      <div className="space-y-1">
        {calls.map(call => (
          <div key={call.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
            <div className="relative">
              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                {call.call_type === 'video' ? <Video size={18} className="text-secondary" /> : <Phone size={18} className="text-secondary" />}
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-foreground">{call.caller_name}</span>
                <span className="text-muted-foreground text-xs">→</span>
                <span className="text-sm text-muted-foreground">{call.receiver_name}</span>
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                {statusBadge(call.status)}
                {call.duration && <span className="text-[10px] text-muted-foreground">{call.duration}</span>}
                <span className="text-[10px] text-muted-foreground">{getRelativeTime(call.created_at)}</span>
              </div>
            </div>
          </div>
        ))}
        {calls.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No call history</p>}
      </div>
    </div>
  );
}

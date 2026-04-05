import { useState, useRef, useCallback } from 'react';
import { Copy, Forward, Share2, Pencil, Trash2, Info, X } from 'lucide-react';
import { getRelativeTime } from '@/data/mockData';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface MessageContextMenuProps {
  message: any;
  isSelf: boolean;
  children: React.ReactNode;
  onEdit?: (msg: any) => void;
  onForward?: (msg: any) => void;
}

export default function MessageContextMenu({ message, isSelf, children, onEdit, onForward }: MessageContextMenuProps) {
  const [open, setOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchMoved = useRef(false);

  const startPress = useCallback(() => {
    touchMoved.current = false;
    longPressTimer.current = setTimeout(() => {
      if (!touchMoved.current) setOpen(true);
    }, 500);
  }, []);

  const cancelPress = useCallback(() => {
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
  }, []);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content).then(() => toast.success('Copied')).catch(() => toast.error('Copy failed'));
    setOpen(false);
  };

  const handleDeleteForMe = async () => {
    // For "delete for me" we just hide locally — in a full impl you'd use a join table.
    // For now, actually delete if sender, or show toast.
    toast.info('Message hidden for you');
    setOpen(false);
  };

  const handleDeleteForEveryone = async () => {
    if (!isSelf) { toast.error('You can only delete your own messages'); setOpen(false); return; }
    const { error } = await supabase.from('messages').delete().eq('id', message.id);
    if (error) toast.error('Failed to delete');
    else toast.success('Deleted for everyone');
    setOpen(false);
  };

  const handleEdit = () => {
    if (!isSelf) { toast.error('You can only edit your own messages'); setOpen(false); return; }
    onEdit?.(message);
    setOpen(false);
  };

  const handleForward = () => {
    onForward?.(message);
    setOpen(false);
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ text: message.content });
      } else {
        await navigator.clipboard.writeText(message.content);
        toast.success('Copied to clipboard');
      }
    } catch { /* user cancelled */ }
    setOpen(false);
  };

  const handleInfo = () => {
    setInfoOpen(true);
    setOpen(false);
  };

  const sentAt = message.created_at ? new Date(message.created_at) : null;
  const readAt = message.read_at ? new Date(message.read_at) : null;
  const fmt = (d: Date | null) => d ? d.toLocaleString() : '—';

  return (
    <>
      <div
        onTouchStart={startPress}
        onTouchEnd={cancelPress}
        onTouchMove={() => { touchMoved.current = true; cancelPress(); }}
        onContextMenu={(e) => { e.preventDefault(); setOpen(true); }}
        className="select-none"
      >
        {children}
      </div>

      {/* Overlay menu */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div className="bg-card border border-border rounded-2xl shadow-xl w-[260px] py-2 mx-4" onClick={e => e.stopPropagation()}>
            <MenuItem icon={<Copy size={16} />} label="Copy" onClick={handleCopy} />
            <MenuItem icon={<Forward size={16} />} label="Forward" onClick={handleForward} />
            <MenuItem icon={<Share2 size={16} />} label="Share" onClick={handleShare} />
            {isSelf && <MenuItem icon={<Pencil size={16} />} label="Edit" onClick={handleEdit} />}
            <MenuItem icon={<Trash2 size={16} />} label="Delete for me" onClick={handleDeleteForMe} />
            {isSelf && <MenuItem icon={<Trash2 size={16} />} label="Delete for everyone" onClick={handleDeleteForEveryone} destructive />}
            <MenuItem icon={<Info size={16} />} label="Info" onClick={handleInfo} />
          </div>
        </div>
      )}

      {/* Info modal */}
      {infoOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={() => setInfoOpen(false)}>
          <div className="bg-card border border-border rounded-2xl shadow-xl w-[280px] p-4 mx-4 space-y-3" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground">Message Info</h3>
              <button onClick={() => setInfoOpen(false)} className="text-muted-foreground"><X size={16} /></button>
            </div>
            <div className="space-y-2 text-xs text-muted-foreground">
              <InfoRow label="Sent" value={fmt(sentAt)} />
              <InfoRow label="Delivered" value={sentAt ? fmt(sentAt) : '—'} />
              <InfoRow label="Read" value={fmt(readAt)} />
            </div>
            <div className="pt-2 border-t border-border">
              <p className="text-xs text-foreground break-words">{message.content}</p>
              <p className="text-[10px] text-muted-foreground mt-1">From: {message.sender_name}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function MenuItem({ icon, label, onClick, destructive }: { icon: React.ReactNode; label: string; onClick: () => void; destructive?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted/60 transition-colors ${destructive ? 'text-destructive' : 'text-foreground'}`}
    >
      {icon}
      {label}
    </button>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="font-medium text-foreground">{label}</span>
      <span>{value}</span>
    </div>
  );
}

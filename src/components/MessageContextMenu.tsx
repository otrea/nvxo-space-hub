import { useState, useRef, useCallback, useEffect } from 'react';
import { Copy, Forward, Share2, Pencil, Trash2, Info, X, Check } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface MessageContextMenuProps {
  message: any;
  isSelf: boolean;
  children: React.ReactNode;
  onEditStart?: (msg: any) => void;
  hiddenIds?: Set<string>;
  onHide?: (msgId: string) => void;
}

export default function MessageContextMenu({ message, isSelf, children, onEditStart, hiddenIds, onHide }: MessageContextMenuProps) {
  const [open, setOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [forwardOpen, setForwardOpen] = useState(false);
  const [rooms, setRooms] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<any[]>([]);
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

  // If hidden, render nothing
  if (hiddenIds?.has(message.id)) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content).then(() => toast.success('Copied')).catch(() => toast.error('Copy failed'));
    setOpen(false);
  };

  const handleDeleteForMe = () => {
    onHide?.(message.id);
    toast.success('Message hidden for you');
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
    onEditStart?.(message);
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

  const handleForwardOpen = async () => {
    setOpen(false);
    // Fetch rooms and profiles for forward picker
    const [{ data: roomsData }, { data: profilesData }] = await Promise.all([
      supabase.from('rooms').select('id, name, icon'),
      supabase.from('profiles').select('user_id, display_name, initials, avatar_color'),
    ]);
    setRooms(roomsData || []);
    setProfiles(profilesData || []);
    setForwardOpen(true);
  };

  const forwardToRoom = async (roomId: string) => {
    const { error } = await supabase.from('messages').insert({
      room_id: roomId,
      sender_id: message.sender_id,
      sender_name: message.sender_name,
      sender_avatar: message.sender_avatar,
      content: `↪ ${message.content}`,
      type: message.type,
      file_url: message.file_url,
      file_name: message.file_name,
    });
    if (error) toast.error('Forward failed');
    else toast.success('Forwarded to room');
    setForwardOpen(false);
  };

  const forwardToDM = async (targetUserId: string) => {
    const dmId = `dm-${[message.sender_id, targetUserId].sort().join('-')}`;
    const { error } = await supabase.from('messages').insert({
      dm_id: dmId,
      sender_id: message.sender_id,
      sender_name: message.sender_name,
      sender_avatar: message.sender_avatar,
      content: `↪ ${message.content}`,
      type: message.type,
      file_url: message.file_url,
      file_name: message.file_name,
    });
    if (error) toast.error('Forward failed');
    else toast.success('Forwarded');
    setForwardOpen(false);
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

      {/* Main context menu */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div className="bg-card border border-border rounded-2xl shadow-xl w-[260px] py-2 mx-4" onClick={e => e.stopPropagation()}>
            <MenuItem icon={<Copy size={16} />} label="Copy" onClick={handleCopy} />
            <MenuItem icon={<Forward size={16} />} label="Forward" onClick={handleForwardOpen} />
            <MenuItem icon={<Share2 size={16} />} label="Share" onClick={handleShare} />
            {isSelf && <MenuItem icon={<Pencil size={16} />} label="Edit" onClick={handleEdit} />}
            <MenuItem icon={<Trash2 size={16} />} label="Delete for me" onClick={handleDeleteForMe} />
            {isSelf && <MenuItem icon={<Trash2 size={16} />} label="Delete for everyone" onClick={handleDeleteForEveryone} destructive />}
            <MenuItem icon={<Info size={16} />} label="Info" onClick={handleInfo} />
          </div>
        </div>
      )}

      {/* Forward picker */}
      {forwardOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={() => setForwardOpen(false)}>
          <div className="bg-card border border-border rounded-2xl shadow-xl w-[300px] max-h-[70vh] mx-4 flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <h3 className="text-sm font-bold text-foreground">Forward to…</h3>
              <button onClick={() => setForwardOpen(false)} className="text-muted-foreground"><X size={16} /></button>
            </div>
            <div className="overflow-y-auto flex-1">
              {rooms.length > 0 && (
                <div className="px-4 pt-3 pb-1">
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Rooms</p>
                  {rooms.map(r => (
                    <button key={r.id} onClick={() => forwardToRoom(r.id)} className="w-full flex items-center gap-2 px-2 py-2 rounded-lg hover:bg-muted/60 text-sm text-foreground">
                      <span>{r.icon}</span> {r.name}
                    </button>
                  ))}
                </div>
              )}
              {profiles.length > 0 && (
                <div className="px-4 pt-3 pb-3">
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Direct Messages</p>
                  {profiles.filter(p => p.user_id !== message.sender_id).map(p => (
                    <button key={p.user_id} onClick={() => forwardToDM(p.user_id)} className="w-full flex items-center gap-2 px-2 py-2 rounded-lg hover:bg-muted/60 text-sm text-foreground">
                      <span className={`w-6 h-6 rounded-full ${p.avatar_color} flex items-center justify-center text-[10px] text-white font-bold`}>{p.initials}</span>
                      {p.display_name}
                    </button>
                  ))}
                </div>
              )}
            </div>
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

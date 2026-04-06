import { useState, useEffect } from 'react';
import { X, UserPlus, UserMinus, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import AvatarCircle from '@/components/AvatarCircle';
import { toast } from 'sonner';
import type { Profile, UserStatus } from '@/data/mockData';

interface RoomMembersPanelProps {
  open: boolean;
  onClose: () => void;
  roomId: string;
  isAdmin: boolean;
}

export default function RoomMembersPanel({ open, onClose, roomId, isAdmin }: RoomMembersPanelProps) {
  const [members, setMembers] = useState<Profile[]>([]);
  const [allUsers, setAllUsers] = useState<Profile[]>([]);
  const [memberIds, setMemberIds] = useState<Set<string>>(new Set());
  const [showAdd, setShowAdd] = useState(false);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchMembers = async () => {
    const { data: rm } = await supabase
      .from('room_members')
      .select('user_id')
      .eq('room_id', roomId);
    if (!rm) return;
    const ids = rm.map(r => r.user_id);
    setMemberIds(new Set(ids));

    if (ids.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('*')
        .in('user_id', ids);
      if (profiles) setMembers(profiles as unknown as Profile[]);
    } else {
      setMembers([]);
    }
  };

  useEffect(() => {
    if (!open) return;
    fetchMembers();

    const channel = supabase
      .channel(`room-members-${roomId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'room_members', filter: `room_id=eq.${roomId}` }, () => {
        fetchMembers();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [open, roomId]);

  const openAddPanel = async () => {
    setShowAdd(true);
    const { data } = await supabase.from('profiles').select('*');
    if (data) setAllUsers(data as unknown as Profile[]);
  };

  const addMember = async (userId: string) => {
    setLoading(true);
    const { error } = await supabase.from('room_members').insert({ room_id: roomId, user_id: userId } as any);
    if (error) {
      toast.error('Failed to add member');
    } else {
      toast.success('Member added');
      await fetchMembers();
    }
    setLoading(false);
  };

  const removeMember = async (userId: string) => {
    setLoading(true);
    const { error } = await supabase.from('room_members').delete().eq('room_id', roomId).eq('user_id', userId);
    if (error) {
      toast.error('Failed to remove member');
    } else {
      toast.success('Member removed');
      await fetchMembers();
    }
    setLoading(false);
  };

  const nonMembers = allUsers.filter(u => !memberIds.has(u.user_id) && u.display_name.toLowerCase().includes(search.toLowerCase()));

  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-background/60 backdrop-blur-sm" onClick={onClose}>
          <motion.div initial={{ y: 400 }} animate={{ y: 0 }} exit={{ y: 400 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            onClick={e => e.stopPropagation()}
            className="w-full max-w-[430px] bg-card rounded-t-2xl p-5 max-h-[70vh] flex flex-col">

            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-foreground">
                {showAdd ? 'Add Member' : 'Members'}
              </h3>
              <div className="flex items-center gap-2">
                {isAdmin && !showAdd && (
                  <button onClick={openAddPanel} className="text-primary p-1" aria-label="Add member">
                    <UserPlus size={20} />
                  </button>
                )}
                <button onClick={() => { if (showAdd) { setShowAdd(false); setSearch(''); } else onClose(); }} className="text-muted-foreground">
                  <X size={20} />
                </button>
              </div>
            </div>

            {showAdd ? (
              <>
                <div className="relative mb-3">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search users..."
                    className="w-full bg-muted rounded-lg pl-9 pr-4 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none"
                  />
                </div>
                <div className="flex-1 overflow-y-auto space-y-1">
                  {nonMembers.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-4">No users to add</p>
                  )}
                  {nonMembers.map(u => (
                    <div key={u.user_id} className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-muted/50">
                      <AvatarCircle initials={u.initials} colorClass={u.avatar_color} size="sm" showStatus={false} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{u.display_name}</p>
                        <p className="text-[10px] text-muted-foreground truncate">{u.job_title || u.role}</p>
                      </div>
                      <button
                        onClick={() => addMember(u.user_id)}
                        disabled={loading}
                        className="text-primary text-xs font-medium px-3 py-1 rounded-full bg-primary/10 hover:bg-primary/20 disabled:opacity-40"
                      >
                        Add
                      </button>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-1">
                {members.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center py-4">No members yet</p>
                )}
                {members.map(m => (
                  <div key={m.user_id} className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-muted/50">
                    <AvatarCircle initials={m.initials} colorClass={m.avatar_color} size="sm" status={m.is_online ? (m.status as UserStatus) : 'offline'} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{m.display_name}</p>
                      <p className="text-[10px] text-muted-foreground truncate">{m.job_title || m.role}</p>
                    </div>
                    {isAdmin && (
                      <button
                        onClick={() => removeMember(m.user_id)}
                        disabled={loading}
                        className="text-destructive p-1 hover:bg-destructive/10 rounded-full disabled:opacity-40"
                        aria-label="Remove member"
                      >
                        <UserMinus size={16} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

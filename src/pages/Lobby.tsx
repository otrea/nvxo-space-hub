import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { getRelativeTime, type Profile, type UserStatus } from '@/data/mockData';
import AvatarCircle from '@/components/AvatarCircle';
import { MessageSquare, Phone, Video, X, Search, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useCurrentUser } from '@/hooks/useProfile';
import CreateRoomModal from '@/components/CreateRoomModal';
import SpeedDial from '@/components/SpeedDial';
import { toast } from 'sonner';

import type { CallType } from '@/hooks/useWebRTCCall';

interface LobbyProps {
  onCallUser?: (partnerId: string, type?: CallType) => void;
}

export default function Lobby({ onCallUser }: LobbyProps) {
  const navigate = useNavigate();
  const { user, appRole } = useCurrentUser();
  const isAdmin = appRole === 'admin' || appRole === 'superadmin';
  const [selectedMember, setSelectedMember] = useState<Profile | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [onlineMembers, setOnlineMembers] = useState<Profile[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [recentConvos, setRecentConvos] = useState<any[]>([]);
  const [createRoomOpen, setCreateRoomOpen] = useState(false);

  useEffect(() => {
    // Fetch online profiles
    const fetchOnline = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .order('display_name');
      if (data) setOnlineMembers(data as unknown as Profile[]);
    };

    // Fetch rooms
    const fetchRooms = async () => {
      const { data } = await supabase.from('rooms').select('*').order('name');
      if (data) setRooms(data);
    };

    // Fetch recent DM conversations
    const fetchRecent = async () => {
      if (!user) return;
      const { data } = await supabase
        .from('messages')
        .select('*')
        .not('dm_id', 'is', null)
        .like('dm_id', `%${user.id}%`)
        .order('created_at', { ascending: false })
        .limit(20);
      if (data) {
        // Group by dm_id, get latest per conversation
        const convMap = new Map<string, any>();
        for (const msg of data) {
          if (!convMap.has(msg.dm_id!)) convMap.set(msg.dm_id!, msg);
        }
        setRecentConvos(Array.from(convMap.values()).slice(0, 5));
      }
    };

    fetchOnline();
    fetchRooms();
    fetchRecent();

    // Realtime presence + rooms
    const channel = supabase
      .channel('lobby-presence')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        fetchOnline();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms' }, () => {
        fetchRooms();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => {
        fetchRecent();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const filteredMembers = searchQuery
    ? onlineMembers.filter(m =>
        m.display_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (m.job_title || '').toLowerCase().includes(searchQuery.toLowerCase())
      )
    : onlineMembers;

  const recentRooms = rooms.slice(0, 4);

  // Find profile for a DM partner
  const getDMPartner = (dmId: string, senderId: string) => {
    // dm_id format: dm-<uuid1>-<uuid2> where each uuid is 36 chars
    const raw = dmId.replace('dm-', '');
    const id1 = raw.slice(0, 36);
    const id2 = raw.slice(37); // skip the separator hyphen
    const partnerId = id1 === user?.id ? id2 : id1;
    return onlineMembers.find(m => m.user_id === partnerId);
  };

  return (
    <div className="px-4 pb-4 space-y-6">
      {/* Search bar */}
      <div className="flex items-center gap-2">
        {searchOpen ? (
          <div className="flex items-center gap-2 flex-1">
            <input
              autoFocus
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by name or role..."
              className="flex-1 bg-muted rounded-full px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none"
            />
            <button onClick={() => { setSearchOpen(false); setSearchQuery(''); }} className="text-muted-foreground">
              <X size={20} />
            </button>
          </div>
        ) : (
          <div className="flex-1 flex justify-end">
            <button onClick={() => setSearchOpen(true)} className="text-muted-foreground p-1">
              <Search size={20} />
            </button>
          </div>
        )}
      </div>

      {/* Who's In The Office */}
      <section>
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Who's In The Office</h2>
        <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2">
          {filteredMembers.map((member) => (
            <button
              key={member.id}
              onClick={() => setSelectedMember(member)}
              className="flex flex-col items-center gap-1.5 min-w-[72px]"
            >
              <AvatarCircle
                initials={member.initials}
                colorClass={member.avatar_color}
                size="lg"
                status={(member.is_online ? (member.status as UserStatus) : 'offline')}
              />
              <span className="text-xs font-medium text-foreground truncate w-full text-center">{member.display_name.split(' ')[0]}</span>
              <span className="text-[10px] text-muted-foreground truncate w-full text-center">{member.job_title || member.role}</span>
            </button>
          ))}
          {filteredMembers.length === 0 && (
            <p className="text-xs text-muted-foreground">No matches found</p>
          )}
        </div>
      </section>

      {/* Recent Rooms */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Recent Rooms</h2>
          {isAdmin && (
            <button onClick={() => setCreateRoomOpen(true)} className="flex items-center gap-1 text-xs font-medium text-primary">
              <Plus size={14} /> New Room
            </button>
          )}
        </div>
        <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2">
          {recentRooms.map((room) => (
            <button
              key={room.id}
              onClick={() => navigate(`/room/${room.id}`)}
              className="flex flex-col items-center gap-1.5 min-w-[80px] bg-card rounded-xl p-3"
            >
              <span className="text-2xl">{room.icon}</span>
              <span className="text-xs font-medium text-foreground truncate w-full text-center">{room.name}</span>
            </button>
          ))}
          <button
            onClick={() => setCreateRoomOpen(true)}
            className="flex flex-col items-center justify-center min-w-[80px] bg-card rounded-xl p-3 text-muted-foreground hover:text-foreground transition-colors"
          >
            <Plus size={24} />
            <span className="text-[10px] mt-1">Create</span>
          </button>
        </div>
      </section>

      {/* Recent Conversations */}
      <section>
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Recent Conversations</h2>
        <div className="space-y-1">
          {recentConvos.map((msg) => {
            const partner = getDMPartner(msg.dm_id, msg.sender_id);
            if (!partner) return null;
            return (
              <button
                key={msg.id}
                onClick={() => navigate(`/dm/${partner.user_id}`)}
                className="flex items-center gap-3 w-full p-3 rounded-lg hover:bg-muted/50 transition-colors"
              >
                <AvatarCircle initials={partner.initials} colorClass={partner.avatar_color} status={partner.is_online ? (partner.status as UserStatus) : 'offline'} />
                <div className="flex-1 min-w-0 text-left">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">{partner.display_name}</span>
                    <span className="text-[10px] text-muted-foreground">{getRelativeTime(msg.created_at)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{msg.content}</p>
                </div>
              </button>
            );
          })}
          {recentConvos.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-2">No recent conversations</p>
          )}
        </div>
      </section>

      {/* Member Modal */}
      <AnimatePresence>
        {selectedMember && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-background/60 backdrop-blur-sm"
            onClick={() => setSelectedMember(null)}
          >
            <motion.div
              initial={{ y: 200 }}
              animate={{ y: 0 }}
              exit={{ y: 200 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] bg-card rounded-t-2xl p-6 space-y-4"
            >
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <AvatarCircle initials={selectedMember.initials} colorClass={selectedMember.avatar_color} size="xl" status={selectedMember.is_online ? (selectedMember.status as UserStatus) : 'offline'} />
                  <div>
                    <h3 className="text-lg font-bold text-foreground">{selectedMember.display_name}</h3>
                    <p className="text-sm text-muted-foreground">{selectedMember.job_title || selectedMember.role}</p>
                    {selectedMember.status_message && (
                      <p className="text-xs text-nvxo-green mt-1">"{selectedMember.status_message}"</p>
                    )}
                  </div>
                </div>
                <button onClick={() => setSelectedMember(null)} className="text-muted-foreground">
                  <X size={20} />
                </button>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => { setSelectedMember(null); navigate(`/dm/${selectedMember.user_id}`); }}
                  className="flex-1 flex items-center justify-center gap-2 bg-primary text-primary-foreground py-3 rounded-lg font-medium"
                >
                  <MessageSquare size={18} /> Message
                </button>
                <button
                  onClick={() => { setSelectedMember(null); if (onCallUser) onCallUser(selectedMember.user_id, 'voice'); else navigate(`/dm/${selectedMember.user_id}`); }}
                  disabled={!selectedMember.is_online}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium bg-muted text-foreground disabled:opacity-30"
                >
                  <Phone size={18} />
                </button>
                <button
                  onClick={() => { setSelectedMember(null); if (onCallUser) onCallUser(selectedMember.user_id, 'video'); else navigate(`/dm/${selectedMember.user_id}`); }}
                  disabled={!selectedMember.is_online}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium bg-muted text-foreground disabled:opacity-30"
                >
                  <Video size={18} />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Create Room Modal */}
      <CreateRoomModal open={createRoomOpen} onClose={() => setCreateRoomOpen(false)} />

      {/* Speed Dial FAB */}
      <SpeedDial
        onNewRoom={() => setCreateRoomOpen(true)}
        onInviteMember={() => toast.info('Invite member flow coming soon')}
      />
    </div>
  );
}

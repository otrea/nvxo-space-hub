import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { getRelativeTime, type Profile, type UserStatus } from '@/data/mockData';
import AvatarCircle from '@/components/AvatarCircle';
import { useNavigate } from 'react-router-dom';
import { Plus, Users, Search, X } from 'lucide-react';
import CreateRoomModal from '@/components/CreateRoomModal';
import { useCurrentUser } from '@/hooks/useProfile';

function buildDmId(a: string, b: string) {
  return `dm-${[a, b].sort().join('-')}`;
}

export default function Messages() {
  const navigate = useNavigate();
  const { user, appRole } = useCurrentUser();
  const [activeTab, setActiveTab] = useState<'rooms' | 'dms'>('rooms');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [createRoomOpen, setCreateRoomOpen] = useState(false);
  const [rooms, setRooms] = useState<any[]>([]);
  const [roomMemberCounts, setRoomMemberCounts] = useState<Map<string, number>>(new Map());
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [dmList, setDmList] = useState<any[]>([]);
  const [latestRoomMessages, setLatestRoomMessages] = useState<Map<string, any>>(new Map());

  const canCreateRoom = appRole === 'admin' || appRole === 'superadmin';

  const fetchRooms = async () => {
    const { data } = await supabase.from('rooms').select('*').order('name');
    if (data) setRooms(data);
  };

  const fetchRoomMemberCounts = async () => {
    const { data } = await supabase.from('room_members').select('room_id');
    if (data) {
      const counts = new Map<string, number>();
      data.forEach(rm => counts.set(rm.room_id, (counts.get(rm.room_id) || 0) + 1));
      setRoomMemberCounts(counts);
    }
  };

  const fetchLatestRoomMessages = async () => {
    // Get latest message per room
    const { data } = await supabase
      .from('messages')
      .select('*')
      .not('room_id', 'is', null)
      .order('created_at', { ascending: false })
      .limit(100);
    if (data) {
      const map = new Map<string, any>();
      for (const msg of data) {
        if (msg.room_id && !map.has(msg.room_id)) map.set(msg.room_id, msg);
      }
      setLatestRoomMessages(map);
    }
  };

  const fetchProfiles = async () => {
    const { data } = await supabase.from('profiles').select('*').order('display_name');
    if (data) setProfiles(data as unknown as Profile[]);
  };

  const fetchDMs = async () => {
    if (!user) return;
    // Fetch DMs involving current user — dm_id format is dm-{sortedUuid1}-{sortedUuid2}
    const { data } = await supabase
      .from('messages')
      .select('*')
      .not('dm_id', 'is', null)
      .or(`sender_id.eq.${user.id},dm_id.ilike.%${user.id}%`)
      .order('created_at', { ascending: false })
      .limit(200);
    if (data) {
      const convMap = new Map<string, any>();
      for (const msg of data) {
        if (!convMap.has(msg.dm_id!)) convMap.set(msg.dm_id!, msg);
      }
      setDmList(Array.from(convMap.values()));
    }
  };

  useEffect(() => {
    if (!user) return;

    fetchRooms();
    fetchRoomMemberCounts();
    fetchLatestRoomMessages();
    fetchProfiles();
    fetchDMs();

    // Realtime subscriptions
    const roomsChannel = supabase
      .channel('messages-page-rooms')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms' }, () => {
        fetchRooms();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'room_members' }, () => {
        fetchRoomMemberCounts();
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, () => {
        fetchLatestRoomMessages();
        fetchDMs();
      })
      .subscribe();

    return () => { supabase.removeChannel(roomsChannel); };
  }, [user]);

  const getDMPartner = (dmId: string, senderId: string) => {
    if (!user) return profiles.find(m => m.user_id === senderId);

    if (senderId !== user.id && buildDmId(user.id, senderId) === dmId) {
      return profiles.find(m => m.user_id === senderId);
    }

    return (
      profiles.find(m => m.user_id !== user.id && buildDmId(user.id, m.user_id) === dmId) ||
      profiles.find(m => m.user_id === senderId)
    );
  };

  const filteredRooms = searchQuery
    ? rooms.filter(r => r.name.toLowerCase().includes(searchQuery.toLowerCase()))
    : rooms;

  const filteredDMs = searchQuery
    ? dmList.filter(d => {
        const partner = getDMPartner(d.dm_id, d.sender_id);
        return partner?.display_name.toLowerCase().includes(searchQuery.toLowerCase());
      })
    : dmList;

  return (
    <div className="px-4 pb-4">
      <div className="flex items-center gap-2 mb-4">
        {searchOpen ? (
          <div className="flex items-center gap-2 flex-1">
            <input autoFocus value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search..." className="flex-1 bg-muted rounded-full px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none" />
            <button onClick={() => { setSearchOpen(false); setSearchQuery(''); }} className="text-muted-foreground"><X size={20} /></button>
          </div>
        ) : (
          <>
            <div className="flex gap-2 flex-1">
              <button onClick={() => setActiveTab('rooms')}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${activeTab === 'rooms' ? 'bg-secondary text-secondary-foreground' : 'bg-muted text-muted-foreground'}`}>Rooms</button>
              <button onClick={() => setActiveTab('dms')}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${activeTab === 'dms' ? 'bg-secondary text-secondary-foreground' : 'bg-muted text-muted-foreground'}`}>Direct Messages</button>
            </div>
            <button onClick={() => setSearchOpen(true)} className="text-muted-foreground p-1"><Search size={20} /></button>
          </>
        )}
      </div>

      {activeTab === 'rooms' && (
        <div className="space-y-1">
          {canCreateRoom && (
            <button onClick={() => setCreateRoomOpen(true)} className="flex items-center gap-2 w-full p-3 rounded-lg hover:bg-muted/50 transition-colors text-secondary">
              <Plus size={20} /><span className="text-sm font-medium">Create Room</span>
            </button>
          )}
          {filteredRooms.map((room) => {
            const lastMsg = latestRoomMessages.get(room.id);
            const memberCount = roomMemberCounts.get(room.id) || 0;
            return (
              <button key={room.id} onClick={() => navigate(`/room/${room.id}`)} className="flex items-center gap-3 w-full p-3 rounded-lg hover:bg-muted/50 transition-colors">
                <span className="text-2xl">{room.icon}</span>
                <div className="flex-1 min-w-0 text-left">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">{room.name}</span>
                    <span className="flex items-center gap-1 text-[10px] text-muted-foreground"><Users size={10} /> {memberCount}</span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {lastMsg ? `${lastMsg.sender_name}: ${lastMsg.content}` : (room.description || 'No messages yet')}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {activeTab === 'dms' && (
        <div className="space-y-1">
          {filteredDMs.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No conversations yet</p>}
          {filteredDMs.map((dm) => {
            const partner = getDMPartner(dm.dm_id, dm.sender_id);
            if (!partner) return null;
            return (
              <button key={dm.id} onClick={() => navigate(`/dm/${partner.user_id}`)} className="flex items-center gap-3 w-full p-3 rounded-lg hover:bg-muted/50 transition-colors">
                <AvatarCircle initials={partner.initials} colorClass={partner.avatar_color} status={partner.is_online ? (partner.status as UserStatus) : 'offline'} />
                <div className="flex-1 min-w-0 text-left">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">{partner.display_name}</span>
                    <span className="text-[10px] text-muted-foreground">{getRelativeTime(dm.created_at)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{dm.content}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <CreateRoomModal open={createRoomOpen} onClose={() => setCreateRoomOpen(false)} />
    </div>
  );
}

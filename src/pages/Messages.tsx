import { rooms, teamMembers, messages, getRelativeTime } from '@/data/mockData';
import AvatarCircle from '@/components/AvatarCircle';
import { useNavigate } from 'react-router-dom';
import { Plus, Users, Search, X } from 'lucide-react';
import { useState } from 'react';
import CreateRoomModal from '@/components/CreateRoomModal';

// Mock current user role — swap to real auth later
const currentUserRole: 'admin' | 'superadmin' | 'member' = 'admin';

export default function Messages() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'rooms' | 'dms'>('rooms');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [createRoomOpen, setCreateRoomOpen] = useState(false);

  const dmList = [
    { member: teamMembers[2], lastMessage: 'Can you review the architecture doc?', time: messages[5].createdAt, unread: 2 },
    { member: teamMembers[1], lastMessage: 'Client meeting moved to 4pm', time: messages[6].createdAt, unread: 0 },
    { member: teamMembers[4], lastMessage: 'Sent the brand kit to your email', time: messages[7].createdAt, unread: 1 },
  ];

  const canCreateRoom = currentUserRole === 'admin' || currentUserRole === 'superadmin';

  const filteredRooms = searchQuery
    ? rooms.filter(r => r.name.toLowerCase().includes(searchQuery.toLowerCase()))
    : rooms;

  const filteredDMs = searchQuery
    ? dmList.filter(d => d.member.name.toLowerCase().includes(searchQuery.toLowerCase()))
    : dmList;

  return (
    <div className="px-4 pb-4">
      {/* Header with search */}
      <div className="flex items-center gap-2 mb-4">
        {searchOpen ? (
          <div className="flex items-center gap-2 flex-1">
            <input
              autoFocus
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search..."
              className="flex-1 bg-muted rounded-full px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none"
            />
            <button onClick={() => { setSearchOpen(false); setSearchQuery(''); }} className="text-muted-foreground">
              <X size={20} />
            </button>
          </div>
        ) : (
          <>
            <div className="flex gap-2 flex-1">
              <button
                onClick={() => setActiveTab('rooms')}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${activeTab === 'rooms' ? 'bg-secondary text-secondary-foreground' : 'bg-muted text-muted-foreground'}`}
              >
                Rooms
              </button>
              <button
                onClick={() => setActiveTab('dms')}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${activeTab === 'dms' ? 'bg-secondary text-secondary-foreground' : 'bg-muted text-muted-foreground'}`}
              >
                Direct Messages
              </button>
            </div>
            <button onClick={() => setSearchOpen(true)} className="text-muted-foreground p-1">
              <Search size={20} />
            </button>
          </>
        )}
      </div>

      {activeTab === 'rooms' && (
        <div className="space-y-1">
          {/* Search bar for rooms */}
          <div className="mb-3">
            <input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search rooms..."
              className="w-full bg-muted rounded-full px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none"
            />
          </div>

          {canCreateRoom && (
            <button
              onClick={() => setCreateRoomOpen(true)}
              className="flex items-center gap-2 w-full p-3 rounded-lg hover:bg-muted/50 transition-colors text-secondary"
            >
              <Plus size={20} />
              <span className="text-sm font-medium">Create Room</span>
            </button>
          )}

          {filteredRooms.map((room) => (
            <button
              key={room.id}
              onClick={() => navigate(`/room/${room.id}`)}
              className="flex items-center gap-3 w-full p-3 rounded-lg hover:bg-muted/50 transition-colors"
            >
              <span className="text-2xl">{room.icon}</span>
              <div className="flex-1 min-w-0 text-left">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">{room.name}</span>
                  <div className="flex items-center gap-1.5">
                    {room.activeUsers > 0 && (
                      <span className="flex items-center gap-1 text-[10px] text-secondary">
                        <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                        {room.activeUsers}
                      </span>
                    )}
                    <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                      <Users size={10} /> {room.members.length}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground truncate">{room.description}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      {activeTab === 'dms' && (
        <div className="space-y-1">
          {filteredDMs.map((dm) => (
            <button
              key={dm.member.id}
              onClick={() => navigate(`/dm/${dm.member.id}`)}
              className="flex items-center gap-3 w-full p-3 rounded-lg hover:bg-muted/50 transition-colors"
            >
              <AvatarCircle initials={dm.member.initials} colorClass={dm.member.avatarColor} status={dm.member.status} />
              <div className="flex-1 min-w-0 text-left">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">{dm.member.name}</span>
                  <span className="text-[10px] text-muted-foreground">{getRelativeTime(dm.time)}</span>
                </div>
                <p className="text-xs text-muted-foreground truncate">{dm.lastMessage}</p>
              </div>
              {dm.unread > 0 && (
                <span className="bg-secondary text-secondary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                  {dm.unread}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      <CreateRoomModal open={createRoomOpen} onClose={() => setCreateRoomOpen(false)} />
    </div>
  );
}

import { rooms, teamMembers, messages, getRelativeTime } from '@/data/mockData';
import AvatarCircle from '@/components/AvatarCircle';
import { useNavigate } from 'react-router-dom';
import { Plus, Users } from 'lucide-react';
import { useState } from 'react';

export default function Messages() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'rooms' | 'dms'>('rooms');

  const dmList = [
    { member: teamMembers[2], lastMessage: 'Can you review the architecture doc?', time: messages[5].createdAt, unread: 2 },
    { member: teamMembers[1], lastMessage: 'Client meeting moved to 4pm', time: messages[6].createdAt, unread: 0 },
    { member: teamMembers[4], lastMessage: 'Sent the brand kit to your email', time: messages[7].createdAt, unread: 1 },
  ];

  return (
    <div className="px-4 pb-4">
      {/* Tabs */}
      <div className="flex gap-2 mb-4">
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

      {activeTab === 'rooms' && (
        <div className="space-y-1">
          {rooms.map((room) => (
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
          {dmList.map((dm) => (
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
    </div>
  );
}

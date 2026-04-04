import { useState } from 'react';
import { teamMembers, rooms, messages, getRelativeTime, TeamMember } from '@/data/mockData';
import AvatarCircle from '@/components/AvatarCircle';
import { MessageSquare, Phone, Video, X, Search, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

export default function Lobby() {
  const navigate = useNavigate();
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const dmConversations = [
    { member: teamMembers[2], lastMessage: 'Can you review the architecture doc?', time: messages[5].createdAt, unread: 2 },
    { member: teamMembers[1], lastMessage: 'Client meeting moved to 4pm', time: messages[6].createdAt, unread: 0 },
    { member: teamMembers[4], lastMessage: 'Sent the brand kit to your email', time: messages[7].createdAt, unread: 1 },
    { member: teamMembers[3], lastMessage: 'MiCA compliance update ready', time: new Date(Date.now() - 7200000), unread: 0 },
  ];

  const recentRooms = rooms.slice(0, 4);

  const filteredMembers = searchQuery
    ? teamMembers.filter(m =>
        m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.role.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : teamMembers;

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
              <AvatarCircle initials={member.initials} colorClass={member.avatarColor} size="lg" status={member.status} />
              <span className="text-xs font-medium text-foreground truncate w-full text-center">{member.name.split(' ')[0]}</span>
              <span className="text-[10px] text-muted-foreground truncate w-full text-center">{member.role.split(' ')[0]}</span>
            </button>
          ))}
          {filteredMembers.length === 0 && (
            <p className="text-xs text-muted-foreground">No matches found</p>
          )}
        </div>
      </section>

      {/* Recent Conversations */}
      <section>
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Recent Conversations</h2>
        <div className="space-y-1">
          {dmConversations.map((convo) => (
            <button
              key={convo.member.id}
              onClick={() => navigate(`/dm/${convo.member.id}`)}
              className="flex items-center gap-3 w-full p-3 rounded-lg hover:bg-muted/50 transition-colors"
            >
              <AvatarCircle initials={convo.member.initials} colorClass={convo.member.avatarColor} status={convo.member.status} />
              <div className="flex-1 min-w-0 text-left">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">{convo.member.name}</span>
                  <span className="text-[10px] text-muted-foreground">{getRelativeTime(convo.time)}</span>
                </div>
                <p className="text-xs text-muted-foreground truncate">{convo.lastMessage}</p>
              </div>
              {convo.unread > 0 && (
                <span className="bg-secondary text-secondary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                  {convo.unread}
                </span>
              )}
            </button>
          ))}
        </div>
      </section>

      {/* Recent Rooms */}
      <section>
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Recent Rooms</h2>
        <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2">
          {recentRooms.map((room) => (
            <button
              key={room.id}
              onClick={() => navigate(`/room/${room.id}`)}
              className="flex flex-col items-center gap-1.5 min-w-[80px] bg-card rounded-xl p-3"
            >
              <span className="text-2xl">{room.icon}</span>
              <span className="text-xs font-medium text-foreground truncate w-full text-center">{room.name}</span>
              {room.activeUsers > 0 && (
                <span className="flex items-center gap-1 text-[10px] text-secondary">
                  <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                  {room.activeUsers}
                </span>
              )}
            </button>
          ))}
          <button
            onClick={() => navigate('/messages')}
            className="flex flex-col items-center justify-center min-w-[80px] bg-card rounded-xl p-3 text-muted-foreground hover:text-foreground transition-colors"
          >
            <Plus size={24} />
            <span className="text-[10px] mt-1">All Rooms</span>
          </button>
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
                  <AvatarCircle initials={selectedMember.initials} colorClass={selectedMember.avatarColor} size="xl" status={selectedMember.status} />
                  <div>
                    <h3 className="text-lg font-bold text-foreground">{selectedMember.name}</h3>
                    <p className="text-sm text-muted-foreground">{selectedMember.role}</p>
                    {selectedMember.statusMessage && (
                      <p className="text-xs text-nvxo-green mt-1">"{selectedMember.statusMessage}"</p>
                    )}
                  </div>
                </div>
                <button onClick={() => setSelectedMember(null)} className="text-muted-foreground">
                  <X size={20} />
                </button>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => { setSelectedMember(null); navigate(`/dm/${selectedMember.id}`); }}
                  className="flex-1 flex items-center justify-center gap-2 bg-primary text-primary-foreground py-3 rounded-lg font-medium"
                >
                  <MessageSquare size={18} /> Message
                </button>
                <button
                  disabled={selectedMember.status !== 'online'}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium bg-muted text-foreground disabled:opacity-30"
                >
                  <Phone size={18} />
                </button>
                <button
                  disabled={selectedMember.status !== 'online'}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium bg-muted text-foreground disabled:opacity-30"
                >
                  <Video size={18} />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

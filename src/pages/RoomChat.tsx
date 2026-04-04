import { useParams, useNavigate } from 'react-router-dom';
import { rooms, messages, teamMembers, getRelativeTime } from '@/data/mockData';
import AvatarCircle from '@/components/AvatarCircle';
import { ArrowLeft, Phone, Pin, Send, Paperclip, Smile, Mic } from 'lucide-react';
import { useState } from 'react';

export default function RoomChat() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [input, setInput] = useState('');
  const room = rooms.find(r => r.id === id);
  const roomMessages = messages.filter(m => m.roomId === id).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const pinnedMsgs = roomMessages.filter(m => m.isPinned);

  if (!room) return <div className="p-4 text-muted-foreground">Room not found</div>;

  const getMember = (senderId: string) => teamMembers.find(m => m.id === senderId);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border shrink-0">
        <button onClick={() => navigate('/messages')} className="text-muted-foreground"><ArrowLeft size={20} /></button>
        <span className="text-xl">{room.icon}</span>
        <div className="flex-1 min-w-0">
          <h2 className="text-sm font-bold text-foreground">{room.name}</h2>
          <span className="text-[10px] text-muted-foreground">{room.members.length} members</span>
        </div>
        <button className="text-muted-foreground"><Phone size={18} /></button>
      </div>

      {/* Active banner */}
      {room.activeUsers > 0 && (
        <div className="bg-secondary/10 border-b border-secondary/20 px-4 py-2 text-xs text-secondary font-medium">
          🟢 {room.activeUsers} people here now — tap to start call
        </div>
      )}

      {/* Pinned */}
      {pinnedMsgs.length > 0 && (
        <div className="px-4 py-2 border-b border-border bg-muted/30">
          <div className="flex items-center gap-1.5 text-[10px] text-secondary font-medium mb-1">
            <Pin size={10} /> Pinned
          </div>
          {pinnedMsgs.map(m => (
            <p key={m.id} className="text-xs text-muted-foreground truncate">{m.senderName}: {m.content}</p>
          ))}
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {roomMessages.map((msg) => {
          const isSelf = msg.senderId === '1';
          const member = getMember(msg.senderId);
          return (
            <div key={msg.id} className={`flex gap-2 ${isSelf ? 'justify-end' : 'justify-start'}`}>
              {!isSelf && member && (
                <AvatarCircle initials={member.initials} colorClass={member.avatarColor} size="sm" showStatus={false} />
              )}
              <div className={`max-w-[75%] ${isSelf ? 'bg-bubble-sent' : 'bg-bubble-received'} rounded-2xl px-3 py-2`}>
                {!isSelf && <p className="text-[10px] text-nvxo-green font-medium mb-0.5">{msg.senderName}</p>}
                <p className={`text-sm ${isSelf ? 'text-primary-foreground' : 'text-foreground'}`}>{msg.content}</p>
                <p className="text-[9px] text-muted-foreground mt-1 text-right">{getRelativeTime(msg.createdAt)}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Input */}
      <div className="flex items-center gap-2 px-3 py-2 border-t border-border shrink-0 bg-card">
        <button className="text-muted-foreground p-1"><Paperclip size={18} /></button>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Message..."
          className="flex-1 bg-muted rounded-full px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none"
        />
        <button className="text-muted-foreground p-1"><Smile size={18} /></button>
        <button className="text-muted-foreground p-1"><Mic size={18} /></button>
        <button className="bg-primary text-primary-foreground rounded-full p-2"><Send size={16} /></button>
      </div>
    </div>
  );
}

import { useParams, useNavigate } from 'react-router-dom';
import { teamMembers, messages, getRelativeTime } from '@/data/mockData';
import AvatarCircle from '@/components/AvatarCircle';
import { ArrowLeft, Phone, Video, Send, Paperclip, Smile, Mic } from 'lucide-react';
import { useState } from 'react';

export default function DMChat() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [input, setInput] = useState('');
  const member = teamMembers.find(m => m.id === id);

  if (!member) return <div className="p-4 text-muted-foreground">User not found</div>;

  const dmId = `dm-1-${id}`;
  const dmMessages = messages.filter(m => m.dmId === dmId).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const isOnline = member.status === 'online';

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border shrink-0">
        <button onClick={() => navigate(-1)} className="text-muted-foreground"><ArrowLeft size={20} /></button>
        <AvatarCircle initials={member.initials} colorClass={member.avatarColor} status={member.status} />
        <div className="flex-1 min-w-0">
          <h2 className="text-sm font-bold text-foreground">{member.name}</h2>
          {isOnline ? (
            <span className="text-[10px] text-secondary font-medium flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" /> Available
            </span>
          ) : (
            <span className="text-[10px] text-muted-foreground">
              Last seen {getRelativeTime(member.lastSeen)}
            </span>
          )}
        </div>
        <button disabled={!isOnline} className="text-muted-foreground disabled:opacity-30 p-1"><Phone size={18} /></button>
        <button disabled={!isOnline} className="text-muted-foreground disabled:opacity-30 p-1"><Video size={18} /></button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {dmMessages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-2 text-muted-foreground">
            <AvatarCircle initials={member.initials} colorClass={member.avatarColor} size="xl" status={member.status} />
            <p className="text-sm font-medium text-foreground">{member.name}</p>
            <p className="text-xs">{member.role}</p>
            <p className="text-xs mt-2">Start a conversation</p>
          </div>
        )}
        {dmMessages.map((msg) => {
          const isSelf = msg.senderId === '1';
          return (
            <div key={msg.id} className={`flex ${isSelf ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[75%] ${isSelf ? 'bg-bubble-sent' : 'bg-bubble-received'} rounded-2xl px-3 py-2`}>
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

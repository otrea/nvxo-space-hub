import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { getRelativeTime, type Profile, type UserStatus } from '@/data/mockData';
import AvatarCircle from '@/components/AvatarCircle';
import { ArrowLeft, Phone, Send, Paperclip, Smile, Mic, X } from 'lucide-react';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useCurrentUser } from '@/hooks/useProfile';
import { toast } from 'sonner';
import { useVoiceRecorder } from '@/hooks/useVoiceRecorder';
import { useTypingIndicator } from '@/hooks/useTypingIndicator';
import MessageTicks from '@/components/MessageTicks';
import MessageContextMenu from '@/components/MessageContextMenu';

function getDmId(a: string, b: string) {
  return `dm-${[a, b].sort().join('-')}`;
}

import type { CallType } from '@/hooks/useWebRTCCall';

interface DMChatProps {
  onCallUser?: (partnerId: string, type?: CallType) => void;
}

export default function DMChat({ onCallUser }: DMChatProps) {
  const { id: partnerId } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useCurrentUser();
  const [input, setInput] = useState('');
  const [partner, setPartner] = useState<Profile | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [editingMsg, setEditingMsg] = useState<any | null>(null);
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());
  const scrollRef = useRef<HTMLDivElement>(null);
  const messageInputRef = useRef<HTMLInputElement>(null);

  const dmId = user && partnerId ? getDmId(user.id, partnerId) : '';

  const onVoiceRecorded = useCallback(async (fileUrl: string, fileName: string) => {
    if (!user || !profile || !dmId) return;
    await supabase.from('messages').insert({
      dm_id: dmId,
      sender_id: user.id,
      sender_name: profile.display_name,
      sender_avatar: profile.avatar_color,
      content: '🎤 Voice message',
      type: 'file',
      file_url: fileUrl,
      file_name: fileName,
    });
  }, [user, profile, dmId]);

  const { recording, toggleRecording } = useVoiceRecorder({ userId: user?.id, onRecorded: onVoiceRecorded });
  const { isPartnerTyping, broadcastTyping } = useTypingIndicator(dmId, user?.id);

  useEffect(() => {
    if (!partnerId) return;
    supabase.from('profiles').select('*').eq('user_id', partnerId).single().then(({ data }) => {
      if (data) setPartner(data as unknown as Profile);
    });

    // Realtime presence updates for partner
    const presenceChannel = supabase
      .channel(`partner-presence-${partnerId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `user_id=eq.${partnerId}` }, (payload) => {
        setPartner(payload.new as unknown as Profile);
      })
      .subscribe();

    return () => { supabase.removeChannel(presenceChannel); };
  }, [partnerId]);

  useEffect(() => {
    if (!dmId) return;
    const fetchMessages = async () => {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('dm_id', dmId)
        .order('created_at', { ascending: true });
      if (data) setMessages(data);
    };
    fetchMessages();

    const channel = supabase
      .channel(`dm-${dmId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `dm_id=eq.${dmId}` }, (payload) => {
        setMessages(prev => [...prev, payload.new]);
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages', filter: `dm_id=eq.${dmId}` }, (payload) => {
        setMessages(prev => prev.map(m => m.id === payload.new.id ? payload.new : m));
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages', filter: `dm_id=eq.${dmId}` }, (payload) => {
        setMessages(prev => prev.filter(m => m.id !== (payload.old as any).id));
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [dmId]);

  useEffect(() => {
    if (!dmId || !user) return;
    const markRead = async () => {
      await supabase
        .from('messages')
        .update({ read_at: new Date().toISOString() })
        .eq('dm_id', dmId)
        .neq('sender_id', user.id)
        .is('read_at', null);
    };
    markRead();
  }, [dmId, user, messages]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const handleEditStart = (msg: any) => {
    setEditingMsg(msg);
    setInput(msg.content);
    messageInputRef.current?.focus();
  };

  const cancelEdit = () => {
    setEditingMsg(null);
    setInput('');
  };

  const handleHide = (msgId: string) => {
    setHiddenIds(prev => new Set(prev).add(msgId));
  };

  const sendMessage = async () => {
    if (!input.trim() || !user || !profile) return;
    const content = input.trim();

    if (editingMsg) {
      const { error } = await supabase.from('messages').update({ content }).eq('id', editingMsg.id);
      if (error) toast.error('Failed to edit');
      else toast.success('Message edited');
      setEditingMsg(null);
      setInput('');
      return;
    }

    const { error } = await supabase.from('messages').insert({
      dm_id: dmId,
      sender_id: user.id,
      sender_name: profile.display_name,
      sender_avatar: profile.avatar_color,
      content,
      type: 'text',
    });
    if (error) toast.error('Failed to send');
    setInput('');

    if (!error && partnerId) {
      supabase.functions.invoke('send-push', {
        body: { recipientUserId: partnerId, title: profile.display_name, body: content.slice(0, 80) },
      }).catch(() => {});
    }
  };

  if (!partner) return <div className="p-4 text-muted-foreground">Loading...</div>;

  const isOnline = partner.is_online;

  const handleCall = () => {
    if (!partnerId || !isOnline) return;
    if (onCallUser) {
      onCallUser(partnerId);
    } else {
      toast.error('Calling not available');
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border shrink-0">
        <button onClick={() => navigate(-1)} className="text-muted-foreground"><ArrowLeft size={20} /></button>
        <AvatarCircle initials={partner.initials} colorClass={partner.avatar_color} status={isOnline ? (partner.status as UserStatus) : 'offline'} />
        <div className="flex-1 min-w-0">
          <h2 className="text-sm font-bold text-foreground">{partner.display_name}</h2>
          {isOnline ? (
            <span className="text-[10px] text-secondary font-medium flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" /> Available
            </span>
          ) : (
            <span className="text-[10px] text-muted-foreground">
              Last seen {partner.last_seen ? getRelativeTime(partner.last_seen) : 'recently'}
            </span>
          )}
        </div>
        <button onClick={handleCall} disabled={!isOnline} className="text-muted-foreground disabled:opacity-30 p-1"><Phone size={18} /></button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-2 text-muted-foreground">
            <AvatarCircle initials={partner.initials} colorClass={partner.avatar_color} size="xl" status={isOnline ? (partner.status as UserStatus) : 'offline'} />
            <p className="text-sm font-medium text-foreground">{partner.display_name}</p>
            <p className="text-xs">{partner.job_title || partner.role}</p>
            <p className="text-xs mt-2">Start a conversation</p>
          </div>
        )}
        {messages.map((msg) => {
          if (hiddenIds.has(msg.id)) return null;
          const isSelf = msg.sender_id === user?.id;
          return (
            <div key={msg.id} className={`flex ${isSelf ? 'justify-end' : 'justify-start'}`}>
              <MessageContextMenu message={msg} isSelf={isSelf} onEditStart={handleEditStart} onHide={handleHide} hiddenIds={hiddenIds}>
                <div className={`max-w-[75%] ${isSelf ? 'bg-bubble-sent ml-auto' : 'bg-bubble-received'} rounded-2xl px-3 py-2`}>
                  <p className={`text-sm whitespace-pre-wrap ${isSelf ? 'text-primary-foreground' : 'text-foreground'}`}>{msg.content}</p>
                  <p className="text-[9px] text-muted-foreground mt-1 text-right flex items-center justify-end gap-0.5">
                    {getRelativeTime(msg.created_at)}
                    {isSelf && <MessageTicks isRead={!!msg.read_at} />}
                  </p>
                </div>
              </MessageContextMenu>
            </div>
          );
        })}
      </div>

      {/* Typing indicator */}
      {isPartnerTyping && (
        <div className="px-4 py-1.5 text-xs text-muted-foreground italic flex items-center gap-1.5">
          <span className="flex gap-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce [animation-delay:0ms]" />
            <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce [animation-delay:150ms]" />
            <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce [animation-delay:300ms]" />
          </span>
          {partner?.display_name} is typing…
        </div>
      )}

      {/* Edit banner */}
      {editingMsg && (
        <div className="flex items-center gap-2 px-3 py-1.5 border-t border-border bg-muted/50 text-xs text-muted-foreground">
          <span className="flex-1 truncate">Editing: {editingMsg.content}</span>
          <button onClick={cancelEdit}><X size={14} /></button>
        </div>
      )}

      {/* Input */}
      <div className="flex items-center gap-2 px-3 py-2 border-t border-border shrink-0 bg-card">
        <button className="text-muted-foreground p-1"><Paperclip size={18} /></button>
        <input
          ref={messageInputRef}
          value={input}
          onChange={e => { setInput(e.target.value); broadcastTyping(); }}
          onKeyDown={e => e.key === 'Enter' && sendMessage()}
          placeholder={editingMsg ? 'Edit message…' : 'Message...'}
          className="flex-1 bg-muted rounded-full px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none"
        />
        <button onClick={() => messageInputRef.current?.focus()} className="text-muted-foreground p-1" aria-label="Emoji"><Smile size={18} /></button>
        <button onClick={toggleRecording} className={`p-1 ${recording ? 'text-red-500 animate-pulse' : 'text-muted-foreground'}`} aria-label={recording ? 'Stop recording' : 'Record voice'}><Mic size={18} /></button>
        <button onClick={sendMessage} className="bg-primary text-primary-foreground rounded-full p-2"><Send size={16} /></button>
      </div>
    </div>
  );
}

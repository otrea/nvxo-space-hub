import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { getRelativeTime, type Profile, type UserStatus } from '@/data/mockData';
import AvatarCircle from '@/components/AvatarCircle';
import { ArrowLeft, Phone, Video, Pin, Send, Paperclip, Smile, Mic, Users, X } from 'lucide-react';
import CallRoom from '@/components/CallRoom';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useCurrentUser } from '@/hooks/useProfile';
import { toast } from 'sonner';
import { useVoiceRecorder } from '@/hooks/useVoiceRecorder';
import MessageTicks from '@/components/MessageTicks';
import RoomMembersPanel from '@/components/RoomMembersPanel';
import MessageContextMenu from '@/components/MessageContextMenu';
import { useAuth } from '@/hooks/useAuth';

export default function RoomChat() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useCurrentUser();
  const { appRole } = useAuth();
  const isAdmin = appRole === 'admin' || appRole === 'superadmin';
  const [membersOpen, setMembersOpen] = useState(false);
  const [memberCount, setMemberCount] = useState(0);
  const [input, setInput] = useState('');
  const [callActive, setCallActive] = useState(false);
  const [room, setRoom] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<Map<string, Profile>>(new Map());
  const [uploading, setUploading] = useState(false);
  const [editingMsg, setEditingMsg] = useState<any | null>(null);
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messageInputRef = useRef<HTMLInputElement>(null);

  const onVoiceRecorded = useCallback(async (fileUrl: string, fileName: string) => {
    if (!user || !profile || !id) return;
    await supabase.from('messages').insert({
      room_id: id,
      sender_id: user.id,
      sender_name: profile.display_name,
      sender_avatar: profile.avatar_color,
      content: '🎤 Voice message',
      type: 'file',
      file_url: fileUrl,
      file_name: fileName,
    });
  }, [user, profile, id]);

  const { recording, toggleRecording } = useVoiceRecorder({ userId: user?.id, onRecorded: onVoiceRecorded });

  useEffect(() => {
    if (!id) return;
    supabase.from('rooms').select('*').eq('id', id).single().then(({ data }) => {
      if (data) setRoom(data);
    });
    const fetchMessages = async () => {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('room_id', id)
        .order('created_at', { ascending: true });
      if (data) setMessages(data);
    };
    fetchMessages();
    supabase.from('profiles').select('*').then(({ data }) => {
      if (data) {
        const map = new Map<string, Profile>();
        data.forEach(p => map.set(p.user_id, p as unknown as Profile));
        setProfiles(map);
      }
    });

    supabase.from('room_members').select('id', { count: 'exact', head: true }).eq('room_id', id).then(({ count }) => {
      setMemberCount(count || 0);
    });

    const channel = supabase
      .channel(`room-${id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `room_id=eq.${id}` }, (payload) => {
        setMessages(prev => [...prev, payload.new]);
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages', filter: `room_id=eq.${id}` }, (payload) => {
        setMessages(prev => prev.map(m => m.id === payload.new.id ? payload.new : m));
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages', filter: `room_id=eq.${id}` }, (payload) => {
        setMessages(prev => prev.filter(m => m.id !== (payload.old as any).id));
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'room_members', filter: `room_id=eq.${id}` }, () => {
        supabase.from('room_members').select('id', { count: 'exact', head: true }).eq('room_id', id).then(({ count }) => {
          setMemberCount(count || 0);
        });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [id]);

  const [readReceipts, setReadReceipts] = useState<Map<string, boolean>>(new Map());

  useEffect(() => {
    if (!id || !user) return;
    const markAndFetch = async () => {
      const { data: msgs } = await supabase
        .from('messages')
        .select('id')
        .eq('room_id', id)
        .neq('sender_id', user.id);
      if (msgs && msgs.length > 0) {
        const inserts = msgs.map(m => ({ message_id: m.id, user_id: user.id }));
        await supabase.from('message_reads').upsert(inserts, { onConflict: 'message_id,user_id', ignoreDuplicates: true });
      }

      const { data: myMsgs } = await supabase
        .from('messages')
        .select('id')
        .eq('room_id', id)
        .eq('sender_id', user.id);
      if (myMsgs && myMsgs.length > 0) {
        const myIds = myMsgs.map(m => m.id);
        const { data: reads } = await supabase
          .from('message_reads')
          .select('message_id')
          .in('message_id', myIds);
        const map = new Map<string, boolean>();
        reads?.forEach(r => map.set(r.message_id, true));
        setReadReceipts(map);
      }
    };
    markAndFetch();
  }, [id, user, messages.length]);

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
      room_id: id,
      sender_id: user.id,
      sender_name: profile.display_name,
      sender_avatar: profile.avatar_color,
      content,
      type: 'text',
    });
    if (error) toast.error('Failed to send message');
    setInput('');

    if (!error && id) {
      const { data: rm } = await supabase.from('room_members').select('user_id').eq('room_id', id);
      if (rm) {
        const others = rm.filter(m => m.user_id !== user.id);
        others.forEach(({ user_id }) => {
          supabase.functions.invoke('send-push', {
            body: { recipientUserId: user_id, title: profile.display_name, body: content.slice(0, 80) },
          }).catch(() => {});
        });
      }
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !profile) return;
    setUploading(true);
    try {
      const path = `${user.id}/${Date.now()}-${file.name}`;
      const { error: uploadError } = await supabase.storage.from('shared-files').upload(path, file);
      if (uploadError) throw uploadError;
      const { data: urlData } = supabase.storage.from('shared-files').getPublicUrl(path);

      await supabase.from('messages').insert({
        room_id: id,
        sender_id: user.id,
        sender_name: profile.display_name,
        sender_avatar: profile.avatar_color,
        content: `📎 ${file.name}`,
        type: 'file',
        file_url: urlData.publicUrl,
        file_name: file.name,
      });

      await supabase.from('shared_files').insert({
        name: file.name,
        url: urlData.publicUrl,
        type: file.type.startsWith('image') ? 'image' : 'document',
        size: `${(file.size / 1024).toFixed(0)} KB`,
        shared_by: profile.display_name,
        shared_by_avatar: profile.avatar_color,
        room_name: room?.name || '',
        room_id: id,
      });

      toast.success('File uploaded');
    } catch (err: any) {
      toast.error(err.message || 'Upload failed');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  if (!room) return <div className="p-4 text-muted-foreground">Loading...</div>;

  const pinnedMsgs = messages.filter(m => m.is_pinned);

  return (
    <>
    {callActive && <CallRoom roomName={`room-${id}`} onLeave={() => setCallActive(false)} />}
    {id && <RoomMembersPanel open={membersOpen} onClose={() => setMembersOpen(false)} roomId={id} isAdmin={isAdmin} />}
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border shrink-0">
        <button onClick={() => navigate('/messages')} className="text-muted-foreground"><ArrowLeft size={20} /></button>
        <span className="text-xl">{room.icon}</span>
        <div className="flex-1 min-w-0">
          <h2 className="text-sm font-bold text-foreground">{room.name}</h2>
          <span className="text-[10px] text-muted-foreground">{memberCount} members</span>
        </div>
        <button onClick={() => setMembersOpen(true)} className="text-muted-foreground hover:text-secondary p-1" aria-label="Members"><Users size={18} /></button>
        <button onClick={() => setCallActive(true)} className="text-muted-foreground hover:text-secondary"><Phone size={18} /></button>
        <button onClick={() => setCallActive(true)} className="text-muted-foreground hover:text-secondary"><Video size={18} /></button>
      </div>

      {/* Pinned */}
      {pinnedMsgs.length > 0 && (
        <div className="px-4 py-2 border-b border-border bg-muted/30">
          <div className="flex items-center gap-1.5 text-[10px] text-secondary font-medium mb-1"><Pin size={10} /> Pinned</div>
          {pinnedMsgs.map(m => (
            <p key={m.id} className="text-xs text-muted-foreground truncate">{m.sender_name}: {m.content}</p>
          ))}
        </div>
      )}

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {messages.map((msg) => {
          if (hiddenIds.has(msg.id)) return null;
          const isSelf = msg.sender_id === user?.id;
          const member = profiles.get(msg.sender_id);
          return (
            <div key={msg.id} className={`flex gap-2 ${isSelf ? 'justify-end' : 'justify-start'}`}>
              {!isSelf && member && (
                <AvatarCircle initials={member.initials} colorClass={member.avatar_color} size="sm" showStatus={false} />
              )}
              <MessageContextMenu message={msg} isSelf={isSelf} onEditStart={handleEditStart} onHide={handleHide} hiddenIds={hiddenIds}>
                <div className={`max-w-[75%] ${isSelf ? 'bg-bubble-sent ml-auto' : 'bg-bubble-received'} rounded-2xl px-3 py-2`}>
                  {!isSelf && <p className="text-[10px] text-nvxo-green font-medium mb-0.5">{msg.sender_name}</p>}
                  {msg.type === 'file' && msg.file_url ? (
                    <a href={msg.file_url} target="_blank" rel="noopener noreferrer" className={`text-sm underline ${isSelf ? 'text-primary-foreground' : 'text-foreground'}`}>{msg.content}</a>
                  ) : (
                    <p className={`text-sm whitespace-pre-wrap ${isSelf ? 'text-primary-foreground' : 'text-foreground'}`}>{msg.content}</p>
                  )}
                  <p className="text-[9px] text-muted-foreground mt-1 text-right flex items-center justify-end gap-0.5">
                    {getRelativeTime(msg.created_at)}
                    {isSelf && <MessageTicks isRead={!!readReceipts.get(msg.id)} />}
                  </p>
                </div>
              </MessageContextMenu>
            </div>
          );
        })}
      </div>

      {/* Edit banner */}
      {editingMsg && (
        <div className="flex items-center gap-2 px-3 py-1.5 border-t border-border bg-muted/50 text-xs text-muted-foreground">
          <span className="flex-1 truncate">Editing: {editingMsg.content}</span>
          <button onClick={cancelEdit}><X size={14} /></button>
        </div>
      )}

      {/* Input */}
      <div className="flex items-center gap-2 px-3 py-2 border-t border-border shrink-0 bg-card">
        <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileUpload} />
        <button onClick={() => fileInputRef.current?.click()} disabled={uploading} className="text-muted-foreground p-1"><Paperclip size={18} /></button>
        <input
          ref={messageInputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && sendMessage()}
          placeholder={editingMsg ? 'Edit message…' : 'Message...'}
          className="flex-1 bg-muted rounded-full px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none"
        />
        <button onClick={() => messageInputRef.current?.focus()} className="text-muted-foreground p-1" aria-label="Emoji"><Smile size={18} /></button>
        <button onClick={toggleRecording} className={`p-1 ${recording ? 'text-red-500 animate-pulse' : 'text-muted-foreground'}`} aria-label={recording ? 'Stop recording' : 'Record voice'}><Mic size={18} /></button>
        <button onClick={sendMessage} className="bg-primary text-primary-foreground rounded-full p-2"><Send size={16} /></button>
      </div>
    </div>
    </>
  );
}

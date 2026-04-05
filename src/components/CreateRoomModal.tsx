import { useState } from 'react';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useCurrentUser } from '@/hooks/useProfile';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

const EMOJI_OPTIONS = ['🏢', '📈', '⚙️', '🔑', '📣', '💧', '🎯', '🚀', '💡', '🎨', '📊', '🔒', '💬', '🌍', '⚡', '🎉', '📝', '🧪', '🤝', '📦'];

interface CreateRoomModalProps {
  open: boolean;
  onClose: () => void;
}

export default function CreateRoomModal({ open, onClose }: CreateRoomModalProps) {
  const { user } = useCurrentUser();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('🏢');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim() || !user) return;
    setSaving(true);
    const { data, error } = await supabase.from('rooms').insert({
      name: name.trim(),
      icon,
      description: description.trim(),
      created_by: user.id,
      members: [user.id],
    } as any).select().single();
    setSaving(false);
    if (error) {
      toast.error('Failed to create room');
    } else {
      toast.success('Room created');
      setName('');
      setIcon('🏢');
      setDescription('');
      onClose();
      if (data) navigate(`/room/${data.id}`);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-background/60 backdrop-blur-sm" onClick={onClose}>
          <motion.div initial={{ y: 300 }} animate={{ y: 0 }} exit={{ y: 300 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[430px] bg-card rounded-t-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-foreground">Create Room</h3>
              <button onClick={onClose} className="text-muted-foreground"><X size={20} /></button>
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Room Name *</label>
              <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Design Team"
                className="w-full bg-muted rounded-lg px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none" />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Icon</label>
              <div className="grid grid-cols-10 gap-2">
                {EMOJI_OPTIONS.map(emoji => (
                  <button key={emoji} onClick={() => setIcon(emoji)}
                    className={`w-9 h-9 rounded-lg flex items-center justify-center text-lg transition-colors ${icon === emoji ? 'bg-secondary/20 ring-1 ring-secondary' : 'bg-muted hover:bg-muted/80'}`}>{emoji}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Description</label>
              <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="What's this room about?" rows={2}
                className="w-full bg-muted rounded-lg px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none resize-none" />
            </div>
            <button onClick={handleSave} disabled={!name.trim() || saving}
              className="w-full bg-primary text-primary-foreground py-3 rounded-lg font-medium disabled:opacity-40 transition-opacity">
              {saving ? 'Creating...' : 'Create Room'}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

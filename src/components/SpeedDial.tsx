import { useState, useRef } from 'react';
import { Plus, X, DoorOpen, UserPlus, FileUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCurrentUser } from '@/hooks/useProfile';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useLocation } from 'react-router-dom';

interface SpeedDialProps {
  onNewRoom: () => void;
  onInviteMember: () => void;
}

const ACCEPTED_TYPES = '.jpg,.jpeg,.png,.gif,.webp,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv';

const actions = [
  { key: 'room', label: 'New Room', icon: DoorOpen, adminOnly: true },
  { key: 'invite', label: 'Invite Member', icon: UserPlus, adminOnly: false },
  { key: 'file', label: 'Add File', icon: FileUp, adminOnly: false },
] as const;

export default function SpeedDial({ onNewRoom, onInviteMember }: SpeedDialProps) {
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const { user, profile, appRole } = useCurrentUser();
  const isAdmin = appRole === 'admin' || appRole === 'superadmin';
  const fileInputRef = useRef<HTMLInputElement>(null);
  const location = useLocation();

  // Extract room ID from current route /room/:id
  const roomMatch = location.pathname.match(/^\/room\/(.+)$/);
  const currentRoomId = roomMatch ? roomMatch[1] : null;

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !profile) return;

    if (!currentRoomId) {
      toast.error('Open a room first to share a file');
      e.target.value = '';
      return;
    }

    setUploading(true);
    try {
      const ext = file.name.split('.').pop();
      const filePath = `${user.id}/${Date.now()}-${file.name}`;

      const { error: uploadError } = await supabase.storage
        .from('files')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('files')
        .getPublicUrl(filePath);

      const fileUrl = urlData.publicUrl;

      // Post message with file link in the current room
      const { error: msgError } = await supabase.from('messages').insert({
        room_id: currentRoomId,
        sender_id: user.id,
        sender_name: profile.display_name,
        sender_avatar: profile.avatar_color,
        content: `📎 Shared a file: ${file.name}`,
        type: 'file',
        file_url: fileUrl,
        file_name: file.name,
      });

      if (msgError) throw msgError;

      toast.success(`File "${file.name}" shared`);
    } catch (err: any) {
      console.error('File upload failed:', err);
      toast.error('File upload failed: ' + (err.message || 'Unknown error'));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAction = (key: string) => {
    setOpen(false);
    if (key === 'room') onNewRoom();
    else if (key === 'invite') onInviteMember();
    else if (key === 'file') fileInputRef.current?.click();
  };

  const visibleActions = actions.filter(a => !a.adminOnly || isAdmin);

  return (
    <>
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_TYPES}
        className="hidden"
        onChange={handleFileSelect}
      />

      {/* Backdrop */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-background/40 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
        )}
      </AnimatePresence>

      <div className="fixed bottom-20 right-4 z-50 flex flex-col items-end gap-3">
        {/* Speed dial items */}
        <AnimatePresence>
          {open && visibleActions.map((action, i) => (
            <motion.button
              key={action.key}
              initial={{ opacity: 0, y: 20, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.8 }}
              transition={{ delay: (visibleActions.length - 1 - i) * 0.05 }}
              onClick={() => handleAction(action.key)}
              disabled={uploading && action.key === 'file'}
              className="flex items-center gap-3"
            >
              <span className="bg-card text-foreground text-sm font-medium px-3 py-1.5 rounded-lg shadow-md whitespace-nowrap">
                {uploading && action.key === 'file' ? 'Uploading…' : action.label}
              </span>
              <span className="w-11 h-11 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center shadow-lg">
                <action.icon size={20} />
              </span>
            </motion.button>
          ))}
        </AnimatePresence>

        {/* Main FAB */}
        <motion.button
          onClick={() => setOpen(o => !o)}
          className="w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center active:scale-95 transition-transform"
          aria-label={open ? 'Close menu' : 'Open menu'}
        >
          <motion.div animate={{ rotate: open ? 135 : 0 }} transition={{ duration: 0.2 }}>
            {open ? <X size={24} /> : <Plus size={24} />}
          </motion.div>
        </motion.button>
      </div>
    </>
  );
}

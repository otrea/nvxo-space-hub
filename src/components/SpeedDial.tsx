import { useState } from 'react';
import { Plus, X, DoorOpen, UserPlus, FileUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCurrentUser } from '@/hooks/useProfile';

interface SpeedDialProps {
  onNewRoom: () => void;
  onInviteMember: () => void;
  onAddFile: () => void;
}

const actions = [
  { key: 'room', label: 'New Room', icon: DoorOpen, adminOnly: true },
  { key: 'invite', label: 'Invite Member', icon: UserPlus, adminOnly: false },
  { key: 'file', label: 'Add File', icon: FileUp, adminOnly: false },
] as const;

export default function SpeedDial({ onNewRoom, onInviteMember, onAddFile }: SpeedDialProps) {
  const [open, setOpen] = useState(false);
  const { appRole } = useCurrentUser();
  const isAdmin = appRole === 'admin' || appRole === 'superadmin';

  const handleAction = (key: string) => {
    setOpen(false);
    if (key === 'room') onNewRoom();
    else if (key === 'invite') onInviteMember();
    else if (key === 'file') onAddFile();
  };

  const visibleActions = actions.filter(a => !a.adminOnly || isAdmin);

  return (
    <>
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
              className="flex items-center gap-3"
            >
              <span className="bg-card text-foreground text-sm font-medium px-3 py-1.5 rounded-lg shadow-md whitespace-nowrap">
                {action.label}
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

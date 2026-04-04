import { useState } from 'react';
import { teamMembers } from '@/data/mockData';
import AvatarCircle from '@/components/AvatarCircle';
import { UserStatus } from '@/data/mockData';
import { Bell, Download, ChevronRight } from 'lucide-react';

const currentUser = teamMembers[0]; // Jaroslav

const statusOptions: { value: UserStatus; label: string; dot: string }[] = [
  { value: 'online', label: 'Online', dot: 'bg-status-online' },
  { value: 'busy', label: 'Busy', dot: 'bg-status-busy' },
  { value: 'dnd', label: 'Do Not Disturb', dot: 'bg-status-dnd' },
  { value: 'invisible', label: 'Invisible', dot: 'bg-status-offline' },
];

export default function Profile() {
  const [status, setStatus] = useState<UserStatus>(currentUser.status);
  const [statusMessage, setStatusMessage] = useState(currentUser.statusMessage);
  const [notifications, setNotifications] = useState(true);

  return (
    <div className="px-4 pb-4">
      {/* Profile header */}
      <div className="flex flex-col items-center py-6 gap-3">
        <AvatarCircle initials={currentUser.initials} colorClass={currentUser.avatarColor} size="xl" status={status} />
        <div className="text-center">
          <h2 className="text-xl font-bold text-foreground">{currentUser.name}</h2>
          <p className="text-sm text-muted-foreground">{currentUser.role}</p>
          <p className="text-xs text-muted-foreground mt-1">{currentUser.email}</p>
        </div>
      </div>

      {/* Status selector */}
      <div className="space-y-4">
        <div className="bg-card rounded-xl p-4">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Status</h3>
          <div className="grid grid-cols-2 gap-2">
            {statusOptions.map(opt => (
              <button
                key={opt.value}
                onClick={() => setStatus(opt.value)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${status === opt.value ? 'bg-secondary/15 text-secondary ring-1 ring-secondary/30' : 'bg-muted text-muted-foreground'}`}
              >
                <span className={`w-2 h-2 rounded-full ${opt.dot}`} />
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom status */}
        <div className="bg-card rounded-xl p-4">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Custom Status</h3>
          <input
            value={statusMessage}
            onChange={e => setStatusMessage(e.target.value)}
            placeholder="What are you working on?"
            className="w-full bg-muted rounded-lg px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none"
          />
        </div>

        {/* Settings */}
        <div className="bg-card rounded-xl divide-y divide-border">
          <button
            onClick={() => setNotifications(!notifications)}
            className="flex items-center justify-between w-full px-4 py-3"
          >
            <div className="flex items-center gap-3">
              <Bell size={18} className="text-muted-foreground" />
              <span className="text-sm text-foreground">Notifications</span>
            </div>
            <div className={`w-10 h-6 rounded-full transition-colors flex items-center px-0.5 ${notifications ? 'bg-secondary' : 'bg-muted'}`}>
              <div className={`w-5 h-5 rounded-full bg-foreground transition-transform ${notifications ? 'translate-x-4' : 'translate-x-0'}`} />
            </div>
          </button>
          <button className="flex items-center justify-between w-full px-4 py-3">
            <div className="flex items-center gap-3">
              <Download size={18} className="text-muted-foreground" />
              <span className="text-sm text-foreground">Install App</span>
            </div>
            <ChevronRight size={16} className="text-muted-foreground" />
          </button>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { teamMembers, currentUser } from '@/data/mockData';
import AvatarCircle from '@/components/AvatarCircle';
import { UserStatus } from '@/data/mockData';
import { Settings, Users, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const statusOptions: { value: UserStatus; label: string; dot: string }[] = [
  { value: 'online', label: 'Online', dot: 'bg-status-online' },
  { value: 'busy', label: 'Busy', dot: 'bg-status-busy' },
  { value: 'dnd', label: 'Do Not Disturb', dot: 'bg-status-dnd' },
  { value: 'invisible', label: 'Invisible', dot: 'bg-status-offline' },
];

export default function Profile() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<UserStatus>(currentUser.status);
  const [statusMessage, setStatusMessage] = useState(currentUser.statusMessage);

  const isSuperadmin = currentUser.appRole === 'superadmin';

  return (
    <div className="px-4 pb-4">
      {/* Profile header */}
      <div className="flex flex-col items-center py-6 gap-3">
        <AvatarCircle initials={currentUser.initials} colorClass={currentUser.avatarColor} size="xl" status={status} />
        <div className="text-center">
          <h2 className="text-xl font-bold text-foreground">{currentUser.name}</h2>
          <p className="text-sm text-muted-foreground">{currentUser.role}</p>
          <p className="text-xs text-muted-foreground mt-1">{currentUser.email}</p>
          <span className="inline-block mt-1.5 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-secondary/15 text-secondary">
            {currentUser.appRole}
          </span>
        </div>
      </div>

      {/* Quick status */}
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

        {/* Navigation cards */}
        <div className="bg-card rounded-xl divide-y divide-border">
          <button
            onClick={() => navigate('/settings')}
            className="flex items-center justify-between w-full px-4 py-3"
          >
            <div className="flex items-center gap-3">
              <Settings size={18} className="text-muted-foreground" />
              <span className="text-sm text-foreground">Settings</span>
            </div>
            <ChevronRight size={16} className="text-muted-foreground" />
          </button>

          {isSuperadmin && (
            <button
              onClick={() => navigate('/team-management')}
              className="flex items-center justify-between w-full px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <Users size={18} className="text-muted-foreground" />
                <span className="text-sm text-foreground">Manage Team</span>
              </div>
              <ChevronRight size={16} className="text-muted-foreground" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

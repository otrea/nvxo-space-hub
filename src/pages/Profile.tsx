import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { type UserStatus } from '@/data/mockData';
import AvatarCircle from '@/components/AvatarCircle';
import { Settings, Users, ChevronRight, Pencil, Check, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCurrentUser } from '@/hooks/useProfile';
import { toast } from 'sonner';

const statusOptions: { value: UserStatus; label: string; dot: string }[] = [
  { value: 'online', label: 'Online', dot: 'bg-status-online' },
  { value: 'busy', label: 'Busy', dot: 'bg-status-busy' },
  { value: 'dnd', label: 'Do Not Disturb', dot: 'bg-status-dnd' },
  { value: 'invisible', label: 'Invisible', dot: 'bg-status-offline' },
];

export default function Profile() {
  const navigate = useNavigate();
  const { user, profile, appRole, refreshProfile } = useCurrentUser();
  const [status, setStatus] = useState<UserStatus>((profile?.status as UserStatus) || 'online');
  const [jobTitle, setJobTitle] = useState(profile?.job_title || profile?.role || '');
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(jobTitle);

  const canManageTeam = appRole === 'superadmin' || appRole === 'admin';

  const updateStatus = async (newStatus: UserStatus) => {
    setStatus(newStatus);
    if (user) {
      await supabase.from('profiles').update({ status: newStatus } as any).eq('user_id', user.id);
    }
  };

  const saveTitle = async () => {
    setJobTitle(titleDraft);
    setEditingTitle(false);
    if (user) {
      await supabase.from('profiles').update({ job_title: titleDraft, role: titleDraft } as any).eq('user_id', user.id);
      await refreshProfile();
      toast.success('Job title updated');
    }
  };

  if (!profile) return null;

  return (
    <div className="px-4 pb-4">
      <div className="flex flex-col items-center py-6 gap-3">
        <AvatarCircle initials={profile.initials} colorClass={profile.avatar_color} size="xl" status={status} />
        <div className="text-center">
          <h2 className="text-xl font-bold text-foreground">{profile.display_name}</h2>
          {editingTitle ? (
            <div className="flex items-center gap-1.5 mt-1 justify-center">
              <input autoFocus value={titleDraft} onChange={e => setTitleDraft(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && saveTitle()}
                className="bg-muted rounded-lg px-3 py-1 text-sm text-foreground outline-none w-48 text-center" />
              <button onClick={saveTitle} className="text-secondary"><Check size={16} /></button>
              <button onClick={() => { setEditingTitle(false); setTitleDraft(jobTitle); }} className="text-muted-foreground"><X size={16} /></button>
            </div>
          ) : (
            <button onClick={() => setEditingTitle(true)} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mx-auto mt-0.5">
              {jobTitle || 'Add job title'} <Pencil size={12} />
            </button>
          )}
          <p className="text-xs text-muted-foreground mt-1">{profile.email}</p>
          <span className="inline-block mt-1.5 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-secondary/15 text-secondary">{appRole}</span>
        </div>
      </div>

      <div className="space-y-4">
        <div className="bg-card rounded-xl p-4">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Status</h3>
          <div className="grid grid-cols-2 gap-2">
            {statusOptions.map(opt => (
              <button key={opt.value} onClick={() => updateStatus(opt.value)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${status === opt.value ? 'bg-secondary/15 text-secondary ring-1 ring-secondary/30' : 'bg-muted text-muted-foreground'}`}>
                <span className={`w-2 h-2 rounded-full ${opt.dot}`} />{opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-card rounded-xl divide-y divide-border">
          <button onClick={() => navigate('/settings')} className="flex items-center justify-between w-full px-4 py-3">
            <div className="flex items-center gap-3"><Settings size={18} className="text-muted-foreground" /><span className="text-sm text-foreground">Settings</span></div>
            <ChevronRight size={16} className="text-muted-foreground" />
          </button>
          {canManageTeam && (
            <button onClick={() => navigate('/team-management')} className="flex items-center justify-between w-full px-4 py-3">
              <div className="flex items-center gap-3"><Users size={18} className="text-muted-foreground" /><span className="text-sm text-foreground">Manage Team</span></div>
              <ChevronRight size={16} className="text-muted-foreground" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

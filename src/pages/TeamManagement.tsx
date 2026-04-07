import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { type AppRole, type Profile, type UserStatus } from '@/data/mockData';
import AvatarCircle from '@/components/AvatarCircle';
import { ArrowLeft, ChevronDown } from 'lucide-react';
import { useCurrentUser } from '@/hooks/useProfile';
import { toast } from 'sonner';

const allRoles: AppRole[] = ['member', 'admin', 'superadmin'];
const roleBadgeColor: Record<AppRole, string> = {
  superadmin: 'bg-destructive/15 text-destructive',
  admin: 'bg-primary/15 text-primary',
  member: 'bg-muted text-muted-foreground',
};

function getAllowedRoles(currentRole: AppRole, targetRole: AppRole): AppRole[] {
  if (currentRole === 'superadmin') return allRoles;
  if (currentRole === 'admin') {
    if (targetRole === 'member') return ['member', 'admin'];
    return [];
  }
  return [];
}

interface MemberWithRole extends Profile {
  appRole: AppRole;
}

export default function TeamManagement() {
  const navigate = useNavigate();
  const { user, appRole } = useCurrentUser();
  const [members, setMembers] = useState<MemberWithRole[]>([]);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  const canAccess = appRole === 'superadmin' || appRole === 'admin';

  useEffect(() => {
    const fetchMembers = async () => {
      const { data: profiles } = await supabase.from('profiles').select('*').order('display_name');
      const { data: roles } = await supabase.from('user_roles').select('*');

      if (profiles && roles) {
        const roleMap = new Map<string, AppRole>();
        roles.forEach(r => roleMap.set(r.user_id, r.role as AppRole));

        setMembers(profiles.map(p => ({
          ...(p as unknown as Profile),
          appRole: roleMap.get(p.user_id) || 'member',
        })));
      }
    };
    if (canAccess) fetchMembers();
  }, [canAccess]);

  if (!canAccess) {
    return <div className="px-4 py-8 text-center text-muted-foreground"><p>You don't have permission to access this page.</p></div>;
  }

  const handleRoleChange = async (member: MemberWithRole, newRole: AppRole) => {
    // Upsert: insert or update on conflict
    const { error } = await supabase
      .from('user_roles')
      .upsert({ user_id: member.user_id, role: newRole } as any, { onConflict: 'user_id' });

    if (error) {
      toast.error('Failed to update role');
      console.error('Role upsert error:', error);
      return;
    }

    setMembers(prev => prev.map(m => m.user_id === member.user_id ? { ...m, appRole: newRole } : m));
    setOpenDropdown(null);
    toast.success(`${member.display_name} is now ${newRole}`);
  };

  return (
    <div className="px-4 pb-4">
      <div className="flex items-center gap-3 py-2 mb-4">
        <button onClick={() => navigate('/profile')} className="text-muted-foreground"><ArrowLeft size={20} /></button>
        <h2 className="text-lg font-bold text-foreground">Manage Team</h2>
      </div>
      <div className="space-y-2">
        {members.map(member => {
          const allowed = getAllowedRoles(appRole, member.appRole);
          const canChange = allowed.length > 0 && member.user_id !== user?.id;
          return (
            <div key={member.id} className="flex items-center gap-3 p-3 bg-card rounded-xl">
              <AvatarCircle initials={member.initials} colorClass={member.avatar_color} status={member.is_online ? (member.status as UserStatus) : 'offline'} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{member.display_name}</p>
                <p className="text-xs text-muted-foreground">{member.job_title || member.role}</p>
              </div>
              <div className="relative">
                <button onClick={() => canChange && setOpenDropdown(openDropdown === member.id ? null : member.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold uppercase tracking-wider ${roleBadgeColor[member.appRole]} ${!canChange ? 'opacity-60 cursor-default' : ''}`}>
                  {member.appRole}{canChange && <ChevronDown size={12} />}
                </button>
                {openDropdown === member.id && canChange && (
                  <div className="absolute right-0 top-full mt-1 z-20 bg-card border border-border rounded-lg shadow-lg overflow-hidden min-w-[120px]">
                    {allowed.map(role => (
                      <button key={role} onClick={() => handleRoleChange(member, role)}
                        className={`w-full text-left px-3 py-2 text-xs font-medium transition-colors hover:bg-muted ${member.appRole === role ? 'text-secondary' : 'text-foreground'}`}>{role}</button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

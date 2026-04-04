import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { teamMembers, currentUser, AppRole } from '@/data/mockData';
import AvatarCircle from '@/components/AvatarCircle';
import { ArrowLeft, ChevronDown } from 'lucide-react';

const allRoles: AppRole[] = ['member', 'admin', 'superadmin'];
const roleBadgeColor: Record<AppRole, string> = {
  superadmin: 'bg-destructive/15 text-destructive',
  admin: 'bg-primary/15 text-primary',
  member: 'bg-muted text-muted-foreground',
};

function getAllowedRoles(currentRole: AppRole, targetRole: AppRole): AppRole[] {
  if (currentRole === 'superadmin') return allRoles;
  if (currentRole === 'admin') {
    // Admin can only change members → admin/member. Cannot touch admins or superadmins.
    if (targetRole === 'member') return ['member', 'admin'];
    return []; // cannot change admin or superadmin
  }
  return [];
}

export default function TeamManagement() {
  const navigate = useNavigate();
  const [members, setMembers] = useState(teamMembers.map(m => ({ ...m })));
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  const canAccess = currentUser.appRole === 'superadmin' || currentUser.appRole === 'admin';

  if (!canAccess) {
    return (
      <div className="px-4 py-8 text-center text-muted-foreground">
        <p>You don't have permission to access this page.</p>
      </div>
    );
  }

  const handleRoleChange = (memberId: string, newRole: AppRole) => {
    setMembers(prev => prev.map(m =>
      m.id === memberId ? { ...m, appRole: newRole } : m
    ));
    const member = teamMembers.find(m => m.id === memberId);
    if (member) member.appRole = newRole;
    setOpenDropdown(null);
  };

  return (
    <div className="px-4 pb-4">
      <div className="flex items-center gap-3 py-2 mb-4">
        <button onClick={() => navigate('/profile')} className="text-muted-foreground"><ArrowLeft size={20} /></button>
        <h2 className="text-lg font-bold text-foreground">Manage Team</h2>
      </div>

      <div className="space-y-2">
        {members.map(member => {
          const allowed = getAllowedRoles(currentUser.appRole, member.appRole);
          const canChange = allowed.length > 0 && member.id !== currentUser.id;

          return (
            <div key={member.id} className="flex items-center gap-3 p-3 bg-card rounded-xl">
              <AvatarCircle initials={member.initials} colorClass={member.avatarColor} status={member.status} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{member.name}</p>
                <p className="text-xs text-muted-foreground">{member.role}</p>
              </div>
              <div className="relative">
                <button
                  onClick={() => canChange && setOpenDropdown(openDropdown === member.id ? null : member.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold uppercase tracking-wider ${roleBadgeColor[member.appRole]} ${!canChange ? 'opacity-60 cursor-default' : ''}`}
                >
                  {member.appRole}
                  {canChange && <ChevronDown size={12} />}
                </button>
                {openDropdown === member.id && canChange && (
                  <div className="absolute right-0 top-full mt-1 z-20 bg-card border border-border rounded-lg shadow-lg overflow-hidden min-w-[120px]">
                    {allowed.map(role => (
                      <button
                        key={role}
                        onClick={() => handleRoleChange(member.id, role)}
                        className={`w-full text-left px-3 py-2 text-xs font-medium transition-colors hover:bg-muted ${member.appRole === role ? 'text-secondary' : 'text-foreground'}`}
                      >
                        {role}
                      </button>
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

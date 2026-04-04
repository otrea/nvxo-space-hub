// Utility types and functions - no more mock data arrays

export type UserStatus = 'online' | 'busy' | 'dnd' | 'invisible' | 'offline';
export type CallStatus = 'completed' | 'missed' | 'ongoing';
export type MessageType = 'text' | 'file' | 'image' | 'voice';
export type FileType = 'image' | 'document' | 'video' | 'other';
export type AppRole = 'superadmin' | 'admin' | 'member';

export interface Profile {
  id: string;
  user_id: string;
  display_name: string;
  initials: string;
  email: string;
  role: string;
  job_title: string;
  avatar_color: string;
  status: UserStatus;
  status_message: string | null;
  is_online: boolean;
  last_seen: string | null;
}

export function getRelativeTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const mins = Math.floor(diff / 60000);
  const hrs = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m ago`;
  if (hrs < 24) return `${hrs}h ago`;
  if (days === 1) return 'Yesterday';
  return `${days}d ago`;
}

export function getStatusColor(status: UserStatus): string {
  switch (status) {
    case 'online': return 'bg-status-online';
    case 'busy': return 'bg-status-busy';
    case 'dnd': return 'bg-status-dnd';
    default: return 'bg-status-offline';
  }
}

export function getStatusDotColor(status: UserStatus): string {
  switch (status) {
    case 'online': return 'status-online';
    case 'busy': return 'status-busy';
    case 'dnd': return 'status-dnd';
    default: return 'status-offline';
  }
}

export function getInitials(name: string): string {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

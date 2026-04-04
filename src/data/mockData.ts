export type UserStatus = 'online' | 'busy' | 'dnd' | 'invisible' | 'offline';
export type CallStatus = 'completed' | 'missed' | 'ongoing';
export type MessageType = 'text' | 'file' | 'image' | 'voice';
export type FileType = 'image' | 'document' | 'video' | 'other';
export type AppRole = 'superadmin' | 'admin' | 'member';

export interface TeamMember {
  id: string;
  name: string;
  initials: string;
  role: string;
  appRole: AppRole;
  status: UserStatus;
  statusMessage: string;
  lastSeen: Date;
  email: string;
  avatarColor: string;
}

export interface Room {
  id: string;
  name: string;
  description: string;
  icon: string;
  members: string[];
  activeUsers: number;
  pinnedMessages: string[];
}

export interface Message {
  id: string;
  roomId: string | null;
  dmId: string | null;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  content: string;
  type: MessageType;
  fileUrl?: string;
  fileName?: string;
  isPinned: boolean;
  createdAt: Date;
}

export interface SharedFile {
  id: string;
  name: string;
  url: string;
  type: FileType;
  size: string;
  sharedBy: string;
  sharedByAvatar: string;
  roomName: string;
  roomId: string;
  createdAt: Date;
}

export interface Call {
  id: string;
  callerName: string;
  callerAvatar: string;
  receiverName: string;
  receiverAvatar: string;
  participants: string[];
  callType: 'voice' | 'video';
  status: CallStatus;
  duration: string;
  roomName?: string;
  createdAt: Date;
}

const AVATAR_COLORS = ['bg-avatar-pink', 'bg-avatar-purple', 'bg-avatar-yellow', 'bg-avatar-cyan'];

function getInitials(name: string): string {
  return name.split(' ').map(n => n[0]).join('').toUpperCase();
}

export const teamMembers: TeamMember[] = [
  { id: '1', name: 'Jaroslav Blaha', initials: 'JB', role: 'CEO & Founder', appRole: 'superadmin', status: 'online', statusMessage: '', lastSeen: new Date(), email: 'jaroslav@nvxo.com', avatarColor: AVATAR_COLORS[0] },
  { id: '2', name: 'Marcus Chen', initials: 'MC', role: 'Head of Trading', appRole: 'admin', status: 'busy', statusMessage: 'In client call until 3pm', lastSeen: new Date(), email: 'marcus@nvxo.com', avatarColor: AVATAR_COLORS[1] },
  { id: '3', name: 'Sofia Petrova', initials: 'SP', role: 'Lead Developer', appRole: 'admin', status: 'online', statusMessage: 'Shipping DEX v2', lastSeen: new Date(), email: 'sofia@nvxo.com', avatarColor: AVATAR_COLORS[2] },
  { id: '4', name: 'Daniel Osei', initials: 'DO', role: 'Compliance Officer', appRole: 'member', status: 'dnd', statusMessage: 'Reviewing MiCA docs', lastSeen: new Date(Date.now() - 1800000), email: 'daniel@nvxo.com', avatarColor: AVATAR_COLORS[3] },
  { id: '5', name: 'Anika Muller', initials: 'AM', role: 'Marketing Director', appRole: 'member', status: 'online', statusMessage: '', lastSeen: new Date(), email: 'anika@nvxo.com', avatarColor: AVATAR_COLORS[0] },
  { id: '6', name: 'Raj Patel', initials: 'RP', role: 'CTO', appRole: 'admin', status: 'offline', statusMessage: 'Back Monday', lastSeen: new Date(Date.now() - 86400000 * 2), email: 'raj@nvxo.com', avatarColor: AVATAR_COLORS[1] },
];

export const rooms: Room[] = [
  { id: 'r1', name: 'General', description: 'Company-wide announcements', icon: '🏢', members: ['1','2','3','4','5','6'], activeUsers: 3, pinnedMessages: ['Welcome to NVXO Spaces!'] },
  { id: 'r2', name: 'Trading Desk', description: 'Live trading discussions', icon: '📈', members: ['1','2','3','6'], activeUsers: 2, pinnedMessages: [] },
  { id: 'r3', name: 'Dev Hub', description: 'Engineering updates', icon: '⚙️', members: ['3','6','1'], activeUsers: 1, pinnedMessages: ['Sprint goals pinned'] },
  { id: 'r4', name: 'Leadership', description: 'Executive discussions', icon: '🔑', members: ['1','2','6'], activeUsers: 0, pinnedMessages: [] },
  { id: 'r5', name: 'Marketing', description: 'Campaigns and content', icon: '📣', members: ['5','1'], activeUsers: 1, pinnedMessages: [] },
  { id: 'r6', name: 'Water Cooler', description: 'Off-topic fun', icon: '💧', members: ['1','2','3','4','5','6'], activeUsers: 4, pinnedMessages: [] },
];

const now = new Date();
const mins = (m: number) => new Date(now.getTime() - m * 60000);
const hours = (h: number) => new Date(now.getTime() - h * 3600000);

export const messages: Message[] = [
  { id: 'm1', roomId: 'r1', dmId: null, senderId: '1', senderName: 'Jaroslav Blaha', senderAvatar: AVATAR_COLORS[0], content: 'Good morning team! Q2 numbers look solid 🚀', type: 'text', isPinned: false, createdAt: mins(2) },
  { id: 'm2', roomId: 'r1', dmId: null, senderId: '3', senderName: 'Sofia Petrova', senderAvatar: AVATAR_COLORS[2], content: 'DEX v2 deployment scheduled for 5pm UTC', type: 'text', isPinned: true, createdAt: mins(8) },
  { id: 'm3', roomId: 'r1', dmId: null, senderId: '5', senderName: 'Anika Muller', senderAvatar: AVATAR_COLORS[0], content: 'Newsletter draft ready for review', type: 'text', isPinned: false, createdAt: mins(15) },
  { id: 'm4', roomId: 'r2', dmId: null, senderId: '2', senderName: 'Marcus Chen', senderAvatar: AVATAR_COLORS[1], content: 'BTC just broke $72k resistance', type: 'text', isPinned: false, createdAt: mins(1) },
  { id: 'm5', roomId: 'r3', dmId: null, senderId: '3', senderName: 'Sofia Petrova', senderAvatar: AVATAR_COLORS[2], content: 'PR #423 merged. Smart contract audits passing.', type: 'text', isPinned: false, createdAt: mins(30) },
  { id: 'm6', roomId: null, dmId: 'dm-1-3', senderId: '3', senderName: 'Sofia Petrova', senderAvatar: AVATAR_COLORS[2], content: 'Can you review the architecture doc?', type: 'text', isPinned: false, createdAt: mins(5) },
  { id: 'm7', roomId: null, dmId: 'dm-1-2', senderId: '2', senderName: 'Marcus Chen', senderAvatar: AVATAR_COLORS[1], content: 'Client meeting moved to 4pm', type: 'text', isPinned: false, createdAt: mins(20) },
  { id: 'm8', roomId: null, dmId: 'dm-1-5', senderId: '5', senderName: 'Anika Muller', senderAvatar: AVATAR_COLORS[0], content: 'Sent the brand kit to your email', type: 'text', isPinned: false, createdAt: hours(1) },
  { id: 'm9', roomId: 'r6', dmId: null, senderId: '4', senderName: 'Daniel Osei', senderAvatar: AVATAR_COLORS[3], content: 'Anyone up for virtual coffee? ☕', type: 'text', isPinned: false, createdAt: mins(45) },
  { id: 'm10', roomId: 'r2', dmId: null, senderId: '1', senderName: 'Jaroslav Blaha', senderAvatar: AVATAR_COLORS[0], content: 'Great call on the ETH position Marcus 💯', type: 'text', isPinned: false, createdAt: mins(3) },
];

export const sharedFiles: SharedFile[] = [
  { id: 'f1', name: 'Q2-Report.pdf', url: '#', type: 'document', size: '2.4 MB', sharedBy: 'Jaroslav Blaha', sharedByAvatar: AVATAR_COLORS[0], roomName: 'General', roomId: 'r1', createdAt: hours(2) },
  { id: 'f2', name: 'trading-dashboard.png', url: '#', type: 'image', size: '890 KB', sharedBy: 'Marcus Chen', sharedByAvatar: AVATAR_COLORS[1], roomName: 'Trading Desk', roomId: 'r2', createdAt: hours(4) },
  { id: 'f3', name: 'smart-contract-audit.pdf', url: '#', type: 'document', size: '1.1 MB', sharedBy: 'Sofia Petrova', sharedByAvatar: AVATAR_COLORS[2], roomName: 'Dev Hub', roomId: 'r3', createdAt: hours(6) },
  { id: 'f4', name: 'compliance-checklist.xlsx', url: '#', type: 'document', size: '340 KB', sharedBy: 'Daniel Osei', sharedByAvatar: AVATAR_COLORS[3], roomName: 'Leadership', roomId: 'r4', createdAt: hours(8) },
  { id: 'f5', name: 'brand-guidelines-v3.pdf', url: '#', type: 'document', size: '5.2 MB', sharedBy: 'Anika Muller', sharedByAvatar: AVATAR_COLORS[0], roomName: 'Marketing', roomId: 'r5', createdAt: hours(12) },
];

export const calls: Call[] = [
  { id: 'c1', callerName: 'Jaroslav Blaha', callerAvatar: AVATAR_COLORS[0], receiverName: 'Marcus Chen', receiverAvatar: AVATAR_COLORS[1], participants: ['1','2'], callType: 'video', status: 'completed', duration: '23:14', createdAt: hours(1) },
  { id: 'c2', callerName: 'Sofia Petrova', callerAvatar: AVATAR_COLORS[2], receiverName: 'Raj Patel', receiverAvatar: AVATAR_COLORS[1], participants: ['3','6'], callType: 'voice', status: 'missed', duration: '', createdAt: hours(3) },
  { id: 'c3', callerName: 'Anika Muller', callerAvatar: AVATAR_COLORS[0], receiverName: 'Jaroslav Blaha', receiverAvatar: AVATAR_COLORS[0], participants: ['5','1'], callType: 'voice', status: 'completed', duration: '8:42', createdAt: hours(5) },
  { id: 'c4', callerName: 'Marcus Chen', callerAvatar: AVATAR_COLORS[1], receiverName: 'Daniel Osei', receiverAvatar: AVATAR_COLORS[3], participants: ['2','4'], callType: 'video', status: 'missed', duration: '', createdAt: hours(8) },
];

// Mutable store for current user (Jaroslav Blaha = superadmin)
export const currentUser = teamMembers[0];

export function getRelativeTime(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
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

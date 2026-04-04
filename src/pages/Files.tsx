import { useState } from 'react';
import { sharedFiles, getRelativeTime, FileType } from '@/data/mockData';
import AvatarCircle from '@/components/AvatarCircle';
import { FileText, Image, Video, File, Download, Search, X } from 'lucide-react';

const filters: { label: string; value: FileType | 'all' }[] = [
  { label: 'All', value: 'all' },
  { label: 'Images', value: 'image' },
  { label: 'Documents', value: 'document' },
  { label: 'Videos', value: 'video' },
  { label: 'Other', value: 'other' },
];

const fileIcon = (type: FileType) => {
  switch (type) {
    case 'image': return <Image size={20} className="text-secondary" />;
    case 'document': return <FileText size={20} className="text-secondary" />;
    case 'video': return <Video size={20} className="text-avatar-purple" />;
    default: return <File size={20} className="text-muted-foreground" />;
  }
};

export default function Files() {
  const [filter, setFilter] = useState<FileType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = sharedFiles
    .filter(f => filter === 'all' || f.type === filter)
    .filter(f => !searchQuery || f.name.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="px-4 pb-4">
      <h2 className="text-lg font-bold text-foreground mb-3">Files</h2>

      {/* Search */}
      <input
        value={searchQuery}
        onChange={e => setSearchQuery(e.target.value)}
        placeholder="Search files..."
        className="w-full bg-muted rounded-full px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none mb-3"
      />

      {/* Filter pills */}
      <div className="flex gap-2 mb-4 overflow-x-auto scrollbar-hide">
        {filters.map(f => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${filter === f.value ? 'bg-secondary text-secondary-foreground' : 'bg-muted text-muted-foreground'}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Files list */}
      <div className="space-y-2">
        {filtered.map(file => (
          <div key={file.id} className="flex items-center gap-3 p-3 rounded-lg bg-card">
            <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
              {fileIcon(file.type)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{file.name}</p>
              <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                <span>{file.sharedBy}</span>
                <span>·</span>
                <span>{file.roomName}</span>
                <span>·</span>
                <span>{file.size}</span>
              </div>
              <span className="text-[10px] text-muted-foreground">{getRelativeTime(file.createdAt)}</span>
            </div>
            <button className="text-muted-foreground p-2"><Download size={16} /></button>
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">No files found</p>
        )}
      </div>
    </div>
  );
}

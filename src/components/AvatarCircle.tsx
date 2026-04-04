import { UserStatus, getStatusColor } from '@/data/mockData';

interface AvatarCircleProps {
  initials: string;
  colorClass: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  status?: UserStatus;
  showStatus?: boolean;
}

const sizeMap = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-lg',
  xl: 'w-20 h-20 text-2xl',
};

const dotSize = {
  sm: 'w-2.5 h-2.5 border',
  md: 'w-3 h-3 border-2',
  lg: 'w-3.5 h-3.5 border-2',
  xl: 'w-4 h-4 border-2',
};

function isHexColor(color: string) {
  return color.startsWith('#');
}

export default function AvatarCircle({ initials, colorClass, size = 'md', status, showStatus = true }: AvatarCircleProps) {
  const isCustomHex = isHexColor(colorClass);
  // For yellow-ish colors, use dark text
  const textColor = colorClass === 'bg-avatar-yellow' ? 'text-secondary-foreground' : 'text-primary-foreground';

  const style = isCustomHex ? { backgroundColor: colorClass } : undefined;
  const bgClass = isCustomHex ? '' : colorClass;

  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={`${sizeMap[size]} ${bgClass} ${textColor} rounded-full flex items-center justify-center font-bold`}
        style={style}
      >
        {initials}
      </div>
      {showStatus && status && status !== 'invisible' && (
        <div className={`absolute bottom-0 right-0 ${dotSize[size]} ${getStatusColor(status)} rounded-full border-background`} />
      )}
    </div>
  );
}

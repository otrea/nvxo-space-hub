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

/** Convert hex to relative luminance (0 = black, 1 = white) */
function getLuminance(hex: string): number {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/** Known Tailwind avatar classes mapped to approximate hex for luminance check */
const CLASS_TO_HEX: Record<string, string> = {
  'bg-avatar-pink': '#FF3D8F',
  'bg-avatar-purple': '#9B59D0',
  'bg-avatar-yellow': '#FFD600',
  'bg-avatar-cyan': '#00D4FF',
};

function resolveHex(colorClass: string): string | null {
  if (isHexColor(colorClass)) return colorClass;
  return CLASS_TO_HEX[colorClass] ?? null;
}

export default function AvatarCircle({ initials, colorClass, size = 'md', status, showStatus = true }: AvatarCircleProps) {
  const isCustomHex = isHexColor(colorClass);
  const hex = resolveHex(colorClass);
  const luminance = hex ? getLuminance(hex) : 0.3;

  // Dark text on light backgrounds, white text on dark backgrounds
  const textColor = luminance > 0.4 ? 'text-[#0A0B0F]' : 'text-white';

  // If the color is very dark or very light, add a visible ring so it doesn't blend with bg
  const needsOutline = luminance > 0.85 || luminance < 0.08;
  const outlineClass = needsOutline ? 'ring-1 ring-muted-foreground/30' : '';

  const style = isCustomHex ? { backgroundColor: colorClass } : undefined;
  const bgClass = isCustomHex ? '' : colorClass;

  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={`${sizeMap[size]} ${bgClass} ${textColor} ${outlineClass} rounded-full flex items-center justify-center font-bold`}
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

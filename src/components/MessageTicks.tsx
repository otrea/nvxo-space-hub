import { Check, CheckCheck } from 'lucide-react';

interface MessageTicksProps {
  isRead: boolean;
  isDelivered?: boolean;
}

export default function MessageTicks({ isRead, isDelivered = true }: MessageTicksProps) {
  if (isRead) {
    return <CheckCheck size={14} className="text-blue-500 inline-block ml-1" />;
  }
  if (isDelivered) {
    return <CheckCheck size={14} className="text-muted-foreground inline-block ml-1" />;
  }
  return <Check size={14} className="text-muted-foreground inline-block ml-1" />;
}

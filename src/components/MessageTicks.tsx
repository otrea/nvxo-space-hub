import { Check, CheckCheck } from 'lucide-react';

interface MessageTicksProps {
  isRead: boolean;
}

export default function MessageTicks({ isRead }: MessageTicksProps) {
  if (isRead) {
    return <CheckCheck size={14} className="text-blue-500 inline-block ml-1" />;
  }
  return <Check size={14} className="text-muted-foreground inline-block ml-1" />;
}

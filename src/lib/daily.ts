import { supabase } from '@/integrations/supabase/client';

export async function getOrCreateRoom(roomName: string): Promise<string> {
  const { data, error } = await supabase.functions.invoke('daily-room', {
    body: { roomName },
  });
  if (error) throw new Error(error.message || 'Failed to get/create Daily room');
  return data.url;
}

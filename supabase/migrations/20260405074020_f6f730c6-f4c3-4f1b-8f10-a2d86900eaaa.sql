
-- Add read_at for DM messages (1:1 only needs one timestamp)
ALTER TABLE public.messages ADD COLUMN read_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- Create message_reads table for room messages (many readers)
CREATE TABLE public.message_reads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  message_id UUID NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  read_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(message_id, user_id)
);

-- Enable RLS
ALTER TABLE public.message_reads ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Authenticated users can view read receipts"
ON public.message_reads FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Users can insert own read receipts"
ON public.message_reads FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Index for fast lookups
CREATE INDEX idx_message_reads_message_id ON public.message_reads(message_id);
CREATE INDEX idx_messages_dm_read ON public.messages(dm_id, read_at) WHERE dm_id IS NOT NULL;


-- Add new columns to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_online boolean NOT NULL DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS job_title text NOT NULL DEFAULT '';

-- Add created_by to rooms
ALTER TABLE public.rooms ADD COLUMN IF NOT EXISTS created_by uuid;

-- Create storage bucket for shared files
INSERT INTO storage.buckets (id, name, public)
VALUES ('shared-files', 'shared-files', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies
CREATE POLICY "Shared files are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'shared-files');

CREATE POLICY "Authenticated users can upload shared files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'shared-files');

CREATE POLICY "Authenticated users can delete own shared files"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'shared-files' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Allow authenticated users to update messages
CREATE POLICY "Authenticated users can update messages"
ON public.messages FOR UPDATE
TO authenticated
USING (auth.uid() = sender_id);

-- Seed default rooms if empty
INSERT INTO public.rooms (name, icon, description, active_users, members, pinned_messages)
SELECT * FROM (VALUES
  ('General', '🏢', 'Company-wide announcements', 0, ARRAY[]::text[], ARRAY[]::text[]),
  ('Trading Desk', '📈', 'Live trading discussions', 0, ARRAY[]::text[], ARRAY[]::text[]),
  ('Dev Hub', '⚙️', 'Engineering updates', 0, ARRAY[]::text[], ARRAY[]::text[]),
  ('Leadership', '🔑', 'Executive discussions', 0, ARRAY[]::text[], ARRAY[]::text[]),
  ('Marketing', '📣', 'Campaigns and content', 0, ARRAY[]::text[], ARRAY[]::text[]),
  ('Water Cooler', '💧', 'Off-topic fun', 0, ARRAY[]::text[], ARRAY[]::text[])
) AS t(name, icon, description, active_users, members, pinned_messages)
WHERE NOT EXISTS (SELECT 1 FROM public.rooms LIMIT 1);

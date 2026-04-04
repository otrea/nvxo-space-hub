
-- Drop overly permissive policies
DROP POLICY IF EXISTS "Authenticated users can upload files" ON public.shared_files;
DROP POLICY IF EXISTS "Authenticated users can send messages" ON public.messages;

-- More restrictive: files require authenticated user
CREATE POLICY "Authenticated users can upload files" ON public.shared_files
  FOR INSERT TO authenticated WITH CHECK (shared_by IS NOT NULL);

-- Messages: sender_id must match auth user
CREATE POLICY "Authenticated users can send messages" ON public.messages
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = sender_id);

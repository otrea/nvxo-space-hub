
-- MESSAGES: allow users to delete their own messages
CREATE POLICY "Users can delete own messages"
ON public.messages FOR DELETE TO authenticated
USING (auth.uid() = sender_id);

-- SHARED_FILES: uploader or admins can delete
CREATE POLICY "Uploader or admins can delete files"
ON public.shared_files FOR DELETE TO authenticated
USING (
  auth.uid()::text = shared_by
  OR public.has_role(auth.uid(), 'admin')
  OR public.has_role(auth.uid(), 'superadmin')
);

-- CALLS: authenticated can insert
CREATE POLICY "Authenticated users can insert calls"
ON public.calls FOR INSERT TO authenticated
WITH CHECK (true);

-- CALLS: authenticated can update
CREATE POLICY "Authenticated users can update calls"
ON public.calls FOR UPDATE TO authenticated
USING (true);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, display_name, email, initials, avatar_color, role, status, is_online, job_title)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.email, ''),
    UPPER(LEFT(COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)), 2)),
    '#FF3D8F',
    'Member',
    'online',
    false,
    ''
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();

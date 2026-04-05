
DROP POLICY IF EXISTS "Admins and superadmins can create rooms" ON public.rooms;

CREATE POLICY "Authenticated users can create rooms"
ON public.rooms
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = created_by);

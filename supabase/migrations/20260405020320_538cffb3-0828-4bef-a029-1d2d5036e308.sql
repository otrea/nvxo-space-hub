
DROP POLICY IF EXISTS "Authenticated users can create rooms" ON public.rooms;

CREATE POLICY "Admins and superadmins can create rooms"
ON public.rooms
FOR INSERT
TO authenticated
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role)
);

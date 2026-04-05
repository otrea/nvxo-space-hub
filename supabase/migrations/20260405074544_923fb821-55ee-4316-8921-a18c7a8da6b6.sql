
-- Create room_members table
CREATE TABLE public.room_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  room_id UUID NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(room_id, user_id)
);

-- Enable RLS
ALTER TABLE public.room_members ENABLE ROW LEVEL SECURITY;

-- Everyone can see members
CREATE POLICY "Authenticated users can view room members"
ON public.room_members FOR SELECT
TO authenticated
USING (true);

-- Admins/superadmins can add members
CREATE POLICY "Admins can add room members"
ON public.room_members FOR INSERT
TO authenticated
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role)
);

-- Admins/superadmins can remove members
CREATE POLICY "Admins can remove room members"
ON public.room_members FOR DELETE
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role)
);

-- Index for fast lookups
CREATE INDEX idx_room_members_room ON public.room_members(room_id);
CREATE INDEX idx_room_members_user ON public.room_members(user_id);

-- Migrate existing members from rooms.members array
INSERT INTO public.room_members (room_id, user_id)
SELECT r.id, unnest(r.members)::uuid
FROM public.rooms r
WHERE r.members IS NOT NULL AND array_length(r.members, 1) > 0
ON CONFLICT (room_id, user_id) DO NOTHING;

-- Update messages SELECT policy to scope room messages to members
DROP POLICY IF EXISTS "Users can view room messages" ON public.messages;
CREATE POLICY "Users can view room messages"
ON public.messages FOR SELECT
TO authenticated
USING (
  dm_id IS NOT NULL
  OR room_id IS NULL
  OR EXISTS (SELECT 1 FROM public.room_members rm WHERE rm.room_id = messages.room_id AND rm.user_id = auth.uid())
);

-- Update messages INSERT policy to scope to room members
DROP POLICY IF EXISTS "Authenticated users can send messages" ON public.messages;
CREATE POLICY "Authenticated users can send messages"
ON public.messages FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = sender_id
  AND (
    dm_id IS NOT NULL
    OR room_id IS NULL
    OR EXISTS (SELECT 1 FROM public.room_members rm WHERE rm.room_id = messages.room_id AND rm.user_id = auth.uid())
  )
);

-- Trigger to auto-add creator when room is created
CREATE OR REPLACE FUNCTION public.auto_add_room_creator()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.created_by IS NOT NULL THEN
    INSERT INTO public.room_members (room_id, user_id)
    VALUES (NEW.id, NEW.created_by)
    ON CONFLICT (room_id, user_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_auto_add_room_creator
AFTER INSERT ON public.rooms
FOR EACH ROW
EXECUTE FUNCTION public.auto_add_room_creator();

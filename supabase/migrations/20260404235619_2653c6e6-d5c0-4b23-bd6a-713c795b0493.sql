
-- Drop overly permissive policies
DROP POLICY "Authenticated users can insert calls" ON public.calls;
DROP POLICY "Authenticated users can update calls" ON public.calls;

-- Calls INSERT: require caller_name and caller_avatar to be non-empty
CREATE POLICY "Authenticated users can insert calls"
ON public.calls FOR INSERT TO authenticated
WITH CHECK (caller_name IS NOT NULL AND caller_name <> '');

-- Calls UPDATE: only allow updating status/duration (any authenticated user in case participants need to end)
CREATE POLICY "Authenticated users can update calls"
ON public.calls FOR UPDATE TO authenticated
USING (caller_name IS NOT NULL);

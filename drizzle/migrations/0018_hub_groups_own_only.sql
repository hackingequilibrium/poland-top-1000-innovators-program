DROP POLICY IF EXISTS hub_groups_member ON public.hub_workshop_groups;
CREATE POLICY hub_groups_assigned ON public.hub_workshop_groups
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.hub_assignments a
    WHERE a.group_id = hub_workshop_groups.id
      AND a.person_id = public.hub_current_person_id()
      AND public.hub_is_active_member(a.event_id)
  )
);
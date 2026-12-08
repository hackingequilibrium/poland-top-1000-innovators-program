ALTER TABLE public.hub_announcements ADD COLUMN is_draft boolean NOT NULL DEFAULT true;
CREATE OR REPLACE FUNCTION public.hub_can_view_announcement(p_announcement_id uuid)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE a public.hub_announcements%ROWTYPE; v_person uuid := public.hub_current_person_id(); v_membership public.hub_memberships%ROWTYPE;
BEGIN
  SELECT * INTO a FROM public.hub_announcements WHERE id=p_announcement_id;
  IF a.id IS NULL OR a.is_draft OR a.archived_at IS NOT NULL OR a.publish_at>now() OR (a.expires_at IS NOT NULL AND a.expires_at<=now()) THEN RETURN false; END IF;
  IF public.has_role(auth.uid(),'admin') THEN RETURN true; END IF;
  SELECT * INTO v_membership FROM public.hub_memberships WHERE event_id=a.event_id AND person_id=v_person AND account_status='activated';
  IF v_membership.id IS NULL THEN RETURN false; END IF;
  RETURN a.target_type='everyone'
    OR (a.target_type='role' AND a.target_value=ANY(v_membership.roles))
    OR (a.target_type='day' AND a.target_value ~ '^[1-4]$' AND a.target_value::smallint=ANY(v_membership.access_days))
    OR (a.target_type='person' AND a.target_value=v_person::text)
    OR (a.target_type='group' AND EXISTS (SELECT 1 FROM public.hub_assignments x WHERE x.person_id=v_person AND x.group_id::text=a.target_value));
END;
$$;
REVOKE EXECUTE ON FUNCTION public.hub_can_view_announcement(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.hub_can_view_announcement(uuid) TO authenticated, service_role;

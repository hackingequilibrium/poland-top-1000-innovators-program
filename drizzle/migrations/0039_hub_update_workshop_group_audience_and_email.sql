ALTER TABLE public.hub_announcements DROP CONSTRAINT hub_announcements_target_type_check;
ALTER TABLE public.hub_announcements ADD CONSTRAINT hub_announcements_target_type_check
  CHECK (target_type = ANY (ARRAY['everyone'::text, 'role'::text, 'day'::text, 'person'::text, 'group'::text, 'workshop_group'::text]));
ALTER TABLE public.hub_announcements ADD COLUMN emailed_at timestamptz;

CREATE OR REPLACE FUNCTION public.hub_validate_announcement()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  NEW.title := btrim(NEW.title); NEW.message := btrim(NEW.message);
  IF char_length(NEW.title) NOT BETWEEN 1 AND 200 OR char_length(NEW.message) NOT BETWEEN 1 AND 10000 THEN RAISE EXCEPTION 'Announcement title or message has an invalid length'; END IF;
  IF NEW.link_url <> '' AND NEW.link_url !~ '^https?://' THEN RAISE EXCEPTION 'Announcement link must use HTTP or HTTPS'; END IF;
  IF NEW.target_type <> 'everyone' AND NEW.target_value = '' THEN RAISE EXCEPTION 'Choose an announcement audience'; END IF;
  IF NEW.target_type = 'workshop_group' AND NEW.target_value NOT IN ('any','G1','G2','G3','G4') THEN RAISE EXCEPTION 'Choose a workshop group audience'; END IF;
  IF NEW.expires_at IS NOT NULL AND NEW.expires_at <= NEW.publish_at THEN RAISE EXCEPTION 'Expiration must be after publication'; END IF;
  NEW.updated_at := now(); RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.hub_can_view_announcement(p_announcement_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
    OR (a.target_type='group' AND EXISTS (SELECT 1 FROM public.hub_assignments x WHERE x.person_id=v_person AND x.group_id::text=a.target_value))
    OR (a.target_type='workshop_group' AND v_membership.workshop_group IS NOT NULL AND (a.target_value='any' OR a.target_value=v_membership.workshop_group));
END;
$function$;

CREATE OR REPLACE FUNCTION public.hub_push_targets(p_announcement_id uuid)
 RETURNS TABLE(id uuid, endpoint text, p256dh text, auth text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT s.id, s.endpoint, s.p256dh, s.auth
  FROM public.hub_announcements a
  JOIN public.hub_memberships m ON m.event_id = a.event_id AND m.account_status = 'activated' AND m.deletion_requested_at IS NULL
  JOIN public.hub_push_subscriptions s ON s.event_id = a.event_id AND s.person_id = m.person_id
  WHERE a.id = p_announcement_id
    AND NOT a.is_draft AND a.archived_at IS NULL AND a.publish_at <= now() AND (a.expires_at IS NULL OR a.expires_at > now())
    AND (a.target_type = 'everyone'
      OR (a.target_type = 'role' AND a.target_value = ANY(m.roles))
      OR (a.target_type = 'day' AND a.target_value ~ '^[1-4]$' AND a.target_value::smallint = ANY(m.access_days))
      OR (a.target_type = 'person' AND a.target_value = m.person_id::text)
      OR (a.target_type = 'group' AND EXISTS (SELECT 1 FROM public.hub_assignments x WHERE x.person_id = m.person_id AND x.group_id::text = a.target_value))
      OR (a.target_type = 'workshop_group' AND m.workshop_group IS NOT NULL AND (a.target_value = 'any' OR a.target_value = m.workshop_group)));
$function$;

-- Who is emailed for a published update: the same audience, including invited people who have not signed in yet.
CREATE OR REPLACE FUNCTION public.hub_email_targets(p_announcement_id uuid)
 RETURNS TABLE(person_id uuid, email text, first_name text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT p.id, lower(p.email), p.first_name
  FROM public.hub_announcements a
  JOIN public.hub_memberships m ON m.event_id = a.event_id AND m.account_status IN ('activated','pending') AND m.deletion_requested_at IS NULL
  JOIN public.hub_people p ON p.id = m.person_id AND coalesce(p.email, '') <> ''
  WHERE a.id = p_announcement_id
    AND NOT a.is_draft AND a.archived_at IS NULL AND a.publish_at <= now() AND (a.expires_at IS NULL OR a.expires_at > now())
    AND (m.account_status = 'activated' OR m.invitation_status = 'sent')
    AND (a.target_type = 'everyone'
      OR (a.target_type = 'role' AND a.target_value = ANY(m.roles))
      OR (a.target_type = 'day' AND a.target_value ~ '^[1-4]$' AND a.target_value::smallint = ANY(m.access_days))
      OR (a.target_type = 'person' AND a.target_value = m.person_id::text)
      OR (a.target_type = 'group' AND EXISTS (SELECT 1 FROM public.hub_assignments x WHERE x.person_id = m.person_id AND x.group_id::text = a.target_value))
      OR (a.target_type = 'workshop_group' AND m.workshop_group IS NOT NULL AND (a.target_value = 'any' OR a.target_value = m.workshop_group)));
$function$;
REVOKE ALL ON FUNCTION public.hub_email_targets(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.hub_email_targets(uuid) TO service_role;
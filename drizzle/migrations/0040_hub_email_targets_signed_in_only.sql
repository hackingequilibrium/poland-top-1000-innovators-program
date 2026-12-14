-- Who is emailed for a published update: the same people who can see it in the Hub.
CREATE OR REPLACE FUNCTION public.hub_email_targets(p_announcement_id uuid)
 RETURNS TABLE(person_id uuid, email text, first_name text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT p.id, lower(p.email), p.first_name
  FROM public.hub_announcements a
  JOIN public.hub_memberships m ON m.event_id = a.event_id AND m.account_status = 'activated' AND m.deletion_requested_at IS NULL
  JOIN public.hub_people p ON p.id = m.person_id AND coalesce(p.email, '') <> ''
  WHERE a.id = p_announcement_id
    AND NOT a.is_draft AND a.archived_at IS NULL AND a.publish_at <= now() AND (a.expires_at IS NULL OR a.expires_at > now())
    AND (a.target_type = 'everyone'
      OR (a.target_type = 'role' AND a.target_value = ANY(m.roles))
      OR (a.target_type = 'day' AND a.target_value ~ '^[1-4]$' AND a.target_value::smallint = ANY(m.access_days))
      OR (a.target_type = 'person' AND a.target_value = m.person_id::text)
      OR (a.target_type = 'group' AND EXISTS (SELECT 1 FROM public.hub_assignments x WHERE x.person_id = m.person_id AND x.group_id::text = a.target_value))
      OR (a.target_type = 'workshop_group' AND m.workshop_group IS NOT NULL AND (a.target_value = 'any' OR a.target_value = m.workshop_group)));
$function$;
REVOKE ALL ON FUNCTION public.hub_email_targets(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.hub_email_targets(uuid) TO service_role;
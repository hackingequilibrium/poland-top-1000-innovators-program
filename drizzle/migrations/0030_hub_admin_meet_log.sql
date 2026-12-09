CREATE OR REPLACE FUNCTION public.hub_admin_meet_log(p_event_slug text)
RETURNS TABLE(request_id uuid, from_person_id uuid, from_name text, to_person_id uuid, to_name text, state text,
  created_at timestamptz, matched_at timestamptz, from_notice_read boolean, to_notice_read boolean,
  from_email_status text, to_email_status text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_event uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admin access required'; END IF;
  SELECT e.id INTO v_event FROM public.hub_events e WHERE e.slug = p_event_slug;
  IF v_event IS NULL THEN RAISE EXCEPTION 'Unknown event'; END IF;
  RETURN QUERY
    SELECT r.id, f.id, btrim(f.first_name || ' ' || f.last_name), t.id, btrim(t.first_name || ' ' || t.last_name),
      -- A "Not now" stays private, also here: it reads as waiting.
      CASE WHEN r.status = 'matched' THEN 'matched' ELSE 'waiting' END,
      r.created_at,
      CASE WHEN r.status = 'matched' THEN r.responded_at END,
      CASE WHEN r.status = 'matched' THEN nf.is_read END,
      CASE WHEN r.status = 'matched' THEN nt.is_read END,
      CASE WHEN r.status = 'matched' THEN ef.status END,
      CASE WHEN r.status = 'matched' THEN et.status END
    FROM public.hub_meet_requests r
    JOIN public.hub_people f ON f.id = r.from_person_id
    JOIN public.hub_people t ON t.id = r.to_person_id
    -- The match notices are written in the same transaction as the match, so they share its timestamp.
    LEFT JOIN LATERAL (
      SELECT EXISTS (SELECT 1 FROM public.hub_announcement_reads x WHERE x.announcement_id = a.id AND x.person_id = f.id) AS is_read
      FROM public.hub_announcements a
      WHERE a.event_id = r.event_id AND a.target_type = 'person' AND a.target_value = f.id::text
        AND a.category = 'social' AND a.created_at = r.responded_at
      LIMIT 1) nf ON true
    LEFT JOIN LATERAL (
      SELECT EXISTS (SELECT 1 FROM public.hub_announcement_reads x WHERE x.announcement_id = a.id AND x.person_id = t.id) AS is_read
      FROM public.hub_announcements a
      WHERE a.event_id = r.event_id AND a.target_type = 'person' AND a.target_value = t.id::text
        AND a.category = 'social' AND a.created_at = r.responded_at
      LIMIT 1) nt ON true
    -- The first match email to that address after the match was claimed, at its latest status.
    LEFT JOIN LATERAL (
      SELECT (SELECT l2.status FROM public.email_send_log l2 WHERE l2.message_id = l.message_id ORDER BY l2.created_at DESC LIMIT 1) AS status
      FROM public.email_send_log l
      WHERE l.template_name = 'hub-meet-match' AND lower(l.recipient_email) = lower(f.email)
        AND r.match_emailed_at IS NOT NULL AND l.created_at >= r.match_emailed_at - interval '5 seconds'
      ORDER BY l.created_at LIMIT 1) ef ON true
    LEFT JOIN LATERAL (
      SELECT (SELECT l2.status FROM public.email_send_log l2 WHERE l2.message_id = l.message_id ORDER BY l2.created_at DESC LIMIT 1) AS status
      FROM public.email_send_log l
      WHERE l.template_name = 'hub-meet-match' AND lower(l.recipient_email) = lower(t.email)
        AND r.match_emailed_at IS NOT NULL AND l.created_at >= r.match_emailed_at - interval '5 seconds'
      ORDER BY l.created_at LIMIT 1) et ON true
    WHERE r.event_id = v_event
    ORDER BY coalesce(CASE WHEN r.status = 'matched' THEN r.responded_at END, r.created_at) DESC;
END $function$;

REVOKE EXECUTE ON FUNCTION public.hub_admin_meet_log(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.hub_admin_meet_log(text) TO authenticated, service_role;
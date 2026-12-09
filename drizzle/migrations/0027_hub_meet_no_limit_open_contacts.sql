CREATE OR REPLACE FUNCTION public.hub_meet_send(p_event_slug text, p_person_id uuid, p_note text DEFAULT '')
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_event uuid; v_me uuid := public.hub_current_person_id(); r public.hub_meet_requests%ROWTYPE;
  v_note text := btrim(regexp_replace(coalesce(p_note, ''), '\s+', ' ', 'g'));
BEGIN
  SELECT e.id INTO v_event FROM public.hub_events e WHERE e.slug = p_event_slug;
  IF v_event IS NULL OR v_me IS NULL THEN RAISE EXCEPTION 'Active Hub membership required'; END IF;
  IF NOT public.hub_meet_listed(v_event, v_me) THEN RAISE EXCEPTION 'To send meeting requests, show yourself in the directory first (Profile).'; END IF;
  IF p_person_id IS NULL OR p_person_id = v_me OR NOT public.hub_meet_listed(v_event, p_person_id) THEN RAISE EXCEPTION 'That profile isn’t available.'; END IF;
  IF char_length(v_note) > 140 THEN RAISE EXCEPTION 'Keep the note to one line (140 characters).'; END IF;
  -- Serialize the two people so simultaneous requests become one agreed meeting, not two rows.
  PERFORM pg_advisory_xact_lock(hashtextextended(v_event::text || least(v_me, p_person_id)::text || greatest(v_me, p_person_id)::text, 0));
  SELECT * INTO r FROM public.hub_meet_requests x WHERE x.event_id = v_event
    AND ((x.from_person_id = v_me AND x.to_person_id = p_person_id) OR (x.from_person_id = p_person_id AND x.to_person_id = v_me));
  IF r.id IS NOT NULL THEN
    IF r.status = 'matched' THEN RETURN 'matched'; END IF;
    IF r.from_person_id = v_me THEN RETURN 'sent'; END IF;
    -- They asked first (even if set aside earlier): asking back is agreeing.
    PERFORM public.hub_meet_mark_matched(r.id);
    RETURN 'matched';
  END IF;
  INSERT INTO public.hub_meet_requests(event_id, from_person_id, to_person_id, note) VALUES (v_event, v_me, p_person_id, v_note);
  RETURN 'sent';
END $$;
REVOKE EXECUTE ON FUNCTION public.hub_meet_send(text, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.hub_meet_send(text, uuid, text) TO authenticated;

DROP FUNCTION public.hub_meet_limit();

CREATE OR REPLACE FUNCTION public.hub_directory(p_event_slug text, p_search text DEFAULT ''::text, p_role text DEFAULT ''::text, p_day smallint DEFAULT NULL::smallint, p_limit integer DEFAULT 40, p_offset integer DEFAULT 0)
 RETURNS TABLE(id uuid, first_name text, last_name text, title text, affiliation text, photo_url text, bio text, linkedin_url text, website text, city_country text, expertise_tags text[], verticals text[], objectives text[], roles text[], access_days smallint[], email text, phone text, public_speaker boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_event uuid;
BEGIN
  SELECT e.id INTO v_event FROM public.hub_events e WHERE e.slug=p_event_slug;
  IF v_event IS NULL OR NOT public.hub_is_active_member(v_event) THEN RAISE EXCEPTION 'Active Hub membership required'; END IF;
  IF char_length(p_search) > 100 OR coalesce(p_limit,40) < 1 OR coalesce(p_offset,0) < 0 THEN RAISE EXCEPTION 'Invalid directory query'; END IF;
  RETURN QUERY
    SELECT p.id,p.first_name,p.last_name,p.title,p.affiliation,p.photo_url,p.bio,p.linkedin_url,p.website,p.city_country,
      p.expertise_tags,p.verticals,p.objectives,m.roles,m.access_days,
      CASE WHEN m.share_email THEN p.email ELSE NULL END,
      CASE WHEN m.share_phone THEN p.phone ELSE NULL END,
      p.public_speaker
    FROM public.hub_people p JOIN public.hub_memberships m ON m.person_id=p.id
    WHERE m.event_id=v_event
      AND m.account_status='activated'
      AND m.terms_accepted_at IS NOT NULL
      AND NOT m.directory_opt_out
      AND (p.public_speaker OR m.directory_visible)
      AND (p_role='' OR p_role=ANY(m.roles)) AND (p_day IS NULL OR p_day=ANY(m.access_days))
      AND (p_search='' OR (p.first_name||' '||p.last_name||' '||p.affiliation||' '||p.title||' '||p.bio||' '||array_to_string(p.expertise_tags,' ')) ILIKE '%'||p_search||'%')
    ORDER BY lower(p.last_name),lower(p.first_name) LIMIT least(p_limit,100) OFFSET p_offset;
END;
$function$;
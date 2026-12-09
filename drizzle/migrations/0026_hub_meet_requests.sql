CREATE TABLE public.hub_meet_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.hub_events(id) ON DELETE CASCADE,
  from_person_id uuid NOT NULL REFERENCES public.hub_people(id) ON DELETE CASCADE,
  to_person_id uuid NOT NULL REFERENCES public.hub_people(id) ON DELETE CASCADE,
  note text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  responded_at timestamptz,
  CONSTRAINT hub_meet_requests_not_self CHECK (from_person_id <> to_person_id),
  CONSTRAINT hub_meet_requests_note_length CHECK (char_length(note) <= 140),
  CONSTRAINT hub_meet_requests_status_check CHECK (status IN ('pending','declined','matched'))
);
-- One row per pair of people, whoever asked first.
CREATE UNIQUE INDEX hub_meet_requests_pair_idx ON public.hub_meet_requests (event_id, least(from_person_id, to_person_id), greatest(from_person_id, to_person_id));
CREATE INDEX hub_meet_requests_from_idx ON public.hub_meet_requests (event_id, from_person_id);
CREATE INDEX hub_meet_requests_to_idx ON public.hub_meet_requests (event_id, to_person_id);
GRANT ALL ON public.hub_meet_requests TO service_role;
ALTER TABLE public.hub_meet_requests ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.hub_meet_requests IS 'Hub meeting requests. No direct access: participants use the hub_meet_* functions so a "Not now" (declined) is never revealed to the sender.';

CREATE FUNCTION public.hub_meet_limit() RETURNS integer LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $$ SELECT 10 $$;

-- Same visibility rule as the directory: activated, onboarded and listed.
CREATE FUNCTION public.hub_meet_listed(p_event_id uuid, p_person_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.hub_people p JOIN public.hub_memberships m ON m.person_id = p.id
    WHERE p.id = p_person_id AND m.event_id = p_event_id AND m.account_status = 'activated'
      AND m.terms_accepted_at IS NOT NULL AND NOT m.directory_opt_out AND (p.public_speaker OR m.directory_visible)
  )
$$;
REVOKE EXECUTE ON FUNCTION public.hub_meet_listed(uuid, uuid) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.hub_meet_mark_matched(p_request_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r public.hub_meet_requests%ROWTYPE; v_from text; v_to text;
BEGIN
  UPDATE public.hub_meet_requests SET status = 'matched', responded_at = now() WHERE id = p_request_id RETURNING * INTO r;
  SELECT btrim(first_name || ' ' || last_name) INTO v_from FROM public.hub_people WHERE id = r.from_person_id;
  SELECT btrim(first_name || ' ' || last_name) INTO v_to FROM public.hub_people WHERE id = r.to_person_id;
  INSERT INTO public.hub_announcements(event_id, title, message, priority, category, target_type, target_value, created_by, is_draft)
  VALUES
    (r.event_id, 'You’re both keen to meet', format('You and %s both said you’d like to meet. Find each other under People, in My contacts, with what you’ve each chosen to share.', v_to), 'normal', 'social', 'person', r.from_person_id::text, auth.uid(), false),
    (r.event_id, 'You’re both keen to meet', format('You and %s both said you’d like to meet. Find each other under People, in My contacts, with what you’ve each chosen to share.', v_from), 'normal', 'social', 'person', r.to_person_id::text, auth.uid(), false);
END $$;
REVOKE EXECUTE ON FUNCTION public.hub_meet_mark_matched(uuid) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.hub_meet_overview(p_event_slug text)
RETURNS TABLE(request_id uuid, person_id uuid, direction text, state text, note text, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_event uuid; v_me uuid := public.hub_current_person_id();
BEGIN
  SELECT e.id INTO v_event FROM public.hub_events e WHERE e.slug = p_event_slug;
  IF v_event IS NULL OR v_me IS NULL OR NOT public.hub_is_active_member(v_event) THEN RAISE EXCEPTION 'Active Hub membership required'; END IF;
  RETURN QUERY
    -- The sender never learns about a "Not now": it keeps reading as waiting.
    SELECT r.id, r.to_person_id, 'outgoing'::text, CASE WHEN r.status = 'matched' THEN 'matched' ELSE 'waiting' END, r.note, r.created_at
      FROM public.hub_meet_requests r
      WHERE r.event_id = v_event AND r.from_person_id = v_me AND public.hub_meet_listed(v_event, r.to_person_id)
    UNION ALL
    SELECT r.id, r.from_person_id, 'incoming'::text, CASE WHEN r.status = 'matched' THEN 'matched' ELSE 'waiting' END, r.note, r.created_at
      FROM public.hub_meet_requests r
      WHERE r.event_id = v_event AND r.to_person_id = v_me AND r.status <> 'declined' AND public.hub_meet_listed(v_event, r.from_person_id)
    ORDER BY 6;
END $$;

CREATE FUNCTION public.hub_meet_send(p_event_slug text, p_person_id uuid, p_note text DEFAULT '')
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_event uuid; v_me uuid := public.hub_current_person_id(); r public.hub_meet_requests%ROWTYPE;
  v_note text := btrim(regexp_replace(coalesce(p_note, ''), '\s+', ' ', 'g')); v_used integer;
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
  SELECT count(*) INTO v_used FROM public.hub_meet_requests x
    WHERE x.event_id = v_event AND x.from_person_id = v_me AND x.status <> 'matched' AND public.hub_meet_listed(v_event, x.to_person_id);
  IF v_used >= public.hub_meet_limit() THEN RAISE EXCEPTION 'You’ve used all % meeting requests. Withdraw one to send another.', public.hub_meet_limit(); END IF;
  INSERT INTO public.hub_meet_requests(event_id, from_person_id, to_person_id, note) VALUES (v_event, v_me, p_person_id, v_note);
  RETURN 'sent';
END $$;

CREATE FUNCTION public.hub_meet_respond(p_request_id uuid, p_action text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_me uuid := public.hub_current_person_id(); r public.hub_meet_requests%ROWTYPE;
BEGIN
  IF v_me IS NULL THEN RAISE EXCEPTION 'Active Hub membership required'; END IF;
  SELECT * INTO r FROM public.hub_meet_requests WHERE id = p_request_id AND to_person_id = v_me FOR UPDATE;
  IF r.id IS NULL OR NOT public.hub_is_active_member(r.event_id) THEN RAISE EXCEPTION 'This request is no longer available.'; END IF;
  IF p_action = 'accept' THEN
    IF r.status <> 'matched' THEN PERFORM public.hub_meet_mark_matched(r.id); END IF;
    RETURN 'matched';
  ELSIF p_action = 'not_now' THEN
    IF r.status = 'matched' THEN RAISE EXCEPTION 'You’ve both already agreed to meet.'; END IF;
    UPDATE public.hub_meet_requests SET status = 'declined', responded_at = now() WHERE id = r.id;
    RETURN 'declined';
  ELSIF p_action = 'undo' THEN
    IF r.status = 'declined' THEN UPDATE public.hub_meet_requests SET status = 'pending', responded_at = NULL WHERE id = r.id; END IF;
    RETURN 'pending';
  END IF;
  RAISE EXCEPTION 'Unknown action';
END $$;

CREATE FUNCTION public.hub_meet_withdraw(p_request_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_me uuid := public.hub_current_person_id(); r public.hub_meet_requests%ROWTYPE;
BEGIN
  IF v_me IS NULL THEN RAISE EXCEPTION 'Active Hub membership required'; END IF;
  SELECT * INTO r FROM public.hub_meet_requests WHERE id = p_request_id AND from_person_id = v_me FOR UPDATE;
  IF r.id IS NULL THEN RETURN; END IF;
  IF r.status = 'matched' THEN RAISE EXCEPTION 'You’ve both already agreed to meet.'; END IF;
  DELETE FROM public.hub_meet_requests WHERE id = r.id;
END $$;

REVOKE EXECUTE ON FUNCTION public.hub_meet_overview(text), public.hub_meet_send(text, uuid, text), public.hub_meet_respond(uuid, text), public.hub_meet_withdraw(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.hub_meet_overview(text), public.hub_meet_send(text, uuid, text), public.hub_meet_respond(uuid, text), public.hub_meet_withdraw(uuid) TO authenticated;

-- Shared email and phone are shown only to people the owner has agreed to meet (and to the owner).
CREATE OR REPLACE FUNCTION public.hub_directory(p_event_slug text, p_search text DEFAULT ''::text, p_role text DEFAULT ''::text, p_day smallint DEFAULT NULL::smallint, p_limit integer DEFAULT 40, p_offset integer DEFAULT 0)
 RETURNS TABLE(id uuid, first_name text, last_name text, title text, affiliation text, photo_url text, bio text, linkedin_url text, website text, city_country text, expertise_tags text[], verticals text[], objectives text[], roles text[], access_days smallint[], email text, phone text, public_speaker boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_event uuid; v_me uuid := public.hub_current_person_id();
BEGIN
  SELECT e.id INTO v_event FROM public.hub_events e WHERE e.slug=p_event_slug;
  IF v_event IS NULL OR NOT public.hub_is_active_member(v_event) THEN RAISE EXCEPTION 'Active Hub membership required'; END IF;
  IF char_length(p_search) > 100 OR coalesce(p_limit,40) < 1 OR coalesce(p_offset,0) < 0 THEN RAISE EXCEPTION 'Invalid directory query'; END IF;
  RETURN QUERY
    SELECT p.id,p.first_name,p.last_name,p.title,p.affiliation,p.photo_url,p.bio,p.linkedin_url,p.website,p.city_country,
      p.expertise_tags,p.verticals,p.objectives,m.roles,m.access_days,
      CASE WHEN m.share_email AND (p.id = v_me OR k.id IS NOT NULL) THEN p.email ELSE NULL END,
      CASE WHEN m.share_phone AND (p.id = v_me OR k.id IS NOT NULL) THEN p.phone ELSE NULL END,
      p.public_speaker
    FROM public.hub_people p JOIN public.hub_memberships m ON m.person_id=p.id
    LEFT JOIN public.hub_meet_requests k ON k.event_id = v_event AND k.status = 'matched'
      AND ((k.from_person_id = v_me AND k.to_person_id = p.id) OR (k.to_person_id = v_me AND k.from_person_id = p.id))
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
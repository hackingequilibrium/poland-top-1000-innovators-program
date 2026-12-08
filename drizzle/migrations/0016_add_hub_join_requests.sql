CREATE TABLE public.hub_join_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.hub_events(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  organization_title text NOT NULL DEFAULT '',
  participation text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','declined')),
  membership_id uuid REFERENCES public.hub_memberships(id) ON DELETE SET NULL,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX hub_join_requests_event_email_unique ON public.hub_join_requests (event_id, lower(email));
CREATE INDEX hub_join_requests_membership_idx ON public.hub_join_requests (membership_id);
CREATE INDEX hub_join_requests_status_idx ON public.hub_join_requests (event_id, status, created_at);
GRANT SELECT ON public.hub_join_requests TO authenticated;
GRANT ALL ON public.hub_join_requests TO service_role;
ALTER TABLE public.hub_join_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY hub_join_requests_admin ON public.hub_join_requests FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.hub_submit_join_request(p_event_slug text, p_full_name text, p_email text, p_organization_title text, p_participation text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_event uuid; v_name text := btrim(coalesce(p_full_name,'')); v_email text := lower(btrim(coalesce(p_email,'')));
  v_org text := btrim(coalesce(p_organization_title,''));
BEGIN
  SELECT id INTO v_event FROM public.hub_events WHERE slug = p_event_slug;
  IF v_event IS NULL THEN RAISE EXCEPTION 'Unknown event'; END IF;
  IF char_length(v_name) NOT BETWEEN 2 AND 200 THEN RAISE EXCEPTION 'Enter your full name'; END IF;
  IF char_length(v_email) > 255 OR v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN RAISE EXCEPTION 'Enter a valid email address'; END IF;
  IF char_length(v_org) NOT BETWEEN 2 AND 300 THEN RAISE EXCEPTION 'Enter your organization and title'; END IF;
  IF p_participation IS NULL OR p_participation NOT IN ('attendee','speaker','investor','mentor','partner','community guest') THEN RAISE EXCEPTION 'Choose how you are taking part'; END IF;
  -- One request per address and event: a repeat only refreshes a request that is still waiting.
  INSERT INTO public.hub_join_requests(event_id, full_name, email, organization_title, participation)
  VALUES (v_event, v_name, v_email, v_org, p_participation)
  ON CONFLICT (event_id, lower(email)) DO UPDATE
    SET full_name = EXCLUDED.full_name, organization_title = EXCLUDED.organization_title,
        participation = EXCLUDED.participation, updated_at = now()
    WHERE public.hub_join_requests.status = 'pending';
END $$;
REVOKE EXECUTE ON FUNCTION public.hub_submit_join_request(text,text,text,text,text) FROM public;
GRANT EXECUTE ON FUNCTION public.hub_submit_join_request(text,text,text,text,text) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.hub_approve_join_request(p_request_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r public.hub_join_requests%ROWTYPE; v_person uuid; v_membership uuid; v_parts text[]; v_first text; v_last text; v_title text := ''; v_aff text;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin access required'; END IF;
  SELECT * INTO r FROM public.hub_join_requests WHERE id = p_request_id FOR UPDATE;
  IF r.id IS NULL THEN RAISE EXCEPTION 'Request not found'; END IF;
  IF r.status = 'approved' AND r.membership_id IS NOT NULL THEN RETURN r.membership_id; END IF;
  v_parts := regexp_split_to_array(btrim(r.full_name), '\s+');
  v_last := v_parts[array_length(v_parts,1)];
  v_first := array_to_string(v_parts[1:array_length(v_parts,1)-1], ' ');
  IF position(',' in r.organization_title) > 0 THEN
    v_title := btrim(split_part(r.organization_title, ',', 1));
    v_aff := btrim(substr(r.organization_title, position(',' in r.organization_title) + 1));
  ELSE v_aff := r.organization_title; END IF;
  SELECT id INTO v_person FROM public.hub_people WHERE lower(email) = lower(r.email);
  IF v_person IS NULL THEN
    INSERT INTO public.hub_people(email, first_name, last_name, title, affiliation)
    VALUES (r.email, v_first, v_last, v_title, v_aff) RETURNING id INTO v_person;
  END IF;
  SELECT id INTO v_membership FROM public.hub_memberships WHERE event_id = r.event_id AND person_id = v_person;
  IF v_membership IS NULL THEN
    INSERT INTO public.hub_memberships(event_id, person_id, roles, access_days)
    VALUES (r.event_id, v_person, ARRAY[r.participation],
      CASE WHEN r.participation = 'community guest' THEN ARRAY[4]::smallint[] ELSE ARRAY[1,2,3,4]::smallint[] END)
    RETURNING id INTO v_membership;
  END IF;
  UPDATE public.hub_join_requests SET status='approved', membership_id=v_membership, reviewed_by=auth.uid(), reviewed_at=now(), updated_at=now() WHERE id = r.id;
  INSERT INTO public.hub_audit_logs(event_id, actor_user_id, action, entity_type, entity_id, details)
    VALUES (r.event_id, auth.uid(), 'join_request_approved', 'join_request', r.id, jsonb_build_object('membership_id', v_membership));
  RETURN v_membership;
END $$;
REVOKE EXECUTE ON FUNCTION public.hub_approve_join_request(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.hub_approve_join_request(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.hub_decline_join_request(p_request_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r public.hub_join_requests%ROWTYPE;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin access required'; END IF;
  SELECT * INTO r FROM public.hub_join_requests WHERE id = p_request_id FOR UPDATE;
  IF r.id IS NULL THEN RAISE EXCEPTION 'Request not found'; END IF;
  IF r.status <> 'pending' THEN RAISE EXCEPTION 'This request has already been reviewed'; END IF;
  UPDATE public.hub_join_requests SET status='declined', reviewed_by=auth.uid(), reviewed_at=now(), updated_at=now() WHERE id = r.id;
  INSERT INTO public.hub_audit_logs(event_id, actor_user_id, action, entity_type, entity_id)
    VALUES (r.event_id, auth.uid(), 'join_request_declined', 'join_request', r.id);
END $$;
REVOKE EXECUTE ON FUNCTION public.hub_decline_join_request(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.hub_decline_join_request(uuid) TO authenticated, service_role;
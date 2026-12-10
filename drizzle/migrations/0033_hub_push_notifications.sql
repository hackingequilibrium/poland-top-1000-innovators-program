CREATE TABLE public.hub_push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.hub_events(id) ON DELETE CASCADE,
  person_id uuid NOT NULL REFERENCES public.hub_people(id) ON DELETE CASCADE,
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  user_agent text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  last_sent_at timestamptz
);
CREATE INDEX hub_push_subscriptions_person_idx ON public.hub_push_subscriptions (event_id, person_id);
GRANT ALL ON public.hub_push_subscriptions TO service_role;
ALTER TABLE public.hub_push_subscriptions ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.hub_push_subscriptions IS 'Browser push subscriptions of Hub participants. No policies: reached only through hub_push_* functions and the hub-push edge function.';

ALTER TABLE public.hub_announcements ADD COLUMN pushed_at timestamptz;
ALTER TABLE public.hub_meet_requests ADD COLUMN request_pushed_at timestamptz;
ALTER TABLE public.hub_meet_requests ADD COLUMN match_pushed_at timestamptz;

CREATE OR REPLACE FUNCTION public.hub_push_subscribe(p_event_slug text, p_endpoint text, p_p256dh text, p_auth text, p_user_agent text DEFAULT '')
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_event uuid; v_me uuid := public.hub_current_person_id();
BEGIN
  SELECT e.id INTO v_event FROM public.hub_events e WHERE e.slug = p_event_slug;
  IF v_event IS NULL OR v_me IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.hub_memberships m WHERE m.event_id = v_event AND m.person_id = v_me AND m.account_status = 'activated'
  ) THEN RAISE EXCEPTION 'Active Hub membership required'; END IF;
  -- Only the browsers' own push services, so the sender can never be pointed at another address.
  IF p_endpoint IS NULL OR char_length(p_endpoint) > 2000 OR p_endpoint !~ '^https://([a-z0-9-]+\.)*(googleapis\.com|push\.apple\.com|mozilla\.com|mozaws\.net|notify\.windows\.com)/' THEN
    RAISE EXCEPTION 'This browser''s notification service is not supported.';
  END IF;
  IF p_p256dh IS NULL OR p_p256dh !~ '^[A-Za-z0-9_-]{80,100}$' OR p_auth IS NULL OR p_auth !~ '^[A-Za-z0-9_-]{16,40}$' THEN
    RAISE EXCEPTION 'Invalid notification keys.';
  END IF;
  INSERT INTO public.hub_push_subscriptions (event_id, person_id, endpoint, p256dh, auth, user_agent)
  VALUES (v_event, v_me, p_endpoint, p_p256dh, p_auth, left(coalesce(p_user_agent, ''), 300))
  ON CONFLICT (endpoint) DO UPDATE SET event_id = excluded.event_id, person_id = excluded.person_id, p256dh = excluded.p256dh,
    auth = excluded.auth, user_agent = excluded.user_agent, updated_at = now();
END $$;

CREATE OR REPLACE FUNCTION public.hub_push_unsubscribe(p_endpoint text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path TO 'public' AS $$
  DELETE FROM public.hub_push_subscriptions WHERE endpoint = p_endpoint AND person_id = public.hub_current_person_id();
$$;

-- Devices of the people an update is addressed to; the same audience rule as hub_can_view_announcement.
CREATE OR REPLACE FUNCTION public.hub_push_targets(p_announcement_id uuid)
RETURNS TABLE (id uuid, endpoint text, p256dh text, auth text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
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
      OR (a.target_type = 'group' AND EXISTS (SELECT 1 FROM public.hub_assignments x WHERE x.person_id = m.person_id AND x.group_id::text = a.target_value)));
$$;

CREATE OR REPLACE FUNCTION public.hub_admin_push_count(p_event_slug text)
RETURNS integer LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Organizers only'; END IF;
  RETURN (SELECT count(DISTINCT s.person_id)::integer FROM public.hub_push_subscriptions s JOIN public.hub_events e ON e.id = s.event_id WHERE e.slug = p_event_slug);
END $$;

REVOKE ALL ON FUNCTION public.hub_push_subscribe(text, text, text, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.hub_push_unsubscribe(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.hub_push_targets(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.hub_admin_push_count(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.hub_push_subscribe(text, text, text, text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.hub_push_unsubscribe(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.hub_push_targets(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.hub_admin_push_count(text) TO authenticated, service_role;
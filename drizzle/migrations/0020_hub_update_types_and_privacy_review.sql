ALTER TABLE public.hub_announcements
  ADD COLUMN category text NOT NULL DEFAULT 'general'
  CONSTRAINT hub_announcements_category_check CHECK (category IN ('general', 'room_change', 'transport'));

ALTER TABLE public.hub_memberships ADD COLUMN privacy_reviewed_at timestamptz;

CREATE OR REPLACE FUNCTION public.hub_confirm_privacy(p_event_slug text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_person uuid := public.hub_current_person_id();
BEGIN
  IF v_person IS NULL THEN RAISE EXCEPTION 'Active Hub membership required'; END IF;
  UPDATE public.hub_memberships m SET privacy_reviewed_at = now()
    FROM public.hub_events e
    WHERE e.id = m.event_id AND e.slug = p_event_slug AND m.person_id = v_person AND m.account_status = 'activated';
END;
$$;

REVOKE EXECUTE ON FUNCTION public.hub_confirm_privacy(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.hub_confirm_privacy(text) TO authenticated, service_role;
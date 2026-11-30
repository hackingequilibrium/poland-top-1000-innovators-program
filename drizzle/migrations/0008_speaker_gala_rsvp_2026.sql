CREATE TABLE public.speaker_gala_rsvps_2026 (
  speaker_name text PRIMARY KEY CHECK (length(btrim(speaker_name)) BETWEEN 1 AND 200),
  invitation_token uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  attending boolean,
  dietary_requirements text NOT NULL DEFAULT '' CHECK (char_length(dietary_requirements) <= 2000),
  responded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.speaker_gala_rsvps_2026 TO authenticated;
GRANT ALL ON public.speaker_gala_rsvps_2026 TO service_role;
ALTER TABLE public.speaker_gala_rsvps_2026 ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage speaker gala invitations" ON public.speaker_gala_rsvps_2026 FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE FUNCTION public.get_speaker_gala_rsvp_2026(p_token uuid)
RETURNS TABLE(speaker_name text, attending boolean, dietary_requirements text, responded_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
 SELECT r.speaker_name, r.attending, r.dietary_requirements, r.responded_at
 FROM public.speaker_gala_rsvps_2026 AS r WHERE r.invitation_token = p_token;
$$;
REVOKE ALL ON FUNCTION public.get_speaker_gala_rsvp_2026(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_speaker_gala_rsvp_2026(uuid) TO anon, authenticated, service_role;

CREATE FUNCTION public.confirm_speaker_gala_rsvp_2026(p_token uuid, p_attending boolean, p_dietary_requirements text DEFAULT '')
RETURNS TABLE(speaker_name text, attending boolean, dietary_requirements text, responded_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
 IF p_attending IS NULL THEN RAISE EXCEPTION 'Please select whether you will attend.'; END IF;
 IF char_length(coalesce(p_dietary_requirements, '')) > 2000 THEN RAISE EXCEPTION 'Dietary requirements are too long.'; END IF;
 RETURN QUERY UPDATE public.speaker_gala_rsvps_2026 AS r
 SET attending = p_attending, dietary_requirements = btrim(coalesce(p_dietary_requirements, '')), responded_at = now()
 WHERE r.invitation_token = p_token
 RETURNING r.speaker_name, r.attending, r.dietary_requirements, r.responded_at;
 IF NOT FOUND THEN RAISE EXCEPTION 'This invitation link is invalid.'; END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.confirm_speaker_gala_rsvp_2026(uuid, boolean, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.confirm_speaker_gala_rsvp_2026(uuid, boolean, text) TO anon, authenticated, service_role;
CREATE TABLE public.gala_shared_links_2026 (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label text NOT NULL CHECK (char_length(btrim(label)) BETWEEN 1 AND 200),
  token uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gala_shared_links_2026 TO authenticated;
GRANT ALL ON public.gala_shared_links_2026 TO service_role;
ALTER TABLE public.gala_shared_links_2026 ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage gala shared links" ON public.gala_shared_links_2026 FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.gala_shared_rsvps_2026 (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  link_id uuid NOT NULL REFERENCES public.gala_shared_links_2026(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  attending boolean NOT NULL,
  submitted_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX gala_shared_rsvps_2026_email_key ON public.gala_shared_rsvps_2026 (lower(email));
CREATE INDEX gala_shared_rsvps_2026_link_idx ON public.gala_shared_rsvps_2026 (link_id);
GRANT SELECT, DELETE ON public.gala_shared_rsvps_2026 TO authenticated;
GRANT ALL ON public.gala_shared_rsvps_2026 TO service_role;
ALTER TABLE public.gala_shared_rsvps_2026 ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read gala shared rsvps" ON public.gala_shared_rsvps_2026 FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete gala shared rsvps" ON public.gala_shared_rsvps_2026 FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE FUNCTION public.check_gala_shared_link_2026(p_token uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.gala_shared_links_2026 WHERE token = p_token)
$$;

CREATE FUNCTION public.submit_gala_shared_rsvp_2026(p_token uuid, p_full_name text, p_email text, p_attending boolean) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_link uuid; v_name text := btrim(coalesce(p_full_name, '')); v_email text := lower(btrim(coalesce(p_email, '')));
BEGIN
  SELECT id INTO v_link FROM public.gala_shared_links_2026 WHERE token = p_token;
  IF v_link IS NULL THEN RAISE EXCEPTION 'invalid link'; END IF;
  IF char_length(v_name) NOT BETWEEN 1 AND 200 THEN RAISE EXCEPTION 'invalid name'; END IF;
  IF char_length(v_email) > 255 OR v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN RAISE EXCEPTION 'invalid email'; END IF;
  IF p_attending IS NULL THEN RAISE EXCEPTION 'attendance required'; END IF;
  INSERT INTO public.gala_shared_rsvps_2026 (link_id, full_name, email, attending)
  VALUES (v_link, v_name, v_email, p_attending)
  ON CONFLICT (lower(email)) DO UPDATE SET full_name = EXCLUDED.full_name, attending = EXCLUDED.attending,
    link_id = EXCLUDED.link_id, submitted_at = now();
  RETURN p_attending;
END $$;

REVOKE EXECUTE ON FUNCTION public.check_gala_shared_link_2026(uuid) FROM public;
REVOKE EXECUTE ON FUNCTION public.submit_gala_shared_rsvp_2026(uuid, text, text, boolean) FROM public;
GRANT EXECUTE ON FUNCTION public.check_gala_shared_link_2026(uuid) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.submit_gala_shared_rsvp_2026(uuid, text, text, boolean) TO anon, authenticated, service_role;
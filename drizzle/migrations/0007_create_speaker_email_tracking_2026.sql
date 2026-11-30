CREATE TABLE public.speaker_email_tracking_2026 (
  speaker_name text PRIMARY KEY,
  moderator boolean NOT NULL DEFAULT false,
  email_sent boolean NOT NULL DEFAULT false,
  gala_invitation boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.speaker_email_tracking_2026 TO authenticated;
GRANT ALL ON public.speaker_email_tracking_2026 TO service_role;

ALTER TABLE public.speaker_email_tracking_2026 ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view speaker email tracking"
ON public.speaker_email_tracking_2026
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can add speaker email tracking"
ON public.speaker_email_tracking_2026
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update speaker email tracking"
ON public.speaker_email_tracking_2026
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));
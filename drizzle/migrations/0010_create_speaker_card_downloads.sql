CREATE TABLE public.speaker_card_downloads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
  organization text NOT NULL DEFAULT '' CHECK (char_length(organization) <= 200),
  headline text NOT NULL DEFAULT '' CHECK (char_length(headline) <= 200),
  page text NOT NULL CHECK (page IN ('/speaker-card', '/speaker-card-2')),
  from_speaker_list boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX speaker_card_downloads_created_at_idx ON public.speaker_card_downloads (created_at DESC);

GRANT INSERT ON public.speaker_card_downloads TO anon;
GRANT SELECT, INSERT, DELETE ON public.speaker_card_downloads TO authenticated;
GRANT ALL ON public.speaker_card_downloads TO service_role;

ALTER TABLE public.speaker_card_downloads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can log a speaker card download"
ON public.speaker_card_downloads FOR INSERT TO anon, authenticated
WITH CHECK (true);

CREATE POLICY "Admins can view speaker card downloads"
ON public.speaker_card_downloads FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete speaker card downloads"
ON public.speaker_card_downloads FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));
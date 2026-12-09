ALTER TABLE public.hub_meet_requests ADD COLUMN IF NOT EXISTS match_emailed_at timestamptz;
GRANT ALL ON public.hub_meet_requests TO service_role;
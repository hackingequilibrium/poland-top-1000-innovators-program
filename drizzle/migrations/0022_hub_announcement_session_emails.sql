ALTER TABLE public.hub_announcements
  ADD COLUMN IF NOT EXISTS session_key text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS speakers_emailed_at timestamptz;
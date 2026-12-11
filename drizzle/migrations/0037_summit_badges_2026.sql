CREATE TABLE public.summit_badges_2026 (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name text NOT NULL DEFAULT '',
  last_name text NOT NULL DEFAULT '',
  organization text NOT NULL DEFAULT '',
  title text NOT NULL DEFAULT '',
  badge_type text NOT NULL DEFAULT 'Attendee',
  workshop_group text CHECK (workshop_group IN ('G1','G2','G3','G4')),
  email text NOT NULL DEFAULT '',
  sources text[] NOT NULL DEFAULT '{}',
  source_keys text[] NOT NULL DEFAULT '{}',
  excluded boolean NOT NULL DEFAULT false,
  edited_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.summit_badges_2026 TO authenticated;
GRANT ALL ON public.summit_badges_2026 TO service_role;

ALTER TABLE public.summit_badges_2026 ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins read badges" ON public.summit_badges_2026 FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins add badges" ON public.summit_badges_2026 FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins edit badges" ON public.summit_badges_2026 FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins delete badges" ON public.summit_badges_2026 FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));

CREATE TRIGGER summit_badges_2026_updated_at BEFORE UPDATE ON public.summit_badges_2026
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
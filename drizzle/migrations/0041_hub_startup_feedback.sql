CREATE TABLE public.hub_startups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.hub_events(id) ON DELETE CASCADE,
  position integer NOT NULL,
  name text NOT NULL DEFAULT '' CHECK (char_length(name) <= 200),
  presenters text NOT NULL DEFAULT '' CHECK (char_length(presenters) <= 500),
  summary text NOT NULL DEFAULT '' CHECK (char_length(summary) <= 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, position)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hub_startups TO authenticated;
GRANT ALL ON public.hub_startups TO service_role;
ALTER TABLE public.hub_startups ENABLE ROW LEVEL SECURITY;
CREATE POLICY hub_startups_select ON public.hub_startups FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::app_role)) OR (btrim(name) <> '' AND public.hub_is_active_member(event_id)));
CREATE POLICY hub_startups_insert ON public.hub_startups FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::app_role)));
CREATE POLICY hub_startups_update ON public.hub_startups FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::app_role)));
CREATE POLICY hub_startups_delete ON public.hub_startups FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::app_role)));
CREATE TRIGGER hub_startups_updated_at BEFORE UPDATE ON public.hub_startups FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TABLE public.hub_startup_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  startup_id uuid NOT NULL REFERENCES public.hub_startups(id) ON DELETE RESTRICT,
  person_id uuid NOT NULL REFERENCES public.hub_people(id) ON DELETE CASCADE,
  feedback text NOT NULL CHECK (char_length(btrim(feedback)) BETWEEN 1 AND 4000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (startup_id, person_id)
);
CREATE INDEX hub_startup_feedback_person_idx ON public.hub_startup_feedback (person_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hub_startup_feedback TO authenticated;
GRANT ALL ON public.hub_startup_feedback TO service_role;
ALTER TABLE public.hub_startup_feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY hub_startup_feedback_select ON public.hub_startup_feedback FOR SELECT TO authenticated
  USING (person_id = (select public.hub_current_person_id()) OR (select public.has_role((select auth.uid()), 'admin'::app_role)));
-- The startup lookup runs under the participant's own access, so only a named startup of their event can receive feedback.
CREATE POLICY hub_startup_feedback_insert ON public.hub_startup_feedback FOR INSERT TO authenticated
  WITH CHECK (person_id = (select public.hub_current_person_id()) AND EXISTS (SELECT 1 FROM public.hub_startups s WHERE s.id = startup_id AND btrim(s.name) <> '' AND public.hub_is_active_member(s.event_id)));
CREATE POLICY hub_startup_feedback_update ON public.hub_startup_feedback FOR UPDATE TO authenticated
  USING (person_id = (select public.hub_current_person_id()))
  WITH CHECK (person_id = (select public.hub_current_person_id()) AND EXISTS (SELECT 1 FROM public.hub_startups s WHERE s.id = startup_id AND btrim(s.name) <> '' AND public.hub_is_active_member(s.event_id)));
CREATE POLICY hub_startup_feedback_delete ON public.hub_startup_feedback FOR DELETE TO authenticated
  USING (person_id = (select public.hub_current_person_id()));
CREATE TRIGGER hub_startup_feedback_updated_at BEFORE UPDATE ON public.hub_startup_feedback FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

INSERT INTO public.hub_startups (event_id, position)
SELECT e.id, n FROM public.hub_events e CROSS JOIN generate_series(1, 40) AS n;
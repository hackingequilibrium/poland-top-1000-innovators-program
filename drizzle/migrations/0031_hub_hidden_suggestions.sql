CREATE TABLE public.hub_hidden_suggestions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.hub_events(id) ON DELETE CASCADE,
  owner_person_id uuid NOT NULL REFERENCES public.hub_people(id) ON DELETE CASCADE,
  hidden_person_id uuid NOT NULL REFERENCES public.hub_people(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, owner_person_id, hidden_person_id)
);
CREATE INDEX hub_hidden_suggestions_owner_idx ON public.hub_hidden_suggestions (owner_person_id, event_id);
CREATE INDEX hub_hidden_suggestions_hidden_idx ON public.hub_hidden_suggestions (hidden_person_id);
GRANT SELECT, INSERT, DELETE ON public.hub_hidden_suggestions TO authenticated;
GRANT ALL ON public.hub_hidden_suggestions TO service_role;
ALTER TABLE public.hub_hidden_suggestions ENABLE ROW LEVEL SECURITY;
CREATE POLICY hub_hidden_suggestions_select ON public.hub_hidden_suggestions FOR SELECT TO authenticated
  USING (owner_person_id = (select public.hub_current_person_id()) AND public.hub_is_active_member(event_id));
CREATE POLICY hub_hidden_suggestions_insert ON public.hub_hidden_suggestions FOR INSERT TO authenticated
  WITH CHECK (owner_person_id = (select public.hub_current_person_id()) AND public.hub_is_active_member(event_id));
CREATE POLICY hub_hidden_suggestions_delete ON public.hub_hidden_suggestions FOR DELETE TO authenticated
  USING (owner_person_id = (select public.hub_current_person_id()) AND public.hub_is_active_member(event_id));
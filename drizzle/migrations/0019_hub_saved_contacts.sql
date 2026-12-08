CREATE TABLE public.hub_saved_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.hub_events(id) ON DELETE CASCADE,
  owner_person_id uuid NOT NULL REFERENCES public.hub_people(id) ON DELETE CASCADE,
  contact_person_id uuid NOT NULL REFERENCES public.hub_people(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, owner_person_id, contact_person_id),
  CHECK (owner_person_id <> contact_person_id)
);
GRANT SELECT, INSERT, DELETE ON public.hub_saved_contacts TO authenticated;
GRANT ALL ON public.hub_saved_contacts TO service_role;
ALTER TABLE public.hub_saved_contacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY hub_saved_contacts_select ON public.hub_saved_contacts FOR SELECT TO authenticated
  USING (owner_person_id = public.hub_current_person_id() AND public.hub_is_active_member(event_id));
CREATE POLICY hub_saved_contacts_insert ON public.hub_saved_contacts FOR INSERT TO authenticated
  WITH CHECK (owner_person_id = public.hub_current_person_id() AND public.hub_is_active_member(event_id));
CREATE POLICY hub_saved_contacts_delete ON public.hub_saved_contacts FOR DELETE TO authenticated
  USING (owner_person_id = public.hub_current_person_id() AND public.hub_is_active_member(event_id));
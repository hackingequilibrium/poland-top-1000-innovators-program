ALTER TABLE public.hub_memberships ADD COLUMN workshop_group text;
ALTER TABLE public.hub_memberships ADD CONSTRAINT hub_memberships_workshop_group_check CHECK (workshop_group IS NULL OR workshop_group IN ('G1','G2','G3','G4'));
CREATE INDEX hub_memberships_workshop_group_idx ON public.hub_memberships (event_id, workshop_group);
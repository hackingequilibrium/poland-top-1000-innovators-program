CREATE TABLE public.hub_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  timezone text NOT NULL DEFAULT 'America/Los_Angeles',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.hub_events TO authenticated;
GRANT ALL ON public.hub_events TO service_role;
ALTER TABLE public.hub_events ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.hub_people (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE REFERENCES public.profiles(id) ON DELETE SET NULL,
  speaker_id text UNIQUE,
  email text,
  first_name text NOT NULL DEFAULT '',
  last_name text NOT NULL DEFAULT '',
  title text NOT NULL DEFAULT '',
  affiliation text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  photo_url text NOT NULL DEFAULT '',
  bio text NOT NULL DEFAULT '',
  linkedin_url text NOT NULL DEFAULT '',
  website text NOT NULL DEFAULT '',
  city_country text NOT NULL DEFAULT '',
  expertise_tags text[] NOT NULL DEFAULT '{}',
  verticals text[] NOT NULL DEFAULT '{}',
  objectives text[] NOT NULL DEFAULT '{}',
  public_speaker boolean NOT NULL DEFAULT false,
  profile_edited_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX hub_people_email_unique ON public.hub_people (lower(email)) WHERE email IS NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hub_people TO authenticated;
GRANT ALL ON public.hub_people TO service_role;
ALTER TABLE public.hub_people ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.hub_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.hub_events(id) ON DELETE CASCADE,
  person_id uuid NOT NULL REFERENCES public.hub_people(id) ON DELETE CASCADE,
  roles text[] NOT NULL DEFAULT ARRAY['attendee'],
  access_days smallint[] NOT NULL DEFAULT ARRAY[1,2,3,4]::smallint[],
  account_status text NOT NULL DEFAULT 'pending' CHECK (account_status IN ('pending','activated','deactivated')),
  invitation_status text NOT NULL DEFAULT 'not_invited' CHECK (invitation_status IN ('not_invited','sent','failed')),
  invited_at timestamptz,
  activated_at timestamptz,
  terms_accepted_at timestamptz,
  directory_visible boolean NOT NULL DEFAULT false,
  directory_opt_out boolean NOT NULL DEFAULT false,
  share_email boolean NOT NULL DEFAULT false,
  share_phone boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(event_id, person_id),
  CHECK (roles <@ ARRAY['attendee','speaker','organizer','investor','mentor','community guest','partner']::text[]),
  CHECK (access_days <@ ARRAY[1,2,3,4]::smallint[])
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hub_memberships TO authenticated;
GRANT ALL ON public.hub_memberships TO service_role;
ALTER TABLE public.hub_memberships ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.hub_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  membership_id uuid NOT NULL REFERENCES public.hub_memberships(id) ON DELETE CASCADE,
  email text NOT NULL,
  status text NOT NULL CHECK (status IN ('sent','failed')),
  error_message text,
  invited_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.hub_invitations TO authenticated;
GRANT ALL ON public.hub_invitations TO service_role;
ALTER TABLE public.hub_invitations ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.hub_workshop_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.hub_events(id) ON DELETE CASCADE,
  day_number smallint NOT NULL CHECK (day_number BETWEEN 1 AND 4),
  block_key text NOT NULL,
  title text NOT NULL,
  time_label text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(event_id, block_key)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hub_workshop_blocks TO authenticated;
GRANT ALL ON public.hub_workshop_blocks TO service_role;
ALTER TABLE public.hub_workshop_blocks ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.hub_workshop_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  block_id uuid NOT NULL REFERENCES public.hub_workshop_blocks(id) ON DELETE CASCADE,
  group_key text NOT NULL,
  title text NOT NULL,
  room text NOT NULL DEFAULT '',
  facilitator text NOT NULL DEFAULT '',
  capacity integer CHECK (capacity IS NULL OR capacity > 0),
  resources_url text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(block_id, group_key)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hub_workshop_groups TO authenticated;
GRANT ALL ON public.hub_workshop_groups TO service_role;
ALTER TABLE public.hub_workshop_groups ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.hub_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.hub_events(id) ON DELETE CASCADE,
  block_id uuid NOT NULL REFERENCES public.hub_workshop_blocks(id) ON DELETE CASCADE,
  group_id uuid NOT NULL REFERENCES public.hub_workshop_groups(id) ON DELETE CASCADE,
  person_id uuid NOT NULL REFERENCES public.hub_people(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(block_id, person_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hub_assignments TO authenticated;
GRANT ALL ON public.hub_assignments TO service_role;
ALTER TABLE public.hub_assignments ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.hub_announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.hub_events(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  link_url text NOT NULL DEFAULT '',
  link_label text NOT NULL DEFAULT '',
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal','important')),
  target_type text NOT NULL DEFAULT 'everyone' CHECK (target_type IN ('everyone','role','day','person','group')),
  target_value text NOT NULL DEFAULT '',
  publish_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  archived_at timestamptz,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hub_announcements TO authenticated;
GRANT ALL ON public.hub_announcements TO service_role;
ALTER TABLE public.hub_announcements ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.hub_announcement_reads (
  announcement_id uuid NOT NULL REFERENCES public.hub_announcements(id) ON DELETE CASCADE,
  person_id uuid NOT NULL REFERENCES public.hub_people(id) ON DELETE CASCADE,
  read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(announcement_id, person_id)
);
GRANT SELECT, INSERT ON public.hub_announcement_reads TO authenticated;
GRANT ALL ON public.hub_announcement_reads TO service_role;
ALTER TABLE public.hub_announcement_reads ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.hub_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid REFERENCES public.hub_events(id) ON DELETE CASCADE,
  actor_user_id uuid,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  details jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.hub_audit_logs TO authenticated;
GRANT ALL ON public.hub_audit_logs TO service_role;
ALTER TABLE public.hub_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.hub_validate_person()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.email := NULLIF(lower(btrim(NEW.email)), '');
  NEW.first_name := btrim(NEW.first_name); NEW.last_name := btrim(NEW.last_name);
  IF NEW.email IS NOT NULL AND (char_length(NEW.email) > 255 OR NEW.email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') THEN RAISE EXCEPTION 'Invalid email address'; END IF;
  IF char_length(NEW.first_name) > 100 OR char_length(NEW.last_name) > 100 THEN RAISE EXCEPTION 'Name is too long'; END IF;
  IF char_length(NEW.title) > 300 OR char_length(NEW.affiliation) > 300 OR char_length(NEW.bio) > 10000 THEN RAISE EXCEPTION 'Profile text is too long'; END IF;
  IF char_length(NEW.phone) > 50 OR char_length(NEW.city_country) > 200 THEN RAISE EXCEPTION 'Contact detail is too long'; END IF;
  IF NEW.photo_url <> '' AND NEW.photo_url !~ '^https?://' THEN RAISE EXCEPTION 'Photo URL must use HTTP or HTTPS'; END IF;
  IF NEW.linkedin_url <> '' AND NEW.linkedin_url !~ '^https?://' THEN RAISE EXCEPTION 'LinkedIn URL must use HTTP or HTTPS'; END IF;
  IF NEW.website <> '' AND NEW.website !~ '^https?://' THEN RAISE EXCEPTION 'Website URL must use HTTP or HTTPS'; END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
CREATE TRIGGER hub_validate_person_trigger BEFORE INSERT OR UPDATE ON public.hub_people FOR EACH ROW EXECUTE FUNCTION public.hub_validate_person();

CREATE OR REPLACE FUNCTION public.hub_current_person_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.hub_people WHERE user_id = auth.uid() LIMIT 1
$$;
REVOKE EXECUTE ON FUNCTION public.hub_current_person_id() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.hub_current_person_id() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.hub_is_active_member(p_event_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(auth.uid(), 'admin') OR EXISTS (
    SELECT 1 FROM public.hub_memberships m JOIN public.hub_people p ON p.id = m.person_id
    WHERE m.event_id = p_event_id AND p.user_id = auth.uid() AND m.account_status = 'activated'
  )
$$;
REVOKE EXECUTE ON FUNCTION public.hub_is_active_member(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.hub_is_active_member(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.hub_can_access_day(p_event_id uuid, p_day smallint)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(auth.uid(), 'admin') OR EXISTS (
    SELECT 1 FROM public.hub_memberships m JOIN public.hub_people p ON p.id = m.person_id
    WHERE m.event_id = p_event_id AND p.user_id = auth.uid() AND m.account_status = 'activated' AND p_day = ANY(m.access_days)
  )
$$;
REVOKE EXECUTE ON FUNCTION public.hub_can_access_day(uuid, smallint) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.hub_can_access_day(uuid, smallint) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.hub_activate_current_user(p_event_slug text DEFAULT 'summit-ii-2026')
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := auth.uid(); v_email text; v_event uuid; v_person uuid; v_status text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  SELECT lower(email) INTO v_email FROM auth.users WHERE id = v_uid;
  SELECT id INTO v_event FROM public.hub_events WHERE slug = p_event_slug;
  SELECT p.id, m.account_status INTO v_person, v_status
    FROM public.hub_people p JOIN public.hub_memberships m ON m.person_id = p.id
    WHERE m.event_id = v_event AND lower(p.email) = v_email LIMIT 1;
  IF v_person IS NULL THEN RAISE EXCEPTION 'This email does not have Hub access. Contact the summit team.'; END IF;
  IF v_status = 'deactivated' THEN RAISE EXCEPTION 'This Hub account has been deactivated. Contact the summit team.'; END IF;
  UPDATE public.hub_people SET user_id = v_uid WHERE id = v_person;
  UPDATE public.hub_memberships SET account_status = 'activated', activated_at = coalesce(activated_at, now()), updated_at = now()
    WHERE event_id = v_event AND person_id = v_person;
  INSERT INTO public.hub_audit_logs(event_id, actor_user_id, action, entity_type, entity_id)
    VALUES(v_event, v_uid, 'activated', 'person', v_person);
  RETURN v_person;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.hub_activate_current_user(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.hub_activate_current_user(text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.hub_complete_onboarding(
  p_event_slug text, p_first_name text, p_last_name text, p_directory_visible boolean, p_share_email boolean, p_share_phone boolean
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_event uuid; v_person uuid := public.hub_current_person_id();
BEGIN
  IF v_person IS NULL OR NOT EXISTS (SELECT 1 FROM public.hub_events e JOIN public.hub_memberships m ON m.event_id = e.id WHERE e.slug = p_event_slug AND m.person_id = v_person AND m.account_status = 'activated') THEN RAISE EXCEPTION 'Active Hub membership required'; END IF;
  IF char_length(btrim(p_first_name)) NOT BETWEEN 1 AND 100 OR char_length(btrim(p_last_name)) NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'First and last name are required'; END IF;
  SELECT id INTO v_event FROM public.hub_events WHERE slug = p_event_slug;
  UPDATE public.hub_people SET first_name = btrim(p_first_name), last_name = btrim(p_last_name), profile_edited_at = now() WHERE id = v_person;
  UPDATE public.hub_memberships SET terms_accepted_at = coalesce(terms_accepted_at, now()), directory_visible = p_directory_visible,
    directory_opt_out = NOT p_directory_visible, share_email = p_share_email, share_phone = p_share_phone, updated_at = now()
    WHERE event_id = v_event AND person_id = v_person;
  INSERT INTO public.hub_audit_logs(event_id, actor_user_id, action, entity_type, entity_id, details)
    VALUES(v_event, auth.uid(), 'consent_updated', 'membership', v_person, jsonb_build_object('directory_visible',p_directory_visible,'share_email',p_share_email,'share_phone',p_share_phone));
  RETURN v_person;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.hub_complete_onboarding(text,text,text,boolean,boolean,boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.hub_complete_onboarding(text,text,text,boolean,boolean,boolean) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.hub_update_my_profile(
  p_event_slug text, p_first_name text, p_last_name text, p_title text, p_affiliation text, p_phone text,
  p_photo_url text, p_bio text, p_linkedin_url text, p_website text, p_city_country text,
  p_expertise_tags text[], p_verticals text[], p_objectives text[], p_directory_visible boolean, p_share_email boolean, p_share_phone boolean
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_event uuid; v_person uuid := public.hub_current_person_id();
BEGIN
  SELECT e.id INTO v_event FROM public.hub_events e JOIN public.hub_memberships m ON m.event_id = e.id
    WHERE e.slug = p_event_slug AND m.person_id = v_person AND m.account_status = 'activated';
  IF v_event IS NULL THEN RAISE EXCEPTION 'Active Hub membership required'; END IF;
  IF char_length(btrim(p_first_name)) NOT BETWEEN 1 AND 100 OR char_length(btrim(p_last_name)) NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'First and last name are required'; END IF;
  UPDATE public.hub_people SET first_name=p_first_name,last_name=p_last_name,title=p_title,affiliation=p_affiliation,phone=p_phone,
    photo_url=p_photo_url,bio=p_bio,linkedin_url=p_linkedin_url,website=p_website,city_country=p_city_country,
    expertise_tags=p_expertise_tags,verticals=p_verticals,objectives=p_objectives,profile_edited_at=now() WHERE id=v_person;
  UPDATE public.hub_memberships SET directory_visible=p_directory_visible,directory_opt_out=NOT p_directory_visible,
    share_email=p_share_email,share_phone=p_share_phone,updated_at=now() WHERE event_id=v_event AND person_id=v_person;
  INSERT INTO public.hub_audit_logs(event_id,actor_user_id,action,entity_type,entity_id,details)
    VALUES(v_event,auth.uid(),'profile_updated','person',v_person,jsonb_build_object('directory_visible',p_directory_visible,'share_email',p_share_email,'share_phone',p_share_phone));
  RETURN v_person;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.hub_update_my_profile(text,text,text,text,text,text,text,text,text,text,text,text[],text[],text[],boolean,boolean,boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.hub_update_my_profile(text,text,text,text,text,text,text,text,text,text,text,text[],text[],text[],boolean,boolean,boolean) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.hub_directory(
  p_event_slug text, p_search text DEFAULT '', p_role text DEFAULT '', p_day smallint DEFAULT NULL, p_limit integer DEFAULT 40, p_offset integer DEFAULT 0
) RETURNS TABLE(
  id uuid, first_name text, last_name text, title text, affiliation text, photo_url text, bio text,
  linkedin_url text, website text, city_country text, expertise_tags text[], verticals text[], objectives text[],
  roles text[], access_days smallint[], email text, phone text, public_speaker boolean
) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_event uuid;
BEGIN
  SELECT id INTO v_event FROM public.hub_events WHERE slug=p_event_slug;
  IF v_event IS NULL OR NOT public.hub_is_active_member(v_event) THEN RAISE EXCEPTION 'Active Hub membership required'; END IF;
  IF char_length(p_search) > 100 OR coalesce(p_limit,40) < 1 OR coalesce(p_offset,0) < 0 THEN RAISE EXCEPTION 'Invalid directory query'; END IF;
  RETURN QUERY
    SELECT p.id,p.first_name,p.last_name,p.title,p.affiliation,p.photo_url,p.bio,p.linkedin_url,p.website,p.city_country,
      p.expertise_tags,p.verticals,p.objectives,m.roles,m.access_days,
      CASE WHEN m.account_status='activated' AND m.share_email THEN p.email ELSE NULL END,
      CASE WHEN m.account_status='activated' AND m.share_phone THEN p.phone ELSE NULL END,
      p.public_speaker
    FROM public.hub_people p JOIN public.hub_memberships m ON m.person_id=p.id
    WHERE m.event_id=v_event AND m.account_status<>'deactivated' AND NOT m.directory_opt_out
      AND (p.public_speaker OR (m.account_status='activated' AND m.terms_accepted_at IS NOT NULL AND m.directory_visible))
      AND (p_role='' OR p_role=ANY(m.roles)) AND (p_day IS NULL OR p_day=ANY(m.access_days))
      AND (p_search='' OR (p.first_name||' '||p.last_name||' '||p.affiliation||' '||p.title||' '||p.bio||' '||array_to_string(p.expertise_tags,' ')) ILIKE '%'||p_search||'%')
    ORDER BY lower(p.last_name),lower(p.first_name) LIMIT least(p_limit,100) OFFSET p_offset;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.hub_directory(text,text,text,smallint,integer,integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.hub_directory(text,text,text,smallint,integer,integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.hub_can_view_announcement(p_announcement_id uuid)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE a public.hub_announcements%ROWTYPE; v_person uuid := public.hub_current_person_id(); v_membership public.hub_memberships%ROWTYPE;
BEGIN
  SELECT * INTO a FROM public.hub_announcements WHERE id=p_announcement_id;
  IF a.id IS NULL OR a.archived_at IS NOT NULL OR a.publish_at>now() OR (a.expires_at IS NOT NULL AND a.expires_at<=now()) THEN RETURN false; END IF;
  IF public.has_role(auth.uid(),'admin') THEN RETURN true; END IF;
  SELECT * INTO v_membership FROM public.hub_memberships WHERE event_id=a.event_id AND person_id=v_person AND account_status='activated';
  IF v_membership.id IS NULL THEN RETURN false; END IF;
  RETURN a.target_type='everyone'
    OR (a.target_type='role' AND a.target_value=ANY(v_membership.roles))
    OR (a.target_type='day' AND a.target_value ~ '^[1-4]$' AND a.target_value::smallint=ANY(v_membership.access_days))
    OR (a.target_type='person' AND a.target_value=v_person::text)
    OR (a.target_type='group' AND EXISTS (SELECT 1 FROM public.hub_assignments x WHERE x.person_id=v_person AND x.group_id::text=a.target_value));
END;
$$;
REVOKE EXECUTE ON FUNCTION public.hub_can_view_announcement(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.hub_can_view_announcement(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.hub_mark_announcement_read(p_announcement_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_person uuid := public.hub_current_person_id();
BEGIN
  IF v_person IS NULL OR NOT public.hub_can_view_announcement(p_announcement_id) THEN RAISE EXCEPTION 'Announcement unavailable'; END IF;
  INSERT INTO public.hub_announcement_reads(announcement_id,person_id) VALUES(p_announcement_id,v_person) ON CONFLICT DO NOTHING;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.hub_mark_announcement_read(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.hub_mark_announcement_read(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.hub_assign_participant(
  p_block_id uuid,p_group_id uuid,p_person_id uuid,p_override_capacity boolean DEFAULT false
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE g public.hub_workshop_groups%ROWTYPE; b public.hub_workshop_blocks%ROWTYPE; v_count integer; v_id uuid;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin access required'; END IF;
  SELECT * INTO g FROM public.hub_workshop_groups WHERE id=p_group_id;
  SELECT * INTO b FROM public.hub_workshop_blocks WHERE id=p_block_id;
  IF g.id IS NULL OR b.id IS NULL OR g.block_id<>b.id THEN RAISE EXCEPTION 'Workshop group does not belong to this block'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.hub_memberships m WHERE m.event_id=b.event_id AND m.person_id=p_person_id AND m.account_status<>'deactivated' AND b.day_number=ANY(m.access_days)) THEN RAISE EXCEPTION 'Participant is not eligible for this summit day'; END IF;
  SELECT count(*) INTO v_count FROM public.hub_assignments WHERE group_id=p_group_id;
  IF g.capacity IS NOT NULL AND v_count>=g.capacity AND NOT p_override_capacity AND NOT EXISTS(SELECT 1 FROM public.hub_assignments WHERE block_id=p_block_id AND person_id=p_person_id AND group_id=p_group_id) THEN RAISE EXCEPTION 'This workshop group is at capacity'; END IF;
  INSERT INTO public.hub_assignments(event_id,block_id,group_id,person_id) VALUES(b.event_id,p_block_id,p_group_id,p_person_id)
    ON CONFLICT(block_id,person_id) DO UPDATE SET group_id=EXCLUDED.group_id,updated_at=now() RETURNING id INTO v_id;
  INSERT INTO public.hub_audit_logs(event_id,actor_user_id,action,entity_type,entity_id,details)
    VALUES(b.event_id,auth.uid(),'assignment_saved','assignment',v_id,jsonb_build_object('person_id',p_person_id,'block_id',p_block_id,'group_id',p_group_id));
  RETURN v_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.hub_assign_participant(uuid,uuid,uuid,boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.hub_assign_participant(uuid,uuid,uuid,boolean) TO authenticated, service_role;

CREATE POLICY hub_events_access ON public.hub_events FOR SELECT TO authenticated USING(public.hub_is_active_member(id));
CREATE POLICY hub_people_admin ON public.hub_people FOR ALL TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));
CREATE POLICY hub_people_own ON public.hub_people FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE POLICY hub_memberships_admin ON public.hub_memberships FOR ALL TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));
CREATE POLICY hub_memberships_own ON public.hub_memberships FOR SELECT TO authenticated USING(person_id=public.hub_current_person_id());
CREATE POLICY hub_invitations_admin ON public.hub_invitations FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'admin'));
CREATE POLICY hub_blocks_admin ON public.hub_workshop_blocks FOR ALL TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));
CREATE POLICY hub_blocks_member ON public.hub_workshop_blocks FOR SELECT TO authenticated USING(public.hub_can_access_day(event_id,day_number));
CREATE POLICY hub_groups_admin ON public.hub_workshop_groups FOR ALL TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));
CREATE POLICY hub_groups_member ON public.hub_workshop_groups FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.hub_workshop_blocks b WHERE b.id=block_id AND public.hub_can_access_day(b.event_id,b.day_number)));
CREATE POLICY hub_assignments_admin ON public.hub_assignments FOR ALL TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));
CREATE POLICY hub_assignments_own ON public.hub_assignments FOR SELECT TO authenticated USING(person_id=public.hub_current_person_id() AND public.hub_is_active_member(event_id));
CREATE POLICY hub_announcements_admin ON public.hub_announcements FOR ALL TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));
CREATE POLICY hub_announcements_member ON public.hub_announcements FOR SELECT TO authenticated USING(public.hub_can_view_announcement(id));
CREATE POLICY hub_reads_admin ON public.hub_announcement_reads FOR ALL TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));
CREATE POLICY hub_reads_own_select ON public.hub_announcement_reads FOR SELECT TO authenticated USING(person_id=public.hub_current_person_id());
CREATE POLICY hub_reads_own_insert ON public.hub_announcement_reads FOR INSERT TO authenticated WITH CHECK(person_id=public.hub_current_person_id() AND public.hub_can_view_announcement(announcement_id));
CREATE POLICY hub_audit_admin ON public.hub_audit_logs FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'admin'));

INSERT INTO public.hub_events(id,slug,name,start_date,end_date)
VALUES('10000000-0000-4000-8000-000000002026','summit-ii-2026','TOP 1000 Innovators Summit II','2026-12-14','2026-12-17') ON CONFLICT(slug) DO NOTHING;

INSERT INTO public.hub_workshop_blocks(event_id,day_number,block_key,title,time_label)
SELECT '10000000-0000-4000-8000-000000002026',v.day,v.key,v.title,v.time FROM (VALUES
 (1,'D1-WORKSHOP-1A','Parallel Workshops – 1A','1:00–2:15 PM'),
 (1,'D1-WORKSHOP-1B','Parallel Workshops – 1B','2:30–3:45 PM'),
 (2,'D2-WORKSHOP-2A','Parallel Workshops – 2A','1:55–3:10 PM'),
 (2,'D2-WORKSHOP-2B','Parallel Workshops – 2B','3:20–4:35 PM'),
 (2,'D2-AI-WORKSHOP','Workshop: AI for Research Admin','4:50–5:50 PM'),
 (3,'D3-WORKSHOP-3A','Parallel Workshops – 3A','1:25–2:30 PM'),
 (3,'D3-WORKSHOP-3B','Parallel Workshops – 3B','2:45–4:00 PM')
) AS v(day,key,title,time) ON CONFLICT(event_id,block_key) DO UPDATE SET title=EXCLUDED.title,time_label=EXCLUDED.time_label,day_number=EXCLUDED.day_number;

INSERT INTO public.hub_workshop_groups(block_id,group_key,title)
SELECT b.id,v.group_key,v.title FROM public.hub_workshop_blocks b JOIN (VALUES
 ('D1-WORKSHOP-1A','A','Innovation and Technology Readiness'),('D1-WORKSHOP-1A','B','Commercialization: From Technology to Market Opportunity'),('D1-WORKSHOP-1A','C','Sales for Scientists and Engineers'),
 ('D1-WORKSHOP-1B','A','Innovation and Technology Readiness'),('D1-WORKSHOP-1B','B','Commercialization: From Technology to Market Opportunity'),
 ('D2-WORKSHOP-2A','A','Intellectual Property: Applying IP Essentials to Your Invention'),('D2-WORKSHOP-2A','B','Commercialization: From Technology to Market Opportunity'),('D2-WORKSHOP-2A','C','Sales for Scientists and Engineers'),
 ('D2-WORKSHOP-2B','A','Intellectual Property: Applying IP Essentials to Your Invention'),('D2-WORKSHOP-2B','B','Commercialization: From Technology to Market Opportunity'),('D2-WORKSHOP-2B','C','Sales for Scientists and Engineers'),
 ('D2-AI-WORKSHOP','1','Group 1'),('D2-AI-WORKSHOP','2','Group 2'),('D2-AI-WORKSHOP','3','Group 3'),
 ('D3-WORKSHOP-3A','1','Pitch Rehearsal — Group 1'),('D3-WORKSHOP-3A','2','Pitch Rehearsal — Group 2'),('D3-WORKSHOP-3A','3','Pitch Rehearsal — Group 3'),
 ('D3-WORKSHOP-3B','1','Investor Q&A — Group 1'),('D3-WORKSHOP-3B','2','Investor Q&A — Group 2'),('D3-WORKSHOP-3B','3','Investor Q&A — Group 3')
) AS v(block_key,group_key,title) ON v.block_key=b.block_key ON CONFLICT(block_id,group_key) DO NOTHING;

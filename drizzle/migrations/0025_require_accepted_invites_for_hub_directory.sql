CREATE OR REPLACE FUNCTION public.hub_directory(p_event_slug text, p_search text DEFAULT ''::text, p_role text DEFAULT ''::text, p_day smallint DEFAULT NULL::smallint, p_limit integer DEFAULT 40, p_offset integer DEFAULT 0)
 RETURNS TABLE(id uuid, first_name text, last_name text, title text, affiliation text, photo_url text, bio text, linkedin_url text, website text, city_country text, expertise_tags text[], verticals text[], objectives text[], roles text[], access_days smallint[], email text, phone text, public_speaker boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_event uuid;
BEGIN
  SELECT e.id INTO v_event FROM public.hub_events e WHERE e.slug=p_event_slug;
  IF v_event IS NULL OR NOT public.hub_is_active_member(v_event) THEN RAISE EXCEPTION 'Active Hub membership required'; END IF;
  IF char_length(p_search) > 100 OR coalesce(p_limit,40) < 1 OR coalesce(p_offset,0) < 0 THEN RAISE EXCEPTION 'Invalid directory query'; END IF;
  RETURN QUERY
    SELECT p.id,p.first_name,p.last_name,p.title,p.affiliation,p.photo_url,p.bio,p.linkedin_url,p.website,p.city_country,
      p.expertise_tags,p.verticals,p.objectives,m.roles,m.access_days,
      CASE WHEN m.share_email THEN p.email ELSE NULL END,
      CASE WHEN m.share_phone THEN p.phone ELSE NULL END,
      p.public_speaker
    FROM public.hub_people p JOIN public.hub_memberships m ON m.person_id=p.id
    WHERE m.event_id=v_event
      AND m.account_status='activated'
      AND m.terms_accepted_at IS NOT NULL
      AND NOT m.directory_opt_out
      AND (p.public_speaker OR m.directory_visible)
      AND (p_role='' OR p_role=ANY(m.roles)) AND (p_day IS NULL OR p_day=ANY(m.access_days))
      AND (p_search='' OR (p.first_name||' '||p.last_name||' '||p.affiliation||' '||p.title||' '||p.bio||' '||array_to_string(p.expertise_tags,' ')) ILIKE '%'||p_search||'%')
    ORDER BY lower(p.last_name),lower(p.first_name) LIMIT least(p_limit,100) OFFSET p_offset;
END;
$function$;

CREATE OR REPLACE FUNCTION public.hub_can_read_photo(p_name text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
 SELECT public.has_role(auth.uid(), 'admin') OR EXISTS (
 SELECT 1 FROM public.hub_people p JOIN public.hub_memberships m ON m.person_id = p.id
 WHERE p.user_id::text = split_part(p_name, '/', 1)
 AND m.account_status = 'activated'
 AND (p.user_id = auth.uid() OR (
 public.hub_is_active_member(m.event_id)
 AND m.terms_accepted_at IS NOT NULL
 AND NOT m.directory_opt_out
 AND (p.public_speaker OR m.directory_visible)
 AND right(p.photo_url, length('/object/authenticated/hub-photos/' || p_name)) = '/object/authenticated/hub-photos/' || p_name
 )))
$function$;
CREATE OR REPLACE FUNCTION public.hub_can_read_photo(p_name text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT public.has_role(auth.uid(), 'admin') OR EXISTS (
 SELECT 1 FROM public.hub_people p JOIN public.hub_memberships m ON m.person_id = p.id
 WHERE p.user_id::text = split_part(p_name, '/', 1)
 AND m.account_status = 'activated'
 AND (p.user_id = auth.uid() OR (
 public.hub_is_active_member(m.event_id) AND NOT m.directory_opt_out
 AND (p.public_speaker OR (m.terms_accepted_at IS NOT NULL AND m.directory_visible))
 AND right(p.photo_url, length('/object/authenticated/hub-photos/' || p_name)) = '/object/authenticated/hub-photos/' || p_name
 )))
$$;
REVOKE ALL ON FUNCTION public.hub_can_read_photo(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.hub_can_read_photo(text) TO authenticated, service_role;
CREATE POLICY hub_photos_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'hub-photos' AND public.hub_can_read_photo(name));
CREATE POLICY hub_photos_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'hub-photos' AND split_part(name, '/', 1) = auth.uid()::text AND public.hub_is_active_member('10000000-0000-4000-8000-000000002026'::uuid));
CREATE POLICY hub_photos_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'hub-photos' AND split_part(name, '/', 1) = auth.uid()::text AND public.hub_is_active_member('10000000-0000-4000-8000-000000002026'::uuid));
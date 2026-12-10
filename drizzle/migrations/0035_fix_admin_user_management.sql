CREATE OR REPLACE FUNCTION public.admin_list_users()
RETURNS TABLE (
  user_id uuid,
  email text,
  full_name text,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT ur.user_id, p.email, p.full_name, ur.created_at
  FROM public.user_roles AS ur
  JOIN public.profiles AS p ON p.id = ur.user_id
  WHERE ur.role = 'admin'
    AND public.has_role((SELECT auth.uid()), 'admin')
  ORDER BY ur.created_at DESC;
$$;

REVOKE ALL ON FUNCTION public.admin_list_users() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_users() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_remove_user(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role((SELECT auth.uid()), 'admin') THEN
    RAISE EXCEPTION 'Only administrators can remove administrator access';
  END IF;

  IF p_user_id = (SELECT auth.uid()) THEN
    RAISE EXCEPTION 'You cannot remove your own administrator access';
  END IF;

  DELETE FROM public.user_roles
  WHERE user_id = p_user_id
    AND role = 'admin';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Administrator account not found';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_remove_user(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_remove_user(uuid) TO authenticated, service_role;
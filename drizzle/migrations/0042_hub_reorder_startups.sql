CREATE OR REPLACE FUNCTION public.hub_reorder_startups(p_event_id uuid, p_ordered_ids uuid[], p_expected_ids uuid[])
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE current_ids uuid[]; slots integer[];
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN RAISE EXCEPTION 'Admin access required'; END IF;
  PERFORM id FROM public.hub_startups WHERE event_id = p_event_id ORDER BY position FOR UPDATE;
  SELECT array_agg(id ORDER BY position), array_agg(position ORDER BY position) INTO current_ids, slots FROM public.hub_startups WHERE event_id = p_event_id;
  IF current_ids IS NULL OR p_expected_ids IS DISTINCT FROM current_ids THEN RAISE EXCEPTION 'Startup list changed. Refresh and try again.'; END IF;
  IF p_ordered_ids IS NULL OR cardinality(p_ordered_ids) <> cardinality(current_ids) OR EXISTS (SELECT 1 FROM unnest(p_ordered_ids) x WHERE x IS NULL) OR (SELECT count(DISTINCT x) FROM unnest(p_ordered_ids) x) <> cardinality(current_ids) OR NOT (p_ordered_ids @> current_ids AND current_ids @> p_ordered_ids) THEN RAISE EXCEPTION 'Invalid startup order'; END IF;
  IF EXISTS (SELECT 1 FROM unnest(slots) x WHERE x <= 0) THEN RAISE EXCEPTION 'Invalid startup slot'; END IF;
  UPDATE public.hub_startups s SET position = -o.n::integer FROM unnest(p_ordered_ids) WITH ORDINALITY AS o(id,n) WHERE s.id = o.id AND s.event_id = p_event_id;
  UPDATE public.hub_startups s SET position = slots[o.n::integer] FROM unnest(p_ordered_ids) WITH ORDINALITY AS o(id,n) WHERE s.id = o.id AND s.event_id = p_event_id;
END;
$$;
REVOKE ALL ON FUNCTION public.hub_reorder_startups(uuid, uuid[], uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.hub_reorder_startups(uuid, uuid[], uuid[]) TO authenticated;
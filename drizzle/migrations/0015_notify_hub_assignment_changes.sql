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
  INSERT INTO public.hub_announcements(event_id,title,message,priority,target_type,target_value,created_by,is_draft)
    VALUES(b.event_id,'Workshop assignment updated',format('Your assignment for %s (%s) is now %s. Open My Agenda for the room and preparation details.',b.title,b.time_label,g.title),'normal','person',p_person_id::text,auth.uid(),false);
  RETURN v_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.hub_assign_participant(uuid,uuid,uuid,boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.hub_assign_participant(uuid,uuid,uuid,boolean) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.hub_remove_assignment(p_assignment_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE a public.hub_assignments%ROWTYPE; b public.hub_workshop_blocks%ROWTYPE;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin access required'; END IF;
  SELECT * INTO a FROM public.hub_assignments WHERE id=p_assignment_id;
  IF a.id IS NULL THEN RAISE EXCEPTION 'Assignment not found'; END IF;
  SELECT * INTO b FROM public.hub_workshop_blocks WHERE id=a.block_id;
  DELETE FROM public.hub_assignments WHERE id=a.id;
  INSERT INTO public.hub_audit_logs(event_id,actor_user_id,action,entity_type,entity_id,details) VALUES(a.event_id,auth.uid(),'assignment_removed','assignment',a.id,jsonb_build_object('person_id',a.person_id,'block_id',a.block_id));
  INSERT INTO public.hub_announcements(event_id,title,message,priority,target_type,target_value,created_by,is_draft)
    VALUES(a.event_id,'Workshop assignment removed',format('Your previous assignment for %s (%s) was removed. Check My Agenda for your current status.',b.title,b.time_label),'normal','person',a.person_id::text,auth.uid(),false);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.hub_remove_assignment(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.hub_remove_assignment(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.hub_validate_announcement()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.title := btrim(NEW.title); NEW.message := btrim(NEW.message);
  IF char_length(NEW.title) NOT BETWEEN 1 AND 200 OR char_length(NEW.message) NOT BETWEEN 1 AND 10000 THEN RAISE EXCEPTION 'Announcement title or message has an invalid length'; END IF;
  IF NEW.link_url <> '' AND NEW.link_url !~ '^https?://' THEN RAISE EXCEPTION 'Announcement link must use HTTP or HTTPS'; END IF;
  IF NEW.target_type <> 'everyone' AND NEW.target_value = '' THEN RAISE EXCEPTION 'Choose an announcement audience'; END IF;
  IF NEW.expires_at IS NOT NULL AND NEW.expires_at <= NEW.publish_at THEN RAISE EXCEPTION 'Expiration must be after publication'; END IF;
  NEW.updated_at := now(); RETURN NEW;
END;
$$;
CREATE TRIGGER hub_validate_announcement_trigger BEFORE INSERT OR UPDATE ON public.hub_announcements FOR EACH ROW EXECUTE FUNCTION public.hub_validate_announcement();

CREATE OR REPLACE FUNCTION public.hub_validate_group()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.group_key := btrim(NEW.group_key); NEW.title := btrim(NEW.title);
  IF char_length(NEW.group_key) NOT BETWEEN 1 AND 50 OR char_length(NEW.title) NOT BETWEEN 1 AND 300 THEN RAISE EXCEPTION 'Invalid workshop group'; END IF;
  IF NEW.resources_url <> '' AND NEW.resources_url !~ '^https?://' AND NEW.resources_url !~ '^/' THEN RAISE EXCEPTION 'Materials link must use HTTP, HTTPS or a local path'; END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER hub_validate_group_trigger BEFORE INSERT OR UPDATE ON public.hub_workshop_groups FOR EACH ROW EXECUTE FUNCTION public.hub_validate_group();

CREATE OR REPLACE FUNCTION public.hub_audit_membership_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF OLD.roles IS DISTINCT FROM NEW.roles OR OLD.access_days IS DISTINCT FROM NEW.access_days OR OLD.account_status IS DISTINCT FROM NEW.account_status OR OLD.directory_visible IS DISTINCT FROM NEW.directory_visible OR OLD.share_email IS DISTINCT FROM NEW.share_email OR OLD.share_phone IS DISTINCT FROM NEW.share_phone THEN
    INSERT INTO public.hub_audit_logs(event_id,actor_user_id,action,entity_type,entity_id,details) VALUES(NEW.event_id,auth.uid(),'membership_updated','membership',NEW.id,jsonb_build_object('old_status',OLD.account_status,'new_status',NEW.account_status,'old_roles',OLD.roles,'new_roles',NEW.roles,'old_days',OLD.access_days,'new_days',NEW.access_days));
  END IF;
  NEW.updated_at := now(); RETURN NEW;
END;
$$;
CREATE TRIGGER hub_audit_membership_trigger BEFORE UPDATE ON public.hub_memberships FOR EACH ROW EXECUTE FUNCTION public.hub_audit_membership_change();

CREATE OR REPLACE FUNCTION public.hub_audit_announcement_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.hub_audit_logs(event_id,actor_user_id,action,entity_type,entity_id,details) VALUES(NEW.event_id,auth.uid(),CASE WHEN TG_OP='INSERT' THEN 'announcement_created' ELSE 'announcement_updated' END,'announcement',NEW.id,jsonb_build_object('draft',NEW.is_draft,'archived',NEW.archived_at IS NOT NULL,'target_type',NEW.target_type));
  RETURN NEW;
END;
$$;
CREATE TRIGGER hub_audit_announcement_trigger AFTER INSERT OR UPDATE ON public.hub_announcements FOR EACH ROW EXECUTE FUNCTION public.hub_audit_announcement_change();

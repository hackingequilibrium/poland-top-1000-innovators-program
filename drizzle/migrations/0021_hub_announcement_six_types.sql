ALTER TABLE public.hub_announcements DROP CONSTRAINT IF EXISTS hub_announcements_category_check;
UPDATE public.hub_announcements SET category = 'schedule_change' WHERE category = 'room_change';
UPDATE public.hub_announcements SET priority = 'normal' WHERE category = 'general' AND priority = 'important';
ALTER TABLE public.hub_announcements ADD CONSTRAINT hub_announcements_category_check
  CHECK (category IN ('schedule_change', 'arrival_venue', 'transport', 'workshop_prep', 'social', 'general'));
ALTER TABLE public.hub_announcements ADD CONSTRAINT hub_announcements_general_normal_check
  CHECK (category <> 'general' OR priority = 'normal');
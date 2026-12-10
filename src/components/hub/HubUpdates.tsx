import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { type HubAnnouncement } from "@/lib/hub";
import type { HubEventDates } from "@/lib/hubHome";
import { groupUpdatesByDay } from "@/lib/hubUpdates";
import type { HubView } from "./HubShell";
import { HubUpdateCard } from "./HubUpdateCard";
import { Button } from "@/components/ui/button";

export function HubUpdates({ announcements, readIds, event, onRead, onNavigate }: {
  announcements: HubAnnouncement[]; readIds: Set<string>; event: HubEventDates; onRead: (id: string) => void; onNavigate: (view: HubView) => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const unread = announcements.filter((announcement) => !readIds.has(announcement.id));
  const groups = groupUpdatesByDay(announcements, now, event.timezone);

  const markRead = async (announcement: HubAnnouncement) => {
    if (readIds.has(announcement.id)) return;
    const { error } = await supabase.rpc("hub_mark_announcement_read", { p_announcement_id: announcement.id });
    if (error) { toast.error("Couldn’t mark this update as read."); return; }
    onRead(announcement.id);
  };

  const markAll = async () => {
    for (const announcement of unread) {
      const { error } = await supabase.rpc("hub_mark_announcement_read", { p_announcement_id: announcement.id });
      if (!error) onRead(announcement.id);
    }
    toast.success("Updates marked as read.");
  };

  return (
    <div className="mx-auto w-full max-w-[760px]">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Updates</h1>
          <p className="mt-3 text-hub-muted" role="status">{unread.length ? `${unread.length} unread · ` : ""}schedule changes, logistics and news for you</p>
        </div>
        {unread.length > 0 && <Button variant="outline" onClick={() => void markAll()} className="h-10 w-fit rounded-lg border-hub-border bg-hub-surface font-bold text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground">Mark all read</Button>}
      </div>

      {announcements.length === 0 && <div className="mt-8 rounded-2xl border border-dashed border-hub-border p-12 text-center">
        <Bell className="mx-auto h-9 w-9 text-hub-muted" />
        <h2 className="mt-4 font-display text-xl">No updates yet</h2>
        <p className="mt-2 text-sm text-hub-muted">Organizer announcements for you will appear here.</p>
      </div>}

      {groups.map((group) => <section key={group.label} className="mt-8" aria-label={group.label}>
        <h2 className="text-sm font-bold text-hub-muted">{group.label}</h2>
        <div className="mt-3 space-y-4">{group.updates.map((announcement) => <HubUpdateCard key={announcement.id} announcement={announcement} isUnread={!readIds.has(announcement.id)} now={now} timezone={event.timezone} onRead={() => void markRead(announcement)} onNavigate={onNavigate} />)}</div>
      </section>)}
    </div>
  );
}

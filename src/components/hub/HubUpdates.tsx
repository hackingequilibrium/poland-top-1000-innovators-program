import { useEffect, useState } from "react";
import { Bell, BusFront, DoorOpen, Info } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { safeHubUrl, type HubAnnouncement } from "@/lib/hub";
import type { HubEventDates } from "@/lib/hubHome";
import { groupUpdatesByDay, hubViewFromLink, messageParts, updateCategory, updateKicker, updateTimeLabel } from "@/lib/hubUpdates";
import type { HubView } from "./HubShell";
import { Button } from "@/components/ui/button";

const ICONS = { general: Info, room_change: DoorOpen, transport: BusFront } as const;
const LINK = "text-sm font-bold text-[hsl(var(--hub-action))] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--hub-action))]";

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
        <div className="mt-3 space-y-4">{group.updates.map((announcement) => {
          const isUnread = !readIds.has(announcement.id);
          const important = announcement.priority === "important";
          const category = updateCategory(announcement.category);
          const Icon = ICONS[category];
          const link = safeHubUrl(announcement.link_url);
          const hubView = link ? hubViewFromLink(link, window.location.hostname) : null;
          const linkLabel = announcement.link_label || "Open link";
          const tile = important ? "bg-hub-accent text-white" : category === "general" ? "bg-[hsl(230_20%_95%)] text-hub-muted" : "bg-hub-raised text-[hsl(var(--hub-action))]";
          const kicker = important ? "text-hub-accent" : category === "general" ? "text-hub-muted" : "text-[hsl(var(--hub-action))]";
          return <article key={announcement.id} onClick={() => void markRead(announcement)} className={`flex gap-4 rounded-2xl border border-hub-border bg-hub-surface p-5 sm:gap-5 sm:p-6 ${isUnread ? "cursor-pointer" : ""}`}>
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tile}`}><Icon className="h-5 w-5" aria-hidden="true" /></span>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
                {isUnread && <span className="h-2 w-2 shrink-0 rounded-full bg-hub-accent" role="img" aria-label="Unread" />}
                <span className={`font-bold ${kicker}`}>{updateKicker(announcement)}</span>
                <span className="text-hub-muted">{updateTimeLabel(announcement.publish_at, now, event.timezone)}</span>
              </p>
              <h3 className={`mt-1.5 text-base sm:text-lg ${isUnread ? "font-bold" : "font-medium"}`}>{announcement.title}</h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-hub-muted sm:text-[15px]">
                {messageParts(announcement.message).map((part, index) => part.bold ? <strong key={index} className="font-bold text-hub-foreground">{part.text}</strong> : <span key={index}>{part.text}</span>)}
              </p>
              {link && <p className="mt-3">{hubView
                ? <button type="button" onClick={() => { void markRead(announcement); onNavigate(hubView); }} className={LINK}>{linkLabel}</button>
                : <a href={link} target="_blank" rel="noreferrer" className={LINK}>{linkLabel}</a>}</p>}
            </div>
          </article>;
        })}</div>
      </section>)}
    </div>
  );
}

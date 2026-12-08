import { useState } from "react";
import { ArrowUpRight, Bell, CheckCheck, Megaphone } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { safeHubUrl, type HubAnnouncement } from "@/lib/hub";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function HubUpdates({ announcements, readIds, onRead }: { announcements: HubAnnouncement[]; readIds: Set<string>; onRead: (id: string) => void }) {
  const [selected, setSelected] = useState<HubAnnouncement | null>(null);
  const unread = announcements.filter((announcement) => !readIds.has(announcement.id));

  const open = async (announcement: HubAnnouncement) => {
    setSelected(announcement);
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
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-hub-accent">From the organizers</p>
      <div className="mt-3 flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">Updates</h1><p className="mt-3 text-hub-muted">Schedule changes, logistics and announcements selected for you.</p></div>{unread.length > 0 && <Button variant="outline" onClick={() => void markAll()} className="w-fit border-hub-border bg-transparent text-hub-foreground hover:bg-hub-surface hover:text-hub-foreground"><CheckCheck className="mr-2 h-4 w-4" /> Mark all read</Button>}</div>
      <p className="mt-6 text-sm text-hub-muted" role="status">{unread.length ? `${unread.length} unread ${unread.length === 1 ? "update" : "updates"}` : "You’re all caught up"}</p>
      {announcements.length ? <div className="mt-5 space-y-4">{announcements.map((announcement) => {
        const isUnread = !readIds.has(announcement.id);
        return <button key={announcement.id} type="button" onClick={() => void open(announcement)} className={`relative w-full rounded-3xl border bg-hub-surface p-6 text-left transition-colors hover:bg-hub-raised ${isUnread ? "border-hub-accent/70" : "border-hub-border"}`}>
          <div className="flex items-start gap-4"><span className={`mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${announcement.priority === "important" ? "bg-hub-accent-deep" : "bg-hub-raised"}`}><Megaphone className="h-4 w-4 text-hub-foreground" /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2 text-xs text-hub-muted">{isUnread && <span className="rounded-full bg-hub-accent px-2 py-0.5 font-semibold text-hub-foreground">New</span>}{announcement.priority === "important" && <span className="font-semibold uppercase tracking-wider text-hub-accent">Important</span>}<span>{new Date(announcement.publish_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/Los_Angeles" })} PT</span></div><h2 className="mt-2 font-display text-xl font-semibold">{announcement.title}</h2><p className="mt-2 line-clamp-2 whitespace-pre-line text-sm leading-relaxed text-hub-muted">{announcement.message}</p></div></div>
        </button>;
      })}</div> : <div className="mt-6 rounded-3xl border border-dashed border-hub-border p-12 text-center"><Bell className="mx-auto h-9 w-9 text-hub-muted" /><h2 className="mt-4 font-display text-xl">No updates yet</h2><p className="mt-2 text-sm text-hub-muted">Relevant organizer announcements will appear here.</p></div>}

      <Dialog open={Boolean(selected)} onOpenChange={(openState) => { if (!openState) setSelected(null); }}>
        <DialogContent className="border-hub-border bg-hub-surface text-hub-foreground sm:max-w-2xl">
          {selected && <><DialogHeader><DialogTitle className="pr-8 font-display text-2xl">{selected.title}</DialogTitle><DialogDescription className="text-hub-muted">{new Date(selected.publish_at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Los_Angeles" })} PT</DialogDescription></DialogHeader><p className="whitespace-pre-line py-3 text-sm leading-7 text-hub-muted">{selected.message}</p>{safeHubUrl(selected.link_url) && <Button asChild className="w-fit bg-hub-accent text-hub-foreground hover:bg-hub-accent-deep"><a href={safeHubUrl(selected.link_url)!} target="_blank" rel="noreferrer">{selected.link_label || "Open link"} <ArrowUpRight className="ml-2 h-4 w-4" /></a></Button>}</>}
        </DialogContent>
      </Dialog>
    </div>
  );
}

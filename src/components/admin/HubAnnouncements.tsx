import { useMemo, useState } from "react";
import { Archive, Bell, Edit, Send, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { fullName, HUB_EVENT_ID, HUB_ROLES, type HubAnnouncement, type HubWorkshopGroup } from "@/lib/hub";
import { HUB_UPDATE_CATEGORIES, plainMessage } from "@/lib/hubUpdates";
import type { AdminParticipant } from "@/components/admin/HubParticipants";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const blank = { title: "", message: "", linkUrl: "", linkLabel: "", priority: "normal", category: "general", targetType: "everyone", targetValue: "", publishAt: "", expiresAt: "" };

export function HubAnnouncements({ announcements, participants, groups, readCounts, onRefresh }: {
  announcements: HubAnnouncement[]; participants: AdminParticipant[]; groups: HubWorkshopGroup[]; readCounts: Record<string, number>; onRefresh: () => Promise<void>;
}) {
  const [form, setForm] = useState(blank);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (key: keyof typeof blank, value: string) => setForm((current) => ({ ...current, [key]: value }));
  const recipientCount = useMemo(() => participants.filter(({ person, membership }) => {
    if (membership.account_status !== "activated") return false;
    if (form.targetType === "everyone") return true;
    if (form.targetType === "role") return membership.roles.includes(form.targetValue);
    if (form.targetType === "day") return membership.access_days.includes(Number(form.targetValue));
    if (form.targetType === "person") return person.id === form.targetValue;
    return false;
  }).length, [participants, form.targetType, form.targetValue]);

  const save = async (draft: boolean) => {
    if (!form.title.trim() || !form.message.trim()) { toast.error("Title and message are required."); return; }
    if (form.targetType !== "everyone" && !form.targetValue) { toast.error("Choose the announcement audience."); return; }
    if (form.linkUrl && !/^https?:\/\//.test(form.linkUrl)) { toast.error("The link must begin with http:// or https://."); return; }
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    const payload = {
      event_id: HUB_EVENT_ID, title: form.title.trim(), message: form.message.trim(), link_url: form.linkUrl.trim(), link_label: form.linkLabel.trim(),
      priority: form.priority, category: form.category, target_type: form.targetType, target_value: form.targetType === "everyone" ? "" : form.targetValue,
      publish_at: form.publishAt ? new Date(`${form.publishAt}:00-08:00`).toISOString() : new Date().toISOString(),
      expires_at: form.expiresAt ? new Date(`${form.expiresAt}:00-08:00`).toISOString() : null,
      is_draft: draft, archived_at: null, created_by: user?.id ?? null,
    };
    const { error } = editingId ? await supabase.from("hub_announcements").update(payload).eq("id", editingId) : await supabase.from("hub_announcements").insert(payload);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success(draft ? "Draft saved." : form.publishAt && new Date(`${form.publishAt}:00-08:00`) > new Date() ? "Announcement scheduled." : "Announcement published.");
    setForm(blank); setEditingId(null); await onRefresh();
  };

  const edit = (announcement: HubAnnouncement) => {
    setEditingId(announcement.id);
    const local = (iso: string | null) => {
      if (!iso) return "";
      const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(iso));
      const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
      return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
    };
    setForm({ title: announcement.title, message: announcement.message, linkUrl: announcement.link_url, linkLabel: announcement.link_label, priority: announcement.priority, category: announcement.category, targetType: announcement.target_type, targetValue: announcement.target_value, publishAt: local(announcement.publish_at), expiresAt: local(announcement.expires_at) });
  };

  const archive = async (id: string) => {
    if (!window.confirm("Archive this announcement? Participants will no longer see it.")) return;
    const { error } = await supabase.from("hub_announcements").update({ archived_at: new Date().toISOString() }).eq("id", id);
    if (error) toast.error(error.message); else { await onRefresh(); toast.success("Announcement archived."); }
  };

  return <div className="space-y-6"><Card><CardHeader><CardTitle>{editingId ? "Edit announcement" : "Create announcement"}</CardTitle><p className="text-sm text-muted-foreground">Audience rules are enforced again when participants load the Hub. Schedule times use Silicon Valley time (PST).</p></CardHeader><CardContent><div className="space-y-4"><div className="grid gap-4 sm:grid-cols-3"><div><Label htmlFor="announcement-title">Title</Label><Input id="announcement-title" value={form.title} onChange={(event) => set("title", event.target.value)} maxLength={200} /></div><div><Label htmlFor="announcement-priority">Priority</Label><Select value={form.priority} onValueChange={(value) => set("priority", value)}><SelectTrigger id="announcement-priority"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="normal">Normal</SelectItem><SelectItem value="important">Important</SelectItem></SelectContent></Select></div><div><Label htmlFor="announcement-category">Type</Label><Select value={form.category} onValueChange={(value) => set("category", value)}><SelectTrigger id="announcement-category"><SelectValue /></SelectTrigger><SelectContent>{HUB_UPDATE_CATEGORIES.map((category) => <SelectItem key={category.id} value={category.id}>{category.label}</SelectItem>)}</SelectContent></Select></div></div><div><Label htmlFor="announcement-message">Message</Label><Textarea id="announcement-message" rows={5} value={form.message} onChange={(event) => set("message", event.target.value)} maxLength={10000} /><p className="mt-1 text-xs text-muted-foreground">Wrap text in **double asterisks** to make it bold, for example the day and time. A link to https://top1000.polsv.org/hub/agenda opens the participant’s agenda inside the Hub.</p></div><div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="announcement-link-label">Link label (optional)</Label><Input id="announcement-link-label" value={form.linkLabel} onChange={(event) => set("linkLabel", event.target.value)} /></div><div><Label htmlFor="announcement-link">Link URL (optional)</Label><Input id="announcement-link" type="url" value={form.linkUrl} onChange={(event) => set("linkUrl", event.target.value)} placeholder="https://…" /></div></div><div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="announcement-target">Audience</Label><Select value={form.targetType} onValueChange={(value) => { set("targetType", value); set("targetValue", ""); }}><SelectTrigger id="announcement-target"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="everyone">Everyone</SelectItem><SelectItem value="role">Role</SelectItem><SelectItem value="day">Attendance day</SelectItem><SelectItem value="person">Selected person</SelectItem><SelectItem value="group">Workshop group</SelectItem></SelectContent></Select></div>{form.targetType === "role" && <div><Label>Role</Label><Select value={form.targetValue} onValueChange={(value) => set("targetValue", value)}><SelectTrigger><SelectValue placeholder="Choose role" /></SelectTrigger><SelectContent>{HUB_ROLES.map((role) => <SelectItem key={role} value={role}>{role}</SelectItem>)}</SelectContent></Select></div>}{form.targetType === "day" && <div><Label>Day</Label><Select value={form.targetValue} onValueChange={(value) => set("targetValue", value)}><SelectTrigger><SelectValue placeholder="Choose day" /></SelectTrigger><SelectContent>{[1,2,3,4].map((day) => <SelectItem key={day} value={String(day)}>Day {day}</SelectItem>)}</SelectContent></Select></div>}{form.targetType === "person" && <div><Label>Person</Label><Select value={form.targetValue} onValueChange={(value) => set("targetValue", value)}><SelectTrigger><SelectValue placeholder="Choose person" /></SelectTrigger><SelectContent>{participants.map(({ person }) => <SelectItem key={person.id} value={person.id}>{fullName(person) || person.email}</SelectItem>)}</SelectContent></Select></div>}{form.targetType === "group" && <div><Label>Workshop group</Label><Select value={form.targetValue} onValueChange={(value) => set("targetValue", value)}><SelectTrigger><SelectValue placeholder="Choose group" /></SelectTrigger><SelectContent>{groups.map((group) => <SelectItem key={group.id} value={group.id}>{group.title}</SelectItem>)}</SelectContent></Select></div>}</div><p className="flex items-center gap-2 text-sm text-muted-foreground"><Users className="h-4 w-4" /> {form.targetType === "group" ? "Delivery is checked against current assignments at read time." : `${recipientCount} currently activated recipients`}</p><div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="announcement-publish">Publish at (optional)</Label><Input id="announcement-publish" type="datetime-local" value={form.publishAt} onChange={(event) => set("publishAt", event.target.value)} /></div><div><Label htmlFor="announcement-expire">Expires at (optional)</Label><Input id="announcement-expire" type="datetime-local" value={form.expiresAt} onChange={(event) => set("expiresAt", event.target.value)} /></div></div><div className="flex flex-wrap gap-2"><Button variant="outline" disabled={saving} onClick={() => void save(true)}>Save draft</Button><Button disabled={saving} onClick={() => void save(false)}><Send /> {saving ? "Saving…" : editingId ? "Save & publish" : "Publish / schedule"}</Button>{editingId && <Button variant="ghost" onClick={() => { setEditingId(null); setForm(blank); }}>Cancel edit</Button>}</div></div></CardContent></Card>
    <Card><CardHeader><CardTitle>Announcements ({announcements.length})</CardTitle></CardHeader><CardContent><div className="space-y-3">{announcements.map((announcement) => <div key={announcement.id} className="flex flex-col justify-between gap-4 rounded-lg border p-4 sm:flex-row sm:items-start"><div><div className="flex flex-wrap items-center gap-2"><Bell className="h-4 w-4" /><p className="font-medium">{announcement.title}</p>{announcement.is_draft && <span className="rounded bg-muted px-2 py-1 text-xs">Draft</span>}{announcement.archived_at && <span className="rounded bg-muted px-2 py-1 text-xs">Archived</span>}</div><p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{plainMessage(announcement.message)}</p><p className="mt-2 text-xs text-muted-foreground">{announcement.target_type}{announcement.target_value ? `: ${announcement.target_value}` : ""} · {new Date(announcement.publish_at).toLocaleString()} · {readCounts[announcement.id] ?? 0} reads</p></div><div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => edit(announcement)}><Edit /> Edit</Button>{!announcement.archived_at && <Button variant="ghost" size="sm" onClick={() => void archive(announcement.id)}><Archive /> Archive</Button>}</div></div>)}{!announcements.length && <p className="py-8 text-center text-sm text-muted-foreground">No announcements yet.</p>}</div></CardContent></Card>
  </div>;
}

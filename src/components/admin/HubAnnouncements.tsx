import { useEffect, useMemo, useState } from "react";
import { Archive, Edit, Eye, Send, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { fullName, HUB_EVENT_ID, HUB_EVENT_SLUG, HUB_ROLES, type HubAnnouncement, type HubWorkshopGroup } from "@/lib/hub";
import { agendaDays, isHiddenSession } from "@/data/agenda2026";
import { sessionsWithSpeakers, speakerEmailRecipients, canBeImportant, defaultPriority, HUB_UPDATE_CATEGORIES, isImportantUpdate, plainMessage, updateCategory, updateCategoryLabel } from "@/lib/hubUpdates";
import { UPDATE_ICONS } from "@/components/hub/updateIcons";
import { Switch } from "@/components/ui/switch";
import type { AdminParticipant } from "@/components/admin/HubParticipants";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

import { HubUpdateCard, type UpdateCardData } from '@/components/hub/HubUpdateCard';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

const CHANGE_SESSIONS = sessionsWithSpeakers(agendaDays.map((day) => ({ ...day, sessions: day.sessions.filter((session) => !isHiddenSession(day.id, session)) })));
const blank = { title: "", message: "", linkUrl: "", linkLabel: "", priority: "normal", category: "general", sessionKey: "", targetType: "everyone", targetValue: "", publishAt: "", expiresAt: "", pinnedUntil: "" };

export function HubAnnouncements({ announcements, participants, groups, readCounts, onRefresh }: {
  announcements: HubAnnouncement[]; participants: AdminParticipant[]; groups: HubWorkshopGroup[]; readCounts: Record<string, number>; onRefresh: () => Promise<void>;
}) {
  const [form, setForm] = useState(blank);
  const [preview, setPreview] = useState<UpdateCardData | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [emailedAt, setEmailedAt] = useState<string | null>(null);
  // Phone notification: follows "Important" until the organizer changes it; an update never notifies twice.
  const [notify, setNotify] = useState(false);
  const [pushedAt, setPushedAt] = useState<string | null>(null);
  const [pushPeople, setPushPeople] = useState<number | null>(null);
  useEffect(() => { void supabase.rpc("hub_admin_push_count", { p_event_slug: HUB_EVENT_SLUG }).then(({ data, error }) => { if (!error) setPushPeople(data ?? 0); }); }, [announcements.length]);
  const set = (key: keyof typeof blank, value: string) => setForm((current) => ({ ...current, [key]: value }));
  const pickType = (category: string) => { setForm((current) => ({ ...current, category, priority: defaultPriority(category) })); setNotify(defaultPriority(category) === "important"); };
  const recipientCount = useMemo(() => participants.filter(({ person, membership }) => {
    if (membership.account_status !== "activated") return false;
    if (form.targetType === "everyone") return true;
    if (form.targetType === "role") return membership.roles.includes(form.targetValue);
    if (form.targetType === "day") return membership.access_days.includes(Number(form.targetValue));
    if (form.targetType === "person") return person.id === form.targetValue;
    return false;
  }).length, [participants, form.targetType, form.targetValue]);

  const changeSession = form.category === "schedule_change" ? CHANGE_SESSIONS.find((session) => session.key === form.sessionKey) : undefined;
  const speakerEmail = useMemo(() => speakerEmailRecipients(changeSession?.speakers ?? [], participants.map(({ person, membership }) => ({ id: person.id, name: fullName(person), email: person.email, deactivated: membership.account_status === "deactivated" }))), [changeSession, participants]);
  const scheduledLater = Boolean(form.publishAt) && new Date(`${form.publishAt}:00-08:00`) > new Date();

  const save = async (draft: boolean) => {
    if (!form.title.trim() || !form.message.trim()) { toast.error("Title and message are required."); return; }
    if (form.targetType !== "everyone" && !form.targetValue) { toast.error("Choose the announcement audience."); return; }
    if (form.linkUrl && !/^https?:\/\//.test(form.linkUrl)) { toast.error("The link must begin with http:// or https://."); return; }
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    const payload = {
      event_id: HUB_EVENT_ID, title: form.title.trim(), message: form.message.trim(), link_url: form.linkUrl.trim(), link_label: form.linkLabel.trim(),
      priority: canBeImportant(form.category) ? form.priority : "normal", category: form.category, session_key: changeSession?.key ?? "", target_type: form.targetType, target_value: form.targetType === "everyone" ? "" : form.targetValue,
      publish_at: form.publishAt ? new Date(`${form.publishAt}:00-08:00`).toISOString() : new Date().toISOString(),
      expires_at: form.expiresAt ? new Date(`${form.expiresAt}:00-08:00`).toISOString() : null,
      pinned_until: form.pinnedUntil ? new Date(`${form.pinnedUntil}:00-08:00`).toISOString() : null,
      is_draft: draft, archived_at: null, created_by: user?.id ?? null,
    };
    const { data: saved, error } = editingId ? await supabase.from("hub_announcements").update(payload).eq("id", editingId).select("id").single() : await supabase.from("hub_announcements").insert(payload).select("id").single();
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    if (!draft && !scheduledLater && !emailedAt && saved && speakerEmail.recipients.length > 0) {
      const { data, error: emailError } = await supabase.functions.invoke("hub-schedule-change-email", { body: { announcementId: saved.id, personIds: speakerEmail.recipients.map((person) => person.id), sessionLabel: changeSession?.label ?? "" } });
      if (emailError || !data?.success) toast.error("The announcement was published, but the speaker emails could not be sent.");
      else toast.success(`Emailed ${data.sent} speaker${data.sent === 1 ? "" : "s"} of this session.`);
    }
    if (!draft && !scheduledLater && notify && !pushedAt && saved) {
      const { data, error: pushError } = await supabase.functions.invoke("hub-push", { body: { action: "announcement", announcementId: saved.id } });
      if (pushError || !data?.success) toast.error("The announcement was published, but the phone notification could not be sent.");
      else if (data.alreadySent) toast("The phone notification for this update was already sent.");
      else toast.success(data.sent > 0 ? `Notification sent to ${data.sent} device${data.sent === 1 ? "" : "s"}.` : "No one in this audience has notifications on yet, so no notification was sent.");
    }
    toast.success(draft ? "Draft saved." : form.publishAt && new Date(`${form.publishAt}:00-08:00`) > new Date() ? "Announcement scheduled." : "Announcement published.");
    setForm(blank); setEditingId(null); setEmailedAt(null); setNotify(false); setPushedAt(null); await onRefresh();
  };

  const edit = (announcement: HubAnnouncement) => {
    setEditingId(announcement.id); setEmailedAt(announcement.speakers_emailed_at); setPushedAt(announcement.pushed_at); setNotify(false);
    const local = (iso: string | null) => {
      if (!iso) return "";
      const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(iso));
      const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
      return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
    };
    setForm({ title: announcement.title, message: announcement.message, linkUrl: announcement.link_url, linkLabel: announcement.link_label, priority: announcement.priority, category: updateCategory(announcement.category), sessionKey: announcement.session_key, targetType: announcement.target_type, targetValue: announcement.target_value, publishAt: local(announcement.publish_at), expiresAt: local(announcement.expires_at), pinnedUntil: local(announcement.pinned_until) });
  };

  const archive = async (id: string) => {
    if (!window.confirm("Archive this announcement? Participants will no longer see it.")) return;
    const { error } = await supabase.from("hub_announcements").update({ archived_at: new Date().toISOString() }).eq("id", id);
    if (error) toast.error(error.message); else { await onRefresh(); toast.success("Announcement archived."); }
  };

  return <div className="space-y-6"><Dialog open={preview !== null} onOpenChange={(open) => { if (!open) setPreview(null); }}><DialogContent className="hub-light max-h-[90dvh] w-[calc(100%-2rem)] max-w-[820px] overflow-y-auto border-hub-border bg-hub text-hub-foreground"><DialogHeader><DialogTitle>Update preview</DialogTitle><DialogDescription className="text-hub-muted">Private preview · visible to participants only after you publish</DialogDescription></DialogHeader>{preview && <HubUpdateCard announcement={preview} isUnread />}</DialogContent></Dialog><Card><CardHeader><CardTitle>{editingId ? "Edit announcement" : "Create announcement"}</CardTitle><p className="text-sm text-muted-foreground">Audience rules are enforced again when participants load the Hub. Schedule times use Silicon Valley time (PST).</p></CardHeader><CardContent><div className="space-y-4"><div><Label id="announcement-type-label">Type</Label><div role="radiogroup" aria-labelledby="announcement-type-label" className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{HUB_UPDATE_CATEGORIES.map((category) => { const Icon = UPDATE_ICONS[category.id]; const selected = form.category === category.id; return <button key={category.id} type="button" role="radio" aria-checked={selected} onClick={() => pickType(category.id)} className={`rounded-lg border p-4 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${selected ? "border-primary bg-primary/10 ring-1 ring-primary" : "hover:bg-muted/50"}`}><span className="flex items-center gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted"><Icon className="h-4 w-4" aria-hidden="true" /></span><span className="font-medium">{category.label}</span></span><span className="mt-2 block text-sm text-muted-foreground">{category.description}</span><span className="mt-2 block text-xs text-muted-foreground">e.g. “{category.example}”</span><span className={`mt-2 block text-xs font-medium ${category.importantByDefault ? "text-destructive" : "text-muted-foreground"}`}>{category.hint}</span></button>; })}</div></div><div className="flex items-start gap-3 rounded-lg border p-4"><Switch id="announcement-important" checked={form.priority === "important"} disabled={!canBeImportant(form.category)} onCheckedChange={(checked) => { set("priority", checked ? "important" : "normal"); if (!pushedAt) setNotify(checked); }} /><div><Label htmlFor="announcement-important">Important</Label><p className="mt-1 text-sm text-muted-foreground">{canBeImportant(form.category) ? "Turns the icon and label red in the Hub and puts this update first on participants’ Home." : "General updates are always grey and can’t be marked important."}</p></div></div><div className="flex items-start gap-3 rounded-lg border p-4"><Switch id="announcement-notify" checked={notify && !pushedAt} disabled={Boolean(pushedAt)} onCheckedChange={setNotify} /><div><Label htmlFor="announcement-notify">Send as a phone notification</Label><p className="mt-1 text-sm text-muted-foreground">{pushedAt ? `A notification for this update was sent on ${new Date(pushedAt).toLocaleString()}. It will not be sent again.` : `Shows the title and the start of the message on the lock screen of people in this audience who have notifications on${pushPeople === null ? "" : ` (${pushPeople} ${pushPeople === 1 ? "person has" : "people have"} them on now)`}. Sent when you publish now, not when scheduled for later or saved as a draft.`}</p></div></div>{form.category === "schedule_change" && <div className="rounded-lg border p-4"><Label htmlFor="announcement-session">Session affected (optional)</Label><Select value={form.sessionKey || "none"} onValueChange={(value) => set("sessionKey", value === "none" ? "" : value)}><SelectTrigger id="announcement-session" className="mt-2"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">No specific session</SelectItem>{CHANGE_SESSIONS.map((session) => <SelectItem key={session.key} value={session.key}>{session.label}</SelectItem>)}</SelectContent></Select><p className="mt-2 text-sm text-muted-foreground">Schedule changes appear in the Hub only. If you choose a session, its speakers also get an email when you publish.</p>{changeSession && <div className="mt-2 space-y-1 text-sm">{emailedAt ? <p>Speakers of this session were emailed on {new Date(emailedAt).toLocaleString()}. They will not be emailed again.</p> : speakerEmail.recipients.length > 0 ? <p><span className="font-medium">Will be emailed{scheduledLater ? " only if you publish now, not when scheduled for later" : " on publish"}:</span> {speakerEmail.recipients.map((person) => person.name).join(", ")}</p> : <p>No speaker of this session can be emailed yet.</p>}{!emailedAt && speakerEmail.unreachable.length > 0 && <p className="text-muted-foreground">Not in the Hub with an email, so not emailed: {speakerEmail.unreachable.join(", ")}</p>}</div>}</div>}<div><Label htmlFor="announcement-title">Title</Label><Input id="announcement-title" value={form.title} onChange={(event) => set("title", event.target.value)} maxLength={200} /></div><div><Label htmlFor="announcement-message">Message</Label><Textarea id="announcement-message" rows={5} value={form.message} onChange={(event) => set("message", event.target.value)} maxLength={10000} /><p className="mt-1 text-xs text-muted-foreground">Wrap text in **double asterisks** to make it bold, for example the day and time. A link to https://top1000.polsv.org/hub/agenda opens the participant’s agenda inside the Hub.</p></div><div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="announcement-link-label">Link label (optional)</Label><Input id="announcement-link-label" value={form.linkLabel} onChange={(event) => set("linkLabel", event.target.value)} /></div><div><Label htmlFor="announcement-link">Link URL (optional)</Label><Input id="announcement-link" type="url" value={form.linkUrl} onChange={(event) => set("linkUrl", event.target.value)} placeholder="https://…" /></div></div><div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="announcement-target">Audience</Label><Select value={form.targetType} onValueChange={(value) => { set("targetType", value); set("targetValue", ""); }}><SelectTrigger id="announcement-target"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="everyone">Everyone</SelectItem><SelectItem value="role">Role</SelectItem><SelectItem value="day">Attendance day</SelectItem><SelectItem value="person">Selected person</SelectItem><SelectItem value="group">Workshop group</SelectItem></SelectContent></Select></div>{form.targetType === "role" && <div><Label>Role</Label><Select value={form.targetValue} onValueChange={(value) => set("targetValue", value)}><SelectTrigger><SelectValue placeholder="Choose role" /></SelectTrigger><SelectContent>{HUB_ROLES.map((role) => <SelectItem key={role} value={role}>{role}</SelectItem>)}</SelectContent></Select></div>}{form.targetType === "day" && <div><Label>Day</Label><Select value={form.targetValue} onValueChange={(value) => set("targetValue", value)}><SelectTrigger><SelectValue placeholder="Choose day" /></SelectTrigger><SelectContent>{[1,2,3,4].map((day) => <SelectItem key={day} value={String(day)}>Day {day}</SelectItem>)}</SelectContent></Select></div>}{form.targetType === "person" && <div><Label>Person</Label><Select value={form.targetValue} onValueChange={(value) => set("targetValue", value)}><SelectTrigger><SelectValue placeholder="Choose person" /></SelectTrigger><SelectContent>{participants.map(({ person }) => <SelectItem key={person.id} value={person.id}>{fullName(person) || person.email}</SelectItem>)}</SelectContent></Select></div>}{form.targetType === "group" && <div><Label>Workshop group</Label><Select value={form.targetValue} onValueChange={(value) => set("targetValue", value)}><SelectTrigger><SelectValue placeholder="Choose group" /></SelectTrigger><SelectContent>{groups.map((group) => <SelectItem key={group.id} value={group.id}>{group.title}</SelectItem>)}</SelectContent></Select></div>}</div><p className="flex items-center gap-2 text-sm text-muted-foreground"><Users className="h-4 w-4" /> {form.targetType === "group" ? "Delivery is checked against current assignments at read time." : `${recipientCount} currently activated recipients`}</p><div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="announcement-publish">Publish at (optional)</Label><Input id="announcement-publish" type="datetime-local" value={form.publishAt} onChange={(event) => set("publishAt", event.target.value)} /></div><div><Label htmlFor="announcement-expire">Expires at (optional)</Label><Input id="announcement-expire" type="datetime-local" value={form.expiresAt} onChange={(event) => set("expiresAt", event.target.value)} /></div><div><Label htmlFor="announcement-pin">Pin on Home until (optional)</Label><Input id="announcement-pin" type="datetime-local" value={form.pinnedUntil} onChange={(event) => set("pinnedUntil", event.target.value)} /></div></div><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setPreview({ title: form.title, message: form.message, link_url: form.linkUrl, link_label: form.linkLabel, category: form.category, priority: form.priority, publish_at: form.publishAt ? new Date(`${form.publishAt}:00-08:00`).toISOString() : new Date().toISOString() })}><Eye /> Preview</Button><Button variant="outline" disabled={saving} onClick={() => void save(true)}>Save draft</Button><Button disabled={saving} onClick={() => void save(false)}><Send /> {saving ? "Saving…" : editingId ? "Save & publish" : "Publish / schedule"}</Button>{editingId && <Button variant="ghost" onClick={() => { setEditingId(null); setEmailedAt(null); setNotify(false); setPushedAt(null); setForm(blank); }}>Cancel edit</Button>}</div></div></CardContent></Card>
    <Card><CardHeader><CardTitle>Announcements ({announcements.length})</CardTitle></CardHeader><CardContent><div className="space-y-3">{announcements.map((announcement) => <div key={announcement.id} className="flex flex-col justify-between gap-4 rounded-lg border p-4 sm:flex-row sm:items-start"><div><div className="flex flex-wrap items-center gap-2">{(() => { const Icon = UPDATE_ICONS[updateCategory(announcement.category)]; return <Icon className={`h-4 w-4 ${isImportantUpdate(announcement) ? "text-destructive" : ""}`} aria-hidden="true" />; })()}<p className="font-medium">{announcement.title}</p><span className="rounded bg-muted px-2 py-1 text-xs">{updateCategoryLabel(announcement.category)}</span>{isImportantUpdate(announcement) && <span className="rounded bg-destructive/15 px-2 py-1 text-xs font-medium text-destructive">Important</span>}{announcement.is_draft && <span className="rounded bg-muted px-2 py-1 text-xs">Draft</span>}{announcement.archived_at && <span className="rounded bg-muted px-2 py-1 text-xs">Archived</span>}</div><p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{plainMessage(announcement.message)}</p><p className="mt-2 text-xs text-muted-foreground">{announcement.target_type}{announcement.target_value ? `: ${announcement.target_value}` : ""} · {new Date(announcement.publish_at).toLocaleString()} · {readCounts[announcement.id] ?? 0} reads</p></div><div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => setPreview(announcement)}><Eye /> Preview</Button><Button variant="outline" size="sm" onClick={() => edit(announcement)}><Edit /> Edit</Button>{!announcement.archived_at && <Button variant="ghost" size="sm" onClick={() => void archive(announcement.id)}><Archive /> Archive</Button>}</div></div>)}{!announcements.length && <p className="py-8 text-center text-sm text-muted-foreground">No announcements yet.</p>}</div></CardContent></Card>
  </div>;
}

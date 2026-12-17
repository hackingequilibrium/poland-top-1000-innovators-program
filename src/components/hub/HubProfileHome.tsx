import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { HUB_EVENT_ID, HUB_EVENT_SLUG, type HubProfile as HubProfileData } from "@/lib/hub";
import { nameSlug } from "@/lib/hubContacts";
import { buildMyDataExport, HUB_PRIVACY_CONTACT, HUB_PRIVACY_SETTINGS, privacyChoices, type PrivacyKey } from "@/lib/hubPrivacy";
import { PUSH_HINTS, PUSH_LABEL, type PushSituation } from "@/lib/hubPush";
import { disablePush, enablePush, readPushSituation, sendTestPush } from "@/lib/hubPushDevice";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { HubPhoto } from "./HubPhoto";
import { HubLegal, type HubLegalDoc } from "./HubLegal";
import { HubProfileEdit } from "./HubProfile";

const CARD = "divide-y divide-hub-border rounded-3xl border border-hub-border bg-hub-surface px-5";
const ROW = "hub-focus flex min-h-[56px] w-full items-center justify-between gap-4 py-3 text-left text-base";
const HEADING = "mb-2 mt-7 px-1 text-sm font-bold text-hub-muted";

/** The Profile tab: who you are, your privacy switches, your data, and sign out. The form opens from the top card. */
export function HubProfile({ profile, editing, onEditingChange, onSaved, onDirtyChange, onSignOut, pushVersion = 0 }: {
  profile: HubProfileData; editing: boolean; onEditingChange: (editing: boolean) => void;
  onSaved: () => Promise<void>; onDirtyChange: (dirty: boolean) => void; onSignOut: () => void; pushVersion?: number;
}) {
  const { person, membership } = profile;
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState<PrivacyKey | "confirm" | "delete" | "download" | null>(null);
  const [legal, setLegal] = useState<HubLegalDoc | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [push, setPush] = useState<PushSituation | null>(null);
  const [pushBusy, setPushBusy] = useState(false);
  useEffect(() => {
    let current = true;
    void readPushSituation().then((situation) => { if (current) setPush(situation); }).catch(() => undefined);
    return () => { current = false; };
  }, [pushVersion]);
  const togglePush = async () => {
    setPushBusy(true);
    try {
      if (push === "on") { await disablePush(); setPush(await readPushSituation()); toast.success("Notifications are off on this device."); }
      else {
        const next = await enablePush();
        setPush(next);
        if (next === "on") toast.success("Notifications are on for this device.");
        else if (next === "blocked") toast.error("Notifications are blocked for this site in your browser settings.");
      }
    } catch { toast.error("Couldn’t change notifications. Please try again."); }
    setPushBusy(false);
  };
  const testPush = async () => {
    setPushBusy(true);
    const sent = await sendTestPush().catch(() => false);
    setPushBusy(false);
    if (sent) toast.success("Test sent. It should appear in a moment."); else toast.error("The test couldn’t be sent. Switch notifications off and on, then try again.");
  };
  const choices = privacyChoices(membership);
  const deleting = Boolean(membership.deletion_requested_at);
  const initials = `${person.first_name[0] ?? ""}${person.last_name[0] ?? ""}`;

  if (editing) return <HubProfileEdit profile={profile} onSaved={onSaved}
    onDirtyChange={(value) => { setDirty(value); onDirtyChange(value); }}
    onBack={() => { if (dirty && !window.confirm("Leave without saving your profile changes?")) return; setDirty(false); onDirtyChange(false); onEditingChange(false); }} />;

  const toggle = async (key: PrivacyKey) => {
    const next = { ...choices, [key]: !choices[key] };
    setBusy(key);
    const { error } = await supabase.rpc("hub_set_privacy", { p_event_slug: HUB_EVENT_SLUG, p_directory_visible: next.directory, p_share_email: next.shareEmail, p_share_phone: next.sharePhone, p_accept_meet: next.acceptMeet });
    if (error) toast.error("Couldn’t save that setting. Please try again.");
    else await onSaved();
    setBusy(null);
  };
  const keepSettings = async () => {
    setBusy("confirm");
    const { error } = await supabase.rpc("hub_confirm_privacy", { p_event_slug: HUB_EVENT_SLUG });
    if (error) toast.error("Couldn’t save that. Please try again."); else { await onSaved(); toast.success("Privacy settings confirmed."); }
    setBusy(null);
  };
  const download = async () => {
    setBusy("download");
    const [meet, saved, assignments, startupFeedback] = await Promise.all([
      supabase.rpc("hub_meet_overview", { p_event_slug: HUB_EVENT_SLUG }),
      supabase.from("hub_saved_contacts").select("contact_person_id").eq("event_id", HUB_EVENT_ID).eq("owner_person_id", person.id),
      supabase.from("hub_assignments").select("*").eq("event_id", HUB_EVENT_ID).eq("person_id", person.id),
      supabase.from("hub_startup_feedback").select("startup_id,feedback,created_at,updated_at").eq("person_id", person.id),
    ]);
    setBusy(null);
    if (meet.error || saved.error || assignments.error || startupFeedback.error) { toast.error("Couldn’t prepare your data. Please try again."); return; }
    const data = buildMyDataExport({ person, membership, exportedAt: new Date().toISOString(), meetingRequests: meet.data ?? [], savedContacts: (saved.data ?? []).map((row) => row.contact_person_id), assignments: assignments.data ?? [], startupFeedback: startupFeedback.data ?? [] });
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "top1000-hub-my-data.json";
    document.body.appendChild(anchor); anchor.click(); anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success("Your data was downloaded.");
  };
  const requestDeletion = async (cancel: boolean) => {
    setBusy("delete");
    const { error } = await supabase.rpc("hub_request_deletion", { p_event_slug: HUB_EVENT_SLUG, p_cancel: cancel });
    if (error) { toast.error("Couldn’t send that. Please try again."); setBusy(null); return; }
    if (!cancel) void supabase.functions.invoke("send-transactional-email", { body: {
      templateName: "hub-deletion-request-admin", recipientEmail: HUB_PRIVACY_CONTACT,
      idempotencyKey: `hub-deletion-${membership.id}-${new Date().toISOString().slice(0, 10)}`,
      templateData: { fullName: `${person.first_name} ${person.last_name}`, email: person.email ?? "", adminUrl: `${window.location.origin}/admin` },
    } }).catch((caught) => console.error("Deletion request notice failed:", caught));
    await onSaved();
    setBusy(null); setConfirmDelete(false);
    toast.success(cancel ? "Deletion request cancelled." : "Request sent. You’re hidden from People now.");
  };

  if (legal) return <HubLegal doc={legal} onBack={() => setLegal(null)} onOpen={setLegal} />;
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-4xl font-extrabold">Profile</h1>
      <div className="mt-5 rounded-3xl border border-hub-border bg-hub-surface">
        <button type="button" onClick={() => onEditingChange(true)} className="hub-focus flex w-full items-center gap-4 rounded-3xl p-5 text-left">
          <span className="hub-primary flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full text-lg font-bold"><HubPhoto source={person.photo_url} className="h-full w-full object-cover" fallback={initials} /></span>
          <span className="min-w-0 flex-1"><span className="block truncate text-lg font-bold">{person.first_name} {person.last_name}</span><span className="block text-sm text-hub-muted">Edit profile</span></span>
          <ChevronRight className="h-5 w-5 shrink-0 text-hub-muted" />
        </button>
        <Link to={`/hub/people/${nameSlug(person)}-${person.id.slice(0, 4)}`} className="hub-focus flex min-h-[48px] items-center justify-between gap-4 rounded-b-3xl border-t border-hub-border px-5 text-sm font-bold text-[#1E2B6E]">Preview as others see me<ChevronRight className="h-5 w-5 shrink-0 text-hub-muted" /></Link>
      </div>

      <h2 className={HEADING}>Privacy</h2>
      <div className={CARD}>
        {HUB_PRIVACY_SETTINGS.map(({ key, label, hint }) => (
          <button key={key} type="button" role="switch" aria-checked={choices[key]} disabled={busy !== null || deleting} onClick={() => void toggle(key)} className={`${ROW} disabled:opacity-60`}>
            <span><span className="block">{label}</span><span className="block text-sm text-hub-muted">{hint}</span></span>
            <span className={`shrink-0 font-bold ${choices[key] ? "text-[#1F6B3A]" : "text-hub-muted"}`}>{choices[key] ? "On" : "Off"}</span>
          </button>
        ))}
      </div>
      {!membership.privacy_reviewed_at && !deleting && <p className="mt-3 px-1 text-sm text-hub-muted">Happy with these? <button type="button" disabled={busy !== null} onClick={() => void keepSettings()} className="hub-focus rounded-sm font-bold text-[#1E2B6E] underline underline-offset-4">Keep them as they are</button></p>}

      {push && <>
        <h2 className={HEADING}>Notifications</h2>
        <div className={CARD}>
          {push === "on" || push === "ready"
            ? <button type="button" role="switch" aria-checked={push === "on"} disabled={pushBusy} onClick={() => void togglePush()} className={`${ROW} disabled:opacity-60`}>
                <span><span className="block">{PUSH_LABEL}</span><span className="block text-sm text-hub-muted">{PUSH_HINTS[push]}</span></span>
                <span className={`shrink-0 font-bold ${push === "on" ? "text-[#1F6B3A]" : "text-hub-muted"}`}>{push === "on" ? "On" : "Off"}</span>
              </button>
            : <div className="flex min-h-[56px] items-center justify-between gap-4 py-3 text-base">
                <span><span className="block">{PUSH_LABEL}</span><span className="block text-sm leading-relaxed text-hub-muted">{PUSH_HINTS[push]}</span></span>
                <span className="shrink-0 font-bold text-hub-muted">Off</span>
              </div>}
          {push === "on" && <button type="button" disabled={pushBusy} onClick={() => void testPush()} className={`${ROW} disabled:opacity-60`}>Send a test notification<ChevronRight className="h-5 w-5 shrink-0 text-hub-muted" /></button>}
        </div>
      </>}

      <h2 className={HEADING}>Your data</h2>
      <div className={CARD}>
        <button type="button" onClick={() => setLegal("privacy")} className={ROW}>Hub privacy notice<ChevronRight className="h-5 w-5 shrink-0 text-hub-muted" /></button>
        <button type="button" onClick={() => setLegal("terms")} className={ROW}>Terms of use<ChevronRight className="h-5 w-5 shrink-0 text-hub-muted" /></button>
        <button type="button" disabled={busy !== null} onClick={() => void download()} className={ROW}>{busy === "download" ? "Preparing your data…" : "Download my data"}<ChevronRight className="h-5 w-5 shrink-0 text-hub-muted" /></button>
        {deleting
          ? <div className="py-3"><p className="font-bold">Deletion requested</p><p className="mt-0.5 text-sm leading-relaxed text-hub-muted">You’re hidden from People. Organizers will remove your record. <button type="button" disabled={busy !== null} onClick={() => void requestDeletion(true)} className="hub-focus rounded-sm font-bold text-[#1E2B6E] underline underline-offset-4">Cancel request</button></p></div>
          : <button type="button" onClick={() => setConfirmDelete(true)} className={`${ROW} font-medium text-[#B4232A]`}>Delete my account</button>}
      </div>

      <Button variant="outline" onClick={onSignOut} className="hub-focus mt-7 h-14 w-full rounded-2xl border-hub-border bg-hub-surface text-base font-bold text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground">Sign out</Button>
      <p className="mt-5 px-1 text-sm text-hub-muted">Attendance: {membership.access_days.map((day) => `Day ${day}`).join(" · ")} · Roles: {membership.roles.join(", ")}. Managed by the organizers.</p>

      <Dialog open={confirmDelete} onOpenChange={(open) => { if (!open && busy !== "delete") setConfirmDelete(false); }}>
        <DialogContent className="hub-light max-w-md rounded-3xl border-hub-border bg-hub-surface text-hub-foreground">
          <DialogHeader><DialogTitle className="font-display text-xl font-extrabold">Delete your Hub account?</DialogTitle>
            <DialogDescription className="leading-relaxed text-hub-muted">We’ll hide you from People straight away and ask the organizers to remove your Hub record. You can cancel the request until they do. Your summit registration is not affected.</DialogDescription></DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" onClick={() => setConfirmDelete(false)} disabled={busy === "delete"} className="h-12 rounded-xl border-hub-border bg-hub-surface font-bold text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground">Keep my account</Button>
            <Button onClick={() => void requestDeletion(false)} disabled={busy === "delete"} className="h-12 rounded-xl bg-[#B4232A] font-bold text-white hover:bg-[#981d23]">{busy === "delete" ? "Sending…" : "Request deletion"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

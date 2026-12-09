import { useEffect, useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import { Link } from "react-router-dom";
import type { HubDirectoryPerson } from "@/lib/hub";
import { roleLabel, titleLine } from "@/lib/hubContacts";
import { HUB_MEET_NOTE_MAX, meetNote, type MeetRow, type MeetStatus } from "@/lib/hubMeet";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar } from "./HubAvatar";

export type MeetTab = "everyone" | "requests" | "contacts";
export type MeetEntry = { row: MeetRow; person: HubDirectoryPerson };

const primary = "hub-primary hub-focus h-12 rounded-xl px-5 text-sm font-bold";
const quiet = "hub-focus h-12 rounded-xl border-hub-border bg-hub-surface px-5 text-sm font-bold text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground";
const textAction = "hub-focus rounded-md py-2 text-sm font-bold text-[#1E2B6E] hover:underline disabled:opacity-50";
const detailLine = (person: HubDirectoryPerson) => [person.roles.map(roleLabel).join(", "), titleLine(person)].filter(Boolean).join(" · ");

export function MeetTabs({ tab, onChange, requests }: { tab: MeetTab; onChange: (tab: MeetTab) => void; requests: number }) {
  const tabs: { id: MeetTab; label: string }[] = [
    { id: "everyone", label: "Everyone" },
    { id: "requests", label: requests > 0 ? `Requests (${requests})` : "Requests" },
    { id: "contacts", label: "My contacts" },
  ];
  return (
    <div role="tablist" aria-label="People views" className="mt-4 grid grid-cols-3 gap-2 lg:max-w-md">
      {tabs.map(({ id, label }) => (
        <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => onChange(id)}
          className={`hub-focus h-10 truncate rounded-xl border px-2 text-sm font-bold transition-colors ${tab === id ? "border-hub-foreground bg-hub-foreground text-primary-foreground" : "border-hub-border bg-hub-surface text-hub-foreground hover:bg-hub-raised"}`}>{label}</button>
      ))}
    </div>
  );
}

/** Small status under a person's row. In My contacts the agreed line is spelled out. */
export function MeetLabel({ status, contacts = false }: { status: MeetStatus; contacts?: boolean }) {
  if (status === "none") return null;
  if (status === "matched") return contacts
    ? <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#1F6B3A]"><Check className="h-4 w-4 shrink-0" />Both keen · contact details shared</p>
    : <span className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-[#E8F4EC] px-2 py-0.5 text-xs font-bold text-[#1F6B3A]"><Check className="h-3 w-3" />Both keen</span>;
  return status === "incoming"
    ? <span className="mt-1.5 inline-block rounded-md bg-[#FCEBEC] px-2 py-0.5 text-xs font-bold text-[#A61C24]">Wants to meet you</span>
    : <span className="mt-1.5 inline-block rounded-md bg-hub px-2 py-0.5 text-xs font-bold text-hub-muted lg:bg-hub-raised">Sent</span>;
}

/** The meeting block at the top of someone else's profile. */
export function MeetPanel({ person, status, note, canSend, accepts, busy, onStart, onWithdraw, onAccept, onNotNow, onShowMe }: {
  person: HubDirectoryPerson; status: MeetStatus; note: string; canSend: boolean; accepts: boolean; busy: boolean;
  onStart: () => void; onWithdraw: () => void; onAccept: () => void; onNotNow: () => void; onShowMe: () => void;
}) {
  const name = person.first_name;
  if (status === "matched") return (
    <div className="mb-4 rounded-2xl bg-[#E8F4EC] px-5 py-4">
      <p className="flex items-center gap-2 font-bold text-[#1F6B3A]"><Check className="h-4 w-4 shrink-0" />You’re both keen to meet</p>
      <p className="mt-1 text-sm leading-relaxed text-hub-foreground/80">{name} is in My contacts, with the contact details {name} chose to share.</p>
    </div>
  );
  if (status === "sent") return (
    <div className="mb-4 rounded-2xl bg-[#EEF0FB] px-5 py-4" role="status">
      <p className="flex items-center gap-2 font-bold text-[#1E2B6E]"><Check className="h-4 w-4 shrink-0" />Sent: {name} can see you’d like to meet</p>
      <p className="mt-1 text-sm leading-relaxed text-hub-foreground/80">If {name} would like to meet too, you’ll both get a notice and find each other in My contacts.</p>
      <button type="button" onClick={onWithdraw} disabled={busy} className={`${textAction} mt-1`}>Withdraw</button>
    </div>
  );
  if (status === "incoming") return (
    <div className="mb-4 rounded-2xl bg-[#FCEBEC] px-5 py-4">
      <p className="font-bold text-[#A61C24]">{name} would like to meet you</p>
      {note && <p className="mt-2 rounded-xl bg-white/70 px-3.5 py-2 text-sm text-hub-foreground">“{note}”</p>}
      <div className="mt-3 flex gap-2.5">
        <Button onClick={onAccept} disabled={busy} className={`${primary} flex-1 sm:flex-none`}>I’d like to meet too</Button>
        <Button variant="outline" onClick={onNotNow} disabled={busy} className={`${quiet} border-[#F3C9CC]`}>Not now</Button>
      </div>
    </div>
  );
  if (!accepts) return <p className="mb-4 rounded-2xl bg-hub px-5 py-3 text-sm text-hub-muted">{name} isn’t taking meeting requests right now.</p>;
  return canSend
    ? <Button onClick={onStart} disabled={busy} className={`${primary} mb-4 w-full sm:w-auto sm:min-w-56`}>I’d like to meet</Button>
    : <p className="mb-4 rounded-2xl bg-hub px-5 py-3 text-sm text-hub-muted">You’re hidden from the directory, so you can’t send meeting requests yet. <button type="button" onClick={onShowMe} className={textAction}>Change</button></p>;
}

/** Bottom sheet on phones, centred pop-up on larger screens. */
export function MeetNoteSheet({ person, busy, onSend, onCancel }: { person: HubDirectoryPerson | null; busy: boolean; onSend: (note: string) => void; onCancel: () => void }) {
  const [note, setNote] = useState("");
  useEffect(() => { setNote(""); }, [person?.id]);
  return (
    <Dialog open={Boolean(person)} onOpenChange={(open) => { if (!open) onCancel(); }}>
      <DialogContent className="hub-light hub-meet-sheet gap-0 border-hub-border bg-hub-surface p-6 text-hub-foreground sm:max-w-md sm:rounded-3xl sm:p-8 [&>button]:hidden">
        {person && <form onSubmit={(event) => { event.preventDefault(); onSend(meetNote(note)); }}>
          <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-hub-border sm:hidden" aria-hidden="true" />
          <DialogTitle className="font-display text-xl font-bold leading-snug">Let {person.first_name} know you’d like to meet</DialogTitle>
          <Label htmlFor="meet-note" className="mt-4 block text-sm font-bold text-hub-muted">Why? (optional, one line)</Label>
          <Input id="meet-note" value={note} onChange={(event) => setNote(event.target.value)} maxLength={HUB_MEET_NOTE_MAX} autoComplete="off" placeholder="e.g. Interested in IP for university spin-offs" className="mt-2 h-14 rounded-2xl border-hub-border bg-hub-surface px-4 text-base text-hub-foreground placeholder:text-hub-muted" />
          <DialogDescription className="mt-4 text-sm leading-relaxed text-hub-muted">{person.first_name} will see your name, title and this note. A “Not now” is never shown to you or anyone else.</DialogDescription>
          <Button type="submit" disabled={busy} className={`${primary} mt-5 w-full`}>{busy ? "Sending…" : "Send"}</Button>
          <button type="button" onClick={onCancel} className="hub-focus mx-auto mt-2 block rounded-md px-4 py-3 text-sm font-bold text-hub-muted hover:text-hub-foreground">Cancel</button>
        </form>}
      </DialogContent>
    </Dialog>
  );
}

export function MeetMatchScreen({ me, person, onContacts, onRequests }: { me: HubDirectoryPerson; person: HubDirectoryPerson | null; onContacts: () => void; onRequests: () => void }) {
  return (
    <Dialog open={Boolean(person)} onOpenChange={(open) => { if (!open) onRequests(); }}>
      <DialogContent className="hub-light hub-profile-sheet flex flex-col items-center gap-0 border-hub-border bg-hub-surface px-6 pb-8 pt-16 text-center text-hub-foreground sm:max-w-md sm:rounded-3xl sm:p-10 [&>button]:hidden">
        {person && <>
          <div className="flex justify-center">
            <Avatar person={me} size="large" own className="ring-4 ring-hub-surface" />
            <Avatar person={person} size="large" className="-ml-4 ring-4 ring-hub-surface" />
          </div>
          <DialogTitle className="mt-7 font-display text-3xl font-extrabold leading-tight">You’re both keen to meet</DialogTitle>
          <DialogDescription className="mt-4 text-base leading-relaxed text-hub-muted">{person.first_name} gets a notice too. You’ll find each other in My contacts, with what you’ve each chosen to share.</DialogDescription>
          <div className="mt-auto w-full pt-10">
            <Button onClick={onContacts} className={`${primary} w-full`}>See in My contacts</Button>
            <button type="button" onClick={onRequests} className="hub-focus mx-auto mt-2 block rounded-md px-4 py-3 text-sm font-bold text-hub-muted hover:text-hub-foreground">Back to requests</button>
          </div>
        </>}
      </DialogContent>
    </Dialog>
  );
}

function PersonLink({ person, to, children }: { person: HubDirectoryPerson; to: string; children?: ReactNode }) {
  return (
    <div className="min-w-0 flex-1">
      <Link to={to} state={{ fromList: true }} className="hub-focus block truncate rounded-sm text-base font-bold leading-snug text-hub-foreground hover:underline">{person.first_name} {person.last_name}</Link>
      {children}
    </div>
  );
}

export function MeetRequests({ incoming, sent, busy, linkTo, onAccept, onNotNow, onWithdraw }: {
  incoming: MeetEntry[]; sent: MeetEntry[]; busy: boolean; linkTo: (person: HubDirectoryPerson) => string;
  onAccept: (entry: MeetEntry) => void; onNotNow: (entry: MeetEntry) => void; onWithdraw: (entry: MeetEntry) => void;
}) {
  if (incoming.length === 0 && sent.length === 0) return (
    <div className="mt-6 rounded-3xl border border-dashed border-hub-border p-10 text-center">
      <h2 className="font-display text-xl">No meeting requests yet</h2>
      <p className="mt-2 text-sm text-hub-muted">Open someone’s profile under Everyone and choose “I’d like to meet”.</p>
    </div>
  );
  return (
    <div className="hub-meet-requests mt-6 space-y-6 lg:max-w-3xl">
      {incoming.length > 0 && <section aria-labelledby="meet-incoming" className="hub-meet-card">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="meet-incoming" className="text-lg font-bold">Want to meet you</h2>
          <p className="text-sm text-hub-muted">“Not now” is never shown to them</p>
        </div>
        <ul className="mt-1 divide-y divide-hub-border">
          {incoming.map((entry) => <li key={entry.row.request_id} className="py-4">
            <div className="flex items-center gap-3">
              <Avatar person={entry.person} />
              <PersonLink person={entry.person} to={linkTo(entry.person)}><p className="truncate text-sm text-hub-muted">{detailLine(entry.person)}</p></PersonLink>
            </div>
            {entry.row.note && <p className="mt-3 rounded-xl bg-hub px-3.5 py-2 text-sm text-hub-foreground">“{entry.row.note}”</p>}
            <div className="mt-3 flex gap-2.5">
              <Button onClick={() => onAccept(entry)} disabled={busy} className={`${primary} flex-1 sm:flex-none sm:min-w-56`}>I’d like to meet too</Button>
              <Button variant="outline" onClick={() => onNotNow(entry)} disabled={busy} className={quiet}>Not now</Button>
            </div>
          </li>)}
        </ul>
      </section>}
      {sent.length > 0 && <section aria-labelledby="meet-sent" className="hub-meet-card">
        <h2 id="meet-sent" className="text-lg font-bold">You’d like to meet</h2>
        <ul className="mt-1 divide-y divide-hub-border">
          {sent.map((entry) => <li key={entry.row.request_id} className="flex items-center gap-3 py-3.5">
            <Avatar person={entry.person} size="small" />
            <PersonLink person={entry.person} to={linkTo(entry.person)}><p className="text-sm text-hub-muted">Sent · waiting</p></PersonLink>
            <button type="button" onClick={() => onWithdraw(entry)} disabled={busy} aria-label={`Withdraw request to ${entry.person.first_name} ${entry.person.last_name}`} className={`${textAction} shrink-0 px-1`}>Withdraw</button>
          </li>)}
        </ul>
      </section>}
    </div>
  );
}

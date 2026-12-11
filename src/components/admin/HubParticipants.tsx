import { useCallback, useMemo, useState } from "react";
import { Download, Mail, Pencil, RefreshCw, Upload, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { speakerBios, speakerCards } from "@/components/top1000/Sections";
import { fullName, HUB_EVENT_ID, HUB_ROLES, isHubDirectoryVisible, newParticipantProblem, nextRoles, profileCompleteness, splitFullName, type HubMembership, type HubPerson } from "@/lib/hub";
import { participantCsvRows, type ParticipantCsvRow } from "@/lib/hubCsv";
import { WORKSHOP_GROUPS, workshopGroupLabel } from "@/lib/hubBadges";
import { spreadsheetCell } from "@/lib/ticketInvoices";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

export type AdminParticipant = { person: HubPerson; membership: HubMembership };

export function HubParticipants({ rows, onRefresh }: { rows: AdminParticipant[]; onRefresh: () => Promise<void> }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<AdminParticipant | null>(null);
  const [editRoles, setEditRoles] = useState<string[]>([]);
  const [editDays, setEditDays] = useState<number[]>([]);
  const [editStatus, setEditStatus] = useState("pending");
  const [editGroup, setEditGroup] = useState("none");
  const [groupFilter, setGroupFilter] = useState("all");
  const [editFirst, setEditFirst] = useState("");
  const [editLast, setEditLast] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editAffiliation, setEditAffiliation] = useState("");
  const [saving, setSaving] = useState(false);
  const [importRows, setImportRows] = useState<ParticipantCsvRow[] | null>(null);
  const [importing, setImporting] = useState(false);
  const [importingSpeakers, setImportingSpeakers] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [customMessage, setCustomMessage] = useState("");

  const blankPerson = { first: "", last: "", email: "", title: "", affiliation: "" };
  const [adding, setAdding] = useState(false);
  const [addForm, setAddForm] = useState(blankPerson);
  const [addRoles, setAddRoles] = useState<string[]>(["attendee"]);
  const [addDays, setAddDays] = useState<number[]>([1, 2, 3, 4]);
  const [addSaving, setAddSaving] = useState(false);
  const toggle = <T,>(list: T[], value: T) => list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

  const addPerson = async () => {
    const email = addForm.email.trim().toLowerCase();
    const problem = newParticipantProblem({ firstName: addForm.first, lastName: addForm.last, email, roles: addRoles, days: addDays }, rows.map(({ person }) => person.email ?? ""));
    if (problem) { toast.error(problem); return; }
    setAddSaving(true);
    const { data: person, error: personError } = await supabase.from("hub_people").insert({ email, first_name: addForm.first.trim(), last_name: addForm.last.trim(), title: addForm.title.trim(), affiliation: addForm.affiliation.trim() }).select("id").single();
    if (personError || !person) { setAddSaving(false); toast.error(personError?.message || "Couldn’t add this person."); return; }
    const { error } = await supabase.from("hub_memberships").insert({ event_id: HUB_EVENT_ID, person_id: person.id, roles: addRoles, access_days: [...addDays].sort() });
    if (error) await supabase.from("hub_people").delete().eq("id", person.id);
    setAddSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Person added. Select them and use Invite selected to send their invitation.");
    setAdding(false); setAddForm(blankPerson); setAddRoles(["attendee"]); setAddDays([1, 2, 3, 4]); await onRefresh();
  };

  const [roleFilter, setRoleFilter] = useState("all");
  const [bulkRole, setBulkRole] = useState<string>(HUB_ROLES[0]);
  const [bulkSaving, setBulkSaving] = useState(false);
  const filtered = useMemo(() => rows.filter(({ person, membership }) => {
    const matchesSearch = `${fullName(person)} ${person.email ?? ""} ${person.affiliation}`.toLowerCase().includes(search.toLowerCase());
    return matchesSearch && (roleFilter === "all" || membership.roles.includes(roleFilter)) && (groupFilter === "all" || (groupFilter === "none" ? !membership.workshop_group : membership.workshop_group === groupFilter)) && (status === "all" || membership.account_status === status || membership.invitation_status === status || (status === "visible" && isHubDirectoryVisible({ person, membership })) || (status === "deletion" && Boolean(membership.deletion_requested_at)));
  }), [rows, search, status, roleFilter, groupFilter]);
  const validImportRows = importRows?.filter((row) => !row.error && !row.conflict) ?? [];
  const selectedRows = rows.filter((row) => selected.has(row.membership.id));

  const changeRoleForSelected = async (add: boolean) => {
    const changes = selectedRows.map((row) => ({ id: row.membership.id, roles: nextRoles(row.membership.roles, bulkRole, add) })).filter((change): change is { id: string; roles: string[] } => change.roles !== null);
    const skipped = selectedRows.filter((row) => !add && row.membership.roles.length === 1 && row.membership.roles[0] === bulkRole).length;
    if (!changes.length) { toast.info(skipped ? "Nothing changed: everyone needs at least one type." : "Nothing to change for the selected people."); return; }
    setBulkSaving(true);
    const results = await Promise.all(changes.map((change) => supabase.from("hub_memberships").update({ roles: change.roles }).eq("id", change.id)));
    setBulkSaving(false);
    const failed = results.filter((result) => result.error).length;
    if (failed) toast.error(`${failed} of ${changes.length} could not be updated.`);
    else toast.success(`${changes.length} updated${skipped ? ` · ${skipped} skipped (it was their only type)` : ""}.`);
    await onRefresh();
  };

  const openEdit = (row: AdminParticipant) => {
    setEditing(row); setEditRoles(row.membership.roles); setEditDays(row.membership.access_days.map(Number));
    setEditStatus(row.membership.account_status); setEditGroup(row.membership.workshop_group ?? "none"); setEditFirst(row.person.first_name); setEditLast(row.person.last_name);
    setEditTitle(row.person.title); setEditAffiliation(row.person.affiliation);
  };

  const saveEdit = async () => {
    if (!editing || !editFirst.trim() || !editLast.trim() || !editRoles.length || !editDays.length) { toast.error("Name, at least one role and one access day are required."); return; }
    setSaving(true);
    const [{ error: personError }, { error: membershipError }] = await Promise.all([
      supabase.from("hub_people").update({ first_name: editFirst, last_name: editLast, title: editTitle, affiliation: editAffiliation }).eq("id", editing.person.id),
      supabase.from("hub_memberships").update({ roles: editRoles, access_days: editDays, account_status: editStatus as HubMembership["account_status"], workshop_group: editGroup === "none" ? null : editGroup }).eq("id", editing.membership.id),
    ]);
    setSaving(false);
    if (personError || membershipError) { toast.error(personError?.message || membershipError?.message || "Couldn’t save the participant."); return; }
    toast.success("Participant updated."); setEditing(null); await onRefresh();
  };

  // Only for people who asked to be deleted; the request is checked again in the delete itself.
  const deleteRequested = async () => {
    if (!editing?.membership.deletion_requested_at) return;
    if (!window.confirm(`Delete the Hub record of ${fullName(editing.person) || editing.person.email}? This cannot be undone.`)) return;
    setSaving(true);
    const { data: stillAsked } = await supabase.from("hub_memberships").select("id").eq("id", editing.membership.id).not("deletion_requested_at", "is", null).maybeSingle();
    if (!stillAsked) { setSaving(false); toast.error("They cancelled the request, so nothing was deleted."); setEditing(null); await onRefresh(); return; }
    const { error } = await supabase.from("hub_people").delete().eq("id", editing.person.id);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Hub record deleted."); setEditing(null); await onRefresh();
  };

  const readImport = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 2_000_000) { toast.error("Choose a CSV smaller than 2 MB."); return; }
    const parsed = participantCsvRows(await file.text());
    const withConflicts = parsed.map((row) => {
      const existing = rows.find(({ person }) => person.email?.toLowerCase() === row.email);
      if (!existing || row.error) return row;
      const importedName = `${row.first_name} ${row.last_name}`.trim().toLowerCase();
      const existingName = fullName(existing.person).toLowerCase();
      return importedName && existingName && importedName !== existingName ? { ...row, conflict: `Existing record is ${fullName(existing.person)}. Review this identity conflict; this row will be skipped.` } : row;
    });
    setImportRows(withConflicts);
  };

  const commitImport = async () => {
    if (!validImportRows.length) return;
    setImporting(true);
    let saved = 0;
    for (const row of validImportRows) {
      try {
        const existing = rows.find(({ person }) => person.email?.toLowerCase() === row.email);
        let personId = existing?.person.id;
        if (existing) {
          const patch = existing.person.profile_edited_at ? {} : {
            first_name: row.first_name || existing.person.first_name, last_name: row.last_name || existing.person.last_name,
            title: row.title || existing.person.title, affiliation: row.affiliation || existing.person.affiliation,
            phone: row.phone || existing.person.phone, photo_url: row.photo_url || existing.person.photo_url,
            bio: row.bio || existing.person.bio, linkedin_url: row.linkedin_url || existing.person.linkedin_url,
          };
          if (Object.keys(patch).length) await supabase.from("hub_people").update(patch).eq("id", existing.person.id);
          const roles = [...new Set([...existing.membership.roles, ...row.roles])];
          const access_days = [...new Set([...existing.membership.access_days.map(Number), ...row.access_days])].sort();
          const { error } = await supabase.from("hub_memberships").update({ roles, access_days }).eq("id", existing.membership.id);
          if (error) throw error;
        } else {
          const { data: person, error: personError } = await supabase.from("hub_people").insert({
            email: row.email, first_name: row.first_name, last_name: row.last_name, title: row.title, affiliation: row.affiliation,
            phone: row.phone, photo_url: row.photo_url, bio: row.bio, linkedin_url: row.linkedin_url,
          }).select("id").single();
          if (personError || !person) throw personError;
          personId = person.id;
          const { error } = await supabase.from("hub_memberships").insert({ event_id: HUB_EVENT_ID, person_id: personId, roles: row.roles, access_days: row.access_days });
          if (error) throw error;
        }
        saved += 1;
      } catch { toast.error(`Row ${row.line} could not be imported.`); }
    }
    setImporting(false); setImportRows(null); await onRefresh(); toast.success(`${saved} participant records imported or merged.`);
  };

  const importSpeakers = async () => {
    setImportingSpeakers(true);
    let added = 0;
    for (const speaker of speakerCards) {
      if (rows.some(({ person }) => person.speaker_id === speaker.id)) continue;
      const name = splitFullName(speaker.name);
      const { data: person, error } = await supabase.from("hub_people").insert({
        speaker_id: speaker.id, ...name, title: speaker.role, affiliation: "", photo_url: speaker.image,
        bio: speakerBios[speaker.name]?.bio.join("\n\n") ?? "", public_speaker: true,
      }).select("id").single();
      if (error || !person) continue;
      const { error: membershipError } = await supabase.from("hub_memberships").insert({ event_id: HUB_EVENT_ID, person_id: person.id, roles: ["speaker"], access_days: [1,2,3,4] });
      if (!membershipError) added += 1;
    }
    setImportingSpeakers(false); await onRefresh();
    toast.success(`${added} published speakers added. Existing records were left unchanged.`);
  };

  const invite = async () => {
    if (!selectedRows.length) return;
    if (!window.confirm(`Send or resend secure invitations to ${selectedRows.length} selected participants?`)) return;
    setInviting(true);
    const { data, error } = await supabase.functions.invoke("hub-invite", { body: { membershipIds: selectedRows.map((row) => row.membership.id), redirectTo: `${window.location.origin}/hub`, customMessage } });
    setInviting(false);
    if (error) { toast.error("Invitations could not be sent. Please try again."); return; }
    toast.success(`${data?.sent ?? 0} invitations sent${data?.failed ? `; ${data.failed} failed` : ""}.`);
    setSelected(new Set()); await onRefresh();
  };

  const exportCsv = () => {
    const table = [["Name","Email","Title","Organization","Roles","Access days","Workshop group","Invitation","Account","Directory","Share email","Share phone","Profile completeness"], ...filtered.map(({ person, membership }) => [fullName(person),person.email ?? "",person.title,person.affiliation,membership.roles.join("; "),membership.access_days.join("; "),workshopGroupLabel(membership.workshop_group),membership.invitation_status,membership.account_status,isHubDirectoryVisible({ person, membership }) ? "Visible" : membership.directory_opt_out ? "Opted out" : "Hidden",membership.share_email ? "Yes" : "No",membership.share_phone ? "Yes" : "No",`${profileCompleteness(person)}%`])];
    const csv = table.map((row) => row.map(spreadsheetCell).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "top1000-hub-participants.csv"; anchor.click(); URL.revokeObjectURL(url);
  };

  const stats = {
    invited: rows.filter((row) => row.membership.invitation_status === "sent").length,
    activated: rows.filter((row) => row.membership.account_status === "activated").length,
    visible: rows.filter(isHubDirectoryVisible).length,
  };

  return <Card>
    <CardHeader><div className="flex flex-wrap items-start justify-between gap-4"><div><CardTitle>Hub Participants</CardTitle><p className="mt-1 text-sm text-muted-foreground">{rows.length} records · {stats.invited} invited · {stats.activated} activated · {stats.visible} visible</p></div><div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={() => void onRefresh()}><RefreshCw /> Refresh</Button><Button variant="outline" size="sm" onClick={exportCsv}><Download /> Export</Button></div></div></CardHeader>
    <CardContent className="space-y-5">
      <div className="flex flex-wrap gap-2"><Button size="sm" onClick={() => setAdding(true)}><UserPlus /> Add person</Button><label className="inline-flex"><input type="file" accept=".csv,text/csv" className="hidden" onChange={(event) => void readImport(event.target.files?.[0])} /><span className="inline-flex h-9 cursor-pointer items-center rounded-md border border-input bg-background px-3 text-sm font-medium"><Upload className="mr-2 h-4 w-4" /> Import attendee CSV</span></label><Button variant="outline" size="sm" disabled={importingSpeakers} onClick={() => void importSpeakers()}><UserPlus /> {importingSpeakers ? "Importing…" : "Import published speakers"}</Button></div>
      <p className="text-xs text-muted-foreground">CSV columns: email (required), name or first_name/last_name, title, affiliation, phone, photo_url, bio, linkedin, roles and attendance_days. Separate multiple roles or days with semicolons. Existing user-edited fields are preserved.</p>
      <div className="flex flex-col gap-3 rounded-lg border bg-card p-4"><Label htmlFor="hub-invite-note">Optional invitation note</Label><Textarea id="hub-invite-note" value={customMessage} onChange={(event) => setCustomMessage(event.target.value)} maxLength={1500} placeholder="Add a short personal note to every selected invitation…" /><Button disabled={!selected.size || inviting} onClick={() => void invite()} className="w-fit"><Mail /> {inviting ? "Sending…" : `Invite selected (${selected.size})`}</Button></div>
      <div className="flex flex-col gap-3 sm:flex-row"><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search participants…" aria-label="Search Hub participants" /><Select value={roleFilter} onValueChange={setRoleFilter}><SelectTrigger className="sm:w-48" aria-label="Filter participant type"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All types</SelectItem>{HUB_ROLES.map((role) => <SelectItem key={role} value={role} className="capitalize">{role}</SelectItem>)}</SelectContent></Select><Select value={groupFilter} onValueChange={setGroupFilter}><SelectTrigger className="sm:w-56" aria-label="Filter workshop group"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All workshop groups</SelectItem>{WORKSHOP_GROUPS.map((group) => <SelectItem key={group.id} value={group.id}>{group.label}</SelectItem>)}<SelectItem value="none">No workshop group</SelectItem></SelectContent></Select><Select value={status} onValueChange={setStatus}><SelectTrigger className="sm:w-56" aria-label="Filter participant status"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All statuses</SelectItem><SelectItem value="not_invited">Not invited</SelectItem><SelectItem value="sent">Invited</SelectItem><SelectItem value="failed">Invitation failed</SelectItem><SelectItem value="pending">Pending</SelectItem><SelectItem value="activated">Activated</SelectItem><SelectItem value="deactivated">Deactivated</SelectItem><SelectItem value="visible">Directory visible</SelectItem><SelectItem value="deletion">Asked to delete account</SelectItem></SelectContent></Select></div>
      {selected.size > 0 && <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card p-3 text-sm"><span className="font-medium">{selected.size} selected</span><Select value={bulkRole} onValueChange={setBulkRole}><SelectTrigger className="w-44 capitalize" aria-label="Participant type to change"><SelectValue /></SelectTrigger><SelectContent>{HUB_ROLES.map((role) => <SelectItem key={role} value={role} className="capitalize">{role}</SelectItem>)}</SelectContent></Select><Button size="sm" variant="outline" disabled={bulkSaving} onClick={() => void changeRoleForSelected(true)}>Add type</Button><Button size="sm" variant="outline" disabled={bulkSaving} onClick={() => void changeRoleForSelected(false)}>Remove type</Button></div>}
      <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead><Checkbox aria-label="Select all visible participants" checked={filtered.length > 0 && filtered.every((row) => selected.has(row.membership.id))} onCheckedChange={(checked) => setSelected(checked ? new Set(filtered.map((row) => row.membership.id)) : new Set())} /></TableHead><TableHead>Name</TableHead><TableHead>Roles &amp; days</TableHead><TableHead>Workshop group</TableHead><TableHead>Invitation</TableHead><TableHead>Account</TableHead><TableHead>Directory</TableHead><TableHead>Profile</TableHead><TableHead><span className="sr-only">Edit</span></TableHead></TableRow></TableHeader><TableBody>{filtered.map((row) => <TableRow key={row.membership.id}><TableCell><Checkbox aria-label={`Select ${fullName(row.person) || row.person.email}`} checked={selected.has(row.membership.id)} onCheckedChange={(checked) => setSelected((current) => { const next = new Set(current); if (checked) next.add(row.membership.id); else next.delete(row.membership.id); return next; })} /></TableCell><TableCell><button type="button" className="text-left" onClick={() => openEdit(row)}><p className="font-medium underline decoration-transparent underline-offset-4 hover:decoration-foreground">{fullName(row.person) || "Name needed"}</p><p className="text-sm text-muted-foreground">{row.person.email || "No email — add through CSV before inviting"}</p><p className="text-xs text-muted-foreground">{row.person.affiliation}</p>{row.membership.deletion_requested_at && <p className="mt-1 inline-block rounded-md bg-destructive/10 px-1.5 py-0.5 text-xs font-bold text-destructive">Asked to delete account</p>}</button></TableCell><TableCell><div className="flex flex-wrap gap-1">{row.membership.roles.map((role) => <span key={role} className="rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium capitalize">{role}</span>)}</div><p className="text-xs text-muted-foreground">{row.membership.access_days.map((day) => `D${day}`).join(" · ")}</p></TableCell><TableCell className="whitespace-nowrap text-sm">{workshopGroupLabel(row.membership.workshop_group) || <span className="text-muted-foreground">—</span>}</TableCell><TableCell className="capitalize">{row.membership.invitation_status.replace("_"," ")}</TableCell><TableCell className="capitalize">{row.membership.account_status}</TableCell><TableCell>{row.membership.directory_opt_out ? "Opted out" : isHubDirectoryVisible(row) ? "Visible" : row.membership.account_status !== "activated" ? "Awaiting acceptance" : row.membership.terms_accepted_at === null ? "Onboarding pending" : "Hidden"}</TableCell><TableCell>{profileCompleteness(row.person)}%</TableCell><TableCell><Button size="sm" variant="outline" onClick={() => openEdit(row)} aria-label={`Edit ${fullName(row.person) || row.person.email}`}><Pencil /> Edit</Button></TableCell></TableRow>)}</TableBody></Table></div>
      {!filtered.length && <p className="py-10 text-center text-sm text-muted-foreground">No participants match. Import a CSV or published speakers to get started.</p>}
    </CardContent>

    <Dialog open={Boolean(importRows)} onOpenChange={(open) => { if (!open) setImportRows(null); }}><DialogContent className="max-w-3xl"><DialogHeader><DialogTitle>Review participant import</DialogTitle></DialogHeader>{importRows && <><p className="text-sm text-muted-foreground">{validImportRows.length} valid rows · {importRows.length - validImportRows.length} rows need correction or identity review. Only valid rows will be imported.</p><div className="max-h-80 overflow-auto"><Table><TableHeader><TableRow><TableHead>Row</TableHead><TableHead>Email</TableHead><TableHead>Name</TableHead><TableHead>Result</TableHead></TableRow></TableHeader><TableBody>{importRows.map((row) => <TableRow key={row.line}><TableCell>{row.line}</TableCell><TableCell>{row.email || "—"}</TableCell><TableCell>{row.first_name} {row.last_name}</TableCell><TableCell className={row.error || row.conflict ? "text-destructive" : "text-muted-foreground"}>{row.error || row.conflict || (rows.some(({ person }) => person.email?.toLowerCase() === row.email) ? "Merge roles and days; preserve edited profile" : "New participant")}</TableCell></TableRow>)}</TableBody></Table></div><DialogFooter><Button variant="outline" onClick={() => setImportRows(null)}>Cancel</Button><Button disabled={!validImportRows.length || importing} onClick={() => void commitImport()}>{importing ? "Importing…" : `Import ${validImportRows.length} rows`}</Button></DialogFooter></>}</DialogContent></Dialog>

    <Dialog open={Boolean(editing)} onOpenChange={(open) => { if (!open) setEditing(null); }}><DialogContent><DialogHeader><DialogTitle>Edit participant</DialogTitle></DialogHeader>{editing && <div className="space-y-5"><div className="grid grid-cols-2 gap-3"><div><Label htmlFor="edit-first">First name</Label><Input id="edit-first" value={editFirst} onChange={(event) => setEditFirst(event.target.value)} /></div><div><Label htmlFor="edit-last">Last name</Label><Input id="edit-last" value={editLast} onChange={(event) => setEditLast(event.target.value)} /></div></div><div><Label htmlFor="edit-title">Title</Label><Input id="edit-title" value={editTitle} onChange={(event) => setEditTitle(event.target.value)} /></div><div><Label htmlFor="edit-affiliation">Organization</Label><Input id="edit-affiliation" value={editAffiliation} onChange={(event) => setEditAffiliation(event.target.value)} /></div><div><Label>Participant types</Label><p className="text-xs text-muted-foreground">Choose every type that applies.</p><div className="mt-2 grid grid-cols-2 gap-2">{HUB_ROLES.map((role) => <label key={role} className="flex items-center gap-2 text-sm capitalize"><Checkbox checked={editRoles.includes(role)} onCheckedChange={(checked) => setEditRoles((current) => checked ? [...new Set([...current,role])] : current.filter((item) => item !== role))} />{role}</label>)}</div></div><div><Label>Authorized days</Label><div className="mt-2 flex flex-wrap gap-3">{[1,2,3,4].map((day) => <label key={day} className="flex items-center gap-2 text-sm"><Checkbox checked={editDays.includes(day)} onCheckedChange={(checked) => setEditDays((current) => checked ? [...new Set([...current,day])].sort() : current.filter((item) => item !== day))} />Day {day}</label>)}</div></div><div><Label htmlFor="edit-workshop-group">Workshop group</Label><Select value={editGroup} onValueChange={setEditGroup}><SelectTrigger id="edit-workshop-group"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">No workshop group</SelectItem>{WORKSHOP_GROUPS.map((group) => <SelectItem key={group.id} value={group.id}>{group.label}</SelectItem>)}</SelectContent></Select></div><div><Label htmlFor="edit-account-status">Account status</Label><Select value={editStatus} onValueChange={setEditStatus}><SelectTrigger id="edit-account-status"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="pending">Pending</SelectItem><SelectItem value="activated">Activated</SelectItem><SelectItem value="deactivated">Deactivated — blocks Hub access</SelectItem></SelectContent></Select></div><p className="text-xs text-muted-foreground">Deactivation takes effect immediately for private Hub data, even if an old sign-in link or session still exists.</p><Button disabled={saving} onClick={() => void saveEdit()}>{saving ? "Saving…" : "Save participant"}</Button>{editing.membership.deletion_requested_at && <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3"><p className="text-sm font-medium">This person asked to delete their Hub account.</p><p className="mt-1 text-xs text-muted-foreground">Deleting removes their Hub profile, meeting requests, saved contacts and workshop assignments. It cannot be undone. Their ticket registration is not touched.</p><Button variant="destructive" size="sm" className="mt-3" disabled={saving} onClick={() => void deleteRequested()}>Delete Hub record</Button></div>}</div>}</DialogContent></Dialog>
    <Dialog open={adding} onOpenChange={setAdding}><DialogContent className="max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>Add person</DialogTitle></DialogHeader><div className="space-y-4"><div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="add-first">First name</Label><Input id="add-first" value={addForm.first} maxLength={100} onChange={(event) => setAddForm({ ...addForm, first: event.target.value })} /></div><div><Label htmlFor="add-last">Last name</Label><Input id="add-last" value={addForm.last} maxLength={100} onChange={(event) => setAddForm({ ...addForm, last: event.target.value })} /></div></div><div><Label htmlFor="add-email">Email</Label><Input id="add-email" type="email" value={addForm.email} maxLength={255} onChange={(event) => setAddForm({ ...addForm, email: event.target.value })} /><p className="mt-1 text-xs text-muted-foreground">They sign in to the Hub with this address. No invitation is sent until you invite them.</p></div><div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="add-title">Title (optional)</Label><Input id="add-title" value={addForm.title} maxLength={300} onChange={(event) => setAddForm({ ...addForm, title: event.target.value })} /></div><div><Label htmlFor="add-affiliation">Organization (optional)</Label><Input id="add-affiliation" value={addForm.affiliation} maxLength={300} onChange={(event) => setAddForm({ ...addForm, affiliation: event.target.value })} /></div></div><fieldset><legend className="text-sm font-medium">Types</legend><div className="mt-2 grid gap-2 sm:grid-cols-2">{HUB_ROLES.map((role) => <label key={role} className="flex items-center gap-2 text-sm capitalize"><Checkbox checked={addRoles.includes(role)} onCheckedChange={() => setAddRoles(toggle(addRoles, role))} /> {role}</label>)}</div></fieldset><fieldset><legend className="text-sm font-medium">Access days</legend><div className="mt-2 flex flex-wrap gap-4">{[1, 2, 3, 4].map((day) => <label key={day} className="flex items-center gap-2 text-sm"><Checkbox checked={addDays.includes(day)} onCheckedChange={() => setAddDays(toggle(addDays, day))} /> Day {day}</label>)}</div></fieldset></div><DialogFooter><Button variant="outline" onClick={() => setAdding(false)}>Cancel</Button><Button disabled={addSaving} onClick={() => void addPerson()}>{addSaving ? "Adding…" : "Add person"}</Button></DialogFooter></DialogContent></Dialog>
  </Card>;
}

import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Eye, Loader2, Pencil, Printer, Search, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { speakerCards } from "@/components/top1000/Sections";
import { confirmedSpeakers } from "@/data/agenda2026";
import { HUB_EVENT_ID } from "@/lib/hub";
import { BADGE_TYPES, WORKSHOP_GROUPS, workshopGroupLabel } from "@/lib/hubBadges";
import { BADGE_SOURCES, badgeAddedDate, badgeProblem, badgeSourceLabel, filterBadges, hubCandidates, nameKey, newBadges, sheetCandidates, sortBadges, speakerCandidates, ticketCandidates, type NewSummitBadge, type SummitBadge } from "@/lib/summitBadges";
import { spreadsheetCell } from "@/lib/ticketInvoices";
import { loadTicketRegistrations } from "@/components/admin/TicketRegistrations";
import { BadgeGenerator } from "@/components/admin/BadgeGenerator";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

async function loadBadges(): Promise<SummitBadge[]> {
  const rows: SummitBadge[] = [];
  for (let start = 0; ; start += 1000) {
    const { data, error } = await supabase.from("summit_badges_2026").select("*").order("id").range(start, start + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) return sortBadges(rows);
  }
}

// Everyone who should have a badge, read fresh from tickets, the Hub, the speaker list and the workshop sheet.
async function loadCandidates() {
  const [registrations, people, memberships] = await Promise.all([
    loadTicketRegistrations(),
    supabase.from("hub_people").select("id, first_name, last_name, email, title, affiliation, speaker_id"),
    supabase.from("hub_memberships").select("person_id, roles, account_status, workshop_group").eq("event_id", HUB_EVENT_ID),
  ]);
  if (people.error) throw people.error;
  if (memberships.error) throw memberships.error;
  const participants = (memberships.data ?? []).flatMap((membership) => {
    const person = (people.data ?? []).find((candidate) => candidate.id === membership.person_id);
    return person ? [{ person, membership }] : [];
  });
  return [...hubCandidates(participants), ...ticketCandidates(registrations), ...speakerCandidates(speakerCards, confirmedSpeakers().map((speaker) => speaker.name)), ...sheetCandidates()];
}

type Draft = { id: string | null; first_name: string; last_name: string; organization: string; title: string; badge_type: string; workshop_group: string; email: string; excluded: boolean };
const blankDraft: Draft = { id: null, first_name: "", last_name: "", organization: "", title: "", badge_type: "Attendee", workshop_group: "none", email: "", excluded: false };

/** The badges to produce: one editable line per person. Edits stay on the badge; tickets and Hub profiles are untouched. Printing lives in BadgeGenerator. */
export function Badges() {
  const queryClient = useQueryClient();
  const badges = useQuery({ queryKey: ["summit-badges"], queryFn: loadBadges, refetchInterval: 30_000, refetchOnMount: "always" });
  const candidates = useQuery({ queryKey: ["summit-badge-candidates"], queryFn: loadCandidates, refetchInterval: 30_000, refetchOnMount: "always" });
  const [params, setParams] = useSearchParams();
  const search = params.get("badge_q") ?? "";
  const group = params.get("badge_group") ?? "all";
  const type = params.get("badge_type") ?? "all";
  const source = params.get("badge_source") ?? "all";
  const addedSince = params.get("badge_added_since") ?? "";
  const showRemoved = params.get("badge_removed") === "1";
  const setParam = (key: string, value: string) => setParams((current) => {
    const next = new URLSearchParams(current);
    if (value && value !== "all") next.set(key, value); else next.delete(key);
    return next;
  }, { replace: true });
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);
  const [generator, setGenerator] = useState<{ startId: string | null } | null>(null);

  const all = useMemo(() => badges.data ?? [], [badges.data]);
  const rows = useMemo(() => all.filter((row) => !row.excluded), [all]);
  const removed = all.length - rows.length;
  const missing = useMemo(() => (badges.data && candidates.data ? newBadges(candidates.data, badges.data) : []), [badges.data, candidates.data]);
  const types = useMemo(() => [...new Set([...BADGE_TYPES, ...all.map((row) => row.badge_type)])], [all]);
  const usedTypes = useMemo(() => [...new Set(rows.map((row) => row.badge_type))].sort(), [rows]);
  const shown = filterBadges(showRemoved ? all.filter((row) => row.excluded) : rows, search, group, type, source, addedSince);
  const printable = useMemo(() => shown.filter((row) => !row.excluded), [shown]);
  const counts = [...WORKSHOP_GROUPS.map((item) => ({ id: item.id as string, label: item.label, count: rows.filter((row) => row.workshop_group === item.id).length })), { id: "none", label: "No group", count: rows.filter((row) => !row.workshop_group).length }];
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["summit-badges"] });

  const addMissing = async () => {
    setAdding(true);
    const { error } = await supabase.from("summit_badges_2026").insert(missing);
    setAdding(false);
    if (error) { toast.error(`Couldn’t add them: ${error.message}`); return; }
    toast.success(`${missing.length} ${missing.length === 1 ? "person" : "people"} added to the badges list.`);
    await refresh();
  };

  const save = async (next: Draft) => {
    const problem = badgeProblem(next);
    if (problem) { toast.error(problem); return; }
    const fields = {
      first_name: next.first_name.trim(), last_name: next.last_name.trim(), organization: next.organization.trim(), title: next.title.trim(),
      badge_type: next.badge_type.trim(), workshop_group: next.workshop_group === "none" ? null : next.workshop_group, email: next.email.trim().toLowerCase(),
      excluded: next.excluded, edited_at: new Date().toISOString(),
    };
    setSaving(true);
    const added: NewSummitBadge = { ...fields, sources: ["manual"], source_keys: [nameKey(`${fields.first_name} ${fields.last_name}`), ...(fields.email ? [`email:${fields.email}`] : [])] };
    const { error } = next.id ? await supabase.from("summit_badges_2026").update(fields).eq("id", next.id) : await supabase.from("summit_badges_2026").insert({ ...added, edited_at: fields.edited_at });
    setSaving(false);
    if (error) { toast.error(`Couldn’t save this badge: ${error.message}`); return; }
    toast.success(next.id ? "Badge saved." : "Badge added.");
    setDraft(null);
    // A badge added by hand must be visible straight away, so the search and filters that could hide it are cleared.
    if (!next.id) setParams((current) => {
      const cleared = new URLSearchParams(current);
      ["badge_q", "badge_group", "badge_type", "badge_source", "badge_removed", "badge_added_since"].forEach((key) => cleared.delete(key));
      return cleared;
    }, { replace: true });
    await refresh();
  };

  const exportCsv = () => {
    const table = [["First name", "Last name", "Organization", "Title", "Category", "Workshop group", "Email", "From"], ...shown.map((row) => [row.first_name, row.last_name, row.organization.replace(/\s*\n\s*/g, " "), row.title, row.badge_type, workshopGroupLabel(row.workshop_group), row.email, row.sources.map(badgeSourceLabel).join("; ")])];
    const csv = "\uFEFF" + table.map((line) => line.map(spreadsheetCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "top1000-badges.csv"; anchor.click(); URL.revokeObjectURL(url);
  };

  if (badges.isLoading) return <div className="flex justify-center py-16"><Loader2 className="animate-spin" /></div>;
  if (badges.error) return <p className="py-8 text-center text-sm text-destructive">Couldn’t load the badges list. Reload the page to try again.</p>;

  const field = (key: "first_name" | "last_name" | "organization" | "title" | "email", label: string, inputType = "text") => <div className="space-y-1.5">
    <Label htmlFor={`badge-${key}`}>{label}</Label>
    <Input id={`badge-${key}`} type={inputType} value={draft?.[key] ?? ""} onChange={(event) => setDraft((current) => current && { ...current, [key]: event.target.value })} />
  </div>;

  return <Card>
    <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
      <div><CardTitle>Badges ({rows.length})</CardTitle><p className="mt-1 max-w-2xl text-sm text-muted-foreground">One badge per person, merged from tickets, the Hub, the speaker list and the workshop sheet. Changes you make here apply to the badge only — tickets and Hub profiles stay as they are.</p></div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => setDraft(blankDraft)}><UserPlus /> Add a badge</Button>
        <Button size="sm" onClick={() => setGenerator({ startId: null })}><Printer /> Badge generator</Button>
        <Button size="sm" variant="outline" disabled={!shown.length} onClick={exportCsv}><Download /> Export list (.csv)</Button>
      </div>
    </CardHeader>
    <CardContent className="space-y-5">
      <p className="text-xs text-muted-foreground">New ticket and Hub sign-ups are checked automatically every 30 seconds while this page is open. New people appear below until you add their badges.</p>
      {candidates.error && <p role="alert" className="rounded-md border border-border bg-muted px-4 py-3 text-sm">Couldn’t check tickets and the Hub for new people. Reload the page to try again.</p>}
      {missing.length > 0 && <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-muted px-4 py-3 text-sm">
        <p><span className="font-semibold">{missing.length} {missing.length === 1 ? "person is" : "people are"} new to the badges list:</span> {missing.slice(0, 5).map((badge) => `${badge.first_name} ${badge.last_name}`.trim()).join(", ")}{missing.length > 5 ? ` and ${missing.length - 5} more` : ""}.</p>
        <Button size="sm" disabled={adding} onClick={addMissing}>{adding ? <Loader2 className="animate-spin" /> : <UserPlus />} Add {missing.length === 1 ? "this person" : `all ${missing.length}`}</Button>
      </div>}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Workshop group">
        <Button size="sm" variant={group === "all" ? "default" : "outline"} aria-pressed={group === "all"} onClick={() => setParam("badge_group", "all")}>All · {rows.length}</Button>
        {counts.map((item) => <Button key={item.id} size="sm" variant={group === item.id ? "default" : "outline"} aria-pressed={group === item.id} onClick={() => setParam("badge_group", item.id)}>{item.label} · {item.count}</Button>)}
      </div>
      <div className="flex flex-col gap-3 lg:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" aria-label="Search badges by name, organization or email" placeholder="Search by name, organization or email" className="pl-9" value={search} onChange={(event) => setParam("badge_q", event.target.value)} />
        </div>
        <Select value={type} onValueChange={(value) => setParam("badge_type", value)}><SelectTrigger className="lg:w-44" aria-label="Filter by category"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All categories</SelectItem>{usedTypes.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select>
        <Select value={source} onValueChange={(value) => setParam("badge_source", value)}><SelectTrigger className="lg:w-44" aria-label="Filter by where the person came from"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">From anywhere</SelectItem>{BADGE_SOURCES.map((item) => <SelectItem key={item.id} value={item.id}>{item.label}</SelectItem>)}</SelectContent></Select>
        {removed > 0 && <Button variant={showRemoved ? "default" : "outline"} aria-pressed={showRemoved} onClick={() => setParam("badge_removed", showRemoved ? "" : "1")}>Removed · {removed}</Button>}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="badge-added-since">Added on or after</Label>
          <Input id="badge-added-since" type="date" className="w-44" value={addedSince} onChange={(event) => setParam("badge_added_since", event.target.value)} />
        </div>
        <Button variant="outline" aria-pressed={addedSince === badgeAddedDate(new Date().toISOString())} onClick={() => setParam("badge_added_since", badgeAddedDate(new Date().toISOString()))}>Added today</Button>
        {addedSince && <Button variant="ghost" onClick={() => setParam("badge_added_since", "")}>Clear date</Button>}
        <p className="pb-2 text-xs text-muted-foreground">Pacific time. Uses the date the badge was added, not last edited.</p>
      </div>
      {shown.length ? <div className="overflow-x-auto"><Table>
        <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Organization</TableHead><TableHead>Category</TableHead><TableHead>Workshop group</TableHead><TableHead>From</TableHead><TableHead>Added (Pacific)</TableHead><TableHead className="text-right">Badge</TableHead></TableRow></TableHeader>
        <TableBody>{shown.map((row) => { const name = `${row.first_name} ${row.last_name}`.trim(); return <TableRow key={row.id}>
          <TableCell className="font-medium">{name || "Name needed"}{row.edited_at && <p className="text-xs font-normal text-muted-foreground">Edited</p>}</TableCell>
          <TableCell className="max-w-xs text-sm">{row.organization || <span className="text-muted-foreground">—</span>}{row.title && <p className="text-xs text-muted-foreground">{row.title}</p>}</TableCell>
          <TableCell><Badge variant="secondary">{row.badge_type}</Badge></TableCell>
          <TableCell className="whitespace-nowrap text-sm">{row.workshop_group ? <Badge variant="outline">{workshopGroupLabel(row.workshop_group)}</Badge> : <span className="text-muted-foreground">—</span>}</TableCell>
          <TableCell className="text-xs text-muted-foreground">{row.sources.map(badgeSourceLabel).join(", ")}</TableCell>
          <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{row.created_at ? <time dateTime={row.created_at}>{new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(row.created_at))}</time> : "—"}</TableCell>
          <TableCell className="whitespace-nowrap text-right">{!row.excluded && <Button size="sm" variant="ghost" className="mr-1" aria-label={`Preview badge for ${name}`} onClick={() => setGenerator({ startId: row.id })}><Eye /> Preview</Button>}<Button size="sm" variant="outline" aria-label={`Edit badge for ${name}`} onClick={() => setDraft({ id: row.id, first_name: row.first_name, last_name: row.last_name, organization: row.organization, title: row.title, badge_type: row.badge_type, workshop_group: row.workshop_group ?? "none", email: row.email, excluded: row.excluded })}><Pencil /> Edit</Button></TableCell>
        </TableRow>; })}</TableBody>
      </Table></div> : <p className="py-8 text-center text-sm text-muted-foreground">{all.length ? "No badges match these filters." : "The badges list is empty."}</p>}
      <p className="text-xs text-muted-foreground">Showing {shown.length} of {showRemoved ? removed : rows.length}. The export and the badge generator use the badges shown.</p>
    </CardContent>

    <BadgeGenerator badges={printable} startId={generator?.startId ?? null} open={generator !== null} onOpenChange={(open) => { if (!open) setGenerator(null); }} />
    <Dialog open={!!draft} onOpenChange={(open) => { if (!open) setDraft(null); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{draft?.id ? "Edit badge" : "Add a badge"}</DialogTitle><DialogDescription>This changes the badge only. The person’s ticket and Hub profile are not changed.</DialogDescription></DialogHeader>
        {draft && <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); void save(draft); }}>
          <div className="grid gap-4 sm:grid-cols-2">{field("first_name", "First name")}{field("last_name", "Last name")}</div>
          <div className="space-y-1.5">
            <Label htmlFor="badge-organization">Organization</Label>
            <Textarea id="badge-organization" rows={2} className="min-h-0" aria-describedby="badge-organization-hint" value={draft?.organization ?? ""} onChange={(event) => setDraft((current) => current && { ...current, organization: event.target.value })} />
            <p id="badge-organization-hint" className="text-xs text-muted-foreground">Press Enter to choose where the name breaks on the printed badge.</p>
          </div>
          {field("title", "Title")}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5"><Label htmlFor="badge-type">Category</Label><Input id="badge-type" list="badge-type-options" value={draft.badge_type} onChange={(event) => setDraft({ ...draft, badge_type: event.target.value })} /><datalist id="badge-type-options">{types.map((item) => <option key={item} value={item} />)}</datalist></div>
            <div className="space-y-1.5"><Label htmlFor="badge-group">Workshop group</Label><Select value={draft.workshop_group} onValueChange={(value) => setDraft({ ...draft, workshop_group: value })}><SelectTrigger id="badge-group"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">No group</SelectItem>{WORKSHOP_GROUPS.map((item) => <SelectItem key={item.id} value={item.id}>{item.label}</SelectItem>)}</SelectContent></Select></div>
          </div>
          {field("email", "Email", "email")}
          <DialogFooter className="gap-2 sm:justify-between">
            {draft.id ? <Button type="button" variant="ghost" disabled={saving} onClick={() => void save({ ...draft, excluded: !draft.excluded })}>{draft.excluded ? "Put back on the list" : "Remove from badges"}</Button> : <span />}
            <div className="flex gap-2"><Button type="button" variant="outline" onClick={() => setDraft(null)}>Cancel</Button><Button type="submit" disabled={saving}>{saving && <Loader2 className="animate-spin" />} Save</Button></div>
          </DialogFooter>
        </form>}
      </DialogContent>
    </Dialog>
  </Card>;
}

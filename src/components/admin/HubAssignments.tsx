import { useMemo, useState } from "react";
import { Download, Plus, Trash2, Upload, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { fullName, type HubAssignment, type HubWorkshopBlock, type HubWorkshopGroup } from "@/lib/hub";
import { assignmentCsvRows, type AssignmentCsvRow } from "@/lib/hubCsv";
import { spreadsheetCell } from "@/lib/ticketInvoices";
import type { AdminParticipant } from "@/components/admin/HubParticipants";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { WorkshopGroupLists } from "@/components/admin/WorkshopGroupLists";

export function HubAssignments({ participants, blocks, groups, assignments, onRefresh }: {
  participants: AdminParticipant[]; blocks: HubWorkshopBlock[]; groups: HubWorkshopGroup[]; assignments: HubAssignment[]; onRefresh: () => Promise<void>;
}) {
  const [blockId, setBlockId] = useState(blocks[0]?.id ?? "");
  const activeBlockId = blocks.some((block) => block.id === blockId) ? blockId : blocks[0]?.id ?? "";
  const block = blocks.find((candidate) => candidate.id === activeBlockId);
  const blockGroups = groups.filter((group) => group.block_id === activeBlockId);
  const blockAssignments = assignments.filter((assignment) => assignment.block_id === activeBlockId);
  const eligible = participants.filter(({ membership }) => membership.account_status !== "deactivated" && block && membership.access_days.includes(block.day_number));
  const [personId, setPersonId] = useState("");
  const [groupId, setGroupId] = useState("");
  const [creating, setCreating] = useState(false);
  const [newGroup, setNewGroup] = useState({ key: "", title: "", room: "", facilitator: "", capacity: "", resources: "" });
  const [importRows, setImportRows] = useState<AssignmentCsvRow[] | null>(null);
  const [importing, setImporting] = useState(false);

  const counts = useMemo(() => Object.fromEntries(blockGroups.map((group) => [group.id, blockAssignments.filter((assignment) => assignment.group_id === group.id).length])), [blockGroups, blockAssignments]);
  const assignedIds = new Set(blockAssignments.map((assignment) => assignment.person_id));
  const unassigned = eligible.filter(({ person }) => !assignedIds.has(person.id));

  const assign = async (targetPerson = personId, targetGroup = groupId) => {
    if (!block || !targetPerson || !targetGroup) { toast.error("Choose a participant and group."); return; }
    const { error } = await supabase.rpc("hub_assign_participant", { p_block_id: block.id, p_group_id: targetGroup, p_person_id: targetPerson, p_override_capacity: false });
    if (error) { toast.error(error.message); return; }
    toast.success("Workshop assignment saved. The participant’s agenda is updated."); setPersonId(""); setGroupId(""); await onRefresh();
  };

  const remove = async (id: string) => {
    if (!window.confirm("Remove this workshop assignment?")) return;
    const { error } = await supabase.rpc("hub_remove_assignment", { p_assignment_id: id });
    if (error) { toast.error(error.message); return; }
    await onRefresh(); toast.success("Assignment removed.");
  };

  const createGroup = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!block || !newGroup.key.trim() || !newGroup.title.trim()) { toast.error("Group key and title are required."); return; }
    const { error } = await supabase.from("hub_workshop_groups").insert({ block_id: block.id, group_key: newGroup.key.trim(), title: newGroup.title.trim(), room: newGroup.room.trim(), facilitator: newGroup.facilitator.trim(), capacity: newGroup.capacity ? Number(newGroup.capacity) : null, resources_url: newGroup.resources.trim() });
    if (error) { toast.error(error.message); return; }
    setCreating(false); setNewGroup({ key: "", title: "", room: "", facilitator: "", capacity: "", resources: "" }); await onRefresh(); toast.success("Workshop group created.");
  };

  const readImport = async (file?: File) => {
    if (!file) return;
    const parsed = assignmentCsvRows(await file.text());
    setImportRows(parsed.map((row) => {
      if (row.error) return row;
      const person = participants.find(({ person }) => person.email?.toLowerCase() === row.email || person.id === row.email);
      const targetBlock = blocks.find((candidate) => candidate.block_key === row.block_key);
      const group = groups.find((candidate) => candidate.block_id === targetBlock?.id && candidate.group_key.toLowerCase() === row.group_key.toLowerCase());
      if (!person) return { ...row, error: "Unknown participant." };
      if (!targetBlock || !group) return { ...row, error: "Unknown block or group." };
      if (!person.membership.access_days.includes(targetBlock.day_number) || person.membership.account_status === "deactivated") return { ...row, error: "Participant is not eligible for this day." };
      if (group.capacity && (assignments.filter((assignment) => assignment.group_id === group.id).length >= group.capacity)) return { ...row, error: "Group is at capacity; assign manually to review an override." };
      return row;
    }));
  };

  const commitImport = async () => {
    if (!importRows) return;
    setImporting(true);
    let saved = 0;
    for (const row of importRows.filter((candidate) => !candidate.error)) {
      const person = participants.find(({ person }) => person.email?.toLowerCase() === row.email || person.id === row.email)?.person;
      const targetBlock = blocks.find((candidate) => candidate.block_key === row.block_key);
      const group = groups.find((candidate) => candidate.block_id === targetBlock?.id && candidate.group_key.toLowerCase() === row.group_key.toLowerCase());
      if (!person || !targetBlock || !group) continue;
      const { error } = await supabase.rpc("hub_assign_participant", { p_block_id: targetBlock.id, p_group_id: group.id, p_person_id: person.id, p_override_capacity: false });
      if (error) toast.error(`Row ${row.line}: ${error.message}`); else saved += 1;
    }
    setImporting(false); setImportRows(null); await onRefresh(); toast.success(`${saved} assignments saved.`);
  };

  const exportRoster = () => {
    const table = [["Participant","Email","Block","Group","Room","Facilitator"], ...blockAssignments.map((assignment) => { const person = participants.find(({ person }) => person.id === assignment.person_id)?.person; const group = groups.find((candidate) => candidate.id === assignment.group_id); return [person ? fullName(person) : "Unknown",person?.email ?? "",block?.block_key ?? "",group?.title ?? "",group?.room ?? "",group?.facilitator ?? ""]; })];
    const csv = table.map((row) => row.map(spreadsheetCell).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); const anchor = document.createElement("a"); anchor.href = url; anchor.download = `${block?.block_key || "workshop"}-roster.csv`; anchor.click(); URL.revokeObjectURL(url);
  };

  return <Card><CardHeader><div className="flex flex-wrap items-center justify-between gap-3"><div><CardTitle>Workshop Groups &amp; Assignments</CardTitle><p className="mt-1 text-sm text-muted-foreground">One active assignment per participant and block. Changes appear on My Agenda immediately.</p></div><div className="flex gap-2"><label><input type="file" accept=".csv,text/csv" className="hidden" onChange={(event) => void readImport(event.target.files?.[0])} /><span className="inline-flex h-9 cursor-pointer items-center rounded-md border bg-background px-3 text-sm font-medium"><Upload className="mr-2 h-4 w-4" /> Import CSV</span></label><Button variant="outline" size="sm" onClick={exportRoster}><Download /> Export roster</Button></div></div></CardHeader><CardContent className="space-y-6">
    <WorkshopGroupLists blocks={blocks} groups={groups} participants={participants} />
    <div className="grid gap-3 sm:grid-cols-2"><div><Label htmlFor="assignment-block">Workshop block</Label><Select value={activeBlockId} onValueChange={setBlockId}><SelectTrigger id="assignment-block"><SelectValue /></SelectTrigger><SelectContent>{blocks.map((item) => <SelectItem key={item.id} value={item.id}>Day {item.day_number} · {item.block_key} · {item.time_label}</SelectItem>)}</SelectContent></Select></div><div className="flex items-end"><Button variant="outline" onClick={() => setCreating(true)} disabled={!block}><Plus /> Add group</Button></div></div>
    <p className="text-xs text-muted-foreground">Assignment CSV columns: email, block_id (for example D2-WORKSHOP-2A), group_id (for example B). Unknown people, groups, access violations, duplicates and full groups are rejected before import.</p>
    <div className="grid gap-3 sm:grid-cols-3">{blockGroups.map((group) => <div key={group.id} className={`rounded-lg border p-4 ${group.capacity && (counts[group.id] ?? 0) >= group.capacity ? "border-destructive" : ""}`}><p className="font-medium">{group.group_key} · {group.title}</p><p className="mt-2 text-2xl font-semibold">{counts[group.id] ?? 0}<span className="text-sm font-normal text-muted-foreground">{group.capacity ? ` / ${group.capacity}` : " assigned"}</span></p><p className="mt-1 text-xs text-muted-foreground">{group.room || "Room not set"}{group.facilitator ? ` · ${group.facilitator}` : ""}</p></div>)}</div>
    <div className="rounded-lg border bg-muted/30 p-4"><div className="flex items-center gap-2"><Users className="h-4 w-4" /><p className="font-medium">{unassigned.length} eligible participants unassigned in this block</p></div><div className="mt-4 grid gap-3 md:grid-cols-[1fr_1fr_auto]"><Select value={personId} onValueChange={setPersonId}><SelectTrigger aria-label="Participant to assign"><SelectValue placeholder="Choose participant" /></SelectTrigger><SelectContent>{eligible.map(({ person }) => <SelectItem key={person.id} value={person.id}>{fullName(person) || person.email}</SelectItem>)}</SelectContent></Select><Select value={groupId} onValueChange={setGroupId}><SelectTrigger aria-label="Workshop group"><SelectValue placeholder="Choose group" /></SelectTrigger><SelectContent>{blockGroups.map((group) => <SelectItem key={group.id} value={group.id}>{group.group_key} · {group.title} ({counts[group.id] ?? 0}{group.capacity ? `/${group.capacity}` : ""})</SelectItem>)}</SelectContent></Select><Button onClick={() => void assign()} disabled={!personId || !groupId}>Assign</Button></div></div>
    <Table><TableHeader><TableRow><TableHead>Participant</TableHead><TableHead>Assigned group</TableHead><TableHead>Move to</TableHead><TableHead /></TableRow></TableHeader><TableBody>{blockAssignments.map((assignment) => { const person = participants.find(({ person }) => person.id === assignment.person_id)?.person; return <TableRow key={assignment.id}><TableCell><p className="font-medium">{person ? fullName(person) : "Unknown"}</p><p className="text-xs text-muted-foreground">{person?.email}</p></TableCell><TableCell>{groups.find((group) => group.id === assignment.group_id)?.title}</TableCell><TableCell><Select value={assignment.group_id} onValueChange={(value) => void assign(assignment.person_id, value)}><SelectTrigger aria-label={`Move ${person ? fullName(person) : "participant"}`}><SelectValue /></SelectTrigger><SelectContent>{blockGroups.map((group) => <SelectItem key={group.id} value={group.id}>{group.group_key} · {group.title}</SelectItem>)}</SelectContent></Select></TableCell><TableCell><Button variant="ghost" size="icon" aria-label={`Remove assignment for ${person ? fullName(person) : "participant"}`} onClick={() => void remove(assignment.id)}><Trash2 /></Button></TableCell></TableRow>; })}</TableBody></Table>
    {!blockAssignments.length && <p className="py-8 text-center text-sm text-muted-foreground">No assignments in this block yet.</p>}
  </CardContent>
  <Dialog open={creating} onOpenChange={setCreating}><DialogContent><DialogHeader><DialogTitle>Add workshop group</DialogTitle></DialogHeader><form onSubmit={createGroup} className="space-y-4"><div className="grid grid-cols-3 gap-3"><div><Label htmlFor="group-key">Key</Label><Input id="group-key" value={newGroup.key} onChange={(event) => setNewGroup({ ...newGroup, key: event.target.value })} placeholder="D" required /></div><div className="col-span-2"><Label htmlFor="group-title">Title</Label><Input id="group-title" value={newGroup.title} onChange={(event) => setNewGroup({ ...newGroup, title: event.target.value })} required /></div></div><div><Label htmlFor="group-room">Room</Label><Input id="group-room" value={newGroup.room} onChange={(event) => setNewGroup({ ...newGroup, room: event.target.value })} /></div><div><Label htmlFor="group-facilitator">Facilitator</Label><Input id="group-facilitator" value={newGroup.facilitator} onChange={(event) => setNewGroup({ ...newGroup, facilitator: event.target.value })} /></div><div><Label htmlFor="group-capacity">Capacity (optional)</Label><Input id="group-capacity" type="number" min="1" value={newGroup.capacity} onChange={(event) => setNewGroup({ ...newGroup, capacity: event.target.value })} /></div><div><Label htmlFor="group-resources">Preparation materials URL</Label><Input id="group-resources" type="url" value={newGroup.resources} onChange={(event) => setNewGroup({ ...newGroup, resources: event.target.value })} /></div><Button type="submit">Create group</Button></form></DialogContent></Dialog>
  <Dialog open={Boolean(importRows)} onOpenChange={(open) => { if (!open) setImportRows(null); }}><DialogContent className="max-w-3xl"><DialogHeader><DialogTitle>Review assignment import</DialogTitle></DialogHeader><div className="max-h-80 overflow-auto"><Table><TableHeader><TableRow><TableHead>Row</TableHead><TableHead>Participant</TableHead><TableHead>Block</TableHead><TableHead>Group</TableHead><TableHead>Validation</TableHead></TableRow></TableHeader><TableBody>{importRows?.map((row) => <TableRow key={row.line}><TableCell>{row.line}</TableCell><TableCell>{row.email}</TableCell><TableCell>{row.block_key}</TableCell><TableCell>{row.group_key}</TableCell><TableCell className={row.error ? "text-destructive" : "text-muted-foreground"}>{row.error || "Ready"}</TableCell></TableRow>)}</TableBody></Table></div><DialogFooter><Button variant="outline" onClick={() => setImportRows(null)}>Cancel</Button><Button disabled={importing || !importRows?.some((row) => !row.error)} onClick={() => void commitImport()}>{importing ? "Importing…" : "Import valid assignments"}</Button></DialogFooter></DialogContent></Dialog>
  </Card>;
}

import { Fragment, useRef, useState, type ReactNode } from "react";
import { closestCenter, DndContext, PointerSensor, useDraggable, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Download, GripVertical, Loader2, Plus, RefreshCw, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { HUB_EVENT_ID } from "@/lib/hub";
import { feedbackCounts, reorderStartups, startupFeedbackCsv, type FeedbackAuthor, type HubStartup, type StartupFeedback as Note } from "@/lib/hubStartups";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { parseStartupImport, startupTemplateCsv, type StartupImportRow } from "@/lib/startupImport";

const PAGE = 1000;
/** Reads every row, a page at a time, so the list and the export are never cut short. */
async function readAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const { data, error } = await page(rows.length, rows.length + PAGE - 1);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length === 0) return rows;
  }
}
const QUERY_KEY = ["admin-startup-feedback"];
const when = (value: string) => new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
type Field = "name" | "presenters" | "summary";

function DraggableStartupRow({ startup, disabled, first, last, move, children }: { startup: HubStartup; disabled: boolean; first: boolean; last: boolean; move: (direction: -1 | 1) => void; children: ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging, transform } = useDraggable({ id: startup.id, disabled });
  const { setNodeRef: setDropRef, isOver } = useDroppable({ id: startup.id, disabled });
  const label = startup.name || `Startup ${startup.position}`;
  return <TableRow ref={node => { setNodeRef(node); setDropRef(node); }} className={isOver ? "bg-muted outline outline-2 outline-primary" : ""} style={{ opacity: isDragging ? 0.5 : 1, transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined }}>
    <TableCell><div className="flex items-center gap-1">
      <Button ref={setActivatorNodeRef} size="icon" variant="ghost" disabled={disabled} {...attributes} {...listeners} aria-label={`Drag ${label} to reorder`} className="touch-none cursor-grab active:cursor-grabbing"><GripVertical /></Button>
      <div className="flex flex-col">
        <Button size="icon" variant="ghost" className="h-6 w-6" disabled={disabled || first} aria-label={`Move ${label} up`} onClick={() => move(-1)}><ArrowUp className="h-3 w-3" /></Button>
        <Button size="icon" variant="ghost" className="h-6 w-6" disabled={disabled || last} aria-label={`Move ${label} down`} onClick={() => move(1)}><ArrowDown className="h-3 w-3" /></Button>
      </div>
    </div></TableCell>{children}
  </TableRow>;
}

/** Organizer-only: edit the startups participants can give feedback on, read every note and export them. */
export function StartupFeedback() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const [startups, notes, authors] = await Promise.all([
        readAll<HubStartup>((from, to) => supabase.from("hub_startups").select("id,position,name,presenters,summary").eq("event_id", HUB_EVENT_ID).order("position").range(from, to)),
        readAll<Note>((from, to) => supabase.from("hub_startup_feedback").select("id,startup_id,person_id,feedback,updated_at").order("id").range(from, to)),
        readAll<FeedbackAuthor>((from, to) => supabase.from("hub_people").select("id,first_name,last_name,title,affiliation,email").order("id").range(from, to)),
      ]);
      return { startups, notes, authors };
    },
  });
  const [expanded, setExpanded] = useState<string | null>(null);
  const [includeNames, setIncludeNames] = useState(true);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const [importRows, setImportRows] = useState<StartupImportRow[]>([]);
  const [importError, setImportError] = useState("");
  const [importFile, setImportFile] = useState("");
  const [pendingOrder, setPendingOrder] = useState<HubStartup[] | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const startups = pendingOrder ?? data?.startups ?? [];
  const notes = (data?.notes ?? []).filter((note) => startups.some((startup) => startup.id === note.startup_id));
  const counts = feedbackCounts(notes);
  const authorById = new Map((data?.authors ?? []).map((author) => [author.id, author]));
  const named = startups.filter((startup) => startup.name.trim()).length;
  const reload = () => queryClient.invalidateQueries({ queryKey: QUERY_KEY });
  const moveStartup = async (movingId: string, targetId: string) => {
    if (busy || isFetching || pendingOrder) return;
    const next = reorderStartups(startups, movingId, targetId);
    if (next === startups) return;
    setBusy(true); setPendingOrder(next);
    try {
      const { error } = await supabase.rpc("hub_reorder_startups", { p_event_id: HUB_EVENT_ID, p_ordered_ids: next.map(row => row.id), p_expected_ids: startups.map(row => row.id) });
      if (error) throw error;
      await Promise.all([reload(), queryClient.invalidateQueries({ queryKey: ["hub-startups"] })]);
      toast.success("Startup order saved. Feedback kept with each startup.");
    } catch {
      toast.error("Couldn’t save the order. Refresh and try again; your feedback is unchanged.");
      await reload();
    } finally { setPendingOrder(null); setBusy(false); }
  };
  const downloadTemplate = () => {
    const url = URL.createObjectURL(new Blob([startupTemplateCsv()], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "top1000-startups-template.csv"; anchor.click(); URL.revokeObjectURL(url);
  };
  const previewFile = async (file: File) => {
    setImportRows([]); setImportError(""); setImportFile(file.name);
    setBusy(true);
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error("Choose a CSV file smaller than 2 MB.");
      setImportRows(parseStartupImport(await file.text()));
    } catch (error) { setImportError(error instanceof Error ? error.message : "Couldn’t read that file. Please try again."); }
    finally { setBusy(false); }
  };
  const importStartups = async () => {
    setBusy(true); setImportError("");
    try {
      const fresh = await refetch();
      if (fresh.isError || !fresh.data) throw new Error("Couldn’t check the current startups. Nothing was imported. Try again.");
      const existing = new Map(fresh.data.startups.map(startup => [startup.position, startup]));
      const payload = importRows.map(row => ({ ...row, event_id: HUB_EVENT_ID, ...(existing.has(row.position) ? { id: existing.get(row.position)!.id } : {}) }));
      const { error } = await supabase.from("hub_startups").upsert(payload, { onConflict: "event_id,position", defaultToNull: false });
      if (error) throw new Error("Couldn’t import the startups. Nothing was saved. Please try again.");
      toast.success(`${importRows.length} startups imported. Existing feedback kept.`);
      setImportRows([]); setImportFile("");
      await reload();
    } catch (error) { setImportError(error instanceof Error ? error.message : "Couldn’t import the startups. Please try again."); }
    finally { setBusy(false); }
  };

  const saveField = async (startup: HubStartup, field: Field, value: string) => {
    const next = value.trim();
    if (next === startup[field]) return;
    if (field === "name" && !next && counts.get(startup.id) && !window.confirm("Clearing the name hides this startup from participants. Its feedback is kept. Continue?")) { await reload(); return; }
    const { error } = await supabase.from("hub_startups").update({ [field]: next }).eq("id", startup.id);
    if (error) toast.error("Couldn’t save that change. Please try again."); else toast.success(`Startup ${startup.position} saved.`);
    await reload();
  };
  const add = async () => {
    setBusy(true);
    const position = Math.max(0, ...startups.map((startup) => startup.position)) + 1;
    const { error } = await supabase.from("hub_startups").insert({ event_id: HUB_EVENT_ID, position });
    setBusy(false);
    if (error) toast.error("Couldn’t add a startup. Please try again.");
    await reload();
  };
  const remove = async (startup: HubStartup) => {
    if (!window.confirm(`Remove startup ${startup.position}${startup.name ? ` (${startup.name})` : ""}?`)) return;
    const { error } = await supabase.from("hub_startups").delete().eq("id", startup.id);
    if (error) toast.error("Couldn’t remove it. A startup that already has feedback can’t be removed.");
    await reload();
  };
  const exportCsv = async () => {
    setBusy(true);
    const fresh = await refetch();
    setBusy(false);
    if (fresh.isError || !fresh.data) { toast.error("Couldn’t read the feedback, so nothing was exported. Please try again."); return; }
    const url = URL.createObjectURL(new Blob([startupFeedbackCsv(fresh.data.startups, fresh.data.notes, fresh.data.authors, includeNames)], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "top1000-startup-feedback.csv"; anchor.click(); URL.revokeObjectURL(url);
  };

  return <Card>
    <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
      <CardTitle>Startup feedback ({named} of {startups.length} named, {notes.length} {notes.length === 1 ? "note" : "notes"})</CardTitle>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2"><Checkbox id="startup-export-names" checked={includeNames} onCheckedChange={(checked) => setIncludeNames(checked === true)} /><Label htmlFor="startup-export-names" className="text-sm font-normal">Include who wrote it</Label></div>
        <Button size="sm" variant="outline" disabled={busy || !notes.length} onClick={() => void exportCsv()}><Download /> Export feedback (.csv)</Button>
        <Button size="sm" variant="outline" disabled={busy || isFetching} onClick={() => void refetch()}><RefreshCw /> Refresh</Button>
      </div>
    </CardHeader>
    <CardContent className="space-y-5">
      <p className="text-sm text-muted-foreground">A startup appears in the Hub as soon as it has a name; empty slots stay hidden. Changes save when you leave a field. Each participant can leave one note per startup and edit it later. Only admins can read the notes, and participants are told their feedback is passed on to the startup with their name.</p>
      <section aria-label="Import startups" className="space-y-3 rounded-lg border p-4">
        <h3 className="font-medium">Import startups from a spreadsheet</h3>
        <p className="text-sm text-muted-foreground">Download the 40-slot template, fill in startup names and optional presenters and summaries, then save as CSV and upload. No. matches an existing slot: filled rows replace its details, including blank optional fields, but keep all feedback. Empty rows are skipped. Review before confirming.</p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={downloadTemplate}><Download /> Download CSV template</Button>
          <Button size="sm" variant="outline" disabled={busy || !data} onClick={() => fileInput.current?.click()}><Upload /> Upload startups CSV</Button>
          <input ref={fileInput} type="file" accept=".csv,text/csv" aria-label="Startup CSV file" className="sr-only" disabled={busy || !data} onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void previewFile(file); }} />
        </div>
        {importError && <p role="alert" className="text-sm text-destructive">{importError}</p>}
        {importRows.length > 0 && <div className="space-y-3">
          <p className="text-sm font-medium">Preview: {importFile} · {importRows.length} startups · {importRows.filter(row => startups.some(startup => startup.position === row.position)).length} existing slots to update</p>
          <div className="max-h-80 overflow-auto"><Table>
            <TableHeader><TableRow><TableHead>No.</TableHead><TableHead>Startup name</TableHead><TableHead>Presenters</TableHead><TableHead>Short summary</TableHead><TableHead>Action</TableHead></TableRow></TableHeader>
            <TableBody>{importRows.map(row => <TableRow key={row.position}><TableCell>{row.position}</TableCell><TableCell>{row.name}</TableCell><TableCell>{row.presenters}</TableCell><TableCell className="whitespace-pre-line">{row.summary}</TableCell><TableCell>{startups.some(startup => startup.position === row.position) ? "Update slot" : "Add slot"}</TableCell></TableRow>)}</TableBody>
          </Table></div>
          <div className="flex gap-2"><Button size="sm" disabled={busy} onClick={() => void importStartups()}>{busy ? <Loader2 className="animate-spin" /> : <Upload />} Confirm import ({importRows.length})</Button><Button size="sm" variant="outline" disabled={busy} onClick={() => { setImportRows([]); setImportFile(""); setImportError(""); }}>Cancel import</Button></div>
        </div>}
      </section>
      {isLoading && <div className="flex justify-center py-10" role="status"><Loader2 className="animate-spin" /></div>}
      {isError && <p className="py-8 text-center text-sm text-destructive">Startup feedback could not be loaded. Use Refresh to try again.</p>}
      {data && <><p className="text-sm text-muted-foreground">Drag the grip beside a startup to rearrange the list, or use the up/down buttons. Order saves automatically and is also used in the Hub. No. follows the new order; use the current numbers for future CSV updates. Feedback stays with its startup.</p>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={({ active, over }) => { if (over) void moveStartup(String(active.id), String(over.id)); }}>
      <div className="overflow-x-auto"><Table aria-label="Startup order">
        <TableHeader><TableRow><TableHead className="w-24">Order</TableHead><TableHead className="w-12">No.</TableHead><TableHead className="min-w-[200px]">Startup name</TableHead><TableHead className="min-w-[200px]">Presenters</TableHead><TableHead className="min-w-[260px]">Short summary</TableHead><TableHead>Feedback</TableHead><TableHead className="w-10" /></TableRow></TableHeader>
        <TableBody>{startups.map((startup, index) => {
          const count = counts.get(startup.id) ?? 0;
          const isOpen = expanded === startup.id;
          const label = startup.name || `Startup ${startup.position}`;
          return <Fragment key={startup.id}>
            <DraggableStartupRow startup={startup} disabled={busy || isFetching} first={index === 0} last={index === startups.length - 1} move={direction => void moveStartup(startup.id, startups[index + direction].id)}>
              <TableCell className="font-medium">{startup.position}</TableCell>
              <TableCell><Input key={startup.name} disabled={busy} aria-label={`Name of startup ${startup.position}`} defaultValue={startup.name} maxLength={200} placeholder="Not named yet" onBlur={(event) => void saveField(startup, "name", event.target.value)} /></TableCell>
              <TableCell><Input key={startup.presenters} disabled={busy} aria-label={`Presenters of startup ${startup.position}`} defaultValue={startup.presenters} maxLength={500} onBlur={(event) => void saveField(startup, "presenters", event.target.value)} /></TableCell>
              <TableCell><Textarea key={startup.summary} disabled={busy} aria-label={`Summary of startup ${startup.position}`} defaultValue={startup.summary} maxLength={2000} rows={1} className="min-h-10" onBlur={(event) => void saveField(startup, "summary", event.target.value)} /></TableCell>
              <TableCell>{count > 0 ? <Button size="sm" variant="ghost" aria-expanded={isOpen} onClick={() => setExpanded(isOpen ? null : startup.id)}>{isOpen ? <ChevronDown /> : <ChevronRight />} {count} {count === 1 ? "note" : "notes"}</Button> : <span className="px-3 text-sm text-muted-foreground">None yet</span>}</TableCell>
              <TableCell>{count === 0 && <Button size="icon" variant="ghost" disabled={busy} aria-label={`Remove ${label}`} title="Remove" onClick={() => void remove(startup)}><Trash2 /></Button>}</TableCell>
            </DraggableStartupRow>
            {isOpen && <TableRow className="bg-muted/40 hover:bg-muted/40"><TableCell /><TableCell /><TableCell colSpan={5}><ul className="space-y-4 py-2" aria-label={`Feedback for ${label}`}>{notes.filter((note) => note.startup_id === startup.id).sort((a, b) => a.updated_at.localeCompare(b.updated_at)).map((note) => {
              const author = authorById.get(note.person_id);
              return <li key={note.id}>
                <p className="text-sm font-medium">{author ? `${author.first_name} ${author.last_name}`.trim() : "Unknown participant"}<span className="font-normal text-muted-foreground">{author && [author.title, author.affiliation].filter(Boolean).length ? ` · ${[author.title, author.affiliation].filter(Boolean).join(", ")}` : ""} · {when(note.updated_at)}</span></p>
                <p className="mt-1 whitespace-pre-line text-sm">{note.feedback}</p>
              </li>;
            })}</ul></TableCell></TableRow>}
          </Fragment>;
        })}</TableBody>
      </Table></div></DndContext></>}
      {data && <Button size="sm" variant="outline" disabled={busy} onClick={() => void add()}><Plus /> Add startup</Button>}
    </CardContent>
  </Card>;
}

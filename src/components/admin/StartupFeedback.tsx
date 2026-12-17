import { Fragment, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, ChevronRight, Download, Loader2, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { HUB_EVENT_ID } from "@/lib/hub";
import { feedbackCounts, startupFeedbackCsv, type FeedbackAuthor, type HubStartup, type StartupFeedback as Note } from "@/lib/hubStartups";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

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

  const startups = data?.startups ?? [];
  const notes = (data?.notes ?? []).filter((note) => startups.some((startup) => startup.id === note.startup_id));
  const counts = feedbackCounts(notes);
  const authorById = new Map((data?.authors ?? []).map((author) => [author.id, author]));
  const named = startups.filter((startup) => startup.name.trim()).length;
  const reload = () => queryClient.invalidateQueries({ queryKey: QUERY_KEY });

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
        <Button size="sm" variant="outline" disabled={isFetching} onClick={() => void refetch()}><RefreshCw /> Refresh</Button>
      </div>
    </CardHeader>
    <CardContent className="space-y-5">
      <p className="text-sm text-muted-foreground">A startup appears in the Hub as soon as it has a name; empty slots stay hidden. Changes save when you leave a field. Each participant can leave one note per startup and edit it later. Only admins can read the notes, and participants are told their feedback is passed on to the startup with their name.</p>
      {isLoading && <div className="flex justify-center py-10" role="status"><Loader2 className="animate-spin" /></div>}
      {isError && <p className="py-8 text-center text-sm text-destructive">Startup feedback could not be loaded. Use Refresh to try again.</p>}
      {data && <div className="overflow-x-auto"><Table>
        <TableHeader><TableRow><TableHead className="w-12">No.</TableHead><TableHead className="min-w-[200px]">Startup name</TableHead><TableHead className="min-w-[200px]">Presenters</TableHead><TableHead className="min-w-[260px]">Short summary</TableHead><TableHead>Feedback</TableHead><TableHead className="w-10" /></TableRow></TableHeader>
        <TableBody>{startups.map((startup) => {
          const count = counts.get(startup.id) ?? 0;
          const isOpen = expanded === startup.id;
          const label = startup.name || `Startup ${startup.position}`;
          return <Fragment key={startup.id}>
            <TableRow>
              <TableCell className="font-medium">{startup.position}</TableCell>
              <TableCell><Input key={startup.name} aria-label={`Name of startup ${startup.position}`} defaultValue={startup.name} maxLength={200} placeholder="Not named yet" onBlur={(event) => void saveField(startup, "name", event.target.value)} /></TableCell>
              <TableCell><Input key={startup.presenters} aria-label={`Presenters of startup ${startup.position}`} defaultValue={startup.presenters} maxLength={500} onBlur={(event) => void saveField(startup, "presenters", event.target.value)} /></TableCell>
              <TableCell><Textarea key={startup.summary} aria-label={`Summary of startup ${startup.position}`} defaultValue={startup.summary} maxLength={2000} rows={1} className="min-h-10" onBlur={(event) => void saveField(startup, "summary", event.target.value)} /></TableCell>
              <TableCell>{count > 0 ? <Button size="sm" variant="ghost" aria-expanded={isOpen} onClick={() => setExpanded(isOpen ? null : startup.id)}>{isOpen ? <ChevronDown /> : <ChevronRight />} {count} {count === 1 ? "note" : "notes"}</Button> : <span className="px-3 text-sm text-muted-foreground">None yet</span>}</TableCell>
              <TableCell>{count === 0 && <Button size="icon" variant="ghost" aria-label={`Remove ${label}`} title="Remove" onClick={() => void remove(startup)}><Trash2 /></Button>}</TableCell>
            </TableRow>
            {isOpen && <TableRow className="bg-muted/40 hover:bg-muted/40"><TableCell /><TableCell colSpan={5}><ul className="space-y-4 py-2" aria-label={`Feedback for ${label}`}>{notes.filter((note) => note.startup_id === startup.id).sort((a, b) => a.updated_at.localeCompare(b.updated_at)).map((note) => {
              const author = authorById.get(note.person_id);
              return <li key={note.id}>
                <p className="text-sm font-medium">{author ? `${author.first_name} ${author.last_name}`.trim() : "Unknown participant"}<span className="font-normal text-muted-foreground">{author && [author.title, author.affiliation].filter(Boolean).length ? ` · ${[author.title, author.affiliation].filter(Boolean).join(", ")}` : ""} · {when(note.updated_at)}</span></p>
                <p className="mt-1 whitespace-pre-line text-sm">{note.feedback}</p>
              </li>;
            })}</ul></TableCell></TableRow>}
          </Fragment>;
        })}</TableBody>
      </Table></div>}
      {data && <Button size="sm" variant="outline" disabled={busy} onClick={() => void add()}><Plus /> Add startup</Button>}
    </CardContent>
  </Card>;
}

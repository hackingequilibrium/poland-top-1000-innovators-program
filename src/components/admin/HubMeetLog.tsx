import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Loader2, RefreshCw, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { HUB_EVENT_SLUG } from "@/lib/hub";
import { emailLabel, filterMeetLog, noticeLabel, type MeetLogRow, type MeetLogState } from "@/lib/hubMeetLog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const STATES: { id: MeetLogState; label: string }[] = [{ id: "all", label: "All" }, { id: "waiting", label: "Waiting" }, { id: "matched", label: "Both agreed" }];
const when = (value: string) => new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
const toneClass = { ok: "text-foreground", waiting: "text-muted-foreground", problem: "font-medium text-destructive" };

/** Organizer view of meeting requests between participants; it never shows the private note or a "Not now". */
export function HubMeetLog() {
  const [rows, setRows] = useState<MeetLogRow[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [params, setParams] = useSearchParams();
  const search = params.get("meet_q") ?? "";
  const state = (STATES.find((item) => item.id === params.get("meet_state"))?.id ?? "all") as MeetLogState;
  const setParam = (key: string, value: string) => setParams((current) => {
    const next = new URLSearchParams(current);
    if (value) next.set(key, value); else next.delete(key);
    return next;
  }, { replace: true });

  const load = useCallback(async () => {
    setStatus("loading");
    const { data, error } = await supabase.rpc("hub_admin_meet_log", { p_event_slug: HUB_EVENT_SLUG });
    if (error) { setStatus("error"); return; }
    setRows(data ?? []); setStatus("ready");
  }, []);
  useEffect(() => { void load(); }, [load]);

  const shown = filterMeetLog(rows, search, state);
  const agreed = rows.filter((row) => row.state === "matched").length;

  return <Card>
    <CardHeader className="flex-row items-center justify-between space-y-0">
      <CardTitle>Meetings ({rows.length} {rows.length === 1 ? "request" : "requests"}, {agreed} agreed)</CardTitle>
      <Button size="sm" variant="outline" disabled={status === "loading"} onClick={() => void load()}><RefreshCw /> Refresh</Button>
    </CardHeader>
    <CardContent className="space-y-5">
      <p className="text-sm text-muted-foreground">Who asked to meet whom in the Hub, and what happened after both agreed. Notes people add to a request stay private, and a request someone set aside with “Not now” shows as waiting, the same as in the Hub.</p>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" aria-label="Search by participant name" placeholder="Search by participant name" className="pl-9" value={search} onChange={(event) => setParam("meet_q", event.target.value)} />
        </div>
        <div className="flex gap-2" role="group" aria-label="Show">
          {STATES.map((item) => <Button key={item.id} size="sm" variant={state === item.id ? "default" : "outline"} aria-pressed={state === item.id} onClick={() => setParam("meet_state", item.id === "all" ? "" : item.id)}>{item.label}</Button>)}
        </div>
      </div>
      {status === "loading" && <div className="flex justify-center py-10" role="status"><Loader2 className="animate-spin" /></div>}
      {status === "error" && <p className="py-8 text-center text-sm text-destructive">The meetings log could not be loaded. Use Refresh to try again.</p>}
      {status === "ready" && (shown.length ? <div className="overflow-x-auto"><Table>
        <TableHeader><TableRow><TableHead>Asked by</TableHead><TableHead>To meet</TableHead><TableHead>Asked</TableHead><TableHead>Status</TableHead><TableHead>Notice in Updates</TableHead><TableHead>Match email</TableHead></TableRow></TableHeader>
        <TableBody>{shown.map((row) => {
          const matched = row.state === "matched";
          const people = [{ name: row.from_name, read: row.from_notice_read, email: row.from_email_status }, { name: row.to_name, read: row.to_notice_read, email: row.to_email_status }];
          return <TableRow key={row.request_id}>
            <TableCell className="font-medium">{row.from_name}</TableCell>
            <TableCell className="font-medium">{row.to_name}</TableCell>
            <TableCell className="whitespace-nowrap text-sm">{when(row.created_at)}</TableCell>
            <TableCell>{matched ? <><Badge>Both agreed</Badge>{row.matched_at && <p className="mt-1 whitespace-nowrap text-xs text-muted-foreground">{when(row.matched_at)}</p>}</> : <Badge variant="outline">Waiting</Badge>}</TableCell>
            <TableCell className="text-sm">{matched ? people.map((person) => <p key={person.name} className={person.read ? toneClass.ok : toneClass.waiting}>{person.name}: {noticeLabel(person.read)}</p>) : <span className="text-muted-foreground">—</span>}</TableCell>
            <TableCell className="text-sm">{matched ? people.map((person) => { const email = emailLabel(person.email); return <p key={person.name} className={toneClass[email.tone]}>{person.name}: {email.label}</p>; }) : <span className="text-muted-foreground">—</span>}</TableCell>
          </TableRow>;
        })}</TableBody>
      </Table></div> : <p className="py-8 text-center text-sm text-muted-foreground">{rows.length ? "No requests match this search." : "No one has sent a meeting request yet."}</p>)}
    </CardContent>
  </Card>;
}

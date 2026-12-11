import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { Download, Search } from "lucide-react";
import { badgeRows, filterBadges, WORKSHOP_GROUPS, workshopGroupLabel } from "@/lib/hubBadges";
import { spreadsheetCell } from "@/lib/ticketInvoices";
import type { AdminParticipant } from "@/components/admin/HubParticipants";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

/** The list of badges to produce: one line per participant. The badge design itself is not part of this list. */
export function HubBadges({ participants }: { participants: AdminParticipant[] }) {
  const [params, setParams] = useSearchParams();
  const search = params.get("badge_q") ?? "";
  const group = params.get("badge_group") ?? "all";
  const type = params.get("badge_type") ?? "all";
  const setParam = (key: string, value: string) => setParams((current) => {
    const next = new URLSearchParams(current);
    if (value && value !== "all") next.set(key, value); else next.delete(key);
    return next;
  }, { replace: true });

  const rows = useMemo(() => badgeRows(participants), [participants]);
  const types = useMemo(() => [...new Set(rows.map((row) => row.type))].sort(), [rows]);
  const shown = filterBadges(rows, search, group, type);
  const counts = [...WORKSHOP_GROUPS.map((item) => ({ id: item.id as string, label: item.label, count: rows.filter((row) => row.group === item.id).length })), { id: "none", label: "No group", count: rows.filter((row) => !row.group).length }];

  const exportCsv = () => {
    const table = [["First name", "Last name", "Organization", "Title", "Type", "Workshop group", "Email"], ...shown.map((row) => [row.firstName, row.lastName, row.organization, row.title, row.type, workshopGroupLabel(row.group), row.email])];
    const csv = "\uFEFF" + table.map((line) => line.map(spreadsheetCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "top1000-badges.csv"; anchor.click(); URL.revokeObjectURL(url);
  };

  return <Card>
    <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
      <div><CardTitle>Badges ({rows.length})</CardTitle><p className="mt-1 text-sm text-muted-foreground">One badge per Hub participant, with the name, organization, type and workshop group to print. Deactivated people are left out.</p></div>
      <Button size="sm" variant="outline" disabled={!shown.length} onClick={exportCsv}><Download /> Export list (.csv)</Button>
    </CardHeader>
    <CardContent className="space-y-5">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Workshop group">
        <Button size="sm" variant={group === "all" ? "default" : "outline"} aria-pressed={group === "all"} onClick={() => setParam("badge_group", "all")}>All · {rows.length}</Button>
        {counts.map((item) => <Button key={item.id} size="sm" variant={group === item.id ? "default" : "outline"} aria-pressed={group === item.id} onClick={() => setParam("badge_group", item.id)}>{item.label} · {item.count}</Button>)}
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" aria-label="Search badges by name or organization" placeholder="Search by name or organization" className="pl-9" value={search} onChange={(event) => setParam("badge_q", event.target.value)} />
        </div>
        <Select value={type} onValueChange={(value) => setParam("badge_type", value)}><SelectTrigger className="sm:w-48" aria-label="Filter badge type"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All types</SelectItem>{types.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select>
      </div>
      {shown.length ? <div className="overflow-x-auto"><Table>
        <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Organization</TableHead><TableHead>Type</TableHead><TableHead>Workshop group</TableHead></TableRow></TableHeader>
        <TableBody>{shown.map((row) => <TableRow key={row.id}>
          <TableCell className="font-medium">{row.name || "Name needed"}</TableCell>
          <TableCell className="text-sm">{row.organization || <span className="text-muted-foreground">—</span>}{row.title && <p className="text-xs text-muted-foreground">{row.title}</p>}</TableCell>
          <TableCell><Badge variant="secondary">{row.type}</Badge></TableCell>
          <TableCell className="whitespace-nowrap text-sm">{row.group ? <Badge variant="outline">{workshopGroupLabel(row.group)}</Badge> : <span className="text-muted-foreground">—</span>}</TableCell>
        </TableRow>)}</TableBody>
      </Table></div> : <p className="py-8 text-center text-sm text-muted-foreground">No badges match these filters.</p>}
      <p className="text-xs text-muted-foreground">Showing {shown.length} of {rows.length}. The export contains the badges shown.</p>
    </CardContent>
  </Card>;
}

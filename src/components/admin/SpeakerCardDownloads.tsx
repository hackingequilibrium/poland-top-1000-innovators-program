import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { spreadsheetCell } from "@/lib/ticketInvoices";
import { cardDownloadStats } from "@/lib/cardDownloadStats";

type Row = {
  id: string;
  name: string;
  organization: string;
  headline: string;
  page: string;
  from_speaker_list: boolean;
  created_at: string;
};

const PAGE_LABELS: Record<string, string> = {
  "/speaker-card": "With speaker list",
  "/speaker-card-2": "Without speaker list",
  "/my-card": "My Summit card",
};

const when = (iso: string) => new Date(iso).toLocaleString();

export function SpeakerCardDownloads() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const all: Row[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase
        .from("speaker_card_downloads")
        .select("*")
        .order("created_at", { ascending: false })
        .range(from, from + 999);
      if (error) {
        console.error("Failed to load speaker image downloads:", error);
        toast.error("Couldn't load the speaker image downloads.");
        break;
      }
      all.push(...(data as Row[]));
      if (!data || data.length < 1000) break;
    }
    setRows(all);
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const stats = useMemo(() => cardDownloadStats(rows), [rows]);

  const remove = async (id: string) => {
    if (!window.confirm("Delete this entry?")) return;
    const { error } = await supabase.from("speaker_card_downloads").delete().eq("id", id);
    if (error) { toast.error("Couldn't delete the entry."); return; }
    setRows((current) => current.filter((r) => r.id !== id));
  };

  const exportCsv = () => {
    const table = [
      ["Name", "Organization", "Headline", "Page", "Picked from speaker list", "Downloaded at"],
      ...rows.map((r) => [r.name, r.organization, r.headline, r.page, r.from_speaker_list ? "Yes" : "No", when(r.created_at)]),
    ];
    const csv = table.map((row) => row.map(spreadsheetCell).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "speaker-image-downloads.csv"; a.click(); URL.revokeObjectURL(url);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle>Speaker Image Downloads</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            {stats.downloads} recorded downloads · {stats.names} distinct entered names across all card pages.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            My Summit card (/my-card): {stats.myCardDownloads} recorded downloads · {stats.myCardNames} distinct entered names.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}><RefreshCw /> Refresh</Button>
          <Button variant="outline" size="sm" onClick={exportCsv} disabled={loading || rows.length === 0}><Download /> Export CSV</Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
        ) : rows.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">No images have been downloaded yet.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Organization</TableHead>
                <TableHead>Headline</TableHead>
                <TableHead>Page</TableHead>
                <TableHead>Downloaded</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.name}</TableCell>
                  <TableCell>{r.organization || "—"}</TableCell>
                  <TableCell>{r.headline || "—"}</TableCell>
                  <TableCell>{PAGE_LABELS[r.page] ?? r.page}</TableCell>
                  <TableCell className="whitespace-nowrap">{when(r.created_at)}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" aria-label={`Delete entry for ${r.name}`} onClick={() => void remove(r.id)}><Trash2 className="h-4 w-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

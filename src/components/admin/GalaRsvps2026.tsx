import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Copy, Download, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { galaResponseStatus, galaSharedRsvpUrl } from "@/lib/galaRsvp";
import { spreadsheetCell } from "@/lib/ticketInvoices";

type SharedLink = { id: string; label: string; token: string; created_at: string };
type SharedRsvp = { id: string; link_id: string; full_name: string; email: string; attending: boolean; submitted_at: string };
type PersonalRsvp = { speaker_name: string; attending: boolean | null; dietary_requirements: string; responded_at: string | null };

const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : "");

export function GalaRsvps2026() {
  const [links, setLinks] = useState<SharedLink[]>([]);
  const [shared, setShared] = useState<SharedRsvp[]>([]);
  const [personal, setPersonal] = useState<PersonalRsvp[]>([]);
  const [loading, setLoading] = useState(true);
  const [label, setLabel] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [l, s, p] = await Promise.all([
        supabase.from("gala_shared_links_2026").select("*").order("created_at"),
        supabase.from("gala_shared_rsvps_2026").select("*").order("submitted_at", { ascending: false }),
        supabase.from("speaker_gala_rsvps_2026").select("speaker_name, attending, dietary_requirements, responded_at"),
      ]);
      if (l.error || s.error || p.error) throw l.error ?? s.error ?? p.error;
      setLinks(l.data); setShared(s.data); setPersonal(p.data);
    } catch { toast.error("Couldn't load Gala Dinner RSVPs. Please try again."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    const name = label.trim();
    if (!name || name.length > 200) { toast.error("Please enter a label (up to 200 characters)."); return; }
    setCreating(true);
    const { error } = await supabase.from("gala_shared_links_2026").insert({ label: name });
    setCreating(false);
    if (error) { toast.error("Couldn't create the link."); return; }
    setLabel(""); toast.success("Shared RSVP link created"); void load();
  };

  const copy = async (token: string) => {
    try { await navigator.clipboard.writeText(galaSharedRsvpUrl(token)); toast.success("Link copied"); }
    catch { toast.error("Couldn't copy the link."); }
  };

  const labelOf = (id: string) => links.find((l) => l.id === id)?.label ?? "";
  const attendingCount = personal.filter((r) => r.attending === true).length + shared.filter((r) => r.attending).length;
  const declinedCount = personal.filter((r) => r.attending === false).length + shared.filter((r) => !r.attending).length;
  const awaitingCount = personal.filter((r) => r.attending === null).length;

  const exportCsv = () => {
    const rows = [["Name", "Email", "Source", "RSVP", "Dietary requirements", "Submitted"]];
    personal.forEach((r) => rows.push([r.speaker_name, "", "Personal invitation", galaResponseStatus(r), r.dietary_requirements, fmt(r.responded_at)]));
    shared.forEach((r) => rows.push([r.full_name, r.email, `Shared link: ${labelOf(r.link_id)}`, r.attending ? "Attending" : "Not attending", "", fmt(r.submitted_at)]));
    const csv = rows.map((row) => row.map(spreadsheetCell).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "gala-dinner-rsvps-2026.csv"; a.click(); URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <CardTitle>Gala Dinner RSVPs 2026</CardTitle>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}><RefreshCw className={loading ? "animate-spin motion-reduce:animate-none" : ""} /> Refresh</Button>
            <Button variant="outline" size="sm" onClick={exportCsv} disabled={loading}><Download /> Export CSV</Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border p-4"><p className="text-sm text-muted-foreground">Attending</p><p className="text-2xl font-semibold">{attendingCount}</p></div>
            <div className="rounded-lg border p-4"><p className="text-sm text-muted-foreground">Not attending</p><p className="text-2xl font-semibold">{declinedCount}</p></div>
            <div className="rounded-lg border p-4"><p className="text-sm text-muted-foreground">Awaiting (personal links)</p><p className="text-2xl font-semibold">{awaitingCount}</p></div>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Counts include personal speaker invitations and shared-link replies.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-lg">Shared RSVP links</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={create} className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-1"><Label htmlFor="shared-link-label">Internal label</Label><Input id="shared-link-label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="UC Berkeley Speakers" maxLength={200} /></div>
            <Button type="submit" disabled={creating}>{creating && <Loader2 className="animate-spin" />}Create link</Button>
          </form>
          {links.length === 0 ? <p className="text-sm text-muted-foreground">No shared links yet.</p> : (
            <ul className="divide-y rounded-lg border">
              {links.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                  <div><p className="font-medium">{l.label}</p><p className="text-xs text-muted-foreground">{shared.filter((r) => r.link_id === l.id).length} replies · created {fmt(l.created_at)}</p></div>
                  <Button variant="outline" size="sm" onClick={() => void copy(l.token)}><Copy /> Copy link</Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-lg">Shared-link replies</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          {shared.length === 0 ? <p className="text-sm text-muted-foreground">No replies yet.</p> : (
            <table className="w-full text-sm">
              <thead><tr className="border-b text-left text-muted-foreground"><th className="p-2">Name</th><th className="p-2">Email</th><th className="p-2">Source</th><th className="p-2">RSVP</th><th className="p-2">Submitted</th></tr></thead>
              <tbody>{shared.map((r) => (
                <tr key={r.id} className="border-b last:border-0"><td className="p-2">{r.full_name}</td><td className="p-2">{r.email}</td><td className="p-2">{labelOf(r.link_id)}</td><td className="p-2">{r.attending ? "Attending" : "Not attending"}</td><td className="p-2 whitespace-nowrap">{fmt(r.submitted_at)}</td></tr>
              ))}</tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

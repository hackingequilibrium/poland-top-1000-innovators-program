import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { Loader2, Plus, Printer, Search, Trash2, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { SEATS_PER_TABLE, byGuestName, chunk, labelOrder, moveGuest, rectorsToOffer, remainingParticipants, seatingList, seatsOf, type SeatTarget, type SeatingGuest, type SeatingTable } from "@/lib/galaSeating";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type BadgeRow = { id: string; first_name: string; last_name: string; organization: string; title: string; excluded: boolean };
type Seating = { tables: SeatingTable[]; guests: SeatingGuest[]; badges: BadgeRow[] };
const KEY = ["gala-seating-2026"];
const GUEST_FIELDS = "id, badge_id, name, organization, table_id, seat";

async function loadSeating(): Promise<Seating> {
  const [tables, guests, badges] = await Promise.all([
    supabase.from("gala_seating_tables_2026").select("id, number").order("number"),
    supabase.from("gala_seating_guests_2026").select(GUEST_FIELDS).order("name"),
    supabase.from("summit_badges_2026").select("id, first_name, last_name, organization, title, excluded").order("last_name"),
  ]);
  const error = tables.error ?? guests.error ?? badges.error;
  if (error) throw error;
  return { tables: tables.data ?? [], guests: guests.data ?? [], badges: badges.data ?? [] };
}
const badgeName = (badge: BadgeRow) => `${badge.first_name} ${badge.last_name}`.trim();
const fromBadge = (badge: BadgeRow) => ({ badge_id: badge.id, name: badgeName(badge), organization: badge.organization.replace(/\s*\n\s*/g, " ") });

// A round table drawn as a circle with ten places around it. Used on screen (with drop targets) and in print.
const TABLE_W = 430, TABLE_H = 380, SEAT_W = 94, SEAT_H = 38;
const seatPosition = (index: number) => {
  const angle = (index / SEATS_PER_TABLE) * 2 * Math.PI - Math.PI / 2;
  return { left: TABLE_W / 2 + Math.cos(angle) * 164 - SEAT_W / 2, top: TABLE_H / 2 + Math.sin(angle) * 142 - SEAT_H / 2 };
};
function RoundTable({ centre, renderSeat }: { centre: React.ReactNode; renderSeat: (index: number) => React.ReactNode }) {
  return <div className="relative shrink-0" style={{ width: TABLE_W, height: TABLE_H }}>
    <div className="absolute" style={{ left: TABLE_W / 2 - 78, top: TABLE_H / 2 - 78, width: 156, height: 156 }}>{centre}</div>
    {Array.from({ length: SEATS_PER_TABLE }, (_, index) => <div key={index} className="absolute" style={{ ...seatPosition(index), width: SEAT_W, height: SEAT_H }}>{renderSeat(index)}</div>)}
  </div>;
}
const chipClass = "flex h-full w-full items-center justify-center rounded-md border border-border bg-card px-1.5 text-center text-[11px] font-medium leading-tight text-foreground shadow-sm";
const NameLines = ({ name }: { name: string }) => <span className="line-clamp-2 break-words">{name}</span>;

function GuestChip({ guest, onRemove }: { guest: SeatingGuest; onRemove?: () => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: guest.id });
  return <div ref={setNodeRef} {...listeners} {...attributes} title={[guest.name, guest.organization].filter(Boolean).join(" · ")} aria-label={`${guest.name}, drag to a seat`} data-guest={guest.name}
    className={`${chipClass} relative cursor-grab touch-none select-none hover:border-foreground/40 ${isDragging ? "opacity-30" : ""}`}>
    <NameLines name={guest.name} />
    {onRemove && <button type="button" aria-label={`Remove ${guest.name} from the VIP list`} onPointerDown={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()} onClick={onRemove}
      className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:text-destructive"><X className="h-3 w-3" /></button>}
  </div>;
}
function Seat({ tableId, number, index, guest }: { tableId: string; number: number; index: number; guest: SeatingGuest | null }) {
  const { setNodeRef, isOver } = useDroppable({ id: `seat:${tableId}:${index + 1}` });
  return <div ref={setNodeRef} data-seat={`${number}-${index + 1}`} className={`h-full w-full rounded-md ${isOver ? "ring-2 ring-[#C70828] ring-offset-1" : ""}`}>
    {guest ? <GuestChip guest={guest} /> : <div className="flex h-full w-full items-center justify-center rounded-md border border-dashed border-border text-[11px] text-muted-foreground">Seat {index + 1}</div>}
  </div>;
}
function TableCentre({ table, seated, onRemove }: { table: SeatingTable; seated: number; onRemove: () => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: `table:${table.id}` });
  return <div ref={setNodeRef} className={`flex h-full w-full flex-col items-center justify-center rounded-full border-2 bg-muted text-center ${isOver ? "border-[#C70828]" : "border-border"}`}>
    <p className="text-base font-semibold">Table {table.number}</p>
    <p className="text-xs text-muted-foreground">{seated} of {SEATS_PER_TABLE} seated</p>
    <button type="button" aria-label={`Remove table ${table.number}`} onClick={onRemove} className="mt-1 text-muted-foreground hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></button>
  </div>;
}
function Unseated({ guests, onRemove }: { guests: SeatingGuest[]; onRemove: (guest: SeatingGuest) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: "unseated" });
  return <section ref={setNodeRef} aria-label="Not seated yet" className={`sticky top-2 z-10 rounded-md border bg-muted/95 p-3 backdrop-blur ${isOver ? "border-[#C70828]" : "border-border"}`}>
    <p className="mb-2 text-sm font-semibold">Not seated yet · {guests.length}</p>
    {guests.length ? <div className="flex max-h-44 flex-wrap gap-2 overflow-y-auto p-1.5">{guests.map((guest) => <div key={guest.id} style={{ width: SEAT_W, height: SEAT_H }}><GuestChip guest={guest} onRemove={() => onRemove(guest)} /></div>)}</div>
      : <p className="text-sm text-muted-foreground">Everyone has a seat. Drag a person back here to free their seat.</p>}
  </section>;
}

// ---- Print layouts (US Letter) ----
const PRINT = {
  chart: { page: "11in 8.5in", width: "11in", height: "8.5in" },
  cards: { page: "8.5in 11in", width: "8.5in", height: "11in" },
  stickers: { page: "8.5in 11in", width: "8.5in", height: "11in" },
} as const;
type PrintKind = keyof typeof PRINT;
const sheet = (kind: PrintKind): React.CSSProperties => ({ width: PRINT[kind].width, height: PRINT[kind].height, background: "#fff", color: "#0B1B3F", fontFamily: "Inter, Arial, sans-serif", boxSizing: "border-box" });

function ChartPages({ tables, guests, badges }: Seating) {
  const list = seatingList(guests, tables);
  const remaining = remainingParticipants(badges, guests);
  const heading = (subtitle: string) => <header style={{ marginBottom: 12 }}><p style={{ fontSize: 22, fontWeight: 700 }}>Gala Dinner · VIP seating</p><p style={{ fontSize: 12, color: "#475569" }}>TOP 1000 Summit II · {subtitle}</p></header>;
  return <>
    {chunk(tables, 4).map((group, page) => <div key={page} className="print-sheet" style={{ ...sheet("chart"), padding: "0.4in 0.5in" }}>
      {heading("Seating chart")}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", justifyItems: "center" }}>
        {group.map((table) => { const seats = seatsOf(guests, table.id); return <div key={table.id} style={{ width: TABLE_W * 0.86, height: TABLE_H * 0.86 }}><div style={{ transform: "scale(0.86)", transformOrigin: "top left" }}>
          <RoundTable centre={<div style={{ width: "100%", height: "100%", borderRadius: "50%", border: "2px solid #0B1B3F", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, fontWeight: 700 }}>Table {table.number}</div>}
            renderSeat={(index) => seats[index] ? <div style={{ width: "100%", height: "100%", border: "1px solid #94A3B8", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", fontSize: 11, fontWeight: 600, lineHeight: 1.15, padding: "0 4px", overflow: "hidden" }}>{seats[index]!.name}</div>
              : <div style={{ width: "100%", height: "100%", border: "1px dashed #CBD5E1", borderRadius: 6 }} />} />
        </div></div>; })}
      </div>
    </div>)}
    {chunk(list, 90).map((group, page) => <div key={`list-${page}`} className="print-sheet" style={{ ...sheet("chart"), padding: "0.4in 0.5in" }}>
      {heading("Find your table · by surname")}
      <div style={{ columnCount: 3, columnGap: 32, fontSize: 13, lineHeight: 1.55 }}>
        {group.map(({ guest, table }) => <div key={guest.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, borderBottom: "1px solid #E2E8F0", breakInside: "avoid" }}><span>{guest.name}</span><span style={{ fontWeight: 700, whiteSpace: "nowrap" }}>{table ? `Table ${table}` : "—"}</span></div>)}
      </div>
    </div>)}
    {(remaining.length ? chunk(remaining, 36) : [[]]).map((group, page) => <div key={`remaining-${page}`} data-testid="remaining-participants-sheet" className="print-sheet" style={{ ...sheet("chart"), padding: "0.4in 0.5in" }}>
      {heading(`Remaining participants${page ? " · continued" : ""} · ${remaining.length}`)}
      <p style={{ fontSize: 12, color: "#475569", marginBottom: 16 }}>Active badge holders not on the VIP list · by surname</p>
      <div style={{ display: "grid", gridAutoFlow: "column", gridTemplateRows: `repeat(${Math.ceil(group.length / 3)}, auto)`, gridTemplateColumns: "repeat(3, 1fr)", columnGap: 28 }}>
        {group.map((person) => <div key={person.id} style={{ borderBottom: "1px solid #E2E8F0", padding: "4px 0", breakInside: "avoid" }}>
          <p style={{ fontSize: 12, fontWeight: 600, lineHeight: 1.25 }}>{person.name}</p>
          {person.organization && <p style={{ fontSize: 10, color: "#475569", lineHeight: 1.25, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{person.organization.replace(/\s*\n\s*/g, " ")}</p>}
        </div>)}
      </div>
      {!remaining.length && <p style={{ fontSize: 13 }}>No remaining participants.</p>}
    </div>)}
  </>;
}
const LabelText = ({ guest, table, big }: { guest: SeatingGuest; table: number | null; big?: boolean }) => <div style={{ textAlign: "center", padding: "0 0.25in", width: "100%", boxSizing: "border-box" }}>
  <p style={{ fontSize: big ? 26 : 20, fontWeight: 700, lineHeight: 1.1 }}>{guest.name}</p>
  {guest.organization && <p style={{ fontSize: big ? 12 : 10.5, color: "#475569", marginTop: 5, lineHeight: 1.2, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{guest.organization}</p>}
  {table && <p style={{ fontSize: big ? 13 : 11, fontWeight: 700, color: "#C70828", marginTop: 6, letterSpacing: "0.08em", textTransform: "uppercase" }}>Table {table}</p>}
</div>;
/** Folded place cards: four per page, each 4.25 × 5.5 in, folded in half so the name reads from both sides. */
function CardPages({ tables, guests }: Pick<Seating, "tables" | "guests">) {
  const half: React.CSSProperties = { height: "2.75in", display: "flex", alignItems: "center", justifyContent: "center" };
  return <>{chunk(labelOrder(guests, tables), 4).map((group, page) => <div key={page} className="print-sheet" style={{ ...sheet("cards"), display: "grid", gridTemplateColumns: "4.25in 4.25in", gridTemplateRows: "5.5in 5.5in" }}>
    {group.map(({ guest, table }) => <div key={guest.id} style={{ outline: "1px dashed #CBD5E1", outlineOffset: -1 }}>
      <div style={{ ...half, transform: "rotate(180deg)", borderTop: "1px dotted #CBD5E1" }}><LabelText guest={guest} table={table} big /></div>
      <div style={half}><LabelText guest={guest} table={table} big /></div>
    </div>)}
  </div>)}</>;
}
/** Sticker sheets: 2 × 4 in labels, ten per page (Avery 5163 layout). */
function StickerPages({ tables, guests }: Pick<Seating, "tables" | "guests">) {
  return <>{chunk(labelOrder(guests, tables), 10).map((group, page) => <div key={page} className="print-sheet" style={{ ...sheet("stickers"), padding: "0.5in 0.156in", display: "grid", gridTemplateColumns: "4in 4in", gridAutoRows: "2in", columnGap: "0.188in", alignContent: "start" }}>
    {group.map(({ guest, table }) => <div key={guest.id} style={{ display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}><LabelText guest={guest} table={table} /></div>)}
  </div>)}</>;
}

/** Gala Dinner VIP seating: drag people onto round tables of ten, then print the chart and the labels. */
export function GalaSeating() {
  const queryClient = useQueryClient();
  const seating = useQuery({ queryKey: KEY, queryFn: loadSeating });
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor));
  const [dragging, setDragging] = useState<SeatingGuest | null>(null);
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [labelKind, setLabelKind] = useState<"cards" | "stickers">("cards");
  const [job, setJob] = useState<PrintKind | null>(null);
  const printRoot = useRef<HTMLDivElement>(null);

  const tables = useMemo(() => seating.data?.tables ?? [], [seating.data]);
  const guests = useMemo(() => seating.data?.guests ?? [], [seating.data]);
  const badges = useMemo(() => seating.data?.badges ?? [], [seating.data]);
  const unseated = useMemo(() => guests.filter((guest) => !guest.table_id).sort(byGuestName), [guests]);
  const rectors = useMemo(() => rectorsToOffer(badges, guests), [badges, guests]);
  const refresh = () => queryClient.invalidateQueries({ queryKey: KEY });
  const failed = async (what: string, message: string) => { toast.error(`${what}: ${message}`); await refresh(); };

  // Printing reuses the badge generator's approach: pages are laid out off screen and only they are printed.
  useEffect(() => {
    if (!job) return;
    let live = true;
    const style = document.createElement("style");
    style.textContent = `@page { size: ${PRINT[job].page}; margin: 0; }`;
    document.head.append(style);
    document.body.classList.add("badge-printing");
    const finish = () => { if (live) setJob(null); };
    window.addEventListener("afterprint", finish);
    void (async () => {
      await document.fonts?.ready;
      await new Promise((resolve) => setTimeout(resolve, 200));
      if (live) window.print();
    })();
    return () => { live = false; window.removeEventListener("afterprint", finish); document.body.classList.remove("badge-printing"); style.remove(); };
  }, [job]);

  const move = async (guestId: string, target: SeatTarget) => {
    const result = moveGuest(guests, guestId, target);
    if ("problem" in result) { toast.error(result.problem); return; }
    if (!result.changed.length) return;
    queryClient.setQueryData<Seating>(KEY, (current) => current && { ...current, guests: result.guests });
    // Both people of a swap are saved in one request, so two guests never hold the same seat.
    const { error } = await supabase.from("gala_seating_guests_2026").upsert(result.changed.map(({ id, badge_id, name, organization, table_id, seat }) => ({ id, badge_id, name, organization, table_id, seat })));
    if (error) await failed("Couldn’t save this move", error.message);
  };
  const onDragEnd = (event: DragEndEvent) => {
    setDragging(null);
    const over = event.over ? String(event.over.id) : "";
    const [kind, tableId, seat] = over.split(":");
    if (kind === "seat") void move(String(event.active.id), { tableId, seat: Number(seat) });
    else if (kind === "table") void move(String(event.active.id), { tableId });
    else if (kind === "unseated") void move(String(event.active.id), null);
  };

  const addTable = async () => {
    setBusy(true);
    const { error } = await supabase.from("gala_seating_tables_2026").insert({ number: Math.max(0, ...tables.map((table) => table.number)) + 1 });
    setBusy(false);
    if (error) await failed("Couldn’t add a table", error.message); else await refresh();
  };
  const removeTable = async (table: SeatingTable) => {
    const seated = guests.filter((guest) => guest.table_id === table.id).length;
    if (seated && !window.confirm(`Remove table ${table.number}? Its ${seated} ${seated === 1 ? "guest goes" : "guests go"} back to “Not seated yet”.`)) return;
    const freed = await supabase.from("gala_seating_guests_2026").update({ table_id: null, seat: null }).eq("table_id", table.id);
    const { error } = freed.error ? freed : await supabase.from("gala_seating_tables_2026").delete().eq("id", table.id);
    if (error) await failed("Couldn’t remove this table", error.message); else await refresh();
  };
  const addGuests = async (rows: { badge_id: string | null; name: string; organization: string }[]) => {
    setBusy(true);
    const { error } = await supabase.from("gala_seating_guests_2026").insert(rows);
    setBusy(false);
    if (error) { await failed("Couldn’t add this guest", error.message); return; }
    toast.success(rows.length === 1 ? `${rows[0].name} added as a VIP.` : `${rows.length} VIPs added.`);
    setQuery("");
    await refresh();
  };
  const removeGuest = async (guest: SeatingGuest) => {
    const { error } = await supabase.from("gala_seating_guests_2026").delete().eq("id", guest.id);
    if (error) await failed("Couldn’t remove this guest", error.message); else { toast.success(`${guest.name} removed from the VIP list.`); await refresh(); }
  };

  if (seating.isLoading) return <div className="flex justify-center py-16"><Loader2 className="animate-spin" /></div>;
  if (seating.error) return <p className="py-8 text-center text-sm text-destructive">Couldn’t load the seating. Reload the page to try again.</p>;

  const listed = new Set(guests.map((guest) => guest.badge_id));
  const needle = query.trim().toLowerCase();
  const matches = needle ? badges.filter((badge) => !badge.excluded && !listed.has(badge.id) && `${badgeName(badge)} ${badge.organization}`.toLowerCase().includes(needle)).slice(0, 8) : [];

  return <Card>
    <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
      <div><CardTitle>Gala Dinner seating · {guests.length} VIPs</CardTitle><p className="mt-1 max-w-2xl text-sm text-muted-foreground">Round tables of {SEATS_PER_TABLE}. Drag a person onto a seat; dropping on a taken seat swaps the two people. {guests.length - unseated.length} of {guests.length} seated.</p></div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => setAdding(true)}><UserPlus /> Add a VIP</Button>
        <Button size="sm" variant="outline" disabled={busy} onClick={addTable}><Plus /> Add a table</Button>
        <Button size="sm" disabled={job !== null || !tables.length} onClick={() => setJob("chart")}><Printer /> Print seating chart</Button>
        <Select value={labelKind} onValueChange={(value) => setLabelKind(value as "cards" | "stickers")}><SelectTrigger className="h-9 w-44" aria-label="Label format"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="cards">Folded place cards</SelectItem><SelectItem value="stickers">Stickers (2 × 4 in)</SelectItem></SelectContent></Select>
        <Button size="sm" disabled={job !== null || !guests.length} onClick={() => setJob(labelKind)}><Printer /> Print labels</Button>
      </div>
    </CardHeader>
    <CardContent className="space-y-5">
      {rectors.length > 0 && <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-muted px-4 py-3 text-sm">
        <p><span className="font-semibold">{rectors.length} {rectors.length === 1 ? "rector or vice-rector is" : "rectors or vice-rectors are"} not on the VIP list:</span> {rectors.slice(0, 5).map(badgeName).join(", ")}{rectors.length > 5 ? ` and ${rectors.length - 5} more` : ""}.</p>
        <Button size="sm" disabled={busy} onClick={() => void addGuests(rectors.map(fromBadge))}><UserPlus /> Add {rectors.length === 1 ? "this person" : `all ${rectors.length}`}</Button>
      </div>}
      <DndContext sensors={sensors} onDragStart={(event) => setDragging(guests.find((guest) => guest.id === event.active.id) ?? null)} onDragCancel={() => setDragging(null)} onDragEnd={onDragEnd}>
        <Unseated guests={unseated} onRemove={(guest) => void removeGuest(guest)} />
        {tables.length ? <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 overflow-x-auto">
          {tables.map((table) => { const seats = seatsOf(guests, table.id); return <RoundTable key={table.id}
            centre={<TableCentre table={table} seated={seats.filter(Boolean).length} onRemove={() => void removeTable(table)} />}
            renderSeat={(index) => <Seat tableId={table.id} number={table.number} index={index} guest={seats[index]} />} />; })}
        </div> : <p className="py-8 text-center text-sm text-muted-foreground">No tables yet. Add a table to start seating.</p>}
        <DragOverlay>{dragging && <div style={{ width: SEAT_W, height: SEAT_H }}><div className={`${chipClass} cursor-grabbing border-[#C70828] shadow-lg`}><NameLines name={dragging.name} /></div></div>}</DragOverlay>
      </DndContext>
      <p className="text-xs text-muted-foreground">To take someone off the VIP list, drag them to “Not seated yet” and press the × on their name. The seating document includes the chart, VIP list and a third section, “Remaining participants”, with active badge holders outside the VIP list. Labels print in table and seat order; pick “Save as PDF” in the print window to get a file.</p>
    </CardContent>

    <Dialog open={adding} onOpenChange={(open) => { setAdding(open); if (!open) setQuery(""); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Add a VIP</DialogTitle><DialogDescription>Search the badge list, or type a new name for someone who has no badge.</DialogDescription></DialogHeader>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" autoFocus aria-label="Name of the guest" placeholder="Name" className="pl-9" value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
        {needle && <ul className="space-y-1">
          {matches.map((badge) => <li key={badge.id}><button type="button" disabled={busy} onClick={() => void addGuests([fromBadge(badge)])} className="w-full rounded-md border border-border px-3 py-2 text-left text-sm hover:bg-muted">
            <span className="font-medium">{badgeName(badge)}</span>{(badge.title || badge.organization) && <span className="block truncate text-xs text-muted-foreground">{[badge.title, badge.organization.replace(/\s*\n\s*/g, " ")].filter(Boolean).join(" · ")}</span>}
          </button></li>)}
          <li><Button variant="outline" className="w-full justify-start" disabled={busy} onClick={() => void addGuests([{ badge_id: null, name: query.trim(), organization: "" }])}><UserPlus /> Add “{query.trim()}” as a new guest</Button></li>
        </ul>}
      </DialogContent>
    </Dialog>

    {job && createPortal(<div ref={printRoot} className="badge-print-root" aria-hidden="true">
      {job === "chart" ? <ChartPages tables={tables} guests={guests} badges={badges} /> : job === "cards" ? <CardPages tables={tables} guests={guests} /> : <StickerPages tables={tables} guests={guests} />}
    </div>, document.body)}
  </Card>;
}

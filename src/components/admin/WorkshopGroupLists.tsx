import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { Printer } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { HUB_EVENT_ID, type HubWorkshopBlock, type HubWorkshopGroup } from "@/lib/hub";
import { dayDateLabel, groupRosters, workshopSheets, type ListPerson, type WorkshopSheet } from "@/lib/workshopLists";
import type { AdminParticipant } from "@/components/admin/HubParticipants";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const ROWS_PER_PAGE = 34;
const chunk = <T,>(items: T[], size: number) => Array.from({ length: Math.max(1, Math.ceil(items.length / size)) }, (_, index) => items.slice(index * size, (index + 1) * size));
const page: React.CSSProperties = { width: "8.5in", height: "11in", padding: "0.5in 0.6in", background: "#fff", color: "#0B1B3F", fontFamily: "Inter, Arial, sans-serif", boxSizing: "border-box" };

async function loadLists() {
  const [badges, event] = await Promise.all([
    supabase.from("summit_badges_2026").select("first_name,last_name,organization,email,workshop_group,excluded,source_keys").not("workshop_group", "is", null).limit(2000),
    supabase.from("hub_events").select("start_date").eq("id", HUB_EVENT_ID).single(),
  ]);
  if (badges.error) throw badges.error;
  if (event.error) throw event.error;
  return { badges: badges.data, startDate: event.data.start_date };
}

function Sheet({ sheet, people, first, pageNumber, pages, startDate, offset }: { sheet: WorkshopSheet; people: ListPerson[]; first: boolean; pageNumber: number; pages: number; startDate: string; offset: number }) {
  return <div className="print-sheet" data-testid="workshop-list-sheet" style={page}>
    <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", borderBottom: "2px solid #0B1B3F", paddingBottom: 8 }}>
      <div>
        <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.2, color: "#C0262D" }}>TOP 1000 SUMMIT II · WORKSHOPS</p>
        <p style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.2 }}>Group {sheet.groupNumber}{sheet.groupName ? <span style={{ fontSize: 14, fontWeight: 500, color: "#475569" }}> · {sheet.groupName}</span> : null}</p>
      </div>
      <div style={{ textAlign: "right" }}>
        <p style={{ fontSize: 16, fontWeight: 700 }}>Day {sheet.day}</p>
        <p style={{ fontSize: 12, color: "#475569" }}>{dayDateLabel(startDate, sheet.day)}</p>
      </div>
    </header>
    {first ? <table style={{ width: "100%", borderCollapse: "collapse", margin: "10px 0 12px", fontSize: 12 }}>
      <tbody>{sheet.workshops.map((workshop, index) => <tr key={index} style={{ borderBottom: "1px solid #CBD5E1", verticalAlign: "top" }}>
        <td style={{ padding: "6px 10px 6px 0", width: "1.25in", fontWeight: 700, whiteSpace: "nowrap" }}>Workshop {index + 1}<br /><span style={{ fontWeight: 500, color: "#475569" }}>{workshop.time}</span></td>
        <td style={{ padding: "6px 10px 6px 0" }}><span style={{ fontWeight: 700 }}>{workshop.title}</span>{workshop.facilitator ? <><br /><span style={{ color: "#475569" }}>{workshop.facilitator}</span></> : null}</td>
        <td style={{ padding: "6px 0", width: "2.3in", fontWeight: 700 }}>{workshop.room || "Room to be confirmed"}</td>
      </tr>)}</tbody>
    </table> : <p style={{ margin: "10px 0 12px", fontSize: 12, color: "#475569" }}>Participants, continued</p>}
    <p style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>{sheet.people.length} participants · by surname</p>
    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11.5 }}>
      <tbody>{people.map((person, index) => <tr key={index} style={{ borderBottom: "1px solid #E2E8F0", height: "0.205in" }}>
        <td style={{ width: "0.3in", color: "#64748B" }}>{offset + index + 1}</td>
        <td style={{ width: "0.28in" }}><span style={{ display: "inline-block", width: 11, height: 11, border: "1px solid #0B1B3F", verticalAlign: "middle" }} /></td>
        <td style={{ width: "2.7in", fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "2.7in" }}>{person.name}</td>
        <td style={{ color: "#334155", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "3.9in" }}>{person.organization}</td>
      </tr>)}</tbody>
    </table>
    {pages > 1 ? <p style={{ marginTop: 8, fontSize: 10, color: "#64748B", textAlign: "right" }}>Page {pageNumber} of {pages}</p> : null}
  </div>;
}

/** Prints one list per day and group: the day's workshops with rooms, then the group's people by surname. */
export function WorkshopGroupLists({ blocks, groups, participants }: { blocks: HubWorkshopBlock[]; groups: HubWorkshopGroup[]; participants: AdminParticipant[] }) {
  const lists = useQuery({ queryKey: ["workshop-group-lists"], queryFn: loadLists });
  const [day, setDay] = useState("all");
  const [group, setGroup] = useState("all");
  const [printing, setPrinting] = useState(false);

  const sheets = useMemo(() => {
    if (!lists.data) return [];
    const rosters = groupRosters(lists.data.badges, participants.map(({ person, membership }) => ({ personId: person.id, membershipId: membership.id, first_name: person.first_name, last_name: person.last_name, organization: person.affiliation, email: person.email, workshop_group: membership.workshop_group, deactivated: membership.account_status === "deactivated" })));
    return workshopSheets(blocks, groups, rosters);
  }, [lists.data, blocks, groups, participants]);
  const days = [...new Set(sheets.map((sheet) => sheet.day))];
  const shown = sheets.filter((sheet) => (day === "all" || String(sheet.day) === day) && (group === "all" || sheet.groupNumber === group));

  // Same approach as the badge generator: pages are laid out off screen and only they are printed.
  useEffect(() => {
    if (!printing) return;
    let live = true;
    const style = document.createElement("style");
    style.textContent = "@page { size: 8.5in 11in; margin: 0; }";
    document.head.append(style);
    document.body.classList.add("badge-printing");
    const finish = () => { if (live) setPrinting(false); };
    window.addEventListener("afterprint", finish);
    void (async () => {
      await document.fonts?.ready;
      await new Promise((resolve) => setTimeout(resolve, 200));
      if (live) window.print();
    })();
    return () => { live = false; window.removeEventListener("afterprint", finish); document.body.classList.remove("badge-printing"); style.remove(); };
  }, [printing]);

  const print = async () => {
    // Read the badges again so a group changed a moment ago is on the printout.
    const fresh = await lists.refetch();
    if (fresh.error) { toast.error("The group lists could not be loaded."); return; }
    setPrinting(true);
  };

  return <div className="rounded-lg border p-4">
    <p className="font-medium">Printable group lists</p>
    <p className="mt-1 text-sm text-muted-foreground">One page per day and group: the date, that day’s workshops with their rooms, and the group’s people in alphabetical order by surname with a tick box. People come from the group number on their badge, so guests who are not in the Hub are included.</p>
    <div className="mt-3 flex flex-wrap items-end gap-3">
      <div><p className="mb-1 text-xs font-medium">Day</p><Select value={day} onValueChange={setDay}><SelectTrigger aria-label="Day to print" className="w-36"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All days</SelectItem>{days.map((item) => <SelectItem key={item} value={String(item)}>Day {item}</SelectItem>)}</SelectContent></Select></div>
      <div><p className="mb-1 text-xs font-medium">Group</p><Select value={group} onValueChange={setGroup}><SelectTrigger aria-label="Group to print" className="w-36"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All groups</SelectItem>{["1", "2", "3", "4"].map((item) => <SelectItem key={item} value={item}>Group {item}</SelectItem>)}</SelectContent></Select></div>
      <Button onClick={() => void print()} disabled={lists.isLoading || shown.length === 0}><Printer /> Print group lists</Button>
      <p className="text-sm text-muted-foreground">{lists.isLoading ? "Loading…" : lists.error ? "The lists could not be loaded." : shown.length === 0 ? "No workshops match this choice." : `${shown.length} ${shown.length === 1 ? "list" : "lists"}: ${shown.map((sheet) => `Day ${sheet.day} · Group ${sheet.groupNumber} (${sheet.people.length})`).join(", ")}`}</p>
    </div>
    {printing && lists.data && createPortal(<div className="badge-print-root" aria-hidden="true">
      {shown.flatMap((sheet) => { const pages = chunk(sheet.people, ROWS_PER_PAGE); return pages.map((people, index) => <Sheet key={`${sheet.day}-${sheet.groupId}-${index}`} sheet={sheet} people={people} first={index === 0} pageNumber={index + 1} pages={pages.length} startDate={lists.data.startDate} offset={index * ROWS_PER_PAGE} />); })}
    </div>, document.body)}
  </div>;
}

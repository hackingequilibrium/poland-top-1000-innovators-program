import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Loader2, Printer } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BADGE_PAGE_SIZE, blankBadgeTemplates, badgeBand, badgeGroupNumber, badgeHubLink } from "@/lib/badgeDesign";
import type { SummitBadge } from "@/lib/summitBadges";
import { BADGE_HEIGHT, BADGE_WIDTH, BadgeBack, BadgeFront } from "@/components/admin/BadgeArt";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

async function loadHubPeople() {
  const { data, error } = await supabase.from("hub_people").select("id, first_name, last_name, email");
  if (error) throw error;
  return data ?? [];
}

type Page = { key: string; badge: SummitBadge | null; unlabelled?: boolean };
const PREVIEW_SCALE = 0.72;
const Preview = ({ label, children }: { label: string; children: React.ReactNode }) => <figure className="space-y-2">
  <div className="overflow-hidden rounded-md border border-border shadow-sm" style={{ width: BADGE_WIDTH * PREVIEW_SCALE, height: BADGE_HEIGHT * PREVIEW_SCALE }}>
    <div style={{ width: BADGE_WIDTH, height: BADGE_HEIGHT, transform: `scale(${PREVIEW_SCALE})`, transformOrigin: "top left" }}>{children}</div>
  </div>
  <figcaption className="text-center text-xs text-muted-foreground">{label}</figcaption>
</figure>;

/** Previews and prints the badges currently shown in the list. Each badge is one 4.3 × 6 in page. */
export function BadgeGenerator({ badges: registeredBadges, startId, open, onOpenChange }: { badges: SummitBadge[]; startId: string | null; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [templates, setTemplates] = useState(false);
  const blankBadges = useMemo(() => blankBadgeTemplates(registeredBadges.map((badge) => badge.badge_type)), [registeredBadges]);
  const badges = templates ? blankBadges : registeredBadges;
  const people = useQuery({ queryKey: ["summit-badge-hub-people"], queryFn: loadHubPeople, enabled: open && !templates });
  const [index, setIndex] = useState(0);
  const [withBack, setWithBack] = useState(false);
  const [job, setJob] = useState<Page[] | null>(null);
  const printRoot = useRef<HTMLDivElement>(null);

  useEffect(() => { if (open) setIndex(Math.max(0, badges.findIndex((badge) => badge.id === startId))); }, [open, startId, templates]); // eslint-disable-line react-hooks/exhaustive-deps
  const current = badges[Math.min(index, badges.length - 1)] ?? null;
  const links = useMemo(() => new Map(badges.map((badge) => [badge.id, templates ? null : badgeHubLink(badge, people.data ?? [])])), [badges, people.data, templates]);
  const withoutQr = badges.filter((badge) => !links.get(badge.id)).length;

  // Printing: the pages are laid out off screen first (so names are fitted), then only they are sent to the printer.
  useEffect(() => {
    if (!job) return;
    let live = true;
    const style = document.createElement("style");
    style.textContent = `@page { size: ${BADGE_PAGE_SIZE}; margin: 0; }`;
    document.head.append(style);
    document.body.classList.add("badge-printing");
    const finish = () => { if (live) setJob(null); };
    window.addEventListener("afterprint", finish);
    void (async () => {
      await document.fonts?.ready;
      await Promise.all([...(printRoot.current?.querySelectorAll("img") ?? [])].map((image) => image.decode().catch(() => undefined)));
      await new Promise((resolve) => setTimeout(resolve, 200));
      if (live) window.print();
    })();
    return () => { live = false; window.removeEventListener("afterprint", finish); document.body.classList.remove("badge-printing"); style.remove(); };
  }, [job]);

  const printFronts = (list: SummitBadge[]) => setJob(list.flatMap((badge) => [{ key: badge.id, badge, unlabelled: templates && !badge.badge_type }, ...(withBack ? [{ key: `${badge.id}-back`, badge: null }] : [])]));
  const busy = job !== null || (!templates && people.isLoading);

  return <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto">
        <DialogHeader><DialogTitle>Badge generator</DialogTitle><DialogDescription>Print the filtered badge list or blank templates with no personal details. Each badge is one 4.3 × 6 in page; choose “Save as PDF” in the print window to get a file.</DialogDescription></DialogHeader>
        <RadioGroup value={templates ? "templates" : "people"} onValueChange={(value) => { setTemplates(value === "templates"); setIndex(0); }} className="mb-2 flex flex-wrap gap-5" aria-label="Badge content">
          <div className="flex items-center gap-2"><RadioGroupItem id="badge-content-people" value="people" /><Label htmlFor="badge-content-people">People from the list ({registeredBadges.length})</Label></div>
          <div className="flex items-center gap-2"><RadioGroupItem id="badge-content-templates" value="templates" /><Label htmlFor="badge-content-templates">Blank templates</Label></div>
        </RadioGroup>
        {templates && <p className="text-sm text-muted-foreground">One blank for each type, plus an unlabelled navy bar. No names, affiliations, workshop groups or personal QR codes. These templates are not added to your badge list.</p>}
        {!templates && people.error && <p role="alert" className="rounded-md border border-border bg-muted px-4 py-3 text-sm">Couldn’t load Hub profiles, so the badges have no QR codes. Close this window and open it again.</p>}
        {current ? <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <Button size="icon" variant="outline" aria-label="Previous badge" disabled={index <= 0} onClick={() => setIndex(index - 1)}><ChevronLeft /></Button>
            <p className="min-w-0 text-center text-sm" aria-live="polite"><span className="font-semibold">{templates ? current.badge_type || "No type · Navy bar" : `${current.first_name} ${current.last_name}`.trim()}</span><span className="block text-xs text-muted-foreground">{index + 1} of {badges.length}{!templates && <> · {badgeBand(current.badge_type).label}{badgeGroupNumber(current.workshop_group) ? ` · Group ${badgeGroupNumber(current.workshop_group)}` : " · No workshop group"}{people.isLoading ? "" : links.get(current.id) ? " · Hub QR code" : " · Not in the Hub, no QR code"}</>}</span></p>
            <Button size="icon" variant="outline" aria-label="Next badge" disabled={index >= badges.length - 1} onClick={() => setIndex(index + 1)}><ChevronRight /></Button>
          </div>
          <div className="flex flex-wrap justify-center gap-6">
            <Preview label="Front"><BadgeFront key={current.id} badge={current} link={links.get(current.id) ?? null} unlabelled={templates && !current.badge_type} /></Preview>
            <Preview label="Back · same for everyone"><BadgeBack /></Preview>
          </div>
          <fieldset className="rounded-md border border-border p-3">
            <legend className="px-1 text-sm font-medium">What to print</legend>
            <RadioGroup value={withBack ? "both" : "fronts"} onValueChange={(value) => setWithBack(value === "both")} className="gap-3">
              <div className="flex items-start gap-3"><RadioGroupItem id="badge-fronts-only" value="fronts" className="mt-0.5" /><div><Label htmlFor="badge-fronts-only">Fronts only</Label><p className="mt-1 text-xs text-muted-foreground">One page per person, no backs.</p></div></div>
              <div className="flex items-start gap-3"><RadioGroupItem id="badge-fronts-backs" value="both" className="mt-0.5" /><div><Label htmlFor="badge-fronts-backs">Fronts and backs</Label><p className="mt-1 text-xs text-muted-foreground">For two-sided printing: front, back, front, back…</p></div></div>
            </RadioGroup>
          </fieldset>
          <div className="flex flex-wrap gap-2">
            <Button disabled={busy} onClick={() => printFronts(badges)}>{busy ? <Loader2 className="animate-spin" /> : <Printer />} Print all {badges.length} {templates ? "blank templates" : ""} {withBack ? "fronts and backs" : "fronts only"}</Button>
            <Button variant="outline" disabled={busy} onClick={() => printFronts([current])}><Printer /> Print this {templates ? "template" : "badge"}{withBack ? "" : " (front only)"}</Button>
            <Button variant="outline" disabled={busy} onClick={() => setJob([{ key: "back", badge: null }])}><Printer /> Print the back only</Button>
          </div>
          {!templates && !people.isLoading && withoutQr > 0 && <p className="text-xs text-muted-foreground">{withoutQr} of these {badges.length} {withoutQr === 1 ? "person is" : "people are"} not in the Hub, so {withoutQr === 1 ? "that badge prints" : "those badges print"} without a QR code.</p>}
        </div> : <p className="py-8 text-center text-sm text-muted-foreground">No badges match the current filters.</p>}
      </DialogContent>
    </Dialog>
    {job && createPortal(<div ref={printRoot} className="badge-print-root" aria-hidden="true">
      {job.map((page) => <div key={page.key} className="badge-page">{page.badge ? <BadgeFront badge={page.badge} link={links.get(page.badge.id) ?? null} unlabelled={page.unlabelled} /> : <BadgeBack />}</div>)}
    </div>, document.body)}
  </>;
}

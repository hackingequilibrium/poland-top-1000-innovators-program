import { useEffect, useState } from "react";
import { Check, ChevronRight, X } from "lucide-react";
import { HUB_OBJECTIVES, HUB_ROLES, HUB_VERTICALS } from "@/lib/hub";
import { roleLabel } from "@/lib/hubContacts";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

/** Summit days 1-4 as shown in filters. */
export const HUB_DAY_NAMES = ["Mon", "Tue", "Wed", "Thu"];
export type PeopleFilters = { role: string; day: string; vertical: string; objective: string; expertise: string; location: string };
export const NO_PEOPLE_FILTERS: PeopleFilters = { role: "all", day: "all", vertical: "all", objective: "all", expertise: "all", location: "" };

function Chip({ selected, onClick, children, className = "", check = true }: { selected: boolean; onClick: () => void; children: React.ReactNode; className?: string; check?: boolean }) {
  return (
    <button type="button" aria-pressed={selected} onClick={onClick}
      className={`hub-focus inline-flex h-10 items-center justify-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors ${selected ? "hub-primary border-transparent" : "border-hub-border bg-hub-surface text-hub-foreground hover:bg-hub-raised"} ${className}`}>
      {selected && check && <Check className="h-4 w-4 shrink-0" />}{children}
    </button>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return <section><h3 className="text-base font-bold">{title}</h3><div className="mt-3 flex flex-wrap gap-2">{children}</div></section>;
}

/** Filters apply as they are chosen; the button only closes the sheet and reports how many people match. */
export function PeopleFilterSheet({ open, onClose, filters, onChange, onClear, expertiseOptions, count, loading }: {
  open: boolean; onClose: () => void; filters: PeopleFilters; onChange: (next: Partial<PeopleFilters>) => void; onClear: () => void;
  expertiseOptions: string[]; count: number; loading: boolean;
}) {
  const [more, setMore] = useState(false);
  useEffect(() => { if (open && (filters.expertise !== "all" || filters.location.trim())) setMore(true); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (key: keyof PeopleFilters, value: string) => onChange({ [key]: filters[key] === value ? "all" : value });
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent aria-describedby={undefined} className="hub-light hub-filter-sheet flex max-h-[88dvh] flex-col gap-0 overflow-hidden border-hub-border bg-hub-surface p-0 text-hub-foreground sm:max-w-xl sm:rounded-3xl [&>button]:hidden">
        <div className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-hub-border sm:hidden" aria-hidden="true" />
        <div className="flex shrink-0 items-center justify-between border-b border-hub-border px-5 py-3 sm:px-7 sm:py-4">
          <DialogTitle className="font-display text-xl font-bold">Filters</DialogTitle>
          <DialogClose aria-label="Close filters" className="hub-focus flex h-11 w-11 items-center justify-center rounded-full text-hub-foreground hover:bg-hub-raised"><X className="h-5 w-5" /></DialogClose>
        </div>
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-7">
          <Group title="Role">{HUB_ROLES.map((item) => <Chip key={item} selected={filters.role === item} onClick={() => pick("role", item)}>{roleLabel(item)}</Chip>)}</Group>
          <section>
            <h3 className="text-base font-bold">Attending</h3>
            <div className="mt-3 grid grid-cols-4 gap-2">{HUB_DAY_NAMES.map((name, index) => <Chip key={name} check={false} className="rounded-xl px-0" selected={filters.day === String(index + 1)} onClick={() => pick("day", String(index + 1))}>{name}</Chip>)}</div>
          </section>
          <Group title="Innovation vertical">{HUB_VERTICALS.map((item) => <Chip key={item} selected={filters.vertical === item} onClick={() => pick("vertical", item)}>{item}</Chip>)}</Group>
          <Group title="Looking for">{HUB_OBJECTIVES.map((item) => <Chip key={item} selected={filters.objective === item} onClick={() => pick("objective", item)}>{item}</Chip>)}</Group>
          <section className="border-t border-hub-border pt-2">
            <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className="hub-focus flex w-full items-center justify-between rounded-md py-3 text-left text-base font-semibold">
              Expertise, city or country<ChevronRight className={`h-5 w-5 text-hub-muted transition-transform ${more ? "rotate-90" : ""}`} />
            </button>
            {more && <div className="grid gap-3 pb-1 pt-1 sm:grid-cols-2">
              <div><Label htmlFor="people-expertise" className="mb-2 block text-xs text-hub-muted">Expertise</Label><Select value={filters.expertise} onValueChange={(value) => onChange({ expertise: value })}><SelectTrigger id="people-expertise" className="h-11 border-hub-border bg-hub-surface text-hub-foreground"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All expertise</SelectItem>{expertiseOptions.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></div>
              <div><Label htmlFor="people-location" className="mb-2 block text-xs text-hub-muted">City or country</Label><Input id="people-location" value={filters.location} onChange={(event) => onChange({ location: event.target.value })} placeholder="Any location" className="h-11 border-hub-border bg-hub-surface text-hub-foreground placeholder:text-hub-muted" /></div>
            </div>}
          </section>
        </div>
        <div className="flex shrink-0 gap-3 border-t border-hub-border px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 sm:px-7 sm:pb-5">
          <Button type="button" variant="outline" onClick={onClear} className="hub-focus h-12 rounded-xl border-hub-border bg-hub-surface px-5 text-sm font-bold text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground">Clear all</Button>
          <Button type="button" onClick={onClose} className="hub-primary hub-focus h-12 flex-1 rounded-xl text-sm font-bold">{loading ? "Finding people…" : `Show ${count} ${count === 1 ? "person" : "people"}`}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

import { useCallback, useEffect, useMemo, useState } from "react";
import { ExternalLink, Globe, Linkedin, Mail, MapPin, Phone, Search, SlidersHorizontal, UserRound, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { HUB_EVENT_SLUG, HUB_OBJECTIVES, HUB_ROLES, HUB_VERTICALS, safeHubUrl, type HubDirectoryPerson } from "@/lib/hub";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { HubPhoto } from "./HubPhoto";

const initials = (person: HubDirectoryPerson) => `${person.first_name[0] ?? ""}${person.last_name[0] ?? ""}`.toUpperCase();

function Avatar({ person, large = false }: { person: HubDirectoryPerson; large?: boolean }) {
  return <div className={`${large ? "h-24 w-24 rounded-full text-2xl" : "h-12 w-12 rounded-full text-sm"} flex shrink-0 items-center justify-center overflow-hidden border border-hub-border bg-hub-raised font-display font-semibold text-hub-muted`}><HubPhoto source={person.photo_url} className="h-full w-full object-cover" fallback={initials(person) || <UserRound className="h-5 w-5" />} /></div>;
}

export function HubPeople() {
  const [showFilters, setShowFilters] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [role, setRole] = useState("all");
  const [day, setDay] = useState("all");
  const [vertical, setVertical] = useState("all");
  const [objective, setObjective] = useState("all");
  const [expertise, setExpertise] = useState("all");
  const [location, setLocation] = useState("");
  const [people, setPeople] = useState<HubDirectoryPerson[]>([]);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(48);
  const [selected, setSelected] = useState<HubDirectoryPerson | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    const all: HubDirectoryPerson[] = [];
    for (let offset = 0; offset < 1000; offset += 100) {
      const { data, error } = await supabase.rpc("hub_directory", {
        p_event_slug: HUB_EVENT_SLUG,
        p_search: debouncedSearch,
        p_role: role === "all" ? "" : role,
        p_day: day === "all" ? null : Number(day),
        p_limit: 100,
        p_offset: offset,
      });
      if (error) { toast.error("Couldn’t load the participant directory. Please try again."); break; }
      all.push(...(data ?? []));
      if (!data || data.length < 100) break;
    }
    setPeople(all);
    setLoading(false);
  }, [debouncedSearch, role, day]);

  useEffect(() => { void load(); }, [load]);

  const expertiseOptions = useMemo(() => [...new Set(people.flatMap((person) => person.expertise_tags))].sort(), [people]);
  const filtered = useMemo(() => people.filter((person) =>
    (vertical === "all" || person.verticals.includes(vertical)) &&
    (objective === "all" || person.objectives.includes(objective)) &&
    (expertise === "all" || person.expertise_tags.includes(expertise)) &&
    (!location.trim() || person.city_country.toLowerCase().includes(location.trim().toLowerCase()))
  ), [people, vertical, objective, expertise, location]);
  const hasFilters = Boolean(search || location || role !== "all" || day !== "all" || vertical !== "all" || objective !== "all" || expertise !== "all");
  const clear = () => { setSearch(""); setLocation(""); setRole("all"); setDay("all"); setVertical("all"); setObjective("all"); setExpertise("all"); setVisibleCount(48); };

  return (
    <div>
      <div className="flex items-center justify-between"><h1 className="font-display text-3xl font-extrabold sm:text-4xl">People</h1><Button variant="outline" size="icon" aria-label="More filters" aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)} className="h-11 w-11 rounded-xl border-hub-border bg-hub-surface text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground"><SlidersHorizontal className="h-5 w-5" /></Button></div>
      <section className="mt-5" aria-label="Directory filters">
        <div className="relative"><Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-hub-muted" /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search names, organizations, expertise" aria-label="Search participants" className="h-12 rounded-xl border-hub-border bg-hub-raised pl-12 text-sm text-hub-foreground placeholder:text-hub-muted" /></div>
        <div className="mt-4 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Participant role">{[{value: "all", label: "All"}, ...HUB_ROLES.map((item) => ({value: item, label: item === "community guest" ? "Community guests" : `${item[0].toUpperCase()}${item.slice(1)}s`}))].map(({value, label}) => <Button key={value} variant="outline" onClick={() => setRole(value)} aria-pressed={role === value} className={`h-9 shrink-0 rounded-full px-4 text-sm font-bold hover:bg-hub-raised hover:text-hub-foreground ${role === value ? "border-hub-foreground bg-hub-foreground text-primary-foreground" : "border-hub-border bg-hub-surface text-hub-foreground"}`}>{label}</Button>)}</div>
        {showFilters && <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">

          <div><Label htmlFor="people-role" className="mb-2 text-xs text-hub-muted">Role</Label><Select value={role} onValueChange={setRole}><SelectTrigger id="people-role" className="border-hub-border bg-hub text-hub-foreground"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All roles</SelectItem>{HUB_ROLES.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></div>
          <div><Label htmlFor="people-day" className="mb-2 text-xs text-hub-muted">Attendance day</Label><Select value={day} onValueChange={setDay}><SelectTrigger id="people-day" className="border-hub-border bg-hub text-hub-foreground"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All days</SelectItem>{[1,2,3,4].map((item) => <SelectItem key={item} value={String(item)}>Day {item}</SelectItem>)}</SelectContent></Select></div>
          <div><Label htmlFor="people-vertical" className="mb-2 text-xs text-hub-muted">Innovation vertical</Label><Select value={vertical} onValueChange={setVertical}><SelectTrigger id="people-vertical" className="border-hub-border bg-hub text-hub-foreground"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All verticals</SelectItem>{HUB_VERTICALS.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></div>
          <div><Label htmlFor="people-objective" className="mb-2 text-xs text-hub-muted">Networking objective</Label><Select value={objective} onValueChange={setObjective}><SelectTrigger id="people-objective" className="border-hub-border bg-hub text-hub-foreground"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All objectives</SelectItem>{HUB_OBJECTIVES.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></div>
          <div><Label htmlFor="people-expertise" className="mb-2 text-xs text-hub-muted">Expertise</Label><Select value={expertise} onValueChange={setExpertise}><SelectTrigger id="people-expertise" className="border-hub-border bg-hub text-hub-foreground"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All expertise</SelectItem>{expertiseOptions.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></div>
          <div><Label htmlFor="people-location" className="mb-2 text-xs text-hub-muted">City or country</Label><Input id="people-location" value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Any location" className="border-hub-border bg-hub text-hub-foreground placeholder:text-hub-muted" /></div>
        </div>}
        {hasFilters && <Button type="button" variant="ghost" size="sm" onClick={clear} className="mt-4 text-hub-muted hover:bg-hub-raised hover:text-hub-foreground"><X className="mr-2 h-4 w-4" /> Clear all filters</Button>}
      </section>

      <div className="mt-6 flex items-center justify-between"><p className="text-sm text-hub-muted" role="status">{loading ? "Loading participants…" : `${filtered.length} ${filtered.length === 1 ? "person" : "people"}`}</p></div>
      {!loading && filtered.length === 0 ? <div className="mt-5 rounded-3xl border border-dashed border-hub-border p-10 text-center"><UserRound className="mx-auto h-8 w-8 text-hub-muted" /><h2 className="mt-4 font-display text-xl">No matching profiles</h2><p className="mt-2 text-sm text-hub-muted">Try a broader search or clear the filters.</p></div> : <div className="mt-4 divide-y divide-hub-border overflow-hidden rounded-2xl border border-hub-border bg-hub-surface px-4">{filtered.slice(0, visibleCount).map((person) => <Button key={person.id} type="button" variant="ghost" onClick={() => setSelected(person)} className="h-auto w-full justify-start gap-3 whitespace-normal rounded-none px-0 py-4 text-left text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground"><Avatar person={person} /><span className="min-w-0 flex-1"><span className="block text-base font-extrabold leading-snug">{person.first_name} {person.last_name}</span><span className="mt-1 block text-sm capitalize leading-snug text-hub-muted">{person.roles.join(" · ")}{person.affiliation ? ` · ${person.affiliation}` : ""}</span>{person.title && <span className="mt-1 hidden text-xs text-hub-muted sm:block">{person.title}</span>}</span></Button>)}</div>}

      {visibleCount < filtered.length && <div className="mt-7 text-center"><Button variant="outline" onClick={() => setVisibleCount((count) => count + 48)} className="border-hub-border bg-transparent text-hub-foreground hover:bg-hub-surface hover:text-hub-foreground">Show more people</Button></div>}

      <Dialog open={Boolean(selected)} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <DialogContent className="hub-light max-h-[90vh] overflow-y-auto border-hub-border bg-hub-surface text-hub-foreground sm:max-w-2xl">
          {selected && <><DialogHeader><div className="flex items-center gap-5 pr-8"><Avatar person={selected} large /><div><DialogTitle className="font-display text-2xl">{selected.first_name} {selected.last_name}</DialogTitle><DialogDescription className="mt-2 text-hub-muted">{selected.title}{selected.affiliation ? ` · ${selected.affiliation}` : ""}</DialogDescription></div></div></DialogHeader>
            <div className="space-y-6 py-2">
              {selected.city_country && <p className="flex items-center gap-2 text-sm text-hub-muted"><MapPin className="h-4 w-4" />{selected.city_country}</p>}
              {selected.bio && <p className="whitespace-pre-line text-sm leading-7 text-hub-muted">{selected.bio}</p>}
              {selected.expertise_tags.length > 0 && <div><h3 className="text-xs font-semibold uppercase tracking-wider text-hub-muted">Expertise</h3><div className="mt-3 flex flex-wrap gap-2">{selected.expertise_tags.map((item) => <span key={item} className="rounded-full bg-hub-raised px-3 py-1 text-xs">{item}</span>)}</div></div>}
              {selected.objectives.length > 0 && <div><h3 className="text-xs font-semibold uppercase tracking-wider text-hub-muted">At the summit to</h3><ul className="mt-3 space-y-2 text-sm text-hub-muted">{selected.objectives.map((item) => <li key={item} className="pl-4 -indent-4">• {item}</li>)}</ul></div>}
              <div className="flex flex-wrap gap-2 border-t border-hub-border pt-5">
                {selected.email && <Button asChild className="bg-hub-accent text-hub-foreground hover:bg-hub-accent-deep"><a href={`mailto:${selected.email}`}><Mail className="mr-2 h-4 w-4" /> Email</a></Button>}
                {selected.phone && <Button asChild variant="outline" className="border-hub-border bg-transparent text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground"><a href={`tel:${selected.phone}`}><Phone className="mr-2 h-4 w-4" /> Call</a></Button>}
                {safeHubUrl(selected.linkedin_url) && <Button asChild variant="outline" className="border-hub-border bg-transparent text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground"><a href={safeHubUrl(selected.linkedin_url) ?? undefined} target="_blank" rel="noreferrer"><Linkedin className="mr-2 h-4 w-4" /> LinkedIn</a></Button>}
                {safeHubUrl(selected.website) && <Button asChild variant="outline" className="border-hub-border bg-transparent text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground"><a href={safeHubUrl(selected.website) ?? undefined} target="_blank" rel="noreferrer"><Globe className="mr-2 h-4 w-4" /> Website <ExternalLink className="ml-2 h-3 w-3" /></a></Button>}
              </div>
            </div></>}
        </DialogContent>
      </Dialog>
    </div>
  );
}

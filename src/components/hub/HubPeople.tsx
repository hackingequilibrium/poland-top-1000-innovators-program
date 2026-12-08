import { useCallback, useEffect, useMemo, useState } from "react";
import { ExternalLink, Globe, Linkedin, Mail, MapPin, Phone, Search, UserRound, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { HUB_EVENT_SLUG, HUB_OBJECTIVES, HUB_ROLES, HUB_VERTICALS, safeHubUrl, type HubDirectoryPerson } from "@/lib/hub";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const initials = (person: HubDirectoryPerson) => `${person.first_name[0] ?? ""}${person.last_name[0] ?? ""}`.toUpperCase();

function Avatar({ person, large = false }: { person: HubDirectoryPerson; large?: boolean }) {
  const [failed, setFailed] = useState(false);
  return <div className={`${large ? "h-24 w-24 rounded-3xl text-2xl" : "h-14 w-14 rounded-2xl text-sm"} flex shrink-0 items-center justify-center overflow-hidden border border-hub-border bg-hub-raised font-display font-semibold text-hub-muted`}>{person.photo_url && !failed ? <img src={person.photo_url} alt="" onError={() => setFailed(true)} className="h-full w-full object-cover" /> : initials(person) || <UserRound className="h-5 w-5" />}</div>;
}

export function HubPeople() {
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
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-hub-accent">Opt-in community</p>
      <h1 className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl">People</h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-hub-muted">Discover approved participants and published speakers. Only people who have chosen to be visible appear here.</p>

      <section className="mt-8 rounded-3xl border border-hub-border bg-hub-surface p-5" aria-label="Directory filters">
        <div className="relative"><Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-hub-muted" /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search names, organizations, expertise…" aria-label="Search participants" className="h-12 rounded-xl border-hub-border bg-hub pl-12 text-hub-foreground placeholder:text-hub-muted" /></div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div><Label htmlFor="people-role" className="mb-2 text-xs text-hub-muted">Role</Label><Select value={role} onValueChange={setRole}><SelectTrigger id="people-role" className="border-hub-border bg-hub text-hub-foreground"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All roles</SelectItem>{HUB_ROLES.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></div>
          <div><Label htmlFor="people-day" className="mb-2 text-xs text-hub-muted">Attendance day</Label><Select value={day} onValueChange={setDay}><SelectTrigger id="people-day" className="border-hub-border bg-hub text-hub-foreground"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All days</SelectItem>{[1,2,3,4].map((item) => <SelectItem key={item} value={String(item)}>Day {item}</SelectItem>)}</SelectContent></Select></div>
          <div><Label htmlFor="people-vertical" className="mb-2 text-xs text-hub-muted">Innovation vertical</Label><Select value={vertical} onValueChange={setVertical}><SelectTrigger id="people-vertical" className="border-hub-border bg-hub text-hub-foreground"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All verticals</SelectItem>{HUB_VERTICALS.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></div>
          <div><Label htmlFor="people-objective" className="mb-2 text-xs text-hub-muted">Networking objective</Label><Select value={objective} onValueChange={setObjective}><SelectTrigger id="people-objective" className="border-hub-border bg-hub text-hub-foreground"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All objectives</SelectItem>{HUB_OBJECTIVES.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></div>
          <div><Label htmlFor="people-expertise" className="mb-2 text-xs text-hub-muted">Expertise</Label><Select value={expertise} onValueChange={setExpertise}><SelectTrigger id="people-expertise" className="border-hub-border bg-hub text-hub-foreground"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All expertise</SelectItem>{expertiseOptions.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></div>
          <div><Label htmlFor="people-location" className="mb-2 text-xs text-hub-muted">City or country</Label><Input id="people-location" value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Any location" className="border-hub-border bg-hub text-hub-foreground placeholder:text-hub-muted" /></div>
        </div>
        {hasFilters && <Button type="button" variant="ghost" size="sm" onClick={clear} className="mt-4 text-hub-muted hover:bg-hub-raised hover:text-hub-foreground"><X className="mr-2 h-4 w-4" /> Clear all filters</Button>}
      </section>

      <div className="mt-6 flex items-center justify-between"><p className="text-sm text-hub-muted" role="status">{loading ? "Loading participants…" : `${filtered.length} ${filtered.length === 1 ? "person" : "people"}`}</p></div>
      {!loading && filtered.length === 0 ? <div className="mt-5 rounded-3xl border border-dashed border-hub-border p-10 text-center"><UserRound className="mx-auto h-8 w-8 text-hub-muted" /><h2 className="mt-4 font-display text-xl">No matching profiles</h2><p className="mt-2 text-sm text-hub-muted">Try a broader search or clear the filters.</p></div> : <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{filtered.slice(0, visibleCount).map((person) => <button key={person.id} type="button" onClick={() => setSelected(person)} className="rounded-3xl border border-hub-border bg-hub-surface p-5 text-left transition-colors hover:bg-hub-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hub-accent"><div className="flex items-start gap-4"><Avatar person={person} /><div className="min-w-0"><h2 className="font-display text-lg font-semibold leading-tight">{person.first_name} {person.last_name}</h2><p className="mt-1 line-clamp-2 text-sm leading-relaxed text-hub-muted">{person.title}</p><p className="mt-1 line-clamp-1 text-sm text-hub-muted">{person.affiliation}</p></div></div><div className="mt-4 flex flex-wrap gap-2">{person.roles.slice(0,2).map((item) => <span key={item} className="rounded-full border border-hub-border px-2.5 py-1 text-[11px] capitalize text-hub-muted">{item}</span>)}{person.expertise_tags.slice(0,2).map((item) => <span key={item} className="rounded-full bg-hub-raised px-2.5 py-1 text-[11px] text-hub-muted">{item}</span>)}</div></button>)}</div>}
      {visibleCount < filtered.length && <div className="mt-7 text-center"><Button variant="outline" onClick={() => setVisibleCount((count) => count + 48)} className="border-hub-border bg-transparent text-hub-foreground hover:bg-hub-surface hover:text-hub-foreground">Show more people</Button></div>}

      <Dialog open={Boolean(selected)} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-hub-border bg-hub-surface text-hub-foreground sm:max-w-2xl">
          {selected && <><DialogHeader><div className="flex items-center gap-5 pr-8"><Avatar person={selected} large /><div><DialogTitle className="font-display text-2xl">{selected.first_name} {selected.last_name}</DialogTitle><DialogDescription className="mt-2 text-hub-muted">{selected.title}{selected.affiliation ? ` · ${selected.affiliation}` : ""}</DialogDescription></div></div></DialogHeader>
            <div className="space-y-6 py-2">
              {selected.city_country && <p className="flex items-center gap-2 text-sm text-hub-muted"><MapPin className="h-4 w-4" />{selected.city_country}</p>}
              {selected.bio && <p className="whitespace-pre-line text-sm leading-7 text-hub-muted">{selected.bio}</p>}
              {selected.expertise_tags.length > 0 && <div><h3 className="text-xs font-semibold uppercase tracking-wider text-hub-muted">Expertise</h3><div className="mt-3 flex flex-wrap gap-2">{selected.expertise_tags.map((item) => <span key={item} className="rounded-full bg-hub-raised px-3 py-1 text-xs">{item}</span>)}</div></div>}
              {selected.objectives.length > 0 && <div><h3 className="text-xs font-semibold uppercase tracking-wider text-hub-muted">At the summit to</h3><ul className="mt-3 space-y-2 text-sm text-hub-muted">{selected.objectives.map((item) => <li key={item} className="pl-4 -indent-4">• {item}</li>)}</ul></div>}
              <div className="flex flex-wrap gap-2 border-t border-hub-border pt-5">
                {selected.email && <Button asChild className="bg-hub-accent text-hub-foreground hover:bg-hub-accent-deep"><a href={`mailto:${selected.email}`}><Mail className="mr-2 h-4 w-4" /> Email</a></Button>}
                {selected.phone && <Button asChild variant="outline" className="border-hub-border bg-transparent text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground"><a href={`tel:${selected.phone}`}><Phone className="mr-2 h-4 w-4" /> Call</a></Button>}
                {safeHubUrl(selected.linkedin_url) && <Button asChild variant="outline" className="border-hub-border bg-transparent text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground"><a href={safeHubUrl(selected.linkedin_url)!} target="_blank" rel="noreferrer"><Linkedin className="mr-2 h-4 w-4" /> LinkedIn</a></Button>}
                {safeHubUrl(selected.website) && <Button asChild variant="outline" className="border-hub-border bg-transparent text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground"><a href={safeHubUrl(selected.website)!} target="_blank" rel="noreferrer"><Globe className="mr-2 h-4 w-4" /> Website <ExternalLink className="ml-2 h-3 w-3" /></a></Button>}
              </div>
            </div></>}
        </DialogContent>
      </Dialog>
    </div>
  );
}

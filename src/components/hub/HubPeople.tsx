import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bookmark, Check, ChevronLeft, Eye, Globe, Linkedin, Mail, Phone, Plus, QrCode, Search, Share, SlidersHorizontal, UserRound, X } from "lucide-react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { HUB_EVENT_ID, HUB_EVENT_SLUG, HUB_ROLES, isHubDirectoryVisible, profileCompleteness, safeHubUrl, type HubDirectoryPerson, type HubProfile } from "@/lib/hub";
import { buildVCard, findPersonBySlug, personSlug, roleLabel, sharedGoalsLine, titleLine } from "@/lib/hubContacts";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Avatar } from "./HubAvatar";
import { HUB_DAY_NAMES, PeopleFilterSheet, type PeopleFilters } from "./HubPeopleFilters";
import { MeetLabel, MeetMatchScreen, MeetNoteSheet, MeetPanel, MeetRequests, MeetTabs, type MeetEntry, type MeetTab } from "./HubMeet";
import { agreedIds, incomingRequests, meetRequest, meetStatus, sentRequests, type MeetRow } from "@/lib/hubMeet";
import { groupPeopleBySurname } from "@/lib/hubPeopleGroups";

function RoleChips({ roles }: { roles: string[] }) {
  if (roles.length === 0) return null;
  return <>{roles.map((role) => <span key={role} className="rounded-md bg-hub-raised px-2 py-0.5 text-xs font-semibold text-[#1E2B6E]">{roleLabel(role)}</span>)}</>;
}

function AddPrompt({ onClick, className = "", children }: { onClick: () => void; className?: string; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} className={`hub-focus inline-flex items-center gap-1.5 border border-dashed border-[#C5CAD9] text-sm text-hub-muted hover:border-[#1E2B6E] hover:text-[#1E2B6E] ${className}`}><Plus className="h-3.5 w-3.5 shrink-0" />{children}</button>;
}

function downloadVCard(person: HubDirectoryPerson, slug: string) {
  const url = URL.createObjectURL(new Blob([buildVCard(person)], { type: "text/vcard;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${slug}.vcf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

const secondary = "hub-focus h-12 rounded-xl border-hub-border bg-hub-surface px-4 text-sm font-bold text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground max-sm:w-12 max-sm:px-0";

export function HubPeople({ me, slug, meet, onMeetChange, onClose, onCompleteProfile, onOpenPrivacy }: {
  me: HubProfile; slug: string | null; meet: MeetRow[]; onMeetChange: () => Promise<void>; onClose: () => void; onCompleteProfile: () => void; onOpenPrivacy: () => void;
}) {
  const myId = me.person.id;
  const navigate = useNavigate();
  const { search: tabQuery } = useLocation();
  const [params, setParams] = useSearchParams();
  const tabParam = params.get("tab");
  const tab: MeetTab = tabParam === "requests" || tabParam === "contacts" ? tabParam : "everyone";
  const contactsOnly = tab === "contacts";
  const setTab = (next: MeetTab) => setParams((current) => { const updated = new URLSearchParams(current); if (next === "everyone") updated.delete("tab"); else updated.set("tab", next); return updated; }, { replace: true });
  const agreed = useMemo(() => agreedIds(meet), [meet]);
  useEffect(() => { void onMeetChange(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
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
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const known = useRef(new Map<string, HubDirectoryPerson>());
  const controlsEnd = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const marker = controlsEnd.current;
    if (!marker) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setCollapsed(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(marker);
    return () => observer.disconnect();
  }, [tab]);

  const revealControls = (filters: boolean) => {
    if (filters) { setShowFilters(true); return; }
    controls.current?.scrollIntoView({ block: "start", behavior: "instant" });
    if (!filters) searchInput.current?.focus({ preventScroll: true });
  };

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
    all.forEach((person) => known.current.set(person.id, person));
    setPeople(all);
    setLoading(false);
  }, [debouncedSearch, role, day]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    void supabase.from("hub_saved_contacts").select("contact_person_id").eq("event_id", HUB_EVENT_ID).eq("owner_person_id", myId)
      .then(({ data }) => setSaved(new Set((data ?? []).map((row) => row.contact_person_id))));
  }, [myId]);

  const toggleSaved = async (person: HubDirectoryPerson) => {
    const wasSaved = saved.has(person.id);
    const apply = (add: boolean) => setSaved((current) => { const next = new Set(current); if (add) next.add(person.id); else next.delete(person.id); return next; });
    apply(!wasSaved);
    const { error } = wasSaved
      ? await supabase.from("hub_saved_contacts").delete().eq("event_id", HUB_EVENT_ID).eq("owner_person_id", myId).eq("contact_person_id", person.id)
      : await supabase.from("hub_saved_contacts").insert({ event_id: HUB_EVENT_ID, owner_person_id: myId, contact_person_id: person.id });
    if (error) { apply(wasSaved); toast.error("Couldn’t update your contacts. Please try again."); return; }
    toast.success(wasSaved ? `${person.first_name} removed from your contacts` : `${person.first_name} saved to your contacts`);
  };

  const expertiseOptions = useMemo(() => [...new Set(people.flatMap((person) => person.expertise_tags))].sort(), [people]);
  // My contacts lists agreed meetings and bookmarks from everyone loaded, whatever the Everyone search currently shows.
  const filtered = useMemo(() => contactsOnly ? [...known.current.values()].filter((person) => person.id !== myId && (agreed.has(person.id) || saved.has(person.id))) : people.filter((person) =>
    (vertical === "all" || person.verticals.includes(vertical)) &&
    (objective === "all" || person.objectives.includes(objective)) &&
    (expertise === "all" || person.expertise_tags.includes(expertise)) &&
    (!location.trim() || person.city_country.toLowerCase().includes(location.trim().toLowerCase()))
  ), [people, contactsOnly, saved, agreed, myId, vertical, objective, expertise, location]);
  const groups = useMemo(() => (contactsOnly ? [{ letter: "Agreed to meet", people: filtered.filter((person) => agreed.has(person.id)) }, { letter: "Bookmarked", people: filtered.filter((person) => !agreed.has(person.id)) }] : groupPeopleBySurname(filtered)).map((group, index, all) => {
    const offset = all.slice(0, index).reduce((count, item) => count + item.people.length, 0);
    return { ...group, people: group.people.slice(0, Math.max(0, visibleCount - offset)) };
  }).filter((group) => group.people.length > 0), [filtered, visibleCount, contactsOnly, agreed]);
  const hasFilters = Boolean(search || location || role !== "all" || day !== "all" || vertical !== "all" || objective !== "all" || expertise !== "all");
  const clear = () => { setSearch(""); setLocation(""); setRole("all"); setDay("all"); setVertical("all"); setObjective("all"); setExpertise("all"); setVisibleCount(48); };

  const [ownMode, setOwnMode] = useState<"mine" | "preview" | "qr">("mine");
  // Home's "Show my QR card" link opens the own profile straight on the QR card.
  const opensQr = Boolean((useLocation().state as { qr?: boolean } | null)?.qr);
  useEffect(() => { setOwnMode(opensQr ? "qr" : "mine"); }, [slug, opensQr]);
  const listed = isHubDirectoryVisible(me);
  const mine: HubDirectoryPerson = {
    id: me.person.id, first_name: me.person.first_name, last_name: me.person.last_name, title: me.person.title, affiliation: me.person.affiliation,
    photo_url: me.person.photo_url, bio: me.person.bio, linkedin_url: me.person.linkedin_url, website: me.person.website, city_country: me.person.city_country,
    expertise_tags: me.person.expertise_tags, verticals: me.person.verticals, objectives: me.person.objectives, roles: me.membership.roles, access_days: me.membership.access_days,
    email: me.membership.share_email ? me.person.email : null, phone: me.membership.share_phone && me.person.phone ? me.person.phone : null, public_speaker: me.person.public_speaker, accepts_meet: me.membership.accept_meet,
  };
  const everyone = [...[...known.current.values()].filter((person) => person.id !== myId), mine];
  const slugOf = (person: HubDirectoryPerson) => personSlug(person, everyone);
  const selected = slug ? findPersonBySlug(everyone, slug) : null;
  const ownView = selected?.id === myId && ownMode !== "preview";
  const matchLine = selected && selected.id !== myId ? sharedGoalsLine(me.person.objectives, selected.objectives) : null;
  const missing = Boolean(slug) && !selected && !loading;
  useEffect(() => { if (missing) { toast.error("That profile isn’t available."); onClose(); } }, [missing]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectedRequest = selected ? meetRequest(meet, selected.id) : null;
  const entriesOf = (rows: MeetRow[]): MeetEntry[] => rows.flatMap((row) => { const person = known.current.get(row.person_id); return person ? [{ row, person }] : []; });
  const incoming = entriesOf(incomingRequests(meet));
  const sent = entriesOf(sentRequests(meet));
  const [meetBusy, setMeetBusy] = useState(false);
  const [noteFor, setNoteFor] = useState<HubDirectoryPerson | null>(null);
  const [celebrate, setCelebrate] = useState<HubDirectoryPerson | null>(null);
  const meetFailed = (message?: string) => toast.error(message || "That didn’t go through. Please try again.");
  // Unawaited: a failed email never blocks the match, and the function emails each match only once.
  const matchEmail = (person: HubDirectoryPerson) => { void supabase.functions.invoke("hub-meet-match-email", { body: { personId: person.id } }).catch(() => undefined); };
  const sendRequest = async (person: HubDirectoryPerson, note: string) => {
    setMeetBusy(true);
    const { data, error } = await supabase.rpc("hub_meet_send", { p_event_slug: HUB_EVENT_SLUG, p_person_id: person.id, p_note: note });
    setMeetBusy(false);
    if (error) { meetFailed(error.message); return; }
    setNoteFor(null);
    await onMeetChange();
    if (data === "matched") { setCelebrate(person); matchEmail(person); }
  };
  const respond = async ({ row, person }: MeetEntry, action: "accept" | "not_now" | "undo") => {
    setMeetBusy(true);
    const { error } = await supabase.rpc("hub_meet_respond", { p_request_id: row.request_id, p_action: action });
    setMeetBusy(false);
    if (error) { meetFailed(error.message); void onMeetChange(); return; }
    await onMeetChange();
    if (action === "accept") { setCelebrate(person); matchEmail(person); }
    if (action === "not_now") toast(`Removed ${person.first_name} from your list`, { action: { label: "Undo", onClick: () => void respond({ row, person }, "undo") } });
  };
  const withdraw = async ({ row, person }: MeetEntry) => {
    setMeetBusy(true);
    const { error } = await supabase.rpc("hub_meet_withdraw", { p_request_id: row.request_id });
    setMeetBusy(false);
    if (error) meetFailed(error.message); else toast(`Request to ${person.first_name} withdrawn`);
    await onMeetChange();
  };

  const share = async (person: HubDirectoryPerson) => {
    const url = `${window.location.origin}/hub/people/${slugOf(person)}`;
    try {
      if (navigator.share) await navigator.share({ title: `${person.first_name} ${person.last_name}`, url });
      else { await navigator.clipboard.writeText(url); toast.success("Profile link copied"); }
    } catch { /* Sharing was dismissed. */ }
  };

  const roleChips = [{ value: "all", label: "All" }, ...HUB_ROLES.map((item) => ({ value: item, label: item === "community guest" ? "Community guests" : item === "team" ? "Team" : `${roleLabel(item)}s` }))];
  const clearFilters = () => { setLocation(""); setRole("all"); setDay("all"); setVertical("all"); setObjective("all"); setExpertise("all"); setVisibleCount(48); };
  const applied = [
    role !== "all" && { key: "role", label: roleChips.find((item) => item.value === role)?.label ?? roleLabel(role), clear: () => setRole("all") },
    day !== "all" && { key: "day", label: HUB_DAY_NAMES[Number(day) - 1] ?? `Day ${day}`, clear: () => setDay("all") },
    vertical !== "all" && { key: "vertical", label: vertical, clear: () => setVertical("all") },
    objective !== "all" && { key: "objective", label: objective, clear: () => setObjective("all") },
    expertise !== "all" && { key: "expertise", label: expertise, clear: () => setExpertise("all") },
    location.trim() !== "" && { key: "location", label: location.trim(), clear: () => setLocation("") },
  ].filter((item): item is { key: string; label: string; clear: () => void } => Boolean(item));
  const changeFilters = (next: Partial<PeopleFilters>) => {
    if (next.role !== undefined) setRole(next.role);
    if (next.day !== undefined) setDay(next.day);
    if (next.vertical !== undefined) setVertical(next.vertical);
    if (next.objective !== undefined) setObjective(next.objective);
    if (next.expertise !== undefined) setExpertise(next.expertise);
    if (next.location !== undefined) setLocation(next.location);
    setVisibleCount(48);
  };
  const selectedIsMe = selected?.id === myId;
  const selectedLinkedin = selected ? safeHubUrl(selected.linkedin_url) : null;
  const selectedWebsite = selected ? safeHubUrl(selected.website) : null;

  return (
    <div className="hub-people-page">
      {collapsed && tab === "everyone" && <div className="hub-people-compact lg:hidden" aria-label="People toolbar">
        <span className="font-display text-lg font-extrabold">People <span className="ml-2 text-sm font-medium text-hub-muted">· {filtered.length}</span></span>
        <div className="ml-auto flex gap-1">
          <Button variant="ghost" size="icon" title="Search participants" aria-label="Search participants" onClick={() => revealControls(false)} className="hub-focus h-11 w-11 text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground"><Search className="!h-5 !w-5" /></Button>
          <Button variant="ghost" size="icon" title="Filter participants" aria-label="Filter participants" onClick={() => revealControls(true)} className="hub-focus h-11 w-11 text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground"><SlidersHorizontal className="!h-5 !w-5" /></Button>
        </div>
      </div>}
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-4xl font-extrabold">People</h1>
        <Button asChild variant="ghost" size="icon" title="My QR card" className="hub-focus h-11 w-11 text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground lg:hidden"><Link to={`/hub/people/${slugOf(mine)}`} state={{ qr: true, fromList: true }} aria-label="My QR card"><QrCode className="!h-6 !w-6" /></Link></Button>
      </div>
      <MeetTabs tab={tab} onChange={setTab} requests={incoming.length} />
      {tab === "requests" ? <MeetRequests incoming={incoming} sent={sent} busy={meetBusy} linkTo={(person) => `/hub/people/${slugOf(person)}${tabQuery}`} onAccept={(entry) => void respond(entry, "accept")} onNotNow={(entry) => void respond(entry, "not_now")} onWithdraw={(entry) => void withdraw(entry)} /> : <>
      {tab === "everyone" && <section ref={controls} className="mt-3 scroll-mt-16 lg:mt-5" aria-label="Directory filters">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-hub-muted" />
            <Input ref={searchInput} value={search} onChange={(event) => setSearch(event.target.value)} placeholder={known.current.size > 0 ? `Search ${known.current.size} people` : "Search people"} title="Search names, organizations, expertise" aria-label="Search participants" className="h-11 rounded-xl border-hub-border bg-hub-surface pl-12 text-base text-hub-foreground placeholder:text-hub-muted lg:h-12 lg:text-sm" />
          </div>
          <Button variant="outline" aria-label={applied.length > 0 ? `Filters, ${applied.length} applied` : "Filters"} aria-haspopup="dialog" onClick={() => setShowFilters(true)} className={`hub-focus relative h-11 w-11 shrink-0 gap-2 rounded-xl px-0 text-sm font-semibold text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground lg:h-12 lg:w-auto lg:px-4 ${applied.length > 0 ? "border-[#1E2B6E]/20 bg-hub-raised text-[#1E2B6E]" : "border-hub-border bg-hub-surface"}`}>
            <SlidersHorizontal className="!h-5 !w-5 lg:!h-4 lg:!w-4" /><span className="max-lg:sr-only">Filters</span>
            {applied.length > 0 && <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-hub-accent px-1 text-[11px] font-bold leading-none text-white" aria-hidden="true">{applied.length}</span>}
          </Button>
        </div>
        {applied.length > 0 && <div className="mt-3 flex items-start gap-2">
          <ul className="flex flex-1 flex-wrap gap-2" aria-label="Applied filters">
            {applied.map((item) => <li key={item.key}><button type="button" onClick={item.clear} aria-label={`Remove filter ${item.label}`} className="hub-focus inline-flex h-9 max-w-[16rem] items-center gap-1.5 rounded-full border border-[#1E2B6E]/15 bg-hub-raised pl-3.5 pr-2.5 text-sm font-semibold text-[#1E2B6E]"><span className="truncate">{item.label}</span><X className="h-4 w-4 shrink-0" /></button></li>)}
          </ul>
          <button type="button" onClick={clearFilters} className="hub-focus h-9 shrink-0 rounded-md px-2 text-sm font-bold text-[#1E2B6E] hover:underline">Clear</button>
        </div>}
      </section>}

      <div ref={controlsEnd} className="h-px" aria-hidden="true" />
      <p className="sr-only" role="status">{loading ? "Loading participants…" : `${filtered.length} ${filtered.length === 1 ? "person" : "people"}`}</p>

      {!loading && filtered.length === 0 ? (
        <div className="mt-5 rounded-3xl border border-dashed border-hub-border p-10 text-center">
          <UserRound className="mx-auto h-8 w-8 text-hub-muted" />
          <h2 className="mt-4 font-display text-xl">{contactsOnly ? "No contacts yet" : "No matching profiles"}</h2>
          <p className="mt-2 text-sm text-hub-muted">{contactsOnly ? "People you agree to meet and people you bookmark appear here." : "Try a broader search or clear the filters."}</p>
        </div>
      ) : (
        <ul className="hub-people-list mt-4 border border-hub-border bg-hub-surface">
          {groups.map((group) => <li key={group.letter} className="hub-people-group">
            <h2 className="hub-people-letter">{group.letter}</h2>
            <ul className="hub-people-group-rows">
          {group.people.map((person) => {
            const own = person.id === myId;
            const line = titleLine(person);
            const linkedin = safeHubUrl(person.linkedin_url);
            const isSaved = saved.has(person.id);
            const status = own ? "none" : meetStatus(meet, person.id);
            return (
              <li key={person.id} className="hub-person-row">
                <Avatar person={person} own={own} />
                <div className="min-w-0 flex-1">
                  <Link to={`/hub/people/${slugOf(person)}${tabQuery}`} state={{ fromList: true }} className="hub-person-link block text-base font-bold leading-snug text-hub-foreground">
                    {person.first_name} {person.last_name}{own && <span className="font-normal text-hub-muted"> (you)</span>}
                  </Link>
                  <div className="lg:hidden">
                    {line && <p className="mt-0.5 truncate text-sm leading-snug text-hub-muted" title={line}>{line}</p>}
                    <div className="hub-person-role-line mt-0.5 text-sm leading-snug">
                      <span className="hub-person-role font-semibold">{person.roles.map(roleLabel).join(", ")}</span>
                      {status !== "none" && <><span aria-hidden="true" className="text-hub-muted">·</span><MeetLabel status={status} /></>}
                    </div>
                  </div>
                  <div className="hidden lg:block">
                    {line ? <p className="mt-0.5 line-clamp-2 text-sm leading-snug text-hub-muted" title={line}>{line}</p> : own ? <p className="mt-0.5 text-sm font-medium leading-snug text-hub-accent">Add your title and organization</p> : null}
                    <div className="mt-1.5 flex flex-wrap gap-1.5"><RoleChips roles={person.roles} /></div>
                  </div>
                </div>
                <div className="relative z-10 flex shrink-0 items-center gap-1">
                  {status !== "none" ? <div className="mr-2 hidden lg:block"><MeetLabel status={status} /></div> : person.expertise_tags.slice(0, 2).map((tag) => <span key={tag} className="mr-2 hidden rounded-full bg-hub px-3 py-1 text-xs text-hub-muted lg:inline">{tag}</span>)}
                  {own ? (profileCompleteness(me.person) < 100 && <button type="button" onClick={onCompleteProfile} className="hub-focus hidden rounded-md px-2 py-2 text-sm font-bold text-hub-foreground hover:underline lg:inline-flex">Complete profile</button>) : <>
                    {linkedin && <a href={linkedin} target="_blank" rel="noreferrer" aria-label={`${person.first_name} ${person.last_name} on LinkedIn`} className="hub-focus hidden h-10 w-10 items-center justify-center rounded-full text-hub-muted hover:bg-hub-raised hover:text-hub-foreground sm:flex"><Linkedin className="h-[18px] w-[18px]" /></a>}
                    <Button variant="ghost" type="button" onClick={() => void toggleSaved(person)} aria-pressed={isSaved} aria-label={isSaved ? `Remove ${person.first_name} ${person.last_name} from my contacts` : `Save ${person.first_name} ${person.last_name} to my contacts`} className={`hub-focus flex h-11 w-11 items-center justify-center rounded-full p-0 hover:bg-hub-raised ${isSaved ? "text-hub-accent hover:text-hub-accent" : "text-hub-muted hover:text-hub-foreground"}`}><Bookmark className="!h-5 !w-5" fill={isSaved ? "currentColor" : "none"} /></Button>
                  </>}
                </div>
              </li>
            );
          })}
            </ul>
          </li>)}
        </ul>
      )}

      {visibleCount < filtered.length && <div className="mt-7 text-center"><Button variant="outline" onClick={() => setVisibleCount((count) => count + 48)} className="border-hub-border bg-transparent text-hub-foreground hover:bg-hub-surface hover:text-hub-foreground">Show more people</Button></div>}
      </>}

      <Dialog open={Boolean(selected)} onOpenChange={(open) => { if (!open) onClose(); }}>
        <DialogContent aria-describedby={undefined} onOpenAutoFocus={(event) => { event.preventDefault(); (event.currentTarget as HTMLElement).focus(); }} className="hub-light hub-profile-sheet flex focus:outline-none max-h-[90vh] flex-col gap-0 overflow-y-auto border-hub-border bg-hub-surface p-0 text-hub-foreground sm:max-w-2xl sm:rounded-3xl [&>button]:hidden">
          {selected && <>
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-hub-border px-2 sm:hidden">
              <DialogClose aria-label="Back to people" className="hub-focus flex h-11 w-11 items-center justify-center rounded-full text-hub-foreground"><ChevronLeft className="h-6 w-6" /></DialogClose>
              <span className="font-display text-base font-bold">Profile</span>
              <button type="button" onClick={() => void share(selected)} aria-label="Share profile" className="hub-focus flex h-11 w-11 items-center justify-center rounded-full text-hub-foreground"><Share className="h-5 w-5" /></button>
            </div>
            <DialogClose aria-label="Close" className="hub-focus absolute right-5 top-5 hidden h-9 w-9 items-center justify-center rounded-full text-hub-muted hover:bg-hub-raised hover:text-hub-foreground sm:flex"><X className="h-5 w-5" /></DialogClose>

            {selectedIsMe && ownMode === "qr" ? (
              <div className="flex flex-1 flex-col items-center gap-5 px-5 pb-8 pt-8 text-center sm:p-10">
                <DialogTitle className="font-display text-2xl font-extrabold leading-tight">My QR card</DialogTitle>
                <div className="rounded-2xl border border-hub-border bg-white p-4"><QRCodeSVG value={`${window.location.origin}/hub/people/${slugOf(selected)}`} size={208} fgColor="#1E2B6E" level="M" title={`QR code for ${selected.first_name} ${selected.last_name}’s Hub profile`} /></div>
                <div>
                  <p className="font-display text-lg font-bold">{selected.first_name} {selected.last_name}</p>
                  {titleLine(selected) && <p className="mt-1 text-sm text-hub-muted">{titleLine(selected)}</p>}
                </div>
                <p className="max-w-sm text-sm leading-relaxed text-hub-muted">{listed ? "Other Hub participants can scan this to open your profile and save you as a contact." : "You’re hidden from the directory, so this code won’t open your profile for others yet. Change that in your privacy choices."}</p>
                <button type="button" onClick={() => setOwnMode("mine")} className="hub-focus mt-auto rounded-md px-2 py-2 text-sm font-bold text-[#1E2B6E] hover:underline">Back to my profile</button>
              </div>
            ) : (
            <div className="flex flex-1 flex-col gap-6 px-5 pb-8 pt-7 sm:p-10">
              {selectedIsMe && ownMode === "preview" && <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-hub px-4 py-3 text-sm sm:mr-10" role="status">
                <span className="text-hub-muted">{listed ? "This is how other participants see you." : "You’re hidden from the directory, so others can’t open this yet."}</span>
                <button type="button" onClick={() => setOwnMode("mine")} className="hub-focus rounded-md font-bold text-[#1E2B6E] hover:underline">Back to my view</button>
              </div>}
              <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:gap-6 sm:pr-10 sm:text-left">
                <Avatar person={selected} size="large" own={selectedIsMe} />
                <div className="min-w-0">
                  <DialogTitle className="font-display text-2xl font-extrabold leading-tight sm:text-[1.75rem]">{selected.first_name} {selected.last_name}{ownView && <span className="ml-2 text-base font-medium text-hub-muted">(you)</span>}</DialogTitle>
                  {titleLine(selected) ? <p className="mt-2 text-base leading-snug text-hub-muted">
                    {selected.title.trim()}{selected.title.trim() && selected.affiliation.trim() && <span className="max-sm:hidden">, </span>}<span className="max-sm:block">{selected.affiliation.trim()}</span>
                  </p> : ownView && <AddPrompt onClick={onCompleteProfile} className="mt-2 rounded-xl px-3.5 py-1.5">Add your title and organization</AddPrompt>}
                  <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5 sm:justify-start">
                    <RoleChips roles={selected.roles} />
                    {selected.city_country && <span className="text-sm text-hub-muted">{selected.city_country}</span>}
                  </div>
                </div>
              </div>

              {selected.bio
                ? <p className="whitespace-pre-line text-base leading-7 text-hub-foreground/85 max-sm:order-2">{selected.bio}</p>
                : ownView && <AddPrompt onClick={onCompleteProfile} className="w-full justify-start rounded-2xl px-5 py-4 text-left max-sm:order-2">Add a short bio: what you work on and who you’d like to meet</AddPrompt>}

              {matchLine && <p className="flex items-center gap-3 rounded-2xl bg-[#E8F4EC] px-5 py-3 text-sm font-semibold text-[#1F6B3A] max-sm:order-2"><Check className="h-4 w-4 shrink-0" />{matchLine}</p>}

              {(selected.expertise_tags.length > 0 || selected.objectives.length > 0 || ownView) && <div className="grid gap-6 max-sm:order-3 sm:grid-cols-2">
                {(selected.expertise_tags.length > 0 || ownView) && <div><h3 className="text-sm font-semibold text-hub-muted">Expertise</h3><div className="mt-2.5 flex flex-wrap gap-2">{selected.expertise_tags.length > 0 ? selected.expertise_tags.map((item) => <span key={item} className="rounded-full bg-hub px-3.5 py-1.5 text-sm">{item}</span>) : <AddPrompt onClick={onCompleteProfile} className="rounded-full px-3.5 py-1.5">Add expertise</AddPrompt>}</div></div>}
                {(selected.objectives.length > 0 || ownView) && <div><h3 className="text-sm font-semibold text-hub-muted">Looking for</h3><div className="mt-2.5 flex flex-wrap gap-2">{selected.objectives.length > 0 ? selected.objectives.map((item) => <span key={item} className="rounded-full bg-hub-raised px-3.5 py-1.5 text-sm text-[#1E2B6E]">{item}</span>) : <AddPrompt onClick={onCompleteProfile} className="rounded-full px-3.5 py-1.5">Add what you’re looking for</AddPrompt>}</div></div>}
              </div>}

              {ownView && <div className="rounded-2xl bg-hub px-5 py-4 max-sm:order-3">
                <h3 className="text-sm font-semibold text-hub-muted">What others can see</h3>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
                  <span className={listed ? "" : "text-hub-muted"}>{listed ? "Listed in the directory" : "Hidden from the directory"}</span>
                  <span className={me.membership.share_email ? "" : "text-hub-muted"}>{me.membership.share_email ? "Email shared" : "Email hidden"}</span>
                  <span className={me.membership.share_phone ? "" : "text-hub-muted"}>{me.membership.share_phone ? "Phone shared" : "Phone hidden"}</span>
                  <button type="button" onClick={onOpenPrivacy} className="hub-focus ml-auto rounded-md font-bold text-[#1E2B6E] hover:underline">Change</button>
                </div>
              </div>}

              <div className="max-sm:order-1 sm:border-t sm:border-hub-border sm:pt-6">
                {ownView ? <div className="flex flex-wrap items-center gap-2.5">
                  <Button onClick={onCompleteProfile} className="hub-primary hub-focus h-12 rounded-xl px-5 text-sm font-bold max-sm:flex-1">Edit my profile</Button>
                  <Button variant="outline" onClick={() => setOwnMode("qr")} className="hub-focus h-12 gap-2 rounded-xl border-hub-border bg-hub-surface px-4 text-sm font-bold text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground"><QrCode className="h-4 w-4" />My QR card</Button>
                  <button type="button" onClick={() => setOwnMode("preview")} className="hub-focus rounded-md px-1 py-2 text-sm font-bold text-[#1E2B6E] hover:underline max-sm:w-full sm:ml-auto"><Eye className="mr-1.5 inline h-4 w-4 sm:hidden" />Preview as others see me</button>
                </div> : <>
                <MeetPanel person={selected} status={meetStatus(meet, selected.id)} note={selectedRequest?.direction === "incoming" ? selectedRequest.note : ""} canSend={listed} accepts={selected.accepts_meet !== false} busy={meetBusy}
                  onStart={() => setNoteFor(selected)} onShowMe={onOpenPrivacy}
                  onWithdraw={() => { if (selectedRequest) void withdraw({ row: selectedRequest, person: selected }); }}
                  onAccept={() => { if (selectedRequest) void respond({ row: selectedRequest, person: selected }, "accept"); }}
                  onNotNow={() => { if (selectedRequest) void respond({ row: selectedRequest, person: selected }, "not_now"); }} />
                <div className="flex flex-wrap items-center gap-2.5">
                  <Button variant="outline" onClick={() => void toggleSaved(selected)} disabled={selectedIsMe} aria-pressed={saved.has(selected.id)} className="hub-focus h-12 gap-2 rounded-xl border-hub-border bg-hub-surface px-5 text-sm font-bold text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground max-sm:flex-1"><Bookmark className="h-4 w-4" fill={saved.has(selected.id) ? "currentColor" : "none"} />{saved.has(selected.id) ? "Saved to contacts" : "Save contact"}</Button>
                  {selected.email && <Button asChild variant="outline" className={secondary}><a href={`mailto:${selected.email}`} aria-label="Email"><Mail className="h-4 w-4 sm:mr-2" /><span className="max-sm:hidden">Email</span></a></Button>}
                  {selected.phone && <Button asChild variant="outline" className={secondary}><a href={`tel:${selected.phone}`} aria-label="Call"><Phone className="h-4 w-4 sm:mr-2" /><span className="max-sm:hidden">Call</span></a></Button>}
                  {selectedLinkedin && <Button asChild variant="outline" className={secondary}><a href={selectedLinkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn"><Linkedin className="h-4 w-4 sm:mr-2" /><span className="max-sm:hidden">LinkedIn</span></a></Button>}
                  {selectedWebsite && <Button asChild variant="outline" className={secondary}><a href={selectedWebsite} target="_blank" rel="noreferrer" aria-label="Website"><Globe className="h-4 w-4 sm:mr-2" /><span className="max-sm:hidden">Website</span></a></Button>}
                  <button type="button" onClick={() => downloadVCard(selected, slugOf(selected))} className="hub-focus ml-auto hidden rounded-md px-1 py-2 text-sm font-bold text-[#1E2B6E] hover:underline sm:block">Download vCard</button>
                </div>
                {selected.email && <p className="mt-3 text-xs text-hub-muted">Email is shown because {selected.first_name} chose to share it.</p>}
                </>}
              </div>

              {!ownView && <button type="button" onClick={() => downloadVCard(selected, slugOf(selected))} className="hub-focus order-4 mx-auto mt-auto rounded-md px-2 py-2 text-sm font-bold text-[#1E2B6E] sm:hidden">Download vCard</button>}
            </div>
            )}
          </>}
        </DialogContent>
      </Dialog>
      <PeopleFilterSheet open={showFilters && tab === "everyone"} onClose={() => setShowFilters(false)} filters={{ role, day, vertical, objective, expertise, location }} onChange={changeFilters} onClear={clearFilters} expertiseOptions={expertiseOptions} count={filtered.length} loading={loading} />
      <MeetNoteSheet person={noteFor} busy={meetBusy} onCancel={() => setNoteFor(null)} onSend={(note) => { if (noteFor) void sendRequest(noteFor, note); }} />
      <MeetMatchScreen me={mine} person={celebrate} onContacts={() => { setCelebrate(null); navigate("/hub/people?tab=contacts", { replace: Boolean(slug) }); }} onRequests={() => { setCelebrate(null); navigate("/hub/people?tab=requests", { replace: Boolean(slug) }); }} />
    </div>
  );
}

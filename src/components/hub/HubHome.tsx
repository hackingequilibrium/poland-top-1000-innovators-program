import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Bell, Bus, Check, ChevronRight, Layers, MapPin, Pin, RefreshCw, Search, TriangleAlert, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { SummitLocation2026 } from "@/lib/locations2026";
import {
  currentOrNextDay, DAY_DATES, HUB_EVENT_ID, HUB_EVENT_SLUG, nextAgendaItem, sessionEndTimestamp, sessionStartTimestamp,
  type HubAgendaItem, type HubAnnouncement, type HubDirectoryPerson, type HubProfile,
} from "@/lib/hub";
import { toast } from "sonner";
import { personSlug, pickSuggestions, suggestPeople, titleLine } from "@/lib/hubContacts";
import type { MeetRow } from "@/lib/hubMeet";
import {
  agendaCalendar, dualTimeLabel, eventDateRange, getReadySteps, greeting, profileSteps, relativeDay, sessionStatus, shortDayLabel, showAllSetLine, summitPhase, venueDate, type HubEventDates,
} from "@/lib/hubHome";
import { bannerUpdate, isImportantUpdate, pinnedUpdates, updateCategory, updateHeadline } from "@/lib/hubUpdates";
import type { HubView } from "./HubShell";
import { HubPhoto } from "./HubPhoto";
import { Button } from "@/components/ui/button";

const CARD = "rounded-2xl border border-hub-border bg-hub-surface p-5 sm:p-6";
const LABEL = "text-xs font-bold text-hub-muted";
const OUTLINE = "h-11 rounded-lg border-hub-border bg-hub-surface text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground";
const TEXT_LINK = "shrink-0 text-sm font-bold text-[hsl(var(--hub-action))] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--hub-action))]";
const BROWSE_TINTS = ["bg-[#FBDDE0] text-[#B4232B]", "bg-[#E9DDF7] text-[#5B2A91]", "bg-[#FCEBC8] text-[#8A5A00]"];
const startOf = (item: HubAgendaItem) => sessionStartTimestamp(item.dayNumber, item.session.time);

/** One quiet line in a list: used for the to-do list and for things that have nothing to say yet. */
function Row({ icon, title, detail, done = false, onClick }: { icon?: React.ReactNode; title: string; detail?: string; done?: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3 py-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--hub-action))]">
      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${done ? "bg-hub-success/15 text-hub-success" : "bg-hub-raised text-hub-foreground"}`}>
        {done ? <Check className="h-4 w-4" /> : icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block text-sm font-semibold ${done ? "text-hub-muted" : ""}`}>{title}</span>
        {detail && <span className="mt-0.5 block text-xs text-hub-muted">{detail}</span>}
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-hub-muted" />
    </button>
  );
}

export function HubHome({ profile, items, announcements, readIds, meet, locations, event, onNavigate, onEditProfile }: {
  profile: HubProfile; items: HubAgendaItem[]; announcements: HubAnnouncement[]; readIds: Set<string>; meet: MeetRow[];
  locations: SummitLocation2026[]; event: HubEventDates; onNavigate: (view: HubView) => void; onEditProfile: () => void;
}) {
  const navigate = useNavigate();
  const [now, setNow] = useState(() => Date.now());
  const [people, setPeople] = useState<HubDirectoryPerson[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());
  const [shuffles, setShuffles] = useState(0);
  const { person, membership } = profile;
  const allSetKey = `hub-all-set:${person.id}`;
  const [allSetOpen, setAllSetOpen] = useState(() => {
    try { return showAllSetLine(localStorage.getItem(allSetKey), sessionStorage.getItem(allSetKey) === "1"); } catch { return true; }
  });

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      const all: HubDirectoryPerson[] = [];
      for (let offset = 0; offset < 1000; offset += 100) {
        const { data, error } = await supabase.rpc("hub_directory", { p_event_slug: HUB_EVENT_SLUG, p_search: "", p_role: "", p_day: null, p_limit: 100, p_offset: offset });
        if (error) break;
        all.push(...(data ?? []));
        if (!data || data.length < 100) break;
      }
      const [saved, hidden] = await Promise.all([
        supabase.from("hub_saved_contacts").select("contact_person_id").eq("event_id", HUB_EVENT_ID).eq("owner_person_id", person.id),
        supabase.from("hub_hidden_suggestions").select("hidden_person_id").eq("event_id", HUB_EVENT_ID).eq("owner_person_id", person.id),
      ]);
      if (active) {
        setPeople(all);
        setSavedIds(new Set((saved.data ?? []).map((row) => row.contact_person_id)));
        setHiddenIds(new Set((hidden.data ?? []).map((row) => row.hidden_person_id)));
      }
    })();
    return () => { active = false; };
  }, [person.id]);

  const { phase, daysUntil } = summitPhase(now, event);
  const viewerTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const timeLabel = (item: HubAgendaItem) => {
    const start = startOf(item);
    return start === null ? item.session.time.split("–")[0] : dualTimeLabel(start, event.timezone, viewerTimezone);
  };

  const selectedDay = currentOrNextDay(membership.access_days, now);
  const location = locations.find((candidate) => candidate.day_number === selectedDay);
  const dayLabel = DAY_DATES[selectedDay] ? shortDayLabel(DAY_DATES[selectedDay]) : "";
  const next = nextAgendaItem(items, now);
  const status = next ? sessionStatus(startOf(next), sessionEndTimestamp(next.dayNumber, next.session.time), now) : null;
  const later = next ? items.filter((item) => item.dayNumber === next.dayNumber && item.key !== next.key && (startOf(item) ?? 0) > (startOf(next) ?? 0)).slice(0, 3) : [];
  const nextDay = next ? relativeDay(DAY_DATES[next.dayNumber], now, event.timezone) : null;
  const nextLocation = next ? locations.find((candidate) => candidate.day_number === next.dayNumber) : undefined;
  const first = useMemo(() => items.filter((item) => item.dayNumber >= 1 && !item.session.transport).sort((a, b) => (startOf(a) ?? 0) - (startOf(b) ?? 0))[0] ?? null, [items]);
  const workshop = items.find((item) => item.assignment && item.dayNumber === selectedDay) ?? items.find((item) => item.assignment);
  const pinned = pinnedUpdates(announcements, now);
  // A pinned update already has its own row, so the "new" banner points to something else.
  const unreadUpdate = bannerUpdate(announcements.filter((update) => !pinned.includes(update)), readIds);
  const ready = getReadySteps(person, membership);
  const profileProgress = profileSteps(person);
  const profileIncomplete = profileProgress.done < profileProgress.total;
  const savedCount = savedIds.size;
  // Only real matches with the viewer's profile are suggested; the rest of the row invites browsing.
  const pool = useMemo(() => suggestPeople({
    id: person.id, objectives: person.objectives, expertise_tags: person.expertise_tags, verticals: person.verticals,
    city_country: person.city_country, access_days: membership.access_days,
  }, people), [person, membership.access_days, people]);
  // People already saved, asked or matched, and those the viewer hid, give their place to new faces.
  const skipIds = useMemo(() => new Set([...hiddenIds, ...savedIds, ...meet.filter((row) => row.direction === "outgoing" || row.state === "matched").map((row) => row.person_id)]), [hiddenIds, savedIds, meet]);
  const today = venueDate(now, event.timezone);
  const shuffleKey = `hub-suggestions:${person.id}:${today}`;
  useEffect(() => {
    try { setShuffles(Number(sessionStorage.getItem(shuffleKey)) || 0); } catch { setShuffles(0); }
  }, [shuffleKey]);
  const { picks: matches, pages: matchPages } = useMemo(
    () => pickSuggestions(pool, { seed: `${person.id}:${today}`, offset: shuffles, limit: phase === "during" ? 2 : 3, excludeIds: skipIds }),
    [pool, person.id, today, shuffles, phase, skipIds],
  );
  const showDifferentPeople = () => {
    const next = shuffles + 1;
    setShuffles(next);
    try { sessionStorage.setItem(shuffleKey, String(next)); } catch { /* The next set still shows; it just won't survive a reload. */ }
  };
  const setHidden = async (other: HubDirectoryPerson, hide: boolean) => {
    const apply = (hidden: boolean) => setHiddenIds((current) => { const next = new Set(current); if (hidden) next.add(other.id); else next.delete(other.id); return next; });
    apply(hide);
    const { error } = hide
      ? await supabase.from("hub_hidden_suggestions").upsert({ event_id: HUB_EVENT_ID, owner_person_id: person.id, hidden_person_id: other.id }, { onConflict: "event_id,owner_person_id,hidden_person_id", ignoreDuplicates: true })
      : await supabase.from("hub_hidden_suggestions").delete().eq("event_id", HUB_EVENT_ID).eq("owner_person_id", person.id).eq("hidden_person_id", other.id);
    if (error) { apply(!hide); toast.error("Couldn’t update your suggestions. Please try again."); return; }
    if (hide) toast(`${other.first_name} won’t be suggested again`, { action: { label: "Undo", onClick: () => void setHidden(other, false) } });
  };
  const others = useMemo(() => people.filter((other) => other.id !== person.id && !matches.some((match) => match.person.id === other.id)).slice(0, 3), [people, person.id, matches]);
  const hasGoals = person.objectives.length + person.expertise_tags.length + person.verticals.length > 0;
  const browseLabel = people.length > 0 ? `all ${people.length} people` : "people";

  const allSet = phase === "before" && ready.open.length === 0;
  useEffect(() => {
    if (!allSet || !allSetOpen) return;
    try {
      if (localStorage.getItem(allSetKey) === null) localStorage.setItem(allSetKey, "seen");
      sessionStorage.setItem(allSetKey, "1");
    } catch { /* Without storage the line simply shows again. */ }
  }, [allSet, allSetOpen, allSetKey]);
  const dismissAllSet = () => {
    setAllSetOpen(false);
    try { localStorage.setItem(allSetKey, "dismissed"); } catch { /* Nothing to remember it with. */ }
  };
  const slugSource = useMemo(() => [...people.filter((other) => other.id !== person.id), { id: person.id, first_name: person.first_name, last_name: person.last_name }], [people, person]);

  const subtitle = phase === "before"
    ? <>The summit starts {daysUntil <= 1 ? <strong className="font-bold text-hub-foreground">tomorrow</strong> : <>in <strong className="font-bold text-hub-foreground">{daysUntil} days</strong></>}.</>
    : phase === "during"
      ? `Day ${selectedDay} · ${dayLabel} · ${location?.venue || next?.day.venue || ""}`
      : "Summit II has wrapped up. Thank you for being part of it.";
  const firstLocation = first ? locations.find((candidate) => candidate.day_number === first.dayNumber) : undefined;
  const firstDay = first ? relativeDay(DAY_DATES[first.dayNumber], now, event.timezone) : null;
  const shuttleUpdate = firstDay === "Tomorrow" ? announcements.find((update) => updateCategory(update.category) === "transport") : undefined;

  const showQrCard = () => navigate(`/hub/people/${personSlug(person, slugSource)}`, { state: { fromList: true, qr: true } });
  const addToCalendar = () => {
    const entries = items.flatMap((item) => {
      const start = startOf(item);
      const end = sessionEndTimestamp(item.dayNumber, item.session.time);
      if (start === null || end === null) return [];
      const place = locations.find((candidate) => candidate.day_number === item.dayNumber);
      return [{ uid: `${item.key}@top1000-hub`, title: item.group?.title || item.session.title, start, end, location: [item.group?.room, place?.venue || item.day.venue, place?.address].filter(Boolean).join(", ") }];
    });
    const url = URL.createObjectURL(new Blob([agendaCalendar(entries, Date.now())], { type: "text/calendar;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "top-1000-summit-agenda.ics";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const firstLine = first ? (/^registration/i.test(first.session.title) ? `Registration opens ${timeLabel(first)}` : `${first.group?.title || first.session.title} · ${timeLabel(first)}`) : "";

  return <div>
    <section className="mb-6">
      <p className="hidden text-xs font-bold text-hub-accent lg:block">Top 1000 Innovators Summit II · {eventDateRange(event)}</p>
      <h1 className="font-display text-[28px] font-extrabold leading-tight lg:mt-3 lg:text-3xl">{greeting(new Date(now).getHours())}, {person.first_name || "there"}</h1>
      <p className="mt-2 text-base text-hub-muted">{subtitle}</p>
    </section>

    {pinned.map((update) => (
      <button key={update.id} type="button" onClick={() => onNavigate("updates")} className="hub-focus mb-5 flex w-full items-center gap-3 rounded-2xl border border-hub-border bg-hub-surface px-4 py-3 text-left sm:px-5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-hub-raised text-[hsl(var(--hub-action))]"><Pin className="h-4 w-4" aria-hidden="true" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-bold text-hub-muted">Pinned{readIds.has(update.id) ? "" : " · New"}</span>
          <span className="block truncate text-sm font-bold sm:text-base">{update.title}</span>
        </span>
        <span className="shrink-0 text-sm font-bold text-[hsl(var(--hub-action))]">View</span>
      </button>
    ))}

    {unreadUpdate && (
      <button type="button" onClick={() => onNavigate("updates")} className="mb-5 flex w-full items-center gap-3 rounded-2xl border border-[hsl(358_70%_88%)] bg-[hsl(var(--hub-soft-red))] px-4 py-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--hub-action))] sm:px-5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-hub-accent text-white">
          {isImportantUpdate(unreadUpdate) ? <TriangleAlert className="h-4 w-4" aria-hidden="true" /> : <Bell className="h-4 w-4" aria-hidden="true" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-bold text-hub-accent">{isImportantUpdate(unreadUpdate) ? "Important update" : "New update"}</span>
          <span className="block truncate text-sm font-bold sm:text-base">{updateHeadline(unreadUpdate)}</span>
        </span>
        <span className="shrink-0 text-sm font-bold text-[hsl(var(--hub-action))]">View</span>
      </button>
    )}

    {allSet && allSetOpen && (
      <div role="status" className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-hub-success/25 bg-hub-success/10 px-4 py-3 sm:px-5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-hub-success text-white"><Check className="h-4 w-4" aria-hidden="true" /></span>
        <p className="min-w-0 flex-1 basis-48 text-sm sm:text-base"><strong className="font-bold">You’re all set.</strong> Your profile is ready for the summit.</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <button type="button" onClick={showQrCard} className="hub-focus rounded-md py-1 text-sm font-bold text-hub-success underline-offset-4 hover:underline">Show my QR card</button>
          <span className="h-4 w-px bg-hub-success/30" aria-hidden="true" />
          <button type="button" onClick={addToCalendar} className="hub-focus rounded-md py-1 text-sm font-bold text-hub-success underline-offset-4 hover:underline">Add agenda to calendar</button>
          <button type="button" onClick={dismissAllSet} aria-label="Close" className="hub-focus -mr-1 flex h-8 w-8 items-center justify-center rounded-full text-hub-success hover:bg-hub-success/15"><X className="h-4 w-4" aria-hidden="true" /></button>
        </div>
      </div>
    )}

    <div className="grid items-start gap-5 lg:grid-cols-[2.05fr_1fr]">
      <div className="min-w-0 space-y-5">
        {phase === "before" && !allSet && <section className={CARD} aria-labelledby="hub-ready-title">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="hub-ready-title" className="text-lg font-bold">Get ready</h2>
            <p className="text-sm text-hub-muted">{ready.doneCount} of {ready.total} done</p>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-hub-raised" role="progressbar" aria-label="Get ready progress" aria-valuemin={0} aria-valuemax={ready.total} aria-valuenow={ready.doneCount}>
            <div className="h-full rounded-full bg-[hsl(var(--hub-action))] transition-all" style={{ width: `${(ready.doneCount / ready.total) * 100}%` }} />
          </div>
          {ready.open.length > 0 && <ul className="mt-2">
            {ready.open.map((step) => <li key={step.id}>
              <button type="button" onClick={() => step.id === "visibility" ? onNavigate("profile") : onEditProfile()} className="flex w-full items-center gap-4 py-3.5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--hub-action))]">
                <span className="h-7 w-7 shrink-0 rounded-full border-2 border-[hsl(230_20%_82%)]" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-bold">{step.title}</span>
                  <span className="mt-0.5 block text-sm text-hub-muted">{step.detail}</span>
                </span>
                <span className={TEXT_LINK}>{step.action}</span>
              </button>
            </li>)}
          </ul>}
          {ready.done.length > 0 && <ul className={ready.open.length > 0 ? "mt-1 border-t border-hub-border pt-1" : "mt-2"}>
            {ready.done.map((step) => <li key={step.id} className="flex items-center gap-4 py-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-hub-success/15 text-hub-success"><Check className="h-4 w-4" aria-hidden="true" /></span>
              <span className="text-base text-hub-muted line-through">{step.title}</span>
              <span className="sr-only">Done</span>
            </li>)}
          </ul>}
        </section>}

        {phase === "during" && <section className={CARD} aria-labelledby="next-session-title">
          {next ? <>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex rounded-full bg-[hsl(var(--hub-soft-red))] px-3 py-1 text-xs font-bold text-hub-accent">{nextDay === "Tomorrow" ? `Tomorrow · ${timeLabel(next)} · ${nextLocation?.venue || next.day.venue}` : `${status === "Happening now" ? "Now" : "Next up"} · ${timeLabel(next)}`}</span>
              {status && <span className="text-xs font-bold text-hub-success">{status}</span>}
              {nextDay === null ? <span className="text-xs text-hub-muted">{shortDayLabel(DAY_DATES[next.dayNumber])}</span> : null}
            </div>
            <h2 id="next-session-title" className="mt-5 font-display text-xl font-extrabold leading-snug sm:text-2xl">{next.group?.title || next.session.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-hub-muted">{[next.group?.room, nextLocation?.venue || next.day.venue].filter(Boolean).join(" · ")}</p>
            {next.assignmentPending && <p className="mt-3 text-xs text-hub-muted">Your workshop group is pending.</p>}
            {later.length > 0 && <div className="mt-4 border-t border-hub-border pt-4">
              <p className={LABEL}>{nextDay === "Today" ? "Later today" : "Later that day"}</p>
              {later.map((item) => <div key={item.key} className="mt-2 grid grid-cols-[80px_1fr] gap-3 text-sm"><span className="text-hub-muted">{item.session.time.split("–")[0]}</span><span className="font-semibold">{item.group?.title || item.session.title}</span></div>)}
            </div>}
          </> : <>
            <h2 id="next-session-title" className="font-display text-xl font-extrabold">That’s everything on your agenda.</h2>
            <p className="mt-3 text-sm text-hub-muted">Thank you for being part of Summit II.</p>
          </>}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button onClick={() => onNavigate("agenda")} className="hub-primary h-11 rounded-lg px-4 font-bold">Open my agenda</Button>
            {next && nextLocation?.maps_url && <Button asChild variant="outline" className={`${OUTLINE} px-4 font-bold`}><a href={nextLocation.maps_url} target="_blank" rel="noreferrer">Get directions</a></Button>}
          </div>
        </section>}

        {phase === "after" && <section className={CARD} aria-labelledby="hub-thanks-title">
          <h2 id="hub-thanks-title" className="font-display text-xl font-extrabold sm:text-2xl">Thank you, {person.first_name || "and see you soon"}.</h2>
          <p className="mt-3 text-sm leading-relaxed text-hub-muted">Summit II is over, but the people you met are still here. {savedCount > 0 ? `You saved ${savedCount} ${savedCount === 1 ? "contact" : "contacts"}.` : "You can still look people up and save their contact details."}</p>
          <Button onClick={() => onNavigate("people")} className="hub-primary mt-5 h-11 rounded-lg px-4 font-bold">{savedCount > 0 ? "Open my contacts" : "Browse people"}</Button>
        </section>}

        {phase !== "before" && profileIncomplete && <section className="rounded-2xl border border-hub-border bg-hub-surface px-5 sm:px-6">
          <Row icon={<span className="text-[10px] font-bold">{profileProgress.done}/{profileProgress.total}</span>} title={`Complete your profile (${profileProgress.done} of ${profileProgress.total})`} detail={`Missing ${profileProgress.steps.filter((step) => !step.done).map((step) => step.label.toLowerCase()).join(", ")}`} onClick={onEditProfile} />
        </section>}

        <section className={CARD} aria-labelledby="hub-suggested-title">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <div>
              <h2 id="hub-suggested-title" className="text-lg font-bold">People to meet</h2>
              {hasGoals && matches.length > 0 && <p className="mt-0.5 text-sm text-hub-muted">Based on your profile</p>}
            </div>
            {hasGoals && matchPages > 1 && <button type="button" onClick={showDifferentPeople} className={`${TEXT_LINK} inline-flex min-h-11 items-center gap-1.5`}><RefreshCw className="h-4 w-4" aria-hidden="true" />Show different people</button>}
          </div>
          {!hasGoals ? <>
            <div className="mt-4 flex flex-wrap items-center gap-4 rounded-2xl bg-hub p-4 sm:p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-hub-raised text-[hsl(var(--hub-action))]"><Search className="h-5 w-5" aria-hidden="true" /></span>
              <div className="min-w-0 flex-1 basis-52">
                <h3 className="text-base font-bold">Tell us what you’re looking for</h3>
                <p className="mt-0.5 text-sm text-hub-muted">Add your goals and expertise, and we’ll suggest people worth meeting.</p>
              </div>
              <Button onClick={onEditProfile} className="hub-primary h-11 rounded-lg px-4 font-bold">Add goals</Button>
            </div>
            <button type="button" onClick={() => onNavigate("people")} className={`${TEXT_LINK} mt-4`}>Or browse {browseLabel} <ArrowRight className="inline h-4 w-4 align-[-3px]" aria-hidden="true" /></button>
          </> : <>
            <ul className="mt-4 grid gap-3 sm:grid-cols-3">
              {matches.map(({ person: match, reason }) => <li key={match.id} className="relative min-w-0">
                <button type="button" onClick={() => void setHidden(match, true)} aria-label={`Hide ${match.first_name} ${match.last_name} from suggestions`} title="Hide from suggestions" className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-xl text-hub-muted hover:text-hub-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-[hsl(var(--hub-action))]"><X className="h-4 w-4" aria-hidden="true" /></button>
                <button type="button" onClick={() => navigate(`/hub/people/${personSlug(match, slugSource)}`, { state: { fromList: true } })} className="flex h-full w-full items-center gap-3 rounded-xl border border-hub-border p-4 pr-11 text-left transition-colors hover:bg-[#F6F7FB] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--hub-action))] sm:flex-col sm:items-start sm:gap-0">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-hub-raised text-sm font-bold sm:h-14 sm:w-14">
                    <HubPhoto source={match.photo_url} className="h-full w-full object-cover" fallback={`${match.first_name[0] ?? ""}${match.last_name[0] ?? ""}`} />
                  </span>
                  <span className="min-w-0 flex-1 sm:mt-3">
                    <span className="block text-base font-bold">{match.first_name} {match.last_name}</span>
                    {titleLine(match) && <span className="mt-0.5 line-clamp-2 text-sm text-hub-muted" title={titleLine(match)}>{titleLine(match)}</span>}
                    <span className="mt-2 block text-[13px] font-semibold text-hub-success"><Check className="mr-1 inline h-3.5 w-3.5 align-[-2px]" aria-hidden="true" />{reason}</span>
                  </span>
                </button>
              </li>)}
              {matches.length < 3 && <li className={`min-w-0 ${["sm:col-span-3", "sm:col-span-2", "sm:col-span-1"][matches.length]}`}>
                <button type="button" onClick={() => onNavigate("people")} className="flex h-full min-h-[96px] w-full items-center gap-4 rounded-xl border border-dashed border-[hsl(230_20%_78%)] p-4 text-left transition-colors hover:bg-[#F6F7FB] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--hub-action))] sm:px-6">
                  {others.length > 0 && matches.length < 2 && <span className="flex shrink-0 -space-x-2" aria-hidden="true">
                    {others.map((other, index) => <span key={other.id} className={`flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold ring-2 ring-hub-surface overflow-hidden ${BROWSE_TINTS[index]}`}><HubPhoto source={other.photo_url} className="h-full w-full object-cover" fallback={`${other.first_name[0] ?? ""}${other.last_name[0] ?? ""}`} /></span>)}
                  </span>}
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-bold">Browse {browseLabel}</span>
                    <span className="mt-0.5 block text-sm text-hub-muted">{matches.length === 0 && people.length > 0 ? "No close matches yet. Filter by role, expertise and what they’re looking for" : "Filter by role, expertise and what they’re looking for"}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[hsl(var(--hub-action))]" aria-hidden="true" />
                </button>
              </li>}
            </ul>
            {matches.length >= 3 && <button type="button" onClick={() => onNavigate("people")} className={`${TEXT_LINK} mt-4`}>Browse {browseLabel} <ArrowRight className="inline h-4 w-4 align-[-3px]" aria-hidden="true" /></button>}
          </>}
        </section>
      </div>

      <div className="min-w-0 space-y-5">
        {phase === "before" && first && <section className={CARD} aria-labelledby="hub-first-day-title">
          <p className={LABEL}>Your first day</p>
          <h2 id="hub-first-day-title" className="mt-2 font-display text-2xl font-extrabold">{shortDayLabel(DAY_DATES[first.dayNumber])}</h2>
          <p className="mt-1 text-sm text-hub-muted">{firstDay === "Tomorrow" && <strong className="font-bold text-hub-foreground">Tomorrow · </strong>}{firstLine}</p>
          {shuttleUpdate && <button type="button" onClick={() => onNavigate("updates")} className="hub-focus mt-4 flex w-full items-center gap-3 rounded-xl bg-hub-raised px-3.5 py-3 text-left">
            <Bus className="h-4 w-4 shrink-0 text-[hsl(var(--hub-action))]" aria-hidden="true" />
            <span className="min-w-0 flex-1"><span className="block text-xs font-bold text-hub-muted">Getting there</span><span className="block truncate text-sm font-bold">{updateHeadline(shuttleUpdate)}</span></span>
            <span className={TEXT_LINK}>View</span>
          </button>}
          <div className="mt-4 border-t border-hub-border pt-4">
            <p className="text-base font-bold leading-snug">{firstLocation?.venue || first.day.venue}</p>
            {firstLocation?.address && <p className="mt-1.5 text-sm leading-relaxed text-hub-muted">{firstLocation.address}</p>}
            {firstLocation?.parking && <p className="mt-3 text-sm leading-relaxed text-hub-muted"><span className="font-semibold text-hub-foreground">Parking:</span> {firstLocation.parking}</p>}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {firstLocation?.maps_url && <Button asChild className="hub-primary h-11 rounded-lg px-4 font-bold"><a href={firstLocation.maps_url} target="_blank" rel="noreferrer">Get directions</a></Button>}
            <Button variant="outline" onClick={() => onNavigate("agenda")} className={`${OUTLINE} px-4 font-bold`}>My agenda</Button>
          </div>
        </section>}

        {phase === "during" && location && <section className={CARD} aria-labelledby="hub-venue-title">
          <p className={LABEL}>{phase === "during" ? "Today’s venue" : `Venue · ${dayLabel}`}</p>
          <h2 id="hub-venue-title" className="mt-2 flex items-start gap-2 text-base font-bold"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-hub-muted" />{location.venue}</h2>
          {location.address && <p className="mt-2 text-sm leading-relaxed text-hub-muted">{location.address}</p>}
          {location.parking && <p className="mt-3 text-sm leading-relaxed text-hub-muted"><span className="font-semibold text-hub-foreground">Parking:</span> {location.parking}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
            {location.maps_url && <Button asChild variant="outline" className={OUTLINE}><a href={location.maps_url} target="_blank" rel="noreferrer">Get directions</a></Button>}
            {location.info_url && <a href={location.info_url} target="_blank" rel="noreferrer" className="text-xs font-bold text-hub-foreground underline underline-offset-4">Venue &amp; arrival info</a>}
          </div>
        </section>}

        {phase !== "after" && <button type="button" onClick={() => onNavigate("agenda")} className="flex w-full items-center gap-4 rounded-2xl border border-hub-border bg-hub-surface px-5 py-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--hub-action))]">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-hub-raised text-[hsl(var(--hub-action))]"><Layers className="h-5 w-5" aria-hidden="true" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-base font-bold">Workshop group</span>
            <span className="mt-0.5 block text-sm text-hub-muted">{workshop
              ? `${workshop.group?.title || "Assigned"} · ${shortDayLabel(DAY_DATES[workshop.dayNumber])}, ${workshop.session.time}${workshop.group?.room ? ` · ${workshop.group.room}` : ""}`
              : "Not assigned yet"}</span>
          </span>
        </button>}

        {phase !== "after" && announcements.length === 0 && <section className="rounded-2xl border border-hub-border bg-hub-surface px-5 sm:px-6" aria-label="Updates">
          <Row icon={<Bell className="h-4 w-4" />} title="Updates" detail="No updates yet" onClick={() => onNavigate("updates")} />
        </section>}
      </div>
    </div>
  </div>;
}

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Check, ChevronRight, Layers, MapPin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { SummitLocation2026 } from "@/lib/locations2026";
import {
  currentOrNextDay, DAY_DATES, HUB_EVENT_ID, HUB_EVENT_SLUG, nextAgendaItem, sessionEndTimestamp, sessionStartTimestamp,
  type HubAgendaItem, type HubAnnouncement, type HubDirectoryPerson, type HubProfile,
} from "@/lib/hub";
import { personSlug, suggestPeople, titleLine } from "@/lib/hubContacts";
import {
  countdownLabel, dualTimeLabel, eventDateRange, greeting, profileSteps, sessionStatus, shortDayLabel, summitPhase, type HubEventDates,
} from "@/lib/hubHome";
import type { HubView } from "./HubShell";
import { HubPhoto } from "./HubPhoto";
import { Button } from "@/components/ui/button";

const CARD = "rounded-2xl border border-hub-border bg-hub-surface p-5 sm:p-6";
const LABEL = "text-xs font-bold text-hub-muted";
const OUTLINE = "h-11 rounded-lg border-hub-border bg-hub-surface text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground";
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

export function HubHome({ profile, items, announcements, readIds, locations, event, onNavigate }: {
  profile: HubProfile; items: HubAgendaItem[]; announcements: HubAnnouncement[]; readIds: Set<string>;
  locations: SummitLocation2026[]; event: HubEventDates; onNavigate: (view: HubView) => void;
}) {
  const navigate = useNavigate();
  const [now, setNow] = useState(() => Date.now());
  const [people, setPeople] = useState<HubDirectoryPerson[]>([]);
  const [savedCount, setSavedCount] = useState(0);
  const { person, membership } = profile;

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
      const { count } = await supabase.from("hub_saved_contacts").select("id", { count: "exact", head: true }).eq("event_id", HUB_EVENT_ID).eq("owner_person_id", person.id);
      if (active) { setPeople(all); setSavedCount(count ?? 0); }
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
  const later = next ? items.filter((item) => item.dayNumber === next.dayNumber && item.key !== next.key && (startOf(item) ?? 0) > (startOf(next) ?? 0)).slice(0, 2) : [];
  const first = useMemo(() => [...items].sort((a, b) => (startOf(a) ?? 0) - (startOf(b) ?? 0))[0] ?? null, [items]);
  const workshop = items.find((item) => item.assignment && item.dayNumber === selectedDay) ?? items.find((item) => item.assignment);
  const unreadUpdate = announcements.find((announcement) => !readIds.has(announcement.id));
  const profileProgress = profileSteps(person);
  const profileIncomplete = profileProgress.done < profileProgress.total;
  const listed = membership.directory_visible && !membership.directory_opt_out;
  const suggestions = useMemo(() => suggestPeople(person.id, person.objectives, people), [person.id, person.objectives, people]);
  const slugSource = useMemo(() => [...people.filter((other) => other.id !== person.id), { id: person.id, first_name: person.first_name, last_name: person.last_name }], [people, person]);

  const subtitle = phase === "before"
    ? `Here’s how to get ready for ${eventDateRange(event)}.`
    : phase === "during"
      ? `Day ${selectedDay} · ${dayLabel} · ${location?.venue || next?.day.venue || ""}`
      : "Summit II has wrapped up. Thank you for being part of it.";

  return <div>
    <section className="mb-6">
      <p className="hidden text-xs font-bold text-hub-accent lg:block">Top 1000 Innovators Summit II · {eventDateRange(event)}</p>
      <h1 className="font-display text-[28px] font-extrabold leading-tight lg:mt-3 lg:text-3xl">{greeting(new Date(now).getHours())}, {person.first_name || "there"}</h1>
      <p className="mt-2 text-sm text-hub-muted">{subtitle}</p>
    </section>

    {unreadUpdate && (
      <button type="button" onClick={() => onNavigate("updates")} className="mb-5 flex w-full items-start gap-3 rounded-2xl border border-hub-border bg-[hsl(var(--hub-soft-red))] p-4 text-left sm:p-5">
        <Bell className="mt-0.5 h-5 w-5 shrink-0 text-hub-accent" />
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-bold text-hub-accent">New update</span>
          <span className="mt-1 block text-sm font-bold">{unreadUpdate.title}</span>
          <span className="mt-1 line-clamp-2 block text-sm text-hub-muted">{unreadUpdate.message}</span>
        </span>
        <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-hub-muted" />
      </button>
    )}

    <div className="grid items-start gap-5 lg:grid-cols-[2.05fr_1fr]">
      <div className="min-w-0 space-y-5">
        {phase === "before" && <>
          <section className={CARD} aria-labelledby="hub-ready-title">
            <h2 id="hub-ready-title" className="font-display text-xl font-extrabold sm:text-2xl">{countdownLabel(daysUntil)}</h2>
            <p className="mt-2 text-sm text-hub-muted">Three things to do before you arrive, so people can find and recognize you.</p>
            <div className="mt-3 divide-y divide-hub-border">
              <Row done={Boolean(person.photo_url)} icon={<span className="text-xs font-bold">1</span>} title="Add a photo" detail={person.photo_url ? "Done" : "People put a face to the name before they meet you."} onClick={() => onNavigate("profile")} />
              <Row done={!profileIncomplete} icon={<span className="text-xs font-bold">2</span>} title="Finish your profile" detail={`${profileProgress.done} of ${profileProgress.total} done${profileIncomplete ? ` · missing ${profileProgress.steps.filter((step) => !step.done).map((step) => step.label.toLowerCase()).join(", ")}` : ""}`} onClick={() => onNavigate("profile")} />
              <Row icon={<span className="text-xs font-bold">3</span>} title="Choose what others can see" detail={`${listed ? "Listed in the directory" : "Hidden from the directory"} · email ${membership.share_email ? "shared" : "hidden"} · phone ${membership.share_phone ? "shared" : "hidden"}`} onClick={() => onNavigate("profile")} />
            </div>
          </section>
          {first && <section className={CARD} aria-labelledby="hub-first-day-title">
            <p className={LABEL}>Your first day</p>
            <h2 id="hub-first-day-title" className="mt-2 font-display text-xl font-extrabold">{shortDayLabel(DAY_DATES[first.dayNumber])} · {locations.find((candidate) => candidate.day_number === first.dayNumber)?.venue || first.day.venue}</h2>
            <p className="mt-2 text-sm text-hub-muted">{first.group?.title || first.session.title} · {timeLabel(first)}</p>
            <Button onClick={() => onNavigate("agenda")} className="hub-primary mt-5 h-11 rounded-lg px-4 font-bold">Open my agenda</Button>
          </section>}
        </>}

        {phase === "during" && <section className={CARD} aria-labelledby="next-session-title">
          {next ? <>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex rounded-full bg-[hsl(var(--hub-soft-red))] px-3 py-1 text-xs font-bold text-hub-accent">{status === "Happening now" ? "Now" : "Next up"} · {timeLabel(next)}</span>
              {status && <span className="text-xs font-bold text-hub-success">{status}</span>}
              {next.dayNumber !== selectedDay || status === null ? <span className="text-xs text-hub-muted">{shortDayLabel(DAY_DATES[next.dayNumber])}</span> : null}
            </div>
            <h2 id="next-session-title" className="mt-5 font-display text-xl font-extrabold leading-snug sm:text-2xl">{next.group?.title || next.session.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-hub-muted">{next.group?.room || locations.find((candidate) => candidate.day_number === next.dayNumber)?.venue || next.day.venue}</p>
            {next.assignmentPending && <p className="mt-3 text-xs text-hub-muted">Your workshop group is pending.</p>}
            {later.length > 0 && <div className="mt-4 border-t border-hub-border pt-4">
              <p className={LABEL}>Later that day</p>
              {later.map((item) => <div key={item.key} className="mt-2 grid grid-cols-[80px_1fr] gap-3 text-sm"><span className="text-hub-muted">{item.session.time.split("–")[0]}</span><span className="font-semibold">{item.group?.title || item.session.title}</span></div>)}
            </div>}
          </> : <>
            <h2 id="next-session-title" className="font-display text-xl font-extrabold">That’s everything on your agenda.</h2>
            <p className="mt-3 text-sm text-hub-muted">Thank you for being part of Summit II.</p>
          </>}
          <Button onClick={() => onNavigate("agenda")} className="hub-primary mt-5 h-11 rounded-lg px-4 font-bold">Open my agenda</Button>
        </section>}

        {phase === "after" && <section className={CARD} aria-labelledby="hub-thanks-title">
          <h2 id="hub-thanks-title" className="font-display text-xl font-extrabold sm:text-2xl">Thank you, {person.first_name || "and see you soon"}.</h2>
          <p className="mt-3 text-sm leading-relaxed text-hub-muted">Summit II is over, but the people you met are still here. {savedCount > 0 ? `You saved ${savedCount} ${savedCount === 1 ? "contact" : "contacts"}.` : "You can still look people up and save their contact details."}</p>
          <Button onClick={() => onNavigate("people")} className="hub-primary mt-5 h-11 rounded-lg px-4 font-bold">{savedCount > 0 ? "Open my contacts" : "Browse people"}</Button>
        </section>}

        {phase !== "before" && profileIncomplete && <section className="rounded-2xl border border-hub-border bg-hub-surface px-5 sm:px-6">
          <Row icon={<span className="text-[10px] font-bold">{profileProgress.done}/{profileProgress.total}</span>} title={`Complete your profile (${profileProgress.done} of ${profileProgress.total})`} detail={`Missing ${profileProgress.steps.filter((step) => !step.done).map((step) => step.label.toLowerCase()).join(", ")}`} onClick={() => onNavigate("profile")} />
        </section>}

        <section className={CARD} aria-labelledby="hub-suggested-title">
          <div className="flex items-center justify-between gap-3">
            <h2 id="hub-suggested-title" className="text-sm font-bold">People to meet</h2>
            <Button variant="ghost" onClick={() => onNavigate("people")} className="h-8 px-2 text-xs font-bold text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground">Browse everyone</Button>
          </div>
          {suggestions.length > 0 ? <ul className="mt-2 divide-y divide-hub-border">
            {suggestions.map(({ person: match, reason }) => <li key={match.id}>
              <button type="button" onClick={() => navigate(`/hub/people/${personSlug(match, slugSource)}`, { state: { fromList: true } })} className="flex w-full items-center gap-3 py-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--hub-action))]">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-hub-raised text-sm font-bold">
                  <HubPhoto source={match.photo_url} className="h-full w-full object-cover" fallback={`${match.first_name[0] ?? ""}${match.last_name[0] ?? ""}`} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold">{match.first_name} {match.last_name}</span>
                  {titleLine(match) && <span className="block truncate text-xs text-hub-muted">{titleLine(match)}</span>}
                  <span className="mt-0.5 block text-xs font-semibold text-hub-success">{reason}</span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-hub-muted" />
              </button>
            </li>)}
          </ul> : <p className="mt-2 text-sm text-hub-muted">
            {person.objectives.length === 0
              ? <>Tell us what you’re looking for and we’ll suggest people with matching goals. <button type="button" onClick={() => onNavigate("profile")} className="font-bold text-hub-foreground underline underline-offset-4">Add your goals</button></>
              : "No matching goals yet. More suggestions appear as people finish their profiles."}
          </p>}
        </section>
      </div>

      <div className="min-w-0 space-y-5">
        {phase !== "after" && location && <section className={CARD} aria-labelledby="hub-venue-title">
          <p className={LABEL}>{phase === "during" ? "Today’s venue" : `Venue · ${dayLabel}`}</p>
          <h2 id="hub-venue-title" className="mt-2 flex items-start gap-2 text-base font-bold"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-hub-muted" />{location.venue}</h2>
          {location.address && <p className="mt-2 text-sm leading-relaxed text-hub-muted">{location.address}</p>}
          {location.parking && <p className="mt-3 text-sm leading-relaxed text-hub-muted"><span className="font-semibold text-hub-foreground">Parking:</span> {location.parking}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
            {location.maps_url && <Button asChild variant="outline" className={OUTLINE}><a href={location.maps_url} target="_blank" rel="noreferrer">Get directions</a></Button>}
            {location.info_url && <a href={location.info_url} target="_blank" rel="noreferrer" className="text-xs font-bold text-hub-foreground underline underline-offset-4">Venue &amp; arrival info</a>}
          </div>
        </section>}

        {phase !== "after" && workshop && <section className={CARD} aria-labelledby="hub-workshop-title">
          <p className={LABEL}>Your workshop group</p>
          <h2 id="hub-workshop-title" className="mt-2 text-base font-bold">{workshop.group?.title || "Assigned workshop"}</h2>
          <p className="mt-2 text-sm text-hub-muted">{shortDayLabel(DAY_DATES[workshop.dayNumber])} · {workshop.session.time}{workshop.group?.room ? ` · ${workshop.group.room}` : ""}</p>
        </section>}

        {phase !== "after" && (!workshop || !unreadUpdate) && <section className="rounded-2xl border border-hub-border bg-hub-surface px-5 sm:px-6" aria-label="Your day">
          <div className="divide-y divide-hub-border">
            {!workshop && <Row icon={<Layers className="h-4 w-4" />} title="Workshop group" detail="Not assigned yet. Organizers will add it before your first workshop." onClick={() => onNavigate("agenda")} />}
            {!unreadUpdate && <Row icon={<Bell className="h-4 w-4" />} title="Updates" detail={announcements[0] ? `Latest: ${announcements[0].title}` : "No updates yet"} onClick={() => onNavigate("updates")} />}
          </div>
        </section>}
      </div>
    </div>
  </div>;
}

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Bus, CalendarCheck, Coffee, Utensils, ChevronRight } from "lucide-react";
import { agendaDays, agendaPhotos } from "@/data/agenda2026";
import { agendaDayNumbers, currentOrNextDay, DAY_DATES, HUB_EVENT_SLUG, logisticsRow, PRE_SUMMIT_DAY, type HubAgendaItem, type HubDirectoryPerson, type HubProfile } from "@/lib/hub";
import { findPersonBySlug, nameSlug, personSlug } from "@/lib/hubContacts";
import { Button } from "@/components/ui/button";
import { agendaItemSpeakers, cleanAgendaName, groupNumber } from "@/lib/hubAgendaSpeakers";
import type { SummitLocation2026 } from "@/lib/locations2026";
import { AgendaSpeakerAvatar, HubSessionPanel } from "./HubSessionPanel";
import { HubPhoto } from "./HubPhoto";

const LOGISTICS_ICONS = { bus: Bus, break: Coffee, lunch: Utensils };
const startLabel = (time: string) => time.split("–")[0].replace(/\s*(AM|PM)$/, "");

export function HubAgenda({ profile, myItems, locations }: { profile: HubProfile; myItems: HubAgendaItem[]; locations: SummitLocation2026[] }) {
  const [selectedItem, setSelectedItem] = useState<HubAgendaItem | null>(null);
  const [openSpeaker, setOpenSpeaker] = useState<string | null>(null);
  const days = agendaDayNumbers(profile.membership.access_days);
  const [selectedDay, setSelectedDay] = useState(currentOrNextDay(days));
  const day = [PRE_SUMMIT_DAY, ...agendaDays].find((candidate) => candidate.id === `day-${selectedDay}`);
  const items = myItems.filter((item) => item.dayNumber === selectedDay);
  // Facilitators link to Hub profiles only when the participant directory lists them (or it is the viewer).
  const { data: directory = [] } = useQuery({
    queryKey: ["hub-agenda-directory"],
    enabled: myItems.some((item) => agendaItemSpeakers(item).length > 0),
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const all: HubDirectoryPerson[] = [];
      for (let offset = 0; offset < 1000; offset += 100) {
        const { data, error } = await supabase.rpc("hub_directory", { p_event_slug: HUB_EVENT_SLUG, p_search: "", p_role: "", p_day: null, p_limit: 100, p_offset: offset });
        if (error) throw error;
        all.push(...(data ?? []));
        if (!data || data.length < 100) break;
      }
      return all;
    },
  });
  const linkable = [...directory.filter((person) => person.id !== profile.person.id), profile.person];
  const hubPerson = (name: string) => findPersonBySlug(linkable, nameSlug({ first_name: name, last_name: "" }));

  return (
    <div>
      <h1 className="font-display text-3xl font-extrabold sm:text-4xl">My agenda</h1>
      {days.length > 1 && <div className="mt-5 grid gap-2" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }} role="group" aria-label="Select summit day">
        {days.map((number) => <Button key={number} variant="ghost" onClick={() => setSelectedDay(number)} aria-pressed={selectedDay === number} className={`h-20 flex-col gap-1 rounded-xl border font-medium ${selectedDay === number ? "border-hub-foreground bg-hub-foreground text-primary-foreground hover:bg-hub-foreground hover:text-primary-foreground" : "border-hub-border bg-hub-surface text-hub-muted hover:bg-hub-raised hover:text-hub-foreground"}`}><span className="text-xs">{new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" }).format(Date.parse(`${DAY_DATES[number]}T00:00:00Z`))}</span><span className="text-xl font-extrabold">{Number(DAY_DATES[number].slice(8))}</span></Button>)}
      </div>}
      {day && <section className="mt-6 border-t border-hub-border pt-5"><p className="text-sm font-bold text-hub-accent">{days.length === 1 ? `${day.date} · ` : ""}{day.theme}</p><p className="mt-1 text-sm leading-relaxed text-hub-muted">{day.venue}</p></section>}

      <div className="mt-6 space-y-4">
        {items.map((item) => {
          const names = agendaItemSpeakers(item);
          // Speakers of nested parts (e.g. the Gala keynote) are shown with that part below, not repeated on top.
          const topNames = item.group || item.track ? names : names.filter(name => item.session.details.some(detail => cleanAgendaName(detail) === name));
          const logistics = logisticsRow(item.session);
          if (logistics) {
            const Icon = LOGISTICS_ICONS[logistics.kind];
            return (
              <article key={item.key} className="grid grid-cols-[50px_1fr] items-center gap-3 sm:grid-cols-[80px_1fr]">
                <div className="text-sm font-semibold text-hub-muted">{startLabel(item.session.time)}</div>
                <div className="flex min-w-0 items-start gap-3 rounded-xl bg-hub-raised px-4 py-3 sm:px-5">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--hub-action))]" aria-hidden="true" />
                  <h2 className="min-w-0 text-sm leading-snug"><span className="font-bold">{logistics.title}</span>{logistics.detail && <span className="text-hub-muted"> · {logistics.detail}</span>}</h2>
                </div>
              </article>
            );
          }
          return (
            <article key={item.key} className="grid grid-cols-[50px_1fr] gap-3 sm:grid-cols-[80px_1fr]">
              <div className="pt-5 text-sm font-extrabold">{startLabel(item.session.time)}</div>
              {item.assignmentPending ? (
                <div className="min-w-0 rounded-2xl border border-dashed border-hub-border p-4 sm:p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-hub-muted">{item.session.title}</p>
                  <h2 className="mt-2 font-display text-xl font-semibold leading-snug">Group pending</h2>
                  <p className="mt-1 text-sm text-hub-muted">{item.session.time}</p>
                  <p className="mt-3 text-sm leading-relaxed text-hub-muted">Your workshop group, room and facilitator will appear here once the organizers assign you.</p>
                </div>
              ) : (
                <div className={`relative min-w-0 rounded-lg border bg-hub-surface p-4 text-left text-hub-foreground sm:p-5 ${selectedItem?.key === item.key ? "border-hub-action ring-4 ring-hub-raised" : "border-hub-border"}`}>
                  <button type="button" aria-label={`View session: ${item.group?.title || item.track?.title || item.session.title}`} onClick={() => { setOpenSpeaker(null); setSelectedItem(item); }} className="absolute inset-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hub-action print:hidden" />
                  {(item.role || item.group) && <div className="flex flex-wrap items-center gap-2">
                    {item.role === "speaking" && <span className="rounded-full bg-[hsl(var(--hub-soft-red))] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-hub-accent">You’re speaking</span>}
                    {item.role === "facilitating" && <span className="rounded-full bg-[hsl(var(--hub-soft-red))] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-hub-accent">Facilitating</span>}
                    {item.group && <span className="rounded-full border border-hub-border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-hub-muted">{groupNumber(item.group.group_key) ? `Your group: ${groupNumber(item.group.group_key)}` : "Your group"}</span>}
                  </div>}
                  <h2 className={`font-display text-xl font-semibold leading-snug ${item.role || item.group ? "mt-2" : ""}`}>{item.group?.title || item.track?.title || item.session.title}</h2>
                  <p className="mt-1 text-sm text-hub-muted">{item.session.time}</p>
                  {(item.group || item.track) && <p className="mt-1 text-sm text-hub-muted">{item.session.title}</p>}
                  {!item.group && !item.track && item.session.subtitle && <p className="mt-2 text-sm text-hub-muted">{item.session.subtitle}</p>}
                  {item.group && <dl className="mt-3 space-y-1 text-sm text-hub-muted">
                    <div className="flex gap-2"><dt className="font-bold text-hub-foreground">Room</dt><dd>{item.group.room || "To be announced"}</dd></div>
                    <div className="flex gap-2"><dt className="font-bold text-hub-foreground">Facilitator</dt><dd>{names.length === 0 ? "To be announced" : names.map((name, index) => { return <span key={name}>{index > 0 && ", "}<button type="button" onClick={() => { setOpenSpeaker(name); setSelectedItem(item); }} className="relative z-10 font-semibold text-hub-action underline underline-offset-4 hover:text-hub-foreground">{name}</button></span>; })}</dd></div>
                  </dl>}
                  {topNames.length > 0 && <div className="mt-3 flex items-center gap-3 pr-5 text-sm leading-relaxed text-hub-muted"><span className="flex shrink-0 -space-x-3">{topNames.slice(0, 3).map(name => <span key={name} className="rounded-full ring-2 ring-hub-surface">{hubPerson(name)?.photo_url ? <HubPhoto source={hubPerson(name)!.photo_url} alt={name} className="h-10 w-10 rounded-full object-cover object-top" fallback={<AgendaSpeakerAvatar name={name} />} /> : <AgendaSpeakerAvatar name={name} />}</span>)}{topNames.length > 3 && <span className="relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-hub-raised text-xs font-bold text-hub-action ring-2 ring-hub-surface">+{topNames.length - 3}</span>}</span><span className="min-w-0">{topNames.length > 1 ? `${topNames[0]} and ${topNames.length - 1} ${topNames.length === 2 ? "other" : "others"}` : topNames[0]}</span></div>}
                  <ChevronRight className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 text-hub-muted" />
                  {item.session.subSessions && item.session.subSessions.length > 0 && <div className="mt-4 space-y-4 border-t border-hub-border pt-4">
                    {item.session.subSessions.map(subSession => <div key={`${subSession.time}-${subSession.title}`} className="border-l-2 border-hub-border pl-3">
                      <p className="text-xs font-bold text-hub-accent">{subSession.time}</p>
                      <h3 className="mt-1 text-sm font-semibold leading-snug">{subSession.title}</h3>
                      {subSession.details.length > 0 && <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-hub-muted">{subSession.details.filter(name => agendaPhotos[name]).map(name => <img key={name} src={agendaPhotos[name]} alt="" className="h-7 w-7 rounded-full object-cover" />)}{subSession.details.join(", ")}</p>}
                    </div>)}
                  </div>}
                  {item.group?.resources_url && <p className="mt-3 text-sm font-bold text-hub-action">Preparation materials available</p>}
                </div>
              )}
            </article>
          );
        })}
      </div>
      {items.length === 0 && <div className="rounded-2xl border border-dashed border-hub-border p-10 text-center"><CalendarCheck className="mx-auto h-8 w-8 text-hub-muted" /><h2 className="mt-4 font-display text-xl">Nothing scheduled for you on this day</h2></div>}
      {selectedItem && <HubSessionPanel key={`${selectedItem.key}-${openSpeaker ?? ""}`} item={selectedItem} items={myItems} initialSpeaker={openSpeaker} onSelectItem={(next) => { setOpenSpeaker(null); setSelectedDay(next.dayNumber); setSelectedItem(next); }} location={locations.find(location => location.day_number === selectedItem.dayNumber)} hubPerson={hubPerson} profilePath={(person) => `/hub/people/${personSlug(person, linkable)}`} onClose={() => { setOpenSpeaker(null); setSelectedItem(null); }} />}
      <div className="mt-8 flex justify-center"><Button variant="ghost" onClick={() => window.print()} className="text-hub-muted hover:bg-hub-surface hover:text-hub-foreground">Print this day</Button></div>
    </div>
  );
}

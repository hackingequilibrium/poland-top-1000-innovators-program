import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarPlus, ChevronLeft, ChevronRight, Clock, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { agendaPhotos } from "@/data/agenda2026";
import { speakerBios, speakerCards } from "@/components/top1000/Sections";
import { agendaItemSpeakers, groupNumber, speakerSessions } from "@/lib/hubAgendaSpeakers";
import { titleLine } from "@/lib/hubContacts";
import type { HubDirectoryPerson } from "@/lib/hub";
import { HubPhoto } from "./HubPhoto";
import { agendaCalendar } from "@/lib/hubHome";
import { DAY_DATES, sessionStartTimestamp, sessionEndTimestamp, type HubAgendaItem } from "@/lib/hub";
import { safeExternalUrl, type SummitLocation2026 } from "@/lib/locations2026";

export function AgendaSpeakerAvatar({ name, large = false }: { name: string; large?: boolean }) {
  const [failed, setFailed] = useState(false);
  const photo = agendaPhotos[name] || speakerCards.find(speaker => speaker.name === name)?.image;
  return <span className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-hub-raised font-bold text-hub-action ${large ? "h-24 w-24 text-3xl" : "h-10 w-10 text-xs"}`}>
    {photo && !failed ? <img src={photo} onError={() => setFailed(true)} alt={name} className="h-full w-full object-cover object-top" /> : name.split(/\s+/).filter(Boolean).map(word => word[0]).filter((_, index, all) => index === 0 || index === all.length - 1).join("")}
  </span>;
}

type PanelPerson = Pick<HubDirectoryPerson, "id" | "first_name" | "last_name" | "title" | "affiliation" | "photo_url">;

export function HubSessionPanel({ item, items, initialSpeaker = null, onSelectItem, location, onClose, hubPerson, profilePath }: { item: HubAgendaItem; items?: HubAgendaItem[]; initialSpeaker?: string | null; onSelectItem?: (item: HubAgendaItem) => void; location?: SummitLocation2026; onClose: () => void; hubPerson?: (name: string) => PanelPerson | null; profilePath?: (person: PanelPerson) => string }) {
  const navigate = useNavigate();
  // Speakers come from their Hub profile when the directory lists them, otherwise from the website.
  const inHub = (name: string) => (hubPerson && profilePath ? hubPerson(name) : null);
  const mobile = useIsMobile();
  const [speaker, setSpeaker] = useState<string | null>(initialSpeaker);
  const title = item.group?.title || item.track?.title || item.session.title;
  const names = agendaItemSpeakers(item);
  const info = speaker ? speakerBios[speaker] : null;
  const speakerPerson = speaker ? inHub(speaker) : null;
  const speakerRole = speakerPerson ? titleLine(speakerPerson) : info?.role;
  const sessions = speaker ? speakerSessions(items?.length ? items : [item], speaker) : [];
  const sessionDate = (dayNumber: number) => new Intl.DateTimeFormat("en-US", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(Date.parse(`${DAY_DATES[dayNumber]}T00:00:00Z`));
  const venue = item.group?.room ? `${location?.venue || item.day.venue} · ${item.group.room}` : location?.venue || item.day.venue;
  const maps = location ? safeExternalUrl(location.maps_url) : null;
  const date = new Intl.DateTimeFormat("en-US", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(Date.parse(`${DAY_DATES[item.dayNumber]}T00:00:00Z`));
  const addCalendar = () => {
    const start = sessionStartTimestamp(item.dayNumber, item.session.time);
    const end = sessionEndTimestamp(item.dayNumber, item.session.time);
    if (start === null || end === null) return;
    const url = URL.createObjectURL(new Blob([agendaCalendar([{ uid: `${item.key}@top1000.polsv.org`, title, start, end, location: venue }], Date.now())], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "summit-session.ics"; a.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <Sheet open onOpenChange={open => { if (!open) onClose(); }}>
    <SheetContent side={mobile ? "bottom" : "right"} aria-describedby={undefined} className="hub-light flex max-h-[90dvh] flex-col border-hub-border bg-hub-surface p-0 text-hub-foreground max-md:rounded-t-3xl md:h-dvh md:max-h-none md:w-[440px] md:max-w-[440px]">
      {mobile && <div className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-hub-border" />}
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6 pt-8 sm:px-6">
        {speaker ? <>
          <Button variant="ghost" onClick={() => setSpeaker(null)} className="mb-6 h-auto max-w-[calc(100%-2rem)] justify-start whitespace-normal px-0 text-left text-hub-action hover:bg-transparent hover:text-hub-foreground"><ChevronLeft />{title}</Button>
          <div className="text-center">{speakerPerson?.photo_url ? <HubPhoto source={speakerPerson.photo_url} alt={speaker} className="inline-block h-24 w-24 rounded-full object-cover object-top" fallback={<AgendaSpeakerAvatar name={speaker} large />} /> : <AgendaSpeakerAvatar name={speaker} large />}<SheetTitle className="mt-5 font-display text-2xl text-hub-foreground">{speaker}</SheetTitle>{speakerRole && <p className="mt-2 text-sm leading-relaxed text-hub-muted">{speakerRole}</p>}<span className="mt-4 inline-block rounded-full bg-hub-raised px-3 py-1 text-xs font-bold text-hub-action">Speaker</span></div>
          <h3 className="mt-7 text-xs font-bold uppercase text-hub-muted">Speaking at</h3>
          <div className="mt-3 space-y-2">{sessions.map(entry => <Button key={entry.key} variant="outline" onClick={() => entry.key === item.key || !onSelectItem ? setSpeaker(null) : onSelectItem(entry)} className="h-auto w-full justify-between whitespace-normal border-hub-border bg-hub-surface p-4 text-left text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground"><span><span className="block font-bold">{entry.group?.title || entry.track?.title || entry.session.title}</span><span className="mt-1 block text-xs font-normal text-hub-muted">{sessionDate(entry.dayNumber)} · {entry.session.time}</span></span><ChevronRight /></Button>)}</div>
          {speakerPerson && <Button variant="outline" onClick={() => navigate(profilePath!(speakerPerson), { state: { fromList: true } })} className="mt-5 h-12 w-full border-hub-action bg-hub-surface text-hub-action hover:bg-hub-raised hover:text-hub-action">View profile in People</Button>}
          {info?.bio.length ? <><h3 className="mt-7 text-xs font-bold uppercase text-hub-muted">About</h3><div className="mt-3 space-y-3 text-sm leading-relaxed text-hub-muted">{info.bio.map(p => <p key={p}>{p}</p>)}</div></> : null}
        </> : <>
          <span className="inline-block rounded-full bg-hub-raised px-3 py-1 text-xs font-bold text-hub-action">{item.group && groupNumber(item.group.group_key) ? `Workshop · Your group: ${groupNumber(item.group.group_key)}` : item.group || item.track ? "Workshop · Your group" : item.session.sessionType === "workshop" ? "Workshop · All participants" : "Plenary · Everyone"}</span>
          <SheetTitle className="mt-5 font-display text-2xl leading-snug text-hub-foreground">{title}</SheetTitle>
          <p className="mt-4 flex items-start gap-2 text-sm"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-hub-muted" />{date} · {item.session.time}</p>
          <p className="mt-3 flex items-start gap-2 text-sm"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-hub-muted" /><span>{venue}{maps && <> · <a href={maps} target="_blank" rel="noreferrer" className="font-bold text-hub-action underline underline-offset-4">Directions</a></>}</span></p>
          {(item.track?.note || item.session.subtitle) && <p className="mt-5 text-sm leading-relaxed text-hub-muted">{item.track?.note || item.session.subtitle}</p>}
          {item.session.subSessions?.map(sub => <div key={sub.title} className="mt-5 border-l-2 border-hub-border pl-3"><p className="text-xs font-bold text-hub-accent">{sub.time}</p><p className="mt-1 text-sm font-semibold">{sub.title}</p></div>)}
          {names.length > 0 && <section className="mt-6 border-t border-hub-border pt-5"><h3 className="text-xs font-bold uppercase text-hub-muted">Speakers ({names.length})</h3><div className="mt-3 divide-y divide-hub-border">{names.map(name => { const person = inHub(name); const role = person ? titleLine(person) : speakerBios[name]?.role; return <Button key={name} variant="ghost" onClick={() => setSpeaker(name)} className="h-auto w-full justify-start gap-3 whitespace-normal rounded-none px-0 py-4 text-left text-hub-foreground hover:bg-hub hover:text-hub-foreground">{person?.photo_url ? <HubPhoto source={person.photo_url} alt={name} className="h-10 w-10 shrink-0 rounded-full object-cover object-top" fallback={<AgendaSpeakerAvatar name={name} />} /> : <AgendaSpeakerAvatar name={name} />}<span className="min-w-0 flex-1"><span className="block text-base font-bold">{name}</span>{role && <span className="mt-0.5 block text-sm font-normal leading-snug text-hub-muted">{role}</span>}</span><ChevronRight className="text-hub-muted" /></Button>; })}</div></section>}
          {item.group?.resources_url && safeExternalUrl(item.group.resources_url) && <a href={item.group.resources_url} target="_blank" rel="noreferrer" className="mt-5 inline-block text-sm font-bold text-hub-action underline">Preparation materials</a>}
        </>}
      </div>
      {!speaker && <div className="shrink-0 border-t border-hub-border px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]"><Button variant="outline" onClick={addCalendar} className="h-12 w-full border-hub-action bg-hub-surface text-hub-action hover:bg-hub-raised hover:text-hub-action"><CalendarPlus />Add to calendar</Button></div>}
    </SheetContent>
  </Sheet>;
}

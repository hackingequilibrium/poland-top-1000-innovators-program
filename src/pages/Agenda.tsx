import { useEffect, useRef, useState } from "react";
import { PopoverArrow } from "@radix-ui/react-popover";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, CalendarDays, ExternalLink, MapPin } from "lucide-react";
import TopNav from "@/components/top1000/TopNav";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { speakerBios } from "@/components/top1000/Sections";
import privacyPolicy from "@/assets/Privacy_Policy.pdf.asset.json";

import { publicAgendaDays, agendaPhotos, agendaPhotoClasses, isHiddenSession, type AgendaSession, type AgendaSubSession, type AgendaTrack } from "@/data/agenda2026";
import { loadLocations2026, locationsByDay, safeExternalUrl, type SummitLocation2026 } from "@/lib/locations2026";

const cleanName = (name: string) => name.replace(/\s*\((proposed|tentative)\)$/, ""), photoFor = (name: string) => agendaPhotos[cleanName(name)];

// Logistics rows (breaks, lunches, registrations, receptions) are styled more quietly than program sessions.
const isBreakRow = (title: string) => /(coffee break|break|networking|lunch|reception|registration)/i.test(title);

const OPEN_DELAY = 150, CLOSE_DELAY = 100;
// Touch screens show the bio below the photo; pointer devices show it beside the photo.
const isTouchOnly = () => typeof window !== "undefined" && window.matchMedia("(hover: none)").matches;

const SpeakerFigure = ({ person }: { person: string }) => {
  const [open, setOpen] = useState(false);
  const timer = useRef<number>();
  const name = cleanName(person);
  const info = speakerBios[name];
  useEffect(() => () => window.clearTimeout(timer.current), []);
  // A short hover pause keeps cards from flashing as the pointer crosses a row of photos.
  const schedule = (next: boolean) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(next), next ? OPEN_DELAY : CLOSE_DELAY);
  };
  const hoverOnly = (fn: () => void) => (e: React.PointerEvent) => { if (e.pointerType === "mouse") fn(); };

  const figure = (
    <figure className="flex w-24 flex-col items-center">
      <img
        src={photoFor(person)}
        alt={name}
        width={80}
        height={80}
        loading="lazy"
        className={`h-20 w-20 rounded-full border object-cover ring-offset-2 ring-offset-summit transition-[box-shadow,border-color] duration-200 ${open ? "border-summit-accent/70 ring-1 ring-summit-accent/60" : "border-summit-foreground/20"} ${agendaPhotoClasses[name] ?? "object-top"}`}
      />
      <figcaption className={`mt-1 text-center text-xs font-light leading-relaxed transition-colors duration-200 ${open ? "text-summit-foreground" : "text-summit-muted"}`}>{name}</figcaption>
    </figure>
  );
  if (!info) return figure;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Show bio of ${name}`}
          className="rounded-lg text-left focus:outline-none"
          onPointerEnter={hoverOnly(() => schedule(true))}
          onPointerLeave={hoverOnly(() => schedule(false))}
        >
          {figure}
        </button>
      </PopoverTrigger>
      <PopoverContent
        side={isTouchOnly() ? "bottom" : "right"}
        align={isTouchOnly() ? "center" : "start"}
        sideOffset={12}
        collisionPadding={16}
        onPointerEnter={hoverOnly(() => schedule(true))}
        onPointerLeave={hoverOnly(() => schedule(false))}
        onOpenAutoFocus={(e) => e.preventDefault()}
        onCloseAutoFocus={(e) => e.preventDefault()}
        className="w-80 max-w-[calc(100vw-2rem)] rounded-xl border-summit-foreground/10 bg-summit-surface p-5 text-summit-foreground shadow-summit-card duration-200 ease-out data-[state=closed]:duration-100 data-[state=closed]:zoom-out-100 data-[state=open]:zoom-in-[0.98] data-[side=bottom]:slide-in-from-top-1 data-[side=left]:slide-in-from-right-1 data-[side=right]:slide-in-from-left-1 data-[side=top]:slide-in-from-bottom-1 motion-reduce:data-[state=open]:zoom-in-100 motion-reduce:data-[side=right]:slide-in-from-left-0 motion-reduce:data-[side=left]:slide-in-from-right-0"
      >
        <PopoverArrow width={12} height={6} className="fill-summit-surface" />
        <p className="text-sm font-medium tracking-tight">{name}</p>
        <p className="mt-1 text-xs font-light leading-snug text-summit-accent">{info.role}</p>
        <div className="my-3 h-px bg-summit-foreground/10" />
        <div className="mask-fade-bottom max-h-36 space-y-2 overflow-y-auto pb-4 pr-1 text-xs font-light leading-relaxed text-summit-muted">
          {info.bio.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </div>
      </PopoverContent>
    </Popover>
  );
};

const People = ({ names }: { names: string[] }) => (
  <div className="mt-2.5 flex flex-wrap items-start gap-x-4 gap-y-3">
    {names.map((person) => <SpeakerFigure key={person} person={person} />)}
  </div>
);

const Track = ({ track }: { track: AgendaTrack }) => {
  const people = (track.details ?? []).filter((detail) => photoFor(detail));
  const notes = (track.details ?? []).filter((detail) => !photoFor(detail));

  return (
    <div>
      <h4 className="text-sm font-medium leading-snug text-summit-foreground md:text-base">{cleanName(track.title)}</h4>
      {track.note && <p className="mt-1 text-xs font-light leading-relaxed text-summit-muted">{track.note}</p>}
      {people.length > 0 && <People names={people} />}
      {notes.length > 0 && (
        <div className="mt-2 space-y-1 text-sm font-light leading-relaxed text-summit-muted">
          {notes.map((note) => <p key={note}>{cleanName(note)}</p>)}
        </div>
      )}
    </div>
  );
};

const SubSession = ({ subSession }: { subSession: AgendaSubSession }) => {
  const people = subSession.details.filter((detail) => photoFor(detail));
  const notes = subSession.details.filter((detail) => !photoFor(detail));

  return (
    <div>
      <p className="text-xs font-light leading-relaxed text-summit-accent">{subSession.time}</p>
      <h4 className="mt-1 text-sm font-medium leading-snug text-summit-foreground md:text-base">{subSession.title}</h4>
      {people.length > 0 && <People names={people} />}
      {notes.length > 0 && <div className="mt-2.5 space-y-1 text-sm font-light leading-relaxed text-summit-muted">{notes.map(note => <p key={note}>{cleanName(note)}</p>)}</div>}
    </div>
  );
};

const Session = ({ session }: { session: AgendaSession }) => {
  // A TBC session keeps its planned speakers in the data for admin tracking while showing none of them publicly.
  const people = session.hideSpeakers ? [] : session.details.filter((detail) => photoFor(detail));
  const notes = session.hideSpeakers ? [] : session.details.filter((detail) => !photoFor(detail));

  return (
    <li className="grid gap-2 border-b border-summit-foreground/10 py-3 md:grid-cols-[180px_1fr] md:gap-8 md:py-4">
      <p className="text-sm font-light leading-relaxed text-summit-accent md:pt-0.5">{session.time}</p>
      <div className="min-w-0">
        <h3 className={isBreakRow(session.title) ? "text-sm font-light leading-snug text-summit-foreground/85 md:text-base" : "text-base font-medium leading-snug md:text-lg"}>{session.title}</h3>
        {session.subtitle && <p className="mt-1 text-xs font-light leading-relaxed text-summit-muted">{session.subtitle}</p>}
        {session.speakerPlaceholder && <p className="mt-2.5 text-sm font-light leading-relaxed text-summit-muted">{session.speakerPlaceholder}</p>}
        {people.length > 0 && <People names={people} />}
        {notes.length > 0 && (
          <div className="mt-2.5 space-y-1 text-sm font-light leading-relaxed text-summit-muted">
            {notes.map((note) => <p key={note}>{cleanName(note)}</p>)}
          </div>
        )}
        {session.subSessions && session.subSessions.length > 0 && (
          <div className="mt-4 space-y-4 border-l border-summit-foreground/15 pl-4 md:pl-5">
            {session.subSessions.map(subSession => <SubSession key={`${subSession.time}-${subSession.title}`} subSession={subSession} />)}
          </div>
        )}
        {session.tracks && session.tracks.length > 0 && (
          <div className="mt-3 space-y-4 border-l border-summit-foreground/15 pl-4 md:pl-5">
            {session.tracks.map((track) => <Track key={track.title} track={track} />)}
          </div>
        )}
      </div>
    </li>
  );
};

const LocationSummary = ({ location }: { location: SummitLocation2026 }) => {
  const mapsUrl = safeExternalUrl(location.maps_url);
  const infoUrl = safeExternalUrl(location.info_url);

  return (
    <div className="mt-4 text-sm font-light leading-relaxed text-summit-muted">
      <p className="flex items-start gap-2">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="font-semibold text-summit-foreground">{location.venue}</span>
      </p>
      <div className="ml-6 mt-2 space-y-1.5">
        <p>{location.address}</p>
        {location.entrance && <p><span className="font-medium text-summit-foreground">Entrance:</span> {location.entrance}</p>}
        {location.parking && <p><span>Parking:</span> {location.parking}</p>}
        {(mapsUrl || (infoUrl && location.info_label)) && (
          <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1">
            {mapsUrl && (
              <a href={mapsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-summit-accent underline-offset-4 hover:underline">
                Google Maps <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
            {infoUrl && location.info_label && (
              <a href={infoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-summit-accent underline-offset-4 hover:underline">
                {location.info_label} <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const Agenda = () => {
  const [locations, setLocations] = useState<Record<number, SummitLocation2026>>(() => locationsByDay([]));
  const [activeDay, setActiveDay] = useState(() => window.location.hash.slice(1) || "day-0");

  useEffect(() => {
    let active = true;
    loadLocations2026()
      .then((loaded) => {
        if (active) setLocations(locationsByDay(loaded));
      })
      .catch(() => {
        // The bundled details keep the public agenda complete if the live read is unavailable.
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="agenda-reference flex min-h-screen flex-col text-summit-foreground">
      <TopNav />
      <main className="flex-1">
        <header className="px-6 pb-6 pt-24 md:pt-[116px]">
          <div className="mx-auto max-w-[1008px]">
            <Link to="/" className="mb-5 inline-flex items-center gap-1 text-xs font-medium text-summit-nav-muted transition-colors hover:text-summit-foreground">
              <ArrowLeft className="h-3 w-3" aria-hidden="true" /> Back to Summit
            </Link>
            <p className="text-xs font-medium uppercase leading-5 tracking-[0.2em] text-summit-accent">TOP 1000 Innovators of Poland in Silicon Valley</p>
            <h1 className="mt-1 font-display text-5xl font-bold leading-[1.1] md:text-[64px]">Agenda</h1>
            <Link to="/hub" className="mt-5 grid grid-cols-[34px_minmax(0,1fr)] items-start gap-x-3 gap-y-3 rounded-xl border border-summit-agenda-border bg-summit-surface px-[18px] py-3.5 transition-colors hover:bg-summit-foreground/10 sm:flex sm:items-center">
              <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-lg bg-summit-agenda-red text-summit-foreground">
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1 text-sm leading-[19px] text-summit-nav-muted">
                <strong className="block font-semibold text-summit-foreground">Registered for the summit?</strong>
                <span className="block">Your agenda, workshop group and updates are in the Participant Hub.</span>
              </span>
              <span className="col-start-2 inline-flex shrink-0 items-center gap-1 text-sm font-semibold sm:ml-3">Open the Hub <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></span>
            </Link>
            <nav aria-label="Agenda days" className="mt-6 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
              {publicAgendaDays.map((day) => (
                <Button asChild key={day.id} variant="summit" className="agenda-day-link h-11 gap-1 rounded-none px-[18px] text-sm">
                  <a href={`#${day.id}`} aria-current={activeDay === day.id ? "true" : undefined} onClick={() => setActiveDay(day.id)}>{day.id === "day-0" ? "Sunday" : day.day} <span className="font-medium text-summit-muted">· {day.date.split(" ")[1].slice(0, 3)} {day.date.split(" ")[2].replace(",", "")}</span></a>
                </Button>
              ))}
            </nav>
          </div>
        </header>

        <div className="mx-auto max-w-[1056px] px-6 pb-8">
          {publicAgendaDays.map((day) => {
            const location = locations[Number(day.id.split("-")[1])];
            return (
              <section key={day.id} id={day.id} className="scroll-mt-24 pb-8 pt-5 md:pb-10">
                <div className="border-b border-summit-foreground/25 pb-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-summit-accent">{day.day} · {location?.event_date ?? `${day.date}, 2026`}</p>
                  <h2 className="mt-3 font-display text-2xl font-bold leading-tight md:text-[34px]">{day.theme}</h2>
                  {location ? <LocationSummary location={location} /> : (
                    <div className="mt-4 flex items-start gap-2 text-sm leading-relaxed">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-summit-muted" aria-hidden="true" />
                      <span className="font-semibold text-summit-foreground">{day.venue}</span>
                    </div>
                  )}
                  {day.note && (
                    <p className="mt-5 border-l-2 border-summit-accent/50 pl-4 text-sm font-light leading-relaxed text-summit-muted">
                      <span className="font-medium text-summit-foreground">Poster exhibition</span>
                      <span className="mt-1 block">{day.note.replace(/^Poster exhibition: /, "")}</span>
                    </p>
                  )}
                  {day.id === "day-4" && (
                    <div className="mt-6 max-w-2xl">
                      <p className="inline-flex rounded-full border border-summit-accent/30 bg-summit-accent/10 px-3 py-1 text-xs font-medium text-summit-accent">
                        Open to the community
                      </p>
                      <p className="mt-4 text-xs font-light leading-relaxed text-summit-muted md:text-sm">
                        Registration required. Limited capacity. Subject to approval.
                      </p>
                      <Button asChild variant="summit" className="mt-5 w-full rounded-none sm:w-auto">
                        <a href="https://luma.com/vq70o4hc" target="_blank" rel="noopener noreferrer">
                          Register on Luma <ExternalLink aria-hidden="true" />
                        </a>
                      </Button>
                    </div>
                  )}
                </div>
                <ol>{day.sessions.filter((session) => !isHiddenSession(day.id, session)).map((session) => <Session key={`${day.id}-${session.time}`} session={session} />)}</ol>
              </section>
            );
          })}
          <p className="mb-8 max-w-2xl text-xs font-light leading-relaxed text-summit-muted">
            Parking and access information is based on the venues' published visitor guidance.
          </p>
        </div>
      </main>
      <footer className="agenda-footer px-6 pb-10 pt-8 text-center text-xs font-medium text-summit-muted">
        <div className="flex flex-wrap justify-center gap-x-3.5 gap-y-3">
          <a href="http://polsv.org" target="_blank" rel="noreferrer" className="hover:text-summit-foreground">www.polsv.org</a>
          <Link to="/hub" className="font-medium text-summit-foreground hover:underline">Participant Hub</Link>
          <Link to="/contact" className="hover:text-summit-foreground">Contact us</Link>
          <a href={privacyPolicy.url} target="_blank" rel="noreferrer" className="hover:text-summit-foreground">Privacy Policy</a>
        </div>
      </footer>
    </div>
  );
};

export default Agenda;

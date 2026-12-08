import { useMemo, useState } from "react";
import { AlertCircle, CalendarCheck } from "lucide-react";
import { agendaDays, agendaPhotos, isHiddenSession } from "@/data/agenda2026";
import { canAccessSession, currentOrNextDay, type HubAgendaItem, type HubProfile } from "@/lib/hub";
import { Button } from "@/components/ui/button";

export function HubAgenda({ profile, myItems }: { profile: HubProfile; myItems: HubAgendaItem[] }) {
  const [mode, setMode] = useState<"mine" | "full">("mine");
  const [selectedDay, setSelectedDay] = useState(currentOrNextDay(profile.membership.access_days));
  const day = agendaDays.find((candidate) => candidate.id === `day-${selectedDay}`);
  const fullSessions = useMemo(() => day?.sessions.filter((session) => !isHiddenSession(day.id, session) && canAccessSession(session, profile.membership.roles)) ?? [], [day, profile.membership.roles]);
  const personalItems = myItems.filter((item) => item.dayNumber === selectedDay);

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Agenda</h1>
        <div className="flex rounded-full bg-hub-raised p-1" role="group" aria-label="Agenda view">
          {(["mine", "full"] as const).map((value) => <Button key={value} variant="ghost" onClick={() => setMode(value)} aria-pressed={mode === value} className={`h-9 rounded-full px-4 font-bold hover:bg-hub-surface hover:text-hub-foreground ${mode === value ? "bg-hub-surface text-hub-foreground shadow-sm" : "text-hub-muted"}`}>{value === "mine" ? "Mine" : "Full"}</Button>)}
        </div>
      </div>
      <div className="mt-5 grid grid-cols-4 gap-2" role="group" aria-label="Select summit day">
        {profile.membership.access_days.map((number) => <Button key={number} variant="ghost" onClick={() => setSelectedDay(number)} aria-pressed={selectedDay === number} className={`h-20 flex-col gap-1 rounded-xl border font-medium hover:bg-hub-raised hover:text-hub-foreground ${selectedDay === number ? "border-hub-foreground bg-hub-foreground text-primary-foreground" : "border-hub-border bg-hub-surface text-hub-muted"}`}><span className="text-xs">{["Mon", "Tue", "Wed", "Thu"][number - 1]}</span><span className="text-xl font-extrabold">{13 + number}</span></Button>)}
      </div>
      {day && <section className="mt-6 border-t border-hub-border pt-5"><p className="text-sm font-bold text-hub-accent">{day.theme}</p><p className="mt-1 text-sm leading-relaxed text-hub-muted">{day.venue}</p></section>}

      <div className="mt-6 space-y-4">
        {mode === "mine" ? personalItems.map((item) => (
          <article key={item.key} className="grid grid-cols-[50px_1fr] gap-3 sm:grid-cols-[80px_1fr]"><div className="pt-5 text-sm font-extrabold">{item.session.time.split("–")[0].replace(/\s*(AM|PM)$/, "")}</div>
            <div className="min-w-0 rounded-2xl border border-hub-border bg-hub-surface p-4 sm:p-5">

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  {item.speaking && <span className="rounded-full bg-hub-accent-deep px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-hub-foreground">Your session</span>}
                  {item.assignment && <span className="rounded-full border border-hub-success/50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-hub-success">Assigned</span>}
                  {item.assignmentPending && <span className="rounded-full border border-hub-border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-hub-muted">Assignment pending</span>}
                </div>
                <h2 className="mt-2 font-display text-xl font-semibold leading-snug">{item.group?.title || item.session.title}</h2>
                <p className="mt-1 text-sm text-hub-muted">{item.session.time}</p>
                {item.group && <p className="mt-1 text-sm text-hub-muted">{item.session.title}</p>}
                {(item.group?.room || item.group?.facilitator) && <p className="mt-3 text-sm text-hub-muted">{[item.group.room, item.group.facilitator && `Facilitator: ${item.group.facilitator}`].filter(Boolean).join(" · ")}</p>}
                {!item.group && item.session.details.length > 0 && <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-hub-muted"><span className="flex flex-wrap items-center gap-2">{item.session.details.filter((name) => agendaPhotos[name]).slice(0, 3).map((name) => <img key={name} src={agendaPhotos[name]} alt="" className="h-7 w-7 rounded-full object-cover" />)}{item.session.details.length > 1 ? `${item.session.details[0]} and ${item.session.details.length - 1} others` : item.session.details[0]}</span></p>}
                {item.group?.resources_url && <a href={item.group.resources_url} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4">Preparation materials</a>}
                {item.overlap && <p className="mt-4 flex items-center gap-2 rounded-xl bg-hub-raised px-3 py-2 text-xs text-hub-muted"><AlertCircle className="h-4 w-4 text-hub-accent" />This overlaps with another session. Check the full agenda for parallel options.</p>}
              </div>
            </div>
          </article>
        )) : fullSessions.map((session) => (
          <article key={`${session.time}-${session.title}`} className="grid grid-cols-[50px_1fr] gap-3 sm:grid-cols-[80px_1fr]"><div className="pt-5 text-sm font-extrabold">{session.time.split("–")[0].replace(/\s*(AM|PM)$/, "")}</div>
            <div className="min-w-0 rounded-2xl border border-hub-border bg-hub-surface p-4 sm:p-5">

              <div><h2 className="font-display text-xl font-semibold leading-snug">{session.title}</h2><p className="mt-1 text-sm text-hub-muted">{session.time}</p>{session.subtitle && <p className="mt-2 text-sm text-hub-muted">{session.subtitle}</p>}{session.details.length > 0 && <p className="mt-3 text-sm leading-relaxed text-hub-muted"><span className="flex flex-wrap items-center gap-2">{session.details.filter((name) => agendaPhotos[name]).slice(0, 3).map((name) => <img key={name} src={agendaPhotos[name]} alt="" className="h-7 w-7 rounded-full object-cover" />)}{session.details.length > 1 ? `${session.details[0]} and ${session.details.length - 1} others` : session.details[0]}</span></p>}
                {session.tracks && <ul className="mt-4 space-y-3 border-l border-hub-border pl-4">{session.tracks.map((track) => <li key={track.title}><p className="text-sm font-medium">{track.title}</p>{track.details?.length ? <p className="mt-1 text-xs leading-relaxed text-hub-muted">{track.details.join(" · ")}</p> : null}</li>)}</ul>}
              </div>
            </div>
          </article>
        ))}
      </div>
      {mode === "mine" && personalItems.length === 0 && <div className="rounded-2xl border border-dashed border-hub-border p-10 text-center"><CalendarCheck className="mx-auto h-8 w-8 text-hub-muted" /><h2 className="mt-4 font-display text-xl">No eligible sessions on this day</h2><p className="mt-2 text-sm text-hub-muted">Choose another authorized day or check the full agenda.</p></div>}
      <div className="mt-8 flex justify-center"><Button variant="ghost" onClick={() => window.print()} className="text-hub-muted hover:bg-hub-surface hover:text-hub-foreground">Print this day</Button></div>
    </div>
  );
}

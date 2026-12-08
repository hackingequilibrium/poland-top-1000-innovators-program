import { useMemo, useState } from "react";
import { AlertCircle, CalendarCheck, Clock3, MapPin, UserRound } from "lucide-react";
import { agendaDays, isHiddenSession } from "@/data/agenda2026";
import { canAccessSession, currentOrNextDay, dayNumber, type HubAgendaItem, type HubProfile } from "@/lib/hub";
import { Button } from "@/components/ui/button";

export function HubAgenda({ profile, myItems }: { profile: HubProfile; myItems: HubAgendaItem[] }) {
  const [mode, setMode] = useState<"mine" | "full">("mine");
  const [selectedDay, setSelectedDay] = useState(currentOrNextDay(profile.membership.access_days));
  const day = agendaDays.find((candidate) => candidate.id === `day-${selectedDay}`);
  const fullSessions = useMemo(() => day?.sessions.filter((session) => !isHiddenSession(day.id, session) && canAccessSession(session, profile.membership.roles)) ?? [], [day, profile.membership.roles]);
  const personalItems = myItems.filter((item) => item.dayNumber === selectedDay);

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-hub-accent">14–17 December 2026</p>
      <div className="mt-3 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div><h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">Your agenda</h1><p className="mt-3 text-hub-muted">Published sessions, your commitments and assigned workshops.</p></div>
        <div className="flex rounded-xl border border-hub-border bg-hub-surface p-1" role="group" aria-label="Agenda view">
          <button type="button" onClick={() => setMode("mine")} aria-pressed={mode === "mine"} className={`min-h-10 rounded-lg px-4 text-sm font-medium ${mode === "mine" ? "bg-hub-raised text-hub-foreground" : "text-hub-muted"}`}>My agenda</button>
          <button type="button" onClick={() => setMode("full")} aria-pressed={mode === "full"} className={`min-h-10 rounded-lg px-4 text-sm font-medium ${mode === "full" ? "bg-hub-raised text-hub-foreground" : "text-hub-muted"}`}>Full agenda</button>
        </div>
      </div>

      <div className="mt-8 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Select summit day">
        {profile.membership.access_days.map((number) => {
          const agendaDay = agendaDays.find((candidate) => dayNumber(candidate.id) === number);
          return <button key={number} type="button" onClick={() => setSelectedDay(number)} aria-pressed={selectedDay === number} className={`min-w-[132px] rounded-2xl border px-4 py-3 text-left transition-colors ${selectedDay === number ? "border-hub-accent bg-hub-raised" : "border-hub-border bg-hub-surface text-hub-muted hover:text-hub-foreground"}`}><span className="block text-xs font-semibold uppercase tracking-wider">Day {number}</span><span className="mt-1 block text-xs">{agendaDay?.date.replace(/^[A-Za-z]+, /, "")}</span></button>;
        })}
      </div>

      {day && <section className="mt-5 rounded-2xl border border-hub-border bg-hub-surface p-5"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-hub-accent">{day.theme}</p><p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-hub-muted"><MapPin className="mt-0.5 h-4 w-4 shrink-0" />{day.venue}</p></section>}

      <div className="mt-6 space-y-4">
        {mode === "mine" ? personalItems.map((item) => (
          <article key={item.key} className="rounded-2xl border border-hub-border bg-hub-surface p-5 sm:p-6">
            <div className="grid gap-4 sm:grid-cols-[150px_1fr]">
              <div className="flex items-center gap-2 text-sm font-medium text-hub-muted sm:items-start"><Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-hub-accent" />{item.session.time}</div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  {item.speaking && <span className="rounded-full bg-hub-accent-deep px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-hub-foreground">Your session</span>}
                  {item.assignment && <span className="rounded-full border border-hub-success/50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-hub-success">Assigned</span>}
                  {item.assignmentPending && <span className="rounded-full border border-hub-border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-hub-muted">Assignment pending</span>}
                </div>
                <h2 className="mt-2 font-display text-xl font-semibold leading-snug">{item.group?.title || item.session.title}</h2>
                {item.group && <p className="mt-1 text-sm text-hub-muted">{item.session.title}</p>}
                {(item.group?.room || item.group?.facilitator) && <p className="mt-3 text-sm text-hub-muted">{[item.group.room, item.group.facilitator && `Facilitator: ${item.group.facilitator}`].filter(Boolean).join(" · ")}</p>}
                {!item.group && item.session.details.length > 0 && <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-hub-muted"><UserRound className="mt-0.5 h-4 w-4 shrink-0" />{item.session.details.join(" · ")}</p>}
                {item.group?.resources_url && <a href={item.group.resources_url} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4">Preparation materials</a>}
                {item.overlap && <p className="mt-4 flex items-center gap-2 rounded-xl bg-hub-raised px-3 py-2 text-xs text-hub-muted"><AlertCircle className="h-4 w-4 text-hub-accent" />This overlaps with another session. Check the full agenda for parallel options.</p>}
              </div>
            </div>
          </article>
        )) : fullSessions.map((session) => (
          <article key={`${session.time}-${session.title}`} className="rounded-2xl border border-hub-border bg-hub-surface p-5 sm:p-6">
            <div className="grid gap-4 sm:grid-cols-[150px_1fr]">
              <div className="flex items-center gap-2 text-sm font-medium text-hub-muted sm:items-start"><Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-hub-accent" />{session.time}</div>
              <div><h2 className="font-display text-xl font-semibold leading-snug">{session.title}</h2>{session.subtitle && <p className="mt-2 text-sm text-hub-muted">{session.subtitle}</p>}{session.details.length > 0 && <p className="mt-3 text-sm leading-relaxed text-hub-muted">{session.details.join(" · ")}</p>}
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

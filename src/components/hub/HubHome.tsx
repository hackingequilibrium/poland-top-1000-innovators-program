import { ArrowRight, Bell, CalendarDays, Clock3, MapPin, Navigation, Users } from "lucide-react";
import { agendaDays } from "@/data/agenda2026";
import type { SummitLocation2026 } from "@/lib/locations2026";
import { currentOrNextDay, fullName, nextAgendaItem, type HubAgendaItem, type HubAnnouncement, type HubProfile } from "@/lib/hub";
import type { HubView } from "@/components/hub/HubShell";
import { Button } from "@/components/ui/button";

export function HubHome({ profile, items, assignmentsCount, announcements, locations, onNavigate }: {
  profile: HubProfile;
  items: HubAgendaItem[];
  assignmentsCount: number;
  announcements: HubAnnouncement[];
  locations: SummitLocation2026[];
  onNavigate: (view: HubView) => void;
}) {
  const firstName = profile.person.first_name || "there";
  const selectedDay = currentOrNextDay(profile.membership.access_days);
  const day = agendaDays.find((candidate) => candidate.id === `day-${selectedDay}`);
  const location = locations.find((candidate) => candidate.day_number === selectedDay);
  const next = nextAgendaItem(items);
  const assignments = items.filter((item) => item.assignment);

  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-hub-accent">TOP 1000 Summit II</p>
          <h1 className="mt-3 font-display text-4xl font-bold tracking-[-0.03em] sm:text-5xl">Hello, {firstName}.</h1>
          <p className="mt-3 text-hub-muted">Everything you need for 14–17 December.</p>
        </div>
        <div className="w-fit rounded-full border border-hub-border bg-hub-surface px-4 py-2 text-xs font-medium text-hub-muted">{fullName(profile.person)} · {profile.membership.roles.join(" · ")}</div>
      </section>

      {next ? (
        <section className="relative overflow-hidden rounded-3xl border border-hub-border bg-hub-surface p-6 sm:p-8" aria-labelledby="next-session-title">
          <div className="absolute inset-y-0 left-0 w-1 bg-hub-accent" aria-hidden="true" />
          <div className="flex flex-col justify-between gap-7 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-hub-muted"><Clock3 className="h-4 w-4 text-hub-accent" /> Next on your agenda</p>
              <h2 id="next-session-title" className="mt-4 font-display text-2xl font-semibold leading-tight sm:text-3xl">{next.group?.title || next.session.title}</h2>
              {next.group && <p className="mt-2 text-sm text-hub-muted">{next.session.title}</p>}
              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-hub-muted">
                <span>{next.day.day} · {next.session.time}</span>
                <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4" />{next.group?.room || next.day.venue}</span>
              </div>
              {next.assignmentPending && <p className="mt-4 inline-flex rounded-full border border-hub-border px-3 py-1 text-xs text-hub-muted">Workshop assignment pending</p>}
            </div>
            <Button onClick={() => onNavigate("agenda")} variant="outline" className="w-fit rounded-xl border-hub-border bg-transparent text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground">Open my agenda <ArrowRight className="ml-2 h-4 w-4" /></Button>
          </div>
        </section>
      ) : (
        <section className="rounded-3xl border border-hub-border bg-hub-surface p-8"><h2 className="font-display text-2xl">Your summit agenda is complete.</h2><p className="mt-2 text-hub-muted">Thank you for being part of Summit II.</p></section>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-3xl border border-hub-border bg-hub-surface p-6 sm:p-7" aria-labelledby="workshops-title">
          <div className="flex items-center justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-hub-muted">Your groups</p><h2 id="workshops-title" className="mt-2 font-display text-2xl font-semibold">Workshop assignments</h2></div><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-hub-raised"><CalendarDays className="h-5 w-5 text-hub-accent" /></span></div>
          {assignments.length ? (
            <ul className="mt-6 divide-y divide-hub-border">
              {assignments.map((item) => <li key={item.key} className="py-4 first:pt-0 last:pb-0"><p className="font-medium">{item.group?.title || "Assigned workshop"}</p><p className="mt-1 text-sm text-hub-muted">{item.day.day} · {item.session.time}{item.group?.room ? ` · ${item.group.room}` : ""}</p>{item.group?.facilitator && <p className="mt-1 text-xs text-hub-muted">Facilitator: {item.group.facilitator}</p>}</li>)}
            </ul>
          ) : (
            <div className="mt-6 rounded-2xl border border-dashed border-hub-border p-5"><p className="text-sm font-medium">No workshop groups assigned yet</p><p className="mt-2 text-sm leading-relaxed text-hub-muted">The organizers will add your group here. Check back before your first workshop.</p></div>
          )}
          <button type="button" onClick={() => onNavigate("agenda")} className="mt-6 flex items-center gap-2 text-sm font-medium text-hub-foreground underline decoration-hub-border underline-offset-4 hover:decoration-hub-accent">View all sessions <ArrowRight className="h-4 w-4" /></button>
          <span className="sr-only">{assignmentsCount} assignments</span>
        </section>

        <section className="rounded-3xl border border-hub-border bg-hub-surface p-6 sm:p-7" aria-labelledby="venue-title">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-hub-muted">{day?.date}</p>
          <h2 id="venue-title" className="mt-2 font-display text-2xl font-semibold">Your venue</h2>
          <div className="mt-6 flex gap-3"><MapPin className="mt-1 h-5 w-5 shrink-0 text-hub-accent" /><div><p className="font-medium leading-relaxed">{location?.venue || day?.venue}</p><p className="mt-2 text-sm leading-relaxed text-hub-muted">{location?.address}</p></div></div>
          {location?.parking && <p className="mt-5 border-t border-hub-border pt-5 text-sm leading-relaxed text-hub-muted"><strong className="font-medium text-hub-foreground">Parking: </strong>{location.parking}</p>}
          {location?.maps_url && <a href={location.maps_url} target="_blank" rel="noreferrer" className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-hub-foreground underline decoration-hub-border underline-offset-4 hover:decoration-hub-accent"><Navigation className="h-4 w-4" /> Directions &amp; arrival</a>}
        </section>
      </div>

      <section aria-labelledby="latest-title">
        <div className="flex items-center justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-hub-muted">From the organizers</p><h2 id="latest-title" className="mt-2 font-display text-2xl font-semibold">Latest updates</h2></div><Button variant="ghost" onClick={() => onNavigate("updates")} className="text-hub-muted hover:bg-hub-surface hover:text-hub-foreground">View all <ArrowRight className="ml-2 h-4 w-4" /></Button></div>
        {announcements.length ? <div className="mt-5 grid gap-4 md:grid-cols-2">{announcements.slice(0, 2).map((announcement) => <button type="button" onClick={() => onNavigate("updates")} key={announcement.id} className="rounded-2xl border border-hub-border bg-hub-surface p-5 text-left transition-colors hover:bg-hub-raised"><div className="flex items-center gap-2 text-xs text-hub-muted"><Bell className="h-4 w-4 text-hub-accent" />{new Date(announcement.publish_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}{announcement.priority === "important" && <span className="rounded-full bg-hub-accent-deep px-2 py-0.5 font-medium text-hub-foreground">Important</span>}</div><h3 className="mt-3 font-display text-lg font-semibold">{announcement.title}</h3><p className="mt-2 line-clamp-2 text-sm leading-relaxed text-hub-muted">{announcement.message}</p></button>)}</div> : <div className="mt-5 rounded-2xl border border-dashed border-hub-border p-6 text-sm text-hub-muted">No updates yet. Organizer announcements will appear here.</div>}
      </section>

      <button type="button" onClick={() => onNavigate("people")} className="group flex w-full items-center justify-between rounded-3xl border border-hub-border bg-hub-raised p-6 text-left sm:p-7"><div className="flex items-center gap-4"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-hub-surface"><Users className="h-5 w-5 text-hub-accent" /></span><div><h2 className="font-display text-xl font-semibold">Meet the community</h2><p className="mt-1 text-sm text-hub-muted">Find researchers, founders, investors and mentors.</p></div></div><ArrowRight className="h-5 w-5 text-hub-muted transition-transform group-hover:translate-x-1" /></button>
    </div>
  );
}

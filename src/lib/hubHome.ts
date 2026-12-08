import type { HubMembership, HubPerson } from "@/lib/hub";

/** Dates and timezone of the event, as stored in the event record. */
export type HubEventDates = { start_date: string; end_date: string; timezone: string };
export type SummitPhase = "before" | "during" | "after";

/** Calendar date (YYYY-MM-DD) at the venue, wherever the viewer is. */
export function venueDate(now: number, timezone: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Before / during / after follows the venue's calendar, never the viewer's. */
export function summitPhase(now: number, event: HubEventDates): { phase: SummitPhase; daysUntil: number } {
  const today = venueDate(now, event.timezone);
  const daysUntil = Math.round((Date.parse(`${event.start_date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
  const phase: SummitPhase = today < event.start_date ? "before" : today <= event.end_date ? "during" : "after";
  return { phase, daysUntil: Math.max(daysUntil, 0) };
}

export function countdownLabel(daysUntil: number) {
  return daysUntil <= 1 ? "Summit starts tomorrow" : `Summit starts in ${daysUntil} days`;
}

/** The greeting follows the viewer's own clock. */
export function greeting(hour: number) {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 18) return "Good afternoon";
  return "Good evening";
}

/** "Happening now", "Starts in 42 min" or "Starts in 3 h"; nothing when it is more than a day away. */
export function sessionStatus(start: number | null, end: number | null, now: number) {
  if (start === null) return null;
  if (now >= start) return end !== null && now < end ? "Happening now" : null;
  const minutes = Math.ceil((start - now) / 60_000);
  if (minutes < 60) return `Starts in ${minutes} min`;
  if (minutes < 24 * 60) return `Starts in ${Math.round(minutes / 60)} h`;
  return null;
}

/** Venue time first; the viewer's own time is added only when their clock differs from the venue's. */
export function dualTimeLabel(timestamp: number, venueTimezone: string, viewerTimezone: string, viewerLocale?: string) {
  const venue = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: venueTimezone }).format(timestamp);
  const wallClock = (timezone: string) => new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(timestamp);
  let sameClock = true;
  try { sameClock = wallClock(venueTimezone) === wallClock(viewerTimezone); } catch { return venue; }
  if (sameClock) return venue;
  const zone = new Intl.DateTimeFormat("en-US", { timeZone: venueTimezone, timeZoneName: "shortGeneric" })
    .formatToParts(timestamp).find((part) => part.type === "timeZoneName")?.value ?? "";
  const viewer = new Intl.DateTimeFormat(viewerLocale, { hour: "numeric", minute: "2-digit", timeZone: viewerTimezone }).format(timestamp);
  return `${venue}${zone ? ` ${zone}` : ""} · ${viewer} your time`;
}

/** "14–17 December" from the event record. */
export function eventDateRange(event: HubEventDates) {
  const part = (date: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(Date.parse(`${date}T00:00:00Z`));
  const sameMonth = event.start_date.slice(0, 7) === event.end_date.slice(0, 7);
  const start = part(event.start_date, sameMonth ? { day: "numeric" } : { day: "numeric", month: "long" });
  return `${start}–${part(event.end_date, { day: "numeric", month: "long" })}`;
}

/** "Mon 14 Dec" for a YYYY-MM-DD date. */
export function shortDayLabel(date: string) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" })
    .format(Date.parse(`${date}T00:00:00Z`)).replace(",", "");
}

/** The five recommended profile fields, for the "Complete your profile (2 of 5)" prompt. */
export function profileSteps(person: Pick<HubPerson, "title" | "affiliation" | "photo_url" | "bio" | "linkedin_url">) {
  const steps = [
    { label: "Photo", done: person.photo_url.trim().length > 0 },
    { label: "Title", done: person.title.trim().length > 0 },
    { label: "Organization", done: person.affiliation.trim().length > 0 },
    { label: "Bio", done: person.bio.trim().length > 0 },
    { label: "LinkedIn", done: person.linkedin_url.trim().length > 0 },
  ];
  return { steps, done: steps.filter((step) => step.done).length, total: steps.length };
}

/** The three "Get ready" steps before the summit. Open steps come first; finished ones move to the bottom. */
export function getReadySteps(
  person: Pick<HubPerson, "title" | "affiliation" | "photo_url" | "bio">,
  membership: Pick<HubMembership, "privacy_reviewed_at">,
) {
  const missing = [["title", person.title], ["organization", person.affiliation], ["a short bio", person.bio]]
    .filter(([, value]) => !value.trim()).map(([label]) => label);
  const list = missing.length > 1 ? `${missing.slice(0, -1).join(", ")} and ${missing.at(-1)}` : missing[0] ?? "";
  const steps = [
    { id: "profile" as const, title: "Finish your profile", detail: `Add your ${list}`, action: "Finish", done: missing.length === 0 },
    { id: "visibility" as const, title: "Choose what others can see", detail: "Not set yet: directory listing, email and phone", action: "Choose", done: Boolean(membership.privacy_reviewed_at) },
    { id: "photo" as const, title: "Add a photo", detail: "People put a face to the name before they meet you", action: "Add", done: person.photo_url.trim().length > 0 },
  ];
  const done = steps.filter((step) => step.done);
  return { open: steps.filter((step) => !step.done), done, doneCount: done.length, total: steps.length };
}

/** "Today" or "Tomorrow" for a YYYY-MM-DD date, judged by the venue's calendar; nothing for any other day. */
export function relativeDay(date: string, now: number, timezone: string): "Today" | "Tomorrow" | null {
  const days = Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${venueDate(now, timezone)}T00:00:00Z`)) / 86_400_000);
  return days === 0 ? "Today" : days === 1 ? "Tomorrow" : null;
}

/**
 * The "You're all set" line shows once: gone for good after it is closed, and gone on the next visit after it was seen.
 * `stored` is the remembered state ("seen" or "dismissed"); `shownThisVisit` keeps it up while the first visit lasts.
 */
export function showAllSetLine(stored: string | null, shownThisVisit: boolean) {
  return stored !== "dismissed" && (stored === null || shownThisVisit);
}

export type CalendarEntry = { uid: string; title: string; start: number; end: number; location: string };

const calendarText = (value: string) => value.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
const calendarTime = (timestamp: number) => new Date(timestamp).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");

/** A calendar file (iCalendar) of the participant's own agenda; times are absolute, so every calendar shows them correctly. */
export function agendaCalendar(entries: CalendarEntry[], createdAt: number) {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//PolSV//Top 1000 Hub//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  for (const entry of entries) {
    lines.push("BEGIN:VEVENT", `UID:${entry.uid}`, `DTSTAMP:${calendarTime(createdAt)}`, `DTSTART:${calendarTime(entry.start)}`, `DTEND:${calendarTime(entry.end)}`, `SUMMARY:${calendarText(entry.title)}`);
    if (entry.location.trim()) lines.push(`LOCATION:${calendarText(entry.location.trim())}`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

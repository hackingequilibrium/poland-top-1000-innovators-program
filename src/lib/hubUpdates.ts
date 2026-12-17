import type { AgendaDay } from "@/data/agenda2026";
import type { HubAnnouncement } from "@/lib/hub";
import { shortDayLabel, venueDate } from "@/lib/hubHome";

/**
 * Update types organizers can choose; each has its own label and icon in the Hub.
 * "Important" is a separate switch that turns any type red, except General, which is never red.
 */
export const HUB_UPDATE_CATEGORIES = [
  { id: "schedule_change", label: "Schedule change", description: "Time, room, speaker or cancellation.", example: "Workshop 2A moves to the Gold Lounge", hint: "Important by default · emails the session’s speakers", importantByDefault: true },
  { id: "arrival_venue", label: "Arrival & venue", description: "Registration, badges, doors, Wi-Fi, parking, access.", example: "Pick up your badge from 8:00 AM on Mon 14 Dec", hint: "Normal · important on the day it applies", importantByDefault: false },
  { id: "transport", label: "Transport", description: "Shuttles, pickup points, travel between venues.", example: "Day 1 shuttle departs at 7:15 AM from the Marriott", hint: "Normal · ends after the trip", importantByDefault: false },
  { id: "workshop_prep", label: "Workshop & prep", description: "Groups published, prep materials, what to bring.", example: "Your workshop groups are now live", hint: "Normal · usually sent to one group", importantByDefault: false },
  { id: "social", label: "Social & networking", description: "Gala, receptions, meetups, dress code.", example: "Gala arrival time and dress code", hint: "Normal · only eligible guests", importantByDefault: false },
  { id: "general", label: "General", description: "Welcome, thanks, feedback, profile reminders.", example: "Welcome to the Top 1000 Hub", hint: "Normal · grey, never red", importantByDefault: false },
] as const;
export type HubUpdateCategory = (typeof HUB_UPDATE_CATEGORIES)[number]["id"];

export const updateCategory = (value: string): HubUpdateCategory =>
  HUB_UPDATE_CATEGORIES.some((category) => category.id === value) ? (value as HubUpdateCategory) : "general";

export const updateCategoryLabel = (value: string) =>
  HUB_UPDATE_CATEGORIES.find((category) => category.id === updateCategory(value))!.label;

/** General updates can never be important. */
export const canBeImportant = (category: string) => updateCategory(category) !== "general";

/** The priority a type starts with when an organizer picks it: only schedule changes start as important. */
export const defaultPriority = (category: string): "normal" | "important" =>
  HUB_UPDATE_CATEGORIES.find((item) => item.id === updateCategory(category))!.importantByDefault ? "important" : "normal";

export const isImportantUpdate = (update: Pick<HubAnnouncement, "priority" | "category">) =>
  update.priority === "important" && canBeImportant(update.category);

/** "Important · Schedule change", "Transport", "General". */
export function updateKicker(update: Pick<HubAnnouncement, "priority" | "category">) {
  const label = updateCategoryLabel(update.category);
  return isImportantUpdate(update) ? `Important · ${label}` : label;
}

/** Short one-line headline for the Home banner: "Schedule change: Workshop 2A moves to the Gold Lounge". */
export function updateHeadline(update: Pick<HubAnnouncement, "title" | "category">) {
  const label = updateCategoryLabel(update.category);
  if (updateCategory(update.category) === "general" || update.title.toLowerCase().startsWith(label.toLowerCase())) return update.title;
  return `${label}: ${update.title}`;
}

/** Updates an organizer pinned to the top of Home; each stays there, read or not, until its pin time passes. */
export function pinnedUpdates<T extends Pick<HubAnnouncement, "pinned_until">>(updates: T[], now: number) {
  return updates.filter((update) => update.pinned_until !== null && Date.parse(update.pinned_until) > now);
}

/** The update Home points to: the newest unread important one, otherwise the newest unread one. */
export function bannerUpdate<T extends Pick<HubAnnouncement, "id" | "priority" | "category">>(updates: T[], readIds: Set<string>) {
  const unread = updates.filter((update) => !readIds.has(update.id));
  return unread.find(isImportantUpdate) ?? unread[0] ?? null;
}

const zoneName = (timestamp: number, timezone: string) =>
  new Intl.DateTimeFormat("en-US", { timeZone: timezone, timeZoneName: "shortGeneric" })
    .formatToParts(timestamp).find((part) => part.type === "timeZoneName")?.value ?? "";

/** Updates are grouped by the venue's calendar: "Today", "Yesterday", then "Sun 6 Dec". */
export function updateDayLabel(publishAt: string, now: number, timezone: string) {
  const day = venueDate(Date.parse(publishAt), timezone);
  const gap = Math.round((Date.parse(`${venueDate(now, timezone)}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`)) / 86_400_000);
  return gap <= 0 ? "Today" : gap === 1 ? "Yesterday" : shortDayLabel(day);
}

/** "9:11 PM PT" for today's updates, "Sun 6 Dec, 9:11 PM PT" for older ones; always venue time. */
export function updateTimeLabel(publishAt: string, now: number, timezone: string) {
  const timestamp = Date.parse(publishAt);
  const time = `${new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: timezone }).format(timestamp)} ${zoneName(timestamp, timezone)}`.trim();
  const day = venueDate(timestamp, timezone);
  return day === venueDate(now, timezone) ? time : `${shortDayLabel(day)}, ${time}`;
}

export function groupUpdatesByDay<T extends Pick<HubAnnouncement, "publish_at">>(updates: T[], now: number, timezone: string) {
  const groups: { label: string; updates: T[] }[] = [];
  for (const update of updates) {
    const label = updateDayLabel(update.publish_at, now, timezone);
    const last = groups.at(-1);
    if (last?.label === label) last.updates.push(update); else groups.push({ label, updates: [update] });
  }
  return groups;
}

/** Organizers can make part of a message bold by wrapping it in **double asterisks**. */
export function messageParts(message: string) {
  return message.split(/(\*\*[^*\n]+\*\*)/).filter(Boolean).map((part) =>
    /^\*\*[^*\n]+\*\*$/.test(part) ? { text: part.slice(2, -2), bold: true } : { text: part, bold: false });
}

export const plainMessage = (message: string) => messageParts(message).map((part) => part.text).join("");

const HUB_HOSTS = ["top1000.polsv.org"];
const HUB_VIEWS = ["home", "agenda", "people", "startups", "updates", "profile"] as const;

/** A link that points at a Hub screen opens inside the Hub instead of a new tab. */
export function hubViewFromLink(link: string, currentHost = ""): (typeof HUB_VIEWS)[number] | null {
  try {
    const url = new URL(link);
    if (!HUB_HOSTS.includes(url.hostname) && url.hostname !== currentHost) return null;
    const match = url.pathname.match(/^\/hub(?:\/([a-z]+))?\/?$/);
    if (!match) return null;
    const view = match[1] ?? "home";
    return (HUB_VIEWS as readonly string[]).includes(view) ? (view as (typeof HUB_VIEWS)[number]) : null;
  } catch {
    return null;
  }
}

export type ChangeSession = { key: string; label: string; speakers: string[] };

const personKey = (name: string) => name.replace(/\s*\([^)]*\)\s*$/, "").trim().toLowerCase();

/** Sessions a schedule change can be about: every agenda row with named speakers or workshop leaders. */
export function sessionsWithSpeakers(days: AgendaDay[]): ChangeSession[] {
  return days.flatMap((day) => day.sessions.map((session) => ({
    key: `${day.id}|${session.time}|${session.title}`,
    label: `${day.day} · ${session.time} · ${session.title}`,
    speakers: [...new Set([...session.details, ...(session.tracks ?? []).flatMap((track) => track.details ?? [])])],
  }))).filter((session) => session.speakers.length > 0);
}

/**
 * A schedule change stays in the Hub, except that the speakers of the affected session are also emailed.
 * Returns who gets that email, and which speakers cannot be reached (not in the Hub, deactivated or no email).
 */
export function speakerEmailRecipients<T extends { name: string; email: string | null; deactivated: boolean }>(speakers: string[], people: T[]) {
  const recipients: T[] = [];
  const unreachable: string[] = [];
  for (const speaker of speakers) {
    const match = people.find((person) => personKey(person.name) === personKey(speaker) && person.email && !person.deactivated);
    if (match) { if (!recipients.includes(match)) recipients.push(match); } else unreachable.push(speaker);
  }
  return { recipients, unreachable };
}

/**
 * The updates addressed to one participant: summit-wide ones, their roles, their days, their workshop groups
 * (a session's group, or their group number G1–G4 / "any" for everyone who has a number)
 * and notices sent to them personally. Organizers can read every update, so their own Hub is filtered here too
 * and never shows another participant's personal notice.
 */
export function updatesForParticipant<T extends Pick<HubAnnouncement, "target_type" | "target_value">>(
  updates: T[],
  me: { personId: string; roles: string[]; accessDays: number[]; groupIds: string[]; workshopGroup?: string | null },
) {
  return updates.filter((update) => {
    switch (update.target_type) {
      case "everyone": return true;
      case "role": return me.roles.includes(update.target_value);
      case "day": return me.accessDays.some((day) => String(day) === update.target_value);
      case "person": return update.target_value === me.personId;
      case "group": return me.groupIds.includes(update.target_value);
      case "workshop_group": return Boolean(me.workshopGroup) && (update.target_value === "any" || update.target_value === me.workshopGroup);
      default: return false;
    }
  });
}

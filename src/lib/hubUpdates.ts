import type { HubAnnouncement } from "@/lib/hub";
import { shortDayLabel, venueDate } from "@/lib/hubHome";

/** Update types organizers can choose; each has its own label and icon in the Hub. */
export const HUB_UPDATE_CATEGORIES = [
  { id: "general", label: "General" },
  { id: "room_change", label: "Room change" },
  { id: "transport", label: "Transport" },
] as const;
export type HubUpdateCategory = (typeof HUB_UPDATE_CATEGORIES)[number]["id"];

export const updateCategory = (value: string): HubUpdateCategory =>
  HUB_UPDATE_CATEGORIES.some((category) => category.id === value) ? (value as HubUpdateCategory) : "general";

export const updateCategoryLabel = (value: string) =>
  HUB_UPDATE_CATEGORIES.find((category) => category.id === updateCategory(value))!.label;

/** "Important · Room change", "Transport", "General". */
export function updateKicker(update: Pick<HubAnnouncement, "priority" | "category">) {
  const label = updateCategoryLabel(update.category);
  if (update.priority !== "important") return label;
  return updateCategory(update.category) === "general" ? "Important" : `Important · ${label}`;
}

/** Short one-line headline for the Home banner: "Room change: Workshop 2A moves to the Gold Lounge". */
export function updateHeadline(update: Pick<HubAnnouncement, "title" | "category">) {
  const label = updateCategoryLabel(update.category);
  if (updateCategory(update.category) === "general" || update.title.toLowerCase().startsWith(label.toLowerCase())) return update.title;
  return `${label}: ${update.title}`;
}

/** The update Home points to: the newest unread important one, otherwise the newest unread one. */
export function bannerUpdate<T extends Pick<HubAnnouncement, "id" | "priority">>(updates: T[], readIds: Set<string>) {
  const unread = updates.filter((update) => !readIds.has(update.id));
  return unread.find((update) => update.priority === "important") ?? unread[0] ?? null;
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
const HUB_VIEWS = ["home", "agenda", "people", "updates", "profile"] as const;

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

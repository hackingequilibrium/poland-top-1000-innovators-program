import type { Database } from "@/integrations/supabase/types";
import { agendaDays, isHiddenSession, type AgendaDay, type AgendaSession, type AgendaTrack } from "@/data/agenda2026";

export const HUB_EVENT_SLUG = "summit-ii-2026";
export const HUB_EVENT_ID = "10000000-0000-4000-8000-000000002026";
export const HUB_TIMEZONE = "America/Los_Angeles";

export type HubPerson = Database["public"]["Tables"]["hub_people"]["Row"];
export type HubMembership = Database["public"]["Tables"]["hub_memberships"]["Row"];
export type HubAssignment = Database["public"]["Tables"]["hub_assignments"]["Row"];
export type HubWorkshopBlock = Database["public"]["Tables"]["hub_workshop_blocks"]["Row"];
export type HubWorkshopGroup = Database["public"]["Tables"]["hub_workshop_groups"]["Row"];
export type HubAnnouncement = Database["public"]["Tables"]["hub_announcements"]["Row"];
export type HubProfile = { person: HubPerson; membership: HubMembership };
export type HubDirectoryPerson = Database["public"]["Functions"]["hub_directory"]["Returns"][number];

export function onboardingPrivacy(membership: Pick<HubMembership, "directory_opt_out">) {
  return { directory: !membership.directory_opt_out, shareEmail: false, sharePhone: false };
}

/** Participant-facing discovery requires accepted access and completed onboarding, including for published speakers. */
export function isHubDirectoryVisible({ person, membership }: HubProfile) {
  return membership.account_status === "activated"
    && membership.terms_accepted_at !== null
    && !membership.directory_opt_out
    && (membership.directory_visible || person.public_speaker);
}

export const HUB_ROLES = ["attendee", "speaker", "organizer", "investor", "mentor", "community guest", "partner", "team", "volunteer"] as const;
/** Adds or removes one participant type; returns null when nothing changes or the last type would be removed. */
export function nextRoles(current: string[], role: string, add: boolean): string[] | null {
  if (add) return current.includes(role) ? null : [...current, role];
  if (!current.includes(role) || current.length === 1) return null;
  return current.filter((item) => item !== role);
}

export const HUB_VERTICALS = ["Biomed & Life Sciences", "Energy & Sustainability", "Space & Aviation", "Dual-Use Technologies"] as const;
export const HUB_OBJECTIVES = [
  "Find collaborators",
  "Find investors",
  "Find industry partners",
  "Find mentors",
  "Offer mentorship",
  "Discover investment opportunities",
  "Commercialization & licensing",
  "US market entry",
  "Professional networking",
] as const;

export const fullName = (person: Pick<HubPerson, "first_name" | "last_name">) =>
  `${person.first_name} ${person.last_name}`.trim();

export function splitFullName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return { first_name: parts.slice(0, -1).join(" "), last_name: parts.at(-1) ?? "" };
}

export function profileCompleteness(person: Pick<HubPerson, "title" | "affiliation" | "photo_url" | "bio" | "linkedin_url">) {
  const recommended = [person.title, person.affiliation, person.photo_url, person.bio, person.linkedin_url];
  return Math.round((recommended.filter((value) => value.trim().length > 0).length / recommended.length) * 100);
}

export const dayNumber = (dayId: string) => Number(dayId.replace("day-", ""));
export const DAY_DATES: Record<number, string> = { 0: "2026-12-13", 1: "2026-12-14", 2: "2026-12-15", 3: "2026-12-16", 4: "2026-12-17" };

export const WORKSHOP_BLOCKS_BY_SESSION: Record<string, string> = {
  "1|Parallel Workshops – 1A": "D1-WORKSHOP-1A",
  "1|Parallel Workshops – 1B": "D1-WORKSHOP-1B",
  "2|Parallel Workshops – 2A": "D2-WORKSHOP-2A",
  "2|Parallel Workshops – 2B": "D2-WORKSHOP-2B",
  "2|Workshop: AI in Academia: From Experimentation to Application": "D2-AI-WORKSHOP",
  "3|Parallel Workshops – 3A": "D3-WORKSHOP-3A",
  "3|Parallel Workshops – 3B": "D3-WORKSHOP-3B",
};

export function sessionBlockKey(day: number, session: AgendaSession) {
  return WORKSHOP_BLOCKS_BY_SESSION[`${day}|${session.title}`] ?? null;
}

function clockMinutes(hour: number, minute: number, meridiem: string) {
  const normalized = hour % 12;
  return (normalized + (meridiem === "PM" ? 12 : 0)) * 60 + minute;
}

/** A single clock time such as a bus departure ("7:30 AM"), which starts and ends at the same moment. */
function singleTimeTimestamp(day: number, time: string) {
  const match = time.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (!match || !DAY_DATES[day]) return null;
  const minutes = clockMinutes(Number(match[1]), Number(match[2]), match[3]);
  const hours = Math.floor(minutes / 60).toString().padStart(2, "0");
  const mins = (minutes % 60).toString().padStart(2, "0");
  return new Date(`${DAY_DATES[day]}T${hours}:${mins}:00-08:00`).getTime();
}

export function sessionStartTimestamp(day: number, time: string) {
  const single = singleTimeTimestamp(day, time);
  if (single !== null) return single;
  const match = time.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?\s*[–-]\s*(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (!match || !DAY_DATES[day]) return null;
  const [, startHour, startMinute, explicitStart, endHour, endMinute, endMeridiem] = match;
  const end = clockMinutes(Number(endHour), Number(endMinute), endMeridiem);
  let start = explicitStart
    ? clockMinutes(Number(startHour), Number(startMinute), explicitStart)
    : clockMinutes(Number(startHour), Number(startMinute), endMeridiem);
  if (!explicitStart) {
    const alternate = clockMinutes(Number(startHour), Number(startMinute), endMeridiem === "AM" ? "PM" : "AM");
    const duration = end - start;
    if (duration < 0 || duration > 12 * 60) start = alternate;
  }
  const hours = Math.floor(start / 60).toString().padStart(2, "0");
  const minutes = (start % 60).toString().padStart(2, "0");
  return new Date(`${DAY_DATES[day]}T${hours}:${minutes}:00-08:00`).getTime();
}

export function sessionEndTimestamp(day: number, time: string) {
  const single = singleTimeTimestamp(day, time);
  if (single !== null) return single;
  const match = time.match(/[–-]\s*(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (!match || !DAY_DATES[day]) return null;
  const minutes = clockMinutes(Number(match[1]), Number(match[2]), match[3]);
  const hours = Math.floor(minutes / 60).toString().padStart(2, "0");
  const mins = (minutes % 60).toString().padStart(2, "0");
  return new Date(`${DAY_DATES[day]}T${hours}:${mins}:00-08:00`).getTime();
}

/** The evening before the summit: Hub-only, so it stays out of the public program and needs no pass day of its own. */
export const PRE_SUMMIT_DAY_NUMBER = 0;
export const PRE_SUMMIT_DAY: AgendaDay = {
  id: "day-0",
  day: "Pre-Summit",
  date: "Sunday, December 13",
  venue: "San Francisco Airport Marriott Waterfront, San Ramon Conference Room, second floor",
  theme: "Pre-Summit Welcome Reception",
  sessions: [{
    time: "5:30–7:00 PM",
    title: "Badge Pickup & Welcome Reception",
    subtitle: "Join us for a drink, collect your Summit badge and conference materials, and connect with fellow participants before the Summit begins.",
    details: [],
  }],
};

/** Everyone with a pass for a main summit day (Mon–Wed) is welcome; Community Day-only guests are not shown it. */
export const seesPreSummitDay = (accessDays: number[]) => accessDays.some((day) => day >= 1 && day <= 3);

/** The days a participant can open in their agenda, in order, including the pre-summit evening when it applies. */
export const agendaDayNumbers = (accessDays: number[]) =>
  [...(seesPreSummitDay(accessDays) ? [PRE_SUMMIT_DAY_NUMBER] : []), ...[...accessDays].sort((a, b) => a - b)];

export type HubLogisticsRow = { kind: "bus" | "break" | "lunch"; title: string; detail: string };

/** Buses, breaks and lunch are logistics, shown in the Hub agenda as slim rows instead of session cards; null for everything else. */
export function logisticsRow(session: AgendaSession): HubLogisticsRow | null {
  if (session.transport) {
    const parts = session.title.match(/^(Return bus|Bus) departs (.+) for (.+)$/);
    return parts ? { kind: "bus", title: `${parts[1]} to ${parts[3]}`, detail: `from ${parts[2]}` } : { kind: "bus", title: session.title, detail: "" };
  }
  const kind = /\blunch\b/i.test(session.title) ? "lunch" : /\bbreak\b/i.test(session.title) ? "break" : null;
  if (!kind) return null;
  const end = session.time.split("–")[1]?.trim();
  return { kind, title: session.title, detail: end ? `until ${end}` : "" };
}

export function isRestrictedForCommunityGuest(session: AgendaSession) {
  return session.title.includes("TTO") || session.title === "Investor Meeting Requests & Closing Remarks";
}

export function canAccessSession(session: AgendaSession, roles: string[]) {
  return !(roles.includes("community guest") && !roles.some((role) => ["organizer", "partner"].includes(role)) && isRestrictedForCommunityGuest(session));
}

export type HubAgendaRole = "speaking" | "facilitating";

export type HubAgendaItem = {
  key: string;
  day: AgendaDay;
  dayNumber: number;
  session: AgendaSession;
  blockKey: string | null;
  assignment?: HubAssignment;
  group?: HubWorkshopGroup;
  // The workshop this person leads in a workshop block.
  track?: AgendaTrack;
  assignmentPending?: boolean;
  role: HubAgendaRole | null;
};

// One agenda per person: every plenary on their days, and in each workshop block only
// the workshop they lead, their assigned group, or a "Group pending" slot. Never other groups.
export function buildMyAgenda(
  profile: HubProfile,
  assignments: HubAssignment[],
  groups: HubWorkshopGroup[],
  blocks: HubWorkshopBlock[],
): HubAgendaItem[] {
  const name = fullName(profile.person);
  const items: HubAgendaItem[] = [];
  if (seesPreSummitDay(profile.membership.access_days)) {
    for (const session of PRE_SUMMIT_DAY.sessions) {
      items.push({ key: `${PRE_SUMMIT_DAY.id}-${session.time}-${session.title}`, day: PRE_SUMMIT_DAY, dayNumber: PRE_SUMMIT_DAY_NUMBER, session, blockKey: null, role: null });
    }
  }
  for (const day of agendaDays) {
    const number = dayNumber(day.id);
    if (!profile.membership.access_days.includes(number)) continue;
    for (const session of day.sessions) {
      if (isHiddenSession(day.id, session) || !canAccessSession(session, profile.membership.roles)) continue;
      const blockKey = sessionBlockKey(number, session);
      const base = { day, dayNumber: number, session, blockKey };
      const key = `${day.id}-${session.time}-${session.title}`;
      const ledTracks = (session.tracks ?? []).filter((track) => track.details?.includes(name));
      if (!blockKey && !session.tracks?.length) {
        const speaking = session.details.includes(name) || (session.subSessions ?? []).some(subSession => subSession.details.includes(name));
        items.push({ ...base, key, role: speaking ? "speaking" : null });
        continue;
      }
      if (ledTracks.length > 0 || session.details.includes(name)) {
        if (ledTracks.length === 0) items.push({ ...base, key, role: "facilitating" });
        for (const track of ledTracks) items.push({ ...base, key: `${key}-${track.title}`, track, role: "facilitating" });
        continue;
      }
      const block = blocks.find((candidate) => candidate.block_key === blockKey);
      const assigned = block ? assignments.filter((assignment) => assignment.block_id === block.id) : [];
      if (assigned.length === 0) {
        items.push({ ...base, key, assignmentPending: true, role: null });
        continue;
      }
      for (const assignment of assigned) {
        items.push({ ...base, key: assignment.id, assignment, group: groups.find((group) => group.id === assignment.group_id), role: null });
      }
    }
  }
  return items;
}

export function nextAgendaItem(items: HubAgendaItem[], now = Date.now()) {
  const future = items
    .filter((item) => {
      const end = sessionEndTimestamp(item.dayNumber, item.session.time);
      return end !== null && end > now;
    })
    .sort((a, b) => (sessionStartTimestamp(a.dayNumber, a.session.time) ?? 0) - (sessionStartTimestamp(b.dayNumber, b.session.time) ?? 0));
  return future[0] ?? null;
}

export function currentOrNextDay(accessDays: number[], now = Date.now()) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: HUB_TIMEZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const matching = accessDays.find((day) => DAY_DATES[day] === today);
  if (matching) return matching;
  return accessDays.find((day) => DAY_DATES[day] > today) ?? accessDays.at(-1) ?? 1;
}

export function safeHubUrl(value: string) {
  if (!value.trim()) return null;
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Why a person typed in by an organizer cannot be added yet, or null when they can. */
export function newParticipantProblem(input: { firstName: string; lastName: string; email: string; roles: string[]; days: number[] }, existingEmails: string[]) {
  const email = input.email.trim().toLowerCase();
  if (!input.firstName.trim() || !input.lastName.trim()) return "First and last name are required.";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return "Enter a valid email address.";
  if (existingEmails.some((existing) => existing.trim().toLowerCase() === email)) return "Someone with this email is already in the Hub.";
  if (!input.roles.length) return "Choose at least one type.";
  if (!input.days.length) return "Choose at least one access day.";
  return null;
}

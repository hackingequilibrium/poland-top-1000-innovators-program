import type { Database } from "@/integrations/supabase/types";
import { agendaDays, isHiddenSession, type AgendaDay, type AgendaSession } from "@/data/agenda2026";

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

export const HUB_ROLES = ["attendee", "speaker", "organizer", "investor", "mentor", "community guest", "partner"] as const;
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
export const DAY_DATES: Record<number, string> = { 1: "2026-12-14", 2: "2026-12-15", 3: "2026-12-16", 4: "2026-12-17" };

export const WORKSHOP_BLOCKS_BY_SESSION: Record<string, string> = {
  "1|Parallel Workshops – 1A": "D1-WORKSHOP-1A",
  "1|Parallel Workshops – 1B": "D1-WORKSHOP-1B",
  "2|Parallel Workshops – 2A": "D2-WORKSHOP-2A",
  "2|Parallel Workshops – 2B": "D2-WORKSHOP-2B",
  "2|Workshop: AI for Research Admin": "D2-AI-WORKSHOP",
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

export function sessionStartTimestamp(day: number, time: string) {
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
  const match = time.match(/[–-]\s*(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (!match || !DAY_DATES[day]) return null;
  const minutes = clockMinutes(Number(match[1]), Number(match[2]), match[3]);
  const hours = Math.floor(minutes / 60).toString().padStart(2, "0");
  const mins = (minutes % 60).toString().padStart(2, "0");
  return new Date(`${DAY_DATES[day]}T${hours}:${mins}:00-08:00`).getTime();
}

export function isRestrictedForCommunityGuest(session: AgendaSession) {
  return session.title.includes("TTO") || session.title === "Investor Meeting Requests & Closing Remarks";
}

export function canAccessSession(session: AgendaSession, roles: string[]) {
  return !(roles.includes("community guest") && !roles.some((role) => ["organizer", "partner"].includes(role)) && isRestrictedForCommunityGuest(session));
}

export type HubAgendaItem = {
  key: string;
  day: AgendaDay;
  dayNumber: number;
  session: AgendaSession;
  blockKey: string | null;
  assignment?: HubAssignment;
  group?: HubWorkshopGroup;
  assignmentPending?: boolean;
  speaking: boolean;
  overlap: boolean;
};

export function buildMyAgenda(
  profile: HubProfile,
  assignments: HubAssignment[],
  groups: HubWorkshopGroup[],
  blocks: HubWorkshopBlock[],
): HubAgendaItem[] {
  const name = fullName(profile.person);
  const items: HubAgendaItem[] = [];
  for (const day of agendaDays) {
    const number = dayNumber(day.id);
    if (!profile.membership.access_days.includes(number)) continue;
    for (const session of day.sessions) {
      if (isHiddenSession(day.id, session) || !canAccessSession(session, profile.membership.roles)) continue;
      const blockKey = sessionBlockKey(number, session);
      const speaking = session.details.includes(name) || Boolean(session.tracks?.some((track) => track.details?.includes(name)));
      if (blockKey) {
        const block = blocks.find((candidate) => candidate.block_key === blockKey);
        const assigned = block ? assignments.filter((assignment) => assignment.block_id === block.id) : [];
        if (assigned.length === 0) {
          items.push({ key: `${day.id}-${session.time}-${session.title}`, day, dayNumber: number, session, blockKey, assignmentPending: true, speaking, overlap: false });
        } else {
          for (const assignment of assigned) {
            items.push({
              key: assignment.id,
              day,
              dayNumber: number,
              session,
              blockKey,
              assignment,
              group: groups.find((group) => group.id === assignment.group_id),
              speaking,
              overlap: false,
            });
          }
        }
      } else {
        items.push({ key: `${day.id}-${session.time}-${session.title}`, day, dayNumber: number, session, blockKey, speaking, overlap: false });
      }
    }
  }
  return items.map((item, index) => ({
    ...item,
    overlap: items.some((other, otherIndex) => {
      if (otherIndex === index || other.dayNumber !== item.dayNumber) return false;
      const start = sessionStartTimestamp(item.dayNumber, item.session.time);
      const end = sessionEndTimestamp(item.dayNumber, item.session.time);
      const otherStart = sessionStartTimestamp(other.dayNumber, other.session.time);
      const otherEnd = sessionEndTimestamp(other.dayNumber, other.session.time);
      return start !== null && end !== null && otherStart !== null && otherEnd !== null && start < otherEnd && otherStart < end;
    }),
  }));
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

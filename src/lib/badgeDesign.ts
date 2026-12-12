import { BADGE_TYPES } from "@/lib/hubBadges";
import type { SummitBadge } from "@/lib/summitBadges";
import { nameSlug } from "@/lib/hubContacts";

/** Printed badges carry the live addresses, never the preview's, so a QR code works once it is on paper. */
export const HUB_URL = "https://top1000.polsv.org/hub";
export const SITE_URL = "https://top1000.polsv.org";

/** Finished badge and print-page size; CSS uses 96 px per inch. */
export const BADGE_WIDTH_INCHES = 4.3;
export const BADGE_HEIGHT_INCHES = 6;
export const BADGE_WIDTH = BADGE_WIDTH_INCHES * 96;
export const BADGE_HEIGHT = BADGE_HEIGHT_INCHES * 96;
export const BADGE_PAGE_SIZE = `${BADGE_WIDTH_INCHES}in ${BADGE_HEIGHT_INCHES}in`;

export type BadgeBand = { label: string; color: string };
// The six bands of the approved badge design, plus the nearest colour for the categories it does not show.
const BANDS: Record<string, BadgeBand> = {
  attendee: { label: "Attendee", color: "#1E4FA3" },
  participant: { label: "Attendee", color: "#1E4FA3" },
  "community guest": { label: "Community guest", color: "#EA580C" },
  community: { label: "Community", color: "#EA580C" },
  speaker: { label: "Speaker", color: "#15803D" },
  partner: { label: "Partner", color: "#7A5A14" },
  volunteer: { label: "Volunteer", color: "#DB2777" },
  organizer: { label: "Organizer", color: "#DA2F35" },
  team: { label: "Team", color: "#DA2F35" },
  mentor: { label: "Mentor", color: "#0F6E61" },
  investor: { label: "Investor", color: "#0F6E61" },
};

/** The coloured band at the foot of a badge; a category typed by hand keeps its own wording on a neutral band. */
export function badgeBand(category: string, unlabelled = false): BadgeBand {
  if (unlabelled) return { label: "", color: "#0B1B3F" };
  const name = category.trim();
  return BANDS[name.toLowerCase()] ?? { label: name || "Attendee", color: name ? "#475569" : "#1E4FA3" };
}

/** "G2" prints as "2"; no group prints nothing. */
export function badgeGroupNumber(group: string | null | undefined) {
  return /^G([1-9])$/i.exec(group?.trim() ?? "")?.[1] ?? "";
}

type HubPerson = { id: string; first_name: string; last_name: string; email: string | null };

/**
 * The Hub profile a badge's QR code opens, or null when the person has no Hub record. The address always
 * carries the short id suffix, so it keeps working when a namesake joins later.
 */
export function badgeHubLink(badge: { source_keys: string[]; email: string }, people: HubPerson[]) {
  const ids = badge.source_keys.filter((key) => key.startsWith("hub:")).map((key) => key.slice(4));
  const email = badge.email.trim().toLowerCase();
  const person = people.find((candidate) => ids.includes(candidate.id))
    ?? (email ? people.find((candidate) => candidate.email?.trim().toLowerCase() === email) : undefined);
  return person ? `${HUB_URL}/people/${nameSlug(person)}-${person.id.slice(0, 4)}` : null;
}

/** Unsaved print templates: include standard and custom list categories, never personal data. */
export function blankBadgeTemplates(categories: string[] = []): SummitBadge[] {
  const types = [...BADGE_TYPES, "Community", ...categories].filter((type, index, all) =>
    type.trim() && all.findIndex((other) => other.trim().toLowerCase() === type.trim().toLowerCase()) === index);
  return [...types, ""].map((type, index) => ({
    id: `blank-template-${index}`, badge_type: type.trim(), first_name: "", last_name: "", organization: "", title: "",
    workshop_group: null, email: "", sources: [], source_keys: [], excluded: false, edited_at: null,
  }));
}

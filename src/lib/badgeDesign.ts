import { nameSlug } from "@/lib/hubContacts";

/** Printed badges carry the live addresses, never the preview's, so a QR code works once it is on paper. */
export const HUB_URL = "https://top1000.polsv.org/hub";
export const SITE_URL = "https://top1000.polsv.org";

export type BadgeBand = { label: string; color: string };
// The six bands of the approved badge design, plus the nearest colour for the categories it does not show.
const BANDS: Record<string, BadgeBand> = {
  attendee: { label: "Participant", color: "#1E4FA3" },
  participant: { label: "Participant", color: "#1E4FA3" },
  "community guest": { label: "Community guest", color: "#1E4FA3" },
  community: { label: "Community", color: "#1E4FA3" },
  speaker: { label: "Speaker", color: "#DA2F35" },
  partner: { label: "Partner", color: "#7A5A14" },
  volunteer: { label: "Volunteer", color: "#B4530F" },
  organizer: { label: "Organizer", color: "#5B3A8A" },
  team: { label: "Team", color: "#5B3A8A" },
  mentor: { label: "Mentor", color: "#0F6E61" },
  investor: { label: "Investor", color: "#0F6E61" },
};

/** The coloured band at the foot of a badge; a category typed by hand keeps its own wording on a neutral band. */
export function badgeBand(category: string): BadgeBand {
  const name = category.trim();
  return BANDS[name.toLowerCase()] ?? { label: name || "Participant", color: name ? "#475569" : "#1E4FA3" };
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

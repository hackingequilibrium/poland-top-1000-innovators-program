import { fullName, type HubMembership, type HubPerson } from "@/lib/hub";

/** The four workshop groups a participant can belong to; the database check constraint lists the same ids. */
export const WORKSHOP_GROUPS = [
  { id: "G1", label: "G1: TRL 1–4" },
  { id: "G2", label: "G2: TRL 5–6" },
  { id: "G3", label: "G3: TRL 7–9" },
  { id: "G4", label: "G4: TTO and university leadership" },
] as const;

export const workshopGroupLabel = (id: string | null | undefined) =>
  WORKSHOP_GROUPS.find((group) => group.id === id)?.label ?? "";

// The one type printed on a badge when someone has several.
const BADGE_TYPE_ORDER = ["organizer", "team", "speaker", "volunteer", "investor", "mentor", "partner", "community guest", "attendee"];
export function badgeType(roles: string[]) {
  const role = BADGE_TYPE_ORDER.find((candidate) => roles.includes(candidate)) ?? roles[0] ?? "attendee";
  return `${role[0].toUpperCase()}${role.slice(1)}`;
}

export type BadgeRow = { id: string; firstName: string; lastName: string; name: string; email: string; title: string; organization: string; type: string; group: string | null };

const plain = (value: string) => value.replace(/ł/g, "l").replace(/Ł/g, "L").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** One badge per participant who can still attend (deactivated accounts get none), A–Z by surname. */
export function badgeRows(participants: { person: Pick<HubPerson, "first_name" | "last_name" | "email" | "title" | "affiliation">; membership: Pick<HubMembership, "id" | "roles" | "account_status" | "workshop_group"> }[]): BadgeRow[] {
  return participants
    .filter(({ membership }) => membership.account_status !== "deactivated")
    .map(({ person, membership }) => ({
      id: membership.id, firstName: person.first_name.trim(), lastName: person.last_name.trim(), name: fullName(person), email: person.email ?? "",
      title: person.title.trim(), organization: person.affiliation.trim(), type: badgeType(membership.roles), group: membership.workshop_group,
    }))
    .sort((a, b) => plain(a.lastName).localeCompare(plain(b.lastName)) || plain(a.firstName).localeCompare(plain(b.firstName)));
}

/** group: "all", a group id, or "none" for people without a group; type: "all" or a badge type. */
export function filterBadges(rows: BadgeRow[], search: string, group: string, type: string) {
  const words = plain(search).split(/\s+/).filter(Boolean);
  return rows.filter((row) => {
    const text = plain(`${row.name} ${row.organization}`);
    return words.every((word) => text.includes(word))
      && (group === "all" || (group === "none" ? !row.group : row.group === group))
      && (type === "all" || row.type === type);
  });
}

/** Workshop group by lowercased email, to show a participant's group next to their ticket. */
export function workshopGroupsByEmail(rows: { email: string | null; group: string | null }[]) {
  const map = new Map<string, string>();
  for (const row of rows) if (row.email && row.group) map.set(row.email.trim().toLowerCase(), row.group);
  return map;
}

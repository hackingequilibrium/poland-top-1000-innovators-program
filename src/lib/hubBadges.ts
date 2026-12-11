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
/** Lower = more specific; unknown or custom categories rank last. */
export function badgeTypeRank(type: string) {
  const index = BADGE_TYPE_ORDER.indexOf(type.toLowerCase());
  return index === -1 ? BADGE_TYPE_ORDER.length : index;
}
export const BADGE_TYPES = BADGE_TYPE_ORDER.map((role) => `${role[0].toUpperCase()}${role.slice(1)}`);

/** Workshop group by lowercased email, to show a participant's group next to their ticket. */
export function workshopGroupsByEmail(rows: { email: string | null; group: string | null }[]) {
  const map = new Map<string, string>();
  for (const row of rows) if (row.email && row.group) map.set(row.email.trim().toLowerCase(), row.group);
  return map;
}

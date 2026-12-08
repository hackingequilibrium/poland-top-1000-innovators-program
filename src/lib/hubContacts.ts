import type { HubDirectoryPerson } from "@/lib/hub";

type Named = Pick<HubDirectoryPerson, "id" | "first_name" | "last_name">;

export function nameSlug(person: Pick<Named, "first_name" | "last_name">) {
  return `${person.first_name} ${person.last_name}`
    .replace(/ł/g, "l").replace(/Ł/g, "L")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "participant";
}

/** Readable profile address; namesakes get a short id suffix so each profile keeps its own link. */
export function personSlug(person: Named, people: Named[]) {
  const base = nameSlug(person);
  const shared = people.some((other) => other.id !== person.id && nameSlug(other) === base);
  return shared ? `${base}-${person.id.slice(0, 4)}` : base;
}

export function findPersonBySlug<T extends Named>(people: T[], slug: string): T | null {
  const wanted = slug.toLowerCase();
  return people.find((person) => `${nameSlug(person)}-${person.id.slice(0, 4)}` === wanted)
    ?? people.find((person) => nameSlug(person) === wanted)
    ?? null;
}

/** Title and organization exactly as entered, e.g. "Patent Attorney, Bennett & Lowe LLP". */
export const titleLine = (person: Pick<HubDirectoryPerson, "title" | "affiliation">) =>
  [person.title, person.affiliation].map((value) => value.trim()).filter(Boolean).join(", ");

export const roleLabel = (role: string) => `${role[0]?.toUpperCase() ?? ""}${role.slice(1)}`;

const escapeVCard = (value: string) => value.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");

/** vCard 3.0. Email and phone appear only when the directory returned them, i.e. the person chose to share. */
export function buildVCard(person: Pick<HubDirectoryPerson, "first_name" | "last_name" | "title" | "affiliation" | "email" | "phone" | "linkedin_url" | "website" | "city_country">) {
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${escapeVCard(person.last_name)};${escapeVCard(person.first_name)};;;`,
    `FN:${escapeVCard(`${person.first_name} ${person.last_name}`.trim())}`,
  ];
  if (person.affiliation.trim()) lines.push(`ORG:${escapeVCard(person.affiliation.trim())}`);
  if (person.title.trim()) lines.push(`TITLE:${escapeVCard(person.title.trim())}`);
  if (person.email) lines.push(`EMAIL;TYPE=INTERNET:${escapeVCard(person.email)}`);
  if (person.phone) lines.push(`TEL;TYPE=CELL:${escapeVCard(person.phone)}`);
  for (const url of [person.linkedin_url, person.website]) {
    if (/^https?:\/\//i.test(url.trim())) lines.push(`URL:${escapeVCard(url.trim())}`);
  }
  if (person.city_country.trim()) lines.push(`ADR;TYPE=WORK:;;;${escapeVCard(person.city_country.trim())};;;`);
  lines.push("NOTE:Met at TOP 1000 Innovators Summit II", "END:VCARD");
  return lines.join("\r\n");
}

const goalPhrase = (goal: string) => {
  const text = goal.trim();
  const lowered = /^[A-Z]{2,}\b/.test(text) ? text : `${text[0]?.toLowerCase() ?? ""}${text.slice(1)}`;
  return /^(find|offer|discover)\b/i.test(text) ? `to ${lowered}` : `for ${lowered}`;
};

/** Rules-based match: goals both people selected. Returns null when nothing matches, so no line is shown. */
export function sharedGoalsLine(mine: string[], theirs: string[]) {
  const shared = mine.filter((goal) => theirs.includes(goal));
  if (shared.length === 0) return null;
  const phrases = shared.map(goalPhrase);
  const list = phrases.length === 1 ? phrases[0] : `${phrases.slice(0, -1).join(", ")} and ${phrases.at(-1)}`;
  return `You’re both here ${list}`;
}

// Goals that answer each other: someone looking for X pairs with someone offering X.
const COMPLEMENTARY_GOALS: Record<string, string> = {
  "Find mentors": "Offer mentorship",
  "Offer mentorship": "Find mentors",
  "Find investors": "Discover investment opportunities",
  "Discover investment opportunities": "Find investors",
};

export type PersonSuggestion<T> = { person: T; reason: string };

/** Suggested people for Home: goals that answer each other first, then goals both people selected. Nobody without a match is suggested. */
export function suggestPeople<T extends Pick<HubDirectoryPerson, "id" | "first_name" | "last_name" | "objectives" | "photo_url">>(
  myId: string, myGoals: string[], people: T[], limit = 3,
): PersonSuggestion<T>[] {
  return people
    .filter((person) => person.id !== myId)
    .map((person) => {
      const pairs = myGoals.filter((goal) => COMPLEMENTARY_GOALS[goal] && person.objectives.includes(COMPLEMENTARY_GOALS[goal]));
      const shared = myGoals.filter((goal) => person.objectives.includes(goal));
      const reason = pairs.length > 0 ? `${pairs[0]} ↔ ${COMPLEMENTARY_GOALS[pairs[0]]}` : sharedGoalsLine(myGoals, person.objectives);
      return { person, reason, score: pairs.length * 10 + shared.length };
    })
    .filter((entry): entry is { person: T; reason: string; score: number } => entry.reason !== null)
    .sort((a, b) => b.score - a.score
      || Number(Boolean(b.person.photo_url)) - Number(Boolean(a.person.photo_url))
      || `${a.person.last_name} ${a.person.first_name}`.localeCompare(`${b.person.last_name} ${b.person.first_name}`))
    .slice(0, limit)
    .map(({ person, reason }) => ({ person, reason }));
}

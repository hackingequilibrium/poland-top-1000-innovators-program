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
export function sharedGoalsLine(mine: string[], theirs: string[], compact = false) {
  const shared = mine.filter((goal) => theirs.includes(goal));
  if (shared.length === 0) return null;
  if (compact) {
    const goal = shared[0];
    if (!goal) return null;
    return /^(find|offer|discover)\b/i.test(goal) ? `You both want ${goalPhrase(goal)}` : `You both share an interest ${goalPhrase(goal)}`;
  }
  const phrases = shared.map(goalPhrase);
  const list = phrases.length === 1 ? phrases[0] : `${phrases.slice(0, -1).join(", ")} and ${phrases.at(-1)}`;
  return `You’re both here ${list}`;
}

// Goals that answer each other: someone looking for X pairs with someone offering X (by goal or by Hub role).
const ANSWERS: { goal: string; theirGoal: string; theirRole?: string; byRole?: string; byGoal: string; because: string }[] = [
  { goal: "Find mentors", theirGoal: "Offer mentorship", theirRole: "mentor", byRole: "Mentor", byGoal: "Offers mentorship", because: "you’re looking for mentors" },
  { goal: "Find investors", theirGoal: "Discover investment opportunities", theirRole: "investor", byRole: "Investor", byGoal: "Looking to invest", because: "you’re looking for investors" },
  { goal: "Offer mentorship", theirGoal: "Find mentors", byGoal: "Looking for a mentor", because: "you offer mentorship" },
  { goal: "Discover investment opportunities", theirGoal: "Find investors", byGoal: "Looking for investors", because: "you’re exploring investments" },
];

/** "Investor · speaking at the summit" for someone suggested without a goal match. */
function roleLine(roles: string[]) {
  const main = roles.filter((role) => role !== "speaker" && role !== "attendee").map(roleLabel);
  const lead = main[0] ?? (roles.includes("speaker") ? "Speaker" : roleLabel(roles[0] ?? "attendee"));
  return roles.includes("speaker") && main.length > 0 ? `${lead} · speaking at the summit` : lead;
}

export type PersonSuggestion<T> = { person: T; reason: string; matched: boolean };

/**
 * Suggested people for Home: goals that answer each other first, then goals both people selected.
 * Only those get a match line; remaining places go to other listed people (speakers first), described by their role.
 */
export function suggestPeople<T extends Pick<HubDirectoryPerson, "id" | "first_name" | "last_name" | "objectives" | "photo_url" | "roles">>(
  myId: string, myGoals: string[], people: T[], limit = 3,
): PersonSuggestion<T>[] {
  return people
    .filter((person) => person.id !== myId)
    .map((person) => {
      const answers = ANSWERS.map((answer) => ({
        answer,
        role: answer.theirRole !== undefined && person.roles.includes(answer.theirRole),
        goal: person.objectives.includes(answer.theirGoal),
      })).filter((entry) => myGoals.includes(entry.answer.goal) && (entry.role || entry.goal))
        .sort((x, y) => Number(y.role) - Number(x.role));
      const shared = myGoals.filter((goal) => person.objectives.includes(goal));
      const top = answers[0];
      const match = top ? `${top.role ? top.answer.byRole : top.answer.byGoal} · ${top.answer.because}` : sharedGoalsLine(myGoals, person.objectives);
      // Someone listed in the matching role outranks someone who only selected the matching goal.
      const score = answers.reduce((total, entry) => total + (entry.role ? 20 : 10), 0) + shared.length;
      return { person, reason: match ?? roleLine(person.roles), matched: match !== null, score };
    })
    .sort((a, b) => b.score - a.score
      || Number(b.person.roles.includes("speaker")) - Number(a.person.roles.includes("speaker"))
      || Number(Boolean(b.person.photo_url)) - Number(Boolean(a.person.photo_url))
      || `${a.person.last_name} ${a.person.first_name}`.localeCompare(`${b.person.last_name} ${b.person.first_name}`))
    .slice(0, limit)
    .map(({ person, reason, matched }) => ({ person, reason, matched }));
}

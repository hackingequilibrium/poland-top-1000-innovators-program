import { splitFullName } from "@/lib/hub";
import { badgeType, badgeTypeRank } from "@/lib/hubBadges";
import type { TicketRegistration } from "@/lib/ticketInvoices";

/** Where a badge came from. A person found in several places gets one badge that lists all of them. */
export const BADGE_SOURCES = [
  { id: "hub", label: "Hub" },
  { id: "ticket", label: "Ticket" },
  { id: "speaker", label: "Speaker list" },
  { id: "sheet", label: "Workshop sheet" },
  { id: "manual", label: "Added by hand" },
] as const;
export type BadgeSource = (typeof BADGE_SOURCES)[number]["id"];
export const badgeSourceLabel = (id: string) => BADGE_SOURCES.find((source) => source.id === id)?.label ?? id;

/** A saved badge. Its wording is edited here only and never written back to the ticket or the Hub profile. */
export type SummitBadge = {
  id: string; first_name: string; last_name: string; organization: string; title: string; badge_type: string;
  workshop_group: string | null; email: string; sources: string[]; source_keys: string[]; excluded: boolean; edited_at: string | null;
  created_at?: string;
};
export type NewSummitBadge = Omit<SummitBadge, "id" | "excluded" | "edited_at" | "created_at">;
export type BadgeCandidate = { source: BadgeSource; keys: string[]; firstName: string; lastName: string; organization: string; title: string; email: string; type: string; group: string | null };

const plain = (value: string) => value.replace(/ł/g, "l").replace(/Ł/g, "L").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

const HONORIFICS = new Set(["prof", "dr", "hab", "inz", "mgr", "phd", "eng"]);
// Known misspellings and short forms of one person's name, so they do not get a second badge.
const NAME_ALIASES: Record<string, string> = { "artur chmielewski": "art chmielewski", "bodgan klich": "bogdan klich" };
/** The same person under different spellings: accents, case, word order, middle initials and titles such as "Prof." are ignored. */
export function nameKey(name: string) {
  const words = plain(name).replace(/[^a-z0-9]+/g, " ").split(" ").filter((word) => word.length > 1 && !HONORIFICS.has(word)).join(" ");
  return `name:${(NAME_ALIASES[words] ?? words).split(" ").sort().join(" ")}`;
}
const emailKey = (email: string | null | undefined) => (email?.trim() ? [`email:${email.trim().toLowerCase()}`] : []);
const isPlaceholderName = (name: string) => !/\s/.test(name.trim()) || /^(x+|tbd|tba|n\/?a|test)(\s+(x+|tbd|tba|n\/?a|test))*$/i.test(name.trim());

/** People on the organizers' workshop sheet (2026-12-11) who have neither a ticket nor a Hub record. */
export const WORKSHOP_SHEET_EXTRAS: { name: string; group: string }[] = [
  { name: "Pola Filipowicz", group: "G1" }, { name: "Krzysztof Sobczak", group: "G1" }, { name: "Wiktor Stanisławek", group: "G1" },
  { name: "Maria Ewa Kamińska", group: "G2" }, { name: "Marek Ratajczak", group: "G2" }, { name: "Daria Szymanowska", group: "G2" },
  { name: "Radosław Mirski", group: "G3" }, { name: "Piotr Samczyński", group: "G3" },
  { name: "Rafał Danko", group: "G4" }, { name: "Rafał Kunaszyk", group: "G4" },
];

type HubSource = {
  person: { id: string; first_name: string; last_name: string; email: string | null; title: string; affiliation: string; speaker_id: string | null };
  membership: { roles: string[]; account_status: string; workshop_group: string | null };
};

export function hubCandidates(participants: HubSource[]): BadgeCandidate[] {
  return participants.filter(({ membership }) => membership.account_status !== "deactivated").map(({ person, membership }) => ({
    source: "hub", firstName: person.first_name.trim(), lastName: person.last_name.trim(), organization: person.affiliation.trim(), title: person.title.trim(),
    email: person.email?.trim().toLowerCase() ?? "", type: badgeType(membership.roles), group: membership.workshop_group,
    keys: [`hub:${person.id}`, ...emailKey(person.email), nameKey(`${person.first_name} ${person.last_name}`), ...(person.speaker_id ? [`speaker:${person.speaker_id}`] : [])],
  }));
}

/** One candidate per named ticket holder; placeholder holders ("Xx", "TBD") are skipped. */
export function ticketCandidates(registrations: Pick<TicketRegistration, "holders">[]): BadgeCandidate[] {
  return registrations.flatMap((registration) => (Array.isArray(registration.holders) ? registration.holders : []))
    .filter((holder) => holder?.full_name && !isPlaceholderName(holder.full_name))
    .map((holder) => {
      const { first_name, last_name } = splitFullName(holder.full_name);
      return {
        source: "ticket" as const, firstName: first_name, lastName: last_name, organization: (holder.organization ?? "").trim(), title: (holder.position ?? "").trim(),
        email: holder.email?.trim().toLowerCase() ?? "", type: "Attendee", group: null, keys: [...emailKey(holder.email), nameKey(holder.full_name)],
      };
    });
}

/** Speakers from the public list (with their role line) plus anyone named only in the agenda. */
export function speakerCandidates(cards: { id: string; name: string; role: string }[], agendaNames: string[] = []): BadgeCandidate[] {
  const listed = new Set(cards.map((card) => nameKey(card.name)));
  const all = [...cards, ...agendaNames.filter((name) => !listed.has(nameKey(name))).map((name) => ({ id: "", name, role: "" }))];
  return all.map((speaker) => {
    const { first_name, last_name } = splitFullName(speaker.name);
    return { source: "speaker" as const, firstName: first_name, lastName: last_name, organization: speaker.role.trim(), title: "", email: "", type: "Speaker", group: null, keys: [...(speaker.id ? [`speaker:${speaker.id}`] : []), nameKey(speaker.name)] };
  });
}

export function sheetCandidates(extras = WORKSHOP_SHEET_EXTRAS): BadgeCandidate[] {
  return extras.map((extra) => {
    const { first_name, last_name } = splitFullName(extra.name);
    return { source: "sheet" as const, firstName: first_name, lastName: last_name, organization: "", title: "", email: "", type: "Attendee", group: extra.group, keys: [nameKey(extra.name)] };
  });
}

// An email used by people whose names have nothing in common (an assistant registering a minister) is not
// personal, so it must not merge them into one badge; they are then matched by name only.
function withoutSharedEmails(candidates: BadgeCandidate[]): BadgeCandidate[] {
  const words = (candidate: BadgeCandidate) => candidate.keys.filter((key) => key.startsWith("name:")).flatMap((key) => key.slice(5).split(" "));
  const byEmail = new Map<string, BadgeCandidate[]>();
  for (const candidate of candidates) for (const key of candidate.keys) if (key.startsWith("email:")) byEmail.set(key, [...(byEmail.get(key) ?? []), candidate]);
  const shared = new Set([...byEmail].filter(([, people]) => people.some((a) => people.some((b) => !words(a).some((word) => words(b).includes(word))))).map(([key]) => key));
  return shared.size ? candidates.map((candidate) => ({ ...candidate, keys: candidate.keys.filter((key) => !shared.has(key)) })) : candidates;
}

const SOURCE_ORDER: BadgeSource[] = ["hub", "ticket", "speaker", "sheet", "manual"];

/**
 * Merges people found in several places into one badge each (same email, Hub record, speaker or name), and
 * returns only people who are not on the saved list yet, so saved and edited badges are never overwritten.
 */
export function newBadges(candidates: BadgeCandidate[], saved: Pick<SummitBadge, "source_keys">[]): NewSummitBadge[] {
  candidates = withoutSharedEmails(candidates);
  const parent = candidates.map((_, index) => index);
  const find = (index: number): number => (parent[index] === index ? index : (parent[index] = find(parent[index])));
  const firstWithKey = new Map<string, number>();
  candidates.forEach((candidate, index) => candidate.keys.forEach((key) => {
    const other = firstWithKey.get(key);
    if (other === undefined) firstWithKey.set(key, index); else parent[find(index)] = find(other);
  }));
  const groups = new Map<number, BadgeCandidate[]>();
  candidates.forEach((candidate, index) => groups.set(find(index), [...(groups.get(find(index)) ?? []), candidate]));
  const known = new Set(saved.flatMap((badge) => badge.source_keys));
  return [...groups.values()]
    .filter((group) => !group.some((candidate) => candidate.keys.some((key) => known.has(key))))
    .map((group) => {
      const ordered = [...group].sort((a, b) => SOURCE_ORDER.indexOf(a.source) - SOURCE_ORDER.indexOf(b.source));
      const pick = (field: "organization" | "title" | "email") => ordered.find((candidate) => candidate[field])?.[field] ?? "";
      // The Hub and the speaker list carry checked spellings; a ticket form can carry a typo.
      const named = ["hub", "speaker", "ticket", "sheet"].flatMap((source) => ordered.filter((candidate) => candidate.source === source)).find((candidate) => candidate.firstName || candidate.lastName) ?? ordered[0];
      return {
        first_name: named.firstName, last_name: named.lastName, organization: pick("organization"), title: pick("title"), email: pick("email"),
        badge_type: [...ordered].sort((a, b) => badgeTypeRank(a.type) - badgeTypeRank(b.type))[0].type,
        workshop_group: ordered.find((candidate) => candidate.group)?.group ?? null,
        sources: [...new Set(ordered.map((candidate) => candidate.source))], source_keys: [...new Set(ordered.flatMap((candidate) => candidate.keys))],
      };
    })
    .sort(byName);
}

const byName = (a: Pick<SummitBadge, "first_name" | "last_name">, b: Pick<SummitBadge, "first_name" | "last_name">) =>
  plain(a.last_name).localeCompare(plain(b.last_name)) || plain(a.first_name).localeCompare(plain(b.first_name));
export const sortBadges = <T extends Pick<SummitBadge, "first_name" | "last_name">>(rows: T[]) => [...rows].sort(byName);

/** group: "all", a group id, or "none"; type: "all" or a badge type; source: "all" or a source id. */
export function badgeAddedDate(timestamp: string) {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export function filterBadges(rows: SummitBadge[], search: string, group: string, type: string, source = "all", addedSince = "") {
  const words = plain(search).split(/\s+/).filter(Boolean);
  return rows.filter((row) => {
    const text = plain(`${row.first_name} ${row.last_name} ${row.organization} ${row.email}`);
    return words.every((word) => text.includes(word))
      && (group === "all" || (group === "none" ? !row.workshop_group : row.workshop_group === group))
      && (type === "all" || row.badge_type === type)
      && (source === "all" || row.sources.includes(source))
      && (!addedSince || (!!row.created_at && badgeAddedDate(row.created_at) >= addedSince));
  });
}

/** What stops a badge from being saved, or "" when it is fine. */
export function badgeProblem(badge: Pick<SummitBadge, "first_name" | "last_name" | "badge_type">) {
  if (!badge.first_name.trim() && !badge.last_name.trim()) return "Add a name for this badge.";
  if (!badge.badge_type.trim()) return "Add a category for this badge.";
  return "";
}

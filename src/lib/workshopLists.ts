import { WORKSHOP_GROUPS } from "@/lib/hubBadges";

/** Printed workshop lists: one sheet per day and group, with that day's workshops and the group's people by surname. */
export type ListBadge = { first_name: string; last_name: string; organization: string; email: string; workshop_group: string | null; excluded: boolean; source_keys: string[] };
export type ListHubPerson = { personId: string; membershipId: string; first_name: string; last_name: string; organization: string; email: string | null; workshop_group: string | null; deactivated: boolean };
export type ListPerson = { name: string; organization: string };
type Block = { id: string; day_number: number; time_label: string };
type Group = { block_id: string; group_key: string; title: string; room: string; facilitator: string };

const nameKey = (first: string, last: string) => `${first} ${last}`.trim().replace(/\s+/g, " ").toLocaleLowerCase("pl");
const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

/**
 * Who is in each group: every active badge with a group number (the printed badges are the full list, including
 * people who are not in the Hub), plus Hub participants with a group who have no badge carrying one.
 */
export function groupRosters(badges: ListBadge[], hubPeople: ListHubPerson[]): Record<string, ListPerson[]> {
  const active = badges.filter((badge) => !badge.excluded);
  const rows: { group: string; first: string; last: string; organization: string }[] = active.filter((badge) => badge.workshop_group)
    .map((badge) => ({ group: badge.workshop_group!, first: badge.first_name, last: badge.last_name, organization: badge.organization }));
  for (const person of hubPeople) {
    if (!person.workshop_group || person.deactivated) continue;
    const email = (person.email ?? "").trim().toLowerCase();
    const onBadge = active.some((badge) => badge.workshop_group && (
      badge.source_keys.includes(`hub:${person.personId}`) || badge.source_keys.includes(`hub:${person.membershipId}`)
      || (email !== "" && badge.email.trim().toLowerCase() === email)
      || nameKey(badge.first_name, badge.last_name) === nameKey(person.first_name, person.last_name)));
    if (!onBadge) rows.push({ group: person.workshop_group, first: person.first_name, last: person.last_name, organization: person.organization });
  }
  const rosters: Record<string, ListPerson[]> = {};
  for (const group of WORKSHOP_GROUPS) {
    rosters[group.id] = rows.filter((row) => row.group === group.id)
      .sort((a, b) => a.last.trim().localeCompare(b.last.trim(), "pl") || a.first.trim().localeCompare(b.first.trim(), "pl"))
      .map((row) => ({ name: oneLine(`${row.last}, ${row.first}`).replace(/^, |, $/g, ""), organization: oneLine(row.organization) }));
  }
  return rosters;
}

/** Minutes after midnight of a "1:00–2:15 PM" label's start; the AM/PM at the end applies unless the start is later than the end. */
export function startMinutes(timeLabel: string) {
  const times = [...timeLabel.matchAll(/(\d{1,2}):(\d{2})/g)].map((match) => (Number(match[1]) % 12) * 60 + Number(match[2]));
  if (!times.length) return 0;
  const pm = /pm\s*$/i.test(timeLabel.trim());
  const crossesNoon = times.length > 1 && times[0] > times[1];
  return times[0] + (pm && !crossesNoon ? 720 : 0);
}

/** "Monday, December 14, 2026" for day 1 of an event starting on that date. */
export function dayDateLabel(startDate: string, dayNumber: number) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric", year: "numeric" })
    .format(Date.parse(`${startDate}T00:00:00Z`) + (dayNumber - 1) * 86_400_000);
}

export type WorkshopSheet = { day: number; groupId: string; groupNumber: string; groupName: string; workshops: { title: string; time: string; room: string; facilitator: string }[]; people: ListPerson[] };

/** One sheet per day and group that has workshops that day, days first, then groups 1–4; workshops in time order. */
export function workshopSheets(blocks: Block[], groups: Group[], rosters: Record<string, ListPerson[]>): WorkshopSheet[] {
  const days = [...new Set(blocks.map((block) => block.day_number))].sort((a, b) => a - b);
  return days.flatMap((day) => WORKSHOP_GROUPS.flatMap((group) => {
    const workshops = blocks.filter((block) => block.day_number === day).sort((a, b) => startMinutes(a.time_label) - startMinutes(b.time_label))
      .flatMap((block) => groups.filter((item) => item.block_id === block.id && item.group_key === group.id)
        .map((item) => ({ title: item.title, time: block.time_label, room: item.room, facilitator: item.facilitator })));
    if (!workshops.length) return [];
    const [number, name = ""] = group.label.split(": ");
    return [{ day, groupId: group.id, groupNumber: number.replace(/^G/, ""), groupName: name, workshops, people: rosters[group.id] ?? [] }];
  }));
}

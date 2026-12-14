import test from "node:test";
import assert from "node:assert/strict";
import { dayDateLabel, groupRosters, startMinutes, workshopSheets, type ListBadge, type ListHubPerson } from "./workshopLists";

const badge = (first_name: string, last_name: string, workshop_group: string | null, extra: Partial<ListBadge> = {}): ListBadge => ({ first_name, last_name, organization: "", email: "", workshop_group, excluded: false, source_keys: [], ...extra });
const hub = (first_name: string, last_name: string, workshop_group: string | null, extra: Partial<ListHubPerson> = {}): ListHubPerson => ({ personId: `p-${last_name}`, membershipId: `m-${last_name}`, first_name, last_name, organization: "", email: null, workshop_group, deactivated: false, ...extra });

test("a group's list is alphabetical by surname and leaves out removed badges and people without a group", () => {
  const rosters = groupRosters([badge("Zofia", "Żak", "G1"), badge("Adam", "Łoś", "G1"), badge("Ewa", "Abacka", "G1"), badge("Jan", "Lis", "G1", { excluded: true }), badge("Ola", "Nowak", null), badge("Piotr", "Bąk", "G2")], []);
  assert.deepEqual(rosters.G1.map((person) => person.name), ["Abacka, Ewa", "Łoś, Adam", "Żak, Zofia"]);
  assert.deepEqual(rosters.G2.map((person) => person.name), ["Bąk, Piotr"]);
});

test("a Hub participant with a group is added only when no badge already lists them", () => {
  const badges = [badge("Anna", "Kowal", "G2", { source_keys: ["hub:p-Kowal"] }), badge("Marek", "Sowa", "G2", { email: "Marek@x.pl" })];
  const people = [hub("Anna", "Kowal", "G2"), hub("Marek", "Sowa", "G2", { email: "marek@x.pl" }), hub("Agata", "Braja", "G2"), hub("Old", "Account", "G2", { deactivated: true })];
  assert.deepEqual(groupRosters(badges, people).G2.map((person) => person.name), ["Braja, Agata", "Kowal, Anna", "Sowa, Marek"]);
});

test("each day and group gets one sheet with that day's workshops in time order", () => {
  const blocks = [{ id: "ai", day_number: 2, time_label: "4:50–5:50 PM" }, { id: "2a", day_number: 2, time_label: "1:55–3:10 PM" }, { id: "1a", day_number: 1, time_label: "11:30 AM–12:45 PM" }, { id: "1b", day_number: 1, time_label: "2:30–3:45 PM" }];
  const groups = blocks.flatMap((block) => ["G1", "G2"].map((group_key) => ({ block_id: block.id, group_key, title: `${block.id} ${group_key}`, room: `Room ${block.id}`, facilitator: "" })));
  const sheets = workshopSheets(blocks, groups, { G1: [{ name: "A, B", organization: "" }], G2: [] });
  assert.deepEqual(sheets.map((sheet) => `${sheet.day}-${sheet.groupNumber}`), ["1-1", "1-2", "2-1", "2-2"]);
  assert.deepEqual(sheets[0].workshops.map((item) => item.title), ["1a G1", "1b G1"]);
  assert.deepEqual(sheets[2].workshops.map((item) => item.room), ["Room 2a", "Room ai"]);
  assert.equal(sheets[0].people.length, 1);
});

test("workshop times and dates read as on the agenda", () => {
  assert.equal(startMinutes("1:00–2:15 PM"), 13 * 60);
  assert.equal(startMinutes("11:30 AM–12:45 PM"), 11 * 60 + 30);
  assert.equal(dayDateLabel("2026-12-14", 1), "Monday, December 14, 2026");
  assert.equal(dayDateLabel("2026-12-14", 2), "Tuesday, December 15, 2026");
});

import test from "node:test";
import assert from "node:assert/strict";
import { badgeRows, badgeType, filterBadges, workshopGroupLabel, workshopGroupsByEmail } from "./hubBadges";

const participant = (first: string, last: string, roles: string[], group: string | null, status = "pending") => ({
  person: { first_name: first, last_name: last, email: `${first}@example.com`.toLowerCase(), title: "", affiliation: "AGH" },
  membership: { id: `${first}-${last}`, roles, account_status: status, workshop_group: group },
});
const rows = badgeRows([
  participant("Łukasz", "Puślecki", ["attendee"], "G4"),
  participant("Anna", "Baud", ["attendee"], "G1"),
  participant("Agata", "Braja", ["speaker", "organizer"], null),
  participant("Gone", "Person", ["attendee"], "G1", "deactivated"),
]);

test("the four workshop groups carry the names from the organizers' sheet", () => {
  assert.equal(workshopGroupLabel("G1"), "G1: TRL 1–4");
  assert.equal(workshopGroupLabel("G2"), "G2: TRL 5–6");
  assert.equal(workshopGroupLabel("G3"), "G3: TRL 7–9");
  assert.equal(workshopGroupLabel("G4"), "G4: TTO and university leadership");
  assert.equal(workshopGroupLabel(null), "");
});

test("the badges list is A–Z by surname and leaves out deactivated people", () => {
  assert.deepEqual(rows.map((row) => row.name), ["Anna Baud", "Agata Braja", "Łukasz Puślecki"]);
});

test("a badge shows one type, organizer before speaker before attendee", () => {
  assert.equal(badgeType(["speaker", "organizer"]), "Organizer");
  assert.equal(badgeType(["attendee", "speaker"]), "Speaker");
  assert.equal(badgeType(["attendee"]), "Attendee");
});

test("badges filter by workshop group, no group, type and accent-free name", () => {
  assert.deepEqual(filterBadges(rows, "", "G1", "all").map((row) => row.name), ["Anna Baud"]);
  assert.deepEqual(filterBadges(rows, "", "none", "all").map((row) => row.name), ["Agata Braja"]);
  assert.deepEqual(filterBadges(rows, "", "all", "Organizer").map((row) => row.name), ["Agata Braja"]);
  assert.deepEqual(filterBadges(rows, "puslecki", "all", "all").map((row) => row.name), ["Łukasz Puślecki"]);
});

test("a ticket holder's group is found by email whatever its case", () => {
  const groups = workshopGroupsByEmail([{ email: "Anna@Example.com ", group: "G1" }, { email: "x@example.com", group: null }, { email: null, group: "G2" }]);
  assert.equal(groups.get("anna@example.com"), "G1");
  assert.equal(groups.size, 1);
});

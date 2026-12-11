import test from "node:test";
import assert from "node:assert/strict";
import { badgeType, workshopGroupLabel, workshopGroupsByEmail } from "./hubBadges";

test("the four workshop groups carry the names from the organizers' sheet", () => {
  assert.equal(workshopGroupLabel("G1"), "G1: TRL 1–4");
  assert.equal(workshopGroupLabel("G2"), "G2: TRL 5–6");
  assert.equal(workshopGroupLabel("G3"), "G3: TRL 7–9");
  assert.equal(workshopGroupLabel("G4"), "G4: TTO and university leadership");
  assert.equal(workshopGroupLabel(null), "");
});

test("a badge shows one type, organizer before speaker before attendee", () => {
  assert.equal(badgeType(["speaker", "organizer"]), "Organizer");
  assert.equal(badgeType(["attendee", "speaker"]), "Speaker");
  assert.equal(badgeType(["attendee"]), "Attendee");
});

test("a ticket holder's group is found by email whatever its case", () => {
  const groups = workshopGroupsByEmail([{ email: "Anna@Example.com ", group: "G1" }, { email: "x@example.com", group: null }, { email: null, group: "G2" }]);
  assert.equal(groups.get("anna@example.com"), "G1");
  assert.equal(groups.size, 1);
});

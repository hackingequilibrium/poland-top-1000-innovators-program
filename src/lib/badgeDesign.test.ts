import test from "node:test";
import assert from "node:assert/strict";
import { badgeBand, badgeGroupNumber, badgeHubLink } from "./badgeDesign";

test("the workshop group is shortened to its number on the badge", () => {
  assert.deepEqual(["G1", "G2", "G3", "G4"].map(badgeGroupNumber), ["1", "2", "3", "4"]);
  assert.equal(badgeGroupNumber(null), "");
  assert.equal(badgeGroupNumber(""), "");
});

test("each category of the design gets its own band; attendees print as Attendee", () => {
  assert.deepEqual(badgeBand("Attendee"), { label: "Attendee", color: "#1E4FA3" });
  assert.deepEqual(badgeBand("Participant"), { label: "Attendee", color: "#1E4FA3" });
  assert.deepEqual(badgeBand(""), { label: "Attendee", color: "#1E4FA3" });
  assert.deepEqual(badgeBand("Speaker"), { label: "Speaker", color: "#15803D" });
  assert.deepEqual(badgeBand("partner"), { label: "Partner", color: "#7A5A14" });
  assert.deepEqual(badgeBand("Volunteer"), { label: "Volunteer", color: "#B4530F" });
  assert.deepEqual(badgeBand("Organizer"), { label: "Organizer", color: "#DA2F35" });
  assert.deepEqual(badgeBand("Team"), { label: "Team", color: "#DA2F35" });
  assert.deepEqual(badgeBand("Mentor"), { label: "Mentor", color: "#0F6E61" });
  assert.deepEqual(badgeBand("Community"), { label: "Community", color: "#EA580C" });
  assert.deepEqual(badgeBand("Community guest"), { label: "Community guest", color: "#EA580C" });
  assert.equal(badgeBand("Press").label, "Press");
});

const people = [
  { id: "ab12cd34-0000-0000-0000-000000000000", first_name: "Łukasz", last_name: "Żak", email: "lukasz@example.org" },
  { id: "ff99ee88-0000-0000-0000-000000000000", first_name: "Anna", last_name: "Nowak", email: "Anna@Example.org" },
];

test("the QR code opens the person's own Hub profile on the live site", () => {
  assert.equal(badgeHubLink({ source_keys: ["hub:ab12cd34-0000-0000-0000-000000000000", "name:lukasz zak"], email: "" }, people), "https://top1000.polsv.org/hub/people/lukasz-zak-ab12");
});

test("a badge without a Hub key is matched to the Hub by email", () => {
  assert.equal(badgeHubLink({ source_keys: ["name:anna nowak"], email: "anna@example.org" }, people), "https://top1000.polsv.org/hub/people/anna-nowak-ff99");
});

test("someone who is not in the Hub gets no QR code", () => {
  assert.equal(badgeHubLink({ source_keys: ["name:jan kowalski"], email: "" }, people), null);
  assert.equal(badgeHubLink({ source_keys: [], email: "jan@example.org" }, people), null);
});

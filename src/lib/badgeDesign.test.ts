import test from "node:test";
import assert from "node:assert/strict";
import { BADGE_HEIGHT, BADGE_HEIGHT_INCHES, BADGE_PAGE_SIZE, BADGE_WIDTH, BADGE_WIDTH_INCHES, blankBadgeTemplates, badgeBand, badgeGroupNumber, badgeHubLink } from "./badgeDesign";

test("badge artwork and print pages are 4.3 × 6 inches", () => {
  assert.equal(BADGE_WIDTH_INCHES, 4.3);
  assert.equal(BADGE_HEIGHT_INCHES, 6);
  assert.ok(Math.abs(BADGE_WIDTH - 412.8) < 1e-9);
  assert.equal(BADGE_HEIGHT, 576);
  assert.equal(BADGE_PAGE_SIZE, "4.3in 6in");
});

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
  assert.deepEqual(badgeBand("Volunteer"), { label: "Volunteer", color: "#DB2777" });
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

test("blank templates cover every type and clear all personal fields", () => {
  const templates = blankBadgeTemplates(["Press", "speaker"]);
  for (const type of ["Attendee", "Speaker", "Organizer", "Team", "Volunteer", "Partner", "Mentor", "Investor", "Community", "Community guest", "Press"]) {
    assert.equal(templates.filter((badge) => badge.badge_type === type).length, 1);
  }
  for (const badge of templates) {
    assert.equal(badge.first_name + badge.last_name + badge.organization + badge.title + badge.email, "");
    assert.equal(badge.workshop_group, null);
    assert.equal(badgeHubLink(badge, people), null);
  }
});

test("the no-type blank has a navy bar without a label", () => {
  const noType = blankBadgeTemplates().filter((badge) => !badge.badge_type);
  assert.equal(noType.length, 1);
  assert.deepEqual(badgeBand(noType[0].badge_type, true), { label: "", color: "#0B1B3F" });
});

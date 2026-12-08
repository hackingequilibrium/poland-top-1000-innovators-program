/// <reference types="node" />
import { test } from "node:test";
import assert from "node:assert/strict";
import { countdownLabel, dualTimeLabel, eventDateRange, greeting, profileSteps, sessionStatus, summitPhase } from "./hubHome";
import { suggestPeople } from "./hubContacts";

const event = { start_date: "2026-12-14", end_date: "2026-12-17", timezone: "America/Los_Angeles" };
const at = (iso: string) => new Date(iso).getTime();

test("on 7 December the summit starts in 7 days", () => {
  const result = summitPhase(at("2026-12-07T21:00:00-08:00"), event);
  assert.deepEqual(result, { phase: "before", daysUntil: 7 });
  assert.equal(countdownLabel(result.daysUntil), "Summit starts in 7 days");
  assert.equal(eventDateRange(event), "14–17 December");
});

test("Warsaw on the morning of 14 Dec is still the 13th at the venue: starts tomorrow, not Day 1", () => {
  const result = summitPhase(at("2026-12-14T08:00:00+01:00"), event);
  assert.equal(result.phase, "before");
  assert.equal(countdownLabel(result.daysUntil), "Summit starts tomorrow");
});

test("the summit runs 14–17 December venue time, then it is over", () => {
  assert.equal(summitPhase(at("2026-12-14T00:05:00-08:00"), event).phase, "during");
  assert.equal(summitPhase(at("2026-12-17T23:55:00-08:00"), event).phase, "during");
  assert.equal(summitPhase(at("2026-12-18T00:05:00-08:00"), event).phase, "after");
});

test("the greeting follows the viewer's hour", () => {
  assert.equal(greeting(9), "Good morning");
  assert.equal(greeting(14), "Good afternoon");
  assert.equal(greeting(21), "Good evening");
});

test("next up says how soon it starts, or that it is happening now", () => {
  const start = at("2026-12-14T08:00:00-08:00"), end = at("2026-12-14T09:00:00-08:00");
  assert.equal(sessionStatus(start, end, start - 42 * 60_000), "Starts in 42 min");
  assert.equal(sessionStatus(start, end, start + 60_000), "Happening now");
  assert.equal(sessionStatus(start, end, start - 3 * 86_400_000), null);
});

test("venue time comes first, and the viewer's time is added only when it differs", () => {
  const start = at("2026-12-14T08:00:00-08:00");
  assert.equal(dualTimeLabel(start, "America/Los_Angeles", "America/Los_Angeles"), "8:00 AM");
  assert.equal(dualTimeLabel(start, "America/Los_Angeles", "America/Vancouver"), "8:00 AM");
  assert.equal(dualTimeLabel(start, "America/Los_Angeles", "Europe/Warsaw", "pl-PL"), "8:00 AM PT · 17:00 your time");
});

test("profile prompt counts the five recommended fields", () => {
  const progress = profileSteps({ title: "CEO", affiliation: "", photo_url: "x", bio: "", linkedin_url: "" });
  assert.equal(`${progress.done} of ${progress.total}`, "2 of 5");
});

test("suggested people: goals that answer each other first, then shared goals, never someone without a match", () => {
  const someone = (id: string, objectives: string[]) => ({ id, first_name: id, last_name: "X", objectives, photo_url: "" });
  const people = [
    someone("shared", ["Professional networking"]),
    someone("mentor", ["Offer mentorship"]),
    someone("none", ["US market entry"]),
    someone("me", ["Find mentors", "Professional networking"]),
  ];
  const result = suggestPeople("me", ["Find mentors", "Professional networking"], people);
  assert.deepEqual(result.map((entry) => entry.person.id), ["mentor", "shared"]);
  assert.equal(result[0].reason, "Find mentors ↔ Offer mentorship");
  assert.equal(result[1].reason, "You’re both here for professional networking");
  assert.deepEqual(suggestPeople("me", [], people), []);
});

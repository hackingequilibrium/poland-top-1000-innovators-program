/// <reference types="node" />
import { test } from "node:test";
import assert from "node:assert/strict";
import { countdownLabel, dualTimeLabel, eventDateRange, agendaCalendar, getReadySteps, greeting, profileSteps, relativeDay, sessionStatus, showAllSetLine, summitPhase } from "./hubHome";
import { pickSuggestions, suggestPeople } from "./hubContacts";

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

const someone = (id: string, objectives: string[], roles: string[] = ["attendee"], extra: { expertise_tags?: string[]; verticals?: string[]; city_country?: string; access_days?: number[] } = {}) =>
  ({ id, first_name: id, last_name: "X", objectives, roles, ...extra });

test("suggested people: answering goals outrank things in common; only real links count as a match", () => {
  const people = [
    someone("shared", ["Professional networking"]),
    someone("offers", ["Offer mentorship"]),
    someone("mentor", ["Offer mentorship"], ["mentor"]),
    someone("investor", ["Discover investment opportunities"], ["investor", "speaker"]),
    someone("me", ["Find mentors", "Professional networking"]),
  ];
  const result = suggestPeople({ id: "me", objectives: ["Find mentors", "Professional networking"] }, people);
  assert.deepEqual(result.map((entry) => entry.person.id), ["mentor", "offers", "shared", "investor"]);
  assert.deepEqual(result.map((entry) => entry.matched), [true, true, true, false]);
  assert.deepEqual(result.map((entry) => entry.tier), [0, 0, 1, 1]);
  assert.equal(result[0].reason, "Mentor · you’re looking for mentors");
  assert.equal(result[1].reason, "Offers mentorship · you’re looking for mentors");
  assert.equal(result[2].reason, "You both share an interest for professional networking");
  assert.ok(suggestPeople({ id: "me", objectives: [] }, people).every((entry) => !entry.matched));
});

test("suggested people: a shared vertical or expertise is a match; a shared city or shared days alone is not", () => {
  const me = { id: "me", objectives: ["Find collaborators"], verticals: ["Space & Aviation"], expertise_tags: ["Strategic management"], city_country: "Warsaw, Poland", access_days: [1, 2] };
  const result = suggestPeople(me, [
    someone("goal", ["Find collaborators"]),
    someone("vertical", [], ["attendee"], { verticals: ["Space & Aviation"] }),
    someone("expert", [], ["attendee"], { expertise_tags: ["  strategic  MANAGEMENT "] }),
    someone("neighbour", [], ["attendee"], { city_country: "Kraków, Poland", access_days: [1, 2] }),
    someone("near-vertical", [], ["attendee"], { verticals: ["Space & Aviation"], city_country: "warsaw", access_days: [2] }),
  ]);
  const by = (id: string) => result.find((entry) => entry.person.id === id)!;
  assert.equal(by("goal").reason, "You both want to find collaborators");
  assert.equal(by("vertical").reason, "Also in Space & Aviation");
  assert.equal(by("expert").reason, "Shares your expertise in Strategic management");
  assert.equal(by("neighbour").matched, false);
  assert.ok(by("near-vertical").score > by("vertical").score);
});

const pool = (strong: number, common: number) => suggestPeople({ id: "me", objectives: ["Find mentors", "Professional networking"] }, [
  ...Array.from({ length: strong }, (_, index) => someone(`mentor-${index}`, ["Offer mentorship"])),
  ...Array.from({ length: common }, (_, index) => someone(`peer-${index}`, ["Professional networking"])),
]);
const ids = (entries: { person: { id: string } }[]) => entries.map((entry) => entry.person.id);

test("the same day shows the same people; another day shows different ones", () => {
  const all = pool(8, 6);
  const today = ids(pickSuggestions(all, { seed: "me:2026-12-10" }).picks);
  assert.deepEqual(ids(pickSuggestions(all, { seed: "me:2026-12-10" }).picks), today);
  assert.notDeepEqual(ids(pickSuggestions(all, { seed: "me:2026-12-11" }).picks), today);
  assert.equal(today.length, 3);
});

test("answering matches fill the row before common-ground ones", () => {
  for (const seed of ["a", "b", "c", "d"]) assert.ok(ids(pickSuggestions(pool(5, 9), { seed }).picks).every((id) => id.startsWith("mentor")));
  assert.deepEqual(ids(pickSuggestions(pool(1, 9), { seed: "a" }).picks).filter((id) => id.startsWith("mentor")), ["mentor-0"]);
});

test("exactly three answering matches leave one place for someone new, so the row can still change", () => {
  const picks = ids(pickSuggestions(pool(3, 9), { seed: "a" }).picks);
  assert.equal(picks.filter((id) => id.startsWith("mentor")).length, 2);
  assert.equal(picks.filter((id) => id.startsWith("peer")).length, 1);
});

test("“Show different people” goes through every match before repeating", () => {
  const all = pool(4, 4);
  const { pages } = pickSuggestions(all, { seed: "s" });
  assert.equal(pages, 3);
  const seen = new Set<string>();
  for (let offset = 0; offset < pages; offset += 1) ids(pickSuggestions(all, { seed: "s", offset }).picks).forEach((id) => seen.add(id));
  assert.equal(seen.size, 8);
  assert.deepEqual(ids(pickSuggestions(all, { seed: "s", offset: pages }).picks), ids(pickSuggestions(all, { seed: "s" }).picks));
  assert.equal(pickSuggestions(pool(2, 1), { seed: "s" }).pages, 1);
});

test("hidden, saved and already contacted people are never suggested, and unmatched people never fill a place", () => {
  const all = pool(4, 4);
  const excludeIds = new Set(["mentor-0", "peer-1"]);
  for (let offset = 0; offset < 4; offset += 1) assert.ok(ids(pickSuggestions(all, { seed: "s", offset, excludeIds }).picks).every((id) => !excludeIds.has(id)));
  const none = suggestPeople({ id: "me", objectives: ["Find mentors"] }, [someone("stranger", ["US market entry"])]);
  assert.deepEqual(pickSuggestions(none, { seed: "s" }).picks, []);
});

test("Get ready: open steps first, finished ones last, visibility open until the participant confirms it", () => {
  const ready = getReadySteps({ title: "", affiliation: "", bio: "", photo_url: "photo.jpg" }, { privacy_reviewed_at: null });
  assert.equal(`${ready.doneCount} of ${ready.total} done`, "1 of 3 done");
  assert.deepEqual(ready.open.map((step) => step.id), ["profile", "visibility"]);
  assert.deepEqual(ready.done.map((step) => step.id), ["photo"]);
  assert.equal(ready.open[0].detail, "Add your title, organization and a short bio");
  assert.equal(ready.open[1].detail, "Not set yet: directory listing, email and phone");
  assert.equal(getReadySteps({ title: "CEO", affiliation: "X", bio: "Hi", photo_url: "p" }, { privacy_reviewed_at: "2026-12-08T00:00:00Z" }).doneCount, 3);
});

test("the day before, the first day reads Tomorrow; after the last session, tomorrow's first session is Tomorrow", () => {
  assert.equal(relativeDay("2026-12-14", at("2026-12-13T10:00:00-08:00"), event.timezone), "Tomorrow");
  assert.equal(relativeDay("2026-12-14", at("2026-12-12T23:00:00-08:00"), event.timezone), null);
  assert.equal(relativeDay("2026-12-15", at("2026-12-14T21:00:00-08:00"), event.timezone), "Tomorrow");
  assert.equal(relativeDay("2026-12-15", at("2026-12-15T07:00:00-08:00"), event.timezone), "Today");
  // Venue calendar, not the viewer's: Warsaw is already on the 14th while the venue is on the 13th.
  assert.equal(relativeDay("2026-12-14", at("2026-12-14T08:00:00+01:00"), event.timezone), "Tomorrow");
});

test("the all-set line shows once: gone after it is closed, and gone on the next visit", () => {
  assert.equal(showAllSetLine(null, false), true);
  assert.equal(showAllSetLine("seen", true), true);
  assert.equal(showAllSetLine("seen", false), false);
  assert.equal(showAllSetLine("dismissed", true), false);
});

test("the agenda calendar file carries each session with absolute times and its venue", () => {
  const file = agendaCalendar([
    { uid: "a@hub", title: "Registration; coffee, networking", start: at("2026-12-14T08:00:00-08:00"), end: at("2026-12-14T09:00:00-08:00"), location: "Robertson Auditorium, UCSF" },
  ], at("2026-12-08T00:00:00Z"));
  assert.ok(file.startsWith("BEGIN:VCALENDAR\r\n") && file.endsWith("END:VCALENDAR"));
  assert.ok(file.includes("DTSTART:20261214T160000Z\r\nDTEND:20261214T170000Z"));
  assert.ok(file.includes("SUMMARY:Registration\\; coffee\\, networking"));
  assert.ok(file.includes("LOCATION:Robertson Auditorium\\, UCSF"));
});

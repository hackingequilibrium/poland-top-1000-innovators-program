/// <reference types="node" />
import { test } from "node:test";
import assert from "node:assert/strict";
import { pinnedUpdates, sessionsWithSpeakers, speakerEmailRecipients, bannerUpdate, defaultPriority, HUB_UPDATE_CATEGORIES, groupUpdatesByDay, hubViewFromLink, messageParts, updateHeadline, updateKicker, updateTimeLabel } from "./hubUpdates";

const timezone = "America/Los_Angeles";
const now = new Date("2026-12-07T21:29:00-08:00").getTime();

test("updates are grouped under Today and Yesterday by venue time", () => {
  const updates = [
    { publish_at: "2026-12-08T05:11:00Z" },
    { publish_at: "2026-12-08T02:11:00Z" },
    { publish_at: "2026-12-07T05:11:00Z" },
    { publish_at: "2026-12-01T20:00:00Z" },
  ];
  const groups = groupUpdatesByDay(updates, now, timezone);
  assert.deepEqual(groups.map((group) => [group.label, group.updates.length]), [["Today", 2], ["Yesterday", 1], ["Tue 1 Dec", 1]]);
  assert.equal(updateTimeLabel(updates[0].publish_at, now, timezone), "9:11 PM PT");
  assert.equal(updateTimeLabel(updates[2].publish_at, now, timezone), "Sun 6 Dec, 9:11 PM PT");
});

test("there are six update types, and important ones say so", () => {
  assert.deepEqual(HUB_UPDATE_CATEGORIES.map((category) => category.label), ["Schedule change", "Arrival & venue", "Transport", "Workshop & prep", "Social & networking", "General"]);
  assert.equal(updateKicker({ priority: "important", category: "schedule_change" }), "Important · Schedule change");
  assert.equal(updateKicker({ priority: "normal", category: "arrival_venue" }), "Arrival & venue");
  assert.equal(updateKicker({ priority: "normal", category: "general" }), "General");
  assert.equal(updateHeadline({ title: "Workshop 2A moves to the Gold Lounge", category: "schedule_change" }), "Schedule change: Workshop 2A moves to the Gold Lounge");
  assert.equal(updateHeadline({ title: "Welcome to the Top 1000 Hub", category: "general" }), "Welcome to the Top 1000 Hub");
});

test("only schedule changes start as important, and General is never important", () => {
  assert.deepEqual(HUB_UPDATE_CATEGORIES.filter((category) => defaultPriority(category.id) === "important").map((category) => category.id), ["schedule_change"]);
  assert.equal(updateKicker({ priority: "important", category: "general" }), "General");
});

test("Home points to the unread important update before other unread ones", () => {
  const updates = [{ id: "new", priority: "normal", category: "general" }, { id: "room", priority: "important", category: "schedule_change" }, { id: "old", priority: "normal", category: "transport" }];
  assert.equal(bannerUpdate(updates, new Set())?.id, "room");
  assert.equal(bannerUpdate(updates, new Set(["room"]))?.id, "new");
  assert.equal(bannerUpdate(updates, new Set(["room", "new", "old"])), null);
});

test("double asterisks make part of an update bold", () => {
  assert.deepEqual(messageParts("**Tue 15 Dec · 1:55 PM.** The start time stays the same."), [
    { text: "Tue 15 Dec · 1:55 PM.", bold: true },
    { text: " The start time stays the same.", bold: false },
  ]);
});

test("links to Hub screens open inside the Hub; other links do not", () => {
  assert.equal(hubViewFromLink("https://top1000.polsv.org/hub/agenda"), "agenda");
  assert.equal(hubViewFromLink("https://top1000.polsv.org/hotels"), null);
  assert.equal(hubViewFromLink("https://example.org/hub/agenda"), null);
});

test("a schedule change emails only the affected session's speakers who can be reached", () => {
  const days = [{ id: "day-1", day: "Day 1", date: "", venue: "", theme: "", sessions: [
    { time: "9:00–9:20 AM", title: "Summit Opening", details: ["Piotr D. Moncarz", "Paul Marca (tentative)", "Anna Nowak"] },
    { time: "12:00–1:00 PM", title: "Lunch", details: [] },
  ] }];
  const sessions = sessionsWithSpeakers(days);
  assert.deepEqual(sessions.map((session) => session.label), ["Day 1 · 9:00–9:20 AM · Summit Opening"]);
  const people = [
    { name: "Piotr D. Moncarz", email: "piotr@example.com", deactivated: false },
    { name: "Paul Marca", email: null, deactivated: false },
    { name: "Anna Nowak", email: "anna@example.com", deactivated: true },
    { name: "Someone Else", email: "else@example.com", deactivated: false },
  ];
  const { recipients, unreachable } = speakerEmailRecipients(sessions[0].speakers, people);
  assert.deepEqual(recipients.map((person) => person.email), ["piotr@example.com"]);
  assert.deepEqual(unreachable, ["Paul Marca (tentative)", "Anna Nowak"]);
});

test("a pinned update stays on Home until its pin time, then drops off", () => {
  const updates = [{ id: "badge", pinned_until: "2026-12-14T09:00:00-08:00" }, { id: "plain", pinned_until: null }];
  assert.deepEqual(pinnedUpdates(updates, Date.parse("2026-12-14T08:59:00-08:00")).map((update) => update.id), ["badge"]);
  assert.deepEqual(pinnedUpdates(updates, Date.parse("2026-12-14T09:00:00-08:00")), []);
});

test("an organizer's own Updates hold only what is addressed to them", async () => {
  const { updatesForParticipant } = await import("./hubUpdates");
  const update = (id: string, target_type: string, target_value = "") => ({ id, target_type, target_value });
  const all = [
    update("everyone", "everyone"), update("my-role", "role", "speaker"), update("other-role", "role", "investor"),
    update("my-day", "day", "2"), update("other-day", "day", "4"), update("my-group", "group", "g1"), update("other-group", "group", "g2"),
    update("my-match", "person", "me"), update("their-match", "person", "lukasz"),
  ];
  const mine = updatesForParticipant(all, { personId: "me", roles: ["speaker", "team"], accessDays: [1, 2], groupIds: ["g1"] });
  assert.deepEqual(mine.map((item) => item.id), ["everyone", "my-role", "my-day", "my-group", "my-match"]);
});

test("an update for people with a workshop group reaches only people who have one", async () => {
  const { updatesForParticipant } = await import("./hubUpdates");
  const all = [{ id: "any", target_type: "workshop_group", target_value: "any" }, { id: "g1", target_type: "workshop_group", target_value: "G1" }, { id: "g2", target_type: "workshop_group", target_value: "G2" }];
  const base = { personId: "me", roles: ["participant"], accessDays: [1, 2], groupIds: [] };
  assert.deepEqual(updatesForParticipant(all, { ...base, workshopGroup: "G2" }).map((item) => item.id), ["any", "g2"]);
  assert.deepEqual(updatesForParticipant(all, { ...base, workshopGroup: null }).map((item) => item.id), []);
});

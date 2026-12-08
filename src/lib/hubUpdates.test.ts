/// <reference types="node" />
import { test } from "node:test";
import assert from "node:assert/strict";
import { bannerUpdate, groupUpdatesByDay, hubViewFromLink, messageParts, updateHeadline, updateKicker, updateTimeLabel } from "./hubUpdates";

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

test("each update type has its own label, and important ones say so", () => {
  assert.equal(updateKicker({ priority: "important", category: "room_change" }), "Important · Room change");
  assert.equal(updateKicker({ priority: "normal", category: "transport" }), "Transport");
  assert.equal(updateKicker({ priority: "normal", category: "general" }), "General");
  assert.equal(updateHeadline({ title: "Workshop 2A moves to the Gold Lounge", category: "room_change" }), "Room change: Workshop 2A moves to the Gold Lounge");
  assert.equal(updateHeadline({ title: "Welcome to the Top 1000 Hub", category: "general" }), "Welcome to the Top 1000 Hub");
});

test("Home points to the unread important update before other unread ones", () => {
  const updates = [{ id: "new", priority: "normal" }, { id: "room", priority: "important" }, { id: "old", priority: "normal" }];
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

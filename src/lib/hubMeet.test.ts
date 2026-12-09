import test from "node:test";
import assert from "node:assert/strict";
import { agreedIds, HUB_MEET_NOTE_MAX, incomingRequests, meetNote, meetStatus, sentRequests, type MeetRow } from "./hubMeet";

const row = (person_id: string, direction: string, state: string): MeetRow => ({ request_id: `r-${person_id}`, person_id, direction, state, note: "", created_at: "2026-12-09T00:00:00Z" });
const rows = [row("emily", "incoming", "waiting"), row("olivia", "outgoing", "waiting"), row("jacek", "incoming", "matched"), row("sarah", "outgoing", "matched")];

test("status between two people follows who asked and whether both agreed", () => {
  assert.equal(meetStatus(rows, "nobody"), "none");
  assert.equal(meetStatus(rows, "emily"), "incoming");
  assert.equal(meetStatus(rows, "olivia"), "sent");
  assert.equal(meetStatus(rows, "jacek"), "matched");
  assert.equal(meetStatus(rows, "sarah"), "matched");
});

test("the badge counts only requests waiting for my answer", () => {
  assert.deepEqual(incomingRequests(rows).map((item) => item.person_id), ["emily"]);
  assert.deepEqual(sentRequests(rows).map((item) => item.person_id), ["olivia"]);
});

test("My contacts holds people from agreed meetings in either direction", () => {
  assert.deepEqual([...agreedIds(rows)].sort(), ["jacek", "sarah"]);
});

test("the note is a single line within the allowed length", () => {
  assert.equal(meetNote("  Interested in IP\nfor   spin-offs "), "Interested in IP for spin-offs");
  assert.equal(meetNote("x".repeat(300)).length, HUB_MEET_NOTE_MAX);
});

import test from "node:test";
import assert from "node:assert/strict";
import { feedbackAction, feedbackCounts, listedStartups, reorderStartups, startupFeedbackCsv, STARTUP_FEEDBACK_MAX, STARTUP_FEEDBACK_NOTICE } from "./hubStartups";

const startups = [
  { id: "b", position: 2, name: "Żuraw Robotics", presenters: "Jan Nowak", summary: "" },
  { id: "c", position: 3, name: "  ", presenters: "", summary: "" },
  { id: "a", position: 1, name: "Alpha Bio", presenters: "Ewa Lis", summary: "" },
];
const feedback = [
  { id: "2", startup_id: "b", person_id: "p1", feedback: "=SUM(1) great demo", updated_at: "2026-12-17T10:00:00Z" },
  { id: "1", startup_id: "a", person_id: "p1", feedback: "Clear market", updated_at: "2026-12-17T09:00:00Z" },
  { id: "3", startup_id: "a", person_id: "p2", feedback: "Talk to hospitals", updated_at: "2026-12-17T11:00:00Z" },
];
const authors = [{ id: "p1", first_name: "Agata", last_name: "Braja", title: "Director", affiliation: "PolSV", email: "a@x.org" }];

test("dragging moves startups in both directions and preserves identity, content and feedback", () => {
  const before = structuredClone(startups);
  const moved = reorderStartups(startups, "a", "c");
  assert.deepEqual(moved.map(row => [row.id, row.position]), [["b", 1], ["c", 2], ["a", 3]]);
  assert.deepEqual(listedStartups(moved).map(row => row.id), ["b", "a"]);
  assert.equal(moved.find(row => row.id === "a")?.name, "Alpha Bio");
  assert.match(startupFeedbackCsv(moved, feedback, authors), /"3","Alpha Bio","Ewa Lis"/);
  assert.deepEqual(reorderStartups(moved, "a", "b").map(row => row.id), ["a", "b", "c"]);
  assert.deepEqual(startups, before);
});

test("reordering retains gaps in slot numbers and ignores cancelled or invalid moves", () => {
  const gapped = [startups[2], { ...startups[0], position: 8 }];
  assert.deepEqual(reorderStartups(gapped, "b", "a").map(row => [row.id, row.position]), [["b", 1], ["a", 8]]);
  assert.equal(reorderStartups(startups, "a", "a"), startups);
  assert.equal(reorderStartups(startups, "missing", "a"), startups);
});

test("participants see only named startups, in slot order, searchable by name or presenter", () => {
  assert.deepEqual(listedStartups(startups).map((startup) => startup.id), ["a", "b"]);
  assert.deepEqual(listedStartups(startups, "zuraw").map((startup) => startup.id), ["b"]);
  assert.deepEqual(listedStartups(startups, "ewa").map((startup) => startup.id), ["a"]);
});

test("feedback can be saved, edited, and removed by emptying it", () => {
  assert.equal(feedbackAction("  Nice pitch ", ""), "save");
  assert.equal(feedbackAction("Nice pitch", "Nice pitch"), "none");
  assert.equal(feedbackAction("Better pitch", "Nice pitch"), "save");
  assert.equal(feedbackAction("   ", "Nice pitch"), "remove");
  assert.equal(feedbackAction("x".repeat(STARTUP_FEEDBACK_MAX + 1), ""), "too-long");
});

test("the form tells participants their name is passed on and others never see the note", () => {
  assert.match(STARTUP_FEEDBACK_NOTICE, /with your name/);
  assert.match(STARTUP_FEEDBACK_NOTICE, /Other participants never see it/);
});

test("the export lists every note by startup with the writer, and is safe to open in a spreadsheet", () => {
  assert.deepEqual([...feedbackCounts(feedback)], [["b", 1], ["a", 2]]);
  const lines = startupFeedbackCsv(startups, feedback, authors).replace("\uFEFF", "").split("\r\n");
  assert.equal(lines.length, 4);
  assert.equal(lines[0], '"No.","Startup","Presenters","From","Title","Organization","Email","Feedback","Last edited"');
  assert.match(lines[1], /^"1","Alpha Bio","Ewa Lis","Agata Braja","Director","PolSV","a@x.org","Clear market"/);
  assert.match(lines[2], /"Talk to hospitals"/);
  assert.match(lines[3], /"'=SUM\(1\) great demo"/);
  const anonymous = startupFeedbackCsv(startups, feedback, authors, false);
  assert.ok(!anonymous.includes("Agata") && !anonymous.includes("a@x.org"));
});

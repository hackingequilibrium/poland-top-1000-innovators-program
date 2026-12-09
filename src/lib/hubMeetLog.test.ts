import test from "node:test";
import assert from "node:assert/strict";
import { emailLabel, filterMeetLog, noticeLabel } from "./hubMeetLog";

const rows = [
  { from_name: "Agata Braja", to_name: "Łukasz Puślecki", state: "matched" },
  { from_name: "Agata Braja", to_name: "Jane Lei", state: "waiting" },
  { from_name: "Jacek Chmielewski", to_name: "Hamid Farzaneh", state: "waiting" },
];

test("the meetings log is searched by either person's name, ignoring accents and case", () => {
  assert.deepEqual(filterMeetLog(rows, "puslecki", "all").map((row) => row.to_name), ["Łukasz Puślecki"]);
  assert.equal(filterMeetLog(rows, "AGATA", "all").length, 2);
  assert.equal(filterMeetLog(rows, "jacek farzaneh", "all").length, 1);
  assert.equal(filterMeetLog(rows, "", "all").length, 3);
});

test("the meetings log can show only waiting or only agreed requests", () => {
  assert.equal(filterMeetLog(rows, "", "matched").length, 1);
  assert.equal(filterMeetLog(rows, "agata", "waiting").length, 1);
});

test("delivery wording covers sent, queued, failed and missing emails and notices", () => {
  assert.equal(emailLabel("sent").label, "Sent");
  assert.equal(emailLabel("pending").label, "Queued");
  assert.equal(emailLabel("dlq").tone, "problem");
  assert.equal(emailLabel(null).label, "Not sent");
  assert.equal(noticeLabel(true), "Read");
  assert.equal(noticeLabel(false), "Not read yet");
  assert.equal(noticeLabel(null), "No notice");
});

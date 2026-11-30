/// <reference types="node" />
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  defaultSpeakerEmailTracking,
  emailFilterCounts,
  filterSpeakersByEmail,
  type SpeakerEmailTracking,
} from "./speakerEmailTracking";

const sent = (name: string): SpeakerEmailTracking => ({ ...defaultSpeakerEmailTracking(name), email_sent: true });

const speakers = [{ name: "Ada Lovelace" }, { name: "Grace Hopper" }, { name: "Alan Turing" }];

// Grace has an explicit sent row, Alan an explicit unsent row, Ada has no row at all.
const tracking: Record<string, SpeakerEmailTracking> = {
  "Grace Hopper": sent("Grace Hopper"),
  "Alan Turing": defaultSpeakerEmailTracking("Alan Turing"),
};

test("the pending filter lists speakers whose email has not been sent, including those with no tracking row", () => {
  assert.deepEqual(
    filterSpeakersByEmail(speakers, tracking, "pending").map((speaker) => speaker.name),
    ["Ada Lovelace", "Alan Turing"],
  );
});

test("the sent filter lists only speakers with a recorded email", () => {
  assert.deepEqual(
    filterSpeakersByEmail(speakers, tracking, "sent").map((speaker) => speaker.name),
    ["Grace Hopper"],
  );
});

test("the all filter keeps every speaker in order", () => {
  assert.deepEqual(
    filterSpeakersByEmail(speakers, tracking, "all").map((speaker) => speaker.name),
    ["Ada Lovelace", "Grace Hopper", "Alan Turing"],
  );
});

test("counts split the list so sent plus pending equals the total", () => {
  assert.deepEqual(emailFilterCounts(speakers.map((speaker) => speaker.name), tracking), {
    all: 3,
    sent: 1,
    pending: 2,
  });
});

test("an empty tracking record puts everyone in the not-yet-sent view", () => {
  assert.deepEqual(emailFilterCounts(speakers.map((speaker) => speaker.name), {}), {
    all: 3,
    sent: 0,
    pending: 3,
  });
  assert.equal(filterSpeakersByEmail(speakers, {}, "sent").length, 0);
});

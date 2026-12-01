/// <reference types="node" />
import { test } from "node:test";
import assert from "node:assert/strict";
import type { ConfirmedSpeaker, ConfirmedSpeakerSession } from "@/data/agenda2026";
import { generateSpeakerEmail, speakerIntroduction } from "./speakerEmails";

const baseSession: ConfirmedSpeakerSession = {
  dayId: "day-4",
  day: "Day 4",
  date: "Thursday, December 17, 2026",
  time: "9:45–10:10 AM",
  title: "Panel: Go-to-Market and Positioning for Deep Tech",
  participants: ["Hamid Farzaneh", "Michał Majerczak", "Agata Braja"],
};

const oneSessionSpeaker = (session: ConfirmedSpeakerSession): ConfirmedSpeaker => ({
  name: "Hamid Farzaneh",
  sessions: [session],
});

const affiliations = {
  "Hamid Farzaneh": "EVP, PolSV",
  "Michał Majerczak": "Founder & CEO, Actaware",
  "Agata Braja": "Program Director, PolSV",
};

test("conditional introductions follow session type and explicit moderator status", () => {
  assert.match(speakerIntroduction(oneSessionSpeaker({ ...baseSession, title: "Summit Opening" })), /opening ceremony/);
  assert.match(speakerIntroduction(oneSessionSpeaker({ ...baseSession, title: "Opening Keynote" })), /deliver a keynote/);
  assert.match(speakerIntroduction(oneSessionSpeaker({ ...baseSession, title: "A Research Presentation" })), /your presentation/);
  assert.match(speakerIntroduction(oneSessionSpeaker(baseSession)), /panel discussion on Go-to-Market/);
  assert.match(speakerIntroduction(oneSessionSpeaker({ ...baseSession, title: "Fireside: Crossing the AI Frontier" })), /fireside conversation with Michał Majerczak and Agata Braja/);
  assert.match(speakerIntroduction(oneSessionSpeaker({ ...baseSession, title: "Parallel Workshops – 1A — Sales for Scientists" })), /leading the workshop on Sales for Scientists/);
  assert.match(speakerIntroduction(oneSessionSpeaker(baseSession), true), /moderating our discussion on Go-to-Market/);
  assert.match(speakerIntroduction({ name: "Hamid Farzaneh", sessions: [baseSession, { ...baseSession, time: "10:30–10:50 AM" }] }), /several sessions/);
});

test("panel emails escape dynamic session titles", () => {
  const { html } = generateSpeakerEmail({
    speaker: oneSessionSpeaker({ ...baseSession, title: "Panel: AI <Safety> & Security" }),
    affiliations,
    moderators: new Set(["Agata Braja"]),
    includeGala: false,
  });
  assert.match(html, /AI &lt;Safety&gt; &amp; Security/);
  assert.doesNotMatch(html, /<Safety>/);
});

test("multiple sessions on one day are chronological and share one venue block", () => {
  const speaker: ConfirmedSpeaker = {
    name: "Hamid Farzaneh",
    sessions: [
      { ...baseSession, time: "1:15–2:30 PM", title: "Later session" },
      { ...baseSession, time: "9:45–10:10 AM", title: "Earlier session" },
    ],
  };
  const { html } = generateSpeakerEmail({ speaker, affiliations, includeGala: false });
  assert.equal((html.match(/Venue:/g) ?? []).length, 1);
  assert.ok(html.indexOf("Earlier session") < html.indexOf("Later session"));
  assert.ok(html.indexOf("Later session") < html.indexOf("Venue:"));
});

test("the Gala Dinner invitation is included by default and can be excluded", () => {
  const included = generateSpeakerEmail({ speaker: oneSessionSpeaker(baseSession), affiliations, includeGala: true }).html;
  const excluded = generateSpeakerEmail({ speaker: oneSessionSpeaker(baseSession), affiliations, includeGala: false }).html;
  assert.match(included, /Summit Gala Dinner/);
  assert.match(included, /Tuesday, December 15, at 6:45 PM/);
  assert.match(included, /<p>We would also be delighted to have you join us for the Summit Gala Dinner[\s\S]*Stanford, CA 94305\.<\/p>/);
  assert.doesNotMatch(included, /<strong>We would also be delighted/);
  const withLink = generateSpeakerEmail({ speaker: oneSessionSpeaker(baseSession), affiliations, includeGala: true, galaRsvpUrl: "https://top1000.polsv.org/gala-rsvp#abc123" }).html;
  assert.match(withLink, /<p><strong>RSVP by December 7th\.<\/strong><br><a href="https:\/\/top1000\.polsv\.org\/gala-rsvp#abc123">Gala Dinner RSVP<\/a><\/p>/);
  assert.doesNotMatch(withLink, /gala-rsvp#abc123<\/a>/);
  assert.doesNotMatch(excluded, /We would also be delighted to have you join us for the Summit Gala Dinner/);
});

test("generated emails escape participant input and keep the agenda link clickable", () => {
  const session = { ...baseSession, title: "Panel: AI <Safety> & Security" };
  const { html } = generateSpeakerEmail({ speaker: oneSessionSpeaker(session), affiliations, includeGala: false });
  assert.match(html, /AI &lt;Safety&gt; &amp; Security/);
  assert.match(html, /<a href="https:\/\/top1000.polsv.org\/agenda">https:\/\/top1000.polsv.org\/agenda<\/a>/);
});

test("emails use plain hyphens and bold the date, session time and title", () => {
  const speaker: ConfirmedSpeaker = {
    name: "Hamid Farzaneh",
    sessions: [{ ...baseSession, time: "9:45–10:10 AM", title: "Parallel Workshops – 1A — Sales for Scientists" }],
  };
  const { subject, html } = generateSpeakerEmail({ speaker, affiliations, includeGala: true });
  assert.doesNotMatch(subject, /[\u2013\u2014]/);
  assert.doesNotMatch(html, /[\u2013\u2014]/);
  assert.match(html, /<strong>Thursday, December 17, 2026<\/strong>/);
  assert.match(html, /<strong>9:45-10:10 AM - Parallel Workshops - 1A - Sales for Scientists<\/strong>/);
});

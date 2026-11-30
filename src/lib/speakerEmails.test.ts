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

test("panel emails identify moderators and other participants with affiliations, excluding the recipient", () => {
  const { html } = generateSpeakerEmail({
    speaker: oneSessionSpeaker(baseSession),
    affiliations,
    moderators: new Set(["Agata Braja"]),
    includeGala: false,
  });
  assert.match(html, /Moderator: <strong>Agata Braja<\/strong> — Program Director, PolSV/);
  assert.match(html, /Other participants: <strong>Michał Majerczak<\/strong> — Founder &amp; CEO, Actaware/);
  assert.doesNotMatch(html, /Other participants:[\s\S]*?<strong>Hamid Farzaneh<\/strong>/);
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
  assert.equal((html.match(/<strong>Venue:<\/strong>/g) ?? []).length, 1);
  assert.ok(html.indexOf("Earlier session") < html.indexOf("Later session"));
});

test("the Gala Dinner invitation is included by default and can be excluded", () => {
  const included = generateSpeakerEmail({ speaker: oneSessionSpeaker(baseSession), affiliations, includeGala: true }).html;
  const excluded = generateSpeakerEmail({ speaker: oneSessionSpeaker(baseSession), affiliations, includeGala: false }).html;
  assert.match(included, /Summit Gala Dinner/);
  assert.match(included, /Networking Reception:<\/strong> 6:00–6:45 PM/);
  assert.match(included, /Gala Dinner:<\/strong> 6:45–8:45 PM/);
  assert.doesNotMatch(excluded, /We would also be delighted to have you join us for the Summit Gala Dinner/);
});

test("generated emails escape participant input and keep map links clickable", () => {
  const session = { ...baseSession, title: "Panel: AI <Safety> & Security" };
  const { html } = generateSpeakerEmail({ speaker: oneSessionSpeaker(session), affiliations, includeGala: false });
  assert.match(html, /AI &lt;Safety&gt; &amp; Security/);
  assert.match(html, /<a href="https:\/\/www.google.com\/maps\/search\/[^\"]+">Google Maps<\/a>/);
});

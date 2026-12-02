/// <reference types="node" />
import { test } from "node:test";
import assert from "node:assert/strict";
import { galaRsvpUrl, galaTokenFromHash, validateGalaResponse, galaResponseStatus } from "./galaRsvp";

test("personal links retain separate invitation identifiers outside URL query parameters", () => {
  const first = "12345678-1234-4234-8234-123456789abc";
  const second = "87654321-1234-4234-8234-123456789abc";
  assert.notEqual(galaRsvpUrl(first), galaRsvpUrl(second));
  const url = new URL(galaRsvpUrl(first));
  assert.equal(url.origin, "https://top1000.polsv.org");
  assert.equal(url.pathname, "/gala-rsvp");
  assert.equal(url.search, "");
  assert.equal(galaTokenFromHash(url.hash), first);
  assert.equal(galaTokenFromHash("#token=invalid"), null);
});

test("an attendance choice is required; either answer accepts optional dietary requirements", () => {
  assert.notEqual(validateGalaResponse(null, ""), null);
  assert.equal(validateGalaResponse(true, ""), null);
  assert.equal(validateGalaResponse(false, ""), null);
  assert.equal(validateGalaResponse(true, "Peanut allergy"), null);
});

test("unanswered and declined invitations remain distinct", () => {
  const base = { speaker_name: "Test Guest", dietary_requirements: "", responded_at: null };
  assert.notEqual(galaResponseStatus({ ...base, attending: null }), galaResponseStatus({ ...base, attending: false }));
  assert.notEqual(galaResponseStatus({ ...base, attending: true }), galaResponseStatus({ ...base, attending: false }));
});
import { galaInviteFromHash, galaSharedRsvpUrl, validateSharedGalaRsvp, sharedGalaConfirmation } from "./galaRsvp";

test("shared invite link round-trips and is distinct from personal token", () => {
  const t = "123e4567-e89b-12d3-a456-426614174000";
  const url = galaSharedRsvpUrl(t);
  assert.equal(galaInviteFromHash(new URL(url).hash), t);
  assert.equal(galaTokenFromHash(new URL(url).hash), null);
  assert.equal(galaInviteFromHash("#invite=nope"), null);
});

test("shared RSVP requires name, valid email and an answer", () => {
  assert.match(validateSharedGalaRsvp("", "a@b.co", true)!, /name/);
  assert.match(validateSharedGalaRsvp("Ann", "bad", true)!, /email/);
  assert.match(validateSharedGalaRsvp("Ann", "a@b.co", null)!, /attend/);
  assert.equal(validateSharedGalaRsvp("Ann", "a@b.co", false), null);
});

test("shared RSVP confirmation wording", () => {
  assert.equal(sharedGalaConfirmation(true), "Thank you for confirming your attendance. We look forward to welcoming you to the Gala Dinner!");
  assert.equal(sharedGalaConfirmation(false), "Thank you for letting us know. We hope to see you at another PolSV event.");
});

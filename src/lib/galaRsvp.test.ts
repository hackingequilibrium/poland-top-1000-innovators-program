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
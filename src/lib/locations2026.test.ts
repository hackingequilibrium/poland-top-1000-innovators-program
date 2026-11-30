/// <reference types="node" />
import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultLocations2026, locationsByDay, safeExternalUrl, validateLocation } from "./locations2026";

test("the supplied venue details cover all four summit days", () => {
  assert.deepEqual(defaultLocations2026.map((location) => location.day_number), [1, 2, 3, 4]);
  assert.equal(defaultLocations2026[0].venue, "Robertson Auditorium, Mission Bay Conference Center, UCSF");
  assert.equal(defaultLocations2026[1].venue, "Stanford Faculty Club, Stanford University");
  assert.equal(defaultLocations2026[2].entrance, "Hearst Avenue, at the intersection with LeRoy Avenue. The auditorium is on the entrance level (third floor), Room 310.");
  assert.equal(defaultLocations2026[3].parking, "Complimentary on-site parking is available.");
});

test("an edited day replaces only its matching default location", () => {
  const edited = { ...defaultLocations2026[1], venue: "Edited Stanford venue" };
  const byDay = locationsByDay([edited]);
  assert.equal(byDay[2].venue, "Edited Stanford venue");
  assert.equal(byDay[1].venue, defaultLocations2026[0].venue);
  assert.equal(byDay[3].venue, defaultLocations2026[2].venue);
  assert.equal(byDay[4].venue, defaultLocations2026[3].venue);
});

test("location links allow HTTP(S) and reject executable URLs", () => {
  assert.equal(safeExternalUrl("https://example.com/visit"), "https://example.com/visit");
  assert.equal(safeExternalUrl("javascript:alert(1)"), null);
  assert.equal(safeExternalUrl("not a URL"), null);
});

test("required venue fields and paired additional links are validated", () => {
  const location = defaultLocations2026[0];
  assert.equal(validateLocation(location), null);
  assert.equal(validateLocation({ ...location, venue: " " }), "Enter the venue.");
  assert.equal(validateLocation({ ...location, info_url: "" }), "Complete both the additional link label and URL, or leave both blank.");
});

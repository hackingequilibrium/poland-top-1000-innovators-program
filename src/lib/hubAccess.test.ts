import { test } from "node:test";
import assert from "node:assert/strict";
import { HUB_PARTICIPATION_OPTIONS, joinRequestSchema } from "./hubAccess";

const valid = { fullName: "Anna Kowalska", email: " Anna@Organization.com ", organizationTitle: "Researcher, Jagiellonian University", participation: "community guest" };

test("a request to join needs name, email, organization and title, and how the person takes part", () => {
  const parsed = joinRequestSchema.safeParse(valid);
  assert.equal(parsed.success, true);
  assert.equal(parsed.success && parsed.data.email, "anna@organization.com");
  for (const field of ["fullName", "email", "organizationTitle", "participation"] as const) {
    assert.equal(joinRequestSchema.safeParse({ ...valid, [field]: "" }).success, false, field);
  }
});

test("participation options include Community Day guest and reject anything else", () => {
  assert.ok(HUB_PARTICIPATION_OPTIONS.some((option) => option.label === "Community Day guest"));
  assert.equal(joinRequestSchema.safeParse({ ...valid, participation: "organizer" }).success, false);
});

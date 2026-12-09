import test from "node:test";
import assert from "node:assert/strict";
import { buildMyDataExport, HUB_PRIVACY_CONTACT, HUB_PRIVACY_SECTIONS, onboardingProblem, privacyChoices } from "./hubPrivacy";

test("the privacy contact is info@polsv.org", () => {
  assert.equal(HUB_PRIVACY_CONTACT, "info@polsv.org");
});

test("entering the Hub requires the ticked privacy notice and terms", () => {
  assert.match(onboardingProblem("Anna", "Nowak", false) ?? "", /privacy notice/);
  assert.equal(onboardingProblem("Anna", "Nowak", true), null);
  assert.match(onboardingProblem(" ", "Nowak", true) ?? "", /name/);
});

test("the notice promises no automatic deletion: data is kept until someone asks to delete it", () => {
  const body = HUB_PRIVACY_SECTIONS.find((section) => section.title === "How long we keep it")?.body ?? "";
  assert.match(body, /until you ask us to delete it/);
  assert.doesNotMatch(body, /\d+ (days|months)/);
});

test("an explicit directory opt-out reads as not shown in People", () => {
  const base = { directory_visible: true, directory_opt_out: false, share_email: false, share_phone: true, accept_meet: true };
  assert.deepEqual(privacyChoices(base), { directory: true, shareEmail: false, sharePhone: true, acceptMeet: true });
  assert.equal(privacyChoices({ ...base, directory_opt_out: true }).directory, false);
});

test("the data download holds the person's own profile and choices", () => {
  const data = buildMyDataExport({
    person: { first_name: "Anna", last_name: "Nowak", email: "anna@example.com", phone: "", title: "CTO", affiliation: "Acme", city_country: "", bio: "", linkedin_url: "", website: "", photo_url: "", expertise_tags: ["AI"], verticals: [], objectives: [] } as never,
    membership: { roles: ["attendee"], access_days: [1], account_status: "activated", invited_at: null, activated_at: null, terms_accepted_at: null, directory_visible: true, directory_opt_out: false, share_email: true, share_phone: false, accept_meet: true, deletion_requested_at: null } as never,
    exportedAt: "2026-12-09T00:00:00Z", meetingRequests: [{ id: 1 }], savedContacts: ["x"], assignments: [],
  });
  assert.equal(data.profile.email, "anna@example.com");
  assert.equal(data.privacy.shareEmail, true);
  assert.deepEqual(data.saved_contact_ids, ["x"]);
});

# Hub components

- Hub privacy wording (notice, terms draft, contact, switch labels), `onboardingProblem` and `buildMyDataExport` live in `src/lib/hubPrivacy.ts`; `HubLegal` renders both documents, in place from onboarding/Profile and at public `/hub/privacy` and `/hub/terms`, so every screen shows the same text.
- The Profile tab is `HubProfileHome` (privacy switches saved one at a time via `hub_set_privacy`, data rows, sign out); the form is `HubProfileEdit`, opened from it, so privacy choices never depend on saving the form.
- "Delete my account" only flags `hub_memberships.deletion_requested_at` via `hub_request_deletion` (hides at once, emails the privacy contact); only an admin deletes the `hub_people` row, so nothing is erased without an organizer.
- `accept_meet` on memberships gates new meeting requests in `hub_meet_send` and is returned by `hub_directory` as `accepts_meet`; answering an existing request still works.

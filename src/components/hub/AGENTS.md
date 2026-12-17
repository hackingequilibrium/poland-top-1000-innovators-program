# Hub components

- Hub privacy wording (notice, terms draft, contact, switch labels), `onboardingProblem` and `buildMyDataExport` live in `src/lib/hubPrivacy.ts`; `HubLegal` renders both documents, in place from onboarding/Profile and at public `/hub/privacy` and `/hub/terms`, so every screen shows the same text.
- The Profile tab is `HubProfileHome` (privacy switches saved one at a time via `hub_set_privacy`, data rows, sign out); the form is `HubProfileEdit`, opened from it, so privacy choices never depend on saving the form.
- "Delete my account" only flags `hub_memberships.deletion_requested_at` via `hub_request_deletion` (hides at once, emails the privacy contact); only an admin deletes the `hub_people` row, so nothing is erased without an organizer.
- `accept_meet` on memberships gates new meeting requests in `hub_meet_send` and is returned by `hub_directory` as `accepts_meet`; answering an existing request still works.
- Match emails go through the `hub-meet-match-email` function, called unawaited after a match; it checks the recorded match and claims `match_emailed_at` before sending, so both people are emailed once and a failed email never blocks the match.
- HubShell sets the browser theme colour from its computed page background and restores it on unmount, so the light workspace does not change public access screens.
- A participant's own Hub Updates go through `updatesForParticipant` in `src/lib/hubUpdates.ts` after loading, because admin read access returns every update; organizer oversight of meeting requests is the admin-only `hub_admin_meet_log` RPC (no note, "Not now" reads as waiting), shown in the admin Meetings tab.
- Home suggestions: `suggestPeople` scores and `pickSuggestions` rotates (seed = viewer + venue date, offset = refreshes), both pure in `src/lib/hubContacts.ts`; hidden people are owner-only rows in `hub_hidden_suggestions`, so nobody learns they were hidden.

- Admin previews and participant Updates share HubUpdateCard; hubUpdateMessage parses safe web links and numbered lists, and previews omit read callbacks so viewing a draft has no participant side effects.

- Hub session panels use only the selected personal agenda item; every speaker (plenary or workshop) opens the same in-panel speaker view: Hub photo and title when the participant directory lists that exact name, otherwise the shared public speaker bios, plus "Speaking at" from `speakerSessions` over the viewer's own agenda items and a People link when a Hub profile exists. Never load other workshop groups or bypass participant discovery privacy to show a speaker.

- Hub notifications are standard browser push: `public/hub-push-sw.js` is registered on its own `/hub-push/` scope (controls no page, caches nothing), device rules are pure in `src/lib/hubPush.ts`, browser calls in `src/lib/hubPushDevice.ts`, and all sending goes through the `hub-push` function, which claims `pushed_at` / `request_pushed_at` / `match_pushed_at` before sending so nothing notifies twice; subscriptions have no table access, only `hub_push_*` RPCs, and sign-out unlinks the device.
- The home-screen manifest and touch icon are added by Hub.tsx while the Hub is open, not in index.html, so the public site is not installable as the Hub.

- A workshop group's `facilitator` text is split into people by `facilitatorNames` (hubAgendaSpeakers.ts); facilitator names on a card open the session panel on that speaker; the People link appears only when the loaded directory (or the viewer) has that exact name, so hidden people are never linked. The card is a div with a stretched button so those links are not nested inside a button.

- Startup feedback: `hub_startups` (admin-edited, listed to participants only once named) and `hub_startup_feedback` (one row per startup and person; RLS lets a participant read and write only their own, admins read all). Listing, save/remove and export rules plus the participant notice wording live in `src/lib/hubStartups.ts`; never add a participant-facing read of other people's notes or counts.

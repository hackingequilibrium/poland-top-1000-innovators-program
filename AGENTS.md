# Architecture rules

- Keep the 2026 agenda schedule and speaker-photo lookup in a dedicated data module, separate from page rendering, so session updates do not affect the archived 2025 agenda.
- Keep admin invoice tracking in a separate, admin-only table and component; retain group and per-holder statuses separately so changing invoice type does not lose recorded statuses.
- Export ticket registrations from paginated fresh reads with one row per holder and a shared group reference; sanitize CSV cells so participant input cannot execute spreadsheet formulas.
- Derive university filters from university-ticket holder institutions, normalizing case and whitespace; summaries count matching holders and count each group invoice only once to avoid inflated totals.
- Keep Gala Dinner invitations in an admin-only table; public access must use token-scoped functions, with random invitation tokens in URL fragments and excluded from analytics, so guests cannot browse others' responses.- Shared Gala Dinner RSVP links live in separate admin-only tables (links + replies, one reply per lowercased email); guests submit only via token-checked security-definer functions using `#invite=` in the URL fragment, so personal `#token=` links stay untouched.
- Agenda speaker bio popups read `speakerBios`, derived from the homepage speakers list, so each bio is edited in one place.
- The speaker social image generator (/speaker-card) reads names, roles and photos from `speakerCards` in the homepage speakers list and exports PNGs in the browser, so no speaker data is duplicated and uploaded photos never leave the device.
- Keep /speaker-card-2 as the same generator with its speaker dropdown hidden through a prop, so editing and PNG export stay consistent between versions.
- Speaker image downloads are logged from both generator pages into an admin-only table that visitors can only insert into; log text fields only, never the photo, so uploaded photos still never leave the device.
- The TOP 1000 Hub at /hub uses event-scoped hub_* tables and security-definer RPCs for activation, profile/consent changes and directory reads; reuse agendaDays and locations2026 rather than duplicating the public program, and keep admin management inside the existing admin area.

- Hub "Request to join" lives in the admin-only `hub_join_requests` table (one row per event and lowercased email); visitors submit only through `hub_submit_join_request`, and admins approve or decline through RPCs, so the public form can neither read the participant list nor flood it from one address.
- Hub sign-in, inbox and request screens take the support email, link lifetime, review time and participation options from `src/lib/hubAccess.ts`, so that wording changes in one place.
- Initialize onboarding privacy through `onboardingPrivacy` in the Hub logic module, without changing stored memberships or Profile initialization, so defaults are testable and existing choices remain intact.
- Keep Hub uploads private in `hub-photos` under user UUIDs; store stable object URLs and render one-hour signed links via HubPhoto's session cache, cleared on sign-out, so reloads reuse photos without public storage.

- Scope the light participant workspace theme to `.hub-light` in HubShell and its dialogs; public access screens retain their separate theme so workspace changes do not alter sign-in.

- The Hub agenda is one personal list built by `buildMyAgenda`; workshop group rows are readable only by their assignees (RLS) plus admins, so other groups' details never reach a participant's device.

- Hub profiles are addressed at `/hub/people/:slug` (Hub is mounted at `/hub/*` and derives the People view from the path); slugs, title lines and vCards come from `src/lib/hubContacts.ts`, so links, QR cards and exports stay consistent.
- Saved contacts live in `hub_saved_contacts`, readable and writable only by the saving participant (RLS on `hub_current_person_id()`), so nobody can see who saved them.
- The profile match line comes from `sharedGoalsLine` in `src/lib/hubContacts.ts` (goals both people selected); keep matching rules there so they stay testable and the line disappears when nothing matches.
- A participant's own profile view is built from their loaded `me` record, not the directory response, so it works even when they are hidden from the directory.
- Hub Home derives its before/during/after version, countdown and time labels from pure helpers in `src/lib/hubHome.ts`, fed by the `hub_events` record (dates and timezone) loaded in Hub.tsx; venue time drives phases and sessions, the device clock only the greeting, so behaviour is testable and reusable for other events.
- Home's suggested people come from `suggestPeople` in `src/lib/hubContacts.ts` (complementary goals first, then shared goals), next to the profile match rule, so both stay consistent.
- Hub update types, grouping, time labels, bold markup and in-Hub links live in `src/lib/hubUpdates.ts`, shared by Home's banner and the Updates list.
- "Get ready" steps come from `getReadySteps` (hubHome.ts); visibility counts as done only via `hub_confirm_privacy` after a profile save, so onboarding defaults are not a choice.
- `/hub/agenda|updates|profile` are entry links Hub.tsx turns into views, so updates and emails can link to a Hub screen.
- Hub update types (labels, descriptions, default priority, "General is never important") are defined once in `HUB_UPDATE_CATEGORIES` in `src/lib/hubUpdates.ts`, with icons in `src/components/hub/updateIcons.ts`, so the Hub list and the admin form cannot drift; the database check constraint lists the same ids.
- Speaker emails for a Hub schedule change go through the admin-only `hub-schedule-change-email` function, which claims `speakers_emailed_at` before sending so retries never email twice; who is a session's speaker is decided by `speakerEmailRecipients` in `src/lib/hubUpdates.ts`.
- Manually added Hub participants are validated by `newParticipantProblem` in `src/lib/hub.ts` (name, new valid email, at least one type and day) and created uninvited, so adding by hand never sends email and the rules stay testable.
- Hub Profile reports dirty fields and pending photos to Hub's navigation guard; guard view changes, router navigation, history and unload, and reset the baseline only after a successful save, so leaving cannot silently discard edits.
- Home's "Today/Tomorrow" wording (`relativeDay`), the once-only all-set line (`showAllSetLine`) and the agenda calendar file (`agendaCalendar`) are pure helpers in `src/lib/hubHome.ts`; the all-set line's seen/closed state is a per-person browser flag, not participant data, so it needs no table.
- Hub join-request notices go to `HUB_JOIN_REQUEST_NOTIFY` in `src/lib/hubAccess.ts` via the `hub-join-request-admin` template, sent unawaited after the request is saved, so a failed notice never blocks or duplicates a request.
- The pre-summit evening is a Hub-only day 0 (`PRE_SUMMIT_DAY` in `src/lib/hub.ts`) added by `buildMyAgenda` and `agendaDayNumbers`, not an access day or a public agenda day, so passes, the public program and Home's "Your first day" stay unchanged.
- A Hub update is pinned on Home through `hub_announcements.pinned_until`; `pinnedUpdates` in `src/lib/hubUpdates.ts` decides what is still pinned, and Home excludes pinned ones from the "new update" banner so nothing shows twice.
- Bus departures are single-time rows flagged `transport` in `agendaDays`, shared by the public agenda and the Hub; `sessionStartTimestamp`/`sessionEndTimestamp` accept a single time, and Home's "Your first day" skips transport rows, so shuttle times never replace the opening session.
- Which Hub agenda rows are logistics (buses, breaks, lunch) and their short wording come from `logisticsRow` in `src/lib/hub.ts`; HubAgenda renders those as slim rows, and the public agenda is unaffected.
- Website links to the Hub are plain links to `/hub`; the phone menu is a Radix dialog inside TopNav, shared by homepage and Agenda, so sign-in rules stay in the Hub.
- Hub meeting requests: no direct table access, only `hub_meet_*` RPCs, so "Not now" never reaches the sender.
- Home suggestions: `suggestPeople` scores and `pickSuggestions` rotates (seed = viewer + venue date, offset = refreshes), both pure in `src/lib/hubContacts.ts`; hidden people are owner-only rows in `hub_hidden_suggestions`, so nobody learns they were hidden.

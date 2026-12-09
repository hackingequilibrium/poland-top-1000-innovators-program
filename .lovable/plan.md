# More varied "People to meet" on Hub Home

## What is confirmed today

- Suggestions come from one rule (`suggestPeople`), which ranks by goal match, then speaker status, then whether the person has a photo, then surname. Nothing in it changes between visits, so the same top three always win.
- Only goals are used. Expertise, innovation verticals, city/country and attendance days are already loaded with each profile but ignored.
- Home shows up to three matches before the summit and two during it, each with a green reason line.

## What will change for participants

### 1. Rotate strong matches
- Everyone who is a good match goes into a pool instead of a fixed top three.
- The pool is split into tiers by match strength. Each day a different set is drawn, strongest tier first, so quality stays high but the names change.
- The selection stays the same all day (no reshuffling on every reload) and changes the next venue day.
- Speaker status and having a photo no longer decide who wins; they only break exact ties inside a draw.

### 2. Use more profile signals
Match strength will add up:

| Signal | Weight | Reason line shown |
|---|---|---|
| Complementary goal (e.g. you seek investors, they are an investor) | highest, as today | unchanged wording |
| Shared goal | medium, as today | "You both want to find collaborators" |
| Shared innovation vertical | medium | "Also in Space & Aviation" |
| Shared expertise tag | medium | "Shares your expertise in Strategic management" |
| Same city or country | small | "Also based in Warsaw" |
| Attending on the same days | small, never a reason on its own | not shown |

- Each card shows the single strongest reason, so the three cards will often show different kinds of reasons.
- A person needs at least one goal, vertical or expertise link to be suggested; location and shared days alone are not enough.
- People with no goals set but with expertise or verticals filled in will now get suggestions instead of only the "Tell us what you're looking for" prompt. The prompt stays for profiles with nothing to match on.
- The header note changes from "Based on what you're looking for" to "Based on your profile".

### 3. Let people refresh and hide
- A "Show different people" link next to the section title swaps in the next set from the pool. It cycles through the whole pool before repeating, and is hidden when the pool is no bigger than what is shown.
- Each card gets a small "Hide" (×) control. The person disappears from that participant's suggestions for good and the next match takes the slot, with a short "Undo" message.
- Hiding only affects suggestions on Home. The person stays in People, and they are never told.
- People you have already asked to meet, matched with, or saved are skipped automatically, so slots go to new faces.

## What stays the same
- Number of cards (three before, two during), card design, the dashed "Browse all N people" card when there are too few matches, and the profile match line on a person's own page.
- Only activated, visible participants are ever suggested.

## Build order
1. Scoring and tiers with the new signals and reason lines.
2. Daily rotation and the refresh cycle.
3. Hidden suggestions storage, Hide/Undo on the cards.
4. Home wiring, wording changes, tests, check in the running Hub on phone and desktop.
5. Update the saved Hub Home rules to match (they currently say goals only).

## Technical details
- `src/lib/hubContacts.ts`: `suggestPeople` becomes a pure pool builder returning scored candidates with `reason` and `tier`; new pure `pickSuggestions(pool, { seed, offset, limit, excludeIds })` does a seeded, tier-ordered shuffle. Seed = viewer id + venue date (from the `hub_events` timezone already used by `hubHome.ts`); `offset` is the refresh step. `sharedGoalsLine` on profiles is untouched.
- Expertise tags and city/country are compared case- and whitespace-insensitively; city/country matches on any shared comma-separated part.
- New table `hub_hidden_suggestions` (event, owner person, hidden person, unique pair), readable and writable only by the owner through RLS on `hub_current_person_id()`, same pattern as `hub_saved_contacts`, with grants for signed-in users.
- `HubHome.tsx`: loads hidden ids and the viewer's saved contacts; receives meeting statuses already loaded in `Hub.tsx`; refresh offset kept in `sessionStorage` per day so it survives navigation but resets tomorrow.
- Tests in `hubHome.test.ts`: same seed gives the same picks, a different day gives different picks when the pool is larger than the limit, stronger tiers always fill first, each new signal produces its reason line, location/days alone never qualify, excluded and hidden ids never appear, refresh cycles the full pool before repeating.
- Record the rule in AGENTS.md: suggestion scoring and rotation stay pure in `hubContacts.ts`; hidden suggestions are owner-only rows.

## Optional ideas
- Reserve one slot for a "different kind of person" (not chosen this time).
- Let participants review and un-hide hidden suggestions from Profile.

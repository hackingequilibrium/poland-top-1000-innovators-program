# Speaker bio on hover — Agenda page

## What visitors will see
- Hovering (or keyboard-focusing) a speaker's circle photo or name on the Agenda opens a small card beside it: photo, name, role line, and the bio from their Speakers profile.
- On phones (no hover), tapping the photo opens the same card; tapping elsewhere closes it.
- Speakers without a Speakers profile (no bio) show no card — the photo behaves as today.
- The archived 2025 agenda and the homepage Speakers grid are unchanged.

## Technical details
- Move the `speakers` array (name, role, bio) out of `src/components/top1000/Sections.tsx` into a data module `src/data/speakers.ts`; Sections imports it from there (no visual change).
- Add a lookup `speakerBioFor(name)` matching by exact name after stripping "(proposed)/(tentative)" (same `cleanName` rule the Agenda uses).
- In `src/pages/Agenda.tsx`, wrap each speaker photo + name in the existing shadcn `HoverCard` (hover/focus on desktop) with a `Popover` fallback for touch; card max-width ~320px, bio scrollable if long, dark summit styling.
- Sessions with `hideSpeakers` stay hidden, so no cards there.
- Add a test that every agenda speaker with a Speakers profile resolves to a bio, and an unknown name returns none.
- Check in the preview: hover a Day 1 speaker and see the bio card.

# Admin components
- A participant's workshop group (G1–G4) is `hub_memberships.workshop_group`; ids, labels and badge categories live in `src/lib/hubBadges.ts`, shared by Participants, Badges and ticket views (matched by holder email), so group wording cannot drift.
- Badges are their own admin-only table (`summit_badges_2026`) and top-level admin section; `newBadges` in `src/lib/summitBadges.ts` merges tickets, Hub, speakers and the workshop sheet by `source_keys` and only ever adds people not yet listed, so badge edits (including the badge's own workshop group) are never overwritten and never change tickets or Hub profiles. Removing a badge sets `excluded` instead of deleting, so the person is not offered again.
- The badge generator prints from the admin Badges list: band, group number and QR link rules live in `src/lib/badgeDesign.ts` (QR links use the live site address and the id-suffixed profile slug), artwork in `BadgeArt.tsx` at 384×576 px = 4×6 in, and printing is browser print of an off-screen portal, so badges stay vector and no person data leaves the admin page.
- A line break typed in a badge's organization is kept and printed as the break on the badge (`pre-line` in `BadgeArt.tsx`); the spreadsheet export turns it back into a space, so one cell stays one line.

- Badges refreshes both saved badges and signup candidates every 30 seconds while open and on entry, so the new-person notice stays current without overwriting badge edits.
- Adding a badge by hand clears the list search and filters, so the new badge is always visible and is not added twice.
- Badge date filtering uses immutable `created_at` in America/Los_Angeles, includes the chosen day and later, and feeds the same shown list to export and printing, so newly added badges are separate from older edited badges.

- Blank badge templates are unsaved records built by `blankBadgeTemplates` and rendered through the existing badge artwork/print portal; the unlabelled band is explicit so empty categories on real badges still default to Attendee.

- Gala Dinner seating is its own admin section with admin-only tables (`gala_seating_tables_2026`, `gala_seating_guests_2026`); guests copy name and organization from a badge when added, so seating never edits badges. Move, swap and rector rules live in `src/lib/galaSeating.ts`; a swap is saved as one upsert because seats are unique per table.
- Seating chart and labels print through the badge generator's off-screen portal (`badge-print-root`, pages marked `print-sheet`), each job setting its own US Letter page size.
- Remaining participants follows the chart and VIP list, derived by `remainingParticipants` from active badges excluding VIP badge links and normalized names; paginate long lists so no participants are clipped.

- Hub updates can target `workshop_group` (`any` or G1–G4, read from `hub_memberships.workshop_group`); the audience rule is repeated in `hub_can_view_announcement`, `hub_push_targets`, `hub_email_targets` and `updatesForParticipant`, so change all four together.
- Emailing an update to its audience goes through the admin-only `hub-update-email` function and the `hub-update` template, which claims `hub_announcements.emailed_at` before sending so retries never email twice; recipients are signed-in audience members only.
- Printable workshop group lists (Hub → Workshop assignments) are built by `groupRosters` and `workshopSheets` in `src/lib/workshopLists.ts`: people come from the group number on active badges plus Hub-only participants with a group, not from Hub assignments, so guests without a Hub account are listed; they print through the same off-screen portal as badges.

- Startup feedback is its own top-level admin section (`StartupFeedback.tsx`): fields save on blur, a startup with feedback cannot be deleted (clear its name to hide it), and the export re-reads everything in pages before building the file.

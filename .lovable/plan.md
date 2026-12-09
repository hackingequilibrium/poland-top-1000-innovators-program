# Add Bogdan Klich’s Gala Dinner keynote

## Recommended presentation

Keep **Gala Dinner, 6:45–8:45 PM** as one agenda item and place the keynote beneath it as an indented subpoint at the start:

**Gala Dinner**  
6:45–8:45 PM

- **6:45–7:05 PM — Keynote: Science and Technology Cooperation Between Poland and the United States for a Stronger NATO**  
  Bogdan Klich

The Gala remains a single two-hour block; there will be no separate “Gala Dinner Continues” row.

## Changes

- Add the 20-minute keynote as a nested subpoint of the existing Day 2 Gala Dinner session.
- Display its time, full title and Bogdan Klich’s name and portrait beneath the Gala heading on the public Agenda.
- Show the same nested keynote inside the Gala card in participants’ Hub agendas, rather than creating another top-level session.
- Reuse his existing portrait and homepage biography for the agenda headshot and biography popup.
- Include the keynote in speaker-derived admin tools, with Bogdan Klich correctly classified as a keynote speaker.
- Keep the Gala’s overall time, RSVP forms, invitation wording and return-bus departure unchanged. Adding the session will not send an email automatically.

## Technical details

- Add a dedicated nested-subsession field in `src/data/agenda2026.ts`; do not reuse workshop tracks, which have different Hub assignment behavior.
- Add Bogdan Klich’s existing image to `agendaPhotos` and set the nested session’s type to `keynote` so speaker-email drafts use the correct wording.
- Update the public Agenda, Hub agenda rendering and `confirmedSpeakers` to understand nested subsessions while preserving the parent Gala session.
- Add regression assertions for the unchanged 6:45–8:45 PM Gala block, the 6:45–7:05 PM keynote, its exact title and speaker, and its keynote classification.
- Run the agenda tests and inspect Day 2 on both the public Agenda and a signed-in Hub agenda.

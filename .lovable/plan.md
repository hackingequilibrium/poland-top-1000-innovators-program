# Add Bogdan Klich’s Gala Dinner keynote

## Recommended placement

Schedule the keynote for **7:30–7:50 PM**, 45 minutes into the Gala. Guests will be seated and dinner underway, while the speech will not compete with arrivals or the closing of the evening.

| Time | Agenda item |
| --- | --- |
| 6:45–7:30 PM | Gala Dinner |
| 7:30–7:50 PM | **Keynote: Science and Technology Cooperation Between Poland and the United States for a Stronger NATO** — Bogdan Klich |
| 7:50–8:45 PM | Gala Dinner Continues |

This keeps the Gala within its current 6:45–8:45 PM block rather than extending the evening.

## Changes

- Replace the single Gala Dinner row with the three consecutive rows above on Day 2, Tuesday, December 15.
- Mark the new session explicitly as a **keynote** and list Bogdan Klich as its speaker.
- Reuse his existing portrait and homepage biography, so his agenda headshot, biography popup and speaker-admin entry work without duplicating content.
- Let the shared agenda data update both the public Agenda and participants’ Hub agendas automatically.
- Keep the Gala start/end times, RSVP forms, invitation wording and return-bus departure unchanged. Adding the session will not send an email automatically.

## Technical details

- Update `src/data/agenda2026.ts`, including the `agendaPhotos` mapping needed for Bogdan Klich to appear in speaker-derived tools.
- Set `sessionType: "keynote"` so the existing speaker-email draft correctly describes a keynote rather than a generic presentation.
- Add regression assertions for the keynote’s exact title, 20-minute slot, speaker, type and position between the two Gala segments.
- Run the agenda tests and inspect Day 2 on both the public Agenda and a signed-in Hub agenda.

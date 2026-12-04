# Hotel sold out: switch to Westin SFO alternative

## Framing
Honest and helpful, no alarm: "Our group rate is fully booked — here's where to stay."
- Headline note: "The TOP 1000 group rate at the San Francisco Airport Marriott Waterfront is now fully booked."
- Option 1 (recommended): **The Westin San Francisco Airport** — a short walk from the Marriott Waterfront. "Please check availability and rates directly with the hotel." Button: "View the Westin" → Westin link.
- Option 2: **San Francisco Airport Marriott Waterfront** — "Rooms may still be available at Marriott's standard rates (without the TOP 1000 discount)." Button: "Book at the Marriott" → public Marriott Waterfront page.
- No price for either hotel, no booking deadline.

## Changes
1. **Accommodation & Travel page**
   - Replace intro with the sold-out note and the two options above.
   - Remove the $209 / deadline / group-dates tiles and the group-rate booking link; keep Summit dates.
   - Badge "Official Summit Hotel" → "Fully booked" chip on the Marriott; "Recommended alternative" chip on the Westin.
   - Transportation: "near SFO" wording works for both hotels; keep.
   - "Why stay" list: drop "Access exclusive Summit group rates"; add "Both hotels are a short walk apart, close to fellow attendees".
   - Remove the closing "Reservations close December 4…" line.
2. **Homepage Travel & Stay card**: "Our group rate is fully booked. Stay at the nearby Westin San Francisco Airport, a short walk from the Marriott Waterfront, or book the Marriott at standard rates." Remove "Book by December 4".
3. **Old Get Your Tickets page note**: "Traveling to Silicon Valley? See hotel options near SFO." (link to the page).
4. **Ticket confirmation email**: replace the $209 group-rate paragraph with a short sold-out + Westin/Marriott line linking to the Accommodation & Travel page; redeploy the email function.

## Technical details
- Files: `src/pages/Hotels.tsx`, `src/components/top1000/Sections.tsx` (TravelSection), `src/pages/Tickets.tsx`, `supabase/functions/_shared/transactional-email-templates/ticket-registration-confirmation.tsx`.
- Marriott public URL: https://www.marriott.com/en-us/hotels/sfoap-san-francisco-airport-marriott-waterfront/overview/ (to verify before use).
- No Westin photo for now; keep the existing Marriott photo at top (optional: add a Westin photo if you send one).
- Verify page, homepage card in preview.

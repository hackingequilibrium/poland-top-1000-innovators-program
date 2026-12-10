# Summit card Hub update with preview

## Result
Prepare an in-app Hub update for **Everyone**, with a private preview before publication. No emails will be sent, and participants will not see the draft until you explicitly publish it.

## Update content
**Title:** 4 days to go: make your Summit card ✨

**Message:**

Hi everyone,

The Top 1000 Innovators of Poland in Silicon Valley Summit II kicks off in just 4 days!  
Before we meet, let your network know you'll be there. We made a quick tool to create your own Summit card:

👉 [top1000.polsv.org/my-card](https://top1000.polsv.org/my-card)

It takes about a minute:

1. Add your name and organization
2. Upload your photo (it stays on your device and is never uploaded to us)
3. Pick a headline, like "Meet me at" or "I'm speaking at"
4. Download the PNG and share it on LinkedIn

When you post, please tag Poland in Silicon Valley (PolSV) so we can share it too.  
See you on December 14!

The PolSV team

**Clickable link:** https://top1000.polsv.org/my-card  
**Link label:** Make your Summit card

## Preview and publication
- Add a Preview action to the existing admin Announcements form, displaying the current title, message and clickable link in the participant-facing light Updates style.
- Prepare this announcement as a saved draft, categorized as **General**, normal priority, audience **Everyone in the Hub**. No pinning, expiry or scheduled publication unless requested.
- Preview is private and does not publish the announcement or mark it as read.
- Keep the existing explicit Publish action as the only way to make this update visible to participants.
- Match the latest uploaded reference: normal proportional text, modest spacing between paragraph groups, and four tightly spaced numbered steps with hanging indents. Use the existing Hub font, not a code block or monospace font. Make the URL within the message clickable as well as the separate link below it.

## Technical details
- Reuse the existing `hub_announcements` draft and audience fields; no new tables or email integration.
- Share the update-card rendering between participant Updates and the admin preview so they stay visually consistent; the preview must not trigger read tracking.
- Render detected safe HTTP(S) links as anchors without raw HTML, retaining existing bold-text support.

## Verification
- Check the draft while signed in as an organizer and confirm it remains unpublished.
- Verify the preview on desktop and phone, including full text, normal Hub typography, compact numbered steps and paragraph spacing matching the uploaded reference, and both links to `/my-card`.
- Test safe link handling and confirm previewing does not write read records or send emails.

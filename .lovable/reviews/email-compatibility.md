# Email compatibility check

Rule: sign-in emails must show the event logo and a visible action button, and the Hub must accept the full code the email sends.

- Magic link, signup, invitation, password recovery, email change and reauthentication: read all six templates; replaced SVG with a public PNG and HSL with equivalent literal hex colors. Checked all six deployed previews; images load and all five action buttons render red.
- Hub sign-in, code entry, resend and change-email screens: read HubLogin and hubAccess. Centralized the hosted eight-digit length and corrected validation, labels and input limits. Tested desktop and phone entry, validation and real invalid-code rejection.
- Real authentication: a fresh eight-digit token for a temporary hidden participant opened the Hub and survived reload. The test mailbox is reserved and cannot receive email; verification used its queued token without logging it. The temporary participant was removed.
- Separate admin Hub invitations: read hub-invite and its transactional template. They already use literal hex colors and no SVG image, and remain unchanged.
- Admin sign-in: read Auth.tsx; password-based, so code length does not apply.
- Email sending and background delivery: read send-transactional-email and process-email-queue rendering/delivery paths. They pass the rendered HTML unchanged and require no correction.
- Existing sent emails, examples, access permissions, hosted OTP settings and other participant records remain unchanged.
# Authentication email rules

- Render hosted Auth tokens in Magic link and Confirm signup emails, alongside their secure links; the Hub uses standard email `verifyOtp`, not a separate code store.
- Preserve all six authentication email types in this hook so code sign-in does not break invitations, password recovery or email changes.
- Never log email codes, action links or rendered authentication email bodies; they are credentials.
- Keep code length centralized in hubAccess and aligned with hosted Auth settings; never generate separate codes.
- Use raster logos and literal hex email colors, not SVG or HSL; email clients do not reliably support web formats.
- Authentication emails use dark inline text on an explicitly white body and container, with matching email-client overrides; some clients strip the body background, so pale-on-dark content becomes unreadable.

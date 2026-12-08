# Authentication email rules

- Render hosted Auth tokens in Magic link and Confirm signup emails, alongside their secure links; the Hub uses standard email `verifyOtp`, not a separate code store.
- Preserve all six authentication email types in this hook so code sign-in does not break invitations, password recovery or email changes.
- Never log email codes, action links or rendered authentication email bodies; they are credentials.
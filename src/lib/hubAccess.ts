import { z } from "zod";

// Shared wording for the Hub sign-in, inbox and request-to-join screens.
export const HUB_SUPPORT_EMAIL = "info@polsv.org";
// Organizers emailed when someone submits a Request to join.
export const HUB_JOIN_REQUEST_NOTIFY = ["agata.braja@polsv.org"];
export const HUB_LINK_LIFETIME = "1 hour";
export const HUB_REVIEW_TIME = "24 hours";

// Values match the membership roles an approved request receives.
export const HUB_PARTICIPATION_OPTIONS = [
  { value: "attendee", label: "Summit participant" },
  { value: "speaker", label: "Speaker or workshop leader" },
  { value: "investor", label: "Investor" },
  { value: "mentor", label: "Mentor" },
  { value: "partner", label: "Partner or sponsor" },
  { value: "community guest", label: "Community Day guest" },
] as const;

export const participationLabel = (value: string) =>
  HUB_PARTICIPATION_OPTIONS.find((option) => option.value === value)?.label ?? value;

export const hubEmailSchema = z.string().trim().toLowerCase().email().max(255);
export const HUB_CODE_LENGTH = 8;
export const HUB_CODE_ERROR = `Enter the ${HUB_CODE_LENGTH}-digit code from your email.`;
export const hubCodeSchema = z.string().trim().regex(new RegExp(`^\\d{${HUB_CODE_LENGTH}}$`), HUB_CODE_ERROR);

export const joinRequestSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(200, "Name is too long."),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(255, "Email is too long."),
  organizationTitle: z.string().trim().min(2, "Enter your organization and title.").max(300, "Please keep this under 300 characters."),
  participation: z.enum(
    HUB_PARTICIPATION_OPTIONS.map((option) => option.value) as [string, ...string[]],
    { errorMap: () => ({ message: "Choose how you're taking part." }) },
  ),
});
export type JoinRequestInput = z.infer<typeof joinRequestSchema>;

import { HUB_SUPPORT_EMAIL } from "@/lib/hubAccess";
import type { HubMembership, HubPerson } from "@/lib/hub";

// Wording and rules for the Hub privacy notice, terms of use and the Profile privacy switches.
export const HUB_PRIVACY_CONTACT = HUB_SUPPORT_EMAIL;
export const HUB_PRIVACY_UPDATED = "December 10, 2026";
export const HUB_OPERATOR = "Poland in Silicon Valley Center for Science, Innovation, and Entrepreneurship (PolSV)";

export type LegalSection = { title: string; body: string };

export const HUB_PRIVACY_SECTIONS: LegalSection[] = [
  { title: "Who runs the Hub", body: `${HUB_OPERATOR}, for Top 1000 Summit participants.` },
  { title: "What we hold about you", body: "Your name, email, title, organization, photo and bio from your registration or invitation, plus what you add yourself: goals, expertise and contact preferences." },
  { title: "Startup feedback", body: "Feedback you write for a startup is readable only by the organizers. After the summit they pass it on to that startup’s team together with your name. Other participants never see it, and you can edit or remove it in the Hub." },
  { title: "Notifications", body: "If you allow notifications on a device, we keep that device’s notification address so important updates and meeting requests can reach it. Switching notifications off in Profile, or signing out, removes it. Notifications are delivered through your browser’s own service (Apple, Google, Mozilla or Microsoft)." },
  { title: "Who sees what", body: "Organizers see your full record. Other participants see your profile only if you’re listed in People. Your email and phone are shown on your profile to participants only if you switch sharing on; both start off." },
  { title: "Meeting interest", body: "If you tap “I’d like to meet,” that person sees your name, title and note. “Not now” and withdrawals are never shown to anyone." },
  { title: "How long we keep it", body: "We keep your Hub record until you ask us to delete it. There is no automatic deletion after the summit." },
  { title: "Signing in", body: "We email you a sign-in link or code. Once you sign in, your browser stores a sign-in token so you stay signed in on that device; signing out removes it." },
  { title: "Statistics and cookies", body: "Lovable, which hosts this site, counts basic visit statistics for every visitor: pages visited, where visitors came from, their country, browser, operating system and device type, time on page, page speed and errors. This uses no cookies, stores nothing on your device, doesn’t keep IP addresses and doesn’t identify you. We record clicks for every visitor, unless your browser sends a Global Privacy Control signal. Detailed data is kept for 90 days and daily summaries for a year. Lovable collects this data for us; Lovable’s privacy policy (lovable.dev/privacy) explains how it handles it. Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days. We also use Google Analytics, which sets its own cookies and sends page-visit data to Google, and the site’s fonts are loaded from Google Fonts." },
  { title: "Your choices", body: "Hide your profile, change what you share, download your data or ask us to delete your account at any time in Profile. A deletion request hides you straight away; organizers then remove your record." },
];

export const HUB_TERMS_SECTIONS: LegalSection[] = [
  { title: "Who the Hub is for", body: "The Hub is for approved participants of the Top 1000 Summit. Your access is personal: don’t share your sign-in link or code." },
  { title: "Your profile", body: "Keep your profile truthful and professional. You are responsible for what you add, including your photo and bio." },
  { title: "Other participants’ details", body: "Use the People list and shared contact details only to connect around the summit. Don’t copy the list, send bulk messages or pass details on to others." },
  { title: "Meeting requests", body: "Send requests in good faith and respect a “Not now”. Harassment or repeated unwanted contact is not allowed." },
  { title: "Agenda and updates", body: "Sessions, rooms and times can change. The Hub shows the latest version we have; organizers’ announcements at the venue take priority." },
  { title: "Access", body: "Organizers may suspend or remove access for anyone who breaks these terms or the summit’s participation guidelines." },
];

export type PrivacyKey = "directory" | "shareEmail" | "sharePhone" | "acceptMeet";
export type PrivacyChoices = Record<PrivacyKey, boolean>;

export const HUB_PRIVACY_SETTINGS: { key: PrivacyKey; label: string; hint: string }[] = [
  { key: "directory", label: "Show me in People", hint: "Other participants can find your name, title, photo and goals." },
  { key: "shareEmail", label: "Share my email", hint: "Shown on your profile to participants." },
  { key: "sharePhone", label: "Share my phone", hint: "Shown on your profile to participants." },
  { key: "acceptMeet", label: "Accept meeting interest", hint: "Participants can tell you they’d like to meet." },
];

export const privacyChoices = (membership: Pick<HubMembership, "directory_visible" | "directory_opt_out" | "share_email" | "share_phone" | "accept_meet">): PrivacyChoices => ({
  directory: membership.directory_visible && !membership.directory_opt_out,
  shareEmail: membership.share_email,
  sharePhone: membership.share_phone,
  acceptMeet: membership.accept_meet,
});

/** Entering the Hub needs a name and the ticked privacy notice and terms; returns the message to show, or null. */
export function onboardingProblem(firstName: string, lastName: string, agreed: boolean): string | null {
  if (!firstName.trim() || !lastName.trim()) return "Enter your first and last name.";
  if (!agreed) return "Please confirm you’ve read the Hub privacy notice and the terms of use.";
  return null;
}

/** Everything the Hub holds that the participant can read themselves, as a plain object for "Download my data". */
export function buildMyDataExport(input: {
  person: HubPerson; membership: HubMembership; exportedAt: string;
  meetingRequests: unknown[]; savedContacts: string[]; assignments: unknown[]; startupFeedback?: unknown[];
}) {
  const { person, membership } = input;
  return {
    exported_at: input.exportedAt,
    operator: HUB_OPERATOR,
    contact: HUB_PRIVACY_CONTACT,
    profile: {
      first_name: person.first_name, last_name: person.last_name, email: person.email, phone: person.phone,
      title: person.title, organization: person.affiliation, city_country: person.city_country, bio: person.bio,
      linkedin_url: person.linkedin_url, website: person.website, photo_url: person.photo_url,
      expertise: person.expertise_tags, innovation_verticals: person.verticals, goals: person.objectives,
    },
    participation: {
      roles: membership.roles, access_days: membership.access_days, account_status: membership.account_status,
      invited_at: membership.invited_at, activated_at: membership.activated_at, terms_accepted_at: membership.terms_accepted_at,
    },
    privacy: { ...privacyChoices(membership), deletion_requested_at: membership.deletion_requested_at },
    meeting_requests: input.meetingRequests,
    saved_contact_ids: input.savedContacts,
    workshop_assignments: input.assignments,
    startup_feedback: input.startupFeedback ?? [],
  };
}

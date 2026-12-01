import type { ConfirmedSpeaker, ConfirmedSpeakerSession } from "@/data/agenda2026";
import { locationsByDay, type SummitLocation2026 } from "@/lib/locations2026";

export type SpeakerEmailInput = {
  speaker: ConfirmedSpeaker;
  affiliations: Record<string, string>;
  locations?: SummitLocation2026[];
  moderators?: ReadonlySet<string>;
  includeGala: boolean;
  galaRsvpUrl?: string;
};

export const escapeEmailHtml = (value: string) => value.replace(/[&<>"']/g, (character) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#039;",
}[character] ?? character));

const emailDash = (value: string) => value.replace(/[\u2013\u2014]/g, "-");

const emailText = (value: string) => escapeEmailHtml(emailDash(value));

const topicFromTitle = (title: string) => {
  const trackTitle = emailDash(title).split(" - ").pop() ?? title;
  return trackTitle.replace(/^(Panel|Fireside|Workshop):\s*/i, "");
};

const sessionKind = (session: ConfirmedSpeakerSession, moderator: boolean) => {
  if (session.sessionType) return moderator && session.sessionType === "panel" ? "moderator" : session.sessionType;
  if (/Summit Opening|Opening Ceremony/i.test(session.title)) return "opening";
  if (/Keynote/i.test(session.title)) return "keynote";
  if (/^Fireside:/i.test(session.title)) return "fireside";
  if (/Workshop/i.test(session.title)) return "workshop";
  if (/^Panel:/i.test(session.title)) return moderator ? "moderator" : "panel";
  return moderator ? "moderator" : "presentation";
};

const otherNames = (session: ConfirmedSpeakerSession, recipient: string) =>
  session.participants.filter((name) => name !== recipient);

export function speakerIntroduction(speaker: ConfirmedSpeaker, moderator = false) {
  if (speaker.sessions.length > 1) {
    return "Thank you for contributing to several sessions throughout this year's Summit. Below is an overview of your schedule.";
  }
  const session = speaker.sessions[0];
  if (!session) return "We are delighted to have you join us and look forward to your contributions.";
  const topic = topicFromTitle(session.title);
  switch (sessionKind(session, moderator)) {
    case "opening":
      return "We are honored to have you join us for the opening ceremony and look forward to your welcoming remarks.";
    case "keynote":
      return "We are delighted to have you deliver a keynote at this year's Summit.";
    case "panel":
      return `We are delighted to have you join the panel discussion on ${topic}.`;
    case "fireside": {
      const others = otherNames(session, speaker.name);
      return `We look forward to your fireside conversation${others.length ? ` with ${others.join(" and ")}` : ""}.`;
    }
    case "workshop":
      return `Thank you for leading the workshop on ${topic}. We look forward to having you work directly with our participants.`;
    case "moderator":
      return `Thank you for moderating our discussion on ${topic}.`;
    default:
      return "We look forward to your presentation and having you share your work with our participants.";
  }
}

const startTimeValue = (time: string) => {
  const start = time.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!start) return Number.MAX_SAFE_INTEGER;
  const meridiem = (start[3] ?? time.match(/(AM|PM)/i)?.[1] ?? "AM").toUpperCase();
  let hour = Number(start[1]) % 12;
  if (meridiem === "PM") hour += 12;
  return hour * 60 + Number(start[2]);
};

const sessionHtml = (session: ConfirmedSpeakerSession) =>
  `<strong>${emailText(session.time)} - ${emailText(session.title)}</strong>`;

const locationHtml = (location: SummitLocation2026) => {
  return [
    `Venue: ${emailText(location.venue)}`,
    `Address: ${emailText(location.address)}`,
    location.entrance ? `Entrance: ${emailText(location.entrance)}` : "",
    location.parking ? `Parking: ${emailText(location.parking)}` : "",
  ].filter(Boolean).join("<br>");
};

export function generateSpeakerEmail({
  speaker,
  locations = [],
  moderators = new Set<string>(),
  includeGala,
  galaRsvpUrl,
}: SpeakerEmailInput) {
  const locationMap = locationsByDay(locations);
  const groups = new Map<string, ConfirmedSpeakerSession[]>();
  for (const session of speaker.sessions) {
    groups.set(session.dayId, [...(groups.get(session.dayId) ?? []), session]);
  }
  const sortedGroups = [...groups.entries()].sort(([a], [b]) => Number(a.split("-")[1]) - Number(b.split("-")[1]));
  const schedule = sortedGroups.map(([dayId, sessions]) => {
    const dayNumber = Number(dayId.split("-")[1]);
    const location = locationMap[dayNumber];
    const chronological = [...sessions].sort((a, b) => startTimeValue(a.time) - startTimeValue(b.time));
    const date = location.event_date || chronological[0]?.date || "";
    return `<p><strong>${emailText(date)}</strong></p><p>${chronological.map(sessionHtml).join("<br>")}</p><p>${locationHtml(location)}</p>`;
  }).join("");

  const galaLocation = locationMap[2];
  const gala = includeGala ? `<p><strong>We would also be delighted to have you join us for the Summit Gala Dinner on ${emailText(galaLocation.event_date.replace(/,\s*\d{4}$/, ""))}, at 6:45 PM at the ${emailText(galaLocation.venue.replace(", Stanford University", ""))}, ${emailText(galaLocation.address)}. RSVP by December 7th.</strong></p>${galaRsvpUrl ? `<p><strong>Gala Dinner RSVP: <a href="${escapeEmailHtml(galaRsvpUrl)}">${escapeEmailHtml(galaRsvpUrl)}</a></strong></p>` : ""}` : "";

  const subject = `TOP 1000 Innovators Summit II - Your ${speaker.sessions.length === 1 ? "Session" : "Sessions"} | December 14-17, 2026`;
  const firstName = speaker.name.trim().split(/\s+/)[0] ?? speaker.name;
  const html = `<div><p>Dear ${escapeEmailHtml(firstName)},</p><p>As we approach the second TOP 1000 Innovators of Poland in Silicon Valley Summit, I wanted to share a few details regarding your participation.</p><p>${escapeEmailHtml(speakerIntroduction(speaker, moderators.has(speaker.name)))}</p>${schedule}<p>Full agenda: <a href="https://top1000.polsv.org/agenda">https://top1000.polsv.org/agenda</a></p><p>You are, of course, very welcome to join us for the entire Summit.</p>${gala}<p>We look forward to seeing you!</p><p>Best regards,<br></p></div>`;
  return { subject, html };
}

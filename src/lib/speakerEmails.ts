import type { ConfirmedSpeaker, ConfirmedSpeakerSession } from "@/data/agenda2026";
import { locationsByDay, safeExternalUrl, type SummitLocation2026 } from "@/lib/locations2026";

export type SpeakerEmailInput = {
  speaker: ConfirmedSpeaker;
  affiliations: Record<string, string>;
  locations?: SummitLocation2026[];
  moderators?: ReadonlySet<string>;
  includeGala: boolean;
};

export const escapeEmailHtml = (value: string) => value.replace(/[&<>"']/g, (character) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#039;",
}[character] ?? character));

const topicFromTitle = (title: string) => {
  const trackTitle = title.split(" — ").pop() ?? title;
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
  if (!session) return "We are delighted to welcome you to this year's Summit.";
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

const participantHtml = (name: string, affiliations: Record<string, string>) => {
  const affiliation = affiliations[name];
  return `<strong>${escapeEmailHtml(name)}</strong>${affiliation ? ` — ${escapeEmailHtml(affiliation)}` : ""}`;
};

const sessionHtml = (
  session: ConfirmedSpeakerSession,
  recipient: string,
  affiliations: Record<string, string>,
  moderators: ReadonlySet<string>,
) => {
  const kind = sessionKind(session, moderators.has(recipient));
  const lines = [`<strong>${escapeEmailHtml(session.time)} — ${escapeEmailHtml(session.title)}</strong>`];
  if (kind === "panel" || kind === "moderator") {
    const sessionModerators = session.participants.filter((name) => moderators.has(name));
    const participants = session.participants.filter((name) => name !== recipient && !moderators.has(name));
    if (sessionModerators.length) {
      lines.push(`Moderator: ${sessionModerators.map((name) => participantHtml(name, affiliations)).join("; ")}`);
    }
    if (participants.length) {
      lines.push(`Other participants: ${participants.map((name) => participantHtml(name, affiliations)).join("; ")}`);
    }
  } else if (kind === "fireside") {
    const participants = otherNames(session, recipient);
    if (participants.length) {
      lines.push(`With: ${participants.map((name) => participantHtml(name, affiliations)).join("; ")}`);
    }
  }
  return `<li style="margin:0 0 14px 0">${lines.join("<br>")}</li>`;
};

const locationHtml = (location: SummitLocation2026) => {
  const mapsUrl = safeExternalUrl(location.maps_url);
  const infoUrl = safeExternalUrl(location.info_url);
  const links = [
    mapsUrl ? `<a href="${escapeEmailHtml(mapsUrl)}">Google Maps</a>` : "",
    infoUrl && location.info_label ? `<a href="${escapeEmailHtml(infoUrl)}">${escapeEmailHtml(location.info_label)}</a>` : "",
  ].filter(Boolean).join(" · ");
  return [
    `<strong>Venue:</strong> ${escapeEmailHtml(location.venue)}`,
    `<strong>Address:</strong> ${escapeEmailHtml(location.address)}`,
    location.entrance ? `<strong>Entrance:</strong> ${escapeEmailHtml(location.entrance)}` : "",
    location.parking ? `<strong>Parking:</strong> ${escapeEmailHtml(location.parking)}` : "",
    links,
  ].filter(Boolean).join("<br>");
};

export function generateSpeakerEmail({
  speaker,
  affiliations,
  locations = [],
  moderators = new Set<string>(),
  includeGala,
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
    const day = chronological[0]?.day ?? `Day ${dayNumber}`;
    return `<section style="margin:0 0 24px 0"><h3 style="margin:0 0 8px 0">${escapeEmailHtml(`${day} · ${date}`)}</h3><p style="margin:0 0 14px 0">${locationHtml(location)}</p><ul style="margin:0;padding-left:22px">${chronological.map((session) => sessionHtml(session, speaker.name, affiliations, moderators)).join("")}</ul></section>`;
  }).join("");

  const galaLocation = locationMap[2];
  const gala = includeGala ? `<section style="margin:0 0 24px 0"><h3 style="margin:0 0 8px 0">Summit Gala Dinner</h3><p style="margin:0">We would also be delighted to have you join us for the Summit Gala Dinner.</p><p style="margin:12px 0 0 0"><strong>Date:</strong> Tuesday, December 15, 2026<br><strong>Networking Reception:</strong> 6:00–6:45 PM<br><strong>Gala Dinner:</strong> 6:45–8:45 PM<br><strong>Venue:</strong> ${escapeEmailHtml(galaLocation.venue.replace(", Stanford University", ""))}<br><strong>Address:</strong> ${escapeEmailHtml(galaLocation.address)}</p><p style="margin:12px 0 0 0">Please let us know if you will be able to join us for dinner.</p></section>` : "";

  const subject = `TOP 1000 Innovators Summit II – Your ${speaker.sessions.length === 1 ? "Session" : "Sessions"} | December 14–17, 2026`;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.55;color:#172033"><p>Dear ${escapeEmailHtml(speaker.name)},</p><p>We are delighted to welcome you to <strong>TOP 1000 Innovators of Poland in Silicon Valley – Summit II</strong>, taking place December 14–17, 2026.</p><p>${escapeEmailHtml(speakerIntroduction(speaker, moderators.has(speaker.name)))}</p><p>Below you will find your session details.</p>${schedule}${gala}<p>Warm regards,<br><strong>TOP 1000 Summit Team</strong><br>PolSV</p></div>`;
  return { subject, html };
}

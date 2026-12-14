import type { HubAgendaItem } from "./hub";

export const cleanAgendaName = (name: string) => name.replace(/\s*\((proposed|tentative)\)$/i, "").trim();

/** A group's facilitator text holds one or more people: "A, B", "A and B", "A, with B". */
export const facilitatorNames = (text: string) => text.split(/\s*,\s*|\s+(?:and|with)\s+/i).map(name => name.replace(/^(?:and|with)\s+/i, "").trim()).filter(Boolean);

/** "G1" or "1" → "1"; empty when the key carries no number. */
export const groupNumber = (groupKey: string) => groupKey.replace(/\D/g, "");

/** Workshops are a participant's group, a track, or a session marked as a workshop. */
export const isWorkshopItem = (item: HubAgendaItem) => Boolean(item.group || item.track || item.session.sessionType === "workshop");

/** Only names from this participant's own agenda item, never other workshop tracks. */
export function agendaItemSpeakers(item: HubAgendaItem) {
  if (item.assignmentPending) return [];
  const names = item.group ? facilitatorNames(item.group.facilitator)
    : item.track ? item.track.details ?? []
    : item.session.hideSpeakers ? [] : item.session.details;
  const nested = item.group || item.track ? [] : (item.session.subSessions ?? []).flatMap(session => session.details);
  return [...new Set([...names, ...nested].map(cleanAgendaName).filter(Boolean))];
}

/** Every session on this participant's own agenda where the person speaks or facilitates, in agenda order. */
export const speakerSessions = (items: HubAgendaItem[], name: string) => items.filter(item => agendaItemSpeakers(item).includes(name));

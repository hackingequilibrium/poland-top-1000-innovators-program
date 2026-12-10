import type { HubAgendaItem } from "./hub";

export const cleanAgendaName = (name: string) => name.replace(/\s*\((proposed|tentative)\)$/i, "").trim();

/** Only names from this participant's own agenda item, never other workshop tracks. */
export function agendaItemSpeakers(item: HubAgendaItem) {
  if (item.assignmentPending) return [];
  const names = item.group ? (item.group.facilitator ? [item.group.facilitator] : [])
    : item.track ? item.track.details ?? []
    : item.session.hideSpeakers ? [] : item.session.details;
  const nested = item.group || item.track ? [] : (item.session.subSessions ?? []).flatMap(session => session.details);
  return [...new Set([...names, ...nested].map(cleanAgendaName).filter(Boolean))];
}

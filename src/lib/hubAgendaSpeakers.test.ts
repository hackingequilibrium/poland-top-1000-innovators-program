import test from "node:test";
import assert from "node:assert/strict";
import { speakerSessions, isWorkshopItem, facilitatorNames, groupNumber, agendaItemSpeakers } from "./hubAgendaSpeakers";
import type { HubAgendaItem } from "./hub";
const base = { session: { details: ["Piotr D. Moncarz", "Maria Kaszyńska"], subSessions: [{ details: ["Bogdan Klich", "Piotr D. Moncarz"] }] } } as HubAgendaItem;
test("session speakers include all names and nested keynote speakers once", () => {
  assert.deepEqual(agendaItemSpeakers(base), ["Piotr D. Moncarz", "Maria Kaszyńska", "Bogdan Klich"]);
});
test("an assigned workshop shows only its facilitator, not other tracks", () => {
  assert.deepEqual(agendaItemSpeakers({ ...base, group: { facilitator: "Nico Fara" } as HubAgendaItem["group"] }), ["Nico Fara"]);
  assert.deepEqual(agendaItemSpeakers({ ...base, track: { title: "Workshop", details: ["Hamid Farzaneh", "Patrick Consorti"] } }), ["Hamid Farzaneh", "Patrick Consorti"]);
  assert.deepEqual(agendaItemSpeakers({ ...base, assignmentPending: true }), []);
});

test("several facilitators are listed as separate people", () => {
  assert.deepEqual(facilitatorNames("Hamid Farzaneh, Anna Timofiejczuk"), ["Hamid Farzaneh", "Anna Timofiejczuk"]);
  assert.deepEqual(facilitatorNames("Nico Fara, with Agata Braja and Sunil Maulik"), ["Nico Fara", "Agata Braja", "Sunil Maulik"]);
  assert.deepEqual(facilitatorNames(""), []);
  assert.deepEqual(agendaItemSpeakers({ ...base, group: { facilitator: "Nico Fara, Agata Braja" } as HubAgendaItem["group"] }), ["Nico Fara", "Agata Braja"]);
});

test("the group label shows the group number", () => {
  assert.equal(groupNumber("G1"), "1");
  assert.equal(groupNumber("3"), "3");
  assert.equal(groupNumber("TTO"), "");
});

test("groups, tracks and workshop sessions count as workshops, plenaries do not", () => {
  assert.equal(isWorkshopItem({ ...base, group: { facilitator: "Nico Fara" } as HubAgendaItem["group"] }), true);
  assert.equal(isWorkshopItem({ session: { sessionType: "workshop", details: [] } } as unknown as HubAgendaItem), true);
  assert.equal(isWorkshopItem(base), false);
});

test("a speaker's sessions cover plenaries, nested keynotes and workshops on the viewer's agenda only", () => {
  const workshop = { session: { details: [] }, group: { facilitator: "Nico Fara, Bogdan Klich" } } as unknown as HubAgendaItem;
  const other = { session: { details: ["Esther Wojcicki"] } } as unknown as HubAgendaItem;
  assert.deepEqual(speakerSessions([base, other, workshop], "Bogdan Klich"), [base, workshop]);
  assert.deepEqual(speakerSessions([base, other, workshop], "Someone Else"), []);
});

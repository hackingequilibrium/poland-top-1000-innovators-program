import test from "node:test";
import assert from "node:assert/strict";
import { agendaItemSpeakers } from "./hubAgendaSpeakers";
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

import test from "node:test";
import assert from "node:assert/strict";
import { badgeProblem, filterBadges, hubCandidates, nameKey, newBadges, sheetCandidates, speakerCandidates, ticketCandidates, type SummitBadge } from "./summitBadges";

const hub = (id: string, first: string, last: string, email: string | null, roles: string[], group: string | null = null, extra: { status?: string; speaker_id?: string; affiliation?: string } = {}) => ({
  person: { id, first_name: first, last_name: last, email, title: "Professor", affiliation: extra.affiliation ?? "AGH", speaker_id: extra.speaker_id ?? null },
  membership: { roles, account_status: extra.status ?? "pending", workshop_group: group },
});
const ticket = (...holders: { full_name: string; email?: string; organization?: string; position?: string }[]) => ({ holders: holders.map((holder) => ({ organization: "Ticket Org", position: "Ticket title", ...holder })) });

test("a person with a ticket, a Hub record and a speaker entry gets one badge listing all three", () => {
  const badges = newBadges([
    ...hubCandidates([hub("p1", "Anna", "Nowak", "anna@agh.pl", ["attendee", "speaker"], "G2", { speaker_id: "anna-nowak" })]),
    ...ticketCandidates([ticket({ full_name: "Anna Nowak", email: "Anna@AGH.pl" })]),
    ...speakerCandidates([{ id: "anna-nowak", name: "Anna M. Nowak", role: "Rector, AGH" }]),
  ], []);
  assert.equal(badges.length, 1);
  assert.deepEqual(badges[0].sources, ["hub", "ticket", "speaker"]);
  assert.equal(badges[0].organization, "AGH");
  assert.equal(badges[0].badge_type, "Speaker");
  assert.equal(badges[0].workshop_group, "G2");
});

test("a ticket under an assistant's email still merges with the same person by name", () => {
  const badges = newBadges([...speakerCandidates([{ id: "bogdan-klich", name: "Bogdan Klich", role: "Head of Mission" }]), ...ticketCandidates([ticket({ full_name: "Bogdan Klich", email: "assistant@msz.gov.pl" })])], []);
  assert.equal(badges.length, 1);
  assert.deepEqual(badges[0].sources, ["ticket", "speaker"]);
  assert.equal(badges[0].badge_type, "Speaker");
});

test("a misspelled ticket name takes the speaker list's spelling", () => {
  const badges = newBadges([...ticketCandidates([ticket({ full_name: "Bodgan Klich", email: "assistant@msz.gov.pl" })]), ...speakerCandidates([{ id: "bogdan-klich", name: "Bogdan Klich", role: "Head of Mission" }])], []);
  assert.deepEqual(badges.map((badge) => [badge.first_name, badge.organization, badge.sources.join("+")]), [["Bogdan", "Ticket Org", "ticket+speaker"]]);
});

test("two different people registered with one shared email get separate badges", () => {
  const badges = newBadges([
    ...hubCandidates([hub("p1", "Mateusz", "Szpak", "office@gov.pl", ["attendee"])]),
    ...ticketCandidates([ticket({ full_name: "Michał Jaros", email: "office@gov.pl" }, { full_name: "Prof. Mateusz Szpak", email: "office@gov.pl" })]),
    ...speakerCandidates([{ id: "michal-jaros", name: "Michał Jaros", role: "Secretary of State" }]),
  ], []);
  assert.deepEqual(badges.map((badge) => [badge.last_name, badge.sources.join("+")]), [["Jaros", "ticket+speaker"], ["Szpak", "hub+ticket"]]);
});

test("people on the workshop sheet without a ticket or Hub record get a badge with their group", () => {
  const badges = newBadges(sheetCandidates(), []);
  assert.equal(badges.length, 10);
  assert.equal(badges.find((badge) => badge.last_name === "Danko")?.workshop_group, "G4");
});

test("placeholder ticket holders and deactivated Hub people get no badge", () => {
  const badges = newBadges([...ticketCandidates([ticket({ full_name: "Xx" }, { full_name: "TBD TBD" })]), ...hubCandidates([hub("p9", "Gone", "Person", "gone@x.com", ["attendee"], null, { status: "deactivated" })])], []);
  assert.deepEqual(badges, []);
});

test("someone already on the list is not added again, even after their badge was edited", () => {
  const first = newBadges(hubCandidates([hub("p1", "Mary", "Forrest", "mary@polsv.org", ["organizer"], null, { affiliation: "Poland in Silicon Valley Center for Science, Innovation, and Entrepreneurship" })]), []);
  const saved = [{ ...first[0], organization: "PolSV", first_name: "M." }];
  const again = newBadges([...hubCandidates([hub("p1", "Mary", "Forrest", "mary@polsv.org", ["organizer"]), hub("p2", "New", "Person", "new@x.com", ["attendee"])]), ...ticketCandidates([ticket({ full_name: "Mary Forrest", email: "mary@polsv.org" })])], saved);
  assert.deepEqual(again.map((badge) => badge.last_name), ["Person"]);
});

test("names match whatever the accents, case or middle initials", () => {
  assert.equal(nameKey("Łukasz  PUŚLECKI"), nameKey("Lukasz Puslecki"));
  assert.equal(nameKey("Piotr D. Moncarz"), nameKey("Piotr Moncarz"));
  assert.equal(nameKey("Kaszyńska Maria"), nameKey("Maria Kaszynska"));
  assert.equal(nameKey("Prof. Jarosław Górniak"), nameKey("Jaroslaw Gorniak"));
  assert.equal(nameKey("Artur Chmielewski"), nameKey("Art B. Chmielewski"));
});

test("badges filter by group, category, source and accent-free search", () => {
  const badge = (first: string, last: string, type: string, group: string | null, sources: string[]): SummitBadge => ({ id: last, first_name: first, last_name: last, organization: "AGH", title: "", badge_type: type, workshop_group: group, email: "", sources, source_keys: [], excluded: false, edited_at: null });
  const rows = [badge("Łukasz", "Puślecki", "Attendee", "G4", ["ticket"]), badge("Anna", "Baud", "Speaker", null, ["speaker"])];
  assert.deepEqual(filterBadges(rows, "", "G4", "all").map((row) => row.last_name), ["Puślecki"]);
  assert.deepEqual(filterBadges(rows, "", "none", "all").map((row) => row.last_name), ["Baud"]);
  assert.deepEqual(filterBadges(rows, "", "all", "Speaker").map((row) => row.last_name), ["Baud"]);
  assert.deepEqual(filterBadges(rows, "", "all", "all", "ticket").map((row) => row.last_name), ["Puślecki"]);
  assert.deepEqual(filterBadges(rows, "puslecki", "all", "all").map((row) => row.last_name), ["Puślecki"]);
});

test("a badge needs a name and a category", () => {
  assert.equal(badgeProblem({ first_name: " ", last_name: "", badge_type: "Attendee" }), "Add a name for this badge.");
  assert.equal(badgeProblem({ first_name: "Anna", last_name: "", badge_type: " " }), "Add a category for this badge.");
  assert.equal(badgeProblem({ first_name: "Anna", last_name: "Baud", badge_type: "VIP" }), "");
});

test("added-on-or-after includes the selected Pacific day and later, not older badges edited today", () => {
  const badge = (id: string, created_at: string): SummitBadge => ({ id, first_name: id, last_name: "Guest", organization: "", title: "", badge_type: "Attendee", workshop_group: null, email: "", sources: ["manual"], source_keys: [], excluded: false, edited_at: "2026-12-13T18:00:00Z", created_at });
  const rows = [badge("old", "2026-12-13T07:59:59Z"), badge("today", "2026-12-13T08:00:00Z"), badge("later", "2026-12-14T08:00:00Z")];
  assert.deepEqual(filterBadges(rows, "", "all", "all", "all", "2026-12-13").map((row) => row.id), ["today", "later"]);
  assert.equal(filterBadges(rows, "", "all", "all").length, 3);
  assert.deepEqual(filterBadges(rows, "today", "all", "Attendee", "manual", "2026-12-13").map((row) => row.id), ["today"]);
});

 test("a newly registered ticket holder is offered until their badge is added", () => {
  const candidates = ticketCandidates([ticket({ full_name: "New Guest", email: "new@example.org" })]);
  const missing = newBadges(candidates, []);
  assert.equal(missing.length, 1);
  assert.equal(missing[0].last_name, "Guest");
  assert.deepEqual(newBadges(candidates, missing), []);
});

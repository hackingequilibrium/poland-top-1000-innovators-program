/// <reference types="node" />
import { test } from "node:test";
import assert from "node:assert/strict";
import { newParticipantProblem, nextRoles, buildMyAgenda, canAccessSession, isHubDirectoryVisible, logisticsRow, currentOrNextDay, nextAgendaItem, onboardingPrivacy, profileCompleteness, sessionEndTimestamp, sessionStartTimestamp, type HubAssignment, type HubProfile, type HubWorkshopBlock, type HubWorkshopGroup } from "./hub";
import { assignmentCsvRows, participantCsvRows } from "./hubCsv";
import { HUB_REVIEW_TIME } from "./hubAccess";

const profile = (roles: string[], access_days: number[]): HubProfile => ({
  person: { id: "person-1", first_name: "Ada", last_name: "Lovelace", title: "Researcher", affiliation: "Example University", photo_url: "", bio: "", linkedin_url: "" } as HubProfile["person"],
  membership: { id: "membership-1", person_id: "person-1", roles, access_days } as HubProfile["membership"],
});

test("Community guests with Day 4 access cannot see restricted TTO or investor sessions", () => {
  const items = buildMyAgenda(profile(["community guest"], [4]), [], [], []);
  assert.ok(items.length > 0);
  assert.ok(items.every((item) => item.dayNumber === 4));
  assert.equal(items.some((item) => item.session.title.includes("TTO")), false);
  assert.equal(items.some((item) => item.session.title === "Investor Meeting Requests & Closing Remarks"), false);
});

test("Organizers retain access to restricted Community Day sessions", () => {
  const dayFour = buildMyAgenda(profile(["organizer"], [4]), [], [], []);
  assert.ok(dayFour.some((item) => item.session.title.includes("TTO")));
});

test("Workshop assignments replace the generic block with the assigned group", () => {
  const blocks = [{ id: "block-2a", block_key: "D2-WORKSHOP-2A" }] as HubWorkshopBlock[];
  const groups = [{ id: "group-b", block_id: "block-2a", title: "Commercialization: From Technology to Market Opportunity" }] as HubWorkshopGroup[];
  const assignments = [{ id: "assignment-1", block_id: "block-2a", group_id: "group-b" }] as HubAssignment[];
  const items = buildMyAgenda(profile(["attendee"], [2]), assignments, groups, blocks);
  const assigned = items.find((item) => item.key === "assignment-1");
  assert.equal(assigned?.group?.title, "Commercialization: From Technology to Market Opportunity");
  assert.equal(assigned?.assignmentPending, undefined);
  assert.equal(items.find((item) => item.blockKey === "D2-WORKSHOP-2B")?.assignmentPending, true);
});

test("Agenda parsing handles an AM start and PM end without shifting lunch", () => {
  const timestamp = sessionStartTimestamp(1, "11:55 AM–1:00 PM");
  assert.equal(new Date(timestamp!).toISOString(), "2026-12-14T19:55:00.000Z");
  assert.equal(new Date(sessionStartTimestamp(2, "12:10–1:05 PM")!).toISOString(), "2026-12-15T20:10:00.000Z");
});

test("Current day selection uses venue-local summit dates and authorized days", () => {
  assert.equal(currentOrNextDay([2, 4], new Date("2026-12-08T12:00:00Z").getTime()), 2);
  assert.equal(currentOrNextDay([2, 4], new Date("2026-12-17T18:00:00Z").getTime()), 4);
});

test("Next session ignores sessions that have already ended", () => {
  const items = buildMyAgenda(profile(["attendee"], [1]), [], [], []);
  const next = nextAgendaItem(items, new Date("2026-12-14T18:05:00Z").getTime());
  assert.equal(next?.session.title, "AI Instead of Humboldt: The University of the Future");
});

test("Profile completeness measures the five recommended professional fields", () => {
  assert.equal(profileCompleteness(profile(["attendee"], [1]).person), 40);
});

test("Participant CSV preserves quoted content and rejects duplicate normalized emails", () => {
  const rows = participantCsvRows('email,name,affiliation,roles,attendance_days\nada@example.com,"Ada Lovelace","Example, Inc.",speaker;investor,1;2\nADA@example.com,Duplicate,Other,attendee,4');
  assert.equal(rows[0].affiliation, "Example, Inc.");
  assert.deepEqual(rows[0].roles, ["speaker", "investor"]);
  assert.deepEqual(rows[0].access_days, [1, 2]);
  assert.equal(rows[0].error, undefined);
  assert.equal(rows[1].error, "Duplicate email in this file.");
});

test("Participant CSV rejects invalid emails, roles and attendance days", () => {
  const rows = participantCsvRows("email,name,roles,attendance_days\nnot-an-email,Ada,attendee,1\nada@example.com,Ada,admin,9");
  assert.equal(rows[0].error, "A valid email is required.");
  assert.equal(rows[1].error, "One or more roles are not recognized.");
});

test("Assignment CSV validates required fields and duplicate block assignments", () => {
  const rows = assignmentCsvRows("email,block_id,group_id\nada@example.com,D2-WORKSHOP-2A,B\nada@example.com,D2-WORKSHOP-2A,C\nada@example.com,D2-WORKSHOP-2B,");
  assert.equal(rows[0].error, undefined);
  assert.equal(rows[1].error, "Duplicate assignment in this file.");
  assert.equal(rows[2].error, "Email, block and group are required.");
});

test("Restricted session rule never blocks ordinary plenaries for community guests", () => {
  const items = buildMyAgenda(profile(["community guest"], [4]), [], [], []);
  const opening = items.find((item) => item.session.title === "Fireside: Crossing the AI Frontier");
  assert.ok(opening);
  assert.equal(canAccessSession(opening.session, ["community guest"]), true);
});

test("Join requests promise an email decision within 24 hours", () => {
  assert.equal(HUB_REVIEW_TIME, "24 hours");
});

test("New participant onboarding pre-checks directory visibility", () => {
  assert.equal(onboardingPrivacy({ directory_opt_out: false }).directory, true);
});

test("Onboarding keeps email and phone sharing off by default", () => {
  const defaults = onboardingPrivacy({ directory_opt_out: false });
  assert.equal(defaults.shareEmail, false);
  assert.equal(defaults.sharePhone, false);
});

test("Onboarding preserves an explicit directory opt-out", () => {
  assert.equal(onboardingPrivacy({ directory_opt_out: true }).directory, false);
});

test("An invited published speaker stays hidden until they accept and complete onboarding", () => {
  const speaker = profile(["speaker"], [1, 2, 3, 4]);
  speaker.person.public_speaker = true;
  speaker.membership.invitation_status = "sent";
  speaker.membership.account_status = "pending";
  speaker.membership.directory_visible = true;
  speaker.membership.directory_opt_out = false;
  speaker.membership.terms_accepted_at = null;
  assert.equal(isHubDirectoryVisible(speaker), false);
  speaker.membership.account_status = "activated";
  speaker.membership.terms_accepted_at = "2026-12-08T20:00:00Z";
  assert.equal(isHubDirectoryVisible(speaker), true);
});

test("Accepting an invitation without completing onboarding does not publish a profile", () => {
  const attendee = profile(["attendee"], [1]);
  attendee.membership.account_status = "activated";
  attendee.membership.directory_visible = true;
  attendee.membership.directory_opt_out = false;
  attendee.membership.terms_accepted_at = null;
  assert.equal(isHubDirectoryVisible(attendee), false);
});

test("An activated participant's explicit directory opt-out still hides them", () => {
  const speaker = profile(["speaker"], [1]);
  speaker.person.public_speaker = true;
  speaker.membership.account_status = "activated";
  speaker.membership.terms_accepted_at = "2026-12-08T20:00:00Z";
  speaker.membership.directory_visible = false;
  speaker.membership.directory_opt_out = true;
  assert.equal(isHubDirectoryVisible(speaker), false);
});

test("A workshop block never exposes other groups: unassigned people get one pending slot", () => {
  const items = buildMyAgenda(profile(["attendee"], [1, 2, 3]), [], [], []);
  const workshops = items.filter((item) => item.blockKey);
  assert.equal(workshops.length, 7);
  assert.ok(workshops.every((item) => item.assignmentPending && !item.group && !item.track));
});

test("An assigned participant sees only their own group in that block", () => {
  const blocks = [{ id: "block-2a", block_key: "D2-WORKSHOP-2A" }] as HubWorkshopBlock[];
  const groups = [{ id: "group-b", block_id: "block-2a", title: "Group B" }] as HubWorkshopGroup[];
  const assignments = [{ id: "assignment-1", block_id: "block-2a", group_id: "group-b" }] as HubAssignment[];
  const inBlock = buildMyAgenda(profile(["attendee"], [2]), assignments, groups, blocks).filter((item) => item.blockKey === "D2-WORKSHOP-2A");
  assert.equal(inBlock.length, 1);
  assert.equal(inBlock[0].group?.title, "Group B");
});

test("A Community Day guest sees only 17 December", () => {
  const items = buildMyAgenda(profile(["community guest"], [4]), [], [], []);
  assert.ok(items.length > 0);
  assert.ok(items.every((item) => item.day.date.includes("December 17")));
});

test("Speakers and workshop leaders get their role marked on their own sessions", () => {
  const nico = profile(["speaker"], [1]);
  nico.person.first_name = "Nico"; nico.person.last_name = "Fara";
  const led = buildMyAgenda(nico, [], [], []).filter((item) => item.blockKey === "D1-WORKSHOP-1A");
  assert.equal(led.length, 1);
  assert.equal(led[0].role, "facilitating");
  assert.equal(led[0].track?.title, "Commercialization: From Technology to Market Opportunity");
  const piotr = profile(["speaker"], [1]);
  piotr.person.first_name = "Piotr D."; piotr.person.last_name = "Moncarz";
  assert.equal(buildMyAgenda(piotr, [], [], []).find((item) => item.session.title === "Summit Opening")?.role, "speaking");
  assert.ok(buildMyAgenda(profile(["attendee"], [1]), [], [], []).every((item) => item.role === null));
});

test("participant types can be combined, and nobody is left without one", () => {
  assert.deepEqual(nextRoles(["attendee"], "speaker", true), ["attendee", "speaker"]);
  assert.equal(nextRoles(["attendee", "speaker"], "speaker", true), null);
  assert.deepEqual(nextRoles(["attendee", "speaker"], "attendee", false), ["speaker"]);
  assert.equal(nextRoles(["organizer"], "organizer", false), null);
  assert.equal(nextRoles(["organizer"], "mentor", false), null);
});

test("a person added by hand needs a name, a new valid email, a type and a day", () => {
  const ok = { firstName: "Anna", lastName: "Nowak", email: "Anna@Example.com", roles: ["attendee"], days: [1] };
  assert.equal(newParticipantProblem(ok, ["other@example.com"]), null);
  assert.equal(newParticipantProblem(ok, ["anna@example.com "]), "Someone with this email is already in the Hub.");
  assert.equal(newParticipantProblem({ ...ok, lastName: " " }, []), "First and last name are required.");
  assert.equal(newParticipantProblem({ ...ok, email: "anna" }, []), "Enter a valid email address.");
  assert.equal(newParticipantProblem({ ...ok, roles: [] }, []), "Choose at least one type.");
  assert.equal(newParticipantProblem({ ...ok, days: [] }, []), "Choose at least one access day.");
});

test("The Sunday welcome reception opens the agenda of main-day participants, not of Community Day-only guests", () => {
  const items = buildMyAgenda(profile(["attendee"], [1, 2]), [], [], []);
  assert.equal(items[0].dayNumber, 0);
  assert.equal(items[0].session.time, "5:30–7:00 PM");
  assert.equal(items[0].day.date, "Sunday, December 13");
  assert.equal(sessionStartTimestamp(0, items[0].session.time), Date.parse("2026-12-13T17:30:00-08:00"));
  assert.ok(buildMyAgenda(profile(["community guest"], [4]), [], [], []).every((item) => item.dayNumber === 4));
});

test("Each summit day starts and ends with its bus departure", () => {
  const times = (dayNumber: number) => buildMyAgenda(profile(["attendee"], [1, 2, 3, 4]), [], [], []).filter((item) => item.dayNumber === dayNumber && item.session.transport).map((item) => item.session.time);
  assert.deepEqual(times(1), ["7:30 AM", "5:30 PM"]);
  assert.deepEqual(times(2), ["7:30 AM", "8:30 PM"]);
  assert.deepEqual(times(3), ["7:15 AM", "5:00 PM"]);
  assert.deepEqual(times(4), ["7:30 AM", "6:00 PM"]);
  assert.equal(sessionStartTimestamp(3, "7:15 AM"), Date.parse("2026-12-16T07:15:00-08:00"));
  assert.equal(sessionEndTimestamp(2, "8:30 PM"), Date.parse("2026-12-15T20:30:00-08:00"));
});

test("Buses, breaks and lunch are logistics rows; sessions are not", () => {
  assert.deepEqual(logisticsRow({ time: "7:30 AM", title: "Bus departs San Francisco Airport Marriott Waterfront for UCSF", details: [], transport: true }), { kind: "bus", title: "Bus to UCSF", detail: "from San Francisco Airport Marriott Waterfront" });
  assert.deepEqual(logisticsRow({ time: "10:10–10:30 AM", title: "Coffee Break", details: [] }), { kind: "break", title: "Coffee Break", detail: "until 10:30 AM" });
  assert.equal(logisticsRow({ time: "11:55 AM–1:00 PM", title: "Networking Lunch", details: [] })?.kind, "lunch");
  assert.equal(logisticsRow({ time: "2:25–2:40 PM", title: "Break at the Poster Boards", details: [] })?.kind, "break");
  assert.equal(logisticsRow({ time: "8:00–9:00 AM", title: "Registration and Networking", details: [] }), null);
  assert.equal(logisticsRow({ time: "2:45–4:00 PM", title: "Breakout: PolSV Session with the Polish TTOs", details: [] }), null);
});

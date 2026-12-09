import test from "node:test";
import assert from "node:assert/strict";
import { buildVCard, findPersonBySlug, personSlug, sharedGoalsLine, titleLine } from "./hubContacts";

const person = (id: string, first_name: string, last_name: string) => ({
  id, first_name, last_name, title: "Program Manager", affiliation: "Poland in Silicon Valley Center",
  email: null as string | null, phone: null as string | null, linkedin_url: "", website: "", city_country: "",
});

test("profile addresses are readable and survive Polish letters", () => {
  const baran = person("aaaa1111", "Agnieszka", "Baran");
  const kamil = person("bbbb2222", "Kamil", "Dąbrowski");
  const lukasz = person("cccc3333", "Łukasz", "Żółć");
  const all = [baran, kamil, lukasz];
  assert.equal(personSlug(baran, all), "agnieszka-baran");
  assert.equal(personSlug(kamil, all), "kamil-dabrowski");
  assert.equal(personSlug(lukasz, all), "lukasz-zolc");
  assert.equal(findPersonBySlug(all, "kamil-dabrowski"), kamil);
  assert.equal(findPersonBySlug(all, "nobody-here"), null);
});

test("namesakes each keep their own profile address", () => {
  const first = person("aaaa1111", "Jan", "Kowalski");
  const second = person("bbbb2222", "Jan", "Kowalski");
  const all = [first, second];
  assert.notEqual(personSlug(first, all), personSlug(second, all));
  assert.equal(findPersonBySlug(all, personSlug(second, all)), second);
});

test("title and organization are shown exactly as entered", () => {
  assert.equal(titleLine({ title: "Program Manager", affiliation: "Poland in Silicon Valley Center" }), "Program Manager, Poland in Silicon Valley Center");
  assert.equal(titleLine({ title: "", affiliation: "Military University of Technology" }), "Military University of Technology");
  assert.equal(titleLine({ title: "", affiliation: "" }), "");
});

test("a contact card includes email and phone only when the person shared them", () => {
  const hidden = buildVCard(person("aaaa1111", "Agnieszka", "Baran"));
  assert.ok(!hidden.includes("EMAIL"));
  assert.ok(!hidden.includes("TEL"));
  const shared = buildVCard({ ...person("aaaa1111", "Agnieszka", "Baran"), email: "a@example.org", phone: "+1 555 0100" });
  assert.ok(shared.includes("EMAIL;TYPE=INTERNET:a@example.org"));
  assert.ok(shared.includes("TEL;TYPE=CELL:+1 555 0100"));
});

test("a contact card escapes separators and ignores unsafe links", () => {
  const card = buildVCard({ ...person("aaaa1111", "Olivia", "Bennett"), affiliation: "Bennett, Lowe; LLP", linkedin_url: "javascript:alert(1)", website: "https://example.org" });
  assert.ok(card.includes("ORG:Bennett\\, Lowe\\; LLP"));
  assert.ok(!card.includes("javascript"));
  assert.ok(card.includes("URL:https://example.org"));
});

test("the match line appears only for goals both people chose", () => {
  assert.equal(sharedGoalsLine(["Find collaborators", "Professional networking"], ["Professional networking"]), "You’re both here for professional networking");
  assert.equal(sharedGoalsLine(["Find mentors", "US market entry", "Find investors"], ["US market entry", "Find mentors"]), "You’re both here to find mentors and for US market entry");
  assert.equal(sharedGoalsLine(["Find mentors"], ["Offer mentorship"]), null);
  assert.equal(sharedGoalsLine([], ["Professional networking"]), null);
});

test("compact profile matching uses only the first shared goal", () => {
  assert.equal(sharedGoalsLine(["Find collaborators", "Find mentors"], ["Find mentors", "Find collaborators"], true), "You both want to find collaborators");
  assert.equal(sharedGoalsLine(["Find mentors"], ["Offer mentorship"], true), null);
});

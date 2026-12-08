import test from "node:test";
import assert from "node:assert/strict";
import { groupPeopleBySurname } from "./hubPeopleGroups";

test("People are grouped and ordered by surname, not first name", () => {
  const people = [{ first_name: "Emily", last_name: "Chen" }, { first_name: "Agata", last_name: "Braja" }, { first_name: "Agnieszka", last_name: "Baran" }, { first_name: "Olivia", last_name: "Bennett" }];
  const groups = groupPeopleBySurname(people);
  assert.deepEqual(groups.map((group) => group.letter), ["B", "C"]);
  assert.deepEqual(groups[0]?.people.map((person) => person.last_name), ["Baran", "Bennett", "Braja"]);
  assert.equal(people[0]?.last_name, "Chen");
});

test("Polish surnames use their base alphabet letter without changing the displayed name", () => {
  const groups = groupPeopleBySurname([{ first_name: "Jan", last_name: "Żółć" }, { first_name: "Art", last_name: "Łuczak" }, { first_name: "Anna", last_name: "Zawadzka" }]);
  assert.deepEqual(groups.map((group) => group.letter), ["L", "Z"]);
  assert.equal(groups[0]?.people[0]?.last_name, "Łuczak");
  assert.equal(groups[1]?.people[1]?.last_name, "Żółć");
});
import { test } from "node:test";
import assert from "node:assert/strict";
import { hasUnsavedProfileChanges } from "./hubProfileChanges";

const saved = { title: "Organizer", shareEmail: false, objectives: ["Networking"], photoUrl: "photo.jpg" };
test("Profile edits warn until saved or reverted", () => {
  const edited = { ...saved, title: "Speaker" };
  assert.equal(hasUnsavedProfileChanges(saved, edited, false), true);
  assert.equal(hasUnsavedProfileChanges(edited, edited, false), false);
  assert.equal(hasUnsavedProfileChanges(saved, { ...saved }, false), false);
});
test("Unsaved privacy and goal changes require a warning", () => {
  assert.equal(hasUnsavedProfileChanges(saved, { ...saved, shareEmail: true }, false), true);
  assert.equal(hasUnsavedProfileChanges(saved, { ...saved, objectives: [] }, false), true);
});
test("Selecting or removing a profile photo requires a warning", () => {
  assert.equal(hasUnsavedProfileChanges(saved, saved, true), true);
  assert.equal(hasUnsavedProfileChanges(saved, { ...saved, photoUrl: "" }, false), true);
});
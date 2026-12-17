import test from "node:test";
import assert from "node:assert/strict";
import { parseStartupImport, startupTemplateCsv } from "./startupImport";
const header = 'No.,Startup name,Presenters,Short summary\n';
test("template has forty empty numbered slots", () => {
  const lines = startupTemplateCsv().split('\r\n');
  assert.equal(lines.length, 41);
  assert.match(lines[40], /^"40","","",""$/);
});
test("import preserves slot identity and reads quoted commas, newlines and Polish names", () => {
  assert.deepEqual(parseStartupImport(header + '2,"Żuraw, AI","Jan ""JJ"" Nowak","First\nSecond"'), [{ position: 2, name: 'Żuraw, AI', presenters: 'Jan "JJ" Nowak', summary: 'First\nSecond' }]);
});
test("blank template rows cannot clear existing startups", () => {
  assert.deepEqual(parseStartupImport(header + '1,,,\n2,Alpha,,'), [{ position: 2, name: 'Alpha', presenters: '', summary: '' }]);
  assert.throws(() => parseStartupImport(startupTemplateCsv()), /No named startups/);
});
test("reject duplicate slots before any import", () => {
  assert.throws(() => parseStartupImport(header + '1,Alpha,,\n1,Beta,,'), /appears twice/);
});
test("invalid columns, slot numbers, missing names and overlong values are rejected", () => {
  for (const csv of ['Name\nAlpha', header + '0,Alpha,,', header + '1,,Jan,', header + `1,${'x'.repeat(201)},,`, header + '1,Alpha,', header + '1,"Alpha,,']) assert.throws(() => parseStartupImport(csv));
});

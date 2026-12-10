/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { updateInlineParts, updateMessageBlocks } from './hubUpdateMessage';

test('the Summit card address links to its full HTTPS destination', () => {
  assert.deepEqual(updateInlineParts('👉 top1000.polsv.org/my-card'), [{ text: '👉 ' }, { text: 'top1000.polsv.org/my-card', href: 'https://top1000.polsv.org/my-card' }]);
});
test('unsafe schemes never become clickable links', () => {
  assert.equal(updateInlineParts('javascript:alert(1) data:text/html,<script>').some(part => part.href), false);
  assert.equal(updateInlineParts('https://user:password@example.com').some(part => part.href), false);
});
test('web links preserve punctuation and bold support', () => {
  assert.deepEqual(updateInlineParts('**https://example.com.**'), [{ text: 'https://example.com', href: 'https://example.com', bold: true }, { text: '.', bold: true }]);
});
test('consecutive numbered steps remain one list with separate paragraphs', () => {
  const blocks = updateMessageBlocks('It takes about a minute:\n\n1. Name\n2. Photo\n3. Headline\n4. Download\n\nSee you!');
  assert.deepEqual(blocks, [{ ordered: false, lines: ['It takes about a minute:'], start: 1 }, { ordered: true, lines: ['Name', 'Photo', 'Headline', 'Download'], start: 1 }, { ordered: false, lines: ['See you!'], start: 1 }]);
});

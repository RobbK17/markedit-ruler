import assert from 'node:assert/strict';
import { test } from 'node:test';
import { guideColumns } from './guides.ts';

function guides(text: string, tabSize = 2): number[][] {
  return guideColumns(text.split('\n'), tabSize);
}

test('draws a guide through items nested under a list marker', () => {
  const found = guides([
    '- a',
    '  - b',
    '    - c',
    '  - d',
    '- e',
  ].join('\n'));
  assert.deepEqual(found, [
    [],
    [1],
    [1, 3],
    [1],
    [],
  ]);
});

test('keeps the guide through a continuation line and a blank line', () => {
  const found = guides('- a\n  continued\n\n  - b\noutside');
  assert.deepEqual(found, [
    [],
    [1],
    [1],
    [1],
    [],
  ]);
});

test('places quote guides on each > and list guides inside the quote', () => {
  const found = guides([
    '> one',
    '>> two',
    '> - a',
    '>   - b',
    '> three',
  ].join('\n'));
  assert.deepEqual(found, [
    [1],
    [1, 2],
    [1],
    [1, 3],
    [1],
  ]);
});

test('expands a tab before the marker and ignores lists inside a fence', () => {
  assert.deepEqual(guides('- a\n\t- b', 4), [[], [1]]);
  assert.deepEqual(guides('- a\n```\n- hidden\n```\n- b'), [
    [],
    [],
    [],
    [],
    [],
  ]);
});

test('keeps a guide through a code fence indented under the item', () => {
  assert.deepEqual(guides('- a\n  ```\n  code\n  ```\n  still'), [
    [],
    [1],
    [1],
    [1],
    [1],
  ]);
});

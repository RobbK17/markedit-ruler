import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  columnAt,
  columnFromX,
  offsetAtColumn,
  tickAt,
  tickLabel,
  visibleColumns,
} from './ticks.ts';

test('columnAt is 1-based and expands tabs', () => {
  assert.equal(columnAt('hello', 0, 4), 1);
  assert.equal(columnAt('hello', 5, 4), 6);
  assert.equal(columnAt('ab\tc', 3, 4), 5);
});

test('offsetAtColumn keeps the caret on a grapheme boundary', () => {
  const emoji = 'a😀b';
  assert.equal(offsetAtColumn(emoji, 1, 4), 0);
  assert.equal(offsetAtColumn(emoji, 2, 4), 1);
  assert.equal(offsetAtColumn(emoji, 3, 4), 3);
  assert.equal(columnAt(emoji, 1, 4), 2);
  assert.equal(columnAt(emoji, 2, 4), 2);
  assert.equal(columnAt(emoji, 3, 4), 3);
  const accent = 'e\u0301x';
  assert.equal(offsetAtColumn(accent, 1, 4), 0);
  assert.equal(offsetAtColumn(accent, 2, 4), 2);
  assert.equal(columnAt(accent, 1, 4), 1);
  assert.equal(columnAt(accent, 2, 4), 2);
});

test('a wrapped row counts columns from its own start', () => {
  const text = 'abcdefghijKLM';
  const row = text.slice(10);
  assert.equal(columnAt(row, 2, 4), 3);
  assert.equal(columnAt(text, 12, 4), 13);
});

test('offsetAtColumn lands on the character that owns the column', () => {
  assert.equal(offsetAtColumn('hello', 1, 4), 0);
  assert.equal(offsetAtColumn('hello', 3, 4), 2);
  assert.equal(offsetAtColumn('hello', 40, 4), 5);
  assert.equal(offsetAtColumn('\tX', 4, 4), 0);
  assert.equal(offsetAtColumn('\tX', 5, 4), 1);
});

test('columnFromX maps a click back onto the column grid', () => {
  assert.equal(columnFromX(0, 20, 8), 1);
  assert.equal(columnFromX(20, 20, 8), 1);
  assert.equal(columnFromX(28, 20, 8), 2);
  assert.equal(columnFromX(19, 20, 8), 1);
});

test('tick labels fall on column 1 and every tenth column', () => {
  assert.equal(tickAt(1, 8), 'major');
  assert.equal(tickLabel(1), '1');
  assert.equal(tickAt(5, 8), 'mid');
  assert.equal(tickLabel(5), null);
  assert.equal(tickAt(10, 8), 'major');
  assert.equal(tickLabel(10), '10');
  assert.equal(tickAt(3, 8), 'minor');
  assert.equal(tickAt(3, 4), null);
});

test('visibleColumns covers the ruler width', () => {
  assert.deepEqual(visibleColumns(20, 80, 10), { start: 1, end: 8 });
  assert.equal(visibleColumns(0, 0, 8).start, 1);
});

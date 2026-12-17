import { findClusterBreak } from '@codemirror/state';

export type TickKind = 'major' | 'mid' | 'minor';

function tabSizeOfUnit(tabSize: number): number {
  return tabSize > 0 ? tabSize : 1;
}

/** Next string index after the grapheme that starts at `index`. */
function clusterEnd(text: string, index: number): number {
  if (text[index] === '\t') return index + 1;
  const next = findClusterBreak(text, index);
  return next > index ? next : index + 1;
}

/** 1-based visual column. Tabs expand to `tabSize`. A grapheme, including emoji, counts as one. */
export function columnAt(lineText: string, offset: number, tabSize: number): number {
  const size = tabSizeOfUnit(tabSize);
  const end = Math.max(0, Math.min(offset, lineText.length));
  let column = 1;
  let index = 0;
  while (index < end) {
    if (lineText[index] === '\t') {
      column += size - ((column - 1) % size);
      index += 1;
      continue;
    }
    const next = clusterEnd(lineText, index);
    if (next > end) break;
    column += 1;
    index = next;
  }
  return column;
}

/** Offset in `lineText` where a click on `column` should place the caret. Always a grapheme boundary. */
export function offsetAtColumn(lineText: string, column: number, tabSize: number): number {
  const size = tabSizeOfUnit(tabSize);
  const target = Math.max(1, column);
  let visual = 1;
  let index = 0;
  while (index < lineText.length) {
    const step = lineText[index] === '\t' ? size - ((visual - 1) % size) : 1;
    if (visual + step > target) return index;
    visual += step;
    index = clusterEnd(lineText, index);
  }
  return lineText.length;
}

export function tabSizeOf(indentUnit: string | undefined): number {
  if (!indentUnit || indentUnit.includes('\t')) return 4;
  return indentUnit.length;
}

export function columnFromX(x: number, origin: number, charWidth: number): number {
  if (charWidth <= 0) return 1;
  return Math.max(1, Math.floor((x - origin) / charWidth) + 1);
}

export function tickAt(column: number, charWidth: number): TickKind | null {
  if (column < 1) return null;
  if (column === 1 || column % 10 === 0) return 'major';
  if (column % 5 === 0) return 'mid';
  if (charWidth >= 5) return 'minor';
  return null;
}

export function tickLabel(column: number): string | null {
  if (column === 1 || (column > 0 && column % 10 === 0)) return String(column);
  return null;
}

export function visibleColumns(origin: number, width: number, charWidth: number): { start: number; end: number } {
  if (charWidth <= 0 || width <= 0) return { start: 1, end: 1 };
  const start = Math.max(1, Math.floor((-8 - origin) / charWidth) + 1);
  const end = Math.max(start, Math.ceil((width + 8 - origin) / charWidth) + 1);
  return { start, end };
}

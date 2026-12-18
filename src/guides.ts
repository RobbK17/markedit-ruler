import { columnAt } from './ticks.ts';

const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const QUOTE_MARK = /^([ \t]*)>([ \t]?)/;
const LIST_MARK = /^([ \t]*)([-+*]|\d+[.)])[ \t]+/;

type Fence = { char: string; length: number };

function fenceOpen(text: string): Fence | null {
  const match = FENCE.exec(text);
  if (!match) return null;
  return { char: match[1][0], length: match[1].length };
}

function fenceCloses(text: string, fence: Fence): boolean {
  const match = FENCE.exec(text);
  if (!match) return false;
  return match[1][0] === fence.char && match[1].length >= fence.length && /^[ \t]*$/.test(text.slice(match[0].length));
}

type Parsed = {
  blank: boolean;
  /** 1-based columns of `>` markers on this line. */
  quotes: number[];
  /** 1-based column of a list marker, when this line starts an item. */
  markerCol: number | null;
  /** 1-based column where the line's content starts. */
  indentCol: number;
};

function parseLine(text: string, tabSize: number): Parsed {
  if (text.trim() === '') return { blank: true, quotes: [], markerCol: null, indentCol: 1 };

  let offset = 0;
  let rest = text;
  const quotes: number[] = [];
  for (;;) {
    const mark = QUOTE_MARK.exec(rest);
    if (!mark) break;
    quotes.push(columnAt(text, offset + mark[1].length, tabSize));
    offset += mark[0].length;
    rest = text.slice(offset);
  }

  const list = LIST_MARK.exec(rest);
  if (list) {
    const markerCol = columnAt(text, offset + list[1].length, tabSize);
    return { blank: false, quotes, markerCol, indentCol: markerCol };
  }

  const leading = /^[ \t]*/.exec(rest);
  const indentCol = quotes[0] ?? columnAt(text, offset + (leading?.[0].length ?? 0), tabSize);
  return { blank: false, quotes, markerCol: null, indentCol };
}

function unique(columns: readonly number[]): number[] {
  return [...new Set(columns)].sort((a, b) => a - b);
}

/**
 * Guide columns for each line. A column is 1-based and lines up with the ruler.
 * List guides run through the items nested under a marker. Quote guides sit on
 * each `>` and through a list that is indented inside that quote.
 */
export function guideColumns(lines: readonly string[], tabSize: number): number[][] {
  const guides: number[][] = [];
  let listStack: number[] = [];
  let fence: Fence | null = null;

  for (const text of lines) {
    if (fence) {
      guides.push([...listStack]);
      if (fenceCloses(text, fence)) fence = null;
      continue;
    }

    const opened = fenceOpen(text);
    if (opened) {
      fence = opened;
      const parsed = parseLine(text, tabSize);
      if (!(listStack.length > 0 && parsed.indentCol > listStack[listStack.length - 1])) listStack = [];
      guides.push([...listStack]);
      continue;
    }

    const parsed = parseLine(text, tabSize);
    if (parsed.markerCol != null) {
      while (listStack.length > 0 && listStack[listStack.length - 1] >= parsed.markerCol) listStack.pop();
      guides.push(unique([...listStack, ...parsed.quotes]));
      listStack.push(parsed.markerCol);
      continue;
    }

    if (parsed.blank) {
      guides.push([...listStack]);
      continue;
    }

    if (listStack.length > 0 && parsed.indentCol > listStack[listStack.length - 1]) {
      guides.push(unique([...listStack, ...parsed.quotes]));
      continue;
    }

    listStack = [];
    guides.push(unique(parsed.quotes));
  }

  return guides;
}

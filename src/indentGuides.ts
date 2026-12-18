import { StateEffect, type Extension } from '@codemirror/state';
import { Decoration, EditorView, ViewPlugin, WidgetType, type DecorationSet, type ViewUpdate } from '@codemirror/view';
import { MarkEdit } from 'markedit-api';
import { guideColumns } from './guides';
import { tabSizeOf } from './ticks';

class GuideWidget extends WidgetType {
  constructor(
    private readonly columns: readonly number[],
    private readonly charWidth: number,
  ) {
    super();
  }

  eq(other: WidgetType): boolean {
    if (!(other instanceof GuideWidget)) return false;
    if (other.charWidth !== this.charWidth || other.columns.length !== this.columns.length) return false;
    return other.columns.every((column, index) => column === this.columns[index]);
  }

  toDOM(): HTMLElement {
    const guides = document.createElement('span');
    guides.className = 'cm-indent-guides';
    guides.setAttribute('aria-hidden', 'true');
    for (const column of this.columns) {
      const mark = document.createElement('span');
      mark.className = 'cm-indent-guide';
      mark.style.left = `${(column - 1) * this.charWidth + this.charWidth / 2}px`;
      guides.append(mark);
    }
    return guides;
  }

  ignoreEvent(): boolean {
    return true;
  }
}

function currentTabSize(): number {
  try {
    return tabSizeOf(MarkEdit.editorConfig?.indentUnit);
  } catch {
    return 4;
  }
}

function buildGuides(view: EditorView): DecorationSet {
  const charWidth = view.defaultCharacterWidth;
  if (charWidth <= 0) return Decoration.none;
  const tabSize = currentTabSize();
  const lines: string[] = [];
  for (let number = 1; number <= view.state.doc.lines; number += 1) {
    lines.push(view.state.doc.line(number).text);
  }
  const columns = guideColumns(lines, tabSize);
  const marks = [];
  for (let number = 1; number <= view.state.doc.lines; number += 1) {
    const guide = columns[number - 1];
    if (!guide || guide.length === 0) continue;
    const widget = Decoration.widget({
      widget: new GuideWidget(guide, charWidth),
      side: -1,
    });
    marks.push(widget.range(view.state.doc.line(number).from));
  }
  return Decoration.set(marks, true);
}

const GUIDE_SYNC_LIMIT = 50_000;
const GUIDE_DEBOUNCE_MS = 150;
const redrawGuides = StateEffect.define<null>();

const guidePlugin = ViewPlugin.fromClass(class {
  decorations: DecorationSet;
  private charWidth: number;
  private tabSize: number;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(view: EditorView) {
    this.charWidth = view.defaultCharacterWidth;
    this.tabSize = currentTabSize();
    this.decorations = buildGuides(view);
  }

  update(update: ViewUpdate) {
    const charWidth = update.view.defaultCharacterWidth;
    const tabSize = currentTabSize();
    const widthChanged = charWidth !== this.charWidth || tabSize !== this.tabSize;
    const redraw = update.transactions.some(tr => tr.effects.some(effect => effect.is(redrawGuides)));
    if (!update.docChanged && !widthChanged && !redraw) return;
    this.charWidth = charWidth;
    this.tabSize = tabSize;
    if (redraw || widthChanged || update.state.doc.length <= GUIDE_SYNC_LIMIT) {
      this.clearTimer();
      this.decorations = buildGuides(update.view);
      return;
    }
    this.schedule(update.view);
  }

  destroy() {
    this.clearTimer();
  }

  private schedule(view: EditorView) {
    this.clearTimer();
    this.timer = setTimeout(() => {
      this.timer = null;
      view.dispatch({ effects: redrawGuides.of(null) });
    }, GUIDE_DEBOUNCE_MS);
  }

  private clearTimer() {
    if (!this.timer) return;
    clearTimeout(this.timer);
    this.timer = null;
  }
}, {
  decorations: plugin => plugin.decorations,
});

export const indentGuides: Extension = guidePlugin;

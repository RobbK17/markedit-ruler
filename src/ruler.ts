import { EditorSelection, type Extension } from '@codemirror/state';
import { EditorView, showPanel, type Panel } from '@codemirror/view';
import { MarkEdit } from 'markedit-api';
import {
  columnAt,
  columnFromX,
  offsetAtColumn,
  tabSizeOf,
  tickAt,
  tickLabel,
  visibleColumns,
} from './ticks';

const RULER_HEIGHT = 20;

type RulerColors = {
  tick: string;
  major: string;
  label: string;
  caret: string;
};

function colorsFor(view: EditorView): RulerColors {
  if (view.state.facet(EditorView.darkTheme)) {
    return { tick: '#6e6e6e', major: '#b0b0b0', label: '#cccccc', caret: '#4fc1ff' };
  }
  return { tick: '#8a8a8a', major: '#5c5c5c', label: '#3b3b3b', caret: '#007acc' };
}

function textOrigin(view: EditorView, ruler: HTMLElement): number {
  const content = view.contentDOM;
  const padding = Number.parseFloat(getComputedStyle(content).paddingLeft) || 0;
  return content.getBoundingClientRect().left - ruler.getBoundingClientRect().left + padding;
}

function currentTabSize(): number {
  try {
    return tabSizeOf(MarkEdit.editorConfig?.indentUnit);
  } catch {
    return 4;
  }
}

/** The visual row that holds the caret. A wrapped line is only that row, not the whole logical line. */
function caretRow(view: EditorView): { from: number; to: number; text: string; head: number } {
  const range = view.state.selection.main;
  const line = view.state.doc.lineAt(range.head);
  let from = line.from;
  let to = line.to;
  if (view.lineWrapping) {
    const coords = view.coordsAtPos(range.head, range.assoc < 0 ? -1 : 1) ?? view.coordsAtPos(range.head);
    if (coords) {
      const y = (coords.top + coords.bottom) / 2;
      const scroller = view.scrollDOM.getBoundingClientRect();
      const left = view.posAtCoords({ x: scroller.left + 1, y });
      const right = view.posAtCoords({ x: scroller.right - 1, y });
      if (left != null && right != null) {
        from = Math.max(line.from, Math.min(left, right));
        to = Math.min(line.to, Math.max(left, right, from));
      }
    }
  }
  return { from, to, head: range.head, text: view.state.sliceDoc(from, to) };
}

const caretMeasure = {};

function logicalCaret(view: EditorView): { text: string; offset: number } {
  const head = view.state.selection.main.head;
  const line = view.state.doc.lineAt(head);
  return { text: line.text, offset: head - line.from };
}

function paint(view: EditorView, canvas: HTMLCanvasElement, text: string, offset: number): void {
  const width = canvas.clientWidth;
  const height = RULER_HEIGHT;
  const dpr = window.devicePixelRatio || 1;
  const pixelWidth = Math.max(1, Math.round(width * dpr));
  const pixelHeight = Math.max(1, Math.round(height * dpr));
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }

  const context = canvas.getContext('2d');
  if (!context) return;
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  context.clearRect(0, 0, width, height);

  const charWidth = view.defaultCharacterWidth;
  if (charWidth <= 0 || width <= 0) return;

  const origin = textOrigin(view, canvas.parentElement ?? canvas);
  const colors = colorsFor(view);
  const { start, end } = visibleColumns(origin, width, charWidth);

  context.font = '10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'top';

  for (let column = start; column <= end; column += 1) {
    const kind = tickAt(column, charWidth);
    if (!kind) continue;
    const x = origin + (column - 1) * charWidth;
    const tickHeight = kind === 'major' ? 11 : kind === 'mid' ? 7 : 4;
    context.strokeStyle = kind === 'minor' ? colors.tick : colors.major;
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(Math.round(x) + 0.5, height);
    context.lineTo(Math.round(x) + 0.5, height - tickHeight);
    context.stroke();

    const label = tickLabel(column);
    if (!label) continue;
    context.fillStyle = colors.label;
    const labelX = Math.max(8, Math.min(width - 8, x + 1));
    context.fillText(label, labelX, 1);
  }

  const column = columnAt(text, offset, currentTabSize());
  const marker = origin + (column - 1) * charWidth;
  if (marker >= -6 && marker <= width + 6) {
    context.fillStyle = colors.caret;
    context.beginPath();
    context.moveTo(marker, 6);
    context.lineTo(marker - 3.5, 1);
    context.lineTo(marker + 3.5, 1);
    context.closePath();
    context.fill();
  }
}

function rulerPanel(view: EditorView): Panel {
  const dom = document.createElement('div');
  dom.className = 'cm-ruler';
  dom.setAttribute('aria-label', 'Column ruler');

  const canvas = document.createElement('canvas');
  dom.append(canvas);

  let resize: ResizeObserver | undefined;
  const paintCaret = (text: string, offset: number) => paint(view, canvas, text, offset);
  const draw = () => {
    try {
      const row = caretRow(view);
      paintCaret(row.text, Math.max(0, row.head - row.from));
    } catch {
      const caret = logicalCaret(view);
      paintCaret(caret.text, caret.offset);
    }
  };
  const scheduleWrap = () => {
    if (!view.lineWrapping) return;
    view.requestMeasure({
      key: caretMeasure,
      read: (measured) => {
        try {
          return caretRow(measured);
        } catch {
          return null;
        }
      },
      write: (row) => {
        if (!row) return;
        paintCaret(row.text, Math.max(0, row.head - row.from));
      },
    });
  };

  dom.addEventListener('click', (event) => {
    const charWidth = view.defaultCharacterWidth;
    const origin = textOrigin(view, dom);
    const x = event.clientX - dom.getBoundingClientRect().left;
    const column = columnFromX(x, origin, charWidth);
    const row = caretRow(view);
    const line = view.state.doc.lineAt(row.head);
    let pos = row.from + offsetAtColumn(row.text, column, currentTabSize());
    const atWrapEnd = pos >= row.to && row.to < line.to;
    if (atWrapEnd) pos = row.to;
    view.dispatch({
      selection: EditorSelection.cursor(pos, atWrapEnd ? -1 : 0),
      scrollIntoView: true,
    });
    view.focus();
  });

  return {
    dom,
    top: true,
    mount() {
      view.scrollDOM.addEventListener('scroll', draw, { passive: true });
      resize = new ResizeObserver(draw);
      resize.observe(dom);
      const caret = logicalCaret(view);
      paintCaret(caret.text, caret.offset);
      scheduleWrap();
    },
    update() {
      const caret = logicalCaret(view);
      paintCaret(caret.text, caret.offset);
      scheduleWrap();
    },
    destroy() {
      view.scrollDOM.removeEventListener('scroll', draw);
      resize?.disconnect();
    },
  };
}

export const columnRuler: Extension = showPanel.of(rulerPanel);

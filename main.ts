import { Compartment } from '@codemirror/state';
import { MarkEdit } from 'markedit-api';
import { indentGuides } from './src/indentGuides';
import { columnRuler } from './src/ruler';
import { rulerTheme } from './src/theme';

const rulerVisibility = new Compartment();
const guideVisibility = new Compartment();
let rulerShown = true;
let guidesShown = true;

MarkEdit.addExtension([
  rulerTheme,
  rulerVisibility.of(columnRuler),
  guideVisibility.of(indentGuides),
]);

MarkEdit.onEditorReady((view) => {
  const effects = [];
  if (!rulerShown) effects.push(rulerVisibility.reconfigure([]));
  if (!guidesShown) effects.push(guideVisibility.reconfigure([]));
  if (effects.length > 0) view.dispatch({ effects });
});

MarkEdit.addMainMenuItem({
  title: 'Column Ruler',
  state: () => ({ isSelected: rulerShown }),
  action: () => {
    rulerShown = !rulerShown;
    const view = MarkEdit.editorView;
    if (!view) return;
    view.dispatch({
      effects: rulerVisibility.reconfigure(rulerShown ? columnRuler : []),
    });
  },
});

MarkEdit.addMainMenuItem({
  title: 'Indent Guides',
  state: () => ({ isSelected: guidesShown }),
  action: () => {
    guidesShown = !guidesShown;
    const view = MarkEdit.editorView;
    if (!view) return;
    view.dispatch({
      effects: guideVisibility.reconfigure(guidesShown ? indentGuides : []),
    });
  },
});

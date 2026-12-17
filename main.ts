import { Compartment } from '@codemirror/state';
import { MarkEdit } from 'markedit-api';
import { columnRuler } from './src/ruler';
import { rulerTheme } from './src/theme';

const visibility = new Compartment();
let shown = true;

MarkEdit.addExtension([
  rulerTheme,
  visibility.of(columnRuler),
]);

MarkEdit.onEditorReady((view) => {
  if (!shown) {
    view.dispatch({ effects: visibility.reconfigure([]) });
  }
});

MarkEdit.addMainMenuItem({
  title: 'Column Ruler',
  state: () => ({ isSelected: shown }),
  action: () => {
    shown = !shown;
    const view = MarkEdit.editorView;
    if (!view) return;
    view.dispatch({
      effects: visibility.reconfigure(shown ? columnRuler : []),
    });
  },
});

import { EditorView } from '@codemirror/view';

export const rulerTheme = EditorView.baseTheme({
  '&light .cm-panels-top:has(.cm-ruler)': {
    backgroundColor: '#f3f3f3',
    borderBottom: '1px solid #e5e5e5',
  },
  '&dark .cm-panels-top:has(.cm-ruler)': {
    backgroundColor: '#181818',
    borderBottom: '1px solid #2b2b2b',
  },
  '.cm-ruler': {
    height: '20px',
    cursor: 'text',
    userSelect: 'none',
  },
  '.cm-ruler canvas': {
    display: 'block',
    width: '100%',
    height: '20px',
  },
});

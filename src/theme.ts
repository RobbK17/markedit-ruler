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
  '.cm-line:has(.cm-indent-guides)': {
    position: 'relative',
  },
  '.cm-indent-guides': {
    position: 'absolute',
    inset: '0 auto 0 0',
    width: '0',
    pointerEvents: 'none',
  },
  '.cm-indent-guide': {
    position: 'absolute',
    top: '0',
    bottom: '0',
    width: '1px',
  },
  '&light .cm-indent-guide': {
    backgroundColor: '#c8c8c8',
  },
  '&dark .cm-indent-guide': {
    backgroundColor: '#4a4a4a',
  },
});

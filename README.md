# markedit-ruler

A column ruler across the top of [MarkEdit](https://github.com/MarkEdit-app/MarkEdit). Tick marks follow the editor text as it scrolls sideways, and a marker sits on the caret's column. On a wrapped line, that column is counted from the start of the row the caret is on. Numbers land on column 1 and every tenth column.

Click a column to move the caret there on the current row. The caret stays on a character boundary, so a click never lands inside an emoji. **Extensions → Column Ruler** hides the ruler.

Faint lines run through nested lists and block quotes, lined up with the marker they belong to. **Extensions → Indent Guides** hides those lines and leaves the ruler up.

The marks line up with the characters when the editor font is monospace, which is MarkEdit's default. A proportional font still shows the average column width.

## Install

In MarkEdit, open **Extensions → Actions → Install from URL…** and paste:

```
https://github.com/RobbK17/markedit-ruler/releases/download/v0.1.2/markedit-ruler.js
```

Restart MarkEdit when it asks. To install by hand, save that file as:

```
~/Library/Containers/app.cyan.markedit/Data/Documents/scripts/markedit-ruler.js
```

## Build

```bash
npm install
npm test
npm run build
```

The build copies `dist/markedit-ruler.js` to:

```
~/Library/Containers/app.cyan.markedit/Data/Documents/scripts/
```

Quit MarkEdit and open it again. `npm run build:check` builds without copying.

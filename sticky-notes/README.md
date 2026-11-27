# Sticky Notes

Desktop board. Drag on empty space to draw a note, or click to drop the toolbar size. Drag the top bar to move, the corner to resize, and drop on the trash bar to delete. You can type, recolor, and click a note to bring it forward. Notes are saved in the browser.

Each note is an absolutely positioned card. Notes live in one array. During a drag only the note you're holding is copied, once per frame, and each card is memoized, so the rest of the board doesn't re-render. The trash bar sits above the notes. Load and save are two async functions over localStorage (`sticky-notes.v1`). Replacing them with `fetch` leaves the board alone. Incomplete or duplicate records are skipped. A failed write leaves the notes on screen.

Desktop, mouse, at least 1024 by 768, current Chrome, Firefox, or Edge. A press under 8 pixels is a click. Drawn notes are at least 140 by 110 and stay above the trash. A drop on the trash deletes only after a real drag.

Node.js 20 or newer.

```bash
npm install
npm run dev
```

`npm test` covers geometry and the storage parser. `npm run build` typechecks and writes `dist/`.

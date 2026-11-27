import { useBoard } from "./board.ts";
import { NoteCard } from "./components/NoteCard.tsx";
import { Toolbar } from "./components/Toolbar.tsx";
import { TrashZone } from "./components/TrashZone.tsx";
import { createNotesStore } from "./storage.ts";

const store = createNotesStore();

export function App() {
  const board = useBoard(store);
  const movingId = board.gesture.kind === "moving" ? board.gesture.noteId : null;
  const resizingId = board.gesture.kind === "resizing" ? board.gesture.noteId : null;
  const overTrash = board.gesture.kind === "moving" && board.gesture.overTrash;

  return (
    <div className="app">
      <Toolbar color={board.color} onColorChange={board.setColor} sizeId={board.sizeId} onSizeChange={board.setSizeId} />
      <main className="workspace">
        <div
          ref={board.surfaceRef}
          className="surface"
          role="region"
          aria-label="Note board"
          onPointerDown={board.onSurfacePointerDown}
        >
          {board.notes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              selected={note.id === board.selectedId}
              moving={note.id === movingId}
              resizing={note.id === resizingId}
              overTrash={overTrash && note.id === movingId}
              autoFocus={note.id === board.focusId}
              onHeaderPointerDown={board.onHeaderPointerDown}
              onResizePointerDown={board.onResizePointerDown}
              onTextChange={board.onTextChange}
              onColorChange={board.onColorChange}
              onNoteFocus={board.onNoteFocus}
              resizeBy={board.resizeBy}
            />
          ))}
          {board.draftRect && (
            <div
              className="draft"
              data-color={board.color}
              aria-hidden="true"
              style={{
                left: board.draftRect.x,
                top: board.draftRect.y,
                width: board.draftRect.width,
                height: board.draftRect.height,
              }}
            >
              <span>
                {Math.round(board.draftRect.width)} × {Math.round(board.draftRect.height)}
              </span>
            </div>
          )}
          {board.ready && board.notes.length === 0 && !board.draftRect && (
            <p className="hint">Drag to draw a note, or click to place one.</p>
          )}
        </div>
        <TrashZone ref={board.trashRef} armed={overTrash} />
      </main>
    </div>
  );
}

import { memo, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { COLOR_LABELS, COLORS, type Note, type NoteColor } from "../note.ts";

interface NoteCardProps {
  note: Note;
  selected: boolean;
  moving: boolean;
  resizing: boolean;
  overTrash: boolean;
  autoFocus: boolean;
  onHeaderPointerDown: (note: Note, event: ReactPointerEvent<HTMLElement>) => void;
  onResizePointerDown: (note: Note, event: ReactPointerEvent<HTMLElement>) => void;
  onTextChange: (id: string, text: string) => void;
  onColorChange: (id: string, color: NoteColor) => void;
  onNoteFocus: (id: string) => void;
  resizeBy: (id: string, dw: number, dh: number) => void;
}

export const NoteCard = memo(function NoteCard({
  note,
  selected,
  moving,
  resizing,
  overTrash,
  autoFocus,
  onHeaderPointerDown,
  onResizePointerDown,
  onTextChange,
  onColorChange,
  onNoteFocus,
  resizeBy,
}: NoteCardProps) {
  const textRef = useRef<HTMLTextAreaElement>(null);
  const paletteRef = useRef<HTMLDivElement>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const label = note.text.trim() ? note.text.trim().slice(0, 48) : "Empty note";

  useEffect(() => {
    if (autoFocus) textRef.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    if (!paletteOpen) return;
    const close = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Node && paletteRef.current?.contains(target)) return;
      setPaletteOpen(false);
      event.stopPropagation();
    };
    window.addEventListener("pointerdown", close, true);
    return () => window.removeEventListener("pointerdown", close, true);
  }, [paletteOpen]);

  const onResizeKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = event.shiftKey ? 24 : 12;
    let dw = 0;
    let dh = 0;
    if (event.key === "ArrowRight") dw = step;
    else if (event.key === "ArrowLeft") dw = -step;
    else if (event.key === "ArrowDown") dh = step;
    else if (event.key === "ArrowUp") dh = -step;
    else return;
    event.preventDefault();
    resizeBy(note.id, dw, dh);
  };

  return (
    <article
      className={noteClass(selected, moving, resizing, overTrash)}
      data-color={note.color}
      style={{ left: note.x, top: note.y, width: note.width, height: note.height, zIndex: note.zIndex }}
      aria-label={label}
      onPointerDown={(event) => {
        event.stopPropagation();
      }}
    >
      <header
        className="note__header"
        onPointerDown={(event) => {
          setPaletteOpen(false);
          onHeaderPointerDown(note, event);
        }}
      >
        <div className="note__palette-anchor" ref={paletteRef}>
          <button
            type="button"
            className={`swatch swatch--${note.color}`}
            aria-label={`Change color, current ${COLOR_LABELS[note.color]}`}
            aria-expanded={paletteOpen}
            title="Change color"
            onPointerDown={(event) => {
              event.stopPropagation();
              onNoteFocus(note.id);
            }}
            onClick={() => setPaletteOpen((open) => !open)}
          />
          {paletteOpen && (
            <div className="note__palette" role="group" aria-label="Note color">
              {COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  className={`swatch swatch--${color}`}
                  aria-label={COLOR_LABELS[color]}
                  aria-pressed={color === note.color}
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={() => {
                    onColorChange(note.id, color);
                    setPaletteOpen(false);
                  }}
                />
              ))}
            </div>
          )}
        </div>
        <button type="button" className="note__grip" aria-label="Move note" title="Drag to move" />
      </header>
      <textarea
        ref={textRef}
        className="note__text"
        value={note.text}
        placeholder="Write something…"
        aria-label="Note text"
        spellCheck
        onPointerDown={(event) => {
          event.stopPropagation();
          onNoteFocus(note.id);
        }}
        onChange={(event) => onTextChange(note.id, event.target.value)}
        onFocus={() => onNoteFocus(note.id)}
      />
      <button
        type="button"
        className="note__resize"
        aria-label="Resize note"
        title="Drag to resize. Arrow keys resize when focused."
        onPointerDown={(event) => onResizePointerDown(note, event)}
        onKeyDown={onResizeKeyDown}
      />
    </article>
  );
});

function noteClass(selected: boolean, moving: boolean, resizing: boolean, overTrash: boolean): string {
  const classes = ["note"];
  if (selected) classes.push("note--selected");
  if (moving) classes.push("note--dragging");
  if (resizing) classes.push("note--resizing");
  if (overTrash) classes.push("note--over-trash");
  return classes.join(" ");
}

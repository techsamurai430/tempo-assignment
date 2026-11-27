import { COLOR_LABELS, COLORS, SIZES, type NoteColor, type SizePreset } from "../note.ts";

interface ToolbarProps {
  color: NoteColor;
  onColorChange: (color: NoteColor) => void;
  sizeId: SizePreset["id"];
  onSizeChange: (id: SizePreset["id"]) => void;
}

export function Toolbar({ color, onColorChange, sizeId, onSizeChange }: ToolbarProps) {
  return (
    <header className="toolbar">
      <h1 className="toolbar__title">Sticky Notes</h1>
      <div className="toolbar__group" role="group" aria-label="Color for new notes">
        {COLORS.map((noteColor) => (
          <button
            key={noteColor}
            type="button"
            className={`swatch swatch--${noteColor}`}
            aria-label={COLOR_LABELS[noteColor]}
            aria-pressed={noteColor === color}
            title={COLOR_LABELS[noteColor]}
            onClick={() => onColorChange(noteColor)}
          />
        ))}
      </div>
      <div className="toolbar__group" role="group" aria-label="Size used when clicking the board">
        {SIZES.map((size) => (
          <button
            key={size.id}
            type="button"
            className="size-button"
            aria-pressed={size.id === sizeId}
            title={`${size.width} by ${size.height} pixels`}
            onClick={() => onSizeChange(size.id)}
          >
            {size.label}
          </button>
        ))}
      </div>
      <p className="toolbar__hint">
        Drag to draw a note, or click to place the selected size. Move from the top bar, resize from the corner, and
        drop a note on the trash to delete.
      </p>
    </header>
  );
}

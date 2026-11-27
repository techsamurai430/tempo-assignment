export const COLORS = ["yellow", "pink", "blue", "green", "purple", "orange"] as const;

export type NoteColor = (typeof COLORS)[number];

export const COLOR_LABELS: Record<NoteColor, string> = {
  yellow: "Yellow",
  pink: "Pink",
  blue: "Blue",
  green: "Green",
  purple: "Purple",
  orange: "Orange",
};

export interface Note {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  color: NoteColor;
  zIndex: number;
}

export interface SizePreset {
  id: "S" | "M" | "L";
  label: string;
  width: number;
  height: number;
}

export const SIZES: readonly SizePreset[] = [
  { id: "S", label: "S", width: 180, height: 150 },
  { id: "M", label: "M", width: 240, height: 190 },
  { id: "L", label: "L", width: 320, height: 260 },
];

export const DEFAULT_SIZE: SizePreset["id"] = "M";

export const MIN_WIDTH = 140;
export const MIN_HEIGHT = 110;

export function isNoteColor(value: string): value is NoteColor {
  return (COLORS as readonly string[]).includes(value);
}

export function sizeById(id: SizePreset["id"]): SizePreset {
  return SIZES.find((size) => size.id === id) ?? SIZES[1];
}

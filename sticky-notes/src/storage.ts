import { isNoteColor, type Note } from "./note.ts";

export const STORAGE_KEY = "sticky-notes.v1";

type Bucket = Pick<Storage, "getItem" | "setItem">;

// Async on purpose: the board awaits these, so a fetch client can replace localStorage later.
export interface NotesStore {
  load(): Promise<Note[]>;
  save(notes: readonly Note[]): Promise<void>;
}

export function createNotesStore(storage: Bucket | null = readBrowserStorage()): NotesStore {
  return {
    async load() {
      if (!storage) return [];
      try {
        const raw = storage.getItem(STORAGE_KEY);
        if (!raw) return [];
        return parseNotes(JSON.parse(raw) as unknown);
      } catch {
        return [];
      }
    },
    async save(notes) {
      if (!storage) return;
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(notes));
      } catch {
        // Quota or private mode. Keep the notes on screen anyway.
      }
    },
  };
}

function readBrowserStorage(): Bucket | null {
  try {
    if (typeof localStorage === "undefined") return null;
    return localStorage;
  } catch {
    return null;
  }
}

function parseNotes(value: unknown): Note[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const notes: Note[] = [];
  for (const item of value) {
    const note = parseNote(item);
    if (!note || seen.has(note.id)) continue;
    seen.add(note.id);
    notes.push(note);
  }
  return notes;
}

function parseNote(value: unknown): Note | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  const { id, x, y, width, height, text, color, zIndex } = record;
  if (typeof id !== "string" || id.length === 0) return null;
  if (!isNumber(x) || !isNumber(y) || !isNumber(zIndex)) return null;
  if (!isNumber(width) || !isNumber(height) || width <= 0 || height <= 0) return null;
  if (typeof text !== "string") return null;
  if (typeof color !== "string" || !isNoteColor(color)) return null;
  return { id, x, y, width, height, text, color, zIndex };
}

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

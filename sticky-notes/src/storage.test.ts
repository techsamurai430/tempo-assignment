import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Note } from "./note.ts";
import { createNotesStore, STORAGE_KEY } from "./storage.ts";

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem(key: string) {
      return values.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      values.set(key, value);
    },
  };
}

const note: Note = {
  id: "a",
  x: 12,
  y: 16,
  width: 240,
  height: 190,
  text: "Remember the milk",
  color: "yellow",
  zIndex: 1,
};

describe("notes storage", () => {
  it("saves and loads", async () => {
    const store = createNotesStore(memoryStorage());
    await store.save([note]);
    assert.deepEqual(await store.load(), [note]);
  });

  it("skips bad records and duplicate ids", async () => {
    const storage = memoryStorage();
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        note,
        { id: "a", x: 1, y: 1, width: 10, height: 10, text: "duplicate", color: "blue", zIndex: 2 },
        { id: "bad", color: "nope" },
        null,
      ]),
    );
    const store = createNotesStore(storage);
    assert.deepEqual(await store.load(), [note]);
  });

  it("returns nothing when the saved text is junk", async () => {
    const storage = memoryStorage();
    storage.setItem(STORAGE_KEY, "{");
    const store = createNotesStore(storage);
    assert.deepEqual(await store.load(), []);
  });
});

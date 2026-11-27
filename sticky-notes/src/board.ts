import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  clampPosition,
  clampRectToBoard,
  containsPoint,
  creationRect,
  isClick,
  placeAtPoint,
  resizeFromOrigin,
  roundRect,
  type Point,
  type Rect,
  type Size,
} from "./geometry.ts";
import { DEFAULT_SIZE, MIN_HEIGHT, MIN_WIDTH, sizeById, type Note, type NoteColor, type SizePreset } from "./note.ts";
import type { NotesStore } from "./storage.ts";

const MIN_SIZE: Size = { width: MIN_WIDTH, height: MIN_HEIGHT };
const TRASH_SLOP = 12;
const TRASH_GAP = 8;
const SAVE_DELAY = 280;

type Gesture =
  | { kind: "creating"; pointerId: number; start: Point; current: Point }
  | {
      kind: "moving";
      pointerId: number;
      noteId: string;
      offsetX: number;
      offsetY: number;
      originX: number;
      originY: number;
      overTrash: boolean;
    }
  | { kind: "resizing"; pointerId: number; noteId: string; origin: Rect; startPointer: Point };

export type GestureState =
  | { kind: "idle" }
  | { kind: "creating" }
  | { kind: "moving"; noteId: string; overTrash: boolean }
  | { kind: "resizing"; noteId: string };

function capturePointer(element: HTMLElement, pointerId: number) {
  try {
    element.setPointerCapture(pointerId);
  } catch {
    // Pointer is already gone. Window listeners still get the rest of the gesture.
  }
}

function setCursor(kind: Gesture["kind"] | null) {
  document.documentElement.classList.toggle("is-moving-note", kind === "moving");
  document.documentElement.classList.toggle("is-resizing-note", kind === "resizing");
}

function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLInputElement ||
    (target instanceof HTMLElement && target.isContentEditable)
  );
}

function patchNote(notes: Note[], id: string, change: (note: Note) => Note): Note[] {
  const index = notes.findIndex((note) => note.id === id);
  const current = notes[index];
  if (!current) return notes;
  const nextNote = change(current);
  if (nextNote === current) return notes;
  const next = notes.slice();
  next[index] = nextNote;
  return next;
}

function makeNote(rect: Rect, color: NoteColor, zIndex: number): Note {
  return {
    id: crypto.randomUUID(),
    x: Math.round(rect.x),
    y: Math.round(rect.y),
    width: Math.round(rect.width),
    height: Math.round(rect.height),
    text: "",
    color,
    zIndex,
  };
}

function stackNotes(notes: Note[]): Note[] {
  return [...notes]
    .sort((a, b) => a.zIndex - b.zIndex)
    .map((note, index) => (note.zIndex === index + 1 ? note : { ...note, zIndex: index + 1 }));
}

function snap(note: Note, rect: Rect): Note {
  const x = Math.round(rect.x);
  const y = Math.round(rect.y);
  const width = Math.round(rect.width);
  const height = Math.round(rect.height);
  if (note.x === x && note.y === y && note.width === width && note.height === height) return note;
  return { ...note, x, y, width, height };
}

function clampSize(value: number, min: number, max: number): number {
  if (max < min) return Math.round(min);
  return Math.round(Math.min(max, Math.max(min, value)));
}

export function useBoard(store: NotesStore) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [ready, setReady] = useState(false);
  const [color, setColor] = useState<NoteColor>("yellow");
  const [sizeId, setSizeId] = useState<SizePreset["id"]>(DEFAULT_SIZE);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [draftRect, setDraftRect] = useState<Rect | null>(null);
  const [gestureState, setGestureState] = useState<GestureState>({ kind: "idle" });

  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const trashRef = useRef<HTMLDivElement | null>(null);
  const notesRef = useRef<Note[]>([]);
  const gestureRef = useRef<Gesture | null>(null);
  const colorRef = useRef(color);
  const sizeIdRef = useRef(sizeId);
  const zRef = useRef(1);
  const storeRef = useRef(store);
  const readyRef = useRef(false);

  useLayoutEffect(() => {
    colorRef.current = color;
    sizeIdRef.current = sizeId;
    storeRef.current = store;
    readyRef.current = ready;
  }, [color, sizeId, store, ready]);

  const commit = useCallback((change: (prev: Note[]) => Note[]) => {
    const next = change(notesRef.current);
    if (next === notesRef.current) return;
    notesRef.current = next;
    setNotes(next);
  }, []);

  const saveNow = useCallback(() => {
    void storeRef.current.save(notesRef.current);
  }, []);

  const toBoardPoint = useCallback((clientX: number, clientY: number): Point | null => {
    const surface = surfaceRef.current;
    if (!surface) return null;
    const bounds = surface.getBoundingClientRect();
    return {
      x: clientX - bounds.left + surface.scrollLeft,
      y: clientY - bounds.top + surface.scrollTop,
    };
  }, []);

  // Notes should sit above the trash bar, not underneath it.
  const boardSize = useCallback((): Size => {
    const surface = surfaceRef.current;
    if (!surface) return { width: 0, height: 0 };
    let height = surface.clientHeight;
    const trash = trashRef.current;
    if (trash) {
      const overlap = surface.getBoundingClientRect().bottom - trash.getBoundingClientRect().top;
      if (overlap > 0) height -= overlap + TRASH_GAP;
    }
    return { width: surface.clientWidth, height: Math.max(0, height) };
  }, []);

  const bringToFront = useCallback(
    (id: string) => {
      setSelectedId(id);
      const current = notesRef.current.find((note) => note.id === id);
      if (current && current.zIndex === zRef.current - 1) return;
      const zIndex = zRef.current++;
      commit((prev) => patchNote(prev, id, (note) => ({ ...note, zIndex })));
    },
    [commit],
  );

  useEffect(() => {
    let cancelled = false;
    void store
      .load()
      .then((loaded) => {
        if (cancelled) return;
        const stacked = stackNotes(loaded);
        notesRef.current = stacked;
        zRef.current = stacked.reduce((max, note) => Math.max(max, note.zIndex), 0) + 1;
        setNotes(stacked);
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [store]);

  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      void store.save(notes);
    }, SAVE_DELAY);
    return () => window.clearTimeout(timer);
  }, [notes, ready, store]);

  useEffect(() => {
    const flush = () => {
      void storeRef.current.save(notesRef.current);
    };
    window.addEventListener("beforeunload", flush);
    return () => window.removeEventListener("beforeunload", flush);
  }, []);

  useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) return;

    const fit = () => {
      if (gestureRef.current) return;
      const bounds = boardSize();
      commit((prev) => {
        let changed = false;
        const next = prev.map((note) => {
          const fitted = snap(note, clampRectToBoard(note, bounds, MIN_SIZE));
          if (fitted !== note) changed = true;
          return fitted;
        });
        return changed ? next : prev;
      });
    };

    const observer = new ResizeObserver(fit);
    observer.observe(surface);
    if (trashRef.current) observer.observe(trashRef.current);
    fit();
    return () => observer.disconnect();
  }, [commit, boardSize, ready]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Delete") return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTyping(event.target)) return;
      if (!selectedId || gestureRef.current) return;
      event.preventDefault();
      commit((prev) => prev.filter((note) => note.id !== selectedId));
      setSelectedId(null);
      saveNow();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [commit, saveNow, selectedId]);

  useEffect(() => {
    let frame = 0;

    const overTrash = (clientX: number, clientY: number) => {
      const trash = trashRef.current;
      if (!trash) return false;
      return containsPoint({ x: clientX, y: clientY }, trash.getBoundingClientRect(), TRASH_SLOP);
    };

    const applyMove = (clientX: number, clientY: number) => {
      const gesture = gestureRef.current;
      if (!gesture) return;
      const point = toBoardPoint(clientX, clientY);
      if (!point) return;

      if (gesture.kind === "creating") {
        gesture.current = point;
        setDraftRect(creationRect(gesture.start, point, boardSize(), sizeById(sizeIdRef.current), MIN_SIZE));
        return;
      }

      if (gesture.kind === "moving") {
        const start = { x: gesture.originX + gesture.offsetX, y: gesture.originY + gesture.offsetY };
        if (isClick(start, point)) {
          commit((prev) =>
            patchNote(prev, gesture.noteId, (note) =>
              note.x === gesture.originX && note.y === gesture.originY
                ? note
                : { ...note, x: gesture.originX, y: gesture.originY },
            ),
          );
          if (gesture.overTrash) {
            gesture.overTrash = false;
            setGestureState({ kind: "moving", noteId: gesture.noteId, overTrash: false });
          }
          return;
        }
        const x = point.x - gesture.offsetX;
        const y = point.y - gesture.offsetY;
        commit((prev) =>
          patchNote(prev, gesture.noteId, (note) => (note.x === x && note.y === y ? note : { ...note, x, y })),
        );
        const hitting = overTrash(clientX, clientY);
        if (hitting !== gesture.overTrash) {
          gesture.overTrash = hitting;
          setGestureState({ kind: "moving", noteId: gesture.noteId, overTrash: hitting });
        }
        return;
      }

      const size = resizeFromOrigin(gesture.origin, gesture.startPointer, point, boardSize(), MIN_SIZE);
      commit((prev) =>
        patchNote(prev, gesture.noteId, (note) =>
          note.width === size.width && note.height === size.height
            ? note
            : { ...note, width: size.width, height: size.height },
        ),
      );
    };

    const finish = (clientX: number, clientY: number, cancelled: boolean) => {
      const gesture = gestureRef.current;
      if (!gesture) return;
      cancelAnimationFrame(frame);
      applyMove(clientX, clientY);
      gestureRef.current = null;
      setCursor(null);
      setDraftRect(null);
      setGestureState({ kind: "idle" });

      if (gesture.kind === "creating") {
        const point = toBoardPoint(clientX, clientY) ?? gesture.current;
        const rect = roundRect(creationRect(gesture.start, point, boardSize(), sizeById(sizeIdRef.current), MIN_SIZE));
        const note = makeNote(rect, colorRef.current, zRef.current++);
        commit((prev) => [...prev, note]);
        setSelectedId(note.id);
        setFocusId(note.id);
        saveNow();
        return;
      }

      if (gesture.kind === "moving") {
        const end = toBoardPoint(clientX, clientY);
        const start = { x: gesture.originX + gesture.offsetX, y: gesture.originY + gesture.offsetY };
        const barelyMoved = !end || isClick(start, end);
        if (!cancelled && gesture.overTrash && !barelyMoved) {
          commit((prev) => prev.filter((note) => note.id !== gesture.noteId));
          setSelectedId((current) => (current === gesture.noteId ? null : current));
          saveNow();
          return;
        }
        const bounds = boardSize();
        commit((prev) =>
          patchNote(prev, gesture.noteId, (note) => {
            const position = barelyMoved
              ? { x: gesture.originX, y: gesture.originY }
              : clampPosition(note, note, bounds);
            return snap(note, { ...position, width: note.width, height: note.height });
          }),
        );
        if (!barelyMoved) saveNow();
        return;
      }

      commit((prev) =>
        patchNote(prev, gesture.noteId, (note) => ({
          ...note,
          width: Math.round(note.width),
          height: Math.round(note.height),
        })),
      );
      saveNow();
    };

    const onMove = (event: PointerEvent) => {
      const gesture = gestureRef.current;
      if (!gesture || event.pointerId !== gesture.pointerId) return;
      const clientX = event.clientX;
      const clientY = event.clientY;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => applyMove(clientX, clientY));
    };

    const onUp = (event: PointerEvent) => {
      const gesture = gestureRef.current;
      if (!gesture || event.pointerId !== gesture.pointerId) return;
      finish(event.clientX, event.clientY, event.type === "pointercancel");
    };

    window.addEventListener("pointermove", onMove, true);
    window.addEventListener("pointerup", onUp, true);
    window.addEventListener("pointercancel", onUp, true);
    return () => {
      cancelAnimationFrame(frame);
      gestureRef.current = null;
      setCursor(null);
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onUp, true);
      window.removeEventListener("pointercancel", onUp, true);
    };
  }, [toBoardPoint, commit, saveNow, boardSize]);

  const onSurfacePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!readyRef.current || event.button !== 0 || gestureRef.current) return;
      if (event.target !== event.currentTarget) return;
      const trash = trashRef.current;
      if (trash && containsPoint({ x: event.clientX, y: event.clientY }, trash.getBoundingClientRect())) return;
      const point = toBoardPoint(event.clientX, event.clientY);
      if (!point) return;
      capturePointer(event.currentTarget, event.pointerId);
      gestureRef.current = { kind: "creating", pointerId: event.pointerId, start: point, current: point };
      setSelectedId(null);
      setGestureState({ kind: "creating" });
      setDraftRect(placeAtPoint(point, sizeById(sizeIdRef.current), boardSize()));
    },
    [toBoardPoint, boardSize],
  );

  const onHeaderPointerDown = useCallback(
    (note: Note, event: ReactPointerEvent<HTMLElement>) => {
      if (!readyRef.current || event.button !== 0 || gestureRef.current) return;
      event.stopPropagation();
      event.preventDefault();
      const point = toBoardPoint(event.clientX, event.clientY);
      if (!point) return;
      capturePointer(event.currentTarget, event.pointerId);
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      bringToFront(note.id);
      gestureRef.current = {
        kind: "moving",
        pointerId: event.pointerId,
        noteId: note.id,
        offsetX: point.x - note.x,
        offsetY: point.y - note.y,
        originX: note.x,
        originY: note.y,
        overTrash: false,
      };
      setGestureState({ kind: "moving", noteId: note.id, overTrash: false });
      setCursor("moving");
    },
    [toBoardPoint, bringToFront],
  );

  const onResizePointerDown = useCallback(
    (note: Note, event: ReactPointerEvent<HTMLElement>) => {
      if (!readyRef.current || event.button !== 0 || gestureRef.current) return;
      event.stopPropagation();
      event.preventDefault();
      const point = toBoardPoint(event.clientX, event.clientY);
      if (!point) return;
      capturePointer(event.currentTarget, event.pointerId);
      bringToFront(note.id);
      gestureRef.current = {
        kind: "resizing",
        pointerId: event.pointerId,
        noteId: note.id,
        origin: { x: note.x, y: note.y, width: note.width, height: note.height },
        startPointer: point,
      };
      setGestureState({ kind: "resizing", noteId: note.id });
      setCursor("resizing");
    },
    [toBoardPoint, bringToFront],
  );

  const onTextChange = useCallback(
    (id: string, text: string) => {
      commit((prev) => patchNote(prev, id, (note) => (note.text === text ? note : { ...note, text })));
    },
    [commit],
  );

  const onColorChange = useCallback(
    (id: string, color: NoteColor) => {
      commit((prev) => patchNote(prev, id, (note) => (note.color === color ? note : { ...note, color })));
    },
    [commit],
  );

  const resizeBy = useCallback(
    (id: string, dw: number, dh: number) => {
      const bounds = boardSize();
      commit((prev) =>
        patchNote(prev, id, (note) => {
          const width = clampSize(note.width + dw, MIN_WIDTH, Math.max(MIN_WIDTH, bounds.width - note.x));
          const height = clampSize(note.height + dh, MIN_HEIGHT, Math.max(MIN_HEIGHT, bounds.height - note.y));
          if (width === note.width && height === note.height) return note;
          return { ...note, width, height };
        }),
      );
      saveNow();
    },
    [commit, saveNow, boardSize],
  );

  return {
    surfaceRef,
    trashRef,
    notes,
    ready,
    color,
    setColor,
    sizeId,
    setSizeId,
    selectedId,
    focusId,
    draftRect,
    gesture: gestureState,
    onSurfacePointerDown,
    onHeaderPointerDown,
    onResizePointerDown,
    onTextChange,
    onColorChange,
    onNoteFocus: bringToFront,
    resizeBy,
  };
}

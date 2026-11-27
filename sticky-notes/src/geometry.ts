export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Size {
  readonly width: number;
  readonly height: number;
}

export interface Rect extends Point, Size {}

export const DRAG_THRESHOLD_PX = 8;

export function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(max, Math.max(min, value));
}

export function rectFromPoints(start: Point, current: Point): Rect {
  return {
    x: Math.min(start.x, current.x),
    y: Math.min(start.y, current.y),
    width: Math.abs(current.x - start.x),
    height: Math.abs(current.y - start.y),
  };
}

export function isClick(start: Point, current: Point, threshold = DRAG_THRESHOLD_PX): boolean {
  return Math.abs(current.x - start.x) < threshold && Math.abs(current.y - start.y) < threshold;
}

export function clampRectToBoard(rect: Rect, board: Size, min: Size): Rect {
  if (board.width < min.width || board.height < min.height) {
    return {
      x: Math.max(0, rect.x),
      y: Math.max(0, rect.y),
      width: Math.max(min.width, rect.width),
      height: Math.max(min.height, rect.height),
    };
  }

  const width = clamp(rect.width, min.width, board.width);
  const height = clamp(rect.height, min.height, board.height);
  return {
    x: clamp(rect.x, 0, board.width - width),
    y: clamp(rect.y, 0, board.height - height),
    width,
    height,
  };
}

export function placeAtPoint(point: Point, size: Size, board: Size): Rect {
  return clampRectToBoard(
    {
      x: point.x - size.width / 2,
      y: point.y - size.height / 2,
      width: size.width,
      height: size.height,
    },
    board,
    size,
  );
}

export function creationRect(start: Point, current: Point, board: Size, preset: Size, min: Size): Rect {
  if (isClick(start, current)) return placeAtPoint(start, preset, board);
  return clampRectToBoard(rectFromPoints(start, current), board, min);
}

export function clampPosition(position: Point, note: Size, board: Size): Point {
  return {
    x: clamp(position.x, 0, Math.max(0, board.width - note.width)),
    y: clamp(position.y, 0, Math.max(0, board.height - note.height)),
  };
}

export function containsPoint(
  point: Point,
  rect: { left: number; top: number; right: number; bottom: number },
  slop = 0,
): boolean {
  return (
    point.x >= rect.left - slop &&
    point.x <= rect.right + slop &&
    point.y >= rect.top - slop &&
    point.y <= rect.bottom + slop
  );
}

export function resizeFromOrigin(
  origin: Rect,
  startPointer: Point,
  currentPointer: Point,
  board: Size,
  min: Size,
): Size {
  const maxWidth = Math.max(min.width, board.width - origin.x);
  const maxHeight = Math.max(min.height, board.height - origin.y);
  return {
    width: clamp(origin.width + (currentPointer.x - startPointer.x), min.width, maxWidth),
    height: clamp(origin.height + (currentPointer.y - startPointer.y), min.height, maxHeight),
  };
}

export function roundRect(rect: Rect): Rect {
  return {
    x: Math.round(rect.x),
    y: Math.round(rect.y),
    width: Math.round(rect.width),
    height: Math.round(rect.height),
  };
}

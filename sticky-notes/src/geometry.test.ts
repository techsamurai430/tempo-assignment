import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  clampRectToBoard,
  containsPoint,
  creationRect,
  isClick,
  placeAtPoint,
  rectFromPoints,
  resizeFromOrigin,
} from "./geometry.ts";

const board = { width: 800, height: 600 };
const min = { width: 140, height: 110 };
const preset = { width: 240, height: 190 };

describe("creationRect", () => {
  it("places the preset around a click and keeps it on the board", () => {
    const rect = creationRect({ x: 20, y: 30 }, { x: 24, y: 33 }, board, preset, min);
    assert.equal(isClick({ x: 20, y: 30 }, { x: 24, y: 33 }), true);
    assert.deepEqual(rect, placeAtPoint({ x: 20, y: 30 }, preset, board));
    assert.equal(rect.x, 0);
    assert.equal(rect.y, 0);
    assert.equal(rect.width, 240);
    assert.equal(rect.height, 190);
  });

  it("uses the drawn rectangle once the pointer passes the click threshold", () => {
    const rect = creationRect({ x: 100, y: 80 }, { x: 360, y: 300 }, board, preset, min);
    assert.deepEqual(rect, { x: 100, y: 80, width: 260, height: 220 });
  });

  it("expands a short drag to the minimum size and shifts it back inside the board", () => {
    const rect = creationRect({ x: 780, y: 560 }, { x: 700, y: 500 }, board, preset, min);
    assert.equal(rect.width, 140);
    assert.equal(rect.height, 110);
    assert.equal(rect.x, 660);
    assert.equal(rect.y, 490);
  });
});

describe("rectFromPoints", () => {
  it("normalizes a drag that moves up and left", () => {
    assert.deepEqual(rectFromPoints({ x: 50, y: 40 }, { x: 20, y: 10 }), {
      x: 20,
      y: 10,
      width: 30,
      height: 30,
    });
  });
});

describe("resizeFromOrigin", () => {
  it("grows from the grabbed corner and does not pass the board", () => {
    const size = resizeFromOrigin(
      { x: 500, y: 400, width: 200, height: 150 },
      { x: 700, y: 550 },
      { x: 900, y: 800 },
      board,
      min,
    );
    assert.deepEqual(size, { width: 300, height: 200 });
  });

  it("does not shrink past the minimum", () => {
    const size = resizeFromOrigin(
      { x: 40, y: 40, width: 200, height: 180 },
      { x: 240, y: 220 },
      { x: 50, y: 50 },
      board,
      min,
    );
    assert.deepEqual(size, { width: 140, height: 110 });
  });
});

describe("containsPoint", () => {
  it("includes a slop margin around the rectangle", () => {
    const zone = { left: 10, top: 10, right: 20, bottom: 20 };
    assert.equal(containsPoint({ x: 8, y: 15 }, zone, 0), false);
    assert.equal(containsPoint({ x: 8, y: 15 }, zone, 4), true);
  });
});

describe("clampRectToBoard", () => {
  it("leaves an in-bounds rectangle unchanged", () => {
    const rect = { x: 10, y: 12, width: 200, height: 160 };
    assert.deepEqual(clampRectToBoard(rect, board, min), rect);
  });
});

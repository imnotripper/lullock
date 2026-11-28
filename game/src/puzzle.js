// The puzzle: one slow rotating loop on a 3x3 night-sky grid. The eight tiles around the
// sleeping moon each carry a thread with two ends; turning a tile turns its thread a quarter
// turn. Two neighbouring tiles connect when each points a thread end at the other. When all
// eight ring neighbours are connected the thread is one unbroken ring and the session is done.
//
// Directions are 0 north, 1 east, 2 south, 3 west. A tile's piece is its two end directions
// at rotation 0; rotating adds the rotation to each. Corner tiles bend the thread around a
// corner, straight tiles run it across. The solved rotation of each tile is fixed by the ring:
// corners point at their two ring neighbours, edges run along their side of the ring.

import { createRandom } from './random.js';

export const NORTH = 0;
export const EAST = 1;
export const SOUTH = 2;
export const WEST = 3;

/** Row and column step for each direction. */
export const STEP_ROW = [-1, 0, 1, 0];
export const STEP_COL = [0, 1, 0, -1];

export const opposite = (direction) => (direction + 2) % 4;

/**
 * The eight ring tiles in ring order, each with its piece kind and its solved rotation.
 * The centre (1, 1) is the moon, not a tile.
 */
export const TILES = [
  { row: 0, col: 0, kind: 'corner', solved: 1 },
  { row: 0, col: 1, kind: 'straight', solved: 1 },
  { row: 0, col: 2, kind: 'corner', solved: 2 },
  { row: 1, col: 2, kind: 'straight', solved: 0 },
  { row: 2, col: 2, kind: 'corner', solved: 3 },
  { row: 2, col: 1, kind: 'straight', solved: 1 },
  { row: 2, col: 0, kind: 'corner', solved: 0 },
  { row: 1, col: 0, kind: 'straight', solved: 0 },
];

/** The ring adjacencies, as pairs of tile indexes into TILES, in ring order. */
export const RING = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0],
];

/** End directions of each piece kind at rotation 0. */
const BASE_ENDS = {
  corner: [NORTH, EAST],
  straight: [NORTH, SOUTH],
};

/** The end directions of a tile at its current rotation. */
export function tileEnds(tile) {
  const base = BASE_ENDS[tile.kind];
  return [((base[0] + tile.rotation) % 4), ((base[1] + tile.rotation) % 4)];
}

/** True when the tile's thread points at the given direction. */
export function tilePoints(tile, direction) {
  return tileEnds(tile).includes(direction);
}

function tileAt(state, row, col) {
  return state.tiles.find((tile) => tile.row === row && tile.col === col) ?? null;
}

/** The direction from one tile to its neighbour, or null when they are not adjacent. */
function directionTo(a, b) {
  for (let d = 0; d < 4; d += 1) {
    if (a.row + STEP_ROW[d] === b.row && a.col + STEP_COL[d] === b.col) return d;
  }
  return null;
}

/**
 * Count the ring adjacencies that are connected, and mark each tile with how many of its
 * two ends are connected, so the renderer can light settled tiles.
 */
export function countConnections(state) {
  let connected = 0;
  for (const tile of state.tiles) tile.links = 0;
  for (const [aIndex, bIndex] of RING) {
    const a = state.tiles[aIndex];
    const b = state.tiles[bIndex];
    const d = directionTo(a, b);
    if (d === null) continue;
    if (tilePoints(a, d) && tilePoints(b, opposite(d))) {
      connected += 1;
      a.links += 1;
      b.links += 1;
    }
  }
  state.connections = connected;
  return connected;
}

/** A fresh puzzle: every tile scrambled one to three quarter turns off its solved rotation. */
export function createWorld(seed) {
  const random = createRandom(seed);
  const tiles = TILES.map((spec) => ({
    row: spec.row,
    col: spec.col,
    kind: spec.kind,
    solved: spec.solved,
    rotation: (spec.solved + 1 + Math.floor(random() * 3)) % 4,
    /** The rotation the renderer is animating toward; equals rotation when settled. */
    shown: 0,
    /** Seconds left in the current turn animation; 0 when the tile is still. */
    turning: 0,
    /** How many of the tile's two ends are connected; recomputed after every turn. */
    links: 0,
  }));
  for (const tile of tiles) tile.shown = tile.rotation;
  const state = { tiles, connections: 0, seed };
  countConnections(state);
  return state;
}

/** Turn one tile a quarter turn clockwise; returns false when the tile is already turning. */
export function turnTile(state, index) {
  const tile = state.tiles[index];
  if (tile.turning > 0) return false;
  tile.rotation = (tile.rotation + 1) % 4;
  tile.turning = 1;
  return true;
}

/** Advance the turn animations by dt seconds; returns true while any tile is still turning. */
export function stepWorld(state, dt, turnSeconds) {
  let moving = false;
  for (const tile of state.tiles) {
    if (tile.turning <= 0) continue;
    tile.turning = Math.max(0, tile.turning - dt / turnSeconds);
    const done = 1 - tile.turning;
    const eased = 1 - (1 - done) * (1 - done);
    tile.shown = (tile.rotation - 1 + eased + 4) % 4;
    if (tile.turning === 0) tile.shown = tile.rotation;
    moving = true;
  }
  if (!moving) countConnections(state);
  return moving;
}

/** True when the thread is one unbroken ring: all eight neighbours connected. */
export function isSolved(state) {
  return state.connections >= RING.length;
}

/** How far the night has deepened, 0 at the first turn and 1 when the ring closes. */
export function dimLevel(state) {
  return state.connections / RING.length;
}

/**
 * Rotate the first unsolved tile one step toward its solved rotation. Used by the
 * screenshot autopilot, which plays the real rules forward; returns false when solved.
 */
export function solveStep(state) {
  for (let index = 0; index < state.tiles.length; index += 1) {
    const tile = state.tiles[index];
    if (tile.rotation === tile.solved) continue;
    tile.rotation = (tile.rotation + 1) % 4;
    tile.shown = tile.rotation;
    countConnections(state);
    return true;
  }
  return false;
}

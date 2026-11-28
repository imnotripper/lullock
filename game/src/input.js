// Pointer and keyboard input. A click turns the tile under the pointer; arrow keys move a
// focus ring and Space or Enter turns the focused tile. M toggles sound, R starts a new sky.
// Nothing here hurries the player: every action is one slow turn at a time.

import { GRID } from './config.js';

/** The tile under a point in canvas logical coordinates, or null. */
export function tileAtPoint(world, x, y) {
  for (const tile of world.tiles) {
    const left = GRID.x + tile.col * (GRID.cell + GRID.gap);
    const top = GRID.y + tile.row * (GRID.cell + GRID.gap);
    if (x >= left && x < left + GRID.cell && y >= top && y < top + GRID.cell) return tile;
  }
  return null;
}

/** Move the keyboard focus one tile in the given direction, staying on the ring. */
export function moveFocus(ui, world, rowStep, colStep) {
  const order = world.tiles;
  const current = order.indexOf(ui.focus);
  const from = current === -1 ? { row: 1, col: 0 } : order[current];
  let best = null;
  let bestScore = Infinity;
  for (const tile of order) {
    const rowDelta = tile.row - from.row;
    const colDelta = tile.col - from.col;
    if (rowStep !== 0 && Math.sign(rowDelta) !== rowStep) continue;
    if (colStep !== 0 && Math.sign(colDelta) !== colStep) continue;
    if (rowStep !== 0 && colStep === 0 && colDelta !== 0) continue;
    if (colStep !== 0 && rowStep === 0 && rowDelta !== 0) continue;
    const score = Math.abs(rowDelta) + Math.abs(colDelta);
    if (score > 0 && score < bestScore) {
      bestScore = score;
      best = tile;
    }
  }
  if (best) ui.focus = best;
}

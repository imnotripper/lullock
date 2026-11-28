// Everything the eye sees, drawn on one canvas in a fixed 1280x720 logical field. The sky
// is bright at the first turn and darkens as connections settle; the tiles keep their own
// glow, so the puzzle stays readable while the room grows quiet around it.

import { BREATH, FIELD, FONT, GRID, PALETTE } from './config.js';
import { createRandom } from './random.js';
import { EAST, NORTH, SOUTH, WEST, dimLevel, tileEnds } from './puzzle.js';

const STAR_COUNT = 110;
const FIREFLY_COUNT = 9;

function skyStars(seed) {
  const random = createRandom(seed * 31 + 7);
  const stars = [];
  for (let index = 0; index < STAR_COUNT; index += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      radius: 0.6 + random() * 1.5,
      phase: random() * Math.PI * 2,
      speed: 0.4 + random() * 0.9,
      base: 0.25 + random() * 0.55,
    });
  }
  return stars;
}

function fireflies(seed) {
  const random = createRandom(seed * 17 + 3);
  const flies = [];
  for (let index = 0; index < FIREFLY_COUNT; index += 1) {
    flies.push({
      x: random() * FIELD.width,
      y: FIELD.height * 0.55 + random() * FIELD.height * 0.4,
      drift: 18 + random() * 30,
      speed: 0.08 + random() * 0.12,
      phase: random() * Math.PI * 2,
    });
  }
  return flies;
}

export function createScene(seed) {
  return { stars: skyStars(seed), flies: fireflies(seed) };
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function tileRect(tile) {
  return {
    x: GRID.x + tile.col * (GRID.cell + GRID.gap),
    y: GRID.y + tile.row * (GRID.cell + GRID.gap),
    size: GRID.cell,
  };
}

/** The point on a tile's edge a thread end touches, for a direction at rotation 0. */
function edgePoint(rect, direction) {
  const pad = 16;
  const centre = rect.x + rect.size / 2;
  const middle = rect.y + rect.size / 2;
  if (direction === NORTH) return { x: centre, y: rect.y + pad };
  if (direction === EAST) return { x: rect.x + rect.size - pad, y: middle };
  if (direction === SOUTH) return { x: centre, y: rect.y + rect.size - pad };
  return { x: rect.x + pad, y: middle };
}

function drawThread(ctx, tile) {
  const rect = tileRect(tile);
  const centre = { x: rect.x + rect.size / 2, y: rect.y + rect.size / 2 };
  // The thread is drawn at its base orientation and the whole drawing is rotated by the
  // tile's shown turn, so the picture always matches the puzzle's own rotation exactly,
  // mid-turn included: the ends below are the piece's ends at rotation 0.
  const ends = tileEnds({ kind: tile.kind, rotation: 0 });
  const lit = tile.links === 2;
  const half = tile.links === 1;
  ctx.save();
  ctx.translate(centre.x, centre.y);
  ctx.rotate((tile.shown % 4) * Math.PI / 2);
  ctx.translate(-centre.x, -centre.y);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = lit ? PALETTE.threadLit : half ? '#b49a55' : PALETTE.threadDim;
  ctx.lineWidth = lit ? 8 : 6;
  if (lit) {
    ctx.shadowColor = PALETTE.threadGlow;
    ctx.shadowBlur = 18;
  }
  const first = edgePoint(rect, ends[0]);
  const second = edgePoint(rect, ends[1]);
  ctx.beginPath();
  if (tile.kind === 'straight') {
    ctx.moveTo(first.x, first.y);
    ctx.lineTo(second.x, second.y);
  } else {
    // A corner thread is an arc around the tile corner between its ends: both edge points
    // sit the same distance from that corner, so the arc stays inside the tile.
    const cornerX = ends.includes(EAST) ? rect.x + rect.size : rect.x;
    const cornerY = ends.includes(SOUTH) ? rect.y + rect.size : rect.y;
    const radius = Math.hypot(rect.size / 2 - 16, 16);
    const startAngle = Math.atan2(first.y - cornerY, first.x - cornerX);
    const endAngle = Math.atan2(second.y - cornerY, second.x - cornerX);
    ctx.arc(cornerX, cornerY, radius, startAngle, endAngle, true);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
  // A small star where each thread end meets the tile's edge.
  for (const direction of ends) {
    const point = edgePoint(rect, direction);
    ctx.beginPath();
    ctx.fillStyle = lit ? PALETTE.threadGlow : PALETTE.threadDim;
    ctx.arc(point.x, point.y, lit ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMoon(ctx, dim, timeMs) {
  const rect = { x: GRID.x + 1 * (GRID.cell + GRID.gap), y: GRID.y + 1 * (GRID.cell + GRID.gap), size: GRID.cell };
  const centre = { x: rect.x + rect.size / 2, y: rect.y + rect.size / 2 };
  const breathe = 1 + 0.02 * Math.sin(timeMs / 1400);
  const glow = ctx.createRadialGradient(centre.x, centre.y, 10, centre.x, centre.y, 120);
  glow.addColorStop(0, `rgba(255, 246, 216, ${0.28 * (1 - dim * 0.6)})`);
  glow.addColorStop(1, 'rgba(255, 246, 216, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(centre.x - 120, centre.y - 120, 240, 240);
  ctx.beginPath();
  ctx.fillStyle = PALETTE.moon;
  ctx.arc(centre.x, centre.y, 50 * breathe, 0, Math.PI * 2);
  ctx.fill();
  // Closed eyes and a resting mouth: the moon is already asleep, and stays asleep.
  ctx.strokeStyle = '#8a7f5e';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const eyeX of [centre.x - 18, centre.x + 18]) {
    ctx.beginPath();
    ctx.arc(eyeX, centre.y - 8, 8, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(centre.x, centre.y + 14, 10, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
}

function drawSky(ctx, scene, dim, timeMs) {
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  gradient.addColorStop(0, PALETTE.skyTop);
  gradient.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const seconds = timeMs / 1000;
  for (const star of scene.stars) {
    const twinkle = star.base + 0.25 * Math.sin(seconds * star.speed + star.phase);
    ctx.globalAlpha = Math.max(0.05, twinkle * (1 - dim * 0.55));
    ctx.fillStyle = PALETTE.star;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const fly of scene.flies) {
    const x = fly.x + Math.sin(seconds * fly.speed + fly.phase) * fly.drift;
    const y = fly.y + Math.cos(seconds * fly.speed * 0.7 + fly.phase) * 10;
    ctx.globalAlpha = 0.25 * (1 - dim * 0.5) * (0.6 + 0.4 * Math.sin(seconds * 0.9 + fly.phase));
    ctx.fillStyle = '#e8d9a0';
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function nightLine(connections) {
  if (connections === 0) return 'turn a tile — the thread is waiting';
  if (connections < 4) return 'the night deepens, a little at a time';
  if (connections < 8) return 'almost asleep — keep turning, slowly';
  return 'the ring is whole — breathe';
}

function drawPlay(ctx, scene, world, ui, timeMs) {
  const dim = dimLevel(world);
  drawSky(ctx, scene, dim, timeMs);
  drawMoon(ctx, dim, timeMs);
  for (const tile of world.tiles) {
    const rect = tileRect(tile);
    const hovered = ui.hover === tile;
    const focused = ui.focus === tile;
    ctx.beginPath();
    ctx.fillStyle = hovered ? PALETTE.tileHover : PALETTE.tile;
    roundRect(ctx, rect.x, rect.y, rect.size, rect.size, 18);
    ctx.fill();
    ctx.strokeStyle = tile.links === 2 ? PALETTE.threadLit : PALETTE.tileEdge;
    ctx.lineWidth = tile.links === 2 ? 2.5 : 1.5;
    ctx.stroke();
    drawThread(ctx, tile);
    if (focused) {
      ctx.save();
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = PALETTE.muted;
      ctx.lineWidth = 2;
      roundRect(ctx, rect.x - 6, rect.y - 6, rect.size + 12, rect.size + 12, 22);
      ctx.stroke();
      ctx.restore();
    }
  }
  // The night deepens over the whole scene, but never so far the puzzle goes unreadable.
  if (dim > 0) {
    ctx.fillStyle = `rgba(4, 6, 16, ${dim * 0.3})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'center';
  ctx.font = `28px ${FONT}`;
  ctx.fillText('Lullock', FIELD.width / 2, 56);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `17px ${FONT}`;
  ctx.fillText(nightLine(world.connections), FIELD.width / 2, 658);
  ctx.textAlign = 'left';
  ctx.font = `14px ${FONT}`;
  ctx.fillText('click a tile to turn it · arrow keys + space work too · M sound · R new sky', 24, 690);
  if (ui.muted) {
    ctx.textAlign = 'right';
    ctx.fillText('quiet', FIELD.width - 24, 56);
  }
}

function drawTitle(ctx, scene, world, timeMs) {
  drawPlay(ctx, scene, world, { hover: null, focus: null, muted: false }, timeMs);
  ctx.fillStyle = 'rgba(5, 7, 18, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `64px ${FONT}`;
  ctx.fillText('Lullock', FIELD.width / 2, 250);
  ctx.fillStyle = PALETTE.threadGlow;
  ctx.font = `22px ${FONT}`;
  ctx.fillText('a bedtime puzzle that dims you to sleep', FIELD.width / 2, 296);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `18px ${FONT}`;
  ctx.fillText('Turn the tiles until the thread is one unbroken ring around the moon.', FIELD.width / 2, 360);
  ctx.fillText('The room will grow darker and quieter as the ring closes. Then breathe.', FIELD.width / 2, 388);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `19px ${FONT}`;
  ctx.fillText('click anywhere to begin', FIELD.width / 2, 452);
}

function drawBreath(ctx, scene, world, breath, timeMs) {
  const dim = dimLevel(world);
  drawSky(ctx, scene, 1, timeMs);
  ctx.fillStyle = 'rgba(4, 5, 14, 0.82)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const centre = { x: FIELD.width / 2, y: 330 };
  if (!breath.done) {
    const cycle = BREATH.inSeconds + BREATH.outSeconds;
    const inCycle = breath.elapsed % cycle;
    const breathingIn = inCycle < BREATH.inSeconds;
    const phase = breathingIn ? inCycle / BREATH.inSeconds : (inCycle - BREATH.inSeconds) / BREATH.outSeconds;
    const eased = breathingIn ? 1 - (1 - phase) * (1 - phase) : phase * phase;
    const radius = 62 + eased * 96;
    ctx.beginPath();
    ctx.strokeStyle = PALETTE.breathRing;
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 2;
    ctx.arc(centre.x, centre.y, 168, 0, Math.PI * 2);
    ctx.stroke();
    const glow = ctx.createRadialGradient(centre.x, centre.y, 10, centre.x, centre.y, radius);
    glow.addColorStop(0, 'rgba(205, 214, 244, 0.28)');
    glow.addColorStop(1, 'rgba(205, 214, 244, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(centre.x - radius - 20, centre.y - radius - 20, (radius + 20) * 2, (radius + 20) * 2);
    ctx.beginPath();
    ctx.fillStyle = 'rgba(205, 214, 244, 0.85)';
    ctx.arc(centre.x, centre.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.font = `30px ${FONT}`;
    ctx.fillText(breathingIn ? 'breathe in…' : 'breathe out…', centre.x, 600);
    for (let index = 0; index < BREATH.count; index += 1) {
      ctx.beginPath();
      ctx.fillStyle = index < breath.completed ? PALETTE.threadLit : 'rgba(205, 214, 244, 0.35)';
      ctx.arc(FIELD.width / 2 - 54 + index * 36, 648, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    void dim;
  } else {
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.font = `44px ${FONT}`;
    ctx.fillText('Good night.', centre.x, centre.y - 10);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `19px ${FONT}`;
    ctx.fillText('the light stays low — press R to turn the sky again', centre.x, centre.y + 40);
  }
}

/** Draw the current screen: title, play, or the breathing cue that closes the session. */
export function draw(ctx, scene, world, ui, timeMs) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  if (ui.screen === 'title') drawTitle(ctx, scene, world, timeMs);
  else if (ui.screen === 'breath') drawBreath(ctx, scene, world, ui.breath, timeMs);
  else drawPlay(ctx, scene, world, ui, timeMs);
}

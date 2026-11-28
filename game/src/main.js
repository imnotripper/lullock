// The session loop: a fixed-step simulation, three screens (title, play, breathing cue),
// and the slow dimming that ties them together. A screenshot query (?shot=start|play|end)
// stages one deterministic scene and draws it once, instead of running the loop.

import { BREATH, FIELD, GRID, STEP, TURN_SECONDS, SETTLE_SECONDS } from './config.js';
import { createSound, ensureSound, setDim, chimeTurn, chimeSettle, breathSwell, toggleMute } from './sound.js';
import { createWorld, turnTile, stepWorld, isSolved, countConnections, dimLevel } from './puzzle.js';
import { createScene, draw } from './render.js';
import { moveFocus, tileAtPoint } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') ?? 7) || 7;

const scene = createScene(shotSeed);
const sound = createSound();

const ui = {
  screen: 'title',
  focus: null,
  hover: null,
  muted: false,
  breath: { elapsed: 0, completed: 0, done: false },
  settle: 0,
  lastConnections: 0,
};

let world = createWorld(shotSeed);
let scale = 1;
let offsetX = 0;
let offsetY = 0;

function resize() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.floor(canvas.clientWidth * ratio));
  canvas.height = Math.max(1, Math.floor(canvas.clientHeight * ratio));
  scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  offsetX = (canvas.width - FIELD.width * scale) / 2;
  offsetY = (canvas.height - FIELD.height * scale) / 2;
}

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  const ratioX = canvas.width / rect.width;
  const ratioY = canvas.height / rect.height;
  return {
    x: ((event.clientX - rect.left) * ratioX - offsetX) / scale,
    y: ((event.clientY - rect.top) * ratioY - offsetY) / scale,
  };
}

function announce(message) {
  status.textContent = message;
}

function startPlay() {
  ui.screen = 'play';
  ui.focus = world.tiles[0];
  announce('Lullock: turn the tiles until the thread is one unbroken ring.');
}

function newSky() {
  world = createWorld((Math.random() * 1e9) | 0);
  ui.screen = 'play';
  ui.focus = world.tiles[0];
  ui.settle = 0;
  ui.lastConnections = world.connections;
  setDim(sound, 0);
  announce('A new sky. Turn the tiles until the thread is one unbroken ring.');
}

function beginBreath() {
  ui.screen = 'breath';
  ui.breath = { elapsed: 0, completed: 0, done: false };
  breathSwell(sound, BREATH.inSeconds);
  announce('The ring is whole. Breathe in… and out.');
}

function onTurn(index) {
  ensureSound(sound);
  if (ui.screen === 'title') {
    startPlay();
    return;
  }
  if (ui.screen !== 'play') return;
  if (!turnTile(world, index)) return;
  chimeTurn(sound);
}

function afterTurnsSettled() {
  const before = ui.lastConnections;
  countConnections(world);
  ui.lastConnections = world.connections;
  setDim(sound, dimLevel(world));
  if (world.connections > before) {
    chimeSettle(sound);
    announce(`${world.connections} of 8 threads joined. The night deepens.`);
  }
}

canvas.addEventListener('pointermove', (event) => {
  const point = toLogical(event);
  ui.hover = ui.screen === 'play' ? tileAtPoint(world, point.x, point.y) : null;
  canvas.style.cursor = ui.hover ? 'pointer' : 'default';
});

canvas.addEventListener('pointerdown', (event) => {
  ensureSound(sound);
  if (ui.screen === 'title') {
    startPlay();
    return;
  }
  if (ui.screen !== 'play') return;
  const point = toLogical(event);
  const tile = tileAtPoint(world, point.x, point.y);
  if (tile) onTurn(world.tiles.indexOf(tile));
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'm' || event.key === 'M') {
    ensureSound(sound);
    ui.muted = toggleMute(sound);
    return;
  }
  if (event.key === 'r' || event.key === 'R') {
    ensureSound(sound);
    newSky();
    return;
  }
  if (ui.screen === 'title') {
    if (event.key === 'Enter' || event.key === ' ') {
      ensureSound(sound);
      startPlay();
    }
    return;
  }
  if (ui.screen !== 'play') return;
  if (event.key.startsWith('Arrow')) {
    event.preventDefault();
    if (!ui.focus) ui.focus = world.tiles[0];
    else if (event.key === 'ArrowUp') moveFocus(ui, world, -1, 0);
    else if (event.key === 'ArrowDown') moveFocus(ui, world, 1, 0);
    else if (event.key === 'ArrowLeft') moveFocus(ui, world, 0, -1);
    else if (event.key === 'ArrowRight') moveFocus(ui, world, 0, 1);
    return;
  }
  if (event.key === ' ' || event.key === 'Enter') {
    event.preventDefault();
    if (!ui.focus) ui.focus = world.tiles[0];
    else onTurn(world.tiles.indexOf(ui.focus));
  }
});

window.addEventListener('resize', resize);
resize();

if (shotName) {
  // One deterministic frame: the staged scene at a fixed moment, never the live loop.
  const staged = stageShot(shotName);
  world = staged.world;
  ui.screen = staged.screen;
  ui.breath = staged.breath ?? ui.breath;
  ui.lastConnections = world.connections;
  const fixedTime = shotName === 'end' ? 30000 : shotName === 'play' ? 20000 : 9000;
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  draw(ctx, scene, world, ui, fixedTime);
} else {
  let last = performance.now();
  let accumulator = 0;
  let elapsed = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      elapsed += STEP;
      if (ui.screen === 'play') {
        const moving = stepWorld(world, STEP, TURN_SECONDS);
        if (!moving) {
          afterTurnsSettled();
          if (isSolved(world)) {
            ui.settle += STEP;
            if (ui.settle >= SETTLE_SECONDS) beginBreath();
          } else {
            ui.settle = 0;
          }
        }
      } else if (ui.screen === 'breath' && !ui.breath.done) {
        const breath = ui.breath;
        const before = breath.completed;
        breath.elapsed += STEP;
        const cycle = BREATH.inSeconds + BREATH.outSeconds;
        breath.completed = Math.min(BREATH.count, Math.floor(breath.elapsed / cycle));
        if (breath.completed > before && breath.completed < BREATH.count) {
          breathSwell(sound, BREATH.inSeconds);
        }
        if (breath.elapsed >= BREATH.count * cycle) breath.done = true;
      }
    }
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    draw(ctx, scene, world, ui, now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

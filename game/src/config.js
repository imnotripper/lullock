// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The 3x3 night-sky grid: cell size, gap between tiles, and its top-left corner. */
export const GRID = { cell: 148, gap: 14, x: 404, y: 104 };

/** One click turns a tile a quarter turn; the turn eases over this many seconds. */
export const TURN_SECONDS = 0.45;

/** How long the finished ring glows before the breathing cue begins, in seconds. */
export const SETTLE_SECONDS = 1.4;

/** One slow breath: seconds in, seconds out, and how many breaths close the session. */
export const BREATH = { inSeconds: 5, outSeconds: 5, count: 4 };

/** The pentatonic notes a turning tile chimes, as frequencies in hertz. */
export const CHIME_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0];

/** The pad chord underneath the session, as frequencies in hertz. */
export const PAD_NOTES = [130.81, 196.0, 329.63];

/** The palette stays low-contrast on purpose: readable as the room darkens. */
export const PALETTE = {
  skyTop: '#1a2040',
  skyBottom: '#0b0e1d',
  star: '#dfe6ff',
  tile: '#232a4a',
  tileEdge: '#3a4470',
  tileHover: '#2e3760',
  threadDim: '#5d6a9e',
  threadLit: '#f2c94c',
  threadGlow: '#ffd97a',
  moon: '#f5eeda',
  moonGlow: '#fff6d8',
  text: '#e8ecf7',
  muted: '#9aa3c2',
  breathRing: '#cdd6f4',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

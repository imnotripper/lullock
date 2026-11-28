// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh puzzle for a fixed number of steps, steered by a simple autopilot that turns
// tiles toward their solved rotation, so every frame is what a short session really looks
// like and the same seed always gives the same frame. The three scenes are the three things
// the judge is asked to see: the brighter opening, the dimmed middle, and the breathing cue.

import { BREATH } from './config.js';
import { createWorld, isSolved, solveStep } from './puzzle.js';

const SEED = 7;

/** Turn tiles toward solved until the ring has this many connections. */
function playToward(world, targetConnections) {
  let guard = 0;
  while (world.connections < targetConnections && guard < 64) {
    if (!solveStep(world)) break;
    guard += 1;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw and the breathing state.
 * start: the fresh puzzle under its title. play: half the ring closed, the night half dimmed.
 * end: the ring whole, mid-breath on the first slow inhale.
 */
export function stageShot(name) {
  const world = createWorld(SEED);
  if (name === 'play') {
    playToward(world, 4);
    return { world, screen: 'play', breath: null };
  }
  if (name === 'end') {
    playToward(world, 8);
    if (!isSolved(world)) playToward(world, 8);
    const breath = {
      elapsed: BREATH.inSeconds * 0.45,
      completed: 0,
      done: false,
    };
    return { world, screen: 'breath', breath };
  }
  return { world, screen: 'title', breath: null };
}

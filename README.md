[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/imnotripper/lullock/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/imnotripper/lullock/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

# Lullock — a bedtime puzzle that dims you to sleep

A make.fun entry for the [Lullock bounty](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95): one slow rotating puzzle that gradually dims and quiets, and ends on a short breathing cue. No score, no timer, no fail state, no fast action — a calm wind-down for an adult who plays to switch off.

## How to play

Open the game (see Live demo below, or serve `game/` with any static server and open `index.html`):

- A 3×3 night sky holds eight tiles around a sleeping moon. Each tile carries a thread with two ends.
- **Click a tile** (or move with the arrow keys and press Space) to turn it a quarter turn.
- When two neighbouring tiles point their thread ends at each other, the threads join and glow gold. The sky grows a little darker and the sound a little quieter with every join.
- When all eight neighbours are joined, the thread is one unbroken ring — and the session closes with a short breathing cue: four slow breaths, in and out, then good night.
- **M** toggles sound, **R** starts a new sky.

Everything runs offline from static files: no build step, no network request, no account. Sound is synthesised live with WebAudio (a low pad chord, soft pentatonic chimes, a warm settle tone).

## Live demo

Play it in your browser, no install: https://imnotripper.github.io/lullock/game/

## How it is built

- `game/index.html` — the page, one canvas.
- `game/src/config.js` — every tuning number and colour in one place.
- `game/src/puzzle.js` — the ring puzzle: pieces, scrambling, connections, the solved state.
- `game/src/render.js` — everything the eye sees: sky, stars, tiles, threads, the moon, the dimming, the breathing cue.
- `game/src/sound.js` — the synthesised pad, chimes and breath swell.
- `game/src/input.js` — pointer and keyboard input.
- `game/src/shots.js` — the deterministic screenshot scenes.
- `game/src/main.js` — the session loop and the three screens.
- `main.ts` — the make.fun hand-in: copies `game/` and `screenshots/` and writes `dossier.json`.
- `screenshots/` — real renders of the game: the brighter opening, the dimmed middle, the breathing cue.

## License

MIT — see [LICENSE](LICENSE).

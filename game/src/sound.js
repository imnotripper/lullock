// The sound of the session: everything is synthesised with WebAudio, so the game loads no
// audio file and makes no network request. A low pad chord hums underneath, a soft pentatonic
// chime answers each turn, a warm dyad marks a new connection, and a slow swell follows the
// breathing cue. The pad and the chimes grow quieter as the night deepens, never louder.

import { BREATH, CHIME_NOTES, PAD_NOTES } from './config.js';

export function createSound() {
  return {
    context: null,
    master: null,
    padGain: null,
    muted: false,
    chimeIndex: 0,
    started: false,
  };
}

/** Create the audio context on the first user gesture; browsers forbid sound before one. */
export function ensureSound(sound) {
  if (sound.context) {
    if (sound.context.state === 'suspended') void sound.context.resume();
    return;
  }
  const AudioContext = window.AudioContext ?? window.webkitAudioContext;
  if (!AudioContext) return;
  const context = new AudioContext();
  const master = context.createGain();
  master.gain.value = sound.muted ? 0 : 0.9;
  master.connect(context.destination);
  const padGain = context.createGain();
  padGain.gain.value = 0.045;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 720;
  padGain.connect(filter);
  filter.connect(master);
  for (const frequency of PAD_NOTES) {
    const oscillator = context.createOscillator();
    oscillator.type = 'triangle';
    oscillator.frequency.value = frequency;
    oscillator.detune.value = (frequency % 7) - 3;
    oscillator.connect(padGain);
    oscillator.start();
  }
  sound.context = context;
  sound.master = master;
  sound.padGain = padGain;
  sound.started = true;
}

/** The pad quiets as the night deepens: dim 0 is full, dim 1 is a quarter as loud. */
export function setDim(sound, dim) {
  if (!sound.context || !sound.padGain) return;
  const target = 0.045 * (1 - 0.75 * dim);
  sound.padGain.gain.setTargetAtTime(target, sound.context.currentTime, 1.5);
}

function pluck(sound, frequency, volume, seconds) {
  if (!sound.context) return;
  const now = sound.context.currentTime;
  const oscillator = sound.context.createOscillator();
  oscillator.type = 'sine';
  oscillator.frequency.value = frequency;
  const gain = sound.context.createGain();
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  oscillator.connect(gain);
  gain.connect(sound.master);
  oscillator.start(now);
  oscillator.stop(now + seconds + 0.1);
}

/** One soft note per turn, walking up the pentatonic scale and back down. */
export function chimeTurn(sound) {
  if (!sound.context) return;
  const note = CHIME_NOTES[sound.chimeIndex % CHIME_NOTES.length];
  sound.chimeIndex += 1;
  pluck(sound, note, 0.09, 1.4);
}

/** A warm two-note dyad when a new connection settles. */
export function chimeSettle(sound) {
  if (!sound.context) return;
  pluck(sound, 659.25, 0.07, 2.2);
  pluck(sound, 987.77, 0.05, 2.6);
}

/** A slow swell that follows one breath: in while the circle grows, out as it shrinks. */
export function breathSwell(sound, phase) {
  if (!sound.context) return;
  const now = sound.context.currentTime;
  const oscillator = sound.context.createOscillator();
  oscillator.type = 'sine';
  oscillator.frequency.value = 220;
  const gain = sound.context.createGain();
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.035, now + phase * 0.8);
  gain.gain.linearRampToValueAtTime(0, now + phase);
  oscillator.connect(gain);
  gain.connect(sound.master);
  oscillator.start(now);
  oscillator.stop(now + phase + 0.1);
}

/** M toggles all sound; returns the new muted state. */
export function toggleMute(sound) {
  sound.muted = !sound.muted;
  if (sound.master) {
    sound.master.gain.setTargetAtTime(sound.muted ? 0 : 0.9, sound.context.currentTime, 0.1);
  }
  return sound.muted;
}

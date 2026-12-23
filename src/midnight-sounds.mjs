// Countdown to Midnight's sounds, all made on the spot: the clock's tick, two glasses meeting, a bright chime for a
// card won and a low one for a sip, a clock that strikes at midnight and fireworks over the results. Our own notes.
import { createSynth } from "./dragon-sounds.mjs";

const tick = (at) => [["noise", at, 0.03, 0.05, "bandpass", 2600, 1800], ["noise", at + 0.16, 0.03, 0.035, "bandpass", 1900, 1400]];
const clink = (at) => [[2489, at, 0.5, 0.05, "sine"], [3729.3, at + 0.01, 0.35, 0.025, "sine"], [3135.9, at + 0.07, 0.5, 0.03, "sine"]];
// One stroke of a tower clock: a low note with the bell's own crooked overtones.
const stroke = (at) => [[196, at, 1.5, 0.09, "sine"], [392, at, 1.1, 0.045, "sine"], [470.4, at, 0.9, 0.03, "sine"], [784, at, 0.5, 0.02, "sine"]];
// A rocket: a whistle on its way up, a thump and a crackle.
const rocket = (at, top) => [[420, at, 0.36, 0.022, "sine", top], ["noise", at + 0.38, 0.42, 0.1, "lowpass", 900, 140],
  ["noise", at + 0.5, 0.35, 0.03, "highpass", 3200, 5200]];

const cues = {
  tick: tick(0),
  reveal: [[587.33, 0, 0.18, 0.05, "sine"], [880, 0.09, 0.32, 0.05, "sine"]],
  win: [[1318.5, 0, 0.5, 0.06, "sine"], [1975.5, 0.05, 0.6, 0.035, "sine"], ...tick(0.3)],
  drink: [[392, 0, 0.16, 0.05, "triangle"], [293.66, 0.13, 0.32, 0.05, "triangle"], ...tick(0.42)],
  toast: [...clink(0), ...clink(0.14)],
  midnight: [...stroke(0), ...stroke(0.75), ...stroke(1.5)],
  end: [...rocket(0, 1700), ...rocket(0.55, 2100), ...rocket(1.05, 1500), ...clink(0.2),
    ...[523.25, 659.25, 783.99, 1046.5].map((note, index) => [note, 0.3 + index * 0.13, 0.7, 0.05, "triangle"])],
};

export const midnightCues = Object.keys(cues);

export function createMidnightSounds(AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext) {
  return createSynth(cues, AudioContext);
}

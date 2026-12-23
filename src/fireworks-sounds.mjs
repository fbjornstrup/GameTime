// Light the Fuse's sounds, all made on the spot: a fuse that fizzes and a whistle on the way up, then the bang with
// its crackle; two bangs for a double, a long roll for the big one and a sad little puff for a dud. The countdown
// ticks, and midnight has bells and everything the sky can hold.
import { createSynth } from "./dragon-sounds.mjs";

// The burst comes when the rocket has reached the top: the same moment as on screen (`flight` in src/Fireworks.jsx).
const top = 0.62;
const climb = (at = 0, volume = 0.05) => [["noise", at, 0.16, volume * 0.8, "highpass", 3200, 5200],
  [420, at + 0.06, top - 0.08, volume, "sine", 1750]];
const bang = (at, volume = 0.26) => [[128, at, 0.32, volume, "sine", 34], ["noise", at, 0.22, volume * 0.62, "lowpass", 2600, 260]];
// Sparks falling: a handful of short clicks, each a little later and a little softer.
const crackle = (at, count = 9, volume = 0.05) => Array.from({ length: count }, (_, index) => (
  ["noise", at + 0.09 + index * 0.055 + (index % 3) * 0.013, 0.03, volume * (1 - index / (count + 4)), "highpass", 3600 + (index % 4) * 900, 2400]
));
const bell = (at, note, volume = 0.05) => [[note, at, 1.5, volume, "sine"], [note * 2.76, at, 0.7, volume * 0.35, "sine"], [note * 5.4, at, 0.3, volume * 0.16, "sine"]];

const cues = {
  burst: [...climb(), ...bang(top), ...crackle(top)],
  double: [...climb(), ...climb(0.09, 0.03), ...bang(top, 0.22), ...bang(top + 0.17, 0.22), ...crackle(top + 0.17, 7)],
  battery: [...climb(), ...[0, 0.13, 0.24, 0.38, 0.5, 0.66].flatMap((at, index) => bang(top + at, 0.2 + (index % 3) * 0.04)), ...crackle(top + 0.2, 16, 0.06)],
  // It hisses, coughs and goes out.
  dud: [["noise", 0, 0.16, 0.04, "highpass", 3200, 5200], [420, 0.06, 0.34, 0.045, "sine", 900], ["noise", top, 0.34, 0.05, "bandpass", 700, 220],
    [233, top + 0.05, 0.16, 0.05, "triangle", 207], [196, top + 0.24, 0.42, 0.05, "triangle", 131]],
  tick: [[880, 0, 0.07, 0.07, "square", 860], [1760, 0, 0.05, 0.025, "sine"]],
  last: [[1174.7, 0, 0.11, 0.08, "square", 1150], [2349, 0, 0.08, 0.03, "sine"]],
  midnight: [...[0, 0.24, 0.5, 0.92, 1.1, 1.5].flatMap((at, index) => bang(at, 0.2 + (index % 2) * 0.05)), ...crackle(0.2, 22, 0.06),
    ...[0.1, 0.75, 1.4, 2.05].flatMap((at, index) => bell(at, index % 2 ? 392 : 523.25)),
    ...[523.25, 659.25, 783.99, 1046.5].map((note, index) => [note, 2.1 + index * 0.1, 0.8, 0.05, "triangle"])],
};

export const fireworksCues = Object.keys(cues);

export function createFireworksSounds(AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext) {
  return createSynth(cues, AudioContext);
}

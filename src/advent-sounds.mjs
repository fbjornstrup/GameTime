// The Advent Calendar's sounds, all made on the spot: a little creak and sleigh bells as a door opens, a bright
// chime for a door won, a low clink for one that makes someone drink, a sooty thud for coal, a giggle of notes for
// the nisse, a sparkle for a gift, bells for Christmas Eve and a jingle at the end. Our own notes, no carol.
import { createSynth } from "./dragon-sounds.mjs";

// Sleigh bells: a quick shimmer of high notes.
const bells = (at, volume = 0.03) => [2637, 3136, 2793.8, 3520, 2637, 3136]
  .map((note, index) => [note, at + index * 0.035, 0.12, volume, "sine"]);

const cues = {
  door: [["noise", 0, 0.22, 0.05, "bandpass", 300, 900], [196, 0, 0.18, 0.04, "triangle", 233], ...bells(0.16)],
  gift: [["noise", 0, 0.2, 0.04, "bandpass", 300, 900], ...[1046.5, 1318.5, 1568, 2093].map((note, index) => [note, 0.12 + index * 0.07, 0.3, 0.05, "sine"])],
  coal: [["noise", 0, 0.3, 0.12, "lowpass", 400, 120], [98, 0.02, 0.4, 0.14, "sine", 55]],
  nisse: [784, 988, 784, 1175, 988, 1568].map((note, index) => [note, index * 0.06, 0.1, 0.045, "square"]),
  finale: [...bells(0), ...[523.25, 659.25, 783.99, 1046.5].map((note, index) => [note, 0.25 + index * 0.12, 0.5, 0.05, "triangle"])],
  reveal: [[587.33, 0, 0.18, 0.05, "sine"], [880, 0.09, 0.32, 0.05, "sine"]],
  win: [[1318.5, 0, 0.5, 0.06, "sine"], [1975.5, 0.05, 0.6, 0.035, "sine"], ...bells(0.1, 0.02)],
  drink: [[392, 0, 0.16, 0.05, "triangle"], [293.66, 0.13, 0.32, 0.05, "triangle"]],
  end: [[659.25, 0, 0.16], [783.99, 0.16, 0.16], [880, 0.32, 0.16], [783.99, 0.48, 0.16], [1046.5, 0.64, 0.7]]
    .flatMap(([note, at, length]) => [[note, at, length + 0.1, 0.06, "triangle"], [note * 2, at, length, 0.02, "sine"]])
    .concat(bells(0.64)),
};

export const adventCues = Object.keys(cues);

export function createAdventSounds(AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext) {
  return createSynth(cues, AudioContext);
}

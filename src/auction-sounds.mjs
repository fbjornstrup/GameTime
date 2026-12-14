// Under the Hammer's sounds, all made on the spot: a paddle going up for a bid, a soft tap for no bid, two light
// knocks while the room holds its breath, the gavel coming down, a sparkle over it for a bid that was bang on,
// a little rise as the next lot comes up and a fanfare when everything is sold. Our own notes, no tune.
import { createSynth } from "./dragon-sounds.mjs";

// The gavel on its block: a low knock with the crack of wood on top.
const knock = (at, volume = 0.24) => [[190, at, 0.12, volume, "sine", 70], ["noise", at, 0.05, volume * 0.6, "bandpass", 1900, 700]];

const cues = {
  bid: [[660, 0, 0.07, 0.05, "triangle", 880], ["noise", 0, 0.04, 0.03, "bandpass", 2400, 1400]],
  pass: [[330, 0, 0.1, 0.05, "sine", 250], ["noise", 0, 0.12, 0.03, "bandpass", 1400, 600]],
  going: [...knock(0, 0.07), ...knock(0.42, 0.1)],
  hammer: [...knock(0), ...knock(0.17, 0.16), [523.25, 0.22, 0.3, 0.04, "triangle"], [783.99, 0.32, 0.45, 0.04, "triangle"]],
  spot: [...knock(0), ...[1046.5, 1318.5, 1568, 2093, 2637].map((note, index) => [note, 0.14 + index * 0.07, 0.34, 0.05, "sine"])],
  next: [392, 523.25, 659.25].map((note, index) => [note, index * 0.07, 0.2, 0.04, "triangle"]),
  end: [[523.25, 0, 0.18], [659.25, 0.16, 0.18], [783.99, 0.32, 0.18], [1046.5, 0.5, 0.8]]
    .map(([note, at, length]) => [note, at, length, 0.06, "triangle"]),
};

export const auctionCues = Object.keys(cues);

export function createAuctionSounds(AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext) {
  return createSynth(cues, AudioContext);
}

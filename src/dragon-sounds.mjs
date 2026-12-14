// Dragon's Teeth's sounds, all made on the spot: a heartbeat and a creak while a tooth is tugged, a pop
// when it comes out, a soft tap for a pass, a sparkle for the golden tooth, a gust for the dragon's breath
// and the tail, a crunch with a growl for the bite, a sour little fanfare after a bite that stings, and a
// soft rise when the teeth grow back. Audio support or permissions must never interrupt the game.

// A tone: [frequency, starts after (s), lasts (s), volume, wave, frequency it slides to].
// A rush of noise: ["noise", starts after, lasts, volume, filter, filter frequency from, filter frequency to].
const cues = {
  tug: [[62, 0, 0.16, 0.24, "sine", 44], [60, 0.2, 0.2, 0.2, "sine", 42], ["noise", 0.02, 0.5, 0.035, "bandpass", 480, 1500]],
  pull: [[520, 0, 0.09, 0.08, "sine", 1180], [1560, 0.05, 0.06, 0.03, "triangle"]],
  pass: [[330, 0, 0.1, 0.05, "sine", 250], ["noise", 0, 0.12, 0.03, "bandpass", 1400, 600]],
  gold: [[520, 0, 0.09, 0.07, "sine", 1180],
    ...[1318.5, 1568, 2093, 2637].map((note, index) => [note, 0.08 + index * 0.06, 0.32, 0.05, "sine"])],
  fire: [["noise", 0, 0.75, 0.22, "lowpass", 300, 2600], [70, 0, 0.6, 0.12, "sawtooth", 52]],
  swish: [["noise", 0, 0.38, 0.16, "bandpass", 2800, 500], [520, 0, 0.08, 0.05, "sine", 1100]],
  bite: [[150, 0, 0.28, 0.32, "sine", 38], ["noise", 0, 0.14, 0.22, "highpass", 1800, 900],
    [62, 0.08, 0.7, 0.1, "sawtooth", 46], [93, 0.1, 0.6, 0.05, "square", 70]],
  // Played with the bite, a moment after the crunch.
  sting: [[392, 0.42, 0.12, 0.07, "square", 370], [370, 0.56, 0.12, 0.07, "square", 349], [311.1, 0.7, 0.5, 0.08, "sawtooth", 233],
    ["noise", 0.42, 0.3, 0.05, "bandpass", 900, 2600]],
  regrow: [392, 523.25, 659.25, 783.99].map((note, index) => [note, index * 0.07, 0.22, 0.04, "triangle"]),
  end: [[523.25, 0, 0.18], [659.25, 0.16, 0.18], [783.99, 0.32, 0.18], [1046.5, 0.5, 0.8]]
    .map(([note, at, length]) => [note, at, length, 0.06, "triangle"]),
};

export const dragonCues = Object.keys(cues);

export function createDragonSounds(AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext) {
  return createSynth(cues, AudioContext);
}

// Plays a table of cues made of tones and rushes of noise, as above. The Advent Calendar has a table of its own.
export function createSynth(cues, AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext) {
  let audio;
  let muted = false;
  let noiseBuffer;
  const active = new Set();

  function stop() {
    for (const { source, nodes } of active) {
      source.onended = null;
      try { source.stop(); } catch { /* The sound may already have ended. */ }
      for (const node of [source, ...nodes]) node.disconnect();
    }
    active.clear();
  }

  function envelope(context, start, length, volume) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    gain.connect(context.destination);
    return gain;
  }

  function track(source, nodes, start, length) {
    const sound = { source, nodes };
    active.add(sound);
    source.onended = () => {
      active.delete(sound);
      for (const node of [source, ...nodes]) node.disconnect();
    };
    source.start(start);
    source.stop(start + length);
  }

  function tone(context, [frequency, offset, length, volume, type, slide]) {
    const start = context.currentTime + offset;
    const oscillator = context.createOscillator();
    const gain = envelope(context, start, length, volume);
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slide) oscillator.frequency.exponentialRampToValueAtTime(slide, start + length);
    oscillator.connect(gain);
    track(oscillator, [gain], start, length);
  }

  function noise(context, [, offset, length, volume, type, from, to]) {
    const start = context.currentTime + offset;
    if (!noiseBuffer) {
      noiseBuffer = context.createBuffer(1, Math.floor(context.sampleRate * 0.8), context.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let index = 0; index < data.length; index++) data[index] = Math.random() * 2 - 1;
    }
    const source = context.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + length);
    const gain = envelope(context, start, length, volume);
    source.connect(filter);
    filter.connect(gain);
    track(source, [filter, gain], start, length);
  }

  function ready() {
    if (muted || !AudioContext) return null;
    try {
      audio ??= new AudioContext();
      // A phone also pauses sound after a call or a switch to another app ("interrupted").
      if (audio.state !== "running") void audio.resume().catch(() => {});
      return audio;
    } catch {
      return null;
    }
  }

  return {
    play(name) {
      const parts = cues[name];
      const context = parts && ready();
      if (!context) return;
      try {
        for (const part of parts) {
          if (part[0] === "noise") noise(context, part);
          else tone(context, part);
        }
      } catch {
        stop();
      }
    },
    // Called on the first tap or key press, so the browser lets later sounds through.
    unlock() { ready(); },
    setMuted(value) {
      muted = value;
      if (muted) stop();
    },
    dispose() {
      stop();
      if (audio) {
        try { void audio.close().catch(() => {}); } catch { /* Already closed. */ }
        audio = null;
      }
    },
  };
}

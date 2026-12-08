// When the names change while Truth or Dare picks the next friend, in milliseconds from the start:
// quick at first, then slower and slower until the last change lands on the friend.
export function shuffleTicks(duration) {
  const ticks = [];
  for (let time = 0; time < duration - 60;) {
    ticks.push(Math.round(time));
    time += 55 + 210 * (time / duration) ** 1.6;
  }
  return ticks;
}

// Light ticks while the names shuffle and a short chime when the friend is picked. Muting or leaving stops them all.
export function createShuffleSounds(AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext) {
  let audio;
  let muted = false;
  const active = new Set();

  function stop() {
    for (const { oscillator, envelope } of active) {
      oscillator.onended = null;
      try { oscillator.stop(); } catch { /* The note may already have ended. */ }
      oscillator.disconnect();
      envelope.disconnect();
    }
    active.clear();
  }

  function tone(context, frequency, offset, length, volume, type = "sine") {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    const start = context.currentTime + offset;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.linearRampToValueAtTime(volume, start + 0.004);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + length);
    oscillator.connect(envelope);
    envelope.connect(context.destination);
    const note = { oscillator, envelope };
    active.add(note);
    oscillator.onended = () => {
      active.delete(note);
      oscillator.disconnect();
      envelope.disconnect();
    };
    oscillator.start(start);
    oscillator.stop(start + length);
  }

  function play(schedule) {
    stop();
    if (muted || !AudioContext) return;
    try {
      audio ??= new AudioContext();
      // A phone also pauses sound after a call or a switch to another app ("interrupted").
      if (audio.state !== "running") void audio.resume().catch(() => {});
      schedule(audio);
    } catch {
      // Audio support or playback permissions must never interrupt the game.
      stop();
    }
  }

  return {
    // One tick for every change of name, from shuffleTicks.
    shuffle(ticks) {
      play((context) => {
        const last = Math.max(1, ticks.at(-1) ?? 1);
        for (const at of ticks) tone(context, 1250 - 300 * at / last, at / 1000, 0.028, 0.045, "triangle");
      });
    },
    reveal() {
      play((context) => {
        [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
          tone(context, frequency, index * 0.085, index === 3 ? 0.55 : 0.3, 0.075);
        });
      });
    },
    stop,
    // Called on the first tap or key press, so the browser lets later sounds through.
    unlock() {
      if (muted || !AudioContext) return;
      try {
        audio ??= new AudioContext();
        if (audio.state !== "running") void audio.resume().catch(() => {});
      } catch { /* Sound is a nicety. */ }
    },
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

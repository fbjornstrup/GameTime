export function createWheelSounds(AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext) {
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
    spin(duration) {
      play((context) => {
        const seconds = duration / 1000;
        for (let time = 0; time < seconds - 0.09;) {
          tone(context, 1250 - 300 * time / seconds, time, 0.028, 0.045, "triangle");
          time += 0.045 + 0.25 * (time / seconds) ** 1.5;
        }
      });
    },
    reveal() {
      play((context) => {
        [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
          tone(context, frequency, index * 0.085, index === 3 ? 0.55 : 0.3, 0.075);
        });
      });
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

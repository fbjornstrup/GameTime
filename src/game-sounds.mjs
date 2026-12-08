import { isOver } from "./game.mjs";

// The wheel and the trivia games share one sound setting on the device.
export const soundMuteKey = "roundcraft.wheel-muted.1";

const C5 = 523.25, E5 = 659.25, G5 = 783.99, C6 = 1046.5;

// Each cue is a few notes: [frequency, starts after (s), lasts (s), volume, wave].
const cues = {
  // A tile is turned over.
  open: [[523, 0, 0.09, 0.05, "triangle"], [784, 0.07, 0.15, 0.05, "triangle"]],
  // The tile hides a bet.
  bet: [659.25, 830.61, 987.77, 1318.5, 1661.2].map((note, index) => [note, index * 0.07, 0.34, 0.05, "sine"]),
  // First buzz, or a bet locked in.
  buzz: [[880, 0, 0.24, 0.09, "triangle"], [1318.5, 0.02, 0.32, 0.05, "sine"]],
  wrong: [[311.13, 0, 0.2, 0.07, "triangle"], [233.08, 0.16, 0.36, 0.07, "triangle"]],
  reveal: [[587.33, 0, 0.18, 0.05, "sine"], [880, 0.09, 0.32, 0.05, "sine"]],
  right: [C5, E5, G5, C6].map((note, index) => [note, index * 0.08, index === 3 ? 0.5 : 0.24, 0.07, "sine"]),
  // A round closed with no points.
  pass: [[392, 0, 0.18, 0.04, "sine"]],
  // A team is ticked as right on a quiz question.
  mark: [[783.99, 0, 0.07, 0.04, "triangle"], [1046.5, 0.05, 0.13, 0.04, "sine"]],
  tick: [[1100, 0, 0.045, 0.04, "triangle"]],
  timeUp: [[440, 0, 0.26, 0.07, "triangle"], [349.23, 0.22, 0.5, 0.07, "triangle"]],
  win: [[C5, 0, 0.16], [C5, 0.16, 0.16], [E5, 0.32, 0.16], [G5, 0.48, 0.28], [E5, 0.76, 0.14], [G5, 0.9, 0.14], [C6, 1.04, 0.9]]
    .flatMap(([note, at, length]) => [[note, at, length + 0.1, 0.07, "triangle"], [note * 2, at, length, 0.025, "sine"]]),
};

export const gameCues = Object.keys(cues);

// Short synthesised sounds for a trivia game on the table. Cues may overlap; muting or leaving stops them all.
export function createGameSounds(AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext) {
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

  function tone(context, [frequency, offset, length, volume, type]) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    const start = context.currentTime + offset;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.linearRampToValueAtTime(volume, start + 0.006);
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

  // Audio support or playback permissions must never interrupt the game.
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
      const notes = cues[name];
      const context = notes && ready();
      if (!context) return;
      try {
        for (const note of notes) tone(context, note);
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

// The sound that goes with a change in a trivia game, or null. `before` and `after` are the game either side of it.
export function soundFor(before, after) {
  if (!before || !after || before === after || before.id !== after.id) return null;
  if (isOver(after) && !isOver(before)) return "win";
  const was = before.current;
  const now = after.current;
  if (!was && now) {
    // Undo also puts a round back on the table, silently.
    if (after.completed.length < before.completed.length) return null;
    return after.format === "board" && now.index === after.betTile ? "bet" : "open";
  }
  // A round is scored when it leaves the table, or when the next question takes its place at once.
  if (was && (!now || was.index !== now.index)) {
    if (after.completed.length <= before.completed.length) return null;
    const { team, points, changes } = after.last ?? {};
    // A quiz question gives its points to every team ticked as right, kept as one change per team.
    if (changes) return changes.some((change) => change > 0) ? "right" : "pass";
    return points < 0 ? "wrong" : team != null && points > 0 ? "right" : "pass";
  }
  if (!was || !now) return null;
  if (!was.revealed && now.revealed) return "reveal";
  if ((now.missedTeams?.length ?? 0) > (was.missedTeams?.length ?? 0)) return "wrong";
  if (Number.isInteger(now.buzzedTeam) && !Number.isInteger(was.buzzedTeam)) return "buzz";
  if (now.bet && !was.bet) return "buzz";
  if (now.clues > was.clues) return "open";
  if ((now.right?.length ?? 0) > (was.right?.length ?? 0)) return "mark";
  return null;
}

import assert from "node:assert/strict";
import test from "node:test";
import { createSession, hostAction } from "../src/game.mjs";
import { createGameSounds, gameCues, soundFor } from "../src/game-sounds.mjs";
import { samples } from "../src/samples.mjs";

function audioDevice() {
  const notes = [];
  const param = () => ({ setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  class AudioContext {
    currentTime = 0;
    state = "running";
    destination = {};
    createGain() { return { gain: param(), connect() {}, disconnect() {} }; }
    createOscillator() {
      const note = { frequency: param(), connect() {}, disconnect() {},
        start(time) { this.startTime = time; },
        stop(time) { this.stopTime = time; },
      };
      notes.push(note);
      return note;
    }
    close() { this.state = "closed"; return Promise.resolve(); }
  }
  return { AudioContext, notes };
}

test("every cue plays, cues may overlap, and muting silences the game", () => {
  const device = audioDevice();
  const sound = createGameSounds(device.AudioContext);
  for (const cue of gameCues) {
    const count = device.notes.length;
    sound.play(cue);
    assert.ok(device.notes.length > count, cue);
  }
  // A new cue does not cut off the one before it: nothing was stopped early.
  assert.ok(device.notes.every((note) => note.stopTime !== undefined));
  const count = device.notes.length;
  sound.play("no such cue");
  sound.setMuted(true);
  sound.play("right");
  sound.unlock();
  assert.equal(device.notes.length, count);
  sound.setMuted(false);
  sound.play("right");
  assert.ok(device.notes.length > count);
  sound.dispose();
});

test("unsupported or blocked audio never stops a game", () => {
  for (const AudioContext of [null, class { constructor() { throw new Error("Audio blocked"); } }]) {
    const sound = createGameSounds(AudioContext);
    assert.doesNotThrow(() => {
      sound.unlock();
      for (const cue of gameCues) sound.play(cue);
      sound.setMuted(true);
      sound.dispose();
    });
  }
});

test("each step of a Jeopardy game has its sound, and a reload or an undo has none", () => {
  const heard = [];
  let session = { ...createSession("board", samples.board, ["A", "B"], 2, { penalty: true, betTile: 7 }), id: "game" };
  const act = (action) => {
    const next = hostAction(session, action);
    heard.push(soundFor(session, next));
    session = next;
  };
  for (const action of [
    { type: "open", index: 0 }, { type: "buzz", index: 0, team: 0 }, { type: "miss", index: 0, team: 0 },
    { type: "reset-buzzers", index: 0 }, { type: "buzz", index: 0, team: 1 }, { type: "reveal" }, { type: "award", team: 1 },
    { type: "undo" }, { type: "award", team: 1 },
    { type: "open", index: 1 }, { type: "reveal" }, { type: "skip" },
    { type: "open", index: 7 }, { type: "bet", index: 7, team: 1, amount: 100 }, { type: "reveal" }, { type: "miss", index: 7, team: 1 },
    { type: "open", index: 25, now: 1 }, { type: "skip" }, { type: "open", index: 25, now: 2 }, { type: "reveal" },
    { type: "settle", results: [{ bet: 0, right: false }, { bet: 0, right: true }] },
  ]) act(action);
  assert.deepEqual(heard, [
    "open", "buzz", "wrong", null, "buzz", "reveal", "right",
    null, "right",
    "open", "reveal", "pass",
    "bet", "buzz", "reveal", "wrong",
    "open", null, "open", "reveal",
    "win",
  ]);
  assert.equal(soundFor(session, session), null);
  assert.equal(soundFor(null, session), null);
  assert.equal(soundFor(session, { ...session, id: "another game" }), null);
});

test("a quiz and a connection game sound too", () => {
  let quiz = { ...createSession("quiz", samples.quiz, ["A", "B"]), id: "quiz" };
  const step = (session, action) => { const next = hostAction(session, action); return [soundFor(session, next), next]; };
  let cue;
  [cue, quiz] = step(quiz, { type: "open", index: 0 });
  assert.equal(cue, "open");
  [cue, quiz] = step(quiz, { type: "reveal" });
  assert.equal(cue, "reveal");
  [cue, quiz] = step(quiz, { type: "award", team: 0 });
  assert.equal(cue, "right");
  // The next question arrives at once: the sound is the score's, and taking it back is silent.
  [cue, quiz] = step(quiz, { type: "open", index: 1 });
  [cue, quiz] = step(quiz, { type: "reveal" });
  let scored;
  [cue, scored] = step(quiz, { type: "award", team: 1, next: true });
  assert.equal(cue, "right");
  assert.equal(scored.current.index, 2);
  assert.equal(soundFor(scored, hostAction(scored, { type: "undo" })), null);
  assert.equal(step(quiz, { type: "skip", next: true })[0], "pass");
  // A tick has a small sound of its own and taking it back has none; the points of the ticked teams sound
  // like a right answer, and a question closed with no tick like a pass.
  let ticked;
  [cue, ticked] = step(quiz, { type: "mark", index: 1, team: 0 });
  assert.equal(cue, "mark");
  [cue, ticked] = step(ticked, { type: "mark", index: 1, team: 1 });
  assert.equal(cue, "mark");
  assert.equal(step(ticked, { type: "mark", index: 1, team: 1 })[0], null);
  [cue, scored] = step(ticked, { type: "tally", next: true });
  assert.equal(cue, "right");
  assert.equal(soundFor(scored, hostAction(scored, { type: "undo" })), null);
  assert.equal(step(quiz, { type: "tally", next: true })[0], "pass");
  let connection = { ...createSession("connection", samples.connection, ["A", "B"]), id: "connection" };
  [cue, connection] = step(connection, { type: "open", index: 0 });
  [cue, connection] = step(connection, { type: "clue" });
  assert.equal(cue, "open");
});

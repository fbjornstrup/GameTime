import assert from "node:assert/strict";
import test from "node:test";
import { createShuffleSounds, shuffleTicks } from "../src/shuffle-sounds.mjs";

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
        stop(time) { this.stopTime = time; this.stopped = true; },
      };
      notes.push(note);
      return note;
    }
    close() { this.state = "closed"; return Promise.resolve(); }
  }
  return { AudioContext, notes };
}

test("muting cancels every scheduled shuffle sound and keeps the reveal silent", () => {
  const device = audioDevice();
  const sound = createShuffleSounds(device.AudioContext);
  sound.shuffle(shuffleTicks(1300));
  assert.ok(device.notes.length > 10);
  sound.setMuted(true);
  assert.ok(device.notes.every((note) => note.stopTime === undefined));
  const count = device.notes.length;
  sound.reveal();
  sound.shuffle(shuffleTicks(700));
  assert.equal(device.notes.length, count);
  sound.setMuted(false);
  sound.reveal();
  assert.ok(device.notes.length > count);
  sound.dispose();
  assert.ok(device.notes.every((note) => note.stopTime === undefined));
});

test("the names slow down as they land, with one tick per change", () => {
  const ticks = shuffleTicks(1300);
  assert.equal(ticks[0], 0);
  assert.ok(ticks.at(-1) < 1300 && ticks.length >= 8 && ticks.length <= 18);
  const gaps = ticks.slice(1).map((at, index) => at - ticks[index]);
  assert.ok(gaps.every((gap, index) => index === 0 || gap >= gaps[index - 1]), "never speeds up");
  assert.ok(gaps.at(-1) > gaps[0] * 2.5, "slows as it lands");
});

test("landing replaces the shuffle ticks, and leaving cancels the reveal too", () => {
  const device = audioDevice();
  const sound = createShuffleSounds(device.AudioContext);
  const changes = shuffleTicks(1300);
  sound.shuffle(changes);
  const ticks = [...device.notes];
  assert.equal(ticks.length, changes.length);
  sound.reveal();
  assert.ok(ticks.every((note) => note.stopTime === undefined));
  assert.ok(device.notes.length > ticks.length);
  sound.dispose();
  assert.ok(device.notes.every((note) => note.stopTime === undefined));
});

test("unsupported or blocked audio never prevents a shuffle or reveal", () => {
  for (const AudioContext of [null, class { constructor() { throw new Error("Audio blocked"); } }]) {
    const sound = createShuffleSounds(AudioContext);
    assert.doesNotThrow(() => {
      sound.unlock();
      sound.shuffle(shuffleTicks(1300));
      sound.reveal();
      sound.stop();
      sound.setMuted(true);
      sound.dispose();
    });
  }
});

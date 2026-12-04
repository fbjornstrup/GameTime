import assert from "node:assert/strict";
import test from "node:test";
import { createWheelSounds } from "../src/wheel-sounds.mjs";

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

test("muting cancels every scheduled wheel sound and keeps the reveal silent", () => {
  const device = audioDevice();
  const sound = createWheelSounds(device.AudioContext);
  sound.spin(3400);
  assert.ok(device.notes.length > 10);
  sound.setMuted(true);
  assert.ok(device.notes.every((note) => note.stopTime === undefined));
  const count = device.notes.length;
  sound.reveal();
  sound.spin(1800);
  assert.equal(device.notes.length, count);
  sound.setMuted(false);
  sound.reveal();
  assert.ok(device.notes.length > count);
  sound.dispose();
  assert.ok(device.notes.every((note) => note.stopTime === undefined));
});

test("landing replaces the spin ticks, and leaving cancels the reveal too", () => {
  const device = audioDevice();
  const sound = createWheelSounds(device.AudioContext);
  sound.spin(3400);
  const ticks = [...device.notes];
  const intervals = ticks.slice(1).map((note, index) => note.startTime - ticks[index].startTime);
  assert.ok(intervals.at(-1) > intervals[0] * 2, "ticks slow as the wheel lands");
  sound.reveal();
  assert.ok(ticks.every((note) => note.stopTime === undefined));
  assert.ok(device.notes.length > ticks.length);
  sound.dispose();
  assert.ok(device.notes.every((note) => note.stopTime === undefined));
});

test("unsupported or blocked audio never prevents a spin or reveal", () => {
  for (const AudioContext of [null, class { constructor() { throw new Error("Audio blocked"); } }]) {
    const sound = createWheelSounds(AudioContext);
    assert.doesNotThrow(() => {
      sound.spin(3400);
      sound.reveal();
      sound.setMuted(true);
      sound.dispose();
    });
  }
});

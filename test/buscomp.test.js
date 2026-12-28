import test from 'node:test';
import assert from 'node:assert/strict';
import { BusCompCore, reductionFor, releaseMs } from '../src/buscomp.js';

const SR = 48000;
/** A beat at 120: a kick and a snare in turn, hats between. */
const beat = (secs, level = 1) => Float32Array.from({ length: SR * secs }, (_, i) => {
  const t = i / SR; const b = t % 0.5; const snare = Math.floor(t / 0.5) % 2;
  const hit = snare ? Math.sin(2 * Math.PI * 190 * b) * Math.exp(-b / 0.07) * 0.6 : Math.sin(2 * Math.PI * 60 * b) * Math.exp(-b / 0.12) * 0.8;
  return level * (hit + 0.05 * Math.sin(2 * Math.PI * 7000 * t) * Math.exp(-(t % 0.25) / 0.03));
});
const run = (core, x) => {
  const y = new Float32Array(x.length); const red = [];
  for (let i = 0; i + 128 <= x.length; i += 128) { core.process([x.subarray(i, i + 128)], [y.subarray(i, i + 128)]); red.push(core.red); }
  return { y, red };
};
const rms = (x, a, b) => Math.sqrt(x.slice(a * SR, b * SR).reduce((s, v) => s + v * v, 0) / ((b - a) * SR));
const dB = (r) => 20 * Math.log10(r);

test('4:1: a level 12 dB over comes out 9 dB down; under the threshold nothing happens', () => {
  assert.equal(reductionFor(12, 4), 9);
  assert.equal(reductionFor(-10, 4), 0);
  assert.ok(Math.abs(reductionFor(3, 4) - 2.25) < 1e-9);
  assert.equal(releaseMs('100', 90), 100);
  assert.equal(releaseMs('1/16', 120), 125);
});

test('2–3 dB of reduction on a beat, loud or quiet, as loud after as before, and it lets go between hits', () => {
  for (const level of [1, 0.3, 0.08]) {
    const x = beat(30, level);
    const { y, red } = run(new BusCompCore(SR), x);
    const late = red.slice(Math.floor((22 * SR) / 128));
    const most = Math.max(...late);
    assert.ok(most > 2 && most < 3.01, `${level}: ${most}`);
    assert.ok(Math.min(...late) < 0.6, `lets go: ${Math.min(...late)}`);
    assert.ok(Math.abs(dB(rms(y, 22, 30) / rms(x, 22, 30))) < 0.3, `matched: ${dB(rms(y, 22, 30) / rms(x, 22, 30))}`);
  }
});

test('the punch stays: a hit\'s first 5 ms are turned down less than its body; attack and release take their time', () => {
  const core = new BusCompCore(SR);
  core.learn = () => {};
  core.threshold = -30;
  const tone = Float32Array.from({ length: SR }, (_, i) => (i < SR / 2 ? Math.sin((2 * Math.PI * 1000 * i) / SR) : 0));
  const { red } = run(core, tone);
  const at = (ms) => red[Math.round((ms / 1000) * SR / 128)];
  assert.ok(at(5) < 0.8 && at(30) > 1.6 && at(30) < 2.1 && at(300) > 2.9, `${at(5)} ${at(30)} ${at(300)}`);
  const left = at(620) / at(499); // ~100 ms after it stops (plus the detector letting go)
  assert.ok(left > 0.3 && left < 0.5, `${left}`);
});

test('after a quiet stretch the first loud hits aren\'t crushed; off is the sound untouched; silence is silent', () => {
  const core = new BusCompCore(SR);
  run(core, beat(15, 0.05));
  assert.ok(Math.max(...run(core, beat(4, 1)).red) <= 3.001);
  const off = new BusCompCore(SR);
  off.set({ on: false, attack: 30, release: 100, ratio: 4, gr: 2.5 });
  const x = beat(2);
  const { y } = run(off, x);
  assert.ok(x.slice(SR, 1.9 * SR).every((v, i) => Math.abs(v - y[SR + i]) < 1e-4));
  const out = [new Float32Array(128), new Float32Array(128)];
  const fresh = new BusCompCore(SR);
  fresh.process([], out);
  assert.ok(out.every((c) => c.every((v) => v === 0)) && Number.isFinite(fresh.makeup));
});

test('the Level turned right down: back to the same reduction within a few seconds', () => {
  const core = new BusCompCore(SR);
  run(core, beat(20, 1));
  run(core, beat(8, 0.2));
  const most = Math.max(...run(core, beat(4, 0.2)).red);
  assert.ok(most > 2 && most < 3.01, `${most}`);
});

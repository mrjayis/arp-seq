import test from 'node:test';
import assert from 'node:assert/strict';
import { LOFI_PRESETS, lofiPreset, crush, LofiCore } from '../src/lofi.js';

test('lo-fi: rounding to 12 bits and fewer', () => {
  assert.equal(crush(0.123456, 0), 0.123456);
  const q12 = 1 / 2048;
  assert.equal(crush(0.123456, 12), Math.round(0.123456 * 2048) * q12);
  assert.ok(Math.abs(crush(0.3, 12) - 0.3) <= q12 / 2);
  assert.equal(crush(1, 12), 2047 / 2048); // (the top step, as a converter clips)
  assert.equal(crush(-1.5, 8), -1);
  assert.equal(new Set(Array.from({ length: 1000 }, (_, i) => crush(i / 1000, 4))).size, 8); // 4 bits: 0 to 7/8
  assert.equal(lofiPreset('nope')[0], 'off');
  assert.deepEqual(lofiPreset('12-26k').slice(2), [12, 26040]);
  assert.ok(LOFI_PRESETS.every(([, , bits, rate]) => bits === 0 || (bits >= 4 && bits <= 16 && rate >= 0)));
});

test('lo-fi: the lower rate holds each sample, across blocks', () => {
  const core = new LofiCore(48000);
  core.rate = 12000; // a quarter: each value held four samples
  const x = Float32Array.from({ length: 16 }, (_, i) => i / 16);
  const run = (a, b) => { const y = [new Float32Array(b - a)]; core.process([x.subarray(a, b)], y); return [...y[0]]; };
  const y = [...run(0, 6), ...run(6, 16)]; // (in two blocks)
  assert.deepEqual(y.map((v) => v * 16), [0, 0, 0, 0, 4, 4, 4, 4, 8, 8, 8, 8, 12, 12, 12, 12]);
  // Full rate, 12-bit: every sample, rounded.
  const c2 = new LofiCore(44100);
  c2.bits = 12;
  const out = [new Float32Array(4), new Float32Array(4)];
  c2.process([Float32Array.of(0.1, 0.2, 0.3, 0.4)], out); // (a mono input fills both channels)
  assert.deepEqual([...out[1]], [0.1, 0.2, 0.3, 0.4].map((v) => Math.fround(crush(v, 12))));
});

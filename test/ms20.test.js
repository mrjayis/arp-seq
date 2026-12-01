import test from 'node:test';
import assert from 'node:assert/strict';
import { peakQ, ms20Cutoffs, ms20Defaults, MS20_WAVES } from '../src/ms20.js';

test('Peak: no resonance at 0, a scream at the top', () => {
  assert.equal(peakQ(0), -3); // flat (Web Audio's Q is the peak in dB)
  assert.ok(peakQ(100) >= 20);
  assert.ok(peakQ(50) > peakQ(10));
  assert.equal(peakQ(-5), peakQ(0));
});

test('the low-pass: the EG opens it, Sustain holds part way, the keyboard moves it by half', () => {
  const c = ms20Cutoffs(60, { lp: 1000, env: 0.5, sustain: 0.5, vel: 1 });
  assert.equal(Math.round(c.base), 1000);
  assert.ok(Math.abs(c.top - 1000 * 2 ** 2.5) < 1e-6);
  assert.ok(c.held > c.base && c.held < c.top);
  assert.ok(Math.abs(ms20Cutoffs(84, { lp: 1000, env: 0 }).base - 2000) < 1e-6); // two octaves up: one octave brighter
  assert.equal(ms20Cutoffs(60, { lp: 1000, env: 0 }).top, 1000);
  assert.ok(ms20Cutoffs(108, { lp: 12000, env: 1, vel: 1, nyquist: 22050 }).top <= 22050 * 0.9);
});

test('the defaults cover every control, with waves it knows', () => {
  const waves = MS20_WAVES.map(([w]) => w);
  assert.ok(waves.includes(ms20Defaults.MsWave1) && waves.includes(ms20Defaults.MsWave2));
  for (const [k, v] of Object.entries(ms20Defaults)) assert.notEqual(v, undefined, k);
});

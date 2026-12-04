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

test('aftertouch: none at 0; opens the filter and adds vibrato by the amounts', async () => {
  const { ms20Pressure } = await import('../src/ms20.js');
  assert.deepEqual(ms20Pressure(0, { MsAtFilter: 100, MsAtHp: 100, MsAtVib: 100 }), { filterCents: 0, hpCents: 0, vibCents: 0, gain: 1 });
  assert.equal(ms20Pressure(1, { MsAtLevel: 100 }).gain, 2); // Level 100: twice as loud pressed right in
  assert.equal(ms20Pressure(1, { MsAtHp: 50 }).hpCents, 1200); // the high-pass up an octave
  const full = ms20Pressure(1, { MsAtFilter: 100, MsAtVib: 100 });
  assert.equal(full.filterCents, 2400);
  assert.equal(full.vibCents, 60);
  assert.ok(full.gain > 1);
  assert.equal(ms20Pressure(1, { MsAtFilter: 0, MsAtVib: 0 }).filterCents, 0);
  assert.equal(ms20Pressure(2, { MsAtFilter: 50 }).filterCents, 1200); // clamped to full pressure
});

test('the filter revisions: the late OTA filter peaks lower and drives less than the early Korg-35', async () => {
  const { peakQ: q, ms20Drive } = await import('../src/ms20.js');
  assert.equal(q(0, 'late'), q(0, 'early')); // both flat at 0
  assert.ok(q(100, 'late') < q(100, 'early'));
  const s = { MsDrive: 40, MsLpPeak: 90 };
  assert.ok(ms20Drive({ ...s, MsFilter: 'late' }) < ms20Drive({ ...s, MsFilter: 'early' }));
  assert.ok(ms20Drive({ ...s, MsFilter: 'early' }) > 0.4); // the Korg-35's peak adds grit
  assert.equal(ms20Drive({ MsDrive: 40, MsLpPeak: 20, MsFilter: 'early' }), 0.4); // not below its scream
});

test('the MS-20 starts on the late (OTA) filter, with no glide and no low-pass peak', () => {
  assert.equal(ms20Defaults.MsFilter, 'late');
  assert.equal(ms20Defaults.MsGlide, 0);
  assert.equal(ms20Defaults.MsLpPeak, 0);
  assert.ok(peakQ(ms20Defaults.MsLpPeak, ms20Defaults.MsFilter) <= 0, 'no resonant peak at all');
});

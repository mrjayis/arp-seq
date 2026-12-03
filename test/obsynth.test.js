import test from 'node:test';
import assert from 'node:assert/strict';
import { obCutoffs, obTimes, obDefaults, obStages, cutoffFromWarmth } from '../src/obsynth.js';

test('the filter swells open from its base and settles between', () => {
  const c = obCutoffs(60, { brass: 0.55, warmth: 0.4, vel: 0.8 });
  assert.ok(c.base < c.sustain && c.sustain < c.peak);
  assert.ok(c.base > 262, 'the base is above the fundamental, so the note is never choked');
});

test('Env (Brass) and velocity open it further; Cutoff sets the base', () => {
  const mellow = obCutoffs(60, { brass: 0.1 });
  const bright = obCutoffs(60, { brass: 0.9 });
  assert.ok(bright.peak > mellow.peak * 2);
  assert.ok(obCutoffs(60, { vel: 1 }).peak > obCutoffs(60, { vel: 0.2 }).peak);
  assert.equal(Math.round(obCutoffs(60, { cutoff: 800 }).base), 800);
  // Sustain: 0 settles back to the Cutoff, 1 stays at the top.
  assert.equal(obCutoffs(60, { fsustain: 0 }).sustain, obCutoffs(60).base);
  assert.equal(obCutoffs(60, { fsustain: 1 }).sustain, obCutoffs(60).peak);
});

test('Key track: none keeps the cutoff, full follows an octave per octave', () => {
  assert.equal(obCutoffs(72, { track: 0 }).base, obCutoffs(60, { track: 0 }).base);
  assert.ok(Math.abs(obCutoffs(72, { track: 1, cutoff: 500 }).base - 1000) < 1e-6);
});

test('2-pole is one gentle stage, 4-pole two with the resonance on the second', () => {
  assert.equal(obStages(2, 0.15).length, 1);
  assert.equal(obStages(4, 0.15).length, 2);
  assert.ok(obStages(4, 1)[1] > obStages(4, 0)[1]);
  assert.ok(obStages(2, 1)[0] > obStages(2, 0)[0]);
});

test('older Warmth becomes a Cutoff', () => {
  assert.equal(cutoffFromWarmth(0.4), 559);
  assert.ok(cutoffFromWarmth(1) > cutoffFromWarmth(0));
});

test('cutoffs track the keyboard and stay under Nyquist', () => {
  assert.ok(obCutoffs(84).base > obCutoffs(48).base);
  const top = obCutoffs(108, { brass: 1, warmth: 1, vel: 1, nyquist: 22050 });
  assert.ok(top.peak <= 22050 * 0.9);
});

test('the amp leads the filter swell', () => {
  const t = obTimes(0.2);
  assert.ok(t.ampAttack < t.filterAttack);
  assert.equal(t.filterAttack, 0.2);
  assert.ok(obTimes(0).ampAttack > 0);
  assert.deepEqual(Object.keys(obDefaults).sort(), ['obBrass', 'obDetune', 'obSwell', 'obWarmth']);
});

test('OB-8 voice pans: eight places from hard left to hard right, alternating sides, scaled by width', async () => {
  const { OB_PANS, obPan } = await import('../src/obsynth.js');
  assert.equal(OB_PANS.length, 8);
  assert.deepEqual([...OB_PANS].sort((a, b) => a - b).map((x) => +x.toFixed(3)), [-1, -0.714, -0.429, -0.143, 0.143, 0.429, 0.714, 1]);
  for (let i = 1; i < 8; i++) assert.ok(Math.sign(OB_PANS[i]) !== Math.sign(OB_PANS[i - 1]), 'each voice on the other side');
  assert.equal(obPan(0, 0.5), -0.5);
  assert.equal(obPan(8, 1), obPan(0, 1));
  assert.equal(Math.abs(obPan(3, 0)), 0);
});

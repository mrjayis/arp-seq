import test from 'node:test';
import assert from 'node:assert/strict';
import { obCutoffs, obTimes, obDefaults } from '../src/obsynth.js';

test('the filter swells open from its base and settles between', () => {
  const c = obCutoffs(60, { brass: 0.55, warmth: 0.4, vel: 0.8 });
  assert.ok(c.base < c.sustain && c.sustain < c.peak);
  assert.ok(c.base > 262, 'the base is above the fundamental, so the note is never choked');
});

test('Brass and velocity open it further; Warmth raises the base', () => {
  const mellow = obCutoffs(60, { brass: 0.1 });
  const bright = obCutoffs(60, { brass: 0.9 });
  assert.ok(bright.peak > mellow.peak * 2);
  assert.ok(obCutoffs(60, { vel: 1 }).peak > obCutoffs(60, { vel: 0.2 }).peak);
  assert.ok(obCutoffs(60, { warmth: 1 }).base > obCutoffs(60, { warmth: 0 }).base);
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

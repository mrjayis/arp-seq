import test from 'node:test';
import assert from 'node:assert/strict';
import { MASTER_SOUNDS, masterSound, warmthCurve } from '../src/master.js';

test('master sounds: natural leaves the tone alone; an unknown one is Polished', () => {
  const n = MASTER_SOUNDS.natural;
  for (const k of ['low', 'mud', 'presence', 'air', 'halo', 'duck', 'drive', 'trim']) assert.equal(n[k], 0, k);
  assert.equal(n.side, 1);
  assert.equal(masterSound('nope'), MASTER_SOUNDS.polished);
  assert.equal(masterSound('toString'), MASTER_SOUNDS.polished);
  const keys = Object.keys(MASTER_SOUNDS.polished).sort();
  for (const s of Object.values(MASTER_SOUNDS)) assert.deepEqual(Object.keys(s).sort(), keys);
});

test('warmth: quiet sounds unchanged, loud ones rounded, the same both ways, silence silent', () => {
  const at = (c, x) => c[Math.round((x / 4 + 1) / 2 * (c.length - 1))];
  const c = warmthCurve(0.45);
  assert.equal(at(c, 0), 0);
  assert.ok(Math.abs(at(c, 0.125) - 0.125) < 0.001);
  assert.ok(at(c, 1) < 0.95 && at(c, 1) > 0.9);
  assert.ok(Math.abs(at(c, 2) + at(c, -2)) < 1e-6);
  assert.ok(Math.abs(at(warmthCurve(0), 3) - 3) < 1e-6);
});

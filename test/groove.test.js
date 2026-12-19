import test from 'node:test';
import assert from 'node:assert/strict';
import { GROOVES, GROOVE_ORDER, GROOVE_MAX, grooveShift, grooveVel, drumRole, grooveNudge } from '../src/groove.js';

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);

test('grooves: each 16th to its place, smoothly between, never out of order', () => {
  assert.equal(GROOVE_ORDER[0], 'straight');
  for (const p of [0, 1, 2.5, 7, 15.9]) assert.equal(grooveShift('straight', p), 0);
  assert.equal(grooveShift('nope', 3), 0);
  // Samba: the 4th 16th of each beat early, the 2nd a little late; beats themselves stay put.
  near(grooveShift('samba', 3), -0.16);
  near(grooveShift('samba', 7), -0.16);
  near(grooveShift('samba', 1), 0.08);
  near(grooveShift('samba', 4), 0);
  near(grooveShift('samba', 0.5), 0.04); // (half way to the 2nd 16th's push)
  // One drop: triplet-swung 8ths.
  near(grooveShift('onedrop', 2) + 2, 2.67);
  for (const id of GROOVE_ORDER) {
    const p = GROOVES[id].pos;
    if (p) { assert.equal(p.length, 4); assert.equal(p[0], 0); }
    for (const amt of [0.5, 1, GROOVE_MAX]) {
      let last = -Infinity;
      for (let x = 0; x < 16; x += 0.125) {
        const y = x + grooveShift(id, x, amt);
        assert.ok(y > last, `${id} keeps order at ${x} (amount ${amt})`);
        last = y;
      }
    }
  }
});

test('grooves: accents, kinds of drum and their push or drag', () => {
  assert.equal(grooveVel('straight', 5), 1);
  near(grooveVel('onedrop', 8), 1 * 1.15); // beat three's weight
  near(grooveVel('onedrop', 0), 0.8);
  assert.ok(grooveVel('funk', 1) < 0.6); // ghosted
  assert.equal(drumRole(36), 'kick');
  assert.equal(drumRole(38), 'snare');
  assert.equal(drumRole(42), 'hat');
  assert.equal(drumRole(56), '');
  assert.equal(grooveNudge('straight', 38, () => 0), 0);
  near(grooveNudge('hiphop', 38, () => 0.5), 0.16); // the snare drags (no looseness at 0.5)
  near(grooveNudge('hiphop', 36, () => 0.5), -0.05);
  near(grooveNudge('hiphop', 56, () => 1), 0.09); // (no kind: just the looseness)
});

test('grooves: the amount scales the feel', () => {
  near(grooveShift('samba', 3, 0), 0);
  near(grooveShift('samba', 3, 0.5), -0.08);
  near(grooveShift('samba', 3, 1.5), -0.24);
  near(grooveVel('onedrop', 8, 0), 1);
  near(grooveVel('onedrop', 8, 0.5), 1.075);
  near(grooveNudge('hiphop', 38, () => 0.5, 0.5), 0.08);
  near(grooveNudge('hiphop', 38, () => 0.5, 0), 0);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { LiveRoll, rollStep, rollTypeOf, rollFxOf, ROLL_ROLES, DEFAULT_ROLL_NOTES } from '../src/liveroll.js';

const steps = (rate, count, mods = new Set()) => {
  const run = { rate, k: 0, n: 0 };
  const out = [];
  for (let s = 0; s < count; s++) out.push(rollStep(run, 1, mods, () => 0.5));
  return out;
};

test('a held roll hits at its rate, in time from where it began', () => {
  assert.deepEqual(steps(1, 4).map((h) => h.length), [1, 0, 1, 0]); // 8ths: every other 16th
  assert.deepEqual(steps(2, 4).map((h) => h.length), [1, 1, 1, 1]); // 16ths
  assert.deepEqual(steps(4, 2).map((h) => h.map((x) => x.at)), [[0, 0.5], [0, 0.5]]); // 32nds
  assert.deepEqual(steps(8, 1)[0].map((x) => x.at), [0, 0.25, 0.5, 0.75]); // 64ths
  // 16th triplets: 3 hits in two 16ths, the middle one between the steps.
  const t = steps(3, 2);
  assert.equal(t[0].length + t[1].length, 3);
  assert.ok(Math.abs(t[0][1].at - 2 / 3) < 1e-9 && Math.abs(t[1][0].at - 1 / 3) < 1e-9);
});

test('modifiers shape the roll as the tracker\'s roll types do', () => {
  const g = (mods) => steps(2, 6, new Set(mods)).flat();
  const down = g(['Rv']).map((h) => h.gain);
  assert.ok(down.every((v, i) => i === 0 || v < down[i - 1]), 'Rv: quieter each hit');
  const up = g(['RV']).map((h) => h.gain);
  assert.ok(up[0] < 0.5 && up.every((v, i) => i === 0 || v >= up[i - 1]), 'RV: from quiet, louder');
  assert.deepEqual(g(['Rn']).map((h) => h.pitch), [0, -1, -2, -3, -4, -5]);
  assert.deepEqual(g(['RN']).map((h) => h.pitch), [0, 1, 2, 3, 4, 5]);
  assert.ok(g(['rev']).every((h) => h.reverse));
  assert.ok(g(['dly']).every((h) => h.send === 'delay'));
  // A long pitch run stays within two octaves.
  assert.equal(steps(8, 10, new Set(['RN'])).flat().at(-1).pitch, 24);
});

test('a modifier pressed mid-roll ramps from that hit', () => {
  const run = { rate: 2, k: 0, n: 0 };
  const mods = new Set();
  for (let i = 0; i < 4; i++) rollStep(run, 1, mods);
  mods.add('RN');
  assert.deepEqual([0, 1, 2].map(() => rollStep(run, 1, mods)[0].pitch), [0, 1, 2]);
  mods.delete('RN');
  assert.equal(rollStep(run, 1, mods)[0].pitch, 0);
  mods.add('RN');
  assert.equal(rollStep(run, 1, mods)[0].pitch, 0); // pressed again: from the start again
});

test('the newest rate held plays; letting go goes back to the one still held', () => {
  const l = new LiveRoll();
  assert.equal(l.rate(), 0);
  l.press('r2'); l.press('r4');
  assert.equal(l.rate(), 4);
  l.release('r4');
  assert.equal(l.rate(), 2);
  l.press('rev');
  assert.ok(l.held('rev'));
  l.releaseAll();
  assert.equal(l.rate(), 0);
  assert.equal(l.mods.size, 0);
});

test('what a live roll records as: the tracker\'s roll type and FX', () => {
  assert.equal(rollTypeOf(new Set()), 'R');
  assert.equal(rollTypeOf(new Set(['Rv'])), 'Rv');
  assert.equal(rollTypeOf(new Set(['RN', 'Rv'])), 'RN');
  assert.equal(rollTypeOf(new Set(['RR', 'Rn'])), 'RR');
  assert.equal(rollFxOf(new Set(['hrm'])), 'hrm');
  assert.equal(rollFxOf(new Set(['rvb', 'rev'])), 'rev');
  // Every default note is a known role, each on its own note.
  const ids = new Set(ROLL_ROLES.map((r) => r.id));
  assert.ok(Object.keys(DEFAULT_ROLL_NOTES).every((id) => ids.has(id)));
  assert.equal(new Set(Object.values(DEFAULT_ROLL_NOTES)).size, Object.keys(DEFAULT_ROLL_NOTES).length);
});

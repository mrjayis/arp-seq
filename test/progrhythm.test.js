import test from 'node:test';
import assert from 'node:assert/strict';
import { rhythmize, beatsLabel } from '../src/progrhythm.js';

const seeded = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const sum = (a) => a.reduce((s, x) => s + x, 0);

test('rhythmize keeps the chords, the total and the first downbeat, in 16ths, none shorter than a dotted 8th', () => {
  const grids = [[4, 4, 4, 4], [2, 2, 2, 2], [4, 4], [8, 4, 4], [2, 2, 4, 2, 2, 4], [4, 4, 4, 4, 4, 4, 4, 4], [1, 1, 2]];
  for (const style of ['push', 'lazy', 'mixed']) {
    for (const grid of grids) {
      for (let seed = 1; seed < 60; seed++) {
        const out = rhythmize(grid, style, seeded(seed));
        assert.equal(out.length, grid.length);
        assert.equal(sum(out), sum(grid));
        for (const b of out) { assert.ok(Number.isInteger(b * 4)); assert.ok(b >= 0.75 || grid.some((g) => g < 0.75), `${style} ${grid} -> ${out}`); }
        assert.notDeepEqual(out, grid, `${style} ${grid}: something moves`);
      }
    }
  }
});

test('push only moves changes early, lay back only late', () => {
  const grid = [4, 4, 4, 4];
  const starts = (a) => a.reduce((acc, b) => [...acc, acc.at(-1) + b], [0]).slice(1, -1);
  for (let seed = 1; seed < 80; seed++) {
    const p = starts(rhythmize(grid, 'push', seeded(seed)));
    p.forEach((s, i) => assert.ok(s <= (i + 1) * 4));
    const l = starts(rhythmize(grid, 'lazy', seeded(seed)));
    l.forEach((s, i) => assert.ok(s >= (i + 1) * 4));
  }
});

test('the groove repeats: a change at the same place in each half moves the same way (but the turnaround may differ)', () => {
  const grid = [4, 4, 4, 4, 4, 4, 4, 4];
  for (let seed = 1; seed < 40; seed++) {
    const out = rhythmize(grid, 'push', seeded(seed));
    const starts = out.reduce((acc, b) => [...acc, acc.at(-1) + b], [0]);
    const move = (j) => starts[j] - j * 4;
    for (const j of [1, 2, 3]) if (j + 4 < 7) assert.equal(move(j), move(j + 4), `seed ${seed}: ${out}`);
  }
});

test('straight gives the grid back; two chords a bar give the 3+5 / 5+3 / 2+6 / 6+2 kind of splits', () => {
  assert.deepEqual(rhythmize([4, 4, 4], 'straight'), [4, 4, 4]);
  const seen = new Set();
  for (let seed = 1; seed < 200; seed++) {
    const out = rhythmize([2, 2, 2, 2], 'mixed', seeded(seed));
    seen.add(`${out[0] * 2}+${out[1] * 2}`); // eighths in the first bar
  }
  for (const split of ['3+5', '2+6', '5+3']) assert.ok(seen.has(split), `${[...seen]}`);
  assert.equal(beatsLabel(1.5), '1½ beats');
  assert.equal(beatsLabel(0.75), '¾ beats');
  assert.equal(beatsLabel(1), '1 beat');
  assert.equal(beatsLabel(4), '4 beats');
});

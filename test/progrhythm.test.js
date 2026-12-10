import test from 'node:test';
import assert from 'node:assert/strict';
import { rhythmize, beatsLabel, fitBars } from '../src/progrhythm.js';

const seeded = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const sum = (a) => a.reduce((s, x) => s + x, 0);

test('rhythmize keeps the chords, the total and the first downbeat, on whole and half beats only, none shorter than a beat', () => {
  const grids = [[4, 4, 4, 4], [2, 2, 2, 2], [4, 4], [8, 4, 4], [2, 2, 4, 2, 2, 4], [4, 4, 4, 4, 4, 4, 4, 4], [1, 1, 2]];
  for (const style of ['push', 'lazy', 'mixed']) {
    for (const grid of grids) {
      for (let seed = 1; seed < 60; seed++) {
        const out = rhythmize(grid, style, seeded(seed));
        assert.equal(out.length, grid.length);
        assert.equal(sum(out), sum(grid));
        for (const b of out) { assert.ok(Number.isInteger(b * 2), `${style} ${grid} -> ${out}: no ¼ or ¾`); assert.ok(b >= 1, `${style} ${grid} -> ${out}`); }
        // (1 1 2 can't be pushed: an early change would leave a chord under a beat.)
        if (!(style === 'push' && grid.join() === '1,1,2')) assert.notDeepEqual(out, grid, `${style} ${grid}: something moves`);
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

test('fitBars spreads any number of chords over the bars asked for', () => {
  const sum = (a) => a.reduce((t, b) => t + b, 0);
  for (const bars of [1, 2, 4, 8, 16]) {
    for (let n = 1; n <= bars * 4; n++) {
      for (let k = 0; k < 5; k++) {
        const lens = fitBars(n, bars);
        assert.equal(lens.length, n);
        assert.equal(sum(lens), bars * 4, `${n} chords in ${bars} bars`);
        assert.ok(lens.every((l) => l >= 1 && Number.isInteger(l)));
        // …and a rhythm on top keeps the total.
        for (const style of ['push', 'lazy', 'mixed']) assert.equal(sum(rhythmize(lens, style)), bars * 4);
      }
    }
  }
  assert.deepEqual(fitBars(8, 8), [4, 4, 4, 4, 4, 4, 4, 4]); // a chord a bar
  assert.deepEqual(fitBars(4, 8), [8, 8, 8, 8]); // two bars each
  assert.ok(fitBars(5, 8).every((l) => l === 4 || l === 8)); // whole bars, some of them two
  assert.equal(sum(fitBars(40, 8)), 40); // more chords than beats: a beat each
});

import { chordRepeats } from '../src/progrhythm.js';
test('chord repeats: restrikes within each chord, on the 8th grid, no part under a beat, the total kept', () => {
  const seeded = (seed = 7) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const amount of ['some', 'lots']) {
    let split = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const lens = [4, 4, 2, 1, 8, 3.5, 1.5];
      const out = chordRepeats(lens, amount, seeded(seed));
      assert.equal(out.length, lens.length);
      out.forEach((parts, i) => {
        assert.equal(parts.reduce((a, b) => a + b, 0), lens[i]);
        if (parts.length > 1) {
          split++;
          assert.ok(lens[i] >= 2);
          for (const p of parts) { assert.ok(p >= 1); assert.equal((p * 2) % 1, 0); }
        }
        if (amount === 'some') assert.ok(parts.length <= 2);
      });
      assert.deepEqual(out[3], [1]); // a beat-long chord never repeats
    }
    assert.ok(split > 20, `${amount}: ${split}`);
  }
  assert.deepEqual(chordRepeats([4, 4], 'off'), [[4], [4]]);
});

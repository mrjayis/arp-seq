import test from 'node:test';
import assert from 'node:assert/strict';
import { REICH_PATTERNS, accents, groupsOf, impliedDownbeat, reichStart, reichNext, reichLevel, randomPattern, patternFor, resultant } from '../src/reich.js';

const seeded = (seed = 7) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const m = (s) => [...s].map((c) => c === 'x');

test('grouping accents: a note alone, the first of two, the first and last of three or more', () => {
  assert.deepEqual(groupsOf(m('xxx.xx.x.xx.')), [[0, 1, 2], [4, 5], [7], [9, 10]]);
  assert.deepEqual(accents(m('xxx.xx.x.xx.')), [0, 2, 4, 7, 9]);
  assert.deepEqual(groupsOf(m('x..xx')), [[3, 4, 0]]); // round the cycle
  assert.deepEqual(accents(m('xxxx')), []);
});

test('the implied downbeat: on a note, where the accents fall best on the strong places', () => {
  assert.equal(impliedDownbeat(m('xxx.xx.x.xx.')), 0); // Clapping Music
  assert.equal(impliedDownbeat(m('x..x..x.')), 0); // tresillo
  assert.equal(impliedDownbeat(m('.......x....')), 7); // a single note is the downbeat
  assert.equal(impliedDownbeat(m('............')), null);
  // The same pattern turned round: the downbeat goes with it.
  assert.equal(impliedDownbeat(m('.xxx.xx.x.xx')), 1);
});

test('Build up adds one note a stage from a single one, mostly moving the downbeat, then holds the pattern', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const rng = seeded(seed);
    const target = REICH_PATTERNS.clapping.mask;
    let s = reichStart('build', target, rng);
    assert.equal(s.mask.filter(Boolean).length, 1);
    assert.ok(target[s.mask.indexOf(true)]);
    assert.notEqual(s.downbeat, impliedDownbeat(target)); // the first beat heard isn't the last
    let moves = 0;
    for (let k = 2; k <= 8; k++) {
      const before = s.mask;
      s = reichNext(s, 'build', rng);
      assert.equal(s.mask.filter(Boolean).length, k);
      assert.equal(s.mask.filter((on, i) => on !== before[i]).length, 1); // one pulse at a time
      assert.ok(s.mask.every((on, i) => !on || target[i])); // only the pattern's notes
      if (s.moved) moves++;
    }
    assert.equal(s.phase, 'full');
    assert.deepEqual(s.mask, target);
    assert.ok(moves >= 2, `seed ${seed}: the downbeat moved ${moves} times`);
    assert.deepEqual(reichNext(s, 'build', rng).mask, target);
  }
});

test('Build up and strip goes down to one note and back up', () => {
  const rng = seeded(4);
  let s = reichStart('cycle', REICH_PATTERNS.tresillo.mask, rng);
  const counts = [];
  for (let i = 0; i < 12; i++) { s = reichNext(s, 'cycle', rng); counts.push(s.mask.filter(Boolean).length); }
  assert.deepEqual(counts, [2, 3, 3, 2, 1, 2, 3, 3, 2, 1, 2, 3]); // the whole pattern held a stage, then thinned
});

test('Phase: the pattern with a copy slipping a pulse each stage, loud where both play, back in unison after a cycle', () => {
  const target = REICH_PATTERNS.clapping.mask;
  let s = reichStart('phase', target);
  assert.equal(reichLevel(s, 0), 1);
  assert.equal(reichLevel(s, 3), 0);
  s = reichNext(s, 'phase');
  assert.deepEqual(s.mask, resultant(target, 1));
  assert.equal(reichLevel(s, 3), 0.6); // the copy alone (Clapping Music's 1-pulse rest filled)
  assert.equal(reichLevel(s, 1), 1); // both
  let moved = 0;
  for (let i = 1; i < 12; i++) { s = reichNext(s, 'phase'); if (s.moved) moved++; }
  assert.equal(s.rot, 0);
  assert.deepEqual(s.mask, target);
  assert.ok(moved >= 6);
  assert.equal(reichLevel(s, 12 + 3), 0); // the cycle repeats
});

test('random patterns have shape: notes and short rests, in at least three groups', () => {
  const rng = seeded(9);
  for (let i = 0; i < 50; i++) {
    const p = randomPattern(12, rng);
    assert.equal(p.length, 12);
    assert.ok(groupsOf(p).length >= 3);
    assert.ok(!p.join('').includes('false,false,false'));
  }
  assert.equal(patternFor('random16', rng).length, 16);
});

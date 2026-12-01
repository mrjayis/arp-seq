import test from 'node:test';
import assert from 'node:assert/strict';
import { Arranger, planPhrase, sectionTarget, stepToward } from '../src/arranger.js';
import { arrangeMutes } from '../src/core.js';

const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const ALL = ['arp', 'chords', 'bass', 'perc', 'break', 'image'];

test('sections: a Drop is everything, a Breakdown drops the beat and the bass', () => {
  assert.deepEqual([...sectionTarget('drop', ALL)].sort(), [...ALL].sort());
  const bd = sectionTarget('breakdown', ALL);
  assert.ok(!bd.has('perc') && !bd.has('break') && !bd.has('bass'));
  assert.ok(bd.has('chords'));
  assert.equal(sectionTarget('breakdown', ['perc', 'bass']).size, 1); // nothing else: a beat stays
});

test('a Build adds parts and ends full (or with the beat out for a breath)', () => {
  for (let seed = 1; seed < 40; seed++) {
    const steps = planPhrase('build', new Set(['chords']), ALL, 4, seeded(seed));
    for (let i = 1; i < 3; i++) assert.ok(steps[i].size >= steps[i - 1].size, 'never thins while building');
    const last = steps[3];
    const nonBeat = ALL.filter((k) => !['perc', 'break'].includes(k));
    assert.ok(nonBeat.every((k) => last.has(k)), 'full by the end');
  }
});

test('stepToward moves a part at a time: in, out, or a swap (no flicker)', () => {
  assert.deepEqual([...stepToward(new Set(['perc', 'arp']), new Set(['chords', 'perc']), 1)].sort(), ['chords', 'perc']); // a swap
  assert.deepEqual([...stepToward(new Set(['perc']), new Set(['chords', 'perc', 'bass']), 1)].sort(), ['chords', 'perc']); // in, by the build order
  assert.deepEqual([...stepToward(new Set(['perc', 'arp', 'image']), new Set(['perc']), 1)].sort(), ['image', 'perc']); // out: the lead first
});

test('the Arranger keeps enough playing, only mutes what\'s on, and changes gradually', () => {
  const arr = new Arranger(seeded(7));
  let prev = null;
  let changes = 0;
  const N = 400;
  for (let i = 0; i < N; i++) {
    const { muted, section } = arr.next(ALL, { minPlaying: 2 });
    assert.ok(ALL.length - muted.size >= 2);
    assert.ok([...muted].every((k) => ALL.includes(k)));
    assert.ok(section);
    if (prev) changes += ALL.filter((k) => prev.has(k) !== muted.has(k)).length;
    prev = muted;
  }
  // The old coin-flip arrangement, for comparison: far more parts flip every step.
  let old = new Set();
  let oldChanges = 0;
  const rng = seeded(7);
  for (let i = 0; i < N; i++) {
    const m = arrangeMutes(ALL, old, rng, { minPlaying: 2 });
    oldChanges += ALL.filter((k) => old.has(k) !== m.has(k)).length;
    old = m;
  }
  assert.ok(changes < oldChanges * 0.7, `${changes} vs ${oldChanges}`);
});

test('the Arranger follows a song form: an Intro first, every Build into a Drop', () => {
  const arr = new Arranger(seeded(3), { phraseSteps: 4 });
  const sections = [];
  for (let i = 0; i < 4 * 60; i++) { const { section } = arr.next(ALL); if (i % 4 === 0) sections.push(section); }
  assert.equal(sections[0], 'intro');
  sections.forEach((s, i) => { if (s === 'build' && i + 1 < sections.length) assert.equal(sections[i + 1], 'drop'); });
  assert.ok(new Set(sections).size >= 4, 'it uses several kinds of section');
});

test('two parts or fewer: nothing to arrange', () => {
  const arr = new Arranger(seeded(5));
  assert.equal(arr.next(['perc', 'chords'], { minPlaying: 2 }).muted.size, 0);
});

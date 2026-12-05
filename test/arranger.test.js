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

test('drum layers: by General MIDI note, and by section', async () => {
  const { drumLayer, drumPlan, DRUM_LAYERS } = await import('../src/arranger.js');
  assert.equal(drumLayer(36), 'kick');
  assert.equal(drumLayer(38), 'backbeat');
  assert.equal(drumLayer(39), 'backbeat');
  assert.equal(drumLayer(42), 'hats');
  assert.equal(drumLayer(47), 'toms');
  assert.equal(drumLayer(49), 'cymbals');
  assert.equal(drumLayer(63), 'perc');
  // A Build adds layers each step and ends with the whole kit.
  const build = drumPlan('build', 4);
  for (let i = 1; i < 4; i++) assert.ok(build[i].size > build[i - 1].size);
  assert.equal(build[3].size, DRUM_LAYERS.length);
  assert.ok(drumPlan('drop', 4).every((x) => x === null)); // the whole kit
  assert.ok(drumPlan('verse', 4).every((x) => !x.has('toms') && x.has('kick')));
  const intro = drumPlan('intro', 4);
  assert.ok(!intro[0].has('kick') && intro[3].has('kick'));
});

test('the Arranger gives a drum plan with each step', () => {
  const arr = new Arranger(seeded(9));
  const first = arr.next(ALL);
  assert.equal(first.section, 'intro');
  assert.ok(first.drums instanceof Set && first.drums.has('hats'));
});

test('orchestration: home for a Verse, layers for a Drop, soft pads for a Breakdown, never a reserved synth', async () => {
  const { orchestrate } = await import('../src/arranger.js');
  const synths = [
    { m: 1, engine: 'west' }, { m: 2, engine: 'bass', reserved: true }, { m: 3, engine: 'analog' },
    { m: 4, engine: 'ob' }, { m: 5, engine: 'ms20', reserved: true },
  ];
  const home = { arp: [1], chords: [3] };
  assert.deepEqual(orchestrate('verse', home, synths, seeded(1)), home);
  const drop = orchestrate('drop', home, synths, seeded(1));
  assert.deepEqual(drop.chords, [3, 4]); // the OB layered on the Analog
  assert.ok(drop.arp.length === 1 || drop.arp.length === 2);
  for (let seed = 1; seed < 30; seed++) {
    for (const section of ['drop', 'breakdown', 'groove', 'intro']) {
      const o = orchestrate(section, home, synths, seeded(seed));
      assert.ok(![...o.arp, ...o.chords].some((m) => m === 2 || m === 5), `${section}: a reserved synth used`);
      assert.ok(o.chords.every((m) => m !== 1), 'chords never on a one-line engine');
      assert.ok(o.arp.length >= 1 && o.chords.length >= 1);
    }
  }
  const bd = orchestrate('breakdown', home, [...synths, { m: 6, engine: 'fmpad' }], seeded(2));
  assert.deepEqual(bd.chords, [6]); // the softest pad
});

test('A and B: A for its steps ending on a Drop, B a Breakdown then a Build, A back on a Drop, round', () => {
  const forms = [[16, 8], [8, 4], [32, 16], [6, 3], [4, 2], [16, 1], [64, 8], [12, 4]];
  for (let seed = 1; seed <= 40; seed++) for (const [aSteps, bSteps] of forms) {
    const arr = new Arranger(seeded(seed), { phraseSteps: 4 });
    arr.setForm({ aSteps, bSteps });
    const steps = Array.from({ length: (aSteps + bSteps) * 3 }, () => arr.next(ALL));
    const cycle = aSteps + bSteps;
    steps.forEach((st, i) => {
      const at = i % cycle;
      assert.equal(st.part, at < aSteps ? 'A' : 'B', `step ${i}`);
    });
    for (let c = 0; c < 3; c++) {
      const a = steps.slice(c * cycle, c * cycle + aSteps);
      const b = steps.slice(c * cycle + aSteps, (c + 1) * cycle);
      if (c === 0) assert.equal(a[0].section, 'intro');
      else assert.equal(a[0].section, 'drop', 'A comes back in on a Drop');
      if (aSteps > 4) assert.equal(a[aSteps - 1].section, 'drop', 'A ends on a Drop');
      assert.ok(a.every((st) => st.section !== 'breakdown'), 'no Breakdown in A: B is the Breakdown');
      // …built up to: whatever comes before A's last Drop is a Build (or the Intro, in a short first A).
      let j = aSteps - 1;
      while (j >= 0 && a[j].section === 'drop') j--;
      if (j >= 0) assert.ok(['build', 'intro'].includes(a[j].section), `before A's last Drop: ${a[j].section}`);
      const down = Math.ceil(bSteps / 2);
      b.forEach((st, j) => assert.equal(st.section, j < down ? 'breakdown' : 'build', `B step ${j}`));
      // The beat and the bass out through B's Breakdown.
      for (const st of b.slice(0, down - 1)) assert.ok(st.muted.has('perc') && st.muted.has('bass')); // (its last step may bring a beat back)
    }
  }
});

test('A and B: pressing Arr in B goes straight to the Build; no form, no parts', () => {
  const arr = new Arranger(seeded(11), { phraseSteps: 4 });
  arr.setForm({ aSteps: 4, bSteps: 8 });
  for (let i = 0; i < 5; i++) arr.next(ALL); // A, then B's first step
  arr.reset(false);
  const rest = Array.from({ length: 7 }, () => arr.next(ALL));
  assert.ok(rest.every((st) => st.part === 'B' && st.section === 'build'));
  assert.equal(arr.next(ALL).part, 'A');
  const free = new Arranger(seeded(12));
  assert.equal(free.next(ALL).part, null);
});

test('A, B, C, D: the parts in order, C as A (ending on a Drop), D as B (a Breakdown, then a Build)', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const arr = new Arranger(seeded(seed), { phraseSteps: 4 });
    const parts = [{ id: 'A', steps: 8, kind: 'main' }, { id: 'B', steps: 4, kind: 'break' }, { id: 'C', steps: 8, kind: 'main' }, { id: 'D', steps: 4, kind: 'break' }];
    arr.setForm({ parts });
    const steps = Array.from({ length: 24 * 2 }, () => arr.next(ALL));
    const want = parts.flatMap((p) => Array(p.steps).fill(p.id));
    steps.forEach((st, i) => assert.equal(st.part, want[i % 24], `step ${i}`));
    const c = steps.slice(12, 20);
    assert.equal(c[0].section, 'drop', 'C comes in on a Drop');
    assert.equal(c[7].section, 'drop', 'C ends on a Drop');
    assert.ok(c.every((st) => st.section !== 'breakdown'));
    steps.slice(20, 24).forEach((st, j) => assert.equal(st.section, j < 2 ? 'breakdown' : 'build'));
  }
  // A, B, C (no D): back to A after C.
  const arr = new Arranger(seeded(3), { phraseSteps: 4 });
  arr.setForm({ parts: [{ id: 'A', steps: 4, kind: 'main' }, { id: 'B', steps: 4, kind: 'break' }, { id: 'C', steps: 4, kind: 'main' }, { id: 'D', steps: 0, kind: 'break' }] });
  assert.deepEqual(Array.from({ length: 16 }, () => arr.next(ALL).part).join(''), 'AAAABBBBCCCCAAAA');
});

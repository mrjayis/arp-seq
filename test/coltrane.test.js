import test from 'node:test';
import assert from 'node:assert/strict';
import { pickCell, ColtraneSolo } from '../src/coltrane.js';

const seeded = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const pc = (n) => ((n % 12) + 12) % 12;
// The scale each chord's cells must stay inside (pitch classes above the root).
const LYDIAN = [0, 2, 4, 6, 7, 9, 11];
const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const MIXO = [0, 2, 4, 5, 7, 9, 10];
const ALTERED = [0, 1, 3, 4, 6, 8, 10];
const LOCRIAN = [0, 1, 3, 5, 6, 8, 10];

test('cells stay inside the chord\'s scale: substitute pentatonics and 1-2-3-5', () => {
  const rng = seeded(11);
  for (const [type, scale] of [['maj7', LYDIAN], ['min7', DORIAN], ['dom7', MIXO], ['alt', ALTERED], ['hdim7', LOCRIAN]]) {
    for (let root = 0; root < 12; root++) {
      for (let k = 0; k < 60; k++) {
        const { pcs } = pickCell({ root, type }, rng);
        assert.equal(pcs.length, 4);
        for (const n of pcs) assert.ok(scale.includes(pc(n - root)), `${type} on ${root}: ${pc(n - root)} not in its scale`);
      }
    }
  }
});

test('the major 7th uses its own pentatonic, the 5th\'s and the 2nd\'s (Lydian); 1-2-3-5 is common', () => {
  const rng = seeded(5);
  const sources = new Set();
  let digital = 0;
  for (let k = 0; k < 400; k++) {
    const c = pickCell({ root: 0, type: 'maj7' }, rng);
    sources.add(c.source);
    if (c.pcs.map((n) => n - c.pcs[0]).join() === '0,2,4,7') digital++;
  }
  assert.deepEqual([...sources].sort(), ['cell', 0, 2, 7].sort());
  assert.ok(digital > 100, `1-2-3-5 shapes: ${digital}`);
});

test('pure pentatonic (Bebop 0): a new cell on each chord, flowing in small steps, in range', () => {
  const solo = new ColtraneSolo({ rng: seeded(3) });
  const changes = [[11, 'maj7'], [2, 'dom7'], [7, 'maj7'], [10, 'dom7'], [3, 'maj7'], [3, 'maj7'], [9, 'min7'], [2, 'dom7']];
  const notes = [];
  for (let round = 0; round < 8; round++) {
    for (const [root, type] of changes) {
      // two beats of 8ths per chord: four steps
      for (let s = 0; s < 4; s++) notes.push({ n: solo.next({ root, type }, { space: 0, stepsPerBeat: 2, bebop: 0, intensity: 0.3 }), root, type, s });
    }
  }
  assert.ok(notes.every((x) => x.n !== null), 'no breaths with Space at 0');
  assert.ok(notes.every((x) => x.n >= 55 && x.n <= 81));
  // On each chord change the first note belongs to that chord's material.
  const fits = { maj7: LYDIAN, dom7: MIXO, min7: DORIAN };
  for (const x of notes) assert.ok(fits[x.type].includes(pc(x.n - x.root)), `${x.n} over ${x.root}${x.type}`);
  const leaps = notes.slice(1).map((x, i) => Math.abs(x.n - notes[i].n));
  assert.ok(Math.max(...leaps) <= 12, `largest leap ${Math.max(...leaps)}`);
  assert.ok(leaps.reduce((a, b) => a + b, 0) / leaps.length < 5, 'mostly small steps');
});

test('Space gives the line breaths between phrases', () => {
  const solo = new ColtraneSolo({ rng: seeded(9) });
  const out = [];
  for (let k = 0; k < 400; k++) out.push(solo.next({ root: 0, type: 'min7' }, { space: 0.6, stepsPerBeat: 2 }));
  const rests = out.filter((n) => n === null).length;
  assert.ok(rests > 20 && rests < 250, `rests ${rests}`);
  // and a phrase is several notes long, not single notes
  const runs = out.join(',').split(/,?null,?/).filter(Boolean).map((r) => r.split(',').length);
  assert.ok(runs.reduce((a, b) => a + b, 0) / runs.length >= 6, `average phrase ${runs}`);
  // no chord: nothing
  assert.equal(solo.next(null), null);
});

test('a chord held for a while does not repeat the same cell back to back', () => {
  const solo = new ColtraneSolo({ rng: seeded(21) });
  const cells = [];
  for (let k = 0; k < 400; k++) {
    const n = solo.next({ root: 3, type: 'maj7' }, { space: 0 });
    if (k % 4 === 0) cells.push([]);
    cells.at(-1).push(n);
  }
  const same = cells.slice(1).filter((c, i) => c.join() === cells[i].join()).length;
  assert.ok(same <= 2, `${same} repeated cells`);
});

// Giant Steps' first eight bars, as the app passes them: chord, the next chord, steps left.
const GS = [[11, 'maj7', 4], [2, 'dom7', 4], [7, 'maj7', 4], [10, 'dom7', 4], [3, 'maj7', 8], [9, 'min7', 4], [2, 'dom7', 4],
  [7, 'maj7', 4], [10, 'dom7', 4], [3, 'maj7', 4], [6, 'dom7', 4], [11, 'maj7', 8], [5, 'min7', 4], [10, 'dom7', 4]];
function play(solo, rounds, opts) {
  const out = [];
  for (let r = 0; r < rounds; r++) {
    GS.forEach(([root, type, steps], i) => {
      const [nr, nt] = GS[(i + 1) % GS.length];
      for (let s = 0; s < steps; s++) {
        const n = solo.next({ root, type }, { space: 0.1, stepsPerBeat: 2, next: { root: nr, type: nt }, stepsLeft: steps - s, ...opts });
        out.push({ n, root, type, first: s === 0, kind: solo.kind });
      }
    });
  }
  return out;
}
const SCALES = { maj7: [0, 2, 4, 6, 7, 9, 11], dom7: [0, 2, 4, 5, 7, 9, 10, 11], min7: [0, 2, 3, 4, 5, 7, 9, 10] };
const TONES = { maj7: [0, 4, 7, 11], dom7: [0, 4, 7, 10], min7: [0, 3, 7, 10] };
// Where a line comes to rest: root, 3rd, 5th or 6th (never the 7th).
const REST = { maj7: [0, 4, 7, 9], dom7: [0, 4, 7, 9], min7: [0, 3, 7, 9] };

test('enclosures: a step above and a half step below, landing on a chord tone right on the change', () => {
  const out = play(new ColtraneSolo({ rng: seeded(31) }), 12, { bebop: 1, intensity: 0.5 });
  let landed = 0;
  for (let k = 2; k < out.length; k++) {
    const x = out[k];
    if (!x.first || x.kind !== 'enclosure' || x.n === null) continue;
    const [a, b] = [out[k - 2].n, out[k - 1].n];
    assert.ok(REST[x.type].includes(pc(x.n - x.root)), `landed on ${pc(x.n - x.root)} over ${x.type}`);
    // the two notes before surround it: one above (1-2 semitones), one a half step below
    const around = [a - x.n, b - x.n].sort((p, q) => p - q);
    if (around[0] === -1 && around[1] >= 1 && around[1] <= 2) landed++;
  }
  assert.ok(landed >= 10, `enclosures landed: ${landed}`);
});

test('on every chord change the line is inside the new chord (below the outside intensity)', () => {
  const out = play(new ColtraneSolo({ rng: seeded(4) }), 10, { bebop: 0.8, intensity: 0.5 });
  const firsts = out.filter((x) => x.first && x.n !== null);
  const inside = firsts.filter((x) => SCALES[x.type].includes(pc(x.n - x.root)));
  assert.equal(inside.length, firsts.length, firsts.filter((x) => !inside.includes(x)).map((x) => `${x.kind} ${pc(x.n - x.root)} ${x.type}`).join(', '));
});

test('bebop language appears with Bebop up: scale runs, chromatic runs, motifs', () => {
  const out = play(new ColtraneSolo({ rng: seeded(8) }), 16, { bebop: 1, intensity: 0.7 });
  const kinds = new Set(out.map((x) => x.kind));
  for (const k of ['pent', 'bebop', 'chrom', 'motif', 'enclosure']) assert.ok(kinds.has(k), `no ${k} figure`);
  // three half steps in a row somewhere
  let chromatic = 0;
  for (let k = 3; k < out.length; k++) {
    const d = [1, 2, 3].map((j) => (out[k - j + 1].n ?? 0) - (out[k - j].n ?? 0));
    if (d.every((x) => Math.abs(x) === 1 && x === d[0])) chromatic++;
  }
  assert.ok(chromatic > 3, `chromatic runs: ${chromatic}`);
  // and with Bebop at 0, none of it
  const pure = play(new ColtraneSolo({ rng: seeded(8) }), 8, { bebop: 0, intensity: 0.5 });
  assert.ok(pure.every((x) => ['pent', 'motif', 'end'].includes(x.kind) || x.n === null));
});

test('the build: higher, busier and with side-slips outside only as intensity rises', () => {
  const avg = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const low = play(new ColtraneSolo({ rng: seeded(2) }), 10, { bebop: 0.5, intensity: 0, space: 0.5 });
  const high = play(new ColtraneSolo({ rng: seeded(2) }), 10, { bebop: 0.5, intensity: 1, space: 0.5 });
  const notes = (o) => o.filter((x) => x.n !== null).map((x) => x.n);
  assert.ok(avg(notes(high)) - avg(notes(low)) > 3, `register ${avg(notes(low))} → ${avg(notes(high))}`);
  assert.ok(notes(high).length > notes(low).length, 'fewer breaths when built up');
  assert.ok(!low.some((x) => x.kind === 'outside'));
  assert.ok(high.some((x) => x.kind === 'outside'));
  // a side-slip is followed straight away by a figure back inside
  for (let k = 1; k < high.length; k++) {
    if (high[k - 1].kind === 'outside' && high[k].kind !== 'outside' && high[k].n !== null && high[k].kind === 'pent') {
      assert.ok(SCALES[high[k].type].includes(pc(high[k].n - high[k].root)));
    }
  }
});

test('restated motifs never stammer on one note', () => {
  const solo = new ColtraneSolo({ rng: seeded(17) });
  const out = play(solo, 30, { bebop: 0.6, intensity: 0.6 });
  for (let k = 1; k < out.length; k++) {
    if (out[k].kind === 'motif' && out[k - 1].kind === 'motif' && out[k].n !== null) assert.notEqual(out[k].n, out[k - 1].n);
  }
});

test('phrases can end on the downbeat: a last chord tone on the change, then the breath', () => {
  const solo = new ColtraneSolo({ rng: seeded(12) });
  const out = [];
  for (let r = 0; r < 20; r++) {
    GS.forEach(([root, type, steps], i) => {
      const [nr, nt] = GS[(i + 1) % GS.length];
      for (let s = 0; s < steps; s++) {
        const n = solo.next({ root, type }, { space: 0.5, stepsPerBeat: 2, next: { root: nr, type: nt }, stepsLeft: steps - s, bebop: 0.5, intensity: 0.4, downbeat: s % 4 === 0 });
        out.push({ n, root, type, first: s === 0, ended: solo.ended });
      }
    });
  }
  // the last note before each breath
  const lasts = out.filter((x, k) => x.n !== null && out[k + 1]?.n === null);
  const onChange = lasts.filter((x) => x.first);
  assert.ok(onChange.length / lasts.length > 0.5, `${onChange.length} of ${lasts.length} phrases end on a change`);
  for (const x of onChange) {
    assert.ok(x.ended, 'flagged as a phrase end (held on)');
    assert.ok(REST[x.type].includes(pc(x.n - x.root)), `ends on ${pc(x.n - x.root)} over ${x.type}`);
  }
  // and the breath really follows it
  for (const x of out.filter((y) => y.ended)) assert.equal(out[out.indexOf(x) + 1].n, null);
});

test('every phrase ends on a tone that rests: root, 3rd, 5th or 6th (never a 7th or a tension)', async () => {
  const { restTones } = await import('../src/coltrane.js');
  for (const space of [0.2, 0.5, 0.9]) {
    const solo = new ColtraneSolo({ rng: seeded(Math.round(space * 100)) });
    const out = [];
    for (let r = 0; r < 20; r++) {
      GS.forEach(([root, type, steps], i) => {
        const [nr, nt] = GS[(i + 1) % GS.length];
        for (let s = 0; s < steps; s++) {
          const n = solo.next({ root, type }, { space, stepsPerBeat: 2, next: { root: nr, type: nt }, stepsLeft: steps - s, bebop: 0.7, intensity: 0.4, downbeat: s % 4 === 0 });
          out.push({ n, root, type });
        }
      });
    }
    const lasts = out.filter((x, k) => x.n !== null && out[k + 1] && out[k + 1].n === null);
    assert.ok(lasts.length > 5);
    for (const x of lasts) assert.ok(REST[x.type].includes(pc(x.n - x.root)), `space ${space}: ends on ${pc(x.n - x.root)} over ${x.type}`);
  }
  // half-diminished: its own ♭5; an altered dominant: no 5th to rest on
  assert.deepEqual(restTones({ root: 0, type: 'hdim7' }).map(([p]) => p).sort((a, b) => a - b), [0, 3, 6]);
  assert.deepEqual(restTones({ root: 0, type: 'alt' }).map(([p]) => p).sort((a, b) => a - b), [0, 4]);
});

import { rhythmCell, cellNotes, RHYTHM_CELLS } from '../src/coltrane.js';
test('solo rhythm cells: mixed values, a beat or two each, calmer low in the build and busier at the peak', () => {
  for (const c of RHYTHM_CELLS) {
    const beats = c.d.reduce((s, x) => s + Math.abs(x), 0);
    assert.ok(Math.abs(beats - Math.round(beats)) < 1e-9 && Math.round(beats) >= 1 && Math.round(beats) <= 2);
  }
  let x = 5;
  const rng = () => ((x = (x * 16807) % 2147483647) / 2147483647);
  const notesPerBeat = (intensity) => {
    let notes = 0, beats = 0;
    for (let i = 0; i < 2000; i++) { const c = rhythmCell({ mix: 1, intensity, rng }); notes += cellNotes(c).length; beats += c.beats; }
    return notes / beats;
  };
  assert.ok(notesPerBeat(1) > notesPerBeat(0) + 0.8, `${notesPerBeat(0)} → ${notesPerBeat(1)}`);
  // Kinds: more than a handful of different cells come up.
  const kinds = new Set(Array.from({ length: 300 }, () => rhythmCell({ mix: 1, rng }).d.join()));
  assert.ok(kinds.size >= 8);
  // mix 0: one note a step at the Rate.
  assert.deepEqual(rhythmCell({ mix: 0, plain: 1 / 2, rng }).d, [0.5, 0.5]);
  // No 2-beat cell with a beat left.
  for (let i = 0; i < 200; i++) assert.equal(rhythmCell({ mix: 1, room: 1, rng }).beats, 1);
  assert.deepEqual(cellNotes({ d: [-0.5, 0.5] }), [{ at: 0.5, len: 0.5 }]);
});

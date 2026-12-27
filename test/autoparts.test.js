import test from 'node:test';
import assert from 'node:assert/strict';
import { autoParts, composeChords, partDrums, partMono, richness, PARTS } from '../src/autoparts.js';
import { CHORDS, autoKey, defaultSteps, PROGRESSION_PRESETS, RATES, MODES } from '../src/core.js';
import { KITS, parsePattern } from '../src/percussion.js';
import { emptyRow } from '../src/breaks.js';

const seeded = (seed = 7) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const slots = (list, beats = 4) => list.map(([root, type]) => ({ root, type, beats }));
const POP = slots([[0, 'maj'], [7, 'maj'], [9, 'min'], [5, 'maj']]);
const names = (p) => p.map((c) => `${c.root}${c.type}`).join(' ');
const beats = (p) => p.reduce((s, c) => s + c.beats, 0);
const MAJOR = [0, 2, 4, 5, 7, 9, 11];

test('autoKey: the key and whether it\'s minor', () => {
  assert.deepEqual(autoKey(POP), { tonic: 0, minor: false });
  assert.deepEqual(autoKey(slots([[9, 'min'], [5, 'maj'], [0, 'maj'], [7, 'maj']])), { tonic: 9, minor: true });
});

test('chords: every part keeps A\'s rhythm, differs from A, and B and D lean on the dominant', () => {
  for (const [name, list] of Object.entries(PROGRESSION_PRESETS)) {
    const a = slots(list);
    for (let seed = 1; seed < 40; seed++) {
      for (const role of PARTS) {
        const p = composeChords(a, role, { rng: seeded(seed), to: a[0] });
        assert.equal(beats(p), beats(a), name);
        assert.notEqual(names(p), names(a), `${name} ${role}`);
        assert.ok(p.every((c) => CHORDS[c.type] && c.root >= 0 && c.root < 12 && c.oct >= -1 && c.oct <= 1));
      }
    }
  }
  for (let seed = 1; seed < 60; seed++) {
    const b = composeChords(POP, 'B', { rng: seeded(seed) });
    assert.notEqual(b[0].root, 0); // away from home
    assert.ok([7, 5].includes(b[3].root));
    assert.equal(composeChords(POP, 'D', { rng: seeded(seed) })[3].root, 7); // and back to it
    // B and C stay in C major, with triads as A has.
    for (const c of [...b, ...composeChords(POP, 'C', { rng: seeded(seed) })]) {
      assert.ok(CHORDS[c.type].intervals.length === 3 && CHORDS[c.type].intervals.every((i) => MAJOR.includes((c.root + i) % 12)), names([c]));
    }
  }
});

test('chords: power chords stay power chords, one long chord finds somewhere to go, chromatic pieces and rests work', () => {
  assert.equal(richness(slots([[0, 'pow5'], [8, 'pow5']])), 'power');
  assert.ok(composeChords(slots([[0, 'pow5'], [8, 'pow5'], [3, 'pow5'], [10, 'pow5']]), 'D', { rng: seeded(3) }).every((c) => c.type === 'pow5'));
  const vamp = composeChords(slots([[2, 'min9']], 16), 'B', { rng: seeded(4) });
  assert.equal(beats(vamp), 16);
  assert.ok(vamp.length === 2 && vamp[0].root !== 2);
  const giant = slots([[11, 'maj7'], [2, 'dom7'], [7, 'maj7'], [10, 'dom7'], [3, 'maj7'], [6, 'dom7']], 2).concat(slots([[11, 'maj7']]));
  for (const role of PARTS) assert.notEqual(names(composeChords(giant, role, { rng: seeded(5), to: giant[0] })), names(giant));
  const rested = [...POP.slice(0, 3), { root: 0, type: 'rest', beats: 4 }];
  assert.equal(composeChords(rested, 'C', { rng: seeded(6) })[3].type, 'rest');
  assert.equal(beats(composeChords(slots([[0, 'maj']], 3), 'C', { rng: seeded(6) })) % 4, 0);
});

const setup = (over = {}) => ({
  prog: { progression: Array.from({ length: 128 }, (_, i) => POP[i % 4]), progLength: 4 },
  seq: { steps: defaultSteps(), length: 4 }, arp: { arpOn: true, mode: 'up', rate: '1/16', octaves: 4, gate: 80 },
  osc2: { osc2On: true, osc2Mode: 'line', osc2BassStyle: 'walk', osc2BassRate: 'auto' },
  chords: { chordMode: 'rhythm', chordSteps: 8, chordHits: 3 }, mono: { monoSeq: [{ n: 36, t: false }, { n: null, t: false }, { n: 43, t: false }, { n: 48, t: false }] },
  effects: { delaySendSyn1: 30, reverbSendSyn1: 70, reverbSendDrums: 15, delayTime: '1/8' }, syn1: { s1Cutoff: 900 },
  drum: { preset: 'Funk', rows: parsePattern(KITS.linn.presets.Funk, KITS.linn.voices), conds: {}, lens: {}, evolve: 0, fill: 0 },
  brk: Array.from({ length: 16 }, (_, i) => ({ ...emptyRow(), slice: i % 2 ? null : i })), ...over,
});

test('parts: every module has a B, C and D; the sounds carry through, the playing varies, A is untouched', () => {
  const a = setup();
  const before = JSON.stringify(a);
  for (let seed = 1; seed < 40; seed++) {
    const out = autoParts(a, { rng: seeded(seed), voices: KITS.linn.voices });
    for (const m of Object.keys(a)) for (const p of PARTS) assert.ok(out[m][p], `${m} ${p}`);
    for (const p of PARTS) {
      assert.deepEqual(out.syn1[p], a.syn1);
      assert.equal(out.prog[p].progression.length, 128);
      const offs = new Set(a.seq.steps.map((s) => s.offset));
      assert.ok(out.seq[p].steps.length === a.seq.steps.length && out.seq[p].steps.some((s) => s.on));
      assert.ok(out.seq[p].steps.every((s) => offs.has(s.offset) || offs.has(s.offset - 12)));
      assert.ok(MODES.includes(out.arp[p].mode) && RATES[out.arp[p].rate] && out.arp[p].octaves <= 4);
      assert.equal(out.effects[p].reverbSendDrums, 15);
      assert.ok(out.effects[p].reverbSendSyn1 <= 80);
      assert.ok(out.brk[p].length === 16);
      assert.notDeepEqual(out.drum[p].rows, a.drum.rows);
    }
    assert.ok(new Set(PARTS.map((p) => names(out.prog[p].progression.slice(0, 4)))).size === 3);
  }
  assert.equal(JSON.stringify(a), before);
});

test('parts without a progression: the chords you hold carry through', () => {
  const a = setup();
  const out = autoParts(a, { rng: seeded(2), voices: KITS.linn.voices, progOn: false });
  for (const p of PARTS) assert.deepEqual(out.prog[p], a.prog);
});

test('beats: D is half-time, B lighter, C bigger, on every kit and pattern; silent sample rows aren\'t used', () => {
  const hits = (d) => Object.values(d.rows).flat().filter((v) => v > 0).length;
  const linn = setup().drum;
  const d = partDrums(linn, 'D', KITS.linn.voices, { rng: seeded(1) });
  assert.equal(d.rows.sdLinn[8], 1);
  assert.equal(d.rows.sdLinn[4], 0);
  assert.equal(d.rows.bdLinn[0], 1);
  for (const [k, kit] of Object.entries(KITS)) {
    for (const [name, preset] of Object.entries(kit.presets)) {
      const a = { preset: name, rows: parsePattern(preset, kit.voices), conds: {}, lens: preset.lens ? Object.fromEntries(kit.voices.map((v) => [v.id, preset.lens])) : {} };
      for (const role of PARTS) {
        const out = partDrums(a, role, kit.voices, { rng: seeded(9) });
        assert.ok(hits(out) > 0, `${k} ${name} ${role}`);
        for (const v of kit.voices) assert.ok(out.rows[v.id].length === 16 && out.conds[v.id].length === 16);
      }
    }
  }
  const only = ['u_kick', 'u_snare', 'u_chh'];
  const a = { preset: 'x', rows: parsePattern({ u_kick: 'X.......X.......', u_snare: '....X.......X...', u_chh: 'x.x.x.x.x.x.x.x.' }, KITS.user.voices) };
  for (const role of PARTS) {
    const out = partDrums(a, role, KITS.user.voices, { rng: seeded(3), playable: (id) => only.includes(id) });
    for (const [id, row] of Object.entries(out.rows)) if (!only.includes(id)) assert.ok(row.every((v) => v === 0), id);
  }
});

test('the bass line follows the new chords when it followed the old ones', () => {
  const from = slots([[0, 'maj'], [5, 'maj']]);
  const to = slots([[9, 'min'], [7, 'maj']]);
  const seq = Array.from({ length: 32 }, (_, i) => ({ n: i % 8 ? null : i < 16 ? 36 : 41, t: false }));
  const c = partMono(seq, 'C', { from, to });
  assert.deepEqual([c[0].n % 12, c[8].n % 12, c[16].n % 12, c[24].n % 12], [9, 9, 7, 7]);
  assert.ok(Math.abs(c[0].n - 36) <= 6);
  assert.equal(partMono(seq.slice(0, 16), 'C', { from, to })[0].n, 36); // a riff: as it is
});

test('new parts: never the last ones\' chords again, even from two chords', () => {
  const a = setup({ prog: { progression: Array.from({ length: 128 }, (_, i) => ({ root: i % 2 ? 10 : 2, type: i % 2 ? 'maj' : 'min', beats: 8 })), progLength: 2 } });
  let last = {};
  for (let seed = 1; seed < 30; seed++) {
    const out = autoParts(a, { rng: seeded(seed), voices: KITS.linn.voices, last });
    const now = Object.fromEntries(PARTS.map((p) => [p, out.prog[p].progression.slice(0, out.prog[p].progLength)]));
    for (const p of PARTS) if (last[p]) assert.notEqual(names(now[p]), names(last[p]));
    last = now;
  }
});

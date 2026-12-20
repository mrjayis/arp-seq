import test from 'node:test';
import assert from 'node:assert/strict';
import { DRUM_PRESETS, DRUM_STEPS, VOICES, parsePattern, hitsAt } from '../src/percussion.js';
import { GROOVES } from '../src/groove.js';

test('every preset parses to 16 steps for every voice with only known voices', () => {
  const ids = new Set(VOICES.map((v) => v.id));
  for (const [name, preset] of Object.entries(DRUM_PRESETS)) {
    for (const [id, row] of Object.entries(preset)) {
      if (id === 'groove') { assert.ok(GROOVES[row], `${name}: groove ${row}`); continue; }
      assert.ok(ids.has(id), `${name}: unknown voice ${id}`);
      assert.equal(row.length, DRUM_STEPS, `${name}.${id} is ${row.length} steps`);
      assert.match(row, /^[Xx.]+$/, `${name}.${id}`);
    }
    const rows = parsePattern(preset);
    for (const { id } of VOICES) assert.equal(rows[id].length, DRUM_STEPS);
  }
});

test('hitsAt returns accented and normal hits, skipping muted voices', () => {
  const rows = parsePattern({ kick: 'X...x...........', claves: 'x...............' });
  assert.deepEqual(hitsAt(rows, 0), [{ id: 'kick', gain: 1 }, { id: 'claves', gain: 0.65 }]);
  assert.deepEqual(hitsAt(rows, 4), [{ id: 'kick', gain: 0.65 }]);
  assert.deepEqual(hitsAt(rows, 1), []);
  assert.deepEqual(hitsAt(rows, 16), hitsAt(rows, 0)); // wraps
  assert.deepEqual(hitsAt(rows, 0, { kick: true }), [{ id: 'claves', gain: 0.65 }]);
});

test('Bossa Nova uses the bossa clave and the dotted bass figure', () => {
  const rows = parsePattern(DRUM_PRESETS['Bossa Nova']);
  const on = (id) => rows[id].map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
  assert.deepEqual(on('claves'), [0, 3, 6, 10, 13]);
  assert.deepEqual(on('kick'), [0, 3, 4, 7, 8, 11, 12, 15]);
});

import { KITS, KIT_ORDER, DrumSynth } from '../src/percussion.js';

test('every kit has unique voices with sounds and valid 16-step presets', () => {
  assert.deepEqual([...KIT_ORDER].sort(), Object.keys(KITS).sort());
  const seen = new Set();
  for (const key of KIT_ORDER) {
    const { voices, presets } = KITS[key];
    const ids = new Set(voices.map((v) => v.id));
    for (const { id, gm } of voices) {
      assert.ok(!seen.has(id), `${id} used by two kits`);
      seen.add(id);
      // "Your samples" rows play loaded recordings; every other row needs a synth voice.
      if (key === 'user') assert.equal(typeof DrumSynth.prototype.playSample, 'function');
      else assert.equal(typeof DrumSynth.prototype[id], 'function', `${key}: no sound for ${id}`);
      assert.ok(gm >= 35 && gm <= 81, `${id} GM note ${gm}`);
    }
    assert.ok(Object.keys(presets).length >= 3, `${key} presets`);
    for (const [name, preset] of Object.entries(presets)) {
      for (const [id, row] of Object.entries(preset)) {
        if (id === 'conds' || id === 'lens' || id === 'feel') continue; // conditions, lengths and feel: checked below
        if (id === 'groove') { assert.ok(GROOVES[row], `${key}/${name}: groove ${row}`); continue; }
        assert.ok(ids.has(id), `${key}/${name}: ${id} is not in this kit`);
        assert.equal(row.length, preset.lens || DRUM_STEPS, `${key}/${name}.${id}`);
        assert.match(row, /^[Xx.]+$/);
      }
      // Every chance condition sits on a hit, and names a real condition.
      for (const [id, at] of Object.entries(preset.conds || {})) {
        assert.ok(ids.has(id), `${key}/${name}: conds for ${id}`);
        for (const [i, c] of Object.entries(at)) {
          assert.notEqual(preset[id][i], '.', `${key}/${name}: ${id} condition on an empty cell ${i}`);
          assert.ok(CONDITIONS[c] !== undefined && c !== '', `${key}/${name}: ${c}`);
        }
      }
      const rows = parsePattern(preset, voices);
      assert.deepEqual(Object.keys(rows).sort(), [...ids].sort());
    }
  }
});

test('hitsAt reads the given kit', () => {
  const { voices, presets } = KITS[808];
  const rows = parsePattern(presets.House, voices);
  assert.deepEqual(hitsAt(rows, 0, {}, voices).map((h) => h.id), ['bd808', 'ch808']);
  assert.deepEqual(hitsAt(rows, 2, {}, voices).map((h) => h.id), ['oh808']);
  assert.deepEqual(hitsAt(rows, 4, { cp808: true }, voices).map((h) => h.id), ['bd808', 'ch808']);
});

import { matchSlot, assignSamples, planSamples, VOICES_USER } from '../src/percussion.js';

test('sample files are matched to rows by name', () => {
  const cases = {
    'LinnDrum Kick.wav': 'u_kick', 'BD.WAV': 'u_kick', 'linn_bass_drum.aif': 'u_kick',
    'LD_Snare_1.wav': 'u_snare', 'SD2.wav': 'u_snare',
    'Linn Sidestick.wav': 'u_rim', 'RIMSHOT.WAV': 'u_rim',
    'Clap.wav': 'u_clap',
    'HHCLOSED.WAV': 'u_chh', 'Hi-Hat closed.wav': 'u_chh', 'chh.wav': 'u_chh', 'hihat.wav': 'u_chh',
    'HHOPEN.WAV': 'u_ohh', 'Open Hat.wav': 'u_ohh', 'ohh.wav': 'u_ohh',
    'Tom Hi.wav': 'u_tomhi', 'TOM1.WAV': 'u_tomhi', 'High Tom.wav': 'u_tomhi',
    'Tom Lo.wav': 'u_tomlo', 'tom3.wav': 'u_tomlo', 'Floor Tom.wav': 'u_tomlo',
    'Tambourine.wav': 'u_tamb', 'CABASA.WAV': 'u_cabasa', 'Cowbell.wav': 'u_cowbell',
    'Crash.wav': 'u_cymbal', 'Ride.wav': 'u_cymbal',
    'Conga Hi.wav': null, 'tom2.wav': null,
    // First three letters decide: a clap is never a hi-hat, whatever follows.
    'CLAP.WAV': 'u_clap', 'Clap ch1.wav': 'u_clap', 'CLAP HH.wav': 'u_clap', 'Claps hat.wav': 'u_clap',
    'CHH.WAV': 'u_chh', 'CH1.wav': 'u_chh', 'HHC.wav': 'u_chh', 'Closed.wav': 'u_chh',
    'OHH.WAV': 'u_ohh', 'HHO.wav': 'u_ohh', 'Open.wav': 'u_ohh',
    '01 Kick.wav': 'u_kick', 'LM1 SNARE.WAV': 'u_snare', 'SSTICK.WAV': 'u_rim',
    'TOMH.WAV': 'u_tomhi', 'TOML.WAV': 'u_tomlo', 'TOMM.WAV': null,
    'Chimes.wav': null, 'CONGAL.WAV': null,
    // Open/closed written after the word.
    'Hat Open.wav': 'u_ohh', 'HiHat Open.wav': 'u_ohh', 'HH Open.wav': 'u_ohh', 'Hihat O.wav': 'u_ohh',
    'Hat Closed.wav': 'u_chh', 'HH Closed.wav': 'u_chh', 'HiHat.wav': 'u_chh', 'HHOP.WAV': 'u_ohh', 'HHCL.WAV': 'u_chh',
  };
  for (const [file, slot] of Object.entries(cases)) assert.equal(matchSlot(file), slot, file);
});

test('assignSamples fills named rows, then empty rows, and reports what did not fit', () => {
  const f = (name) => ({ name });
  const { assigned, leftover } = assignSamples(
    [f('Kick.wav'), f('Conga Hi.wav'), f('Snare.wav'), f('Kick 2.wav')],
    new Set(['u_rim']),
  );
  const map = Object.fromEntries(assigned.map(([slot, file]) => [slot, file.name]));
  assert.equal(map.u_kick, 'Kick.wav');
  assert.equal(map.u_snare, 'Snare.wav');
  // Unrecognised files go to the first empty rows (Rimshot is already filled).
  assert.equal(map.u_clap, 'Conga Hi.wav');
  assert.equal(map.u_chh, 'Kick 2.wav');
  assert.equal(leftover.length, 0);
  // A prefix shared by the whole batch is skipped before the first three letters.
  const linn = assignSamples([f('LD_CLAP.wav'), f('LD_HHCL.wav'), f('LD_KICK.wav')]);
  assert.deepEqual(Object.fromEntries(linn.assigned.map(([s, x]) => [x.name, s])),
    { 'LD_CLAP.wav': 'u_clap', 'LD_HHCL.wav': 'u_chh', 'LD_KICK.wav': 'u_kick' });
  const many = assignSamples(Array.from({ length: 14 }, (_, i) => f(`x${i}.wav`)));
  assert.equal(many.assigned.length, VOICES_USER.length);
  assert.equal(many.leftover.length, 2);
});

import { mapPreset } from '../src/percussion.js';

test('the Latin rhythms play on the 808 with its congas, claves and maracas', () => {
  const k808 = KITS[808];
  for (const name of Object.keys(DRUM_PRESETS)) assert.ok(k808.presets[name], `808 has ${name}`);
  const latin = DRUM_PRESETS['Bossa Nova'];
  const on808 = k808.presets['Bossa Nova'];
  assert.equal(on808.cl808, latin.claves);
  assert.equal(on808.bd808, latin.kick);
  assert.equal(on808.lc808, latin.congaLo);
  // Mambo's bongo and conga parts share the mid conga: merged, stronger hit wins.
  const mambo = k808.presets.Mambo;
  assert.equal(mambo.mc808.length, DRUM_STEPS);
  const rows = parsePattern(mambo, k808.voices);
  const hits = (id) => rows[id].map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
  assert.deepEqual(hits('cb808'), [0, 2, 4, 6, 8, 10, 12, 14]);
  assert.deepEqual(mapPreset({ a: 'x.X.', b: 'X.x.' }, { a: 't', b: 't' }), { t: 'X.X.' });
  assert.deepEqual(mapPreset({ a: 'x...', z: 'X...' }, { a: 't' }), { t: 'x...' });
});

import { tuneRate } from '../src/percussion.js';

test('sample tuning maps semitones to playback rate', () => {
  assert.equal(tuneRate(0), 1);
  assert.ok(Math.abs(tuneRate(12) - 2) < 1e-12);
  assert.ok(Math.abs(tuneRate(-12) - 0.5) < 1e-12);
  assert.ok(Math.abs(tuneRate(7) - 1.4983) < 1e-4);
  assert.equal(tuneRate(undefined), 1);
  assert.equal(tuneRate(99), 4); // clamped to ±24
});

import { condPasses, isFillBar, drumHits, addFill } from '../src/percussion.js';

test('trig conditions', () => {
  const on = (cond, cycle, extra = {}) => condPasses(cond, { cycle, ...extra });
  assert.deepEqual([0, 1, 2, 3].map((c) => on('1:2', c)), [true, false, true, false]);
  assert.deepEqual([0, 1, 2, 3].map((c) => on('2:2', c)), [false, true, false, true]);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map((c) => on('4:4', c)), [false, false, false, true, false, false, false, true]);
  assert.equal(on('first', 0), true);
  assert.equal(on('first', 1), false);
  assert.equal(on('!first', 3), true);
  assert.equal(on('fill', 0, { fill: true }), true);
  assert.equal(on('fill', 0, { fill: false }), false);
  assert.equal(on('!fill', 0, { fill: true }), false);
  assert.equal(on('', 5), true);
  let n = 0;
  let seed = 7;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 1000; i++) if (condPasses('25%', { rng })) n++;
  assert.ok(n > 200 && n < 300, `${n}`);
});

test('fill bars', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 7].map((bar) => isFillBar(bar * 16 + 5, 4)), [false, false, false, true, false, true]);
  assert.equal(isFillBar(16 * 3, 0), false);
  assert.equal(isFillBar(16, 2), true);
});

test('per-row lengths make rows drift against each other (polymeter)', () => {
  const voices = [{ id: 'a' }, { id: 'b' }];
  const rows = { a: [1, ...new Array(15).fill(0)], b: [1, ...new Array(15).fill(0)] };
  const hitsOf = (id, steps, opts) => Array.from({ length: steps }, (_, s) => s).filter((s) => drumHits(rows, s, { voices, ...opts }).some((h) => h.id === id));
  assert.deepEqual(hitsOf('a', 48, { lens: { b: 12 } }), [0, 16, 32]);
  assert.deepEqual(hitsOf('b', 48, { lens: { b: 12 } }), [0, 12, 24, 36]);
  // Conditions count loops of the row's own length.
  assert.deepEqual(hitsOf('b', 48, { lens: { b: 12 }, conds: { b: ['1:2'] } }), [0, 24]);
  assert.deepEqual(hitsOf('a', 64, { conds: { a: ['fill'] }, fill: true }), [0, 16, 32, 48]);
  assert.deepEqual(hitsOf('a', 64, { conds: { a: ['fill'] }, fill: false }), []);
});

test('addFill writes fill-only hits on empty cells of the last beat', () => {
  const { voices, presets } = KITS[808];
  const rows = parsePattern(presets.House, voices);
  const conds = {};
  const before = JSON.stringify(rows.bd808);
  const n = addFill(rows, conds, voices);
  assert.ok(n >= 4, `${n} added`);
  assert.equal(JSON.stringify(rows.bd808), before); // kick untouched
  for (const [id, c] of Object.entries(conds)) {
    c.forEach((cond, i) => { if (cond) { assert.equal(cond, 'fill'); assert.ok(i >= 12 && rows[id][i] > 0); } });
  }
  assert.ok(addFill(parsePattern(DRUM_PRESETS['Bossa Nova']), {}, KITS.latin.voices) > 0); // Latin uses congas/bongos
});

test('a shared first word that names the instrument is kept when matching files', () => {
  const f = (name) => ({ name });
  const rowsOf = (names) => Object.fromEntries(assignSamples(names.map(f)).assigned.map(([slot, x]) => [x.name, slot]));
  assert.deepEqual(rowsOf(['Tom Hi.wav', 'Tom Lo.wav']), { 'Tom Hi.wav': 'u_tomhi', 'Tom Lo.wav': 'u_tomlo' });
  assert.equal(rowsOf(['Snare 1.wav', 'Snare 2.wav'])['Snare 1.wav'], 'u_snare');
  assert.deepEqual(rowsOf(['LD_Tom_Hi.wav', 'LD_Tom_Lo.wav']), { 'LD_Tom_Hi.wav': 'u_tomhi', 'LD_Tom_Lo.wav': 'u_tomlo' });
  // A brand prefix is still skipped.
  assert.deepEqual(rowsOf(['LinnDrum Clap.wav', 'LinnDrum Kick.wav']), { 'LinnDrum Clap.wav': 'u_clap', 'LinnDrum Kick.wav': 'u_kick' });
});

import { presetConds, presetLens, TRIPLET_FEEL, CONDITIONS } from '../src/percussion.js';

test('jazz kit: triplet feel, ride pattern, comping by chance, a 3/4 waltz', () => {
  const jazz = KITS.jazz;
  assert.equal(jazz.feel, 'triplet');
  // the swung "and" is two-thirds through the beat; the triplet's middle a third
  assert.deepEqual(TRIPLET_FEEL.slice(0, 3), [0, 1 / 3, 2 / 3]);
  const swing = jazz.presets.Swing;
  const rows = parsePattern(swing, jazz.voices);
  // ride on every beat plus the swung "and" of 2 and 4; accents on 2 and 4
  assert.deepEqual(rows.jRide.map((v, i) => (v ? i : -1)).filter((i) => i >= 0), [0, 4, 6, 8, 12, 14]);
  assert.ok(rows.jRide[4] > rows.jRide[0] && rows.jRide[12] > rows.jRide[8]);
  assert.deepEqual(rows.jHat.map((v, i) => (v ? i : -1)).filter((i) => i >= 0), [4, 12]);
  // every snare hit is a chance, so the comping changes from bar to bar
  const conds = presetConds(swing);
  rows.jSnare.forEach((v, i) => { if (v) assert.match(conds.jSnare[i], /%$/); });
  assert.equal(conds.jSnare.length, DRUM_STEPS);
  // the waltz loops every 12 cells (three beats)
  const waltz = presetLens(jazz.presets['Jazz waltz (3/4)'], jazz.voices);
  assert.ok(Object.values(waltz).every((n) => n === 12));
  assert.deepEqual(presetLens(swing, jazz.voices), {});
});

import { mapJazzPreset } from '../src/percussion.js';

test('every kit has the jazz patterns, on its own sounds, swung', () => {
  for (const key of ['latin', '808', 'linn', 'user']) {
    const { presets, voices } = KITS[key];
    const names = Object.keys(presets).filter((n) => /^Jazz /.test(n));
    assert.equal(names.length, Object.keys(KITS.jazz.presets).length, key);
    for (const n of names) assert.equal(presets[n].feel, 'triplet', `${key}/${n}`);
    const swing = parsePattern(presets['Jazz swing'], voices);
    // some row carries the ride: every beat plus the swung "ands" of 2 and 4
    const ride = Object.entries(swing).find(([, r]) => r.map((v, i) => (v ? i : -1)).filter((i) => i >= 0).join() === '0,4,6,8,12,14');
    assert.ok(ride, `${key}: no ride row`);
  }
  // the 808's ride isn't on the open hat (its closed hat, the foot hi-hat, would choke it)
  assert.ok(!KITS['808'].presets['Jazz swing'].oh808);
});

test('mapping a jazz pattern: a sure hit on a shared row wins over a chance', () => {
  const p = { a: 'x...', b: 'x.x.', conds: { b: { 0: '50%', 2: '25%' } } };
  const out = mapJazzPreset(p, { a: 'r', b: 'r' });
  assert.equal(out.r, 'x.x.');
  assert.deepEqual(out.conds, { r: { 2: '25%' } }); // cell 0: row a always plays it
  assert.equal(out.feel, 'triplet');
});

test('planSamples: the first kick on Kick, the other kicks kept as Kick\'s choices, no-name files on empty rows', () => {
  const f = (name) => ({ name });
  const files = ['Kick 1.wav', 'Kick 2.wav', 'Kick 3.wav', 'Snare 1.wav', 'Snare 2.wav', 'Weird Noise.wav'].map(f);
  const { assigned, rowOf } = planSamples(files);
  const on = Object.fromEntries(assigned.map(([row, file]) => [row, file.name]));
  assert.equal(on.u_kick, 'Kick 1.wav');
  assert.equal(on.u_snare, 'Snare 1.wav');
  assert.ok(!Object.values(on).includes('Kick 2.wav') && !Object.values(on).includes('Snare 2.wav'), 'extra kicks and snares only join the menus');
  assert.equal(rowOf.get(files[2]), 'u_kick');
  assert.equal(rowOf.get(files[4]), 'u_snare');
  assert.equal(on.u_rim, 'Weird Noise.wav'); // (an unrecognised name: the first empty row, as before…)
  assert.equal(rowOf.get(files[5]), ''); // (…but no row's own)
  // Dropped on a row: all of them are that row's, the first goes on it.
  const t = planSamples([f('a.wav'), f('b.wav')], new Set(), VOICES_USER, 'u_clap');
  assert.deepEqual(t.assigned.map(([r, x]) => [r, x.name]), [['u_clap', 'a.wav']]);
  assert.equal(t.rowOf.get(t.assigned[0][1]), 'u_clap');
});

import { cleanKit, kitSounds, freeName } from '../src/percussion.js';
test('saved kits: cleaned to their shape, their sounds, and free names', () => {
  assert.equal(cleanKit(null), null);
  assert.equal(cleanKit({ name: '  ' }), null);
  const k = cleanKit({
    name: ' 909 ',
    rows: { u_kick: 'a', u_snare: 'b', bogus: 'z', u_clap: 5 },
    mix: { levels: { u_kick: 200, bogus: 3 }, tunes: { u_snare: -20 } },
    lib: [{ id: 'a', name: 'Kick 1', row: 'u_kick' }, { id: 'c', name: 'Kick 2', row: 'u_kick' }, { id: 'a' }, { id: 'd', row: 'nope' }, 7],
  });
  assert.equal(k.name, '909');
  assert.deepEqual(k.rows, { u_kick: 'a', u_snare: 'b' });
  assert.deepEqual(k.mix, { levels: { u_kick: 150 }, tunes: { u_snare: -12 } });
  assert.deepEqual(k.lib.map((e) => [e.id, e.row]), [['a', 'u_kick'], ['c', 'u_kick'], ['d', ''], ['b', 'u_snare']]);
  assert.deepEqual(kitSounds(k).sort(), ['a', 'b', 'c', 'd']);
  assert.equal(freeName('909', ['808']), '909');
  assert.equal(freeName('909', ['909', '909 2']), '909 3');
});

import { rrNext, RR_MODES } from '../src/percussion.js';
test('round robin: in turn, or at random never the same twice running', () => {
  assert.deepEqual(RR_MODES, ['cycle', 'random']);
  let i = -1;
  const seen = [];
  for (let k = 0; k < 7; k++) { i = rrNext(i, 3); seen.push(i); }
  assert.deepEqual(seen, [0, 1, 2, 0, 1, 2, 0]);
  assert.equal(rrNext(4, 1), 0);
  let last = -1;
  const counts = [0, 0, 0, 0];
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let k = 0; k < 400; k++) {
    const n = rrNext(last, 4, 'random', rand);
    assert.ok(n >= 0 && n < 4);
    assert.notEqual(n, last);
    counts[n]++;
    last = n;
  }
  assert.ok(counts.every((c) => c > 60), counts.join());
});

import { VEL_LAYERS, layerFor, rowLayers } from '../src/percussion.js';
test('velocity layers: a hit picks its layer, or the nearest with sounds', () => {
  assert.deepEqual(VEL_LAYERS.map((L) => L.id), ['soft', 'med', 'hard']);
  // No velocities set: one layer of all the sounds.
  assert.deepEqual(rowLayers([{ id: 'a', vel: '' }, { id: 'b', vel: '' }]), [{ lo: 0, hi: Infinity, ids: ['a', 'b'] }]);
  const L = rowLayers([{ id: 'a', vel: '' }, { id: 's1', vel: 'soft' }, { id: 'h1', vel: 'hard' }, { id: 'h2', vel: 'hard' }]);
  assert.deepEqual(L.map((l) => l.ids), [['s1'], ['a'], ['h1', 'h2']]);
  assert.equal(layerFor(L, 0.2), 0);
  assert.equal(layerFor(L, 0.65), 1); // an ordinary hit
  assert.equal(layerFor(L, 1), 2); // an accent
  assert.equal(layerFor(L, 1.3), 2);
  // A layer with nothing in it: the nearest that has.
  const M = rowLayers([{ id: 's1', vel: 'soft' }, { id: 'h1', vel: 'hard' }]);
  assert.deepEqual(M.map((l) => l.ids), [['s1'], [], ['h1']]);
  assert.equal(layerFor(M, 0.5), 0);
  assert.equal(layerFor(M, 0.75), 2);
  assert.equal(layerFor([], 0.5), -1);
});

import { groupKits } from '../src/percussion.js';
test('kits from a folder of drum machines: a kit per machine, folder names helping', () => {
  const k = groupKits([
    'TR-808/BD/01.wav', 'TR-808/BD/02.wav', 'TR-808/SD/Snare A.wav', 'TR-808/Kick 3.wav',
    'TR-909/Samples/Kicks/x1.aif', 'TR-909/Samples/HH Open.aif',
    'loose.wav',
  ], 'drum machines');
  assert.deepEqual(k.map((g) => [g.name, g.files.length]), [['drum machines', 1], ['TR-808', 4], ['TR-909', 2]]);
  const as = Object.fromEntries(k.flatMap((g) => g.files.map((f) => [f.path, f.as])));
  assert.equal(as['TR-808/BD/01.wav'], 'BD 01.wav'); // (the folder says kick)
  assert.equal(as['TR-808/SD/Snare A.wav'], 'Snare A.wav'); // (its own name says)
  assert.equal(as['TR-909/Samples/Kicks/x1.aif'], 'Kicks x1.aif');
  // Picked one level too high: the one folder's folders are the kits.
  const up = groupKits(['drum machines/808/BD.wav', 'drum machines/909/SD.wav'], 'Shared');
  assert.deepEqual(up.map((g) => g.name), ['808', '909']);
  // A single machine's folder: one kit named after it.
  assert.deepEqual(groupKits(['BD.wav', 'SD.wav'], 'LinnDrum').map((g) => g.name), ['LinnDrum']);
  assert.deepEqual(groupKits([], 'x'), []);
  assert.deepEqual(groupKits(['A/BD 10.wav', 'A/BD 2.wav', 'A/BD 1.wav']).map((g) => g.files.map((f) => f.as)), [['BD 1.wav', 'BD 2.wav', 'BD 10.wav']]); // (in name order: the first goes on the row)
});

import { preferWav } from '../src/percussion.js';
test('a sound in both WAV and AIFF: just the WAV', () => {
  assert.deepEqual(preferWav(['A/Kick.aif', 'A/Kick.wav', 'A/Snare.aiff', 'B/Kick.AIFF', 'A/HH.WAV', 'A/hh.aifc', 'A/Clap.aif']),
    ['A/Kick.wav', 'A/Snare.aiff', 'B/Kick.AIFF', 'A/HH.WAV', 'A/Clap.aif']);
  assert.deepEqual(groupKits(['808/BD.aif', '808/BD.wav']).map((g) => g.files.map((f) => f.path)), [['808/BD.wav']]);
});

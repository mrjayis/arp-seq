import test from 'node:test';
import assert from 'node:assert/strict';
import { throwDice, DICE_AMOUNTS } from '../src/dice.js';
import { synthFromOld, SYNTHS, SYN_ROWS, synKey } from '../src/synthmods.js';
import { defaultSteps, defaultProgression, CHORDS, RATES } from '../src/core.js';
import { KITS, parsePattern } from '../src/percussion.js';

const seeded = (seed = 7) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const setup = () => ({
  ...Object.assign({}, ...SYNTHS.map((m) => synthFromOld({}, m))), steps: defaultSteps(), length: 4, mode: 'up', rate: '1/16', octaves: 1, gate: 50,
  osc2Mode: 'line', chordRate: '1/8', chordSteps: 8, chordHits: 3, chordRotate: 0, chordGate: 80, progOn: true, progression: defaultProgression(), progLength: 4,
  drumFeel: 'straight', drumPreset: 'Funk', drumRows: parsePattern(KITS.linn.presets.Funk, KITS.linn.voices), drumConds: {}, breakOn: false,
  monoSeq: [36, 48, 39, 43].map((n) => ({ n, t: false })), monoCutoff: 600, delaySendSyn1: 30, reverbSendSyn1: 25, reverbSendDrums: 15,
  delayFeedback: 35, delayTone: 4500, reverbSize: 2200, bpm: 120, volume: 50, arpOn: true, drumOn: true, mixPan: { s1: 10 },
});

test('dice: changes the music, never what\'s on, the engines, levels, tempo, routing or volume', () => {
  const s = setup();
  const was = JSON.stringify(s);
  for (const amount of Object.keys(DICE_AMOUNTS)) {
    for (let seed = 1; seed < 60; seed++) {
      const out = throwDice(s, { amount, rng: seeded(seed), kit: KITS.linn });
      assert.ok(Object.keys(out).length > 20);
      for (const k of Object.keys(out)) {
        assert.ok(k in s || ['chordSteps', 'osc2BassStyle', 'osc2BassRate', 'reverbCharacter', 'delayTime'].includes(k) || /^(prog|drum|plo)/.test(k), k);
        assert.ok(!/Engine$|Level$|PolyOct$|^bpm$|^volume$|On$|Synths?$/.test(k), k);
      }
      for (const m of SYNTHS) for (const row of SYN_ROWS) for (const c of row.controls) {
        const v = out[synKey(m, c.k)];
        if (v === undefined) continue;
        if (c.kind === 'select') assert.ok(c.options.some(([o]) => String(o) === String(v)), `${c.k} ${v}`);
        else if (c.min !== undefined) assert.ok(v >= c.min && v <= c.max, `${c.k} ${v}`);
      }
      if (out.steps) assert.ok(out.steps.length === 6 && out.steps.every((x) => [0, 12, -12, 7, 5, -5].includes(x.offset)));
      if (out.rate) assert.ok(RATES[out.rate]);
      if (out.chordHits) assert.ok(out.chordHits >= 1 && out.chordHits <= (out.chordSteps ?? s.chordSteps));
      if (out.progression) assert.ok(out.progression.slice(0, out.progLength ?? 4).every((c) => CHORDS[c.type]));
      if (out.monoSeq) assert.ok(out.monoSeq.every((x) => x.n === null || [36, 48, 39, 43].includes(x.n)));
      if (amount === 'little') assert.ok(!out.progression && !out.rate);
    }
  }
  assert.equal(JSON.stringify(s), was);
});

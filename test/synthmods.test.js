import test from 'node:test';
import assert from 'node:assert/strict';
import { migrateSynths, synthFromOld, synthKeys, SYN_ROWS, SYN_PARAM_KEYS, ENGINES, ENGINE_GROUP, formatSyn, prodigyOf, targetFromOld } from '../src/synthmods.js';

test('every engine has a control group, and every control a unique setting', () => {
  for (const e of Object.keys(ENGINES)) assert.ok(SYN_ROWS.some((r) => r.group === ENGINE_GROUP[e]), e);
  assert.equal(new Set(SYN_PARAM_KEYS).size, SYN_PARAM_KEYS.length);
  assert.ok(synthKeys(3).every((k) => k.startsWith('s3')));
});

test('older voices become Synth 1–4: arp voice 1, arp voice 2, the chord synth, and an OB', () => {
  const old = {
    osc1Sound: 'west', wave: 'square', cutoff: 900, osc2Sound: 'prodigy', prodCutoff: 300, osc2Cutoff: 1500, osc2SyncCutoff: false,
    chordSound: 'ep', fmBright: 70, chordChorusMix: 40, delaySendArp: 30, delaySendChords: 12, reverbPreChords: true,
    mmTarget: 'chord', imgNotesTo: 'osc2', imgMod1Dest: 'chordCutoff', scoreVoices: { a: ['arp', 'mono', 'chord'] },
    sungLines: [{ name: 'Bass 1', voice: 'osc2' }],
  };
  assert.equal(migrateSynths(old), true);
  assert.equal(old.s1Engine, 'west');
  assert.equal(old.s1Wave, 'square');
  assert.equal(old.s1Cutoff, 900);
  assert.equal(old.s2Engine, 'prodigy');
  assert.equal(old.s2ProdCutoff, 300);
  assert.equal(old.s2Cutoff, 1500);
  assert.equal(old.s3Engine, 'ep');
  assert.equal(old.s3FmBright, 70);
  assert.equal(old.s3ChorusMix, 40);
  assert.equal(old.s1ChorusMix, 0);
  assert.equal(old.s4Engine, 'ob');
  assert.equal(old.s5Engine, 'ms20');
  assert.equal(old.delaySendSyn5, 0);
  assert.equal(old.delaySendSyn1, 30);
  assert.equal(old.delaySendSyn2, 30);
  assert.equal(old.delaySendSyn3, 12);
  assert.equal(old.delaySendSyn4, 0);
  assert.equal(old.reverbPreSyn3, true);
  assert.equal(old.mmTarget, 's3');
  assert.equal(old.imgNotesTo, 's2');
  assert.equal(old.imgMod1Dest, 'syn3');
  assert.deepEqual(old.scoreVoices.a, ['s1', 'mono', 's3']);
  assert.equal(old.sungLines[0].voice, 's2');
  assert.deepEqual([old.arpSynth, old.line2Synth, old.chordSynth], [1, 2, 3]);
  // Already migrated: left alone.
  assert.equal(migrateSynths(old), false);
});

test('a synced oscillator 2 takes oscillator 1\'s cutoff', () => {
  assert.equal(synthFromOld({ cutoff: 700, osc2Cutoff: 3000, osc2SyncCutoff: true }, 2).s2Cutoff, 700);
});

test('sections A–D of the old voices become the synths\' sections', () => {
  const o = { sectionStore: { osc1: { B: { wave: 'sine' } } }, sectionSlot: { osc1: 'B' } };
  migrateSynths(o);
  assert.equal(o.sectionStore.syn1.B.s1Wave, 'sine');
  assert.equal(o.sectionSlot.syn1, 'B');
});

test('targets, formats and the Prodigy settings', () => {
  assert.equal(targetFromOld('arp'), 's1');
  assert.equal(targetFromOld('mono'), 'mono');
  assert.equal(formatSyn('hz', 2400), '2.4 kHz');
  assert.equal(formatSyn('ct', 7), '+7 ct');
  const o = {};
  migrateSynths(o);
  o.s2ProdWave1 = '2';
  assert.equal(prodigyOf(o, 2).prodWave1, 2);
});

test('every synth setting has a value, even from sparse older settings', () => {
  const o = { osc2Sound: 'west' };
  migrateSynths(o);
  for (const m of [1, 2, 3, 4, 5]) for (const k of synthKeys(m)) assert.notEqual(o[k], undefined, k);
  assert.ok(Number.isFinite(o.s2Attack) && Number.isFinite(o.s2Release));
});

test('MIDI Learn mappings follow the controls to the synths', async () => {
  const { remapMidiMap } = await import('../src/synthmods.js');
  assert.deepEqual(remapMidiMap({ '0:74': '#cutoff', '0:71': '#prod-emphasis', '0:1': '#gate', '0:2': '@Level' }),
    { '0:74': '#syn1-cutoff', '0:71': '#syn2-prodemphasis', '0:1': '#gate', '0:2': '@Level' });
});

test('the chords\' one synth becomes a list of synths', async () => {
  const { chordSynthsFrom } = await import('../src/synthmods.js');
  const o = { chordSynth: 4 };
  assert.equal(chordSynthsFrom(o), true);
  assert.deepEqual(o.chordSynths, [4]);
  assert.equal(chordSynthsFrom(o), false);
  const off = { chordSynth: 0 };
  chordSynthsFrom(off);
  assert.deepEqual(off.chordSynths, []);
  const fresh = {};
  migrateSynths(fresh);
  assert.deepEqual(fresh.chordSynths, [3]);
});

test('the arp\'s one synth becomes a list of synths too', async () => {
  const { arpSynthsFrom } = await import('../src/synthmods.js');
  const o = { arpSynth: 5 };
  assert.equal(arpSynthsFrom(o), true);
  assert.deepEqual(o.arpSynths, [5]);
  const fresh = {};
  migrateSynths(fresh);
  assert.deepEqual(fresh.arpSynths, [1]);
});

test('OB Brass\'s Attack starts from its Swell, as it sounded', async () => {
  const { obAttacksFrom, obAttackFrom } = await import('../src/synthmods.js');
  const o = { s4ObSwell: 200, s1ObSwell: 40, s1ObAttack: 9 };
  assert.equal(obAttacksFrom(o), true);
  assert.equal(o.s4ObAttack, 90);
  assert.equal(o.s1ObAttack, 9); // its own already
  assert.equal(obAttackFrom(5), 4);
  const fresh = {};
  migrateSynths(fresh);
  assert.equal(fresh.s4ObAttack, obAttackFrom(fresh.s4ObSwell));
});

test('live velocity: 0% even, 100% the key\'s own, between scaled toward 100', async () => {
  const { liveVelocity } = await import('../src/synthmods.js');
  assert.equal(liveVelocity(30, 0), 100);
  assert.equal(liveVelocity(127, 0), 100);
  assert.equal(liveVelocity(30, 1), 30);
  assert.equal(liveVelocity(30, 0.3), 79);
  assert.equal(liveVelocity(127, 0.3), 108);
});

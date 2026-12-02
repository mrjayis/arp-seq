import test from 'node:test';
import assert from 'node:assert/strict';
import { modePcs, harmonyNotes, nearestIn, mouseVoices, patternStep } from '../src/mousepad.js';

test('the harmonies', () => {
  assert.deepEqual(modePcs('key', { tonic: 0 }), [0, 2, 4, 5, 7, 9, 11]);
  assert.deepEqual(modePcs('key', { tonic: 9, minor: true }), [9, 11, 0, 2, 4, 5, 7]);
  assert.deepEqual(modePcs('chord', { chord: [2, 5, 9, 0] }), [2, 5, 9, 0]);
  assert.deepEqual(modePcs('chord', { chord: null, tonic: 7 }), [7, 9, 11, 0, 2, 4, 6]); // no chord: the key
  assert.deepEqual(modePcs('eastern', { tonic: 0 }), [0, 1, 4, 5, 7, 8, 11]);
  assert.deepEqual(harmonyNotes([0, 4, 7], 48, 1), [48, 52, 55, 60]);
  assert.equal(nearestIn([0, 4, 7], 50), 48); // D: C and E both 2 away, the lower wins
  assert.equal(nearestIn([0, 4, 7], 51), 52); // E♭ → E
});

test('the pad: x moves the lower pair, y the upper, each with its second voice above in the harmony', () => {
  const pcs = modePcs('key', { tonic: 0 });
  const lower = harmonyNotes(pcs, 36, 2); // C2 … C4
  const upper = harmonyNotes(pcs, 60, 2); // C4 … C6
  const a = mouseVoices(0, 0, { lower, upper, pcs, spread: 4 });
  assert.deepEqual(a.voices, [36, 40, 60, 64]); // C E, C E (a third above, in C major)
  const b = mouseVoices(1, 1, { lower, upper, pcs, spread: 7 });
  assert.deepEqual(b.voices, [60, 67, 84, 91]); // the tops, fifths above
  // D: a "third" above in C major is F (a minor third), still in the key
  const d = mouseVoices(1 / 14, 0, { lower, upper, pcs, spread: 4 });
  assert.equal(d.voices[0], 38);
  assert.equal(d.voices[1], 41);
  // every voice in the harmony, anywhere on the pad
  for (let k = 0; k < 50; k++) {
    const v = mouseVoices(Math.random(), Math.random(), { lower, upper, pcs, spread: [4, 5, 7, 9, 12][k % 5] }).voices;
    assert.ok(v.every((n) => pcs.includes(n % 12)), v.join(' '));
    assert.ok(v[1] > v[0] && v[3] > v[2]);
  }
  // contrary: x up, the upper pair down
  const lo = mouseVoices(0, 0.5, { lower, upper, pcs, motion: 'contrary' });
  const hi = mouseVoices(1, 0.5, { lower, upper, pcs, motion: 'contrary' });
  assert.ok(hi.voices[0] > lo.voices[0] && hi.voices[2] < lo.voices[2]);
});

test('patterns', () => {
  assert.deepEqual(patternStep('pulse', 3), [0, 1, 2, 3]);
  assert.deepEqual([0, 1, 2, 3, 4].map((k) => patternStep('up', k)[0]), [0, 1, 2, 3, 0]);
  assert.deepEqual([0, 1, 2, 3].map((k) => patternStep('down', k)[0]), [3, 2, 1, 0]);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map((k) => patternStep('updown', k)[0]), [0, 1, 2, 3, 2, 1, 0]);
});

test('a still point moves each voice to the nearest note when the harmony changes', () => {
  const C = modePcs('chord', { chord: [0, 4, 7] });
  const Cmaj7 = modePcs('chord', { chord: [0, 4, 7, 11] });
  const Am = modePcs('chord', { chord: [9, 0, 4] });
  for (let k = 0; k <= 20; k++) {
    const x = k / 20;
    const voices = (pcs) => mouseVoices(x, x, {
      lower: harmonyNotes(pcs, 48, 2), upper: harmonyNotes(pcs, 72, 2), pcs, lowRange: [48, 72], highRange: [72, 96],
    }).voices;
    for (const next of [Cmaj7, Am]) {
      const a = voices(C);
      const b = voices(next);
      for (const i of [0, 2]) assert.ok(Math.abs(a[i] - b[i]) <= 4, `x ${x}: voice ${i} ${a[i]} → ${b[i]}`);
    }
  }
});

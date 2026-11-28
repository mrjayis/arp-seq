import test from 'node:test';
import assert from 'node:assert/strict';
import { yin, pitchTrack, notesFromTrack, quantizeLine, snapToScale, keyScale, encodeMidi, downsample } from '../src/sing.js';
import { parseMidi } from '../src/score.js';

const SR = 48000;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
/** A sung-ish voice: harmonics, a little vibrato and breath, each note [midi, start s, dur s]; plus clicks. */
function voice(notes, total, { clicks = [], noise = 0.01, seed = 3 } = {}) {
  const x = new Float32Array(Math.round(total * SR));
  let r = seed;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (const [m, start, dur] of notes) {
    let ph = 0;
    for (let i = Math.round(start * SR); i < Math.round((start + dur) * SR) && i < x.length; i++) {
      const t = i / SR - start;
      const f = hz(m) * (1 + 0.004 * Math.sin(2 * Math.PI * 5.5 * t)); // vibrato
      ph += (2 * Math.PI * f) / SR;
      const env = Math.min(1, t / 0.03, (dur - t) / 0.03);
      x[i] += env * 0.3 * (Math.sin(ph) + 0.5 * Math.sin(2 * ph) + 0.25 * Math.sin(3 * ph));
    }
  }
  for (const c of clicks) for (let i = 0; i < SR * 0.012; i++) { const k = Math.round(c * SR) + i; if (k < x.length) x[k] += 0.8 * Math.sin((2 * Math.PI * 1500 * i) / SR) * Math.exp(-i / 120); }
  for (let i = 0; i < x.length; i++) x[i] += noise * rnd();
  return x;
}

test('YIN finds the pitch of a voice-like tone, low and high', () => {
  for (const m of [40, 45, 57, 64, 76]) { // E2 … E5
    const x = voice([[m, 0, 0.3]], 0.3, { noise: 0 });
    const { samples, rate } = downsample(x, SR);
    const { hz: f, clarity } = yin(samples, 1600, rate);
    assert.ok(Math.abs(69 + 12 * Math.log2(f / 440) - m) < 0.15, `${m}: ${f}`);
    assert.ok(clarity > 0.8);
  }
});

test('a sung bass line, with the click bleeding in, comes out as its notes on the beat', () => {
  // 120 BPM: a beat is 0.5 s. A2 C3 E3 G2 on the beats, sung a little late and a little flat.
  const spb = 0.5;
  const line = [[45, 0.02, 0.45], [48, 0.53, 0.42], [52.3, 1.01, 0.46], [43, 1.52, 0.4]];
  const x = voice(line, 2, { clicks: [0, 0.5, 1, 1.5] });
  const skip = [0, 0.5, 1, 1.5].map((c) => [c - 0.005, c + 0.06]);
  const notes = notesFromTrack(pitchTrack(x, SR, { skip }));
  assert.equal(notes.length, 4, JSON.stringify(notes.map((n) => n.midi.toFixed(1))));
  const q = quantizeLine(notes, { secPerBeat: spb, grid: 0.25, bars: 1 });
  assert.deepEqual(q.map((n) => [n.beat, n.note]), [[0, 45], [1, 48], [2, 52], [3, 43]]);
  assert.ok(q.every((n) => n.len >= 0.75 && n.len <= 1));
  // without skipping the click, its bursts don't become notes either (too short, unpitched)
  const loose = notesFromTrack(pitchTrack(x, SR));
  assert.ok(loose.length <= 5);
});

test('a held note through a breath stays one note; a leap starts a new one', () => {
  const x = voice([[57, 0, 0.5], [57, 0.55, 0.45], [64, 1.0, 0.5]], 1.6);
  const notes = notesFromTrack(pitchTrack(x, SR));
  assert.equal(notes.length, 2);
  assert.ok(Math.abs(notes[0].midi - 57) < 0.3 && Math.abs(notes[1].midi - 64) < 0.3);
});

test('snapping to the key, octaves, and the grid', () => {
  const C = keyScale(0, false);
  assert.equal(snapToScale(60.8, C), 60); // a flat C♯ → C
  assert.equal(snapToScale(61.6, C), 62);
  assert.equal(snapToScale(63, keyScale(9, true)), 62); // E♭ in A minor → D (or E): nearest below wins the tie
  const q = quantizeLine([{ start: 0.11, end: 0.6, midi: 50, level: 1 }], { secPerBeat: 0.5, grid: 0.5, bars: 1, octave: -1 });
  assert.deepEqual(q, [{ beat: 0, len: 1, note: 38, vel: 120 }]);
  // two notes in one grid step: the longer stays
  const two = quantizeLine([{ start: 0, end: 0.05, midi: 60 }, { start: 0.02, end: 0.5, midi: 62 }], { secPerBeat: 0.5, grid: 0.25, bars: 1 });
  assert.equal(two.length, 1);
  assert.equal(two[0].note, 62);
});

test('lines to a MIDI file and back', () => {
  const lines = [
    { name: 'Bass', notes: [{ beat: 0, len: 1, note: 45, vel: 100 }, { beat: 1, len: 0.5, note: 48, vel: 90 }] },
    { name: 'Top', notes: [{ beat: 2, len: 2, note: 76, vel: 110 }] },
  ];
  const parsed = parseMidi(encodeMidi(lines, 96));
  assert.equal(parsed.parts.length, 2);
  assert.equal(parsed.parts[0].name, 'Bass');
  assert.deepEqual(parsed.parts[0].notes.map((n) => [n.t / parsed.ppq, n.d / parsed.ppq, n.n, n.v]), [[0, 1, 45, 100], [1, 0.5, 48, 90]]);
  assert.deepEqual(parsed.parts[1].notes.map((n) => [n.t / parsed.ppq, n.n]), [[2, 76]]);
  assert.equal(Math.round(60000000 / parsed.tempo), 96);
});

test('a note sung a 16th after the click isn\'t pulled back onto it', () => {
  const spb = 0.5;
  // on the beat, then a 16th (0.125 s) after the next beat's click
  const x = voice([[45, 0.01, 0.4], [48, 0.5 + 0.125, 0.3]], 1, { clicks: [0, 0.5] });
  const skip = [0, 0.5].map((c) => [c - 0.01, c + 0.07]);
  const q = quantizeLine(notesFromTrack(pitchTrack(x, SR, { skip })), { secPerBeat: spb, grid: 0.25, bars: 1 });
  assert.deepEqual(q.map((n) => [n.beat, n.note]), [[0, 45], [1.25, 48]]);
});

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

import { viterbiPitch, pyinCandidates } from '../src/sing.js';

test('pYIN\'s path: a one-frame octave slip is outvoted, a click is bridged, silence is unvoiced', () => {
  const steady = (n, hz, p = 0.9) => Array.from({ length: n }, () => [{ hz, p }]);
  // 40 frames of 220 Hz; frame 20 thinks it's 110 Hz (an octave error)
  const frames = steady(40, 220);
  frames[20] = [{ hz: 110, p: 0.8 }, { hz: 220, p: 0.1 }];
  const path = viterbiPitch(frames);
  assert.ok(Math.abs(path[20] - 220) < 3, `kept 220: ${path[20]}`);
  // frames 10–16 a click (no evidence): carried through at the same pitch
  const clicked = steady(30, 330);
  for (let k = 10; k <= 16; k++) clicked[k] = null;
  assert.ok(viterbiPitch(clicked).every((h) => Math.abs(h - 330) < 5));
  // quiet frames (no candidates): unvoiced; then a note
  const gap = [...Array.from({ length: 10 }, () => []), ...steady(10, 440)];
  const g = viterbiPitch(gap);
  assert.ok(g.slice(0, 8).every((h) => h === 0) && g.slice(12).every((h) => Math.abs(h - 440) < 5));
});

test('pYIN candidates: the fundamental carries most of the weight', () => {
  const rate = 16000;
  const x = new Float32Array(4000);
  for (let i = 0; i < x.length; i++) x[i] = Math.sin((2 * Math.PI * 150 * i) / rate) + 0.8 * Math.sin((2 * Math.PI * 300 * i) / rate);
  const c = pyinCandidates(x, 500, rate, { win: 400 }).sort((a, b) => b.p - a.p);
  assert.ok(Math.abs(c[0].hz - 150) < 1.5, `top: ${c[0].hz}`);
  assert.ok(c.reduce((s, k) => s + k.p, 0) > 0.9); // voiced: nearly all the threshold mass
});

import { onsets, clapLatency } from '../src/sing.js';

/** Claps (short noise bursts) at these times, a little uneven, over some room noise. */
function claps(times, total, { noise = 0.005, seed = 5 } = {}) {
  const x = new Float32Array(Math.round(total * SR));
  let r = seed;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (const t of times) for (let i = 0; i < SR * 0.04; i++) { const k = Math.round(t * SR) + i; if (k < x.length) x[k] += 0.6 * rnd() * Math.exp(-i / 300); }
  for (let i = 0; i < x.length; i++) x[i] += noise * rnd();
  return x;
}

test('clap onsets are found where they are', () => {
  const at = [0.2, 0.7, 1.21, 1.69];
  const o = onsets(claps(at, 2), SR);
  assert.equal(o.length, 4);
  o.forEach((x, i) => assert.ok(Math.abs(x.t - at[i]) < 0.008, `${x.t} vs ${at[i]}`));
});

test('clap calibration: how late the claps land, steady or not', () => {
  // 8 beats at 120 BPM (0.5 s), heard 190 ms late (Bluetooth), clapped within ±15 ms
  const jitter = [0.01, -0.012, 0.005, 0.015, -0.008, 0, -0.015, 0.007];
  const lat = clapLatency(claps(jitter.map((j, k) => k * 0.5 + 0.19 + j), 4.2), SR, { secPerBeat: 0.5, beats: 8 });
  assert.ok(Math.abs(lat.offset - 0.19) < 0.012, `offset ${lat.offset}`);
  assert.ok(lat.spread < 0.015);
  assert.equal(lat.claps, 8);
  // even later than half a beat (a slow Bluetooth set at a fast tempo: 340 ms at 0.4 s a beat)
  const slow = clapLatency(claps(Array.from({ length: 8 }, (_, k) => k * 0.4 + 0.34), 3.6), SR, { secPerBeat: 0.4, beats: 8 });
  assert.ok(Math.abs(slow.offset - 0.34) < 0.01, `slow ${slow.offset}`);
  // a little early (wired, eager clapper)
  const eager = clapLatency(claps(Array.from({ length: 8 }, (_, k) => k * 0.5 + 0.5 - 0.02), 4.2), SR, { secPerBeat: 0.5, beats: 8 });
  assert.ok(Math.abs(eager.offset + 0.02) < 0.01, `eager ${eager.offset}`);
  // too few claps
  assert.equal(clapLatency(claps([0.3, 0.8], 2), SR, { secPerBeat: 0.5, beats: 8 }), null);
  // all over the place: a wide spread
  const messy = clapLatency(claps([0.1, 0.75, 1.02, 1.9, 2.15, 2.8, 3.05, 3.6], 4.2), SR, { secPerBeat: 0.5, beats: 8 });
  assert.ok(messy.spread > 0.05);
});

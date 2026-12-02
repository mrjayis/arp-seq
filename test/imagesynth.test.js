import test from 'node:test';
import assert from 'node:assert/strict';
import { rowNotes, imageToMatrix } from '../src/imagesynth.js';

/** A w × h image, black, with these pixels set: [x, y (from the top), [r, g, b]]. */
function image(w, h, pixels) {
  const px = new Uint8ClampedArray(w * h * 4);
  for (let i = 3; i < px.length; i += 4) px[i] = 255;
  for (const [x, y, [r, g, b]] of pixels) { const i = (y * w + x) * 4; px[i] = r; px[i + 1] = g; px[i + 2] = b; }
  return px;
}

test('left to right is time, bottom to top is pitch, brightness is loudness', () => {
  // 4 × 4, a row a pitch: white at the bottom-left, half grey at the top-right
  const px = image(4, 4, [[0, 3, [255, 255, 255]], [3, 0, [128, 128, 128]]]);
  const m = imageToMatrix(px, 4, 4, 4, 4, { gamma: 1 });
  assert.equal(m.L[0 * 4 + 0], 1); // column 0, bottom row: full, both sides
  assert.equal(m.R[0 * 4 + 0], 1);
  assert.ok(Math.abs(m.L[3 * 4 + 3] - 128 / 255) < 1e-6); // column 3, top row: half
  assert.equal(m.L[1 * 4 + 1], 0); // black: silent
  // contrast: gamma 2 makes the half-grey quieter
  assert.ok(imageToMatrix(px, 4, 4, 4, 4, { gamma: 2 }).L[15] < 0.3);
  // invert: dark plays
  assert.ok(imageToMatrix(px, 4, 4, 4, 4, { gamma: 1, invert: true }).L[5] > 0.99);
});

test('colour is stereo: red left, green right, yellow and white in the middle', () => {
  const px = image(3, 1, [[0, 0, [255, 0, 0]], [1, 0, [0, 255, 0]], [2, 0, [255, 255, 0]]]);
  const m = imageToMatrix(px, 3, 1, 1, 3, { gamma: 1 });
  assert.deepEqual([m.L[0], m.R[0]], [1, 0]);
  assert.deepEqual([m.L[1], m.R[1]], [0, 1]);
  assert.deepEqual([m.L[2], m.R[2]], [1, 1]);
});

test('a big picture is averaged into the grid', () => {
  // 8 × 8 with the left half white: 2 columns → the first full, the second silent
  const px = image(8, 8, Array.from({ length: 32 }, (_, k) => [k % 4, Math.floor(k / 4), [255, 255, 255]]));
  const m = imageToMatrix(px, 8, 8, 2, 2, { gamma: 1 });
  assert.deepEqual([...m.L], [1, 1, 0, 0]);
});

test('the rows\' pitches: scales from the low note, or free', () => {
  assert.deepEqual(rowNotes(5, { low: 48, scale: 'chromatic' }), [48, 49, 50, 51, 52]);
  assert.deepEqual(rowNotes(6, { low: 48, scale: 'key', tonic: 0 }), [48, 50, 52, 53, 55, 57]); // C major
  assert.deepEqual(rowNotes(4, { low: 57, scale: 'key', tonic: 9, minor: true }), [57, 59, 60, 62]); // A minor
  assert.deepEqual(rowNotes(6, { low: 48, scale: 'pentatonic', tonic: 0 }), [48, 50, 52, 55, 57, 60]);
  const free = rowNotes(5, { low: 36, scale: 'free', octaves: 4 });
  assert.deepEqual(free, [36, 48, 60, 72, 84]);
});

test('orange leans left; blue is in the middle', () => {
  const px = image(2, 1, [[0, 0, [255, 128, 0]], [1, 0, [0, 0, 255]]]);
  const m = imageToMatrix(px, 2, 1, 1, 2, { gamma: 1 });
  assert.equal(m.L[0], 1);
  assert.ok(Math.abs(m.R[0] - 128 / 255) < 1e-6);
  assert.deepEqual([m.L[1], m.R[1]], [1, 1]);
});

import { heat, rowBands, pitchY } from '../src/imagesynth.js';

test('the spectrogram view: rows placed by pitch, a heat-map colour for loudness', () => {
  assert.deepEqual(heat(0), [0, 0, 4]);
  assert.deepEqual(heat(1), [252, 255, 164]);
  assert.ok(heat(0.5)[0] > heat(0.25)[0]); // warmer as it gets louder
  // even steps: even bands, bottom row at the bottom
  const b = rowBands([48, 49, 50, 51]);
  assert.ok(Math.abs(b[0].bottom - 1) < 1e-9 && Math.abs(b[3].top) < 1e-9);
  assert.ok(b.every((x) => Math.abs(x.bottom - x.top - 0.25) < 1e-9));
  // a scale's uneven steps (C major: E–F is a semitone) give narrower bands there
  const major = rowBands([48, 50, 52, 53, 55]);
  assert.ok(major[2].bottom - major[2].top < major[1].bottom - major[1].top);
  // pitch to height: the middle of the range in the middle
  assert.ok(Math.abs(pitchY([48, 49, 50, 51, 52], 50) - 0.5) < 1e-9);
});

import { imageNotes, imageLanes } from '../src/imagesynth.js';

/** A matrix (rows × cols) from a list of [col, row, level] (both sides). */
function matrix(rows, cols, cells, colourOf = () => [1, 1]) {
  const L = new Float32Array(rows * cols);
  const R = new Float32Array(rows * cols);
  for (const [c, r, v] of cells) { const [l, g] = colourOf(c, r); L[c * rows + r] = v * l; R[c * rows + r] = v * g; }
  return { L, R, rows, cols };
}

test('the picture as notes: runs of bright cells, held for the run', () => {
  // row 1 lit in columns 0–2, row 3 in columns 2–5 (fainter), row 0 a dim speck
  const cells = [[0, 1, 1], [1, 1, 1], [2, 1, 0.9], [2, 3, 0.6], [3, 3, 0.6], [4, 3, 0.6], [5, 3, 0.7], [4, 0, 0.1]];
  const m = matrix(4, 8, cells);
  const { poly, mono } = imageNotes(m, { threshold: 0.25 });
  assert.deepEqual(poly.map((n) => [n.col, n.len, n.row]), [[0, 3, 1], [2, 4, 3]]);
  assert.ok(Math.abs(poly[1].vel - 0.7) < 1e-6);
  // one at a time: the brightest (row 1, then row 3 once row 1 has gone)
  assert.deepEqual(mono.map((n) => [n.col, n.len, n.row]), [[0, 3, 1], [3, 3, 3]]);
  // the highest instead: row 3 takes over as soon as it starts
  assert.deepEqual(imageNotes(m, { pick: 'highest' }).mono.map((n) => [n.col, n.len, n.row]), [[0, 2, 1], [2, 4, 3]]);
  // the lowest: row 1 keeps it while it lasts
  assert.deepEqual(imageNotes(m, { pick: 'lowest' }).mono.map((n) => [n.col, n.row]), [[0, 1], [3, 3]]);
});

test('the picture as curves: brightness, height and colour', () => {
  const m = matrix(5, 3, [[0, 0, 1], [1, 4, 1], [1, 3, 1]], (c) => (c === 0 ? [1, 0] : [0, 1]));
  const { brightness, height, colour } = imageLanes(m);
  assert.deepEqual([...brightness], [0.5, 1, 0]); // column 1 has two lit rows
  assert.equal(height[0], 0); // at the bottom
  assert.ok(Math.abs(height[1] - 0.875) < 1e-6); // between rows 3 and 4 of 0–4
  assert.equal(height[2], 0.5); // dark: the middle
  assert.equal(colour[0], 0); // red
  assert.equal(colour[1], 1); // green
  assert.equal(colour[2], 0.5);
});

test('notes: a threshold relative to the brightest part, and one-cell blips left out', () => {
  // a dim picture: nothing over 0.3 at all
  const dim = matrix(2, 6, [[0, 0, 0.2], [1, 0, 0.2], [2, 0, 0.2], [4, 1, 0.12]]);
  assert.equal(imageNotes(dim, { threshold: 0.3 }).poly.length, 0);
  const rel = imageNotes(dim, { threshold: 0.5, relative: true }); // half of 0.2
  assert.deepEqual(rel.poly.map((n) => [n.col, n.len, n.row]), [[0, 3, 0], [4, 1, 1]]);
  // and the single-column blip dropped
  assert.deepEqual(imageNotes(dim, { threshold: 0.5, relative: true, minLen: 2 }).poly.map((n) => n.row), [0]);
  assert.deepEqual(imageNotes(matrix(1, 2, []), { relative: true }), { poly: [], mono: [] });
});

test('rows on the chord: each row the chord note nearest its place in pitch', () => {
  // 13 rows over one octave from C3: a semitone each, snapped to C major.
  assert.deepEqual(rowNotes(13, { low: 48, octaves: 1, scale: 'chord', chord: [0, 4, 7] }), [48, 48, 48, 52, 52, 52, 55, 55, 55, 55, 60, 60, 60]);
  assert.deepEqual(rowNotes(5, { low: 48, octaves: 1, scale: 'chord', chord: [2, 5, 9, 0] }), [48, 50, 53, 57, 60]); // Dm7 from C
  assert.deepEqual(rowNotes(3, { low: 48, scale: 'chord', chord: null, tonic: 0 }), [48, 50, 52]); // none: the key
});

test('rows on the chord move to the nearest note when the chord changes (a step or two, never more)', async () => {
  const { snapTo } = await import('../src/imagesynth.js');
  const chords = [[0, 4, 7], [9, 0, 4], [5, 9, 0, 2], [7, 11, 2, 5, 9], [2, 5, 9, 0]]; // C, Am, Fadd9-ish, G9, Dm7
  for (let a = 0; a < chords.length; a++) {
    for (let b = 0; b < chords.length; b++) {
      const x = rowNotes(48, { low: 36, octaves: 5, scale: 'chord', chord: chords[a] });
      const y = rowNotes(48, { low: 36, octaves: 5, scale: 'chord', chord: chords[b] });
      for (let i = 0; i < 48; i++) assert.ok(Math.abs(x[i] - y[i]) <= 5, `row ${i}: ${x[i]} → ${y[i]}`);
    }
  }
  // The same chord again: the same notes.
  assert.deepEqual(rowNotes(48, { low: 36, octaves: 5, scale: 'chord', chord: [0, 4, 7] }), rowNotes(48, { low: 36, octaves: 5, scale: 'chord', chord: [7, 0, 4] }));
  assert.equal(snapTo([0, 4, 7], 50), 48); // D: C and E equally near: the lower
  assert.equal(snapTo([0, 4, 7], 50.5), 52);
});

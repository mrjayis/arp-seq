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

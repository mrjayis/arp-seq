import test from 'node:test';
import assert from 'node:assert/strict';
import { fold, foldCurve, foldDrive, vactrolFall, ringGains, FOLD_CLEAN, FOLD_MAX, gateOpening, comboLevel } from '../src/synth.js';

const near = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;

test('wavefolder: clean to 0.6 V, then the 259\'s uneven folds, unbroken and the same both ways', () => {
  for (const v of [0, 0.15, 0.3, 0.6]) assert.ok(near(fold(v), v / 0.6), `fold(${v})`);
  assert.ok(fold(1.2) < 0.02 && fold(1.8) < -0.95); // folded back down past zero
  assert.ok(fold(2.994) > 1 && fold(4.08) < -0.8 && fold(5.46) > 1.1); // each fold its own height
  for (let v = -6; v < 6; v += 0.01) {
    assert.ok(Math.abs(fold(v + 0.01) - fold(v)) < 0.05, `a jump at ${v}`);
    assert.ok(near(fold(v), -fold(-v)));
    assert.ok(Math.abs(fold(v)) < 1.2);
  }
});

test('vactrol: harder hits ring longer, a gate still open longer; the filter falls first, then a slow tail', () => {
  const soft = vactrolFall(1, 0.3);
  const hard = vactrolFall(1, 1);
  assert.ok(hard.ring > soft.ring * 1.2);
  assert.ok(vactrolFall(1, 0.8, 1).ring > vactrolFall(1, 0.8, 0).ring);
  assert.ok(near(vactrolFall(1, 0.8).ring, 1));
  assert.ok(hard.fTau < hard.aTau && hard.aTau < hard.aTail && hard.fTau < hard.fTail);
  assert.deepEqual(ringGains(1), { base: 0, swing: 1 });
  assert.deepEqual(ringGains(0), { base: 1, swing: 0 });
});

test('Timbre 0 leaves a sine untouched; more Timbre folds it into more harmonics', () => {
  const curve = foldCurve(8193);
  const shape = (x) => curve[Math.round(((x + 1) / 2) * (curve.length - 1))];
  const crossings = (timbre) => {
    let n = 0, prev = 0;
    for (let i = 0; i < 2000; i++) {
      const y = shape(Math.sin((2 * Math.PI * i) / 2000) * foldDrive(timbre));
      if (i && Math.sign(y) !== Math.sign(prev) && y !== 0) n++;
      prev = y;
    }
    return n;
  };
  for (let i = 0; i < 100; i++) {
    const x = Math.sin((2 * Math.PI * i) / 100);
    assert.ok(Math.abs(shape(x * foldDrive(0)) - x) < 0.01);
  }
  assert.ok(near(foldDrive(1), 1));
  assert.ok(near(foldDrive(0), FOLD_CLEAN / FOLD_MAX));
  assert.ok(crossings(0) < crossings(0.5) && crossings(0.5) < crossings(1),
    `${crossings(0)} ${crossings(0.5)} ${crossings(1)}`);
});

test('Combo: the cutoff opening also sets loudness, never fully silent', () => {
  assert.ok(near(gateOpening(60), 0));
  assert.ok(near(gateOpening(12000), 1));
  assert.ok(near(gateOpening(5), 0));
  assert.ok(comboLevel(0) > 0 && comboLevel(0) < 0.1);
  assert.ok(near(comboLevel(1), 1));
  const levels = [100, 400, 1600, 6400].map((f) => comboLevel(gateOpening(f)));
  for (let i = 1; i < levels.length; i++) assert.ok(levels[i] > levels[i - 1]);
});

import { strikeDecay, STRIKE_MIN, STRIKE_MAX } from '../src/synth.js';

test('Combo: opening the gate further makes the strike ring longer', () => {
  assert.ok(near(strikeDecay(0), STRIKE_MIN));
  assert.ok(near(strikeDecay(1), STRIKE_MAX));
  assert.ok(near(strikeDecay(-1), STRIKE_MIN));
  const rings = [100, 400, 1600, 6400].map((f) => strikeDecay(gateOpening(f)));
  for (let i = 1; i < rings.length; i++) assert.ok(rings[i] > rings[i - 1]);
  // Default cutoff (2.4 kHz) rings for roughly two thirds of a second.
  const d = strikeDecay(gateOpening(2400));
  assert.ok(d > 0.5 && d < 0.9, `${d}`);
});

import { fmDeviation, amGains, MAX_FM_INDEX } from '../src/synth.js';

test('FM deviation scales with depth and modulator pitch; AM swings within 0..1', () => {
  assert.equal(fmDeviation(0, 220), 0);
  assert.equal(fmDeviation(1, 220), MAX_FM_INDEX * 220);
  assert.equal(fmDeviation(0.5, 440), fmDeviation(1, 220) * 1);
  assert.equal(fmDeviation(2, 100), MAX_FM_INDEX * 100);
  for (const d of [0, 0.3, 1]) {
    const { base, swing } = amGains(d);
    assert.ok(near(base - swing, 1 - d)); // trough
    assert.ok(near(base + swing, 1)); // peak never above unity
  }
  assert.deepEqual(amGains(0), { base: 1, swing: 0 });
});

import { blendGains } from '../src/synth.js';

test('blend is an equal-power crossfade between two waves', () => {
  assert.deepEqual(blendGains(0).map((g) => +g.toFixed(6)), [1, 0]);
  assert.deepEqual(blendGains(1).map((g) => +g.toFixed(6)), [0, 1]);
  const [a, b] = blendGains(0.5);
  assert.ok(near(a, b) && near(a * a + b * b, 1));
  for (const x of [0.1, 0.3, 0.8]) {
    const [p, q] = blendGains(x);
    assert.ok(near(p * p + q * q, 1));
  }
});

import { pulseOffsets, pulseCurve } from '../src/synth.js';

test('pulse width maps to a comparator threshold and PWM stays within 5–95%', () => {
  assert.ok(near(pulseOffsets(50).center, 0));
  assert.ok(near(pulseOffsets(25).center, -0.5));
  assert.ok(near(pulseOffsets(75).center, 0.5));
  assert.ok(near(pulseOffsets(1).center, pulseOffsets(5).center)); // clamped
  for (const w of [5, 20, 50, 80, 95]) {
    const { center, swing } = pulseOffsets(w, 100);
    const lo = (center - swing + 1) / 2;
    const hi = (center + swing + 1) / 2;
    assert.ok(lo >= 0.05 - 1e-9 && hi <= 0.95 + 1e-9, `${w}: ${lo}..${hi}`);
  }
  assert.ok(near(pulseOffsets(50, 100).swing, 0.9));
  assert.equal(pulseOffsets(50, 0).swing, 0);
  const c = pulseCurve(101);
  assert.ok(c[0] < -0.99 && c[100] > 0.99 && Math.abs(c[50]) < 1e-9);
});

import { softClipCurve } from '../src/synth.js';

test('the soft clipper: straight below its knee, never past its ceiling', () => {
  const n = 4097;
  const c = softClipCurve(n, { range: 4, knee: 0.92, ceiling: 0.99 });
  const at = (x) => c[Math.round(((x / 4 + 1) / 2) * (n - 1))];
  assert.ok(Math.abs(at(0.5) - 0.5) < 0.002);
  assert.ok(Math.abs(at(-0.9) + 0.9) < 0.002);
  assert.ok(at(1.2) > 0.95 && at(1.2) < 0.99);
  assert.ok(Math.max(...c.map(Math.abs)) <= 0.99 + 1e-6); // (float32)
  for (let i = 1; i < n; i++) assert.ok(c[i] >= c[i - 1]); // never folds back
});

test('envelopeShape: Env opens the filter above the Cutoff, Sustain settles between', async () => {
  const { envelopeShape } = await import('../src/synth.js');
  const closed = envelopeShape({ env: 0 }, 1, 800);
  assert.equal(closed.top, 800);
  assert.equal(closed.held, 800);
  const open = envelopeShape({ env: 0.5, fs: 0 }, 1, 800);
  assert.ok(Math.abs(open.top - 800 * 2 ** 3) < 1e-6); // half of 6 octaves, at full velocity
  assert.equal(open.held, 800); // Sustain 0: back to the Cutoff
  const half = envelopeShape({ env: 0.5, fs: 0.5 }, 1, 800);
  assert.ok(half.held > 800 && half.held < half.top);
  assert.ok(envelopeShape({ env: 0.5 }, 0, 800).top < open.top); // softer notes open less
  assert.ok(envelopeShape({ env: 1 }, 1, 8000).top <= 18000);
  const e = envelopeShape({ a: 0.5, d: 1, s: 0.3, r: 2, fr: 0.1 }, 1, 800);
  assert.deepEqual([e.a, e.d, e.s, e.r], [0.5, 1, 0.3, 2]);
  assert.ok(e.tail >= 2 * 1.6);
});

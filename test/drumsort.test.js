import test from 'node:test';
import assert from 'node:assert/strict';
import { drumFeatures, guessDrumRow, splitToms } from '../src/drumsort.js';

const SR = 44100;
let seed = 1;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 * 2 - 1; };
/** `len` s of f(t), shaped by an exponential decay of time constant `tau`. */
const make = (len, tau, f) => Float32Array.from({ length: Math.round(len * SR) }, (_, i) => f(i / SR, i) * Math.exp(-i / SR / tau));
const sine = (hz) => (t) => Math.sin(2 * Math.PI * hz * t);
let prev = 0;
const hiss = () => { const n = rnd(); const v = n - prev; prev = n; return v / 2; }; // (white noise, tilted up)

test('drum sounds are told apart by their features', () => {
  const kick = make(0.6, 0.12, (t) => Math.sin(2 * Math.PI * (50 * t + 60 * 0.03 * (1 - Math.exp(-t / 0.03)))));
  const tomLo = make(0.6, 0.15, sine(110));
  const tomHi = make(0.6, 0.15, sine(190));
  const chh = make(0.2, 0.02, hiss);
  const ohh = make(1, 0.15, hiss);
  const cymbal = make(2.5, 0.6, hiss);
  const snare = make(0.4, 0.06, (t) => 0.6 * Math.sin(2 * Math.PI * 190 * t) + 0.6 * rnd());
  const cowbell = make(0.5, 0.08, (t) => Math.sign(Math.sin(2 * Math.PI * 560 * t)) * 0.5 + Math.sign(Math.sin(2 * Math.PI * 845 * t)) * 0.5);
  const rim = make(0.1, 0.004, sine(1700));
  const clap = Float32Array.from({ length: SR * 0.3 }, (_, i) => {
    const t = i / SR;
    const burst = [0, 0.012, 0.024].some((s) => t >= s && t < s + 0.008) ? 1 : t >= 0.034 ? Math.exp(-(t - 0.034) / 0.05) : 0;
    const v = rnd();
    return burst * (v - 0.7 * (globalThis.__c || 0)) * (globalThis.__c = v, 1);
  });
  const got = Object.fromEntries(Object.entries({ kick, tomLo, tomHi, chh, ohh, cymbal, snare, cowbell, rim, clap })
    .map(([k, x]) => [k, guessDrumRow(drumFeatures(x, SR))]));
  assert.deepEqual(got, {
    kick: 'u_kick', tomLo: 'u_tomlo', tomHi: 'u_tomhi', chh: 'u_chh', ohh: 'u_ohh', cymbal: 'u_cymbal',
    snare: 'u_snare', cowbell: 'u_cowbell', rim: 'u_rim', clap: 'u_clap',
  });
  assert.equal(drumFeatures(new Float32Array(1000), SR), null);
  assert.equal(guessDrumRow(null), '');
});

test('several toms: the higher half hi, the lower half lo', () => {
  assert.deepEqual(splitToms([{ row: 'u_tomhi', f0: 150 }, { row: 'u_kick', f0: 50 }, { row: 'u_tomhi', f0: 220 }, { row: 'u_tomlo', f0: 100 }]),
    ['u_tomhi', 'u_kick', 'u_tomhi', 'u_tomlo']);
  assert.deepEqual(splitToms([{ row: 'u_tomhi', f0: 300 }]), ['u_tomhi']);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { SYN_ROWS, SYN_PARAM_KEYS, EASEL_PATCHES, EASEL_DEFAULTS, easelPatch, synthFromOld, synKey } from '../src/synthmods.js';
import { springImpulse } from '../src/spring.js';
import { planEnvelope, recordingParam } from '../src/envplan.js';

test('Easel patches: every setting is a real control, within its range', () => {
  const specs = new Map(SYN_ROWS.flatMap((r) => r.controls).map((c) => [c.k, c]));
  for (const id of Object.keys(EASEL_PATCHES)) {
    for (const [k, v] of Object.entries(easelPatch(id))) {
      const c = specs.get(k);
      assert.ok(c, `${id}: ${k}`);
      if (c.kind === 'select') assert.ok(c.options.some(([o]) => o === v), `${id}: ${k} ${v}`);
      else if (c.min !== undefined) assert.ok(v >= c.min && v <= c.max, `${id}: ${k} ${v}`);
    }
  }
  assert.equal(easelPatch('constructor'), null);
});

test('a synth from before the Easel controls starts with them off', () => {
  const s = synthFromOld({}, 1);
  for (const [k, v] of Object.entries(EASEL_DEFAULTS)) { assert.ok(SYN_PARAM_KEYS.includes(k)); assert.equal(s[synKey(1, k)], v); }
  assert.equal(EASEL_DEFAULTS.ModType, 'off');
  assert.equal(EASEL_DEFAULTS.Spring, 0);
});

test('spring: arrives late, dies away, never runs off', () => {
  const [l, r] = springImpulse(44100, 1.8, () => 0.5);
  const e = (x, a, b) => { let s = 0; for (let i = Math.round(a * 44100); i < Math.round(b * 44100); i++) s += x[i] * x[i]; return s; };
  for (const x of [l, r]) {
    assert.ok(x.every(Number.isFinite));
    assert.ok(e(x, 0, 0.3) > e(x, 0.3, 0.6) && e(x, 0.3, 0.6) > e(x, 0.9, 1.2));
    assert.ok(Math.abs(x[x.length - 1]) < 1e-6);
  }
  assert.notDeepEqual(l.slice(3000, 3010), r.slice(3000, 3010));
});

test('an envelope with a tail: a quick fall, then the slow one; re-planned in its tail, only the slow one', () => {
  const o = { t0: 1, start: 0, attackEnd: 1.01, peak: 1, attackShape: 'linear', sustain: 0, decayTau: 0.05, tail: { at: 1.2, tau: 0.4 } };
  const p = recordingParam();
  planEnvelope(p, 1, o);
  assert.deepEqual(p.calls.filter(([n]) => n === 'target'), [['target', 0, 1.01, 0.05], ['target', 0, 1.2, 0.4]]);
  const q = recordingParam();
  planEnvelope(q, 1.5, o);
  assert.deepEqual(q.calls.filter(([n]) => n === 'target'), [['target', 0, 1.5, 0.4]]);
});

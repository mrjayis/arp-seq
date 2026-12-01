import test from 'node:test';
import assert from 'node:assert/strict';
import { planEnvelope, recordingParam } from '../src/envplan.js';

const env = { t0: 1, start: 0, attackEnd: 1.1, peak: 1, attackShape: 'linear', sustain: 0.5, decayTau: 0.2, floor: 0, releaseTau: 0.1 };

test('from the start: the attack, then the decay; held, no release', () => {
  const p = recordingParam();
  planEnvelope(p, 0.5, env);
  assert.deepEqual(p.calls, [['hold', 1], ['set', 0, 1], ['linear', 1, 1.1], ['target', 0.5, 1.1, 0.2]]);
});

test('let go later: the release is planned at its time', () => {
  const p = recordingParam();
  planEnvelope(p, 1, { ...env, off: 2 });
  assert.deepEqual(p.calls.at(-1), ['target', 0, 2, 0.1]);
});

test('moved mid-attack: it finishes the attack from where it is, at the new end', () => {
  const p = recordingParam();
  planEnvelope(p, 1.05, { ...env, attackEnd: 1.3 });
  assert.deepEqual(p.calls, [['hold', 1.05], ['linear', 1, 1.3], ['target', 0.5, 1.3, 0.2]]);
});

test('moved while sustaining: it heads for the new Sustain from now', () => {
  const p = recordingParam();
  planEnvelope(p, 1.5, { ...env, sustain: 0.2, off: 3 });
  assert.deepEqual(p.calls, [['hold', 1.5], ['target', 0.2, 1.5, 0.2], ['target', 0, 3, 0.1]]);
});

test('moved after the release began: it fades over the new Release from now', () => {
  const p = recordingParam();
  planEnvelope(p, 2.5, { ...env, off: 2, releaseTau: 0.5 });
  assert.deepEqual(p.calls, [['hold', 2.5], ['target', 0, 2.5, 0.5]]);
});

test('let go before the attack ends: rising until then, then the release', () => {
  const p = recordingParam();
  planEnvelope(p, 1, { ...env, attackEnd: 1.5, off: 1.2, attackTau: 0.1 });
  assert.deepEqual(p.calls.slice(2), [['target', 1, 1, 0.1], ['target', 0, 1.2, 0.1]]);
});

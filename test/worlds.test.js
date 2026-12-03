import test from 'node:test';
import assert from 'node:assert/strict';
import { blendWorlds, blendValue, between, rollPicks, driftStep, glides } from '../src/worlds.js';

const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const groupOf = (k) => (k.startsWith('s1') ? 'syn1' : k === 'steps' ? 'seq' : null);

test('Worlds: numbers glide, choices don\'t, only what differs is touched', () => {
  const A = { s1Cutoff: 400, s1Engine: 'west', steps: [{ o: 0 }], reverbMix: 0.2, same: 5, chordRoot: 0, mixPos: { s1: { az: -90, el: 0, d: 1 } } };
  const B = { s1Cutoff: 1200, s1Engine: 'ob', steps: [{ o: 7 }], reverbMix: 0.6, same: 5, chordRoot: 7, mixPos: { s1: { az: 90, el: 20, d: 3 } } };
  const mid = blendWorlds({ A, B }, 0.5, groupOf, { syn1: 1, seq: 0 });
  assert.equal(mid.s1Cutoff, 800);
  assert.equal(mid.s1Engine, 'ob'); // its module's pick
  assert.deepEqual(mid.steps, [{ o: 0 }]);
  assert.ok(Math.abs(mid.reverbMix - 0.4) < 1e-9);
  assert.ok(!('same' in mid), 'what doesn\'t differ is left alone');
  assert.equal(mid.chordRoot, 7, 'a root is a choice: the nearer world (halfway: the next)');
  assert.deepEqual(mid.mixPos.s1, { az: 0, el: 10, d: 2 });
  assert.equal(blendWorlds({ A, B }, 0.2, groupOf, {}).chordRoot, 0);
  assert.ok(!glides('chordHits', 3, 5) && glides('s1Cutoff', 3, 5));
  assert.equal(blendValue('level', 10, 20, 0.33, 0), 13, 'whole numbers stay whole');
});

test('Worlds: three of them on a line; one alone is nothing to blend', () => {
  assert.equal(between({ A: {} }, 0.5), null);
  assert.deepEqual(between({ A: {}, B: {}, C: {} }, 1.5), { from: 'B', to: 'C', u: 0.5, list: ['A', 'B', 'C'] });
  assert.deepEqual(between({ A: {}, C: {} }, 0.25).to, 'C');
  const r = blendWorlds({ A: { x: 0 }, B: { x: 10 }, C: { x: 20 } }, 1.5, () => null);
  assert.equal(r.x, 15);
});

test('Worlds: picks follow the odds; drift wanders and turns back at the ends', () => {
  const rng = seeded(9);
  let b = 0;
  for (let i = 0; i < 2000; i++) b += rollPicks(['m'], 0.3, rng).m;
  assert.ok(b > 500 && b < 700, `${b}`);
  assert.equal(rollPicks(['m'], 0).m, 0);
  assert.equal(rollPicks(['m'], 1).m, 1);
  let s = { pos: 0.05, dir: -1 };
  for (let i = 0; i < 200; i++) { s = driftStep(s.pos, 2, s.dir, rng); assert.ok(s.pos >= 0 && s.pos <= 2); }
});

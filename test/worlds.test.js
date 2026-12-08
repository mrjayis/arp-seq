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

test('6D plane: weights by nearness, blending many worlds, a module picked by the odds', async () => {
  const { planeWeights, blendPlane, rollPlanePicks, driftPlane, seedValue } = await import('../src/worlds.js');
  const places = { A: { x: 0.1, y: 0.5 }, B: { x: 0.9, y: 0.5 }, C: { x: 0.5, y: 0.1 } };
  const onA = planeWeights(places, { x: 0.1, y: 0.5 });
  assert.ok(onA.A > 0.99);
  const mid = planeWeights(places, { x: 0.5, y: 0.5 });
  assert.ok(Math.abs(mid.A - mid.B) < 1e-9 && Math.abs(mid.A + mid.B + mid.C - 1) < 1e-9);
  const worlds = { A: { cut: 100, eng: 'west', same: 1 }, B: { cut: 300, eng: 'ob', same: 1 }, C: { cut: 200, eng: 'ms20', same: 1 } };
  const r = blendPlane(worlds, { A: 0.5, B: 0.25, C: 0.25 }, () => 'syn1', { syn1: 'C' });
  assert.equal(r.cut, 175);
  assert.equal(r.eng, 'ms20');
  assert.ok(!('same' in r));
  assert.equal(blendPlane(worlds, { A: 0.6, B: 0.2, C: 0.2 }, () => null).eng, 'west', 'no module: the strongest world');
  const rng = seeded(3);
  const n = { A: 0, B: 0 };
  for (let i = 0; i < 3000; i++) n[rollPlanePicks(['m'], { A: 0.75, B: 0.25 }, rng).m]++;
  assert.ok(n.A > 2100 && n.A < 2400, JSON.stringify(n));
  let d = { at: { x: 0.5, y: 0.5 }, vel: { x: 0, y: 0 } };
  for (let i = 0; i < 500; i++) { d = driftPlane(d.at, d.vel, rng); assert.ok(d.at.x >= 0.03 && d.at.x <= 0.97 && d.at.y >= 0.03 && d.at.y <= 0.97); }
  for (let i = 0; i < 100; i++) {
    const v = seedValue(50, { kind: 'range', min: 0, max: 100 }, 0.3, rng);
    assert.ok(v >= 20 && v <= 80 && Number.isInteger(v));
    const f = seedValue(1000, { kind: 'log', min: 20, max: 20000 }, 0.3, rng);
    assert.ok(f >= 20 && f <= 20000);
  }
});

test('Worlds: speeds (chorus, PWM, vibrato, LFO rates) glide; note rates and a take\'s sample rate don\'t', () => {
  for (const k of ['s1ChorusRate', 's3APwmRate', 's5MsVibRate', 'chordChorusRate', 'chordPwmRate', 'monoLfoRate']) {
    assert.ok(glides(k, 0.5, 2), k);
    assert.equal(blendValue(k, 0.5, 2.5, 0.5, 0), 1.5);
  }
  assert.equal(glides('rate', '1/16', '1/8'), false);
  assert.equal(blendValue('chordRate', '1/16', '1/8', 0.4, 1), '1/8');
  assert.equal(glides('sampleRate', 44100, 48000), false);
});

test('morphProgression: moving towards a world brings its chords in one at a time', async () => {
  const { morphProgression } = await import('../src/worlds.js');
  const slot = (root) => ({ root, type: 'maj', beats: 4 });
  const progs = { A: { slots: [0, 0, 0, 0, 0, 0, 0, 0].map(slot), length: 8 }, B: { slots: [7, 7, 7, 7, 7, 7, 7, 7].map(slot), length: 8 } };
  const fromB = (t) => morphProgression(progs, { A: 1 - t, B: t }).slots.filter((s) => s.root === 7).length;
  const counts = [0, 0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9, 1].map(fromB);
  assert.equal(counts[0], 0);
  assert.equal(counts[counts.length - 1], 8);
  for (let i = 1; i < counts.length; i++) assert.ok(counts[i] >= counts[i - 1], `steady: ${counts}`);
  assert.ok(counts.slice(1, -1).some((c) => c > 0 && c < 8), 'a mix on the way');
  // A chord that's come over stays as you go further (each slot changes once).
  const at = (t) => morphProgression(progs, { A: 1 - t, B: t }).slots.map((s) => s.root);
  const a = at(0.4); const b = at(0.6);
  a.forEach((r, k) => { if (r === 7) assert.equal(b[k], 7); });
  assert.equal(morphProgression(progs, { A: 0.7, B: 0.3 }).length, 8);
});

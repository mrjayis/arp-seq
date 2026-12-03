import test from 'node:test';
import assert from 'node:assert/strict';
import { toXYZ, spread3d, imageBands, imageTurn, clampPos } from '../src/space3d.js';

const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const near = (a, b) => Math.abs(a - b) < 1e-9;

test('3D: positions to x/y/z (ahead is −z, right +x, up +y)', () => {
  const ahead = toXYZ({ az: 0, el: 0, d: 2 });
  assert.ok(near(ahead.x, 0) && near(ahead.z, -2));
  const right = toXYZ({ az: 90, el: 0, d: 1 });
  assert.ok(near(right.x, 1) && near(right.z, 0));
  const up = toXYZ({ az: 0, el: 90, d: 1 });
  assert.ok(near(up.y, 1));
  assert.deepEqual(clampPos({ az: 270, el: 100, d: 9 }), { az: -90, el: 80, d: 4 });
});

test('3D Spread: bass in front and close, pads either side, textures high behind, varied each press', () => {
  const roles = { s1: 'arp', s2: 'bass', s3: 'pad', s4: 'pad', bass: 'bass', perc: 'perc', image: 'texture' };
  const seen = new Set();
  for (let s = 1; s < 30; s++) {
    const p = spread3d(roles, seeded(s));
    assert.equal(p.bass.az, 0);
    assert.ok(p.bass.d < 1.2);
    assert.ok(Math.sign(p.s3.az) === -Math.sign(p.s4.az), 'pads either side');
    assert.ok(Math.abs(p.image.az) > 120 && p.image.el > 30, 'the image high behind');
    seen.add(JSON.stringify(p));
  }
  assert.ok(seen.size > 25);
});

test('3D Image: bands climb low to high; Sweep and Orbit turn it as the picture plays', () => {
  const b = imageBands(8, { az: 0, el: 10, d: 2 });
  assert.ok(b[0].el < b[7].el && b[0].az < b[7].az);
  assert.equal(imageTurn('still', 5, 10), 0);
  assert.equal(imageTurn('sweep', 0, 10), -70);
  assert.equal(imageTurn('orbit', 5, 10), 180);
});

test('4D paths: glide between points and round the loop, the short way round', async () => {
  const { pathAt } = await import('../src/space3d.js');
  const pts = [{ f: 0, az: 170, el: 0, d: 1 }, { f: 0.5, az: -170, el: 40, d: 3 }];
  const mid = pathAt(pts, 0.25);
  assert.ok(Math.abs(Math.abs(mid.az) - 180) < 1e-6, 'through behind, not round the front');
  assert.equal(mid.el, 20);
  assert.equal(mid.d, 2);
  assert.deepEqual(pathAt(pts, 1), pathAt(pts, 0));
  const back = pathAt(pts, 0.75); // on the way from the last back round to the first
  assert.equal(back.el, 20);
});

test('4D recording overwrites what it passes over, keeps the rest', async () => {
  const { recordPoint } = await import('../src/space3d.js');
  let pts = [0, 0.25, 0.5, 0.75].map((f) => ({ f, az: 0, el: 0, d: 1 }));
  pts = recordPoint(pts, null, { f: 0.3, az: 90, el: 0, d: 1 });
  pts = recordPoint(pts, 0.3, { f: 0.6, az: 90, el: 0, d: 1 });
  assert.deepEqual(pts.map((p) => p.f), [0, 0.25, 0.3, 0.6, 0.75]); // 0.5 rewritten
  const wrap = recordPoint(pts, 0.9, { f: 0.1, az: 0, el: 0, d: 1 });
  assert.ok(!wrap.some((p) => p.f === 0), 'across the loop point too');
});

test('4D follow: pitch lifts, touch brings it near, chords swing it', async () => {
  const { followPos } = await import('../src/space3d.js');
  const at = { az: 0, el: 0, d: 2 };
  assert.ok(followPos(at, 'pitch', { note: 84 }).el > 30);
  assert.ok(followPos(at, 'pitch', { note: 36 }).el < -30);
  assert.ok(followPos(at, 'touch', { touch: 1 }).d < 1.3);
  assert.ok(followPos(at, 'touch', { touch: 0.2 }).d > 2.5);
  assert.equal(followPos(at, 'chord', { chord: { az: 50, el: 0 } }).az, 50);
  assert.deepEqual(followPos(at, 'off', { note: 90 }), at);
  const all = followPos(at, 'all', { note: 72, touch: 1, chord: { az: -40, el: 0 } });
  assert.ok(all.el > 15 && all.d < 1.3 && all.az === -40);
});

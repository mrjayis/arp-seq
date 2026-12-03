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

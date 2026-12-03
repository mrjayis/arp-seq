import test from 'node:test';
import assert from 'node:assert/strict';
import { spreadPans } from '../src/spread.js';

const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

test('Spread: the bass in the middle, pads apart, arps opposite the pad, roughly balanced, a new picture each time', () => {
  const roles = { s1: 'arp', s2: 'bass', s3: 'pad', s4: 'pad', s5: 'lead', bass: 'bass', perc: 'perc', break: 'break', image: 'texture' };
  const seen = new Set();
  for (let seed = 1; seed < 40; seed++) {
    const p = spreadPans(roles, seeded(seed));
    assert.equal(p.s2, 0);
    assert.equal(p.bass, 0);
    assert.ok(Math.abs(p.perc) <= 8);
    assert.ok(Math.sign(p.s3) === -Math.sign(p.s4) && Math.abs(p.s3) >= 50, 'two pads hard apart');
    assert.ok(Math.abs(p.s5) <= 22, 'the lead near the middle');
    assert.ok(Object.values(p).every((v) => v >= -100 && v <= 100));
    const sum = Object.values(p).reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(sum) <= 100, `balanced: ${sum}`);
    seen.add(JSON.stringify(p));
  }
  assert.ok(seen.size > 30);
  const one = spreadPans({ s1: 'arp', s3: 'pad' }, seeded(5));
  assert.ok(Math.sign(one.s1) === -Math.sign(one.s3), 'the arp answers the pad from the other side');
});

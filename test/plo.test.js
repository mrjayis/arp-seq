import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dealHand, handStrength, handSteps, consonanceOf, describeHand, cardName } from '../src/plo.js';

const H = (s) => s.split(' ').map((c) => ({ rank: '23456789TJQKA'.indexOf(c[0]) + 2, suit: 'shdc'.indexOf(c[1]) }));

test('dealHand: four different cards', () => {
  for (let i = 0; i < 200; i++) {
    const h = dealHand();
    assert.equal(h.length, 4);
    assert.equal(new Set(h.map(cardName)).size, 4);
  }
});

test('handStrength: AAKK double-suited is near the top, a dry rainbow hand near the bottom', () => {
  const best = handStrength(H('As Ah Ks Kh'));
  const rundown = handStrength(H('Js Th 9s 8h'));
  const trash = handStrength(H('Ks 7h 3d 2c'));
  const quads = handStrength(H('2s 2h 2d 2c'));
  assert.ok(best > 0.97, `AAKKds ${best}`);
  assert.ok(rundown > 0.85, `JT98ds ${rundown}`);
  assert.ok(trash < 0.15, `K732r ${trash}`);
  assert.ok(quads < 0.05, `2222 ${quads}`);
  assert.equal(describeHand(H('As Ah Ks Kh')), 'two pairs, double-suited');
});

test('handSteps: the better the hand, the more consonant the steps', () => {
  const good = handSteps(H('As Ah Ks Kh'));
  const bad = handSteps(H('Ks 7h 3d 2c'));
  assert.equal(good.length, 4);
  assert.equal(good[0].offset, 0);
  assert.ok(consonanceOf(good) > 0.8, consonanceOf(good));
  assert.ok(consonanceOf(bad) < 0.35, consonanceOf(bad));
  // On average over random hands, too.
  let hi = 0; let lo = 0; let nh = 0; let nl = 0;
  for (let i = 0; i < 2000; i++) {
    const h = dealHand();
    const s = handStrength(h);
    if (s > 0.7) { hi += consonanceOf(handSteps(h, s)); nh++; } else if (s < 0.3) { lo += consonanceOf(handSteps(h, s)); nl++; }
  }
  assert.ok(hi / nh > lo / nl + 0.3, `${hi / nh} vs ${lo / nl}`);
  assert.equal(good[0].offset === good[1].offset, true, 'a pair plays the same interval twice');
});

test('consonance is measured where an offset lands on the chord: octaves first, +4 well down', async () => {
  const { CONSONANCE, offsetConsonance } = await import('../src/plo.js');
  assert.deepEqual(CONSONANCE.slice(0, 4).sort((a, b) => a - b), [-12, 0, 12, 24]);
  assert.ok(offsetConsonance(4) < offsetConsonance(7));
  assert.ok(offsetConsonance(4) < offsetConsonance(3), 'a major 3rd rubs more often than a minor 3rd');
  assert.ok(CONSONANCE.indexOf(4) > CONSONANCE.indexOf(2));
  assert.ok(CONSONANCE.indexOf(1) > CONSONANCE.indexOf(6), 'half steps last');
});

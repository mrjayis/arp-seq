import test from 'node:test';
import assert from 'node:assert/strict';
import { hitDb, balanceKit, kitPlace, MAX_LEVEL } from '../src/drumbalance.js';

const tone = (f, a, rate = 48000) => Float32Array.from({ length: rate }, (_, i) => a * Math.sin((2 * Math.PI * f * i) / rate));
test('hitDb: twice as loud is 6 dB, 1 kHz as it is, deep bass counts for less, a short click for less than a long hit', () => {
  assert.ok(Math.abs(hitDb(tone(1000, 0.5), 48000) - hitDb(tone(1000, 0.25), 48000) - 6.02) < 0.05);
  assert.ok(Math.abs(hitDb(tone(997, 1), 48000) - -2.3) < 0.3);
  assert.ok(hitDb(tone(35, 1), 48000) < hitDb(tone(200, 1), 48000) - 2);
  assert.ok(hitDb(tone(1000, 1).slice(0, 480), 48000) < hitDb(tone(1000, 1), 48000) - 5);
  assert.equal(hitDb(new Float32Array(100), 48000), -Infinity);
});
test('balanceKit: every sound to its place, whatever it started at, about as loud as before; pressing again changes nothing', () => {
  const kit = [{ id: 'k', gm: 36, db: -14 }, { id: 's', gm: 38, db: -8 }, { id: 'h', gm: 42, db: -10 }, { id: 'c', gm: 49, db: -20, level: 80 }];
  const { levels, quiet } = balanceKit(kit);
  assert.equal(kitPlace(51, true), 0);
  const at = (id) => { const s = kit.find((x) => x.id === id); return s.db + 20 * Math.log10(levels[id] / 100) - kitPlace(s.gm); };
  for (const id of ['s', 'h', 'c']) assert.ok(Math.abs(at(id) - at('k')) < 0.8, id);
  assert.deepEqual(quiet, []);
  assert.deepEqual(balanceKit(kit.map((s) => ({ ...s, level: levels[s.id] }))).levels, levels);
});
test('balanceKit: a very quiet sound goes to the top and is reported; silent ones are left alone', () => {
  const { levels, quiet } = balanceKit([{ id: 'k', gm: 36, db: -45 }, { id: 's', gm: 38, db: -10 }, { id: 'h', gm: 42, db: -20 }, { id: 'x', gm: 39, db: -Infinity }]);
  assert.equal(levels.k, MAX_LEVEL);
  assert.deepEqual(quiet, ['k']);
  assert.ok(!('x' in levels));
  assert.deepEqual(balanceKit([]).levels, {});
  // A little too quiet: the others come down to it, in one press.
  const kit = [{ id: 'k', gm: 36, db: -24 }, { id: 's', gm: 38, db: -14 }, { id: 'h', gm: 42, db: -16 }];
  const once = balanceKit(kit);
  assert.ok(once.lowered > 0 && once.levels.k === MAX_LEVEL && !once.quiet.length);
  assert.deepEqual(balanceKit(kit.map((x) => ({ ...x, level: once.levels[x.id] }))).levels, once.levels);
});

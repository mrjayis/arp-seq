import test from 'node:test';
import assert from 'node:assert/strict';
import { roomAt, roomName, roomImpulse, roomSend, airCutoff, cloudMix, ROOMS } from '../src/room.js';

const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

test('Room: from open air to a cathedral, blended in between', () => {
  assert.equal(roomAt(0).name, 'Open air');
  assert.equal(roomAt(1).name, 'Cathedral');
  const mid = roomAt(0.625); // between Studio and Hall
  assert.ok(mid.decay > ROOMS[2].decay && mid.decay < ROOMS[3].decay);
  assert.equal(roomName(0.5), 'Studio');
  assert.equal(roomName(0.62), 'Studio → Hall');
  for (let r = 0; r <= 1; r += 0.1) assert.ok(roomAt(r + 0.05).decay >= roomAt(r).decay, 'bigger as it goes');
});

test('Room: its impulse is as long as its decay, with early reflections in a booth, none outdoors', () => {
  const sr = 8000;
  const [L, R] = roomImpulse(sr, roomAt(1), seeded(3));
  assert.ok(L.length / sr > 4.8 && R.length === L.length);
  const booth = roomImpulse(sr, roomAt(0.25), seeded(4))[0];
  const open = roomImpulse(sr, roomAt(0), seeded(4))[0];
  const peak = (a) => a.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  assert.ok(peak(booth) > peak(open), 'a booth\'s walls answer');
  assert.ok(open.length < booth.length);
});

test('Room: distance sends more to the room and darkens more (most outdoors); a cloud goes the diffuse way', () => {
  const hall = roomAt(0.75);
  assert.ok(roomSend(hall, 4) > roomSend(hall, 0.5) * 2);
  assert.ok(roomSend(hall, 2, 1) > roomSend(hall, 2, 0));
  assert.ok(airCutoff(hall, 4) < airCutoff(hall, 1));
  assert.ok(airCutoff(roomAt(0), 4) < airCutoff(hall, 4), 'air darkens most outdoors');
  assert.ok(airCutoff(hall, 0.5) >= 19999);
  assert.deepEqual(cloudMix(0), { point: 1, cloud: 0 });
  const half = cloudMix(0.5);
  assert.ok(Math.abs(half.point ** 2 + half.cloud ** 2 - 1) < 1e-9, 'constant power');
});

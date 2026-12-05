import test from 'node:test';
import assert from 'node:assert/strict';
import { PAD_BANKS, DEFAULT_BANK_NOTES, padOfNote, noteOfPad, padAction, rebaseNotes } from '../src/padbanks.js';
import { DEFAULT_ROLL_NOTES } from '../src/liveroll.js';

test('eight banks, each note on one pad of one bank', () => {
  assert.equal(PAD_BANKS.length, 8);
  const seen = new Set();
  for (let b = 0; b < 8; b++) {
    for (let p = 0; p < 16; p++) {
      const n = noteOfPad(b, p);
      if (n === null) continue;
      assert.ok(!seen.has(n), `note ${n} twice`);
      seen.add(n);
      assert.deepEqual(padOfNote(n), { bank: b, pad: p });
    }
  }
  assert.deepEqual(padOfNote(36), { bank: 0, pad: 0 }); // C1: bank A, pad 1
  assert.equal(padOfNote(127, [36, null]), null);
  assert.ok(DEFAULT_BANK_NOTES.every((n) => n + 7 <= 127)); // every bank's pads 1–8 fit, at least
});

test('what each bank\'s pads do', () => {
  assert.deepEqual(padAction(0, 3), { kind: 'slice', brk: 1, slice: 3 });
  assert.deepEqual(padAction(0, 9, (p) => (p === 9 ? 'r2' : null)), { kind: 'role', id: 'r2', brk: 1 });
  assert.deepEqual(padAction(1, 9, (p) => (p === 9 ? 'r2' : null)), { kind: 'role', id: 'r2', brk: 2 });
  assert.deepEqual(padAction(3, 0), { kind: 'role', id: 'r1', brk: 1 });
  assert.equal(padAction(3, 15), null);
  assert.deepEqual(padAction(2, 0), { kind: 'slice', brk: 1, slice: 16 });
  assert.deepEqual(padAction(1, 5), { kind: 'slice', brk: 2, slice: 5 });
  assert.deepEqual(padAction(4, 15), { kind: 'slice', brk: 2, slice: 31 });
  assert.deepEqual(padAction(5, 7), { kind: 'sample', n: 8 });
  assert.equal(padAction(5, 8), null);
  assert.deepEqual(padAction(6, 4), { kind: 'control', id: 'rec' });
  assert.deepEqual(padAction(7, 0), { kind: 'chord', i: 0 });
});

test('roll notes on bank A move with it', () => {
  const moved = rebaseNotes(DEFAULT_ROLL_NOTES, 36, 37);
  assert.equal(moved.r1, 45);
  assert.equal(moved.Rv, 52);
  assert.deepEqual(rebaseNotes({ x: 90 }, 36, 37), { x: 90 }); // learnt elsewhere: left alone
});

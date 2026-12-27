import test from 'node:test';
import assert from 'node:assert/strict';
import { Catcher, analyzeCatch, hearCatch, roleOf, chordPcs, nearestIn, stepIn, barPlays, placeCatch, ageGain, homeStep, coin } from '../src/catcher.js';

const SR = 48000;
let seed = 1;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;

function kick(len = 0.35) {
  const x = new Float32Array(Math.round(len * SR));
  let ph = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    ph += 2 * Math.PI * (55 + 90 * Math.exp(-t * 40)) / SR;
    x[i] = 0.8 * Math.sin(ph) * Math.exp(-t * 9);
  }
  return x;
}
function hat(len = 0.08) {
  const x = new Float32Array(Math.round(len * SR));
  let p = 0;
  for (let i = 0; i < x.length; i++) { const n = rand(); x[i] = 0.5 * (n - p) * Math.exp(-i / SR * 60); p = n; }
  return x;
}
function tone(hz = 220, len = 0.6) {
  const x = new Float32Array(Math.round(len * SR));
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    const env = Math.min(1, t / 0.02) * Math.min(1, (len - t) / 0.05);
    x[i] = 0.4 * env * (Math.sin(2 * Math.PI * hz * t) + 0.3 * Math.sin(4 * Math.PI * hz * t));
  }
  return x;
}
function texture(len = 1.2) {
  const x = new Float32Array(Math.round(len * SR));
  for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] = 0.3 * rand() * Math.min(1, t / 0.05) * Math.min(1, (len - t) / 0.3); }
  return x;
}

/** A stream: quiet noise, with sounds mixed in at times (s). */
function stream(secs, sounds, noise = 0.0005) {
  const x = new Float32Array(Math.round(secs * SR));
  for (let i = 0; i < x.length; i++) x[i] = noise * rand();
  for (const [at, s] of sounds) { const o = Math.round(at * SR); for (let i = 0; i < s.length && o + i < x.length; i++) x[o + i] += s[i]; }
  return x;
}
/** Through the catcher in worklet-sized blocks; `out` (optional): the app's output, for its loudness. */
function run(c, x, out = null) {
  const found = [];
  for (let f = 0; f < x.length; f += 2048) {
    const mic = x.subarray(f, Math.min(x.length, f + 2048));
    let rms = null;
    if (out) {
      rms = new Float32Array(Math.ceil(mic.length / 128));
      for (let b = 0; b < rms.length; b++) {
        let e = 0;
        for (let i = 0; i < 128; i++) e += (out[f + b * 128 + i] || 0) ** 2;
        rms[b] = Math.sqrt(e / 128);
      }
    }
    found.push(...c.push(mic, f + 100000, rms));
  }
  return found.map((e) => ({ ...e, t: (e.start - 100000) / SR }));
}

test('catcher: hears separate sounds, where they start, and cuts them out', () => {
  seed = 7;
  const x = stream(4, [[0.5, kick()], [1.25, hat()], [1.5, hat()], [2.2, tone()], [3.0, kick()]]);
  const got = run(new Catcher({ sr: SR, sense: 0.5 }), x);
  assert.equal(got.length, 5, got.map((g) => g.t.toFixed(3)).join(' '));
  for (const [i, at] of [0.5, 1.25, 1.5, 2.2, 3.0].entries()) assert.ok(Math.abs(got[i].t - at) < 0.004, `${got[i].t} vs ${at}`);
  // Each with a little before it (faded in), and ended where it died away.
  assert.ok(got[0].x.length / SR > 0.2 && got[0].x.length / SR < 0.6);
  assert.ok(Math.abs(got[0].x[0]) < 1e-9);
  assert.ok(got[3].x.length / SR > 0.5 && got[3].x.length / SR < 0.8);
});

test('catcher: a quiet room stays quiet; low sensitivity misses soft sounds', () => {
  seed = 3;
  assert.equal(run(new Catcher({ sr: SR }), stream(3, [])).length, 0);
  const soft = hat().map((v) => v * 0.02);
  assert.equal(run(new Catcher({ sr: SR, sense: 0 }), stream(3, [[1, soft]], 0.002)).length, 0);
  assert.equal(run(new Catcher({ sr: SR, sense: 1 }), stream(3, [[1, soft]], 0.002)).length, 1);
});

test('catcher: no headphones — the track coming back from the speakers is learned and left out', () => {
  seed = 11;
  // The track: a kick every half second. The mic hears it 30 ms late at a third of the level.
  const beats = Array.from({ length: 16 }, (_, k) => [k * 0.5, kick()]);
  const out = stream(8, beats, 0);
  const lag = Math.round(0.03 * SR);
  const mic = new Float32Array(out.length);
  for (let i = lag; i < mic.length; i++) mic[i] = out[i - lag] / 3 + 0.0005 * rand();
  // And someone claps (a hat-like burst, loud) at 6.27 s.
  const clap = hat().map((v) => v * 3);
  for (let i = 0; i < clap.length; i++) mic[Math.round(6.27 * SR) + i] += clap[i];
  const c = new Catcher({ sr: SR, headphones: false, sense: 0.6 });
  const got = run(c, mic, out);
  // Nothing while it learns, then only the clap.
  const late = got;
  assert.equal(late.length, 1, late.map((g) => g.t.toFixed(3)).join(' '));
  assert.ok(Math.abs(late[0].t - 6.27) < 0.005);
  assert.ok(c.bleed > 0.15 && c.bleed < 0.6, String(c.bleed));
  // With headphones the same mic catches every beat.
  assert.ok(run(new Catcher({ sr: SR, headphones: true }), mic, out).length >= 15);
  // With the track turned down (a tenth), a softer clap is caught through it.
  seed = 11;
  const quiet = out.map((v) => v * 0.1);
  const mic2 = new Float32Array(out.length);
  for (let i = lag; i < mic2.length; i++) mic2[i] = quiet[i - lag] / 3 + 0.0005 * rand();
  const soft = hat().map((v) => v * 0.4);
  for (let i = 0; i < soft.length; i++) mic2[Math.round(6.27 * SR) + i] += soft[i];
  const got2 = run(new Catcher({ sr: SR, headphones: false, sense: 0.6 }), mic2, quiet);
  assert.equal(got2.length, 1);
});

test('analyzeCatch: a kick, a hat, a sung note, a texture', () => {
  seed = 5;
  const k = analyzeCatch(kick(), SR);
  assert.equal(k.kind, 'hit');
  assert.equal(k.role, 'low');
  assert.equal(analyzeCatch(tone(65, 0.24).map((v, i) => v * Math.exp(-i / SR * 12)), SR).kind, 'hit'); // a short deep thud
  assert.equal(analyzeCatch(tone(98, 0.7), SR).kind, 'tone'); // a low sung note
  const h = analyzeCatch(hat(), SR);
  assert.equal(h.kind, 'hit');
  assert.equal(h.role, 'hat');
  const t = analyzeCatch(tone(220), SR);
  assert.equal(t.kind, 'tone');
  assert.ok(Math.abs(t.midi - 57) < 0.3, String(t.midi));
  const x = analyzeCatch(texture(), SR);
  assert.equal(x.kind, 'texture');
});

test('roles, chord tones, nearest note and steps up the chord', () => {
  assert.equal(roleOf('u_kick'), 'low');
  assert.equal(roleOf('u_clap'), 'back');
  assert.equal(roleOf('u_ohh'), 'hat');
  assert.equal(roleOf('u_cowbell'), 'perc');
  const am = chordPcs(9, [0, 3, 7]); // A C E
  assert.deepEqual(am.sort((a, b) => a - b), [0, 4, 9]);
  assert.equal(nearestIn(58.2, am), 57); // A#- → A
  assert.equal(nearestIn(61.6, am), 60); // C#+ → C? no: C (60) is 1.6 away, E (64) 2.4
  assert.equal(nearestIn(62, am), 60); // D: C and E are both 2 away — down
  assert.equal(nearestIn(62.3, am), 64);
  assert.equal(nearestIn(61.3, []), 61);
  assert.equal(stepIn(57, am, 1), 60);
  assert.equal(stepIn(57, am, 2), 64);
  assert.equal(stepIn(57, am, -1), 52);
  assert.equal(stepIn(57, am, 0), 57);
});

test('barPlays: where each kind plays, from the bar after it was caught, fading with Keep', () => {
  const hitK = { id: 1, kind: 'hit', role: 'low', step: 5, bar: 3, dur: 0.3 };
  assert.deepEqual(barPlays(hitK, 3), []); // its own bar: not yet
  assert.deepEqual(barPlays(hitK, 4, { place: 'played' }).map((p) => p.step), [5]);
  const fits = barPlays(hitK, 4, { place: 'fits' }).map((p) => p.step);
  assert.ok(fits.includes(0) && fits.includes(8));
  const hatC = { id: 2, kind: 'hit', role: 'hat', step: 0, bar: 0 };
  for (let b = 1; b < 20; b++) for (const p of barPlays(hatC, b)) assert.ok(p.step % 4 !== 0, 'hats keep off the beats');
  const snare = { id: 3, kind: 'hit', role: 'back', step: 3, bar: 0 };
  const sp = barPlays(snare, 1);
  assert.equal(sp.find((p) => p.step === 4).gain, 0.9);
  for (const p of sp) if (p.step !== 4 && p.step !== 12) assert.ok(p.gain < 0.5, 'ghost notes are soft');
  // The same bar asked again: the same choices.
  assert.deepEqual(barPlays(snare, 5), barPlays(snare, 5));
  // Keep 4: full, then fading, then gone; kept (📌) for good.
  const gains = [1, 2, 3, 4, 5].map((b) => barPlays({ ...hitK, bar: 0 }, b, { place: 'played', keep: 4 })[0]?.gain ?? 0);
  assert.deepEqual(gains, [0.9, 0.9, 0.9 * 0.6, 0.9 * 0.3, 0]);
  assert.equal(barPlays({ ...hitK, bar: 0, pinned: true }, 50, { place: 'played', keep: 4 })[0].gain, 0.9);
  assert.equal(barPlays({ ...hitK, bar: 0 }, 50, { place: 'played', keep: 0 })[0].gain, 0.9);
  // A tone: on its step, answered up the chord.
  const tn = { id: 9, kind: 'tone', step: 2, bar: 0, midi: 57 };
  let degs = new Set();
  for (let b = 1; b < 30; b++) for (const p of barPlays(tn, b)) { degs.add(p.deg); if (p.deg) assert.ok([8, 12].includes(p.step)); }
  assert.ok(degs.has(0) && degs.has(1) && degs.has(2) && degs.has(-1));
  assert.deepEqual(barPlays(tn, 1, { place: 'played' }).map((p) => [p.step, p.deg]), [[2, 0]]);
  // A texture: backwards, every other bar, ending on the bar line.
  const tx = { id: 4, kind: 'texture', step: 6, bar: 0, dur: 1.1 };
  const sw = barPlays(tx, 1, { secPer16: 0.125 });
  assert.equal(sw.length, 1);
  assert.ok(sw[0].reverse && sw[0].endOnBar);
  assert.ok(Math.abs(sw[0].step + sw[0].offset + 1.1 / 0.125 - 16) < 1e-9);
  assert.deepEqual(barPlays(tx, 2), []);
  assert.equal(barPlays(tx, 3).length, 1);
});

test('placeCatch: up to max, then the oldest of its kind (or the oldest) goes; kept ones stay', () => {
  const mk = (id, kind, role, born, pinned = false) => ({ id, kind, role, born, pinned });
  let l = [];
  for (let i = 0; i < 4; i++) l = placeCatch(l, mk(i, 'hit', 'low', i), 4);
  assert.equal(l.length, 4);
  l = placeCatch(l, mk(9, 'hit', 'low', 9), 4);
  assert.deepEqual(l.map((c) => c.id), [9, 1, 2, 3]);
  // A tone (none of its kind yet): the oldest goes.
  l = placeCatch(l, mk(10, 'tone', null, 10), 4);
  assert.deepEqual(l.map((c) => c.id), [9, 10, 2, 3]);
  const all = l.map((c) => ({ ...c, pinned: true }));
  assert.equal(placeCatch(all, mk(11, 'hit', 'low', 11), 4), all);
  assert.equal(ageGain(0, 4), 1);
  assert.equal(homeStep('back'), 4);
  assert.ok(coin(1, 2, 3) >= 0 && coin(1, 2, 3) < 1);
  assert.equal(coin(1, 2, 3), coin(1, 2, 3));
});

test('catcher: gentle starts in a noisy room are caught, and the room itself is not', () => {
  for (const noise of [0.0005, 0.005, 0.02]) for (const attack of [0.02, 0.1, 0.25]) {
    seed = 21;
    const s = tone(220, 1);
    for (let i = 0; i < attack * SR; i++) s[i] *= i / (attack * SR);
    const got = run(new Catcher({ sr: SR }), stream(3, [[1, s]], noise));
    assert.equal(got.length, 1, `noise ${noise}, attack ${attack}: ${got.map((g) => g.t.toFixed(2))}`);
    assert.ok(got[0].t > 0.99 && got[0].t < 1.15);
  }
  // A drone that never stops is caught once, not again and again.
  seed = 22;
  assert.equal(run(new Catcher({ sr: SR }), stream(9, [[1, tone(110, 8)]])).length, 1);
});

test('hearCatch: a melody sung without a break comes apart into its notes; one sound stays whole', () => {
  const hz = [220, 262, 330];
  const x = new Float32Array(Math.round(1.2 * SR));
  let ph = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    ph += 2 * Math.PI * hz[Math.min(2, Math.floor(t / 0.4))] / SR;
    x[i] = 0.3 * Math.min(1, t / 0.02, (1.2 - t) / 0.05) * (Math.sin(ph) + 0.4 * Math.sin(2 * ph));
  }
  const got = hearCatch(x, SR);
  assert.deepEqual(got.map((g) => Math.round(g.midi)), [57, 60, 64]);
  for (const [k, g] of got.entries()) { assert.equal(g.kind, 'tone'); assert.ok(Math.abs(g.at - k * 0.4) < 0.05, String(g.at)); }
  seed = 5;
  for (const s of [kick(), hat(), tone(), texture()]) assert.equal(hearCatch(s, SR).length, 1);
});

test('catcher: knows when the mic hears the track though Headphones is on', () => {
  seed = 31;
  const out = stream(6, Array.from({ length: 12 }, (_, k) => [k * 0.5, kick()]), 0);
  const lag = Math.round(0.08 * SR);
  const mic = new Float32Array(out.length);
  for (let i = 0; i < mic.length; i++) mic[i] = (i >= lag ? out[i - lag] * 0.2 : 0) + 0.0005 * rand();
  const a = new Catcher({ sr: SR });
  run(a, mic, out);
  assert.ok(a.leaking());
  // Real headphones: someone making sounds of their own.
  const b = new Catcher({ sr: SR });
  run(b, stream(6, [[0.7, tone()], [2.3, hat()], [2.9, kick()], [4.4, tone(330)], [5.2, hat()]]), out);
  assert.ok(!b.leaking());
});

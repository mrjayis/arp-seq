// Dice: the setup as it is now, thrown again. What's playing stays playing (which modules are on, the
// synths' engines, what plays on what, your samples, levels, tempo, key and MIDI); how it plays and
// sounds is rolled: each control within a musical range, patterns by rules that keep them in key
// and in time. Pure (unit-tested): `rng` is the only source of chance.

import { SYNTHS, SYN_ROWS, ENGINE_GROUP, synKey } from './synthmods.js?v=541';
import { MODES } from './core.js?v=541';
import { seedValue } from './worlds.js?v=541';
import { composeChords, progOf } from './autoparts.js?v=541';
import { evolveDrums, evolveBreakRow } from './evolve.js?v=541';
import { DRUM_STEPS, parsePattern, presetConds } from './percussion.js?v=541';
import { randomize, keepTracks, isFilled } from './breaks.js?v=541';

export const DICE_AMOUNTS = { little: 'A little', some: 'Some', lots: 'A lot' };
const AMT = { little: 0.12, some: 0.3, lots: 0.55 };
const pick = (rng, list) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];

/** Controls the dice leave alone: levels, octaves, how it answers your hands, and anything that would put it out of tune. */
const LEAVE = /^(Level|PolyOct|VelSens|\w*At(Filter|Hp|Vib|Level|Bright)|\w*Glide|ProdSync|MsRing|ModFollow|\w*(Track|Poles))$/;
/** Where a control may go: tighter than its slider, so every throw is playable. */
const WITHIN = {
  Cutoff: [350, 9000], ACutoff: [350, 9000], ObCutoff: [250, 6000], ProdCutoff: [120, 5000], MsLp: [350, 9000], MsHp: [20, 500],
  Res: [-6, 6], ARes: [-6, 8], ProdEmphasis: [0, 65], MsLpPeak: [0, 60], MsHpPeak: [0, 45], ObRes: [0, 60], MsDrive: [0, 60],
  Detune: [-9, 9], ADetune: [-14, 14], ObDetune: [0, 12], ProdFine: [-9, 9], MsFine: [-9, 9], MsVib: [0, 30], MsVibRate: [3, 7],
  Attack: [2, 60], AAttack: [1, 400], ObAttack: [2, 300], ProdAttack: [1, 60], MsAttack: [1, 80], OrgAttack: [1, 60], AFAttack: [1, 400], ObSwell: [2, 500],
  Release: [10, 900], ARelease: [30, 1800], ObRelease: [30, 1500], ProdRelease: [20, 900], MsRelease: [20, 900], OrgRelease: [20, 900],
  ProdDecay: [120, 3000], ADecay: [80, 4000], MsDecay: [80, 3000], ObDecay: [80, 4000], OrgDecay: [200, 6000],
  ModDepth: [0, 60], Spring: [0, 45], Timbre: [0, 85], TimbreEnv: [0, 60], ChorusRate: [0.1, 1.6], ProdSweep: [0, 60], APwmRate: [0.1, 4],
};
const DETUNED = /Interval$/;

const amountOf = (a) => AMT[a] ?? AMT.some;
/** A number moved within [lo, hi]; one already outside stays the furthest out it goes. */
function moved(v, kind, lo, hi, amt, rng) {
  const from = Math.min(lo, v);
  const to = Math.max(hi, v);
  return seedValue(v, { kind, min: from, max: to }, amt, rng);
}

/** The synths' sounds: each one's current engine's controls. */
function diceSynths(s, out, amount, rng) {
  const amt = amountOf(amount);
  for (const m of SYNTHS) {
    const engine = s[synKey(m, 'Engine')];
    const group = ENGINE_GROUP[engine];
    for (const row of SYN_ROWS) {
      if (row.group !== group && row.group !== 'all') continue;
      if (row.only && !row.only.includes(engine)) continue;
      for (const c of row.controls) {
        if (LEAVE.test(c.k) || (c.only && !c.only.includes(engine))) continue;
        const key = synKey(m, c.k);
        const v = s[key];
        if (v === undefined || v === null) continue;
        if (DETUNED.test(c.k)) { if (amount !== 'little' && rng() < amt) out[key] = pick(rng, ['-12', '0', '0', '7', '12']); continue; }
        if (c.kind === 'select') {
          if (amount === 'little' || (c.k === 'ModType' && amount !== 'lots')) continue;
          out[key] = seedValue(v, c, amt, rng);
        } else if (c.kind === 'range' || c.kind === 'log') {
          const [lo, hi] = WITHIN[c.k] || [c.min ?? 60, c.max ?? 12000];
          out[key] = moved(v, c.kind, lo, hi, amt, rng);
          if (c.kind === 'range' && (c.step ?? 1) >= 1) out[key] = Math.round(out[key]);
        }
      }
    }
  }
}

const OFFSETS = [0, 0, 12, 12, 7, 7, 5, -12, -5]; // octaves, 5ths and 4ths: right over any chord
function diceArp(s, out, amount, rng) {
  const length = amount === 'little' ? s.length : pick(rng, [3, 4, 4, 5, 6, s.length]);
  const chance = { little: 0.3, some: 0.7, lots: 1 }[amount] ?? 0.7;
  out.length = length;
  out.steps = s.steps.map((st, i) => (rng() < chance
    ? { ...st, offset: i === 0 ? 0 : pick(rng, OFFSETS), volume: i === 0 ? 100 : 55 + Math.round(rng() * 45), on: i === 0 || rng() > 0.15 } : { ...st }));
  out.ploHand = null;
  if (MODES.includes(s.mode)) {
    if (amount !== 'little' || rng() < 0.3) out.mode = pick(rng, ['up', 'down', 'updown', 'downup', 'random']);
    if (amount !== 'little') { out.rate = pick(rng, ['1/8', '1/16', '1/16', '1/16', '1/8T', '1/16T', s.rate]); out.octaves = pick(rng, [1, 1, 2, 2, 3]); }
  } else {
    for (const k of ['soloSpace', 'soloBebop', 'soloRhythm']) if (typeof s[k] === 'number') out[k] = Math.round(moved(s[k], 'range', 5, 80, amountOf(amount), rng));
  }
  out.gate = Math.round(moved(s.gate, 'range', 25, 95, amountOf(amount), rng));
  if (s.osc2Mode === 'line') { if (amount !== 'little') { out.osc2BassStyle = pick(rng, ['walk', 'two', 'bossa', 'roots']); out.osc2BassRate = 'auto'; } }
  else if (amount !== 'little') out.osc2Mode = pick(rng, ['same', 'invert']);
}
function diceChords(s, out, amount, rng) {
  if (amount !== 'little') { out.chordRate = pick(rng, ['1/8', '1/8', '1/16', '1/4', s.chordRate]); out.chordSteps = pick(rng, [8, 8, 16, 16, 12]); }
  const steps = out.chordSteps ?? s.chordSteps;
  out.chordHits = Math.max(1, Math.min(steps, amount === 'little' ? s.chordHits + pick(rng, [-1, 0, 1]) : 2 + Math.floor(rng() * steps * 0.45)));
  out.chordRotate = Math.floor(rng() * Math.min(steps, 8));
  out.chordGate = Math.round(moved(s.chordGate, 'range', 30, 95, amountOf(amount), rng));
}
/** New chords in the same key, with the same rhythm of changes (A little leaves them alone). */
function diceProg(s, out, amount, rng) {
  if (!s.progOn || amount === 'little') return;
  const slots = s.progression.slice(0, s.progLength);
  if (!slots.some((x) => x.type !== 'rest')) return;
  if (slots.length > 8) return; // a whole tune (an iReal chart): it stays the tune
  const { progression, progLength, progNegative, progNegativeFrom, progNegativeTonic } = progOf({}, composeChords(slots, 'A', { rng }));
  Object.assign(out, { progression, progLength, progNegative, progNegativeFrom, progNegativeTonic, progSong: '' });
}
function diceDrums(s, out, amount, rng, kit) {
  if (!kit) return;
  const triplet = s.drumFeel === 'triplet';
  // Another of the kit's own rhythms (with the same feel and in 4/4), or yours varied.
  const others = Object.entries(kit.presets).filter(([name, p]) => name !== s.drumPreset && !p.lens && (p.feel === 'triplet') === triplet);
  let rows = s.drumRows;
  let conds = s.drumConds || {};
  let preset = 'custom';
  if (amount !== 'little' && others.length && rng() < (amount === 'lots' ? 0.8 : 0.5)) {
    const [name, p] = pick(rng, others);
    rows = parsePattern(p, kit.voices);
    conds = presetConds(p);
    preset = name;
    out.drumLens = Object.fromEntries(kit.voices.map((v) => [v.id, DRUM_STEPS]));
    out.drumConds = conds;
  }
  const vary = { little: 1, some: 1.4, lots: 2 }[amount] ?? 1;
  const next = evolveDrums(rows, vary, rng, conds);
  out.drumRows = next;
  out.drumPreset = preset !== 'custom' && JSON.stringify(next) === JSON.stringify(rows) ? preset : 'custom';
  if (amount !== 'little') { out.drumEvolve = pick(rng, [0, 10, 20, 30]); out.drumFillEvery = pick(rng, [0, 4, 8]); }
}
function diceBreak(s, out, amount, rng, slices) {
  const n = Array.isArray(slices) ? slices.length : slices;
  if (!s.breakOn || !n || !Array.isArray(s.breakPattern) || !s.breakPattern.some(isFilled)) return;
  if (amount === 'lots') out.breakPattern = keepTracks(randomize(s.breakPattern.length, slices, rng), s.breakPattern);
  else out.breakPattern = s.breakPattern.map((r, i) => (i ? evolveBreakRow(r, amount === 'little' ? 0.4 : 1, rng, slices, { rolls: 'fast' }) : { ...r }));
}
const MONO = {
  monoSaw: ['range', 20, 100], monoPulse: ['range', 0, 90], monoSub: ['range', 20, 90], monoWidth: ['range', 15, 85], monoPwm: ['range', 0, 60],
  monoCutoff: ['log', 180, 2500], monoRes: ['range', -3, 12], monoEnv: ['range', 15, 80], monoDecay: ['log', 80, 1500], monoSustain: ['range', 0, 80],
  monoRelease: ['log', 15, 500], monoLfoFilter: ['range', 0, 35], monoGate: ['range', 35, 95],
};
function diceMono(s, out, amount, rng) {
  for (const [k, [kind, lo, hi]] of Object.entries(MONO)) if (typeof s[k] === 'number') out[k] = moved(s[k], kind, lo, hi, amountOf(amount), rng);
  const seq = s.monoSeq || [];
  const notes = seq.filter((x) => x.n !== null).map((x) => x.n);
  if (!notes.length) return;
  // Its own notes in another order and rhythm (so it stays in the key it's in), the first where it was.
  const chance = { little: 0.2, some: 0.5, lots: 0.85 }[amount] ?? 0.5;
  out.monoSeq = seq.map((x, i) => {
    if (i === 0 || rng() > chance) return { ...x };
    const r = rng();
    return r < 0.62 ? { n: pick(rng, notes), t: rng() < 0.2 } : r < 0.8 ? { n: null, t: true } : { n: null, t: false };
  });
}
function diceEffects(s, out, amount, rng) {
  const amt = amountOf(amount);
  for (const [k, v] of Object.entries(s)) {
    if (typeof v !== 'number') continue;
    const m = /^(delay|reverb)Send(Syn\d|Image)$/.exec(k); // (the drums, break and bass keep theirs)
    if (m && (v > 0 || (amount === 'lots' && rng() < 0.3))) out[k] = Math.round(moved(v, 'range', 0, m[1] === 'delay' ? 50 : 60, amt, rng));
  }
  if (amount !== 'little') { out.delayTime = pick(rng, ['1/8', '1/8D', '1/8D', '1/4', '1/4D', '1/16D']); out.reverbCharacter = pick(rng, ['bright', 'normal', 'normal', 'dark']); }
  out.delayFeedback = Math.round(moved(s.delayFeedback, 'range', 10, 60, amt, rng));
  out.delayTone = Math.round(moved(s.delayTone, 'log', 1200, 9000, amt, rng));
  out.reverbSize = Math.round(moved(s.reverbSize, 'log', 700, 5000, amt, rng));
  for (const [k, v] of Object.entries(s.mixPan || {})) {
    if (/^s\d$/.test(k)) (out.mixPan ??= { ...s.mixPan })[k] = Math.round(moved(v, 'range', -60, 60, amt * 0.5, rng));
  }
}

/**
 * A throw: the settings that change ({key: value}), from `s` (the settings now; not modified).
 * `amount`: 'little' (the same piece, nudged: no new chords, waves or rhythms), 'some' or 'lots'.
 * `kit`: the drum kit ({voices, presets}); `slices`: the break's slices to use (a count or a list).
 */
export function throwDice(s, { amount = 'some', rng = Math.random, kit = null, slices = 0 } = {}) {
  const out = {};
  diceSynths(s, out, amount, rng);
  diceArp(s, out, amount, rng);
  diceChords(s, out, amount, rng);
  diceProg(s, out, amount, rng);
  diceDrums(s, out, amount, rng, kit);
  diceBreak(s, out, amount, rng, slices);
  diceMono(s, out, amount, rng);
  diceEffects(s, out, amount, rng);
  for (const [k, v] of Object.entries(out)) if (v === undefined || JSON.stringify(v) === JSON.stringify(s[k])) delete out[k];
  return out;
}

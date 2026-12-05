// Live rolls: the tracker's rolls played by hand. Hold a rate (8ths … 64ths) and the break
// repeats the slice where the roll began, in time; hold modifiers with it and the roll turns
// as the tracker's roll types and effects do (volume down or up, pitch down or up, random
// notes, reverse, a throw into an effect), or Cut silences the break while it's held. Let go
// and the pattern carries on. Pure, so it's tested on its own (test/liveroll.test.js); the
// app feeds it presses and asks it, step by step, what to play.

/** Every role a roll pad can have: a rate (hits per 8th note, as the tracker's R) or a modifier. */
export const ROLL_ROLES = [
  { id: 'r1', label: '8ths', rate: 1 },
  { id: 'r2', label: '16ths', rate: 2 },
  { id: 'r3', label: '16T', rate: 3, title: '16th triplets' },
  { id: 'r4', label: '32nds', rate: 4 },
  { id: 'r8', label: '64ths', rate: 8 },
  { id: 'Rv', label: 'Vol ↓', title: 'Volume down: each hit quieter (the Rv roll)' },
  { id: 'RV', label: 'Vol ↑', title: 'Volume up: from quiet, each hit louder (the RV roll)' },
  { id: 'Rn', label: 'Pitch ↓', title: 'Pitch down: a semitone lower each hit (the Rn roll)' },
  { id: 'RN', label: 'Pitch ↑', title: 'Pitch up: a semitone higher each hit (the RN roll)' },
  { id: 'RR', label: 'Random', title: 'Random notes: each hit up to an octave either way (the RR roll)' },
  { id: 'rev', label: 'Reverse', title: 'Backwards: the roll (or, without one, the pattern) plays reversed' },
  { id: 'cut', label: 'Cut', title: 'Silence the break while held (with a roll held too, the roll is silenced)' },
  { id: 'dly', label: 'Delay', title: 'Throw into the Delay while held' },
  { id: 'rvb', label: 'Reverb', title: 'Throw into the Reverb while held' },
  { id: 'hrm', label: 'Harm', title: 'Throw into the Harmonizer while held' },
];
export const ROLE = Object.fromEntries(ROLL_ROLES.map((r) => [r.id, r]));
export const THROWS = { dly: 'delay', rvb: 'reverb', hrm: 'harm' };

/**
 * Which note does what (MIDI notes on the Breakbeat's channel; the on-screen pads use the same
 * notes, pad 1 = 36). The two top rows of an MPC's 16 pads (pads 9–16, notes 44–51): the rates
 * on pads 9–12, the most-used modifiers on 13–16. The rest can be learnt onto any note.
 */
export const DEFAULT_ROLL_NOTES = { r1: 44, r2: 45, r3: 46, r4: 47, rev: 48, Rn: 49, RN: 50, Rv: 51 };

/** The held roles: rates in the order pressed (the newest one plays), modifiers as a set. */
export class LiveRoll {
  constructor() {
    this.rates = []; // role ids, oldest first
    this.mods = new Set();
  }

  press(id) {
    const r = ROLE[id];
    if (!r) return;
    if (r.rate) { this.rates = this.rates.filter((x) => x !== id); this.rates.push(id); } else this.mods.add(id);
  }

  release(id) {
    this.rates = this.rates.filter((x) => x !== id);
    this.mods.delete(id);
  }

  releaseAll() { this.rates = []; this.mods.clear(); }

  /** The rate playing (hits per 8th note), 0 if none is held. */
  rate() { return this.rates.length ? ROLE[this.rates[this.rates.length - 1]].rate : 0; }

  held(id) { return this.rates.includes(id) || this.mods.has(id); }
}

/** The tracker's roll type for the modifiers held (one per row: random, then pitch, then volume). */
export function rollTypeOf(mods) {
  if (mods.has('RR')) return 'RR';
  if (mods.has('Rn') !== mods.has('RN')) return mods.has('Rn') ? 'Rn' : 'RN';
  if (mods.has('Rv') !== mods.has('RV')) return mods.has('Rv') ? 'Rv' : 'RV';
  return 'R';
}

/** The tracker's FX column for the modifiers held: Reverse, else the first throw. */
export function rollFxOf(mods) {
  if (mods.has('rev')) return 'rev';
  for (const id of Object.keys(THROWS)) if (mods.has(id)) return id;
  return '';
}

/**
 * The hits of a held roll within one step (a 16th of `stepDur` seconds): [{at, gain, pitch,
 * reverse, send}]. `run` is the roll so far: {rate, k (steps since this rate began), n (hits so
 * far)}; it moves on a step. The hits stay in time from where the rate began, so an 8th-note
 * roll hits every other step. A volume or pitch modifier ramps from the hit it was pressed on
 * (pressed mid-roll, pitch up starts from the roll's own pitch, not where the count has got to).
 */
export function rollStep(run, stepDur, mods, rng = Math.random) {
  const every = 2 / run.rate; // in steps
  const out = [];
  const first = Math.ceil(run.k / every - 1e-9) + 0; // (+ 0: never −0)
  // Where each ramp began: its first hit (forgotten when it's let go, so it starts again).
  run.since ||= {};
  for (const id of ['Rv', 'RV', 'Rn', 'RN', 'RR']) {
    if (!mods.has(id)) delete run.since[id];
    else if (run.since[id] === undefined) run.since[id] = run.n;
  }
  for (let j = first; j * every < run.k + 1 - 1e-9; j++) {
    const n = run.n++;
    const from = (id) => n - run.since[id]; // hits since that modifier came in
    let gain = 1;
    let pitch = 0;
    const down = mods.has('Rv') && !mods.has('RV');
    const up = mods.has('RV') && !mods.has('Rv');
    if (down) gain = Math.max(0.05, Math.pow(0.85, from('Rv')));
    if (up) gain = Math.min(1, 0.15 + 0.12 * from('RV'));
    if (mods.has('RR')) pitch = from('RR') > 0 ? Math.round(rng() * 24) - 12 : 0;
    else if (mods.has('Rn') && !mods.has('RN')) pitch = -from('Rn');
    else if (mods.has('RN') && !mods.has('Rn')) pitch = from('RN');
    pitch = Math.max(-24, Math.min(24, pitch)) || 0; // (not −0)
    const send = Object.keys(THROWS).find((id) => mods.has(id));
    out.push({ at: (j * every - run.k) * stepDur, gain, pitch, reverse: mods.has('rev'), send: send ? THROWS[send] : null });
  }
  run.k += 1;
  return out;
}

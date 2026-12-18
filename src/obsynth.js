// OB Brass: a synth engine in the manner of an early-80s 8-voice poly (the OB-8 and its kin) on
// its classic mellow brass patch. Per voice: two sawtooths a few cents apart (and a quiet sub),
// a little hot into the filter as the OB's mixer drives it, then its filter: 2-pole (12 dB/oct,
// the open, brassy OB sound) or 4-pole (24 dB/oct, rounder and darker), as the OB-8's switch, with
// Cutoff, Resonance, envelope amount and keyboard tracking. The filter envelope swells open a
// little behind the amp ("the blat"), decays to its Sustain and closes on release. A small pitch scoop on the attack and a slow, delayed vibrato make it breathe;
// each voice drifts a few cents of its own, as the analog voice cards do.
// The envelope maths is pure (unit-tested); the voice is Web Audio.

import { planEnvelope } from './envplan.js?v=518';

const mtof = (n) => 440 * Math.pow(2, (n - 69) / 12);

export const obDefaults = { obBrass: 55, obSwell: 140, obWarmth: 40, obDetune: 7 };

/**
 * The OB-8's eight voices, each with its own pan knob: where voice 1…8 sits (−1 left … 1 right)
 * at full width. Every position from hard left to hard right is used, and the voices are taken in
 * turn (as the OB-8 assigns them), each on the other side from the last, so a chord fans out
 * across the stereo field and a line moves about in it.
 */
export const OB_PANS = [-1, 5 / 7, -3 / 7, 1 / 7, -1 / 7, 3 / 7, -5 / 7, 1];
/** Voice `slot`'s pan at `width` (0 = all in the middle, 1 = the full spread). */
export const obPan = (slot, width = 1) => OB_PANS[((slot % 8) + 8) % 8] * Math.max(0, Math.min(1, width));

/** The older Warmth (0..1) as a Cutoff (Hz at middle C), so older sounds keep their colour. */
export const cutoffFromWarmth = (w) => Math.round(120 + 261.6 * (0.8 + 2.2 * w));

/**
 * The filter's three cutoffs (Hz) for a note: where it starts and ends (`base`), how far the
 * swell opens it (`peak`) and where it settles while held (`sustain`).
 * cutoff: Hz at middle C; track 0..1: how far it follows the keyboard (1: an octave per octave);
 * brass 0..1: the envelope amount (up to 5 octaves, mellow → a bright blat); fsustain 0..1: where
 * the envelope settles; vel 0..1: harder notes open further, as on the real thing's velocity-to-filter.
 */
export function obCutoffs(note, { cutoff = 560, track = 0.5, brass = 0.55, fsustain = 0.38, vel = 0.8, nyquist = 20000 } = {}) {
  const top = nyquist * 0.9;
  const clamp = (hz) => Math.min(top, Math.max(20, hz));
  const base = clamp(cutoff * Math.pow(2, (track * (note - 60)) / 12));
  const octaves = brass * 5 * (0.45 + 0.55 * vel);
  return { base, peak: clamp(base * Math.pow(2, octaves)), sustain: clamp(base * Math.pow(2, octaves * fsustain)) };
}

/** The envelope times (s): the filter opens over the swell, the amp a little sooner; it decays over `fdecay`. */
export function obTimes(swell = 0.14, fdecay = null) {
  const s = Math.max(0.005, swell);
  return { ampAttack: Math.max(0.004, s * 0.45), filterAttack: s, filterDecay: fdecay ?? 0.35 + s * 2.5 };
}

/** The filter stages: 2-pole one gentle state-variable-like stage; 4-pole two, the second carrying the resonance. */
export function obStages(poles = 2, res = 0.15) {
  const r = Math.max(0, Math.min(1, res));
  // (Web Audio's low-pass Q is the peak in dB: below about −3 dB there's none, so 0 is truly unresonant.)
  return poles === 4 ? [-4, -4 + r * 18] : [-4 + r * 16];
}

let driveCurve = null;
/** The OB's mixer driving the filter a little: a soft saturation. */
function drive() {
  if (!driveCurve) {
    driveCurve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = (i / 1023) * 2 - 1; driveCurve[i] = Math.tanh(1.6 * x) / Math.tanh(1.6); }
  }
  return driveCurve;
}

/**
 * Start a voice. opts: {out, level, the filter's cutoff (Hz at middle C), res 0..1, poles 2 | 4,
 * track 0..1, brass (envelope amount 0..1), fdecay (s), fsustain 0..1; detune (cents between the
 * saws), swell (s), attack (s, an amp attack overriding the swell's, e.g. a pad's), decay (s) and
 * sustainLevel (0..1): the amp's fall from the top to where a held note stays, release (s),
 * spread (0 = pure, no detune or drift); atFilter, atVib, atLevel (0..1, poly aftertouch: how far pressing in
 * opens the filter (up to 2 octaves), adds vibrato (up to 40 cents) and lifts the level (up to +6 dB)); warmth (0..1, older settings: the cutoff when none is given)}. `voices` (a Set) holds every running source so a panic can stop it.
 * Returns {release(t), pressure(p, t), follow(semitones, scale, t, glide)} like the other chord voices.
 */
export function obVoice(ctx, voices, note, velocity, time, {
  out, level = 1, brass = 0.55, warmth = 0.4, cutoff = null, res = 0.15, poles = 2, track = 0.5, fdecay = null, fsustain = 0.38,
  detune = 7, swell = 0.14, attack = null, ampAttack = null, decay = 0.6, sustainLevel = 1, release = 0.35, spread = 1, pan = 0,
  atFilter = 0.75, atVib = 0, atLevel = 0.25,
} = {}) {
  const t0 = Math.max(time, ctx.currentTime);
  const vel = Math.max(0, Math.min(1, velocity / 127));
  const f = mtof(note);
  let { base, peak, sustain } = obCutoffs(note, {
    cutoff: cutoff ?? cutoffFromWarmth(warmth), track, brass, fsustain, vel, nyquist: ctx.sampleRate / 2,
  });
  // The times, worked out again when the controls move. The amp's attack: its own (ampAttack),
  // else a little sooner than the swell; a pad's slower one wins. The filter's attack is its own.
  let filterAttack;
  let filterDecay;
  let aAtk;
  let fAtk;
  const time$ = () => {
    const times = obTimes(swell, fdecay);
    ({ filterAttack, filterDecay } = times);
    const amp0 = ampAttack == null ? times.ampAttack : Math.max(0.002, ampAttack);
    aAtk = attack == null ? amp0 : Math.max(amp0, attack);
    fAtk = filterAttack;
  };
  time$();

  // The filter: one 12 dB stage (2-pole) or two (4-pole), moved together.
  const stages = obStages(Number(poles) === 4 ? 4 : 2, res).map((q) => {
    const b = ctx.createBiquadFilter();
    b.type = 'lowpass';
    b.Q.value = q;
    return b;
  });
  for (let i = 1; i < stages.length; i++) stages[i - 1].connect(stages[i]);
  const filter = stages[0];
  const last = stages[stages.length - 1];
  const each = (fn) => { for (const b of stages) fn(b); };
  const shaper = ctx.createWaveShaper(); // the mixer driving the filter
  shaper.curve = drive();
  shaper.connect(filter);
  const amp = ctx.createGain();
  const press = ctx.createGain(); // aftertouch: a little louder
  const trim = ctx.createGain(); // follow: the sequencer step's level
  // Resonance takes a little level, as a real filter's does: made up so a resonant patch isn't quieter.
  amp.gain.value = 0;
  // This voice's own pan knob (left to right), as on the OB-8.
  let tail = trim;
  if (pan && ctx.createStereoPanner) {
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    trim.connect(panner);
    tail = panner;
  }
  last.connect(amp).connect(press).connect(trim);
  tail.connect(out);

  const bend = ctx.createConstantSource(); // cents on both saws: follow, scoop
  bend.offset.value = 0;
  const sources = [bend];
  const drift = () => (Math.random() * 2 - 1) * 3 * spread; // each voice card a little off
  const half = (detune * spread) / 2;
  const mix = ctx.createGain();
  mix.gain.value = 0.5;
  mix.connect(shaper);
  const saws = [];
  for (const [side, dr] of [[-1, drift()], [1, drift()]]) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = f;
    o.detune.value = side * half + dr;
    bend.connect(o.detune);
    o.connect(mix);
    sources.push(o);
    saws.push({ o, side, dr });
  }
  // A sub-octave square, quiet: the body the OB's brass has under it.
  const sub = ctx.createOscillator();
  sub.type = 'square';
  sub.frequency.value = f / 2;
  bend.connect(sub.detune);
  const subGain = ctx.createGain();
  subGain.gain.value = 0.12;
  sub.connect(subGain).connect(shaper);
  sources.push(sub);

  // The scoop: the pitch slides up into the note, as a player's lips do.
  const scoop = ctx.createConstantSource();
  scoop.offset.setValueAtTime(-18 * spread * (0.5 + vel), t0);
  scoop.offset.setTargetAtTime(0, t0, 0.025 + filterAttack * 0.15);
  for (const o of sources) if (o.detune) scoop.connect(o.detune);
  sources.push(scoop);
  // Vibrato, easing in after the swell.
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 5.2;
  const vib = ctx.createGain();
  vib.gain.setValueAtTime(0, t0);
  vib.gain.setTargetAtTime(6 * spread, t0 + filterAttack + 0.5, 0.6);
  lfo.connect(vib);
  const atVibGain = ctx.createGain(); // aftertouch: vibrato pressed in (this key's own)
  atVibGain.gain.value = 0;
  lfo.connect(atVibGain);
  for (const o of sources) if (o.detune) { vib.connect(o.detune); atVibGain.connect(o.detune); }
  sources.push(lfo);

  // The envelopes, planned from the start and again whenever a control moves: the filter from
  // its base swells to the peak and settles to its sustain; the amp swells to full and falls over
  // its Decay to its Sustain (at 100%, it holds: the brass); let go, both close over the Release.
  const top = 0.19 * level * (0.55 + 0.45 * vel); // (with the drive, about as loud as before it)
  let off = null;
  let end = Infinity;
  const plan = (from) => {
    const r = Math.max(0.02, release);
    const held = top * Math.max(0, Math.min(1, sustainLevel));
    planEnvelope(amp.gain, from, { t0, start: 0, attackEnd: t0 + aAtk, peak: top, attackShape: 'linear', sustain: held, decayTau: Math.max(0.005, decay / 3), off, floor: 0, releaseTau: r / 4 });
    each((b) => planEnvelope(b.frequency, from, {
      t0, start: base, attackEnd: t0 + fAtk, peak, attackShape: 'linear', sustain, decayTau: filterDecay / 3, off, floor: base, releaseTau: r / 3,
    }));
    if (off !== null) {
      end = Math.max(off, from) + r * 1.6 + 0.05;
      for (const src of sources) { try { src.stop(end); } catch { /* stopped */ } }
    }
  };
  plan(t0);

  for (const src of sources) {
    src.start(t0);
    const voice = { osc: src, amp };
    voices?.add(voice);
    src.onended = () => { voices?.delete(voice); if (src === sources[0]) { try { trim.disconnect(); tail.disconnect(); } catch { /* gone */ } } };
  }
  let released = false;
  let pressCents = 0;
  let pressNow = 0; // this key's aftertouch, 0..1
  let followCents = 0;
  /** This key's pressure, by the Aftertouch row's amounts. */
  const applyPress = (at, tau) => {
    pressCents = pressNow * atFilter * 2400;
    filterDetune(at, tau);
    press.gain.setTargetAtTime(1 + pressNow * atLevel, at, tau);
    atVibGain.gain.setTargetAtTime(pressNow * atVib * 40, at, tau);
  };
  const filterDetune = (at, tau) => each((b) => b.detune.setTargetAtTime(pressCents + followCents, at, tau));
  const handle = {
    get end() { return end; },
    /**
     * The controls moved while the note sounds (any of obOpts: the filter's Cutoff, Resonance,
     * Env, Key track, Attack (swell), Decay and Sustain; the amp's Attack and Release; Detune):
     * it follows from now, mid-swell or settled, without restarting.
     */
    update: (o, t = ctx.currentTime) => {
      const now = Math.max(t, ctx.currentTime);
      if (now >= end) return;
      if (o.cutoff !== undefined) cutoff = o.cutoff;
      if (o.track !== undefined) track = o.track;
      if (o.brass !== undefined) brass = o.brass;
      if (o.fsustain !== undefined) fsustain = o.fsustain;
      ({ base, peak, sustain } = obCutoffs(note, { cutoff: cutoff ?? cutoffFromWarmth(warmth), track, brass, fsustain, vel, nyquist: ctx.sampleRate / 2 }));
      if (o.res !== undefined) {
        const qs = obStages(Number(poles) === 4 ? 4 : 2, o.res);
        stages.forEach((b, i) => b.Q.setTargetAtTime(qs[i] ?? qs[0], now, 0.02));
      }
      if (o.swell !== undefined) swell = o.swell;
      if (o.fdecay !== undefined) fdecay = o.fdecay;
      if (o.atFilter !== undefined || o.atVib !== undefined || o.atLevel !== undefined) {
        ({ atFilter = atFilter, atVib = atVib, atLevel = atLevel } = o);
        if (pressNow) applyPress(now, 0.03);
      }
      if (o.ampAttack !== undefined) ampAttack = o.ampAttack;
      if (o.attack !== undefined) attack = o.attack; // a pad's swell
      if (o.release !== undefined) release = o.release;
      if (o.decay !== undefined) decay = o.decay;
      if (o.sustainLevel !== undefined) sustainLevel = o.sustainLevel;
      if (o.detune !== undefined) {
        detune = o.detune;
        for (const { o: osc, side, dr } of saws) osc.detune.setTargetAtTime(side * (detune * spread) / 2 + dr, now, 0.02);
      }
      time$();
      plan(now);
    },
    /** (Older name, for the filter settings alone.) */
    setOb: (o, t) => handle.update(o, t),
    release: (t) => {
      if (released) return;
      released = true;
      off = Math.max(t, t0);
      plan(ctx.currentTime);
    },
    /** Poly aftertouch 0..1 on this note's key: its filter opens, it gains vibrato and gets louder (the Aftertouch row). */
    pressure: (p, t) => {
      pressNow = Math.max(0, Math.min(1, p));
      applyPress(Math.max(t, ctx.currentTime), 0.03);
    },
    follow: (semitones, scale, t, glide = 0.03) => {
      if (released) return;
      const at = Math.max(t, ctx.currentTime);
      const tau = Math.max(0.002, glide / 3);
      bend.offset.setTargetAtTime(semitones * 100, at, tau);
      followCents = semitones * 50; // the filter half tracks the pitch
      filterDetune(at, tau);
      trim.gain.setTargetAtTime(scale, at, Math.max(0.004, tau));
    },
  };
  return handle;
}

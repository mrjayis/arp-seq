// OB Brass: a synth engine in the manner of an early-80s 8-voice poly (the OB-8 and its kin) on
// its classic mellow brass patch. Per voice: two sawtooths a few cents apart (and a quiet sub),
// a little hot into the filter as the OB's mixer drives it, then its filter: 2-pole (12 dB/oct,
// the open, brassy OB sound) or 4-pole (24 dB/oct, rounder and darker), as the OB-8's switch, with
// Cutoff, Resonance, envelope amount and keyboard tracking. The filter envelope swells open a
// little behind the amp ("the blat"), decays to its Sustain and closes on release. A small pitch scoop on the attack and a slow, delayed vibrato make it breathe;
// each voice drifts a few cents of its own, as the analog voice cards do.
// The envelope maths is pure (unit-tested); the voice is Web Audio.

const mtof = (n) => 440 * Math.pow(2, (n - 69) / 12);

export const obDefaults = { obBrass: 55, obSwell: 140, obWarmth: 40, obDetune: 7 };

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
 * saws), swell (s), attack (s, an amp attack overriding the swell's, e.g. a pad's), release (s),
 * spread (0 = pure, no detune or drift); warmth (0..1, older settings: the cutoff when none is given)}. `voices` (a Set) holds every running source so a panic can stop it.
 * Returns {release(t), pressure(p, t), follow(semitones, scale, t, glide)} like the other chord voices.
 */
export function obVoice(ctx, voices, note, velocity, time, {
  out, level = 1, brass = 0.55, warmth = 0.4, cutoff = null, res = 0.15, poles = 2, track = 0.5, fdecay = null, fsustain = 0.38,
  detune = 7, swell = 0.14, attack = null, ampAttack = null, release = 0.35, spread = 1,
} = {}) {
  const t0 = Math.max(time, ctx.currentTime);
  const vel = Math.max(0, Math.min(1, velocity / 127));
  const f = mtof(note);
  let { base, peak, sustain } = obCutoffs(note, {
    cutoff: cutoff ?? cutoffFromWarmth(warmth), track, brass, fsustain, vel, nyquist: ctx.sampleRate / 2,
  });
  const times = obTimes(swell, fdecay);
  const { filterAttack, filterDecay } = times;
  // The amp's attack: its own (ampAttack), else a little sooner than the swell; a pad's slower one
  // wins. The filter's attack is always its own.
  const amp0 = ampAttack == null ? times.ampAttack : Math.max(0.002, ampAttack);
  const aAtk = attack == null ? amp0 : Math.max(amp0, attack);
  const fAtk = filterAttack;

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
  last.connect(amp).connect(press).connect(trim).connect(out);

  const bend = ctx.createConstantSource(); // cents on both saws: follow, scoop
  bend.offset.value = 0;
  const sources = [bend];
  const drift = () => (Math.random() * 2 - 1) * 3 * spread; // each voice card a little off
  const half = (detune * spread) / 2;
  const mix = ctx.createGain();
  mix.gain.value = 0.5;
  mix.connect(shaper);
  for (const cents of [-half + drift(), half + drift()]) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = f;
    o.detune.value = cents;
    bend.connect(o.detune);
    o.connect(mix);
    sources.push(o);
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
  for (const o of sources) if (o.detune) vib.connect(o.detune);
  sources.push(lfo);

  // Filter envelope: from base, swell to the peak, settle to sustain.
  each((b) => {
    b.frequency.setValueAtTime(base, t0);
    b.frequency.linearRampToValueAtTime(peak, t0 + fAtk);
    b.frequency.setTargetAtTime(sustain, t0 + fAtk, filterDecay / 3);
  });
  // Amp: a quick-ish swell to full, held (the brass sustains).
  const top = 0.19 * level * (0.55 + 0.45 * vel); // (with the drive, about as loud as before it)
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(top, t0 + aAtk);

  for (const src of sources) {
    src.start(t0);
    const voice = { osc: src, amp };
    voices?.add(voice);
    src.onended = () => { voices?.delete(voice); if (src === sources[0]) { try { trim.disconnect(); } catch { /* gone */ } } };
  }
  let released = false;
  let pressCents = 0;
  let followCents = 0;
  const filterDetune = (at, tau) => each((b) => b.detune.setTargetAtTime(pressCents + followCents, at, tau));
  return {
    /**
     * The filter's settings changed while the note is held (Cutoff, Resonance, Env, Key track,
     * Sustain): it moves to them, mid-swell or settled, without restarting.
     */
    setOb: (o, t) => {
      if (released) return;
      const at = Math.max(t, ctx.currentTime);
      ({ base, peak, sustain } = obCutoffs(note, {
        cutoff: o.cutoff, track: o.track, brass: o.brass, fsustain: o.fsustain, vel, nyquist: ctx.sampleRate / 2,
      }));
      const qs = obStages(Number(poles) === 4 ? 4 : 2, o.res);
      stages.forEach((b, i) => b.Q.setTargetAtTime(qs[i] ?? qs[0], at, 0.02));
      const top = t0 + fAtk;
      each((b) => {
        b.frequency.cancelAndHoldAtTime(at);
        if (at < top) { b.frequency.linearRampToValueAtTime(peak, top); b.frequency.setTargetAtTime(sustain, top, filterDecay / 3); }
        else b.frequency.setTargetAtTime(sustain, at, 0.03);
      });
    },
    release: (t) => {
      if (released) return;
      released = true;
      const at = Math.max(t, ctx.currentTime);
      const r = Math.max(0.02, release);
      amp.gain.cancelAndHoldAtTime(at);
      amp.gain.setTargetAtTime(0, at, r / 4);
      each((b) => {
        b.frequency.cancelAndHoldAtTime(at);
        b.frequency.setTargetAtTime(base, at, r / 3); // closes as it fades, as the brass does
      });
      for (const src of sources) { try { src.stop(at + r * 1.6 + 0.05); } catch { /* stopped */ } }
    },
    /** Aftertouch 0..1: the filter opens up to an octave and a half, and a little louder. */
    pressure: (p, t) => {
      const at = Math.max(t, ctx.currentTime);
      pressCents = p * 1800;
      filterDetune(at, 0.03);
      press.gain.setTargetAtTime(1 + p * 0.25, at, 0.03);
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
}

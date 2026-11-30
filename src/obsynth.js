// OB Brass: a chord-synth sound in the manner of an early-80s 8-voice poly (the OB-8 and its
// kin) on its classic mellow brass patch. Per voice: two sawtooths a few cents apart, a 2-pole
// (12 dB/oct) state-variable-style low-pass with little resonance, and a filter envelope that
// swells open a little behind the amp ("the blat"), settles back to a warm sustain and closes
// on release. A small pitch scoop on the attack and a slow, delayed vibrato make it breathe;
// each voice drifts a few cents of its own, as the analog voice cards do.
// The envelope maths is pure (unit-tested); the voice is Web Audio.

const mtof = (n) => 440 * Math.pow(2, (n - 69) / 12);

export const obDefaults = { obBrass: 55, obSwell: 140, obWarmth: 40, obDetune: 7 };

/**
 * The filter's three cutoffs (Hz) for a note: where it starts and ends (`base`), how far the
 * swell opens it (`peak`) and where it settles while held (`sustain`).
 * brass 0..1: envelope amount (mellow → bright); warmth 0..1: the base cutoff (dark → open);
 * vel 0..1: harder notes open further, as on the real thing's velocity-to-filter.
 */
export function obCutoffs(note, { brass = 0.55, warmth = 0.4, vel = 0.8, nyquist = 20000 } = {}) {
  const f = mtof(note);
  const cap = nyquist * 0.9;
  // Key tracking about half: low notes stay round, high ones don't go dull.
  const base = Math.min(cap, 120 + f * (0.8 + 2.2 * warmth));
  const span = (600 + f * 6) * (0.15 + 1.6 * brass) * (0.45 + 0.55 * vel);
  const peak = Math.min(cap, base + span);
  const sustain = base + (peak - base) * 0.38;
  return { base, peak, sustain };
}

/** The envelope times (s) for a swell `swell` (s): the filter opens over it, the amp a little sooner. */
export function obTimes(swell = 0.14) {
  const s = Math.max(0.005, swell);
  return { ampAttack: Math.max(0.004, s * 0.45), filterAttack: s, filterDecay: 0.35 + s * 2.5 };
}

/**
 * Start a voice. opts: {out, level, brass, warmth, detune (cents between the saws), swell (s),
 * attack (s, an amp attack overriding the swell's, e.g. a pad's), release (s), spread (0 = pure, no
 * detune or drift)}. `voices` (a Set) holds every running source so a panic can stop it.
 * Returns {release(t), pressure(p, t), follow(semitones, scale, t, glide)} like the other chord voices.
 */
export function obVoice(ctx, voices, note, velocity, time, {
  out, level = 1, brass = 0.55, warmth = 0.4, detune = 7, swell = 0.14, attack = null, release = 0.35, spread = 1,
} = {}) {
  const t0 = Math.max(time, ctx.currentTime);
  const vel = Math.max(0, Math.min(1, velocity / 127));
  const f = mtof(note);
  const { base, peak, sustain } = obCutoffs(note, { brass, warmth, vel, nyquist: ctx.sampleRate / 2 });
  const { ampAttack, filterAttack, filterDecay } = obTimes(swell);
  const aAtk = attack == null ? ampAttack : Math.max(ampAttack, attack);
  const fAtk = attack == null ? filterAttack : Math.max(filterAttack, attack * 1.1);

  const filter = ctx.createBiquadFilter(); // 12 dB/oct, as the SEM-style filter
  filter.type = 'lowpass';
  filter.Q.value = 0.9;
  const amp = ctx.createGain();
  const press = ctx.createGain(); // aftertouch: a little louder
  const trim = ctx.createGain(); // follow: the sequencer step's level
  filter.connect(amp).connect(press).connect(trim).connect(out);

  const bend = ctx.createConstantSource(); // cents on both saws: follow, scoop
  bend.offset.value = 0;
  const sources = [bend];
  const drift = () => (Math.random() * 2 - 1) * 3 * spread; // each voice card a little off
  const half = (detune * spread) / 2;
  const mix = ctx.createGain();
  mix.gain.value = 0.5;
  mix.connect(filter);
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
  sub.connect(subGain).connect(filter);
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
  filter.frequency.setValueAtTime(base, t0);
  filter.frequency.linearRampToValueAtTime(peak, t0 + fAtk);
  filter.frequency.setTargetAtTime(sustain, t0 + fAtk, filterDecay / 3);
  // Amp: a quick-ish swell to full, held (the brass sustains).
  const top = 0.22 * level * (0.55 + 0.45 * vel);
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
  const filterDetune = (at, tau) => filter.detune.setTargetAtTime(pressCents + followCents, at, tau);
  return {
    release: (t) => {
      if (released) return;
      released = true;
      const at = Math.max(t, ctx.currentTime);
      const r = Math.max(0.02, release);
      amp.gain.cancelAndHoldAtTime(at);
      amp.gain.setTargetAtTime(0, at, r / 4);
      filter.frequency.cancelAndHoldAtTime(at);
      filter.frequency.setTargetAtTime(base, at, r / 3); // closes as it fades, as the brass does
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

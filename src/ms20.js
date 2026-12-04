// MS-20: a synth engine in the manner of Korg's MS-20 (1978), set up for lead lines and solos. One
// voice per synth (it's monophonic): two VCOs (saw, square, triangle or a narrow pulse; VCO 2 at
// an interval, fine-tuned, or ring-modulated by VCO 1), then the MS-20's two filters in series, a
// high-pass and a low-pass, each with its own Peak (resonance) that screams as it's turned up,
// and the filter's overdrive (the Korg 35 grit). One envelope (EG) shapes the loudness and sweeps
// the low-pass; Glide slides between notes, and a delayed vibrato (MG) blooms on held notes.
// Notes played legato (overlapping) slide without restarting the envelope, as a soloist wants.
// The maths is pure (unit-tested); the voice is Web Audio.

import { planEnvelope } from './envplan.js?v=373';

const mtof = (n) => 440 * Math.pow(2, (n - 69) / 12);

export const MS20_WAVES = [['sawtooth', 'Saw'], ['square', 'Square'], ['triangle', 'Triangle'], ['pulse', 'Narrow pulse']];
export const ms20Defaults = {
  MsWave1: 'sawtooth', MsWave2: 'pulse', MsInterval: 0, MsFine: 7, MsMix: 40, MsRing: false, MsGlide: 60,
  MsFilter: 'early', MsHp: 80, MsHpPeak: 10, MsLp: 1800, MsLpPeak: 55, MsEnv: 45, MsDrive: 40,
  MsAttack: 5, MsDecay: 400, MsSustain: 70, MsRelease: 180, MsVib: 15, MsVibRate: 5.5, MsVibDelay: 350,
  MsAtFilter: 50, MsAtHp: 35, MsAtVib: 40, MsAtLevel: 50, // aftertouch: how far pressing in opens the low-pass, raises the high-pass, adds vibrato, and lifts the level
};

/** What aftertouch `p` (0..1) does, by the amounts (0..100): the low-pass opened (cents, up to 2 octaves), vibrato added (cents, up to 60) and the level lifted. */
export function ms20Pressure(p, { MsAtFilter = 50, MsAtHp = 0, MsAtVib = 40, MsAtLevel = 20 } = {}) {
  const q = Math.max(0, Math.min(1, p));
  return { filterCents: q * (MsAtFilter / 100) * 2400, hpCents: q * (MsAtHp / 100) * 2400, vibCents: q * (MsAtVib / 100) * 60, gain: 1 + q * (MsAtLevel / 100) }; // Level 100: twice as loud (+6 dB) pressed right in
}

/** A filter's Peak (0..100) as a biquad Q (dB of peak): none at 0, a scream at the top. */
export const peakQ = (peak, filter = 'early') => -3 + (Math.max(0, Math.min(100, peak)) / 100) * (filter === 'late' ? 19 : 27);

/**
 * The filter's two revisions: the early MS-20's Korg-35 (screaming, its peak driving itself into
 * grit as it's turned up) and the later OTA filter (smoother and cleaner, a more controlled peak,
 * half the grit). The resonance's top (dB, via peakQ) and the overdrive into the shaper, 0..1.
 */
export const MS20_FILTERS = [['early', 'Early (Korg-35): screaming, gritty'], ['late', 'Late (OTA): smoother, cleaner']];
export function ms20Drive(s) {
  const drive = s.MsDrive / 100;
  if (s.MsFilter === 'late') return drive * 0.5;
  // The Korg-35: the higher the low-pass peak, the more it overdrives itself.
  return Math.min(1, drive + (Math.max(0, s.MsLpPeak - 40) / 60) * 0.35);
}

/**
 * The low-pass cutoffs for a note: where it rests (`base`: the Cutoff, following the keyboard
 * by half), the top of the envelope (`top`: up to 5 octaves by Env, harder notes further) and
 * where it holds (`held`: the Sustain's share of the way).
 */
export function ms20Cutoffs(note, { lp = 1800, env = 0.45, sustain = 0.7, vel = 0.8, nyquist = 20000 } = {}) {
  const clamp = (hz) => Math.min(nyquist * 0.9, Math.max(30, hz));
  const base = clamp(lp * Math.pow(2, (note - 60) / 24));
  const octaves = env * 5 * (0.4 + 0.6 * vel);
  return { base, top: clamp(base * Math.pow(2, octaves)), held: clamp(base * Math.pow(2, octaves * sustain)) };
}

let pulseCache = null;
function pulseWave(ctx) {
  if (pulseCache?.ctx === ctx) return pulseCache.wave;
  const n = 64;
  const d = 0.18; // the MS-20's narrow pulse
  const real = new Float32Array(n);
  const imag = new Float32Array(n);
  for (let k = 1; k < n; k++) {
    real[k] = Math.sin(2 * Math.PI * k * d) / (Math.PI * k);
    imag[k] = (1 - Math.cos(2 * Math.PI * k * d)) / (Math.PI * k);
  }
  pulseCache = { ctx, wave: ctx.createPeriodicWave(real, imag) };
  return pulseCache.wave;
}
const setWave = (osc, wave, ctx) => { if (wave === 'pulse') osc.setPeriodicWave(pulseWave(ctx)); else osc.type = wave; };

let driveCurves = new Map();
/** The overdrive after the filters: soft at 0, hard and raspy at the top. */
function driveCurve(amount) {
  const k = Math.round(amount * 20) / 20;
  if (!driveCurves.has(k)) {
    const c = new Float32Array(2048);
    const g = 1 + k * 7;
    for (let i = 0; i < c.length; i++) { const x = (i / (c.length - 1)) * 2 - 1; c[i] = Math.tanh(g * x) / Math.tanh(g); }
    driveCurves.set(k, c);
  }
  return driveCurves.get(k);
}

export class Ms20Voice {
  constructor(ctx, out) {
    this.ctx = ctx;
    this.vco1 = ctx.createOscillator();
    this.vco2 = ctx.createOscillator();
    this.vco1.type = 'sawtooth';
    this.vco2.type = 'square';
    this.g1 = ctx.createGain();
    this.g2 = ctx.createGain();
    this.ring = ctx.createGain(); // VCO 2 × VCO 1, when Ring is on
    this.ring.gain.value = 0;
    this.ringOut = ctx.createGain();
    this.ringOut.gain.value = 0;
    this.hp = ctx.createBiquadFilter();
    this.hp.type = 'highpass';
    this.lp = ctx.createBiquadFilter();
    this.lp.type = 'lowpass';
    this.shaper = ctx.createWaveShaper();
    this.shaper.oversample = '2x';
    this.makeup = ctx.createGain();
    this.amp = ctx.createGain();
    this.amp.gain.value = 0;
    this.level = ctx.createGain();
    const mix = ctx.createGain();
    this.vco1.connect(this.g1).connect(mix);
    this.vco2.connect(this.g2).connect(mix);
    this.vco2.connect(this.ring).connect(this.ringOut).connect(mix);
    this.vco1.connect(this.ring.gain); // ring modulation: VCO 1 sweeps VCO 2's level
    this.level.connect(out);
    mix.connect(this.hp).connect(this.lp).connect(this.shaper).connect(this.makeup).connect(this.amp);
    // Vibrato (MG): an LFO in cents on both VCOs, faded in after each new note.
    this.mg = ctx.createOscillator();
    this.mg.frequency.value = 5.5;
    this.vib = ctx.createGain();
    this.vib.gain.value = 0;
    this.mg.connect(this.vib);
    this.vib.connect(this.vco1.detune);
    this.vib.connect(this.vco2.detune);
    // Aftertouch's vibrato, on top of the MG's (the MG's own depth, set by pressure).
    this.atVib = ctx.createGain();
    this.atVib.gain.value = 0;
    this.mg.connect(this.atVib);
    this.atVib.connect(this.vco1.detune);
    this.atVib.connect(this.vco2.detune);
    this.press = ctx.createGain(); // aftertouch: a little louder
    this.amp.connect(this.press).connect(this.level);
    this.s = null;
    for (const o of [this.vco1, this.vco2, this.mg]) o.start();
    this.heldUntil = 0; // when the last note lets go (a note before then is legato)
    this.freq = 0;
  }

  /** Play `note` at `time` for `gate` seconds. `s`: the Ms* settings (see ms20Defaults). */
  play(note, velocity, time, gate, s, level = 1) {
    const ctx = this.ctx;
    const t = Math.max(time, ctx.currentTime);
    const vel = Math.max(0, Math.min(1, velocity / 127));
    const legato = t < this.heldUntil;
    const off = t + Math.max(0.02, gate);
    this.heldUntil = off;
    const ms = (v) => Math.max(0.001, v / 1000);
    // The VCOs: waves, interval, fine; the mix (and the ring modulator in VCO 2's place).
    setWave(this.vco1, s.MsWave1, ctx);
    setWave(this.vco2, s.MsWave2, ctx);
    const f = mtof(note);
    const f2 = f * Math.pow(2, (Number(s.MsInterval) + s.MsFine / 100) / 12);
    const glide = s.MsGlide > 0 && this.freq > 0 ? ms(s.MsGlide) / 3 : 0;
    for (const [osc, hz] of [[this.vco1, f], [this.vco2, f2]]) {
      osc.frequency.cancelScheduledValues(t);
      if (glide) osc.frequency.setTargetAtTime(hz, t, glide);
      else osc.frequency.setValueAtTime(hz, t);
    }
    this.freq = f;
    const mix = s.MsMix / 100;
    const ring = !!s.MsRing;
    this.g1.gain.setValueAtTime(1 - mix, t);
    this.g2.gain.setValueAtTime(ring ? 0 : mix, t);
    this.ringOut.gain.setValueAtTime(ring ? mix * 1.6 : 0, t);
    // The filters: the high-pass and its peak, the low-pass and its peak, the drive.
    this.hp.frequency.setValueAtTime(Math.max(20, s.MsHp), t);
    this.hp.Q.setValueAtTime(peakQ(s.MsHpPeak, s.MsFilter), t);
    this.lp.Q.setValueAtTime(peakQ(s.MsLpPeak, s.MsFilter), t);
    const dr = ms20Drive(s);
    this.shaper.curve = driveCurve(dr);
    this.makeup.gain.setValueAtTime(0.9 / (1 + dr * 0.8), t);
    // The EG: loudness and the low-pass sweep. Legato notes carry on from where they are.
    const { base, top, held } = ms20Cutoffs(note, { lp: s.MsLp, env: s.MsEnv / 100, sustain: s.MsSustain / 100, vel, nyquist: ctx.sampleRate / 2 });
    const a = ms(s.MsAttack);
    const d = ms(s.MsDecay);
    const sus = s.MsSustain / 100;
    const peak = 0.34 * (0.6 + 0.4 * vel);
    const g = this.amp.gain;
    const fq = this.lp.frequency;
    g.cancelAndHoldAtTime(t);
    fq.cancelAndHoldAtTime(t);
    if (legato) {
      g.setTargetAtTime(peak * sus, t, 0.02);
      fq.setTargetAtTime(held, t, glide || 0.02);
    } else {
      g.setTargetAtTime(peak, t, a / 3);
      g.setTargetAtTime(peak * sus, t + a, d / 3);
      fq.setValueAtTime(base, t);
      fq.setTargetAtTime(top, t, a / 3);
      fq.setTargetAtTime(held, t + a, d / 3);
      // The vibrato fades in again after a fresh note.
      this.vib.gain.cancelAndHoldAtTime(t);
      this.vib.gain.setValueAtTime(0, t);
      this.vib.gain.setTargetAtTime(s.MsVib, t + ms(s.MsVibDelay), 0.25);
    }
    this.mg.frequency.setValueAtTime(s.MsVibRate, t);
    // Let go at the end of the gate (a later note moves it on).
    g.setTargetAtTime(0, off, ms(s.MsRelease) / 3);
    fq.setTargetAtTime(base, off, ms(s.MsRelease) / 3);
    this.level.gain.setTargetAtTime(level, t, 0.01);
    this.releaseBase = base;
    this.s = s;
    if (!legato) this.pressure(0, t); // a fresh note starts without pressure
    // The note sounding, so its controls can move it while it plays (update).
    this.cur = { t, note, vel, off, legato, f };
  }

  /**
   * The controls moved while a note sounds (`s`: the Ms* settings): the VCOs, filters, drive and
   * MG follow at once, and the EG (loudness and low-pass) is re-planned from now.
   */
  update(s, time = this.ctx.currentTime) {
    const c0 = this.cur;
    this.s = s;
    if (!c0) return;
    const ctx = this.ctx;
    const now = Math.max(time, ctx.currentTime);
    const ms = (v) => Math.max(0.001, v / 1000);
    if (now > c0.off + ms(s.MsRelease) * 4) return; // long finished
    setWave(this.vco1, s.MsWave1, ctx);
    setWave(this.vco2, s.MsWave2, ctx);
    const f2 = c0.f * Math.pow(2, (Number(s.MsInterval) + s.MsFine / 100) / 12);
    this.vco2.frequency.cancelAndHoldAtTime(now);
    this.vco2.frequency.setTargetAtTime(f2, now, 0.01);
    const mix = s.MsMix / 100;
    const ring = !!s.MsRing;
    this.g1.gain.setTargetAtTime(1 - mix, now, 0.01);
    this.g2.gain.setTargetAtTime(ring ? 0 : mix, now, 0.01);
    this.ringOut.gain.setTargetAtTime(ring ? mix * 1.6 : 0, now, 0.01);
    this.hp.frequency.setTargetAtTime(Math.max(20, s.MsHp), now, 0.01);
    this.hp.Q.setTargetAtTime(peakQ(s.MsHpPeak, s.MsFilter), now, 0.01);
    this.lp.Q.setTargetAtTime(peakQ(s.MsLpPeak, s.MsFilter), now, 0.01);
    const dr = ms20Drive(s);
    this.shaper.curve = driveCurve(dr);
    this.makeup.gain.setTargetAtTime(0.9 / (1 + dr * 0.8), now, 0.01);
    this.mg.frequency.setTargetAtTime(s.MsVibRate, now, 0.05);
    const vibAt = c0.t + ms(s.MsVibDelay);
    this.vib.gain.cancelAndHoldAtTime(now);
    this.vib.gain.setTargetAtTime(s.MsVib, Math.max(now, vibAt), 0.25);
    const { base, top, held } = ms20Cutoffs(c0.note, { lp: s.MsLp, env: s.MsEnv / 100, sustain: s.MsSustain / 100, vel: c0.vel, nyquist: ctx.sampleRate / 2 });
    const a = ms(s.MsAttack);
    const env = { t0: c0.t, attackEnd: c0.legato ? c0.t : c0.t + a, attackShape: 'target', attackTau: a / 3, decayTau: ms(s.MsDecay) / 3, off: c0.off, releaseTau: ms(s.MsRelease) / 3 };
    const peak = 0.34 * (0.6 + 0.4 * c0.vel);
    planEnvelope(this.amp.gain, now, { ...env, peak, sustain: peak * (s.MsSustain / 100), floor: 0 });
    planEnvelope(this.lp.frequency, now, { ...env, start: c0.legato ? null : base, peak: top, sustain: held, floor: base });
    this.releaseBase = base;
    this.pressure(this.pressNow || 0, now, s); // aftertouch on top, by the new amounts
  }

  /** Aftertouch 0..1: opens the low-pass and adds vibrato, by the Aftertouch amounts. */
  pressure(p, time, s = this.s) {
    if (!s) return;
    const t = Math.max(time, this.ctx.currentTime);
    this.pressNow = p;
    const { filterCents, hpCents, vibCents, gain } = ms20Pressure(p, s);
    this.lp.detune.setTargetAtTime(filterCents, t, 0.03);
    this.hp.detune.setTargetAtTime(hpCents, t, 0.03); // the high-pass rises: thinner, more nasal
    this.atVib.gain.setTargetAtTime(vibCents, t, 0.05);
    this.press.gain.setTargetAtTime(gain, t, 0.03);
  }

  /** Let a held note go at `time` (s: the Ms* settings). */
  release(time, s) {
    const t = Math.max(time, this.ctx.currentTime);
    if (this.cur) { this.heldUntil = Math.min(this.heldUntil, t); this.cur.off = Math.min(this.cur.off, t); this.update(s, this.ctx.currentTime); return; }
    this.amp.gain.cancelAndHoldAtTime(t);
    this.amp.gain.setTargetAtTime(0, t, Math.max(0.001, s.MsRelease / 1000) / 3);
    this.lp.frequency.cancelAndHoldAtTime(t);
    this.lp.frequency.setTargetAtTime(this.releaseBase || 200, t, Math.max(0.001, s.MsRelease / 1000) / 3);
    this.heldUntil = Math.min(this.heldUntil, t);
  }

  /** Stop at once (Stop, or the engine changed). */
  silence(time = this.ctx.currentTime) {
    this.amp.gain.cancelScheduledValues(time);
    this.amp.gain.setTargetAtTime(0, time, 0.01);
    this.heldUntil = 0;
  }
}

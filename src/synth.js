// Small polyphonic Web Audio synth used as the built-in sound source.
import { planEnvelope } from './envplan.js?v=538';

const mtof = (n) => 440 * Math.pow(2, (n - 69) / 12);

// ---- West-coast voice helpers (pure, unit-tested)

/**
 * The Buchla 259's folder, by its circuit (after Esqueda, Pöntynen, Välimäki & Parker, "Virtual
 * Analog Buchla 259 Wavefolder", DAFx-17): the signal and five op-amp stages, each silent until
 * the input passes its own threshold (V) and then running the other way, summed at their own
 * weights. The folds come at uneven levels and don't all reach as high, which is its voice.
 * [threshold, gain, weight]; each stage's offset is threshold × gain, so it starts from zero.
 */
export const FOLD_CELLS = [[0.6, 0.8333, -12], [1.8, 0.5743, 17.647], [2.994, 0.3768, -27.777], [4.08, 0.2673, 36.363], [5.46, 0.2829, -21.428]];
/** The folder: straight up to ±0.6 V (→ ±1), folding beyond. */
export function fold(v) {
  const a = Math.abs(v);
  let y = 5 * a;
  for (const [t, g, w] of FOLD_CELLS) if (a > t) y += w * g * (a - t);
  return Math.sign(v) * y / 3;
}
export const FOLD_CLEAN = 0.6; // V: the loudest a sine stays a sine
export const FOLD_MAX = 6; // V: Timbre all the way up
export const FOLD_TONE = 2200; // Hz: a gentle (6 dB/octave) roll-off after the folder, as the circuit rounds itself off

/** WaveShaper curve for the folder: its input ±1 stands for ±FOLD_MAX volts. */
export function foldCurve(size = 8193) {
  const curve = new Float32Array(size);
  for (let i = 0; i < size; i++) curve[i] = fold(((i / (size - 1)) * 2 - 1) * FOLD_MAX);
  return curve;
}

/** Timbre 0..1 → gain in front of the folder (0 = clean sine, 1 = folded all the way). */
export function foldDrive(timbre) {
  return (FOLD_CLEAN + Math.min(1, Math.max(0, timbre)) * (FOLD_MAX - FOLD_CLEAN)) / FOLD_MAX;
}

/**
 * How far the low-pass gate opens for a cutoff, as 0..1 on the same log scale as
 * the cutoff slider (60 Hz → 0, 12 kHz → 1). In Combo mode this also sets loudness.
 */
export function gateOpening(cutoff, min = 60, max = 12000) {
  const f = Math.min(max, Math.max(min, cutoff));
  return Math.log(f / min) / Math.log(max / min);
}

/** Loudness of a Combo/VCA strike for a gate opening (closed gate still lets a whisper through). */
export function comboLevel(opening) {
  return 0.04 + 0.96 * Math.pow(Math.min(1, Math.max(0, opening)), 0.8);
}

/**
 * How long a struck gate rings (seconds) for an opening 0..1: like a vactrol,
 * the further it is opened the longer it takes to close (~40 ms → 2.5 s).
 */
export const STRIKE_MIN = 0.04;
export const STRIKE_MAX = 2.5;
export function strikeDecay(opening) {
  const o = Math.min(1, Math.max(0, opening));
  return STRIKE_MIN * Math.pow(STRIKE_MAX / STRIKE_MIN, o);
}

/**
 * A vactrol's fall: how long a struck gate rings by how hard it's hit (`vel` 0..1) and how open
 * it still was from the note before (`left` 0..1), and its two speeds: a quick fall for the first
 * fifth, then a long tail. The filter's (`f…`) is quicker at first than the loudness's (`a…`): a
 * bright snap, then a dark, round body.
 */
export function vactrolFall(ring, vel = 0.8, left = 0) {
  const r = ring * (0.7 + 0.375 * vel) * (1 + 0.3 * Math.min(1, Math.max(0, left)));
  return { ring: r, bend: r * 0.2, aTau: r / 6, aTail: r / 3.3, fTau: r / 7.5, fTail: r / 2.2 };
}

/** Equal-power crossfade: blend 0 = all of the first, 1 = all of the second. */
export function blendGains(blend) {
  const x = Math.min(1, Math.max(0, blend));
  return [Math.cos((x * Math.PI) / 2), Math.sin((x * Math.PI) / 2)];
}

/**
 * Pulse width as a comparator threshold on a saw (−1..1): a pulse is high while
 * saw + center > 0, so width w ↔ center = 2w − 1. `swing` is how far the PWM LFO
 * moves the threshold, limited so the width stays within 5–95%.
 */
export function pulseOffsets(widthPct, depthPct = 0) {
  const w = Math.min(95, Math.max(5, widthPct)) / 100;
  const room = Math.min(w - 0.05, 0.95 - w) * 2;
  return { center: 2 * w - 1, swing: (Math.min(100, Math.max(0, depthPct)) / 100) * room };
}

/**
 * Web Audio's band-limited sawtooth is normalised so its Gibbs overshoot (≈9% of
 * the jump each side) peaks at ±1, leaving the straight ramp at about ±0.848.
 * Thresholds are scaled by this so a 25% width really is 25%.
 */
export const SAW_RAMP = 1 / (1 + 2 * 0.0895);

/** Comparator curve: a steep tanh step, oversampled to keep aliasing down. */
export function pulseCurve(size = 2048, steepness = 60) {
  const c = new Float32Array(size);
  for (let i = 0; i < size; i++) c[i] = Math.tanh(((i / (size - 1)) * 2 - 1) * steepness);
  return c;
}

export const LPG_MODES = { combo: 'Combo', lp: 'LP', vca: 'VCA' };

// ---- Oscillator 2 → oscillator 1 modulation
export const MOD_TYPES = { off: 'Off', am: 'AM', fm: 'FM' };
export const WEST_MODS = { ...MOD_TYPES, ring: 'Ring' };
export const MAX_FM_INDEX = 8;

/** FM: peak frequency deviation (Hz) for a depth 0..1 and modulator frequency. */
export function fmDeviation(depth, modFreq) {
  return Math.min(1, Math.max(0, depth)) * MAX_FM_INDEX * modFreq;
}

/** AM: carrier gain swings around `base` by ±`swing`; depth 1 = full 0..1 modulation. */
export function amGains(depth) {
  const d = Math.min(1, Math.max(0, depth));
  return { base: 1 - d / 2, swing: d / 2 };
}

/** Ring (balanced) modulation: from the sound alone to only its product with the modulator. */
export const ringGains = (depth) => { const d = Math.min(1, Math.max(0, depth)); return { base: 1 - d, swing: d }; };

/**
 * The last stage's transfer curve: straight up to `knee`, then bending smoothly towards
 * `ceiling` (never past it). The curve spans inputs of ±`range` (the WaveShaper maps
 * −1..1 to the curve, so the signal is scaled down by `range` before it).
 */
export function softClipCurve(n = 4096, { range = 4, knee = 0.92, ceiling = 0.99 } = {}) {
  const curve = new Float32Array(n);
  const room = ceiling - knee;
  for (let i = 0; i < n; i++) {
    const x = ((i / (n - 1)) * 2 - 1) * range; // the real signal level
    const a = Math.abs(x);
    const y = a <= knee ? a : knee + room * Math.tanh((a - knee) / room);
    curve[i] = Math.sign(x) * y;
  }
  return curve;
}

/**
 * An amp ADSR and a filter envelope for a note, worked out: `adsr` {a, d, s, r: amp attack,
 * decay (s), sustain 0..1, release (s); env 0..1: how far the filter envelope opens it (up to 6
 * octaves above the cutoff, harder notes further); fa, fd, fs, fr: its attack, decay, sustain
 * 0..1 (of the way up) and release}. Returns the cutoffs (base, top, held) and the times.
 */
export function envelopeShape(adsr, vel, cutoff) {
  const clamp = (hz) => Math.min(18000, Math.max(30, hz));
  const octaves = Math.max(0, adsr.env ?? 0) * 6 * (0.5 + 0.5 * vel);
  const base = clamp(cutoff);
  return {
    a: Math.max(0.002, adsr.a ?? 0.004), d: Math.max(0.005, adsr.d ?? 0.24), s: Math.min(1, Math.max(0, adsr.s ?? 0.7)), r: Math.max(0.01, adsr.r ?? 0.12),
    fa: Math.max(0.001, adsr.fa ?? 0.001), fd: Math.max(0.005, adsr.fd ?? 0.15), fr: Math.max(0.005, adsr.fr ?? 0.12),
    base, top: clamp(base * Math.pow(2, octaves)), held: clamp(base * Math.pow(2, octaves * Math.min(1, Math.max(0, adsr.fs ?? 0)))),
    get tail() { return Math.max(this.r, this.fr) * 1.6 + 0.05; },
  };
}
export class Synth {
  constructor(ctx) {
    this.ctx = ctx;
    this.wave = 'sawtooth';
    this.cutoff = 2400;
    this.resonance = 4;
    this.release = 0.12;
    this.master = ctx.createGain();
    this.master.gain.value = 0.5;
    // The synths' level into the master (master.js): the Volume comes last, after it.
    this.chain = null;
    this.voices = new Set();
    this.monoLines = new Map(); // mono line name -> its most recent voice
  }

  /** Through the master stage (master.js). `final`: what reaches the speakers (the Recorder takes it from here). */
  toMaster(chain) {
    this.chain = chain;
    this.master.connect(chain.synths);
    this.out = chain.drums; // for the drums, at their own level
    this.final = chain.final;
  }

  setVolume(v) { this.chain?.setVolume(v); }

  /**
   * Play a note starting at `time` (ctx seconds) lasting `duration` seconds.
   * opts override the synth defaults per voice: {wave, detune (cents), level (0..1),
   * cutoff (Hz), resonance (Q), out (AudioNode to play into, e.g. an effect)}.
   */
  play(note, velocity, time, duration, {
    wave = this.wave, detune = 0, level = 1,
    cutoff = this.cutoff, resonance = this.resonance, out = this.master,
    layers = null, // [{wave, gain, detune, pulse?}]: several oscillators through one filter and envelope
    adsr = null, // an amp ADSR and a filter envelope (see envelopeShape); without one, the plucky default
  } = {}) {
    const ctx = this.ctx;
    const t0 = Math.max(time, ctx.currentTime);
    const tOff = t0 + Math.max(0.01, duration);
    const peak = Math.pow(velocity / 127, 1.5) * 0.35 * level;
    if (adsr) return this._playEnv(note, velocity, t0, tOff, peak, { wave, detune, cutoff, resonance, out, layers, adsr });

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = resonance;
    // Brighter attack, decaying toward the cutoff; velocity opens the filter.
    const bright = cutoff * (1 + velocity / 127);
    filter.frequency.setValueAtTime(Math.min(18000, bright * 2), t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(30, cutoff), t0 + 0.15);

    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0, t0);
    amp.gain.linearRampToValueAtTime(peak, t0 + 0.004);
    amp.gain.setTargetAtTime(peak * 0.7, t0 + 0.004, 0.08);
    amp.gain.setValueAtTime(peak * 0.7, tOff);
    amp.gain.setTargetAtTime(0, tOff, this.release / 4);

    filter.connect(amp).connect(out);
    const end = tOff + this.release * 1.5;
    const sources = this._stack(note, t0, layers || [{ wave, gain: 1, detune }], filter, amp);
    for (const src of sources) src.stop(end);
    return {
      end,
      /** Turned while the note sounds: the filter glides to the new cutoff (after its pluck). */
      setFilter: (hz, q, t) => {
        const at = Math.max(t, ctx.currentTime, t0 + 0.15);
        if (at >= end) return;
        filter.frequency.cancelScheduledValues(at);
        filter.frequency.setTargetAtTime(Math.max(30, hz), at, 0.015);
        filter.Q.setTargetAtTime(q, at, 0.015);
      },
    };
  }

  /** A struck note with its own amp ADSR and filter envelope (play with `adsr`): held, then let go at tOff. */
  _playEnv(note, velocity, t0, tOff, peak, opts) {
    const v = this._envVoice(note, velocity, t0, peak, opts);
    v.release(tOff);
    return v;
  }

  /**
   * An Analog poly note with an amp ADSR and a filter envelope, held until released, that
   * follows its controls while it sounds (update). `pad`: the filter swells no faster than
   * the amp does. Returns {end, release, update, setFilter, pressure, follow}.
   */
  _envVoice(note, velocity, t0, peak, { wave = this.wave, detune = 0, cutoff, resonance, out, layers = null, adsr, pad = false }) {
    const ctx = this.ctx;
    const vel = velocity / 127;
    const shape = (a) => envelopeShape(pad ? { ...a, fa: Math.max(a.fa ?? 0, a.a ?? 0) } : a, vel, cutoff);
    let e = shape(adsr);
    let off = null;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = resonance;
    const amp = ctx.createGain();
    const press = ctx.createGain(); // aftertouch: a little louder as you press
    const trim = ctx.createGain(); // following the sequencer: a level trim
    filter.connect(amp).connect(press).connect(trim).connect(out);
    const sources = this._stack(note, t0, layers || [{ wave, gain: 1, detune }], filter, amp);
    const bend = ctx.createConstantSource(); // following the sequencer: cents on every oscillator
    bend.offset.value = 0;
    for (const src of sources) if (src.detune) bend.connect(src.detune);
    bend.start(t0);
    sources.push(bend);
    // Aftertouch vibrato (this key's own): silent until pressed in.
    const atLfo = ctx.createOscillator();
    atLfo.frequency.value = 5.5;
    const atVib = ctx.createGain();
    atVib.gain.value = 0;
    atLfo.connect(atVib);
    for (const src of sources) if (src.detune) atVib.connect(src.detune);
    atLfo.start(t0);
    sources.push(atLfo);
    const handle = { end: Infinity };
    /** Write the envelopes from `from` on, as the settings are now. */
    const plan = (from) => {
      planEnvelope(amp.gain, from, {
        t0, start: 0, attackEnd: t0 + e.a, peak, attackShape: 'linear', attackTau: e.a / 3,
        sustain: peak * e.s, decayTau: e.d / 3, off, floor: 0, releaseTau: e.r / 4,
      });
      planEnvelope(filter.frequency, from, {
        t0, start: e.base, attackEnd: t0 + e.fa, peak: e.top, attackShape: 'exp', attackTau: e.fa / 3,
        sustain: e.held, decayTau: e.fd / 3, off, floor: e.base, releaseTau: e.fr / 3,
      });
      if (off !== null) {
        handle.end = Math.max(off, from) + e.tail;
        for (const src of sources) { try { src.stop(handle.end); } catch { /* stopped */ } }
      }
    };
    plan(t0);
    let pressCents = 0;
    let pressNow = 0; // this key's aftertouch, 0..1
    /** The key's pressure by the Aftertouch amounts (adsr.at: filter in 2-octave units, vibrato, level). */
    const applyPress = (at, tau) => {
      const { filter: af = 1, vib = 0, level: al = 0.35 } = adsr.at || {};
      pressCents = pressNow * af * 2400;
      filter.detune.setTargetAtTime(pressCents, at, tau);
      press.gain.setTargetAtTime(1 + pressNow * al, at, tau);
      atVib.gain.setTargetAtTime(pressNow * vib * 40, at, tau);
    };
    return Object.assign(handle, {
      /** Let go at `t`: the amp and filter release from there. */
      release: (t) => { if (off !== null) return; off = Math.max(t, t0); plan(ctx.currentTime); },
      /**
       * The controls moved while it sounds: {cutoff, resonance, layers, adsr}. The oscillators,
       * the filter and both envelopes follow from now.
       */
      update: (o, t = ctx.currentTime) => {
        const now = Math.max(t, ctx.currentTime);
        if (now >= handle.end) return;
        if (o.cutoff !== undefined) cutoff = o.cutoff;
        if (o.resonance !== undefined) filter.Q.setTargetAtTime(o.resonance, now, 0.015);
        if (o.layers) {
          o.layers.forEach((l, i) => {
            const part = sources.layers[i];
            if (!part) return;
            part.g.gain.setTargetAtTime(l.gain, now, 0.015);
            part.osc.detune.setTargetAtTime(l.detune || 0, now, 0.015);
            if (!part.pulse && l.wave !== part.osc.type && l.wave !== 'spike') part.osc.type = l.wave; // (a PWM pulse keeps its shape)
          });
        }
        if (o.adsr) { adsr = o.adsr; if (pressNow) applyPress(now, 0.02); }
        e = shape(adsr); // (with the new cutoff too)
        plan(now);
      },
      /** The cutoff (and resonance) turned while it sounds: the whole envelope moves with it. */
      setFilter: (hz, q, t) => handle.update({ cutoff: hz, resonance: q }, t),
      /** Poly aftertouch 0..1 on this note's key: its filter opens, it gains vibrato and gets louder (adsr.at). */
      pressure: (p, t) => {
        pressNow = Math.max(0, Math.min(1, p));
        applyPress(Math.max(t, ctx.currentTime), 0.02);
      },
      follow: (semitones, scale, t, glide = 0.03) => {
        if (off !== null) return;
        const at = Math.max(t, ctx.currentTime);
        const tau = Math.max(0.002, glide / 3); // ~95% of the way there after `glide`
        bend.offset.setTargetAtTime(semitones * 100, at, tau);
        trim.gain.setTargetAtTime(scale, at, Math.max(0.004, tau));
      },
    });
  }

  /**
   * Start the oscillator stack for one note into `filter` at t0 (not stopped):
   * each layer is a wave (or a variable-width pulse) at its gain and detune.
   * Returns every started source, so the caller decides when they stop.
   */
  _stack(note, t0, layers, filter, amp) {
    const ctx = this.ctx;
    const sources = [];
    sources.layers = []; // each layer's oscillator and gain (and whether it's a pulse), to change live
    layers.forEach((layer, i) => {
      const osc = ctx.createOscillator();
      osc.detune.setValueAtTime(layer.detune || 0, t0);
      osc.frequency.setValueAtTime(mtof(note), t0);
      const g = ctx.createGain();
      g.gain.value = layer.gain;
      g.connect(filter);
      const p = layer.pulse;
      const isPulse = layer.wave === 'square' && p && (p.center !== 0 || p.swing > 0);
      sources.layers.push({ osc, g, pulse: !!isPulse });
      if (isPulse) {
        // Variable-width pulse: saw + threshold → comparator, with the threshold's
        // own DC subtracted afterwards so off-centre widths don't thump.
        osc.type = 'sawtooth';
        const threshold = ctx.createConstantSource();
        threshold.offset.value = p.center * SAW_RAMP;
        let depth = null;
        const lfo = p.lfo || this.pwmLfo; // a synth module's own PWM LFO, or the shared one
        if (p.swing > 0) {
          depth = ctx.createGain();
          depth.gain.value = p.swing * SAW_RAMP;
          lfo.connect(depth).connect(threshold.offset);
        }
        const sum = ctx.createGain();
        const comparator = ctx.createWaveShaper();
        comparator.curve = this.pulseShape;
        comparator.oversample = '4x';
        const dcBlock = ctx.createGain();
        dcBlock.gain.value = -1 / SAW_RAMP; // the pulse's mean is the unscaled centre
        osc.connect(sum);
        threshold.connect(sum);
        sum.connect(comparator).connect(g);
        threshold.connect(dcBlock).connect(g);
        threshold.start(t0);
        sources.push(threshold);
        const tVoice = { osc: threshold, amp };
        this.voices.add(tVoice);
        threshold.onended = () => {
          this.voices.delete(tVoice);
          // Unhook this note from the shared PWM LFO, or the nodes are kept forever.
          if (depth) { try { lfo.disconnect(depth); } catch { /* gone */ } depth.disconnect(); }
        };
      } else {
        osc.type = layer.wave;
        osc.connect(g);
      }
      osc.start(t0);
      sources.push(osc);
      const voice = { osc, amp };
      this.voices.add(voice);
      osc.onended = () => {
        if (i === 0) amp.disconnect();
        this.voices.delete(voice);
      };
    });
    return sources;
  }

  /**
   * A held pad note: swells in over `attack`, sustains until released, then fades
   * over `release` (seconds). The filter is steady (no pluck).
   * Returns {release(t), follow(semitones, scale, t, glide)}: `follow` slides the
   * whole note by `semitones` and sets its level to `scale` (0..1), over `glide` s.
   */
  padVoice(note, velocity, time, {
    wave = this.wave, detune = 0, level = 1, cutoff = this.cutoff, resonance = this.resonance,
    out = this.master, layers = null, attack = 0.6, release = 1.5,
    adsr = null, // a decay and sustain for the amp, and a filter envelope (the swell is `attack`, the fade `release`)
  } = {}) {
    const ctx = this.ctx;
    const t0 = Math.max(time, ctx.currentTime);
    const peak = Math.pow(velocity / 127, 1.5) * 0.35 * level * 0.7;
    // With an envelope (the Analog poly): the live voice, the pad's swell its attack and its fade
    // its release; the filter's envelope swells no faster than the pad does.
    if (adsr) return this._envVoice(note, velocity, t0, peak, { wave, detune, cutoff, resonance, out, layers, adsr: { ...adsr, a: attack, r: release }, pad: true });
    const e = null;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = resonance;
    filter.frequency.value = Math.max(30, cutoff);
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0, t0);
    amp.gain.linearRampToValueAtTime(peak, t0 + Math.max(0.005, attack));
    // Following the sequencer: a level trim after the swell, and one pitch offset
    // (in cents) added to every oscillator's detune.
    const trim = ctx.createGain();
    const press = ctx.createGain(); // aftertouch: a little louder as you press
    filter.connect(amp).connect(press).connect(trim).connect(out);
    const sources = this._stack(note, t0, layers || [{ wave, gain: 1, detune }], filter, amp);
    const bend = ctx.createConstantSource();
    bend.offset.value = 0;
    for (const src of sources) if (src.detune) bend.connect(src.detune);
    bend.start(t0);
    sources.push(bend);
    let released = false;
    let liveCents = 0; // the cutoff turned while held (with an envelope)
    let pressCents = 0; // aftertouch
    return {
      /** Aftertouch 0..1: opens the filter (up to `octaves`) and lifts the level a little. */
      /** Turned while held: the filter glides to the new cutoff and resonance. */
      setFilter: (hz, q, t) => {
        const at = Math.max(t, ctx.currentTime);
        if (e) { liveCents = 1200 * Math.log2(Math.max(30, hz) / Math.max(30, cutoff)); filter.detune.setTargetAtTime(liveCents + pressCents, at, 0.015); }
        else filter.frequency.setTargetAtTime(Math.max(30, hz), at, 0.015);
        filter.Q.setTargetAtTime(q, at, 0.015);
      },
      pressure: (p, t, octaves = 2) => {
        const at = Math.max(t, ctx.currentTime);
        pressCents = p * octaves * 1200;
        filter.detune.setTargetAtTime(liveCents + pressCents, at, 0.02);
        press.gain.setTargetAtTime(1 + p * 0.35, at, 0.02);
      },
      follow: (semitones, scale, t, glide = 0.03) => {
        if (released) return;
        const at = Math.max(t, ctx.currentTime);
        const tau = Math.max(0.002, glide / 3); // ~95% of the way there after `glide`
        bend.offset.setTargetAtTime(semitones * 100, at, tau);
        trim.gain.setTargetAtTime(scale, at, Math.max(0.004, tau));
      },
      release: (t) => {
        if (released) return;
        released = true;
        const at = Math.max(t, ctx.currentTime);
        if (amp.gain.cancelAndHoldAtTime) amp.gain.cancelAndHoldAtTime(at);
        else {
          // No cancel-and-hold (Firefox): hold where the swell has got to, not the peak.
          const reached = peak * Math.min(1, (at - t0) / Math.max(0.005, attack));
          // Cancelling drops the unfinished swell ramp, so re-add it up to the release point.
          amp.gain.cancelScheduledValues(at);
          amp.gain.linearRampToValueAtTime(reached, at);
        }
        amp.gain.setTargetAtTime(0, at, Math.max(0.01, release / 4));
        if (e) { filter.frequency.cancelAndHoldAtTime?.(at); filter.frequency.setTargetAtTime(e.base, at, Math.max(0.005, e.fr / 3)); }
        for (const src of sources) { try { src.stop(at + Math.max(0.05, release, e ? e.fr : 0) * 1.6); } catch { /* stopped */ } }
      },
    };
  }

  /** One free-running LFO shared by every pulse-width-modulated note. */
  get pwmLfo() {
    if (!this._pwmLfo) {
      this._pwmLfo = this.ctx.createOscillator();
      this._pwmLfo.type = 'triangle';
      this._pwmLfo.frequency.value = 0.8;
      this._pwmLfo.start();
    }
    return this._pwmLfo;
  }

  setPwmRate(hz) {
    this.pwmLfo.frequency.setTargetAtTime(hz, this.ctx.currentTime, 0.05);
  }

  get pulseShape() {
    if (!this._pulseShape) this._pulseShape = pulseCurve();
    return this._pulseShape;
  }

  /** Lazily-built shared resources for the west-coast voice. */
  get foldShape() {
    if (!this._foldShape) this._foldShape = foldCurve();
    return this._foldShape;
  }

  /** The folder's output roll-off: one pole, as the circuit's. */
  foldTone() {
    const a = 1 - Math.exp((-2 * Math.PI * FOLD_TONE) / this.ctx.sampleRate);
    return this.ctx.createIIRFilter([a], [1, a - 1]);
  }

  get spikeWave() {
    if (!this._spike) {
      // Equal-amplitude cosine harmonics → a narrow pulse ("spike").
      const n = 40;
      const real = new Float32Array(n).fill(1);
      real[0] = 0;
      this._spike = this.ctx.createPeriodicWave(real, new Float32Array(n));
    }
    return this._spike;
  }

  /**
   * West-coast style voice: a sine core through a wavefolder (Timbre), crossfaded
   * (Shape) with a second waveform, into a low-pass gate whose filter and VCA can
   * share one vactrol-like control (Combo).
   * opts: {wave, detune, level, cutoff, shape 0..1, timbre 0..1, lpg 'combo'|'lp'|'vca',
   *        resonance, out, mono, mod}
   * `timbreEnv` 0..1: the strike pushes the folder further open, falling back with the gate.
   * `drift`: a few cents of an analog oscillator's wander from note to note.
   * `mod` = {type 'am'|'fm'|'ring', depth 0..1, note, detune, wave}: a modulator at oscillator
   * 2's pitch that amplitude- or frequency-modulates this voice.
   * Combo / VCA: the note is a strike that decays at once; the cutoff sets how far the
   * gate opens and therefore how loud, bright (Combo) and long it is. Gate time is ignored.
   * LP: the note holds for the gate time (`duration`), then stops.
   * `mono` names a monophonic line: a new note on it cuts off that line's previous
   * note (including its decay tail) with a short fade.
   */
  playWest(note, velocity, time, duration, {
    wave = this.wave, detune = 0, level = 1, cutoff = this.cutoff,
    shape = 0.5, timbre = 0, lpg = 'combo', resonance = 1, out = this.master, mono = null, mod = null,
    timbreEnv = 0, drift = 0,
    attack: attackTime = 0.004, release = 0.015, // seconds: fade-in, and extra tail
  } = {}) {
    const ctx = this.ctx;
    const t0 = Math.max(time, ctx.currentTime);
    const tOff = t0 + Math.max(0.01, duration);
    const freq = mtof(note);
    const vel = velocity / 127;
    // One oscillator core that never stops running: each strike opens the gate on it wherever in
    // its cycle it is (it starts, unheard, up to a cycle early), and a hair off its last tuning.
    const early = Math.max(ctx.currentTime, t0 - Math.random() / Math.max(20, freq));
    const wander = (Math.random() * 2 - 1) * drift;
    const before = mono ? this.monoLines.get(mono) : null;
    const left = before?.levelAt?.(t0) ?? 0; // how open the gate still is from the note before

    // Sine core → wavefolder.
    const sine = ctx.createOscillator();
    sine.frequency.setValueAtTime(freq, early);
    sine.detune.setValueAtTime(detune + wander, early);
    const drive = ctx.createGain();
    drive.gain.value = foldDrive(timbre);
    const folder = ctx.createWaveShaper();
    folder.curve = this.foldShape;
    folder.oversample = '4x';
    const tone = this.foldTone();

    // Second waveform.
    const other = ctx.createOscillator();
    if (wave === 'spike') other.setPeriodicWave(this.spikeWave);
    else other.type = wave;
    other.frequency.setValueAtTime(freq, early);
    other.detune.setValueAtTime(detune + wander, early);

    // Equal-power crossfade: Shape 0 = folded sine only, 1 = the other wave only.
    const x = Math.min(1, Math.max(0, shape));
    const sineGain = ctx.createGain();
    sineGain.gain.value = Math.cos((x * Math.PI) / 2);
    const otherGain = ctx.createGain();
    otherGain.gain.value = Math.sin((x * Math.PI) / 2) * (wave === 'spike' ? 2.4 : 1); // a spike carries little energy

    // Low-pass gate.
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = resonance;
    const amp = ctx.createGain();
    amp.gain.value = 0;

    const floor = 40; // fully closed filter
    // The gate's shape from the controls: worked out again (and re-planned from now) when they move.
    let g = null;
    const shapeGate = () => {
      const opening = gateOpening(cutoff);
      const struck = lpg !== 'lp';
      // Release lengthens the tail: added to the strike's ring, or the fade after an LP note's gate.
      const fall = vactrolFall(strikeDecay(opening) + Math.max(0, release), vel, left);
      const ring = fall.ring;
      const rise = Math.max(0.002, attackTime);
      const attackEnd = struck ? t0 + rise : Math.min(t0 + rise, tOff - 0.001); // an LP note finishes its fade-in in its gate
      return {
        struck, attackEnd, fall, // ~-33 dB after `ring` seconds
        open: lpg === 'vca' ? 18000 : floor * Math.pow(cutoff / floor, 0.55 + 0.45 * vel),
        peak: Math.pow(vel, 1.5) * 0.35 * level * (struck ? comboLevel(opening) : 1),
        relTau: Math.max(0.012, release / 4),
        end: struck ? attackEnd + ring * 1.9 : tOff + Math.max(0.1, release * 1.6),
      };
    };
    let cutAt = null; // cut off by the next note on its mono line
    let allOscs = [];
    let line = null;
    /** Write the gate's filter and loudness from `from` on. */
    const plan = (from) => {
      g = shapeGate();
      if (g.struck) {
        // Strike: open fast, then filter (Combo) and loudness fall together at once.
        const shut = lpg === 'vca' ? g.open : floor;
        const bend = g.attackEnd + g.fall.bend;
        planEnvelope(filter.frequency, from, { t0, start: shut + (g.open - shut) * left, attackEnd: g.attackEnd, peak: g.open, attackShape: 'linear', sustain: shut, decayTau: g.fall.fTau, tail: { at: bend, tau: g.fall.fTail } });
        planEnvelope(amp.gain, from, { t0, start: 0, attackEnd: g.attackEnd, peak: g.peak, attackShape: 'linear', sustain: 0, decayTau: g.fall.aTau, tail: { at: bend, tau: g.fall.aTail } });
      } else {
        // LP: hold for exactly the gate time, then close over the release.
        planEnvelope(filter.frequency, from, {
          t0, start: floor, attackEnd: g.attackEnd, peak: g.open, attackShape: 'linear',
          sustain: floor + (g.open - floor) * 0.8, decayTau: 0.12, off: tOff, floor, releaseTau: g.relTau,
        });
        planEnvelope(amp.gain, from, {
          t0, start: 0, attackEnd: g.attackEnd, peak: g.peak, attackShape: 'linear', sustain: g.peak, decayTau: 0.01, off: tOff, floor: 0, releaseTau: g.relTau,
        });
      }
      // The folder, pushed open by the strike and falling back with it.
      if (timbreEnv > 0) {
        planEnvelope(drive.gain, from, {
          t0, start: foldDrive(timbre), attackEnd: g.attackEnd, peak: foldDrive(timbre + timbreEnv * (0.4 + 0.6 * vel)), attackShape: 'linear',
          sustain: foldDrive(timbre), decayTau: g.struck ? g.fall.aTau * 1.3 : 0.18,
        });
      }
      if (cutAt === null) for (const osc of allOscs) { try { osc.stop(g.end); } catch { /* stopped */ } }
      if (line) line.end = g.end;
    };
    const end = shapeGate().end;

    // AM stage between the oscillator mix and the gate (unity gain when unused).
    const amNode = ctx.createGain();
    sine.connect(drive).connect(folder).connect(tone).connect(sineGain).connect(amNode);
    other.connect(otherGain).connect(amNode);
    amNode.connect(filter);

    // Modulator (oscillator 2's pitch and wave) → FM on both oscillators, or AM.
    let modOsc = null;
    let modGain = null;
    let modFreq = 0;
    const modType = mod && mod.depth > 0 && ['am', 'fm', 'ring'].includes(mod.type) ? mod.type : null;
    if (modType) {
      modFreq = mtof(mod.note);
      modOsc = ctx.createOscillator();
      if (mod.wave === 'spike') modOsc.setPeriodicWave(this.spikeWave);
      else modOsc.type = mod.wave || 'sine';
      modOsc.frequency.setValueAtTime(modFreq, early);
      modOsc.detune.setValueAtTime(mod.detune || 0, early);
      modGain = ctx.createGain();
      modOsc.connect(modGain);
      if (modType === 'fm') {
        modGain.gain.value = fmDeviation(mod.depth, modFreq);
        modGain.connect(sine.frequency);
        modGain.connect(other.frequency);
      } else {
        const { base, swing } = (modType === 'ring' ? ringGains : amGains)(mod.depth);
        amNode.gain.value = base;
        modGain.gain.value = swing;
        modGain.connect(amNode.gain);
      }
    }
    allOscs = modOsc ? [sine, other, modOsc] : [sine, other];
    // The choke sits after the gate so a later note on the same mono line can cut
    // this one off without touching its own envelope automation.
    const choke = ctx.createGain();
    filter.connect(amp).connect(choke).connect(out);
    if (mono) {
      this.monoLines.get(mono)?.cut(t0);
      this.monoLines.set(mono, line = {
        start: t0,
        end,
        freq,
        oscs: [sine, other],
        modOsc,
        modGain,
        modType,
        modFreq,
        modDepth: modType ? mod.depth : 0,
        /** How open the gate still is at `t` (0..1), for the next strike. */
        levelAt: (t) => {
          if (!g?.struck || t <= g.attackEnd) return g?.struck ? 1 : 0;
          const d = t - g.attackEnd;
          return Math.exp(-Math.min(d, g.fall.bend) / g.fall.aTau - Math.max(0, d - g.fall.bend) / g.fall.aTail);
        },
        cut: (at) => {
          cutAt = at;
          const fade = 0.003;
          const from = Math.max(t0, at - fade);
          choke.gain.setValueAtTime(1, from);
          choke.gain.linearRampToValueAtTime(0, Math.max(from + 0.001, at));
          for (const osc of allOscs) {
            try { osc.stop(at + 0.01); } catch { /* already stopped */ }
          }
        },
      });
    }
    for (const osc of allOscs) {
      osc.start(early);
      const voice = { osc, amp };
      this.voices.add(voice);
      osc.onended = () => {
        this.voices.delete(voice);
        if (osc === sine) amp.disconnect();
      };
    }
    plan(t0);
    const handle = {
      get end() { return cutAt ?? g.end; },
      /**
       * The controls moved while it sounds: {wave, shape, timbre, cutoff, resonance, detune, lpg,
       * attack, release}. The oscillators follow at once; the gate is re-planned from now.
       */
      update: (o, t = ctx.currentTime) => {
        const now = Math.max(t, ctx.currentTime);
        if (now >= handle.end) return;
        if (o.wave !== undefined && o.wave !== wave) {
          wave = o.wave;
          if (wave === 'spike') other.setPeriodicWave(this.spikeWave); else other.type = wave;
        }
        if (o.shape !== undefined || o.wave !== undefined) {
          shape = Math.min(1, Math.max(0, o.shape ?? shape));
          sineGain.gain.setTargetAtTime(Math.cos((shape * Math.PI) / 2), now, 0.015);
          otherGain.gain.setTargetAtTime(Math.sin((shape * Math.PI) / 2) * (wave === 'spike' ? 2.4 : 1), now, 0.015);
        }
        if (o.timbre !== undefined) timbre = o.timbre;
        if (o.timbreEnv !== undefined) timbreEnv = o.timbreEnv;
        if (timbreEnv <= 0) drive.gain.setTargetAtTime(foldDrive(timbre), now, 0.015);
        // Its modulation oscillator, while the kind of modulation stays the same.
        if (o.mod && modOsc && o.mod.type === modType) {
          modFreq = mtof(o.mod.note);
          modOsc.frequency.setTargetAtTime(modFreq, now, 0.015);
          if (o.mod.wave && o.mod.wave !== 'spike') modOsc.type = o.mod.wave;
          if (modType === 'fm') modGain.gain.setTargetAtTime(fmDeviation(o.mod.depth, modFreq), now, 0.015);
          else {
            const { base, swing } = (modType === 'ring' ? ringGains : amGains)(o.mod.depth);
            amNode.gain.setTargetAtTime(base, now, 0.015);
            modGain.gain.setTargetAtTime(swing, now, 0.015);
          }
        }
        if (o.detune !== undefined) for (const osc of [sine, other]) osc.detune.setTargetAtTime(o.detune + wander, now, 0.015);
        if (o.resonance !== undefined) filter.Q.setTargetAtTime(o.resonance, now, 0.015);
        if (o.cutoff !== undefined) cutoff = o.cutoff;
        if (o.lpg !== undefined) lpg = o.lpg;
        if (o.attack !== undefined) attackTime = o.attack;
        if (o.release !== undefined) release = o.release;
        plan(now);
      },
    };
    return handle;
  }

  /**
   * Move whatever is still ringing on a mono line to `note` at time `at`, without
   * re-striking it (a fast 6 ms glide, so there is no click). Returns false when
   * the line's last note has already finished.
   */
  /** Harmonics of a plucked string: strong low partials, falling away fast (warm, round). */
  get bassWave() {
    if (!this._bassWave) {
      const n = 24;
      const real = new Float32Array(n);
      const imag = new Float32Array(n);
      for (let k = 1; k < n; k++) imag[k] = (k % 2 ? 1 : 0.75) / Math.pow(k, 1.7);
      this._bassWave = this.ctx.createPeriodicWave(real, imag);
    }
    return this._bassWave;
  }

  /** A short burst of noise, shared: the finger on the string. */
  get pluckNoise() {
    if (!this._pluckNoise) {
      const len = Math.round(this.ctx.sampleRate * 0.04);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      this._pluckNoise = buf;
    }
    return this._pluckNoise;
  }

  /**
   * Upright (double) bass: a plucked string. The note starts a hair sharp and settles
   * (the pluck), with a short finger noise; its brightness fades as it rings, and low
   * notes ring longer than high ones. It rings until `duration` is over or, on a `mono`
   * line, until the next note (like a bassist moving to the next note).
   * opts: {level, out, mono, tone 0..1 (dark–bright), decay s (how long a low E rings)}
   */
  playBass(note, velocity, time, duration, { level = 1, out = this.master, mono = null, tone = 0.5, decay = 2.2 } = {}) {
    const ctx = this.ctx;
    const t0 = Math.max(time, ctx.currentTime);
    const freq = mtof(note);
    const vel = velocity / 127;
    const ring = Math.max(0.25, decay * Math.pow(2, -(note - 28) / 18)); // E1 rings longest
    const tOff = t0 + Math.max(0.05, Math.min(duration, ring * 1.5));
    const end = tOff + 0.25;
    const peak = Math.pow(vel, 1.2) * 0.5 * level;

    const string = ctx.createOscillator();
    string.setPeriodicWave(this.bassWave);
    const body = ctx.createOscillator(); // the wood's low sine
    body.type = 'sine';
    for (const o of [string, body]) {
      o.frequency.setValueAtTime(freq * Math.pow(2, (14 + 10 * vel) / 1200), t0); // the pluck pulls it sharp
      o.frequency.exponentialRampToValueAtTime(freq, t0 + 0.05);
    }
    const bodyGain = ctx.createGain();
    bodyGain.gain.value = 0.55;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 0.8;
    const bright = Math.min(6000, freq * (5 + 12 * tone * (0.5 + vel)));
    const dark = Math.min(2500, freq * (2 + 3 * tone));
    filter.frequency.setValueAtTime(bright, t0);
    filter.frequency.setTargetAtTime(dark, t0 + 0.01, 0.18 + 0.2 * tone);
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0, t0);
    amp.gain.linearRampToValueAtTime(peak, t0 + 0.004);
    amp.gain.setTargetAtTime(peak * 0.55, t0 + 0.004, 0.06); // the initial thump settles
    amp.gain.setTargetAtTime(0, t0 + 0.08, ring / 4);
    amp.gain.cancelScheduledValues(tOff);
    amp.gain.setTargetAtTime(0, tOff, 0.05); // the player damps the string
    string.connect(filter);
    body.connect(bodyGain).connect(filter);
    // The finger: a soft click of filtered noise at the start.
    const click = ctx.createBufferSource();
    click.buffer = this.pluckNoise;
    const clickF = ctx.createBiquadFilter();
    clickF.type = 'bandpass';
    clickF.frequency.value = 700 + 900 * tone;
    clickF.Q.value = 0.9;
    const clickG = ctx.createGain();
    clickG.gain.value = peak * (0.25 + 0.35 * tone);
    click.connect(clickF).connect(clickG);
    const choke = ctx.createGain();
    filter.connect(amp).connect(choke).connect(out);
    clickG.connect(choke);
    const oscs = [string, body];
    if (mono) {
      this.monoLines.get(mono)?.cut(t0);
      this.monoLines.set(mono, {
        start: t0, end, freq, oscs, modOsc: null, modGain: null, modType: null, modFreq: 0, modDepth: 0,
        cut: (at) => {
          const from = Math.max(t0, at - 0.004);
          choke.gain.setValueAtTime(1, from);
          choke.gain.linearRampToValueAtTime(0, Math.max(from + 0.001, at));
          for (const o of oscs) { try { o.stop(at + 0.01); } catch { /* stopped */ } }
        },
      });
    }
    click.start(t0);
    for (const o of oscs) {
      o.start(t0);
      o.stop(end);
      const voice = { osc: o, amp };
      this.voices.add(voice);
      o.onended = () => {
        this.voices.delete(voice);
        if (o === string) { amp.disconnect(); choke.disconnect(); }
      };
    }
    return {
      end,
      /** Tone and Decay moved while it rings: its brightness and its ring follow from now. */
      update: (o, t = ctx.currentTime) => {
        const now = Math.max(t, ctx.currentTime, t0 + 0.08);
        if (now >= tOff) return;
        const tn = o.tone ?? tone;
        const dk = o.decay ?? decay;
        filter.frequency.cancelAndHoldAtTime(now);
        filter.frequency.setTargetAtTime(Math.min(2500, freq * (2 + 3 * tn)), now, 0.05);
        const ring2 = Math.max(0.25, dk * Math.pow(2, -(note - 28) / 18));
        amp.gain.cancelAndHoldAtTime(now);
        amp.gain.setTargetAtTime(0, now, ring2 / 4);
        amp.gain.setTargetAtTime(0, tOff, 0.05); // the player damps the string
      },
    };
  }

  retune(mono, note, at, modNote = null) {
    const line = this.monoLines.get(mono);
    if (!line || at <= line.start || at >= line.end) return false;
    const glide = (param, from, to) => {
      param.setValueAtTime(from, at);
      param.exponentialRampToValueAtTime(to, at + 0.006);
    };
    const f = mtof(note);
    for (const osc of line.oscs) glide(osc.frequency, line.freq, f);
    line.freq = f;
    // The modulator follows oscillator 2's new pitch; FM depth scales with it.
    if (line.modOsc && modNote !== null) {
      const mf = mtof(modNote);
      glide(line.modOsc.frequency, line.modFreq, mf);
      if (line.modType === 'fm') {
        glide(line.modGain.gain, fmDeviation(line.modDepth, line.modFreq), fmDeviation(line.modDepth, mf));
      }
      line.modFreq = mf;
    }
    return true;
  }

  /**
   * DX7-style FM voice: sine carriers each frequency-modulated by a sine at a ratio
   * of the note (deviation = index × modulator Hz), no filter.
   * kind 'ep': electric piano. A 1:1 "body" pair whose index falls as the note rings,
   *   plus a 1:14 "tine" pair that gives the metallic strike and dies in a few ms.
   *   It decays on its own (shorter up the keyboard) and is damped at release.
   * kind 'pad': three detuned pairs (1:1, 2:1 an octave up, 1:3 shimmer) whose index
   *   swells in with the attack, with a gentle delayed vibrato. Holds until released.
   * kind 'organ': the 90s house organ. Organ harmonics (1, 2, 3, 4, 6 and 8 times the note,
   *   the upper ones with Brightness) with a touch of 1:1 FM for its hollow buzz; a "bite" at the
   *   start (the 2nd and 3rd harmonics and the level jump and settle within a fifth of a second, the
   *   punchy stab of a house piano-organ riff) and a key click. Holds until released, let go quickly.
   * opts: {level, out, bright 0..1, bell 0..1 (EP tine), decay s (EP), attack s, release s,
   *   bite 0..1, click 0..1, orgDecay s (to the sustain level), orgSustain 0..1 (organ: its
   *   ADSR is attack, orgDecay, orgSustain and release), at (the aftertouch amounts)}
   * Returns {release(t), follow(semitones, scale, t, glide)} like padVoice.
   */
  fmVoice(note, velocity, time, {
    kind = 'ep', level = 1, out = this.master, bright = 0.5, bell = 0.5, decay = 2.5, spread = 1,
    attack = kind === 'pad' ? 0.6 : 0.002, release = kind === 'pad' ? 1.5 : kind === 'organ' ? 0.07 : 0.25,
    bite = 0.6, click = 0.5, orgDecay = 0.36, orgSustain = 1,
    at = null, // poly aftertouch amounts {bright 0..1 (up to 3× the modulation), vib 0..1 (up to 40 cents), level 0..1 (up to +6 dB)}
  } = {}) {
    const ctx = this.ctx;
    const t0 = Math.max(time, ctx.currentTime);
    const f = mtof(note);
    const vel = velocity / 127;
    const nyq = ctx.sampleRate * 0.45;
    const amp = ctx.createGain();
    const trim = ctx.createGain();
    const press = ctx.createGain(); // aftertouch: level
    amp.connect(press).connect(trim).connect(out);
    const brights = []; // aftertouch / live Brightness: each pair's modulation depth
    let brightScale = 1;
    let pressNow = 0;
    const bend = ctx.createConstantSource(); // follow: cents added to every oscillator
    bend.offset.value = 0;
    const sources = [bend];
    // Aftertouch vibrato (this key's own), silent until pressed in.
    const atLfo = ctx.createOscillator();
    atLfo.frequency.value = 5;
    const atVib = ctx.createGain();
    atVib.gain.value = 0;
    atLfo.connect(atVib);
    sources.push(atLfo);
    const atOf = () => ({ bright: 0.5, vib: 0, level: 0.3, ...(at || {}) });
    const osc = (hz, detune = 0) => {
      const o = ctx.createOscillator();
      o.frequency.value = Math.min(nyq, hz);
      o.detune.value = detune;
      bend.connect(o.detune);
      sources.push(o);
      return o;
    };
    /** One modulator → carrier pair into `amp`; returns the index and output gains. */
    // `spread` scales the layers' deliberate detuning and the vibrato (0 = pure, beatless).
    const pair = (carrierRatio, modRatio, gain, detune0 = 0) => {
      const detune = detune0 * spread;
      const car = osc(f * carrierRatio, detune);
      const mod = osc(f * modRatio, detune);
      const index = ctx.createGain(); // Hz of deviation
      const out = ctx.createGain();
      out.gain.value = gain;
      const bright = ctx.createGain();
      brights.push(bright);
      mod.connect(index).connect(bright).connect(car.frequency);
      car.connect(out).connect(amp);
      return { index, out, modHz: Math.min(nyq, f * modRatio) };
    };
    let peak;
    // Lower notes ring longer, like a real tine piano (and the DX7's rate scaling).
    const ringOf = (dk) => Math.max(0.2, dk * Math.pow(2, -(note - 60) / 24));
    let ring = ringOf(decay);
    let swell = Math.max(0.05, attack);
    if (kind === 'ep') {
      peak = Math.pow(vel, 1.2) * 0.32 * level;
      const body = pair(1, 1, 1);
      const bodyIndex = (0.5 + 1.6 * bright) * (0.4 + 0.6 * vel);
      body.index.gain.setValueAtTime(bodyIndex * body.modHz, t0);
      body.index.gain.setTargetAtTime(bodyIndex * 0.25 * body.modHz, t0, ring / 5);
      const tine = pair(1, 14, 0.55, 3);
      const tineIndex = bell * (1 + 3 * bright) * (0.3 + 0.7 * vel);
      tine.index.gain.setValueAtTime(tineIndex * tine.modHz, t0);
      tine.index.gain.setTargetAtTime(0, t0, 0.012 + 0.02 * (1 - bright));
      tine.out.gain.setValueAtTime(0.55, t0);
      tine.out.gain.setTargetAtTime(0, t0, ring / 8);
    } else if (kind === 'organ') {
      peak = Math.pow(vel, 0.7) * 0.4 * level; // (an organ barely follows velocity)
      // The harmonics: [ratio, level, bite boost]. The 2nd and 3rd jump at the attack and settle.
      const bites = (0.09 + 0.06 * bite) * Math.pow(2, -(note - 60) / 36); // quicker up the keys
      const partials = [[1, 1, 0], [2, 0.75, 1.1], [3, 0.5, 0.9], [4, 0.32 * (0.4 + bright), 0.3], [6, 0.16 * bright, 0], [8, 0.12 * bright, 0]];
      for (const [r, g, b] of partials) {
        if (!g || f * r > nyq) continue;
        const o = osc(f * r, spread * (r % 2 ? 1.5 : -1.5)); // (a hair apart: the drawbars' slight beat)
        const gain = ctx.createGain();
        gain.gain.setValueAtTime((g + b * bite) * 0.36, t0);
        gain.gain.setTargetAtTime(g * 0.36, t0 + 0.004, bites);
        o.connect(gain).connect(amp);
      }
      // A little 1:1 FM on the fundamental: the hollow, buzzy edge (more with Brightness).
      const buzz = pair(1, 1, 0.25);
      buzz.index.gain.setValueAtTime((0.35 + 0.9 * bright) * buzz.modHz, t0);
      // The key click: a high, quickly gone partial pair at the very start.
      if (click > 0) {
        const k = pair(Math.min(16, nyq / f), 7, 0.5 * click, 0);
        k.index.gain.setValueAtTime(2.5 * k.modHz, t0);
        k.index.gain.setTargetAtTime(0, t0, 0.004);
        k.out.gain.setValueAtTime(0.5 * click, t0);
        k.out.gain.setTargetAtTime(0, t0, 0.005);
      }
    } else {
      peak = Math.pow(vel, 1.5) * 0.22 * level;
      const pairs = [
        [pair(1, 1, 1, -6), 0.4 + 1.6 * bright],
        [pair(2, 1, 0.3, 7), 0.2 + 0.8 * bright],
        [pair(1, 3, 0.35, 4), 0.1 + 0.9 * bright],
      ];
      for (const [p, idx] of pairs) {
        p.index.gain.setValueAtTime(idx * 0.15 * p.modHz, t0);
        p.index.gain.linearRampToValueAtTime(idx * p.modHz, t0 + swell * 1.5);
        p.index.gain.setTargetAtTime(idx * 0.7 * p.modHz, t0 + swell * 1.5, 1.5);
      }
      // Vibrato that eases in after the swell.
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 4.8;
      const vib = ctx.createGain();
      vib.gain.setValueAtTime(0, t0);
      vib.gain.linearRampToValueAtTime(5 * spread, t0 + swell + 1);
      lfo.connect(vib);
      for (const o of sources) if (o.detune) vib.connect(o.detune);
      sources.push(lfo);
    }
    // The loudness, planned from the start and again whenever a control moves: the E.Piano
    // strikes and rings away over its Decay; the Pad swells in and holds. Both fade on release.
    let off = null;
    let end = Infinity;
    const plan = (from) => {
      if (kind === 'ep') {
        planEnvelope(amp.gain, from, { t0, start: 0, attackEnd: t0 + 0.002, peak, attackShape: 'linear', sustain: 0, decayTau: ring / 3, off, floor: 0, releaseTau: Math.max(0.01, release / 4) });
      } else if (kind === 'organ') {
        // Its ADSR: in over the Attack, down over the Decay to the Sustain (lower still by the
        // Bite: the punch settles), held, and let go over the Release.
        planEnvelope(amp.gain, from, { t0, start: 0, attackEnd: t0 + Math.max(0.001, attack), peak, attackShape: 'linear', sustain: peak * orgSustain * (1 - 0.35 * bite), decayTau: Math.max(0.005, orgDecay / 3), off, floor: 0, releaseTau: Math.max(0.01, release / 4) });
      } else {
        planEnvelope(amp.gain, from, { t0, start: 0, attackEnd: t0 + swell, peak, attackShape: 'linear', sustain: peak, decayTau: 0.1, off, floor: 0, releaseTau: Math.max(0.01, release / 4) });
      }
      if (off !== null) {
        end = Math.max(off, from) + Math.max(0.05, release) * 1.6;
        for (const src of sources) { try { src.stop(end); } catch { /* stopped */ } }
      }
    };
    plan(t0);
    // Every source is a voice, so panic stops them all (modulators and LFO included).
    for (const o of sources) if (o.detune && o !== atLfo) atVib.connect(o.detune);
    for (const src of sources) {
      src.start(t0);
      const voice = { osc: src, amp };
      this.voices.add(voice);
      src.onended = () => { this.voices.delete(voice); if (src === sources[0]) amp.disconnect(); };
    }
    let released = false;
    const handle = {
      get end() { return end; },
      release: (t) => {
        if (released) return;
        released = true;
        off = Math.max(t, t0);
        plan(ctx.currentTime);
      },
      /** The controls moved while it sounds: {bright, decay (E.Piano), attack, release}. */
      update: (o, t = ctx.currentTime) => {
        const now = Math.max(t, ctx.currentTime);
        if (now >= end) return;
        if (o.bright !== undefined) handle.setBright(o.bright, now);
        if (o.decay !== undefined) ring = ringOf(o.decay);
        if (o.attack !== undefined) { swell = Math.max(0.05, o.attack); attack = o.attack; }
        if (o.release !== undefined) release = o.release;
        if (o.orgDecay !== undefined) orgDecay = o.orgDecay;
        if (o.orgSustain !== undefined) orgSustain = o.orgSustain;
        if (o.at !== undefined) { at = o.at; if (pressNow) handle.pressure(pressNow, now); }
        plan(now);
      },
      /** Poly aftertouch 0..1 on this note's key: deeper modulation (brighter, more bell), vibrato and louder, by `at`. */
      pressure: (p, t) => {
        const when = Math.max(t, ctx.currentTime);
        pressNow = Math.max(0, Math.min(1, p));
        const a = atOf();
        for (const g of brights) g.gain.setTargetAtTime((1 + pressNow * a.bright * 3) * brightScale, when, 0.02);
        press.gain.setTargetAtTime(1 + pressNow * a.level, when, 0.02);
        atVib.gain.setTargetAtTime(pressNow * a.vib * 40, when, 0.02);
      },
      /** Brightness turned while held: modulation depth scaled from where the note started. */
      setBright: (b, t) => {
        const at = Math.max(t, ctx.currentTime);
        brightScale = (0.4 + 1.6 * b) / (0.4 + 1.6 * bright);
        for (const g of brights) g.gain.setTargetAtTime((1 + pressNow * atOf().bright * 3) * brightScale, at, 0.02);
      },
      follow: (semitones, scale, t, glide = 0.03) => {
        if (released) return;
        const at = Math.max(t, ctx.currentTime);
        const tau = Math.max(0.002, glide / 3);
        bend.offset.setTargetAtTime(semitones * 100, at, tau);
        trim.gain.setTargetAtTime(scale, at, Math.max(0.004, tau));
      },
    };
    return handle;
  }

  /** Quickly fade and kill every sounding or scheduled voice. */
  panic() {
    const now = this.ctx.currentTime;
    this.monoLines.clear();
    for (const { osc, amp } of this.voices) {
      amp.gain.cancelScheduledValues(now);
      amp.gain.setTargetAtTime(0, now, 0.01);
      try {
        osc.stop(now + 0.05);
      } catch {
        /* already stopped */
      }
    }
  }
}

/**
 * Classic two-voice stereo chorus: the signal is mixed with two copies whose
 * short delays (~12/18 ms) are swept by slow LFOs, panned left and right.
 */
export class Chorus {
  constructor(ctx, destination) {
    this.ctx = ctx;
    this.input = ctx.createGain();
    this.dry = ctx.createGain();
    this.wet = ctx.createGain();
    this.input.connect(this.dry).connect(destination);
    this.wet.connect(destination);
    this.lfos = [];
    this.depths = [];
    [[0.012, -0.85, 1], [0.018, 0.85, 0.87]].forEach(([base, pan, rateMul]) => {
      const delay = ctx.createDelay(0.05);
      delay.delayTime.value = base;
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      const depth = ctx.createGain();
      lfo.connect(depth).connect(delay.delayTime);
      const panner = ctx.createStereoPanner();
      panner.pan.value = pan;
      this.input.connect(delay).connect(panner).connect(this.wet);
      lfo.start();
      this.lfos.push({ lfo, rateMul });
      this.depths.push(depth);
    });
    this.setMix(0.5);
    this.setRate(0.6);
    this.setDepth(0.5);
  }

  /** 0 = dry only, 1 = full chorus; overall loudness stays roughly even. */
  setMix(m) {
    const now = this.ctx.currentTime;
    this.dry.gain.setTargetAtTime(1 - 0.5 * m, now, 0.02);
    this.wet.gain.setTargetAtTime(0.75 * m, now, 0.02);
  }

  /** LFO speed in Hz (the two voices run at slightly different speeds). */
  setRate(hz) {
    for (const { lfo, rateMul } of this.lfos) lfo.frequency.setTargetAtTime(hz * rateMul, this.ctx.currentTime, 0.05);
  }

  /** 0..1 → up to ±5 ms of delay sweep. */
  setDepth(d) {
    for (const g of this.depths) g.gain.setTargetAtTime(d * 0.005, this.ctx.currentTime, 0.05);
  }
}

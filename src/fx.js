// Shared send effects: a tempo-synced (optionally ping-pong) delay and a
// convolution reverb with a generated stereo impulse response.

import { PPQN, RATES } from './core.js?v=538';

export const DELAY_TIMES = ['1/16', '1/16D', '1/8T', '1/8', '1/8D', '1/4T', '1/4', '1/4D', '1/2', '1/2D'];
const EXTRA_PULSES = { '1/4T': 16, '1/4D': 36, '1/2': 48, '1/2D': 72 };
const MAX_DELAY = 4; // seconds

/** Seconds for a note-value delay at a tempo. */
export function delaySeconds(division, bpm) {
  const pulses = RATES[division] ?? EXTRA_PULSES[division] ?? RATES['1/8'];
  return Math.min(MAX_DELAY, (pulses / PPQN) * (60 / Math.max(1, bpm)));
}

/**
 * Fill stereo impulse-response channels: decorrelated noise under an exponential
 * decay reaching −60 dB at `seconds`, with the high end dying faster ("damping")
 * by blending toward a running average as time goes on.
 */
/**
 * The reverb's characters: how its tail darkens (damping: how fast the highs die away as it
 * decays; base: how dark it starts) and its tone filter's slope (poles: 1 or 2 stages).
 */
export const REVERB_CHARACTERS = {
  bright: { label: 'Bright', damping: 0.2, base: 0, poles: 1 },
  normal: { label: 'Normal', damping: 0.5, base: 0, poles: 1 },
  dark: { label: 'Dark', damping: 0.9, base: 0.55, poles: 2 },
  darker: { label: 'Darker', damping: 1.2, base: 0.8, poles: 2 },
};

export function fillImpulse(channels, sampleRate, seconds, damping = 0.5, rng = Math.random, base = 0) {
  const n = channels[0].length;
  const k = Math.log(1000) / Math.max(0.05, seconds); // amplitude e^(−k t): −60 dB at `seconds`
  for (const data of channels) {
    let smooth = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sampleRate;
      const white = rng() * 2 - 1;
      // More smoothing later in the tail = darker as it decays.
      // (`base`: darker from the start, as a heavily damped room.)
      const a = Math.min(base > 0 ? 0.985 : 0.97, base + damping * (t / Math.max(0.05, seconds)) * 1.6);
      smooth = a * smooth + (1 - a) * white;
      data[i] = smooth * Math.exp(-k * t);
    }
  }
  return channels;
}

/**
 * Two delay lines of equal time. Ping-pong: input → L, L → R, R → back into L, so
 * echoes alternate L, R, L… Normal: input → both, so every echo is centred.
 * The feedback path runs through a low-pass "tone" filter, like tape/analog repeats.
 */
export class Delay {
  constructor(ctx, destination) {
    this.ctx = ctx;
    this.input = ctx.createGain();
    this.tone = ctx.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.left = ctx.createDelay(MAX_DELAY);
    this.right = ctx.createDelay(MAX_DELAY);
    this.toRight = ctx.createGain(); // normal mode: feed R directly
    this.cross = ctx.createGain(); // ping-pong: L feeds R
    this.feedback = ctx.createGain();
    const merger = ctx.createChannelMerger(2);
    this.out = ctx.createGain();

    this.lowCut = ctx.createBiquadFilter(); // what's too low to echo without muddying
    this.lowCut.type = 'highpass';
    this.lowCut.frequency.value = 10;
    this.input.connect(this.lowCut).connect(this.tone);
    this.tone.connect(this.left);
    this.tone.connect(this.toRight).connect(this.right);
    this.left.connect(this.cross).connect(this.right);
    this.right.connect(this.feedback).connect(this.tone);
    this.left.connect(merger, 0, 0);
    this.right.connect(merger, 0, 1);
    merger.connect(this.out).connect(destination);

    this.setTone(4500);
    this.setFeedback(0.35);
    this.setPingPong(true);
  }

  setTime(seconds) {
    const now = this.ctx.currentTime;
    this.left.delayTime.setTargetAtTime(seconds, now, 0.03);
    this.right.delayTime.setTargetAtTime(seconds, now, 0.03);
  }

  /** Each echo is `f` times the one before, in either mode. */
  setFeedback(f, at = this.ctx.currentTime, glide = 0.03) {
    this.fb = Math.min(0.92, Math.max(0, f));
    this.feedback.gain.setTargetAtTime(this.fb, at, glide);
    // In ping-pong the L → R hop is itself an echo, so it gets the feedback too.
    if (this.pingPongOn) this.cross.gain.setTargetAtTime(this.fb, at, glide);
  }

  setLowCut(hz) { this.lowCut.frequency.setTargetAtTime(hz, this.ctx.currentTime, 0.03); }

  setTone(hz, at = this.ctx.currentTime, glide = 0.03) {
    this.tone.frequency.setTargetAtTime(hz, at, glide);
  }

  setPingPong(on) {
    const now = this.ctx.currentTime;
    this.pingPongOn = !!on;
    this.cross.gain.setTargetAtTime(on ? this.fb ?? 0.35 : 0, now, 0.02);
    this.toRight.gain.setTargetAtTime(on ? 0 : 1, now, 0.02);
  }
}

export class Reverb {
  constructor(ctx, destination) {
    this.ctx = ctx;
    this.input = ctx.createGain();
    this.pre = ctx.createDelay(0.25);
    this.convolver = ctx.createConvolver();
    this.tone = ctx.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.tone2 = ctx.createBiquadFilter(); // the dark characters' second stage (open otherwise)
    this.tone2.type = 'lowpass';
    this.tone2.frequency.value = 20000;
    this.out = ctx.createGain();
    this.lowCut = ctx.createBiquadFilter(); // (a low end in the reverb only muddies)
    this.lowCut.type = 'highpass';
    this.lowCut.frequency.value = 10;
    this.input.connect(this.lowCut).connect(this.pre).connect(this.convolver).connect(this.tone).connect(this.tone2).connect(this.out).connect(destination);
    this.size = 0;
    this.damping = 0;
    this.base = 0;
    this.toneHz = 7000;
    this.poles = 1;
    this.setTone(7000);
    this.setPreDelay(0.02);
  }

  /** Rebuild the impulse response (seconds of tail, damping 0..1). */
  setSize(seconds, damping = this.damping || 0.5, base = this.base) {
    if (Math.abs(seconds - this.size) < 0.01 && Math.abs(damping - this.damping) < 0.01 && Math.abs(base - this.base) < 0.01) return;
    this.size = seconds;
    this.damping = damping;
    this.base = base;
    const rate = this.ctx.sampleRate;
    const length = Math.max(1, Math.floor(rate * Math.min(10, seconds * 1.1)));
    const ir = this.ctx.createBuffer(2, length, rate);
    fillImpulse([ir.getChannelData(0), ir.getChannelData(1)], rate, seconds, damping, Math.random, base);
    this.convolver.buffer = ir;
  }

  setLowCut(hz) { this.lowCut.frequency.setTargetAtTime(hz, this.ctx.currentTime, 0.03); }

  setPreDelay(seconds) {
    this.pre.delayTime.setTargetAtTime(seconds, this.ctx.currentTime, 0.02);
  }

  setTone(hz) {
    this.toneHz = hz;
    const now = this.ctx.currentTime;
    this.tone.frequency.setTargetAtTime(hz, now, 0.03);
    this.tone2.frequency.setTargetAtTime(this.poles === 2 ? hz : 20000, now, 0.03);
  }

  /** A character (REVERB_CHARACTERS): the tail's darkening and the tone's slope. */
  setCharacter(name, seconds = this.size) {
    const c = REVERB_CHARACTERS[name] || REVERB_CHARACTERS.normal;
    this.poles = c.poles;
    this.setTone(this.toneHz);
    this.setSize(seconds, c.damping, c.base);
  }
}

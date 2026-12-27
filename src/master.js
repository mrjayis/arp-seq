/**
 * The master: everything the app plays goes through here last, as a finished track goes through
 * mastering. The synths (with the delay, reverb and the rest) come in on `synths`, the drums on
 * `drums`:
 *
 *   synths → room for the kick (their lows dip for a moment under each one) → width
 *   both → rumble out → deep bass to the middle, sides wider → EQ → glue compressor → warmth
 *        → Volume → limiter → soft clipper → `final`
 *
 * MASTER_SOUNDS are its characters; 'natural' leaves the tone alone (as the app was before).
 */
import { softClipCurve } from './synth.js?v=541';

/**
 * low, mud, presence, air: EQ (dB at 110 Hz shelf, 320 Hz, 3.2 kHz, 9 kHz shelf). side: the
 * stereo sides (×, above ~130 Hz; below it the bass is mono). halo: width made for the synths
 * (it cancels in mono, so nothing is lost there). duck: how far the synths' lows dip under a kick
 * (dB). comp: the glue. drive: warmth (0: none). trim: level after it all (dB). lowCut: below
 * this the reverb and delay aren't fed (Hz).
 */
export const MASTER_SOUNDS = {
  natural: { label: 'Natural', low: 0, mud: 0, presence: 0, air: 0, side: 1, halo: 0, duck: 0, comp: { threshold: -12, knee: 30, ratio: 12, attack: 0.003, release: 0.25 }, drive: 0, trim: 0, lowCut: 10, monoBelow: 10 },
  polished: { label: 'Polished', low: -3, mud: -2, presence: 4, air: 1.5, side: 1.05, halo: 0.36, duck: 5, comp: { threshold: -20, knee: 12, ratio: 2.2, attack: 0.02, release: 0.16 }, drive: 0.45, trim: 0, lowCut: 170, monoBelow: 130 },
  warm: { label: 'Warm', low: -1.5, mud: -1, presence: 2, air: -0.5, side: 1, halo: 0.3, duck: 4, comp: { threshold: -20, knee: 16, ratio: 2, attack: 0.03, release: 0.22 }, drive: 0.8, trim: 0, lowCut: 150, monoBelow: 130 },
  loud: { label: 'Loud', low: -3, mud: -2.5, presence: 4.5, air: 2, side: 1.05, halo: 0.36, duck: 6, comp: { threshold: -26, knee: 10, ratio: 3, attack: 0.012, release: 0.12 }, drive: 0.8, trim: 0, lowCut: 180, monoBelow: 130 },
};
export const masterSound = (name) => (Object.hasOwn(MASTER_SOUNDS, name) ? MASTER_SOUNDS[name] : MASTER_SOUNDS.polished);

/** Warmth: quiet sounds as they are, loud ones rounded off (inputs of ±`range`). 0: straight. */
export function warmthCurve(drive, n = 4097, range = 4) {
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = ((i / (n - 1)) * 2 - 1) * range;
    c[i] = drive > 0 ? Math.tanh(x * drive) / drive : x;
  }
  return c;
}

export class Master {
  constructor(ctx, { volume = 0.5, sound = 'polished' } = {}) {
    this.ctx = ctx;
    const gain = (v = 1) => { const g = ctx.createGain(); g.gain.value = v; return g; };
    const filter = (type, hz, q) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; if (q !== undefined) f.Q.value = q; return f; };
    this.synths = gain();
    this.drums = gain();
    this.bus = gain(); // both, in stereo
    this.bus.channelCount = 2;
    this.bus.channelCountMode = 'explicit';
    this.duckEq = filter('lowshelf', 140);
    this.synths.connect(this.duckEq).connect(this.bus);
    this.drums.connect(this.bus);

    // Mid and sides: M = (L+R)/2, S = (L−R)/2; back again as L = M+S, R = M−S.
    this.rumble = filter('highpass', 10, 0.707);
    this.bus.connect(this.rumble);
    const split = ctx.createChannelSplitter(2);
    this.rumble.connect(split);
    const mid = gain();
    const side = gain();
    const merge = ctx.createChannelMerger(2);
    const half = (to, ch, v) => { const g = gain(v); split.connect(g, ch); g.connect(to); };
    half(mid, 0, 0.5); half(mid, 1, 0.5); half(side, 0, 0.5); half(side, 1, -0.5);
    this.sideCut = filter('highpass', 10, 0.707);
    this.side = gain();
    side.connect(this.sideCut).connect(this.side);
    // The halo: the synths' middle, a few ms late, as side signal (so it cancels in mono).
    const toMono = gain();
    toMono.channelCount = 1;
    toMono.channelCountMode = 'explicit';
    this.duckEq.connect(toMono);
    const late = ctx.createDelay(0.05);
    late.delayTime.value = 0.011;
    this.halo = gain(0);
    const haloCut = filter('highpass', 350, 0.5);
    toMono.connect(haloCut).connect(late).connect(this.halo).connect(this.side);
    const flip = gain(-1);
    this.side.connect(flip);
    mid.connect(merge, 0, 0);
    mid.connect(merge, 0, 1);
    this.side.connect(merge, 0, 0);
    flip.connect(merge, 0, 1);

    this.low = filter('lowshelf', 110);
    this.mud = filter('peaking', 320, 0.8);
    this.presence = filter('peaking', 3200, 0.6);
    this.air = filter('highshelf', 9000);
    this.comp = ctx.createDynamicsCompressor();
    // (the curves cover ±4, so the signal is scaled down before and the curve is in real levels)
    const down = gain(1 / 4);
    this.warmth = ctx.createWaveShaper();
    this.warmth.oversample = '2x';
    this.volume = gain(volume * 2);
    // A fast, hard compressor holding peaks just under full scale, then a soft clipper for
    // whatever gets past it.
    this.limiter = ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -3;
    this.limiter.knee.value = 0;
    this.limiter.ratio.value = 20;
    this.limiter.attack.value = 0.001;
    this.limiter.release.value = 0.12;
    const scale = gain(1 / 4);
    const clip = ctx.createWaveShaper();
    clip.curve = softClipCurve(4096, { range: 4, knee: 0.7, ceiling: 0.8 }); // (about −2 dB, so that between samples too it stays around −1, as streaming asks)
    clip.oversample = '4x';
    this.trim = gain();
    merge.connect(this.low).connect(this.mud).connect(this.presence).connect(this.air).connect(this.comp)
      .connect(down).connect(this.warmth).connect(this.trim).connect(this.volume).connect(this.limiter).connect(scale).connect(clip).connect(ctx.destination);
    this.final = clip;
    this.setSound(sound);
  }

  setVolume(v) {
    this.volume.gain.setTargetAtTime(v * 2, this.ctx.currentTime, 0.02);
  }

  /** One of MASTER_SOUNDS, glided to. */
  setSound(name) {
    const s = this.sound = masterSound(name);
    const now = this.ctx.currentTime;
    const to = (param, v) => param.setTargetAtTime(v, now, 0.03);
    to(this.low.gain, s.low);
    to(this.mud.gain, s.mud);
    to(this.presence.gain, s.presence);
    to(this.air.gain, s.air);
    to(this.rumble.frequency, name === 'natural' ? 5 : 28);
    to(this.sideCut.frequency, s.monoBelow);
    to(this.side.gain, s.side);
    to(this.halo.gain, s.halo);
    for (const [k, v] of Object.entries(s.comp)) to(this.comp[k], v);
    this.warmth.curve = warmthCurve(s.drive);
    to(this.trim.gain, 10 ** (s.trim / 20));
  }

  /** A kick at `t`: the synths' lows step back for it, and are back within ~0.2 s. */
  kick(t, level = 1) {
    if (!this.sound.duck) return;
    const g = this.duckEq.gain;
    g.setTargetAtTime(-this.sound.duck * Math.min(1, level), t, 0.004);
    g.setTargetAtTime(0, t + 0.06, 0.05);
  }
}

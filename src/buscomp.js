/**
 * The drum bus compressor: the percussion and the breakbeat, squeezed together as one kit.
 * A slow attack lets each hit's crack through before it takes hold, and a quick release lets go
 * between hits. Instead of a threshold you set how much gain reduction you want: it finds the
 * threshold that gives that much on the loud hits, whatever the kit's level. It puts back the
 * loudness it takes (makeup), so on and off can be compared at the same level.
 */

export const BUS_ATTACKS = [1, 3, 10, 30, 60]; // ms
export const BUS_RATIOS = [1.5, 2, 3, 4, 10];
/** Releases: in ms, or a note value that follows the tempo (in beats). */
export const BUS_RELEASES = [['50', '50 ms'], ['100', '100 ms'], ['200', '200 ms'], ['300', '300 ms'], ['1/32', '1/32 note'], ['1/16', '1/16 note'], ['1/8', '1/8 note']];
const NOTE_BEATS = { '1/32': 0.125, '1/16': 0.25, '1/8': 0.5 };
export const releaseMs = (id, bpm) => (NOTE_BEATS[id] ? Math.max(20, Math.min(600, (NOTE_BEATS[id] * 60000) / (bpm || 120))) : Number(id) || 100);

const KNEE = 6; // dB
const RANGE = 0.5; // dB: never more than this past the reduction asked for, however loud a hit
const FLOOR = -55; // dB: below this nothing's playing (nothing is learnt from it)

/** How far a level `over` dB past the threshold is turned down (dB), with a soft knee. */
export function reductionFor(over, ratio) {
  const slope = 1 - 1 / ratio;
  if (over <= -KNEE / 2) return 0;
  if (over >= KNEE / 2) return slope * over;
  return (slope * (over + KNEE / 2) ** 2) / (2 * KNEE);
}

export class BusCompCore {
  constructor(sampleRate) {
    this.sr = sampleRate;
    this.set({ on: true, attack: 30, release: 100, ratio: 4, gr: 2.5 });
    this.fast = 1 - Math.exp(-1 / (0.003 * sampleRate)); // the level detector
    this.glide = 1 - Math.exp(-1 / (0.02 * sampleRate)); // on/off and makeup
    this.slow = 1 - Math.exp(-1 / (2 * sampleRate)); // loudness, before and after
    this.power = 0;
    this.red = 0; // the reduction now (dB)
    this.threshold = -18;
    this.period = 0.6; // s between threshold moves: quick at first, then steadier
    this.heard = 0;
    this.peak = 0; // the most reduction since the last move
    this.inE = 0;
    this.outE = 0;
    this.makeup = 0; // dB
    this.mix = this.on ? 1 : 0;
    this.gain = 0; // makeup, gliding
  }

  set({ on, attack, release, ratio, gr }) {
    this.on = !!on;
    this.ratio = ratio;
    this.target = gr;
    this.att = 1 - Math.exp(-1 / ((attack / 1000) * this.sr));
    this.rel = 1 - Math.exp(-1 / ((release / 1000) * this.sr));
    this.period = 0.6;
  }

  /** The threshold moves towards the one that gives the reduction asked for on the loudest hits. */
  learn() {
    const off = this.target - this.peak;
    // (at the cap, how far past isn't known: a firm step up)
    const step = this.peak >= this.target + RANGE - 0.02 ? 2 : -off * 0.9;
    this.threshold = Math.max(-60, Math.min(0, this.threshold + Math.max(-4, Math.min(4, step))));
    this.peak = 0;
    this.heard = 0;
    this.period = Math.abs(off) > 1 ? Math.min(1, this.period) : Math.min(2, this.period * 1.15); // (far off, as after a Level change: quicker again)
  }

  /** `ins`/`outs`: arrays of Float32Array channels. The sides are turned down together. */
  process(ins, outs) {
    const n = outs[0].length;
    const L = ins[0];
    const R = ins[1] || L;
    const cap = this.target + RANGE;
    let loud = false;
    for (let i = 0; i < n; i++) {
      const l = L ? L[i] : 0;
      const r = R ? R[i] : 0;
      const p = Math.max(l * l, r * r) * 2; // (a sine's peak level)
      this.power += (p - this.power) * this.fast;
      const level = 10 * Math.log10(this.power + 1e-12);
      if (level > FLOOR) loud = true;
      const want = Math.min(cap, reductionFor(level - this.threshold, this.ratio));
      this.red += (want - this.red) * (want > this.red ? this.att : this.rel);
      if (this.red > this.peak) this.peak = this.red;
      const squeezed = 10 ** (-this.red / 20);
      if (level > FLOOR) {
        const e = l * l + r * r;
        this.inE += (e - this.inE) * this.slow;
        this.outE += (e * squeezed * squeezed - this.outE) * this.slow;
      }
      this.mix += ((this.on ? 1 : 0) - this.mix) * this.glide;
      this.gain += (this.makeup - this.gain) * this.glide;
      const g = 1 + (squeezed * 10 ** (this.gain / 20) - 1) * this.mix;
      outs[0][i] = l * g;
      if (outs[1]) outs[1][i] = r * g;
    }
    if (this.outE > 1e-9) this.makeup = Math.max(0, Math.min(this.target, 10 * Math.log10(this.inE / this.outE)));
    if (loud) {
      this.heard += n / this.sr;
      if (this.heard >= this.period) this.learn();
    }
  }
}

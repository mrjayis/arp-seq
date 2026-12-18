/**
 * Lo-fi: the old 12-bit samplers' sound as an insert on a module. Each sample is rounded to
 * `bits` bits (12: 4096 steps, as on the classic drum samplers; fewer, grittier), and the
 * sample rate can be dropped too: each sample held until the next tick of a slower clock, with
 * no filter to smooth it, so the highs fold back down as aliasing, as they did on those machines.
 */

/** The choices: [id, label, bits, rate in Hz (0: the full rate)]. */
export const LOFI_PRESETS = [
  ['off', 'Lo-fi off', 0, 0],
  ['12', '12-bit', 12, 0],
  ['12-40k', '12-bit 40 kHz', 12, 40000],
  ['12-26k', '12-bit 26 kHz', 12, 26040],
  ['12-22k', '12-bit 22 kHz', 12, 22050],
  ['10-16k', '10-bit 16 kHz', 10, 16000],
  ['8-22k', '8-bit 22 kHz', 8, 22050],
  ['8-11k', '8-bit 11 kHz', 8, 11025],
  ['6-8k', '6-bit 8 kHz', 6, 8000],
];
export const lofiPreset = (id) => LOFI_PRESETS.find((p) => p[0] === id) || LOFI_PRESETS[0];

/** `x` (−1…1) rounded to `bits` bits (0: as it is). */
export function crush(x, bits) {
  if (!bits) return x;
  const q = 2 ** (bits - 1);
  return Math.max(-q, Math.min(q - 1, Math.round(x * q))) / q;
}

/** One module's converter: process(inputs, outputs) with its state kept between blocks. */
export class LofiCore {
  constructor(sampleRate) {
    this.sr = sampleRate;
    this.bits = 0;
    this.rate = 0;
    this.phase = [];
    this.held = [];
  }

  /** `ins`/`outs`: arrays of Float32Array channels (as in an AudioWorklet). */
  process(ins, outs) {
    const step = this.rate > 0 && this.rate < this.sr ? this.rate / this.sr : 1;
    for (let c = 0; c < outs.length; c++) {
      const x = ins[Math.min(c, ins.length - 1)];
      const y = outs[c];
      if (!x) { y.fill(0); continue; }
      let phase = this.phase[c] ?? 1;
      let held = this.held[c] ?? 0;
      for (let i = 0; i < y.length; i++) {
        if (phase >= 1) { phase -= Math.floor(phase); held = crush(x[i], this.bits); }
        phase += step;
        y[i] = held;
      }
      this.phase[c] = phase;
      this.held[c] = held;
    }
  }
}

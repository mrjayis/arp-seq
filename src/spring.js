/**
 * A spring reverb's impulse response: a sound sent down a spring arrives as a chirp (the lows
 * of its band first, its highs behind), again and again as it bounces from end to end, each time
 * smeared more. Made by running a click round a loop of a delay (the spring's length) and a long
 * chain of stretched all-pass filters (its dispersion). Two springs a little apart, one a side.
 */
export function springImpulse(sampleRate, seconds = 1.8, rng = Math.random) {
  const n = Math.round(sampleRate * seconds);
  const K = Math.max(2, Math.round(sampleRate / 9000)); // the band: up to ~4.5 kHz
  const spring = (delay, feedback) => {
    const out = new Float32Array(n);
    const M = 70;
    const a = 0.62;
    const D = Math.round(delay * sampleRate);
    const xs = new Float32Array(M * K);
    const ys = new Float32Array(M * K);
    const lp = 1 - Math.exp(-2 * Math.PI * 3800 / sampleRate);
    let l1 = 0;
    let l2 = 0;
    for (let i = 0; i < n; i++) {
      let v = (i === 0 ? 1 : 0) + (i >= D ? feedback * out[i - D] : 0);
      const p = i % K;
      for (let m = 0; m < M; m++) {
        const j = m * K + p;
        const y = a * v + xs[j] - a * ys[j];
        xs[j] = v;
        ys[j] = y;
        v = y;
      }
      l1 += lp * (v - l1);
      l2 += lp * (l1 - l2);
      out[i] = l2;
    }
    // Eased out over the last fifth, so the tail never stops short.
    const from = Math.floor(n * 0.8);
    for (let i = from; i < n; i++) out[i] *= 1 - (i - from) / (n - from);
    return out;
  };
  const j = () => 1 + (rng() - 0.5) * 0.02;
  return [spring(0.041 * j(), -0.74), spring(0.0475 * j(), -0.72)];
}

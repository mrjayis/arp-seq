/**
 * Telling drum sounds apart by ear (well, by numbers): a sound's few telling features
 * (how low, how bright, how long, whether it has a pitch and which) and a guess, from them,
 * at which Your samples row it belongs on: kick, snare, rim, clap, closed or open hat,
 * high or low tom, cowbell or cymbal. (Tambourine and cabasa are left to their names.)
 */

/** One-pole low-pass of `x` at `hz`. */
function lowpass(x, sr, hz) {
  const a = 1 - Math.exp(-2 * Math.PI * hz / sr);
  const y = new Float32Array(x.length);
  let v = 0;
  for (let i = 0; i < x.length; i++) { v += a * (x[i] - v); y[i] = v; }
  return y;
}
const energy = (x) => { let e = 0; for (let i = 0; i < x.length; i++) e += x[i] * x[i]; return e; };

/**
 * The features of a mono sound `x` at sample rate `sr`:
 * decay (s from its loudest to 20 dB down), ring (to 30 dB down), low (share of its energy below ~150 Hz), mid
 * (below ~1 kHz), high (above ~5 kHz), f0 (its pitch in Hz, 0 if none), tonal (0–1: how clearly
 * pitched), attacks (separate hits in its first 50 ms, as in a clap).
 */
export function drumFeatures(x, sr) {
  let peak = 0;
  for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]));
  if (!(peak > 1e-5)) return null;
  let s0 = 0;
  while (s0 < x.length && Math.abs(x[s0]) < peak * 0.1) s0++;
  const sig = x.subarray(s0);
  // Envelope: RMS in 2.5 ms frames.
  const hop = Math.max(1, Math.round(sr * 0.0025));
  const env = [];
  for (let i = 0; i + hop <= sig.length; i += hop) env.push(Math.sqrt(energy(sig.subarray(i, i + hop)) / hop));
  if (!env.length) env.push(peak);
  let top = 0;
  for (let i = 1; i < env.length; i++) if (env[i] > env[top]) top = i;
  let end = top;
  while (end < env.length && env[end] > env[top] * 0.1) end++;
  const decay = (end - top) * hop / sr;
  let tail = end;
  while (tail < env.length && env[tail] > env[top] * 0.03) tail++;
  const ring = (tail - top) * hop / sr; // (to 30 dB down: how long metal rings)
  // Separate attacks in the first 50 ms: rises back over 60 % of the loudest after a dip under 40 %.
  let attacks = 1;
  let dipped = false;
  const max = env[top];
  for (let i = 0; i < Math.min(env.length, Math.round(0.05 * sr / hop)); i++) {
    if (env[i] < max * 0.4 && i > 0) dipped = true;
    else if (dipped && env[i] > max * 0.6) { attacks++; dipped = false; }
  }
  // Spectral shares over the first 300 ms.
  const w = sig.subarray(0, Math.min(sig.length, Math.round(sr * 0.3)));
  const all = energy(w) || 1;
  const low = energy(lowpass(lowpass(w, sr, 150), sr, 150)) / all;
  const mid = energy(lowpass(lowpass(w, sr, 1000), sr, 1000)) / all;
  const lp5 = lowpass(lowpass(w, sr, 5000), sr, 5000);
  const hp = new Float32Array(w.length);
  for (let i = 0; i < w.length; i++) hp[i] = w[i] - lp5[i];
  const high = energy(hp) / all;
  // Pitch: autocorrelation over a stretch just after the hit (40–1500 Hz).
  const from = Math.min(sig.length, Math.round(sr * 0.01));
  const seg = sig.subarray(from, Math.min(sig.length, from + Math.round(sr * 0.08)));
  let f0 = 0;
  let tonal = 0;
  if (seg.length > sr / 40 * 2) {
    const e0 = energy(seg) || 1;
    const lo = Math.floor(sr / 1500);
    const hi = Math.min(Math.floor(sr / 40), seg.length >> 1);
    const r = new Float32Array(hi + 1);
    for (let lag = lo; lag <= hi; lag++) {
      let c = 0;
      let ea = 0;
      let eb = 0;
      for (let i = 0; i + lag < seg.length; i++) { c += seg[i] * seg[i + lag]; ea += seg[i] * seg[i]; eb += seg[i + lag] * seg[i + lag]; }
      r[lag] = c / (Math.sqrt(ea * eb) || e0);
    }
    // The first strong peak (so a harmonic's lag isn't taken for the pitch's).
    let best = 0;
    for (let lag = lo; lag <= hi; lag++) if (r[lag] > best) best = r[lag];
    for (let lag = lo + 1; lag < hi; lag++) {
      if (r[lag] >= r[lag - 1] && r[lag] >= r[lag + 1] && r[lag] > best * 0.9) { f0 = sr / lag; tonal = r[lag]; break; }
    }
    if (tonal < 0.3) f0 = 0;
  }
  return { decay, ring, low, mid, high, f0, tonal: Math.max(0, tonal), attacks };
}

/** The row a sound with these features most likely belongs on ('' when it can't tell). */
export function guessDrumRow(f) {
  if (!f) return '';
  const pitched = f.tonal > 0.7 && f.f0 > 0;
  // A few quick hits of noise: a clap.
  if (f.attacks >= 2 && f.low < 0.1 && !pitched && f.ring < 0.5) return 'u_clap';
  // Bright and thin: the metal.
  if (f.mid < 0.12 && f.high > 0.35 && !pitched) {
    if (f.ring < 0.2) return 'u_chh';
    if (f.ring < 1) return 'u_ohh';
    return 'u_cymbal';
  }
  // Deep: kick, or a low tom.
  if (f.low > 0.4 || (pitched && f.f0 < 100 && f.mid > 0.6)) {
    if (pitched && f.f0 >= 85 && f.f0 < 140) return 'u_tomlo';
    return 'u_kick';
  }
  if (pitched && f.mid < 0.5 && f.f0 >= 200) return f.decay < 0.03 ? 'u_rim' : 'u_cowbell';
  if (pitched && f.mid > 0.55 && f.f0 >= 80 && f.f0 < 350) return f.f0 >= 140 ? 'u_tomhi' : 'u_tomlo';
  if (pitched && f.f0 >= 350 && f.f0 < 1500) return f.decay < 0.03 ? 'u_rim' : 'u_cowbell';
  if (f.attacks >= 2 && f.mid < 0.5) return 'u_clap';
  if (f.high > 0.35 && f.mid < 0.2) return f.ring < 0.2 ? 'u_chh' : f.ring < 1 ? 'u_ohh' : 'u_cymbal';
  return 'u_snare';
}

/** A decoded AudioBuffer's features (its channels mixed down, its first 2 s). */
export function bufferFeatures(buffer) {
  const x = new Float32Array(Math.min(buffer.length, Math.round(buffer.sampleRate * 2)));
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const d = buffer.getChannelData(c);
    for (let i = 0; i < x.length; i++) x[i] += d[i] / buffer.numberOfChannels;
  }
  return drumFeatures(x, buffer.sampleRate);
}

/**
 * Hi or lo among several toms: `items` [{row, f0}] guessed together; when two or more are toms
 * with a pitch, the higher half go on Tom Hi and the lower on Tom Lo (returns new rows, in order).
 */
export function splitToms(items) {
  const toms = items.map((it, i) => ({ ...it, i })).filter((it) => (it.row === 'u_tomhi' || it.row === 'u_tomlo') && it.f0 > 0);
  const rows = items.map((it) => it.row);
  if (toms.length < 2) return rows;
  toms.sort((a, b) => a.f0 - b.f0);
  const half = Math.floor(toms.length / 2);
  toms.forEach((t, k) => { rows[t.i] = k < half ? 'u_tomlo' : 'u_tomhi'; });
  return rows;
}

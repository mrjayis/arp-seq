// Auto-balance for the drums: how loud each sound in a kit is heard, and the levels that put them
// where a mixed kit has them (the kick and snare in front, the hats and shakers well behind).
// Pure (unit-tested).

/**
 * How loud a hit is heard, in dB: its loudest 50 ms (the hit itself, not how
 * long it rings), through the broadcast loudness weighting (the K curve: less deep bass, a little more treble).
 */
export function hitDb(x, rate) {
  // The K weighting's two filters: a high shelf (+4 dB above ~1.7 kHz), then a high-pass at ~38 Hz.
  const shelf = biquad('shelf', 1681.97, 0.7071752, 3.99984, rate);
  const high = biquad('high', 38.1355, 0.5003270, 0, rate);
  const w = Math.max(1, Math.round(rate * 0.05));
  const e = new Float64Array(x.length);
  let best = 0;
  let sum = 0;
  for (let i = 0; i < x.length; i++) {
    const y = high(shelf(x[i]));
    e[i] = y * y;
    sum += e[i];
    if (i >= w) sum -= e[i - w];
    if (sum > best) best = sum;
  }
  return best > 0 ? 10 * Math.log10(best / w) : -Infinity;
}
function biquad(kind, f, q, db, rate) {
  const K = Math.tan((Math.PI * f) / rate);
  let b0; let b1; let b2; let a1; let a2;
  const a0 = 1 + K / q + K * K;
  if (kind === 'shelf') {
    const Vh = 10 ** (db / 20);
    const Vb = Vh ** 0.4996667741545416;
    b0 = (Vh + (Vb * K) / q + K * K) / a0;
    b1 = (2 * (K * K - Vh)) / a0;
    b2 = (Vh - (Vb * K) / q + K * K) / a0;
  } else { b0 = 1; b1 = -2; b2 = 1; }
  a1 = (2 * (K * K - 1)) / a0;
  a2 = (1 - K / q + K * K) / a0;
  let x1 = 0; let x2 = 0; let y1 = 0; let y2 = 0;
  return (x) => {
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    return y;
  };
}

/** Where a sound sits in a mixed kit, in dB against the kick, by its General MIDI note. */
const PLACES = {
  35: 0, 36: 0, 38: -4, 40: -4, 39: -6, 37: -10, // kicks, snares, clap, rim
  42: -14, 44: -15, 46: -10, 54: -12, 69: -16, 70: -16, 82: -16, // hats, tambourine, shakers
  41: -5, 43: -5, 45: -5, 47: -5, 48: -5, 50: -5, // toms
  49: -10, 57: -10, 55: -12, 52: -11, 51: -13, 59: -13, 53: -13, // crashes, rides
  60: -10, 61: -9, 62: -9, 63: -8, 64: -7, 56: -11, 75: -13, 73: -12, // bongos, congas, cowbell, claves, guiro
};
/** …and in a jazz kit, where the ride leads and the kick is feathered (against the ride). */
const JAZZ = { 51: 0, 53: 0, 44: -13, 38: -5, 37: -9, 35: -5, 36: -5, 43: -2, 40: -6, 39: -9 };
export const kitPlace = (gm, jazz = false) => (jazz ? JAZZ[gm] : undefined) ?? PLACES[gm] ?? -10;

export const MAX_LEVEL = 150; // %: a row's level goes up to this

const FAR = 12; // dB: a sound this much too quiet, even at the top, doesn't drag the kit down with it

/**
 * The levels (%) that balance a kit: `sounds` = [{id, gm, db (at 100%), level (now)}], `jazz`: a
 * jazz kit. The kit stays about as loud as it was; if a sound is too quiet to reach its place even
 * at the top, the others come down to meet it (up to FAR). Pressing it again changes nothing.
 * Returns {levels: {id: %}, quiet: [ids still short of their place], lowered (dB the kit came down)}.
 */
export function balanceKit(sounds, { jazz = false } = {}) {
  const heard = sounds.filter((s) => Number.isFinite(s.db) && s.db > -70);
  if (!heard.length) return { levels: {}, quiet: [], lowered: 0 };
  const room = 20 * Math.log10(MAX_LEVEL / 100);
  const place = (s) => kitPlace(s.gm, jazz);
  // How far each is from its place now; the middle one stays where it is.
  const middle = (list) => {
    const off = list.map((s) => s.db + 20 * Math.log10(Math.max(1, s.level ?? 100) / 100) - place(s)).sort((a, b) => a - b);
    const mid = off.length >> 1;
    return off.length % 2 ? off[mid] : (off[mid - 1] + off[mid]) / 2;
  };
  const short = (s, ref) => ref + place(s) - s.db - room; // how far past the top it would need to go
  let ref = middle(heard);
  const near = heard.filter((s) => short(s, ref) <= FAR);
  if (near.length) ref = middle(near);
  const lowered = Math.max(0, ...near.map((s) => short(s, ref)).filter((x) => x <= FAR));
  ref -= lowered;
  const levels = {};
  const quiet = [];
  for (const s of heard) {
    const want = 100 * 10 ** ((ref + place(s) - s.db) / 20);
    const level = Math.max(2, Math.min(MAX_LEVEL, Math.round(want)));
    const now = s.level ?? 100;
    levels[s.id] = now > 0 && Math.abs(20 * Math.log10(level / now)) < 0.7 ? now : level; // (as good as there: left)
    if (want > MAX_LEVEL * 1.12) quiet.push(s.id); // (over 1 dB short)
  }
  return { levels, quiet, lowered };
}

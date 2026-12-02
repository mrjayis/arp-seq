// Harmony Mouse: an instrument in the spirit of Laurie Spiegel's Music Mouse (1986). A point on
// a pad sets four voices: left to right moves the lower pair, bottom to top the upper pair, and
// every voice is kept to the chosen harmony (a mode, or the chord playing), so any gesture is
// in tune. Each pair is a voice and a second one a set interval above it, in the harmony. The
// voices sound as a chord when the point moves to a new note, or as a pattern in time.
// Pure helpers (unit-tested); the playing is in app.js.

export const MOUSE_MODES = {
  key: 'The key (major / minor)',
  chord: 'The chord (follows the progression)',
  pentatonic: 'Pentatonic',
  chromatic: 'Chromatic',
  octatonic: 'Octatonic (half-whole)',
  eastern: 'Middle Eastern (double harmonic)',
  wholetone: 'Whole tone',
};
const MODE_STEPS = {
  chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  pentatonic: [0, 2, 4, 7, 9],
  octatonic: [0, 1, 3, 4, 6, 7, 9, 10],
  eastern: [0, 1, 4, 5, 7, 8, 11],
  wholetone: [0, 2, 4, 6, 8, 10],
};
export const MOUSE_SPREADS = { 4: '3rds', 5: '4ths', 7: '5ths', 9: '6ths', 12: 'Octaves' };
export const MOUSE_PATTERNS = {
  chord: 'Chord on move',
  pulse: 'Pulse: the chord in time',
  up: 'Up', down: 'Down', updown: 'Up and down', random: 'Random',
};

/** The harmony's pitch classes: a mode on `tonic` (the key's major or minor), or the chord's notes. */
export function modePcs(mode, { tonic = 0, minor = false, chord = null } = {}) {
  if (mode === 'chord' && chord?.length) return [...new Set(chord.map((p) => ((p % 12) + 12) % 12))];
  if (mode === 'key' || mode === 'chord') return (minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map((s) => (s + tonic) % 12);
  return (MODE_STEPS[mode] || MODE_STEPS.chromatic).map((s) => (s + tonic) % 12);
}

/** The notes of the harmony from `low` up for `octaves` (MIDI numbers, ascending). */
export function harmonyNotes(pcs, low, octaves) {
  const set = new Set(pcs);
  const out = [];
  for (let n = low; n <= low + octaves * 12; n++) if (set.has(((n % 12) + 12) % 12)) out.push(n);
  return out;
}

/** The note of the harmony nearest `n` (ties: the lower one, so a "third" above D in C major is F, the key's own third). */
export function nearestIn(pcs, n) {
  for (let d = 0; d < 12; d++) {
    if (pcs.includes((((n - d) % 12) + 12) % 12)) return n - d;
    if (pcs.includes((((n + d) % 12) + 12) % 12)) return n + d;
  }
  return n;
}

/**
 * The four voices for a point (x, y from 0 to 1, y from the bottom): [low pair, high pair].
 * The lower pair moves with x over `lower` (harmony notes), the upper with y over `upper` (or,
 * Contrary, with x the other way). Each pair's second voice is `spread` semitones above its
 * first, moved onto the harmony. Returns [v1, v2, v3, v4] (MIDI) and the steps {ix, iy}.
 */
export function mouseVoices(x, y, { lower, upper, pcs, spread = 4, motion = 'free', lowRange = null, highRange = null }) {
  // The point's place in pitch over each pair's range (two octaves), and the harmony's note
  // nearest it: so when the harmony changes under a still point, each voice moves to the nearest
  // note of the new one, not to whatever note sits at the same count along it.
  const at = (list, f, range) => {
    if (!list.length) return 0;
    const [a, b] = range || [list[0], list[list.length - 1]];
    const pitch = a + Math.max(0, Math.min(1, f)) * (b - a);
    let best = 0;
    list.forEach((n, i) => { if (Math.abs(n - pitch) < Math.abs(list[best] - pitch) - 1e-9) best = i; });
    return best;
  };
  const ix = at(lower, x, lowRange);
  const iy = at(upper, motion === 'contrary' ? 1 - x : y, highRange);
  const v1 = lower[ix];
  const v3 = upper[iy];
  const above = (n) => { const m = nearestIn(pcs, n + spread); return m > n ? m : nearestIn(pcs, n + spread + 1); };
  return { voices: [v1, above(v1), v3, above(v3)], ix, iy };
}

/** Which voices (0–3) a pattern plays on its step `k`: all of them (Pulse), or one in turn. */
export function patternStep(pattern, k, rng = Math.random) {
  if (pattern === 'pulse' || pattern === 'chord') return [0, 1, 2, 3];
  if (pattern === 'down') return [3 - (k % 4)];
  if (pattern === 'updown') { const c = [0, 1, 2, 3, 2, 1]; return [c[k % 6]]; }
  if (pattern === 'random') return [Math.floor(rng() * 4)];
  return [k % 4]; // up
}

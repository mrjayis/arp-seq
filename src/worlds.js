// Parallel versions ("Worlds"): up to three versions of the whole piece, A, B and C, and a
// Possibility between them (0 = A, 1 = B, 2 = C). What differs between them blends: numbers
// glide (levels, filters, envelopes, places in the room); what can't glide (an engine, a pattern,
// a progression, a mode) is chosen bar by bar, module by module, with the odds of how near each
// world is, so halfway between A and B each module plays A's version or B's, a coin toss a bar,
// and you hear both possibilities at once, interleaved. Settings outside the modules switch at
// the halfway point.

/** Numbers that are choices, not amounts (a root, a channel, a count, a slot): never in between. */
const CHOICE_WORDS = /root|tonic|transpose|channel|slot|rows|bars|length|steps|hits|rate|every|low$|octave|tuning|mode|subject|seed|bpm|tempo|index|^inv|poles|wave|engine/i;
const CHOICE = { test: (k) => CHOICE_WORDS.test(k) || /Ch$/.test(k) };

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);

/** Can key `k` glide between a and b? (Then blendValue does it.) */
export function glides(k, a, b) {
  if (CHOICE.test(k)) return false;
  if (isNum(a) && isNum(b)) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every(isNum) && b.every(isNum);
  if (isObj(a) && isObj(b)) return true; // (each of its own keys glides or chooses)
  return false;
}

/** a and b blended at u (0 = a, 1 = b); `pick` (0 or 1) for what can't glide. Integers stay whole. */
export function blendValue(k, a, b, u, pick) {
  if (same(a, b)) return a;
  if (!glides(k, a, b)) return pick ? b : a;
  if (isNum(a)) {
    const v = a + (b - a) * u;
    return Number.isInteger(a) && Number.isInteger(b) ? Math.round(v) : v;
  }
  if (Array.isArray(a)) return a.map((x, i) => blendValue(k, x, b[i], u, pick));
  const out = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (!(key in a)) out[key] = pick ? b[key] : undefined;
    else if (!(key in b)) out[key] = pick ? undefined : a[key];
    else out[key] = blendValue(key, a[key], b[key], u, pick);
    if (out[key] === undefined) delete out[key];
  }
  return out;
}

/** The worlds captured, in order (A, B, C), and where `pos` falls between two of them. */
export function between(worlds, pos) {
  const list = ['A', 'B', 'C'].filter((w) => worlds?.[w]);
  if (list.length < 2) return null;
  const p = Math.max(0, Math.min(list.length - 1, pos));
  const i = Math.min(list.length - 2, Math.floor(p));
  return { from: list[i], to: list[i + 1], u: p - i, list };
}

/**
 * The settings the Possibility makes: for every key that differs between the two worlds either
 * side of `pos`, its blend. `groupOf(key)` names the module a key belongs to (or null);
 * `picks[group]` (0 or 1) says which world's version that module plays this bar; keys with no
 * module take the nearer world. Returns {key: value} (only the keys that differ).
 */
export function blendWorlds(worlds, pos, groupOf, picks = {}) {
  const at = between(worlds, pos);
  if (!at) return {};
  const A = worlds[at.from];
  const B = worlds[at.to];
  const out = {};
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) {
    if (same(A[k], B[k])) continue;
    if (!(k in A) || !(k in B)) continue;
    const g = groupOf(k);
    const pick = g && g in picks ? picks[g] : at.u >= 0.5 ? 1 : 0;
    out[k] = blendValue(k, A[k], B[k], at.u, pick);
  }
  return out;
}

/** Each module's world this bar: B's with the odds of how near B is (u), else A's. */
export function rollPicks(groups, u, rng = Math.random) {
  return Object.fromEntries(groups.map((g) => [g, u <= 0 ? 0 : u >= 1 ? 1 : rng() < u ? 1 : 0]));
}

/** Drift: the Possibility wandering by itself, a small step a bar, turning back at the ends. */
export function driftStep(pos, max, dir, rng = Math.random) {
  let d = dir || (rng() < 0.5 ? -1 : 1);
  if (rng() < 0.15) d = -d; // now and then it changes its mind
  let p = pos + d * (0.04 + rng() * 0.1);
  if (p <= 0) { p = 0; d = 1; }
  if (p >= max) { p = max; d = -1; }
  return { pos: p, dir: d };
}

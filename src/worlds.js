// Parallel versions ("Worlds"): up to three versions of the whole piece, A, B and C, and a
// Possibility between them (0 = A, 1 = B, 2 = C). What differs between them blends: numbers
// glide (levels, filters, envelopes, places in the room); what can't glide (an engine, a pattern,
// a progression, a mode) is chosen bar by bar, module by module, with the odds of how near each
// world is, so halfway between A and B each module plays A's version or B's, a coin toss a bar,
// and you hear both possibilities at once, interleaved. Settings outside the modules switch at
// the halfway point.

/** Numbers that are choices, not amounts (a root, a channel, a count, a slot): never in between. */
const CHOICE_WORDS = /root|tonic|transpose|channel|slot|rows|bars|length|steps|hits|samplerate|every|low$|octave|tuning|mode|subject|seed|bpm|tempo|index|^inv|poles|wave|engine/i;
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

// ---- The 6th dimension: a plane of worlds. Up to eight worlds, each at its own place on a plane
// (x, y 0..1), and you somewhere on it: every world is heard by how near you are to it.

export const PLANE_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
/** Where the first worlds sit on the plane (so a line of A, B, C stays a line, then fills out). */
export const PLANE_HOME = { A: [0.15, 0.5], B: [0.5, 0.5], C: [0.85, 0.5], D: [0.5, 0.15], E: [0.5, 0.85], F: [0.15, 0.15], G: [0.85, 0.85], H: [0.85, 0.15] };

/** Each world's pull at `at` ({x, y}): a soft bell round each (width sigma), adding up to 1. */
export function planeWeights(places, at, sigma = 0.22) {
  const raw = {};
  let sum = 0;
  for (const [w, p] of Object.entries(places)) {
    const d2 = (p.x - at.x) ** 2 + (p.y - at.y) ** 2;
    raw[w] = Math.exp(-d2 / (sigma * sigma));
    sum += raw[w];
  }
  // Far from every world: the nearest one (no dividing by almost nothing).
  if (sum < 1e-12) {
    const near = Object.entries(places).sort(([, a], [, b]) => ((a.x - at.x) ** 2 + (a.y - at.y) ** 2) - ((b.x - at.x) ** 2 + (b.y - at.y) ** 2))[0];
    return near ? { [near[0]]: 1 } : {};
  }
  return Object.fromEntries(Object.entries(raw).map(([w, v]) => [w, v / sum]));
}

/** Several values blended by their weights (all of them glide); whole numbers stay whole. */
function blendN(k, vals, ws) {
  const first = vals[0];
  if (vals.every((v) => same(v, first))) return first;
  if (isNum(first)) {
    const v = vals.reduce((s, x, i) => s + x * ws[i], 0);
    return vals.every(Number.isInteger) ? Math.round(v) : v;
  }
  if (Array.isArray(first)) return first.map((_, j) => blendN(k, vals.map((a) => a[j]), ws));
  const top = ws.indexOf(Math.max(...ws));
  const out = {};
  for (const key of new Set(vals.flatMap((o) => Object.keys(o)))) {
    const sub = vals.map((o) => o[key]);
    if (sub.some((x) => x === undefined)) { if (sub[top] !== undefined) out[key] = sub[top]; continue; }
    out[key] = sub.every((x) => glides(key, sub[0], x)) ? blendN(key, sub, ws) : sub[top];
  }
  return out;
}

/**
 * The plane's settings at your place: every key that differs between any of the worlds, blended
 * by the worlds' weights (`ws`: {letter: weight}). What glides glides; what can't is the version
 * of the world `picks[module]` names for its module this bar, or the strongest world's.
 */
export function blendPlane(worlds, ws, groupOf, picks = {}) {
  const letters = Object.keys(ws).filter((w) => worlds[w]);
  if (letters.length < 2) return {};
  const top = letters.reduce((a, b) => (ws[b] > ws[a] ? b : a));
  const out = {};
  for (const k of new Set(letters.flatMap((w) => Object.keys(worlds[w])))) {
    const vals = letters.map((w) => worlds[w][k]);
    if (vals.some((v) => v === undefined)) continue;
    if (vals.every((v) => same(v, vals[0]))) continue;
    if (vals.every((v) => glides(k, vals[0], v))) {
      // (the faint worlds left out: a world far away doesn't tug)
      const keep = letters.map((w, i) => [w, i]).filter(([w]) => ws[w] > 1e-3);
      const sum = keep.reduce((s, [w]) => s + ws[w], 0);
      out[k] = blendN(k, keep.map(([, i]) => vals[i]), keep.map(([w]) => ws[w] / sum));
    } else {
      const g = groupOf(k);
      const w = g && picks[g] && worlds[picks[g]] ? picks[g] : top;
      out[k] = worlds[w][k];
    }
  }
  return out;
}

/** Each module's world this bar: a draw with the worlds' weights as the odds. */
export function rollPlanePicks(groups, ws, rng = Math.random) {
  const list = Object.entries(ws).filter(([, w]) => w > 1e-3);
  return Object.fromEntries(groups.map((g) => {
    let r = rng();
    for (const [w, p] of list) { r -= p; if (r <= 0) return [g, w]; }
    return [g, list[list.length - 1]?.[0]];
  }));
}

/** Drift on the plane: a slow wander with a little momentum, glancing off the edges. */
export function driftPlane(at, vel = { x: 0, y: 0 }, rng = Math.random) {
  let vx = vel.x * 0.8 + (rng() - 0.5) * 0.06;
  let vy = vel.y * 0.8 + (rng() - 0.5) * 0.06;
  const s = Math.hypot(vx, vy);
  if (s > 0.08) { vx *= 0.08 / s; vy *= 0.08 / s; }
  let x = at.x + vx;
  let y = at.y + vy;
  if (x < 0.03 || x > 0.97) { vx = -vx; x = Math.max(0.03, Math.min(0.97, x)); }
  if (y < 0.03 || y > 0.97) { vy = -vy; y = Math.max(0.03, Math.min(0.97, y)); }
  return { at: { x, y }, vel: { x: vx, y: vy } };
}

/**
 * Seed: a control's value from other starting conditions, within its own range: a slider moved
 * by up to `amt` of its travel (a log one by its ratio), a menu sometimes another of its choices.
 * `row`: {kind: 'range' | 'log' | 'select', min, max, options}.
 */
export function seedValue(v, row, amt = 0.3, rng = Math.random) {
  if ((row.kind === 'range' || row.kind === 'log') && isNum(v) && isNum(row.min) && isNum(row.max)) {
    let x;
    if (row.kind === 'log' && row.min > 0) x = v * Math.exp((rng() - 0.5) * 2 * amt * Math.log(row.max / row.min));
    else x = v + (rng() - 0.5) * 2 * amt * (row.max - row.min);
    x = Math.max(row.min, Math.min(row.max, x));
    return Number.isInteger(v) ? Math.round(x) : x;
  }
  if (row.kind === 'select' && Array.isArray(row.options) && row.options.length > 1 && rng() < amt * 0.6) {
    const opts = row.options.map((o) => (Array.isArray(o) ? o[0] : o));
    const pick = opts[Math.floor(rng() * opts.length)];
    return typeof v === 'number' ? Number(pick) : pick;
  }
  return v;
}

/**
 * Chords blend: the progression made chord by chord from the worlds, by their pull. Each slot has
 * its own fixed point in 0–1 (spread evenly round the progression), and takes the chord of the
 * world whose share of the pull covers it (in letter order). So moving towards a world brings its
 * chords in one at a time, steadily, the same ones each time you pass the same place. The length
 * is the strongest world's; a slot a world doesn't have is the strongest world's.
 * `progs`: {letter: {slots, length}}. Returns {slots, length}.
 */
export function morphProgression(progs, ws) {
  const letters = PLANE_LETTERS.filter((w) => progs[w] && (ws[w] || 0) > 1e-3);
  if (!letters.length) return null;
  const top = letters.reduce((a, b) => (ws[b] > ws[a] ? b : a));
  const sum = letters.reduce((s, w) => s + ws[w], 0);
  const length = progs[top].length;
  const slots = structuredClone(progs[top].slots);
  for (let k = 0; k < length; k++) {
    const u = (0.5 + k * 0.6180339887) % 1;
    let acc = 0;
    let pick = top;
    for (const w of letters) {
      acc += ws[w] / sum;
      if (u <= acc + 1e-9) { pick = w; break; }
    }
    if (progs[pick].slots[k] && k < progs[pick].length) slots[k] = structuredClone(progs[pick].slots[k]);
  }
  return { slots, length };
}

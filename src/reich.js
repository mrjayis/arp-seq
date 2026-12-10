// Music as a gradual process, after Steve Reich: a short cycle of pulses, each a note or a rest,
// that changes one pulse at a time, every few bars, so slowly you hear it happen.
//
//  - Build up (beat construction, as in Drumming and Six Pianos): it starts from a single
//    note, and every few bars a rest becomes a note, until the whole pattern is there.
//  - Build and strip: then back down, a note at a time becoming a rest, and up again.
//  - Phase (Clapping Music, Piano Phase): the pattern plays with a copy of itself that slips one
//    pulse later every few bars, until it comes round to unison. One line plays the two as one
//    resultant pattern (as the voices in Drumming sing them): a note where either has one, loud
//    where both do, soft where only one does; the beat is heard from the loud ones.
//
// A cycle of notes and rests suggests a downbeat by how its notes group: a note on its own, the
// first of two, and the first and last of three or more stand out (Povel & Essens, 1985), and the
// ear hears the beat where those accents fall on the strongest places of a bar. As notes come and
// go, that grouping changes and the downbeat seems to move, though nothing else has: each new
// note (or rest) is chosen to shift it where one can. Pure (seeded by an rng), unit-tested.

export const REICH_PROCESSES = { off: 'Off', build: 'Build up', cycle: 'Build up and strip', phase: 'Phase' };
export const REICH_EVERY = [1, 2, 4, 8];

const parse = (s) => [...s].map((c) => c === 'x');
export const REICH_PATTERNS = {
  clapping: { label: 'Clapping Music (12: 3-2-1-2)', mask: parse('xxx.xx.x.xx.') },
  bell: { label: 'Bell (12: 7 notes)', mask: parse('x.x.xx.x.x.x') },
  drumming: { label: 'Three and two (12)', mask: parse('xx.xxx.xx.x.') },
  tresillo: { label: 'Tresillo (8: 3-3-2)', mask: parse('x..x..x.') },
  eight: { label: 'Eight (8: 5 notes)', mask: parse('xx.x.xx.') },
  clave: { label: 'Son clave (16)', mask: parse('x..x..x...x.x...') },
  sixteen: { label: 'Sixteen (16: 10 notes)', mask: parse('x.xx.x.xx.x.xx..') },
  random12: { label: 'Random (12)', length: 12 },
  random16: { label: 'Random (16)', length: 16 },
};

/**
 * A random pattern of `n` pulses: about two thirds notes, never more than two rests running,
 * and broken into at least three groups (so it has some shape to hear).
 */
export function randomPattern(n, rng = Math.random) {
  for (let tries = 0; tries < 200; tries++) {
    const m = Array.from({ length: n }, () => rng() < 0.65);
    m[0] = true;
    const groups = groupsOf(m);
    const longestRest = Math.max(0, ...restsOf(m));
    if (groups.length >= 3 && longestRest <= 2 && m.filter(Boolean).length < n - 2) return m;
  }
  return Array.from({ length: n }, (_, i) => i % 3 !== 2);
}

/** The pattern to build toward: a copy of a named one (or a new random one). */
export function patternFor(name, rng = Math.random) {
  const p = REICH_PATTERNS[name] || REICH_PATTERNS.clapping;
  return p.mask ? [...p.mask] : randomPattern(p.length, rng);
}

/** The runs of notes round the cycle, each as the pulses in it ([[0,1,2],[4,5],…]); all notes: one run with no start. */
export function groupsOf(mask) {
  const n = mask.length;
  const start = mask.findIndex((on, i) => on && !mask[(i - 1 + n) % n]);
  if (start < 0) return mask.some(Boolean) ? [mask.map((_, i) => i)] : [];
  const out = [];
  let cur = null;
  for (let k = 0; k < n; k++) {
    const i = (start + k) % n;
    if (mask[i]) { if (!cur) out.push((cur = [])); cur.push(i); } else cur = null;
  }
  return out;
}
/** The lengths of the runs of rests. */
function restsOf(mask) {
  return groupsOf(mask.map((on) => !on)).map((g) => g.length);
}

/** The pulses that stand out by grouping: a note alone, the first of two, the first and last of three or more. */
export function accents(mask) {
  const groups = groupsOf(mask);
  if (groups.length === 1 && groups[0].length === mask.length) return []; // all notes: nothing stands out
  const out = new Set();
  for (const g of groups) {
    out.add(g[0]);
    if (g.length >= 3) out.add(g[g.length - 1]);
  }
  return [...out].sort((a, b) => a - b);
}

/** How strong a place `k` pulses after the downbeat is in a cycle of `n`: the downbeat, the half, the quarters, the thirds. */
function strength(k, n) {
  if (k === 0) return 4;
  let w = 0;
  if (n % 2 === 0 && k === n / 2) w = 2;
  if (n % 4 === 0 && (k === n / 4 || k === (3 * n) / 4)) w = Math.max(w, 1);
  if (n % 3 === 0 && (k === n / 3 || k === (2 * n) / 3)) w = Math.max(w, 1);
  return w;
}

/**
 * Where the pattern seems to start: the note on which its accents fall best on a bar's strong
 * places, ties going to a note after a rest, then to `prev` (the ear holds on to a downbeat it has
 * until something better comes), then to the earliest. null for an empty pattern.
 */
export function impliedDownbeat(mask, prev = null) {
  const n = mask.length;
  const acc = accents(mask);
  if (!acc.length) return mask.some(Boolean) ? (prev !== null && mask[prev] ? prev : mask.indexOf(true)) : null;
  let best = null;
  for (let p = 0; p < n; p++) {
    if (!mask[p]) continue;
    const score = acc.reduce((s, a) => s + strength((a - p + n) % n, n), 0) * 4
      + (mask[(p - 1 + n) % n] ? 0 : 2) + (p === prev ? 1 : 0);
    if (!best || score > best.score) best = { p, score };
  }
  return best.p;
}

/** The pattern moved `r` pulses later. */
export const rotate = (mask, r) => mask.map((_, i) => mask[(i - r + mask.length * 8) % mask.length]);

/**
 * A process's state at the start: {target, mask, phase ('build' | 'full' | 'strip' | 'bare'),
 * rot, downbeat, changed (the pulse just added or taken away, or null), moved}. Build starts
 * from one note: one of the target's, but not where its downbeat will be, so that the beat
 * first heard is later overturned.
 */
export function reichStart(process, target, rng = Math.random) {
  if (process === 'phase') {
    return { target, mask: [...target], strong: [...target], phase: 'phase', rot: 0, hold: 0, downbeat: impliedDownbeat(target), changed: null, moved: false };
  }
  const final = impliedDownbeat(target);
  const notes = target.map((on, i) => (on ? i : -1)).filter((i) => i >= 0);
  const others = notes.filter((i) => i !== final);
  const seed = (others.length ? others : notes)[Math.floor(rng() * (others.length || notes.length))];
  const mask = target.map((_, i) => i === seed);
  return { target, mask, phase: 'build', rot: 0, hold: 0, downbeat: seed, changed: seed, moved: false };
}

/** Change one pulse, choosing among `cands`, preferring one that moves the downbeat. */
function change(state, cands, on, rng) {
  const tried = cands.map((i) => {
    const mask = state.mask.map((m, k) => (k === i ? on : m));
    return { i, mask, db: impliedDownbeat(mask, state.downbeat) };
  });
  const moving = tried.filter((t) => t.db !== state.downbeat);
  const pool = moving.length ? moving : tried;
  const pick = pool[Math.floor(rng() * pool.length)];
  return { ...state, mask: pick.mask, downbeat: pick.db, changed: pick.i, moved: pick.db !== state.downbeat };
}

/** The next stage of the process (every few bars). */
export function reichNext(state, process, rng = Math.random) {
  const s = { ...state, changed: null, moved: false };
  if (process === 'phase') {
    const rot = (state.rot + 1) % state.target.length;
    const mask = resultant(state.target, rot);
    // The notes both play are the loud ones, and the beat is heard from them.
    const strong = rotate(state.target, rot).map((on, i) => on && state.target[i]);
    const downbeat = impliedDownbeat(strong.some(Boolean) ? strong : mask, state.downbeat);
    return { ...s, rot, mask, strong, downbeat, moved: downbeat !== state.downbeat };
  }
  const missing = state.target.map((on, i) => (on && !state.mask[i] ? i : -1)).filter((i) => i >= 0);
  const present = state.mask.map((on, i) => (on ? i : -1)).filter((i) => i >= 0);
  if (state.phase === 'build') {
    if (!missing.length) return { ...s, phase: 'full', hold: 0 };
    const next = change(s, missing, true, rng);
    return missing.length === 1 ? { ...next, phase: 'full', hold: 0 } : next;
  }
  if (state.phase === 'full') {
    // Build up holds the whole pattern; Build up and strip holds it two stages, then takes notes away.
    if (process !== 'cycle' || state.hold < 1) return { ...s, hold: state.hold + 1 };
    return { ...change(s, present, false, rng), phase: present.length <= 2 ? 'bare' : 'strip', hold: 0 };
  }
  if (state.phase === 'strip') {
    const next = change(s, present, false, rng);
    return present.length <= 2 ? { ...next, phase: 'bare', hold: 0 } : next;
  }
  // Bare (one note left): build up again.
  return { ...change(s, missing, true, rng), phase: missing.length === 1 ? 'full' : 'build' };
}

/** The pattern together with itself `r` pulses later: a note where either has one. */
export const resultant = (target, r) => rotate(target, r).map((on, i) => on || target[i]);

/**
 * How loud pulse number `step` (of the arp's steps since Play) plays: 0 for a rest, 1 for a note,
 * 0.6 in Phase for a note only one of the two parts plays.
 */
export function reichLevel(state, step) {
  if (!state) return 1;
  const n = state.mask.length;
  const i = ((step % n) + n) % n;
  if (!state.mask[i]) return 0;
  return state.strong && !state.strong[i] ? 0.6 : 1;
}

/** Whether pulse number `step` (of the arp's steps since Play) is a rest in the pattern. */
export const reichRest = (state, step) => !!state && !state.mask[((step % state.mask.length) + state.mask.length) % state.mask.length];

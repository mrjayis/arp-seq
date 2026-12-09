// Progression fills: every few rounds, the last chord or two are swapped for a passage that
// leads back into the first chord, as a drum machine's fill leads back to the 1.
//
//  - Tonnetz (neo-Riemannian): a short walk of P, L and R moves (each changes one note of a
//    triad by a step and keeps the other two), ending one move from the first chord, so
//    each change is smooth however far it goes. P: C ↔ Cm; R: C ↔ Am; L: C ↔ Em. Two
//    moves together (PL, PR, LR…) reach the hexatonic and octatonic neighbours (C → A♭, E♭).
//  - Turnaround: the functional ways into a chord: ii–V, the tritone-sub ii–V, the backdoor
//    iv–♭VII7, V/V–V, ♭III–♭II; or one chord: V7, ♭II7, ♭VII7, vii°7, iv.
// Pure (seeded by an rng), unit-tested.

import { CHORDS, slotNotes } from './core.js?v=431';

export const PROG_FILL_STYLES = { off: 'Off', tonnetz: 'Tonnetz', turnaround: 'Turnaround', negative: 'Negative harmony', mix: 'Mix' };
export const PROG_FILL_EVERY = [1, 2, 4, 8];
export const PROG_FILL_LENGTHS = [1, 2];

const pc = (n) => ((n % 12) + 12) % 12;
const FLAT_NAMES = new Set([1, 3, 8, 10]);
const key = (t) => `${t.root}${t.minor ? 'm' : ''}`;

/**
 * A chord's place on the Tonnetz: the major or minor triad at its core, or null for a rest.
 * Seventh chords are their triad (G7 → G, Am7 → Am); a half-diminished chord is the minor
 * triad a minor third up (Bø: Dm), a diminished one the dominant it stands for (B°: G).
 */
export function triadOf(chord) {
  if (!chord || chord.type === 'rest') return null;
  const iv = (CHORDS[chord.type]?.intervals || [0, 4, 7]).map((i) => i % 12); // as pitch classes (4ths, 5ths, 11ths…)
  const has = (n) => iv.includes(n);
  if (chord.type === 'hdim7') return { root: pc(chord.root + 3), minor: true };
  if (CHORDS[chord.type]?.upper != null) return { root: pc(chord.root), minor: false }; // a polychord: its dominant (A♭/C7: C)
  if (has(3) && has(6) && !has(7)) return { root: pc(chord.root + 8), minor: false }; // dim, dim7
  return { root: pc(chord.root), minor: has(3) && !has(4) };
}

/** The three moves. Each flips the triad between major and minor. */
export const PLR = {
  P: (t) => ({ root: t.root, minor: !t.minor }),
  R: (t) => (t.minor ? { root: pc(t.root + 3), minor: false } : { root: pc(t.root + 9), minor: true }),
  L: (t) => (t.minor ? { root: pc(t.root + 8), minor: false } : { root: pc(t.root + 4), minor: true }),
};

/** The triads one move away ({t, moves: 'P'}), and two (moves: 'PL'…), each once, nearest first. */
export function neighbours(t) {
  const seen = new Map([[key(t), null]]);
  const out = [];
  for (const [a, fa] of Object.entries(PLR)) {
    const n = fa(t);
    if (!seen.has(key(n))) { seen.set(key(n), a); out.push({ t: n, moves: a }); }
  }
  for (const [a, fa] of Object.entries(PLR)) {
    for (const [b, fb] of Object.entries(PLR)) {
      if (a === b) continue;
      const n = fb(fa(t));
      if (!seen.has(key(n))) { seen.set(key(n), a + b); out.push({ t: n, moves: a + b }); }
    }
  }
  return out;
}

/** Moves from triad a to b: 1 or 2, or 0 when b isn't within two. */
export function distance(a, b) {
  const hit = neighbours(a).find((n) => key(n.t) === key(b));
  return hit ? hit.moves.length : 0;
}

/**
 * The chord type for a new triad, in the flavour of the chord it replaces: a seventh stays a
 * seventh (a dominant 7 becomes min7 when the triad goes minor), a sixth a sixth, a ninth a ninth.
 */
export function flavour(type, minor) {
  const families = [
    [['dom7', 'dom7sus4', 'dom7b5', 'dom7s11', 'aug7'], 'dom7', 'min7'],
    [['dom9', 'dom13', 'dom7s9', 'dom7b9', 'alt'], 'dom9', 'min9'],
    [['dom13b9s11', 'dom7b9s11', 'dom13b9', 'dom13s11', 'dom9s11', 'dom7b9b13', 'dom7s9b13', 'dom13sus4', 'dom7b9sus4', 'polyVI', 'polybVI', 'polybV'], 'dom13s11', 'min13'],
    [['maj13s11'], 'maj13s11', 'min13'],
    [['min13', 'min11b5'], 'maj13s11', 'min13'],
    [['maj7', 'maj7s11', 'maj7s5', 'min7', 'hdim7', 'dim7', 'minmaj7'], 'maj7', 'min7'],
    [['maj6', 'six9', 'min6'], 'maj6', 'min6'],
    [['maj9', 'min9', 'add9'], 'maj9', 'min9'],
    [['min11', 'dom11', 'maj9s11'], 'maj9s11', 'min11'],
    [['q4min', 'q4maj', 'q4'], 'q4maj', 'q4min'],
    [['q5maj', 'q5min'], 'q5maj', 'q5min'],
  ];
  for (const [types, maj, min] of families) if (types.includes(type)) return minor ? min : maj;
  return minor ? 'min' : 'maj';
}

function weighted(cands, rng) {
  const total = cands.reduce((s, c) => s + c.w, 0);
  if (!total) return null;
  let r = rng() * total;
  for (const c of cands) { r -= c.w; if (r <= 0) return c; }
  return cands[cands.length - 1];
}

/**
 * A Tonnetz fill of `k` chords (1 or 2) from `from` (the chord before it) into `to` (the first
 * chord of the next round), each a move or two from the last, the final one a move or two from
 * `to`. `replaced`: the chords it stands in for (their flavours are kept, and a fill that would
 * just play them again isn't chosen). Returns [{root, type}] or null if there's no way.
 */
export function tonnetzFill(from, to, k, replaced, rng = Math.random) {
  const A = triadOf(from) || triadOf(to);
  const T = triadOf(to);
  if (!A || !T) return null;
  const same = replaced.map((c) => triadOf(c));
  const avoid = new Set([key(T)]);
  const cands = [];
  const ending = (f) => { const d = distance(f, T); return d === 1 ? 3 : d === 2 ? 1 : 0; };
  for (const n1 of neighbours(A)) {
    if (avoid.has(key(n1.t))) continue;
    const near1 = n1.moves.length === 1 ? 2 : 1;
    if (k === 1) {
      const w = ending(n1.t) * near1;
      if (w && !(same[0] && key(same[0]) === key(n1.t))) cands.push({ path: [n1.t], w });
      continue;
    }
    for (const n2 of neighbours(n1.t)) {
      if (avoid.has(key(n2.t)) || key(n2.t) === key(A)) continue;
      const near2 = n2.moves.length === 1 ? 2 : 1;
      const w = ending(n2.t) * near1 * near2;
      const unchanged = same[0] && same[1] && key(same[0]) === key(n1.t) && key(same[1]) === key(n2.t);
      if (w && !unchanged) cands.push({ path: [n1.t, n2.t], w });
    }
  }
  const pick = weighted(cands, rng);
  if (!pick) return null;
  return pick.path.map((t, i) => ({ root: t.root, type: flavour(replaced[i]?.type || 'maj', t.minor) }));
}

/** A turnaround of `k` chords (1 or 2) into `to`, chosen at random among the usual ones. */
export function turnaroundFill(to, k, rng = Math.random) {
  if (!to || to.type === 'rest') return null;
  const t = to.root;
  const minor = !!CHORDS[to.type]?.minor;
  const V = minor ? 'dom7b9' : 'dom7';
  const two = minor ? 'hdim7' : 'min7';
  const options = k === 1
    ? [[[7, V]], [[1, 'dom7']], [[10, 'dom7']], [[11, 'dim7']], [[5, minor ? 'min7' : 'min6']]]
    : [
      [[2, two], [7, V]], // ii–V
      [[8, 'min7'], [1, 'dom7']], // the tritone sub's ii–V
      [[5, 'min7'], [10, 'dom7']], // backdoor: iv–♭VII7
      [[2, 'dom7'], [7, V]], // V/V–V
      [[3, 'maj7'], [1, 'maj7']], // ♭III–♭II, sliding in
    ];
  const pick = options[Math.min(options.length - 1, Math.floor(rng() * options.length))];
  return pick.map(([iv, type]) => ({ root: pc(t + iv), type }));
}

/**
 * The progression as it plays on round `round`: `slots` ({root, type, beats…}) with the last
 * `length` chords replaced by a fill when this is a fill round (the last of every `every`, if
 * the `chance` 0–100 comes up). `rngFor(round)` gives that round's seeded rng. Returns
 * {slots, filled: Set of indexes} (the slots unchanged, filled empty, on other rounds).
 */
export function fillRound(slots, round, { style = 'off', every = 4, length = 2, chance = 100, tonic = null, axis = 'tonic5', voicing = false, octave = 3 } = {}, rngFor) {
  const none = { slots, filled: new Set() };
  if (style === 'off' || !slots.length || (round + 1) % Math.max(1, every) !== 0) return none;
  const rng = rngFor(round);
  if (rng() * 100 >= chance) return none;
  const k = Math.min(length, slots.length - 1);
  if (k < 1) return none;
  const at = slots.length - k;
  const to = slots.find((s) => s.type !== 'rest'); // the next round starts here
  let from = null;
  for (let i = at - 1; i >= 0 && !from; i--) if (slots[i].type !== 'rest') from = slots[i];
  const replaced = slots.slice(at);
  const kinds = tonic === null ? ['tonnetz', 'turnaround'] : ['tonnetz', 'turnaround', 'negative'];
  const kind = style === 'mix' ? kinds[Math.min(kinds.length - 1, Math.floor(rng() * kinds.length))] : style;
  const chords = (kind === 'tonnetz' ? tonnetzFill(from, to, k, replaced, rng) : null)
    || (kind === 'negative' && tonic !== null ? negativeSlice(slots, at, tonic, { axis, voicing, octave }) : null)
    || turnaroundFill(to, k, rng);
  if (!chords) return none;
  const out = slots.map((s) => s);
  const filled = new Set();
  chords.forEach((c, j) => {
    const i = at + j;
    out[i] = { ...slots[i], root: c.root, type: c.type, inv: c.inv || 0, ...(Number.isInteger(c.oct) ? { oct: c.oct } : {}), flat: FLAT_NAMES.has(c.root) }; // D♭ E♭ A♭ B♭, but F♯
    filled.add(i);
  });
  return { slots: out, filled };
}

// ---- A whole progression from a walk on the Tonnetz.

export const TONNETZ_WALKS = {
  smooth: 'Smooth: one move a chord',
  wide: 'Wide: one or two moves',
  hexatonic: 'Hexatonic: P and L in turn',
  octatonic: 'Octatonic: P and R in turn',
  fifths: 'Fifths: L and R in turn',
  cube: 'Cube Dance: half steps, through augmented chords',
  towers: 'Power Towers: 7ths, through diminished 7ths',
};

/**
 * `length` chords walking the Tonnetz from `start` ({root, minor}). Smooth and Wide pick
 * moves at random (never straight back where they came from, and not to a chord just
 * played); with `close`, the last chord is a move from the start, so the loop comes round
 * smoothly (a Smooth walk too short or odd to get there one move at a time takes a double
 * move or two on the way). The cycles alternate two moves (hexatonic: C Cm A♭ A♭m E Em…;
 * octatonic: C Cm E♭ E♭m F♯ F♯m…; fifths: C Em G Bm D…), starting with either.
 * `sevenths`: maj7 / min7 instead of triads. Returns [{root, type}].
 */
/** How a Tonnetz walk's chords are voiced: each colour's [major, minor] type ('mixed': any of them, chord by chord). */
export const TONNETZ_COLOURS = {
  triads: { label: 'Triads', types: ['maj', 'min'] },
  sevenths: { label: '7ths', types: ['maj7', 'min7'] },
  ninths: { label: '9ths', types: ['maj9', 'min9'] },
  elevenths: { label: '11ths (maj9♯11 / m11)', types: ['maj9s11', 'min11'] },
  fourths: { label: 'Stacked 4ths', types: ['q4maj', 'q4min'] },
  fifths: { label: 'Stacked 5ths', types: ['q5maj', 'q5min'] },
  // Jazz tensions: a major chord as an extended or altered dominant (or maj13♯11), a minor one as m11 / m13.
  tensions: { label: 'Jazz tensions (13♭9♯11, 13♯11, 7♭9♭13…)', types: null, major: ['dom13b9s11', 'dom13s11', 'dom13b9', 'dom7b9s11', 'dom9s11', 'dom7b9b13', 'dom7s9b13', 'dom13sus4', 'maj13s11', 'polyVI', 'polybVI', 'polybV'], minor: ['min11', 'min13'] },
  // Polychords: each major chord a triad over its 7th (A/C7, A♭/C7, G♭/C7 over C), each minor one m11 / m13.
  polychords: { label: 'Polychords (A/C7, A♭/C7, G♭/C7)', types: null, major: ['polyVI', 'polybVI', 'polybV'], minor: ['min11', 'min13'] },
  mixed: { label: 'Mixed (any of these)', types: null },
};
/** A triad's chord type in a colour (`rng` picks one for Mixed). */
export function colourType(minor, colour = 'triads', rng = Math.random) {
  let c = TONNETZ_COLOURS[colour] || TONNETZ_COLOURS.triads;
  if (!c.types && !c.major) {
    const rich = ['sevenths', 'ninths', 'elevenths', 'fourths', 'fifths', 'tensions', 'polychords'];
    c = TONNETZ_COLOURS[rich[Math.floor(rng() * rich.length)]];
  }
  if (c.major) { const list = minor ? c.minor : c.major; return list[Math.floor(rng() * list.length)]; }
  return c.types[minor ? 1 : 0];
}

/**
 * Bright: major chords only. Every single P, L or R move turns major into minor, so a bright
 * walk moves two at a time (the 2-move neighbours of a major chord are all major: from C, G F
 * A E A♭ E♭), Wide also four (F♯ B B♭ D♭ D); the cycles take their pair of moves at once
 * (hexatonic C A♭ E, octatonic C E♭ F♯ A, fifths C G D A); a minor start is its relative major.
 */
const brightStart = (t) => (t.minor ? PLR.R(t) : t);
function brightWalk({ start, n, walk, close, rng }) {
  const s0 = brightStart(start);
  const cycles = { hexatonic: ['P', 'L'], octatonic: ['P', 'R'], fifths: ['L', 'R'] };
  if (cycles[walk]) {
    const [a, b] = rng() < 0.5 ? cycles[walk] : [...cycles[walk]].reverse();
    const path = [s0];
    for (let i = 1; i < n; i++) path.push(PLR[b](PLR[a](path[i - 1])));
    return path;
  }
  const ds = walk === 'wide' ? [2, 4] : [2];
  const reach = (t) => [...tonnetzDistances(t).values()].filter((x) => ds.includes(x.d) && !x.t.minor).map((x) => x.t);
  let best = null;
  for (let tries = 0; tries < 300; tries++) {
    const path = [s0];
    for (let i = 1; i < n; i++) {
      const recent = new Set(path.slice(-3).map(key));
      let pool = reach(path[i - 1]).filter((t) => !recent.has(key(t)));
      // Looping back: the last chord two moves from the first (as close as major chords get).
      if (close && i === n - 1 && n > 2) {
        const ends = pool.filter((t) => tonnetzDistance(t, s0) === 2);
        if (ends.length) pool = ends;
      }
      if (!pool.length) pool = reach(path[i - 1]);
      path.push(pool[Math.floor(rng() * pool.length)]);
    }
    const back = n > 1 ? tonnetzDistance(path[n - 1], s0) : 2;
    const distinct = new Set(path.map(key)).size;
    const score = (close ? (back === 2 ? 20 : 0) : 20) + distinct;
    if (score >= 20 + n) return path;
    if (!best || score > best.score) best = { path, score };
  }
  return best.path;
}

export function tonnetzProgression({ start = { root: 0, minor: false }, length = 4, walk = 'smooth', close = true, sevenths = false, colour = sevenths ? 'sevenths' : 'triads', bright = false, rng = Math.random } = {}) {
  const n = Math.max(1, Math.round(length));
  if (PARSIMONY_GRAPHS[walk]) {
    const path = parsimonyWalk({ start, length: n, graph: walk, close, rng });
    // Cube Dance in a colour: major and minor chords take it, the augmented ones stay augmented (maj7♯5 among 7ths and up).
    if (walk === 'towers' || colour === 'triads') return path;
    return path.map((c) => (c.type === 'aug' ? { root: c.root, type: 'maj7s5' } : { root: c.root, type: colourType(c.type === 'min', colour, rng) }));
  }
  const out = (path) => path.map((t) => ({ root: t.root, type: colourType(t.minor, colour, rng) }));
  if (bright) return out(brightWalk({ start, n, walk, close, rng }));
  const cycles = { hexatonic: ['P', 'L'], octatonic: ['P', 'R'], fifths: ['L', 'R'] };
  if (cycles[walk]) {
    const pair = rng() < 0.5 ? cycles[walk] : [...cycles[walk]].reverse();
    const path = [start];
    for (let i = 1; i < n; i++) path.push(PLR[pair[(i - 1) % 2]](path[i - 1]));
    return out(path);
  }
  const reach = (t) => (walk === 'wide' ? neighbours(t) : Object.entries(PLR).map(([m, f]) => ({ t: f(t), moves: m })));
  // Single moves form a honeycomb: every loop is an even number of moves, the smallest 6. So a
  // Smooth walk that can't come round one move at a time takes a double move or two on the
  // way: one for an odd number of chords, two for 4 (2+2+1+1: round a hexagon).
  const doubles = walk === 'wide' || !close || n <= 2 ? 0 : n % 2 === 1 ? 1 : n < 6 ? 6 - n : 0;
  let best = null;
  for (let tries = 0; tries < 400; tries++) {
    const path = [start];
    let last = '';
    // Where the double moves go (never the last step, which comes back next to the start).
    const spots = Array.from({ length: n - 2 }, (_, k) => k + 1);
    const doubleAt = new Set();
    while (doubleAt.size < Math.min(doubles, spots.length)) doubleAt.add(spots[Math.floor(rng() * spots.length)]);
    for (let i = 1; i < n; i++) {
      const recent = new Set(path.slice(-3).map(key));
      const from = path[i - 1];
      let pool;
      if (doubleAt.has(i)) pool = neighbours(from).filter((x) => x.moves.length === 2 && !recent.has(key(x.t)));
      else {
        pool = reach(from).filter((x) => x.moves !== last && !recent.has(key(x.t)));
        // The last chord, looping back: one move from the start, if it can be.
        if (close && i === n - 1) {
          const ends = pool.filter((x) => distance(x.t, start) === 1);
          if (ends.length) pool = ends;
        }
      }
      if (!pool.length) pool = reach(from);
      const pick = pool[Math.floor(rng() * pool.length)];
      path.push(pick.t);
      last = pick.moves.length === 1 ? pick.moves : [...pick.moves].reverse().join(''); // undoing it is the reverse
    }
    // How it comes round: a move from the start is best (two will do, if that's all there is).
    const back = n > 1 ? distance(path[n - 1], start) : 1;
    const distinct = new Set(path.map(key)).size;
    const score = (close ? (back === 1 ? 20 : back === 2 ? 10 : 0) : 20) + distinct;
    if (score >= 20 + n) return out(path);
    if (!best || score > best.score) best = { path, score };
  }
  return out(best.path);
}


// ---- Parsimonious graphs (Douthett & Steinbach, 1998): chords joined when one note moves a
// half step and the rest stay. Cube Dance: the 24 major and minor triads, in four hexatonic
// rings (P and L: C Cm A♭ A♭m E Em), and the 4 augmented triads between the rings (C+ is a
// half step from C, E and A♭, and from C♯m, Fm and Am). Power Towers: the dominant 7ths, minor
// 7ths and half-diminished 7ths, joined through the 3 diminished 7ths (C7 ↔ C♯°7 ↔ C♯ø).

export const PARSIMONY_GRAPHS = {
  cube: { types: ['maj', 'min', 'aug'], doors: ['aug'] },
  towers: { types: ['dom7', 'min7', 'hdim7', 'dim7'], doors: ['dim7'] },
};
const setKey = (s) => [...s].sort((a, b) => a - b).join(',');

/** The chord in `types` with exactly the notes of `set`, preferring the roots in `prefer` (for aug and dim7, which have several). */
function chordIn(set, types, prefer = []) {
  const roots = [...new Set([...prefer.filter((r) => set.has(r)), ...set])];
  for (const type of types) for (const root of roots) if (sameSet(pcsOf(root, type), set)) return { root, type };
  return null;
}

/** The chords of a graph a half step from `chord`: [{chord, from, to}] (the note that moved, from → to). */
export function parsimonyNeighbours(chord, graph = 'cube') {
  const { types } = PARSIMONY_GRAPHS[graph];
  const set = pcsOf(chord.root, chord.type);
  const out = [];
  const seen = new Set([setKey(set)]);
  for (const n of [...set].sort((a, b) => a - b)) {
    for (const d of [-1, 1]) {
      const to = pc(n + d);
      if (set.has(to)) continue;
      const next = new Set([...set].filter((x) => x !== n));
      next.add(to);
      const k = setKey(next);
      if (seen.has(k)) continue;
      const c = chordIn(next, types, [chord.root, to]);
      if (c) { seen.add(k); out.push({ chord: c, from: n, to }); }
    }
  }
  return out;
}

/** The move from chord a to b, if it's one half step ({from, to}), else null. */
export function parsimonyMove(a, b) {
  const A = pcsOf(a.root, a.type);
  const B = pcsOf(b.root, b.type);
  if (A.size !== B.size) return null;
  const gone = [...A].filter((x) => !B.has(x));
  const come = [...B].filter((x) => !A.has(x));
  if (gone.length !== 1 || come.length !== 1) return null;
  const d = pc(come[0] - gone[0]);
  return d === 1 || d === 11 ? { from: gone[0], to: come[0] } : null;
}

/**
 * `length` chords walking Cube Dance or Power Towers from `start` ({root, minor}: a triad, or a
 * dom7 / min7 for the towers), every chord a half step from the last. The augmented (or
 * diminished 7th) chords are doorways, taken now and then, so the walk passes through one into
 * another ring (C → C+ → Fm); never straight back, and not to a chord just played. With `close`,
 * the last chord is a half step from the first (or as near as it gets). Returns [{root, type}].
 */
export function parsimonyWalk({ start = { root: 0, minor: false }, length = 4, graph = 'cube', close = true, rng = Math.random } = {}) {
  const n = Math.max(1, Math.round(length));
  const { doors } = PARSIMONY_GRAPHS[graph];
  const s0 = { root: pc(start.root), type: graph === 'towers' ? (start.minor ? 'min7' : 'dom7') : (start.minor ? 'min' : 'maj') };
  const k = (c) => setKey(pcsOf(c.root, c.type));
  const near = (a, b) => !!parsimonyMove(a, b);
  const twoAway = (a, b) => parsimonyNeighbours(a, graph).some((x) => near(x.chord, b));
  let best = null;
  for (let tries = 0; tries < 400; tries++) {
    const path = [s0];
    for (let i = 1; i < n; i++) {
      const from = path[i - 1];
      const recent = new Set(path.slice(-3).map(k));
      let pool = parsimonyNeighbours(from, graph).filter((x) => !recent.has(k(x.chord)));
      if (close && i === n - 1 && n > 2) {
        const ends = pool.filter((x) => near(x.chord, s0));
        if (ends.length) pool = ends;
      }
      if (!pool.length) pool = parsimonyNeighbours(from, graph);
      // A doorway now and then (they're passing chords): a third as likely as a ring chord.
      const w = pool.map((x) => ({ x, w: doors.includes(x.chord.type) ? 1 : 3 }));
      path.push(weighted(w, rng).x.chord);
    }
    const back = n > 1 ? (near(path[n - 1], s0) ? 1 : twoAway(path[n - 1], s0) ? 2 : 0) : 1;
    const distinct = new Set(path.map(k)).size;
    const crosses = path.some((c) => doors.includes(c.type)) ? 1 : 0;
    const want = n >= 4 ? 1 : 0;
    const score = (close ? (back === 1 ? 20 : back === 2 ? 10 : 0) : 20) + distinct + Math.min(crosses, want);
    if (score >= 20 + n + want) { best = { path, score }; break; }
    if (!best || score > best.score) best = { path, score };
  }
  // A diminished 7th named as the leading-tone chord of the one it goes to (C♯°7 → Dm7), where it is one.
  return best.path.map((c, i) => {
    const next = best.path[(i + 1) % n];
    if (c.type === 'dim7' && next && pcsOf(c.root, c.type).has(pc(next.root - 1))) return { root: pc(next.root - 1), type: 'dim7' };
    return { ...c };
  });
}

// ---- Negative harmony: every note mirrored across the axis between the key's tonic and its
// fifth (in C: C ↔ G, D ↔ F, E ↔ E♭, A ↔ B♭, B ↔ A♭, F♯ ↔ C♯). Major turns minor and back,
// V7 becomes a minor iv6 (G7 → Fm6), and doing it twice gives back what you started with.

/** A pitch class's mirror image, in the key of `tonic`. */
export const negativePc = (n, tonic) => pc(2 * tonic + 7 - n);

// Which chord to call a set of notes, most usual first.
const NAME_ORDER = ['maj', 'min', 'dom7', 'min7', 'maj7', 'min6', 'maj6', 'hdim7', 'dim', 'dim7', 'aug', 'sus2', 'sus4',
  'minmaj7', 'add9', 'dom9', 'min9', 'maj9', 'six9', 'dom7sus4', 'min11', 'dom13', 'dom7b9', 'dom7s9', 'dom7s11', 'dom7b5', 'aug7', 'maj7s11', 'maj7s5', 'alt',
  'dom9s11', 'dom13s11', 'dom13b9', 'dom7b9s11', 'dom13b9s11', 'dom7b9b13', 'dom7s9b13', 'dom13sus4', 'dom7b9sus4', 'maj13s11', 'min13', 'min11b5'];
const pcsOf = (root, type) => new Set((CHORDS[type]?.intervals || [0, 4, 7]).map((i) => pc(root + i)));
const sameSet = (a, b) => a.size === b.size && [...a].every((x) => b.has(x));

/**
 * The chord for a set of pitch classes: preferring `rootHint` as its root, the usual chord
 * names first; if no chord has exactly those notes, the closest.
 */
export function nameChord(set, rootHint = null) {
  const roots = [...set];
  if (rootHint !== null && set.has(rootHint)) roots.unshift(rootHint);
  for (const root of roots) for (const type of NAME_ORDER) if (CHORDS[type] && sameSet(pcsOf(root, type), set)) return { root, type };
  let best = null;
  for (const root of roots) {
    for (const [i, type] of NAME_ORDER.entries()) {
      if (!CHORDS[type]) continue;
      const c = pcsOf(root, type);
      const shared = [...c].filter((x) => set.has(x)).length;
      const score = shared * 2 - (c.size - shared) - (set.size - shared) - i * 0.01;
      if (!best || score > best.score) best = { root, type, score };
    }
  }
  return { root: best.root, type: best.type };
}

/**
 * A chord's negative-harmony counterpart in the key of `tonic`. Its root is the mirror of
 * the original's fifth (C → Cm, G → Fm, G7 → Fm6, F → Gm), as the theory usually names them;
 * when no chord has its root there, the plainest name for the notes (Cmaj7 → A♭maj7).
 */
export function negativeChord(chord, tonic) {
  return mirrorChord(chord, 2 * tonic + 7);
}

/** A chord mirrored across the axis whose two notes add up to `sum` (each note n → sum − n). */
export function mirrorChord(chord, sum) {
  if (!chord || chord.type === 'rest' || !CHORDS[chord.type]) return chord;
  const iv = CHORDS[chord.type].intervals;
  const flip = (n) => pc(sum - n);
  const set = new Set(iv.map((i) => flip(chord.root + i)));
  const fifth = iv.find((i) => i === 7) ?? iv.find((i) => i === 6 || i === 8);
  const hint = fifth === undefined ? null : flip(chord.root + fifth);
  // The usual name at that root, else (an unusual one there) the plainest name anywhere.
  const named = nameChord(set, hint);
  const plain = hint !== null && named.root !== hint ? named : nameChord(set);
  const out = hint !== null && named.root !== hint ? named : NAME_ORDER.indexOf(named.type) <= NAME_ORDER.indexOf(plain.type) + 2 ? named : plain;
  // A major 6th is written as its relative minor 7th (E♭6 = Cm7), the more usual name.
  return out.type === 'maj6' ? { root: pc(out.root + 9), type: 'min7' } : out;
}

/**
 * Where negative harmony mirrors: the axis for each chord, as the sum its notes and their mirrors
 * make (n → sum − n).
 * - tonic5: across the key's tonic and 5th (in C, between E and E♭: C ↔ G), the usual one.
 * - tonic: around the tonic itself (C ↔ C, E ↔ A♭, G ↔ F): plain inversion, harsher.
 * - own: across each chord's own root and 5th: a triad turns into its parallel (C ↔ Cm), a 7th
 *   chord follows the mirror (A7 ↔ Am6, Cmaj7 ↔ A♭maj7).
 * - local: across the key each chord is heading for. A secondary dominant (a 7th chord a 5th above
 *   the next chord) mirrors around the chord it resolves to, and the ii before it goes with it
 *   (Em7 A7 → Dm: around D), so it still pulls where it's going; everything else around the key.
 */
export const NEGATIVE_AXES = { tonic5: 'Tonic–5th', tonic: 'Tonic', own: 'Each chord\'s own', local: 'Local key' };
const isDominant = (c) => { const iv = CHORDS[c?.type]?.intervals || []; return iv.includes(4) && iv.includes(10); };
const isPre = (c) => { const iv = CHORDS[c?.type]?.intervals || []; return iv.includes(3) && !iv.includes(11); };
export function negativeAxes(slots, tonic, axis = 'tonic5') {
  const n = slots.length;
  const next = (i) => { for (let k = 1; k < n; k++) { const s = slots[(i + k) % n]; if (s && s.type !== 'rest') return s; } return null; };
  const local = slots.map(() => tonic);
  if (axis === 'local') {
    // Dominants first (one resolving to another takes its target), then the ii's before them.
    slots.forEach((s, i) => { const t = next(i); if (s?.type !== 'rest' && isDominant(s) && t && pc(s.root + 5) === t.root) local[i] = t.root; });
    slots.forEach((s, i) => {
      const t = next(i);
      const j = t ? slots.indexOf(t) : -1;
      if (s?.type !== 'rest' && isPre(s) && t && isDominant(t) && pc(s.root + 5) === t.root && local[j] !== tonic) local[i] = local[j];
    });
  }
  return slots.map((s, i) => (axis === 'tonic' ? 2 * tonic : axis === 'own' ? 2 * (s?.root ?? 0) + 7 : 2 * local[i] + 7));
}

/**
 * The progression in negative harmony, around `axis` (see negativeAxes). `voicing`: mirror the
 * chords as voiced, in pitch, not just their notes' names: the top note becomes the bass (the
 * mirrored chord's inversion and register are set so its lowest note is the mirror of the original's
 * highest), as a real mirror turns a voicing upside down. `octave`: the progression's.
 */
export function negativeProgression(slots, tonic, { axis = 'tonic5', voicing = false, octave = 3 } = {}) {
  const sums = negativeAxes(slots, tonic, axis);
  return slots.map((s, i) => {
    if (!s || s.type === 'rest' || !CHORDS[s.type]) return s;
    const n = mirrorChord(s, sums[i]);
    const out = { ...s, root: n.root, type: n.type, inv: 0, oct: s.oct || 0 };
    if (!voicing || CHORDS[n.type]?.fixed) return out;
    const notes = slotNotes(s, octave);
    if (!notes.length) return out;
    // Mirror in pitch around the axis nearest the chord, so it stays in its register.
    const mean = notes.reduce((a, b) => a + b, 0) / notes.length;
    const k = Math.round((2 * mean - sums[i]) / 12);
    const mirrored = notes.map((x) => sums[i] + 12 * k - x);
    const bass = Math.min(...mirrored);
    const iv = CHORDS[n.type].intervals;
    const inv = iv.findIndex((x) => pc(n.root + x) === pc(bass));
    out.inv = Math.max(0, inv);
    out.oct = 0;
    const low = Math.min(...slotNotes(out, octave));
    out.oct = Math.max(-2, Math.min(2, Math.round((bass - low) / 12)));
    return out;
  });
}

/**
 * The negative-harmony fill on Negative's axis (and voicing): the chords from `at` on, mirrored
 * with the whole progression as their context (Local key looks at where each chord resolves,
 * round the loop to the first chord), rests left as they are.
 */
function negativeSlice(slots, at, tonic, opts) {
  const part = negativeProgression(slots, tonic, opts).slice(at);
  if (part.every((c) => !c || c.type === 'rest')) return null;
  return part.map((c) => (c && c.type !== 'rest' ? c : { root: 0, type: 'rest' }));
}

/** The negative-harmony fill: the chords it replaces, mirrored. */
export function negativeFill(replaced, tonic) {
  if (replaced.every((c) => !c || c.type === 'rest')) return null;
  return replaced.map((c) => (c && c.type !== 'rest' ? negativeChord(c, tonic) : { root: 0, type: 'rest' }));
}

// ---- A Tonnetz path chosen step by step: how far each chord moves from the one before.

export const TONNETZ_STEPS = {
  close: 'Close: 1 move (shares 2 notes)',
  P: 'P: parallel (C ↔ Cm)',
  L: 'L: leading-tone (C ↔ Em)',
  R: 'R: relative (C ↔ Am)',
  near: 'Near: 2 moves (shares 1 note)',
  jump: 'Jump: 3 moves, across a hexagon',
  far: 'Far: 4–5 moves, the other side',
  back: 'Back: to where the last jump left from',
  home: 'Home: the first chord',
  same: 'Same chord again',
};
/** Short names for the steps (on the menus). */
export const TONNETZ_STEP_SHORT = { close: 'Close', P: 'P', L: 'L', R: 'R', near: 'Near', jump: 'Jump', far: 'Far', back: 'Back', home: 'Home', same: 'Same' };

/** How many moves every triad is from `t` (a map of key → moves), searching the P/L/R grid. */
export function tonnetzDistances(t) {
  const dist = new Map([[key(t), { t, d: 0 }]]);
  const queue = [t];
  while (queue.length) {
    const here = queue.shift();
    const d = dist.get(key(here)).d;
    for (const f of Object.values(PLR)) {
      const n = f(here);
      if (!dist.has(key(n))) { dist.set(key(n), { t: n, d: d + 1 }); queue.push(n); }
    }
  }
  return dist;
}
/** The number of P/L/R moves between two triads (0–5). */
export const tonnetzDistance = (a, b) => tonnetzDistances(a).get(key(b)).d;

/**
 * A progression from `start` ({root, minor}) taking `steps` (one per chord after the first,
 * from TONNETZ_STEPS): Close / Near / Jump / Far pick, at random, a chord that many moves away
 * (preferring one not just played); P, L and R make that move; Back returns to where the last
 * Jump (or Far or Near) left from; Home to the first chord. Returns [{root, type}] (triads, or
 * maj7 / min7 with `sevenths`), and the moves each step took.
 */
export function tonnetzSteps({ start = { root: 0, minor: false }, steps = [], sevenths = false, colour = sevenths ? 'sevenths' : 'triads', bright = false, rng = Math.random } = {}) {
  // Bright: major only (a minor start: its relative major). L and R go on to the major chord
  // that shares their root (C → E, C → A); P, Close and Near are a 2-move major step; Jump and
  // Far the 4-move majors, across the grid.
  if (bright) start = brightStart(start);
  const path = [start];
  const anchors = []; // where each jump left from, for Back
  const pickAt = (from, ds) => {
    const cands = [...tonnetzDistances(from).values()].filter((x) => ds.includes(x.d) && !(bright && x.t.minor)).map((x) => x.t);
    const recent = new Set(path.slice(-3).map(key));
    const fresh = cands.filter((t) => !recent.has(key(t)));
    const pool = fresh.length ? fresh : cands;
    return pool[Math.floor(rng() * pool.length)];
  };
  for (const step of steps) {
    const from = path[path.length - 1];
    let next;
    if (bright && (step === 'L' || step === 'R')) next = PLR.P(PLR[step](from));
    else if (bright && (step === 'P' || step === 'close')) next = pickAt(from, [2]);
    else if (PLR[step]) next = PLR[step](from);
    else if (step === 'same') next = from;
    else if (step === 'home') next = start;
    else if (step === 'back') next = anchors.pop() || path[path.length - 2] || start;
    else {
      const ds = (bright ? { near: [2], jump: [4], far: [4] } : { close: [1], near: [2], jump: [3], far: [4, 5] })[step] || [bright ? 2 : 1];
      if (step !== 'close') anchors.push(from);
      next = pickAt(from, ds);
    }
    path.push(next);
  }
  return {
    chords: path.map((t) => ({ root: t.root, type: colourType(t.minor, colour, rng) })),
    moves: path.slice(1).map((t, i) => tonnetzDistance(path[i], t)),
  };
}

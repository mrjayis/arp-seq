// Auto parts: sections B, C and D composed from section A, so a loop becomes a song. Each part has
// a job (as Arr's song form plays them): B moves away and thins out (a Breakdown, then a Build), C is
// the lift (a chorus), D the bridge, furthest from home and half-time, turning back into A.
// They stay one piece because everything comes from A: its key, its kinds of chord and how
// often they change, its arp steps, chord rhythm, beat, bass line and sounds, each varied for
// the part. Pure (unit-tested): `rng` is the only source of chance.

import { CHORDS, DIM_TYPES, MAX_PROGRESSION, MAX_OCTAVES, MODES, PPQN, RATES, autoKey, slotNotes, voiceDistance } from './core.js?v=544';
import { triadOf, flavour, PLR, turnaroundFill } from './fill.js?v=544';
import { DRUM_STEPS, addFill } from './percussion.js?v=544';
import { drumLayer } from './arranger.js?v=544';
import { chop, isFilled } from './breaks.js?v=544';

export const PARTS = ['B', 'C', 'D'];
const pc = (n) => ((n % 12) + 12) % 12;
const pick = (rng, list) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
const weighted = (rng, entries) => {
  let x = rng() * entries.reduce((s, [, w]) => s + w, 0);
  for (const [v, w] of entries) if ((x -= w) <= 0) return v;
  return entries[entries.length - 1][0];
};
const pairs = (o) => Object.entries(o).map(([k, w]) => [Number(k), w]);

// ---- The chords. Degrees are semitones above the tonic; where each likes to go, with weights.
const MOVES = {
  major: {
    0: { 5: 3, 7: 2, 9: 3, 2: 2, 4: 1 }, 2: { 7: 4, 5: 1, 4: 1 }, 4: { 9: 3, 5: 3 }, 5: { 7: 3, 0: 3, 2: 1, 9: 1 },
    7: { 9: 2, 0: 4, 5: 1 }, 9: { 5: 3, 2: 2, 7: 2, 4: 1 }, 8: { 10: 3, 5: 1, 7: 2 }, 10: { 5: 2, 0: 2, 7: 1 },
  },
  minor: {
    0: { 8: 3, 10: 2, 5: 2, 3: 2, 7: 1 }, 3: { 8: 2, 10: 3, 5: 2 }, 5: { 7: 2, 10: 2, 0: 2, 8: 1 }, 7: { 0: 3, 8: 2, 5: 1 },
    8: { 10: 4, 3: 2, 5: 2, 7: 1 }, 10: { 0: 3, 3: 2, 8: 2 }, 1: { 0: 2, 7: 2, 10: 1 }, 2: { 7: 4 },
  },
};
/** Where each part starts, and what it may end on. */
const ROLES = {
  major: {
    A: { start: { 0: 5, 9: 1 }, end: { 7: 3, 5: 2, 2: 1 } },
    B: { start: { 9: 3, 5: 3, 2: 2, 4: 1 }, end: { 7: 4, 5: 1 } }, // away from home, leaning into C
    C: { start: { 0: 3, 5: 3, 9: 1 }, end: { 7: 2, 5: 2, 0: 1 } },
    D: { start: { 4: 2, 8: 2, 2: 2, 9: 1, 10: 1 }, end: { 7: 1 } }, // furthest out, then the way back
  },
  minor: {
    A: { start: { 0: 5 }, end: { 10: 3, 7: 2, 5: 1 } },
    B: { start: { 5: 3, 8: 3, 3: 2 }, end: { 7: 3, 10: 3 } },
    C: { start: { 0: 2, 8: 3, 3: 3 }, end: { 10: 3, 7: 1, 0: 1 } },
    D: { start: { 1: 1, 5: 2, 3: 2, 8: 2 }, end: { 7: 1 } },
  },
};
/** The chord on each degree, plainer to richer: [triad, 7th, 9th]. */
const TYPES = {
  major: {
    0: ['maj', 'maj7', 'maj9'], 2: ['min', 'min7', 'min9'], 4: ['min', 'min7', 'min7'], 5: ['maj', 'maj7', 'maj9'],
    7: ['maj', 'dom7', 'dom9'], 9: ['min', 'min7', 'min9'], 8: ['maj', 'maj7', 'maj9'], 10: ['maj', 'dom7', 'dom9'],
  },
  minor: {
    0: ['min', 'min7', 'min9'], 1: ['maj', 'maj7', 'maj7'], 2: ['dim', 'hdim7', 'hdim7'], 3: ['maj', 'maj7', 'maj9'], 5: ['min', 'min7', 'min9'],
    7: ['min', 'min7', 'min7'], 8: ['maj', 'maj7', 'maj9'], 10: ['maj', 'dom7', 'dom9'],
  },
};
/** Degrees written with a flat (♭VI, ♭VII…). */
const FLAT = { major: [8, 10], minor: [1] };
const SCALE = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };
const isPower = (t) => t === 'pow5';
const sounds = (s) => s && s.type !== 'rest' && CHORDS[s.type];

/** How rich a progression's chords are: 0 triads, 1 sevenths, 2 ninths and beyond, or 'power'. */
export function richness(slots) {
  const own = slots.filter(sounds);
  if (own.length && own.filter((s) => isPower(s.type)).length * 2 >= own.length) return 'power';
  const n = own.map((s) => CHORDS[s.type].intervals.length).sort((a, b) => a - b)[own.length >> 1] || 3;
  return n >= 5 ? 2 : n === 4 ? 1 : 0;
}

/** The stretch of a progression a part is measured by: its chords up to eight, in whole bars (and one long chord as two, so there's somewhere to go). */
function measure(slots) {
  let best = 0;
  let beats = 0;
  for (let i = 0; i < Math.min(8, slots.length); i++) {
    beats += slots[i].beats;
    if (beats % 4 === 0) best = i + 1;
  }
  let out = (best ? slots.slice(0, best) : Array.from({ length: 4 }, (_, i) => ({ ...slots[i % slots.length], beats: 4 }))).map((s) => ({ ...s }));
  if (out.length === 1 && out[0].beats >= 2) out = [0, 1].map(() => ({ ...out[0], beats: out[0].beats / 2 }));
  return out;
}

/** Each chord in the inversion and octave nearest the one before (`from`'s first), near A's register. */
function voiced(chords, from) {
  const mean = (n) => n.reduce((a, b) => a + b, 0) / n.length;
  const home = mean(slotNotes(from, 3));
  let prev = slotNotes(from, 3);
  return chords.map((c) => {
    if (!sounds(c)) return c;
    let best = null;
    const invs = isPower(c.type) || CHORDS[c.type].fixed ? [0] : [0, 1, 2];
    for (const inv of invs) {
      for (const oct of [-1, 0, 1]) {
        const slot = { ...c, inv, oct };
        const notes = slotNotes(slot, 3);
        if (!notes.length) continue;
        const cost = voiceDistance(prev, notes) + Math.abs(mean(notes) - home) * 0.8 + inv * 0.1;
        if (!best || cost < best.cost) best = { cost, slot, notes };
      }
    }
    if (!best) return c;
    prev = best.notes;
    return best.slot;
  });
}

/**
 * The chords for `role` ('B', 'C', 'D', or 'A': another opening) from A's (`slots`, only those
 * in the loop): in its key, with its kinds of chord and its rhythm of changes. `avoid`: other
 * parts' chords it shouldn't repeat. `to`: the chord that follows the part.
 */
export function composeChords(slots, role, { rng = Math.random, avoid = [], to = null } = {}) {
  const own = slots.filter(sounds);
  if (!own.length) return slots.map((s) => ({ ...s }));
  const base = measure(slots);
  const first = own[0];
  const key = autoKey(own);
  const mode = key.minor ? 'minor' : 'major';
  const deg = (s) => pc(s.root - key.tonic);
  const tones = own.flatMap((s) => CHORDS[s.type].intervals.slice(0, 4).map((i) => pc(s.root + i - key.tonic)));
  const inKey = tones.filter((t) => SCALE[mode].includes(t)).length / tones.length;
  const same = (a, b) => a.length === b.length && a.every((c, i) => c.root === b[i].root && c.type === b[i].type);
  let chords;
  if (inKey < 0.78) {
    // A leaves any one key (a Tonnetz walk, Giant Steps…): each part is A's own chords moved, not a key's.
    const move = (s, f) => { const t = triadOf(s); const n = f(t); return { root: n.root, type: isPower(s.type) ? 'pow5' : flavour(s.type, n.minor) }; };
    const relative = pick(rng, [PLR.R, PLR.L]);
    if (role === 'B') chords = base.map((s) => (sounds(s) ? move(s, relative) : s));
    else if (role === 'D') chords = base.map((s) => (sounds(s) ? { root: pc(s.root + 3), type: s.type } : s));
    else { const k = Math.max(1, base.length >> 1); chords = base.map((_, i) => base[(i + k) % base.length]); }
    if (role === 'B' || role === 'D') {
      const back = turnaroundFill(to || first, 1, rng);
      if (back && base.length > 1 && sounds(base[base.length - 1])) chords[base.length - 1] = back[0];
    }
  } else {
    const rich = richness(own);
    const type = (d, last) => {
      if (rich === 'power') return 'pow5';
      // The dominant that turns back home (a minor key's too) pulls harder.
      if (last && d === 7 && role !== 'C') return rich ? (key.minor ? 'dom7b9' : 'dom7') : 'maj';
      const mine = own.find((s) => deg(s) === d && !DIM_TYPES.includes(s.type)); // A's own chord there
      return mine ? mine.type : TYPES[mode][d]?.[rich] ?? 'maj';
    };
    const { start, end } = ROLES[mode][role];
    const moves = MOVES[mode];
    const homeDegs = new Set(own.map(deg));
    const toDeg = to ? pc(to.root - key.tonic) : null;
    const n = base.length;
    let best = null;
    for (let tries = 0; tries < 80; tries++) {
      const line = [weighted(rng, pairs(start))];
      while (line.length < n) line.push(weighted(rng, pairs(moves[line[line.length - 1]] || start)));
      if (n > 1) line[n - 1] = weighted(rng, pairs(end));
      const made = line.map((d, i) => ({ root: pc(key.tonic + d), type: type(d, i === n - 1 && n > 1), ...(FLAT[mode].includes(d) ? { flat: true } : {}) }));
      let score = rng() * 2;
      if (n > 1 && moves[line[n - 2]]?.[line[n - 1]]) score += 3; // the ending follows
      if (toDeg !== null && moves[line[n - 1]]?.[toDeg]) score += 2; // …and leads on
      for (let i = 1; i < n; i++) if (line[i] === line[i - 1]) score -= 3;
      if (n >= 4) score += Math.min(4, new Set(line).size) * 1.2;
      // Some of A's chords and some new ones: related, not the same.
      score -= Math.abs(line.filter((d) => homeDegs.has(d)).length / n - (role === 'D' ? 0.4 : 0.65)) * 4;
      score -= made.filter((c, i) => sounds(base[i]) && c.root === base[i].root).length * 1.5;
      for (const other of [base, ...avoid]) if (same(made, other)) score -= 20;
      if (role === 'B' && deg(first) === line[0]) score -= 3;
      if (!best || score > best.score) best = { score, made };
    }
    chords = best.made;
  }
  const out = chords.map((c, i) => (sounds(base[i]) ? { root: c.root, type: c.type, beats: base[i].beats, ...(c.flat ? { flat: true } : {}) } : { ...base[i] }));
  return voiced(out, own[0]);
}

/** A progression's settings with these chords (every slot filled, as the app keeps them). */
export const progOf = (a, chords, name) => ({
  ...a, progression: Array.from({ length: MAX_PROGRESSION }, (_, i) => ({ inv: 0, oct: 0, ...chords[i % chords.length] })), progLength: chords.length,
  progNegative: false, progNegativeFrom: null, progNegativeTonic: null, ...(name ? { progSong: name } : {}),
});

// ---- The rest of the band.
/** The sequencer's steps for a part: A's offsets in another order (so never a new clash), the accents moved. */
function partSteps(steps, length, role) {
  const own = steps.slice(0, length);
  const rest = steps.slice(length);
  let out;
  if (role === 'B') out = [own[0], ...own.slice(1).reverse()]; // from the same note, backwards
  else if (role === 'C') {
    // The top of the figure once more an octave up, everything a little stronger.
    let top = -1;
    own.forEach((s, i) => { if (i && s.on && s.offset <= 12 && (top < 0 || s.offset >= own[top].offset)) top = i; });
    out = own.map((s, i) => ({ ...s, offset: i === top ? s.offset + 12 : s.offset, volume: Math.min(100, s.volume + 8) }));
  } else out = own.map((s, i) => { const from = own[(i + (length >> 1)) % length]; return { ...from, on: from.on && !(length > 3 && i % 2 === 1 && from.volume < 80) }; });
  if (!out.some((s) => s.on)) out[0] = { ...out[0], on: true };
  return [...out, ...rest].map((s) => ({ ...s }));
}

const SLOWER = { '1/32': '1/16', '1/16': '1/8', '1/16T': '1/8T', '1/16D': '1/8D', '1/8': '1/4', '1/8D': '1/4D' };
const TURN = { up: 'down', down: 'up', updown: 'downup', downup: 'updown', random: 'updown', order: 'up' };
function partArp(a, role, slow) {
  if (!MODES.includes(a.mode)) return { ...a, soloSpace: Math.max(0, Math.min(80, (a.soloSpace ?? 20) + { B: 20, C: -10, D: 10 }[role])) };
  if (role === 'B') return { ...a, mode: TURN[a.mode], gate: Math.min(95, a.gate + 20), rate: slow ? SLOWER[a.rate] || a.rate : a.rate };
  if (role === 'C') return { ...a, octaves: Math.min(MAX_OCTAVES, Number(a.octaves) + 1) };
  return { ...a, mode: a.mode === 'updown' ? 'downup' : 'updown', rate: slow ? a.rate : SLOWER[a.rate] || a.rate, gate: Math.min(95, a.gate + 10) };
}
function partChords(a, role) {
  const steps = Number(a.chordSteps) || 8;
  const hits = Number(a.chordHits) || 1;
  if (a.chordMode === 'pad') return { ...a }; // held: the new chords are the change
  if (role === 'B') return { ...a, chordHits: Math.max(1, Math.ceil(hits / 2)) };
  if (role === 'C') return { ...a, chordHits: Math.min(steps, hits + Math.max(1, Math.round(steps / 8))) };
  return { ...a, chordMode: 'pad' };
}
function partLine2(a, role) {
  if (a.osc2Mode === 'line') return { ...a, osc2BassStyle: { B: 'two', C: a.osc2BassStyle, D: 'roots' }[role], osc2BassRate: role === 'C' ? a.osc2BassRate : 'auto' };
  return role === 'D' ? { ...a, osc2Mode: a.osc2Mode === 'invert' ? 'same' : 'invert' } : { ...a };
}

/** The chord sounding `beat` beats into a loop of slots. */
function chordAt(slots, beat) {
  const all = slots.reduce((s, c) => s + c.beats, 0);
  let b = beat % all;
  for (const s of slots) { if (b < s.beats) return s; b -= s.beats; }
  return slots[0];
}
/**
 * The bass sequence for a part. A line that follows A's changes (as long as a chord or more) is
 * moved onto the part's: each note to the same place in the new chord (root to root, 5th to
 * 5th…), the nearest way. A shorter riff stays in the key as it is. Then thinned, lifted or halved.
 */
export function partMono(seq, role, { from = null, to = null, stepBeats = 0.25 } = {}) {
  let out = seq.map((s) => ({ ...s }));
  if (from && to && seq.length * stepBeats > from[0].beats) {
    out = out.map((s, i) => {
      const a = chordAt(from, i * stepBeats);
      const b = chordAt(to, i * stepBeats);
      if (s.n === null || !sounds(a) || !sounds(b)) return s;
      const over = pc(s.n - a.root);
      const ivs = (c) => CHORDS[c.type].intervals.map(pc);
      const k = ivs(a).indexOf(over);
      let target; // its pitch class now
      if (k >= 0) target = pc(b.root + ivs(b)[Math.min(k, ivs(b).length - 1)]);
      else { // a passing note: the new chord's nearest
        const near = ivs(b).map((x) => pc(b.root + x)).sort((x, y) => Math.min(pc(x - s.n), pc(s.n - x)) - Math.min(pc(y - s.n), pc(s.n - y)));
        target = near[0];
      }
      let d = pc(target - s.n);
      if (d > 6) d -= 12;
      return { ...s, n: Math.max(0, Math.min(127, s.n + d)) };
    });
  }
  const note = (s) => s.n !== null;
  if (role === 'B') out = out.map((s, i) => (note(s) && i % 4 !== 0 && i % 4 !== 2 ? { n: null, t: true } : s)); // longer notes
  else if (role === 'C') out = out.map((s, i) => (note(s) && i % 8 === 6 && s.n <= 60 ? { ...s, n: s.n + 12 } : s)); // octave kicks
  else out = out.map((s, i) => (note(s) && i % 8 !== 0 && i % 8 !== 6 ? { n: null, t: true } : s)); // half-time
  return out;
}

/** The beat for a part, from A's. `playable(id)`: does that voice make a sound (your samples may leave some out)? */
export function partDrums(a, role, voices, { rng = Math.random, playable = () => true } = {}) {
  const rows = {};
  const conds = {};
  const lens = {};
  for (const { id } of voices) {
    rows[id] = [...(a.rows?.[id] || new Array(DRUM_STEPS).fill(0))];
    conds[id] = Array.from({ length: DRUM_STEPS }, (_, i) => a.conds?.[id]?.[i] || '');
    lens[id] = a.lens?.[id] || DRUM_STEPS;
  }
  const out = { ...a, preset: 'custom', rows, conds, lens, fill: a.fill || 4, evolve: a.evolve || 0 };
  const has = (id) => rows[id].some((v) => v > 0);
  if (!voices.some(({ id }) => has(id))) return { ...out, preset: a.preset, fill: a.fill || 0 };
  const by = (layer) => voices.filter((v) => drumLayer(v.gm) === layer).map((v) => v.id);
  const full = voices.every(({ id }) => lens[id] === DRUM_STEPS); // 4/4 throughout
  const keep = (id, test) => { rows[id] = rows[id].map((v, i) => (v > 0 && test(i, v) ? v : 0)); };
  const free = (gms) => voices.find((v) => gms.includes(v.gm) && playable(v.id) && !has(v.id))?.id;
  const kicks = by('kick').filter(has);
  const backs = by('backbeat').filter(has);
  if (role === 'B') {
    // Lighter: the kick's main hits, the snare on the rim (if there's one), the hats in 8ths.
    for (const id of kicks) keep(id, (i, v) => i % 8 === 0 || v >= 1 || rng() < 0.3);
    const rim = free([37]);
    if (rim && backs.length === 1) {
      rows[rim] = rows[backs[0]].map((v) => (v > 0 ? 0.65 : 0));
      conds[rim] = conds[backs[0]];
      rows[backs[0]] = new Array(DRUM_STEPS).fill(0);
      conds[backs[0]] = new Array(DRUM_STEPS).fill('');
    } else for (const id of backs) rows[id] = rows[id].map((v) => Math.min(v, 0.65));
    for (const id of by('hats')) if (rows[id].filter((v) => v > 0).length > 4) keep(id, (i) => i % 2 === 0);
    for (const id of [...by('cymbals'), ...by('toms')]) if (kicks.length && by('hats').some(has)) keep(id, () => false);
    if (!kicks.length) for (const id of by('perc')) keep(id, (i, v) => i % 4 === 0 || v >= 1 || rng() < 0.6);
  } else if (role === 'C') {
    // Bigger: the backbeat accented, an open hat lifting the offbeats, a crash every 4 bars, one more kick.
    for (const id of backs) rows[id] = rows[id].map((v, i) => (v > 0 && i % 4 === 0 ? 1 : v));
    if (full) {
      const open = free([46]) || free([54]) || free([69, 70]);
      if (open) for (const i of [2, 6, 10, 14]) rows[open][i] = i === 14 ? 1 : 0.65;
      const crash = free([49, 57]);
      if (crash) { rows[crash][0] = 1; conds[crash][0] = '1:4'; }
      const push = [10, 7, 14].find((i) => kicks.length && !rows[kicks[0]][i] && !backs.some((id) => rows[id][i]));
      if (push !== undefined) { rows[kicks[0]][push] = 0.65; conds[kicks[0]][push] = '2:2'; }
    }
  } else if (full && kicks.length && backs.length) {
    // Half-time: one big backbeat on beat 3, the kick on 1 and one of its later hits.
    const main = [...backs].sort((x, y) => rows[y].filter((v) => v > 0).length - rows[x].filter((v) => v > 0).length)[0];
    for (const id of backs) { rows[id] = new Array(DRUM_STEPS).fill(0); conds[id] = new Array(DRUM_STEPS).fill(''); }
    rows[main][8] = 1;
    const kick = kicks[0];
    const later = rows[kick].findIndex((v, i) => i > 8 && v > 0);
    for (const id of kicks) { rows[id] = new Array(DRUM_STEPS).fill(0); conds[id] = new Array(DRUM_STEPS).fill(''); }
    rows[kick][0] = 1;
    rows[kick][later > 0 ? later : 10] = 0.65;
    for (const id of by('hats')) if (rows[id].filter((v) => v > 0).length > 4) keep(id, (i) => i % 2 === 0);
  } else for (const { id } of voices) keep(id, (i, v) => i % 4 === 0 || v >= 1 || rng() < 0.4);
  if (full && !backs.every((id) => !has(id)) || (full && by('perc').some(has))) addFill(rows, conds, voices.filter((v) => playable(v.id)));
  return out;
}

/** The break's pattern for a part: B its first half over again and thinner, C chopped up, D its second half first. */
export function partBreak(rows, role, rng = Math.random) {
  const half = rows.length >> 1;
  const copy = (r) => structuredClone(r);
  if (role === 'C') return rows.some(isFilled) ? chop(rows).map(copy) : rows.map(copy);
  if (role === 'D') return rows.map((_, i) => copy(rows[(i + half) % rows.length]));
  return rows.map((_, i) => {
    const r = copy(rows[i % half]);
    return i % 4 !== 0 && isFilled(r) && rng() < 0.2 ? { ...r, slice: null, roll: 0, fx: '' } : r; // (whatever was playing rings on)
  });
}

/** The sends for a part: more room in B and D, closer in C (nothing dry is made wet, the drums and bass as they are). */
function partEffects(a, role) {
  const out = { ...a };
  const by = { B: [1.1, 1.35], C: [1, 0.85], D: [1.3, 1.25] }[role];
  for (const [k, v] of Object.entries(a)) {
    const m = /^(delay|reverb)Send(?!Drums|Break|Bass)/.exec(k);
    if (m && typeof v === 'number' && v < 80) out[k] = Math.min(80, Math.round(v * by[m[1] === 'delay' ? 0 : 1]));
  }
  return out;
}

/**
 * Sections B, C and D for every module from A's: `a` = {prog, seq, arp, osc2, chords, mono, …
 * (each module's settings in section A), drum: {preset, rows, conds, lens, evolve, fill}, brk: rows}.
 * Returns {[module]: {B, C, D}}, every module there (those with nothing to vary, copied).
 * `last`: the parts' chords before ({B: [slots], …}), so new ones are new. With no
 * progression playing (`progOn` false), the chords you hold carry through and the playing varies.
 */
export function autoParts(a, { rng = Math.random, voices = [], playable, monoRate = '1/16', progOn = true, last = {} } = {}) {
  const out = {};
  for (const [m, v] of Object.entries(a)) out[m] = Object.fromEntries(PARTS.map((p) => [p, structuredClone(v)]));
  const slots = a.prog.progression.slice(0, a.prog.progLength);
  const first = slots.find(sounds) || null;
  const chords = { A: slots };
  if (progOn && first) {
    chords.C = composeChords(slots, 'C', { rng, to: first, avoid: [last.C || []] });
    chords.B = composeChords(slots, 'B', { rng, to: chords.C.find(sounds), avoid: [chords.C, last.B || []] });
    chords.D = composeChords(slots, 'D', { rng, to: first, avoid: [chords.B, chords.C, last.D || []] });
    for (const p of PARTS) out.prog[p] = progOf(a.prog, chords[p], `Part ${p}`);
  }
  const slowB = rng() < 0.5; // one of B and D takes the arp at half speed
  const at = { from: chords.A, stepBeats: (RATES[monoRate] || 6) / PPQN };
  for (const p of PARTS) {
    const length = Number(a.seq.length) || 4;
    out.seq[p] = { ...out.seq[p], steps: partSteps(a.seq.steps, length, p), ploHand: null };
    out.arp[p] = partArp(out.arp[p], p, slowB);
    out.chords[p] = partChords(out.chords[p], p);
    out.osc2[p] = partLine2(out.osc2[p], p);
    out.mono[p] = { ...out.mono[p], monoSeq: partMono(a.mono.monoSeq || [], p, { ...at, to: chords[p] || null }) };
    out.effects[p] = partEffects(out.effects[p], p);
    out.drum[p] = partDrums(a.drum, p, voices, { rng, playable });
    if (a.brk) out.brk[p] = partBreak(a.brk, p, rng);
  }
  return out;
}

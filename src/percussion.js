// Vintage preset-box style Latin percussion: analog-modelled voices and one-bar
// 16th-note patterns. 'X' = accented hit, 'x' = normal hit, '.' = rest.

export const DRUM_STEPS = 16;

export const VOICES = [
  { id: 'kick', label: 'Bass', gm: 36 },
  { id: 'congaLo', label: 'Conga L', gm: 64 },
  { id: 'congaHi', label: 'Conga H', gm: 63 },
  { id: 'bongoLo', label: 'Bongo L', gm: 61 },
  { id: 'bongoHi', label: 'Bongo H', gm: 60 },
  { id: 'claves', label: 'Claves', gm: 75 },
  { id: 'cowbell', label: 'Cowbell', gm: 56 },
  { id: 'maracas', label: 'Maracas', gm: 70 },
  { id: 'guiro', label: 'Guiro', gm: 73 },
];

// Patterns written from the standard grooves of each style (son/rumba clave,
// tumbao, bossa bass, etc.). Missing voices are silent.
export const DRUM_PRESETS = {
  'Bossa Nova': {
    groove: 'bossa',
    kick: 'X..xX..xX..xX..x',
    claves: 'x..x..x...x..x..',
    maracas: 'XxxxXxxxXxxxXxxx',
    congaLo: '......x.......x.',
  },
  Samba: {
    groove: 'samba',
    kick: 'x..Xx..Xx..Xx..X',
    congaLo: '....X.......X...',
    bongoHi: 'x.xx.x.xx.xx.x.x',
    cowbell: 'X.x..x.x..X.x.x.',
    maracas: 'XxxxXxxxXxxxXxxx',
  },
  'Cha-Cha': {
    kick: 'X.......X.....x.',
    cowbell: 'X...x...X...x...',
    guiro: 'X...x.x.X...x.x.',
    congaHi: '....X.......X...',
    congaLo: '..............XX',
    claves: 'x..x..x...x.x...',
  },
  Mambo: {
    kick: 'X.....x.X.....x.',
    cowbell: 'X.x.X.x.X.x.X.x.',
    congaHi: '....X.......X...',
    congaLo: '......XX......XX',
    claves: '..x.x...x..x..x.',
    bongoHi: 'x.xxx.xxx.xxx.xx',
  },
  Rhumba: {
    kick: 'X.......X.......',
    claves: 'x..x...x..x.x...',
    congaHi: '...x..X....x..X.',
    congaLo: 'X.......X.....x.',
    maracas: 'X.x.X.x.X.x.X.x.',
  },
  Beguine: {
    kick: 'X.....x.X.......',
    bongoLo: '....x.......x...',
    bongoHi: '..x.X.x...x.X.x.',
    claves: 'x.....x...x.....',
    maracas: 'X.x.X.x.X.x.X.x.',
  },
  Tango: {
    kick: 'X..x..x.X.......',
    claves: 'X..x..x.X.......',
    guiro: '........X...X...',
    cowbell: '............x...',
  },
};

// ---- more kits. Ids are unique across kits (each maps to a DrumSynth method).

const VOICES_808 = [
  { id: 'bd808', label: 'Kick', gm: 36 },
  { id: 'sd808', label: 'Snare', gm: 38 },
  { id: 'cp808', label: 'Clap', gm: 39 },
  { id: 'rs808', label: 'Rim', gm: 37 },
  { id: 'cl808', label: 'Claves', gm: 75 },
  { id: 'ma808', label: 'Maracas', gm: 70 },
  { id: 'lt808', label: 'Low Tom', gm: 45 },
  { id: 'ht808', label: 'Hi Tom', gm: 50 },
  { id: 'lc808', label: 'Low Conga', gm: 64 },
  { id: 'mc808', label: 'Mid Conga', gm: 63 },
  { id: 'hc808', label: 'Hi Conga', gm: 62 },
  { id: 'cb808', label: 'Cowbell', gm: 56 },
  { id: 'ch808', label: 'Closed HH', gm: 42 },
  { id: 'oh808', label: 'Open HH', gm: 46 },
  { id: 'cy808', label: 'Cymbal', gm: 49 },
];

const PRESETS_808 = {
  // The feels (each sets its Groove when chosen).
  'One Drop': {
    groove: 'onedrop',
    bd808: '........X.......',
    rs808: '........X.......',
    ch808: 'x.x.x.x.x.x.x.x.',
    oh808: '..............x.',
  },
  Steppers: {
    groove: 'steppers',
    bd808: 'X...X...X...X...',
    rs808: '........X.......',
    ch808: 'x.xxx.xxx.xxx.xx',
  },
  Rockers: {
    groove: 'steppers',
    bd808: 'X.......X.....x.',
    rs808: '....X.......X...',
    ch808: 'x.x.x.x.x.x.x.x.',
    oh808: '......x.......x.',
  },
  'Loose Hip Hop': {
    groove: 'hiphop',
    bd808: 'X......X.xX.....',
    sd808: '....X.......X...',
    ch808: 'x.x.x.x.x.x.x.xx',
    oh808: '..........x.....',
  },
  'Drunk (Dilla-style)': {
    groove: 'dilla',
    bd808: 'X.....x..X.x....',
    cp808: '....X.......X...',
    ch808: 'xxxxxxxxxxxxxxxx',
  },
  'Samba (kit)': {
    groove: 'samba',
    bd808: 'X..xX..xX..xX..x',
    rs808: '..x..x.x..x..x.x',
    ch808: 'xxxxxxxxxxxxxxxx',
    cb808: 'X.x..x.x..X.x.x.',
  },
  Afrobeat: {
    groove: 'afrobeat',
    bd808: 'X.....x...X..x..',
    sd808: '....X..x..x.X...',
    ch808: 'x.xxx.xxx.xxx.xx',
    oh808: '..x.......x.....',
    cb808: 'X..X..X...X.X...',
  },
  'Second Line': {
    groove: 'secondline',
    bd808: 'X..x..x.X..x..x.',
    sd808: '..xX.x.x..xX.xxx',
    cy808: 'X...............',
  },
  'Funk Pocket': {
    groove: 'funk',
    bd808: 'X..x..X...X..x..',
    sd808: '....X..x.x..X..x',
    ch808: 'xxxxxxxxxxxxxxxx',
    oh808: '.......x........',
  },
  Electro: {
    bd808: 'X.....X...X.....',
    cp808: '....X.......X...',
    ch808: 'x.x.x.x.x.x.x.x.',
    cb808: '......x.......x.',
    ht808: '.............x..',
  },
  'Boom Bap': {
    bd808: 'X......X..X.....',
    sd808: '....X.......X...',
    ch808: 'x.x.x.x.x.x.x.xx',
    oh808: '..............x.',
    rs808: '..x.......x.....',
  },
  House: {
    bd808: 'X...X...X...X...',
    cp808: '....X.......X...',
    oh808: '..X...X...X...X.',
    ch808: 'x...x...x...x...',
  },
  'Half-time': {
    bd808: 'X......X..X..x..',
    sd808: '........X.......',
    ch808: 'xxxxxxxxxXxXxxxx',
    oh808: '...........x....',
    lt808: '..............X.',
  },
};

const VOICES_LINN = [
  { id: 'bdLinn', label: 'Kick', gm: 36 },
  { id: 'sdLinn', label: 'Snare', gm: 38 },
  { id: 'cpLinn', label: 'Clap', gm: 39 },
  { id: 'chLinn', label: 'Hi-hat', gm: 42 },
  { id: 'ohLinn', label: 'Open HH', gm: 46 },
  { id: 'tamb', label: 'Tamb', gm: 54 },
  { id: 'cabasa', label: 'Cabasa', gm: 69 },
  { id: 'tomLinn', label: 'Tom', gm: 47 },
  { id: 'cbLinn', label: 'Cowbell', gm: 56 },
];

const PRESETS_LINN = {
  // The feels (each sets its Groove when chosen).
  'One Drop': {
    groove: 'onedrop',
    bdLinn: '........X.......',
    sdLinn: '........X.......',
    chLinn: 'x.x.x.x.x.x.x.x.',
    ohLinn: '..............x.',
  },
  Steppers: {
    groove: 'steppers',
    bdLinn: 'X...X...X...X...',
    sdLinn: '........X.......',
    chLinn: 'x.xxx.xxx.xxx.xx',
  },
  Rockers: {
    groove: 'steppers',
    bdLinn: 'X.......X.....x.',
    sdLinn: '....X.......X...',
    chLinn: 'x.x.x.x.x.x.x.x.',
    ohLinn: '......x.......x.',
  },
  'Loose Hip Hop': {
    groove: 'hiphop',
    bdLinn: 'X......X.xX.....',
    sdLinn: '....X.......X...',
    chLinn: 'x.x.x.x.x.x.x.xx',
    ohLinn: '..........x.....',
  },
  'Drunk (Dilla-style)': {
    groove: 'dilla',
    bdLinn: 'X.....x..X.x....',
    cpLinn: '....X.......X...',
    chLinn: 'xxxxxxxxxxxxxxxx',
  },
  'Samba (kit)': {
    groove: 'samba',
    bdLinn: 'X..xX..xX..xX..x',
    sdLinn: '..x..x.x..x..x.x',
    chLinn: 'xxxxxxxxxxxxxxxx',
    cbLinn: 'X.x..x.x..X.x.x.',
  },
  Afrobeat: {
    groove: 'afrobeat',
    bdLinn: 'X.....x...X..x..',
    sdLinn: '....X..x..x.X...',
    chLinn: 'x.xxx.xxx.xxx.xx',
    ohLinn: '..x.......x.....',
    cbLinn: 'X..X..X...X.X...',
  },
  'Second Line': {
    groove: 'secondline',
    bdLinn: 'X..x..x.X..x..x.',
    sdLinn: '..xX.x.x..xX.xxx',
    tamb: 'x.x.x.x.x.x.x.x.',
  },
  'Funk Pocket': {
    groove: 'funk',
    bdLinn: 'X..x..X...X..x..',
    sdLinn: '....X..x.x..X..x',
    chLinn: 'xxxxxxxxxxxxxxxx',
    ohLinn: '.......x........',
  },
  'Synth Pop': {
    bdLinn: 'X...X...X...X...',
    sdLinn: '....X.......X...',
    chLinn: 'x.x.x.x.x.x.x.x.',
    tamb: '....x.......x...',
  },
  Funk: {
    bdLinn: 'X..X..X...X..X..',
    sdLinn: '....X..x.x..X...',
    chLinn: 'XxxxXxxxXxxxXxxx',
    cabasa: 'x.x.x.x.x.x.x.x.',
    ohLinn: '..............x.',
  },
  Ballad: {
    bdLinn: 'X.......X.x.....',
    sdLinn: '........X.......',
    chLinn: 'x.x.x.x.x.x.x.x.',
    tamb: '........x.......',
    tomLinn: '.............XxX',
  },
  'New Wave': {
    bdLinn: 'X.x.X.x.X.x.X.x.',
    sdLinn: '....X.......X...',
    cpLinn: '....X.......X...',
    chLinn: 'xxxxxxxxxxxxxxxx',
    cbLinn: 'x.....x.....x...',
  },
};

// ---- "Your samples": a kit the user fills with their own recordings (kept in
// their browser). Rows cover a LinnDrum-style set of sounds.

/**
 * Velocity layers on a sample row: soft, medium and hard, each with its own sounds. A hit's
 * velocity (0–1: from MIDI, vel/127; from the pattern, an accent 1, an ordinary hit 0.65, a ghost
 * less) picks the layer it falls in, or the nearest one that has sounds.
 */
export const VEL_LAYERS = [
  { id: 'soft', label: 'Soft', lo: 0, hi: 0.45 },
  { id: 'med', label: 'Medium', lo: 0.45, hi: 0.8 },
  { id: 'hard', label: 'Hard', lo: 0.8, hi: Infinity },
];
/** The index of the layer (of `layers`, [{lo, hi, buffers|ids}] low to high) for velocity `v`: its own, else the nearest with any sounds. */
export function layerFor(layers, v) {
  let best = -1;
  let dist = Infinity;
  layers.forEach((l, i) => {
    const n = (l.buffers || l.ids || []).length;
    if (!n) return;
    const d = v < l.lo ? l.lo - v : v >= l.hi ? v - l.hi + 1e-9 : 0;
    if (d < dist) { dist = d; best = i; }
  });
  return best;
}
/**
 * A sample row's layers: `sounds` [{id, vel}] (the row's own first; vel '' for any velocity).
 * With no velocities set: one layer of them all. Otherwise each layer has the sounds set to it,
 * or, if none, those set to any velocity (or none: the nearest layer's play).
 */
export function rowLayers(sounds) {
  if (!sounds.some((s) => s.vel)) return [{ lo: 0, hi: Infinity, ids: sounds.map((s) => s.id) }];
  const any = sounds.filter((s) => !s.vel).map((s) => s.id);
  return VEL_LAYERS.map((L) => {
    const own = sounds.filter((s) => s.vel === L.id).map((s) => s.id);
    return { lo: L.lo, hi: L.hi, ids: own.length ? own : any };
  });
}

/** Round robin on a sample row: off, each hit the next sound in turn, or another one at random. */
export const RR_MODES = ['cycle', 'random'];
/** The next sound's index after `last` (-1 at the start) of `n`: in turn, or at random but never the same twice running. */
export function rrNext(last, n, mode = 'cycle', rand = Math.random) {
  if (n <= 1) return 0;
  if (mode === 'random') {
    const k = Math.floor(rand() * (last < 0 ? n : n - 1));
    return last < 0 || k < last ? k : k + 1;
  }
  return (last + 1) % n;
}

export const VOICES_USER = [
  { id: 'u_kick', label: 'Kick', gm: 36 },
  { id: 'u_snare', label: 'Snare', gm: 38 },
  { id: 'u_rim', label: 'Rimshot', gm: 37 },
  { id: 'u_clap', label: 'Clap', gm: 39 },
  { id: 'u_chh', label: 'Closed HH', gm: 42 },
  { id: 'u_ohh', label: 'Open HH', gm: 46 },
  { id: 'u_tomhi', label: 'Tom Hi', gm: 50 },
  { id: 'u_tomlo', label: 'Tom Lo', gm: 45 },
  { id: 'u_tamb', label: 'Tamb', gm: 54 },
  { id: 'u_cabasa', label: 'Cabasa', gm: 69 },
  { id: 'u_cowbell', label: 'Cowbell', gm: 56 },
  { id: 'u_cymbal', label: 'Cymbal', gm: 49 },
];

// The Linn-style patterns, moved onto the sample rows.
const LINN_TO_USER = {
  bdLinn: 'u_kick', sdLinn: 'u_snare', cpLinn: 'u_clap', chLinn: 'u_chh', ohLinn: 'u_ohh',
  tamb: 'u_tamb', cabasa: 'u_cabasa', tomLinn: 'u_tomlo', cbLinn: 'u_cowbell',
};
const PRESETS_USER = Object.fromEntries(Object.entries(PRESETS_LINN).map(([name, rows]) => [
  name, Object.fromEntries(Object.entries(rows).map(([id, row]) => [LINN_TO_USER[id] || id, row])), // (a groove stays as it is)
]));

// Filename → row, by the first three letters of the name (after any brand
// prefix and track number), so e.g. CLAP can never land on the hi-hat row.
const BY_PREFIX = {
  kic: 'u_kick', kik: 'u_kick', bas: 'u_kick', bdr: 'u_kick',
  sna: 'u_snare', snr: 'u_snare',
  rim: 'u_rim', sid: 'u_rim', sst: 'u_rim', sti: 'u_rim',
  cla: 'u_clap', han: 'u_clap',
  chh: 'u_chh', clo: 'u_chh', hhc: 'u_chh', hih: 'u_chh', hat: 'u_chh',
  ohh: 'u_ohh', ope: 'u_ohh', hho: 'u_ohh',
  tam: 'u_tamb',
  cab: 'u_cabasa', sha: 'u_cabasa',
  cow: 'u_cowbell',
  cra: 'u_cymbal', rid: 'u_cymbal', cym: 'u_cymbal',
};
// Two-letter codes, used only when followed by a number or nothing (BD, SD2, CH1…).
const BY_CODE = {
  bd: 'u_kick', sd: 'u_snare', rs: 'u_rim', cp: 'u_clap', ch: 'u_chh', hh: 'u_chh',
  oh: 'u_ohh', cb: 'u_cowbell', cy: 'u_cymbal',
};
const BRAND_WORDS = new Set(['linn', 'linndrum', 'ld', 'lm', 'lm1', 'lm2', 'drum', 'drums']);

/** Lower-case words of a filename, without extension, track number or brand words. */
export function sampleWords(filename, sharedPrefix = '') {
  let name = filename.toLowerCase().replace(/\.[a-z0-9]+$/, '');
  if (sharedPrefix && name.startsWith(sharedPrefix)) name = name.slice(sharedPrefix.length);
  const words = name.replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
  while (words.length > 1 && (/^\d+$/.test(words[0]) || BRAND_WORDS.has(words[0]))) words.shift();
  return words;
}

/** Which row a sample file belongs to, from the first three letters of its name, or null. */
export function matchSlot(filename, sharedPrefix = '') {
  const words = sampleWords(filename, sharedPrefix);
  const compact = words.join('');
  const p3 = compact.slice(0, 3);
  if (p3 === 'tom') {
    const rest = compact.slice(3);
    if (/^(hi|high|h|1)/.test(rest)) return 'u_tomhi';
    if (/^(lo|low|l|3|floor|f)/.test(rest)) return 'u_tomlo';
    return null; // a mid tom has no row of its own
  }
  const code = compact.slice(0, 2);
  const slot = BY_PREFIX[p3] || (BY_CODE[code] && (compact.length === 2 || /\d/.test(compact[2])) ? BY_CODE[code] : null);
  // Hi-hats often say open/closed after the word ("Hat Open", "HH Closed"): the
  // qualifier decides, unless the name already starts with CHH or OHH.
  if ((slot === 'u_chh' || slot === 'u_ohh') && p3 !== 'chh' && p3 !== 'ohh') {
    const rest = words.join(' ').replace(/^(hi ?hat|hihat|hat|hh|ch|oh)\s*/, '');
    if (/\b(open|opn|op|o)\b|^o\d*$|open/.test(rest) || /hhop|hho/.test(compact)) return 'u_ohh';
    if (/\b(closed|clsd|cl|c)\b|^c\d*$|closed/.test(rest)) return 'u_chh';
  }
  if (slot) return slot;
  // "High Tom" / "Floor Tom" style names.
  const joined = words.join(' ');
  if (/\b(hi|high) tom/.test(joined)) return 'u_tomhi';
  if (/\b(lo|low|floor) tom/.test(joined)) return 'u_tomlo';
  return null;
}

function isInstrumentWord(word) {
  const p3 = word.slice(0, 3);
  const code = word.slice(0, 2);
  return p3 === 'tom' || !!BY_PREFIX[p3] || (!!BY_CODE[code] && (word.length === 2 || /\d/.test(word[2])));
}

/** Text all the names start with, cut back to the last separator ("LinnDrum ", "LD_"). */
export function sharedPrefix(names) {
  if (names.length < 2) return '';
  const lower = names.map((n) => n.toLowerCase());
  let prefix = lower[0];
  for (const n of lower) while (!n.startsWith(prefix)) prefix = prefix.slice(0, -1);
  const cut = Math.max(prefix.lastIndexOf(' '), prefix.lastIndexOf('_'), prefix.lastIndexOf('-'));
  prefix = cut >= 0 ? prefix.slice(0, cut + 1) : '';
  // Keep a shared word that names the instrument ("Tom Hi" + "Tom Lo", "Snare 1" + "Snare 2").
  for (const m of prefix.matchAll(/[a-z0-9]+/g)) {
    if (isInstrumentWord(m[0])) return prefix.slice(0, m.index);
  }
  return prefix;
}

/**
 * Assign files to rows: by name first, then any unrecognised files fill empty
 * rows in order. Returns {assigned: [[slot, file]], leftover: [file]}.
 */
export function assignSamples(files, filled = new Set(), voices = VOICES_USER) {
  const taken = new Set();
  const assigned = [];
  const unmatched = [];
  const prefix = sharedPrefix(files.map((f) => f.name));
  for (const file of files) {
    const slot = matchSlot(file.name, prefix);
    if (slot && !taken.has(slot)) { taken.add(slot); assigned.push([slot, file]); } else unmatched.push(file);
  }
  const leftover = [];
  for (const file of unmatched) {
    const free = voices.find(({ id }) => !taken.has(id) && !filled.has(id));
    if (free) { taken.add(free.id); assigned.push([free.id, file]); } else leftover.push(file);
  }
  return { assigned, leftover };
}

/**
 * Sort loaded files for the sample library: each file's row (`rowOf`, by name; '' for none), and
 * which go on a row now (`assigned`): the first for each row, and files whose names match no row
 * filling empty rows in order (still '' in `rowOf`). Further matches for a row only join its choices. `guess`
 * (file -> row, worked out from the sound) stands in for a name that says nothing. Given `target`,
 * every file is that row's and the first goes on it.
 */
export function planSamples(files, filled = new Set(), voices = VOICES_USER, target = null, guess = new Map()) {
  const prefix = sharedPrefix(files.map((f) => f.name));
  const rowOf = new Map();
  const assigned = [];
  const taken = new Set();
  const nomatch = [];
  for (const file of files) {
    const row = target || matchSlot(file.name, prefix) || guess.get(file) || null; // (by its name, else by its sound)
    if (!row) { nomatch.push(file); continue; }
    rowOf.set(file, row);
    if (!taken.has(row)) { taken.add(row); assigned.push([row, file]); }
  }
  for (const file of nomatch) {
    const free = voices.find(({ id }) => !taken.has(id) && !filled.has(id));
    if (free) { taken.add(free.id); assigned.push([free.id, file]); }
    rowOf.set(file, ''); // (on a row for now, but none of its own: "Other" in every menu)
  }
  return { assigned, rowOf };
}

/**
 * Move a preset onto another kit's rows. Several source rows may land on one
 * target row; they are merged step by step, keeping the stronger hit.
 */
export function mapPreset(preset, idMap) {
  const out = {};
  const rank = { '.': 0, x: 1, X: 2 };
  for (const [id, row] of Object.entries(preset)) {
    if (id === 'groove') { out.groove = row; continue; } // (the feel goes along)
    const to = idMap[id];
    if (!to) continue;
    const prev = out[to] || '.'.repeat(row.length);
    out[to] = [...row].map((c, i) => (rank[c] >= rank[prev[i]] ? c : prev[i])).join('');
  }
  return out;
}

// The Latin rhythms on the 808, the way the original did Latin: its own congas,
// claves and maracas. Bongos go to the higher congas; the guiro to the maracas.
const LATIN_TO_808 = {
  kick: 'bd808', congaLo: 'lc808', congaHi: 'mc808', bongoLo: 'mc808', bongoHi: 'hc808',
  claves: 'cl808', cowbell: 'cb808', maracas: 'ma808', guiro: 'ma808',
};
const LATIN_ON_808 = Object.fromEntries(
  Object.entries(DRUM_PRESETS).map(([name, preset]) => [name, mapPreset(preset, LATIN_TO_808)]),
);

// ---- Jazz: a small-band kit played light, on a triplet (swing) grid. In each beat's four
// cells, cell 0 is the beat, cell 1 the middle of the triplet, cell 2 the swung "and"
// (two-thirds through the beat) and cell 3 the last sixth. Snare comping uses chance
// conditions, so it's different every bar; Evolve varies it further.
const VOICES_JAZZ = [
  { id: 'jRide', label: 'Ride', gm: 51 },
  { id: 'jBell', label: 'Ride bell', gm: 53 },
  { id: 'jHat', label: 'Hi-hat', gm: 44 },
  { id: 'jSnare', label: 'Snare', gm: 38 },
  { id: 'jRim', label: 'X-stick', gm: 37 },
  { id: 'jKick', label: 'Kick', gm: 35 },
  { id: 'jTom', label: 'Tom', gm: 43 },
  { id: 'jBrush', label: 'Sweep', gm: 40 },
  { id: 'jTap', label: 'Brush', gm: 39 },
];

// The classic time: "ding, ding-a ding, ding-a" on the ride (accents on 2 and 4), hi-hat
// foot on 2 and 4, the bass drum feathered on every beat, the snare comping.
const PRESETS_JAZZ = {
  Swing: {
    jRide: 'x...X.x.x...X.x.',
    jHat: '....X.......X...',
    jKick: 'x...x...x...x...',
    jSnare: '..x..xx...x..xx.',
    conds: { jSnare: { 2: '25%', 5: '25%', 6: '50%', 10: '25%', 13: '25%', 14: '50%' } },
  },
  'Swing (more comping)': {
    jRide: 'x...X.x.x...X.x.',
    jHat: '....X.......X...',
    jKick: 'x...x...x...x.x.',
    jSnare: '..x.xxx..xx.xxx.',
    jTom: '..............x.',
    conds: {
      jSnare: { 2: '50%', 4: '25%', 5: '25%', 6: '75%', 9: '25%', 10: '50%', 12: '25%', 13: '50%', 14: '50%' },
      jKick: { 14: '25%' }, jTom: { 14: '25%' },
    },
  },
  'Swing (brushes)': {
    jBrush: 'X...X...X...X...',
    jTap: '....x.x.....x.x.',
    jHat: '....X.......X...',
    jKick: 'x.......x.......',
    conds: { jTap: { 6: '50%', 14: '50%' } },
  },
  'Two-feel': {
    jRide: 'x...X.x.x...X.x.',
    jHat: '....X.......X...',
    jKick: 'X.......X.......',
    jRim: '............x...',
    conds: { jRim: { 12: '50%' } },
  },
  Ballad: {
    jBrush: 'X...X...X...X...',
    jTap: '....x.......x...',
    jKick: 'x.......x.......',
    jBell: 'x...............',
    conds: { jBell: { 0: '1:4' } },
  },
  'Jazz waltz (3/4)': {
    jRide: 'X...x.x.x...', // 1, 2-and, 3
    jHat: '....x...x...', // 2 and 3
    jKick: 'x...........',
    jSnare: '..x...x...x.',
    conds: { jSnare: { 2: '25%', 6: '25%', 10: '50%' } },
    lens: 12,
  },
};

// Every jazz pattern swings on the triplet.
for (const preset of Object.values(PRESETS_JAZZ)) preset.feel = 'triplet';

// The jazz patterns on the other kits, each with its nearest sounds. (The 808 and Linn
// open hats are choked by their closed hats, so the ride can't go there: it would be cut
// off on 2 and 4 by the foot hi-hat.)
const JAZZ_ON = {
  latin: {
    jRide: 'maracas', jBell: 'cowbell', jHat: 'claves', jSnare: 'congaHi', jRim: 'bongoHi', jKick: 'kick',
    jTom: 'congaLo', jBrush: 'guiro', jTap: 'maracas',
  },
  808: {
    jRide: 'cy808', jBell: 'cb808', jHat: 'ch808', jSnare: 'sd808', jRim: 'rs808', jKick: 'bd808',
    jTom: 'lt808', jBrush: 'ma808', jTap: 'ma808',
  },
  linn: {
    jRide: 'chLinn', jBell: 'cbLinn', jHat: 'cabasa', jSnare: 'sdLinn', jRim: 'sdLinn', jKick: 'bdLinn',
    jTom: 'tomLinn', jBrush: 'cabasa', jTap: 'tamb',
  },
  user: {
    jRide: 'u_cymbal', jBell: 'u_cowbell', jHat: 'u_chh', jSnare: 'u_snare', jRim: 'u_rim', jKick: 'u_kick',
    jTom: 'u_tomlo', jBrush: 'u_cabasa', jTap: 'u_tamb',
  },
};

/**
 * A jazz preset moved onto another kit: its rows (merged where two land on one row), its
 * chance conditions (kept only where no other source hits that cell for sure), its
 * length and its feel.
 */
export function mapJazzPreset(preset, idMap) {
  const out = mapPreset(preset, idMap);
  const rows = Object.keys(preset).filter((k) => k !== 'conds' && k !== 'lens' && k !== 'feel');
  const conds = {};
  for (const [id, at] of Object.entries(preset.conds || {})) {
    const to = idMap[id];
    if (!to) continue;
    for (const [i, c] of Object.entries(at)) {
      // Another source row playing this cell every time wins over a chance.
      const sure = rows.some((other) => other !== id && idMap[other] === to && preset[other][i] !== '.'
        && !preset.conds?.[other]?.[i]);
      if (!sure) (conds[to] ??= {})[i] = c;
    }
  }
  if (Object.keys(conds).length) out.conds = conds;
  if (preset.lens) out.lens = preset.lens;
  out.feel = 'triplet';
  return out;
}

/** The jazz presets for a kit, named so they don't clash with its own ("Ballad"). */
function jazzFor(kit) {
  return Object.fromEntries(Object.entries(PRESETS_JAZZ).map(([name, preset]) => [
    /^jazz/i.test(name) ? name : `Jazz ${name[0].toLowerCase()}${name.slice(1)}`, mapJazzPreset(preset, JAZZ_ON[kit]),
  ]));
}

/** Menu order (a numeric key like '808' would otherwise sort first). */
export const KIT_ORDER = ['latin', '808', 'linn', 'jazz', 'user'];

export const KITS = {
  latin: { label: 'Latin', voices: VOICES, presets: { ...DRUM_PRESETS, ...jazzFor('latin') } },
  808: { label: '808-style', voices: VOICES_808, presets: { ...PRESETS_808, ...LATIN_ON_808, ...jazzFor('808') } },
  linn: { label: 'Linn-style', voices: VOICES_LINN, presets: { ...PRESETS_LINN, ...jazzFor('linn') } },
  jazz: { label: 'Jazz', voices: VOICES_JAZZ, presets: PRESETS_JAZZ, feel: 'triplet' },
  user: { label: 'Your samples', voices: VOICES_USER, presets: { ...PRESETS_USER, ...jazzFor('user') } },
};

/** A preset's chance conditions as {voiceId: [16 condition strings]} (presets may have none). */
export function presetConds(preset = {}) {
  const out = {};
  for (const [id, at] of Object.entries(preset.conds || {})) {
    out[id] = Array.from({ length: DRUM_STEPS }, (_, i) => (CONDITIONS[at[i]] !== undefined ? at[i] : ''));
  }
  return out;
}

/** A preset's row lengths (every row the same, e.g. 12 for 3/4), or {} for full bars. */
export function presetLens(preset = {}, voices = VOICES) {
  return preset.lens ? Object.fromEntries(voices.map(({ id }) => [id, preset.lens])) : {};
}

/**
 * Where a 16th-grid cell falls in its beat under a kit's feel, as a fraction of the beat.
 * Triplet (jazz): the beat, the triplet's middle, the swung "and" at 2/3, the last sixth.
 */
export const TRIPLET_FEEL = [0, 1 / 3, 2 / 3, 5 / 6];

/** Parse a preset into {voiceId: Array<0 | 0.65 | 1>} with every voice of the kit present. */
export function parsePattern(preset = {}, voices = VOICES) {
  const rows = {};
  for (const { id } of voices) {
    const str = (preset[id] || '').padEnd(DRUM_STEPS, '.').slice(0, DRUM_STEPS);
    rows[id] = [...str].map((c) => (c === 'X' ? 1 : c === 'x' ? 0.65 : 0));
  }
  return rows;
}

/** Voices that hit on `step`, as [{id, gain}]. */
export function hitsAt(rows, step, muted = {}, voices = VOICES) {
  const s = ((step % DRUM_STEPS) + DRUM_STEPS) % DRUM_STEPS;
  return voices.filter(({ id }) => !muted[id] && rows[id]?.[s] > 0).map(({ id }) => ({ id, gain: rows[id][s] }));
}

/** Playback-rate multiplier for a tuning in semitones (clamped to ±24). */
export function tuneRate(semitones) {
  return Math.pow(2, Math.min(24, Math.max(-24, semitones || 0)) / 12);
}

// ------------------------------------------------------------------ sound

export class DrumSynth {
  constructor(ctx, destination) {
    this.ctx = ctx;
    this.out = ctx.createGain();
    this.out.gain.value = 0.7;
    this.out.connect(destination);
    // One second of white noise, shared by the noise-based voices.
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }

  setLevel(v) {
    this.out.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02);
  }

  /** `vel` (0–1): how hard the hit is, for a sample row's velocity layers (its gain by default). */
  play(id, time, gain = 1, tune = 0, vel = gain) {
    const t = Math.max(time, this.ctx.currentTime);
    // Each hit through its own gate, so Stop can silence hits already booked ahead (see halt).
    const shared = this.out;
    const gate = this.ctx.createGain();
    gate.connect(shared);
    this.out = gate;
    try {
      if (id.startsWith('u_')) this.playSample(id, t, gain, tune, vel);
      else {
        const fn = this[id];
        if (typeof fn !== 'function') return;
        // Tuning: every frequency the voice uses is scaled by this factor while it's built.
        this.k = tuneRate(tune);
        try { fn.call(this, t, gain); } finally { this.k = 1; }
      }
    } finally {
      this.out = shared;
    }
    const now = this.ctx.currentTime;
    this.hits = (this.hits || []).filter((h) => h.t > now - 0.5);
    this.hits.push({ gate, t });
  }

  /** Stop: hits booked to start after `time` never sound (those already ringing ring on). */
  halt(time = this.ctx.currentTime) {
    for (const h of this.hits || []) if (h.t > time) h.gate.gain.setValueAtTime(0, time);
    this.hits = [];
  }

  /** A frequency scaled by the current tuning, kept below Nyquist. */
  hz(f) {
    return Math.min(this.ctx.sampleRate * 0.45, f * (this.k || 1));
  }

  /** Load (or clear, with null) the AudioBuffer for a "Your samples" row. */
  /** Round robin for a sample row: each hit plays the next of `buffers` ('cycle') or another at
   *  random ('random'); null/empty turns it off (the row's own sample plays every time). */
  setRoundRobin(id, buffers, mode = 'cycle') {
    this.setLayers(id, buffers?.length > 1 && RR_MODES.includes(mode) ? [{ lo: 0, hi: Infinity, buffers }] : null, mode);
  }

  /** Velocity layers for a sample row ([{lo, hi, buffers}], low to high; null: off), each with
   *  round robin (`mode` 'cycle' or 'random'; '' plays each layer's first sound). */
  setLayers(id, layers, mode = '') {
    this.rr ??= {};
    if (layers?.some((l) => l.buffers.length)) this.rr[id] = { layers: layers.map((l) => ({ ...l, last: -1 })), mode };
    else delete this.rr[id];
  }

  setSample(id, buffer) {
    this.samples ??= {};
    if (buffer) this.samples[id] = buffer;
    else delete this.samples[id];
  }

  /** `tune` in semitones: like the hardware's tuning knobs it changes playback
   *  speed, so tuning down also lengthens and darkens the sound. */
  playSample(id, t, gain, tune = 0, vel = gain) {
    const rr = this.rr?.[id];
    let buffer = this.samples?.[id];
    if (rr) {
      const layer = rr.layers[layerFor(rr.layers, vel)];
      if (layer) {
        layer.last = RR_MODES.includes(rr.mode) ? rrNext(layer.last, layer.buffers.length, rr.mode) : 0;
        buffer = layer.buffers[layer.last];
      }
    }
    if (!buffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = tuneRate(tune);
    const g = this.ctx.createGain();
    g.gain.value = gain; // accents 1, normal hits 0.65
    // Hats share a choke group, as on the hardware: a closed hat cuts an open one.
    const hat = id === 'u_chh' || id === 'u_ohh';
    src.connect(g).connect(hat ? this.hatBus(t, 'user', id === 'u_ohh') : this.out);
    src.start(t);
  }

  // Envelope helper: instant attack, exponential decay to silence.
  env(t, peak, decay, dest = null) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    g.connect(dest || this.out);
    return g;
  }

  // Pitched membrane: a sine that drops from `f0 * bend` to `f0` over `sweep` seconds.
  tone(t, gain, f0, decay, bend = 1.6, type = 'sine', sweep = 0.03, dest = null) {
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(this.hz(f0 * bend), t);
    osc.frequency.exponentialRampToValueAtTime(this.hz(f0), t + sweep);
    osc.connect(this.env(t, gain, decay, dest));
    osc.start(t);
    osc.stop(t + decay + 0.02);
  }

  noiseHit(t, gain, decay, type, freq, q = 1, dest = null) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = this.hz(freq);
    f.Q.value = q;
    const g = this.env(t, gain, decay, dest);
    src.connect(f).connect(g);
    src.start(t, Math.random() * 0.5);
    src.stop(t + decay + 0.02);
    return g;
  }

  kick(t, g) { this.tone(t, g * 0.9, 55, 0.32, 2.4); }
  congaLo(t, g) { this.tone(t, g * 0.55, 190, 0.22, 1.25); }
  congaHi(t, g) { this.tone(t, g * 0.5, 285, 0.17, 1.25); }
  bongoLo(t, g) { this.tone(t, g * 0.45, 400, 0.12, 1.15); }
  bongoHi(t, g) { this.tone(t, g * 0.42, 560, 0.09, 1.15); }
  claves(t, g) { this.tone(t, g * 0.4, 2500, 0.045, 1); }

  cowbell(t, g) {
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = this.hz(800);
    bp.Q.value = 2.5;
    bp.connect(this.env(t, g * 0.35, 0.28));
    for (const f of [540, 800]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.value = this.hz(f);
      osc.connect(bp);
      osc.start(t);
      osc.stop(t + 0.3);
    }
  }

  maracas(t, g) { this.noiseHit(t, g * 0.22, 0.05, 'highpass', 6000); }

  guiro(t, g) {
    // A scrape: band-passed noise chopped by a fast square-wave tremolo.
    const out = this.noiseHit(t, g * 1.1, 0.16, 'bandpass', 3200, 1.5);
    const chop = this.ctx.createGain();
    chop.gain.value = 0.5;
    const lfo = this.ctx.createOscillator();
    lfo.type = 'square';
    lfo.frequency.value = this.hz(45);
    const depth = this.ctx.createGain();
    depth.gain.value = 0.5;
    lfo.connect(depth).connect(chop.gain);
    out.disconnect();
    out.connect(chop).connect(this.out);
    lfo.start(t);
    lfo.stop(t + 0.2);
  }

  // ---------------------------------------------------------------- 808-style

  /** Open hats ring until the next closed hat of the same kit chokes them. */
  hatBus(t, kit, open) {
    const bus = this.ctx.createGain();
    bus.connect(this.out);
    this.chokes ??= {};
    const prev = this.chokes[kit];
    if (prev && !open) {
      prev.gain.setValueAtTime(1, t);
      prev.gain.linearRampToValueAtTime(0, t + 0.006);
      this.chokes[kit] = null; // choked once: later closed hats must not re-open it
    }
    if (open) this.chokes[kit] = bus;
    return bus;
  }

  /** Hand clap: three quick noise bursts, then a short tail. */
  clap(t, g, freq, tail) {
    for (const [dt, a] of [[0, 1], [0.011, 0.85], [0.022, 0.75]]) this.noiseHit(t + dt, g * a, 0.012, 'bandpass', freq, 1.2);
    this.noiseHit(t + 0.03, g * 0.7, tail, 'bandpass', freq, 1.1);
  }

  bd808(t, g) {
    this.tone(t, g * 1.1, 48, 1.3, 2.6, 'sine', 0.06); // the long 808 boom
    this.noiseHit(t, g * 0.08, 0.008, 'lowpass', 2500);
  }
  sd808(t, g) {
    this.tone(t, g * 0.35, 180, 0.12, 1.1, 'triangle');
    this.tone(t, g * 0.25, 330, 0.09, 1.05, 'triangle');
    this.noiseHit(t, g * 0.4, 0.2, 'highpass', 1800);
  }
  cp808(t, g) { this.clap(t, g * 2.6, 1150, 0.22); }
  rs808(t, g) {
    this.tone(t, g * 0.35, 1720, 0.025, 1, 'triangle');
    this.tone(t, g * 0.3, 475, 0.03, 1, 'sine');
  }
  cl808(t, g) { this.tone(t, g * 0.45, 2500, 0.03, 1, 'sine'); }
  ma808(t, g) { this.noiseHit(t, g * 0.35, 0.035, 'highpass', 7500); }
  // 808 congas: tuned sines with a slight drop, shorter than the toms.
  lc808(t, g) { this.tone(t, g * 0.55, 165, 0.2, 1.15, 'sine', 0.03); }
  mc808(t, g) { this.tone(t, g * 0.5, 250, 0.17, 1.15, 'sine', 0.03); }
  hc808(t, g) { this.tone(t, g * 0.45, 370, 0.14, 1.15, 'sine', 0.03); }
  lt808(t, g) { this.tone(t, g * 0.7, 82, 0.38, 1.25, 'sine', 0.08); }
  ht808(t, g) { this.tone(t, g * 0.6, 140, 0.28, 1.25, 'sine', 0.07); }
  cb808(t, g) { this.cowbell(t, g); }
  // Closed hat: the same source and filters as the open hat, just short.
  ch808(t, g) {
    this.metalSource(t, t + 0.08)
      .connect(this.filter('bandpass', 9000, 0.8))
      .connect(this.filter('highpass', 5600))
      .connect(this.filter('highpass', 5600))
      .connect(this.env(t, g * 1.2, 0.06, this.hatBus(t, '808', false)));
  }
  /** The 808's metal source: six square oscillators at its original frequencies. */
  metalSource(t, stop) {
    const sum = this.ctx.createGain();
    sum.gain.value = 1 / 3;
    for (const f of [205.3, 304.4, 369.6, 522.7, 540, 800]) {
      const o = this.ctx.createOscillator();
      o.type = 'square';
      o.frequency.value = this.hz(f);
      o.connect(sum);
      o.start(t);
      o.stop(stop);
    }
    return sum;
  }

  filter(type, freq, q = 0.7) {
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = this.hz(freq);
    f.Q.value = q;
    return f;
  }

  // Open hat, matched to a reference 808 recording: energy centred ~7–9 kHz with
  // little below 5 kHz; the level falls roughly linearly and is gone by ~0.7 s.
  oh808(t, g) {
    const len = 0.7;
    const src = this.metalSource(t, t + len + 0.05);
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(0, t);
    // Level curve traced from the reference (dB below the hit: −4 at 0.1 s,
    // −6 at 0.2, −10 at 0.4, −18 at 0.6, then closing by 0.7 s).
    for (const [dt, a] of [[0.002, 1], [0.1, 0.63], [0.2, 0.5], [0.4, 0.32], [0.6, 0.126], [0.66, 0.06], [len, 0]]) {
      amp.gain.linearRampToValueAtTime(g * 0.8 * a, t + dt);
    }
    src
      .connect(this.filter('bandpass', 9000, 0.8))
      .connect(this.filter('highpass', 5600))
      .connect(this.filter('highpass', 5600)) // two stages: almost nothing below 5 kHz
      .connect(amp);
    amp.connect(this.hatBus(t, '808', true));
  }

  // Cymbal, matched to a reference 808 recording: a bright 8–20 kHz splash that
  // drops ~15 dB in 0.1 s, over a darker 2–5 kHz ring ~22 dB down that fades only
  // ~10 dB per second, so the tail gets darker as it goes (−60 dB at ~3.2 s).
  cy808(t, g) {
    const len = 3.6;
    const src = this.metalSource(t, t + len);
    const decay = (peak, tau) => {
      const a = this.ctx.createGain();
      a.gain.setValueAtTime(0, t);
      a.gain.linearRampToValueAtTime(peak, t + 0.002);
      a.gain.setTargetAtTime(0, t + 0.002, tau);
      a.connect(this.out);
      return a;
    };
    // Splash: the first ~30 ms are brightest around 11–15 kHz.
    src.connect(this.filter('bandpass', 12000, 0.7)).connect(this.filter('highpass', 8000)).connect(decay(g * 1.1, 0.035));
    // Body: 5–12 kHz shimmer that carries the first second.
    const body = src
      .connect(this.filter('bandpass', 7800, 0.8))
      .connect(this.filter('highpass', 5000))
      .connect(this.filter('highpass', 5000));
    body.connect(decay(g * 0.2, 0.06));
    body.connect(decay(g * 0.11, 0.46));
    // Sizzle: a quiet 12 kHz+ layer that lasts, keeping the tail bright on top.
    src.connect(this.filter('highpass', 11000)).connect(this.filter('highpass', 11000)).connect(decay(g * 0.12, 0.45));
    // Dark ring: 2–5 kHz, ~10 dB per second, so the tail darkens as it fades.
    src
      .connect(this.filter('bandpass', 3800, 1.2))
      .connect(this.filter('highpass', 2200))
      .connect(this.filter('highpass', 2200)) // keep the oscillators' low notes out of the ring
      .connect(decay(g * 0.027, 0.85));
  }

  // ---------------------------------------------------------------- Jazz

  /** Inharmonic partials (a cymbal's metal), summed. */
  partials(t, stop, freqs, type = 'square') {
    const sum = this.ctx.createGain();
    sum.gain.value = 1 / freqs.length;
    for (const f of freqs) {
      const o = this.ctx.createOscillator();
      o.type = type;
      o.frequency.value = this.hz(f);
      o.connect(sum);
      o.start(t);
      o.stop(stop);
    }
    return sum;
  }

  /** A gain that rises to `peak` and dies away with time constant `tau`. */
  swell(t, peak, attack, tau, dest = this.out) {
    const a = this.ctx.createGain();
    a.gain.setValueAtTime(0, t);
    a.gain.linearRampToValueAtTime(peak, t + attack);
    a.gain.setTargetAtTime(0, t + attack, tau);
    a.connect(dest);
    return a;
  }

  // The ride: a ping on top of a long, dark wash.
  jRide(t, g) {
    g *= 1.6; // the ride carries the time: on top of everything else in the kit
    const len = 3;
    const metal = this.partials(t, t + len, [287, 401, 529, 712, 931, 1187, 1503, 1879]);
    metal.connect(this.filter('bandpass', 4600, 0.6)).connect(this.filter('highpass', 2600)).connect(this.swell(t, g * 0.5, 0.004, 0.75));
    metal.connect(this.filter('highpass', 7000)).connect(this.swell(t, g * 0.22, 0.002, 0.35));
    // The stick's ping.
    const ping = this.partials(t, t + 0.5, [3150, 4730], 'triangle');
    ping.connect(this.swell(t, g * 0.1, 0.001, 0.09));
    this.noiseHit(t, g * 0.07, 0.6, 'highpass', 8000);
  }
  // The bell of the ride: brighter and more ringing, more pitch than wash.
  jBell(t, g) {
    const bell = this.partials(t, t + 2, [905, 1366, 2290, 3317], 'sine');
    bell.connect(this.swell(t, g * 0.4, 0.002, 0.45));
    this.jRide(t, g * 0.22);
  }
  // Hi-hat played with the foot: the two cymbals closing, a short "chick".
  jHat(t, g) {
    this.noiseHit(t, g * 0.26, 0.05, 'bandpass', 4200, 1.4, this.hatBus(t, 'jazz', false));
    this.noiseHit(t, g * 0.07, 0.025, 'lowpass', 800);
  }
  jSnare(t, g) {
    this.tone(t, g * 0.21, 215, 0.12, 1.2, 'triangle', 0.02); // comping: under the ride
    this.noiseHit(t, g * 0.3, 0.2, 'bandpass', 2600, 0.6);
    this.noiseHit(t, g * 0.085, 0.08, 'highpass', 5500);
  }
  // Cross-stick: the stick laid across the rim, woody.
  jRim(t, g) {
    this.tone(t, g * 0.32, 560, 0.05, 1, 'triangle');
    this.tone(t, g * 0.18, 1650, 0.03, 1, 'sine');
    this.noiseHit(t, g * 0.12, 0.015, 'bandpass', 3000, 1.5);
  }
  // An 18" bass drum, felt beater: soft, round, short; "feathered" it's felt more than heard.
  jKick(t, g) {
    this.tone(t, g * 0.25, 64, 0.4, 1.35, 'sine', 0.04);
    this.noiseHit(t, g * 0.025, 0.02, 'lowpass', 900);
  }
  jTom(t, g) {
    this.tone(t, g * 0.6, 92, 0.6, 1.2, 'sine', 0.05);
    this.noiseHit(t, g * 0.05, 0.05, 'lowpass', 1200);
  }
  // Brushes: a sweep across the head (a swell of filtered noise) and a tap.
  jBrush(t, g) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.connect(this.filter('bandpass', 2300, 0.45)).connect(this.swell(t, g * 0.22, 0.09, 0.12));
    src.start(t, Math.random() * 0.4);
    src.stop(t + 0.7);
  }
  jTap(t, g) {
    this.noiseHit(t, g * 0.32, 0.1, 'bandpass', 3400, 0.7);
    this.tone(t, g * 0.05, 200, 0.05, 1.1, 'triangle');
  }

  // ---------------------------------------------------------------- Linn-style
  // Tighter and punchier: short sweeps, a click on the kick, brighter noise.

  bdLinn(t, g) {
    this.tone(t, g * 1.0, 56, 0.3, 2.5, 'sine', 0.025);
    this.noiseHit(t, g * 0.25, 0.006, 'lowpass', 4000);
  }
  sdLinn(t, g) {
    this.tone(t, g * 0.35, 205, 0.1, 1.3, 'triangle', 0.015);
    this.noiseHit(t, g * 0.55, 0.24, 'bandpass', 3800, 0.7);
    this.noiseHit(t, g * 0.2, 0.08, 'highpass', 6000);
  }
  cpLinn(t, g) { this.clap(t, g * 1.9, 1600, 0.16); }
  chLinn(t, g) { this.noiseHit(t, g * 0.35, 0.045, 'highpass', 8500, 0.9, this.hatBus(t, 'linn', false)); }
  ohLinn(t, g) { this.noiseHit(t, g * 0.3, 0.32, 'highpass', 8000, 0.9, this.hatBus(t, 'linn', true)); }
  tamb(t, g) {
    for (const [dt, a] of [[0, 1], [0.018, 0.6], [0.034, 0.45]]) this.noiseHit(t + dt, g * 1.1 * a, 0.12, 'bandpass', 7200, 3);
  }
  cabasa(t, g) { this.noiseHit(t, g * 0.25, 0.06, 'highpass', 9500); }
  tomLinn(t, g) {
    this.tone(t, g * 0.65, 120, 0.32, 1.5, 'sine', 0.05);
    this.noiseHit(t, g * 0.08, 0.04, 'bandpass', 1200);
  }
  cbLinn(t, g) {
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = this.hz(900);
    bp.Q.value = 3;
    bp.connect(this.env(t, g * 0.45, 0.2));
    for (const f of [587, 845]) {
      const o = this.ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = this.hz(f);
      o.connect(bp);
      o.start(t);
      o.stop(t + 0.22);
    }
  }
}

// ------------------------------------------------------------------ variation
// Trig conditions (per step), per-row lengths (polymeter) and fills.

export const CONDITIONS = {
  '': 'Always',
  '1:2': '1:2', '2:2': '2:2',
  '1:3': '1:3', '2:3': '2:3', '3:3': '3:3',
  '1:4': '1:4', '2:4': '2:4', '3:4': '3:4', '4:4': '4:4',
  '1:8': '1:8', '8:8': '8:8',
  fill: 'Fill', '!fill': 'Not fill',
  first: 'First', '!first': 'Not first',
  '25%': '25%', '50%': '50%', '75%': '75%',
};
export const FILL_EVERY = [0, 2, 4, 8];

/**
 * Whether a conditioned hit plays. `cycle` is how many times this row has looped
 * (0 on the first pass since Play), so "A:B" plays on the A-th of every B loops.
 */
export function condPasses(cond, { cycle = 0, fill = false, rng = Math.random } = {}) {
  if (!cond) return true;
  if (cond === 'fill') return fill;
  if (cond === '!fill') return !fill;
  if (cond === 'first') return cycle === 0;
  if (cond === '!first') return cycle > 0;
  const pct = /^(\d+)%$/.exec(cond);
  if (pct) return rng() * 100 < Number(pct[1]);
  const ab = /^(\d+):(\d+)$/.exec(cond);
  if (ab) return cycle % Number(ab[2]) === Number(ab[1]) - 1;
  return true;
}

/** Is the bar containing `step` (16ths since Play) a fill bar, for fills every `every` bars? */
export function isFillBar(step, every) {
  return every > 0 && Math.floor(step / DRUM_STEPS) % every === every - 1;
}

/**
 * Hits for global step `step`: each row loops over its own length (polymeter) and
 * each hit checks its condition. Returns [{id, gain}].
 */
export function drumHits(rows, step, { conds = {}, lens = {}, muted = {}, voices = VOICES, fill = false, rng = Math.random } = {}) {
  const out = [];
  for (const { id } of voices) {
    if (muted[id] || !rows[id]) continue;
    const len = Math.max(1, Math.min(DRUM_STEPS, lens[id] || DRUM_STEPS));
    const pos = step % len;
    const v = rows[id][pos];
    if (v > 0 && condPasses(conds[id]?.[pos] || '', { cycle: Math.floor(step / len), fill, rng })) out.push({ id, gain: v });
  }
  return out;
}

/** Which row ids make a good fill for a kit: snares, toms, congas/bongos. */
function fillLanes(voices) {
  const ids = voices.map((v) => v.id);
  const pick = (...res) => ids.filter((id) => res.some((re) => re.test(id)));
  return {
    snare: pick(/^sd/, /^u_snare$/, /^jSnare$/, /^cp/)[0] || pick(/conga ?hi|congaHi|bongoHi|hc808/i)[0],
    low: pick(/^lt808$/, /^tomLinn$/, /^u_tomlo$/, /^jTom$/, /^congaLo$/, /^lc808$/)[0],
    high: pick(/^ht808$/, /^u_tomhi$/, /^bongoHi$/, /^mc808$/, /^congaHi$/)[0],
  };
}

/**
 * Add a fill on the last four 16ths, played only on fill bars: a snare build
 * with toms. Only empty cells are used, so the pattern itself is untouched.
 */
export function addFill(rows, conds, voices) {
  const { snare, low, high } = fillLanes(voices);
  const plan = [[snare, 12, 0.65], [high, 13, 0.65], [snare, 14, 0.65], [low, 14, 1], [snare, 15, 1], [low, 15, 0.65]];
  let added = 0;
  for (const [id, step, v] of plan) {
    if (!id || !rows[id] || rows[id][step] > 0) continue;
    rows[id][step] = v;
    conds[id] ??= new Array(DRUM_STEPS).fill('');
    conds[id][step] = 'fill';
    added++;
  }
  return added;
}

/**
 * Saved kits for Your samples: a kit is { name, rows: {row: soundId}, mix: {levels, tunes},
 * lib: [{id, name, row}] } (the sounds on each row, their levels and tunings, and every sound
 * in the rows' menus). `cleanKit` keeps only what fits that shape (from storage or a file),
 * or returns null.
 */
export function cleanKit(k, rowIds = VOICES_USER.map((v) => v.id)) {
  if (!k || typeof k !== 'object' || typeof k.name !== 'string' || !k.name.trim()) return null;
  const rows = {};
  for (const r of rowIds) if (typeof k.rows?.[r] === 'string') rows[r] = k.rows[r];
  const nums = (o, lo, hi) => Object.fromEntries(rowIds.filter((r) => Number.isFinite(o?.[r]))
    .map((r) => [r, Math.min(hi, Math.max(lo, o[r]))]));
  const mix = { levels: nums(k.mix?.levels, 0, 150), tunes: nums(k.mix?.tunes, -12, 12) };
  const seen = new Set();
  const lib = (Array.isArray(k.lib) ? k.lib : []).filter((e) => e && typeof e.id === 'string' && !seen.has(e.id) && seen.add(e.id))
    .map((e) => ({ id: e.id, name: String(e.name || 'sample'), row: rowIds.includes(e.row) ? e.row : '', ...(e.guessed === true && rowIds.includes(e.row) ? { guessed: true } : {}), ...(e.norr === true ? { norr: true } : {}), ...(VEL_LAYERS.some((L) => L.id === e.vel) ? { vel: e.vel } : {}) }));
  for (const [r, id] of Object.entries(rows)) if (!seen.has(id)) { seen.add(id); lib.push({ id, name: 'sample', row: r }); }
  const rr = Object.fromEntries(rowIds.filter((r) => RR_MODES.includes(k.rr?.[r])).map((r) => [r, k.rr[r]]));
  return { name: k.name.trim().slice(0, 40), rows, mix, lib, ...(Object.keys(rr).length ? { rr } : {}) };
}
/** Every sound id a kit uses. */
export const kitSounds = (k) => [...new Set([...Object.values(k?.rows || {}), ...(k?.lib || []).map((e) => e.id)])];
/** `name`, or "name 2", "name 3"… so it differs from every name in `names`. */
export function freeName(name, names) {
  const taken = new Set(names);
  if (!taken.has(name)) return name;
  for (let n = 2; ; n++) if (!taken.has(`${name} ${n}`)) return `${name} ${n}`;
}

/**
 * Kits from a folder of drum machines: `paths` are the audio files' paths inside the folder
 * picked (named `rootName`), "TR-808/BD/Kick 01.wav" and so on. Each folder at the top makes a
 * kit, named after it, with every sound in it and its folders; sounds right in the folder make
 * one named after the folder. (Picked one level too high, with just one folder inside: its
 * folders make the kits.) A sound whose name doesn't say which row it's for, in a folder whose
 * name does ("Kicks/01.wav"), gets the folder's name in front (`as`: "Kicks 01.wav").
 * Returns [{name, files: [{path, as}]}], in name order.
 */
/**
 * The same sound saved twice, as a WAV and an AIFF (Kick.wav and Kick.aif in one folder): just the
 * WAV. Returns the paths (or names) to keep, in their order.
 */
export function preferWav(paths) {
  const key = (p) => p.toLowerCase().replace(/\.(wav|wave|aif|aiff|aifc)$/, '');
  const wavs = new Set(paths.filter((p) => /\.wave?$/i.test(p)).map(key));
  return paths.filter((p) => !/\.(aif|aiff|aifc)$/i.test(p) || !wavs.has(key(p)));
}

export function groupKits(paths, rootName = 'Kit') {
  paths = preferWav(paths); // (a sound in both: its WAV)
  const split = paths.map((p) => p.split('/').filter(Boolean));
  let depth = 0;
  // One folder holding everything (and folders below it): go down a level.
  while (true) {
    const tops = new Set(split.map((s) => (s.length - depth > 1 ? s[depth] : '')));
    if (tops.size !== 1 || tops.has('')) break;
    rootName = [...tops][0];
    depth++;
  }
  const kits = new Map();
  split.forEach((segs, i) => {
    const name = segs.length - depth > 1 ? segs[depth] : rootName;
    const file = segs[segs.length - 1];
    let as = file;
    if (!matchSlot(file)) {
      const folder = segs.slice(depth + 1, -1).reverse().find((f) => matchSlot(f));
      if (folder) as = `${folder} ${file}`;
    }
    if (!kits.has(name)) kits.set(name, []);
    kits.get(name).push({ path: paths[i], as });
  });
  const byPath = (a, b) => a.path.localeCompare(b.path, undefined, { numeric: true, sensitivity: 'base' });
  return [...kits].map(([name, files]) => ({ name, files: files.sort(byPath) }))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
}

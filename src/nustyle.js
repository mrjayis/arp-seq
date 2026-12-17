// "Linkin Park" button: a new song each press in the style of early-2000s nu-metal / rap-rock
// (the genre's tools, not anyone's songs: a melancholy piano or synth motif over a hip-hop beat in
// the verse, then a wall of chugging power chords, a screaming lead and a rock beat in the chorus,
// a half-time breakdown for the bridge; minor keys, 94–110 BPM). Everything is generated fresh
// from these ingredients: the key, the tempo, the progressions, the beats, the motif and the form.

import { parsePattern, KITS } from './percussion.js?v=493';
import { MAX_PROGRESSION, MAX_SEQ_LENGTH } from './core.js?v=493';

export const pick = (rng, list) => list[Math.floor(rng() * list.length)];

// Minor keys that sit well for down-tuned riffs (D, E♭, E, F♯, A, B), and the tempos.
const KEYS = [2, 3, 4, 6, 9, 11];
export const KEY_NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const TEMPOS = [94, 96, 100, 102, 105, 108, 110];

// Progressions in natural minor, as [degree (semitones above the tonic), quality].
const VERSE_PROGS = [
  [[0, 'min'], [8, 'maj'], [3, 'maj'], [10, 'maj']], // i VI III VII
  [[0, 'min'], [8, 'maj'], [10, 'maj'], [0, 'min']], // i VI VII i
  [[0, 'min'], [5, 'min'], [8, 'maj'], [10, 'maj']], // i iv VI VII
  [[0, 'min'], [3, 'maj'], [8, 'maj'], [10, 'maj']], // i III VI VII
  [[0, 'min'], [0, 'min'], [8, 'maj'], [5, 'min']], // i i VI iv
];
const CHORUS_PROGS = [
  [[8, 'pow5'], [10, 'pow5'], [0, 'pow5'], [0, 'pow5']], // VI VII i i
  [[0, 'pow5'], [8, 'pow5'], [3, 'pow5'], [10, 'pow5']], // i VI III VII
  [[3, 'pow5'], [10, 'pow5'], [0, 'pow5'], [8, 'pow5']], // III VII i VI
  [[8, 'pow5'], [3, 'pow5'], [10, 'pow5'], [5, 'pow5']], // VI III VII iv
];
const BRIDGE_PROGS = [
  [[0, 'pow5'], [1, 'pow5'], [0, 'pow5'], [10, 'pow5']], // i ♭II i VII: the dark half step
  [[8, 'pow5'], [8, 'pow5'], [10, 'pow5'], [10, 'pow5']],
  [[0, 'pow5'], [0, 'pow5'], [5, 'pow5'], [6, 'pow5']], // i i iv ♭v
];

// 808-kit beats (16ths): the sparse intro, the hip-hop verse, the rock chorus, the half-time bridge.
const INTRO_BEATS = [
  { bd808: 'X.......X.......', ch808: 'x.x.x.x.x.x.x.x.' },
  { bd808: 'X.........X.....', ch808: '....x.......x...', rs808: '....x.......x...' },
  { ch808: 'x.x.x.x.x.x.x.x.', oh808: '..............x.' },
];
const VERSE_BEATS = [
  { bd808: 'X......X..X.....', sd808: '....X.......X...', ch808: 'x.x.x.x.x.x.x.xx', oh808: '..............x.' },
  { bd808: 'X.....X...X..X..', sd808: '....X.......X...', ch808: 'x.xxx.x.x.xxx.x.', rs808: '..x.........x...' },
  { bd808: 'X..X......X.....', sd808: '....X.......X..x', ch808: 'xxxxxxxxxxxxxxxx', oh808: '......x.........' },
];
const CHORUS_BEATS = [
  { bd808: 'X.X...X.X.X...X.', sd808: '....X.......X...', cp808: '....X.......X...', oh808: 'x.x.x.x.x.x.x.x.' },
  { bd808: 'X...X.X.X...X.X.', sd808: '....X.......X...', cp808: '....X.......X...', oh808: '..x...x...x...x.', ch808: 'x...x...x...x...' },
  { bd808: 'XX....X.XX....X.', sd808: '....X.......X...', cp808: '....X.......X...', oh808: 'x.x.x.x.x.x.x.x.' },
];
const BRIDGE_BEATS = [
  { bd808: 'X.........X.....', sd808: '........X.......', ch808: 'x.x.x.x.x.x.x.x.', lt808: '............XxXx' },
  { bd808: 'X.....X.........', sd808: '........X.......', oh808: 'x...x...x...x...', ht808: '..............XX' },
];

// The song forms (sections A intro, B verse, C chorus, D bridge), in bars.
const FORMS = [
  [['A', 4], ['B', 8], ['C', 8], ['B', 8], ['C', 8], ['D', 4], ['C', 8]],
  [['A', 4], ['B', 8], ['C', 8], ['D', 4], ['B', 8], ['C', 8]],
  [['A', 2], ['B', 8], ['C', 4], ['B', 8], ['C', 8], ['D', 8], ['C', 8]],
];

// Titles: two words, dark and broken.
const WORDS_A = ['Hollow', 'Static', 'Fractured', 'Silent', 'Shattered', 'Broken', 'Fading', 'Burned', 'Cold', 'Distant', 'Restless', 'Bitter'];
const WORDS_B = ['Signal', 'Machine', 'Ashes', 'Pressure', 'Reflection', 'Wires', 'Gravity', 'Noise', 'Promise', 'Shadows', 'Memory', 'Voices'];

/** A progression of 4 one-bar chords in the key (filling every slot, as the app keeps them). */
export function progression(prog, tonic) {
  const slots = prog.map(([deg, type]) => ({ root: (tonic + deg) % 12, type, beats: 4 }));
  return Array.from({ length: MAX_PROGRESSION }, (_, i) => ({ ...slots[i % slots.length] }));
}

/** The piano motif's sequencer steps (the chord's notes, an octave up and the fifth now and then). */
export function motifSteps(rng) {
  const offsets = [0, 12, 0, 7, 12, 0, -12, 7];
  const steps = Array.from({ length: MAX_SEQ_LENGTH }, (_, i) => ({
    offset: i === 0 ? 0 : pick(rng, offsets), volume: i % 2 === 0 ? 100 : 70 + Math.round(rng() * 20), on: true,
  }));
  return steps;
}

const SEND_NAMES = { s1: 'Syn1', s2: 'Syn2', s3: 'Syn3', s4: 'Syn4', s5: 'Syn5', drums: 'Drums', break: 'Break', bass: 'Bass', image: 'Image' };
/**
 * An effects section: every delay and reverb send ({s1: [delay, reverb], drums: […], …}, the rest
 * dry), the delay, and the automation (a Move through the section, delay Throws every so many bars).
 */
export function fxSection(sends, { delayTime = '1/8D', delayFeedback = 35, delayTone = 4500, reverbTone = 7000, auto = 'off', depth = 60, throwEvery = 0, throwWho = 'lead' } = {}) {
  const o = {};
  for (const [k, name] of Object.entries(SEND_NAMES)) {
    const [d, r] = sends[k] || [0, 0];
    o[`delaySend${name}`] = d;
    o[`reverbSend${name}`] = r;
  }
  return { ...o, delayTime, delayFeedback, delayTone, reverbTone, fxAuto: auto, fxDepth: depth, fxThrow: throwEvery, fxThrowWho: throwWho };
}

export const drumSlot = (preset, voices) => ({ preset: 'custom', rows: parsePattern(preset, voices), conds: {}, lens: {}, evolve: 0, fill: 0 });

/**
 * A new song: {name, summary, top (settings for the whole piece and section A), sections
 * ({module: {B: {…}, C: {…}, D: {…}}}), drumSlots ({B, C, D})}.
 */
export function nuMetalSong(rng = Math.random) {
  const tonic = pick(rng, KEYS);
  const bpm = pick(rng, TEMPOS);
  const verse = pick(rng, VERSE_PROGS);
  const chorus = pick(rng, CHORUS_PROGS);
  const bridge = pick(rng, BRIDGE_PROGS);
  const form = pick(rng, FORMS);
  const name = `${pick(rng, WORDS_A)} ${pick(rng, WORDS_B)}`;
  const voices = KITS['808'].voices;

  // The sounds (the same all song): Synth 1 a felt-dark FM piano for the motif, Synth 2 a Prodigy
  // bass, Synth 3 an analog string pad, Synth 4 an OB wall chugging an octave down, Synth 5 the MS-20
  // screaming the chorus lead.
  const synths = {
    s1Engine: 'ep', s1Level: 80, s1FmBright: 30, s1FmBell: 35, s1FmDecay: 3500, s1ChorusMix: 15,
    s2Engine: 'prodigy', s2Level: 95, s2ProdWave1: 1, s2ProdWave2: 2, s2ProdInterval: 12, s2ProdFine: 4, s2ProdMix: 40, s2ProdSync: false,
    s2ProdCutoff: 520, s2ProdEmphasis: 30, s2ProdContour: 55, s2ProdAttack: 2, s2ProdFDecay: 220, s2ProdFSustain: 20,
    s2ProdDecay: 400, s2ProdSustain: 80, s2ProdRelease: 70, s2ProdGlide: 0, s2ChorusMix: 0,
    s3Engine: 'analog', s3Level: 55, s3PolyOct: 0, s3AWave1: 'sawtooth', s3AWave2: 'sawtooth', s3ABlend: 50, s3ADetune: 14, s3ACutoff: 1100, s3ARes: 0,
    s3AAttack: 350, s3ADecay: 1500, s3ASustain: 85, s3ARelease: 900, s3AEnv: 12, s3AFAttack: 300, s3AFDecay: 1200, s3AFSustain: 40, s3AFRelease: 900, s3ChorusMix: 60,
    s4Engine: 'ob', s4Level: 100, s4PolyOct: -1, s4ObAttack: 2, s4ObDecay: 350, s4ObSustain: 75, s4ObRelease: 60, s4ObDetune: 14, s4ObPan: 60,
    s4ObPoles: 4, s4ObCutoff: 1500, s4ObRes: 30, s4ObBrass: 70, s4ObTrack: 50, s4ObSwell: 4, s4ObFDecay: 220, s4ObFSustain: 45, s4ChorusMix: 0,
    s5Engine: 'ms20', s5Level: 70, s5MsDrive: 90, s5MsLp: 2600, s5MsLpPeak: 45, s5MsHp: 180, s5MsHpPeak: 25, s5MsEnv: 55, s5MsFilter: 'early',
    s5MsAttack: 4, s5MsDecay: 500, s5MsSustain: 80, s5MsRelease: 160, s5MsGlide: 35, s5MsVib: 18, s5MsVibDelay: 250, s5ChorusMix: 0,
  };

  // Section A (the intro), set on the piece itself.
  const top = {
    ...synths,
    bpm, swing: 0, humanize: 12,
    drumOn: true, drumKit: '808', drumLevel: 85, drumSlot: 'A', drumKitStore: {}, drumMuted: {}, drumEvolve: 0, drumFillEvery: 0,
    ...(() => { const s = drumSlot(pick(rng, INTRO_BEATS), voices); return { drumPreset: s.preset, drumRows: s.rows, drumConds: {}, drumLens: {} }; })(),
    progOn: true, progLength: 4, progBars: 4, progOctave: 3, progRhythm: 'straight', progRepeats: 'off', progFill: 'off', progModEvery: 0,
    progVoicing: 'smooth', progRevoice: false, progSong: name, progStyle: 'Rock', progression: progression(verse, tonic),
    chordOn: true, chordLevel: 50, chordOctave: 0, chordGate: 55, chordKeys: true, chordSub: 'off',
    chordMode: 'pad', chordSynths: [3], chordRate: '1/8', chordSteps: 8, chordHits: 8, chordRotate: 0, chordReichProcess: 'off', chordSyncopate: false,
    arpOn: true, arpLevel: 85, arpSynths: [1], mode: 'updown', rate: '1/8', octaves: 2, gate: 70, length: 4, steps: motifSteps(rng), reichProcess: 'off',
    osc2On: false, osc2Mode: 'line', osc2BassStyle: 'roots', osc2BassRate: '1/8', osc2BassInv: false, osc2Level: 90, line2Synth: 2,
    monoOn: false, breakOn: false, scoreOn: false, imgOn: false, mmOn: false,
    // The effects: the piano washed in the intro, thrown into the delay in the verse, the bridge swelling.
    ...fxSection({ s1: [30, 45], s3: [0, 40], drums: [0, 12] }, { auto: 'wash', depth: 50 }),
    delayPingPong: true, reverbSize: 2400, reverbCharacter: 'normal', fxArr: false,
    songOn: true, songAll: true, songChain: form.flatMap(([s, bars]) => Array(bars).fill(s)),
    sectionSlot: {}, sectionStore: {},
  };

  // B verse, C chorus, D bridge: only what changes.
  const sections = {
    effects: {
      B: fxSection({ s1: [20, 30], s3: [0, 30], drums: [0, 10] }, { throwEvery: 4, throwWho: 'lead' }),
      C: fxSection({ s3: [0, 35], s4: [0, 25], s5: [25, 30], drums: [0, 15] }, { throwEvery: 8, throwWho: 'lead' }),
      D: fxSection({ s1: [35, 50], s4: [0, 30], drums: [10, 20] }, { auto: 'swell', depth: 80 }),
    },
    prog: {
      B: { progression: progression(verse, tonic), progLength: 4, progBars: 4 },
      C: { progression: progression(chorus, tonic), progLength: 4, progBars: 4 },
      D: { progression: progression(bridge, tonic), progLength: 4, progBars: 4 },
    },
    chords: {
      B: { chordMode: 'pad', chordSynths: [3] },
      C: { chordMode: 'rhythm', chordSynths: [3, 4], chordRate: '1/8', chordSteps: 8, chordHits: 8, chordRotate: 0 },
      D: { chordMode: 'rhythm', chordSynths: [4], chordRate: '1/4', chordSteps: 4, chordHits: pick(rng, [1, 2]), chordRotate: 0 },
    },
    arp: {
      B: { arpOn: true, arpSynths: [1], mode: pick(rng, ['updown', 'up', 'order']), rate: '1/8', octaves: 2, gate: 70 },
      C: { arpOn: true, arpSynths: [5], mode: pick(rng, ['updown', 'random', 'up']), rate: pick(rng, ['1/4', '1/8']), octaves: 2, gate: 85 },
      D: { arpOn: true, arpSynths: [1], mode: 'down', rate: '1/4', octaves: 1, gate: 90 },
    },
    seq: {
      B: { steps: motifSteps(rng), length: 4 },
      C: { steps: motifSteps(rng), length: pick(rng, [3, 4]) },
      D: { steps: motifSteps(rng), length: 2 },
    },
    osc2: {
      B: { osc2On: true, osc2Mode: 'line', osc2BassStyle: 'roots', osc2BassRate: '1/4', line2Synth: 2 },
      C: { osc2On: true, osc2Mode: 'line', osc2BassStyle: 'roots', osc2BassRate: '1/8', line2Synth: 2 },
      D: { osc2On: true, osc2Mode: 'line', osc2BassStyle: 'roots', osc2BassRate: '1/2', line2Synth: 2 },
    },
  };
  const drumSlots = {
    B: drumSlot(pick(rng, VERSE_BEATS), voices),
    C: { ...drumSlot(pick(rng, CHORUS_BEATS), voices), evolve: 15 },
    D: drumSlot(pick(rng, BRIDGE_BEATS), voices),
  };
  const summary = `${KEY_NAMES[tonic]} minor, ${bpm} BPM: ${form.map(([s, b]) => `${{ A: 'Intro', B: 'Verse', C: 'Chorus', D: 'Bridge' }[s]} ${b}`).join(' · ')}`;
  return { name, summary, top, sections, drumSlots };
}

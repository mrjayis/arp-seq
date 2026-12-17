// "2 Live Crew" button: a new track each press in the style of late-80s Miami bass (the style's
// tools, not their records, and instrumental): a fast 808 beat with rapid hi-hats, claps, cowbell
// and tom rolls; a booming sub bass that slides, in the syncopated 3-3-2 bounce; short brassy
// stabs; a zappy 16th-note synth line on the hook; 125–135 BPM, minor and modal, one or two chords
// riding for bars. Generated fresh each time: key, tempo, chords, beats and form.

import { KITS } from './percussion.js?v=486';
import { pick, KEY_NAMES, progression, drumSlot, fxSection } from './nustyle.js?v=486';

const KEYS = [0, 2, 3, 5, 7, 10]; // C, D, E♭, F, G, B♭ minor: deep for the sub
const TEMPOS = [125, 126, 128, 130, 132, 135];

const VERSE_PROGS = [
  [[0, 'min'], [0, 'min'], [0, 'min'], [0, 'min']], // one chord riding
  [[0, 'min7'], [0, 'min7'], [10, 'maj'], [10, 'maj']], // i – ♭VII
  [[0, 'min'], [0, 'min'], [5, 'min'], [0, 'min']], // i – iv – i
];
const HOOK_PROGS = [
  [[0, 'min7'], [5, 'min7'], [0, 'min7'], [10, 'dom7']], // i7 iv7 i7 ♭VII7
  [[0, 'min'], [8, 'maj'], [10, 'maj'], [0, 'min']], // i ♭VI ♭VII i
  [[0, 'min7'], [3, 'maj'], [10, 'maj'], [5, 'min7']],
];
const BREAK_PROGS = [
  [[8, 'maj'], [10, 'maj'], [0, 'min'], [0, 'min']],
  [[5, 'min7'], [5, 'min7'], [10, 'dom7'], [10, 'dom7']],
];

// 808 beats (16ths): the booming kick in the 3-3-2, the clap on 2 and 4, hats in 16ths, the cowbell.
const INTRO_BEATS = [
  { bd808: 'X...............', ch808: 'xxxxxxxxxxxxxxxx', cp808: '............X...' },
  { ch808: 'xXxXxXxXxXxXxXxX', cb808: '..x...x...x.x...', ht808: '............XXXX' },
];
const VERSE_BEATS = [
  { bd808: 'X..X..X...X..X..', sd808: '....X.......X...', cp808: '....X.......X...', ch808: 'xxxxxxxxxxxxxxxx', cb808: '..x...x...x.x...' },
  { bd808: 'X..X..X.X..X..X.', cp808: '....X.......X...', ch808: 'xXxxxXxxxXxxxXxx', oh808: '..............x.', rs808: '.x.....x.....x..' },
  { bd808: 'X..X...XX..X....', sd808: '....X.......X...', cp808: '....X.......X..x', ch808: 'xxxxxxxxxxxxxxxx', cb808: 'x.x...x...x...x.' },
];
const HOOK_BEATS = [
  { bd808: 'X..X..X.X..X..X.', sd808: '....X.......X...', cp808: '....X.......X...', ch808: 'xXxXxXxXxXxXxXxX', oh808: '..x...x...x...x.', cb808: '..x.....x.x.....' },
  { bd808: 'X..X..X...X..XX.', sd808: '....X.......X...', cp808: '....X..x....X...', ch808: 'xxxxxxxxxxxxxxxx', cb808: '..x...x...x.x...', lt808: '..............XX' },
];
const BREAK_BEATS = [
  { bd808: 'X.......X.......', cp808: '....X.......XXXX', lt808: 'X.x.X.x.........', ht808: '........X.x.X.x.' },
  { bd808: 'X..X..X.........', ch808: 'xxxxxxxxxxxxxxxx', ht808: '............XXXX', lt808: '........XXXX....' },
];

const FORMS = [
  [['A', 4], ['B', 8], ['C', 8], ['B', 8], ['C', 8], ['D', 4], ['C', 8]],
  [['A', 2], ['B', 8], ['C', 8], ['D', 4], ['C', 16]],
  [['A', 4], ['C', 8], ['B', 8], ['C', 8], ['D', 8], ['C', 8]],
];

const WORDS_A = ['Neon', 'Booming', 'Rolling', 'Electric', 'Turbo', 'Deep', 'Heavy', 'Midnight', 'Hot', 'Coastline', 'Chrome', 'Sonic'];
const WORDS_B = ['Rattle', 'Rumble', 'Quake', 'Machine', 'Drop', 'Thunder', 'Bounce', 'Freestyle', 'Shake', 'Boom', 'Riot', 'Cruise'];

/** A new track, in the shape nuMetalSong gives: {name, summary, top, sections, drumSlots}. */
export function miamiBassSong(rng = Math.random) {
  const tonic = pick(rng, KEYS);
  const bpm = pick(rng, TEMPOS);
  const verse = pick(rng, VERSE_PROGS);
  const hook = pick(rng, HOOK_PROGS);
  const brk = pick(rng, BREAK_PROGS);
  const form = pick(rng, FORMS);
  const name = `${pick(rng, WORDS_A)} ${pick(rng, WORDS_B)}`;
  const voices = KITS['808'].voices;

  // The sounds: Synth 1 a zappy West-coast for the hook line, Synth 2 the Prodigy as a sliding sub
  // boom (a triangle and a square, the filter low, a long decay, glide), Synth 4 the OB as short
  // brassy stabs, Synth 3 and 5 kept quiet.
  const synths = {
    s1Engine: 'west', s1Level: 70, s1Wave: 'square', s1Shape: 80, s1Timbre: 35, s1Lpg: 'combo', s1Cutoff: 3200, s1Res: 6, s1Attack: 2, s1Release: 40, s1Detune: 0, s1ChorusMix: 20,
    s2Engine: 'prodigy', s2Level: 100, s2ProdWave1: 0, s2ProdWave2: 2, s2ProdInterval: 12, s2ProdFine: 0, s2ProdMix: 25, s2ProdSync: false,
    s2ProdCutoff: 260, s2ProdEmphasis: 15, s2ProdContour: 30, s2ProdAttack: 1, s2ProdFDecay: 400, s2ProdFSustain: 30,
    s2ProdDecay: 1600, s2ProdSustain: 55, s2ProdRelease: 220, s2ProdGlide: 45, s2ChorusMix: 0,
    s3Engine: 'analog', s3Level: 40, s3PolyOct: 0,
    s4Engine: 'ob', s4Level: 90, s4PolyOct: 0, s4ObAttack: 2, s4ObDecay: 160, s4ObSustain: 0, s4ObRelease: 90, s4ObDetune: 16, s4ObPan: 50,
    s4ObPoles: 2, s4ObCutoff: 2600, s4ObRes: 20, s4ObBrass: 75, s4ObTrack: 50, s4ObSwell: 3, s4ObFDecay: 150, s4ObFSustain: 20, s4ChorusMix: 0,
    s5Engine: 'ms20', s5Level: 50,
  };

  const top = {
    ...synths,
    bpm, swing: 0, humanize: 5,
    drumOn: true, drumKit: '808', drumLevel: 90, drumSlot: 'A', drumKitStore: {}, drumMuted: {}, drumEvolve: 0, drumFillEvery: 0,
    ...(() => { const s = drumSlot(pick(rng, INTRO_BEATS), voices); return { drumPreset: s.preset, drumRows: s.rows, drumConds: {}, drumLens: {} }; })(),
    progOn: true, progLength: 4, progBars: 4, progOctave: 3, progRhythm: 'straight', progRepeats: 'off', progFill: 'off', progModEvery: 0,
    progVoicing: 'smooth', progRevoice: false, progSong: name, progStyle: 'Miami bass', progression: progression(verse, tonic),
    chordOn: true, chordLevel: 45, chordOctave: 0, chordGate: 40, chordKeys: true, chordSub: 'off',
    chordMode: 'rhythm', chordSynths: [4], chordRate: '1/16', chordSteps: 16, chordHits: 1, chordRotate: 0, chordReichProcess: 'off', chordSyncopate: false,
    arpOn: false, arpLevel: 75, arpSynths: [1], mode: 'updown', rate: '1/16', octaves: 2, gate: 45,
    osc2On: true, osc2Mode: 'line', osc2BassStyle: 'bossa', osc2BassRate: 'auto', osc2BassInv: false, osc2Level: 100, osc2Transpose: -12, line2Synth: 2,
    monoOn: false, breakOn: false, scoreOn: false, imgOn: false, mmOn: false,
    // The effects: the beat thrown into the delay every 2 bars in the intro and every 4 in the verse,
    // the stabs on the hook, a swell through the break; the sub always dry.
    ...fxSection({ drums: [25, 10], s4: [20, 15] }, { auto: 'breathe', depth: 60, throwEvery: 2, throwWho: 'drums' }),
    delayPingPong: true, reverbSize: 1800, reverbCharacter: 'bright', fxArr: false,
    songOn: true, songAll: true, songChain: form.flatMap(([s, bars]) => Array(bars).fill(s)),
    sectionSlot: {}, sectionStore: {},
  };

  const sections = {
    effects: {
      B: fxSection({ drums: [0, 8], s4: [15, 15] }, { throwEvery: 4, throwWho: 'drums' }),
      C: fxSection({ s1: [30, 15], s4: [15, 20], drums: [0, 8] }, { throwEvery: 4, throwWho: 'chords' }),
      D: fxSection({ drums: [20, 15], s4: [0, 25], s1: [30, 20] }, { auto: 'swell', depth: 90 }),
    },
    prog: {
      B: { progression: progression(verse, tonic), progLength: 4, progBars: 4 },
      C: { progression: progression(hook, tonic), progLength: 4, progBars: 4 },
      D: { progression: progression(brk, tonic), progLength: 4, progBars: 4 },
    },
    // Stabs: a few on the off-beats in the verse, more on the hook, held hits in the break.
    chords: {
      B: { chordMode: 'rhythm', chordSynths: [4], chordRate: '1/16', chordSteps: 16, chordHits: pick(rng, [2, 3]), chordRotate: pick(rng, [2, 3]) },
      C: { chordMode: 'rhythm', chordSynths: [4], chordRate: '1/16', chordSteps: 16, chordHits: pick(rng, [5, 6]), chordRotate: pick(rng, [1, 3]) },
      D: { chordMode: 'rhythm', chordSynths: [4], chordRate: '1/4', chordSteps: 4, chordHits: 2, chordRotate: 0 },
    },
    arp: {
      B: { arpOn: false },
      C: { arpOn: true, arpSynths: [1], mode: pick(rng, ['updown', 'up', 'random']), rate: '1/16', octaves: 2, gate: 45 },
      D: { arpOn: true, arpSynths: [1], mode: 'random', rate: '1/8', octaves: 2, gate: 50 },
    },
    osc2: {
      B: { osc2On: true, osc2Mode: 'line', osc2BassStyle: 'bossa', osc2BassRate: 'auto', osc2Transpose: -12, line2Synth: 2 },
      C: { osc2On: true, osc2Mode: 'line', osc2BassStyle: 'bossa', osc2BassRate: 'auto', osc2Transpose: -12, line2Synth: 2 },
      D: { osc2On: true, osc2Mode: 'line', osc2BassStyle: 'roots', osc2BassRate: '1/2', osc2Transpose: -12, line2Synth: 2 },
    },
  };
  const drumSlots = {
    B: drumSlot(pick(rng, VERSE_BEATS), voices),
    C: { ...drumSlot(pick(rng, HOOK_BEATS), voices), evolve: 20 },
    D: drumSlot(pick(rng, BREAK_BEATS), voices),
  };
  const summary = `${KEY_NAMES[tonic]} minor, ${bpm} BPM: ${form.map(([s, b]) => `${{ A: 'Intro', B: 'Verse', C: 'Hook', D: 'Break' }[s]} ${b}`).join(' · ')}`;
  return { name, summary, top, sections, drumSlots };
}

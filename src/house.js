// "90s House" button: a new track each press in the style of early-90s house (the style's tools,
// not anyone's records, and instrumental): four on the floor with the clap on 2 and 4, open hats
// on the off-beats and a shaker; the house organ stabbing syncopated minor 7ths and 9ths, a bright
// FM piano joining on the hook; a pumping bass on the roots; 120–126 BPM with a little shuffle.
// Generated fresh each time: key, tempo, chords, stabs, beats and form.

import { KITS } from './percussion.js?v=503';
import { pick, KEY_NAMES, progression, drumSlot, fxSection } from './nustyle.js?v=503';
import { MAX_SEQ_LENGTH } from './core.js?v=503';

const KEYS = [0, 2, 4, 5, 7, 9, 10]; // C, D, E, F, G, A, B♭ minor
const TEMPOS = [120, 121, 122, 123, 124, 125, 126];

// Two-chord vamps and four-chord turns, minor and Dorian, all sevenths and ninths.
const VERSE_PROGS = [
  [[0, 'min9'], [0, 'min9'], [5, 'min9'], [5, 'min9']], // i9 – iv9
  [[0, 'min7'], [0, 'min7'], [10, 'maj7'], [10, 'maj7']], // i7 – ♭VIImaj7
  [[0, 'min9'], [5, 'dom9'], [0, 'min9'], [5, 'dom9']], // Dorian: i9 – IV9
  [[0, 'min11'], [0, 'min11'], [3, 'maj9'], [3, 'maj9']], // i11 – ♭IIImaj9
];
const HOOK_PROGS = [
  [[0, 'min9'], [10, 'maj7'], [8, 'maj7'], [10, 'dom9']], // i9 ♭VII ♭VI ♭VII9
  [[0, 'min7'], [5, 'min7'], [10, 'dom9'], [3, 'maj7']], // i7 iv7 ♭VII9 ♭IIImaj7
  [[5, 'min9'], [10, 'dom9'], [3, 'maj9'], [8, 'maj7']], // iv ♭VII ♭III ♭VI: round the circle
  [[0, 'min9'], [3, 'maj7'], [5, 'min9'], [7, 'min7']], // i ♭III iv v
];
const BREAK_PROGS = [
  [[8, 'maj7'], [8, 'maj7'], [10, 'dom9'], [10, 'dom9']],
  [[3, 'maj9'], [3, 'maj9'], [5, 'min9'], [5, 'min9']],
];

// The beats (16ths): the kick on every beat, the clap on 2 and 4, the open hat on the off-beats.
const FLOOR = { bd808: 'X...X...X...X...', cp808: '....X.......X...', oh808: '..x...x...x...x.' };
const INTRO_BEATS = [
  { bd808: 'X...X...X...X...', ch808: 'x.x.x.x.x.x.x.x.' },
  { bd808: 'X...X...X...X...', ma808: 'x.xxx.xxx.xxx.xx' },
];
const VERSE_BEATS = [
  { ...FLOOR, ma808: 'x.xxx.xxx.xxx.xx' },
  { ...FLOOR, ch808: 'xxx.xxx.xxx.xxx.' },
  { ...FLOOR, ma808: 'x.x.x.x.x.x.x.x.', rs808: '.......x.......x' },
];
const HOOK_BEATS = [
  { ...FLOOR, ma808: 'x.xxx.xxx.xxx.xx', hc808: '...x..x....x..x.', mc808: 'x.......x.x.....' },
  { ...FLOOR, ch808: 'xxx.xxx.xxx.xxx.', cb808: '...x.......x..x.', lc808: 'x.....x...x.....' },
  { ...FLOOR, ma808: 'xxxxxxxxxxxxxxxx', hc808: '..x..x....x..x..', cy808: 'x...............' },
];
const BREAK_BEATS = [
  { ma808: 'x.xxx.xxx.xxx.xx', oh808: '..x...x...x...x.' },
  { cp808: '....X.......X...', hc808: '...x..x....x..x.', mc808: 'x.......x.x.....' },
];

// The organ's stabs, as Euclidean hits over a bar of 16ths: a few (and where they fall) per section,
// each held a dotted 8th (Gate 300%) unless the next one comes sooner.
const VERSE_STABS = [[3, 16, 2], [4, 16, 3], [5, 16, 1]];
const HOOK_STABS = [[5, 16, 2], [6, 16, 1], [7, 16, 3]];

const FORMS = [
  [['A', 8], ['B', 16], ['C', 16], ['D', 8], ['C', 16]],
  [['A', 4], ['B', 8], ['C', 16], ['B', 8], ['D', 8], ['C', 16]],
  [['A', 8], ['C', 8], ['B', 16], ['D', 8], ['C', 16]],
];

const WORDS_A = ['Deep', 'Warehouse', 'Garage', 'Sunrise', 'Basement', 'Soulful', 'Velvet', 'Ecstatic', 'Strobe', 'Midnight', 'Paradise', 'Hands Up'];
const WORDS_B = ['Groove', 'Feeling', 'Organ', 'Freedom', 'Jack', 'Shelter', 'Movement', 'Rhythm', 'Underground', 'Love', 'Session', 'Vibe'];

/** A piano riff for the sequencer: chord notes and octaves, every off-beat 8th leaning in. */
function pianoSteps(rng) {
  const offsets = [0, 12, 7, 0, 12, 0, 19, 12];
  return Array.from({ length: MAX_SEQ_LENGTH }, (_, i) => ({
    offset: i === 0 ? 0 : pick(rng, offsets), volume: i % 2 ? 100 : 75, on: i % 4 !== 2 || rng() > 0.4,
  }));
}

/** A new track, in the shape nuMetalSong gives: {name, summary, top, sections, drumSlots}. */
export function houseSong(rng = Math.random) {
  const tonic = pick(rng, KEYS);
  const bpm = pick(rng, TEMPOS);
  const verse = pick(rng, VERSE_PROGS);
  const hook = pick(rng, HOOK_PROGS);
  const brk = pick(rng, BREAK_PROGS);
  const form = pick(rng, FORMS);
  const name = `${pick(rng, WORDS_A)} ${pick(rng, WORDS_B)}`;
  const voices = KITS['808'].voices;
  const [vh, vs, vr] = pick(rng, VERSE_STABS);
  const [hh, hs, hr] = pick(rng, HOOK_STABS);

  // The sounds: Synth 4 the 90s house organ (all bite and click, straight in, out fast), Synth 3 a
  // bright FM piano for the hook's chords and Synth 1 for its riff, Synth 2 the Prodigy as a short,
  // punchy bass (a saw and a square, the filter snapping shut).
  const synths = {
    s1Engine: 'ep', s1Level: 60, s1PolyOct: 1, s1FmBright: 55, s1FmBell: 20, s1FmDecay: 1800, s1ChorusMix: 35, s1VelSens: 50,
    s2Engine: 'prodigy', s2Level: 92, s2ProdWave1: 1, s2ProdWave2: 2, s2ProdInterval: 0, s2ProdFine: 4, s2ProdMix: 40, s2ProdSync: false,
    s2ProdCutoff: 520, s2ProdEmphasis: 30, s2ProdContour: 45, s2ProdAttack: 1, s2ProdFDecay: 220, s2ProdFSustain: 15,
    s2ProdDecay: 380, s2ProdSustain: 45, s2ProdRelease: 70, s2ProdGlide: 0, s2ChorusMix: 0,
    s3Engine: 'ep', s3Level: 50, s3PolyOct: 0, s3FmBright: 50, s3FmBell: 15, s3FmDecay: 2200, s3ChorusMix: 45,
    s4Engine: 'organ', s4Level: 80, s4PolyOct: 0, s4FmBright: 65, s4OrgBite: pick(rng, [60, 70, 80]), s4OrgClick: 55,
    s4OrgAttack: 3, s4OrgDecay: 600, s4OrgSustain: 85, s4OrgRelease: 120, s4ChorusMix: 25,
    s5Engine: 'ms20', s5Level: 40,
  };

  const top = {
    ...synths,
    bpm, swing: pick(rng, [10, 15, 20]), humanize: 10,
    drumOn: true, drumKit: '808', drumLevel: 85, drumSlot: 'A', drumKitStore: {}, drumMuted: {}, drumEvolve: 0, drumFillEvery: 0,
    ...(() => { const s = drumSlot(pick(rng, INTRO_BEATS), voices); return { drumPreset: s.preset, drumRows: s.rows, drumConds: {}, drumLens: {} }; })(),
    progOn: true, progLength: 4, progBars: 4, progOctave: 3, progRhythm: 'straight', progRepeats: 'off', progFill: 'off', progModEvery: 0,
    progVoicing: 'smooth', progRevoice: false, progSong: name, progStyle: 'House', progression: progression(verse, tonic),
    // The intro: drums and bass, the organ only hinting (one stab a bar).
    chordOn: true, chordLevel: 55, chordOctave: 0, chordGate: 300, chordKeys: true, chordSub: 'off', // (Gate 300%: a dotted 8th each, cut short by a stab right after)
    chordMode: 'rhythm', chordSynths: [4], chordRate: '1/16', chordSteps: 16, chordHits: 1, chordRotate: 6, chordReichProcess: 'off', chordSyncopate: false,
    arpOn: false, arpLevel: 60, arpSynths: [1], mode: 'up', rate: '1/8', octaves: 1, gate: 60, length: 8, steps: pianoSteps(rng), reichProcess: 'off',
    osc2On: true, osc2Mode: 'line', osc2BassStyle: 'roots', osc2BassRate: '1/8', osc2BassInv: false, osc2Level: 100, osc2Transpose: -12, line2Synth: 2,
    monoOn: false, breakOn: false, scoreOn: false, imgOn: false, mmOn: false,
    ...fxSection({ s4: [10, 25], drums: [0, 8] }, { delayTime: '1/8D', auto: 'swell', depth: 50, throwEvery: 4, throwWho: 'chords' }),
    delayPingPong: true, reverbSize: 2200, reverbCharacter: 'bright', fxArr: false,
    songOn: true, songAll: true, songChain: form.flatMap(([s, bars]) => Array(bars).fill(s)),
    sectionSlot: {}, sectionStore: {},
  };

  const sections = {
    prog: {
      B: { progression: progression(verse, tonic), progLength: 4, progBars: 4 },
      C: { progression: progression(hook, tonic), progLength: 4, progBars: 4 },
      D: { progression: progression(brk, tonic), progLength: 4, progBars: 4 },
    },
    // The organ stabbing syncopated 16ths; the piano joins it on the hook; the break holds the chords.
    chords: {
      B: { chordMode: 'rhythm', chordSynths: [4], chordRate: '1/16', chordSteps: vs, chordHits: vh, chordRotate: vr },
      C: { chordMode: 'rhythm', chordSynths: [4, 3], chordRate: '1/16', chordSteps: hs, chordHits: hh, chordRotate: hr },
      D: { chordMode: 'pad', chordSynths: [3] },
    },
    // A piano riff on the hook, in 8ths; a sparser one through the break.
    arp: {
      B: { arpOn: false },
      C: { arpOn: true, arpSynths: [1], mode: pick(rng, ['up', 'updown', 'random']), rate: '1/8', octaves: 2, gate: 55 },
      D: { arpOn: true, arpSynths: [1], mode: 'up', rate: '1/4', octaves: 2, gate: 70 },
    },
    // The bass: pumping 8ths on the roots, a dotted push on the hook, held roots in the break.
    osc2: {
      B: { osc2On: true, osc2Mode: 'line', osc2BassStyle: 'roots', osc2BassRate: '1/8', osc2Transpose: -12, line2Synth: 2 },
      C: { osc2On: true, osc2Mode: 'line', osc2BassStyle: 'roots', osc2BassRate: pick(rng, ['1/8', '1/8D']), osc2Transpose: -12, line2Synth: 2 },
      D: { osc2On: true, osc2Mode: 'line', osc2BassStyle: 'roots', osc2BassRate: '1/2', osc2Transpose: -12, line2Synth: 2 },
    },
    effects: {
      B: fxSection({ s4: [10, 20], drums: [0, 6] }, { delayTime: '1/8D', throwEvery: 8, throwWho: 'chords' }),
      C: fxSection({ s4: [15, 22], s3: [10, 25], s1: [25, 25], drums: [0, 8] }, { delayTime: '1/8D', auto: 'breathe', depth: 40, throwEvery: 4, throwWho: 'chords' }),
      D: fxSection({ s3: [15, 45], s1: [35, 40], drums: [20, 25] }, { delayTime: '1/4D', auto: 'wash', depth: 70 }),
    },
  };
  const drumSlots = {
    B: drumSlot(pick(rng, VERSE_BEATS), voices),
    C: { ...drumSlot(pick(rng, HOOK_BEATS), voices), evolve: 15 },
    D: drumSlot(pick(rng, BREAK_BEATS), voices),
  };
  const summary = `${KEY_NAMES[tonic]} minor, ${bpm} BPM: ${form.map(([s, b]) => `${{ A: 'Intro', B: 'Verse', C: 'Hook', D: 'Break' }[s]} ${b}`).join(' · ')}`;
  return { name, summary, top, sections, drumSlots };
}

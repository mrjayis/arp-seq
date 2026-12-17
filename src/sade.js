// "Sade" button: a new song each press in the style of Sade's smooth soul and quiet storm (the
// style's tools, not their songs): two-chord minor 9th vamps and major 7ths, a Rhodes-style piano
// comping laid back with the pushes, a soft pad, a round bass, a Linn beat with a shaker, and a
// breathy sax-like lead improvising over the changes; 84–100 BPM, a little swing. Generated fresh
// each time: the key, the tempo, the progressions, the beats and the form.

import { KITS } from './percussion.js?v=510';
import { pick, KEY_NAMES, progression, drumSlot, fxSection } from './nustyle.js?v=510';

const KEYS = [1, 4, 5, 6, 9, 10]; // C♯, E, F, F♯, A, B♭ minor
const TEMPOS = [84, 87, 90, 92, 94, 96, 98, 100];

// Progressions as [degree above the minor tonic, quality]: the Dorian vamp, the ♭VI–♭VII lift,
// a ii–V into the relative major and back.
const VERSE_PROGS = [
  [[0, 'min9'], [5, 'dom9'], [0, 'min9'], [5, 'dom9']], // i9 – IV9: the Dorian vamp
  [[0, 'min9'], [5, 'min9'], [0, 'min9'], [5, 'min9']], // i9 – iv9
  [[0, 'min9'], [8, 'maj7'], [0, 'min9'], [8, 'maj7']], // i9 – ♭VImaj7
  [[0, 'min11'], [10, 'dom7sus4'], [0, 'min11'], [10, 'dom7sus4']], // i11 – ♭VII7sus
];
const CHORUS_PROGS = [
  [[8, 'maj9'], [10, 'dom7sus4'], [0, 'min9'], [0, 'min9']], // ♭VImaj9 ♭VII7sus i9
  [[5, 'min9'], [10, 'dom9'], [3, 'maj7'], [8, 'maj7']], // iv9 ♭VII9 ♭IIImaj7 ♭VImaj7: ii–V–I and on
  [[3, 'maj9'], [8, 'maj7'], [5, 'min9'], [7, 'min7']], // ♭IIImaj9 ♭VImaj7 iv9 v7
  [[8, 'maj7'], [7, 'min7'], [5, 'min9'], [0, 'min9']], // ♭VImaj7 v7 iv9 i9: stepping down
];
const BRIDGE_PROGS = [
  [[1, 'maj7'], [0, 'min9'], [1, 'maj7'], [0, 'min9']], // ♭IImaj7 – i9: the Phrygian shimmer
  [[8, 'maj9'], [8, 'maj9'], [1, 'maj7'], [1, 'maj7']],
  [[10, 'min7'], [3, 'dom9'], [8, 'maj9'], [7, 'dom7sus4']], // into ♭VI, then the turn back
];

// Linn-kit beats (16ths): soft, laid back, a shaker (cabasa) running through.
const INTRO_BEATS = [
  { chLinn: 'x.x.x.x.x.x.x.x.', cabasa: 'x.x.x.x.x.x.x.x.' },
  { bdLinn: 'X.........X.....', cabasa: 'xxxxxxxxxxxxxxxx' },
];
const VERSE_BEATS = [
  { bdLinn: 'X......X..X.....', sdLinn: '....x.......x...', chLinn: 'x.x.x.x.x.x.x.x.', cabasa: 'xxxxxxxxxxxxxxxx' },
  { bdLinn: 'X.........X..x..', sdLinn: '....x.......x...', chLinn: 'x.xxx.x.x.xxx.x.', cabasa: 'x.x.x.x.x.x.x.x.' },
  { bdLinn: 'X.....X...X.....', sdLinn: '....x.......x...', chLinn: 'x.x.x.x.x.x.x.x.', cabasa: 'xxxxxxxxxxxxxxxx', tamb: '..............x.' },
];
const CHORUS_BEATS = [
  { bdLinn: 'X......X..X.....', sdLinn: '....X.......X...', chLinn: 'x.x.x.x.x.x.x.x.', cabasa: 'xxxxxxxxxxxxxxxx', tamb: '....x.......x...' },
  { bdLinn: 'X.....X...X..X..', sdLinn: '....X.......X...', chLinn: 'x.x.x.x.x.x.x.x.', ohLinn: '..............x.', cabasa: 'xxxxxxxxxxxxxxxx' },
];
const BRIDGE_BEATS = [
  { bdLinn: 'X.......X.......', sdLinn: '....x.......x..x', cabasa: 'x.x.x.x.x.x.x.x.' },
  { bdLinn: 'X.........X.....', sdLinn: '........x.......', chLinn: 'x.x.x.x.x.x.x.x.', cabasa: 'xxxxxxxxxxxxxxxx' },
];

const FORMS = [
  [['A', 4], ['B', 8], ['C', 8], ['B', 8], ['C', 8], ['D', 8], ['C', 8]],
  [['A', 8], ['B', 8], ['C', 8], ['D', 4], ['C', 8]],
  [['A', 4], ['B', 16], ['C', 8], ['D', 8], ['C', 16]],
];

const WORDS_A = ['Velvet', 'Midnight', 'Golden', 'Quiet', 'Silver', 'Tender', 'Slow', 'Distant', 'Amber', 'Gentle', 'Warm', 'Silk'];
const WORDS_B = ['Promise', 'Hour', 'Shoreline', 'Devotion', 'Rain', 'Embrace', 'Horizon', 'Whisper', 'Longing', 'Harbour', 'Ember', 'Tide'];

/** A new song, in the shape nuMetalSong gives: {name, summary, top, sections, drumSlots}. */
export function sadeSong(rng = Math.random) {
  const tonic = pick(rng, KEYS);
  const bpm = pick(rng, TEMPOS);
  const verse = pick(rng, VERSE_PROGS);
  const chorus = pick(rng, CHORUS_PROGS);
  const bridge = pick(rng, BRIDGE_PROGS);
  const form = pick(rng, FORMS);
  const name = `${pick(rng, WORDS_A)} ${pick(rng, WORDS_B)}`;
  const voices = KITS.linn.voices;

  // The sounds: Synth 1 a Rhodes-style FM piano (soft tine, a wide chorus), Synth 2 a round upright
  // bass, Synth 3 a soft FM pad, Synth 4 an OB brass pad kept low (unused but quiet), Synth 5 the
  // MS-20 played soft and breathy (no drive, a slow attack, glide and vibrato): the sax.
  const FX = (o = {}) => ({ delayTime: '1/4D', delayFeedback: 30, delayTone: 3500, reverbTone: 6000, ...o });
  const synths = {
    s1Engine: 'ep', s1Level: 78, s1PolyOct: 0, s1FmBright: 32, s1FmBell: 30, s1FmDecay: 4500, s1ChorusMix: 70, s1ChorusRate: 0.5, s1ChorusDepth: 55,
    s2Engine: 'bass', s2Level: 95, s2BassTone: 30, s2BassDecay: 3000, s2ChorusMix: 0,
    s3Engine: 'fmpad', s3Level: 38, s3PolyOct: 0, s3FmBright: 25, s3ChorusMix: 55,
    s4Engine: 'ob', s4Level: 40, s4PolyOct: 0, s4ObAttack: 300, s4ObRelease: 800, s4ObCutoff: 700, s4ObBrass: 20, s4ChorusMix: 40,
    s5Engine: 'ms20', s5Level: 62, s5MsWave1: 'sawtooth', s5MsWave2: 'pulse', s5MsMix: 30, s5MsFine: 4, s5MsDrive: 6, s5MsFilter: 'late',
    s5MsLp: 1300, s5MsLpPeak: 12, s5MsHp: 140, s5MsHpPeak: 0, s5MsEnv: 30, s5MsAttack: 45, s5MsDecay: 700, s5MsSustain: 85, s5MsRelease: 260,
    s5MsGlide: 60, s5MsVib: 22, s5MsVibRate: 5, s5MsVibDelay: 280, s5ChorusMix: 25,
  };

  const top = {
    ...synths,
    bpm, swing: 14, humanize: 20,
    drumOn: true, drumKit: 'linn', drumLevel: 62, drumSlot: 'A', drumKitStore: {}, drumMuted: {}, drumEvolve: 0, drumFillEvery: 0,
    ...(() => { const s = drumSlot(pick(rng, INTRO_BEATS), voices); return { drumPreset: s.preset, drumRows: s.rows, drumConds: {}, drumLens: {} }; })(),
    progOn: true, progLength: 4, progBars: 4, progOctave: 3, progRhythm: 'straight', progRepeats: 'off', progFill: 'off', progModEvery: 0,
    progVoicing: 'smooth', progRevoice: false, progSong: name, progStyle: 'Soul', progression: progression(verse, tonic),
    chordOn: true, chordLevel: 55, chordOctave: 0, chordGate: 75, chordKeys: true, chordSub: 'off',
    chordMode: 'pad', chordSynths: [1, 3], chordRate: '1/8', chordSteps: 16, chordHits: 5, chordRotate: 2, chordReichProcess: 'off',
    chordSyncopate: true, chordTie: true, padAttack: 400, padRelease: 2000,
    arpOn: false, arpLevel: 80, arpSynths: [5], mode: 'coltrane', rate: '1/8', octaves: 1, gate: 85,
    soloSpace: 45, soloBebop: 15, soloRhythm: 45, soloBuild: '0', reichProcess: 'off',
    osc2On: false, osc2Mode: 'line', osc2BassStyle: 'two', osc2BassRate: 'auto', osc2BassInv: false, osc2Level: 85, line2Synth: 2,
    monoOn: false, breakOn: false, scoreOn: false, imgOn: false, mmOn: false,
    // The effects: a dark, long room; the sax echoing in dotted quarters, the pads breathing.
    ...fxSection({ s1: [10, 35], s3: [0, 45], s5: [25, 40], drums: [0, 18] }, FX({ auto: 'breathe', depth: 40 })),
    delayPingPong: true, reverbSize: 2800, reverbCharacter: 'dark', fxArr: false,
    songOn: true, songAll: true, songChain: form.flatMap(([s, bars]) => Array(bars).fill(s)),
    sectionSlot: {}, sectionStore: {},
  };

  const sections = {
    effects: {
      B: fxSection({ s1: [8, 30], s3: [0, 40], s5: [20, 40], drums: [0, 15], s2: [0, 6] }, FX()),
      C: fxSection({ s1: [10, 35], s3: [0, 45], s5: [25, 45], drums: [0, 18], s2: [0, 6] }, FX({ auto: 'breathe', depth: 50, throwEvery: 4, throwWho: 'lead' })),
      D: fxSection({ s1: [15, 40], s3: [0, 50], s5: [30, 45], drums: [5, 22] }, FX({ auto: 'swell', depth: 60, throwEvery: 8, throwWho: 'lead' })),
    },
    prog: {
      B: { progression: progression(verse, tonic), progLength: 4, progBars: 4 },
      C: { progression: progression(chorus, tonic), progLength: 4, progBars: 4 },
      D: { progression: progression(bridge, tonic), progLength: 4, progBars: 4 },
    },
    chords: {
      // The Rhodes comps in the verse (a few pushed hits in two bars), the pad and Rhodes hold in the chorus.
      B: { chordMode: 'rhythm', chordSynths: [1], chordRate: '1/8', chordSteps: 16, chordHits: pick(rng, [4, 5, 6]), chordRotate: pick(rng, [0, 2, 3]), chordSyncopate: true, chordTie: true },
      C: { chordMode: 'pad', chordSynths: [1, 3] },
      D: { chordMode: 'rhythm', chordSynths: [1, 3], chordRate: '1/8', chordSteps: 16, chordHits: 3, chordRotate: 1, chordSyncopate: true, chordTie: true },
    },
    // The sax: quiet in the verse (the singer's space), improvising through the chorus and bridge.
    arp: {
      B: { arpOn: false, arpSynths: [5], mode: 'coltrane' },
      C: { arpOn: true, arpSynths: [5], mode: 'coltrane', rate: '1/8', soloSpace: 40, soloBebop: 15, soloRhythm: 45, soloBuild: '0' },
      D: { arpOn: true, arpSynths: [5], mode: 'coltrane', rate: '1/8', soloSpace: 30, soloBebop: 30, soloRhythm: 60, soloBuild: '0' },
    },
    osc2: {
      B: { osc2On: true, osc2Mode: 'line', osc2BassStyle: 'two', osc2BassRate: 'auto', line2Synth: 2 },
      C: { osc2On: true, osc2Mode: 'line', osc2BassStyle: 'roots', osc2BassRate: '1/4', line2Synth: 2 },
      D: { osc2On: true, osc2Mode: 'line', osc2BassStyle: 'two', osc2BassRate: 'auto', line2Synth: 2 },
    },
  };
  const drumSlots = {
    B: drumSlot(pick(rng, VERSE_BEATS), voices),
    C: { ...drumSlot(pick(rng, CHORUS_BEATS), voices), evolve: 10 },
    D: drumSlot(pick(rng, BRIDGE_BEATS), voices),
  };
  const summary = `${KEY_NAMES[tonic]} minor, ${bpm} BPM: ${form.map(([s, b]) => `${{ A: 'Intro', B: 'Verse', C: 'Chorus', D: 'Bridge' }[s]} ${b}`).join(' · ')}`;
  return { name, summary, top, sections, drumSlots };
}

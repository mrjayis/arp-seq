// "Kraftwerk" button: a new track each press in the style of 70s–80s German electronic robot-pop
// (the style's tools, not their records, and instrumental): dead-straight sequenced timing with no
// swing; a pulsing 8th-note bass ostinato; a plucky 16th-note sequence; a string-machine pad; a
// clean, glassy melody on the chorus; an electronic kit of claps, claves and metallic toms;
// 110–132 BPM, simple chords riding for bars. Generated fresh each time: key, tempo, chords,
// sequences, beats and form.

import { KITS } from './percussion.js?v=456';
import { pick, KEY_NAMES, progression, drumSlot } from './nustyle.js?v=456';
import { MAX_SEQ_LENGTH } from './core.js?v=456';

const KEYS = [0, 2, 4, 5, 7, 9, 10];
const TEMPOS = [110, 114, 118, 120, 124, 128, 132];

// [chords, mode]: minor and major, few chords, each riding a bar.
const VERSE_PROGS = [
  [[[0, 'min'], [0, 'min'], [8, 'maj'], [10, 'maj']], 'minor'],
  [[[0, 'maj'], [5, 'maj'], [0, 'maj'], [7, 'maj']], 'major'],
  [[[0, 'min'], [3, 'maj'], [10, 'maj'], [5, 'min']], 'minor'],
  [[[0, 'min'], [0, 'min'], [0, 'min'], [10, 'maj']], 'minor'],
];
const CHORUS_PROGS = {
  minor: [
    [[8, 'maj'], [10, 'maj'], [0, 'min'], [0, 'min']],
    [[3, 'maj'], [10, 'maj'], [8, 'maj'], [10, 'maj']],
    [[5, 'min'], [0, 'min'], [8, 'maj'], [7, 'maj']],
  ],
  major: [
    [[5, 'maj'], [7, 'maj'], [0, 'maj'], [0, 'maj']],
    [[9, 'min'], [5, 'maj'], [0, 'maj'], [7, 'maj']],
    [[0, 'maj'], [4, 'min'], [5, 'maj'], [7, 'maj']],
  ],
};
const BRIDGE_PROGS = {
  minor: [[[5, 'min'], [5, 'min'], [0, 'min'], [0, 'min']], [[10, 'maj'], [10, 'maj'], [8, 'maj'], [8, 'maj']]],
  major: [[[5, 'maj'], [5, 'maj'], [0, 'maj'], [0, 'maj']], [[2, 'min'], [2, 'min'], [7, 'maj'], [7, 'maj']]],
};

// 808 beats (16ths): the steady kick on every beat, the clap on 2 and 4, the claves and the toms.
const INTRO_BEATS = [
  { cl808: 'X..X..X...X..X..', ch808: '..x...x...x...x.' },
  { bd808: 'X...X...X...X...', cl808: '..X...X...X...X.' },
];
const VERSE_BEATS = [
  { bd808: 'X...X...X...X...', cp808: '....X.......X...', ch808: 'x.x.x.x.x.x.x.x.', cl808: 'X..X..X...X..X..' },
  { bd808: 'X...X...X...X...', sd808: '....X.......X...', cp808: '....X.......X...', ch808: 'xxxxxxxxxxxxxxxx', mc808: '..........X.X...' },
  { bd808: 'X...X...X.X.X...', cp808: '....X.......X...', ch808: '..x...x...x...x.', cl808: 'X.....X.....X...', hc808: '.......X.......X' },
];
const CHORUS_BEATS = [
  { bd808: 'X...X...X...X...', sd808: '....X.......X...', cp808: '....X.......X...', ch808: 'xxxxxxxxxxxxxxxx', oh808: '..x...x...x...x.', cl808: 'X..X..X...X..X..' },
  { bd808: 'X...X...X...X...', cp808: '....X.......X...', ch808: 'x.xxx.xxx.xxx.xx', lc808: '............X...', mc808: '.............X..', hc808: '..............XX' },
];
const BRIDGE_BEATS = [
  { bd808: 'X...X...X...X...', cl808: 'X..X..X...X..X..' },
  { bd808: 'X.......X.......', cl808: '..X...X...X...X.', mc808: 'X.....X.....X...', hc808: '...X.....X.....X' },
];

const FORMS = [
  [['A', 4], ['B', 8], ['C', 8], ['B', 8], ['C', 8], ['D', 8], ['C', 8]],
  [['A', 8], ['B', 8], ['C', 8], ['D', 4], ['C', 16]],
  [['A', 4], ['B', 16], ['C', 8], ['D', 8], ['C', 8], ['A', 4]],
];

const WORDS_A = ['Metal', 'Signal', 'Digital', 'Chrome', 'Circuit', 'Data', 'Silver', 'Number', 'Pulse', 'Glass', 'Static', 'Robot'];
const WORDS_B = ['Grid', 'Logic', 'Motor', 'Relay', 'Frequency', 'Network', 'System', 'Program', 'Station', 'Signal', 'Machine', 'Unit'];

/** A sequence for the step sequencer: the chord's notes, octave jumps and fifths, dead even. */
function seqSteps(rng, offsets) {
  return Array.from({ length: MAX_SEQ_LENGTH }, (_, i) => ({
    offset: i === 0 ? 0 : pick(rng, offsets), volume: i === 0 ? 100 : 80, on: true,
  }));
}

/** A new track, in the shape nuMetalSong gives: {name, summary, top, sections, drumSlots}. */
export function kraftwerkSong(rng = Math.random) {
  const tonic = pick(rng, KEYS);
  const bpm = pick(rng, TEMPOS);
  const [verse, mode] = pick(rng, VERSE_PROGS);
  const chorus = pick(rng, CHORUS_PROGS[mode]);
  const bridge = pick(rng, BRIDGE_PROGS[mode]);
  const form = pick(rng, FORMS);
  let name = `${pick(rng, WORDS_A)} ${pick(rng, WORDS_B)}`;
  if (name.split(' ')[0] === name.split(' ')[1]) name = `${name.split(' ')[0]} Program`;
  const voices = KITS['808'].voices;

  // The sounds: Synth 1 a plucky West-coast square for the sequence, Synth 2 the Prodigy as a
  // squelchy bass (two saws, the filter low and a snappy contour), Synth 3 an analog string
  // machine (detuned saws, slow PWM, slow attack, wide chorus), Synth 4 kept quiet, Synth 5 the
  // MS-20 clean and glassy for the melody (triangle and narrow pulse, no drive, a little vibrato).
  const synths = {
    s1Engine: 'west', s1Level: 68, s1Wave: 'square', s1Shape: 40, s1Timbre: 20, s1Lpg: 'combo', s1Cutoff: 2400, s1Res: 10, s1Attack: 1, s1Release: 60, s1Detune: 0, s1ChorusMix: 0,
    s2Engine: 'prodigy', s2Level: 92, s2ProdWave1: 1, s2ProdWave2: 1, s2ProdInterval: 0, s2ProdFine: 6, s2ProdMix: 50, s2ProdSync: false,
    s2ProdCutoff: 380, s2ProdEmphasis: 55, s2ProdContour: 55, s2ProdAttack: 1, s2ProdFDecay: 180, s2ProdFSustain: 10,
    s2ProdDecay: 260, s2ProdSustain: 40, s2ProdRelease: 80, s2ProdGlide: 0, s2ChorusMix: 0,
    s3Engine: 'analog', s3Level: 48, s3PolyOct: 0, s3AWave1: 'sawtooth', s3AWave2: 'square', s3ABlend: 40, s3ADetune: 10, s3AWidth: 45, s3APwm: 55, s3APwmRate: 0.6,
    s3ACutoff: 2200, s3ARes: 0, s3AAttack: 450, s3ADecay: 1200, s3ASustain: 90, s3ARelease: 700, s3AEnv: 8, s3AFAttack: 300, s3AFDecay: 1200, s3AFSustain: 50, s3AFRelease: 700,
    s3ChorusMix: 75, s3ChorusRate: 0.4, s3ChorusDepth: 60,
    s4Engine: 'ob', s4Level: 30,
    s5Engine: 'ms20', s5Level: 60, s5MsWave1: 'triangle', s5MsWave2: 'pulse', s5MsMix: 35, s5MsFine: 0, s5MsInterval: 12, s5MsDrive: 0, s5MsFilter: 'late',
    s5MsLp: 3200, s5MsLpPeak: 8, s5MsHp: 120, s5MsHpPeak: 0, s5MsEnv: 20, s5MsAttack: 8, s5MsDecay: 500, s5MsSustain: 75, s5MsRelease: 180,
    s5MsGlide: 15, s5MsVib: 8, s5MsVibRate: 5.5, s5MsVibDelay: 300, s5ChorusMix: 20,
  };

  const pluck = seqSteps(rng, [0, 12, 7, 12, 0, 19, 24]);
  const top = {
    ...synths,
    bpm, swing: 0, humanize: 0,
    drumOn: true, drumKit: '808', drumLevel: 80, drumSlot: 'A', drumKitStore: {}, drumMuted: {}, drumEvolve: 0, drumFillEvery: 0,
    ...(() => { const s = drumSlot(pick(rng, INTRO_BEATS), voices); return { drumPreset: s.preset, drumRows: s.rows, drumConds: {}, drumLens: {} }; })(),
    progOn: true, progLength: 4, progBars: 4, progOctave: 3, progRhythm: 'straight', progRepeats: 'off', progFill: 'off', progModEvery: 0,
    progVoicing: 'smooth', progRevoice: false, progSong: name, progStyle: 'Electro', progression: progression(verse, tonic),
    chordOn: true, chordLevel: 45, chordOctave: 0, chordGate: 95, chordKeys: true, chordSub: 'off',
    chordMode: 'pad', chordSynths: [3], chordRate: '1/4', chordSteps: 4, chordHits: 1, chordRotate: 0, chordReichProcess: 'off', chordSyncopate: false,
    padAttack: 500, padRelease: 1200,
    arpOn: true, arpLevel: 75, arpSynths: [1], mode: 'order', rate: '1/16', octaves: 1, gate: 35, length: pick(rng, [4, 6]), steps: pluck, reichProcess: 'off',
    osc2On: true, osc2Mode: 'line', osc2BassStyle: 'roots', osc2BassRate: '1/8', osc2BassInv: false, osc2Level: 95, osc2Transpose: -12, line2Synth: 2,
    monoOn: false, breakOn: false, scoreOn: false, imgOn: false, mmOn: false,
    reverbSendArp: 15, delaySendArp: 35, reverbSendChords: 35, delaySendChords: 10, reverbSendDrums: 12, reverbSendBass: 0, delaySendBass: 0, delayTime: '1/8D',
    songOn: true, songAll: true, songChain: form.flatMap(([s, bars]) => Array(bars).fill(s)),
    sectionSlot: {}, sectionStore: {},
  };

  const sections = {
    prog: {
      B: { progression: progression(verse, tonic), progLength: 4, progBars: 4 },
      C: { progression: progression(chorus, tonic), progLength: 4, progBars: 4 },
      D: { progression: progression(bridge, tonic), progLength: 4, progBars: 4 },
    },
    // The strings swell on the verse and chorus; the bridge leaves the machine alone.
    chords: {
      B: { chordOn: true, chordMode: 'pad', chordSynths: [3] },
      C: { chordOn: true, chordMode: 'pad', chordSynths: [3] },
      D: { chordOn: false, chordMode: 'pad', chordSynths: [3] },
    },
    // The sequence: the pluck in 16ths, the MS-20 taking a slower melody on the chorus.
    arp: {
      B: { arpOn: true, arpSynths: [1], mode: 'order', rate: '1/16', octaves: 1, gate: 35 },
      C: { arpOn: true, arpSynths: [5], mode: pick(rng, ['order', 'updown']), rate: '1/8', octaves: 2, gate: 80 },
      D: { arpOn: true, arpSynths: [1], mode: 'order', rate: '1/16', octaves: 2, gate: 25 },
    },
    seq: {
      B: { steps: pluck, length: top.length },
      C: { steps: seqSteps(rng, [0, 7, 12, 5, 0, 12]), length: pick(rng, [4, 6]) },
      D: { steps: seqSteps(rng, [0, 12, 24, 7]), length: 4 },
    },
    osc2: {
      B: { osc2On: true, osc2Mode: 'line', osc2BassStyle: 'roots', osc2BassRate: '1/8', osc2Transpose: -12, line2Synth: 2 },
      C: { osc2On: true, osc2Mode: 'line', osc2BassStyle: 'roots', osc2BassRate: '1/16', osc2Transpose: -12, line2Synth: 2 },
      D: { osc2On: true, osc2Mode: 'line', osc2BassStyle: 'roots', osc2BassRate: '1/8', osc2Transpose: -12, line2Synth: 2 },
    },
  };
  const drumSlots = {
    B: drumSlot(pick(rng, VERSE_BEATS), voices),
    C: drumSlot(pick(rng, CHORUS_BEATS), voices),
    D: drumSlot(pick(rng, BRIDGE_BEATS), voices),
  };
  const summary = `${KEY_NAMES[tonic]} ${mode}, ${bpm} BPM: ${form.map(([s, b]) => `${{ A: 'Intro', B: 'Verse', C: 'Chorus', D: 'Bridge' }[s]} ${b}`).join(' · ')}`;
  return { name, summary, top, sections, drumSlots };
}

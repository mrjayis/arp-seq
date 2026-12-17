// "Kraftwerk" button: a new track each press in the style of 70s–80s German electronic robot-pop
// (the style's tools, not their records, and instrumental): dead-straight sequenced timing with no
// swing; a pulsing 8th-note bass ostinato; a plucky 16th-note sequence; a string-machine pad; a
// clean, glassy melody on the chorus; an electronic kit of claps, claves and metallic toms;
// 110–132 BPM, simple chords riding for bars. Generated fresh each time: key, tempo, chords,
// sequences, beats and form.

import { KITS } from './percussion.js?v=486';
import { pick, KEY_NAMES, drumSlot, fxSection } from './nustyle.js?v=486';
import { MAX_SEQ_LENGTH, MAX_PROGRESSION } from './core.js?v=486';

const KEYS = [0, 2, 4, 5, 7, 9, 10];
const TEMPOS = [108, 112, 116, 120, 124, 128];

// The harmony: one or two chords a song, held for bars, moving by an unexpected step (a third, a
// tritone, a half step) instead of round a key: C minor to A minor, C minor to E minor...
// [second chord (semitones from the first), its type, the first chord's type].
const PAIRS = [
  [9, 'min', 'min'], // Cm – Am
  [4, 'min', 'min'], // Cm – Em
  [8, 'min', 'min'], // Cm – A♭m
  [6, 'min', 'min'], // Cm – F♯m
  [3, 'min', 'min'], // Cm – E♭m
  [1, 'maj', 'min'], // Cm – D♭
  [8, 'maj', 'maj'], // C – A♭
  [4, 'maj', 'maj'], // C – E
  [11, 'min', 'min'], // Cm – Bm
  [0, 'min', 'min'], // one chord all song
];
const TYPE_NAME = { min: 'm', maj: '' };

// …or a few chords in the key, each still held for bars: i–v, i–♭VII, ♭VI–i–♭III and so on.
// [roman numerals, [[semitones from the tonic, type], …]].
const PROGS = [
  ['i–v', [[0, 'min'], [7, 'min']]],
  ['i–♭VII', [[0, 'min'], [10, 'maj']]],
  ['i–iv', [[0, 'min'], [5, 'min']]],
  ['♭VI–i–♭III', [[8, 'maj'], [0, 'min'], [3, 'maj']]],
  ['i–♭III–♭VII', [[0, 'min'], [3, 'maj'], [10, 'maj']]],
  ['♭VI–♭VII–i', [[8, 'maj'], [10, 'maj'], [0, 'min']]],
  ['i–♭VI–♭III–♭VII', [[0, 'min'], [8, 'maj'], [3, 'maj'], [10, 'maj']]],
  ['i–♭VII–♭VI–v', [[0, 'min'], [10, 'maj'], [8, 'maj'], [7, 'min']]],
  ['i–v–♭VI–♭VII', [[0, 'min'], [7, 'min'], [8, 'maj'], [10, 'maj']]],
  ['I–vi', [[0, 'maj'], [9, 'min']]],
  ['I–IV', [[0, 'maj'], [5, 'maj']]],
];

// Ostinatos for the step sequencer: wide leaps, octaves, tritones, a minor ninth; odd lengths
// against the 16ths so the accent shifts each bar. null is a rest.
const BASS_FIGURES = [
  [0, 12, null, 0, 6], [0, -12, 12, 0, 7, 10], [0, 12, 0, 13, null], [0, 0, 12, -5, null, 7], [0, 12, 7, 12, 3], [0, null, 12, 0, 18, 12],
];
const LEAD_FIGURES = [
  [0, 7, 12, 19, 12, 7], [0, 12, 10, 7, null, 3], [12, 7, 0, 12, 19, null], [0, 3, 7, 12, 15, 12], [24, 12, 19, 7, 12, null],
];

// 808 beats (16ths): spare. The kick on the beat, a clap on 2 and 4, the claves and metal toms as
// the only colour; nothing busy.
const INTRO_BEATS = [
  { bd808: 'X...X...X...X...' },
  { cl808: 'X..X..X...X..X..' },
  { bd808: 'X...X...X...X...', ch808: '..x...x...x...x.' },
];
const VERSE_BEATS = [
  { bd808: 'X...X...X...X...', cp808: '....X.......X...' },
  { bd808: 'X...X...X...X...', cp808: '....X.......X...', ch808: '..x...x...x...x.' },
  { bd808: 'X.......X.......', sd808: '....X.......X...', cl808: 'X..X..X...X..X..' },
];
const CHORUS_BEATS = [
  { bd808: 'X...X...X...X...', cp808: '....X.......X...', ch808: 'x.x.x.x.x.x.x.x.', cl808: '...X.....X......' },
  { bd808: 'X...X...X...X...', sd808: '....X.......X...', cp808: '....X.......X...', ch808: '..x...x...x...x.', mc808: '..........X.X...', hc808: '..............X.' },
];
const BRIDGE_BEATS = [
  { bd808: 'X...X...X...X...', cl808: 'X..X..X...X..X..' },
  { cl808: 'X.....X.....X...', mc808: '...X.......X....', hc808: '.......X.......X' },
];

// Long sections, the parts entering one at a time.
const FORMS = [
  [['A', 8], ['B', 16], ['C', 16], ['B', 8], ['D', 8], ['C', 16]],
  [['A', 8], ['B', 16], ['C', 8], ['D', 8], ['C', 16], ['A', 4]],
  [['A', 4], ['B', 16], ['D', 8], ['C', 16], ['B', 8], ['C', 8]],
];

const WORDS_A = ['Metal', 'Signal', 'Digital', 'Chrome', 'Circuit', 'Data', 'Silver', 'Number', 'Pulse', 'Glass', 'Static', 'Robot'];
const WORDS_B = ['Grid', 'Logic', 'Motor', 'Relay', 'Frequency', 'Network', 'System', 'Program', 'Station', 'Signal', 'Machine', 'Unit'];

/** A figure as sequencer steps: the leaps as offsets, rests switched off, the first note accented. */
function figureSteps(fig) {
  const steps = Array.from({ length: MAX_SEQ_LENGTH }, (_, i) => {
    const o = fig[i % fig.length];
    return { offset: o ?? 0, volume: i === 0 ? 100 : 78, on: o !== null };
  });
  return { steps, length: fig.length };
}

/** Held chords as progression slots (each `beats` long), filling every slot as the app keeps them. */
function held(chords, tonic) {
  const slots = chords.map(([deg, type, beats]) => ({ root: (tonic + deg) % 12, type, beats }));
  return { progression: Array.from({ length: MAX_PROGRESSION }, (_, i) => ({ ...slots[i % slots.length] })), progLength: slots.length, progBars: 0 };
}

/** A new track, in the shape nuMetalSong gives: {name, summary, top, sections, drumSlots}. */
export function kraftwerkSong(rng = Math.random) {
  const tonic = pick(rng, KEYS);
  const bpm = pick(rng, TEMPOS);
  const form = pick(rng, FORMS);
  let name = `${pick(rng, WORDS_A)} ${pick(rng, WORDS_B)}`;
  if (name.split(' ')[0] === name.split(' ')[1]) name = `${name.split(' ')[0]} Program`;
  const voices = KITS['808'].voices;

  // The chords, half the time a pair a third, tritone or half step apart (or one chord), half the
  // time a few in the key. A pair: the verse rides the first alone (or swaps every 4 bars), the
  // chorus swaps every 2 bars, the bridge sits on the second. In the key: the verse holds each
  // chord 4 bars (2 when there are 3 or 4), the chorus 2 bars each from the second chord round,
  // the bridge sits on one that isn't the tonic. One-chord songs stay put throughout.
  const chordName = (deg, type) => `${KEY_NAMES[(tonic + deg) % 12]}${TYPE_NAME[type]}`;
  let verse;
  let chorus;
  let bridge;
  let harmony;
  if (rng() < 0.5) {
    const [step, type2, type1] = pick(rng, PAIRS);
    const one = step === 0;
    verse = one || rng() < 0.5 ? [[0, type1, 32]] : [[0, type1, 16], [step, type2, 16]];
    chorus = one ? [[0, type1, 32]] : [[0, type1, 8], [step, type2, 8]];
    bridge = one ? [[0, type1, 32]] : [[step, type2, 32]];
    harmony = one ? chordName(0, type1) : `${chordName(0, type1)} – ${chordName(step, type2)}`;
  } else {
    const [roman, chords] = pick(rng, PROGS);
    const each = chords.length > 2 ? 8 : 16;
    verse = chords.map(([d, t]) => [d, t, each]);
    chorus = [...chords.slice(1), chords[0]].map(([d, t]) => [d, t, 8]);
    const away = chords.filter(([d]) => d !== 0);
    const [bd, bt] = pick(rng, away);
    bridge = [[bd, bt, 32]];
    harmony = `${chords.map(([d, t]) => chordName(d, t)).join(' – ')} (${roman})`;
  }

  // The ostinatos: the Prodigy's bass figure, the MS-20's melody on the chorus.
  const bassFig = figureSteps(pick(rng, BASS_FIGURES));
  const leadFig = figureSteps(pick(rng, LEAD_FIGURES));
  const bridgeFig = figureSteps(pick(rng, BASS_FIGURES.filter((f) => f.length !== bassFig.length)) || pick(rng, BASS_FIGURES));
  const bassRate = pick(rng, ['1/16', '1/8']);

  // The sounds: Synth 1 a plucky West-coast square for short chord stabs, Synth 2 the Prodigy as
  // the squelchy bass ostinato (two saws, the filter low, a snappy contour), Synth 3 an analog
  // string machine (a saw and a pulse with slow PWM, a slow attack, wide chorus), Synth 4 kept
  // quiet, Synth 5 the MS-20 clean and glassy for the melody (triangle and narrow pulse, no drive).
  const echo = pick(rng, ['1/8', '1/8D', '1/4T']);
  const FX = (o = {}) => ({ delayTime: echo, delayFeedback: 38, delayTone: 5000, reverbTone: 6000, ...o });
  const synths = {
    s1Engine: 'west', s1Level: 60, s1Wave: 'square', s1Shape: 40, s1Timbre: 20, s1Lpg: 'combo', s1Cutoff: 2400, s1Res: 10, s1Attack: 1, s1Release: 60, s1Detune: 0, s1ChorusMix: 0,
    s2Engine: 'prodigy', s2Level: 92, s2ProdWave1: 1, s2ProdWave2: 1, s2ProdInterval: 0, s2ProdFine: 6, s2ProdMix: 50, s2ProdSync: false,
    s2ProdCutoff: 380, s2ProdEmphasis: 55, s2ProdContour: 55, s2ProdAttack: 1, s2ProdFDecay: 180, s2ProdFSustain: 10,
    s2ProdDecay: 260, s2ProdSustain: 40, s2ProdRelease: 80, s2ProdGlide: 0, s2ChorusMix: 0,
    s3Engine: 'analog', s3Level: 44, s3PolyOct: 0, s3AWave1: 'sawtooth', s3AWave2: 'square', s3ABlend: 40, s3ADetune: 10, s3AWidth: 45, s3APwm: 55, s3APwmRate: 0.6,
    s3ACutoff: 2200, s3ARes: 0, s3AAttack: 900, s3ADecay: 1200, s3ASustain: 90, s3ARelease: 1200, s3AEnv: 8, s3AFAttack: 300, s3AFDecay: 1200, s3AFSustain: 50, s3AFRelease: 700,
    s3ChorusMix: 75, s3ChorusRate: 0.4, s3ChorusDepth: 60,
    s4Engine: 'ob', s4Level: 30, s4PolyOct: 0,
    s5Engine: 'ms20', s5Level: 60, s5MsWave1: 'triangle', s5MsWave2: 'pulse', s5MsMix: 35, s5MsFine: 0, s5MsInterval: 12, s5MsDrive: 0, s5MsFilter: 'late',
    s5MsLp: 3200, s5MsLpPeak: 8, s5MsHp: 120, s5MsHpPeak: 0, s5MsEnv: 20, s5MsAttack: 8, s5MsDecay: 500, s5MsSustain: 75, s5MsRelease: 180,
    s5MsGlide: 15, s5MsVib: 8, s5MsVibRate: 5.5, s5MsVibDelay: 300, s5ChorusMix: 20,
  };

  // The intro: the bass ostinato and a sparse beat, nothing else. The chords sit an octave down
  // (so the arp's figures are bass), the chord player an octave up again.
  const top = {
    ...synths,
    bpm, swing: 0, humanize: 0,
    drumOn: true, drumKit: '808', drumLevel: 80, drumSlot: 'A', drumKitStore: {}, drumMuted: {}, drumEvolve: 0, drumFillEvery: 0,
    ...(() => { const s = drumSlot(pick(rng, INTRO_BEATS), voices); return { drumPreset: s.preset, drumRows: s.rows, drumConds: {}, drumLens: {} }; })(),
    progOn: true, ...held(verse, tonic), progOctave: 2, progRhythm: 'straight', progRepeats: 'off', progFill: 'off', progModEvery: 0,
    progVoicing: 'set', progRevoice: false, progSong: name, progStyle: 'Electro',
    // (the chord player silent: a rhythm of no hits)
    chordOn: true, chordLevel: 45, chordOctave: 1, chordGate: 40, chordKeys: true, chordSub: 'off',
    chordMode: 'rhythm', chordSynths: [1], chordRate: '1/16', chordSteps: 16, chordHits: 0, chordRotate: 0, chordReichProcess: 'off', chordSyncopate: false,
    padAttack: 900, padRelease: 1500,
    arpOn: true, arpLevel: 80, arpSynths: [2], mode: 'order', rate: bassRate, octaves: 1, gate: 40, ...bassFig, reichProcess: 'off',
    osc2On: false, osc2Mode: 'line', osc2BassStyle: 'roots', osc2BassRate: '1/8', osc2BassInv: false, osc2Level: 95, osc2Transpose: -12, line2Synth: 4,
    monoOn: false, breakOn: false, scoreOn: false, imgOn: false, mmOn: false,
    // The effects: the claves echoing in the intro, the stabs thrown into the delay every 4 bars, the
    // melody breathing in and out of the echo, the bridge washed out with the drums thrown every 2 bars.
    ...fxSection({ drums: [20, 15] }, FX({ auto: 'breathe', depth: 50 })),
    delayPingPong: true, reverbSize: pick(rng, [4500, 5000, 5500, 6000]), reverbPre: 40, reverbCharacter: 'bright', fxArr: false,
    songOn: true, songAll: true, songChain: form.flatMap(([s, bars]) => Array(bars).fill(s)),
    sectionSlot: {}, sectionStore: {},
  };

  const sections = {
    effects: {
      B: fxSection({ s1: [35, 15], drums: [0, 10] }, FX({ throwEvery: 4, throwWho: 'chords' })),
      C: fxSection({ s1: [20, 10], s3: [0, 35], s5: [30, 25], drums: [0, 12] }, FX({ auto: 'breathe', depth: 60, throwEvery: 8, throwWho: 'lead' })),
      D: fxSection({ s3: [0, 45], drums: [25, 20] }, FX({ auto: 'wash', depth: 70, throwEvery: 2, throwWho: 'drums', delayFeedback: 45 })),
    },
    prog: { B: held(verse, tonic), C: held(chorus, tonic), D: held(bridge, tonic) },
    // The verse: a few short West-coast stabs, an odd Euclidean figure against the bass. The
    // chorus: the strings hold. The bridge: the strings alone under the new figure.
    chords: {
      B: { chordMode: 'rhythm', chordSynths: [1], chordRate: '1/16', chordSteps: 16, chordHits: pick(rng, [3, 5]), chordRotate: pick(rng, [1, 2, 3]) },
      C: { chordMode: 'pad', chordSynths: [3] },
      D: { chordMode: 'pad', chordSynths: [3] },
    },
    // The ostinato: the bass figure on the Prodigy in the verse and bridge; on the chorus the MS-20
    // takes a melody figure and the Prodigy drops to a pulsing root (Arp line 2).
    arp: {
      B: { arpOn: true, arpSynths: [2], mode: 'order', rate: bassRate, octaves: 1, gate: 40 },
      C: { arpOn: true, arpSynths: [5], mode: 'order', rate: '1/8', octaves: 2, gate: 70 },
      D: { arpOn: true, arpSynths: [2], mode: 'order', rate: '1/16', octaves: 1, gate: 30 },
    },
    seq: { B: bassFig, C: leadFig, D: bridgeFig },
    osc2: {
      B: { osc2On: false, osc2Mode: 'line', line2Synth: 4 },
      C: { osc2On: true, osc2Mode: 'line', osc2BassStyle: 'roots', osc2BassRate: '1/8', osc2Transpose: -12, line2Synth: 2 },
      D: { osc2On: false, osc2Mode: 'line', line2Synth: 4 },
    },
  };
  const drumSlots = {
    B: drumSlot(pick(rng, VERSE_BEATS), voices),
    C: drumSlot(pick(rng, CHORUS_BEATS), voices),
    D: drumSlot(pick(rng, BRIDGE_BEATS), voices),
  };
  const summary = `${harmony}, ${bpm} BPM: ${form.map(([s, b]) => `${{ A: 'Intro', B: 'Verse', C: 'Chorus', D: 'Bridge' }[s]} ${b}`).join(' · ')}`;
  return { name, summary, top, sections, drumSlots };
}

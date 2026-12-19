// "Study" button: a new ambient piece each press, to work or read to: slow (60–76 BPM), no beat
// (or now and then the softest shaker and a far-off kick), long pads swelling in and out of a
// big room, a sparse bell melody that thins and fills on its own (a gradual process gating its
// notes), a soft sub that only now and then holds a root, and the effects breathing. Generated
// fresh each time: key, mode, tempo, the chords (rich sevenths, ninths and suspensions, drifting
// two bars or more at a time), the melody and the form. The Image synth plays a soft picture
// (clouds, stars or waves, drawn fresh) as a shimmer on the chord's notes, and the Harmony mouse,
// on Hold, wanders the chord's notes slowly on the breathy voice.

import { KITS } from './percussion.js?v=522';
import { pick, KEY_NAMES, drumSlot, fxSection } from './nustyle.js?v=522';
import { MAX_SEQ_LENGTH, MAX_PROGRESSION } from './core.js?v=522';

const KEYS = [0, 2, 3, 4, 5, 7, 8, 9, 10];
const TEMPOS = [60, 63, 66, 69, 72, 76];

// The chords a piece drifts among, by mode: [semitones from the tonic, chord type]. The first is home.
const MODES = {
  lydian: [[0, 'maj9'], [2, 'add9'], [7, 'maj7'], [9, 'min9'], [4, 'min7'], [0, 'maj7s11']],
  major: [[0, 'maj9'], [5, 'maj7s11'], [9, 'min9'], [2, 'min9'], [4, 'min7'], [7, 'sus2'], [0, 'six9']],
  dorian: [[0, 'min9'], [5, 'dom9'], [10, 'maj9'], [3, 'maj7'], [7, 'min7'], [0, 'min11']],
  aeolian: [[0, 'min9'], [8, 'maj7s11'], [3, 'maj9'], [10, 'sus2'], [5, 'min9'], [0, 'q5min']],
};
const MODE_NAMES = { lydian: 'Lydian', major: 'major', dorian: 'Dorian', aeolian: 'minor' };

// Long sections: an opening of pads, the bells coming in, a second colour, then a wash.
const FORMS = [
  [['A', 8], ['B', 16], ['C', 16], ['D', 8]],
  [['A', 8], ['B', 16], ['D', 8], ['C', 16], ['B', 8]],
  [['A', 4], ['B', 16], ['C', 16], ['B', 8], ['D', 8]],
];

const WORDS_A = ['Soft', 'Paper', 'Morning', 'Late', 'Window', 'Slow', 'Lamp', 'Quiet', 'Margin', 'Tidal', 'Grey', 'Still'];
const WORDS_B = ['Pages', 'Light', 'Hours', 'Fields', 'Notes', 'Weather', 'Drift', 'Rooms', 'Rain', 'Ink', 'Water', 'Air'];

/** A few chords of the mode, starting at home, none twice in a row, each held `beats`. */
function drift(rng, pool, n, beats, start = 0) {
  const out = [pool[start]];
  while (out.length < n) {
    const c = pick(rng, pool.slice(1));
    if (c !== out[out.length - 1]) out.push(c);
  }
  return out.map(([deg, type]) => [deg, type, beats]);
}

/** Chords as progression slots, filling every slot as the app keeps them. */
function held(chords, tonic) {
  const slots = chords.map(([deg, type, beats]) => ({ root: (tonic + deg) % 12, type, beats }));
  return { progression: Array.from({ length: MAX_PROGRESSION }, (_, i) => ({ ...slots[i % slots.length] })), progLength: slots.length, progBars: 0 };
}

/** A bell melody for the step sequencer: the chord's notes, fifths and octaves, soft and uneven. */
function bellSteps(rng) {
  const offsets = [0, 12, 7, 19, 0, 24, 5, 12];
  return Array.from({ length: MAX_SEQ_LENGTH }, (_, i) => ({
    offset: i === 0 ? 0 : pick(rng, offsets), volume: 45 + Math.round(rng() * 45), on: i === 0 || rng() > 0.15,
  }));
}

/** A new piece, in the shape nuMetalSong gives: {name, summary, top, sections, drumSlots}. */
export function ambientSong(rng = Math.random) {
  const tonic = pick(rng, KEYS);
  const bpm = pick(rng, TEMPOS);
  const mode = pick(rng, Object.keys(MODES));
  const pool = MODES[mode];
  const form = pick(rng, FORMS);
  const name = `${pick(rng, WORDS_A)} ${pick(rng, WORDS_B)}`;
  const voices = KITS.linn.voices;
  const beat = rng() < 0.4; // now and then the softest shaker and a far-off kick; mostly none

  // The chords: 2 bars or 4 each, a new drift in every section (all from the same mode).
  const opening = drift(rng, pool, 2, 16);
  const verse = drift(rng, pool, pick(rng, [3, 4]), 8);
  const second = drift(rng, pool, pick(rng, [2, 3]), pick(rng, [8, 16]), 1 + Math.floor(rng() * (pool.length - 1)));
  const wash = drift(rng, pool, 2, 16);

  // The sounds: Synth 1 an FM bell (a high tine, a long ring, a wide chorus), Synth 2 the Prodigy
  // as a soft sub (a triangle, the filter low, slow in and out), Synth 3 an analog pad (detuned
  // saws and a pulse with slow PWM, very slow attack and release, the filter low), Synth 4 an FM
  // pad layered under it, Synth 5 the MS-20 as a breathy, flute-like voice (triangle, no drive,
  // a slow attack, glide and a little vibrato).
  const synths = {
    s1Engine: 'ep', s1Level: 62, s1PolyOct: 0, s1FmBright: 18, s1FmBell: 70, s1FmDecay: 7000, s1ChorusMix: 70, s1ChorusRate: 0.3, s1ChorusDepth: 60, s1VelSens: 60,
    s2Engine: 'prodigy', s2Level: 70, s2ProdWave1: 0, s2ProdWave2: 0, s2ProdInterval: 0, s2ProdFine: 3, s2ProdMix: 30, s2ProdSync: false,
    s2ProdCutoff: 220, s2ProdEmphasis: 5, s2ProdContour: 10, s2ProdAttack: 400, s2ProdFDecay: 1500, s2ProdFSustain: 60,
    s2ProdDecay: 4000, s2ProdSustain: 85, s2ProdRelease: 1800, s2ProdGlide: 60, s2ChorusMix: 0,
    s3Engine: 'analog', s3Level: 52, s3PolyOct: 0, s3AWave1: 'sawtooth', s3AWave2: 'square', s3ABlend: 45, s3ADetune: 12, s3AWidth: 40, s3APwm: 50, s3APwmRate: 0.25,
    s3ACutoff: 1200, s3ARes: 4, s3AAttack: 2500, s3ADecay: 3000, s3ASustain: 90, s3ARelease: 4000, s3AEnv: 10, s3AFAttack: 3000, s3AFDecay: 4000, s3AFSustain: 60, s3AFRelease: 4000,
    s3ChorusMix: 80, s3ChorusRate: 0.2, s3ChorusDepth: 70,
    s4Engine: 'fmpad', s4Level: 34, s4PolyOct: 1, s4FmBright: 22, s4ChorusMix: 60, s4ChorusRate: 0.25,
    s5Engine: 'ms20', s5Level: 46, s5MsWave1: 'triangle', s5MsWave2: 'triangle', s5MsMix: 25, s5MsFine: 6, s5MsInterval: 12, s5MsDrive: 0, s5MsFilter: 'late',
    s5MsLp: 1800, s5MsLpPeak: 6, s5MsHp: 160, s5MsHpPeak: 0, s5MsEnv: 10, s5MsAttack: 260, s5MsDecay: 1200, s5MsSustain: 85, s5MsRelease: 900,
    s5MsGlide: 120, s5MsVib: 14, s5MsVibRate: 4.5, s5MsVibDelay: 500, s5ChorusMix: 40,
  };
  const FX = (o = {}) => ({ delayTime: pick(rng, ['1/4D', '1/2']), delayFeedback: 48, delayTone: 2600, reverbTone: 5000, ...o });
  const bells = bellSteps(rng);

  // The opening: the pads alone, the bells gathering slowly (a gradual process builds their notes up).
  const top = {
    ...synths,
    bpm, swing: 0, humanize: 30,
    drumOn: beat, drumKit: 'linn', drumLevel: 30, drumSlot: 'A', drumKitStore: {}, drumMuted: {}, drumEvolve: 0, drumFillEvery: 0,
    ...(() => { const s = drumSlot({}, voices); return { drumPreset: s.preset, drumRows: s.rows, drumConds: {}, drumLens: {} }; })(),
    progOn: true, ...held(opening, tonic), progOctave: 3, progRhythm: 'straight', progRepeats: 'off', progFill: 'off', progModEvery: 0,
    progVoicing: 'smooth', progRevoice: false, progSong: name, progStyle: 'Ambient',
    chordOn: true, chordLevel: 50, chordOctave: 0, chordGate: 95, chordKeys: true, chordSub: 'off',
    chordMode: 'pad', chordSynths: [3, 4], chordRate: '1/2', chordSteps: 4, chordHits: 1, chordRotate: 0, chordReichProcess: 'off', chordSyncopate: false,
    padAttack: 2500, padRelease: 4000,
    arpOn: true, arpLevel: 60, arpSynths: [1], mode: 'random', rate: '1/4', octaves: 2, gate: 95, length: pick(rng, [5, 6]), steps: bells,
    reichProcess: 'build', reichPattern: 'bell', reichEvery: 2,
    osc2On: false, osc2Mode: 'line', osc2BassStyle: 'roots', osc2BassRate: '1/1', osc2BassInv: false, osc2Level: 80, osc2Transpose: -12, line2Synth: 2,
    monoOn: false, breakOn: false, scoreOn: false,
    // The Image synth: the picture as a slow shimmer (16 bars across), every row on a note of the chord playing.
    imgOn: true, imgBars: 16, imgRows: 36, imgScale: 'chord', imgLow: pick(rng, [48, 55]), imgOctaves: 3, imgWave: 'soft', imgLevel: 24,
    imgGamma: 220, imgSmooth: 300, imgInvert: false, imgNotesTo: 'off', imgOwnSound: true, imgMod1Dest: 'off', imgMod2Dest: 'off',
    // The Harmony mouse, waiting for the Bells (on Hold there: it plays by itself).
    mmOn: false, mmMode: 'chord', mmSpread: 7, mmMotion: pick(rng, ['free', 'contrary']), mmPattern: pick(rng, ['random', 'updown']),
    mmRate: '1/2', mmLen: '1/2', mmTarget: 's5', mmLow: 40, mmHold: true, mmB: false, mmBTarget: 'same',
    ...fxSection({ s1: [35, 60], s3: [10, 55], s4: [5, 55], s2: [0, 12], image: [20, 65] }, FX({ auto: 'breathe', depth: 60 })),
    delayPingPong: true, reverbSize: pick(rng, [6000, 7000, 8000]), reverbPre: 30, reverbCharacter: pick(rng, ['dark', 'normal']), fxArr: false,
    songOn: true, songAll: true, songChain: form.flatMap(([s, bars]) => Array(bars).fill(s)),
    sectionSlot: {}, sectionStore: {},
  };

  const sections = {
    prog: { B: held(verse, tonic), C: held(second, tonic), D: held(wash, tonic) },
    chords: {
      B: { chordMode: 'pad', chordSynths: [3, 4] },
      C: { chordMode: 'pad', chordSynths: [3] },
      D: { chordMode: 'pad', chordSynths: [3, 4] },
    },
    // The bells drifting in and out (a process building their notes up and stripping them away);
    // the second colour adds the breathy voice over them, slower; the wash leaves a few bells.
    arp: {
      B: { arpOn: true, arpSynths: [1], mode: 'random', rate: pick(rng, ['1/4', '1/8']), octaves: 2, gate: 95 },
      C: { arpOn: true, arpSynths: [1, 5], mode: pick(rng, ['random', 'updown']), rate: '1/4', octaves: 2, gate: 100 },
      D: { arpOn: true, arpSynths: [1], mode: 'random', rate: '1/2', octaves: 2, gate: 100 },
    },
    seq: {
      B: { steps: bells, length: top.length, reichProcess: 'cycle', reichPattern: 'bell', reichEvery: 4 },
      C: { steps: bellSteps(rng), length: pick(rng, [4, 5, 6]), reichProcess: 'cycle', reichPattern: pick(rng, ['bell', 'clapping']), reichEvery: 4 },
      D: { steps: bellSteps(rng), length: 3, reichProcess: 'off' },
    },
    // A soft sub holding the root under the middle sections (whole notes), none in the opening or the wash.
    osc2: {
      B: { osc2On: true, osc2Mode: 'line', osc2BassStyle: 'roots', osc2BassRate: '1/1', osc2Transpose: -12, line2Synth: 2 },
      C: { osc2On: true, osc2Mode: 'line', osc2BassStyle: 'roots', osc2BassRate: '1/1', osc2Transpose: -12, line2Synth: 2 },
      D: { osc2On: false, osc2Mode: 'line', line2Synth: 2 },
    },
    effects: {
      B: fxSection({ s1: [35, 55], s3: [10, 50], s4: [5, 50], s5: [35, 60], s2: [0, 12], drums: [10, 40] }, FX({ auto: 'breathe', depth: 50 })),
      C: fxSection({ s1: [30, 55], s3: [10, 50], s5: [40, 60], s2: [0, 12], drums: [10, 40], image: [20, 60] }, FX({ auto: 'swell', depth: 50, throwEvery: 8, throwWho: 'lead' })),
      D: fxSection({ s1: [45, 70], s3: [15, 65], s4: [10, 65], s5: [40, 70], image: [30, 75] }, FX({ auto: 'wash', depth: 70 })),
    },
    // The picture: on in the opening, quiet under the bells, back higher (sine) with the voices, and in the wash.
    image: {
      B: { imgOn: false },
      C: { imgOn: true, imgWave: 'sine', imgLow: 60, imgLevel: 20 },
      D: { imgOn: true, imgWave: 'soft', imgLevel: 28 },
    },
    // The mouse: a slow line of the chord's notes on the breathy voice under the bells and in the wash
    // (the arp has that voice in the second colour).
    mouse: { B: { mmOn: true }, C: { mmOn: false }, D: { mmOn: true, mmRate: '1/1', mmLen: '1/1' } },
  };
  // The beat, when there is one: a shaker barely there and a far-off kick, only in the middle.
  const drumSlots = {
    B: drumSlot(beat ? { cabasa: '..x...x...x...x.', bdLinn: 'x...............' } : {}, voices),
    C: drumSlot(beat ? { cabasa: 'x.x.x.x.x.x.x.x.', bdLinn: 'x.......x.......', tamb: '............x...' } : {}, voices),
    D: drumSlot({}, voices),
  };
  const summary = `${KEY_NAMES[tonic]} ${MODE_NAMES[mode]}, ${bpm} BPM${beat ? ', a soft shaker' : ', no drums'}: ${form.map(([s, b]) => `${{ A: 'Opening', B: 'Bells', C: 'Voices', D: 'Wash' }[s]} ${b}`).join(' · ')}`;
  // The picture to draw, and where the mouse's point sits (0–1 across and up the pad).
  const picture = { kind: pick(rng, ['clouds', 'stars', 'waves']), seed: Math.floor(rng() * 2 ** 31) };
  const mouse = { x: 0.3 + rng() * 0.5, y: 0.1 + rng() * 0.35 }; // (the four voices between about B2 and A♯5)
  return { name, summary, top, sections, drumSlots, picture, mouse };
}

import {
  PPQN,
  ArpSeqEngine, MODES, MODE_LABELS, RATES, PITCH_RANGE,
  MIN_SEQ_LENGTH, MAX_SEQ_LENGTH, noteName, defaultSteps, CHORDS, chordNotes,
  OSC2_MODES, osc2Note, euclid, MAX_EUCLID_STEPS, chordVoicing, revoiceStrike, patternAt,
  PAD_CHORDS, MAX_PROGRESSION, MAX_SLOT_BEATS, DIM_TYPES, PROGRESSION_BEATS, PROGRESSION_PRESETS, progressionAt, slotNotes,
  progressionChord, anticipatedSlot, chordTie, SLOT_OCTAVES, humanizeOffset, humanizeLevel,
  MOD_EVERY, MOD_INTERVALS, progressionRound, modulationShift, TUNINGS, justCents, chordRootPc, isDimChord, sweeten, autoTonic,
  INVERSIONS, PROG_VOICINGS, progressionVoicings, invertChord,
  defaultProgression, sliderToFreq, freqToSlider, formatHz,
} from './core.js?v=544';
import { InternalClock, ExternalClock, pulseToStep, metricStep, METRIC_RATIOS } from './clock.js?v=544';
import { Synth, Chorus, LPG_MODES, MOD_TYPES, MAX_FM_INDEX, blendGains, pulseOffsets } from './synth.js?v=544';
import { Midi } from './midi.js?v=544';
import { Delay, Reverb, REVERB_CHARACTERS, delaySeconds, DELAY_TIMES } from './fx.js?v=544';
import {
  DrumSynth, DRUM_STEPS, KITS, KIT_ORDER, parsePattern, presetConds, presetLens, TRIPLET_FEEL, assignSamples, planSamples, cleanKit, kitSounds, freeName, groupKits, preferWav, RR_MODES, VEL_LAYERS, rowLayers, CONDITIONS, FILL_EVERY, isFillBar, drumHits, addFill,
} from './percussion.js?v=544';
import { parseMidi, scoreLength, monoLengths, firstAtOrAfter, tempoBpm } from './score.js?v=544';
import { renderMarkdown } from './markdown.js?v=544';
import { dealHand, handStrength, handSteps, describeHand, cardName, tierOf } from './plo.js?v=544';
import { REICH_PROCESSES, REICH_PATTERNS, REICH_EVERY, patternFor, reichStart, reichNext, reichLevel } from './reich.js?v=544';
import { PROG_FILL_STYLES, PROG_FILL_EVERY, PROG_FILL_LENGTHS, fillRound, negativeChord, TONNETZ_WALKS, TONNETZ_COLOURS, tonnetzProgression, TONNETZ_STEPS, TONNETZ_STEP_SHORT, tonnetzSteps, tonnetzDistance as tonnetzMoves, triadOf, distance as tonnetzDistance, PLR, nameChord, NEGATIVE_AXES, negativeProgression, PARSIMONY_GRAPHS, parsimonyMove } from './fill.js?v=544';
import { Arranger, ARR_SECTION_NAMES, drumLayer, orchestrate } from './arranger.js?v=544';
import { Ms20Voice, ms20Defaults } from './ms20.js?v=544';
import { obVoice, obDefaults, obPan } from './obsynth.js?v=544';
import { spreadPans } from './spread.js?v=544';
import { PLANE_LETTERS, PLANE_HOME, planeWeights, blendPlane, rollPlanePicks, driftPlane, seedValue, morphProgression } from './worlds.js?v=544';
import { roomAt, roomName, roomImpulse, roomSend, airCutoff, cloudMix, makeDiffuser, ARR_ROOM } from './room.js?v=544';
import { toXYZ, clampPos, spread3d, imageBands, imageTurn, IMAGE_MOTIONS, pathAt, recordPoint, movePath, FOLLOWS, followPos, chordSwing } from './space3d.js?v=544';
/** Each synth's OB voices, taken in turn (1…8, round again), each at its own pan (Voice pan). */
const obSlots = {};
const obNextPan = (m) => { const slot = obSlots[m] = ((obSlots[m] ?? -1) + 1) % 8; return obPan(slot, (settings[`s${m}ObPan`] ?? 70) / 100); };
import { SYNTHS, ENGINES, ENGINE_GROUP, POLY_ENGINES, SYN_ROWS, EASEL_PATCHES, easelPatch, CONTROL_ROLE, ROW_ROLE, synKey, synthKeys, migrateSynths, chordSynthsFrom, arpSynthsFrom, obAttacksFrom, engineTrim, liveVelocity, formatSyn, prodigyOf, targetFromOld, remapMidiMap } from './synthmods.js?v=544';
import { ProdigyVoice, PRODIGY_WAVES, prodigyDefaults } from './prodigy.js?v=544';
import { pitchTrack, notesFromTrack, quantizeLine, keyScale, encodeMidi, clapLatency } from './sing.js?v=544';
import { make3d, setXYZ, ImageSynth, IMAGE_SCALES, IMAGE_PATTERNS, rowNotes, imageToMatrix, drawPattern, drawSpectrogram, imageNotes, imageLanes, IMAGE_MOD_SOURCES } from './imagesynth.js?v=544';
import { MOUSE_MODES, MOUSE_SPREADS, MOUSE_PATTERNS, modePcs, harmonyNotes, mouseVoices, patternStep } from './mousepad.js?v=544';
import { looksLikeAudio, mayBeAudioName, decodeAudioFile } from './audiofile.js?v=544';
import { GROOVES, GROOVE_ORDER, GROOVE_MAX, grooveShift, grooveVel, grooveNudge, drumRole } from './groove.js?v=544';
import { BUS_ATTACKS, BUS_RATIOS, BUS_RELEASES, releaseMs } from './buscomp.js?v=544';
import { LOFI_PRESETS, lofiPreset } from './lofi.js?v=544';
import { bufferFeatures, guessDrumRow, splitToms } from './drumsort.js?v=544';
import { PROG_RHYTHMS, PROG_BARS, PROG_REPEATS, rhythmize, fitBars, beatsLabel, chordRepeats } from './progrhythm.js?v=544';
import { autoParts, PARTS } from './autoparts.js?v=544';
import { throwDice, DICE_AMOUNTS } from './dice.js?v=544';
import { hitDb, balanceKit } from './drumbalance.js?v=544';
import { springImpulse } from './spring.js?v=544';
import { Master, MASTER_SOUNDS } from './master.js?v=544';
import { MIC_WORKLET, Catcher, hearCatch, chordPcs, nearestIn, stepIn, barPlays, placeCatch, homeStep, PRE_ROLL } from './catcher.js?v=544';
import { RECORDER_WORKLET, framesBetween, soundSpan, encodeWav, peakOf, fadeOut, fadeOutGain } from './recorder.js?v=544';
import { Invention, parseSubject } from './invention.js?v=544';
import { ColtraneSolo, rhythmCell, cellNotes } from './coltrane.js?v=544';
import { BASS_STYLES, BASS_RATES, styleForSong, bassLine } from './bass.js?v=544';
import { readSongs, songSlots, EXAMPLE_SONGS } from './ireal.js?v=544';
import { saveImage, loadImage, saveBreakFolder, loadBreakFolder, saveTrackSample, deleteTrackSample, loadTrackSamples, saveSample, deleteSample, clearSamples, loadSamples, saveBreak, loadBreak, saveScore, deleteScore, loadScores, clearScores, loadData, saveData, listData, deleteData } from './samples.js?v=544';
import {
  BreakPlayer, SLICE_COUNTS, BREAK_STEPS, BREAK_BARS, BREAK_FX, ROLL_TYPES, MAX_ROLL, fitRate, rowTriggers, rowThisTime,
  inOrder, chop, randomize, resizePattern, peaks, equalPoints, sliceOffset, sliceAt, detectTransients,
  trimSamples, fadeEdges, migrateRow, B2_TRACK, TRACK_SAMPLES, EXTRA_TRACKS, emptyCell, trackColumn, keepTracks, reverseBuffer, isFilled, rollSpan, usableSlices, nearestStep, mpcOrder, removeSliceMarker, removeSliceOff,
} from './breaks.js?v=544';
import { ROLL_ROLES, ROLE, DEFAULT_ROLL_NOTES, THROWS, LiveRoll, rollStep, rollTypeOf, rollFxOf } from './liveroll.js?v=544';
import { PAD_BANKS, CONTROLS, DEFAULT_BANK_NOTES, padOfNote, noteOfPad, padAction, rebaseNotes } from './padbanks.js?v=544';
import { barRng, evolveDrums, evolveBreakRow, drumOverlay, breakRowChange } from './evolve.js?v=544';
import { nuMetalSong } from './nustyle.js?v=544';
import { sadeSong } from './sade.js?v=544';
import { miamiBassSong } from './miamibass.js?v=544';
import { ambientSong } from './ambient.js?v=544';
import { houseSong } from './house.js?v=544';
import { kraftwerkSong } from './kraftwerk.js?v=544';
import {
  MonoSynth, stepAction, writeStep, backStep, stepLabel, noteStep, restStep, holdStep, MAX_MONO_STEPS, SUB_MODES, PORTA_MODES,
} from './mono.js?v=544';

const $ = (id) => document.getElementById(id);
// Every audio file picker offers any kind of audio (and video, for its sound).
// The audio pickers offer every file: a sound saved without a suffix (a Mac AIFF, say) would be greyed
// out by a filter, and files are read by what's in them, not their names.
for (const id of ['sample-file', 'break-file', 'track-file', 'break-files-input']) document.getElementById(id).removeAttribute('accept');
const STORAGE_KEY = 'arp-seq-settings-v1';

// ---------------------------------------------------------------- state
const engine = new ArpSeqEngine();
const settings = {
  bpm: 120,
  sync: 'internal',
  clockOut: false,
  mode: 'up', // an arp mode, or 'coltrane': a solo line over the chords (coltrane.js)
  soloSpace: 20, // %: Coltrane solo, breath between phrases
  bachSubject: '', // your own subject for the Bach invention, as note names ('' = a new one each Play)
  soloBebop: 50, // %: bebop language (enclosures, runs) against pure pentatonics
  soloBuild: '2', // choruses the solo builds over ('0' = steady)
  soloRhythm: 60, // %: Coltrane solo, how often it leaves one note a step for mixed values (quarters, triplets, 16ths…)
  rate: '1/16',
  octaves: 1,
  gate: 50,
  swing: 0,
  latch: false,
  length: 4,
  steps: defaultSteps(),
  ploHand: null, // the PLO hand dealt into the sequencer: {cards: [{rank, suit}], strength}
  ploEvery: 0, // deal a new hand every so many bars while playing (0: by hand)
  reichProcess: 'off', // a gradual process gating the arp's notes (reich.js): off | build | cycle | phase
  reichPattern: 'clapping', // the pattern it builds toward (or phases)
  reichEvery: 2, // bars between its changes
  chordReichProcess: 'off', // the Chord rhythm's own process: its notes are the chord hits (off: the Euclidean pattern)
  chordReichPattern: 'clapping',
  chordReichEvery: 2,
  chordRevoice: false, // the chord rhythm re-voices a chord it strikes again (core.js revoiceStrike)
  theme: 'dark', // 'mac' (System 7) | 'light' | 'dark' | 'auto' (faceplate, following the system)
  synthOn: true,
  wave: 'sawtooth',
  cutoff: 2400,
  arpShape: 35,
  arpTimbre: 25,
  lpgMode: 'combo',
  arpResonance: 1.5,
  arpAttack: 4, // ms, arp oscillator 1
  arpRelease: 15, // ms of extra tail, arp oscillator 1
  osc2Attack: undefined, // ms, oscillator 2 (from oscillator 1's when unset: older saves shared one pair)
  osc2Release: undefined, // ms
  volume: 50,
  masterSound: 'polished', // the last stage's character (MASTER_SOUNDS); this device, as the Volume
  midiIn: '',
  midiIn2: '', // a second MIDI In device played at the same time (e.g. a pad controller and a keyboard)
  midiInCh: -1,
  keysVelSens: 30, // %: how much key velocity counts on the Arp channel (the arp, chords, bass line)
  // MIDI In channel per module (-1 = off): a claimed channel plays only that module.
  midiInChord: -1, // (older: the chord synth's channel; now each synth module has its own)
  midiInMono: -1,
  ...Object.fromEntries(SYNTHS.map((m) => [`midiInSyn${m}`, -1])), // MIDI In: each synth module's own channel
  midiInDrums: -1,
  midiInBreak: -1,
  midiMap: {}, // MIDI Learn: {'ch:cc': control key ('#id' or '@aria-label')}
  aftertouch: true, // polyphonic aftertouch / channel pressure shapes the synths
  bendRange: 2, // MIDI pitch bend: semitones at full throw
  keysStart: false, // a key pressed while stopped starts the transport (off: only Play does)
  midiSplit: true, // keyboard split on the Arp channel: notes from midiSplitNote up play midiSplitTo
  midiSplitNote: 56, // A♭3
  midiSplitTo: 'midiInSyn5', // a live module's key (a synth, or the mono synth)
  aftertouchDepth: 70, // %
  midiOut: '',
  midiOutCh: 0,
  baseOctave: 3,
  chordRoot: 0,
  osc2On: true,
  osc2Mode: 'invert',
  osc2Wave: 'square',
  osc2Transpose: 0,
  osc2Detune: 0,
  osc2Level: 70,
  osc2MidiCh: -1,
  osc2Shape: 50,
  osc2Timbre: 40,
  osc2Lpg: 'combo',
  osc2Cutoff: 2400,
  osc2SyncCutoff: true,
  osc2Resonance: 1.5,
  osc2Mod: 'off', // oscillator 2 → oscillator 1: 'off' | 'am' | 'fm'
  osc2ModDepth: 30,
  osc2BassStyle: 'auto', // with the Bass line sequence: a BASS_STYLES key
  osc2BassRate: 'auto', // the bass line's note value (BASS_RATES): 'auto' = the style's own
  osc2BassInv: false, // the bass line follows the chords' inversions (C/E: E in the bass), not their roots
  chordSyncopate: false, // a chord hit in the last 8th before the progression moves on plays the next chord
  chordTie: false, // a syncopated chord holds over the bar line instead of being struck again on the downbeat
  tuningKey: 'auto', // the key's tonic for Just tuning: 'auto' (the progression's first chord) or 0–11
  tuningPure: true, // with Just tuning: no deliberate detuning, vibrato or chorus wobble
  tuning: 'equal', // 'equal' | 'just' | 'just7': adaptive just intonation to the chord now playing
  humanize: 0, // 0–100: random timing and level variation for every section
  delayMuted: false, // an effect's output muted (its sends keep feeding it)
  delayReturn: 100, // %: the mixer's Delay and Reverb return faders
  reverbReturn: 100,
  mixMute: {}, // the mixer's mutes for the sections: {arp: true, …}
  mixPan: {}, // the mixer's Pan for each strip, −100 (left) … 100 (right): {s1: −40, …}
  space3d: false, // the mixer's 3D: every strip placed in a room round you (HRTF)
  mixPos: {}, // …each strip's place there: {s1: {az, el, d}, …} (space3d.js)
  imgMotion: 'still', // the Image synth's rows in 3D: still, sweeping left to right, or orbiting
  mixPaths: {}, // 4D: recorded paths round the room, {s1: {bars, pts: [{f, az, el, d}]}}
  mixFollow: {}, // 4D: what the music moves, per strip: pitch (height), touch (nearness), chord (swing)
  pathBars: 2, // a new path's loop, in bars
  room: 50, // 5D: the room, 0 open air … 25 booth … 50 studio … 75 hall … 100 cathedral
  roomArr: false, // …and Arr shaping it by section
  mixCloud: {}, // 5D: each strip from a point (0) to a diffuse cloud (100)
  busCompOn: true, // the drum bus compressor (buscomp.js): percussion + break together
  busCompAttack: 30, // ms
  busCompRelease: '100', // ms, or a note value
  busCompRatio: 4,
  busCompGr: 2.5, // dB of gain reduction on the loud hits
  lofi: {}, // each module's lo-fi insert (a LOFI_PRESETS id; none: off)
  reverbMuted: false,
  harmMuted: false,
  arrBars: 4, // Arr: how often the arrangement changes
  arrABars: 0, // Arr's song form: section A for this many bars, then B (0: off, one part)
  arrBBars: 16, // …B for this many bars (a Breakdown, then a Build), then A again
  arrCBars: 0, // …then C for this many bars (0: none), arranged as A is (ending on a Drop)
  arrDBars: 0, // …then D (0: none), as B is (a Breakdown, then a Build); then A again
  arrAuto: 'off', // sections B, C and D composed from A (autoparts.js): 'off' (your own) | 'keep' | 'fresh' (new each time round)
  partsFrom: null, // …what they were composed from (a mark of section A), and your own B–D, put by meanwhile
  partsOwn: null,
  diceAmount: 'some', // how far a throw of the dice goes (dice.js)
  arrSynths: true, // Arr: moves and layers the arp and the chords over the synths, section by section
  scoreOn: false,
  scoreId: '', // the piece chosen in the Score player
  scoreVoices: {}, // {pieceId: ['arp' | 'chord' | 'mono' | 'off', …]} one per part
  scoreTranspose: 0,
  scoreSpeed: 1,
  scoreLoop: true, // (older saves) — now scoreMode
  scoreMode: null, // 'once' | 'loop' | 'list' (every piece in order) | 'shuffle'
  imgOn: false, // the Image synth: a picture played as music
  imgBars: 4, imgRows: 48, imgScale: 'chromatic', imgLow: 36, imgOctaves: 5, imgWave: 'sine', imgLevel: 60, imgGamma: 150, imgSmooth: 40, imgInvert: false,
  imgNotesTo: 'off', imgPick: 'brightest', imgThreshold: 30, imgMidiCh: 0, imgOwnSound: true, // the picture's notes on another synth
  imgMod1Src: 'brightness', imgMod1Dest: 'off', imgMod1Amt: 50, imgMod2Src: 'height', imgMod2Dest: 'off', imgMod2Amt: 50, // …and modulating
  imgBrush: '#ffffff', imgSize: 8, imgView: 'picture', // painting, and the view (this device)
  mmOn: false, mmMode: 'key', mmSpread: 4, mmMotion: 'free', mmPattern: 'chord', mmRate: '1/16', mmLen: '1/4', mmTarget: 'chord', mmMidiCh: 0, mmLow: 36, mmHold: false, mmB: false, mmBTarget: 'same', // Harmony mouse (mmB: its second point)
  sungLines: [], // lines sung in (Sing a line): {name, voice, bars, notes: [{beat, len, note, vel}]}, played as the 'Sung lines' piece
  singLatency: 0, // ms: how late singing arrives here (Calibrate: clap along); this device
  // The Mic catcher: sounds caught from the microphone, played back into the track.
  micHeadphones: true, // headphones on (the mic hears only you), or speakers (the track comes back into it); this device
  micSense: 50, // 0–100: how soft a sound it catches
  micCatch: 'all', // what it keeps: 'all', 'hit', 'tone', 'texture'
  micPlace: 'fits', // 'fits' (where its kind belongs) or 'played' (on the step it was played on)
  micPitch: 'chord', // tones: 'chord' (moved to the chord's notes, following it), 'key', or 'asis'
  micKeep: 8, // bars a catch plays before it fades out (0: until cleared)
  micLevel: 80, // its level
  singOpts: { bars: 2, grid: 0.25, snap: 'key', octave: 0, voice: 's2', click: true }, // Sing a line's choices
  monoKbOctave: 2, // the mono panel's little keyboard starts at C of this octave
  breakOff: [], // slices switched off (shift-click): not played, not picked by Evolve/Randomize
  recCountIn: 1, // bars of click before ● Rec (tracker, progression) and ● Take begin
  padThrough: false, // pads play on past their slice until the next hit (as the pattern's rows do)
  padTakeBars: 4, // the pads' ● Take: how long (0: until Stop)
  rollPads: false, // live rolls: pads 9–16 (and learnt MIDI notes) are roll rates and modifiers
  rollNotes: { ...DEFAULT_ROLL_NOTES }, // role -> MIDI note on the Breakbeat's channel (pad 1 = 36)
  padBankNotes: [...DEFAULT_BANK_NOTES], // each pad bank's pad 1, as a MIDI note (Set up banks)
  breakRollHold: true, // a roll keeps going until the next filled row (Polyend style); off = one step
  stableMode: false, // steadier playback (screen recording, slow devices): bigger buffer, earlier scheduling, lighter display
  audioOut: '', // the audio output device id ('' = the system default); this device only
  outputMode: 'mix', // 'mix': one stereo pair; 'split': each module on its own pair of a multichannel output
  breakStepsOpen: true, // the Breakbeat tracker's steps shown (a view choice, not part of scenes)
  breakTrimOpen: true, // the Breakbeat's trim controls shown (likewise)
  sendsOpen: {}, // each window's Sends row shown (false: folded), by section
  breakLibLast: '', // the break playing, if it's from your folder (its path in it)
  breakLibSettings: {}, // each folder break's own settings, by path: {break: {trim, bars…}, sample: {trim, fit…}}
  trackSlicing: {}, // the Breakbeat samples' slicing, per slot (1–8): {mode: whole|equal|transient, slices, sensitivity}
  breakTrim: { start: 0, end: 1 }, // the part of the loaded break that's used (fractions of the file)
  arpLevel: 100, // %: overall level of the arp (both voices)
  osc2Sound: 'west', // 'west' (the west-coast voice) | 'bass' (upright bass) | 'prodigy' (Moog Prodigy-style mono synth) | 'ob' (OB Brass)
  osc1Sound: 'west', // 'west' | 'ob' (OB Brass)
  osc1ObBrass: 55, osc1ObSwell: 40, osc1ObWarmth: 45, osc1ObDetune: 6, osc1ObRelease: 200, // OB Brass on arp voice 1
  osc2ObBrass: 50, osc2ObSwell: 60, osc2ObWarmth: 35, osc2ObDetune: 6, osc2ObRelease: 200, // OB Brass on arp voice 2
  ...prodigyDefaults, // the Prodigy's oscillators (with sync), filter, contours and glide
  bassTone: 45, // %
  bassDecay: 2200, // ms: how long a low E rings
  osc1Level: 100, // %: oscillator 1's own level (oscillator 2 has osc2Level)
  arpOn: true, // off: the arp and sequencer keep stepping (chords can follow) but play nothing
  chordOn: true,
  chordStrike: true, // Rhythm mode: a key pressed strikes the chord at once (then the rhythm carries on)
  chordKeys: true, // the keys you hold (Arp channel, keyboard, chord pads) play the chords too; off: the progression only
  chordRate: '1/8',
  chordSteps: 8,
  chordHits: 3,
  chordRotate: 0,
  chordWave: 'sawtooth',
  chordWave2: 'square',
  chordBlend: 50, // 0 = Wave 1 only, 100 = Wave 2 only
  chordDetune2: 7, // cents
  chordSub: 'off', // 'off' | 'square' | 'sine': one octave below the lowest chord note
  chordSubLevel: 60,
  chordPulseWidth: 50, // % — applies to whichever chord wave is Square
  chordPwmDepth: 40,
  chordPwmRate: 0.8, // Hz
  chordMode: 'rhythm', // 'rhythm' (Euclidean hits) | 'pad' (held, always on)
  padAttack: 5, // ms: a pad speaks at once (the synth's own attack shapes it from there)
  padRelease: 1500, // ms
  padGlide: 40, // ms: how a following pad slides between sequencer steps
  chordSound: 'analog', // 'analog' | 'ep' (DX7-style FM electric piano) | 'fmpad' (DX7-style FM pad) | 'ob' (OB-style brass)
  fmBright: 50, // %: FM modulation index
  fmBell: 50, // %: EP tine operator
  fmDecay: 2500, // ms: EP ring at middle C
  ...obDefaults, // OB Brass: Brass (filter envelope), Swell (ms), Warmth, Detune (cents)
  delayTime: '1/8D',
  delayFeedback: 35,
  delayTone: 4500,
  delayPingPong: true,
  delaySendArp: 30,
  delaySendChords: 0,
  delaySendDrums: 0,
  reverbSize: 2200, // ms of tail
  reverbPre: 20, // ms
  reverbTone: 7000,
  reverbCharacter: 'normal', // 'bright' | 'normal' | 'dark' | 'darker' (REVERB_CHARACTERS)
  // Effects automation (each section its own): a Move on the sends through the section
  // (FX_MOVES), its Depth, a delay Throw every so many bars (0: none) and on what, and Arr driving it.
  fxAuto: 'off', fxDepth: 60, fxThrow: 0, fxThrowWho: 'lead', fxArr: false,
  reverbSendArp: 25,
  reverbSendChords: 35,
  reverbSendDrums: 15,
  delaySendBass: 20,
  // Each send: before the section's fader (pre) or after it — e.g. delayPreDrums.
  // The breakbeat's sends (and Pre switches) start from the old shared Drums ones when unset.
  delaySendBreak: undefined, reverbSendBreak: undefined, harmSendBreak: undefined,
  delayPreBreak: undefined, reverbPreBreak: undefined, harmPreBreak: undefined,
  delayPreArp: false, delayPreChords: false, delayPreDrums: false, delayPreBass: false,
  reverbPreArp: false, reverbPreChords: false, reverbPreDrums: false, reverbPreBass: false,
  harmPreArp: false, harmPreChords: false, harmPreDrums: false, harmPreBass: false,
  delaySendImage: 0, reverbSendImage: 30, harmSendImage: 0, // the Image synth's own sends
  delayPreImage: false, reverbPreImage: false, harmPreImage: false,
  // Harmonizer (H949-style pitch shifter with feedback), a send effect like the delay and reverb.
  harmFunc: 'pitch', // the Function button: 'pitch' (Pitch Change group) or 'delay' (Delay group)
  harmPitchMode: 0, // 0 Norm, 1 Extend, 2 μPC, 3 Reverse
  harmDelayMode: 4, // 4 Delay, 5 Random, 6 Flange, 7 Reverse
  harmAlgorithm: 1, // splicing: 1 or 2 (smoother)
  harmRepeat: false,
  harmMicro: 8, // μPC: pitch ratio in 0.1% steps (8 = +0.8%)
  harmDelayLevel: 0, // %: the Delay output (plain delayed signal)
  harmPitch: 7, // semitones
  harmSpread: 0, // cents between left and right
  harmDelay: 80, // ms
  harmFeedback: 45, // %
  harmGrain: 60, // ms: Extend's segment length, or Random/Flange rate
  harmLevel: 80, // %: the Main output (processed)
  harmSendArp: 0,
  harmSendChords: 0,
  harmSendDrums: 25,
  harmSendBass: 0,
  reverbSendBass: 5,
  chordOctave: 0,
  chordGate: 80,
  chordLevel: 45,
  chordCutoff: 1800,
  chordResonance: 2,
  chordChorusMix: 50,
  chordChorusRate: 0.6,
  chordChorusDepth: 50,
  chordFollowSeq: false,
  chordGateArp: false,
  progOn: false,
  progLength: 4,
  progBars: 8, // the loop's length in bars of 4/4, however many chords (0: free, the chords as written)
  progRepeats: 'off', // chords struck again within their length when a rhythm is laid out (progrhythm.js): off | some | lots
  progRhythm: 'straight', // the changes' rhythm (progrhythm.js): straight on the bar lines, or pushed, laid back, mixed
  progSong: '', // the tune the progression came from (an iReal Pro chart), shown by the slots
  progStyle: '', // that tune's style ("Up Tempo Swing"), for the bass line's Auto style
  progOctave: 3,
  progModEvery: 0, // modulate every N rounds of the progression (0 = off)
  progFill: 'off', // a fill every few rounds: off | tonnetz | turnaround | mix
  progFillEvery: 4, // on the last of every N rounds
  progFillLength: 2, // how many of the last chords it replaces
  progFillChance: 100, // % chance a fill round fills
  progNegative: false, // the progression is mirrored (negative harmony)
  progNegativeTonic: null, // around this key's tonic–fifth axis
  progNegativeFrom: null, // the progression as written, while it's mirrored (Negative again brings it back)
  progNegAxis: 'tonic5', // Negative's axis: see NEGATIVE_AXES
  progNegVoicing: false, // Negative mirrors the voicing (in pitch), not just the notes' names
  tonnetzGen: { walk: 'smooth', length: 4, beats: 4, start: 'first', sevenths: false, close: true }, // the Tonnetz generator's choices
  progModBy: 2, // semitones per modulation
  progModAll: true, // the mono synth and held keys change key with the progression too
  progVoicing: 'set', // 'set': each chord's own inversion; 'smooth': nearest inversion to the last chord
  progRevoice: true, // a chord played again straight after itself moves to its next inversion
  progression: defaultProgression(),
  drumOn: false,
  drumKit: 'latin', // 'latin' | '808' | 'linn' | 'jazz' | 'user'
  drumFeel: undefined, // 'straight' | 'triplet' (jazz swing); set from the kit or preset when unset
  grooveAmount: 100, // how much of it (0–150 %)
  groove: 'straight', // the groove feel everything plays with (groove.js): samba, one drop, loose hip hop…
  drumPreset: 'Bossa Nova',
  drumRows: null, // the pattern being played (a preset, possibly edited)
  drumLevel: 70,
  drumMuted: {},
  drumMidiCh: -1,
  drumConds: {}, // per row: a trig condition per step ('' = always)
  drumLens: {}, // per row: its own loop length (polymeter)
  drumFillEvery: 0, // a fill bar every N bars (0 = off)
  drumTapMode: 'hits', // what tapping a cell does: 'hits' | 'cond'
  drumCondPick: '1:2',
  drumEvolve: 0, // 0–100: per-bar variation of the drums
  drumSlot: 'A', // pattern slot being edited (A–D)
  drumSlots: {}, // the other slots of the current kit: {B: {preset, rows, conds, lens}, …}
  breakSlot: 'A',
  breakSlots: {},
  songOn: false,
  songChain: ['A', 'A', 'B', 'A'], // one section (A–D) per bar; runs of the same make the song's blocks
  songAll: true, // the song moves every module through the sections (off: only drums and break)
  breakEvolve: 0, // 0–100: per-bar variation of the break pattern
  trackLevels: {}, // the breakbeat sample track's levels, % per slot (1–8)
  breakSlotSlicing: {}, // the other break slots' slicing: {A: {b1, b2, tracks}, …} (each section slices its own way)
  breakSlotEvolve: {}, // the other break slots' Evolve and volume settings: {A: {evolve, rolls, reverse, level, track1}, …}
  breakCustom: null, // slice points moved by hand: {key (what they were made for), points (fractions)}
  breakEvolveRolls: 'fast', // Evolve's rolls: 'fast' (32nds in the step), 'sixteenths' or 'eighths' (a stutter in 16ths or 8ths)
  breakEvolveReverse: true, // Evolve may reverse a step
  breakOn: false,
  breakSlices: 16,
  breakSteps: 32,
  arpMetric: '3:2', // Metric modulation's ratio (Arpeggiator, Percussion, Breakbeat): see METRIC_RATIOS
  drumMetric: '3:2',
  breakMetric: '3:2',
  arpMetricOn: false, // …and whether it's on (per section: a section can switch it in or out)
  drumMetricOn: false,
  breakMetricOn: false,
  metricLink: {}, // which of them are linked: {arp, drum, break}: pressing Metric (or a ratio) on one does it on all the linked ones
  breakBars: 2, // how long the loaded break is
  breakFit: true, // stretch the break to the tempo
  breakPitch: 0,
  breakLevel: 80,
  breakTrack1Level: 100, // Track 1 (the break's slices) on its own, % (the Level is the whole Breakbeat)
  break2: {}, // the second break's settings (BREAK_SET_KEYS), for the Break 2 track
  breakPattern: null, // tracker rows: {slice, vol, pitch, chance, roll, rollType, fx}
  breakSliceMode: 'equal', // 'equal' | 'transient' (slices start on detected hits)
  breakSensitivity: 50,
  chordMidiCh: -1,
};
// The synth modules (Synth 1–5), set up from the voices' defaults above: Synth 1 the arp's
// west-coast voice, Synth 2 line 2's, Synth 3 the chord synth's analog voice, Synth 4 OB Brass, Synth 5 the MS-20 lead.
migrateSynths(settings);
// The Analog poly and OB Brass start an octave up (+1 on the octave switch).
const OCT_UP_ENGINES = new Set(['analog', 'ob']);
for (const m of SYNTHS) if (OCT_UP_ENGINES.has(settings[synKey(m, 'Engine')])) settings[synKey(m, 'PolyOct')] = '1';
settings.polyOctUp = true;

// What every setting starts as, for scenes saved before a setting existed.
const DEFAULTS = structuredClone(settings);
// Tables filled in as the windows are built: empty to begin with.
Object.assign(DEFAULTS, { drumKitStore: {}, sampleLevels: {}, sampleTunes: {}, drumMix: {}, mixMute: {}, mixPan: {}, mixPos: {}, mixPaths: {}, mixFollow: {}, mixCloud: {}, lofi: {} });
// Settings that belong to this device or this moment, not to a scene.
const DEVICE_KEYS = [
  'theme', 'themeV2', 'themeV3', 'collapsed', 'showHelp', 'midiIn', 'midiIn2', 'midiInCh', 'midiOut', 'midiOutCh', 'volume', 'masterSound', 'synthOn',
  'keysVelSens', 'midiInChord', 'midiInMono', ...SYNTHS.map((m) => `midiInSyn${m}`), 'midiInDrums', 'midiInBreak', 'rollPads', 'rollNotes', 'padBankNotes', 'padThrough', 'padTakeBars', 'recCountIn', 'aftertouch', 'aftertouchDepth', 'bendRange', 'keysStart', 'midiSplit', 'midiSplitNote', 'midiSplitTo', 'midiMap',
  'sync', 'baseOctave', 'chordRoot', 'monoKbOctave', 'breakStepsOpen', 'breakTrimOpen', 'sendsOpen', 'breakLibLast', 'breakLibSettings', 'tonnetzGen', 'singOpts', 'singLatency', 'micHeadphones', 'imgBrush', 'imgSize', 'imgView', 'trackSlicing', 'audioOut', 'outputMode', 'stableMode', 'recBuffer',
];
// Live scene recall: each part of the page registers how to re-read its settings,
// in page order (repairs first, then controls, then drawing). See recallLive().
const recallHooks = [];
let recallKeys = null; // a partial recall (Worlds): the keys that changed, so a window can skip re-reading
/**
 * In a partial recall (Worlds, on the bar line), did none of a window's settings change? Then it
 * needn't re-read them (re-reading the lot every bar, inside the audio scheduler, stalled it long
 * enough for notes to be late). `test`: a key, a RegExp, or a predicate on keys.
 */
/**
 * Redraw a window's grid or rows: now, or, while sections switch on a bar line (inside the audio
 * scheduler: barLine), on the next frame, once, so the bar's notes aren't held up by drawing.
 */
let barLine = false;
const drawLater = new Map();
function drawSoon(key, fn) {
  if (!barLine) { fn(); return; }
  if (!drawLater.size) requestAnimationFrame(() => { const fns = [...drawLater.values()]; drawLater.clear(); for (const f of fns) f(); });
  drawLater.set(key, fn);
}
const recallSkips = (test) => {
  if (!recallKeys) return false;
  const hit = typeof test === 'string' ? (k) => k === test : test instanceof RegExp ? (k) => test.test(k) : test;
  for (const k of recallKeys) if (hit(k)) return false;
  return true;
};
const onRecall = (fn) => { recallHooks.push(fn); return fn; };
let pendingScene = null; // a recalled scene waiting for the next bar: {data, currentId, name}

try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  if (saved && typeof saved === 'object') {
    Object.assign(settings, saved);
    // Saved before the synth modules: the voices become Synth 1–5 (the defaults' synths go first).
    if (saved.s1Engine === undefined) { for (const k of SYNTHS.flatMap(synthKeys)) delete settings[k]; delete settings.chordSynths; migrateSynths(settings); }
    // The pad Attack's old starting value (600 ms) moves to the new one (5 ms), once: left where it
    // started, it was never chosen.
    if (saved.padAttack === 600 && !saved.padAttack5) settings.padAttack = 5;
    settings.padAttack5 = true;
    // The MS-20 used to start with the early filter, a 60 ms glide and the low-pass peak at 55: a
    // synth still on those starting values moves to the new ones (late filter, no glide, no peak), once.
    if (!saved.ms20Late) {
      for (const m of SYNTHS) {
        if (saved[synKey(m, 'MsFilter')] === 'early') settings[synKey(m, 'MsFilter')] = 'late';
        if (saved[synKey(m, 'MsGlide')] === 60) settings[synKey(m, 'MsGlide')] = 0;
        if (saved[synKey(m, 'MsLpPeak')] === 55) settings[synKey(m, 'MsLpPeak')] = 0;
      }
    }
    settings.ms20Late = true;
    // The Analog poly and OB Brass used to start at octave 0: one still there moves to +1, once.
    if (!saved.polyOctUp) {
      for (const m of SYNTHS) {
        if (OCT_UP_ENGINES.has(saved[synKey(m, 'Engine')]) && Number(saved[synKey(m, 'PolyOct')] ?? 0) === 0) settings[synKey(m, 'PolyOct')] = '1';
      }
    }
    settings.polyOctUp = true;
    // Saved when the chords played on one synth: that one.
    if (!Array.isArray(saved.chordSynths)) { delete settings.chordSynths; chordSynthsFrom(settings); }
    if (!Array.isArray(saved.arpSynths)) { delete settings.arpSynths; arpSynthsFrom(settings); } // …and the arp
    // Saved before OB Brass had its own Attack: each from its Swell, so it sounds as it did.
    for (const m of SYNTHS) if (saved[`s${m}ObAttack`] === undefined) delete settings[`s${m}ObAttack`];
    obAttacksFrom(settings);
  }
} catch { /* storage unavailable */ }
// Oscillator 2's attack and release used to be oscillator 1's: start from those, so a saved
// sound (or scene) keeps sounding the same.
const osc2EnvFromOsc1 = () => {
  if (!Number.isFinite(settings.osc2Attack)) settings.osc2Attack = settings.arpAttack;
  if (!Number.isFinite(settings.osc2Release)) settings.osc2Release = settings.arpRelease;
};
osc2EnvFromOsc1();
onRecall(osc2EnvFromOsc1);
// The percussion and the breakbeat used to share their effect sends ("Drums"): the
// breakbeat's own start from those, so older saves and scenes sound the same.
const breakSendsFromDrums = () => {
  for (const fx of ['delay', 'reverb', 'harm']) {
    if (!Number.isFinite(settings[`${fx}SendBreak`])) settings[`${fx}SendBreak`] = settings[`${fx}SendDrums`] ?? 0;
    if (typeof settings[`${fx}PreBreak`] !== 'boolean') settings[`${fx}PreBreak`] = !!settings[`${fx}PreDrums`];
  }
};
breakSendsFromDrums();
onRecall(breakSendsFromDrums);

let saveTimer;
/** Save settings, debounced for slider drags; `now` writes immediately. */
// ---- Two breaks. The Breakbeat's controls edit one at a time: its settings (BREAK_SET_KEYS)
// are in `settings` as usual, the other break's in settings.break2. While Break 2 is being
// edited they're swapped over, so what's saved (and put in scenes) is always put back the
// right way round first: Break 1's in `settings`, Break 2's in settings.break2.
let editBreak = 1;
const BREAK_SET_KEYS = ['breakTrim', 'breakBars', 'breakFit', 'breakPitch', 'breakSliceMode', 'breakSlices', 'breakSensitivity', 'breakCustom', 'breakOff', 'breakLibLast', 'breakTrack1Level',
  'breakEvolve', 'breakEvolveRolls', 'breakEvolveReverse']; // each break has its own Evolve too
function canonicalSettings() {
  if (editBreak === 1) return settings;
  const out = { ...settings, break2: {} };
  for (const k of BREAK_SET_KEYS) { out[k] = settings.break2?.[k]; out.break2[k] = settings[k]; }
  return out;
}
/** One of Break 1's settings (wherever it is just now). */
const b1Setting = (k) => (editBreak === 1 ? settings[k] : settings.break2?.[k] ?? DEFAULTS[k]);
/** One of Break 2's settings. */
const b2Setting = (k) => (editBreak === 2 ? settings[k] : settings.break2?.[k] ?? DEFAULTS[k]);
/** Set one of break `n`'s settings (wherever it is just now). */
function setBreakSetting(n, k, v) {
  if (n === editBreak) settings[k] = v;
  else { if (!settings.break2 || typeof settings.break2 !== 'object') settings.break2 = {}; settings.break2[k] = v; }
}

let undoWatch = null; // set once the windows' undo is built: notices each change (see undoScopes)
function save(now = false) {
  clearTimeout(saveTimer);
  undoWatch?.();
  const write = () => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(canonicalSettings())); } catch { /* ignore */ }
  };
  if (now) write();
  else saveTimer = setTimeout(() => { write(); renderSynthUsers(); }, 200); // (what plays on each synth may have changed)
}
// Don't lose a change made in the last moments before leaving or reloading.
window.addEventListener('pagehide', () => save(true));

function applyEngineSettings() {
  engine.setMode(MODES.includes(settings.mode) ? settings.mode : 'up'); // a solo mode still steps the engine
  engine.setOctaves(settings.octaves);
  engine.setLatch(settings.latch);
  engine.setLength(settings.length);
  settings.steps.forEach((s, i) => engine.setStep(i, s));
  settings.steps = engine.steps.map((s) => ({ ...s }));
}
applyEngineSettings();
onRecall(() => { if (!recallSkips(/^(mode|octaves|latch|length|steps)$/)) applyEngineSettings(); });

// Repair a stored progression (older saves have none, or a different shape).
/** A chord's length: in quarter beats (a 16th), from a 16th up to MAX_SLOT_BEATS. */
const okBeats = (b) => typeof b === 'number' && Number.isInteger(b * 4) && b >= 0.25 && b <= MAX_SLOT_BEATS;
onRecall(repairProgression)();
function repairProgression() {
  const fallback = defaultProgression();
  const saved = Array.isArray(settings.progression) ? settings.progression : [];
  settings.progression = fallback.map((def, i) => {
    const s = saved[i] || {};
    return {
      root: Number.isInteger(s.root) && s.root >= 0 && s.root < 12 ? s.root : def.root,
      type: s.type === 'rest' || CHORDS[s.type] ? s.type : def.type,
      beats: okBeats(s.beats) ? s.beats : def.beats,
      ...(okBeats(s.grid) ? { grid: s.grid } : {}), // its length as written (before the Rhythm moved its changes)
      inv: Number.isInteger(s.inv) && s.inv >= 0 && s.inv < INVERSIONS.length ? s.inv : 0,
      oct: SLOT_OCTAVES.includes(s.oct) ? s.oct : 0,
      ...(s.flat === true ? { flat: true } : {}), // spelled with a flat (from a chart)
    };
  });
}

// ---------------------------------------------------------------- audio + clocks
let ctx = null;
let synth = null;
let drums = null;
const choruses = {}; // each synth module's chorus (its input is where the synth's voices play)
const pwmLfos = {}; // each synth module's PWM LFO
const prodigies = {}; // each synth module's Prodigy voice (once its worklet has loaded)
const ms20s = {}; // each synth module's MS-20 voice (made the first time it plays)
const ms20Of = (m) => {
  if (!ms20s[m]) { ms20s[m] = new Ms20Voice(ctx, synOut(m)); for (const o of [ms20s[m].vco1, ms20s[m].vco2]) bendOf(m).connect(o.detune); }
  return ms20s[m];
};
// ---- Pitch bend: each synth module has a bend (cents) that every oscillator of its voices
// follows. While a voice is built (bending(m, …)), each oscillator the context makes is tied to it.
const bendSrcs = {};
const bendCents = {}; // synth m -> the bend held now (cents)
function bendOf(m) {
  if (!bendSrcs[m]) {
    const c = ctx.createConstantSource();
    c.offset.value = bendCents[m] || 0;
    c.start();
    bendSrcs[m] = c;
  }
  return bendSrcs[m];
}
let bendNow = null; // the bend the oscillators made just now follow
let bendHooked = null;
function bending(m, fn) {
  if (!ctx) return fn();
  if (bendHooked !== ctx) { // (once per audio context)
    bendHooked = ctx;
    const make = ctx.createOscillator.bind(ctx);
    ctx.createOscillator = () => { const o = make(); if (bendNow) bendNow.connect(o.detune); return o; };
  }
  const was = bendNow;
  bendNow = bendOf(m);
  try { return fn(); } finally { bendNow = was; }
}
/** Bend synth m by `cents` (a MIDI pitch bend), now. */
function bendSynth(m, cents, t) {
  bendCents[m] = cents;
  if (!ctx) return;
  bendOf(m).offset.setTargetAtTime(cents, Math.max(t, ctx.currentTime), 0.004);
  prodigies[m]?.bend?.(Math.pow(2, cents / 1200), t);
}
/** Synth m's MS-20 settings, as the voice reads them (its low-pass moved by the Image synth's modulation). */
function ms20Opts(m) {
  const o = {};
  for (const k of Object.keys(ms20Defaults)) o[k] = sv(m, k);
  if (imgModNow[`syn${m}`]) o.MsLp = modCutoff(`syn${m}`, o.MsLp);
  return o;
}
const trims = {}; // each synth module's engine trim (so every engine plays about as loud at the same Level)
/** Where synth `m`'s voices play: through its engine's trim into its chorus (dry when its Mix is 0). */
const synOut = (m) => trims[m];
/** Synth m's engine trim, for the engine it's on now. */
function applyTrim(m) { if (trims[m]) trims[m].gain.setTargetAtTime(engineTrim(synEngine(m)), ctx.currentTime, 0.02); }
// Each source plays into its own bus; the buses feed the mix and the effect sends.
const buses = {};
const sends = { delay: {}, reverb: {}, harm: {} }; // each send: {pre, post} gains (one is used)
const faders = {}; // each section's Level, after its solo gate
const pans = {}; // each section's place left to right (the mixer's Pan), before its fader
const rooms = {}; // …and in 3D: {flat, room, panner}: the stereo way or the 3D one, crossfaded
// Solo gates inside a section: arp voices 1 and 2 (in the arp's), and the Image synth and the
// chord layer's own sound (in the chords'), so each can be soloed on its own.
const gates = {};
let breakVolumesNow = null; // the break volumes last scheduled (see breakVolumesAt)
let master = null; // the last stage (master.js)
let harmIn = null; // sends mix here, into the Harmonizer worklet once it has loaded
const throwIn = {}; // the tracker's FX throws, per effect: gated with the breakbeat (mute, solo, Arr)
const trackPlayers = []; // Tracks 2–4 of the breakbeat tracker: one channel each
let harmOut = null;
let harmNode = null;
let delayFx = null;
let ctxStable = false; // whether the audio was started with the bigger (steadier) buffer
let outRouter = null; // separate outputs: {merger, gains: Map key -> gain} while split (see applyOutputRouting)
let reverbFx = null;
let playing = false;
const uiEvents = []; // {time, ...} drained by the animation loop

function ensureAudio() {
  if (!ctx) {
    // Steadier playback: a bigger buffer, so a busy device (screen recording) doesn't crackle.
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: settings.stableMode ? 'playback' : 'interactive' });
    ctxStable = !!settings.stableMode;
    synth = new Synth(ctx);
    synth.wave = settings.wave;
    synth.cutoff = settings.cutoff;
    master = new Master(ctx, { volume: settings.volume / 100, sound: settings.masterSound });
    synth.toMaster(master);
    // Each section: its solo gate (buses[x]) → its fader (the section's Level) → the mix.
    // Effect sends tap either after the fader (post) or, with Pre-fader on, before it
    // (after the solo gate, so soloing still works).
    makeRoomVerb();
    for (const k of [...SYNTHS.map((m) => `s${m}`), 'bass', 'perc', 'break']) {
      buses[k] = ctx.createGain();
      faders[k] = ctx.createGain();
      pans[k] = ctx.createStereoPanner();
    }
    pans.image = ctx.createStereoPanner();
    buses.drums = ctx.createGain(); // percussion + break after their faders, to the mix
    // Each synth module: its voices → its chorus → its solo gate (buses.sN) → its fader → the mix.
    // Each has its own PWM LFO (for its Analog engine's Square waves).
    for (const m of SYNTHS) {
      choruses[m] = new Chorus(ctx, buses[`s${m}`]);
      trims[m] = ctx.createGain();
      trims[m].gain.value = engineTrim(synEngine(m));
      trims[m].connect(choruses[m].input);
      const lfo = ctx.createOscillator();
      lfo.type = 'triangle';
      lfo.start();
      pwmLfos[m] = lfo;
      wireSpace(`s${m}`, buses[`s${m}`], faders[`s${m}`]);
      faders[`s${m}`].connect(synth.master);
    }
    SYNTHS.forEach(applySynthFx);
    // The Image synth: its own way to the mix (after its Level, gated by its Solo), with a
    // tap before its Level for pre-fader sends (gated the same way).
    gates.image = ctx.createGain();
    gates.image.connect(synth.master);
    gates.imageIn = ctx.createGain(); // the Image synth's sound, through its Pan, into its gate
    wireSpace('image', gates.imageIn, gates.image);
    gates.imagePre = ctx.createGain();
    for (const k of ['bass', 'perc', 'break']) wireSpace(k, buses[k], faders[k]);
    faders.bass.connect(synth.master);
    faders.perc.connect(buses.drums);
    faders.break.connect(buses.drums);
    applyPans(true);
    applyRoom();
    buses.drums.connect(synth.out);
    const taps = {
      // ("drums" is the percussion; the breakbeat has sends of its own)
      post: { ...Object.fromEntries(SYNTHS.map((m) => [`s${m}`, faders[`s${m}`]])), bass: faders.bass, drums: faders.perc, break: faders.break, image: gates.image },
      // (after the lo-fi insert, so the sends hear it too)
      pre: { ...Object.fromEntries(SYNTHS.map((m) => [`s${m}`, lofis[`s${m}`].out])), bass: lofis.bass.out, drums: lofis.perc.out, break: lofis.break.out, image: gates.imagePre },
    };
    applyFaders();
    delayFx = new Delay(ctx, synth.master);
    reverbFx = new Reverb(ctx, synth.master);
    applyMasterSound();
    // Harmonizer: the sends are wired now; the worklet joins when its module has loaded.
    harmIn = ctx.createGain();
    harmOut = ctx.createGain();
    harmOut.connect(synth.master);
    for (const [fx, input] of [['delay', delayFx.input], ['reverb', reverbFx.input], ['harm', harmIn]]) {
      for (const src of Object.keys(SEND_SOURCES)) {
        const pre = ctx.createGain();
        const post = ctx.createGain();
        pre.gain.value = 0;
        post.gain.value = 0;
        taps.pre[src].connect(pre).connect(input);
        taps.post[src].connect(post).connect(input);
        sends[fx][src] = { pre, post };
      }
      throwIn[fx] = ctx.createGain();
      throwIn[fx].connect(input);
    }
    ctx.audioWorklet?.addModule(new URL('./harmonizer-worklet.js?v=544', import.meta.url)).then(() => {
      harmNode = new AudioWorkletNode(ctx, 'harmonizer', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2] });
      harmIn.connect(harmNode).connect(harmOut);
      applyHarm();
    }).catch(() => { /* no AudioWorklet: the harmonizer stays silent */ });
    ctx.audioWorklet?.addModule(new URL('./prodigy-worklet.js?v=544', import.meta.url)).then(() => {
      for (const m of SYNTHS) prodigies[m] = new ProdigyVoice(ctx, synOut(m));
    }).catch(() => { /* no AudioWorklet: the Prodigy plays as the west-coast voice */ });
    applyFx();
    applySolo(true);
    applyLofis();
    applyBusComp();
    drums = new DrumSynth(ctx, buses.perc);
    monoSynth = new MonoSynth(ctx, buses.bass);
    { // 4D: the Mono's notes move it too (its Follow)
      const on = monoSynth.noteOn.bind(monoSynth);
      monoSynth.noteOn = (note, t, o = {}) => { spaceNote('bass', note, o.velocity ?? 0.8, t); return on(note, t, o); };
    }
    applyMono();
    breakPlayer = new BreakPlayer(ctx, buses.break);
    breakPlayer.setLevel(settings.breakTrack1Level / 100); // its own volume, Break vol (the break fader is the Level)
    for (let k = 0; k < EXTRA_TRACKS; k++) trackPlayers[k] = new BreakPlayer(ctx, buses.break);
    if (breakBuffer) breakPlayer.setBuffer(breakBuffer);
    // The other break's player (Break 2, unless that's the one being edited).
    parked.player = new BreakPlayer(ctx, buses.break);
    parked.player.setLevel((editBreak === 1 ? b2Setting : b1Setting)('breakTrack1Level') / 100);
    if (parked.buffer) parked.player.setBuffer(parked.buffer);
    decodeAllSamples();
    applyRoundRobins();
    drums.setLevel(1); // its Level is the percussion fader
    if (settings.imgOn) queueMicrotask(applyImage); // the Image synth, if it was left on
  }
  applyAudioOut();
  if (settings.outputMode === 'split' && !outRouter) applyOutputRouting();
  // Safari's state after a phone lock or a call is "interrupted", not "suspended".
  if (ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => {});
  return ctx;
}

// ---- waking the sound after the phone sleeps
// iOS stops the audio when the screen turns off (or a call comes in) and only lets it
// resume from a touch. So: try when the page comes back, and again on the first touch.
/** Safari's audio session: 'playback' normally; 'play-and-record' while the microphone records
 * (a playback session isn't allowed to record, so iOS would refuse the microphone). */
function setAudioSession(type) {
  try { if (navigator.audioSession) navigator.audioSession.type = type; } catch { /* older Safari */ }
}
setAudioSession('playback');
function wakeAudio() {
  if (!ctx) return;
  if (ctx.state === 'closed') { // the page was frozen and the browser shut the audio down: start afresh
    save(true);
    location.reload();
    return;
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  if (playing && settings.sync === 'internal') timerWorker.postMessage(25); // restart its timer too
}
for (const type of ['pointerdown', 'touchend', 'keydown']) document.addEventListener(type, wakeAudio, true);
document.addEventListener('visibilitychange', () => { if (!document.hidden) wakeAudio(); });
window.addEventListener('pageshow', wakeAudio);
window.addEventListener('focus', wakeAudio);

const audioTime = () => (ctx ? ctx.currentTime : performance.now() / 1000);
// Map AudioContext time to performance.now() ms for timestamped MIDI output.
const toPerfMs = (t) => performance.now() + (t - audioTime()) * 1000;

/** Voice settings for arp oscillator 1 or 2 (each a monophonic west-coast voice). */
// The Image synth modulating other modules (see imagePulse): dest -> -1..1 just now.
let imgModNow = {};
/** A cutoff moved by the Image synth's modulation (up to 4 octaves either way). */
const modCutoff = (dest, hz) => (imgModNow[dest] ? Math.min(18000, Math.max(20, hz * 2 ** (imgModNow[dest] * 4))) : hz);
/** An amount (0..max) moved by it. */
const modAmount = (dest, v, max) => (imgModNow[dest] ? Math.min(max, Math.max(0, v + imgModNow[dest] * max)) : v);
// ---- The synth modules (Synth 1–5): every source plays its notes through these.
const sv = (m, k) => settings[synKey(m, k)];
const synEngine = (m) => sv(m, 'Engine');
/** Synth m's west-coast voice settings (its Cutoff moved by the Image synth's modulation). */
function westParams(m) {
  return {
    wave: sv(m, 'Wave'), cutoff: modCutoff(`syn${m}`, sv(m, 'Cutoff')), shape: sv(m, 'Shape') / 100, timbre: sv(m, 'Timbre') / 100,
    timbreEnv: sv(m, 'TimbreEnv') / 100, drift: pure() ? 0 : 3,
    lpg: sv(m, 'Lpg'), resonance: sv(m, 'Res'), detune: pure() ? 0 : sv(m, 'Detune'), attack: sv(m, 'Attack') / 1000, release: sv(m, 'Release') / 1000,
  };
}
/** Synth m's own modulation oscillator for `note` (null: off). */
function westMod(m, note) {
  const type = sv(m, 'ModType');
  const depth = sv(m, 'ModDepth') / 100;
  if (type === 'off' || !(depth > 0)) return null;
  // (FM: the low half of the knob for the gentle depths, where the useful ones are)
  return { type, wave: sv(m, 'ModWave'), note: Math.min(124, (sv(m, 'ModFollow') ? note : 48) + sv(m, 'ModTune')), depth: type === 'fm' ? depth * depth : depth };
}
/** Synth m's Analog poly oscillators (two waves blended, PWM from its own LFO). */
function analogLayers(m) {
  const [g1, g2] = blendGains(sv(m, 'ABlend') / 100);
  const pulse = { ...pulseOffsets(sv(m, 'AWidth'), sv(m, 'APwm')), lfo: pwmLfos[m] };
  return [
    { wave: sv(m, 'AWave1'), gain: g1, detune: 0, pulse },
    { wave: sv(m, 'AWave2'), gain: g2, detune: pure() ? 0 : sv(m, 'ADetune'), pulse },
  ];
}
const analogFilter = (m) => ({ cutoff: modCutoff(`syn${m}`, sv(m, 'ACutoff')), resonance: sv(m, 'ARes') });
/** Synth m's Analog poly envelopes: the amp's ADSR and the filter's (seconds, 0..1). */
const analogEnv = (m) => ({
  a: sv(m, 'AAttack') / 1000, d: sv(m, 'ADecay') / 1000, s: sv(m, 'ASustain') / 100, r: sv(m, 'ARelease') / 1000,
  env: sv(m, 'AEnv') / 100, fa: sv(m, 'AFAttack') / 1000, fd: sv(m, 'AFDecay') / 1000, fs: sv(m, 'AFSustain') / 100, fr: sv(m, 'AFRelease') / 1000,
  // Poly aftertouch: how far pressing in opens the filter (in 2-octave units), adds vibrato, lifts the level.
  at: { filter: (sv(m, 'AAtFilter') ?? 100) / 100, vib: (sv(m, 'AAtVib') ?? 0) / 100, level: (sv(m, 'AAtLevel') ?? 35) / 100 },
});
/** Synth m's FM sound (E.Piano or Pad). */
const fmOpts = (m) => ({
  kind: synEngine(m) === 'ep' ? 'ep' : synEngine(m) === 'organ' ? 'organ' : 'pad', level: 1, bright: sv(m, 'FmBright') / 100, bell: sv(m, 'FmBell') / 100,
  decay: sv(m, 'FmDecay') / 1000, spread: pure() ? 0 : 1, bite: (sv(m, 'OrgBite') ?? 60) / 100, click: (sv(m, 'OrgClick') ?? 50) / 100,
  // The organ's ADSR (the FM sounds keep their own shapes).
  ...(synEngine(m) === 'organ' ? {
    attack: (sv(m, 'OrgAttack') ?? 3) / 1000, orgDecay: (sv(m, 'OrgDecay') ?? 360) / 1000,
    orgSustain: (sv(m, 'OrgSustain') ?? 100) / 100, release: (sv(m, 'OrgRelease') ?? 70) / 1000,
  } : {}),
  // The FM Pad's poly aftertouch (the E.Piano and organ answer as they always have).
  ...(synEngine(m) === 'fmpad' ? { at: { bright: (sv(m, 'FmAtBright') ?? 50) / 100, vib: (sv(m, 'FmAtVib') ?? 0) / 100, level: (sv(m, 'FmAtLevel') ?? 30) / 100 } } : {}),
});
/** Synth m's OB Brass. */
const obOpts = (m) => ({
  brass: sv(m, 'ObBrass') / 100, detune: sv(m, 'ObDetune'), swell: sv(m, 'ObSwell') / 1000, ampAttack: sv(m, 'ObAttack') / 1000, release: sv(m, 'ObRelease') / 1000,
  decay: (sv(m, 'ObDecay') ?? 600) / 1000, sustainLevel: (sv(m, 'ObSustain') ?? 100) / 100,
  cutoff: modCutoff(`syn${m}`, sv(m, 'ObCutoff')), res: sv(m, 'ObRes') / 100, poles: Number(sv(m, 'ObPoles')), track: sv(m, 'ObTrack') / 100,
  fdecay: sv(m, 'ObFDecay') / 1000, fsustain: sv(m, 'ObFSustain') / 100, spread: pure() ? 0 : 1,
  atFilter: (sv(m, 'ObAtFilter') ?? 75) / 100, atVib: (sv(m, 'ObAtVib') ?? 0) / 100, atLevel: (sv(m, 'ObAtLevel') ?? 25) / 100,
});
/** Synth m's Prodigy settings, as the voice reads them (its cutoff modulated). */
function prodOf(m) {
  const p = prodigyOf(settings, m);
  if (imgModNow[`syn${m}`]) p.prodCutoff = modCutoff(`syn${m}`, p.prodCutoff);
  return p;
}
/** What plays on synth m (for its window), by the source settings. */
const synthOf = (v) => (typeof v === 'string' && /^s[1-9]$/.test(v) ? Number(v[1]) : Number(v) || 0);

/**
 * Play a struck note on synth `m`, `len` seconds long, in its engine. opts: level 0..1 (the
 * source's own), mono (a line's name: on a one-line engine its next note cuts this one), press
 * (aftertouch 0..1: brighter), mod (line 2 modulating a west-coast line 1), ring (an upright bass
 * rings on to its Decay, as a bassist's legato).
 */
// ---- Live controls: every note sounding on a synth is kept here with how to read its settings,
// so moving any of the synth's controls changes the notes already sounding (liveUpdate).
const sounding = Object.fromEntries(SYNTHS.map((m) => [m, new Set()]));
/** Keep a sounding note (a voice with update and end) of synth m's engine `engine`; `opts()` reads its settings now. */
function trackLive(m, engine, voice, opts) {
  if (!voice?.update) return voice;
  const set = sounding[m];
  if (set.size > 64) { const now = ctx.currentTime; for (const x of set) if (x.voice.end <= now) set.delete(x); }
  set.add({ engine, voice, opts });
  return voice;
}
let liveQueued = new Set();
/** Synth m's controls moved: every note sounding on it follows (at most once a frame while dragging). */
function liveUpdate(m) {
  if (!ctx) return;
  if (!liveQueued.size) requestAnimationFrame(() => { const ms = [...liveQueued]; liveQueued = new Set(); for (const k of ms) liveUpdateNow(k); });
  liveQueued.add(m);
}
function liveUpdateNow(m) {
  const now = ctx.currentTime;
  const engine = synEngine(m);
  for (const x of sounding[m]) {
    if (x.voice.end <= now) { sounding[m].delete(x); continue; }
    if (x.engine === engine) x.voice.update(x.opts(), now);
  }
  // The one-voice engines: the note they're playing.
  if (engine === 'ms20') ms20s[m]?.update(ms20Opts(m), now);
  if (engine === 'prodigy') prodigies[m]?.update(prodOf(m), now);
}

/** Synth m's octave switch (the chord engines), in semitones. */
const polyShift = (m) => (POLY_ENGINES.has(synEngine(m)) ? 12 * (Number(sv(m, 'PolyOct')) || 0) : 0);
/** A note moved by synth m's octave switch (kept in MIDI range, octaves at a time). */
function octaved(m, note) {
  let n = note + polyShift(m);
  while (n > 127) n -= 12;
  while (n < 0) n += 12;
  return n;
}

function synPlay(m, ...rest) { return ctx ? bending(m, () => synPlay0(m, ...rest)) : undefined; }
function synPlay0(m, note, velocity, time, len, { level = 1, mono = null, press = 0, mod = null, ring = false, slide = false } = {}) {
  if (!synth || !settings.synthOn || !choruses[m]) return;
  note = octaved(m, note);
  const e = synEngine(m);
  // `slide`: on a one-line engine, move the note still ringing on its line to this one instead of
  // striking again (the MS-20 already slides a note played over the last; the Prodigy glides, fast).
  if (slide && mono && (e === 'west' || e === 'bass') && synth.retune(mono, note, time)) return;
  spaceNote(`s${m}`, note, Math.max(velocity / 127, press), time);
  const out = synOut(m);
  const hitVel = press ? Math.min(127, Math.round(velocity * (1 + 0.35 * press))) : velocity;
  const open = (hz) => Math.min(16000, hz * Math.pow(2, 2 * press));
  if (e === 'analog') {
    const f = analogFilter(m);
    // The key's aftertouch (Arp channel), by the synth's Aftertouch row.
    const v = synth.play(note, velocity, time, len, { ...f, layers: analogLayers(m), level, out, adsr: analogEnv(m) });
    if (press) v.pressure(press, time);
    trackLive(m, e, v, () => { const g = analogFilter(m); return { cutoff: g.cutoff, resonance: g.resonance, layers: analogLayers(m), adsr: analogEnv(m) }; });
  } else if (e === 'ep' || e === 'fmpad' || e === 'organ') {
    // Struck at the hit, damped at the end of the gate (the pad swells in faster here).
    const v = synth.fmVoice(note, hitVel, time, { ...fmOpts(m), level, out, ...(e === 'fmpad' ? { attack: Math.min(0.15, len / 2), release: 0.5 } : {}) });
    if (press) v.pressure(press, time);
    v.release(time + len);
    trackLive(m, e, v, () => { const o = fmOpts(m); return { bright: o.bright, decay: o.decay, ...(o.at ? { at: o.at } : {}), ...(e === 'organ' ? { attack: o.attack, orgDecay: o.orgDecay, orgSustain: o.orgSustain, release: o.release } : {}) }; });
  } else if (e === 'ob') {
    const v = obVoice(ctx, synth.voices, note, velocity, time, { ...obOpts(m), out, level, pan: obNextPan(m) });
    if (press) v.pressure(press, time);
    v.release(time + len);
    trackLive(m, e, v, () => obOpts(m));
  } else if (e === 'bass') {
    const v = synth.playBass(note, velocity, time, ring ? Math.max(len, sv(m, 'BassDecay') / 1000) : Math.max(len, 0.05), {
      level, out, mono, tone: Math.min(1, sv(m, 'BassTone') / 100 + press * 0.5), decay: sv(m, 'BassDecay') / 1000,
    });
    trackLive(m, e, v, () => ({ tone: Math.min(1, sv(m, 'BassTone') / 100 + press * 0.5), decay: sv(m, 'BassDecay') / 1000 }));
  } else if (e === 'ms20') {
    const v = ms20Of(m);
    v.play(note, velocity, time, Math.max(len, 0.03), ms20Opts(m), level);
    if (press) v.pressure(press, time); // the key's aftertouch (Arp channel)
  } else if (e === 'prodigy' && prodigies[m]) {
    const p = prodOf(m);
    prodigies[m].play(note, velocity, time, Math.max(len, 0.05), slide ? { ...p, prodGlide: Math.max(p.prodGlide, 12) } : p, level);
  } else {
    // West-coast (and a Prodigy before its worklet has loaded).
    const w = westParams(m);
    const v = synth.playWest(note, velocity, time, len, { ...w, cutoff: open(w.cutoff), level, mono, mod: e === 'west' ? mod || westMod(m, note) : null, out });
    trackLive(m, 'west', v, () => { const x = westParams(m); return { ...x, cutoff: open(x.cutoff), mod: mod ? null : westMod(m, note) }; });
  }
}

/**
 * Hold a note on synth `m` until it's let go (a pad, MIDI in): {release(t), follow(semitones,
 * scale, t, glide), pressure?(p, t)}. On a one-line engine (west-coast, upright bass, Prodigy) a
 * new held note takes over from the last; a note lasts as long as it's held.
 */
function synHold(m, ...rest) { return bending(m, () => synHold0(m, ...rest)); }
function synHold0(m, note, velocity, time, { attack = null, release = null, level = 1, live = null } = {}) {
  note = octaved(m, note);
  spaceNote(`s${m}`, note, velocity / 127, time);
  const out = synOut(m);
  const e = synEngine(m);
  // A pad's own Attack and Release, as they are now (`live`), or as given.
  const ar = () => (live ? live() : { attack, release });
  if (e === 'analog') {
    const env = analogEnv(m);
    const v = synth.padVoice(note, velocity, time, { ...analogFilter(m), layers: analogLayers(m), level, out, attack: attack ?? env.a, release: release ?? env.r, adsr: env });
    return trackLive(m, e, v, () => {
      const g = analogFilter(m);
      const en = analogEnv(m);
      const { attack: a, release: r } = ar();
      return { cutoff: g.cutoff, resonance: g.resonance, layers: analogLayers(m), adsr: { ...en, a: a ?? en.a, r: r ?? en.r } };
    });
  }
  if (e === 'ep' || e === 'fmpad' || e === 'organ') {
    const v = synth.fmVoice(note, velocity, time, { ...fmOpts(m), level, out, ...(attack != null ? { attack } : {}), ...(release != null ? { release } : {}) });
    return trackLive(m, e, v, () => {
      const o = fmOpts(m);
      const { attack: a, release: r } = ar();
      const org = e === 'organ' ? { attack: o.attack, orgDecay: o.orgDecay, orgSustain: o.orgSustain, release: o.release } : {};
      return { bright: o.bright, decay: o.decay, ...org, ...(o.at ? { at: o.at } : {}), ...(a != null ? { attack: a } : {}), ...(r != null ? { release: r } : {}) };
    });
  }
  if (e === 'ob') {
    const v = obVoice(ctx, synth.voices, note, velocity, time, { ...obOpts(m), out, level, pan: obNextPan(m), attack, release: release ?? sv(m, 'ObRelease') / 1000 });
    return trackLive(m, e, v, () => {
      const { attack: a, release: r } = ar();
      return { ...obOpts(m), attack: a, release: r ?? sv(m, 'ObRelease') / 1000 };
    });
  }
  const line = `held${m}`;
  const LONG = 3600; // held until let go (an hour, as a ceiling: never in practice)
  if (e === 'ms20') {
    const v = ms20Of(m);
    const s = ms20Opts(m);
    v.play(note, velocity, time, LONG, s, level);
    const mine = v.heldUntil;
    return {
      release: (t) => { if (v.heldUntil === mine) v.release(Math.max(t, ctx.currentTime), s); },
      follow() {},
      pressure: (p, t) => { if (v.heldUntil === mine) v.pressure(p, t); }, // only while it's the note sounding
    };
  }
  if (e === 'prodigy' && prodigies[m]) {
    const p = prodigies[m];
    const s = prodOf(m);
    p.play(note, velocity, time, LONG, s, level);
    const mine = p.heldUntil;
    return { release: (t) => { if (p.heldUntil === mine) p.release(Math.max(t, ctx.currentTime), s); }, follow() {}, pressure() {} };
  }
  synPlay(m, note, velocity, time, LONG, { level, mono: line });
  const voice = synth.monoLines.get(line);
  return {
    release: (t) => { if (synth.monoLines.get(line) === voice) voice?.cut(Math.max(t, ctx.currentTime) + 0.02); },
    follow() {}, pressure() {},
  };
}

/** Line 2 modulating line 1 (a west-coast synth) at `modNote` (line 2's pitch), or null. */
function modSpec(modNote) {
  if (settings.osc2Mod === 'off' || settings.osc2ModDepth <= 0) return null;
  const m2 = settings.line2Synth;
  const west = synEngine(m2) === 'west';
  return {
    type: settings.osc2Mod,
    depth: settings.osc2ModDepth / 100,
    note: tuned(modNote), // in tune with the carrier, so AM/FM ratios stay pure
    detune: west && !pure() ? sv(m2, 'Detune') : 0,
    wave: west ? sv(m2, 'Wave') : 'sawtooth',
  };
}

// ---- adaptive just intonation: every pitched voice is tuned to pure ratios above the
// root of the chord playing now, and that root to a pure ratio above the key's tonic
// (the progression's first chord), so neighbouring chords keep their shared notes.
// The tonic stays on its equal-tempered pitch, so nothing drifts.

/**
 * The key's tonic for tuning: the Key setting (moved along by any modulation), or on
 * Auto the key the progression is in (autoTonic). null = no key (each root stays equal-tempered).
 */
function tonicPc() {
  if (settings.tuningKey !== 'auto' && Number.isInteger(Number(settings.tuningKey))) {
    return (((Number(settings.tuningKey) + (settings.progOn ? progShift : 0)) % 12) + 12) % 12;
  }
  if (!settings.progOn) return null;
  const tonic = autoTonic(settings.progression.slice(0, settings.progLength));
  return tonic === null ? null : (((tonic + progShift) % 12) + 12) % 12;
}

/**
 * The chord the tuning follows now, as an id "tonic|root|dim|pitch classes" (comparable
 * with ===): the progression's chord plus held keys, else the held keys; null for none.
 */
function chordRoot() {
  let notes = engine.notes.map((n) => n.note);
  if (!notes.length) notes = liveSynNotes(); // notes played live on the synths' own channels
  if (!notes.length && scoreSounding.length) notes = scoreSounding.map((s) => s.n); // the score's own harmony
  if (settings.progOn && progIndex >= 0) {
    const slot = slotOn(progIndex);
    if (slot && slot.type !== 'rest') {
      const root = (((slot.root + progShift) % 12) + 12) % 12;
      return tuningId(root, notes, DIM_TYPES.includes(slot.type));
    }
  }
  return tuningKeyFor(notes);
}

/** A tuning id for a chord given as MIDI notes (held keys, or an early syncopated chord). */
function tuningKeyFor(notes) {
  const root = chordRootPc(notes);
  if (root === null) return null;
  const pcs = new Set(notes.map((n) => ((n % 12) + 12) % 12));
  return tuningId(root, notes, isDimChord(pcs, root));
}

function tuningId(root, notes, dim) {
  const pcs = [...new Set(notes.map((n) => ((n % 12) + 12) % 12))].sort((a, b) => a - b);
  if (!pcs.includes(root)) pcs.push(root);
  return `${tonicPc()}|${root}|${dim ? 1 : 0}|${pcs.join('.')}`;
}

// Sweetened tunings, one per chord id: pitch class → cents from equal temperament
// (relative to the chord's root), chosen together for the fewest beats.
const sweetCache = new Map();
function clearSweet() { sweetCache.clear(); }

/** Pitch classes sounding now outside the chord (the mono note, a ringing arp note), to sweeten with it. */
function soundingPcs() {
  const out = [];
  if (monoGateOpen && monoMidiNote !== null) out.push(monoMidiNote % 12);
  if (arpTail) {
    out.push(arpTail.note % 12);
    if (arpTail.note2 !== null) out.push(arpTail.note2 % 12);
  }
  return out;
}

function sweetFor(id) {
  let ctxT = sweetCache.get(id);
  if (!ctxT) {
    const [t, r, , sig] = id.split('|');
    const root = Number(r);
    const pcs = [...sig.split('.').map(Number), ...soundingPcs()];
    ctxT = {
      root,
      rootShift: t === 'null' ? 0 : justCents(root, Number(t), 'just'), // the root in tune with the key
      map: sweeten(pcs, root, settings.tuning),
    };
    sweetCache.set(id, ctxT);
    if (sweetCache.size > 16) sweetCache.delete(sweetCache.keys().next().value);
  }
  return ctxT;
}

/** Cents to nudge `note` by, in the chord with tuning id `id`. */
function tuningCents(note, id = chordRoot()) {
  if (!id || settings.tuning === 'equal') return 0;
  const ctxT = sweetFor(id);
  const pc = ((Math.round(note) % 12) + 12) % 12;
  if (!ctxT.map.has(pc)) {
    // A note outside the chord (arp, mono, a passing key): the tuning that beats least
    // against everything already settled for this chord.
    ctxT.map = sweeten([pc], ctxT.root, settings.tuning, ctxT.map);
  }
  return ctxT.rootShift + ctxT.map.get(pc);
}

/** A note as the synths should play it: a fractional MIDI note, nudged to just intonation. */
function tuned(note, key = chordRoot()) {
  return note + tuningCents(note, key) / 100;
}

/** Pure: Just tuning with the deliberate detuning, vibrato and chorus wobble taken out. */
const pure = () => settings.tuning !== 'equal' && settings.tuningPure;

/** Apply Pure to what's set up once rather than per note (the chorus and the mono vibrato). */
function applyPure() {
  renderPure();
  SYNTHS.forEach(applySynthFx);
  applyMono();
}
function renderPure() {
  $('tuning-pure').checked = settings.tuningPure;
  $('tuning-pure').disabled = settings.tuning === 'equal';
  $('tuning-key').disabled = settings.tuning === 'equal';
}

/** The synths the arp plays on (any number, each playing every note), in order. */
const arpSynsHome = () => (Array.isArray(settings.arpSynths) ? settings.arpSynths : []).filter((m) => SYNTHS.includes(m)).sort((a, b) => a - b);
/** …as they are just now (Arr may move or layer them, section by section). */
const arpSyns = () => (arrOn && arrRoute ? arrRoute.arp : arpSynsHome());
/** The arp's line on synth m (a one-line engine cuts its own last note, not another synth's). */
const arpLine = (m) => `osc1:${m}`;

function playVoice(note, note2, velocity, time, gateLen, modNote, press = 0) {
  const on = toPerfMs(time);
  const off = toPerfMs(time + gateLen);
  // Arr has the arpeggiator out for now: it keeps its place, silently (MIDI too).
  const out = arrMuted.has('arp');
  // Line 1 on its synth (aftertouch on the key this note comes from: brighter); line 2 on its own.
  if (!out) {
    // On each of the arp's synths, each its own line (so one's next note cuts only its own).
    const mod = modSpec(modNote);
    for (const m of arpSyns()) {
      synPlay(m, tuned(note), velocity, time, gateLen, {
        level: (settings.arpLevel / 100) * (settings.osc1Level / 100), mono: arpLine(m), press, mod,
      });
    }
    midi.noteOn(note, velocity, on);
    midi.noteOff(note, off);
  }
  if (note2 === null || out) return;
  if (settings.osc2Level > 0) {
    synPlay(settings.line2Synth, tuned(note2), velocity, time, gateLen, {
      level: (settings.arpLevel / 100) * (settings.osc2Level / 100), mono: 'osc2', press, ring: true,
    });
  }
  if (settings.osc2MidiCh >= 0) {
    midi.noteOn(note2, velocity, on, settings.osc2MidiCh);
    midi.noteOff(note2, off, settings.osc2MidiCh);
  }
}

// Off-beat steps that are swung late have less room before the next step.
function gateLength(step, gatePct) {
  const room = step.stepNumber % 2 === 1 ? step.duration - step.delay : step.duration;
  return room * Math.min(gatePct / 100, 0.98);
}

// ---- Coltrane solo: the arp plays a pentatonic line over the chords instead of the
// held notes (coltrane.js); the arp's rate, gate, swing, steps and oscillator 2 still apply.
const solo = new ColtraneSolo();

/** The chord sounding now as {root, type}: the progression's, else worked out from held keys. */
function currentChord() {
  if (settings.progOn && progIndex >= 0) {
    const slot = slotOn(progIndex);
    if (!slot || slot.type === 'rest') return null;
    return { root: (((slot.root + progShift) % 12) + 12) % 12, type: slot.type };
  }
  return heldChord(engine.notes.map((n) => n.note));
}

/** A chord type for some held notes, from the intervals above their root. */
function heldChord(notes) {
  if (!notes.length) return null;
  const root = chordRootPc(notes);
  const pcs = new Set(notes.map((n) => (((n - root) % 12) + 12) % 12));
  const type = pcs.has(3)
    ? (pcs.has(6) && !pcs.has(7) ? (pcs.has(9) ? 'dim7' : pcs.has(10) ? 'hdim7' : 'dim') : pcs.has(10) ? 'min7' : 'min')
    : pcs.has(10) ? 'dom7' : pcs.has(11) ? 'maj7' : 'maj';
  return { root, type };
}

/**
 * What the solo needs to know at clock `pulse`: the next chord and how many steps are
 * left before it (for enclosures), and where it is in its build (intensity).
 */
function soloContext(pulse, rateKey = settings.rate, mono = false) {
  const rate = RATES[rateKey] || RATES['1/16'];
  // The Mono Synth's soloist has its own Space, Bebop and Build.
  const o = mono
    ? { space: settings.monoSoloSpace, bebop: settings.monoSoloBebop, build: settings.monoSoloBuild }
    : { space: settings.soloSpace, bebop: settings.soloBebop, build: settings.soloBuild };
  const ctx = {
    space: o.space / 100, bebop: o.bebop / 100, stepsPerBeat: PPQN / rate,
    next: null, stepsLeft: Infinity, intensity: 0.5,
  };
  const build = Number(o.build) || 0; // choruses to build over (0: steady)
  const at = progSlotAt(pulse);
  ctx.downbeat = pulse % (PPQN * 2) === 0; // beats 1 and 3
  if (at) {
    ctx.next = at.next;
    ctx.stepsLeft = Math.max(1, Math.ceil((at.end - pulse) / rate));
  }
  if (build) {
    // A chorus is once through the progression (8 bars without one); the build starts
    // again after its peak, like the next soloist.
    const choruses = at ? at.progress : pulse / (PPQN * 4 * 8);
    ctx.intensity = 0.1 + 0.9 * ((choruses % build) / build);
  }
  if (!mono) soloIntensity = ctx.intensity;
  return ctx;
}
let soloIntensity = 0.5;

function playArp(step, pulse = 0) {
  if (settings.mode === 'bach') return; // the invention plays the arp voice itself (inventionPulse)
  let ev = engine.next();
  if (!ev) return;
  // A gradual process (Reich): its rests strike nothing, its soft notes play softer.
  if (arpReich.on()) {
    const lv = reichLevel(arpReich.state, step.stepNumber);
    if (!lv) ev = { ...ev, rest: true, velocity: 0 };
    else if (lv < 1 && !ev.rest && ev.velocity) ev = { ...ev, velocity: Math.max(1, Math.round(ev.velocity * lv)) };
    uiEvents.push({ kind: 'reich', which: 'reich', time: step.time, pos: step.stepNumber % arpReich.state.mask.length });
  }
  if (settings.mode === 'coltrane' && settings.soloRhythm > 0 && Number.isInteger(PPQN / RATES[settings.rate])) {
    soloRhythmStep(step, pulse, ev);
    return;
  }
  if (settings.mode === 'coltrane') {
    const note = ev.rest ? null : solo.next(currentChord(), soloContext(pulse));
    if (note === null) {
      // A breath (or a step switched off): nothing struck.
      uiEvents.push({ kind: 'arp', time: step.time, off: step.time, ...ev, velocity: 0, note2: null });
      return;
    }
    // The line's note stands in for the arp's; oscillator 2 follows it (offset 0). It
    // plays harder as the solo builds.
    const velocity = Math.max(1, Math.min(127, Math.round(ev.velocity * (0.8 + 0.4 * soloIntensity))));
    ev = { ...ev, note, sourceNote: note, offset: 0, velocity, phraseEnd: solo.ended };
  }
  if (!settings.arpOn) {
    // Silent: still step, so the sequencer display and following chords keep moving.
    uiEvents.push({ kind: 'arp', time: step.time, off: step.time, ...ev, note2: null, silent: true });
    return;
  }
  let gateLen = gateLength(step, settings.gate);
  // A solo phrase's last note is held on (about a beat) into the breath after it.
  if (ev.phraseEnd) gateLen = Math.max(gateLen, step.duration * (PPQN / RATES[settings.rate]) * 0.9);
  if (ev.rest) {
    // Step switched off: strike nothing, but slide whatever tail is still ringing
    // to the note this step would have played (each oscillator its own way).
    const modNote = osc2Note(ev, settings.osc2Mode, settings.osc2Transpose);
    const note2 = settings.osc2On && settings.osc2Mode !== 'line' ? modNote : null;
    if (settings.synthOn && synth) {
      for (const m of arpSyns()) synth.retune(arpLine(m), tuned(ev.note), step.time, tuned(modNote));
      if (note2 !== null) synth.retune('osc2', tuned(note2), step.time);
      arpTail = { note: ev.note, note2, modNote, root: chordRoot() };
    }
    uiEvents.push({ kind: 'arp', time: step.time, off: step.time, ...ev, note2 });
    return;
  }
  // Oscillator 2's pitch for this step: heard if it's on, and used to modulate
  // oscillator 1 even when it's off (a pure modulator).
  const modNote = osc2Note(ev, settings.osc2Mode, settings.osc2Transpose);
  const note2 = settings.osc2On && settings.osc2Mode !== 'line' ? modNote : null; // a bass line plays on its own
  if (ev.velocity > 0) {
    // Aftertouch: pressing harder on a held key makes its arp notes louder and brighter.
    const press = arpPressureFor(ev.sourceNote);
    const velocity = Math.min(127, Math.round(humanLevel(ev.velocity) * (1 + 0.5 * press)));
    playVoice(ev.note, note2, velocity, step.time, gateLen, modNote, press);
    arpTail = { note: ev.note, note2, modNote, root: chordRoot() };
  }
  uiEvents.push({ kind: 'arp', time: step.time, off: step.time + gateLen, note2, ...ev });
}

// ---- The solo in mixed note values: each beat (or two) a rhythm cell (coltrane.js), its notes
// placed in time between the arp's steps where they fall. A step switched off still rests (the
// cell's notes that start in it are left out).
let soloCell = null; // {start (step), steps (long), notes: [{at, len}] in steps from its start}
function soloRhythmStep(step, pulse, ev) {
  const spb = PPQN / RATES[settings.rate]; // steps a beat
  const k = step.stepNumber;
  if (!soloCell || k < soloCell.start || k >= soloCell.start + soloCell.steps) {
    // A new cell on the beat; between beats (after a restart, say), a step on its own.
    const sc = soloContext(pulse);
    const room = Number.isFinite(sc.stepsLeft) ? sc.stepsLeft / spb : Infinity;
    const cell = k % spb === 0
      ? rhythmCell({ mix: settings.soloRhythm / 100, intensity: sc.intensity, plain: 1 / spb, room })
      : { d: [1 / spb], beats: 1 / spb };
    soloCell = { start: k, steps: cell.beats * spb, notes: cellNotes(cell).map((n) => ({ at: n.at * spb, len: n.len * spb })) };
  }
  const base = step.time - (step.delay || 0); // the step's place unswung
  const here = soloCell.notes.filter((n) => n.at >= k - soloCell.start - 1e-9 && n.at < k - soloCell.start + 1 - 1e-9);
  if (ev.rest || !settings.arpOn || !here.length) {
    uiEvents.push({ kind: 'arp', time: step.time, off: step.time, ...ev, velocity: 0, note2: null, silent: !settings.arpOn });
    return;
  }
  for (const n of here) {
    const note = solo.next(currentChord(), soloContext(pulse));
    if (note === null) continue; // a breath
    let at = base + (n.at - (k - soloCell.start)) * step.duration;
    // Swing, as the arp's: an 8th on the and of the beat comes late.
    const inBeat = (soloCell.start + n.at) % spb;
    if (Math.abs(inBeat - spb / 2) < 1e-9 && n.len <= spb / 2 + 1e-9) at += (settings.swing / 100) * 0.5 * (spb / 2) * step.duration;
    const lenSec = n.len * step.duration;
    // Longer values sung out, shorter ones at the Gate; a phrase's last note held on about a beat.
    let gateLen = lenSec * Math.min(n.len >= spb ? Math.max(settings.gate, 85) / 100 : settings.gate / 100, 0.98);
    if (solo.ended) gateLen = Math.max(gateLen, spb * step.duration * 0.9);
    const velocity = Math.max(1, Math.min(127, Math.round(ev.velocity * (0.8 + 0.4 * soloIntensity) * (n.at % spb === 0 ? 1 : 0.92))));
    const evN = { ...ev, note, sourceNote: note, offset: 0, velocity };
    const modNote = osc2Note(evN, settings.osc2Mode, settings.osc2Transpose);
    const note2 = settings.osc2On && settings.osc2Mode !== 'line' ? modNote : null;
    if (velocity > 0) {
      playVoice(note, note2, humanLevel(velocity), Math.max(ctx.currentTime + 0.002, at), gateLen, modNote, 0);
      arpTail = { note, note2, modNote, root: chordRoot() };
    }
    uiEvents.push({ kind: 'arp', time: at, off: at + gateLen, note2, ...evN });
  }
}

// ---- Bass line: oscillator 2 as the band's bassist. Each chord's line is planned as the
// chord starts (knowing the next chord) and played on the 8th-note grid.
let bassPlan = null; // {start, end, key, events: [{pulse, note, len (pulses)}]}
let bassLast = null; // the last bass note (written register), so each line carries on from it

/** The style in use: Auto follows the loaded song's style. */
const bassStyle = () => (settings.osc2BassStyle === 'auto' ? styleForSong(settings.progSong ? settings.progStyle : '') : settings.osc2BassStyle);

/**
 * Where the progression is at clock `pulse`: the slot (i), its start and end pulses,
 * its chord and the next one (modulation applied), and how far through the whole
 * progression the clock is (round + fraction). null with the progression off or empty.
 */
function progSlotAt(pulse) {
  if (!settings.progOn) return null;
  const slots = settings.progression.slice(0, settings.progLength);
  const total = slots.reduce((n, s) => n + s.beats, 0) * PPQN;
  if (!total) return null;
  const t = pulse % total;
  let at = 0;
  let i = 0;
  while (i < slots.length - 1 && at + slots[i].beats * PPQN <= t) { at += slots[i].beats * PPQN; i++; }
  const start = pulse - (t - at);
  const end = start + slots[i].beats * PPQN;
  // The chords as they play on their rounds (a fill round's, if it's one).
  const round = progressionRound(start, slots);
  const here = slotOn(i, round);
  const nextSlot = i + 1 < slots.length ? slotOn(i + 1, round) : slotOn(0, round + 1);
  return {
    i, start, end, round,
    chord: { root: (here.root + progShiftAt(start) + 120) % 12, type: here.type },
    next: { root: (nextSlot.root + progShiftAt(end) + 120) % 12, type: nextSlot.type },
    progress: pulse / total, // rounds played, with the fraction through this one
  };
}

/** Plan the bass from `pulse` to the end of the chord (or bar) it's in. null: nothing to play. */
function planBass(pulse) {
  const barBeats = 4;
  if (settings.progOn) {
    const at = progSlotAt(pulse);
    if (!at) return null;
    const { start, end, chord, next, i, round } = at;
    if (settings.osc2BassInv) {
      // The note each chord is voiced with in its bass (its inversion), modulation and all.
      const n = settings.progLength;
      chord.bass = voicedBass(voicingsOn(round)[i], progShiftAt(start));
      next.bass = voicedBass(i + 1 < n ? voicingsOn(round)[i + 1] : voicingsOn(round + 1)[0], progShiftAt(end));
    }
    return makePlan(start, end, chord, next, `p${i}|${start}|${chord.root}${chord.bass ?? ''}${chord.type}`, barBeats);
  }
  // No progression: follow the keys held, a bar at a time (a new chord starts a new line).
  const notes = engine.notes.map((n) => n.note);
  const held = heldChord(notes);
  if (!held) return null;
  const { root, type } = held;
  const bar = PPQN * barBeats;
  const end = (Math.floor(pulse / bar) + 1) * bar;
  const chord = { root, type, ...(settings.osc2BassInv ? { bass: pc12(Math.min(...notes)) } : {}) }; // (the lowest key held: its inversion)
  return makePlan(pulse, end, chord, chord, `${heldBassKey(notes)}|${type}`, barBeats); // ("h1|…" and "h10|…" apart)
}

/** The pitch class at the bottom of a voicing (null for none). */
const voicedBass = (v, shift = 0) => (v?.notes?.length ? pc12(Math.min(...v.notes) + shift) : null);
const pc12 = (n) => ((n % 12) + 12) % 12;
/** What the bass follows in the keys held: their chord's root (and, following inversions, the lowest key). */
const heldBassKey = (notes) => (notes.length ? `h${chordRootPc(notes)}${settings.osc2BassInv ? `/${pc12(Math.min(...notes))}` : ''}` : '');

function makePlan(start, end, chord, next, key, barBeats) {
  const beats = (end - start) / PPQN;
  const line = bassLine({ chord, next, beats, prev: bassLast, style: bassStyle(), barBeats, unit: BASS_RATES[settings.osc2BassRate] ?? null });
  return { start, end, key, events: line.map((e) => ({ pulse: start + Math.round(e.beat * PPQN), note: e.note, len: e.len * PPQN })) };
}

// Following the keys you hold, the bass waits for a new chord to settle (fingers never move all at
// once: a change passes through in-between chords, and maybe a moment with no keys down), then
// moves to it on the next beat, as a bassist would, instead of re-striking at every step.
const BASS_SETTLE = 0.07; // s a held chord must stay (since the last key moved) before the bass follows it
let bassKeyAt = -1; // audio time the last key was pressed or let go (the keys feed the bass)
let bassPending = null; // a changed chord waiting for its beat: {key, anchor (pulse)}
let bassStruck = -1; // audio time of the last bass note

function bassPulse(time, pulse, pulseDuration) {
  if (settings.osc2Mode !== 'line' || !settings.osc2On) { bassPlan = null; bassPending = null; return; }
  const n = engine.notes.map((x) => x.note);
  const heldKey = heldBassKey(n);
  let caught = null; // a first note caught a little late
  if (settings.progOn) {
    if (!bassPlan || pulse >= bassPlan.end || pulse < bassPlan.start) bassPlan = planBass(pulse);
  } else {
    // Following the keys: a changed chord counts once it has settled (hands never move all at once;
    // no keys down at all doesn't count, the line carries on). It belongs to the beat the last key
    // went down on, by what you hear: up to an 8th after a beat, that beat (its first note caught
    // at once, the rest on time); later, the next beat. Either way the line stays on the bar's grid.
    const now = ctx.currentTime;
    const settled = heldKey && now - bassKeyAt >= BASS_SETTLE ? heldKey : null;
    if (settled && (!bassPlan || !bassPlan.key.startsWith(`${settled}|`)) && bassPending?.key !== settled) {
      const keyPulse = pulse - (time - Math.max(0, bassKeyAt)) / pulseDuration;
      const pos = ((keyPulse % PPQN) + PPQN) % PPQN;
      let anchor = Math.round(keyPulse - pos + (pos <= PPQN / 2 ? 0 : PPQN));
      if (anchor < pulse - PPQN) anchor = Math.ceil(pulse / PPQN) * PPQN; // long since: from the next beat
      bassPending = { key: settled, anchor };
    }
    if (bassPending && pulse >= bassPending.anchor) {
      const from = bassPending.anchor;
      bassPending = null;
      bassPlan = planBass(from);
      if (bassPlan && from < pulse) caught = [...bassPlan.events].reverse().find((ev) => ev.pulse >= from && ev.pulse < pulse) || null;
    } else if (bassPlan && (pulse >= bassPlan.end || pulse < bassPlan.start)) {
      bassPlan = pulse % PPQN === 0 && n.length && !bassPending ? planBass(pulse) : null; // a new bar (with keys down) carries on
    }
  }
  if (!bassPlan) return;
  if (caught) {
    // The first note of a chord caught a little late: right away (not at the clock's look-ahead),
    // but never before its own beat; if that's still to come, it takes the beat's place (the line is
    // monophonic, so it replaces the old chord's note there), for what's left of it.
    bassLast = caught.note;
    const at = Math.max(ctx.currentTime + 0.005, time - (pulse - caught.pulse) * pulseDuration);
    const left = Math.max(0.05, (caught.pulse + caught.len - pulse) * pulseDuration + (time - at));
    // The old chord's note struck on this beat just now (the keys came a moment late): the new
    // note takes it over without striking again, where the bass synth can slide (a one-line engine).
    playBassNote(caught.note + settings.osc2Transpose, 100, at, left * 0.95, at - bassStruck < 0.3);
  }
  for (const ev of bassPlan.events) {
    if (ev.pulse !== pulse) continue;
    bassLast = ev.note;
    const velocity = humanLevel(ev.pulse === bassPlan.start ? 104 : 92);
    // Swing, as the arp's: off-beat 8ths (or 16ths) played late.
    const unit = BASS_RATES[settings.osc2BassRate];
    let late = 0;
    if (unit === 0.5 && pulse % PPQN === PPQN / 2) late = (settings.swing / 100) * 0.5 * (PPQN / 2) * pulseDuration;
    if (unit === 0.25 && pulse % (PPQN / 2) === PPQN / 4) late = (settings.swing / 100) * 0.5 * (PPQN / 4) * pulseDuration;
    const at = human({ time: time + late, duration: (PPQN / 2) * pulseDuration }).time;
    const len = ev.len * pulseDuration * 0.95 - late;
    if (settings.progOn) playBassNote(ev.note + settings.osc2Transpose, velocity, at, len);
    else bassWhenDue(bassPlan.key, ev.note + settings.osc2Transpose, velocity, at, len);
  }
}

// Following the keys, each note is decided just before it sounds, not at the clock's look-ahead
// (0.12 s or more ahead): a chord changed on the beat, a moment early or late, then gets one note,
// the new chord's, instead of the old chord's root and then the new one straight after. While keys
// are still moving it waits for them, a little past its beat at most.
const BASS_WAIT = 0.09; // s past its time a note waits for the keys to settle
function bassWhenDue(key, note, velocity, time, len) {
  const check = () => {
    if (!playing || bassPlan?.key !== key) return; // a new chord's line has taken over (it plays its own first note)
    const now = ctx.currentTime;
    const moving = now - bassKeyAt < BASS_SETTLE;
    const held = heldBassKey(engine.notes.map((x) => x.note));
    const changed = held && !key.startsWith(`${held}|`); // (no keys down: the line carries on)
    if (changed && !moving) return; // a new chord, settled: its line catches its first note
    if (moving && now < time + BASS_WAIT) { setTimeout(check, 10); return; }
    if (changed) return; // a new chord still forming: likewise, once it settles
    const at = Math.max(time, now + 0.005);
    playBassNote(note, velocity, at, Math.max(0.05, len - (at - time)));
  };
  setTimeout(check, Math.max(0, (time - ctx.currentTime - 0.015) * 1000));
}

/** Line 2's bass line (and anything else asking for line 2's synth): a note on line 2's synth. */
function playBassNote(note, velocity, time, len, slide = false) {
  if (note < 0 || note > 127 || arrMuted.has('arp')) return;
  if (settings.osc2Level > 0) {
    synPlay(settings.line2Synth, tuned(note), velocity, time, Math.max(len, 0.05), {
      level: (settings.arpLevel / 100) * (settings.osc2Level / 100), mono: 'osc2', slide,
    });
  }
  bassStruck = time;
  if (settings.osc2MidiCh >= 0) {
    midi.noteOn(note, velocity, toPerfMs(time), settings.osc2MidiCh);
    midi.noteOff(note, toPerfMs(time + len), settings.osc2MidiCh);
  }
  uiEvents.push({ kind: 'bass', time, note });
}

let arpTail = null; // the arp note still ringing: {note, note2, modNote, root it was tuned to}

/**
 * Just intonation: when the chord changes under a ringing arp note (or a tail sliding
 * on a muted step), glide it to its tuning in the new chord. Synth.retune ignores a
 * line that has already finished.
 */
function retuneArp(time) {
  if (!arpTail || !synth || !settings.synthOn) return;
  const root = chordRoot();
  if (root === arpTail.root) return;
  arpTail.root = root;
  const { note, note2, modNote } = arpTail;
  let ringing = false;
  for (const m of arpSyns()) ringing = synth.retune(arpLine(m), tuned(note, root), time, tuned(modNote, root)) || ringing;
  const ringing2 = note2 !== null && synth.retune('osc2', tuned(note2, root), time);
  if (!ringing && !ringing2) arpTail = null; // both finished: nothing left to retune
}

// Chord layer: repeats the held chord on the hits of its own Euclidean rhythm,
// alongside the arpeggiator. It only follows the sequencer if asked to.
// ---- Pad mode: the chord layer holds the current chord, always on. Each 16th it
// compares what should sound with what does: new notes swell in, old ones fade.
const padVoices = new Map(); // key ('n:60', 'sub:36') -> voice handle

/** The chords' synth, and its sub (dark, under it, kept out of its chorus so the bass stays tight). */
/** The synths the chords play on (any number of them, each playing the whole chord), in order. */
const chordSynsHome = () => (Array.isArray(settings.chordSynths) ? settings.chordSynths : []).filter((m) => SYNTHS.includes(m)).sort((a, b) => a - b);
/** …as they are just now (Arr may move or layer them, section by section). */
const chordSyns = () => (arrOn && arrRoute ? arrRoute.chords : chordSynsHome());
/** The first of them: where the sub goes. */
const chordSyn = () => chordSyns()[0] || 0;
const subFilter = () => ({ cutoff: synEngine(chordSyn()) === 'analog' ? analogFilter(chordSyn()).cutoff : 1800, resonance: -3 });
/** The sub's own Attack and Release as they are now. */
const padAR = () => ({ attack: settings.padAttack / 1000, release: settings.padRelease / 1000 });
/** The chords' synths that can be heard (their Level, or a pre-fader send). */
const chordSynsHeard = () => chordSyns().filter((m) => audible(`s${m}`));
/** Chords heard at all: their Level, and their synth's (or a pre-fader send taking it). */
const chordsAudible = () => settings.chordLevel > 0 && chordSynsHeard().length > 0 && !arrMuted.has('chords');

function releasePads(time) {
  for (const v of padVoices.values()) v.release(time);
  padVoices.clear();
  padChordKey = null;
}

// Each new chord (a progression slot starting, or the held notes changing). A synth whose envelope
// decays strikes every note of it again, the notes it shares with the last chord too: held over,
// they'd have died away, and the chord would come in with notes missing.
let padStrikes = 0; // counts the progression's chord starts
let padChordKey = null;
let padChordPcs = ''; // the held chord's pitch classes
/** Whether synth m's held notes fade while held (so a new chord strikes them all again). */
function padDecays(m, sub = false) {
  const e = synEngine(m);
  if (sub) return e === 'analog' && sv(m, 'ASustain') < 100;
  if (e === 'analog') return sv(m, 'ASustain') < 100;
  if (e === 'ob') return (sv(m, 'ObSustain') ?? 100) < 100;
  return e === 'ep' || e === 'west' || e === 'bass';
}

const PAD_SETTLE = 0.06; // s: keys landing within this of each other are one chord
let padSettleTimer = null;
function updatePad(time) {
  if (!synth || !settings.synthOn || !settings.chordOn || settings.chordMode !== 'pad' || !chordsAudible()) {
    if (padVoices.size) releasePads(time);
    return;
  }
  // Notes are keyed by the chord as held; following the sequencer slides them (padFollow).
  const notes = chordVoicing(chordHeld(), { octave: settings.chordOctave });
  // Every note on each of the chords' synths (keyed by synth and engine, so a change swaps them over).
  const want = new Map();
  for (const m of chordSynsHeard()) for (const n of notes) want.set(`n:${m}:${synEngine(m)}:${polyShift(m)}:${n.note}`, { ...n, m });
  const m0 = chordSyn();
  // The Sub follows the lowest key once the keys have settled: hands never land all at once, and
  // each in-between bottom note (a finger lifting, the next landing) would strike it again.
  // Meanwhile the one sounding stays.
  const subMoving = settings.chordKeys && notes.length && ctx && ctx.currentTime - bassKeyAt < PAD_SETTLE;
  if (subMoving) {
    for (const [key, v] of padVoices) if (v.sub) want.set(key, { keep: true, sub: true, m: v.m });
    clearTimeout(padSettleTimer);
    padSettleTimer = setTimeout(() => { if (ctx && playing) updatePad(ctx.currentTime + 0.005); }, PAD_SETTLE * 1000 + 10);
  } else if (settings.chordSub !== 'off' && notes.length && notes[0].note >= 12) {
    want.set(`sub:${m0}:${notes[0].note - 12}`, { note: notes[0].note - 12, velocity: notes[0].velocity, sub: true, m: m0 });
  }
  const chordKey = `${padStrikes}|${notes.map((n) => n.note).join(',')}`;
  const newChord = padChordKey !== null && chordKey !== padChordKey;
  // The same chord placed again in the progression strikes again, whatever its voicing (not a
  // one-chord loop going round).
  const pcs = [...new Set(notes.map((n) => n.note % 12))].sort((a, b) => a - b).join(',');
  const sameAgain = newChord && padChordKey.startsWith(`${padStrikes - 1}|`) && pcs !== '' && pcs === padChordPcs
    && settings.progOn && Math.min(settings.progLength, settings.progression.length) > 1;
  padChordKey = chordKey;
  padChordPcs = pcs;
  // A decaying sound strikes again on a new chord, but not for keys let go (nothing new played),
  // nor a note struck a moment ago (the rest of a chord's keys landing).
  const grew = [...want.keys()].some((k) => !padVoices.has(k) && !k.startsWith('sub:'));
  for (const [key, v] of padVoices) {
    const again = newChord && (sameAgain || (grew && padDecays(v.m, v.sub) && !(time - v.at < PAD_SETTLE) && !want.get(key)?.keep));
    if (!want.has(key) || again) { v.release(time); padVoices.delete(key); }
  }
  // Each synth plays the pad with its own envelope (a decaying one decays). The sub borrows the
  // Analog's envelope when the first chord synth is one, else it has its own Attack and Release.
  const subEnv = () => {
    if (synEngine(m0) !== 'analog') return padAR();
    const env = analogEnv(m0);
    return { attack: env.a, release: env.r, adsr: env };
  };
  const root = chordRoot();
  if (root !== padRoot && padVoices.size) { padRoot = root; padFollow(time, 0.04); } // the harmony moved: retune what's held
  padRoot = root;
  for (const [key, n] of want) {
    if (padVoices.has(key)) continue;
    const voice = n.sub
      ? bending(n.m, () => synth.padVoice(n.note, n.velocity, time, {
        ...subEnv(), ...subFilter(), wave: settings.chordSub, out: buses[`s${n.m}`],
        level: (settings.chordLevel / 100) * (settings.chordSubLevel / 100) * 1.4,
      }))
      : synHold(n.m, n.note, n.velocity, time, { level: settings.chordLevel / 100 });
    voice.m = n.m;
    voice.at = time;
    // A note joining mid-sequence starts where the others are (and in tune with the chord).
    voice.note = n.note;
    voice.sub = !!n.sub;
    voice.cents = 0; // built at equal temperament; padFollow adds the just-intonation offset
    padVoices.set(key, voice);
    padTune(voice, time, 0);
    if (!n.sub) voice.pressure?.(chordPressure(n.note), time); // a key already pressed in
  }
}

/** The sequencer's pitch offset and level for a following pad ([0, 1] when not following). */
function padStepState() {
  if (!settings.chordFollowSeq || engine.lastStepIndex == null) return [0, 1];
  const { offset, volume } = engine.currentStep;
  return [offset, volume / 100];
}

/** Pad following the sequencer: on each arp step, slide every held pad note to the step. */
function padFollow(time, glide = settings.padGlide / 1000) {
  for (const v of padVoices.values()) padTune(v, time, glide);
}

let padRoot = null; // the chord root the held pad is tuned to

/** Slide one pad voice to the sequencer step's offset and level, in just intonation to the chord. */
function padTune(v, time, glide) {
  const [semis, scale] = padStepState();
  const cents = v.note === undefined ? 0 : tuningCents(v.note);
  v.follow(semis + cents / 100, scale, time, glide);
}

/**
 * The notes a chord hit plays. With Syncopate on, a hit in the last 8th note before
 * the progression moves on plays the next chord early (anticipation), held keys included.
 */
let chordPushed = false; // the last chordSource() was an early (syncopated) next chord

/** The notes the chord layer plays: the progression's chord, with the keys you hold (Keys play the chords). */
const chordHeld = (progression = engine.progression) => (settings.chordKeys ? engine.notesWith(progression) : progression);

function chordSource(step) {
  chordPushed = false;
  if (!settings.chordSyncopate || !settings.progOn) return chordHeld();
  const pulse = step.stepNumber * RATES[settings.chordRate];
  const slots = settings.progression.slice(0, settings.progLength);
  const next = anticipatedSlot(pulse, slots);
  if (next < 0) return chordHeld();
  // The pushed chord is in the key of the round it belongs to (it may be the next one).
  const shift = progShiftAt(pulse + PPQN / 2);
  chordPushed = true;
  return chordHeld(progressionChord(shifted(voicingsOn(progressionRound(pulse + PPQN / 2, slots))[next]?.notes || [], shift)));
}

let chordStrikeKey = ''; // the chord the rhythm struck last (its notes), and how many times running
let chordStrikes = 0;
function playChord(step) {
  const source = chordSource(step);
  if (!source.length) return;
  const rhythmPos = step.stepNumber % settings.chordSteps;
  // A Reich process (its own row) takes the Euclidean pattern's place: its notes are the hits.
  const reich = chordReich.on() ? chordReich.state : null;
  const pattern = reich ? reich.mask : euclid(settings.chordHits, settings.chordSteps, settings.chordRotate);
  const reichLv = reich ? reichLevel(reich, step.stepNumber) : 1;
  const hit = reich ? reichLv > 0 : pattern[rhythmPos];
  if (reich) uiEvents.push({ kind: 'reich', which: 'chord-reich', time: step.time, pos: step.stepNumber % reich.mask.length });
  let gateLen = gateLength(step, settings.chordGate);
  // Gate past 100%: the hit holds over the steps after it (300% at 1/16: a dotted 8th), but lets go
  // just before the next hit, so stabs never run into each other.
  if (settings.chordGate > 100) {
    const want = settings.chordGate / 100;
    const isHit = (k) => (reich ? !!reich.mask[k % reich.mask.length] : !!pattern[k % settings.chordSteps]);
    let gap = 1;
    while (gap < Math.ceil(want) && !isHit(step.stepNumber + gap)) gap++;
    gateLen = step.duration * Math.min(want, gap * 0.98) - (step.stepNumber % 2 === 1 ? step.delay : 0);
  }
  if (hit && settings.chordSyncopate && settings.chordTie && settings.progOn) {
    const pps = RATES[settings.chordRate];
    const tie = chordTie(step.stepNumber, pps, settings.progression.slice(0, settings.progLength),
      (s) => !!pattern[((s % pattern.length) + pattern.length) % pattern.length]);
    if (tie.role === 'held') {
      // Already sounding from the pushed chord: just move the pattern display on.
      uiEvents.push({ kind: 'chord', time: step.time, off: step.time, rhythmPos, notes: [] });
      return;
    }
    if (tie.role === 'start') {
      // Hold until the end of the downbeat hit's gate, as if it were one long note.
      const d = tie.until;
      const delay = d % 2 === 1 ? (settings.swing / 100) * 0.5 * step.duration : 0;
      const downbeat = step.time - step.delay + (d - step.stepNumber) * step.duration + delay;
      gateLen = downbeat + gateLength({ stepNumber: d, duration: step.duration, delay }, settings.chordGate) - step.time;
    }
  }
  let notes = hit
    ? chordVoicing(source, {
      octave: settings.chordOctave,
      step: settings.chordFollowSeq ? engine.currentStep : null,
    })
    : [];
  // Re-voice repeats: the same chord struck again moves through its inversions.
  if (notes.length) {
    const key = source.map((n) => n.note).sort((a, b) => a - b).join();
    chordStrikes = key === chordStrikeKey ? chordStrikes + 1 : 0;
    chordStrikeKey = key;
    if (settings.chordRevoice) notes = revoiceStrike(notes, chordStrikes);
  }
  const on = toPerfMs(step.time);
  const off = toPerfMs(step.time + gateLen);
  const m = chordSyn();
  const heard = chordSynsHeard();
  const level = settings.chordLevel / 100;
  const sound = settings.synthOn && synth && chordsAudible();
  const sendMidi = (note, velocity) => {
    if (settings.chordMidiCh < 0) return;
    midi.noteOn(note, velocity, on, settings.chordMidiCh);
    midi.noteOff(note, off, settings.chordMidiCh);
  };
  // Just intonation: tuned to this chord's own root (an early, syncopated chord has its own).
  const root = chordPushed ? tuningKeyFor(source.map((n) => n.note)) : chordRoot();
  for (const { note: n0, velocity: v0 } of notes) {
    const velocity = humanLevel(Math.max(1, Math.round(v0 * reichLv))); // each chord note a little different, like fingers (softer for a Phase's soft notes)
    const note = tuned(n0, root);
    const midiNote = n0;
    // Poly aftertouch on the key this chord note comes from: brighter and a little louder.
    const press = chordPressure(n0);
    if (sound) for (const k of heard) synPlay(k, note, velocity, step.time, gateLen, { level, press });
    if (!arrMuted.has('chords')) sendMidi(midiNote, velocity);
  }
  // Sub: one octave under the lowest chord note, kept out of the chorus so the bass stays tight.
  const sub = settings.chordSub !== 'off' && notes.length && notes[0].note >= 12 ? notes[0] : null;
  if (sub) {
    if (sound && settings.chordSubLevel > 0) {
      synth.play(tuned(sub.note - 12, root), sub.velocity, step.time, gateLen, {
        ...subFilter(),
        wave: settings.chordSub,
        out: buses[`s${m}`],
        level: level * (settings.chordSubLevel / 100) * 1.4,
      });
    }
    if (!arrMuted.has('chords')) sendMidi(sub.note - 12, sub.velocity);
  }
  uiEvents.push({ kind: 'chord', time: step.time, off: step.time + gateLen, rhythmPos, notes });
}

// ---- chord progression: swaps the chord the arp and chord layer play, on the clock.
let progIndex = -1;
let progRound = 0; // which time round the progression is on (fills change some rounds' chords)

// ---- Fills: on a fill round the last chord or two are swapped (fill.js). Only the chords
// change, never the timing, so everything that times the progression reads the slots as set;
// what a slot plays on a round comes from roundPlay.
const NO_FILL = new Set();
const fillCache = new Map(); // signature -> {slots, filled, voicings}
function roundPlay(round) {
  const slots = settings.progression.slice(0, settings.progLength);
  if (settings.progFill === 'off') return { slots, filled: NO_FILL, voicings: null };
  const tonic = ['negative', 'mix'].includes(settings.progFill) ? writtenTonic(slots) : null; // negative harmony's axis
  const sig = [round, runSeed, tonic, settings.progNegAxis, !!settings.progNegVoicing, settings.progFill, settings.progFillEvery, settings.progFillLength, settings.progFillChance,
    settings.progOctave, settings.progVoicing, settings.progRevoice, slots.map((s) => `${s.root}.${s.type}.${s.beats}.${s.inv || 0}.${s.oct || 0}`).join(',')].join('|');
  let hit = fillCache.get(sig);
  if (!hit) {
    const f = fillRound(slots, round, {
      style: settings.progFill, every: settings.progFillEvery, length: settings.progFillLength, chance: settings.progFillChance, tonic,
      axis: settings.progNegAxis, voicing: !!settings.progNegVoicing, octave: settings.progOctave, // Negative's axis and voicing
    }, (r) => barRng(runSeed, r, 977));
    // A filled round is voiced as a whole (smooth voicing leads into and out of the fill).
    hit = { ...f, voicings: f.filled.size ? progressionVoicings(f.slots, settings.progOctave, settings.progVoicing, settings.progRevoice) : null };
    if (fillCache.size > 24) fillCache.clear();
    fillCache.set(sig, hit);
  }
  return hit;
}
/** The key the progression is written in: the tuning Key if one is set, else worked out from its chords. */
function writtenTonic(slots = settings.progression.slice(0, settings.progLength)) {
  if (settings.progNegative && Number.isInteger(settings.progNegativeTonic)) return settings.progNegativeTonic; // mirrored: its own key
  if (settings.tuningKey !== 'auto' && Number.isInteger(Number(settings.tuningKey))) return Number(settings.tuningKey);
  return autoTonic(slots);
}
/** The chord slot `i` plays on `round`. */
const slotOn = (i, round = progRound) => roundPlay(round).slots[i];
/** The voicings on `round` (the fill's, on a fill round). */
const voicingsOn = (round = progRound) => roundPlay(round).voicings || progVoicings();

let progShift = 0; // semitones the progression is modulated by right now

/** Semitones of modulation at clock `pulse`. */
function progShiftAt(pulse) {
  const slots = settings.progression.slice(0, settings.progLength);
  return modulationShift(progressionRound(pulse, slots), settings.progModEvery, settings.progModBy);
}

/** A slot's notes, modulated by `shift` semitones (kept within MIDI range). */
const shifted = (notes, shift) => notes.map((n) => n + shift).filter((n) => n >= 0 && n <= 127);

function stepProgression(time, pulse) {
  if (!settings.progOn) return;
  const slots = settings.progression.slice(0, settings.progLength);
  const i = progressionAt(pulse, slots);
  const shift = progShiftAt(pulse);
  const round = progressionRound(pulse, slots);
  const play = roundPlay(round);
  const fill = play.filled.has(i);
  if (i !== progIndex || round !== progRound) padStrikes++; // a chord starts (a decaying pad strikes it again)
  if (i === progIndex && shift === progShift && (round === progRound || !fill)) {
    progRound = round; // the same chord going round again: counted once, not on every pulse
    return;
  }
  progIndex = i;
  progShift = shift;
  progRound = round;
  engine.heldShift = settings.progModAll ? shift : 0;
  engine.setProgressionNotes(shifted((play.voicings || progVoicings())[i]?.notes || [], shift));
  uiEvents.push({ kind: 'prog', time, index: i, shift, fill: fill ? play.slots[i] : null });
}

/** Stop the progression feeding notes; it restarts from the current clock position. */
function resetProgression() {
  progIndex = -1;
  progShift = 0;
  engine.heldShift = 0;
  engine.setProgressionNotes([]);
}

/**
 * Humanize: a copy of a step moved slightly off the grid (each section gets its own
 * offset, so they don't all drift together). Never earlier than the audio clock allows.
 */
function human(step) {
  const off = humanizeOffset(settings.humanize / 100, step.duration);
  if (!off) return step;
  return { ...step, time: Math.max(ctx.currentTime + 0.002, step.time + off) };
}
/** How much of the groove feel (0–1.5). */
const grooveAmt = () => Math.min(GROOVE_MAX, Math.max(0, (settings.grooveAmount ?? 100) / 100));
const humanLevel = (v, max) => humanizeLevel(v, settings.humanize / 100, Math.random, max);

let lastPulse = null; // {pulse, time, dur}: the clock's latest pulse, to place a live hit on it
/** The clock's pulse (fractional) at audio time `t`. */
const pulseAtTime = (t) => (lastPulse ? lastPulse.pulse + (t - lastPulse.time) / lastPulse.dur : null);

function onPulse(time, pulse, pulseDuration) {
  lastPulse = { pulse, time, dur: pulseDuration };
  if (pendingTempo && pulse % (PPQN * 4) === 0) applyPendingTempo(); // (from the pulse after: this bar line keeps its place)
  if (recArm && !recArm.pre) countInPulse(time, pulse);
  // A recalled scene takes over on a bar's downbeat, before anything on it is scheduled.
  if (pendingScene && pulse % (PPQN * 4) === 0) applyPendingScene();
  if (pendingSections.size && pulse % (PPQN * 4) === 0) applyPendingSections();
  if (songLeads() && settings.songAll && pulse % (PPQN * 4) === 0) songSections(pulse);
  arrPulse(pulse, time);
  if (dicePending && pulse % (PPQN * 4) === 0) diceNow(); // (in the section this bar plays)
  fxAutoBeat(time, pulse); // the effects' automation (after any section change on this bar line)
  if (settings.ploEvery && pulse > 0 && pulse % (PPQN * 4 * settings.ploEvery) === 0) dealPlo(true); // a new hand on the bar
  arpReich.bar(pulse, time);
  chordReich.bar(pulse, time);
  spacePulse(time, pulse, pulseDuration);
  if (pulse % (PPQN * 4) === 0) worldsBar();
  if (settings.clockOut && settings.sync === 'internal') midi.clock(toPerfMs(time));
  // The groove feel: from here on, everything on this pulse plays where the feel puts it (each
  // 16th of the beat moved to its place; the beats themselves stay put).
  if (settings.groove && settings.groove !== 'straight') {
    const sixteenth = (PPQN / 4) * pulseDuration;
    time = Math.max(ctx?.currentTime ?? 0, time + grooveShift(settings.groove, (pulse % (PPQN * 4)) / (PPQN / 4), grooveAmt()) * sixteenth);
  }
  stepProgression(time, pulse);
  bassPulse(time, pulse, pulseDuration);
  inventionPulse(time, pulse, pulseDuration);
  recPulse(time, pulse, pulseDuration);
  auditionPulse(time, pulse);
  imagePulse(time, pulse, pulseDuration);
  mousePulse(time, pulse, pulseDuration);
  const swing = settings.swing / 100;
  // Arp first, so a chord that follows the sequencer uses the same step as the
  // arp note sounding with it.
  for (const m of Object.values(metric)) metricPulse(m, pulse);
  const step = metricOr(metric.arp, pulse, time, pulseDuration, RATES[settings.rate], swing);
  // Gate arp: arp steps only play while the chord rhythm is on a hit. Rests don't
  // advance the arp or the sequencer.
  const gated = settings.chordGateArp
    && !(chordReich.on()
      ? reichLevel(chordReich.state, Math.floor(pulse / RATES[settings.chordRate])) > 0 // (the chords' Process, if it's on)
      : patternAt(pulse, RATES[settings.chordRate], settings.chordHits, settings.chordSteps, settings.chordRotate).hit);
  if (step && !gated) {
    const hstep = human(step);
    playArp(hstep, pulse);
    if (settings.chordMode === 'pad') padFollow(hstep.time);
  }
  const cstep = pulseToStep(pulse, time, pulseDuration, RATES[settings.chordRate], swing);
  if (cstep) {
    if (settings.chordOn && settings.chordMode !== 'pad') playChord(human(cstep));
    else if (settings.chordGateArp && engine.notes.length) {
      // Keep the pattern display moving when only the gate is in use.
      uiEvents.push({ kind: 'chord', time: cstep.time, rhythmPos: cstep.stepNumber % settings.chordSteps, notes: [] });
    }
  }
  if (settings.scoreOn) playScorePulse(time, pulse, pulseDuration);
  if (settings.monoOn) {
    const mstep = pulseToStep(pulse, time, pulseDuration, RATES[settings.monoRate] || RATES['1/16'], swing);
    if (mstep) playMonoStep(human(mstep), pulse);
  }
  if (songLeads() && pulse % (RATES['1/16'] * DRUM_STEPS) === 0) {
    uiEvents.push({ kind: 'song', time, bar: Math.floor(pulse / (RATES['1/16'] * DRUM_STEPS)) });
  }
  // Pad: keep the held chord in step with the notes, every 16th (and a held mono note in tune).
  if (pulse % RATES['1/16'] === 0) {
    updatePad(time);
    retuneMono(time);
    retuneArp(time);
  }
  // (each its own clock under Metric modulation: always moved on, so it keeps its place)
  const dstep = metricOr(metric.drum, pulse, time, pulseDuration, RATES['1/16'], swing);
  const bstep = metricOr(metric.break, pulse, time, pulseDuration, RATES['1/16'], swing);
  if (dstep && settings.drumOn) playDrums(dstep);
  if (bstep && settings.breakOn) playBreakStep(human(bstep));
  if (catches.length) micPulse(time, pulse, pulseDuration, swing, lastPulse.time);
}

// ---- Metric modulation (Arpeggiator, Percussion, Breakbeat): a cheeky shift of the module's
// steps against the beat by a ratio (3:2 triplets, 2:3 dotted…). It comes in on the next beat,
// and switched off it slips back onto the grid where it would have been, on a beat.
const metric = Object.fromEntries(['arp', 'drum', 'break'].map((k) => [k, { k, key: `${k}Metric`, onKey: `${k}MetricOn`, on: false, v: 0 }]));
/**
 * Whether it should be on, and its ratio: the section's (a song playing the Percussion's or
 * Breakbeat's slots bar by bar uses each slot's own).
 */
function metricWant(m, pulse = lastPulse?.pulse ?? 0) {
  const slot = m.k === 'arp' ? null : songSlot(Math.floor(pulse / RATES['1/16']));
  const v = !slot ? null : m.k === 'drum' ? drumSlotVariation(slot) : breakSlotVariation(slot);
  return { on: v ? !!v.metricOn : !!settings[m.onKey], ratio: METRIC_RATIOS[v ? v.metric : settings[m.key]] || 1.5 };
}
function metricPulse(m, pulse) {
  if (pulse === 0) m.v = 0;
  const want = metricWant(m, pulse);
  m.ratio = want.ratio;
  if (want.on !== m.on && pulse % PPQN === 0) {
    m.on = want.on;
    m.v = pulse;
    requestAnimationFrame(renderMetric);
  }
}
const metricRatio = (m) => m.ratio || METRIC_RATIOS[settings[m.key]] || 1.5;
const METRIC_NAMES = { '3:2': '3:2 triplet', '2:3': '2:3 dotted', '4:3': '4:3', '3:4': '3:4', '5:4': '5:4 quintuplet', '2:1': '2:1 double', '1:2': '1:2 half' };
function renderMetric() {
  for (const m of Object.values(metric)) {
    if (!m.btn) continue;
    const want = !!settings[m.onKey];
    m.btn.setAttribute('aria-pressed', String(want));
    m.btn.classList.toggle('pending', playing && want !== m.on);
    m.sel.value = settings[m.key] in METRIC_RATIOS ? settings[m.key] : '3:2';
    m.link.setAttribute('aria-pressed', String(metricLinked(m)));
  }
}
const metricLinked = (m) => !!settings.metricLink?.[m.k];
/** The ones a press acts on: all the linked ones, if this one is linked. */
const metricGroup = (m) => (metricLinked(m) ? Object.values(metric).filter(metricLinked) : [m]);
function metricControl(k, anchor, name) {
  const m = metric[k];
  const wrap = document.createElement('span');
  wrap.className = 'metric-mod';
  m.btn = document.createElement('button');
  m.btn.className = 'metric-btn';
  m.btn.textContent = 'Metric';
  m.btn.title = `Metric modulation: the ${name}'s steps run against the beat by the ratio beside it (3:2 plays three steps in the time of two: triplets; 2:3 dotted). It comes in on the next beat; press again and it slips back onto the beat, where it would have been. The other parts keep the tempo. Each section keeps its own (on or off, and the ratio), so a section switch can bring it in or take it out.`;
  m.sel = document.createElement('select');
  m.sel.setAttribute('aria-label', `${name} metric modulation ratio`);
  for (const [v, l] of Object.entries(METRIC_NAMES)) m.sel.add(new Option(l, v));
  m.link = document.createElement('button');
  m.link.className = 'metric-link';
  m.link.textContent = 'Link';
  m.link.title = 'Link this Metric with the others linked (Arpeggiator, Percussion, Breakbeat): pressing Metric or choosing a ratio on one does it on all of them, and they come in and go out together, on the same beat';
  m.btn.addEventListener('click', () => {
    const on = !settings[m.onKey];
    for (const g of metricGroup(m)) {
      settings[g.onKey] = on;
      if (!playing) g.on = on; // stopped: straight away (it starts with the bar)
    }
    renderMetric();
    save();
  });
  m.sel.addEventListener('change', () => {
    for (const g of metricGroup(m)) settings[g.key] = m.sel.value;
    renderMetric();
    save();
  });
  m.link.addEventListener('click', () => {
    if (!settings.metricLink || typeof settings.metricLink !== 'object') settings.metricLink = {};
    const others = Object.values(metric).filter((g) => g !== m && metricLinked(g));
    settings.metricLink[m.k] = !metricLinked(m);
    // Joining a group: take on its state (and its place, if it's running), so they move as one.
    if (metricLinked(m) && others.length) {
      const lead = others[0];
      settings[m.onKey] = settings[lead.onKey];
      settings[m.key] = settings[lead.key];
      if (!playing || (m.on && lead.on)) { m.on = lead.on; m.v = lead.v; }
    }
    renderMetric();
    save();
  });
  wrap.append(m.btn, m.sel, m.link);
  anchor?.after(wrap);
}
metricControl('arp', $('rate').closest('label'), 'arpeggiator');
metricControl('drum', $('drum-on'), 'percussion');
metricControl('break', $('break-on'), 'breakbeat');
onRecall(renderMetric);
renderMetric();
function metricOr(m, pulse, time, pulseDuration, pps, swing) {
  if (!m.on) return pulseToStep(pulse, time, pulseDuration, pps, swing);
  return metricStep(m, pulse, time, pulseDuration, pps, metricRatio(m), swing);
}

// Percussion: one-bar 16th-note pattern, locked to the clock and swing.
// Evolve: a new seed each time Play starts; each bar's variation is derived from it.
let runSeed = (Math.random() * 2 ** 32) >>> 0;
let evolveCache = { bar: -1, rows: null, src: null, amount: -1 };
function evolvedDrumRows(stepNumber, rows, conds, evolve = settings.drumEvolve) {
  const amount = evolve / 100;
  if (amount <= 0) return rows;
  const bar = Math.floor(stepNumber / DRUM_STEPS);
  const c = evolveCache;
  if (c.bar !== bar || c.src !== rows || c.amount !== amount) {
    evolveCache = { bar, src: rows, amount, rows: evolveDrums(rows, amount, barRng(runSeed, bar), conds) };
  }
  return evolveCache.rows;
}

let arrOn = false; // Arr is arranging (see below)
/** Is Song choosing the sections? (Not while Arr plays its form with the auto parts.) */
const songLeads = () => settings.songOn && !(arrOn && settings.arrAuto !== 'off' && settings.arrABars);
/** Song mode: the slot for the bar containing `stepNumber`, or null when Song is off. */
function songSlot(stepNumber) {
  if (!songLeads() || !settings.songChain.length) return null;
  return settings.songChain[Math.floor(stepNumber / DRUM_STEPS) % settings.songChain.length];
}

function playDrums(step) {
  if (step.stepNumber % DRUM_STEPS === 0 && songLeads()) {
    uiEvents.push({ kind: 'song', time: step.time, bar: Math.floor(step.stepNumber / DRUM_STEPS) });
  }
  const voices = kitVoices();
  const data = drumSlotData(songSlot(step.realStep ?? step.stepNumber) || settings.drumSlot);
  const variation = drumSlotVariation(songSlot(step.realStep ?? step.stepNumber) || settings.drumSlot);
  const played = evolvedDrumRows(step.stepNumber, data.rows, data.conds, modAmount('drumEvolve', variation.evolve, 100));
  // Once a bar (and on the first step): tell the grid how this bar differs from what's on screen.
  if (step.stepNumber % DRUM_STEPS === 0 || !drumOverlayShown) {
    drumOverlayShown = true;
    uiEvents.push({ kind: 'drum-overlay', time: step.time, overlay: drumOverlay(settings.drumRows, played) });
  }
  const hits = drumHits(played, step.stepNumber, {
    conds: data.conds, lens: data.lens, muted: settings.drumMuted, voices,
    fill: isFillBar(step.stepNumber, variation.fill),
  });
  // The triplet feel (jazz) places each beat's four cells on the triplet: the
  // beat, the triplet's middle, the swung "and" at two-thirds, the last sixth. (The
  // Swing slider doesn't apply: the feel already is the swing.)
  const k = step.stepNumber % 4;
  const at = settings.drumFeel === 'triplet' ? step.time - step.delay + (TRIPLET_FEEL[k] * 4 - k) * step.duration : step.time;
  for (const { id, gain } of hits) {
    // Each row has its own level and tuning (the sample mixer, or the kit's mixer).
    const { level, tune: rowTune } = rowMix(id);
    const rowLevel = level / 100;
    // Humanize: each hit its own small push or drag and level.
    let t = settings.humanize > 0 ? human({ ...step, time: at }).time : at;
    // The groove feel: kick, snare and hats each in their place (a dragging snare…), its looseness, its accents.
    let feelGain = 1;
    if (settings.groove && settings.groove !== 'straight') {
      const gm = voices.find((v) => v.id === id)?.gm;
      t = Math.max(ctx.currentTime, t + grooveNudge(settings.groove, gm, Math.random, grooveAmt()) * step.duration);
      feelGain = grooveVel(settings.groove, step.stepNumber, grooveAmt());
    }
    if (drums && audible('drums') && rowLevel > 0 && !arrDrumOut(id)) {
      const v = humanLevel(gain * feelGain, 1.5); // (how hard: picks a sample row's velocity layer)
      if (drumRole(voices.find((x) => x.id === id)?.gm) === 'kick') master.kick(t, v * rowLevel * 1.2); // (the synths' lows step back for it)
      drums.play(id, t, v * rowLevel, rowTune, v);
    }
    if (settings.drumMidiCh >= 0) {
      const { gm } = voices.find((v) => v.id === id);
      midi.noteOn(gm, Math.min(127, Math.round(gain * 127)), toPerfMs(t), settings.drumMidiCh);
      midi.noteOff(gm, toPerfMs(t + 0.05), settings.drumMidiCh);
    }
  }
  uiEvents.push({ kind: 'drum', time: step.time, step: step.stepNumber, hits: hits.map((h) => h.id) });
}

const internalClock = new InternalClock({ getTime: audioTime, onPulse, bpm: settings.bpm });
// Steadier playback schedules further ahead, so a stall on the page doesn't make notes late.
let printing = false; // recording this app's sound with the extra buffer (see the Recorder)
const applyLookahead = () => { internalClock.lookahead = printing ? 1 : settings.stableMode ? 0.35 : 0.12; };
applyLookahead();
const externalClock = new ExternalClock({
  getTime: audioTime,
  onPulse,
  onStart: () => { engine.reset(); resetProgression(); setPlaying(true, { fromClock: true }); },
  onStop: () => setPlaying(false, { fromClock: true }),
});

// A worker-driven timer keeps the look-ahead scheduler running in background tabs.
const timerWorker = new Worker(URL.createObjectURL(new Blob(
  ['let id; onmessage = (e) => { clearInterval(id); if (e.data) id = setInterval(() => postMessage(0), e.data); };'],
  { type: 'text/javascript' },
)));
timerWorker.onmessage = () => internalClock.pump();

function setPlaying(on, { fromClock = false } = {}) {
  queueMicrotask(() => renderImgControl?.()); // (its status says whether it's playing)
  if (on === playing) return;
  playing = on;
  if (!on && pendingTempo) { pendingTempo = null; renderTempoMod(); } // (a modulation still waiting: called off)
  if (settings.sync === 'internal') {
    if (on) {
      ensureAudio();
      engine.reset();
      solo.reset();
      soloCell = null;
      monoSolo.reset();
      monoSoloCell = null;
      invention.reset();
      resetProgression();
      chordStrikeKey = ''; // (each run's first hit in its own voicing)
      arpReich.restart(); // (from the start of their processes)
      chordReich.restart();
      runSeed = (Math.random() * 2 ** 32) >>> 0; // each run evolves differently
      if (settings.clockOut) midi.send([0xfa]);
      internalClock.start();
      timerWorker.postMessage(25);
    } else {
      internalClock.stop();
      timerWorker.postMessage(0);
      if (settings.clockOut) midi.send([0xfc]);
    }
  } else if (!fromClock) {
    // Manual transport while following external clock (for sources that never send Start).
    if (on) { ensureAudio(); externalClock.continue(); } else externalClock.running = false;
  }
  if (!on) {
    if (pendingScene) queueMicrotask(applyPendingScene); // stopped before the bar came: switch now
    if (fxAutoLive) fxAutoRestore(); // the effects back as set
    scoreStart = null;
    scoreSounding.length = 0;
    synth?.panic();
    padVoices.clear(); // panic already silenced them
    for (const v of [...Object.values(ms20s), ...Object.values(prodigies)]) v.silence(); // the one-voice synths
    // Everything booked ahead (the scheduler works ~0.1 s in advance) is called off too, so no
    // stray hit sounds after Stop (or lands on the next start).
    if (ctx) {
      const now = ctx.currentTime;
      for (const p of new Set([breakPlayer, parked.player, ...trackPlayers])) p?.halt(now);
      for (const l of Object.values(lives)) l.run = null; // a roll held starts afresh on the next Play
      drums?.halt(now);
      haltTrackSamples(now);
      micHush();
    }
    imgSynth?.hush();
    $('img-head').hidden = true;
    monoSynth?.panic();
    monoGateOpen = false;
    monoMidiNote = null; // allNotesOff below releases it
    showMonoStep(-1);
    midi.allNotesOff();
    uiEvents.length = 0;
    breakRoll = null;
    breakStutter = null;
    breakStepTimes.length = 0;
    padSkip.clear();
    // Back to showing the patterns as written.
    drumOverlayShown = false;
    showDrumOverlay(null);
    for (const el of breakRowEls) { el.classList.remove('evolved'); delete el.dataset.ev; }
    clearCurrentStep();
    showRhythmPos(-1);
    resetProgression();
    showProgSlot(-1);
    showDrumStep(-1, []);
    showSongBar(-1);
    renderKeyState();
  }
  $('play').setAttribute('aria-pressed', String(on));
  // Drawn icons, not ▶/■ characters: some systems swap those for grey emoji tiles.
  $('play').innerHTML = on
    ? '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="2.5" width="11" height="11" rx="1"/></svg><span>Stop</span>'
    : '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 1.5v13l11-6.5z"/></svg><span>Play</span>';
}

// ---------------------------------------------------------------- note input
// Several sources (keys, chord pads, MIDI) can hold the same note at once, so
// the engine only sees a note-off once the last source lets go of it.
const holdCount = new Map();

function noteOn(note, vel = 100) {
  ensureAudio();
  // Mono synth Write armed: the key goes into its sequence instead of the arp.
  if (settings.monoArmed) { monoWrite(note); return; }
  // Recording a Bach subject: the key is typed into it.
  if (bachRecording) { recordSubjectNote(note); return; }
  if (settings.monoKeys) monoKeyTranspose = note - 48; // keys transpose the mono sequence (C3 = none)
  const count = holdCount.get(note) || 0;
  holdCount.set(note, count + 1);
  if (count === 0) engine.noteOn(note, vel);
  if (count === 0) { chordsFollowKeys(true); bassKeyAt = ctx.currentTime; }
  // With Keys start on, the internal clock starts on the first key so the arp responds at once.
  // Deferred a microtask so every note of a chord press is in before the first step.
  if (settings.keysStart && !playing && settings.sync === 'internal') queueMicrotask(() => { if (!playing && engine.notes.length) setPlaying(true); });
  renderKeyState();
}

function noteOff(note) {
  const count = holdCount.get(note) || 0;
  if (count === 0) return;
  if (count > 1) { holdCount.set(note, count - 1); return; }
  holdCount.delete(note);
  engine.noteOff(note);
  chordsFollowKeys(false);
  if (ctx) bassKeyAt = ctx.currentTime;
  renderKeyState();
}

// ---- Playing chords live: the chords answer the keys at once, not on the next 16th or hit.
let chordsKeysQueued = null; // a strike waiting for the rest of the chord's keys (same moment)
/**
 * The keys you hold changed (`pressed`: a key went down): a pad takes the change up now, and
 * in Rhythm mode (with Strike as you play) a key pressed strikes the chord now. Deferred a
 * microtask, so all the keys of a chord pressed together make one strike.
 */
function chordsFollowKeys(pressed) {
  if (!ctx || !settings.chordOn || !settings.chordKeys) return;
  if (chordsKeysQueued) { chordsKeysQueued.pressed ||= pressed; return; }
  chordsKeysQueued = { pressed };
  queueMicrotask(() => {
    const { pressed: any } = chordsKeysQueued;
    chordsKeysQueued = null;
    const now = ctx.currentTime + 0.005;
    if (settings.chordMode === 'pad') { if (playing) updatePad(now); return; }
    if (any && settings.chordStrike && playing) strikeChordNow(now);
  });
}
/** Rhythm mode: strike the chord held now, for one of its steps' gate. */
function strikeChordNow(time) {
  if (!settings.synthOn || !synth || !chordsAudible()) return;
  const notes = chordVoicing(chordHeld(), { octave: settings.chordOctave });
  if (!notes.length) return;
  const pulseSec = 60 / currentBpm() / PPQN;
  const len = RATES[settings.chordRate] * pulseSec * Math.min(settings.chordGate / 100, 0.98);
  const root = chordRoot();
  const level = settings.chordLevel / 100;
  // The keys of one chord land a few ms apart, each a strike: the notes already struck stay as they are.
  const struck = lastKeyStrike && time - lastKeyStrike.time < PAD_SETTLE ? lastKeyStrike.notes : null;
  for (const { note, velocity } of notes) {
    if (struck?.has(note)) continue;
    for (const m of chordSynsHeard()) synPlay(m, tuned(note, root), humanLevel(velocity), time, len, { level, press: chordPressure(note) });
  }
  lastKeyStrike = { time: struck ? lastKeyStrike.time : time, notes: new Set([...(struck || []), ...notes.map((n) => n.note)]) };
}
let lastKeyStrike = null; // {time, notes}: the last chord struck from the keys

// ---------------------------------------------------------------- MIDI
// ---- MIDI In per module: each synth can be played live from its own channel.
const liveMono = []; // notes held on the mono synth's channel, last one sounding
const liveSyn = Object.fromEntries(SYNTHS.map((m) => [m, new Map()])); // per synth: note -> voice, held until note off
/** Every note held live on the synths' channels (the tuning hears them as the chord). */
const liveSynNotes = () => [...new Set(SYNTHS.flatMap((m) => [...liveSyn[m].keys()]))];

const liveNow = () => { ensureAudio(); return ctx.currentTime + 0.005; };

/** Aftertouch value 0..127 as an amount 0..1, scaled by the depth (0 when switched off). */
const pressureAmount = (v) => (settings.aftertouch ? (v / 127) * (settings.aftertouchDepth / 100) : 0);
const arpPressure = new Map(); // held key -> aftertouch amount (Arp channel)
let arpChannelPressure = 0;
/** Aftertouch for an arp note: its own key's pressure (any octave of it), else channel pressure. */
/** Aftertouch for a chord-layer note: the pressure on the key it comes from (the chord's Octave undone). */
const chordPressure = (chordNote) => arpPressureFor(chordNote - 12 * settings.chordOctave);

/** Poly aftertouch on the keys: each held pad note follows its own key's pressure. */
function padPressure() {
  if (!ctx || !padVoices.size) return;
  const t = ctx.currentTime;
  for (const v of padVoices.values()) if (!v.sub && v.note !== undefined) v.pressure?.(chordPressure(v.note), t);
}

function arpPressureFor(sourceNote) {
  if (arpPressure.has(sourceNote)) return arpPressure.get(sourceNote);
  for (const [n, p] of arpPressure) if ((n - sourceNote) % 12 === 0) return p;
  return arpChannelPressure;
}

/** A pitch bend on channel ch (cents) moves every synth that channel plays. */
function midiBend(ch, cents) {
  const t = ctx ? ctx.currentTime : 0;
  const ms = new Set();
  for (const m of SYNTHS) if (settings[`midiInSyn${m}`] === ch) ms.add(m);
  const arp = settings.midiInCh !== -2 && (arpTakes(ch) || settings.midiInCh === ch);
  if (arp) {
    for (const m of [...arpSyns(), ...chordSyns()]) ms.add(m);
    const up = /^midiInSyn(\d)$/.exec(settings.midiSplitTo);
    if (settings.midiSplit && up) ms.add(Number(up[1]));
  }
  for (const m of ms) bendSynth(m, cents, t);
  if (monoSynth && (settings.midiInMono === ch || (arp && settings.midiSplit && settings.midiSplitTo === 'midiInMono'))) monoSynth.bend(cents, t);
}
const splitUp = new Set(); // notes held above the keyboard split (they let go there too)
/** Whether the arp (the Arp channel) takes notes on channel ch: its own, or Omni and no module claims it. */
const arpTakes = (ch) => settings.midiInCh === ch || (settings.midiInCh === -1 && !MIDI_IN_MODULES.some(([k]) => settings[k] === ch));
const MIDI_IN_MODULES = [
  // Each synth module on its own channel: played live, polyphonically on a chord engine (a
  // one-line engine plays the last note held), holding until you let go, at the synth's Level.
  // On a one-line engine (MS-20, Prodigy, West-coast, Upright bass): last-note priority, as a mono
  // synth plays. The newest key sounds; let go of it with others still held and it goes back to
  // the newest of those (legato on the MS-20 and Prodigy: a glide, no new attack), for trills.
  ...SYNTHS.map((m) => {
    const order = []; // the keys held on a one-line engine, oldest first: the last one sounds
    const vels = new Map();
    let current = null; // the voice sounding (one-line engines)
    const oneLine = () => !POLY_ENGINES.has(synEngine(m));
    const sound = (note, vel, t) => {
      current = synHold(m, tuned(note), vel, t);
      current.m = m;
      liveSyn[m].set(note, current);
    };
    return [`midiInSyn${m}`, {
      on(note, keyVel) {
        const t = liveNow();
        if (!synth || !settings.synthOn) return;
        const vel = liveVelocity(keyVel, sv(m, 'VelSens') / 100); // how much the strike matters (aftertouch does the rest)
        const held = liveSyn[m];
        if (oneLine()) {
          const i = order.indexOf(note);
          if (i >= 0) order.splice(i, 1);
          order.push(note);
          vels.set(note, vel);
          held.set(note, null); // (held, for the tuning's chord)
          sound(note, vel, t); // the new note takes over (the last one's voice lets go of itself)
          return;
        }
        held.get(note)?.release(t);
        held.set(note, null); // in the chord before it's tuned, so it tunes with the rest
        const voice = synHold(m, tuned(note), vel, t);
        voice.m = m;
        held.set(note, voice);
      },
      off(note) {
        const t = liveNow();
        const i = order.indexOf(note);
        if (i >= 0) {
          // A one-line engine: back to the newest key still held, or let go if none is.
          const wasTop = i === order.length - 1;
          order.splice(i, 1);
          vels.delete(note);
          liveSyn[m].delete(note);
          if (!wasTop) return;
          if (order.length && synth && settings.synthOn) { const back = order[order.length - 1]; sound(back, vels.get(back) ?? 100, t); }
          else { current?.release(t); current = null; }
          return;
        }
        liveSyn[m].get(note)?.release(t);
        liveSyn[m].delete(note);
      },
      // Only the note sounding responds on a one-line engine.
      pressure(note, p) {
        if (order.length) { if (order[order.length - 1] === note) current?.pressure?.(p, liveNow()); return; }
        liveSyn[m].get(note)?.pressure?.(p, liveNow());
      },
      channel(p) {
        const t = liveNow();
        if (order.length) { current?.pressure?.(p, t); return; }
        for (const v of liveSyn[m].values()) v?.pressure?.(p, t);
      },
      all() {
        const t = liveNow();
        current?.release(t);
        current = null;
        order.length = 0;
        vels.clear();
        for (const v of liveSyn[m].values()) v?.release(t);
        liveSyn[m].clear();
      },
    }];
  }),
  ['midiInMono', {
    // Last-note priority, like a mono synth: overlapping notes slide (legato) without retriggering.
    on(note, vel) {
      const t = liveNow();
      const legato = liveMono.length > 0;
      const i = liveMono.indexOf(note);
      if (i >= 0) liveMono.splice(i, 1);
      liveMono.push(note);
      if (monoSynth && settings.synthOn) {
        if (!legato) monoSynth.pressure(0, t); // a fresh note starts without pressure
        monoSynth.noteOn(tuned(note), t, { legato, velocity: vel / 127 });
      }
    },
    // Only the note that's sounding responds (it's a mono synth).
    pressure(note, p) { if (monoSynth && liveMono[liveMono.length - 1] === note) monoSynth.pressure(p, liveNow()); },
    channel(p) { if (monoSynth) monoSynth.pressure(p, liveNow()); },
    off(note) {
      const i = liveMono.indexOf(note);
      if (i < 0) return;
      const wasTop = i === liveMono.length - 1;
      liveMono.splice(i, 1);
      if (!monoSynth || !settings.synthOn) return;
      const t = liveNow();
      if (!liveMono.length) monoSynth.noteOff(t);
      else if (wasTop) monoSynth.noteOn(tuned(liveMono[liveMono.length - 1]), t, { legato: true }); // back to the held note
    },
    all() { liveMono.length = 0; if (monoSynth) monoSynth.noteOff(liveNow()); },
  }],
  ['midiInDrums', {
    // General MIDI drum notes play the kit's matching sounds (as set in its mixer).
    on(note, vel) {
      const voice = kitVoices().find((v) => v.gm === note);
      if (!voice || !drums) { ensureAudio(); if (!voice) return; }
      const { level, tune } = rowMix(voice.id);
      if (drums && level > 0) drums.play(voice.id, liveNow(), (vel / 127) * 1.2 * (level / 100), tune, vel / 127);
    },
    off() {},
  }],
  ['midiInBreak', {
    // C1 (36) plays slice 1, C♯1 slice 2, and so on: finger-drum the break.
    // With Roll pads on, notes given a roll role hold that rate or modifier instead.
    // Each of the pads' eight banks (A–H) plays its own thing; see padbanks.js.
    on(note, vel) {
      if (bankSetup !== null) { setBankNote(note); return; }
      if (rollLearn) { learnRollNote(note); return; }
      const id = rollRoleOf(note);
      if (id) { rollPress(id); return; }
      const at = padOfNote(note, bankBases());
      if (at) padDown(at.bank, at.pad, vel); // records too, when the pads' Rec is on
    },
    off(note) {
      const id = rollRoleOf(note);
      if (id) { rollRelease(id); return; }
      const at = padOfNote(note, bankBases());
      if (at) padUp(at.bank, at.pad);
    },
  }],
];

const midi = new Midi({
  onMessage: (data, stamp) => {
    const [status, d1, d2] = data;
    if (status >= 0xf8) {
      if (settings.sync === 'external') {
        // Event timestamps share performance.now()'s clock; convert to audio time.
        const t = audioTime() + (stamp - performance.now()) / 1000;
        externalClock.handle(status, t);
      }
      return;
    }
    const type = status & 0xf0;
    const ch = status & 0x0f;
    // MIDI Learn: a CC that's being learned, or one that's mapped to a control.
    if (type === 0xb0 && handleCc(ch, d1, d2)) return;
    // Pitch bend: the synths this channel plays (its modules; on the Arp channel, the arp's and the
    // chords' synths and the split's upper synth), by the Bend range.
    if (type === 0xe0) { midiBend(ch, ((((d2 << 7) | d1) - 8192) / 8192) * settings.bendRange * 100); return; }
    // A channel claimed by a module goes to it (and to the arp too, when the arp is set to that channel).
    const isOn = type === 0x90 && d2 > 0;
    const isOff = type === 0x80 || (type === 0x90 && d2 === 0);
    // Recording the progression: chords played on any channel but the break's and the drums'.
    if (progRec && (isOn || isOff) && ch !== settings.midiInBreak && ch !== settings.midiInDrums) {
      progRecNote(isOn, d1, audioTime() + (stamp - performance.now()) / 1000);
    }
    // Keyboard split: on the Arp channel, notes from the split point up play the chosen module
    // (the arp and chords keep the notes below). A note goes where it went down, whatever moves.
    // The split's channel: the arp's, or the upper synth's own when it shares it (both on channel 1):
    // there the split alone decides, and the lower half goes to the arp, not to that module.
    const splitCh = settings.midiSplit && settings.midiInCh !== -2 && (arpTakes(ch) || settings[settings.midiSplitTo] === ch);
    if (splitCh) {
      const up = MIDI_IN_MODULES.find(([k]) => k === settings.midiSplitTo)?.[1];
      if (up && (isOn || isOff || type === 0xa0)) {
        const upper = isOn ? d1 >= settings.midiSplitNote : splitUp.has(d1);
        if (upper) {
          if (isOn) { splitUp.add(d1); up.on(d1, d2); } else if (isOff) { splitUp.delete(d1); up.off(d1); } else { up.pressure?.(d1, pressureAmount(d2)); spaceTouchFor(settings.midiSplitTo, pressureAmount(d2)); }
          return;
        }
      } else if (up && type === 0xd0) { up.channel?.(pressureAmount(d1)); } // channel pressure: both halves (the arp's below)
      else if (up && type === 0xb0 && (d1 === 123 || d1 === 120)) { up.all?.(); splitUp.clear(); }
    }
    // The modules on this channel (not the split's upper synth: the split gave it its half). A channel
    // the arp is set to as well plays both, layered (a synth playing the chord live, the arp on it);
    // Omni leaves a module's channel to the module.
    let claimed = false;
    for (const [key, play] of MIDI_IN_MODULES) {
      if (settings[key] !== ch || (splitCh && key === settings.midiSplitTo)) continue;
      claimed = true;
      if (isOn) play.on(d1, d2);
      else if (isOff) play.off(d1);
      else if (type === 0xb0 && (d1 === 123 || d1 === 120)) play.all?.(); // all notes / sound off
      else if (type === 0xa0) { play.pressure?.(d1, pressureAmount(d2)); spaceTouchFor(key, pressureAmount(d2)); } // polyphonic aftertouch
      else if (type === 0xd0) { play.channel?.(pressureAmount(d1)); spaceTouchFor(key, pressureAmount(d1)); } // channel pressure: every held note
      if (key === 'midiInDrums' || key === 'midiInBreak') return; // the drums' and the break's notes are theirs alone
    }
    if (claimed && !splitCh && settings.midiInCh !== ch) return;
    if (!splitCh && (settings.midiInCh === -2 || (settings.midiInCh >= 0 && ch !== settings.midiInCh))) return; // -2: arp off
    if (type === 0x90 && d2 > 0) noteOn(d1, liveVelocity(d2, settings.keysVelSens / 100)); // Arp velocity: how much the strike counts
    else if (type === 0x80 || (type === 0x90 && d2 === 0)) { noteOff(d1); arpPressure.delete(d1); }
    else if (type === 0xa0) {
      if (d2 > 0) arpPressure.set(d1, pressureAmount(d2)); else arpPressure.delete(d1);
      padPressure();
      if (d2 > 0) for (const m of new Set([...arpSyns(), ...chordSyns()])) spaceTouch(`s${m}`, pressureAmount(d2));
    } else if (type === 0xd0) {
      arpChannelPressure = pressureAmount(d1);
      padPressure();
      for (const m of new Set([...arpSyns(), ...chordSyns()])) spaceTouch(`s${m}`, arpChannelPressure);
    }
    else if (type === 0xb0 && d1 === 64) { // sustain pedal toggles latch
      setLatch(d2 >= 64);
    }
  },
  onDevicesChanged: () => fillMidiSelects(),
});

// The Breakbeat window and the pads show the MIDI In device and the Breakbeat's channel too:
// copies of the Sound & MIDI window's selects, kept in step with them.
const BREAK_MIDI_PORTS = ['break-midi-port', 'pad-midi-port'];
const BREAK_MIDI_CHS = ['break-midi-ch', 'pad-midi-ch'];
function syncBreakMidi() {
  for (const id of BREAK_MIDI_PORTS) $(id).value = $('midi-in').value;
  for (const id of BREAK_MIDI_CHS) $(id).value = String(settings.midiInBreak);
}
function bindBreakMidi() {
  for (const id of BREAK_MIDI_CHS) {
    $(id).add(new Option('Off', '-1'));
    for (let c = 1; c <= 16; c++) $(id).add(new Option(String(c), String(c - 1)));
    $(id).addEventListener('change', () => { $('midi-in-break').value = $(id).value; $('midi-in-break').dispatchEvent(new Event('change')); });
  }
  for (const id of BREAK_MIDI_PORTS) {
    $(id).add(new Option('None', ''));
    $(id).addEventListener('change', () => { $('midi-in').value = $(id).value; $('midi-in').dispatchEvent(new Event('change')); });
  }
  $('midi-in').addEventListener('change', syncBreakMidi);
  $('midi-in-break').addEventListener('change', syncBreakMidi);
  syncBreakMidi();
}

function fillMidiSelects() {
  const fill = (sel, ports, current) => {
    sel.replaceChildren(new Option('None', ''));
    for (const p of ports) sel.add(new Option(p.name, p.id));
    sel.value = ports.some((p) => p.id === current) ? current : '';
  };
  fill($('midi-in'), midi.inputs, settings.midiIn);
  for (const id of BREAK_MIDI_PORTS) fill($(id), midi.inputs, settings.midiIn); // (the Breakbeat's and the pads' copies)
  fill($('midi-in-2'), midi.inputs, settings.midiIn2);
  fill($('midi-out'), midi.outputs, settings.midiOut);
  if (midi.input?.id !== $('midi-in').value) midi.selectInput($('midi-in').value);
  if ((midi.input2?.id || '') !== $('midi-in-2').value) midi.selectInput2($('midi-in-2').value);
  if (midi.output?.id !== $('midi-out').value) midi.selectOutput($('midi-out').value);
}

// ---------------------------------------------------------------- UI: theme
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const t = settings.theme === 'auto' ? (darkQuery.matches ? 'dark' : 'light') : settings.theme;
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', { dark: '#0d0c0b', mac: '#ffffff' }[t] || '#cfc7b8');
  $('theme-switch').querySelectorAll('button').forEach((b) => {
    const sel = b.dataset.theme === settings.theme;
    b.setAttribute('aria-pressed', String(sel));
    b.setAttribute('aria-checked', String(sel));
  });
}
for (const [value, label] of [['mac', 'System 7'], ['light', 'Light'], ['dark', 'Dark'], ['auto', 'Auto']]) {
  const b = document.createElement('button');
  b.textContent = label;
  b.dataset.theme = value;
  b.setAttribute('role', 'radio');
  b.title = { auto: 'Faceplate, following the system light/dark setting', mac: 'Black-and-white classic Mac look' }[value] || `${label} faceplate`;
  b.addEventListener('click', () => { settings.theme = value; applyTheme(); save(true); });
  $('theme-switch').append(b);
}
darkQuery.addEventListener('change', () => { if (settings.theme === 'auto') applyTheme(); });
// One-time switch to the System 7 look for saves made before it existed.
if (!settings.themeV3) { settings.theme = 'dark'; settings.themeV2 = settings.themeV3 = true; save(); } // Dark became the default look
if (!['mac', 'light', 'dark', 'auto'].includes(settings.theme)) settings.theme = 'dark';
applyTheme();

// ---------------------------------------------------------------- UI: controls
function bindSelect(id, key, options, onChange) {
  const el = $(id);
  if (options) for (const [value, label] of options) el.add(new Option(label, value));
  el.value = String(settings[key]);
  if (!DEVICE_KEYS.includes(key)) {
    onRecall(() => { if (recallSkips(key)) return; el.value = String(settings[key]); onChange?.(settings[key]); });
  }
  el.addEventListener('change', () => {
    const v = el.value;
    settings[key] = typeof settings[key] === 'number' ? Number(v) : v;
    onChange?.(settings[key]);
    save();
  });
}

function bindRange(id, key, format, onChange) {
  const el = $(id);
  const out = $(`${id}-val`);
  el.value = settings[key];
  const show = () => { if (out) out.textContent = format(Number(el.value)); };
  show();
  if (!DEVICE_KEYS.includes(key)) {
    onRecall(() => { if (recallSkips(key)) return; el.value = settings[key]; show(); onChange?.(settings[key]); });
  }
  el.addEventListener('input', () => {
    settings[key] = Number(el.value);
    show();
    onChange?.(settings[key]);
    save();
  });
}

/** A cutoff slider: logarithmic position (0..1000) ↔ frequency in Hz stored in settings. */
function bindCutoff(id, key, onChange) {
  bindLog(id, key, undefined, undefined, formatHz, onChange);
}

/** A logarithmic slider (positions 0..1000) between min and max, storing the value. */
function bindLog(id, key, min, max, format, onChange) {
  const el = $(id);
  const out = $(`${id}-val`);
  el.value = freqToSlider(settings[key], min, max);
  const show = () => { out.textContent = format(settings[key]); };
  show();
  onRecall(() => { if (recallSkips(key)) return; el.value = freqToSlider(settings[key], min, max); show(); onChange?.(settings[key]); });
  el.addEventListener('input', () => {
    settings[key] = sliderToFreq(Number(el.value), min, max);
    show();
    onChange?.(settings[key]);
    save();
  });
}

function setLatch(on) {
  settings.latch = on;
  engine.setLatch(on);
  $('latch').setAttribute('aria-pressed', String(on));
  renderKeyState();
  save();
}

function setBpm(bpm) {
  if (!Number.isFinite(bpm)) return;
  internalClock.setBpm(bpm);
  settings.bpm = internalClock.bpm;
  $('bpm').value = Math.round(settings.bpm * 10) / 10;
  updateDelayTime();
  if (typeof renderTempoMod === 'function' && $('tempo-mod').options.length) requestAnimationFrame(renderTempoMod);
  save();
}

// ---- Metric modulation of the whole piece: the tempo times a ratio, on the next bar line.
// (each: the note value that becomes the new beat)
const TEMPO_MODS = [['3:2', 3 / 2, 'quarter triplet → beat'], ['2:3', 2 / 3, 'dotted quarter → beat'], ['4:3', 4 / 3, 'dotted 8th → beat'], ['3:4', 3 / 4, 'half triplet → beat'],
  ['5:4', 5 / 4, 'quarter quintuplet → beat'], ['4:5', 4 / 5, 'quarter + 16th → beat'], ['2:1', 2, 'double time'], ['1:2', 1 / 2, 'half time']];
const tempoBack = []; // the tempos before each modulation (Back steps through them)
let pendingTempo = null; // {bpm, back}: waiting for the bar line
const fmtBpm = (b) => String(Math.round(b * 10) / 10);
function renderTempoMod() {
  const sel = $('tempo-mod');
  const base = pendingTempo ? pendingTempo.bpm : settings.bpm;
  if (!sel.options.length) {
    sel.add(new Option('Metric mod…', ''));
    for (const [v] of TEMPO_MODS) sel.add(new Option(v, v));
  }
  for (const o of [...sel.options].slice(1)) {
    const [, r, what] = TEMPO_MODS.find(([v]) => v === o.value);
    const to = Math.min(300, Math.max(20, base * r));
    o.text = `${o.value} → ${fmtBpm(to)} BPM${what ? ` (${what})` : ''}`;
    o.disabled = to === base;
  }
  sel.value = '';
  sel.classList.toggle('pending', !!pendingTempo && !pendingTempo.back);
  sel.options[0].text = pendingTempo ? `→ ${fmtBpm(pendingTempo.bpm)} BPM on the bar…` : 'Metric mod…';
  const back = $('tempo-back');
  back.disabled = !tempoBack.length && !pendingTempo;
  back.classList.toggle('pending', !!pendingTempo?.back);
  back.textContent = tempoBack.length ? `Back to ${fmtBpm(tempoBack[tempoBack.length - 1])}` : 'Back';
  sel.disabled = settings.sync === 'external';
}
function queueTempo(bpm, back = false) {
  if (!playing) { if (!back) tempoBack.push(settings.bpm); else tempoBack.pop(); setBpm(bpm); renderTempoMod(); return; }
  pendingTempo = { bpm, back };
  renderTempoMod();
}
function applyPendingTempo() {
  const t = pendingTempo;
  pendingTempo = null;
  if (t.back) tempoBack.pop(); else tempoBack.push(settings.bpm);
  setBpm(t.bpm);
  requestAnimationFrame(renderTempoMod);
}
$('tempo-mod').addEventListener('change', () => {
  const mod = TEMPO_MODS.find(([v]) => v === $('tempo-mod').value);
  if (mod) queueTempo(Math.min(300, Math.max(20, (pendingTempo && !pendingTempo.back ? pendingTempo.bpm : settings.bpm) * mod[1])));
  else renderTempoMod();
});
$('tempo-back').addEventListener('click', () => {
  if (pendingTempo) { pendingTempo = null; renderTempoMod(); return; } // (a change still waiting: called off)
  if (tempoBack.length) queueTempo(tempoBack[tempoBack.length - 1], true);
});

$('play').addEventListener('click', () => setPlaying(!playing));
$('bpm').value = settings.bpm;
$('bpm').addEventListener('change', () => setBpm(Number($('bpm').value)));
onRecall(() => { if (settings.sync === 'internal') setBpm(settings.bpm); });
onRecall(() => {
  if (!settings.lofi || typeof settings.lofi !== 'object') settings.lofi = {};
  applyLofis();
  renderLofiPicks();
});
// The Drums and Break windows' own lo-fi menus (the same as their mixer strips').
for (const sel of document.querySelectorAll('select[data-lofi]')) sel.addEventListener('change', () => setLofi(sel.dataset.lofi, sel.value));
queueMicrotask(renderLofiPicks);
renderTempoMod();

let taps = [];
$('tap').addEventListener('click', () => {
  const now = performance.now();
  taps = taps.filter((t) => now - t < 2000);
  taps.push(now);
  if (taps.length >= 2) {
    const avg = (taps[taps.length - 1] - taps[0]) / (taps.length - 1);
    setBpm(60000 / avg);
  }
});

bindSelect('sync', 'sync', null, (mode) => {
  setPlaying(false);
  $('bpm').disabled = mode === 'external';
  $('tap').disabled = mode === 'external';
  renderTempoMod();
});
$('bpm').disabled = $('tap').disabled = settings.sync === 'external';

$('clock-out').checked = settings.clockOut;
onRecall(() => { $('clock-out').checked = settings.clockOut; });
onRecall(() => { if (!recallSkips('latch')) setLatch(!!settings.latch); });
$('clock-out').addEventListener('change', () => { settings.clockOut = $('clock-out').checked; save(); });

bindSelect('mode', 'mode', [...MODES.map((m) => [m, MODE_LABELS[m]]), ['coltrane', 'Coltrane solo'], ['bach', 'Bach invention']], (m) => {
  engine.setMode(MODES.includes(m) ? m : 'up');
  solo.reset();
  invention.reset();
  renderSoloRow();
});
/** The Solo settings (Space, Bebop, Build) show while the arp or the Mono Synth is soloing. */
function renderSoloRow() {
  $('solo-row').hidden = settings.mode !== 'coltrane';
  $('mono-solo-row').hidden = settings.monoSource !== 'solo';
  const arpBach = settings.mode === 'bach';
  const monoBach = settings.monoSource === 'bach';
  $('bach-row').hidden = !arpBach && !monoBach; // (its Subject box serves either)
  $('bach-hint').textContent = monoBach
    ? 'The upper voice; the Mono Synth plays the lower voice against it.'
    : 'A single line. Set the Mono Synth\'s Play to Bach invention too for the lower voice in imitation.';
  $('mono-bach-hint').hidden = !monoBach;
  $('mono-bach-hint').textContent = arpBach
    ? 'The lower voice, against the arp\'s upper voice.'
    : 'A single line. Set the Arpeggiator\'s Mode to Bach invention too: it takes the upper voice and this one the lower.';
}
onRecall(() => renderSoloRow());
bindRange('solo-space', 'soloSpace', (v) => (v ? `${v}%` : 'none'));
bindRange('solo-bebop', 'soloBebop', (v) => (v ? `${v}%` : 'pure pentatonic'));
bindRange('solo-rhythm', 'soloRhythm', (v) => (v ? `${v}%` : 'one a step'), () => { soloCell = null; });
bindSelect('solo-build', 'soloBuild', [['0', 'Steady'], ['1', 'Over 1 chorus'], ['2', 'Over 2 choruses'], ['4', 'Over 4 choruses']]);
bindSelect('rate', 'rate', Object.keys(RATES).map((r) => [r, r]));
bindSelect('octaves', 'octaves', null, (n) => engine.setOctaves(n));
bindRange('gate', 'gate', (v) => `${v}%`);
bindRange('swing', 'swing', (v) => `${v}%`);
if (!GROOVES[settings.groove]) settings.groove = 'straight';
if (!Number.isFinite(settings.grooveAmount)) settings.grooveAmount = 100;
bindRange('groove-amount', 'grooveAmount', (v) => `${v}%`);
$('groove-amount').addEventListener('dblclick', () => { $('groove-amount').value = '100'; $('groove-amount').dispatchEvent(new Event('input')); });
bindSelect('groove', 'groove', GROOVE_ORDER.map((id) => [id, GROOVES[id].label]), () => $('groove').classList.toggle('on', settings.groove !== 'straight'));
$('groove').classList.toggle('on', settings.groove !== 'straight');

$('latch').setAttribute('aria-pressed', String(settings.latch));
$('latch').addEventListener('click', () => setLatch(!settings.latch));

// ---- Audio out: the device this app's sound goes to (Chrome and Edge can choose).
const canPickOutput = typeof AudioContext !== 'undefined' && 'setSinkId' in AudioContext.prototype;
let audioOutBusy = false;
async function applyAudioOut() {
  if (!ctx || !canPickOutput || audioOutBusy) return;
  const want = settings.audioOut || '';
  if ((ctx.sinkId || '') === want) return;
  audioOutBusy = true;
  try {
    await ctx.setSinkId(want);
    applyOutputRouting(); // a new device may have more (or fewer) channels
    $('audio-out-status').textContent = want ? `Playing to ${$('audio-out').selectedOptions[0]?.textContent || 'the chosen output'}.` : '';
  } catch (e) {
    // Gone (unplugged) or not allowed: back to the default, and say so.
    $('audio-out-status').textContent = `Couldn't use that output (${e.name || 'error'}): playing to the system default.`;
    try { await ctx.setSinkId(''); } catch { /* the default is always there */ }
  } finally {
    audioOutBusy = false;
  }
}
// ---- Separate outputs: each module and effect on its own stereo pair of a multichannel
// output (a DAW then records each on its own track). One page plays to one device, so
// this is the way to split it: channels 1–10 Synths 1–5, 11–12 Percussion, 13–14 Break,
// 15–16 the Image synth, 17–18 Mono, 19–20 Delay, 21–22 Reverb, 23–24 Harmonizer: 24 channels,
// nothing shared. With fewer channels the last pair takes all the rest (on 16, the Image synth,
// the Mono synth and the effects share 15–16, so the Break keeps a pair of its own). The Volume sets every pair;
// the master compressor is skipped.
const OUT_PAIRS = [
  ...SYNTHS.map((m) => [`s${m}`, `Synth ${m}`]), ['perc', 'Percussion'], ['break', 'Break'],
  ['image', 'Image synth'], ['bass', 'Mono'], ['delay', 'Delay'], ['reverb', 'Reverb'], ['harm', 'Harmonizer'],
];
const outSource = (key) => ({
  ...Object.fromEntries(SYNTHS.map((m) => [`s${m}`, faders[`s${m}`]])), bass: faders.bass, perc: faders.perc, break: faders.break,
  delay: delayFx?.out, reverb: reverbFx?.out, harm: harmOut, image: gates.image,
}[key]);
const mixTarget = (key) => (key === 'perc' || key === 'break' ? buses.drums : synth.master);

function applyOutputRouting() {
  const map = $('audio-split-map');
  if (!ctx || !faders.s1 || !delayFx) { map.hidden = settings.outputMode !== 'split'; map.textContent = settings.outputMode === 'split' ? 'Separate outputs start with the sound.' : ''; return; }
  const dest = ctx.destination;
  // Undo a split first (back to the mix).
  if (outRouter) {
    for (const [key, g] of outRouter.gains) {
      const src = outSource(key);
      try { src.disconnect(g); } catch { /* not connected */ }
      src.connect(mixTarget(key));
      g.disconnect();
    }
    outRouter.merger.disconnect();
    outRouter = null;
    dest.channelCount = 2;
    dest.channelInterpretation = 'speakers';
    renderBusComp();
  }
  map.hidden = settings.outputMode !== 'split';
  if (settings.outputMode !== 'split') return;
  const max = dest.maxChannelCount || 2;
  if (max < 4) {
    map.textContent = `This output has ${max} channel${max === 1 ? '' : 's'}, so everything stays on one pair. Choose a multichannel one in Audio out (e.g. BlackHole 16ch, or an audio interface with several outputs).`;
    return;
  }
  const n = Math.min(OUT_PAIRS.length * 2, max - (max % 2)); // (up to one pair each)
  dest.channelCount = n;
  dest.channelCountMode = 'explicit';
  dest.channelInterpretation = 'discrete';
  const merger = ctx.createChannelMerger(n);
  merger.connect(dest);
  const pairs = n / 2;
  const gains = new Map();
  const used = new Map();
  OUT_PAIRS.forEach(([key, name], i) => {
    const src = outSource(key);
    if (!src) return;
    const pair = Math.min(i, pairs - 1);
    // Upmix to stereo (a mono source to both sides), then into its two channels.
    const g = ctx.createGain();
    g.channelCount = 2;
    g.channelCountMode = 'explicit';
    g.channelInterpretation = 'speakers';
    g.gain.value = settings.volume / 100;
    const split = ctx.createChannelSplitter(2);
    try { src.disconnect(mixTarget(key)); } catch { /* not connected */ }
    src.connect(g).connect(split);
    split.connect(merger, 0, 2 * pair);
    split.connect(merger, 1, 2 * pair + 1);
    gains.set(key, g);
    used.set(pair, [...(used.get(pair) || []), name]);
  });
  outRouter = { merger, gains };
  renderBusComp();
  map.textContent = 'Channels: ' + [...used].map(([p, names]) => `${2 * p + 1}–${2 * p + 2} ${names.join(' + ')}`).join(' · ')
    + (n < OUT_PAIRS.length * 2 ? `. This output has ${max} channels, so the last pair takes the rest: for every one on its own, use one with ${OUT_PAIRS.length * 2} or more (e.g. BlackHole 64ch).` : '.');
}
/** The Volume, on every pair while split. */
function outVolume(v) {
  if (!outRouter || !ctx) return;
  for (const g of outRouter.gains.values()) g.gain.setTargetAtTime(v, ctx.currentTime, 0.02);
}
$('audio-split').value = settings.outputMode === 'split' ? 'split' : 'mix';
$('audio-split').addEventListener('change', () => {
  settings.outputMode = $('audio-split').value;
  save();
  applyOutputRouting();
});

async function listAudioOutputs() {
  const sel = $('audio-out');
  if (!canPickOutput || !navigator.mediaDevices?.enumerateDevices) {
    sel.disabled = true;
    $('audio-out-list').hidden = true;
    $('audio-out-status').textContent = 'Choosing an output needs Chrome or Edge; this browser plays to the system default.';
    return;
  }
  let outs = [];
  try { outs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audiooutput'); } catch { /* none */ }
  // Without permission the browser hides devices (no ids or names).
  const hidden = !outs.some((d) => d.deviceId && d.label);
  sel.replaceChildren(new Option('System default', ''));
  outs.filter((d) => d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications')
    .forEach((d, i) => sel.add(new Option(d.label || `Output ${i + 1}`, d.deviceId)));
  if (settings.audioOut && ![...sel.options].some((o) => o.value === settings.audioOut)) {
    sel.add(new Option(hidden ? 'Your chosen output' : 'Your chosen output (not connected)', settings.audioOut));
  }
  sel.value = settings.audioOut || '';
  $('audio-out-list').hidden = !hidden;
  if (hidden && !settings.audioOut) $('audio-out-status').textContent = 'Press List outputs to see your devices.';
}
$('audio-out').addEventListener('change', () => {
  settings.audioOut = $('audio-out').value;
  save();
  if (ctx) applyAudioOut();
  else $('audio-out-status').textContent = settings.audioOut ? 'It will play there once the sound starts.' : '';
});
$('audio-out-list').addEventListener('click', async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop()); // only for the device names: nothing is recorded
    $('audio-out-status').textContent = '';
  } catch {
    $('audio-out-status').textContent = 'Without microphone permission the browser won\'t show its outputs.';
  }
  listAudioOutputs();
});
navigator.mediaDevices?.addEventListener?.('devicechange', () => { listAudioOutputs().then(() => applyAudioOut()); });
listAudioOutputs();

// ---- Steadier playback (for screen recording or a slow device).
function renderStable() {
  $('stable-mode').checked = !!settings.stableMode;
  // The buffer size is set when the sound starts: a reload applies a change made since.
  const needsReload = !!ctx && ctxStable !== !!settings.stableMode;
  $('stable-reload').hidden = !needsReload;
  $('stable-status').textContent = needsReload ? 'Reload to change the audio buffer too (the rest applies now).' : '';
}
$('stable-mode').addEventListener('change', () => {
  settings.stableMode = $('stable-mode').checked;
  applyLookahead();
  save(true);
  renderStable();
});
$('stable-reload').addEventListener('click', () => { save(true); location.reload(); });
renderStable();

$('synth-on').checked = settings.synthOn;
$('synth-on').addEventListener('change', () => {
  settings.synthOn = $('synth-on').checked;
  if (!settings.synthOn) synth?.panic();
  save();
});
bindRange('volume', 'volume', (v) => `${v}%`, (v) => {
  synth?.setVolume(v / 100);
  outVolume(v / 100);
});
/** The Master sound: its character, and how low the reverb and delay are fed. */
function applyMasterSound() {
  if (!master) return;
  master.setSound(settings.masterSound);
  for (const fx of [delayFx, reverbFx]) fx?.setLowCut(master.sound.lowCut);
}
bindSelect('master-sound', 'masterSound', Object.entries(MASTER_SOUNDS).map(([k, v]) => [k, v.label]), applyMasterSound);

for (let c = 1; c <= 16; c++) {
  $('midi-in-ch').add(new Option(String(c), String(c - 1)));
  $('midi-out-ch').add(new Option(String(c), String(c - 1)));
}
bindSelect('midi-in-ch', 'midiInCh');
bindRange('keys-vel', 'keysVelSens', (v) => `${v}%`);
// The chord synth's channel became the synth the chords played on first.
if (settings.midiInChord >= 0) {
  const m = chordSyn() || 3;
  if (settings[`midiInSyn${m}`] < 0) settings[`midiInSyn${m}`] = settings.midiInChord;
  settings.midiInChord = -1;
}
for (const [id, key] of [...SYNTHS.map((m) => [`midi-in-syn${m}`, `midiInSyn${m}`]), ['midi-in-mono', 'midiInMono'], ['midi-in-drums', 'midiInDrums'], ['midi-in-break', 'midiInBreak']]) {
  for (let c = 1; c <= 16; c++) $(id).add(new Option(String(c), String(c - 1)));
  bindSelect(id, key, null, () => {
    // Letting go of a channel: silence anything it was holding.
    for (const [k, play] of MIDI_IN_MODULES) if (k === key) play.all?.();
    renderMidiInClash();
  });
}
/** Warn when the arp's In Ch is Omni or the same as a module's: those notes go to the module, not the arp. */
function renderMidiInClash() {
  const taken = MIDI_IN_MODULES.map(([k]) => settings[k]).filter((c) => c >= 0);
  const dup = taken.length !== new Set(taken).size;
  $('midi-in-note').textContent = dup ? 'Two modules share a channel: the first one listed gets it.'
    : settings.midiSplit && settings[settings.midiSplitTo] === settings.midiInCh ? 'The arp and the split\'s upper synth share a channel: the split divides it.'
    : taken.includes(settings.midiInCh) ? 'The arp shares a channel with a module: both play those notes.' : '';
}
renderMidiInClash();
bindBreakMidi();
// The keyboard split (Arp channel): where it splits and what plays above.
for (let n = 24; n <= 96; n++) $('midi-split-note').add(new Option(noteName(n).includes('#') ? `${noteName(n).replace('#', '♯')} / ${noteName(n + 1).replace(/\d+$/, '')}♭${noteName(n + 1).match(/-?\d+$/)[0]}` : noteName(n), String(n)));
for (const [k] of MIDI_IN_MODULES) if (/^midiInSyn\d$|^midiInMono$/.test(k)) $('midi-split-to').add(new Option(k === 'midiInMono' ? 'Mono synth' : `Synth ${k.slice(-1)}`, k));
const releaseSplit = () => { const up = MIDI_IN_MODULES.find(([k]) => k === settings.midiSplitTo)?.[1]; for (const n of splitUp) up?.off(n); splitUp.clear(); };
for (const n of [1, 2, 3, 4, 5, 7, 12, 24]) $('bend-range').add(new Option(`±${n}`, String(n)));
bindSelect('bend-range', 'bendRange', null);
$('keys-start').checked = settings.keysStart;
$('keys-start').addEventListener('change', () => { settings.keysStart = $('keys-start').checked; save(); });
$('midi-split').checked = settings.midiSplit;
$('midi-split').addEventListener('change', () => { releaseSplit(); settings.midiSplit = $('midi-split').checked; save(); renderMidiInClash(); });
bindSelect('midi-split-note', 'midiSplitNote', null);
$('midi-split-to').value = settings.midiSplitTo;
$('midi-split-to').addEventListener('change', () => { releaseSplit(); settings.midiSplitTo = $('midi-split-to').value; save(); renderMidiInClash(); });
$('aftertouch').checked = settings.aftertouch;
$('aftertouch').addEventListener('change', () => { settings.aftertouch = $('aftertouch').checked; save(); });
bindRange('aftertouch-depth', 'aftertouchDepth', (v) => `${v}%`);
midi.outChannel = settings.midiOutCh;
bindSelect('midi-out-ch', 'midiOutCh', null, (ch) => { midi.allNotesOff(); midi.outChannel = ch; });
$('midi-in').addEventListener('change', () => {
  settings.midiIn = $('midi-in').value; midi.selectInput(settings.midiIn); midi.selectInput2(settings.midiIn2); save();
});
$('midi-in-2').addEventListener('change', () => {
  settings.midiIn2 = $('midi-in-2').value; midi.selectInput2(settings.midiIn2); save();
});
$('midi-out').addEventListener('change', () => {
  settings.midiOut = $('midi-out').value; midi.selectOutput(settings.midiOut); save();
});

midi.init().then((ok) => {
  $('midi-status').textContent = ok ? '' : 'Web MIDI unavailable — use Chrome/Edge/Firefox over http(s).';
  for (const id of ['midi-in', 'midi-in-2', 'midi-out', 'midi-in-ch', 'midi-out-ch', 'osc2-midi-ch', 'chord-midi-ch', 'drum-midi-ch', 'clock-out',
    ...SYNTHS.map((m) => `midi-in-syn${m}`), 'midi-in-mono', 'midi-in-drums', 'midi-in-break', ...BREAK_MIDI_PORTS, ...BREAK_MIDI_CHS]) $(id).disabled = !ok;
  syncBreakMidi();
  if (!ok) $('sync').querySelector('[value="external"]').disabled = true;
});

// ---------------------------------------------------------------- UI: chord rhythm
function fillNumberSelect(id, from, to) {
  const el = $(id);
  el.replaceChildren();
  for (let v = from; v <= to; v++) el.add(new Option(String(v), String(v)));
}

let rhythmDots = [];
function renderChordRhythm() {
  const n = settings.chordSteps;
  settings.chordHits = Math.min(settings.chordHits, n);
  settings.chordRotate = Math.min(settings.chordRotate, n - 1);
  fillNumberSelect('chord-hits', 0, n);
  fillNumberSelect('chord-rotate', 0, n - 1);
  $('chord-steps').value = String(n);
  $('chord-hits').value = String(settings.chordHits);
  $('chord-rotate').value = String(settings.chordRotate);
  $('chord-on').setAttribute('aria-pressed', String(settings.chordOn));
  $('chord-on').textContent = settings.chordOn ? 'On' : 'Off';
  $('chord-panel').classList.toggle('off', !settings.chordOn);

  const pattern = euclid(settings.chordHits, n, settings.chordRotate);
  const wrap = $('chord-pattern');
  wrap.replaceChildren();
  rhythmDots = pattern.map((hit, i) => {
    const d = document.createElement('span');
    d.className = `dot${hit ? ' hit' : ''}`;
    d.title = `Step ${i + 1}: ${hit ? 'hit' : 'rest'}`;
    wrap.append(d);
    return d;
  });
  wrap.setAttribute('aria-label', `Pattern ${pattern.map((h) => (h ? 'x' : '.')).join('')}`);
}

let lastRhythmDot = null;
function showRhythmPos(pos) {
  lastRhythmDot?.classList.remove('now');
  lastRhythmDot = rhythmDots[pos] || null;
  lastRhythmDot?.classList.add('now');
}

function renderArpOn() {
  $('arp-on').setAttribute('aria-pressed', String(settings.arpOn));
  $('arp-on').textContent = settings.arpOn ? 'On' : 'Off';
  $('arp-on').closest('.panel').classList.toggle('off', !settings.arpOn);
}
$('arp-on').addEventListener('click', () => {
  settings.arpOn = !settings.arpOn;
  renderArpOn();
  save();
});
onRecall(renderArpOn)();

$('chord-on').addEventListener('click', () => {
  settings.chordOn = !settings.chordOn;
  if (!settings.chordOn) showRhythmPos(-1);
  renderChordRhythm();
  save();
});
fillNumberSelect('chord-steps', 2, MAX_EUCLID_STEPS);
for (const [id, key] of [['chord-steps', 'chordSteps'], ['chord-hits', 'chordHits'], ['chord-rotate', 'chordRotate']]) {
  $(id).addEventListener('change', () => {
    settings[key] = Number($(id).value);
    renderChordRhythm();
    save();
  });
}
bindSelect('chord-rate', 'chordRate', Object.keys(RATES).map((r) => [r, r]));
bindSelect('chord-sub', 'chordSub', null, () => { $('chord-sub-level').disabled = settings.chordSub === 'off'; });
bindRange('chord-sub-level', 'chordSubLevel', (v) => `${v}%`);
bindRange('arp-level', 'arpLevel', (v) => `${v}%`);
bindRange('osc1-level', 'osc1Level', (v) => `${v}%`);

// ---------------------------------------------------------------- UI: synth modules
// Synth 1–5: each window is built from SYN_ROWS (synthmods.js); its Engine picks which rows
// show. Every source (the arp's lines, the chords, the Score player, the mouse, the picture's
// notes, sung lines) picks its synth with a Plays on menu in its own window.
/**
 * Everything that can play on a synth: what it's on now (a synth number, 0 for off) and how to
 * put it on one. The Synth windows' Plays here row and each source's own Plays on menu are the same.
 */
function synRoutes() {
  const pick = (id, v) => { const el = $(id); if (el) el.value = String(v); };
  const asTarget = (m) => (m ? `s${m}` : 'off');
  const routes = [
    {
      label: 'Arp', win: 'Arpeggiator', title: 'The arpeggiator (line 1, on any number of synths)', many: true,
      has: (m) => arpSynsHome().includes(m), get: () => arpSynsHome()[0] || 0,
      toggle: (m) => { setArpSynths(arpSynsHome().includes(m) ? arpSynsHome().filter((k) => k !== m) : [...arpSynsHome(), m]); },
    },
    {
      label: settings.osc2Mode === 'line' ? 'Bass line' : 'Arp line 2', win: 'Arp line 2', title: 'Arp line 2 (and its bass line)',
      get: () => settings.line2Synth, set: (m) => { settings.line2Synth = m; pick('osc2-synth', m); },
    },
    {
      // The chords can play on several synths at once: here it adds or removes this one only.
      label: 'Chords', win: 'Chord rhythm', title: 'The chord rhythm (and pad), and MIDI in on the chords\' channel (on any number of synths)', many: true,
      has: (m) => chordSynsHome().includes(m), get: () => chordSynsHome()[0] || 0,
      toggle: (m) => { setChordSynths(chordSynsHome().includes(m) ? chordSynsHome().filter((k) => k !== m) : [...chordSynsHome(), m]); },
    },
    { label: 'Mouse', win: 'Harmony mouse', title: 'The Harmony mouse', get: () => synthOf(settings.mmTarget), set: (m) => { settings.mmTarget = asTarget(m); pick('mm-target', settings.mmTarget); } },
    {
      label: 'Picture', win: 'Image synth', title: 'The Image synth\'s notes (Notes to)', get: () => synthOf(settings.imgNotesTo),
      set: (m) => { settings.imgNotesTo = asTarget(m); pick('img-notes-to', settings.imgNotesTo); applyImage(); renderImgControl(); },
    },
  ];
  // The Score player's parts (or the sung lines), each its own.
  if (score) {
    score.parts.forEach((part, i) => routes.push({
      label: score.id === SUNG_ID ? part.name : `Score: ${part.name}`, win: score.id === SUNG_ID ? 'Recorder' : 'Score player', title: `The Score player's part "${part.name}"`,
      get: () => synthOf(scoreVoices()[i]),
      set: (m) => {
        const v = asTarget(m);
        if (score.id === SUNG_ID) setSungVoice(i, v);
        else { settings.scoreVoices[score.id] = scoreVoices().map((x, k) => (k === i ? v : x)); renderScore(); }
      },
    }));
  }
  return routes;
}
/** Each window's Plays here: a switch for every source, lit when it plays on this synth. */
function renderSynthUsers() {
  const routes = synRoutes();
  for (const m of SYNTHS) {
    const box = $(`syn${m}-routes`);
    box.replaceChildren(...routes.map((r) => {
      const b = document.createElement('button');
      const here = (x) => (x.many ? x.has(m) : x.get() === m);
      const on = here(r);
      b.className = 'route-chip';
      b.textContent = r.label;
      b.setAttribute('aria-pressed', String(on));
      const now = r.get();
      b.title = r.many
        ? `${r.title}: ${on ? 'plays here. Press to take it off this synth (the others keep it).' : 'press to play it here too.'}`
        : on ? `${r.title}: plays here. Press to switch it off (or choose another synth for it).`
          : `${r.title}: ${now ? `on Synth ${now}` : 'off'} now. Press to play it here.`;
      b.addEventListener('click', () => {
        if (r.many) r.toggle(m);
        else r.set(r.get() === m ? 0 : m);
        save();
        renderSynthUsers();
      });
      return b;
    }));
    $(`syn${m}-users`).textContent = routes.some((r) => (r.many ? r.has(m) : r.get() === m)) ? '' : 'Nothing plays here yet.';
    // Back to what plays here: a Go to button for each window.
    let back = $(`syn${m}-back`);
    if (!back) { back = document.createElement('span'); back.id = `syn${m}-back`; back.className = 'goto-synths goto-back'; box.after(back); }
    const wins = [...new Set(routes.filter((r) => (r.many ? r.has(m) : r.get() === m)).map((r) => r.win))];
    if (back.dataset.sig !== wins.join('|')) {
      back.dataset.sig = wins.join('|');
      back.replaceChildren(...wins.map((w) => {
        const b = document.createElement('button');
        b.className = 'goto-synth';
        b.textContent = `Go to ${w} →`;
        b.title = `Back to the ${w} window, which plays on Synth ${m}`;
        b.addEventListener('click', () => dockChips.get(w)?.click());
        return b;
      }));
    }
  }
}
/** Synth m's chorus and PWM LFO (the chorus's wobble is taken out for Pure tuning). */
function applySynthFx(m) {
  if (!choruses[m]) return;
  const t = ctx.currentTime;
  choruses[m].setMix(pure() ? 0 : sv(m, 'ChorusMix') / 100);
  choruses[m].setRate(sv(m, 'ChorusRate'));
  choruses[m].setDepth(sv(m, 'ChorusDepth') / 100);
  pwmLfos[m].frequency.setTargetAtTime(sv(m, 'APwmRate'), t, 0.05);
  applySpring(m);
}
const springs = {}; // synth -> the send into its spring (made when it's first turned up)
let springBuffer = null;
/** The West-coast's spring reverb, beside the synth's own sound (so its pan, fader and solo take it along). */
function applySpring(m) {
  const amount = synEngine(m) === 'west' ? sv(m, 'Spring') / 100 : 0;
  if (!springs[m]) {
    if (!(amount > 0)) return;
    if (!springBuffer) {
      const chans = springImpulse(ctx.sampleRate);
      springBuffer = ctx.createBuffer(2, chans[0].length, ctx.sampleRate);
      chans.forEach((c, i) => springBuffer.copyToChannel(c, i));
    }
    const send = ctx.createGain();
    send.gain.value = 0;
    const cut = ctx.createBiquadFilter(); // (a spring passes little below this)
    cut.type = 'highpass';
    cut.frequency.value = 130;
    const verb = ctx.createConvolver();
    verb.buffer = springBuffer;
    trims[m].connect(send).connect(cut).connect(verb).connect(choruses[m].input);
    springs[m] = send;
  }
  springs[m].gain.setTargetAtTime(amount * amount * 2.2, ctx.currentTime, 0.03);
}
/** Show synth m's engine's rows (and the controls that apply). */
function renderSynth(m) {
  const engine = synEngine(m);
  const group = ENGINE_GROUP[engine];
  const panel = $(`syn${m}-panel`);
  for (const row of panel.querySelectorAll('.syn-row')) row.hidden = row.dataset.group !== 'all' && row.dataset.group !== group;
  for (const label of panel.querySelectorAll('[data-only]')) label.hidden = !label.dataset.only.split(' ').includes(engine);
  // PWM shapes Square waves only; the sync sweep needs Sync.
  const pwm = sv(m, 'AWave1') === 'square' || sv(m, 'AWave2') === 'square';
  for (const k of ['awidth', 'apwm', 'apwmrate']) $(`syn${m}-${k}`).disabled = !pwm;
  for (const k of ['modwave', 'modfollow', 'modtune', 'moddepth']) $(`syn${m}-${k}`).disabled = sv(m, 'ModType') === 'off';
  $(`syn${m}-prodsweep`).disabled = !sv(m, 'ProdSync');
  panel.dataset.engine = engine;
}
/** A synth control moved: what it changes beyond the next note. */
function synControlChanged(m, k) {
  if (k.startsWith('Chorus') || k === 'APwmRate' || k === 'Spring') { if (ctx) applySynthFx(m); }
  else liveUpdate(m); // every note sounding on it follows: filters, envelopes, oscillators…
  if (['AWave1', 'AWave2', 'ProdSync', 'ModType'].includes(k)) renderSynth(m);
}
/** The West-coast's starting patches: a menu that sets its controls (each still yours to turn). */
function addEaselPatches(m) {
  const label = document.createElement('label');
  label.className = 'field';
  label.title = 'Sounds to start from, in the manner of a Buchla Music Easel: sets this synth\'s controls below';
  const sel = document.createElement('select');
  sel.id = `syn${m}-easel`;
  sel.add(new Option('Choose…', ''));
  for (const [id, p] of Object.entries(EASEL_PATCHES)) sel.add(new Option(p.label, id));
  label.append('Patch ', sel);
  $(`syn${m}-wave`).closest('.syn-row').prepend(label);
  sel.addEventListener('change', () => {
    const patch = easelPatch(sel.value);
    sel.value = '';
    if (!patch) return;
    const specs = new Map(SYN_ROWS.flatMap((r) => r.controls).map((c) => [c.k, c]));
    for (const [k, v] of Object.entries(patch)) {
      const c = specs.get(k);
      const el = $(`syn${m}-${k.toLowerCase()}`);
      if (c.kind === 'check') el.checked = v;
      else el.value = String(c.kind === 'log' ? freqToSlider(v, c.min, c.max) : v);
      el.dispatchEvent(new Event(c.kind === 'check' || c.kind === 'select' ? 'change' : 'input', { bubbles: true }));
      settings[synKey(m, k)] = v; // (exactly, whatever the slider's steps)
    }
    save();
  });
}
for (const m of SYNTHS) {
  const box = $(`syn${m}-rows`);
  // What the colours mean.
  const legend = document.createElement('div');
  legend.className = 'syn-legend';
  legend.innerHTML = '<span class="ctl-amp">Amp envelope</span><span class="ctl-filter">Filter</span><span class="ctl-fenv">Filter envelope</span>';
  box.append(legend);
  for (const row of SYN_ROWS) {
    const div = document.createElement('div');
    div.className = 'row syn-row';
    div.dataset.group = row.group;
    if (row.only) div.dataset.only = row.only.join(' '); // a row for some of its group's engines only
    if (row.label) {
      const l = document.createElement('span');
      l.className = 'row-label';
      l.textContent = row.label;
      if (row.title) l.title = row.title;
      if (ROW_ROLE[row.id]) l.classList.add(`ctl-${ROW_ROLE[row.id]}`);
      div.append(l);
    }
    for (const c of row.controls) {
      const id = `syn${m}-${c.k.toLowerCase()}`;
      const label = document.createElement('label');
      if (c.kind === 'check') {
        label.className = 'check';
        const box2 = document.createElement('input');
        box2.type = 'checkbox';
        box2.id = id;
        label.append(box2, ` ${c.label}`);
      } else if (c.kind === 'select') {
        label.className = 'field';
        const sel = document.createElement('select');
        sel.id = id;
        label.append(`${c.label} `, sel);
      } else {
        label.className = 'field slider';
        const out = document.createElement('output');
        out.id = `${id}-val`;
        const input = document.createElement('input');
        input.type = 'range';
        input.id = id;
        if (c.kind === 'log') { input.min = '0'; input.max = '1000'; input.step = '1'; } else {
          input.min = String(c.min);
          input.max = String(c.max);
          if (c.step) input.step = String(c.step);
        }
        label.append(`${c.label} `, out, input);
      }
      if (c.title) label.title = c.title;
      if (CONTROL_ROLE[c.k]) label.classList.add(`ctl-${CONTROL_ROLE[c.k]}`); // colour coded: amp, filter, filter env
      if (c.only) label.dataset.only = c.only.join(' ');
      div.append(label);
    }
    box.append(div);
  }
  for (const row of SYN_ROWS) {
    for (const c of row.controls) {
      const id = `syn${m}-${c.k.toLowerCase()}`;
      const key = synKey(m, c.k);
      const changed = () => synControlChanged(m, c.k);
      const fmt = (v) => formatSyn(c.fmt, v);
      if (c.kind === 'select') bindSelect(id, key, c.options, changed);
      else if (c.kind === 'range') bindRange(id, key, fmt, changed);
      else if (c.kind === 'log') bindLog(id, key, c.min, c.max, fmt, changed);
      else {
        const el = $(id);
        el.checked = !!settings[key];
        onRecall(() => { if (recallSkips(key)) return; el.checked = !!settings[key]; });
        el.addEventListener('change', () => { settings[key] = el.checked; changed(); save(); });
      }
    }
  }
  addEaselPatches(m);
  let engineWas = settings[synKey(m, 'Engine')];
  onRecall(() => { engineWas = settings[synKey(m, 'Engine')]; });
  bindSelect(`syn${m}-engine`, synKey(m, 'Engine'), Object.entries(ENGINES), (e) => {
    // Switched to the Analog poly or OB Brass from another kind of engine: an octave up, as they start.
    if (OCT_UP_ENGINES.has(e) && !OCT_UP_ENGINES.has(engineWas)) {
      settings[synKey(m, 'PolyOct')] = '1';
      if ($(`syn${m}-polyoct`)) $(`syn${m}-polyoct`).value = '1';
    }
    engineWas = e;
    renderSynth(m);
    applyTrim(m);
    if (ctx) applySpring(m);
    if (e !== 'prodigy') prodigies[m]?.silence();
    if (e !== 'ms20') ms20s[m]?.silence();
    if (ctx && padVoices.size) updatePad(ctx.currentTime); // a held pad swaps over to the new engine
  });
  bindRange(`syn${m}-level`, synKey(m, 'Level'), (v) => `${v}%`, applyFaders);
  onRecall(() => { if (recallSkips(/^s\d+(Engine|AWave|ProdSync)/)) return; renderSynth(m); if (ctx) { applyTrim(m); applySpring(m); } });
  renderSynth(m);
}

/**
 * Colour coding: each kind of control (amp, filter, filter envelope) is brought together in its row
 * and sits in one box of its colour. A row named Filter is one filter box, its envelope boxed inside.
 */
const ROLE_CAP = { amp: 'Amp envelope', filter: 'Filter', fenv: 'Filter envelope' };
const roleOf = (el) => (el?.tagName === 'LABEL' && Object.keys(ROLE_CAP).find((r) => el.classList.contains(`ctl-${r}`))) || null;
function roleBox(role, els) {
  const box = document.createElement('div');
  box.className = `ctl-group ctl-${role}`;
  box.dataset.cap = ROLE_CAP[role];
  box.append(...els);
  return box;
}
function groupRoles(root) {
  const rows = new Set([...root.querySelectorAll('label.ctl-amp, label.ctl-filter, label.ctl-fenv')].map((l) => l.parentElement));
  for (const row of rows) {
    if (row.classList.contains('ctl-group')) continue; // already boxed
    const head = row.querySelector(':scope > .row-label');
    const items = [...row.children].filter((el) => el !== head);
    // Each role's controls together, where its first one stands; the rest keep their places.
    const out = [];
    const runs = {};
    for (const el of items) {
      const role = roleOf(el);
      if (!role) { out.push(el); continue; }
      if (!runs[role]) { runs[role] = []; out.push(runs[role]); }
      runs[role].push(el);
    }
    const parts = out.map((x) => (Array.isArray(x) ? roleBox(roleOf(x[0]), x) : x));
    if (/^filters?$/i.test(head?.textContent.trim() || '')) {
      // The Filter row: all of it in one filter box, the filter envelope's own box inside.
      const box = roleBox('filter', []);
      box.classList.add('ctl-whole');
      for (const el of parts) box.append(...(el.classList?.contains('ctl-group') && el.classList.contains('ctl-filter') ? el.children : [el]));
      row.replaceChildren(...(head ? [head] : []), box);
    } else row.replaceChildren(...(head ? [head] : []), ...parts);
  }
}
groupRoles(document);
// Plays on: the arp's line 1, line 2 (and its bass line), the chords.
const SYNTH_CHOICES = [...SYNTHS.map((m) => [String(m), `Synth ${m}`]), ['0', 'Off']];
bindSelect('osc2-synth', 'line2Synth', SYNTH_CHOICES);
// The chords' and the arp's synths: any number, each switched on or off in their window (or
// with Chords / Arp in a Synth window).
const cleanSynths = (list) => [...new Set(list)].filter((m) => SYNTHS.includes(m)).sort((a, b) => a - b);
function setChordSynths(list) {
  settings.chordSynths = cleanSynths(list);
  renderSynthSets();
  if (ctx) updatePad(ctx.currentTime); // a held pad moves over
  save();
}
function setArpSynths(list) {
  settings.arpSynths = cleanSynths(list);
  renderSynthSets();
  save();
}
/** A row of Synth 1–5 switches for a source that can play on several. */
function renderSynthSet(boxId, noneId, list, set, what) {
  $(boxId).replaceChildren(...SYNTHS.map((m) => {
    const b = document.createElement('button');
    const on = list.includes(m);
    b.className = 'route-chip';
    b.textContent = `Synth ${m}`;
    b.setAttribute('aria-pressed', String(on));
    b.title = on ? `${what} play on Synth ${m}: press to take them off it` : `Press to play ${what.toLowerCase()} on Synth ${m} too`;
    b.addEventListener('click', () => { set(on ? list.filter((k) => k !== m) : [...list, m]); renderSynthUsers(); });
    return b;
  }));
  $(noneId).hidden = list.length > 0;
}
function renderSynthSets() {
  renderSynthSet('chord-synths', 'chord-synths-none', chordSynsHome(), setChordSynths, 'The chords');
  renderSynthSet('arp-synths', 'arp-synths-none', arpSynsHome(), setArpSynths, 'The arp\'s notes');
}
onRecall(renderSynthSets);
renderSynthSets();
bindSelect('tuning', 'tuning', Object.entries(TUNINGS), () => {
  clearSweet();
  applyPure();
  if (ctx) padFollow(ctx.currentTime, 0.05);
  monoRoot = undefined; // retune a held mono note on the next 16th
  if (arpTail) arpTail.root = undefined; // and a ringing arp note
});
$('tuning-pure').addEventListener('change', () => {
  settings.tuningPure = $('tuning-pure').checked;
  applyPure();
  save();
});
bindSelect('tuning-key', 'tuningKey',
  [['auto', 'Auto'], ...['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'].map((n, i) => [String(i), n])],
  () => { clearSweet(); renderPure(); if (ctx) padFollow(ctx.currentTime, 0.05); monoRoot = undefined; if (arpTail) arpTail.root = undefined; });
renderPure(); // the audio side is applied when audio starts (ensureAudio)
onRecall(applyPure);
bindRange('humanize', 'humanize', (v) => (v ? `${v}%` : 'off'));
onRecall(() => { $('chord-sub-level').disabled = settings.chordSub === 'off'; })();
for (let o = -2; o <= 2; o++) $('chord-octave').add(new Option(o > 0 ? `+${o}` : String(o), String(o)));
bindSelect('chord-octave', 'chordOctave');
bindRange('chord-gate', 'chordGate', (v) => `${v}%`);
bindRange('chord-level', 'chordLevel', (v) => `${v}%`);
bindSelect('chord-mode', 'chordMode', [['rhythm', 'Rhythm'], ['pad', 'Pad (always on)']], () => {
  renderChordMode();
  if (ctx && (playing || padVoices.size)) updatePad(ctx.currentTime); // start only while playing; always allow release
});
bindLog('pad-attack', 'padAttack', 5, 5000, (v) => (v < 1000 ? `${v} ms` : `${(v / 1000).toFixed(2)} s`), () => chordSyns().forEach(liveUpdate));
bindLog('pad-release', 'padRelease', 20, 8000, (v) => (v < 1000 ? `${v} ms` : `${(v / 1000).toFixed(2)} s`), () => chordSyns().forEach(liveUpdate));
bindLog('pad-glide', 'padGlide', 1, 2000, (v) => (v < 1000 ? `${v} ms` : `${(v / 1000).toFixed(2)} s`));
/** Pad mode greys out the Euclidean controls and shows Attack/Release. */
function renderChordMode() {
  const pad = settings.chordMode === 'pad';
  $('chord-panel').classList.toggle('pad', pad);
  for (const id of ['chord-rate', 'chord-steps', 'chord-hits', 'chord-rotate', 'chord-gate', 'chord-syncopate', 'chord-tie']) {
    $(id).closest('label').classList.toggle('rhythm-only', true);
  }
  $('chord-pattern').closest('.field').classList.add('rhythm-only');
  $('pad-row').hidden = !pad;
  $('pad-glide').closest('label').classList.toggle('dim', !settings.chordFollowSeq);
}
onRecall(renderChordMode)();
$('chord-syncopate').checked = settings.chordSyncopate;
$('chord-syncopate').addEventListener('change', () => {
  settings.chordSyncopate = $('chord-syncopate').checked;
  $('chord-tie').disabled = !settings.chordSyncopate;
  save();
});
$('chord-tie').checked = settings.chordTie;
$('chord-tie').disabled = !settings.chordSyncopate;
$('chord-tie').addEventListener('change', () => { settings.chordTie = $('chord-tie').checked; save(); });
onRecall(() => {
  for (const [id, key] of [['chord-syncopate', 'chordSyncopate'], ['chord-tie', 'chordTie'], ['chord-gate-arp', 'chordGateArp'], ['chord-follow', 'chordFollowSeq']]) {
    $(id).checked = !!settings[key];
  }
  $('chord-tie').disabled = !settings.chordSyncopate;
});
$('chord-gate-arp').checked = settings.chordGateArp;
$('chord-gate-arp').addEventListener('change', () => { settings.chordGateArp = $('chord-gate-arp').checked; save(); });
$('chord-strike').checked = settings.chordStrike;
onRecall(() => { $('chord-strike').checked = settings.chordStrike; });
$('chord-strike').addEventListener('change', () => { settings.chordStrike = $('chord-strike').checked; save(); });
$('chord-keys').checked = settings.chordKeys;
onRecall(() => { $('chord-keys').checked = settings.chordKeys; });
$('chord-keys').addEventListener('change', () => {
  settings.chordKeys = $('chord-keys').checked;
  if (ctx) updatePad(ctx.currentTime); // a held pad lets go of (or takes up) the keys at once
  save();
});
$('chord-revoice').checked = !!settings.chordRevoice;
onRecall(() => { $('chord-revoice').checked = !!settings.chordRevoice; });
$('chord-revoice').addEventListener('change', () => { settings.chordRevoice = $('chord-revoice').checked; save(); });
$('chord-follow').checked = settings.chordFollowSeq;
$('chord-follow').addEventListener('change', () => {
  settings.chordFollowSeq = $('chord-follow').checked;
  renderChordMode();
  if (ctx) padFollow(ctx.currentTime); // a pad snaps back to the chord (or onto the step) at once
  save();
});
for (let c = 1; c <= 16; c++) $('chord-midi-ch').add(new Option(String(c), String(c - 1)));
bindSelect('chord-midi-ch', 'chordMidiCh', null, () => midi.allNotesOff());
onRecall(renderChordRhythm)(); // (also for scenes and sections: steps, hits and rotate)

// ---------------------------------------------------------------- UI: progression
const NOTE_CLASSES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_CLASSES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
/** A slot's root as written: with a flat when it came from a chart that way. */
const rootName = (pc, flat) => (flat ? FLAT_CLASSES : NOTE_CLASSES)[((pc % 12) + 12) % 12];
const CHORD_SUFFIX = Object.fromEntries(Object.entries(CHORDS).map(([t, c]) => [t, c.suffix]));
const slotEls = [];

/** A chord's name: its root and suffix (C13♭9), or a polychord as its triad over the 7th chord (A/C7). */
function chordName(root, type, flat) {
  const c = CHORDS[type];
  if (c?.upper != null) {
    const fl = flat || [1, 3, 6, 8, 10].includes(((root % 12) + 12) % 12); // D♭7, E♭7… as jazz writes them
    return `${rootName(root + c.upper, fl || c.flatUpper)}/${rootName(root, fl)}7`;
  }
  return rootName(root, flat) + CHORD_SUFFIX[type];
}
function slotName(slot) {
  return slot.type === 'rest' ? '—' : chordName(slot.root, slot.type, slot.flat);
}

/** What each slot plays, after inversions and voice leading. */
function progVoicings() {
  return progressionVoicings(settings.progression.slice(0, settings.progLength), settings.progOctave, settings.progVoicing, settings.progRevoice);
}

// ---- Rhythm: the changes moved off the bar lines (progrhythm.js), from the chords' written lengths.
/** Give the progression a (new) rhythm in the style chosen: from each chord's written length. */
function applyProgRhythm(style = settings.progRhythm) {
  mergeRepeats(); // (the last rhythm's repeats back into their chords: a fresh start)
  const n = settings.progLength;
  const slots = settings.progression.slice(0, n);
  // With Bars set, the chords laid out over that many bars first (however many there are).
  const grid = settings.progBars > 0 ? fitBars(n, settings.progBars) : slots.map((s) => (okBeats(s.grid) ? s.grid : s.beats));
  const out = rhythmize(grid, style);
  slots.forEach((s, i) => {
    if (style === 'straight') { s.beats = grid[i]; delete s.grid; } else { s.grid = grid[i]; s.beats = out[i]; }
  });
  // Repeats: some chords struck again within their length, each restrike a slot of its own.
  if (settings.progRepeats && settings.progRepeats !== 'off') {
    const parts = chordRepeats(slots.map((s) => s.beats), settings.progRepeats);
    const next = [];
    slots.forEach((s, i) => {
      const [first, ...more] = s.type === 'rest' ? [s.beats] : parts[i];
      s.beats = first;
      next.push(s);
      for (const b of more) {
        const { grid: _g, ...copy } = s;
        next.push({ ...copy, beats: b, rep: true });
      }
    });
    if (next.length <= MAX_PROGRESSION) {
      settings.progression.splice(0, n, ...next);
      settings.progLength = next.length;
    }
  }
}

/** Put chord repeats (slots marked rep, still the chord before them) back into their chords. */
function mergeRepeats() {
  const slots = settings.progression.slice(0, settings.progLength);
  const kept = [];
  for (const s of slots) {
    const prev = kept[kept.length - 1];
    if (s.rep && prev && prev.root === s.root && prev.type === s.type) { prev.beats += s.beats; continue; }
    delete s.rep; // (changed since: a chord of its own now)
    kept.push(s);
  }
  if (kept.length === slots.length) return;
  settings.progression.splice(0, slots.length, ...kept);
  settings.progLength = kept.length;
}

function progEdited() {
  progIndex = -1; // pick up the change on the next clock pulse
  renderProgression(); // smooth voicing can change the other slots' inversions
  save();
}

/** Slot elements are made as the progression needs them (a tune's chart can use 100+). */
function ensureSlots(n) {
  const wrap = $('prog-slots');
  for (let i = slotEls.length; i < Math.min(n, MAX_PROGRESSION); i++) {
    const el = document.createElement('div');
    el.className = 'slot';
    el.innerHTML = `
      <div class="num">${i + 1}</div>
      <div class="name"></div>
      <select class="root" aria-label="Slot ${i + 1} root"></select>
      <select class="type" aria-label="Slot ${i + 1} chord"></select>
      <select class="inv" aria-label="Slot ${i + 1} inversion"></select>
      <select class="oct" aria-label="Slot ${i + 1} register" title="Register: move this chord up or down an octave or two"></select>
      <select class="beats" aria-label="Slot ${i + 1} length"></select>`;
    const root = el.querySelector('.root');
    const type = el.querySelector('.type');
    const beats = el.querySelector('.beats');
    const inv = el.querySelector('.inv');
    INVERSIONS.forEach((label, v) => inv.add(new Option(label, String(v))));
    const oct = el.querySelector('.oct');
    for (const o of SLOT_OCTAVES) oct.add(new Option(o === 0 ? 'Oct 0' : `Oct ${o > 0 ? '+' : '−'}${Math.abs(o)}`, String(o)));
    NOTE_CLASSES.forEach((n, v) => root.add(new Option(n, String(v))));
    for (const [t, { label }] of Object.entries(CHORDS)) type.add(new Option(label, t));
    type.add(new Option('Rest', 'rest'));
    for (const b of PROGRESSION_BEATS) {
      const bars = b / 4; // the long ones in bars too: 8 beats (2 bars), 10 beats (2½ bars)
      const inBars = b >= 8 && Number.isInteger(bars * 2) ? ` (${Math.floor(bars)}${bars % 1 ? '½' : ''} bars)` : '';
      beats.add(new Option(beatsLabel(b) + inBars, String(b)));
    }
    const update = () => {
      const was = settings.progression[i] || {};
      const len = Number(beats.value);
      settings.progression[i] = {
        root: Number(root.value), type: type.value, beats: len, inv: Number(inv.value),
        oct: Number(oct.value),
        // Its written length: as it was, unless you've changed its length (then that's what's written).
        ...(okBeats(was.grid) && len === was.beats ? { grid: was.grid } : len !== was.beats && was.grid !== undefined ? { grid: len } : {}),
      };
      progEdited();
    };
    [root, type, inv, oct, beats].forEach((s) => s.addEventListener('change', update));
    wrap.append(el);
    slotEls.push(el);
  }
}

/** Slots shown: at least the first 8 (past the length, dimmed), else as many as play. */
const slotsShown = () => Math.max(8, settings.progLength);

function buildProgression() {
  ensureSlots(8);
  const len = $('prog-length');
  for (let n = 1; n <= 8; n++) {
    const b = document.createElement('button');
    b.textContent = n;
    b.dataset.n = n;
    b.title = `${n} chord${n > 1 ? 's' : ''}`;
    b.addEventListener('click', () => {
      settings.progLength = n;
      if (settings.progBars > 0) applyProgRhythm(); // the chords spread over the bars
      renderProgression();
      progEdited();
    });
    len.append(b);
  }
  // Any length, up to a whole tune.
  const count = $('prog-len-n');
  count.max = String(MAX_PROGRESSION);
  count.addEventListener('change', () => {
    const n = Math.max(1, Math.min(MAX_PROGRESSION, Math.round(Number(count.value)) || 1));
    settings.progLength = n;
    if (settings.progBars > 0) applyProgRhythm();
    renderProgression();
    progEdited();
  });

  for (let o = 1; o <= 6; o++) $('prog-octave').add(new Option(`C${o}`, String(o)));
  bindSelect('prog-octave', 'progOctave', null, () => progEdited());
  bindSelect('prog-voicing', 'progVoicing', Object.entries(PROG_VOICINGS), () => progEdited());
  $('prog-revoice').checked = settings.progRevoice !== false;
  onRecall(() => { $('prog-revoice').checked = settings.progRevoice !== false; });
  $('prog-revoice').addEventListener('change', () => { settings.progRevoice = $('prog-revoice').checked; progEdited(); });
  const renderRhythmBtn = () => { $('prog-rhythm-new').disabled = settings.progRhythm === 'straight' && !(settings.progBars > 0) && settings.progRepeats === 'off'; };
  // (A recalled scene keeps its rhythm: only a change made here lays the chords out again.)
  bindSelect('prog-rhythm', 'progRhythm', Object.entries(PROG_RHYTHMS), renderRhythmBtn);
  $('prog-rhythm').addEventListener('change', () => { applyProgRhythm(); progEdited(); });
  bindSelect('prog-bars', 'progBars', PROG_BARS.map((b) => [String(b), b ? `${b} bar${b > 1 ? 's' : ''}` : 'Free']), () => { renderRhythmBtn(); renderProgLength(); });
  $('prog-bars').addEventListener('change', () => { if (settings.progBars > 0) { applyProgRhythm(); progEdited(); } });
  $('prog-rhythm-new').addEventListener('click', () => { applyProgRhythm(); progEdited(); });
  bindSelect('prog-repeats', 'progRepeats', Object.entries(PROG_REPEATS), renderRhythmBtn);
  $('prog-repeats').addEventListener('change', () => { applyProgRhythm(); progEdited(); });
  onRecall(renderRhythmBtn)();
  bindSelect('prog-mod-every', 'progModEvery',
    MOD_EVERY.map((n) => [String(n), n === 0 ? 'Off' : `every ${n === 1 ? 'round' : `${n} rounds`}`]), () => { renderModBy(); progEdited(); });
  bindSelect('prog-fill', 'progFill', Object.entries(PROG_FILL_STYLES), () => progEdited());
  bindSelect('prog-fill-every', 'progFillEvery', PROG_FILL_EVERY.map((n) => [String(n), n === 1 ? 'every round' : `every ${n} rounds`]), () => progEdited());
  bindSelect('prog-fill-length', 'progFillLength', PROG_FILL_LENGTHS.map((n) => [String(n), n === 1 ? 'last chord' : `last ${n} chords`]), () => progEdited());
  bindRange('prog-fill-chance', 'progFillChance', (v) => `${v}%`, () => progEdited());
  bindSelect('prog-mod-by', 'progModBy',
    Object.entries(MOD_INTERVALS).sort((a, b) => (Number(a[0]) < 0) - (Number(b[0]) < 0) || Math.abs(a[0]) - Math.abs(b[0])),
    () => progEdited());
  renderModBy();

  const preset = $('prog-preset');
  for (const name of Object.keys(PROGRESSION_PRESETS)) preset.add(new Option(name, name));
  preset.addEventListener('change', () => {
    const chords = PROGRESSION_PRESETS[preset.value];
    preset.value = '';
    if (!chords) return;
    chords.forEach(([root, type], i) => { settings.progression[i] = { root, type, beats: 4, inv: 0, oct: 0 }; });
    settings.progLength = chords.length;
    applyProgRhythm();
    settings.progSong = '';
    settings.progStyle = '';
    notNegative();
    renderProgression();
    progEdited();
  });

  confirmClick($('prog-clear'), () => {
    settings.progression = settings.progression.map(() => ({ root: 0, type: 'rest', beats: 4, inv: 0, oct: 0 }));
    settings.progLength = 4;
    settings.progRhythm = 'straight';
    $('prog-rhythm').value = 'straight';
    settings.progSong = '';
    settings.progStyle = '';
    settings.progModEvery = 0;
    $('prog-mod-every').value = '0';
    notNegative();
    renderModBy();
    progIndex = -1;
    resetProgression();
    renderProgression();
    progEdited();
  });

  $('prog-on').addEventListener('click', () => {
    settings.progOn = !settings.progOn;
    if (settings.progOn) {
      progIndex = -1;
      ensureAudio();
      // Start the transport so the progression plays without holding any keys.
      if (!playing && settings.sync === 'internal') setPlaying(true);
    } else {
      resetProgression();
      showProgSlot(-1);
      renderKeyState();
    }
    renderProgression();
    save();
  });
}

function renderSlot(i, voicing) {
  const el = slotEls[i];
  const slot = settings.progression[i];
  const off = i >= settings.progLength;
  const rest = slot.type === 'rest';
  el.querySelector('.root').value = String(slot.root);
  el.querySelector('.type').value = slot.type;
  const beatsSel = el.querySelector('.beats');
  if (![...beatsSel.options].some((o) => Number(o.value) === slot.beats)) {
    // A held chord from a chart, or an older ¼-beat change: in its place in the menu.
    const after = [...beatsSel.options].find((o) => Number(o.value) > slot.beats);
    beatsSel.add(new Option(beatsLabel(slot.beats), String(slot.beats)), after || null);
  }
  beatsSel.value = String(slot.beats);
  el.querySelector('.oct').value = String(slot.oct || 0);
  el.querySelector('.oct').disabled = rest || off;
  el.querySelector('.root').disabled = rest || off;
  // Smooth voicing picks every inversion after the first chord's.
  const prev = settings.progression[i - 1];
  const again = settings.progRevoice !== false && i > 0 && !rest && prev && prev.root === slot.root && prev.type === slot.type && (prev.oct || 0) === (slot.oct || 0); // re-voiced as a repeat
  const auto = (settings.progVoicing !== 'set' || again) && i > 0;
  const inv = el.querySelector('.inv');
  const size = rest ? 1 : CHORDS[slot.type].intervals.length;
  [...inv.options].forEach((o, k) => { o.hidden = k >= size; });
  inv.value = String(auto && voicing ? voicing.inv : Math.min(slot.inv || 0, size - 1));
  inv.disabled = rest || off || auto || !!CHORDS[slot.type]?.fixed; // a polychord keeps its voicing
  inv.title = auto ? (again ? 'Re-voiced: the chord again, in its next inversion (Re-voice repeats)' : 'Chosen by the voicing: which chord tone ended up in the bass') : 'Inversion: which chord note is lowest';
  const bass = voicing?.notes?.[0];
  const nameEl = el.querySelector('.name');
  nameEl.textContent = slotName(slot);
  nameEl.classList.toggle('long', nameEl.textContent.length > 4); // Bbmaj7, C#m7♭5: smaller, so it fits
  // The root menu spelled the same way as the name (Bb, not A#).
  const rootSel = el.querySelector('.root');
  if (rootSel.dataset.flat !== String(!!slot.flat)) {
    rootSel.dataset.flat = String(!!slot.flat);
    [...rootSel.options].forEach((o, pc) => { o.textContent = rootName(pc, slot.flat); });
  }
  // A slash bass when an inversion puts another note under it (a chord in 4ths or 5ths may not start on its root anyway).
  if (!rest && bass !== undefined && bass % 12 !== (slot.root + (CHORDS[slot.type]?.intervals[0] || 0)) % 12) {
    const over = document.createElement('small');
    over.className = 'bass';
    over.textContent = `/${rootName(bass, slot.flat)}`; // slash chord: the inversion's bass note
    nameEl.append(over);
  }
}

/** The loop's length as it is, beside Bars (marked when the chords' lengths don't add up to it). */
function renderProgLength() {
  const beats = settings.progression.slice(0, settings.progLength).reduce((t, s) => t + (s?.beats || 0), 0);
  const bars = beats / 4;
  const text = `${Number.isInteger(bars) ? bars : bars.toFixed(2).replace(/0$/, '')} bar${bars === 1 ? '' : 's'}`;
  const off = settings.progBars > 0 && Math.abs(bars - settings.progBars) > 1e-9;
  const el = $('prog-total');
  el.textContent = settings.progBars > 0 ? (off ? `now ${text}` : '') : `= ${text}`;
  el.title = off ? 'The chords\' lengths (set by hand, or more chords than beats) don\'t add up to the Bars: change Bars or the number of chords, or press New rhythm, to spread them again' : '';
}

function renderProgression() {
  renderProgLength();
  $('prog-on').setAttribute('aria-pressed', String(settings.progOn));
  $('prog-on').textContent = settings.progOn ? 'On' : 'Off';
  $('prog-panel').classList.toggle('off', !settings.progOn);
  showProgKey(progShift);
  $('prog-length').querySelectorAll('button').forEach((b) => {
    b.setAttribute('aria-pressed', String(Number(b.dataset.n) === settings.progLength));
  });
  $('prog-len-n').value = String(settings.progLength);
  $('prog-song').textContent = settings.progSong || '';
  const shown = slotsShown();
  ensureSlots(shown);
  const voicings = progVoicings();
  slotEls.forEach((el, i) => {
    el.hidden = i >= shown;
    if (el.hidden) return;
    const off = i >= settings.progLength;
    el.classList.toggle('disabled', off);
    el.querySelectorAll('select').forEach((s) => { s.disabled = off; });
    // Slots past the length still show their own inversion as a slash chord.
    renderSlot(i, voicings[i] || { notes: slotNotes(settings.progression[i], settings.progOctave), inv: settings.progression[i].inv || 0 });
  });
}

/** The modulation interval only matters when modulation is on. */
function renderModBy() {
  $('prog-mod-by').disabled = !settings.progModEvery;
  $('prog-mod-all').disabled = !settings.progModEvery;
  $('prog-mod-all').checked = settings.progModAll;
}
$('prog-mod-all').addEventListener('change', () => {
  settings.progModAll = $('prog-mod-all').checked;
  engine.heldShift = settings.progModAll ? progShift : 0;
  save();
});
onRecall(renderModBy);

/** Show which key the progression is in now (relative to how it's written). */
function showProgKey(shift = 0) {
  const el = $('prog-key');
  if (!settings.progModEvery || !settings.progOn) { el.textContent = ''; return; }
  const first = settings.progression[0];
  const key = first && first.type !== 'rest' ? ` (${NOTE_CLASSES[(first.root + shift + 12) % 12]})` : '';
  el.textContent = `Key ${shift > 0 ? '+' : shift < 0 ? '−' : '±'}${Math.abs(shift)}${key}`;
}

let lastSlotEl = null;
/** The playing slot lit; on a fill, it shows the fill's chord for as long as it plays. */
function showProgSlot(i, fill = null) {
  if (lastSlotEl) {
    lastSlotEl.classList.remove('current');
    if (lastSlotEl.classList.contains('filling')) {
      lastSlotEl.classList.remove('filling');
      const name = lastSlotEl.querySelector('.name');
      if (name && name.dataset.set !== undefined) { name.innerHTML = name.dataset.set; delete name.dataset.set; }
    }
  }
  lastSlotEl = slotEls[i] || null;
  lastSlotEl?.classList.add('current');
  if (lastSlotEl && fill) {
    lastSlotEl.classList.add('filling');
    const name = lastSlotEl.querySelector('.name');
    if (name) {
      name.dataset.set = name.innerHTML; // the chord as set, back when the fill's over
      name.textContent = slotName(fill);
      name.classList.toggle('long', name.textContent.length > 4);
    }
  }
}

buildProgression();

// ---- iReal Pro: open an exported playlist (.html) or paste an irealb:// link, then pick a
// song: its changes, once through the form, become the progression.
const IREAL_KEY = 'arp-seq-ireal'; // the last imported list, kept on this device
let irealSongs = [];
function setIrealSongs(songs, from) {
  irealSongs = songs;
  renderIrealList();
  $('ireal-status').textContent = songs.length
    ? `${songs.length} song${songs.length === 1 ? '' : 's'}${from ? ` from ${from}` : ''}. Pick one to load its changes.`
    : 'No iReal Pro songs found there. Use an exported playlist (.html) or an irealb:// link.';
}
function importIreal(text, from) {
  const songs = readSongs(text);
  if (songs.length) {
    try { localStorage.setItem(IREAL_KEY, JSON.stringify({ text: String(text).match(/irealb(?:ook)?:\/\/[^"'<>\s]+/g).join('\n'), from })); } catch { /* too big for storage: kept for this visit */ }
  }
  setIrealSongs(songs, from);
}
function renderIrealList() {
  const list = $('ireal-list');
  list.replaceChildren();
  const q = $('ireal-search').value.trim().toLowerCase();
  const all = [...irealSongs.map((s) => ({ s, example: false })), ...EXAMPLE_SONGS.map((s) => ({ s, example: true }))];
  const hits = all.filter(({ s }) => !q || `${s.title} ${s.composer}`.toLowerCase().includes(q));
  for (const { s, example } of hits.slice(0, 300)) {
    const b = document.createElement('button');
    b.className = 'ireal-song';
    b.innerHTML = '<b></b><small></small>';
    b.querySelector('b').textContent = s.title;
    b.querySelector('small').textContent = [s.composer, s.style, s.key && `in ${s.key.replace('-', 'm')}`, example && 'example'].filter(Boolean).join(' · ');
    b.addEventListener('click', () => loadIrealSong(s));
    list.append(b);
  }
  if (hits.length > 300) list.append(Object.assign(document.createElement('p'), { className: 'hint', textContent: `…and ${hits.length - 300} more: search to narrow it down.` }));
}
function loadIrealSong(song) {
  notNegative();
  const { slots } = songSlots(song);
  if (!slots.length) { $('ireal-status').textContent = `Couldn't read any chords in ${song.title}.`; return; }
  const used = slots.slice(0, MAX_PROGRESSION);
  used.forEach((s, i) => {
    // A slash chord whose bass is a chord tone: the inversion that puts it lowest.
    let inv = 0;
    if (s.bass !== null && s.type !== 'rest') {
      const k = CHORDS[s.type].intervals.findIndex((iv) => (s.root + iv) % 12 === s.bass);
      if (k > 0 && k < INVERSIONS.length) inv = k;
    }
    settings.progression[i] = { root: s.root, type: s.type, beats: Math.min(MAX_SLOT_BEATS, s.beats), inv, oct: 0, ...(s.flat ? { flat: true } : {}) };
  });
  settings.progLength = used.length;
  settings.progSong = `${song.title}${song.composer ? ` (${song.composer})` : ''}`;
  settings.progStyle = song.style || '';
  settings.progRhythm = 'straight'; // a chart plays as written
  $('prog-rhythm').value = 'straight';
  settings.progBars = 0; // …at its own length
  $('prog-bars').value = '0';
  $('prog-rhythm-new').disabled = true;
  renderBassRate(); // Auto style may now be bossa
  if (song.bpm > 0 && settings.sync === 'internal') setBpm(song.bpm);
  if (!settings.progOn) { settings.progOn = true; progIndex = -1; }
  renderProgression();
  progEdited();
  $('ireal-status').textContent = `Loaded ${song.title}: ${used.length} chord${used.length === 1 ? '' : 's'}`
    + (slots.length > used.length ? ` (the first ${MAX_PROGRESSION} of ${slots.length})` : '')
    + (song.bpm > 0 ? `, at its ${song.bpm} BPM.` : '. Press Play.');
}
function showIrealBox(open) {
  const box = $('ireal-box');
  box.hidden = !open;
  $('ireal-btn').setAttribute('aria-pressed', String(open));
  // While it's open the window is drawn normally: Safari can miss a window growing while
  // it skips off-screen windows (content-visibility).
  $('prog-panel').style.contentVisibility = open ? 'visible' : '';
  if (!open) return;
  renderIrealList();
  // It opens under the button, which may be at the bottom of the screen: bring it into view.
  requestAnimationFrame(() => box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
}
$('ireal-btn').addEventListener('click', () => showIrealBox($('ireal-box').hidden));

function renderNegative() {
  $('prog-negative').setAttribute('aria-pressed', String(!!settings.progNegative));
  $('prog-negative').textContent = settings.progNegative ? 'Negative ✓' : 'Negative';
}
onRecall(renderNegative)();
/** A new progression (a preset, a tune, a generated one, cleared) isn't mirrored. */
function notNegative() {
  settings.progNegative = false;
  settings.progNegativeTonic = null;
  settings.progNegativeFrom = null;
  renderNegative();
  $('prog-negative-status').textContent = '';
}
// ---- Negative harmony: the whole progression mirrored across the key's tonic–fifth axis
// (fill.js). Again turns it back.
$('prog-negative').addEventListener('click', () => {
  const slots = settings.progression.slice(0, settings.progLength);
  const tonic = writtenTonic(slots);
  if (tonic === null) { $('prog-negative-status').textContent = 'No chords to mirror.'; return; }
  const axis = NEGATIVE_AXES[settings.progNegAxis] ? settings.progNegAxis : 'tonic5';
  const flat = (n) => ([1, 3, 8, 10].includes(n.root) ? { flat: true } : { flat: undefined });
  if (settings.progNegative && Array.isArray(settings.progNegativeFrom) && settings.progNegativeFrom.length === slots.length) {
    // Back as written: exactly the chords it was (some axes don't mirror back onto themselves).
    settings.progNegativeFrom.forEach((s, i) => { settings.progression[i] = structuredClone(s); });
  } else {
    const was = structuredClone(slots);
    const out = negativeProgression(slots, tonic, { axis, voicing: !!settings.progNegVoicing, octave: settings.progOctave });
    out.forEach((n, i) => { if (n.type !== 'rest') settings.progression[i] = { ...n, ...flat(n) }; });
    settings.progNegativeFrom = settings.progNegative ? null : was;
  }
  settings.progNegative = !settings.progNegative;
  settings.progNegativeTonic = settings.progNegative ? tonic : null;
  if (!settings.progNegative) settings.progNegativeFrom = null;
  renderNegative();
  const where = axis === 'tonic5' ? `around ${NOTE_CLASSES[tonic]}–${NOTE_CLASSES[(tonic + 7) % 12]}` : axis === 'tonic' ? `around ${NOTE_CLASSES[tonic]}` : axis === 'own' ? 'each chord around its own root and 5th' : `around the key each chord heads for (else ${NOTE_CLASSES[tonic]})`;
  $('prog-negative-status').textContent = `${settings.progNegative ? `Negative harmony, ${where}${settings.progNegVoicing ? ', voicings mirrored' : ''}` : 'Back as written'}: ${slots.map((_, i) => slotName(settings.progression[i])).join(' ')}`;
  renderProgression();
  progEdited();
});
bindSelect('prog-neg-axis', 'progNegAxis', Object.entries(NEGATIVE_AXES));
$('prog-neg-voicing').checked = !!settings.progNegVoicing;
$('prog-neg-voicing').addEventListener('change', () => { settings.progNegVoicing = $('prog-neg-voicing').checked; save(); });
onRecall(() => { $('prog-neg-voicing').checked = !!settings.progNegVoicing; });

// ---- The Tonnetz generator: a progression from a walk on the grid of triads (fill.js).
{
  const g = () => {
    const o = { walk: 'smooth', length: 4, beats: 4, start: 'first', sevenths: false, close: true, steps: [], ...(settings.tonnetzGen || {}) };
    if (!TONNETZ_COLOURS[o.colour]) o.colour = o.sevenths ? 'sevenths' : 'triads'; // (it was a 7ths box)
    return o;
  };
  for (const [k, { label }] of Object.entries(TONNETZ_COLOURS)) $('tonnetz-colour').add(new Option(label, k));
  for (const [k, label] of Object.entries(TONNETZ_WALKS)) $('tonnetz-walk').add(new Option(label, k));
  $('tonnetz-walk').add(new Option('Step by step: choose each move', 'steps'));
  // Step by step: a move for each chord after the first, and patterns to fill them with.
  const STEP_PATTERNS = {
    'jump close back': ['jump', 'close', 'back'],
    'jump back': ['jump', 'back'],
    'close close jump back': ['close', 'close', 'jump', 'back'],
    'near close home': ['near', 'close', 'home'],
    'far close back': ['far', 'close', 'back'],
    'P L P L (hexatonic)': ['P', 'L'],
    'P R P R (octatonic)': ['P', 'R'],
    'all close': ['close'],
  };
  for (const name of Object.keys(STEP_PATTERNS)) $('tonnetz-pattern').add(new Option(name, name));
  const stepsOf = (o) => Array.from({ length: Math.max(0, o.length - 1) }, (_, k) => (TONNETZ_STEPS[o.steps?.[k]] ? o.steps[k] : 'close'));
  const renderSteps = () => {
    const o = g();
    const box = $('tonnetz-steps');
    $('tonnetz-steps-row').hidden = o.walk !== 'steps';
    if (o.walk !== 'steps') return;
    box.replaceChildren();
    const steps = stepsOf(o);
    const first = document.createElement('span');
    first.className = 'tonnetz-step-start';
    first.textContent = '1';
    first.title = 'The first chord (Start)';
    box.append(first);
    steps.forEach((st, k) => {
      const sel = document.createElement('select');
      sel.setAttribute('aria-label', `Chord ${k + 2}: how far it moves`);
      for (const [v, label] of Object.entries(TONNETZ_STEPS)) {
        const opt = new Option(`${k + 2}: ${TONNETZ_STEP_SHORT[v]}`, v);
        opt.title = label;
        sel.add(opt);
      }
      sel.value = st;
      sel.title = TONNETZ_STEPS[st];
      sel.addEventListener('change', () => {
        const next = stepsOf(g());
        next[k] = sel.value;
        settings.tonnetzGen = { ...g(), steps: next };
        sel.title = TONNETZ_STEPS[sel.value];
        save();
      });
      box.append(sel);
    });
  };
  $('tonnetz-pattern').addEventListener('change', () => {
    const pat = STEP_PATTERNS[$('tonnetz-pattern').value];
    $('tonnetz-pattern').value = '';
    if (!pat) return;
    const o = g();
    settings.tonnetzGen = { ...o, steps: Array.from({ length: Math.max(0, o.length - 1) }, (_, k) => pat[k % pat.length]) };
    renderSteps();
    save();
  });
  for (const n of [2, 3, 4, 5, 6, 8, 12, 16]) $('tonnetz-length').add(new Option(String(n), String(n)));
  for (const n of [1, 2, 4, 8]) $('tonnetz-beats').add(new Option(`${n} beat${n > 1 ? 's' : ''}`, String(n)));
  const show = () => {
    const o = g();
    $('tonnetz-walk').value = o.walk;
    $('tonnetz-length').value = String(o.length);
    $('tonnetz-beats').value = String(o.beats);
    $('tonnetz-start').value = o.start;
    $('tonnetz-colour').value = o.colour;
    $('tonnetz-close').checked = o.close;
    $('tonnetz-bright').checked = !!o.bright;
    $('tonnetz-close').disabled = !['smooth', 'wide', 'cube', 'towers'].includes(o.walk);
    $('tonnetz-bright').disabled = !!PARSIMONY_GRAPHS[o.walk]; // (their doorways aren't major)
    $('tonnetz-colour').disabled = o.walk === 'towers'; // (7ths by nature)
    renderSteps();
  };
  const store = () => {
    settings.tonnetzGen = {
      walk: $('tonnetz-walk').value, length: Number($('tonnetz-length').value), beats: Number($('tonnetz-beats').value),
      start: $('tonnetz-start').value, colour: $('tonnetz-colour').value, close: $('tonnetz-close').checked, bright: $('tonnetz-bright').checked,
      steps: g().steps,
    };
    show();
    save();
  };
  for (const id of ['tonnetz-walk', 'tonnetz-length', 'tonnetz-beats', 'tonnetz-start', 'tonnetz-colour', 'tonnetz-close', 'tonnetz-bright']) $(id).addEventListener('change', store);
  show();
  $('tonnetz-btn').addEventListener('click', () => {
    const box = $('tonnetz-box');
    box.hidden = !box.hidden;
    $('tonnetz-btn').setAttribute('aria-pressed', String(!box.hidden));
  });
  $('tonnetz-go').addEventListener('click', () => {
    const o = g();
    const first = settings.progression[0];
    const start = o.start === 'first' && first && first.type !== 'rest'
      ? triadOf(first)
      : { root: Math.floor(Math.random() * 12), minor: Math.random() < 0.5 };
    const chords = o.walk === 'steps'
      ? tonnetzSteps({ start, steps: stepsOf(o), colour: o.colour, bright: !!o.bright }).chords
      : tonnetzProgression({ start, length: o.length, walk: o.walk, close: o.close, colour: o.colour, bright: !!o.bright });
    chords.forEach(({ root, type }, i) => {
      settings.progression[i] = { root, type, beats: o.beats, inv: 0, oct: 0, ...([1, 3, 8, 10].includes(root) ? { flat: true } : {}) };
    });
    settings.progLength = chords.length;
    applyProgRhythm(); // in the Rhythm chosen (Straight leaves them on the bar lines)
    settings.progSong = '';
    settings.progStyle = '';
    if (!settings.progOn) { settings.progOn = true; progIndex = -1; } // (renderProgression shows it on)
    notNegative();
    // Cube Dance and Power Towers: each arrow the note that moved a half step (–G→G♯→).
    if (PARSIMONY_GRAPHS[o.walk]) {
      const pcName = (n) => slotName({ root: n, type: 'maj', flat: [1, 3, 8, 10].includes(n) });
      const arrow = (a, b) => { const m = parsimonyMove(a, b); return m ? `${pcName(m.from)}→${pcName(m.to)}` : 'jump'; };
      const p = settings.progression;
      const back = chords.length > 1 ? parsimonyMove(chords[chords.length - 1], chords[0]) : null;
      $('tonnetz-path').textContent = chords.map((c, i) => (i ? ` –${arrow(chords[i - 1], c)}→ ` : '') + slotName(p[i])).join('')
        + (back ? ` (–${arrow(chords[chords.length - 1], chords[0])}→ back to ${slotName(p[0])})` : '');
      renderProgression();
      progEdited();
      return;
    }
    // The path, move by move (P, L, R, or two together), so you can see the walk.
    const tri = chords.map((c) => triadOf(c));
    const moveName = (a, b) => {
      for (const [m, f] of Object.entries(PLR)) if (JSON.stringify(f(a)) === JSON.stringify(b)) return m;
      for (const [m1, f1] of Object.entries(PLR)) for (const [m2, f2] of Object.entries(PLR)) if (m1 !== m2 && JSON.stringify(f2(f1(a))) === JSON.stringify(b)) return m1 + m2;
      return `${tonnetzMoves(a, b)} moves`; // a jump: further than two
    };
    // In Step by step, each arrow is named by the move chosen (with the distance a Jump went).
    const chosen = o.walk === 'steps' ? stepsOf(o) : null;
    const arrow = (i) => {
      const n = tonnetzMoves(tri[i - 1], tri[i]);
      const st = chosen?.[i - 1];
      if (st === 'back' || st === 'home') return st;
      if (st === 'same' || n === 0) return '=';
      if (st === 'near' || st === 'jump' || st === 'far') return `${st} ${n}`;
      return moveName(tri[i - 1], tri[i]);
    };
    const steps = chords.map((c, i) => (i ? ` –${arrow(i)}→ ` : '') + slotName(settings.progression[i]));
    const back = tonnetzDistance(tri[tri.length - 1], tri[0]);
    $('tonnetz-path').textContent = steps.join('') + (chords.length > 1 && back ? ` (–${moveName(tri[tri.length - 1], tri[0])}→ back to ${slotName(settings.progression[0])})` : '');
    renderProgression();
    progEdited();
  });
}
$('ireal-open').addEventListener('click', () => $('ireal-file').click());
$('ireal-file').addEventListener('change', async () => {
  const file = $('ireal-file').files[0];
  $('ireal-file').value = '';
  if (file) importIreal(await file.text(), file.name);
});
$('ireal-text').addEventListener('input', () => {
  const text = $('ireal-text').value;
  if (/irealb(ook)?:\/\//.test(text)) { importIreal(text, 'the pasted link'); $('ireal-text').value = ''; }
});
$('ireal-search').addEventListener('input', renderIrealList);
$('ireal-clear').addEventListener('click', () => {
  try { localStorage.removeItem(IREAL_KEY); } catch { /* ignore */ }
  irealSongs = [];
  renderIrealList();
  $('ireal-status').textContent = 'List cleared.';
});
// Drop an exported playlist on the Progression window.
$('prog-panel').addEventListener('dragover', (e) => e.preventDefault());
$('prog-panel').addEventListener('drop', async (e) => {
  const file = e.dataTransfer?.files?.[0];
  if (!file) return;
  e.preventDefault();
  showIrealBox(true);
  importIreal(await file.text(), file.name);
});
try {
  const saved = JSON.parse(localStorage.getItem(IREAL_KEY) || 'null');
  if (saved?.text) { irealSongs = readSongs(saved.text); $('ireal-status').textContent = irealSongs.length ? `${irealSongs.length} songs from ${saved.from || 'your last import'}.` : ''; }
} catch { /* storage unavailable */ }
// A progression saved (or a scene stored) at another length than Bars: Bars shows the length it
// has, if it's one of the choices (else Free), so it plays as it was and nothing is re-spread.
function progBarsFromLength() {
  const beats = settings.progression.slice(0, settings.progLength).reduce((t, s) => t + (s?.beats || 0), 0);
  if (settings.progBars > 0 && Math.abs(beats - settings.progBars * 4) < 1e-9) return;
  settings.progBars = PROG_BARS.includes(beats / 4) ? beats / 4 : 0;
  $('prog-bars').value = String(settings.progBars);
  $('prog-rhythm-new').disabled = settings.progRhythm === 'straight' && !(settings.progBars > 0) && settings.progRepeats === 'off';
}
onRecall(() => { if (recallSkips(/^prog|^tonnetz|^tuningKey$/)) return; progBarsFromLength(); progIndex = -1; renderProgression(); })();

// ---------------------------------------------------------------- UI: percussion
// The current kit's pattern, preset and mutes live in settings.drumRows / drumPreset /
// drumMuted; the other kits' are parked in settings.drumKitStore until switched back.
const drumCells = {}; // voice id -> [cell elements]
const drumLabels = {};
let drumCol = -1;

const kit = () => KITS[settings.drumKit] || KITS.latin;
const kitVoices = () => kit().voices;

/**
 * A stored pattern made valid for the kit: rows the kit has gained since it was
 * saved are added empty, so earlier edits survive. Null if nothing usable.
 */
function normalizeRows(rows, voices) {
  if (!rows || typeof rows !== 'object') return null;
  const ok = (r) => Array.isArray(r) && r.length === DRUM_STEPS;
  if (!voices.some(({ id }) => ok(rows[id]))) return null;
  const out = {};
  for (const { id } of voices) out[id] = ok(rows[id]) ? rows[id] : new Array(DRUM_STEPS).fill(0);
  return out;
}

/** Make the current kit's state valid (also used after loading an older save). */
/** A drum pattern ({preset, rows, conds, lens}) made valid for the current kit. */
function normalizeDrumState(state = {}) {
  const { presets, voices } = kit();
  const preset = presets[state.preset] || state.preset === 'custom' ? state.preset : Object.keys(presets)[0];
  const saved = normalizeRows(state.rows, voices);
  const rows = saved || parsePattern(presets[preset] || {}, voices);
  // A pattern fresh from a preset brings its own conditions and lengths (jazz comping, 3/4).
  const conds = saved ? (state.conds && typeof state.conds === 'object' ? state.conds : {}) : presetConds(presets[preset]);
  const lens = saved ? (state.lens && typeof state.lens === 'object' ? state.lens : {}) : presetLens(presets[preset], voices);
  const out = { preset, rows, conds: {}, lens: {} };
  for (const { id } of voices) {
    const c = Array.isArray(conds[id]) ? conds[id] : [];
    out.conds[id] = Array.from({ length: DRUM_STEPS }, (_, i) => (CONDITIONS[c[i]] !== undefined ? c[i] : ''));
    const n = Number(lens[id]);
    out.lens[id] = n >= 1 && n <= DRUM_STEPS ? n : DRUM_STEPS;
  }
  return out;
}

function loadKitState() {
  if (!KITS[settings.drumKit]) settings.drumKit = 'latin';
  const s = normalizeDrumState({
    preset: settings.drumPreset, rows: settings.drumRows, conds: settings.drumConds, lens: settings.drumLens,
  });
  settings.drumPreset = s.preset;
  settings.drumRows = s.rows;
  settings.drumConds = s.conds;
  settings.drumLens = s.lens;
  if (!settings.drumMuted || typeof settings.drumMuted !== 'object') settings.drumMuted = {};
  if (!SLOTS.includes(settings.drumSlot)) settings.drumSlot = 'A';
  if (!settings.drumSlots || typeof settings.drumSlots !== 'object') settings.drumSlots = {};
}

// ---- Pattern slots A–D: the slot being edited lives in drumRows/drumConds/drumLens/
// drumPreset; the others wait in drumSlots (per kit, via the kit store).
const SLOTS = ['A', 'B', 'C', 'D'];
const drumSlotCache = {};

function currentDrumState() {
  // (with its variation: Evolve and Fill every belong to the slot too)
  return {
    preset: settings.drumPreset, rows: settings.drumRows, conds: settings.drumConds, lens: settings.drumLens,
    evolve: settings.drumEvolve, fill: settings.drumFillEvery, metric: settings.drumMetric, metricOn: settings.drumMetricOn,
  };
}

/** A slot's Evolve and Fill every (the edited slot's are live; older slots use those). */
function drumSlotVariation(slot) {
  const s = slot && slot !== settings.drumSlot ? settings.drumSlots[slot] : null;
  return { evolve: s?.evolve ?? settings.drumEvolve, fill: s?.fill ?? settings.drumFillEvery, metric: s?.metric ?? settings.drumMetric, metricOn: s?.metricOn ?? settings.drumMetricOn };
}

/** Pattern data for a slot (the edited one is live; empty slots fall back to it). */
function drumSlotData(slot) {
  if (!slot || slot === settings.drumSlot || !settings.drumSlots[slot]) return currentDrumState();
  const stored = settings.drumSlots[slot];
  const cached = drumSlotCache[slot];
  if (cached && cached.src === stored && cached.kit === settings.drumKit) return cached.data;
  const data = normalizeDrumState(stored);
  drumSlotCache[slot] = { src: stored, kit: settings.drumKit, data };
  return data;
}

function selectDrumSlot(slot) {
  if (slot === settings.drumSlot) return;
  settings.drumSlots[settings.drumSlot] = structuredClone(currentDrumState());
  // A new slot starts as a copy of the one you were on, ready to vary.
  const next = settings.drumSlots[slot] ? structuredClone(settings.drumSlots[slot]) : structuredClone(currentDrumState());
  delete settings.drumSlots[slot];
  settings.drumSlot = slot;
  Object.assign(settings, { drumPreset: next.preset, drumRows: next.rows, drumConds: next.conds, drumLens: next.lens });
  if (Number.isFinite(next.evolve)) settings.drumEvolve = next.evolve;
  if (Number.isFinite(next.fill)) settings.drumFillEvery = next.fill;
  if (typeof next.metricOn === 'boolean') { settings.drumMetricOn = next.metricOn; settings.drumMetric = next.metric || settings.drumMetric; }
  renderMetric();
  $('drum-evolve').value = String(settings.drumEvolve);
  $('drum-evolve-val').textContent = settings.drumEvolve ? `${settings.drumEvolve}%` : 'off';
  $('drum-fill-every').value = String(settings.drumFillEvery);
  loadKitState();
  drawSoon('drumGrid', () => { buildDrumGrid(); fillDrumPresets(); renderDrumGrid(); });
  renderSlotButtons();
  save();
}
if (!settings.drumKitStore || typeof settings.drumKitStore !== 'object') settings.drumKitStore = {};
loadKitState();

function switchKit(next) {
  if (next === settings.drumKit || !KITS[next]) return;
  settings.drumKitStore[settings.drumKit] = {
    preset: settings.drumPreset, rows: settings.drumRows, muted: settings.drumMuted,
    conds: settings.drumConds, lens: settings.drumLens, slot: settings.drumSlot, slots: settings.drumSlots,
  };
  const stored = settings.drumKitStore[next] || {};
  settings.drumKit = next;
  settings.drumPreset = stored.preset;
  settings.drumRows = stored.rows;
  settings.drumMuted = stored.muted || {};
  settings.drumConds = stored.conds || {};
  settings.drumLens = stored.lens || {};
  settings.drumSlot = stored.slot || 'A';
  settings.drumSlots = stored.slots || {};
  loadKitState();
  // The feel goes with the pattern the kit opens on (an edited one keeps the feel in use).
  const opened = kit().presets[settings.drumPreset];
  if (opened) settings.drumFeel = opened.feel || 'straight';
  $('drum-feel').value = settings.drumFeel;
  renderSlotButtons();
  showDrumStep(-1, []);
  $('sample-tools').hidden = settings.drumKit !== 'user';
  if (settings.drumKit === 'user') updateSampleStatus();
  renderDrumMix();
  buildDrumGrid();
  fillDrumPresets();
  renderDrumGrid();
  save();
}

function fillDrumPresets() {
  const preset = $('drum-preset');
  preset.replaceChildren();
  for (const name of Object.keys(kit().presets)) preset.add(new Option(name, name));
  preset.add(new Option('Custom (edited)', 'custom'));
  preset.value = settings.drumPreset;
}

function buildDrumGrid() {
  const grid = $('drum-grid');
  grid.replaceChildren();
  for (const key of Object.keys(drumCells)) delete drumCells[key];
  for (const key of Object.keys(drumLabels)) delete drumLabels[key];
  drumCol = -1;
  for (const { id, label } of kitVoices()) {
    const name = document.createElement('button');
    name.className = 'drum-name';
    name.textContent = label;
    name.title = `Mute / unmute ${label}`;
    name.addEventListener('click', () => {
      settings.drumMuted[id] = !settings.drumMuted[id];
      renderDrumGrid();
      save();
    });
    if (settings.drumKit === 'user') {
      // Drop an audio file onto a row to load it there.
      name.addEventListener('dragover', (e) => { e.preventDefault(); name.classList.add('drop'); });
      name.addEventListener('dragleave', () => name.classList.remove('drop'));
      name.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();
        name.classList.remove('drop');
        addSampleFiles(e.dataTransfer.files, id);
      });
    }
    grid.append(name);
    drumLabels[id] = name;
    drumCells[id] = [];
    for (let s = 0; s < DRUM_STEPS; s++) {
      const c = document.createElement('button');
      c.className = `cell${s % 4 === 0 ? ' beat' : ''}`;
      c.setAttribute('aria-label', `${label} step ${s + 1}`);
      c.addEventListener('click', () => {
        if (settings.drumTapMode === 'cond') {
          // Condition mode: give this step the chosen condition (tap again to clear it).
          const conds = settings.drumConds[id];
          if (settings.drumRows[id][s] === 0) settings.drumRows[id][s] = 0.65;
          conds[s] = conds[s] === settings.drumCondPick ? '' : settings.drumCondPick;
        } else {
          // Cycle: off → hit → accent → off.
          const v = settings.drumRows[id][s];
          settings.drumRows[id][s] = v === 0 ? 0.65 : v < 1 ? 1 : 0;
          if (settings.drumRows[id][s] === 0) settings.drumConds[id][s] = '';
        }
        settings.drumPreset = 'custom';
        $('drum-preset').value = 'custom';
        renderDrumGrid();
        save();
      });
      grid.append(c);
      drumCells[id].push(c);
    }
    // This row's length: fewer steps than 16 and it loops early, drifting against the others.
    const len = document.createElement('select');
    len.className = 'drum-len';
    len.setAttribute('aria-label', `${label} length`);
    len.title = 'Row length: shorter rows loop sooner and drift against the others';
    for (let n = DRUM_STEPS; n >= 1; n--) len.add(new Option(String(n), String(n)));
    len.value = String(settings.drumLens[id]);
    len.addEventListener('change', () => {
      settings.drumLens[id] = Number(len.value);
      renderDrumGrid();
      save();
    });
    grid.append(len);
  }
}

function buildDrums() {
  for (const key of KIT_ORDER) $('drum-kit').add(new Option(KITS[key].label, key));
  $('drum-kit').value = settings.drumKit;
  $('drum-kit').addEventListener('change', () => switchKit($('drum-kit').value));
  fillDrumPresets();
  // Feel: straight 16ths (the Swing slider shuffles them), or the jazz triplet swing.
  const feelOk = () => {
    if (!['straight', 'triplet'].includes(settings.drumFeel)) settings.drumFeel = kit().presets[settings.drumPreset]?.feel || kit().feel || 'straight';
  };
  feelOk();
  bindSelect('drum-feel', 'drumFeel', [['straight', 'Straight'], ['triplet', 'Jazz swing']]);
  onRecall(() => { feelOk(); $('drum-feel').value = settings.drumFeel; });
  $('drum-preset').addEventListener('change', () => {
    const preset = $('drum-preset');
    if (preset.value === 'custom') return;
    settings.drumPreset = preset.value;
    settings.drumRows = parsePattern(kit().presets[preset.value], kitVoices());
    // The preset's own chance conditions (jazz comping) and row lengths (a 3/4 waltz), else none.
    settings.drumConds = presetConds(kit().presets[preset.value]);
    settings.drumLens = presetLens(kit().presets[preset.value], kitVoices());
    settings.drumFeel = kit().presets[preset.value].feel || 'straight'; // jazz patterns swing
    $('drum-feel').value = settings.drumFeel;
    // A feel's pattern (One Drop, Loose Hip Hop, Samba…) brings its groove.
    const groove = kit().presets[preset.value].groove;
    if (groove && GROOVES[groove]) { settings.groove = groove; $('groove').value = groove; }
    loadKitState();
    buildDrumGrid(); // the row-length menus too (a 3/4 preset loops every 12)
    renderDrumGrid();
    save();
  });
  buildDrumGrid();

  $('drum-on').addEventListener('click', () => {
    settings.drumOn = !settings.drumOn;
    if (settings.drumOn) {
      ensureAudio();
      // Start the transport so the percussion plays without holding any keys.
      if (!playing && settings.sync === 'internal') setPlaying(true);
    } else showDrumStep(-1, []);
    renderDrumGrid();
    save();
  });
  bindRange('drum-level', 'drumLevel', (v) => `${v}%`, applyFaders);
  for (let c = 1; c <= 16; c++) $('drum-midi-ch').add(new Option(String(c), String(c - 1)));
  bindSelect('drum-midi-ch', 'drumMidiCh', null, () => midi.allNotesOff());
}

function renderDrumGrid() {
  $('drum-on').setAttribute('aria-pressed', String(settings.drumOn));
  $('drum-on').textContent = settings.drumOn ? 'On' : 'Off';
  $('drum-panel').classList.toggle('off', !settings.drumOn);
  const user = settings.drumKit === 'user';
  if (user) renderSampleMap();
  for (const { id, label } of kitVoices()) {
    if (user) {
      const sample = sampleStore[id];
      drumLabels[id].classList.toggle('empty', !sample);
      drumLabels[id].title = sample
        ? `${label}: ${sample.name} · click to mute · drop a file to replace`
        : `${label}: empty · drop an audio file here`;
    }
    drumLabels[id].classList.toggle('muted', !!settings.drumMuted[id]);
    drumLabels[id].setAttribute('aria-pressed', String(!settings.drumMuted[id]));
    const len = settings.drumLens[id];
    drumCells[id].forEach((c, s) => {
      const v = settings.drumRows[id][s];
      const cond = v > 0 ? settings.drumConds[id][s] : '';
      c.classList.toggle('on', v > 0);
      c.classList.toggle('acc', v >= 1);
      c.classList.toggle('past', s >= len);
      c.classList.toggle('cond', !!cond);
      c.dataset.cond = cond ? CONDITIONS[cond].replace('Not fill', '!F').replace('Not first', '!1st').replace('First', '1st').replace('Fill', 'F') : '';
      c.title = cond ? `Plays: ${CONDITIONS[cond]}` : '';
    });
  }
}

/** Playhead: each row shows its own position (rows of different lengths drift apart). */
let drumNowCells = [];
let drumOverlayShown = false; // has this run told the grid about the bar yet?

/** Mark cells that Evolve (or a Song slot) changed this bar: added, dropped or re-levelled hits. */
function showDrumOverlay(overlay) {
  for (const { id } of kitVoices()) {
    (drumCells[id] || []).forEach((c, s) => {
      const d = overlay?.[id]?.[s] || '';
      c.classList.toggle('ev-add', d === 'add');
      c.classList.toggle('ev-drop', d === 'drop');
      c.classList.toggle('ev-change', d === 'change');
    });
  }
}

function showDrumStep(step, hits) {
  if (step < 0) { drumOverlayShown = false; showDrumOverlay(null); }
  for (const c of drumNowCells) c.classList.remove('now');
  drumNowCells = [];
  drumCol = step;
  const ids = kitVoices().map((v) => v.id).filter((id) => drumCells[id]);
  if (step >= 0) {
    for (const id of ids) {
      const cell = drumCells[id][step % (settings.drumLens[id] || DRUM_STEPS)];
      cell.classList.add('now');
      drumNowCells.push(cell);
    }
  }
  for (const id of ids) drumLabels[id].classList.toggle('hit', hits.includes(id));
  $('drum-fill-led')?.classList.toggle('lit', step >= 0 && isFillBar(step, settings.drumFillEvery));
}

// Variation controls: fill bars, what a tap does, and Add fill.
for (const n of FILL_EVERY) $('drum-fill-every').add(new Option(n ? `every ${n} bars` : 'Off', String(n)));
bindSelect('drum-fill-every', 'drumFillEvery');
bindSelect('drum-tap', 'drumTapMode', [['hits', 'Hits'], ['cond', 'Conditions']], () => {
  $('drum-cond').disabled = settings.drumTapMode !== 'cond';
});
bindSelect('drum-cond', 'drumCondPick', Object.entries(CONDITIONS).filter(([k]) => k));
$('drum-cond').disabled = settings.drumTapMode !== 'cond';
bindRange('drum-evolve', 'drumEvolve', (v) => (v ? `${v}%` : 'off'));
$('drum-add-fill').addEventListener('click', () => {
  const n = addFill(settings.drumRows, settings.drumConds, kitVoices());
  if (!settings.drumFillEvery) { settings.drumFillEvery = 4; $('drum-fill-every').value = '4'; }
  settings.drumPreset = 'custom';
  $('drum-preset').value = 'custom';
  renderDrumGrid();
  save();
  $('drum-add-fill').textContent = n ? `Fill added (${n} hits)` : 'No room for a fill';
  setTimeout(() => { $('drum-add-fill').textContent = 'Add fill'; }, 1800);
});
$('drum-clear-conds').addEventListener('click', () => {
  for (const id of Object.keys(settings.drumConds)) settings.drumConds[id].fill('');
  for (const id of Object.keys(settings.drumLens)) settings.drumLens[id] = DRUM_STEPS;
  buildDrumGrid();
  renderDrumGrid();
  save();
});

// ---- "Your samples": recordings the user loads, kept in this browser only.
const sampleStore = {}; // slot -> {name, data: ArrayBuffer}

async function decodeInto(slot, data) {
  const buffer = await decodeAudioFile(data, ctx);
  drums.setSample(slot, buffer);
}

function decodeAllSamples() {
  for (const [slot, { data }] of Object.entries(sampleStore)) decodeInto(slot, data).catch(() => {});
}

function updateSampleStatus(message = '') {
  const n = Object.keys(sampleStore).length;
  $('sample-status').textContent = message || `${n} of ${kitVoices().length} rows loaded. Samples stay in this browser only.`;
}

// ---- The sample library: every sample loaded into Your samples, kept (each once, by its
// fingerprint, with the scenes' sounds) so any row can play any of them. Loading several kicks
// puts the first on Kick and keeps the rest in Kick's menu; each row's menu offers its own
// first, then all the others.
let sampleLib = []; // [{id, name, row}]: row is the row its name matched ('' none)
const libEntries = new Map(); // id -> {name, data}, read this visit
function libAdd(entry, row = '', guessed = false) {
  const id = keepSound(entry);
  if (!id) return null;
  libEntries.set(id, entry);
  const had = sampleLib.find((e) => e.id === id);
  if (!had) sampleLib.push({ id, name: entry.name, row, ...(guessed && row ? { guessed: true } : {}) });
  else if ((!had.row || had.guessed) && row && !guessed) { had.row = row; delete had.guessed; }
  else if (!had.row && row) { had.row = row; had.guessed = true; }
  return id;
}
const storeLib = () => saveData('sampleLib', sampleLib).catch(() => {});
async function libEntry(id) {
  if (libEntries.has(id)) return libEntries.get(id);
  const e = await loadData(`sound:${id}`);
  if (!(e?.data instanceof ArrayBuffer)) throw new Error('missing');
  const entry = { name: String(e.name || 'sound'), data: e.data };
  libEntries.set(id, entry);
  return entry;
}
/** Put library sample `id` on row `row` ('' empties the row), and play it. */
async function putOnRow(row, id) {
  ensureAudio();
  if (!id) {
    delete sampleStore[row];
    drums?.setSample(row, null);
    deleteSample(row).catch(() => {});
  } else {
    let entry;
    try { entry = await libEntry(id); if (drums) await decodeInto(row, entry.data); } catch { updateSampleStatus('That sample isn\'t kept here any more.'); return; }
    sampleStore[row] = entry;
    saveSample(row, entry).catch(() => {});
  }
  renderDrumGrid();
  kitChanged();
  if (id) auditionRow(row, { exact: true }); // (chosen from the menu or ◀ ▶: heard at once)
}
/** Play a Your samples row's sound now (decoding it first if it isn't yet). */
async function auditionRow(row, { exact = false } = {}) {
  ensureAudio();
  const entry = sampleStore[row];
  if (!entry || !drums) return;
  if (!drums.samples?.[row]) { try { await decodeInto(row, entry.data); } catch { return; } }
  const { level, tune } = rowMix(row);
  // exact: the sound just put on the row, not the next of its round robin.
  if (exact) drums.setSample('u_pool', drums.samples[row]);
  drums.play(exact ? 'u_pool' : row, ctx.currentTime + 0.01, level / 100, tune, 1); // (as an accent)
}
// ---- Round robin: a row set to it plays, hit by hit, each of the sounds of its type in the
// kit's pool (the one on the row first), in turn or at random, so repeated hits aren't all alike.
// A sound can be left out of it in the Sound pool.
if (!settings.sampleRR || typeof settings.sampleRR !== 'object') settings.sampleRR = {};
/** The sounds a row's round robin goes through (ids): the row's own, then its type's in the pool. */
function rrSounds(row) {
  const on = sampleStore[row] ? soundId(sampleStore[row]) : null;
  if (!on) return [];
  return [on, ...sampleLib.filter((e) => e.row === row && !e.norr && e.id !== on).map((e) => e.id)];
}
/** The row's sounds ({id, vel}: its own first, then its type's in the pool). */
function rowSounds(row) {
  const on = sampleStore[row] ? soundId(sampleStore[row]) : null;
  if (!on) return [];
  const lib = (id) => sampleLib.find((e) => e.id === id);
  return [{ id: on, vel: lib(on)?.vel || '' }, ...sampleLib.filter((e) => e.row === row && e.id !== on).map((e) => ({ id: e.id, vel: e.vel || '', norr: e.norr }))];
}
/** How a row plays its sounds: velocity layers and/or round robin ({mode, layers}), or null (just the one on it). */
function rowPlan(row) {
  const mode = RR_MODES.includes(settings.sampleRR[row]) ? settings.sampleRR[row] : '';
  const all = rowSounds(row);
  const layered = all.some((x) => x.vel);
  if (!mode && !layered) return null;
  const sounds = mode ? all.filter((x, i) => i === 0 || !x.norr) : all;
  if (!layered && sounds.length < 2) return null;
  return { mode, layers: rowLayers(sounds) };
}
const rrMade = {}; // row -> what its round robin was made from (so it's made again only on a change)
let rrTimer = null;
function applyRoundRobins() {
  clearTimeout(rrTimer);
  rrTimer = setTimeout(async () => {
    if (!drums) return;
    for (const { id: row } of VOICES_USER_ROWS()) {
      const plan = settings.drumKit === 'user' ? rowPlan(row) : null;
      const sig = plan ? `${plan.mode}:${plan.layers.map((l) => l.ids.join(',')).join('|')}` : '';
      if (rrMade[row] === sig) continue;
      rrMade[row] = sig;
      if (!sig) { drums.setLayers(row, null); continue; }
      const bufs = new Map();
      for (const id of new Set(plan.layers.flatMap((l) => l.ids))) {
        try {
          let b = poolBuffers.get(id);
          if (!b) { b = await decodeAudioFile((await libEntry(id)).data, ctx); poolBuffers.set(id, b); }
          bufs.set(id, b);
        } catch { /* not kept any more: left out */ }
      }
      const layers = plan.layers.map((l) => ({ lo: l.lo, hi: l.hi, buffers: l.ids.filter((id) => bufs.has(id)).map((id) => bufs.get(id)) }));
      if (rrMade[row] === sig) drums.setLayers(row, layers, plan.mode);
    }
  }, 50);
}
const VOICES_USER_ROWS = () => KITS.user.voices;
/** A row's choices: the samples matched to it, then everything else (by row, then name). */
function rowChoices(row) {
  const label = (r) => kitVoices().find((v) => v.id === r)?.label || 'Other';
  const order = (r) => (r === row ? -1 : r ? kitVoices().findIndex((v) => v.id === r) : 999);
  return [...sampleLib].sort((a, b) => order(a.row) - order(b.row) || a.name.localeCompare(b.name, undefined, { numeric: true }))
    .map((e) => ({ ...e, group: e.row === row ? `${label(row)}s` : label(e.row) }));
}

async function addSampleFiles(fileList, targetSlot = null, { quiet = false } = {}) {
  ensureAudio();
  let all = [...fileList].filter(looksLikeAudio);
  if (!all.length) { updateSampleStatus('No audio files found in that drop.'); return; }
  // The same sound as a WAV and an AIFF: just the WAV.
  const keep = new Set(preferWav(all.map((f) => f.webkitRelativePath || f.name)));
  all = all.filter((f) => keep.has(f.webkitRelativePath || f.name));
  // Read them all first, so a name that says nothing can be sorted by its sound.
  const failed = [];
  const decoded = new Map(); // file -> {data, buffer}
  for (const file of all) {
    const data = await file.arrayBuffer();
    try {
      decoded.set(file, { data, buffer: await decodeAudioFile(data, ctx) });
    } catch (err) {
      failed.push(/AIFF-C/.test(err?.message) ? `${file.name} (${err.message})` : file.name);
    }
  }
  const files = all.filter((f) => decoded.has(f));
  // Names first ("Kick 3", "HH open"); the rest by ear (a guess you can change in the Sound pool).
  const named = planSamples(files, new Set(), kitVoices(), targetSlot).rowOf;
  const unnamed = files.filter((f) => !named.get(f));
  const feats = unnamed.map((f) => bufferFeatures(decoded.get(f).buffer));
  const rowsGuessed = splitToms(unnamed.map((f, i) => ({ row: guessDrumRow(feats[i]), f0: feats[i]?.f0 || 0 })));
  const guess = new Map(unnamed.map((f, i) => [f, rowsGuessed[i]]).filter(([, r]) => r));
  // The first for each row goes on it (the rest wait in its menu); dropped on a row: all of them are that row's.
  const plan = planSamples(files, new Set(Object.keys(sampleStore)), kitVoices(), targetSlot, guess);
  const onRow = new Map(plan.assigned.map(([slot, f]) => [f, slot]));
  const more = {}; // row -> how many more to choose from
  let loaded = 0;
  let spare = 0;
  for (const file of files) {
    const { data, buffer } = decoded.get(file);
    const slot = onRow.get(file);
    const row = plan.rowOf.get(file) || '';
    const entry = { name: file.name, data };
    libAdd(entry, row, !targetSlot && guess.has(file));
    loaded++;
    if (slot) {
      drums?.setSample(slot, buffer);
      sampleStore[slot] = entry;
      try { await saveSample(slot, entry); } catch { /* storage unavailable: kept for this visit */ }
    } else if (row) more[row] = (more[row] || 0) + 1;
    else spare++;
  }
  storeLib();
  kitChanged();
  renderDrumGrid();
  const label = (r) => kitVoices().find((v) => v.id === r)?.label || r;
  const notes = [`Loaded ${loaded} sample${loaded === 1 ? '' : 's'}.`];
  const extra = Object.entries(more).map(([r, n]) => `${label(r)} ${n} more`);
  if (extra.length) notes.push(`To choose from in each row's menu below: ${extra.join(', ')}.`);
  if (spare) notes.push(`${spare} with no row of ${spare === 1 ? 'its' : 'their'} own: in every row's menu.`);
  if (guess.size) notes.push(`${guess.size} sorted by ear (their names didn't say): see the Sound pool to check or change them.`);
  if (failed.length) notes.push(`Couldn't read ${failed.join(', ')}: not a sound this browser can decode.`);
  if (!quiet) updateSampleStatus(notes.join(' '));
  return { loaded, failed: failed.length };
}

/**
 * Sample map: which sample is on each row, with a menu of every loaded sample (the row's own
 * first) and ◀ ▶ to step through the row's own, so kicks, snares and the rest swap in at once.
 */
function renderSampleMap() {
  const wrap = $('sample-map');
  wrap.replaceChildren();
  for (const { id, label } of kitVoices()) {
    const field = document.createElement('label');
    field.className = 'field';
    field.textContent = label;
    const select = document.createElement('select');
    select.add(new Option('— empty —', ''));
    const choices = rowChoices(id);
    let group = null;
    for (const c of choices) {
      if (!group || group.label !== c.group) { group = document.createElement('optgroup'); group.label = c.group; select.append(group); }
      group.append(new Option(c.name, c.id));
    }
    const now = sampleStore[id] ? soundId(sampleStore[id]) : '';
    select.value = now && choices.some((c) => c.id === now) ? now : '';
    select.addEventListener('change', () => putOnRow(id, select.value));
    field.append(select);
    // ◀ ▶: the previous / next of this row's own samples (all of them, if it has none of its own).
    const own = choices.filter((c) => c.row === id);
    const ring = own.length ? own : choices;
    const step = (d) => {
      if (!ring.length) return;
      const at = ring.findIndex((c) => c.id === select.value);
      const next = ring[((at < 0 ? (d > 0 ? -1 : 0) : at) + d + ring.length) % ring.length];
      putOnRow(id, next.id);
    };
    const nav = document.createElement('span');
    nav.className = 'sample-nav';
    for (const [d, text, title] of [[-1, '◀', 'The previous'], [1, '▶', 'The next']]) {
      const b = document.createElement('button');
      b.textContent = text;
      b.title = `${title} ${label.toLowerCase()} sample${own.length ? '' : ' (any loaded sample: none matched this row)'}`;
      b.disabled = ring.length < (sampleStore[id] ? 2 : 1);
      b.addEventListener('click', () => step(d));
      nav.append(b);
    }
    // 🔊: hear the row's sound (at its level and tuning), whatever's playing.
    const hear = document.createElement('button');
    hear.className = 'sample-hear';
    hear.textContent = '🔊';
    hear.title = `Audition the ${label.toLowerCase()} sound`;
    hear.setAttribute('aria-label', `Audition ${label}`);
    hear.disabled = !sampleStore[id];
    hear.addEventListener('click', () => auditionRow(id));
    nav.prepend(hear);
    const count = document.createElement('span');
    count.className = 'sample-count';
    const pos = own.findIndex((c) => c.id === select.value);
    count.textContent = own.length > 1 ? `${pos < 0 ? '–' : pos + 1}/${own.length}` : '';
    // Round robin: off, in turn or at random, through this row's sounds.
    const rr = document.createElement('select');
    rr.className = 'sample-rr';
    const n = rrSounds(id).length;
    rr.setAttribute('aria-label', `${label} round robin`);
    rr.title = n > 1
      ? `Round robin: each hit plays the next of this row's ${n} ${label.toLowerCase()} sounds (in turn, or at random), so repeated hits aren't all alike. Leave sounds out of it in the Sound pool.`
      : `Round robin needs two or more ${label.toLowerCase()} sounds in the pool (set their type in the Sound pool).`;
    for (const [v, t] of [['', 'RR off'], ['cycle', `RR in turn${n > 1 ? ` (${n})` : ''}`], ['random', `RR random${n > 1 ? ` (${n})` : ''}`]]) rr.add(new Option(t, v));
    rr.value = settings.sampleRR[id] || '';
    rr.disabled = n < 2 && !rr.value;
    rr.classList.toggle('on', !!rr.value && n > 1);
    rr.addEventListener('change', () => {
      if (rr.value) settings.sampleRR[id] = rr.value; else delete settings.sampleRR[id];
      save();
      kitChanged();
      renderSampleMap();
    });
    // Its velocity layers, if any of its sounds are set to one: how many sounds each.
    const layersNote = document.createElement('span');
    layersNote.className = 'sample-layers';
    const sounds = rowSounds(id);
    if (sounds.some((x) => x.vel)) {
      const per = VEL_LAYERS.map((L) => sounds.filter((x) => x.vel === L.id).length);
      const any = sounds.filter((x) => !x.vel).length;
      layersNote.textContent = `Vel ${VEL_LAYERS.map((L, i) => `${L.label[0]}${per[i]}`).join('·')}${any ? ` +${any} any` : ''}`;
      layersNote.title = `Velocity layers: ${VEL_LAYERS.map((L, i) => `${L.label.toLowerCase()} ${per[i]}`).join(', ')}${any ? `, and ${any} for any velocity (used where a layer has none)` : ''}. Accents play hard, ordinary hits medium, ghost notes soft; from MIDI, by velocity. Set them in the Sound pool.`;
    }
    const cell = document.createElement('div');
    cell.className = 'map-row';
    cell.append(field, nav, count, rr, layersNote, ...mixSliders(id, label));
    wrap.append(cell);
  }
  renderPool();
  applyRoundRobins();
}

/**
 * The Sound pool: every sound in this kit's pool, by type, each with 🔊, its type (by its name,
 * by ear — "guessed" — or as you set it) and ✕ to take it out of the pool.
 */
const poolBuffers = new Map(); // id -> decoded AudioBuffer (for 🔊)
function renderPool() {
  const wrap = $('sample-pool');
  if (!wrap) return;
  $('sample-pool-count').textContent = String(sampleLib.length);
  wrap.replaceChildren();
  const voices = kitVoices();
  const order = (r) => { const i = voices.findIndex((v) => v.id === r); return i < 0 ? 999 : i; };
  const onRows = new Set(Object.values(sampleStore).map((e) => soundId(e)));
  if (!sampleLib.length) {
    const p = document.createElement('p');
    p.className = 'pool-empty';
    p.textContent = 'No sounds in this kit\'s pool yet: Load samples… or drop files here.';
    wrap.append(p);
    return;
  }
  for (const e of [...sampleLib].sort((a, b) => order(a.row) - order(b.row) || a.name.localeCompare(b.name, undefined, { numeric: true }))) {
    const cell = document.createElement('div');
    cell.className = 'pool-row';
    const hear = document.createElement('button');
    hear.className = 'sample-hear';
    hear.textContent = '🔊';
    hear.title = `Hear ${e.name}`;
    hear.addEventListener('click', () => hearPoolSound(e.id));
    const name = document.createElement('span');
    name.className = 'pool-name';
    name.textContent = e.name;
    name.title = onRows.has(e.id) ? `${e.name} (on a row now)` : e.name;
    if (onRows.has(e.id)) name.classList.add('on');
    const type = document.createElement('select');
    type.setAttribute('aria-label', `What ${e.name} is`);
    type.add(new Option('Other / not sure', ''));
    for (const v of voices) type.add(new Option(v.label, v.id));
    type.value = e.row || '';
    type.title = e.guessed ? 'Guessed from the sound: change it if it\'s wrong' : 'What this sound is: it decides which row\'s menu lists it first';
    type.addEventListener('change', () => {
      e.row = type.value;
      delete e.guessed;
      storeLib();
      kitChanged();
      renderSampleMap();
    });
    const note = document.createElement('span');
    note.className = 'pool-guess';
    note.textContent = e.guessed ? 'guessed' : '';
    const drop = document.createElement('button');
    drop.textContent = '✕';
    drop.title = onRows.has(e.id) ? 'On a row now: choose another sound for that row first' : 'Take it out of this kit\'s pool';
    drop.disabled = onRows.has(e.id);
    drop.addEventListener('click', () => {
      sampleLib = sampleLib.filter((x) => x.id !== e.id);
      storeLib();
      kitChanged();
      renderSampleMap();
    });
    // In its row's round robin (when that row has one on).
    const inRR = document.createElement('label');
    inRR.className = 'pool-rr';
    if (e.row && settings.sampleRR[e.row]) {
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = !e.norr;
      box.addEventListener('change', () => {
        if (box.checked) delete e.norr; else e.norr = true;
        storeLib();
        kitChanged();
        renderSampleMap();
      });
      inRR.title = `In the ${voices.find((v) => v.id === e.row)?.label || ''} row's round robin`;
      inRR.append(box, 'RR');
    }
    // Its velocity layer (for its row): any, soft, medium or hard.
    const vel = document.createElement('select');
    vel.className = 'pool-vel';
    vel.setAttribute('aria-label', `${e.name} velocity layer`);
    vel.title = 'Velocity layer: which hits play it. Soft: ghost notes (MIDI 1–57); Medium: ordinary hits (58–101); Hard: accents (102–127). Any: every velocity whose layer has no sounds of its own.';
    vel.add(new Option('Vel: any', ''));
    for (const L of VEL_LAYERS) vel.add(new Option(L.label, L.id));
    vel.value = e.vel || '';
    vel.disabled = !e.row;
    vel.addEventListener('change', () => {
      if (vel.value) e.vel = vel.value; else delete e.vel;
      storeLib();
      kitChanged();
      renderSampleMap();
    });
    cell.append(hear, type, note, name, vel, inRR, drop);
    wrap.append(cell);
  }
}
/** How loud a sound hits: the RMS of its loudest 50 ms. */
function hitLoudness(buffer) {
  const x = buffer.getChannelData(0);
  const w = Math.max(1, Math.round(buffer.sampleRate * 0.05));
  let best = 0;
  let sum = 0;
  for (let i = 0; i < Math.min(x.length, buffer.sampleRate * 2); i++) {
    sum += x[i] * x[i];
    if (i >= w) sum -= x[i - w] * x[i - w];
    best = Math.max(best, sum);
  }
  return Math.sqrt(best / w);
}
/** Each row type with two or more sounds: its sounds into velocity layers, quietest soft to loudest hard. */
async function layerByLoudness() {
  ensureAudio();
  const types = [...new Set(sampleLib.map((e) => e.row).filter(Boolean))].filter((r) => sampleLib.filter((e) => e.row === r).length > 1);
  if (!types.length) { updateSampleStatus('Velocity layers need two or more sounds of a type (say three kicks) in the pool.'); return; }
  updateSampleStatus('Listening…');
  let n = 0;
  for (const r of types) {
    const own = [];
    for (const e of sampleLib.filter((x) => x.row === r)) {
      try {
        let b = poolBuffers.get(e.id);
        if (!b) { b = await decodeAudioFile((await libEntry(e.id)).data, ctx); poolBuffers.set(e.id, b); }
        own.push({ e, loud: hitLoudness(b) });
      } catch { /* unreadable: left as it is */ }
    }
    own.sort((a, b) => a.loud - b.loud);
    const k = own.length;
    own.forEach(({ e }, i) => { e.vel = k === 2 ? (i ? 'hard' : 'soft') : VEL_LAYERS[Math.min(2, Math.floor(i * 3 / k))].id; n++; });
  }
  storeLib();
  kitChanged();
  renderSampleMap();
  const label = (r) => kitVoices().find((v) => v.id === r)?.label || r;
  updateSampleStatus(`Put ${n} sounds into velocity layers by how loud they hit (${types.map(label).join(', ')}). Change any in the Sound pool; Vel: any takes one out.`);
}
/** Hear a pool sound (as it is, through the drums). */
async function hearPoolSound(id) {
  ensureAudio();
  if (!drums) return;
  let buffer = poolBuffers.get(id);
  if (!buffer) {
    try { buffer = await decodeAudioFile((await libEntry(id)).data, ctx); } catch { updateSampleStatus('That sample isn\'t kept here any more.'); return; }
    poolBuffers.set(id, buffer);
  }
  drums.setSample('u_pool', buffer);
  drums.play('u_pool', ctx.currentTime + 0.01, 1, 0);
}
/** Guess the type, by ear, of each of these pool entries (sets row and guessed): how many it placed. */
async function guessEntries(todo) {
  const feats = [];
  for (const e of todo) {
    try {
      let buffer = poolBuffers.get(e.id);
      if (!buffer) { buffer = await decodeAudioFile((await libEntry(e.id)).data, ctx); poolBuffers.set(e.id, buffer); }
      feats.push(bufferFeatures(buffer));
    } catch { feats.push(null); }
  }
  const rows = splitToms(todo.map((e, i) => ({ row: guessDrumRow(feats[i]), f0: feats[i]?.f0 || 0 })));
  let n = 0;
  todo.forEach((e, i) => { if (rows[i]) { e.row = rows[i]; e.guessed = true; n++; } });
  return n;
}
const unsorted = (lib) => lib.filter((e) => !e.row || e.guessed);
/** Sort by ear every sound in the pool whose type you haven't set (nor its name said). */
async function guessPool() {
  ensureAudio();
  const todo = unsorted(sampleLib);
  if (!todo.length) { updateSampleStatus('Every sound in the pool has a type already (set by its name or by you).'); return; }
  updateSampleStatus('Listening…');
  const n = await guessEntries(todo);
  storeLib();
  kitChanged();
  renderSampleMap();
  updateSampleStatus(`Sorted ${n} of ${todo.length} by ear. Check them in the Sound pool (🔊) and change any that are wrong.`);
}
/** The same for every saved kit's pool (and the one in the menus now). */
async function guessAllKits() {
  ensureAudio();
  const btn = $('sample-guess-all');
  btn.disabled = true;
  let placed = 0;
  let looked = 0;
  let kitsDone = 0;
  try {
    for (const [i, kit] of sampleKits.entries()) {
      const todo = unsorted(kit.lib);
      if (!todo.length) continue;
      updateSampleStatus(`Listening to kit "${kit.name}" (${i + 1} of ${sampleKits.length})…`);
      placed += await guessEntries(todo);
      looked += todo.length;
      kitsDone++;
      // The kit picked now: its pool in the menus gets the same types.
      if (kit.name === kitNowName) for (const e of sampleLib) { const k = kit.lib.find((x) => x.id === e.id); if (k) { e.row = k.row; if (k.guessed) e.guessed = true; else delete e.guessed; } }
    }
    const here = sampleKits.some((k) => k.name === kitNowName) ? [] : unsorted(sampleLib); // (an unsaved pool)
    if (here.length) { placed += await guessEntries(here); looked += here.length; }
    storeKits();
    storeLib();
    kitChanged();
    renderSampleMap();
    updateSampleStatus(looked
      ? `Sorted ${placed} of ${looked} sounds by ear, in ${kitsDone} kit${kitsDone === 1 ? '' : 's'}${here.length ? ' and the pool you have open' : ''}. Pick a kit and check its Sound pool (🔊) to change any that are wrong.`
      : 'Every sound in every kit has a type already (set by its name or by you).');
  } finally {
    btn.disabled = false;
  }
}
if (!settings.sampleLevels || typeof settings.sampleLevels !== 'object') settings.sampleLevels = {};
if (!settings.drumMix || typeof settings.drumMix !== 'object') settings.drumMix = {};

/** Level (0–150 %) and tune (±12 st) for a drum row in the current kit. */
function rowMix(id) {
  if (settings.drumKit === 'user') {
    return { level: settings.sampleLevels?.[id] ?? 100, tune: settings.sampleTunes?.[id] ?? 0 };
  }
  const m = settings.drumMix[settings.drumKit]?.[id];
  return { level: m?.level ?? 100, tune: m?.tune ?? 0 };
}

function setRowMix(id, key, value) {
  if (settings.drumKit === 'user') {
    (key === 'level' ? settings.sampleLevels : settings.sampleTunes)[id] = value;
    return;
  }
  const kitMix = (settings.drumMix[settings.drumKit] ||= {});
  const m = (kitMix[id] ||= {});
  m[key] = value;
  if ((m.level ?? 100) === 100 && (m.tune ?? 0) === 0) delete kitMix[id];
}

/** Level and Tune sliders for one drum row (double-click resets). */
function mixSliders(id, label) {
  const make = (key, text, min, max, step, rest, fmt) => {
    const field = document.createElement('label');
    field.className = 'field slider';
    const out = document.createElement('output');
    const range = document.createElement('input');
    range.type = 'range';
    range.min = String(min);
    range.max = String(max);
    range.step = String(step);
    range.value = String(rowMix(id)[key]);
    range.setAttribute('aria-label', `${label} ${key}`);
    const show = () => { out.textContent = fmt(Number(range.value)); };
    show();
    range.addEventListener('input', () => { setRowMix(id, key, Number(range.value)); show(); save(); if (settings.drumKit === 'user') kitChanged(); });
    range.addEventListener('dblclick', () => { range.value = String(rest); range.dispatchEvent(new Event('input')); });
    field.append(`${text} `, out, range);
    return field;
  };
  return [
    // Level 0–150 %, so a quiet sound can be lifted a little.
    make('level', 'Level', 0, 150, 1, 100, (v) => `${v}%`),
    // Tune ±12 semitones in 0.1 steps: samples change speed; synthesized voices scale every frequency.
    make('tune', 'Tune', -12, 12, 0.1, 0, (v) => `${v > 0 ? '+' : ''}${v.toFixed(1)} st`),
  ];
}

/** The built-in kits' mixer: a level and a tuning for each sound. */
function renderDrumMix() {
  const user = settings.drumKit === 'user';
  $('drum-mix-tools').hidden = user;
  if (user) return;
  const wrap = $('drum-mix');
  wrap.replaceChildren();
  for (const { id, label } of kitVoices()) {
    const name = document.createElement('span');
    name.className = 'map-name';
    name.textContent = label;
    const cell = document.createElement('div');
    cell.className = 'map-row';
    cell.append(name, ...mixSliders(id, label));
    wrap.append(cell);
  }
}
$('drum-mix-reset').addEventListener('click', () => {
  delete settings.drumMix[settings.drumKit];
  renderDrumMix();
  save();
});
// Auto-balance: each sound of the kit is played once, out of earshot, and measured as the ear hears it
// (drumbalance.js); then the kit's levels are set so each sits in its place.
async function balanceDrums() {
  const btn = $('drum-balance');
  const say = (t) => { $('drum-balance-status').textContent = t; };
  btn.disabled = true;
  say('Listening…');
  try {
    ensureAudio();
    const user = settings.drumKit === 'user';
    const was = settings.drumKit;
    const sounds = [];
    await Promise.all(kitVoices().map(async ({ id, gm }) => {
      const { level, tune } = rowMix(id);
      const off = new OfflineAudioContext(1, 44100 * 1.5, 44100);
      const one = new DrumSynth(off, off.destination);
      if (user) {
        if (!sampleStore[id]) return;
        const layers = drums?.rr?.[id]?.layers;
        if (layers?.length) one.setLayers(id, layers); // (a hard hit's layer)
        else one.setSample(id, drums?.samples?.[id] || await decodeAudioFile(sampleStore[id].data.slice(0), ctx));
      }
      one.play(id, 0.01, 1, tune, 1);
      const heard = await off.startRendering();
      sounds.push({ id, gm, level, db: hitDb(heard.getChannelData(0), 44100) });
    }));
    if (settings.drumKit !== was) { say(''); return; } // (another kit chosen meanwhile)
    const { levels, quiet, lowered } = balanceKit(sounds, { jazz: settings.drumKit === 'jazz' });
    const label = (id) => kitVoices().find((v) => v.id === id)?.label || id;
    const moved = kitVoices().filter(({ id }) => id in levels && levels[id] !== rowMix(id).level).map(({ id }) => {
      const from = rowMix(id).level;
      setRowMix(id, 'level', levels[id]);
      return `${label(id)} ${from}→${levels[id]}`;
    });
    if (moved.length) { if (user) { kitChanged(); renderSampleMap(); } else renderDrumMix(); }
    save();
    say(!Object.keys(levels).length ? 'No sounds to balance yet: load some samples first.'
      : `${moved.length ? `Balanced: ${moved.join(', ')}` : 'Already balanced'}${quiet.length ? `. Still quiet at the top: ${quiet.map(label).join(', ')} (a louder recording would help)` : ''}${moved.length && lowered > 3 ? '. The rest came down to meet a quiet one: turn the drums\' Level up if you want them louder' : ''}.`);
  } catch (err) {
    console.error('drum balance:', err);
    say('Couldn\'t listen to the kit just now.');
  } finally { btn.disabled = false; }
}
$('drum-balance').addEventListener('click', balanceDrums);
$('drum-kit').addEventListener('change', () => { $('drum-balance-status').textContent = ''; });
if (!settings.sampleTunes || typeof settings.sampleTunes !== 'object') settings.sampleTunes = {};


$('sample-load').addEventListener('click', () => $('sample-file').click());
$('sample-file').addEventListener('change', () => {
  addSampleFiles($('sample-file').files);
  $('sample-file').value = '';
});
// Drop audio files (WAV, AIFF, MP3…) anywhere on the Percussion window: they go onto the Your
// samples rows, matched by name, switching the kit to Your samples if another one is playing.
const dragsFiles = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
$('drum-panel').addEventListener('dragover', (e) => {
  if (!dragsFiles(e)) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = 'copy';
  $('drum-panel').classList.add('dragover');
});
$('drum-panel').addEventListener('dragleave', (e) => { if (!$('drum-panel').contains(e.relatedTarget)) $('drum-panel').classList.remove('dragover'); });
$('drum-panel').addEventListener('drop', (e) => {
  $('drum-panel').classList.remove('dragover');
  if (!dragsFiles(e)) return;
  e.preventDefault();
  // A folder dropped (say your drum machines folder): a kit for each machine in it.
  const entries = [...(e.dataTransfer.items || [])].map((it) => it.webkitGetAsEntry?.()).filter(Boolean);
  if (entries.some((en) => en.isDirectory)) {
    if (settings.drumKit !== 'user') { $('drum-kit').value = 'user'; switchKit('user'); }
    (async () => {
      updateSampleStatus('Reading the folder…');
      const list = [];
      for (const en of entries) await readEntry(en, '', list);
      const root = entries.length === 1 && entries[0].isDirectory ? entries[0].name : 'Kit';
      kitsFromFolder(entries.length === 1 && entries[0].isDirectory ? list.map((x) => ({ ...x, path: x.path.split('/').slice(1).join('/') })) : list, root);
    })();
    return;
  }
  const all = [...e.dataTransfer.files];
  const kitFiles = all.filter((f) => /\.json$/i.test(f.name) || /json/.test(f.type));
  (async () => { for (const f of kitFiles) await importKitFile(f); })();
  const sounds = all.filter((f) => !kitFiles.includes(f));
  if (!sounds.length) return;
  if (settings.drumKit !== 'user') { $('drum-kit').value = 'user'; switchKit('user'); }
  addSampleFiles(sounds);
});
/** Every file in a dropped folder (and its folders), as {path, file}. */
async function readEntry(entry, prefix, out, depth = 0) {
  if (entry.name.startsWith('.')) return out;
  if (entry.isFile) {
    if (mayBeAudioName(entry.name)) out.push({ path: prefix + entry.name, file: await new Promise((res, rej) => entry.file(res, rej)) });
  } else if (entry.isDirectory && depth < 8) {
    const reader = entry.createReader();
    for (;;) {
      const batch = await new Promise((res, rej) => reader.readEntries(res, rej));
      if (!batch.length) break;
      for (const en of batch) await readEntry(en, `${prefix}${entry.name}/`, out, depth + 1);
    }
  }
  return out;
}
// ---- Kits from a folder: pick (or drop) a folder of drum machines and each machine's folder
// becomes a kit of its own, named after it: its sounds sorted onto the rows (by their names,
// their folders' names, or by ear) and the rest in its pool. Your kits already saved stay.
async function kitsFromFolder(list, rootName) {
  ensureAudio();
  if (settings.drumKit !== 'user') { $('drum-kit').value = 'user'; switchKit('user'); }
  const files = list.filter((x) => x.file && x.file.size < 40e6 && mayBeAudioName(x.file.name) && looksLikeAudio(x.file)); // (not the library's own kit files, read-mes…)
  const groups = groupKits(files.map((x) => x.path), rootName);
  if (!groups.length) { updateSampleStatus('No sounds found in that folder.'); return; }
  const byPath = new Map(files.map((x) => [x.path, x.file]));
  // The kit you're on keeps what you'd just changed; one not saved yet is kept as a kit.
  clearTimeout(kitTimer);
  const on = sampleKits.findIndex((k) => k.name === kitNowName);
  if (on >= 0) { sampleKits[on] = kitNow(kitNowName); storeKits(); }
  const kept = keepUnsavedPool();
  const made = [];
  let failed = 0;
  for (const [i, g] of groups.entries()) {
    updateSampleStatus(`Making kit ${i + 1} of ${groups.length}: ${g.name} (${g.files.length} sounds)…`);
    // A fresh pool and empty rows for it.
    clearTimeout(kitTimer);
    sampleLib = [];
    for (const slot of Object.keys(sampleStore)) { delete sampleStore[slot]; drums?.setSample(slot, null); }
    await clearSamples().catch(() => {});
    kitNowName = '';
    const named = g.files.map((f) => { const file = byPath.get(f.path); return f.as === file.name ? file : new File([file], f.as, { type: file.type }); });
    const r = await addSampleFiles(named, null, { quiet: true });
    failed += r?.failed || 0;
    if (!sampleLib.length) continue;
    const name = freeName(g.name, sampleKits.map((k) => k.name));
    sampleKits.push(kitNow(name));
    storeKits();
    storeLib();
    setKitNow(name);
    made.push(`${name} (${sampleLib.length})`);
  }
  renderDrumGrid();
  updateSampleStatus(made.length
    ? `Made ${made.length} kit${made.length === 1 ? '' : 's'}: ${made.join(', ')}. "${kitNowName}" is on; pick another from the Kit menu.${failed ? ` ${failed} files couldn't be read.` : ''}${kept ? ` What you had loaded is kept as kit "${kept}".` : ''}`
    : 'None of the sounds in that folder could be read.');
}
$('ukit-folder').addEventListener('click', () => $('ukit-folder-input').click());
$('ukit-folder-input').addEventListener('change', () => {
  const files = [...$('ukit-folder-input').files];
  $('ukit-folder-input').value = '';
  if (!files.length) return;
  const root = (files[0].webkitRelativePath || '').split('/')[0] || 'Kit';
  kitsFromFolder(files.map((f) => ({ path: (f.webkitRelativePath || f.name).split('/').slice(f.webkitRelativePath ? 1 : 0).join('/'), file: f })), root);
});
// A file dropped anywhere nothing takes it: not opened in the tab in place of the app.
window.addEventListener('dragover', (e) => { if (dragsFiles(e)) e.preventDefault(); });
window.addEventListener('drop', (e) => { if (dragsFiles(e)) e.preventDefault(); });
/**
 * A button that asks before it acts, without a browser dialog: the first click turns
 * it into "Sure? …" for a few seconds, a second click does it. (confirm()/prompt()
 * freeze the page, which stops the clock and the music.) `needed()` false = act at once.
 */
function confirmClick(button, action, { ask = `Sure? ${button.textContent}`, needed = () => true } = {}) {
  let timer = null;
  const label = button.textContent;
  const disarm = () => {
    clearTimeout(timer);
    timer = null;
    button.textContent = label;
    button.classList.remove('armed');
  };
  button.addEventListener('click', () => {
    if (timer || !needed()) {
      disarm();
      action();
      return;
    }
    button.textContent = ask;
    button.classList.add('armed');
    timer = setTimeout(disarm, 3000);
  });
  button.addEventListener('blur', () => { if (timer) disarm(); });
}

confirmClick($('sample-clear'), async () => {
  if (!Object.keys(sampleStore).length && !sampleLib.length) return;
  sampleLib = [];
  libEntries.clear();
  storeLib();
  setKitNow(''); // (a new, empty pool: your saved kits keep theirs)
  for (const slot of Object.keys(sampleStore)) {
    delete sampleStore[slot];
    drums?.setSample(slot, null);
  }
  try { await clearSamples(); } catch { /* nothing stored */ }
  renderDrumGrid();
  updateSampleStatus();
});

// ---- Saved kits for Your samples: the sounds on each row (with their levels and tunings) and
// every sound in the rows' menus, under a name. Picking one puts it all back; Export saves one
// kit (or all of them) to a file with its sounds, and Import… (or dropping that file on the
// Percussion window) brings them back, here or in another browser.
let sampleKits = []; // [{name, rows, mix, lib}]
const storeKits = () => saveData('sampleKits', sampleKits).catch(() => {});
// The kit you're working on ('' a new one not saved yet): its pool is the one in the rows'
// menus, and what you change (rows, pool, types, levels) is saved to it as you go.
let kitNowName = '';
function setKitNow(name) {
  kitNowName = name;
  saveData('ukitNow', name).catch(() => {});
  renderKitPick(name);
}
let kitTimer = null;
function kitChanged() {
  if (!kitNowName) return;
  clearTimeout(kitTimer);
  kitTimer = setTimeout(() => {
    const at = sampleKits.findIndex((k) => k.name === kitNowName);
    if (at < 0) return;
    sampleKits[at] = kitNow(kitNowName);
    storeKits();
  }, 400);
}
/** Before another kit comes in: a pool not saved as a kit yet is kept as one, so nothing's lost. */
function keepUnsavedPool() {
  if (kitNowName || (!sampleLib.length && !Object.keys(sampleStore).length)) return '';
  const name = freeName('Unsaved kit', sampleKits.map((k) => k.name));
  sampleKits.push(kitNow(name));
  storeKits();
  return name;
}
function renderKitPick(selected = kitNowName) {
  const pick = $('ukit-pick');
  pick.replaceChildren(new Option('— new kit (not saved yet) —', ''));
  for (const k of [...sampleKits].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))) pick.add(new Option(k.name, k.name));
  pick.value = sampleKits.some((k) => k.name === selected) ? selected : '';
  $('ukit-delete').disabled = !pick.value;
  $('ukit-export').disabled = !sampleKits.length;
  $('ukit-export').textContent = pick.value || !sampleKits.length ? 'Export kit' : 'Export all kits';
}
/** The kit as it is now. */
function kitNow(name) {
  const rows = {};
  for (const [slot, e] of Object.entries(sampleStore)) { const id = libAdd(e, slot, true); if (id) rows[slot] = id; }
  const ids = kitVoices().map((v) => v.id);
  const pickNums = (o) => Object.fromEntries(ids.filter((r) => Number.isFinite(o?.[r])).map((r) => [r, o[r]]));
  return cleanKit({ name, rows, mix: { levels: pickNums(settings.sampleLevels), tunes: pickNums(settings.sampleTunes) }, lib: sampleLib, rr: settings.sampleRR }, ids);
}
function saveKit() {
  const typed = $('ukit-name').value.trim();
  const name = typed || kitNowName || freeName('Kit 1', sampleKits.map((k) => k.name)).replace(/^Kit 1 (\d+)$/, 'Kit $1');
  if (!Object.keys(sampleStore).length && !sampleLib.length) { updateSampleStatus('Load some samples first, then save them as a kit.'); return; }
  const kit = kitNow(name);
  storeLib();
  const at = sampleKits.findIndex((k) => k.name === kit.name);
  if (at >= 0) sampleKits[at] = kit; else sampleKits.push(kit);
  storeKits();
  $('ukit-name').value = '';
  setKitNow(kit.name);
  updateSampleStatus(`${at >= 0 ? 'Updated' : 'Saved'} kit "${kit.name}": ${Object.keys(kit.rows).length} rows, ${kit.lib.length} sounds in the menus.`);
}
/** Put a saved kit on the rows (and its sounds in the menus). */
async function useKit(kit) {
  ensureAudio();
  if (settings.drumKit !== 'user') { $('drum-kit').value = 'user'; switchKit('user'); }
  clearTimeout(kitTimer);
  const kept = kitNowName === kit.name ? '' : keepUnsavedPool();
  // Its own pool, in place of the last kit's.
  sampleLib = kit.lib.map((e) => ({ ...e }));
  storeLib();
  setKitNow(kit.name);
  const ids = kitVoices().map((v) => v.id);
  for (const r of ids) {
    if (r in kit.mix.levels) settings.sampleLevels[r] = kit.mix.levels[r]; else delete settings.sampleLevels[r];
    if (r in kit.mix.tunes) settings.sampleTunes[r] = kit.mix.tunes[r]; else delete settings.sampleTunes[r];
    if (kit.rr?.[r]) settings.sampleRR[r] = kit.rr[r]; else delete settings.sampleRR[r];
  }
  save();
  let missing = 0;
  await Promise.all(ids.map(async (r) => {
    const id = kit.rows[r];
    if (!id) {
      delete sampleStore[r];
      drums?.setSample(r, null);
      deleteSample(r).catch(() => {});
      return;
    }
    try {
      const entry = await libEntry(id);
      if (drums) await decodeInto(r, entry.data);
      sampleStore[r] = entry;
      saveSample(r, entry).catch(() => {});
    } catch { missing++; }
  }));
  renderDrumGrid();
  updateSampleStatus(`Kit "${kit.name}" is on.${missing ? ` ${missing} of its sounds aren't kept here any more.` : ''}${kept ? ` The sounds you had loaded are kept as kit "${kept}".` : ''}`);
}
$('ukit-pick').addEventListener('change', () => {
  const kit = sampleKits.find((k) => k.name === $('ukit-pick').value);
  if (kit) useKit(kit);
  else {
    // "— new kit —": an empty pool and rows (what you had stays in its kit).
    const kept = keepUnsavedPool();
    clearTimeout(kitTimer);
    sampleLib = [];
    storeLib();
    for (const slot of Object.keys(sampleStore)) { delete sampleStore[slot]; drums?.setSample(slot, null); }
    clearSamples().catch(() => {});
    setKitNow('');
    renderDrumGrid();
    updateSampleStatus(`A new kit: load its sounds, then Save kit.${kept ? ` The sounds you had loaded are kept as kit "${kept}".` : ''}`);
  }
});
$('ukit-save').addEventListener('click', saveKit);
$('ukit-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') saveKit(); });
confirmClick($('ukit-delete'), () => {
  const name = $('ukit-pick').value;
  if (!name) return;
  sampleKits = sampleKits.filter((k) => k.name !== name);
  storeKits();
  if (name === kitNowName) setKitNow(''); else renderKitPick();
  updateSampleStatus(`Deleted kit "${name}" (the sounds on the rows stay).`);
});
/** Sound ids -> {name, url} (data URLs), for a file. */
async function soundsForFile(ids) {
  const out = {};
  for (const id of ids) {
    if (id === 'demo') continue;
    const e = await loadData(`sound:${id}`).catch(() => undefined);
    if (!(e?.data instanceof ArrayBuffer)) continue;
    const url = await new Promise((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => resolve(null);
      r.readAsDataURL(new Blob([e.data]));
    });
    if (typeof url === 'string') out[id] = { name: String(e.name || 'sound'), url };
  }
  return out;
}
/** Hand a file over: the share sheet on an iPad or phone, else a download. */
function deliverFile(blob, fileName) {
  const file = new File([blob], fileName, { type: blob.type });
  if (navigator.maxTouchPoints > 1 && navigator.canShare?.({ files: [file] })) return shareSceneFile(file);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return true;
}
$('ukit-export').addEventListener('click', async () => {
  const one = sampleKits.find((k) => k.name === $('ukit-pick').value);
  const list = one ? [one] : sampleKits;
  if (!list.length) return;
  updateSampleStatus('Gathering the sounds…');
  const sounds = await soundsForFile(new Set(list.flatMap(kitSounds)));
  const blob = new Blob([JSON.stringify({ app: 'arp-seq', kind: 'kits', version: 1, kits: list, sounds }, null, 1)], { type: 'application/json' });
  const day = new Date().toISOString().slice(0, 10);
  deliverFile(blob, one ? `arp-seq-kit-${fileSafe(one.name)}.json` : `arp-seq-kits-${day}.json`);
  updateSampleStatus(`Exported ${one ? `kit "${one.name}"` : `${list.length} kits`} with ${Object.keys(sounds).length} sounds.`);
});
$('ukit-import').addEventListener('click', () => $('ukit-file').click());
$('ukit-file').addEventListener('change', async () => {
  const files = [...$('ukit-file').files];
  $('ukit-file').value = '';
  for (const f of files) await importKitFile(f);
});
const isKitFile = (data) => data && typeof data === 'object' && data.kind === 'kits' && Array.isArray(data.kits);
/** Add the kits in an exported file (with their sounds); a kit named like one here gets a number. */
async function importKitFile(file, data = null) {
  try {
    data ??= JSON.parse(await file.text());
    if (!isKitFile(data)) throw new Error('not kits');
    const ids = new Map();
    for (const [id, e] of Object.entries(data.sounds || {})) {
      if (typeof e?.url !== 'string' || !e.url.startsWith('data:')) continue;
      try {
        const entry = { name: String(e.name || 'sound'), data: await (await fetch(e.url)).arrayBuffer() };
        const real = keepSound(entry);
        if (real) { ids.set(id, real); libEntries.set(real, entry); }
      } catch { /* unreadable: left out */ }
    }
    const added = [];
    let same = 0;
    for (const raw of data.kits) {
      const k = cleanKit(raw);
      if (!k) continue;
      k.rows = Object.fromEntries(Object.entries(k.rows).filter(([, id]) => ids.has(id)).map(([r, id]) => [r, ids.get(id)]));
      k.lib = k.lib.filter((e) => ids.has(e.id)).map((e) => ({ ...e, id: ids.get(e.id) }));
      const twin = sampleKits.find((x) => x.name === k.name);
      if (twin && JSON.stringify(twin) === JSON.stringify(k)) { same++; continue; }
      k.name = freeName(k.name, sampleKits.map((x) => x.name));
      sampleKits.push(k);
      added.push(k);
    }
    if (!added.length && !same) throw new Error('none');
    storeKits();
    renderKitPick();
    if (added.length === 1) await useKit(added[0]);
    updateSampleStatus(added.length === 1
      ? `Imported kit "${added[0].name}" and put it on.`
      : added.length ? `Imported ${added.length} kits: pick one from the Kit menu.${same ? ` ${same} already here.` : ''}` : 'Those kits are here already.');
  } catch {
    updateSampleStatus(`Couldn't read ${file?.name || 'that'} as exported kits.`);
  }
}
Promise.all([loadData('sampleKits'), loadData('ukitNow')]).then(([stored, now]) => {
  if (Array.isArray(stored)) for (const k of stored.map((x) => cleanKit(x)).filter(Boolean)) if (!sampleKits.some((x) => x.name === k.name)) sampleKits.push(k);
  if (typeof now === 'string' && sampleKits.some((k) => k.name === now)) kitNowName = now;
  renderKitPick();
}).catch(() => renderKitPick());
$('sample-guess').addEventListener('click', guessPool);
$('sample-layer').addEventListener('click', layerByLoudness);
$('sample-guess-all').addEventListener('click', guessAllKits);

buildDrums();
$('sample-tools').hidden = settings.drumKit !== 'user';
renderDrumMix();
renderDrumGrid();
onRecall(() => {
  if (recallSkips(/^(drum|sample)/)) return; // (Worlds: the percussion's untouched)
  loadKitState();
  if (!settings.drumKitStore || typeof settings.drumKitStore !== 'object') settings.drumKitStore = {};
  for (const k of ['drumMix', 'sampleLevels', 'sampleTunes', 'sampleRR']) {
    if (!settings[k] || typeof settings[k] !== 'object') settings[k] = {};
  }
  for (const k of Object.keys(drumSlotCache)) delete drumSlotCache[k];
  evolveCache = { bar: -1, rows: null, src: null, amount: -1 };
  $('drum-kit').value = settings.drumKit;
  $('sample-tools').hidden = settings.drumKit !== 'user';
  $('drum-cond').disabled = settings.drumTapMode !== 'cond';
  drawSoon('drumGrid', () => { buildDrumGrid(); fillDrumPresets(); renderDrumGrid(); });
  renderDrumMix();
});
loadSamples().then(async (stored) => {
  // Once: re-sort samples loaded under the old keyword matching with the
  // first-three-letters rule (it could put e.g. a clap on the hi-hat row).
  let note = '';
  if (!settings.samplesV3 && Object.keys(stored).length) {
    const entries = Object.entries(stored).map(([slot, entry]) => ({ name: entry.name, slot, entry }));
    const { assigned } = assignSamples(entries);
    const remapped = Object.fromEntries(assigned.map(([slot, f]) => [slot, f.entry]));
    const moved = assigned.filter(([slot, f]) => slot !== f.slot).length;
    if (moved) {
      try {
        await clearSamples();
        for (const [slot, entry] of Object.entries(remapped)) await saveSample(slot, entry);
      } catch { /* storage unavailable: use the new layout for this visit */ }
      stored = remapped;
      note = `Re-sorted your samples by the first three letters of their names (${moved} moved).`;
    }
  }
  settings.samplesV3 = true;
  save();
  Object.assign(sampleStore, stored);
  if (drums) decodeAllSamples();
  // The library: as kept, with whatever is on the rows (samples loaded before there was one).
  const lib = await loadData('sampleLib').catch(() => null);
  if (Array.isArray(lib)) for (const e of cleanKit({ name: 'pool', lib })?.lib || []) if (!sampleLib.some((x) => x.id === e.id)) sampleLib.push(e); // (with their types, layers and round-robin ticks)
  const before = sampleLib.length;
  for (const [slot, entry] of Object.entries(sampleStore)) libAdd(entry, slot, true);
  if (sampleLib.length !== before || !Array.isArray(lib)) storeLib();
  renderDrumGrid();
  updateSampleStatus(note);
});

// ---------------------------------------------------------------- UI: breakbeat slicer
let breakPlayer = null;
let breakBuffer = null; // AudioBuffer of the break (yours, or the synthesized demo)
let breakName = '';
let breakPoints = [0]; // slice start times (s): equal slices, or detected hits
let breakSelected = 0; // tracker row that a click on the waveform writes into
let breakNowStep = -1;
let breakNowSlice = null;
const breakRowEls = [];
const trackSamples = {}; // the Breakbeat's sample slots (1–8) -> {name, data, source (the file), buffer (trimmed), reversed, points}
let trackView = 1; // the tracker track on show: 1 (Break 1's slices), B2_TRACK (Break 2's) or 2–4 (samples)
const isSampleTrack = (t = trackView) => t >= 2 && t <= 4;
const breakOfTrack = (t = trackView) => (t === B2_TRACK ? 2 : 1); // which break a break track plays

// The break not being edited: its file, trimmed buffer, slice points, name and player.
const parked = { source: null, buffer: null, name: '', points: [0], player: null, entry: null };
/** A break's audio and play settings, wherever they are just now (the edited one is in the globals). */
function breakAudio(n) {
  const get = n === 1 ? b1Setting : b2Setting;
  const live = n === editBreak;
  return {
    buffer: live ? breakBuffer : parked.buffer,
    points: live ? breakPoints : parked.points,
    player: live ? breakPlayer : parked.player,
    name: live ? breakName : parked.name,
    bars: get('breakBars'), pitch: get('breakPitch'), fit: get('breakFit'), off: get('breakOff') || [],
  };
}
/** Edit the other break: swap its settings and audio into the controls. */
function selectEditBreak(n) {
  if (n === editBreak || (n !== 1 && n !== 2)) return;
  if (!settings.break2 || typeof settings.break2 !== 'object') settings.break2 = {};
  const mine = {};
  for (const k of BREAK_SET_KEYS) {
    mine[k] = settings[k];
    const v = settings.break2[k];
    settings[k] = v === undefined ? structuredClone(DEFAULTS[k]) : v;
  }
  settings.break2 = mine;
  [breakSource, parked.source] = [parked.source, breakSource];
  [breakBuffer, parked.buffer] = [parked.buffer, breakBuffer];
  [breakName, parked.name] = [parked.name, breakName];
  [breakEntry, parked.entry] = [parked.entry, breakEntry];
  [breakPoints, parked.points] = [parked.points, breakPoints];
  [breakPlayer, parked.player] = [parked.player, breakPlayer];
  editBreak = n;
  breakStutter = null;
  renderEditBreak();
}

/**
 * Get a break ready that isn't being edited (Break 2 restored at start-up, say): trim its file
 * and slice it, from its own settings, into `parked`.
 */
function prepareParked() {
  const src = parked.source;
  if (!src) return;
  const get = editBreak === 1 ? b2Setting : b1Setting;
  const t = get('breakTrim') || { start: 0, end: 1 };
  let buf = src;
  if (t.start > 0 || t.end < 1) {
    const [from, to] = trimSamples(src.length, src.sampleRate, t.start, t.end);
    buf = new AudioBuffer({ length: to - from, numberOfChannels: src.numberOfChannels, sampleRate: src.sampleRate });
    for (let c = 0; c < src.numberOfChannels; c++) {
      const data = src.getChannelData(c).slice(from, to);
      fadeEdges(data, Math.round(src.sampleRate * 0.003));
      buf.copyToChannel(data, c);
    }
  }
  parked.buffer = buf;
  let points = get('breakSliceMode') === 'transient'
    ? detectTransients(buf.getChannelData(0), buf.sampleRate, { sensitivity: get('breakSensitivity') / 100 })
    : equalPoints(get('breakSlices'), buf.duration);
  const custom = get('breakCustom');
  const how = get('breakSliceMode') === 'transient' ? `t${get('breakSensitivity')}` : `e${get('breakSlices')}`;
  const key = `${parked.name}|${t.start.toFixed(5)}|${t.end.toFixed(5)}|${how}`;
  if (custom && custom.key === key && Array.isArray(custom.points) && custom.points.length) points = custom.points.map((f) => f * buf.duration); // (moved or deleted by hand)
  parked.points = points;
  parked.player?.setBuffer(buf);
}

onRecall(repairBreak)();
function repairBreak() {
  if (!SLICE_COUNTS.includes(settings.breakSlices)) settings.breakSlices = 16;
  if (!BREAK_STEPS.includes(settings.breakSteps)) settings.breakSteps = 32;
  if (!BREAK_BARS.includes(settings.breakBars)) settings.breakBars = 2;
  if (!['equal', 'transient'].includes(settings.breakSliceMode)) settings.breakSliceMode = 'equal';
  if (typeof settings.breakPatternAuto !== 'boolean') settings.breakPatternAuto = !Array.isArray(settings.breakPattern);
  settings.breakPattern = Array.isArray(settings.breakPattern) && settings.breakPattern.length
    ? resizePattern(settings.breakPattern, settings.breakSteps)
    : inOrder(settings.breakSteps, equalPoints(settings.breakSlices, 1), 1, settings.breakBars * 16);
  // The other pattern slots made current too (R as hits per 8th note, Tracks 2–4).
  for (const [slot, rows] of Object.entries(settings.breakSlots || {})) {
    if (Array.isArray(rows) && rows.length) settings.breakSlots[slot] = resizePattern(rows, rows.length);
  }
}

const sliceCount = () => breakPoints.length;
let lastSlicing = null; // what the slice points were last worked out for (slicingKey)

/** Recompute slice starts for the current break and slicing mode; refresh the pattern if it's auto. */
function computeBreakPoints() {
  if (!breakBuffer) return;
  const before = breakPoints.length;
  breakPoints = settings.breakSliceMode === 'transient'
    ? detectTransients(breakBuffer.getChannelData(0), breakBuffer.sampleRate, { sensitivity: settings.breakSensitivity / 100 })
    : equalPoints(settings.breakSlices, breakBuffer.duration);
  // Points moved by hand, if they were made for this break, trim and slicing.
  const custom = settings.breakCustom;
  if (custom && custom.key === slicingKey() && Array.isArray(custom.points) && custom.points.length) { // (moved or deleted by hand: as many as are left)
    breakPoints = custom.points.map((f) => f * breakBuffer.duration);
  } else if (custom && breakBuffer) settings.breakCustom = null; // made for something else: dropped
  $('break-points-reset').hidden = !settings.breakCustom;
  // Switched-off slices are numbers: if the slicing changes how many there are, they no longer mean
  // the same. (Not on loading: the break coming back after a reload is the same slicing.)
  if (!Array.isArray(settings.breakOff)) settings.breakOff = [];
  const slicing = slicingKey();
  if (before && lastSlicing !== null && lastSlicing !== slicing && before !== breakPoints.length) settings.breakOff = [];
  lastSlicing = slicing;
  settings.breakOff = settings.breakOff.filter((k) => Number.isInteger(k) && k < breakPoints.length);
  if (settings.breakPatternAuto) settings.breakPattern = orderedPattern();
  $('break-slices').disabled = settings.breakSliceMode === 'transient';
  $('break-sensitivity').disabled = settings.breakSliceMode !== 'transient';
  buildBreakRows();
  updateBreakStatus();
}

/** What the slice points depend on: moved points only apply while it's unchanged. */
function slicingKey() {
  const t = settings.breakTrim || { start: 0, end: 1 };
  const how = settings.breakSliceMode === 'transient' ? `t${settings.breakSensitivity}` : `e${settings.breakSlices}`;
  return `${breakName}|${t.start.toFixed(5)}|${t.end.toFixed(5)}|${how}`;
}

/** Track 1 (Break 1's slices) in the order they come in the break. */
function orderedPattern() {
  const b = breakAudio(1);
  return keepTracks(inOrder(settings.breakSteps, b.points, b.buffer ? b.buffer.duration : 1, b.bars * 16), settings.breakPattern);
}

/** The playing slot's volumes, from its step on (a song chain plays slots without switching to them). */
function breakVolumesAt(v, time) {
  if (!ctx || !faders.break) return;
  const level = Number.isFinite(v.level) ? v.level : settings.breakLevel;
  const track1 = Number.isFinite(v.track1) ? v.track1 : b1Setting('breakTrack1Level');
  if (breakVolumesNow && breakVolumesNow.level === level && breakVolumesNow.track1 === track1) return;
  breakVolumesNow = { level, track1 };
  faders.break.gain.setTargetAtTime(level / 100, time, 0.01);
  const p1 = breakAudio(1).player; // Break vol is Break 1's (Break 2 keeps its own)
  p1?.out.gain.setTargetAtTime(track1 / 100, time, 0.01);
  if (p1) p1.level = track1 / 100;
}

let breakRoll = null; // a roll carrying on through empty rows: {row, span, part}
let breakStutter = null; // Evolve's 8th- or 16th-note roll: {row, every (steps), left (hits still to come), k (steps since it began)}

function playBreakStep(step) {
  const idx = step.stepNumber % settings.breakSteps;
  // For the pads: when each step plays (live hits are written to the nearest one).
  breakStepTimes.push({ time: step.time, idx, dur: step.duration });
  if (breakStepTimes.length > 12) breakStepTimes.shift();
  // Pads: Erase held wipes each row as the playhead reaches it.
  if (padErasing && !songSlot(step.realStep ?? step.stepNumber)) eraseRow(idx);
  const pattern = breakPatternFor(songSlot(step.realStep ?? step.stepNumber) || settings.breakSlot);
  const b1 = breakAudio(1); // Track 1 plays Break 1, whichever break is being edited
  const off = b1.off;
  const variation = breakSlotVariation(songSlot(step.realStep ?? step.stepNumber) || settings.breakSlot);
  breakVolumesAt(variation, step.time);
  const evolved = evolveBreakRow(pattern[idx], modAmount('breakEvolve', variation.evolve, 100) / 100,
    barRng(runSeed, Math.floor(step.stepNumber / settings.breakSteps), idx + 101),
    off.length ? usableSlices(b1.points.length, off) : b1.points.length,
    { rolls: variation.rolls, reverse: variation.reverse });
  // A row on a switched-off slice counts as empty: whatever was playing carries on.
  const offed = evolved && off.includes(evolved.slice) && evolved.fx !== 'cut' ? { ...evolved, slice: null } : evolved;
  // Its roll and effect, each with its own chance this time round.
  const row = rowThisTime(offed);
  let triggers;
  let rolling = false;
  if (padSkip.has(idx)) {
    // Just recorded from a pad that already sounded: don't play it twice.
    padSkip.delete(idx);
    breakRoll = null;
    breakStutter = null;
    triggers = [];
  } else if (breakStutter) {
    // An 8th- or 16th-note roll from Evolve: the slice again every other step (or every
    // step), ringing on in between; the pattern waits until it's done.
    breakStutter.k += 1;
    if (breakStutter.k % breakStutter.every === 0) {
      triggers = rowTriggers(breakStutter.row, step.duration, Math.random);
      rolling = true;
      breakStutter.left -= 1;
      if (breakStutter.left <= 0) breakStutter = null;
    } else triggers = [];
  } else if (isFilled(row) && (row.eighths > 1 || row.sixteenths > 1) && row.fx !== 'cut') {
    const hits = row.eighths > 1 ? row.eighths : row.sixteenths;
    const plain = { ...row, eighths: 0, sixteenths: 0, roll: 0, chance: 100 };
    triggers = rowTriggers(row.chance < 100 ? { ...plain, chance: row.chance } : plain, step.duration, Math.random);
    breakRoll = null;
    breakStutter = triggers.length ? { row: plain, every: row.eighths > 1 ? 2 : 1, left: hits - 1, k: 0 } : null;
  } else if (isFilled(row)) {
    // A new row stops any roll; a roll here holds until the next filled row (Roll hold).
    const span = settings.breakRollHold && row.roll > 0 && row.fx !== 'cut' ? rollSpan(pattern, idx) : 1;
    triggers = rowTriggers(row, step.duration, Math.random, { span, part: 0 });
    breakRoll = span > 1 && triggers.length ? { row, span, part: 0 } : null;
  } else if (breakRoll && breakRoll.part + 1 < breakRoll.span) {
    breakRoll.part += 1;
    triggers = rowTriggers(breakRoll.row, step.duration, Math.random, { span: breakRoll.span, part: breakRoll.part });
    rolling = true;
  } else {
    breakRoll = null;
    triggers = [];
  }
  // Live rolls: a rate held takes Track 1 over (the pattern waits); modifiers turn it, or the pattern.
  const live = liveRollStep(1, step, idx, triggers);
  if (live) { triggers = live; if (lives[1].run) rolling = true; }
  playExtraTracks(pattern, idx, step);
  const b2 = playBreak2(pattern, idx, step, variation);
  let shown = null;
  if (b1.player && b1.buffer) {
    const rate = fitRate(b1.buffer.duration, b1.bars, currentBpm(), b1.pitch, b1.fit);
    for (const tr of triggers) {
      if (tr.cut) { b1.player.stop(step.time); continue; }
      const slice = Math.min(tr.slice, b1.points.length - 1);
      shown = slice;
      lives[1].last = slice;
      b1.player.trigger(step.time + tr.at, {
        offset: sliceOffset(slice, b1.points, b1.buffer.duration, tr.reverse),
        reverse: tr.reverse,
        rate: rate * Math.pow(2, tr.pitch / 12),
        gain: tr.gain,
        send: tr.send ? throwIn[tr.send] : null,
        sendLevel: tr.sendLevel,
      });
    }
  }
  // The waveform shows the break being edited: the slice its track played.
  uiEvents.push(editBreak === 2
    ? { kind: 'break', time: step.time, step: idx, slice: b2.shown, change: b2.change }
    : { kind: 'break', time: step.time, step: idx, slice: shown, change: rolling ? 'roll…' : breakRowChange(pattern[idx], row) });
}

// The Break 2 track: the second break's slices, one channel, with chance, rolls (held until
// the next filled row with Roll until next), FX and switched-off slices, as Track 1 (no Evolve).
let break2Roll = null;
let break2Stutter = null; // Break 2's own Evolve stutter (as breakStutter)
const padSkip2 = new Set(); // as padSkip, for pads recorded into the Break 2 track
function playBreak2(pattern, idx, step, variation) {
  const b = breakAudio(2);
  const column = trackColumn(pattern, B2_TRACK);
  const base = column[idx];
  // Its own Evolve (a slot saved before Break 2 had one uses Break 2's as set now).
  const ev = variation.evolve2 === undefined
    ? { amount: b2Setting('breakEvolve'), rolls: b2Setting('breakEvolveRolls'), reverse: b2Setting('breakEvolveReverse') }
    : { amount: variation.evolve2, rolls: variation.rolls2, reverse: variation.reverse2 };
  const slices = b.off.length ? usableSlices(b.points.length, b.off) : b.points.length;
  const evolved = evolveBreakRow(base, modAmount('breakEvolve', ev.amount, 100) / 100, barRng(runSeed, Math.floor(step.stepNumber / settings.breakSteps), idx + 701),
    slices, { rolls: ev.rolls, reverse: ev.reverse });
  const cell = evolved && b.off.includes(evolved.slice) && evolved.fx !== 'cut' ? { ...evolved, slice: null } : evolved;
  const row = rowThisTime(cell);
  let triggers;
  let rolling = false;
  if (padSkip2.has(idx)) { padSkip2.delete(idx); break2Roll = null; break2Stutter = null; triggers = []; }
  else if (break2Stutter) {
    break2Stutter.k += 1;
    if (break2Stutter.k % break2Stutter.every === 0) {
      triggers = rowTriggers(break2Stutter.row, step.duration, Math.random);
      rolling = true;
      break2Stutter.left -= 1;
      if (break2Stutter.left <= 0) break2Stutter = null;
    } else triggers = [];
  } else if (isFilled(row) && (row.eighths > 1 || row.sixteenths > 1) && row.fx !== 'cut') {
    const hits = row.eighths > 1 ? row.eighths : row.sixteenths;
    const plain = { ...row, eighths: 0, sixteenths: 0, roll: 0, chance: 100 };
    triggers = rowTriggers(row.chance < 100 ? { ...plain, chance: row.chance } : plain, step.duration, Math.random);
    break2Roll = null;
    break2Stutter = triggers.length ? { row: plain, every: row.eighths > 1 ? 2 : 1, left: hits - 1, k: 0 } : null;
  } else if (isFilled(row)) {
    const span = settings.breakRollHold && row.roll > 0 && row.fx !== 'cut' ? rollSpan(column, idx) : 1;
    triggers = rowTriggers(row, step.duration, Math.random, { span, part: 0 });
    break2Roll = span > 1 && triggers.length ? { row, span, part: 0 } : null;
  } else if (break2Roll && break2Roll.part + 1 < break2Roll.span) {
    break2Roll.part += 1;
    triggers = rowTriggers(break2Roll.row, step.duration, Math.random, { span: break2Roll.span, part: break2Roll.part });
    rolling = true;
  } else {
    break2Roll = null;
    triggers = [];
  }
  // Live rolls on Break 2 (the pads' bank B), as on Track 1.
  const live = liveRollStep(2, step, idx, triggers);
  if (live) { triggers = live; if (lives[2].run) rolling = true; }
  const change = rolling ? 'roll…' : breakRowChange(base, row);
  if (!b.player || !b.buffer) return { shown: null, change };
  const rate = fitRate(b.buffer.duration, b.bars, currentBpm(), b.pitch, b.fit);
  let shown = null;
  for (const tr of triggers) {
    if (tr.cut) { b.player.stop(step.time); continue; }
    const slice = Math.min(tr.slice, b.points.length - 1);
    shown = slice;
    lives[2].last = slice;
    b.player.trigger(step.time + tr.at, {
      offset: sliceOffset(slice, b.points, b.buffer.duration, tr.reverse),
      reverse: tr.reverse,
      rate: rate * Math.pow(2, tr.pitch / 12),
      gain: tr.gain,
      send: tr.send ? throwIn[tr.send] : null,
      sendLevel: tr.sendLevel,
    });
  }
  return { shown, change };
}

// Tracks 2–4: samples (S1–S8) on a step, each track one channel (a new hit cuts its last),
// with the same chance, rolls (held until the next filled row with Roll until next), and FX.
const trackRolls = []; // per track: a roll carrying on, as breakRoll
function playExtraTracks(pattern, idx, step) {
  for (let k = 0; k < EXTRA_TRACKS; k++) {
    // Just recorded from a sample pad that already sounded: not again.
    if (k === 0 && trackSkip.has(idx)) { trackSkip.delete(idx); trackRolls[0] = null; continue; }
    const column = trackColumn(pattern, k + 2);
    const row = rowThisTime(column[idx]);
    let triggers;
    let cell = row; // the cell whose sample (and slice) plays
    if (isFilled(row)) {
      const span = settings.breakRollHold && row.roll > 0 && row.fx !== 'cut' ? rollSpan(column, idx) : 1;
      triggers = rowTriggers(row, step.duration, Math.random, { span, part: 0 });
      trackRolls[k] = span > 1 && triggers.length ? { row, span, part: 0 } : null;
    } else if (trackRolls[k] && trackRolls[k].part + 1 < trackRolls[k].span) {
      const r = trackRolls[k];
      cell = r.row;
      r.part += 1;
      triggers = rowTriggers(r.row, step.duration, Math.random, { span: r.span, part: r.part });
    } else {
      trackRolls[k] = null;
      triggers = [];
    }
    const player = trackPlayers[k];
    if (!player) continue;
    for (const tr of triggers) {
      if (tr.cut) { player.stop(step.time); continue; }
      const s = trackSamples[tr.slice + 1];
      if (!s?.buffer) continue;
      // A slice of a sliced sample starts at its point (in the reversed copy for Reverse).
      const part = s.points && cell?.part !== null && cell?.part !== undefined ? Math.min(cell.part, s.points.length - 1) : null;
      player.trigger(step.time + tr.at, {
        offset: part === null ? 0 : sliceOffset(part, s.points, s.buffer.duration, tr.reverse),
        buffer: s.buffer,
        reversed: s.reversed,
        reverse: tr.reverse,
        rate: sampleRate(tr.slice + 1) * Math.pow(2, tr.pitch / 12),
        gain: tr.gain * (trackLevel(tr.slice + 1) / 100),
        send: tr.send ? throwIn[tr.send] : null,
        sendLevel: tr.sendLevel,
      });
    }
  }
}

// ---- MPC-style pads: play slices live, and record them into the tracker.
const breakStepTimes = []; // recent and upcoming steps: {time, idx, dur}
const padSkip = new Set(); // rows just recorded from a pad (it already sounded): skip once
const trackSkip = new Set(); // …on the Sample 1 track (a sample pad)
let padRec = false;
let padErasing = false;
let padBank = 0; // the bank on show (0–7: A–H, padbanks.js)
let bankSetup = null; // Set up banks: the bank whose pad 1 is awaited
const padUndo = []; // [{idx, row}] to put back
const padEls = [];

// ---- Live rolls (liveroll.js): the tracker's rolls played by hand. Hold a rate on a roll pad,
// a key or a MIDI pad and Track 1 (or, from bank B, the Break 2 track) repeats the slice where it began, in time; hold modifiers with
// it (or alone) to turn it. With the pads' Rec on, what you play is written into the tracker.
// Each break has its own (Break 2's from the pads' bank B): {roll (what's held), run (the roll
// playing: {rate, k, n, slice, sig (what it records as), rec}), cut (Cut held without a roll, and
// already recorded), last (the slice it last played: a roll starting on an empty row repeats it)}.
const lives = { 1: { roll: new LiveRoll(), run: null, cut: false, last: null }, 2: { roll: new LiveRoll(), run: null, cut: false, last: null } };
/** The break the roll strip (and the roll pads on show) play: Break 2 on bank B, else Break 1. */
const stripBrk = () => (padBank === 1 ? 2 : 1);
let rollLearn = null; // a role waiting for its MIDI note (Learn)
const rollEls = new Map(); // role -> its buttons (the strip, and a roll pad)

/** The role of a note on the Breakbeat's channel (with Roll pads on), or null. */
function rollRoleOf(note) {
  if (!settings.rollPads) return null;
  return Object.keys(settings.rollNotes || {}).find((id) => settings.rollNotes[id] === note && ROLE[id]) || null;
}

function rollPress(id, brk = 1) {
  const l = lives[brk];
  if (!ROLE[id] || l.roll.held(id)) return;
  ensureAudio();
  l.roll.press(id);
  if (id === 'cut' && ctx) breakAudio(brk).player?.stop(ctx.currentTime); // silence at once
  renderRollHeld();
}
function rollRelease(id, brk = 1) {
  const l = lives[brk];
  if (!l.roll.held(id)) return;
  l.roll.release(id);
  renderRollHeld();
}
function rollReleaseAll() { for (const l of Object.values(lives)) l.roll.releaseAll(); renderRollHeld(); }
function renderRollHeld() {
  const l = lives[stripBrk()];
  for (const [id, els] of rollEls) for (const el of els) el.classList.toggle('held', l.roll.held(id));
}

/** A note learnt for the role armed by Learn (taken off any other role that had it). */
function learnRollNote(note) {
  const id = rollLearn;
  rollLearn = null;
  if (!id) return;
  const notes = { ...(settings.rollNotes || {}) };
  for (const k of Object.keys(notes)) if (notes[k] === note) delete notes[k];
  notes[id] = note;
  settings.rollNotes = notes;
  if (!settings.rollPads) settings.rollPads = true; // learning one means using them
  save();
  buildPads();
}

/** A row the live roll records into its break's track (undoable, as the pads' hits are). */
function recordRollRow(idx, patch, brk = 1) {
  const b2 = brk === 2;
  const row = settings.breakPattern[idx];
  padUndo.push({ idx, b2, track: 0, row: { ...(b2 ? row.b2 : row) } });
  if (padUndo.length > 128) padUndo.shift();
  writeBreakRow(idx, patch, { b2 });
  renderPadButtons();
}
const EMPTY_ROW_PATCH = { slice: null, roll: 0, fx: '', chance: 100, vol: 100, pitch: 0, rollType: 'R', rollChance: 100, fxChance: 100 };

/**
 * Track 1's triggers at this step with the live roll applied, or null to leave the pattern's.
 * A rate held: the roll (the slice where it began, or the pad played since), the pattern waiting.
 * Modifiers alone: Reverse and the throws turn the pattern's hits; Cut silences them.
 */
function liveRollStep(brk, step, idx, triggers) {
  const l = lives[brk];
  const rate = l.roll.rate();
  const mods = l.roll.mods;
  const record = (patch) => recordRollRow(idx, patch, brk);
  const rec = padRec && playing && settings.breakOn && !songSlot(step.realStep ?? step.stepNumber);
  const here = brk === 2 ? settings.breakPattern[idx]?.b2 : settings.breakPattern[idx];
  if (!rate) {
    if (l.run) {
      // Let go: the pattern carries on. Recorded, a held roll would carry on through an empty row
      // here (Roll until next), so it ends with a Cut.
      if (l.run.rec && rec && settings.breakRollHold && here && !isFilled(here)) record({ ...EMPTY_ROW_PATCH, fx: 'cut' });
      l.run = null;
    }
    if (!mods.has('cut')) l.cut = false;
    if (!mods.size) return null;
    if (mods.has('cut')) {
      if (rec) {
        if (!l.cut) record({ ...EMPTY_ROW_PATCH, fx: 'cut' });
        else if (here && (isFilled(here) || here.roll > 0)) record(EMPTY_ROW_PATCH);
        l.cut = true;
      }
      return [];
    }
    const throwId = Object.keys(THROWS).find((k) => mods.has(k));
    if (!mods.has('rev') && !throwId) return null;
    if (rec && here && isFilled(here) && triggers.some((t) => !t.cut)) record({ fx: rollFxOf(mods), fxChance: 100 });
    return triggers.map((t) => (t.cut ? t : {
      ...t, reverse: t.reverse || mods.has('rev'), send: throwId ? THROWS[throwId] : t.send, sendLevel: throwId ? 1 : t.sendLevel,
    }));
  }
  l.cut = false;
  if (!l.run || l.run.rate !== rate) {
    // A new roll (or a new rate): from this step, on the slice the pattern plays here, else the last one.
    const hit = triggers.find((t) => !t.cut && t.slice !== null && t.slice !== undefined);
    l.run = {
      rate, k: 0, n: l.run ? l.run.n : 0,
      slice: l.run ? l.run.slice : hit ? hit.slice : l.last ?? 0,
      sig: null, rec: false,
    };
  }
  // The pattern's own roll and stutter give way.
  if (brk === 2) { break2Roll = null; break2Stutter = null; } else { breakRoll = null; breakStutter = null; }
  const hits = rollStep(l.run, step.duration, mods);
  const sig = `${rate}|${rollTypeOf(mods)}|${rollFxOf(mods)}|${mods.has('cut')}|${l.run.slice}`;
  if (rec && here) {
    if (!l.run.rec || l.run.sig !== sig || !settings.breakRollHold) {
      // Where the roll begins or changes: a row with its slice, rate, roll type and FX.
      record(mods.has('cut')
        ? { ...EMPTY_ROW_PATCH, fx: 'cut' }
        : { ...EMPTY_ROW_PATCH, slice: l.run.slice, roll: rate, rollType: rollTypeOf(mods), fx: rollFxOf(mods) });
    } else if (isFilled(here) || here.roll > 0) {
      record(EMPTY_ROW_PATCH); // the rows it rolls through are left empty, so it carries on
    }
    l.run.rec = true;
  }
  l.run.sig = sig;
  if (mods.has('cut')) return [];
  return hits.map((h) => ({ at: h.at, slice: l.run.slice, reverse: h.reverse, pitch: h.pitch, gain: h.gain, send: h.send, sendLevel: h.send ? 1 : 0 }));
}

/** A MIDI note's name: C1 = 36 (an MPC's pad 1). */
const rollNoteName = (n) => `${NOTE_CLASSES[n % 12]}${Math.floor(n / 12) - 2}`;

/** The roll strip: every role as a button to hold (Learn arms one for a MIDI note instead). */
function buildRollStrip() {
  const strip = $('roll-strip');
  strip.replaceChildren();
  rollEls.clear();
  const notes = settings.rollNotes || {};
  for (const r of ROLL_ROLES) {
    const b = document.createElement('button');
    b.className = 'roll-btn';
    b.classList.toggle('rate', !!r.rate);
    b.classList.toggle('learning', rollLearn === r.id);
    const note = notes[r.id];
    b.innerHTML = `<span>${r.label}</span><small>${note === undefined ? '—' : note >= 36 && note <= 51 ? `pad ${note - 35}` : rollNoteName(note)}</small>`;
    b.title = `${r.title || (r.rate ? `Roll ${r.label}` : r.label)}. Hold it${r.rate ? ' (with modifiers for the roll type)' : ' with a rate, or on its own'}.${note === undefined ? '' : ` MIDI note ${note} (${rollNoteName(note)}).`}`;
    holdButton(b, r.id);
    if (!rollEls.has(r.id)) rollEls.set(r.id, []);
    rollEls.get(r.id).push(b);
    strip.append(b);
  }
  $('roll-pads').setAttribute('aria-pressed', String(!!settings.rollPads));
  $('roll-learn').setAttribute('aria-pressed', String(rollLearn !== null || rollLearnArmed));
  renderRollHeld();
}
let rollLearnArmed = false; // Learn on: the next role pressed waits for a note

/** Press-and-hold on a role (pointer captured, so a finger sliding off doesn't let go). */
function holdButton(b, id, note = null, brk = null) {
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (rollLearn && note !== null) { learnRollNote(note); return; } // a roll pad given another role
    if (rollLearnArmed) { rollLearn = id; rollLearnArmed = false; buildPads(); return; }
    b.setPointerCapture?.(e.pointerId);
    b.rollBrk = brk ?? stripBrk(); // (let go on the break it was pressed on)
    rollPress(id, b.rollBrk);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(type, () => rollRelease(id, b.rollBrk ?? stripBrk()));
}

// ---- The pads' banks (padbanks.js): A–H, as on an MPC Sample, each a layout of 16 pads.
const bankBases = () => (Array.isArray(settings.padBankNotes) && settings.padBankNotes.length === 8 ? settings.padBankNotes : DEFAULT_BANK_NOTES);
/** Bank A's roll role on pad p (with Roll pads on), or null. */
const bankARole = (p) => { const n = noteOfPad(0, p, bankBases()); return n === null ? null : rollRoleOf(n); };
const actionOf = (bank, pad) => padAction(bank, pad, bankARole);

/** A pad pressed (on screen, a key, or MIDI from that bank): it plays, holds or does its thing. */
function padDown(bank, pad, vel = 110) {
  const a = actionOf(bank, pad);
  if (!a) return;
  if (a.kind === 'slice') hitSlice(a.brk, a.slice, vel);
  else if (a.kind === 'role') rollPress(a.id, a.brk || 1);
  else if (a.kind === 'sample') hitSample(a.n, vel);
  else if (a.kind === 'control') padControl(a.id, true);
  else if (a.kind === 'chord') hitChord(a.i, vel);
}
function padUp(bank, pad) {
  const a = actionOf(bank, pad);
  if (a?.kind === 'role') rollRelease(a.id, a.brk || 1);
  else if (a?.kind === 'chord' && !settings.padThrough && padChord?.i === a.i) releasePadChord();
  else if (a?.kind === 'control') padControl(a.id, false);
}

/** Play a slice of Break 1 or 2 now; with Rec on, record it into that break's track. */
function hitSlice(brk, slice, vel = 100) {
  const b = breakAudio(brk);
  if (!b.buffer || slice < 0 || slice >= b.points.length) return;
  ensureAudio();
  const t = ctx.currentTime + 0.003;
  if (b.player && settings.synthOn) {
    b.player.trigger(t, {
      offset: b.points[slice],
      // Play through: on past the slice, until the next hit (pad or pattern) on that break's channel.
      duration: settings.padThrough ? null : (slice + 1 < b.points.length ? b.points[slice + 1] : b.buffer.duration) - b.points[slice],
      rate: fitRate(b.buffer.duration, b.bars, currentBpm(), b.pitch, b.fit),
      gain: vel / 127,
    });
  }
  flashSlice(brk, slice);
  lives[brk].last = slice;
  if (lives[brk].run) lives[brk].run.slice = slice; // a roll held now repeats this slice
  if (padRec && playing && settings.breakOn) recordPadHit(slice, vel, t, brk === 2);
}

/** Play sample S`n` now; with Rec on, record it into the Sample 1 track. */
function hitSample(n, vel = 100) {
  if (!trackSamples[n]?.buffer) return;
  ensureAudio();
  const t = ctx.currentTime + 0.003;
  if (settings.synthOn) playTrackSample(n, t, vel / 127);
  flashWhere((a) => a.kind === 'sample' && a.n === n);
  if (!(padRec && playing && settings.breakOn)) return;
  const at = nearestStep(t, breakStepTimes, breakStepTimes[breakStepTimes.length - 1]?.dur || 60 / currentBpm() / 4);
  if (!at) return;
  padUndo.push({ idx: at.idx, track: 2, row: { ...settings.breakPattern[at.idx].tracks[0] } });
  if (padUndo.length > 128) padUndo.shift();
  writeBreakRow(at.idx, { slice: n - 1, part: null, vol: Math.round((vel / 127) * 100), roll: 0, fx: '', chance: 100 }, { track: 2 });
  if (at.time > ctx.currentTime) trackSkip.add(at.idx);
  renderPadButtons();
}

// ---- Bank H: the progression's chords on the pads, one at a time (a new one lets the last go).
let padChord = null; // {i, voices}: the chord a pad is holding
/** The progression slot `i` as a pad plays it, or null (past the end, or a rest). */
function padChordOf(i) {
  // While the progression records, the pads keep the chords it had when recording began.
  const slots = progRec ? progRec.snapshot : settings.progression.slice(0, settings.progLength);
  const slot = slots[i];
  if (!slot || slot.type === 'rest') return null;
  const voicings = progRec ? progRec.voicings : progVoicings();
  return { slot, notes: voicings[i]?.notes || [] };
}
let padChordRepeat = { i: null, n: 0 }; // the chord pad hit last, and how many times in a row
function hitChord(i, vel = 110) {
  const c = padChordOf(i);
  if (!c?.notes.length) return;
  ensureAudio();
  const t = ctx.currentTime + 0.005;
  releasePadChord(t);
  flashWhere((a) => a.kind === 'chord' && a.i === i);
  // The same chord again: its next inversion (round them, back to the one set).
  padChordRepeat = padChordRepeat.i === i ? { i, n: padChordRepeat.n + 1 } : { i, n: 0 };
  const fixed = !!CHORDS[c.slot.type]?.fixed;
  const size = fixed ? 1 : Math.min(c.notes.length, INVERSIONS.length);
  const k = padChordRepeat.n % size;
  let voiced = k ? invertChord(c.notes, k) : c.notes;
  const mean = (ns) => ns.reduce((a, b) => a + b, 0) / ns.length;
  if (k && mean(voiced) - mean(c.notes) > 6) voiced = voiced.map((n) => n - 12).filter((n) => n >= 0); // kept round where it was
  if (progRec && progRec.mode !== 'rhythm') progRecHit(k ? { ...c.slot, inv: ((c.slot.inv || 0) + k) % size } : c.slot, t);
  soundPadChord(voiced, vel, t, i);
}
/** Hold a chord (progression notes) on the chords' synths, as a pad's: until the next, or let go. */
function soundPadChord(voiced, vel, t, i) {
  if (!voiced.length || !settings.synthOn || !synth || !chordsAudible()) return;
  const notes = chordVoicing(progressionChord(voiced), { octave: settings.chordOctave });
  const root = tuningKeyFor(notes.map((n) => n.note));
  const level = settings.chordLevel / 100;
  const voices = [];
  for (const { note, velocity } of notes) {
    for (const m of chordSynsHeard()) voices.push(synHold(m, tuned(note, root), Math.round((velocity * vel) / 127), t, { level }));
  }
  padChord = { i, voices };
}

// ---- Tap rhythm: record when the chords change, keeping their order. From an empty loop, each
// tap of Next chord puts the progression's next chord on the nearest half beat (it lasts until the
// next tap); Same chord strikes the last one again (a new slot); Rest, a rest. A key on a MIDI
// keyboard (any channel but the Breakbeat's and the drums') taps Next chord too.
function rhythmTap(kind, t = (ensureAudio(), ctx.currentTime + 0.005)) {
  if (!progRec || progRec.mode !== 'rhythm' || !progRec.order.length) return;
  const n = progRec.order.length;
  let k = null;
  if (kind === 'next') { k = progRec.cursor % n; progRec.cursor += 1; } else if (kind === 'again') k = (progRec.cursor - 1 + n) % n;
  releasePadChord(t);
  if (k === null) progRecHit({ root: 0, type: 'rest', inv: 0, oct: 0 }, t);
  else {
    progRecHit(progRec.order[k].slot, t);
    soundPadChord(progRec.order[k].notes, 110, t, -1);
  }
  for (const id of ['tap-next', 'tap-again', 'tap-rest']) if (id === `tap-${kind}`) flashEl($(id));
  renderProgRec();
}
// ---- Recording the progression live: each chord hit (a chord pad, or a chord on a MIDI keyboard)
// goes in on the nearest half beat of the loop, as the loop plays: it starts a chord there that
// lasts until the next change (overwriting only from that point). The loop's length stays.
// ---- Count-in: ● Rec (tracker or progression) waits for the next bar line, clicks for the bars
// set in Count-in, then starts recording on the downbeat after.
let recArm = null; // {what: 'pads'|'prog'|'tap', start, beatsLeft (null: waiting for a bar line), shown}
function armRec(what, start) {
  const bars = Number(settings.recCountIn) || 0;
  ensureAudio();
  if (!bars) { start(); return; }
  recArm = { what, start, beatsLeft: null, shown: bars * 4, timers: [] };
  if (!playing && settings.sync === 'internal') {
    // Stopped: the count-in clicks first, then playback starts with the recording, on the loop's
    // first beat (so the first bar recorded is the loop's first bar).
    const arm = recArm;
    const beat = 60 / currentBpm();
    const t0 = ctx.currentTime + 0.1;
    const total = bars * 4;
    arm.beatsLeft = total;
    for (let i = 0; i < total; i++) {
      playClick(t0 + i * beat, i % 4 === 0);
      arm.timers.push(setTimeout(() => { if (recArm === arm) { arm.shown = total - i; renderRecButtons(); } }, Math.max(0, (t0 + i * beat - ctx.currentTime) * 1000)));
    }
    arm.timers.push(setTimeout(() => {
      if (recArm !== arm) return;
      recArm = null;
      setPlaying(true);
      arm.start();
      renderRecButtons();
    }, Math.max(0, (t0 + total * beat - ctx.currentTime) * 1000 - 5)));
    arm.pre = true;
  }
  renderRecButtons();
}
function cancelArm() {
  for (const t of recArm?.timers || []) clearTimeout(t);
  recArm = null;
  renderRecButtons();
}
function countInPulse(time, pulse) {
  if (pulse % PPQN) return;
  const arm = recArm;
  if (arm.beatsLeft === null) {
    if (pulse % (PPQN * 4)) return;
    arm.beatsLeft = (Number(settings.recCountIn) || 1) * 4;
  }
  if (arm.beatsLeft > 0) {
    const left = arm.beatsLeft;
    playClick(time, left % 4 === 0);
    arm.beatsLeft -= 1;
    setTimeout(() => { if (recArm === arm) { arm.shown = left; renderRecButtons(); } }, Math.max(0, (time - ctx.currentTime) * 1000));
    return;
  }
  // The downbeat: recording from here.
  recArm = null;
  arm.start();
  renderRecButtons();
}
/** The Rec buttons: counting in, recording, or ready. */
function renderRecButtons() {
  const counting = (what) => recArm?.what === what;
  const countText = () => `Count-in ${recArm.beatsLeft === null ? '…' : recArm.shown}`;
  for (const id of ['pad-rec', 'break-rec']) {
    const b = $(id);
    b.classList.toggle('counting', counting('pads'));
    b.setAttribute('aria-pressed', String(padRec || counting('pads')));
    b.textContent = counting('pads') ? countText() : padRec ? (id === 'break-rec' ? '■ Stop rec' : '● Rec') : '● Rec';
  }
  for (const [what, id] of [['prog', 'prog-rec'], ['tap', 'prog-tap']]) {
    $(id).classList.toggle('counting', counting(what));
    if (counting(what)) { $(id).setAttribute('aria-pressed', 'true'); $(id).textContent = countText(); }
  }
  renderProgRec();
}

let progRec = null; // {snapshot, voicings, beats, bounds: [{at (beats), slot}], placed}
const progRecHeld = new Set();
let progRecGroup = null; // notes arriving together: {t, notes, timer}

function startProgRec(mode = 'chords') {
  ensureAudio();
  const slots = settings.progression.slice(0, settings.progLength).map((s) => ({ ...s }));
  let beats = slots.reduce((t, s) => t + (s.beats || 0), 0);
  if (!beats) beats = 32;
  const empty = mode === 'rhythm' || $('prog-rec-empty').checked; // (tapping a rhythm: always afresh)
  const bounds = [];
  if (empty) bounds.push({ at: 0, slot: { root: 0, type: 'rest', inv: 0, oct: 0 } });
  else { let at = 0; for (const s of slots) { bounds.push({ at, slot: s }); at += s.beats; } }
  const voicings = progVoicings();
  const order = slots.map((slot, i) => ({ slot, notes: voicings[i]?.notes || [] })).filter((o) => o.slot.type !== 'rest');
  progRec = { mode, snapshot: slots, voicings, beats, bounds, placed: 0, order, cursor: 0 };
  settings.progBars = 0; // as played: no spreading over the bars
  $('prog-bars').value = '0';
  if (!settings.progOn) { settings.progOn = true; progIndex = -1; }
  if (empty) writeProgRec();
  if (!playing && settings.sync === 'internal') setPlaying(true);
  renderProgRec();
}
function stopProgRec() {
  if (progRec?.mode === 'rhythm') releasePadChord();
  progRec = null;
  progRecHeld.clear();
  if (progRecGroup) { clearTimeout(progRecGroup.timer); progRecGroup = null; }
  renderProgRec();
}
function renderProgRec() {
  const chords = progRec?.mode === 'chords';
  const tap = progRec?.mode === 'rhythm';
  if (recArm?.what !== 'prog') {
    $('prog-rec').setAttribute('aria-pressed', String(chords));
    $('prog-rec').textContent = chords ? '■ Stop rec' : '● Rec';
  }
  if (recArm?.what !== 'tap') {
    $('prog-tap').setAttribute('aria-pressed', String(tap));
    $('prog-tap').textContent = tap ? '■ Stop tap' : '● Tap rhythm';
  }
  for (const id of ['tap-next', 'tap-again', 'tap-rest']) $(id).disabled = !tap;
  const next = tap && progRec.order.length ? progRec.order[progRec.cursor % progRec.order.length].slot : null;
  $('prog-rec-status').textContent = chords
    ? `Recording: play chords (bank H pads, or a keyboard); each goes in on the nearest half beat${progRec.placed ? ` · ${progRec.placed} placed` : ''}`
    : tap ? `Tap the changes: Next chord puts in ${next ? slotName(next) : '—'} (${(progRec.cursor % progRec.order.length) + 1} of ${progRec.order.length}) on the nearest half beat${progRec.placed ? ` · ${progRec.placed} placed` : ''}`
      : '';
}
/** A chord hit at audio time `t`: into the loop where it falls. */
function progRecHit(slot, t) {
  if (!progRec || !playing) return;
  const pulse = pulseAtTime(t);
  if (pulse === null) return;
  const L = progRec.beats;
  const at = (((Math.round((pulse / PPQN) * 2) / 2) % L) + L) % L;
  const chord = { root: slot.root, type: slot.type, inv: slot.inv || 0, oct: slot.oct || 0, ...(slot.flat ? { flat: true } : {}) };
  const same = progRec.bounds.find((b) => Math.abs(b.at - at) < 1e-6);
  if (same) same.slot = chord;
  else { progRec.bounds.push({ at, slot: chord }); progRec.bounds.sort((a, b) => a.at - b.at); }
  progRec.placed += 1;
  writeProgRec();
  renderProgRec();
}
/** The recorded changes, as the progression's slots. */
function writeProgRec() {
  const { bounds, beats } = progRec;
  const slots = bounds.slice(0, MAX_PROGRESSION).map((b, k) => ({ ...b.slot, beats: (k + 1 < bounds.length ? bounds[k + 1].at : beats) - b.at }));
  slots.forEach((s, i) => { settings.progression[i] = s; });
  settings.progLength = slots.length;
  progEdited();
}
/** Keyboard chords: the notes struck together (within 60 ms), with those still held, are one hit. */
function progRecNote(on, note, t) {
  if (progRec?.mode === 'rhythm') { if (on && !progRecGroup) { progRecGroup = { timer: setTimeout(() => { progRecGroup = null; }, 60) }; rhythmTap('next', t); } return; } // (a chord's notes: one tap)
  if (!on) { progRecHeld.delete(note); return; }
  progRecHeld.add(note);
  if (progRecGroup) { progRecGroup.notes.add(note); return; }
  const group = { t, notes: new Set([note]) };
  group.timer = setTimeout(() => {
    progRecGroup = null;
    const notes = [...new Set([...group.notes, ...progRecHeld])].sort((a, b) => a - b);
    const pcs = new Set(notes.map((n) => n % 12));
    if (pcs.size < 2) return; // a single note isn't a chord
    const bass = notes[0] % 12;
    const { root, type } = nameChord(pcs, bass);
    const k = (CHORDS[type]?.intervals || []).findIndex((iv) => (root + iv) % 12 === bass);
    progRecHit({ root, type, inv: k > 0 && k < INVERSIONS.length ? k : 0, oct: 0 }, group.t);
  }, 60);
  progRecGroup = group;
}

function releasePadChord(time = ctx?.currentTime ?? 0) {
  if (!padChord) return;
  for (const v of padChord.voices) v?.release?.(time);
  padChord = null;
}

/** Bank G: the pattern slots, Rec, Undo, Erase (held) and Play/Stop, from the pads. */
function padControl(id, down) {
  if (id === 'erase') { if (down) eraseOn(); else eraseOff(); renderControlHeld(id, down); return; }
  if (!down) return;
  if (id.startsWith('slot')) selectBreakSlot(id.slice(4));
  else if (id === 'rec') $('pad-rec').click();
  else if (id === 'undo') $('pad-undo').click();
  else if (id === 'play') $('play').click();
  else if (id === 'tapNext') rhythmTap('next');
  else if (id === 'tapAgain') rhythmTap('again');
  else if (id === 'tapRest') rhythmTap('rest');
  else if (id === 'tapRec') $('prog-tap').click();
  flashWhere((a) => a.kind === 'control' && a.id === id);
}
function renderControlHeld(id, on) {
  padEls.forEach((el, n) => { const a = actionOf(padBank, n); if (a?.kind === 'control' && a.id === id) el.classList.toggle('held', on); });
}

function recordPadHit(slice, vel, t, b2 = editBreak === 2) {
  const dur = breakStepTimes[breakStepTimes.length - 1]?.dur || 60 / currentBpm() / 4;
  const at = nearestStep(t, breakStepTimes, dur);
  // Between known steps (just started): the next step to come.
  const idx = at ? at.idx : null;
  if (idx === null) return;
  // Into its break's track (Track 1, or the Break 2 track).
  padUndo.push({ idx, b2, track: 0, row: { ...(b2 ? settings.breakPattern[idx].b2 : settings.breakPattern[idx]) } });
  if (padUndo.length > 128) padUndo.shift();
  writeBreakRow(idx, { slice, vol: Math.round((vel / 127) * 100), roll: 0, fx: '', chance: 100 }, { b2 });
  // If that step hasn't played yet, the pad already did: skip it this time round.
  if (at.time > ctx.currentTime) (b2 ? padSkip2 : padSkip).add(idx);
  renderPadButtons();
}

function eraseRow(idx) {
  const b2 = editBreak === 2;
  const r = b2 ? settings.breakPattern[idx]?.b2 : settings.breakPattern[idx];
  if (!r || (!isFilled(r) && !(r.roll > 0))) return;
  padUndo.push({ idx, b2, track: 0, row: { ...r } });
  if (padUndo.length > 128) padUndo.shift();
  writeBreakRow(idx, { slice: null, roll: 0, fx: '', chance: 100, vol: 100, pitch: 0 }, { b2 });
  renderPadButtons();
}

/** Change a tracker row (`b2`: its Break 2 cell; `track` 2–4: a sample track's) and show it. */
function writeBreakRow(idx, patch, { b2 = false, track = 0 } = {}) {
  if (track) editTrackCell(idx, track, patch);
  else if (b2) editB2Cell(idx, patch);
  else editBreakRow(idx, patch);
  const el = trackView === (track || (b2 ? B2_TRACK : 1)) ? breakRowEls[idx] : null; // another track on show: just the data
  if (el) {
    const row = settings.breakPattern[idx];
    const r = track ? row.tracks[track - 2] : b2 ? row.b2 : row;
    const sels = el.querySelectorAll('select'); // slice, roll type, FX
    if (sels[0]) sels[0].value = r.slice === null ? '' : track && r.part !== null && r.part !== undefined ? `${r.slice}.${r.part}` : String(r.slice);
    if (sels[1]) sels[1].value = r.rollType || 'R';
    if (sels[2]) sels[2].value = r.fx || '';
    const nums = el.querySelectorAll('input[type="number"]'); // vol, pitch, chance, roll, roll %, FX %
    if (nums[0]) nums[0].value = r.vol;
    if (nums[1]) nums[1].value = r.pitch || 0;
    if (nums[3]) nums[3].value = r.roll || 0;
    if (nums[4]) nums[4].value = r.rollChance ?? 100;
    if (nums[5]) nums[5].value = r.fxChance ?? 100;
    el.classList.add('just-written');
    setTimeout(() => el.classList.remove('just-written'), 300);
  }
}

function flashEl(el) {
  if (!el) return;
  el.classList.remove('hit');
  void el.offsetWidth; // restart the flash
  el.classList.add('hit');
  clearTimeout(el.hitTimer);
  el.hitTimer = setTimeout(() => el.classList.remove('hit'), 160);
}
/** Flash the pads on show that do what `test` picks. */
function flashWhere(test) {
  if ($('pads').hidden) return;
  padEls.forEach((el, n) => { const a = actionOf(padBank, n); if (a && test(a)) flashEl(el); });
}
const flashSlice = (brk, slice) => flashWhere((a) => a.kind === 'slice' && a.brk === brk && a.slice === slice);

function buildPads() {
  const grid = $('pad-grid');
  grid.replaceChildren();
  padEls.length = 0;
  buildRollStrip(); // (first: the roll pads add themselves to its buttons)
  renderBankTabs();
  const bases = bankBases();
  const order = mpcOrder();
  const els = [];
  for (let n = 0; n < 16; n++) {
    const a = actionOf(padBank, n);
    const note = noteOfPad(padBank, n, bases);
    const key = '1234QWERASDFZXCV'[order.indexOf(n)];
    const b = document.createElement('button');
    b.className = 'mpc-pad'; // (not 'pad': Chord Rhythm's window uses that class in Pad mode)
    let label = '—';
    let title = `Pad ${n + 1}: nothing on this bank`;
    if (a?.kind === 'slice') {
      const brk = breakAudio(a.brk);
      label = `${a.slice + 1}`;
      title = `Pad ${n + 1}: Break ${a.brk}, slice ${a.slice + 1}`;
      b.disabled = !brk.buffer || a.slice >= brk.points.length;
      b.classList.toggle('off', brk.off.includes(a.slice));
      if (a.brk === 2) b.classList.add('brk2');
    } else if (a?.kind === 'role') {
      label = ROLE[a.id].label;
      title = `Pad ${n + 1}: ${ROLE[a.id].title || ROLE[a.id].label}`;
      b.classList.add('roll', ROLE[a.id].rate ? 'rate' : 'mod');
      rollEls.set(a.id, [...(rollEls.get(a.id) || []), b]);
    } else if (a?.kind === 'sample') {
      const smp = trackSamples[a.n];
      label = `S${a.n}`;
      title = `Pad ${n + 1}: sample S${a.n}${smp ? ` (${smp.name})` : ' (empty)'}`;
      b.disabled = !smp?.buffer;
      b.classList.add('smp');
    } else if (a?.kind === 'control') {
      label = CONTROLS.find((c) => c.id === a.id).label;
      title = `Pad ${n + 1}: ${label}${a.id === 'erase' ? ' (hold)' : ''}`;
      b.classList.add('ctl');
    } else if (a?.kind === 'chord') {
      const c = padChordOf(a.i);
      label = c ? slotName(c.slot) : '—';
      title = c ? `Pad ${n + 1}: chord ${a.i + 1} of the progression, ${label}` : `Pad ${n + 1}: no chord ${a.i + 1} in the progression`;
      b.disabled = !c;
      b.classList.add('chd');
    } else b.disabled = true;
    b.innerHTML = `<span class="pad-n">${label}</span><span class="pad-key">${key}</span>`;
    b.title = note === null ? title : `${title} · MIDI note ${note}`;
    b.setAttribute('aria-label', title);
    if (a?.kind === 'role') holdButton(b, a.id, note, a.brk || 1);
    else if (a) {
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (rollLearn && note !== null) { learnRollNote(note); return; } // Learn: this pad's note
        b.setPointerCapture?.(e.pointerId);
        padDown(padBank, n, 110);
      });
      if (a.kind === 'control' || a.kind === 'chord') for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(type, () => padUp(padBank, n));
    }
    els[n] = b;
    padEls[n] = b;
  }
  for (const n of order) grid.append(els[n]); // pad 1 bottom-left, 16 top-right
  renderPadButtons();
  renderRollHeld();
}

/** The bank buttons (A–H) and what Set up banks is waiting for, or which note each bank starts on. */
function renderBankTabs() {
  const wrap = $('pad-banks');
  wrap.replaceChildren();
  PAD_BANKS.forEach((bank, k) => {
    const b = document.createElement('button');
    b.textContent = bank.id;
    b.title = `Bank ${bank.id}: ${bank.title}`;
    b.setAttribute('aria-pressed', String(k === padBank));
    b.classList.toggle('waiting', bankSetup === k);
    b.addEventListener('click', () => { padBank = k; buildPads(); });
    wrap.append(b);
  });
  const name = document.createElement('span');
  name.className = 'bank-name';
  name.textContent = PAD_BANKS[padBank].label;
  wrap.append(name);
  const bases = bankBases();
  $('pad-setup').textContent = bankSetup === null ? 'Set up banks' : 'Done';
  $('pad-setup').setAttribute('aria-pressed', String(bankSetup !== null));
  let status;
  if (bankSetup !== null) status = `Switch your controller to bank ${PAD_BANKS[bankSetup].id} and press its pad 1.`;
  else {
    status = PAD_BANKS.map((bank, k) => `${bank.id} ${Number.isInteger(bases[k]) ? rollNoteName(bases[k]) : '—'}`).join(' · ');
    // Banks whose notes overlap can't be told apart (a controller sending the same notes on every bank).
    const clash = [];
    for (let i = 0; i < 8; i++) {
      for (let j = i + 1; j < 8; j++) {
        if (Number.isInteger(bases[i]) && Number.isInteger(bases[j]) && Math.abs(bases[i] - bases[j]) < 16) clash.push(`${PAD_BANKS[i].id}/${PAD_BANKS[j].id}`);
      }
    }
    if (clash.length) status += ` · banks ${clash.join(', ')} share notes: the first one plays them`;
  }
  $('pad-setup-status').textContent = status;
}

/** Set up banks: the note just heard is pad 1 of the bank awaited; on to the next. */
function setBankNote(note) {
  const k = bankSetup;
  if (k === null) return;
  const bases = [...bankBases()];
  // The roll notes on bank A's pads move with it (any learnt elsewhere stay put).
  if (k === 0) settings.rollNotes = rebaseNotes(settings.rollNotes || {}, bases[0], note);
  bases[k] = note;
  settings.padBankNotes = bases;
  padBank = k;
  bankSetup = k + 1 < PAD_BANKS.length ? k + 1 : null;
  save();
  buildPads();
}

function renderPadButtons() {
  if (!recArm) renderRecButtons();
  $('pad-undo').disabled = !padUndo.length;
  $('pad-undo').textContent = padUndo.length ? `Undo (${padUndo.length})` : 'Undo';
  $('pads').classList.toggle('recording', padRec);
}

function openPads(open) {
  $('pads').hidden = !open;
  if (open) buildPads();
  else { padErasing = false; $('pad-erase').classList.remove('held'); rollReleaseAll(); rollLearn = null; rollLearnArmed = false; bankSetup = null; releasePadChord(); }
  renderPadButtons();
}

$('break-pads').addEventListener('click', () => openPads(true));
$('pad-close').addEventListener('click', () => openPads(false));
$('pads').addEventListener('pointerdown', (e) => { if (e.target === $('pads')) openPads(false); }); // tap outside
$('prog-rec').addEventListener('click', () => {
  if (recArm?.what === 'prog') cancelArm();
  else if (progRec?.mode === 'chords') stopProgRec();
  else { if (progRec) stopProgRec(); if (recArm) cancelArm(); armRec('prog', () => startProgRec('chords')); }
});
$('prog-tap').addEventListener('click', () => {
  if (recArm?.what === 'tap') cancelArm();
  else if (progRec?.mode === 'rhythm') stopProgRec();
  else { if (progRec) stopProgRec(); if (recArm) cancelArm(); armRec('tap', () => startProgRec('rhythm')); }
});
// The tap pads: on the press (pointerdown), for timing.
for (const [id, kind] of [['tap-next', 'next'], ['tap-again', 'again'], ['tap-rest', 'rest']]) {
  $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); rhythmTap(kind); });
  $(id).addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); rhythmTap(kind); } });
}
renderProgRec();
for (const id of ['pad-rec', 'break-rec']) $(id).addEventListener('click', () => {
  if (recArm?.what === 'pads') { cancelArm(); return; }
  if (padRec) { padRec = false; renderPadButtons(); return; }
  // Recording needs the break running: start it (and the transport) if needed.
  ensureAudio();
  if (!settings.breakOn) { settings.breakOn = true; renderBreakPanel(); save(); }
  armRec('pads', () => {
    padRec = true;
    if (!playing && settings.sync === 'internal') setPlaying(true);
    renderPadButtons();
  });
});
// Count-in: one setting, a menu beside each Rec.
const COUNT_SELECTS = ['pad-count', 'break-count', 'prog-count'];
for (const id of COUNT_SELECTS) {
  $(id).innerHTML = '<option value="0">No count-in</option><option value="1">Count-in 1 bar</option><option value="2">Count-in 2 bars</option><option value="4">Count-in 4 bars</option>';
  $(id).value = String(settings.recCountIn ?? 1);
  $(id).addEventListener('change', () => {
    settings.recCountIn = Number($(id).value);
    for (const other of COUNT_SELECTS) $(other).value = String(settings.recCountIn);
    save();
  });
}
// Erase: held (pointer, or the Delete/Backspace key) wipes rows as the playhead passes.
const eraseOn = (e) => { e?.preventDefault?.(); padErasing = true; $('pad-erase').classList.add('held'); };
const eraseOff = () => { padErasing = false; $('pad-erase').classList.remove('held'); renderPadButtons(); };
$('pad-erase').addEventListener('pointerdown', eraseOn);
for (const type of ['pointerup', 'pointerleave', 'pointercancel']) $('pad-erase').addEventListener(type, eraseOff);
$('pad-undo').addEventListener('click', () => {
  const last = padUndo.pop();
  if (last) writeBreakRow(last.idx, last.row, { b2: !!last.b2, track: last.track || 0 });
  renderPadButtons();
});
$('pad-setup').addEventListener('click', () => {
  bankSetup = bankSetup === null ? 0 : null;
  if (bankSetup === 0) padBank = 0;
  buildPads();
});
// Keys while the pads are open: MPC layout (1234 / QWER / ASDF / ZXCV) on the bank on show, Delete held = Erase.
window.addEventListener('keydown', (e) => {
  if ($('pads').hidden || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape') { openPads(false); return; }
  if (e.key === 'Delete' || e.key === 'Backspace') { if (!e.repeat) eraseOn(e); e.stopImmediatePropagation(); return; }
  const k = '1234qwerasdfzxcv'.indexOf(e.key.toLowerCase());
  if (k < 0) return;
  e.preventDefault();
  e.stopImmediatePropagation(); // not the main keyboard's notes
  if (e.repeat) return;
  const n = mpcOrder()[k];
  const note = noteOfPad(padBank, n, bankBases());
  if (rollLearn && note !== null) learnRollNote(note);
  else padDown(padBank, n, 110);
}, true);
window.addEventListener('keyup', (e) => {
  if ($('pads').hidden) return;
  if (e.key === 'Delete' || e.key === 'Backspace') { eraseOff(); return; }
  const k = '1234qwerasdfzxcv'.indexOf(e.key.toLowerCase());
  if (k >= 0) padUp(padBank, mpcOrder()[k]);
}, true);
// Losing focus (another window) lets go of everything held: keys up never arrive.
window.addEventListener('blur', () => { rollReleaseAll(); if (!settings.padThrough) releasePadChord(); });
$('roll-pads').addEventListener('click', () => { settings.rollPads = !settings.rollPads; rollReleaseAll(); save(); buildPads(); });
$('roll-learn').addEventListener('click', () => {
  if (rollLearn || rollLearnArmed) { rollLearn = null; rollLearnArmed = false; } else rollLearnArmed = true;
  buildPads();
});
$('roll-reset').addEventListener('click', () => {
  // Back on bank A's pads 9–16, wherever bank A starts.
  settings.rollNotes = rebaseNotes({ ...DEFAULT_ROLL_NOTES }, 36, bankBases()[0] ?? 36);
  rollLearn = null;
  rollLearnArmed = false;
  save();
  buildPads();
});
// ● Take: the break's sound (pads, live rolls and all) recorded into the Recorder's take.
$('pad-through').checked = !!settings.padThrough;
$('pad-through').addEventListener('change', () => { settings.padThrough = $('pad-through').checked; save(); });
$('pad-take-bars').value = String(settings.padTakeBars ?? 4);
$('pad-take-bars').addEventListener('change', () => { settings.padTakeBars = Number($('pad-take-bars').value); save(); });
$('pad-take').addEventListener('click', () => {
  if (rec && !rec.sing) { finishRecording(); return; }
  if (rec) return; // singing
  startRecording({ kind: 'break', bars: Number($('pad-take-bars').value) || 0 });
});
$('pad-take-show').addEventListener('click', () => { openPads(false); $('rec-panel').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
// The pattern playing a slice lights its pad too.
function showPadPlaying(slice) { if (slice !== null && slice !== undefined) flashSlice(editBreak, slice); }

/**
 * A synthesized demo break so the slicer works before you load your own:
 * two bars of a funky kick/snare/hat groove with ghost notes, at 165 BPM.
 */
async function renderDemoBreak() {
  const bpm = 165;
  const step = 60 / bpm / 4;
  const ctxOff = new OfflineAudioContext(1, Math.ceil(44100 * step * 32) + 2205, 44100);
  const kit = new DrumSynth(ctxOff, ctxOff.destination);
  const parts = {
    bdLinn: 'X.....x..X......X.x.......X.....',
    sdLinn: '....X..x.x..X..x....X..x.x.xX...',
    chLinn: 'x.x.x.x.x.x.x.x.x.x.x.x.x.x.x...',
    ohLinn: '..............x...............x.',
  };
  for (const [id, row] of Object.entries(parts)) {
    [...row].forEach((c, i) => {
      if (c !== '.') kit.play(id, i * step + 0.002, c === 'X' ? 1 : id === 'sdLinn' ? 0.35 : 0.6);
    });
  }
  const rendered = await ctxOff.startRendering();
  const n = Math.round(44100 * step * 32); // exactly two bars
  const out = new AudioBuffer({ length: n, numberOfChannels: 1, sampleRate: 44100 });
  out.copyToChannel(rendered.getChannelData(0).subarray(0, n), 0);
  return out;
}

let breakSource = null; // the whole loaded file; breakBuffer is the trimmed part of it
let breakEntry = null; // …and as it's stored: {name, data (the file's bytes; null for the demo)}

/** Use a newly loaded break. `keepTrim`: a stored break restored with its saved trim. */
function setBreak(buffer, name, { keepTrim = false } = {}) {
  breakSource = buffer;
  breakName = name;
  if (!keepTrim) settings.breakTrim = { start: 0, end: 1 };
  applyBreakTrim();
  auditionFollow(); // (auditioning: now this one)
}

/** Cut the trimmed part out of the loaded file (with tiny fades) and slice that. */
function applyBreakTrim() {
  if (!breakSource) return;
  const trim = settings.breakTrim || { start: 0, end: 1 };
  if (trim.start <= 0 && trim.end >= 1) {
    breakBuffer = breakSource;
  } else {
    const [from, to] = trimSamples(breakSource.length, breakSource.sampleRate, trim.start, trim.end);
    const out = new AudioBuffer({ length: to - from, numberOfChannels: breakSource.numberOfChannels, sampleRate: breakSource.sampleRate });
    for (let c = 0; c < breakSource.numberOfChannels; c++) {
      const data = breakSource.getChannelData(c).slice(from, to);
      fadeEdges(data, Math.round(breakSource.sampleRate * 0.003));
      out.copyToChannel(data, c);
    }
    breakBuffer = out;
  }
  breakPlayer?.setBuffer(breakBuffer);
  computeBreakPoints();
  renderTrim();
}

// ---- trim controls: Start/End sliders over an overview of the whole file, and a
// close-up around one edge for fine work.
let trimTimer = null;
let trimEdge = 'start'; // the edge the zoom shows (and the nudge buttons move)
const TRIM_ZOOM = 0.2; // seconds either side of the edge in the close-up
// What the trim edits: the break, or the sample slot chosen in Samples (a second break, say).
let trimTarget = 'break';
const trimSlot = () => Number($('track-slot').value) || 1;
const trimSource = () => (trimTarget === 'break' ? breakSource : trackSamples[trimSlot()]?.source || null);
const trimGet = () => (trimTarget === 'break' ? settings.breakTrim || { start: 0, end: 1 } : { start: 0, end: 1, ...(settings.trackSlicing[trimSlot()]?.trim || {}) });
function trimSet(t) {
  if (trimTarget === 'break') settings.breakTrim = t;
  else settings.trackSlicing[trimSlot()] = { ...slicingOf(trimSlot()), trim: t };
}
/** Slider steps: one per millisecond of the file. */
const trimSteps = () => Math.max(1000, Math.round((trimSource()?.duration || 1) * 1000));
function renderTrim() {
  const t = trimGet();
  const steps = trimSteps();
  for (const id of ['break-trim-start', 'break-trim-end']) $(id).max = String(steps);
  $('break-trim-start').value = String(Math.round(t.start * steps));
  $('break-trim-end').value = String(Math.round(t.end * steps));
  const dur = trimSource() ? trimSource().duration : 0;
  $('break-trim-start-val').textContent = `${(t.start * dur).toFixed(3)} s`;
  $('break-trim-end-val').textContent = `${(t.end * dur).toFixed(3)} s`;
  $('break-trim-reset').disabled = t.start <= 0 && t.end >= 1;
  $('trim-zoom-edge').querySelectorAll('button').forEach((b) => {
    const on = b.dataset.edge === trimEdge;
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-checked', String(on));
  });
  $('trim-zoom-at').textContent = trimSource() ? `${trimEdge === 'start' ? 'Start' : 'End'} at ${(t[trimEdge] * dur).toFixed(3)} s` : '';
  $('trim-target').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.target === trimTarget)));
  const sampleBtn = $('trim-target').querySelector('[data-target="sample"]');
  sampleBtn.textContent = `Sample S${trimSlot()}`;
  sampleBtn.disabled = !trackSamples[trimSlot()];
    // Folded: the button says what the trim is.
  const open = settings.breakTrimOpen !== false;
  const btn = $('break-trim-toggle');
  btn.setAttribute('aria-expanded', String(open));
  const whole = t.start <= 0 && t.end >= 1;
  const what = trimTarget === 'break' ? '' : ` S${trimSlot()}`;
  btn.textContent = open ? `Trim${what}` : `Trim${what}: ${whole ? 'whole file' : `${(t.start * dur).toFixed(3)} to ${(t.end * dur).toFixed(3)} s`}`;
  $('break-trim-body').hidden = !open;
  auditionFollow();
  if (!open) return; // nothing to draw
  drawTrimOverview();
  drawTrimZoom();
}

// ---- Audition: the trimmed part, in time, while you trim. It plays as the tracker would play it
// whole: fitted to the tempo (Fit, Break is / Loop is, Pitch), from the top every Break-is bars,
// on the bar lines. While the transport plays it lines up with its bars (starting on the next bar
// at the place in the loop that bar is); stopped, it keeps its own bars at the tempo. A change to
// the trim is heard from the next bar line, at the same place in the loop.
var audition = null; // {out, voice, timer, nextBar, barIndex, dirty} (a var: renderTrim may run before this line has)
function auditionLoop() {
  const buf = trimSource();
  if (!buf) return null;
  const t = trimGet();
  const from = t.start * buf.duration;
  const len = Math.max(0.002, (t.end - t.start) * buf.duration);
  const c = trimTarget === 'break'
    ? { bars: settings.breakBars, pitch: settings.breakPitch, fit: settings.breakFit }
    : slicingOf(trimSlot());
  const bars = Math.max(1, Number(c.bars) || 1);
  return { buf, from, len, bars, rate: fitRate(len, bars, currentBpm(), c.pitch, c.fit) };
}
/** A bar line at `time` (the `barIndex`th): from the top every loop, or at its place after a change. */
function auditionBar(time, barIndex) {
  const a = audition;
  if (!a) return;
  const L = auditionLoop();
  if (!L) return;
  const phase = ((barIndex % L.bars) + L.bars) % L.bars;
  if (a.voice && !a.dirty && phase) return; // carrying on
  a.dirty = false;
  const offset = (phase / L.bars) * L.bars * (240 / currentBpm()) * L.rate; // into the trimmed part, in its own seconds
  if (a.voice) {
    const v = a.voice;
    v.gain.gain.setValueAtTime(1, time);
    v.gain.gain.linearRampToValueAtTime(0, time + 0.004);
    try { v.src.stop(time + 0.005); } catch { /* gone */ }
    a.voice = null;
  }
  if (offset >= L.len - 0.002) return; // (already past its end: silence until the top)
  const src = ctx.createBufferSource();
  src.buffer = L.buf;
  src.playbackRate.value = L.rate;
  const gain = ctx.createGain();
  const left = (L.len - offset) / L.rate; // how long it sounds
  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(1, time + 0.003);
  gain.gain.setValueAtTime(1, time + Math.max(0.003, left - 0.003));
  gain.gain.linearRampToValueAtTime(0, time + left);
  src.connect(gain).connect(a.out);
  src.start(time, L.from + offset, L.len - offset);
  a.voice = { src, gain };
  src.onended = () => { if (audition?.voice?.src === src) audition.voice = null; };
}
/** From the clock: each bar line, while the transport plays. */
function auditionPulse(time, pulse) {
  if (!audition || pulse % (PPQN * 4)) return;
  auditionBar(time, pulse / (PPQN * 4));
  audition.nextBar = null; // (its own bars start afresh when the transport stops)
}
/** Stopped: its own bars, at the tempo. */
function auditionTick() {
  const a = audition;
  if (!a || playing) return;
  const barSec = 240 / currentBpm();
  const now = ctx.currentTime;
  if (a.nextBar == null || a.nextBar < now) { a.nextBar = now + 0.05; a.barIndex = 0; a.dirty = true; }
  while (a.nextBar < now + 0.15) {
    auditionBar(a.nextBar, a.barIndex);
    a.barIndex += 1;
    a.nextBar += barSec;
  }
}
function stopAudition() {
  if (!audition) return;
  const { out, timer } = audition;
  clearInterval(timer);
  audition = null;
  out.gain.setTargetAtTime(0, ctx.currentTime, 0.01);
  setTimeout(() => out.disconnect(), 200);
  $('trim-audition').setAttribute('aria-pressed', 'false');
  $('trim-audition').textContent = '▶ Audition';
}
/** The trim changed (or what it trims): heard from the next bar line. */
function auditionFollow() {
  if (!audition) return;
  if (!trimSource()) { stopAudition(); return; }
  audition.dirty = true;
}
$('trim-audition').addEventListener('click', () => {
  if (audition) { stopAudition(); return; }
  if (!trimSource()) return;
  ensureAudio();
  const out = ctx.createGain();
  out.connect(synth.master);
  audition = { out, voice: null, nextBar: null, barIndex: 0, dirty: true, timer: 0 };
  audition.timer = setInterval(auditionTick, 25);
  auditionTick();
  $('trim-audition').setAttribute('aria-pressed', 'true');
  $('trim-audition').textContent = '■ Stop';
});
$('break-trim-toggle').addEventListener('click', () => {
  settings.breakTrimOpen = settings.breakTrimOpen === false;
  renderTrim();
  save();
});

/** The close-up: ±0.2 s of the file around the chosen edge, at full detail. */
function drawTrimZoom() {
  const canvas = $('break-trim-zoom');
  if (!canvas.clientWidth) return;
  const dpr = window.devicePixelRatio || 1;
  const w = Math.min(canvas.closest('.break-trim').clientWidth || 0, canvas.clientWidth || Infinity);
  const h = canvas.clientHeight || 52;
  if (canvas.width !== w * dpr || canvas.height !== h * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const css = getComputedStyle(canvas);
  const ink = css.getPropertyValue('--ink').trim() || '#000';
  const mod = css.getPropertyValue('--mod').trim() || ink;
  g.fillStyle = css.getPropertyValue('--field').trim() || '#fff';
  g.fillRect(0, 0, w, h);
  if (!trimSource()) return;
  const t = trimGet();
  const data = trimSource().getChannelData(0);
  const rate = trimSource().sampleRate;
  const centre = t[trimEdge] * data.length;
  const half = TRIM_ZOOM * rate;
  const from = centre - half;
  const per = (2 * half) / w; // samples per pixel
  const mid = h / 2;
  const max = trimPeaks.max || 1;
  const keepFrom = t.start * data.length;
  const keepTo = t.end * data.length;
  for (let x = 0; x < w; x++) {
    const a = Math.floor(from + x * per);
    const b = Math.floor(from + (x + 1) * per);
    if (b <= 0 || a >= data.length) continue;
    let lo = 0;
    let hi = 0;
    for (let i = Math.max(0, a); i < Math.min(data.length, Math.max(b, a + 1)); i++) { const v = data[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
    g.globalAlpha = a >= keepFrom && a <= keepTo ? 1 : 0.25; // the cut-off part faint
    g.fillStyle = ink;
    g.fillRect(x, mid - (hi / max) * (mid - 3), 1, Math.max(1, ((hi - lo) / max) * (mid - 3)));
  }
  g.globalAlpha = 1;
  g.fillStyle = mod;
  g.fillRect(Math.round(w / 2) - 1, 0, 2, h); // the edge
  // Ticks every 50 ms.
  g.globalAlpha = 0.5;
  g.fillStyle = ink;
  for (let ms = -200; ms <= 200; ms += 50) {
    if (!ms) continue;
    const x = Math.round(w / 2 + (ms / 1000) * rate / per);
    g.fillRect(x, h - 5, 1, 5);
  }
  g.globalAlpha = 1;
}

let trimPeaks = { buffer: null, cols: 0, pk: null, max: 1 };
function drawTrimOverview() {
  const canvas = $('break-trim-view');
  if (!canvas.clientWidth) return;
  const dpr = window.devicePixelRatio || 1;
  // Size from the space around the canvas, never from the canvas itself (which could feed back).
  const w = Math.min(canvas.closest('.break-trim').clientWidth || 0, canvas.clientWidth || Infinity);
  const h = canvas.clientHeight || 28;
  if (canvas.width !== w * dpr || canvas.height !== h * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const css = getComputedStyle(canvas);
  const ink = css.getPropertyValue('--ink').trim() || '#000';
  const mod = css.getPropertyValue('--mod').trim() || ink;
  g.fillStyle = css.getPropertyValue('--field').trim() || '#fff';
  g.fillRect(0, 0, w, h);
  if (!trimSource()) return;
  const cols = Math.floor(w);
  if (trimPeaks.buffer !== trimSource() || trimPeaks.cols !== cols) {
    const pk = peaks(trimSource().getChannelData(0), cols);
    let m = 0.001;
    for (const [lo, hi] of pk) m = Math.max(m, -lo, hi);
    trimPeaks = { buffer: trimSource(), cols, pk, max: m };
  }
  const t = trimGet();
  const x0 = t.start * w;
  const x1 = t.end * w;
  const mid = h / 2;
  for (let x = 0; x < cols; x++) {
    const [lo, hi] = trimPeaks.pk[x];
    g.globalAlpha = x >= x0 && x <= x1 ? 1 : 0.25; // the cut-off parts are faint
    g.fillStyle = ink;
    g.fillRect(x, mid - (hi / trimPeaks.max) * (mid - 2), 1, Math.max(1, ((hi - lo) / trimPeaks.max) * (mid - 2)));
  }
  g.globalAlpha = 1;
  g.fillStyle = mod;
  g.fillRect(Math.round(x0), 0, 2, h);
  g.fillRect(Math.round(x1) - 2, 0, 2, h);
}

/** Set the trim from the controls; the cut itself is debounced while dragging. */
function setTrim(start, end) {
  const s = Math.min(Math.max(0, start), 1);
  const e = Math.min(Math.max(0, end), 1);
  const t = s <= e ? { start: s, end: e } : { start: e, end: s };
  if (t.end - t.start < 0.002) t.end = Math.min(1, t.start + 0.002);
  trimSet(t);
  renderTrim();
  clearTimeout(trimTimer);
  const target = trimTarget;
  const slot = trimSlot();
  trimTimer = setTimeout(() => { if (target === 'break') applyBreakTrim(); else applySampleTrim(slot); save(); }, 120);
}
$('break-trim-start').addEventListener('input', () => {
  trimEdge = 'start';
  setTrim(Number($('break-trim-start').value) / trimSteps(), trimGet().end);
});
$('break-trim-end').addEventListener('input', () => {
  trimEdge = 'end';
  setTrim(trimGet().start, Number($('break-trim-end').value) / trimSteps());
});

/** Move one edge to `pos` (a fraction of the file). */
const moveEdge = (edge, pos) => setTrim(edge === 'start' ? pos : trimGet().start, edge === 'end' ? pos : trimGet().end);

/**
 * Scrubbing: the edge follows the finger's movement, not its position, and the further the
 * finger slides up or down away from the strip, the slower (like scrubbing on an iPhone):
 * full speed on it, half at ~50 px away, a quarter at ~100, an eighth from ~150. Shift
 * gives a tenth on a computer.
 */
function scrubber(view, { span, pickEdge }) {
  let drag = null;
  view.addEventListener('pointerdown', (e) => {
    if (!trimSource()) return;
    const r = view.getBoundingClientRect();
    const edge = pickEdge((e.clientX - r.left) / r.width);
    trimEdge = edge;
    drag = { edge, x: e.clientX, pos: trimGet()[edge] };
    view.setPointerCapture(e.pointerId);
    renderTrim();
  });
  view.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const r = view.getBoundingClientRect();
    const away = Math.max(0, e.clientY < r.top ? r.top - e.clientY : e.clientY - r.bottom);
    const fine = (e.shiftKey ? 0.1 : 1) / Math.pow(2, Math.min(3, Math.floor(away / 50)));
    // Each pixel of movement: the strip's span over its width, slowed by `fine`.
    const pos = drag.pos + ((e.clientX - drag.x) / r.width) * span() * fine;
    // Re-anchor so a change of speed doesn't jump.
    drag.x = e.clientX;
    drag.pos = Math.min(1, Math.max(0, pos));
    moveEdge(drag.edge, drag.pos);
  });
  const up = () => { drag = null; };
  view.addEventListener('pointerup', up);
  view.addEventListener('pointercancel', up);
}
// The overview: the whole file; drags the nearer edge.
scrubber($('break-trim-view'), {
  span: () => 1,
  pickEdge: (x) => (Math.abs(x - trimGet().start) <= Math.abs(x - trimGet().end) ? 'start' : 'end'),
});
// The close-up: ±0.2 s across its width, so the same drag is far finer.
scrubber($('break-trim-zoom'), {
  span: () => (trimSource() ? (2 * TRIM_ZOOM) / trimSource().duration : 0),
  pickEdge: () => trimEdge,
});
$('trim-zoom-edge').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { trimEdge = b.dataset.edge; renderTrim(); }));
// Nudge: 1 ms a tap; held, it keeps going (faster after a moment).
for (const [id, dir] of [['trim-nudge-back', -1], ['trim-nudge-fwd', 1]]) {
  const btn = $(id);
  let timer = null;
  let count = 0;
  const nudge = () => {
    if (!trimSource()) return;
    const ms = count++ > 15 ? 5 : 1;
    moveEdge(trimEdge, Math.min(1, Math.max(0, trimGet()[trimEdge] + (dir * ms) / 1000 / trimSource().duration)));
  };
  const stop = () => { clearInterval(timer); timer = null; };
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); count = 0; nudge(); stop(); timer = setInterval(nudge, 70); });
  for (const type of ['pointerup', 'pointerleave', 'pointercancel']) btn.addEventListener(type, stop);
  btn.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); count = 0; nudge(); } });
}
$('break-trim-reset').addEventListener('click', () => setTrim(0, 1));
$('trim-target').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
  trimTarget = b.dataset.target === 'sample' && trackSamples[trimSlot()] ? 'sample' : 'break';
  renderTrim();
}));

// The tracker's steps fold away (the pattern plays on; the waveform still shows the slice).
function renderBreakStepsFold() {
  const open = settings.breakStepsOpen !== false;
  $('break-rows').hidden = !open;
  const btn = $('break-steps-toggle');
  btn.setAttribute('aria-expanded', String(open));
  btn.textContent = `Steps (${settings.breakSteps})${open ? '' : ': hidden'}`;
}
$('break-steps-toggle').addEventListener('click', () => {
  settings.breakStepsOpen = settings.breakStepsOpen === false;
  renderBreakStepsFold();
  save();
});
renderBreakStepsFold();

function updateBreakStatus(message = '') {
  if (message) { $('break-status').textContent = message; return; }
  if (!breakBuffer) { $('break-status').textContent = editBreak === 2 ? 'Break 2: none yet. Load break…, Folder… (pick one) or Demo break.' : 'Loading…'; return; }
  const orig = Math.round((settings.breakBars * 4 * 60) / breakBuffer.duration);
  const hits = settings.breakSliceMode === 'transient' ? ` · ${sliceCount()} hits found` : '';
  $('break-status').textContent = `${editBreak === 2 ? 'Break 2: ' : ''}${breakName} · ${breakBuffer.duration.toFixed(2)} s · ${settings.breakBars} bar${settings.breakBars > 1 ? 's' : ''} ≈ ${orig} BPM as recorded${hits}`;
}

/**
 * Load a break. `path`: it's from your folder (its settings are remembered by that path and
 * come back with it). `restore`: reloading the break that was playing (the pattern stays).
 */
async function loadBreakFile(file, { path = '', restore = false } = {}) {
  if (!file) return;
  if (!restore) ensureAudio();
  const data = await file.arrayBuffer();
  let buffer;
  try {
    buffer = await decodeAudioFile(data, ctx);
  } catch {
    updateBreakStatus(`Couldn't read ${file.name}: this browser can't decode that format (WAV, AIFF, MP3, M4A, FLAC and Ogg all work).`);
    return;
  }
  if (!restore) rememberBreakSettings(); // the one we're leaving
  settings.breakLibLast = path;
  const mem = path && settings.breakLibSettings?.[path]?.break;
  if (mem && !restore) applyBreakFileSettings(mem);
  if (!restore && editBreak === 1) settings.breakPatternAuto = true; // a new break starts in order
  setBreak(buffer, file.name, { keepTrim: restore || !!mem });
  breakEntry = { name: file.name, data };
  if (!restore && editBreak === 2) fillB2InOrderIfEmpty();
  if (path) $('break-lib').value = String(Math.max(0, breakLib.findIndex((b) => b.path === path)));
  save();
  try { await saveBreak({ name: file.name, data }, editBreak === 2 ? 'break2' : 'break'); } catch { /* storage unavailable: kept for this visit */ }
}

// ---------------------------------------------------------------- Recorder
// Takes from this app's output, a microphone/input, or another tab/the system. The audio
// thread hands over raw blocks with their start frame (recorder.js); the take is cut to
// exact times: free (from the press to Stop) or bar-synced (from a bar line, N bars long).
let recWorkletReady = null;
let rec = null; // the recording in progress
let take = null; // {chans, sampleRate, name, bars} — the last finished take
const REC_MAX_SECONDS = 10 * 60; // (a whole song: about 230 MB of memory while it's recorded)

function recStatus(text, error = false) {
  for (const id of ['rec-status', 'pad-take-status']) { // (the pads show it too: a ● Take)
    $(id).textContent = text;
    $(id).classList.toggle('error', error);
  }
}

/** The microphone (or chosen input), as cleanly as the browser allows. */
async function openMic(clean) {
  if (!navigator.mediaDevices?.getUserMedia) {
    const e = new Error('This browser can\'t record from a microphone on this page.');
    e.name = 'Unsupported';
    throw e;
  }
  setAudioSession('play-and-record');
  const id = $('rec-device').value;
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: id ? { ...clean, deviceId: { exact: id } } : clean });
  } catch (e) {
    if (e.name === 'NotAllowedError' || e.name === 'SecurityError') throw e;
    // Some browsers balk at the details (an exact input, stereo, processing off): the plainest request.
    return navigator.mediaDevices.getUserMedia({ audio: true });
  }
}

/** What went wrong opening the microphone, and what to do about it. */
function micProblem(e) {
  switch (e?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'The microphone isn\'t allowed for this page. On an iPhone: tap aA in the address bar, then Website Settings, '
        + 'Microphone, Allow (or Settings, Apps, Safari, Microphone). On a computer: the camera/microphone icon in the address bar. Then try again.';
    case 'NotFoundError': return 'No microphone was found.';
    case 'NotReadableError':
    case 'AbortError': return 'The microphone is busy: another app (or a call) may be using it. Close that and try again.';
    case 'OverconstrainedError': return 'That input isn\'t available: choose Default in Input.';
    case 'Unsupported': return e.message;
    default: return `Couldn't open the microphone (${e?.name || 'error'}${e?.message ? `: ${e.message}` : ''}).`;
  }
}

async function recSourceNode(kind, { echo = false } = {}) {
  if (kind === 'break') {
    // The breakbeat, after its Level (both breaks, the sample tracks, the pads and live rolls), and
    // the chords' synths (the chord pads).
    const tap = ctx.createGain();
    const from = [faders.break, ...chordSynsHome().map((m) => faders[`s${m}`])].filter(Boolean);
    for (const f of from) f.connect(tap);
    return { node: tap, stop: () => { for (const f of from) { try { f.disconnect(tap); } catch { /* gone */ } } } };
  }
  if (kind === 'app') {
    // Everything the app plays: the mix (after its compressor), or every separate pair.
    const tap = ctx.createGain();
    synth.final.connect(tap);
    if (outRouter) for (const g of outRouter.gains.values()) g.connect(tap);
    return { node: tap, stop: () => { try { synth.final.disconnect(tap); } catch { /* gone */ } if (outRouter) for (const g of outRouter.gains.values()) { try { g.disconnect(tap); } catch { /* gone */ } } } };
  }
  // As it is, normally; for singing, echo cancelling on, so the click (and the music) coming out of the speakers is taken out again.
  const clean = { echoCancellation: echo, noiseSuppression: false, autoGainControl: false, channelCount: echo ? 1 : 2 };
  let stream;
  if (kind === 'mic') {
    stream = await openMic(clean);
    listRecInputs(); // names show once allowed
  } else {
    // Screen sharing is the only way a page can hear another tab or the system; the video is dropped.
    stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: clean, systemAudio: 'include' });
    stream.getVideoTracks().forEach((t) => t.stop());
    if (!stream.getAudioTracks().length) throw new Error('noaudio');
  }
  const src = ctx.createMediaStreamSource(new MediaStream(stream.getAudioTracks()));
  return { node: src, stream, stop: () => stream.getTracks().forEach((t) => t.stop()) };
}

/**
 * Start a take. `sing`: a sung line (see Sing a line): from the microphone with echo cancelling,
 * after a bar's count-in, with a click on every beat, analysed into notes at the end.
 */
async function startRecording({ sing = null, kind: as = null, bars: forBars = null } = {}) {
  ensureAudio();
  if (!ctx.audioWorklet) { (sing ? singStatus : recStatus)('Recording needs a browser with AudioWorklet (Chrome, Edge, Safari, Firefox).', true); return; }
  recWorkletReady ??= ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([RECORDER_WORKLET], { type: 'text/javascript' })));
  const kind = sing ? 'mic' : as || $('rec-source').value;
  const bars = sing ? sing.bars : forBars ?? (Number($('rec-length').value) || 0);
  let source;
  try {
    // The microphone (or sharing) first, straight from the tap: browsers are stricter when it's asked later.
    source = await recSourceNode(kind, { echo: !!sing });
    await recWorkletReady;
  } catch (e) {
    source?.stop();
    if (kind === 'mic' && !mic) setAudioSession('playback');
    recStatus(e.message === 'noaudio'
      ? 'Nothing to record: tick "Share audio" (or "Share system audio") in the browser\'s sharing window.'
      : kind === 'mic' ? micProblem(e) : `Sharing was cancelled (or this browser can't share audio)${e?.name && e.name !== 'NotAllowedError' ? ` (${e.name})` : ''}.`, true);
    return;
  }
  const node = new AudioWorkletNode(ctx, 'take-recorder', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit' });
  const mute = ctx.createGain();
  mute.gain.value = 0; // (connected so the audio thread keeps pulling it; heard nowhere)
  source.node.connect(node).connect(mute).connect(ctx.destination);
  // An input arrives late by its latency: a bar-synced take from one is shifted to match.
  const track = source.stream?.getAudioTracks()[0];
  const late = kind === 'app' ? 0 : (track?.getSettings?.().latency || 0) + (ctx.outputLatency || 0) + (ctx.baseLatency || 0);
  if (kind === 'app' && !sing && settings.recBuffer !== false) { printing = true; applyLookahead(); }
  rec = { kind, bars, source, node, mute, blocks: [], late, peak: 0, began: ctx.currentTime, start: null, end: null, sing, countIn: sing ? Math.max(0, Math.min(4, Math.round(sing.countIn ?? 1))) : kind === 'break' ? settings.recCountIn || 0 : 0, click: !!sing?.click };
  rec.countBars = rec.countIn;
  node.port.onmessage = (e) => {
    if (!rec) return;
    rec.blocks.push(e.data);
    rec.peak = Math.max(rec.peak * 0.85, peakOf(e.data.ch));
    // Keep memory in check: blocks from before a bar-synced start aren't needed.
    if (rec.start === null && rec.bars && rec.blocks.length > 64) rec.blocks.shift();
  };
  const goBtn = sing ? $('sing-go') : $('rec-go');
  goBtn.setAttribute('aria-pressed', 'true');
  goBtn.textContent = '■ Stop';
  if (!sing) { $('pad-take').setAttribute('aria-pressed', 'true'); $('pad-take').textContent = '■ Stop take'; }
  if (bars || rec.countIn) {
    rec.armed = true;
    if (!playing && settings.sync === 'internal') setPlaying(true);
    if (sing) singStatus(sing.calibrate ? 'Count-in… then clap on every click for two bars.' : rec.countIn ? `Count-in from the next bar line, then sing ${bars} bar${bars > 1 ? 's' : ''}.` : `Sing ${bars} bar${bars > 1 ? 's' : ''} from the next bar line.`);
    else recStatus(`${rec.countIn ? `Count-in (${rec.countIn} bar${rec.countIn > 1 ? 's' : ''}), then recording` : 'Recording'} ${bars ? `${bars} bar${bars > 1 ? 's' : ''}` : 'until Stop'} from the next bar line…`);
  } else {
    rec.start = ctx.currentTime;
    recStatus('Recording… press Stop when done.');
  }
  requestAnimationFrame(recTick);
}

/** The clock: a bar-synced take starts on a bar line and ends exactly `bars` later. */
function recPulse(time, pulse, pulseDuration) {
  if (!rec) return;
  // Singing: a click on every beat of the count-in (even with Click off), and through the take with it on.
  const counting = (rec.sing || rec.countBars > 0) && rec.armed;
  if (pulse % PPQN === 0 && (counting || (rec.click && rec.clickEnd && time < rec.clickEnd - 1e-3))) playClick(time, pulse % (PPQN * 4) === 0);
  if (!rec.armed || pulse % (PPQN * 4)) return;
  if (rec.countIn > 0) {
    // The count-in's bars: counted out on screen, beat by beat (recTick).
    if (rec.countFrom == null) { rec.countFrom = time; rec.countBeat = PPQN * pulseDuration; }
    rec.countIn -= 1;
    return;
  }
  rec.countFrom = null;
  rec.armed = false;
  rec.start = time + rec.late;
  rec.end = rec.bars ? rec.start + rec.bars * PPQN * 4 * pulseDuration : null; // (Free, after a count-in: until Stop)
  rec.secPerBeat = PPQN * pulseDuration;
  rec.clickEnd = rec.bars ? time + rec.bars * PPQN * 4 * pulseDuration : null;
  // Singing arrives late by its Timing (or, calibrating, by up to most of a beat): keep listening that long after.
  if (rec.sing) rec.end += rec.sing.calibrate ? 0.9 * rec.secPerBeat : Math.max(0, settings.singLatency || 0) / 1000;
}

/** The click (straight to the speakers: not in the mix, nor in recordings of it). */
function playClick(time, accent) {
  const o = ctx.createOscillator();
  o.frequency.value = accent ? 1760 : 1320;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, time);
  g.gain.linearRampToValueAtTime(accent ? 0.32 : 0.2, time + 0.001);
  g.gain.exponentialRampToValueAtTime(0.0005, time + 0.035);
  o.connect(g).connect(ctx.destination);
  o.start(time);
  o.stop(time + 0.05);
}

function recTick() {
  if (!rec) return;
  const fill = Math.min(1, Math.max(0, (20 * Math.log10(Math.max(rec.peak, 1e-5)) + 60) / 60));
  $('rec-meter-fill').style.width = `${fill * 100}%`;
  const now = ctx.currentTime;
  if (rec.sing && rec.armed && rec.countFrom != null && now >= rec.countFrom) {
    // The count-in, beat by beat: "1 2 3 4" (the bar, if more than one), then "Sing!" on the downbeat.
    const beat = Math.floor((now - rec.countFrom) / rec.countBeat + 1e-3);
    const bar = Math.floor(beat / 4) + 1;
    const total = rec.countBars * 4;
    if (beat < total && beat !== rec.shownBeat) {
      rec.shownBeat = beat;
      const word = rec.sing.calibrate ? 'Clap' : 'Sing';
      singStatus(`${rec.countBars > 1 ? `Bar ${bar} of ${rec.countBars}: ` : ''}${'1 2 3 4'.split(' ').slice(0, beat % 4 + 1).join(' · ')}${total - beat <= 4 ? `  (${word} in ${total - beat})` : ''}`);
      $('sing-status').classList.add('counting');
    }
  } else $('sing-status').classList.remove('counting');
  if (rec.start !== null && now >= rec.start) {
    const secs = now - rec.start;
    (rec.sing ? singStatus : recStatus)(rec.end ? `Recording… bar ${Math.min(rec.bars, Math.floor(secs / ((rec.end - rec.start) / rec.bars)) + 1)} of ${rec.bars}` : `Recording… ${Math.floor(secs / 60)}:${(secs % 60).toFixed(1).padStart(4, '0')} (stops by itself at ${REC_MAX_SECONDS / 60} minutes)`);
  }
  // Done: a bar-synced take once its end (and a little after, for the last block) has passed.
  if ((rec.end && now > rec.end + 0.15) || now - rec.began > REC_MAX_SECONDS) { finishRecording(); return; }
  requestAnimationFrame(recTick);
}

function finishRecording(cancel = false) {
  if (!rec) return;
  const r = rec;
  rec = null;
  if (printing) { printing = false; applyLookahead(); }
  $('sing-status').classList.remove('counting');
  try { r.node.port.onmessage = null; r.node.disconnect(); r.mute.disconnect(); } catch { /* gone */ }
  r.source.stop();
  if (r.kind === 'mic' && !mic) setAudioSession('playback'); // back to a playback session (survives the screen locking)
  $('rec-go').setAttribute('aria-pressed', 'false');
  $('rec-go').textContent = '● Record';
  $('pad-take').setAttribute('aria-pressed', 'false');
  $('pad-take').textContent = '● Take';
  $('sing-go').setAttribute('aria-pressed', 'false');
  $('sing-go').textContent = '● Sing';
  $('rec-meter-fill').style.width = '0';
  if (cancel || r.start === null) { (r.sing ? singStatus : recStatus)(r.start === null ? 'Stopped before it started.' : ''); return; }
  const sr = ctx.sampleRate;
  const endTime = r.end ?? ctx.currentTime;
  let chans = framesBetween(r.blocks, Math.round(r.start * sr), Math.round(endTime * sr));
  if (r.sing) { singFinished(r, chans, sr, endTime); return; }
  if (!r.end && $('rec-trim').checked) {
    const [a, z] = soundSpan(chans, sr);
    if (z > a) chans = chans.map((c) => c.slice(a, z));
  }
  if (!chans[0].length || peakOf(chans) < 1e-4) { recStatus('That take was silent.', true); return; }
  const stamp = new Date().toTimeString().slice(0, 8).replace(/:/g, '');
  take = { chans, sampleRate: sr, trim: { start: 0, end: 1 }, barSec: 240 / currentBpm(), bars: r.end ? r.bars : 0, name: `${r.kind === 'break' ? 'Break take' : 'Recording'} ${stamp}${r.end ? ` (${r.bars} bar${r.bars > 1 ? 's' : ''})` : ''}.wav` };
  $('rec-take').hidden = false;
  drawTake();
  recStatus(`${take.name}: ${(chans[0].length / sr).toFixed(2)} s.`);
  renderTakeTrim();
}

function drawTake() {
  const canvas = $('rec-wave');
  if (!take || !canvas.clientWidth) return;
  const dpr = window.devicePixelRatio || 1;
  const w = Math.min(canvas.parentElement.clientWidth || 0, canvas.clientWidth);
  const h = canvas.clientHeight || 56;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const css = getComputedStyle(canvas);
  g.fillStyle = css.getPropertyValue('--field').trim() || '#fff';
  g.fillRect(0, 0, w, h);
  const ink = css.getPropertyValue('--ink').trim() || '#000';
  const mod = css.getPropertyValue('--mod').trim() || ink;
  const pk = peaks(take.chans[0], Math.floor(w));
  const max = Math.max(1e-3, ...pk.map(([lo, hi]) => Math.max(-lo, hi)));
  const x0 = take.trim.start * w;
  const x1 = take.trim.end * w;
  g.fillStyle = ink;
  pk.forEach(([lo, hi], x) => {
    g.globalAlpha = x >= x0 && x <= x1 ? 1 : 0.25; // the cut-off parts faint
    g.fillRect(x, h / 2 - (hi / max) * (h / 2 - 2), 1, Math.max(1, ((hi - lo) / max) * (h / 2 - 2)));
  });
  g.globalAlpha = 1;
  g.fillStyle = mod;
  g.fillRect(Math.round(x0), 0, 2, h);
  g.fillRect(Math.round(x1) - 2, 0, 2, h);
  // The fade-out: its curve, from full height down to nothing at the end.
  const fade = takeFadeFrames();
  if (fade) {
    const fx = x1 - (fade / take.chans[0].length) * w;
    g.strokeStyle = mod;
    g.lineWidth = 2;
    g.beginPath();
    for (let x = Math.floor(fx); x <= x1; x++) {
      const y = 2 + (1 - fadeOutGain((x - fx) / Math.max(1, x1 - fx))) * (h - 4);
      if (x === Math.floor(fx)) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
  }
}
/** How long the take's fade-out is, in frames (within the trimmed part). */
function takeFadeFrames() {
  const bars = Number($('rec-fade').value) || 0;
  if (!take || !bars) return 0;
  const len = take.chans[0].length;
  const kept = Math.max(1, Math.ceil(take.trim.end * len) - Math.floor(take.trim.start * len));
  return Math.min(kept, Math.round(bars * take.barSec * take.sampleRate));
}

/** The take as trimmed (with tiny fades at the cuts, so they don't click). */
function trimmedTake() {
  const len = take.chans[0].length;
  const a = Math.floor(take.trim.start * len);
  const z = Math.max(a + 1, Math.ceil(take.trim.end * len));
  const whole = a === 0 && z >= len;
  return take.chans.map((c) => {
    const out = c.slice(a, z);
    if (!whole) fadeEdges(out, Math.round(take.sampleRate * 0.003));
    return out;
  });
}
/** The take as it's used (played, downloaded, loaded): trimmed, and faded out if chosen. */
function finishedTake() {
  return fadeOut(trimmedTake(), takeFadeFrames());
}
function renderTakeTrim() {
  if (!take) return;
  const dur = take.chans[0].length / take.sampleRate;
  const { start, end } = take.trim;
  $('rec-trim-at').textContent = `${(start * dur).toFixed(3)} s to ${(end * dur).toFixed(3)} s (${((end - start) * dur).toFixed(3)} s)`;
  $('rec-trim-reset').disabled = start <= 0 && end >= 1;
  const fade = takeFadeFrames();
  $('rec-fade-at').textContent = fade ? `the last ${(fade / take.sampleRate).toFixed(1)} s` : '';
  drawTake();
}
// Drag near either edge of the take's waveform to trim it.
{
  const view = $('rec-wave');
  let edge = null;
  const at = (e) => { const r = view.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
  view.addEventListener('pointerdown', (e) => {
    if (!take) return;
    const x = at(e);
    edge = Math.abs(x - take.trim.start) <= Math.abs(x - take.trim.end) ? 'start' : 'end';
    view.setPointerCapture(e.pointerId);
  });
  view.addEventListener('pointermove', (e) => {
    if (!edge || !take) return;
    const x = at(e);
    const min = 0.005 / (take.chans[0].length / take.sampleRate); // at least 5 ms
    if (edge === 'start') take.trim.start = Math.min(x, take.trim.end - min);
    else take.trim.end = Math.max(x, take.trim.start + min);
    renderTakeTrim();
  });
  const up = () => { edge = null; };
  view.addEventListener('pointerup', up);
  view.addEventListener('pointercancel', up);
}
$('rec-trim-sound').addEventListener('click', () => {
  if (!take) return;
  const len = take.chans[0].length;
  const [a, z] = soundSpan(take.chans, take.sampleRate);
  if (z > a) take.trim = { start: a / len, end: z / len };
  else recStatus('No sound loud enough to trim to (it\'s all below -50 dB).', true);
  renderTakeTrim();
});
$('rec-trim-reset').addEventListener('click', () => { if (take) { take.trim = { start: 0, end: 1 }; renderTakeTrim(); } });

const takeTrimmed = () => take && (take.trim.start > 0 || take.trim.end < 1);
$('rec-fade').addEventListener('change', renderTakeTrim);
const takeFile = () => new File([encodeWav(finishedTake(), take.sampleRate)], take.name, { type: 'audio/wav' });

$('rec-go').addEventListener('click', () => { if (rec) finishRecording(); else startRecording(); });
$('rec-buffer').checked = settings.recBuffer !== false;
$('rec-buffer').addEventListener('change', () => { settings.recBuffer = $('rec-buffer').checked; save(); });
$('rec-source').addEventListener('change', () => { $('rec-device-field').hidden = $('rec-source').value !== 'mic'; if ($('rec-source').value === 'mic') listRecInputs(); });
async function listRecInputs() {
  if (!navigator.mediaDevices?.enumerateDevices) return;
  const sel = $('rec-device');
  const keep = sel.value;
  const ins = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput' && d.deviceId && d.deviceId !== 'default');
  sel.replaceChildren(new Option('Default', ''));
  ins.forEach((d, i) => sel.add(new Option(d.label || `Input ${i + 1}`, d.deviceId)));
  sel.value = [...sel.options].some((o) => o.value === keep) ? keep : '';
}
$('rec-play').addEventListener('click', () => {
  if (!take) return;
  ensureAudio();
  const chans = finishedTake();
  const buf = new AudioBuffer({ length: chans[0].length, numberOfChannels: chans.length, sampleRate: take.sampleRate });
  chans.forEach((c, i) => buf.copyToChannel(c, i));
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.connect(synth.master);
  src.start();
});
$('rec-to-break').addEventListener('click', async () => {
  if (!take) return;
  // A bar-synced take is exactly its bars long, unless it's been trimmed since.
  if (take.bars && !takeTrimmed()) { settings.breakBars = take.bars; $('break-bars').value = String(take.bars); }
  await loadBreakFile(takeFile());
  recStatus(`${take.name} is now the Breakbeat's break.`);
});
for (const v of KITS.user.voices) $('rec-row').add(new Option(v.label, v.id));
$('rec-to-row').addEventListener('click', async () => {
  if (!take) return;
  if (settings.drumKit !== 'user') { switchKit('user'); $('drum-kit').value = 'user'; }
  await addSampleFiles([takeFile()], $('rec-row').value);
  recStatus(`${take.name} is on the ${$('rec-row').selectedOptions[0].textContent} row of Your samples.`);
});
$('rec-download').addEventListener('click', () => {
  if (!take) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(takeFile());
  a.download = take.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
});
// ---------------------------------------------------------------- Mic catcher
// Sounds caught from the microphone while the track plays, heard for what they are (catcher.js)
// and played back into it: each hit where its kind of drum belongs (or where it was played),
// each tone moved to the chord's notes, each long sound as a swell into the bar.
let mic = null; // {stream, src, node, mute, catcher}: listening
let micWorkletReady = null;
let catches = []; // [{id, born, buf, rev, kind, row, role, midi, dur, step, bar, norm, pinned, voice}]
let catchId = 0;
let micFrozen = false;
let micBus = null;
let micMeterRaf = 0;
const MIC_MAX = 8;
const micPlays = new Map(); // `${id}:${bar}` -> that bar's plays (so a bar's choices hold)
const ROW_LIKE = { u_kick: 'kick', u_snare: 'snare', u_rim: 'rim', u_clap: 'clap', u_chh: 'closed hat', u_ohh: 'open hat', u_cymbal: 'cymbal', u_tomhi: 'high tom', u_tomlo: 'low tom', u_cowbell: 'cowbell' };

function micStatus(text, error = false) {
  $('mic-status').textContent = text;
  $('mic-status').classList.toggle('error', error);
}
const micListening = () => `Listening${settings.micHeadphones ? '' : ' through the speakers (it learns how loud the track comes back, and catches what\'s louder)'}${micFrozen ? ', frozen' : ''}…`;

function micBusNow() {
  if (!micBus) {
    micBus = ctx.createGain();
    micBus.connect(synth.master);
    const rev = ctx.createGain(); // a little of the room
    rev.gain.value = 0.2;
    micBus.connect(rev).connect(reverbFx.input);
  }
  micBus.gain.setTargetAtTime((settings.micLevel / 100) ** 2 * 1.2, ctx.currentTime, 0.02);
  return micBus;
}

let micOpening = false;
async function micStart() {
  if (micOpening) return;
  micOpening = true;
  const hp = settings.micHeadphones;
  try { await micOpen(); } finally { micOpening = false; }
  if (mic && settings.micHeadphones !== hp) { micStop(); micStart(); } // (changed while it opened)
}
async function micOpen() {
  ensureAudio();
  if (ctx.state === 'suspended') ctx.resume();
  micStatus('Opening the microphone…');
  const hp = !!settings.micHeadphones;
  let stream;
  try {
    stream = await openMic({ echoCancellation: !hp, noiseSuppression: false, autoGainControl: false });
    micWorkletReady ??= ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([MIC_WORKLET], { type: 'text/javascript' })));
    await micWorkletReady;
  } catch (e) {
    stream?.getTracks().forEach((t) => t.stop());
    micStatus(micProblem(e), true);
    renderMic();
    return;
  }
  const src = ctx.createMediaStreamSource(stream);
  const node = new AudioWorkletNode(ctx, 'mic-catcher', { numberOfInputs: 2, numberOfOutputs: 1, outputChannelCount: [1] });
  const mute = ctx.createGain();
  mute.gain.value = 0;
  src.connect(node, 0, 0);
  synth.final.connect(node, 0, 1); // what the speakers play (to tell it from a new sound)
  node.connect(mute).connect(ctx.destination);
  const catcher = new Catcher({ sr: ctx.sampleRate, sense: settings.micSense / 100, headphones: hp });
  node.port.onmessage = (e) => micBlock(e.data);
  mic = { stream, src, node, mute, catcher };
  const mine = mic;
  // (a call, or the input unplugged)
  for (const t of stream.getTracks()) t.addEventListener('ended', () => { if (mic === mine) { micStop(); micStatus('The microphone was taken away: press Listen to start again.', true); } });
  micStatus(micListening());
  renderMic();
  micMeter();
}

function micStop() {
  if (!mic) return;
  mic.node.port.onmessage = null;
  try { synth.final.disconnect(mic.node); } catch { /* gone */ }
  mic.src.disconnect();
  mic.node.disconnect();
  mic.stream.getTracks().forEach((t) => t.stop());
  mic = null;
  if (!rec) setAudioSession('playback'); // (as after a recording)
  cancelAnimationFrame(micMeterRaf);
  $('mic-meter-fill').style.width = '0';
  micStatus(catches.length ? 'Stopped listening: what\'s caught keeps playing.' : '');
  renderMic();
}

function micBlock(d) {
  if (!mic) return;
  for (const ev of mic.catcher.push(d.mic, d.frame, d.out)) if (!micFrozen) micCaught(ev);
  // Headphones ticked, but the mic follows the track: say so (it would catch the track itself).
  if (settings.micHeadphones && d.frame - (mic.leakAt || 0) > 1.5 * ctx.sampleRate) {
    mic.leakAt = d.frame;
    // (up with two hearings of it, down only after several without: a loud sound of yours hides it a while)
    mic.leaks = Math.max(0, Math.min(8, (mic.leaks || 0) + (playing && mic.catcher.leaking() ? 3 : -1)));
    const was = mic.leaky;
    mic.leaky = was ? mic.leaks > 0 : mic.leaks >= 5;
    if (mic.leaky) micStatus('The mic can hear the track: put headphones on, or untick Headphones so only your sounds are caught.', true);
    else if (was) micStatus(micListening());
  }
}

function micMeter() {
  if (!mic) return;
  const pos = (v) => `${Math.max(0, Math.min(100, (20 * Math.log10(Math.max(1e-6, v)) + 66) / 66 * 100))}%`;
  $('mic-meter-fill').style.width = pos(mic.catcher.level * 1.4);
  $('mic-meter-mark').style.left = pos(mic.catcher.threshold() * 1.4);
  micMeterRaf = requestAnimationFrame(micMeter);
}

// Working out what a sound is happens in a worker (or here, where a module worker can't start).
let micWorker = null;
let micWorkerDead = false;
function micHear(msg) {
  if (!micWorker && !micWorkerDead) {
    try {
      micWorker = new Worker(new URL('./catcher-worker.js?v=544', import.meta.url), { type: 'module' });
      micWorker.onmessage = (e) => micHeard(e.data);
      micWorker.onerror = () => { micWorkerDead = true; micWorker = null; };
    } catch { micWorkerDead = true; }
  }
  if (micWorker) micWorker.postMessage(msg);
  else micHeard({ sounds: hearCatch(msg.x, msg.sr), where: msg.where });
}

/** A sound ended: where the beat was when it began (moved back by how late the mic hears it: Timing), and off to be heard. */
function micCaught(ev) {
  const sr = ctx.sampleRate;
  if (ev.peak < 0.002) return;
  const p = playing ? pulseAtTime(ev.start / sr - (settings.singLatency || 0) / 1000) : null;
  micHear({ x: ev.x, sr, where: p != null && p >= 0 ? { pulse: p, dur: lastPulse.dur } : null });
}
function micHeard({ sounds, where }) {
  for (const s of sounds) micAdd(s, where);
}
/** One sound, known for what it is, in among the catches. */
function micAdd({ x, at, ...a }, where) {
  const sr = ctx.sampleRate;
  if (settings.micCatch !== 'all' && settings.micCatch !== a.kind) return;
  let step = a.kind === 'hit' ? homeStep(a.role) : 0;
  let bar = null; // (caught while stopped: it comes in with the next bar played)
  if (where) {
    const s16 = Math.round((where.pulse + at / where.dur) / RATES['1/16']);
    step = s16 % DRUM_STEPS;
    bar = Math.floor(s16 / DRUM_STEPS);
  }
  const buf = ctx.createBuffer(1, x.length, sr);
  buf.copyToChannel(x, 0);
  let rev = null;
  if (a.kind === 'texture') {
    rev = ctx.createBuffer(1, x.length, sr);
    rev.copyToChannel(x.slice().reverse(), 0);
  }
  const c = { id: ++catchId, born: catchId, buf, rev, ...a, step, bar, norm: Math.min(10, 0.7 / Math.max(1e-4, a.peak)), pinned: false, voice: null };
  catches = placeCatch(catches, c, MIC_MAX);
  if (!catches.includes(c)) { micStatus('Everything caught is kept (📌): let one go to catch more.'); return; }
  const on = where ? ` on ${Math.floor(step / 4) + 1}.${(step % 4) + 1}` : '';
  if (!mic?.leaky) micStatus(`Caught ${catchName(c)}${on}.`); // (the warning about headphones stays up)
  renderCatches();
}

function catchName(c) {
  if (c.kind === 'tone') return `a tone, ${noteName(Math.round(c.midi))}`;
  if (c.kind === 'texture') return `a texture (${c.dur.toFixed(1)} s)`;
  return `a hit, like a ${ROW_LIKE[c.row] || 'drum'}`;
}

/** The notes it moves pitched sounds to just now: the chord's, the key's, or none. */
function micPcs() {
  if (settings.micPitch === 'chord') {
    const ch = currentChord();
    if (ch && CHORDS[ch.type]) return chordPcs(ch.root, CHORDS[ch.type].intervals);
  }
  if (settings.micPitch === 'chord' || settings.micPitch === 'key') {
    const key = inventionKey();
    if (key) return keyScale(key.tonic, key.minor);
  }
  return null;
}

/** How far (semitones) to move a catch for this play: onto the chord, `deg` chord tones on. */
function catchSemis(c, deg) {
  if (c.midi == null || settings.micPitch === 'asis' || c.kind === 'texture') return 0;
  const pcs = micPcs();
  if (!pcs) return 0;
  const home = nearestIn(c.midi, pcs);
  if (c.kind === 'hit' && Math.abs(home - c.midi) > 2) return 0; // (a drum, not really a note: only nudged)
  return Math.max(-12, Math.min(12, stepIn(home, pcs, deg) - c.midi));
}

/** The catches' plays on this pulse. `raw`: its time before the groove (where the bar line really is). */
function micPulse(time, pulse, pulseDuration, swing, raw) {
  const st = pulseToStep(pulse, time, pulseDuration, RATES['1/16'], swing);
  if (!st) return;
  const bar = Math.floor(st.stepNumber / DRUM_STEPS);
  const s = st.stepNumber % DRUM_STEPS;
  if (st.stepNumber === 0) { for (const c of catches) c.bar = null; micPlays.clear(); } // (playing from the top again)
  if (s === 0) for (const k of micPlays.keys()) if (Number(k.split(':')[1]) < bar) micPlays.delete(k);
  let gone = false;
  for (const c of catches) {
    if (c.bar === null || c.bar > bar + 1) c.bar = bar - 1; // (new to this run: in from here)
    const key = `${c.id}:${bar}`;
    if (!micPlays.has(key)) micPlays.set(key, barPlays(c, bar, { place: settings.micPlace, keep: settings.micKeep, secPer16: st.duration }));
    const plays = micPlays.get(key);
    if (!plays.length && !c.pinned && settings.micKeep && bar - c.bar - 1 >= settings.micKeep) gone = true;
    for (const p of plays) {
      if (p.step !== s) continue;
      // (a swell ends right on the bar line, whatever the groove and swing do to its start)
      if (p.endOnBar) playCatch(c, raw + (16 - s) * st.duration, p.gain, 0, (16 - s - p.offset) * st.duration);
      else playCatch(c, st.time, p.gain, catchSemis(c, p.deg));
    }
  }
  if (gone) {
    catches = catches.filter((c) => c.pinned || !settings.micKeep || bar - c.bar - 1 < settings.micKeep);
    uiEvents.push({ kind: 'mic', time });
  }
}

const micSounding = new Set();
/** Stopped: what's sounding or booked is called off. */
function micHush() {
  for (const v of micSounding) { v.g.gain.setTargetAtTime(0, ctx.currentTime, 0.015); try { v.src.stop(ctx.currentTime + 0.1); } catch { /* ended */ } }
}
/** Play a catch at `t`; with `reverse` (s), backwards instead, for that long, ending at `t`. */
function playCatch(c, t, gain, semis = 0, reverse = 0) {
  const bus = micBusNow();
  // (its attack lands on the step: the little kept from before it plays early)
  const end = t;
  t = Math.max(t - (reverse || PRE_ROLL / 2 ** (semis / 12)), ctx.currentTime + 0.002);
  const src = ctx.createBufferSource();
  src.buffer = reverse ? c.rev : c.buf;
  src.playbackRate.value = 2 ** (semis / 12);
  const g = ctx.createGain();
  g.gain.value = gain * c.norm;
  let out = src.connect(g);
  if (c.kind === 'texture') {
    const lp = ctx.createBiquadFilter(); // set back a little, out of the way
    lp.type = 'lowpass';
    lp.frequency.value = 2800;
    out = out.connect(lp);
    const wet = ctx.createGain();
    wet.gain.value = 0.5;
    out.connect(wet).connect(reverbFx.input);
  } else if (c.voice) {
    // A new play of the same sound cuts off the last (as a drum machine's voice does).
    c.voice.g.gain.setTargetAtTime(0, t, 0.012);
    c.voice.src.stop(t + 0.08);
  }
  out.connect(bus);
  if (reverse) {
    // Backwards: only as much of its end as fits before the bar line, eased in.
    const from = Math.max(0, c.rev.duration - (end - t));
    if (from) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain * c.norm, t + 0.05); }
    src.start(t, from);
  } else src.start(t);
  const v = { src, g };
  micSounding.add(v);
  if (c.kind !== 'texture') c.voice = { src, g };
  src.onended = () => { micSounding.delete(v); if (c.voice?.src === src) c.voice = null; };
}

function renderCatches() {
  const box = $('mic-catches');
  box.replaceChildren();
  const icon = { hit: '●', tone: '♪', texture: '≈' };
  for (const c of catches) {
    const row = document.createElement('div');
    row.className = `mic-catch ${c.kind}`;
    const name = document.createElement('span');
    name.className = 'mic-catch-name';
    name.textContent = `${icon[c.kind]} ${catchName(c).replace(/^an? /, '')}`;
    name.title = c.kind === 'hit' ? `Played on ${Math.floor(c.step / 4) + 1}.${(c.step % 4) + 1}` : `${c.dur.toFixed(2)} s`;
    const hear = document.createElement('button');
    hear.textContent = '🔊';
    hear.title = 'Hear it';
    hear.addEventListener('click', () => { ensureAudio(); playCatch(c, ctx.currentTime + 0.01, 0.8); });
    const pin = document.createElement('button');
    pin.textContent = '📌';
    pin.title = 'Keep it: it doesn\'t fade out, and no new catch takes its place';
    pin.setAttribute('aria-pressed', String(c.pinned));
    pin.addEventListener('click', () => { c.pinned = !c.pinned; c.bar = null; micPlays.clear(); renderCatches(); });
    const kit = document.createElement('button');
    kit.textContent = '→ Kit';
    kit.title = `Put it on the ${KITS.user.voices.find((v) => v.id === c.row)?.label || c.row} row of Your samples (switching to that kit)`;
    kit.addEventListener('click', async () => {
      const file = new File([encodeWav([c.buf.getChannelData(0)], c.buf.sampleRate)], `Mic ${c.id} ${catchName(c).replace(/^an? /, '').replace(/[^\w ]+/g, '')}.wav`, { type: 'audio/wav' });
      if (settings.drumKit !== 'user') { switchKit('user'); $('drum-kit').value = 'user'; }
      await addSampleFiles([file], c.row);
      micStatus(`On the ${KITS.user.voices.find((v) => v.id === c.row)?.label || c.row} row of Your samples.`);
    });
    const del = document.createElement('button');
    del.textContent = '✕';
    del.title = 'Let it go';
    del.addEventListener('click', () => { catches = catches.filter((x) => x !== c); renderCatches(); });
    row.append(name, hear, pin, kit, del);
    box.append(row);
  }
  $('mic-clear').disabled = !catches.some((c) => !c.pinned);
}

function renderMic() {
  $('mic-on').setAttribute('aria-pressed', String(!!mic));
  $('mic-on').textContent = mic ? '● Listening' : 'Listen';
  $('mic-freeze').setAttribute('aria-pressed', String(micFrozen));
  $('mic-headphones').checked = !!settings.micHeadphones;
  renderCatches();
}

$('mic-on').addEventListener('click', () => (mic ? micStop() : micStart()));
$('mic-headphones').addEventListener('change', () => {
  settings.micHeadphones = $('mic-headphones').checked;
  save();
  if (mic) { micStop(); micStart(); } // (the echo cancelling is set as the mic opens)
});
$('mic-freeze').addEventListener('click', () => {
  micFrozen = !micFrozen;
  if (mic) micStatus(micListening());
  renderMic();
});
$('mic-clear').addEventListener('click', () => {
  catches = catches.filter((c) => c.pinned);
  micPlays.clear();
  renderCatches();
});
bindRange('mic-sense', 'micSense', (v) => `${v}`, (v) => { if (mic) mic.catcher.sense = v / 100; });
bindSelect('mic-catch', 'micCatch', [['all', 'Everything'], ['hit', 'Hits'], ['tone', 'Tones'], ['texture', 'Textures']]);
bindSelect('mic-place', 'micPlace', [['fits', 'Where it fits'], ['played', 'Where I played it']], () => micPlays.clear());
bindSelect('mic-pitch', 'micPitch', [['chord', 'Follow the chords'], ['key', 'In key'], ['asis', 'As it is']]);
bindSelect('mic-keep', 'micKeep', [['2', '2 bars'], ['4', '4 bars'], ['8', '8 bars'], ['16', '16 bars'], ['32', '32 bars'], ['0', 'Until cleared']], () => micPlays.clear());
bindRange('mic-level', 'micLevel', (v) => `${v}`, () => { if (micBus) micBusNow(); });
renderMic();

// ---- The Breakbeat's sample track: one-shots S1–S8 the tracker's Smp column fires on a step.
const trackVoices = {}; // slot -> the source playing, so a new hit cuts it off (a choke, as on a drum machine)
if (!settings.trackLevels || typeof settings.trackLevels !== 'object') settings.trackLevels = {};
const trackLevel = (n) => settings.trackLevels[n] ?? 100;

/** Decode without needing the sound started (so the names and lengths are there at once). */
async function decodeTrackSample(data) {
  return decodeAudioFile(data);
}
async function setTrackSample(n, name, data, { path = '' } = {}) {
  let buffer;
  try { buffer = await decodeTrackSample(data); } catch { return false; }
  rememberSampleSettings(n); // what it held, if that was a folder break
  trackSamples[n] = { name, data, source: buffer };
  // A new sound starts untrimmed (its slicing and tempo settings stay), unless it's a folder
  // break that's been in a slot before: then its own settings come back.
  const mem = path && settings.breakLibSettings[path]?.sample;
  settings.trackSlicing[n] = { ...slicingOf(n), trim: { start: 0, end: 1 }, ...(mem || {}), path };
  applySampleTrim(n);
  save();
  try { await saveTrackSample(String(n), { name, data }); } catch { /* storage unavailable: kept for this visit */ }
  renderTrackSamples();
  buildBreakRows(); // the Smp menus show the names
  return true;
}
function playTrackSample(n, time, gain = 1) {
  const s = trackSamples[n];
  if (!s?.buffer || !ctx || !buses.break) return;
  const prev = trackVoices[n];
  if (prev) { // (a short fade, so the cut doesn't click)
    const t = Math.max(time, prev.at + 0.001);
    prev.g.gain.setValueAtTime(prev.g.gain.value, t);
    prev.g.gain.linearRampToValueAtTime(0, t + 0.004);
    try { prev.src.stop(t + 0.01); } catch { /* already stopped */ }
  }
  const src = ctx.createBufferSource();
  src.buffer = s.buffer;
  src.playbackRate.value = sampleRate(n);
  const g = ctx.createGain();
  g.gain.value = (trackLevel(n) / 100) * gain;
  src.connect(g).connect(buses.break);
  src.start(Math.max(time, ctx.currentTime));
  trackVoices[n] = { src, g, at: Math.max(time, ctx.currentTime) };
}
/** Stop: the sample tracks fade out now, and hits booked ahead never sound. */
function haltTrackSamples(time) {
  for (const [n, v] of Object.entries(trackVoices)) {
    const g = v.g.gain;
    if (v.at > time) g.setValueAtTime(0, time);
    else { g.setValueAtTime(g.value, time); g.setTargetAtTime(0, time, 0.004); }
    delete trackVoices[n];
  }
}
function renderTrackSamples() {
  const sel = $('track-slot');
  const keep = sel.value || '1';
  sel.replaceChildren();
  for (let n = 1; n <= TRACK_SAMPLES; n++) sel.add(new Option(`S${n}: ${trackSamples[n]?.name.replace(/\.[a-z0-9]+$/i, '') || 'empty'}`, String(n)));
  sel.value = keep;
  const n = Number(sel.value);
  $('track-level').value = String(trackLevel(n));
  $('track-level-val').textContent = `${trackLevel(n)}%`;
  $('track-play').disabled = !trackSamples[n];
  $('track-clear').disabled = !trackSamples[n];
  const rt = $('rec-track');
  const keepRt = rt.value || '1';
  rt.replaceChildren();
  for (let k = 1; k <= TRACK_SAMPLES; k++) rt.add(new Option(`S${k}${trackSamples[k] ? ` (${trackSamples[k].name.replace(/\.[a-z0-9]+$/i, '').slice(0, 14)})` : ''}`, String(k)));
  rt.value = keepRt;
  renderTrackSlicing();
}
$('track-slot').addEventListener('change', () => {
  renderTrackSamples();
  if (trimTarget === 'sample') {
    if (!trackSamples[trimSlot()]) trimTarget = 'break';
    renderTrim();
  }
});

// ---- slicing the samples (as the break is sliced): a step can play one slice of one
if (!settings.trackSlicing || typeof settings.trackSlicing !== 'object') settings.trackSlicing = {};
for (const b of BREAK_BARS) $('track-bars').add(new Option(`${b} bar${b > 1 ? 's' : ''}`, String(b)));
// Per slot: slicing, trim, and fitting to the tempo (as the break: Fit, how many bars it is, Pitch).
const slicingOf = (n) => ({ mode: 'whole', slices: 16, sensitivity: 50, trim: { start: 0, end: 1 }, fit: false, bars: 2, pitch: 0, ...(settings.trackSlicing[n] || {}) });
/** How fast a slot plays: fitted to the tempo (if Fit is on) and pitched. */
function sampleRate(n) {
  const s = trackSamples[n];
  if (!s?.buffer) return 1;
  const c = slicingOf(n);
  return fitRate(s.buffer.duration, c.bars, currentBpm(), c.pitch, c.fit);
}
/** Cut a slot's trimmed part out of its file (with tiny fades), then slice that. */
function applySampleTrim(n, { quiet = false } = {}) {
  const s = trackSamples[n];
  if (!s?.source) return;
  const t = slicingOf(n).trim;
  if (t.start <= 0 && t.end >= 1) s.buffer = s.source;
  else {
    const src = s.source;
    const [from, to] = trimSamples(src.length, src.sampleRate, t.start, t.end);
    const out = new AudioBuffer({ length: to - from, numberOfChannels: src.numberOfChannels, sampleRate: src.sampleRate });
    for (let c = 0; c < src.numberOfChannels; c++) {
      const data = src.getChannelData(c).slice(from, to);
      fadeEdges(data, Math.round(src.sampleRate * 0.003));
      out.copyToChannel(data, c);
    }
    s.buffer = out;
  }
  s.reversed = reverseBuffer(s.buffer);
  sliceTrackSample(n);
  if (quiet) return;
  if (Number($('track-slot').value) === n) renderTrackSlicing();
  if (isSampleTrack()) buildBreakRows(); // the slices may have changed
}
/** The sample's slice points (seconds), or none when it's played whole. */
function sliceTrackSample(n) {
  const s = trackSamples[n];
  if (!s?.buffer) return;
  const c = slicingOf(n);
  s.points = c.mode === 'equal' ? equalPoints(SLICE_COUNTS.includes(c.slices) ? c.slices : 16, s.buffer.duration)
    : c.mode === 'transient' ? detectTransients(s.buffer.getChannelData(0), s.buffer.sampleRate, { sensitivity: c.sensitivity / 100 })
      : null;
}
function renderTrackSlicing() {
  const n = Number($('track-slot').value);
  const c = slicingOf(n);
  const s = trackSamples[n];
  $('track-slicing').value = c.mode;
  $('track-slices').value = String(c.slices);
  $('track-sens').value = String(c.sensitivity);
  $('track-sens-val').textContent = `${c.sensitivity}%`;
  for (const id of ['track-slicing', 'track-slices', 'track-sens']) $(id).disabled = !s;
  $('track-slices').disabled = !s || c.mode !== 'equal';
  $('track-sens').disabled = !s || c.mode !== 'transient';
  $('track-fit').checked = c.fit;
  $('track-bars').value = String(c.bars);
  $('track-pitch').value = String(c.pitch);
  $('track-pitch-val').textContent = `${c.pitch > 0 ? '+' : ''}${Number(c.pitch).toFixed(1)} st`;
  for (const id of ['track-fit', 'track-bars', 'track-pitch', 'track-trim']) $(id).disabled = !s;
  $('track-bars').disabled = !s || !c.fit;
  const t = c.trim;
  const trimmed = s && (t.start > 0 || t.end < 1);
  const tempo = s && c.fit ? ` · ${c.bars} bar${c.bars > 1 ? 's' : ''} ≈ ${Math.round((c.bars * 4 * 60) / s.buffer.duration)} BPM as recorded` : '';
  $('track-slice-info').textContent = !s ? '' : `${s.buffer.duration.toFixed(2)} s${trimmed ? ' (trimmed)' : ''}${tempo}${s.points ? ` · ${s.points.length} slices: S${n}.1 to S${n}.${s.points.length} on Tracks 2–4` : ''}`;
  $('track-wave').closest('.track-wave-box').hidden = !s;
  drawTrackWave();
}
function setTrackSlicing(patch) {
  const n = Number($('track-slot').value);
  settings.trackSlicing[n] = { ...slicingOf(n), ...patch };
  sliceTrackSample(n);
  renderTrackSlicing();
  if (isSampleTrack()) buildBreakRows(); // the Sample menus list the slices
  save();
}
$('track-slicing').addEventListener('change', () => setTrackSlicing({ mode: $('track-slicing').value }));
$('track-fit').addEventListener('change', () => setTrackSlicing({ fit: $('track-fit').checked }));
$('track-bars').addEventListener('change', () => setTrackSlicing({ bars: Number($('track-bars').value) }));
$('track-pitch').addEventListener('input', () => {
  const n = Number($('track-slot').value);
  settings.trackSlicing[n] = { ...slicingOf(n), pitch: Number($('track-pitch').value) };
  renderTrackSlicing();
  save();
});
// Trim a slot: the Breakbeat's trim controls, switched to this sample.
$('track-trim').addEventListener('click', () => {
  if (!trackSamples[Number($('track-slot').value)]) return;
  trimTarget = 'sample';
  settings.breakTrimOpen = true;
  renderTrim();
  $('break-trim-toggle').scrollIntoView({ block: 'center', behavior: 'smooth' });
});
$('track-slices').addEventListener('change', () => setTrackSlicing({ slices: Number($('track-slices').value) }));
let trackSensTimer;
$('track-sens').addEventListener('input', () => {
  $('track-sens-val').textContent = `${$('track-sens').value}%`;
  clearTimeout(trackSensTimer);
  trackSensTimer = setTimeout(() => setTrackSlicing({ sensitivity: Number($('track-sens').value) }), 120); // re-detect once it settles
});
const trackPeaks = new WeakMap(); // buffer -> {cols, pk}: the drawing, kept while the width is the same
function drawTrackWave() {
  const canvas = $('track-wave');
  const s = trackSamples[Number($('track-slot').value)];
  if (!canvas.clientWidth || !s?.buffer) return;
  const dpr = window.devicePixelRatio || 1;
  const w = Math.max(100, Math.min(canvas.parentElement.clientWidth || 0, canvas.clientWidth || Infinity));
  const h = canvas.clientHeight || 56;
  if (canvas.width !== w * dpr || canvas.height !== h * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const css = getComputedStyle(canvas);
  const ink = css.getPropertyValue('--ink').trim() || '#000';
  const mod = css.getPropertyValue('--mod').trim() || ink;
  g.fillStyle = css.getPropertyValue('--field').trim() || '#fff';
  g.fillRect(0, 0, w, h);
  let cached = trackPeaks.get(s.buffer);
  if (!cached || cached.cols !== Math.floor(w)) {
    cached = { cols: Math.floor(w), pk: peaks(s.buffer.getChannelData(0), Math.floor(w)) };
    trackPeaks.set(s.buffer, cached);
  }
  const max = Math.max(1e-3, ...cached.pk.map(([lo, hi]) => Math.max(-lo, hi)));
  g.fillStyle = ink;
  cached.pk.forEach(([lo, hi], x) => g.fillRect(x, h / 2 - (hi / max) * (h / 2 - 2), 1, Math.max(1, ((hi - lo) / max) * (h / 2 - 2))));
  if (!s.points) return;
  const dur = s.buffer.duration;
  g.fillStyle = mod;
  g.font = '10px system-ui, sans-serif';
  s.points.forEach((t, k) => {
    const x = Math.round((t / dur) * w);
    g.fillRect(x, 0, 1, h);
    if (s.points.length <= 16 || k % 2 === 0) g.fillText(String(k + 1), x + 3, 11);
  });
}
// Tap the sample's waveform: hear that slice (or the sample from there, unsliced).
$('track-wave').addEventListener('pointerdown', (e) => {
  const n = Number($('track-slot').value);
  const s = trackSamples[n];
  if (!s?.buffer) return;
  ensureAudio();
  const r = $('track-wave').getBoundingClientRect();
  const at = ((e.clientX - r.left) / r.width) * s.buffer.duration;
  const t = ctx.currentTime + 0.005;
  const voice = trackPlayers[0] || breakPlayer;
  if (s.points) {
    const k = sliceAt(at, s.points);
    voice?.trigger(t, { buffer: s.buffer, offset: s.points[k], duration: (k + 1 < s.points.length ? s.points[k + 1] : s.buffer.duration) - s.points[k], rate: sampleRate(n), gain: trackLevel(n) / 100 });
  } else voice?.trigger(t, { buffer: s.buffer, offset: 0, rate: sampleRate(n), gain: trackLevel(n) / 100 });
});
window.addEventListener('resize', drawTrackWave);
$('track-level').addEventListener('input', () => {
  settings.trackLevels[Number($('track-slot').value)] = Number($('track-level').value);
  $('track-level-val').textContent = `${$('track-level').value}%`;
  save();
});
$('track-play').addEventListener('click', () => { ensureAudio(); playTrackSample(Number($('track-slot').value), ctx.currentTime + 0.01); });
$('track-load').addEventListener('click', () => $('track-file').click());
$('track-file').addEventListener('change', async () => {
  const f = $('track-file').files[0];
  $('track-file').value = '';
  if (!f) return;
  const ok = await setTrackSample(Number($('track-slot').value), f.name, await f.arrayBuffer());
  updateBreakStatus(ok ? '' : `Couldn't read ${f.name}: this browser can't decode that format (WAV, AIFF, MP3, M4A, FLAC and Ogg all work).`);
});
$('track-clear').addEventListener('click', async () => {
  const n = Number($('track-slot').value);
  rememberSampleSettings(n);
  if (settings.trackSlicing[n]) settings.trackSlicing[n].path = '';
  delete trackSamples[n];
  if (trimTarget === 'sample' && trimSlot() === n) { trimTarget = 'break'; renderTrim(); }
  try { await deleteTrackSample(String(n)); } catch { /* nothing stored */ }
  renderTrackSamples();
  buildBreakRows();
});
$('rec-to-track').addEventListener('click', async () => {
  if (!take) return;
  const n = Number($('rec-track').value);
  const ok = await setTrackSample(n, take.name, await takeFile().arrayBuffer());
  // A bar-synced take is exactly its bars long: fitted to the tempo from the start.
  if (ok && take.bars && !takeTrimmed()) { settings.trackSlicing[n] = { ...slicingOf(n), fit: true, bars: take.bars }; save(); }
  $('track-slot').value = String(n);
  renderTrackSamples();
  recStatus(ok ? `${take.name} is sample S${n} in the Breakbeat: pick it on Tracks 2–4 of the tracker.` : 'Couldn\'t use that take.', !ok);
});
renderTrackSamples();
loadTrackSamples().then(async (stored) => {
  for (const [k, entry] of Object.entries(stored)) {
    try {
      const buffer = await decodeTrackSample(entry.data);
      trackSamples[Number(k)] = { ...entry, source: buffer };
      applySampleTrim(Number(k), { quiet: true });
    } catch { /* unreadable: skipped */ }
  }
  renderTrackSamples();
  buildBreakRows();
});

$('rec-discard').addEventListener('click', () => { take = null; $('rec-take').hidden = true; recStatus(''); });

let breakPeaks = { buffer: null, cols: 0, pk: null, max: 1 };
function drawBreak() {
  const canvas = $('break-wave');
  if (!canvas.clientWidth) return; // folded or hidden: nothing to draw (redrawn when reopened)
  const dpr = window.devicePixelRatio || 1;
  // Size from the space around the canvas, never from the canvas itself (which could feed back).
  const w = Math.max(200, Math.min(canvas.parentElement.clientWidth || 0, canvas.clientWidth || Infinity));
  const h = canvas.clientHeight || 96;
  if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
    canvas.width = w * dpr;
    canvas.height = h * dpr;
  }
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const css = getComputedStyle(canvas);
  const ink = css.getPropertyValue('--ink').trim() || '#000';
  const mod = css.getPropertyValue('--mod').trim() || ink;
  const field = css.getPropertyValue('--field').trim() || '#fff';
  g.fillStyle = field;
  g.fillRect(0, 0, w, h);
  if (!breakBuffer) { showBreakNow(); return; }
  const dur = breakBuffer.duration;
  const xOf = (t) => (t / dur) * w;
  const span = (k) => [xOf(breakPoints[k]), xOf(k + 1 < breakPoints.length ? breakPoints[k + 1] : dur)];
  // Highlight the slice on the selected row and the slice playing now.
  const sel = settings.breakPattern[breakSelected]?.slice;
  for (const [slice, alpha] of [[sel, 0.12]]) {
    if (slice === null || slice === undefined || slice >= breakPoints.length) continue;
    const [x0, x1] = span(slice);
    g.globalAlpha = alpha;
    g.fillStyle = mod;
    g.fillRect(x0, 0, x1 - x0, h);
    g.globalAlpha = 1;
  }
  // Switched-off slices: hatched.
  for (const k of settings.breakOff || []) {
    if (k >= breakPoints.length) continue;
    const [x0, x1] = span(k);
    g.save();
    g.beginPath();
    g.rect(x0, 0, x1 - x0, h);
    g.clip();
    g.strokeStyle = ink;
    g.globalAlpha = 0.35;
    g.lineWidth = 1;
    for (let x = x0 - h; x < x1; x += 6) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + h, 0); g.stroke(); }
    g.restore();
  }
  g.fillStyle = ink;
  const cols = Math.floor(w);
  // Scanning the whole break is the slow part: do it once per break and width.
  if (breakPeaks.buffer !== breakBuffer || breakPeaks.cols !== cols) {
    const scanned = peaks(breakBuffer.getChannelData(0), cols);
    let m = 0.001;
    for (const [lo, hi] of scanned) m = Math.max(m, -lo, hi);
    breakPeaks = { buffer: breakBuffer, cols, pk: scanned, max: m };
  }
  const { pk, max } = breakPeaks;
  const mid = h / 2;
  for (let x = 0; x < cols; x++) {
    const [lo, hi] = pk[x];
    g.fillRect(x, mid - (hi / max) * (mid - 4), 1, Math.max(1, ((hi - lo) / max) * (mid - 4)));
  }
  g.strokeStyle = mod;
  g.lineWidth = 1;
  g.font = '10px sans-serif';
  breakPoints.forEach((t, k) => {
    const x = Math.round(xOf(t)) + 0.5;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, h);
    g.stroke();
    if (k > 0) {
      // A handle at the foot of each line you can drag.
      g.fillStyle = mod;
      g.beginPath();
      g.moveTo(x - 4, h);
      g.lineTo(x + 4, h);
      g.lineTo(x, h - 6);
      g.fill();
    }
    const [x0, x1] = span(k);
    if (x1 - x0 > 12) { g.fillStyle = mod; g.fillText(String(k + 1), x + 3, 11); }
  });  breakNowShown = ''; // the slices may have moved
  showBreakNow();
}

/** The slice playing now: a box over the waveform, so the waveform needn't be redrawn every step. */
let breakNowShown = '';
function showBreakNow() {
  const box = $('break-now');
  const k = breakNowSlice;
  const ok = breakBuffer && k !== null && k !== undefined && k < breakPoints.length;
  const dur = ok ? breakBuffer.duration : 1;
  const t0 = ok ? breakPoints[k] / dur : 0;
  const t1 = ok ? (k + 1 < breakPoints.length ? breakPoints[k + 1] : breakBuffer.duration) / dur : 0;
  const key = ok ? `${t0}|${t1}` : '';
  if (key === breakNowShown) return;
  breakNowShown = key;
  box.hidden = !ok;
  if (!ok) return;
  // Inside the canvas's 1.5px border.
  box.style.left = `calc(1.5px + (100% - 3px) * ${t0})`;
  box.style.width = `calc((100% - 3px) * ${t1 - t0})`;
}

function buildBreakRows() {
  const wrap = $('break-rows');
  wrap.replaceChildren();
  breakRowEls.length = 0;
  // Long patterns are shown in two columns, each half the steps under its own header.
  const half = Math.ceil(settings.breakSteps / 2);
  wrap.classList.toggle('two-col', settings.breakSteps > 16);
  wrap.style.setProperty('--trows', String(half + 1));
  const head = document.createElement('div');
  head.className = 'trow thead';
  const sampleTrack = isSampleTrack();
  const rows = trackColumn(settings.breakPattern, trackView);
  wrap.classList.toggle('sample-track', sampleTrack);
  head.innerHTML = `<span>Step</span><span${sampleTrack ? ' title="The sample (S1–S8, loaded in Samples above or from the Recorder)"' : ''}>${sampleTrack ? 'Sample' : 'Slice'}</span><span>Vol</span><span>Pitch</span>`
    + '<span title="Chance: 0–100% that the step plays">C %</span>'
    + '<span title="Roll: hits per 8th note. 1 = 8ths, 2 = 16ths, 3 = 16th triplets, 4 = 32nds, 8 = 64ths (0 = off). With Roll until next it carries on through the empty rows (8ths and 16ths need that: on their own they fit one hit in the step).">R</span>'
    + '<span title="Roll chance: 0–100% that the roll happens (otherwise a single hit)">R %</span><span>Roll type</span>'
    + '<span title="FX: Dly / Rvb / Hrm send the step into the Delay, Reverb or Harmonizer (at FX %, on top of the section\'s own send); Rev plays it backwards; Cut stops the sound">FX</span>'
    + '<span title="FX %: for Dly / Rvb / Hrm, how much of the step is sent to the effect (0–100%). For Rev and Cut, the chance they happen.">FX %</span>';
  wrap.append(head);
  const count = breakAudio(breakOfTrack()).points.length; // the slices of the break this track plays
  const number = (value, min, max, step, label, onChange) => {
    const el = document.createElement('input');
    el.type = 'number'; el.min = String(min); el.max = String(max); el.step = String(step);
    el.value = String(value);
    el.setAttribute('aria-label', label);
    el.addEventListener('change', () => onChange(Math.max(min, Math.min(max, Number(el.value) || 0))));
    return el;
  };
  // Edits go to the track on show.
  const edit = (i, patch) => (sampleTrack ? editTrackCell(i, trackView, patch) : trackView === B2_TRACK ? editB2Cell(i, patch) : editBreakRow(i, patch));
  rows.forEach((row, i) => {
    if (settings.breakSteps > 16 && i === half) wrap.append(head.cloneNode(true)); // the second column's header
    const el = document.createElement('div');
    el.className = `trow${i % 4 === 0 ? ' beat' : ''}`;
    const num = document.createElement('button');
    num.className = 'tstep';
    num.textContent = String(i + 1).padStart(2, '0');
    num.title = sampleTrack ? 'Select this row' : 'Select this row: then click a slice in the waveform to put it here';
    num.addEventListener('click', () => selectBreakRow(i));
    const slice = document.createElement('select');
    slice.setAttribute('aria-label', `Step ${i + 1} ${sampleTrack ? 'sample' : 'slice'}`);
    slice.add(new Option('—', ''));
    if (sampleTrack) {
      // Each sample, and the slices of a sliced one (S1.3 = slice 3 of S1).
      for (let s = 0; s < TRACK_SAMPLES; s++) {
        const smp = trackSamples[s + 1];
        const whole = new Option(`S${s + 1}`, String(s));
        whole.title = smp?.name || 'empty';
        if (!smp?.points) { slice.add(whole); continue; }
        const group = document.createElement('optgroup');
        group.label = `S${s + 1}: ${smp.name.replace(/\.[a-z0-9]+$/i, '')}`;
        group.append(whole);
        smp.points.forEach((_, p) => group.append(new Option(`S${s + 1}.${p + 1}`, `${s}.${p}`)));
        slice.add(group);
      }
      const want = row.slice === null ? '' : row.part === null || row.part === undefined ? String(row.slice) : `${row.slice}.${row.part}`;
      // A slice the sample no longer has (resliced): kept, and shown as it is.
      if (want && ![...slice.options].some((o) => o.value === want)) slice.add(new Option(`S${row.slice + 1}.${row.part + 1}`, want));
      slice.value = want;
    } else {
      for (let s = 0; s < count; s++) slice.add(new Option(String(s + 1), String(s)));
      slice.value = row.slice === null ? '' : String(Math.min(row.slice, count - 1));
    }
    slice.addEventListener('change', () => {
      if (slice.value === '') { edit(i, { slice: null, part: null }); return; }
      const [s, p] = slice.value.split('.');
      edit(i, sampleTrack ? { slice: Number(s), part: p === undefined ? null : Number(p) } : { slice: Number(s) });
    });
    const vol = number(row.vol, 0, 100, 5, `Step ${i + 1} volume`, (v) => edit(i, { vol: v }));
    const pitch = number(row.pitch, -12, 12, 1, `Step ${i + 1} pitch`, (v) => edit(i, { pitch: v }));
    const chance = number(row.chance, 0, 100, 5, `Step ${i + 1} chance`, (v) => edit(i, { chance: v }));
    const roll = number(row.roll, 0, MAX_ROLL, 1, `Step ${i + 1} roll`, (v) => edit(i, { roll: v }));
    const rollChance = number(row.rollChance ?? 100, 0, 100, 5, `Step ${i + 1} roll chance`, (v) => edit(i, { rollChance: v }));
    const fxChance = number(row.fxChance ?? 100, 0, 100, 5, `Step ${i + 1} effect amount`, (v) => edit(i, { fxChance: v }));
    const rollType = document.createElement('select');
    rollType.setAttribute('aria-label', `Step ${i + 1} roll type`);
    for (const [k, label] of Object.entries(ROLL_TYPES)) {
      const o = new Option(k, k);
      o.title = label;
      rollType.add(o);
    }
    rollType.value = row.rollType;
    rollType.addEventListener('change', () => edit(i, { rollType: rollType.value }));
    const fx = document.createElement('select');
    fx.setAttribute('aria-label', `Step ${i + 1} effect`);
    for (const [k, label] of Object.entries(BREAK_FX)) {
      const o = new Option({ dly: 'Dly', rvb: 'Rvb', hrm: 'Hrm', rev: 'Rev', cut: 'Cut' }[k] || label, k); // short, to fit the column
      o.title = label;
      fx.add(o);
    }
    fx.value = row.fx;
    fx.addEventListener('change', () => edit(i, { fx: fx.value }));
    for (const c of [slice, vol, pitch, chance, roll, rollChance, rollType, fx, fxChance]) c.addEventListener('focus', () => selectBreakRow(i));
    el.append(num, slice, vol, pitch, chance, roll, rollChance, rollType, fx, fxChance);
    wrap.append(el);
    breakRowEls.push(el);
  });
  selectBreakRow(Math.min(breakSelected, settings.breakSteps - 1));
  markOffRows();
  renderTrackTabs();
}

// ---- which tracker track is on show: 1 (the break's slices) or 2–4 (samples)
function renderTrackTabs() {
  document.querySelectorAll('#break-track-tabs [data-track]').forEach((b) => {
    const k = Number(b.dataset.track);
    b.setAttribute('aria-pressed', String(k === trackView));
    // A dot on tracks with something on them.
    const used = k === 1 ? settings.breakPattern.some(isFilled) : trackColumn(settings.breakPattern, k).some(isFilled);
    b.classList.toggle('used', used);
  });
}
document.querySelectorAll('#break-track-tabs [data-track]').forEach((b) => b.addEventListener('click', () => {
  trackView = Number(b.dataset.track);
  buildBreakRows();
}));
/** The cell on show at step k (Track 1's row, or a Tracks 2–4 cell). */
const viewRow = (k) => (trackView === 1 ? settings.breakPattern[k] : trackView === B2_TRACK ? settings.breakPattern[k]?.b2 : settings.breakPattern[k]?.tracks?.[trackView - 2]);

/** Change a Break 2 track cell. */
function editB2Cell(i, patch) {
  const row = settings.breakPattern[i];
  row.b2 = { ...(row.b2 || emptyCell()), ...patch };
  markRow(i);
  if (trackView === B2_TRACK) breakRowEls[i]?.classList.toggle('slice-off', row.b2.slice !== null && breakAudio(2).off.includes(row.b2.slice));
  renderTrackTabs();
  drawBreak();
  save();
}

/** Change a Tracks 2–4 cell. */
function editTrackCell(i, track, patch) {
  const row = settings.breakPattern[i];
  row.tracks = row.tracks.map((c, k) => (k === track - 2 ? { ...c, ...patch } : c));
  markRow(i);
  renderTrackTabs();
  save();
}
/** A tracker row's look: filled, maybe, rolled (for the track on show). */
function markRow(k) {
  const r = viewRow(k);
  const el = breakRowEls[k];
  if (!r || !el) return;
  el.classList.toggle('filled', isFilled(r));
  el.classList.toggle('maybe', r.chance < 100);
  el.classList.toggle('rolled', r.roll > 0);
}

/** Dim tracker rows whose slice is switched off. */
function markOffRows() {
  const off = isSampleTrack() ? [] : breakAudio(breakOfTrack()).off;
  breakRowEls.forEach((el, i) => {
    const s = viewRow(i)?.slice;
    el.classList.toggle('slice-off', s !== null && s !== undefined && off.includes(s));
  });
}

function editBreakRow(i, patch) {
  settings.breakPattern[i] = { ...settings.breakPattern[i], ...patch };
  settings.breakPatternAuto = false; // your edits stay put when the slicing changes
  const r = settings.breakPattern[i];
  if (trackView === 1) {
    markRow(i);
    breakRowEls[i]?.classList.toggle('slice-off', r.slice !== null && breakAudio(1).off.includes(r.slice));
  }
  renderTrackTabs();
  drawBreak();
  save();
}

function selectBreakRow(i) {
  breakRowEls[breakSelected]?.classList.remove('selected');
  breakSelected = i;
  breakRowEls[i]?.classList.add('selected');
  breakRowEls.forEach((el, k) => markRow(k));
  drawBreak();
}

function showBreakStep(step, slice, change = '') {
  if (step < 0) {
    for (const el of breakRowEls) { el.classList.remove('evolved'); delete el.dataset.ev; }
  } else if (breakRowEls[step]) {
    // Evolve's change to this row on this pass (it stays shown until the row comes round again).
    const el = breakRowEls[step];
    el.classList.toggle('evolved', !!change);
    if (change) el.dataset.ev = change;
    else delete el.dataset.ev;
  }
  if (breakNowStep >= 0) breakRowEls[breakNowStep]?.classList.remove('now');
  breakNowStep = step;
  if (step >= 0) breakRowEls[step]?.classList.add('now');
  if (slice !== null && slice !== undefined) breakNowSlice = slice;
  if (step < 0) breakNowSlice = null;
  showBreakNow();
}

function renderBreakPanel() {
  $('break-on').setAttribute('aria-pressed', String(settings.breakOn));
  $('break-on').textContent = settings.breakOn ? 'On' : 'Off';
  $('break-panel').classList.toggle('off', !settings.breakOn);
}

// Clicking the waveform: put that slice on the selected row and move to the next
// row (tracker step-entry); it also plays the slice so you hear what you picked.
/** The slice under a pointer on the waveform. */
function sliceAtPointer(e) {
  const rect = $('break-wave').getBoundingClientRect();
  return sliceAt(((e.clientX - rect.left) / rect.width) * breakBuffer.duration, breakPoints);
}

/** Switch a slice off (or back on). Off slices don't play and Evolve/Randomize skip them. */
function toggleSliceOff(slice) {
  const off = new Set(settings.breakOff || []);
  if (off.has(slice)) off.delete(slice); else off.add(slice);
  settings.breakOff = [...off].sort((a, b) => a - b);
  markOffRows();
  drawBreak();
  save();
}

// Slice lines: within this many pixels of one, a press drags it.
const LINE_GRAB = 9;
/** The slice line (index into breakPoints, never the first) near the pointer, or -1. */
function lineNear(e) {
  const rect = $('break-wave').getBoundingClientRect();
  const x = e.clientX - rect.left;
  let best = -1;
  let bestD = LINE_GRAB + 1;
  for (let k = 1; k < breakPoints.length; k++) {
    const d = Math.abs((breakPoints[k] / breakBuffer.duration) * rect.width - x);
    if (d < bestD) { best = k; bestD = d; }
  }
  return best;
}
let lineDrag = null; // {k, moved}
$('break-wave').addEventListener('pointerdown', (e) => {
  if (!breakBuffer || e.button > 0 || e.shiftKey) return;
  const k = lineNear(e);
  if (k < 0) return;
  lineDrag = { k, x: e.clientX, moved: false };
  $('break-wave').setPointerCapture(e.pointerId);
});
$('break-wave').addEventListener('pointermove', (e) => {
  if (!breakBuffer) return;
  if (!lineDrag) {
    $('break-wave').style.cursor = !e.buttons && lineNear(e) > 0 ? 'ew-resize' : ''; // a line under the mouse
    return;
  }
  if (!lineDrag.moved && Math.abs(e.clientX - lineDrag.x) < 3) return;
  lineDrag.moved = true;
  if (breakPress) { clearTimeout(breakPress.timer); breakPress = null; }
  const rect = $('break-wave').getBoundingClientRect();
  const t = ((e.clientX - rect.left) / rect.width) * breakBuffer.duration;
  const { k } = lineDrag;
  const gap = 0.01; // a slice stays at least 10 ms long
  const lo = breakPoints[k - 1] + gap;
  const hi = (k + 1 < breakPoints.length ? breakPoints[k + 1] : breakBuffer.duration) - gap;
  breakPoints[k] = Math.min(hi, Math.max(lo, t));
  drawBreak();
});
const endLineDrag = () => {
  if (!lineDrag) return false;
  const was = lineDrag;
  lineDrag = null;
  if (!was.moved) return false; // a tap on a line: plays, as anywhere else
  // Keep them, for this break, trim and slicing.
  settings.breakCustom = { key: slicingKey(), points: breakPoints.map((p) => p / breakBuffer.duration) };
  $('break-points-reset').hidden = false;
  if (settings.breakPatternAuto) { settings.breakPattern = orderedPattern(); buildBreakRows(); }
  save();
  return true;
};
$('break-wave').addEventListener('pointerup', () => { if (endLineDrag()) lineDragJustEnded = true; });
$('break-wave').addEventListener('pointercancel', () => { endLineDrag(); });
let lineDragJustEnded = false; // the click after a drag isn't a tap
$('break-points-reset').addEventListener('click', () => {
  settings.breakCustom = null;
  computeBreakPoints();
  drawBreak();
  save();
});

// Long press (for touch screens, where there's no Shift): the same as Shift-click.
let breakPress = null; // {timer, x, y, done}
$('break-wave').addEventListener('pointerdown', (e) => {
  if (!breakBuffer || e.button > 0) return;
  const slice = sliceAtPointer(e);
  breakPress = { x: e.clientX, y: e.clientY, done: false };
  breakPress.timer = setTimeout(() => {
    breakPress.done = true; // the click that follows mustn't also write the slice
    toggleSliceOff(slice);
    navigator.vibrate?.(15);
  }, 500);
});
$('break-wave').addEventListener('pointermove', (e) => {
  if (breakPress && !breakPress.done && Math.hypot(e.clientX - breakPress.x, e.clientY - breakPress.y) > 10) {
    clearTimeout(breakPress.timer); // moving (e.g. scrolling): not a press
    breakPress = null;
  }
});
for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
  $('break-wave').addEventListener(type, () => { if (breakPress && !breakPress.done) { clearTimeout(breakPress.timer); breakPress = null; } });
}
// Deleting a slice line (double-click, or right-click with a mouse): the slices either side join,
// and the pattern's slice numbers on that break follow (later ones move down one).
let wavePointer = 'mouse';
$('break-wave').addEventListener('pointerdown', (e) => { wavePointer = e.pointerType; });
function deleteSliceLine(k) {
  if (!breakBuffer || k < 1 || k >= breakPoints.length) return;
  breakPoints.splice(k, 1);
  settings.breakCustom = { key: slicingKey(), points: breakPoints.map((p) => p / breakBuffer.duration) };
  settings.breakOff = removeSliceOff(settings.breakOff, k);
  settings.breakPattern = removeSliceMarker(settings.breakPattern, k, editBreak);
  for (const [slot, rows] of Object.entries(settings.breakSlots || {})) {
    if (Array.isArray(rows)) settings.breakSlots[slot] = removeSliceMarker(rows, k, editBreak);
  }
  if (settings.breakPatternAuto && editBreak === 1) settings.breakPattern = orderedPattern();
  $('break-points-reset').hidden = false;
  buildBreakRows();
  markOffRows();
  drawBreak();
  updateBreakStatus();
  renderPadButtons(); // (a pad on a slice past the end goes dim)
  save();
}
$('break-wave').addEventListener('dblclick', (e) => {
  const k = breakBuffer ? lineNear(e) : -1;
  if (k > 0) { e.preventDefault(); deleteSliceLine(k); }
});
$('break-wave').addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (wavePointer !== 'mouse' || !breakBuffer) return; // (a long press on a touch screen switches a slice off instead)
  const k = lineNear(e);
  if (k > 0) deleteSliceLine(k);
});

$('break-wave').addEventListener('click', (e) => {
  if (!breakBuffer) return;
  if (lineDragJustEnded) { lineDragJustEnded = false; return; } // that was a line being moved
  if (breakPress?.done) { breakPress = null; return; } // that was a long press
  breakPress = null;
  const slice = sliceAtPointer(e);
  if (e.shiftKey) {
    toggleSliceOff(slice);
    return;
  }
  ensureAudio();
  breakPlayer?.trigger(ctx.currentTime + 0.01, {
    offset: breakPoints[slice],
    duration: (slice + 1 < breakPoints.length ? breakPoints[slice + 1] : breakBuffer.duration) - breakPoints[slice],
    rate: fitRate(breakBuffer.duration, settings.breakBars, currentBpm(), settings.breakPitch, settings.breakFit),
  });
  // Just heard: the tracker is left as it is (rows choose their slices in their own menus).
});

$('break-on').addEventListener('click', () => {
  settings.breakOn = !settings.breakOn;
  if (settings.breakOn) {
    ensureAudio();
    if (!playing && settings.sync === 'internal') setPlaying(true);
  } else if (ctx) {
    for (const p of new Set([breakPlayer, parked.player, ...trackPlayers])) p?.halt(ctx.currentTime);
    haltTrackSamples(ctx.currentTime);
    showBreakStep(-1, null);
  } else {
    showBreakStep(-1, null);
  }
  renderBreakPanel();
  save();
});
for (const n of SLICE_COUNTS) $('break-slices').add(new Option(String(n), String(n)));
for (const n of BREAK_STEPS) $('break-steps').add(new Option(`${n} (${n / 16} bar${n > 16 ? 's' : ''})`, String(n)));
for (const n of BREAK_BARS) $('break-bars').add(new Option(`${n} bar${n > 1 ? 's' : ''}`, String(n)));
bindSelect('break-mode', 'breakSliceMode', [['equal', 'Equal'], ['transient', 'On the hits']], () => computeBreakPoints());
bindSelect('break-slices', 'breakSlices', null, () => computeBreakPoints());
let sensitivityTimer;
bindRange('break-sensitivity', 'breakSensitivity', (v) => `${v}%`, () => {
  clearTimeout(sensitivityTimer);
  sensitivityTimer = setTimeout(computeBreakPoints, 120); // re-detect once the slider settles
});
bindSelect('break-steps', 'breakSteps', null, () => {
  settings.breakPattern = settings.breakPatternAuto ? orderedPattern() : resizePattern(settings.breakPattern, settings.breakSteps);
  buildBreakRows();
  renderBreakStepsFold(); // its label counts them
});
bindSelect('break-bars', 'breakBars', null, () => {
  // An in-order pattern needs room for the whole break: lengthen it (never shorten) if needed.
  const want = settings.breakBars * 16;
  if (editBreak === 1 && settings.breakPatternAuto && settings.breakSteps < want) {
    settings.breakSteps = BREAK_STEPS.find((n) => n >= want) || BREAK_STEPS[BREAK_STEPS.length - 1];
    $('break-steps').value = String(settings.breakSteps);
  }
  if (settings.breakPatternAuto) { settings.breakPattern = orderedPattern(); buildBreakRows(); }
  updateBreakStatus();
});
$('break-fit').checked = settings.breakFit;
$('break-fit').addEventListener('change', () => { settings.breakFit = $('break-fit').checked; save(); });
onRecall(() => { $('break-fit').checked = !!settings.breakFit; });
$('break-roll-hold').checked = settings.breakRollHold;
$('break-roll-hold').addEventListener('change', () => { settings.breakRollHold = $('break-roll-hold').checked; save(); });
onRecall(() => { $('break-roll-hold').checked = settings.breakRollHold; });
bindRange('break-pitch', 'breakPitch', (v) => `${v > 0 ? '+' : ''}${v.toFixed(1)} st`);
bindRange('break-level', 'breakLevel', (v) => `${v}%`, () => { applyFaders(); breakVolumesNow = null; });
bindRange('break-track1-level', 'breakTrack1Level', (v) => `${v}%`, (v) => { breakPlayer?.setLevel(v / 100); breakVolumesNow = null; });
bindRange('break-evolve', 'breakEvolve', (v) => (v ? `${v}%` : 'off'));
bindSelect('break-evolve-rolls', 'breakEvolveRolls', [['fast', '32nds'], ['sixteenths', '16ths'], ['eighths', '8ths']], () => { breakStutter = null; break2Stutter = null; });
$('break-evolve-reverse').checked = settings.breakEvolveReverse !== false;
$('break-evolve-reverse').addEventListener('change', () => { settings.breakEvolveReverse = $('break-evolve-reverse').checked; save(); });
onRecall(() => { $('break-evolve-reverse').checked = settings.breakEvolveReverse !== false; });
/**
 * In order / Chop / Randomize for Tracks 2–4: the track filled from the sample chosen in
 * Samples, using its slices (or the whole sample, if it isn't sliced). In order places each
 * slice on the 16th nearest where it falls in the sample, as long as the sample lasts at the
 * tempo (its Loop is bars when fitted, else its own length), repeating.
 */
function sampleTrackPattern(gen, n) {
  const s = trackSamples[n];
  const steps = settings.breakSteps;
  const points = s.points || [0];
  const c = slicingOf(n);
  const stepSec = 60 / currentBpm() / 4;
  const loopSteps = c.fit ? c.bars * 16 : Math.max(1, Math.round(s.buffer.duration / sampleRate(n) / stepSec));
  const ordered = () => inOrder(steps, points, s.buffer.duration, loopSteps);
  const rows = gen === 'order' ? ordered() : gen === 'chop' ? chop(ordered()) : randomize(steps, points.length);
  // Each generated row (slice k) becomes a cell playing sample n, slice k.
  return rows.map((r) => {
    const { tracks, ...fields } = migrateRow(r);
    return r.slice === null || r.slice === undefined ? { ...emptyCell(), ...fields, slice: null, part: null }
      : { ...emptyCell(), ...fields, slice: n - 1, part: s.points ? r.slice : null };
  });
}

/** In order / Chop / Randomize for the Break 2 track: from the second break's slices. */
function break2TrackCells(gen) {
  const b = breakAudio(2);
  const steps = settings.breakSteps;
  const dur = b.buffer ? b.buffer.duration : 1;
  const slices = b.off.length ? usableSlices(b.points.length, b.off) : b.points.length;
  const ordered = () => inOrder(steps, b.points, dur, b.bars * 16);
  const rows = gen === 'order' ? ordered() : gen === 'chop' ? chop(ordered()) : randomize(steps, slices);
  return rows.map((r) => { const { tracks, b2, ...cell } = migrateRow(r); return { ...emptyCell(), ...cell, part: null }; });
}
function setB2Cells(cells) {
  settings.breakPattern = settings.breakPattern.map((r, i) => ({ ...r, b2: cells[i] || emptyCell() }));
}
/** A break newly loaded as Break 2: its track in order, if there's nothing on it yet. */
function fillB2InOrderIfEmpty() {
  if (trackColumn(settings.breakPattern, B2_TRACK).some(isFilled)) { buildBreakRows(); return; }
  setB2Cells(break2TrackCells('order'));
  buildBreakRows();
}

document.querySelectorAll('[data-gen]').forEach((b) => b.addEventListener('click', () => {
  const steps = settings.breakSteps;
  if (trackView === B2_TRACK) {
    if (b.dataset.gen === 'clear') setB2Cells([]);
    else if (!breakAudio(2).buffer) { updateBreakStatus('Load a second break first (Editing: Break 2, then Load break…, Folder… or Demo).'); return; }
    else setB2Cells(break2TrackCells(b.dataset.gen));
    buildBreakRows();
    save();
    return;
  }
  if (isSampleTrack() && b.dataset.gen !== 'clear') {
    const n = Number($('track-slot').value);
    if (!trackSamples[n]?.buffer) { updateBreakStatus(`Sample ${trackView - 1}: load a sample into S${n} (Samples) first.`); return; }
    const cells = sampleTrackPattern(b.dataset.gen, n);
    settings.breakPattern = settings.breakPattern.map((r, i) => ({ ...r, tracks: r.tracks.map((c, k) => (k === trackView - 2 ? cells[i] : c)) }));
    updateBreakStatus(`Sample ${trackView - 1}: ${b.textContent.trim()} from S${n}${trackSamples[n].points ? ` (${trackSamples[n].points.length} slices)` : ' (unsliced: the whole sample)'}.`);
    buildBreakRows();
    save();
    return;
  }
  settings.breakPattern = {
    order: () => orderedPattern(),
    chop: () => chop(orderedPattern()),
    random: () => { const b1 = breakAudio(1); return keepTracks(randomize(steps, b1.off.length ? usableSlices(b1.points.length, b1.off) : b1.points.length), settings.breakPattern); },
    // Clear empties the track on show (Track 1: the slices; the others: their samples).
    clear: () => (trackView === 1
      ? keepTracks(resizePattern([], steps), settings.breakPattern)
      : settings.breakPattern.map((r) => ({ ...r, tracks: r.tracks.map((c, k) => (k === trackView - 2 ? emptyCell() : c)) }))),
  }[b.dataset.gen]();
  if (b.dataset.gen !== 'clear' || trackView === 1) settings.breakPatternAuto = b.dataset.gen === 'order';
  buildBreakRows();
  save();
}));
$('break-load').addEventListener('click', () => $('break-file').click());

// ---- Each folder break's own settings, remembered by its path in the folder.
const BREAK_FILE_KEYS = ['breakTrim', 'breakBars', 'breakFit', 'breakPitch', 'breakSliceMode', 'breakSlices', 'breakSensitivity', 'breakCustom'];
if (!settings.breakLibSettings || typeof settings.breakLibSettings !== 'object') settings.breakLibSettings = {};
function rememberBreakSettings() {
  const path = settings.breakLibLast;
  if (!path) return;
  const entry = settings.breakLibSettings[path] || {};
  entry.break = Object.fromEntries(BREAK_FILE_KEYS.map((k) => [k, structuredClone(settings[k])]));
  settings.breakLibSettings[path] = entry;
}
function applyBreakFileSettings(mem) {
  for (const k of BREAK_FILE_KEYS) if (mem[k] !== undefined) settings[k] = structuredClone(mem[k]);
  // The controls show them.
  $('break-mode').value = settings.breakSliceMode;
  $('break-slices').value = String(settings.breakSlices);
  $('break-sensitivity').value = String(settings.breakSensitivity);
  $('break-sensitivity-val').textContent = `${settings.breakSensitivity}%`;
  $('break-bars').value = String(settings.breakBars);
  $('break-fit').checked = settings.breakFit;
  $('break-pitch').value = String(settings.breakPitch);
  $('break-pitch-val').textContent = `${settings.breakPitch > 0 ? '+' : ''}${Number(settings.breakPitch).toFixed(1)} st`;
}
/** A sample slot's settings, kept with the folder break it holds. */
function rememberSampleSettings(n) {
  const path = settings.trackSlicing?.[n]?.path;
  if (!path) return;
  const { trim, fit, bars, pitch, mode, slices, sensitivity } = slicingOf(n);
  settings.breakLibSettings[path] = { ...(settings.breakLibSettings[path] || {}), sample: { trim, fit, bars, pitch, mode, slices, sensitivity } };
}

// ---- Your breaks folder: every audio file in it (and its folders) listed to pick from.
// Chrome / Edge on a computer: a folder handle, remembered (the browser asks again for
// permission on a later visit). Elsewhere: the folder (or files, on an iPhone) for this visit.
let breakLib = []; // [{path, file?, handle?}]
let breakDir = null;
const naturally = (a, b) => a.path.localeCompare(b.path, undefined, { numeric: true, sensitivity: 'base' });
async function listFolder(dir, prefix = '', depth = 0, out = []) {
  for await (const entry of dir.values()) {
    if (entry.name.startsWith('.')) continue;
    if (entry.kind === 'directory' && depth < 4) await listFolder(entry, `${prefix}${entry.name}/`, depth + 1, out);
    else if (entry.kind === 'file' && mayBeAudioName(entry.name)) out.push({ path: prefix + entry.name, handle: entry });
  }
  return out;
}
function renderBreakLib() {
  const box = $('break-lib-box');
  box.hidden = !breakLib.length;
  const sel = $('break-lib');
  sel.replaceChildren();
  breakLib.forEach((b, i) => sel.add(new Option(b.path.replace(/\.[a-z0-9]+$/i, ''), String(i))));
  const at = breakLib.findIndex((b) => b.path === settings.breakLibLast);
  sel.value = String(Math.max(0, at));
  $('break-lib-to-sample').textContent = `To S${Number($('track-slot').value) || 1}`;
  $('break-folder').textContent = breakDir ? `${breakDir.name}…` : 'Folder…';
}
function setBreakLib(list, dir = null, { restoring = false } = {}) {
  breakLib = list.sort(naturally);
  breakDir = dir;
  renderBreakLib();
  if (restoring) reloadFromFolder();
  updateBreakStatus(breakLib.length ? `${breakLib.length} break${breakLib.length > 1 ? 's' : ''} in ${dir ? dir.name : 'your folder'}: pick one from the list.` : 'No audio files in that folder.');
}
const libFile = async (b) => b.file || b.handle.getFile();
/**
 * The folder open again (a later visit): the break that was playing, and folder breaks in
 * the sample slots, load from it (fresh), with their settings. Until then, the copies kept in
 * this browser stand in.
 */
async function reloadFromFolder() {
  const find = (path) => breakLib.find((b) => b.path === path);
  const main = settings.breakLibLast && find(settings.breakLibLast);
  if (main) { try { await loadBreakFile(await libFile(main), { path: main.path, restore: true }); } catch { /* the copy stays */ } }
  // The other break, if it's from the folder too.
  const otherPath = (editBreak === 1 ? b2Setting : b1Setting)('breakLibLast');
  const other = otherPath && find(otherPath);
  if (other) {
    try {
      const file = await libFile(other);
      const data = await file.arrayBuffer();
      parked.source = await decodeAudioFile(data);
      parked.name = file.name;
      parked.entry = { name: file.name, data };
      prepareParked();
      renderEditBreak();
    } catch { /* the copy stays */ }
  }
  for (let n = 1; n <= TRACK_SAMPLES; n++) {
    const b = settings.trackSlicing?.[n]?.path && find(settings.trackSlicing[n].path);
    if (!b) continue;
    try {
      const data = await (await libFile(b)).arrayBuffer();
      const source = await decodeTrackSample(data);
      trackSamples[n] = { name: b.path.split('/').pop(), data, source };
      applySampleTrim(n, { quiet: true }); // its trim, fit and slicing as they were
      try { await saveTrackSample(String(n), { name: trackSamples[n].name, data }); } catch { /* copy not updated */ }
    } catch { /* the copy stays */ }
  }
  renderTrackSamples();
  buildBreakRows();
}
async function pickFromLib(i) {
  const b = breakLib[i];
  if (!b) return;
  $('break-lib').value = String(i);
  try { await loadBreakFile(await libFile(b), { path: b.path }); } catch { updateBreakStatus(`Couldn't open ${b.path} (has the folder moved?).`); }
}
$('break-lib').addEventListener('change', () => pickFromLib(Number($('break-lib').value)));
$('break-lib-prev').addEventListener('click', () => pickFromLib((Number($('break-lib').value) - 1 + breakLib.length) % breakLib.length));
$('break-lib-next').addEventListener('click', () => pickFromLib((Number($('break-lib').value) + 1) % breakLib.length));
$('break-lib-to-sample').addEventListener('click', async () => {
  const b = breakLib[Number($('break-lib').value)];
  const n = Number($('track-slot').value) || 1;
  if (!b) return;
  try {
    const ok = await setTrackSample(n, b.path.split('/').pop(), await (await libFile(b)).arrayBuffer(), { path: b.path });
    updateBreakStatus(ok ? `${b.path} is in S${n}: trim it, fit it and slice it in Samples, and play it on Tracks 2–4.` : `Couldn't read ${b.path}.`);
  } catch { updateBreakStatus(`Couldn't open ${b.path}.`); }
});
$('track-slot').addEventListener('change', () => { $('break-lib-to-sample').textContent = `To S${Number($('track-slot').value) || 1}`; });
const isTouchApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
$('break-folder').addEventListener('click', async () => {
  if (window.showDirectoryPicker) {
    try {
      // A remembered folder: ask again for permission to read it (needs this tap).
      if (breakDir && !breakLib.length && (await breakDir.requestPermission?.({ mode: 'read' })) === 'granted') {
        setBreakLib(await listFolder(breakDir), breakDir, { restoring: true });
        return;
      }
      const dir = await window.showDirectoryPicker({ id: 'arp-seq-breaks', mode: 'read' });
      try { await saveBreakFolder(dir); } catch { /* not kept: for this visit */ }
      setBreakLib(await listFolder(dir), dir);
    } catch (e) {
      if (e?.name !== 'AbortError') updateBreakStatus(`Couldn't open that folder${e?.message ? ` (${e.message})` : ''}.`);
    }
    return;
  }
  // No folder access in this browser: a folder upload (or, on an iPhone or iPad, choose the files).
  $(isTouchApple ? 'break-files-input' : 'break-folder-input').click();
});
for (const id of ['break-folder-input', 'break-files-input']) {
  $(id).addEventListener('change', () => {
    const files = [...$(id).files].filter((f) => looksLikeAudio(f) && !f.name.startsWith('.'));
    $(id).value = '';
    if (!files.length) { updateBreakStatus('No audio files there.'); return; }
    setBreakLib(files.map((f) => ({ path: (f.webkitRelativePath || f.name).split('/').slice(f.webkitRelativePath ? 1 : 0).join('/'), file: f })), null, { restoring: true });
  });
}
// The remembered folder: listed straight away if the browser still allows it, else on a tap.
loadBreakFolder().then(async (dir) => {
  if (!dir) return;
  breakDir = dir;
  try {
    if ((await dir.queryPermission?.({ mode: 'read' })) === 'granted') { setBreakLib(await listFolder(dir), dir, { restoring: true }); return; }
  } catch { /* gone */ }
  renderBreakLib();
  $('break-folder').title = `Tap to open your breaks folder (${dir.name}) again`;
});
$('break-file').addEventListener('change', () => {
  loadBreakFile($('break-file').files[0]);
  $('break-file').value = '';
});
$('break-wave').addEventListener('dragover', (e) => e.preventDefault());
$('break-wave').addEventListener('drop', (e) => { e.preventDefault(); loadBreakFile(e.dataTransfer.files[0]); });
$('break-demo').addEventListener('click', async () => {
  rememberBreakSettings();
  settings.breakLibLast = '';
  settings.breakBars = 2;
  $('break-bars').value = '2';
  if (editBreak === 1) settings.breakPatternAuto = true;
  setBreak(await renderDemoBreak(), 'Demo break (synthesized)');
  breakEntry = { name: 'demo', data: null };
  if (editBreak === 2) fillB2InOrderIfEmpty();
  save();
  try { await saveBreak({ name: 'demo', data: null }, editBreak === 2 ? 'break2' : 'break'); } catch { /* ignore */ }
});
window.addEventListener('resize', () => { drawBreak(); drawTrimOverview(); });

// ---- Editing: Break 1 or Break 2. The controls, waveform, trim and pads show that break.
function renderEditBreak() {
  $('break-edit').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.break) === editBreak)));
  const other = breakAudio(editBreak === 1 ? 2 : 1);
  $('break-edit-info').textContent = other.buffer ? `Break ${editBreak === 1 ? 2 : 1}: ${other.name}` : (editBreak === 1 ? 'Break 2: none yet' : '');
  $('break-panel').classList.toggle('editing-b2', editBreak === 2);
  applyBreakFileSettings(settings); // the controls show this break's settings
  renderBreakEvolve(); // and its Evolve
  $('break-track1-level').value = String(settings.breakTrack1Level);
  $('break-track1-level-val').textContent = `${settings.breakTrack1Level}%`;
  const trimBreak = $('trim-target').querySelector('[data-target="break"]');
  if (trimBreak) trimBreak.textContent = `Break ${editBreak}`;
  if (trimTarget === 'break') renderTrim();
  const at = breakLib.findIndex((b) => b.path === settings.breakLibLast);
  if (at >= 0) $('break-lib').value = String(at);
  $('break-points-reset').hidden = !settings.breakCustom;
  updateBreakStatus();
  drawBreak();
  if (padEls.length) buildPads();
  // Show the track that plays it.
  if (!isSampleTrack()) trackView = editBreak === 2 ? B2_TRACK : 1;
  buildBreakRows();
}
/** Copy Break 1 to Break 2: its sound, trim, slicing and settings, and Track 1's pattern into the Break 2 track. */
function copyBreak1To2() {
  const one = editBreak === 1 ? { source: breakSource, name: breakName, entry: breakEntry } : { source: parked.source, name: parked.name, entry: parked.entry };
  if (!one.source) return;
  const b2Used = breakAudio(2).buffer || settings.breakPattern.some((r) => isFilled(r.b2));
  if (b2Used && !confirm('Copy Break 1 to Break 2? Break 2\'s sound, slicing and its track in this pattern are replaced.')) return;
  for (const k of BREAK_SET_KEYS) setBreakSetting(2, k, structuredClone(b1Setting(k)));
  if (editBreak === 2) {
    setBreak(one.source, one.name, { keepTrim: true });
    breakEntry = one.entry;
  } else {
    parked.source = one.source;
    parked.name = one.name;
    parked.entry = one.entry;
    if (!parked.player && ctx) parked.player = new BreakPlayer(ctx, buses.break);
    prepareParked();
  }
  if (one.entry) saveBreak(one.entry, 'break2').catch(() => {});
  // Track 1's rows, into the Break 2 track (the sample tracks stay).
  const keys = Object.keys(emptyCell());
  for (const row of settings.breakPattern) row.b2 = Object.fromEntries(keys.map((k) => [k, structuredClone(row[k] ?? emptyCell()[k])]));
  renderEditBreak();
  save();
}
$('break-copy12').addEventListener('click', copyBreak1To2);
$('break-edit').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
  selectEditBreak(Number(b.dataset.break));
  save();
}));
$('break-edit').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.break === '1')));
$('break-edit-info').textContent = 'Break 2: none yet';

$('break-sensitivity').disabled = settings.breakSliceMode !== 'transient';
$('break-slices').disabled = settings.breakSliceMode === 'transient';
buildBreakRows();
renderBreakPanel();
onRecall(() => {
  if (recallSkips(/^(break|track)/)) return; // (Worlds: the break's untouched: no rebuilding its rows)
  $('break-fit').checked = settings.breakFit;
  $('break-sensitivity').disabled = settings.breakSliceMode !== 'transient';
  $('break-slices').disabled = settings.breakSliceMode === 'transient';
  // (Its audio re-cut only if how it's cut changed: a section switch changes just the pattern.)
  if (breakSource && !recallSkips(/^break(Trim|Bars|Fit|Slice|Sensitivity|Custom|Pitch)/)) applyBreakTrim();
  else drawSoon('breakRows', buildBreakRows);
  drawSoon('breakPanel', renderBreakPanel);
});
// Your saved break, decoded without needing an audio context yet; else the demo.
// Break 2, likewise (it waits, ready, for the Break 2 track and for editing).
loadBreak('break2').then(async (stored) => {
  let buffer = null;
  let name = '';
  if (stored?.data) {
    try { buffer = await decodeAudioFile(stored.data); name = stored.name; } catch { /* unreadable: none */ }
  } else if (stored?.name === 'demo') { buffer = await renderDemoBreak(); name = 'Demo break (synthesized)'; }
  if (!buffer) return;
  const entry = { name: stored.name, data: stored.data || null };
  if (editBreak === 2) { setBreak(buffer, name, { keepTrim: true }); breakEntry = entry; return; } // being edited already
  parked.source = buffer;
  parked.name = name;
  parked.entry = entry;
  prepareParked();
  renderEditBreak();
});
loadBreak().then(async (stored) => {
  if (stored?.data) {
    try {
      const buffer = await decodeAudioFile(stored.data);
      setBreak(buffer, stored.name, { keepTrim: true });
      breakEntry = { name: stored.name, data: stored.data };
      return;
    } catch { /* fall back to the demo */ }
  }
  setBreak(await renderDemoBreak(), 'Demo break (synthesized)');
  breakEntry = { name: 'demo', data: null };
});

// ---------------------------------------------------------------- UI: song mode & slots
// Break slots: the edited slot is settings.breakPattern; the others wait in breakSlots.
const breakSlotCache = {};
function breakPatternFor(slot) {
  if (!slot || slot === settings.breakSlot || !settings.breakSlots[slot]) return settings.breakPattern;
  const stored = settings.breakSlots[slot];
  const c = breakSlotCache[slot];
  if (c && c.src === stored && c.steps === settings.breakSteps) return c.rows;
  const rows = resizePattern(stored, settings.breakSteps);
  breakSlotCache[slot] = { src: stored, steps: settings.breakSteps, rows };
  return rows;
}

// A break slot's Evolve settings (the edited slot's are the live ones).
// Each slot's Evolve (both breaks') and volumes.
const breakVariationNow = () => ({
  evolve: b1Setting('breakEvolve'), rolls: b1Setting('breakEvolveRolls'), reverse: b1Setting('breakEvolveReverse'),
  evolve2: b2Setting('breakEvolve'), rolls2: b2Setting('breakEvolveRolls'), reverse2: b2Setting('breakEvolveReverse'),
  level: settings.breakLevel, track1: b1Setting('breakTrack1Level'),
  // …and the rest of its settings: each break's length, Fit and pitch, the steps, roll hold, the sample tracks' levels.
  bars: b1Setting('breakBars'), fit: b1Setting('breakFit'), pitch: b1Setting('breakPitch'),
  bars2: b2Setting('breakBars'), fit2: b2Setting('breakFit'), pitch2: b2Setting('breakPitch'),
  steps: settings.breakSteps, rollHold: settings.breakRollHold, trackLevels: structuredClone(settings.trackLevels || {}),
  metric: settings.breakMetric, metricOn: settings.breakMetricOn,
});
function breakSlotVariation(slot) {
  return (slot && slot !== settings.breakSlot && settings.breakSlotEvolve?.[slot]) || breakVariationNow();
}
function renderBreakEvolve() {
  for (const [id, key] of [['break-level', 'breakLevel'], ['break-track1-level', 'breakTrack1Level']]) {
    $(id).value = String(settings[key]);
    $(`${id}-val`).textContent = `${settings[key]}%`;
  }
  $('break-evolve').value = String(settings.breakEvolve);
  $('break-evolve-val').textContent = settings.breakEvolve ? `${settings.breakEvolve}%` : 'off';
  $('break-evolve-rolls').value = settings.breakEvolveRolls;
  $('break-evolve-reverse').checked = settings.breakEvolveReverse !== false;
}

const BREAK_SLOT_KEYS = [...BREAK_SET_KEYS, 'break2', 'breakSteps', 'breakRollHold', 'breakLevel', 'trackLevels', 'trackSlicing', 'breakPattern', 'breakMetric', 'breakMetricOn'];
function selectBreakSlot(slot) {
  if (slot === settings.breakSlot) return;
  const was = Object.fromEntries(BREAK_SLOT_KEYS.map((k) => [k, JSON.stringify(settings[k] ?? null)]));
  if (!settings.breakSlotEvolve || typeof settings.breakSlotEvolve !== 'object') settings.breakSlotEvolve = {};
  settings.breakSlotEvolve[settings.breakSlot] = breakVariationNow();
  const v = settings.breakSlotEvolve[slot]; // (a new slot keeps the current ones: a copy)
  delete settings.breakSlotEvolve[slot];
  if (v) {
    for (const [n, sfx] of [[1, ''], [2, '2']]) {
      if (v[`evolve${sfx}`] === undefined) continue; // (saved before Break 2 had its own)
      setBreakSetting(n, 'breakEvolve', v[`evolve${sfx}`]);
      setBreakSetting(n, 'breakEvolveRolls', v[`rolls${sfx}`]);
      setBreakSetting(n, 'breakEvolveReverse', v[`reverse${sfx}`]);
    }
    // Its volumes too (slots saved before they had them keep the current ones).
    if (Number.isFinite(v.level)) settings.breakLevel = v.level;
    if (Number.isFinite(v.track1)) { if (editBreak === 1) settings.breakTrack1Level = v.track1; else settings.break2.breakTrack1Level = v.track1; }
    // The rest (slots saved before they had them keep the current ones).
    for (const [n, sfx] of [[1, ''], [2, '2']]) {
      if (BREAK_BARS.includes(v[`bars${sfx}`])) setBreakSetting(n, 'breakBars', v[`bars${sfx}`]);
      if (typeof v[`fit${sfx}`] === 'boolean') setBreakSetting(n, 'breakFit', v[`fit${sfx}`]);
      if (Number.isFinite(v[`pitch${sfx}`])) setBreakSetting(n, 'breakPitch', v[`pitch${sfx}`]);
    }
    if (BREAK_STEPS.includes(v.steps)) settings.breakSteps = v.steps;
    if (typeof v.rollHold === 'boolean') settings.breakRollHold = v.rollHold;
    if (v.trackLevels && typeof v.trackLevels === 'object') settings.trackLevels = structuredClone(v.trackLevels);
    if (typeof v.metricOn === 'boolean') { settings.breakMetricOn = v.metricOn; settings.breakMetric = v.metric || settings.breakMetric; }
  }
  renderBreakEvolve();
  applyFaders();
  breakAudio(1).player?.setLevel(b1Setting('breakTrack1Level') / 100);
  breakStutter = null;
  break2Stutter = null;
  settings.breakSlots[settings.breakSlot] = structuredClone(settings.breakPattern);
  if (!settings.breakSlotSlicing || typeof settings.breakSlotSlicing !== 'object') settings.breakSlotSlicing = {};
  settings.breakSlotSlicing[settings.breakSlot] = slicingNow();
  prefetchSectionFiles();
  const next = settings.breakSlots[slot] ? structuredClone(settings.breakSlots[slot]) : structuredClone(settings.breakPattern);
  delete settings.breakSlots[slot];
  settings.breakSlot = slot;
  settings.breakPattern = resizePattern(next, settings.breakSteps);
  settings.breakPatternAuto = false;
  // Its slicing (a new slot keeps the current one: a copy).
  if (!settings.breakSlotSlicing || typeof settings.breakSlotSlicing !== 'object') settings.breakSlotSlicing = {};
  const cut = settings.breakSlotSlicing[slot];
  delete settings.breakSlotSlicing[slot];
  applySlicing(cut);
  drawSoon('breakRows', buildBreakRows);
  renderSlotButtons();
  // The Breakbeat's controls show the slot's settings (a section switch does this for every window itself).
  if (!barLine) {
    recallKeys = new Set(BREAK_SLOT_KEYS.filter((k) => was[k] !== JSON.stringify(settings[k] ?? null)));
    for (const fn of recallHooks) { try { fn(); } catch (err) { console.error('break slot:', err); } }
    recallKeys = null;
  }
  renderTrackSamples();
  save();
}

// ---- Each break slot (section) has its own break files, and trims and slices its own way: both breaks' and the samples'.
const SLICE_KEYS = ['breakTrim', 'breakSliceMode', 'breakSlices', 'breakSensitivity', 'breakCustom', 'breakOff'];
const TRACK_SLICE_KEYS = ['trim', 'mode', 'slices', 'sensitivity', 'fit', 'bars', 'pitch'];
function slicingNow() {
  const pick = (get) => Object.fromEntries(SLICE_KEYS.map((k) => [k, structuredClone(get(k) ?? null)]));
  const tracks = {};
  for (let n = 1; n <= TRACK_SAMPLES; n++) { const c = slicingOf(n); tracks[n] = Object.fromEntries(TRACK_SLICE_KEYS.map((k) => [k, structuredClone(c[k])])); }
  const files = { break1: keepSound(breakEntryOf(1)), break2: keepSound(breakEntryOf(2)) };
  return { b1: pick(b1Setting), b2: pick(b2Setting), tracks, files };
}
/** Break n's file as a section has it (by its sound id): loaded if it isn't the one in. */
function sectionBreakFile(n, id) {
  if (typeof id !== 'string' || id === soundId(breakEntryOf(n))) return;
  fetchSound(id).then((snd) => placeBreakSound(n, snd)).catch(() => { /* not kept any more: the break stays */ });
}
/** Every break file the sections keep (read ahead, so a switch while playing has it ready). */
function prefetchSectionFiles() {
  for (const v of Object.values(settings.breakSlotSlicing || {})) for (const id of [v?.files?.break1, v?.files?.break2]) if (typeof id === 'string') fetchSound(id).catch(() => {});
}
/** Slice as `state` says (a slot's), re-slicing only what changes. */
function applySlicing(state) {
  if (!state) return;
  // Its break files (as they load: the slicing below applies to them too, being the break's settings).
  if (state.files) for (const n of [1, 2]) sectionBreakFile(n, state.files[`break${n}`]);
  if (JSON.stringify({ ...state, files: null }) === JSON.stringify({ ...slicingNow(), files: null })) return;
  for (const [n, part] of [[1, state.b1], [2, state.b2]]) {
    if (!part) continue;
    const get = n === 1 ? b1Setting : b2Setting;
    const trimmed = JSON.stringify(get('breakTrim') ?? null) !== JSON.stringify(part.breakTrim ?? null);
    const same = SLICE_KEYS.every((k) => JSON.stringify((n === 1 ? b1Setting : b2Setting)(k) ?? null) === JSON.stringify(part[k]));
    if (same) continue;
    for (const k of SLICE_KEYS) setBreakSetting(n, k, structuredClone(part[k] ?? DEFAULTS[k]));
    if (n === editBreak) {
      const off = settings.breakOff;
      if (!settings.breakTrim) settings.breakTrim = { start: 0, end: 1 };
      if (trimmed) applyBreakTrim(); else computeBreakPoints(); // (a new trim re-slices too)
      settings.breakOff = (off || []).filter((k) => Number.isInteger(k) && k < breakPoints.length); // (its own, not cleared)
      applyBreakFileSettings(settings);
      drawBreak();
    } else prepareParked();
  }
  for (let n = 1; n <= TRACK_SAMPLES; n++) {
    const t = state.tracks?.[n];
    if (!t || TRACK_SLICE_KEYS.every((k) => JSON.stringify(slicingOf(n)[k]) === JSON.stringify(t[k]))) continue;
    const trimmed = JSON.stringify(slicingOf(n).trim) !== JSON.stringify(t.trim);
    settings.trackSlicing[n] = { ...slicingOf(n), ...t, trim: { start: 0, end: 1, ...(t.trim || {}) } };
    if (trimmed) applySampleTrim(n, { quiet: true }); else sliceTrackSample(n);
  }
  renderTrackSlicing();
  renderTrim();
  if (padEls.length) buildPads();
}

function copySlot(kind, to) {
  if (!to) return;
  if (kind === 'drum') {
    if (to === settings.drumSlot) return;
    settings.drumSlots[to] = structuredClone(currentDrumState());
  } else {
    if (to === settings.breakSlot) return;
    settings.breakSlots[to] = structuredClone(settings.breakPattern);
    if (!settings.breakSlotSlicing || typeof settings.breakSlotSlicing !== 'object') settings.breakSlotSlicing = {};
    settings.breakSlotSlicing[to] = slicingNow();
    if (!settings.breakSlotEvolve || typeof settings.breakSlotEvolve !== 'object') settings.breakSlotEvolve = {};
    settings.breakSlotEvolve[to] = breakVariationNow();
  }
  renderSlotButtons();
  save();
}

let songNowBar = -1;
function renderSlotButtons() {
  const playingSlot = settings.songOn && songNowBar >= 0 ? settings.songChain[songNowBar % settings.songChain.length] : null;
  for (const [kind, current, stored] of [['drum', settings.drumSlot, settings.drumSlots], ['break', settings.breakSlot, settings.breakSlots]]) {
    $(`${kind}-slots`).querySelectorAll('button').forEach((b) => {
      const s = b.dataset.slot;
      b.setAttribute('aria-pressed', String(s === current));
      b.classList.toggle('used', s === current || !!stored[s]);
      b.classList.toggle('playing', s === playingSlot);
    });
  }
}

/** The song as blocks: runs of bars on the same section, [{slot, start, bars}]. */
function songBlocks() {
  const out = [];
  settings.songChain.forEach((s, i) => {
    const last = out[out.length - 1];
    if (last && last.slot === s) last.bars++;
    else out.push({ slot: s, start: i, bars: 1 });
  });
  return out;
}

function renderSong() {
  $('song-on').setAttribute('aria-pressed', String(settings.songOn));
  $('song-on').textContent = settings.songOn ? 'On' : 'Off';
  $('song-panel').classList.toggle('off', !settings.songOn);
  $('song-all').checked = settings.songAll !== false;
  const wrap = $('song-chain');
  wrap.replaceChildren();
  const chain = settings.songChain;
  const edit = (fn) => { fn(); renderSong(); save(); };
  songBlocks().forEach((blk, k) => {
    const chip = document.createElement('span');
    chip.className = 'song-bar song-block';
    chip.dataset.start = String(blk.start);
    chip.dataset.bars = String(blk.bars);
    const n = document.createElement('small');
    n.textContent = String(k + 1);
    const letter = document.createElement('button');
    letter.className = 'song-letter';
    letter.textContent = blk.slot;
    letter.title = `Block ${k + 1}: section ${blk.slot} (tap to change)`;
    letter.addEventListener('click', () => edit(() => {
      const next = SLOTS[(SLOTS.indexOf(blk.slot) + 1) % SLOTS.length];
      for (let i = blk.start; i < blk.start + blk.bars; i++) chain[i] = next;
    }));
    const less = document.createElement('button');
    less.textContent = '−';
    less.title = 'One bar shorter';
    less.addEventListener('click', () => edit(() => chain.splice(blk.start + blk.bars - 1, 1)));
    const len = document.createElement('span');
    len.className = 'song-len';
    len.textContent = `${blk.bars} bar${blk.bars === 1 ? '' : 's'}`;
    const more = document.createElement('button');
    more.textContent = '+';
    more.title = 'One bar longer';
    more.addEventListener('click', () => edit(() => chain.splice(blk.start + blk.bars, 0, blk.slot)));
    const x = document.createElement('button');
    x.className = 'song-x';
    x.textContent = '×';
    x.title = `Remove block ${k + 1}`;
    x.addEventListener('click', () => edit(() => chain.splice(blk.start, blk.bars)));
    chip.append(n, letter, less, len, more, x);
    wrap.append(chip);
  });
  if (!chain.length) wrap.textContent = 'Empty: add a block below.';
  showSongBar(songNowBar);
}

function showSongBar(bar) {
  songNowBar = bar;
  const len = settings.songChain.length;
  const at = bar >= 0 && len ? bar % len : -1;
  $('song-chain').querySelectorAll('.song-block').forEach((el) => {
    const s = Number(el.dataset.start);
    el.classList.toggle('now', at >= s && at < s + Number(el.dataset.bars));
  });
  $('song-pos').textContent = at >= 0 ? `bar ${at + 1} of ${len}` : '';
  renderSlotButtons();
}

onRecall(repairSong)();
function repairSong() {
  if (!SLOTS.includes(settings.breakSlot)) settings.breakSlot = 'A';
  if (!settings.breakSlots || typeof settings.breakSlots !== 'object') settings.breakSlots = {};
  if (!settings.breakSlotEvolve || typeof settings.breakSlotEvolve !== 'object') settings.breakSlotEvolve = {};
  for (const k of Object.keys(breakSlotCache)) delete breakSlotCache[k];
  if (!Array.isArray(settings.songChain)) settings.songChain = ['A', 'A', 'B', 'A'];
  settings.songChain = settings.songChain.filter((s) => SLOTS.includes(s));
}

for (const kind of ['drum', 'break']) {
  for (const s of SLOTS) {
    const b = document.createElement('button');
    b.textContent = s;
    b.dataset.slot = s;
    b.title = `Edit pattern ${s} (a new slot starts as a copy of the current one)`;
    b.addEventListener('click', () => (kind === 'drum' ? selectDrumSlot(s) : selectBreakSlot(s)));
    $(`${kind}-slots`).append(b);
  }
  const copy = $(`${kind}-copy`);
  for (const s of SLOTS) copy.add(new Option(`Copy to ${s}`, s));
  copy.addEventListener('change', () => { copySlot(kind, copy.value); copy.value = ''; });
}
$('song-on').addEventListener('click', () => {
  settings.songOn = !settings.songOn;
  if (settings.songOn && !playing && settings.sync === 'internal') setPlaying(true);
  renderSong();
  save();
});
$('song-all').addEventListener('change', () => { settings.songAll = $('song-all').checked; save(); });
document.querySelectorAll('[data-add-bar]').forEach((b) => b.addEventListener('click', () => {
  const n = Number($('song-add-bars').value) || 4;
  for (let i = 0; i < n; i++) settings.songChain.push(b.dataset.addBar);
  renderSong();
  save();
}));
$('song-clear').addEventListener('click', () => { settings.songChain = []; renderSong(); save(); });
onRecall(() => { if (recallSkips(/^(song|drumSlot|breakSlot)/)) return; renderSong(); renderSlotButtons(); })();

// ---------------------------------------------------------------- UI: mono synth (101-style)
let monoSynth = null;
let monoCursor = 0; // where the next written step goes
let monoKeyTranspose = 0; // live transpose from held keys (Keys transpose)
let monoMidiNote = null; // the note last sent to MIDI out
let monoGateOpen = false; // is a mono note sounding (so legato has something to slide from)?
let monoNowStep = -1;
const monoStepEls = [];

// Settings key → MonoSynth parameter (and how to convert the stored value).
const MONO_PARAMS = [
  ['monoSaw', 'saw', (v) => v / 100], ['monoPulse', 'pulse', (v) => v / 100], ['monoSub', 'sub', (v) => v / 100],
  ['monoNoise', 'noise', (v) => v / 100], ['monoSubMode', 'subMode'], ['monoWidth', 'width'], ['monoPwm', 'pwm'],
  ['monoCutoff', 'cutoff'], ['monoRes', 'resonance'], ['monoEnv', 'envAmount', (v) => v / 100],
  ['monoKeyFollow', 'keyFollow', (v) => v / 100], ['monoAttack', 'attack', (v) => v / 1000],
  ['monoDecay', 'decay', (v) => v / 1000], ['monoSustain', 'sustain', (v) => v / 100],
  ['monoRelease', 'release', (v) => v / 1000], ['monoVca', 'vcaGate', (v) => v === 'gate'],
  ['monoLfoRate', 'lfoRate'], ['monoVibrato', 'vibrato', (v) => v / 100], ['monoLfoFilter', 'lfoFilter', (v) => v / 100],
  ['monoPorta', 'porta'], ['monoGlide', 'glide', (v) => v / 1000], ['monoLevel', 'level', (v) => v / 100],
];
const MONO_DEFAULTS = {
  monoSaw: 70, monoPulse: 0, monoSub: 60, monoNoise: 0, monoSubMode: 'sq1', monoWidth: 50, monoPwm: 0,
  monoCutoff: 600, monoRes: 8, monoEnv: 55, monoKeyFollow: 50, monoAttack: 3, monoDecay: 250, monoSustain: 20,
  monoRelease: 80, monoVca: 'env', monoLfoRate: 5, monoVibrato: 0, monoLfoFilter: 0, monoPorta: 'auto',
  monoGlide: 70, monoLevel: 55,
};
for (const [k, v] of Object.entries(MONO_DEFAULTS)) {
  DEFAULTS[k] ??= v; // (so Clear all and older scenes get them too)
  if (settings[k] === undefined) settings[k] = v;
}

function monoParams() {
  const p = Object.fromEntries(MONO_PARAMS.map(([key, name, conv]) => [name, conv ? conv(settings[key]) : settings[key]]));
  p.level = 1; // its Level is the bass fader
  if (pure()) p.vibrato = 0; // Pure tuning: a steady pitch
  return p;
}
function applyMono() { monoSynth?.set(monoParams()); }

// A starting line in C minor: legato slides, a tie and rests.
const DEMO_MONO = [
  noteStep(36), noteStep(48, true), noteStep(36), restStep(), noteStep(39), holdStep(), noteStep(41, true), noteStep(43),
  noteStep(36), noteStep(48), restStep(), noteStep(46, true), noteStep(43), holdStep(), noteStep(39), noteStep(41),
];
onRecall(repairMono)();
function repairMono() {
  if (!Array.isArray(settings.monoSeq)) settings.monoSeq = DEMO_MONO.map((s) => ({ ...s }));
  settings.monoSeq = settings.monoSeq
    .filter((s) => s && (s.n === null || (Number.isInteger(s.n) && s.n >= 0 && s.n < 128)))
    .slice(0, MAX_MONO_STEPS)
    .map((s) => ({ n: s.n, t: !!s.t }));
  monoCursor = settings.monoSeq.length;
}

/** Close the mono voice's gate now (sequence cleared, Mono switched off): no drone, no stuck MIDI note. */
function monoAllOff() {
  if (ctx) monoSynth?.noteOff(ctx.currentTime);
  if (monoMidiNote !== null && settings.monoMidiCh >= 0) midi.noteOff(monoMidiNote, undefined, settings.monoMidiCh);
  monoMidiNote = null;
  monoGateOpen = false;
}

// ---- Bach invention: two voices in imitation over the chords (invention.js). The arp
// (Mode: Bach invention) plays the upper voice, the Mono Synth (Play: Bach invention) the
// lower; either alone plays a single line. In 16ths, straight, whatever the Rate.
const invention = new Invention();

/** The form marks for the bar at `pulse`: the last bar of a pass through the progression
 * (or of 8 bars without one) is a cadence; the bar after it, long notes. */
function inventionInfo(pulse) {
  const bar = PPQN * 4;
  const slots = settings.progOn ? settings.progression.slice(0, settings.progLength) : [];
  const total = slots.reduce((n, s) => n + s.beats, 0) * PPQN;
  // A section is at least 8 bars: as many passes through a short progression as that takes.
  const round = total >= bar ? Math.floor(total / bar) : 0;
  const bars = round ? round * Math.ceil(8 / round) : 8;
  const span = bars * bar;
  const inRound = Math.floor((pulse % span) / bar);
  return { cadence: inRound === bars - 1, afterCadence: inRound === 0 && pulse >= span, key: inventionKey() };
}

/** The key the invention keeps to: the tuning Key (or the progression's, found on Auto), minor
 * when the progression's chord on that tonic is minor. null without one. */
function inventionKey() {
  const tonic = tonicPc();
  if (tonic === null) return null;
  const home = settings.progOn ? settings.progression.slice(0, settings.progLength).find((s) => (((s.root + progShift) % 12) + 12) % 12 === tonic && s.type !== 'rest') : null;
  return { tonic, minor: !!(home && CHORDS[home.type]?.minor) };
}

// ---- Your subject: typed (or recorded from the keyboard) as note names.
let bachRecording = false;
function applySubject() {
  const text = $('bach-subject').value.trim();
  settings.bachSubject = text;
  const status = $('bach-subject-status');
  status.classList.remove('error');
  if (!text) {
    invention.setSubject(null);
    status.textContent = 'A new subject each time you press Play.';
    return;
  }
  const r = parseSubject(text);
  if (r.error) {
    status.textContent = r.error;
    status.classList.add('error');
    return; // the last good subject stays in use
  }
  invention.setSubject(r.events); // the piece starts again from its exposition, next bar
  status.textContent = `${r.notes.length} note${r.notes.length === 1 ? '' : 's'}, ${r.length} sixteenths`
    + (r.length <= 8 ? ': answered a 5th higher to fill the bar.' : r.length < 16 ? ': the last note held to the bar line.' : '.');
}
$('bach-subject').value = settings.bachSubject || '';
$('bach-subject').addEventListener('change', () => { applySubject(); save(); });
$('bach-subject').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('bach-subject').blur(); });
$('bach-random').addEventListener('click', () => { $('bach-subject').value = ''; applySubject(); save(); });
$('bach-record').addEventListener('click', () => {
  bachRecording = !bachRecording;
  $('bach-record').setAttribute('aria-pressed', String(bachRecording));
  $('bach-record').textContent = bachRecording ? 'Recording… (tap to stop)' : 'Record';
  if (bachRecording) {
    $('bach-subject').value = '';
    $('bach-subject-status').textContent = 'Play the subject on the keyboard.';
  } else applySubject();
  save();
});
/** A key while recording the subject: typed into the box (with its octave), and heard. */
function recordSubjectNote(note) {
  const box = $('bach-subject');
  box.value = `${box.value.trim()} ${noteName(note)}`.trim();
  applySubject();
  if (settings.synthOn && synth) playVoice(note, null, 96, ctx.currentTime + 0.01, 0.25, note);
}
onRecall(() => { if (recallSkips('bachSubject')) return; $('bach-subject').value = settings.bachSubject || ''; applySubject(); });
applySubject();

// One tap to hear it: a Baroque progression, both voices, a Bach tempo, from the top.
$('bach-try').addEventListener('click', () => {
  const preset = $('prog-preset');
  preset.value = 'Bach: circle of fifths (C)';
  preset.dispatchEvent(new Event('change'));
  if (!settings.progOn) { settings.progOn = true; progIndex = -1; renderProgression(); }
  settings.monoSource = 'bach';
  $('mono-source').value = 'bach';
  // Switched on directly (their buttons would start the transport before we're ready).
  settings.monoOn = true;
  renderMonoPanel();
  settings.arpOn = true;
  renderArpOn();
  renderSoloRow();
  if (settings.sync === 'internal') {
    setBpm(84);
    if (playing) setPlaying(false);
    ensureAudio();
    invention.reset();
    setPlaying(true);
  }
  save();
});

function inventionPulse(time, pulse, pulseDuration) {
  const arpBach = settings.mode === 'bach' && settings.arpOn;
  const monoBach = settings.monoSource === 'bach' && settings.monoOn;
  if (!arpBach && !monoBach) return;
  const sixteenth = RATES['1/16'];
  if (pulse % sixteenth) return;
  const s = pulse / sixteenth;
  const chord = currentChord();
  const info = inventionInfo(pulse);
  const len16 = sixteenth * pulseDuration;
  // Who plays what: both on, the arp has the upper voice; alone, either plays it.
  const parts = arpBach && monoBach ? [['upper', 'arp'], ['lower', 'mono']] : [['upper', arpBach ? 'arp' : 'mono']];
  for (const [voice, inst] of parts) {
    const ev = invention.step(voice, s, chord, { ...info, other: invention.last.upper });
    if (!ev) continue;
    const t = human({ time, duration: len16 }).time;
    // Detached a little, as on a harpsichord; long notes held.
    const len = ev.len * len16 * (ev.len >= 4 ? 0.95 : 0.8);
    const velocity = humanLevel(ev.kind === 'subject' || ev.kind === 'inversion' ? 100 : 86);
    if (inst === 'arp') {
      const note2 = settings.osc2On && settings.osc2Mode !== 'line' ? Math.max(0, Math.min(127, ev.note + settings.osc2Transpose)) : null;
      playVoice(ev.note, note2, velocity, t, len, ev.note);
      arpTail = { note: ev.note, note2, modNote: ev.note, root: chordRoot() };
    } else {
      const n = Math.max(0, Math.min(127, ev.note + settings.monoTranspose));
      if (monoSynth && settings.synthOn) { monoSynth.noteOn(tuned(n), t, { legato: false }); monoSynth.noteOff(t + len); }
      monoRoot = chordRoot();
      if (settings.monoMidiCh >= 0) {
        midi.noteOn(n, velocity, toPerfMs(t), settings.monoMidiCh);
        midi.noteOff(n, toPerfMs(t + len), settings.monoMidiCh);
      }
    }
  }
}

// The Mono Synth's own soloist (Play: Coltrane solo): a second line, independent of the arp's.
const monoSolo = new ColtraneSolo();

/** Mono Synth, Play = Coltrane solo: its line at the Mono's Rate and sound, in mixed note values (Rhythm). */
let monoSoloCell = null; // as soloCell, for the Mono's line
function playMonoSolo(step, pulse) {
  const release = (at) => {
    if (!monoGateOpen) return;
    if (monoSynth && settings.synthOn) monoSynth.noteOff(at);
    if (settings.monoMidiCh >= 0 && monoMidiNote !== null) midi.noteOff(monoMidiNote, toPerfMs(at), settings.monoMidiCh);
    monoMidiNote = null;
    monoGateOpen = false;
  };
  const spb = PPQN / (RATES[settings.monoRate] || RATES['1/16']); // steps a beat
  const k = step.stepNumber;
  // The notes starting in this step: one, or a rhythm cell's (see soloRhythmStep).
  let here = [{ at: 0, len: 1 }];
  let base = step.time;
  if (settings.monoSoloRhythm > 0 && Number.isInteger(spb)) {
    if (!monoSoloCell || k < monoSoloCell.start || k >= monoSoloCell.start + monoSoloCell.steps) {
      const sc = soloContext(pulse, settings.monoRate, true);
      const room = Number.isFinite(sc.stepsLeft) ? sc.stepsLeft / spb : Infinity;
      const cell = k % spb === 0
        ? rhythmCell({ mix: settings.monoSoloRhythm / 100, intensity: sc.intensity, plain: 1 / spb, room })
        : { d: [1 / spb], beats: 1 / spb };
      monoSoloCell = { start: k, steps: cell.beats * spb, notes: cellNotes(cell).map((n) => ({ at: n.at * spb, len: n.len * spb })) };
    }
    const pos = k - monoSoloCell.start;
    here = monoSoloCell.notes.filter((n) => n.at >= pos - 1e-9 && n.at < pos + 1 - 1e-9).map((n) => ({ at: n.at - pos, len: n.len }));
    base = step.time - (step.delay || 0);
  }
  for (const n of here) {
    const t = base + n.at * step.duration;
    const note = monoSolo.next(currentChord(), soloContext(pulse, settings.monoRate, true));
    if (note === null) { release(t); continue; } // a breath
    const m = Math.max(0, Math.min(127, note + settings.monoTranspose));
    // With Legato on, the line slides from note to note (the 101's glide); otherwise each is struck.
    const legato = settings.monoLegato && monoGateOpen;
    if (!legato && monoGateOpen) release(t);
    if (monoSynth && settings.synthOn) monoSynth.noteOn(tuned(m), t, { legato });
    monoRoot = chordRoot();
    if (settings.monoMidiCh >= 0) {
      midi.noteOn(m, 100, toPerfMs(t), settings.monoMidiCh);
      if (legato && monoMidiNote !== null) midi.noteOff(monoMidiNote, toPerfMs(t + 0.002), settings.monoMidiCh);
    }
    monoMidiNote = m;
    monoGateOpen = true;
    // The gate (longer values held out); a phrase's last note is held on for about a beat. With
    // Legato the note stays open until the next one slides in (or the breath).
    const beat = step.duration * spb;
    const len = n.len * step.duration;
    const hold = monoSolo.ended ? Math.max(beat * 0.9, len) : len * Math.min((n.len >= spb ? Math.max(settings.monoGate, 85) : settings.monoGate) / 100, 0.98);
    if (!settings.monoLegato || monoSolo.ended) release(t + hold);
  }
}

function playMonoStep(step, pulse = 0) {
  if (settings.monoSource === 'solo') { playMonoSolo(step, pulse); return; }
  if (settings.monoSource === 'bach') return; // played by the invention (inventionPulse)
  const seq = settings.monoSeq;
  if (!seq.length) return;
  const idx = step.stepNumber % seq.length;
  const act = stepAction(seq, idx);
  // The progression's modulation carries the mono line into the new key too (Modulate all).
  const shift = settings.monoTranspose + monoKeyTranspose + (settings.progModAll ? progShift : 0);
  const t = step.time;
  const off = t + step.duration * Math.min(settings.monoGate / 100, 0.98);
  const midiOn = (n) => {
    if (settings.monoMidiCh < 0) return;
    midi.noteOn(n, 100, toPerfMs(t), settings.monoMidiCh);
  };
  const midiOff = (n, at) => {
    if (settings.monoMidiCh < 0 || n === null) return;
    midi.noteOff(n, toPerfMs(at), settings.monoMidiCh);
  };
  if (act.type === 'rest') {
    if (monoSynth && settings.synthOn) monoSynth.noteOff(t);
    midiOff(monoMidiNote, t);
    monoMidiNote = null;
    monoGateOpen = false;
  } else if (act.type === 'note' || act.type === 'legato') {
    const n = Math.max(0, Math.min(127, act.note + shift));
    // A legato step with nothing sounding (first pass after Play, or Mono just
    // switched on) has no note to slide from: strike it as a new note.
    const legato = act.type === 'legato' && monoGateOpen;
    if (monoSynth && settings.synthOn) monoSynth.noteOn(tuned(n), t, { legato });
    monoRoot = chordRoot(); // what the note was tuned to (see retuneMono)
    // MIDI: legato overlaps the old note so a mono synth slides; a new note releases first.
    if (!legato) midiOff(monoMidiNote, t);
    midiOn(n);
    if (legato) midiOff(monoMidiNote, t + 0.002);
    monoMidiNote = n;
    monoGateOpen = true;
  }
  if (act.release && monoGateOpen) {
    if (monoSynth && settings.synthOn) monoSynth.noteOff(off);
    midiOff(monoMidiNote, off);
    monoMidiNote = null;
    monoGateOpen = false;
  }
  uiEvents.push({ kind: 'mono', time: t, step: idx });
}

let monoRoot = null; // the chord root the sounding mono note is tuned to

/** Just intonation: a mono note held across a chord change glides to its tuning in the new chord. */
function retuneMono(time) {
  if (!monoGateOpen || monoMidiNote === null || !monoSynth || !settings.synthOn) return;
  const root = chordRoot();
  if (root === monoRoot) return;
  monoRoot = root;
  monoSynth.retune(tuned(monoMidiNote, root), time, 0.03);
}

/** A key while Write is armed: write it into the sequence (and hear it). */
function monoWrite(note) {
  const r = writeStep(settings.monoSeq, monoCursor, noteStep(note, settings.monoLegato));
  settings.monoSeq = r.seq;
  monoCursor = r.cursor;
  if (monoSynth && !playing) {
    monoSynth.noteOn(note, ctx.currentTime + 0.005);
    monoSynth.noteOff(ctx.currentTime + 0.25);
  }
  renderMonoSteps();
  save();
}

function monoEdit(step) {
  const r = writeStep(settings.monoSeq, monoCursor, step);
  settings.monoSeq = r.seq;
  monoCursor = r.cursor;
  renderMonoSteps();
  save();
}

function renderMonoSteps() {
  const wrap = $('mono-steps');
  wrap.replaceChildren();
  monoStepEls.length = 0;
  settings.monoSeq.forEach((s, i) => {
    const b = document.createElement('button');
    b.className = `mono-step${s.n === null ? (s.t ? ' hold' : ' rest') : ''}${s.n !== null && s.t ? ' legato' : ''}`;
    b.textContent = stepLabel(s, noteName);
    b.title = `Step ${i + 1}${s.n !== null && s.t ? ' (legato)' : ''}: click to write from here`;
    b.addEventListener('click', () => { monoCursor = i; renderMonoSteps(); });
    if (i === monoCursor) b.classList.add('cursor');
    wrap.append(b);
    monoStepEls.push(b);
  });
  const end = document.createElement('span');
  end.className = `mono-end${monoCursor >= settings.monoSeq.length ? ' cursor' : ''}`;
  end.textContent = settings.monoSeq.length < MAX_MONO_STEPS ? '+' : 'full';
  end.title = 'Writing here adds a step';
  end.addEventListener('click', () => { monoCursor = settings.monoSeq.length; renderMonoSteps(); });
  wrap.append(end);
  $('mono-status').textContent = `${settings.monoSeq.length} step${settings.monoSeq.length === 1 ? '' : 's'} · writing at step ${Math.min(monoCursor, MAX_MONO_STEPS - 1) + 1}`;
  showMonoStep(monoNowStep);
}

function showMonoStep(i) {
  if (monoNowStep !== i) monoStepEls[monoNowStep]?.classList.remove('now');
  monoNowStep = i;
  if (i >= 0) monoStepEls[i]?.classList.add('now');
  // Light the little keyboard's key for the note now sounding (ties keep the last one).
  if (i < 0) { monoKbShow(null); return; }
  const step = settings.monoSeq[i];
  if (step && step.n !== null && !step.hold) monoKbShow(step.n);
  else if (step && step.n === null && !step.t) monoKbShow(null);
}

// ---- the little keyboard: two octaves for writing the mono sequence directly.
const monoKbKeys = new Map();
let monoKbLit = null;

function buildMonoKb() {
  const kb = $('mono-kb');
  kb.replaceChildren();
  monoKbKeys.clear();
  const base = (settings.monoKbOctave + 1) * 12;
  const span = 25; // C to C, two octaves
  const isBlack = (n) => [1, 3, 6, 8, 10].includes(n % 12);
  const whites = [];
  for (let n = base; n < base + span; n++) if (!isBlack(n)) whites.push(n);
  const whiteW = 100 / whites.length;
  for (let n = base; n < base + span; n++) {
    const k = document.createElement('div');
    k.className = `key${isBlack(n) ? ' black' : ''}`;
    k.dataset.note = n;
    k.title = noteName(n);
    if (isBlack(n)) {
      const leftWhites = whites.filter((w) => w < n).length;
      k.style.left = `calc(${leftWhites * whiteW}% - ${whiteW * 0.3}%)`;
      k.style.width = `${whiteW * 0.6}%`;
    } else if (n % 12 === 0) {
      k.dataset.label = noteName(n); // C labels to find your place
    }
    kb.append(k);
    monoKbKeys.set(n, k);
  }
  $('mono-kb-oct').textContent = `${noteName(base)}–${noteName(base + span - 1)}`;
  monoKbLit = null;
}

function monoKbShow(note) {
  if (monoKbLit === note) return;
  if (monoKbLit !== null) monoKbKeys.get(monoKbLit)?.classList.remove('sounding');
  monoKbLit = note;
  if (note !== null) monoKbKeys.get(note)?.classList.add('sounding');
}

$('mono-kb').addEventListener('pointerdown', (e) => {
  const key = e.target.closest('.key');
  if (!key) return;
  e.preventDefault();
  ensureAudio();
  monoWrite(Number(key.dataset.note));
  key.classList.add('held');
  setTimeout(() => key.classList.remove('held'), 150);
});
$('mono-kb').addEventListener('contextmenu', (e) => e.preventDefault());
for (const [id, d] of [['mono-kb-down', -1], ['mono-kb-up', 1]]) {
  $(id).addEventListener('click', () => {
    settings.monoKbOctave = Math.min(6, Math.max(0, settings.monoKbOctave + d));
    buildMonoKb();
    save();
  });
}
buildMonoKb();

function renderMonoPanel() {
  for (const [id, on] of [['mono-on', settings.monoOn], ['mono-write', settings.monoArmed], ['mono-legato', settings.monoLegato]]) {
    $(id).setAttribute('aria-pressed', String(on));
  }
  $('mono-on').textContent = settings.monoOn ? 'On' : 'Off';
  $('mono-panel').classList.toggle('off', !settings.monoOn);
  $('mono-panel').classList.toggle('armed', settings.monoArmed);
}

for (const [k, v] of Object.entries({ monoOn: false, monoArmed: false, monoLegato: false, monoSource: 'seq', monoRate: '1/16', monoGate: 70, monoSoloSpace: settings.soloSpace ?? 20, monoSoloBebop: settings.soloBebop ?? 50, monoSoloRhythm: 60, monoSoloBuild: settings.soloBuild ?? '2', monoTranspose: 0, monoKeys: false, monoMidiCh: -1 })) {
  DEFAULTS[k] ??= v;
  if (settings[k] === undefined) settings[k] = v;
}
settings.monoArmed = false; // never start armed: keys would go to the sequence unexpectedly

$('mono-on').addEventListener('click', () => {
  settings.monoOn = !settings.monoOn;
  if (settings.monoOn) {
    ensureAudio();
    if (!playing && settings.sync === 'internal') setPlaying(true);
  } else {
    monoAllOff();
    showMonoStep(-1);
  }
  renderMonoPanel();
  save();
});
$('mono-write').addEventListener('click', () => {
  settings.monoArmed = !settings.monoArmed;
  if (settings.monoArmed) ensureAudio();
  renderMonoPanel();
});
$('mono-legato').addEventListener('click', () => { settings.monoLegato = !settings.monoLegato; renderMonoPanel(); save(); });
$('mono-rest').addEventListener('click', () => monoEdit(restStep()));
$('mono-tie').addEventListener('click', () => monoEdit(holdStep()));
$('mono-back').addEventListener('click', () => {
  const r = backStep(settings.monoSeq, monoCursor);
  settings.monoSeq = r.seq;
  monoCursor = r.cursor;
  renderMonoSteps();
  save();
});
confirmClick($('mono-clear'), () => {
  settings.monoSeq = [];
  monoAllOff();
  monoCursor = 0;
  renderMonoSteps();
  save();
}, { ask: 'Sure? Clear', needed: () => settings.monoSeq.length > 0 });
$('mono-demo').addEventListener('click', () => {
  settings.monoSeq = DEMO_MONO.map((s) => ({ ...s }));
  monoCursor = settings.monoSeq.length;
  renderMonoSteps();
  save();
});

bindSelect('mono-rate', 'monoRate', Object.keys(RATES).map((r) => [r, r]));
bindRange('mono-solo-space', 'monoSoloSpace', (v) => (v ? `${v}%` : 'none'));
bindRange('mono-solo-bebop', 'monoSoloBebop', (v) => (v ? `${v}%` : 'pure pentatonic'));
bindRange('mono-solo-rhythm', 'monoSoloRhythm', (v) => (v ? `${v}%` : 'one a step'), () => { monoSoloCell = null; });
bindSelect('mono-solo-build', 'monoSoloBuild', [['0', 'Steady'], ['1', 'Over 1 chorus'], ['2', 'Over 2 choruses'], ['4', 'Over 4 choruses']]);
bindSelect('mono-source', 'monoSource', [['seq', 'Sequence'], ['solo', 'Coltrane solo'], ['bach', 'Bach invention']], () => {
  monoSolo.reset();
  monoSoloCell = null;
  invention.reset();
  renderSoloRow();
  if (settings.monoSource !== 'seq') showMonoStep(-1);
});
renderSoloRow();
bindRange('mono-gate', 'monoGate', (v) => `${v}%`);
for (let t = -24; t <= 24; t++) $('mono-transpose').add(new Option(`${t > 0 ? '+' : ''}${t}`, String(t)));
bindSelect('mono-transpose', 'monoTranspose');
$('mono-keys').checked = settings.monoKeys;
$('mono-keys').addEventListener('change', () => {
  settings.monoKeys = $('mono-keys').checked;
  if (!settings.monoKeys) monoKeyTranspose = 0;
  save();
});
for (let c = 1; c <= 16; c++) $('mono-midi-ch').add(new Option(String(c), String(c - 1)));
bindSelect('mono-midi-ch', 'monoMidiCh', null, () => midi.allNotesOff());

const pct = (v) => `${v}%`;
const ms = (v) => (v < 1000 ? `${v} ms` : `${(v / 1000).toFixed(2)} s`);
bindRange('mono-saw', 'monoSaw', pct, applyMono);
bindRange('mono-pulse', 'monoPulse', pct, applyMono);
bindRange('mono-sub', 'monoSub', pct, applyMono);
bindSelect('mono-sub-mode', 'monoSubMode', Object.entries(SUB_MODES), applyMono);
bindRange('mono-noise', 'monoNoise', pct, applyMono);
bindRange('mono-width', 'monoWidth', pct, applyMono);
bindRange('mono-pwm', 'monoPwm', pct, applyMono);
bindCutoff('mono-cutoff', 'monoCutoff', applyMono);
bindRange('mono-res', 'monoRes', (v) => `${v.toFixed(1)} dB`, applyMono);
bindRange('mono-env', 'monoEnv', pct, applyMono);
bindRange('mono-keyfollow', 'monoKeyFollow', pct, applyMono);
bindLog('mono-attack', 'monoAttack', 1, 2000, ms, applyMono);
bindLog('mono-decay', 'monoDecay', 10, 3000, ms, applyMono);
bindRange('mono-sustain', 'monoSustain', pct, applyMono);
bindLog('mono-release', 'monoRelease', 5, 3000, ms, applyMono);
bindSelect('mono-vca', 'monoVca', [['env', 'Env'], ['gate', 'Gate']], applyMono);
bindRange('mono-lfo-rate', 'monoLfoRate', (v) => `${v.toFixed(1)} Hz`, applyMono);
bindRange('mono-vibrato', 'monoVibrato', pct, applyMono);
bindRange('mono-lfo-filter', 'monoLfoFilter', pct, applyMono);
bindSelect('mono-porta', 'monoPorta', Object.entries(PORTA_MODES), applyMono);
bindLog('mono-glide', 'monoGlide', 10, 1000, ms, applyMono);
bindRange('mono-level', 'monoLevel', pct, applyFaders);

renderMonoPanel();
renderMonoSteps();
onRecall(() => {
  if (recallSkips(/^mono/)) return; // (Worlds: the mono synth's untouched)
  $('mono-keys').checked = settings.monoKeys;
  if (!settings.monoKeys) monoKeyTranspose = 0;
  if (!settings.monoOn) monoAllOff();
  applyMono();
  renderMonoPanel();
  renderMonoSteps();
});

// ---------------------------------------------------------------- MIDI Learn
// Click MIDI Learn, click a control, move a knob or fader: that CC now drives it.
// Controls are found by id, or by their aria-label (sliders built in code).
let learning = false;
let learnArmed = null; // the control waiting for a CC
if (!settings.midiMap || typeof settings.midiMap !== 'object') settings.midiMap = {};
settings.midiMap = remapMidiMap(settings.midiMap); // controls that moved to the synth modules

const LEARNABLE = 'main input[type="range"], main input[type="checkbox"], main select, main button[aria-pressed], .dock input, .dock button';
function controlKey(el) {
  if (el.id) return `#${el.id}`;
  const label = el.getAttribute('aria-label');
  return label ? `@${label}` : null;
}
function controlFor(key) {
  if (key.startsWith('#')) return document.getElementById(key.slice(1));
  return document.querySelector(`[aria-label="${CSS.escape(key.slice(1))}"]`);
}
/** A control's name for people: its aria-label, its label's own words, its panel's title for On/Off. */
function controlName(el) {
  const own = el.getAttribute('aria-label');
  if (own) return own;
  const label = el.closest('label');
  const words = label ? [...label.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').trim() : '';
  if (words) return words;
  const panel = el.closest('.panel')?.querySelector('h2')?.textContent;
  return panel ? `${panel} ${el.textContent.trim()}` : el.id;
}

/** The mapping (ch:cc) for a control, if any. */
const mappingOf = (key) => Object.keys(settings.midiMap).find((k) => settings.midiMap[k] === key) || null;

function renderLearn() {
  document.body.classList.toggle('midi-learn', learning);
  $('midi-learn').setAttribute('aria-pressed', String(learning));
  $('learn-bar').hidden = !learning;
  document.querySelectorAll('.cc-mapped, .cc-armed').forEach((el) => {
    el.classList.remove('cc-mapped', 'cc-armed');
    delete el.dataset.cc;
  });
  for (const [cc, key] of Object.entries(settings.midiMap)) {
    const el = controlFor(key);
    if (!el) continue;
    el.classList.add('cc-mapped');
    const [ch, n] = cc.split(':');
    el.dataset.cc = `CC ${n} · ch ${Number(ch) + 1}`;
    if (!el.title.includes('MIDI: ')) el.title = `${el.title ? `${el.title} · ` : ''}MIDI: ${el.dataset.cc}`;
  }
  learnArmed?.classList.add('cc-armed');
  const n = Object.keys(settings.midiMap).length;
  $('learn-msg').textContent = learnArmed
    ? `Now move a knob, fader or button on your controller for "${controlName(learnArmed)}". Click it again to clear its mapping.`
    : `Click a control, then move a knob, fader or button. ${n} mapped.`;
}

function setLearning(on) {
  learning = on;
  learnArmed = null;
  renderLearn();
}

// While learning, clicking a control arms it instead of using it.
for (const type of ['pointerdown', 'click', 'mousedown']) {
  document.addEventListener(type, (e) => {
    if (!learning) return;
    const el = e.target.closest(LEARNABLE);
    if (!el || el.id === 'midi-learn' || el.closest('#learn-bar')) return;
    e.preventDefault();
    e.stopPropagation();
    if (type !== 'click') return;
    const key = controlKey(el);
    if (!key) return;
    if (learnArmed === el) {
      // Second click: forget this control's mapping.
      const cc = mappingOf(key);
      if (cc) delete settings.midiMap[cc];
      learnArmed = null;
      save();
    } else learnArmed = el;
    renderLearn();
  }, true);
}
document.addEventListener('keydown', (e) => { if (learning && e.key === 'Escape') setLearning(false); }, true);
$('midi-learn').addEventListener('click', () => setLearning(!learning));
$('learn-done').addEventListener('click', () => setLearning(false));
confirmClick($('learn-clear'), () => {
  settings.midiMap = {};
  learnArmed = null;
  save();
  renderLearn();
}, { ask: 'Sure? Clear all', needed: () => Object.keys(settings.midiMap).length > 0 });

const ccLast = new Map(); // for buttons: only the press (crossing 64) counts

/** A control change: learn it, or move whatever it's mapped to. True if it was used. */
function handleCc(ch, cc, value) {
  const id = `${ch}:${cc}`;
  if (learning && learnArmed) {
    const key = controlKey(learnArmed);
    for (const k of Object.keys(settings.midiMap)) if (settings.midiMap[k] === key) delete settings.midiMap[k]; // one CC per control
    settings.midiMap[id] = key;
    learnArmed = null;
    save();
    renderLearn();
    return true;
  }
  const key = settings.midiMap[id];
  if (!key) return false;
  const el = controlFor(key);
  if (!el || el.disabled) return true;
  const was = ccLast.get(id) ?? 0;
  ccLast.set(id, value);
  const x = value / 127;
  if (el.type === 'range') {
    const min = Number(el.min || 0);
    const max = Number(el.max || 100);
    const step = Number(el.step) || 1;
    const v = Math.round((min + x * (max - min)) / step) * step;
    if (Number(el.value) === v) return true;
    el.value = String(v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  } else if (el.tagName === 'SELECT') {
    const options = [...el.options].filter((o) => !o.disabled && !o.hidden);
    const pick = options[Math.min(options.length - 1, Math.round(x * (options.length - 1)))];
    if (!pick || pick.value === el.value) return true;
    el.value = pick.value;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  } else if (el.type === 'checkbox') {
    if (el.checked === value >= 64) return true;
    el.checked = value >= 64;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  } else if (el.hasAttribute('aria-pressed') && el.closest('.seg, .len') === null && /^(On|Off)$/.test(el.textContent.trim())) {
    // On/Off switches follow the CC: on at 64 and up.
    if ((el.getAttribute('aria-pressed') === 'true') !== value >= 64) el.click();
  } else if (value >= 64 && was < 64) {
    el.click(); // any other button: a press
  }
  return true;
}
renderLearn();

// ---------------------------------------------------------------- score player
// MIDI files you load, kept in this browser; the chosen one plays part by part through
// the synths, locked to the clock (24 pulses per quarter, mapped from the file's ticks).
const scoreFiles = {}; // id -> {name, data}
let score = null; // the parsed chosen piece: {ppq, tempo, parts, length, id}
let scoreStart = null; // clock pulse the piece started on
const scoreSounding = []; // {n, end}: score notes sounding now (for just intonation)
const SYNTH_TARGETS = SYNTHS.map((m) => [`s${m}`, `Synth ${m}`]);
const SCORE_VOICES = [...SYNTH_TARGETS, ['mono', 'Mono synth'], ['off', 'Off']];

function scoreVoices() {
  if (!score) return [];
  const saved = settings.scoreVoices[score.id] || [];
  // First part on the arp voice, second on the mono synth, any more on the chord synth.
  return score.parts.map((_, i) => targetFromOld(saved[i] || (i === 0 ? 's1' : i === 1 ? 'mono' : 's3')));
}

function chooseScore(id) {
  settings.scoreId = id;
  score = null;
  const file = scoreFiles[id];
  if (file) {
    try {
      const parsed = parseMidi(file.data);
      score = { ...parsed, id, length: id === SUNG_ID ? sungBars() * parsed.ppq * 4 : scoreLength(parsed) };
      // Monophonic voices play each note until the next starts (no overlaps cutting it off).
      score.monoParts = score.parts.map((p) => monoLengths(p.notes));
    } catch (err) {
      $('score-status').textContent = `Couldn't read ${file.name}: ${err.message}`;
    }
  }
  scoreStart = null;
  renderScore();
  save();
}

function renderScore() {
  $('score-on').setAttribute('aria-pressed', String(settings.scoreOn));
  $('score-on').textContent = settings.scoreOn ? 'On' : 'Off';
  $('score-panel').classList.toggle('off', !settings.scoreOn);
  const pick = $('score-pick');
  pick.replaceChildren();
  const ids = Object.keys(scoreFiles).sort((a, b) => scoreFiles[a].name.localeCompare(scoreFiles[b].name));
  if (!ids.length) pick.add(new Option('— load a MIDI file —', ''));
  for (const id of ids) pick.add(new Option(scoreFiles[id].name.replace(/\.midi?$/i, ''), id));
  pick.value = score ? score.id : '';
  $('score-remove').disabled = !score;
  $('score-clear').disabled = !ids.length;
  $('score-tempo').disabled = !score;
  const wrap = $('score-parts');
  wrap.replaceChildren();
  if (!score) {
    $('score-status').textContent = ids.length ? '' : 'No pieces yet.';
    return;
  }
  const voices = scoreVoices();
  score.parts.forEach((part, i) => {
    const row = document.createElement('label');
    row.className = 'score-part';
    const name = document.createElement('span');
    name.className = 'part-name';
    name.textContent = part.name;
    const lo = Math.min(...part.notes.map((n) => n.n));
    const hi = Math.max(...part.notes.map((n) => n.n));
    const info = document.createElement('span');
    info.className = 'part-info';
    info.textContent = `${part.notes.length} notes · ${noteName(lo)}–${noteName(hi)}`;
    const sel = document.createElement('select');
    sel.setAttribute('aria-label', `Synth for ${part.name}`);
    for (const [v, l] of SCORE_VOICES) sel.add(new Option(l, v));
    sel.value = voices[i];
    sel.addEventListener('change', () => {
      if (score.id === SUNG_ID) { setSungVoice(i, sel.value); return; } // a sung line: its own menu follows
      settings.scoreVoices[score.id] = scoreVoices().map((v, k) => (k === i ? sel.value : v));
      save();
      goto.update();
    });
    const goto = document.createElement('span');
    goto.className = 'goto-synths';
    goto.update = () => {
      const m = synthOf(sel.value);
      if (!SYNTHS.includes(m)) { goto.replaceChildren(); return; }
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'goto-synth';
      b.textContent = `Go to Synth ${m} →`;
      b.title = `Open Synth ${m}'s window (its sound) and scroll to it`;
      b.addEventListener('click', (e) => { e.preventDefault(); goToSynth(m); });
      goto.replaceChildren(b);
    };
    goto.update();
    row.append(name, sel, goto, info);
    wrap.append(row);
  });
  const bars = score.length / (score.ppq * 4);
  const order = pieceIds();
  const where = order.length > 1 ? `${order.indexOf(score.id) + 1} of ${order.length} · ` : '';
  $('score-status').textContent = `${where}${score.parts.length} part${score.parts.length === 1 ? '' : 's'} · ${bars} bar${bars === 1 ? '' : 's'} · written at ${tempoBpm(score.tempo)} BPM`;
}

/** Schedule the score's notes that start within this clock pulse. */
function playScorePulse(time, pulse, pulseDuration) {
  if (!score) return;
  // A piece starts on the next bar line (or straight away at the very start).
  if (scoreStart === null) scoreStart = pulse === 0 ? 0 : Math.ceil(pulse / (PPQN * 4)) * PPQN * 4;
  const p = pulse - scoreStart;
  if (p < 0) return;
  const speed = settings.scoreSpeed || 1;
  const tpp = (score.ppq / PPQN) * speed; // file ticks per clock pulse
  let from = p * tpp;
  if (from >= score.length) {
    const mode = scoreMode();
    if (mode === 'loop') from %= score.length;
    else if (mode === 'list' || mode === 'shuffle') {
      // Playlist: on to the next piece, from the next bar line (pieces end on one).
      const next = nextPieceId(mode === 'shuffle');
      if (!next) return;
      chooseScore(next);
      return playScorePulse(time, pulse, pulseDuration);
    } else return;
  }
  const to = from + tpp;
  const secPerTick = pulseDuration / tpp;
  while (scoreSounding.length && scoreSounding[0].end <= time) scoreSounding.shift();
  const voices = scoreVoices();
  const starting = [];
  score.parts.forEach((part, i) => {
    const voice = voices[i];
    if (voice === 'off') return;
    // A part on a synth with a chord engine plays its chords; on a one-line synth (or the Mono synth), one note at a time.
    const m = synthOf(targetFromOld(voice));
    const notes = m && POLY_ENGINES.has(synEngine(m)) ? part.notes : score.monoParts[i];
    for (let k = firstAtOrAfter(notes, from); k < notes.length && notes[k].t < to; k++) {
      const n = notes[k];
      const note = Math.max(0, Math.min(127, n.n + settings.scoreTranspose));
      starting.push({ voice, part: i, note, at: time + (n.t - from) * secPerTick, dur: n.d * secPerTick, vel: n.v });
    }
  });
  if (!starting.length || arrMuted.has('score')) return; // (Arr has it out: it keeps its place, silently)
  // Everything sounding together tunes together (both hands of an invention).
  for (const s of starting) scoreSounding.push({ n: s.note, end: s.at + s.dur });
  scoreSounding.sort((a, b) => a.end - b.end);
  if (!settings.synthOn || !synth) return;
  for (const s of starting) playScoreNote(s);
}

function playScoreNote({ voice, part, note, at, dur, vel }) {
  const velocity = humanLevel(vel);
  const t = settings.humanize > 0 ? at + humanizeOffset(settings.humanize / 100, dur) : at;
  if (voice === 'mono') {
    if (!monoSynth) return;
    monoSynth.noteOn(tuned(note), t, { velocity: velocity / 127 });
    monoSynth.noteOff(t + Math.max(0.02, dur));
    return;
  }
  // A synth module (each part its own line, so a one-line engine plays the part's notes legato).
  const m = synthOf(targetFromOld(voice));
  if (m) synPlay(m, tuned(note), velocity, t, Math.max(0.03, dur), { mono: `score${part}` });
}

async function addScoreFiles(files) {
  let added = 0;
  let last = null;
  for (const file of files) {
    const data = await file.arrayBuffer();
    try { parseMidi(data); } catch (err) { $('score-status').textContent = `${file.name}: ${err.message}`; continue; }
    const id = `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    scoreFiles[id] = { name: file.name, data };
    try { await saveScore(id, scoreFiles[id]); } catch { /* storage unavailable: kept for this visit */ }
    added++;
    last = id;
  }
  if (last) chooseScore(last);
  if (added) $('score-status').textContent = `Added ${added} piece${added === 1 ? '' : 's'}. ` + $('score-status').textContent;
}

$('score-on').addEventListener('click', () => {
  settings.scoreOn = !settings.scoreOn;
  scoreStart = null;
  if (settings.scoreOn) {
    ensureAudio();
    if (!playing && settings.sync === 'internal') setPlaying(true);
  }
  renderScore();
  save();
});
$('score-pick').addEventListener('change', () => chooseScore($('score-pick').value));
$('score-load').addEventListener('click', () => $('score-file').click());
$('score-file').addEventListener('change', async () => {
  await addScoreFiles([...$('score-file').files]);
  $('score-file').value = '';
});
confirmClick($('score-remove'), async () => {
  if (!score) return;
  const id = score.id;
  delete scoreFiles[id];
  if (id === SUNG_ID) settings.sungLines = [];
  delete settings.scoreVoices[id];
  try { await deleteScore(id); } catch { /* ignore */ }
  chooseScore(Object.keys(scoreFiles)[0] || '');
}, { ask: 'Sure? Remove' });
confirmClick($('score-clear'), async () => {
  for (const id of Object.keys(scoreFiles)) delete scoreFiles[id];
  settings.sungLines = [];
  settings.scoreVoices = {};
  scoreSounding.length = 0;
  try { await clearScores(); } catch { /* nothing stored */ }
  chooseScore('');
  $('score-status').textContent = 'All MIDI files cleared.';
}, { ask: 'Sure? Clear all', needed: () => Object.keys(scoreFiles).length > 0 });
$('score-tempo').addEventListener('click', () => { if (score) setBpm(tempoBpm(score.tempo)); });
for (let t = -24; t <= 24; t++) $('score-transpose').add(new Option(`${t > 0 ? '+' : ''}${t}`, String(t)));
bindSelect('score-transpose', 'scoreTranspose');
bindSelect('score-speed', 'scoreSpeed', [['0.5', '½×'], ['0.75', '¾×'], ['1', '1×'], ['1.5', '1½×'], ['2', '2×']]);
// ---- Image synth (imagesynth.js): the picture on the canvas, played left to right over
// imgBars, a 32nd note a column; each row a tuned oscillator, loud as it's bright.
let imgSynth = null;
let imgMatrix = null;
let imgKey = ''; // the key the rows were last tuned to (Scale: Key follows it)
const IMG_COL_PULSES = PPQN / 8; // a column per 32nd note
const imgCanvas = $('img-canvas');
const imgG = imgCanvas.getContext('2d', { willReadFrequently: true });
const imgCols = () => settings.imgBars * 32;
/** The chord sounding just now, as pitch classes (the progression's, else the keys held), or null. */
function imgChordPcs() {
  const c = currentChord();
  return c && CHORDS[c.type] ? CHORDS[c.type].intervals.map((i) => (c.root + i) % 12) : null;
}
function imgNotes() {
  const key = inventionKey() || { tonic: 0, minor: false };
  return rowNotes(settings.imgRows, {
    low: settings.imgLow, scale: settings.imgScale, octaves: settings.imgOctaves, tonic: key.tonic, minor: key.minor,
    chord: settings.imgScale === 'chord' ? imgChordPcs() : null,
  });
}
let imgChordId = ''; // the chord the rows are tuned to (Scale: The chord)
/** Read the picture into the grid of loudnesses (after any change to it, or to Rows, Length, Contrast, Invert). */
function imgAnalyse() {
  const { data, width, height } = imgG.getImageData(0, 0, imgCanvas.width, imgCanvas.height);
  imgMatrix = imageToMatrix(data, width, height, settings.imgRows, imgCols(), { gamma: settings.imgGamma / 100, invert: settings.imgInvert });
  imgControlAnalyse();
  renderImgView();
}
/** Picture, or Spectrogram: what it plays, each row at its pitch, over the picture (which still takes the painting). */
function renderImgView() {
  const spectro = settings.imgView === 'spectro';
  $('img-view').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.view === 'spectro') === spectro)));
  const view = $('img-spectro');
  view.hidden = !spectro;
  if (!spectro || !imgMatrix) return;
  const box = imgCanvas.getBoundingClientRect();
  if (!box.width) return; // folded away: drawn when it opens
  const dpr = window.devicePixelRatio || 1;
  const w = Math.round(box.width * dpr);
  const h = Math.round(box.height * dpr);
  if (view.width !== w || view.height !== h) { view.width = w; view.height = h; }
  const g = view.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  // No axis strip: the labels go over the left edge, so the columns line up with the playhead.
  drawSpectrogram(g, w, h, imgMatrix, imgNotes(), { colsPerBar: 32, axis: 0, label: noteName, scale: dpr });
}
$('img-view').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { settings.imgView = b.dataset.view; renderImgView(); save(); }));
window.addEventListener('resize', () => renderImgView());
let imgAnalyseTimer = 0;
let imgPending = false; // changed, and not yet read (it is 60 ms after the last change)
const imgChanged = ({ store = true } = {}) => {
  clearTimeout(imgAnalyseTimer);
  imgPending = true;
  imgAnalyseTimer = setTimeout(() => {
    imgPending = false;
    imgAnalyse();
    const url = imgCanvas.toDataURL('image/png');
    notePicture(url);
    if (store) { try { saveImage(url); } catch { /* storage unavailable */ } }
  }, 60);
};

// ---- The picture with the scenes: a scene keeps the picture it was saved with, by a fingerprint of
// it (a picture many scenes share is kept once), in the scenes' database (IndexedDB).
let pictureNow = null; // the picture now: {id, url (a PNG data URL)}
/** A fingerprint of a picture (cyrb53 of its data URL, and its length). */
function pictureId(url) {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < url.length; i++) {
    const ch = url.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)}-${url.length.toString(36)}`;
}
function notePicture(url) { pictureNow = { id: pictureId(url), url }; }
const picturesKept = new Set(); // kept in the database this visit
/** Keep the picture as it is now, for a scene: its id (null if there's none yet). */
function keepPicture() {
  if (imgPending) { // (changed in the last moment: read it now)
    clearTimeout(imgAnalyseTimer);
    imgPending = false;
    imgAnalyse();
    const url = imgCanvas.toDataURL('image/png');
    notePicture(url);
    try { saveImage(url); } catch { /* storage unavailable */ }
  }
  if (!pictureNow) return null;
  const { id, url } = pictureNow;
  if (!picturesKept.has(id)) {
    picturesKept.add(id);
    saveData(`picture:${id}`, url).catch(() => picturesKept.delete(id));
  }
  return id;
}
let pictureWanted = null; // the picture a recall asked for (the last one wins)
/** A recalled scene's picture (by its id): it takes over a moment later, once read (Undo in the Image window brings the last one back). */
function recallPicture(id) {
  pictureWanted = id;
  if (!id || id === pictureNow?.id) return;
  loadData(`picture:${id}`).then((url) => {
    if (typeof url !== 'string' || pictureWanted !== id) return;
    const im = new Image();
    im.onload = () => {
      if (pictureWanted !== id) return;
      imgBefore();
      imgG.fillStyle = '#000';
      imgG.fillRect(0, 0, imgCanvas.width, imgCanvas.height);
      imgG.drawImage(im, 0, 0, imgCanvas.width, imgCanvas.height);
      $('img-status').textContent = '';
      imgChanged();
    };
    im.src = url;
  });
}
// ---- The sounds with the scenes: a scene keeps the breaks (Break 1 and 2), the "Your samples"
// rows and the Breakbeat's samples (S1–8) it was saved with, each by a fingerprint of its file
// (a sound many scenes share is kept once), in the scenes' database (IndexedDB).
const soundIds = new WeakMap(); // a file's bytes -> its fingerprint
/** A sound's fingerprint (a hash of its bytes, and their length); 'demo' for the synthesized break. */
function soundId(entry) {
  if (!entry) return null;
  const data = entry.data;
  if (!(data instanceof ArrayBuffer)) return entry.name === 'demo' ? 'demo' : null;
  let id = soundIds.get(data);
  if (id) return id;
  const n4 = data.byteLength >> 2;
  const words = new Uint32Array(data, 0, n4);
  const tail = new Uint8Array(data, n4 * 4);
  let h1 = 0xdeadbeef ^ data.byteLength;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < n4; i++) {
    const w = words[i];
    h1 = Math.imul(h1 ^ w, 2654435761);
    h2 = Math.imul(h2 ^ w, 1597334677);
  }
  for (let i = 0; i < tail.length; i++) {
    h1 = Math.imul(h1 ^ tail[i], 2654435761);
    h2 = Math.imul(h2 ^ tail[i], 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  id = `${(4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)}-${data.byteLength.toString(36)}`;
  soundIds.set(data, id);
  return id;
}
const soundsKept = new Set(); // used this visit (kept from the tidy-up)
const soundsStored = new Set(); // in the database already (not written again)
listData('sound:').then((keys) => { for (const k of keys) soundsStored.add(k.slice('sound:'.length)); });
function keepSound(entry) {
  const id = soundId(entry);
  if (!id || id === 'demo') return id;
  soundsKept.add(id);
  if (!soundsStored.has(id)) {
    soundsStored.add(id);
    saveData(`sound:${id}`, { name: entry.name, data: entry.data }).catch(() => soundsStored.delete(id));
  }
  return id;
}
const breakEntryOf = (n) => (n === editBreak ? breakEntry : parked.entry);
/** A sound ({name, data, buffer}) in as break n, with that break's settings (trim, slicing) as they are. */
function placeBreakSound(n, s) {
  const entry = { name: s.name, data: s.data };
  const name = s.data ? s.name : 'Demo break (synthesized)';
  if (n === editBreak) {
    setBreak(s.buffer, name, { keepTrim: true });
    breakEntry = entry;
  } else {
    parked.source = s.buffer;
    parked.name = name;
    parked.entry = entry;
    if (!parked.player && ctx) parked.player = new BreakPlayer(ctx, buses.break);
    prepareParked();
  }
  renderEditBreak();
  saveBreak(entry, n === 2 ? 'break2' : 'break').catch(() => {});
}
/** The break files a settings object's sections keep (sound ids). */
const sectionSounds = (st) => Object.values(st?.breakSlotSlicing && typeof st.breakSlotSlicing === 'object' ? st.breakSlotSlicing : {})
  .flatMap((v) => [v?.files?.break1, v?.files?.break2]).filter((id) => typeof id === 'string');
/** Keep the sounds as they are now, for a scene: their ids. */
function keepSounds() {
  const out = { break1: keepSound(breakEntryOf(1)), break2: keepSound(breakEntryOf(2)), kit: {}, track: {} };
  for (const [slot, e] of Object.entries(sampleStore)) { const id = keepSound(e); if (id) out.kit[slot] = id; }
  for (const [n, e] of Object.entries(trackSamples)) { const id = keepSound(e); if (id) out.track[n] = id; }
  return out;
}
/** Every sound id a scene's sounds use. */
const soundsUsed = (sounds) => (sounds && typeof sounds === 'object'
  ? [sounds.break1, sounds.break2, ...Object.values(sounds.kit || {}), ...Object.values(sounds.track || {})].filter((id) => typeof id === 'string')
  : []);

// Read and decoded ahead (from when a recall's asked for, so they're ready by its bar).
const soundsAhead = new Map(); // id -> Promise of {name, data, buffer}
function fetchSound(id) {
  let p = soundsAhead.get(id);
  if (!p) {
    p = id === 'demo'
      ? renderDemoBreak().then((buffer) => ({ name: 'demo', data: null, buffer }))
      : loadData(`sound:${id}`).then(async (e) => {
        if (!(e?.data instanceof ArrayBuffer)) throw new Error('missing');
        soundIds.set(e.data, id);
        return { name: String(e.name || 'sound'), data: e.data, buffer: await decodeAudioFile(e.data) };
      });
    soundsAhead.set(id, p);
    p.catch(() => soundsAhead.delete(id));
  }
  return p;
}
/** What a scene's sounds would change: [kind, key, id or null (empty it)]. */
function soundChanges(sounds) {
  const out = [];
  for (const n of [1, 2]) {
    const id = sounds[`break${n}`];
    if (typeof id === 'string' && id !== soundId(breakEntryOf(n))) out.push(['break', n, id]);
  }
  const kit = sounds.kit && typeof sounds.kit === 'object' ? sounds.kit : {};
  for (const slot of new Set([...Object.keys(sampleStore), ...Object.keys(kit)])) {
    const id = typeof kit[slot] === 'string' ? kit[slot] : null;
    if (id !== soundId(sampleStore[slot])) out.push(['kit', slot, id]);
  }
  const track = sounds.track && typeof sounds.track === 'object' ? sounds.track : {};
  for (const k of new Set([...Object.keys(trackSamples), ...Object.keys(track)])) {
    const n = Number(k);
    if (!(n >= 1 && n <= TRACK_SAMPLES)) continue;
    const id = typeof track[k] === 'string' ? track[k] : null;
    if (id !== soundId(trackSamples[n])) out.push(['track', n, id]);
  }
  return out;
}
function prefetchSounds(sounds) {
  if (!sounds || typeof sounds !== 'object') return;
  for (const [, , id] of soundChanges(sounds)) if (id) fetchSound(id).catch(() => {});
}
let soundsRecall = 0; // the latest recall (an earlier one's late arrivals don't land)
/**
 * A recalled scene's sounds: emptied rows go at once, the others come in as they're read
 * (straight away if they were read ahead). Each is kept as the one to load next time too.
 */
function recallSounds(sounds) {
  const token = ++soundsRecall;
  const changes = soundChanges(sounds);
  const wanted = new Set(changes.map(([, , id]) => id).filter(Boolean));
  for (const id of soundsAhead.keys()) if (!wanted.has(id)) soundsAhead.delete(id);
  let trackTouched = false;
  let kitTouched = false;
  const done = () => {
    if (trackTouched) { renderTrackSamples(); buildBreakRows(); }
    if (kitTouched) { renderDrumGrid(); updateSampleStatus(); }
  };
  for (const [kind, key, id] of changes) {
    if (id) continue;
    if (kind === 'kit') {
      delete sampleStore[key];
      drums?.setSample(key, null);
      deleteSample(key).catch(() => {});
    } else if (kind === 'track') {
      delete trackSamples[key];
      if (trimTarget === 'sample' && trimSlot() === key) trimTarget = 'break';
      deleteTrackSample(String(key)).catch(() => {});
      trackTouched = true;
    }
  }
  const loads = changes.filter(([, , id]) => id).map(([kind, key, id]) => fetchSound(id).then((s) => {
    soundsAhead.delete(id);
    if (token !== soundsRecall) return;
    const entry = { name: s.name, data: s.data };
    if (kind === 'break') placeBreakSound(key, s);
    else if (kind === 'kit') {
      sampleStore[key] = entry;
      drums?.setSample(key, s.buffer);
      if (libAdd(entry, key, true)) storeLib();
      kitTouched = true;
      saveSample(key, entry).catch(() => {});
    } else {
      trackSamples[key] = { ...entry, source: s.buffer };
      applySampleTrim(key, { quiet: true });
      trackTouched = true;
      saveTrackSample(String(key), entry).catch(() => {});
    }
  }).catch(() => { /* not kept any more (or unreadable): what was there stays */ }));
  if (trackTouched || kitTouched) drawSoon('sceneSounds', done);
  if (loads.length) Promise.all(loads).then(() => { if (token === soundsRecall) done(); });
}
/** The oscillators: made while it's on (and gone while it's off, so they cost nothing). */
function applyImage() {
  renderImgView(); // the rows' pitches may have changed
  renderImgControl();
  $('img-on').setAttribute('aria-pressed', String(settings.imgOn));
  $('img-on').textContent = settings.imgOn ? 'On' : 'Off';
  $('image-panel').classList.toggle('off', !settings.imgOn);
  $('img-octaves-field').hidden = settings.imgScale !== 'free';
  $('img-midi-field').hidden = settings.imgNotesTo !== 'midi';
  imgRowNotes = imgNotes().map((n) => Math.round(n));
  if (!settings.imgOn || !settings.imgOwnSound) {
    if (imgSynth) { imgSynth.hush(); imgSynth.setRows([], settings.imgWave); }
  }
  if (!settings.imgOn) {
    imgModReset();
    $('img-head').hidden = true;
    return;
  }
  if (!ctx || !settings.imgOwnSound) return;
  imgSynth ??= new ImageSynth(ctx, gates.imageIn, gates.imagePre);
  imgKey = settings.imgScale === 'key' ? JSON.stringify(inventionKey()) : '';
  imgSynth.setRows(imgNotes(), settings.imgWave);
  imgSynth.setLevel(settings.imgLevel / 100);
  placeImage(ctx.currentTime);
  if (!imgMatrix || imgMatrix.rows !== settings.imgRows || imgMatrix.cols !== imgCols()) imgAnalyse();
}
onRecall(() => {
  if (recallKeys && ![...recallKeys].some((k) => k.startsWith('img'))) return; // (Worlds: nothing of the image's changed)
  if (imgMatrix) imgAnalyse();
  applyImage();
});
const IMG_MOD_DESTS = {
  off: 'Off', ...Object.fromEntries(SYNTHS.map((m) => [`syn${m}`, `Synth ${m} cutoff`])), monoCutoff: 'Mono synth cutoff', breakEvolve: 'Breakbeat Evolve', drumEvolve: 'Percussion Evolve',
  delayFeedback: 'Delay feedback',
};
/** The rows' pitches changed (a new chord, or key): the oscillators, the notes sent, the spectrogram. */
function imgRetuned(time = null) {
  const notes = imgNotes();
  if (imgSynth && settings.imgOwnSound && settings.imgOn) imgSynth.setRows(notes, settings.imgWave, time);
  imgRowNotes = notes.map((n) => Math.round(n));
  if (settings.imgView === 'spectro') renderImgView();
}
let imgEvents = null; // the picture as notes: {mono: Map col -> [note], poly: Map col -> [notes]}
let imgLaneVals = null;
let imgRowNotes = [];
/** The picture's notes and curves (after it, or the Threshold or Line, change). */
function imgControlAnalyse() {
  if (!imgMatrix) return;
  const { mono, poly } = imageNotes(imgMatrix, { threshold: settings.imgThreshold / 100, pick: settings.imgPick, relative: true, minLen: 2 });
  const byCol = (list, cap) => {
    const map = new Map();
    for (const n of list) { const at = map.get(n.col) || []; if (at.length < cap) at.push(n); map.set(n.col, at); }
    return map;
  };
  imgEvents = { mono: byCol(mono, 1), poly: byCol(poly, 6) }; // (at most 6 notes starting at once)
  imgLaneVals = imageLanes(imgMatrix);
  imgRowNotes = imgNotes().map((n) => Math.round(n));
  imgControlNotes = { mono: mono.length, poly: poly.length };
  renderImgControl();
}
let imgControlNotes = { mono: 0, poly: 0 };
const IMG_TARGETS = { mono: 'the Mono synth', midi: 'MIDI out', ...Object.fromEntries(SYNTHS.map((m) => [`s${m}`, `Synth ${m}`])) };
/** The picture plays chords (several notes at once) to MIDI and to a synth with a chord engine; one line otherwise. */
const imgPoly = (to) => to === 'midi' || (!!synthOf(to) && POLY_ENGINES.has(synEngine(synthOf(to))));
/** What the picture's controlling, said in its Controls row. */
function renderImgControl() {
  const el = $('img-control-status');
  if (!el) return;
  const parts = [];
  const to = settings.imgNotesTo;
  if (to && to !== 'off') {
    const n = imgPoly(to) ? imgControlNotes.poly : imgControlNotes.mono;
    parts.push(n ? `${n} notes a loop → ${IMG_TARGETS[to]}${to === 'midi' ? ` (ch ${settings.imgMidiCh + 1})` : ''}` : 'No notes bright enough: lower the Threshold (or Contrast)');
  }
  const mods = [1, 2].filter((k) => settings[`imgMod${k}Dest`] && settings[`imgMod${k}Dest`] !== 'off').map((k) => `${settings[`imgMod${k}Src`]} → ${IMG_MOD_DESTS[settings[`imgMod${k}Dest`]]}`);
  if (mods.length) parts.push(`modulating: ${mods.join(', ')}`);
  if (parts.length && !settings.imgOn) parts.push('(turn the Image synth On, and press Play)');
  else if (parts.length && !playing) parts.push('(press Play)');
  el.textContent = parts.join(' · ');
}
/** Let go of what the modulation moved (it's turned off, or the Image synth is). */
function imgModReset() {
  const had = imgModNow;
  imgModNow = {};
  if (had.monoCutoff) applyMono();
  if (had.delayFeedback && delayFx) delayFx.setFeedback(settings.delayFeedback / 100);
}
function imgPlayNotes(col, time, colSec) {
  const to = settings.imgNotesTo;
  if (to === 'off' || !imgEvents) return;
  const list = (imgPoly(to) ? imgEvents.poly : imgEvents.mono).get(col);
  if (!list) return;
  for (const n of list) {
    const note = imgRowNotes[n.row];
    if (note === undefined || note < 0 || note > 127) continue;
    const vel = Math.round(40 + 87 * n.vel);
    const dur = Math.max(0.03, n.len * colSec * 0.98);
    if (to === 'midi') { midi.noteOn(note, vel, toPerfMs(time), settings.imgMidiCh); midi.noteOff(note, toPerfMs(time + dur), settings.imgMidiCh); continue; }
    if (!settings.synthOn || !synth) continue;
    if (to === 'mono') playScoreNote({ voice: to, part: 99, note, at: time, dur, vel });
    else if (synthOf(to)) synPlay(synthOf(to), tuned(note), vel, time, dur, { mono: imgPoly(to) ? null : 'imgline' });
  }
}
function imagePulse(time, pulse, pulseDuration) {
  if (!settings.imgOn || !imgMatrix || pulse % IMG_COL_PULSES) return;
  // Scale: Key follows the progression's key (retuned on the bar line when it changes).
  if (settings.imgScale === 'key' && pulse % (PPQN * 4) === 0) {
    const k = JSON.stringify(inventionKey());
    if (k !== imgKey) { imgKey = k; imgRetuned(time); }
  }
  // Scale: The chord follows every chord change (the rows glide to the new chord's notes).
  if (settings.imgScale === 'chord') {
    const id = JSON.stringify(imgChordPcs());
    if (id !== imgChordId) { imgChordId = id; imgRetuned(time); }
  }
  const cols = imgMatrix.cols;
  const col = (pulse / IMG_COL_PULSES) % cols;
  if (imgSynth && settings.imgOwnSound) imgSynth.column(imgMatrix, col, time, settings.imgSmooth / 1000 / 3);
  // In 3D, its rows move round you as it plays (Sweep, Orbit).
  if (imgSynth && settings.space3d && settings.imgMotion !== 'still') placeImage(time, col, IMG_COL_PULSES * pulseDuration);
  // Controlling the others: its notes, and its curves moving their settings.
  imgPlayNotes(col, time, IMG_COL_PULSES * pulseDuration);
  if (imgLaneVals) {
    const next = {};
    for (const k of [1, 2]) {
      const dest = settings[`imgMod${k}Dest`];
      if (!dest || dest === 'off') continue;
      const lane = imgLaneVals[settings[`imgMod${k}Src`]] || imgLaneVals.brightness;
      next[dest] = (next[dest] || 0) + (settings[`imgMod${k}Amt`] / 100) * lane[col];
    }
    const gone = Object.keys(imgModNow).some((d) => !(d in next));
    if (gone) imgModReset();
    imgModNow = next;
    if (next.monoCutoff !== undefined) monoSynth?.set({ cutoff: modCutoff('monoCutoff', settings.monoCutoff) });
    for (const m of SYNTHS) if (next[`syn${m}`] !== undefined) liveUpdate(m); // the notes sounding follow
    if (next.delayFeedback !== undefined && delayFx) delayFx.setFeedback(Math.min(0.9, modAmount('delayFeedback', settings.delayFeedback, 90) / 100));
  }
  if (col % 2 === 0) uiEvents.push({ kind: 'image', time, col, cols });
}
// Controls.
for (const n of [1, 2, 4, 8, 16]) $('img-bars').add(new Option(`${n} bar${n > 1 ? 's' : ''}`, String(n)));
for (const n of [12, 24, 36, 48, 64, 96]) $('img-rows').add(new Option(String(n), String(n)));
for (const n of [24, 28, 33, 36, 40, 45, 48, 52, 55, 60]) $('img-low').add(new Option(noteName(n), String(n)));
for (const n of [2, 3, 4, 5, 6, 7, 8]) $('img-octaves').add(new Option(String(n), String(n)));
const imgRetune = () => { imgAnalyse(); applyImage(); };
bindSelect('img-bars', 'imgBars', null, imgRetune);
bindSelect('img-rows', 'imgRows', null, imgRetune);
bindSelect('img-scale', 'imgScale', Object.entries(IMAGE_SCALES), applyImage);
bindSelect('img-low', 'imgLow', null, applyImage);
bindSelect('img-octaves', 'imgOctaves', null, applyImage);
bindSelect('img-motion', 'imgMotion', Object.entries(IMAGE_MOTIONS), () => { if (ctx) placeImage(ctx.currentTime); });
bindSelect('img-wave', 'imgWave', [['sine', 'Sine'], ['soft', 'Soft (a few harmonics)'], ['triangle', 'Triangle'], ['sawtooth', 'Saw'], ['square', 'Square']], applyImage);
bindRange('img-level', 'imgLevel', (v) => `${v}%`, () => imgSynth?.setLevel(settings.imgLevel / 100));
bindRange('img-gamma', 'imgGamma', (v) => `${(v / 100).toFixed(1)}`, () => imgChanged({ store: false }));
bindRange('img-smooth', 'imgSmooth', (v) => `${v} ms`);
$('img-invert').checked = settings.imgInvert;
$('img-invert').addEventListener('change', () => { settings.imgInvert = $('img-invert').checked; imgChanged({ store: false }); save(); });
onRecall(() => { $('img-invert').checked = settings.imgInvert; });
// What it controls.
bindSelect('img-notes-to', 'imgNotesTo', [['off', 'Off'], ...SYNTH_TARGETS, ['mono', 'Mono synth'], ['midi', 'MIDI out']], () => { applyImage(); renderImgControl(); });
bindSelect('img-pick', 'imgPick', null, imgControlAnalyse);
bindRange('img-threshold', 'imgThreshold', (v) => `${v}%`, imgControlAnalyse);
for (let c = 1; c <= 16; c++) $('img-midi-ch').add(new Option(String(c), String(c - 1)));
bindSelect('img-midi-ch', 'imgMidiCh', null, renderImgControl);
$('img-own').checked = settings.imgOwnSound;
$('img-own').addEventListener('change', () => { settings.imgOwnSound = $('img-own').checked; applyImage(); save(); });
onRecall(() => { $('img-own').checked = settings.imgOwnSound; });
for (const k of [1, 2]) {
  bindSelect(`img-mod${k}-src`, `imgMod${k}Src`, Object.entries(IMAGE_MOD_SOURCES), renderImgControl);
  bindSelect(`img-mod${k}-dest`, `imgMod${k}Dest`, Object.entries(IMG_MOD_DESTS), renderImgControl);
  bindRange(`img-mod${k}-amt`, `imgMod${k}Amt`, (v) => `${v > 0 ? '+' : ''}${v}%`);
}
$('img-on').addEventListener('click', () => {
  settings.imgOn = !settings.imgOn;
  if (settings.imgOn) { ensureAudio(); if (!playing && settings.sync === 'internal') setPlaying(true); }
  applyImage();
  save();
});
// Pictures.
for (const [k, label] of Object.entries(IMAGE_PATTERNS)) $('img-pattern').add(new Option(label, k));
// Undo / Redo: the picture as it was before each change (a whole stroke is one), up to 30.
const IMG_UNDO_MAX = 30;
const imgUndo = [];
const imgRedo = [];
const imgSnap = () => imgG.getImageData(0, 0, imgCanvas.width, imgCanvas.height);
function renderImgUndo() {
  $('img-undo').disabled = !imgUndo.length;
  $('img-redo').disabled = !imgRedo.length;
}
/** Remember the picture before a change. */
function imgBefore() {
  imgUndo.push(imgSnap());
  if (imgUndo.length > IMG_UNDO_MAX) imgUndo.shift();
  imgRedo.length = 0;
  renderImgUndo();
}
function imgStep(from, to) {
  if (!from.length) return;
  to.push(imgSnap());
  imgG.putImageData(from.pop(), 0, 0);
  renderImgUndo();
  imgChanged();
}
$('img-undo').addEventListener('click', () => imgStep(imgUndo, imgRedo));
$('img-redo').addEventListener('click', () => imgStep(imgRedo, imgUndo));
// Ctrl/⌘+Z (with Shift: redo) after touching the Image window, outside text fields.
let imgFocus = false;
document.addEventListener('pointerdown', (e) => { imgFocus = !!e.target.closest?.('#image-panel'); }, true);
document.addEventListener('keydown', (e) => {
  if (!imgFocus || !(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z') return;
  if (e.target.closest?.('input[type="text"], input[type="number"], input[type="search"], textarea, select')) return;
  e.preventDefault();
  if (e.shiftKey) imgStep(imgRedo, imgUndo); else imgStep(imgUndo, imgRedo);
});
$('img-pattern').addEventListener('change', () => {
  const kind = $('img-pattern').value;
  $('img-pattern').value = '';
  if (!kind) return;
  imgBefore();
  drawPattern(imgG, imgCanvas.width, imgCanvas.height, kind, (Math.random() * 2 ** 31) | 0);
  $('img-status').textContent = '';
  imgChanged();
});
$('img-clear').addEventListener('click', () => { imgBefore(); imgG.fillStyle = '#000'; imgG.fillRect(0, 0, imgCanvas.width, imgCanvas.height); imgChanged(); });
$('img-load').addEventListener('click', () => $('img-file').click());
async function loadImageFile(file) {
  if (!file) return;
  try {
    const bmp = await createImageBitmap(file);
    imgBefore();
    imgG.fillStyle = '#000';
    imgG.fillRect(0, 0, imgCanvas.width, imgCanvas.height);
    imgG.drawImage(bmp, 0, 0, imgCanvas.width, imgCanvas.height); // stretched to fit
    $('img-status').textContent = file.name;
    imgChanged();
  } catch { $('img-status').textContent = `Couldn't open ${file.name} as a picture.`; }
}
$('img-file').addEventListener('change', () => { loadImageFile($('img-file').files[0]); $('img-file').value = ''; });
imgCanvas.addEventListener('dragover', (e) => e.preventDefault());
imgCanvas.addEventListener('drop', (e) => { e.preventDefault(); loadImageFile(e.dataTransfer.files[0]); });
// Painting.
{
  const renderBrush = () => $('img-brush').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.brush === settings.imgBrush)));
  $('img-brush').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { settings.imgBrush = b.dataset.brush; renderBrush(); save(); }));
  renderBrush();
  $('img-size').value = String(settings.imgSize);
  $('img-size').addEventListener('change', () => { settings.imgSize = Number($('img-size').value); save(); });
  let last = null;
  const at = (e) => {
    const r = imgCanvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * imgCanvas.width, ((e.clientY - r.top) / r.height) * imgCanvas.height];
  };
  const stroke = (from, to) => {
    imgG.strokeStyle = settings.imgBrush;
    imgG.fillStyle = settings.imgBrush;
    imgG.lineWidth = settings.imgSize;
    imgG.lineCap = 'round';
    imgG.beginPath();
    imgG.moveTo(...from);
    imgG.lineTo(...to);
    imgG.stroke();
  };
  imgCanvas.addEventListener('pointerdown', (e) => { imgBefore(); last = at(e); stroke(last, last); imgCanvas.setPointerCapture(e.pointerId); imgChanged(); });
  imgCanvas.addEventListener('pointermove', (e) => { if (!last) return; const p = at(e); stroke(last, p); last = p; imgChanged(); });
  const up = () => { last = null; };
  imgCanvas.addEventListener('pointerup', up);
  imgCanvas.addEventListener('pointercancel', up);
}
// The picture kept from last time, else stars to start with.
loadImage().then((url) => {
  if (url) {
    const im = new Image();
    im.onload = () => { imgG.drawImage(im, 0, 0, imgCanvas.width, imgCanvas.height); imgAnalyse(); applyImage(); notePicture(url); };
    im.src = url;
  } else {
    drawPattern(imgG, imgCanvas.width, imgCanvas.height, 'stars', 11);
    imgAnalyse();
    applyImage();
    notePicture(imgCanvas.toDataURL('image/png'));
  }
});

// ---- Harmony mouse (mousepad.js): a point on the pad sets four voices in the harmony. A second
// point, B (when on), sets four more, in the same harmony, on its own synth if you like.
const mmPoint = (x, y) => ({ x, y, active: false, voices: null, ix: -1, iy: -1, pointer: null });
const mmPoints = [mmPoint(0.3, 0.4), mmPoint(0.7, 0.75)];
const mm = mmPoints[0]; // point A
let mmLast = 0; // the point last touched (the arrow keys move it)
const mmLive = () => (settings.mmB ? mmPoints : [mm]);
/** Where point `k` plays (B: its own choice, or A's). */
const mmTargetOf = (k) => (k === 1 && settings.mmBTarget && settings.mmBTarget !== 'same' ? settings.mmBTarget : settings.mmTarget);
const mmPad = $('mm-pad');
function mmHarmony() {
  const key = inventionKey() || { tonic: 0, minor: false };
  return modePcs(settings.mmMode, { tonic: key.tonic, minor: key.minor, chord: settings.mmMode === 'chord' ? imgChordPcs() : null });
}
function mmLayout() {
  const pcs = mmHarmony();
  return { pcs, lower: harmonyNotes(pcs, settings.mmLow, 2), upper: harmonyNotes(pcs, settings.mmLow + 24, 2) };
}
/** The voices for where point `p` is (and the harmony now). */
function mmVoices(p = mm) {
  const l = mmLayout();
  const lo = settings.mmLow;
  const v = mouseVoices(p.x, p.y, { ...l, spread: settings.mmSpread, motion: settings.mmMotion, lowRange: [lo, lo + 24], highRange: [lo + 24, lo + 48] });
  return { ...v, ...l };
}
// Note values for its Rate and Length: the clock's, dotted ones included, and longer ones.
const MM_VALUES = { ...RATES, '1/2': 48, '1/2D': 72, '1/1': 96 };
const mmSecs = (rate) => ((MM_VALUES[rate] || RATES['1/4']) / PPQN) * (60 / currentBpm());
/** Play voice `i` (0–3) of point `k` at `time` for `dur` seconds, on its synth. */
function mmPlay(note, i, time, dur, k = 0) {
  if (arrMuted.has('mouse')) return; // Arr has it out for now
  const to = mmTargetOf(k);
  const vel = 92;
  if (to === 'off') return;
  if (to === 'midi') { midi.noteOn(note, vel, toPerfMs(time), settings.mmMidiCh); midi.noteOff(note, toPerfMs(time + dur), settings.mmMidiCh); return; }
  if (!settings.synthOn || !synth) return;
  playScoreNote({ voice: to, part: 200 + k * 10 + i, note, at: time, dur, vel });
}
/** All four voices of point `k` (a one-note synth: a Prodigy the lowest, the Mono synth the highest). */
function mmStrike(voices, time, dur, k = 0) {
  const to = mmTargetOf(k);
  const m = synthOf(to);
  const which = m && synEngine(m) === 'prodigy' ? [0] : to === 'mono' ? [3] : [0, 1, 2, 3];
  for (const i of which) mmPlay(voices[i], i, time, dur, k);
}
function mmUpdate({ strike = false, only = null } = {}) {
  mmLive().forEach((p, k) => {
    const v = mmVoices(p);
    const changed = !p.voices || v.voices.some((n, i) => n !== p.voices[i]);
    p.voices = v.voices;
    p.ix = v.ix;
    p.iy = v.iy;
    const mine = only === null || only === k;
    if (mine && settings.mmOn && changed && (strike || p.active) && (settings.mmPattern === 'chord' || !playing) && ctx) mmStrike(v.voices, ctx.currentTime + 0.005, mmSecs(settings.mmLen), k);
  });
  mmDraw();
}
function mousePulse(time, pulse, pulseDuration) {
  if (!settings.mmOn) return;
  mmLive().forEach((p, k) => {
    if (!(p.active || settings.mmHold)) return;
    // The chord playing may have changed (Harmony: The chord): follow it, on the 16th.
    if (pulse % RATES['1/16'] === 0 && settings.mmMode === 'chord') {
      const v = mmVoices(p);
      if (p.voices && v.voices.some((n, i) => n !== p.voices[i])) {
        p.voices = v.voices;
        if (settings.mmPattern === 'chord') mmStrike(v.voices, time, mmSecs(settings.mmLen), k);
        uiEvents.push({ kind: 'mouse', time });
      }
    }
    if (settings.mmPattern === 'chord' || !p.voices) return;
    const step = MM_VALUES[settings.mmRate] || RATES['1/16'];
    if (pulse % step) return;
    const n = pulse / step;
    const dur = Math.min(mmSecs(settings.mmLen), step * pulseDuration * 4);
    const idx = patternStep(settings.mmPattern, n);
    // Swing, as the arp's: every other 8th or 16th comes late.
    const at = time + ((step === PPQN / 2 || step === PPQN / 4) && n % 2 === 1 ? (settings.swing / 100) * 0.5 * step * pulseDuration : 0);
    if (idx.length === 4) mmStrike(p.voices, at, dur, k);
    else for (const i of idx) mmPlay(p.voices[i], i, at, dur, k);
  });
}
/** The pad: a line for every note each pair can be on, the points, and the voices named. */
function mmDraw() {
  const v = mmVoices(mm);
  const g = mmPad.getContext('2d');
  const w = mmPad.width;
  const h = mmPad.height;
  const css = getComputedStyle(mmPad);
  const ink = css.getPropertyValue('--ink').trim() || '#000';
  const mod = css.getPropertyValue('--mod').trim() || ink;
  const field = css.getPropertyValue('--field').trim() || '#fff';
  g.fillStyle = field;
  g.fillRect(0, 0, w, h);
  // Each note's line at its place in pitch (two octaves a side), where the points find it.
  const lo = settings.mmLow;
  const xs = (i) => ((v.lower[i] - lo) / 24) * (w - 20) + 10;
  const ys = (i) => h - 10 - ((v.upper[i] - lo - 24) / 24) * (h - 20);
  const tonic = v.pcs[0];
  g.lineWidth = 1;
  v.lower.forEach((n, i) => { g.globalAlpha = n % 12 === tonic ? 0.45 : 0.15; g.fillStyle = ink; g.fillRect(Math.round(xs(i)), 0, 1, h); });
  v.upper.forEach((n, i) => { g.globalAlpha = n % 12 === tonic ? 0.45 : 0.15; g.fillStyle = ink; g.fillRect(0, Math.round(ys(i)), w, 1); });
  g.globalAlpha = 1;
  // B first (under A): a dashed cross and a ring with its letter; A solid, as it always was.
  [...mmLive().keys()].reverse().forEach((k) => {
    const p = mmPoints[k];
    if (p.ix < 0) return;
    const px = xs(p.ix);
    const py = ys(p.iy);
    if (k === 0) {
      g.fillStyle = mod;
      g.fillRect(Math.round(px) - 1, 0, 3, h);
      g.fillRect(0, Math.round(py) - 1, w, 3);
      g.beginPath();
      g.arc(px, py, 7, 0, Math.PI * 2);
      g.fill();
    } else {
      g.strokeStyle = mod;
      g.lineWidth = 2;
      g.setLineDash([6, 5]);
      g.beginPath();
      g.moveTo(Math.round(px), 0); g.lineTo(Math.round(px), h);
      g.moveTo(0, Math.round(py)); g.lineTo(w, Math.round(py));
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = field;
      g.beginPath();
      g.arc(px, py, 10, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = mod;
      g.font = 'bold 12px sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('B', px, py + 0.5);
      g.lineWidth = 1;
    }
  });
  const named = (p) => { const n = (p.voices || mmVoices(p).voices).map((x) => noteName(x)); return `${n[2]} ${n[3]} · ${n[0]} ${n[1]}`; };
  $('mm-notes').textContent = settings.mmB ? `A: ${named(mm)} / B: ${named(mmPoints[1])}` : named(mm);
}
// Controls.
for (const n of [24, 28, 31, 33, 36, 40, 43, 45, 48]) $('mm-low').add(new Option(noteName(n), String(n)));
for (let c = 1; c <= 16; c++) $('mm-midi-ch').add(new Option(String(c), String(c - 1)));
const mmRefresh = () => { for (const p of mmPoints) p.voices = null; mmUpdate(); };
bindSelect('mm-mode', 'mmMode', Object.entries(MOUSE_MODES), mmRefresh);
bindSelect('mm-spread', 'mmSpread', Object.entries(MOUSE_SPREADS), mmRefresh);
bindSelect('mm-motion', 'mmMotion', null, mmRefresh);
bindSelect('mm-pattern', 'mmPattern', Object.entries(MOUSE_PATTERNS));
const MM_LABEL = (v) => (v === '1/1' ? '1 bar' : v.endsWith('D') ? `${v.slice(0, -1)} dotted` : v.endsWith('T') ? `${v.slice(0, -1)} triplet` : v);
bindSelect('mm-rate', 'mmRate', ['1/2', '1/4D', '1/4', '1/8D', '1/8', '1/8T', '1/16D', '1/16', '1/16T', '1/32'].map((v) => [v, MM_LABEL(v)]));
bindSelect('mm-len', 'mmLen', ['1/16', '1/16D', '1/8', '1/8D', '1/4', '1/4D', '1/2', '1/2D', '1/1'].map((v) => [v, MM_LABEL(v)]));
const mmMidiShown = () => { $('mm-midi-field').hidden = settings.mmTarget !== 'midi' && !(settings.mmB && mmTargetOf(1) === 'midi'); };
bindSelect('mm-target', 'mmTarget', [...SYNTH_TARGETS, ['mono', 'Mono synth (highest voice)'], ['midi', 'MIDI out'], ['off', 'Off']], mmMidiShown);
bindSelect('mm-b-target', 'mmBTarget', [['same', 'Same as A'], ...SYNTH_TARGETS, ['mono', 'Mono synth (highest voice)'], ['midi', 'MIDI out'], ['off', 'Off']], mmMidiShown);
bindSelect('mm-midi-ch', 'mmMidiCh');
bindSelect('mm-low', 'mmLow', null, mmRefresh);
$('mm-hold').checked = settings.mmHold;
$('mm-hold').addEventListener('change', () => { settings.mmHold = $('mm-hold').checked; save(); });
function renderMouse() {
  $('mm-on').setAttribute('aria-pressed', String(settings.mmOn));
  $('mm-on').textContent = settings.mmOn ? 'On' : 'Off';
  $('mouse-panel').classList.toggle('off', !settings.mmOn);
  $('mm-hold').checked = settings.mmHold;
  $('mm-b').setAttribute('aria-pressed', String(!!settings.mmB));
  $('mm-b').textContent = settings.mmB ? 'Point B: On' : 'Point B: Off';
  $('mm-b-target-field').hidden = !settings.mmB;
  mmMidiShown();
}
onRecall(() => { if (recallSkips(/^mm/)) return; renderMouse(); mmRefresh(); });
renderMouse();
$('mm-on').addEventListener('click', () => {
  settings.mmOn = !settings.mmOn;
  if (settings.mmOn) ensureAudio();
  renderMouse();
  save();
});
$('mm-b').addEventListener('click', () => {
  settings.mmB = !settings.mmB;
  const b = mmPoints[1];
  b.active = false;
  b.pointer = null;
  if (!settings.mmB && mmLast === 1) mmLast = 0;
  renderMouse();
  mmRefresh();
  save();
});
// The pad. A press takes the nearer point (or, with a finger already on one, the other), so two
// fingers play both; a mouse drags whichever you grab.
{
  const at = (e, p) => {
    const r = mmPad.getBoundingClientRect();
    p.x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    p.y = Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height));
  };
  const pick = (e) => {
    const live = mmLive();
    if (live.length === 1) return 0;
    const free = [0, 1].filter((k) => mmPoints[k].pointer === null);
    if (free.length === 1) return free[0];
    const r = mmPad.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = 1 - (e.clientY - r.top) / r.height;
    const d = (p) => (p.x - x) ** 2 + ((p.y - y) * (r.height / r.width)) ** 2;
    return d(mmPoints[1]) < d(mm) ? 1 : 0;
  };
  mmPad.addEventListener('pointerdown', (e) => {
    if (!settings.mmOn) { settings.mmOn = true; renderMouse(); save(); }
    ensureAudio();
    // A pattern plays in time, with the transport: pressing the pad doesn't start it (stopped,
    // the pad plays its chord on each move, to try the notes).
    const k = pick(e);
    const p = mmPoints[k];
    if (p.pointer !== null) return; // (both taken)
    p.pointer = e.pointerId;
    p.active = true;
    mmLast = k;
    mmPad.setPointerCapture(e.pointerId);
    at(e, p);
    p.voices = null;
    mmUpdate({ strike: true, only: k });
  });
  const held = (e) => mmPoints.findIndex((p) => p.pointer === e.pointerId);
  mmPad.addEventListener('pointermove', (e) => {
    const k = held(e);
    if (k < 0) return;
    at(e, mmPoints[k]);
    mmUpdate({ only: k });
  });
  const up = (e) => {
    const k = held(e);
    if (k < 0) return;
    mmPoints[k].active = false;
    mmPoints[k].pointer = null;
  };
  mmPad.addEventListener('pointerup', up);
  mmPad.addEventListener('pointercancel', up);
  // Arrow keys: a note at a time (after touching the window), the point last touched.
  let focus = false;
  document.addEventListener('pointerdown', (e) => { focus = !!e.target.closest?.('#mouse-panel'); }, true);
  document.addEventListener('keydown', (e) => {
    if (!focus || !settings.mmOn || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) || typing(e.target)) return;
    e.preventDefault();
    const { lower, upper } = mmLayout();
    const dx = 1 / Math.max(1, lower.length - 1);
    const dy = 1 / Math.max(1, upper.length - 1);
    const k = settings.mmB ? mmLast : 0;
    const p = mmPoints[k];
    if (e.key === 'ArrowLeft') p.x = Math.max(0, p.x - dx);
    if (e.key === 'ArrowRight') p.x = Math.min(1, p.x + dx);
    if (e.key === 'ArrowUp') p.y = Math.min(1, p.y + dy);
    if (e.key === 'ArrowDown') p.y = Math.max(0, p.y - dy);
    ensureAudio();
    mmUpdate({ strike: true, only: k });
  });
}
mmUpdate();

// ---- Sing a line: a sung take → notes → a part of the "Sung lines" piece, played by a synth.
const SUNG_ID = 'sung-lines';
const singStatus = (text, bad = false) => { $('sing-status').textContent = text; $('sing-status').classList.toggle('bad', bad); };
const sungBars = () => Math.max(1, ...(settings.sungLines || []).map((l) => l.bars || 1));
/** The sung lines as a MIDI piece in the Score player (each line repeated to the longest). */
function buildSungPiece() {
  const lines = Array.isArray(settings.sungLines) ? settings.sungLines : [];
  if (!lines.length) { delete scoreFiles[SUNG_ID]; if (score?.id === SUNG_ID) chooseScore(Object.keys(scoreFiles)[0] || ''); renderSungLines(); return; }
  const total = sungBars();
  const filled = lines.map((l) => {
    const reps = Math.max(1, Math.floor(total / (l.bars || 1)));
    const notes = [];
    for (let k = 0; k < reps; k++) for (const n of l.notes) notes.push({ ...n, beat: n.beat + k * (l.bars || 1) * 4 });
    return { name: l.name, notes };
  });
  scoreFiles[SUNG_ID] = { name: '• Sung lines', data: encodeMidi(filled, Math.round(currentBpm())) };
  settings.scoreVoices[SUNG_ID] = lines.map((l) => l.voice);
  if (score?.id === SUNG_ID || settings.scoreId === SUNG_ID) chooseScore(SUNG_ID);
  else renderScore();
  renderSungLines();
}
onRecall(() => { if (recallSkips(/^(score|sung)/)) return; if (Object.keys(scoreFiles).length || settings.sungLines?.length) buildSungPiece(); });
const VOICE_NAMES = Object.fromEntries(SCORE_VOICES);
function renderSungLines() {
  const box = $('sing-lines');
  box.replaceChildren();
  const lines = settings.sungLines || [];
  lines.forEach((l, i) => {
    const el = document.createElement('span');
    el.className = 'sing-line';
    const lo = Math.min(...l.notes.map((n) => n.note));
    const hi = Math.max(...l.notes.map((n) => n.note));
    const name = document.createElement('b');
    name.textContent = l.name;
    const info = document.createElement('span');
    info.className = 'part-info';
    info.textContent = `${l.notes.length} notes · ${noteName(lo)}–${noteName(hi)} · ${l.bars} bar${l.bars > 1 ? 's' : ''}`;
    // Which synth plays it: change it any time (the Score player's part follows).
    const voice = document.createElement('select');
    voice.setAttribute('aria-label', `Synth for ${l.name}`);
    voice.title = 'Which synth plays this line';
    for (const [v, label] of SCORE_VOICES) voice.add(new Option(label, v));
    voice.value = targetFromOld(l.voice);
    voice.addEventListener('change', () => setSungVoice(i, voice.value));
    const del = document.createElement('button');
    del.textContent = '✕';
    del.title = `Remove ${l.name}`;
    del.setAttribute('aria-label', `Remove ${l.name}`);
    del.addEventListener('click', () => { settings.sungLines.splice(i, 1); buildSungPiece(); save(); });
    el.append(name, voice, info, del);
    box.append(el);
  });
  if (lines.length) {
    const dl = document.createElement('button');
    dl.textContent = 'Download MIDI';
    dl.title = 'The sung lines as a MIDI file (a track each), to use in a DAW';
    dl.addEventListener('click', () => {
      const file = scoreFiles[SUNG_ID];
      if (!file) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([file.data], { type: 'audio/midi' }));
      a.download = 'sung-lines.mid';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
    box.append(dl);
  }
}

/** Line `i` played by another synth (or Off). */
function setSungVoice(i, voice) {
  const line = settings.sungLines?.[i];
  if (!line) return;
  line.voice = voice;
  settings.scoreVoices[SUNG_ID] = settings.sungLines.map((l) => l.voice);
  renderSungLines();
  // Changing a sung line's instrument means you're playing the sung lines: never another piece
  // (a loaded invention) left in the Score player.
  if (score?.id !== SUNG_ID && scoreFiles[SUNG_ID]) { settings.scoreId = SUNG_ID; chooseScore(SUNG_ID); }
  else if (score?.id === SUNG_ID) renderScore();
  save();
}

/** The take is in: listen for the notes (leaving out the clicks), then add it as a line. */
function singFinished(r, chans, sr) {
  const mono = new Float32Array(chans[0].length);
  for (const c of chans) for (let i = 0; i < mono.length; i++) mono[i] += c[i] / chans.length;
  if (r.sing.calibrate) { calibrateFinished(r, mono, sr); return; }
  if (peakOf([mono]) < 1e-3) { singStatus('Nothing heard: is the microphone on (and allowed)?', true); return; }
  singStatus('Listening for the notes…');
  setTimeout(() => {
    const spb = r.secPerBeat;
    const o = r.sing;
    // Every beat's click, as heard in the take (it's lined up with the bar line), skipped.
    const skip = o.click ? Array.from({ length: r.bars * 4 + 1 }, (_, k) => [k * spb - 0.01, k * spb + 0.07]) : [];
    // Moved back by how late singing arrives here (Timing).
    const lat = (settings.singLatency || 0) / 1000;
    const found = notesFromTrack(pitchTrack(mono, sr, { skip })).map((n) => ({ ...n, start: n.start - lat, end: n.end - lat }));
    const key = inventionKey(); // the key: the tuning Key, or the progression's
    const scale = o.snap === 'key' && key ? keyScale(key.tonic, key.minor) : null;
    const notes = quantizeLine(found, { secPerBeat: spb, grid: o.grid, bars: r.bars, scale, octave: o.octave });
    if (!notes.length) { singStatus('No notes found: sing a little louder, or closer to the microphone.', true); return; }
    if (!Array.isArray(settings.sungLines)) settings.sungLines = [];
    const voiceTo = targetFromOld(o.voice);
    const bassy = voiceTo === 'mono' || ['bass', 'prodigy'].includes(synEngine(synthOf(voiceTo)));
    const kind = bassy || o.octave < 0 ? 'Bass' : 'Line';
    const name = `${kind} ${settings.sungLines.filter((l) => l.name.startsWith(kind)).length + 1}`;
    settings.sungLines.push({ name, voice: voiceTo, bars: r.bars, notes });
    // Play it: the score player on, looping the sung lines.
    settings.scoreOn = true;
    settings.scoreMode = 'loop';
    if ($('score-mode')) $('score-mode').value = 'loop';
    settings.scoreId = SUNG_ID;
    buildSungPiece();
    renderScore();
    save();
    const lo = Math.min(...notes.map((n) => n.note));
    const hi = Math.max(...notes.map((n) => n.note));
    singStatus(`${name}: ${notes.length} notes, ${noteName(lo)}–${noteName(hi)}${scale ? `, in ${NOTE_CLASSES[key.tonic]}${key.minor ? ' minor' : ''}` : ''}. Playing in the Score player.`);
  }, 30);
}

/** The calibration take is in: how late the claps land against the click. */
function calibrateFinished(r, mono, sr) {
  const got = clapLatency(mono, sr, { secPerBeat: r.secPerBeat, beats: r.bars * 4 });
  if (!got) { singStatus("Didn't hear enough claps: clap on every click, a little louder (or closer to the microphone), and try again.", true); return; }
  const ms = Math.round(got.offset * 1000);
  const spread = Math.round(got.spread * 1000);
  if (spread > 40) { singStatus(`The claps were too uneven to go by (±${spread} ms): try again, clapping right on each click.`, true); return; }
  settings.singLatency = Math.max(-100, Math.min(500, Math.round(ms / 5) * 5));
  renderSingLatency();
  save();
  singStatus(`Timing set: your claps land ${ms >= 0 ? `${ms} ms after` : `${-ms} ms before`} the click (steady to ±${spread} ms), so sung notes are moved ${ms >= 0 ? 'back' : 'on'} by that.`);
}
function renderSingLatency() {
  $('sing-lat').value = String(settings.singLatency || 0);
  $('sing-lat-val').textContent = `${settings.singLatency || 0} ms`;
}
renderSingLatency();
$('sing-lat').addEventListener('input', () => { settings.singLatency = Number($('sing-lat').value); renderSingLatency(); save(); });
$('sing-cal').addEventListener('click', () => {
  if (rec) { finishRecording(); return; }
  startRecording({ sing: { bars: 2, countIn: 1, click: true, calibrate: true } });
});

// The choices, and the button.
{
  const o = () => ({ bars: 2, countIn: 1, grid: 0.25, snap: 'key', octave: 0, voice: 's2', click: true, ...(settings.singOpts || {}) });
  const show = () => {
    const v = o();
    $('sing-bars').value = String(v.bars);
    $('sing-count').value = String(v.countIn);
    $('sing-grid').value = [...$('sing-grid').options].find((x) => Math.abs(Number(x.value) - v.grid) < 1e-6)?.value ?? '0.25';
    $('sing-snap').value = v.snap;
    $('sing-octave').value = String(v.octave);
    $('sing-voice').value = targetFromOld(v.voice);
    $('sing-click').checked = v.click;
  };
  const store = () => {
    settings.singOpts = {
      bars: Number($('sing-bars').value), countIn: Number($('sing-count').value), grid: Number($('sing-grid').value), snap: $('sing-snap').value,
      octave: Number($('sing-octave').value), voice: $('sing-voice').value, click: $('sing-click').checked,
    };
    save();
  };
  for (const id of ['sing-bars', 'sing-count', 'sing-grid', 'sing-snap', 'sing-octave', 'sing-voice', 'sing-click']) $(id).addEventListener('change', store);
  show();
  $('sing-go').addEventListener('click', () => {
    if (rec) { finishRecording(); return; }
    startRecording({ sing: o() });
  });
}

/** What happens at the end of a piece (older saves only had Loop on/off). */
function scoreMode() {
  return ['once', 'loop', 'list', 'shuffle'].includes(settings.scoreMode) ? settings.scoreMode : settings.scoreLoop ? 'loop' : 'once';
}
/** The pieces in menu order. */
const pieceIds = () => Object.keys(scoreFiles).sort((a, b) => scoreFiles[a].name.localeCompare(scoreFiles[b].name));
/** The playlist's next piece: the one after this in the menu (round again at the end), or a random other one. */
function nextPieceId(shuffle) {
  const ids = pieceIds();
  if (!ids.length) return null;
  const i = ids.indexOf(score?.id);
  if (shuffle && ids.length > 1) {
    const others = ids.filter((id) => id !== score?.id);
    return others[Math.floor(Math.random() * others.length)];
  }
  return ids[(i + 1) % ids.length];
}
settings.scoreMode = scoreMode();
bindSelect('score-mode', 'scoreMode', [['once', 'This piece once'], ['loop', 'Loop this piece'], ['list', 'Playlist: all in order'], ['shuffle', 'Playlist: shuffled']]);
onRecall(() => {
  if (recallKeys && ![...recallKeys].some((k) => k.startsWith('score') || k.startsWith('sung'))) return; // (Worlds: the score's untouched: it plays on)
  settings.scoreMode = scoreMode(); $('score-mode').value = settings.scoreMode; scoreStart = null; chooseScore(settings.scoreId);
});
// Drop MIDI files onto the window.
$('score-panel').addEventListener('dragover', (e) => { e.preventDefault(); $('score-panel').classList.add('dragover'); });
$('score-panel').addEventListener('dragleave', () => $('score-panel').classList.remove('dragover'));
$('score-panel').addEventListener('drop', (e) => {
  e.preventDefault();
  $('score-panel').classList.remove('dragover');
  addScoreFiles([...e.dataTransfer.files].filter((f) => /\.midi?$/i.test(f.name) || /midi/.test(f.type)));
});
renderScore();
loadScores().then((stored) => {
  Object.assign(scoreFiles, stored);
  delete scoreFiles[SUNG_ID]; // (made from the sung lines, not kept)
  buildSungPiece();
  chooseScore(scoreFiles[settings.scoreId] ? settings.scoreId : Object.keys(scoreFiles)[0] || '');
});

// ---------------------------------------------------------------- UI: effects
let lastDelayBpm = 0;
function currentBpm() {
  return settings.sync === 'external' && externalClock.intervals.length ? externalClock.bpm : internalClock.bpm;
}
function updateDelayTime() {
  lastDelayBpm = currentBpm();
  delayFx?.setTime(delaySeconds(settings.delayTime, lastDelayBpm));
  if (settings.busCompRelease.includes('/')) applyBusComp(); // (a release in note values)
}
let reverbTimer;
let reverbBuilt = '';
let reverbBuiltOn = null;
// ---- section faders and pre/post-fader sends
const SEND_SOURCES = { ...Object.fromEntries(SYNTHS.map((m) => [`s${m}`, `Syn${m}`])), drums: 'Drums', break: 'Break', bass: 'Bass', image: 'Image' }; // Drums: the percussion
const FADER_LEVELS = { ...Object.fromEntries(SYNTHS.map((m) => [`s${m}`, `s${m}Level`])), bass: 'monoLevel', perc: 'drumLevel', break: 'breakLevel' };
/** Each section's Level is its fader. */
function applyFaders() {
  if (!ctx || !faders.s1) return;
  breakVolumesNow = null; // set afresh: the break's next step schedules its slot's again
  for (const [k, key] of Object.entries(FADER_LEVELS)) faders[k].gain.setTargetAtTime(settings[key] / 100, ctx.currentTime, 0.015);
}
/** One send's level, from before or after the fader as its effect is set (Pre-fader). */
function setSend(fx, src) {
  const s = sends[fx]?.[src];
  if (!s) return;
  const amount = settings[`${fx}Send${SEND_SOURCES[src]}`] / 100;
  const pre = !!settings[`${fx}Pre${SEND_SOURCES[src]}`];
  const now = ctx.currentTime;
  s.pre.gain.setTargetAtTime(pre ? amount : 0, now, 0.02);
  s.post.gain.setTargetAtTime(pre ? 0 : amount, now, 0.02);
}
/** Should a section play at all? Yes if you can hear it, or a pre-fader send is taking it. */
function audible(section) {
  const level = section === 'drums' ? settings.drumLevel : settings[FADER_LEVELS[section]];
  if (level > 0) return true;
  return ['delay', 'reverb', 'harm'].some((fx) => settings[`${fx}Pre${SEND_SOURCES[section]}`] && settings[`${fx}Send${SEND_SOURCES[section]}`] > 0);
}

/** Each effect's Mute: its output off, its input still fed (so tails come back on unmute). */
function applyFxMutes() {
  for (const fx of ['delay', 'reverb', 'harm']) {
    const b = $(`${fx}-mute`);
    const on = !!settings[`${fx}Muted`];
    b.setAttribute('aria-pressed', String(on));
    b.textContent = on ? 'Muted' : 'Mute';
    b.closest('.row').classList.toggle('fx-muted', on);
  }
  if (!ctx || !delayFx) return;
  const now = ctx.currentTime;
  delayFx.out.gain.setTargetAtTime(settings.delayMuted ? 0 : settings.delayReturn / 100, now, 0.01);
  reverbFx.out.gain.setTargetAtTime(settings.reverbMuted ? 0 : settings.reverbReturn / 100, now, 0.01);
  applyHarm();
}
onRecall(applyFxMutes)();
for (const fx of ['delay', 'reverb', 'harm']) {
  $(`${fx}-mute`).addEventListener('click', () => {
    settings[`${fx}Muted`] = !settings[`${fx}Muted`];
    applyFxMutes();
    save();
  });
}

function applyFx() {
  if (!delayFx) return;
  updateDelayTime();
  delayFx.setFeedback(settings.delayFeedback / 100);
  delayFx.setTone(settings.delayTone);
  delayFx.setPingPong(settings.delayPingPong);
  reverbFx.setPreDelay(settings.reverbPre / 1000);
  reverbFx.setTone(settings.reverbTone);
  // Rebuilding the impulse is heavy, so wait for the slider to settle (and only when it's changed:
  // a section switching its sends mid-song mustn't cut the tail off).
  const built = `${settings.reverbCharacter}|${settings.reverbSize}`;
  if (built !== reverbBuilt || reverbFx !== reverbBuiltOn) {
    reverbBuilt = built;
    reverbBuiltOn = reverbFx;
    clearTimeout(reverbTimer);
    reverbTimer = setTimeout(() => reverbFx.setCharacter(settings.reverbCharacter, settings.reverbSize / 1000), 120);
  }
  delayFx.out.gain.setTargetAtTime(settings.delayMuted ? 0 : settings.delayReturn / 100, ctx.currentTime, 0.01);
  reverbFx.out.gain.setTargetAtTime(settings.reverbMuted ? 0 : settings.reverbReturn / 100, ctx.currentTime, 0.01);
  for (const fx of ['delay', 'reverb']) {
    for (const src of Object.keys(SEND_SOURCES)) setSend(fx, src);
  }
}
bindSelect('delay-time', 'delayTime', DELAY_TIMES.map((d) => [d, d]), applyFx);
bindRange('delay-feedback', 'delayFeedback', (v) => `${v}%`, applyFx);
// A "Pre" switch on every send: taken before the section's Level (pre-fader) or after it.
for (const fx of ['delay', 'reverb', 'harm']) {
  // Older saves had one switch per effect: it now applies to each of that effect's sends.
  if (settings[`${fx}SendsPre`] !== undefined) {
    for (const src of Object.values(SEND_SOURCES)) settings[`${fx}Pre${src}`] = !!settings[`${fx}SendsPre`];
    delete settings[`${fx}SendsPre`];
  }
  for (const src of Object.values(SEND_SOURCES)) {
    const key = `${fx}Pre${src}`;
    const slider = $(`${fx}-send-${src.toLowerCase()}`);
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.id = `${fx}-pre-${src.toLowerCase()}`;
    box.checked = !!settings[key];
    const label = document.createElement('label');
    label.className = 'check pre-send';
    label.title = `Pre-fader: take this send before the ${src === 'Drums' ? 'percussion' : src === 'Break' ? 'breakbeat' : src === 'Image' ? 'Image synth' : src.startsWith('Syn') ? `Synth ${src[3]}` : src.toLowerCase()} Level, so turning that down (even to 0) doesn't change what goes to the effect. Off: after it (post-fader).`;
    label.append(box, ' Pre');
    // Keep the send and its Pre switch together, so they wrap as one on narrow screens.
    const field = slider.closest('label');
    const pair = document.createElement('div');
    pair.className = 'send-pair';
    field.before(pair);
    pair.append(field, label);
    box.addEventListener('change', () => {
      settings[key] = box.checked;
      if (fx === 'harm') applyHarm(); else applyFx();
      save();
    });
    onRecall(() => { box.checked = !!settings[key]; });
  }
}
bindLog('delay-tone', 'delayTone', 300, 12000, formatHz, applyFx);
$('delay-pingpong').checked = settings.delayPingPong;
onRecall(() => { if (recallSkips(/^(delay|reverb)/)) return; $('delay-pingpong').checked = settings.delayPingPong; applyFx(); updateDelayTime(); });
$('delay-pingpong').addEventListener('change', () => { settings.delayPingPong = $('delay-pingpong').checked; applyFx(); save(); });

// ---- Effects automation: a Move on the sends through each section (the song's sections, Arr's
// phrases, or 8 bars round), delay Throws at the ends of phrases, and Arr's sections driving them.
// Only sends already up move (a dry bass stays dry); a Throw kicks one source's delay send up on
// the last beat and lets the echoes trail off. Scheduled on the beat, from the clock.
const FX_MOVES = {
  off: 'None', swell: 'Swell', wash: 'Wash', dry: 'Dry', breathe: 'Breathe', // (what each does: the menu's tooltip)
};
const FX_THROWS = [[0, 'No throws'], [1, 'Every bar'], [2, 'Every 2 bars'], [4, 'Every 4 bars'], [8, 'Every 8 bars']];
const FX_THROW_WHO = { lead: 'the arp', chords: 'the chords', drums: 'the drums', ...Object.fromEntries(SYNTHS.map((m) => [`s${m}`, `Synth ${m}`])) };
// What Arr does by section: [move, how much of the Depth, throw at the phrase's end].
const ARR_FX = {
  intro: ['breathe', 0.6, false], verse: ['off', 0, true], groove: ['breathe', 0.8, true],
  build: ['swell', 1, false], drop: ['dry', 0.7, true], breakdown: ['wash', 1, false],
};
let fxAutoLive = false; // the automation has moved something (so it puts it back)
let throwTail = 0; // beats the delay's feedback stays up after a throw
let arrSectionBar = 0; // the bar Arr's phrase began on

/** [bars into the section, its length in bars]: Arr's phrase, the song's run of a section, or 8 bars. */
function fxSpan(bar) {
  if (settings.fxArr && arrOn && arrSection) {
    const len = 4 * Math.max(1, Number(settings.arrBars) || 4);
    return [Math.max(0, Math.min(len - 1, bar - arrSectionBar)), len];
  }
  const chain = songLeads() && settings.songAll ? settings.songChain : null;
  if (chain?.length) {
    const i = bar % chain.length;
    let a = i;
    let b = i;
    while (a > 0 && chain[a - 1] === chain[i]) a--;
    while (b < chain.length - 1 && chain[b + 1] === chain[i]) b++;
    return [i - a, b - a + 1];
  }
  return [bar % 8, 8];
}
/** The sources a throw kicks up. */
function throwSources(who) {
  if (who === 'lead') return arpSyns().map((m) => `s${m}`);
  if (who === 'chords') return chordSyns().map((m) => `s${m}`);
  if (who === 'drums') return ['drums', 'break'];
  return SEND_SOURCES[who] ? [who] : [];
}
/** One send to `v` (0–1) at `time`, before or after the fader as it's set. */
function sendAt(fx, src, v, time, glide) {
  const s = sends[fx]?.[src];
  if (!s) return;
  const pre = !!settings[`${fx}Pre${SEND_SOURCES[src]}`];
  s.pre.gain.setTargetAtTime(pre ? v : 0, time, glide);
  s.post.gain.setTargetAtTime(pre ? 0 : v, time, glide);
}
const sendBase = (fx, src) => Math.max(0, Math.min(1, (settings[`${fx}Send${SEND_SOURCES[src]}`] || 0) / 100));
/** Back to the sends and delay as set. */
function fxAutoRestore(time = ctx?.currentTime) {
  fxAutoLive = false;
  throwTail = 0;
  if (!ctx || !delayFx) return;
  for (const fx of ['delay', 'reverb']) for (const src of Object.keys(SEND_SOURCES)) sendAt(fx, src, sendBase(fx, src), time, 0.05);
  delayFx.setFeedback(settings.delayFeedback / 100, time, 0.05);
  delayFx.setTone(settings.delayTone, time, 0.05);
}
/** On each beat: where the automation has the effects now. */
function fxAutoBeat(time, pulse) {
  if (!ctx || !delayFx || pulse % PPQN !== 0) return;
  const bar = Math.floor(pulse / (PPQN * 4));
  const beat = (pulse / PPQN) % 4;
  const arr = settings.fxArr && arrOn && arrSection ? ARR_FX[arrSection] : null;
  const move = arr ? arr[0] : settings.fxAuto;
  const depth = ((settings.fxDepth ?? 60) / 100) * (arr ? arr[1] : 1);
  const [k, len] = fxSpan(bar);
  const every = Number(settings.fxThrow) || 0;
  const throwing = beat === 3 && ((every > 0 && (k + 1) % every === 0) || (!!arr?.[2] && k === len - 1));
  if ((move === 'off' || !FX_MOVES[move] || depth <= 0) && !throwing && !throwTail) {
    if (fxAutoLive) fxAutoRestore(time);
    return;
  }
  fxAutoLive = true;
  const p = Math.min(1, (k + beat / 4) / len); // how far through the section
  const w = move === 'swell' ? p * p : move === 'wash' ? 1 : move === 'breathe' ? 0.5 - 0.5 * Math.cos((2 * Math.PI * ((bar % 4) + beat / 4)) / 4) : 0;
  const glide = (60 / currentBpm()) / 3;
  const kicked = new Set(throwing ? throwSources(settings.fxThrowWho) : []);
  if (throwing && arr?.[2] && !every) for (const src of throwSources('lead')) kicked.add(src);
  for (const fx of ['delay', 'reverb']) {
    for (const src of Object.keys(SEND_SOURCES)) {
      const base = sendBase(fx, src);
      let v = base;
      if (base > 0 && move === 'dry') v = base * (1 - 0.8 * depth);
      else if (base > 0) v = base + (Math.min(0.9, base * 2 + 0.25) - base) * depth * w;
      if (fx === 'delay' && kicked.has(src)) v = Math.max(v, 0.8);
      sendAt(fx, src, v, time, kicked.has(src) ? 0.005 : glide);
    }
  }
  let fb = settings.delayFeedback / 100;
  if (move === 'dry') fb *= 1 - 0.5 * depth;
  else fb += (0.8 - fb) * depth * w * 0.5;
  if (throwing) throwTail = 5;
  if (throwTail > 0) { fb = Math.max(fb, 0.62); throwTail--; }
  delayFx.setFeedback(fb, time, glide);
  const tone = settings.delayTone * (move === 'swell' ? 1 + 1.5 * depth * w : move === 'dry' ? 1 - 0.3 * depth : 1);
  delayFx.setTone(Math.max(200, Math.min(12000, tone)), time, glide);
}
bindSelect('fx-auto', 'fxAuto', Object.entries(FX_MOVES), () => { if (!playing) fxAutoRestore(); });
bindRange('fx-depth', 'fxDepth', (v) => `${v}%`);
bindSelect('fx-throw', 'fxThrow', FX_THROWS.map(([v, l]) => [String(v), l]), () => { if (!playing) fxAutoRestore(); });
bindSelect('fx-throw-who', 'fxThrowWho', Object.entries(FX_THROW_WHO));
const renderFxArr = () => { $('fx-arr').checked = !!settings.fxArr; };
onRecall(renderFxArr)();
$('fx-arr').addEventListener('change', () => { settings.fxArr = $('fx-arr').checked; save(); });
bindLog('reverb-size', 'reverbSize', 300, 8000, (ms) => `${(ms / 1000).toFixed(1)} s`, applyFx);
bindRange('reverb-pre', 'reverbPre', (v) => `${v} ms`, applyFx);
bindLog('reverb-tone', 'reverbTone', 150, 12000, formatHz, applyFx);
bindSelect('reverb-character', 'reverbCharacter', Object.entries(REVERB_CHARACTERS).map(([k, c]) => [k, c.label]), applyFx);

// ---- Harmonizer (H949-style), laid out like the H949's front panel: the Function button
// picks the Pitch Change group or the Delay group, each with four modes; Algorithm 1/2;
// Repeat; Feedback; and separate Main (processed) and Delay (plain delayed) output levels.
const HARM_GROUPS = {
  pitch: [[0, 'Norm'], [1, 'Extend'], [2, 'μPC'], [3, 'Reverse']],
  delay: [[4, 'Delay'], [5, 'Random'], [6, 'Flange'], [7, 'Reverse']],
};
/** The worklet mode for the Function and mode switches. */
const harmWorkletMode = () => (settings.harmFunc === 'delay' ? settings.harmDelayMode : settings.harmPitchMode);
/** μPC: 0.1% steps of pitch ratio, as semitones. */
const microSemis = () => 12 * Math.log2(1 + settings.harmMicro / 1000);

function applyHarm() {
  if (!ctx || !harmOut) return;
  const now = ctx.currentTime;
  if (harmNode) {
    const p = (name) => harmNode.parameters.get(name);
    const set = (name, v) => p(name).setTargetAtTime(v, now, 0.02);
    // Switches change at once (a glide would pass through the modes in between).
    p('mode').setValueAtTime(harmWorkletMode(), now);
    p('algorithm').setValueAtTime(settings.harmAlgorithm, now);
    p('repeat').setValueAtTime(settings.harmRepeat ? 1 : 0, now);
    set('pitch', settings.harmPitchMode === 2 && settings.harmFunc === 'pitch' ? microSemis() : settings.harmPitch);
    set('spread', settings.harmSpread);
    set('delay', settings.harmDelay / 1000);
    set('feedback', settings.harmFeedback / 100);
    set('grain', settings.harmGrain / 1000);
    set('main', 1);
    set('delayOut', settings.harmDelayLevel / 100);
  }
  harmOut.gain.setTargetAtTime(settings.harmMuted ? 0 : settings.harmLevel / 100, now, 0.02);
  for (const src of Object.keys(SEND_SOURCES)) setSend('harm', src);
}

// Older saves had one Mode menu (0 Pitch … 6 Repeat): carry it over once.
if (settings.harmMode !== undefined) {
  const old = Number(settings.harmMode) || 0;
  delete settings.harmMode;
  settings.harmFunc = [4, 5].includes(old) ? 'delay' : 'pitch';
  settings.harmPitchMode = old === 2 ? 3 : 0;
  settings.harmDelayMode = old === 5 ? 6 : old === 3 ? 5 : 4;
  settings.harmAlgorithm = old === 1 ? 2 : 1;
  settings.harmRepeat = old === 6;
}
if (!['pitch', 'delay'].includes(settings.harmFunc)) settings.harmFunc = 'pitch';
for (const [k, v] of Object.entries({ harmPitchMode: 0, harmDelayMode: 4, harmAlgorithm: 1, harmRepeat: false, harmMicro: 8, harmDelayLevel: 0 })) {
  DEFAULTS[k] ??= v;
  if (settings[k] === undefined) settings[k] = v;
}

const HARM_PRESETS = {
  'Micro-pitch double': { harmFunc: 'pitch', harmPitchMode: 2, harmMicro: 8, harmSpread: 12, harmDelay: 15, harmFeedback: 0, harmDelayLevel: 0 },
  'Fifth up spiral': { harmFunc: 'pitch', harmPitchMode: 0, harmPitch: 7, harmSpread: 0, harmDelay: 80, harmFeedback: 45 },
  'Octave up shimmer': { harmFunc: 'pitch', harmPitchMode: 1, harmPitch: 12, harmSpread: 6, harmDelay: 140, harmFeedback: 40, harmGrain: 80, harmAlgorithm: 2 },
  'Octave down thunder': { harmFunc: 'pitch', harmPitchMode: 1, harmPitch: -12, harmDelay: 60, harmFeedback: 30, harmGrain: 90, harmAlgorithm: 2 },
  'Rising staircase': { harmFunc: 'pitch', harmPitchMode: 0, harmPitch: 1, harmDelay: 110, harmFeedback: 75 },
  'Falling staircase': { harmFunc: 'pitch', harmPitchMode: 0, harmPitch: -1, harmDelay: 110, harmFeedback: 75 },
  'Glitch': { harmFunc: 'pitch', harmPitchMode: 1, harmPitch: 3, harmSpread: 10, harmDelay: 35, harmFeedback: 60, harmGrain: 8, harmAlgorithm: 1 },
  'Reverse shimmer': { harmFunc: 'pitch', harmPitchMode: 3, harmPitch: 12, harmSpread: 8, harmDelay: 250, harmFeedback: 35 },
  'Backwards': { harmFunc: 'delay', harmDelayMode: 7, harmDelay: 300, harmFeedback: 20 },
  'Double-track': { harmFunc: 'delay', harmDelayMode: 5, harmDelay: 20, harmGrain: 40, harmFeedback: 0, harmSpread: 50, harmDelayLevel: 0 },
  'Slapback': { harmFunc: 'delay', harmDelayMode: 4, harmDelay: 95, harmFeedback: 10, harmSpread: 30 },
  'Jet flange': { harmFunc: 'delay', harmDelayMode: 6, harmFeedback: 70, harmGrain: 100, harmSpread: 25 },
  'Harmony + slap': { harmFunc: 'pitch', harmPitchMode: 0, harmPitch: 7, harmDelay: 90, harmFeedback: 0, harmDelayLevel: 60 },
};

// What each knob does in each mode (null = not used: dimmed).
function harmLabels() {
  const m = harmWorkletMode();
  const reverse = m === 3 || m === 7;
  return {
    pitch: m === 2 ? null : m >= 4 ? null : 'Pitch',
    micro: m === 2 ? 'μPC' : null,
    spread: m >= 4 ? (m === 4 ? 'L/R offset' : m === 5 ? 'L/R spread' : m === 6 ? 'L/R phase' : null) : 'Spread',
    delay: reverse ? 'Segment' : 'Delay',
    grain: m === 1 ? 'Segment' : m === 5 || m === 6 ? 'Rate' : null,
  };
}
const hm = () => harmWorkletMode();
const fmtSpread = (v) => (hm() === 4 ? `${(v * 0.1).toFixed(1)} ms` : hm() >= 5 ? `${Math.round(v)}%` : `${v} ¢`);
const fmtGrain = (v) => (hm() === 5 ? `${(1000 / (v * 10)).toFixed(1)}/s` : hm() === 6 ? `${((v * 40) / 1000).toFixed(1)} s` : `${v} ms`);
// Pitch shown as the H949 shows it: a ratio (×0.500 an octave down … ×2.000 an octave up).
const fmtRatio = (st) => `×${Math.pow(2, st / 12).toFixed(3)}`;
const fmtMicro = (v) => `×${(1 + v / 1000).toFixed(3)}`;
const harmControls = [];
for (const [id, key, fmt] of [
  ['harm-pitch', 'harmPitch', fmtRatio], ['harm-micro', 'harmMicro', fmtMicro], ['harm-spread', 'harmSpread', fmtSpread],
  ['harm-delay', 'harmDelay', (v) => `${v} ms`], ['harm-feedback', 'harmFeedback', (v) => `${v}%`],
  ['harm-grain', 'harmGrain', fmtGrain], ['harm-level', 'harmLevel', (v) => `${v}%`],
  ['harm-delay-level', 'harmDelayLevel', (v) => `${v}%`],
]) {
  bindRange(id, key, fmt, applyHarm);
  harmControls.push([id, key, fmt]);
}
for (const src of Object.values(SEND_SOURCES)) {
  bindRange(`harm-send-${src.toLowerCase()}`, `harmSend${src}`, (v) => `${v}%`, applyHarm);
}

/** Draw the switches, relabel and dim the knobs for the current mode, refresh the readouts. */
function renderHarm() {
  for (const b of $('harm-func').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.func === settings.harmFunc));
  const modes = $('harm-modes');
  modes.replaceChildren();
  const current = harmWorkletMode();
  for (const [m, label] of HARM_GROUPS[settings.harmFunc]) {
    const b = document.createElement('button');
    b.textContent = label;
    b.setAttribute('aria-pressed', String(m === current));
    b.setAttribute('aria-label', `Harmonizer ${settings.harmFunc} mode ${label}`);
    b.addEventListener('click', () => {
      if (settings.harmFunc === 'delay') settings.harmDelayMode = m; else settings.harmPitchMode = m;
      renderHarm();
      applyHarm();
      save();
    });
    modes.append(b);
  }
  for (const b of $('harm-alg').querySelectorAll('button')) b.setAttribute('aria-pressed', String(Number(b.dataset.alg) === settings.harmAlgorithm));
  $('harm-repeat').setAttribute('aria-pressed', String(!!settings.harmRepeat));
  const labels = harmLabels();
  for (const [name, text] of Object.entries(labels)) {
    const field = $(`harm-${name}`).closest('label');
    if (!field.dataset.base) field.dataset.base = field.firstChild.textContent.trim();
    field.firstChild.textContent = `${text || field.dataset.base} `;
    field.classList.toggle('dim', !text);
  }
  // μPC replaces the Pitch knob; the other modes hide the μPC one.
  $('harm-micro').closest('label').hidden = harmWorkletMode() !== 2;
  $('harm-pitch').closest('label').hidden = harmWorkletMode() === 2;
  for (const [id, key, fmt] of harmControls) $(`${id}-val`).textContent = fmt(settings[key]);
}
for (const b of $('harm-func').querySelectorAll('button')) {
  b.addEventListener('click', () => { settings.harmFunc = b.dataset.func; renderHarm(); applyHarm(); save(); });
}
for (const b of $('harm-alg').querySelectorAll('button')) {
  b.addEventListener('click', () => { settings.harmAlgorithm = Number(b.dataset.alg); renderHarm(); applyHarm(); save(); });
}
$('harm-repeat').addEventListener('click', () => { settings.harmRepeat = !settings.harmRepeat; renderHarm(); applyHarm(); save(); });
onRecall(renderHarm)();

const harmPreset = $('harm-preset');
for (const name of Object.keys(HARM_PRESETS)) harmPreset.add(new Option(name, name));
harmPreset.addEventListener('change', () => {
  const p = HARM_PRESETS[harmPreset.value];
  harmPreset.value = '';
  if (!p) return;
  Object.assign(settings, { harmRepeat: false, harmAlgorithm: 1, harmDelayLevel: 0 }, p);
  for (const [id, key] of harmControls) $(id).value = settings[key];
  renderHarm();
  applyHarm();
  save();
});
for (const fx of ['delay', 'reverb']) {
  for (const src of Object.values(SEND_SOURCES)) {
    bindRange(`${fx}-send-${src.toLowerCase()}`, `${fx}Send${src}`, (v) => `${v}%`, applyFx);
  }
}

// Each section's own sends, in its window: the same sends as in the Effects window (moving
// either moves both).
{
  const SEND_PANELS = { ...Object.fromEntries(SYNTHS.map((m) => [`s${m}`, `#syn${m}-panel`])), bass: '#mono-panel', drums: '#drum-panel', break: '#break-panel', image: '#image-panel' };
  const FX_LABELS = { delay: 'Delay', reverb: 'Reverb', harm: 'Harmonizer' };
  for (const [src, selector] of Object.entries(SEND_PANELS)) {
    const panel = document.querySelector(selector);
    if (!panel) continue;
    const row = document.createElement('div');
    row.className = 'row sends-row';
    // The label folds the sends away (remembered per window, on this device); folded, it shows their levels.
    const head = document.createElement('button');
    head.className = 'fold-toggle sends-toggle';
    head.title = 'This section\'s sends into the Effects (the same sends as in the Effects window). Tap to show or hide them.';
    row.append(head);
    const sliders = [];
    const renderFold = () => {
      const open = settings.sendsOpen?.[src] !== false;
      head.setAttribute('aria-expanded', String(open));
      row.classList.toggle('folded', !open);
      for (const l of sliders) l.hidden = !open;
      head.textContent = open ? 'Sends' : `Sends: ${Object.keys(FX_LABELS).map((fx) => `${{ delay: 'Dly', reverb: 'Rvb', harm: 'Hrm' }[fx]} ${settings[`${fx}Send${SEND_SOURCES[src]}`] ?? 0}`).join(' · ')}`;
    };
    head.addEventListener('click', () => {
      if (!settings.sendsOpen || typeof settings.sendsOpen !== 'object') settings.sendsOpen = {};
      settings.sendsOpen[src] = settings.sendsOpen[src] === false;
      renderFold();
      save();
    });
    for (const [fx, name] of Object.entries(FX_LABELS)) {
      const twin = $(`${fx}-send-${SEND_SOURCES[src].toLowerCase()}`);
      const key = `${fx}Send${SEND_SOURCES[src]}`;
      const label = document.createElement('label');
      label.className = 'field slider';
      const out = document.createElement('output');
      const input = document.createElement('input');
      input.type = 'range';
      input.min = '0';
      input.max = '100';
      input.id = `${src}-${fx}-send`;
      label.append(`${name} `, out, input);
      const show = () => { input.value = String(settings[key] ?? 0); out.textContent = `${settings[key] ?? 0}%`; renderFold(); };
      input.addEventListener('input', () => {
        twin.value = input.value;
        twin.dispatchEvent(new Event('input')); // the Effects window's slider does the rest
        show();
      });
      twin.addEventListener('input', show);
      onRecall(show);
      sliders.push(label);
      row.append(label);
      show();
    }
    const before = src === 'break' ? panel.querySelector('.track-samples') : null;
    if (before) before.before(row); else panel.append(row);
  }
}

// ---------------------------------------------------------------- UI: oscillator 2
function renderOsc2() {
  $('osc2-on').setAttribute('aria-pressed', String(settings.osc2On));
  $('osc2-on').textContent = settings.osc2On ? 'On' : 'Off';
  $('osc2-panel').classList.toggle('off', !settings.osc2On);
  $('bassline-row').hidden = settings.osc2Mode !== 'line';
  bassPlan = null; // start the line afresh on the next beat
  $('osc2-mode').querySelectorAll('button').forEach((b) => {
    const sel = b.dataset.mode === settings.osc2Mode;
    b.setAttribute('aria-pressed', String(sel));
    b.setAttribute('aria-checked', String(sel));
  });
  renderSteps();
}

$('osc2-on').addEventListener('click', () => {
  settings.osc2On = !settings.osc2On;
  renderOsc2();
  save();
});
for (const [mode, label] of Object.entries(OSC2_MODES)) {
  const b = document.createElement('button');
  b.textContent = label;
  b.dataset.mode = mode;
  b.setAttribute('role', 'radio');
  b.addEventListener('click', () => {
    settings.osc2Mode = mode;
    renderOsc2();
    save();
  });
  $('osc2-mode').append(b);
}
for (let t = -24; t <= 24; t++) {
  const oct = t % 12 === 0 && t !== 0 ? ` (${t > 0 ? '+' : ''}${t / 12} oct)` : '';
  $('osc2-transpose').add(new Option(`${t > 0 ? '+' : ''}${t}${oct}`, String(t)));
}
bindSelect('osc2-bass-style', 'osc2BassStyle', Object.entries(BASS_STYLES), () => { bassPlan = null; renderBassRate(); });
bindSelect('osc2-bass-rate', 'osc2BassRate', Object.keys(BASS_RATES).map((r) => [r, r === 'auto' ? 'Auto (the style\'s)' : r]), () => { bassPlan = null; });
$('osc2-bass-inv').checked = !!settings.osc2BassInv;
onRecall(() => { $('osc2-bass-inv').checked = !!settings.osc2BassInv; });
$('osc2-bass-inv').addEventListener('change', () => { settings.osc2BassInv = $('osc2-bass-inv').checked; bassPlan = null; save(); });
/** Bossa has its own rhythm: the Rate doesn't apply to it. */
function renderBassRate() { $('osc2-bass-rate').disabled = bassStyle() === 'bossa'; }
renderBassRate();
onRecall(renderBassRate);
bindSelect('osc2-transpose', 'osc2Transpose');
bindRange('osc2-level', 'osc2Level', (v) => `${v}%`);
for (let c = 1; c <= 16; c++) $('osc2-midi-ch').add(new Option(String(c), String(c - 1)));
bindSelect('osc2-midi-ch', 'osc2MidiCh', null, () => midi.allNotesOff());
bindSelect('osc2-mod', 'osc2Mod', Object.entries(MOD_TYPES), showModDepth);
bindRange('osc2-mod-depth', 'osc2ModDepth', () => modDepthLabel());
function modDepthLabel() {
  const d = settings.osc2ModDepth;
  return settings.osc2Mod === 'fm' ? `index ${((d / 100) * MAX_FM_INDEX).toFixed(1)}` : `${d}%`;
}
function showModDepth() {
  $('osc2-mod-depth').disabled = settings.osc2Mod === 'off';
  $('osc2-mod-depth-val').textContent = modDepthLabel();
}
showModDepth();
onRecall(showModDepth);

// ---------------------------------------------------------------- UI: sequencer
const stepEls = [];

function renderLengthButtons() {
  const wrap = $('length');
  wrap.replaceChildren();
  for (let n = MIN_SEQ_LENGTH; n <= MAX_SEQ_LENGTH; n++) {
    const b = document.createElement('button');
    b.textContent = n;
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(n === settings.length));
    b.setAttribute('aria-pressed', String(n === settings.length));
    b.title = `${n} steps`;
    b.addEventListener('click', () => {
      settings.length = n;
      engine.setLength(n);
      renderLengthButtons();
      renderSteps();
      save();
    });
    wrap.append(b);
  }
}

function formatOffset(v) {
  return v > 0 ? `+${v}` : String(v);
}

function buildSteps() {
  const wrap = $('steps');
  for (let i = 0; i < MAX_SEQ_LENGTH; i++) {
    const el = document.createElement('div');
    el.className = 'step';
    el.innerHTML = `
      <div class="led"></div>
      <div class="num" aria-label="Step ${i + 1}">${i + 1}</div>
      <button class="step-on" aria-pressed="true"
        title="Off: no new note; a still-ringing tail slides to the next arp note plus this step's interval">On</button>
      <span class="osc2-val" title="Oscillator 2 offset for this step"></span>
      <div class="controls">
        <div class="col">
          <span class="cap">Pitch</span>
          <span class="value pitch-val"></span>
          <input class="vslider pitch" type="range" min="${-PITCH_RANGE}" max="${PITCH_RANGE}" step="1"
            aria-label="Step ${i + 1} pitch (semitones)" title="Double-click to reset" />
          <div class="nudge">
            <button data-d="-12" title="Down an octave">−12</button>
            <button data-d="12" title="Up an octave">+12</button>
          </div>
          <div class="nudge">
            <button data-d="-1" title="Down a semitone">−</button>
            <button data-d="1" title="Up a semitone">+</button>
          </div>
        </div>
        <div class="col">
          <span class="cap">Vol</span>
          <span class="value vol-val"></span>
          <input class="vslider vol" type="range" min="0" max="100" step="1"
            aria-label="Step ${i + 1} volume" title="Double-click for 100%" />
        </div>
      </div>`;
    const pitch = el.querySelector('.pitch');
    const vol = el.querySelector('.vol');
    el.querySelector('.step-on').addEventListener('click', () => update({ on: engine.steps[i].on === false }));
    const update = (patch) => {
      engine.setStep(i, patch);
      settings.steps[i] = { ...engine.steps[i] };
      renderStep(i);
      save();
    };
    pitch.addEventListener('input', () => update({ offset: Number(pitch.value) }));
    pitch.addEventListener('dblclick', () => update({ offset: 0 }));
    vol.addEventListener('input', () => update({ volume: Number(vol.value) }));
    vol.addEventListener('dblclick', () => update({ volume: 100 }));
    el.querySelectorAll('.nudge button').forEach((b) => {
      b.addEventListener('click', () => update({ offset: engine.steps[i].offset + Number(b.dataset.d) }));
    });
    wrap.append(el);
    stepEls.push(el);
  }
}

function renderStep(i) {
  const el = stepEls[i];
  const { offset, volume, on } = engine.steps[i];
  const toggle = el.querySelector('.step-on');
  toggle.setAttribute('aria-pressed', String(on !== false));
  toggle.textContent = on === false ? 'Off' : 'On';
  el.classList.toggle('rest', on === false);
  el.querySelector('.pitch').value = offset;
  el.querySelector('.vol').value = volume;
  const pv = el.querySelector('.pitch-val');
  pv.textContent = formatOffset(offset);
  pv.className = `value pitch-val${offset > 0 ? ' up' : offset < 0 ? ' down' : ''}`;
  el.querySelector('.vol-val').textContent = volume === 0 ? 'mute' : `${volume}%`;
  const o2 = settings.osc2Mode === 'invert' ? -offset : offset;
  el.querySelector('.osc2-val').textContent = settings.osc2On ? `osc 2: ${formatOffset(o2)}` : '';
}

function renderSteps() {
  stepEls.forEach((el, i) => {
    const off = i >= engine.length;
    el.classList.toggle('disabled', off);
    el.querySelectorAll('input, button').forEach((c) => { c.disabled = off; });
    renderStep(i);
  });
}

// ---- PLO: a Pot-Limit Omaha starting hand dealt into the sequencer (see plo.js).
function dealPlo(onBar = false) {
  const cards = dealHand();
  const strength = handStrength(cards);
  const steps = handSteps(cards, strength);
  settings.length = 4;
  engine.setLength(4);
  steps.forEach((st, i) => engine.setStep(i, st));
  settings.steps = engine.steps.map((st) => ({ ...st }));
  settings.ploHand = { cards, strength };
  const draw = () => { renderLengthButtons(); renderSteps(); renderPlo(); };
  if (onBar) requestAnimationFrame(draw); else draw();
  save();
}
function renderPlo() {
  const h = settings.ploHand;
  const el = $('plo-hand');
  if (!h?.cards?.length) { el.textContent = 'No hand yet'; el.classList.add('empty'); return; }
  el.classList.remove('empty');
  el.replaceChildren(...h.cards.map((c) => {
    const card = document.createElement('span');
    card.className = `plo-card${c.suit === 1 || c.suit === 2 ? ' red' : ''}`;
    card.textContent = cardName(c);
    return card;
  }), Object.assign(document.createElement('span'), {
    className: `plo-rate plo-${tierOf(h.strength)}`,
    textContent: `${tierOf(h.strength)} · better than ${Math.round(h.strength * 100)}% · ${describeHand(h.cards)}`,
  }));
}
for (const [v, l] of [[0, 'by hand'], [1, '1 bar'], [2, '2 bars'], [4, '4 bars'], [8, '8 bars']]) $('plo-every').add(new Option(l, String(v)));
$('plo-every').value = String(settings.ploEvery || 0);
$('plo-every').addEventListener('change', () => { settings.ploEvery = Number($('plo-every').value); save(); });
$('plo-deal').addEventListener('click', () => dealPlo());
onRecall(() => { $('plo-every').value = String(settings.ploEvery || 0); renderPlo(); });
renderPlo();

// ---- Process: music as a gradual process, after Steve Reich (reich.js). A cycle of pulses, each
// a note or a rest, gates the arp's notes (or the chord rhythm's hits), and changes a pulse at a
// time every few bars. One for each: the Sequencer's row (the arp) and the Chord rhythm's.
function reichModule({ id, process, pattern, every, offText }) {
  const m = { state: null, cells: [] };
  m.on = () => !!m.state && settings[process] !== 'off';
  m.restart = () => {
    m.state = settings[process] === 'off' ? null : reichStart(settings[process], patternFor(settings[pattern]));
    m.render();
  };
  m.render = () => {
    const st = m.state;
    const strip = $(`${id}-strip`);
    $(`${id}-pattern`).disabled = $(`${id}-every`).disabled = $(`${id}-restart`).disabled = !st;
    if (!st) { strip.replaceChildren(); m.cells = []; $(`${id}-status`).textContent = offText; return; }
    m.cells = st.mask.map((on, i) => {
      const c = document.createElement('span');
      const soft = on && st.strong && !st.strong[i];
      c.className = `reich-cell${on ? ' on' : ''}${soft ? ' soft' : ''}${!on && st.target[i] && st.phase !== 'phase' ? ' ghost' : ''}${i === st.downbeat ? ' db' : ''}${i === st.changed ? ' changed' : ''}`;
      c.title = `Pulse ${i + 1}: ${on ? (soft ? 'a soft note (one part only)' : 'a note') : 'a rest'}${i === st.downbeat ? ' · the downbeat it suggests' : ''}`;
      return c;
    });
    strip.replaceChildren(...m.cells);
    const notes = st.mask.filter(Boolean).length;
    const of = st.target.filter(Boolean).length;
    const where = st.downbeat === null ? '' : ` · the downbeat sounds like pulse ${st.downbeat + 1}${st.moved ? ' (it moved)' : ''}`;
    const stage = st.phase === 'phase'
      ? (st.rot ? `the copy ${st.rot} pulse${st.rot > 1 ? 's' : ''} behind` : 'in unison')
      : st.phase === 'full' ? `the whole pattern (${notes} notes)` : `${notes} of ${of} notes${st.phase === 'strip' || st.phase === 'bare' ? ', thinning' : ''}`;
    $(`${id}-status`).textContent = stage + where;
  };
  m.showPos = (pos) => m.cells.forEach((c, i) => c.classList.toggle('now', i === pos));
  /** On the bar line, every few bars: the next stage. */
  m.bar = (pulse, time) => {
    if (!m.on() || pulse <= 0 || pulse % (PPQN * 4 * settings[every])) return;
    m.state = reichNext(m.state, settings[process]);
    uiEvents.push({ kind: 'reich-stage', time, which: id });
  };
  bindSelect(`${id}-process`, process, Object.entries(REICH_PROCESSES), m.restart);
  bindSelect(`${id}-pattern`, pattern, Object.entries(REICH_PATTERNS).map(([k, { label }]) => [k, label]), m.restart);
  bindSelect(`${id}-every`, every, REICH_EVERY.map((n) => [n, `${n} bar${n > 1 ? 's' : ''}`]));
  $(`${id}-restart`).addEventListener('click', m.restart);
  m.restart();
  return m;
}
const arpReich = reichModule({ id: 'reich', process: 'reichProcess', pattern: 'reichPattern', every: 'reichEvery', offText: 'Off: the arp plays every step' });
const chordReich = reichModule({ id: 'chord-reich', process: 'chordReichProcess', pattern: 'chordReichPattern', every: 'chordReichEvery', offText: 'Off: the Euclidean pattern plays' });
const reichModules = { reich: arpReich, 'chord-reich': chordReich };

$('seq-reset').addEventListener('click', () => {
  for (let i = 0; i < MAX_SEQ_LENGTH; i++) engine.setStep(i, { offset: 0, volume: 100, on: true });
  settings.steps = engine.steps.map((s) => ({ ...s }));
  renderSteps();
  settings.ploHand = null; // (no hand's steps any more)
  renderPlo();
  save();
});

function clearCurrentStep() {
  stepEls.forEach((el) => el.classList.remove('current'));
  document.querySelectorAll('.key.sounding').forEach((k) => k.classList.remove('sounding'));
}

// ---------------------------------------------------------------- UI: keyboard
const KEY_MAP = {
  a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11,
  k: 12, o: 13, l: 14, p: 15, ';': 16,
};
const keyEls = new Map();
const pointerNotes = new Map();

function buildKeyboard() {
  const kb = $('keyboard');
  kb.replaceChildren();
  keyEls.clear();
  const base = (settings.baseOctave + 1) * 12;
  const whites = [];
  for (let n = base; n < base + 25; n++) {
    if (![1, 3, 6, 8, 10].includes(n % 12)) whites.push(n);
  }
  const whiteW = 100 / whites.length;
  for (let n = base; n < base + 25; n++) {
    const black = [1, 3, 6, 8, 10].includes(n % 12);
    const k = document.createElement('div');
    k.className = `key${black ? ' black' : ''}`;
    k.dataset.note = n;
    k.title = noteName(n);
    if (black) {
      const leftWhites = whites.filter((w) => w < n).length;
      k.style.left = `calc(${leftWhites * whiteW}% - ${whiteW * 0.3}%)`;
      k.style.width = `${whiteW * 0.6}%`;
    }
    kb.append(k);
    keyEls.set(n, k);
  }
  $('oct-label').textContent = noteName(base);
  renderKeyState();
}

// Touch: a long press or a slide across the keys mustn't select text or open the
// callout / context menu (on phones that steals the gesture from the keys).
{
  const keysPanel = $('keyboard').closest('.panel');
  for (const type of ['selectstart', 'contextmenu']) {
    keysPanel.addEventListener(type, (e) => {
      if (!e.target.closest('select, input')) e.preventDefault();
    });
  }
  $('keyboard').addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
}
$('keyboard').addEventListener('pointerdown', (e) => {
  const key = e.target.closest('.key');
  if (!key) return;
  e.preventDefault();
  const n = Number(key.dataset.note);
  pointerNotes.set(e.pointerId, n);
  key.releasePointerCapture?.(e.pointerId);
  noteOn(n, 100);
});
const pointerUp = (e) => {
  const n = pointerNotes.get(e.pointerId);
  if (n === undefined) return;
  pointerNotes.delete(e.pointerId);
  noteOff(n);
};
window.addEventListener('pointerup', pointerUp);
window.addEventListener('pointercancel', pointerUp);
$('keyboard').addEventListener('pointerover', (e) => {
  // Glide across keys while the pointer is down.
  if (!pointerNotes.has(e.pointerId)) return;
  const key = e.target.closest('.key');
  if (!key) return;
  const n = Number(key.dataset.note);
  const prev = pointerNotes.get(e.pointerId);
  if (n === prev) return;
  pointerNotes.set(e.pointerId, n);
  noteOff(prev);
  noteOn(n, 100);
});

function renderKeyState() {
  for (const [n, k] of keyEls) {
    k.classList.toggle('held', engine.physical.has(n));
    k.classList.toggle('latched', engine.notes.some((x) => x.note === n));
  }
}

function shiftOctave(d) {
  settings.baseOctave = Math.min(7, Math.max(0, settings.baseOctave + d));
  buildKeyboard();
  save();
}
$('oct-down').addEventListener('click', () => shiftOctave(-1));
$('oct-up').addEventListener('click', () => shiftOctave(1));
$('panic').addEventListener('click', () => {
  engine.clearNotes();
  holdCount.clear();
  pointerNotes.clear();
  heldKeys.clear();
  heldChords.clear();
  renderChordPads();
  synth?.panic();
  for (const v of [...Object.values(ms20s), ...Object.values(prodigies)]) v.silence();
  padVoices.clear(); // silenced by panic; the next step restarts whatever should still sound
  midi.allNotesOff();
  renderKeyState();
});

// ---------------------------------------------------------------- UI: chord pads
const CHORD_KEYS = { 1: 'maj', 2: 'min', 3: 'min7', 4: 'maj7' };
const heldChords = new Map(); // source id -> {type, notes}

function chordRootNote() {
  return (settings.baseOctave + 1) * 12 + settings.chordRoot;
}

function pressChord(id, type) {
  if (heldChords.has(id)) return;
  const notes = chordNotes(chordRootNote(), type);
  heldChords.set(id, { type, notes });
  notes.forEach((n) => noteOn(n, 100));
  renderChordPads();
}

function releaseChord(id) {
  const held = heldChords.get(id);
  if (!held) return;
  heldChords.delete(id);
  held.notes.forEach((n) => noteOff(n));
  renderChordPads();
}

function renderChordPads() {
  const active = new Set([...heldChords.values()].map((c) => c.type));
  document.querySelectorAll('.chord-pad').forEach((b) => {
    b.setAttribute('aria-pressed', String(active.has(b.dataset.chord)));
  });
}

function buildChordPads() {
  const root = $('chord-root');
  ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
    .forEach((name, i) => root.add(new Option(name, String(i))));
  root.value = String(settings.chordRoot);
  root.addEventListener('change', () => { settings.chordRoot = Number(root.value); save(); });

  const wrap = $('chord-pads');
  PAD_CHORDS.map((type) => [type, CHORDS[type]]).forEach(([type, { label }], i) => {
    const b = document.createElement('button');
    b.className = 'chord-pad';
    b.dataset.chord = type;
    b.setAttribute('aria-pressed', 'false');
    b.title = `Hold to play ${label} (key ${i + 1})`;
    b.innerHTML = `${label}<small>${i + 1}</small>`;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      pressChord(`pointer:${e.pointerId}`, type);
    });
    // Keyboard activation (Enter/Space on a focused pad) taps the chord.
    b.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
        e.preventDefault();
        e.stopPropagation();
        pressChord(`focus:${type}`, type);
      }
    });
    b.addEventListener('keyup', (e) => {
      if (e.key === 'Enter' || e.key === ' ') releaseChord(`focus:${type}`);
    });
    wrap.append(b);
  });
  const up = (e) => releaseChord(`pointer:${e.pointerId}`);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
}

const heldKeys = new Map();
const typing = (el) => el instanceof HTMLInputElement && (el.type === 'number' || el.type === 'text');
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
  const k = e.key.toLowerCase();
  if (e.code === 'Space') {
    if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLSelectElement) return;
    e.preventDefault();
    if (!e.repeat) setPlaying(!playing);
    return;
  }
  if (e.repeat) { if (k in KEY_MAP) e.preventDefault(); return; }
  if (k in CHORD_KEYS) return pressChord(`key:${k}`, CHORD_KEYS[k]);
  if (k === 'z') return shiftOctave(-1);
  if (k === 'x') return shiftOctave(1);
  if (k in KEY_MAP && !heldKeys.has(k)) {
    const n = (settings.baseOctave + 1) * 12 + KEY_MAP[k];
    if (n > 127) return;
    heldKeys.set(k, n);
    noteOn(n, 100);
  }
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k in CHORD_KEYS) releaseChord(`key:${k}`);
  if (heldKeys.has(k)) {
    noteOff(heldKeys.get(k));
    heldKeys.delete(k);
  }
});
window.addEventListener('blur', () => {
  for (const n of heldKeys.values()) noteOff(n);
  heldKeys.clear();
  for (const id of [...heldChords.keys()]) releaseChord(id);
});

// ---------------------------------------------------------------- UI: animation loop
let lastStepEl = null;
const soundingTimers = [];
// Readout: the tuning, the key it's anchored to, and the chord it's following now
// (with how far that chord's root is tuned from equal temperament).
const TUNING_SHORT = { equal: 'Equal', just: 'Just 5-limit', just7: 'Just 7-limit' };
let tuneReadout = '';
let tuneReadoutAt = 0;
function showTuning(nowMs) {
  if (nowMs - tuneReadoutAt < 120) return; // a few times a second is plenty
  tuneReadoutAt = nowMs;
  const tonic = tonicPc();
  const keyText = tonic === null ? '—' : `${NOTE_CLASSES[tonic]}${settings.tuningKey === 'auto' ? ' (auto)' : ''}`;
  const key = chordRoot();
  let chordText = '—';
  if (key) {
    const [, r, d] = key.split('|');
    const root = Number(r);
    const slot = settings.progOn && progIndex >= 0 ? slotOn(progIndex) : null;
    const name = slot && slot.type !== 'rest'
      ? chordName(root, slot.type, slot.flat)
      : NOTE_CLASSES[root] + (d === '1' ? '°' : '');
    const cents = settings.tuning === 'equal' ? 0 : tuningCents(60 + root, key);
    chordText = Math.abs(cents) >= 0.05 ? `${name} ${cents > 0 ? '+' : '−'}${Math.abs(cents).toFixed(1)}¢` : name;
  }
  const text = `${TUNING_SHORT[settings.tuning]}|${keyText}|${chordText}`;
  if (text === tuneReadout) return;
  tuneReadout = text;
  $('out-tuning').textContent = TUNING_SHORT[settings.tuning];
  $('out-key').textContent = keyText;
  $('out-chord').textContent = chordText;
}

let lastFrameAt = 0;
function frame() {
  // A second driver for the clock, in case the timer worker was stopped while the phone slept.
  if (playing && settings.sync === 'internal') internalClock.pump();
  // Steadier playback: the display updates about 15 times a second, leaving the rest for sound.
  const nowMs = performance.now();
  if ((settings.stableMode || printing) && nowMs - lastFrameAt < 66) { requestAnimationFrame(frame); return; }
  lastFrameAt = nowMs;
  const now = audioTime();
  showTuning(performance.now());
  while (uiEvents.length && uiEvents[0].time <= now) {
    const ev = uiEvents.shift();
    if (ev.kind === 'mono') {
      showMonoStep(ev.step);
      continue;
    }
    if (ev.kind === 'reich') { reichModules[ev.which]?.showPos(ev.pos); continue; }
    if (ev.kind === 'reich-stage') { reichModules[ev.which]?.render(); continue; }
    if (ev.kind === 'mic') { renderCatches(); continue; }
    if (ev.kind === 'song') {
      showSongBar(ev.bar);
      continue;
    }
    if (ev.kind === 'bass') {
      $('out-osc2-wrap').hidden = false;
      $('out-osc2').textContent = noteName(ev.note);
      continue;
    }
    if (ev.kind === 'parts') { renderParts(); renderSections(); continue; }
    if (ev.kind === 'arr') {
      renderParts();
      renderArr();
      continue;
    }
    if (ev.kind === 'drum-overlay') {
      showDrumOverlay(ev.overlay);
      continue;
    }
    if (ev.kind === 'break') {
      showBreakStep(ev.step, ev.slice, ev.change);
      showPadPlaying(ev.slice);
      continue;
    }
    if (ev.kind === 'drum') {
      showDrumStep(ev.step, ev.hits);
      continue;
    }
    if (ev.kind === 'mouse') { mmDraw(); continue; }
    if (ev.kind === 'image') {
      const head = $('img-head');
      head.hidden = false;
      head.style.left = `calc(${(ev.col / ev.cols) * 100}% - 1px)`;
      continue;
    }
    if (ev.kind === 'prog') {
      showProgSlot(ev.index, ev.fill);
      showProgKey(ev.shift);
      renderKeyState();
      continue;
    }
    if (ev.kind === 'chord') {
      showRhythmPos(ev.rhythmPos);
      for (const { note } of ev.notes) {
        const key = keyEls.get(note);
        if (!key) continue;
        key.classList.add('sounding');
        soundingTimers.push({ key, off: ev.off });
      }
      continue;
    }
    lastStepEl?.classList.remove('current');
    lastStepEl = stepEls[ev.stepIndex];
    lastStepEl.classList.add('current');
    $('out-src').textContent = noteName(ev.sourceNote);
    $('out-note').textContent = ev.silent ? '(arp off)' : ev.rest
      ? `tail → ${noteName(ev.note)}`
      : ev.velocity ? noteName(ev.note) : '(muted)';
    $('out-vel').textContent = ev.velocity && !ev.silent ? `vel ${ev.velocity}` : '';
    if (settings.osc2Mode !== 'line') $('out-osc2-wrap').hidden = ev.note2 === null; // a bass line shows its own notes
    if (ev.note2 !== null) $('out-osc2').textContent = ev.velocity ? noteName(ev.note2) : '(muted)';
    if (ev.velocity && !ev.silent) {
      for (const n of [ev.note, ev.note2]) {
        const key = keyEls.get(n);
        if (!key) continue;
        key.classList.add('sounding');
        soundingTimers.push({ key, off: ev.off });
      }
    }
  }
  for (let i = soundingTimers.length - 1; i >= 0; i--) {
    if (soundingTimers[i].off <= now) {
      soundingTimers[i].key.classList.remove('sounding');
      soundingTimers.splice(i, 1);
    }
  }
  if (settings.sync === 'external' && externalClock.intervals.length && document.activeElement !== $('bpm')) {
    $('bpm').value = externalClock.bpm.toFixed(1);
    // Keep the delay locked to the incoming clock's tempo.
    if (Math.abs(externalClock.bpm - lastDelayBpm) > 0.5) updateDelayTime();
  }
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- sections A–D
// Every module with a pattern has four of them, A–D: the Sequencer, Progression, Chord
// rhythm and Mono here (what each keeps is in SECTION_KEYS), Percussion and Breakbeat with
// their own pattern slots. The one in use lives in the settings as usual; the others wait
// in settings.sectionStore. A new section starts as a copy of the one you were on. While
// playing, a switch comes in on the next bar line. Section (top bar) switches them all.
const SECTION_KEYS = {
  seq: ['steps', 'length', 'ploHand', 'reichProcess', 'reichPattern', 'reichEvery'],
  prog: ['progression', 'progLength', 'progSong', 'progStyle', 'progFill', 'progFillEvery', 'progFillLength', 'progFillChance', 'progNegative', 'progNegativeTonic', 'progNegativeFrom', 'progRhythm', 'progRepeats', 'progBars'],
  chords: ['chordRate', 'chordSteps', 'chordHits', 'chordRotate', 'chordReichProcess', 'chordReichPattern', 'chordReichEvery', 'chordRevoice', 'chordMode', 'chordSyncopate', 'chordTie', 'chordSynths', 'chordKeys'],
  mono: ['monoSeq'],
  // The effects: every delay and reverb send, the delay's time, feedback and tone, the reverb's tone, and the automation.
  effects: [...['delay', 'reverb'].flatMap((fx) => Object.values(SEND_SOURCES).map((src) => `${fx}Send${src}`)), 'delayTime', 'delayFeedback', 'delayTone', 'reverbTone', 'fxAuto', 'fxDepth', 'fxThrow', 'fxThrowWho'],
  // The Arpeggiator: on/off, mode (a solo or invention too), rate, octaves, gate, swing, and the
  // solo's and invention's settings.
  arp: ['arpOn', 'mode', 'rate', 'octaves', 'gate', 'swing', 'soloSpace', 'soloBebop', 'soloRhythm', 'soloBuild', 'bachSubject', 'arpSynths', 'arpMetric', 'arpMetricOn'],
  // The arp's line 2: on/off, its sequence mode, transpose, level and bass line, and its modulation of line 1.
  osc2: ['osc2On', 'osc2Mode', 'osc2Transpose', 'osc2Level', 'osc2Mod', 'osc2ModDepth', 'osc2BassStyle', 'osc2BassRate', 'osc2BassInv', 'line2Synth'],
  // The five synths: each one's engine, level, every engine's settings and its chorus.
  ...Object.fromEntries(SYNTHS.map((m) => [`syn${m}`, synthKeys(m)])),
  // The Image synth's playing (the picture itself is shared by every section).
  image: [
    'imgOn', 'imgBars', 'imgRows', 'imgScale', 'imgLow', 'imgOctaves', 'imgWave', 'imgLevel', 'imgGamma', 'imgSmooth', 'imgInvert',
    'imgNotesTo', 'imgPick', 'imgThreshold', 'imgOwnSound', 'imgMod1Src', 'imgMod1Dest', 'imgMod1Amt', 'imgMod2Src', 'imgMod2Dest', 'imgMod2Amt',
  ],
  mouse: ['mmOn', 'mmMode', 'mmSpread', 'mmMotion', 'mmPattern', 'mmRate', 'mmLen', 'mmTarget', 'mmLow', 'mmHold', 'mmB', 'mmBTarget'],
};
const SECTION_HOME = { arp: 'arp-on', seq: 'length', prog: 'prog-length', chords: 'chord-on', mono: 'mono-on', osc2: 'osc2-on', ...Object.fromEntries(SYNTHS.map((m) => [`syn${m}`, `syn${m}-engine`])), image: 'img-on', mouse: 'mm-on', effects: 'fx-auto-label' }; // where the buttons go
const SECTION_NAMES = { arp: 'arpeggiator', seq: 'sequencer', prog: 'progression', chords: 'chord rhythm', mono: 'mono sequence', osc2: 'arp line 2', ...Object.fromEntries(SYNTHS.map((m) => [`syn${m}`, `synth ${m}`])), drum: 'percussion', break: 'breakbeat', image: 'image synth', mouse: 'harmony mouse', effects: 'effects' };
const pendingSections = new Map(); // module -> section, waiting for the bar line
const SECTION_ALL = ['arp', 'seq', ...SYNTHS.map((m) => `syn${m}`), 'osc2', 'prog', 'chords', 'mono', 'drum', 'break', 'image', 'mouse', 'effects']; // what Section (top bar) switches

function sectionsOk() {
  if (!settings.sectionSlot || typeof settings.sectionSlot !== 'object') settings.sectionSlot = {};
  if (!settings.sectionStore || typeof settings.sectionStore !== 'object') settings.sectionStore = {};
  for (const m of Object.keys(SECTION_KEYS)) {
    if (!SLOTS.includes(settings.sectionSlot[m])) settings.sectionSlot[m] = 'A';
    if (!settings.sectionStore[m] || typeof settings.sectionStore[m] !== 'object') settings.sectionStore[m] = {};
  }
}
sectionsOk();
Object.assign(DEFAULTS, {
  sectionSlot: Object.fromEntries(Object.keys(SECTION_KEYS).map((m) => [m, 'A'])),
  sectionStore: Object.fromEntries(Object.keys(SECTION_KEYS).map((m) => [m, {}])),
});

/** The section a module is on (drums and break keep their own slot settings). */
const sectionOf = (m) => (m === 'drum' ? settings.drumSlot : m === 'break' ? settings.breakSlot : settings.sectionSlot[m]);

/** Switch one module now (to `slot`). */
function switchSection(m, slot) {
  if (m === 'drum') { selectDrumSlot(slot); return; }
  if (m === 'break') { selectBreakSlot(slot); return; }
  const cur = settings.sectionSlot[m];
  if (slot === cur) return;
  const keys = SECTION_KEYS[m];
  const store = settings.sectionStore[m];
  store[cur] = structuredClone(Object.fromEntries(keys.map((k) => [k, settings[k]])));
  const next = store[slot] ? store[slot] : structuredClone(store[cur]);
  delete store[slot];
  for (const k of keys) if (k in next) settings[k] = next[k];
  settings.sectionSlot[m] = slot;
}

/** Ask for a section: now when stopped, on the next bar line while playing. */
function requestSections(mods, slot) {
  if (!playing) {
    for (const m of mods) switchSection(m, slot);
    afterSections();
    return;
  }
  for (const m of mods) {
    if (sectionOf(m) === slot) pendingSections.delete(m);
    else pendingSections.set(m, slot);
  }
  renderSections();
}

/** Song (Whole sections): on each bar line, every module to the section of the song's bar. */
function songSections(pulse) {
  const chain = settings.songChain;
  if (!chain.length) return;
  const want = chain[Math.floor(pulse / (PPQN * 4)) % chain.length];
  const move = SECTION_ALL.filter((m) => sectionOf(m) !== want);
  if (!move.length) return;
  sectionsChange(() => { for (const m of move) switchSection(m, want); });
  pendingSections.clear();
  uiEvents.length = 0;
  renderSections();
}

function applyPendingSections() {
  sectionsChange(() => { for (const [m, slot] of pendingSections) switchSection(m, slot); });
  pendingSections.clear();
  uiEvents.length = 0; // queued display updates refer to the old patterns
  renderSections();
}

/** Every window re-reads its settings (as for a scene; only those in `changed`, if given), then the buttons. */
function afterSections(changed = null) {
  recallKeys = changed;
  for (const fn of recallHooks) {
    try { fn(); } catch (err) { console.error('section:', err); }
  }
  recallKeys = null;
  renderSections();
  save();
}
/**
 * Switch sections (`change`) on a bar line, then have the windows re-read only the settings that
 * changed: re-reading every window here, inside the audio scheduler, held it up long enough for
 * the bar's notes to come late (a cut-out right on the section change).
 */
function sectionsChange(change) {
  const before = new Map(Object.keys(settings).map((k) => [k, JSON.stringify(settings[k])]));
  barLine = true; // (the grids and rows redraw on the next frame)
  try {
    change();
    const changed = new Set();
    for (const k of new Set([...before.keys(), ...Object.keys(settings)])) if (before.get(k) !== JSON.stringify(settings[k])) changed.add(k);
    afterSections(changed);
  } finally { barLine = false; }
}

function renderSections() {
  for (const m of Object.keys(SECTION_KEYS)) {
    const box = $(`section-${m}`);
    if (!box) continue;
    box.querySelectorAll('button').forEach((b) => {
      const s = b.dataset.slot;
      b.setAttribute('aria-pressed', String(s === settings.sectionSlot[m]));
      b.classList.toggle('used', s === settings.sectionSlot[m] || !!settings.sectionStore[m][s]);
      b.classList.toggle('pending', pendingSections.get(m) === s);
    });
  }
  // Section (all): lit when every module is on the same one.
  const all = SECTION_ALL;
  const same = all.every((m) => sectionOf(m) === sectionOf('seq')) ? sectionOf('seq') : null;
  const want = new Set(all.map((m) => pendingSections.get(m)).filter(Boolean));
  $('section-all').querySelectorAll('button').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.slot === same));
    b.classList.toggle('pending', want.size === 1 && want.has(b.dataset.slot));
  });
  renderSlotButtons();
  renderCopyMenus();
  renderArrZone();
}
/** The Arrangement strip's header: Arr's state (when on) and the section every module's on. */
function renderArrZone() {
  const el = $('arr-zone-now');
  if (!el) return;
  const same = SECTION_ALL.every((m) => sectionOf(m) === sectionOf('seq')) ? sectionOf('seq') : null;
  const parts = [];
  try { if (arrOn) parts.push($('arr').textContent); } catch { /* (starting up: Arr isn't set up yet) */ }
  parts.push(same ? `Section ${same}` : 'Sections mixed');
  if (songLeads() && settings.songAll) parts.push('Song');
  el.textContent = parts.join(' · ');
}
// The arrangement folds away (closed unless you left it open on this device).
try { $('arr-zone').open = localStorage.getItem('arrZoneOpen') === '1'; } catch { /* (no storage: closed) */ }
$('arr-zone').addEventListener('toggle', () => { try { localStorage.setItem('arrZoneOpen', $('arr-zone').open ? '1' : '0'); } catch { /* not kept */ } });

function sectionButtons(box, label, onPick) {
  for (const s of SLOTS) {
    const b = document.createElement('button');
    b.textContent = s;
    b.dataset.slot = s;
    b.title = `${label} ${s}`;
    b.addEventListener('click', () => onPick(s));
    box.append(b);
  }
}
/**
 * Copy module m's section as it is now into section `to`, replacing what's there (the
 * Percussion's and Breakbeat's patterns as their own Copy to… does). False if there's nothing to do.
 */
function copySection(m, to) {
  if (!to || to === sectionOf(m)) return false;
  if (m === 'drum' || m === 'break') { copySlot(m, to); return true; }
  settings.sectionStore[m][to] = structuredClone(Object.fromEntries(SECTION_KEYS[m].map((k) => [k, settings[k]])));
  return true;
}
const copyMenus = []; // {el, mods}: each Copy to… menu and the modules it copies
/** A Copy to… menu copying `mods`' sections (as they are now) to the section chosen. */
function copyMenu(mods, label) {
  const el = document.createElement('select');
  el.className = 'section-copy';
  el.setAttribute('aria-label', label);
  el.title = `${label}: the section you're on, as it is now, into another (replacing what's there)`;
  el.add(new Option(mods.length > 1 ? 'Copy all to…' : 'Copy to…', ''));
  el.addEventListener('focus', renderCopyMenus); // (up to date as it opens: a slot may have changed in its own window)
  for (const s of SLOTS) el.add(new Option(`Copy to ${s}`, s));
  el.addEventListener('change', () => {
    const to = el.value;
    el.value = '';
    let n = 0;
    for (const m of mods) if (copySection(m, to)) n++;
    if (!n) return;
    renderSections();
    save();
    el.options[0].text = `Copied to ${to}`;
    clearTimeout(el.timer);
    el.timer = setTimeout(() => { el.options[0].text = mods.length > 1 ? 'Copy all to…' : 'Copy to…'; }, 2000);
  });
  copyMenus.push({ el, mods });
  return el;
}
/** The menus say which sections are in use (copying there replaces it) and leave out the one you're on. */
function renderCopyMenus() {
  for (const { el, mods } of copyMenus) {
    for (const o of [...el.options].slice(1)) {
      const s = o.value;
      const here = mods.every((m) => sectionOf(m) === s);
      const used = mods.some((m) => sectionOf(m) !== s && (m === 'drum' ? !!settings.drumSlots?.[s] : m === 'break' ? !!settings.breakSlots?.[s] : !!settings.sectionStore[m]?.[s]));
      o.disabled = here;
      o.text = here ? `${s} (this one)` : `Copy to ${s}${used ? ' (replace)' : ''}`;
    }
  }
}
for (const m of Object.keys(SECTION_KEYS)) {
  const wrap = document.createElement('div');
  wrap.className = 'field inline section-field';
  wrap.title = `Sections A–D of the ${SECTION_NAMES[m]}: a new one starts as a copy of the one you're on. While playing, a switch comes in on the next bar line.`;
  wrap.append('Section ');
  const box = document.createElement('div');
  box.className = 'seg slots';
  box.id = `section-${m}`;
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', `${SECTION_NAMES[m]} section`);
  sectionButtons(box, `${SECTION_NAMES[m][0].toUpperCase()}${SECTION_NAMES[m].slice(1)} section`, (s) => requestSections([m], s));
  wrap.append(box, copyMenu([m], `Copy the ${SECTION_NAMES[m]} section`));
  const home = $(SECTION_HOME[m]);
  (home.closest('label') || home).after(wrap);
}
sectionButtons($('section-all'), 'Every module: section', (s) => requestSections(SECTION_ALL, s));
$('section-all').after(copyMenu(SECTION_ALL, 'Copy every module\'s section'));

// ---------------------------------------------------------------- Dice
// A throw re-rolls how the setup plays and sounds (dice.js), in the sections you're on: at once when
// stopped, on the next bar line while playing. Undo dice goes back, a throw at a time.
const DICE_UNDO_MAX = 30;
const diceUndo = []; // {before: {key: value}, slots: {module: section it was thrown in}}
let dicePending = null; // 'throw' | 'undo', waiting for the bar line
let diceTimer = 0;
const DICE_GROUP = new Map(Object.entries(SECTION_KEYS).flatMap(([m, keys]) => keys.map((k) => [k, m])));
const DICE_DRUM = { drumPreset: 'preset', drumRows: 'rows', drumConds: 'conds', drumLens: 'lens', drumEvolve: 'evolve', drumFillEvery: 'fill' };
function diceStatus(text) {
  $('dice-status').textContent = text;
  clearTimeout(diceTimer);
  diceTimer = setTimeout(() => { $('dice-status').textContent = ''; }, 5000);
}
function diceThrow() {
  const b = settings.breakOn ? breakAudio(editBreak) : null;
  const n = b?.points?.length || 0;
  const changes = throwDice(settings, {
    amount: settings.diceAmount, kit: kit(), slices: b?.off?.length ? usableSlices(n, b.off) : n,
  });
  const before = Object.fromEntries(Object.keys(changes).map((k) => [k, structuredClone(settings[k])]));
  diceUndo.push({ before, kit: settings.drumKit, slots: Object.fromEntries(SECTION_ALL.map((m) => [m, sectionOf(m)])) });
  if (diceUndo.length > DICE_UNDO_MAX) diceUndo.shift();
  sectionsChange(() => Object.assign(settings, changes));
}
function diceBack() {
  const last = diceUndo.pop();
  if (!last) return '';
  sectionsChange(() => {
    for (const [k, v] of Object.entries(last.before)) {
      const drum = k in DICE_DRUM;
      if (drum && last.kit !== settings.drumKit) continue; // (that kit's pattern isn't here to put back)
      const m = drum ? 'drum' : k === 'breakPattern' ? 'break' : DICE_GROUP.get(k);
      const was = m && last.slots[m];
      if (!m || sectionOf(m) === was) { if (v === undefined) delete settings[k]; else settings[k] = v; }
      else if (drum) { if (settings.drumSlots[was]) settings.drumSlots[was][DICE_DRUM[k]] = v; } // (thrown in another section: put back there)
      else if (m === 'break') { if (settings.breakSlots[was]) settings.breakSlots[was] = v; }
      else if (settings.sectionStore[m]?.[was]) settings.sectionStore[m][was][k] = v;
    }
  });
  return last.slots.arp !== sectionOf('arp') ? ` (in section ${last.slots.arp}, where it was thrown)` : '';
}
function diceNow() {
  const what = dicePending;
  dicePending = null;
  const where = what === 'throw' ? diceThrow() : diceBack();
  const show = () => {
    diceStatus(what === 'throw' ? 'Rolled. Like it? Save it as a scene.' : `Back a throw${where}.`);
    renderDice();
  };
  if (playing) requestAnimationFrame(show); else show();
}
function renderDice() {
  $('dice').classList.toggle('pending', dicePending === 'throw');
  $('dice-undo').disabled = !diceUndo.length;
}
for (const [id, what] of [['dice', 'throw'], ['dice-undo', 'undo']]) {
  $(id).addEventListener('click', () => {
    dicePending = what;
    if (!playing) { diceNow(); return; }
    diceStatus('On the next bar…');
    renderDice();
  });
}
bindSelect('dice-amount', 'diceAmount', Object.entries(DICE_AMOUNTS));
renderDice();
onRecall(() => { if (recallKeys) return; diceUndo.length = 0; dicePending = null; renderDice(); }); // (another setup: nothing to go back to)

// ---------------------------------------------------------------- Undo / Redo
// Each window keeps its own history of changes (per section: each section undoes on its own).
// A change is noticed when it's saved; one gesture (a slider drag, a burst of edits) is one step.
// A recalled scene clears the histories it changes; Worlds' moves aren't steps to undo.
const UNDO_MAX = 60;
const keysLike = (re, not = [], plus = []) => () => [...Object.keys(settings).filter((k) => re.test(k) && !not.includes(k)), ...plus];
const UNDO_KEYS = {
  prog: () => [...SECTION_KEYS.prog, 'progOn', 'progOctave', 'progModEvery', 'progModBy', 'progModAll', 'progVoicing', 'progRevoice'],
  chords: keysLike(/^chord/, ['chordMidiCh', 'chordRoot'], ['padAttack', 'padRelease', 'padGlide']),
  mono: keysLike(/^mono/, ['monoKbOctave', 'monoMidiCh', 'monoArmed']),
  osc2: keysLike(/^osc2/, ['osc2MidiCh'], ['line2Synth']),
};
const undoScopes = [];
let undoTimer = 0;
let undoLast = []; // the windows in the order they were last changed (Ctrl+Z undoes the latest)
let redoLast = []; // …and last undone (Ctrl+Shift+Z)
function undoScope(name, label, keys, context, place) {
  const sc = { name, label, keys, context, hist: {} };
  sc.json = () => JSON.stringify(sc.keys().map((k) => [k, settings[k] ?? null]));
  sc.now = () => (sc.hist[sc.context()] ||= { undo: [], redo: [], last: sc.json() });
  const pair = document.createElement('span');
  pair.className = 'undo-pair';
  for (const [dir, text, tip] of [['undo', 'Undo', `Undo the last change to the ${label} (Ctrl+Z / ⌘Z, after a change here)`], ['redo', 'Redo', `Redo what was undone in the ${label} (Ctrl+Shift+Z / ⌘⇧Z)`]]) {
    const b = document.createElement('button');
    b.className = `undo-${dir}`;
    b.textContent = text;
    b.title = tip;
    b.disabled = true;
    b.addEventListener('click', () => undoStep(sc, dir === 'redo'));
    sc[dir] = b;
    pair.append(b);
  }
  place(pair);
  undoScopes.push(sc);
  return sc;
}
const afterEl = (el) => (pair) => el?.after(pair);
for (const m of Object.keys(SECTION_KEYS)) {
  if (m === 'effects') continue; // (the Effects' own Undo covers it)
  undoScope(m, SECTION_NAMES[m], UNDO_KEYS[m] || (() => SECTION_KEYS[m]), () => settings.sectionSlot[m], afterEl($(`section-${m}`).closest('.section-field')));
}
undoScope('drum', 'percussion', keysLike(/^drum/, ['drumSlot', 'drumSlots', 'drumMidiCh', 'drumTapMode', 'drumCondPick'], ['drumKitStore', 'drumMix', 'sampleLevels', 'sampleTunes', 'sampleRR', 'busCompOn', 'busCompAttack', 'busCompRelease', 'busCompRatio', 'busCompGr']),
  () => settings.drumSlot, afterEl($('drum-slots').closest('.field')));
undoScope('break', 'breakbeat', keysLike(/^break/, ['breakSlot', 'breakSlots', 'breakSlotSlicing', 'breakSlotEvolve', 'breakStepsOpen', 'breakTrimOpen', 'breakLibLast', 'breakLibSettings'], ['break2', 'trackLevels']),
  () => settings.breakSlot, afterEl($('break-slots').closest('.field')));
undoScope('song', 'song', keysLike(/^(song|arr)/, ['songOn', 'arrAuto']), () => '', afterEl($('song-clear')));
undoScope('fx', 'effects', keysLike(/^(delay|reverb|harm)/, ['delayMuted', 'reverbMuted', 'harmMuted']), () => '',
  (pair) => { pair.classList.add('undo-head'); document.querySelector('.panel.fx h2')?.after(pair); });

function renderUndo() {
  for (const sc of undoScopes) {
    const h = sc.now();
    sc.undo.disabled = !h.undo.length;
    sc.redo.disabled = !h.redo.length;
  }
}
/** Notice what changed since the last look: each changed window gets a step to undo. */
function undoNotice() {
  clearTimeout(undoTimer);
  for (const sc of undoScopes) {
    const h = sc.now();
    const j = sc.json();
    if (j === h.last) continue;
    h.undo.push(h.last);
    if (h.undo.length > UNDO_MAX) h.undo.shift();
    h.redo.length = 0;
    h.last = j;
    undoLast = [...undoLast.filter((n) => n !== sc.name), sc.name];
  }
  renderUndo();
}
/** Something other than an edit changed the settings: take things as they are now (`clear`: forget the histories that changed). */
function undoRebase(clear = false) {
  if (!undoScopes.length) return;
  clearTimeout(undoTimer);
  for (const sc of undoScopes) {
    const h = sc.now();
    const j = sc.json();
    if (j === h.last) continue;
    if (clear) sc.hist = {};
    sc.now().last = j;
  }
  renderUndo();
}
function undoStep(sc, redo = false) {
  undoNotice(); // a change still settling is a step of its own first
  const h = sc.now();
  const from = redo ? h.redo : h.undo;
  if (!from.length) return;
  (redo ? h.undo : h.redo).push(h.last);
  const want = from.pop();
  const changed = new Set();
  for (const [k, v] of JSON.parse(want)) {
    if (JSON.stringify(settings[k] ?? null) === JSON.stringify(v)) continue;
    settings[k] = v === null && DEFAULTS[k] === undefined ? undefined : v;
    changed.add(k);
  }
  recallKeys = changed;
  for (const fn of recallHooks) { try { fn(); } catch (err) { console.error('undo:', err); } }
  recallKeys = null;
  if (ctx) { applyFaders(); SYNTHS.forEach(liveUpdate); applyPans(); }
  h.last = sc.json();
  undoRebase(); // (a window re-reading may tidy its settings: not a step)
  if (redo) undoLast = [...undoLast.filter((n) => n !== sc.name), sc.name];
  else redoLast = [...redoLast.filter((n) => n !== sc.name), sc.name];
  renderSections();
  save();
  renderUndo();
}
undoWatch = () => { clearTimeout(undoTimer); undoTimer = setTimeout(undoNotice, 450); };
renderUndo();
document.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || !(e.metaKey || e.ctrlKey) || e.altKey || e.key.toLowerCase() !== 'z') return;
  if (e.target.closest?.('input[type="text"], input[type="number"], input[type="search"], textarea, [contenteditable]')) return;
  undoNotice();
  const byName = (n) => undoScopes.find((sc) => sc.name === n);
  const list = e.shiftKey ? redoLast : undoLast;
  const name = [...list].reverse().find((n) => { const h = byName(n)?.now(); return h && (e.shiftKey ? h.redo : h.undo).length; });
  if (!name) return;
  e.preventDefault();
  undoStep(byName(name), e.shiftKey);
});
onRecall(() => { if (recallSkips(/^section/)) return; sectionsOk(); pendingSections.clear(); });
onRecall(renderSections);
renderSections();

// ---------------------------------------------------------------- UI: scenes
// A scene is a named snapshot of the settings: every sound, sequence, pattern, slot,
// progression, song and effect. Things that belong to this device or this moment stay
// put (DEVICE_KEYS: theme, folded windows, MIDI, volume, clock source, keyboard octave).
// Recall is live: while playing, the scene takes over on the next bar's downbeat and
// every window re-reads its settings (recallHooks); stopped, it applies at once.
// The state before the recall is kept so it can be undone.
const SCENES_KEY = 'arp-seq-scenes-v1';
const UNDO_KEY = 'arp-seq-scene-undo-v1';
const CURRENT_SCENE_KEY = 'arp-seq-scene-current-v1';

// Scenes, the worlds and the undo are kept in IndexedDB (loadData / saveData: room for many
// scenes with worlds, and written off the main thread); they arrive a moment after the page.
let scenes = [];
let sceneUndo = null; // the state before the last recall
let persistAsked = false;
/** Ask the browser to keep this site's storage (not cleared to make room): once, on a save. */
function askPersist() {
  if (persistAsked) return;
  persistAsked = true;
  navigator.storage?.persist?.().catch(() => {});
}
const sceneId = () => Math.random().toString(36).slice(2, 10);

// Where you are among the Worlds (and where they sit): not part of a world itself, but saved with
// a scene, with the scene's own worlds (sceneWithWorlds).
const WORLD_OWN = ['worldOn', 'worldPos', 'worldDrift', 'worldXY', 'worldPlaces', 'worldChordBlend'];
/** The settings, without this device's or the Worlds' own (what a world captures). */
function sceneSnapshot() {
  const copy = JSON.parse(JSON.stringify(canonicalSettings()));
  for (const k of DEVICE_KEYS) delete copy[k];
  for (const k of WORLD_OWN) delete copy[k];
  return copy;
}
/** A scene as saved: the settings, and its own worlds with where you are among them. */
function sceneWithWorlds() {
  const s = sceneSnapshot();
  for (const k of WORLD_OWN) if (k in settings) s[k] = JSON.parse(JSON.stringify(settings[k]));
  s.worlds = JSON.parse(JSON.stringify(worlds));
  const picture = keepPicture();
  if (picture) s.picture = picture; // (the Image synth's picture, kept apart: see keepPicture)
  s.sounds = keepSounds(); // (its breaks and samples, kept apart likewise: see keepSounds)
  return s;
}

/** Keep the scenes: resolves true once kept, false (and says why) if they couldn't be. */
function storeScenes() {
  return saveData('scenes', scenes, SCENES_KEY).then(() => true, (err) => {
    sceneStatus(err?.name === 'QuotaExceededError' ? 'Couldn\'t save: this browser\'s storage is full.' : 'Couldn\'t save: this browser\'s storage is blocked.');
    return false;
  });
}

let statusTimer;
function sceneStatus(text, ms = 4000) {
  $('scene-status').textContent = text;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => { $('scene-status').textContent = ''; }, ms);
}

// ---- The Linkin Park button: a new song in their style each press (nustyle.js), laid out as a
// Song (intro, verse, chorus, bridge in sections A–D) and played from the top. Undo recall brings
// back what was here.
let preLinkin = null; // the settings before the first style button press (Back brings them back)
/** A style button (Linkin Park, Sade): a new song from `make` (rng → song), played from the top. */
function styleSong(make, emoji) {
  ensureAudio();
  // The first press keeps what you had (later presses keep that same one): Back returns to it.
  if (!preLinkin) {
    preLinkin = sceneWithWorlds();
    saveData('prelp', preLinkin).catch(() => { /* kept for this visit only */ });
  }
  $('lp-back').hidden = false;
  const song = make();
  const scene = { ...structuredClone(DEFAULTS), ...song.top };
  scene.sectionSlot = Object.fromEntries(Object.keys(SECTION_KEYS).map((m) => [m, 'A']));
  scene.sectionStore = Object.fromEntries(Object.keys(SECTION_KEYS).map((m) => [m, structuredClone(song.sections[m] || {})]));
  scene.drumSlots = structuredClone(song.drumSlots);
  scene.breakSlot = 'A';
  scene.breakSlots = {};
  if (playing) setPlaying(false); // (from the top: the intro first)
  applyScene(scene, null, song.name, { done: `${emoji} "${song.name}": ${song.summary}` });
  // A style that plays the Image synth brings its own picture (Back brings yours back), and one that
  // plays the Harmony mouse puts its point where it wants it.
  if (song.picture) {
    pictureWanted = null; // (a recall still loading doesn't take over)
    imgBefore();
    drawPattern(imgG, imgCanvas.width, imgCanvas.height, song.picture.kind, song.picture.seed);
    $('img-status').textContent = '';
    imgChanged();
  }
  if (song.mouse) {
    mm.x = song.mouse.x;
    mm.y = song.mouse.y;
    mmRefresh();
  }
  $('lp-now').textContent = `${song.name} · ${song.summary.split(':')[0]}`;
  setPlaying(true);
}
// The style buttons fold away (closed unless you left them open on this device).
try { $('lp-zone').open = localStorage.getItem('lpZoneOpen') === '1'; } catch { /* (no storage: closed) */ }
$('lp-zone').addEventListener('toggle', () => { try { localStorage.setItem('lpZoneOpen', $('lp-zone').open ? '1' : '0'); } catch { /* not kept */ } });
$('linkin-park').addEventListener('click', () => styleSong(nuMetalSong, '🤘'));
$('sade').addEventListener('click', () => styleSong(sadeSong, '🌹'));
$('live-crew').addEventListener('click', () => styleSong(miamiBassSong, '🔊'));
$('kraftwerk').addEventListener('click', () => styleSong(kraftwerkSong, '🤖'));
$('house').addEventListener('click', () => styleSong(houseSong, '🏠'));
$('study').addEventListener('click', () => styleSong(ambientSong, '📚'));
/** Back: everything as it was before Linkin Park (on the next bar while playing). */
$('lp-back').addEventListener('click', () => {
  if (!preLinkin) return;
  const was = preLinkin;
  preLinkin = null;
  deleteData('prelp').catch(() => {});
  applyScene(was, null, '', { done: 'Back to your settings.', later: 'Back to your settings on the next bar…' });
  $('lp-back').hidden = true;
  $('lp-now').textContent = 'Back to your settings.';
});
loadData('prelp').then((v) => {
  if (preLinkin || !v || typeof v !== 'object') return;
  preLinkin = v;
  $('lp-back').hidden = false;
}).catch(() => {});

/** Recall a snapshot: on the next bar while playing, otherwise straight away. */
function applyScene(data, currentId = null, name = '', messages = {}) {
  pendingScene = { data, currentId, name, done: messages.done };
  prefetchSounds(data?.sounds); // (read and decoded now, ready by the bar)
  if (playing) {
    sceneStatus(messages.later || (name ? `"${name}" comes in on the next bar…` : 'Going back on the next bar…'));
    renderScenes();
  } else applyPendingScene();
}

/** Swap the settings for the pending scene and have every window re-read them. */
function applyPendingScene() {
  if (!pendingScene) return;
  const { data, currentId, name, done } = pendingScene;
  pendingScene = null;
  const undo = sceneWithWorlds();
  const keep = {};
  for (const k of DEVICE_KEYS) if (k in settings) keep[k] = settings[k];
  if (editBreak === 2) selectEditBreak(1); // the scene's settings are the right way round: edit Break 1 again
  for (const k of Object.keys(settings)) delete settings[k];
  let scene = structuredClone(data);
  // The scene's own worlds (none, if it was saved without any): never the last scene's.
  const sceneWorlds = scene && typeof scene === 'object' && scene.worlds && typeof scene.worlds === 'object' ? scene.worlds : {};
  if (scene && typeof scene === 'object') delete scene.worlds;
  // …and its picture (a scene saved without one leaves the picture as it is).
  const scenePicture = scene && typeof scene === 'object' && typeof scene.picture === 'string' ? scene.picture : null;
  if (scene && typeof scene === 'object') delete scene.picture;
  // …and its sounds (likewise: a scene saved without them leaves the sounds as they are).
  const sceneSounds = scene && typeof scene === 'object' && scene.sounds && typeof scene.sounds === 'object' ? scene.sounds : null;
  if (scene && typeof scene === 'object') delete scene.sounds;
  if (scene && typeof scene === 'object' && scene.s1Engine === undefined) {
    // Saved before the synth modules: its voices become Synth 1–5 (from its own settings, or the defaults').
    const old = { ...structuredClone(DEFAULTS), ...scene };
    for (const k of SYNTHS.flatMap(synthKeys)) delete old[k];
    for (const fx of ['delay', 'reverb', 'harm']) for (const m of SYNTHS) { delete old[`${fx}SendSyn${m}`]; delete old[`${fx}PreSyn${m}`]; }
    delete old.arpSynth; delete old.arpSynths; delete old.line2Synth; delete old.chordSynth; delete old.chordSynths;
    migrateSynths(old);
    scene = old;
  }
  if (scene && typeof scene === 'object' && !Array.isArray(scene.chordSynths)) {
    scene.chordSynth ??= DEFAULTS.chordSynth;
    chordSynthsFrom(scene); // saved when the chords played on one synth
  }
  if (scene && typeof scene === 'object') obAttacksFrom(scene); // saved before OB Brass had its own Attack
  if (scene && typeof scene === 'object' && !Array.isArray(scene.arpSynths)) {
    scene.arpSynth ??= DEFAULTS.arpSynth;
    arpSynthsFrom(scene); // …and the arp
  }
  Object.assign(settings, structuredClone(DEFAULTS), scene, keep);
  takeSceneWorlds(sceneWorlds);
  if (scenePicture) recallPicture(scenePicture);
  uiEvents.length = 0; // queued display updates refer to the old patterns
  for (const fn of recallHooks) {
    try { fn(); } catch (err) { console.error('scene recall:', err); }
  }
  if (sceneSounds) recallSounds(sceneSounds);
  try {
    sceneUndo = undo;
    saveData('undo', undo, UNDO_KEY).catch(() => { /* kept for this visit only */ });
    if (currentId) localStorage.setItem(CURRENT_SCENE_KEY, currentId);
    else localStorage.removeItem(CURRENT_SCENE_KEY);
  } catch { /* storage blocked: the recall still works */ }
  undoRebase(true); // a recall isn't undone step by step (Undo recall brings it all back)
  save(true);
  $('scene-undo').hidden = false;
  renderScenes();
  sceneStatus(done || (name ? `Recalled "${name}".` : 'Back to how it was before the recall.'));
}

const formatWhen = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
};

// ---- Worlds: parallel versions of the whole piece (worlds.js), on a plane of possibilities
// (the 6th dimension): up to eight worlds, each at its place, and you somewhere among them.
const WORLDS_KEY = 'arp-seq-worlds-v1';
let worlds = {}; // (loaded from IndexedDB a moment after the page: see the end of this section)
let worldsTouched = false; // changed before they'd loaded (then what's here wins)
settings.worldOn ??= false;
settings.worldDrift ??= false;
settings.worldChordBlend ??= false;
/** Worlds from the line (A, B, C, and a Possibility along it) find their places on the plane. */
function placeLineWorlds() {
  if (!settings.worldPlaces || typeof settings.worldPlaces !== 'object') {
    settings.worldPlaces = {};
    for (const w of PLANE_LETTERS) if (worlds[w]) settings.worldPlaces[w] = { x: PLANE_HOME[w][0], y: PLANE_HOME[w][1] };
  }
  if (!settings.worldXY || typeof settings.worldXY !== 'object') {
    const list = PLANE_LETTERS.filter((w) => worlds[w]);
    const p = Math.max(0, Math.min(list.length - 1, settings.worldPos || 0));
    const a = settings.worldPlaces[list[Math.floor(p)]];
    const b = settings.worldPlaces[list[Math.min(list.length - 1, Math.floor(p) + 1)]];
    const u = p - Math.floor(p);
    settings.worldXY = a && b ? { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u } : { x: 0.5, y: 0.5 };
  }
}
placeLineWorlds();
let worldPicks = {}; // module -> world letter: whose version it plays this bar
let worldMorph = null; // Chords blend: the progression made from the worlds, this bar ({slots, length})
let worldVel = { x: 0, y: 0 }; // Drift's momentum
let worldDirty = new Set(); // the keys changed since the windows last re-read (they do on the bar, or when you let go)
/** The module (Section) a setting belongs to: chosen bar by bar between worlds. */
const WORLD_GROUP = new Map(Object.entries(SECTION_KEYS).flatMap(([m, keys]) => keys.map((k) => [k, m])));
const worldGroupOf = (k) => WORLD_GROUP.get(k) || (/^drum/.test(k) ? 'drum' : /^break/.test(k) ? 'break' : null);
const WORLD_GROUPS = [...Object.keys(SECTION_KEYS), 'drum', 'break'];
const worldLetters = () => PLANE_LETTERS.filter((w) => worlds[w]);
const worldPlace = (w) => settings.worldPlaces[w] || (settings.worldPlaces[w] = { x: PLANE_HOME[w][0], y: PLANE_HOME[w][1] });
/** Each world's pull where you are. */
const worldWeights = () => planeWeights(Object.fromEntries(worldLetters().map((w) => [w, worldPlace(w)])), settings.worldXY);
const worldTop = (ws) => Object.keys(ws).reduce((a, b) => (ws[b] > ws[a] ? b : a), Object.keys(ws)[0]);
function storeWorlds() {
  worldsTouched = true;
  saveData('worlds', worlds, WORLDS_KEY).catch((err) => {
    worldsStatus(err?.name === 'QuotaExceededError' ? 'Couldn\'t save the worlds: this browser\'s storage is full.' : 'Couldn\'t save the worlds: this browser\'s storage is blocked.');
  });
}
let worldsTimer = 0;
function worldsStatus(text) {
  $('worlds-status').textContent = text;
  clearTimeout(worldsTimer);
  worldsTimer = setTimeout(() => { $('worlds-status').textContent = ''; }, 4000);
}
function worldSnapshot() {
  const s = sceneSnapshot();
  for (const k of WORLD_OWN) delete s[k];
  return s;
}
/** Make the plane's settings where you are: numbers at once; the windows re-read (`full`) on the bar or when stopped. */
function worldApply(full) {
  if (!settings.worldOn || worldLetters().length < 2) { renderWorlds(); return; }
  const b = blendPlane(worlds, worldWeights(), worldGroupOf, worldPicks);
  // Chords blend: the progression chord by chord from the worlds (worked out on the bar, or when you let go).
  if (settings.worldChordBlend) {
    if (full) {
      const progs = {};
      for (const w of worldLetters()) if (Array.isArray(worlds[w].progression)) progs[w] = { slots: worlds[w].progression, length: worlds[w].progLength ?? worlds[w].progression.length };
      worldMorph = Object.keys(progs).length >= 2 ? morphProgression(progs, worldWeights()) : null;
    }
    if (worldMorph) { b.progression = worldMorph.slots; b.progLength = worldMorph.length; }
  } else worldMorph = null;
  for (const [k, v] of Object.entries(b)) {
    if (JSON.stringify(settings[k]) === JSON.stringify(v)) continue;
    settings[k] = structuredClone(v);
    worldDirty.add(k);
  }
  if (ctx) { applyFaders(); SYNTHS.forEach(liveUpdate); applyPans(); } // what sounds now follows at once
  if (full && worldDirty.size) {
    // Only what changed since the last re-read: each window skips the rest (see recallSkips).
    recallKeys = worldDirty;
    worldDirty = new Set();
    for (const fn of recallHooks) { try { fn(); } catch (err) { console.error('worlds:', err); } }
    recallKeys = null;
    save();
  }
  undoRebase(); // Worlds moved things: not a change to undo
  renderWorlds();
}
const rollWorldPicks = () => { worldPicks = rollPlanePicks(WORLD_GROUPS, worldWeights()); };
/** On the bar line: Drift moves you, each module draws its world, the windows catch up. */
function worldsBar() {
  if (!settings.worldOn || worldLetters().length < 2) return;
  if (settings.worldDrift) {
    const d = driftPlane(settings.worldXY, worldVel);
    settings.worldXY = d.at;
    worldVel = d.vel;
  }
  rollWorldPicks();
  worldApply(true);
}
/** A recalled scene's worlds become the worlds (its settings are in place: where you are among them, or none). */
function takeSceneWorlds(w) {
  worlds = {};
  for (const l of PLANE_LETTERS) if (w[l] && typeof w[l] === 'object') worlds[l] = w[l];
  settings.worldOn = !!settings.worldOn && worldLetters().length >= 2;
  settings.worldDrift = !!settings.worldDrift;
  worldMorph = null;
  if (!settings.worldPlaces || typeof settings.worldPlaces !== 'object') settings.worldPlaces = {};
  for (const l of Object.keys(settings.worldPlaces)) if (!worlds[l]) delete settings.worldPlaces[l];
  if (!settings.worldXY || typeof settings.worldXY !== 'object') settings.worldXY = { x: 0.5, y: 0.5 };
  worldPicks = {};
  worldVel = { x: 0, y: 0 };
  worldDirty = new Set();
  if (settings.worldOn) rollWorldPicks();
  storeWorlds();
}
/** Move to (x, y) on the plane: the numbers follow at once, the rest on the bar (or now, stopped). */
function worldMove(x, y, settle = !playing) {
  settings.worldXY = { x: Math.max(0, Math.min(1, x)), y: Math.max(0, Math.min(1, y)) };
  if (!settings.worldOn && worldLetters().length >= 2) settings.worldOn = true;
  if (!playing) rollWorldPicks();
  worldApply(settle);
}
function nextLetter() { return PLANE_LETTERS.find((w) => !worlds[w]); }
/** A new world, at `at` on the plane. */
function addWorld(snapshot, at, what) {
  const w = nextLetter();
  if (!w) { worldsStatus('The plane holds eight worlds: clear one (×) first.'); return null; }
  worlds[w] = snapshot;
  settings.worldPlaces[w] = { x: Math.max(0.04, Math.min(0.96, at.x)), y: Math.max(0.04, Math.min(0.96, at.y)) };
  storeWorlds();
  save();
  worldsStatus(`World ${w} ${what}.`);
  renderWorlds();
  return w;
}
/** Seed: the sounds as they are now from other starting conditions (each synth's controls, places in the room). */
function seedSnapshot() {
  const s = worldSnapshot();
  for (const m of SYNTHS) {
    const group = ENGINE_GROUP[s[synKey(m, 'Engine')]] || 'west';
    const engine = s[synKey(m, 'Engine')];
    for (const row of SYN_ROWS) {
      if (row.group !== group && row.group !== 'all') continue;
      for (const c of row.controls) {
        if (c.k === 'Engine' || (c.only && !c.only.includes(engine))) continue;
        const k = synKey(m, c.k);
        if (k in s) s[k] = seedValue(s[k], c, 0.3);
      }
    }
  }
  // Every sound's place in the room, moved a little.
  for (const [k, p] of Object.entries(s.mixPos || {})) s.mixPos[k] = clampPos({ az: p.az + (Math.random() - 0.5) * 80, el: p.el + (Math.random() - 0.5) * 30, d: p.d * (0.75 + Math.random() * 0.5) });
  for (const [k, v] of Object.entries(s.mixPan || {})) s.mixPan[k] = Math.max(-100, Math.min(100, Math.round(v + (Math.random() - 0.5) * 60)));
  return s;
}

// The plane: the worlds where they sit (bigger as they pull harder), and you, a ring.
let worldDrag = null; // {kind: 'you'} | {kind: 'world', w}
function drawPlane() {
  const cv = $('worlds-plane');
  const g = cv.getContext('2d');
  const w = cv.width;
  const css = getComputedStyle(cv);
  const ink = css.getPropertyValue('--ink').trim() || '#000';
  const mod = css.getPropertyValue('--mod').trim() || ink;
  g.clearRect(0, 0, w, w);
  const ws = worldLetters().length >= 2 ? worldWeights() : {};
  // Each world's reach: a faint bell.
  for (const l of worldLetters()) {
    const p = worldPlace(l);
    g.globalAlpha = 0.07 + 0.25 * (ws[l] || 0);
    g.fillStyle = ink;
    g.beginPath(); g.arc(p.x * w, p.y * w, 0.22 * w, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  g.font = 'bold 13px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const l of worldLetters()) {
    const p = worldPlace(l);
    const r = 9 + 9 * (ws[l] || 0);
    g.fillStyle = ink;
    g.beginPath(); g.arc(p.x * w, p.y * w, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = css.getPropertyValue('--plate').trim() || '#fff';
    g.fillText(l, p.x * w, p.y * w + 0.5);
  }
  // You.
  const at = settings.worldXY;
  g.strokeStyle = settings.worldOn ? mod : ink;
  g.lineWidth = 3;
  g.globalAlpha = settings.worldOn ? 1 : 0.5;
  g.beginPath(); g.arc(at.x * w, at.y * w, 11, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.moveTo(at.x * w - 17, at.y * w); g.lineTo(at.x * w - 6, at.y * w); g.moveTo(at.x * w + 6, at.y * w); g.lineTo(at.x * w + 17, at.y * w);
  g.moveTo(at.x * w, at.y * w - 17); g.lineTo(at.x * w, at.y * w - 6); g.moveTo(at.x * w, at.y * w + 6); g.lineTo(at.x * w, at.y * w + 17); g.stroke();
  g.globalAlpha = 1;
  g.lineWidth = 1;
}
function renderWorlds() {
  const letters = worldLetters();
  const ws = letters.length >= 2 ? worldWeights() : {};
  const top = letters.length >= 2 ? worldTop(ws) : null;
  // The worlds, each: its letter (go there), recapture, forget.
  const list = $('worlds-list');
  const sig = letters.join('');
  if (list.dataset.sig !== sig) {
    list.dataset.sig = sig;
    list.replaceChildren(...letters.map((l) => {
      const box = document.createElement('span');
      box.className = 'wl';
      box.dataset.w = l;
      const go = document.createElement('button');
      go.className = 'go';
      go.textContent = l;
      go.title = `Go to world ${l}`;
      go.addEventListener('click', () => { const p = worldPlace(l); worldMove(p.x, p.y, !playing); save(); });
      const re = document.createElement('button');
      re.textContent = '⟳';
      re.title = `Recapture ${l}: replace it with everything as it is now (click twice)`;
      confirmClick(re, () => { worlds[l] = worldSnapshot(); storeWorlds(); worldsStatus(`World ${l} recaptured.`); renderWorlds(); }, { ask: '⟳?' });
      const del = document.createElement('button');
      del.textContent = '×';
      del.title = `Forget ${l} (click twice)`;
      confirmClick(del, () => { delete worlds[l]; delete settings.worldPlaces[l]; storeWorlds(); save(); if (worldLetters().length < 2) settings.worldOn = false; worldApply(!playing); }, { ask: '×?' });
      box.append(go, re, del);
      return box;
    }));
  }
  list.querySelectorAll('.wl').forEach((el) => el.classList.toggle('near', settings.worldOn && el.dataset.w === top));
  $('worlds-on').setAttribute('aria-pressed', String(!!settings.worldOn));
  $('worlds-on').disabled = letters.length < 2;
  $('worlds-drift').checked = !!settings.worldDrift;
  $('worlds-chords').checked = !!settings.worldChordBlend;
  $('worlds-capture').disabled = !nextLetter();
  $('worlds-seed').disabled = !nextLetter();
  for (const ax of ['x', 'y']) {
    const el = $(`worlds-${ax}`);
    if (document.activeElement !== el) el.value = String(Math.round(settings.worldXY[ax] * 100));
    $(`worlds-${ax}-val`).textContent = `${Math.round(settings.worldXY[ax] * 100)}`;
  }
  $('worlds-val').textContent = letters.length < 2 ? (letters.length ? 'Capture or seed another world.' : 'Capture a world, or seed one.')
    : Object.entries(ws).filter(([, v]) => v >= 0.01).sort(([, a], [, b]) => b - a).map(([l, v]) => `${l} ${Math.round(v * 100)}%`).join(' · ');
  renderWorldMap(letters.length >= 2 ? { letters, top } : null);
  drawPlane();
}
// The map: each module, and whose version it plays this bar (dim: the same in every world).
const WORLD_MAP_NAMES = { ...SECTION_NAMES, drum: 'percussion', break: 'breakbeat' };
const worldMapEls = new Map();
let worldMapLast = {};
let worldDiffers = { sig: '', set: new Set() };
function renderWorldMap(at) {
  const box = $('worlds-map');
  if (!worldMapEls.size) {
    for (const g of WORLD_GROUPS) {
      const el = document.createElement('div');
      el.className = 'wm';
      el.innerHTML = `<span></span><b></b>`;
      el.querySelector('span').textContent = (WORLD_MAP_NAMES[g] || g).replace(/^\w/, (c) => c.toUpperCase());
      box.append(el);
      worldMapEls.set(g, el);
    }
  }
  box.hidden = !at;
  if (!at) return;
  // Which modules differ between any of the worlds (worked out again only when the worlds change).
  const sig = at.letters.map((l) => `${l}${JSON.stringify(worlds[l]).length}`).join();
  if (worldDiffers.sig !== sig) {
    const set = new Set();
    const first = worlds[at.letters[0]];
    for (const l of at.letters.slice(1)) {
      const o = worlds[l];
      for (const k of new Set([...Object.keys(first), ...Object.keys(o)])) {
        const g = worldGroupOf(k);
        if (g && !set.has(g) && JSON.stringify(first[k]) !== JSON.stringify(o[k])) set.add(g);
      }
    }
    worldDiffers = { sig, set };
  }
  for (const [g, el] of worldMapEls) {
    const differs = worldDiffers.set.has(g);
    const letter = settings.worldOn ? (worldPicks[g] || at.top) : '–';
    el.classList.toggle('same', !differs);
    el.classList.toggle('to', settings.worldOn && differs && letter !== at.top);
    const b = el.querySelector('b');
    if (b.textContent !== letter && worldMapLast[g] !== undefined && differs) { el.classList.remove('flip'); void el.offsetWidth; el.classList.add('flip'); }
    b.textContent = letter;
    worldMapLast[g] = letter;
  }
}
{
  const cv = $('worlds-plane');
  const at = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };
  const near = (p) => {
    let best = null;
    for (const l of worldLetters()) {
      const q = worldPlace(l);
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < 0.05 && (!best || d < best.d)) best = { l, d };
    }
    return best?.l;
  };
  cv.addEventListener('pointerdown', (e) => {
    const p = at(e);
    const you = Math.hypot(p.x - settings.worldXY.x, p.y - settings.worldXY.y) < 0.05;
    const l = !you && near(p);
    worldDrag = l ? { kind: 'world', w: l } : { kind: 'you' };
    cv.setPointerCapture(e.pointerId);
    if (!l) worldMove(p.x, p.y, false);
  });
  cv.addEventListener('pointermove', (e) => {
    if (!worldDrag) return;
    const p = at(e);
    if (worldDrag.kind === 'world') {
      settings.worldPlaces[worldDrag.w] = { x: Math.max(0.04, Math.min(0.96, p.x)), y: Math.max(0.04, Math.min(0.96, p.y)) };
      worldApply(false);
    } else worldMove(p.x, p.y, false);
  });
  const end = () => { if (!worldDrag) return; worldDrag = null; if (!playing) worldApply(true); save(); };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);
  cv.addEventListener('dblclick', (e) => { const l = near(at(e)); if (l) { const q = worldPlace(l); worldMove(q.x, q.y, !playing); save(); } });
}
$('worlds-capture').addEventListener('click', () => addWorld(worldSnapshot(), settings.worldXY, 'captured here'));
$('worlds-seed').addEventListener('click', () => {
  // Set down a little way from you, somewhere free.
  const a = Math.random() * Math.PI * 2;
  const r = 0.18 + Math.random() * 0.12;
  let x = settings.worldXY.x + Math.cos(a) * r;
  let y = settings.worldXY.y + Math.sin(a) * r;
  if (x < 0.05 || x > 0.95) x = settings.worldXY.x - Math.cos(a) * r;
  if (y < 0.05 || y > 0.95) y = settings.worldXY.y - Math.sin(a) * r;
  addWorld(seedSnapshot(), { x, y }, 'seeded');
});
$('worlds-on').addEventListener('click', () => {
  settings.worldOn = !settings.worldOn;
  if (settings.worldOn) { rollWorldPicks(); worldApply(!playing); }
  save();
  renderWorlds();
});
for (const ax of ['x', 'y']) {
  $(`worlds-${ax}`).addEventListener('input', () => {
    const v = Number($(`worlds-${ax}`).value) / 100;
    worldMove(ax === 'x' ? v : settings.worldXY.x, ax === 'y' ? v : settings.worldXY.y, false);
  });
  $(`worlds-${ax}`).addEventListener('change', () => { if (!playing) worldApply(true); save(); });
}
$('worlds-drift').addEventListener('change', () => { settings.worldDrift = $('worlds-drift').checked; save(); });
$('worlds-chords').addEventListener('change', () => {
  settings.worldChordBlend = $('worlds-chords').checked;
  save();
  if (!playing) worldApply(true); // (playing: from the next bar)
});
confirmClick($('worlds-clear'), () => { worlds = {}; settings.worldPlaces = {}; storeWorlds(); settings.worldOn = false; save(); renderWorlds(); }, { ask: 'Forget the worlds?' });
renderWorlds();
onRecall(() => { if (!recallKeys) renderWorlds(); });
loadData('worlds', WORLDS_KEY).then((w) => {
  if (worldsTouched || !w || typeof w !== 'object') return; // (a recall or a change got here first)
  worlds = w;
  placeLineWorlds();
  if (settings.worldOn && worldLetters().length >= 2) rollWorldPicks();
  renderWorlds();
});

function renderScenes() {
  const list = $('scene-list');
  list.replaceChildren();
  const current = localStorage.getItem(CURRENT_SCENE_KEY);
  scenes.forEach((scene, i) => {
    const li = document.createElement('li');
    li.classList.toggle('current', scene.id === current);
    li.classList.toggle('pending', pendingScene?.currentId === scene.id);
    const title = document.createElement('span');
    title.className = 'scene-title';
    title.textContent = scene.name;
    title.title = scene.name;
    const when = document.createElement('span');
    when.className = 'scene-when';
    when.textContent = formatWhen(scene.saved);
    const btn = (text, tip, fn, ask = null) => {
      const b = document.createElement('button');
      b.textContent = text;
      b.title = tip;
      if (ask) confirmClick(b, fn, { ask });
      else b.addEventListener('click', fn);
      return b;
    };
    li.append(
      title, when,
      btn('Recall', 'Switch to this scene: on the next bar while playing, at once when stopped', () => applyScene(scene.settings, scene.id, scene.name)),
      btn('Update', 'Replace this scene with everything as it is now (click twice)', () => {
        scenes[i] = { ...scene, saved: new Date().toISOString(), settings: sceneWithWorlds() };
        askPersist();
        try { localStorage.setItem(CURRENT_SCENE_KEY, scene.id); } catch { /* ignore */ }
        renderScenes();
        storeScenes().then((ok) => { if (ok) sceneStatus(`Updated "${scene.name}".`); });
      }, 'Sure? Update'),
      btn('Export', 'Save just this scene to a file (with its picture and sounds): Import… brings it back, here or in another browser', () => {
        exportScenes([scene], `arp-seq-scene-${fileSafe(scene.name)}.json`).then((ok) => { if (ok !== false) sceneStatus(`Exported "${scene.name}".`); });
      }),
      btn('Rename', 'Give this scene a new name', () => {
        // Edit the name in place (Enter saves, Esc cancels): no dialog, so the music keeps going.
        const input = document.createElement('input');
        input.type = 'text';
        input.maxLength = 40;
        input.value = scene.name;
        input.className = 'scene-title';
        input.setAttribute('aria-label', 'Scene name');
        let done = false;
        const finish = (keep) => {
          if (done) return;
          done = true;
          const name = input.value.trim();
          if (keep && name && name !== scene.name) {
            scenes[i] = { ...scene, name: name.slice(0, 40) };
            storeScenes();
          }
          renderScenes();
        };
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') finish(true);
          if (e.key === 'Escape') finish(false);
          e.stopPropagation(); // typing a name mustn't play notes or toggle Play
        });
        input.addEventListener('blur', () => finish(true));
        title.replaceWith(input);
        input.focus();
        input.select();
      }),
      btn('Delete', 'Delete this scene (click twice)', () => {
        scenes.splice(i, 1);
        renderScenes();
        storeScenes();
      }, 'Sure? Delete'),
    );
    list.append(li);
  });
}

// ---- Duplicates: a scene with the same name and exactly the same settings as one before it.
const stableJson = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x)
  ? Object.fromEntries(Object.keys(x).sort().map((key) => [key, x[key]])) : x));
/** Drop scenes that copy an earlier one exactly (the earlier one stays): how many went. */
function dropDuplicateScenes() {
  const kept = new Map(); // its contents -> the id kept
  const current = localStorage.getItem(CURRENT_SCENE_KEY);
  const before = scenes.length;
  scenes = scenes.filter((sc) => {
    const key = `${sc.name}\u0000${stableJson(sc.settings)}`;
    const first = kept.get(key);
    if (first === undefined) { kept.set(key, sc.id); return true; }
    if (sc.id === current) { try { localStorage.setItem(CURRENT_SCENE_KEY, first); } catch { /* ignore */ } }
    return false;
  });
  return before - scenes.length;
}

$('scene-save').addEventListener('click', () => {
  const name = ($('scene-name').value.trim() || `Scene ${scenes.length + 1}`).slice(0, 40);
  const scene = { id: sceneId(), name, saved: new Date().toISOString(), settings: sceneWithWorlds() };
  scenes.push(scene);
  try { localStorage.setItem(CURRENT_SCENE_KEY, scene.id); } catch { /* ignore */ }
  if (dropDuplicateScenes()) { // the same as one already saved under that name: no copy
    $('scene-name').value = '';
    renderScenes();
    sceneStatus(`"${name}" is saved already, just as it is.`);
    return;
  }
  askPersist();
  $('scene-name').value = '';
  renderScenes();
  storeScenes().then((ok) => {
    if (ok) { sceneStatus(`Saved "${name}".`); return; }
    scenes = scenes.filter((s) => s !== scene); // (not kept: off the list, so it doesn't look saved)
    renderScenes();
  });
});
$('scene-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('scene-save').click(); });

$('scene-undo').hidden = true;
loadData('undo', UNDO_KEY).then((u) => {
  if (sceneUndo || !u || typeof u !== 'object') return;
  sceneUndo = u;
  $('scene-undo').hidden = false;
});
// Clear all: back to how the app starts, as a recall of the defaults (so it comes in on
// the next bar while playing, and Undo recall brings everything back).
confirmClick($('clear-all'), () => {
  applyScene({}, null, '', {
    later: 'Clearing everything on the next bar…',
    done: 'Cleared everything back to the defaults. Undo recall brings it back.',
  });
}, { ask: 'Sure? Clear all' });

$('scene-undo').addEventListener('click', () => {
  if (sceneUndo) applyScene(sceneUndo);
});

/** Save scenes to a file, with their pictures and sounds (each once), so importing brings them back. */
async function exportScenes(list, fileName) {
  const pictures = {};
  for (const id of new Set(list.map((sc) => sc.settings?.picture).filter((id) => typeof id === 'string'))) {
    const url = await loadData(`picture:${id}`).catch(() => undefined);
    if (typeof url === 'string') pictures[id] = url;
  }
  // …and their sounds (each once, as data URLs).
  const sounds = await soundsForFile(new Set(list.flatMap((sc) => [...soundsUsed(sc.settings?.sounds), ...sectionSounds(sc.settings)])));
  const blob = new Blob([JSON.stringify({ app: 'arp-seq', version: 1, scenes: list, pictures, sounds }, null, 1)], { type: 'application/json' });
  // On an iPad or phone: the share sheet (Save to Files, AirDrop, Messages…) instead of a download.
  return deliverFile(blob, fileName);
}
/**
 * Share an exported file. Safari opens the sheet only straight after a tap, and gathering the
 * pictures and sounds can take longer than that: then a Share button waits for one more tap.
 * Resolves true once shared (or the sheet was closed), false if it couldn't be.
 */
async function shareSceneFile(file) {
  $('scene-share').hidden = true;
  try {
    await navigator.share({ files: [file] });
    return true;
  } catch (err) {
    if (err?.name === 'AbortError') return true; // (the sheet closed: nothing to do)
    if (err?.name !== 'NotAllowedError') { sceneStatus('Couldn\'t share the file.'); return false; }
  }
  const btn = $('scene-share');
  btn.textContent = `Share ${file.name.replace(/\.json$/, '')}`;
  btn.hidden = false;
  sceneStatus('Ready: tap Share.', 15000);
  return new Promise((resolve) => {
    btn.onclick = () => {
      btn.hidden = true;
      btn.onclick = null;
      navigator.share({ files: [file] }).then(() => resolve(true), (err) => {
        if (err?.name !== 'AbortError') sceneStatus('Couldn\'t share the file.');
        resolve(err?.name === 'AbortError');
      });
    };
  });
}
const fileSafe = (name) => name.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 40) || 'scene';
$('scene-export').addEventListener('click', () => {
  if (!scenes.length) { sceneStatus('No scenes to export yet.'); return; }
  exportScenes(scenes, `arp-seq-scenes-${new Date().toISOString().slice(0, 10)}.json`);
});
$('scene-import').addEventListener('click', () => $('scene-file').click());
$('scene-file').addEventListener('change', async () => {
  const file = $('scene-file').files[0];
  $('scene-file').value = '';
  importSceneFile(file);
});
// …or drop exported files on the Scenes window (several at once: each is added in turn).
const scenesPanel = $('scenes-panel');
const filesDragged = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
scenesPanel.addEventListener('dragover', (e) => { if (!filesDragged(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; scenesPanel.classList.add('dragover'); });
scenesPanel.addEventListener('dragleave', (e) => { if (!scenesPanel.contains(e.relatedTarget)) scenesPanel.classList.remove('dragover'); });
scenesPanel.addEventListener('drop', async (e) => {
  if (!filesDragged(e)) return;
  e.preventDefault();
  scenesPanel.classList.remove('dragover');
  for (const file of e.dataTransfer.files) await importSceneFile(file);
});
// …or paste one: an exported file copied (from Messages, Files, a mail), or its text. Pasted into
// the Scene name box (on an iPad: long-press it, Paste), or anywhere outside a text box.
document.addEventListener('paste', (e) => {
  const field = e.target.closest?.('input, textarea, select, [contenteditable]');
  if (field && field.id !== 'scene-name') return;
  const files = [...(e.clipboardData?.files || [])].filter((f) => /\.json$/i.test(f.name) || /json/.test(f.type));
  const text = files.length ? '' : (e.clipboardData?.getData('text') || '').trim();
  // A file copied in Messages on an iPad pastes only as its place on the device (file:///var/mobile/…),
  // which a web page isn't allowed to open: say how to bring it in instead of typing the path in.
  if (/^file:\/\//i.test(text)) {
    e.preventDefault();
    sceneStatus('Safari passed on only where that file is, not the file. In Messages tap it, Share, Save to Files, then Import… here.', 12000);
    return;
  }
  const looksLike = text.startsWith('{') && text.includes('"scenes"') || text.startsWith('[') && text.includes('"settings"');
  if (!files.length && !looksLike) return; // (a name, typed in as usual)
  e.preventDefault();
  (async () => { for (const f of files.length ? files : [new File([text], 'The pasted text')]) await importSceneFile(f); })();
});
/** Add the scenes in an exported file (with their pictures and sounds). */
async function importSceneFile(file) {
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (isKitFile(data)) { await importKitFile(file, data); sceneStatus('That was a drum kit: it\'s in the Percussion window\'s Kit menu now.'); return; }
    const incoming = (Array.isArray(data) ? data : data?.scenes || []).filter(
      (s) => s && typeof s.name === 'string' && s.settings && typeof s.settings === 'object',
    );
    if (!incoming.length) throw new Error('none');
    // Their pictures: kept under their own fingerprint (worked out again here, so it's always right).
    const pictureIds = new Map();
    for (const [id, url] of Object.entries(data?.pictures || {})) {
      if (typeof url !== 'string' || !url.startsWith('data:image/')) continue;
      const real = pictureId(url);
      pictureIds.set(id, real);
      picturesKept.add(real);
      saveData(`picture:${real}`, url).catch(() => picturesKept.delete(real));
    }
    // Their sounds, likewise.
    const soundIdsIn = new Map([['demo', 'demo']]);
    for (const [id, e] of Object.entries(data?.sounds || {})) {
      if (typeof e?.url !== 'string' || !e.url.startsWith('data:')) continue;
      try {
        const bytes = await (await fetch(e.url)).arrayBuffer();
        const real = keepSound({ name: String(e.name || 'sound'), data: bytes });
        if (real) soundIdsIn.set(id, real);
      } catch { /* unreadable: left out */ }
    }
    const ids = new Set(scenes.map((s) => s.id));
    for (const s of incoming) {
      const settingsIn = { ...s.settings };
      if (settingsIn.sounds) {
        // (a sound not in the file: the scene leaves the sounds as they are)
        if (soundsUsed(settingsIn.sounds).every((id) => soundIdsIn.has(id))) {
          const map = (id) => soundIdsIn.get(id);
          const so = settingsIn.sounds;
          const each = (o) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([, id]) => typeof id === 'string').map(([k, id]) => [k, map(id)]));
          settingsIn.sounds = {
            break1: typeof so.break1 === 'string' ? map(so.break1) : null,
            break2: typeof so.break2 === 'string' ? map(so.break2) : null,
            kit: each(so.kit),
            track: each(so.track),
          };
        } else delete settingsIn.sounds;
      }
      // The sections' break files: those in the file, mapped; any not in it, left out (the break stays).
      if (settingsIn.breakSlotSlicing && typeof settingsIn.breakSlotSlicing === 'object') {
        settingsIn.breakSlotSlicing = Object.fromEntries(Object.entries(settingsIn.breakSlotSlicing).map(([k, v]) => {
          if (!v?.files) return [k, v];
          const files = {};
          for (const b of ['break1', 'break2']) if (typeof v.files[b] === 'string' && soundIdsIn.has(v.files[b])) files[b] = soundIdsIn.get(v.files[b]);
          return [k, { ...v, files }];
        }));
      }
      if (typeof settingsIn.picture === 'string') {
        if (pictureIds.has(settingsIn.picture)) settingsIn.picture = pictureIds.get(settingsIn.picture);
        else delete settingsIn.picture; // (not in the file: the scene keeps whatever picture is up)
      }
      scenes.push({
        id: ids.has(s.id) || !s.id ? sceneId() : String(s.id),
        name: s.name.slice(0, 40), saved: s.saved || new Date().toISOString(), settings: settingsIn,
      });
    }
    const copies = dropDuplicateScenes(); // (importing a file twice adds nothing the second time)
    renderScenes();
    askPersist();
    const added = incoming.length - copies;
    storeScenes().then((ok) => { if (ok) sceneStatus(added > 0 ? `Imported ${added} scene${added > 1 ? 's' : ''}${copies ? ` (${copies} already here)` : ''}.` : 'Those scenes are all here already.'); });
  } catch {
    sceneStatus(`${file.name || 'That file'} has no arp·seq scenes in it.`);
  }
}
renderScenes();
loadData('scenes', SCENES_KEY).then((list) => {
  if (!Array.isArray(list) || !list.length) return;
  const made = scenes; // (any saved or imported before they'd loaded go after them)
  scenes = [...list, ...made.filter((s) => !list.some((l) => l.id === s.id))];
  const copies = dropDuplicateScenes();
  renderScenes();
  if (made.length || copies) storeScenes();
  if (copies) sceneStatus(`Removed ${copies} duplicate scene${copies > 1 ? 's' : ''} (exact copies of another, same name and all).`);
});
// Tidy up: pictures no scene (nor the undo) keeps any more, once both have loaded.
Promise.all([loadData('scenes'), loadData('undo'), loadData('prelp'), loadData('sampleLib'), loadData('sampleKits')]).then(async ([stored, undo, prelp, lib, kits]) => {
  const used = new Set([...picturesKept, ...[...(Array.isArray(stored) ? stored : []), ...scenes].map((sc) => sc?.settings?.picture), undo?.picture, sceneUndo?.picture, prelp?.picture, preLinkin?.picture].filter(Boolean));
  for (const key of await listData('picture:')) if (!used.has(key.slice('picture:'.length))) deleteData(key).catch(() => {});
  // …and sounds.
  const heard = new Set([...soundsKept, ...sampleLib.map((e) => e.id), ...sampleKits.flatMap(kitSounds), ...(Array.isArray(kits) ? kits.flatMap((k) => kitSounds(cleanKit(k) || {})) : []), ...(Array.isArray(lib) ? lib.map((e) => e?.id) : []), ...sectionSounds(settings), ...[...(Array.isArray(stored) ? stored : []), ...scenes].flatMap((sc) => [...soundsUsed(sc?.settings?.sounds), ...sectionSounds(sc?.settings)]), ...soundsUsed(undo?.sounds), ...soundsUsed(sceneUndo?.sounds), ...soundsUsed(prelp?.sounds), ...soundsUsed(preLinkin?.sounds), ...sectionSounds(prelp)]);
  for (const key of await listData('sound:')) {
    const id = key.slice('sound:'.length);
    if (!heard.has(id)) { soundsStored.delete(id); deleteData(key).catch(() => {}); }
  }
}).catch(() => {});

// ---------------------------------------------------------------- UI: collapsible windows
// Each panel folds down to its header (the title, plus its header row of controls
// where it has one). The title, a toggle button, or in System 7 the close box,
// fold it; the state is remembered per panel.
if (!settings.collapsed || typeof settings.collapsed !== 'object') settings.collapsed = {};

function setCollapsed(panel, collapsed) {
  const key = panel.getAttribute('aria-label');
  panel.classList.toggle('collapsed', collapsed);
  panel.querySelector('.collapse-btn')?.setAttribute('aria-expanded', String(!collapsed));
  if (collapsed) settings.collapsed[key] = true;
  else delete settings.collapsed[key];
  if (!collapsed && panel.id === 'break-panel') requestAnimationFrame(() => { drawBreak(); drawTrimOverview(); drawTrimZoom(); }); // canvases need their width again
  if (!collapsed && panel.id === 'image-panel') requestAnimationFrame(renderImgView);
}

document.querySelectorAll('main > .panel').forEach((panel) => {
  const h2 = panel.querySelector('h2');
  if (!h2) return;
  const btn = document.createElement('button');
  btn.className = 'collapse-btn';
  btn.setAttribute('aria-label', `Collapse or expand ${panel.getAttribute('aria-label')}`);
  btn.title = 'Collapse / expand';
  const toggle = () => { setCollapsed(panel, !panel.classList.contains('collapsed')); save(); };
  btn.addEventListener('click', toggle);
  h2.before(btn);
  h2.classList.add('collapsible');
  h2.addEventListener('click', toggle);
  setCollapsed(panel, !!settings.collapsed[panel.getAttribute('aria-label')]);
});
// Solo: each sound-making window has an S button. Soloing one or more silences the
// rest (their effects sends too, but tails already in the delay/reverb ring out).
// Not saved: a fresh load always starts with everything audible.
const SOLO_PANELS = {
  ...Object.fromEntries(SYNTHS.map((m) => [`Synth ${m}`, `s${m}`])), 'Image synth': 'image',
  'Mono synth': 'bass', Percussion: 'perc', 'Breakbeat slicer': 'break',
};
// Solos inside a section: soloing one opens its section and closes the section's other parts (none now).
const SOLO_PARENT = {};
/** Is a section heard, with these solos (itself, or one of its parts, soloed; or nothing is)? */
const sectionHeard = (key) => soloed.size === 0 || soloed.has(key) || Object.entries(SOLO_PARENT).some(([c, p]) => p === key && soloed.has(c));
/** Is a part of a section heard (it, or its whole section, soloed; or nothing is)? */
const partHeard = (key) => soloed.size === 0 || soloed.has(key) || soloed.has(SOLO_PARENT[key]);
/** Heard at all, by its solo button's key. */
const soloHeard = (key) => (SOLO_PARENT[key] ? partHeard(key) && sectionHeard(SOLO_PARENT[key]) : sectionHeard(key));
const soloed = new Set();
const soloButtons = {};
function applySolo(instant = false, at = null) {
  if (!ctx) return;
  const t = at ?? ctx.currentTime;
  const set = (node, v) => { if (!node) return; if (instant) node.gain.value = v; else node.gain.setTargetAtTime(v, t, 0.008); };
  // The Image synth has its own way to the mix: its gate is its Solo (and the mixer's mute).
  const img = sectionHeard('image') && !settings.mixMute?.image && !arrMuted.has('image') ? 1 : 0;
  set(gates.image, img);
  set(gates.imagePre, img);
  for (const key of Object.values(SOLO_PANELS)) {
    const bus = buses[key];
    if (!bus) continue;
    // A section sounds when it (or a part of it) is soloed, or nothing is, and Arr hasn't muted it.
    const v = sectionHeard(key) && !arrMuted.has(key) && !settings.mixMute?.[key] ? 1 : 0;
    if (instant) bus.gain.value = v;
    else bus.gain.setTargetAtTime(v, t, 0.008);
    // The tracker's effect throws go with the breakbeat.
    if (key === 'break') {
      for (const g of Object.values(throwIn)) {
        if (instant) g.gain.value = v;
        else g.gain.setTargetAtTime(v, t, 0.008);
      }
    }
  }
}

// ---- Arr: an automatic arranger. Every few bars, on the bar line, it mutes a random
// selection of the sections that are on (at least two keep playing). Cancel brings
// everything back.
const arrMuted = new Set();
let arrReroll = false; // pressed Arr while running: change on the very next bar
const ARR_SECTIONS = {
  arp: 'arpOn', chords: 'chordOn', bass: 'monoOn', perc: 'drumOn', break: 'breakOn',
  image: 'imgOn', mouse: 'mmOn', score: 'scoreOn', // the Image synth, the Harmony mouse, the Score player (and sung lines)
};
/** The windows Arr can mute, by its keys (for showing what it's muted). */
const ARR_PANELS = { ...Object.fromEntries(Object.entries(SOLO_PANELS).map(([label, key]) => [key, label])), arp: 'Arpeggiator', chords: 'Chord rhythm', mouse: 'Harmony mouse', score: 'Score player' };

// The arrangement moves in phrases of four steps (a step every Arr bars), section by section
// (arranger.js): an Intro, then Verses, Grooves, Builds into Drops, Breakdowns.
const arranger = new Arranger(Math.random, { phraseSteps: 4 });
let arrSection = null; // the section playing now (for the button)
let arrDrums = null; // the drum layers Arr lets play just now (null: the whole kit)
let arrRoute = null; // the synths Arr has the arp and the chords on just now (null: yours)
let arrPart = null; // the song form's part playing: 'A' or 'B' (null: no form)
/** Arr's song form in steps (A for so many bars, then B), or null: off, or Song mode is choosing the sections. */
function arrForm() {
  if (!settings.arrABars || (songLeads() && settings.songAll)) return null;
  const per = Number(settings.arrBars) || 4;
  const steps = (bars) => (bars > 0 ? Math.max(1, Math.round(bars / per)) : 0);
  return {
    parts: [
      { id: 'A', steps: steps(settings.arrABars), kind: 'main' },
      { id: 'B', steps: steps(settings.arrBBars), kind: 'break' },
      { id: 'C', steps: steps(settings.arrCBars), kind: 'main' },
      { id: 'D', steps: steps(settings.arrDBars), kind: 'break' },
    ],
  };
}
/** Every module to section `slot` now, on this bar line (Arr's form: A or B). */
function arrToPart(slot) {
  const move = SECTION_ALL.filter((m) => sectionOf(m) !== slot);
  if (!move.length) return;
  sectionsChange(() => { for (const m of move) switchSection(m, slot); });
  pendingSections.clear();
  uiEvents.length = 0; // queued display updates refer to the old patterns
}
// ---- Auto parts: Arr's sections B, C and D composed from A (autoparts.js). Your own B–D are put by
// while they're on (partsOwn), and come back when they're switched off.
let partsDue = null; // 'compose' | 'restore': waiting for every module to be on A
const allOnA = () => SECTION_ALL.every((m) => sectionOf(m) === 'A');
/** Section A of every module as it is now (when they're all on it). */
const sectionA = () => ({
  ...Object.fromEntries(Object.entries(SECTION_KEYS).map(([m, keys]) => [m, Object.fromEntries(keys.map((k) => [k, settings[k] ?? null]))])),
  drum: currentDrumState(), brk: settings.breakPattern,
});
/** A short mark of section A (and what else the parts are made from), to tell if it's been changed. */
function markOfA() {
  const text = JSON.stringify([sectionA(), settings.drumKit, settings.progOn, settings.monoRate]);
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = (Math.imul(h, 33) ^ text.charCodeAt(i)) >>> 0;
  return h;
}
function drumPlayable(id) { return settings.drumKit !== 'user' || !!sampleStore[id]; }
/** Compose B, C and D from A (every module being on A). */
function composeParts() {
  if (settings.partsFrom === null) {
    // The first time: your own parts are put by.
    const bcd = (o) => Object.fromEntries(PARTS.filter((s) => o?.[s]).map((s) => [s, o[s]]));
    const own = {
      sections: Object.fromEntries(Object.keys(SECTION_KEYS).map((m) => [m, bcd(settings.sectionStore[m])])),
      kit: settings.drumKit, drumSlots: bcd(settings.drumSlots),
      breakSlots: bcd(settings.breakSlots), breakSlotEvolve: bcd(settings.breakSlotEvolve), breakSlotSlicing: bcd(settings.breakSlotSlicing),
    };
    const any = [...Object.values(own.sections), own.drumSlots, own.breakSlots].some((o) => Object.keys(o).length);
    settings.partsOwn = any ? structuredClone(own) : null;
  }
  const a = sectionA();
  const was = (s) => { const p = settings.partsFrom !== null && settings.sectionStore.prog[s]; return p?.progression ? p.progression.slice(0, p.progLength) : []; };
  const parts = autoParts(a, {
    last: Object.fromEntries(PARTS.map((s) => [s, was(s)])), voices: kitVoices(), playable: drumPlayable, monoRate: settings.monoRate, progOn: settings.progOn });
  for (const m of Object.keys(SECTION_KEYS)) for (const s of PARTS) settings.sectionStore[m][s] = parts[m][s];
  for (const s of PARTS) {
    settings.drumSlots[s] = parts.drum[s];
    settings.breakSlots[s] = parts.brk[s];
    for (const [k, now] of [['breakSlotEvolve', breakVariationNow], ['breakSlotSlicing', slicingNow]]) {
      if (!settings[k] || typeof settings[k] !== 'object') settings[k] = {};
      settings[k][s] = now();
    }
  }
  partsRefresh();
  settings.partsFrom = markOfA();
  partsDue = null;
  uiEvents.push({ kind: 'parts', time: ctx ? ctx.currentTime : 0 });
  if (!playing) { renderParts(); renderSections(); }
  save();
}
/** The windows' stored sections changed: the caches of them go. */
function partsRefresh() {
  for (const cache of [drumSlotCache, breakSlotCache]) for (const k of Object.keys(cache)) delete cache[k];
}
/** Your own B, C and D back (if you had any; the auto ones stay, yours to change, if not). */
function restoreParts() {
  const own = settings.partsOwn;
  if (own) {
    for (const m of Object.keys(SECTION_KEYS)) for (const s of PARTS) { if (own.sections[m]?.[s]) settings.sectionStore[m][s] = own.sections[m][s]; else delete settings.sectionStore[m][s]; }
    const slots = own.kit === settings.drumKit ? settings.drumSlots : (settings.drumKitStore[own.kit]?.slots || {});
    for (const [into, from] of [[slots, own.drumSlots], [settings.breakSlots, own.breakSlots], [settings.breakSlotEvolve || {}, own.breakSlotEvolve], [settings.breakSlotSlicing || {}, own.breakSlotSlicing]]) {
      for (const s of PARTS) { if (from[s]) into[s] = from[s]; else delete into[s]; }
    }
    partsRefresh();
  }
  settings.partsOwn = null;
  settings.partsFrom = null;
  partsDue = null;
  uiEvents.push({ kind: 'parts', time: ctx ? ctx.currentTime : 0 });
  if (!playing) { renderParts(); renderSections(); }
  save();
}
/** What's waiting for every module to be on A, done when they are (on a bar line, or at once). */
function partsBar() {
  if (!partsDue || !allOnA()) return;
  if (partsDue === 'compose') composeParts();
  else restoreParts();
}
/** Do `what` ('compose' | 'restore') now if everything's on A; else go to A first (Arr gets there by itself). */
function askParts(what) {
  partsDue = what;
  if (!allOnA() && !(playing && arrOn && arrPart)) requestSections(SECTION_ALL, 'A');
  if (!playing || allOnA()) partsBar();
  renderParts();
}
/** The Auto parts controls, and the chords each part has. */
function renderParts() {
  const on = settings.arrAuto !== 'off';
  $('arr-auto').classList.toggle('on', on);
  $('arr-auto-new').hidden = !on;
  let text = '';
  if (on && partsDue) text = 'New parts when A comes round.';
  else if (on && settings.partsFrom !== null) {
    if (!settings.progOn) text = 'B, C and D vary how it\'s played. Turn the Chord progression on for new chords too.';
    else {
      text = PARTS.map((s) => {
        const p = sectionOf('prog') === s ? settings : settings.sectionStore.prog[s];
        return p?.progression ? `${s}: ${p.progression.slice(0, p.progLength).map(slotName).join(' ')}` : '';
      }).filter(Boolean).join(' · ');
    }
  }
  $('arr-parts-now').textContent = text;
}

/**
 * Which synths the arp and the chords play on for this section (arranger.js orchestrate): yours,
 * or for a Drop a second synth layered on each, for a Breakdown a soft pad and a gentle voice.
 * Never a synth another source plays on, one played live on a MIDI in channel, or one turned down.
 */
function arrOrchestrate(section) {
  const home = { arp: arpSynsHome(), chords: chordSynsHome() };
  if (!settings.arrSynths || (!home.arp.length && !home.chords.length)) return null;
  const others = new Set(synRoutes().filter((r) => !r.many).map((r) => r.get()).filter(Boolean));
  const synths = SYNTHS.map((m) => ({
    m, engine: synEngine(m),
    reserved: others.has(m) || settings[`midiInSyn${m}`] >= 0 || !audible(`s${m}`) || !!settings.mixMute?.[`s${m}`],
  }));
  const out = orchestrate(section, home, synths);
  // Nothing moved where there was nothing to move.
  if (!home.arp.length) out.arp = [];
  if (!home.chords.length) out.chords = [];
  return out;
}
/** Is this Percussion voice sitting out (Arr's drum layers)? Never the whole kit: if none of its voices are in the layers, all play. */
function arrDrumOut(id) {
  if (!arrOn || !arrDrums) return false;
  const voices = kitVoices();
  if (!voices.some((v) => arrDrums.has(drumLayer(v.gm)))) return false;
  const v = voices.find((x) => x.id === id);
  return !!v && !arrDrums.has(drumLayer(v.gm));
}

/** On a bar line: maybe change the arrangement (called from the clock). */
function arrPulse(pulse, time) {
  if (pulse % (PPQN * 4) !== 0) return;
  partsBar();
  if (!arrOn) return;
  const bar = pulse / (PPQN * 4);
  if (!arrReroll && bar % settings.arrBars !== 0) return;
  arrReroll = false;
  const active = arrActive();
  arranger.setForm(arrForm());
  // At least two keep playing (with only two on, at least one: they take turns).
  const { muted, section, drums, part } = arranger.next(active, { minPlaying: active.length >= 3 ? 2 : 1 });
  // The song form: every module to the part's section (A or B) as the part begins.
  if (part && part !== arrPart) {
    // Leaving A: the auto parts, new if they're to be (or if A isn't what they were composed from).
    if (part !== 'A' && settings.arrAuto !== 'off' && allOnA() && (settings.arrAuto === 'fresh' || settings.partsFrom !== markOfA())) composeParts();
    arrToPart(part);
    if (part === 'A' && partsDue) partsBar();
  }
  arrPart = part;
  if (section !== arrSection || bar - arrSectionBar >= 4 * Math.max(1, Number(settings.arrBars) || 4)) arrSectionBar = bar; // a new phrase
  arrSection = section;
  arrDrums = drums;
  arrRoute = arrOrchestrate(section);
  if (settings.roomArr && settings.space3d) applyRoom(time); // the room changes with the section
  if (ctx) updatePad(time); // a held pad moves over with the chords
  arrMuted.clear();
  for (const k of muted) arrMuted.add(k);
  applySolo(false, time); // lands exactly on the bar line
  uiEvents.push({ kind: 'arr', time });
}

/** The sections Arr can work with: those switched on. */
const arrActive = () => Object.keys(ARR_SECTIONS).filter((k) => settings[ARR_SECTIONS[k]]);
function renderArr() {
  renderMixer();
  $('arr').setAttribute('aria-pressed', String(arrOn));
  // With only one section on there's nothing to arrange: say so.
  const few = arrOn && arrActive().length < 2;
  const where = `${arrPart ? ` ${arrPart}` : ''}${arrSection ? ` ${ARR_SECTION_NAMES[arrSection]}` : ''}`;
  $('arr').textContent = few ? 'Arr: turn on 2+' : arrOn ? `Arr${where}${arrMuted.size ? ` −${arrMuted.size}` : ''}` : 'Arr';
  $('arr-cancel').disabled = !arrOn && !arrMuted.size;
  renderArrZone();
  // Where Arr has the arp and the chords just now, when it's moved them.
  const moved = arrOn && arrRoute && (String(arrRoute.arp) !== String(arpSynsHome()) || String(arrRoute.chords) !== String(chordSynsHome()));
  $('arr-synths').textContent = moved ? `Synths: arp ${arrRoute.arp.join('+') || '–'}, chords ${arrRoute.chords.join('+') || '–'}` : 'Synths';
  // The kit's voices Arr has out just now: their names crossed out in the grid.
  for (const [id, el] of Object.entries(drumLabels)) el.classList.toggle('arr-out', arrDrumOut(id));
  for (const [key, label] of Object.entries(ARR_PANELS)) {
    const panel = document.querySelector(`main > .panel[aria-label="${label}"]`);
    panel?.classList.toggle('arr-muted', arrMuted.has(key));
    dockChips.get(label)?.classList.toggle('arr-muted', arrMuted.has(key));
  }
}

$('arr').addEventListener('click', () => {
  if (arrOn) {
    // Already arranging: on to the next section on the next bar.
    arranger.reset(false);
    arrReroll = true;
  } else {
    arrOn = true;
    arranger.reset(true); // from an Intro
    arrSection = null;
    arrPart = null;
    arrDrums = null;
    arrRoute = null;
    arrReroll = true; // the first change on the next bar
    ensureAudio();
    if (!playing && settings.sync === 'internal') setPlaying(true);
  }
  renderArr();
});
$('arr-cancel').addEventListener('click', () => {
  arrOn = false;
  arrReroll = false;
  if (arrPart && arrPart !== 'A') requestSections(SECTION_ALL, 'A'); // (back to A: on the next bar while playing)
  arrPart = null;
  arrSection = null;
  arrDrums = null;
  arrRoute = null; // your synths back
  if (ctx) updatePad(ctx.currentTime);
  applyRoom(); // your room back
  arrMuted.clear();
  applySolo(); // everything back, now
  renderArr();
});
bindSelect('arr-bars', 'arrBars', [['1', '1 bar'], ['2', '2 bars'], ['4', '4 bars'], ['8', '8 bars']]);
bindSelect('arr-a-bars', 'arrABars', [['0', 'A only'], ['16', 'A 16 bars, then B'], ['32', 'A 32 bars, then B'], ['64', 'A 64 bars, then B'], ['128', 'A 128 bars, then B']], renderArrForm);
bindSelect('arr-b-bars', 'arrBBars', [['8', 'B 8 bars'], ['16', 'B 16 bars'], ['32', 'B 32 bars']]);
bindSelect('arr-c-bars', 'arrCBars', [['0', 'No C'], ['8', 'then C 8 bars'], ['16', 'then C 16 bars'], ['32', 'then C 32 bars'], ['64', 'then C 64 bars']], renderArrForm);
bindSelect('arr-d-bars', 'arrDBars', [['0', 'No D'], ['8', 'then D 8 bars'], ['16', 'then D 16 bars'], ['32', 'then D 32 bars']]);
bindSelect('arr-auto', 'arrAuto', [['off', 'My own B C D'], ['keep', 'Auto B C D'], ['fresh', 'Auto B C D, new each round']]);
$('arr-auto').addEventListener('change', () => {
  if (settings.arrAuto === 'off') { askParts('restore'); return; }
  if (!settings.arrABars) {
    // No song form yet: one with all four parts.
    Object.assign(settings, { arrABars: 16, arrBBars: 8, arrCBars: 16, arrDBars: 8 });
    for (const [id, k] of [['arr-a-bars', 'arrABars'], ['arr-b-bars', 'arrBBars'], ['arr-c-bars', 'arrCBars'], ['arr-d-bars', 'arrDBars']]) $(id).value = String(settings[k]);
    renderArrForm();
  }
  if (settings.partsFrom === null || partsDue === 'restore') askParts('compose');
  else renderParts();
  save();
});
$('arr-auto-new').addEventListener('click', () => askParts('compose'));
onRecall(() => { if (recallSkips(/^(arrAuto|parts|section|prog)/)) return; if (!recallKeys) partsDue = null; renderParts(); });
renderParts();
function renderArrForm() {
  $('arr-b-bars').hidden = !settings.arrABars;
  $('arr-c-bars').hidden = !settings.arrABars;
  $('arr-d-bars').hidden = !settings.arrABars;
}
renderArrForm();
function renderArrSynths() { $('arr-synths').setAttribute('aria-pressed', String(!!settings.arrSynths)); }
$('arr-synths').addEventListener('click', () => {
  settings.arrSynths = !settings.arrSynths;
  if (!settings.arrSynths && arrRoute) { arrRoute = null; if (ctx) updatePad(ctx.currentTime); }
  else if (arrOn && arrSection) { arrRoute = arrOrchestrate(arrSection); if (ctx) updatePad(ctx.currentTime); }
  renderArrSynths();
  renderArr();
  save();
});
renderArrSynths();
onRecall(renderArrSynths);
function renderSolo() {
  for (const [key, btn] of Object.entries(soloButtons)) {
    const on = soloed.has(key);
    btn.setAttribute('aria-pressed', String(on));
    btn.closest('.panel').classList.toggle('silenced', !soloHeard(key));
  }
}
document.querySelectorAll('main > .panel').forEach((panel) => {
  const key = SOLO_PANELS[panel.getAttribute('aria-label')];
  if (!key) return;
  const btn = document.createElement('button');
  btn.className = 'solo-btn';
  btn.textContent = 'S';
  btn.setAttribute('aria-pressed', 'false');
  btn.setAttribute('aria-label', `Solo ${panel.querySelector('h2').textContent}`);
  btn.title = 'Solo: hear only this (and any other soloed sections). Alt-click to solo this alone.';
  btn.addEventListener('click', (e) => {
    if (e.altKey) {
      const only = soloed.size === 1 && soloed.has(key);
      soloed.clear();
      if (!only) soloed.add(key);
    } else if (soloed.has(key)) soloed.delete(key);
    else soloed.add(key);
    applySolo();
    renderSolo();
  });
  soloButtons[key] = btn;
  panel.querySelector('h2').after(btn);
});
// Jump bar: one chip per window, in page order, grouped by what they do. A dot
// shows which modules are switched on; clicking opens the window and scrolls to it.
const DOCK_NAMES = {
  Transport: 'Clock', Scenes: 'Scenes', Keyboard: 'Keys', Arpeggiator: 'Arp', Sequencer: 'Seq',
  ...Object.fromEntries(SYNTHS.map((m) => [`Synth ${m}`, `Syn ${m}`])), 'Arp line 2': 'Line 2', 'Chord progression': 'Prog', 'Chord rhythm': 'Chords', 'Mono synth': 'Mono', 'Score player': 'Score', 'Image synth': 'Image', 'Harmony mouse': 'Mouse',
  Percussion: 'Drums', 'Breakbeat slicer': 'Break', Recorder: 'Rec', 'Mic catcher': 'Mic', Song: 'Song', Effects: 'FX', 'Sound and MIDI': 'MIDI',
};
// "Go to Synth n" buttons beside each Plays on: they open the synth's window and scroll to it.
const goToSynth = (m) => dockChips.get(`Synth ${m}`)?.click();
const GOTO_SPOTS = [
  { after: () => $('arp-synths').closest('.field'), synths: () => arpSynsHome() },
  { after: () => $('osc2-synth').closest('label'), synths: () => [settings.line2Synth].filter(Boolean) },
  { after: () => $('chord-synths').closest('.field'), synths: () => chordSynsHome() },
  { after: () => $('mm-target').closest('label'), synths: () => [synthOf(settings.mmTarget)].filter(Boolean) },
  { after: () => $('img-notes-to').closest('label'), synths: () => [synthOf(settings.imgNotesTo)].filter(Boolean) },
  { after: () => $('sing-voice').closest('label'), synths: () => [synthOf($('sing-voice').value)].filter(Boolean) },
];
for (const spot of GOTO_SPOTS) {
  spot.el = document.createElement('span');
  spot.el.className = 'goto-synths';
  spot.after()?.after(spot.el);
}
function renderGotos() {
  for (const spot of GOTO_SPOTS) {
    const ms = [...new Set(spot.synths())].filter((m) => SYNTHS.includes(m));
    const sig = ms.join(',');
    if (spot.el.dataset.sig === sig) continue;
    spot.el.dataset.sig = sig;
    spot.el.replaceChildren(...ms.map((m) => {
      const b = document.createElement('button');
      b.className = 'goto-synth';
      b.textContent = `Go to Synth ${m} →`;
      b.title = `Open Synth ${m}'s window (its sound) and scroll to it`;
      b.addEventListener('click', () => goToSynth(m));
      return b;
    }));
  }
}
renderGotos();
// Whatever changes where things play (a chip, a menu, a recalled scene): kept up to date.
for (const type of ['click', 'change']) document.addEventListener(type, () => requestAnimationFrame(renderGotos));
onRecall(() => requestAnimationFrame(renderGotos));
const DOCK_GROUP_STARTS = new Set(['Arpeggiator', 'Chord progression', 'Mono synth', 'Synth 1', 'Percussion', 'Effects']);
const dockChips = new Map(); // panel label -> its jump-bar chip
document.querySelectorAll('main > .panel').forEach((panel) => {
  const label = panel.getAttribute('aria-label');
  const chip = document.createElement('button');
  dockChips.set(label, chip);
  chip.textContent = DOCK_NAMES[label] || label;
  chip.title = `Go to ${panel.querySelector('h2')?.textContent || label}`;
  if (DOCK_GROUP_STARTS.has(label)) chip.classList.add('group-start');
  chip.addEventListener('click', () => {
    if (panel.classList.contains('collapsed')) { setCollapsed(panel, false); save(); }
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    // Windows not yet seen are laid out with an estimated height until they come into view,
    // so a long jump can stop short: once the scroll settles, finish it in one step.
    let done = false;
    const settle = () => {
      if (done) return;
      done = true;
      window.removeEventListener('scrollend', settle);
      const dock = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dock-h')) || 0;
      const off = () => Math.abs(panel.getBoundingClientRect().top - dock) > 2;
      // Twice: the windows passed over can still change height as they render.
      if (off()) panel.scrollIntoView({ block: 'start' });
      requestAnimationFrame(() => requestAnimationFrame(() => { if (off()) panel.scrollIntoView({ block: 'start' }); }));
    };
    window.addEventListener('scrollend', settle);
    setTimeout(settle, 1200);
  });
  const onBtn = panel.querySelector('button[id$="-on"]');
  if (onBtn) {
    const sync = () => chip.classList.toggle('on', onBtn.getAttribute('aria-pressed') === 'true');
    new MutationObserver(sync).observe(onBtn, { attributes: true, attributeFilter: ['aria-pressed'] });
    sync();
  }
  $('dock-nav').append(chip);
});
// Windows scroll to just below the sticky bar.
const setDockHeight = () => document.documentElement.style.setProperty('--dock-h', `${document.querySelector('.dock').offsetHeight + 8}px`);
setDockHeight();
window.addEventListener('resize', setDockHeight);

// Help: every window's explanatory text is hidden until asked for (hover titles still work).
function renderHelp() {
  document.documentElement.classList.toggle('show-help', !!settings.showHelp);
  $('help-toggle').setAttribute('aria-pressed', String(!!settings.showHelp));
  $('help-toggle').textContent = settings.showHelp ? 'Hide help' : 'Help';
}
$('help-toggle').addEventListener('click', () => {
  settings.showHelp = !settings.showHelp;
  renderHelp();
  save();
});
renderHelp();

for (const [id, collapse] of [['collapse-all', true], ['expand-all', false]]) {
  $(id).addEventListener('click', () => {
    document.querySelectorAll('main > .panel').forEach((p) => setCollapsed(p, collapse));
    save();
  });
}

// ---------------------------------------------------------------- mixer
// A console over the page: one channel strip per section and effect return, plus the
// master, each with a fader, a live meter, Mute and (sections) Solo. A fader moves the
// same setting as the window's own Level slider, so the two always agree.
if (!settings.mixMute || typeof settings.mixMute !== 'object') settings.mixMute = {};
const MIX_STRIPS = [
  ...SYNTHS.map((m) => ({ key: `s${m}`, name: `Synth ${m}`, input: `syn${m}-level`, node: () => faders[`s${m}`], solo: `s${m}` })),
  { key: 'bass', name: 'Mono', input: 'mono-level', on: 'mono-on', node: () => faders.bass, solo: 'bass' },
  { key: 'perc', name: 'Drums', input: 'drum-level', on: 'drum-on', node: () => faders.perc, solo: 'perc' },
  { key: 'break', name: 'Break', input: 'break-level', on: 'break-on', node: () => faders.break, solo: 'break' },
  { key: 'image', name: 'Image', input: 'img-level', on: 'img-on', node: () => gates.image, solo: 'image' },
  { key: 'delay', name: 'Delay', setting: 'delayReturn', fx: 'delay', node: () => delayFx?.out, sep: true },
  { key: 'reverb', name: 'Reverb', setting: 'reverbReturn', fx: 'reverb', node: () => reverbFx?.out },
  { key: 'harm', name: 'Harm', input: 'harm-level', fx: 'harm', node: () => harmOut },
  { key: 'master', name: 'Master', input: 'volume', node: () => synth?.final, sep: true, master: true },
];
const mixMeters = new Map(); // strip key -> {an, data, el, peak, hold}
let mixRaf = 0;

const levelDb = (pct) => (pct <= 0 ? '−∞' : `${(20 * Math.log10(pct / 100)).toFixed(1)}`);

/** The strip's current value (0–100), from the window control it shares or its own setting. */
function stripValue(s) {
  if (s.input) return Number($(s.input).value);
  return settings[s.setting];
}

function setStripValue(s, v) {
  if (s.input) {
    // Move the window's own slider: its handler sets the level and saves.
    const el = $(s.input);
    el.value = String(v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  } else {
    settings[s.setting] = v;
    applyFxMutes();
    save();
  }
}

function stripMuted(s) {
  if (s.fx) return !!settings[`${s.fx}Muted`];
  if (s.master) return !settings.synthOn;
  return !!settings.mixMute[s.key];
}

function toggleStripMute(s) {
  if (s.fx) { $(`${s.fx}-mute`).click(); return; }
  if (s.master) { $('synth-on').click(); return; }
  settings.mixMute[s.key] = !settings.mixMute[s.key];
  applySolo();
  save();
  renderMixer();
  renderSynthMutes();
}

// Each Synth window has an M beside its S: the same Mute as its mixer strip (saved, and in scenes).
const synthMuteButtons = {};
function renderSynthMutes() {
  for (const m of SYNTHS) {
    const on = !!settings.mixMute?.[`s${m}`];
    synthMuteButtons[m].setAttribute('aria-pressed', String(on));
    $(`syn${m}-panel`).classList.toggle('muted', on);
  }
}
for (const m of SYNTHS) {
  const panel = $(`syn${m}-panel`);
  const btn = document.createElement('button');
  btn.className = 'solo-btn mute-btn';
  btn.textContent = 'M';
  btn.setAttribute('aria-pressed', 'false');
  btn.setAttribute('aria-label', `Mute Synth ${m}`);
  btn.title = 'Mute: silence this synth (and its sends), whatever plays on it. The same as its Mute in the Mixer.';
  btn.addEventListener('click', () => {
    if (!settings.mixMute || typeof settings.mixMute !== 'object') settings.mixMute = {};
    settings.mixMute[`s${m}`] = !settings.mixMute[`s${m}`];
    applySolo();
    save();
    renderMixer();
    renderSynthMutes();
  });
  synthMuteButtons[m] = btn;
  (panel.querySelector('.solo-btn') || panel.querySelector('h2')).after(btn);
}
onRecall(renderSynthMutes);
renderSynthMutes();

// ---- Pan: each strip's place left to right, and Spread, a stereo picture made by role.
const PAN_KEYS = [...SYNTHS.map((m) => `s${m}`), 'bass', 'perc', 'break', 'image'];
if (!settings.mixPan || typeof settings.mixPan !== 'object') settings.mixPan = {};
/** Move every Pan to its setting (gliding, unless `now`). */
function applyPans(now = false) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const in3d = !!settings.space3d;
  for (const k of PAN_KEYS) {
    const p = pans[k];
    const r = rooms[k];
    if (!p || !r) continue;
    // In 3D the Image places its own rows (its bands), so its strip stays on the stereo way, centred.
    const own = k === 'image' && in3d;
    const v = own ? 0 : Math.max(-1, Math.min(1, (settings.mixPan?.[k] || 0) / 100));
    // A cloud: some of it (all, at 100) the diffuse way instead of from its place.
    const mix = in3d ? cloudMix(cloudOf(k)) : { point: 1, cloud: 0 };
    const flat = in3d && !own ? 0 : mix.point;
    const placed = in3d && !own ? mix.point : 0;
    if (mix.cloud > 0 && !r.cloudLinked) {
      r.diffuser ??= (() => { const d = makeDiffuser(ctx); r.cloudIn.connect(d.input); d.output.connect(r.dest); return d; })();
      r.src.connect(r.cloudIn);
      r.cloudLinked = true;
    }
    if (mix.cloud === 0 && r.cloudLinked) {
      r.cloudLinked = false;
      setTimeout(() => { if (!r.cloudLinked) { try { r.src.disconnect(r.cloudIn); } catch { /* not linked */ } } }, 250);
    }
    if (now) { p.pan.value = v; r.flat.gain.value = flat; r.room.gain.value = placed; r.cloudIn.gain.value = mix.cloud; } else {
      p.pan.setTargetAtTime(v, t, 0.08);
      r.flat.gain.setTargetAtTime(flat, t, 0.05);
      r.room.gain.setTargetAtTime(placed, t, 0.05);
      r.cloudIn.gain.setTargetAtTime(mix.cloud, t, 0.08);
    }
    const where = livePos(k, t);
    setXYZ(r.panner, toXYZ(where), t, now ? 0 : 0.08);
    spaceTone(k, where, t, now ? 0.01 : 0.08);
    // The room's way is linked only in 3D (an HRTF panner costs, even when silent).
    if (in3d && !own && !r.linked) { r.src.connect(r.room); r.linked = true; }
    if ((!in3d || own) && r.linked) {
      r.linked = false;
      setTimeout(() => { if (!r.linked) { try { r.src.disconnect(r.room); } catch { /* not linked */ } } }, 250);
    }
  }
  placeImage(t);
}
/** A strip's two ways from `src` to `dest`: its Pan (stereo), or its place in the room (3D). */
function wireSpace(k, src, dest) {
  pans[k] = ctx.createStereoPanner();
  const flat = ctx.createGain();
  const room = ctx.createGain();
  room.gain.value = 0;
  const panner = make3d(ctx);
  const air = ctx.createBiquadFilter(); // the air between you and it: darker further off
  air.type = 'lowpass';
  air.frequency.value = 20000;
  air.Q.value = 0.5;
  // The lo-fi insert: straight through (dry) while it's off; through its converter while on.
  const lofiOut = ctx.createGain();
  const lofiDry = ctx.createGain();
  src.connect(lofiDry).connect(lofiOut);
  lofis[k] = { src, dry: lofiDry, out: lofiOut, node: null };
  lofiOut.connect(pans[k]).connect(flat).connect(dest);
  room.connect(panner).connect(air).connect(dest);
  // A cloud: the diffuse way (made when it's first wanted), and the room's share, after the fader.
  const cloudIn = ctx.createGain();
  cloudIn.gain.value = 0;
  const wet = ctx.createGain();
  wet.gain.value = 0;
  dest.connect(wet).connect(roomVerb.input);
  rooms[k] = { src, dest, flat, room, panner, air, cloudIn, wet, diffuser: null, linked: false, cloudLinked: false };
}
// ---- The lo-fi insert on each module (see lofi.js): the converter made only while it's on.
const lofis = {}; // module key -> {src, dry, out, node}
let lofiReady = null;
function applyLofi(k) {
  const io = lofis[k];
  if (!io || !ctx) return;
  if (!lofiPreset(settings.lofi?.[k])[2]) {
    io.dry.gain.value = 1;
    if (io.node) { try { io.src.disconnect(io.node); } catch { /* not connected */ } io.node.disconnect(); io.node = null; }
    return;
  }
  lofiReady ??= ctx.audioWorklet ? ctx.audioWorklet.addModule(new URL('./lofi-worklet.js?v=544', import.meta.url)) : Promise.reject(new Error('no worklet'));
  lofiReady.then(() => {
    const [, , bits, rate] = lofiPreset(settings.lofi?.[k]); // (as it is by now)
    if (!bits) return;
    if (!io.node) {
      io.node = new AudioWorkletNode(ctx, 'lofi', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2] });
      io.src.connect(io.node).connect(io.out);
    }
    io.node.port.postMessage({ bits, rate });
    io.dry.gain.value = 0;
  }).catch(() => { io.dry.gain.value = 1; }); // (no AudioWorklet: it stays clean)
}
// ---- The drum bus compressor (buscomp.js): on buses.drums, so the percussion and the break go
// through it together, after their faders. The same controls show in both windows.
let busComp = null; // its AudioWorkletNode, made when it's first on
let busCompLoading = null;
let busCompOffTimer = 0;
const busCompRows = [];
function applyBusComp() {
  if (!ctx || !buses.drums) return;
  if (!busComp) {
    if (!settings.busCompOn) return;
    busCompLoading ??= (ctx.audioWorklet ? ctx.audioWorklet.addModule(new URL('./buscomp-worklet.js?v=544', import.meta.url)) : Promise.reject(new Error('no worklet'))).then(() => {
      busComp = new AudioWorkletNode(ctx, 'buscomp', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2] });
      busComp.port.onmessage = (e) => showBusComp(e.data);
      applyBusComp();
      buses.drums.disconnect(synth.out);
      buses.drums.connect(busComp).connect(synth.out);
    }).catch((err) => { console.warn('bus compressor:', err); }); // (no AudioWorklet: the drums stay as they are)
    return;
  }
  busComp.port.postMessage({
    on: !!settings.busCompOn, attack: settings.busCompAttack, release: releaseMs(settings.busCompRelease, currentBpm()), ratio: settings.busCompRatio, gr: settings.busCompGr,
  });
}
/** The meter: the most it turned the drums down in the last moment (dB). */
function showBusComp(gr) {
  clearTimeout(busCompOffTimer);
  for (const r of busCompRows) {
    r.fill.style.width = `${Math.min(100, (gr / 8) * 100)}%`;
    r.now.textContent = gr > 0.05 ? `−${gr.toFixed(1)} dB` : '0 dB';
  }
  if (gr > 0) busCompOffTimer = setTimeout(() => showBusComp(0), 400);
}
function renderBusComp() {
  for (const r of busCompRows) {
    r.on.textContent = settings.busCompOn ? 'On' : 'Off';
    r.on.setAttribute('aria-pressed', String(!!settings.busCompOn));
    r.row.classList.toggle('off', !settings.busCompOn);
    for (const [key, sel] of Object.entries(r.sels)) sel.value = String(settings[key]);
    r.gr.value = String(settings.busCompGr);
    r.grVal.textContent = `${settings.busCompGr} dB`;
    r.note.textContent = outRouter ? 'Not in use while the outputs are separate (the drums and break don\'t share a bus).' : '';
  }
}
/** Settings from anywhere (an old scene, a file) made ones it has. */
function checkBusComp() {
  settings.busCompOn = settings.busCompOn !== false;
  if (!BUS_ATTACKS.includes(settings.busCompAttack)) settings.busCompAttack = 30;
  if (!BUS_RATIOS.includes(settings.busCompRatio)) settings.busCompRatio = 4;
  if (!BUS_RELEASES.some(([id]) => id === settings.busCompRelease)) settings.busCompRelease = '100';
  settings.busCompGr = Math.max(0.5, Math.min(8, Number(settings.busCompGr) || 2.5));
}
for (const host of document.querySelectorAll('[data-buscomp]')) {
  host.className = 'row buscomp';
  host.innerHTML = `
    <span class="row-label" title="The percussion and the breakbeat go through one compressor together, after their Levels, so they hit as one kit. These controls are the same ones in both windows.">Bus comp</span>
    <button class="buscomp-on" aria-label="Drum bus compressor on or off" title="Switch it off and on to compare: the loudness is matched, so what you hear is the compression, not the level"></button>
    <label class="field inline" title="How long a hit gets before the compressor takes hold. Slower lets more of the crack through; faster tames it.">Attack <select data-k="busCompAttack">${BUS_ATTACKS.map((v) => `<option value="${v}">${v} ms</option>`).join('')}</select></label>
    <label class="field inline" title="How long it takes to let go after a hit. The note values follow the tempo, so it breathes with the groove.">Release <select data-k="busCompRelease">${BUS_RELEASES.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>
    <label class="field inline" title="How hard it holds. Lower is more open, higher more controlled.">Ratio <select data-k="busCompRatio">${BUS_RATIOS.map((v) => `<option value="${v}">${v}:1</option>`).join('')}</select></label>
    <label class="field inline slider" title="Gain reduction: how far the loud hits are turned down. The threshold is found for you, whatever the kit's level (it takes a few bars to settle).">Reduction <output></output><input type="range" min="0.5" max="8" step="0.5" /></label>
    <span class="buscomp-read" title="How far it's turning the drums down now"><span class="buscomp-meter"><i></i></span><span class="buscomp-now">0 dB</span></span>
    <span class="status buscomp-note"></span>`;
  const q = (x) => host.querySelector(x);
  const r = { row: host, on: q('.buscomp-on'), gr: q('input'), grVal: q('output'), fill: q('.buscomp-meter i'), now: q('.buscomp-now'), note: q('.buscomp-note'), sels: {} };
  const changed = () => { applyBusComp(); renderBusComp(); save(); };
  r.on.addEventListener('click', () => { settings.busCompOn = !settings.busCompOn; changed(); });
  for (const sel of host.querySelectorAll('select')) {
    const key = sel.dataset.k;
    r.sels[key] = sel;
    sel.addEventListener('change', () => { settings[key] = key === 'busCompRelease' ? sel.value : Number(sel.value); changed(); });
  }
  r.gr.addEventListener('input', () => { settings.busCompGr = Number(r.gr.value); changed(); });
  busCompRows.push(r);
}
checkBusComp();
renderBusComp();
onRecall(() => { if (recallSkips(/^busComp/)) return; checkBusComp(); applyBusComp(); renderBusComp(); });
const LOFI_KEYS = () => [...SYNTHS.map((m) => `s${m}`), 'bass', 'perc', 'break', 'image'];
function applyLofis() { for (const k of LOFI_KEYS()) applyLofi(k); }
/** Set a module's lo-fi, and show it wherever it's offered. */
function setLofi(k, id) {
  if (!settings.lofi || typeof settings.lofi !== 'object') settings.lofi = {};
  if (id && id !== 'off') settings.lofi[k] = id; else delete settings.lofi[k];
  applyLofi(k);
  renderLofiPicks();
  save();
}
function fillLofi(sel, k) {
  if (!sel.options.length) for (const [id, label] of LOFI_PRESETS) sel.add(new Option(label, id));
  sel.value = settings.lofi?.[k] || 'off';
  sel.classList.toggle('on', sel.value !== 'off');
}
function renderLofiPicks() {
  for (const sel of document.querySelectorAll('select[data-lofi]')) fillLofi(sel, sel.dataset.lofi);
}
// ---- 5D: the room (its reverb, morphing between rooms) and each sound's Cloud.
let roomVerb = null; // {input, a, b, ga, gb, on: 'a' | 'b', r}
function makeRoomVerb() {
  const input = ctx.createGain();
  const mk = () => { const c = ctx.createConvolver(); c.normalize = true; const g = ctx.createGain(); g.gain.value = 0; input.connect(c).connect(g).connect(synth.master); return [c, g]; };
  const [a, ga] = mk();
  const [b, gb] = mk();
  roomVerb = { input, a, b, ga, gb, on: null, r: null };
}
/** The room now: yours, or Arr's take on it for this section. */
const roomNow = () => Math.max(0, Math.min(1, settings.room / 100 + (settings.roomArr && arrOn && arrSection ? ARR_ROOM[arrSection] || 0 : 0)));
let roomTimer = 0;
/** Build the room's reverb for where the Room is, crossfading from the last (a moment's glide). */
function applyRoom(time = ctx?.currentTime) {
  if (!ctx || !roomVerb) return;
  const r = roomNow();
  if (roomVerb.r !== null && Math.abs(roomVerb.r - r) < 0.01) return;
  clearTimeout(roomTimer);
  roomTimer = setTimeout(() => {
    const room = roomAt(r);
    const [L, R] = roomImpulse(ctx.sampleRate, room);
    const buf = ctx.createBuffer(2, L.length, ctx.sampleRate);
    buf.copyToChannel(L, 0);
    buf.copyToChannel(R, 1);
    const next = roomVerb.on === 'a' ? 'b' : 'a';
    roomVerb[next].buffer = buf;
    const t = Math.max(time ?? 0, ctx.currentTime);
    roomVerb[next === 'a' ? 'ga' : 'gb'].gain.setTargetAtTime(1, t, 0.15);
    roomVerb[next === 'a' ? 'gb' : 'ga'].gain.setTargetAtTime(0, t, 0.15);
    roomVerb.on = next;
    roomVerb.r = r;
    applyPans(); // the sends and the air follow the room
  }, roomVerb.r === null ? 0 : 60);
}
const cloudOf = (k) => Math.max(0, Math.min(1, (settings.mixCloud?.[k] || 0) / 100));
/** The room's share of strip k and the air before it, for where it is now. */
function spaceTone(k, pos, time, tau = 0.08) {
  const r = rooms[k];
  if (!r || !ctx) return;
  const t = Math.max(time, ctx.currentTime);
  const room = roomAt(roomNow());
  const on = !!settings.space3d;
  r.wet.gain.setTargetAtTime(on ? roomSend(room, pos.d, cloudOf(k)) : 0, t, tau);
  r.air.frequency.setTargetAtTime(on ? airCutoff(room, pos.d) : 20000, t, tau);
}
/** A strip's place in the room (in front of you until it's been put somewhere). */
const DEFAULT_POS = { az: 0, el: 0, d: 1.5 };
const posOf = (k) => clampPos(settings.mixPos?.[k] || { ...DEFAULT_POS, az: (settings.mixPan?.[k] || 0) * 0.9 });
function setPos(k, pos) {
  settings.mixPos[k] = clampPos(pos);
  applyPans();
  save();
}
// ---- 4D: places that move with the music. A strip's place: its recorded path (a loop, in
// time with the clock) or its spot, then moved by what it plays (its Follow).
const spaceClock = { pulse: 0, time: 0, dur: 0.02 };
let pathRec = false; // Rec path armed (not saved)
const spaceHeard = {}; // strip -> {note, touch}: its latest note and how hard
const spaceSwing = {}; // strip -> {az, el}: where the last chord change swung it
let spaceChord = '';
/** How far round strip k's path loop the clock is at audio time t (0..1). */
function loopF(bars, t) {
  const pulse = spaceClock.pulse + (t - spaceClock.time) / spaceClock.dur;
  const len = Math.max(1, bars) * 4 * PPQN;
  return (((pulse % len) + len) % len) / len;
}
const pathOf = (k) => (settings.mixPaths?.[k]?.pts?.length ? settings.mixPaths[k] : null);
/** Strip k's place at audio time t: its path or spot, moved by the music. */
function livePos(k, t = ctx?.currentTime ?? 0) {
  const path = pathOf(k);
  const base = path && playing ? pathAt(path.pts, loopF(path.bars, t)) : path ? pathAt(path.pts, 0) : posOf(k);
  const h = spaceHeard[k] || {};
  return followPos(base, settings.mixFollow?.[k], { note: h.note ?? null, touch: h.touch ?? null, chord: spaceSwing[k] || null });
}
/** Move strip k's panner to where it is at `time`. */
function placeStrip(k, time, tau = 0.04) {
  if (!ctx || !settings.space3d) return;
  if (k === 'image') { if (settings.imgMotion === 'still') placeImage(time, null, tau); return; } // (moving: each column places it)
  const r = rooms[k];
  if (!r) return;
  const where = livePos(k, time);
  setXYZ(r.panner, toXYZ(where), Math.max(time, ctx.currentTime), tau);
  spaceTone(k, where, time, tau);
}
/** A note on strip k (0..1 how hard): Pitch and Touch follow it. */
function spaceNote(k, note, touch, time) {
  spaceHeard[k] = { note, touch };
  const f = settings.mixFollow?.[k];
  if (settings.space3d && f && f !== 'off' && f !== 'chord') placeStrip(k, time, 0.03);
}
/** Aftertouch on strip k: Touch follows it (nearer as you press). */
function spaceTouch(k, p) {
  if (!spaceHeard[k]) spaceHeard[k] = { note: null, touch: p };
  else spaceHeard[k].touch = Math.max(p, 0.05);
  const f = settings.mixFollow?.[k];
  if (settings.space3d && ctx && (f === 'touch' || f === 'all')) placeStrip(k, ctx.currentTime, 0.05);
}
const spaceTouchFor = (key, p) => { const m = /^midiInSyn(\d)$/.exec(key); if (m) spaceTouch(`s${m[1]}`, p); else if (key === 'midiInMono') spaceTouch('bass', p); };
/** From the clock: paths move, chord changes swing the strips that follow them. */
function spacePulse(time, pulse, dur) {
  spaceClock.pulse = pulse;
  spaceClock.time = time;
  spaceClock.dur = dur;
  if (!settings.space3d || !ctx) return;
  if (pulse % RATES['1/16'] === 0) {
    const c = String(chordRoot() || '');
    if (c !== spaceChord) {
      spaceChord = c;
      for (const k of PAN_KEYS) {
        const f = settings.mixFollow?.[k];
        if (f === 'chord' || f === 'all') { spaceSwing[k] = chordSwing(); placeStrip(k, time, 0.25); }
      }
    }
  }
  if (pulse % 3) return; // paths: a step every 32nd
  for (const k of PAN_KEYS) if (pathOf(k) && !(fieldDrag?.k === k && pathRec)) placeStrip(k, time, 3 * dur);
}

/** The Image synth's rows in the room: bands round its place, turned by its motion at column `col`. */
const IMG_BANDS = 8;
function placeImage(time, col = null, tau = 0.08) {
  if (!imgSynth) return;
  imgSynth.setSpace(settings.space3d ? IMG_BANDS : 0);
  if (!settings.space3d) return;
  const cols = imgMatrix?.cols || 1;
  const turn = col === null ? (settings.imgMotion === 'sweep' ? imageTurn('sweep', 0, cols) : 0) : imageTurn(settings.imgMotion, col, cols);
  imgSynth.placeBands(imageBands(IMG_BANDS, livePos('image', time), turn).map(toXYZ), time, tau);
}
function setPan(key, v) {
  settings.mixPan[key] = Math.max(-100, Math.min(100, Math.round(v)));
  applyPans();
  save();
}
/** The strip's slider: its Pan, or in 3D its height (−50…100 → −40°…80°). */
const panSliderValue = (k) => (settings.space3d ? Math.round(posOf(k).el / 0.8) : settings.mixPan[k] || 0);
const panText = (v) => (!v ? 'C' : v < 0 ? `L${-v}` : `R${v}`);
function renderPanValue(key, strip) {
  const el = strip.querySelector('.strip-pan-val');
  if (el) el.textContent = settings.space3d ? `${posOf(key).el >= 0 ? '↑' : '↓'}${Math.abs(Math.round(posOf(key).el))}°` : panText(settings.mixPan[key] || 0);
}
/** What each strip plays, for Spread: the bass line, chords, a lead, the arp, a texture. */
function panRoles() {
  const roles = { bass: 'bass', perc: 'perc', break: 'break', image: 'texture' };
  const rank = ['bass', 'pad', 'lead', 'arp', 'texture', 'idle'];
  for (const m of SYNTHS) {
    const has = new Set();
    if (settings.line2Synth === m) has.add(settings.osc2Mode === 'line' ? 'bass' : 'arp');
    if (chordSynsHome().includes(m)) has.add('pad');
    if (arpSynsHome().includes(m)) has.add('arp');
    if (synthOf(settings.mmTarget) === m || (settings.mmB && synthOf(mmTargetOf(1)) === m) || synthOf(settings.imgNotesTo) === m) has.add('texture');
    if (settings.scoreOn && scoreVoices().some((v) => synthOf(v) === m)) has.add('lead');
    if (settings[`midiInSyn${m}`] >= 0) has.add(POLY_ENGINES.has(synEngine(m)) ? 'pad' : 'lead');
    if (!has.size && synEngine(m) === 'bass') has.add('bass');
    roles[`s${m}`] = rank.find((r) => has.has(r)) || 'idle';
  }
  return roles;
}
$('mixer-spread').addEventListener('click', () => {
  ensureAudio();
  if (settings.space3d) Object.assign(settings.mixPos, spread3d(panRoles()));
  else Object.assign(settings.mixPan, spreadPans(panRoles()));
  applyPans();
  save();
  renderMixer();
});
$('mixer-center').addEventListener('click', () => {
  if (settings.space3d) for (const k of PAN_KEYS) settings.mixPos[k] = { ...DEFAULT_POS };
  else for (const k of PAN_KEYS) settings.mixPan[k] = 0;
  applyPans();
  save();
  renderMixer();
});
onRecall(() => {
  if (!settings.mixPan || typeof settings.mixPan !== 'object') settings.mixPan = {};
  if (!settings.mixPos || typeof settings.mixPos !== 'object') settings.mixPos = {};
  for (const k of ['mixPaths', 'mixFollow', 'mixCloud']) if (!settings[k] || typeof settings[k] !== 'object') settings[k] = {};
  $('path-bars').value = String(settings.pathBars);
  renderRoom();
  applyRoom();
  applyPans();
  render3d();
});
if (!settings.mixPos || typeof settings.mixPos !== 'object') settings.mixPos = {};
for (const k of ['mixPaths', 'mixFollow', 'mixCloud']) if (!settings[k] || typeof settings[k] !== 'object') settings[k] = {};
// The Room (5D), and Arr shaping it.
const renderRoom = () => { $('room').value = String(settings.room); $('room-val').textContent = roomName(settings.room / 100); $('room-arr').checked = !!settings.roomArr; };
$('room').addEventListener('input', () => { settings.room = Number($('room').value); renderRoom(); applyRoom(); save(); drawField(); });
$('room').addEventListener('dblclick', () => { settings.room = 50; renderRoom(); applyRoom(); save(); });
$('room-arr').addEventListener('change', () => { settings.roomArr = $('room-arr').checked; applyRoom(); save(); });
renderRoom();
for (const n of [1, 2, 4, 8]) $('path-bars').add(new Option(`Loop ${n} bar${n > 1 ? 's' : ''}`, String(n)));
$('path-bars').value = String(settings.pathBars);
$('path-bars').addEventListener('change', () => { settings.pathBars = Number($('path-bars').value); save(); });
$('path-rec').addEventListener('click', () => {
  pathRec = !pathRec;
  $('path-rec').setAttribute('aria-pressed', String(pathRec));
  // Recording needs the clock running.
  if (pathRec && !playing && settings.sync === 'internal') { ensureAudio(); setPlaying(true); }
});
$('path-clear').addEventListener('click', () => {
  for (const k of Object.keys(settings.mixPaths)) { settings.mixPos[k] = clampPos(livePos(k)); delete settings.mixPaths[k]; }
  applyPans();
  save();
  drawField();
});
$('mixer-3d').addEventListener('click', () => {
  settings.space3d = !settings.space3d;
  ensureAudio();
  applyPans();
  applyRoom();
  save();
  render3d();
  renderMixer();
});
/** 3D on or off: the button, the Field, and each strip's slider (Pan, or in 3D its height). */
function render3d() {
  $('mixer-3d').setAttribute('aria-pressed', String(!!settings.space3d));
  $('mixer-field-wrap').hidden = !settings.space3d;
  drawField();
}
// The Field: you in the middle facing up, each sound a dot round you (further out: further away).
const FIELD_NAMES = { ...Object.fromEntries(SYNTHS.map((m) => [`s${m}`, `S${m}`])), bass: 'Mono', perc: 'Drums', break: 'Break', image: 'Image' };
const FIELD_MAX = 4; // the edge: this far away
let fieldDrag = null;
function fieldXY(k, w, p = livePos(k)) {
  const r = ((p.d * Math.cos((p.el * Math.PI) / 180)) / FIELD_MAX) * (w / 2 - 16);
  const a = (p.az * Math.PI) / 180;
  return { x: w / 2 + Math.sin(a) * r, y: w / 2 - Math.cos(a) * r, el: p.el };
}
function drawField() {
  const cv = $('mixer-field');
  if (!cv || $('mixer-field-wrap').hidden) return;
  const g = cv.getContext('2d');
  const w = cv.width;
  const css = getComputedStyle(cv);
  const ink = css.getPropertyValue('--ink').trim() || '#000';
  const mod = css.getPropertyValue('--mod').trim() || ink;
  g.clearRect(0, 0, w, w);
  g.strokeStyle = ink;
  g.globalAlpha = 0.18;
  for (const d of [1, 2, 3]) { g.beginPath(); g.arc(w / 2, w / 2, (d / FIELD_MAX) * (w / 2 - 16), 0, Math.PI * 2); g.stroke(); }
  g.beginPath(); g.moveTo(w / 2, 8); g.lineTo(w / 2, w - 8); g.moveTo(8, w / 2); g.lineTo(w - 8, w / 2); g.stroke();
  g.globalAlpha = 1;
  // The room you're in.
  g.globalAlpha = 0.5;
  g.fillStyle = ink;
  g.font = 'italic 11px sans-serif';
  g.textAlign = 'center';
  g.fillText(roomName(roomNow()), w / 2, w - 30);
  g.globalAlpha = 1;
  // You: a head, nose up.
  g.fillStyle = ink;
  g.beginPath(); g.arc(w / 2, w / 2, 7, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(w / 2 - 4, w / 2 - 5); g.lineTo(w / 2, w / 2 - 13); g.lineTo(w / 2 + 4, w / 2 - 5); g.fill();
  g.font = '11px sans-serif';
  g.textAlign = 'center';
  // Recorded paths: a dotted loop each.
  g.strokeStyle = mod;
  g.setLineDash([3, 4]);
  for (const k of PAN_KEYS) {
    const path = pathOf(k);
    if (!path) continue;
    g.globalAlpha = 0.6;
    g.beginPath();
    for (let i = 0; i <= 48; i++) {
      const q = fieldXY(k, w, pathAt(path.pts, i / 48));
      if (i) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y);
    }
    g.stroke();
  }
  g.setLineDash([]);
  g.globalAlpha = 1;
  for (const k of PAN_KEYS) {
    const { x, y, el } = fieldXY(k, w);
    const heard = k === 'image' ? settings.imgOn : k === 'bass' ? settings.monoOn : k === 'perc' ? settings.drumOn : k === 'break' ? settings.breakOn : true;
    // A cloud: a haze round the dot, as wide as it's diffuse.
    const c = cloudOf(k);
    if (c > 0) {
      g.globalAlpha = (heard ? 0.22 : 0.08) * (0.5 + c / 2);
      g.fillStyle = ink;
      g.beginPath(); g.arc(x, y, 8 + c * 34, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = heard ? 1 : 0.35;
    g.fillStyle = fieldDrag?.k === k ? mod : ink;
    g.beginPath(); g.arc(x, y, 6 + Math.max(0, (el + 40) / 120) * 6, 0, Math.PI * 2); g.fill();
    g.fillText(FIELD_NAMES[k] + (pathOf(k) ? ' ∿' : '') + (settings.mixFollow?.[k] && settings.mixFollow[k] !== 'off' ? ' ♪' : ''), x, y - 13);
  }
  g.globalAlpha = 1;
}
{
  const cv = $('mixer-field');
  const at = (e) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * cv.width, y: ((e.clientY - r.top) / r.height) * cv.height }; };
  cv.addEventListener('pointerdown', (e) => {
    const p = at(e);
    let best = null;
    for (const k of PAN_KEYS) {
      const q = fieldXY(k, cv.width);
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < 22 && (!best || d < best.d)) best = { k, d };
    }
    if (!best) return;
    fieldDrag = { k: best.k, lastF: null, from: livePos(best.k) };
    cv.setPointerCapture(e.pointerId);
    drawField();
  });
  // Double-click a dot: clear its path.
  cv.addEventListener('dblclick', (e) => {
    const p = at(e);
    for (const k of PAN_KEYS) {
      const q = fieldXY(k, cv.width);
      if (Math.hypot(q.x - p.x, q.y - p.y) < 22 && pathOf(k)) {
        settings.mixPos[k] = clampPos(livePos(k));
        delete settings.mixPaths[k];
        applyPans();
        save();
        drawField();
        return;
      }
    }
  });
  cv.addEventListener('pointermove', (e) => {
    if (!fieldDrag) return;
    const p = at(e);
    const w = cv.width;
    const dx = p.x - w / 2;
    const dy = p.y - w / 2;
    const old = posOf(fieldDrag.k);
    const flat = (Math.hypot(dx, dy) / (w / 2 - 16)) * FIELD_MAX;
    // (the dot's distance on the floor; its height is kept)
    const d = flat / Math.max(0.2, Math.cos((old.el * Math.PI) / 180));
    const k = fieldDrag.k;
    const to = clampPos({ az: (Math.atan2(dx, -dy) * 180) / Math.PI, el: (pathOf(k) ? pathAt(pathOf(k).pts, 0) : posOf(k)).el, d });
    if (pathRec && playing && ctx) {
      // Recording: the movement goes into the loop where the clock is.
      const bars = pathOf(k)?.bars || settings.pathBars;
      const f = loopF(bars, ctx.currentTime);
      settings.mixPaths[k] = { bars, pts: recordPoint(pathOf(k)?.pts || [], fieldDrag.lastF, { ...to, f }) };
      fieldDrag.lastF = f;
      setXYZ(rooms[k].panner, toXYZ(to), ctx.currentTime, 0.03);
    } else if (pathOf(k)) {
      // A path: the whole of it moves (turned round you, nearer or further).
      const turn = to.az - fieldDrag.from.az;
      const dk = to.d / Math.max(0.3, fieldDrag.from.d);
      settings.mixPaths[k] = { ...pathOf(k), pts: movePath(pathOf(k).pts, turn, dk) };
      fieldDrag.from = to;
      applyPans();
    } else setPos(k, to);
    drawField();
  });
  const end = () => { if (fieldDrag) { fieldDrag = null; save(); drawField(); renderMixer(); } };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);
}

function buildMixer() {
  const wrap = $('mixer-strips');
  wrap.replaceChildren();
  for (const s of MIX_STRIPS) {
    const strip = document.createElement('div');
    strip.className = `strip${s.sep ? ' sep' : ''}${s.master ? ' master' : ''}${s.fx ? ' fx' : ''}`;
    strip.dataset.key = s.key;
    strip.innerHTML = `
      <div class="strip-name">${s.name}</div>
      <div class="strip-db"></div>
      ${PAN_KEYS.includes(s.key) ? `<input class="strip-pan" type="range" min="-100" max="100" step="1" aria-label="${s.name} pan" title="Pan: where it sits, left to right (double-click: the middle)" /><div class="strip-pan-val"></div><select class="strip-follow" aria-label="${s.name}: what the music moves in 3D" title="Follow (3D): the music moves it. Pitch → height: higher notes higher. Touch → near: harder (velocity, aftertouch) nearer. Chords move it: each chord change swings it somewhere else round you. All three together."></select><input class="strip-cloud" type="range" min="0" max="100" step="1" aria-label="${s.name} cloud" title="Cloud (3D): from a point you can place (0) to a diffuse cloud all round you (100), with more of the room on it. Double-click: a point." /><div class="strip-cloud-val"></div>` : '<div class="strip-pan-gap"></div>'}
      <div class="strip-body">
        <div class="meter"><div class="meter-fill"><div class="meter-grad"></div></div><div class="meter-peak"></div></div>
        <input class="fader" type="range" min="0" max="100" step="1" aria-label="${s.name} fader" />
      </div>
      ${PAN_KEYS.includes(s.key) ? `<select class="strip-lofi" data-lofi="${s.key}" aria-label="${s.name} lo-fi" title="Lo-fi insert: ${s.name} through an old sampler's converter, before its pan, fader and sends: 12-bit (4096 steps) or fewer, and a lower sample rate held without smoothing, so the highs fold back as grit (26 kHz: the classic drum machine; 40 kHz: the classic MPC)."></select>` : ''}
      ${s.on ? `<button class="strip-on" aria-pressed="false" aria-label="Turn ${s.name} on or off">Off</button>` : ''}
      <div class="strip-btns">
        <button class="mute" aria-pressed="false" aria-label="Mute ${s.name}">M</button>
        ${s.solo ? `<button class="solo" aria-pressed="false" aria-label="Solo ${s.name}">S</button>` : ''}
      </div>`;
    const lofiSel = strip.querySelector('.strip-lofi');
    if (lofiSel) {
      fillLofi(lofiSel, s.key);
      lofiSel.addEventListener('change', () => setLofi(s.key, lofiSel.value));
    }
    const cloud = strip.querySelector('.strip-cloud');
    if (cloud) {
      cloud.value = String(settings.mixCloud?.[s.key] || 0);
      cloud.addEventListener('input', () => { settings.mixCloud[s.key] = Number(cloud.value); applyPans(); save(); renderMixer(); drawField(); });
      cloud.addEventListener('dblclick', () => { cloud.value = '0'; cloud.dispatchEvent(new Event('input')); });
    }
    const follow = strip.querySelector('.strip-follow');
    if (follow) {
      for (const [v, label] of Object.entries(FOLLOWS)) follow.add(new Option(label, v));
      follow.value = settings.mixFollow?.[s.key] || 'off';
      follow.addEventListener('change', () => {
        settings.mixFollow[s.key] = follow.value;
        if (follow.value === 'off') delete spaceSwing[s.key];
        applyPans();
        save();
        drawField();
      });
    }
    const pan = strip.querySelector('.strip-pan');
    if (pan) {
      pan.value = String(panSliderValue(s.key));
      pan.addEventListener('input', () => {
        if (settings.space3d) { setPos(s.key, { ...posOf(s.key), el: Number(pan.value) * 0.8 }); drawField(); } else setPan(s.key, Number(pan.value));
        renderPanValue(s.key, strip);
      });
      pan.addEventListener('dblclick', () => { pan.value = '0'; pan.dispatchEvent(new Event('input')); });
    }
    const fader = strip.querySelector('.fader');
    fader.value = String(stripValue(s));
    fader.addEventListener('input', () => { setStripValue(s, Number(fader.value)); renderStripValue(s, strip); });
    fader.addEventListener('dblclick', () => { fader.value = s.master ? '50' : s.key === 'delay' || s.key === 'reverb' ? '100' : '80'; fader.dispatchEvent(new Event('input')); });
    strip.querySelector('.strip-on')?.addEventListener('click', () => { $(s.on).click(); renderMixer(); });
    strip.querySelector('.mute').addEventListener('click', () => { toggleStripMute(s); renderMixer(); });
    strip.querySelector('.solo')?.addEventListener('click', (e) => {
      soloButtons[s.solo]?.dispatchEvent(new MouseEvent('click', { altKey: e.altKey }));
      renderMixer();
    });
    wrap.append(strip);
  }
  renderMixer();
}

function renderStripValue(s, strip) {
  const v = stripValue(s);
  strip.querySelector('.strip-db').textContent = `${v}% · ${levelDb(v)} dB`;
}

function renderMixer() {
  if ($('mixer').hidden) return;
  for (const s of MIX_STRIPS) {
    const strip = $('mixer-strips').querySelector(`.strip[data-key="${s.key}"]`);
    if (!strip) continue;
    const fader = strip.querySelector('.fader');
    if (document.activeElement !== fader) fader.value = String(stripValue(s));
    renderStripValue(s, strip);
    const pan = strip.querySelector('.strip-pan');
    if (pan && document.activeElement !== pan) pan.value = String(panSliderValue(s.key));
    if (pan) pan.title = settings.space3d ? 'Height: how high it sits, below you to above (double-click: level with you)' : 'Pan: where it sits, left to right (double-click: the middle)';
    if (pan) renderPanValue(s.key, strip);
    const follow = strip.querySelector('.strip-follow');
    if (follow) { follow.hidden = !settings.space3d; if (document.activeElement !== follow) follow.value = settings.mixFollow?.[s.key] || 'off'; }
    const cloud = strip.querySelector('.strip-cloud');
    if (cloud) {
      cloud.hidden = !settings.space3d;
      if (document.activeElement !== cloud) cloud.value = String(settings.mixCloud?.[s.key] || 0);
      const cv = strip.querySelector('.strip-cloud-val');
      cv.hidden = !settings.space3d;
      const c = settings.mixCloud?.[s.key] || 0;
      cv.textContent = c ? `cloud ${c}%` : 'point';
    }
    const muted = stripMuted(s);
    strip.querySelector('.mute').setAttribute('aria-pressed', String(muted));
    strip.classList.toggle('muted', muted);
    const onBtn = strip.querySelector('.strip-on');
    if (onBtn) {
      const on = $(s.on).getAttribute('aria-pressed') === 'true';
      onBtn.setAttribute('aria-pressed', String(on));
      onBtn.textContent = on ? 'On' : 'Off';
      strip.classList.toggle('off', !on);
    }
    const solo = strip.querySelector('.solo');
    if (solo) solo.setAttribute('aria-pressed', String(soloed.has(s.solo)));
    strip.classList.toggle('silenced', !!s.solo && (!sectionHeard(s.solo) || arrMuted.has(s.solo)));
  }
}

/** A strip's meter parts, looked up once per build of the console. */
let meterCache = new Map();
function meterEls(key) {
  let ui = meterCache.get(key);
  if (ui && ui.meter.isConnected) return ui;
  const strip = $('mixer-strips').querySelector(`.strip[data-key="${key}"]`);
  if (!strip) return null;
  const meter = strip.querySelector('.meter');
  ui = { meter, fill: meter.querySelector('.meter-fill'), grad: meter.querySelector('.meter-grad'), peak: meter.querySelector('.meter-peak'), fillAt: -1, holdAt: -1, hot: false };
  meterCache.set(key, ui);
  return ui;
}

/** Meters: a peak level per strip, read from an analyser on its output. */
let meterAt = 0;
function meterLoop() {
  if ($('mixer').hidden) { mixRaf = 0; return; }
  // Steadier playback: meters at about 15 frames a second.
  if ((settings.stableMode || printing) && performance.now() - meterAt < 66) { mixRaf = requestAnimationFrame(meterLoop); return; }
  meterAt = performance.now();
  // 4D: the Field shows where everything is now, as it moves.
  if (settings.space3d && playing) drawField();
  for (const s of MIX_STRIPS) {
    let m = mixMeters.get(s.key);
    const node = ctx ? s.node() : null;
    if (!m && node) {
      const an = ctx.createAnalyser();
      an.fftSize = 1024;
      node.connect(an);
      m = { an, data: new Float32Array(1024), peak: 0, hold: 0, holdT: 0 };
      mixMeters.set(s.key, m);
    }
    const ui = meterEls(s.key);
    if (!ui) continue;
    let level = 0;
    if (m) {
      m.an.getFloatTimeDomainData(m.data);
      for (const x of m.data) level = Math.max(level, Math.abs(x));
    }
    // Fast attack, slow fall; a peak marker that holds for a moment.
    m && (m.peak = Math.max(level, m.peak * 0.9));
    const peak = m ? m.peak : 0;
    if (m && level >= m.hold) { m.hold = level; m.holdT = performance.now(); } else if (m && performance.now() - m.holdT > 1200) m.hold *= 0.95;
    const toPos = (x) => Math.max(0, Math.min(1, (20 * Math.log10(Math.max(x, 1e-6)) + 60) / 60)); // −60…0 dB
    // Transforms only, and only when the drawn position moves (in steps of 0.2%).
    const fill = Math.round(toPos(peak) * 500) / 5;
    const hold = Math.round(toPos(m ? m.hold : 0) * 500) / 5;
    if (fill !== ui.fillAt) {
      ui.fillAt = fill;
      ui.fill.style.transform = `translateY(${100 - fill}%)`;
      ui.grad.style.transform = `translateY(${fill - 100}%)`;
    }
    if (hold !== ui.holdAt) {
      ui.holdAt = hold;
      ui.peak.style.transform = `translateY(calc(${-hold}% + ${hold * 0.02}px))`;
    }
    const hot = peak > 0.89;
    if (hot !== ui.hot) { ui.hot = hot; ui.meter.classList.toggle('hot', hot); }
  }
  mixRaf = requestAnimationFrame(meterLoop);
}

// ---- Auto-balance: listen to every instrument strip for a few seconds while it plays, and set
// the faders so they sit at about the same loudness. Only the moments a strip is sounding
// count (so a sparse part, or one Arr has out for a while, isn't pushed up for its rests).
// The level they're brought to: the middle of how loud they are now (so the mix stays about as
// loud as it was), kept between −30 and −20 dB while sounding.
const BALANCE_SECONDS = 4;
let balancing = null;
function balanceStatus(text) { $('mixer-balance-status').textContent = text; }
function autoBalance() {
  if (balancing) return;
  ensureAudio();
  if (!playing) { balanceStatus('Press Play (and hold some keys) first: it listens while things play.'); return; }
  const strips = MIX_STRIPS.filter((s) => !s.fx && !s.master && s.node());
  const taps = strips.map((s) => {
    const an = ctx.createAnalyser();
    an.fftSize = 2048;
    s.node().connect(an);
    return { s, an, data: new Float32Array(2048), sum: 0, n: 0 };
  });
  const until = performance.now() + BALANCE_SECONDS * 1000;
  balanceStatus('Listening…');
  $('mixer-balance').disabled = true;
  balancing = setInterval(() => {
    for (const t of taps) {
      t.an.getFloatTimeDomainData(t.data);
      let e = 0;
      for (const x of t.data) e += x * x;
      e /= t.data.length;
      if (e > 1e-5) { t.sum += e; t.n++; } // sounding (above −50 dB): counts
    }
    if (performance.now() < until) return;
    clearInterval(balancing);
    balancing = null;
    $('mixer-balance').disabled = false;
    const moved = [];
    const maxed = [];
    for (const t of taps) { try { t.s.node().disconnect(t.an); } catch { /* gone */ } }
    // Silent ones (off, muted, or nothing playing on them) are left as they are.
    const heard = taps.filter((t) => t.n >= 5 && stripValue(t.s) > 0).map((t) => ({ ...t, db: 10 * Math.log10(t.sum / t.n) }));
    const sorted = heard.map((t) => t.db).sort((x, y) => x - y);
    const median = sorted.length ? sorted[Math.floor(sorted.length / 2)] : -24;
    const target = Math.min(-20, Math.max(-30, median));
    // What to raise when a synth is still quiet at full: what plays on it.
    const raiseFor = (s) => {
      const m = Number(s.key.slice(1));
      if (!s.key.startsWith('s') || !m) return 'its own Level';
      const who = [];
      if (chordSyns().includes(m)) who.push('Chord Rhythm');
      if (arpSyns().includes(m)) who.push('Arpeggiator');
      if (settings.line2Synth === m) who.push('Arp line 2');
      return who.length ? `the ${who.join(' / ')} Level` : 'the Level of what plays on it';
    };
    for (const t of heard) {
      const now = stripValue(t.s);
      let next = Math.round(now * Math.pow(10, (target - t.db) / 20));
      if (next > 100) { maxed.push(`${t.s.name} (raise ${raiseFor(t.s)})`); next = 100; }
      next = Math.max(3, next);
      if (next !== now) { setStripValue(t.s, next); moved.push(`${t.s.name} ${now}→${next}`); }
    }
    renderMixer();
    balanceStatus(!heard.length ? 'Nothing was playing to balance: play the parts you want balanced, then try again.'
      : `${moved.length ? `Balanced: ${moved.join(', ')}` : 'Already balanced'}${maxed.length ? `. Still quiet at full: ${maxed.join('; ')}` : ''}.`);
  }, 50);
}
$('mixer-balance').addEventListener('click', autoBalance);

function openMixer(open) {
  $('mixer').hidden = !open;
  $('mixer-btn').setAttribute('aria-pressed', String(open));
  if (open) {
    buildMixer();
    render3d();
    if (!mixRaf) mixRaf = requestAnimationFrame(meterLoop);
  }
}
$('mixer-btn').addEventListener('click', () => openMixer($('mixer').hidden));
$('mixer-close').addEventListener('click', () => openMixer(false));
$('mixer').addEventListener('pointerdown', (e) => { if (e.target === $('mixer')) openMixer(false); });
window.addEventListener('keydown', (e) => { if (!$('mixer').hidden && e.key === 'Escape') openMixer(false); });
// Keep the console in step with changes made elsewhere (the windows, MIDI, scenes, Arr).
document.addEventListener('input', (e) => { if (!$('mixer').hidden && !e.target.closest?.('#mixer')) renderMixer(); }, true);
document.addEventListener('click', (e) => { if (!$('mixer').hidden && !e.target.closest?.('#mixer')) requestAnimationFrame(renderMixer); }, true);
onRecall(() => { if (!settings.mixMute || typeof settings.mixMute !== 'object') settings.mixMute = {}; applySolo(); renderMixer(); });

// ---------------------------------------------------------------- boot
buildSteps();
renderLengthButtons();
renderOsc2(); // also renders the steps
onRecall(() => {
  if (recallSkips(/^(length|steps|osc2|wave$|cutoff$|latch$)/)) return; // (Worlds: the faders follow in worldApply)
  renderLengthButtons();
  renderOsc2();
  if (synth) { synth.wave = settings.wave; synth.cutoff = settings.cutoff; }
  applyFaders();
  renderKeyState();
});
buildChordPads();
buildKeyboard();
renderLearn(); // mark mapped controls built during boot (the sequencer steps)
renderSynthUsers();
requestAnimationFrame(frame);

// ---------------------------------------------------------------- Read me
// The manual (README.md) on the page: contents down the side, and Find.
let readmeHtml = null;
async function openReadme(at = null) {
  const dlg = $('readme');
  if (!dlg.open) dlg.showModal();
  if (readmeHtml === null) {
    try {
      const res = await fetch('README.md', { cache: 'no-cache' });
      if (!res.ok) throw new Error(res.status);
      const { html, headings } = renderMarkdown(await res.text());
      readmeHtml = html;
      $('readme-toc').replaceChildren(...headings.filter((h) => h.level > 1 && h.level < 4).map((h) => {
        const a = document.createElement('a');
        a.href = `#${h.id}`;
        a.textContent = h.text;
        a.className = `toc-${h.level}`;
        a.addEventListener('click', (e) => { e.preventDefault(); document.getElementById(h.id)?.scrollIntoView({ block: 'start' }); });
        return a;
      }));
    } catch {
      $('readme-body').textContent = 'The manual couldn\'t be loaded just now.';
      return;
    }
    $('readme-body').innerHTML = readmeHtml;
  }
  if (at) document.getElementById(at)?.scrollIntoView({ block: 'start' });
  $('readme-find').focus();
}
let readmeMarks = [];
let readmeAt = -1;
let readmeTimer = 0;
function readmeFind() {
  if (readmeHtml === null) return;
  const q = $('readme-find').value.trim().toLowerCase();
  const body = $('readme-body');
  body.innerHTML = readmeHtml;
  readmeMarks = [];
  readmeAt = -1;
  if (q.length < 2) { $('readme-count').textContent = ''; return; }
  const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const text = node.nodeValue;
    const low = text.toLowerCase();
    let i = low.indexOf(q);
    if (i < 0) continue;
    const frag = document.createDocumentFragment();
    let from = 0;
    while (i >= 0) {
      frag.append(text.slice(from, i));
      const mark = document.createElement('mark');
      mark.textContent = text.slice(i, i + q.length);
      frag.append(mark);
      readmeMarks.push(mark);
      from = i + q.length;
      i = low.indexOf(q, from);
    }
    frag.append(text.slice(from));
    node.replaceWith(frag);
  }
  readmeNext();
}
function readmeNext(back = false) {
  if (!readmeMarks.length) { $('readme-count').textContent = $('readme-find').value.trim().length > 1 ? 'Not found' : ''; return; }
  readmeMarks[readmeAt]?.classList.remove('here');
  readmeAt = (readmeAt + (back ? -1 : 1) + readmeMarks.length) % readmeMarks.length;
  const m = readmeMarks[readmeAt];
  m.classList.add('here');
  m.scrollIntoView({ block: 'center' });
  $('readme-count').textContent = `${readmeAt + 1} of ${readmeMarks.length}`;
}
$('readme-open').addEventListener('click', () => openReadme());
$('readme-close').addEventListener('click', () => $('readme').close());
$('readme').addEventListener('click', (e) => { if (e.target === $('readme')) $('readme').close(); }); // (outside it)
$('readme-find').addEventListener('input', () => { clearTimeout(readmeTimer); readmeTimer = setTimeout(readmeFind, 200); });
$('readme-find').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  clearTimeout(readmeTimer);
  if (readmeAt < 0) readmeFind(); else readmeNext(e.shiftKey);
});

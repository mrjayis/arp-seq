// Synth modules: five general synths (Synth 1–5), each with the same engines. Whatever plays
// notes (the arpeggiator's two lines, the chord rhythm, the Score player, the Harmony mouse, the
// Image synth's notes, sung lines, MIDI in) picks the synth it plays on, and each synth has its own
// mixer channel and effect sends. This file holds the controls each engine has (the panels are
// built from it) and turns older settings (arp voice 1 and 2, the chord synth's sound) into them.
// Pure (unit-tested); the sound and the panels are in app.js.

import { WEST_MODS } from './synth.js?v=541';
import { PRODIGY_WAVES, prodigyDefaults } from './prodigy.js?v=541';
import { obDefaults, cutoffFromWarmth } from './obsynth.js?v=541';
import { MS20_WAVES, MS20_FILTERS, ms20Defaults } from './ms20.js?v=541';

export const SYNTHS = [1, 2, 3, 4, 5];
export const ENGINES = {
  west: 'West-coast', analog: 'Analog poly', ob: 'OB Brass', ep: 'FM E.Piano', fmpad: 'FM Pad', organ: '90s House organ', bass: 'Upright bass', prodigy: 'Prodigy (Moog-style)', ms20: 'MS-20 (lead)',
};
/**
 * Each engine's trim (dB), so they all play about as loud at the same Level: measured at their
 * starting settings (an arp-style line, and a held chord for the chord engines) and brought to
 * about −18 dB. Without it, the Upright bass came out some 13 dB louder than the West-coast.
 */
export const ENGINE_TRIM_DB = { west: 7, analog: -2, ob: 2.5, ep: -1, fmpad: -2.5, organ: 0, bass: -5.5, prodigy: -0.5, ms20: 2 };
export const engineTrim = (engine) => Math.pow(10, (ENGINE_TRIM_DB[engine] ?? 0) / 20);

/** Engines that hold a chord: a pad and live MIDI hold their notes on them. */
export const POLY_ENGINES = new Set(['analog', 'ob', 'ep', 'fmpad', 'organ']);
/** Which control group each engine shows. */
export const ENGINE_GROUP = { west: 'west', analog: 'analog', ob: 'ob', ep: 'fm', fmpad: 'fm', organ: 'fm', bass: 'bass', prodigy: 'prodigy', ms20: 'ms20' };

export const synKey = (m, k) => `s${m}${k}`;

/**
 * What each control shapes, for colour coding: 'amp' (the loudness envelope), 'filter' (the
 * filter itself) or 'fenv' (the filter's envelope). Others: none.
 */
export const CONTROL_ROLE = {
  ...Object.fromEntries(['Attack', 'Release', 'AAttack', 'ADecay', 'ASustain', 'ARelease', 'FmDecay', 'ObAttack', 'ObDecay', 'ObSustain', 'ObRelease', 'BassDecay', 'OrgAttack', 'OrgDecay', 'OrgSustain', 'OrgRelease',
    'ProdDecay', 'ProdSustain', 'ProdRelease', 'MsAttack', 'MsDecay', 'MsSustain', 'MsRelease'].map((k) => [k, 'amp'])),
  ...Object.fromEntries(['Cutoff', 'Res', 'Lpg', 'ACutoff', 'ARes', 'ObPoles', 'ObCutoff', 'ObRes', 'ObTrack', 'ProdCutoff', 'ProdEmphasis',
    'MsFilter', 'MsHp', 'MsHpPeak', 'MsLp', 'MsLpPeak', 'MsDrive'].map((k) => [k, 'filter'])),
  ...Object.fromEntries(['AEnv', 'AFAttack', 'AFDecay', 'AFSustain', 'AFRelease', 'ObBrass', 'ObSwell', 'ObFDecay', 'ObFSustain',
    'ProdContour', 'ProdAttack', 'ProdFDecay', 'ProdFSustain', 'MsEnv'].map((k) => [k, 'fenv'])),
};
/** A row's colour, when all of it is one thing (its label shows it). */
export const ROW_ROLE = { 'west-env': 'amp', 'analog-amp': 'amp', 'analog-fenv': 'fenv', 'ob-filter': 'filter', 'prod-filter': 'filter', 'prod-amp': 'amp', 'ms-filter': 'filter', 'ms-eg': 'amp' };

const WAVES = [['sawtooth', 'Saw'], ['square', 'Square'], ['triangle', 'Triangle'], ['spike', 'Spike'], ['sine', 'Sine']];
const LPG = [['combo', 'Combo'], ['lp', 'LP'], ['vca', 'VCA']];
const cap = (s) => s[0].toUpperCase() + s.slice(1);

/**
 * The controls, by row. Each: k (the setting after "s<n>"), label, kind (select / range / log /
 * check), and its range and format (fmt: pct, ct, hz, ms, res, shape, blend, mix, st, plain).
 * `only`: shown just for these engines (within the group).
 */
export const SYN_ROWS = [
  {
    id: 'poly-oct', group: 'all', label: 'Octave', only: ['analog', 'ob', 'ep', 'fmpad', 'organ'], title: 'Move everything this synth plays up or down by octaves', controls: [
      { k: 'PolyOct', label: 'Octave', kind: 'select', options: [['-2', '−2'], ['-1', '−1'], ['0', '0'], ['1', '+1'], ['2', '+2']], only: ['analog', 'ob', 'ep', 'fmpad', 'organ'], title: 'The octave switch: every note this synth plays (the arp, the chords, Pad mode, live MIDI) moves by this many octaves' },
    ],
  },
  {
    id: 'west', group: 'west', label: '', controls: [
      { k: 'Wave', label: 'Wave', kind: 'select', options: WAVES },
      { k: 'Shape', label: 'Shape', kind: 'range', min: 0, max: 100, fmt: 'shape', title: 'Sine (left) to the selected wave (right)' },
      { k: 'Timbre', label: 'Timbre', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'Wavefolding of the sine core, by the Buchla\'s five folding stages' },
      { k: 'TimbreEnv', label: 'Timbre env', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'Each strike pushes the Timbre up by this much and lets it fall back with the gate (harder notes further), as an Easel\'s envelope patched to its timbre' },
      { k: 'Lpg', label: 'Gate', kind: 'select', options: LPG, title: 'Combo: filter + loudness, struck · LP: filter only, notes last their gate · VCA: loudness only, struck' },
      { k: 'Cutoff', label: 'Cutoff', kind: 'log', fmt: 'hz' },
      { k: 'Res', label: 'Resonance', kind: 'range', min: -10, max: 12, step: 0.1, fmt: 'res', title: 'The filter\'s peak at the cutoff, in dB: about −3 dB is flat (no resonance), lower is softer still' },
    ],
  },
  {
    id: 'west-env', group: 'west', label: 'Envelope', controls: [
      { k: 'Attack', label: 'Attack', kind: 'log', min: 2, max: 2000, fmt: 'ms', title: 'How quickly each note fades in' },
      { k: 'Release', label: 'Release', kind: 'log', min: 10, max: 4000, fmt: 'ms', title: 'Extra tail on each note' },
      { k: 'Detune', label: 'Detune', kind: 'range', min: -50, max: 50, fmt: 'ct' },
    ],
  },
  {
    id: 'west-mod', group: 'west', label: 'Mod osc', title: 'The Easel\'s second oscillator, modulating the first: bells, clangs and growls. (With Arp line 2\'s Mod on, line 2 is the modulator for the arp instead.)', controls: [
      { k: 'ModType', label: 'Type', kind: 'select', options: Object.entries(WEST_MODS), title: 'AM: its loudness wobbles · FM: its pitch, for growls and clangs · Ring: balanced modulation, only the sums and differences, hollow and bell-like' },
      { k: 'ModWave', label: 'Wave', kind: 'select', options: [['triangle', 'Triangle'], ['square', 'Square'], ['sawtooth', 'Saw'], ['sine', 'Sine']] },
      { k: 'ModFollow', label: 'Follows keys', kind: 'check', title: 'On: its pitch moves with each note, so the tone stays the same. Off: it stays put, so every note rings differently (as an Easel off its keyboard tracking).' },
      { k: 'ModTune', label: 'Tune', kind: 'range', min: -48, max: 48, step: 0.1, fmt: 'semis', title: 'Its pitch, in semitones from the note (or, not following the keys, from C3; far down it\'s a slow wobble)' },
      { k: 'ModDepth', label: 'Depth', kind: 'range', min: 0, max: 100, fmt: 'pct' },
    ],
  },
  {
    id: 'west-out', group: 'west', label: 'Output', controls: [
      { k: 'Spring', label: 'Spring reverb', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'The Easel\'s own spring reverb: dark, wobbly and splashy, apart from the Reverb send' },
    ],
  },
  {
    id: 'analog', group: 'analog', label: '', controls: [
      { k: 'AWave1', label: 'Wave 1', kind: 'select', options: WAVES.filter(([w]) => w !== 'spike') },
      { k: 'AWave2', label: 'Wave 2', kind: 'select', options: WAVES.filter(([w]) => w !== 'spike') },
      { k: 'ABlend', label: 'Blend', kind: 'range', min: 0, max: 100, fmt: 'blend', title: 'Wave 1 (left) to Wave 2 (right)' },
      { k: 'ADetune', label: 'Detune 2', kind: 'range', min: -50, max: 50, fmt: 'ct' },
      { k: 'ACutoff', label: 'Cutoff', kind: 'log', fmt: 'hz' },
      { k: 'ARes', label: 'Resonance', kind: 'range', min: -10, max: 15, step: 0.1, fmt: 'res', title: 'The filter\'s peak at the cutoff, in dB: about −3 dB is flat (no resonance), lower is softer still' },
    ],
  },
  {
    id: 'analog-amp', group: 'analog', label: 'Amp', title: 'The loudness envelope of each note (in the chords\' Pad mode the pad\'s own Attack and Release take over)', controls: [
      { k: 'AAttack', label: 'Attack', kind: 'log', min: 1, max: 5000, fmt: 'ms' },
      { k: 'ADecay', label: 'Decay', kind: 'log', min: 10, max: 8000, fmt: 'ms' },
      { k: 'ASustain', label: 'Sustain', kind: 'range', min: 0, max: 100, fmt: 'pct' },
      { k: 'ARelease', label: 'Release', kind: 'log', min: 10, max: 8000, fmt: 'ms' },
    ],
  },
  {
    id: 'analog-fenv', group: 'analog', label: 'Filter env', title: 'The filter\'s own envelope: from the Cutoff up by Env, then down to its Sustain', controls: [
      { k: 'AEnv', label: 'Env', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'How far the envelope opens the filter above the Cutoff (up to 6 octaves; harder notes further). 0: the filter stays at the Cutoff.' },
      { k: 'AFAttack', label: 'Attack', kind: 'log', min: 1, max: 5000, fmt: 'ms' },
      { k: 'AFDecay', label: 'Decay', kind: 'log', min: 10, max: 8000, fmt: 'ms' },
      { k: 'AFSustain', label: 'Sustain', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'Where the filter settles while a note is held: 0 back at the Cutoff, 100% at the top of the envelope' },
      { k: 'AFRelease', label: 'Release', kind: 'log', min: 10, max: 8000, fmt: 'ms' },
    ],
  },
  {
    id: 'analog-pwm', group: 'analog', label: 'PWM', title: 'Pulse-width modulation: shapes Square waves only', controls: [
      { k: 'AWidth', label: 'Width', kind: 'range', min: 5, max: 95, fmt: 'pct', title: 'Pulse width of the Square wave(s)' },
      { k: 'APwm', label: 'Depth', kind: 'range', min: 0, max: 100, fmt: 'pct' },
      { k: 'APwmRate', label: 'Rate', kind: 'range', min: 0.05, max: 8, step: 0.05, fmt: 'hz2' },
    ],
  },  {
    id: 'analog-at', group: 'analog', label: 'Aftertouch', title: 'Polyphonic aftertouch: pressing into a held key moves that note alone (on this synth\'s MIDI channel, or the Arp channel\'s keys for the arp and chords); a keyboard sending only channel pressure moves every held note', controls: [
      { k: 'AAtFilter', label: 'Filter', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'How far pressing in opens the note\'s filter (up to 2 octaves): brighter as you lean in' },
      { k: 'AAtVib', label: 'Vibrato', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'How much vibrato pressing in adds to the note (up to 40 cents)' },
      { k: 'AAtLevel', label: 'Level', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'How much louder pressing in makes the note (at 100%, twice as loud, +6 dB, pressed right in): with Velocity low, aftertouch is the dynamics' },
    ],
  },

  {
    id: 'fm', group: 'fm', label: 'FM', controls: [
      { k: 'FmBright', label: 'Brightness', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'Modulation index: how much the modulators colour the sound (DX7 operator levels)' },
      { k: 'FmBell', label: 'Tine', kind: 'range', min: 0, max: 100, fmt: 'pct', only: ['ep'], title: 'The 14:1 tine operator: the metallic "ding" at the start of each note' },
      { k: 'FmDecay', label: 'Decay', kind: 'log', min: 200, max: 10000, fmt: 'ms', only: ['ep'], title: 'How long a middle-C note rings (lower notes ring longer, higher shorter)' },
      { k: 'OrgBite', label: 'Bite', kind: 'range', min: 0, max: 100, fmt: 'pct', only: ['organ'], title: 'The punch at the start of each note: the 2nd and 3rd harmonics and the level jump, then settle within a fifth of a second (the stab of a house organ riff). 0: a plain, steady organ.' },
      { k: 'OrgClick', label: 'Click', kind: 'range', min: 0, max: 100, fmt: 'pct', only: ['organ'], title: 'The key click at the very start of each note' },
      { k: 'OrgAttack', label: 'Attack', kind: 'log', min: 1, max: 3000, fmt: 'ms', only: ['organ'], title: 'How quickly each note comes in: straight in (a few ms) for stabs, slower for a swell' },
      { k: 'OrgDecay', label: 'Decay', kind: 'log', min: 20, max: 8000, fmt: 'ms', only: ['organ'], title: 'How long the note takes to fall from the top of its Attack to the Sustain' },
      { k: 'OrgSustain', label: 'Sustain', kind: 'range', min: 0, max: 100, fmt: 'pct', only: ['organ'], title: 'How loud a held note stays (with Bite, a little lower still: the punch settles). 100%: an organ\'s steady hold; 0: a note that dies away while held, a plucky stab' },
      { k: 'OrgRelease', label: 'Release', kind: 'log', min: 10, max: 5000, fmt: 'ms', only: ['organ'], title: 'How long each note fades after it\'s let go: short keeps stabs tight, long lets them ring into the space' },
    ],
  },  {
    id: 'fm-at', group: 'fm', label: 'Aftertouch', only: ['fmpad'], title: 'Polyphonic aftertouch: pressing into a held key moves that note alone (on this synth\'s MIDI channel, or the Arp channel\'s keys for the arp and chords); a keyboard sending only channel pressure moves every held note', controls: [
      { k: 'FmAtBright', label: 'Brightness', kind: 'range', min: 0, max: 100, fmt: 'pct', only: ['fmpad'], title: 'How much pressing in deepens the note\'s modulation (up to 4 times as much at 100%): glassier and brighter as you lean in' },
      { k: 'FmAtVib', label: 'Vibrato', kind: 'range', min: 0, max: 100, fmt: 'pct', only: ['fmpad'], title: 'How much vibrato pressing in adds to the note, on top of its own (up to 40 cents)' },
      { k: 'FmAtLevel', label: 'Level', kind: 'range', min: 0, max: 100, fmt: 'pct', only: ['fmpad'], title: 'How much louder pressing in makes the note (at 100%, twice as loud, +6 dB, pressed right in): with Velocity low, aftertouch is the dynamics' },
    ],
  },

  {
    id: 'ob', group: 'ob', label: 'OB', controls: [
      { k: 'ObAttack', label: 'Attack', kind: 'log', min: 2, max: 3000, fmt: 'ms', title: 'How quickly each note\'s loudness rises: short for a stab, long for a slow swell in (the filter has its own Attack, in the Filter row)' },
      { k: 'ObDecay', label: 'Decay', kind: 'log', min: 20, max: 8000, fmt: 'ms', title: 'How long each note\'s loudness takes to fall from the top of its Attack to the Sustain' },
      { k: 'ObSustain', label: 'Sustain', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'How loud a held note stays: 100% holds (the brass), lower lets it fall away over the Decay, 0 a note that dies out while held' },
      { k: 'ObRelease', label: 'Release', kind: 'log', min: 10, max: 3000, fmt: 'ms', title: 'How long each note fades (and the filter closes) after its gate' },
      { k: 'ObDetune', label: 'Detune', kind: 'range', min: 0, max: 25, fmt: 'ct', title: 'The two sawtooths\' detuning, the thickness (Just tuning turns it off)' },
      { k: 'ObPan', label: 'Voice pan', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'The OB-8\'s pan knob on each of its eight voices: the voices are taken in turn, each panned to its own place from hard left to hard right, so a chord spreads across the stereo field and a line moves about in it. 0 puts every voice in the middle, 100% the full spread.' },
    ],
  },
  {
    id: 'ob-filter', group: 'ob', label: 'Filter', title: 'The OB-8\'s filter: 2-pole or 4-pole, with its own envelope', controls: [
      { k: 'ObPoles', label: 'Slope', kind: 'select', options: [['2', '12 dB (2-pole)'], ['4', '24 dB (4-pole)']], title: '2-pole: the open, brassy OB sound, a gentle resonance. 4-pole: rounder and darker, with a sharper resonant peak (the OB-8\'s switch).' },
      { k: 'ObCutoff', label: 'Cutoff', kind: 'log', min: 40, max: 8000, fmt: 'hz', title: 'Where the filter rests, at middle C (Key track moves it with the note)' },
      { k: 'ObRes', label: 'Resonance', kind: 'range', min: 0, max: 100, fmt: 'pct' },
      { k: 'ObBrass', label: 'Env', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'How far the envelope opens the filter on each note: mellow to a bright brass blat (up to 5 octaves). Harder notes open further.' },
      { k: 'ObTrack', label: 'Key track', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'How far the cutoff follows the keyboard: 0 the same for every note, 100% an octave per octave' },
      { k: 'ObSwell', label: 'Attack', kind: 'log', min: 2, max: 3000, fmt: 'ms', title: 'The filter\'s attack (its swell): how long the envelope takes to open the filter to the top, the brass "blat". Long with a short amp Attack: the note speaks at once and brightens as it goes.' },
      { k: 'ObFDecay', label: 'Decay', kind: 'log', min: 30, max: 4000, fmt: 'ms', title: 'How long the filter takes to fall from the swell to its Sustain' },
      { k: 'ObFSustain', label: 'Sustain', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'Where the filter settles while a note is held, between the Cutoff and the swell\'s top' },
    ],
  },
  {
    id: 'ob-at', group: 'ob', label: 'Aftertouch', title: 'Polyphonic aftertouch: pressing into a held key moves that note alone (on this synth\'s MIDI channel, or the Arp channel\'s keys for the arp and chords); a keyboard sending only channel pressure moves every held note', controls: [
      { k: 'ObAtFilter', label: 'Filter', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'How far pressing in opens the note\'s filter (up to 2 octaves): the brass brightens as you lean in' },
      { k: 'ObAtVib', label: 'Vibrato', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'How much vibrato pressing in adds to the note, on top of its own (up to 40 cents)' },
      { k: 'ObAtLevel', label: 'Level', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'How much louder pressing in makes the note (at 100%, twice as loud, +6 dB, pressed right in): with Velocity low, aftertouch is the dynamics' },
    ],
  },
  {
    id: 'bass', group: 'bass', label: 'Bass', controls: [
      { k: 'BassTone', label: 'Tone', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'Dark and thumpy (left) to bright and twangy (right). Aftertouch brightens it too.' },
      { k: 'BassDecay', label: 'Decay', kind: 'log', min: 300, max: 6000, fmt: 'ms', title: 'How long a low E rings when left alone (higher notes ring a little shorter)' },
    ],
  },
  {
    id: 'prod-osc', group: 'prodigy', label: 'Oscillators', title: 'Two oscillators, as on a Moog Prodigy', controls: [
      { k: 'ProdWave1', label: 'Osc 1', kind: 'select', options: PRODIGY_WAVES },
      { k: 'ProdWave2', label: 'Osc 2', kind: 'select', options: PRODIGY_WAVES },
      { k: 'ProdInterval', label: 'Interval', kind: 'select', options: Array.from({ length: 37 }, (_, i) => i - 12).map((n) => [String(n), `${n > 0 ? '+' : ''}${n}${n === 7 ? ' (5th)' : n === 12 ? ' (octave)' : n === 0 ? ' (unison)' : ''}`]), title: 'Osc 2\'s interval from Osc 1, in semitones (with Sync: its harmonic colour, not a second pitch)' },
      { k: 'ProdFine', label: 'Fine', kind: 'range', min: -50, max: 50, fmt: 'ct' },
      { k: 'ProdMix', label: 'Mix', kind: 'range', min: 0, max: 100, fmt: 'mix', title: 'Osc 1 (left) to Osc 2 (right)' },
      { k: 'ProdSync', label: 'Sync', kind: 'check', title: 'Hard sync: Osc 2 restarts with every cycle of Osc 1, a bright, tearing tone colour' },
      { k: 'ProdSweep', label: 'Sync sweep', kind: 'range', min: 0, max: 100, fmt: 'st', title: 'With Sync: the filter contour sweeps Osc 2 up by this much as each note starts' },
      { k: 'ProdGlide', label: 'Glide', kind: 'range', min: 0, max: 500, fmt: 'glide', title: 'Slide from note to note (when they overlap)' },
    ],
  },
  {
    id: 'prod-filter', group: 'prodigy', label: 'Filter', title: 'A 24 dB low-pass, as the Moog ladder, with its own contour', controls: [
      { k: 'ProdCutoff', label: 'Cutoff', kind: 'log', min: 40, max: 8000, fmt: 'hz' },
      { k: 'ProdEmphasis', label: 'Emphasis', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'Resonance' },
      { k: 'ProdContour', label: 'Contour', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'How far the contour opens the filter (velocity adds to it)' },
      { k: 'ProdAttack', label: 'Attack', kind: 'log', min: 1, max: 2000, fmt: 'ms' },
      { k: 'ProdFDecay', label: 'Decay', kind: 'log', min: 10, max: 4000, fmt: 'ms' },
      { k: 'ProdFSustain', label: 'Sustain', kind: 'range', min: 0, max: 100, fmt: 'pct' },
    ],
  },
  {
    id: 'prod-amp', group: 'prodigy', label: 'Loudness', controls: [
      { k: 'ProdDecay', label: 'Decay', kind: 'log', min: 10, max: 4000, fmt: 'ms' },
      { k: 'ProdSustain', label: 'Sustain', kind: 'range', min: 0, max: 100, fmt: 'pct' },
      { k: 'ProdRelease', label: 'Release', kind: 'log', min: 5, max: 3000, fmt: 'ms' },
    ],
  },
  {
    id: 'ms-vco', group: 'ms20', label: 'VCO', title: 'Two oscillators, as on the MS-20', controls: [
      { k: 'MsWave1', label: 'VCO 1', kind: 'select', options: MS20_WAVES },
      { k: 'MsWave2', label: 'VCO 2', kind: 'select', options: MS20_WAVES },
      { k: 'MsInterval', label: 'Interval', kind: 'select', options: Array.from({ length: 25 }, (_, i) => i - 12).map((n) => [String(n), `${n > 0 ? '+' : ''}${n}${n === 7 ? ' (5th)' : n === 12 ? ' (octave)' : n === -12 ? ' (octave down)' : n === 0 ? ' (unison)' : ''}`]), title: 'VCO 2 from VCO 1, in semitones' },
      { k: 'MsFine', label: 'Fine', kind: 'range', min: -50, max: 50, fmt: 'ct', title: 'VCO 2 detuned against VCO 1, for a thicker, beating lead' },
      { k: 'MsMix', label: 'Mix', kind: 'range', min: 0, max: 100, fmt: 'mix', title: 'VCO 1 (left) to VCO 2 (right)' },
      { k: 'MsRing', label: 'Ring', kind: 'check', title: 'Ring modulation: VCO 2 multiplied by VCO 1 in VCO 2\'s place, a metallic, bell-like clang (try Interval at odd values)' },
      { k: 'MsGlide', label: 'Glide', kind: 'range', min: 0, max: 1000, fmt: 'glide', title: 'Portamento: how long each note slides from the last. Notes played legato also carry on without restarting the EG.' },
    ],
  },
  {
    id: 'ms-filter', group: 'ms20', label: 'Filters', title: 'The MS-20\'s high-pass and low-pass in series, each with its own Peak', controls: [
      { k: 'MsFilter', label: 'Type', kind: 'select', options: MS20_FILTERS, title: 'The MS-20\'s filter revision: the early Korg-35 (aggressive, screaming, its peak driving itself into grit) or the later OTA filter (smoother and cleaner, a more controlled peak, less grit)' },
      { k: 'MsHp', label: 'HP cutoff', kind: 'log', min: 20, max: 4000, fmt: 'hz', title: 'The high-pass: thins the bottom out (turn up with Peak for a nasal, honking lead)' },
      { k: 'MsHpPeak', label: 'HP peak', kind: 'range', min: 0, max: 100, fmt: 'pct' },
      { k: 'MsLp', label: 'LP cutoff', kind: 'log', min: 60, max: 12000, fmt: 'hz', title: 'The low-pass: where it rests (following the keyboard by half), before the EG opens it' },
      { k: 'MsLpPeak', label: 'LP peak', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'The low-pass resonance: from none, through a vocal bite, to a scream' },
      { k: 'MsEnv', label: 'EG amount', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'How far the EG opens the low-pass on each note (up to 5 octaves; harder notes further)' },
      { k: 'MsDrive', label: 'Drive', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'The filter\'s overdrive: clean to the MS-20\'s raspy grit' },
    ],
  },
  {
    id: 'ms-eg', group: 'ms20', label: 'EG', title: 'The envelope: the loudness and the low-pass sweep', controls: [
      { k: 'MsAttack', label: 'Attack', kind: 'log', min: 1, max: 3000, fmt: 'ms' },
      { k: 'MsDecay', label: 'Decay', kind: 'log', min: 10, max: 5000, fmt: 'ms' },
      { k: 'MsSustain', label: 'Sustain', kind: 'range', min: 0, max: 100, fmt: 'pct' },
      { k: 'MsRelease', label: 'Release', kind: 'log', min: 10, max: 5000, fmt: 'ms' },
    ],
  },
  {
    id: 'ms-mg', group: 'ms20', label: 'MG', title: 'Vibrato: fades in after each new note, so held notes bloom', controls: [
      { k: 'MsVib', label: 'Vibrato', kind: 'range', min: 0, max: 100, fmt: 'ct', title: 'How deep (in cents)' },
      { k: 'MsVibRate', label: 'Rate', kind: 'range', min: 0.5, max: 12, step: 0.1, fmt: 'hz2' },
      { k: 'MsVibDelay', label: 'Delay', kind: 'log', min: 1, max: 3000, fmt: 'ms', title: 'How long a note holds before the vibrato comes in' },
    ],
  },
  {
    id: 'ms-at', group: 'ms20', label: 'Aftertouch', title: 'Pressing into a held key (on this synth\'s MIDI channel, or the Arp channel\'s keys for arp notes): lean in to make a note sing', controls: [
      { k: 'MsAtFilter', label: 'LP filter', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'How far pressing in opens the low-pass (up to 2 octaves): brighter' },
      { k: 'MsAtHp', label: 'HP filter', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'How far pressing in raises the high-pass cutoff (up to 2 octaves): thinner and more nasal, the MS-20 lead honk (more with HP peak up)' },
      { k: 'MsAtVib', label: 'Vibrato', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'How much vibrato pressing in adds, on top of the MG\'s (up to 60 cents), at the MG\'s Rate' },
      { k: 'MsAtLevel', label: 'Level', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'How much louder pressing in makes the note (at 100%, twice as loud, +6 dB, pressed right in): with Velocity low, aftertouch is the dynamics' },
    ],
  },
  {
    id: 'touch', group: 'all', label: 'Touch', title: 'Playing this synth live on its own MIDI channel', controls: [
      { k: 'VelSens', label: 'Velocity', kind: 'range', min: 0, max: 100, fmt: 'pct', title: 'How much how hard you strike a key matters, played live on this synth\'s MIDI channel: 0% every note the same, 100% fully. Low, so the dynamics come from aftertouch (pressing in). The arp\'s and sequencer\'s notes aren\'t affected.' },
    ],
  },
  {
    id: 'chorus', group: 'all', label: 'Chorus', controls: [
      { k: 'ChorusMix', label: 'Mix', kind: 'range', min: 0, max: 100, fmt: 'pct' },
      { k: 'ChorusRate', label: 'Rate', kind: 'range', min: 0.05, max: 5, step: 0.05, fmt: 'hz2' },
      { k: 'ChorusDepth', label: 'Depth', kind: 'range', min: 0, max: 100, fmt: 'pct' },
    ],
  },
];
/** Every control's setting suffix. */
export const SYN_PARAM_KEYS = ['Engine', 'Level', ...SYN_ROWS.flatMap((r) => r.controls.map((c) => c.k))];
/** Every setting of synth `m`. */
export const synthKeys = (m) => SYN_PARAM_KEYS.map((k) => synKey(m, k));

// ---- From the older settings (arp voices 1 and 2, the chord synth).
const PROD_KEYS = Object.keys(prodigyDefaults); // prodWave1 … → ProdWave1 …
const WEST_FROM = {
  1: { Wave: 'wave', Shape: 'arpShape', Timbre: 'arpTimbre', Lpg: 'lpgMode', Cutoff: 'cutoff', Res: 'arpResonance', Attack: 'arpAttack', Release: 'arpRelease', Detune: () => 0 },
  2: {
    Wave: 'osc2Wave', Shape: 'osc2Shape', Timbre: 'osc2Timbre', Lpg: 'osc2Lpg', Cutoff: (o) => (o.osc2SyncCutoff ? o.cutoff : o.osc2Cutoff),
    Res: 'osc2Resonance', Attack: (o) => o.osc2Attack ?? o.arpAttack, Release: (o) => o.osc2Release ?? o.arpRelease, Detune: 'osc2Detune',
  },
};
/** The West-coast's later controls, as a synth starts (nothing changed until they're turned). */
export const EASEL_DEFAULTS = { TimbreEnv: 0, ModType: 'off', ModWave: 'triangle', ModFollow: true, ModTune: 7, ModDepth: 30, Spring: 0 };
/** Places to start from on the West-coast engine, in the manner of a Buchla Music Easel. */
export const EASEL_PATCHES = {
  bongo: { label: 'Bongos', Wave: 'triangle', Shape: 0, Timbre: 8, TimbreEnv: 22, Lpg: 'combo', Cutoff: 1500, Res: -1, Attack: 2, Release: 40, ModType: 'off', Spring: 28 },
  pluck: { label: 'Timbre pluck', Wave: 'triangle', Shape: 12, Timbre: 14, TimbreEnv: 48, Lpg: 'combo', Cutoff: 3200, Res: -2, Attack: 2, Release: 60, ModType: 'off', Spring: 22 },
  bells: { label: 'Ring bells', Wave: 'triangle', Shape: 0, Timbre: 4, TimbreEnv: 12, Lpg: 'combo', Cutoff: 5200, Res: -3, Attack: 2, Release: 400, ModType: 'ring', ModWave: 'sine', ModFollow: true, ModTune: 17.4, ModDepth: 70, Spring: 38 },
  wood: { label: 'Wooden FM', Wave: 'triangle', Shape: 0, Timbre: 6, TimbreEnv: 15, Lpg: 'combo', Cutoff: 1700, Res: -2, Attack: 2, Release: 20, ModType: 'fm', ModWave: 'triangle', ModFollow: true, ModTune: 8.7, ModDepth: 34, Spring: 22 },
  clang: { label: 'Clangs (free mod)', Wave: 'spike', Shape: 18, Timbre: 18, TimbreEnv: 30, Lpg: 'combo', Cutoff: 2800, Res: -2, Attack: 2, Release: 120, ModType: 'ring', ModWave: 'triangle', ModFollow: false, ModTune: 9.5, ModDepth: 75, Spring: 42 },
  spike: { label: 'Spike bass', Wave: 'spike', Shape: 55, Timbre: 30, TimbreEnv: 25, Lpg: 'combo', Cutoff: 1500, Res: 1, Attack: 2, Release: 30, ModType: 'off', Spring: 8 },
  sung: { label: 'Folded lead', Wave: 'square', Shape: 15, Timbre: 42, TimbreEnv: 18, Lpg: 'lp', Cutoff: 3400, Res: 0, Attack: 25, Release: 220, ModType: 'fm', ModWave: 'triangle', ModFollow: false, ModTune: -38, ModDepth: 11, Spring: 32 },
};
/** Patch `id` as synth settings (without the synth's number), whatever it doesn't say as it starts. */
export function easelPatch(id) {
  const p = Object.hasOwn(EASEL_PATCHES, id) ? EASEL_PATCHES[id] : null;
  if (!p) return null;
  const { label, ...rest } = p;
  return { ...EASEL_DEFAULTS, Detune: 0, ...rest };
}
const ANALOG_FROM = { AWave1: 'chordWave', AWave2: 'chordWave2', ABlend: 'chordBlend', ADetune: 'chordDetune2', AWidth: 'chordPulseWidth', APwm: 'chordPwmDepth', APwmRate: 'chordPwmRate', ACutoff: 'chordCutoff', ARes: 'chordResonance' };
export const ANALOG_ENV = { AAttack: 4, ADecay: 240, ASustain: 70, ARelease: 120, AEnv: 34, AFAttack: 1, AFDecay: 150, AFSustain: 0, AFRelease: 120 };
const OB_FROM = (m) => {
  const p = m === 1 ? 'osc1Ob' : m === 2 ? 'osc2Ob' : 'ob';
  return {
    ObBrass: `${p}Brass`, ObSwell: `${p}Swell`, ObAttack: (o) => obAttackFrom(o[`${p}Swell`] ?? FALLBACK[`${p}Swell`] ?? 140), ObDetune: `${p}Detune`, ObRelease: m <= 2 ? `${p}Release` : () => 350,
    // The filter: the older Warmth as a Cutoff; the rest as the sound was (2-pole, half tracking).
    ObCutoff: (o) => cutoffFromWarmth((o[`${p}Warmth`] ?? FALLBACK[`${p}Warmth`] ?? 40) / 100),
    ObRes: () => 15, ObPoles: () => 2, ObTrack: () => 50, ObPan: () => 70, ObDecay: () => 600, ObSustain: () => 100, ObAtFilter: () => 75, ObAtVib: () => 0, ObAtLevel: () => 25,
    ObFDecay: (o) => Math.round(350 + (o[`${p}Swell`] ?? FALLBACK[`${p}Swell`] ?? 140) * 2.5), ObFSustain: () => 38,
  };
};
const ENGINE_FROM = {
  1: (o) => (o.osc1Sound === 'ob' ? 'ob' : 'west'),
  2: (o) => (['bass', 'prodigy', 'ob'].includes(o.osc2Sound) ? o.osc2Sound : 'west'),
  3: (o) => (['ep', 'fmpad', 'ob'].includes(o.chordSound) ? o.chordSound : 'analog'),
  4: () => 'ob',
  5: () => 'ms20', // the MS-20 lead, ready for a solo
};
const FALLBACK = {
  ...prodigyDefaults, ...obDefaults, obRelease: 350, osc1ObBrass: 55, osc1ObSwell: 40, osc1ObWarmth: 45, osc1ObDetune: 6, osc1ObRelease: 200,
  osc2ObBrass: 50, osc2ObSwell: 60, osc2ObWarmth: 35, osc2ObDetune: 6, osc2ObRelease: 200,
  arpOb: 0, wave: 'sawtooth', arpShape: 50, arpTimbre: 0, lpgMode: 'combo', cutoff: 2400, arpResonance: 1, arpAttack: 4, arpRelease: 15,
  chordWave: 'sawtooth', chordWave2: 'square', chordBlend: 50, chordDetune2: 7, chordPulseWidth: 50, chordPwmDepth: 0, chordPwmRate: 0.8,
  chordCutoff: 2400, chordResonance: 1, fmBright: 50, fmBell: 50, fmDecay: 2500, bassTone: 50, bassDecay: 2200,
  chordChorusMix: 50, chordChorusRate: 0.6, chordChorusDepth: 50,
};

/** Synth `m`'s settings worked out from the older ones in `o`. */
export function synthFromOld(o, m) {
  const get = (from) => {
    const v = typeof from === 'function' ? from(o) : o[from];
    return v === undefined ? (typeof from === 'string' ? FALLBACK[from] : undefined) : v;
  };
  const out = { [synKey(m, 'Engine')]: ENGINE_FROM[m](o), [synKey(m, 'Level')]: 100 };
  const west = WEST_FROM[m === 2 ? 2 : 1];
  for (const [k, from] of Object.entries(west)) out[synKey(m, k)] = get(from);
  for (const [k, v] of Object.entries(EASEL_DEFAULTS)) out[synKey(m, k)] = v;
  for (const [k, from] of Object.entries(ANALOG_FROM)) out[synKey(m, k)] = get(from);
  // The Analog poly's envelopes, as it always sounded: a quick pluck that settles (a fresh synth's too).
  Object.assign(out, Object.fromEntries(Object.entries(ANALOG_ENV).map(([k, v]) => [synKey(m, k), v])));
  Object.assign(out, { [synKey(m, 'AAtFilter')]: 100, [synKey(m, 'AAtVib')]: 0, [synKey(m, 'AAtLevel')]: 35 }); // aftertouch, as it first answered
  Object.assign(out, Object.fromEntries(Object.entries(ms20Defaults).map(([k, v]) => [synKey(m, k), v]))); // the MS-20 lead
  out[synKey(m, 'VelSens')] = 30; // played live: velocity matters a little (aftertouch, more)
  out[synKey(m, 'FmBright')] = get('fmBright');
  out[synKey(m, 'FmBell')] = get('fmBell');
  out[synKey(m, 'FmDecay')] = get('fmDecay');
  Object.assign(out, { [synKey(m, 'FmAtBright')]: 50, [synKey(m, 'FmAtVib')]: 0, [synKey(m, 'FmAtLevel')]: 30 }); // the FM Pad's aftertouch, as it first answered
  out[synKey(m, 'PolyOct')] = '0'; // the octave switch: as played
  out[synKey(m, 'OrgBite')] = 60;
  out[synKey(m, 'OrgClick')] = 50;
  // Its ADSR, as it first sounded: straight in, a quick settle, held, let go fast.
  Object.assign(out, { [synKey(m, 'OrgAttack')]: 3, [synKey(m, 'OrgDecay')]: 360, [synKey(m, 'OrgSustain')]: 100, [synKey(m, 'OrgRelease')]: 70 });
  for (const [k, from] of Object.entries(OB_FROM(m))) out[synKey(m, k)] = get(from);
  out[synKey(m, 'BassTone')] = get('bassTone');
  out[synKey(m, 'BassDecay')] = get('bassDecay');
  for (const k of PROD_KEYS) out[synKey(m, cap(k))] = get(k);
  out[synKey(m, 'ChorusMix')] = m === 3 ? get('chordChorusMix') : 0;
  out[synKey(m, 'ChorusRate')] = get('chordChorusRate');
  out[synKey(m, 'ChorusDepth')] = get('chordChorusDepth');
  // Anything the older settings didn't have: as a fresh synth's.
  for (const [k, v] of Object.entries(out)) if (v === undefined || v === null) out[k] = baseline(m)[k];
  return out;
}
let baselines = null;
/** Synth m as it starts with nothing older to go by. */
function baseline(m) {
  baselines ??= {};
  baselines[m] ??= synthFromOld({ ...FALLBACK, osc2Detune: 0, osc2Wave: 'sawtooth', osc2Shape: 50, osc2Timbre: 0, osc2Lpg: 'combo', osc2Cutoff: 2400, osc2Resonance: 1 }, m);
  return baselines[m];
}

/** The old names of the things notes could be sent to, as synths. */
const TARGET_FROM = { arp: 's1', osc1: 's1', osc2: 's2', chord: 's3' };
export const targetFromOld = (v) => TARGET_FROM[v] || v;
const SEND_SRC = { 1: 'Arp', 2: 'Arp', 3: 'Chords', 4: null, 5: null };
const MOD_DEST_FROM = { cutoff: 'syn1', osc2Cutoff: 'syn2', prodCutoff: 'syn2', chordCutoff: 'syn3' };

/**
 * Bring settings saved before the synth modules up to date, in place: the four synths from the
 * old voices, their sends from the Arp's and Chords', and the old targets renamed. Returns
 * whether anything changed (false when they're already synth-module settings).
 */
export function migrateSynths(o) {
  if (o.s1Engine !== undefined) return false;
  for (const m of SYNTHS) Object.assign(o, synthFromOld(o, m));
  for (const fx of ['delay', 'reverb', 'harm']) {
    for (const m of SYNTHS) {
      const src = SEND_SRC[m];
      o[`${fx}SendSyn${m}`] = src ? o[`${fx}Send${src}`] ?? 0 : 0;
      o[`${fx}PreSyn${m}`] = src ? !!o[`${fx}Pre${src}`] : false;
    }
  }
  o.arpSynth ??= 1;
  o.line2Synth ??= 2;
  o.chordSynth ??= 3;
  o.chordSynths ??= [o.chordSynth];
  o.arpSynths ??= [o.arpSynth];
  if (o.mmTarget) o.mmTarget = targetFromOld(o.mmTarget);
  if (o.imgNotesTo) o.imgNotesTo = targetFromOld(o.imgNotesTo);
  for (const k of [1, 2]) if (MOD_DEST_FROM[o[`imgMod${k}Dest`]]) o[`imgMod${k}Dest`] = MOD_DEST_FROM[o[`imgMod${k}Dest`]];
  if (o.scoreVoices && typeof o.scoreVoices === 'object') {
    for (const id of Object.keys(o.scoreVoices)) if (Array.isArray(o.scoreVoices[id])) o.scoreVoices[id] = o.scoreVoices[id].map(targetFromOld);
  }
  if (Array.isArray(o.sungLines)) for (const l of o.sungLines) if (l && l.voice) l.voice = targetFromOld(l.voice);
  // Sections A–D kept the old voices' sounds: each becomes that synth's section.
  if (o.sectionStore && typeof o.sectionStore === 'object') {
    for (const [old, m] of [['osc1', 1], ['osc2', 2]]) {
      const store = o.sectionStore[old];
      if (!store || typeof store !== 'object') continue;
      const next = o.sectionStore[`syn${m}`] && typeof o.sectionStore[`syn${m}`] === 'object' ? o.sectionStore[`syn${m}`] : {};
      for (const [slot, data] of Object.entries(store)) {
        if (data && typeof data === 'object' && !next[slot]) next[slot] = synthFromOld({ ...o, ...data }, m);
      }
      o.sectionStore[`syn${m}`] = next;
    }
    if (o.sectionSlot && typeof o.sectionSlot === 'object') {
      if (o.sectionSlot.osc1 && !o.sectionSlot.syn1) o.sectionSlot.syn1 = o.sectionSlot.osc1;
      if (o.sectionSlot.osc2 && !o.sectionSlot.syn2) o.sectionSlot.syn2 = o.sectionSlot.osc2;
    }
  }
  return true;
}

/** A control's value shown (fmt from SYN_ROWS). */
export function formatSyn(fmt, v) {
  switch (fmt) {
    case 'pct': return `${v}%`;
    case 'semis': return `${v > 0 ? '+' : ''}${v} st`;
    case 'ct': return `${v > 0 ? '+' : ''}${v} ct`;
    case 'hz': return v >= 1000 ? `${(v / 1000).toFixed(v >= 10000 ? 0 : 1)} kHz` : `${Math.round(v)} Hz`;
    case 'hz2': return `${Number(v).toFixed(2)} Hz`;
    case 'ms': return v < 1000 ? `${Math.round(v)} ms` : `${(v / 1000).toFixed(2)} s`;
    case 'res': return `${Number(v).toFixed(1)} dB`;
    case 'shape': return v === 0 ? 'sine' : v === 100 ? 'wave' : `${v}%`;
    case 'blend': return v === 0 ? 'Wave 1' : v === 100 ? 'Wave 2' : `${100 - v} / ${v}`;
    case 'mix': return v === 0 ? 'Osc 1' : v === 100 ? 'Osc 2' : `${100 - v}/${v}`;
    case 'st': return `${Math.round((v / 100) * 36)} st`;
    case 'glide': return v ? `${v} ms` : 'off';
    default: return String(v);
  }
}

/** The Prodigy's settings (prodWave1 …) for synth `m`, as ProdigyVoice reads them. */
export function prodigyOf(settings, m) {
  const out = {};
  for (const k of PROD_KEYS) out[k] = settings[synKey(m, cap(k))];
  out.prodWave1 = Number(out.prodWave1);
  out.prodWave2 = Number(out.prodWave2);
  out.prodInterval = Number(out.prodInterval);
  return out;
}

/** MIDI Learn mappings to the older voices' controls, moved to the synths' (by element id). */
const MIDI_ID_FROM = {
  wave: 'syn1-wave', cutoff: 'syn1-cutoff', 'arp-shape': 'syn1-shape', 'arp-timbre': 'syn1-timbre', 'arp-res': 'syn1-res', 'lpg-mode': 'syn1-lpg',
  'arp-attack': 'syn1-attack', 'arp-release': 'syn1-release',
  'osc2-wave': 'syn2-wave', 'osc2-shape': 'syn2-shape', 'osc2-timbre': 'syn2-timbre', 'osc2-lpg': 'syn2-lpg', 'osc2-cutoff': 'syn2-cutoff',
  'osc2-res': 'syn2-res', 'osc2-attack': 'syn2-attack', 'osc2-release': 'syn2-release', 'osc2-detune': 'syn2-detune',
  'bass-tone': 'syn2-basstone', 'bass-decay': 'syn2-bassdecay',
  'chord-cutoff': 'syn3-acutoff', 'chord-res': 'syn3-ares', 'chord-blend': 'syn3-ablend', 'chord-detune2': 'syn3-adetune', 'chord-wave': 'syn3-awave1',
  'chord-wave2': 'syn3-awave2', 'chord-width': 'syn3-awidth', 'chord-pwm-depth': 'syn3-apwm', 'chord-pwm-rate': 'syn3-apwmrate',
  'chorus-mix': 'syn3-chorusmix', 'chorus-rate': 'syn3-chorusrate', 'chorus-depth': 'syn3-chorusdepth',
  'fm-bright': 'syn3-fmbright', 'fm-bell': 'syn3-fmbell', 'fm-decay': 'syn3-fmdecay',
  'ob-brass': 'syn3-obbrass', 'ob-swell': 'syn3-obswell', 'ob-detune': 'syn3-obdetune',
  ...Object.fromEntries(PROD_KEYS.map((k) => [`prod-${k.slice(4).toLowerCase()}`, `syn2-${k.toLowerCase()}`])),
  ...Object.fromEntries(['delay', 'reverb', 'harm'].flatMap((fx) => [[`${fx}-send-arp`, `${fx}-send-syn1`], [`${fx}-send-chords`, `${fx}-send-syn3`]])),
};
/** A MIDI Learn map ({'ch:cc': '#id' …}) with the older voices' controls renamed. */
export function remapMidiMap(map) {
  const out = {};
  for (const [cc, key] of Object.entries(map || {})) {
    const id = typeof key === 'string' && key.startsWith('#') ? key.slice(1) : null;
    out[cc] = id && MIDI_ID_FROM[id] ? `#${MIDI_ID_FROM[id]}` : key;
  }
  return out;
}

/** A source that played on one synth (`one`, e.g. chordSynth) before it could play on several (`many`). */
export function synthListFrom(o, one, many) {
  if (Array.isArray(o[many])) return false;
  o[many] = Number(o[one]) > 0 ? [Number(o[one])] : [];
  return true;
}
/** The chords played on one synth (chordSynth) before they could play on several (chordSynths). */
export const chordSynthsFrom = (o) => synthListFrom(o, 'chordSynth', 'chordSynths');
/** …and the arp (arpSynth → arpSynths). */
export const arpSynthsFrom = (o) => synthListFrom(o, 'arpSynth', 'arpSynths');

/** OB Brass's amp attack (ms) before it had its own: a little sooner than the Swell. */
export const obAttackFrom = (swellMs) => Math.max(4, Math.round(swellMs * 0.45));
/** Settings saved before OB Brass had its own Attack: each synth's from its Swell. Returns whether any were added. */
export function obAttacksFrom(o) {
  let added = false;
  for (const m of SYNTHS) {
    const k = synKey(m, 'ObAttack');
    if (o[k] === undefined && o[synKey(m, 'ObSwell')] !== undefined) { o[k] = obAttackFrom(o[synKey(m, 'ObSwell')]); added = true; }
  }
  return added;
}

/** A key's velocity as synth playing live takes it: `sens` 0..1 of the way from an even 100 to the key's own. */
export const liveVelocity = (vel, sens) => Math.max(1, Math.min(127, Math.round(100 + (vel - 100) * Math.max(0, Math.min(1, sens)))));

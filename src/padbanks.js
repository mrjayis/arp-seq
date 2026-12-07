// The pads' eight banks (A–H, as on an MPC Sample): what each of a bank's 16 pads does, and
// which bank and pad a MIDI note comes from. Pure, so it's tested on its own
// (test/padbanks.test.js); the app plays what it says.
import { ROLL_ROLES } from './liveroll.js?v=405';

/** The banks, in order. `slices` banks play a break's slices from `from` (0-based). */
export const PAD_BANKS = [
  { id: 'A', label: 'Break 1 · rolls', title: 'Break 1, slices 1–16 (with Roll pads on: 1–8, and the rolls on pads 9–16)', kind: 'main', brk: 1 },
  { id: 'B', label: 'Break 2 · rolls', title: 'Break 2, slices 1–16 (with Roll pads on: 1–8, and the rolls on pads 9–16, rolling Break 2)', kind: 'main', brk: 2 },
  { id: 'C', label: 'Break 1 · 17–32', title: 'Break 1, slices 17–32', kind: 'slices', brk: 1, from: 16 },
  { id: 'D', label: 'All rolls', title: 'Every roll rate and modifier, one to a pad: hold them as on the roll pads', kind: 'roles' },
  { id: 'E', label: 'Break 2 · 17–32', title: 'Break 2, slices 17–32', kind: 'slices', brk: 2, from: 16 },
  { id: 'F', label: 'Samples', title: 'The samples S1–S8 on pads 1–8 (recorded into the Sample 1 track)', kind: 'samples' },
  { id: 'G', label: 'Control', title: 'Pattern slots A–D (pads 1–4), ● Rec, Undo, Erase (hold) and Play/Stop (pads 5–8), and tapping the progression\'s rhythm (pads 9–12: Next chord, Same chord, Rest, ● Tap rhythm)', kind: 'control' },
  { id: 'H', label: 'Chords', title: 'The progression\'s chords, one to a pad (slot 1 on pad 1): hold one to play it on the chords\' synths', kind: 'chords' },
];

/** Bank G's pads 1–12. */
export const CONTROLS = [
  { id: 'slotA', label: 'Slot A' }, { id: 'slotB', label: 'Slot B' }, { id: 'slotC', label: 'Slot C' }, { id: 'slotD', label: 'Slot D' },
  { id: 'rec', label: '● Rec' }, { id: 'undo', label: 'Undo' }, { id: 'erase', label: 'Erase' }, { id: 'play', label: 'Play/Stop' },
  // Pads 9–12: tapping the progression's rhythm (Tap rhythm).
  { id: 'tapNext', label: 'Next chord' }, { id: 'tapAgain', label: 'Same chord' }, { id: 'tapRest', label: 'Rest' }, { id: 'tapRec', label: '● Tap rhythm' },
];

/**
 * Where each bank's pad 1 is, as a MIDI note (pads 1–16 then go up a note at a time). A guess
 * until the pads' Set up banks hears your controller: consecutive banks from C1 (36), the two
 * that don't fit under 128 below it.
 */
export const DEFAULT_BANK_NOTES = [36, 52, 68, 84, 100, 116, 4, 20];

/** The bank (0–7) and pad (0–15) a note is, or null. The first bank that has it wins. */
export function padOfNote(note, bases = DEFAULT_BANK_NOTES) {
  for (let b = 0; b < bases.length; b++) {
    const base = bases[b];
    if (Number.isInteger(base) && note >= base && note < base + 16) return { bank: b, pad: note - base };
  }
  return null;
}

/** The note pad `pad` of bank `bank` sends, or null (off the top, or a bank not set). */
export function noteOfPad(bank, pad, bases = DEFAULT_BANK_NOTES) {
  const base = bases[bank];
  if (!Number.isInteger(base)) return null;
  const n = base + pad;
  return n >= 0 && n <= 127 ? n : null;
}

/**
 * What pad `pad` (0–15) of bank `bank` does: {kind: 'slice', brk, slice} | {kind: 'role', id}
 * (brk: the break it rolls) | {kind: 'sample', n (1–8)} | {kind: 'control', id} | {kind: 'chord', i (progression slot)} | null. `roleOf(pad)` gives bank A's
 * roll role on that pad (with Roll pads on), or null.
 */
export function padAction(bank, pad, roleOf = () => null) {
  const b = PAD_BANKS[bank];
  if (!b || pad < 0 || pad > 15) return null;
  if (b.kind === 'main') {
    const id = roleOf(pad);
    return id ? { kind: 'role', id, brk: b.brk } : { kind: 'slice', brk: b.brk, slice: pad };
  }
  if (b.kind === 'slices') return { kind: 'slice', brk: b.brk, slice: b.from + pad };
  if (b.kind === 'roles') return ROLL_ROLES[pad] ? { kind: 'role', id: ROLL_ROLES[pad].id, brk: 1 } : null;
  if (b.kind === 'samples') return pad < 8 ? { kind: 'sample', n: pad + 1 } : null;
  if (b.kind === 'chords') return { kind: 'chord', i: pad };
  if (b.kind === 'control') return CONTROLS[pad] ? { kind: 'control', id: CONTROLS[pad].id } : null;
  return null;
}

/** Roll notes learnt on bank A's pads, moved with it when bank A turns out to start elsewhere. */
export function rebaseNotes(notes, from, to) {
  if (!Number.isInteger(from) || !Number.isInteger(to) || from === to) return notes;
  const out = {};
  for (const [id, n] of Object.entries(notes)) out[id] = n >= from && n < from + 16 ? n - from + to : n;
  return out;
}

/**
 * Groove feels: the timing (and, for the drums, the accents and where each kind of drum sits)
 * that makes a beat a samba, a one drop or a loose hip-hop pocket. A feel moves every 16th of
 * the beat to its own place (in 16ths from the beat: 0 to 4), so everything playing with the
 * clock leans the same way; the drums also take its accents (per 16th, and per beat of the bar),
 * a push or drag for kick, snare and hats (in 16ths: + is late), and some looseness (a random
 * nudge, up to that many 16ths). Each takes an `amount` (0: straight; 1: the feel as written;
 * up to 1.5: more of it).
 */
export const GROOVE_MAX = 1.5;
export const GROOVES = {
  straight: { label: 'Straight' },
  samba: {
    label: 'Samba',
    // The samba lilt: the second 16th a little late, the fourth well early (long-short-short-long).
    pos: [0, 1.08, 2, 2.84],
    vel: [1, 0.72, 0.85, 0.95],
    beatVel: [0.92, 1.06, 0.92, 1.06], // (the surdo's answer on 2 and 4)
    roles: { kick: 0, snare: 0, hat: 0 },
    loose: 0.02,
  },
  bossa: {
    label: 'Bossa nova',
    pos: [0, 1.04, 2, 2.93],
    vel: [1, 0.7, 0.85, 0.85],
    beatVel: [1, 0.95, 1, 0.95],
    loose: 0.015,
  },
  hiphop: {
    label: 'Loose hip hop',
    // Lazy, uneven 16ths (swung well past straight), the snare dragging, the kick a hair early,
    // the hats behind: a pocket that leans back, and isn't quite the same twice.
    pos: [0, 1.26, 2.04, 3.3],
    vel: [1, 0.6, 0.85, 0.62],
    beatVel: [1, 1, 1, 1],
    roles: { kick: -0.05, snare: 0.16, hat: 0.09 },
    loose: 0.09,
  },
  dilla: {
    label: 'Drunk (Dilla-style)',
    // Further out: the 16ths between straight and triplet, every drum on its own clock.
    pos: [0, 1.38, 2.1, 3.42],
    vel: [1, 0.55, 0.8, 0.6],
    beatVel: [1, 0.97, 1, 0.97],
    roles: { kick: -0.12, snare: 0.22, hat: 0.14 },
    loose: 0.14,
  },
  onedrop: {
    label: 'One drop',
    // Reggae: triplet-swung 8ths and 16ths, the weight on beat three, the drums laid back.
    pos: [0, 1.33, 2.67, 3.33],
    vel: [1, 0.6, 0.9, 0.62],
    beatVel: [0.8, 0.95, 1.15, 0.95],
    roles: { kick: 0.05, snare: 0.08, hat: 0.03 },
    loose: 0.03,
  },
  steppers: {
    label: 'Steppers / rockers',
    // The same lilt, with the kick on every beat pushing it along.
    pos: [0, 1.3, 2.6, 3.3],
    vel: [1, 0.6, 0.9, 0.62],
    beatVel: [1, 0.95, 1.08, 0.95],
    roles: { kick: 0, snare: 0.06, hat: 0.03 },
    loose: 0.03,
  },
  afrobeat: {
    label: 'Afrobeat',
    pos: [0, 1.06, 2.02, 3.1],
    vel: [1, 0.75, 0.9, 0.8],
    beatVel: [1, 0.96, 1, 0.96],
    roles: { kick: 0, snare: 0.03, hat: -0.02 },
    loose: 0.03,
  },
  secondline: {
    label: 'Second line',
    pos: [0, 1.2, 2, 3.22],
    vel: [1, 0.7, 0.85, 0.8],
    beatVel: [0.95, 1.05, 0.95, 1.05],
    roles: { kick: 0, snare: 0.04, hat: 0 },
    loose: 0.05,
  },
  funk: {
    label: 'Funk pocket',
    // Nearly straight 16ths, ghosted between the beats, the backbeat a touch behind.
    pos: [0, 1.05, 2, 3.06],
    vel: [1, 0.55, 0.8, 0.55],
    beatVel: [1, 1.04, 1, 1.04],
    roles: { kick: 0, snare: 0.05, hat: 0 },
    loose: 0.025,
  },
  shuffle: {
    label: 'Shuffle',
    pos: [0, 1.33, 2.67, 3.33],
    vel: [1, 0.55, 0.85, 0.6],
    beatVel: [1, 1, 1, 1],
    loose: 0.02,
  },
};
export const GROOVE_ORDER = Object.keys(GROOVES);
const g = (id) => GROOVES[id] || GROOVES.straight;

/**
 * How far (in 16ths, + late) a feel moves a moment `pos16` 16ths into the bar: each 16th to
 * its place, and anything between two 16ths in proportion (so the beat stretches and squeezes
 * smoothly, and nothing changes order).
 */
export function grooveShift(id, pos16, amount = 1) {
  const p = g(id).pos;
  if (!p) return 0;
  const inBeat = ((pos16 % 4) + 4) % 4;
  const k = Math.floor(inBeat);
  const f = inBeat - k;
  const at = (i) => (i < 4 ? p[i] : 4);
  return (at(k) + (at(k + 1) - at(k)) * f - inBeat) * amount;
}

/** A drum hit's level from the feel, at 16th `step` of the bar (1: as it is). */
export function grooveVel(id, step, amount = 1) {
  const f = g(id);
  if (!f.vel) return 1;
  const s = ((Math.round(step) % 16) + 16) % 16;
  return 1 + (f.vel[s % 4] * (f.beatVel?.[Math.floor(s / 4)] ?? 1) - 1) * amount;
}

/** What kind of drum a General MIDI note is, for the feel's push and drag. */
export function drumRole(gm) {
  if (gm === 35 || gm === 36) return 'kick';
  if ([37, 38, 39, 40].includes(gm)) return 'snare';
  if ([42, 44, 46, 54, 69, 70, 82].includes(gm)) return 'hat';
  return '';
}

/** A drum hit's push or drag (16ths, + late) under a feel: its kind's place, plus its looseness. */
export function grooveNudge(id, gm, rand = Math.random, amount = 1) {
  const f = g(id);
  const role = drumRole(gm);
  const base = (role && f.roles?.[role]) || 0;
  const loose = f.loose ? (rand() * 2 - 1) * f.loose : 0;
  return (base + loose) * amount;
}

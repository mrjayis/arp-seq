// 3D placement: sounds around the listener (HRTF, best on headphones). A position is
// {az: degrees round the listener (0 ahead, 90 right, ±180 behind), el: degrees up (−40…80),
// d: distance (0.5 close … 4 far)}.

/** A position as x (right), y (up), z (−ahead) for a PannerNode, the listener at the origin facing −z. */
export function toXYZ({ az = 0, el = 0, d = 1 } = {}) {
  const a = (az * Math.PI) / 180;
  const e = (el * Math.PI) / 180;
  return { x: Math.sin(a) * Math.cos(e) * d, y: Math.sin(e) * d, z: -Math.cos(a) * Math.cos(e) * d };
}
export const clampPos = ({ az = 0, el = 0, d = 1.5 } = {}) => ({
  az: ((((az + 180) % 360) + 360) % 360) - 180,
  el: Math.max(-40, Math.min(80, el)),
  d: Math.max(0.5, Math.min(4, d)),
});

/** Where each role sits in the room: [az, el, d], an azimuth that may be mirrored left or right. */
const PLACES = {
  bass: [0, -5, 0.9], perc: [0, 0, 1.3], break: [20, 0, 1.6], lead: [12, 10, 1.1],
  pad: [65, 15, 2.2], arp: [115, 30, 1.8], texture: [160, 45, 2.6], idle: [90, 20, 2],
};
const ORDER = ['pad', 'arp', 'texture', 'break', 'lead', 'idle', 'perc', 'bass'];

/**
 * Spread in 3D: each strip a place by role, round the listener. The bass close in front, the
 * drums ahead, a lead just off centre and a little up, the chords out to the sides, the arp up
 * and behind them, textures (the Image, the mouse) high behind; several of a role mirrored left
 * and right; each press flips the sides and varies the places a little.
 */
export function spread3d(roles, rng = Math.random) {
  const out = {};
  const flip = rng() < 0.5 ? -1 : 1;
  const byRole = {};
  for (const [k, r] of Object.entries(roles)) (byRole[PLACES[r] ? r : 'idle'] ||= []).push(k);
  let side = flip;
  for (const role of ORDER) {
    const [az, el, d] = PLACES[role];
    (byRole[role] || []).forEach((k, i) => {
      const j = (v) => v * (0.8 + rng() * 0.4);
      // the centre ones stay centred; the others alternate sides, the later of a kind further round
      const a = az === 0 ? 0 : side * Math.min(175, j(az) + i * 12);
      out[k] = clampPos({ az: Math.round(a), el: Math.round(j(el)), d: +j(d).toFixed(2) });
      if (az !== 0) side = -side;
    });
  }
  return out;
}

/**
 * The Image synth's bands of rows (low to high) in the room, round its own place `at`: a spiral
 * staircase, the low rows low and to one side, the high rows high and to the other. `turn`
 * (degrees) swings the whole picture round (its motion as it plays).
 */
export function imageBands(n, at, turn = 0) {
  return Array.from({ length: n }, (_, i) => {
    const f = n > 1 ? i / (n - 1) : 0.5;
    return clampPos({ az: at.az + turn - 60 + 120 * f, el: at.el - 25 + 60 * f, d: at.d });
  });
}

/** The picture's motion: how far round it has turned at column `col` of `cols`. */
export function imageTurn(motion, col, cols) {
  const f = cols ? col / cols : 0;
  if (motion === 'sweep') return -70 + 140 * f; // from the left to the right over the picture
  if (motion === 'orbit') return 360 * f; // once round you
  return 0;
}
export const IMAGE_MOTIONS = { still: 'Still', sweep: 'Sweep left to right', orbit: 'Orbit round you' };

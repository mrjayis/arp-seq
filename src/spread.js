// Spread: a stereo picture for the mix, made by role, the way an engineer would place things.
// The low end and the beat stay in the middle (bass, kick-led percussion), a lead sits just off
// it, the chords take the sides (two pad synths hard apart, one a little to one side), arps and
// textures answer them from the other side, and the break leans slightly. Each press flips sides
// and varies the amounts, so it's a new picture every time, always balanced left to right.

/** How far out each role sits (0..1, as a range [min, max]) . */
const WIDTH = {
  bass: [0, 0], perc: [0, 0.08], break: [0.08, 0.22], lead: [0.08, 0.22],
  pad: [0.3, 0.5], arp: [0.45, 0.75], texture: [0.4, 0.7], idle: [0.2, 0.6],
};
/** Placed in this order: the widest first, so the later ones balance against them. */
const ORDER = ['pad', 'arp', 'texture', 'break', 'lead', 'idle', 'perc', 'bass'];

/**
 * roles: {key: role} (role one of WIDTH's). Returns {key: pan −100…100}. Several of one role
 * alternate sides (two pads: hard left and hard right, and wider); each role starts on the side
 * opposite the weight so far, so the whole stays balanced.
 */
export function spreadPans(roles, rng = Math.random) {
  const out = {};
  let weight = 0; // the sum of pans so far: >0 leans right
  const flip = rng() < 0.5 ? -1 : 1;
  const byRole = {};
  for (const [k, r] of Object.entries(roles)) (byRole[WIDTH[r] ? r : 'idle'] ||= []).push(k);
  for (const role of ORDER) {
    const keys = byRole[role] || [];
    const [lo, hi] = WIDTH[role];
    // Two or more of a kind: further out, so they're clearly apart.
    const wide = keys.length > 1 && hi > 0.25 ? 0.2 : 0;
    let side = weight === 0 ? flip : -Math.sign(weight);
    for (const k of keys) {
      const amt = Math.min(1, lo + wide + rng() * (hi - lo));
      const v = Math.round(side * amt * 100);
      out[k] = Object.is(v, -0) ? 0 : v;
      weight += v;
      side = -side;
    }
  }
  return out;
}

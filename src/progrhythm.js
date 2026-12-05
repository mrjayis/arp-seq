// The progression's rhythm: the same chords, the same loop length, with the changes moved off
// the bar line, as a band would play them. A change can come early (a push: the next chord
// anticipated by an 8th, a quarter or a dotted quarter) or late (laid back:
// the last chord held over into the bar, the new one coming in after it). With two chords to a bar
// that gives splits like 3 + 5 or 5 + 3 eighths, 2 + 6 or 6 + 2; with a chord to a bar, a push
// across the bar line. Pure, so it's tested on its own (test/progrhythm.test.js).
//
// Placed with some thought, not at random:
// - the loop's first chord always lands on beat 1 (the form stays clear, and it loops cleanly);
// - a groove repeats: a change at the same place in each half of the loop moves the same way;
// - the change into the last chord (the turnaround) is the one most likely to move, and may move
//   differently from the rest (the variation at the end of a phrase);
// - the change at the middle of the loop usually stays on its bar line (an anchor), so it doesn't
//   all lurch;
// - every length is a whole number of beats or a half (on the 8th-note grid: no ¼ or ¾ beats);
// - no chord gets shorter than a beat, and a short chord isn't squeezed by both neighbours.

export const PROG_RHYTHMS = { straight: 'Straight', push: 'Push (early)', lazy: 'Lay back (late)', mixed: 'Mixed' };

// Moves, in 16ths (negative: early), with how likely each is: all on the 8th-note grid.
const MOVES = {
  push: [[-2, 5], [-4, 3], [-6, 2]],
  lazy: [[2, 4], [4, 3], [6, 3], [10, 1]],
};
MOVES.mixed = [...MOVES.push, ...MOVES.lazy.map(([m, w]) => [m, w * 0.8])];

const MIN = 4; // 16ths: the shortest a chord gets (a beat)

function pick(list, rng) {
  const total = list.reduce((s, [, w]) => s + w, 0);
  let r = rng() * total;
  for (const [v, w] of list) { r -= w; if (r < 0) return v; }
  return list[list.length - 1][0];
}

/**
 * New lengths (beats, in quarters of a beat) for chords written `grid` beats long, in `style`
 * ('straight' gives the grid back). The total stays the same.
 */
export function rhythmize(grid, style = 'push', rng = Math.random) {
  const lens = grid.map((b) => Math.max(1, Math.round(b * 4))); // in 16ths
  const n = lens.length;
  if (style === 'straight' || !MOVES[style] || n < 2) return lens.map((l) => l / 4);
  const total = lens.reduce((s, l) => s + l, 0);
  const starts = [];
  lens.reduce((at, l) => { starts.push(at); return at + l; }, 0);
  // The groove's cycle: half the loop, if the loop is two bars or more and splits evenly.
  const cycle = total >= 32 && total % 2 === 0 ? total / 2 : total;
  const mid = total / 2;
  // The anchor: the change nearest the middle of the loop that's on a bar line (if any).
  let anchor = -1;
  if (n >= 3) {
    for (let j = 1; j < n; j++) {
      if (starts[j] % 16) continue;
      if (anchor < 0 || Math.abs(starts[j] - mid) < Math.abs(starts[anchor] - mid)) anchor = j;
    }
  }
  const moves = MOVES[style];
  const main = pick(moves, rng);
  // The turnaround's move: often the main one, sometimes another (of the same feel, or the other).
  const turn = rng() < 0.5 ? main : pick(moves, rng);
  const density = 0.45 + rng() * 0.35; // how many of the other changes move
  const byPlace = new Map(); // place in the cycle -> its move (the groove repeats)
  const off = new Array(n).fill(0);
  for (let j = 1; j < n; j++) {
    if (j === anchor) continue;
    if (j === n - 1) { off[j] = rng() < 0.85 ? turn : 0; continue; }
    const place = starts[j] % cycle;
    if (!byPlace.has(place)) byPlace.set(place, rng() < density ? (rng() < 0.8 ? main : pick(moves, rng)) : 0);
    off[j] = byPlace.get(place);
  }
  // Keep every chord at least MIN long: shrink a move that would squeeze one (toward 0, by 8ths).
  const fits = (j, o) => {
    const before = starts[j] + o - (starts[j - 1] + off[j - 1]); // the chord before it
    const after = (j + 1 < n ? starts[j + 1] + off[j + 1] : total) - (starts[j] + o); // and this one
    return before >= MIN && after >= MIN;
  };
  const clamp = () => {
    for (let pass = 0; pass < n; pass++) {
      let changed = false;
      for (let j = 1; j < n; j++) {
        let o = off[j];
        while (o !== 0 && !fits(j, o)) o -= 2 * Math.sign(o); // by 8ths, staying on the grid
        if (o !== off[j]) { off[j] = o; changed = true; }
      }
      if (!changed) return;
    }
  };
  clamp();
  // At least one change moves (else it's no rhythm at all): the turnaround, or the first that can.
  if (off.every((o) => o === 0)) {
    for (const j of [n - 1, ...Array.from({ length: n - 2 }, (_, k) => k + 1)]) {
      for (const [m] of [...moves].sort((a, b) => b[1] - a[1])) {
        if (fits(j, m)) { off[j] = m; break; }
      }
      if (off[j]) break;
    }
  }
  clamp();
  const out = [];
  for (let i = 0; i < n; i++) {
    const from = starts[i] + off[i];
    const to = i + 1 < n ? starts[i + 1] + off[i + 1] : total;
    out.push((to - from) / 4);
  }
  return out.every((l) => l * 4 >= Math.min(MIN, ...lens)) ? out : lens.map((l) => l / 4);
}

export const PROG_BARS = [0, 1, 2, 3, 4, 6, 8, 12, 16]; // 0: free (the chords as written)

/**
 * `n` chords laid out over `bars` bars of 4/4: lengths in beats that add up to bars × 4. Each chord
 * gets the same whole number of bars, half bars or beats (the largest that fits them all), and the
 * rest of the loop goes, one unit each, to chords spread evenly over it; where the spread starts
 * varies (rng), so the longer chords fall in different places. More chords than beats: a beat each
 * (the loop runs longer than asked).
 */
export function fitBars(n, bars, rng = Math.random) {
  if (n < 1) return [];
  const total = Math.max(1, bars) * 16; // in 16ths
  const unit = [16, 8, 4].find((u) => n <= total / u) || 4;
  const units = Math.max(n, Math.floor(total / unit));
  const each = Math.floor(units / n);
  const extra = units - each * n;
  const lens = new Array(n).fill(each);
  if (extra) {
    // The extras spread evenly, from a varying start: 5 chords in 8 bars, 2 1 2 1 2 or 1 2 1 2 2…
    const from = Math.floor(rng() * n);
    for (let k = 0; k < extra; k++) lens[(Math.floor((k * n) / extra) + from) % n]++;
  }
  return lens.map((l) => (l * unit) / 4);
}

/** A length in beats, as it reads: 4, 1½, ¾, 2¼… */
export function beatsLabel(b) {
  const whole = Math.floor(b + 1e-9);
  const frac = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[Math.round((b - whole) * 4) / 4] || '';
  const text = `${whole || (frac ? '' : '0')}${frac}`;
  return `${text} beat${b === 1 ? '' : 's'}`;
}

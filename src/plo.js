// PLO (Pot-Limit Omaha) starting hands for the Sequencer: four cards dealt at random, rated,
// and turned into the sequencer's four steps. The better the hand, the more consonant the steps.
// Pure.

export const RANKS = '23456789TJQKA';
export const SUITS = ['♠', '♥', '♦', '♣'];

/** A card's label: rank and suit (e.g. A♠). Ranks are 2–14, suits 0–3. */
export const cardName = (c) => `${RANKS[c.rank - 2]}${SUITS[c.suit]}`;

/** Four cards from a shuffled deck. */
export function dealHand(rng = Math.random) {
  const deck = [];
  for (let suit = 0; suit < 4; suit++) for (let rank = 2; rank <= 14; rank++) deck.push({ rank, suit });
  const hand = [];
  for (let i = 0; i < 4; i++) hand.push(deck.splice(Math.floor(rng() * deck.length), 1)[0]);
  return hand.sort((a, b) => b.rank - a.rank || a.suit - b.suit);
}

/**
 * A raw rating of a PLO starting hand, in the spirit of the usual point counts: high pairs,
 * suitedness (double-suited best, the nut flush draw more), connected ranks (rundowns), high
 * cards; trips and quads, three or four of a suit and gaps count against it.
 */
export function rawScore(hand) {
  const byRank = new Map();
  const bySuit = new Map();
  for (const c of hand) {
    byRank.set(c.rank, (byRank.get(c.rank) || 0) + 1);
    if (!bySuit.has(c.suit)) bySuit.set(c.suit, []);
    bySuit.get(c.suit).push(c.rank);
  }
  let s = 0;
  // Pairs: the higher the better. Trips and quads waste cards.
  for (const [rank, n] of byRank) {
    if (n === 2) s += rank >= 10 ? rank * 1.4 : rank * 0.9;
    else if (n === 3) s += rank * 0.6 - 8;
    else if (n === 4) s -= 20;
  }
  // Suits: each suited pair of cards is a flush draw (the ace's the nut one).
  let suited = 0;
  for (const ranks of bySuit.values()) {
    if (ranks.length >= 2) {
      suited++;
      s += 8 + (Math.max(...ranks) === 14 ? 5 : Math.max(...ranks) >= 12 ? 2 : 0);
      if (ranks.length === 3) s -= 4; // a card of the suit wasted
      if (ranks.length === 4) s -= 10;
    }
  }
  if (suited === 2) s += 4; // double-suited
  // Connectedness: distinct ranks close together make straights (the ace connects low too).
  const ranks = [...byRank.keys()].sort((a, b) => b - a);
  for (let i = 0; i + 1 < ranks.length; i++) {
    const gap = ranks[i] - ranks[i + 1];
    s += gap === 1 ? 6 : gap === 2 ? 4 : gap === 3 ? 2 : gap >= 5 ? -2 : 0;
  }
  if (ranks.length === 4 && ranks[0] - ranks[3] <= 4) s += 6; // a rundown
  // High cards.
  for (const r of ranks) if (r >= 10) s += (r - 9) * 1.2;
  return s;
}

// The raw ratings of many random hands, sorted: a hand's strength is its percentile among them.
let table = null;
function ratingTable() {
  if (table) return table;
  let seed = 12345;
  const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
  table = Array.from({ length: 20000 }, () => rawScore(dealHand(rng))).sort((a, b) => a - b);
  return table;
}

/** How good the hand is, 0 (the worst) to 1 (the best): its percentile among all hands. */
export function handStrength(hand) {
  const t = ratingTable();
  const s = rawScore(hand);
  let lo = 0;
  let hi = t.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (t[mid] < s) lo = mid + 1; else hi = mid; }
  return Math.min(1, lo / t.length);
}

/** A few words on the hand: double-suited, rundown, pairs… */
export function describeHand(hand) {
  const words = [];
  const counts = new Map();
  for (const c of hand) counts.set(c.rank, (counts.get(c.rank) || 0) + 1);
  const pairs = [...counts].filter(([, n]) => n === 2).map(([r]) => RANKS[r - 2]);
  if ([...counts.values()].includes(4)) words.push('quads');
  else if ([...counts.values()].includes(3)) words.push('trips');
  else if (pairs.length === 2) words.push('two pairs');
  else if (pairs.length === 1) words.push(`pair of ${pairs[0]}s`);
  const suits = new Map();
  for (const c of hand) suits.set(c.suit, (suits.get(c.suit) || 0) + 1);
  const suitedGroups = [...suits.values()].filter((n) => n >= 2).length;
  words.push(suitedGroups === 2 ? 'double-suited' : suitedGroups === 1 ? 'single-suited' : 'rainbow');
  const ranks = [...counts.keys()].sort((a, b) => b - a);
  if (ranks.length === 4 && ranks[0] - ranks[3] <= 4) words.push('rundown');
  return words.join(', ');
}

/**
 * How consonant an offset really is. A step's offset is added to whatever the arp plays, which is
 * any tone of the chord, so an interval is only as consonant as where it lands: +4 from the root of
 * a major chord is its 3rd, but from a minor chord's root it rubs against the minor 3rd, and from a
 * major chord's 3rd it's a ♯5. So each offset is scored over every tone of the common chords
 * (major, minor, 7th, major 7th, minor 7th, sus4): 1 when it lands on a chord tone, ½ on a tension a
 * whole step from the chord's tones (a 9th, an 11th), 0 a half step from one (a clash).
 */
const CHORD_SHAPES = [[0, 4, 7], [0, 3, 7], [0, 4, 7, 10], [0, 4, 7, 11], [0, 3, 7, 10], [0, 5, 7]];
export function offsetConsonance(offset) {
  let sum = 0;
  let n = 0;
  for (const chord of CHORD_SHAPES) {
    for (const tone of chord) {
      const pc = (((tone + offset) % 12) + 12) % 12;
      n++;
      if (chord.includes(pc)) sum += 1;
      else if (!chord.some((t) => [1, 11].includes((((pc - t) % 12) + 12) % 12))) sum += 0.5;
    }
  }
  return sum / n;
}
/**
 * The offsets from −12 to +24, most consonant first by that score: octaves (always a chord tone),
 * then fifths and fourths, minor thirds and sixths, whole steps and minor 7ths, major thirds and
 * sixths, then the tritone, and last the half steps and major 7ths. Ties go to the smaller move.
 */
export const CONSONANCE = Array.from({ length: 37 }, (_, i) => i - 12)
  .map((o) => [o, offsetConsonance(o)])
  .sort((a, b) => b[1] - a[1] || Math.abs(a[0]) - Math.abs(b[0]) || b[0] - a[0])
  .map(([o]) => o);
const WINDOW = 7;

/** The tier's name for a strength. */
export const tierOf = (s) => (s >= 0.9 ? 'premium' : s >= 0.7 ? 'strong' : s >= 0.45 ? 'playable' : s >= 0.2 ? 'marginal' : 'trash');

/**
 * The sequencer's steps for a hand: four steps, one a card (high to low). Each card's rank picks
 * an interval from a window of the consonance ladder that the hand's strength sets: a premium hand
 * draws from octaves and fifths (and starts on the note itself), a trash hand from half steps and
 * major 7ths. A pair plays the same interval twice. Higher cards are
 * louder; in a weak hand a card of a suit alone in it sits out (a rest).
 */
export function handSteps(hand, strength = handStrength(hand)) {
  const start = Math.round((1 - strength) * (CONSONANCE.length - WINDOW));
  const window = CONSONANCE.slice(start, start + WINDOW);
  const suitCount = new Map();
  for (const c of hand) suitCount.set(c.suit, (suitCount.get(c.suit) || 0) + 1);
  return hand.map((c, i) => {
    let offset = window[(c.rank * 5) % window.length];
    if (i === 0 && strength >= 0.5) offset = 0; // a good hand starts on the note
    const volume = Math.round(55 + ((c.rank - 2) / 12) * 45);
    const on = !(strength < 0.3 && suitCount.get(c.suit) === 1 && i > 0);
    return { offset, volume, on };
  });
}

/** How consonant a set of steps is, 0–1: the mean of their places on the ladder (for checks). */
export function consonanceOf(steps) {
  const place = (o) => { const i = CONSONANCE.indexOf(o); return i < 0 ? CONSONANCE.length : i; };
  return 1 - steps.reduce((s, st) => s + place(st.offset), 0) / (steps.length * (CONSONANCE.length - 1));
}

/**
 * The Mic catcher: sounds caught from a microphone while the track plays, and played back into
 * it. This file is the pure part (tested): hearing where a sound starts and ends in the mic's
 * stream (with the track's own sound, coming back from speakers, kept out), what it is (a hit,
 * a pitched tone or a long texture, and for a hit which drum it's most like), and where it
 * plays in the bar.
 */
import { drumFeatures, guessDrumRow } from './drumsort.js?v=534';
import { pitchTrack, notesFromTrack } from './sing.js?v=534';

/**
 * The audio thread's side: the microphone on input 0, the app's own output on input 1. Every
 * 2048 frames it hands over the mic (mono) with its start frame, and the output's loudness
 * (RMS) per 128-frame block, so the catcher can tell the track coming back from the speakers
 * from a new sound.
 */
export const MIC_WORKLET = `
class MicCatcher extends AudioWorkletProcessor {
  constructor() { super(); this.mic = new Float32Array(2048); this.out = new Float32Array(16); this.n = 0; this.b = 0; this.start = 0; }
  process(inputs) {
    const m = inputs[0], o = inputs[1];
    const len = (m && m[0] && m[0].length) || 128;
    if (this.n === 0) this.start = currentFrame;
    for (let i = 0; i < len; i++) {
      let v = 0;
      if (m && m.length) { for (let c = 0; c < m.length; c++) v += m[c][i]; v /= m.length; }
      this.mic[this.n + i] = v;
    }
    let e = 0, k = 0;
    if (o && o.length) for (let c = 0; c < o.length; c++) for (let i = 0; i < o[c].length; i++) { e += o[c][i] * o[c][i]; k++; }
    this.out[this.b++] = k ? Math.sqrt(e / k) : 0;
    this.n += len;
    if (this.n + len > 2048) {
      this.port.postMessage({ frame: this.start, mic: this.mic.slice(0, this.n), out: this.out.slice(0, this.b) });
      this.n = 0; this.b = 0;
    }
    return true;
  }
}
registerProcessor('mic-catcher', MicCatcher);
`;

/** What's kept from before a sound starts (s), so its attack is whole: playback starts this much early. */
export const PRE_ROLL = 0.008;
const HOP = 128; // the detector's step (frames): ~3 ms
const db = (x) => 20 * Math.log10(Math.max(1e-9, x));
const undb = (d) => 10 ** (d / 20);

/**
 * Hears separate sounds in a stream of mic audio. push() takes each block from the worklet and
 * gives back the sounds that have ended: [{start, end (absolute frames), peak, x (Float32Array,
 * faded in and out)}].
 *
 * A sound starts where the level jumps above both the room's noise floor (by more as Sensitivity
 * goes down) and, with no headphones, what the track's own sound coming back from the speakers
 * would be: how much of the output reaches the mic is learned as it plays, so with the volume
 * down only a sound louder than that is caught. It ends when it has died away 30 dB (or at a new
 * hit, or after `maxSec`).
 */
export class Catcher {
  constructor({ sr = 48000, sense = 0.5, headphones = true, maxSec = 2, ringSec = 4 } = {}) {
    this.sr = sr;
    this.sense = sense;
    this.headphones = headphones;
    this.maxLen = Math.round(maxSec * sr);
    this.ring = new Float32Array(Math.round(ringSec * sr));
    this.end = 0; // absolute frame just after the latest sample in the ring
    this.floor = 1e-4; // the room's noise (RMS)
    this.bleed = 0; // how much of the output reaches the mic (mic RMS ÷ output RMS, learned)
    this.outHist = []; // the output's recent loudness, per hop (the last ~0.4 s: speakers and Bluetooth lag)
    this.eh = []; // the mic's energy per hop, the last few
    this.oh = []; // the output's
    this.ratios = []; // mic ÷ output level, the last few seconds
    this.sinceSort = 0;
    this.ev = null; // the sound being heard: {start, peak, quiet, level}
    this.cool = 0; // hops before another sound can start
    this.level = 0; // the latest mic level (for a meter)
    this.carry = new Float32Array(0); // mic samples short of a whole hop
    this.carryStart = 0;
    this.warm = Math.round(0.3 * sr / HOP); // hops spent only learning the room's noise, at the start
    this.over = 0; // hops in a row above the threshold (a sound that comes in gently)
    this.overAt = 0;
    this.armed = true; // it has been quiet since the last sound (so a drone isn't caught over and over)
    this.envs = []; // [mic, output] levels every 8 hops, the last 4 s: whether they move together
    this.envN = 0;
  }

  /**
   * Whether the mic is hearing the track (speakers on, though Headphones is ticked): its level
   * follows the output's, a moment later, over the last few seconds.
   */
  leaking() {
    const n = this.envs.length;
    if (n < 150) return false;
    const L = 20; // lags to try (~21 ms each)
    const o = this.envs.slice(0, n - L).map((e) => e[1]);
    const mo = o.reduce((a, b) => a + b, 0) / o.length;
    const so = Math.sqrt(o.reduce((a, b) => a + (b - mo) ** 2, 0));
    if (so / Math.sqrt(o.length) < 1e-3) return false; // (nothing much playing, or nothing moving)
    for (let lag = 0; lag < L; lag++) {
      const m = o.map((_, i) => this.envs[i + lag][0]);
      const mm = m.reduce((a, b) => a + b, 0) / m.length;
      const sm = Math.sqrt(m.reduce((a, b) => a + (b - mm) ** 2, 0));
      if (sm / Math.sqrt(m.length) < 3e-4) continue; // (nothing moving there)
      const dot = m.reduce((a, b, i) => a + (b - mm) * (o[i] - mo), 0);
      if (dot / (sm * so) > 0.75) return true;
    }
    return false;
  }

  /** The level (RMS) a new sound has to beat just now. */
  threshold() {
    const over = 22 - 16 * Math.min(1, Math.max(0, this.sense)); // dB above the noise: 22 (low) … 6 (high)
    let t = Math.max(this.floor * undb(over), undb(-62));
    if (!this.headphones && this.outHist.length) {
      const out = Math.max(...this.outHist);
      t = Math.max(t, out * this.bleed * undb(over * 0.5 + 6));
    }
    return t;
  }

  /** Through speakers: the track is sounding and it hasn't yet heard enough of it (~1.5 s) to know it from a new sound. */
  learning() {
    return !this.headphones && this.ratios.length < 1.5 * this.sr / HOP && Math.max(0, ...this.outHist) > 1e-3;
  }

  push(mic, frame, outRms = null) {
    // Into the ring.
    const R = this.ring.length;
    for (let i = 0; i < mic.length; i++) this.ring[(frame + i) % R] = mic[i];
    this.end = frame + mic.length;
    // Whole hops, with anything left from the last block in front.
    let x = mic;
    let x0 = frame;
    if (this.carry.length && this.carryStart + this.carry.length === frame) {
      x = new Float32Array(this.carry.length + mic.length);
      x.set(this.carry);
      x.set(mic, this.carry.length);
      x0 = this.carryStart;
    }
    const found = [];
    let i = 0;
    for (; i + HOP <= x.length; i += HOP) {
      let e = 0;
      for (let j = i; j < i + HOP; j++) e += x[j] * x[j];
      const rms = Math.sqrt(e / HOP);
      const o = outRms?.length ? outRms[Math.max(0, Math.min(outRms.length - 1, Math.floor((x0 + i - frame) / 128)))] || 0 : 0;
      const done = this.hop(rms, o, x0 + i, x, i);
      if (done) found.push(done);
    }
    this.carry = x.slice(i);
    this.carryStart = x0 + i;
    return found;
  }

  hop(rms, out, at, x, i) {
    // Levels over the last ~21 ms (a low note's single cycle can be longer than a hop).
    const W = 8;
    const prevLvl = this.eh.length ? Math.sqrt(this.eh.reduce((a, b) => a + b, 0) / this.eh.length) : 0;
    this.eh.push(rms * rms);
    if (this.eh.length > W) this.eh.shift();
    const lvl = Math.sqrt(this.eh.reduce((a, b) => a + b, 0) / this.eh.length);
    this.oh.push(out * out);
    if (this.oh.length > W) this.oh.shift();
    this.outHist.push(Math.sqrt(this.oh.reduce((a, b) => a + b, 0) / this.oh.length));
    if (this.outHist.length > Math.round(0.4 * this.sr / HOP)) this.outHist.shift();
    this.level = lvl;
    if (++this.envN % W === 0) {
      this.envs.push([lvl, this.outHist[this.outHist.length - 1]]);
      if (this.envs.length > Math.round(4 * this.sr / HOP / W)) this.envs.shift();
    }
    // How much of the output comes back: the mic's level against the output's (its loudest just
    // before: the sound takes a while to come back), high in the last few seconds' spread (a new
    // sound now and then hardly moves it).
    if (!this.headphones) {
      const maxOut = Math.max(...this.outHist);
      if (maxOut > 1e-3) {
        this.ratios.push(lvl / maxOut);
        if (this.ratios.length > Math.round(4 * this.sr / HOP)) this.ratios.shift();
        if (++this.sinceSort >= 64 && this.ratios.length > 64) {
          this.sinceSort = 0;
          const s = [...this.ratios].sort((p, q) => p - q);
          this.bleed = s[Math.floor(s.length * 0.9)];
        }
      }
    }
    if (this.warm > 0) {
      this.warm--;
      this.floor = this.warmed ? this.floor * 0.95 + lvl * 0.05 : Math.max(1e-5, lvl);
      this.warmed = true;
      return null;
    }
    const thr = this.threshold();
    let done = null;
    if (lvl > thr) { if (!this.over++) this.overAt = at; } else { this.over = 0; if (!this.ev) this.armed = true; }
    if (this.ev) {
      const ev = this.ev;
      ev.peak = Math.max(ev.peak, lvl);
      const len = at + HOP - ev.start;
      ev.quiet = lvl < ev.peak * undb(-30) || lvl < this.floor * 1.5 ? ev.quiet + 1 : 0;
      // A new hit on top of a decaying one: the first ends here (and the new one starts).
      const reattack = len > 0.06 * this.sr && rms > 3 * Math.max(prevLvl, 1e-6) && rms > thr && rms > ev.peak * undb(-12);
      if (ev.quiet >= 8 || len >= this.maxLen || reattack) {
        done = this.finish(ev, at + (reattack ? 0 : HOP));
        this.ev = null;
        if (reattack) this.begin(rms, at, x, i);
      }
    } else {
      if (this.cool > 0) this.cool--;
      else if (this.learning()) { /* (the track is playing, and how much of it comes back isn't known yet) */ }
      else if (rms > thr && rms > 2 * Math.max(prevLvl, 1e-6)) this.begin(rms, at, x, i);
      else if (this.armed && this.over >= 12) {
        // It came in gently (a sung note, a breath): from where it rose above the rest.
        this.ev = { start: this.overAt, peak: lvl, quiet: 0 };
        this.armed = false;
      }
      // Between sounds: the room's noise (learned down fast, up slowly).
      if (!this.ev) {
        this.floor = lvl < this.floor ? this.floor * 0.8 + lvl * 0.2 : this.floor + (lvl - this.floor) * 0.003;
        this.floor = Math.max(1e-5, this.floor);
      }
    }
    return done;
  }

  begin(rms, at, x, i) {
    // Exactly where in the hop it starts: the first sample at a quarter of the hop's peak.
    let pk = 0;
    for (let j = i; j < i + HOP; j++) pk = Math.max(pk, Math.abs(x[j]));
    let k = i;
    while (k < i + HOP - 1 && Math.abs(x[k]) < pk * 0.25) k++;
    this.ev = { start: at + (k - i), peak: rms, quiet: 0 };
    this.armed = false;
  }

  finish(ev, end) {
    this.cool = Math.round(0.03 * this.sr / HOP);
    if (end - ev.start < 0.04 * this.sr) return null; // too short to be anything (a click)
    const pre = Math.round(PRE_ROLL * this.sr);
    const from = Math.max(ev.start - pre, this.end - this.ring.length);
    const n = end - from;
    const out = new Float32Array(n);
    const R = this.ring.length;
    for (let k = 0; k < n; k++) out[k] = this.ring[(from + k) % R];
    const fin = Math.min(n, pre + 1);
    for (let k = 0; k < fin; k++) out[k] *= k / fin;
    const fo = Math.min(n, Math.round(0.015 * this.sr));
    for (let k = 0; k < fo; k++) out[n - 1 - k] *= k / fo;
    let peak = 0;
    for (let k = 0; k < n; k++) peak = Math.max(peak, Math.abs(out[k]));
    return { start: ev.start, end, peak, x: out };
  }
}

// ---------------------------------------------------------------- What it is

/** Which part a drum row plays: 'low' (kick, low tom), 'back' (snare, clap, rim), 'hat' (the metal), 'perc'. */
export function roleOf(row) {
  if (row === 'u_kick' || row === 'u_tomlo') return 'low';
  if (row === 'u_snare' || row === 'u_clap' || row === 'u_rim') return 'back';
  if (row === 'u_chh' || row === 'u_ohh' || row === 'u_cymbal') return 'hat';
  return 'perc';
}

const pitchOf = (x, sr) => (x.length / sr >= 0.08 ? pitchTrack(x, sr, { hopSec: 0.015, minHz: 60, maxHz: 1500 }) : []);
const toHz = (m) => 440 * 2 ** ((m - 69) / 12);

/**
 * What a caught sound is: {kind: 'hit' | 'tone' | 'texture', row (the drum it's most like),
 * role, midi (its pitch, or null), dur (s), peak}. A tone holds one pitch for a while (a sung
 * or whistled note, a plucked string); a texture is long and unpitched (a breath, a rattle, a
 * crowd); everything else is a hit.
 */
export function analyzeCatch(x, sr, track = pitchOf(x, sr)) {
  const dur = x.length / sr;
  let peak = 0;
  for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]));
  const f = drumFeatures(x, sr);
  const row = guessDrumRow(f) || 'u_snare';
  // The pitch, where it holds: the median of the voiced frames, if most of the sound is voiced.
  let midi = null;
  let voiced = 0;
  if (track.length) {
    const loud = track.filter((t) => t.rms > 0);
    const v = loud.map((t) => t.midi).filter((m) => m != null).sort((a, b) => a - b);
    voiced = loud.length ? v.length / loud.length : 0;
    if (v.length >= 4 && voiced >= 0.5) {
      const med = v[Math.floor(v.length / 2)];
      const steady = v.filter((m) => Math.abs(m - med) < 1).length / v.length;
      if (steady >= 0.6) midi = med;
    }
  }
  if (midi == null && f && f.tonal > 0.8 && f.f0 >= 60 && f.f0 <= 1500) midi = 69 + 12 * Math.log2(f.f0 / 440);
  const ring = f?.ring ?? dur;
  // How long it holds up (within 20 dB of its loudest, in 20 ms windows): a texture keeps going.
  const w = Math.max(1, Math.round(sr * 0.02));
  const lv = [];
  for (let i = 0; i + w <= x.length; i += w) { let e = 0; for (let j = i; j < i + w; j++) e += x[j] * x[j]; lv.push(Math.sqrt(e / w)); }
  const top = Math.max(0, ...lv);
  const sustain = lv.filter((v) => v > top * 0.1).length * w / sr;
  let kind = 'hit';
  // (a short, deep thud has a pitch too, but it's a drum: below ~A2, a tone has to be held)
  const thud = midi != null && midi < 45 && sustain < 0.35;
  if (midi != null && !thud && dur >= 0.18 && (voiced >= 0.5 || ring > 0.15)) kind = 'tone';
  else if (dur >= 0.6 && sustain >= 0.45) kind = 'texture';
  return { kind, row, role: roleOf(row), midi: midi == null ? null : Math.round(midi * 100) / 100, hz: midi == null ? 0 : toHz(midi), dur, sustain, peak };
}

/**
 * What was caught in `x`: [{at (s into it), x, …analyzeCatch}]. Mostly one sound; a melody sung
 * without a break (two or more held notes making up most of it) comes apart into its notes.
 */
export function hearCatch(x, sr) {
  const track = pitchOf(x, sr);
  const notes = notesFromTrack(track, { minDur: 0.12 });
  const held = notes.reduce((a, n) => a + n.end - n.start, 0);
  if (notes.length < 2 || held < 0.7 * x.length / sr) return [{ at: 0, x, ...analyzeCatch(x, sr, track) }];
  return notes.map((n, k) => {
    const from = k ? Math.max(0, Math.round((n.start - PRE_ROLL) * sr)) : 0;
    const to = k < notes.length - 1 ? Math.round(notes[k + 1].start * sr) : x.length;
    const y = x.slice(from, to);
    const fade = (len, at) => { const m = Math.min(y.length, Math.round(len * sr)); for (let i = 0; i < m; i++) y[at(i)] *= i / m; };
    if (k) fade(PRE_ROLL, (i) => i);
    if (to < x.length) fade(0.015, (i) => y.length - 1 - i);
    let peak = 0;
    for (const v of y) peak = Math.max(peak, Math.abs(v));
    const row = guessDrumRow(drumFeatures(y, sr)) || 'u_snare';
    const dur = y.length / sr;
    return { at: from / sr, x: y, kind: 'tone', row, role: roleOf(row), midi: Math.round(n.midi * 100) / 100, hz: toHz(n.midi), dur, sustain: dur, peak };
  });
}

// ---------------------------------------------------------------- Pitch

/** The pitch classes of a chord: root (0–11) and its intervals. */
export const chordPcs = (root, intervals) => [...new Set(intervals.map((i) => (root + i) % 12))];

/** The nearest pitch to `midi` whose class is in `pcs` (ties go down). */
export function nearestIn(midi, pcs) {
  if (!pcs?.length) return Math.round(midi);
  let best = null;
  for (let d = 0; d <= 6; d++) {
    for (const m of [Math.round(midi) - d, Math.round(midi) + d]) {
      if (pcs.includes(((m % 12) + 12) % 12) && (best == null || Math.abs(m - midi) < Math.abs(best - midi))) best = m;
    }
    if (best != null) return best;
  }
  return Math.round(midi);
}

/** The `k`-th note of `pcs` above (or, k < 0, below) `midi` (itself one of them). */
export function stepIn(midi, pcs, k) {
  if (!pcs?.length || !k) return midi;
  let m = midi;
  let left = Math.abs(k);
  const dir = Math.sign(k);
  while (left > 0) {
    m += dir;
    if (pcs.includes(((m % 12) + 12) % 12)) left--;
  }
  return m;
}

// ---------------------------------------------------------------- Where it plays

/** A repeatable 0–1 coin for a catch on a step of a bar (so a bar's choices hold if it's asked again). */
export function coin(id, bar, step, salt = 0) {
  let h = 2166136261 ^ (id * 374761393) ^ (bar * 668265263) ^ (step * 2246822519) ^ (salt * 3266489917);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Where a hit of each role sits in a bar of 16ths: its main places, and others it sometimes takes (with how likely, and how loud). */
const FITS = {
  low: { main: [0, 8], extra: [[10, 0.4, 0.8], [3, 0.2, 0.6], [14, 0.15, 0.6]] },
  back: { main: [4, 12], extra: [[7, 0.25, 0.3], [15, 0.3, 0.35], [10, 0.12, 0.3]] },
  hat: { main: [2, 6, 10, 14], extra: [[1, 0.25, 0.4], [5, 0.25, 0.4], [9, 0.25, 0.4], [13, 0.3, 0.4], [15, 0.2, 0.35]] },
};

/** The step a hit of this role goes on when there's no beat to place it by (caught while stopped). */
export const homeStep = (role) => (role === 'low' ? 0 : role === 'back' ? 4 : role === 'hat' ? 2 : 3);

/**
 * How loud a catch plays `age` bars after it was caught, with Keep `keep` bars (0: for good):
 * full, then fading over its last two bars. 0 once it's past.
 */
export function ageGain(age, keep, pinned = false) {
  if (pinned || !keep) return 1;
  if (age >= keep) return 0;
  const left = keep - age;
  return left > 2 ? 1 : left === 2 ? 0.6 : 0.3;
}

/**
 * What a catch plays in bar `bar`: [{step (0–15), offset (16ths after the step), gain (0–1), deg
 * (chord-tone steps from its own note), reverse, endOnBar}]. `place`: 'played' (on the step it
 * was played on, every bar) or 'fits' (where its kind belongs: a kick-like hit on the beat, a
 * snare-like one on the backbeat, a hat between; a tone as a little figure up the chord; a
 * texture as a swell, backwards, into every other bar).
 * `secPer16`: how long a 16th is (for a backwards swell to end on the bar line).
 */
export function barPlays(c, bar, { place = 'fits', keep = 8, secPer16 = 0.125 } = {}) {
  const age = bar - c.bar - 1; // (from the bar after the one it was caught in)
  if (age < 0) return [];
  const g = ageGain(age, keep, c.pinned);
  if (!g) return [];
  const out = [];
  const at = (step, gain, extra = {}) => out.push({ step: ((step % 16) + 16) % 16, offset: 0, gain: gain * g, deg: 0, reverse: false, endOnBar: false, ...extra });
  if (c.kind === 'texture') {
    if (place === 'played') {
      if ((bar - c.bar) % 2 === 1) at(c.step, 0.8);
    } else if ((bar - c.bar) % 2 === 1) {
      // Backwards, ending right on the next bar line.
      const len = Math.min(16, c.dur / secPer16);
      const start = 16 - len;
      at(Math.floor(start), 0.75, { offset: start - Math.floor(start), reverse: true, endOnBar: true });
    }
    return out;
  }
  if (c.kind === 'tone') {
    at(c.step, 0.85);
    if (place === 'fits') {
      // Answered up the chord: a 3rd/5th later in the bar, and now and then a step past it.
      if (coin(c.id, bar, 1) < 0.7) at(c.step + 6, 0.6, { deg: 1 });
      if (coin(c.id, bar, 2) < 0.5) at(c.step + 10, 0.5, { deg: bar % 2 ? 2 : -1 });
    }
    return out;
  }
  // A hit.
  if (place === 'played') {
    at(c.step, 0.9);
    return out;
  }
  const fit = FITS[c.role];
  if (!fit) {
    // Percussion: its own step, and an answer three or eleven 16ths on.
    at(c.step, 0.85);
    if (coin(c.id, bar, 3) < 0.45) at(c.step + 3, 0.5);
    if (coin(c.id, bar, 4) < 0.35) at(c.step + 11, 0.45);
    return out;
  }
  // Its main places (a hat caught on an on-beat stays off the beats anyway), and sometimes a few more.
  for (const s of fit.main) at(s, s === fit.main[0] ? 0.9 : 0.8);
  for (const [s, p, v] of fit.extra) if (coin(c.id, bar, s, 7) < p) at(s, v);
  return out;
}

/**
 * Where a new catch goes among `list` (at most `max`): added, or in place of the oldest one not
 * kept (📌) of its own kind (or role) when there are already two of those, else of the oldest
 * not kept. Returns the new list (or the same one, when everything is kept).
 */
export function placeCatch(list, c, max = 8) {
  if (list.length < max) return [...list, c];
  const same = (x) => x.kind === c.kind && (c.kind !== 'hit' || x.role === c.role);
  const free = list.filter((x) => !x.pinned);
  if (!free.length) return list;
  const pool = free.filter(same).length >= 2 ? free.filter(same) : free;
  const old = pool.reduce((a, b) => (b.born < a.born ? b : a));
  return list.map((x) => (x === old ? c : x));
}

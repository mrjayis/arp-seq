// Sing a line: a monophonic vocal take (sung along to a click) turned into notes, then into
// MIDI. Pitch by pYIN (YIN, de Cheveigné & Kawahara, made probabilistic with a pitch HMM by
// Mauch & Dixon), every 10 ms, on the voice taken down to 16 kHz;
// the moments the click sounds are skipped, so its bleed into the microphone isn't heard as
// notes. Frames are joined into notes (short dips in voicing bridged, a pitch jump starting a
// new note), then placed on the beat grid and, if asked, on the key's scale. Pure (unit-tested).

const ANALYSIS_RATE = 16000;

/** Mono, at about 16 kHz (averaging each group of samples: also a gentle low-pass). */
export function downsample(samples, sampleRate) {
  const factor = Math.max(1, Math.round(sampleRate / ANALYSIS_RATE));
  const out = new Float32Array(Math.floor(samples.length / factor));
  for (let i = 0; i < out.length; i++) {
    let s = 0;
    for (let k = 0; k < factor; k++) s += samples[i * factor + k];
    out[i] = s / factor;
  }
  return { samples: out, rate: sampleRate / factor };
}

/**
 * YIN on `x` from `at`: the fundamental in Hz and how clearly periodic it is (0..1: 1 a pure
 * tone), searching `minHz`..`maxHz` with an integration window of `win` samples.
 */
export function yin(x, at, rate, { minHz = 55, maxHz = 1100, win = 400, threshold = 0.15 } = {}) {
  const maxTau = Math.min(Math.floor(rate / minHz), x.length - at - win - 1);
  const minTau = Math.max(2, Math.floor(rate / maxHz));
  if (maxTau <= minTau) return { hz: 0, clarity: 0 };
  const d = new Float64Array(maxTau + 1);
  for (let tau = 1; tau <= maxTau; tau++) {
    let s = 0;
    for (let i = at; i < at + win; i++) { const v = x[i] - x[i + tau]; s += v * v; }
    d[tau] = s;
  }
  // The cumulative mean normalized difference; the first dip under the threshold is the period.
  let run = 0;
  const cm = new Float64Array(maxTau + 1);
  cm[0] = 1;
  for (let tau = 1; tau <= maxTau; tau++) { run += d[tau]; cm[tau] = run ? (d[tau] * tau) / run : 1; }
  let tau = -1;
  for (let t = minTau; t <= maxTau; t++) {
    if (cm[t] < threshold) { while (t + 1 <= maxTau && cm[t + 1] < cm[t]) t++; tau = t; break; }
  }
  if (tau < 0) {
    // No clear dip: the best one, if it's good enough to count at all.
    let best = minTau;
    for (let t = minTau; t <= maxTau; t++) if (cm[t] < cm[best]) best = t;
    if (cm[best] > 0.35) return { hz: 0, clarity: 1 - cm[best] };
    tau = best;
  }
  // Between samples: a parabola through the dip.
  const a = cm[tau - 1] ?? cm[tau];
  const b = cm[tau];
  const c = cm[tau + 1] ?? cm[tau];
  const den = a - 2 * b + c;
  const shift = den ? Math.max(-1, Math.min(1, (a - c) / (2 * den))) : 0;
  return { hz: rate / (tau + shift), clarity: 1 - b };
}

const toMidi = (hz) => 69 + 12 * Math.log2(hz / 440);

// ---- pYIN (Mauch & Dixon, 2014): for each frame, every dip of YIN's difference function is
// a candidate, weighted by how likely it is under a spread of thresholds (a Beta(2, 18) prior)
// rather than one fixed cut-off; then a hidden Markov model over pitch (20-cent steps, voiced
// or not) finds the most likely path through them all with Viterbi. Octave slips and one-frame
// glitches lose to the path around them, and a note held through vibrato or a breath stays one
// line. The frames skipped for the click are given no evidence either way, so the path carries
// on through them.

const BETA = (() => {
  // Beta(2, 18) over thresholds 0.01 … 1.00, normalised.
  const w = Array.from({ length: 100 }, (_, k) => { const t = (k + 1) / 100; return t * (1 - t) ** 17; });
  const sum = w.reduce((a, b) => a + b, 0);
  return w.map((v) => v / sum);
})();

/** YIN's cumulative mean normalised difference for the frame at `at`. */
function cmnd(x, at, rate, minHz, maxHz, win) {
  const maxTau = Math.min(Math.floor(rate / minHz), x.length - at - win - 1);
  const minTau = Math.max(2, Math.floor(rate / maxHz));
  if (maxTau <= minTau + 2) return null;
  const cm = new Float64Array(maxTau + 2);
  let run = 0;
  cm[0] = 1;
  for (let tau = 1; tau <= maxTau + 1 && at + win + tau < x.length; tau++) {
    let d = 0;
    for (let i = at; i < at + win; i++) { const v = x[i] - x[i + tau]; d += v * v; }
    run += d;
    cm[tau] = run ? (d * tau) / run : 1;
  }
  return { cm, minTau, maxTau };
}

/** A frame's pitch candidates [{hz, p}]: each dip, with the share of thresholds that pick it. */
export function pyinCandidates(x, at, rate, { minHz = 55, maxHz = 1100, win = 400 } = {}) {
  const f = cmnd(x, at, rate, minHz, maxHz, win);
  if (!f) return [];
  const { cm, minTau, maxTau } = f;
  const troughs = [];
  for (let t = minTau; t <= maxTau; t++) if (cm[t] < cm[t - 1] && cm[t] <= cm[t + 1]) troughs.push(t);
  if (!troughs.length) return [];
  let globalMin = troughs[0];
  for (const t of troughs) if (cm[t] < cm[globalMin]) globalMin = t;
  const mass = new Map();
  BETA.forEach((w, k) => {
    const thr = (k + 1) / 100;
    const first = troughs.find((t) => cm[t] < thr);
    // None under it: a little for the deepest dip (pYIN's "absolute minimum" prior).
    const pick = first ?? globalMin;
    mass.set(pick, (mass.get(pick) || 0) + w * (first === undefined ? 0.01 : 1));
  });
  return [...mass].map(([tau, p]) => {
    const a = cm[tau - 1];
    const b = cm[tau];
    const c = cm[tau + 1];
    const den = a - 2 * b + c;
    const shift = den ? Math.max(-1, Math.min(1, (a - c) / (2 * den))) : 0;
    return { hz: rate / (tau + shift), p };
  });
}

/**
 * The most likely pitch path through per-frame candidates (or `null`: no evidence, a click):
 * Viterbi over pitch bins of `cents`, each voiced or unvoiced. Returns a pitch in Hz, or 0
 * for unvoiced, per frame.
 */
export function viterbiPitch(frames, { minHz = 55, maxHz = 1100, cents = 20, maxJump = 4.3, switchProb = 0.01 } = {}) {
  const nb = Math.ceil((1200 * Math.log2(maxHz / minHz)) / cents) + 1;
  const binOf = (hz) => Math.round((1200 * Math.log2(hz / minHz)) / cents);
  const hzOf = (b) => minHz * 2 ** ((b * cents) / 1200);
  // Pitch moves per frame: a triangle up to `maxJump` semitones either way.
  const W = Math.max(1, Math.round((maxJump * 100) / cents));
  const tri = Array.from({ length: 2 * W + 1 }, (_, k) => W + 1 - Math.abs(k - W));
  const triSum = tri.reduce((a, b) => a + b, 0);
  const logTri = tri.map((v) => Math.log(v / triSum));
  const stay = Math.log(1 - switchProb);
  const swap = Math.log(switchProb);
  const S = 2 * nb; // states: voiced bins 0..nb-1, unvoiced nb..2nb-1
  const F = frames.length;
  if (!F) return [];
  const back = new Int32Array(F * S);
  let prev = new Float64Array(S);
  let cur = new Float64Array(S);
  const obs = new Float64Array(S);
  const observe = (cands) => {
    if (cands === null) { obs.fill(Math.log(1 / S)); return; } // no evidence (a click)
    obs.fill(0);
    let voiced = 0;
    for (const c of cands) {
      const b = binOf(c.hz);
      if (b < 0 || b >= nb) continue;
      obs[b] += c.p;
      voiced += c.p;
    }
    const un = Math.max(1e-9, (1 - Math.min(1, voiced)) / nb);
    for (let b = 0; b < nb; b++) { obs[b] = Math.log(Math.max(1e-12, obs[b])); obs[nb + b] = Math.log(un); }
  };
  observe(frames[0]);
  for (let s = 0; s < S; s++) prev[s] = obs[s] - Math.log(S);
  for (let t = 1; t < F; t++) {
    observe(frames[t]);
    for (let j = 0; j < S; j++) {
      const jv = j < nb;
      const jb = jv ? j : j - nb;
      let best = -Infinity;
      let arg = 0;
      for (let k = -W; k <= W; k++) {
        const ib = jb + k;
        if (ib < 0 || ib >= nb) continue;
        const tr = logTri[k + W];
        const sameState = (jv ? ib : nb + ib);
        const otherState = (jv ? nb + ib : ib);
        const a = prev[sameState] + tr + stay;
        if (a > best) { best = a; arg = sameState; }
        const b = prev[otherState] + tr + swap;
        if (b > best) { best = b; arg = otherState; }
      }
      cur[j] = best + obs[j];
      back[t * S + j] = arg;
    }
    [prev, cur] = [cur, prev];
  }
  let s = 0;
  for (let k = 1; k < S; k++) if (prev[k] > prev[s]) s = k;
  const path = new Array(F);
  for (let t = F - 1; t >= 0; t--) {
    path[t] = s;
    if (t > 0) s = back[t * S + s];
  }
  // Voiced: the candidate nearest the decoded bin (for the exact pitch), else the bin's centre.
  return path.map((st, t) => {
    if (st >= nb) return 0;
    const near = (frames[t] || []).filter((c) => Math.abs(binOf(c.hz) - st) <= 1).sort((p, q) => q.p - p.p)[0];
    return near ? near.hz : hzOf(st);
  });
}

/**
 * The pitch every `hopSec` (10 ms), by pYIN: [{t (s), midi or null when unvoiced, rms}].
 * `skip`: time spans [from, to] (s) to leave out (the click).
 */
export function pitchTrack(samples, sampleRate, { hopSec = 0.01, minHz = 55, maxHz = 1100, skip = [] } = {}) {
  const { samples: x, rate } = downsample(samples, sampleRate);
  const win = Math.round(rate * 0.025);
  const hop = Math.max(1, Math.round(rate * hopSec));
  const frames = [];
  let loudest = 0;
  for (let at = 0; at + win + rate / minHz + 2 < x.length; at += hop) {
    let e = 0;
    for (let i = at; i < at + win; i++) e += x[i] * x[i];
    const rms = Math.sqrt(e / win);
    loudest = Math.max(loudest, rms);
    frames.push({ t: (at + win / 2) / rate, at, rms });
  }
  const gate = Math.max(0.004, loudest * 0.1);
  const evidence = frames.map((f) => {
    if (skip.some(([a, b]) => f.t >= a && f.t <= b)) { f.skipped = true; return null; } // the click: no evidence
    if (f.rms < gate) return []; // quiet: unvoiced
    return pyinCandidates(x, f.at, rate, { minHz, maxHz, win });
  });
  const hz = viterbiPitch(evidence, { minHz, maxHz });
  frames.forEach((f, i) => {
    delete f.at;
    f.midi = !f.skipped && hz[i] > 0 && f.rms >= gate ? toMidi(hz[i]) : null;
  });
  return frames;
}

const median = (a) => { const s = [...a].sort((p, q) => p - q); return s[Math.floor(s.length / 2)]; };

/**
 * Notes from a pitch track: [{start, end (s), midi (its median pitch), level (0..1)}]. Voiced
 * frames within `jump` semitones of the note's pitch carry it on; gaps up to `bridge` seconds
 * (a consonant, a breath, a skipped click) are crossed if the pitch is the same after.
 */
export function notesFromTrack(frames, { minDur = 0.07, bridge = 0.08, jump = 0.8 } = {}) {
  const notes = [];
  let cur = null;
  let lastVoiced = -Infinity;
  let skippedFrom = null; // where a run of skipped (click) frames began
  let skippedTo = -Infinity; // and its last frame
  const finish = () => {
    if (cur && cur.end - cur.start >= minDur) notes.push({ start: cur.start, end: cur.end, midi: median(cur.pitches), level: Math.max(...cur.levels) });
    cur = null;
  };
  for (const f of frames) {
    if (f.skipped) { if (skippedFrom === null) skippedFrom = f.t; skippedTo = f.t; continue; }
    // Already sounding as the click's frames end: it began under the click (on the beat, most likely).
    const afterSkip = skippedFrom !== null && f.t - skippedTo <= 0.025 ? skippedFrom + 0.01 : null;
    skippedFrom = null;
    if (f.midi === null) {
      if (cur && f.t - lastVoiced > bridge) finish();
      continue;
    }
    if (cur && Math.abs(f.midi - median(cur.pitches.slice(-8))) > jump) finish();
    // A note sung on the beat starts under the click: from where the skipped frames began.
    if (!cur) cur = { start: afterSkip ?? f.t, end: f.t, pitches: [], levels: [] };
    cur.pitches.push(f.midi);
    cur.levels.push(f.rms);
    cur.end = f.t + 0.01;
    lastVoiced = f.t;
  }
  finish();
  const loudest = Math.max(1e-6, ...notes.map((n) => n.level));
  return notes.map((n) => ({ ...n, level: n.level / loudest }));
}

/** The pitch classes of a key's scale (major, or natural minor). */
export const keyScale = (tonic, minor) => (minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map((i) => (tonic + i) % 12);

/** The nearest note to `midi` (a float) whose pitch class is in `scale`. */
export function snapToScale(midi, scale) {
  let best = Math.round(midi);
  let dist = Infinity;
  for (let n = Math.floor(midi) - 2; n <= Math.ceil(midi) + 2; n++) {
    if (!scale.includes(((n % 12) + 12) % 12)) continue;
    const d = Math.abs(n - midi);
    if (d < dist) { dist = d; best = n; }
  }
  return best;
}

/**
 * Notes placed in the bars: [{beat, len (beats), note, vel}]. `secPerBeat` from the tempo;
 * `grid` in beats (0.25 a 16th; 0: as sung); `scale`: pitch classes to snap to (or null);
 * `octave`: octaves to move it. Notes landing on the same grid step keep the longer; each
 * ends where the next begins at the latest, and all within `bars`.
 */
export function quantizeLine(notes, { secPerBeat, grid = 0.25, bars = 2, beatsPerBar = 4, scale = null, octave = 0 }) {
  const total = bars * beatsPerBar;
  const q = (b) => (grid ? Math.round(b / grid) * grid : b);
  let out = notes.map((n) => {
    const beat = q(n.start / secPerBeat);
    const end = Math.max(beat + (grid || 0.05), q(n.end / secPerBeat));
    const pitch = scale ? snapToScale(n.midi, scale) : Math.round(n.midi);
    return { beat, len: end - beat, note: Math.max(0, Math.min(127, pitch + 12 * octave)), vel: Math.round(55 + 65 * Math.sqrt(n.level ?? 1)) };
  }).filter((n) => n.beat < total - 1e-9);
  out.sort((a, b) => a.beat - b.beat || b.len - a.len);
  out = out.filter((n, i) => i === 0 || Math.abs(n.beat - out[i - 1].beat) > 1e-9); // one note a step
  out.forEach((n, i) => {
    const next = out[i + 1] ? out[i + 1].beat : total;
    n.len = Math.max(grid || 0.05, Math.min(n.len, next - n.beat, total - n.beat));
  });
  return out;
}

/**
 * A Standard MIDI File (format 1): a tempo track, then a track per line ({name, notes:
 * [{beat, len, note, vel}]}), each on its own channel, `ppq` ticks a beat.
 */
export function encodeMidi(lines, bpm, ppq = 480) {
  const bytes = [];
  const push = (...b) => bytes.push(...b);
  const u32 = (v) => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
  const vlq = (v) => {
    const out = [v & 0x7f];
    while ((v >>= 7)) out.unshift((v & 0x7f) | 0x80);
    return out;
  };
  const text = (s) => [...new TextEncoder().encode(s)];
  const track = (events) => {
    const body = [];
    let t = 0;
    for (const e of events.sort((a, b) => a.t - b.t || a.order - b.order)) {
      body.push(...vlq(Math.max(0, e.t - t)), ...e.data);
      t = Math.max(t, e.t);
    }
    body.push(0, 0xff, 0x2f, 0);
    push(...text('MTrk'), ...u32(body.length), ...body);
  };
  push(...text('MThd'), ...u32(6), 0, 1, 0, lines.length + 1, (ppq >> 8) & 255, ppq & 255);
  const usPerBeat = Math.round(60000000 / Math.max(1, bpm));
  track([{ t: 0, order: 0, data: [0xff, 0x51, 3, (usPerBeat >> 16) & 255, (usPerBeat >> 8) & 255, usPerBeat & 255] }]);
  lines.forEach((line, ch) => {
    const c = ch % 16 === 9 ? 10 : ch % 16; // (not the drum channel)
    const name = text(line.name || `Line ${ch + 1}`);
    const events = [{ t: 0, order: 0, data: [0xff, 0x03, ...vlq(name.length), ...name] }];
    for (const n of line.notes) {
      const on = Math.round(n.beat * ppq);
      const off = Math.max(on + 1, Math.round((n.beat + n.len) * ppq));
      events.push({ t: on, order: 2, data: [0x90 | c, n.note & 127, Math.max(1, Math.min(127, n.vel ?? 100))] });
      events.push({ t: off, order: 1, data: [0x80 | c, n.note & 127, 0] });
    }
    track(events);
  });
  return new Uint8Array(bytes);
}

// ---- Clap calibration: how late what's sung arrives (Bluetooth headphones, a slow interface…).

/** Sharp onsets (claps) in a take: [{t (s), strength}], from jumps in short-time energy. */
export function onsets(samples, sampleRate, { hopSec = 0.005, minGap = 0.12 } = {}) {
  const hop = Math.max(1, Math.round(sampleRate * hopSec));
  const n = Math.floor(samples.length / hop);
  const env = new Float64Array(n);
  let prev = 0;
  for (let k = 0; k < n; k++) {
    let e = 0;
    for (let i = k * hop; i < (k + 1) * hop; i++) { const d = samples[i] - 0.97 * prev; prev = samples[i]; e += d * d; } // emphasise the attack
    env[k] = Math.log10(e / hop + 1e-10);
  }
  const rise = new Float64Array(n);
  let top = 0;
  for (let k = 2; k < n; k++) { rise[k] = Math.max(0, env[k] - Math.max(env[k - 1], env[k - 2])); top = Math.max(top, rise[k]); }
  const out = [];
  const gap = Math.round(minGap / hopSec);
  for (let k = 2; k < n - 1; k++) {
    if (rise[k] < top * 0.35 || rise[k] < rise[k - 1] || rise[k] < rise[k + 1]) continue;
    const last = out[out.length - 1];
    if (last && k - last.k < gap) { if (rise[k] > last.strength) out[out.length - 1] = { k, t: (k * hop) / sampleRate, strength: rise[k] }; continue; }
    out.push({ k, t: (k * hop) / sampleRate, strength: rise[k] });
  }
  return out.map(({ t, strength }) => ({ t, strength }));
}

/**
 * How late claps land against a click every `secPerBeat` from the start of the take: the
 * median of each clap's distance after its beat (allowing from a tenth of a beat early to
 * most of a beat late), with the spread (median absolute deviation) and how many claps there
 * were. {offset (s), spread (s), claps} or null when there aren't enough to go on.
 */
export function clapLatency(samples, sampleRate, { secPerBeat, beats }) {
  const found = onsets(samples, sampleRate);
  if (found.length < 4) return null;
  const strongest = [...found].sort((a, b) => b.strength - a.strength).slice(0, beats + 2);
  const early = 0.1 * secPerBeat;
  const offs = strongest.map((o) => (((o.t + early) % secPerBeat) + secPerBeat) % secPerBeat - early).sort((a, b) => a - b);
  const mid = offs[Math.floor(offs.length / 2)];
  const dev = offs.map((o) => Math.abs(o - mid)).sort((a, b) => a - b);
  return { offset: mid, spread: dev[Math.floor(dev.length / 2)], claps: offs.length };
}

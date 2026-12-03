// Image synth, in the manner of MetaSynth's Image Synth: a picture played as a score. Left to
// right is time (the whole width over a number of bars, looping, in tempo), bottom to top is
// pitch (a row of pixels a tuned oscillator), brightness is loudness, and colour is stereo:
// red sounds on the left, green on the right, yellow, white and blue in the middle. Pure helpers here (unit-tested), and the oscillator bank that plays it.

export const IMAGE_SCALES = {
  chromatic: 'Chromatic',
  chord: 'The chord (follows the progression)',
  key: 'The key (major / minor)',
  pentatonic: 'Pentatonic',
  wholetone: 'Whole tone',
  free: 'Free (no scale: smooth pitch)',
};
const STEPS = { chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], pentatonic: [0, 2, 4, 7, 9], wholetone: [0, 2, 4, 6, 8, 10] };

/**
 * The pitch of each row, bottom row first, as MIDI note numbers (fractional for Free):
 * `rows` steps of the scale up from `low` (on `tonic`'s scale for the key ones), or for Free,
 * spread evenly over `octaves`.
 */
/** The note of pitch classes `pcs` nearest the pitch `x` (fractional allowed; ties: the lower). */
export function snapTo(pcs, x) {
  const set = new Set(pcs.map((p) => ((p % 12) + 12) % 12));
  let best = null;
  for (let n = Math.floor(x) - 12; n <= Math.ceil(x) + 12; n++) {
    if (!set.has(((n % 12) + 12) % 12)) continue;
    if (best === null || Math.abs(n - x) < Math.abs(best - x) - 1e-9) best = n; // (ascending: a tie keeps the lower)
  }
  return best ?? Math.round(x);
}

export function rowNotes(rows, { low = 36, scale = 'chromatic', octaves = 4, tonic = 0, minor = false, chord = null } = {}) {
  if (scale === 'free') return Array.from({ length: rows }, (_, i) => low + (rows > 1 ? (i * octaves * 12) / (rows - 1) : 0));
  // The chord: each row has its own place in pitch, spread over the Octaves from the low note, and
  // sounds the chord's note nearest it (ties: the lower). So when the chord changes, every row
  // moves to the nearest note of the new one (a step or two at most), however many notes the
  // chords have, and the same chord always brings the same notes back. Rows near one chord note
  // share it.
  if (scale === 'chord' && chord?.length) {
    const pcs = chord.map((p) => ((p % 12) + 12) % 12);
    return Array.from({ length: rows }, (_, i) => snapTo(pcs, low + (rows > 1 ? (i * octaves * 12) / (rows - 1) : 0)));
  }
  if (scale === 'chord') scale = 'key'; // no chord just now: the key
  const steps = scale === 'key' ? (minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]) : STEPS[scale] || STEPS.chromatic;
  const root = scale === 'key' || scale === 'pentatonic' ? tonic : 0;
  const pcs = new Set(steps.map((s) => (s + root) % 12));
  const out = [];
  for (let n = Math.ceil(low); out.length < rows && n < 140; n++) if (pcs.has(((n % 12) + 12) % 12)) out.push(n);
  return out;
}

/**
 * The picture as amplitudes: for each column and row, the loudness on the left and on the
 * right (0..1). `rgba` is the image's pixels (w × h, top row first); rows are counted from
 * the bottom. `gamma` > 1 darkens the dim parts (more contrast), `invert` plays the dark parts,
 * and anything under `threshold` is silent.
 */
export function imageToMatrix(rgba, w, h, rows, cols, { gamma = 1.5, invert = false, threshold = 0.04 } = {}) {
  const L = new Float32Array(rows * cols);
  const R = new Float32Array(rows * cols);
  for (let c = 0; c < cols; c++) {
    const x0 = Math.floor((c * w) / cols);
    const x1 = Math.max(x0 + 1, Math.floor(((c + 1) * w) / cols));
    for (let r = 0; r < rows; r++) {
      // Row r from the bottom: image rows from (h - (r+1)·h/rows) to (h - r·h/rows).
      const y0 = Math.floor(h - ((r + 1) * h) / rows);
      const y1 = Math.max(y0 + 1, Math.floor(h - (r * h) / rows));
      let red = 0;
      let green = 0;
      let blue = 0;
      let n = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = (y * w + x) * 4;
          const a = rgba[i + 3] / 255;
          red += (rgba[i] / 255) * a;
          green += (rgba[i + 1] / 255) * a;
          blue += (rgba[i + 2] / 255) * a;
          n++;
        }
      }
      red /= n; green /= n; blue /= n;
      if (invert) { red = 1 - red; green = 1 - green; blue = 1 - blue; }
      // How loud: the brightest of the three. Where: red against green (red left, green right;
      // equal, as in yellow, white or grey, or neither, as in blue: the middle).
      const level = Math.max(red, green, blue);
      const shaped = level < threshold ? 0 : Math.pow(level, gamma);
      const left = red >= green ? 1 : red / green;
      const right = green >= red ? 1 : green / red;
      L[c * rows + r] = shaped * (red + green > 0 ? left : 1);
      R[c * rows + r] = shaped * (red + green > 0 ? right : 1);
    }
  }
  return { L, R, rows, cols };
}

// ---- Patterns to start from (drawn on a 2D canvas context, w × h).
const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const colours = ['#ffffff', '#ff3030', '#30ff30', '#ffd040'];
export const IMAGE_PATTERNS = {
  stars: 'Stars: scattered notes',
  rain: 'Rain: falling streaks',
  waves: 'Waves: gliding lines',
  sweeps: 'Sweeps: rising and falling',
  clouds: 'Clouds: soft clusters',
  steps: 'Steps: a stepped melody',
};
export function drawPattern(g, w, h, kind, seed = 7) {
  const r = rnd(seed);
  g.fillStyle = '#000';
  g.fillRect(0, 0, w, h);
  const pick = () => colours[Math.floor(r() * colours.length)];
  if (kind === 'stars') {
    for (let i = 0; i < 70; i++) { g.fillStyle = pick(); g.globalAlpha = 0.4 + 0.6 * r(); g.fillRect(r() * w, r() * h, 3 + r() * 10, 3); }
  } else if (kind === 'rain') {
    g.lineWidth = 3;
    for (let i = 0; i < 40; i++) {
      const x = r() * w; const y = r() * h * 0.6;
      g.strokeStyle = pick(); g.globalAlpha = 0.5 + 0.5 * r();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20 + r() * 30, y + 30 + r() * 60); g.stroke();
    }
  } else if (kind === 'waves') {
    g.lineWidth = 4;
    for (let k = 0; k < 4; k++) {
      g.strokeStyle = colours[k]; g.globalAlpha = 0.9;
      const base = h * (0.2 + 0.6 * r()); const amp = h * (0.05 + 0.15 * r()); const f = 1 + Math.floor(r() * 3);
      g.beginPath();
      for (let x = 0; x <= w; x += 4) { const y = base + amp * Math.sin((x / w) * Math.PI * 2 * f + k); if (x) g.lineTo(x, y); else g.moveTo(x, y); }
      g.stroke();
    }
  } else if (kind === 'sweeps') {
    g.lineWidth = 5;
    for (let k = 0; k < 6; k++) {
      g.strokeStyle = pick(); g.globalAlpha = 0.8;
      const x = (k / 6) * w; const up = r() < 0.5;
      g.beginPath(); g.moveTo(x, up ? h * 0.9 : h * 0.1); g.lineTo(x + w / 6, up ? h * 0.1 : h * 0.9); g.stroke();
    }
  } else if (kind === 'clouds') {
    for (let i = 0; i < 18; i++) {
      const x = r() * w; const y = r() * h; const rad = 15 + r() * 45;
      const grad = g.createRadialGradient(x, y, 0, x, y, rad);
      grad.addColorStop(0, pick()); grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = 0.7; g.fillStyle = grad; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  } else if (kind === 'steps') {
    const n = 16; let y = h * 0.6;
    for (let k = 0; k < n; k++) {
      y = Math.max(h * 0.1, Math.min(h * 0.9, y + (r() - 0.5) * h * 0.25));
      g.fillStyle = k % 4 === 0 ? '#ffffff' : pick(); g.globalAlpha = 1;
      g.fillRect((k / n) * w + 1, y, w / n - 3, 5);
    }
  }
  g.globalAlpha = 1;
}

const mtof = (n) => 440 * Math.pow(2, (n - 69) / 12);

/** The oscillator bank: one oscillator a row, each with a left and a right gain. */
/** A 3D panner: HRTF (headphones), a gentle fall-off with distance. */
export function make3d(ctx) {
  const p = ctx.createPanner();
  p.panningModel = 'HRTF';
  p.distanceModel = 'inverse';
  p.refDistance = 1;
  p.rolloffFactor = 0.7;
  p.maxDistance = 20;
  setXYZ(p, { x: 0, y: 0, z: -1 }, ctx.currentTime, 0);
  return p;
}
/** Move a panner to {x, y, z}, gliding (tau s) from `time` (or at once, tau 0). */
export function setXYZ(p, { x, y, z }, time, tau = 0.05) {
  if (p.positionX) {
    for (const [param, v] of [[p.positionX, x], [p.positionY, y], [p.positionZ, z]]) {
      if (tau > 0) param.setTargetAtTime(v, time, tau);
      else param.setValueAtTime(v, time);
    }
  } else p.setPosition(x, y, z);
}

export class ImageSynth {
  /** `out`: after its Level; `pre` (optional): the same before its Level (for pre-fader sends). */
  constructor(ctx, out, pre = null) {
    this.ctx = ctx;
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.merger = ctx.createChannelMerger(2);
    this.merger.connect(this.out).connect(out);
    if (pre) {
      this.pre = ctx.createGain(); // as loud as at full Level (the rows' scaling, not the Level)
      this.merger.connect(this.pre).connect(pre);
    }
    this.voices = [];
    this.last = null; // the column last scheduled (so unchanged gains aren't sent again)
  }

  /** (Re)build the oscillators for these row notes and wave. */
  /** `at`: when a retune (same rows, new pitches) glides in: a chord change's time. */
  setRows(notes, wave = 'sine', at = null) {
    const ctx = this.ctx;
    const t = ctx.currentTime;
    if (this.voices.length === notes.length && this.wave === wave) {
      notes.forEach((n, i) => this.voices[i].osc.frequency.setTargetAtTime(mtof(n), Math.max(t, at ?? t), 0.02));
      return;
    }
    for (const v of this.voices) { try { v.osc.stop(t + 0.05); } catch { /* stopped */ } }
    this.wave = wave;
    this.voices = notes.map((n) => {
      const osc = ctx.createOscillator();
      if (wave === 'soft') osc.setPeriodicWave(this.softWave ??= ctx.createPeriodicWave(new Float32Array([0, 0, 0, 0, 0, 0]), new Float32Array([0, 1, 0.3, 0.12, 0.05, 0.02])));
      else osc.type = wave;
      osc.frequency.value = mtof(n);
      const l = ctx.createGain();
      const r = ctx.createGain();
      l.gain.value = 0;
      r.gain.value = 0;
      osc.connect(l);
      osc.connect(r);
      osc.start(t);
      return { osc, l, r, gl: 0, gr: 0 };
    });
    this.voices.forEach((v, i) => this.route(v, i));
    this.last = null;
  }

  /** A row's two sides: to the stereo merger, or (in 3D) both into its band's place in the room. */
  route(v, i) {
    if (this.bands) {
      const b = this.bands[Math.min(this.bands.length - 1, Math.floor((i * this.bands.length) / Math.max(1, this.voices.length)))];
      v.l.connect(b.input);
      v.r.connect(b.input);
    } else {
      v.l.connect(this.merger, 0, 0);
      v.r.connect(this.merger, 0, 1);
    }
  }

  /**
   * 3D: `n` bands of rows (low to high), each with its own place in the room (an HRTF panner), or
   * back to the stereo picture (n = 0). Their places are set with placeBands.
   */
  setSpace(n) {
    const ctx = this.ctx;
    if (!!this.bands === n > 0 && (!n || this.bands.length === n)) return;
    for (const v of this.voices) { try { v.l.disconnect(); v.r.disconnect(); } catch { /* not connected */ } }
    if (this.bands) {
      for (const b of this.bands) { try { b.panner.disconnect(); } catch { /* gone */ } }
      this.bands = null;
      this.merger.connect(this.out);
      if (this.pre) this.merger.connect(this.pre);
    }
    if (n > 0) {
      try { this.merger.disconnect(); } catch { /* not connected */ }
      this.bands = Array.from({ length: n }, () => {
        const input = ctx.createGain();
        input.gain.value = 0.7; // both sides summed
        const panner = make3d(ctx);
        input.connect(panner).connect(this.out);
        if (this.pre) panner.connect(this.pre);
        return { input, panner };
      });
    }
    this.voices.forEach((v, i) => this.route(v, i));
  }

  /** Each band's place, as {x, y, z} (space3d.js toXYZ), gliding there from `time`. */
  placeBands(xyz, time = this.ctx.currentTime, tau = 0.05) {
    if (!this.bands) return;
    this.bands.forEach((b, i) => setXYZ(b.panner, xyz[i] || xyz[xyz.length - 1], time, tau));
  }

  /** At `time`, the loudness of every row from column `c` of the matrix, gliding over `tau` seconds. */
  column(m, c, time, tau) {
    const rows = Math.min(m.rows, this.voices.length);
    for (let r = 0; r < rows; r++) {
      const v = this.voices[r];
      const gl = m.L[c * m.rows + r];
      const gr = m.R[c * m.rows + r];
      if (Math.abs(gl - v.gl) > 1e-3) { v.l.gain.setTargetAtTime(gl, time, tau); v.gl = gl; }
      if (Math.abs(gr - v.gr) > 1e-3) { v.r.gain.setTargetAtTime(gr, time, tau); v.gr = gr; }
    }
  }

  /** Its overall level (scaled for how many rows there are, so a full picture doesn't blast). */
  setLevel(level, time = this.ctx.currentTime) {
    // (most pictures light a few rows at a time; a bright one is held by the master limiter)
    this.out.gain.setTargetAtTime((level / Math.sqrt(Math.max(1, this.voices.length))) * 3, time, 0.05);
    this.pre?.gain.setTargetAtTime((1 / Math.sqrt(Math.max(1, this.voices.length))) * 3, time, 0.05);
  }

  /** Every row quiet (Stop). */
  hush(time = this.ctx.currentTime) {
    for (const v of this.voices) {
      v.l.gain.cancelScheduledValues(time); v.r.gain.cancelScheduledValues(time);
      v.l.gain.setTargetAtTime(0, time, 0.03); v.r.gain.setTargetAtTime(0, time, 0.03);
      v.gl = 0; v.gr = 0;
    }
  }
}

// ---- The spectrogram view: what the picture plays.

const HEAT = [[0, 0, 4], [50, 10, 94], [120, 28, 109], [187, 55, 84], [237, 105, 37], [251, 182, 26], [252, 255, 164]];
/** A heat-map colour for 0..1 (black, purple, red, orange, yellow, pale yellow), as [r, g, b]. */
export function heat(t) {
  const x = Math.max(0, Math.min(1, t)) * (HEAT.length - 1);
  const i = Math.min(HEAT.length - 2, Math.floor(x));
  const f = x - i;
  return HEAT[i].map((c, k) => Math.round(c + (HEAT[i + 1][k] - c) * f));
}

/**
 * Where each row sits on a log-frequency (semitone) scale, as fractions of the height from the
 * top: [{top, bottom}], bottom row first. Each row's band reaches halfway to its neighbours.
 */
/** The pitch range the rows' bands cover: half a step beyond the lowest and the highest. */
function bandRange(notes) {
  const n = notes.length;
  return [notes[0] - (n > 1 ? (notes[1] - notes[0]) / 2 : 0.5), notes[n - 1] + (n > 1 ? (notes[n - 1] - notes[n - 2]) / 2 : 0.5)];
}
/** Where pitch `p` (MIDI) is, as a fraction of the height from the top, on the rows' scale. */
export function pitchY(notes, p) {
  const [lo, hi] = bandRange(notes);
  return 1 - (p - lo) / (hi - lo || 1);
}
export function rowBands(notes) {
  const n = notes.length;
  if (!n) return [];
  const [lo, hi] = bandRange(notes);
  const y = (p) => pitchY(notes, p);
  return notes.map((p, i) => ({
    top: y(i + 1 < n ? (p + notes[i + 1]) / 2 : hi),
    bottom: y(i > 0 ? (p + notes[i - 1]) / 2 : lo),
  }));
}

/** Draw the matrix `m` (rows × cols, as imageToMatrix) as a spectrogram, with its pitch axis and bars. */
export function drawSpectrogram(g, w, h, m, notes, { colsPerBar = 32, axis = 46, label = (n) => String(n), scale = 1 } = {}) {
  g.fillStyle = 'rgb(0,0,4)';
  g.fillRect(0, 0, w, h);
  if (!m || !notes.length) return;
  const bands = rowBands(notes.slice(0, m.rows));
  const plotW = w - axis;
  const cw = plotW / m.cols;
  for (let c = 0; c < m.cols; c++) {
    for (let r = 0; r < bands.length; r++) {
      const v = Math.max(m.L[c * m.rows + r], m.R[c * m.rows + r]);
      if (v <= 0.002) continue;
      const [cr, cg, cb] = heat(Math.sqrt(v));
      g.fillStyle = `rgb(${cr},${cg},${cb})`;
      const y0 = bands[r].top * h;
      g.fillRect(axis + c * cw, y0, Math.ceil(cw + 0.5), Math.max(1, bands[r].bottom * h - y0));
    }
  }
  // Bars and beats.
  g.fillStyle = 'rgba(255,255,255,0.08)';
  for (let c = 0; c <= m.cols; c += colsPerBar / 4) g.fillRect(axis + c * cw, 0, 1, h);
  g.fillStyle = 'rgba(255,255,255,0.28)';
  for (let c = 0; c <= m.cols; c += colsPerBar) g.fillRect(axis + c * cw, 0, 1, h);
  // The pitch axis: every C (over a small range, every G too; or every note), with its frequency.
  const shown = notes.slice(0, m.rows);
  const lo = shown[0];
  const hi = shown[shown.length - 1];
  const span = hi - lo;
  if (axis) { g.fillStyle = '#111'; g.fillRect(0, 0, axis, h); }
  g.font = `${Math.round(10 * scale)}px system-ui, sans-serif`;
  g.textBaseline = 'middle';
  for (let note = Math.ceil(lo); note <= Math.floor(hi); note++) {
    const pc = ((note % 12) + 12) % 12;
    if (span > 18 ? pc !== 0 : span > 8 ? pc !== 0 && pc !== 7 : false) continue;
    const y = Math.min(h - 7 * scale, Math.max(7 * scale, pitchY(shown, note) * h));
    g.fillStyle = 'rgba(255,255,255,0.14)';
    g.fillRect(axis, Math.round(y), w - axis, Math.max(1, Math.round(scale)));
    const text = `${label(note)} ${Math.round(440 * 2 ** ((note - 69) / 12))} Hz`;
    // (over the plot, with no axis strip: on a dark tag, so it reads over anything)
    if (!axis) { g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(2 * scale, y - 6 * scale, g.measureText(text).width + 6 * scale, 12 * scale); }
    g.fillStyle = '#ddd';
    g.fillText(text, 5 * scale, y);
  }
}

// ---- The picture controlling other modules: as notes, and as modulation.

/**
 * The picture as notes: a run of columns where a row is at least `threshold` loud is a note,
 * held for the run. `poly`: every row's notes [{col, len, row, vel 0..1}]; `mono`: one row a
 * moment, the loudest (`pick` 'brightest'), lowest or highest of those sounding, as runs.
 */
export function imageNotes(m, { threshold = 0.25, pick = 'brightest', relative = false, minLen = 1 } = {}) {
  const level = (c, r) => Math.max(m.L[c * m.rows + r], m.R[c * m.rows + r]);
  // Relative: the threshold as a share of the picture's brightest cell (a dim photo still plays).
  if (relative) {
    let top = 0;
    for (let i = 0; i < m.L.length; i++) top = Math.max(top, m.L[i], m.R[i]);
    threshold *= top || 1;
    if (!top) return { poly: [], mono: [] };
  }
  const poly = [];
  for (let r = 0; r < m.rows; r++) {
    let start = -1;
    let peak = 0;
    for (let c = 0; c <= m.cols; c++) {
      const v = c < m.cols ? level(c, r) : 0;
      if (v >= threshold) { if (start < 0) { start = c; peak = 0; } peak = Math.max(peak, v); }
      else if (start >= 0) { if (c - start >= minLen) poly.push({ col: start, len: c - start, row: r, vel: peak }); start = -1; }
    }
  }
  poly.sort((a, b) => a.col - b.col || b.vel - a.vel);
  // One row a moment.
  const chosen = Array.from({ length: m.cols }, (_, c) => {
    let best = -1;
    for (let r = 0; r < m.rows; r++) {
      const v = level(c, r);
      if (v < threshold) continue;
      if (best < 0 || (pick === 'lowest' ? false : pick === 'highest' ? true : v > level(c, best))) best = r;
    }
    return best;
  });
  const mono = [];
  for (let c = 0; c < m.cols; c++) {
    const r = chosen[c];
    if (r < 0 || (c > 0 && chosen[c - 1] === r)) continue;
    let len = 1;
    while (c + len < m.cols && chosen[c + len] === r) len++;
    let vel = 0;
    for (let k = c; k < c + len; k++) vel = Math.max(vel, level(k, r));
    if (len >= minLen) mono.push({ col: c, len, row: r, vel });
  }
  return { poly, mono };
}

export const IMAGE_MOD_SOURCES = {
  brightness: 'Brightness: how much is lit',
  height: 'Height: where the brightness is (low to high)',
  colour: 'Colour: red (0) to green (1)',
};
/**
 * The picture as three curves, a value 0..1 a column: Brightness (how much of the column is
 * lit, the brightest column 1), Height (where its brightness sits, bottom 0 to top 1; the
 * middle when it's dark) and Colour (all red 0, all green 1, balanced ½).
 */
export function imageLanes(m) {
  const brightness = new Float32Array(m.cols);
  const height = new Float32Array(m.cols);
  const colour = new Float32Array(m.cols);
  let top = 1e-9;
  for (let c = 0; c < m.cols; c++) {
    let sum = 0, weighted = 0, left = 0, right = 0;
    for (let r = 0; r < m.rows; r++) {
      const l = m.L[c * m.rows + r];
      const g = m.R[c * m.rows + r];
      const v = Math.max(l, g);
      sum += v;
      weighted += v * r;
      left += l;
      right += g;
    }
    brightness[c] = sum;
    top = Math.max(top, sum);
    height[c] = sum > 1e-6 && m.rows > 1 ? weighted / sum / (m.rows - 1) : 0.5;
    colour[c] = left + right > 1e-6 ? 0.5 + (right - left) / (2 * Math.max(left, right)) : 0.5;
  }
  for (let c = 0; c < m.cols; c++) brightness[c] /= top;
  return { brightness, height, colour };
}

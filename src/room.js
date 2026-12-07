// The 5th dimension: the room itself, and how solid each sound is in it.
// Room: one setting morphing the space from open air through a booth, a studio and a hall to a
// cathedral. It sets the room's reverb (its length, its early reflections, how dark), how much of
// each sound reaches it (more the further away the sound is), and how much distance darkens a
// sound (air: most outdoors). Cloud: each sound from a point (0) to a diffuse cloud round you (1).

import { fillImpulse } from './fx.js?v=404';

/** The rooms along the way, 0 … 1. */
export const ROOMS = [
  { at: 0, name: 'Open air', decay: 0.18, pre: 0.0, wet: 0.04, er: 0, damping: 1.2, air: 1.4, size: 0 },
  { at: 0.25, name: 'Booth', decay: 0.3, pre: 0.002, wet: 0.16, er: 0.5, damping: 1.0, air: 0.25, size: 2.5 },
  { at: 0.5, name: 'Studio', decay: 0.75, pre: 0.006, wet: 0.24, er: 0.45, damping: 0.6, air: 0.35, size: 6 },
  { at: 0.75, name: 'Hall', decay: 2.0, pre: 0.016, wet: 0.34, er: 0.35, damping: 0.5, air: 0.45, size: 20 },
  { at: 1, name: 'Cathedral', decay: 4.8, pre: 0.035, wet: 0.46, er: 0.3, damping: 0.8, air: 0.6, size: 45 },
];
const lerp = (a, b, u) => a + (b - a) * u;
/** The room at `r` (0..1), its numbers blended between the two rooms either side. */
export function roomAt(r) {
  r = Math.max(0, Math.min(1, r));
  let i = ROOMS.findIndex((x) => x.at >= r);
  if (i <= 0) return { ...ROOMS[0], r };
  const a = ROOMS[i - 1];
  const b = ROOMS[i];
  const u = (r - a.at) / (b.at - a.at);
  const out = { r, name: u < 0.5 ? a.name : b.name };
  for (const k of ['decay', 'pre', 'wet', 'er', 'damping', 'air', 'size']) out[k] = lerp(a[k], b[k], u);
  return out;
}
/** The room's name at r, with "towards" between two (e.g. "Studio → Hall"). */
export function roomName(r) {
  const exact = ROOMS.find((x) => Math.abs(x.at - r) < 0.04);
  if (exact) return exact.name;
  const i = ROOMS.findIndex((x) => x.at > r);
  return `${ROOMS[i - 1].name} → ${ROOMS[i].name}`;
}

/**
 * The room's impulse response (stereo Float32Arrays): its pre-delay, early reflections off the
 * walls (a few taps, their spacing by the room's size, alternating sides, dying away), then the
 * tail, diffuse noise decaying over the room's time and darkening as it goes.
 */
export function roomImpulse(sampleRate, room, rng = Math.random) {
  const len = Math.max(0.1, room.decay * 1.15 + room.pre);
  const n = Math.round(len * sampleRate);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const pre = Math.round(room.pre * sampleRate);
  const tail = [L.subarray(pre), R.subarray(pre)];
  fillImpulse(tail, sampleRate, room.decay, room.damping, rng, room.damping > 0.9 ? 0.3 : 0);
  // Early reflections: louder in a small room (close walls), spaced by its size.
  if (room.er > 0 && room.size > 0) {
    const gap = (room.size / 343) / 3; // a wall's echo, about
    for (let j = 1; j <= 8; j++) {
      const t = room.pre + gap * j * (0.7 + rng() * 0.6);
      const i = Math.round(t * sampleRate);
      if (i >= n) break;
      const g = room.er * Math.pow(0.72, j) * (rng() < 0.5 ? -1 : 1);
      (j % 2 ? L : R)[i] += g;
      (j % 2 ? R : L)[Math.min(n - 1, i + Math.round(0.0007 * sampleRate))] += g * 0.6;
    }
  }
  return [L, R];
}

/** How much of a sound at distance d (0.5…4) reaches the room: more the further, and from a cloud. */
export const roomSend = (room, d, cloud = 0) => room.wet * (0.35 + 0.65 * Math.min(1, (d - 0.5) / 3.5)) * (1 + 0.8 * cloud) * 2.2;
/** The air between you and a sound at distance d: a low-pass, its cutoff (Hz). */
export const airCutoff = (room, d) => Math.max(900, 20000 / (1 + Math.max(0, d - 0.5) * room.air * 1.6));
/** A point to a cloud: how much goes the direct (placed) way and how much the diffuse way. */
export const cloudMix = (c) => ({ point: Math.cos((Math.max(0, Math.min(1, c)) * Math.PI) / 2), cloud: Math.sin((Math.max(0, Math.min(1, c)) * Math.PI) / 2) });

/** Arr shaping the room: how much bigger (or tighter) each section makes it. */
export const ARR_ROOM = { intro: 0.1, verse: 0, groove: -0.05, build: -0.1, drop: -0.2, breakdown: 0.3 };

/**
 * A diffuser: makes a sound a cloud, coming from everywhere rather than a point. Each side
 * goes through its own chain of all-pass filters and a short, slowly wandering delay, so left
 * and right no longer agree (decorrelated) while the sound itself stays the same.
 * Returns {input, output, stop()}.
 */
export function makeDiffuser(ctx) {
  const input = ctx.createGain();
  const output = ctx.createGain();
  const merger = ctx.createChannelMerger(2);
  const mono = ctx.createGain();
  mono.channelCount = 1;
  mono.channelCountMode = 'explicit';
  input.connect(mono);
  const lfos = [];
  [[311, 1270, 3310, 7.3, 0.13], [433, 1810, 4870, 11.9, 0.17]].forEach(([f1, f2, f3, ms, rate], side) => {
    let node = mono;
    for (const f of [f1, f2, f3]) {
      const ap = ctx.createBiquadFilter();
      ap.type = 'allpass';
      ap.frequency.value = f;
      ap.Q.value = 0.7;
      node.connect(ap);
      node = ap;
    }
    const dl = ctx.createDelay(0.05);
    dl.delayTime.value = ms / 1000;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = rate;
    const depth = ctx.createGain();
    depth.gain.value = 0.0012;
    lfo.connect(depth).connect(dl.delayTime);
    lfo.start();
    lfos.push(lfo);
    node.connect(dl).connect(merger, 0, side);
  });
  merger.connect(output);
  return { input, output, stop: () => lfos.forEach((o) => { try { o.stop(); } catch { /* stopped */ } }) };
}

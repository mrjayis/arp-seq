// Envelopes that can be re-planned while a note sounds. Every synth engine writes its amp and
// filter envelopes with planEnvelope: once when a note starts (from its start), and again
// whenever a control moves (from now), so a note already sounding follows the new settings,
// carrying on from wherever it is: still in its attack, it finishes it at the new speed; in its
// decay or sustain, it heads for the new Sustain; let go (or to be let go), it fades over the
// new Release. Pure apart from the AudioParam calls (unit-tested with a stand-in).

/**
 * (Re)write an envelope on `param` from time `from`:
 * - t0: when the note starts; `start` its value then (set when planning from the start);
 * - the attack toward `peak`, ending at `attackEnd` ('linear' or 'exp' ramp, or 'target': an
 *   exponential approach with `attackTau`);
 * - the decay toward `sustain` (time constant `decayTau`);
 * - `tail` {at, tau}: from then on the decay slows to `tau` (a vactrol: a quick fall, a long tail);
 * - from `off` (null: held, not yet let go) the release toward `floor` (`releaseTau`).
 * A note let go before its attack ends just heads for the peak until then.
 */
export function planEnvelope(param, from, {
  t0, start = null, attackEnd, peak, attackShape = 'target', attackTau = 0.01,
  sustain, decayTau = 0.1, tail = null, off = null, floor = 0, releaseTau = 0.05,
}) {
  const at = Math.max(from, t0);
  if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(at);
  else param.cancelScheduledValues(at);
  if (start !== null && at <= t0) param.setValueAtTime(start, t0);
  const letGo = off !== null;
  const decay = (t) => {
    if (!tail || t < tail.at) param.setTargetAtTime(sustain, t, Math.max(0.001, decayTau));
    if (tail) param.setTargetAtTime(sustain, Math.max(t, tail.at), Math.max(0.001, tail.tau));
  };
  if (!letGo || at < off) {
    if (at < attackEnd && (!letGo || off > attackEnd)) {
      if (attackShape === 'linear') param.linearRampToValueAtTime(peak, attackEnd);
      else if (attackShape === 'exp' && peak > 0) param.exponentialRampToValueAtTime(peak, attackEnd);
      else param.setTargetAtTime(peak, at, Math.max(0.001, attackTau));
      decay(attackEnd);
    } else if (at < attackEnd) {
      param.setTargetAtTime(peak, at, Math.max(0.001, attackTau)); // let go mid-attack: rising until then
    } else {
      decay(at);
    }
  }
  if (letGo) param.setTargetAtTime(floor, Math.max(at, off), Math.max(0.001, releaseTau));
}

/** A stand-in AudioParam that records what's scheduled (for tests). */
export function recordingParam() {
  const calls = [];
  const rec = (name) => (...args) => { calls.push([name, ...args]); };
  return {
    calls,
    cancelAndHoldAtTime: rec('hold'),
    cancelScheduledValues: rec('cancel'),
    setValueAtTime: rec('set'),
    linearRampToValueAtTime: rec('linear'),
    exponentialRampToValueAtTime: rec('exp'),
    setTargetAtTime: rec('target'),
  };
}

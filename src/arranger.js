// Arr's arranger: an arrangement that moves in phrases, like a producer laying out a track,
// rather than muting parts at random. Each part has a role (rhythm, bass, harmony, lead,
// texture); each phrase is a section (Intro, Verse, Groove, Build, Drop, Breakdown) chosen as a
// song goes (a Build leads to a Drop, a Breakdown usually back into a Build). Within a phrase
// the parts change a step at a time: a Build or Intro adds one each step, a Verse holds with now
// and then a swap; the big moves (a Drop, a Breakdown) land all at once on the phrase line.
// Pure (unit-tested): `rng` is the only source of chance.

/** What each part does in the arrangement. */
export const ARR_ROLES = { perc: 'rhythm', break: 'rhythm', bass: 'bass', chords: 'harmony', image: 'texture', arp: 'lead', mouse: 'lead', score: 'lead' };
const ROLE_OF = (k) => ARR_ROLES[k] || 'lead';
/** The order parts come in as a section builds (and leave, the other way round, as it thins). */
const BUILD_ORDER = ['harmony', 'texture', 'lead', 'bass', 'rhythm'];
const rank = (k) => BUILD_ORDER.indexOf(ROLE_OF(k));

export const ARR_SECTION_NAMES = { intro: 'Intro', verse: 'Verse', groove: 'Groove', build: 'Build', drop: 'Drop', breakdown: 'Breakdown' };
/** What follows each section (with its weight). */
const NEXT = {
  intro: [['verse', 0.5], ['build', 0.5]],
  verse: [['build', 0.45], ['verse', 0.2], ['breakdown', 0.2], ['groove', 0.15]],
  groove: [['build', 0.5], ['verse', 0.5]],
  build: [['drop', 1]],
  drop: [['verse', 0.4], ['breakdown', 0.35], ['drop', 0.25]],
  breakdown: [['build', 0.7], ['verse', 0.3]],
};
const pick = (list, rng) => {
  let x = rng() * list.reduce((s, [, w]) => s + w, 0);
  for (const [v, w] of list) { if ((x -= w) <= 0) return v; }
  return list[list.length - 1][0];
};
const byRole = (keys, ...roles) => keys.filter((k) => roles.includes(ROLE_OF(k)));

/** Each section's parts, from those switched on (`active`). */
export function sectionTarget(type, active, rng = Math.random) {
  const a = [...active];
  switch (type) {
    case 'drop': return new Set(a);
    case 'breakdown': {
      // The beat and the bass drop out; the harmony, leads and textures carry on (a beat if there's nothing else).
      const s = byRole(a, 'harmony', 'texture', 'lead');
      return new Set(s.length ? s : (byRole(a, 'rhythm').length ? byRole(a, 'rhythm') : a).slice(0, 1));
    }
    case 'groove': {
      const s = byRole(a, 'rhythm', 'bass');
      const lead = byRole(a, 'lead');
      if (lead.length && rng() < 0.5) s.push(lead[Math.floor(rng() * lead.length)]);
      return new Set(s.length ? s : a);
    }
    case 'verse': {
      const s = byRole(a, 'rhythm', 'bass', 'harmony');
      const extra = byRole(a, 'lead', 'texture');
      if (extra.length && rng() < 0.6) s.push(extra[Math.floor(rng() * extra.length)]);
      return new Set(s.length ? s : a);
    }
    case 'intro': {
      const first = byRole(a, 'harmony', 'texture');
      return new Set([(first.length ? first : a)[0]].filter(Boolean));
    }
    default: return new Set(a); // build: everything, by its end
  }
}

/** One step from `cur` toward `target` (at most `max` moves: a part in, out, or one swapped for another): in by the build order, out the other way. */
export function stepToward(cur, target, max = 1) {
  const next = new Set(cur);
  const add = [...target].filter((k) => !cur.has(k)).sort((x, y) => rank(x) - rank(y));
  const drop = [...cur].filter((k) => !target.has(k)).sort((x, y) => rank(y) - rank(x));
  // A part in and one out together are a swap (one move), so the count doesn't flicker up and back.
  for (let n = 0; n < max && (add.length || drop.length); n++) {
    if (add.length) next.add(add.shift());
    if (drop.length && (!add.length || next.size > cur.size)) next.delete(drop.shift());
  }
  return next;
}

/**
 * The parts playing over a phrase of `steps` steps of section `type`, from `cur`: a list of sets,
 * one a step.
 */
export function planPhrase(type, cur, active, steps, rng = Math.random) {
  const a = [...active];
  const target = sectionTarget(type, a, rng);
  const out = [];
  let s = new Set([...cur].filter((k) => a.includes(k)));
  if (type === 'drop' || type === 'breakdown' || type === 'groove') {
    // Lands at once; a Drop may drop a lead or texture for a step, a Breakdown bring a beat back to end.
    for (let i = 0; i < steps; i++) out.push(new Set(target));
    if (type === 'drop' && steps > 2 && rng() < 0.35) {
      const light = byRole([...target], 'texture', 'lead');
      if (light.length && target.size > 2) out[steps - 2].delete(light[Math.floor(rng() * light.length)]);
    }
    if (type === 'breakdown' && steps > 1 && rng() < 0.4) {
      const beat = byRole(a, 'rhythm');
      if (beat.length) out[steps - 1].add(beat[0]);
    }
    return out;
  }
  if (type === 'build') {
    // From thin to full, a part a step (spread so it's full on the last step); thinned first if it's (nearly) full already.
    if (s.size >= a.length - 1) s = sectionTarget('breakdown', a, rng);
    const missing = a.filter((k) => !s.has(k)).sort((x, y) => rank(x) - rank(y));
    const per = Math.max(1, Math.ceil(missing.length / steps));
    for (let i = 0; i < steps; i++) {
      for (let j = 0; j < per && missing.length; j++) s.add(missing.shift());
      out.push(new Set(s));
    }
    // A moment's breath before the drop: the beat out for the last step, now and then.
    if (steps > 2 && rng() < 0.35) {
      const last = out[steps - 1];
      const beat = byRole([...last], 'rhythm');
      if (beat.length && last.size - beat.length >= 1) for (const k of beat) last.delete(k);
    }
    return out;
  }
  // Intro and Verse: move toward the section a part a step, then hold; a Verse may swap a part midway.
  if (type === 'intro') s = new Set([...target].slice(0, 1));
  const goal = type === 'intro' ? sectionTarget('verse', a, rng) : target;
  for (let i = 0; i < steps; i++) {
    if (i > 0 || type !== 'intro') s = stepToward(s, goal, 1);
    out.push(new Set(s));
  }
  if (type === 'verse' && steps > 2 && rng() < 0.4) {
    const outside = byRole(a, 'lead', 'texture').filter((k) => !goal.has(k));
    const inside = byRole([...goal], 'lead', 'texture');
    const i = Math.floor(steps / 2);
    if (outside.length && inside.length) {
      for (let j = i; j < steps; j++) { out[j].delete(inside[0]); out[j].add(outside[0]); }
    }
  }
  return out;
}

// ---- The kit's layers: Arr thins the Percussion as well as the parts, a section at a time.
/** The drum layers, as they come in through a Build. */
export const DRUM_LAYERS = ['hats', 'perc', 'kick', 'backbeat', 'toms', 'cymbals'];
/** A kit voice's layer, by its General MIDI note. */
export function drumLayer(gm) {
  if (gm === 35 || gm === 36) return 'kick';
  if ([37, 38, 39, 40].includes(gm)) return 'backbeat'; // rim, snare, clap
  if ([42, 44, 46, 54, 69, 70, 82].includes(gm)) return 'hats'; // hi-hats, tambourine, cabasa, maracas, shaker
  if ([41, 43, 45, 47, 48, 50].includes(gm)) return 'toms';
  if ([49, 51, 52, 53, 55, 57, 59].includes(gm)) return 'cymbals';
  return 'perc'; // congas, bongos, cowbell, claves, guiro…
}

/**
 * The drum layers for each step of a phrase of section `type` (a Set each, or null for the whole
 * kit): an Intro starts on the hats (the kick joins at the end), a Verse keeps the toms and
 * cymbals for the big moments, a Groove sometimes leaves the backbeat out, a Build adds the
 * layers a step at a time, a Drop is the whole kit, and a Breakdown's beat (if it comes back) is
 * just the hats.
 */
export function drumPlan(type, steps, rng = Math.random) {
  const all = (n) => Array.from({ length: n }, () => null);
  const each = (list) => Array.from({ length: steps }, () => new Set(list));
  switch (type) {
    case 'intro': {
      const out = each(['hats', 'perc']);
      if (steps > 1) out[steps - 1].add('kick');
      return out;
    }
    case 'verse': return each(['kick', 'backbeat', 'hats', 'perc']);
    case 'groove': return each(rng() < 0.5 ? ['kick', 'hats', 'perc'] : ['kick', 'backbeat', 'hats', 'perc']);
    case 'build': {
      // Spread evenly, so every step adds something and the last is the whole kit.
      return Array.from({ length: steps }, (_, i) => new Set(DRUM_LAYERS.slice(0, Math.ceil((DRUM_LAYERS.length * (i + 1)) / steps))));
    }
    case 'breakdown': return each(['hats']);
    default: return all(steps); // drop: the whole kit
  }
}

/**
 * The arranger: call `next(active)` on each step (every few bars) for what to mute. It plans a
 * phrase of `phraseSteps` steps at a time, choosing the next section as a song would.
 * At least `minPlaying` keep playing (all of them when there are no more than that).
 *
 * With a form (setForm: {aSteps, bSteps}) the song has two parts. Part A is arranged freely for
 * `aSteps` steps (no Breakdowns: B is the Breakdown), its last phrases a Build into a Drop. Then part B for `bSteps` steps opens as a Breakdown
 * and ends with a Build. Then A again, from a Drop, and round. Each step says its `part`.
 *
 * Or a longer form (setForm: {parts: [{id, steps, kind}]}): the parts in order, then round again.
 * A 'main' part (as A) is arranged freely and ends on a Drop; a 'break' part (as B) is a
 * Breakdown then a Build.
 */
export class Arranger {
  constructor(rng = Math.random, { phraseSteps = 4 } = {}) {
    this.rng = rng;
    this.phraseSteps = phraseSteps;
    this.form = null;
    this.reset();
  }

  /** The song's parts (A for `aSteps` steps, then B for `bSteps`; or `parts`), or null: one part, arranged freely. */
  setForm(form) {
    const parts = form?.parts
      ? form.parts.filter((p) => p.steps > 0).map((p) => ({ id: p.id, steps: Math.round(p.steps), kind: p.kind === 'break' ? 'break' : 'main' }))
      : form && form.aSteps > 0 && form.bSteps > 0 ? [{ id: 'A', steps: Math.round(form.aSteps), kind: 'main' }, { id: 'B', steps: Math.round(form.bSteps), kind: 'break' }] : [];
    if (parts.length < 2) { if (this.form) { this.form = null; this.part = null; this.at = -1; this.left = 0; } return; }
    const same = this.form && JSON.stringify(this.form.parts) === JSON.stringify(parts);
    this.form = { parts };
    if (!same && this.part !== null) this.at = Math.max(0, parts.findIndex((p) => p.id === this.part)); // (changed while playing: carry on from the part playing, if it's still there)
  }
  /** The kind of the part playing ('main' or 'break'). */
  get kind() { return this.form?.parts[this.at]?.kind ?? 'main'; }

  /** Start again (a new arrangement): from an Intro, or, if `fresh` is false, the next section. */
  reset(fresh = true) {
    this.plan = [];
    this.drums = [];
    this.sections = [];
    this.section = fresh ? null : this.section;
    if (fresh) { this.playing = null; this.part = null; this.at = -1; this.left = 0; }
  }

  /** Plan `steps` steps of section `type` from what's playing (after anything already planned). */
  queue(type, steps, a) {
    if (steps <= 0) return;
    const from = this.plan.length ? this.plan[this.plan.length - 1] : this.playing || new Set();
    this.plan.push(...planPhrase(type, from, a, steps, this.rng));
    this.drums.push(...drumPlan(type, steps, this.rng));
    this.sections.push(...Array.from({ length: steps }, () => type));
  }

  /** The next step: {muted (a Set), section (its type), drums, part ('A', 'B', or null without a form)}. */
  next(active, { minPlaying = 2 } = {}) {
    const a = [...active];
    // The form: on to the next part when this one's steps are up.
    if (this.form) {
      if (this.left <= 0) {
        const first = this.part === null;
        this.at = first ? 0 : (this.at + 1) % this.form.parts.length;
        const into = this.form.parts[this.at];
        this.part = into.id;
        this.left = into.steps;
        this.plan = []; this.drums = []; this.sections = [];
        if (into.kind === 'break') {
          // A Breakdown (B's chords exposed), then a Build back up.
          const down = Math.ceil(this.left / 2);
          this.queue('breakdown', down, a);
          this.queue('build', this.left - down, a);
        } else if (!first) this.section = 'build'; // (so A comes back in on a Drop)
      }
      this.left--;
    }
    if (a.length <= minPlaying) {
      this.plan.shift(); this.drums.shift();
      const section = this.sections.shift() || this.section || 'drop';
      this.section = section;
      this.playing = new Set(a);
      return { muted: new Set(), section, drums: null, part: this.form ? this.part : null };
    }
    if (!this.plan.length) {
      let type = this.section ? pick(NEXT[this.section], this.rng) : 'intro';
      let steps = this.phraseSteps;
      if (this.form && this.kind === 'break') type = 'build'; // (Arr pressed during B: straight to the Build)
      else if (this.form) {
        const left = this.left + 1; // (this step included)
        steps = Math.min(steps, left);
        // B is the Breakdown, so A has none of its own (a main part after a main part: none either) (a Drop goes on to a Verse or another Drop).
        if (type === 'breakdown') type = this.section === 'drop' ? (this.rng() < 0.6 ? 'verse' : 'drop') : 'verse';
        if (left <= this.phraseSteps && this.section) type = 'drop'; // A ends on a Drop, into B's Breakdown…
        else if (left <= 2 * this.phraseSteps && this.section && this.section !== 'build') {
          type = 'build'; // …built up to (a short Build, so the Drop gets its whole phrase)
          steps = Math.min(steps, left - Math.min(this.phraseSteps, left - 1));
        }
      }
      if (this.form && this.kind === 'break') steps = this.left + 1;
      this.queue(type, steps, a);
    }
    this.section = this.sections.shift();
    const drums = this.drums.shift() ?? null;
    const s = new Set([...this.plan.shift()].filter((k) => a.includes(k)));
    // Enough playing: bring parts back by the build order (the harmony first).
    const order = [...a].sort((x, y) => rank(x) - rank(y));
    for (const k of order) { if (s.size >= minPlaying) break; s.add(k); }
    this.playing = s;
    return { muted: new Set(a.filter((k) => !s.has(k))), section: this.section, drums, part: this.form ? this.part : null };
  }
}

// ---- Orchestration: which synths the arp and the chords play on, section by section.
/** How well each engine suits each job (0: not at all). */
const FIT = {
  chords: { analog: 3, ob: 3, fmpad: 3, ep: 2 },
  arp: { west: 3, ms20: 2, prodigy: 2, ep: 2, analog: 2, ob: 1, fmpad: 1 },
  soft: { fmpad: 3, analog: 2, ep: 2, ob: 1 }, // a Breakdown's chords
  gentle: { ep: 3, west: 2, fmpad: 2, analog: 1 }, // a Breakdown's arp
};
/** The free synths best for `job` (not `except`), shuffled among equals: [{m, engine}]. */
function best(job, synths, except, rng) {
  const fit = FIT[job];
  return synths
    .filter((s) => !s.reserved && !except.includes(s.m) && (fit[s.engine] || 0) > 0)
    .map((s) => ({ ...s, score: fit[s.engine] + rng() * 0.5 }))
    .sort((a, b) => b.score - a.score);
}

/**
 * The synths the arp and the chords play on for a section, from your own routing (`home`:
 * {arp: [m…], chords: [m…]}) and the synths (`synths`: [{m, engine, reserved}]; reserved: played
 * live on its own channel, or the bass line's, so never borrowed). Intro, Verse and Build keep
 * yours; a Drop layers a second synth on each, of another engine, for a bigger sound; a Breakdown
 * moves the chords to the softest pad and the arp to a gentle voice; a Groove sometimes gives the
 * arp a different lead. Returns {arp, chords} (lists of synth numbers).
 */
export function orchestrate(section, home, synths, rng = Math.random) {
  const out = { arp: [...home.arp], chords: [...home.chords] };
  const engineOf = (m) => synths.find((s) => s.m === m)?.engine;
  const used = () => [...out.arp, ...out.chords];
  if (section === 'drop') {
    for (const job of ['chords', 'arp']) {
      const mine = out[job].map(engineOf);
      const add = best(job, synths, used(), rng).find((s) => !mine.includes(s.engine));
      if (add) out[job].push(add.m);
    }
  } else if (section === 'breakdown') {
    const pad = best('soft', synths, out.arp, rng)[0];
    if (pad && out.chords.length) out.chords = [pad.m];
    const gentle = best('gentle', synths, out.chords, rng)[0];
    if (gentle && out.arp.length) out.arp = [gentle.m];
  } else if (section === 'groove' && rng() < 0.5) {
    const lead = best('arp', synths, [...out.chords, ...out.arp], rng)[0];
    if (lead && out.arp.length) out.arp = [lead.m];
  }
  out.arp.sort((a, b) => a - b);
  out.chords.sort((a, b) => a - b);
  return out;
}

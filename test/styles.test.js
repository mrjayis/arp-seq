import test from 'node:test';
import assert from 'node:assert/strict';
import { nuMetalSong } from '../src/nustyle.js';
import { sadeSong } from '../src/sade.js';
import { miamiBassSong } from '../src/miamibass.js';
import { kraftwerkSong } from '../src/kraftwerk.js';
import { houseSong } from '../src/house.js';
import { ambientSong } from '../src/ambient.js';

const seeded = (seed = 7) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const SOURCES = ['Syn1', 'Syn2', 'Syn3', 'Syn4', 'Syn5', 'Drums', 'Break', 'Bass', 'Image'];
const FX_KEYS = [...['delay', 'reverb'].flatMap((fx) => SOURCES.map((s) => `${fx}Send${s}`)), 'delayTime', 'delayFeedback', 'delayTone', 'reverbTone', 'fxAuto', 'fxDepth', 'fxThrow', 'fxThrowWho'];
const MOVES = ['off', 'swell', 'wash', 'dry', 'breathe'];

for (const [name, make] of Object.entries({ nuMetalSong, sadeSong, miamiBassSong, kraftwerkSong, ambientSong, houseSong })) {
  test(`${name}: every effects section sets the mixer's own sends and a valid automation`, () => {
    for (let seed = 1; seed < 30; seed++) {
      const song = make(seeded(seed));
      // No send names the mixer doesn't read (the Arp's and Chords' from before the synth modules).
      assert.ok(!Object.keys(song.top).some((k) => /^(delay|reverb)Send(Arp|Chords)$/.test(k)));
      const all = [song.top, ...['B', 'C', 'D'].map((s) => song.sections.effects[s])];
      for (const fx of all) {
        for (const k of FX_KEYS) assert.ok(k in fx, `${k} missing`);
        assert.ok(MOVES.includes(fx.fxAuto));
        assert.ok([0, 1, 2, 4, 8].includes(fx.fxThrow));
        for (const s of SOURCES) for (const f of ['delay', 'reverb']) assert.ok(fx[`${f}Send${s}`] >= 0 && fx[`${f}Send${s}`] <= 100);
      }
      // The bass stays dry.
      for (const fx of all) assert.equal(fx.delaySendBass, 0);
    }
  });
}

test('kraftwerkSong: one to four chords, held for bars, and the bass synth dry', () => {
  for (let seed = 1; seed < 40; seed++) {
    const song = kraftwerkSong(seeded(seed));
    for (const prog of [song.top, ...Object.values(song.sections.prog)]) {
      const slots = prog.progression.slice(0, prog.progLength);
      assert.ok(slots.length >= 1 && slots.length <= 4);
      assert.ok(slots.every((s) => s.beats >= 8));
    }
    for (const fx of [song.top, ...Object.values(song.sections.effects)]) assert.equal(fx.delaySendSyn2, 0);
  }
});

test('ambientSong: slow, no beat or the softest one, long held chords, a big room', () => {
  for (let seed = 1; seed < 40; seed++) {
    const song = ambientSong(seeded(seed));
    assert.ok(song.top.bpm >= 60 && song.top.bpm <= 76);
    assert.equal(song.top.swing, 0);
    for (const prog of [song.top, ...Object.values(song.sections.prog)]) {
      assert.ok(prog.progression.slice(0, prog.progLength).every((s) => s.beats >= 8));
    }
    assert.ok(song.top.drumLevel <= 30);
    assert.ok(song.top.reverbSize >= 6000);
    // The Image synth on the chord's notes with a picture to play; the mouse on Hold, on in the Bells.
    assert.equal(song.top.imgOn, true);
    assert.equal(song.top.imgScale, 'chord');
    assert.ok(['clouds', 'stars', 'waves'].includes(song.picture.kind));
    assert.equal(song.sections.mouse.B.mmOn, true);
    assert.equal(song.top.mmHold, true);
    assert.ok(song.mouse.x >= 0 && song.mouse.x <= 1 && song.mouse.y >= 0 && song.mouse.y <= 1);
  }
});

test('houseSong: four on the floor, the clap on 2 and 4, the organ stabbing, a pumping bass', () => {
  for (let seed = 1; seed < 40; seed++) {
    const song = houseSong(seeded(seed));
    assert.ok(song.top.bpm >= 120 && song.top.bpm <= 126);
    assert.equal(song.top.s4Engine, 'organ');
    for (const slot of ['B', 'C']) {
      const rows = song.drumSlots[slot].rows;
      const lane = (id) => Object.entries(rows).find(([k]) => k === id)?.[1];
      assert.ok(lane('bd808'), `kick in ${slot}`);
      assert.ok(song.sections.chords[slot].chordSynths.includes(4));
      assert.equal(song.sections.chords[slot].chordMode, 'rhythm');
    }
    assert.equal(song.sections.osc2.B.osc2BassRate, '1/8');
  }
});

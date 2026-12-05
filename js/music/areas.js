'use strict';
// Music for the places between fights: home, the training yard, and the moment a boss falls. See core/score.js and
// docs/plan/13-score.md ("The FromSoftware rework"). The title and opening are in front.js.
(() => {
const { seq, arp, pads, drums, hit } = Mu;
const B3 = { barLen: 12 };

// HOME · "Ember Rest". E minor, 3/4, 56 bpm. Firelink's recipe: slow, minor, softened by a diminished chord and
// inversions that never quite settle; strings, piano, harp and a music box a little out of tune; no drums and no
// brass; whole bars of rest where the tune stops and you wait for it to come back.
// The A chords: i - #vii°7 - i - iv6/4 - VI - #vi half-diminished - V - i (the bass moves by step or holds).
const HA = ['E2 E3 G3 B3', 'D#2 D#3 F#3 A3 C4', 'E2 E3 G3 B3', 'E2 E3 A3 C4', 'C2 E3 G3 C4', 'A1 F#3 A3 C4 E4', 'B1 D#3 F#3 B3', 'E2 E3 G3 B3'];
const HA_PAD = ['E3 G3 B3', 'D#3 F#3 A3 C4', 'E3 G3 B3', 'E3 A3 C4', 'E3 G3 C4', 'F#3 A3 C4', 'D#3 F#3 B3', 'E3 G3 B3'];
const HA_TUNE = 'B4.8 G4.4 | F#4.4 A4.4 C5.4 | B4.12> | r.4 C5.4 E5.4< | E5.6 D5.2 C5.4 | C5.4 A4.4 E5.4 | D#5.12> | E5.8> r.4';
// The B chords: VI - III6 - iv - i6 - the Neapolitan (F, bII6) - V - iv6 - V7 in first inversion
const HB = ['C2 E3 G3 C4', 'B1 D3 G3 B3', 'A1 E3 A3 C4', 'G1 E3 G3 B3', 'A1 F3 A3 C4', 'B1 D#3 F#3 B3', 'C2 E3 A3 C4', 'D#2 F#3 A3 B3'];
const HB_PAD = ['E3 G3 C4', 'D3 G3 B3', 'E3 A3 C4', 'E3 G3 B3', 'F3 A3 C4', 'D#3 F#3 B3', 'E3 A3 C4', 'F#3 A3 B3'];
const homePiano = (chords, dyn) => arp(chords, [0, 1, 2, 3, 2, 1], 'piano', 0, { ...B3, every: 2, dyn, accent: true, release: 2.2 });
const mbox = (str, dyn) => seq(dyn + ' ' + str, 'gmmbox', 0, { ...B3, tr: -0.12, release: 2.5 });
const HOME = {
  title: 'HOME', name: 'Ember Rest', info: 'E minor · 3/4 · 56 bpm · solo violin, piano, harp, music box, strings, a soft choir',
  bpm: 56, barLen: 12, loop: 1, in: 3,
  mix: { piano: 0.42, vln: 0.4, vla: 0.26, vc: 0.36, cb: 0.28, harp: 0.4, gmmbox: 0.3, gmoohs: 0.16 },
  sections: [
    { name: 'MUSIC BOX', bars: 4, build: () => [
      ...arp(['E3 G3 B3 E4', 'D#3 F#3 A3 C4', 'E3 G3 B3 E4', 'E3 A3 C4 E4'], [0, 1, 2, 3, 2, 1], 'harp', 0, { ...B3, every: 2, dyn: 'pp' }),
      ...mbox('B5.8 G5.4 | F#5.4 A5.4 C6.4 | B5.12 | r.12', 'p'),
      ...seq('pp E2.24 E2.24', 'cb', 0, { ...B3, attack: 2 }),
    ] },
    { name: 'A · VIOLIN', bars: 8, build: () => [
      ...homePiano(HA, 'p'),
      ...seq('mp ' + HA_TUNE, 'vln', 0, { ...B3, attack: 0.12, vib: 12, release: 1.2 }),
      ...pads(HA_PAD, 'vla', 0, { ...B3, dyn: 'pp', swell: 0 }),
      ...seq('pp E2.24 E2.12 C2.12 B1.12 B1.12 E2.12', 'cb', 0, { ...B3, attack: 1 }),
    ] },
    { name: 'REST', bars: 2, build: () => [
      ...seq('pp E3.4 B3.4 r.4 | r.12', 'harp', 0, { ...B3, release: 4 }),
    ] },
    { name: 'B · CELLO', bars: 8, build: () => [
      ...homePiano(HB, 'p'),
      ...seq('mp E4.8 G4.4 | D4.4 B3.4 G3.4 | A3.8 C4.4 | B3.12> | A3.4 C4.4 F4.4< | F#4.8 D#4.4 | E4.6 C4.2 A3.4 | B3.12>', 'vc', 0, { ...B3, attack: 0.15, vib: 10, release: 1.2 }),
      ...mbox('r.12 | r.4 G5.4 B5.4 | r.12 | r.12 | r.4 F5.4 A5.4 | r.12 | r.12 | r.4 D#6.4 F#6.4', 'pp'),
      ...pads(HB_PAD, 'vla', 0, { ...B3, dyn: 'pp', swell: 0 }),
      ...pads([null, null, null, null, 'A5', 'B5', 'A5', 'B5'], 'vln', 0, { ...B3, dyn: 'pp' }),
    ] },
    { name: "A' · VOICES", bars: 8, build: () => [
      ...homePiano(HA, 'mp'),
      ...seq('mf ' + HA_TUNE, 'vln', 0, { ...B3, attack: 0.1, vib: 14, release: 1.4 }),
      ...seq('mp ' + HA_TUNE, 'vc', 0, { ...B3, oct: -1, attack: 0.15, v: 0.7 }),
      ...pads(HA_PAD, 'gmoohs', 0, { ...B3, dyn: 'pp' }),
      ...arp(HA.map(c => c.split(' ').slice(1).join(' ')), [-1, -1, 0, 1, 2, 3], 'harp', 0, { ...B3, every: 2, dyn: 'pp', oct: 1 }),
      ...seq('p E2.24 E2.12 C2.12 B1.12 B1.12 E2.12', 'cb', 0, { ...B3, attack: 1 }),
    ] },
    { name: 'STILL', bars: 2, build: () => [
      ...seq('ppp E3+B3.24>', 'vla', 0, { ...B3, attack: 1.5 }),
    ] },
    { name: 'MUSIC BOX ALONE', bars: 4, build: () => [
      ...mbox('B5.8 G5.4 | F#5.4 A5.4 C6.4 | D#5.12 | E5.12', 'pp'),
      ...seq('ppp E2.48>', 'cb', 0, { ...B3, attack: 2 }),
    ] },
  ],
};

// YARD · "Drill". D Dorian, 3/4, 84 bpm. The one warm place: a solo violin over a harp that never stops, a small
// drum keeping the step, the shakuhachi taking the tune the second time, and a cello line under the last pass.
// No choir.
const YD = ['D3 A3 D4 F4', 'G2 B3 D4 G4', 'D3 A3 D4 F4', 'C3 G3 C4 E4', 'D3 A3 D4 F4', 'B2 G3 B3 D4', 'A2 E3 A3 C4', 'D3 A3 D4 F4'];
const YD_TUNE = 'D5.4 F5.4 A5.4 | B5.8 A5.4 | F5.4 E5.4 D5.4 | E5.12 | D5.4 F5.4 A5.4 | B5.6 C6.2 D6.4 | C6.4 A5.4 E5.4 | D5.12';
const yardHarp = dyn => arp(YD, [0, 1, 2, 3, 2, 1], 'harp', 0, { ...B3, every: 2, dyn });
const yardDrum = (bars, v) => [...drums('x.....3.3...|x.....3.3.2.', 'shime', 0, bars, { ...B3, v }), ...drums('X...........', 'taiko', 0, bars, { ...B3, v: v * 0.7 })];
const YARD = {
  title: 'TRAINING YARD', name: 'Drill', info: 'D Dorian · 3/4 · 84 bpm · solo violin, harp, shakuhachi, cello, strings, small drums',
  bpm: 84, barLen: 12, loop: 1,
  mix: { vln: 0.42, harp: 0.4, gmshaku: 0.4, vc: 0.36, vla: 0.24, cb: 0.3, vcpizz: 0.4, shime: 0.3, taiko: 0.3 },
  sections: [
    { name: 'HARP', bars: 4, build: () => [...yardHarp('mp').slice(0, 24), ...yardDrum(4, 0.7)] },
    { name: 'VIOLIN', bars: 8, build: () => [
      ...yardHarp('mp'), ...yardDrum(8, 0.8),
      ...seq('mf ' + YD_TUNE, 'vln', 0, { ...B3, attack: 0.08, vib: 12 }),
      ...arp(YD.map(c => c.split(' ')[0]), [0, -1, -1, -1, -1, -1], 'vcpizz', 0, { ...B3, every: 2, dyn: 'mp', oct: -1, hold: 4 }),
    ] },
    { name: 'SHAKUHACHI', bars: 8, build: () => [
      ...yardHarp('p'), ...yardDrum(8, 0.6),
      ...seq('mf ' + YD_TUNE, 'gmshaku', 0, { ...B3, oct: -1, breath: 0.3, vib: 10 }),
      ...pads(['D4 F4', 'D4 G4', 'D4 F4', 'C4 E4', 'D4 F4', 'D4 G4', 'C4 E4', 'D4 F4'], 'vla', 0, { ...B3, dyn: 'pp' }),
      ...seq('p D2.24 C2.12 D2.12 B1.12 A1.12 D2.12', 'cb', 0, { ...B3 }),
    ] },
    { name: 'TOGETHER', bars: 8, build: () => [
      ...yardHarp('mp'), ...yardDrum(8, 0.9),
      ...seq('f ' + YD_TUNE, 'vln', 0, { ...B3, attack: 0.06, vib: 14 }),
      ...seq('mp F3.12 | G3.8 F#3.4 | F3.12 | E3.12 | F3.8 A3.4 | G3.12 | E3.8 G3.4 | F3.12', 'vc', 0, { ...B3, attack: 0.1 }),
      ...seq('mp D2.24 C2.12 D2.12 B1.12 A1.12 D2.12', 'cb', 0, { ...B3 }),
    ] },
  ],
};

// WON · "Felled". Plays once when a boss falls. The fight's music cuts at once; a deep boom; then one chord of choir
// and strings (D minor with an added ninth, never major) swells and fades; then quiet. No fanfare: the relief is the
// silence after it.
const WON = {
  title: 'BOSS FALLS', name: 'Felled', info: 'D minor add 9 · cut, boom, one choir-and-strings chord, then silence (plays once)',
  bpm: 60, barLen: 16, loop: 0, once: true, hard: true, cut: true,
  mix: { timp: 0.55, bdrum: 0.5, gong: 0.45, gmchoir: 0.3, gmoohs: 0.2, vla: 0.3, vc: 0.34, cb: 0.36, vln: 0.24, gmtubes: 0.2 },
  sections: [
    { name: 'FELLED', bars: 3, build: () => [
      hit('bdrum', 0, 0, 0.6, 'ff'), hit('timp', 0, 0, 0.6, 'ff'), hit('gong', 0, 0, 0.6, 'f'),
      ...seq('r.2 pp D3+A3+E4+F4.10< mf D3+A3+E4+F4.20>', 'gmchoir', 0, { attack: 1.2, release: 2.5 }),
      ...seq('r.2 pp A5.12< p A5.18>', 'gmoohs', 0, { attack: 1.5, release: 2 }),
      ...seq('r.2 pp D4+A4.10< mp D4+A4.20>', 'vla', 0, { attack: 1, release: 2.5 }),
      ...seq('r.2 pp D3.10< mp D3.20>', 'vc', 0, { attack: 1, release: 2.5 }),
      ...seq('r.2 p D2.30>', 'cb', 0, { attack: 0.5, release: 2.5 }),
      ...seq('r.4 pp E5.10< p E5.18>', 'vln', 0, { attack: 1.5, release: 2 }),
      ...seq('r.8 pp D5.8', 'gmtubes', 0, { release: 4 }),
    ] },
  ],
};

SONGS.yard = YARD;
SONGS.won = WON;
SONGS.home = HOME;
})();

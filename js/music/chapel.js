'use strict';
// The Drowned Chapel: its floors' fight theme and exploring song, and the Bell Warden's two phases. Dark Souls
// cathedral colour: organ, men's choir, brass chorale, tubular bells. See core/score.js and docs/plan/13.
(() => {
const { seq, arp, pads, drums, hit, rise, impact, midi, DYN } = Mu;
const NN = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const nm = m => NN[m % 12] + (Math.floor(m / 12) - 1);
const up = (m, min) => { while (m < min) m += 12; return m; };
// one note at a bar and a sixteenth
const nt = (inst, n, bar, step, len, dyn = 'mf', o = {}) => ({ t: bar * (o.barLen || 16) + step, inst, m: midi(n) + 12 * (o.oct || 0) + (o.tr || 0), len, v: DYN[dyn] * (o.v || 1), swell: o.swell || 0, o });
const B = { barLen: 12 };
const b12 = (o = {}) => ({ barLen: 12, ...o });

// A tubular bell on the note (C rings as C5, F# as F#4), with a low piano octave under it and the gong on big ones
function tube(pc, bar, step = 0, dyn = 'f', o = {}, big = false) {
  const m = up(midi(pc + '4'), 62), ev = [nt('gmtubes', nm(m), bar, step, 12, dyn, o), nt('piano', pc + '1', bar, step, 10, dyn, o), nt('piano', pc + '2', bar, step, 10, dyn, o)];
  if (big) ev.push(hit('gong', dyn === 'p' || dyn === 'mp' ? 1 : 0, bar, step, dyn, o));
  return ev;
}
// A tutti stab (horns dropping an octave where they have no recording): horns, trombones and spiccato strings short on a chord, a low piano octave and timpani under it
function stab(chord, bass, bar, step, dyn = 'ff', o = {}) {
  const ns = chord.split(' ');
  return [
    ...ns.map(n => { const m = midi(n) + (o.tr || 0); return nt('hornstac', n, bar, step, 1.5, dyn, { ...o, oct: m >= 66 && m <= 68 ? -1 : 0 }); }), ...ns.map(n => nt('tbnstac', n, bar, step, 1.5, dyn, o)),
    ...ns.map(n => nt('vlaspic', n, bar, step, 1.5, dyn, { ...o, oct: 1 })), ...ns.map(n => nt('vlnspic', n, bar, step, 1.5, dyn, { ...o, oct: 2 })),
    nt('piano', bass, bar, step, 4, dyn, o), nt('piano', bass, bar, step, 4, dyn, { ...o, oct: -1 }), hit('timp', 2, bar, step, dyn, o),
  ];
}
// Strings driving in 6/8: double basses on the eighths, cellos in sixteenths (root, octave, fifth) leaning on
// beats 1 and 4, all on the stepwise bass
const ACC6 = [1.35, 0.65, 0.8, 0.7, 0.9, 0.7, 1.2, 0.65, 0.8, 0.7, 0.9, 0.75];
function drive6(bass, bar, dyn, o = {}) {
  return [
    ...arp(bass, [0], 'cbspic', bar, { ...b12(o), every: 2, dyn, acc: [1.35, 0.75, 0.85, 1.2, 0.75, 0.85] }),
    ...arp(bass.map(n => { const m = up(midi(n), 36); return [m, m + 12, m + 7].map(nm).join(' '); }), [0, 0, 1, 0, 2, 0, 0, 0, 1, 0, 2, 1], 'vcspic', bar, { ...b12(o), every: 1, dyn, acc: ACC6, hold: 1.5 }),
  ];
}
// a fast harp run up two octaves of a chord, ending at the bar's end
const harpRun = (chord, bar, dyn = 'mp', o = {}) => arp([chord], [-1, -1, -1, -1, 0, 1, 2, 3, 4, 5, 6, 7], 'harp', bar, { ...b12(o), every: 1, dyn, hold: 3 });

// ===================================================================================== GATE FLOORS
// The floor motif: C C Eb D Eb G (the first bar of the fight theme).
const GC = 'C4.2 C4.2 Eb4.2 D4.2 Eb4.2 G4.2 | F4.6 Eb4.4 D4.2 | C4.2 C4.2 Eb4.2 F4.2 G4.2 Ab4.2 | G4.6 F#4.6 | Eb4.2 Eb4.2 G4.2 Ab4.2 Bb4.2 B4.2 | C5.6 Bb4.4 Ab4.2 | G4.4 F4.2 Eb4.4 D4.2 | C4.12';
const GC_BASS = ['C2', 'Ab1', 'G1', 'F#1', 'G1', 'Ab1', 'G1', 'C2'];
const GC_CH = ['C3 Eb3 G3', 'F3 Ab3 C4', 'G3 C4 Eb4', 'F#3 A3 C4 Eb4', 'Eb3 G3 B3', 'Ab3 C4 Eb4', 'G3 B3 D4 F4', 'C3 Eb3 G3'];
const GB = 'G4.6 Ab4.6 | G4.4 F4.2 Eb4.6 | F4.6 G4.6 | Ab4.12 | Bb4.6 Ab4.6 | G4.4 F4.2 Eb4.6 | D4.4 Eb4.2 F4.6 | G4.12';
const GB_BASS = ['C2', 'Bb1', 'Ab1', 'Ab1', 'Db2', 'C2', 'B1', 'C2'];
const GB_CH = ['C3 Eb3 G3', 'Bb2 Eb3 G3', 'Ab2 C3 F3', 'Ab2 C3 Eb3', 'Db3 F3 Ab3 Bb3', 'C3 Eb3 G3', 'B2 D3 F3 G3', 'C3 Eb3 G3'];
const x2 = a => a.concat(a);

// DROWNED CHAPEL · "Nave". C harmonic minor, 6/8, 168 bpm (112 dotted-quarter beats). Cellos and basses drive in
// 6/8 on a bass that walks by step; an organ pedal under it. The tune first on violins with horns and trombones
// an octave under, then violins high with the men's choir on the chords; a second tune on trumpets with choir and
// tubular bells; a short breather of harp and marimba; then the tune with everything. Percussion only marks:
// timpani on phrase downbeats and rolls into them, tutti stabs, bells.
function nave(full) {
  const ev = [
    ...seq('mp C1+C2.192', 'organped', 0, B),
    ...drive6(x2(GC_BASS), 0, full ? 'f' : 'mf'),
    ...seq('mf ' + GC, 'vln', 0, b12({ release: 0.25 })), ...seq('mf ' + GC, 'horn', 0, b12({ oct: -1, v: 0.8, release: 0.25 })), ...seq('mf ' + GC, 'tbn', 0, b12({ oct: -1, v: 0.75, release: 0.25 })),
    ...seq('f ' + GC, 'vln', 8, b12({ oct: 1, release: 0.25 })), ...seq('f ' + GC, 'horn', 8, b12({ oct: -1, release: 0.25 })), ...seq('mf ' + GC, 'tbn', 8, b12({ oct: -1, release: 0.25 })),
    ...pads(GC_CH, 'gmchoir', 8, b12({ dyn: full ? 'f' : 'mf' })), ...pads(GC_CH, 'tbn', 8, b12({ dyn: 'mp', v: 0.7 })),
    ...tube('C', 0, 0, 'f', B, true), ...tube('Gb', 4, 0, 'mf', B), ...tube('C', 8, 0, 'f', B, true), ...tube('Gb', 12, 0, 'mf', B),
    hit('timp', 2, 0, 0, 'f', B), hit('timp', 2, 8, 0, 'f', B), hit('timproll', 1, 7, 0, 'mf', B), hit('timproll', 0, 15, 0, 'f', B),
    ...stab('F#3 A3 C4 Eb4', 'F#1', 3, 6, 'f', B), ...stab('G3 B3 D4 F4', 'G1', 7, 6, 'ff', B), ...stab('F#3 A3 C4 Eb4', 'F#1', 11, 6, 'f', B), ...stab('G3 B3 D4 F4', 'G1', 15, 6, 'ff', B),
  ];
  if (full) ev.push(
    ...pads(GC_CH, 'gmchoir', 0, b12({ dyn: 'mf' })), ...pads(x2(GC_CH), 'organ', 0, b12({ dyn: 'mp', swell: 0 })),
    ...seq('f ' + GC, 'tpt', 8, b12({ v: 0.85, release: 0.25 })),
    ...seq('mp G5.24 Ab5.24 G5.24 Ab5.12 G5.12', 'gmoohs', 8, b12({ attack: 0.4 })),
    ...pads(x2(GC_CH), 'gmtrem', 0, b12({ dyn: 'p', oct: 2 })),
  );
  return ev;
}
const GATE_CHAPEL = {
  title: 'DROWNED CHAPEL', name: 'Nave', info: 'C harmonic minor · 6/8 · 168 bpm · driving strings, violins, horns, trombones, trumpets, men\'s choir, organ, tubular bells, timpani', bpm: 168, barLen: 12, cls: 'floor', loop: 1, gain: 0.75, in: 1.5, out: 4,
  mix: { organ: 0.16, organped: 0.26, cbspic: 0.55, vcspic: 0.28, vlaspic: 0.24, vlnspic: 0.2, vln: 0.34, horn: 0.45, tbn: 0.4, tpt: 0.3, hornstac: 0.34, tbnstac: 0.34, gmchoir: 0.28, gmoohs: 0.26, gmtrem: 0.24, gmtubes: 0.3, piano: 0.3, harp: 0.34, marimba: 0.28, timp: 0.5, timproll: 0.4, gong: 0.34 },
  sections: [
    { name: 'INTRO', bars: 4, build: () => [
      // a bell, the organ's low C swelling, string tremolo rising, then the strings start
      ...tube('C', 0, 0, 'mf', B, true),
      ...seq('pp C1+C2.48<', 'organped', 0, b12({ attack: 1.5 })), ...seq('pp G3+C4.24< Ab3+C4.24<', 'gmtrem', 0, b12({ attack: 0.8 })),
      ...drive6(['C2', 'C2'], 2, 'mp'),
      hit('timproll', 1, 3, 0, 'mf', B),
    ] },
    // the tune on violins over horns and trombones, then high with the men's choir on the chords
    { name: 'NAVE', bars: 16, build: () => nave(false) },
    // the second tune on trumpets, horns under it, choir on the chords, bells every two bars
    { name: 'BELLS', bars: 16, build: () => [
      ...drive6(x2(GB_BASS), 0, 'f'),
      ...seq('f ' + GB, 'tpt', 0, b12({ release: 0.3 })), ...seq('mf ' + GB, 'horn', 0, b12({ oct: -1, release: 0.3 })),
      ...seq('f ' + GB, 'tpt', 8, b12({ release: 0.3 })), ...seq('f ' + GB, 'vln', 8, b12({ oct: 1, release: 0.3 })), ...seq('mf ' + GB, 'horn', 8, b12({ oct: -1, release: 0.3 })),
      ...pads(x2(GB_CH), 'gmchoir', 0, b12({ dyn: 'mf' })), ...pads(x2(GB_CH), 'tbn', 0, b12({ dyn: 'mp' })),
      ...[0, 2, 4, 6, 8, 10, 12, 14].flatMap(b => tube(b % 4 ? 'Gb' : 'C', b, 0, 'f', B, b % 8 === 0)),
      ...[0, 4, 8, 12].map(b => hit('timp', 2, b, 0, 'f', B)), hit('timproll', 1, 7, 0, 'f', B), hit('timproll', 0, 15, 0, 'f', B),
      ...stab('B2 D3 F3 Ab3', 'B1', 6, 6, 'f', B), ...stab('B2 D3 F3 Ab3', 'B1', 14, 6, 'ff', B),
    ] },
    // the breather, same pulse: harp runs and soft marimba over the pedal, the motif on a lone violin
    { name: 'FLOOD', bars: 4, build: () => [
      ...seq('mp C1+C2.48', 'organped', 0, B),
      ...arp(['C2', 'Ab1', 'F1', 'G1'], [0, -1, -1, 0, -1, -1], 'cbspic', 0, b12({ every: 2, dyn: 'mp' })),
      ...arp(['C4 G4 Eb5', 'C4 Ab4 Eb5', 'C4 F4 Ab4', 'B3 D4 G4'], [0, -1, 2, 1, -1, 2], 'marimba', 0, b12({ every: 2, dyn: 'p' })),
      ...harpRun('C3 Eb3 G3 C4', 1), ...harpRun('G2 B2 D3 F3', 3),
      ...seq('mp C5.2 C5.2 Eb5.2 D5.6 | r.12 | C5.2 C5.2 Eb5.2 F5.6 | G5.12<', 'vln', 0, B),
      hit('timproll', 0, 3, 0, 'mf', B),
    ] },
    // everything: violins, trumpets, choir on both phrases, organ, a high voice over it
    { name: 'NAVE · FULL', bars: 16, build: () => nave(true) },
  ],
};

// DROWNED CHAPEL · HUSH · "Still Water". C minor, 60 bpm, for exploring. An organ pedal and low strings on C, the
// cave's sound, a far tubular bell or struck bell now and then, the choir's "ooh" swelling rarely, and the floor
// motif in pieces on a solo violin or a piano, with long silences between.
const at = (bar, line, inst, o = {}) => seq(line, inst, bar, o);
const CHAPEL_HUSH = {
  title: 'DROWNED CHAPEL · HUSH', name: 'Still Water', info: 'C minor · 60 bpm · organ pedal, low strings, solo violin, piano, choir oohs, far bells', bpm: 60, barLen: 16, cls: 'floor', loop: 1, amb: 'cave', in: 3, out: 3, gain: 0.8,
  mix: { organped: 0.22, cb: 0.3, vc: 0.26, vln: 0.3, piano: 0.3, gmoohs: 0.24, gmtubes: 0.22, rin: 0.26, timproll: 0.25 },
  sections: [
    { name: 'INTRO', bars: 1, build: () => [...seq('pp C1+C2.16<', 'organped', 0, { attack: 2 })] },
    { name: 'HUSH', bars: 30, build: () => [
      ...seq('pp C1+C2.240 C1+C2.240', 'organped', 0, {}), ...seq('pp C2.240 C2.240', 'cb', 0, { attack: 2 }),
      ...seq('pp C3+G3.112< r.16 C3+G3.112> r.16 r.96 C3+G3.128<', 'vc', 0, { attack: 2 }),
      nt('gmtubes', 'C5', 2, 0, 16, 'pp'), hit('rin', 3, 8, 0, 'pp'), nt('gmtubes', 'Gb4', 13, 0, 16, 'pp'), hit('rin', 3, 20, 8, 'pp'), nt('gmtubes', 'C5', 24, 0, 16, 'pp'),
      ...pads(['C4 Eb4 G4'], 'gmoohs', 6, { dyn: 'pp', per: 2 }), ...pads(['Ab3 C4 Eb4'], 'gmoohs', 17, { dyn: 'pp', per: 3 }), ...pads(['G3 B3 D4'], 'gmoohs', 27, { dyn: 'pp', per: 2 }),
      ...at(4, 'pp C5.4 C5.4 Eb5.8 | D5.16>', 'vln', { attack: 0.3 }),
      ...at(10, 'p C5.6 Eb5.2 D5.8 | r.16', 'piano'),
      ...at(15, 'pp Eb5.4 G5.8 F5.4 | Eb5.16>', 'vln', { attack: 0.3 }),
      ...at(21, 'p C4.4 C4.4 Eb4.4 D4.4 | r.16', 'piano'),
      hit('timproll', 0, 22, 0, 'pp'),
      ...at(26, 'pp G4.8 Ab4.8 | G4.16>', 'vln', { attack: 0.3 }),
    ] },
  ],
};

// ===================================================================================== THE BELL WARDEN
// Shared by both phases. The Warden's cell: C, Eb, D, then a drop to F# (C and F# are also his two bells). The
// melody is 16 bars of 3/4 grown from it, on a bass that walks down by step through inversions, with harmonic-minor
// colour: the diminished seventh, the augmented III, the Neapolitan Db.
const MEL = 'C4.6 Eb4.2 D4.4 | F#3.4 G3.8 | C4.6 Eb4.2 F4.4 | G4.12 | Ab4.6 G4.2 F4.4 | Eb4.4 D4.4 C4.4 | B3.6 C4.2 D4.4 | G3.12 | C4.6 Eb4.2 D4.4 | F#3.4 G3.4 Ab3.4 | Bb3.6 Ab3.2 G3.4 | F3.4 Eb3.4 Db4.4 | C4.6 B3.2 Ab3.4 | G3.8 F3.4 | Ab3.4 B3.4 D4.4 | C4.12';
const BASS = ['C2', 'B1', 'Bb1', 'Ab1', 'F1', 'G1', 'G1', 'G1', 'C2', 'F#1', 'G1', 'F1', 'Ab1', 'G1', 'Ab1', 'C2'];
const CHB = ['C3 Eb3 G3', 'B2 D3 G3', 'Bb2 Eb3 G3', 'Ab2 C3 Eb3 G3', 'F3 Ab3 C4', 'G3 C4 Eb4', 'G3 B3 D4', 'G3 B3 Eb4', 'C3 Eb3 G3', 'F#3 A3 C4 Eb4', 'G3 Bb3 Eb4', 'F3 Ab3 Db4', 'Ab3 B3 D4 F4', 'G3 B3 D4 F4', 'Ab3 B3 D4 F4', 'C3 Eb3 G3 C4'];
const BASSLINE = BASS.map(n => n + '.12').join(' ');

// BELL WARDEN · "The Hours". C harmonic minor, 3/4, 88 bpm. Opens thin: one tubular bell and a solo violin with
// the cell. Then the melody on violins over strings and a soft organ, the men's choir entering halfway; then the
// melody low on horns and trombones as a chorale with the choir doubling the chords, organ, violins and tremolo
// above, tutti stabs at the phrase ends. The bells (C, then F#) ring on every fourth bar; timpani roll into
// phrases; no drum groove.
const BELL_MIX = { vln: 0.34, vla: 0.28, vc: 0.36, cb: 0.45, horn: 0.45, tbn: 0.42, tuba: 0.36, organ: 0.16, organped: 0.26, gmchoir: 0.3, gmoohs: 0.26, gmtrem: 0.24, gmtubes: 0.32, piano: 0.3, gong: 0.36, timp: 0.48, timproll: 0.42, hornstac: 0.34, tbnstac: 0.34, vlaspic: 0.24, vlnspic: 0.2 };
const BELL = {
  title: 'BELL WARDEN', name: 'The Hours', info: 'C harmonic minor · 3/4 · 88 bpm · solo violin, strings, organ, men\'s choir, horns, trombones, tubular bells, timpani', bpm: 88, barLen: 12, cls: 'boss', loop: 1, gain: 0.78, p2: 'boss-bell-2',
  mix: BELL_MIX,
  sections: [
    { name: 'INTRO', bars: 4, build: () => [
      ...tube('C', 0, 0, 'mf', B, true),
      ...seq('mp C5.6 Eb5.2 D5.4 | F#4.4 G4.8> | r.12 | r.12', 'vln', 0, b12({ attack: 0.2 })),
      ...seq('pp C1+C2.48<', 'organped', 0, b12({ attack: 1.5 })),
      ...tube('Gb', 2, 0, 'mp', B), hit('timproll', 0, 3, 0, 'p', B),
    ] },
    // the melody on violins; strings and a soft organ under it; the men's choir comes in at bar 9
    { name: 'HYMN', bars: 16, build: () => [
      ...seq('mf ' + MEL, 'vln', 0, b12({ oct: 1, release: 0.35 })),
      ...pads(CHB, 'vla', 0, b12({ dyn: 'p' })), ...seq('mp ' + BASSLINE, 'vc', 0, b12({ oct: 1 })), ...seq('mp ' + BASSLINE, 'cb', 0, B),
      ...pads(CHB, 'organ', 0, b12({ dyn: 'pp', swell: 0 })),
      ...pads(CHB.slice(8), 'gmchoir', 8, b12({ dyn: 'p' })),
      ...tube('C', 0, 0, 'f', B, true), ...tube('Gb', 4, 0, 'mf', B), ...tube('C', 8, 0, 'f', B, true), ...tube('Gb', 12, 0, 'mf', B),
      hit('timproll', 0, 7, 0, 'mp', B), hit('timproll', 1, 15, 0, 'mf', B),
    ] },
    // the melody as a low brass chorale (horns, trombones, violas) with the men's choir on the chords, organ and
    // pedal, violins an octave over it and tremolo high; tutti stabs on the dominant at the phrase ends
    { name: 'CHORALE', bars: 16, build: () => [
      ...seq('mf ' + MEL, 'horn', 0, b12({ oct: -1, release: 0.3 })), ...seq('mf ' + MEL, 'tbn', 0, b12({ oct: -1, release: 0.3 })), ...seq('mf ' + MEL, 'vla', 0, b12({ release: 0.3 })),
      ...seq('mf ' + MEL, 'vln', 0, b12({ oct: 1, v: 0.85, release: 0.3 })),
      ...pads(CHB, 'gmchoir', 0, b12({ dyn: 'mf' })), ...pads(CHB, 'organ', 0, b12({ dyn: 'mp', swell: 0 })),
      ...seq('mf ' + BASSLINE, 'organped', 0, B), ...seq('mf ' + BASSLINE, 'cb', 0, B), ...seq('mp ' + BASSLINE, 'tuba', 0, b12({ oct: 1 })),
      ...pads(CHB, 'gmtrem', 0, b12({ dyn: 'p', oct: 2 })),
      ...tube('C', 0, 0, 'f', B, true), ...tube('Gb', 4, 0, 'f', B), ...tube('C', 8, 0, 'f', B, true), ...tube('Gb', 12, 0, 'f', B),
      ...[3, 7, 11, 15].map(b => hit('timproll', b % 8 === 7 ? 1 : 0, b, 0, 'mf', B)),
      ...stab('G3 B3 D4 F4', 'G1', 7, 8, 'f', B), ...stab('Ab3 B3 D4 F4', 'Ab1', 14, 8, 'f', B), ...stab('G3 B3 D4 F4', 'G1', 15, 8, 'ff', B),
    ] },
  ],
};

// BELL WARDEN · PHASE 2 · "The Hours Strike". C# harmonic minor (up a half step), 6/8 at 168 bpm (112 dotted-
// quarter beats), a heavy sway. The same melody, faster: violins high with horns under it and the strings driving,
// organ and choir on the chords; then trumpets and trombones on the melody with the choir at its fullest, a high
// voice over it and the bells every bar; then the cell climbing a half step a bar and the hunter's call once on
// trumpets; then the first half of the melody with everything. Rise: the bridge builds while the horns state the
// cell faster and faster, the choir swells and the bells quicken.
const T = { barLen: 12, tr: 1 };
const t12 = (o = {}) => ({ ...T, ...o });
function storm(dyn, n = 16) {
  return [
    ...drive6(BASS.slice(0, n), 0, dyn, { tr: 1 }),
    ...pads(CHB.slice(0, n), 'organ', 0, t12({ dyn: 'mp', swell: 0 })), ...seq('mf ' + BASS.slice(0, n).map(x => x + '.12').join(' '), 'organped', 0, T),
  ];
}
const BELL2 = {
  title: 'BELL WARDEN · PHASE 2', name: 'The Hours Strike', info: 'C# harmonic minor · 6/8 · 168 bpm · full choir, organ, violins, trumpets, horns, trombones, tubular bells, timpani', bpm: 168, barLen: 12, cls: 'boss', loop: 1, gain: 0.8,
  mix: { ...BELL_MIX, tpt: 0.3, cbspic: 0.5, vcspic: 0.28, vctrem: 0.3, vlaspic: 0.24, snare: 0.18, odaiko: 0.22, crash: 0.24, bdrum: 0.3, cym: 0.3 },
  rise: { bars: 4, build: () => [
    ...rise('Db2', 4, B),
    ...seq('mf C3.6 Eb3.2 D3.4 | F#2.4 G2.8 | f C3.2 Eb3.2 D3.2 F#2.2 C#3.2 E3.2 | D3.1 F3.1 E3.1 G#2.1 D#3.1 F#3.1 F3.1 A2.1 F3.1 G3.1 A3.1 B3.1', 'horn', 0, t12({ release: 0.2 })),
    ...seq('r.12 | r.12 | r.12 | f D4.1 F4.1 E4.1 G#3.1 D#4.1 F#4.1 F4.1 A3.1 F4.1 G4.1 A4.1 B4.1', 'tpt', 0, t12({ release: 0.2 })),
    ...seq('pp C3+G3.48<', 'gmchoir', 0, t12({ attack: 1 })),
    ...tube('C', 0, 0, 'mf', T, true), ...tube('Gb', 2, 0, 'f', T), ...tube('C', 3, 0, 'f', T), ...tube('Gb', 3, 6, 'f', T),
  ] },
  sections: [
    { name: 'IMPACT', bars: 1, build: () => [
      ...impact('Db2', 0, B),
      ...pads(['C3 Eb3 G3 C4'], 'gmchoir', 0, t12({ dyn: 'ff', swell: -1 })), ...pads(['C4 G4'], 'gmoohs', 0, t12({ dyn: 'f', swell: -1 })),
      ...tube('C', 0, 0, 'ff', T), ...seq('ff C5.12>', 'tpt', 0, t12({ release: 0.6 })),
      ...drive6(['C2'], 0, 'f', { tr: 1 }),
    ] },
    // the melody on violins high, horns under it; organ, men's choir on the chords; bells every two bars
    { name: 'STORM', bars: 16, build: () => [
      ...storm('f'),
      ...seq('f ' + MEL, 'vln', 0, t12({ oct: 1, release: 0.3 })), ...seq('f ' + MEL, 'horn', 0, t12({ oct: -1, release: 0.3 })),
      ...pads(CHB, 'gmchoir', 0, t12({ dyn: 'mf' })), ...pads(CHB, 'tbn', 0, t12({ dyn: 'mp' })),
      ...[0, 2, 4, 6, 8, 10, 12, 14].flatMap(b => tube(b % 4 ? 'Gb' : 'C', b, 0, 'f', T, b % 8 === 0)),
      ...[0, 4, 8, 12].map(b => hit('timp', 2, b, 0, 'f', B)), hit('timproll', 1, 7, 0, 'f', B), hit('timproll', 1, 15, 0, 'f', B),
      ...stab('G3 B3 D4 F4', 'G1', 7, 6, 'ff', T), ...stab('Ab3 B3 D4 F4', 'Ab1', 14, 6, 'ff', T), ...stab('G3 B3 D4 F4', 'G1', 15, 6, 'ff', T),
    ] },
    // trumpets and trombones on the melody, the choir at its fullest, a high voice, string tremolo, a bell every bar
    { name: 'CHORUS', bars: 16, build: () => [
      ...storm('ff'),
      ...seq('f ' + MEL, 'tpt', 0, t12({ release: 0.3 })), ...seq('f ' + MEL, 'tbn', 0, t12({ oct: -1, release: 0.3 })), ...seq('f ' + MEL, 'horn', 0, t12({ oct: -1, release: 0.3 })),
      ...pads(CHB, 'gmchoir', 0, t12({ dyn: 'f' })), ...pads(CHB, 'gmchoir', 0, t12({ dyn: 'mf', oct: 1 })),
      ...seq('mf G5.24 F5.24 Eb5.24 D5.24 Eb5.24 Db5.24 D5.24 C5.24', 'gmoohs', 0, t12({ attack: 0.3 })),
      ...pads(CHB, 'gmtrem', 0, t12({ dyn: 'mf', oct: 2 })),
      ...[...Array(16).keys()].flatMap(b => tube(b % 2 ? 'Gb' : 'C', b, 0, 'f', T, b % 8 === 0)),
      ...[0, 4, 8, 12].map(b => hit('timp', 2, b, 0, 'ff', B)), hit('timproll', 1, 15, 0, 'f', B),
      ...stab('G3 B3 D4 F4', 'G1', 7, 6, 'ff', T), ...stab('G3 B3 D4 F4', 'G1', 15, 6, 'ff', T),
    ] },
    // the cell alone, a half step higher each bar, choir on each chord; the hunter's call once on trumpets; a climb
    { name: 'THE HOURS', bars: 8, build: () => {
      const ev = [];
      for (let b = 0; b < 6; b++) {
        const x = midi('C3') + b, cell = [x, x + 3, x + 2, x - 6].map(nm), line = `f ${cell[0]}.4 ${cell[1]}.2 ${cell[2]}.2 ${cell[3]}.4`;
        ev.push(...seq(line, 'horn', b, T), ...seq(line, 'tbn', b, T), ...seq(line, 'tpt', b, t12({ oct: 1, v: 0.85 })));
        ev.push(...pads([[x, x + 3, x + 7].map(nm).join(' ')], 'gmchoir', b, t12({ dyn: 'f' })), ...drive6([nm(up(x - 24, 28))], b, 'f', { tr: 1 }), ...tube(b % 2 ? 'Gb' : 'C', b, 0, 'f', T));
      }
      ev.push(
        ...seq('f C5.3 G5.3 Ab5.3 G5.3', 'tpt', 6, T), ...pads(['C3 Eb3 G3'], 'gmchoir', 6, t12({ dyn: 'f' })), ...drive6(['C2'], 6, 'f', { tr: 1 }), ...tube('C', 6, 0, 'ff', T, true),
        ...seq('mf G4.1 Ab4.1 B4.1 C5.1 D5.1 Eb5.1 F5.1 G5.1 Ab5.1 B5.1 C6.2', 'vln', 7, T),
        ...pads(['G2 B2 D3 F3'], 'gmchoir', 7, t12({ dyn: 'f' })), ...seq('f G2+D3+G3.12<', 'tbn', 7, T), ...drive6(['G1'], 7, 'f', { tr: 1 }),
        hit('timproll', 1, 7, 0, 'f', B), ...drums('112233445566', 'snare', 7, 1, { ...B, ks: [2, 0, 1] }),
        ...[0, 2, 4].map(b => hit('timp', 2, b, 0, 'f', B)),
      );
      return ev;
    } },
    // the first half of the melody with everything, ending on the tonic
    { name: 'LAST', bars: 8, build: () => [
      ...storm('ff', 8),
      ...seq('ff ' + MEL.split('|').slice(0, 7).join('|') + '| C4.12', 'tpt', 0, t12({ release: 0.3 })), ...seq('f ' + MEL.split('|').slice(0, 7).join('|') + '| C4.12', 'vln', 0, t12({ oct: 1, release: 0.3 })),
      ...seq('f ' + MEL.split('|').slice(0, 7).join('|') + '| C4.12', 'horn', 0, t12({ oct: -1, release: 0.3 })),
      ...pads(CHB.slice(0, 7).concat(['C3 Eb3 G3 C4']), 'gmchoir', 0, t12({ dyn: 'f' })), ...pads(['C4 G4', 'B3 G4', 'Bb3 G4', 'Ab3 Eb4', 'Ab3 F4', 'G3 Eb4', 'G3 D4', 'G3 C4'], 'gmoohs', 0, t12({ dyn: 'mf' })),
      ...[0, 2, 4, 6].flatMap(b => tube(b % 4 ? 'Gb' : 'C', b, 0, 'f', T, b === 0)), ...tube('C', 7, 0, 'ff', T, true),
      ...[0, 4].map(b => hit('timp', 2, b, 0, 'ff', B)), hit('timproll', 1, 6, 0, 'f', B),
    ] },
  ],
};

SONGS['gate-chapel'] = GATE_CHAPEL;
SONGS['gate-chapel-hush'] = CHAPEL_HUSH;
SONGS['boss-bell'] = BELL;
SONGS['boss-bell-2'] = BELL2;
})();

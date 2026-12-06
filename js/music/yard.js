'use strict';
// The Gallows Yard: its floors' fight theme and exploring song, and Hale and Hollow's two phases. Bloodborne's
// colour (rule 10 of the rework in docs/plan/13): strings first, harpsichord, a soprano "ooh", the choir only in
// block chords, no organ, no brass tune. Everything is in 6/4 (barLen 24): each bar a heavy beat and a light one.
// Beat 1 is Hale (a low piano octave and the bass drum); beat 4 is Hollow (strings struck short with a woodblock
// under them, as col legno sounds, and a harpsichord snap). See docs/plan/14 (A11), core/score.js.
(() => {
const { seq, arp, pads, hit, impact, midi, DYN } = Mu;
const NN = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const nm = m => NN[m % 12] + (Math.floor(m / 12) - 1);
const BL = 24;
const y = (o = {}) => ({ barLen: BL, ...o });
const nt = (inst, n, bar, step, len, dyn = 'mf', o = {}) => ({ t: bar * (o.barLen || BL) + step, inst, m: midi(n) + 12 * (o.oct || 0) + (o.tr || 0), len, v: DYN[dyn] * (o.v || 1), swell: o.swell || 0, scoop: !!o.scoop, fall: !!o.fall, o });
const later = (ev, steps) => ev.map(e => ({ ...e, t: e.t + steps }));
const soft = d => ['ppp', 'pp', 'p', 'mp'].includes(d);
const top2 = ch => ch.split(' ').slice(-2);

// The two beats over a list of half bars [bass, chord]: Hale on each first half, Hollow on each second
function pulse(halves, bar, dyn, o = {}) {
  const ev = [];
  halves.forEach(([bass, ch], h) => {
    const b = bar + Math.floor(h / 2), s = (h % 2) * 12, O = y(o);
    if (h % 2 === 0) ev.push(nt('piano', bass, b, s, 10, dyn, { ...O, oct: -1 }), nt('piano', bass, b, s, 10, dyn, O), hit('bdrum', soft(dyn) ? 1 : 0, b, s, dyn, O));
    else ev.push(
      nt('cbspic', bass, b, s, 2, dyn, O), ...top2(ch).map(n => nt('vlaspic', n, b, s, 1.2, dyn, { ...O, oct: 1 })),
      hit('wood', soft(dyn) ? 3 : 2, b, s, soft(dyn) ? 'p' : 'mf', O), ...ch.split(' ').map(n => nt('gmharpsi', n, b, s, 1, dyn, { ...O, oct: 1 })),
    );
  });
  return ev;
}
// Chords held for half a bar each (null for none)
const hpads = (list, inst, bar, dyn, o = {}) => list.flatMap((ch, h) => ch ? ch.split(' ').map(n => nt(inst, n, bar + Math.floor(h / 2), (h % 2) * 12, o.len || 12, dyn, y(o))) : []);
// A stab on Hollow's beat: the choir, struck strings, the harpsichord, a low piano octave and timpani
const stab = (ch, bass, bar, step, dyn = 'f', o = {}) => [
  ...ch.split(' ').map(n => nt('gmchoir', n, bar, step, 4, dyn, y(o))), ...ch.split(' ').map(n => nt('vlaspic', n, bar, step, 1.5, dyn, y({ ...o, oct: 1 }))),
  ...ch.split(' ').map(n => nt('gmharpsi', n, bar, step, 1, dyn, y({ ...o, oct: 1 }))), nt('vcspic', bass, bar, step, 1.5, dyn, y({ ...o, oct: 1 })),
  nt('piano', bass, bar, step, 6, dyn, y(o)), nt('piano', bass, bar, step, 6, dyn, y({ ...o, oct: -1 })), hit('timp', 2, bar, step, dyn, y(o)),
];
const tube = (n, bar, step, dyn, o = {}) => nt('gmtubes', n, bar, step, 20, dyn, y(o));
// Struck strings in eighths over each half bar's chord, heavy on Hale's beat and lighter on Hollow's
const OST_ACC = [1.35, 0.68, 0.8, 0.68, 0.8, 0.68, 1.15, 0.68, 0.8, 0.68, 0.8, 0.68];
function osti(halves, bar, inst, dyn, o = {}) {
  const ev = [], pat = [0, 1, 2, 1, 2, 1];
  halves.forEach(([, ch], h) => {
    const ns = ch.split(' ').slice(0, 3);
    for (let i = 0; i < 6; i++) ev.push(nt(inst, ns[pat[i] % ns.length], bar + Math.floor(h / 2), (h % 2) * 12 + i * 2, 1.6, dyn, y({ ...o, v: (o.v || 1) * OST_ACC[(h % 2) * 6 + i] })));
  });
  return ev;
}
// The harpsichord running in eighths up and down each half bar's chord
function harpsi(halves, bar, dyn, o = {}) {
  const ev = [], pat = [0, 1, 2, 3, 2, 1];
  halves.forEach(([, ch], h) => {
    const ns = ch.split(' ').map(midi).slice(0, 3); ns.push(ns[0] + 12);
    for (let i = 0; i < 6; i++) ev.push(nt('gmharpsi', nm(ns[pat[i]] + 12), bar + Math.floor(h / 2), (h % 2) * 12 + i * 2, 2, dyn, y({ ...o, v: (o.v || 1) * (i === 0 ? 1.15 : 0.85) })));
  });
  return ev;
}

// ===================================================================================== HALE AND HOLLOW
// The ground under the canon, two bars long, a chord each half bar, the bass falling by step through inversions:
// i (B minor), V6 (F sharp over A sharp), VI (G), V (F sharp, with its seventh). Every two-bar piece of the tune
// fits it, so the tune can be sung against itself two bars apart.
const GB = ['B1', 'A#1', 'G1', 'F#1'];
const GC = ['B2 D3 F#3', 'A#2 C#3 F#3', 'G2 B2 D3', 'F#2 A#2 C#3 E3'];
const GCH = ['B2 D3 F#3 B3', 'A#2 C#3 F#3 C#4', 'B2 D3 G3 B3', 'A#2 C#3 E3 F#3'];   // the choir's voicings
const grd = bars => [...Array(bars * 2).keys()].map(h => [GB[h % 4], GC[h % 4]]);
const gch = bars => [...Array(bars * 2).keys()].map(h => GCH[h % 4]);
// The tune: eight bars, written at the cellos' pitch. Two bars that sink to the leading note, two that climb to D,
// two that hang on A sharp, and two that fall to C sharp over the dominant, open, so it can start again.
const TUNE = [
  'F#3.8 E3.2 D3.2 C#3.8 A#2.4',
  'B2.6 C#3.2 D3.4 C#3.12',
  'D3.8 F#3.4 A#3.8 B3.4',
  'D4.12 C#4.6 A#3.6',
  'B3.6 A#3.2 B3.4 C#4.8 E4.4',
  'D4.8 B3.4 A#3.12',
  'F#3.12 G3.4 F#3.4 E3.4',
  'D3.8 E3.2 D3.2 C#3.12',
];
const tune = idx => idx.map(i => TUNE[i]).join(' | ');
const LEAD = tune([0, 1, 2, 3, 4, 5, 6, 7]);
const ANSWER = tune([6, 7, 0, 1, 2, 3, 4, 5]);            // the canon two bars behind, carried on from the section before
const ENTRY = 'r.24 | r.24 | ' + tune([0, 1, 2, 3, 4, 5]); // its first entrance
const SOP = 'F#4.24 | D4.12 C#4.12 | F#4.12 E4.12 | D4.12 C#4.12 | B4.12 A#4.12 | B4.12 A#4.12 | F#4.24 | D4.12 C#4.12';
const VLN = { vib: 14, release: 0.4 };

// HALE AND HOLLOW · "Two Voices". B harmonic minor, 6/4, 96 bpm. A canon: cellos and basses state one long tune and
// a solo violin answers with the same tune two bars later, over the ground. It opens thin (the two beats, then the
// cellos alone); then the tune on violas and cellos with the harpsichord running and a soprano "ooh" above; then
// the tune low on cellos, basses and piano octaves, the answer high on violins, the men's choir in block chords on
// every half bar, string tremolo high and stabs on Hollow's beat.
const TWINS_MIX = {
  vc: 0.4, cb: 0.44, vla: 0.32, vln: 0.38, piano: 0.42, bdrum: 0.34, cbspic: 0.46, vlaspic: 0.26, vcspic: 0.3, vlnspic: 0.22, wood: 0.22,
  gmharpsi: 0.3, gmoohs: 0.28, gmchoir: 0.3, gmtrem: 0.2, vctrem: 0.28, timp: 0.46, timproll: 0.4, gong: 0.34, gmtubes: 0.3,
};
const TWINS = {
  title: 'HALE AND HOLLOW', name: 'Two Voices', info: 'B harmonic minor · 6/4 · 96 bpm · a canon: cellos and basses, a solo violin two bars behind; low piano and bass drum, struck strings and harpsichord, soprano oohs, men\'s choir', bpm: 96, barLen: BL, cls: 'boss', loop: 1, gain: 0.8, p2: 'boss-twins-2',
  mix: TWINS_MIX,
  sections: [
    // the two beats alone, a low tremolo coming in under the second bar
    { name: 'INTRO', bars: 2, build: () => [
      ...pulse(grd(2), 0, 'mp'),
      ...seq('r.24 | pp B2+F#3.24<', 'vctrem', 0, y({ attack: 1 })),
    ] },
    // the cellos alone with the tune; the basses and the solo violin's answer come in two bars later
    { name: 'A · CANON', bars: 8, build: () => [
      ...pulse(grd(8), 0, 'mp'),
      ...seq('mp ' + LEAD, 'vc', 0, y({ vib: 8, release: 0.4 })),
      ...seq('mp ' + tune([2, 3, 4, 5, 6, 7]), 'cb', 2, y({ oct: -1 })),
      ...seq('mp ' + ENTRY, 'vln', 0, y({ ...VLN, oct: 1 })),
      hit('timproll', 0, 7, 12, 'p', y()),
    ] },
    // the tune on violas and cellos, the answer on violins; the harpsichord running; a soprano above
    { name: 'B · HARPSICHORD', bars: 8, build: () => [
      hit('gong', 1, 0, 0, 'p', y()),
      ...pulse(grd(8), 0, 'mf'),
      ...seq('mf ' + LEAD, 'vla', 0, y({ oct: 1, vib: 8, release: 0.35 })), ...seq('mf ' + LEAD, 'vc', 0, y({ release: 0.35 })), ...seq('mp ' + LEAD, 'cb', 0, y({ oct: -1 })),
      ...seq('mf ' + ANSWER, 'vln', 0, y({ ...VLN, oct: 1 })),
      ...harpsi(grd(8), 0, 'mp'),
      ...seq('mp ' + SOP, 'gmoohs', 0, y({ attack: 0.4 })),
      hit('timproll', 0, 7, 0, 'mp', y()),
    ] },
    // the rope goes tight: the tune low and hammered, the answer high, the choir on every half bar
    { name: 'C · THE ROPE', bars: 8, build: () => [
      hit('gong', 0, 0, 0, 'mf', y()),
      ...pulse(grd(8), 0, 'f'),
      ...seq('f ' + LEAD, 'vc', 0, y({ release: 0.3 })), ...seq('f ' + LEAD, 'cb', 0, y({ oct: -1 })), ...seq('mf ' + LEAD, 'piano', 0, y({ oct: -1 })),
      ...seq('f ' + ANSWER, 'vln', 0, y({ ...VLN, oct: 2 })), ...seq('mf ' + ANSWER, 'vla', 0, y({ oct: 1, release: 0.3 })),
      ...hpads(gch(8), 'gmchoir', 0, 'mf', { len: 10 }),
      ...hpads(grd(8).map(([, c]) => top2(c).join(' ')), 'gmtrem', 0, 'p', { oct: 2 }),
      ...harpsi(grd(8), 0, 'mf'),
      ...[0, 2, 4, 6].map(b => hit('timp', 1, b, 0, 'f', y())),
      ...stab('A#2 C#3 F#3', 'A#1', 3, 12, 'f'), ...stab('A#2 C#3 E3', 'F#1', 7, 12, 'ff'),
      hit('timproll', 1, 7, 0, 'f', y()),
    ] },
  ],
};

// HALE AND HOLLOW · PHASE 2 · "Tied". D harmonic minor (the same music written in B and played a minor third up),
// 6/4, 108 bpm. The canon closes up: the answer one beat behind (a stretto: each change of chord lands as a
// suspension), then the two in octaves, tied; the full choir on every half bar, violins high, a tubular bell on
// each downbeat; then the hunter's call once (D A B flat A, which fits the ground note for note) and a climb back.
// The rise: a drop, then a hit. The solo violin holds one trembling note (a rope going tight), one bar of silence,
// then low piano, gong and choir.
const T2 = (o = {}) => y({ tr: 3, ...o });
const TWINS2_MIX = { ...TWINS_MIX, odaiko: 0.24, vlnspic: 0.24, crash: 0.22, cym: 0.26, gmchoir: 0.34, gmtubes: 0.34, tuba: 0.3, tbn: 0.3 };
const TWINS2 = {
  title: 'HALE AND HOLLOW · PHASE 2', name: 'Tied', info: 'D harmonic minor · 6/4 · 108 bpm · the canon a beat apart, then in octaves; full choir, violins high, soprano, tubular bells on the downbeats, harpsichord, low piano and bass drum, the hunter\'s call once', bpm: 108, barLen: BL, cls: 'boss', loop: 1, gain: 0.78,
  mix: TWINS2_MIX,
  rise: { bars: 2, build: () => [
    ...seq('mp F#5.24< | r.24', 'vln', 0, T2({ attack: 0.6, vib: 32, vibRate: 7, release: 0.15 })),
    ...seq('pp F#5.22< r.2 | r.24', 'gmtrem', 0, T2({ attack: 0.8, release: 0.1 })),
  ] },
  sections: [
    { name: 'IMPACT', bars: 1, build: () => [
      ...impact('D1', 0, { barLen: BL, skip: ['tuba', 'tbn'], v: 1.4 }),
      ...seq('ff D1+D2.12>', 'piano', 0, y()),
      ...pads(['D3 F3 A3 D4'], 'gmchoir', 0, y({ dyn: 'ff', swell: -1 })), ...pads(['A4 D5'], 'gmoohs', 0, y({ dyn: 'f', swell: -1 })),
      tube('B3', 0, 0, 'ff', T2()),
      ...pulse(grd(1), 0, 'f', T2()).filter(e => e.t >= 12),
    ] },
    // the answer one beat behind the lead; the choir on every half bar; a bell on each downbeat
    { name: 'STRETTO', bars: 8, build: () => [
      ...pulse(grd(8), 0, 'f', T2()),
      ...osti(grd(8).map(([b, c]) => [b, c.split(' ').map(n => nm(midi(n) + 12)).join(' ')]), 0, 'vlnspic', 'mf', T2()),
      ...seq('f ' + LEAD, 'vc', 0, T2({ release: 0.3 })), ...seq('f ' + LEAD, 'cb', 0, T2({ oct: -1 })), ...seq('mf ' + LEAD, 'piano', 0, T2({ oct: -1 })),
      ...later([...seq('f ' + LEAD, 'vln', 0, T2({ ...VLN, oct: 1 })), ...seq('mf ' + LEAD, 'vla', 0, T2({ oct: 1, release: 0.3 }))], 4),
      ...hpads(gch(8), 'gmchoir', 0, 'f', T2({ len: 10 })),
      ...hpads(grd(8).map(([, c]) => top2(c).join(' ')), 'gmtrem', 0, 'mp', T2({ oct: 2 })),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map(b => tube(b % 2 ? 'G3' : 'B3', b, 0, 'f', T2())),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map(b => hit('timp', b % 2 ? 1 : 2, b, 0, 'f', y())),
      ...stab('A#2 C#3 F#3', 'A#1', 3, 12, 'ff', T2()),
      hit('timproll', 1, 7, 0, 'f', y()), hit('cym', 0, 7, 12, 'mf', y()),
    ] },
    // tied: the tune in octaves from the basses to the violins, the full choir, a soprano above
    { name: 'TIED', bars: 8, build: () => [
      hit('gong', 0, 0, 0, 'f', y()), hit('crash', 1, 0, 0, 'f', y()),
      ...pulse(grd(8), 0, 'ff', T2()),
      ...osti(grd(8).map(([b, c]) => [b, c.split(' ').map(n => nm(midi(n) + 12)).join(' ')]), 0, 'vlnspic', 'f', T2()),
      ...seq('f ' + LEAD, 'vc', 0, T2({ release: 0.3 })), ...seq('f ' + LEAD, 'cb', 0, T2({ oct: -1 })), ...seq('f ' + LEAD, 'piano', 0, T2({ oct: -1 })),
      ...seq('f ' + LEAD, 'vla', 0, T2({ oct: 1, release: 0.3 })), ...seq('f ' + LEAD, 'vln', 0, T2({ ...VLN, oct: 2 })),
      ...seq('mf ' + LEAD, 'gmharpsi', 0, T2({ oct: 1 })),
      ...hpads(gch(8), 'gmchoir', 0, 'f', T2({ len: 11 })), ...hpads(gch(8), 'gmchoir', 0, 'mf', T2({ len: 11, oct: 1 })),
      ...seq('f ' + SOP, 'gmoohs', 0, T2({ attack: 0.3 })),
      ...hpads(grd(8).map(([b]) => nm(midi(b) + 12)), 'tbn', 0, 'mp', T2({ len: 12 })),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map(b => tube(b % 2 ? 'G3' : 'B3', b, 0, 'ff', T2())),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map(b => hit('timp', 3, b, 0, 'ff', y())),
      ...stab('A#2 C#3 F#3', 'A#1', 3, 12, 'ff', T2()), ...stab('A#2 C#3 E3', 'F#1', 7, 12, 'ff', T2()),
      hit('timproll', 1, 7, 0, 'f', y()),
    ] },
    // the hunter's call once, high on violins and violas with the soprano and the full choir; then a climb back
    { name: 'THE CALL', bars: 4, build: () => [
      hit('gong', 0, 0, 0, 'ff', y()),
      ...pulse(grd(4), 0, 'f', T2()),
      ...seq('ff B4.12 F#4.12 | G4.12 F#4.12', 'vln', 0, T2({ ...VLN, oct: 1 })), ...seq('f B4.12 F#4.12 | G4.12 F#4.12', 'vla', 0, T2({ release: 0.35 })),
      ...seq('f B4.12 F#4.12 | G4.12 F#4.12', 'gmoohs', 0, T2({ attack: 0.2 })),
      ...hpads(gch(2), 'gmchoir', 0, 'ff', T2({ len: 12 })), ...hpads(gch(2), 'gmchoir', 0, 'f', T2({ len: 12, oct: 1 })),
      ...seq('f B1.12 A#1.12 | G1.12 F#1.12', 'cb', 0, T2()), ...seq('f B2.12 A#2.12 | G2.12 F#2.12', 'vc', 0, T2()),
      ...seq('f F#1.48<', 'cb', 2, T2()), ...seq('f F#2+C#3.48<', 'vc', 2, T2()),
      tube('B3', 0, 0, 'ff', T2()), tube('F#3', 0, 12, 'f', T2()), tube('G3', 1, 0, 'f', T2()), tube('F#3', 1, 12, 'f', T2()),
      // the climb: struck violins up the scale onto the dominant, the choir swelling on it
      ...seq('mf F#4.2 G4.2 A#4.2 B4.2 C#5.2 D5.2 E5.2 F#5.2 G5.2 A#5.2 B5.2 C#6.2 | f F#5.4 E5.4 D5.4 C#5.4 A#4.4 F#4.4', 'vlnspic', 2, T2()),
      ...seq('mp A#2+C#3+E3+F#3.48<', 'gmchoir', 2, T2({ attack: 0.6 })),
      ...seq('mp F#5.48<', 'gmtrem', 2, T2({ attack: 0.5 })),
      hit('timproll', 1, 2, 12, 'mf', y()), hit('timproll', 1, 3, 0, 'f', y()), hit('cym', 0, 3, 0, 'mf', y()),
    ] },
  ],
};

// ===================================================================================== GATE FLOORS
// The floor motif: the whetstone, three strokes rising (F sharp, G, A sharp) onto the heavy B.
// The floors' harmony moves one chord a bar, the bass falling by step to the Neapolitan (C) before the cadence:
// i, V6, i over A, the half-diminished on G sharp, VI, V, bII, V7.
const P_BASS = ['B1', 'A#1', 'A1', 'G#1', 'G1', 'F#1', 'C2', 'F#1'];
const P_CH = ['B2 D3 F#3', 'A#2 C#3 F#3', 'B2 D3 F#3', 'G#2 B2 D3 F#3', 'G2 B2 D3', 'F#2 A#2 C#3', 'C3 E3 G3', 'F#2 A#2 C#3 E3'];
const P_CHOIR = ['B2 D3 F#3 B3', 'A#2 C#3 F#3 C#4', 'A2 D3 F#3 B3', 'G#2 B2 D3 F#3', 'B2 D3 G3 B3', 'A#2 C#3 F#3 C#4', 'C3 E3 G3 C4', 'A#2 C#3 E3 F#3'];
const P_HALF = P_BASS.flatMap((b, i) => [[b, P_CH[i]], [b, P_CH[i]]]);
const YT = 'F#3.2 G3.2 A#3.2 B3.10 D4.4 C#4.4 | C#4.12 A#3.6 F#3.6 | F#3.2 G3.2 A#3.2 B3.10 F#4.8 | F#4.6 E4.2 D4.8 B3.8 | D4.12 B3.6 G3.6 | A#3.12 C#4.6 E4.6 | E4.8 G4.4 E4.4 C4.8 | C#4.12 A#3.8 r.4';
const WHET = 'F#4.2 G4.2 A#4.2 B4.6';
const YD_ACC = [1.35, 0.7, 0.8, 0.7, 0.8, 0.7, 1.15, 0.7, 0.8, 0.7, 0.8, 0.7];
// The engine of the floors: struck cellos and violas in eighths, heavy and light
const engine = (bar, dyn) => [
  ...arp(P_CH, [0, 2, 1, 2, 0, 2], 'vcspic', bar, y({ every: 2, dyn, acc: YD_ACC, hold: 1.6 })),
  ...arp(P_CH, [2, 1, 0, 1, 2, 3], 'vlaspic', bar, y({ every: 2, dyn, acc: YD_ACC, hold: 1.6, oct: 1, v: 0.85 })),
];

// GALLOWS YARD · "Whetstone". B harmonic minor, 6/4, 126 bpm. The heavy-and-light pulse under everything, struck
// strings in eighths, the tune on violas and cellos; then on violins high, doubled by the harpsichord, with the men's
// choir in block chords and a soprano; a breather on the pulse with the tune's head on a solo violin and the
// whetstone; then everything. Stabs on the light beat at phrase ends, timpani on the heavy one.
const GATE_YARD = {
  title: 'GALLOWS YARD', name: 'Whetstone', info: 'B harmonic minor · 6/4 · 126 bpm · low piano and bass drum, struck strings, harpsichord, violas, cellos, violins, men\'s choir, soprano oohs', bpm: 126, barLen: BL, cls: 'floor', loop: 1, gain: 0.75, in: 1.5, out: 4,
  mix: { vc: 0.36, vla: 0.32, vln: 0.36, cb: 0.44, piano: 0.4, bdrum: 0.34, cbspic: 0.46, vcspic: 0.3, vlaspic: 0.26, wood: 0.22, gmharpsi: 0.3, gmchoir: 0.3, gmoohs: 0.26, gmtrem: 0.2, vctrem: 0.28, timp: 0.46, timproll: 0.4, gong: 0.32 },
  sections: [
    { name: 'INTRO', bars: 2, build: () => [
      ...pulse(P_HALF.slice(0, 4).map(() => P_HALF[0]), 0, 'mp'),
      ...seq('pp B2+F#3.48<', 'vctrem', 0, y({ attack: 1 })),
      ...seq('r.12 mf ' + WHET, 'gmharpsi', 1, y()),
    ] },
    { name: 'DRIVE', bars: 8, build: () => [
      ...pulse(P_HALF, 0, 'mf'), ...engine(0, 'mf'),
      ...seq('mf ' + YT, 'vla', 0, y({ release: 0.3 })), ...seq('mf ' + YT, 'vc', 0, y({ release: 0.3, v: 0.85 })),
      ...seq('mp ' + P_BASS.map(b => b + '.24').join(' '), 'cb', 0, y()),
      hit('timp', 2, 0, 0, 'f', y()), hit('timp', 2, 4, 0, 'f', y()), hit('timproll', 1, 7, 0, 'mf', y()),
      ...stab('G#2 B2 D3', 'G#1', 3, 12, 'f'), ...stab('A#2 C#3 E3', 'F#1', 7, 12, 'ff'),
    ] },
    { name: 'GALLOWS', bars: 8, build: () => [
      hit('gong', 1, 0, 0, 'mf', y()),
      ...pulse(P_HALF, 0, 'f'), ...engine(0, 'f'),
      ...seq('f ' + YT, 'vln', 0, y({ oct: 1, vib: 10, release: 0.3 })), ...seq('mf ' + YT, 'gmharpsi', 0, y({ oct: 1 })), ...seq('mf ' + YT, 'vc', 0, y({ release: 0.3 })),
      ...pads(P_CHOIR, 'gmchoir', 0, y({ dyn: 'mf' })),
      ...seq('mp F#4.96 D4.24 C#4.24 C4.24 C#4.24', 'gmoohs', 0, y({ attack: 0.4 })),
      ...pads(P_CH.map(c => top2(c).join(' ')), 'gmtrem', 0, y({ dyn: 'p', oct: 2 })),
      ...seq('mf ' + P_BASS.map(b => b + '.24').join(' '), 'cb', 0, y()),
      hit('timp', 2, 0, 0, 'f', y()), hit('timp', 2, 4, 0, 'f', y()), hit('timproll', 1, 7, 0, 'f', y()),
      ...stab('G#2 B2 D3', 'G#1', 3, 12, 'f'), ...stab('C3 E3 G3', 'C2', 6, 12, 'f'), ...stab('A#2 C#3 E3', 'F#1', 7, 12, 'ff'),
    ] },
    // the breather: the pulse soft, the tune's head on a solo violin, the whetstone on the harpsichord
    { name: 'BREATH', bars: 4, build: () => [
      ...pulse(P_HALF.slice(0, 8), 0, 'p'),
      ...seq('mp ' + YT.split(' | ').slice(0, 2).join(' | ') + ' | r.24 | r.24', 'vln', 0, y({ oct: 1, vib: 14, release: 0.4 })),
      ...pads(P_CH.slice(0, 4), 'vla', 0, y({ dyn: 'pp' })),
      ...seq('r.24 | r.24 | r.12 mp ' + WHET + ' | r.12 mf ' + WHET, 'gmharpsi', 0, y()),
      ...seq('p ' + P_BASS.slice(0, 4).map(b => b + '.24').join(' '), 'cb', 0, y()),
      hit('timproll', 0, 3, 0, 'mp', y()),
    ] },
    { name: 'DRIVE · FULL', bars: 8, build: () => [
      hit('gong', 0, 0, 0, 'f', y()),
      ...pulse(P_HALF, 0, 'f'), ...engine(0, 'f'),
      ...seq('f ' + YT, 'vln', 0, y({ oct: 1, vib: 10, release: 0.3 })), ...seq('f ' + YT, 'vla', 0, y({ release: 0.3 })), ...seq('f ' + YT, 'vc', 0, y({ release: 0.3 })),
      ...pads(P_CHOIR, 'gmchoir', 0, y({ dyn: 'f' })),
      ...seq('mf F#4.96 D4.24 C#4.24 C4.24 C#4.24', 'gmoohs', 0, y({ oct: 1, attack: 0.4 })),
      ...seq('f ' + P_BASS.map(b => b + '.24').join(' '), 'cb', 0, y()),
      ...[0, 2, 4, 6].map(b => hit('timp', 3, b, 0, 'f', y())), hit('timproll', 1, 7, 0, 'f', y()),
      ...stab('B2 D3 F#3', 'G#1', 3, 12, 'ff'), ...stab('C3 E3 G3', 'C2', 6, 12, 'ff'), ...stab('A#2 C#3 E3', 'F#1', 7, 12, 'ff'),
    ] },
  ],
};

// GALLOWS YARD · HUSH · "Slack Rope". B minor, 6/4, 60 bpm, for exploring. A drone on B, the cave's sound, long
// silences; far off a whetstone (three trembling strokes rising) and a rope creaking in slow time (a low cello
// leaning up and falling back); the boss's tune in scraps on a solo violin, once echoed low on a cello two bars
// later; the choir's "ooh" swelling twice; one far bell.
const whet = (bar, step, dyn = 'p') => ['F#5', 'G5', 'A#5'].map((n, i) => nt('gmtrem', n, bar, step + i * 5, 2.5, dyn, y({ scoop: true, v: 0.8 + i * 0.12, release: 0.3 })));
const creak = (bar, n, dyn = 'pp') => [...Array(n).keys()].map(i => nt('vc', i % 2 ? 'B2' : 'C3', bar + Math.floor(i / 2), (i % 2) * 12, 8, dyn, y(i % 2 ? { fall: true, release: 0.5 } : { scoop: true, release: 0.5 })));
const YARD_HUSH = {
  title: 'GALLOWS YARD · HUSH', name: 'Slack Rope', info: 'B minor · 6/4 · 60 bpm · a drone on B, a far whetstone and rope creak, solo violin, cello, choir oohs, a far bell', bpm: 60, barLen: BL, cls: 'floor', loop: 1, amb: 'cave', in: 3, out: 3, gain: 0.8,
  mix: { cb: 0.3, vc: 0.26, vln: 0.3, gmtrem: 0.18, gmoohs: 0.24, gmtubes: 0.2, gmharpsi: 0.2 },
  sections: [
    { name: 'INTRO', bars: 1, build: () => [...seq('pp B1.24<', 'cb', 0, y({ attack: 2 }))] },
    { name: 'HUSH', bars: 20, build: () => [
      ...seq('pp B1.240 B1.240', 'cb', 0, y({ attack: 2 })),
      ...seq('pp B2+F#3.144< r.48 B2+F#3.120> r.168', 'vc', 0, y({ attack: 2, v: 0.8 })),
      ...whet(2, 6), ...whet(9, 12, 'pp'), ...whet(15, 0), ...whet(19, 4, 'pp'),
      ...creak(6, 4), ...creak(13, 3),
      ...seq('pp ' + TUNE[0], 'vln', 4, y({ oct: 1, attack: 0.3, vib: 12 })),
      ...seq('pp ' + TUNE[0], 'vc', 6, y({ attack: 0.2, v: 0.85 })),
      ...seq('pp ' + TUNE[4] + ' | ' + TUNE[5], 'vln', 11, y({ oct: 1, attack: 0.3, vib: 12 })),
      ...seq('pp ' + TUNE[6] + ' | ' + TUNE[7], 'vln', 17, y({ oct: 1, attack: 0.3, vib: 12 })),
      ...pads(['B3 D4 F#4'], 'gmoohs', 8, y({ dyn: 'pp', per: 2 })), ...pads(['G3 B3 D4'], 'gmoohs', 16, y({ dyn: 'pp', per: 2 })),
      tube('B3', 10, 0, 'pp'), nt('gmharpsi', 'B4', 14, 12, 2, 'pp', y()),
    ] },
  ],
};

SONGS['gate-yard'] = GATE_YARD;
SONGS['gate-yard-hush'] = YARD_HUSH;
SONGS['boss-twins'] = TWINS;
SONGS['boss-twins-2'] = TWINS2;
// (the gate is called gallows in the game)
SONGS['gate-gallows'] = GATE_YARD;
SONGS['gate-gallows-hush'] = YARD_HUSH;
})();

'use strict';
// The Drowned Grove: its floors' fight theme and exploring song, and the Living Sheath's two phases. Elden Ring
// beast weight (men's choir, brass, bells, drums that mark the harmony) with a Japanese colour: shakuhachi,
// layered shamisen, koto and taiko, as Sekiro uses them. See core/score.js and docs/plan/13.
(() => {
const { seq, arp, pads, drums, hit, rise, impact, midi, DYN } = Mu;
const NN = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const nm = m => NN[m % 12] + (Math.floor(m / 12) - 1);
const up = (m, min) => { while (m < min) m += 12; return m; };
const nt = (inst, n, bar, step, len, dyn = 'mf', o = {}) => ({ t: bar * (o.barLen || 16) + step, inst, m: midi(n) + 12 * (o.oct || 0) + (o.tr || 0), len, v: DYN[dyn] * (o.v || 1), swell: o.swell || 0, scoop: !!o.scoop, o });
const ODK = { ks: [3, 2, 0, 1] }, TKO = { ks: [3, 2, 0, 1] };
const A332 = [1.3, 0.65, 0.8, 1.2, 0.65, 0.8, 1.15, 0.7];
const SHAKU = { vib: 22, vibRate: 5, breath: 0.45, release: 0.4 };
const B = { barLen: 12 };
const b12 = (o = {}) => ({ barLen: 12, ...o });
const line = (a, len) => a.map(n => `${n}.${len}`).join(' ');
const x2 = a => a.concat(a);

// The blade: shamisen layered, the note and its octave on two shamisens a hair apart, kept off the bar line
const blade = (bar, step, n = 'G3', dyn = 'f', o = {}) => [nt('gmsham', n, bar, step, 3, dyn, o), nt('gmsham', n, bar, step, 3, dyn, { ...o, oct: 1 }), nt('sham', n, bar, step + 0.15, 3, dyn, { ...o, oct: 1 }), nt('sham', n, bar, step + 0.3, 3, dyn, { ...o, oct: 1, v: 0.8 })];
// A strike: the koto sliding up its scale (G Ab C D Eb) in thirty-seconds onto a high G
const slide = (bar, step, dyn = 'mf', o = {}) => [...['G4', 'Ab4', 'C5', 'D5', 'Eb5'].map((n, i) => nt('gmkoto', n, bar, step + i * 0.5, 0.6, dyn, { ...o, v: 0.7 + i * 0.06 })), nt('gmkoto', 'G5', bar, step + 2.5, 4, dyn, { ...o, v: 1.1 })];
// Drums that mark the harmony: the pitched taiko on each bar's bass note (and its fifth), the giant drum with it
function mark(bass, bar, steps, dyn, o = {}) {
  const ev = [];
  bass.forEach((n, b) => steps.forEach((s, i) => {
    const m = up(midi(n), 36), p = m > 60 ? m - 12 : m;
    ev.push(nt('gmtaiko', nm(i % 2 ? p + 7 > 60 ? p - 5 : p + 7 : p), bar + b, s, 3, dyn, o));
    if (i === 0) ev.push(hit('odaiko', dyn === 'ff' || dyn === 'f' ? 1 : 2, bar + b, s, dyn, o));
  }));
  return ev;
}
// A tutti stab: horns, trombones, the men's choir and struck strings on a chord, a low piano octave and timpani
function stab(chord, bass, bar, step, dyn = 'ff', o = {}) {
  const ns = chord.split(' ');
  return [
    ...ns.map(n => nt('hornstac', n, bar, step, 1.5, dyn, o)), ...ns.map(n => nt('tbnstac', n, bar, step, 1.5, dyn, o)),
    ...ns.map(n => nt('gmchoir', n, bar, step, 3, dyn, { ...o, v: 0.8 })), ...ns.map(n => nt('vlaspic', n, bar, step, 1.5, dyn, { ...o, oct: 1 })),
    nt('piano', bass, bar, step, 4, dyn, o), nt('piano', bass, bar, step, 4, dyn, { ...o, oct: -1 }), hit('timp', 2, bar, step, dyn, o),
  ];
}
// a tubular bell (G rings as G4)
const tube = (pc, bar, step, dyn, o = {}) => nt('gmtubes', nm(up(midi(pc + '4'), 62)), bar, step, 12, dyn, o);

// ===================================================================================== GATE FLOORS
// The floor motif: G Bb A Ab G (the first bar of the fight theme).
const GR = 'G3.4 Bb3.2 A3.2 Ab3.4 G3.4 | D4.6 Eb4.2 D4.8 | C4.4 Eb4.2 D4.2 Db4.4 C4.4 | G3.12 r.4 | G3.4 Bb3.2 A3.2 Ab3.4 G3.4 | F4.6 Eb4.2 D4.8 | Eb4.4 D4.4 C4.4 Bb3.4 | A3.8 D4.8';
const GR_BASS = ['G2', 'F#2', 'F2', 'Eb2', 'D2', 'C2', 'Bb1', 'A1'];
const GR_CH = ['G3 Bb3 D4', 'F#3 A3 C4 D4', 'F3 Ab3 C4', 'Eb3 G3 Bb3', 'D3 G3 A3 C4', 'C3 Eb3 G3 Bb3', 'Bb2 Eb3 G3', 'A2 C3 D3 F#3'];
const GB = 'G4.4 D5.4 Eb5.6 D5.2 | C5.4 Bb4.4 A4.4 Ab4.4 | G4.4 Bb4.4 C5.6 D5.2 | Eb5.12 r.4 | Eb5.4 G5.4 F5.6 Eb5.2 | D5.4 C5.4 B4.4 C5.4 | Eb5.4 D5.4 C5.4 Bb4.4 | A4.8 F#4.8';
const GB_BASS = ['G2', 'Ab2', 'G2', 'F#2', 'G2', 'G2', 'C2', 'D2'];
const GB_CH = ['G3 Bb3 D4', 'Ab3 C4 Eb4', 'G3 Bb3 Eb4', 'F#3 A3 C4 Eb4', 'G3 Bb3 Eb4', 'G3 B3 D4', 'C3 Eb3 G3', 'D3 F#3 A3 C4'];
// The coil: cellos in sixteenths winding round the bass note, the half step above it, the fifth and the octave,
// accented 3+3+2; double basses on the eighths
const coil = (bass, bar, dyn, o = {}) => [
  ...arp(bass.map(n => { const m = up(midi(n), 36); return [m, m + 1, m + 7, m + 12].map(nm).join(' '); }), [0, 1, 0, 3, 2, 1, 0, 1, 0, 1, 0, 3, 2, 3, 2, 1], 'vcspic', bar, { ...o, every: 1, dyn, acc: A332, hold: 1.5 }),
  ...arp(bass.map(n => nm(up(midi(n) - 12, 28))), [0], 'cbspic', bar, { ...o, every: 2, dyn, acc: [1.35, 0.7, 0.85, 1.2, 0.7, 0.85, 1.15, 0.75] }),
];
const frogs = (rows, bar) => rows.flatMap((steps, b) => steps.map((s, i) => nt('cbspic', i % 2 ? 'D2' : 'G1', bar + b, s, 2, 'mf', { scoop: true })));

// DROWNED GROVE · "Mire". G harmonic minor, 4/4, 144 bpm. Starts on a held string pedal with frog-like pizzicato
// and a shakuhachi phrase, then drives: cellos coiling in sixteenths over a bass falling by step (G to A), the tune
// on horns and trombones; then trumpet and koto in unison with the men's choir on the chords and doubled shamisen;
// a breather on the pedal; the motif climbing every two bars; then the tune on violins and trumpets with the choir.
// Taiko and the giant drum mark the bass notes; timpani and tutti stabs at phrase ends; no backbeat.
function drive(full) {
  const ev = [
    ...coil(GR_BASS, 0, full ? 'f' : 'mf'),
    ...seq('mf ' + GR, 'horn', 0, { release: 0.25 }), ...seq('mf ' + GR, 'tbn', 0, { v: 0.85, release: 0.25 }),
    ...seq('mp ' + line(GR_BASS, 16), 'tuba', 0, {}),
    ...mark(GR_BASS, 0, [0, 10], 'mf'),
    hit('timp', 2, 0, 0, 'f'), hit('timp', 2, 4, 0, 'f'), hit('timproll', 1, 7, 8, 'mf'),
    ...stab('F#3 A3 C4 D4', 'F#1', 1, 12, 'f'), ...stab('A2 C3 D3 F#3', 'A1', 7, 12, 'ff'),
    tube('G', 0, 0, 'mf'),
  ];
  if (full) ev.push(
    ...seq('f ' + GR, 'vln', 0, { oct: 1, release: 0.25 }), ...seq('f ' + GR, 'tpt', 0, { oct: 1, v: 0.8, release: 0.25 }),
    ...pads(GR_CH, 'gmchoir', 0, { dyn: 'f' }), ...seq('mf D5.32 C5.32 Bb4.32 A4.32', 'gmoohs', 0, { attack: 0.4 }),
    ...blade(1, 10), ...blade(5, 10), ...slide(3, 12, 'f'),
  );
  return ev;
}
const GATE_GROVE = {
  title: 'DROWNED GROVE', name: 'Mire', info: 'G harmonic minor · 4/4 · 144 bpm · coiling cellos, horns, trombones, trumpet, violins, men\'s choir, koto, shamisen, shakuhachi, taiko', bpm: 144, barLen: 16, cls: 'floor', loop: 1, gain: 0.75, in: 1.5, out: 4,
  mix: { vc: 0.36, vla: 0.28, vln: 0.34, cbspic: 0.55, vcspic: 0.28, vlaspic: 0.24, horn: 0.48, tbn: 0.44, tuba: 0.38, tpt: 0.3, hornstac: 0.32, tbnstac: 0.32, gmchoir: 0.28, gmoohs: 0.26, gmkoto: 0.26, gmsham: 0.26, sham: 0.2, gmshaku: 0.3, gmtubes: 0.28, harp: 0.32, piano: 0.3, gmtaiko: 0.3, odaiko: 0.22, taiko: 0.24, timp: 0.48, timproll: 0.4 },
  sections: [
    // the pedal, frogs, a shakuhachi phrase, then the coil starts
    { name: 'INTRO', bars: 4, build: () => [
      ...seq('pp G2+D3.64<', 'vc', 0, { attack: 1 }), ...seq('pp G3.64<', 'vla', 0, { attack: 1 }),
      ...frogs([[3, 11], [6, 7, 14], [0, 9]], 0),
      ...seq('r.16 | mp D5.8/ Eb5.4 D5.4 | C5.6 Ab4.2 G4.8_ | r.16', 'gmshaku', 0, SHAKU),
      ...coil(['G2'], 3, 'mp'), hit('timproll', 1, 2, 0, 'mp'), ...drums('........4.5.6.78', 'taiko', 3, 1, TKO),
    ] },
    { name: 'DRIVE', bars: 8, build: () => drive(false) },
    // trumpet and koto in unison, the men's choir on the chords, doubled shamisen on each downbeat
    { name: 'BLADE', bars: 8, build: () => [
      ...coil(GB_BASS, 0, 'f'),
      ...seq('f ' + GB, 'tpt', 0, { release: 0.25 }), ...seq('mf ' + GB, 'gmkoto', 0, {}), ...seq('mf ' + GB, 'tbn', 0, { oct: -1, v: 0.8, release: 0.25 }),
      ...pads(GB_CH, 'gmchoir', 0, { dyn: 'mf' }), ...pads(GB_CH, 'tbn', 0, { dyn: 'mp' }),
      ...GB_BASS.flatMap((n, b) => blade(b, 0, nm(up(midi(n), 55)), 'mf')),
      ...mark(GB_BASS, 0, [0, 6, 10], 'f'),
      hit('timp', 2, 4, 0, 'f'), hit('timproll', 1, 7, 0, 'f'), tube('G', 0, 0, 'f'), tube('D', 4, 0, 'f'),
      ...stab('F#3 A3 C4 Eb4', 'F#1', 3, 12, 'ff'),
    ] },
    // the breather: back on the pedal with frogs, a harp and the shakuhachi
    { name: 'MARSH', bars: 4, build: () => [
      ...seq('mp G2+D3.64', 'vc', 0, {}), ...seq('p G3.64', 'vla', 0, {}),
      ...frogs([[3, 11], [6, 7, 14], [0, 9, 13], [5]], 0),
      ...seq('mp G4.8/ Ab4.4 G4.4 | D5.12/ C5.4 | Eb5.8 D5.4 C5.4 | G4.16_', 'gmshaku', 0, SHAKU),
      ...arp(['G2 D3 G3 Ab3', 'G2 D3 G3 Ab3', 'Ab2 Eb3 Ab3 C4', 'D2 A2 D3 F#3'], [0, 1, 2, 3, 2, 1, 2, 1], 'harp', 0, { every: 2, dyn: 'p' }),
      ...pads([null, null, 'G3 Bb3 D4', null], 'gmoohs', 0, { dyn: 'pp' }),
      hit('timproll', 0, 3, 0, 'mf'),
    ] },
    // the motif climbing a step every two bars (G, A, Bb, C), the choir on each chord, into D
    { name: 'CHURN', bars: 8, build: () => {
      const roots = ['G', 'G', 'A', 'A', 'Bb', 'Bb', 'C', 'D'], ev = [...coil(roots.map(r => r + '2'), 0, 'f')];
      for (let b = 0; b < 7; b++) {
        const x = midi(roots[b] + '3'), l = `f ${nm(x)}.4 ${nm(x + 3)}.2 ${nm(x + 2)}.2 ${nm(x + 1)}.4 ${nm(x)}.4`;
        if (b % 2 === 0) ev.push(...seq(l, 'horn', b, {}), ...seq(l, 'tbn', b, {}));
        else ev.push(...seq(l, 'tpt', b, { oct: 1 }), ...seq(l, 'vln', b, { oct: 1 }), ...seq(l, 'horn', b, { v: 0.8 }));
        ev.push(...pads([[x, x + 3, x + 7].map(nm).join(' ')], 'gmchoir', b, { dyn: 'mf' }));
      }
      ev.push(
        ...seq('f D4.4 Eb4.4 E4.4 F#4.4', 'tpt', 7, {}), ...seq('f D3+A3.16<', 'tbn', 7, {}), ...pads(['D3 F#3 A3 C4'], 'gmchoir', 7, { dyn: 'f' }),
        ...blade(2, 10), ...blade(4, 10), ...blade(6, 6), ...slide(7, 8),
        ...mark(roots.map(r => r + '2'), 0, [0, 10], 'f'), hit('timproll', 1, 6, 0, 'f'), ...drums('1122334455667789', 'taiko', 7, 1, TKO),
      );
      return ev;
    } },
    { name: 'DRIVE · FULL', bars: 8, build: () => drive(true) },
  ],
};

// DROWNED GROVE · HUSH · "Reeds". G minor, 60 bpm, for exploring. Low strings holding G, the cave's sound, a far
// struck bell or tubular bell, the choir's "ooh" swelling rarely, a frog-like pizzicato now and then, and the floor
// motif in pieces on a solo violin, a piano and once on the shakuhachi, with long silences.
const at = (bar, l, inst, o = {}) => seq(l, inst, bar, o);
const GROVE_HUSH = {
  title: 'DROWNED GROVE · HUSH', name: 'Reeds', info: 'G minor · 60 bpm · low strings, solo violin, piano, shakuhachi, choir oohs, far bells', bpm: 60, barLen: 16, cls: 'floor', loop: 1, amb: 'cave', in: 3, out: 3, gain: 0.8,
  mix: { cb: 0.3, vc: 0.26, cbspic: 0.3, vln: 0.3, piano: 0.3, gmshaku: 0.26, gmoohs: 0.24, gmtubes: 0.2, rin: 0.26, timproll: 0.25 },
  sections: [
    { name: 'INTRO', bars: 1, build: () => [...seq('pp G1.16<', 'cb', 0, { attack: 2 })] },
    { name: 'HUSH', bars: 30, build: () => [
      ...seq('pp G1.240 G1.240', 'cb', 0, { attack: 2 }),
      ...seq('pp G2+D3.112< r.32 G2+D3.96> r.96 G2+D3.144<', 'vc', 0, { attack: 2 }),
      nt('cbspic', 'G1', 3, 11, 2, 'p', { scoop: true }), nt('cbspic', 'D2', 12, 6, 2, 'p', { scoop: true }), nt('cbspic', 'G1', 12, 7, 2, 'pp', { scoop: true }), nt('cbspic', 'G1', 24, 3, 2, 'p', { scoop: true }),
      hit('rin', 3, 2, 8, 'pp'), tube('G', 9, 0, 'pp'), hit('rin', 3, 18, 0, 'pp'), tube('D', 27, 0, 'pp'),
      ...pads(['G3 Bb3 D4'], 'gmoohs', 7, { dyn: 'pp', per: 2 }), ...pads(['Eb4 G4 Bb4'], 'gmoohs', 20, { dyn: 'pp', per: 3 }),
      ...at(4, 'pp G4.4 Bb4.2 A4.2 Ab4.8 | G4.16>', 'vln', { attack: 0.3 }),
      ...at(11, 'p G4.6 Bb4.2 A4.4 Ab4.4 | r.16', 'piano'),
      ...at(15, 'mp D5.12/ Eb5.4 | D5.16_', 'gmshaku', SHAKU),
      hit('timproll', 0, 22, 0, 'pp'),
      ...at(24, 'pp D5.6 Eb5.2 D5.8 | C5.4 Bb4.4 A4.8>', 'vln', { attack: 0.3 }),
      ...at(28, 'p G3.4 Bb3.2 A3.2 Ab3.8 | r.16', 'piano'),
    ] },
  ],
};

// ===================================================================================== THE LIVING SHEATH
// Shared by both phases. Its cell: G, Ab, Bb, Ab, G, a narrow coil round one note (Ab is the Neapolitan). The
// melody is 8 bars grown from it over a bass that falls by step from G to G an octave down, through the augmented
// III and the diminished seventh.
const SM = 'G4.6 Ab4.2 Bb4.4 Ab4.4 | G4.8 D4.8 | Eb4.6 F#4.2 G4.4 A4.4 | Bb4.12 A4.4 | G4.6 Ab4.2 Bb4.4 C5.4 | D5.8 Eb5.4 D5.4 | C5.6 Bb4.2 A4.4 F#4.4 | G4.16';
const SM6 = 'G4.4 Ab4.2 Bb4.4 Ab4.2 | G4.6 D4.6 | Eb4.4 F#4.2 G4.4 A4.2 | Bb4.8 A4.4 | G4.4 Ab4.2 Bb4.4 C5.2 | D5.6 Eb5.4 D5.2 | C5.4 Bb4.2 A4.4 F#4.2 | G4.12';
const S_BASS = ['G2', 'F#2', 'Eb2', 'D2', 'C2', 'Bb1', 'A1', 'G1'];
const S_CH = ['G3 Bb3 D4', 'F#3 A3 C4 D4', 'Eb3 G3 Bb3', 'D3 F#3 A3', 'C3 Eb3 G3', 'Bb2 D3 F#3', 'A2 C3 Eb3 F#3', 'G2 Bb2 D3 G3'];
const WATER = ['G2 D3 G3 Ab3', 'F#2 D3 A3 C4', 'Eb2 Bb2 Eb3 G3', 'D2 A2 D3 F#3', 'C2 G2 C3 Eb3', 'Bb1 F#2 Bb2 D3', 'A1 Eb2 A2 C3', 'G1 D2 G2 Bb2'];

// THE LIVING SHEATH · "Coils". G harmonic minor, 4/4, 80 bpm, slow and heavy. Opens thin: a shakuhachi bend, a low
// piano octave, a gong. Then the melody on a solo violin over the falling bass, harp for the water, layered
// shamisen off the bar line and the koto sliding up; then the melody low on horns and trombones with violins over
// them, the men's choir on the chords, string tremolo high, bells and timpani on the phrase downbeats and taiko
// marking the bass; then the melody high on violins with everything and a single voice grieving above.
const SERPENT_MIX = { vln: 0.36, vla: 0.28, vc: 0.38, cb: 0.45, horn: 0.46, tbn: 0.42, tuba: 0.38, gmchoir: 0.3, gmoohs: 0.26, gmtrem: 0.24, gmtubes: 0.3, harp: 0.34, piano: 0.3, gmshaku: 0.32, gmsham: 0.26, sham: 0.2, gmkoto: 0.26, gmtaiko: 0.3, odaiko: 0.22, gong: 0.36, timp: 0.48, timproll: 0.42, hornstac: 0.32, tbnstac: 0.32, vlaspic: 0.24 };
const SERPENT = {
  title: 'THE LIVING SHEATH', name: 'Coils', info: 'G harmonic minor · 4/4 · 80 bpm · solo violin, horns, trombones, men\'s choir, shakuhachi, shamisen, koto, harp, piano, tubular bells, taiko', bpm: 80, barLen: 16, cls: 'boss', loop: 1, gain: 0.78, p2: 'boss-serpent-2',
  mix: SERPENT_MIX,
  sections: [
    { name: 'INTRO', bars: 2, build: () => [
      ...seq('mp D5.8/ Eb5.4 D5.4_ | r.16', 'gmshaku', 0, SHAKU), nt('piano', 'G1', 0, 0, 16, 'mp'), nt('piano', 'G2', 0, 0, 16, 'mp'), hit('gong', 1, 0, 0, 'p'),
      ...seq('pp G2+D3.32<', 'gmtrem', 0, { attack: 1 }), hit('timproll', 0, 1, 0, 'p'),
    ] },
    // the melody on a solo violin over the falling bass; harp; shamisen and koto now and then
    { name: 'COILS', bars: 8, build: () => [
      ...seq('mp ' + SM, 'vln', 0, { release: 0.4, vib: 14 }),
      ...seq('p ' + line(S_BASS, 16), 'cb', 0, {}), ...pads(S_CH, 'vc', 0, { dyn: 'pp' }),
      ...arp(WATER, [0, 1, 2, 3, 2, 1, 2, 1], 'harp', 0, { every: 2, dyn: 'p' }),
      ...blade(1, 10, 'G3', 'mf'), ...blade(5, 10, 'G3', 'mf'), ...slide(3, 12, 'mp'), ...slide(7, 12, 'mp'),
      ...mark(S_BASS, 0, [0], 'mp'), tube('G', 0, 0, 'mp'), hit('timproll', 0, 7, 0, 'mp'),
    ] },
    // the melody low on horns and trombones, violins over them; men's choir and tuba on the chords; tremolo high
    { name: 'CHANT', bars: 8, build: () => [
      ...seq('mf ' + SM, 'horn', 0, { oct: -1, release: 0.3 }), ...seq('mf ' + SM, 'tbn', 0, { oct: -1, release: 0.3 }), ...seq('mf ' + SM, 'vln', 0, { release: 0.3 }),
      ...pads(S_CH, 'gmchoir', 0, { dyn: 'mf' }), ...seq('mp ' + line(S_BASS, 16), 'tuba', 0, { oct: 1 }), ...seq('mp ' + line(S_BASS, 16), 'cb', 0, {}),
      ...pads(S_CH, 'gmtrem', 0, { dyn: 'p', oct: 2 }),
      ...mark(S_BASS, 0, [0, 10], 'mf'), tube('G', 0, 0, 'f'), tube('D', 4, 0, 'f'), hit('gong', 0, 0, 0, 'mf'),
      hit('timproll', 1, 3, 8, 'mf'), hit('timproll', 1, 7, 0, 'f'),
      ...blade(2, 6), ...blade(6, 6), ...slide(1, 12), ...slide(5, 12),
      ...stab('A2 C3 Eb3 F#3', 'A1', 6, 12, 'f'),
    ] },
    // the melody high on violins with everything; a single voice grieving above; ending on G
    { name: 'SWELL', bars: 8, build: () => [
      ...seq('f ' + SM, 'vln', 0, { oct: 1, release: 0.3 }), ...seq('f ' + SM, 'horn', 0, { oct: -1, release: 0.3 }), ...seq('f ' + SM, 'tbn', 0, { oct: -1, release: 0.3 }),
      ...pads(S_CH, 'gmchoir', 0, { dyn: 'f' }), ...seq('mf D5.32 C5.32 Bb4.16 A4.16 G4.32', 'gmoohs', 0, { attack: 0.4 }),
      ...seq('mf ' + line(S_BASS, 16), 'tuba', 0, { oct: 1 }), ...seq('mf ' + line(S_BASS, 16), 'cb', 0, {}),
      ...pads(S_CH, 'gmtrem', 0, { dyn: 'mp', oct: 2 }), ...arp(WATER, [0, 1, 2, 3, 2, 1, 2, 1], 'harp', 0, { every: 2, dyn: 'mp' }),
      ...mark(S_BASS, 0, [0, 6, 10], 'f'), tube('G', 0, 0, 'f'), tube('D', 4, 0, 'f'), tube('G', 7, 0, 'f'), hit('gong', 0, 0, 0, 'f'),
      ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap(b => blade(b, b % 2 ? 10 : 6)), ...slide(3, 12, 'f'), ...slide(7, 4, 'f'),
      ...stab('Bb2 D3 F#3', 'Bb1', 5, 12, 'ff'), ...stab('A2 C3 Eb3 F#3', 'A1', 6, 12, 'ff'), hit('timproll', 1, 6, 0, 'f'),
    ] },
  ],
};

// THE LIVING SHEATH · PHASE 2 · "Unsheathed". G harmonic minor, 6/8 at 198 bpm (132 dotted-quarter beats): a new
// meter and twice the speed. Violins and violas frenzied in sixteenths over string tremolo; the melody on horns and
// trombones with the men's choir and trombones on the chords, then on violins high; then the full choir with the
// men chanting low, the melody on brass and a single voice above; then the cell climbing, the floor motif once on
// trumpet; then the melody twice with everything. Taiko and the giant drum mark the bass; bells on the phrase
// downbeats. Rise: one bar nearly silent (tremolo and the shakuhachi), then the bridge builds while the horns
// state the cell faster, the choir swells and the koto strikes.
const FR_OFF = [0, 1, 0, -1, 0, 1, 3, 1, 0, 1, 0, -1];
function frenzy(bass, bar, dyn) {
  const ev = [];
  bass.forEach((n, b) => {
    const pc = n.replace(/\d+$/, ''), hiN = up(midi(pc + '4'), 74), mid = up(midi(pc + '3'), 55);
    for (let s = 0; s < 12; s++) ev.push(nt('vlnspic', nm(hiN + FR_OFF[s]), bar + b, s, 1.2, dyn, b12({ v: A332[s % 8] })), nt('vlaspic', nm(mid + FR_OFF[(s + 6) % 12]), bar + b, s, 1.2, dyn, b12({ v: A332[s % 8] * 0.9 })));
  });
  ev.push(...pads(bass.map(n => { const m = up(midi(n), 43); return `${nm(m)} ${nm(m + 1)}`; }), 'gmtrem', bar, b12({ dyn, swell: 0 })));
  ev.push(...arp(bass.map(n => nm(up(midi(n) - 12, 28))), [0], 'cbspic', bar, b12({ every: 2, dyn, acc: [1.35, 0.75, 0.85, 1.2, 0.75, 0.85] })));
  return ev;
}
const SERPENT2 = {
  title: 'THE LIVING SHEATH · PHASE 2', name: 'Unsheathed', info: 'G harmonic minor · 6/8 · 198 bpm · full choir, brass, frenzied strings, shamisen, koto, shakuhachi, tubular bells, taiko, giant drums', bpm: 198, barLen: 12, cls: 'boss', loop: 1, gain: 0.72,
  mix: { ...SERPENT_MIX, tpt: 0.3, vlnspic: 0.22, vctrem: 0.3, cbspic: 0.5, snare: 0.18, crash: 0.24, bdrum: 0.3, cym: 0.3, taiko: 0.24 },
  rise: { bars: 4, build: () => [
    ...seq('mf D5.8/ Eb5.4_', 'gmshaku', 0, b12(SHAKU)), ...seq('pp G2+Ab2.12', 'gmtrem', 0, B),
    ...rise('G1', 3, B).map(e => ({ ...e, t: e.t + 12 })),
    ...seq('r.12 | mf G3.4 Ab3.2 Bb3.4 Ab3.2 | f G3.2 Ab3.2 Bb3.2 Ab3.2 A3.2 B3.2 | r.12', 'horn', 0, b12({ release: 0.2 })),
    ...seq('r.12 | r.12 | r.12 | f A3.1 Bb3.1 C4.1 Bb3.1 B3.1 Db4.1 C4.1 D4.1 Eb4.1 E4.1 F4.1 F#4.1', 'tpt', 0, b12({ release: 0.2 })),
    ...seq('r.12 pp G2+D3+G3.36<', 'gmchoir', 0, b12({ attack: 1 })),
    ...slide(1, 8, 'mf', B), ...slide(2, 8, 'f', B), ...slide(3, 4, 'f', B), ...blade(2, 6, 'G3', 'f', B), ...blade(3, 0, 'G3', 'f', B), ...blade(3, 6, 'G3', 'f', B),
  ] },
  sections: [
    { name: 'IMPACT', bars: 1, build: () => [
      ...impact('G1', 0, B),
      ...pads(['G2 D3 G3 Bb3'], 'gmchoir', 0, b12({ dyn: 'ff', swell: -1 })), tube('G', 0, 0, 'ff', B),
      ...frenzy(['G2'], 0, 'f'), ...blade(0, 0, 'G3', 'ff', B), ...seq('f G5.12_', 'gmshaku', 0, b12(SHAKU)),
    ] },
    // the melody on horns and trombones then on violins high; the choir and trombones on the chords; frenzied strings
    { name: 'FRENZY', bars: 16, build: () => [
      ...frenzy(x2(S_BASS), 0, 'mf'),
      ...seq('f ' + SM6, 'horn', 0, b12({ oct: -1, release: 0.3 })), ...seq('f ' + SM6, 'tbn', 0, b12({ oct: -1, release: 0.3 })),
      ...seq('f ' + SM6, 'vln', 8, b12({ oct: 1, release: 0.3 })), ...seq('f ' + SM6, 'horn', 8, b12({ oct: -1, release: 0.3 })),
      ...pads(x2(S_CH), 'gmchoir', 0, b12({ dyn: 'mf' })), ...pads(S_CH, 'tbn', 8, b12({ dyn: 'mp' })),
      ...seq('mf ' + line(x2(S_BASS), 12), 'tuba', 0, b12({ oct: 1 })),
      ...mark(x2(S_BASS), 0, [0, 6], 'f', B), ...[0, 4, 8, 12].map(b => tube(b % 8 ? 'D' : 'G', b, 0, 'f', B)),
      hit('timproll', 1, 7, 0, 'f', B), hit('timproll', 1, 15, 0, 'f', B),
      ...[1, 3, 5, 7, 9, 11, 13, 15].flatMap(b => blade(b, 6, 'G3', 'f', B)), ...slide(7, 6, 'f', B), ...slide(15, 6, 'f', B),
      ...stab('A2 C3 Eb3 F#3', 'A1', 6, 6, 'ff', B), ...stab('A2 C3 Eb3 F#3', 'A1', 14, 6, 'ff', B),
    ] },
    // the choir at its fullest, the men chanting the bass low; the melody on trumpets and trombones; a voice above
    { name: 'BEAST', bars: 16, build: () => [
      ...frenzy(x2(S_BASS), 0, 'f'),
      ...seq('f ' + SM6, 'tpt', 0, b12({ release: 0.3 })), ...seq('f ' + SM6, 'tbn', 0, b12({ oct: -1, release: 0.3 })), ...seq('f ' + SM6, 'horn', 0, b12({ oct: -1, release: 0.3 })),
      ...seq('ff ' + SM6, 'tpt', 8, b12({ release: 0.3 })), ...seq('f ' + SM6, 'vln', 8, b12({ oct: 1, release: 0.3 })), ...seq('f ' + SM6, 'tbn', 8, b12({ oct: -1, release: 0.3 })),
      ...pads(x2(S_CH), 'gmchoir', 0, b12({ dyn: 'f' })), ...seq('f ' + line(x2(S_BASS), 12), 'gmchoir', 0, b12({ oct: 1 })),
      ...seq('f D5.24 Eb5.24 D5.24 C5.12 Bb4.12 D5.24 Eb5.24 F#5.24 G5.24', 'gmoohs', 0, b12({ attack: 0.3 })),
      ...seq('f ' + line(x2(S_BASS), 12), 'tuba', 0, b12({ oct: 1 })),
      ...mark(x2(S_BASS), 0, [0, 6, 9], 'ff', B), ...[...Array(16).keys()].filter(b => b % 2 === 0).map(b => tube(b % 4 ? 'D' : 'G', b, 0, 'f', B)),
      hit('gong', 0, 0, 0, 'f', B), hit('gong', 0, 8, 0, 'f', B), hit('timproll', 1, 7, 0, 'f', B), hit('timproll', 1, 15, 0, 'f', B),
      ...[...Array(16).keys()].flatMap(b => blade(b, 6, 'G3', 'f', B)), ...[3, 7, 11, 15].flatMap(b => slide(b, 6, 'f', B)),
    ] },
    // the cell cut up, a half step higher every half bar; the floor motif once on trumpet; a climb onto D
    { name: 'CONSTRICT', bars: 8, build: () => {
      const ev = [];
      for (let b = 0; b < 6; b++) {
        const cell = x => `${nm(x)}.2 ${nm(x + 1)}.1 ${nm(x + 3)}.2 ${nm(x + 1)}.1`, x = midi('G2') + 2 * b, l = `f ${cell(x)} ${cell(x + 1)}`;
        ev.push(...seq(l, 'horn', b, B), ...seq(l, 'tbn', b, B), ...seq(l, 'tpt', b, b12({ oct: 1, v: 0.85 })));
        ev.push(...frenzy([nm(x)], b, 'f'), ...pads([[x, x + 3, x + 7].map(nm).join(' ')], 'gmchoir', b, b12({ dyn: 'f' })), ...blade(b, 6, nm(up(x, 55)), 'f', B), ...mark([nm(x)], b, [0, 6], 'f', B));
      }
      ev.push(
        ...seq('f G4.3 Bb4.2 A4.1 Ab4.3 G4.3', 'tpt', 6, B), ...pads(['G3 Bb3 D4'], 'gmchoir', 6, b12({ dyn: 'f' })), ...frenzy(['G2'], 6, 'f'), tube('G', 6, 0, 'f', B),
        ...seq('mf D4.1 Eb4.1 F#4.1 G4.1 A4.1 Bb4.1 C5.1 D5.1 Eb5.1 F#5.1 G5.2', 'vln', 7, B),
        ...seq('f D2+A2.12<', 'tbn', 7, B), ...pads(['D3 F#3 A3 C4'], 'gmchoir', 7, b12({ dyn: 'f' })), ...frenzy(['D2'], 7, 'f'),
        hit('timproll', 1, 7, 0, 'f', B), ...drums('112233445566', 'taiko', 7, 1, { ...TKO, barLen: 12 }),
      );
      return ev;
    } },
    // the melody twice with everything, ending on G
    { name: 'LAST', bars: 16, build: () => [
      ...frenzy(x2(S_BASS), 0, 'f'),
      ...seq('ff ' + SM6, 'tpt', 0, b12({ release: 0.3 })), ...seq('f ' + SM6, 'vln', 0, b12({ oct: 1, release: 0.3 })), ...seq('f ' + SM6, 'horn', 0, b12({ oct: -1, release: 0.3 })), ...seq('f ' + SM6, 'tbn', 0, b12({ oct: -1, release: 0.3 })),
      ...seq('ff ' + SM6, 'tpt', 8, b12({ release: 0.3 })), ...seq('f ' + SM6, 'vln', 8, b12({ oct: 1, release: 0.3 })), ...seq('f ' + SM6, 'gmshaku', 8, b12({ ...SHAKU, oct: 1 })), ...seq('f ' + SM6, 'tbn', 8, b12({ oct: -1, release: 0.3 })),
      ...pads(x2(S_CH), 'gmchoir', 0, b12({ dyn: 'f' })), ...pads(x2(S_CH), 'gmchoir', 0, b12({ dyn: 'mf', oct: 1 })),
      ...seq('f ' + line(x2(S_BASS), 12), 'tuba', 0, b12({ oct: 1 })),
      ...mark(x2(S_BASS), 0, [0, 6, 9], 'ff', B), ...[0, 4, 8, 12, 15].map(b => tube(b % 8 ? 'D' : 'G', b, 0, 'f', B)), hit('gong', 0, 0, 0, 'f', B), hit('gong', 0, 15, 0, 'ff', B),
      ...[...Array(16).keys()].flatMap(b => blade(b, 6, 'G3', 'f', B)), ...[3, 7, 11].flatMap(b => slide(b, 6, 'f', B)),
      ...stab('A2 C3 Eb3 F#3', 'A1', 6, 6, 'ff', B), ...stab('A2 C3 Eb3 F#3', 'A1', 14, 6, 'ff', B), hit('timproll', 1, 14, 0, 'f', B),
    ] },
  ],
};

SONGS['gate-grove'] = GATE_GROVE;
SONGS['gate-grove-hush'] = GROVE_HUSH;
SONGS['boss-serpent'] = SERPENT;
SONGS['boss-serpent-2'] = SERPENT2;
})();

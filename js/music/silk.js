'use strict';
// Silk Hollow: its floors' fight theme and exploring song, and Matron Silk's two phases. Bloodborne colour:
// strings first (stabbing, tremolo, a waltz), harpsichord, a soprano "ooh", no organ. See core/score.js and
// docs/plan/13.
(() => {
const { seq, arp, pads, drums, hit, rise, impact, midi, DYN } = Mu;
const NN = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const nm = m => NN[m % 12] + (Math.floor(m / 12) - 1);
const up = (m, min) => { while (m < min) m += 12; return m; };
const nt = (inst, n, bar, step, len, dyn = 'mf', o = {}) => ({ t: bar * (o.barLen || 16) + step, inst, m: midi(n) + 12 * (o.oct || 0) + (o.tr || 0), len, v: DYN[dyn] * (o.v || 1), swell: o.swell || 0, o });
const B = { barLen: 12 };
const b12 = (o = {}) => ({ barLen: 12, ...o });
const x2 = a => a.concat(a);
const line = (a, len) => a.map(n => `${n}.${len}`).join(' ');

// Skittering spiccato: sixteenths crawling a half step around one note a bar, in groups of 3+3+2+2+2
const G12 = [0, 3, 6, 8, 10], OFF12 = [0, 1, -1, 0, 1, -1, 0, 1, 0, 1, 0, -1];
function skitter(notes, inst, bar, dyn, o = {}) {
  const out = [];
  notes.forEach((n, b) => { if (n) for (let s = 0; s < 12; s++) out.push(nt(inst, nm(midi(n) + OFF12[s]), bar + b, s, 1.2, dyn, { ...b12(o), v: (o.v || 1) * (G12.includes(s) ? 1.25 : 0.7) })); });
  return out;
}
// The faster layer: eight thirty-second notes climbing by half steps from a note
const burst = (n, bar, step, dyn, o = {}) => [...Array(8)].map((_, i) => nt('vlnspic', nm(midi(n) + i), bar, step + i * 0.5, 0.6, dyn, { ...b12(o), v: 0.7 + i * 0.05 }));
// The waltz under her: a stabbed bass on beat 1 (double basses and cellos), short violas on beats 2 and 3
function waltz(bass, chords, bar, dyn, o = {}) {
  const ev = [];
  bass.forEach((n, b) => {
    ev.push(nt('cbspic', n, bar + b, 0, 3, dyn, b12({ ...o, v: 1.25 })), nt('vcspic', nm(up(midi(n), 36)), bar + b, 0, 3, dyn, b12(o)));
    for (const s of [4, 8]) for (const c of chords[b].split(' ')) ev.push(nt('vlaspic', c, bar + b, s, 1.5, dyn, b12({ ...o, v: s === 4 ? 0.95 : 0.8 })));
  });
  return ev;
}
// Strings driving in 6/8: double basses on the eighths, cellos in sixteenths leaning on beats 1 and 4
const ACC6 = [1.35, 0.65, 0.8, 0.7, 0.9, 0.7, 1.2, 0.65, 0.8, 0.7, 0.9, 0.75];
const drive6 = (bass, bar, dyn, o = {}) => [
  ...arp(bass, [0], 'cbspic', bar, { ...b12(o), every: 2, dyn, acc: [1.35, 0.75, 0.85, 1.2, 0.75, 0.85] }),
  ...arp(bass.map(n => { const m = up(midi(n), 36); return [m, m + 12, m + 7].map(nm).join(' '); }), [0, 0, 1, 0, 2, 0, 0, 0, 1, 0, 2, 1], 'vcspic', bar, { ...b12(o), every: 1, dyn, acc: ACC6, hold: 1.5 }),
];
// Harpsichord in eighths up and down the chord, an octave over it
const harpsi = (chords, bar, dyn, o = {}) => arp(chords, [0, 1, 2, 3, 2, 1], 'gmharpsi', bar, { ...b12(o), every: 2, dyn, oct: 1 });
// A stab: horns, trombones and the men's choir short and loud on a chord, the strings struck, a low piano octave
// and timpani under it
function stab(chord, bass, bar, step, dyn = 'ff', o = {}) {
  const ns = chord.split(' ');
  return [
    ...ns.map(n => nt('hornstac', n, bar, step, 1.5, dyn, b12(o))), ...ns.map(n => nt('tbnstac', n, bar, step, 1.5, dyn, b12(o))),
    ...ns.map(n => nt('gmchoir', n, bar, step, 3, dyn, b12({ ...o, v: 0.8 }))), ...ns.map(n => nt('vlaspic', n, bar, step, 1.5, dyn, b12({ ...o, oct: 1 }))),
    nt('piano', bass, bar, step, 4, dyn, b12(o)), nt('piano', bass, bar, step, 4, dyn, b12({ ...o, oct: -1 })), hit('timp', 2, bar, step, dyn, B),
  ];
}
const ticks = (rows, bar) => rows.flatMap(([inst, n, steps, dyn], b) => steps.map(s => nt(inst, n, bar + b, s, 2, dyn, B)));

// ===================================================================================== GATE FLOORS
// The floor motif: E E G F E B (the first bar of the fight theme).
const GS = 'E4.2 E4.2 G4.2 F4.2 E4.2 B3.2 | C4.6 B3.6 | E4.2 E4.2 G4.2 A4.2 B4.2 C5.2 | B4.12 | C5.2 C5.2 E5.2 D#5.2 C5.2 A4.2 | C5.6 F4.6 | E4.4 D#4.2 F#4.4 A4.2 | G4.4 F#4.2 E4.6';
const GS_BASS = ['E2', 'C2', 'A1', 'B1', 'C2', 'A1', 'B1', 'E2'];
const GS_CH = ['E3 G3 B3', 'C3 E3 G3', 'A2 C3 E3', 'B2 D#3 F#3', 'C3 E3 G3', 'A2 C3 F3', 'B2 D#3 F#3 A3', 'E3 G3 B3'];
const GS_SK = ['E4', 'E4', 'E4', 'D#4', 'E4', 'F4', 'D#4', 'E4'];
const SWB = 'E3.6 F3.6 | E3.4 D#3.2 C3.6 | A2.6 B2.6 | C3.12 | F3.6 E3.6 | D#3.4 C3.2 A2.6 | B2.6 D#3.6 | E3.12';
const SW_BASS = ['E2', 'C2', 'A1', 'C2', 'F1', 'A1', 'B1', 'E2'];
const SW_CH = ['E3 G3 B3', 'C3 E3 G3', 'A2 C3 E3', 'A2 C3 E3', 'A2 C3 F3', 'A2 C3 D#3 F#3', 'B2 D#3 F#3', 'E3 G3 B3'];

// SILK HOLLOW · "Crawl". E harmonic minor, 6/8, 180 bpm (120 dotted-quarter beats). Starts with pizzicato ticks
// and silences over string tremolo, then drives: strings in 6/8 on a stepwise bass, violas skittering, the tune
// on violins (then high, with horns under it and harpsichord); a second tune low on cellos and trombones with the
// men's choir on its chords and high tremolo clashing above; a short stretch of ticks and silence; then everything
// with the choir. Timpani, piano and brass mark the stabs; no drum groove.
function chase(full) {
  return [
    ...drive6(x2(GS_BASS), 0, full ? 'f' : 'mf'),
    ...skitter(x2(GS_SK), 'vlaspic', 0, 'mp'),
    ...seq('mf ' + GS, 'vln', 0, b12({ release: 0.25 })),
    ...seq('f ' + GS, 'vln', 8, b12({ oct: 1, release: 0.25 })), ...seq('mf ' + GS, 'horn', 8, b12({ oct: -1, release: 0.25 })),
    ...harpsi(GS_CH, 8, 'mp'),
    ...(full ? [...pads(x2(GS_CH), 'gmchoir', 0, b12({ dyn: 'mf' })), ...pads(x2(GS_CH), 'tbn', 0, b12({ dyn: 'mp' })), ...seq('mp B5.24 C6.24 B5.24 B5.24', 'gmoohs', 8, b12({ attack: 0.4 })), ...harpsi(GS_CH, 0, 'mp'), ...skitter(x2(GS_SK), 'vlnspic', 0, 'mp', { oct: 1 })] : []),
    ...[0, 4, 8, 12].map(b => hit('timp', 2, b, 0, 'f', B)), hit('timproll', 0, 15, 0, 'f', B),
    ...stab('B2 D#3 F#3 A3', 'B1', 3, 6, 'f'), ...stab('A2 C3 F3', 'A1', 7, 0, 'f'), ...stab('B2 D#3 F#3 A3', 'B1', 11, 6, 'f'), ...stab('B2 D#3 F#3 A3', 'B1', 14, 6, 'ff'),
  ];
}
function swarm(full) {
  return [
    ...drive6(x2(SW_BASS), 0, 'f'),
    ...seq('f ' + SWB, 'vc', 0, b12({ release: 0.3 })), ...seq('f ' + SWB, 'tbn', 0, b12({ release: 0.3 })),
    ...seq('f ' + SWB, 'vc', 8, b12({ release: 0.3 })), ...seq('f ' + SWB, 'tbn', 8, b12({ release: 0.3 })), ...seq('f ' + SWB, 'horn', 8, b12({ oct: 1, release: 0.3 })),
    ...pads(x2(SW_CH), 'gmchoir', 0, b12({ dyn: full ? 'f' : 'mf' })),
    ...seq('mp E5+F5.48< D#5+E5.48<', 'gmtrem', 0, B), ...seq('mf E5+F5.48< D#5+E5.48<', 'gmtrem', 8, B),
    ...skitter(x2(['E4', 'E4', 'E4', 'E4', 'F4', 'E4', 'D#4', 'E4']), 'vlnspic', 0, 'mp', { oct: 1 }),
    ...harpsi(x2(SW_CH), 0, 'p'),
    ...[0, 4, 8, 12].map(b => hit('timp', 2, b, 0, 'f', B)), hit('timproll', 1, 7, 0, 'f', B), hit('timproll', 1, 15, 0, 'f', B),
    ...stab('A2 C3 D#3 F#3', 'A1', 5, 6, 'ff'), ...stab('B2 D#3 F#3', 'B1', 6, 10, 'ff'), ...stab('A2 C3 D#3 F#3', 'A1', 13, 6, 'ff'), ...stab('B2 D#3 F#3', 'B1', 14, 10, 'ff'),
  ];
}
const GATE_SILK = {
  title: 'SILK HOLLOW', name: 'Crawl', info: 'E harmonic minor · 6/8 · 180 bpm · skittering strings, violins, cellos, harpsichord, men\'s choir, horns, trombones, timpani, piano stabs', bpm: 180, barLen: 12, cls: 'floor', loop: 1, gain: 0.75, in: 1.5, out: 4,
  mix: { cbspic: 0.55, vcspic: 0.28, vlaspic: 0.26, vlnspic: 0.22, vcpizz: 0.38, vln: 0.34, vc: 0.38, horn: 0.45, tbn: 0.42, hornstac: 0.32, tbnstac: 0.32, gmchoir: 0.28, gmoohs: 0.26, gmtrem: 0.24, gmharpsi: 0.28, gmkoto: 0.22, piano: 0.3, timp: 0.5, timproll: 0.4 },
  sections: [
    // ticks and silence over tremolo swells, then the strings start
    { name: 'INTRO', bars: 4, build: () => [
      ...seq('pp E3+B3.24< F3+B3.24<', 'gmtrem', 0, b12({ attack: 0.8 })),
      ...ticks([['vcpizz', 'E2', [0, 3, 6], 'mf'], ['vcpizz', 'E2', [0, 8], 'mf'], ['vcpizz', 'E2', [0, 3, 6, 8], 'mf']], 0),
      ...ticks([['gmkoto', 'F5', [10], 'mp'], ['gmkoto', 'E5', [3, 6], 'mp'], ['gmkoto', 'F5', [10], 'mp']], 0),
      ...drive6(['E2'], 3, 'mf'), hit('timproll', 0, 2, 0, 'mp', B),
    ] },
    { name: 'CRAWL', bars: 16, build: () => chase(false) },
    { name: 'SWARM', bars: 16, build: () => swarm(false) },
    // the breather: ticks, silence and tremolo again, the motif on a lone violin
    { name: 'STILL', bars: 4, build: () => [
      ...seq('p E3+F3.24< B2+C3.24<', 'gmtrem', 0, B),
      ...ticks([['vcpizz', 'E2', [0, 3, 6, 8], 'mf'], ['vcpizz', 'E2', [0, 6], 'mf'], ['vcpizz', 'B1', [0, 3, 6, 8], 'mf'], ['vcpizz', 'B1', [0, 3, 6, 8, 10], 'f']], 0),
      ...seq('mp E5.2 E5.2 G5.2 F5.6 | r.12 | E5.2 E5.2 G5.2 A5.6 | B5.12<', 'vln', 0, B),
      hit('timproll', 0, 3, 0, 'mf', B),
    ] },
    { name: 'CRAWL · FULL', bars: 16, build: () => chase(true) },
  ],
};

// SILK HOLLOW · HUSH · "Webs". E minor, 56 bpm, for exploring. Low string tremolo on E, the cave's sound, a far
// struck bell, the choir's "ooh" swelling rarely, and the floor motif in pieces on a music box, a solo violin and a
// piano, with long silences.
const at = (bar, l, inst, o = {}) => seq(l, inst, bar, o);
const SILK_HUSH = {
  title: 'SILK HOLLOW · HUSH', name: 'Webs', info: 'E minor · 56 bpm · low string tremolo, solo violin, piano, music box, choir oohs, far bell', bpm: 56, barLen: 16, cls: 'floor', loop: 1, amb: 'cave', in: 3, out: 3, gain: 0.8,
  mix: { cb: 0.3, gmtrem: 0.2, vln: 0.3, piano: 0.3, gmmbox: 0.2, gmoohs: 0.24, gmtubes: 0.2, rin: 0.26, timproll: 0.25 },
  sections: [
    { name: 'INTRO', bars: 1, build: () => [...seq('pp E2.16<', 'cb', 0, { attack: 2 })] },
    { name: 'HUSH', bars: 28, build: () => [
      ...seq('pp E2.224 E2.224', 'cb', 0, { attack: 2 }),
      ...seq('pp E3+B3.96< r.32 F3+B3.64> r.64 E3+B3.96< r.96', 'gmtrem', 0, { attack: 2 }),
      hit('rin', 3, 3, 0, 'pp'), nt('gmtubes', 'E5', 11, 0, 16, 'pp'), hit('rin', 3, 19, 8, 'pp'), nt('gmtubes', 'B4', 25, 0, 16, 'pp'),
      ...pads(['E4 G4 B4'], 'gmoohs', 7, { dyn: 'pp', per: 2 }), ...pads(['C4 E4 A4'], 'gmoohs', 21, { dyn: 'pp', per: 3 }),
      ...at(2, 'pp E5.4 E5.4 G5.4 F5.4 | E5.4 B4.12', 'gmmbox'),
      ...at(9, 'pp E5.4 G5.8 F5.4 | E5.16>', 'vln', { attack: 0.3 }),
      ...at(14, 'p E4.4 E4.4 G4.4 F4.4 | r.16', 'piano'),
      hit('timproll', 0, 17, 0, 'pp'),
      ...at(23, 'pp C6.4 B5.4 E5.8 | r.16', 'gmmbox'),
      ...at(26, 'pp D#5.8 E5.8 | F5.4 E5.12>', 'vln', { attack: 0.3 }),
    ] },
  ],
};

// ===================================================================================== MATRON SILK
// Shared by both phases. Her cell: E, G, F, E (a third up, then creeping down a half step). The melody is 16 bars
// of 3/4 grown from it over a stepwise bass, with harmonic-minor colour: the diminished seventh on A, the
// Neapolitan F, VI to V and VI to i.
const MT = 'E5.6 G5.2 F5.4 | E5.4 B4.8 | C5.6 D#5.2 E5.4 | F#5.12 | G5.6 F#5.2 E5.4 | D#5.4 C5.4 B4.4 | A4.6 C5.2 B4.4 | B4.12 | E5.6 G5.2 F5.4 | E5.4 B5.8 | B5.6 A5.2 G5.4 | F5.4 E5.4 D#5.4 | E5.6 A4.2 C5.4 | B4.6 D#5.2 F#5.4 | A5.4 G5.4 F#5.4 | E5.12';
const MT_FIRST = MT.split('|').slice(0, 7).join('|') + '| E5.12';
const M_BASS = ['E2', 'G1', 'A1', 'B1', 'C2', 'B1', 'A1', 'B1', 'E2', 'D2', 'C2', 'A1', 'C2', 'B1', 'C2', 'E2'];
const M_CH = ['E3 G3 B3', 'E3 G3 B3', 'C3 D#3 F#3 A3', 'D#3 F#3 B3', 'C3 E3 G3', 'D#3 F#3 A3 B3', 'A3 C4 E4', 'D#3 F#3 B3', 'E3 G3 B3', 'E3 G3 B3 D4', 'C3 E3 G3 B3', 'F3 A3 C4', 'E3 A3 C4', 'D#3 F#3 A3 B3', 'C3 E3 G3', 'E3 G3 B3'];
const M_SK = ['E4', 'E4', 'D#4', 'D#4', 'E4', 'D#4', 'E4', 'D#4', 'E4', 'E4', 'E4', 'F4', 'E4', 'D#4', 'E4', 'E4'];
const SOP = 'B5.24 A5.12 G5.12 F#5.24 E5.12 D#5.12';

// MATRON SILK · "Brood Mother". E harmonic minor, 3/4 waltz, 138 bpm. Opens thin: a solo violin with her cell over
// string tremolo. Then the melody on the solo violin over a stabbed string waltz, harpsichord joining; then all the
// violins with violas skittering under them, string tremolo, harpsichord, and brass stabs with the men's choir at
// the phrase ends; then the melody's second half low on cellos with a soprano "ooh" grieving above. Timpani rolls
// and piano octaves mark the phrases; no organ, no drum groove.
const MATRON_MIX = { vln: 0.36, vla: 0.28, vc: 0.38, cb: 0.45, cbspic: 0.5, vcspic: 0.28, vlaspic: 0.24, vlnspic: 0.22, gmtrem: 0.26, gmharpsi: 0.28, gmoohs: 0.28, gmchoir: 0.28, gmtubes: 0.3, horn: 0.45, tbn: 0.42, hornstac: 0.32, tbnstac: 0.32, piano: 0.3, timp: 0.48, timproll: 0.42 };
const MATRON = {
  title: 'MATRON SILK', name: 'Brood Mother', info: 'E harmonic minor · 3/4 · 138 bpm · solo violin, string waltz, skittering violas, harpsichord, soprano ooh, men\'s choir, brass stabs, timpani', bpm: 138, barLen: 12, cls: 'boss', loop: 1, gain: 0.78, p2: 'boss-matron-2',
  mix: MATRON_MIX,
  sections: [
    { name: 'INTRO', bars: 4, build: () => [
      ...seq('pp E3+B3.48<', 'gmtrem', 0, b12({ attack: 1 })),
      ...seq('mp E5.6 G5.2 F5.4 | E5.12> | r.12 | E5.6 G5.2 F5.4', 'vln', 0, b12({ attack: 0.2 })),
      nt('gmharpsi', 'E4', 2, 4, 2, 'p', B), nt('gmharpsi', 'E4', 2, 8, 2, 'p', B), nt('gmharpsi', 'F4', 3, 4, 2, 'p', B), nt('gmharpsi', 'F4', 3, 8, 2, 'p', B),
      hit('timproll', 0, 3, 0, 'p', B),
    ] },
    // the melody on the solo violin over the waltz; harpsichord joins halfway
    { name: 'WALTZ', bars: 16, build: () => [
      ...seq('mf ' + MT, 'vln', 0, b12({ release: 0.35, vib: 14 })),
      ...waltz(M_BASS, M_CH, 0, 'mp'),
      ...harpsi(M_CH.slice(8), 8, 'p'),
      ...seq('pp ' + line(M_BASS, 12), 'cb', 0, B),
      hit('timp', 2, 0, 0, 'mf', B), hit('timp', 2, 8, 0, 'mf', B), hit('timproll', 0, 15, 0, 'mf', B),
    ] },
    // all the violins, violas skittering, tremolo, harpsichord; brass and the men's choir stab the phrase ends
    { name: 'SKITTER', bars: 16, build: () => [
      ...seq('f ' + MT, 'vln', 0, b12({ release: 0.3 })), ...seq('mf ' + MT, 'vla', 0, b12({ oct: -1, release: 0.3 })),
      ...skitter(M_SK, 'vlaspic', 0, 'mp'),
      ...waltz(M_BASS, M_CH, 0, 'mf').filter(e => e.inst !== 'vlaspic'),
      ...harpsi(M_CH, 0, 'mp'), ...pads(M_CH, 'gmtrem', 0, b12({ dyn: 'p', oct: 1 })),
      ...seq('mp ' + line(M_BASS, 12), 'cb', 0, B),
      ...stab('C3 D#3 F#3 A3', 'A1', 2, 8, 'f'), ...stab('D#3 F#3 A3 B3', 'B1', 7, 8, 'ff'), ...stab('F3 A3 C4', 'A1', 11, 8, 'f'), ...stab('D#3 F#3 A3 B3', 'B1', 14, 8, 'ff'),
      ...[0, 4, 8, 12].map(b => hit('timp', 2, b, 0, 'f', B)), hit('timproll', 1, 7, 0, 'f', B), hit('timproll', 1, 15, 0, 'f', B),
    ] },
    // the melody's second half low on cellos, a soprano "ooh" grieving above it, the men's choir humming the chords
    { name: 'WAIL', bars: 8, build: () => [
      ...seq('mf ' + MT.split('|').slice(8).join('|'), 'vc', 0, b12({ oct: -1, release: 0.4 })),
      ...seq('mf ' + SOP, 'gmoohs', 0, b12({ attack: 0.3 })),
      ...pads(M_CH.slice(8), 'gmchoir', 0, b12({ dyn: 'p' })),
      ...waltz(M_BASS.slice(8), M_CH.slice(8), 0, 'p'), ...harpsi(M_CH.slice(8), 0, 'p'),
      ...seq('p ' + line(M_BASS.slice(8), 12), 'cb', 0, B),
      ...[0, 4].map(b => nt('gmtubes', 'E5', b, 0, 12, 'mp', B)), hit('timproll', 0, 7, 0, 'mf', B),
    ] },
  ],
};

// MATRON SILK · PHASE 2 · "The Brood". F harmonic minor (up a half step), 6/8 at 176 bpm, faster and denser. Strings
// drive in 6/8; the melody on violins with violas skittering and violin bursts on every beat, the choir and
// trombones on the chords, stabs; then the melody low on horns, trombones and cellos with the full choir, string
// tremolo high and the soprano above; then her cell climbing a half step a bar and the floor motif once on horns;
// then the melody's first half with everything. Rise: the bridge builds while the violins state her cell faster
// and faster, the bursts thicken and the choir swells.
const T = { barLen: 12, tr: 1 };
const t12 = (o = {}) => ({ ...T, ...o });
const bursts = (bars, steps, dyn) => [...Array(bars).keys()].flatMap(b => steps.flatMap(s => burst(['B4', 'C5', 'B4', 'Bb4'][b % 4], b, s, dyn, { tr: 1 })));
const MATRON2 = {
  title: 'MATRON SILK · PHASE 2', name: 'The Brood', info: 'F harmonic minor · 6/8 · 176 bpm · driving strings, violin bursts, full choir, soprano ooh, harpsichord, horns, trombones, tubular bells, timpani', bpm: 176, barLen: 12, cls: 'boss', loop: 1, gain: 0.8,
  mix: { ...MATRON_MIX, tuba: 0.36, vctrem: 0.3, odaiko: 0.22, snare: 0.18, crash: 0.24, bdrum: 0.3, gong: 0.34, cym: 0.3 },
  rise: { bars: 4, build: () => [
    ...rise('F1', 4, B),
    ...seq('mf E5.6 G5.2 F5.4 | E5.2 G5.2 F5.2 E5.2 F5.2 Ab5.2 | f F#5.1 A5.1 G#5.1 F#5.1 G5.1 Bb5.1 A5.1 G5.1 G#5.1 B5.1 A#5.1 G#5.1 | A5.1 C6.1 B5.1 A5.1 Bb5.1 C6.1 B5.1 Bb5.1 B5.1 C6.1 C#6.1 D#6.1', 'vln', 0, t12({ release: 0.2 })),
    ...burst('B4', 1, 6, 'mp', T), ...burst('B4', 2, 0, 'mf', T), ...burst('C5', 2, 6, 'mf', T), ...burst('C#5', 3, 0, 'f', T), ...burst('D5', 3, 6, 'f', T),
    ...seq('pp E3+B3.48<', 'gmchoir', 0, t12({ attack: 1 })),
  ] },
  sections: [
    { name: 'IMPACT', bars: 1, build: () => [
      ...impact('F1', 0, B),
      ...pads(['E3 G3 B3 E4'], 'gmchoir', 0, t12({ dyn: 'ff', swell: -1 })), nt('gmtubes', 'E5', 0, 0, 12, 'ff', T),
      ...drive6(['E2'], 0, 'f', { tr: 1 }), ...burst('B4', 0, 6, 'f', T),
    ] },
    // the melody on violins; violas skitter, violins burst on every beat; choir and trombones on the chords
    { name: 'BROOD', bars: 16, build: () => [
      ...drive6(M_BASS, 0, 'f', { tr: 1 }),
      ...seq('f ' + MT, 'vln', 0, t12({ release: 0.3 })), ...seq('mf ' + MT, 'vla', 0, t12({ oct: -1, release: 0.3 })),
      ...skitter(M_SK, 'vlaspic', 0, 'mf', { tr: 1 }), ...bursts(16, [0, 6], 'mp'),
      ...pads(M_CH, 'gmchoir', 0, t12({ dyn: 'mf' })), ...pads(M_CH, 'tbn', 0, t12({ dyn: 'mp' })),
      ...harpsi(M_CH, 0, 'mp', { tr: 1 }),
      ...[0, 4, 8, 12].map(b => hit('timp', 2, b, 0, 'f', B)), hit('timproll', 1, 7, 0, 'f', B), hit('timproll', 1, 15, 0, 'f', B),
      ...[0, 8].map(b => nt('gmtubes', 'E5', b, 0, 12, 'f', T)),
      ...stab('C3 D#3 F#3 A3', 'A1', 2, 6, 'ff', { tr: 1 }), ...stab('D#3 F#3 A3 B3', 'B1', 7, 6, 'ff', { tr: 1 }), ...stab('F3 A3 C4', 'A1', 11, 6, 'ff', { tr: 1 }), ...stab('D#3 F#3 A3 B3', 'B1', 14, 6, 'ff', { tr: 1 }),
    ] },
    // the melody low on horns, trombones and cellos; the choir at its fullest; tremolo high; the soprano above
    { name: 'CHOIR', bars: 16, build: () => [
      ...drive6(M_BASS, 0, 'ff', { tr: 1 }),
      ...seq('f ' + MT, 'horn', 0, t12({ oct: -2, release: 0.3 })), ...seq('f ' + MT, 'tbn', 0, t12({ oct: -2, release: 0.3 })), ...seq('f ' + MT, 'vc', 0, t12({ oct: -1, release: 0.3 })),
      ...pads(M_CH, 'gmchoir', 0, t12({ dyn: 'f' })), ...pads(M_CH, 'gmchoir', 0, t12({ dyn: 'mf', oct: 1 })),
      ...pads(M_CH, 'gmtrem', 0, t12({ dyn: 'mf', oct: 2 })),
      ...seq('f ' + SOP + ' ' + SOP, 'gmoohs', 0, t12({ attack: 0.3 })),
      ...skitter(M_SK, 'vlaspic', 0, 'mf', { tr: 1 }), ...bursts(16, [0, 3, 6, 8], 'mp'),
      ...[0, 4, 8, 12].map(b => hit('timp', 2, b, 0, 'ff', B)), ...[0, 4, 8, 12].map(b => nt('gmtubes', 'E5', b, 0, 12, 'f', T)), hit('timproll', 1, 15, 0, 'f', B),
      ...stab('D#3 F#3 A3 B3', 'B1', 7, 6, 'ff', { tr: 1 }), ...stab('D#3 F#3 A3 B3', 'B1', 15, 6, 'ff', { tr: 1 }),
    ] },
    // her cell a half step higher each bar, choir on each chord; the floor motif once on horns; a climb
    { name: 'SWARM', bars: 8, build: () => {
      const ev = [];
      for (let b = 0; b < 6; b++) {
        const x = midi('E3') + b, l = `f ${nm(x)}.6 ${nm(x + 3)}.2 ${nm(x + 1)}.2 ${nm(x)}.2`;
        ev.push(...seq(l, 'horn', b, T), ...seq(l, 'tbn', b, T), ...seq(l, 'vln', b, t12({ oct: 2 })));
        ev.push(...pads([[x, x + 3, x + 7].map(nm).join(' ')], 'gmchoir', b, t12({ dyn: 'f' })), ...drive6([nm(up(x - 24, 28))], b, 'f', { tr: 1 }), ...skitter([nm(x + 12)], 'vlaspic', b, 'f', { tr: 1 }), ...burst(nm(x + 19), b, 6, 'mf', T));
      }
      ev.push(
        ...seq('f E3.2 E3.2 G3.2 F3.2 E3.2 B2.2', 'horn', 6, T), ...seq('f E3.2 E3.2 G3.2 F3.2 E3.2 B2.2', 'tbn', 6, T), ...pads(['E3 G3 B3'], 'gmchoir', 6, t12({ dyn: 'f' })), ...drive6(['E2'], 6, 'f', { tr: 1 }),
        ...seq('mf B4.1 C5.1 D#5.1 E5.1 F#5.1 G5.1 A5.1 B5.1 C6.4', 'vln', 7, T), ...pads(['B2 D#3 F#3 A3'], 'gmchoir', 7, t12({ dyn: 'f' })), ...drive6(['B1'], 7, 'f', { tr: 1 }),
        hit('timproll', 1, 7, 0, 'f', B), ...[0, 2, 4, 6].map(b => hit('timp', 2, b, 0, 'f', B)),
      );
      return ev;
    } },
    // the melody's first half with everything, ending on the tonic
    { name: 'LAST', bars: 8, build: () => [
      ...drive6(M_BASS.slice(0, 7).concat(['E2']), 0, 'ff', { tr: 1 }),
      ...seq('ff ' + MT_FIRST, 'vln', 0, t12({ release: 0.3 })), ...seq('f ' + MT_FIRST, 'horn', 0, t12({ oct: -2, release: 0.3 })), ...seq('f ' + MT_FIRST, 'tbn', 0, t12({ oct: -2, release: 0.3 })),
      ...pads(M_CH.slice(0, 7).concat(['E3 G3 B3']), 'gmchoir', 0, t12({ dyn: 'f' })), ...seq('f ' + SOP, 'gmoohs', 0, t12({ attack: 0.3 })),
      ...skitter(M_SK.slice(0, 8), 'vlaspic', 0, 'f', { tr: 1 }), ...bursts(8, [0, 6], 'mf'), ...harpsi(M_CH.slice(0, 8), 0, 'mf', { tr: 1 }),
      ...[0, 4, 7].map(b => hit('timp', 2, b, 0, 'ff', B)), ...[0, 4, 7].map(b => nt('gmtubes', 'E5', b, 0, 12, 'f', T)), hit('timproll', 1, 6, 0, 'f', B),
      ...stab('D#3 F#3 A3 B3', 'B1', 6, 6, 'ff', { tr: 1 }),
    ] },
  ],
};

SONGS['gate-silk'] = GATE_SILK;
SONGS['gate-silk-hush'] = SILK_HUSH;
SONGS['boss-matron'] = MATRON;
SONGS['boss-matron-2'] = MATRON2;
})();

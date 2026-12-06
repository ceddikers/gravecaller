'use strict';
// The Moon Hall: its floors' fight theme and exploring song, and Vorn's three forms (docs/plan/15, section 8).
//   form 1  a slow, elegant waltz on violin and piano, light and mocking
//   form 2  the same tune with drums, low brass and choir, much faster
//   form 3  the tune slowed and turned Phrygian, everything heavy: low brass and cellos, bells, a choir that swells
//           in and cuts off (as if sung backwards)
// All in 3/4 (barLen 12). D minor. See core/score.js.
(() => {
const { seq, arp, pads, hit, rise, impact, DYN, midi } = Mu;
const BL = 12;
const y = (o = {}) => ({ barLen: BL, ...o });

// ===================================================================================== THE WALTZ
// The tune, sixteen bars at the violin's pitch. A: it turns on the leading note, lifts to F, and leans on a B natural
// against G (the smirk); B: high and falling, a little out of breath, back to the dominant.
const WA = [
  'A4.6 D5.2 F5.2 E5.2', 'E5.4 C#5.6 A4.2', 'A4.6 C5.2 F5.2 A5.2', 'G5.8 F5.2 G5.2',
  'G5.4 Bb5.4 D5.4', 'E5.6 C#5.2 E5.2 A5.2', 'F5.4 E5.2 D5.2 A4.4', 'C#5.8 E5.2 A4.2',
];
const WB = [
  'D6.6 C#6.2 D6.2 A5.2', 'Bb5.6 A5.2 G5.2 E5.2', 'F5.4 A5.4 D6.4', 'C#6.8 r.4',
  'Bb5.6 A5.2 G5.2 F5.2', 'E5.6 G5.2 Bb5.2 C#5.2', 'D5.4 F5.4 A5.4', 'C#5.4 E5.4 A4.4',
];
const A_BASS = ['D2', 'C#2', 'C2', 'B1', 'Bb1', 'A1', 'D2', 'A1'];
const A_CH = ['D3 F3 A3', 'C#3 E3 G3 A3', 'C3 F3 A3', 'B2 D3 G3', 'Bb2 D3 G3', 'A2 C#3 E3', 'D3 F3 A3', 'A2 C#3 E3 G3'];
const B_BASS = ['Bb1', 'G1', 'D2', 'A1', 'G1', 'A1', 'D2', 'A1'];
const B_CH = ['Bb2 D3 F3', 'G2 Bb2 D3', 'D3 F3 A3', 'A2 C#3 E3', 'G2 Bb2 D3', 'A2 C#3 E3 G3', 'D3 F3 A3', 'A2 C#3 E3 G3'];
const line = l => l.join(' | ');
const note = (inst, n, bar, step, len, dyn = 'mf', o = {}) => ({ t: bar * BL + step, inst, m: midi(n) + 12 * (o.oct || 0), len, v: DYN[dyn] * (o.v || 1), swell: o.swell || 0, o: y(o) });

// The waltz under it: the bass on one, the chord on two and three (the piano's left hand, or struck strings)
function oompah(bass, ch, bar, dyn, inst = 'piano', o = {}) {
  const ev = [];
  bass.forEach((b, i) => {
    ev.push(note(inst, b, bar + i, 0, 4, dyn, o));
    for (const s of [4, 8]) for (const n of ch[i].split(' ')) ev.push(note(inst, n, bar + i, s, 3, dyn, { ...o, v: (o.v || 1) * 0.72 }));
  });
  return ev;
}
// a glint: the chord's top run up quickly on the glockenspiel or harp (the mocking grace notes)
const glint = (ch, bar, step, inst = 'glock', dyn = 'p') => ch.split(' ').map((n, i) => note(inst, n, bar, step + i * 0.5, 2, dyn, { oct: inst === 'glock' ? 3 : 2 }));

const VORN_MIX = { vln: 0.42, vla: 0.3, vc: 0.36, cb: 0.4, piano: 0.44, harp: 0.3, glock: 0.2, vcpizz: 0.3, gmoohs: 0.22, timproll: 0.3, gong: 0.26 };
// VORN · "A Courtesy". D minor, 3/4, 112 bpm. The piano's waltz alone; the violin with the tune; the tune high with
// harp glints; then pizzicato cellos skip under it and the glockenspiel winks at each phrase end.
const VORN = {
  title: 'VORN', name: 'A Courtesy', info: 'D minor · 3/4 · 112 bpm · a waltz: solo violin and piano, harp, pizzicato cellos, glockenspiel', bpm: 112, barLen: BL, cls: 'boss', loop: 1, gain: 0.8, p2: 'boss-demon-2',
  mix: VORN_MIX,
  sections: [
    { name: 'INTRO', bars: 4, build: () => [...oompah(['D2', 'A1', 'D2', 'A1'], ['D3 F3 A3', 'A2 C#3 E3 G3', 'D3 F3 A3', 'A2 C#3 E3 G3'], 0, 'mp')] },
    { name: 'A', bars: 8, build: () => [
      ...oompah(A_BASS, A_CH, 0, 'mp'),
      ...seq('mf ' + line(WA), 'vln', 0, y({ vib: 12, release: 0.35 })),
      ...glint('B2 D3 G3', 3, 8),
    ] },
    { name: 'B', bars: 8, build: () => [
      ...oompah(B_BASS, B_CH, 0, 'mp'),
      ...seq('mf ' + line(WB), 'vln', 0, y({ vib: 14, release: 0.4 })),
      ...arp(B_CH, [0, 1, 2, 3], 'harp', 0, y({ every: 3, dyn: 'p', oct: 1, hold: 3 })),
      ...seq('p ' + B_BASS.map(b => b + '.12').join(' '), 'cb', 0, y()),
    ] },
    { name: "A'", bars: 8, build: () => [
      ...oompah(A_BASS, A_CH, 0, 'mf'),
      ...seq('mf ' + line(WA), 'vln', 0, y({ vib: 12, release: 0.35 })),
      ...seq('mp ' + line(WA), 'vla', 0, y({ oct: -1, release: 0.3, v: 0.7 })),
      ...A_BASS.flatMap((b, i) => [note('vcpizz', b, i, 0, 2, 'mf', { oct: 1 }), note('vcpizz', A_CH[i].split(' ')[1], i, 6, 2, 'mp')]),
      ...glint('B2 D3 G3', 3, 8), ...glint('A2 C#3 E3', 7, 8, 'glock', 'mp'),
      hit('timproll', 0, 7, 0, 'p', y()),
    ] },
  ],
};

// VORN · FORM 2 · "Four Hands". D minor, 3/4, 168 bpm. The waltz turned into a march you can't march to: the bass drum
// on one, the snare on two and three, low brass on the bass, the tune on violins and horns, the choir in block chords.
const F2 = { vln: 0.42, vla: 0.32, vc: 0.38, cb: 0.44, piano: 0.4, tuba: 0.36, tbn: 0.34, horn: 0.34, bdrum: 0.4, snare: 0.26, timp: 0.46, timproll: 0.4, gong: 0.32, crash: 0.24, cym: 0.26, odaiko: 0.3, vctrem: 0.3, gmchoir: 0.34, vlaspic: 0.26, vcspic: 0.3, glock: 0.18 };
const drive = (bass, ch, bar, dyn) => [
  ...oompah(bass, ch, bar, dyn, 'vcspic', { v: 0.95 }),
  ...bass.flatMap((b, i) => [note('tuba', b, bar + i, 0, 4, dyn), note('tbn', b, bar + i, 0, 4, dyn, { oct: 1, v: 0.8 }), hit('bdrum', 0, bar + i, 0, dyn, y()), hit('snare', 1, bar + i, 4, 'mp', y()), hit('snare', 1, bar + i, 8, 'mp', y())]),
];
const VORN2 = {
  title: 'VORN · FORM 2', name: 'Four Hands', info: 'D minor · 3/4 · 168 bpm · the waltz on violins and horns over bass drum, snare, low brass, struck strings and the choir', bpm: 168, barLen: BL, cls: 'boss', loop: 1, gain: 0.8,
  mix: F2,
  rise: { bars: 2, build: () => rise('D2', 2, { barLen: BL }) },
  sections: [
    { name: 'IMPACT', bars: 2, build: () => [...impact('D2', 0, { barLen: BL }), ...pads(['D3 F3 A3 D4'], 'gmchoir', 0, y({ dyn: 'ff', swell: -1, per: 2 }))] },
    { name: 'A', bars: 8, build: () => [
      ...drive(A_BASS, A_CH, 0, 'f'),
      ...seq('f ' + line(WA), 'vln', 0, y({ vib: 10, release: 0.25 })), ...seq('mf ' + line(WA), 'horn', 0, y({ oct: -2, release: 0.3 })),
      ...pads(A_CH.map(c => c + ' ' + c.split(' ')[0].replace(/\d/, d => +d + 1)), 'gmchoir', 0, y({ dyn: 'mf' })),
      hit('crash', 0, 0, 0, 'f', y()), hit('timproll', 1, 7, 0, 'f', y()),
    ] },
    { name: 'B', bars: 8, build: () => [
      ...drive(B_BASS, B_CH, 0, 'f'),
      ...seq('f ' + line(WB), 'vln', 0, y({ vib: 10, release: 0.25 })), ...seq('f ' + line(WB), 'vla', 0, y({ oct: -1, release: 0.25 })),
      ...pads(B_CH, 'gmchoir', 0, y({ dyn: 'f' })),
      ...[0, 2, 4, 6].map(b => hit('timp', 2, b, 0, 'f', y())), hit('cym', 0, 4, 0, 'mf', y()),
    ] },
    { name: "A · FULL", bars: 8, build: () => [
      hit('gong', 0, 0, 0, 'f', y()),
      ...drive(A_BASS, A_CH, 0, 'ff'),
      ...seq('ff ' + line(WA), 'vln', 0, y({ vib: 10, release: 0.25 })), ...seq('f ' + line(WA), 'vla', 0, y({ oct: -1, release: 0.25 })),
      ...seq('f ' + line(WA), 'horn', 0, y({ oct: -2, release: 0.3 })), ...seq('f ' + line(WA), 'tbn', 0, y({ oct: -2, release: 0.3, v: 0.7 })),
      ...pads(A_CH, 'gmchoir', 0, y({ dyn: 'f' })),
      ...glint('B2 D3 G3', 3, 8, 'glock', 'mf'),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map(b => hit('odaiko', b === 7 ? 1 : 0, b, 0, 'f', y())), hit('timproll', 1, 7, 0, 'ff', y()),
    ] },
  ],
};

// VORN · FORM 3 · "Under the Blood Moon". D Phrygian, 3/4, 72 bpm. The first four bars of the tune, each note held
// twice as long and turned dark (E flat for E), on low brass, cellos and basses in octaves; a tubular bell on every
// downbeat; the choir swelling into each chord and cut off at its peak, as if sung backwards; a heartbeat on the drum.
const P_TUNE = 'A4.12 | D5.6 F5.6 | Eb5.12 | C5.6 Bb4.6 | A4.12 | C5.6 F5.6 | Eb5.8 D5.4 | D5.12';
const P_BASS = ['D2', 'D2', 'Eb2', 'C2', 'Bb1', 'A1', 'Eb2', 'D2'];
const P_CH = ['D3 F3 A3', 'D3 F3 A3', 'Eb3 G3 Bb3', 'C3 Eb3 G3', 'Bb2 D3 F3', 'A2 C3 F3', 'Eb3 G3 Bb3', 'D3 F3 A3'];
const F3 = { vc: 0.44, cb: 0.48, vln: 0.36, vla: 0.3, tuba: 0.42, tbn: 0.4, horn: 0.34, gmchoir: 0.38, gmoohs: 0.26, gmtubes: 0.36, timp: 0.48, timproll: 0.4, gong: 0.36, bdrum: 0.4, vctrem: 0.3, gmtrem: 0.22, organ: 0.2 };
// the choir sung backwards: each chord swells from nothing and stops dead at its peak
const back = (chs, bar, dyn) => chs.flatMap((ch, i) => ch.split(' ').map(n => ({ ...note('gmchoir', n, bar + i, 0, BL - 0.5, dyn), swell: 1, o: y({ attack: 1.4, release: 0.04 }) })));
const heart = (bar, n, dyn = 'mf') => [...Array(n).keys()].flatMap(i => [hit('bdrum', 0, bar + i, 0, dyn, y()), hit('bdrum', 1, bar + i, 2, 'mp', y())]);
const VORN3 = {
  title: 'VORN · FORM 3', name: 'Under the Blood Moon', info: 'D Phrygian · 3/4 · 72 bpm · the tune slowed and darkened on low brass, cellos and basses; tubular bells, a choir swelling in and cut off, a heartbeat', bpm: 72, barLen: BL, cls: 'boss', loop: 1, gain: 0.82,
  mix: F3,
  sections: [
    { name: 'BELL', bars: 2, build: () => [hit('gong', 0, 0, 0, 'f', y()), note('gmtubes', 'D4', 0, 0, 24, 'f'), ...seq('pp D1+D2.24<', 'cb', 0, y({ attack: 1 })), ...heart(0, 2, 'mp')] },
    { name: 'A', bars: 8, build: () => [
      ...seq('mf ' + P_TUNE, 'vc', 0, y({ oct: -1, release: 0.4 })), ...seq('mf ' + P_TUNE, 'tbn', 0, y({ oct: -1, release: 0.4, v: 0.8 })),
      ...seq('mf ' + P_BASS.map(b => b + '.12').join(' '), 'cb', 0, y()), ...seq('mp ' + P_BASS.map(b => b + '.12').join(' '), 'tuba', 0, y()),
      ...back(P_CH, 0, 'mf'),
      ...P_BASS.map((b, i) => note('gmtubes', b, i, 0, 12, i % 2 ? 'mp' : 'f', { oct: 2 })),
      ...heart(0, 8),
    ] },
    { name: 'B', bars: 8, build: () => [
      hit('gong', 0, 0, 0, 'f', y()),
      ...seq('f ' + P_TUNE, 'vln', 0, y({ vib: 18, release: 0.4 })), ...seq('f ' + P_TUNE, 'horn', 0, y({ release: 0.4 })), ...seq('f ' + P_TUNE, 'vc', 0, y({ oct: -1, release: 0.4 })),
      ...seq('f ' + P_BASS.map(b => b + '.12').join(' '), 'cb', 0, y()), ...seq('f ' + P_BASS.map(b => b + '.12').join(' '), 'tuba', 0, y()),
      ...back(P_CH, 0, 'f'),
      ...P_CH.map((c, i) => ({ ...note('organ', c.split(' ')[0], i, 0, 12, 'mp'), o: y({ attack: 0.3 }) })),
      ...pads(P_CH.map(c => c.split(' ').slice(-2).join(' ')), 'gmtrem', 0, y({ dyn: 'p', oct: 2 })),
      ...P_BASS.map((b, i) => note('gmtubes', b, i, 0, 12, 'f', { oct: 2 })),
      ...[0, 2, 4, 6].map(b => hit('timp', 3, b, 0, 'f', y())), hit('timproll', 1, 7, 0, 'f', y()),
      ...heart(0, 8, 'f'),
    ] },
  ],
};

// ===================================================================================== GATE FLOORS
// MOON HALL · "The Long Gallery". D minor, 3/4, 132 bpm. Struck strings turning the waltz's chords over and over, the
// tune's first two bars passed between violas and violins, harp glints, horns low on the bass. The waltz is in
// the walls before you meet him.
const G_BASS = ['D2', 'D2', 'Bb1', 'A1', 'D2', 'C2', 'Bb1', 'A1'];
const G_CH = ['D3 F3 A3', 'D3 F3 A3', 'Bb2 D3 F3', 'A2 C#3 E3', 'D3 F3 A3', 'C3 F3 A3', 'Bb2 D3 G3', 'A2 C#3 E3 G3'];
const GATE = {
  title: 'MOON HALL', name: 'The Long Gallery', info: 'D minor · 3/4 · 132 bpm · struck strings, the waltz\'s head on violas and violins, harp, horns', bpm: 132, barLen: BL, cls: 'floor', loop: 1, gain: 0.74, in: 1.5, out: 4,
  mix: { vla: 0.32, vln: 0.34, vc: 0.34, cb: 0.4, vlaspic: 0.28, vcspic: 0.3, cbspic: 0.4, harp: 0.28, horn: 0.3, timp: 0.42, timproll: 0.36, gmchoir: 0.26 },
  sections: [
    { name: 'INTRO', bars: 2, build: () => [...oompah(['D2', 'A1'], ['D3 F3 A3', 'A2 C#3 E3'], 0, 'mp', 'vcspic')] },
    { name: 'GALLERY', bars: 8, build: () => [
      ...oompah(G_BASS, G_CH, 0, 'mf', 'vcspic'), ...seq('mf ' + G_BASS.map(b => b + '.12').join(' '), 'cbspic', 0, y()),
      ...seq('mf ' + line(WA.slice(0, 2)) + ' | r.12 | r.12 | ' + line(WA.slice(0, 2)) + ' | r.12 | r.12', 'vla', 0, y({ release: 0.3 })),
      ...seq('mf ' + line(WA.slice(2, 4)) + ' | r.12 | r.12 | ' + line(WA.slice(6, 8)), 'vln', 2, y({ vib: 10, release: 0.3 })),
      ...glint('D3 F3 A3', 1, 8, 'harp'), ...glint('C3 F3 A3', 5, 8, 'harp'),
      hit('timp', 2, 0, 0, 'f', y()), hit('timp', 2, 4, 0, 'f', y()), hit('timproll', 1, 7, 0, 'mf', y()),
    ] },
    { name: 'GALLERY · FULL', bars: 8, build: () => [
      ...oompah(G_BASS, G_CH, 0, 'f', 'vcspic'), ...seq('f ' + G_BASS.map(b => b + '.12').join(' '), 'cbspic', 0, y()),
      ...seq('f ' + G_BASS.map(b => b + '.12').join(' '), 'horn', 0, y({ oct: 1, v: 0.8 })),
      ...seq('f ' + line(WA), 'vln', 0, y({ vib: 10, release: 0.3 })), ...seq('mf ' + line(WA), 'vla', 0, y({ oct: -1, release: 0.3 })),
      ...pads(G_CH, 'gmchoir', 0, y({ dyn: 'mp' })),
      ...[0, 2, 4, 6].map(b => hit('timp', 2, b, 0, 'f', y())), hit('timproll', 1, 7, 0, 'f', y()),
    ] },
  ],
};
// MOON HALL · HUSH · "Moonlight on Stone". D minor, 3/4, 56 bpm, for exploring. A drone on D, long silences; the
// waltz's first bar far off on a solo violin, once on a music box; harp notes like water dripping; the choir's
// "ooh" once; one bell.
const HUSH = {
  title: 'MOON HALL · HUSH', name: 'Moonlight on Stone', info: 'D minor · 3/4 · 56 bpm · a drone on D, a far solo violin, harp drips, a music box, choir oohs, a far bell', bpm: 56, barLen: BL, cls: 'floor', loop: 1, amb: 'cave', in: 3, out: 3, gain: 0.8,
  mix: { cb: 0.3, vc: 0.26, vln: 0.3, harp: 0.22, gmoohs: 0.24, gmtubes: 0.2, gmmbox: 0.2 },
  sections: [
    { name: 'INTRO', bars: 1, build: () => [...seq('pp D2.12<', 'cb', 0, y({ attack: 2 }))] },
    { name: 'HUSH', bars: 24, build: () => [
      ...seq('pp D2.144 D2.144', 'cb', 0, y({ attack: 2 })),
      ...seq('pp D3+A3.96< r.48 D3+A3.96> r.48', 'vc', 0, y({ attack: 2, v: 0.8 })),
      ...seq('pp ' + line(WA.slice(0, 2)), 'vln', 4, y({ attack: 0.3, vib: 12 })),
      ...seq('pp ' + line(WA.slice(0, 2)), 'gmmbox', 12, y({ oct: 1 })),
      ...seq('pp ' + line(WA.slice(4, 6)), 'vln', 18, y({ attack: 0.3, vib: 12 })),
      ...[2, 7, 9, 15, 20, 22].map((b, i) => note('harp', ['A5', 'F5', 'D6', 'E5', 'A5', 'C#6'][i], b, (i * 5) % 12, 6, 'pp')),
      ...pads(['D4 F4 A4'], 'gmoohs', 9, y({ dyn: 'pp', per: 3 })),
      note('gmtubes', 'D4', 16, 0, 24, 'pp'),
    ] },
  ],
};

SONGS['boss-demon'] = VORN;
SONGS['boss-demon-2'] = VORN2;
SONGS['boss-demon-3'] = VORN3;
SONGS['gate-moon'] = GATE;
SONGS['gate-moon-hush'] = HUSH;
})();

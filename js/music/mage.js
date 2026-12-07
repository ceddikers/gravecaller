'use strict';
// The Archmage's two acts (docs/plan/18), fought in the Reading Hall, a round library tower.
//   act 1  "the scholar": slow and grave. A cello carries the tune over organ chords and a pedal, a low men's choir
//          hums and chants on the beat, a far bell. Menacing, not heroic: F minor, the flat sixth and the leading
//          note leaning on the tune's turns.
//   act 2  "the Opened Book": the same tune torn open. Twice as fast, heavy drums, struck strings that never stop,
//          the tune on low brass and the choir, the choir now harsh (clustered on a flat second, a wide fast wobble,
//          stabbed and cut off), and the tune's turns bent onto G flat. The organ comes back alone in the middle
//          with act 1's chant under it.
// Both F minor, 4/4 (barLen 16). See core/score.js.
(() => {
const { seq, arp, pads, drums, hit, rise, impact, DYN, midi } = Mu;
const BL = 16;
const z = (o = {}) => ({ barLen: BL, ...o });
const n16 = (inst, n, bar, step, len, dyn = 'mf', o = {}) => ({ t: bar * BL + step, inst, m: midi(n) + 12 * (o.oct || 0), len, v: DYN[dyn] * (o.v || 1), swell: o.swell || 0, o: z(o) });
const up = c => c.split(' ').map(x => x.replace(/-?\d$/, d => +d + 1)).join(' ');

// ===================================================================================== THE TUNE
// Two eight-bar phrases at the cello's pitch. A: it climbs from F to the flat sixth and sinks back through the
// leading note; B: higher, falling by step onto the leading note and home.
const TA = 'F3.6 G3.2 Ab3.8 | C4.8 Db4.4 C4.4 | Bb3.6 Ab3.2 G3.4 E3.4 | F3.16 | Ab3.6 Bb3.2 C4.8 | F4.8 Eb4.4 Db4.4 | C4.6 Db4.2 Bb3.4 G3.4 | C4.12 r.4';
const TB = 'C4.4 F4.4 Ab4.8 | G4.6 F4.2 E4.8 | F4.4 Db4.4 Bb3.8 | C4.16 | Db4.6 C4.2 Bb3.4 Ab3.4 | G3.6 Ab3.2 Bb3.8 | Ab3.4 G3.4 F3.4 E3.4 | F3.16';
const A_CH = ['C3 F3 Ab3', 'Db3 F3 Ab3', 'C3 E3 G3 Bb3', 'C3 F3 Ab3', 'C3 Eb3 Ab3', 'Db3 F3 Ab3', 'Db3 G3 Bb3', 'C3 E3 G3'];
const A_BASS = ['F1', 'Db2', 'C2', 'F1', 'Ab1', 'Db2', 'Bb1', 'C2'];
const B_CH = ['C3 F3 Ab3', 'C3 E3 G3', 'Bb2 Db3 F3', 'C3 E3 G3', 'Db3 F3 Ab3', 'Eb3 G3 Bb3', 'C3 E3 G3 Bb3', 'C3 F3 Ab3'];
const B_BASS = ['F1', 'E1', 'Db2', 'C2', 'Db2', 'Eb2', 'C2', 'F1'];

// the low men's choir chanting on the beat: the chord's two lowest notes, a short breath between each
const chant = (chs, bar, dyn, o = {}) => chs.flatMap((c, i) => [0, 4, 8, 12].flatMap(s => c.split(' ').slice(0, 2).map(n => n16('gmchoir', n, bar + i, s, 3.4, s ? dyn : bumpDyn(dyn), { attack: 0.05, release: 0.35, ...o }))));
const bumpDyn = d => ({ pp: 'p', p: 'mp', mp: 'mf', mf: 'f', f: 'ff', ff: 'ff' })[d] || d;
// a hum under it: each chord swells in slowly (the hum's recordings start at C3: lower goes up an octave)
const hum = (chs, bar, dyn) => chs.flatMap((c, i) => c.split(' ').map(n => ({ ...n16('gmoohs', n, bar + i, 0, BL, dyn, { oct: midi(n) < 48 ? 1 : 0, attack: 1.2, release: 0.9 }), swell: 1 })));
// the pedal and the basses under it, a bar each
const pedal = (bass, bar, dyn, cb = true) => bass.flatMap((b, i) => [n16('organped', b, bar + i, 0, BL, dyn), ...(cb ? [n16('cb', b, bar + i, 0, BL, dyn, { oct: midi(b) < 28 ? 1 : 0, attack: 0.3 })] : [])]);

// ARCHMAGE · ACT 1 · "The Reading Hall". F minor, 4/4, 66 bpm. A chanted F under a far bell; the cello with the
// tune over organ chords and a pedal, the hum under it; the high phrase with the choir chanting on the beat and the
// timpani at the phrase heads; then the tune again with the choir singing it beside the cello.
const MAGE = {
  title: 'THE ARCHMAGE', name: 'The Reading Hall', info: 'F minor · 4/4 · 66 bpm · a cello tune over organ and pedal, a low men\'s choir humming and chanting, a far bell, timpani', bpm: 66, barLen: BL, cls: 'boss', loop: 1, gain: 0.82, p2: 'boss-mage-2',
  mix: { vc: 0.5, cb: 0.34, organ: 0.18, organped: 0.3, gmchoir: 0.34, gmoohs: 0.28, gmtubes: 0.2, vla: 0.22, tbn: 0.24, timp: 0.4, timproll: 0.32, gong: 0.22 },
  sections: [
    { name: 'CHANT', bars: 4, build: () => [
      ...pedal(['F1', 'F1', 'F1', 'F1'], 0, 'p'),
      ...chant(['F3 C4', 'F3 C4', 'Gb3 Db4', 'F3 C4'], 0, 'p'),
      ...hum(['C3 F3', 'C3 F3', 'Db3 Gb3', 'C3 E3'], 0, 'pp'),
      n16('gmtubes', 'F4', 0, 0, 16, 'p'), n16('gmtubes', 'C4', 2, 0, 16, 'pp'),
      hit('timproll', 0, 3, 0, 'p', z()),
    ] },
    { name: 'A', bars: 8, build: () => [
      ...pedal(A_BASS, 0, 'mp'),
      ...pads(A_CH, 'organ', 0, z({ dyn: 'mp', swell: 0, attack: 0.4, release: 1.2 })),
      ...hum(A_CH, 0, 'p'),
      ...seq('mf ' + TA, 'vc', 0, z({ vib: 10, attack: 0.12, release: 0.5 })),
      n16('gmtubes', 'F4', 0, 0, 16, 'pp'), n16('gmtubes', 'Ab4', 4, 0, 16, 'pp'),
    ] },
    { name: 'B', bars: 8, build: () => [
      ...pedal(B_BASS, 0, 'mf'),
      ...pads(B_CH.map(up), 'organ', 0, z({ dyn: 'mp', swell: 0, attack: 0.4, release: 1.2 })),
      ...chant(B_CH, 0, 'mp'),
      ...seq('f ' + TB, 'vc', 0, z({ vib: 12, attack: 0.1, release: 0.5 })),
      ...seq('mp ' + TB, 'vla', 0, z({ oct: 1, vib: 8, attack: 0.3, release: 0.5, v: 0.55 })),
      hit('timp', 2, 0, 0, 'mf', z()), hit('timp', 2, 4, 0, 'mf', z()), hit('timproll', 0, 7, 0, 'mp', z()),
    ] },
    { name: "A'", bars: 8, build: () => [
      ...pedal(A_BASS, 0, 'mf'),
      ...seq('mp ' + A_BASS.map(b => b + '+' + b.replace(/\d$/, d => +d + 1) + '.16').join(' '), 'tbn', 0, z({ oct: 1, attack: 0.5, release: 0.8, v: 0.7 })),
      ...pads(A_CH.map(up), 'organ', 0, z({ dyn: 'mf', swell: 0, attack: 0.4, release: 1.2 })),
      ...pads(A_CH, 'organ', 0, z({ dyn: 'mp', swell: 0, attack: 0.4, release: 1.2 })),
      ...seq('f ' + TA, 'vc', 0, z({ vib: 12, attack: 0.1, release: 0.5 })),
      ...seq('mf ' + TA, 'gmchoir', 0, z({ attack: 0.15, release: 0.5 })),
      ...hum(A_CH, 0, 'p'),
      hit('gong', 1, 0, 0, 'mp', z()), hit('timp', 2, 4, 0, 'f', z()), hit('timproll', 1, 7, 0, 'mf', z()),
      n16('gmtubes', 'C4', 7, 0, 16, 'p'),
    ] },
  ],
};

// ===================================================================================== THE OPENED BOOK
// The tune's turns bent onto G flat: G3 → Gb3 in bars 3 and 7 (a diminished third falling onto the leading note)
const TA2 = TA.replace('G3.4 E3.4', 'Gb3.4 E3.4').replace('Bb3.4 G3.4', 'Bb3.4 Gb3.4');
const X_CH = ['F2 C3 F3 Ab3', 'Db3 F3 Ab3 Db4', 'C3 E3 Gb3 Bb3', 'F2 C3 F3 Ab3', 'Ab2 Eb3 Ab3 C4', 'Gb2 Db3 Gb3 Bb3', 'Db3 Gb3 Bb3 Db4', 'C3 E3 G3 C4'];
const X_BASS = ['F1', 'Db2', 'C2', 'F1', 'Ab1', 'Gb1', 'Bb1', 'C2'];
const XB_CH = ['F2 C3 F3 Ab3', 'C3 E3 G3 C4', 'Bb2 Db3 F3 Bb3', 'C3 E3 Gb3 Bb3', 'Db3 F3 Ab3 Db4', 'Eb3 Gb3 Bb3 Eb4', 'C3 E3 G3 Bb3', 'F2 C3 F3 Ab3'];
const XB_BASS = ['F1', 'E1', 'Db2', 'C2', 'Db2', 'Eb2', 'C2', 'F1'];

// the struck strings, never stopping: basses and cellos on the root in eighths, violas running sixteenths
const run = (chs, bass, bar, dyn = 'f', hi = true) => [
  ...arp(bass, [0, 0, 1, 0, 0, 1, 0, 0], 'cbspic', bar, z({ every: 2, dyn, accent: true, hold: 1.5 })).map(e => ({ ...e, m: e.m + 12 * (e.m < 28 ? 1 : 0) })),
  ...arp(chs, [0, 0, 2, 0, 1, 0, 2, 1], 'vcspic', bar, z({ every: 2, dyn, accent: true, oct: 1, hold: 1.5 })),
  ...(hi ? arp(chs, [3, 2, 1, 2, 3, 2, 4, 2, 3, 2, 1, 2, 4, 3, 5, 3], 'vlaspic', bar, z({ every: 1, dyn: 'mf', oct: 1, hold: 1, acc: [1.25, 0.7, 0.85, 0.7] })) : []),
];
// the drums: a heavy, uneven pattern that drags its foot
const kit = (bar, n, lv = 1) => [
  ...drums('X..6..X.X..7.6..', 'odaiko', bar, n, z({ v: lv })),
  ...drums('....X.......X..5', 'taiko', bar, n, z({ v: lv * 0.9 })),
  ...drums('X.......X.......', 'bdrum', bar, n, z({ v: lv })),
  ...drums('....7.......7.35', 'snare', bar, n, z({ v: lv * 0.7 })),
];
// the harsh choir: each chord stabbed on one and three with a flat second ground against its root, wide fast wobble,
// cut off short
const harsh = (chs, bar, dyn) => chs.flatMap((c, i) => !c ? [] : [0, 8].flatMap(s => {
  const ns = c.split(' ').map(midi).map(m => (m < 45 ? m + 12 : m));
  return [...ns, ns[0] + 1].map((m, j) => ({ t: (bar + i) * BL + s, inst: 'gmchoir', m, len: 5, v: DYN[dyn] * (j === ns.length ? 0.7 : 1), swell: 0, o: z({ attack: 0.02, release: 0.12, vib: 45, vibRate: 7.5 }) }));
}));
// the choir with the tune, wobbling, its notes bitten off
const shout = (tune, dyn, o = {}) => seq(dyn + ' ' + tune, 'gmchoir', 0, z({ attack: 0.03, release: 0.2, vib: 38, vibRate: 7, ...o }));
const X_MIX = { cbspic: 0.42, vcspic: 0.34, vlaspic: 0.28, vln: 0.36, vla: 0.28, vc: 0.36, vctrem: 0.28, cb: 0.36, horn: 0.36, tbn: 0.36, tuba: 0.36, gmchoir: 0.36, organ: 0.2, organped: 0.3, odaiko: 0.36, taiko: 0.3, bdrum: 0.36, snare: 0.2, timp: 0.44, timproll: 0.38, gong: 0.32, crash: 0.24, cym: 0.22, gmtubes: 0.22 };

// ARCHMAGE · ACT 2 · "The Opened Book". F minor with a flat second, 4/4, 144 bpm. The blow as he opens; the drums
// and struck strings start; the tune on horns, trombones and the cellos with the harsh choir stabbing; the high
// phrase on violins with the choir shouting the tune under it; the organ alone with the tune and act 1's chant, a
// heartbeat on the timpani; then everything, the choir taking the tune.
const MAGE2 = {
  title: 'THE ARCHMAGE · ACT 2', name: 'The Opened Book', info: 'F minor, flat second · 4/4 · 144 bpm · the act 1 tune torn up: heavy drums, driving struck strings, low brass, a harsh clustered choir, an organ break', bpm: 144, barLen: BL, cls: 'boss', loop: 1, gain: 0.78,
  mix: X_MIX,
  rise: { bars: 2, build: () => rise('F2', 2, { barLen: BL }) },
  sections: [
    { name: 'OPENED', bars: 2, build: () => [
      ...impact('F2', 0, { barLen: BL }),
      ...pads(['F3 C4 F4 Ab4', 'Gb3 Db4 Gb4 Bb4'], 'gmchoir', 0, z({ dyn: 'ff', swell: 0, vib: 40, vibRate: 7, attack: 0.03 })),
      ...seq('ff F1+F2.16 | Gb1+Gb2.16', 'organped', 0, z()),
      hit('gong', 0, 1, 0, 'f', z()), hit('timproll', 1, 1, 8, 'f', z()),
    ] },
    { name: 'DRIVE', bars: 4, build: () => [
      ...run(X_CH.slice(0, 4), X_BASS.slice(0, 4), 0, 'mf', false), ...kit(0, 4, 0.85),
      ...seq('mp F1.32< | Gb1.32<', 'cb', 0, z()), ...seq('p F2+Gb2.64<', 'vctrem', 0, z({ attack: 0.3 })),
      ...harsh(['F3 C4', null, 'Gb3 Db4', null], 0, 'mf'),
    ] },
    { name: 'THEME', bars: 8, build: () => [
      ...run(X_CH, X_BASS, 0, 'f'), ...kit(0, 8),
      ...X_BASS.map((b, i) => n16('tuba', b, i, 0, BL, 'f', { oct: 1 })),
      ...seq('f ' + TA2, 'horn', 0, z({ release: 0.25 })), ...seq('f ' + TA2, 'tbn', 0, z({ oct: -1, release: 0.25, v: 0.85 })),
      ...seq('f ' + TA2, 'vc', 0, z({ vib: 14, release: 0.3 })),
      ...harsh(X_CH.map(c => c.split(' ').slice(1).join(' ')), 0, 'mf'),
      hit('crash', 0, 0, 0, 'f', z()), hit('timproll', 1, 7, 8, 'f', z()),
    ] },
    { name: 'HIGH', bars: 8, build: () => [
      ...run(XB_CH, XB_BASS, 0, 'f'), ...kit(0, 8),
      ...XB_BASS.map((b, i) => n16('tuba', b, i, 0, BL, 'f', { oct: 1 })),
      ...seq('f ' + TB, 'vln', 0, z({ oct: 1, vib: 12, release: 0.3 })), ...seq('mf ' + TB, 'vla', 0, z({ vib: 10, release: 0.3, v: 0.8 })),
      ...seq('mf ' + TA2, 'tbn', 0, z({ oct: -1, release: 0.25 })),
      ...shout(TA2, 'mf'),
      ...[0, 2, 4, 6].map(b => hit('timp', 2, b, 0, 'f', z())),
    ] },
    // the break: the organ alone with the tune, act 1's chant under it, a heartbeat on the timpani
    { name: 'BREAK', bars: 4, build: () => [
      ...seq('f ' + TA2.split('|').slice(0, 4).join('|'), 'organ', 0, z({ oct: 1, release: 0.6 })),
      ...pads(X_CH.slice(0, 4).map(c => c.split(' ').slice(1).join(' ')), 'organ', 0, z({ dyn: 'mp', swell: 0, release: 1 })),
      ...seq('mf F1.16 | Db2.16 | C2.16 | F1.16', 'organped', 0, z()),
      ...chant(['F3 C4', 'F3 Ab3', 'E3 Gb3', 'F3 C4'], 0, 'mp', { vib: 20, vibRate: 6 }),
      ...[0, 1, 2, 3].flatMap(b => [hit('timp', 1, b, 0, 'mf', z()), hit('timp', 0, b, 3, 'mp', z())]),
      ...seq('p F2+Gb2.48 F2+Gb2.16<', 'vctrem', 0, z({ attack: 0.3 })), hit('timproll', 1, 3, 0, 'f', z()),
    ] },
    { name: 'FULL', bars: 8, build: () => [
      hit('gong', 0, 0, 0, 'f', z()), hit('crash', 1, 0, 0, 'ff', z()),
      ...run(X_CH, X_BASS, 0, 'ff'), ...kit(0, 8, 1.1),
      ...X_BASS.map((b, i) => n16('tuba', b, i, 0, BL, 'ff', { oct: 1 })), ...pedal(X_BASS, 0, 'f', false),
      ...seq('ff ' + TA2, 'horn', 0, z({ release: 0.25 })), ...seq('f ' + TA2, 'tbn', 0, z({ oct: -1, release: 0.25 })),
      ...seq('f ' + TA2, 'vln', 0, z({ oct: 1, vib: 12, release: 0.3 })),
      ...shout(TA2, 'f'), ...harsh(X_CH.map(c => c.split(' ').slice(1).join(' ')), 0, 'f'),
      ...pads(X_CH.map(c => c.split(' ').slice(1).join(' ')), 'organ', 0, z({ dyn: 'mf', swell: 0, oct: 1 })),
      hit('timproll', 1, 7, 8, 'ff', z()),
    ] },
  ],
};

SONGS['boss-mage'] = MAGE;
SONGS['boss-mage-2'] = MAGE2;
})();

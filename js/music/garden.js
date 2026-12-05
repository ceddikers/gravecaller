'use strict';
// The Unswept Garden: Chiyo. See core/score.js.
(() => {
const { seq, arp, pads, drums, hit, rise, impact } = Mu;

// CHIYO · "Sheathed Spring" on real instruments (a test of the method for a boss; bosses will get made music).
// D in-scale (D Eb G A Bb), 136 bpm. Koto, shamisen, shakuhachi and taiko from Fluid R3 GM; a giant drum, bass drum,
// tenor drum, slit-drum clack, bells and gong, and the strings and horns of VSCO behind them.
const ODK = { ks: [3, 2, 0, 1] }, TKO = { ks: [3, 2, 0, 1] }, TEN = { ks: [3, 2, 0, 1] };
const SHAKU = { vib: 22, vibRate: 5, breath: 0.45, release: 0.4 };
const KOTO_A = 'mf D5.2 Eb5.2 G5.4 A5.6 G5.2 | Eb5.4 D5.4 r.2 A4.2 Bb4.4 | G5.2 A5.2 Bb5.4 A5.4 G5.2 Eb5.2 | D5.12 r.4 | D5.2 Eb5.2 G5.4 A5.6 Bb5.2 | D6.6 Bb5.2 A5.8 | G5.2 A5.2 Bb5.2 A5.2 G5.4 Eb5.4 | D5.8 A4.4 Eb5.4';
// the shamisen keeps to unisons, octaves and fifths of the in-scale (it doesn't sit under Western chords)
const SHAM_CH = ['D3 A3 D4', 'D3 A3 D4', 'G3 D4 G4', 'D3 A3 D4', 'D3 A3 D4', 'Bb2 Eb3 Bb3', 'Eb3 Bb3 Eb4', 'A2 D3 A3'];
const ROOTS = ['D', 'D', 'G', 'D', 'D', 'Bb', 'Eb', 'A'];
// a low low choir on open fifths (Sekiro's chant), never the tune
const CHOIR_LO = ['D3 A3', 'D3 A3', 'G3 D4', 'D3 A3', 'D3 A3', 'Bb2 F3', 'Eb3 Bb3', 'A2 Eb3'];
// Ma: after each four-bar phrase the music stops for half a bar but for the koto's held note and the clack of her
// sheath, and the next phrase is struck in by a layered shamisen stab, a taiko hit and a plucked bass (the draw).
const STILL = new Set(['gmsham', 'vcspic', 'cbspic', 'odaiko', 'taiko', 'shime', 'bdrum', 'tbnstac', 'vln', 'gmshaku', 'wood', 'gmchoir', 'gmoohs', 'piano']);
function ma(ev, bars) {
  const out = ev.filter(e => !(STILL.has(e.inst) && bars.some(b => e.t >= b * 16 + 8 && e.t < b * 16 + 16)));
  for (const b of bars) {
    out.push(hit('wood', 2, b, 8, 'f'));
    if ((b + 1) % 8) out.push(
      ...seq('f D3+A3+D4.2', 'gmsham', b + 1, { release: 0.3 }), ...seq('mp D3+D4.2', 'gmsham', b + 1, { release: 0.3 }),
      hit('taiko', 1, b + 1, 0, 'f'), ...seq('f D2.4', 'vcpizz', b + 1, {}), ...seq('f D1+D2.4', 'piano', b + 1, { release: 1.5 }),
    );
  }
  return out;
}
function chiyoA(hard) {
  const ev = [
    ...seq(KOTO_A, 'gmkoto', 0, { v: hard ? 1.1 : 1 }),
    ...seq(KOTO_A, 'gmkoto', 0, { oct: -1, v: 0.45 }),
    ...arp(SHAM_CH, [0, 0, 1, 2, 3, 2, 1, 0], 'gmsham', 0, { every: 2, dyn: hard ? 'mf' : 'mp', acc: [1.25, 0.8, 1, 0.85, 1.15, 0.8, 1, 0.9], release: 0.3 }),
    ...arp(ROOTS.map(r => r + (r === 'Bb' || r === 'A' || r === 'G' ? '2' : '3')), [0], 'vcspic', 0, { every: 2, dyn: 'mp', acc: [1.3, 0.7, 0.9, 0.7, 1.15, 0.7, 0.9, 0.75] }),
    ...arp(ROOTS.map(r => r + (r === 'Eb' || r === 'D' ? '2' : '1')), [0], 'cbspic', 0, { every: 4, dyn: 'mf', acc: [1.2, 0.85, 1, 0.85] }),
    ...drums('X.....x.X.....x.|X.....x.X...x.x.', 'odaiko', 0, 8, ODK),
    ...drums('....6..4....6.4.', 'taiko', 0, 8, { ...TKO, v: 0.8 }),
    ...drums(hard ? 'x.4.x.4.x.4.x4x4' : 'x...4...x...4...', 'shime', 0, 8, TEN),
    ...drums('X...............|................', 'bdrum', 0, 8, { ks: [1, 0] }),
  ];
  if (hard) ev.push(
    hit('crash', 0, 0, 0, 'f'),
    ...seq('mp D4.2 Eb4.2 G4.4 A4.6 G4.2 | Eb4.4 D4.4 r.2 A3.2 Bb3.4 | G4.2 A4.2 Bb4.4 A4.4 G4.2 Eb4.2 | D4.16 | D4.2 Eb4.2 G4.4 A4.6 Bb4.2 | D5.6 Bb4.2 A4.8 | G4.2 A4.2 Bb4.2 A4.2 G4.4 Eb4.4 | D4.16>', 'gmshaku', 0, SHAKU),
    ...seq(KOTO_A, 'vln', 0, { oct: -1, v: 0.75, attack: 0.05, vib: 14 }),
    ...pads(CHOIR_LO, 'gmchoir', 0, { dyn: 'p' }),
    ...arp(ROOTS.map(r => r + '3'), [0, -1, -1, 0, -1, -1, 0, -1], 'tbnstac', 0, { every: 2, dyn: 'mf' }),
  );
  return ma(ev, [3, 7]);
}
const CHIYO = {
  title: 'CHIYO', name: 'Sheathed Spring', info: 'D in-scale · 136 bpm · koto, shamisen, shakuhachi, solo violin, men\'s choir, piano, taiko, giant drum, bells, gong, strings, horns, trombones', bpm: 136, barLen: 16, cls: 'chiyo', loop: 1, gain: 0.8,
  mix: { gmchoir: 0.26, gmoohs: 0.2, piano: 0.4, vcpizz: 0.4, gmkoto: 0.25, gmsham: 0.28, gmshaku: 0.3, gmtaiko: 0.3, vcspic: 0.3, cbspic: 0.45, odaiko: 0.24, taiko: 0.22, shime: 0.2, bdrum: 0.3, wood: 0.2, rin: 0.35, gong: 0.35, crash: 0.22, vln: 0.3, vla: 0.28, vc: 0.42, cb: 0.55, horn: 0.32, tbnstac: 0.3 },
  sections: [
    { name: 'INTRO', bars: 4, build: () => [
      ...seq('mp A4.6/ Bb4.2 A4.8_ | G4.4 Eb4.4 D4.8> | r.4 D5.6/ Eb5.2 D5.4 | A4.12> r.4', 'gmshaku', 0, SHAKU),
      ...seq('pp D2.64<', 'cb', 0, { attack: 2 }), ...seq('pp D3+A3.64<', 'vc', 0, { attack: 2 }),
      hit('gong', 0, 0, 0, 'p'), hit('rin', 3, 2, 8, 'p'),
      ...drums('X...............|................|........4.......|............X.X.', 'wood', 0, 4, { ks: [3, 2] }),
      ...drums('................|................|................|1.2.3.4.5678899X', 'taiko', 0, 4, TKO),
      ...drums('................|................|................|............x.X.', 'odaiko', 0, 4, ODK),
    ] },
    { name: 'A · KOTO', bars: 8, build: () => chiyoA(false) },
    { name: 'B · SHAKUHACHI', bars: 8, build: () => [
      hit('crash', 0, 0, 0, 'mf'), hit('gong', 1, 4, 0, 'mp'),
      ...seq('mf A5.8/ Bb5.4 A5.4 | G5.6 Eb5.2 D5.8_ | Eb5.4/ G5.4 A5.4 Bb5.4 | A5.16> | f D6.8/ Eb6.4 D6.4 | Bb5.6 A5.2 G5.8 | A5.4 Bb5.4 A5.4 G5.2 Eb5.2 | D5.12> r.4', 'gmshaku', 0, SHAKU),
      ...pads(['D4 A4', 'Eb4 Bb4', 'G4 D5', 'A4 D5', 'D4 A4', 'Bb3 G4', 'Eb4 G4', 'D4 A4'], 'vln', 0, { dyn: 'mp' }),
      ...pads(['A3', 'G3', 'Bb3', 'Eb4', 'A3', 'D4', 'Bb3', 'A3'], 'vla', 0, { dyn: 'mp' }),
      ...pads(['D3', 'Eb3', 'G2', 'A2', 'D3', 'Bb2', 'Eb3', 'D3'], 'vc', 0, { dyn: 'mp' }),
      ...pads(['D2', 'Eb2', 'G1', 'A1', 'D2', 'Bb1', 'Eb2', 'D2'], 'cb', 0, { dyn: 'mp' }),
      ...pads(['D3 A3', 'Eb3 Bb3', 'G2 D3', 'A2 Eb3', 'D3 A3', 'Bb2 G3', 'Eb3 G3', 'D3 A3'], 'horn', 0, { dyn: 'p' }),
      ...pads(['D3 A3', 'Eb3 Bb3', 'G3 D4', 'A2 Eb3', 'D3 A3', 'Bb2 G3', 'Eb3 G3', 'D3 A3'], 'gmchoir', 0, { dyn: 'mp' }),
      ...arp(['D4 A4 D5 Eb5', 'Eb4 Bb4 Eb5 G5', 'G4 D5 G5 A5', 'A4 Eb5 A5 Bb5', 'D4 A4 D5 Eb5', 'Bb3 G4 Bb4 D5', 'Eb4 A4 Eb5 G5', 'D4 A4 D5 A5'], [0, 1, 2, 3, 2, 1, 2, 1], 'gmkoto', 0, { every: 2, dyn: 'mp' }),
      ...drums('X.....x.X.....x.|X.....x.X...x.x.', 'odaiko', 0, 8, ODK),
      ...drums('....x.......x.x.', 'taiko', 0, 8, TKO),
      ...drums('x.x.x.x.x.x.x.x.', 'shime', 0, 8, { ...TEN, v: 0.8 }),
      ...drums('................|............X...', 'wood', 0, 8, { ks: [3, 2] }),
    ] },
    { name: 'A · HARDER', bars: 8, build: () => chiyoA(true) },
    { name: 'BREAK', bars: 4, build: () => [
      ...drums('X...............', 'wood', 0, 1, { ks: [3, 2] }), hit('rin', 1, 0, 2, 'mp'),
      ...seq('pp D2+A2.48 r.16', 'cb', 0, {}),
      ...seq('r.16 mp A4.10/ G4.6_', 'gmshaku', 0, SHAKU),
      // a lone piano: the hunter's call, under her
      ...seq('r.48 p D5.4 A4.4 Bb4.4 A4.4', 'piano', 0, { release: 2 }),
      ...seq('r.16 pp D4+A4.32>', 'gmoohs', 0, { attack: 1.5 }),
      ...seq('r.32 mf D6.0.5 A5.0.5 G5.0.5 Eb5.0.5 D5.0.5 A4.0.5 G4.0.5 Eb4.0.5 D4.8 r.4', 'gmkoto', 0, {}),
      ...drums('................|................|................|1122334455667789', 'taiko', 0, 4, TKO),
      ...drums('................|................|........4...5...|6...7...8.8.9.9X', 'odaiko', 0, 4, ODK),
      hit('bdrum', 3, 3, 0, 'mf'),
    ] },
  ],
};

SONGS['boss-chiyo'] = CHIYO;

// CHIYO · PHASE 2. The same tunes made dire: half a step up (E-flat), 148 bpm, the shamisen and cellos running in
// sixteenths, cellos trembling a half step apart, the koto and shakuhachi in octaves, trombone stabs, and the drums
// doubled. The rise: three bars that build from the clack of her sheath, faster and faster, under the shakuhachi
// crying the motif higher each bar, into a gong, a crash and the whole orchestra on E-flat.
const UP = 1, OST = [1.3, 0.65, 0.8, 1.2, 0.65, 0.8, 1.15, 0.7, 1.25, 0.65, 0.8, 1.2, 0.65, 0.8, 1.1, 0.75];
const KOTO_B = 'mf A5.8/ Bb5.4 A5.4 | G5.6 Eb5.2 D5.8_ | Eb5.4/ G5.4 A5.4 Bb5.4 | A5.16> | f D6.8/ Eb6.4 D6.4 | Bb5.6 A5.2 G5.8 | A5.4 Bb5.4 A5.4 G5.2 Eb5.2 | D5.12> r.4';
function chiyo2A(brass) {
  const T = { tr: UP };
  const ev = [
    hit('crash', 1, 0, 0, 'f'), hit('crash', 0, 4, 0, 'f'),
    ...seq(KOTO_A, 'gmkoto', 0, { ...T, v: 1.15 }),
    ...seq(KOTO_A, 'gmshaku', 0, { ...SHAKU, ...T, oct: -1, v: 0.85 }),
    ...arp(SHAM_CH, [0, 1, 2, 3, 2, 1, 0, 1, 0, 1, 2, 3, 2, 3, 2, 1], 'gmsham', 0, { ...T, every: 1, dyn: 'mf', acc: OST, release: 0.25 }),
    ...arp(ROOTS.map(r => r === 'D' || r === 'Eb' ? `${r}2 ${r}3` : `${r}2 ${r}3`), [0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 1, 0], 'vcspic', 0, { ...T, every: 1, dyn: 'mf', acc: OST, hold: 1.5 }),
    ...arp(ROOTS.map(r => r + (r === 'Eb' || r === 'D' ? '2' : '1')), [0], 'cbspic', 0, { ...T, every: 2, dyn: 'f', acc: [1.3, 0.8, 0.9, 1.2, 0.8, 0.9, 1.1, 0.85] }),
    ...pads(['D3 Eb3', 'G2 A2', 'D3 Eb3', 'A2 Bb2'], 'vctrem', 0, { ...T, per: 2, dyn: 'mp' }),
    ...arp(ROOTS.map(r => r + '3'), [0, -1, -1, 0, -1, -1, 0, -1], 'tbnstac', 0, { ...T, every: 2, dyn: 'f' }),
    ...drums('X.x.X.x.X.x.X.xx', 'odaiko', 0, 8),
    ...drums('....X..x....X.x.', 'taiko', 0, 8),
    ...drums('x4x4x4x4x4x4x4x4', 'shime', 0, 8),
    ...drums('X.......X.......', 'bdrum', 0, 8),
    ...drums('................|................|................|............X...', 'wood', 0, 8),
    ...pads(CHOIR_LO.map(c => c + ' ' + c.split(' ')[0].replace(/\d/, d => +d + 1)), 'gmchoir', 0, { ...T, dyn: 'mf' }),
    ...seq('f D4.8 r.56 D4.8 r.56', 'gmtubes', 0, { ...T, release: 3 }),
    ...arp(ROOTS.map(r => r + (r === 'Eb' || r === 'D' ? '2' : '1') + ' ' + r + (r === 'Eb' || r === 'D' ? '3' : '2')), [0, -1, -1, -1, -1, -1, 1, -1], 'piano', 0, { ...T, every: 2, dyn: 'f', hold: 3 }),
  ];
  // the second time, horns and trombones carry the koto's tune in octaves, and a high voice keens over them
  if (brass) ev.push(...seq(KOTO_A, 'tbn', 0, { ...T, oct: -2, v: 0.9, release: 0.2 }), ...seq(KOTO_A, 'tpt', 0, { ...T, oct: -1, v: 0.8, release: 0.2 }), ...seq(KOTO_A, 'gmoohs', 0, { ...T, v: 0.6, attack: 0.08 }));
  return ev;
}
const CHIYO2 = {
  title: 'CHIYO · PHASE 2', name: 'Unsheathed', info: 'E-flat in-scale · 148 bpm · koto and shakuhachi in octaves, shamisen and cellos in sixteenths, full choir, high violins, piano, tubular bells, trombones, horns, trumpets, giant drum, taiko', bpm: 148, barLen: 16, loop: 1, gain: 0.74,
  mix: { gmchoir: 0.28, gmoohs: 0.2, gmtubes: 0.24, piano: 0.34, gmkoto: 0.27, gmsham: 0.24, gmshaku: 0.3, vcspic: 0.26, cbspic: 0.45, vctrem: 0.32, tbnstac: 0.32, horn: 0.42, tpt: 0.26, odaiko: 0.24, taiko: 0.22, shime: 0.18, bdrum: 0.3, wood: 0.22, crash: 0.22, gong: 0.35, timp: 0.45, timproll: 0.38, tuba: 0.4, tbn: 0.42, cb: 0.45, vc: 0.38, vln: 0.28, vla: 0.26, vlaspic: 0.26, vlnspic: 0.26, snare: 0.2, cym: 0.28 },
  // the rise: her sheath clacking faster and faster, the shakuhachi crying higher each bar, the orchestra swelling
  rise: { bars: 3, build: () => [
    ...rise('Eb2', 3),
    ...drums('X.......X.......|X...X...X...X...|X.X.X.X.XXXXXXXX', 'wood', 0, 3),
    ...seq('mf A5.4/ Bb5.4 A5.8_ | f A5.4/ Bb5.4 D6.8 | ff D6.16<', 'gmshaku', 0, { ...SHAKU, tr: UP }),
    ...seq('r.32 ' + Array(16).fill('D6.0.5 A5.0.5').join(' '), 'gmkoto', 0, { tr: UP, dyn: 'mf' }),
    ...seq('pp D3+A3.16< p D3+A3+D4.16< f D3+A3+D4+A4.16<', 'gmchoir', 0, { tr: UP, attack: 0.5 }),
  ] },
  sections: [
    { name: 'IMPACT', bars: 1, build: () => [
      ...impact('Eb2', 0),
      ...seq('ff D3+A3+D4+A4.16>', 'gmchoir', 0, { tr: UP, release: 1.5 }), ...seq('f D4+D5.16', 'gmtubes', 0, { tr: UP, release: 3 }),
      ...seq('f D4.0.5 Eb4.0.5 G4.0.5 A4.0.5 Bb4.0.5 D5.0.5 Eb5.0.5 G5.0.5 A5.0.5 Bb5.0.5 D6.0.5 r.10.5', 'gmkoto', 0, { tr: UP }),
      ...arp(['D3 A3 D4 Eb4'], [0, 1, 2, 3, 2, 1, 0, 1], 'gmsham', 0, { tr: UP, every: 1, dyn: 'f', acc: OST }).filter(e => e.t >= 8),
    ] },
    { name: 'A · DIRE', bars: 8, build: () => chiyo2A(false) },
    { name: 'B · DIRE', bars: 8, build: () => [
      hit('crash', 1, 0, 0, 'f'), hit('gong', 0, 4, 0, 'f'),
      ...seq(KOTO_B, 'gmshaku', 0, { ...SHAKU, tr: UP, v: 1.1 }),
      ...seq(KOTO_B, 'tpt', 0, { tr: UP, oct: -1, v: 0.75, release: 0.3 }),
      ...seq(KOTO_B, 'vln', 0, { tr: UP, v: 0.85, attack: 0.05, vib: 16 }),
      ...pads(['D3 A3 D4', 'Eb3 Bb3 Eb4', 'G3 D4 G4', 'A2 Eb3 A3', 'D3 A3 D4', 'Bb2 G3 Bb3', 'Eb3 G3 Eb4', 'D3 A3 D4'], 'gmchoir', 0, { tr: UP, dyn: 'f' }),
      ...pads(['D3 A3', 'Eb3 Bb3', 'G2 D3', 'A2 Eb3', 'D3 A3', 'Bb2 G3', 'Eb3 G3', 'D3 A3'], 'horn', 0, { tr: UP, dyn: 'mf' }),
      ...pads(['D2', 'Eb2', 'G1', 'A1', 'D2', 'Bb1', 'Eb2', 'D2'], 'cb', 0, { tr: UP, dyn: 'f' }),
      ...pads(['D3 Eb3', 'D3 Eb3', 'G2 A2', 'A2 Bb2', 'D3 Eb3', 'Bb2 A2', 'Eb3 D3', 'D3 Eb3'], 'vctrem', 0, { tr: UP, dyn: 'mp' }),
      ...arp(['D4 A4 D5 Eb5', 'Eb4 Bb4 Eb5 G5', 'G4 D5 G5 A5', 'A4 Eb5 A5 Bb5', 'D4 A4 D5 Eb5', 'Bb3 G4 Bb4 D5', 'Eb4 A4 Eb5 G5', 'D4 A4 D5 A5'], [0, 1, 2, 3, 2, 1, 2, 1], 'gmkoto', 0, { tr: UP, every: 1, dyn: 'mp' }),
      ...drums('X.....x.X.....x.|X.....x.X...x.x.', 'odaiko', 0, 8),
      ...drums('X.......X.......', 'timp', 0, 8),
      ...drums('x.x.x.x.x.x.x.x.', 'shime', 0, 8),
      ...drums('....X.......X...', 'taiko', 0, 8),
    ] },
    { name: 'SHATTER', bars: 4, build: () => [
      ...seq('f D5.2 Eb5.2 G5.4 D5.2 Eb5.2 G5.4 | G5.2 A5.2 Bb5.4 G5.2 A5.2 Bb5.4 | A5.2 Bb5.2 D6.4 A5.2 Bb5.2 D6.4 | ff D6.4 Eb6.4 D6.8<', 'gmkoto', 0, { tr: UP }),
      ...seq('f D5.2 Eb5.2 G5.4 D5.2 Eb5.2 G5.4 | G5.2 A5.2 Bb5.4 G5.2 A5.2 Bb5.4 | A5.2 Bb5.2 D6.4 A5.2 Bb5.2 D6.4 | ff D6.4 Eb6.4 D6.8', 'vlnspic', 0, { tr: UP, v: 0.9 }),
      ...seq('mp D2+D3.32< ff D2+D3.32<', 'tuba', 0, { tr: UP }), ...seq('mp D3+A3.32< ff D3+A3.32<', 'tbn', 0, { tr: UP }),
      hit('timproll', 0, 1, 0, 'mf'),
      ...seq('mp D3+A3.32< ff D3+A3+D4+A4.32<', 'gmchoir', 0, { tr: UP }),
      ...drums('X...X...X...X...|X...X...X.X.X.X.|X.X.X.X.X.X.X.X.|XXXXXXXXXXXXXXXX', 'odaiko', 0, 4),
      ...drums('................|................|................|1122334455667789', 'snare', 0, 4),
    ] },
    { name: 'A · BRASS', bars: 8, build: () => chiyo2A(true) },
  ],
};
CHIYO.p2 = 'boss-chiyo-2';
CHIYO.title = 'CHIYO';
SONGS['boss-chiyo-2'] = CHIYO2;

// THE UNSWEPT GARDEN · "Petal Raid". The garden's floors: a fight theme in A in-scale (A Bb D E F), 154 bpm. The
// shamisen and cellos hammer sixteenths in threes, the koto states a short falling motif that the shakuhachi then
// cries over horns, a half-time passage of clacks and heartbeat drums, and the motif back with trumpets.
const G_ROOTS = ['A', 'A', 'Bb', 'A', 'D', 'D', 'Bb', 'E'];
const G_CH = { A: 'A2 E3 A3 Bb3', Bb: 'Bb2 F3 Bb3 A3', D: 'D3 A3 D4 E4', E: 'E3 Bb3 E4 F4' };
const G_MOTIF = 'A5.4^ Bb5.2 A5.2 F5.4 E5.4 | D5.8 E5.4 F5.4 | E5.4^ F5.2 E5.2 D5.4 Bb4.4 | A4.12 r.4 | A5.4^ Bb5.2 A5.2 F5.4 E5.4 | D5.8 F5.4 A5.4 | Bb5.4 A5.4 F5.4 E5.4 | E5.16';
function gardenRaid(hot) {
  const ev = [
    hit('crash', hot ? 1 : 0, 0, 0, 'f'),
    ...seq('f ' + G_MOTIF, 'gmkoto', 0, { v: hot ? 1.1 : 1 }),
    ...arp(G_ROOTS.map(r => G_CH[r]), [0, 0, 2, 0, 0, 3, 0, 1, 0, 0, 2, 0, 0, 3, 2, 1], 'gmsham', 0, { every: 1, dyn: 'mf', acc: OST, release: 0.2 }),
    ...arp(G_ROOTS.map(r => `${r}2 ${r}3`), [0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 1, 1], 'vcspic', 0, { every: 1, dyn: 'mf', acc: OST, hold: 1.5 }),
    ...arp(G_ROOTS.map(r => r + (r === 'D' || r === 'E' ? '2' : '1')), [0], 'cbspic', 0, { every: 2, dyn: 'f', acc: [1.3, 0.8, 0.9, 1.2, 0.8, 0.9, 1.1, 0.8] }),
    ...arp(G_ROOTS.map(r => `${r}3`), [0, -1, -1, 0, -1, -1, 0, -1], 'hornstac', 0, { every: 2, dyn: 'f' }),
    ...drums('X..x..x.X.x...x.|X..x..x.X.x.x.xx', 'odaiko', 0, 8),
    ...drums('....X.......X...', 'taiko', 0, 8),
    ...drums(hot ? 'x4x4x4x4x4x4x4x4' : 'x.4.x.4.x.4.x.4.', 'shime', 0, 8),
    // no steady kick: the bass drum and a low piano octave strike the phrase downbeats only
    ...drums('X...............|................|................|................', 'bdrum', 0, 8),
    ...arp(G_ROOTS.map(r => r + (r === 'D' || r === 'E' ? '1 ' : '1 ') + r + '2'), [0, -1, -1, -1, -1, -1, 1, -1], 'piano', 0, { every: 2, dyn: 'f', hold: 3 }),
  ];
  if (hot) ev.push(
    ...seq('f ' + G_MOTIF, 'tpt', 0, { oct: -1, v: 0.8, release: 0.2 }),
    ...seq('mf ' + G_MOTIF, 'vln', 0, { v: 0.8, attack: 0.04, vib: 14 }),
    ...pads(['A2 E3', 'A2 E3', 'Bb2 F3', 'A2 E3', 'D3 A3', 'D3 A3', 'Bb2 F3', 'E3 Bb3'], 'gmchoir', 0, { dyn: 'mp' }),
  );
  return ev;
}
const GARDEN = {
  title: 'THE UNSWEPT GARDEN', name: 'Petal Raid', info: 'A in-scale · 154 bpm · plays when enemies close in · koto, shamisen and cellos in sixteenths, shakuhachi, violins, low choir, piano, horns, trumpets, giant drum, taiko', bpm: 154, barLen: 16, loop: 1, gain: 0.74, in: 1.5, out: 4,
  mix: { gmchoir: 0.26, piano: 0.34, gmtubes: 0.22, gmkoto: 0.27, gmsham: 0.24, gmshaku: 0.32, snare: 0.2, vcspic: 0.26, cbspic: 0.48, hornstac: 0.3, horn: 0.45, tbn: 0.42, tpt: 0.26, vln: 0.26, vctrem: 0.3, odaiko: 0.22, taiko: 0.22, shime: 0.18, bdrum: 0.3, wood: 0.22, crash: 0.22, gong: 0.32, cb: 0.45 },
  sections: [
    { name: 'INTRO', bars: 2, build: () => [
      ...seq('mp A2+E3.32<', 'vctrem', 0, { attack: 0.3 }),
      ...arp(['A3 E4 A4 Bb4', 'A3 E4 A4 Bb4'], [3, 2, 1, 0], 'gmsham', 0, { every: 1, dyn: 'mp', acc: [0.6, 0.7, 0.8, 0.9, 1, 1.05, 1.1, 1.15, 1.2, 1.25, 1.3, 1.3, 1.3, 1.3, 1.3, 1.3] }),
      ...drums('X.......X.......|X...X...X.X.XXXX', 'odaiko', 0, 2),
      ...drums('X...............|............X.X.', 'wood', 0, 2),
    ] },
    { name: 'RAID', bars: 8, build: () => gardenRaid(false) },
    { name: 'CRY', bars: 8, build: () => [
      hit('gong', 0, 0, 0, 'mf'),
      ...seq('f D6.8/ E6.4 F6.4 | E6.8 D6.4 Bb5.4 | A5.8/ Bb5.4 D6.4 | E6.16> | f F6.8/ E6.4 D6.4 | E6.8 Bb5.4 A5.4 | F5.4 E5.4 D5.4 E5.4 | A5.16>', 'gmshaku', 0, SHAKU),
      ...pads(['D3 A3', 'D3 Bb3', 'A2 E3', 'A2 E3', 'D3 A3', 'Bb2 F3', 'Bb2 F3', 'A2 E3'], 'horn', 0, { dyn: 'mf' }),
      ...pads(['D2', 'D2', 'A1', 'A1', 'D2', 'Bb1', 'Bb1', 'A1'], 'tbn', 0, { dyn: 'mf' }).map(e => ({ ...e, m: e.m + 12 })),
      ...pads(['D3 A3', 'D3 Bb3', 'A2 E3', 'A2 E3', 'D3 A3', 'Bb2 F3', 'Bb2 F3', 'A2 E3'], 'gmchoir', 0, { dyn: 'mf' }),
      ...seq('mf D5.8/ E5.4 F5.4 | E5.8 D5.4 Bb4.4 | A4.8/ Bb4.4 D5.4 | E5.16> | F5.8/ E5.4 D5.4 | E5.8 Bb4.4 A4.4 | F4.4 E4.4 D4.4 E4.4 | A4.16>', 'vln', 0, { attack: 0.06, vib: 14, v: 0.8 }),
      ...seq('f A4.8 r.56 A4.8 r.56', 'gmtubes', 0, { release: 3 }),
      ...arp(['D3 A3 D4 E4', 'D3 A3 D4 E4', 'A2 E3 A3 Bb3', 'A2 E3 A3 Bb3', 'D3 A3 D4 E4', 'Bb2 F3 Bb3 A3', 'Bb2 F3 Bb3 A3', 'A2 E3 A3 Bb3'], [0, 1, 2, 3, 2, 1, 2, 1], 'gmsham', 0, { every: 2, dyn: 'mf' }),
      ...arp(['D3', 'D3', 'A2', 'A2', 'D3', 'Bb2', 'Bb2', 'A2'], [0, 0, 1, 0], 'vcspic', 0, { every: 2, dyn: 'mf', acc: [1.3, 0.7, 0.9, 0.7, 1.15, 0.7, 0.9, 0.75] }),
      ...drums('X.....x.X.....x.|X.....x.X...x.x.', 'odaiko', 0, 8),
      ...drums('x.x.x.x.x.x.x.x.', 'shime', 0, 8),
      ...drums('....X.......X...', 'taiko', 0, 8),
    ] },
    { name: 'STILL', bars: 4, build: () => [
      ...seq('mp A1.32< Bb1.32<', 'cb', 0, { attack: 0.5 }),
      ...seq('p r.4 A5.4 Bb5.4 A5.4 | F5.8 E5.8 | r.4 A5.4 Bb5.4 D6.4 | E6.16<', 'gmkoto', 0, {}),
      ...seq('p r.4 A4.4 Bb4.4 A4.4 | F4.8 E4.8 | r.16 | r.16', 'piano', 0, { release: 2 }),
      ...drums('X.......x.......|X.......x.......|X.......x.......|X...x...X.x.XXXX', 'odaiko', 0, 4),
      ...drums('X...............|............X...|X...............|X...X...X.X.X.X.', 'wood', 0, 4),
      ...drums('................|................|................|1122334455667789', 'snare', 0, 4),
    ] },
    { name: 'RAID · TRUMPETS', bars: 8, build: () => gardenRaid(true) },
  ],
};
SONGS['gate-garden'] = GARDEN;

// THE UNSWEPT GARDEN · exploring ("Fallen Petals"). The same in-scale, 60 bpm, pp to mp. A low drone on A, the wind,
// a far bell, the raid's falling motif in pieces on the koto, then a solo violin and a lone piano; a soft choir
// swell now and then; long stretches of nothing. When enemies close in, Petal Raid swells in over it.
const GARDEN_HUSH = {
  title: 'THE UNSWEPT GARDEN · exploring', name: 'Fallen Petals', info: 'A in-scale · 60 bpm · drone, koto, solo violin, piano, shakuhachi, soft choir, far bells', bpm: 60, barLen: 16, loop: 1, amb: 'cave', in: 3, out: 3,
  mix: { cb: 0.36, vctrem: 0.2, gmkoto: 0.28, vln: 0.32, piano: 0.36, gmshaku: 0.28, gmoohs: 0.18, rin: 0.26, gmtubes: 0.16, timp: 0.3 },
  sections: [
    { name: 'DRONE', bars: 6, build: () => [
      ...seq('pp A1.96', 'cb', 0, { attack: 3, release: 3 }),
      ...seq('r.16 ppp A2+E3.48< pp A2+E3.32>', 'vctrem', 0, { attack: 3 }),
      hit('rin', 3, 2, 0, 'pp'), ...seq('r.72 pp E5.8 r.16', 'gmtubes', 0, { release: 5 }),
    ] },
    { name: 'PETALS', bars: 6, build: () => [
      ...seq('pp A1.96', 'cb', 0, { attack: 2, release: 3 }),
      ...seq('p A5.4 Bb5.2 A5.2 F5.8 | r.16 | r.8 E5.4 D5.4 | r.16 | r.16 | A4.12 r.4', 'gmkoto', 0, { release: 2.5 }),
      ...seq('r.32 ppp A3+E4.16< pp A3+E4.16>', 'gmoohs', 0, { attack: 2, release: 3 }),
    ] },
    { name: 'NOTHING', bars: 4, build: () => [
      ...seq('ppp A1.64>', 'cb', 0, { attack: 2, release: 3 }),
      hit('timp', 4, 2, 0, 'pp'),
    ] },
    { name: 'VIOLIN', bars: 6, build: () => [
      ...seq('pp A1.48 Bb1.48', 'cb', 0, { attack: 2, release: 3 }),
      ...seq('p D5.8/ E5.4 F5.4 | E5.16> | r.16 | r.8 A4.4 Bb4.4 | D5.16> | r.16', 'vln', 0, { attack: 0.3, vib: 12, release: 1.5 }),
      ...seq('r.16 | r.16 | r.16 | pp E4.4 F4.4 E4.8 | r.16 | r.16', 'piano', 0, { release: 3 }),
      ...seq('r.80 p A4.10/ Bb4.6_', 'gmshaku', 0, { ...SHAKU, breath: 0.6 }),
      hit('rin', 2, 4, 0, 'pp'),
    ] },
    { name: 'STILL', bars: 2, build: () => [
      ...seq('ppp A2+E3.32>', 'vctrem', 0, { attack: 1.5 }),
    ] },
  ],
};
SONGS['gate-garden-hush'] = GARDEN_HUSH;
})();

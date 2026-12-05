'use strict';
// The title screen and the opening scene, in the FromSoftware manner (docs/plan/13-score.md, "The FromSoftware
// rework"). Both use the hunter's call: D A B-flat A (the root, the fifth, the minor sixth, the fifth). See core/score.js.
(() => {
const { midi, seq, arp, pads, drums, hit } = Mu;

// Chords per half bar (barLen 8, bar * 2): [bass, middle voicing]. The bass falls and climbs by step.
const TCH = {
  'Dm': ['D2', 'F3 A3 D4'], 'Gm/Bb': ['Bb1', 'G3 Bb3 D4'], 'Gm': ['G1', 'G3 Bb3 D4'], 'A': ['A1', 'E3 A3 C#4'],
  'Dm/F': ['F1', 'F3 A3 D4'], 'C7/E': ['E1', 'E3 G3 Bb3 C4'], 'Eb/G': ['G1', 'G3 Bb3 Eb4'], 'A7': ['A1', 'G3 C#4 E4'],
};
const H8 = { barLen: 8 };
// the call harmonised: i, iv over B-flat, iv, V; i over F, C7 over E, the Neapolitan (E-flat over G) and V7, i
const CALL_H = ['Dm', 'Dm', 'Gm/Bb', 'Gm/Bb', 'Gm', 'Gm', 'A', 'A', 'Dm/F', 'Dm/F', 'C7/E', 'C7/E', 'Eb/G', 'A7', 'Dm', 'Dm'];
const CALL_V = 'D5.8 A5.8 | Bb5.12 A5.4 | G5.8 F5.4 E5.4 | E5.12 r.4 | D5.8 A5.8 | C6.12 Bb5.4 | Bb5.6 A5.2 G5.4 E5.4 | D5.16';
const mids = hs => hs.map(n => TCH[n][1]);
const block = (hs, inst, bar, o = {}) => pads(mids(hs), inst, bar * 2, { ...H8, swell: 0, ...o });
const lows = (hs, inst, bar, o = {}) => pads(hs.map(n => TCH[n][0]), inst, bar * 2, { ...H8, swell: 0, ...o });
const harp = (hs, bar, o = {}) => arp(mids(hs), [0, 1, 2, 3], 'harp', bar * 2, { ...H8, every: 2, dyn: 'p', ...o });
const VOICE = { vib: 20, vibRate: 5.2, release: 0.8, attack: 0.1 };

// TITLE · "The Hunter's Call". D minor, 4/4, 63 bpm, about 2:25 a loop. A lone soprano "ooh" over an organ pedal, a
// solo cello joining under her; the violins state the hunter's call over strings and harp; a lone high piano line;
// the call again with the choir's "oohs" and a soft horn and trombone chorale; the climax with trumpets and violins
// on the call, the full choir, timpani rolls and tubular bells tolling; then the lone voice again, ending on the
// minor iv chord over the D pedal (iv 6/4), not a clean cadence, before it starts over.
const TITLE = {
  title: 'TITLE', name: "The Hunter's Call", info: 'D minor · 4/4 · 63 bpm · soprano, organ pedal, solo cello, violins, strings, harp, piano, choir, horns, trombones, trumpets, tubular bells, timpani', bpm: 63, barLen: 16, loop: 0,
  mix: { gmoohs: 0.32, gmchoir: 0.3, organ: 0.14, organped: 0.26, vc: 0.4, vln: 0.36, vla: 0.28, cb: 0.42, harp: 0.34, piano: 0.45, horn: 0.34, tbn: 0.34, tuba: 0.34, tpt: 0.28,
    gmtubes: 0.3, timp: 0.42, timproll: 0.36, gong: 0.3, crash: 0.2, cym: 0.28, bdrum: 0.24 },
  sections: [
    { name: 'LONE VOICE', bars: 6, build: () => [
      ...seq('pp D2.96', 'organped', 0, { attack: 2 }), ...seq('pp D3+A3.96', 'organ', 0, { attack: 2 }),
      ...seq('mp F4.6 E4.2 D4.8 | A4.12 G4.4 | F4.4 G4.4 A4.4 Bb4.4 | A4.16 | D5.6 C#5.2 Bb4.8 | A4.16>', 'gmoohs', 0, VOICE),
      ...seq('r.16 | r.16 | r.16 | p D3.16 | Bb2.16 | A2.16>', 'vc', 0, { vib: 12, release: 0.8 }),
    ] },
    { name: 'THE CALL', bars: 8, build: () => [
      ...seq('mp ' + CALL_V, 'vln', 0, { vib: 16, release: 0.6 }),
      ...block(CALL_H, 'vla', 0, { dyn: 'p' }), ...lows(CALL_H, 'cb', 0, { dyn: 'p' }), ...lows(CALL_H, 'vc', 0, { dyn: 'p', oct: 1 }),
      ...harp(CALL_H, 0),
    ] },
    { name: 'PIANO', bars: 4, build: () => [
      ...seq('p r.8 A5.4 D6.4 | C#6.12 A5.4 | Bb5.8 A5.4 G5.4 | A5.16>', 'piano', 0, { release: 2.5 }),
      ...seq('pp D3+A3.16 | E3+A3.16 | G2+D3.16 | A2+E3.16', 'piano', 0, { release: 2.5 }),
      ...seq('pp D2.32 G1.16 A1.16', 'cb', 0, {}),
    ] },
    { name: 'THE CALL, CHOIR', bars: 8, build: () => [
      hit('gong', 1, 0, 0, 'p'),
      ...seq('mf ' + CALL_V, 'vln', 0, { vib: 16, release: 0.6 }), ...seq('mp ' + CALL_V, 'vc', 0, { oct: -2, release: 0.6 }),
      ...block(CALL_H, 'gmoohs', 0, { dyn: 'mp' }),
      ...block(CALL_H, 'horn', 0, { dyn: 'p' }), ...block(CALL_H, 'tbn', 0, { dyn: 'p', oct: -1 }),
      ...lows(CALL_H, 'cb', 0, { dyn: 'mp' }), ...harp(CALL_H, 0, { dyn: 'mp' }),
      hit('timproll', 0, 7, 0, 'p'),
    ] },
    { name: 'CLIMAX', bars: 8, build: () => [
      hit('crash', 0, 0, 0, 'mf'), hit('gong', 0, 0, 0, 'f'), hit('cym', 1, 6, 0, 'mf'),
      ...[0, 2, 4, 6].flatMap(b => seq(`${b ? 'mf' : 'f'} D4+A4.16>`, 'gmtubes', b, { release: 2.5 })),
      ...seq('f ' + CALL_V, 'tpt', 0, { release: 0.5 }), ...seq('f ' + CALL_V, 'vln', 0, { vib: 16, release: 0.6 }), ...seq('mf ' + CALL_V, 'tbn', 0, { oct: -2, release: 0.5 }),
      ...block(CALL_H, 'gmchoir', 0, { dyn: 'f' }), ...block(CALL_H, 'horn', 0, { dyn: 'mf' }),
      ...lows(CALL_H, 'cb', 0, { dyn: 'f' }), ...lows(CALL_H, 'tuba', 0, { dyn: 'mf', oct: 1 }), ...lows(CALL_H, 'organped', 0, { dyn: 'mf' }),
      ...harp(CALL_H, 0, { dyn: 'mf' }),
      ...[0, 2, 4, 6].map(b => hit('timproll', 1, b, 0, 'mf')), hit('timp', 3, 7, 0, 'f'), hit('bdrum', 1, 0, 0, 'f'), hit('bdrum', 1, 4, 0, 'mf'),
    ] },
    { name: 'LONE VOICE AGAIN', bars: 4, build: () => [
      ...seq('p D5.8 A4.8 | Bb4.12 A4.4 | G4.16~ | G4.16>', 'gmoohs', 0, VOICE),
      ...seq('pp D2.64', 'organped', 0, {}), ...seq('pp D3+A3.32 D3+G3+Bb3.32>', 'organ', 0, { attack: 1 }),
    ] },
  ],
};

// OPENING · "Before the Gate". D minor, 4/4, 60 bpm, about a minute, under the opening scene. A low drone and
// sparse tubular bells with a harpsichord now and then; a choir "ooh" swell as the hunter's call is whispered on
// harpsichord; the men's choir swelling over B-flat and A with the horns on the call and a timpani roll; then the
// brass and tuba on the call with the full choir and timpani, one last hit, and it cuts out.
const OPENING = {
  title: 'OPENING', name: 'Before the Gate', info: 'D minor · 4/4 · 60 bpm · contrabass drone, tubular bells, harpsichord, choir, string tremolo, horns, trombones, tuba, timpani, gong', bpm: 60, barLen: 16, loop: 0, gain: 1.8,
  mix: { cb: 0.4, vctrem: 0.22, gmtubes: 0.26, piano: 0.3, gmharpsi: 0.22, gmoohs: 0.28, gmchoir: 0.28, gmtrem: 0.2, horn: 0.32, tbn: 0.32, tuba: 0.32, timp: 0.4, timproll: 0.34, gong: 0.3 },
  sections: [
    { name: 'STILL', bars: 4, build: () => [
      ...seq('pp D1.64', 'cb', 0, { attack: 3 }), ...seq('pp D2+A2.64<', 'vctrem', 0, { attack: 3 }),
      ...seq('p D4.16> | r.16 | pp A3.16> | r.16', 'gmtubes', 0, { release: 3 }), ...seq('pp D1+D2.16 r.48', 'piano', 0, { release: 3 }),
      ...seq('r.16 | r.8 pp D4.2 F4.2 A4.4 | r.16 | r.16', 'gmharpsi', 0, {}),
    ] },
    { name: 'FIRST STEP', bars: 4, build: () => [
      ...seq('pp D1.64', 'cb', 0, {}), ...seq('p D4.16> r.48', 'gmtubes', 0, { release: 3 }),
      ...seq('pp D3+A3.32< D3+Bb3.32>', 'gmoohs', 0, { attack: 2 }),
      ...seq('r.16 | mp D4.4 A4.4 Bb4.4 A4.4 | r.16 | r.16', 'gmharpsi', 0, {}),
      ...seq('pp D4+A4.64', 'gmtrem', 0, { attack: 2 }),
    ] },
    { name: 'SECOND STEP', bars: 4, build: () => [
      ...seq('p Bb1.32 A1.32', 'cb', 0, {}), ...seq('mp D4+F4.16> r.48', 'gmtubes', 0, { release: 3 }),
      ...seq('p Bb2+F3+D4.32< A2+E3+C#4.32<', 'gmchoir', 0, { attack: 1.5 }),
      ...seq('p D3.8 A3.8 | Bb3.12 A3.4 | r.16 | r.16', 'horn', 0, { release: 0.8 }),
      ...arp(['Bb3 D4 F4', 'Bb3 D4 F4', 'A3 C#4 E4', 'A3 C#4 E4'], [0, 1, 2, 3, 2, 1, 2, 1], 'gmharpsi', 0, { every: 2, dyn: 'p' }),
      hit('timproll', 0, 2, 0, 'mp'),
    ] },
    { name: 'THIRD STEP', bars: 4, build: () => [
      hit('gong', 0, 0, 0, 'f'), ...seq('f D4+A4.16> | r.16 | mf D4+A4.16> | r.16', 'gmtubes', 0, { release: 3 }),
      ...seq('f D3.8 A3.8 | Bb3.12 A3.4 | G3.8 E3.8 | ff D3.4 r.12', 'horn', 0, { release: 0.4 }), ...seq('f D3.8 A3.8 | Bb3.12 A3.4 | G3.8 E3.8 | ff D3.4 r.12', 'tbn', 0, { release: 0.4 }),
      ...seq('mf D2.8 A2.8 | Bb2.12 A2.4 | G2.8 E2.8 | ff D2.4 r.12', 'tuba', 0, { release: 0.4 }),
      ...seq('f D3+F3+A3.16 | Bb2+F3+D4.16 | G2+Bb3+D4.8 A2+E3+C#4.8 | ff D3+A3+D4.4 r.12', 'gmchoir', 0, { release: 0.5 }),
      ...seq('mf D2.16 | Bb1.16 | G1.8 A1.8 | ff D2.4 r.12', 'cb', 0, { release: 0.5 }),
      hit('timp', 2, 0, 0, 'f'), hit('timp', 2, 1, 0, 'f'), hit('timproll', 1, 2, 0, 'f'), hit('timp', 3, 3, 0, 'ff'), hit('gong', 0, 3, 0, 'ff'),
    ] },
  ],
};

SONGS.title = TITLE;
SONGS.opening = OPENING;
})();

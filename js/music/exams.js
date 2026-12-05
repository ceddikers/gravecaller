'use strict';
// The two rank-exam bosses: Rourke (the D-rank exam) and Eschar (the C-rank promotion), each with a phase 2.
// Bloodborne colour (docs/plan/13-score.md, "The FromSoftware rework"): strings first (stabs, tremolo, waltz),
// harpsichord, a soprano "ooh", choir block chords at the escalation, piano as a low hammer or a lone line,
// harmonic minor (diminished sevenths, the Neapolitan, the augmented III), a bass that moves by step, no organ,
// percussion that punctuates instead of a groove. Both are in triple time (barLen 12).
(() => {
const { midi, seq, arp, pads, drums, hit, rise, impact } = Mu;

const T = { barLen: 12 }, H6 = { barLen: 6 };
const s = (str, inst, bar, o = {}) => seq(str, inst, bar, { ...T, ...o });
const pd = (chords, inst, bar, o = {}) => pads(chords, inst, bar, { ...T, ...o });
const dr = (str, inst, bar, n, o = {}) => drums(str, inst, bar, n, { ...T, ...o });
const h = (inst, k, bar, step, dyn) => hit(inst, k, bar, step, dyn, T);
const rep = (str, n) => Array(n).fill(str).join(' | ');
const RIM = { ks: [3] }, SN = { ks: [2, 0, 1] }, BD = { ks: [1, 0] };
// Strummed or stabbed chords: one chord per bar of the pattern (o.barLen long), hit where the pattern has a level
// ('.' nothing, 1-9, x 6, X 9; '|' between bars, repeated to fill). o.spread 0 makes a stab.
function strum(chords, pat, inst, bar, o = {}) {
  const pats = pat.split('|'), out = [], sp = o.spread ?? 0.15, bl = o.barLen || 16;
  chords.forEach((ch, b) => {
    if (!ch) return;
    const ns = ch.split(' ').map(midi), p = pats[b % pats.length];
    for (let i = 0; i < p.length; i++) {
      const c = p[i]; if (c === '.') continue;
      const lv = c === 'x' ? 6 : c === 'X' ? 9 : +c;
      ns.forEach((m, j) => out.push({ t: (bar + b) * bl + i + j * sp, inst, m: m + 12 * (o.oct || 0) + (o.tr || 0), len: o.hold || 2, v: (0.35 + 0.65 * lv / 9) * (o.v || 1), swell: 0, o }));
    }
  });
  return out;
}

// Harmony is written per half bar (two per 6/8 or 3/4 bar of twelve sixteenths), so the helpers below lay their
// chords on a grid of six (barLen 6, bar * 2). Each chord: [bass note, middle voicing, low-string hammer notes].
function kit(CH) {
  const at = (hs, f) => hs.map(n => (n ? f(CH[n]) : null));
  return {
    // pizzicato basses on every half bar
    bass: (hs, bar, o = {}) => arp(at(hs, c => c[0]), [0], 'cbspic', bar * 2, { ...H6, every: 6, dyn: 'mf', ...o }),
    // harpsichord running sixteenths up and down the chord
    harpsi: (hs, bar, o = {}) => arp(at(hs, c => c[1]), [0, 1, 2, 3, 2, 1], 'gmharpsi', bar * 2, { ...H6, every: 1, oct: 1, hold: 1.5, dyn: 'mp', acc: [1.2, 0.8, 0.9, 1, 0.8, 0.9], ...o }),
    // low strings stabbing sixteenths (the driving figure)
    hammer: (hs, bar, o = {}) => arp(at(hs, c => c[2]), [0, 0, 1, 0, 2, 1], 'vcspic', bar * 2, { ...H6, every: 1, hold: 1.2, dyn: 'mf', acc: [1.3, 0.6, 0.85, 1.1, 0.7, 0.9], ...o }),
    // short string chords where the pattern says (col legno feel)
    stab: (hs, pat, inst, bar, o = {}) => strum(at(hs, c => c[1]), pat, inst, bar * 2, { ...H6, spread: 0, hold: 1, ...o }),
    // block chords held for each half bar (choir, horns, tremolo)
    block: (hs, inst, bar, o = {}) => pads(at(hs, c => c[1]), inst, bar * 2, { ...H6, swell: 0, ...o }),
    // the low piano hammer, bass drum and timpani on chosen half bars
    blow: (hs, idx, bar, dyn = 'f') => idx.flatMap(i => [
      ...seq(`${dyn} ${CH[hs[i]][0]}.6>`, 'piano', bar * 2 + i, { ...H6, oct: -1, release: 1.5 }), ...seq(`${dyn} ${CH[hs[i]][0]}.6>`, 'piano', bar * 2 + i, { ...H6, release: 1.5 }),
      hit('timp', 2, bar * 2 + i, 0, dyn, H6),
    ]),
  };
}

// =================================================================================================== ROURKE
// D harmonic minor, 6/8. Morricone through a Bloodborne lens: one long violin melody; the two-note howl (a scooped
// note falling a third) now sung by a soprano "ooh"; the harpsichord in place of the guitar; a piano repeating one
// note like a pocket watch; a lone trumpet call kept as the one western colour; tubular bells.
const RCH = {
  'Dm': ['D2', 'D3 F3 A3', 'D2 A2 D3'], 'Dm/C': ['C2', 'D3 F3 A3', 'C2 A2 D3'], 'C#o7/Bb': ['Bb1', 'C#3 E3 G3', 'Bb1 G2 C#3'], 'A': ['A1', 'C#3 E3 A3', 'A1 E2 A2'],
  'Dm/F': ['F1', 'D3 F3 A3', 'F2 A2 D3'], 'Gm': ['G1', 'D3 G3 Bb3', 'G2 D3 G2'], 'Eb/G': ['G1', 'Eb3 G3 Bb3', 'G2 Eb3 Bb2'], 'A7': ['A1', 'C#3 E3 G3', 'A1 G2 C#3'],
  'Gm/Bb': ['Bb1', 'D3 G3 Bb3', 'Bb1 G2 D3'], 'Dm/A': ['A1', 'D3 F3 A3', 'A1 F2 D3'], 'C#o7/G': ['G1', 'C#3 E3 Bb3', 'G2 C#3 E3'], 'A/E': ['E2', 'C#3 E3 A3', 'E2 A2 C#3'],
  'F+': ['F1', 'F3 A3 C#4', 'F2 C#3 A2'], 'Bb': ['Bb1', 'D3 F3 Bb3', 'Bb1 F2 D3'], 'Ab': ['Ab1', 'Ab2 C3 Eb3', 'Ab1 Eb2 Ab2'],
};
const RK = kit(RCH);
// the melody, 16 bars in two halves: i, i over a falling bass, the diminished seventh, V; then the Neapolitan
// (E-flat over G) and V7 into i
const THEME_R = 'A4.6 D5.4 E5.2 | F5.6 E5.4 D5.2 | C#5.6 D5.2 E5.2 F5.2 | E5.12 | A4.6 D5.4 E5.2 | F5.4 G5.2 A5.4 Bb5.2 | G5.4 F5.2 Eb5.4 C#5.2 | D5.12';
const RA_H = ['Dm', 'Dm', 'Dm/C', 'Dm/C', 'C#o7/Bb', 'C#o7/Bb', 'A', 'A', 'Dm/F', 'Dm/F', 'Gm', 'Gm', 'Eb/G', 'A7', 'Dm', 'Dm'];
const SECOND_R = 'Bb5.6 A5.4 G5.2 | F5.6 E5.4 D5.2 | G5.6 F5.4 E5.2 | D5.6 C#5.6 | F5.6 E5.4 D5.2 | Bb4.6 A4.4 G4.2 | G5.4 Bb5.2 E5.4 C#5.2 | D5.12';
const RB_H = ['Gm/Bb', 'Gm/Bb', 'Dm/A', 'Dm/A', 'C#o7/G', 'C#o7/G', 'Dm/F', 'A/E', 'F+', 'F+', 'Bb', 'Bb', 'Eb/G', 'A7', 'Dm', 'Dm'];
const VOICE = { vib: 20, vibRate: 5.2, release: 0.6, attack: 0.08 }, SOLO = { vib: 18, vibRate: 5.5, release: 0.4 }, CALL = { vib: 16, vibRate: 5, release: 0.5 };
const CLOCK = n => s('pp ' + rep('A4.2 A4.2 A4.2 A4.2 A4.2 A4.2', n), 'piano', 0, { release: 0.3 });
// tubular bell and low piano on a downbeat
const bell = (bar, dyn, notes, low) => [...s(`${dyn} ${notes}.12>`, 'gmtubes', bar, { release: 2 }), ...(low ? s(`${dyn} ${low}.12>`, 'piano', bar, { release: 2 }) : [])];

// ROURKE · "The Last Gun". D harmonic minor, 6/8, 96 bpm. A bell and the soprano's howl open it; the solo violin
// sings the melody over harpsichord and pizzicato, with string stabs and the low piano on the dominant; the
// second half of the melody on violin and soprano together over the piano's ticking clock; a thin passage where a
// lone trumpet plays its call over tremolo; then the melody on violins, violas and trombones with the men's choir
// in block chords, tubular bells on the phrase downbeats and timpani rolls. Leaves room for phase 2.
const ROURKE = {
  title: 'ROURKE', name: 'The Last Gun', info: 'D harmonic minor · 6/8 · 96 bpm · solo violin, soprano, harpsichord, pizzicato, string stabs, piano, trumpet, choir, tubular bells, timpani', bpm: 96, barLen: 12, loop: 1, gain: 0.78, p2: 'boss-rourke-2',
  mix: { vln: 0.36, vla: 0.28, gmoohs: 0.3, gmchoir: 0.28, gmharpsi: 0.24, cbspic: 0.5, vcspic: 0.3, vlaspic: 0.26, vlnspic: 0.24, gmtrem: 0.22, vctrem: 0.3, piano: 0.4, tpt: 0.32, tbn: 0.38, horn: 0.34, gmtubes: 0.3, timp: 0.42, timproll: 0.36, gong: 0.3 },
  sections: [
    { name: 'INTRO', bars: 2, build: () => [
      ...bell(0, 'mp', 'D4', 'D1+D2'),
      ...s('mp F5.4/ D5.8_ | r.12', 'gmoohs', 0, VOICE),
      ...s('pp D2+A2.24<', 'vctrem', 0, { attack: 1 }),
      ...RK.harpsi(['Dm', 'Dm'], 1, { dyn: 'p' }), ...RK.bass(['Dm', 'Dm'], 1, { dyn: 'mp' }),
    ] },
    { name: 'A · VIOLIN', bars: 8, build: () => [
      ...s('mf ' + THEME_R, 'vln', 0, SOLO),
      ...RK.harpsi(RA_H, 0), ...RK.bass(RA_H, 0),
      ...RK.stab(RA_H, '......|4.....', 'vlaspic', 0, { oct: 1 }),
      ...pd(RA_H.filter((_, i) => i % 2 === 0).map(n => RCH[n][1]), 'gmtrem', 0, { dyn: 'pp' }),
      ...RK.blow(RA_H, [6, 13], 0, 'mf'),
      ...s('r.12 | r.12 | r.12 | r.12 | r.12 | r.12 | r.12 | mp F5.4/ D5.8_', 'gmoohs', 0, VOICE),
      h('timproll', 0, 7, 6, 'p'),
    ] },
    { name: 'B · SOPRANO AND CLOCK', bars: 8, build: () => [
      ...s('mf ' + SECOND_R, 'vln', 0, SOLO), ...s('mp ' + SECOND_R, 'gmoohs', 0, VOICE),
      ...CLOCK(8),
      ...RK.harpsi(RB_H, 0, { dyn: 'p' }), ...RK.bass(RB_H, 0),
      ...RK.stab(RB_H, 'x..x..', 'vlnspic', 0, { oct: 1, v: 0.7 }),
      ...pd(RB_H.filter((_, i) => i % 2 === 0).map(n => RCH[n][1]), 'gmtrem', 0, { dyn: 'p' }),
      ...RK.blow(RB_H, [0, 7, 13], 0, 'mf'),
    ] },
    { name: 'C · THE CALL', bars: 4, build: () => [
      // thin: a lone trumpet over tremolo and the clock, a far bell
      ...s('mf D4.6/ A4.6 | Bb4.8 A4.4 | G4.4 F4.4 E4.4 | D4.12_', 'tpt', 0, CALL),
      ...s('pp D3+A3.48', 'gmtrem', 0, { attack: 1 }), ...CLOCK(4),
      ...s('r.12 | r.12 | p D4.12> | r.12', 'gmtubes', 0, { release: 2 }),
      ...RK.bass(['Dm', null, 'Dm', null, 'Gm/Bb', null, 'A', null], 0, { dyn: 'mp' }),
      h('timproll', 0, 3, 0, 'mp'),
    ] },
    { name: 'D · CHOIR', bars: 8, build: () => [
      // the escalation: the melody on violins, violas and trombones, the men's choir and horns in block chords
      h('gong', 1, 0, 0, 'mp'), ...bell(0, 'f', 'D4+A4', 'D1+D2'), ...bell(4, 'mf', 'D4+A4'),
      ...s('f ' + THEME_R, 'vln', 0, SOLO), ...s('mf ' + THEME_R, 'vla', 0, { oct: -1 }), ...s('mf ' + THEME_R, 'tbn', 0, { oct: -1, release: 0.35 }),
      ...RK.block(RA_H, 'gmchoir', 0, { dyn: 'mf' }), ...RK.block(RA_H, 'horn', 0, { dyn: 'mp' }),
      ...RK.harpsi(RA_H, 0, { dyn: 'mf' }), ...RK.bass(RA_H, 0, { dyn: 'f' }), ...RK.hammer(RA_H, 0),
      ...RK.blow(RA_H, [6, 12, 13], 0, 'f'),
      h('timproll', 1, 3, 0, 'mf'), h('timproll', 1, 7, 0, 'f'),
    ] },
  ],
};

// ROURKE · PHASE 2 · "High Noon". F harmonic minor (up a minor third), 6/8, 108 bpm, rising to F# minor for the
// last drive. The melody on trumpet and violins with the choir full, the low strings stabbing sixteenths, the
// harpsichord racing; the second half on violins with the soprano over them. Then High Noon: everything cuts to
// held high violins and a music box playing the melody's opening; three tolls (tubular bells, gong, low piano)
// with the choir swelling between them; a bar of silence; the shot, and the final drive up a semitone, ending on
// a hammered chord a tritone away that drops back into the loop.
const R2 = { tr: 3 }, R3 = { tr: 4 };
const FINAL_H = [...RA_H.slice(0, 14), 'Ab', 'Ab'];
const rtoll = (bar, dyn) => [h('gong', 0, bar, 0, dyn), h('bdrum', 0, bar, 0, dyn), ...bell(bar, dyn, 'F4+C5', 'F1+F2+C3')];
const ROURKE_2 = {
  title: 'ROURKE · PHASE 2', name: 'High Noon', info: 'F harmonic minor → F# minor · 6/8 · 108 bpm · trumpet, violins, soprano, choir, harpsichord, stabbing strings, music box, tubular bells, piano, timpani, gong', bpm: 108, barLen: 12, loop: 1, gain: 0.72,
  mix: { vln: 0.36, vla: 0.28, gmoohs: 0.3, gmchoir: 0.32, gmharpsi: 0.24, cbspic: 0.55, vcspic: 0.34, vlaspic: 0.28, vlnspic: 0.26, gmtrem: 0.24, vctrem: 0.34, piano: 0.42, tpt: 0.36, tbn: 0.42, horn: 0.4,
    tuba: 0.4, tbnstac: 0.36, hornstac: 0.34, gmtubes: 0.32, gmmbox: 0.32, harp: 0.3, timp: 0.48, timproll: 0.4, gong: 0.4, bdrum: 0.3, crash: 0.24, snare: 0.2, cym: 0.3, odaiko: 0.22, cb: 0.5, vc: 0.4 },
  // the rise: the howl on trumpet again and again, faster each bar, the choir swelling, bells on the first and third bar
  rise: { bars: 4, build: () => [
    ...rise('F2', 4, T),
    ...s('f Ab4.4/ F4.8_ | Ab4.2/ F4.4 Bb4.2/ G4.4 | C5.2/ Ab4.1 C5.2/ Ab4.1 Db5.2/ Bb4.1 Db5.2/ Bb4.1 | ff Eb5.1 C5.1 Eb5.1 C5.1 F5.1 Db5.1 G5.1 E5.1 Ab5.4^', 'tpt', 0, CALL),
    ...s('pp F3+C4.48<', 'gmchoir', 0, { attack: 1.5 }), ...s('p C5.24< Db5.24<', 'gmoohs', 0, VOICE),
    ...bell(0, 'mf', 'F4+C5'), ...bell(2, 'f', 'F4+C5'),
    ...RK.harpsi(Array(8).fill('Dm'), 0, { ...R2, dyn: 'mf' }),
  ] },
  sections: [
    { name: 'IMPACT', bars: 1, build: () => [
      ...impact('F2', 0, T),
      ...s('ff F3+Ab3+C4+F4.12>', 'gmchoir', 0, { release: 1.2 }), ...bell(0, 'ff', 'F4+C5'),
      ...RK.harpsi(['Dm', 'Dm'], 0, { ...R2, dyn: 'f' }), ...RK.hammer(['Dm', 'Dm'], 0, { ...R2, dyn: 'f' }),
    ] },
    { name: 'A · FULL', bars: 8, build: () => [
      h('crash', 0, 0, 0, 'mf'), ...bell(4, 'f', 'F4+C5'),
      ...s('f ' + THEME_R, 'tpt', 0, { ...CALL, ...R2 }), ...s('f ' + THEME_R, 'vln', 0, { ...SOLO, ...R2 }), ...s('mf ' + THEME_R, 'tbn', 0, { ...R2, oct: -2, release: 0.35 }),
      ...RK.block(RA_H, 'gmchoir', 0, { ...R2, dyn: 'f' }), ...RK.block(RA_H, 'horn', 0, { ...R2, dyn: 'mf' }),
      ...RK.hammer(RA_H, 0, { ...R2, dyn: 'f' }), ...RK.harpsi(RA_H, 0, { ...R2, dyn: 'mf' }), ...RK.bass(RA_H, 0, { ...R2, dyn: 'f' }),
      ...RK.blow(RA_H, [0, 4, 6, 8, 12, 13], 0, 'f').map(e => ({ ...e, m: e.m == null ? e.m : e.m + 3 })),
      h('timproll', 1, 7, 0, 'f'),
    ] },
    { name: 'B · SOPRANO', bars: 8, build: () => [
      h('crash', 1, 0, 0, 'f'), ...bell(0, 'f', 'F4+C5'), ...bell(4, 'f', 'F4+C5'),
      ...s('f ' + SECOND_R, 'vln', 0, { ...SOLO, ...R2 }), ...s('f ' + SECOND_R, 'gmoohs', 0, { ...VOICE, ...R2 }),
      ...RK.block(RB_H, 'gmchoir', 0, { ...R2, dyn: 'f' }), ...RK.block(RB_H, 'horn', 0, { ...R2, dyn: 'mf' }),
      ...pd(RB_H.filter((_, i) => i % 2 === 0).map(n => RCH[n][1]), 'gmtrem', 0, { ...R2, oct: 1, dyn: 'mp' }),
      ...RK.stab(RB_H, 'x..x..', 'vlnspic', 0, { ...R2, oct: 1, v: 0.8 }),
      ...RK.hammer(RB_H, 0, { ...R2, dyn: 'f' }), ...RK.harpsi(RB_H, 0, { ...R2, dyn: 'mf' }), ...RK.bass(RB_H, 0, { ...R2, dyn: 'f' }),
      ...RK.blow(RB_H, [0, 7, 8, 13], 0, 'f').map(e => ({ ...e, m: e.m == null ? e.m : e.m + 3 })),
      h('timproll', 1, 7, 0, 'f'),
    ] },
    { name: 'HIGH NOON', bars: 6, build: () => [
      // held high violins and a music box, winding down
      ...s('pp F5+C6.60 r.12', 'vln', 0, { attack: 1 }), ...s('pp Ab5.60 r.12', 'gmtrem', 0, { attack: 1 }),
      ...s('mf C5.6 F5.4 G5.2 | Ab5.6 G5.4 F5.2 | E5.6 F5.2 G5.2 Ab5.2 | G5.12 | mp C5.6 r.6 | r.12', 'gmmbox', 0, {}),
      ...s('p C5.6 F5.4 G5.2 | Ab5.6 G5.4 F5.2 | E5.6 F5.2 G5.2 Ab5.2 | G5.12 | pp C5.6 r.6 | r.12', 'harp', 0, { oct: 1 }),
      // three tolls, the choir and cellos swelling into each one; then a bar of silence
      ...rtoll(2, 'f'), ...rtoll(3, 'ff'), ...rtoll(4, 'fff'),
      ...s('r.12 | r.6 p F3+C4.6< | r.6 mp F3+Ab3+C4.6< | r.6 mf F3+Ab3+C4.6< | r.12 | r.12', 'gmchoir', 0, {}),
      ...s('r.12 | r.6 p F2+C3.6< | r.6 mp F2+C3.6< | r.6 mf F2+C3.6< | r.12 | r.12', 'vctrem', 0, {}),
      h('timproll', 0, 1, 6, 'p'), h('timproll', 1, 2, 6, 'mp'), h('timproll', 0, 3, 6, 'mf'),
    ] },
    { name: 'FINAL DRIVE', bars: 8, build: () => [
      // the shot, then everything, up a semitone
      h('crash', 1, 0, 0, 'ff'), h('snare', 1, 0, 0, 'ff'), h('timp', 3, 0, 0, 'ff'), h('gong', 0, 0, 0, 'f'), ...bell(0, 'ff', 'F#4+C#5'), ...bell(4, 'ff', 'F#4+C#5'),
      ...s('ff ' + THEME_R, 'tpt', 0, { ...CALL, ...R3 }), ...s('ff ' + THEME_R, 'vln', 0, { ...SOLO, ...R3 }), ...s('f ' + THEME_R, 'tbn', 0, { ...R3, oct: -2, release: 0.3 }),
      ...s('r.12 | r.12 | r.12 | f F5.4/ D5.8_ | r.12 | r.12 | r.12 | f F5.4/ D5.8_', 'gmoohs', 0, { ...VOICE, ...R3 }),
      ...RK.block(FINAL_H, 'gmchoir', 0, { ...R3, dyn: 'ff' }), ...RK.block(FINAL_H, 'horn', 0, { ...R3, dyn: 'f' }),
      ...RK.hammer(FINAL_H, 0, { ...R3, dyn: 'ff' }), ...RK.harpsi(FINAL_H, 0, { ...R3, dyn: 'f' }), ...RK.bass(FINAL_H, 0, { ...R3, dyn: 'ff' }),
      ...RK.blow(FINAL_H, [4, 6, 8, 12, 13], 0, 'ff').map(e => ({ ...e, m: e.m == null ? e.m : e.m + 4 })),
      // the last bar: a hammered chord a tritone away (C under the F# minor), falling back into the loop
      ...RK.stab(FINAL_H.map((n, i) => (i >= 14 ? n : null)), 'X..X.X|X.XXXX', 'tbnstac', 0, { ...R3, hold: 1.5 }),
      ...RK.stab(FINAL_H.map((n, i) => (i >= 14 ? n : null)), 'X..X.X|X.XXXX', 'hornstac', 0, { ...R3, hold: 1.5 }),
      ...RK.stab(FINAL_H.map((n, i) => (i >= 14 ? n : null)), 'X..X.X|X.XXXX', 'vlnspic', 0, { ...R3, oct: 1, hold: 1.5 }),
      ...dr('............|............|............|............|............|............|............|......55667X', 'snare', 0, 8, SN),
    ] },
  ],
};

// =================================================================================================== ESCHAR
// C harmonic minor. Phase 1 is a waltz (3/4); phase 2 turns it into a racing 6/8. The waltz melody belongs to the
// violin: i, a bass falling by step (C B-flat A-flat G), V; the second half climbs and ends on the Neapolitan
// (D-flat over F) and the diminished seventh over G into i.
const ECH = {
  'Cm': ['C2', 'G3 C4 Eb4', 'C2 G2 C3'], 'Cm7/Bb': ['Bb1', 'G3 Bb3 Eb4', 'Bb1 G2 Eb3'], 'Ab': ['Ab1', 'Ab3 C4 Eb4', 'Ab1 Eb2 Ab2'], 'G': ['G1', 'G3 B3 D4', 'G2 D3 G2'],
  'Fm/Ab': ['Ab1', 'Ab3 C4 F4', 'Ab1 F2 C3'], 'Fm6': ['F1', 'Ab3 D4 F4', 'F2 D3 Ab2'], 'G7b9': ['G1', 'B3 F4 Ab4', 'G2 B2 F3'], 'G7': ['G1', 'B3 D4 F4', 'G2 D3 F3'],
  'Cm/Eb': ['Eb2', 'G3 C4 Eb4', 'Eb2 C3 G2'], 'Fm': ['F1', 'Ab3 C4 F4', 'F2 C3 Ab2'], 'Db/F': ['F1', 'Ab3 Db4 F4', 'F2 Db3 Ab2'], 'Eb+': ['Eb2', 'G3 B3 Eb4', 'Eb2 B2 G2'],
  'Bo7/D': ['D2', 'B3 D4 F4 Ab4', 'D2 Ab2 F3'], 'Db': ['Db2', 'Ab3 Db4 F4', 'Db2 Ab2 Db3'],
  // the crimson passage: the key sliding down by minor thirds over a bass falling by step
  'G/B': ['B1', 'G3 B3 D4', 'B1 G2 D3'], 'Ebm/Bb': ['Bb1', 'Gb3 Bb3 Eb4', 'Bb1 Gb2 Eb3'], 'F/A': ['A1', 'F3 A3 C4', 'A1 F2 C3'], 'Gbm/Gb': ['Gb1', 'Gb3 A3 Db4', 'Gb1 Db2 Gb2'],
  'Db/F2': ['F1', 'F3 Ab3 Db4', 'F2 Db3 Ab2'], 'Am/E': ['E1', 'E3 A3 C4', 'E2 A2 C3'], 'E+/G#': ['G#1', 'E3 G#3 C4', 'G#1 E2 C3'],
};
const EK = kit(ECH);
const W16 = ['Cm', 'Cm7/Bb', 'Ab', 'G', 'Fm/Ab', 'Fm6', 'G7b9', 'G7', 'Cm', 'Cm/Eb', 'Fm', 'G7', 'Ab', 'Db/F', 'G7b9', 'Cm'];
const halves = bars => bars.flatMap(n => [n, n]);
const THEME_W = 'G4.8 C5.4 | Eb5.8 D5.4 | C5.4 B4.4 C5.4 | G4.12 | Ab4.8 F4.4 | D5.8 C5.4 | B4.4 Ab4.4 G4.4 | F4.4 Eb4.4 D4.4 | G4.8 C5.4 | Eb5.8 G5.4 | Ab5.8 G5.4 | F5.4 Eb5.4 D5.4 | Eb5.4 C5.4 Ab4.4 | Db5.8 C5.4 | B4.4 D5.4 F5.4 | C5.12';
// the waltz accompaniment: bass and low piano on beat 1, string chords and harpsichord on beats 2 and 3
const waltz = (bars, bar, o = {}) => [
  ...arp(bars.map(n => ECH[n][0]), [0], 'cbspic', bar, { ...T, every: 12, dyn: 'mf', ...o }),
  ...arp(bars.map(n => ECH[n][0]), [0], 'piano', bar, { ...T, every: 12, dyn: 'mp', hold: 4, ...o, oct: 1 }),
  ...strum(bars.map(n => ECH[n][1]), '....x...x...', 'vlaspic', bar, { ...T, spread: 0, hold: 2, ...o }),
  ...strum(bars.map(n => ECH[n][1]), '....5...5...', 'gmharpsi', bar, { ...T, spread: 0.2, hold: 2, oct: 1, ...o }),
];

// ESCHAR · "Bloodless Rite". C harmonic minor, 3/4 waltz, 138 bpm. A lone soprano over one bell and a low piano
// chord; then the solo violin sings the waltz over pizzicato, string chords and harpsichord; a passage of stabbing
// strings where the opening fragment passes from cellos to harpsichord to violins at different pitches, through the
// augmented chord, the Neapolitan and a diminished seventh, with tremolo rising; then the waltz on violins and
// violas with the choir and trombones in block chords, the soprano holding a high line above, bells on the phrase
// downbeats and timpani rolls at the phrase ends.
const ESCHAR = {
  title: 'ESCHAR', name: 'Bloodless Rite', info: 'C harmonic minor · 3/4 · 138 bpm · solo violin, soprano, string stabs and tremolo, harpsichord, pizzicato, piano, choir, trombones, tubular bells, timpani', bpm: 138, barLen: 12, loop: 1, gain: 0.76, p2: 'boss-eschar-2',
  mix: { vln: 0.36, vla: 0.3, vc: 0.38, cb: 0.42, gmoohs: 0.3, gmchoir: 0.28, gmharpsi: 0.22, cbspic: 0.5, vcspic: 0.3, vlaspic: 0.26, vlnspic: 0.24, gmtrem: 0.24, piano: 0.36, tbn: 0.38, horn: 0.34, gmtubes: 0.3, timp: 0.42, timproll: 0.36, gong: 0.3 },
  sections: [
    { name: 'INTRO', bars: 4, build: () => [
      ...s('mp G5.8 Ab5.4 | G5.12 | F5.8 Eb5.4 | D5.12', 'gmoohs', 0, VOICE),
      ...s('mp G4.12> | r.12 | r.12 | r.12', 'gmtubes', 0, { release: 2.5 }),
      ...s('p C2+G2+C3.24 B1+F2+D3.24', 'piano', 0, { release: 2 }),
      ...s('pp C2.24 B1.24<', 'cb', 0, { attack: 1 }),
    ] },
    { name: 'A · WALTZ, VIOLIN', bars: 16, build: () => [
      ...s('mf ' + THEME_W, 'vln', 0, SOLO),
      ...waltz(W16, 0),
      ...pd(W16.map(n => ECH[n][1]), 'gmtrem', 0, { dyn: 'pp' }),
      h('timp', 2, 3, 0, 'mf'), h('timp', 2, 7, 0, 'mf'), h('timproll', 0, 14, 0, 'mp'),
    ] },
    { name: 'B · STABS', bars: 8, build: () => {
      const B = ['Ab', 'Eb+', 'Fm', 'G', 'Ab', 'Db', 'Bo7/D', 'G'], BH = halves(B);
      return [
        ...s('mf G3.8 C4.4 | Eb4.8 D4.4 | r.12 | r.12 | r.12 | r.12 | r.12 | r.12', 'vc', 0, SOLO),
        ...s('r.12 | r.12 | mf C5.8 F5.4 | Ab5.8 G5.4 | r.12 | r.12 | r.12 | r.12', 'gmharpsi', 0, {}),
        ...s('r.12 | r.12 | r.12 | r.12 | f Eb5.8 Ab5.4 | Db6.8 C6.4 | B5.4 Ab5.4 F5.4 | D5.4 B4.4 G4.4', 'vln', 0, SOLO),
        ...strum(B.map(n => ECH[n][1]), 'x.x.x.x.x.x.', 'vlnspic', 0, { ...T, spread: 0, hold: 1, oct: 1, v: 0.8 }),
        ...strum(B.map(n => ECH[n][1]), 'X.....x.....', 'vlaspic', 0, { ...T, spread: 0, hold: 1 }),
        ...EK.bass(BH, 0, { dyn: 'mf' }),
        ...s('p Ab3+Eb4.12< | G3+Eb4.12< | Ab3+C4.12< | B3+D4.12< | mp Ab3+Eb4.12< | Ab3+F4.12< | B3+Ab4.12< | mf B3+F4.12<', 'gmtrem', 0, {}),
        ...EK.blow(BH, [0, 2, 6, 10, 12, 14], 0, 'mf'),
        h('timproll', 1, 6, 0, 'mf'),
      ];
    } },
    { name: 'C · WALTZ, CHOIR', bars: 16, build: () => [
      // the escalation
      h('gong', 1, 0, 0, 'mp'), ...bell(0, 'f', 'C4+G4', 'C1+C2'), ...bell(8, 'f', 'C4+G4', 'C1+C2'),
      ...s('f ' + THEME_W, 'vln', 0, SOLO), ...s('mf ' + THEME_W, 'vla', 0, { oct: -1 }),
      ...s('mp C6.24 C6.12 B5.12 Ab5.24 G5.24 Eb5.24 F5.24 Ab5.24 Ab5.12 G5.12', 'gmoohs', 0, VOICE),
      ...pd(W16.map(n => ECH[n][1]), 'gmchoir', 0, { dyn: 'mf', swell: 0 }), ...pd(W16.map(n => ECH[n][1]), 'tbn', 0, { dyn: 'mp', oct: -1, swell: 0 }),
      ...waltz(W16, 0, { dyn: 'f' }),
      ...EK.blow(halves(W16), [6, 14, 28, 29], 0, 'f'),
      h('timproll', 1, 7, 0, 'mf'), h('timproll', 1, 15, 0, 'f'),
    ] },
  ],
};

// ESCHAR · PHASE 2 · "Crimson Wings". C# harmonic minor (up a semitone), 6/8, 150 bpm. The waltz melody turned into
// a racing 6/8 (the three-quarter bars become hemiolas), on violins with the trumpet, trombones below, the full
// choir and horns in block chords, the low strings stabbing sixteenths and the harpsichord racing. A crimson
// passage: the opening fragment sequenced down the keys a minor third apart over a bass falling by step, the soprano
// wailing above, ending on a sudden far chord. A short lament: a lone high piano line with the soprano. Then the
// waltz melody returns whole, everything at once, bells on every phrase.
const E2 = { tr: 1 };
const THEME_E2 = 'G4.6 C5.6 | Eb5.6 D5.6 | C5.4 B4.4 C5.4 | G4.12 | Ab4.6 F4.6 | D5.6 C5.6 | B4.4 Ab4.4 G4.4 | F4.4 Eb4.4 D4.4 | G4.6 C5.6 | Eb5.6 G5.6 | Ab5.6 G5.6 | F5.4 Eb5.4 D5.4 | Eb5.4 C5.4 Ab4.4 | Db5.6 C5.6 | B4.4 D5.4 F5.4 | C5.12';
const CRIMSON = ['Cm', 'G/B', 'Ebm/Bb', 'F/A', 'Gbm/Gb', 'Db/F2', 'Am/E', 'E+/G#'];
const ESCHAR_2 = {
  title: 'ESCHAR · PHASE 2', name: 'Crimson Wings', info: 'C# harmonic minor · 6/8 · 150 bpm · violins, trumpet, trombones, full choir, soprano, horns, stabbing strings, harpsichord, piano, tubular bells, timpani, gong', bpm: 150, barLen: 12, loop: 1, gain: 0.7,
  mix: { vln: 0.36, vla: 0.3, vc: 0.4, cb: 0.5, gmoohs: 0.32, gmchoir: 0.34, gmharpsi: 0.22, cbspic: 0.55, vcspic: 0.34, vlaspic: 0.28, vlnspic: 0.26, gmtrem: 0.26, vctrem: 0.34, piano: 0.42, tpt: 0.34, tbn: 0.44, horn: 0.42, tuba: 0.4,
    gmtubes: 0.32, glock: 0.2, timp: 0.5, timproll: 0.4, gong: 0.4, crash: 0.24, bdrum: 0.3, snare: 0.2, cym: 0.3, odaiko: 0.22 },
  // the transformation: the build swells for three and a half bars with the choir and a tremolo cluster rising and
  // the horns repeating the opening fragment faster; everything cuts; a rush of strings and snare into the downbeat
  rise: { bars: 4, build: () => {
    const len = 48, cut = 42, whoosh = 45;
    const base = rise('C#2', 4, T).map(e => (e.len > 12 ? { ...e, len: cut - e.t, o: { ...e.o, release: 0.12 } } : e)).filter(e => e.t < cut);
    return [
      ...base,
      ...s('pp C#3+G#3+C#4+E4.42< r.6', 'gmchoir', 0, { attack: 2, release: 0.12 }), ...s('pp C#5+D5.42< r.6', 'gmtrem', 0, { attack: 1.5, release: 0.12 }),
      ...s('p G#4.42< r.6', 'gmoohs', 0, { ...VOICE, release: 0.12 }),
      h('cym', 1, 1, 0, 'mp'), h('bdrum', 2, 2, 0, 'mf'), h('bdrum', 2, 3, 0, 'f'),
      ...s('mf G#3.6 C#4.6 | G#3.3 C#4.3 G#3.3 C#4.3 | f G#3.2 C#4.2 E4.2 G#3.2 C#4.2 E4.2 | ff E4.6 r.6', 'horn', 0, { release: 0.12 }),
      ...s('r.12 | r.12 | f G#4.2 C#5.2 E5.2 G#4.2 C#5.2 E5.2 | ff G#5.6 r.6', 'vln', 0, { release: 0.12 }),
      // the whoosh
      ...s('r.9 mf C#5.0.5 E5.0.5 G#5.0.5 B5.0.5 C#6.0.5 D6.0.5', 'vln', 3, {}), ...s('r.9 mf C#4.0.5 E4.0.5 G#4.0.5 B4.0.5 C#5.0.5 E5.0.5', 'vla', 3, {}),
      ...Array.from({ length: 6 }, (_, i) => ({ t: whoosh + i * 0.5, inst: 'snare', k: i > 3 ? 1 : 0, m: null, len: 0.5, v: 0.4 + 0.6 * i / 5, swell: 0, o: {} })),
      h('cym', 1, 3, 9, 'f'),
    ];
  } },
  sections: [
    { name: 'IMPACT', bars: 2, build: () => [
      // the landing: choir, gong and bells; then the sword: a bright trumpet and glockenspiel hit as the strings start
      ...impact('C#2', 0, T),
      ...s('ff C#3+G#3+C#4+E4+G#4.12>', 'gmchoir', 0, { release: 1.5 }), ...bell(0, 'ff', 'C#4+G#4', 'C#1+C#2'),
      ...s('fff C#5+G#5.3^ r.9', 'tpt', 1, {}), ...s('ff C#7.3 r.9', 'glock', 1, {}), h('crash', 0, 1, 0, 'f'),
      ...EK.hammer(['Cm', 'Cm'], 1, { ...E2, dyn: 'f' }), ...EK.harpsi(['Cm', 'Cm'], 1, { ...E2, dyn: 'mf' }), ...EK.bass(['Cm', 'Cm'], 1, { ...E2, dyn: 'f' }),
    ] },
    { name: 'A · THE WALTZ, RACING', bars: 16, build: () => {
      const H = halves(W16);
      return [
        h('crash', 1, 0, 0, 'f'), ...bell(0, 'f', 'C#4+G#4'), ...bell(8, 'f', 'C#4+G#4'),
        ...s('f ' + THEME_E2, 'vln', 0, { ...SOLO, ...E2 }), ...s('mf ' + THEME_E2, 'tpt', 0, { ...CALL, ...E2 }), ...s('mf ' + THEME_E2, 'tbn', 0, { ...E2, oct: -1, release: 0.3 }),
        ...EK.block(H, 'gmchoir', 0, { ...E2, dyn: 'f' }), ...EK.block(H, 'horn', 0, { ...E2, oct: -1, dyn: 'mf' }),
        ...EK.hammer(H, 0, { ...E2, dyn: 'f' }), ...EK.harpsi(H, 0, { ...E2, dyn: 'mf' }), ...EK.bass(H, 0, { ...E2, dyn: 'f' }),
        ...EK.blow(H, [6, 12, 14, 22, 26, 28, 29], 0, 'f').map(e => ({ ...e, m: e.m == null ? e.m : e.m + 1 })),
        h('timproll', 1, 7, 0, 'mf'), h('timproll', 1, 15, 0, 'f'),
      ];
    } },
    { name: 'B · CRIMSON', bars: 8, build: () => {
      const H = halves(CRIMSON);
      return [
        h('gong', 0, 0, 0, 'f'),
        ...s('f G4.6 C5.6 | Eb5.6 D5.6 | Bb4.6 Eb5.6 | Gb5.6 F5.6 | Db5.6 Gb5.6 | A5.6 Ab5.6 | E5.6 A5.6 | C6.6 B5.6', 'vln', 0, { ...SOLO, ...E2 }),
        ...s('f G4.6 C5.6 | Eb5.6 D5.6 | Bb4.6 Eb5.6 | Gb5.6 F5.6 | Db5.6 Gb5.6 | A5.6 Ab5.6 | E5.6 A5.6 | C6.6 B5.6', 'tbn', 0, { ...E2, oct: -2, release: 0.3 }),
        ...s('f G5.24 Gb5.24 F5.12 E5.12 C6.12 B5.12', 'gmoohs', 0, { ...VOICE, ...E2 }),
        ...EK.block(H, 'gmchoir', 0, { ...E2, dyn: 'ff' }), ...EK.block(H, 'horn', 0, { ...E2, dyn: 'f' }),
        ...pd(CRIMSON.map(n => ECH[n][1]), 'gmtrem', 0, { ...E2, oct: 1, dyn: 'mf' }),
        ...EK.hammer(H, 0, { ...E2, dyn: 'ff' }), ...EK.bass(H, 0, { ...E2, dyn: 'f' }),
        ...EK.stab(H, 'X..x..', 'vlnspic', 0, { ...E2, oct: 1 }),
        ...EK.blow(H, [0, 2, 4, 6, 8, 10, 12, 14], 0, 'f').map(e => ({ ...e, m: e.m == null ? e.m : e.m + 1 })),
        h('cym', 1, 6, 0, 'mf'), h('timproll', 1, 7, 0, 'f'),
      ];
    } },
    { name: 'C · LAMENT', bars: 4, build: () => [
      // thinner, same pulse: a lone high piano line, the soprano, soft pizzicato
      ...s('mf G5.6 C6.6 | Eb6.6 D6.6 | C6.4 B5.4 C6.4 | G5.12', 'piano', 0, { ...E2, release: 2 }),
      ...s('p C5.24 B4.24<', 'gmoohs', 0, { ...VOICE, ...E2 }),
      ...pd(['G3 C4 Eb4', 'G3 B3 D4', 'Ab3 C4 Eb4', 'G3 B3 D4'], 'gmtrem', 0, { ...E2, dyn: 'pp' }),
      ...EK.bass(halves(['Cm', 'G', 'Ab', 'G']), 0, { ...E2, dyn: 'mp' }),
      h('timproll', 0, 3, 0, 'mf'),
    ] },
    { name: 'D · THE WALTZ RETURNS', bars: 16, build: () => {
      const H = halves(W16);
      return [
        h('crash', 1, 0, 0, 'ff'), h('gong', 0, 0, 0, 'f'), h('crash', 0, 8, 0, 'f'),
        ...[0, 4, 8, 12].flatMap(b => bell(b, 'ff', 'C#4+G#4', 'C#1+C#2')),
        ...s('ff ' + THEME_E2, 'vln', 0, { ...SOLO, ...E2 }), ...s('f ' + THEME_E2, 'tpt', 0, { ...CALL, ...E2 }),
        ...s('f ' + THEME_E2, 'tbn', 0, { ...E2, oct: -1, release: 0.3 }), ...s('mf ' + THEME_E2, 'tuba', 0, { ...E2, oct: -2, release: 0.3 }),
        ...s('f C6.24 C6.12 B5.12 Ab5.24 G5.24 Eb5.24 F5.24 Ab5.24 Ab5.12 G5.12', 'gmoohs', 0, { ...VOICE, ...E2 }),
        ...EK.block(H, 'gmchoir', 0, { ...E2, dyn: 'ff' }), ...EK.block(H, 'horn', 0, { ...E2, oct: -1, dyn: 'f' }),
        ...pd(W16.map(n => ECH[n][1]), 'gmtrem', 0, { ...E2, oct: 1, dyn: 'mf' }),
        ...EK.hammer(H, 0, { ...E2, dyn: 'ff' }), ...EK.harpsi(H, 0, { ...E2, dyn: 'f' }), ...EK.bass(H, 0, { ...E2, dyn: 'ff' }),
        ...EK.blow(H, [6, 12, 14, 22, 26, 28, 29], 0, 'ff').map(e => ({ ...e, m: e.m == null ? e.m : e.m + 1 })),
        h('timproll', 1, 7, 0, 'f'), h('timproll', 1, 15, 0, 'f'),
      ];
    } },
  ],
};

SONGS['boss-rourke'] = ROURKE;
SONGS['boss-rourke-2'] = ROURKE_2;
SONGS['boss-eschar'] = ESCHAR;
SONGS['boss-eschar-2'] = ESCHAR_2;
})();

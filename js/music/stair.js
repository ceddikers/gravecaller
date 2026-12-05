'use strict';
// The Long Stair: its floors' fight theme and quiet theme, and Thole's two phases. See core/score.js.
// Written to the FromSoftware rules in docs/plan/13-score.md: harmonic minor, long melodies restated with new
// scoring, the bass moving by step, choir as block chords, percussion that punctuates instead of grooving.
(() => {
const { midi, DYN, seq, arp, pads, drums, hit, rise, impact } = Mu;
const NM = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const nm = m => NM[m % 12] + (Math.floor(m / 12) - 1);
const T = (o = {}) => ({ barLen: 12, ...o });
const at = (evs, bars, bl = 16) => evs.map(e => ({ ...e, t: e.t + bars * bl }));
const up = (ch, n) => ch && ch.split(' ').map(x => nm(midi(x) + 12 * n)).join(' ');
const tubaNote = b => midi(b) < 29 ? nm(midi(b) + 12) : b;
const fit = (evs, hi) => evs.map(e => e.m > hi ? { ...e, m: e.m - 12 } : e);
// Short chords on a pattern ('X' hard, 'x' softer, '.' nothing; a bar a '|'), one chord a bar (null for none)
function stabs(pat, chords, inst, bars, o = {}) {
  const bl = o.barLen || 16, ps = pat.split('|'), out = [], v = DYN[o.dyn || 'f'] * (o.v || 1);
  for (let b = 0; b < bars; b++) {
    const p = ps[b % ps.length], ch = Array.isArray(chords) ? chords[b % chords.length] : chords;
    if (ch) for (let i = 0; i < p.length; i++) if (p[i] !== '.') for (const n of ch.split(' ')) out.push({ t: b * bl + i, inst, m: midi(n) + (o.tr || 0), len: o.len || 1.5, v: v * (p[i] === 'X' ? 1.15 : 0.85), swell: 0, o });
  }
  return out;
}
const bell = (note, bar, dyn = 'mf', o = {}) => seq(`${dyn} ${note}.${o.barLen || 16}`, 'gmtubes', bar, o)[0];
const hammer = (bars, notes, dyn = 'f', o = {}) => bars.flatMap((b, i) => seq(`${dyn} ${notes[i]}.${o.barLen || 16}>`, 'piano', b, o));
const octs = bass => bass.map(b => `${nm(midi(b) - 12)}+${b}`);
const ODK = { ks: [3, 2, 0, 1] };
const ACC = [1.3, 0.6, 0.8, 0.65, 0.9, 0.6, 0.8, 0.65, 1.15, 0.6, 0.8, 0.65, 0.9, 0.65, 0.85, 0.75];

// A floor's quiet theme (the same recipe on every gate): 60 bpm, three 10-bar passages over a drone on the tonic
// with long silences, a violin fragment of the gate's tune, a choir "ooh" twice a loop, piano, a far bell, one far
// timpani note, the cave.
function hush(h) {
  const t = midi(h.tonic), T8 = nm(t + 12);
  const mix = { cb: 0.42, vc: 0.3, vln: 0.32, gmoohs: 0.28, gmtubes: 0.28, piano: 0.4, rin: 0.3, timp: 0.4, gmtrem: 0.16 };
  return {
    title: h.title, name: h.name, info: h.info, bpm: 60, barLen: 16, cls: 'floor', loop: 1, amb: 'cave', in: 3, out: 3, gain: 0.72,
    insts: Object.keys(mix), mix,
    sections: [
      { name: 'INTRO', bars: 1, build: () => [...seq(`ppp ${h.tonic}.16<`, 'cb', 0, { attack: 2 })] },
      { name: 'I', bars: 10, build: () => [
        ...seq(`pp ${h.tonic}.160`, 'cb', 0, { attack: 2, release: 2 }),
        ...seq(`ppp ${T8}+${h.fifth}.160`, 'vc', 0, { attack: 3, release: 2 }),
        ...seq('mp ' + h.frag[0], 'vln', 2, { vib: 12, release: 1 }),
        ...seq(`pp ${h.bell}.16`, 'gmtubes', 7, {}),
      ] },
      { name: 'II', bars: 10, build: () => [
        ...seq(`pp ${h.tonic}.160`, 'cb', 0, { attack: 2, release: 2 }),
        ...seq(`ppp ${T8}+${h.six}.80 ${T8}+${h.fifth}.80`, 'vc', 0, { attack: 3, release: 2 }),
        ...seq(h.ooh[0], 'gmoohs', 2, { attack: 1.5, release: 2 }),
        ...seq('p ' + h.pfrag, 'piano', 7, {}),
      ] },
      { name: 'III', bars: 10, build: () => [
        ...seq(`pp ${h.tonic}.160`, 'cb', 0, { attack: 2, release: 2 }),
        ...seq(`ppp ${T8}+${h.fifth}.160`, 'vc', 0, { attack: 3, release: 2 }),
        hit('rin', 3, 1, 0, 'p'), hit('timp', 0, 4, 0, 'pp'),
        ...seq('mp ' + h.frag[1], 'vln', 2, { vib: 12, release: 1 }),
        ...seq(h.ooh[1], 'gmoohs', 5, { attack: 1.5, release: 2 }),
        ...seq(`ppp ${nm(t + 31)}+${nm(t + 36)}.32<`, 'gmtrem', 8, { attack: 2 }),
      ] },
    ],
  };
}

// The knight's motif (B flat, up to F, then E flat, D) is the Long Stair floors'; the monster's figure (a note twice,
// then up a half step at a time, the last one snarled) is Thole's, and climbs at the floors' summit too.
const monBar = r => { const m = midi(r); return `${r}.2^ ${r}.2 r.2 ${nm(m + 1)}.2^ r.2 ${nm(m + 2)}.2^ ${nm(m + 3)}.4/`; };

// ---------------------------------------------------------------------------------------------------------------
// GATE FLOORS · "The Long Stair". G harmonic minor, 4/4, 144 bpm. A four-bar phrase (G minor, the augmented E flat
// over G, C minor over G, D over F sharp: the bass holding, then stepping down a half step) played a step higher
// each time (G, A, B flat, C). Low strings drive in sixteenths with accents on beats one and three, never a
// backbeat. Violins carry the melody; on the higher steps trumpets join and the men's choir doubles the horns'
// chords. At the top the low brass rise in half steps under the chant and stabs, with the knight's motif high on
// horns; then a thinner landing with plucked footsteps, the motif on a lone horn and a choir "ooh".
const ST_BASS = ['G1', 'G1', 'G1', 'F#1'];
const ST_CH = ['G2 Bb2 D3', 'G2 B2 Eb3', 'G2 C3 Eb3', 'F#2 A2 D3'];
const ST_MEL = 'D5.6 C5.2 Bb4.4 A4.4 | G4.4 B4.4 Eb5.8 | C5.4 Eb5.4 G5.4 F5.4 | F#5.12 r.4';
const drive4 = (bass, chords, dyn, o = {}) => [
  ...arp(bass, [0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0, 0], 'cbspic', 0, { every: 1, dyn, tr: o.tr, acc: ACC, hold: 2 }),
  ...arp(chords, [0, 0, 1, 0, 2, 0, 1, 0, 0, 0, 1, 0, 2, 1, 0, 1], 'vcspic', 0, { every: 1, dyn, tr: o.tr, acc: ACC, hold: 1.5 }),
];
// one four-bar step of the climb, tr semitones up from G; o.full adds trumpets, trombones and the choir
function step(tr, o = {}) {
  const dyn = o.dyn || 'f';
  const ev = [
    hit('crash', 0, 0, 0, o.full ? 'f' : 'mf'), bell('G4', 0, o.full ? 'f' : 'mf', { tr }),
    ...drive4(ST_BASS, ST_CH, dyn, { tr }),
    ...seq(dyn + ' ' + ST_MEL, 'vln', 0, { tr, vib: 10, release: 0.3 }),
    ...pads(ST_CH, 'horn', 0, { dyn: 'mp', tr }),
    ...seq(dyn + ' ' + ST_BASS.map(b => b + '.16').join(' '), 'cb', 0, { tr }),
    ...drums('X...............', 'odaiko', 0, 4, ODK),
    ...drums('X.......X.......|................|................|X...X...X.X.X...', 'timp', 0, 4, { ks: [2, 3] }),
    ...stabs('................|................|................|X.....X.........', [null, null, null, 'F#3 A3 D4'], 'tbnstac', 4, { dyn }),
    ...hammer([3], [`F#0+F#1`], dyn, { tr }),
  ];
  if (o.full) ev.push(
    ...seq(dyn + ' ' + ST_MEL, 'tpt', 0, { tr, release: 0.3 }),
    ...fit(seq('mf ' + ST_MEL, 'tbn', 0, { tr, oct: -1, release: 0.3 }), 70),
    ...pads(ST_CH, 'gmchoir', 0, { dyn: 'mf', tr }),
    ...pads(ST_CH.map(c => up(c, 2)), 'gmtrem', 0, { dyn: 'mp', tr }),
    ...seq('f ' + ST_BASS.map(b => b + '.16').join(' '), 'tuba', 0, { tr }),
  );
  return ev;
}
const STAIR_MIX = { cbspic: 0.55, vcspic: 0.3, vcpizz: 0.42, vln: 0.36, cb: 0.48, gmtrem: 0.22, horn: 0.44, tbn: 0.42, tbnstac: 0.36, tpt: 0.3, tptstac: 0.26, tuba: 0.38, gmchoir: 0.3, gmoohs: 0.28, piano: 0.42, timp: 0.5, timproll: 0.4, odaiko: 0.2, gmtubes: 0.3, crash: 0.22, gong: 0.4 };
SONGS['gate-stair'] = {
  title: 'THE LONG STAIR', name: 'The Long Stair', info: 'G harmonic minor, climbing a step a phrase · 4/4 · 144 bpm · violins, driving low strings, trumpets, trombones, horns, men\'s choir, low piano, timpani, tubular bells', bpm: 144, barLen: 16, cls: 'floor', loop: 1, gain: 0.76, in: 1.5, out: 4,
  insts: Object.keys(STAIR_MIX), mix: STAIR_MIX,
  sections: [
    // plucked footsteps, a far bell, the knight's motif on a lone horn, a timpani roll into the climb
    { name: 'INTRO', bars: 4, build: () => [
      bell('D4', 0, 'p'),
      ...arp(['G2 D3', 'G2 D3', 'Eb2 Bb2', 'D2 A2'], [0, -1, -1, -1, 1, -1, -1, -1], 'vcpizz', 0, { every: 2, dyn: 'mf' }),
      ...seq('mp G1.64<', 'cb', 0, { attack: 1 }),
      ...seq('mf Bb3.4 F4.8 Eb4.2 D4.2 | C4.16> | r.16 | r.16', 'horn', 0, { release: 0.5 }),
      hit('timproll', 1, 2, 0, 'mf'),
      ...drums('................|................|................|X.......X...X.XX', 'odaiko', 0, 4, ODK),
    ] },
    { name: 'CLIMB · G, A', bars: 8, build: () => [...step(0, { dyn: 'mf' }), ...at(step(2), 4)] },
    { name: 'CLIMB · B FLAT, C', bars: 8, build: () => [...step(3, { full: true }), ...at(step(5, { full: true, dyn: 'ff' }), 4)] },
    // the top, in C minor: the monster's half steps rising in trombones, tuba and basses, the men's choir chanting
    // with them, stabs with the low piano, the knight's motif high on horns, then a fall back to G
    { name: 'SUMMIT', bars: 8, build: () => {
      const R = ['C3', 'C3', 'Db3', 'Db3', 'D3', 'D3'], CH = ['C3 Eb3 G3', 'C3 Eb3 G3', 'Db3 F3 Ab3', 'Db3 F3 Ab3', 'D3 F#3 A3', 'D3 F#3 A3', 'Eb3 G3 Bb3', 'D3 F#3 A3'];
      return [
        hit('crash', 1, 0, 0, 'ff'), hit('gong', 0, 0, 0, 'f'), hit('crash', 0, 4, 0, 'f'), bell('C5', 0, 'f'), bell('D4', 4, 'f'),
        ...seq('f ' + R.map(monBar).join(' | ') + ' | ff Eb3.4^ D3.4^ Db3.4^ C3.4^ | B2.4^ Bb2.4^ A2.4^ Ab2.4^', 'tbn', 0, { release: 0.2 }),
        ...seq('f ' + R.map(monBar).join(' | ') + ' | ff Eb3.4^ D3.4^ Db3.4^ C3.4^ | B2.4^ Bb2.4^ A2.4^ Ab2.4^', 'tuba', 0, { oct: -1 }),
        ...drive4(['C2', 'C2', 'Db2', 'Db2', 'D2', 'D2', 'Eb2', 'D2'], CH, 'f'),
        ...pads(CH, 'gmchoir', 0, { dyn: 'f', swell: 0 }),
        ...stabs('X.....X...X.....', CH.map(c => up(c, 1)), 'tptstac', 8, {}),
        ...hammer([0, 1, 2, 3, 4, 5, 6, 7], octs(['C2', 'C2', 'Db2', 'Db2', 'D2', 'D2', 'Eb2', 'D2']), 'f'),
        ...seq('r.16 | f Eb5.4 Bb4.8 A4.2 Bb4.2 | r.16 | Eb5.4 D5.4 C5.8 | r.16 | F5.4 Eb5.4 D5.8 | r.16 | r.16', 'horn', 0, { release: 0.3 }),
        ...pads(CH.map(c => up(c, 2)), 'gmtrem', 0, { dyn: 'mf' }),
        ...drums('X.......X.......', 'timp', 0, 8, { ks: [2, 3] }),
        hit('timproll', 1, 6, 0, 'f'),
      ];
    } },
    // the landing, same pulse but thin: plucked footsteps and basses, the knight's motif on a lone horn, a choir
    // "ooh", a timpani roll back into the climb
    { name: 'LANDING', bars: 8, build: () => [
      bell('G4', 0, 'mp'),
      ...arp(['G2 D3', 'G2 D3', 'Eb2 Bb2', 'D2 A2', 'G2 D3', 'G2 D3', 'Eb2 Bb2', 'D2 A2'], [0, -1, 1, -1, 0, -1, 1, -1], 'vcpizz', 0, { every: 2, dyn: 'mf' }),
      ...arp(['G1', 'G1', 'Eb2', 'D2', 'G1', 'G1', 'Eb2', 'D2'], [0, 0, 0, 0, 0, 0, 0, 0], 'cbspic', 0, { every: 2, dyn: 'mf', acc: [1.3, 0.7, 0.9, 0.7, 1.2, 0.7, 0.9, 0.8] }),
      ...seq('r.16 | mf Bb3.4 F4.8 Eb4.2 D4.2 | C4.4 D4.4 Bb3.8 | r.16 | r.16 | Bb3.4 F4.8 Eb4.2 D4.2 | Eb4.4 D4.4 C4.4 A3.4 | r.16', 'horn', 0, { release: 0.4 }),
      ...seq('r.48 mp D5.32< Eb5.16 D5.16>', 'gmoohs', 0, { attack: 0.8 }),
      hit('timproll', 1, 6, 0, 'mf'),
      ...drums('................|................|................|................|................|................|X.......X.......|X...X...X.X.XXXX', 'odaiko', 0, 8, ODK),
    ] },
  ],
};

SONGS['gate-stair-hush'] = hush({
  title: 'THE LONG STAIR · QUIET', name: 'Stair Hush', info: 'G minor · 60 bpm · a low drone, solo violin, choir oohs, piano, far bells, the cave',
  tonic: 'G1', fifth: 'D3', six: 'Eb3', bell: 'D4',
  frag: ['Bb4.4 F5.8 Eb5.2 D5.2 | C5.16>', 'D5.6 C5.2 Bb4.4 A4.4 | G4.16>'],
  pfrag: 'Bb5.4 F6.8 Eb6.2 D6.2 | C6.16',
  ooh: ['pp D4.32< mp Eb4.16 D4.16>', 'pp Bb4.32< A4.32>'],
});

// ---------------------------------------------------------------------------------------------------------------
// THOLE · "Lament". G harmonic minor, 3/4, 84 bpm. Rewritten 2026-12-05: the user found the old theme heroic and
// asked for something solemn, a bit scary, with piano, "not cheerful and prideful". So: no major key, no trumpet
// tune, the piano first.
// The theme: sixteen bars over a lament bass (G, F sharp, F, E, E flat, D, a half step down a bar). Its first half
// ends open on B flat; its second climbs to A flat (the Neapolitan) before it falls home to G. It opens with the
// Long Stair's own descent (D, C, B flat, A).
// The thing inside him: basses and trembling low strings creeping up a half step a bar under diminished chords, a
// low piano cluster on each bar, the men's choir chanting, a lone soprano sinking.
// Phase 1: the piano alone with the theme over a soft timpani heartbeat; cellos with the piano ticking like a
// clock and the men's choir; the thing; the whole theme with the choir and organ (piano octaves, then violins and a
// soprano); embers.
// Phase 2 (THOLE · PHASE 2) is a half step up (A flat minor), 3/4 at 126 bpm: the piano never stops (running
// sixteenths), the theme on violins and a soprano, the thing louder in trombones and tuba, and at the top the theme
// in piano octaves with violins and the full choir.
const TH_A = 'D5.8 C5.2 Bb4.2 | A4.8 D5.4 | Bb4.6 A4.2 G4.4 | C#5.8 Bb4.4 | C5.8 Eb5.4 | D5.4 G5.4 F#5.4 | Eb5.8 C5.4 | Bb4.12';
const TH_B = 'G5.8 F5.2 Eb5.2 | D5.6 Eb5.2 C5.4 | C5.8 Eb5.4 | Eb5.4 G5.8 | G5.6 Eb5.2 C5.4 | D5.8 C5.4 | Bb4.4 A4.4 F#4.4 | G4.12';
const TH_MEL = TH_A + ' | ' + TH_B;
const TH_BASS = ['G2', 'F#2', 'F2', 'E2', 'Eb2', 'D2', 'D2', 'G1', 'C2', 'C2', 'Ab1', 'Ab1', 'A1', 'D2', 'D2', 'G1'];
const TH_CH = ['G3 Bb3 D4', 'F#3 A3 D4', 'F3 Bb3 D4', 'E3 G3 Bb3 C#4', 'Eb3 G3 C4', 'D3 F#3 A3', 'D3 F#3 C4 Eb4', 'G3 Bb3 D4',
  'C3 Eb3 G3', 'C3 Eb3 A3', 'Ab2 C3 Eb3', 'Ab2 C3 G3', 'A2 C3 Eb3 G3', 'D3 F#3 C4', 'D3 F#3 C4 Eb4', 'G2 Bb2 D3'];
// the thing: a half step up a bar, a diminished chord on most of them
const TH_THING = ['G1', 'Ab1', 'A1', 'Bb1', 'B1', 'C2', 'C#2', 'D2'];
const TH_DIM = ['G2 Bb2 D3', 'Ab2 B2 D3 F3', 'A2 C3 Eb3 F#3', 'Bb2 Db3 E3 G3', 'B2 D3 F3 Ab3', 'C3 Eb3 G3', 'C#3 E3 G3 Bb3', 'D3 F#3 C4 Eb4'];
const R8 = [0, 1, 2, 3, 4, 5, 6, 7], R16 = [...R8, 8, 9, 10, 11, 12, 13, 14, 15];
const thChords = idx => idx.map(i => `${TH_BASS[i]} ${TH_CH[i]}`);
const tops = c => up(c.split(' ').slice(-2).join(' '), 2);   // a chord's top two notes, two octaves up (the violins' whine)
// the piano's left hand in phase 1: the bass on the beat, then the chord rolling in eighths, held like a pedal
const lh = (idx, dyn) => arp(thChords(idx), [0, 1, 2, 3, 2, 1], 'piano', 0, T({ every: 2, dyn, hold: 4 }));
// a soft heartbeat on the timpani
const beat = (bars, v = 0.7) => drums('X.x.........', 'timp', 0, bars, T({ ks: [0, 1], v }));
const THOLE_MIX = { piano: 0.55, vln: 0.36, vla: 0.3, vc: 0.4, cb: 0.46, vctrem: 0.3, gmtrem: 0.2, tbn: 0.36, tuba: 0.34, organ: 0.2, organped: 0.3, gmchoir: 0.32, gmoohs: 0.32, timp: 0.45, timproll: 0.38, odaiko: 0.2, gmtubes: 0.3, gong: 0.36 };
SONGS['boss-thole'] = {
  title: 'THOLE', name: 'Lament', info: 'G harmonic minor over a falling bass · 3/4 · 84 bpm · piano, cellos, violins, violas, men\'s choir, a soprano, organ, low trombones, timpani heartbeat, tubular bells', bpm: 84, barLen: 12, cls: 'thole', loop: 1, gain: 0.82, p2: 'boss-thole-2',
  insts: Object.keys(THOLE_MIX), mix: THOLE_MIX,
  sections: [
    // a far bell, an organ pedal, the piano tolling low, then its first high notes
    { name: 'INTRO', bars: 2, build: () => [
      bell('G3', 0, 'p', T()),
      ...seq('pp G1.24<', 'organped', 0, T({ attack: 1 })),
      ...seq('p G1+G2.12> | G1+G2.12>', 'piano', 0, T()),
      ...seq('r.12 | mp D6.4 C6.4 Bb5.4', 'piano', 0, T()),
      ...beat(2, 0.55),
    ] },
    // the piano alone with the theme over the heartbeat; the thing stirs under the diminished chord and the ends
    { name: 'A · LAMENT', bars: 16, build: () => [
      bell('G3', 0, 'mp', T()), bell('D4', 8, 'p', T()),
      ...seq('mf ' + TH_MEL, 'piano', 0, T()),
      ...lh(R16, 'p'),
      ...seq('pp ' + TH_BASS.map(b => b + '.12').join(' '), 'cb', 0, T({ release: 0.8 })),
      ...beat(16, 0.6),
      ...seq('r.36 pp E2+F2.12< r.36 G2+Ab2.12< r.36 p Ab2+A2.12< r.36 G2+Ab2.12>', 'vctrem', 0, T({ attack: 0.2 })),
    ] },
    // the first half on cellos and violas, the piano ticking the fifth like a clock, the men's choir and organ soft
    { name: 'B · VIGIL', bars: 8, build: () => [
      bell('D4', 0, 'mp', T()),
      ...seq('mf ' + TH_A, 'vc', 0, T({ oct: -1, vib: 10, release: 0.4 })),
      ...seq('mp ' + TH_A, 'vla', 0, T({ vib: 8, release: 0.4, v: 0.8 })),
      ...seq('p ' + Array(8).fill('D5.4 D5.4 D5.4').join(' | '), 'piano', 0, T()),
      ...seq('mp ' + TH_BASS.slice(0, 8).map(b => `${nm(midi(b) - 12)}+${b}.12`).join(' '), 'piano', 0, T()),
      ...pads(TH_CH.slice(0, 8), 'gmchoir', 0, T({ dyn: 'p' })),
      ...pads(TH_CH.slice(0, 8), 'organ', 0, T({ dyn: 'pp', swell: 0 })),
      ...seq('mp ' + TH_BASS.slice(0, 8).map(b => b + '.12').join(' '), 'cb', 0, T()),
      ...beat(8, 0.7),
      hit('timproll', 0, 7, 0, 'mp', T()),
    ] },
    // the thing: basses and low trombones a half step apart creeping up, diminished chords chanted, the low piano on
    // every bar, the violins whining high, a soprano sinking a half step a bar
    { name: 'C · THE THING', bars: 8, build: () => [
      hit('gong', 1, 0, 0, 'mp', T()), bell('G3', 0, 'mf', T()), bell('C#4', 4, 'mf', T()),
      ...seq('mf ' + TH_THING.map(b => b + '.12<').join(' '), 'cb', 0, T()),
      ...pads(TH_THING.map(b => `${nm(midi(b) + 12)} ${nm(midi(b) + 13)}`), 'tbn', 0, T({ dyn: 'mp' })),
      ...pads(TH_THING.map(b => `${nm(midi(b) + 12)} ${nm(midi(b) + 13)}`), 'vctrem', 0, T({ dyn: 'mp' })),
      ...stabs('X.......x...', TH_DIM, 'gmchoir', 8, { barLen: 12, dyn: 'mf', len: 3 }),
      ...hammer(R8, octs(TH_THING), 'mf', T()),
      ...pads(TH_DIM.map(tops), 'gmtrem', 0, T({ dyn: 'p' })),
      ...seq('r.36 mp Eb5.12< D5.12 Db5.12 C5.12 B4.12>', 'gmoohs', 0, T({ attack: 0.4 })),
      ...drums('X...........', 'timp', 0, 8, T({ ks: [2, 3] })),
      ...drums('X...........|............', 'odaiko', 0, 8, T(ODK)),
      hit('timproll', 1, 7, 0, 'mf', T()),
    ] },
    // the whole theme: its first half in piano octaves, its second on violins and violas with a soprano above; the
    // men's choir and organ in its chords throughout, low trombones and tuba joining for the second half
    { name: 'D · OATH', bars: 16, build: () => [
      hit('gong', 1, 0, 0, 'mf', T()), bell('G3', 0, 'f', T()), bell('D4', 8, 'f', T()),
      ...seq('f ' + TH_A, 'piano', 0, T()),
      ...seq('mf ' + TH_A, 'piano', 0, T({ oct: 1 })),
      ...seq('f ' + TH_B, 'vln', 8, T({ vib: 10, release: 0.35 })),
      ...seq('mf ' + TH_B, 'vla', 8, T({ oct: -1, release: 0.35 })),
      ...seq('mf D5.12 Eb5.12 Eb5.12< Eb5.12 Eb5.12 D5.12 C5.12 Bb4.12>', 'gmoohs', 8, T({ attack: 0.5 })),
      ...lh(R16, 'mf'),
      ...pads(TH_CH, 'gmchoir', 0, T({ dyn: 'mf' })),
      ...pads(TH_CH, 'organ', 0, T({ dyn: 'p', swell: 0 })),
      ...pads(TH_CH.slice(8), 'tbn', 8, T({ dyn: 'p' })),
      ...seq('mf ' + TH_BASS.map(b => b + '.12').join(' '), 'cb', 0, T()),
      ...seq('mp ' + TH_BASS.slice(8).map(b => b + '.12').join(' '), 'tuba', 8, T()),
      ...drums('X...........|............|............|............', 'timp', 0, 16, T({ ks: [2, 3] })),
      hit('timproll', 1, 14, 0, 'mf', T()),
      ...pads([null, null, null, 'E3 F3', null, null, null, null, null, null, null, 'Ab2 A2'], 'vctrem', 0, T({ dyn: 'p' })),
    ] },
    // embers: a high piano fragment, a lone voice, the heartbeat, then back to the piano alone
    { name: 'E · EMBERS', bars: 4, build: () => [
      ...seq('p D6.8 C6.2 Bb5.2 | A5.12 | r.12 | r.12', 'piano', 0, T()),
      ...seq('r.12 | pp G4.12< | F#4.12> | r.12', 'gmoohs', 0, T({ attack: 0.5 })),
      ...seq('pp G1.36 r.12', 'cb', 0, T({ release: 1 })),
      ...beat(4, 0.5),
    ] },
  ],
};

// THOLE · PHASE 2: written in G minor and played half a step up (tr 1), still in 3/4.
const TR = 1;
const monBar34 = r => { const m = midi(r); return `${r}.2^ ${r}.2 ${nm(m + 1)}.2^ ${nm(m + 2)}.2^ ${nm(m + 3)}.4/`; };
// the piano's running sixteenths: the bass, then up and down the chord
const run = (chords, dyn) => arp(chords, [0, 2, 3, 1, 3, 2, 0, 2, 3, 1, 3, 2], 'piano', 0, T({ every: 1, dyn, tr: TR, hold: 1.5, acc: [1.25, 0.7, 0.8, 0.75, 0.9, 0.7, 1.05, 0.7, 0.8, 0.75, 0.9, 0.7] }));
const drive34 = (bass, dyn) => arp(bass, [0, -1, 0, -1, 0, -1], 'cbspic', 0, T({ every: 2, dyn, tr: TR, acc: [1.3, 0.7, 0.9, 0.7, 0.9, 0.7], hold: 2 }));
// the thing, eight bars: its figure in trombones and tuba up a half step a bar, the choir hammering diminished
// chords on every beat, the piano running through them and striking low octaves, the violins whining
function thing(dyn = 'f') {
  const fig = dyn + ' ' + TH_THING.map(b => monBar34(nm(midi(b) + 12))).join(' | ');
  return [
    ...seq(fig, 'tbn', 0, T({ tr: TR, release: 0.2 })),
    ...seq(fig, 'tuba', 0, T({ tr: TR, oct: -1 })),
    ...stabs('X...x...x...', TH_DIM, 'gmchoir', 8, { barLen: 12, dyn, tr: TR, len: 2.5 }),
    ...run(TH_THING.map((b, i) => `${nm(midi(b) + 12)} ${up(TH_DIM[i], 1)}`), dyn),
    ...hammer(R8, octs(TH_THING), dyn, T({ tr: TR })),
    ...pads(TH_DIM.map(tops), 'gmtrem', 0, T({ dyn: 'mf', tr: TR })),
    ...seq(dyn + ' ' + TH_THING.map(b => b + '.12<').join(' '), 'cb', 0, T({ tr: TR })),
    ...drums('X.......x...', 'timp', 0, 8, T({ ks: [2, 3] })),
    ...drums('X...........', 'odaiko', 0, 8, T(ODK)),
  ];
}
const THOLE2_MIX = { ...THOLE_MIX, cbspic: 0.46, piano: 0.5, gmchoir: 0.34, crash: 0.2, bdrum: 0.3, vlaspic: 0.26, cym: 0.26 };
SONGS['boss-thole-2'] = {
  title: 'THOLE · PHASE 2', name: 'Requiem', info: 'A flat harmonic minor · 3/4 · 126 bpm · running piano, violins and a soprano on the theme, full choir, low trombones and tuba, organ, timpani, tubular bells', bpm: 126, barLen: 12, cls: 'thole', loop: 1, gain: 0.8,
  insts: Object.keys(THOLE2_MIX), mix: THOLE2_MIX,
  // the drop then the hit: a bar of trembling low strings a half step apart and one lone voice, then two bars
  // building on A flat, the low piano striking faster, bells on each bar, the choir swelling
  rise: { bars: 3, build: () => [
    ...seq('pp G2+Ab2.12<', 'vctrem', 0, T({ attack: 0.3 })),
    ...seq('mp D5.8< C#5.4>', 'gmoohs', 0, T({ attack: 0.3 })),
    bell('G3', 0, 'mf', T()),
    ...at(rise('Ab1', 2, { barLen: 12 }).filter(e => e.inst !== 'snare'), 1, 12),
    ...seq('r.12 p Ab2+Eb3+Ab3.24<', 'gmchoir', 0, T({ attack: 0.5 })),
    bell('Eb4', 1, 'f', T()), bell('Ab4', 2, 'ff', T()),
    ...seq('r.12 f Ab0+Ab1.4 Ab0+Ab1.4 Ab0+Ab1.4 ff Ab0+Ab1.2 Ab0+Ab1.2 Ab0+Ab1.2 Ab0+Ab1.2 Ab0+Ab1.2 Ab0+Ab1.2', 'piano', 0, T()),
  ] },
  sections: [
    // the blow with the choir and bells, the piano starting to run, the thing's figure straight after
    { name: 'IMPACT', bars: 2, build: () => [
      ...impact('Ab1', 0, { barLen: 12 }),
      ...seq('ff G2+D3+G3+Bb3+D4.12> | r.12', 'gmchoir', 0, T({ tr: TR })),
      bell('G3', 0, 'ff', T({ tr: TR })), bell('D4', 0, 'ff', T({ tr: TR })),
      ...seq('ff G0+G1+D2.12> | r.12', 'piano', 0, T({ tr: TR })),
      ...run([null, 'G2 G3 Bb3 D4'], 'f'),
      ...seq('r.12 | ff ' + monBar34('G2'), 'tbn', 0, T({ tr: TR, release: 0.2 })),
      ...seq('r.12 | ff ' + monBar34('G1'), 'cb', 0, T({ tr: TR })),
    ] },
    // the piano running over the falling bass, the choir low, the thing's figure under the diminished chord and the end
    { name: 'I · DESCENT', bars: 8, build: () => [
      bell('G3', 0, 'mf', T({ tr: TR })),
      ...run(thChords(R8), 'mf'),
      ...drive34(TH_BASS.slice(0, 8), 'mf'),
      ...pads(TH_CH.slice(0, 8), 'gmchoir', 0, T({ dyn: 'mp', tr: TR })),
      ...pads(TH_CH.slice(0, 8).map(c => up(c, 1)), 'gmtrem', 0, T({ dyn: 'p', tr: TR })),
      ...seq('r.12 | r.12 | r.12 | f ' + monBar34('E2') + ' | r.12 | r.12 | r.12 | ' + monBar34('G2'), 'tbn', 0, T({ tr: TR, release: 0.2 })),
      ...drums('X.x.........', 'timp', 0, 8, T({ ks: [1, 2] })),
    ] },
    // the theme on violins and a soprano over the running piano, the choir in its chords, low trombones swelling
    // under the diminished chord and the A flat
    { name: 'II · LAMENT', bars: 16, build: () => [
      hit('crash', 1, 0, 0, 'f', T()), hit('odaiko', 1, 0, 0, 'f', T()), hit('odaiko', 1, 8, 0, 'f', T()),
      bell('G3', 0, 'f', T({ tr: TR })), bell('D4', 8, 'f', T({ tr: TR })),
      ...seq('f ' + TH_MEL, 'vln', 0, T({ tr: TR, vib: 10, release: 0.3 })),
      ...seq('mf ' + TH_MEL, 'gmoohs', 0, T({ tr: TR, attack: 0.2, release: 0.5 })),
      ...run(thChords(R16), 'f'),
      ...pads(TH_CH, 'gmchoir', 0, T({ dyn: 'mf', tr: TR })),
      ...drive34(TH_BASS, 'f'),
      ...seq('mf ' + TH_BASS.map(b => b + '.12').join(' '), 'cb', 0, T({ tr: TR })),
      ...pads([null, null, null, 'E3 F3', null, null, null, null, null, null, null, 'Ab2 A2'], 'tbn', 0, T({ dyn: 'mf', tr: TR })),
      ...drums('X...........|............|............|X.......x...', 'timp', 0, 16, T({ ks: [2, 3] })),
      hit('timproll', 1, 15, 0, 'f', T()),
    ] },
    // the thing, louder, a soprano sinking over it
    { name: 'III · THE THING', bars: 8, build: () => [
      hit('gong', 0, 0, 0, 'f', T()), hit('crash', 1, 0, 0, 'ff', T()), bell('G3', 0, 'ff', T({ tr: TR })), bell('C#4', 4, 'ff', T({ tr: TR })),
      ...thing('f'),
      ...seq('r.36 f Eb5.12< D5.12 Db5.12 C5.12 B4.12>', 'gmoohs', 0, T({ tr: TR, attack: 0.3 })),
      hit('timproll', 1, 7, 0, 'ff', T()),
    ] },
    // the top: the theme in piano octaves with violins, violas and cellos, the full choir in two layers, organ, low
    // trombones and tuba in its chords, the soprano above the second half, bells every four bars, a gong at the end
    { name: 'IV · REQUIEM', bars: 16, build: () => [
      hit('crash', 1, 0, 0, 'ff', T()), hit('gong', 0, 0, 0, 'mf', T()), hit('bdrum', 0, 0, 0, 'f', T()),
      hit('crash', 0, 8, 0, 'ff', T()), hit('bdrum', 0, 8, 0, 'f', T()), hit('gong', 0, 15, 0, 'f', T()),
      ...[0, 4, 8, 12].map((b, i) => bell(i % 2 ? 'D4' : 'G3', b, i % 2 ? 'f' : 'ff', T({ tr: TR }))),
      ...seq('ff ' + TH_MEL, 'piano', 0, T({ tr: TR })),
      ...seq('f ' + TH_MEL, 'piano', 0, T({ tr: TR, oct: 1 })),
      ...seq('ff ' + TH_MEL, 'vln', 0, T({ tr: TR, vib: 10, release: 0.3 })),
      ...seq('f ' + TH_MEL, 'vla', 0, T({ tr: TR, oct: -1, release: 0.3 })),
      ...seq('mf ' + TH_MEL, 'vc', 0, T({ tr: TR, oct: -1, release: 0.3 })),
      ...seq('r.96 ff D5.12 Eb5.12 Eb5.12< Eb5.12 Eb5.12 D5.12 C5.12 Bb4.12>', 'gmoohs', 0, T({ tr: TR, attack: 0.4 })),
      ...run(thChords(R16), 'mf'),
      ...pads(TH_CH, 'gmchoir', 0, T({ dyn: 'f', tr: TR })),
      ...pads(TH_CH.map(c => up(c, 1)), 'gmchoir', 0, T({ dyn: 'mf', tr: TR })),
      ...pads(TH_CH.map(c => up(c, 1)), 'organ', 0, T({ dyn: 'mp', tr: TR, swell: 0 })),
      ...pads(TH_CH, 'tbn', 0, T({ dyn: 'mp', tr: TR })),
      ...seq('f ' + TH_BASS.map(b => b + '.12').join(' '), 'tuba', 0, T({ tr: TR })),
      ...seq('f ' + TH_BASS.map(b => b + '.12').join(' '), 'cb', 0, T({ tr: TR })),
      ...drums('X...........|............|X...........|............', 'timp', 0, 16, T({ ks: [3, 4] })),
      hit('timproll', 1, 14, 0, 'ff', T()),
    ] },
    // ash: the piano thinning over the falling bass, a voice sinking a half step a bar, the heartbeat; then the thing
    // slams back in
    { name: 'V · ASH', bars: 4, build: () => [
      ...run(['G2 G3 Bb3 D4', 'F#2 F#3 A3 D4', 'F2 F3 Bb3 D4', 'E2 E3 G3 C#4'], 'mp'),
      ...seq('mp D5.12< | C#5.12 | C5.12 | B4.12>', 'gmoohs', 0, T({ tr: TR, attack: 0.4 })),
      ...seq('mp G2.12 | F#2.12 | F2.12 | E2.12', 'cb', 0, T({ tr: TR })),
      ...drums('X.x.........', 'timp', 0, 4, T({ ks: [1, 2] })),
      ...seq('r.12 | r.12 | r.12 | r.4 ff G2.2^ Ab2.2^ A2.2^ Bb2.2/', 'tbn', 0, T({ tr: TR, release: 0.2 })),
      ...seq('r.12 | r.12 | r.12 | r.4 ff G1.2^ Ab1.2^ A1.2^ Bb1.2', 'tuba', 0, T({ tr: TR })),
    ] },
  ],
};
})();

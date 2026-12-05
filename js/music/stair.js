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

// The knight's motif (B flat, up to F, then E flat, D) is shared by Thole and the Long Stair's floors; the monster's
// figure (a note twice, then up a half step at a time, the last one snarled) belongs to Thole.
const monBar = r => { const m = midi(r); return `${r}.2^ ${r}.2 r.2 ${nm(m + 1)}.2^ r.2 ${nm(m + 2)}.2^ ${nm(m + 3)}.4/`; };
const monBar68 = r => { const m = midi(r); return `${r}.2^ ${r}.1 ${nm(m + 1)}.3^ ${nm(m + 2)}.3^ ${nm(m + 3)}.3/`; };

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
// THOLE · "The Knight and the Thing Inside". G minor and B flat major, 4/4, 132 bpm. Two motifs fight. The knight:
// a long noble line in B flat major, first on a lone violin, then the violins over a quiet pulse and the organ.
// Its darker answer in G harmonic minor (F sharp, a diminished seventh on C sharp) goes to the horns as the men's
// choir comes in with the trombones. The monster: trombones, tuba and basses rising in half steps, with stabs, the
// low piano and the choir chanting with them, while pieces of the knight's line break through high on the
// violins. Then both at once: the knight's line on trumpets and horns with the full choir, the monster under it,
// dragged down into G minor at the end. Then a short breather: a lone choir "ooh" and the piano, before the
// monster slams back in.
// Phase 2 (THOLE · PHASE 2) is a new cue in 6/8 at 168 bpm, half a step up (A flat harmonic minor): the monster has
// taken over (a fast men's chant in stabs, snarling brass, hammering strings); the knight's line comes back in
// harmonic minor, first in pieces, then whole with the choir at its fullest.
const K1 = 'Bb3.4 F4.8 Eb4.2 D4.2 | C4.4 D4.4 Bb3.8 | Eb4.4 Bb4.8 A4.2 Bb4.2 | C5.12 r.4 | Bb3.4 F4.8 Eb4.2 D4.2 | Eb4.4 F4.4 D4.8 | C4.4 Eb4.4 D4.4 C4.4 | Bb3.16';
const K1_DOWN = 'Bb3.4 F4.8 Eb4.2 D4.2 | C4.4 D4.4 Bb3.8 | Eb4.4 Bb4.8 A4.2 Bb4.2 | C5.12 r.4 | Bb3.4 F4.8 Eb4.2 D4.2 | Eb4.4 F4.4 D4.8 | C4.4 Eb4.4 D4.4 Db4.4 | C4.4 Bb3.4 A3.4 G3.4';
const K1_BASS = ['Bb1', 'Bb1', 'C2', 'C2', 'D2', 'Eb2', 'F2', 'Bb1'];
const K1_CH = ['Bb2 D3 F3', 'G2 Bb2 D3', 'C3 Eb3 G3', 'C3 F3 A3', 'D3 F3 Bb3', 'Eb3 G3 Bb3', 'F3 A3 Eb4', 'Bb2 D3 F3'];
const K2 = 'G4.4 D5.8 C5.2 Bb4.2 | A4.4 C5.4 F#4.8 | G4.4 Bb4.4 Eb5.8 | D5.12 r.4 | Eb5.4 D5.4 C5.4 Bb4.4 | A4.4 G4.4 F#4.8 | G4.4 A4.4 Bb4.4 C#5.4 | D5.16';
const K2_BASS = ['G1', 'F#1', 'G1', 'A1', 'C2', 'D2', 'C#2', 'D2'];
const K2_CH = ['G2 Bb2 D3', 'F#2 A2 D3', 'G2 Bb2 Eb3', 'A2 D3 F#3', 'C3 Eb3 G3', 'D3 F#3 A3', 'C#3 E3 G3 Bb3', 'D3 F#3 A3'];
const pulse = (bass, chords, dyn, o = {}) => [
  ...arp(bass, [0, -1, 0, -1, 0, -1, 0, 0], 'cbspic', 0, { every: 2, dyn, tr: o.tr, acc: [1.3, 0.7, 0.95, 0.7, 1.15, 0.7, 0.95, 0.8] }),
  ...arp(chords, o.hard ? [0, 0, 1, 0, 2, 0, 1, 0, 0, 0, 1, 0, 2, 1, 0, 1] : [0, 1, 2, 1, 0, 1, 2, 1], 'vcspic', 0, { every: o.hard ? 1 : 2, dyn, tr: o.tr, acc: ACC, hold: 1.5 }),
];
const THOLE_MIX = { vln: 0.36, vla: 0.26, vc: 0.38, cb: 0.46, cbspic: 0.52, vcspic: 0.3, vcpizz: 0.4, vctrem: 0.32, gmtrem: 0.22, vlaspic: 0.26, horn: 0.44, tbn: 0.44, tbnstac: 0.36, tpt: 0.3, tptstac: 0.26, tuba: 0.38, organ: 0.22, organped: 0.3, gmchoir: 0.3, gmoohs: 0.3, piano: 0.42, timp: 0.5, timproll: 0.4, odaiko: 0.22, gmtubes: 0.3, crash: 0.22, cym: 0.28, gong: 0.4, snare: 0.18, bdrum: 0.3 };
SONGS['boss-thole'] = {
  title: 'THOLE', name: 'The Knight and the Thing Inside', info: 'B flat major / G harmonic minor · 4/4 · 132 bpm · solo violin, violins, horns, trumpets, trombones, men\'s choir, choir oohs, organ, piano, timpani, tubular bells', bpm: 132, barLen: 16, cls: 'thole', loop: 1, gain: 0.78, p2: 'boss-thole-2',
  insts: Object.keys(THOLE_MIX), mix: THOLE_MIX,
  sections: [
    // the knight's first notes on a lone violin over a low pedal and a far bell
    { name: 'INTRO', bars: 2, build: () => [
      bell('F4', 0, 'p'),
      ...seq('pp Bb1.32<', 'cb', 0, { attack: 1 }),
      ...seq('mp Bb4.4 F5.8 Eb5.2 D5.2 | C5.16>', 'vln', 0, { vib: 16, v: 0.85 }),
    ] },
    // the knight leads: his line on violins over a quiet pulse, organ and horns soft; the monster's figure growls in
    // under the held notes at bars 4 and 8, with a timpani hit
    { name: 'A · KNIGHT', bars: 8, build: () => [
      bell('Bb3', 0, 'mp'),
      ...seq('mf ' + K1, 'vln', 0, { oct: 1, vib: 10, release: 0.35 }),
      ...pulse(K1_BASS, K1_CH, 'mp'),
      ...pads(K1_CH.map(c => up(c, 1)), 'organ', 0, { dyn: 'p', swell: 0 }),
      ...pads(K1_CH, 'horn', 0, { dyn: 'p' }),
      ...seq('mp ' + K1_BASS.map(b => b + '.16').join(' '), 'cb', 0, {}),
      ...seq('r.16 | r.16 | r.16 | r.8 f G2.2^ Ab2.2^ A2.2^ Bb2.2/ | r.16 | r.16 | r.16 | r.8 f G2.2^ Ab2.2^ A2.2^ Bb2.2/', 'tbn', 0, { release: 0.2 }),
      ...seq('r.48 r.8 mp G2+Ab2.8< r.48 r.8 mf G2+Ab2.8<', 'vctrem', 0, { attack: 0.1 }),
      ...drums('X...............|................|................|........X.......', 'timp', 0, 8, { ks: [2, 0] }),
    ] },
    // the darker answer in harmonic minor on horns and violas, the men's choir and trombones in block chords, violins
    // trembling high, bells and timpani on the phrases
    { name: 'B · SHADOW', bars: 8, build: () => [
      bell('D4', 0, 'mf'), bell('A3', 4, 'mf'), hit('cym', 1, 3, 0, 'mp'),
      ...seq('f ' + K2, 'horn', 0, { oct: -1, release: 0.35 }),
      ...seq('mf ' + K2, 'vla', 0, { oct: -1, release: 0.35 }),
      ...pulse(K2_BASS, K2_CH, 'mf'),
      ...pads(K2_CH, 'gmchoir', 0, { dyn: 'mp' }),
      ...pads(K2_CH, 'tbn', 0, { dyn: 'mp' }),
      ...seq('mf ' + K2_BASS.map(b => b + '.16').join(' '), 'tuba', 0, {}),
      ...pads(K2_CH.map(c => up(c, 2)), 'gmtrem', 0, { dyn: 'p' }),
      ...drums('X...............|................|................|X.......X...X.X.', 'timp', 0, 8, { ks: [2, 3] }),
      ...hammer([3, 7], ['A0+A1', 'D1+D2'], 'f'),
    ] },
    // the monster: its figure climbing in trombones, tuba and basses, the men's choir chanting with it, stabs with
    // the low piano on every bar, violins trembling; the knight's line breaks through high at bars 4 and 8
    { name: 'C · MONSTER', bars: 8, build: () => {
      const R = ['G2', 'G2', 'Bb2', 'G2', 'G2', 'G2', 'Bb2', 'C3'], CH = ['G2 Bb2 D3', 'Ab2 C3 Eb3', 'Bb2 Db3 F3', 'A2 C3 Eb3 F#3', 'G2 Bb2 D3', 'Ab2 C3 Eb3', 'Bb2 Db3 F3', 'C#3 E3 G3 Bb3'];
      return [
        hit('crash', 0, 0, 0, 'f'), hit('gong', 1, 0, 0, 'mf'), bell('G3', 0, 'f'), bell('D4', 4, 'f'),
        ...seq('f ' + R.map(monBar).join(' | '), 'tbn', 0, { release: 0.2 }),
        ...seq('f ' + R.map(monBar).join(' | '), 'tuba', 0, { oct: -1 }),
        ...seq('f ' + R.map(monBar).join(' | '), 'cbspic', 0, { oct: -1 }),
        ...stabs('X.....X...X.....', CH, 'gmchoir', 8, { dyn: 'f', len: 3 }),
        ...hammer([0, 1, 2, 3, 4, 5, 6, 7], octs(['G1', 'G1', 'Bb1', 'G1', 'G1', 'G1', 'Bb1', 'C2']), 'f'),
        ...pads(['G3 Ab3', 'G3 Ab3', 'A3 Bb3', 'G3 Ab3', 'G3 Ab3', 'G3 Ab3', 'A3 Bb3', 'B3 C4'], 'gmtrem', 0, { dyn: 'mf' }),
        ...seq('r.16 | r.16 | r.16 | f Bb5.4 F6.8 Eb6.2 D6.2 | r.16 | r.16 | r.16 | Eb6.4 D6.4 Bb5.8>', 'vln', 0, { vib: 12 }),
        ...drums('X.....X...X.....', 'timp', 0, 8, { ks: [2, 3] }),
        ...drums('X...............', 'odaiko', 0, 8, ODK),
        hit('timproll', 1, 7, 0, 'f'),
      ];
    } },
    // both: the knight's line on trumpets and horns with violins an octave up, the full choir and organ in his
    // chords, the monster's figure under it in the trombones; dragged into G minor at the end
    { name: 'D · STRUGGLE', bars: 8, build: () => {
      const BS = ['Bb1', 'Bb1', 'C2', 'C2', 'D2', 'Eb2', 'F2', 'G1'], CH = [...K1_CH.slice(0, 7), 'G2 Bb2 D3'];
      return [
        hit('crash', 1, 0, 0, 'f'), hit('crash', 0, 4, 0, 'f'), bell('F4', 0, 'f'), bell('Bb3', 4, 'f'), hit('gong', 0, 7, 0, 'f'),
        ...seq('f ' + K1_DOWN, 'tpt', 0, { release: 0.3 }),
        ...seq('f ' + K1_DOWN, 'horn', 0, { release: 0.3 }),
        ...seq('f ' + K1_DOWN, 'vln', 0, { oct: 1, vib: 10 }),
        ...pads(CH, 'gmchoir', 0, { dyn: 'f' }),
        ...pads(CH.map(c => up(c, 1)), 'organ', 0, { dyn: 'mp', swell: 0 }),
        ...seq('mf ' + ['Bb2', 'G2', 'C3', 'F2', 'Bb2', 'Eb2', 'F2', 'G2'].map(monBar).join(' | '), 'tbn', 0, { release: 0.2 }),
        ...seq('f ' + BS.map(b => b + '.16').join(' '), 'tuba', 0, {}),
        ...pulse(BS, CH, 'f', { hard: true }),
        ...drums('X.......X.......|................|................|X.......X...X.X.', 'timp', 0, 8, { ks: [2, 3] }),
        ...hammer([0, 4, 7], ['Bb0+Bb1', 'D1+D2', 'G0+G1'], 'f'),
        ...stabs('................|................|................|................|................|................|................|X...X...X.......', [null, null, null, null, null, null, null, 'G3 Bb3 D4'], 'tptstac', 8, { dyn: 'ff' }),
      ];
    } },
    // the breather: a lone choir "ooh" on the knight's line, the piano answering, plucked cellos keeping the pulse;
    // the monster slams back in at the end
    { name: 'E · OOH', bars: 4, build: () => [
      ...seq('mp Bb4.4 F5.8 Eb5.2 D5.2 | C5.16 | Eb5.4 D5.4 C5.4 Bb4.4 | A4.12> r.4', 'gmoohs', 0, { attack: 0.3, release: 0.8 }),
      ...seq('r.16 | mp F5.4 Eb5.4 D5.4 C5.4 | r.16 | r.16', 'piano', 0, {}),
      ...arp(['Bb2', 'F2', 'Eb2', 'D2'], [0, -1, 0, -1, 0, -1, 0, -1], 'vcpizz', 0, { every: 2, dyn: 'mp' }),
      ...pads(['Bb2 D3 F3', 'F2 A2 C3', 'Eb3 G3 Bb3', 'D3 F#3 A3'], 'vla', 0, { dyn: 'p', oct: 1 }),
      ...seq('r.16 | r.16 | r.16 | r.8 ff G2.2^ Ab2.2^ A2.2^ Bb2.2/', 'tbn', 0, { release: 0.2 }),
      ...seq('r.16 | r.16 | r.16 | r.8 ff G1.2^ Ab1.2^ A1.2^ Bb1.2', 'tuba', 0, {}),
      ...hammer([3], ['G0+G1'], 'ff'),
      ...drums('................|................|................|........X.X.XXXX', 'odaiko', 0, 4, ODK),
    ] },
  ],
};

// THOLE · PHASE 2: written in G minor and played half a step up (tr 1), in 6/8.
const TR = 1;
const KHM = 'G4.3 D5.6 C5.1.5 Bb4.1.5 | A4.3 Bb4.3 G4.6 | C5.3 G5.6 F#5.1.5 G5.1.5 | A5.9 r.3 | G4.3 D5.6 C5.1.5 Bb4.1.5 | C5.3 D5.3 Bb4.6 | A4.3 C5.3 Bb4.3 A4.3 | G4.12';
const KHM_BASS = ['G1', 'Bb1', 'C2', 'D2', 'Eb2', 'Eb2', 'D2', 'G1'];
const KHM_CH = ['G2 Bb2 D3', 'G2 Bb2 D3', 'C3 Eb3 G3', 'D3 F#3 A3', 'Eb3 G3 Bb3', 'Eb3 G3 C4', 'D3 F#3 C4', 'G2 Bb2 D3'];
const ACC68 = [1.3, 0.6, 0.8, 0.65, 0.8, 0.6, 1.15, 0.6, 0.8, 0.65, 0.85, 0.7];
const drive68 = (bass, chords, dyn, o = {}) => [
  ...arp(bass, [0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0, 0], 'cbspic', 0, T({ every: 1, dyn, tr: TR, acc: ACC68, hold: 2 })),
  ...arp(chords, o.thin ? [0, -1, 1, -1, 2, -1, 0, -1, 1, -1, 2, -1] : [0, 0, 1, 0, 2, 0, 0, 0, 1, 0, 2, 1], 'vcspic', 0, T({ every: 1, dyn, tr: TR, acc: ACC68, hold: 1.5 })),
];
// the monster in 6/8: its figure on trombones, horns and tuba, a fast men's chant in stabs on its chords, the low
// piano on each bar, violins trembling
function war(R, o = {}) {
  const ch = R.map(r => { const m = midi(r); return `${r} ${nm(m + 3)} ${nm(m + 7)}`; }), bs = R.map(r => nm(midi(r) - 12));
  const d = (o.dyn || 'f') + ' ';
  return [
    ...seq(d + R.map(monBar68).join(' | '), 'tbn', 0, T({ tr: TR, release: 0.2 })),
    ...seq(d + R.map(monBar68).join(' | '), 'horn', 0, T({ tr: TR, release: 0.2, v: 0.9 })),
    ...seq(d + R.map(monBar68).join(' | '), 'tuba', 0, T({ tr: TR, oct: -1 })),
    ...stabs('X..x.xX..x.x|X..x.xX.xXxX', ch, 'gmchoir', R.length, { barLen: 12, dyn: o.dyn || 'f', tr: TR, len: 1.6 }),
    ...drive68(bs, ch, o.dyn || 'f'),
    ...hammer(R.map((_, i) => i), bs.map(b => `${nm(midi(b) - 12)}+${b}`), o.dyn || 'f', T({ tr: TR })),
    ...pads(ch.map(c => up(c, 2)), 'gmtrem', 0, T({ dyn: 'mf', tr: TR })),
    ...drums('X.....X.....', 'timp', 0, R.length, T({ ks: [2, 3] })),
    ...drums('X...........', 'odaiko', 0, R.length, T(ODK)),
  ];
}
// the knight's line in harmonic minor, whole: trumpets, violins, horns below, the full choir, organ, bells
const man = (o = {}) => [
  ...seq((o.dyn || 'f') + ' ' + KHM, 'tpt', 0, T({ tr: TR, release: 0.35 })),
  ...seq('f ' + KHM, 'vln', 0, T({ tr: TR, vib: 10 })),
  // the horns have no recordings between C4 and D5, so their F sharp to A flat drop an octave
  ...seq('f ' + KHM, 'horn', 0, T({ tr: TR, oct: -1, release: 0.35 })).map(e => e.m >= 66 && e.m <= 68 ? { ...e, m: e.m - 12 } : e),
  ...pads(KHM_CH, 'gmchoir', 0, T({ dyn: 'f', tr: TR })),
  ...pads(KHM_CH.map(c => up(c, 1)), 'gmchoir', 0, T({ dyn: 'mf', tr: TR })),
  ...pads(KHM_CH.map(c => up(c, 1)), 'organ', 0, T({ dyn: 'mp', tr: TR, swell: 0 })),
  ...pads(KHM_CH.map(c => up(c, 2)), 'gmtrem', 0, T({ dyn: 'mf', tr: TR })),
  ...seq('f ' + KHM_BASS.map(b => b + '.12').join(' '), 'tuba', 0, T({ tr: TR })),
  ...drive68(KHM_BASS, KHM_CH, o.dyn || 'f'),
  bell('G3', 0, 'f', T({ tr: TR })), bell('D4', 4, 'f', T({ tr: TR })),
  ...drums('X.....X.....|............|............|X.....X.X.X.', 'timp', 0, 8, T({ ks: [2, 3] })),
  ...hammer([0, 4], ['G0+G1', 'Eb1+Eb2'], 'f', T({ tr: TR })),
];
const THOLE2_MIX = { ...THOLE_MIX, gmchoir: 0.32, tpt: 0.32, horn: 0.46 };
SONGS['boss-thole-2'] = {
  title: 'THOLE · PHASE 2', name: 'The Thing Inside', info: 'A flat harmonic minor · 6/8 · 168 bpm · fast men\'s chant, full choir, snarling trombones and horns, trumpets, high violins, organ, hammering strings, low piano, timpani, tubular bells', bpm: 168, barLen: 12, cls: 'thole', loop: 1, gain: 0.8,
  insts: Object.keys(THOLE2_MIX), mix: THOLE2_MIX,
  // the rise on A flat: the choir swelling, a bell on each bar, trumpets trying the knight's line a step higher each
  // bar while the monster's half steps climb under them and take the last bar
  rise: { bars: 3, build: () => [
    ...rise('Ab1', 3, { barLen: 12 }),
    ...seq('p Ab2+Eb3+Ab3.36<', 'gmchoir', 0, T({ attack: 0.5 })),
    bell('Ab3', 0, 'mf', T()), bell('Eb4', 1, 'f', T()), bell('Ab4', 2, 'ff', T()),
    ...seq('f Ab4.3 Eb5.6 Db5.1.5 B4.1.5 | Bb4.3 F5.6 Eb5.1.5 Db5.1.5 | ff C5.3 G5.3 Ab5.3 B5.3', 'tpt', 0, T({ release: 0.3 })),
    ...seq('r.12 | r.12 | f Ab2.1.5 A2.1.5 Bb2.1.5 B2.1.5 C3.1.5 Db3.1.5 D3.1.5 Eb3.1.5', 'tbnstac', 0, T()),
  ] },
  sections: [
    // the blow with the full choir and bells, the monster's figure straight after it
    { name: 'IMPACT', bars: 2, build: () => [
      ...impact('Ab1', 0, { barLen: 12 }),
      ...seq('ff G2+D3+G3+Bb3+D4.12> | r.12', 'gmchoir', 0, T({ tr: TR })),
      bell('G3', 0, 'ff', T({ tr: TR })), bell('D4', 0, 'ff', T({ tr: TR })),
      ...drive68(['G1', 'G1'], ['G2 Bb2 D3', 'G2 Bb2 D3'], 'ff'),
      ...seq('r.12 | ff ' + monBar68('G2'), 'tbn', 0, T({ tr: TR, release: 0.2 })),
      ...seq('r.12 | ff ' + monBar68('G2'), 'horn', 0, T({ tr: TR, release: 0.2 })),
    ] },
    // the monster has taken over: its figure climbing every two bars, the fast chant, the low piano, timpani
    { name: 'WAR', bars: 8, build: () => [hit('crash', 1, 0, 0, 'ff', T()), hit('crash', 0, 4, 0, 'f', T()), ...war(['G2', 'G2', 'Ab2', 'G2', 'Bb2', 'G2', 'C3', 'Db3'])] },
    // the knight in harmonic minor, in pieces: violins take a bar of his line, then the monster's figure and the
    // chant cut it off for a bar
    { name: 'FRAGMENTS', bars: 8, build: () => [
      hit('crash', 0, 0, 0, 'f', T()), bell('G3', 0, 'f', T({ tr: TR })), bell('D4', 4, 'f', T({ tr: TR })),
      ...seq('f G4.3 D5.6 C5.1.5 Bb4.1.5 | r.12 | A4.3 Eb5.6 D5.1.5 C5.1.5 | r.12 | C5.3 G5.6 F#5.1.5 Eb5.1.5 | r.12 | D5.3 Eb5.3 F#5.3 G5.3 | D5.12>', 'vln', 0, T({ tr: TR, vib: 12 })),
      ...seq('mf G4.3 D5.6 C5.1.5 Bb4.1.5 | r.12 | A4.3 Eb5.6 D5.1.5 C5.1.5 | r.12 | C5.3 G5.6 F#5.1.5 Eb5.1.5 | r.12 | D5.3 Eb5.3 F#5.3 G5.3 | D5.12>', 'gmoohs', 0, T({ tr: TR, attack: 0.2 })),
      ...seq('r.12 | f ' + monBar68('G2') + ' | r.12 | ' + monBar68('A2') + ' | r.12 | ' + monBar68('C3') + ' | r.12 | r.12', 'tbn', 0, T({ tr: TR, release: 0.2 })),
      ...stabs('............|X..x.xX..x.x|............|X..x.xX..x.x|............|X..x.xX..x.x|............|............', [null, 'G2 Bb2 D3', null, 'A2 C3 Eb3', null, 'C3 Eb3 G3', null, null], 'gmchoir', 8, { barLen: 12, dyn: 'f', tr: TR, len: 1.6 }),
      ...pads(['G3 Bb3 D4', null, 'F#3 A3 C4', null, 'C4 Eb4 G4', null, 'D4 F#4 A4', 'D4 F#4 A4'], 'gmtrem', 0, T({ dyn: 'mf', tr: TR })),
      ...pads(['G2 Bb2 D3', 'G2 Bb2 D3', 'F#2 A2 D3', 'A2 C3 Eb3', 'C3 Eb3 G3', 'C3 Eb3 G3', 'D3 F#3 A3', 'D3 F#3 A3'], 'organ', 0, T({ dyn: 'mp', tr: TR, swell: 0, oct: 1 })),
      ...drive68(['G1', 'G1', 'F#1', 'A1', 'C2', 'C2', 'D2', 'D2'], ['G2 Bb2 D3', 'G2 Bb2 D3', 'F#2 A2 D3', 'A2 C3 Eb3', 'C3 Eb3 G3', 'C3 Eb3 G3', 'D3 F#3 A3', 'D3 F#3 A3'], 'f'),
      ...drums('X...........|X.....X.....', 'timp', 0, 8, T({ ks: [2, 3] })),
    ] },
    // the monster climbing a half step a bar, timpani rolls, bells, into the knight's return
    { name: 'FRENZY', bars: 8, build: () => [
      hit('crash', 1, 0, 0, 'ff', T()), hit('gong', 0, 0, 0, 'f', T()), hit('crash', 0, 4, 0, 'ff', T()),
      bell('G3', 0, 'ff', T({ tr: TR })), bell('C4', 4, 'ff', T({ tr: TR })),
      ...war(['G2', 'Ab2', 'A2', 'Bb2', 'B2', 'C3', 'Db3', 'D3'], { dyn: 'ff' }),
      hit('timproll', 1, 3, 0, 'f', T()), hit('timproll', 1, 6, 0, 'ff', T()),
    ] },
    // the knight's line whole, in harmonic minor, twice: trumpets, violins and horns with the full choir and organ;
    // the second time a lone choir "ooh" above it
    { name: 'THE MAN', bars: 16, build: () => [
      hit('crash', 1, 0, 0, 'ff', T()), hit('gong', 0, 0, 0, 'mf', T()), hit('crash', 0, 8, 0, 'ff', T()),
      ...man(), ...at(man({ dyn: 'ff' }), 8, 12),
      ...seq('r.12 | r.12 | r.12 | r.12 | r.12 | r.12 | r.12 | r.12 | f D6.12 | D6.12 | Eb6.12 | D6.12 | Bb5.12 | C6.12 | A5.12 | Bb5.12', 'gmoohs', 0, T({ tr: TR, attack: 0.3 })),
    ] },
    // the monster again, louder, its figure from the bottom
    { name: 'WAR II', bars: 8, build: () => [hit('crash', 1, 0, 0, 'ff', T()), hit('crash', 0, 4, 0, 'ff', T()), ...war(['G2', 'G2', 'Ab2', 'Ab2', 'Bb2', 'Bb2', 'C3', 'D3'], { dyn: 'ff' })] },
  ],
};
})();

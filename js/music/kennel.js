'use strict';
// The Ashen Kennel: its floors' fight theme and quiet theme, and Ashfang's two phases. See core/score.js.
// Written to the FromSoftware rules in docs/plan/13-score.md: harmonic minor, long melodies restated with new
// scoring, the bass moving by step, choir as block chords, percussion that punctuates instead of grooving.
(() => {
const { midi, DYN, seq, arp, pads, drums, hit, rise, impact } = Mu;
const NM = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const nm = m => NM[m % 12] + (Math.floor(m / 12) - 1);
const T = (o = {}) => ({ barLen: 12, ...o });
const at = (evs, bars, bl = 12) => evs.map(e => ({ ...e, t: e.t + bars * bl }));
// the tuba's low end: notes under F1 go up an octave; fit: notes above `hi` go down one
const tubaNote = b => midi(b) < 29 ? nm(midi(b) + 12) : b;
const fit = (evs, hi) => evs.map(e => e.m > hi ? { ...e, m: e.m - 12 } : e);
const up = (ch, n) => ch && ch.split(' ').map(x => nm(midi(x) + 12 * n)).join(' ');
// Short chords on a pattern ('X' hard, 'x' softer, '.' nothing; a bar a '|'), one chord a bar (null for none)
function stabs(pat, chords, inst, bars, o = {}) {
  const bl = o.barLen || 16, ps = pat.split('|'), out = [], v = DYN[o.dyn || 'f'] * (o.v || 1);
  for (let b = 0; b < bars; b++) {
    const p = ps[b % ps.length], ch = Array.isArray(chords) ? chords[b % chords.length] : chords;
    if (ch) for (let i = 0; i < p.length; i++) if (p[i] !== '.') for (const n of ch.split(' ')) out.push({ t: b * bl + i, inst, m: midi(n) + (o.tr || 0), len: o.len || 1.5, v: v * (p[i] === 'X' ? 1.15 : 0.85), swell: 0, o });
  }
  return out;
}
const ODK = { ks: [3, 2, 0, 1] };

// A floor's quiet theme while exploring: 60 bpm, three 10-bar passages over a drone on the gate's tonic, with long
// silences; a fragment of the gate's tune on solo violin or piano now and then, a choir "ooh" swelling twice a
// loop, a far bell, and one far timpani note. h: tonic (low, like 'A1'), fifth and six (the notes a fifth and a
// minor sixth above it, an octave up), frag (two 2-bar violin lines), pfrag (a 2-bar piano line), ooh (two 4-bar
// lines), bell (a tubular-bell note)
function hush(h) {
  const t = midi(h.tonic), T8 = nm(t + 12);
  const mix = { cb: 0.42, vc: 0.3, vla: 0.22, vln: 0.32, gmoohs: 0.28, gmtubes: 0.28, piano: 0.4, rin: 0.3, timp: 0.4, gmtrem: 0.16 };
  return {
    title: h.title, name: h.name, info: h.info, bpm: 60, barLen: 16, cls: 'floor', loop: 1, amb: 'cave', in: 3, out: 3, gain: 0.72,
    insts: Object.keys(mix), mix,
    sections: [
      { name: 'INTRO', bars: 1, build: () => [...seq(`ppp ${h.tonic}.16<`, 'cb', 0, { attack: 2 })] },
      // the drone, a violin fragment, a far bell
      { name: 'I', bars: 10, build: () => [
        ...seq(`pp ${h.tonic}.160`, 'cb', 0, { attack: 2, release: 2 }),
        ...seq(`ppp ${T8}+${h.fifth}.160`, 'vc', 0, { attack: 3, release: 2 }),
        ...seq('mp ' + h.frag[0], 'vln', 2, { vib: 12, release: 1 }),
        ...seq(`pp ${h.bell}.16`, 'gmtubes', 7, {}),
      ] },
      // the drone darkens (the minor sixth over the tonic), a choir "ooh" swells and fades, the piano answers
      { name: 'II', bars: 10, build: () => [
        ...seq(`pp ${h.tonic}.160`, 'cb', 0, { attack: 2, release: 2 }),
        ...seq(`ppp ${T8}+${h.six}.80 ${T8}+${h.fifth}.80`, 'vc', 0, { attack: 3, release: 2 }),
        ...seq(h.ooh[0], 'gmoohs', 2, { attack: 1.5, release: 2 }),
        ...seq('p ' + h.pfrag, 'piano', 7, {}),
      ] },
      // a far small bell, one far timpani note, the violin higher, a second "ooh", a high shimmer at the end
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

// ---------------------------------------------------------------------------------------------------------------
// GATE FLOORS · "Gate Hunt". A harmonic minor, 6/8, 152 bpm. Low strings drive in spiccato sixteenths (accents on
// the two big beats) under a long violin melody that the trumpets and trombones restate later. No backbeat: the
// giant drum marks each chord, timpani and tubular bells mark the phrases, tutti stabs (brass and a low piano
// octave) end them. The escalation brings in the men's choir as block chords with the brass, a Neapolitan B flat
// and a diminished seventh. Same key as before, new piece.
const K_MEL = 'E4.3 A4.3 C5.3 B4.3 | A4.6 G#4.6 | F4.3 A4.3 D5.3 C5.3 | B4.12 | E4.3 A4.3 C5.3 E5.3 | F5.6 E5.3 D5.3 | C5.3 B4.3 A4.3 G#4.3 | A4.12 | F4.3 A4.3 D5.3 F5.3 | E5.6 C5.6 | D5.3 B4.3 G#4.3 F4.3 | E4.12 | A4.3 C5.3 E5.3 A5.3 | G#5.6 F5.6 | E5.3 D5.3 C5.3 B4.3 | A4.12';
const K_BASS = ['A1', 'G#1', 'F1', 'E1', 'A1', 'F1', 'E1', 'A1', 'D2', 'C2', 'B1', 'E1', 'A1', 'B1', 'E1', 'A1'];
const K_CH = ['A2 C3 E3', 'G#2 B2 E3', 'F2 A2 D3', 'G#2 B2 E3', 'A2 C3 E3', 'A2 D3 F3', 'G#2 B2 E3', 'A2 C3 E3', 'A2 D3 F3', 'A2 C3 E3', 'G#2 B2 D3 F3', 'G#2 B2 E3', 'A2 C3 E3', 'G#2 B2 D3 F3', 'G#2 B2 D3 E3', 'A2 C3 E3'];
const ACC68 = [1.3, 0.6, 0.8, 0.65, 0.8, 0.6, 1.15, 0.6, 0.8, 0.65, 0.85, 0.7];
// the drive in 6/8: basses on the eighths, cellos in sixteenths
function drive68(bass, chords, dyn, o = {}) {
  return [
    ...arp(bass, [0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0, 0], 'cbspic', 0, T({ every: 1, dyn, tr: o.tr, acc: ACC68, hold: 2 })),
    ...arp(chords.map(c => c && up(c, o.vcUp || 0)), o.thin ? [0, -1, 1, -1, 2, -1, 0, -1, 1, -1, 2, -1] : [0, 0, 1, 0, 2, 0, 0, 0, 1, 0, 2, 1], o.pizz ? 'vcpizz' : 'vcspic', 0, T({ every: 1, dyn, tr: o.tr, acc: ACC68, hold: 1.5 })),
  ];
}
const pianoHammer = (bars, notes, dyn = 'f', o = {}) => bars.flatMap((b, i) => seq(`${dyn} ${notes[i]}.12>`, 'piano', b, T(o)));
const KEN_MIX = { cbspic: 0.55, vcspic: 0.3, vcpizz: 0.4, vln: 0.36, vla: 0.26, vc: 0.36, cb: 0.48, gmtrem: 0.22, horn: 0.42, tbn: 0.42, tbnstac: 0.36, tpt: 0.3, tptstac: 0.26, tuba: 0.38, gmchoir: 0.3, piano: 0.42, timp: 0.5, timproll: 0.4, odaiko: 0.2, gmtubes: 0.3, crash: 0.22, cym: 0.28 };
SONGS['gate-kennel'] = {
  title: 'GATE FLOORS', name: 'Gate Hunt', info: 'A harmonic minor · 6/8 · 152 bpm · violins, driving low strings, trumpets, trombones, men\'s choir, low piano, timpani, tubular bells, giant drum', bpm: 152, barLen: 12, cls: 'floor', loop: 1, gain: 0.76, in: 1.5, out: 4,
  insts: Object.keys(KEN_MIX), mix: KEN_MIX,
  sections: [
    // a low piano octave and a timpani roll, then the drive starting
    { name: 'INTRO', bars: 2, build: () => [
      ...pianoHammer([0], ['A0+A1'], 'f'), hit('timproll', 1, 0, 0, 'mf', T()),
      ...drive68([null, 'A1'], [null, 'A2 C3 E3'], 'mf'),
      ...seq('p A2+E3.24<', 'tbn', 0, T({ attack: 0.5 })),
      ...drums('............|X.....X..XXX', 'odaiko', 0, 2, T(ODK)),
    ] },
    // the melody on violins over the drive; the giant drum on each chord; tutti stabs ending each phrase
    { name: 'HUNT', bars: 16, build: () => [
      hit('crash', 0, 0, 0, 'mf', T()), seq('mp A4.12', 'gmtubes', 0, T())[0], seq('mp E4.12', 'gmtubes', 8, T())[0],
      ...drive68(K_BASS, K_CH, 'mf'),
      ...seq('mf ' + K_MEL, 'vln', 0, T({ release: 0.25 })),
      ...seq('mp ' + K_MEL, 'vla', 0, T({ oct: -1, v: 0.7, release: 0.25 })),
      ...pads(K_CH, 'horn', 0, T({ dyn: 'p' })),
      ...seq('mp ' + K_BASS.map(b => b + '.12').join(' '), 'cb', 0, T()),
      ...drums('X...........', 'odaiko', 0, 16, T(ODK)),
      ...drums('X...........|............|............|............', 'timp', 0, 16, T({ ks: [2, 0] })),
      ...stabs('............|............|............|X.....X.....', [null, null, null, 'G#2 E3 B3'], 'tbnstac', 16, { barLen: 12, dyn: 'f' }),
      ...pianoHammer([3, 7, 11, 15], ['E1+E2', 'A0+A1', 'E1+E2', 'A0+A1']),
      hit('timproll', 0, 14, 0, 'mf', T()),
    ] },
    // the escalation: men's choir and trombones in block chords (A minor, the Neapolitan B flat, E, a diminished
    // seventh), stabs on the big beats with the low piano and timpani, violin tremolo high, the opening of the
    // melody on horns
    { name: 'ESCALATION', bars: 8, build: () => {
      const CH = ['A2 C3 E3', 'Bb2 D3 F3', 'G#2 B2 E3', 'A2 C3 E3', 'A2 C3 F3', 'G#2 B2 D3 F3', 'G#2 B2 E3', 'G#2 B2 D3 E3'], BS = ['A1', 'D2', 'E1', 'A1', 'F1', 'B1', 'E1', 'E1'];
      return [
        hit('crash', 1, 0, 0, 'f', T()), hit('cym', 1, 6, 0, 'mf', T()),
        ...pads(CH, 'gmchoir', 0, T({ dyn: 'mf', swell: 0 })),
        ...pads(CH, 'tbn', 0, T({ dyn: 'mf', swell: 0 })),
        ...seq('f ' + BS.map(b => tubaNote(b) + '.12').join(' '), 'tuba', 0, T()),
        ...drive68(BS, CH, 'f'),
        ...stabs('X.....X.....|X.....X..X..', CH.map(c => up(c, 1)), 'tptstac', 8, { barLen: 12, dyn: 'f' }),
        ...drums('X.....X.....|X.....X..X..', 'timp', 0, 8, T({ ks: [2, 3] })),
        ...pianoHammer([0, 1, 2, 3, 4, 5, 6, 7], BS.map(b => `${nm(midi(b) - 12)}+${b}`), 'f'),
        ...pads(CH.map(c => up(c, 2)), 'gmtrem', 0, T({ dyn: 'mp' })),
        ...seq('mf E3.3 A3.3 C4.3 B3.3 | A3.12 | r.12 | r.12 | f F3.3 A3.3 D4.3 C4.3 | B3.12 | r.12 | r.12', 'horn', 0, T({ release: 0.3 })),
        seq('f A4.12', 'gmtubes', 0, T())[0], seq('f E4.12', 'gmtubes', 4, T())[0],
        hit('timproll', 1, 7, 0, 'f', T()),
      ];
    } },
    // the melody again on trumpets with violins, trombones an octave below, the choir doubling the horns' chords
    { name: 'HUNT · FULL', bars: 16, build: () => [
      hit('crash', 1, 0, 0, 'f', T()), hit('crash', 0, 8, 0, 'f', T()),
      ...[0, 4, 8, 12].map(b => seq('f ' + (b % 8 ? 'E4' : 'A4') + '.12', 'gmtubes', b, T())[0]),
      ...drive68(K_BASS, K_CH, 'f'),
      ...seq('f ' + K_MEL, 'tpt', 0, T({ release: 0.25 })),
      ...seq('f ' + K_MEL, 'vln', 0, T({ release: 0.25 })),
      ...seq('mf ' + K_MEL, 'tbn', 0, T({ oct: -1, release: 0.25 })),
      ...pads(K_CH, 'horn', 0, T({ dyn: 'mf' })),
      ...pads(K_CH, 'gmchoir', 0, T({ dyn: 'mp' })),
      ...seq('f ' + K_BASS.map(b => tubaNote(b) + '.12').join(' '), 'tuba', 0, T()),
      ...drums('X...........', 'odaiko', 0, 16, T(ODK)),
      ...drums('X.....X.....|............|............|............', 'timp', 0, 16, T({ ks: [2, 3] })),
      ...stabs('............|............|............|X.....X.....', [null, null, null, 'G#3 E4 B4'], 'tptstac', 16, { barLen: 12, dyn: 'f' }),
      ...pianoHammer([3, 7, 11, 15], ['E1+E2', 'A0+A1', 'E1+E2', 'A0+A1']),
      hit('timproll', 1, 14, 0, 'f', T()),
    ] },
    // a turn: diminished sevenths climbing in the strings over a timpani roll, back into the hunt
    { name: 'TURN', bars: 4, build: () => [
      ...pads(['G#3 B3 D4 F4', 'A3 C4 Eb4 F#4', 'B3 D4 F4 G#4', 'G#3 B3 D4 E4'], 'gmtrem', 0, T({ dyn: 'mf' })),
      ...drive68(['E1', 'E1', 'E1', 'E1'], ['G#2 B2 D3', 'A2 C3 Eb3', 'B2 D3 F3', 'G#2 B2 E3'], 'mf', { thin: true }),
      ...pads(['G#2 B2 D3 F3', 'A2 C3 Eb3 F#3', 'B2 D3 F3 G#3', 'G#2 B2 D3 E3'], 'gmchoir', 0, T({ dyn: 'mp' })),
      hit('timproll', 0, 2, 0, 'mf', T()), ...drums('X...........|............|............|X.....X.XXXX', 'odaiko', 0, 4, T(ODK)),
    ] },
  ],
};

SONGS['gate-kennel-hush'] = hush({
  title: 'GATE FLOORS · QUIET', name: 'Ash Hush', info: 'A minor · 60 bpm · a low drone, solo violin, choir oohs, piano, far bells, the cave',
  tonic: 'A1', fifth: 'E3', six: 'F3', bell: 'E4',
  frag: ['E4.4 A4.4 C5.4 B4.4 | A4.8 G#4.8>', 'F4.4 A4.4 D5.4 C5.4 | B4.16>'],
  pfrag: 'E5.4 A5.4 C6.4 B5.4 | A5.16',
  ooh: ['pp E4.32< mp E4.16 F4.16>', 'pp C5.32< B4.32>'],
});

// ---------------------------------------------------------------------------------------------------------------
// ASHFANG · "Ash and Chain". D harmonic minor, 3/4, 156 bpm (Sif's lope). One long melody, its first notes a howl
// (a fourth up into a long note), told four ways: on violins over a loping low-string ostinato; then the men's
// choir chanting block chords with the trombones in D Phrygian dominant (D, E flat, the diminished seventh) under
// stabs and the howl on low horns; then trumpets and trombones on the melody with violins, the choir doubling the
// horns; then a thin passage, a lone choir "ooh" and the piano. The bass walks by step (D, C sharp, D, B flat,
// A...), the Neapolitan E flat comes before the last cadence. Percussion only marks: timpani and tubular bells on
// the phrases, a low piano octave and tutti stabs, the giant drum on the downbeats of the chant.
// Phase 2 (ASHFANG · PHASE 2) is a new cue in 6/8 at 172 bpm, half a step up (E flat harmonic minor): hammering
// strings, a fast men's chant in stabs, the melody back in 6/8 with the choir at its fullest and violins high,
// the howl climbing, and the hunter's call once.
const A_MEL = 'A4.4 D5.8 | C#5.4 D5.4 E5.4 | F5.8 E5.4 | D5.12 | A4.4 F5.8 | E5.4 D5.4 C#5.4 | D5.4 Bb4.4 G4.4 | A4.12 | Bb4.4 G5.8 | F5.4 E5.4 D5.4 | C#5.4 E5.4 A5.4 | G5.8 F5.4 | E5.4 G5.4 Bb5.4 | Bb5.4 G5.4 Eb5.4 | D5.8 C#5.4 | D5.12';
const A_BASS = ['D2', 'C#2', 'D2', 'Bb1', 'A1', 'A1', 'Bb1', 'A1', 'G1', 'F1', 'E1', 'F1', 'G1', 'G1', 'A1', 'D2'];
const A_CH = ['D3 F3 A3', 'C#3 E3 A3', 'D3 F3 A3', 'D3 F3 Bb3', 'D3 F3 A3', 'C#3 E3 A3', 'D3 G3 Bb3', 'C#3 E3 A3', 'D3 G3 Bb3', 'D3 F3 A3', 'C#3 E3 A3', 'D3 F3 A3', 'C#3 E3 Bb3', 'Eb3 G3 Bb3', 'C#3 E3 A3', 'D3 F3 A3'];
// the 3/4 lope: basses on beats one and three, cellos in sixteenths (o.pizz plucked eighths)
const LOPE_ACC = [1.3, 0.6, 0.8, 0.7, 1, 0.6, 0.8, 0.7, 1.1, 0.6, 0.85, 0.75];
const lope = (bass, chords, dyn, o = {}) => [
  ...arp(bass, [0, -1, -1, -1, -1, -1, -1, -1, 0, -1, 0, -1], 'cbspic', 0, T({ every: 1, dyn, tr: o.tr, acc: LOPE_ACC, hold: 2 })),
  ...(o.pizz ? arp(chords, [0, -1, 1, -1, 2, -1, 1, -1, 2, -1, 1, -1], 'vcpizz', 0, T({ every: 1, dyn, tr: o.tr }))
    : arp(chords, [0, -1, 1, 2, 1, -1, 2, 1, 0, -1, 1, 2], 'vcspic', 0, T({ every: 1, dyn, tr: o.tr, acc: LOPE_ACC, hold: 1.5 }))),
];
const A_PB = A_BASS.map(b => `${nm(midi(b) - 12)}+${b}`);
const ASH_MIX = { vln: 0.36, vla: 0.26, vc: 0.38, cb: 0.48, cbspic: 0.55, vcspic: 0.3, vcpizz: 0.4, vctrem: 0.32, gmtrem: 0.22, horn: 0.44, tbn: 0.42, tbnstac: 0.36, tpt: 0.3, tptstac: 0.26, tuba: 0.38, gmchoir: 0.3, gmoohs: 0.3, piano: 0.42, timp: 0.5, timproll: 0.4, odaiko: 0.22, gmtubes: 0.3, crash: 0.22, cym: 0.28, gong: 0.4, vlaspic: 0.26, snare: 0.18, bdrum: 0.3 };
SONGS['boss-ashfang'] = {
  title: 'ASHFANG', name: 'Ash and Chain', info: 'D harmonic minor · 3/4 · 156 bpm · violins, trumpets, trombones, horns, men\'s choir, choir oohs, piano, loping low strings, timpani, tubular bells', bpm: 156, barLen: 12, cls: 'ash', loop: 1, gain: 0.78, p2: 'boss-ashfang-2',
  insts: Object.keys(ASH_MIX), mix: ASH_MIX,
  sections: [
    // a far bell and a low pedal, the howl on a lone violin, then a timpani roll and the lope starting
    { name: 'INTRO', bars: 4, build: () => [
      seq('p D4.12', 'gmtubes', 0, T())[0],
      ...seq('pp D2.48<', 'cb', 0, T({ attack: 1 })),
      ...seq('r.12 | mp A4.4 D5.8 | C#5.4 Bb4.4 A4.4 | r.12', 'vln', 0, T({ vib: 14, v: 0.85 })),
      hit('timproll', 0, 2, 0, 'mf', T()),
      ...pianoHammer([3], ['D1+D2'], 'f'),
      ...lope([null, null, null, 'D2'], [null, null, null, 'D3 F3 A3'], 'mp'),
    ] },
    // the melody on violins over the lope, horns soft; timpani and a low piano octave on each phrase
    { name: 'A · VIOLINS', bars: 16, build: () => [
      seq('mp D4.12', 'gmtubes', 0, T())[0], seq('mp A3.12', 'gmtubes', 8, T())[0],
      ...lope(A_BASS, A_CH, 'mf'),
      ...seq('mf ' + A_MEL, 'vln', 0, T({ vib: 10, release: 0.3 })),
      ...pads(A_CH.map(c => up(c, 1)), 'vla', 0, T({ dyn: 'p' })),
      ...pads([null, null, null, null, null, null, null, null, ...A_CH.slice(8)], 'horn', 0, T({ dyn: 'p' })),
      ...seq('mp ' + A_BASS.map(b => b + '.12').join(' '), 'cb', 0, T()),
      ...drums('X...........|............|............|............', 'timp', 0, 16, T({ ks: [2, 0] })),
      ...pianoHammer([0, 4, 8, 12], [A_PB[0], A_PB[4], A_PB[8], A_PB[12]], 'mf'),
      ...stabs('............|............|............|............|............|............|............|X...X.......', [null, null, null, null, null, null, null, 'C#3 A3'], 'tbnstac', 16, { barLen: 12, dyn: 'f' }),
      hit('timproll', 0, 14, 0, 'mf', T()),
    ] },
    // the chain: men's choir and trombones in block chords in D Phrygian dominant, tutti stabs with the low piano
    // and timpani, the giant drum on each downbeat, violin tremolo high, the howl on low horns
    { name: 'B · CHANT', bars: 8, build: () => {
      const CH = ['D3 F#3 A3', 'Eb3 G3 Bb3', 'D3 F#3 A3', 'C#3 E3 G3 Bb3', 'D3 F#3 A3', 'Eb3 G3 Bb3', 'D3 F3 Bb3', 'C#3 E3 A3'], BS = ['D2', 'Eb2', 'D2', 'C#2', 'D2', 'Eb2', 'D2', 'C#2'];
      return [
        hit('crash', 1, 0, 0, 'f', T()), hit('gong', 1, 0, 0, 'mf', T()),
        ...pads(CH, 'gmchoir', 0, T({ dyn: 'mf', swell: 0 })),
        ...pads(CH, 'tbn', 0, T({ dyn: 'mf', swell: 0 })),
        ...seq('f ' + BS.map(b => tubaNote(b) + '.12').join(' '), 'tuba', 0, T()),
        ...lope(BS, CH, 'f'),
        ...stabs('X.......X...', CH.map(c => up(c, 1)), 'tptstac', 8, { barLen: 12, dyn: 'f' }),
        ...pianoHammer([0, 1, 2, 3, 4, 5, 6, 7], BS.map(b => `${nm(midi(b) - 12)}+${b}`), 'f'),
        ...drums('X.......X...|X.......X.X.', 'timp', 0, 8, T({ ks: [2, 3] })),
        ...drums('X...........', 'odaiko', 0, 8, T(ODK)),
        ...pads(CH.map(c => up(c, 2)), 'gmtrem', 0, T({ dyn: 'mp' })),
        ...seq('mf A2.4 D3.8/ | r.12 | Bb2.4 Eb3.8/ | r.12 | f A2.4 D3.8/ | r.12 | Bb2.4 Eb3.8/ | E3.12_', 'horn', 0, T({ release: 0.4, breath: 0.15 })),
        hit('timproll', 1, 7, 0, 'f', T()),
      ];
    } },
    // the melody on trumpets and violins, trombones an octave below, the choir doubling the horns' chords; bells and
    // timpani on the phrases, stabs at the ends
    { name: 'A · BRASS AND CHOIR', bars: 16, build: () => [
      hit('crash', 1, 0, 0, 'f', T()), hit('crash', 0, 8, 0, 'f', T()),
      ...[0, 4, 8, 12].map(b => seq('f ' + (b % 8 ? 'A3' : 'D4') + '.12', 'gmtubes', b, T())[0]),
      ...lope(A_BASS, A_CH, 'f'),
      ...seq('f ' + A_MEL, 'tpt', 0, T({ release: 0.3 })),
      ...seq('f ' + A_MEL, 'vln', 0, T({ vib: 10, release: 0.3 })),
      ...fit(seq('mf ' + A_MEL, 'tbn', 0, T({ oct: -1, release: 0.3 })), 70),
      ...pads(A_CH, 'horn', 0, T({ dyn: 'mf' })),
      ...pads(A_CH, 'gmchoir', 0, T({ dyn: 'mf' })),
      ...seq('f ' + A_BASS.map(b => tubaNote(b) + '.12').join(' '), 'tuba', 0, T()),
      ...drums('X.......X...|............|............|............', 'timp', 0, 16, T({ ks: [2, 3] })),
      ...pianoHammer([0, 4, 8, 12], [A_PB[0], A_PB[4], A_PB[8], A_PB[12]], 'f'),
      ...stabs('............|............|............|X...X.......', [null, null, null, 'C#3 E3 A3'], 'tbnstac', 16, { barLen: 12, dyn: 'f' }),
      hit('timproll', 1, 6, 0, 'f', T()), hit('timproll', 1, 14, 0, 'f', T()),
    ] },
    // the breather, same pulse: plucked cellos, low strings held, a lone choir "ooh", the piano answering high; a
    // timpani roll back in
    { name: 'C · OOH', bars: 8, build: () => {
      const CH = ['D3 F3 A3', 'C#3 E3 A3', 'D3 F3 A3', 'D3 F3 Bb3', 'D3 G3 Bb3', 'C#3 E3 A3', 'D3 F3 A3', 'C#3 E3 A3'], BS = ['D2', 'C#2', 'D2', 'Bb1', 'Bb1', 'A1', 'D2', 'A1'];
      return [
        seq('p D4.12', 'gmtubes', 0, T())[0],
        ...lope(BS, CH, 'mp', { pizz: true }),
        ...pads(CH, 'vla', 0, T({ dyn: 'p' })),
        ...seq('mp ' + BS.map(b => b + '.12').join(' '), 'cb', 0, T()),
        ...seq('mp F5.12 | E5.12 | F5.8 G5.4 | F5.12 | D5.12 | C#5.12 | D5.8 E5.4 | C#5.12>', 'gmoohs', 0, T({ attack: 0.3, release: 0.8 })),
        ...seq('r.12 | r.12 | mp A5.4 D6.8 | r.12 | r.12 | r.12 | Bb5.4 A5.4 G5.4 | A5.12', 'piano', 0, T()),
        hit('timproll', 0, 6, 0, 'mf', T()),
        ...drums('............|............|............|............|............|............|............|X.....X.XXXX', 'odaiko', 0, 8, T(ODK)),
      ];
    } },
  ],
};

// ASHFANG · PHASE 2: written in D and played half a step up (tr 1), in 6/8.
const TR = 1;
const A_MEL68 = 'A4.2 D5.10 | C#5.6 E5.6 | F5.6 E5.3 D5.3 | D5.12 | A4.2 F5.10 | E5.6 C#5.6 | D5.3 Bb4.3 G4.6 | A4.12 | Bb4.2 G5.10 | F5.6 D5.6 | C#5.3 E5.3 A5.6 | G5.6 F5.6 | E5.3 G5.3 Bb5.6 | Bb5.3 G5.3 Eb5.6 | D5.6 C#5.6 | D5.12';
const ASH2_MIX = { ...ASH_MIX, gmchoir: 0.34, tpt: 0.32 };
SONGS['boss-ashfang-2'] = {
  title: 'ASHFANG · PHASE 2', name: 'Ash and Chain (unbound)', info: 'E flat harmonic minor · 6/8 · 172 bpm · full choir, trumpets, trombones, horns, high violins, hammering low strings, low piano, timpani, tubular bells, giant drum', bpm: 172, barLen: 12, cls: 'ash', loop: 1, gain: 0.72,
  insts: Object.keys(ASH2_MIX), mix: ASH2_MIX,
  // a drop then a hit: one bar of a lone violin howl over cello tremolo, then the build with the choir swelling,
  // bells on each bar and the howl on trumpets coming faster
  rise: { bars: 3, build: () => [
    ...seq('mp Eb2+Bb2.12<', 'vctrem', 0, T({ attack: 0.2 })),
    ...seq('mf Bb4.3 Eb5.9', 'vln', 0, T({ vib: 16 })),
    ...at(rise('Eb2', 2, { barLen: 12 }), 1),
    ...seq('r.12 mf Eb3+Bb3+Eb4.24<', 'gmchoir', 0, T({ attack: 0.3 })),
    seq('f Eb4.12', 'gmtubes', 1, T())[0], seq('ff Bb4.12', 'gmtubes', 2, T())[0],
    ...seq('r.12 | f Bb4.2 Eb5.6/ Db5.2 B4.2 | ff Bb4.1 Eb5.2/ Db5.1 Bb4.1 Eb5.2/ Db5.1 Bb4.1 Eb5.1 F5.1 Gb5.1', 'tpt', 0, T({ release: 0.2 })),
  ] },
  sections: [
    // the blow with the full choir and bells, and the hammering strings straight after it
    { name: 'IMPACT', bars: 2, build: () => [
      ...impact('Eb2', 0, { barLen: 12 }),
      ...seq('ff D3+F3+A3+D4+F4.12> | r.12', 'gmchoir', 0, T({ tr: TR })),
      seq('ff D4.12', 'gmtubes', 0, T({ tr: TR }))[0], seq('ff A4.12', 'gmtubes', 0, T({ tr: TR }))[0],
      ...drive68(['D2', 'D2'], ['D3 F3 A3', 'D3 F3 A3'], 'ff', { tr: TR }),
      ...stabs('............|X..X..X.X.XX', 'D3 A3 D4', 'tbnstac', 2, { barLen: 12, dyn: 'f', tr: TR }),
      ...drums('............|X.....X.XXXX', 'timp', 0, 2, T({ ks: [2, 3] })),
    ] },
    // the new driving cue: a fast men's chant in stabs (minor, the Neapolitan, the major V, the diminished
    // seventh), the low piano octave with it, the howl on horns answered by trumpets, violins trembling high
    { name: 'CHANT', bars: 8, build: () => {
      const CH = ['D3 F3 A3', 'Eb3 G3 Bb3', 'C#3 E3 A3', 'D3 F3 A3', 'D3 F3 Bb3', 'C#3 E3 G3 Bb3', 'C#3 E3 A3', 'C#3 E3 G3 A3'], BS = ['D2', 'G1', 'A1', 'D2', 'Bb1', 'C#2', 'A1', 'A1'];
      return [
        hit('crash', 1, 0, 0, 'ff', T()), hit('crash', 0, 4, 0, 'f', T()),
        ...drive68(BS, CH, 'f', { tr: TR }),
        ...stabs('X..x.xX..x.x|X..x.xX.xXxX', CH, 'gmchoir', 8, { barLen: 12, dyn: 'f', tr: TR, len: 1.6 }),
        ...stabs('X..x.xX..x.x|X..x.xX.xXxX', CH, 'tbnstac', 8, { barLen: 12, dyn: 'f', tr: TR }),
        ...seq('f ' + BS.map(b => tubaNote(b) + '.12').join(' '), 'tuba', 0, T({ tr: TR })),
        ...pianoHammer([0, 1, 2, 3, 4, 5, 6, 7], BS.map(b => `${nm(midi(b) - 12)}+${b}`), 'f', { tr: TR }),
        ...seq('f A3.2 D4.10/ | r.12 | r.12 | r.12 | Bb3.2 Eb4.10/ | r.12 | r.12 | r.12', 'horn', 0, T({ tr: TR, release: 0.3, breath: 0.15 })),
        ...seq('r.12 | f A4.2 D5.10/ | r.12 | r.12 | r.12 | A4.2 F5.10/ | r.12 | r.12', 'tpt', 0, T({ tr: TR, release: 0.3 })),
        ...pads(CH.map(c => up(c, 2)), 'gmtrem', 0, T({ dyn: 'mf', tr: TR })),
        ...drums('X.....X.....', 'timp', 0, 8, T({ ks: [2, 3] })),
        ...drums('X.....X.....|X.....X..X..', 'odaiko', 0, 8, T(ODK)),
      ];
    } },
    // the melody back in 6/8 on trumpets and violins, trombones below, the choir at its fullest (men low, the
    // whole choir above), violins trembling high; bells and timpani on every phrase
    { name: 'THEME', bars: 16, build: () => [
      hit('crash', 1, 0, 0, 'ff', T()), hit('crash', 0, 8, 0, 'f', T()), hit('gong', 0, 12, 0, 'f', T()),
      ...[0, 4, 8, 12].map(b => seq('f ' + (b % 8 ? 'A3' : 'D4') + '.12', 'gmtubes', b, T({ tr: TR }))[0]),
      ...drive68(A_BASS, A_CH, 'f', { tr: TR }),
      ...seq('ff ' + A_MEL68, 'tpt', 0, T({ tr: TR, release: 0.3 })),
      ...seq('f ' + A_MEL68, 'vln', 0, T({ tr: TR, vib: 10, release: 0.3 })),
      ...fit(seq('f ' + A_MEL68, 'tbn', 0, T({ tr: TR, oct: -1, release: 0.3 })), 70),
      ...pads(A_CH, 'gmchoir', 0, T({ dyn: 'f', tr: TR })),
      ...pads(A_CH.map(c => up(c, 1)), 'gmchoir', 0, T({ dyn: 'mf', tr: TR })),
      ...pads(A_CH, 'horn', 0, T({ dyn: 'f', tr: TR })),
      ...pads(A_CH.map(c => up(c, 2)), 'gmtrem', 0, T({ dyn: 'mf', tr: TR })),
      ...seq('f ' + A_BASS.map(b => tubaNote(b) + '.12').join(' '), 'tuba', 0, T({ tr: TR })),
      ...drums('X.....X.....|............|............|X.....X.X.X.', 'timp', 0, 16, T({ ks: [2, 3] })),
      ...pianoHammer([0, 4, 8, 12], [A_PB[0], A_PB[4], A_PB[8], A_PB[12]], 'f', { tr: TR }),
      ...drums('X...........', 'odaiko', 0, 16, T(ODK)),
    ] },
    // the howl climbing a half step a bar in the brass over diminished-seventh chords in the choir, timpani rolls;
    // then the hunter's call on horns and trombones, once
    { name: 'CLIMB · CALL', bars: 8, build: () => {
      const CH = ['C#3 E3 G3 Bb3', 'D3 F3 Ab3 B3', 'Eb3 Gb3 A3 C4', 'C#3 E3 G3 Bb3', 'D3 F3 Ab3 B3', 'Eb3 Gb3 A3 C4', 'D3 F3 A3', 'D3 F3 A3'];
      return [
        hit('crash', 1, 0, 0, 'ff', T()), hit('gong', 0, 6, 0, 'ff', T()),
        ...drive68(['D2', 'Eb2', 'E2', 'F2', 'F#2', 'G2', 'D2', 'D2'], CH, 'ff', { tr: TR }),
        ...seq('ff A3.2 D4.10/ | Bb3.2 Eb4.10/ | B3.2 E4.10/ | C4.2 F4.10/ | C#4.2 F#4.10/ | D4.2 G4.10/ | r.12 | r.12', 'tpt', 0, T({ tr: TR, release: 0.3 })),
        ...seq('f A2.2 D3.10/ | Bb2.2 Eb3.10/ | B2.2 E3.10/ | C3.2 F3.10/ | C#3.2 F#3.10/ | D3.2 G3.10/ | ff D3.3 A3.3 Bb3.3 A3.3 | D4.12', 'tbn', 0, T({ tr: TR, release: 0.3 })),
        ...seq('r.12 | r.12 | r.12 | r.12 | r.12 | r.12 | ff D3.3 A3.3 Bb3.3 A3.3 | D4.12', 'horn', 0, T({ tr: TR, release: 0.3 })),
        ...pads(CH, 'gmchoir', 0, T({ dyn: 'f', tr: TR })),
        ...pads(CH.map(c => up(c, 2)), 'gmtrem', 0, T({ dyn: 'f', tr: TR })),
        hit('timproll', 1, 0, 0, 'f', T()), hit('timproll', 1, 3, 0, 'f', T()),
        ...drums('............|............|............|............|............|X.....X.X.X.|X.....X.....|X.....X.XXXX', 'timp', 0, 8, T({ ks: [2, 3] })),
        seq('ff D4.12', 'gmtubes', 6, T({ tr: TR }))[0], seq('ff A4.12', 'gmtubes', 7, T({ tr: TR }))[0],
      ];
    } },
    // the melody once more, the lone choir "ooh" singing a grief line above the full choir and brass
    { name: 'THEME · OOH', bars: 16, build: () => [
      hit('crash', 1, 0, 0, 'ff', T()), hit('crash', 0, 8, 0, 'ff', T()),
      ...[0, 4, 8, 12].map(b => seq('ff ' + (b % 8 ? 'A3' : 'D4') + '.12', 'gmtubes', b, T({ tr: TR }))[0]),
      ...drive68(A_BASS, A_CH, 'ff', { tr: TR }),
      ...seq('ff ' + A_MEL68, 'tpt', 0, T({ tr: TR, release: 0.3 })),
      ...seq('f ' + A_MEL68, 'vln', 0, T({ tr: TR, vib: 10, release: 0.3 })),
      ...fit(seq('f ' + A_MEL68, 'tbn', 0, T({ tr: TR, oct: -1, release: 0.3 })), 70),
      ...seq('mf A5.12 | A5.12 | A5.12 | Bb5.12 | A5.12 | G5.12 | G5.12 | E5.12 | D6.12 | D6.12 | C#6.12 | D6.12 | C#6.12 | Bb5.12 | A5.12 | A5.12', 'gmoohs', 0, T({ tr: TR, attack: 0.3 })),
      ...pads(A_CH, 'gmchoir', 0, T({ dyn: 'f', tr: TR })),
      ...pads(A_CH.map(c => up(c, 1)), 'gmchoir', 0, T({ dyn: 'f', tr: TR })),
      ...pads(A_CH.map(c => up(c, 2)), 'gmtrem', 0, T({ dyn: 'f', tr: TR })),
      ...seq('ff ' + A_BASS.map(b => tubaNote(b) + '.12').join(' '), 'tuba', 0, T({ tr: TR })),
      ...drums('X.....X.....|............|............|X.....X.X.X.', 'timp', 0, 16, T({ ks: [2, 3] })),
      ...pianoHammer([0, 4, 8, 12], [A_PB[0], A_PB[4], A_PB[8], A_PB[12]], 'ff', { tr: TR }),
      ...drums('X.....X.....', 'odaiko', 0, 16, T(ODK)),
    ] },
  ],
};
})();

'use strict';
// The Hall of Broken Oaths: its floors' fight theme and quiet theme, and Vael's two phases. See core/score.js.
// Written to the FromSoftware rules in docs/plan/13-score.md: Dark Souls cathedral colour (organ, men's choir, a
// brass chorale), harmonic minor, the bass moving by step, percussion that punctuates instead of grooving.
(() => {
const { midi, DYN, seq, arp, pads, drums, hit, rise, impact } = Mu;
const NM = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const nm = m => NM[m % 12] + (Math.floor(m / 12) - 1);
const T = (o = {}) => ({ barLen: 12, ...o });
const at = (evs, bars, bl) => evs.map(e => ({ ...e, t: e.t + bars * bl }));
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
const ODK = { ks: [3, 2, 0, 1] }, RIM = { ks: [3] };

// A floor's quiet theme (the same recipe on every gate): 60 bpm, three 10-bar passages over a drone on the tonic
// with long silences, a violin fragment of the gate's tune, a choir "ooh" twice a loop, piano, a far bell, one far
// timpani note, the cave.
function hush(h) {
  const t = midi(h.tonic), T8 = nm(t + 12);
  const mix = { cb: 0.42, vc: 0.3, vln: 0.32, gmoohs: 0.28, gmtubes: 0.28, piano: 0.4, rin: 0.3, timp: 0.4, gmtrem: 0.16, organped: 0.22 };
  return {
    title: h.title, name: h.name, info: h.info, bpm: 60, barLen: 16, cls: 'floor', loop: 1, amb: 'cave', in: 3, out: 3, gain: 0.72,
    insts: Object.keys(mix), mix,
    sections: [
      { name: 'INTRO', bars: 1, build: () => [...seq(`ppp ${h.tonic}.16<`, 'cb', 0, { attack: 2 })] },
      { name: 'I', bars: 10, build: () => [
        ...seq(`pp ${h.tonic}.160`, 'cb', 0, { attack: 2, release: 2 }),
        ...seq(`ppp ${T8}+${h.fifth}.160`, 'vc', 0, { attack: 3, release: 2 }),
        ...(h.pedal ? seq(`ppp ${h.pedal}.160`, 'organped', 0, { attack: 3, release: 2 }) : []),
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
        ...(h.pedal ? seq(`ppp ${h.pedal}.160`, 'organped', 0, { attack: 3, release: 2 }) : []),
        hit('rin', 3, 1, 0, 'p'), hit('timp', 0, 4, 0, 'pp'),
        ...seq('mp ' + h.frag[1], 'vln', 2, { vib: 12, release: 1 }),
        ...seq(h.ooh[1], 'gmoohs', 5, { attack: 1.5, release: 2 }),
        ...seq(`ppp ${nm(t + 31)}+${nm(t + 36)}.32<`, 'gmtrem', 8, { attack: 2 }),
      ] },
    ],
  };
}

// ---------------------------------------------------------------------------------------------------------------
// GATE FLOORS · "Broken Oaths". C harmonic minor, 3/4, 138 bpm. A chaconne: an eight-bar ground bass falling by
// half steps (C, B, B flat, A, A flat, G, F sharp, G) repeats under everything, with diminished sevenths on A and F
// sharp. Low strings drive in sixteenths over it. A long violin melody (its second half opening with Vael's
// C, D, E flat) is told twice, then the escalation: men's choir and trombones in block chords, tutti stabs with a
// low piano octave and timpani on every bar, violins trembling high. Then the melody on trumpets and violins with
// the choir and organ. Timpani, tubular bells and the giant drum only mark the phrases; no backbeat.
const G_BASS = ['C2', 'B1', 'Bb1', 'A1', 'Ab1', 'G1', 'F#1', 'G1'];
const G_CH = ['C3 Eb3 G3', 'B2 D3 G3', 'Bb2 Eb3 G3', 'A2 C3 Eb3 F#3', 'Ab2 C3 Eb3', 'G2 C3 Eb3', 'F#2 A2 C3 Eb3', 'G2 B2 D3'];
const H_MEL = 'G4.8 Ab4.4 | G4.4 F4.4 D4.4 | Eb4.8 D4.4 | C4.4 Eb4.4 F#4.4 | Ab4.8 G4.4 | Eb4.8 C4.4 | Eb4.4 D4.4 C4.4 | B3.12 | C5.8 D5.4 | Eb5.4 D5.4 B4.4 | Bb4.8 G4.4 | A4.4 C5.4 Eb5.4 | F5.8 Eb5.4 | D5.4 C5.4 G4.4 | F#4.4 A4.4 C5.4 | B4.12';
const ACC3 = [1.3, 0.6, 0.8, 0.65, 1, 0.6, 0.8, 0.65, 1.05, 0.6, 0.85, 0.75];
// the drive in 3/4: basses in eighths, cellos in sixteenths (o.pizz: plucked)
const drive3 = (bass, chords, dyn, o = {}) => [
  ...arp(bass, [0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0, 0], 'cbspic', 0, T({ every: 1, dyn, tr: o.tr, acc: ACC3, hold: 2 })),
  ...(o.pizz ? arp(chords, [0, -1, 1, -1, 2, -1, 1, -1, 2, -1, 1, -1], 'vcpizz', 0, T({ every: 1, dyn, tr: o.tr }))
    : arp(chords, [0, 0, 1, 2, 1, 0, 2, 1, 0, 1, 2, 1], 'vcspic', 0, T({ every: 1, dyn, tr: o.tr, acc: ACC3, hold: 1.5 }))),
];
const G16 = [...G_BASS, ...G_BASS], C16 = [...G_CH, ...G_CH];
const HALL_MIX = { cbspic: 0.55, vcspic: 0.3, vcpizz: 0.4, vln: 0.36, vla: 0.26, cb: 0.48, gmtrem: 0.22, organ: 0.24, organped: 0.32, horn: 0.42, tbn: 0.42, tbnstac: 0.36, tpt: 0.3, tptstac: 0.26, tuba: 0.38, gmchoir: 0.3, piano: 0.42, timp: 0.5, timproll: 0.4, odaiko: 0.2, gmtubes: 0.3, crash: 0.22, cym: 0.28, rin: 0.3 };
SONGS['gate-hall'] = {
  title: 'HALL OF BROKEN OATHS', name: 'Broken Oaths', info: 'C harmonic minor · 3/4 · 138 bpm · a chaconne bass, violins, organ, men\'s choir, trombones, trumpets, driving low strings, low piano, timpani, tubular bells', bpm: 138, barLen: 12, cls: 'floor', loop: 1, gain: 0.76, in: 1.5, out: 4,
  insts: Object.keys(HALL_MIX), mix: HALL_MIX,
  sections: [
    // a bell, the ground's first two bars on the organ pedal and basses
    { name: 'INTRO', bars: 2, build: () => [
      bell('G4', 0, 'mp', T()),
      ...seq('mp C2.12 B1.12', 'organped', 0, T()),
      ...drive3(['C2', 'B1'], [null, 'B2 D3 G3'], 'mf'),
      hit('timproll', 1, 1, 0, 'mf', T()),
    ] },
    // the first half of the melody on violins over the ground and the drive, organ soft
    { name: 'GROUND I', bars: 8, build: () => [
      bell('C5', 0, 'mp', T()), hit('crash', 0, 0, 0, 'mp', T()),
      ...drive3(G_BASS, G_CH, 'mf'),
      ...seq('mf ' + H_MEL.split(' | ').slice(0, 8).join(' | '), 'vln', 0, T({ vib: 10, release: 0.3 })),
      ...pads(G_CH.map(c => up(c, 1)), 'organ', 0, T({ dyn: 'p', swell: 0 })),
      ...seq('mp ' + G_BASS.map(b => b + '.12').join(' '), 'organped', 0, T()),
      ...seq('mp ' + G_BASS.map(b => b + '.12').join(' '), 'cb', 0, T()),
      ...drums('X...........|............|............|............', 'timp', 0, 8, T({ ks: [2, 0] })),
      ...drums('X...........', 'odaiko', 0, 8, T(ODK)),
      ...stabs('............|............|............|............|............|............|............|X...X.......', [null, null, null, null, null, null, null, 'G2 D3 B3'], 'tbnstac', 8, { barLen: 12 }),
    ] },
    // the second half on violins, trombones an octave below, horns in chords
    { name: 'GROUND II', bars: 8, build: () => [
      bell('G4', 0, 'mf', T()), hit('crash', 0, 0, 0, 'mf', T()),
      ...drive3(G_BASS, G_CH, 'f'),
      ...seq('f ' + H_MEL.split(' | ').slice(8).join(' | '), 'vln', 0, T({ vib: 10, release: 0.3 })),
      ...fit(seq('mf ' + H_MEL.split(' | ').slice(8).join(' | '), 'tbn', 0, T({ oct: -1, release: 0.3 })), 70),
      ...pads(G_CH, 'horn', 0, T({ dyn: 'mp' })),
      ...pads(G_CH.map(c => up(c, 1)), 'organ', 0, T({ dyn: 'p', swell: 0 })),
      ...seq('mf ' + G_BASS.map(b => b + '.12').join(' '), 'tuba', 0, T()),
      ...drums('X...........|............|............|............', 'timp', 0, 8, T({ ks: [2, 3] })),
      ...drums('X...........', 'odaiko', 0, 8, T(ODK)),
      ...hammer([3, 7], ['A0+A1', 'G0+G1'], 'f', T()),
      hit('timproll', 0, 6, 0, 'mf', T()),
    ] },
    // the escalation: men's choir and trombones in block chords on the ground, stabs on every bar with the low
    // piano and timpani, violins trembling high, Vael's three notes on trumpets
    { name: 'ESCALATION', bars: 8, build: () => [
      hit('crash', 1, 0, 0, 'f', T()), bell('C5', 0, 'f', T()), bell('G4', 4, 'f', T()),
      ...pads(G_CH, 'gmchoir', 0, T({ dyn: 'mf', swell: 0 })),
      ...pads(G_CH, 'tbn', 0, T({ dyn: 'mf', swell: 0 })),
      ...seq('f ' + G_BASS.map(b => b + '.12').join(' '), 'tuba', 0, T()),
      ...drive3(G_BASS, G_CH, 'f'),
      ...stabs('X.......X...|X.......X.X.', G_CH.map(c => up(c, 1)), 'tptstac', 8, { barLen: 12 }),
      ...drums('X.......X...|X.......X.X.', 'timp', 0, 8, T({ ks: [2, 3] })),
      ...hammer([0, 1, 2, 3, 4, 5, 6, 7], octs(G_BASS), 'f', T()),
      ...pads(G_CH.map(c => up(c, 2)), 'gmtrem', 0, T({ dyn: 'mp' })),
      ...seq('r.12 | f C5.4 D5.4 Eb5.4 | r.12 | r.12 | r.12 | C5.4 D5.4 Eb5.4 | F#5.12 | G5.12', 'tpt', 0, T({ release: 0.3 })),
      ...seq('f ' + G_BASS.map(b => b + '.12').join(' '), 'organped', 0, T()),
      hit('timproll', 1, 7, 0, 'f', T()),
    ] },
    // the whole melody on trumpets and violins, trombones below, choir and horns in chords, the organ, bells and
    // timpani on every phrase
    { name: 'GROUND · FULL', bars: 16, build: () => [
      hit('crash', 1, 0, 0, 'f', T()), hit('crash', 0, 8, 0, 'f', T()),
      ...[0, 4, 8, 12].map(b => bell(b % 8 ? 'G4' : 'C5', b, 'f', T())),
      ...drive3(G16, C16, 'f'),
      ...seq('f ' + H_MEL, 'tpt', 0, T({ release: 0.3 })),
      ...seq('f ' + H_MEL, 'vln', 0, T({ vib: 10, release: 0.3 })),
      ...fit(seq('mf ' + H_MEL, 'tbn', 0, T({ oct: -1, release: 0.3 })), 70),
      ...pads(C16, 'horn', 0, T({ dyn: 'mf' })),
      ...pads(C16, 'gmchoir', 0, T({ dyn: 'mf' })),
      ...pads(C16.map(c => up(c, 1)), 'organ', 0, T({ dyn: 'mp', swell: 0 })),
      ...seq('f ' + G16.map(b => b + '.12').join(' '), 'tuba', 0, T()),
      ...seq('mf ' + G16.map(b => b + '.12').join(' '), 'organped', 0, T()),
      ...drums('X.......X...|............|............|............', 'timp', 0, 16, T({ ks: [2, 3] })),
      ...drums('X...........', 'odaiko', 0, 16, T(ODK)),
      ...hammer([3, 7, 11, 15], ['A0+A1', 'G0+G1', 'A0+A1', 'G0+G1'], 'f', T()),
      hit('timproll', 1, 6, 0, 'f', T()), hit('timproll', 1, 14, 0, 'f', T()),
    ] },
  ],
};

SONGS['gate-hall-hush'] = hush({
  title: 'HALL OF BROKEN OATHS · QUIET', name: 'Oath Hush', info: 'C minor · 60 bpm · a low drone on organ pedal and basses, solo violin, choir oohs, piano, far bells, the cave',
  tonic: 'C2', fifth: 'G3', six: 'Ab3', bell: 'G4', pedal: 'C1',
  frag: ['G4.8 Ab4.4 G4.4 | F4.4 D4.4 Eb4.8>', 'C5.8 D5.4 Eb5.4 | D5.4 B4.4 C5.8>'],
  pfrag: 'G5.8 Ab5.4 G5.4 | Eb5.16',
  ooh: ['pp G4.32< mp Ab4.16 G4.16>', 'pp Eb5.32< D5.32>'],
});

// ---------------------------------------------------------------------------------------------------------------
// VAEL · "The Broken Oath". C harmonic minor, 4/4, 108 bpm. A brass chorale: one long hymn melody on trombones
// with horns an octave below, the bass walking by step through inversions (i, V6, i, iv6, V, the augmented III+,
// V42...). Its first half ends on G; its second half reaches the Neapolitan D flat and V, and where it should
// come home to C minor it falls onto F sharp major, a tritone away: the broken oath. The men's choir joins as block
// chords with the brass the second time, the organ under it; a slow tread of basses, snare-rim chains, tubular
// bells and timpani on the phrases, tutti stabs with a low piano octave on the fall. The kneel: one long organ
// chord, a timpani roll, a lone choir "ooh", then the gong. Then the whole chorale with trumpets an octave up,
// violins and the full choir.
// Phase 2 (VAEL · PHASE 2) is a new cue in 6/8 at 150 bpm, half a step up (C sharp harmonic minor): driving
// strings, a fast men's chant in stabs, the chorale back in 6/8 at its fullest, and the hunter's call once.
const V_MEL = 'C4.8 D4.4 Eb4.4 | D4.6 C4.2 B3.8 | C4.4 Eb4.4 G4.8 | F4.12 Eb4.4 | D4.8 Eb4.4 F4.4 | G4.6 Ab4.2 G4.8 | F4.4 Eb4.4 D4.4 B3.4 | D4.16 | G4.8 Ab4.4 G4.4 | F4.6 Eb4.2 D4.8 | Eb4.4 F4.4 Ab4.8 | G4.12 F4.4 | Eb4.8 D4.4 C4.4 | Db4.8 C4.4 B3.4 | C4.4 D4.4 Eb4.4 D4.4 | C#4.16';
const V_BASS = ['C2', 'B1', 'C2', 'Ab1', 'G1', 'G1', 'F1', 'G1', 'Ab1', 'Bb1', 'C2', 'D2', 'Eb2', 'F2', 'G2', 'F#2'];
const V_CH = ['C3 Eb3 G3', 'B2 D3 G3', 'C3 Eb3 G3', 'Ab2 C3 F3', 'G2 B2 F3', 'G2 B2 Eb3', 'B2 D3 F3', 'B2 D3 G3', 'Ab2 C3 Eb3', 'Bb2 D3 F3', 'Ab2 C3 Eb3', 'B2 D3 F3', 'C3 Eb3 G3', 'Db3 F3 Ab3', 'B2 D3 G3', 'A#2 C#3 F#3'];
const half = (a, h) => h ? a.slice(8) : a.slice(0, 8);
const melHalf = (m, h) => m.split(' | ').slice(h ? 8 : 0, h ? 16 : 8).join(' | ');
// the slow tread: basses on beats one and three, the chains on the snare rim
const tread = (bass, bars, dyn = 'mf') => [
  ...arp(bass, [0, -1, -1, -1, -1, -1, -1, -1, 0, -1, -1, -1, -1, -1, 0, -1], 'cbspic', 0, { every: 1, dyn, acc: [1.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.8, 1], hold: 3 }),
  ...drums('..........3...3.|..........3.3...', 'snare', 0, bars, RIM),
];
// the chorale: h 0 or 1 (which half; null for both), o: dyn, choir, organ, top (trumpets and violins an octave up)
function chorale(h, o = {}) {
  const m = h == null ? V_MEL : melHalf(V_MEL, h), ch = h == null ? V_CH : half(V_CH, h), bs = h == null ? V_BASS : half(V_BASS, h), d = (o.dyn || 'mf') + ' ';
  const ev = [
    ...seq(d + m, 'tbn', 0, { attack: 0.1, release: 0.5 }),
    ...seq(d + m, 'horn', 0, { oct: -1, attack: 0.1, release: 0.5 }),
    ...seq(d + bs.map(b => tubaNote(b) + '.16').join(' '), 'tuba', 0, { attack: 0.1, release: 0.5 }),
    ...seq(d + bs.map(b => b + '.16').join(' '), 'cb', 0, { release: 0.5 }),
    ...pads(ch, 'organ', 0, { dyn: o.organ || 'p', swell: 0 }),
    ...seq((o.organ || 'p') + ' ' + bs.map(b => b + '.16').join(' '), 'organped', 0, {}),
  ];
  if (o.choir) ev.push(...pads(ch, 'gmchoir', 0, { dyn: o.choir }));
  if (o.top) ev.push(...seq(d + m, 'tpt', 0, { oct: 1, release: 0.4 }), ...seq(d + m, 'vln', 0, { oct: 1, vib: 10 }), ...pads(ch.map(c => up(c, 2)), 'gmtrem', 0, { dyn: 'mp' }));
  return ev;
}
// the fall onto F sharp: stabs with a low piano octave, a gong and a bell
const fall = (bar, dyn = 'ff') => [
  ...at(stabs('X.......X...X...', 'F#2 C#3 A#3', 'tbnstac', 1, { dyn }), bar, 16),
  ...at(stabs('X.......X...X...', 'F#3 A#3 C#4', 'tptstac', 1, { dyn }), bar, 16),
  ...hammer([bar], ['F#0+F#1'], dyn), hit('gong', 0, bar, 0, dyn), bell('C#4', bar, dyn), hit('timp', 3, bar, 0, dyn),
];
const VAEL_MIX = { tbn: 0.44, horn: 0.42, tuba: 0.38, tpt: 0.3, tbnstac: 0.36, tptstac: 0.26, cb: 0.46, vc: 0.38, cbspic: 0.5, vcspic: 0.3, vctrem: 0.32, vln: 0.34, vlaspic: 0.26, gmtrem: 0.22, organ: 0.24, organped: 0.32, gmchoir: 0.3, gmoohs: 0.3, piano: 0.42, timp: 0.5, timproll: 0.4, snare: 0.18, cym: 0.28, odaiko: 0.22, bdrum: 0.3, crash: 0.22, gong: 0.42, gmtubes: 0.3, rin: 0.3 };
SONGS['boss-vael'] = {
  title: 'VAEL', name: 'The Broken Oath', info: 'C harmonic minor · 4/4 · 108 bpm · brass chorale (trombones, horns, tuba), organ, men\'s choir, choir oohs, trumpets, violins, low piano, tubular bells, timpani, gong', bpm: 108, barLen: 16, cls: 'vael', loop: 1, gain: 0.78, p2: 'boss-vael-2',
  insts: Object.keys(VAEL_MIX), mix: VAEL_MIX,
  sections: [
    // a toll over the organ pedal, then one low men's note and a piano cluster with the chains
    { name: 'INTRO', bars: 2, build: () => [
      bell('C4', 0, 'mp'), ...seq('pp C1.32<', 'organped', 0, { attack: 1 }),
      ...seq('r.16 | p C3.16<', 'gmchoir', 0, { attack: 0.6 }),
      ...seq('r.16 | mf C1+Db1+G1.16>', 'piano', 0, {}),
      ...drums('................|..........3...3.', 'snare', 0, 2, RIM),
      hit('timproll', 0, 1, 0, 'mp'),
    ] },
    // the chorale's first half: trombones, horns below, tuba and basses on the walking bass, organ soft, the tread
    { name: 'A · CHORALE', bars: 8, build: () => [
      bell('C4', 0, 'mf'), bell('G3', 4, 'mf'),
      ...chorale(0, { dyn: 'mf' }),
      ...tread(half(V_BASS, 0), 8),
      ...drums('X...............|................|................|................', 'timp', 0, 8, { ks: [2, 0] }),
      hit('cym', 2, 3, 0, 'p'), hit('timproll', 0, 7, 0, 'mp'),
    ] },
    // the second half with the men's choir as block chords and horns' chords; the fall onto F sharp at the end
    { name: 'A · THE FALL', bars: 8, build: () => [
      bell('G3', 0, 'mf'), bell('C4', 4, 'f'), hit('crash', 0, 0, 0, 'mp'),
      ...chorale(1, { dyn: 'f', choir: 'mf', organ: 'mp' }),
      ...tread(half(V_BASS, 1), 7, 'f'),
      ...drums('X...............|................|................|................', 'timp', 0, 7, { ks: [2, 3] }),
      hit('timproll', 1, 6, 0, 'f'),
      ...fall(7),
    ] },
    // the kneel: one long organ chord, a timpani roll, a lone choir "ooh" over it, then the gong
    { name: 'KNEEL', bars: 4, build: () => [
      ...seq('mp C3+G3+C4+Eb4+F#4.64<', 'organ', 0, { attack: 1 }),
      ...seq('mp C1.64<', 'organped', 0, { attack: 1 }),
      ...seq('pp C2.64<', 'cb', 0, { attack: 1 }),
      hit('timproll', 0, 0, 0, 'p'), hit('timproll', 1, 2, 0, 'mf'), hit('gong', 0, 3, 12, 'f'),
      ...seq('mp G5.16 | Ab5.8 G5.8 | F#5.16 | G5.12> r.4', 'gmoohs', 0, { attack: 0.6, release: 1 }),
      ...seq('r.16 | r.16 | r.16 | r.12 mf C1+C2.4', 'piano', 0, {}),
    ] },
    // the whole chorale with trumpets and violins an octave up, the full choir, organ, violins trembling high;
    // bells and timpani on every phrase, and the fall at the end
    { name: 'CHORALE · FULL', bars: 16, build: () => [
      hit('crash', 1, 0, 0, 'f'), hit('crash', 0, 8, 0, 'f'),
      ...[0, 4, 8, 12].map(b => bell(b % 8 ? 'G3' : 'C4', b, 'f')),
      ...chorale(null, { dyn: 'f', choir: 'f', organ: 'mf', top: true }),
      ...tread(V_BASS, 15, 'f'),
      ...drums('X.......X.......|................|................|................', 'timp', 0, 15, { ks: [2, 3] }),
      ...hammer([0, 4, 8, 12], ['C1+C2', 'G0+G1', 'Ab0+Ab1', 'Eb1+Eb2'], 'f'),
      hit('timproll', 1, 6, 0, 'f'), hit('timproll', 1, 14, 0, 'f'),
      ...fall(15),
    ] },
  ],
};

// VAEL · PHASE 2: written in C and played half a step up (tr 1), in 6/8.
const TR = 1;
const V_MEL68 = 'C4.6 D4.3 Eb4.3 | D4.4 C4.2 B3.6 | C4.3 Eb4.3 G4.6 | F4.9 Eb4.3 | D4.6 Eb4.3 F4.3 | G4.4 Ab4.2 G4.6 | F4.3 Eb4.3 D4.3 B3.3 | D4.12 | G4.6 Ab4.3 G4.3 | F4.4 Eb4.2 D4.6 | Eb4.3 F4.3 Ab4.6 | G4.9 F4.3 | Eb4.6 D4.3 C4.3 | Db4.6 C4.3 B3.3 | C4.3 D4.3 Eb4.3 D4.3 | C#4.12';
const ACC68 = [1.3, 0.6, 0.8, 0.65, 0.8, 0.6, 1.15, 0.6, 0.8, 0.65, 0.85, 0.7];
const drive68 = (bass, chords, dyn, o = {}) => [
  ...arp(bass, [0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0, 0], 'cbspic', 0, T({ every: 1, dyn, tr: TR, acc: ACC68, hold: 2 })),
  ...arp(chords, o.thin ? [0, -1, 1, -1, 2, -1, 0, -1, 1, -1, 2, -1] : [0, 0, 1, 0, 2, 0, 0, 0, 1, 0, 2, 1], 'vcspic', 0, T({ every: 1, dyn, tr: TR, acc: ACC68, hold: 1.5 })),
];
const chorale68 = (o = {}) => [
  ...seq((o.dyn || 'f') + ' ' + V_MEL68, 'tpt', 0, T({ tr: TR, oct: 1, release: 0.35 })),
  ...fit(seq((o.dyn || 'f') + ' ' + V_MEL68, 'tbn', 0, T({ tr: TR, release: 0.35 })), 70),
  ...seq((o.dyn || 'f') + ' ' + V_MEL68, 'horn', 0, T({ tr: TR, oct: -1, release: 0.35 })),
  ...seq('f ' + V_MEL68, 'vln', 0, T({ tr: TR, oct: 1, vib: 10 })),
  ...pads(V_CH, 'gmchoir', 0, T({ dyn: 'f', tr: TR })),
  ...pads(V_CH.map(c => up(c, 1)), 'gmchoir', 0, T({ dyn: 'mf', tr: TR })),
  ...pads(V_CH.map(c => up(c, 1)), 'organ', 0, T({ dyn: 'mf', tr: TR, swell: 0 })),
  ...pads(V_CH.map(c => up(c, 2)), 'gmtrem', 0, T({ dyn: 'mf', tr: TR })),
  ...seq('f ' + V_BASS.map(b => tubaNote(b) + '.12').join(' '), 'tuba', 0, T({ tr: TR })),
  ...seq('f ' + V_BASS.map(b => b + '.12').join(' '), 'organped', 0, T({ tr: TR })),
  ...drive68(V_BASS, V_CH, o.dyn || 'f'),
  ...[0, 4, 8, 12].map(b => bell(b % 8 ? 'G3' : 'C4', b, 'f', T({ tr: TR }))),
  ...drums('X.....X.....|............|............|............', 'timp', 0, 15, T({ ks: [2, 3] })),
  ...hammer([0, 4, 8, 12], ['C1+C2', 'G0+G1', 'Ab0+Ab1', 'Eb1+Eb2'], 'f', T({ tr: TR })),
  hit('timproll', 1, 6, 0, 'f', T()), hit('timproll', 1, 14, 0, 'f', T()),
  // the fall onto F sharp, hammered
  ...at(stabs('X..X..X.XXXX', 'F#2 C#3 A#3', 'tbnstac', 1, { barLen: 12, dyn: 'ff', tr: TR }), 15, 12),
  ...at(stabs('X..X..X.XXXX', 'F#3 C#4 F#4', 'gmchoir', 1, { barLen: 12, dyn: 'ff', tr: TR, len: 1.6 }), 15, 12),
  ...hammer([15], ['F#0+F#1'], 'ff', T({ tr: TR })), hit('gong', 0, 15, 0, 'ff', T()), bell('C#4', 15, 'ff', T({ tr: TR })),
];
const VAEL2_MIX = { ...VAEL_MIX, gmchoir: 0.32, tpt: 0.32 };
SONGS['boss-vael-2'] = {
  title: 'VAEL · PHASE 2', name: 'The Broken Oath (judgement)', info: 'C sharp harmonic minor · 6/8 · 150 bpm · full choir, brass chorale with trumpets, organ, high violins, driving low strings, low piano, tubular bells, timpani, gong', bpm: 150, barLen: 12, cls: 'vael', loop: 1, gain: 0.72,
  insts: Object.keys(VAEL2_MIX), mix: VAEL2_MIX,
  // a build: the rise on D flat with the organ and the choir swelling, a bell on every bar, horns on the chorale's
  // first notes getting faster, then trumpets running up into the impact
  rise: { bars: 3, build: () => [
    ...rise('Db2', 3, { barLen: 12 }),
    ...seq('p Db3+Ab3+Db4+E4.36<', 'organ', 0, T({ attack: 1 })),
    ...seq('p Db1.36<', 'organped', 0, T({ attack: 1 })),
    ...seq('p Db3+Ab3+E4.36<', 'gmchoir', 0, T({ attack: 0.6 })),
    bell('Db4', 0, 'mf', T()), bell('Ab3', 1, 'f', T()), bell('Db4', 2, 'ff', T()),
    ...seq('mf Db4.6 E4.6 | f Eb4.3 Db4.3 E4.3 Eb4.3 | ff Db4.12<', 'horn', 0, T({ release: 0.3 })),
    ...seq('r.12 | r.12 | f Db5.1.5 Eb5.1.5 E5.1.5 F#5.1.5 G#5.1.5 A5.1.5 B5.1.5 C6.1.5', 'tpt', 0, T({ release: 0.2 })),
  ] },
  sections: [
    // the blow, with the full choir, organ and bells, and the drive straight after it
    { name: 'IMPACT', bars: 2, build: () => [
      ...impact('Db2', 0, { barLen: 12 }),
      ...seq('ff C3+Eb3+G3+C4+Eb4.12> | r.12', 'gmchoir', 0, T({ tr: TR })),
      ...seq('ff C3+G3+C4+Eb4.24>', 'organ', 0, T({ tr: TR })), ...seq('ff C1.24>', 'organped', 0, T({ tr: TR })),
      bell('C4', 0, 'ff', T({ tr: TR })), bell('G4', 0, 'f', T({ tr: TR })),
      ...drive68(['C2', 'C2'], ['C3 Eb3 G3', 'C3 Eb3 G3'], 'ff'),
      ...stabs('............|X..X..X.X.XX', 'C3 G3 C4', 'tbnstac', 2, { barLen: 12, tr: TR }),
    ] },
    // the new driving cue: a fast men's chant in stabs (minor, the Neapolitan, V, VI, the diminished seventh), the
    // low piano with it, the chorale's first notes on trumpets, violins trembling high
    { name: 'CHANT', bars: 8, build: () => {
      const CH = ['C3 Eb3 G3', 'Db3 F3 Ab3', 'B2 D3 G3', 'C3 Eb3 G3', 'C3 Eb3 Ab3', 'B2 D3 F3 Ab3', 'B2 D3 G3', 'B2 D3 F3 G3'], BS = ['C2', 'F1', 'G1', 'C2', 'Ab1', 'B1', 'G1', 'G1'];
      return [
        hit('crash', 1, 0, 0, 'ff', T()), hit('crash', 0, 4, 0, 'f', T()), bell('C4', 0, 'f', T({ tr: TR })), bell('G3', 4, 'f', T({ tr: TR })),
        ...drive68(BS, CH, 'f'),
        ...stabs('X..x.xX..x.x|X..x.xX.xXxX', CH, 'gmchoir', 8, { barLen: 12, dyn: 'f', tr: TR, len: 1.6 }),
        ...stabs('X..x.xX..x.x|X..x.xX.xXxX', CH, 'tbnstac', 8, { barLen: 12, dyn: 'f', tr: TR }),
        ...seq('f ' + BS.map(b => b + '.12').join(' '), 'tuba', 0, T({ tr: TR })),
        ...seq('f ' + BS.map(b => b + '.12').join(' '), 'organped', 0, T({ tr: TR })),
        ...hammer([0, 1, 2, 3, 4, 5, 6, 7], octs(BS), 'f', T({ tr: TR })),
        ...seq('f C5.6 D5.3 Eb5.3 | D5.12 | r.12 | r.12 | Eb5.6 F5.3 G5.3 | Ab5.6 G5.6 | F5.6 D5.6 | B4.12', 'tpt', 0, T({ tr: TR, release: 0.3 })),
        ...pads(CH.map(c => up(c, 2)), 'gmtrem', 0, T({ dyn: 'mf', tr: TR })),
        ...drums('X.....X.....', 'timp', 0, 8, T({ ks: [2, 3] })),
        ...drums('X...........', 'odaiko', 0, 8, T(ODK)),
      ];
    } },
    // the chorale in 6/8: trumpets an octave up, trombones, horns below, violins high, the full choir (men low, the
    // whole choir above), organ; the fall onto F sharp hammered at the end
    { name: 'CHORALE', bars: 16, build: () => [hit('crash', 1, 0, 0, 'ff', T()), hit('crash', 0, 8, 0, 'f', T()), ...chorale68()] },
    // the kneel, but it doesn't stop: the organ holds a chord that won't resolve, a bell on every bar, a lone choir
    // "ooh", the drive goes on thinner, and horns and trombones quote the hunter's call once; then a build
    { name: 'KNEEL · CALL', bars: 8, build: () => [
      hit('gong', 0, 0, 0, 'ff', T()),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map(b => bell(b % 2 ? 'G3' : 'C4', b, 'f', T({ tr: TR }))),
      ...seq('f C3+G3+C4+Db4+F4.96', 'organ', 0, T({ tr: TR })), ...seq('f C1.96', 'organped', 0, T({ tr: TR })),
      ...drive68(Array(8).fill('C2'), Array(8).fill('C3 G3 Db4'), 'mf', { thin: true }),
      ...seq('mf G5.12 | Ab5.12 | G5.12 | F#5.12 | G5.12 | G5.12> | r.12 | r.12', 'gmoohs', 0, T({ tr: TR, attack: 0.4 })),
      ...seq('r.12 | r.12 | r.12 | r.12 | f C3.6 G3.6 | Ab3.6 G3.6 | ff C4.12 | Db4.6 C4.6', 'horn', 0, T({ tr: TR, release: 0.4 })),
      ...seq('r.12 | r.12 | r.12 | r.12 | f C3.6 G3.6 | Ab3.6 G3.6 | ff C3.12 | Db3.6 C3.6', 'tbn', 0, T({ tr: TR, release: 0.4 })),
      ...pads([null, null, null, null, 'C3 Eb3 G3', 'C3 Eb3 Ab3', 'C3 Eb3 G3', 'Db3 F3 Ab3'], 'gmchoir', 0, T({ dyn: 'f', tr: TR })),
      hit('timproll', 1, 6, 0, 'f', T()),
      ...drums('............|............|............|............|............|............|X.....X.....|X.....X.XXXX', 'timp', 0, 8, T({ ks: [2, 3] })),
    ] },
    // the chorale once more, everything at full, the lone "ooh" high over it
    { name: 'CHORALE · FULL', bars: 16, build: () => [
      hit('crash', 1, 0, 0, 'ff', T()), hit('crash', 0, 8, 0, 'ff', T()),
      ...chorale68({ dyn: 'ff' }),
      ...seq('f G5.12 | G5.12 | G5.12 | Ab5.12 | G5.12 | Eb5.12 | D5.12 | D5.12 | Eb5.12 | D5.12 | Eb5.12 | D5.12 | Eb5.12 | F5.12 | D5.12 | C#5.12', 'gmoohs', 0, T({ tr: TR, attack: 0.3 })),
    ] },
  ],
};
})();

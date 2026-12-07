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

// The user (2026-12-07): each form gets "a genuine new piece of music, not a remaster", inspired by a big raid's last
// phase (that kind of arena: a void, a red moon), and "just piano" for the final form. So the waltz stays with form 1
// only. Form 2 is a different piece in a different metre; form 3 is a different piece again, for piano alone.
const B16 = 16;
const z = (o = {}) => ({ barLen: B16, ...o });
const n16 = (inst, n, bar, step, len, dyn = 'mf', o = {}) => ({ t: bar * B16 + step, inst, m: midi(n) + 12 * (o.oct || 0), len, v: DYN[dyn] * (o.v || 1), swell: o.swell || 0, o: z(o) });

// VORN · FORM 2 · "Every Blade". D minor with a flat second, 4/4, 152 bpm. Not the waltz: a hybrid raid theme. Struck
// strings run a sixteenth-note ostinato that never stops, the big drums hit off the beat, the choir sings block
// chords, and a new theme goes to the horns and trombones, rising then falling back onto the E flat (the void
// opening). The middle drops out to the piano alone playing the ostinato, which is where form 3 comes from.
const E_CH = ['D3 F3 A3', 'Bb2 D3 F3', 'G2 Bb2 D3', 'A2 C#3 E3', 'D3 F3 A3', 'F2 A2 C3', 'Eb3 G3 Bb3', 'A2 C#3 E3'];
const E_BASS = ['D2', 'Bb1', 'G1', 'A1', 'D2', 'F1', 'Eb2', 'A1'];
const E_TUNE = 'D4.6 E4.2 F4.8 | D4.4 C4.4 Bb3.8 | G3.6 A3.2 Bb3.4 D4.4 | C#4.12 A3.4 | D4.6 E4.2 F4.4 A4.4 | G4.6 F4.2 C4.8 | F4.4 Eb4.4 D4.8 | C#4.8 D4.4 E4.4';
const E_HIGH = 'A5.4 D6.4 C6.4 A5.4 | Bb5.8 F5.8 | G5.4 Bb5.4 D6.8 | C#6.16 | A5.4 D6.4 E6.4 F6.4 | E6.8 C6.8 | Eb6.4 D6.4 Bb5.8 | A5.16';
const E_MIX = { cb: 0.38, vc: 0.34, cym: 0.24, vcspic: 0.34, vlaspic: 0.3, cbspic: 0.38, horn: 0.36, tbn: 0.34, tuba: 0.36, vln: 0.38, vla: 0.3, gmchoir: 0.36, odaiko: 0.34, bdrum: 0.38, snare: 0.22, timp: 0.44, timproll: 0.4, gong: 0.32, crash: 0.24, piano: 0.46, vctrem: 0.28 };
// the ostinato: root, root, fifth, root, third, root, fifth, third... on struck cellos and violas, a sixteenth apart
const run = (bar, dyn = 'mf', inst = ['vcspic', 'vlaspic']) => [
  ...arp(E_CH, [0, 0, 2, 0, 1, 0, 2, 1], inst[0], bar, z({ every: 2, dyn, accent: true })),
  ...(inst[1] ? arp(E_CH, [3, 2, 3, 4, 3, 2, 3, 5, 3, 2, 3, 4, 3, 2, 4, 5], inst[1], bar, z({ every: 1, dyn: 'mp', oct: 1, v: 0.8 })) : []),
];
// the drums: off the beat, so it leans forward
const kit = (bar, n, dyn = 'f') => [...Array(n).keys()].flatMap(i => [hit('odaiko', 0, bar + i, 0, dyn, z()), hit('odaiko', 2, bar + i, 6, 'mf', z()), hit('odaiko', 0, bar + i, 10, dyn, z()), hit('bdrum', 1, bar + i, 0, 'mf', z()), hit('snare', 0, bar + i, 4, 'mp', z()), hit('snare', 0, bar + i, 12, 'mp', z())]);
const lows = (bar, dyn) => E_BASS.flatMap((b, i) => [n16('tuba', b, bar + i, 0, 16, dyn), n16('cbspic', b, bar + i, 0, 2, dyn, { oct: 1 }), n16('cbspic', b, bar + i, 8, 2, dyn, { oct: 1 })]);
const VORN2 = {
  title: 'VORN · FORM 2', name: 'Every Blade', info: 'D minor, flat second · 4/4 · 152 bpm · a new piece: struck-string ostinato, off-beat taiko, choir blocks, a horn and trombone theme, a piano break', bpm: 152, barLen: B16, cls: 'boss', loop: 1, gain: 0.8,
  mix: E_MIX,
  rise: { bars: 2, build: () => rise('D2', 2, { barLen: B16 }) },
  sections: [
    { name: 'IMPACT', bars: 2, build: () => [...impact('D2', 0, { barLen: B16 }), ...pads(['D3 F3 A3 D4', 'Eb3 G3 Bb3 Eb4'], 'gmchoir', 0, z({ dyn: 'ff' })), hit('gong', 0, 1, 0, 'f', z())] },
    { name: 'RUN', bars: 4, build: () => [...run(0, 'mf', ['vcspic']).filter(e => e.t < 4 * B16), ...kit(0, 4, 'mf'), ...seq('mp D2.64<', 'tuba', 0, z())] },
    { name: 'THEME', bars: 8, build: () => [
      ...run(0, 'f'), ...kit(0, 8), ...lows(0, 'f'),
      ...seq('f ' + E_TUNE, 'horn', 0, z({ oct: -1, release: 0.25 })), ...seq('f ' + E_TUNE, 'tbn', 0, z({ oct: -1, release: 0.25, v: 0.8 })),
      ...pads(E_CH.map(c => c.split(' ').map(x => x.replace(/\d/, d => +d + 1)).join(' ')), 'gmchoir', 0, z({ dyn: 'mf' })),
      hit('crash', 0, 0, 0, 'f', z()), hit('timproll', 1, 7, 8, 'f', z()),
    ] },
    { name: 'HIGH', bars: 8, build: () => [
      ...run(0, 'f'), ...kit(0, 8), ...lows(0, 'f'),
      ...seq('f ' + E_HIGH, 'vln', 0, z({ vib: 10, release: 0.3 })), ...seq('mf ' + E_HIGH, 'vla', 0, z({ oct: -1, release: 0.3, v: 0.8 })),
      ...seq('mf ' + E_TUNE, 'tbn', 0, z({ oct: -1, release: 0.25 })),
      ...pads(E_CH.map(c => c.split(' ').map(x => x.replace(/\d/, d => +d + 1)).join(' ')), 'gmchoir', 0, z({ dyn: 'f' })),
      ...[0, 2, 4, 6].map(b => hit('timp', 2, b, 0, 'f', z())),
    ] },
    // the drop: the piano alone with the ostinato, a choir held under it, then the drums come back in
    { name: 'BREAK', bars: 4, build: () => [
      ...arp(E_CH.slice(0, 4), [0, 0, 2, 0, 1, 0, 2, 1], 'piano', 0, z({ every: 2, dyn: 'mf', oct: 1, accent: true })),
      ...pads(['D4 F4 A4', 'Bb3 D4 F4', 'G3 Bb3 D4', 'A3 C#4 E4'], 'gmchoir', 0, z({ dyn: 'p' })),
      ...seq('mp D2.64<', 'vctrem', 0, z()), hit('timproll', 1, 3, 0, 'f', z()),
    ] },
    { name: 'FULL', bars: 8, build: () => [
      hit('gong', 0, 0, 0, 'f', z()), hit('crash', 0, 0, 0, 'ff', z()),
      ...run(0, 'ff'), ...kit(0, 8, 'ff'), ...lows(0, 'ff'),
      ...seq('ff ' + E_TUNE, 'horn', 0, z({ oct: -1, release: 0.25 })), ...seq('f ' + E_TUNE, 'tbn', 0, z({ oct: -1, release: 0.25 })),
      ...seq('f ' + E_HIGH, 'vln', 0, z({ vib: 10, release: 0.3 })),
      ...pads(E_CH.map(c => c.split(' ').map(x => x.replace(/\d/, d => +d + 1)).join(' ')), 'gmchoir', 0, z({ dyn: 'ff' })),
      hit('timproll', 1, 7, 8, 'ff', z()),
    ] },
  ],
};

// VORN · FORM 3 · "What Remains". D minor, 4/4, 76 bpm. Piano and a men's choir (the user, 2026-12-07: "piano but also
// mens baritone choir, intermixed beautifully, using the choir during the very intense moments"). A low D tolls under
// a hum; a lonely tune over broken chords, the men humming low under it; then the tune in octaves over rolling
// sixteenths with the choir singing out in full chords and taking the tune an octave down; a crash of falling chords
// where the choir is cut off with each one; and the tune again, high and quiet, the hum under it. The E flat from
// form 2 stays in it. The choir stays in a baritone's range (A2 to E4).
const W_CH = ['D3 F3 A3 D4', 'C3 F3 A3 D4', 'Bb2 D3 F3 Bb3', 'A2 C#3 E3 A3', 'G2 Bb2 D3 G3', 'F2 A2 D3 F3', 'Eb3 G3 Bb3 Eb4', 'A2 C#3 E3 G3'];
const W_LOW = ['D1+D2', 'C1+C2', 'Bb0+Bb1', 'A0+A1', 'G1+G2', 'F1+F2', 'Eb1+Eb2', 'A0+A1'];
const W_TUNE = 'A4.8 D5.4 E5.4 | F5.12 E5.4 | D5.8 Bb4.8 | C#5.16 | D5.6 E5.2 F5.4 G5.4 | A5.12 F5.4 | G5.4 F5.4 Eb5.4 D5.4 | C#5.12 A4.4';
// the men's voicings: close, low, the third on top where it sings
const W_MEN = ['D3 A3 D4 F4', 'C3 A3 D4 F4', 'Bb2 F3 Bb3 D4', 'A2 E3 A3 C#4', 'G2 D3 G3 Bb3', 'F2 D3 F3 A3', 'Eb3 Bb3 Eb4 G4', 'A2 E3 G3 C#4'].map(c => c.split(' ').filter(n => midi(n) <= midi('E4')).join(' '));
const oct = str => str.replace(/([A-G][#b]?)(\d)\.(\d+)/g, (m, nn, o, l) => `${nn}${o}+${nn}${+o + 1}.${l}`);
const W_MIX = { piano: 0.6, gmchoir: 0.42, gmoohs: 0.34 };
// a hum: each chord swells in slowly and lets go slowly
// (the hum's recordings start at C3: anything lower goes up an octave)
const hum = (chs, bar, dyn, inst = 'gmoohs') => chs.flatMap((c, i) => c.split(' ').map(n => ({ ...n16(inst, n, bar + i, 0, B16, dyn, { oct: midi(n) < 48 ? 1 : 0 }), swell: 1, o: z({ attack: 1.2, release: 0.9 }) })));
// the choir singing out: full chords on the bar, held, a breath before the next
const sing = (chs, bar, dyn) => chs.flatMap((c, i) => c.split(' ').map(n => ({ ...n16('gmchoir', n, bar + i, 0, B16 - 1, dyn), o: z({ attack: 0.12, release: 0.5 }) })));
const VORN3 = {
  title: 'VORN · FORM 3', name: 'What Remains', info: "D minor · 4/4 · 76 bpm · piano and a men's choir: a tolling low D under a hum, a lonely tune over broken chords, then the choir singing out over rolling octaves, falling chords cut off", bpm: 76, barLen: B16, cls: 'boss', loop: 1, gain: 0.84,
  mix: W_MIX,
  sections: [
    { name: 'TOLL', bars: 2, build: () => [...seq('f D1+D2.16 | D1+D2.8 D1+D2.8', 'piano', 0, z()), n16('piano', 'D6', 0, 8, 8, 'p'), n16('piano', 'A5', 1, 8, 8, 'pp'), ...hum(['D3 A3', 'D3 A3'], 0, 'pp')] },
    { name: 'A', bars: 8, build: () => [
      ...W_LOW.map((b, i) => seq('mf ' + b + '.16', 'piano', i, z())).flat(),
      ...arp(W_CH, [0, 1, 2, 3, 2, 1, 2, 1], 'piano', 0, z({ every: 2, dyn: 'mp', hold: 4 })),
      ...seq('mf ' + W_TUNE, 'piano', 0, z({ oct: 1 })),
      // the men humming under it, from the fifth bar
      ...hum(W_MEN.slice(4), 4, 'p'),
    ] },
    { name: 'B', bars: 8, build: () => [
      ...W_LOW.map((b, i) => seq('f ' + b + '.8 ' + b + '.8', 'piano', i, z())).flat(),
      ...arp(W_CH, [0, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 4, 5, 4, 3], 'piano', 0, z({ every: 1, dyn: 'mf', hold: 2 })),
      ...seq('f ' + oct(W_TUNE), 'piano', 0, z({ oct: 1 })),
      // the choir sings out: the chords, and the tune an octave below the piano's
      ...sing(W_MEN, 0, 'f'),
      ...seq('f ' + W_TUNE, 'gmchoir', 0, z({ oct: -1, attack: 0.1, release: 0.4 })),
      ...[6, 7].flatMap(b => [0, 2, 4, 6, 8, 10, 12, 14].map(s => W_CH[b].split(' ').map(x => n16('piano', x, b, s, 2, s % 4 ? 'f' : 'ff', { oct: 1 })))).flat(),
    ] },
    { name: 'FALL', bars: 4, build: () => [
      ...['D5 F5 A5 D6', 'C5 Eb5 G5 C6', 'Bb4 D5 F5 Bb5', 'A4 C#5 E5 A5'].flatMap((c, i) => [0, 4, 8, 12].flatMap(s => c.split(' ').map(x => n16('piano', x, i, s, 4, i < 2 ? 'ff' : 'f', { oct: s >= 8 ? -1 : 0 })))),
      ...seq('ff D1+D2.16 | C1+C2.16 | Bb0+Bb1.16 | A0+A1.16', 'piano', 0, z()),
      // the choir with each falling chord, cut off short
      ...['D3 A3 D4', 'C3 G3 Eb4', 'Bb2 F3 D4', 'A2 E3 C#4'].flatMap((c, i) => [0, 8].flatMap(st => c.split(' ').map(n => ({ ...n16('gmchoir', n, i, st, 3, i < 2 ? 'ff' : 'f'), o: z({ attack: 0.03, release: 0.12 }) })))),
    ] },
    { name: "A'", bars: 8, build: () => [
      ...W_LOW.map((b, i) => seq('p ' + b + '.16', 'piano', i, z({ oct: 1 }))).flat(),
      ...arp(W_CH, [0, -1, 2, -1, 3, -1, -1, -1], 'piano', 0, z({ every: 2, dyn: 'pp', oct: 1, hold: 6 })),
      ...seq('mp ' + W_TUNE, 'piano', 0, z({ oct: 2 })),
      ...hum(W_MEN, 0, 'pp'),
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

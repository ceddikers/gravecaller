'use strict';
// The Unswept Garden: Chiyo. See core/score.js.
(() => {
const { seq, arp, pads, drums, hit, rise, impact } = Mu;

// CHIYO, written new on 2026-12-05 from docs/plan/music-research/japanese-bosses.md, after two attempts the user
// threw out ("so much like a pokemon battle"; the opening worst of all). The research found that both had
// Pokemon's battle skeleton: a bass rocking on a half step in 3+3+2, a constant fast layer, a drum roll into the
// loop. So none of that here. Instead (Malenia's form, Tsukuyomi's drama, Sekiro's instruments):
// - a slow 6/8 sway, never 3+3+2 or 4/4;
// - one long, singable tune in the D in scale (D E flat G A B flat, C passing), long notes with bends, phrases
//   falling a half step into D or A; a solo violin is her voice, the shakuhachi its shadow;
// - harmony from D harmonic minor plus the in scale's E flat (the Neapolitan), one chord a bar or slower, E flat
//   never rocking against D in the bass; the koto and shamisen keep to the in scale's own notes;
// - her danger: violas circling quietly inside the scale; low strings and trombones stating her tune slowly;
// - drums only end phrases or mark a section; every sheathe gets silence;
// - the opening is a sound of stillness (one temple bowl, then nothing), never a build-up.
// Phase 2 is the same tune hardened and massed (more voices, low brass, drums, register), barely faster.
const ODK = { ks: [3, 2, 0, 1] }, TKO = { ks: [3, 2, 0, 1] };
const SHAKU = { vib: 22, vibRate: 5, breath: 0.45, release: 0.4 };
const OST = [1.3, 0.65, 0.8, 1.2, 0.65, 0.8, 1.15, 0.7, 1.25, 0.65, 0.8, 1.2, 0.65, 0.8, 1.1, 0.75];   // (the garden's raid uses it)
const T6 = (o = {}) => ({ barLen: 12, ...o });
const NM = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const nm = m => NM[m % 12] + (Math.floor(m / 12) - 1);
const upc = (c, n) => c.split(' ').map(x => nm(Mu.midi(x) + 12 * n)).join(' ');
const line = bars => bars.join(' | ');
// her tune, sixteen bars of 6/8 (a bar is 12 sixteenths): A is the draw and its answer, B the high line
const TA = ['A4.10/ Bb4.2', 'A4.4 G4.2 Eb4.4 D4.2', 'D4.12', 'r.6 G4.2 A4.2 C5.2', 'Bb4.4 A4.2 G4.4 A4.2', 'C5.10 Bb4.2', 'A4.12', 'r.12'];
const TB = ['D5.12/', 'C5.4 Bb4.2 A4.4 Bb4.2', 'A4.6 G4.4 Eb4.2', 'D4.12', 'G4.4 A4.2 Bb4.4 C5.2', 'D5.10 Eb5.2', 'Bb4.4 A4.2 G4.4 A4.2', 'Eb4.4 D4.8'];
// under it: Dm, B flat over D, Dm (a D pedal); Gm, E flat (the Neapolitan), A7 flat 9, Dm; then B flat, Gm, A7, Dm;
// Gm, E flat, A7 flat 9, Dm
const CA = ['D3 F3 A3', 'Bb2 D3 F3', 'D3 F3 A3', 'D3 F3 A3', 'G2 Bb2 D3', 'Eb3 G3 Bb3', 'A2 C#3 G3 Bb3', 'D3 F3 A3'];
const CB = ['Bb2 D3 F3', 'G2 Bb2 D3', 'A2 C#3 E3 G3', 'D3 F3 A3', 'G2 Bb2 D3', 'Eb3 G3 Bb3', 'A2 C#3 G3 Bb3', 'D3 F3 A3'];
const BA = ['D2', 'D2', 'D2', 'D2', 'G1', 'Eb2', 'A1', 'D2'], BB = ['Bb1', 'G1', 'A1', 'D2', 'G1', 'Eb2', 'A1', 'D2'];
// the koto's rolled chords, in scale notes only (never the C sharp or F of the harmony)
const KA = ['D4 A4 D5', 'D4 Bb4 D5', 'D4 A4 D5', 'D4 A4 D5', 'G3 D4 G4', 'Eb4 G4 Bb4', 'A3 G4 Bb4', 'D4 A4 D5'];
// the violas circling inside the harmony, an eighth a note
const CIRCA = ['A3 Bb3 A3 F3 D3 F3', 'F3 G3 F3 D3 F3 Bb3', 'A3 Bb3 A3 F3 D3 F3', 'A3 Bb3 A3 F3 D3 F3', 'Bb3 A3 G3 D3 G3 A3', 'G3 Bb3 G3 Eb3 D3 Eb3', 'A3 Bb3 A3 G3 E3 G3', 'A3 Bb3 A3 F3 D3 F3'];
const CIRCB = ['F3 G3 F3 D3 F3 Bb3', 'Bb3 A3 G3 D3 G3 A3', 'A3 Bb3 A3 G3 E3 G3', 'A3 Bb3 A3 F3 D3 F3', 'Bb3 A3 G3 D3 G3 A3', 'G3 Bb3 G3 Eb3 D3 Eb3', 'A3 Bb3 A3 G3 E3 G3', 'A3 Bb3 A3 F3 D3 F3'];
// a koto lilting in eighths through each bar's chord (low, mid, high, mid, high, mid): the 6/8 sway made audible
const KB = ['D4 Bb4 D5', 'G3 D4 G4', 'A3 G4 A4', 'D4 A4 D5', 'G3 D4 G4', 'Eb4 G4 Bb4', 'A3 G4 Bb4', 'D4 A4 D5'];
const lilt = (list, dyn, o = {}) => seq(dyn + ' ' + list.map(c => { const [a, b, d] = c.split(' '); return `${a}.2 ${b}.2 ${d}.2 ${b}.2 ${d}.2 ${b}.2`; }).join(' | '), 'gmkoto', 0, T6({ release: 0.8, ...o }));
// a soft drum on the two beats with a pickup into the next bar, so the sway moves forward
const LIFT = '4.....3...3.', LIFTF = 'X.....x...x.';
const circ = (list, inst, dyn, o = {}) => seq(dyn + ' ' + list.map(b => b.split(' ').map(n => n + '.2').join(' ')).join(' | '), inst, 0, T6(o));
const pedal = (bass, inst, dyn, o = {}) => seq(dyn + ' ' + bass.map(b => b + '.12').join(' '), inst, 0, T6(o));
// a koto chord rolled from the bottom on a bar's first beat
const roll = (notes, bar, dyn) => notes.split(' ').flatMap((n, i) => seq(`${dyn} r.${i * 0.5} ${n}.8 r.${4 - i * 0.5}`, 'gmkoto', bar, T6({ release: 2 })));
// a shamisen strike stacked three times, a hair apart (Asakura's overdubs)
const sham3 = (bar, step, a, b) => [0, 0.12, 0.25].flatMap((d, i) => seq(`r.${step + d} ${i ? 'f' : 'ff'} ${i === 1 ? b : a}.2' r.${10 - step - d}`, 'gmsham', bar, T6({ release: 0.3 })));
// phase 2's floor: a long-short figure (a dotted quarter, a quarter and an eighth) on each bar's bass
const longShort = (bass, inst, dyn, o = {}) => seq(dyn + ' ' + bass.map(b => `${b}.6^ ${b}.4 ${b}.2`).join(' | '), inst, 0, T6(o));

const CHIYO = {
  title: 'CHIYO', name: 'Still Blade', info: 'D in scale over D harmonic minor · 6/8 · walking · solo violin, shakuhachi, koto, circling violas, low strings, trombones, horns, choir, shamisen strikes, rin, taiko, giant drum', bpm: 100, barLen: 12, cls: 'chiyo', loop: 1, gain: 0.9,
  mix: { vln: 0.42, gmshaku: 0.34, gmkoto: 0.3, vla: 0.28, vc: 0.36, cb: 0.5, gmoohs: 0.26, gmchoir: 0.3, tbn: 0.34, horn: 0.4, gmtrem: 0.16, gmsham: 0.3, taiko: 0.26, odaiko: 0.3, timp: 0.45, rin: 0.38, gong: 0.36, piano: 0.42 },
  sections: [
    // stillness: one temple bowl over a low D and a soft "ooh", a bar of nothing, then the shakuhachi alone with the
    // first two bars of her tune
    { name: 'INTRO', bars: 4, build: () => [
      hit('rin', 3, 0, 0, 'mp', T6()),
      ...seq('ppp D2.48', 'cb', 0, T6({ attack: 1, release: 2 })), ...seq('ppp D3.48', 'vc', 0, T6({ attack: 1.5, release: 2 })),
      ...seq('ppp D4+A4.18> r.30', 'gmoohs', 0, T6({ attack: 1 })),
      ...seq('r.12 | r.12 | mp ' + TA[0] + ' | ' + TA[1], 'gmshaku', 0, T6(SHAKU)),
    ] },
    // the solo violin sings the tune; the koto rolls a chord on each downbeat; the giant drum is the full stop
    { name: 'A · VOICE', bars: 8, build: () => [
      ...seq('mf ' + line(TA), 'vln', 0, T6({ vib: 14, release: 0.6, attack: 0.08 })),
      ...lilt(KA, 'p'),
      ...drums('............|' + LIFT, 'taiko', 0, 7, T6(TKO)),
      ...pedal(BA, 'cb', 'p'), ...pedal(BA.map(b => upc(b, 1)), 'vc', 'pp'),
      ...pads(CA, 'gmoohs', 0, T6({ dyn: 'pp' })),
      hit('odaiko', 1, 7, 0, 'f', T6()), ...seq('f D1+D2.8> r.4', 'piano', 7, T6()),
    ] },
    // the violin an octave up for the draw, the shakuhachi answering with the second half; violas circling softly
    { name: 'B · SHADOW', bars: 8, build: () => [
      ...seq('mf ' + line([...TA.slice(0, 4), 'r.12', 'r.12', 'r.12', 'r.12']), 'vln', 0, T6({ oct: 1, vib: 14, release: 0.6 })),
      ...seq('mf ' + line(['r.12', 'r.12', 'r.12', 'r.12', ...TA.slice(4)]), 'gmshaku', 0, T6(SHAKU)),
      ...circ(CIRCA, 'vla', 'pp', { release: 0.3 }),
      ...pedal(BA, 'cb', 'p'), ...pads(CA, 'vc', 0, T6({ dyn: 'pp' })), ...pads(CA, 'gmoohs', 0, T6({ dyn: 'pp' })),
      ...KA.flatMap((k, i) => i % 2 ? [] : roll(k, i, 'p')), ...lilt(KA, 'pp', { oct: 1 }),
      ...drums(LIFT, 'taiko', 0, 8, T6(TKO)),
      hit('timp', 2, 3, 0, 'mf', T6()), hit('timp', 3, 7, 0, 'f', T6()),
    ] },
    // menace: her tune at half speed in the cellos, trombones and basses, a tremolo tritone high above, the men's
    // choir low, the taiko on every other bar
    { name: 'C · MENACE', bars: 8, build: () => [
      ...seq('mf A3.20/ Bb3.4 A3.8 G3.4 Eb3.8 D3.4 D3.24 r.12 G3.4 A3.4 C4.4', 'vc', 0, T6({ release: 0.4 })),
      ...seq('mp A3.20 Bb3.4 A3.8 G3.4 Eb3.8 D3.4 D3.24 r.12 G3.4 A3.4 C4.4', 'tbn', 0, T6({ release: 0.4 })),
      ...seq('mf A2.20 Bb2.4 A2.8 G2.4 Eb2.8 D2.4 D2.24 r.12 G2.4 A2.4 C3.4', 'cb', 0, T6()),
      ...seq('pp Eb5+A5.96<', 'gmtrem', 0, T6({ attack: 1 })),
      ...pads(['D3 A3', 'D3 A3', 'Bb2 F3', 'Bb2 F3', 'D3 A3', 'D3 A3', 'D3 A3', 'D3 A3'], 'gmchoir', 0, T6({ dyn: 'p' })),
      ...drums('............|X.....x.....', 'taiko', 0, 8, T6(TKO)),
      hit('timp', 3, 7, 0, 'f', T6()),
    ] },
    // the high line on violin an octave up, horns below it, the violas circling louder, the choir; the shamisen
    // strikes only at the end of each two bars; the giant drum and gong close it
    { name: 'D · HIGH LINE', bars: 8, build: () => [
      ...seq('f ' + line(TB), 'vln', 0, T6({ oct: 1, vib: 14, release: 0.5 })),
      ...seq('mf ' + line(TB), 'horn', 0, T6({ oct: -1, release: 0.5 })),
      ...circ(CIRCB, 'vla', 'mp', { release: 0.3 }),
      ...pedal(BB, 'cb', 'mf'), ...pads(CB, 'gmchoir', 0, T6({ dyn: 'mp' })), ...pads(CB, 'vc', 0, T6({ dyn: 'p' })),
      ...[[1, 'G3+D4'], [3, 'D3+D4'], [5, 'Eb3+Bb3'], [7, 'D3+D4']].flatMap(([b, n]) => seq(`r.6 f ${n}.2' r.4`, 'gmsham', b, T6({ release: 0.3 }))),
      ...lilt(KB, 'mp'), ...drums(LIFTF, 'taiko', 0, 7, T6(TKO)),
      hit('odaiko', 1, 7, 0, 'f', T6()), hit('gong', 0, 7, 0, 'mf', T6()), ...seq('f D1+D2.8> r.4', 'piano', 7, T6()),
    ] },
    // the sheathe: silence but for the pedal, a temple bowl, two koto notes falling into D, a soft "ooh"
    { name: 'E · SHEATHE', bars: 4, build: () => [
      hit('rin', 2, 0, 0, 'mp', T6()),
      ...seq('pp D2.36 r.12', 'cb', 0, T6({ release: 2 })),
      ...seq('r.12 | p A4.12 | r.6 Eb4.2 D4.4 | r.12', 'gmkoto', 0, T6({ release: 2 })),
      ...seq('pp D4+A4.24> r.24', 'gmoohs', 0, T6({ attack: 1 })),
    ] },
  ],
};
SONGS['boss-chiyo'] = CHIYO;

const CHIYO2 = {
  title: 'CHIYO · PHASE 2', name: 'Unsheathed', info: 'D in scale over D harmonic minor · 6/8 · a little faster · violins and violas in octaves, shakuhachi, low strings, piano and tuba in a long-short figure, horns, trombones, full choir, stacked shamisen, taiko, giant drum, tubular bells', bpm: 114, barLen: 12, loop: 1, gain: 0.76,
  mix: { vln: 0.4, vla: 0.3, vc: 0.38, cb: 0.48, vlnspic: 0.24, gmtrem: 0.18, gmshaku: 0.34, gmkoto: 0.3, horn: 0.42, tbn: 0.38, tuba: 0.36, gmchoir: 0.32, gmoohs: 0.24, gmsham: 0.3, piano: 0.4, taiko: 0.28, odaiko: 0.32, timp: 0.45, gong: 0.38, crash: 0.2, bdrum: 0.3, gmtubes: 0.28, rin: 0.38 },
  // the unsheathing: the piano alone and slow with the first bars of her tune, the C sharp in it for the first
  // time, then a temple bowl and a bar of silence
  rise: { bars: 4, build: () => [
    ...seq('p A4.10 Bb4.2 | A4.4 G4.2 E4.4 C#4.2 | D4.12 | r.12', 'piano', 0, T6({ release: 1.5 })),
    ...seq('pp D2+A2.12 | A1+E2+A2.12 | D2.12 | r.12', 'piano', 0, T6({ release: 1.5 })),
    hit('rin', 3, 2, 0, 'mf', T6()),
    ...seq('pp D2.36 r.12', 'cb', 0, T6({ release: 1 })),
  ] },
  sections: [
    // one blow: the giant drum, gong and bass drum with the choir, brass, strings and piano on E flat (the
    // Neapolitan), falling at once to a bare D
    { name: 'IMPACT', bars: 2, build: () => [
      hit('odaiko', 1, 0, 0, 'ff', T6()), hit('gong', 0, 0, 0, 'ff', T6()), hit('bdrum', 0, 0, 0, 'ff', T6()),
      ...seq('ff Eb3+G3+Bb3+Eb4.6 D3+D4.18>', 'gmchoir', 0, T6()),
      ...seq('ff Eb3+G3+Bb3.6 D3.18>', 'tbn', 0, T6()), ...seq('f Eb3+G3+Bb3.6 D3.18>', 'horn', 0, T6()),
      ...seq('ff Eb2.6 D2.18>', 'tuba', 0, T6()), ...seq('ff Eb2.6 D2.18>', 'cb', 0, T6()),
      ...seq('ff Eb4+G4+Bb4.6 D4+D5.18>', 'vln', 0, T6()),
      ...seq('ff Eb1+Eb2.6 D1+D2.18>', 'piano', 0, T6()),
      ...sham3(0, 0, 'Eb3+Bb3+Eb4', 'Eb3+Eb4'),
    ] },
    // the floor hardened: low strings, tuba and piano in a long-short figure, the taiko on both beats, horns and
    // trombones taking her tune low, the choir, stacked shamisen on the phrase ends
    { name: 'A2 · HARDENED', bars: 8, build: () => [
      hit('odaiko', 1, 0, 0, 'f', T6()),
      ...longShort(BA, 'cb', 'f'), ...longShort(BA, 'vc', 'f', { oct: 1, release: 0.2 }), ...longShort(BA, 'tuba', 'mf'),
      ...BA.flatMap((b, i) => seq(`f ${nm(Mu.midi(b) - 12)}+${b}.6> r.6`, 'piano', i, T6())),
      ...drums('X.....X...x.', 'taiko', 0, 8, T6(TKO)),
      ...seq('f ' + line(TA), 'horn', 0, T6({ oct: -1, release: 0.4 })),
      ...seq('mf ' + line(TA), 'tbn', 0, T6({ oct: -1, release: 0.4 })),
      ...pads(CA, 'gmchoir', 0, T6({ dyn: 'mp' })),
      ...sham3(3, 6, 'D3+A3+D4', 'D3+D4'), ...sham3(7, 6, 'D3+A3+D4', 'D3+D4'),
    ] },
    // her tune in octaves on violins and violas, the circling now loud and high, a high tremolo, the full choir; the
    // taiko only in the second half
    { name: 'B2 · MASSED', bars: 8, build: () => [
      hit('crash', 1, 0, 0, 'mf', T6()), hit('odaiko', 1, 0, 0, 'f', T6()),
      ...seq('f ' + line(TA), 'vln', 0, T6({ oct: 1, vib: 12, release: 0.4 })),
      ...seq('f ' + line(TA), 'vla', 0, T6({ vib: 10, release: 0.4 })),
      ...circ(CIRCA.map(c => upc(c, 1)), 'vlnspic', 'f'),
      ...pads(CA.map(c => upc(c, 1)), 'gmtrem', 0, T6({ dyn: 'mp' })),
      ...pads(CA, 'gmchoir', 0, T6({ dyn: 'f' })),
      ...longShort(BA, 'cb', 'f'), ...longShort(BA, 'tuba', 'mf'),
      ...drums('4.....3...3.|4.....3...3.|4.....3...3.|4.....3...3.|X.....X...x.', 'taiko', 0, 8, T6(TKO)), ...lilt(KA, 'mf', { oct: 1 }),
      ...sham3(3, 6, 'D3+A3+D4', 'D3+D4'), ...sham3(7, 6, 'D3+A3+D4', 'D3+D4'),
    ] },
    // a dialogue: two bars of her old voice (violin and shakuhachi, thin and exposed), then two bars of the low
    // choir, trombones, horns, tuba and the giant drum slamming back; twice
    { name: 'C2 · DIALOGUE', bars: 8, build: () => [
      ...seq('f ' + line([TB[0], TB[1], 'r.12', 'r.12', TB[4], TB[5], 'r.12', 'r.12']), 'vln', 0, T6({ oct: 1, vib: 16, release: 0.5 })),
      ...seq('mf ' + line([TB[0], TB[1], 'r.12', 'r.12', TB[4], TB[5], 'r.12', 'r.12']), 'gmshaku', 0, T6(SHAKU)),
      ...seq('pp D2.24 r.24 D2.24 r.24', 'cb', 0, T6()),
      ...seq('ff ' + line(['r.12', 'r.12', TB[2], TB[3], 'r.12', 'r.12', TB[6], TB[7]]), 'tbn', 0, T6({ oct: -1, release: 0.3 })),
      ...seq('f ' + line(['r.12', 'r.12', TB[2], TB[3], 'r.12', 'r.12', TB[6], TB[7]]), 'horn', 0, T6({ oct: -1, release: 0.3 })),
      ...pads([null, null, CB[2], CB[3], null, null, CB[6], CB[7]], 'gmchoir', 0, T6({ dyn: 'ff' })),
      ...seq('ff r.24 ' + BB[2] + '.12 ' + BB[3] + '.12 r.24 ' + BB[6] + '.12 ' + BB[7] + '.12', 'tuba', 0, T6()),
      ...seq('ff r.24 ' + BB[2] + '.12 ' + BB[3] + '.12 r.24 ' + BB[6] + '.12 ' + BB[7] + '.12', 'cb', 0, T6()),
      hit('odaiko', 1, 2, 0, 'ff', T6()), hit('odaiko', 1, 6, 0, 'ff', T6()), hit('timp', 3, 3, 6, 'f', T6()), hit('timp', 3, 7, 6, 'f', T6()),
      ...seq('ff A0+A1.6> r.18 r.24 A0+A1.6> r.18 r.24', 'piano', 0, T6()).map(e => ({ ...e, t: e.t + 24 })),
    ] },
    // the climax: the high line in all the strings, horns and choir, a high voice doubling it, tubular bells on the
    // long notes, the long-short floor, the taiko throughout, stacked shamisen every two bars, the gong at the ends
    { name: 'D2 · CLIMAX', bars: 8, build: () => [
      hit('crash', 1, 0, 0, 'f', T6()), hit('odaiko', 1, 0, 0, 'ff', T6()), hit('gong', 0, 0, 0, 'f', T6()), hit('gong', 0, 7, 0, 'f', T6()),
      ...seq('ff ' + line(TB), 'vln', 0, T6({ oct: 1, vib: 12, release: 0.4 })),
      ...seq('f ' + line(TB), 'vla', 0, T6({ vib: 10, release: 0.4 })),
      ...seq('mf ' + line(TB), 'vc', 0, T6({ oct: -1, release: 0.4 })),
      ...seq('f ' + line(TB), 'horn', 0, T6({ oct: -1, release: 0.4 })),
      ...seq('mf ' + line(TB), 'gmoohs', 0, T6({ attack: 0.1 })),
      ...pads(CB, 'gmchoir', 0, T6({ dyn: 'f' })), ...pads(CB.map(c => upc(c, 1)), 'gmchoir', 0, T6({ dyn: 'mf' })),
      ...pads(CB.map(c => upc(c, 1)), 'gmtrem', 0, T6({ dyn: 'mp' })),
      ...[[0, 'D5'], [3, 'D4'], [5, 'D5']].map(([b, n]) => seq(`f ${n}.12`, 'gmtubes', b, T6({ release: 3 }))[0]),
      ...longShort(BB, 'cb', 'ff'), ...longShort(BB, 'tuba', 'f'),
      ...BB.flatMap((b, i) => seq(`f ${nm(Mu.midi(b) - 12)}+${b}.6> r.6`, 'piano', i, T6())),
      ...drums('X.....x.x.x.|X.....X...x.', 'taiko', 0, 8, T6(TKO)), ...lilt(KB, 'mf', { oct: 1 }),
      ...sham3(1, 6, 'G3+D4+G4', 'G3+G4'), ...sham3(3, 6, 'D3+A3+D4', 'D3+D4'), ...sham3(5, 6, 'Eb3+Bb3+Eb4', 'Eb3+Eb4'), ...sham3(7, 6, 'D3+A3+D4', 'D3+D4'),
    ] },
    // the sheathe: half a bar of silence, a temple bowl, the koto falling into D
    { name: 'E2 · SHEATHE', bars: 2, build: () => [
      hit('rin', 2, 0, 0, 'mf', T6()),
      ...seq('p D2.24', 'cb', 0, T6({ release: 1 })),
      ...seq('r.12 | r.6 p Eb4.2 D4.4', 'gmkoto', 0, T6({ release: 2 })),
    ] },
  ],
};
CHIYO.p2 = 'boss-chiyo-2';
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

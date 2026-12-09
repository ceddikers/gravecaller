'use strict';
// The Ronin General (docs/plan/19 section 10). See core/score.js.
//   Following music-research/japanese-bosses.md and plan 19: no battle skeleton (no rocking bass, no constant fast
//   layer, no drum roll into the loop), no heroic major. The E in scale (E F A B C), slow 4/4.
//   Form 1, "Brush and Gravel": spare and severe. A breathy shakuhachi carries one long tune with bends and falls;
//   the koto plucks a note or a small chord and lets it ring; long silences, cut by a single taiko when he seals.
//   Form 2, "The Painted World": the same tune, driven by taiko and low strings. Each stance takes the lead in turn:
//   the tiger the drums, the crane a high flute, the serpent the low strings; then all of them.
//   The last act, "Death Poem": the same tune slowed to one shakuhachi line over silence. He stops it himself
//   (songNow = null) when the duel's blue warning starts.
(() => {
const { seq, pads, drums, hit } = Mu;
const B4 = (o = {}) => ({ barLen: 16, ...o });
const SHAKU = { vib: 20, vibRate: 4.6, breath: 0.5, release: 0.5 };
const line = bars => bars.join(' | ');
// his tune: A falls from E to A and stops; B climbs to A and falls the whole way to the low E
const TA = ['E5.12/ F5.4', 'E5.6 C5.2 B4.8', 'A4.16', 'r.16', 'B4.8/ C5.4 E5.4', 'F5.8 E5.4 C5.4', 'B4.12 A4.4_', 'r.16'];
const TB = ['A5.12/ B5.4', 'A5.6 F5.2 E5.8', 'C5.8 B4.4 A4.4', 'B4.16', 'E5.8/ F5.4 E5.4', 'C5.6 B4.2 A4.8', 'F4.8 E4.8~', 'E4.16'];
// under it, one chord a bar or slower, in scale notes only: A minor and F over a long E, the F the darkness in it
const CA = ['E3 B3', 'A2 E3 C4', 'A2 E3', null, 'F2 C3 A3', 'F2 C3 F3', 'E2 B2 E3', null];
const CB = ['A2 E3 C4', 'F2 C3 A3', 'A2 E3', 'E2 B2', 'A2 E3 C4', 'F2 C3 A3', 'F2 C3', 'E2 B2 E3'];
// the same, voiced for the men's voices (nothing under A2)
const VOX = ['A2 E3 C4', 'C3 F3 A3', 'A2 E3 A3', 'B2 E3 B3', 'A2 E3 C4', 'C3 F3 A3', 'C3 F3', 'B2 E3 B3'];
// the koto: one rolled chord at the start of a bar, then nothing
const roll = (notes, bar, dyn, at = 0) => notes.split(' ').flatMap((n, i) => seq(`${dyn} r.${at + i * 0.5} ${n}.8 r.${8 - at - i * 0.5}`, 'gmkoto', bar, B4({ release: 2.5 })));
const KROLL = ['E4 B4 E5', 'A3 E4 C5', null, null, 'F3 C4 A4', null, 'E4 B4', null];
// form 2's floor: the low strings on each bar's root, long then short, never rocking
const floor = (roots, inst, dyn, o = {}) => seq(dyn + ' ' + roots.map(r => `${r}.10^ ${r}.6'`).join(' | '), inst, 0, B4(o));
const RA = ['E2', 'A1', 'A1', 'E2', 'F1', 'F1', 'E2', 'E2'], RB = ['A1', 'F1', 'A1', 'E2', 'A1', 'F1', 'F1', 'E2'];
// the tiger's drums: heavy, with space; the pickup on the last eighth pushes into the next bar
const TIGER = 'X.......x...6.7.|9.......x.....8.';

const RONIN = {
  title: 'THE RONIN GENERAL', name: 'Brush and Gravel', info: 'E in scale · 4/4 · slow · shakuhachi, koto, low strings, men\'s voices, rin, taiko, giant drum', bpm: 64, barLen: 16, loop: 1, gain: 0.9,
  mix: { gmshaku: 0.42, gmkoto: 0.34, cb: 0.42, vc: 0.32, gmoohs: 0.22, rin: 0.36, taiko: 0.34, odaiko: 0.36, gong: 0.3, gmsham: 0.28 },
  sections: [
    // the drop's tap was the first beat: a temple bowl, the low E, then the shakuhachi alone with the tune's start
    { name: 'TAP', bars: 4, build: () => [
      hit('rin', 2, 0, 0, 'mp', B4()),
      ...seq('ppp E2.64', 'cb', 0, B4({ attack: 1.2, release: 2 })),
      ...seq('r.16 | mp ' + TA[0] + ' | ' + TA[1] + ' | ' + TA[2], 'gmshaku', 0, B4(SHAKU)),
    ] },
    // the tune on the shakuhachi; the koto plucks and lets ring; a single taiko where the phrase lands
    { name: 'A · BRUSH', bars: 8, build: () => [
      ...seq('mf ' + line(TA), 'gmshaku', 0, B4(SHAKU)),
      ...KROLL.flatMap((k, i) => k ? roll(k, i, 'p') : []),
      ...seq('pp E2.32 A1.32 F1.32 E2.32', 'cb', 0, B4({ release: 1.5 })),
      hit('taiko', 0, 3, 0, 'f', B4()), hit('odaiko', 1, 7, 0, 'mf', B4()),
    ] },
    // the high answer; the men's voices low under it; the koto answers the long notes
    { name: 'B · GRAVEL', bars: 8, build: () => [
      ...seq('mf ' + line(TB), 'gmshaku', 0, B4(SHAKU)),
      ...pads(VOX, 'gmoohs', 0, B4({ dyn: 'pp' })),
      ...seq('p ' + line(['r.12 E5.4', 'r.16', 'r.8 A4.4 E4.4', 'B4.16', 'r.12 C5.4', 'r.16', 'r.8 F4.4 E4.4', 'r.16']), 'gmkoto', 0, B4({ release: 2 })),
      ...seq('pp ' + line(['A1.16', 'F1.16', 'A1.16', 'E2.16', 'A1.16', 'F1.16', 'F1.16', 'E2.16']), 'cb', 0, B4({ release: 1 })),
      hit('taiko', 0, 3, 8, 'f', B4()), hit('taiko', 1, 7, 0, 'ff', B4()),
    ] },
    // near silence: a bowl, two koto notes falling to E, one deep drum
    { name: 'C · STILL', bars: 4, build: () => [
      hit('rin', 1, 0, 0, 'mp', B4()),
      ...seq('r.16 | p F4.8 E4.8 | r.16 | r.16', 'gmkoto', 0, B4({ release: 2.5 })),
      ...seq('ppp E2.48 r.16', 'cb', 0, B4({ release: 1.5 })),
      hit('odaiko', 2, 3, 0, 'mp', B4()),
    ] },
  ],
};
SONGS['boss-ronin'] = RONIN;

const RONIN2 = {
  title: 'THE RONIN GENERAL · FORM 2', name: 'The Painted World', info: 'E in scale · 4/4 · a little faster · taiko, giant drum, low strings, trombones, shakuhachi and flute, koto, shamisen, choir, gong', bpm: 72, barLen: 16, loop: 0, gain: 0.8,
  mix: { gmshaku: 0.4, flute: 0.34, gmkoto: 0.3, cb: 0.5, vc: 0.42, vctrem: 0.2, tbn: 0.36, tuba: 0.32, gmchoir: 0.3, gmoohs: 0.24, gmsham: 0.3, taiko: 0.36, odaiko: 0.4, shime: 0.24, gong: 0.36, rin: 0.36 },
  // the ring off the blade: one giant drum and the gong, which is the first taiko of form 2
  rise: { bars: 1, build: () => [hit('odaiko', 1, 0, 0, 'ff', B4()), hit('gong', 0, 0, 0, 'f', B4()), ...seq('f E1+E2.16>', 'cb', 0, B4())] },
  sections: [
    // the tiger leads: the drums carry the tune's rhythm; the low strings and trombones take the tune an octave down
    { name: 'TIGER', bars: 8, build: () => [
      ...drums(TIGER, 'taiko', 0, 8, B4()), ...drums('X...............|................', 'odaiko', 0, 8, B4()),
      ...floor(RA, 'cb', 'f'), ...floor(RA, 'tuba', 'mp'),
      ...seq('f ' + line(TA), 'vc', 0, B4({ oct: -1, release: 0.4 })), ...seq('mf ' + line(TA), 'tbn', 0, B4({ oct: -1, release: 0.4 })),
      ...[3, 7].flatMap(b => seq('r.12 f E3+B3.2\' r.2', 'gmsham', b, B4({ release: 0.3 }))),
    ] },
    // the crane leads: the high flute and shakuhachi in octaves on the answer, the koto under it, the drums thin to
    // the small drum and a hit on each fourth bar
    { name: 'CRANE', bars: 8, build: () => [
      ...seq('f ' + line(TB), 'flute', 0, B4({ release: 0.5, vib: 14, oct: 1 })),
      ...seq('mf ' + line(TB), 'gmshaku', 0, B4(SHAKU)),
      ...CB.flatMap((c, i) => i % 2 ? [] : roll(c.split(' ').map(n => n.replace(/\d/, d => +d + 2)).join(' '), i, 'mp')),
      ...drums('6...4...6...4...', 'shime', 0, 8, B4()), hit('taiko', 0, 3, 0, 'f', B4()), hit('taiko', 1, 7, 0, 'f', B4()),
      ...pads(VOX, 'gmoohs', 0, B4({ dyn: 'p' })), ...seq('mp ' + RB.map(r => r + '.16').join(' '), 'cb', 0, B4()),
    ] },
    // the serpent leads: the tune slow and low in the cellos and basses, a trembling E under it, the drums only at
    // the phrase ends
    { name: 'SERPENT', bars: 8, build: () => [
      ...seq('f ' + TA.slice(0, 4).map(b => b.replace(/\.(\d+)/g, (m, n) => '.' + n * 2)).join(' '), 'vc', 0, B4({ oct: -1, release: 0.6 })),
      ...seq('mf ' + TA.slice(0, 4).map(b => b.replace(/\.(\d+)/g, (m, n) => '.' + n * 2)).join(' '), 'cb', 0, B4({ oct: -2, release: 0.6 })),
      ...seq('pp E3+F3.128<', 'vctrem', 0, B4({ attack: 1 })),
      ...pads(['E2 B2', null, 'A1 E2', null, 'F1 C2', null, 'E2 B2', null], 'gmchoir', 0, B4({ dyn: 'mp', oct: 2 })),
      hit('odaiko', 1, 3, 0, 'f', B4()), hit('odaiko', 1, 7, 0, 'ff', B4()), hit('taiko', 0, 7, 8, 'f', B4()),
    ] },
    // all of them: the answer high and low at once, the tiger's drums, the choir, the gong to close
    { name: 'ALL', bars: 8, build: () => [
      ...seq('f ' + line(TB), 'flute', 0, B4({ release: 0.5, vib: 14 })),
      ...seq('f ' + line(TB), 'vc', 0, B4({ oct: -1, release: 0.4 })), ...seq('mf ' + line(TB), 'tbn', 0, B4({ oct: -2, release: 0.4 })),
      ...drums(TIGER, 'taiko', 0, 8, B4()), ...drums('X...............', 'odaiko', 0, 8, B4()),
      ...floor(RB, 'cb', 'f'), ...pads(CB, 'gmchoir', 0, B4({ dyn: 'mf' })),
      ...[1, 3, 5, 7].flatMap(b => seq('r.12 f A3+E4.2\' r.2', 'gmsham', b, B4({ release: 0.3 }))),
      hit('gong', 0, 7, 8, 'f', B4()),
    ] },
  ],
};
SONGS['boss-ronin-2'] = RONIN2;

// the last act: one shakuhachi, the tune at half speed, over nothing but a bowl now and then
const slow = bars => bars.map(b => b.replace(/\.(\d+)/g, (m, n) => '.' + n * 2)).join(' ');
const RONIN3 = {
  title: 'THE RONIN GENERAL · LAST', name: 'Death Poem', info: 'E in scale · 4/4 · very slow · a lone shakuhachi, rin', bpm: 56, barLen: 16, loop: 0, gain: 0.85,
  mix: { gmshaku: 0.46, rin: 0.3, cb: 0.3 },
  sections: [
    { name: 'POEM', bars: 16, build: () => [
      hit('rin', 1, 0, 0, 'p', B4()), hit('rin', 2, 8, 0, 'pp', B4()),
      ...seq('mp ' + slow(TA), 'gmshaku', 0, B4({ ...SHAKU, breath: 0.6 })),
      ...seq('ppp E2.64 r.64 E2.64 r.64', 'cb', 0, B4({ attack: 2, release: 3 })),
    ] },
  ],
};
SONGS['boss-ronin-3'] = RONIN3;

// his gate's floors use the moonlit way's music until the temple has its own
if (SONGS['gate-moon'] && !SONGS['gate-temple']) { SONGS['gate-temple'] = SONGS['gate-moon']; if (SONGS['gate-moon-hush']) SONGS['gate-temple-hush'] = SONGS['gate-moon-hush']; }
})();

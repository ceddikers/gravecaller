'use strict';
// The Archmage's last act, "hold it open" (boss/mage-last.js): he pushes his own halves shut like a book closing on
// the hall, and the gap between them is the clock. Act 2 stops dead; this plays until he tires or the halves meet.
//   ARCHMAGE · LAST PAGE · "Hold It Open". F minor, 4/4, 120 bpm.
//   A clock: a wooden tick on every beat and the timpani on the heartbeat, never letting go. Under it the strings
//   tremble on F and G flat (the flat second of act 2, now held, not stabbed) and the choir climbs a half step every
//   two bars, the pressure of the closing book. Over it the horns play the first phrase of act 1's tune, slow, as if
//   he is reading the last page aloud. The second time round the drums double and the trombones take the tune an
//   octave down. It loops on that, so it holds as long as the mechanic does.
// Played by Archmage.songNow while the last page is open (below). See core/score.js.
(() => {
const { seq, arp, pads, drums, hit, DYN, midi } = Mu;
const BL = 16;
const z = (o = {}) => ({ barLen: BL, ...o });
// the clock: a tick on every beat (the first of each bar harder), the timpani on one and three
const clock = (bar, n, lv = 1) => [
  ...drums('9...6...6...6...', 'wood', bar, n, z({ v: 0.8 * lv })),
  ...drums('X.......7.......', 'timp', bar, n, z({ v: 0.9 * lv })),
];
// the pressure: the choir's chord climbing a half step every two bars, over a trembling F and G flat
const CLIMB = ['F3 Ab3 C4', 'Gb3 A3 Db4', 'G3 Bb3 D4', 'Ab3 B3 Eb4'];
const press = (bar, dyn) => [
  ...pads(CLIMB, 'gmchoir', bar, z({ per: 2, dyn, swell: 1, attack: 0.6, vib: 22, vibRate: 5.5 })),
  ...pads(['F2 Gb2', 'F2 Gb2', 'F2 Gb2', 'F2 Gb2'], 'vctrem', bar, z({ per: 2, dyn, swell: 1 })),
  ...pads(['F1', 'F1', 'F1', 'F1'], 'organped', bar, z({ per: 2, dyn: 'mf', swell: 0 })),
];
// the first phrase of act 1's tune, slowed to half speed (each note twice as long)
const PHRASE = 'F3.12 G3.4 | Ab3.16 | C4.16 | Db4.8 C4.8 | Bb3.12 Ab3.4 | Gb3.8 E3.8 | F3.16~ | F3.16';
const HOLD = {
  title: 'THE ARCHMAGE · LAST PAGE', name: 'Hold It Open', info: 'F minor, flat second · 4/4 · 120 bpm · a ticking clock and a timpani heartbeat, trembling strings, a choir climbing by half steps, act 1\'s tune slowed on horns',
  bpm: 120, barLen: BL, cls: 'boss', loop: 1, gain: 0.8,
  mix: { wood: 0.42, timp: 0.48, timproll: 0.36, gmchoir: 0.34, vctrem: 0.32, organped: 0.3, horn: 0.4, tbn: 0.38, cb: 0.34, cbspic: 0.4, odaiko: 0.38, bdrum: 0.34, gong: 0.3, crash: 0.2, vln: 0.3 },
  sections: [
    // the book starts to shut: a roll, the clock starts, the trembling comes in
    { name: 'SHUTTING', bars: 2, build: () => [
      hit('gong', 1, 0, 0, 'mf', z()), hit('timproll', 0, 0, 0, 'f', z()),
      ...clock(0, 2, 0.8),
      ...pads(['F2 Gb2'], 'vctrem', 0, z({ per: 2, dyn: 'mp', swell: 1 })),
      ...seq('mp F1.32<', 'cb', 0, z()),
    ] },
    // the tune on the horns over the climbing choir and the clock
    { name: 'READ', bars: 8, build: () => [
      ...clock(0, 8),
      ...press(0, 'mf'),
      ...seq('mf ' + PHRASE, 'horn', 0, z({ attack: 0.08, release: 0.5 })),
      ...arp(['F1', 'Gb1', 'G1', 'Ab1', 'F1', 'Gb1', 'G1', 'Ab1'].map(n => n.replace('1', '2')), [0, -1, 0, -1, 0, 0, -1, 0], 'cbspic', 0, z({ every: 2, dyn: 'mf', accent: true })),
    ] },
    // the second time: the drums double, the trombones take the tune an octave down, violins tremble high
    { name: 'HOLD', bars: 8, build: () => [
      ...clock(0, 8, 1.1),
      ...drums('X...6...X...6.6.', 'odaiko', 0, 8, z({ v: 0.9 })), ...drums('X.......X.......', 'bdrum', 0, 8, z()),
      ...press(0, 'f'),
      ...seq('f ' + PHRASE, 'tbn', 0, z({ oct: -1, attack: 0.06, release: 0.4 })),
      ...seq('mf ' + PHRASE, 'horn', 0, z({ attack: 0.08, release: 0.5 })),
      ...pads(['F5 Gb5', null, 'Ab5 A5', null], 'vln', 0, z({ per: 2, dyn: 'mp', swell: 1, attack: 0.4 })),
      hit('crash', 0, 0, 0, 'mf', z()), hit('crash', 0, 4, 0, 'mf', z()),
    ] },
  ],
};
SONGS['boss-mage-3'] = HOLD;

// The last page plays its own piece; once he tires or the clap lands, the fight's own music decides again.
if (typeof Archmage !== 'undefined' && !Object.getOwnPropertyDescriptor(Archmage.prototype, 'songNow')) {
  Object.defineProperty(Archmage.prototype, 'songNow', {
    get() { return this.state === 'mech' && this.mechId === 'lastpage' && !this.dead ? 'boss-mage-3' : undefined; },
    configurable: true,
  });
}
})();

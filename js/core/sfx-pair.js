'use strict';
// Pair skills' own sounds (shadows/pair.js): the two of them going together, and each move's big moment. Each boss
// shadow's own sounds still play under these (its howl, its bell, its silk); these are what make it a pair skill.
// Made the way core/sfx-new.js makes sounds, a little different every play. Loaded after it.
(() => {
const K = Sfx.kit, { tone, noise, swish, ring, burst, thump, scrape, vary } = K;
const R = (a, b) => a + Math.random() * (b - a);

Sfx.add({
  // the two of them go: a low swell under two notes a fifth apart, his and the shadow's, that meet
  pairGo() {
    tone(110, 220, 0.35, 'sine', 0.16); tone(82, 164, 0.4, 'triangle', 0.08);
    tone(392, 392, 0.7, 'triangle', 0.05, 0.12); tone(587, 587, 0.7, 'triangle', 0.045, 0.16);
    noise(0.5, 300, 2600, 0.08, 1.2, 'bandpass', 0.04);
    ring({ t: 0.18, f: 1568, dur: 0.8, vol: 0.03, parts: [1, 2.01, 3] });
  },
  // a blink across the floor, leaving afterimages: a quick zip with a high whine
  pairZip() {
    swish({ dur: 0.14, f0: 1400, fp: 6200, f1: 2400, q: 2.4, vol: 0.4, pan: R(-0.6, 0.6) });
    tone(2400 * vary(0.05), 5200, 0.12, 'sine', 0.035); burst({ t: 0.1, dur: 0.02, f: 4200, q: 3, vol: 0.12 });
  },
  // Rourke's gift reaching the hunter: two notes ringing into one
  pairGift() {
    ring({ f: 1174.7, dur: 1.6, vol: 0.07, parts: [1, 2.01, 3.02] }); ring({ t: 0.08, f: 1568, dur: 1.5, vol: 0.06, parts: [1, 2.01] });
    tone(196, 196, 1.4, 'sine', 0.1, 0.05); noise(0.8, 1200, 5200, 0.05, 1.6, 'bandpass', 0.05);
  },

  // Run Down: the vault off the wolf's back into the floor
  rdLand() {
    thump({ f0: 150, f1: 32, dur: 0.6, vol: 0.85 }); burst({ dur: 0.5, f: 700, f1: 80, type: 'lowpass', vol: 0.5 });
    swish({ t: -0.0, dur: 0.18, f0: 400, fp: 2200, f1: 500, q: 1.2, vol: 0.5 });
    for (let i = 0; i < 6; i++) burst({ t: 0.08 + Math.random() * 0.4, dur: 0.03, f: R(600, 2200), q: 3, vol: 0.08 });
  },
  // Bell Swing: let go at the top of the swing, the bell ringing on as he flies
  bsFling() {
    swish({ dur: 0.4, f0: 220, fp: 1300, f1: 260, q: 0.9, vol: 0.6 });
    ring({ t: 0.05, f: 196 * vary(0.03), dur: 2.4, vol: 0.12, parts: [1, 2.4, 3.01, 4.2, 5.4], bend: 0.998 });
    thump({ t: 0.05, f0: 90, f1: 40, dur: 0.4, vol: 0.4 });
  },
  // Cocoon Cut: the cocoon torn open by the rising cut, silk giving way strand by strand
  ccRip() {
    scrape({ dur: 0.36, f0: 5200, f1: 1600, vol: 0.2 });
    for (let i = 0; i < 9; i++) burst({ t: i * 0.028 + Math.random() * 0.01, dur: 0.018, f: R(3000, 7000), q: 5, vol: 0.1 });
    swish({ t: 0.02, dur: 0.24, f0: 500, fp: 3600, f1: 900, q: 1.4, vol: 0.5 }); thump({ t: 0.05, f0: 130, f1: 60, dur: 0.18, vol: 0.25 });
  },
  // Crossed Oath: one blade of the maelstrom passing (quiet, many of them)
  coStorm(v = 0) {
    swish({ dur: 0.07, f0: 1800, fp: 5200 + v * 400, f1: 2400, q: 2.4, vol: 0.2 + v * 0.1, pan: R(-0.8, 0.8) });
    if (v) ring({ f: R(2600, 3400), dur: 0.2, vol: 0.02, parts: [1, 2.7] });
  },
  // Father and Son: the charge in both of them, rising
  fsCharge() {
    tone(55, 110, 0.95, 'sawtooth', 0.05); tone(110, 220, 0.95, 'sine', 0.1); tone(330, 660, 0.95, 'triangle', 0.03);
    noise(0.95, 200, 2400, 0.12, 1.1, 'bandpass');
    for (let i = 0; i < 6; i++) burst({ t: 0.1 + i * 0.13, dur: 0.03, f: 1800 + i * 300, q: 4, vol: 0.05 + i * 0.01 });
  },
  // and the two beams going out as one: a huge roar under a high whine that holds
  fsBeam() {
    thump({ f0: 120, f1: 28, dur: 0.9, vol: 0.9 }); burst({ dur: 1.1, f: 900, f1: 120, type: 'lowpass', vol: 0.55 });
    noise(1.1, 1800, 900, 0.18, 0.8); tone(880, 860, 1.1, 'sawtooth', 0.025); tone(1320, 1300, 1.0, 'sine', 0.03, 0.05);
    ring({ t: 0.02, f: 660, dur: 1.2, vol: 0.05, parts: [1, 1.5, 2] });
  },
  // Cross Draw: the dash through each other (a crack of air), and each of the ten cuts after the click, rising
  cdDash() {
    burst({ dur: 0.018, f: 6800, type: 'highpass', vol: 0.55 }); swish({ dur: 0.12, f0: 900, fp: 5800, f1: 1600, q: 2, vol: 0.55 });
    ring({ t: 0.02, f: 2600, dur: 0.5, vol: 0.05, parts: [1, 2.76] }); thump({ t: 0.02, f0: 200, f1: 70, dur: 0.12, vol: 0.3 });
  },
  cdTick(i = 0) {
    swish({ dur: 0.08, f0: 1400 + i * 60, fp: 4200 + i * 200, f1: 1800, q: 2.2, vol: 0.38, pan: i % 2 ? 0.5 : -0.5 });
    burst({ t: 0.03, dur: 0.012, f: 5000 + i * 150, q: 5, vol: 0.15 });
  },
  cdLast() {
    swish({ dur: 0.3, f0: 600, fp: 3400, f1: 700, q: 1.2, vol: 0.7 }); ring({ t: 0.05, f: 1760, dur: 1.2, vol: 0.08, parts: [1, 2.76, 5.4] });
    thump({ t: 0.04, f0: 140, f1: 40, dur: 0.4, vol: 0.55 }); noise(0.9, 2600, 6400, 0.05, 1.4, 'bandpass', 0.1);
  },
  // Shed Blade: the crescent of shadow fire going out
  sbWave() {
    burst({ dur: 0.9, f: 1100, f1: 160, type: 'lowpass', vol: 0.6 }); noise(0.8, 2600, 700, 0.2, 0.7);
    swish({ dur: 0.5, f0: 200, fp: 1200, f1: 240, q: 0.8, vol: 0.6 }); thump({ f0: 110, f1: 36, dur: 0.5, vol: 0.5 });
    for (let i = 0; i < 8; i++) burst({ t: 0.1 + Math.random() * 0.6, dur: 0.04, f: R(400, 1400), q: 2, vol: 0.07 });
  },
  // Long Swing: let go off the rope (a snap of the line, the air)
  lsRelease() {
    burst({ dur: 0.02, f: 3400, q: 3, vol: 0.4 }); tone(240, 90, 0.25, 'triangle', 0.1);
    swish({ t: 0.03, dur: 0.45, f0: 260, fp: 1500, f1: 300, q: 0.9, vol: 0.6 });
  },
  // Short Drop: dropped onto the stones from the top of the haul
  sdSnap() {
    burst({ dur: 0.015, f: 4200, q: 4, vol: 0.4 }); thump({ t: 0.03, f0: 170, f1: 38, dur: 0.45, vol: 0.85 });
    burst({ t: 0.03, dur: 0.35, f: 600, f1: 90, type: 'lowpass', vol: 0.5 });
    for (let i = 0; i < 5; i++) burst({ t: 0.06 + Math.random() * 0.3, dur: 0.03, f: R(700, 2000), q: 3, vol: 0.08 });
  },
  // Twin Fall: both blades into the floor at once, and the wave going out
  tfQuake() {
    thump({ f0: 110, f1: 24, dur: 1.2, vol: 1 }); burst({ dur: 1.4, f: 500, f1: 60, type: 'lowpass', vol: 0.6 });
    ring({ f: 1318.5, dur: 1.4, vol: 0.06, parts: [1, 2.76, 5.4] }); ring({ t: 0.02, f: 1975.5, dur: 1.2, vol: 0.05, parts: [1, 2.76] });
    for (let i = 0; i < 12; i++) burst({ t: 0.1 + Math.random() * 1, dur: 0.04, f: R(300, 1600), q: 2, vol: 0.07 });
  },
});
})();

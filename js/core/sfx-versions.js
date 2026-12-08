'use strict';
// Own sounds for the hunter: the skill versions (jobs/versions.js), the plain skills and gear a boss taught him
// (until v0.95.2 they played that boss's own sounds), and the talents that used to borrow other sounds
// (jobs/umbra-vessel.js, jobs/sovereign.js, jobs/tempering.js, jobs/powers.js). Until v0.95.2 the versions played
// the bosses' sounds (Ashfang's rakes, the Warden's bell, the twins' rope, Vorn's swords); these are the hunter's.
// Each ends with a short tail for his path: black fire crackling (Gloamblade) or a pale glassy chime (Mourncaller).
// Made the way core/sfx-new.js makes sounds, a little different every play. Loaded after it. Listen: tools/version-sfx.html
(() => {
const K = Sfx.kit, { tone, noise, swish, ring, burst, thump, scrape, vary, job } = K;
const smp = (i, o) => K.smp && K.smp(i, o);   // a recorded drum, bell or gong (core/sfx-samples.js)
const R = (a, b) => a + Math.random() * (b - a);
// the path's tail, t seconds in, k loudness
const tail = (t = 0, k = 1) => {
  const j = job();
  if (j === 'gloam') {   // dark fire: low rumble, a dull low drum and a few crackles
    smp('taiko', { t, st: -6, lp: 500, vol: 0.22 * k });
    noise(0.35 * k + 0.1, 380, 140, 0.07 * k, 0.9, 'lowpass', t);
    for (let i = 0; i < 4; i++) burst({ t: t + R(0, 0.3), dur: 0.02, f: R(500, 1400), q: 2.5, vol: 0.07 * k });
  } else if (j === 'mourn') {   // pale motes: a small temple bell and two soft high notes
    smp('rin', { t, k: 0, st: 5, hp: 900, vol: 0.18 * k });
    ring({ t, f: R(2200, 2500), dur: 0.5 * k + 0.2, vol: 0.022 * k, parts: [1, 2.01] });
    ring({ t: t + 0.06, f: R(3000, 3300), dur: 0.4 * k + 0.2, vol: 0.016 * k, parts: [1, 1.5] });
  }
};

Sfx.add({
  // ---------------------------------------------------------------- Alpha Lunge
  // Double Back: the heel turn and the run back, a hiss of cloth and air
  vDoubleBack() {
    smp('shime', { t: 0.02, st: 3, vol: 0.25 });
    scrape({ dur: 0.12, f0: 900, f1: 2200, vol: 0.14 });
    swish({ t: 0.06, dur: 0.24, f0: 500, fp: 2800, f1: 700, q: 1.2, vol: 0.45 });
    tone(220, 330, 0.18, 'triangle', 0.05, 0.04); tail(0.1, 0.6);
  },
  // Pounce: he lands on the big one and grips, a heavy body hit and a low shadow snarl
  vPounce() {
    smp('odaiko', { st: -3, vol: 0.5 }); smp('taiko', { t: 0.03, vol: 0.3 });
    thump({ f0: 140, f1: 50, dur: 0.22, vol: 0.6 }); burst({ dur: 0.08, f: 900, type: 'lowpass', vol: 0.4 });
    noise(0.35, 220, 120, 0.12, 4, 'bandpass', 0.03); tone(70, 55, 0.35, 'sawtooth', 0.04, 0.03); tail(0.05, 0.8);
  },
  // Pounce: one of the three bites and tears (n 0-2, each harder)
  vMaul(n = 0) {
    smp('snare', { st: -4 + n * 2, lp: 3000, vol: 0.18 + n * 0.06 }); if (n === 2) smp('taiko', { t: 0.03, vol: 0.4 });
    swish({ dur: 0.12, f0: 900, fp: 3800 + n * 400, f1: 1200, q: 2, vol: 0.4 + n * 0.08 });
    for (let i = 0; i < 4 + n; i++) burst({ t: 0.03 + i * 0.018, dur: 0.02, f: R(1400, 3600), q: 3, vol: 0.12 });
    thump({ t: 0.03, f0: 120 - n * 10, f1: 50, dur: 0.14, vol: 0.3 + n * 0.1 });
    if (n === 2) tail(0.06, 0.9);
  },

  // ---------------------------------------------------------------- Outcry
  // Walking Beam: the gather before the beam, a hum that climbs and a breath drawn in
  vBeamGather() {
    smp('timproll', { st: -3, vol: 0.32, dur: 0.65 });
    tone(90, 180, 0.6, 'sine', 0.12); tone(180, 360, 0.6, 'triangle', 0.04);
    noise(0.6, 400, 2600, 0.06, 1.4, 'bandpass'); tail(0.35, 0.7);
  },
  // Burst: the gather pulled tight into the hand, shorter and denser
  vBurstGather() {
    smp('timproll', { st: 2, vol: 0.3, dur: 0.45 });
    tone(120, 260, 0.45, 'sawtooth', 0.035); tone(240, 520, 0.45, 'sine', 0.07);
    noise(0.45, 3200, 500, 0.08, 1.6, 'bandpass');
    for (let i = 0; i < 5; i++) burst({ t: 0.06 + i * 0.07, dur: 0.02, f: 1200 + i * 350, q: 4, vol: 0.05 });
  },
  // Burst: the blast going off all round him
  vBurst() {
    smp('odaiko', { vol: 0.6 }); smp('crash', { t: 0.02, vol: 0.3 }); smp('gong', { st: -5, vol: 0.3, dur: 1.8 });
    thump({ f0: 130, f1: 30, dur: 0.6, vol: 0.85 }); burst({ dur: 0.55, f: 1400, f1: 120, type: 'lowpass', vol: 0.55 });
    noise(0.5, 2600, 600, 0.12, 0.8); tone(660, 330, 0.4, 'triangle', 0.04); tail(0.08, 1.2);
  },

  // ---------------------------------------------------------------- Toll
  // Second Toll: the echo ring, hollower and lower than the first
  vSecondToll() {
    smp('gmtubes', { m: 52, vol: 0.4 }); smp('rin', { k: 3, st: -5, vol: 0.2 });
    ring({ f: 330 * vary(0.02), dur: 1.4, vol: 0.08, parts: [1, 2.02, 2.9, 4.1], bend: 0.997 });
    thump({ f0: 90, f1: 45, dur: 0.3, vol: 0.3 }); noise(0.5, 800, 300, 0.04, 1, 'bandpass'); tail(0.05, 0.7);
  },
  // Stilled Bell: no ring. A muffled knock, and the room's sound draining away
  vStill() {
    smp('gong', { st: -7, lp: 420, vol: 0.55, dur: 2.2 });
    thump({ f0: 80, f1: 40, dur: 0.4, vol: 0.5 }); burst({ dur: 0.12, f: 400, type: 'lowpass', vol: 0.3 });
    noise(1.4, 3000, 150, 0.08, 0.7, 'lowpass', 0.05); tone(196, 98, 1.4, 'sine', 0.06, 0.05); tail(0.2, 0.8);
  },

  // ---------------------------------------------------------------- Web Trap
  // the trap thrown (both versions): a flick and a whir of strands
  vTrapThrow() {
    smp('harp', { m: 79, vol: 0.18 }); smp('harp', { t: 0.04, m: 74, vol: 0.14 });
    swish({ dur: 0.16, f0: 1200, fp: 4800, f1: 1800, q: 2.2, vol: 0.35 });
    noise(0.3, 2600, 4200, 0.04, 6, 'bandpass', 0.04); tail(0.08, 0.5);
  },
  // Tripwire: a line snapping taut on someone's leg, a twang
  vTripSnap() {
    smp('vcpizz', { m: 45, vol: 0.5 }); smp('gmwood', { k: 0, vol: 0.25 });
    tone(620 * vary(0.05), 410, 0.3, 'triangle', 0.08); tone(1240, 820, 0.2, 'sine', 0.03);
    burst({ dur: 0.03, f: 3200, q: 3, vol: 0.2 }); thump({ t: 0.02, f0: 110, f1: 60, dur: 0.12, vol: 0.25 }); tail(0.04, 0.6);
  },
  // Cocoon: strands winding round, then pulling closed
  vCocoon() {
    [84, 79, 76, 72, 67].forEach((m, i) => smp('harp', { t: i * 0.05, m, lp: 3200, vol: 0.14 }));
    for (let i = 0; i < 7; i++) swish({ t: i * 0.04, dur: 0.08, f0: 2000, fp: 5200, f1: 2600, q: 3, vol: 0.12, pan: 0.8 });
    scrape({ t: 0.18, dur: 0.22, f0: 4200, f1: 1800, vol: 0.12 }); thump({ t: 0.36, f0: 100, f1: 55, dur: 0.15, vol: 0.3 }); tail(0.3, 0.7);
  },

  // ---------------------------------------------------------------- Headsman
  // Quartering: one of the three downward cuts into the floor (i 0-2, the last the biggest)
  vQuarter(i = 0) {
    smp('taiko', { t: 0.08, k: i, vol: 0.4 + i * 0.12 }); if (i === 2) { smp('odaiko', { t: 0.08, vol: 0.55 }); smp('crash', { t: 0.1, vol: 0.2 }); }
    const k = 1 + i * 0.35;
    swish({ dur: 0.22, f0: 400, fp: 2400, f1: 500, q: 1.1, vol: 0.5 * k });
    thump({ t: 0.08, f0: 150, f1: 38, dur: 0.3 + i * 0.12, vol: 0.45 * k });
    burst({ t: 0.08, dur: 0.25 + i * 0.1, f: 900, f1: 120, type: 'lowpass', vol: 0.3 * k });
    for (let n = 0; n < 3 + i * 2; n++) burst({ t: 0.1 + Math.random() * 0.3, dur: 0.025, f: R(700, 2200), q: 3, vol: 0.06 });
    if (i === 2) tail(0.12, 1.1);
  },

  // ---------------------------------------------------------------- Gallows Hook
  // Hang and Swing: the hook thrown, the line paying out behind it
  vHookThrow() {
    smp('gmtubes', { t: 0.02, m: 73, vol: 0.12, dur: 0.6 });
    swish({ dur: 0.2, f0: 600, fp: 3000, f1: 900, q: 1.4, vol: 0.4 });
    noise(0.32, 1800, 600, 0.05, 3, 'bandpass', 0.05); ring({ t: 0.02, f: 1700, dur: 0.25, vol: 0.03, parts: [1, 2.7] }); tail(0.1, 0.5);
  },
  // Hang: the line creaking under the weight, every half second
  vHang() {
    smp('cbspic', { m: 31, lp: 900, vol: 0.35 });
    scrape({ dur: 0.26, f0: 300, f1: 520, vol: 0.12 }); tone(140 * vary(0.08), 120, 0.25, 'sawtooth', 0.025);
  },
  // Swing: the hook biting into the floor
  vHookBite() {
    smp('gmwood', { k: 1, st: -5, vol: 0.4 }); smp('timp', { k: 0, lp: 700, vol: 0.3, dur: 0.6 });
    ring({ f: 1300, dur: 0.35, vol: 0.06, parts: [1, 2.4, 3.9] }); thump({ f0: 160, f1: 70, dur: 0.14, vol: 0.4 });
    for (let i = 0; i < 4; i++) burst({ t: 0.02 + Math.random() * 0.12, dur: 0.02, f: R(1400, 3200), q: 3, vol: 0.07 });
  },
  // Swing: the cut as he comes round the hook
  vSwingCut() {
    smp('shime', { t: 0.08, st: -2, vol: 0.32 });
    swish({ dur: 0.26, f0: 500, fp: 3000, f1: 700, q: 1.2, vol: 0.6, pan: 0.9 });
    thump({ t: 0.1, f0: 130, f1: 55, dur: 0.16, vol: 0.35 }); tail(0.1, 0.8);
  },

  // ---------------------------------------------------------------- Moonline
  // Return: back along the line, a reversed rush that ends in a cut
  vReturn() {
    [67, 71, 74, 79].forEach((m, i) => smp('harp', { t: i * 0.05, m, vol: 0.16 }));
    noise(0.3, 600, 4200, 0.09, 1.2, 'bandpass'); tone(330, 660, 0.3, 'sine', 0.05);
    swish({ t: 0.26, dur: 0.18, f0: 900, fp: 4200, f1: 1200, q: 2, vol: 0.45 }); tail(0.3, 0.8);
  },
  // Eclipse Line: the cut sent down the line alone, a long thin ring that travels away
  vEclipse() {
    smp('glock', { m: 96, vol: 0.18 }); smp('chime', { t: 0.03, vol: 0.22, dur: 1.4 });
    swish({ dur: 0.5, f0: 2400, fp: 6200, f1: 1400, q: 3, vol: 0.32, pan: 0.2 });
    tone(1760, 880, 0.6, 'sine', 0.035); ring({ t: 0.04, f: 2640, dur: 0.6, vol: 0.03, parts: [1, 1.5] }); tail(0.15, 0.9);
  },

  // ---------------------------------------------------------------- Four Swords
  // Orbit: four blades start to circle him, a rising hum with a ring in it
  vOrbit() {
    [61, 64, 67, 70].forEach((m, i) => smp('gmtubes', { t: i * 0.09, m, vol: 0.14, dur: 0.9 }));
    for (let i = 0; i < 4; i++) swish({ t: i * 0.09, dur: 0.16, f0: 900, fp: 3600, f1: 1200, q: 2, vol: 0.22, pan: 0.9 });
    tone(220, 440, 0.5, 'triangle', 0.05); ring({ t: 0.3, f: 1975, dur: 0.6, vol: 0.03, parts: [1, 2.01, 3] }); tail(0.3, 0.8);
  },
  // Orbit: a circling blade passing through someone (quiet, many of them)
  vOrbitCut() { swish({ dur: 0.08, f0: 1600, fp: 4800, f1: 2200, q: 2.4, vol: 0.22, pan: R(-0.8, 0.8) }); burst({ t: 0.03, dur: 0.02, f: 2600, q: 3, vol: 0.08 }); },
  // Volley: one of the four blades thrown (i 0-3)
  vVolley(i = 0) {
    smp('glock', { m: 91 + i * 2, vol: 0.1 }); smp('shime', { st: 4, vol: 0.18 });
    swish({ dur: 0.14, f0: 1600 + i * 120, fp: 6000, f1: 2400, q: 2.6, vol: 0.35, pan: 0.5 });
    tone(1200 + i * 150, 600, 0.12, 'sine', 0.025);
    if (i === 3) tail(0.05, 0.7);
  },

  // ---------------------------------------------------------------- Gravecall
  // Last Stand: a shadow comes up armoured to hold the line, a deep set of the feet
  vLastStand() {
    smp('taiko', { k: 0, st: -4, vol: 0.5 }); smp('timp', { t: 0.12, k: 1, vol: 0.35, dur: 1.2 });
    thump({ f0: 110, f1: 40, dur: 0.35, vol: 0.55 }); ring({ f: 220, dur: 0.9, vol: 0.05, parts: [1, 2.02, 3.01] });
    noise(0.4, 600, 200, 0.06, 1, 'lowpass', 0.05); tail(0.1, 0.8);
  },
  // Pyre: a shadow burning up and going off
  vPyre() {
    smp('timproll', { st: 3, vol: 0.25, dur: 0.25 }); smp('odaiko', { t: 0.18, vol: 0.55 }); smp('crash', { t: 0.2, vol: 0.25 });
    noise(0.25, 300, 1800, 0.1, 0.8, 'bandpass'); thump({ t: 0.18, f0: 120, f1: 30, dur: 0.5, vol: 0.75 });
    burst({ t: 0.18, dur: 0.5, f: 1100, f1: 100, type: 'lowpass', vol: 0.5 }); tail(0.22, 1.3);
  },


  // ---------------------------------------------------------------- plain skills and gear a boss taught him
  // Outcry: the gather before the beam (Thole's own is his; this is the hunter's)
  ocGather() { smp('timproll', { st: -5, vol: 0.28, dur: 0.9 }); tone(110, 220, 0.9, 'sine', 0.1); noise(0.9, 300, 2200, 0.06, 1.3, 'bandpass'); tail(0.6, 0.8); },
  // Web Trap: thrown, and the web catching
  wtThrow() { smp('harp', { m: 76, vol: 0.16 }); swish({ dur: 0.18, f0: 1000, fp: 4200, f1: 1500, q: 2, vol: 0.35 }); tail(0.08, 0.5); },
  wtWrap() { for (let i = 0; i < 4; i++) swish({ t: i * 0.05, dur: 0.09, f0: 1800, fp: 4800, f1: 2400, q: 3, vol: 0.13, pan: 0.8 }); smp('vcpizz', { t: 0.2, m: 50, vol: 0.3 }); },
  wtBurst() { thump({ f0: 140, f1: 55, dur: 0.2, vol: 0.4 }); [79, 74, 69].forEach((m, i) => smp('harp', { t: i * 0.03, m, vol: 0.15 })); scrape({ dur: 0.25, f0: 4800, f1: 1800, vol: 0.12 }); tail(0.05, 0.7); },
  // Headsman: the blade whetted as it rises, and the blow into stone
  hsWhet() { scrape({ dur: 0.35, f0: 1600, f1: 4800, vol: 0.13 }); ring({ t: 0.3, f: 2200, dur: 0.4, vol: 0.04, parts: [1, 2.6] }); },
  hsStone() { thump({ f0: 140, f1: 34, dur: 0.45, vol: 0.75 }); smp('odaiko', { vol: 0.55 }); smp('taiko', { t: 0.02, k: 2, vol: 0.35 }); for (let i = 0; i < 6; i++) burst({ t: 0.04 + Math.random() * 0.3, dur: 0.025, f: R(700, 2400), q: 3, vol: 0.07 }); tail(0.08, 1); },
  // Gallows Hook: the throw, the line, the hook in stone and in flesh
  hgThrow() { swish({ dur: 0.22, f0: 600, fp: 2800, f1: 800, q: 1.4, vol: 0.42 }); noise(0.3, 1600, 600, 0.05, 3, 'bandpass', 0.06); smp('gmtubes', { t: 0.03, m: 70, vol: 0.1, dur: 0.5 }); },
  hgLash() { swish({ dur: 0.12, f0: 900, fp: 3800, f1: 1200, q: 2.2, vol: 0.32 }); smp('vcpizz', { m: 43, vol: 0.3 }); },
  hgStone() { smp('gmwood', { k: 1, st: -6, vol: 0.38 }); ring({ f: 1150, dur: 0.3, vol: 0.05, parts: [1, 2.5, 3.8] }); },
  hgHook() { thump({ f0: 150, f1: 60, dur: 0.14, vol: 0.4 }); smp('shime', { st: -5, vol: 0.28 }); scrape({ dur: 0.15, f0: 900, f1: 500, vol: 0.08 }); },
  // Hangman's Coat: you slip out of the coat
  coatSlip() { swish({ dur: 0.22, f0: 400, fp: 1800, f1: 500, q: 0.8, vol: 0.35 }); noise(0.3, 900, 2200, 0.05, 1, 'bandpass'); },
  // Moonline and Four Swords (Vorn's own sounds are his): sinking into the line, rising out of it, a blade drawn, a spin
  mlSink() { noise(0.35, 2400, 300, 0.09, 1.2, 'bandpass'); tone(660, 220, 0.35, 'sine', 0.05); smp('chime', { vol: 0.12, dur: 0.8 }); },
  mlRise() { noise(0.3, 300, 2600, 0.09, 1.2, 'bandpass'); tone(220, 660, 0.3, 'sine', 0.05); smp('glock', { t: 0.22, m: 91, vol: 0.12 }); tail(0.2, 0.7); },
  fsDraw() { scrape({ dur: 0.2, f0: 2000, f1: 5200, vol: 0.12 }); ring({ t: 0.15, f: 2600, dur: 0.35, vol: 0.04, parts: [1, 2.7] }); },
  fsSpin() { for (let i = 0; i < 3; i++) swish({ t: i * 0.08, dur: 0.14, f0: 800, fp: 3600, f1: 1100, q: 2, vol: 0.28, pan: 0.9 }); smp('shime', { t: 0.16, st: 2, vol: 0.2 }); tail(0.2, 0.6); },
  // the Vorn coat's step: you blink out of a hit
  coatBlink() { swish({ dur: 0.1, f0: 2200, fp: 6000, f1: 1600, q: 2.4, vol: 0.3 }); smp('chime', { vol: 0.1, dur: 0.6 }); },
  // the Archmage's gear: mana from the sealstone, a shatter of ice round you, ice forming
  sealMana() { smp('glock', { m: 96, vol: 0.12 }); smp('glock', { t: 0.06, m: 103, vol: 0.09 }); tone(1320, 1760, 0.2, 'sine', 0.03); },
  sealShatter() { for (let i = 0; i < 10; i++) burst({ t: i * 0.02, dur: 0.02, f: R(4000, 8000), q: 6, vol: 0.1 }); smp('chime', { vol: 0.2, dur: 1 }); thump({ f0: 120, f1: 60, dur: 0.12, vol: 0.3 }); },
  sealIce() { noise(0.4, 5000, 8000, 0.05, 3, 'bandpass'); smp('glock', { m: 91, vol: 0.1 }); },
  // Dead Man's Draw: the charm's ghost shot
  drawShot() { burst({ dur: 0.05, f: 2600, q: 0.8, vol: 0.45 }); thump({ f0: 180, f1: 50, dur: 0.18, vol: 0.5 }); smp('snare', { k: 1, vol: 0.25 }); noise(0.5, 1200, 300, 0.05, 1, 'lowpass', 0.05); },
  // Resonance: the ring off every fourth heavy attack
  resRing() { smp('gmtubes', { m: 55, vol: 0.25, dur: 1.2 }); ring({ f: 392, dur: 0.8, vol: 0.05, parts: [1, 2.02, 3] }); },
  // Dread Howl (until v0.95.2 it was named 'howl', which replaced the wolves' howl)
  dhDraw() { noise(0.25, 300, 1200, 0.08, 1.1, 'bandpass'); smp('timproll', { st: -6, vol: 0.18, dur: 0.3 }); },
  dhHowl(k = 1) {
    tone(70, 110, 0.7, 'sawtooth', 0.07 * k); tone(140, 220, 0.6, 'sawtooth', 0.04 * k, 0.03);
    noise(0.8, 400, 1600, 0.16 * k, 0.9, 'bandpass'); noise(0.6, 1200, 600, 0.06 * k, 1.4, 'bandpass', 0.15);
    thump({ f0: 90, f1: 34, dur: 0.6, vol: 0.5 * k }); smp('gong', { st: -2, vol: 0.3 * k, dur: 2 }); smp('odaiko', { vol: 0.4 * k }); tail(0.2, 1);
  },

  // a quick cut (a memory and three pair skills played 'slash', which had never been made, so they were silent)
  slash(v = 0) { swish({ dur: 0.14, f0: 900, fp: 4400 + v * 600, f1: 1300, q: 2, vol: 0.42 + v * 0.08 }); burst({ t: 0.06, dur: 0.025, f: 3200, q: 2.5, vol: 0.12 }); smp('shime', { t: 0.05, st: 5 + v * 2, vol: 0.14 }); },

  // ---------------------------------------------------------------- talents
  // Umbral Blade (Umbra): the skill blade forms, a rising sweep and a ring
  tUblade() {
    smp('chime', { t: 0.18, vol: 0.25, dur: 1.4 }); smp('glock', { t: 0.22, m: 91, vol: 0.14 });
    scrape({ dur: 0.3, f0: 1400, f1: 4600, vol: 0.12 }); ring({ t: 0.22, f: 1568, dur: 0.8, vol: 0.05, parts: [1, 2.01, 3.02] });
    tone(392, 784, 0.3, 'sine', 0.05); tail(0.25, 0.9);
  },
  // Echo Cast (Umbra): the echo bolt off a light attack, small and quick
  tEcho() { smp('glock', { m: 103, vol: 0.08 }); swish({ dur: 0.1, f0: 1800, fp: 5400, f1: 2600, q: 3, vol: 0.2 }); tone(880, 1320, 0.1, 'triangle', 0.03); },
  // Spell Chain (Umbra): a skill ready again, three quick notes up
  tChain() { [523, 659, 784].forEach((f, i) => tone(f, f, 0.18, 'triangle', 0.05, i * 0.06)); [72, 76, 79].forEach((m, i) => smp('marimba', { t: i * 0.06, m, vol: 0.3 })); tail(0.18, 0.6); },
  // Sigil (Umbra): a sigil laid on the floor, a soft low pulse
  tSigil() { smp('rin', { k: 1, st: -7, vol: 0.18 }); tone(165, 160, 0.5, 'sine', 0.08); ring({ t: 0.02, f: 990, dur: 0.5, vol: 0.025, parts: [1, 2.01] }); },
  // Iron Will (Vessel): one health left instead of dying, a heartbeat and a deep held breath
  tIron() {
    smp('bdrum', { vol: 0.5 }); smp('bdrum', { t: 0.24, vol: 0.4 }); smp('gong', { t: 0.3, st: -3, vol: 0.3, dur: 2.5 });
    thump({ f0: 70, f1: 40, dur: 0.2, vol: 0.7 }); thump({ t: 0.24, f0: 70, f1: 40, dur: 0.25, vol: 0.55 });
    tone(110, 55, 1.0, 'sine', 0.08, 0.05); noise(0.8, 1600, 300, 0.05, 1, 'lowpass', 0.1); tail(0.3, 1);
  },
  // Shadow Exchange (Sovereign): he and the lead shadow swap places, a blink both ways
  tExchange() {
    smp('chime', { vol: 0.16, dur: 0.9 });
    swish({ dur: 0.12, f0: 2400, fp: 6000, f1: 1600, q: 2.4, vol: 0.3 }); swish({ t: 0.07, dur: 0.12, f0: 1600, fp: 4800, f1: 2400, q: 2.4, vol: 0.3 });
    tone(660, 990, 0.14, 'sine', 0.035); tail(0.1, 0.6);
  },
  // Shadow Fury (Sovereign): every shadow strikes the target of his finisher together, a low shout and a gather
  tFury() { smp('taiko', { vol: 0.4 }); smp('taiko', { t: 0.09, k: 2, vol: 0.35 }); smp('odaiko', { t: 0.16, vol: 0.4 }); tone(147, 147, 0.3, 'sawtooth', 0.03); tone(220, 220, 0.3, 'triangle', 0.05); thump({ f0: 120, f1: 50, dur: 0.18, vol: 0.4 }); tail(0.05, 0.7); },
  // Cross Cut and Backstep (Blade, Phantom): an extra cut, short and bright
  tCut() { smp('shime', { st: 6, vol: 0.22 }); swish({ dur: 0.12, f0: 1200, fp: 4800, f1: 1600, q: 2.2, vol: 0.4 }); burst({ t: 0.05, dur: 0.03, f: 3000, q: 2, vol: 0.15 }); },
  // Late Step (Phantom): saved by a late dodge, a quick slip with a chime
  tLate() { smp('rin', { t: 0.03, k: 2, st: 7, vol: 0.18 }); swish({ dur: 0.14, f0: 800, fp: 3200, f1: 1000, q: 1.6, vol: 0.3 }); ring({ t: 0.04, f: 2093, dur: 0.4, vol: 0.035, parts: [1, 2.01] }); },
  // Kindled (Gloamblade): the shadow blade catches fire over the sword at full motes
  tKindle() {
    smp('odaiko', { st: -4, vol: 0.45 }); smp('timproll', { vol: 0.2, dur: 0.7 });
    noise(0.25, 300, 2400, 0.1, 0.8, 'bandpass'); thump({ f0: 100, f1: 50, dur: 0.25, vol: 0.4 });
    noise(0.7, 600, 200, 0.08, 0.8, 'lowpass', 0.15);
    for (let i = 0; i < 8; i++) burst({ t: 0.1 + Math.random() * 0.5, dur: 0.02, f: R(500, 1600), q: 2.5, vol: 0.08 });
  },
  // the wraith's cut (Mourncaller): a cold pale slash from nowhere
  tWraith() {
    smp('rin', { t: 0.04, k: 0, st: 9, hp: 1200, vol: 0.2 }); smp('chime', { t: 0.06, vol: 0.12, dur: 1 });
    swish({ dur: 0.2, f0: 1400, fp: 5200, f1: 1800, q: 2.4, vol: 0.4 }); tone(1046, 523, 0.3, 'sine', 0.04);
    ring({ t: 0.05, f: 2349, dur: 0.6, vol: 0.03, parts: [1, 1.5, 2.01] }); thump({ t: 0.06, f0: 120, f1: 60, dur: 0.12, vol: 0.3 });
  },
});
})();

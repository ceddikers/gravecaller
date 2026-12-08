'use strict';
// Every gate monster's own voice and moves, and the bosses' own takes on sounds they used to share (at the end). Until v0.95.2 most of them shared a few cries (groan, gurgle, screech,
// hiss, grind) and some borrowed their boss's sounds outright (the watch used Thole's, the yard hands the twins',
// the Weaver Matron Silk's, the Oathsworn Vael's leap, the Toller the Bell Warden's tap). Now each has its own,
// with a recorded body from the music's samples (core/sfx-samples.js) so it cuts through.
// The kits are pointed at these in monsters/voices.js. s: how big it is (a voice goes lower as it grows).
// Listen: tools/monster-sfx.html
(() => {
const K = Sfx.kit, { tone, noise, swish, ring, burst, thump, scrape, vary, voice } = K;
const smp = (i, o) => K.smp && K.smp(i, o);
const R = (a, b) => a + Math.random() * (b - a);
// bubbles: wet little rising blips
const bubbles = (t, n, f = 300, vol = 0.05) => { for (let i = 0; i < n; i++) tone(f * R(0.7, 1.4), f * R(1.8, 2.6), 0.05, 'sine', vol, t + R(0, 0.35)); };
// clicks: chitin, quick and dry
const clicks = (t, n, f, gap, vol = 0.12) => { for (let i = 0; i < n; i++) burst({ t: t + i * gap + R(0, gap * 0.3), dur: 0.012, f: f * R(0.85, 1.15), q: 6, vol }); };
// a laugh or a chatter: a pitch that hops down in steps
const hops = (t, f, n, gap, type = 'triangle', vol = 0.07) => { for (let i = 0; i < n; i++) tone(f * (1 - i * 0.06) * R(0.95, 1.05), f * (0.85 - i * 0.06), gap * 0.8, type, vol, t + i * gap); };
// a hiss: noise up high
const hiss = (t, dur, f = 4200, vol = 0.1) => noise(dur, f, f * 0.8, vol, 0.9, 'highpass', t);

Sfx.add({
  // ---------------------------------------------------------------- Drowned Thrall (the chapel): drowned, wet, slow
  thrallTell(s = 1) { s = s || 1; voice(88 / s, 70 / s, 0.7, 0.16, 7); bubbles(0.1, 6, 260); noise(0.6, 500, 180, 0.05, 2, 'bandpass', 0.05); },
  thrallAttack(s = 1) { s = s || 1; voice(120 / s, 60 / s, 0.35, 0.18, 5); bubbles(0, 4, 340); smp('taiko', { st: -8, lp: 600, vol: 0.18 }); },
  thrallYelp(s = 1) { s = s || 1; voice(150 / s, 90 / s, 0.25, 0.16, 6); bubbles(0.05, 5, 420, 0.06); },
  thrallDie(s = 1) { s = s || 1; voice(100 / s, 40 / s, 1.2, 0.17, 8); bubbles(0.2, 12, 220, 0.05); noise(1.0, 600, 120, 0.06, 1.5, 'lowpass', 0.2); },

  // ---------------------------------------------------------------- Chain Acolyte: chanting under its chains
  acolyteTell() { voice(147, 147, 0.8, 0.09, 9); voice(220, 220, 0.8, 0.05, 9, 0.02); for (let i = 0; i < 5; i++) ring({ t: 0.1 + i * 0.08, f: R(2600, 3600), dur: 0.12, vol: 0.03, parts: [1, 2.4] }); },
  acolyteAttack() { swish({ dur: 0.22, f0: 500, fp: 2600, f1: 700, q: 1.3, vol: 0.4 }); for (let i = 0; i < 6; i++) burst({ t: 0.05 + i * 0.03, dur: 0.02, f: R(2400, 4800), q: 4, vol: 0.12 }); },
  acolyteYelp() { voice(196, 130, 0.25, 0.12, 8); ring({ f: 2900, dur: 0.2, vol: 0.04, parts: [1, 2.7] }); },
  acolyteDie() { voice(165, 82, 1.0, 0.12, 9); smp('gmtubes', { t: 0.15, m: 58, vol: 0.25, dur: 2 }); for (let i = 0; i < 8; i++) burst({ t: 0.3 + i * 0.05, dur: 0.02, f: R(2000, 4200), q: 4, vol: 0.08 }); },

  // ---------------------------------------------------------------- Stormling: a young drake raised on thunder
  stormTell() { voice(520, 880, 0.4, 0.1, 5); noise(0.4, 3000, 6000, 0.05, 2, 'bandpass'); tone(60, 60, 0.4, 'square', 0.03); },
  stormAttack() { voice(700, 400, 0.3, 0.12, 4); burst({ dur: 0.08, f: 5000, q: 1, vol: 0.2 }); smp('crash', { st: 5, hp: 2000, vol: 0.12, dur: 0.5 }); },
  stormYelp() { voice(900, 600, 0.18, 0.11, 4); tone(60, 60, 0.18, 'square', 0.03); },
  stormDie() { voice(800, 200, 0.9, 0.12, 4); smp('timproll', { st: 4, vol: 0.2, dur: 0.9 }); noise(0.9, 4000, 600, 0.06, 1.2, 'bandpass', 0.1); },

  // ---------------------------------------------------------------- Cistern Eel: clicks and a wet throat
  eelTell() { clicks(0, 8, 2200, 0.03, 0.1); voice(180, 240, 0.35, 0.08, 10, 0.1); },
  eelAttack() { thump({ f0: 200, f1: 90, dur: 0.1, vol: 0.35 }); noise(0.18, 900, 300, 0.12, 2, 'bandpass'); bubbles(0.04, 4, 500); },
  eelYelp() { clicks(0, 5, 3000, 0.02, 0.12); bubbles(0, 4, 600, 0.06); },
  eelDie() { clicks(0, 10, 1800, 0.05, 0.08); voice(220, 70, 0.8, 0.1, 10, 0.05); bubbles(0.2, 10, 300); },

  // ---------------------------------------------------------------- Slag Imp: a little fire thing that laughs
  impTell() { hops(0, 880, 5, 0.06); noise(0.3, 900, 400, 0.04, 1, 'lowpass'); },
  impAttack() { hiss(0, 0.25, 3000, 0.1); for (let i = 0; i < 4; i++) burst({ t: R(0, 0.2), dur: 0.02, f: R(600, 1400), q: 2.5, vol: 0.08 }); smp('shime', { st: 8, vol: 0.12 }); },
  impYelp() { hops(0, 1300, 3, 0.04, 'square', 0.04); },
  impDie() { hops(0, 1100, 7, 0.07, 'triangle', 0.06); noise(0.6, 1200, 200, 0.07, 0.9, 'lowpass', 0.1); for (let i = 0; i < 6; i++) burst({ t: 0.2 + R(0, 0.4), dur: 0.02, f: R(500, 1500), q: 2.5, vol: 0.07 }); },

  // ---------------------------------------------------------------- Bellows Golem: stone, iron and a furnace inside
  golemTell() { scrape({ dur: 0.5, f0: 180, f1: 420, vol: 0.18 }); noise(0.6, 200, 500, 0.08, 1, 'lowpass'); smp('timp', { k: 0, st: -5, lp: 500, vol: 0.2, dur: 0.8 }); },
  golemAttack() { thump({ f0: 90, f1: 35, dur: 0.35, vol: 0.6 }); smp('odaiko', { st: -6, vol: 0.4 }); scrape({ dur: 0.25, f0: 250, f1: 150, vol: 0.12 }); },
  golemYelp() { ring({ f: 420, dur: 0.4, vol: 0.06, parts: [1, 2.3, 3.7] }); scrape({ dur: 0.18, f0: 300, f1: 500, vol: 0.1 }); },
  golemDie() { scrape({ dur: 0.9, f0: 400, f1: 120, vol: 0.2 }); noise(1.2, 300, 60, 0.12, 1, 'lowpass', 0.2); smp('gong', { t: 0.4, st: -9, lp: 400, vol: 0.35, dur: 2 }); thump({ t: 0.6, f0: 80, f1: 30, dur: 0.5, vol: 0.6 }); },

  // ---------------------------------------------------------------- Gallows Warden: a jailer in iron, a dog's growl
  wardenTell() { voice(70, 60, 0.6, 0.15, 4); ring({ t: 0.1, f: 900, dur: 0.5, vol: 0.04, parts: [1, 2.1, 3.3] }); for (let i = 0; i < 3; i++) burst({ t: 0.15 + i * 0.12, dur: 0.02, f: 1800, q: 5, vol: 0.1 }); },
  wardenAttack() { voice(90, 55, 0.35, 0.18, 4); swish({ dur: 0.25, f0: 300, fp: 1800, f1: 400, q: 1, vol: 0.5 }); },
  wardenYelp() { ring({ f: 700, dur: 0.3, vol: 0.06, parts: [1, 2.6] }); voice(110, 80, 0.2, 0.13, 4); },
  wardenDie() { voice(80, 40, 1.1, 0.16, 4); for (let i = 0; i < 6; i++) burst({ t: 0.3 + i * 0.07, dur: 0.03, f: R(800, 2000), q: 4, vol: 0.1 }); smp('timp', { t: 0.5, k: 2, lp: 600, vol: 0.3, dur: 1 }); },

  // ---------------------------------------------------------------- Oathsworn: empty armour still keeping its watch
  oathTell() { ring({ f: 1480, dur: 0.6, vol: 0.05, parts: [1, 2.02, 2.97] }); noise(0.5, 300, 900, 0.04, 2, 'bandpass'); },
  oathAttack() { swish({ dur: 0.28, f0: 350, fp: 2000, f1: 450, q: 1, vol: 0.55 }); for (let i = 0; i < 3; i++) burst({ t: 0.04 + i * 0.05, dur: 0.03, f: R(1200, 2400), q: 5, vol: 0.12 }); },
  oathYelp() { ring({ f: 520, dur: 0.35, vol: 0.07, parts: [1, 2.5, 4.1] }); noise(0.25, 600, 300, 0.05, 1.5, 'bandpass'); },
  oathDie() { for (let i = 0; i < 9; i++) burst({ t: i * 0.06 + R(0, 0.03), dur: 0.04, f: R(700, 2200), q: 4, vol: 0.12 }); noise(0.9, 500, 150, 0.06, 1, 'lowpass'); smp('cym', { t: 0.3, k: 0, lp: 1800, vol: 0.12, dur: 1 }); },
  oathLeap() { swish({ dur: 0.3, f0: 250, fp: 1400, f1: 300, q: 0.8, vol: 0.55 }); for (let i = 0; i < 4; i++) burst({ t: i * 0.05, dur: 0.03, f: R(1200, 2200), q: 5, vol: 0.1 }); },

  // ---------------------------------------------------------------- Spiderling and Leaper
  spiderTell() { clicks(0, 10, 5200, 0.022, 0.08); },
  spiderAttack() { hiss(0, 0.16, 5200, 0.08); clicks(0.02, 3, 4000, 0.03, 0.1); },
  spiderYelp() { clicks(0, 4, 6000, 0.015, 0.12); tone(2400, 3200, 0.06, 'square', 0.02); },
  spiderDie() { clicks(0, 12, 4800, 0.035, 0.07); hiss(0.05, 0.4, 3800, 0.06); },
  leaperTell() { hiss(0, 0.5, 2800, 0.1); clicks(0.1, 6, 2600, 0.05, 0.1); voice(300, 260, 0.4, 0.05, 12); },
  leaperAttack() { hiss(0, 0.2, 3400, 0.12); thump({ f0: 160, f1: 70, dur: 0.12, vol: 0.3 }); smp('shime', { st: -3, vol: 0.18 }); },
  leaperYelp() { clicks(0, 5, 3400, 0.02, 0.13); voice(500, 380, 0.15, 0.06, 10); },
  leaperDie() { hiss(0, 0.6, 2600, 0.09); clicks(0.1, 14, 2800, 0.04, 0.08); thump({ t: 0.3, f0: 120, f1: 50, dur: 0.2, vol: 0.3 }); },

  // ---------------------------------------------------------------- Toller: the sexton with the hand bell
  tollerTell() { smp('glock', { m: 84, vol: 0.18 }); smp('glock', { t: 0.14, m: 84, vol: 0.14 }); ring({ f: 1046, dur: 0.6, vol: 0.05, parts: [1, 2.4, 3.9] }); },
  tollerAttack() { swish({ dur: 0.2, f0: 700, fp: 3400, f1: 900, q: 2, vol: 0.4 }); burst({ t: 0.12, dur: 0.03, f: 1800, q: 3, vol: 0.15 }); },
  tollerYelp() { voice(130, 95, 0.3, 0.12, 6); ring({ f: 1046, dur: 0.25, vol: 0.04, parts: [1, 2.4] }); },
  tollerDie() { voice(120, 60, 1.0, 0.13, 6); smp('glock', { t: 0.2, m: 79, vol: 0.2 }); ring({ t: 0.2, f: 784, dur: 1.4, vol: 0.05, parts: [1, 2.4, 3.9], bend: 0.98 }); },
  tollerRing() { smp('glock', { m: 84, vol: 0.2 }); ring({ f: 1046 * vary(0.02), dur: 0.7, vol: 0.06, parts: [1, 2.4, 3.9, 5.2] }); },

  // ---------------------------------------------------------------- the watch on the Long Stair
  // Watchman: drilled steel, and every blow ends dead still
  watchTell() { scrape({ dur: 0.35, f0: 1400, f1: 3200, vol: 0.12 }); ring({ t: 0.3, f: 1760, dur: 0.4, vol: 0.04, parts: [1, 2.7] }); },
  watchAttack() { swish({ dur: 0.24, f0: 450, fp: 2400, f1: 600, q: 1.2, vol: 0.5 }); },
  watchYelp() { ring({ f: 610, dur: 0.3, vol: 0.06, parts: [1, 2.4, 4] }); voice(120, 90, 0.2, 0.1, 6); },
  watchDie() { voice(110, 55, 0.8, 0.12, 6); for (let i = 0; i < 7; i++) burst({ t: 0.25 + i * 0.06, dur: 0.03, f: R(900, 2200), q: 4, vol: 0.1 }); },
  watchCut(n = 0) { swish({ dur: 0.2, f0: 600, fp: 3000 + n * 600, f1: 800, q: 1.5, vol: 0.45 + n * 0.1 }); if (n) smp('shime', { st: 2, vol: 0.2 }); },
  watchStill() { burst({ dur: 0.04, f: 1200, q: 2, vol: 0.2 }); noise(0.5, 1200, 300, 0.03, 1, 'lowpass', 0.05); },
  // Bearer: a porter who throws to his pair
  bearerTell() { voice(85, 75, 0.5, 0.14, 5); noise(0.4, 300, 600, 0.04, 1, 'bandpass'); },
  bearerAttack() { voice(140, 80, 0.3, 0.16, 5); swish({ dur: 0.25, f0: 280, fp: 1500, f1: 350, q: 0.9, vol: 0.45 }); },
  bearerYelp() { voice(150, 110, 0.2, 0.12, 5); },
  bearerDie() { voice(95, 45, 1.0, 0.14, 5); thump({ t: 0.5, f0: 110, f1: 40, dur: 0.3, vol: 0.4 }); },
  bearerLand() { thump({ f0: 140, f1: 60, dur: 0.15, vol: 0.4 }); ring({ f: 330, dur: 0.4, vol: 0.05, parts: [1, 2.3] }); },
  bearerCatch() { thump({ f0: 160, f1: 80, dur: 0.12, vol: 0.4 }); voice(160, 120, 0.15, 0.1, 5); },
  bearerHome() { swish({ dur: 0.3, f0: 300, fp: 1600, f1: 400, q: 1, vol: 0.4 }); tone(220, 330, 0.3, 'triangle', 0.04); },
  // Clutch: the hands themselves, up through the floor
  clutchTell() { noise(0.6, 250, 600, 0.08, 1.5, 'bandpass'); for (let i = 0; i < 6; i++) burst({ t: R(0, 0.5), dur: 0.03, f: R(300, 900), q: 3, vol: 0.08 }); },
  clutchAttack() { thump({ f0: 100, f1: 40, dur: 0.3, vol: 0.55 }); noise(0.3, 600, 150, 0.1, 1, 'lowpass'); smp('taiko', { k: 3, st: -7, lp: 500, vol: 0.3 }); },
  clutchYelp() { noise(0.2, 500, 900, 0.08, 2, 'bandpass'); voice(90, 70, 0.2, 0.08, 4); },
  clutchDie() { noise(0.8, 600, 100, 0.1, 1, 'lowpass'); for (let i = 0; i < 8; i++) burst({ t: R(0, 0.6), dur: 0.03, f: R(200, 800), q: 3, vol: 0.08 }); },
  clutchRise() { noise(0.5, 120, 600, 0.12, 1, 'lowpass'); thump({ t: 0.3, f0: 90, f1: 40, dur: 0.3, vol: 0.45 }); },
  watchGather() { voice(70, 100, 0.8, 0.1, 5); noise(0.8, 200, 900, 0.06, 1, 'bandpass'); },

  // ---------------------------------------------------------------- Weaver: all leg, a net between its feet
  weaverTell() { hiss(0, 0.35, 5600, 0.07); clicks(0.05, 7, 3600, 0.04, 0.08); },
  weaverAttack() { swish({ dur: 0.2, f0: 2200, fp: 6200, f1: 2800, q: 3, vol: 0.25 }); },
  weaverYelp() { clicks(0, 6, 4400, 0.018, 0.12); },
  weaverDie() { clicks(0, 16, 4000, 0.04, 0.07); hiss(0.1, 0.5, 4400, 0.06); },
  weaverStep() { burst({ dur: 0.01, f: R(5000, 7000), q: 8, vol: 0.05 }); },
  weaverNet() { [88, 84, 79].forEach((m, i) => smp('harp', { t: i * 0.04, m, vol: 0.12 })); swish({ dur: 0.3, f0: 1800, fp: 5200, f1: 2200, q: 2.5, vol: 0.3 }); },
  weaverSpit() { noise(0.15, 2400, 1200, 0.12, 2, 'bandpass'); tone(600, 300, 0.1, 'sine', 0.05); },

  // ---------------------------------------------------------------- the yard hands: the Hookman and the Prentice
  hookTell() { voice(130, 160, 0.4, 0.1, 6); swish({ t: 0.05, dur: 0.18, f0: 600, fp: 1800, f1: 700, q: 2, vol: 0.2 }); },
  hookAttack() { swish({ dur: 0.22, f0: 500, fp: 2600, f1: 700, q: 1.5, vol: 0.45 }); ring({ t: 0.05, f: 1350, dur: 0.25, vol: 0.04, parts: [1, 2.6] }); },
  hookYelp() { voice(170, 120, 0.22, 0.12, 6); },
  hookDie() { voice(140, 60, 0.9, 0.13, 6); ring({ t: 0.4, f: 1100, dur: 0.6, vol: 0.05, parts: [1, 2.6] }); thump({ t: 0.6, f0: 120, f1: 45, dur: 0.25, vol: 0.35 }); },
  hookWhirl(k = 0.5) { swish({ dur: 0.14, f0: 400 + k * 300, fp: 1500 + k * 900, f1: 500, q: 1.4, vol: 0.18 + k * 0.15, pan: 0.9 }); },
  hookDrag() { scrape({ dur: 0.18, f0: 400, f1: 700, vol: 0.08 }); },
  hookBite() { smp('gmwood', { k: 0, st: -3, vol: 0.35 }); ring({ f: 1200, dur: 0.3, vol: 0.05, parts: [1, 2.5] }); },
  hookHaul() { swish({ dur: 0.3, f0: 300, fp: 1400, f1: 400, q: 1, vol: 0.4 }); voice(150, 110, 0.25, 0.12, 6); },
  hookHit() { thump({ f0: 150, f1: 60, dur: 0.15, vol: 0.45 }); smp('shime', { st: -4, vol: 0.25 }); },
  prenticeTell() { voice(100, 130, 0.45, 0.13, 5); scrape({ dur: 0.3, f0: 600, f1: 1400, vol: 0.08 }); },
  prenticeAttack() { voice(140, 75, 0.3, 0.17, 5); },
  prenticeYelp() { voice(160, 115, 0.22, 0.13, 5); },
  prenticeDie() { voice(120, 50, 1.0, 0.15, 5); thump({ t: 0.55, f0: 110, f1: 40, dur: 0.3, vol: 0.45 }); },
  prenticeSwing(k = 0.5) { swish({ dur: 0.3, f0: 250, fp: 1500, f1: 320, q: 0.9, vol: 0.3 + k * 0.3 }); },
  prenticeChop() { thump({ f0: 130, f1: 45, dur: 0.3, vol: 0.6 }); smp('taiko', { k: 1, vol: 0.4 }); for (let i = 0; i < 5; i++) burst({ t: R(0, 0.2), dur: 0.025, f: R(700, 2000), q: 3, vol: 0.07 }); },
  prenticeStuck() { scrape({ dur: 0.35, f0: 500, f1: 260, vol: 0.12 }); voice(130, 150, 0.4, 0.1, 5, 0.1); },

  // ---------------------------------------------------------------- bosses' own takes on sounds they shared
  // Each lays its own signature first (Ashfang's chains and furnace, the Warden's bell, Silk's brood, Vael's plate),
  // then plays the shared sound deeper or brighter for its size. (The shared one last: it ends the sound's routing.)
  ashGrowl(s = 1) { s = s || 1; smp('taiko', { st: -9, lp: 400, vol: 0.18 }); for (let i = 0; i < 3; i++) burst({ t: 0.05 + i * 0.09, dur: 0.02, f: R(1800, 3000), q: 5, vol: 0.06 }); Sfx.play('growl', s * 1.2); },
  ashClaws(s = 1) { s = s || 1; smp('shime', { st: -6, vol: 0.22 }); noise(0.2, 900, 400, 0.05, 1, 'lowpass'); Sfx.play('claws', s * 1.15); },
  ashPounce(s = 1) { s = s || 1; smp('odaiko', { st: -4, vol: 0.35 }); for (let i = 0; i < 4; i++) burst({ t: i * 0.04, dur: 0.02, f: R(1600, 3200), q: 5, vol: 0.08 }); Sfx.play('pounce', s * 1.15); },
  ashCharge() { smp('timproll', { st: -4, vol: 0.25, dur: 0.8 }); noise(0.8, 200, 700, 0.08, 1, 'lowpass'); Sfx.play('chargeRoar'); },
  ashBite() { smp('taiko', { k: 1, st: -3, vol: 0.3 }); Sfx.play('bite'); },
  ashScrape() { for (let i = 0; i < 4; i++) burst({ t: i * 0.06, dur: 0.02, f: R(1500, 2600), q: 5, vol: 0.08 }); Sfx.play('scrape'); },
  ashSwing() { smp('taiko', { t: 0.06, k: 0, st: -5, vol: 0.3 }); Sfx.play('swingHeavy'); },
  ashSlag() { smp('timp', { k: 3, st: -3, lp: 800, vol: 0.25, dur: 0.8 }); noise(0.5, 700, 200, 0.06, 1, 'lowpass'); Sfx.play('slag'); },
  ashGrind(s = 1) { s = s || 1; smp('timp', { k: 1, lp: 500, vol: 0.2, dur: 0.6 }); Sfx.play('grind', s); },
  ashChainOut() { smp('gmtubes', { m: 61, lp: 2400, vol: 0.12, dur: 0.6 }); scrape({ dur: 0.3, f0: 2600, f1: 1200, vol: 0.06 }); Sfx.play('chainOut'); },
  ashChainIn() { smp('taiko', { st: -6, lp: 500, vol: 0.25 }); Sfx.play('chainIn'); },
  bellChainOut() { smp('gmtubes', { m: 67, vol: 0.18, dur: 1 }); Sfx.play('chainOut'); },
  bellChainIn() { smp('gmtubes', { m: 55, vol: 0.18, dur: 1 }); smp('timp', { k: 0, lp: 600, vol: 0.2, dur: 0.6 }); Sfx.play('chainIn'); },
  matWeb(n = 0) { [91, 86, 81].slice(0, 1 + n).forEach((m, i) => smp('harp', { t: i * 0.04, m: m - 5, lp: 2600, vol: 0.12 })); hiss(0, 0.2, 4600, 0.05); Sfx.play('webCut', n); },
  matSkitter() { clicks(0, 12, 3200, 0.03, 0.09); smp('marimba', { m: 48, lp: 900, vol: 0.18 }); Sfx.play('skitter'); },
  matAcid() { noise(0.6, 2600, 900, 0.08, 1.4, 'bandpass'); bubbles(0.05, 8, 520, 0.05); Sfx.play('slag'); },
  thGrind() { smp('gong', { st: -10, lp: 300, vol: 0.25, dur: 1.5 }); Sfx.play('grind', 1.3); },
  thTear() { scrape({ dur: 0.3, f0: 900, f1: 300, vol: 0.12 }); smp('taiko', { k: 2, st: -6, lp: 600, vol: 0.25 }); Sfx.play('webCut', 1); },
  vaelArmour() { smp('cym', { k: 1, lp: 2400, vol: 0.08, dur: 0.5 }); ring({ f: 740, dur: 0.4, vol: 0.05, parts: [1, 2.2, 3.5] }); Sfx.play('armour'); },
  vaelClang(s = 1) { s = s || 1; smp('gmtubes', { m: 64 + Math.round(R(-2, 2)), lp: 4000, vol: 0.12 * Math.min(1.6, s), dur: 0.9 }); Sfx.play('clang', s); },
  vaelScrape() { scrape({ dur: 0.35, f0: 2200, f1: 4400, vol: 0.1 }); Sfx.play('scrape'); },
});
})();

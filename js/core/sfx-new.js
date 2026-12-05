'use strict';
// Newer versions of the game's most-heard sounds, made the way the blade sounds were (tools/slice-sfx.html): each part
// shaped and placed, a little different every play, with the stone-room echo. Heard against the old ones in
// tools/sfx-lab.html. Sfx.play uses these in place of the old versions once this file is loaded.
// Menu sounds use only tone and noise, so they stay out of the room (its echo is on the effects volume).
(() => {
const K = Sfx.kit, { tone, noise, koto, swish, ring, burst, thump, scrape, vary } = K;

// a throat: a buzz (sawtooth plus breath) through two formant band-passes, with a fast tremble for grit
function throat({ t = 0, f0 = 110, f1 = 80, dur = 0.5, vol = 0.2, form = [500, 1200], q = 5, grit = 30, breath = 0.3, pan = 0 } = {}) {
  const ac = K.ctx(); if (!ac) return;
  const T = ac.currentTime + t, k = vary(0.06), d = dur * vary(0.1);
  const o = ac.createOscillator(); o.type = 'sawtooth';
  o.frequency.setValueAtTime(f0 * k, T); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * k), T + d);
  const src = ac.createGain(); o.connect(src);
  const n = ac.createBufferSource(); n.buffer = K.noise_(); n.loop = true;
  const ng = ac.createGain(); ng.gain.value = breath; n.connect(ng); ng.connect(src);
  const trem = ac.createGain(); trem.gain.value = grit ? 0.55 : 1;
  const lfo = ac.createOscillator(), lg = ac.createGain();
  lfo.frequency.value = Math.max(1, grit) * vary(0.2); lg.gain.value = grit ? 0.45 : 0; lfo.connect(lg); lg.connect(trem.gain);
  const bend = Math.sqrt(f1 / f0);
  form.forEach((f, i) => {
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
    bp.frequency.setValueAtTime(f * k, T); bp.frequency.exponentialRampToValueAtTime(Math.max(40, f * k * bend), T + d);
    const fg = ac.createGain(); fg.gain.value = 1 / (i + 1); src.connect(bp); bp.connect(fg); fg.connect(trem);
  });
  const g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain();
  if (p.pan) p.pan.value = pan;
  g.gain.setValueAtTime(0.0001, T); g.gain.exponentialRampToValueAtTime(vol * 10, T + Math.min(0.05, d * 0.2));
  g.gain.setValueAtTime(vol * 10, T + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, T + d);
  trem.connect(g); g.connect(p); K.send(p);
  o.start(T); n.start(T, Math.random() * 0.5); lfo.start(T);
  o.stop(T + d + 0.05); n.stop(T + d + 0.05); lfo.stop(T + d + 0.05);
}
// small bits falling (stone, dirt, shards) after a blow
const debris = (n, t0, spread, lo, hi, vol) => { for (let i = 0; i < n; i++) burst({ t: t0 + Math.random() * spread, dur: 0.02 + Math.random() * 0.03, f: lo + Math.random() * (hi - lo), q: 3, vol: vol * (0.5 + Math.random() * 0.5) }); };
// a gunshot: the crack, the body, the thump, a slap off the street's walls and the tail
function shot(big = 0, k = 1) {
  burst({ dur: 0.02 + big * 0.01, f: 2500 - big * 500, type: 'highpass', vol: (0.55 + big * 0.2) * k });
  burst({ dur: 0.12 + big * 0.13, f: 1800 + big * 1200, f1: 300 - big * 100, type: 'lowpass', vol: (0.4 + big * 0.2) * k });
  thump({ f0: 150 - big * 54, f1: 40, dur: 0.1 + big * 0.35, vol: (0.3 + big * 0.3) * k });
  burst({ t: 0.14 + big * 0.04, dur: 0.08, f: 1200, f1: 300, type: 'lowpass', vol: (0.1 + big * 0.06) * k });
  burst({ t: 0.02, dur: 0.5 + big * 0.5, f: 700 + big * 200, f1: 70, type: 'lowpass', vol: (0.07 + big * 0.18) * k });
}

Sfx.add({
  // ---- the weight of a fight
  thud(s = 1) {
    const r = Math.sqrt(s);
    thump({ f0: 100 / r, f1: 34, dur: 0.22 * r, vol: 0.45 });
    burst({ dur: 0.18 * r, f: 500 / r, f1: 90, type: 'lowpass', vol: 0.28 });
    debris(4, 0.02, 0.1, 1400, 2600, 0.04);
  },
  slam() {
    thump({ f0: 80, f1: 26, dur: 0.6, vol: 0.75 });
    burst({ dur: 0.5, f: 900, f1: 60, type: 'lowpass', vol: 0.45 });
    burst({ dur: 0.06, f: 3000, type: 'highpass', vol: 0.2 });
    burst({ t: 0.05, dur: 1, f: 200, f1: 60, type: 'lowpass', vol: 0.18 });
    debris(8, 0.06, 0.45, 800, 2500, 0.06);
  },
  clang(s = 1) {
    const r = Math.sqrt(s);
    burst({ dur: 0.025, f: 6000, type: 'highpass', vol: 0.26 });
    ring({ f: 760 / r, dur: 0.7 * r, vol: 0.09, parts: [1, 2.41, 3.87, 5.95, 8.1] });
    thump({ f0: 300 / r, f1: 150 / r, dur: 0.05, vol: 0.14 });
  },
  armour() {
    [0, 0.03, 0.07].forEach(t => burst({ t, dur: 0.03, f: 2600 + Math.random() * 800, q: 4, vol: 0.07 }));
    ring({ f: 600, dur: 0.15, vol: 0.022, parts: [1, 2.3, 3.9] });
  },
  stagger() {
    thump({ f0: 140, f1: 40, dur: 0.4, vol: 0.4 });
    burst({ dur: 0.35, f: 700, f1: 100, type: 'lowpass', vol: 0.32 });
    scrape({ t: 0.05, dur: 0.4, f0: 900, f1: 400, vol: 0.1 });
    tone(420, 140, 0.5, 'sine', 0.07, 0.08);
  },
  'break'() {
    burst({ dur: 0.05, f: 5000, type: 'highpass', vol: 0.45 });
    burst({ dur: 0.25, f: 2500, f1: 700, vol: 0.38 });
    for (let i = 0; i < 7; i++) ring({ t: Math.random() * 0.15, f: 1800 + Math.random() * 1800, dur: 0.25, vol: 0.025, parts: [1, 2.7] });
    thump({ f0: 180, f1: 50, dur: 0.3, vol: 0.46 });
    burst({ t: 0.02, dur: 0.4, f: 600, f1: 80, type: 'lowpass', vol: 0.26 });
  },
  chip(k = 0) {
    burst({ dur: 0.03, f: 5200 - k * 2400, type: 'highpass', vol: 0.22 });
    ring({ f: 1500 - k * 700, dur: 0.12, vol: 0.035, parts: [1, 2.3] });
  },
  block() {
    burst({ dur: 0.02, f: 6000, type: 'highpass', vol: 0.36 });
    ring({ f: 1300, dur: 0.45, vol: 0.08, parts: [1, 2.2, 3.6] });
    thump({ f0: 220, f1: 90, dur: 0.08, vol: 0.28 });
  },
  counterTell() {
    ring({ f: 2637, dur: 0.5, vol: 0.06, parts: [1, 2.01, 3] });
    ring({ t: 0.06, f: 3520, dur: 0.45, vol: 0.045, parts: [1, 2.01] });
  },
  counter() {
    burst({ dur: 0.03, f: 7000, type: 'highpass', vol: 0.45 });
    ring({ f: 1600, dur: 1.2, vol: 0.15, parts: [1, 1.48, 2.76, 4.07] });
    swish({ t: 0.08, dur: 0.3, f0: 300, fp: 1600, f1: 400, q: 1.1, vol: 0.75 });
    thump({ t: 0.1, f0: 90, f1: 35, dur: 0.4, vol: 0.45 });
  },
  hurt() {
    thump({ f0: 200, f1: 70, dur: 0.16, vol: 0.36 });
    burst({ dur: 0.14, f: 900, f1: 200, type: 'lowpass', vol: 0.32 });
    throat({ f0: 170, f1: 120, dur: 0.16, vol: 0.02, form: [600, 1300], grit: 0, breath: 0.6 });
  },
  death() {
    burst({ dur: 0.3, f: 500, f1: 80, type: 'lowpass', vol: 0.28 });
    thump({ f0: 140, f1: 35, dur: 0.3, vol: 0.28 });
    throat({ f0: 120, f1: 70, dur: 0.35, vol: 0.012, form: [500, 1100], breath: 0.9, grit: 0 });
  },
  perfect() {
    swish({ dur: 0.25, f0: 2000, fp: 7000, f1: 3000, q: 2, vol: 0.32 });
    ring({ f: 1760, dur: 0.9, vol: 0.075, parts: [1, 1.5, 2], bend: 1.003 });
    tone(880, 1760, 0.25, 'sine', 0.08);
  },
  dash() {
    swish({ dur: 0.22, f0: 400, fp: 1800, f1: 500, q: 1, vol: 0.22 });
    [0.02, 0.06, 0.1].forEach(t => burst({ t, dur: 0.04, f: 1200, q: 2, vol: 0.05 }));
    burst({ t: 0.18, dur: 0.1, f: 2600, f1: 800, vol: 0.05 });
  },

  // ---- the hunter and his shadows
  skill() {
    swish({ dur: 0.35, f0: 300, fp: 2400, f1: 300, q: 2, vol: 0.38 });
    tone(220, 110, 0.3, 'sawtooth', 0.04);
    ring({ t: 0.05, f: 1100, dur: 0.4, vol: 0.025, parts: [1, 1.5] });
  },
  vital() {
    swish({ dur: 0.1, fp: 5200, vol: 0.42 });
    burst({ t: 0.06, dur: 0.02, f: 7000, type: 'highpass', vol: 0.28 });
    ring({ t: 0.06, f: 3200, dur: 0.25, vol: 0.035, parts: [1, 2.4] });
  },
  blink() {
    burst({ dur: 0.12, f: 300, f1: 3000, vol: 0.14 });
    thump({ t: 0.12, f0: 300, f1: 70, dur: 0.15, vol: 0.28 });
    swish({ t: 0.12, dur: 0.25, f0: 3000, fp: 600, f1: 200, q: 1.4, vol: 0.28, peak: 0.2 });
    burst({ t: 0.12, dur: 0.2, f: 5000, vol: 0.04 });
  },
  soul() {
    tone(220, 660, 0.6, 'sine', 0.1); tone(223, 665, 0.6, 'sine', 0.08);
    noise(0.6, 300, 2500, 0.08, 3);
    throat({ f0: 220, f1: 330, dur: 0.7, vol: 0.01, form: [800, 1150], grit: 6, breath: 0.2 });
  },
  ariseBreak() {
    burst({ dur: 0.09, f: 6500, type: 'highpass', vol: 0.45 });
    thump({ t: 0.02, f0: 82, f1: 26, dur: 1.1, vol: 0.85 });
    burst({ t: 0.03, dur: 0.9, f: 2200, f1: 90, type: 'lowpass', vol: 0.34 });
    throat({ t: 0.05, f0: 70, f1: 50, dur: 1, vol: 0.024, form: [300, 700], grit: 28 });
    ring({ t: 0.05, f: 330, dur: 1.6, vol: 0.055, parts: [1, 2.01, 2.99] });
  },
  potion() {
    ring({ f: 2400, dur: 0.25, vol: 0.045, parts: [1, 2.7] });
    tone(240, 90, 0.14, 'sine', 0.18, 0.08); tone(150, 300, 0.12, 'sine', 0.14, 0.26);
    tone(600, 1200, 0.4, 'sine', 0.05, 0.3);
  },
  marked() {
    throat({ f0: 120, f1: 74, dur: 0.8, vol: 0.044, form: [400, 900], grit: 20 });
    thump({ f0: 61, f1: 41, dur: 0.9, vol: 0.4 });
    ring({ f: 147, dur: 1.2, vol: 0.045, parts: [1, 2.76] });
  },

  // ---- beasts
  growl(s = 1) { throat({ f0: 78 / s, f1: 64 / s, dur: 0.5, vol: 0.12, form: [350 / s, 900 / s], q: 4, grit: 28, breath: 0.5 }); },
  snarl() { throat({ f0: 120, f1: 90, dur: 0.4, vol: 0.1, form: [700, 1600], q: 3, grit: 40, breath: 0.7 }); burst({ dur: 0.3, f: 2500, vol: 0.09 }); },
  bite() {
    burst({ dur: 0.03, f: 4000, type: 'highpass', vol: 0.32 });
    tone(1600, 900, 0.03, 'square', 0.035);
    thump({ f0: 220, f1: 80, dur: 0.08, vol: 0.24 });
    burst({ dur: 0.1, f: 1000, f1: 300, type: 'lowpass', vol: 0.18 });
  },
  claws(s = 1) {
    for (let i = 0; i < 3; i++) swish({ t: i * 0.03, dur: 0.09, f0: 2000, fp: 5000 / s, f1: 2500, q: 3, vol: 0.4, pan: 0.3 });
    burst({ t: 0.05, dur: 0.1, f: 1200, f1: 400, type: 'lowpass', vol: 0.24 });
  },
  pounce(s = 1) {
    swish({ dur: 0.25, f0: 400, fp: 1400, f1: 400, q: 1, vol: 0.45 });
    throat({ f0: 170 / s, f1: 120 / s, dur: 0.15, vol: 0.06, form: [700, 1500], grit: 36, breath: 0.6 });
    burst({ dur: 0.05, f: 3000, vol: 0.05 });
  },
  howl() {
    throat({ f0: 300, f1: 540, dur: 0.5, vol: 0.08, form: [700, 1100], q: 3, grit: 5, breath: 0.15 });
    throat({ t: 0.45, f0: 540, f1: 260, dur: 0.9, vol: 0.08, form: [1000, 1500], q: 3, grit: 5, breath: 0.15 });
  },
  yelp(s = 1) { throat({ f0: 620 / s, f1: 340 / s, dur: 0.16, vol: 0.09, form: [1200, 2400], grit: 0, breath: 0.2 }); },
  wolfDie(s = 1) {
    throat({ f0: 480 / s, f1: 140 / s, dur: 0.45, vol: 0.07, form: [900, 1800], grit: 15 });
    burst({ t: 0.2, dur: 0.22, f: 600, f1: 120, type: 'lowpass', vol: 0.13 });
    thump({ t: 0.25, f0: 120, f1: 40, dur: 0.2, vol: 0.2 });
  },
  roar() {
    throat({ f0: 95, f1: 55, dur: 1.2, vol: 0.088, form: [300, 800], grit: 30, breath: 0.5 });
    throat({ f0: 143, f1: 70, dur: 1.1, vol: 0.036, form: [600, 1500], grit: 40 });
    burst({ dur: 1.1, f: 420, f1: 140, type: 'lowpass', vol: 0.26 });
    thump({ f0: 60, f1: 30, dur: 1, vol: 0.26 });
  },

  // ---- the bosses' blades and guns
  chCut(v = 0) {
    swish({ dur: 0.16 + v * 0.06, fp: 4400 - v * 800, vol: 0.5 + v * 0.25 });
    ring({ t: 0.06, f: 2600, dur: 0.7, vol: 0.03, parts: [1, 2.32, 4.25] });
    thump({ t: 0.06, f0: 130 - v * 24, f1: 44, dur: 0.24 + v * 0.1, vol: 0.24 + v * 0.14 });
    koto(v ? 293.7 : 587.3, 0.05, 0.02, 0.8);
  },
  chDraw() {
    scrape({ dur: 0.3, f0: 2100, f1: 6600, vol: 0.17 });
    ring({ t: 0.28, f: 2349, dur: 0.9, vol: 0.035, parts: [1, 2.6, 4.1] });
  },
  vaelSheathe() {
    scrape({ dur: 0.26, f0: 4800, f1: 1800, vol: 0.13 });
    burst({ t: 0.25, dur: 0.02, f: 3000, q: 4, vol: 0.4 });
    thump({ t: 0.25, f0: 900, f1: 500, dur: 0.03, vol: 0.18 });
  },
  vaelCut(v = 0) {
    swish({ dur: 0.3 + v * 0.05, f0: 300, fp: 1700 - v * 300, f1: 350, q: 1.1, vol: 0.62 });
    thump({ t: 0.1, f0: 104 - v * 14, f1: 42, dur: 0.3, vol: 0.32 });
    ring({ t: 0.1, f: 1980, dur: 0.35, vol: 0.02, parts: [1, 2.4] });
  },
  thCut(v = 0) {
    swish({ dur: 0.3, f0: 260, fp: 1400 - v * 300, f1: 300, q: 1.1, vol: 0.62 });
    thump({ t: 0.1, f0: 120, f1: 46, dur: 0.3, vol: 0.36 });
    if (v) burst({ t: 0.14, dur: 0.3, f: 620, f1: 90, type: 'lowpass', vol: 0.28 });
  },
  rkShot() { shot(0, 0.5); },
  rkBlast(v = 0) { shot(1 + v * 0.5, 0.8); },
  rkCock() {
    burst({ dur: 0.012, f: 5200, q: 6, vol: 0.45 }); ring({ f: 2800, dur: 0.06, vol: 0.04, parts: [1, 2.3] });
    [0.03, 0.05, 0.07].forEach(t => burst({ t, dur: 0.01, f: 6000, q: 6, vol: 0.06 }));
    burst({ t: 0.11, dur: 0.015, f: 3800, q: 6, vol: 0.45 }); ring({ t: 0.11, f: 1900, dur: 0.08, vol: 0.04, parts: [1, 2.6] });
  },

  // ---- menus and rewards (no room)
  ui() { noise(0.025, 1800, 1500, 0.16, 3); tone(1320, 1300, 0.05, 'sine', 0.025); },
  deny() { tone(220, 200, 0.07, 'triangle', 0.09); tone(165, 150, 0.1, 'triangle', 0.09, 0.08); noise(0.03, 900, 600, 0.04, 2); },
  gift() { koto(523.3, 0.07, 0, 0.9); koto(784, 0.06, 0.07, 0.9); koto(1046.5, 0.05, 0.14, 1.1); noise(0.4, 3000, 7000, 0.025, 2, 'bandpass', 0.1); },
  learn() { [1, 2.76, 5.4].forEach((m, i) => tone(196 * m, 195 * m, 1 - i * 0.25, 'sine', 0.1 / (i + 1))); koto(392, 0.06, 0.08, 0.9); noise(0.4, 400, 2200, 0.05, 1.8, 'bandpass', 0.05); },
  levelup() { [293.7, 440, 587.3, 880].forEach((f, i) => koto(f, 0.08, i * 0.07, 1)); [1, 2.76].forEach((m, i) => tone(1174.7 * m, 1172 * m, 0.9 - i * 0.3, 'sine', 0.04 / (i + 1), 0.28)); noise(0.6, 3000, 8000, 0.03, 1, 'bandpass', 0.2); },
  gold() { ring({ f: 2400, dur: 0.3, vol: 0.075, parts: [1, 2.76, 5.1] }); ring({ t: 0.06, f: 3100, dur: 0.25, vol: 0.055, parts: [1, 2.76] }); },
});
})();

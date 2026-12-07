'use strict';
// Vorn, the Demon Swordsman (docs/plan/15): a thin, very clean blade (long bright rings, little weight), shadow that
// swallows sound (low breaths that fall away), his quiet laugh, and the Moon Hall's stone, glass and still water.
// Made the way core/sfx-new.js makes sounds, a little different every play. Loaded after it.
(() => {
const K = Sfx.kit, { tone, noise, swish, ring, burst, thump, scrape, vary } = K;
const R = (a, b) => a + Math.random() * (b - a);

// his voice goes to the voices volume
if (typeof SOUND_KIND_OF !== 'undefined') for (const n of ['dmLaugh', 'dmGrunt']) SOUND_KIND_OF[n] = 'voice';

// a held tone with an attack and a fall (lp: a low-pass over it)
function hum({ t = 0, f = 110, f1, dur = 1, vol = 0.05, a = 0.2, type = 'sine', lp, pan = 0 } = {}) {
  const ac = K.ctx(); if (!ac) return;
  const T = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, T); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1 || f), T + dur);
  g.gain.setValueAtTime(0.0001, T); g.gain.exponentialRampToValueAtTime(vol, T + a); g.gain.exponentialRampToValueAtTime(0.0001, T + dur);
  let n = o;
  if (lp) { const b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = lp; n.connect(b); n = b; }
  const p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (p.pan) p.pan.value = pan;
  n.connect(g); g.connect(p); K.send(p);
  o.start(T); o.stop(T + dur + 0.05);
}
// noise whose gain follows env(x), through a filter from f to f1
function air({ t = 0, dur = 0.5, f = 600, f1, q = 0.8, type = 'bandpass', vol = 0.2, env = x => Math.sin(Math.PI * x) } = {}) {
  const ac = K.ctx(); if (!ac) return;
  const T = ac.currentTime + t, s = ac.createBufferSource(); s.buffer = K.noise_(); s.loop = true; s.playbackRate.value = vary(0.1);
  const b = ac.createBiquadFilter(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, T); if (f1) b.frequency.exponentialRampToValueAtTime(f1, T + dur);
  const g = ac.createGain(), c = new Float32Array(48);
  for (let i = 0; i < 48; i++) c[i] = Math.max(0, env(i / 47)) * vol;
  g.gain.setValueCurveAtTime(c, T, dur);
  s.connect(b); b.connect(g); K.send(g);
  s.start(T, Math.random() * 0.5); s.stop(T + dur + 0.05);
}
// his blade: a thin bright ring that lasts
const steel = (t = 0, f = 2600, vol = 0.06, dur = 1.1) => ring({ t, f: f * vary(0.04), dur, vol, parts: [1, 2.32, 3.94, 6.1], bend: 0.998 });
// a clean cut: fast and high, then the ring
const cut = (t = 0, big = 1) => { swish({ t, dur: 0.15 * big, f0: 900, fp: 5200, f1: 1400, q: 2.2, vol: 0.5 + big * 0.1, pan: 0.9, peak: 0.4 }); steel(t + 0.03, 2600, 0.035 * big, 0.7); };
// shadow: a low breath drawn in (sink) or let out (rise)
const shade = (t = 0, out = false, dur = 0.6, vol = 0.22) => {
  air({ t, dur, f: out ? 180 : 700, f1: out ? 700 : 140, q: 1.4, type: 'bandpass', vol, env: out ? x => Math.pow(1 - x, 1.5) * Math.min(1, x * 12) : x => Math.pow(x, 1.4) * (1 - Math.pow(x, 8)) });
  hum({ t, f: out ? 55 : 80, f1: out ? 80 : 40, dur: dur * 1.1, vol: 0.09, a: out ? 0.02 : dur * 0.6 });
};
// stone giving way: a deep hit and the grit after it
const stone = (t = 0, big = 1) => { thump({ t, f0: 90 * vary(0.08), f1: 26, dur: 0.5 * big, vol: 0.5 * big }); burst({ t, dur: 0.5 * big, f: 800, f1: 90, type: 'lowpass', vol: 0.35 * big }); for (let i = 0; i < 6 * big; i++) burst({ t: t + 0.05 + Math.random() * 0.5 * big, dur: 0.02, f: R(900, 2600), q: 3, vol: 0.06 }); };
// his laugh: two or three short breaths through a man's throat, low and amused
const laugh = (t = 0, n = 3, vol = 1) => {
  for (let i = 0; i < n; i++) {
    const d = t + i * 0.16 * vary(0.1), f = 118 * vary(0.06) * (1 - i * 0.05);
    noise(0.11, 900, 500, 0.05 * vol, 2.5, 'bandpass', d);
    if (typeof K.voice === 'function') K.voice(f, f * 0.82, 0.12, 0.05 * vol, 7, d);
    else tone(f, f * 0.8, 0.12, 'sawtooth', 0.02 * vol, d);
  }
};

Sfx.add({
  // ---------------------------------------------------------------- the sword
  dmCut() { cut(0, 1); },
  dmDraw() { scrape({ dur: 0.42, f0: 2600, f1: 6400, vol: 0.14 }); steel(0.38, 3100, 0.06, 1.4); burst({ t: 0.38, dur: 0.02, f: 7000, type: 'highpass', vol: 0.25 }); },
  dmLine() { swish({ dur: 0.1, f0: 2000, fp: 7200, f1: 2400, q: 3, vol: 0.55, pan: 1, peak: 0.25 }); burst({ dur: 0.015, f: 7600, type: 'highpass', vol: 0.3 }); steel(0.05, 3400, 0.05, 1.6); air({ t: 0.05, dur: 0.5, f: 3000, f1: 900, vol: 0.06 }); },
  dmFlick() { swish({ dur: 0.12, f0: 1200, fp: 4600, f1: 1600, q: 2, vol: 0.4, pan: 0.6 }); for (let i = 0; i < 6; i++) burst({ t: 0.06 + i * 0.025, dur: 0.02, f: R(500, 900), q: 1.5, vol: 0.08 }); },
  dmThrow() { for (let i = 0; i < 4; i++) swish({ t: i * 0.07, dur: 0.18, f0: 800, fp: 3000, f1: 900, q: 2, vol: 0.32, pan: 0.8 }); },
  dmStick() { burst({ dur: 0.02, f: 3800, q: 2, vol: 0.3 }); thump({ f0: 240, f1: 120, dur: 0.07, vol: 0.18 }); steel(0.01, 1900, 0.04, 0.8); },
  dmSpin() { for (let i = 0; i < 3; i++) swish({ t: i * 0.11, dur: 0.16, f0: 700, fp: 3800, f1: 900, q: 1.8, vol: 0.45, pan: i % 2 ? -0.8 : 0.8 }); },
  dmLunge() { air({ dur: 0.35, f: 400, f1: 2000, vol: 0.18, env: x => Math.pow(x, 2) }); cut(0.3, 1.2); },
  dmKick() { thump({ f0: 140, f1: 50, dur: 0.18, vol: 0.45 }); burst({ dur: 0.08, f: 900, f1: 300, q: 0.8, vol: 0.25 }); },
  dmStab() { scrape({ dur: 0.16, f0: 3400, f1: 1600, vol: 0.14 }); thump({ t: 0.04, f0: 120, f1: 40, dur: 0.24, vol: 0.4 }); burst({ t: 0.04, dur: 0.12, f: 700, f1: 200, type: 'lowpass', vol: 0.3 }); steel(0.06, 1500, 0.04, 0.9); },
  dmWheel() { for (let i = 0; i < 4; i++) swish({ t: i * 0.09, dur: 0.14, f0: 900, fp: 4400, f1: 1000, q: 2, vol: 0.42, pan: i % 2 ? -1 : 1 }); air({ dur: 0.5, f: 300, f1: 1100, vol: 0.12 }); },
  dmBounce() { thump({ f0: 160, f1: 60, dur: 0.12, vol: 0.32 }); for (let i = 0; i < 4; i++) burst({ t: i * 0.02, dur: 0.02, f: R(3000, 6000), q: 3, vol: 0.1 }); },
  dmRain() { for (let i = 0; i < 10; i++) { const t = i * 0.08 + Math.random() * 0.03; swish({ t, dur: 0.08, f0: 1600, fp: 5000, f1: 1800, q: 3, vol: 0.18, pan: R(-1, 1) }); burst({ t: t + 0.07, dur: 0.015, f: 4200, q: 2, vol: 0.12 }); } },

  // ---------------------------------------------------------------- clashes
  dmClash() { burst({ dur: 0.02, f: 7000, type: 'highpass', vol: 0.55 }); ring({ f: 1300, dur: 1.4, vol: 0.14, parts: [1, 1.52, 2.71, 4.1, 5.6], bend: 0.996 }); thump({ f0: 160, f1: 60, dur: 0.2, vol: 0.35 }); scrape({ t: 0.05, dur: 0.5, f0: 2200, f1: 3800, vol: 0.1 }); },
  dmGrind() { scrape({ dur: 0.16 * vary(0.2), f0: R(1800, 2600), f1: R(3200, 4600), vol: 0.09 }); },
  dmClank() { burst({ dur: 0.015, f: 6000, q: 2, vol: 0.2 }); ring({ f: 1500 * vary(0.08), dur: 0.35, vol: 0.05, parts: [1, 2.4] }); },
  dmBreak() { burst({ dur: 0.03, f: 7400, type: 'highpass', vol: 0.5 }); ring({ f: 980, dur: 1.6, vol: 0.13, parts: [1, 1.6, 2.9, 4.3], bend: 0.99 }); thump({ f0: 200, f1: 50, dur: 0.3, vol: 0.45 }); swish({ t: 0.05, dur: 0.3, f0: 400, fp: 2000, f1: 300, q: 1, vol: 0.4, pan: 1 }); },
  dmGrab() { burst({ dur: 0.05, f: 600, f1: 250, q: 1, vol: 0.25 }); air({ dur: 0.4, f: 300, f1: 120, vol: 0.12 }); },
  dmSnap() { burst({ dur: 0.02, f: 6000, q: 3, vol: 0.35 }); ring({ f: 3400, dur: 0.6, vol: 0.07, parts: [1, 2.7, 4.9] }); for (let i = 0; i < 5; i++) burst({ t: 0.08 + i * 0.05, dur: 0.012, f: R(4000, 7000), q: 3, vol: 0.06 }); },
  // a void tear: the air cracks (a sharp glassy tick), then rips like heavy cloth with a deep boom under it, and the
  // open tear hums on a sour high ring, as if something far off is screaming in it
  dmTear() {
    burst({ dur: 0.03, f: 4200, type: 'highpass', vol: 0.32 }); ring({ t: 0.01, f: 3600 * vary(0.05), dur: 0.35, vol: 0.03, parts: [1, 1.41, 2.7] });
    air({ t: 0.08, dur: 0.42, f: 2600, f1: 380, q: 1.1, vol: 0.34, env: x => Math.min(1, x * 10) * Math.pow(1 - x, 1.3) * (0.7 + 0.3 * Math.sin(x * 90)) });
    thump({ t: 0.08, f0: 120, f1: 32, dur: 0.45, vol: 0.5 });
    hum({ t: 0.1, f: 52, f1: 38, dur: 0.9, vol: 0.12, a: 0.05, type: 'triangle', lp: 300 });
    hum({ t: 0.14, f: 1310 * vary(0.04), f1: 1180, dur: 0.75, vol: 0.018, a: 0.1, type: 'sawtooth', lp: 2600 });
    hum({ t: 0.14, f: 1385 * vary(0.04), f1: 1240, dur: 0.75, vol: 0.014, a: 0.12, type: 'sawtooth', lp: 2600, pan: 0.4 });
  },
  // the tear slams shut: air sucked in fast and cut off, a snap, a small low knock
  dmTearShut() { air({ dur: 0.16, f: 400, f1: 3000, q: 0.9, vol: 0.2, env: x => Math.pow(x, 2.5) }); burst({ t: 0.16, dur: 0.025, f: 3200, type: 'highpass', vol: 0.3 }); thump({ t: 0.16, f0: 160, f1: 60, dur: 0.14, vol: 0.32 }); },
  dmGrunt() { if (typeof K.voice === 'function') K.voice(105, 80, 0.14, 0.06, 6); noise(0.12, 700, 300, 0.05, 2); },

  // ---------------------------------------------------------------- shadow
  dmSink() { shade(0, false, 0.55); },
  dmRise() { shade(0, true, 0.5); burst({ t: 0.02, dur: 0.04, f: 300, q: 1, vol: 0.16 }); },
  dmPop() { shade(0, true, 0.3, 0.16); },
  // one hard beat of his wings: a deep push of air, and the feathers rattling after it
  dmWing() { air({ dur: 0.5, f: 220, f1: 70, type: 'lowpass', vol: 0.55, env: x => x < 0.18 ? x / 0.18 : Math.pow(1 - x, 1.6) }); air({ t: 0.06, dur: 0.35, f: 2400, f1: 1200, q: 1.4, vol: 0.05, env: x => Math.sin(Math.PI * x) * (0.6 + 0.4 * Math.sin(x * 60)) }); },
  dmLeap() { air({ dur: 0.5, f: 300, f1: 1400, vol: 0.18, env: x => Math.pow(x, 1.5) * (1 - Math.pow(x, 6)) }); },
  dmWave() { hum({ f: 50, f1: 32, dur: 1.4, vol: 0.18, a: 0.05 }); air({ dur: 1.2, f: 400, f1: 90, type: 'lowpass', vol: 0.4, env: x => Math.min(1, x * 10) * Math.pow(1 - x, 1.5) }); },
  dmEyes() { for (let i = 0; i < 5; i++) hum({ t: i * 0.12, f: R(900, 1400), f1: R(500, 800), dur: 0.6, vol: 0.02, a: 0.2 }); hum({ f: 62, dur: 1.4, vol: 0.08, a: 0.6 }); },

  // ---------------------------------------------------------------- him
  dmLaugh(v = 1) { laugh(0, 3, Math.max(0.3, v)); },
  dmNeck() { for (let i = 0; i < 3; i++) burst({ t: i * 0.09 * vary(0.2), dur: 0.02, f: R(1500, 2600), q: 4, vol: 0.12 }); },
  dmCrack() { for (let i = 0; i < 4; i++) { burst({ t: i * 0.12, dur: 0.02, f: R(1800, 3000), q: 3, vol: 0.2 }); thump({ t: i * 0.12, f0: 90, f1: 40, dur: 0.15, vol: 0.2 }); } hum({ f: 45, f1: 38, dur: 2.2, vol: 0.12, a: 0.4 }); },

  // ---------------------------------------------------------------- the hall
  // the hall's windows and the lake's skin cracking
  dmGlass() { for (let i = 0; i < 9; i++) { const t = i * 0.05 + Math.random() * 0.04; burst({ t, dur: 0.015, f: R(4000, 9000), q: 4, vol: 0.12 }); ring({ t, f: R(2800, 5200), dur: 0.4, vol: 0.02, parts: [1, 2.6] }); } thump({ f0: 120, f1: 40, dur: 0.3, vol: 0.25 }); },
  dmStone() { stone(0, 1); },
  dmFall() { stone(0, 1.4); stone(0.32, 0.8); },
  dmBell() { ring({ f: 196, dur: 4, vol: 0.12, parts: [1, 2.0, 2.4, 3.0, 4.2, 5.4], bend: 0.999 }); hum({ f: 49, dur: 4, vol: 0.06, a: 0.05 }); },
  dmFlood() { air({ dur: 2.4, f: 300, f1: 900, type: 'lowpass', vol: 0.25, env: x => Math.min(1, x * 2) * (1 - x * 0.5) }); hum({ f: 41, f1: 55, dur: 2.6, vol: 0.12, a: 1 }); },
  // the Time Stop: everything goes dull and far, a held high tone, and a single tick of the hall clock running again
  dmStop() { burst({ dur: 0.03, f: 5000, type: 'highpass', vol: 0.4 }); hum({ f: 1760, dur: 3, vol: 0.025, a: 0.3 }); hum({ f: 55, dur: 3.2, vol: 0.1, a: 0.1 }); air({ dur: 0.4, f: 3000, f1: 300, vol: 0.2, env: x => Math.pow(1 - x, 3) }); },
  dmTick() { burst({ dur: 0.012, f: 3200, q: 6, vol: 0.2 }); thump({ f0: 400, f1: 200, dur: 0.04, vol: 0.1 }); },
  dmStill() { for (let i = 0; i < 6; i++) cut(i * 0.04, 0.8); air({ dur: 0.6, f: 200, f1: 1600, vol: 0.2 }); },
  dmRiseUp() { air({ dur: 2, f: 120, f1: 600, type: 'lowpass', vol: 0.3, env: x => Math.min(1, x * 2) }); hum({ f: 37, f1: 49, dur: 2.4, vol: 0.14, a: 1.2 }); ring({ t: 1.2, f: 147, dur: 3, vol: 0.06, parts: [1, 2.0, 2.4, 3.0] }); },
  dmMoon() { stone(0, 1.6); hum({ f: 33, f1: 28, dur: 3, vol: 0.2, a: 0.05 }); air({ dur: 2.4, f: 900, f1: 80, type: 'lowpass', vol: 0.5, env: x => Math.min(1, x * 20) * Math.pow(1 - x, 1.2) }); },
});
// each sword's own voice as it comes clear of its tear (user, 2026-12-07: learn the swords, quietly; by ear as well as
// by their light, demon-arsenal.js VA_GLOW). Short, under his tear's crack, each a different kind of thing
const OUT = {
  needle: () => { ring({ f: 5200, dur: 0.45, vol: 0.05, parts: [1, 3.1] }); ring({ t: 0.07, f: 5600, dur: 0.3, vol: 0.03, parts: [1] }); },
  cleaver: () => { thump({ f0: 140, f1: 60, dur: 0.18, vol: 0.32 }); ring({ f: 520, dur: 0.9, vol: 0.06, parts: [1, 2.1, 3.3] }); },
  crescent: () => { swish({ dur: 0.5, f0: 400, fp: 1800, f1: 500, q: 3, vol: 0.18, pan: 0.9, peak: 0.5 }); ring({ t: 0.1, f: 1900, dur: 0.6, vol: 0.03, parts: [1, 1.5] }); },
  saw: () => { scrape({ dur: 0.35, f0: 900, f1: 2400, vol: 0.14 }); for (let i = 0; i < 5; i++) burst({ t: i * 0.045, dur: 0.012, f: 2600, q: 4, vol: 0.12 }); },
  chain: () => { for (let i = 0; i < 6; i++) ring({ t: i * 0.05 + R(0, 0.02), f: R(2600, 3400), dur: 0.18, vol: 0.035, parts: [1, 2.4] }); },
  glass: () => { ring({ f: 3100, dur: 1.2, vol: 0.05, parts: [1, 2.05, 3.98, 5.5], bend: 1 }); ring({ t: 0.04, f: 4650, dur: 0.9, vol: 0.03, parts: [1, 2.3] }); },
  flamberge: () => { air({ dur: 0.7, f: 300, f1: 1400, type: 'lowpass', vol: 0.3, env: x => Math.min(1, x * 6) * (1 - x) }); hum({ f: 82, f1: 70, dur: 0.8, vol: 0.06, type: 'sawtooth', lp: 400 }); },
  iai: () => { burst({ dur: 0.01, f: 3000, q: 5, vol: 0.25 }); burst({ t: 0.09, dur: 0.012, f: 2200, q: 5, vol: 0.18 }); },
  spine: () => { for (let i = 0; i < 3; i++) burst({ t: i * 0.07, dur: 0.03, f: 700 - i * 120, q: 3, vol: 0.3 }); thump({ t: 0.05, f0: 110, f1: 50, dur: 0.2, vol: 0.2 }); },
  headsman: () => { thump({ f0: 90, f1: 40, dur: 0.3, vol: 0.4 }); ring({ f: 310, dur: 1.4, vol: 0.06, parts: [1, 2.4, 4.1] }); },
  reaper: () => { swish({ dur: 0.8, f0: 200, fp: 900, f1: 250, q: 2, vol: 0.22, pan: 1, peak: 0.6 }); hum({ f: 62, f1: 55, dur: 1, vol: 0.06 }); },
  feather: () => { for (let i = 0; i < 8; i++) air({ t: i * 0.04, dur: 0.12, f: R(1500, 2600), q: 2, vol: 0.05 }); },
  lance: () => { ring({ f: 1500, dur: 1.6, vol: 0.05, parts: [1, 2.01, 3.02], bend: 1 }); air({ dur: 0.4, f: 2000, f1: 5000, type: 'highpass', vol: 0.08 }); },
  thorn: () => { for (let i = 0; i < 7; i++) burst({ t: i * 0.03 + R(0, 0.02), dur: 0.02, f: R(1200, 3000), q: 3, vol: 0.14 }); },
  mirror: () => { ring({ f: 2400, dur: 1.3, vol: 0.035, parts: [1, 2.5], bend: 1 }); ring({ f: 2416, dur: 1.3, vol: 0.035, parts: [1, 2.5], bend: 1 }); },
  maw: () => { burst({ dur: 0.03, f: 900, q: 2, vol: 0.35 }); burst({ t: 0.11, dur: 0.03, f: 1100, q: 2, vol: 0.3 }); hum({ f: 70, dur: 0.4, vol: 0.06, type: 'sawtooth', lp: 260 }); },
  kris: () => { [2093, 2637, 3136, 2349].forEach((f, i) => ring({ t: i * 0.07, f, dur: 0.5, vol: 0.03, parts: [1, 2.7] })); },
  ribbon: () => { air({ dur: 0.7, f: 700, f1: 3800, q: 3, vol: 0.12, env: x => Math.sin(Math.PI * x) }); },
  eye: () => { hum({ f: 196, f1: 233, dur: 1.2, vol: 0.05, a: 0.3, type: 'triangle' }); hum({ f: 98, dur: 1.2, vol: 0.05, a: 0.4 }); },
  coffin: () => { stone(0, 0.7); scrape({ t: 0.05, dur: 0.5, f0: 300, f1: 700, vol: 0.08 }); },
  grasp: () => { for (let i = 0; i < 5; i++) burst({ t: i * 0.06, dur: 0.02, f: R(500, 900), q: 6, vol: 0.12 }); shade(0, false, 0.5, 0.12); },
  crown: () => { [784, 988, 1175, 1568].forEach((f, i) => ring({ t: i * 0.02, f, dur: 1.6, vol: 0.03, parts: [1, 2.76], bend: 1 })); },
  hollow: () => { air({ dur: 0.9, f: 2400, f1: 120, type: 'lowpass', vol: 0.3, env: x => x * x }); hum({ f: 45, dur: 1, vol: 0.08, a: 0.6 }); },
  moon: () => { hum({ f: 523, dur: 1.6, vol: 0.03, a: 0.4 }); hum({ f: 784, dur: 1.6, vol: 0.02, a: 0.5 }); ring({ f: 3136, dur: 1.4, vol: 0.02, parts: [1], bend: 1 }); },
  hundred: () => { for (let i = 0; i < 14; i++) ring({ t: i * 0.025, f: R(3800, 5600), dur: 0.12, vol: 0.02, parts: [1] }); },
};
const outs = {}; for (const id in OUT) outs['dmOut_' + id] = OUT[id];
Sfx.add(outs);
})();

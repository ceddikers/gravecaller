'use strict';
// Hale and Hollow (docs/plan/14, A11): Hale the headsman (boots, buckles, breath, the axe and the whetstone) and Hollow
// the hangman (no voice: rope, hook, knots, tricks), and what they make together. Made the way core/sfx-new.js makes
// sounds: each part shaped and placed, a little different every play, with the stone-room echo. Loaded after it.
// Heard in tools/sfx-twins-lab.html. None of these is in STEEL: hits on Hale thud like leather, on Hollow sound dry.
(() => {
const K = Sfx.kit, { swish, ring, burst, thump, vary } = K;
const R = (a, b) => a + Math.random() * (b - a);
const cl = (v, a, b) => Math.max(a, Math.min(b, v));

// Hale's throat sounds go to the voices volume (as the old voice() did)
if (typeof SOUND_KIND_OF !== 'undefined') for (const n of ['twBreath', 'twSnarl', 'twRoar']) SOUND_KIND_OF[n] = 'voice';

// ---------------------------------------------------------------- the kit's extra pieces
// a made buffer: fill(d, sampleRate, n) writes the samples
function mk(dur, fill) {
  const ac = K.ctx(), n = Math.max(2, Math.floor(dur * ac.sampleRate)), b = ac.createBuffer(1, n, ac.sampleRate);
  fill(b.getChannelData(0), ac.sampleRate, n); return b;
}
// the filters a sound goes through, in a row (chain), then side by side (bands: [f, q, gain]), then out
function route(ac, s, T, d, { chain = [], bands, vol = 0.3, pan = 0, env } = {}) {
  let n = s;
  for (const [type, f, q = 1, f1] of chain) {
    const b = ac.createBiquadFilter(); b.type = type; b.Q.value = q;
    b.frequency.setValueAtTime(f, T); if (f1) b.frequency.exponentialRampToValueAtTime(f1, T + d);
    n.connect(b); n = b;
  }
  const g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain();
  if (p.pan) p.pan.value = cl(pan, -1, 1);
  if (env) { const c = new Float32Array(48); for (let i = 0; i < 48; i++) c[i] = Math.max(0, env(i / 47)) * vol; g.gain.setValueCurveAtTime(c, T, d); }
  else g.gain.value = vol;
  if (bands) for (const [f, q, gg = 1, f1] of bands) {
    const b = ac.createBiquadFilter(), bg = ac.createGain(); b.type = 'bandpass'; b.Q.value = q; bg.gain.value = gg;
    b.frequency.setValueAtTime(f, T); if (f1) b.frequency.exponentialRampToValueAtTime(f1, T + d);
    n.connect(b); b.connect(bg); bg.connect(g);
  } else n.connect(g);
  g.connect(p); K.send(p);
}
// play a made buffer (rate: its speed, to rate1 by the end)
function src(buf, o = {}) {
  const ac = K.ctx(); if (!ac || !buf) return;
  const { t = 0, rate = 1, rate1 } = o, T = ac.currentTime + t, d = buf.duration / rate;
  const s = ac.createBufferSource(); s.buffer = buf;
  s.playbackRate.setValueAtTime(rate, T); if (rate1) s.playbackRate.exponentialRampToValueAtTime(rate1, T + d);
  route(ac, s, T, d, { ...o, env: null });
  s.start(T); s.stop(T + d + 0.05);
}
// shaped noise: the gain follows env(x) over dur
function nz(o = {}) {
  const ac = K.ctx(); if (!ac) return;
  const { t = 0, dur = 0.3, env = x => 1 - x } = o, T = ac.currentTime + t;
  const s = ac.createBufferSource(); s.buffer = K.noise_(); s.loop = true; s.playbackRate.value = vary(0.1);
  route(ac, s, T, dur, { ...o, env });
  s.start(T, Math.random() * 0.5); s.stop(T + dur + 0.05);
}
// a held note: frequency f to fp (at tp) to f1, an attack and a fall, vibrato and tremble if asked
function osc({ t = 0, type = 'sine', f = 100, fp, tp = 0.4, f1, dur = 0.5, vol = 0.1, a = 0.01, hold = 0, lp, vib = 0, vr = 5, trem = 0, pan = 0 } = {}) {
  const ac = K.ctx(); if (!ac) return;
  const T = ac.currentTime + t, o = ac.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f, T);
  if (fp) o.frequency.exponentialRampToValueAtTime(fp, T + dur * tp);
  o.frequency.exponentialRampToValueAtTime(f1 || fp || f, T + dur);
  const stop = T + dur + 0.05, lfos = [];
  if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = vr; lg.gain.value = f * vib; l.connect(lg); lg.connect(o.frequency); lfos.push(l); }
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, T); g.gain.exponentialRampToValueAtTime(vol, T + a);
  g.gain.setValueAtTime(vol, T + a + hold); g.gain.exponentialRampToValueAtTime(0.0001, T + dur);
  let n = o;
  if (lp) { const b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = lp; b.Q.value = 0.7; n.connect(b); n = b; }
  if (trem) { const tg = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); tg.gain.value = 0.5; l.frequency.value = trem; lg.gain.value = 0.5; l.connect(lg); lg.connect(tg.gain); n.connect(tg); n = tg; lfos.push(l); }
  const p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (p.pan) p.pan.value = pan;
  n.connect(g); g.connect(p); K.send(p);
  o.start(T); o.stop(stop); lfos.forEach(l => { l.start(T); l.stop(stop); });
}
// a throat (as in sfx-new.js) with a pitch that can rise to fp and fall, a sub voice under it for a big chest, and
// formants that stay put (a man's) unless bend is asked for (a beast's)
function throat({ t = 0, f0 = 110, fp, tp = 0.3, f1 = 80, dur = 0.5, vol = 0.05, form = [500, 1200], q = 5, grit = 30, depth = 0.45, breath = 0.3, pan = 0, a = 0.05, rel = 0.6, sub = 0, bend = 1 } = {}) {
  const ac = K.ctx(); if (!ac) return;
  const T = ac.currentTime + t, k = vary(0.05), d = dur * vary(0.08), end = T + d + 0.05;
  const src_ = ac.createGain(), oscs = [];
  for (const [m, gg] of sub ? [[1, 1], [0.5, sub]] : [[1, 1]]) {
    const o = ac.createOscillator(), og = ac.createGain(); o.type = 'sawtooth'; og.gain.value = gg;
    o.frequency.setValueAtTime(f0 * k * m, T);
    if (fp) o.frequency.exponentialRampToValueAtTime(fp * k * m, T + d * tp);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * k * m), T + d);
    o.connect(og); og.connect(src_); oscs.push(o);
  }
  const n = ac.createBufferSource(); n.buffer = K.noise_(); n.loop = true;
  const ng = ac.createGain(); ng.gain.value = breath; n.connect(ng); ng.connect(src_);
  const trem = ac.createGain(); trem.gain.value = grit ? 1 - depth : 1;
  const lfo = ac.createOscillator(), lg = ac.createGain();
  lfo.frequency.value = Math.max(1, grit) * vary(0.2); lg.gain.value = grit ? depth : 0; lfo.connect(lg); lg.connect(trem.gain);
  form.forEach((f, i) => {
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
    bp.frequency.setValueAtTime(f * k, T); bp.frequency.exponentialRampToValueAtTime(Math.max(40, f * k * bend), T + d);
    const fg = ac.createGain(); fg.gain.value = 1 / (i + 1); src_.connect(bp); bp.connect(fg); fg.connect(trem);
  });
  const g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain();
  if (p.pan) p.pan.value = pan;
  g.gain.setValueAtTime(0.0001, T); g.gain.exponentialRampToValueAtTime(vol * 10, T + Math.min(a, d * 0.4));
  g.gain.setValueAtTime(vol * 10, T + d * rel); g.gain.exponentialRampToValueAtTime(0.0001, T + d);
  trem.connect(g); g.connect(p); K.send(p);
  oscs.forEach(o => { o.start(T); o.stop(end); }); n.start(T, Math.random() * 0.5); n.stop(end); lfo.start(T); lfo.stop(end);
}
// crackle: grains of noise, each struck and dying away fast, dens a second (to dens1 by the end), under env
const gritBuf = (dur, dens, dec = 0.003, env = () => 1, dens1) => mk(dur, (d, sr, n) => {
  let a = 0; const k = Math.exp(-1 / (dec * sr));
  for (let i = 0; i < n; i++) {
    const x = i / n, e = env(x), r = dens1 == null ? dens : dens + (dens1 - dens) * x;
    if (Math.random() < r / sr) a = Math.max(a, 0.25 + Math.random() * 0.75);
    a *= k; d[i] = (Math.random() * 2 - 1) * a * e;
  }
});
// stick and slip: little catches at r0 a second (to r1), a touch uneven (jit), under env. Slow, it creaks; fast, it
// squeaks with a pitch. Sent through bands it takes the body's colour (rope, wood, leather)
const creakBuf = (dur, r0, r1, jit = 0.25, env = x => Math.sin(Math.PI * x), wob = 0) => mk(dur, (d, sr, n) => {
  let p = 0; const w0 = Math.random() * 6;
  while (p < n) {
    const x = p / n, r = r0 * Math.pow(r1 / r0, x) * (1 + wob * Math.sin(w0 + x * dur * 2 * Math.PI * 3)), a = env(x) * (0.5 + Math.random() * 0.5);
    for (let j = 0; j < 40 && p + j < n; j++) d[p + j] += (j ? (Math.random() * 2 - 1) * 0.6 : 1) * a * Math.exp(-j / 7);
    p += Math.max(1, Math.round(sr / r * (1 + (Math.random() * 2 - 1) * jit)));
  }
});
// a plucked string (Karplus-Strong): f, ringing about tau seconds; soft smooths the pluck (a thick rope, not a wire)
const ksBuf = (f, dur, tau = 0.3, soft = 3) => mk(dur, (d, sr, n) => {
  const L = Math.max(2, Math.round(sr / f)), line = new Float32Array(L), damp = Math.exp(-1 / (f * tau));
  for (let i = 0; i < L; i++) line[i] = Math.random() * 2 - 1;
  for (let s = 0; s < soft; s++) for (let i = 1; i < L; i++) line[i] = (line[i] + line[i - 1]) * 0.5;
  let m = 0; for (let i = 0; i < L; i++) m += line[i]; m /= L; let pk = 0;
  for (let i = 0; i < L; i++) { line[i] -= m; pk = Math.max(pk, Math.abs(line[i])); }
  for (let i = 0; i < L; i++) line[i] /= pk || 1;
  let idx = 0;
  for (let i = 0; i < n; i++) { const v = line[idx], nx = line[(idx + 1) % L]; line[idx] = damp * 0.5 * (v + nx); d[i] = v; idx = (idx + 1) % L; }
});
// a whip's crack: the N of a shock (up, then a ramp down through zero) and a short ragged tail
const crackBuf = (w = 0.0008) => mk(0.03, (d, sr, n) => {
  const m = Math.max(4, Math.round(w * sr));
  for (let i = 0; i < m; i++) d[i] = 1 - 2 * i / m;
  for (let i = m; i < n; i++) d[i] = (Math.random() * 2 - 1) * 0.35 * Math.exp(-(i - m) / (sr * 0.003));
});
// small bits falling (stone, dirt) after a blow
const debris = (n, t0, spread, lo, hi, vol) => { for (let i = 0; i < n; i++) burst({ t: t0 + Math.random() * spread, dur: 0.02 + Math.random() * 0.03, f: R(lo, hi), q: 3, vol: vol * (0.5 + Math.random() * 0.5) }); };
// loose irons knocking (Hale's buckles)
const buckles = (t0, n, vol) => { for (let i = 0; i < n; i++) ring({ t: t0 + i * R(0.022, 0.05), f: R(2000, 3300), dur: R(0.05, 0.11), vol: vol * R(0.6, 1), parts: [1, 2.31, 3.7] }); };
const arch = (x, p = 1) => Math.pow(Math.sin(Math.PI * x), p);

// ---------------------------------------------------------------- the parts several sounds share
// Hale's axe head: a heavy blade, low inharmonic clang
const axeRing = (t, vol, dur = 1.1) => {
  const f = 460 * vary(0.05);
  ring({ t, f, dur, vol, parts: [1, 2.32, 3.94, 5.41, 6.93] });
  ring({ t: t + 0.002, f: f * 2.9, dur: dur * 0.35, vol: vol * 0.4, parts: [1, 2.76] });
};
// Hollow's hook: small iron, short and bright
const hookRing = (t, vol, dur = 0.35) => ring({ t, f: 1150 * vary(0.06), dur, vol, parts: [1, 2.53, 4.21] });
// the rope breaking the air, then the crack (k: how hard, m: how high the body sits)
function whip({ t = 0, k = 1, m = 1, swing = 0.16, pan = 0.6 } = {}) {
  swish({ t, dur: swing, f0: 500 * m, fp: 2400 * m, f1: 3800 * m, q: 1.1, vol: 0.2 * k, pan, peak: 0.85 });
  const tc = t + swing * 0.92;
  src(crackBuf(R(0.0006, 0.001)), { t: tc, vol: 0.5 * k, chain: [['highpass', 400, 0.7]], pan: pan * 0.5 });
  burst({ t: tc, dur: 0.045, f: 1500 * m, f1: 650 * m, q: 0.9, vol: 0.2 * k });
  burst({ t: tc, dur: 0.012, f: 5500, type: 'highpass', vol: 0.22 * k });
  return tc;
}
// fibres rubbing on fibres: a dry rasp
const rasp = (t, dur, vol, f = 2100) => {
  src(gritBuf(dur, 2200, 0.0015, x => Math.pow(Math.sin(Math.PI * Math.pow(x, 0.7)), 0.8)), { t, vol, chain: [['highpass', 700, 0.7]], bands: [[f * vary(0.1), 1.3, 1], [f * 2.1, 2, 0.4]] });
  nz({ t, dur, env: x => arch(x) * 0.6, vol: vol * 0.08, chain: [['bandpass', 900, 1.5]] });
};
// one whetstone stroke at loudness g (called again, softer and later, for the yard's far walls)
function stroke(t, m, g, pan) {
  const d = 0.42 * vary(0.06), f = 2600 * m;
  src(gritBuf(d, 3200, 0.0012, x => arch(Math.min(1, x * 1.15), 0.6)), { t, vol: 0.55 * g, pan, bands: [[f * vary(0.04), 6, 1, f * 1.35], [f * 1.9, 5, 0.45, f * 2.4]] });
  nz({ t, dur: d, env: x => arch(Math.min(1, x * 1.15), 0.7), vol: 0.05 * g, pan, chain: [['bandpass', f * 1.5, 3, f * 1.9]] });
  // the blade sings along the stroke, and rings on when the stone leaves it
  osc({ t, f: 1850 * m, f1: 1870 * m, dur: d, vol: 0.012 * g, a: d * 0.6, pan });
  ring({ t: t + d * 0.92, f: 1860 * m, dur: 1.1, vol: 0.03 * g, parts: [1, 2.71, 4.6], bend: 0.999 });
  burst({ t: t + d * 0.9, dur: 0.012, f: 5200, q: 3, vol: 0.12 * g });
}
// stone grinding on stone: slow catches through a low body
const grind = (t, dur, r0, r1, vol, env) => src(creakBuf(dur, r0, r1, 0.6, env), { t, vol, bands: [[170 * vary(0.1), 3, 1], [480 * vary(0.1), 4, 0.6], [1300, 5, 0.2]] });

Sfx.add({
  // ---------------------------------------------------------------- Hale
  // a boot coming down (heel, then the sole), grit under it, and his buckles
  twStep() {
    const p = R(-0.25, 0.25);
    thump({ f0: 105 * vary(0.1), f1: 38, dur: 0.16, vol: 0.3 });
    burst({ dur: 0.09, f: 520 * vary(0.15), f1: 120, type: 'lowpass', vol: 0.2 });
    burst({ t: 0.035 * vary(0.3), dur: 0.06, f: 380, f1: 140, type: 'lowpass', vol: 0.1 });
    src(gritBuf(0.08, 350, 0.003, x => 1 - x), { t: 0.01, vol: 0.13, pan: p, chain: [['bandpass', 1700 * vary(0.15), 1]] });
    src(creakBuf(0.1, 30, 22, 0.4), { t: 0.02, vol: 0.05, pan: p, bands: [[520, 4, 1], [1300, 5, 0.4]] });
    buckles(0.03, 2 + (Math.random() < 0.5 ? 1 : 0), 0.018);
  },
  // effort breath (v 0 a hard breath out, 1 a heave, 2 his loudest heave: a long breath in through his teeth and out)
  twBreath(v = 0) {
    v = cl(v | 0, 0, 2);
    const k = vary(0.08);
    if (v >= 1) {   // the breath in
      const d = (v === 2 ? 0.5 : 0.34) * vary(0.1);
      nz({ dur: d, env: x => Math.pow(x, 1.4) * (x < 0.92 ? 1 : (1 - x) / 0.08), vol: v === 2 ? 0.14 : 0.08, chain: [['highpass', 300, 0.7]], bands: [[700 * k, 2, 1, 950 * k], [1600 * k, 3, 0.6, 2100 * k], [v === 2 ? 3400 : 2600, 4, v === 2 ? 0.5 : 0.25]] });
      // the out-breath, voiced: a grunt with breath on it
      const t = d + 0.04;
      throat({ t, f0: 128, f1: 92, dur: v === 2 ? 0.55 : 0.36, vol: v === 2 ? 0.05 : 0.032, form: [620, 1100, 2400], q: 4, grit: 26, depth: 0.3, breath: 0.9, a: 0.02, rel: 0.25, sub: v === 2 ? 0.3 : 0 });
      nz({ t, dur: v === 2 ? 0.6 : 0.4, env: x => Math.min(1, x * 25) * Math.pow(1 - x, 1.6), vol: v === 2 ? 0.2 : 0.13, bands: [[650 * k, 2, 1, 450 * k], [1250 * k, 3, 0.7, 900 * k]] });
      if (v === 2) thump({ t, f0: 90, f1: 50, dur: 0.18, vol: 0.12 });
    } else {        // a short hard breath out through the nose and mouth
      nz({ dur: 0.28 * vary(0.1), env: x => Math.min(1, x * 30) * Math.pow(1 - x, 2), vol: 0.13, bands: [[780 * k, 2, 1, 560 * k], [1500 * k, 3, 0.6, 1100 * k], [2900, 4, 0.2]] });
      throat({ f0: 120, f1: 100, dur: 0.14, vol: 0.016, form: [560, 1050], q: 4, grit: 0, breath: 1, a: 0.01, rel: 0.2 });
    }
  },
  // the axe going up: the harness leather creaking under the weight, and a low hum off the iron
  twLift() {
    src(creakBuf(0.65 * vary(0.1), 16, 34, 0.45, x => arch(x, 0.7), 0.15), { vol: 0.24, bands: [[380 * vary(0.1), 4, 1], [950 * vary(0.1), 5, 0.5], [2100, 5, 0.15]] });
    const f = 66 * vary(0.05);
    osc({ f, f1: f * 1.04, dur: 1, vol: 0.09, a: 0.45 });
    osc({ f: f * 1.012, f1: f * 1.05, dur: 1, vol: 0.06, a: 0.5 });   // (the two beat slowly: the iron's waver)
    osc({ type: 'triangle', f: f * 2.76, f1: f * 2.8, dur: 0.9, vol: 0.012, a: 0.5 });
    buckles(0.1, 2, 0.012);
  },
  // the swing: low, slow and heavy (v 1: his big ones)
  twSwing(v = 0) {
    const big = v ? 1 : 0, d = (0.56 + big * 0.22) * vary(0.06), p = R(0.4, 0.7);
    swish({ dur: d, f0: 120, fp: 480 - big * 90, f1: 140, q: 0.9, vol: 0.46 + big * 0.12, pan: p, peak: 0.58 });
    swish({ t: 0.03, dur: d * 0.9, f0: 280, fp: 1150 - big * 150, f1: 320, q: 1.6, vol: 0.12 + big * 0.04, pan: p, peak: 0.62 });   // the edge
    osc({ f: 48, fp: 74 - big * 8, tp: 0.6, f1: 42, dur: d, vol: 0.13 + big * 0.07, a: d * 0.55 });   // the weight of it
    if (big) nz({ dur: d, env: x => arch(Math.min(1, x / 0.85), 2), vol: 0.14, chain: [['lowpass', 260, 0.9, 160]] });
  },
  // the axe into stone: the edge biting, the stone cracking and spitting, the head clanging
  twAxeStone() {
    burst({ dur: 0.02, f: 4500, type: 'highpass', vol: 0.4 });
    thump({ f0: 120 * vary(0.08), f1: 32, dur: 0.38, vol: 0.55 });
    burst({ dur: 0.32, f: 1400, f1: 110, type: 'lowpass', vol: 0.34 });
    src(gritBuf(0.26, 1100, 0.003, x => Math.pow(1 - x, 1.5)), { vol: 0.4, chain: [['bandpass', 2200 * vary(0.1), 0.8]] });
    axeRing(0.003, 0.07);
    debris(7, 0.06, 0.45, 900, 2600, 0.06);
  },
  // stuck fast: a dead thunk, the haft shivering, the iron choked
  twStuck() {
    thump({ f0: 165 * vary(0.08), f1: 60, dur: 0.13, vol: 0.46 });
    burst({ dur: 0.07, f: 360 * vary(0.1), q: 2.5, vol: 0.34 });
    burst({ dur: 0.015, f: 2600, q: 1.2, vol: 0.18 });
    osc({ type: 'triangle', f: 98 * vary(0.06), f1: 92, dur: 0.5, vol: 0.07, a: 0.004, trem: R(18, 24), lp: 600 });
    ring({ f: 470, dur: 0.16, vol: 0.02, parts: [1, 2.32] });
    debris(3, 0.04, 0.2, 1000, 2200, 0.04);
  },
  // wrenched free: the haft creaking as he hauls, then it gives (a crack of stone and the head ringing loose)
  twWrench() {
    const d = 0.5 * vary(0.1);
    src(creakBuf(d, 13, 42, 0.5, x => Math.pow(x, 0.8) * (x < 0.95 ? 1 : 0.3), 0.2), { vol: 0.32, bands: [[250 * vary(0.1), 5, 1], [640 * vary(0.1), 6, 0.6], [1500, 6, 0.25]] });
    src(gritBuf(d, 300, 0.003, x => x), { vol: 0.12, chain: [['bandpass', 1800, 1]] });
    burst({ t: d, dur: 0.018, f: 3800, type: 'highpass', vol: 0.32 });
    src(gritBuf(0.18, 1400, 0.002, x => Math.pow(1 - x, 2)), { t: d, vol: 0.3, chain: [['bandpass', 2400, 0.9]] });
    thump({ t: d, f0: 140, f1: 60, dur: 0.12, vol: 0.24 });
    swish({ t: d + 0.02, dur: 0.22, f0: 200, fp: 700, f1: 250, q: 1, vol: 0.2, pan: 0.4 });
    axeRing(d + 0.01, 0.035, 0.6);
    debris(5, d + 0.05, 0.3, 900, 2400, 0.05);
  },
  // the drag: one short burst of the head scraping stone, with sparks (played about six times a second)
  twDrag() {
    const d = R(0.13, 0.2), p = R(-0.2, 0.2);
    src(gritBuf(d, R(700, 1200), 0.0025, x => arch(x, 0.5)), { vol: 0.22, pan: p, chain: [['bandpass', R(900, 1500), 1.1]] });
    nz({ dur: d, env: x => arch(x, 0.8), vol: 0.07, pan: p, chain: [['bandpass', R(480, 680), 2.5]] });   // the iron's weight
    if (Math.random() < 0.5) ring({ t: R(0, d * 0.5), f: R(1600, 2500), dur: 0.12, vol: 0.007, parts: [1, 2.32] });   // the head chattering
    const sp = Math.random() < 0.75 ? 1 + Math.floor(Math.random() * 3) : 0;
    for (let i = 0; i < sp; i++) {   // sparks: a bright tick and a tiny fizz
      const t = R(0, d);
      burst({ t, dur: 0.006, f: R(5000, 8000), type: 'highpass', vol: R(0.05, 0.1) });
      nz({ t, dur: R(0.04, 0.09), env: x => Math.pow(1 - x, 2), vol: 0.018, pan: p, chain: [['highpass', 6500, 0.7]] });
    }
  },
  // the whetstone: one stroke (i 0, 1, 2, each higher), heard across the yard
  twWhet(i = 0) {
    const m = [1, 1.19, 1.42][cl(i | 0, 0, 2)] * vary(0.015), p = R(-0.3, 0.3);
    stroke(0, m, 1, p);
    stroke(0.2 * vary(0.1), m, 0.28, -p);    // (the far wall)
    stroke(0.43 * vary(0.1), m, 0.1, p * 0.5);
  },
  // the backhand: a fast arm through the air, the bare hand landing (a slap and a thud)
  twBack() {
    const t = 0.16 * vary(0.08);
    swish({ dur: 0.22, f0: 240, fp: 1100, f1: 300, q: 1, vol: 0.42, pan: 0.7, peak: 0.6 });
    thump({ t, f0: 140, f1: 48, dur: 0.22, vol: 0.5 });
    burst({ t, dur: 0.12, f: 900, f1: 180, type: 'lowpass', vol: 0.32 });
    burst({ t, dur: 0.025, f: 1700 * vary(0.1), q: 1.2, vol: 0.26 });   // skin
    buckles(t + 0.02, 2, 0.012);
  },
  // Hale's snarl: a big man growling through his teeth, short
  twSnarl() {
    throat({ f0: 96, f1: 80, dur: 0.4, vol: 0.06, form: [520, 1150, 2500], q: 4, grit: 34, depth: 0.4, breath: 0.6, a: 0.04, rel: 0.5, sub: 0.25 });
    nz({ dur: 0.38, env: x => arch(x, 0.6), vol: 0.06, chain: [['bandpass', 2700, 2]] });   // the teeth
  },
  // Hale's roar on a big tell: a big man's open-throated shout (not a beast's), about 0.6 s
  twRoar() {
    throat({ f0: 112, fp: 150, tp: 0.28, f1: 108, dur: 0.62, vol: 0.07, form: [720, 1180, 2500], q: 4.5, grit: 48, depth: 0.22, breath: 0.35, a: 0.06, rel: 0.55, sub: 0.3 });
    throat({ f0: 56, fp: 74, tp: 0.3, f1: 52, dur: 0.6, vol: 0.02, form: [380, 820], q: 3, grit: 30, depth: 0.4, breath: 0.2, a: 0.08, rel: 0.5 });   // his chest
    nz({ dur: 0.65, env: x => Math.min(1, x * 12) * Math.pow(1 - x, 1.2), vol: 0.08, bands: [[1300, 2, 1], [2900, 3, 0.6]] });   // the rasp of breath
    buckles(0.05, 2, 0.012);
  },

  // ---------------------------------------------------------------- Hollow (no voice)
  // the rope creaking (k 0 slack to 1 drawn tight): tighter, the catches come faster and the rope sings higher
  twRope(k = 0.5) {
    k = cl(+k || 0, 0, 1);
    const d = R(0.35, 0.55) * (1 - k * 0.3), r0 = (22 + k * k * 120) * vary(0.1), p = R(-0.3, 0.3);
    src(creakBuf(d, r0, r0 * R(1.05, 1.4), 0.35 - k * 0.27, x => arch(x, 0.6), 0.08), { vol: 0.32 + k * 0.08, pan: p, bands: [[(360 + k * 650) * vary(0.08), 5, 1], [(950 + k * 1400) * vary(0.08), 6, 0.5], [2700 + k * 1300, 4, 0.18]] });
    src(gritBuf(d, 300, 0.002, x => arch(x)), { vol: 0.05, pan: p, chain: [['highpass', 2600, 0.7]] });   // fibres
  },
  // one swing of a loop: the hook going round, a whup and its small whistle
  twLoop() {
    const p = R(0.4, 0.8);
    swish({ dur: 0.26, f0: 280, fp: 1400, f1: 380, q: 1.5, vol: 0.3, pan: p, peak: 0.55 });
    swish({ dur: 0.24, f0: 900, fp: 2100, f1: 1000, q: 7, vol: 0.06, pan: p, peak: 0.55 });
    src(creakBuf(0.08, 60, 50, 0.3), { vol: 0.06, bands: [[700, 5]] });
  },
  // the throw: the hook hissing away and the rope running out through his hand
  twThrow() {
    swish({ dur: 0.34, f0: 1400, fp: 5000, f1: 2400, q: 1.2, vol: 0.3, pan: 0.7, peak: 0.28 });
    src(gritBuf(0.62, 1700, 0.0022, x => Math.min(1, x * 14) * Math.pow(1 - x, 1.1), 450), { t: 0.04, vol: 0.28, chain: [['highpass', 500, 0.7]], bands: [[1700, 1.2, 1, 1000], [3400, 2, 0.4, 2400]] });
    src(creakBuf(0.55, 150, 55, 0.4, x => Math.min(1, x * 10) * Math.pow(1 - x, 1.3)), { t: 0.05, vol: 0.14, bands: [[850, 5, 1, 600]] });   // the rope buzzing over the ring
  },
  // the hook biting stone (or a wall): the strike, chips, and the rope slapping after it
  twHookStone() {
    burst({ dur: 0.012, f: 5000, type: 'highpass', vol: 0.42 });
    hookRing(0, 0.05);
    thump({ f0: 300, f1: 110, dur: 0.06, vol: 0.24 });
    src(gritBuf(0.15, 1400, 0.002, x => 1 - x), { vol: 0.26, chain: [['bandpass', 2600, 0.9]] });
    debris(4, 0.03, 0.25, 1500, 3200, 0.04);
    burst({ t: 0.12 * vary(0.15), dur: 0.08, f: 650, q: 1.2, vol: 0.12 });
  },
  // the hook into Hale's harness: a clang on the harness iron, into leather, and Hale's grunt
  twHookHale() {
    burst({ dur: 0.02, f: 5200, type: 'highpass', vol: 0.36 });
    ring({ f: 640 * vary(0.05), dur: 0.9, vol: 0.07, parts: [1, 2.41, 3.87, 5.95] });
    hookRing(0.002, 0.03, 0.3);
    thump({ f0: 150, f1: 58, dur: 0.15, vol: 0.32 });
    burst({ dur: 0.1, f: 800, f1: 200, type: 'lowpass', vol: 0.2 });
    throat({ t: 0.07, f0: 122, f1: 86, dur: 0.24, vol: 0.05, form: [560, 1050, 2300], q: 4, grit: 28, depth: 0.3, breath: 0.65, a: 0.015, rel: 0.3, sub: 0.2 });
  },
  // the lash: the rope cracking like a whip
  twLash() { whip({ k: 1, m: vary(0.06), pan: R(0.4, 0.7) }); },
  // the knot: three dry rasps, then a squeak as it cinches (about 2 s)
  twKnot() {
    const ts = [0, 0.5 * vary(0.06), 1 * vary(0.05)];
    ts.forEach((t, i) => rasp(t, 0.32 * vary(0.1), 0.3, 1900 + i * 180));
    const ts2 = 1.45 * vary(0.03), d = 0.4 * vary(0.08);
    src(creakBuf(d, 170, 430, 0.05, x => Math.pow(Math.sin(Math.PI * Math.min(1, x * 1.05)), 0.5)), { t: ts2, vol: 0.3, bands: [[1450 * vary(0.06), 9, 1, 1750], [2900, 8, 0.35, 3400]] });
    burst({ t: ts2 + d, dur: 0.05, f: 700, q: 1.8, vol: 0.12 });   // drawn shut
    src(creakBuf(0.1, 40, 30, 0.3), { t: ts2 + d, vol: 0.08, bands: [[520, 5]] });
  },
  // the coat: two or three heavy flaps of tarred cloth
  twCoat() {
    const n = 2 + (Math.random() < 0.4 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const t = i * R(0.08, 0.12), g = 1 - i * 0.3;
      nz({ t, dur: 0.13, env: x => Math.min(1, x * 8) * Math.pow(1 - x, 2), vol: 0.32 * g, chain: [['lowpass', 800 * vary(0.15), 0.8, 260]] });
      burst({ t: t + 0.07, dur: 0.02, f: 1500 * vary(0.15), q: 1, vol: 0.1 * g });   // the hem snapping
    }
  },
  // the grit: a scrape for a handful, then thrown (a hiss of sand and bits landing)
  twGrit() {
    src(gritBuf(0.22, 900, 0.003, x => Math.pow(x, 0.6)), { vol: 0.28, chain: [['bandpass', 1100, 0.8]] });
    nz({ dur: 0.22, env: x => arch(x), vol: 0.07, chain: [['lowpass', 500, 0.8]] });
    swish({ t: 0.2, dur: 0.24, f0: 700, fp: 2800, f1: 1400, q: 0.9, vol: 0.24, pan: 0.6 });
    src(gritBuf(0.5, 2800, 0.0012, x => Math.min(1, x * 8) * Math.pow(1 - x, 1.4), 400), { t: 0.22, vol: 0.2, chain: [['highpass', 2800, 0.7]] });
    debris(9, 0.36, 0.4, 2400, 5200, 0.03);
  },
  // a handful of iron tacks scattering on stone: each lands and bounces a time or two
  twTacks() {
    burst({ dur: 0.05, f: 2800, q: 1, vol: 0.08 });
    const n = 14 + Math.floor(Math.random() * 8);
    for (let i = 0; i < n; i++) {
      let t = 0.08 + Math.pow(Math.random(), 1.5) * 0.3, gap = R(0.05, 0.12), v = R(0.012, 0.028), b = 1 + Math.floor(Math.random() * 3);
      const f = R(3000, 6200), p = R(-0.6, 0.6);
      for (let j = 0; j < b; j++) {
        ring({ t, f: f * vary(0.02), dur: R(0.03, 0.07), vol: v, parts: [1, 1.63, 2.71] });
        burst({ t, dur: 0.004, f: 6000, type: 'highpass', vol: v * 3 });
        t += gap; gap *= 0.55; v *= 0.5;
      }
      if (p > 0.5) burst({ t: t + 0.02, dur: 0.05, f: 2600, q: 2, vol: 0.02 });   // (one skitters on)
    }
  },
  // a small knife flicked from the sleeve: a short draw, a fast flick and a glint
  twKnife() {
    burst({ dur: 0.05, f: 4800, q: 4, vol: 0.06 });
    swish({ t: 0.03, dur: 0.12, f0: 2000, fp: 6500, f1: 3500, q: 2, vol: 0.28, pan: 0.8, peak: 0.4 });
    ring({ t: 0.05, f: 3300 * vary(0.04), dur: 0.55, vol: 0.04, parts: [1, 2.01, 2.93] });
  },
  // his warning: a rope crack, sharper than the lash, slapping back off the yard
  twCrack() {
    const tc = whip({ k: 1.15, m: 1.25 * vary(0.05), swing: 0.1, pan: R(0.3, 0.6) });
    src(crackBuf(0.0006), { t: tc + 0.11 * vary(0.1), vol: 0.12, chain: [['highpass', 900, 0.7]] });
    burst({ t: tc + 0.11, dur: 0.03, f: 1800, q: 1, vol: 0.05 });
  },

  // ---------------------------------------------------------------- together
  // the rope seating in the iron ring: a clack
  twClack() {
    burst({ dur: 0.01, f: 3200, q: 2, vol: 0.4 });
    ring({ f: 880 * vary(0.05), dur: 0.22, vol: 0.05, parts: [1, 2.6, 4.4] });
    thump({ f0: 420, f1: 180, dur: 0.04, vol: 0.2 });
    burst({ dur: 0.06, f: 700, q: 2, vol: 0.12 });
    src(creakBuf(0.07, 50, 40, 0.3), { t: 0.02, vol: 0.06, bands: [[700, 5]] });
  },
  // the rope going tight: a low twang like a bass string (the cue for every joint move)
  twTwang() {
    const f = 58 * vary(0.04);
    burst({ dur: 0.025, f: 1300, q: 1.2, vol: 0.24 });   // the fibres snapping straight
    src(ksBuf(f, 1.3, 0.32, 3), { vol: 0.5, rate: 0.88, rate1: 1, chain: [['lowpass', 1400, 0.7]] });
    src(ksBuf(f * 2.005, 0.8, 0.18, 4), { vol: 0.12, rate: 0.9, rate1: 1, chain: [['lowpass', 2200, 0.7]] });
    osc({ f: f * 0.9, f1: f, dur: 0.5, vol: 0.12, a: 0.005 });
    thump({ f0: 150, f1: 55, dur: 0.12, vol: 0.2 });
    src(creakBuf(0.3, 160, 130, 0.08, x => Math.pow(1 - x, 2)), { t: 0.02, vol: 0.06, bands: [[1100, 7]] });
  },
  // the clothesline: the taut rope swept low across the yard, a hum about a second long
  twHum() {
    const ac = K.ctx(); if (!ac) return;
    const d = 1.05 * vary(0.05), f = 92 * vary(0.05), sd = Math.random() < 0.5 ? 1 : -1;
    osc({ type: 'sawtooth', f: f * 0.92, fp: f * 1.06, tp: 0.5, f1: f * 0.9, dur: d, vol: 0.05, a: d * 0.45, lp: 520, vib: 0.012, vr: 7, pan: 0 });
    osc({ f: f * 2, fp: f * 2.12, tp: 0.5, f1: f * 1.8, dur: d, vol: 0.03, a: d * 0.45, trem: 11 });
    nz({ dur: d, env: x => arch(x, 1.5), vol: 0.22, chain: [['bandpass', 260, 2, 420]], pan: -0.6 * sd });
    nz({ dur: d, env: x => arch(x, 2), vol: 0.06, chain: [['bandpass', 1400, 4, 1900]], pan: 0.6 * sd });
  },
  // Stripes: one of four rope cracks (i 0..3), rising each time
  twStripe(i = 0) {
    i = cl(i | 0, 0, 3);
    const m = (1 + i * 0.2) * vary(0.03), tc = whip({ k: 0.9 + i * 0.07, m, swing: 0.13, pan: [0.5, -0.5, 0.6, -0.6][i] });
    osc({ t: tc, type: 'triangle', f: 330 * m, f1: 190 * m, dur: 0.12, vol: 0.06, a: 0.003 });   // the rope's note
  },
  // the Sentence: one of three heavy steps
  twSentenceStep() {
    thump({ f0: 78 * vary(0.06), f1: 28, dur: 0.55, vol: 0.62 });
    burst({ dur: 0.45, f: 700, f1: 60, type: 'lowpass', vol: 0.36 });
    burst({ dur: 0.03, f: 3000, type: 'highpass', vol: 0.12 });
    debris(6, 0.04, 0.35, 800, 2200, 0.05);
    buckles(0.04, 3, 0.02);
    thump({ t: 0.15 * vary(0.08), f0: 70, f1: 34, dur: 0.3, vol: 0.12 });   // (back off the yard's wall)
  },
  // the stone splitting open into a trench: a crack, the split running, a rumble and a grind (about 0.8 s)
  twTrench() {
    burst({ dur: 0.03, f: 3800, type: 'highpass', vol: 0.36 });
    thump({ f0: 92, f1: 26, dur: 0.7, vol: 0.55 });
    src(gritBuf(0.78, 1500, 0.004, x => Math.min(1, x * 20) * Math.pow(1 - x, 0.9), 350), { vol: 0.34, chain: [['bandpass', 1500 * vary(0.1), 0.7, 700]] });
    nz({ dur: 0.85, env: x => Math.min(1, x * 10) * Math.pow(1 - x, 1.2), vol: 0.34, chain: [['lowpass', 230, 0.8, 80]] });
    grind(0.05, 0.7, 42, 16, 0.32, x => Math.min(1, x * 6) * Math.pow(1 - x, 0.8));
    debris(10, 0.12, 0.65, 500, 1600, 0.06);
  },
  // the trenches grinding shut, and meeting
  twTrenchShut() {
    const d = 0.75 * vary(0.06);
    grind(0, d, 16, 46, 0.32, x => Math.pow(x, 0.7));
    nz({ dur: d, env: x => Math.pow(x, 0.9), vol: 0.24, chain: [['lowpass', 140, 0.8, 260]] });
    src(gritBuf(d, 300, 0.004, x => x, 1100), { vol: 0.2, chain: [['bandpass', 1300, 0.8]] });
    thump({ t: d, f0: 100, f1: 30, dur: 0.4, vol: 0.5 });
    burst({ t: d, dur: 0.3, f: 800, f1: 80, type: 'lowpass', vol: 0.3 });
    debris(6, d, 0.25, 800, 2000, 0.05);
  },
  // a big body hitting the floor: down, a small bounce, buckles and dust
  twFall() {
    thump({ f0: 85 * vary(0.06), f1: 28, dur: 0.5, vol: 0.62 });
    burst({ dur: 0.4, f: 900, f1: 70, type: 'lowpass', vol: 0.4 });
    burst({ dur: 0.03, f: 2000, q: 1, vol: 0.2 });
    const b = 0.13 * vary(0.1);
    thump({ t: b, f0: 110, f1: 40, dur: 0.2, vol: 0.26 });
    burst({ t: b, dur: 0.12, f: 600, f1: 140, type: 'lowpass', vol: 0.15 });
    buckles(0.02, 3, 0.018);
    nz({ t: 0.03, dur: 0.6, env: x => Math.min(1, x * 10) * Math.pow(1 - x, 2), vol: 0.06, chain: [['highpass', 1500, 0.7]] });
    debris(5, 0.05, 0.4, 900, 2200, 0.04);
  },

  // ---------------------------------------------------------------- hits
  // on Hale: a thud into hide and leather
  twHitHale() {
    thump({ f0: 135 * vary(0.1), f1: 55, dur: 0.14, vol: 0.36 });
    burst({ dur: 0.07, f: 650 * vary(0.1), f1: 220, q: 1.2, vol: 0.3 });
    burst({ dur: 0.015, f: 1800, q: 1.5, vol: 0.12 });
    src(creakBuf(0.09, 40, 28, 0.4), { t: 0.02, vol: 0.06, bands: [[500, 4, 1], [1200, 5, 0.4]] });
    if (Math.random() < 0.4) buckles(0.02, 1, 0.012);
  },
  // on Hollow: dry, a puff of dust and torn fibre
  twHitHollow() {
    burst({ dur: 0.03, f: 1500 * vary(0.12), q: 0.9, vol: 0.3 });
    thump({ f0: 220, f1: 90, dur: 0.06, vol: 0.16 });
    nz({ t: 0.01, dur: 0.32, env: x => Math.min(1, x * 20) * Math.pow(1 - x, 2), vol: 0.1, chain: [['bandpass', 1800, 0.6, 900]] });
    src(gritBuf(0.12, 900, 0.0015, x => 1 - x), { vol: 0.14, chain: [['highpass', 3200, 0.7]] });
  },
});
})();

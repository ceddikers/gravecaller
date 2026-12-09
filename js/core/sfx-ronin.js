'use strict';
// The Ronin General (docs/plan/19): his blade is a thin, dry steel hiss with a short ring, never a big clang; his ink
// is wet: a brush dragged over paper, splashes and drips. Seals are a wooden stamp with a taiko under it. The spirits
// each have a cry made from air and the temple's bell (rin), not an animal recording. Quiet things matter here: the
// hush before the duel and the dry crackle as the ink dries in his death are as loud as he gets.
// Made the way core/sfx-new.js makes sounds, with the music's own drum, gong and bell samples (core/sfx-samples.js)
// under them; never wc3-library. Loaded after both. The hooks at the bottom sound only for the fight's own body.
(() => {
const K = Sfx.kit, { tone, noise, swish, ring, burst, thump, scrape, vary } = K;
const R = (a, b) => a + Math.random() * (b - a);
const smp = (i, o) => { if (K.smp) K.smp(i, o); };

function air({ t = 0, dur = 0.5, f = 600, f1, q = 0.8, type = 'bandpass', vol = 0.2, env = x => Math.sin(Math.PI * x) } = {}) {
  const ac = K.ctx(); if (!ac) return;
  const T = ac.currentTime + t, s = ac.createBufferSource(); s.buffer = K.noise_(); s.loop = true; s.playbackRate.value = vary(0.1);
  const b = ac.createBiquadFilter(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, T); if (f1) b.frequency.exponentialRampToValueAtTime(f1, T + dur);
  const g = ac.createGain(), c = new Float32Array(48);
  for (let i = 0; i < 48; i++) c[i] = Math.max(0, env(i / 47)) * vol;
  g.gain.setValueCurveAtTime(c, T, dur);
  s.connect(b); b.connect(g); K.send(g); s.start(T, Math.random() * 0.5); s.stop(T + dur + 0.05);
}
function hum({ t = 0, f = 110, f1, dur = 1, vol = 0.05, a = 0.2, type = 'sine' } = {}) {
  const ac = K.ctx(); if (!ac) return;
  const T = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, T); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1 || f), T + dur);
  g.gain.setValueAtTime(0.0001, T); g.gain.exponentialRampToValueAtTime(vol, T + a); g.gain.exponentialRampToValueAtTime(0.0001, T + dur);
  o.connect(g); K.send(g); o.start(T); o.stop(T + dur + 0.05);
}
// a brush dragged over paper: rough, papery noise that rises and falls with the stroke
const brush = (t = 0, dur = 0.3, vol = 0.12) => air({ t, dur, f: R(1600, 2400), f1: R(900, 1400), q: 0.7, vol, env: x => Math.sin(Math.PI * Math.pow(x, 0.7)) * (0.7 + 0.3 * Math.sin(x * 90)) });
// a wet drop or splash
const drip = (t = 0, vol = 0.05) => { const f = R(600, 1100); tone(f, f * 1.8, 0.05, 'sine', vol, t); noise(0.04, 400, 250, vol * 0.5, 2, 'lowpass', t); };
// the stamp: a wooden knock and a taiko under it
const stamp = (t = 0, big = 1) => { thump({ t, f0: 180, f1: 70, dur: 0.18 * big, vol: 0.45 * big }); burst({ t, dur: 0.03, f: 1400, q: 2, vol: 0.25 * big }); smp('taiko', { t, vol: 0.35 * big, lp: 2400 }); };
// his steel: thin and dry, a short ring at the end
const steel = (t = 0, k = 1) => { swish({ t, dur: 0.2 * k, f0: 900, fp: 4200, f1: 1200, q: 1.8, vol: 0.4, pan: R(-0.4, 0.4), peak: 0.4 }); ring({ t: t + 0.12 * k, f: R(2400, 3000), dur: 0.5, vol: 0.025, parts: [1, 2.7, 5.1] }); };
// a spirit's cry: air shaped like a voice, with the bell under it
const cry = (f0, f1, dur, vol, q = 6, t = 0) => { air({ t, dur, f: f0, f1, q, vol, env: x => Math.min(1, x * 5) * Math.pow(1 - x, 1.3) }); air({ t, dur: dur * 0.8, f: f0 * 2, f1: f1 * 2, q: q * 1.5, vol: vol * 0.4, env: x => Math.min(1, x * 5) * Math.pow(1 - x, 1.6) }); };

Sfx.add({
  // ---------------------------------------------------------------- the blade
  rnCut() { steel(0, 1); thump({ t: 0.12, f0: 140, f1: 50, dur: 0.12, vol: 0.2 }); },
  rnCutBig() { steel(0, 1.4); thump({ t: 0.16, f0: 90, f1: 34, dur: 0.4, vol: 0.4 }); smp('odaiko', { t: 0.16, vol: 0.3, lp: 1800 }); },
  rnDraw() { scrape({ dur: 0.12, f0: 3200, f1: 5200, vol: 0.06 }); steel(0.1, 1.6); smp('rin', { t: 0.3, vol: 0.18 }); hum({ t: 0.3, f: 62, f1: 50, dur: 2.4, vol: 0.06, a: 0.05 }); },
  rnParry() { burst({ dur: 0.02, f: 5200, q: 3, vol: 0.3 }); ring({ f: R(1800, 2200), dur: 0.9, vol: 0.06, parts: [1, 2.76, 5.4] }); smp('rin', { vol: 0.12, st: 5 }); },
  rnClack() { burst({ dur: 0.015, f: 2600, q: 3, vol: 0.35 }); thump({ f0: 300, f1: 160, dur: 0.06, vol: 0.2 }); smp('gmwood', { vol: 0.3 }); },
  rnPlant() { burst({ dur: 0.03, f: 1800, q: 1.5, vol: 0.35 }); thump({ f0: 120, f1: 40, dur: 0.4, vol: 0.5 }); ring({ t: 0.02, f: 820, dur: 1.6, vol: 0.05, parts: [1, 2.3, 4.1] }); },
  rnFlick() { brush(0, 0.12, 0.1); for (let i = 0; i < 4; i++) drip(0.06 + i * 0.05 * vary(0.3), 0.04); },
  rnDull() { thump({ f0: 160, f1: 90, dur: 0.1, vol: 0.25 }); noise(0.06, 500, 300, 0.05, 1, 'lowpass'); },
  // ---------------------------------------------------------------- ink
  rnStroke() { brush(0, R(0.25, 0.4), 0.13); },
  rnBrush() { brush(0, R(0.12, 0.2), 0.07); },
  rnSplash() { air({ dur: 0.3, f: 900, f1: 300, q: 0.8, vol: 0.18, env: x => x < 0.08 ? x / 0.08 : Math.pow(1 - x, 2) }); for (let i = 0; i < 6; i++) drip(Math.random() * 0.4, 0.04); },
  rnDrip() { drip(0, 0.05); },
  rnSink() { air({ dur: 0.7, f: 700, f1: 120, type: 'lowpass', vol: 0.3 }); for (let i = 0; i < 4; i++) drip(0.1 + i * 0.1, 0.04); hum({ f: 70, f1: 45, dur: 0.8, vol: 0.06 }); },
  rnRise() { air({ dur: 0.6, f: 150, f1: 700, type: 'lowpass', vol: 0.3 }); for (let i = 0; i < 5; i++) drip(0.2 + Math.random() * 0.4, 0.04); },
  rnDry() { for (let i = 0; i < 26; i++) burst({ t: Math.random() * 2.6, dur: 0.008, f: R(3000, 7000), q: 4, vol: R(0.02, 0.05) }); air({ dur: 2.8, f: 4000, f1: 2000, q: 0.8, vol: 0.03 }); },
  // ---------------------------------------------------------------- seals, the scroll, the binding
  rnSeal() { stamp(0, 1); },
  rnTaiko() { smp('odaiko', { vol: 0.6 }); smp('taiko', { t: 0.02, vol: 0.4 }); thump({ f0: 70, f1: 30, dur: 0.6, vol: 0.4 }); },
  rnTear() { air({ dur: 0.5, f: 2200, f1: 900, q: 1.2, vol: 0.18, env: x => Math.sin(Math.PI * x) * (0.5 + 0.5 * Math.sin(x * 120)) }); for (let i = 0; i < 6; i++) burst({ t: Math.random() * 0.45, dur: 0.01, f: R(2000, 4000), q: 3, vol: 0.05 }); },
  rnBind() { for (let i = 0; i < 4; i++) air({ t: i * 0.12, dur: 0.18, f: R(1200, 2000), q: 1.4, vol: 0.06 }); },
  rnUnbind() { for (let i = 0; i < 9; i++) air({ t: i * 0.09 * vary(0.2), dur: 0.14, f: R(1400, 2600), q: 1.4, vol: 0.05 }); hum({ f: 55, f1: 82, dur: 1.4, vol: 0.05, a: 0.6 }); },
  rnCord() { burst({ dur: 0.02, f: 900, q: 2, vol: 0.2 }); thump({ f0: 200, f1: 120, dur: 0.08, vol: 0.15 }); air({ t: 0.01, dur: 0.12, f: 1200, q: 2, vol: 0.06 }); },
  rnSnap() { burst({ dur: 0.02, f: 2400, q: 2, vol: 0.4 }); air({ t: 0.01, dur: 0.4, f: 1800, f1: 500, q: 1.5, vol: 0.14, env: x => Math.pow(1 - x, 2) }); smp('shime', { vol: 0.3 }); },
  rnCreak() { for (let i = 0; i < 4; i++) tone(R(90, 130), R(70, 100), 0.25, 'sawtooth', 0.02, i * 0.2); noise(0.8, 300, 200, 0.04, 2, 'lowpass'); },
  rnCrash() { stamp(0, 1.6); smp('gong', { t: 0.02, vol: 0.4, lp: 1600 }); air({ dur: 1.2, f: 500, f1: 60, type: 'lowpass', vol: 0.5, env: x => x < 0.04 ? x / 0.04 : Math.pow(1 - x, 1.5) }); },
  // ---------------------------------------------------------------- the stances and their spirits
  rnStance() { smp('rin', { vol: 0.22 }); brush(0.05, 0.4, 0.08); },
  rnTiger() { cry(260, 120, 1.1, 0.22, 4); thump({ f0: 80, f1: 40, dur: 0.6, vol: 0.25 }); smp('taiko', { t: 0.1, vol: 0.25, lp: 1600 }); },
  rnCrane() { cry(1900, 2600, 0.5, 0.08, 9); cry(2400, 1800, 0.6, 0.06, 9, 0.35); smp('rin', { t: 0.05, vol: 0.12, st: 7 }); },
  rnSerpent() { air({ dur: 1.0, f: 4800, f1: 3600, q: 2, vol: 0.1, env: x => Math.min(1, x * 3) * (1 - x) }); hum({ f: 58, f1: 46, dur: 1.2, vol: 0.06 }); },
  rnDragon() { cry(180, 90, 1.8, 0.24, 3); smp('gong', { vol: 0.45 }); smp('odaiko', { t: 0.05, vol: 0.4 }); },
  rnSurge() { air({ dur: 2.2, f: 120, f1: 1400, type: 'lowpass', vol: 0.35, env: x => Math.pow(x, 1.5) * (x < 0.95 ? 1 : (1 - x) * 20) }); hum({ f: 41, f1: 82, dur: 2.2, vol: 0.08, a: 1.2 }); },
  rnRing() { smp('gong', { vol: 0.55 }); smp('rin', { t: 0.02, vol: 0.25 }); thump({ f0: 60, f1: 28, dur: 1.0, vol: 0.45 }); air({ dur: 1.4, f: 600, f1: 80, type: 'lowpass', vol: 0.4, env: x => x < 0.03 ? x / 0.03 : Math.pow(1 - x, 1.5) }); },
  // ---------------------------------------------------------------- the scenes
  rnHush() { smp('rin', { vol: 0.1, st: -5 }); air({ dur: 1.2, f: 3000, f1: 1200, q: 0.6, vol: 0.03 }); },
  rnKneel() { thump({ f0: 110, f1: 50, dur: 0.25, vol: 0.3 }); noise(0.15, 500, 300, 0.06, 1, 'lowpass'); },
  rnCrack() { for (let i = 0; i < 3; i++) burst({ t: i * 0.18 * vary(0.2), dur: 0.015, f: R(3000, 5200), q: 4, vol: 0.22 }); ring({ t: 0.4, f: 2100, f1: 1800, dur: 1.2, vol: 0.04, parts: [1, 2.76], bend: 0.995 }); },
});

// ---------------------------------------------------------------- what plays when (only the fight's own body)
const live = fx => typeof G !== 'undefined' && G.boss && G.boss.type === 'ronin' && G.boss.body && G.boss.body.fx === fx;
const gap = {}, once = (k, s, v) => { const now = performance.now(); if (now - (gap[k] || 0) < s * 1000) return; gap[k] = now; Sfx.play(k, v); };
const BIG = /^(plant|grind|well|eight8|scroll|stride|tiger|coil|mechFail|duel|poem)/;
window.addEventListener('load', () => {
  if (typeof RnFx === 'undefined') return;
  const P = RnFx.prototype;
  const wrap = (n, fn) => { const f = P[n]; P[n] = function (...a) { if (live(this)) try { fn.apply(this, a); } catch (e) {} return f.apply(this, a); }; };
  // a warning that will hit: the brush that paints it
  wrap('warn', (s, dur, o = {}) => { if (o.blow !== false) once('rnBrush', 0.12); });
  wrap('stroke', () => once('rnStroke', 0.16));
  wrap('wash', (x, y, r) => { if (r > 60) once('rnSplash', 0.3); });
  wrap('beast', o => { const k = (o && o.kind) || 'tiger'; once(k === 'crane' ? 'rnCrane' : k === 'serpent' ? 'rnSerpent' : k === 'dragon' ? 'rnDragon' : 'rnTiger', 0.6); });
  // a warning filling: the cut itself
  const step = P.step;
  P.step = function (dt) {
    if (!live(this)) return step.call(this, dt);
    const ripe = this.marks.filter(k => k.blow && !k.done && k.t + dt >= k.dur);
    const r = step.call(this, dt);
    for (const k of ripe) once(BIG.test(k.blow) ? 'rnCutBig' : 'rnCut', 0.07);
    return r;
  };
});
})();

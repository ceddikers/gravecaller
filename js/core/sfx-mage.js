'use strict';
// The Archmage (docs/plan/18 section 8): staff blows are deep wooden cracks with a stone ring; spells are a scratching pen,
// then a glassy chime as they land; ice cracks and rings; pages flutter; the prison is muffled, with ink dripping. Act 2
// is cracking bone and wet tearing, a grinding blade and shard chimes. His voice: a low murmured reading, then a roar.
// Made the way core/sfx-new.js makes sounds, a little different every play. Loaded after it. The hooks that play these
// from his effects are at the bottom: they only sound for the fight's own body, never the viewer's.
(() => {
const K = Sfx.kit, { tone, noise, swish, ring, burst, thump, scrape, vary } = K;
const R = (a, b) => a + Math.random() * (b - a);
if (typeof SOUND_KIND_OF !== 'undefined') for (const n of ['mgMurmur', 'mgRoar', 'mgGroan']) SOUND_KIND_OF[n] = 'voice';

function hum({ t = 0, f = 110, f1, dur = 1, vol = 0.05, a = 0.2, type = 'sine', lp } = {}) {
  const ac = K.ctx(); if (!ac) return;
  const T = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, T); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1 || f), T + dur);
  g.gain.setValueAtTime(0.0001, T); g.gain.exponentialRampToValueAtTime(vol, T + a); g.gain.exponentialRampToValueAtTime(0.0001, T + dur);
  let n = o; if (lp) { const b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = lp; n.connect(b); n = b; }
  n.connect(g); K.send(g); o.start(T); o.stop(T + dur + 0.05);
}
function air({ t = 0, dur = 0.5, f = 600, f1, q = 0.8, type = 'bandpass', vol = 0.2, env = x => Math.sin(Math.PI * x) } = {}) {
  const ac = K.ctx(); if (!ac) return;
  const T = ac.currentTime + t, s = ac.createBufferSource(); s.buffer = K.noise_(); s.loop = true; s.playbackRate.value = vary(0.1);
  const b = ac.createBiquadFilter(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, T); if (f1) b.frequency.exponentialRampToValueAtTime(f1, T + dur);
  const g = ac.createGain(), c = new Float32Array(48);
  for (let i = 0; i < 48; i++) c[i] = Math.max(0, env(i / 47)) * vol;
  g.gain.setValueCurveAtTime(c, T, dur);
  s.connect(b); b.connect(g); K.send(g); s.start(T, Math.random() * 0.5); s.stop(T + dur + 0.05);
}
// glass: a bright ring with its overtones, short
const glass = (t = 0, f = 2400, vol = 0.04, dur = 0.8) => ring({ t, f: f * vary(0.05), dur, vol, parts: [1, 2.76, 5.4, 8.9], bend: 0.999 });
// wood: a dry crack with a hollow knock under it
const wood = (t = 0, big = 1) => { burst({ t, dur: 0.02, f: 2200, q: 2, vol: 0.4 * big }); thump({ t, f0: 210 * vary(0.08), f1: 90, dur: 0.16 * big, vol: 0.4 * big }); burst({ t: t + 0.01, dur: 0.09, f: 650, q: 3, vol: 0.18 * big }); };
// a man's throat (the voice kit if it's there)
const voice = (f0, f1, dur, vol, grit, t = 0) => { if (typeof K.voice === 'function') K.voice(f0, f1, dur, vol, grit, t); else tone(f0, f1, dur, 'sawtooth', vol * 0.4, t); };

const shards = t0 => { for (let i = 0; i < 7; i++) { const t = t0 + i * 0.03 + Math.random() * 0.03; burst({ t, dur: 0.015, f: R(4200, 9000), q: 4, vol: 0.1 }); glass(t, R(2800, 5600), 0.014, 0.35); } thump({ t: t0, f0: 140, f1: 50, dur: 0.18, vol: 0.18 }); };
const pages = () => { for (let i = 0; i < 8; i++) air({ t: i * 0.04 + Math.random() * 0.03, dur: 0.06, f: R(1800, 3600), q: 1.5, vol: 0.05 }); };

Sfx.add({
  // ---------------------------------------------------------------- the staff
  mgStaff() { swish({ dur: 0.3, f0: 260, fp: 900, f1: 240, q: 1, vol: 0.5, pan: 0.6, peak: 0.6 }); wood(0.22, 1.1); ring({ t: 0.24, f: 330 * vary(0.05), dur: 1.0, vol: 0.05, parts: [1, 2.3, 3.9] }); },
  mgSlam() { thump({ f0: 110, f1: 32, dur: 0.6, vol: 0.6 }); burst({ dur: 0.5, f: 900, f1: 80, type: 'lowpass', vol: 0.4 }); wood(0, 1.4); ring({ t: 0.02, f: 220 * vary(0.05), dur: 1.6, vol: 0.07, parts: [1, 2.1, 3.5, 5.2] }); for (let i = 0; i < 8; i++) burst({ t: 0.06 + Math.random() * 0.5, dur: 0.02, f: R(900, 2600), q: 3, vol: 0.06 }); },
  // ---------------------------------------------------------------- writing and casting
  mgPen() { for (let i = 0; i < 5; i++) scrape({ t: i * 0.06 * vary(0.3), dur: 0.05 * vary(0.3), f0: R(2600, 3400), f1: R(4200, 5600), vol: 0.035 }); },
  mgLand() { glass(0, R(1800, 2600), 0.05, 0.9); burst({ dur: 0.02, f: 6400, type: 'highpass', vol: 0.18 }); thump({ f0: 150, f1: 60, dur: 0.14, vol: 0.22 }); },
  mgChime() { for (let i = 0; i < 3; i++) glass(i * 0.07, [1568, 2093, 2637][i] * vary(0.02), 0.035, 1.6); hum({ f: 82, dur: 1.2, vol: 0.06, a: 0.05 }); },
  mgPages() { pages(); },
  mgBeam() { hum({ f: 880, f1: 660, dur: 1.0, vol: 0.03, a: 0.05, type: 'triangle' }); air({ dur: 1.0, f: 2600, f1: 1200, q: 1.2, vol: 0.12, env: x => Math.min(1, x * 8) * (1 - x) }); },
  mgWhoomp() { air({ dur: 0.7, f: 260, f1: 70, type: 'lowpass', vol: 0.5, env: x => x < 0.1 ? x / 0.1 : Math.pow(1 - x, 1.8) }); thump({ f0: 80, f1: 30, dur: 0.5, vol: 0.4 }); },
  // ---------------------------------------------------------------- ice
  mgIce() { burst({ dur: 0.02, f: R(3000, 5200), q: 4, vol: 0.14 }); glass(0.01, R(2600, 4200), 0.018, 0.4); thump({ f0: 200, f1: 90, dur: 0.06, vol: 0.08 }); },
  mgShatter() { shards(0); },
  mgFreeze() { air({ dur: 1.4, f: 5000, f1: 1600, q: 1.3, vol: 0.09, env: x => Math.min(1, x * 3) * (1 - x * 0.7) }); for (let i = 0; i < 10; i++) burst({ t: Math.random() * 1.2, dur: 0.01, f: R(5000, 9000), q: 5, vol: 0.05 }); },
  mgBlast() { thump({ f0: 70, f1: 24, dur: 1.2, vol: 0.7 }); air({ dur: 1.8, f: 500, f1: 60, type: 'lowpass', vol: 0.6, env: x => x < 0.04 ? x / 0.04 : Math.pow(1 - x, 1.4) }); shards(0); shards(0.16); },
  // ---------------------------------------------------------------- act 2: bone, flesh, the blade, the crown
  mgBone() { for (let i = 0; i < 3; i++) burst({ t: i * 0.04 * vary(0.3), dur: 0.02, f: R(1200, 2400), q: 3, vol: 0.22 }); thump({ f0: 120, f1: 45, dur: 0.2, vol: 0.35 }); air({ t: 0.03, dur: 0.22, f: 500, f1: 260, q: 1.6, vol: 0.12 }); },
  mgTear() { air({ dur: 0.45, f: 700, f1: 260, q: 2, vol: 0.2, env: x => Math.sin(Math.PI * x) * (0.6 + 0.4 * Math.sin(x * 70)) }); for (let i = 0; i < 6; i++) burst({ t: Math.random() * 0.4, dur: 0.02, f: R(300, 800), q: 2, vol: 0.08 }); },
  mgBlade() { swish({ dur: 0.22, f0: 500, fp: 2600, f1: 600, q: 1.6, vol: 0.55, pan: 0.8, peak: 0.45 }); scrape({ t: 0.05, dur: 0.22, f0: 1500, f1: 900, vol: 0.06 }); thump({ t: 0.18, f0: 110, f1: 40, dur: 0.22, vol: 0.35 }); },
  mgShard() { glass(0, R(3200, 4800), 0.03, 0.6); burst({ dur: 0.012, f: 7000, type: 'highpass', vol: 0.12 }); },
  // ---------------------------------------------------------------- the prison
  mgBind() { pages(); air({ t: 0.1, dur: 0.6, f: 400, f1: 180, type: 'lowpass', vol: 0.3 }); hum({ t: 0.1, f: 70, f1: 50, dur: 1.2, vol: 0.08, a: 0.1, lp: 300 }); },
  mgInk() { const f = R(500, 900); tone(f, f * 1.6, 0.06, 'sine', 0.05); noise(0.05, 300, 200, 0.03, 2, 'lowpass'); },
  mgFree() { for (let i = 0; i < 10; i++) air({ t: i * 0.02, dur: 0.06, f: R(1500, 4000), q: 1.4, vol: 0.06 }); burst({ dur: 0.03, f: 900, q: 1, vol: 0.2 }); },
  // ---------------------------------------------------------------- his voice
  mgMurmur() { for (let i = 0; i < 6; i++) { const f = R(78, 96); voice(f, f * R(0.92, 1.04), R(0.14, 0.24), 0.035, 3, i * 0.22 + Math.random() * 0.06); } },
  mgRoar() { voice(120, 70, 1.4, 0.12, 30); voice(62, 45, 1.5, 0.08, 20, 0.04); air({ dur: 1.5, f: 900, f1: 300, q: 0.9, vol: 0.18, env: x => Math.min(1, x * 6) * Math.pow(1 - x, 1.2) }); },
  mgGroan() { voice(80, 52, 1.8, 0.06, 8); air({ dur: 1.6, f: 400, f1: 200, q: 1, vol: 0.06 }); },
  mgCrack() { for (let i = 0; i < 5; i++) { burst({ t: i * 0.14 * vary(0.2), dur: 0.02, f: R(1400, 3000), q: 3, vol: 0.2 }); thump({ t: i * 0.14, f0: 90, f1: 40, dur: 0.16, vol: 0.22 }); } hum({ f: 41, f1: 36, dur: 2.4, vol: 0.12, a: 0.4 }); },
  mgBooks() { for (let i = 0; i < 18; i++) { const t = Math.random() * 1.6; thump({ t, f0: R(140, 220), f1: 70, dur: 0.08, vol: R(0.08, 0.2) }); air({ t, dur: 0.06, f: R(1500, 3000), vol: 0.04 }); } air({ dur: 1.8, f: 300, f1: 120, type: 'lowpass', vol: 0.3, env: x => Math.min(1, x * 4) * (1 - x) }); },
});

// ---------------------------------------------------------------- what plays when (only the fight's own body)
const live = fx => typeof G !== 'undefined' && G.boss && G.boss.type === 'mage' && G.boss.body && G.boss.body.fx === fx;
const gap = {}, once = (k, s, v) => { const now = performance.now(); if (now - (gap[k] || 0) < s * 1000) return; gap[k] = now; Sfx.play(k, v); };
const STAFF = /^(sweep|four|great|slamHand|blade)/, SLAM = /^(greatSlam|four4|avalanche|comet|leap|stone)$/, FLESH = /^(unfold|drag|savage|s[1-4]|cleave|charge|pin|whirl|pound|fist|breaker|skate|ribs|snap)/;
window.addEventListener('load', () => {
  const P = MgFx.prototype;
  const wrap = (n, fn) => { const f = P[n]; P[n] = function (...a) { if (live(this)) try { fn.apply(this, a); } catch (e) {} return f.apply(this, a); }; };
  wrap('warn', (s, dur, blow, o = {}) => { if (!blow) return; if (o.col === 'grab') once('mgPages', 0.3); else once('mgPen', 0.18); });
  wrap('hurt', blow => { if (!blow) return; once(SLAM.test(blow) ? 'mgSlam' : STAFF.test(blow) ? 'mgStaff' : FLESH.test(blow) ? (G.boss.act > 1 && Math.random() < 0.5 ? 'mgBone' : 'mgBlade') : 'mgLand', 0.08); });
  wrap('spike', function (x, y, o = {}) { const d = o.delay || 0; if (d > 0.02) this.after(d, () => once('mgIce', 0.07)); else once('mgIce', 0.07); });
  wrap('shatter', () => once('mgShatter', 0.12));
  wrap('nova', (x, y, r0, r1) => { if (r1 >= 300) once('mgWhoomp', 0.3); });
  wrap('flash', (p, r) => { if (r >= 500) once('mgChime', 0.4); });
  wrap('fbeam', () => once('mgBeam', 0.4));
  wrap('page', () => once('mgPages', 0.35));
  wrap('shard', () => once('mgShard', 0.1));
  // his voice: a murmur as he begins a spell in act 1, now and then; the roar of the opened pose
  const go = MgBody.prototype.go;
  MgBody.prototype.go = function (id, dir) {
    const r = go.call(this, id, dir);
    if (G.boss && G.boss.body === this) {
      if (id === 'roar3' || id === 'savage2' && Math.random() < 0.5) once('mgRoar', 1.5);
      else if (/1$/.test(id) && !/^(stand|down|getup|walk)/.test(id) && Math.random() < 0.35) once('mgMurmur', 3);
      else if (/^down/.test(id)) once('mgGroan', 2);
    }
    return r;
  };
});
})();

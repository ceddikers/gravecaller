'use strict';
// Recorded samples inside sound effects: the drums, bells and gongs the music plays on (music/samples, VSCO 2 CE and
// Fluid R3 GM, free to ship: see CREDITS.txt) give the made sounds a real body, so they cut through a busy fight.
// Sfx.kit.smp(inst, o) plays one. Its own copies of the samples are kept here (core/score.js lets go of what no song
// needs). They load once sound wakes; until they're in, smp plays nothing and the made layers carry the sound alone.
// Loaded after core/sfx-new.js (core/score.js, read when it loads, comes later).
(() => {
const K = Sfx.kit;
// The instruments used, and for the pitched ones only the notes the sounds ask for (the nearest recording of each is
// loaded). Every recording is decoded at the music's rate and cut to 3 s (no sound here rings longer), which keeps
// them to about 10 MB.
const SFX_INSTS = {
  taiko: 0, odaiko: 0, shime: 0, gong: 0, rin: 0, timp: 0, timproll: 0, crash: 0, cym: 0, chime: 0, bdrum: 0, snare: 0, gmwood: 0, glock: 0,
  gmtubes: [52, 55, 58, 61, 64, 67, 70, 73], harp: [67, 72, 76, 79, 84, 88, 91], vcpizz: [43, 45, 50], cbspic: [31], marimba: [48, 72, 76, 79],
};
const KEEP = 3;
const S = { buf: {}, index: null, started: false };

async function load() {
  if (S.started || typeof Score === 'undefined' || !K.ctx()) return;
  S.started = true;
  try {
    S.index = await Score.loadIndex();
    const jobs = new Set();
    for (const inst in SFX_INSTS) {
      const ns = (S.index[inst] || {}).notes || [], want = SFX_INSTS[inst];
      if (!want) { ns.forEach(s => jobs.add(s)); continue; }
      for (const m of want) { let best = null; for (const s of ns) if (!best || Math.abs(s.m - m) < Math.abs(best.m - m)) best = s; if (best) jobs.add(best); }
    }
    const list = [...jobs], rate = (typeof SCORE !== 'undefined' && SCORE.rate) || 32000, dec = new OfflineAudioContext(1, 1, rate);
    const cut = b => { const n = Math.min(b.length, Math.floor(KEEP * b.sampleRate)); if (n === b.length) return b; const c = new AudioBuffer({ length: n, numberOfChannels: 1, sampleRate: b.sampleRate }); c.copyToChannel(b.getChannelData(0).subarray(0, n), 0); return c; };
    let next = 0;
    await Promise.all([...Array(4)].map(async () => {
      while (next < list.length) { const s = list[next++]; try { S.buf[s.f] = cut(await dec.decodeAudioData(await Score.bytes(s.f))); } catch (e) { /* a missing one stays silent */ } }
    }));
  } catch (e) { S.err = e.message; console.warn('sfx samples:', e.message); }
}

// smp(inst, { k: which recording (drums), m: midi note (pitched), st: semitones to shift, t, vol, pan, lp, hp, dur, q })
function smp(inst, o = {}) {
  const ac = K.ctx();
  if (!ac) return;
  if (!S.started) load();
  const I = S.index && S.index[inst];
  if (!I) return;
  let s, rate = 1;
  if (o.m == null) s = I.notes[(o.k == null ? (Math.random() * I.notes.length) | 0 : o.k) % I.notes.length];   // (drums: all are loaded)
  else {
    const have = I.notes.filter(n => S.buf[n.f]);   // (only some of a pitched instrument's notes are loaded)
    let d = Infinity; for (const n of have) d = Math.min(d, Math.abs(n.m - o.m));
    s = have.find(n => Math.abs(n.m - o.m) === d);
    if (!s) return;
    rate = Math.pow(2, (o.m - s.m - (s.tune || 0) / 100) / 12);
  }
  const b = S.buf[s.f];
  if (!b) return;
  rate *= Math.pow(2, (o.st || 0) / 12) * K.vary(o.wob ?? 0.02) * K.pk();   // (and the play's own shift: core/audio.js)
  const T = ac.currentTime + (o.t || 0), src = ac.createBufferSource(), g = ac.createGain();
  src.buffer = b; src.playbackRate.value = rate;
  let node = src;
  if (o.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = o.q || 0.7; node.connect(f); node = f; }
  if (o.hp) { const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = o.hp; node.connect(f); node = f; }
  const vol = (o.vol ?? 0.4) * K.vk(), dur = o.dur || b.duration / rate;
  g.gain.setValueAtTime(vol, T);
  if (o.dur) { g.gain.setValueAtTime(vol, T + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, T + dur); }
  node.connect(g);
  let end = g;
  if (o.pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = o.pan; g.connect(p); end = p; }
  K.send(end);
  src.start(T); src.stop(T + dur + 0.05);
}

K.smp = smp;
// start loading as soon as sound wakes (the first click or key), so they're in before the first fight
const init0 = Sfx.init;
Sfx.init = function (...a) { const r = init0.apply(this, a); setTimeout(load, 0); return r; };
K.smpReady = () => Object.keys(S.buf).length > 0;
K.smpInfo = () => ({ started: S.started, index: !!S.index, loaded: Object.keys(S.buf).length, err: S.err || '' });
Sfx.loadSamples = load;
})();

'use strict';
// All sound is synthesised with WebAudio; there are no audio files.

// Every sound has a kind, and each kind has its own volume (Options, SOUND), all feeding the master one:
//  - voices: every throat made with voice() (roars, snarls, calls, laughs), whatever sound it is part of;
//  - interface: the menu's clicks and the sounds of choosing, learning and levelling;
//  - ambience: the low drone, and a room's own far-off sounds;
//  - music: the score (core/music.js), which plays through this volume;
//  - effects: everything else.
// A sound's parts are routed when it is made, and anything it schedules for later goes where it was made, so a
// delayed part still has the right kind.
const SOUND_KINDS = ['master', 'music', 'fx', 'voice', 'amb', 'ui'];
const SOUND_KIND_OF = {};
for (const n of ['ui', 'deny', 'learn', 'unlearn', 'levelup', 'wheel', 'gift', 'wear', 'forge', 'crown', 'rankUp', 'shadowUp']) SOUND_KIND_OF[n] = 'ui';
for (const n of ['tide']) SOUND_KIND_OF[n] = 'amb';   // (the water rising in a flooded room)
SOUND_KIND_OF.blip = 'voice';   // (people at home talking: ui/talk.js)

const Sfx = (() => {
  let room = null;   // (a short stone-room echo the blade sounds send into)
  let ac = null, master = null, noiseBuf = null, droneGain = null, droneFilter = null, droneHush = null, hushed = false, out = null, away = false;
  const bus = {};
  let now = null;   // the volume this sound's parts go to
  // Each play of an effect or a voice is a touch higher or lower and a touch quieter (one shift for all its parts), so
  // a light chain or a horde doesn't play the same sound over and over
  let pk = 1, vk = 1;
  let trace = null; // (for the checks: which volume each part went to)
  const traced = node => { if (trace) trace.push(Object.keys(bus).find(k => bus[k] === node)); return node; };

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain();
    master.connect(ac.destination);
    out = ac.createGain();             // (silenced while the game isn't in front, if the player wants)
    out.connect(master);
    for (const k of SOUND_KINDS) if (k !== 'master') { bus[k] = ac.createGain(); bus[k].connect(out); }
    volumes();
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // the room: decaying noise as the impulse, about a second, mixed in quietly
    const len = Math.floor(ac.sampleRate * 1.1), ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < len; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2) * (i < 400 ? i / 400 : 1); }
    room = ac.createConvolver(); room.buffer = ir;
    const wet = ac.createGain(); wet.gain.value = 0.22; room.connect(wet); wet.connect(bus.fx);
    startDrone();
  }

  // Master at 100 is the old loudness (half); each kind is its slider over 100
  const vol = k => { const V = (G.settings && G.settings.vol) || {}; return clamp((V[k] ?? 100) / 100, 0, 1); };
  function volumes() {
    if (!ac) return;
    master.gain.value = 0.5 * vol('master');
    for (const k in bus) bus[k].gain.value = vol(k);
    out.gain.value = away && G.settings && G.settings.muteAway === true ? 0 : 1;   // (off unless the player turns it on)
  }
  const into = () => traced(now || bus.fx);

  function tone(f0, f1, dur, type = 'sine', vol = 0.3, delay = 0) {
    if (!ac) return;
    f0 *= pk; f1 *= pk; vol *= vk;
    const t = ac.currentTime + delay;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(into());
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, f0, f1, vol = 0.3, q = 1, type = 'bandpass', delay = 0) {
    if (!ac) return;
    f0 *= pk; f1 *= pk; vol *= vk;
    const t = ac.currentTime + delay;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.loop = true;
    f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(into());
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  // Blades (made in tools/slice-sfx.html). Each play varies a little, as no two swings sound alike.
  const vary = (a = 0.08) => 1 + (Math.random() * 2 - 1) * a;
  const send = n => { n.connect(into()); if (room) n.connect(room); };
  // the air cut: noise through a band-pass whose centre rises to a peak and falls (the blade passing the ear), the
  // gain shaped the same way, panned across so the cut travels
  function swish({ t = 0, dur = 0.2, f0 = 700, fp = 3200, f1 = 900, q = 1.6, vol = 0.6, pan = 0.6, peak = 0.45 } = {}) {
    if (!ac) return;
    vol *= vk;
    const T = ac.currentTime + t, k = vary(), d = dur * vary(0.12), tp = T + d * peak;
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.playbackRate.value = k;
    const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 180;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
    const g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain();
    bp.frequency.setValueAtTime(f0 * k, T); bp.frequency.exponentialRampToValueAtTime(fp * k, tp); bp.frequency.exponentialRampToValueAtTime(f1 * k, T + d);
    g.gain.setValueAtTime(0.0001, T); g.gain.exponentialRampToValueAtTime(vol * 2.2, tp); g.gain.exponentialRampToValueAtTime(0.0001, T + d);
    if (p.pan) { const sd = Math.random() < 0.5 ? 1 : -1; p.pan.setValueAtTime(-pan * sd, T); p.pan.linearRampToValueAtTime(pan * sd, T + d); }
    s.connect(hp); hp.connect(bp); bp.connect(g); g.connect(p); send(p);
    s.start(T, Math.random() * 0.5); s.stop(T + d + 0.05);
  }
  // struck or ringing metal: inharmonic partials, each with its own decay
  function ring({ t = 0, f = 2300, dur = 0.9, vol = 0.12, parts = [1, 2.76, 5.4, 8.9], bend = 0.995 } = {}) {
    if (!ac) return;
    f *= pk; vol *= vk;
    const T = ac.currentTime + t, k = vary(0.04);
    parts.forEach((m, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), dd = dur / (1 + i * 0.7);
      o.frequency.setValueAtTime(f * m * k, T); o.frequency.exponentialRampToValueAtTime(f * m * k * bend, T + dur);
      g.gain.setValueAtTime(0.0001, T); g.gain.exponentialRampToValueAtTime(vol / (1 + i * 0.8), T + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, T + dd);
      o.connect(g); send(g); o.start(T); o.stop(T + dd + 0.02);
    });
  }
  // a burst of filtered noise and a falling sine (the transients and bodies), through the room
  function burst({ t = 0, dur = 0.05, f = 2000, type = 'bandpass', q = 1, vol = 0.4, f1 } = {}) {
    if (!ac) return;
    f *= pk; if (f1) f1 *= pk; vol *= vk;
    const T = ac.currentTime + t, s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const fl = ac.createBiquadFilter(); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, T);
    if (f1) fl.frequency.exponentialRampToValueAtTime(f1, T + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(vol, T); g.gain.exponentialRampToValueAtTime(0.0001, T + dur);
    s.connect(fl); fl.connect(g); send(g); s.start(T, Math.random() * 0.5); s.stop(T + dur + 0.02);
  }
  function thump({ t = 0, f0 = 160, f1 = 45, dur = 0.16, vol = 0.5 } = {}) {
    if (!ac) return;
    f0 *= pk; f1 *= pk; vol *= vk;
    const T = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(f1, T + dur);
    g.gain.setValueAtTime(vol, T); g.gain.exponentialRampToValueAtTime(0.0001, T + dur);
    o.connect(g); send(g); o.start(T); o.stop(T + dur + 0.02);
  }
  // a blade along a sheath: rough noise rising, with a fast flutter for the grain
  function scrape({ t = 0, dur = 0.32, f0 = 1800, f1 = 5200, vol = 0.18 } = {}) {
    if (!ac) return;
    f0 *= pk; f1 *= pk; vol *= vk;
    const T = ac.currentTime + t, s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 6;
    bp.frequency.setValueAtTime(f0, T); bp.frequency.exponentialRampToValueAtTime(f1, T + dur);
    const g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
    lfo.frequency.value = 55; lg.gain.value = vol * 0.5; lfo.connect(lg); lg.connect(g.gain);
    g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(vol, T + dur * 0.3); g.gain.linearRampToValueAtTime(0.0001, T + dur);
    s.connect(bp); bp.connect(g); send(g); s.start(T, Math.random() * 0.5); s.stop(T + dur + 0.02); lfo.start(T); lfo.stop(T + dur);
  }
  // what the hunter's blade meets: steel-clad foes clang, everything else is cut
  const STEEL = new Set(['vael', 'thole', 'oathblade', 'oathlance', 'watchman', 'bell', 'eschar', 'golem']);
  const job = () => (typeof JOB !== 'undefined' && JOB.on) || null;

  function startDrone() {
    droneFilter = ac.createBiquadFilter();
    droneFilter.type = 'lowpass'; droneFilter.frequency.value = 160;
    droneGain = ac.createGain(); droneGain.gain.value = 0.03;
    droneHush = ac.createGain();       // (faded out while music plays: the drone isn't in the songs' keys)
    droneFilter.connect(droneGain); droneGain.connect(droneHush); droneHush.connect(bus.amb);
    for (const f of [55, 55.7, 82.4]) {
      const o = ac.createOscillator();
      o.type = 'sawtooth'; o.frequency.value = f;
      o.connect(droneFilter); o.start();
    }
  }

  // Fade the drone out under music, and back in when there's none
  function hushDrone(on) {
    if (!ac || !droneHush || hushed === !!on) return;
    hushed = !!on;
    const t = ac.currentTime, g = droneHush.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(on ? 0 : 1, t + 2);
  }

  // Raise the background drone during a boss fight.
  function intensity(on) {
    if (!ac) return;
    const t = ac.currentTime;
    droneFilter.frequency.linearRampToValueAtTime(on ? 420 : 160, t + 1.5);
    droneGain.gain.linearRampToValueAtTime(on ? 0.05 : 0.03, t + 1.5);
  }

  // A creature voice: a sawtooth through a moving band-pass, which reads as a throat.
  // a long plucked string
  function koto(f, vol, delay = 0, dur = 1.2) {
    tone(f, f * 0.994, dur, 'triangle', vol, delay);
    tone(f * 2, f * 1.992, dur * 0.5, 'sine', vol * 0.4, delay);
    tone(f * 3.01, f * 3, 0.14, 'triangle', vol * 0.25, delay);
    noise(0.018, f * 7, f * 4, vol * 0.7, 3, 'bandpass', delay);
  }

  function voice(f0, f1, dur, vol, q = 6, delay = 0) {
    if (!ac) return;
    f0 *= pk; f1 *= pk; vol *= vk;
    const t = ac.currentTime + delay;
    const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(f0 * 3, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(60, f1 * 2.5), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.04, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(f); f.connect(g); g.connect(traced(bus.voice));
    o.start(t); o.stop(t + dur + 0.02);
  }

  const fresh = {}, last = {}; let meter_ = null;
  const sounds = {
    // the other monsters' voices, and what they fight with (s: how big it is)
    groan(s = 1) { voice(96 / s, 62 / s, 0.6, 0.15, 5); noise(0.5, 420, 160, 0.05, 2); },
    gurgle(s = 1) { voice(150 / s, 84 / s, 0.3, 0.13, 7); noise(0.26, 900, 260, 0.1, 3); },
    splash(s = 1) { noise(0.32, 1500 / s, 260, 0.26, 0.8); noise(0.18, 3600, 1500, 0.08, 1.4, 'bandpass', 0.03); },
    chain() { for (let i = 0; i < 4; i++) { tone(2100 + Math.random() * 900, 1500, 0.05, 'square', 0.025, i * 0.045); noise(0.04, 4200, 2600, 0.05, 5, 'bandpass', i * 0.045); } },
    toll(s = 1) { [1, 2.01, 2.76, 4.1].forEach((k, i) => tone(196 * k, 194 * k, 1.5 - i * 0.25, 'sine', 0.2 / (i + 1))); noise(0.05, 2600, 900, 0.14, 1.5); },
    hiss(s = 1) { noise(0.36, 5200 / s, 2400, 0.12, 1.6); voice(230 / s, 170 / s, 0.22, 0.04, 8); },
    skitter() { for (let i = 0; i < 6; i++) noise(0.018, 3800 + Math.random() * 1500, 2600, 0.07, 7, 'bandpass', i * 0.03); },
    screech(s = 1) { voice(980 / s, 420 / s, 0.36, 0.1, 9); noise(0.2, 4200, 1500, 0.08, 2); },
    clang(s = 1) { tone(640, 590, 0.4, 'triangle', 0.13); tone(1530, 1490, 0.28, 'sine', 0.09); noise(0.06, 4600, 1500, 0.22, 1.2); },
    armour(s = 1) { noise(0.05, 2600, 1300, 0.07, 4); tone(420, 330, 0.06, 'square', 0.02); },
    cackle(s = 1) { for (let i = 0; i < 4; i++) voice(640 - i * 60, 470 - i * 50, 0.08, 0.08, 8, i * 0.09); },
    slag() { noise(0.4, 1100, 160, 0.3, 0.7, 'lowpass'); noise(0.7, 5200, 3000, 0.07, 1.4, 'bandpass', 0.05); },
    bellowsIn() { noise(1, 240, 1500, 0.22, 1.2); voice(46, 92, 0.9, 0.12, 3); },
    bellowsOut() { noise(0.7, 1800, 160, 0.5, 0.6, 'lowpass'); tone(80, 34, 0.6, 'sawtooth', 0.22); },
    grind(s = 1) { noise(0.5, 260, 110, 0.24, 1.6); voice(58, 44, 0.5, 0.16, 3); },
    drake(s = 1) { voice(720 / s, 1180 / s, 0.16, 0.1, 8); voice(1180 / s, 520 / s, 0.3, 0.1, 8, 0.15); },
    flap() { noise(0.15, 500, 150, 0.13, 0.9, 'lowpass'); },
    zap() { noise(0.16, 6800, 1400, 0.22, 0.9); tone(1900, 160, 0.14, 'sawtooth', 0.1); noise(0.3, 400, 90, 0.14, 0.8, 'lowpass', 0.02); },
    eel(s = 1) { voice(120, 300, 0.22, 0.16, 5); voice(300, 88, 0.5, 0.18, 5, 0.2); noise(0.5, 1800, 500, 0.08, 1.2); },
    // one for each of their attacks that the sounds above don't fit
    wave() { noise(0.9, 320, 1500, 0.3, 0.8); noise(0.6, 2600, 900, 0.09, 1.2, 'bandpass', 0.15); },
    tollCast() { [1, 2.01, 2.76, 4.1].forEach((k, i) => tone(131 * k, 128 * k, 1.1 - i * 0.2, 'sine', 0.24 / (i + 1))); noise(0.35, 700, 80, 0.3, 0.7, 'lowpass'); tone(62, 40, 0.5, 'triangle', 0.24); },
    graveHand() { noise(0.14, 420, 90, 0.34, 0.8, 'lowpass'); tone(74, 40, 0.5, 'sine', 0.3); noise(0.7, 200, 900, 0.12, 0.8, 'bandpass'); },
    graveCall() { noise(0.9, 260, 1700, 0.26, 0.7); tone(46, 120, 0.8, 'sawtooth', 0.12); tone(58, 36, 1.1, 'sine', 0.36); [196, 233, 294].forEach((f, i) => tone(f * 0.5, f, 0.9, 'triangle', 0.06, i * 0.05)); },
    graveUp(s = 1) { noise(0.16, 700 / s, 140, 0.16, 0.8, 'lowpass'); voice(130 / s, 210 / s, 0.28, 0.05, 6); },
    graveEnd(s = 1) { noise(0.4, 2400, 500, 0.05, 0.9, 'bandpass'); voice(220 / s, 90 / s, 0.3, 0.03, 5); },
    resonate() { [1, 2.76, 4.1].forEach((k, i) => tone(294 * k, 290 * k, 0.7 - i * 0.15, 'sine', 0.13 / (i + 1))); noise(0.2, 900, 160, 0.14, 0.7, 'lowpass'); },
    measure() { tone(720, 700, 0.08, 'sine', 0.05); tone(1080, 1060, 0.12, 'sine', 0.035, 0.05); },
    // a soft blip for each few letters someone at home says, in their own pitch
    blip(f = 300) { tone(f, f * 0.97, 0.05, 'triangle', 0.045); tone(f * 2, f * 1.94, 0.03, 'sine', 0.012); },
    seal(n = 1) { [1, 1.5, 2, 3].forEach((k, i) => tone((260 + n * 65) * k, (258 + n * 65) * k, 0.9 - i * 0.15, 'sine', 0.14 / (i + 1), i * 0.04)); noise(0.5, 6000, 1400, 0.12, 1); },
    rankUp() { [262, 330, 392, 523, 659].forEach((f, i) => { tone(f, f, 0.9, 'triangle', 0.1, i * 0.11); tone(f * 2, f * 2, 0.6, 'sine', 0.05, i * 0.11); }); noise(1.2, 3000, 8000, 0.05, 0.8); },
    bellTap() { [1, 2.76, 5.4].forEach((k, i) => tone(880 * k, 872 * k, 0.5 - i * 0.12, 'sine', 0.1 / (i + 1))); noise(0.02, 5200, 3000, 0.08, 3); },
    poke() { noise(0.16, 900, 3400, 0.2, 1.4, 'bandpass'); tone(240, 120, 0.1, 'triangle', 0.1); },
    snuff() { noise(0.5, 5200, 900, 0.13, 0.9, 'bandpass'); tone(420, 90, 0.22, 'sine', 0.12); },
    splat() { noise(0.12, 900, 200, 0.34, 0.8, 'lowpass'); noise(0.5, 4600, 2400, 0.05, 1.2, 'bandpass', 0.05); },
    knell(s = 1) { [1, 2.02, 2.74].forEach((k, i) => tone(98 * k / s, 96 * k / s, 0.7 - i * 0.15, 'sine', 0.26 / (i + 1))); noise(0.3, 500, 90, 0.2, 0.7, 'lowpass'); },
    reap(s = 1) { noise(0.34, 380 / s, 1900 / s, 0.22, 1.3); tone(150 / s, 62, 0.3, 'triangle', 0.12); },
    twang() { tone(920, 210, 0.2, 'triangle', 0.17); tone(1840, 600, 0.1, 'square', 0.03); noise(0.1, 4200, 1800, 0.1, 2); },
    thread() { for (let i = 0; i < 5; i++) tone(700 + i * 90, 660 + i * 90, 0.05, 'triangle', 0.06, i * 0.07); },
    spear(s = 1) { noise(0.05, 5200, 1800, 0.2, 1.5); tone(210 / s, 48, 0.16, 'sine', 0.36); noise(0.16, 700, 160, 0.2, 0.8, 'lowpass', 0.02); },
    rustle() { for (let i = 0; i < 7; i++) noise(0.05, 6200 - i * 300, 3400, 0.06, 2.5, 'bandpass', i * 0.04); noise(0.7, 2600, 900, 0.1, 1.2, 'bandpass', 0.1); },
    tumble() { for (let i = 0; i < 7; i++) { tone(130 + (i % 2) * 34, 60, 0.07, 'sine', 0.2, i * 0.075); noise(0.06, 900, 300, 0.13, 1, 'bandpass', i * 0.075); } },
    flick() { noise(0.12, 900, 3600, 0.16, 1.6); for (let i = 0; i < 3; i++) noise(0.14, 2600, 700, 0.12, 1, 'bandpass', 0.06 + i * 0.03); },
    furnace() { noise(1.7, 260, 620, 0.42, 0.6, 'lowpass'); noise(1.5, 1400, 2300, 0.08, 1.2); tone(58, 44, 1.6, 'sawtooth', 0.12); },
    anvil() { [1, 2.41, 3.9].forEach((k, i) => tone(410 * k, 404 * k, 1.1 - i * 0.3, i ? 'sine' : 'triangle', 0.2 / (i + 1))); noise(0.08, 5200, 1500, 0.34, 1); tone(90, 36, 0.35, 'sine', 0.4); },
    hum() { tone(96, 190, 0.7, 'sawtooth', 0.07); for (let i = 0; i < 6; i++) noise(0.03, 5200 + Math.random() * 1500, 3600, 0.08, 5, 'bandpass', i * 0.1); },
    thunder() { noise(0.14, 7000, 1500, 0.3, 0.8); noise(1.3, 480, 55, 0.5, 0.6, 'lowpass', 0.04); tone(64, 28, 0.9, 'sine', 0.4, 0.04); },
    gulp() { tone(240, 90, 0.16, 'sine', 0.24); tone(150, 300, 0.14, 'sine', 0.2, 0.2); noise(0.2, 900, 300, 0.1, 2, 'bandpass', 0.05); },
    plop(s = 1) { tone(190 / s, 420 / s, 0.1, 'sine', 0.24); noise(0.2, 1900 / s, 420, 0.2, 0.9, 'bandpass', 0.03); },

    // Layered impact, per hit weight: a body (low thump), a texture (noise sweep) and a transient
    // (click). Heavier tiers get a deeper, longer body and a second, lower texture.
    impact(o = {}) {
      const tier = o.tier || 1, big = o.big ? 0.75 : 1;
      tone((150 - tier * 14) * big, 40, 0.07 + tier * 0.035, 'sine', 0.22 + tier * 0.07);
      // the blade meeting the body: a bright edge and a ring on steel, a wet tear on anything else
      if (STEEL.has(o.type)) { burst({ dur: 0.03, f: 6000, type: 'highpass', vol: 0.3 }); ring({ f: (o.big ? 640 : 820) * (1 - tier * 0.04), dur: 0.5 + tier * 0.06, vol: 0.09 + tier * 0.015, parts: [1, 2.41, 3.87, 5.95] }); }
      else { burst({ dur: 0.08 + tier * 0.02, f: 1300, f1: 500, q: 0.8, vol: 0.26 + tier * 0.05 }); burst({ t: 0.01, dur: 0.06, f: 5200, q: 2, vol: 0.08 }); }
      noise(0.05 + tier * 0.025, 2400 - tier * 220, 380, 0.08 + tier * 0.02, 0.9, 'bandpass');
      noise(0.012, 6000, 3000, 0.12 + tier * 0.02, 0.7, 'highpass');
      if (tier >= 3) noise(0.18 + tier * 0.04, 520, 70, 0.26, 0.7, 'lowpass');
      if (o.crit) { tone(1500, 700, 0.11, 'square', 0.06); noise(0.08, 3800, 1800, 0.12, 2); }
    },
    rear(s = 1) { voice(150 / s, 330 / s, 0.75, 0.15, 9); for (let i = 0; i < 5; i++) noise(0.05, 900 + i * 260, 500, 0.07, 5, 'bandpass', 0.1 + i * 0.12); },   // rises and clicks, where a growl falls
    growl(s = 1) { voice(78 / s, 64 / s, 0.42, 0.13, 4); noise(0.4, 300 / s, 180, 0.05, 3); },
    pounce(s = 1) { noise(0.14, 700, 1800, 0.1, 1.5); voice(170 / s, 120 / s, 0.12, 0.08, 5); },
    skim(s = 1) { noise(0.3, 900, 2400, 0.12, 1.2); voice(200 / s, 150 / s, 0.26, 0.08, 6); },
    claws(s = 1) { for (let i = 0; i < 3; i++) noise(0.07, 3600 / s, 1400, 0.1, 3, 'bandpass', i * 0.016); noise(0.08, 1200, 400, 0.12, 1); },
    inhale() { noise(0.6, 500, 2600, 0.1, 2.2); voice(130, 190, 0.5, 0.06, 6); },
    shriek() { voice(900, 1500, 0.2, 0.14, 8); voice(1500, 700, 0.5, 0.13, 9, 0.16); voice(1130, 1760, 0.34, 0.06, 10, 0.05); noise(0.6, 5200, 1800, 0.1, 1.6); },
    yelp(s = 1) { voice(620 / s, 340 / s, 0.16, 0.12, 7); },
    thud(s = 1) { tone(90 / s, 35, 0.2, 'sine', 0.32); noise(0.14, 380, 90, 0.18, 0.7, 'lowpass'); },
    wolfDie(s = 1) { voice(480 / s, 150 / s, 0.34, 0.12, 6); noise(0.22, 600, 120, 0.14, 0.8, 'lowpass'); },
    snarl() { voice(110, 85, 0.35, 0.16, 4); noise(0.3, 500, 200, 0.08, 3); },
    bite() { noise(0.06, 3000, 900, 0.25, 1.2); tone(220, 90, 0.08, 'square', 0.12); },
    counterTell() { tone(1200, 1200, 0.05, 'sine', 0.12); tone(1800, 1800, 0.08, 'sine', 0.08, 0.05); },
    counter() { tone(1600, 400, 0.25, 'square', 0.12); noise(0.3, 4000, 600, 0.3, 1); tone(90, 40, 0.4, 'sine', 0.6); },
    scrape() { noise(0.22, 1600, 500, 0.16, 2.5); },
    chargeRoar() { voice(95, 70, 0.6, 0.2, 3); noise(0.5, 300, 900, 0.1, 1); },
    // Vael: steel, iron boots, a low horn, and a bell note for each sword that lights
    // the Bell Warden. bellToll v: 0 a slow ring (deep), 1 the usual one, 2 a fast one (high)
    bellToll(v = 1) { const f = [73.4, 110, 164.8][v] || 110; [0.5, 1, 1.19, 1.5, 2, 2.67, 3.02, 4.1].forEach((k, i) => tone(f * k, f * k * 0.995, [3.2, 2.6, 2][v] - i * 0.22, 'sine', [0.2, 0.34, 0.2, 0.12, 0.16, 0.08, 0.06, 0.04][i])); noise(0.06, 3000, 900, 0.3, 1.2); tone(f * 0.5, f * 0.49, 0.5, 'triangle', 0.2); },
    bellStep() { noise(0.22, 900, 220, 0.2, 0.8); tone(66, 34, 0.18, 'sine', 0.3); noise(0.12, 2600, 1200, 0.05, 2, 'bandpass', 0.05); },
    bellSwing(v = 1) { noise(0.5 - v * 0.14, 260 + v * 160, 1100 + v * 300, 0.2, 1); tone(88 + v * 20, 60, 0.4, 'sine', 0.2); },
    bellLift(v = 1) { for (let i = 0; i < 5; i++) noise(0.05, 3000 + i * 260, 2000, 0.07, 4, 'bandpass', i * 0.11); tone([62, 92, 138][v], [73, 110, 165][v], 0.9, 'sine', 0.1); },
    chainOut() { for (let i = 0; i < 12; i++) { noise(0.04, 3600 - i * 130, 1900, 0.07, 5, 'bandpass', i * 0.065); tone(1500 - i * 60, 1100 - i * 40, 0.04, 'square', 0.018, i * 0.065); } },
    chainIn() { for (let i = 0; i < 8; i++) { noise(0.05, 1900 + i * 240, 3000, 0.09, 5, 'bandpass', i * 0.05); tone(900 + i * 110, 1300 + i * 90, 0.04, 'square', 0.02, i * 0.05); } },
    bellBlock(v = 0) { [1, 1.5, 2.02, 2.7].forEach((k, i) => tone((v ? 220 : 294) * k, (v ? 218 : 291) * k, 1 - i * 0.18, 'sine', 0.2 / (i + 1))); noise(0.05, 5200, 1700, 0.3, 1); },
    bellMace(v = 0) { noise(0.26, 1100 - v * 400, 130, 0.34, 0.9); tone(92 - v * 20, 34, 0.34, 'sine', 0.4); if (v) noise(0.3, 700, 160, 0.2, 0.7, 'bandpass', 0.04); },
    bellRush() { noise(0.6, 400, 1500, 0.3, 0.7); tone(52, 96, 0.5, 'sawtooth', 0.12); },
    // the bell dragged home, whirled (0 near to 2 far), and shoved over to roll
    bellHaul() { noise(0.5, 300, 1800, 0.3, 0.8); for (let i = 0; i < 12; i++) noise(0.04, 2000 + i * 180, 1400, 0.08, 5, 'bandpass', i * 0.032); tone(70, 150, 0.42, 'sawtooth', 0.08); },
    bellWhirl(v = 0) { for (let i = 0; i < 4 - v * 0.5; i++) { noise(0.2 + v * 0.08, 240, 820 - v * 140, 0.16, 1.2, 'bandpass', i * (0.2 + v * 0.06)); tone(98 - v * 14, 70, 0.2 + v * 0.06, 'sine', 0.12, i * (0.2 + v * 0.06)); } },
    bellRoll() { [123, 185, 247, 330].forEach((f, i) => tone(f, f * 0.97, 1.5 - i * 0.25, 'triangle', 0.15 / (1 + i * 0.5))); noise(0.3, 900, 160, 0.4, 0.8, 'lowpass'); },
    bellRumble() { noise(0.24, 420, 130, 0.22, 0.8, 'lowpass'); tone(150, 138, 0.2, 'triangle', 0.06); noise(0.06, 2200, 1200, 0.06, 4); },
    bellHurl() { noise(0.5, 400, 2600, 0.28, 1); tone(90, 300, 0.5, 'sine', 0.18); for (let i = 0; i < 8; i++) noise(0.04, 3000, 2200, 0.05, 5, 'bandpass', 0.1 + i * 0.05); },
    bellCreak() { tone(150, 118, 0.5, 'sawtooth', 0.035); tone(226, 180, 0.4, 'triangle', 0.04, 0.12); noise(0.4, 600, 380, 0.05, 6); },
    bellGlint() { tone(1760, 1800, 0.2, 'sine', 0.05); tone(2637, 2640, 0.14, 'sine', 0.03, 0.03); },
    bellHood() { [82, 98, 147, 196, 262].forEach((f, i) => tone(f, f * 0.98, 2.4 - i * 0.25, 'triangle', 0.22 / (1 + i * 0.4))); noise(0.2, 900, 160, 0.5, 0.8, 'lowpass'); noise(0.05, 4000, 1400, 0.3, 1); },
    bellCrack() { noise(0.14, 6000, 900, 0.4, 0.9); [233, 247, 370].forEach((f, i) => tone(f, f * 0.93, 0.9, 'triangle', 0.12, i * 0.02)); },
    bellDrain() { noise(1.9, 1500, 120, 0.26, 0.7); for (let i = 0; i < 6; i++) tone(300 - i * 34, 120, 0.18, 'sine', 0.05, 0.5 + i * 0.2); },
    bellDrone() { [55, 82.4, 110, 123.5].forEach((f, i) => tone(f, f * 0.98, 2.6 - i * 0.2, 'triangle', 0.13 / (1 + i * 0.4), i * 0.06)); noise(1.6, 300, 120, 0.12, 0.8, 'lowpass'); },
    bellTear() { noise(0.5, 400, 4200, 0.4, 0.8); tone(180, 60, 0.6, 'sawtooth', 0.16); noise(0.08, 5200, 1500, 0.4, 1, 'bandpass', 0.42); },
    bellSet() { [98, 147, 196].forEach((f, i) => tone(f, f * 0.997, 2.6 - i * 0.4, 'sine', 0.13 / (i + 1))); noise(0.05, 900, 400, 0.08, 1); },
    vaelStep() { noise(0.09, 420, 90, 0.2, 0.8, 'lowpass'); tone(74, 40, 0.12, 'sine', 0.16); noise(0.05, 2900, 1500, 0.05, 4); },
    vaelDrag() { noise(0.3, 4200, 2600, 0.035, 6); },
    vaelCut(v = 0) { noise(0.24 + v * 0.05, 1500 - v * 260, 160, 0.32, 1); tone(104 - v * 14, 42, 0.3, 'sine', 0.3); tone(1980, 1840, 0.26, 'sine', 0.025); },
    vaelGlint() { tone(2640, 2720, 0.16, 'sine', 0.05); tone(3960, 3960, 0.1, 'sine', 0.025, 0.02); },
    vaelSheathe() { noise(0.26, 2200, 6800, 0.12, 5); tone(1400, 2100, 0.22, 'sine', 0.03); noise(0.03, 1800, 900, 0.16, 2, 'bandpass', 0.25); },
    vaelDash() { noise(0.12, 7200, 400, 0.34, 0.8); tone(96, 36, 0.36, 'sine', 0.45); tone(2500, 1900, 0.4, 'triangle', 0.05); },
    vaelGuard() { tone(392, 388, 0.5, 'triangle', 0.08); tone(587, 583, 0.4, 'sine', 0.05); noise(0.12, 3200, 1800, 0.08, 4); },
    vaelParry() { tone(523, 500, 0.6, 'triangle', 0.18); tone(1318, 1290, 0.5, 'sine', 0.12); tone(2217, 2180, 0.35, 'sine', 0.07); noise(0.05, 6000, 2200, 0.3, 1); },
    oathLit(i = 1) { const f = [196, 220, 261.6, 293.7, 349.2, 392, 440][Math.min(6, i - 1)]; [1, 2.76, 5.4].forEach((k, j) => tone(f * k, f * k * 0.995, 0.7 - j * 0.2, 'sine', 0.13 / (j + 1))); },
    rune(i = 1) { tone(660 + i * 120, 650 + i * 120, 0.3, 'triangle', 0.06); noise(0.18, 900, 3200, 0.06, 4); },
    vaelWave(end = 0) { noise(end ? 0.3 : 0.6, 900, end ? 120 : 240, 0.28, 0.9, 'lowpass'); tone(130, end ? 40 : 62, 0.5, 'triangle', 0.16); },
    vaelSink() { noise(0.7, 1400, 70, 0.22, 0.8, 'lowpass'); tone(150, 34, 0.7, 'sine', 0.32); },
    vaelErupt() { tone(52, 150, 0.16, 'sine', 0.5); noise(0.4, 300, 3400, 0.3, 0.9); tone(120, 34, 0.5, 'sine', 0.5, 0.1); },
    vaelLeap() { noise(0.3, 500, 1700, 0.18, 1.2); noise(0.08, 2600, 1300, 0.08, 4); tone(80, 130, 0.25, 'sine', 0.2); },
    swordsRise() { for (let i = 0; i < 6; i++) { noise(0.07, 2800 + Math.random() * 1800, 1500, 0.11, 5, 'bandpass', i * 0.025); tone(1500 + Math.random() * 900, 1300, 0.12, 'triangle', 0.025, i * 0.025); } noise(0.3, 500, 90, 0.26, 0.7, 'lowpass'); },
    // out of his chain sideways; his halo called on; one of its swords let go; the two blades (1: shutting)
    vaelSlip() { noise(0.26, 900, 5200, 0.2, 1.1); tone(210, 74, 0.28, 'triangle', 0.14); for (let i = 0; i < 3; i++) noise(0.04, 2600 - i * 500, 1300, 0.1, 4, 'bandpass', i * 0.06); },
    vaelCall() { [98, 147, 207.6].forEach((f, i) => tone(f, f * 1.5, 1 - i * 0.1, 'triangle', 0.09 / (1 + i * 0.4), i * 0.05)); noise(0.8, 300, 1500, 0.1, 1); },
    vaelSword() { noise(0.16, 6400, 900, 0.26, 1); tone(1320, 520, 0.18, 'triangle', 0.08); tone(120, 60, 0.16, 'sine', 0.22); },
    vaelShear(v = 0) { noise(0.3, v ? 6800 : 2600, v ? 1800 : 6800, 0.2, 3); tone(v ? 2100 : 1100, v ? 1500 : 1900, 0.3, 'triangle', 0.05); if (v) { tone(1568, 1540, 0.5, 'sine', 0.08, 0.02); noise(0.05, 6000, 2600, 0.3, 1); } },
    vaelHorn() { [49, 73.5, 98, 147].forEach((f, i) => tone(f, f * 0.97, 1.9 - i * 0.2, 'sawtooth', 0.12 / (1 + i * 0.5), i * 0.05)); noise(1.4, 260, 120, 0.12, 0.8); },
    vaelVow() { [110, 130.8, 164.8, 220].forEach((f, i) => tone(f, f * 1.06, 4.6, 'triangle', 0.06, i * 0.2)); },
    // silk cut (0 frayed, to 3 a great deal at once), a sac burst
    webCut(n = 1) { for (let i = 0; i < 1 + n * 2; i++) { tone(1500 + Math.random() * 1300, 500, 0.09, 'triangle', n ? 0.05 : 0.03, i * 0.022); noise(0.05, 6200 - i * 400, 2600, n ? 0.09 : 0.05, 3, 'bandpass', i * 0.022); } },
    sacBurst() { noise(0.34, 900, 160, 0.4, 0.8, 'lowpass'); noise(0.2, 3600, 900, 0.2, 1.4); tone(260, 70, 0.22, 'sine', 0.24); for (let i = 0; i < 5; i++) noise(0.04, 2600 + i * 300, 1700, 0.08, 6, 'bandpass', 0.1 + i * 0.04); },
    // Matron Silk: needle feet, clicks behind the hiss, and strings. Everything about her web is plucked
    matStep() { tone(1900 + Math.random() * 700, 900, 0.035, 'triangle', 0.035); noise(0.03, 5200, 2400, 0.06, 4); },
    matSkitter() { for (let i = 0; i < 18; i++) { noise(0.024, 4200 + Math.random() * 1600, 2400, 0.08, 6, 'bandpass', i * 0.055 + Math.random() * 0.02); tone(1500 + Math.random() * 800, 800, 0.03, 'triangle', 0.02, i * 0.055); } },
    matHiss() { noise(0.5, 6400, 2600, 0.16, 1.4); for (let i = 0; i < 6; i++) tone(420 + (i % 2) * 130, 300, 0.03, 'square', 0.04, i * 0.05); voice(260, 150, 0.4, 0.05, 9); },
    matRustle() { noise(0.8, 2600, 5600, 0.14, 1.6); for (let i = 0; i < 9; i++) noise(0.03, 4600, 3000, 0.07, 6, 'bandpass', i * 0.07); },
    matGlint() { tone(2093, 2070, 0.14, 'triangle', 0.06); tone(3520, 3480, 0.1, 'sine', 0.03, 0.02); },
    matStab(big = 0) { noise(0.09, 6200, 900, 0.3, 1.2); tone(big ? 110 : 170, 40, big ? 0.36 : 0.2, 'sine', 0.42); noise(0.3, 800, 140, big ? 0.34 : 0.2, 0.8, 'lowpass', 0.02); tone(1800, 600, 0.08, 'triangle', 0.07); if (big) tone(1300, 420, 0.12, 'triangle', 0.07, 0.03); },
    matGather() { for (let i = 0; i < 9; i++) { tone(392 + i * 58, 400 + i * 62, 0.08, 'triangle', 0.045, i * 0.1); noise(0.05, 3600, 2400, 0.04, 5, 'bandpass', i * 0.1); } },
    matSpit() { noise(0.3, 1200, 5600, 0.28, 1.1); tone(880, 190, 0.26, 'triangle', 0.14); noise(0.16, 700, 200, 0.22, 0.9, 'lowpass', 0.04); },
    matThread() { tone(1320, 330, 0.36, 'triangle', 0.16); tone(1980, 990, 0.2, 'sine', 0.06); noise(0.16, 3000, 6400, 0.16, 2); },
    matReel() { tone(196, 262, 0.2, 'sawtooth', 0.07); tone(392, 524, 0.24, 'triangle', 0.08); noise(0.14, 1400, 2600, 0.08, 3); },
    matSnap() { tone(2400, 300, 0.2, 'triangle', 0.18); noise(0.08, 7000, 2200, 0.34, 1.6); tone(130, 60, 0.2, 'sine', 0.2); },
    matBite() { noise(0.07, 4200, 900, 0.4, 1.2); noise(0.05, 5200, 2600, 0.24, 3, 'bandpass', 0.05); tone(190, 60, 0.2, 'sawtooth', 0.2); noise(0.3, 700, 200, 0.2, 0.9, 'lowpass', 0.05); },
    matDart() { noise(0.34, 600, 3600, 0.3, 0.9); for (let i = 0; i < 8; i++) tone(1400 + (i % 3) * 300, 700, 0.03, 'triangle', 0.035, i * 0.03); tone(90, 150, 0.3, 'sawtooth', 0.1); },
    matClimb() { tone(330, 990, 0.7, 'triangle', 0.08); for (let i = 0; i < 7; i++) noise(0.04, 3000 + i * 300, 2200, 0.08, 5, 'bandpass', i * 0.08); },
    matLeap() { noise(0.45, 400, 3800, 0.26, 0.9); tone(120, 420, 0.4, 'sine', 0.2); },
    matFall() { noise(0.2, 4600, 500, 0.24, 0.8); tone(520, 90, 0.2, 'sine', 0.2); },
    matLand(stone = 0) { tone(stone ? 84 : 120, 30, 0.5, 'sine', 0.6); noise(0.4, stone ? 700 : 480, 70, 0.44, 0.7, 'lowpass'); for (let i = 0; i < 8; i++) tone(1300 + Math.random() * 900, 500, 0.06, 'triangle', stone ? 0.07 : 0.03, 0.02 + i * 0.018); },
    matSpring() { tone(98, 294, 0.5, 'triangle', 0.2); tone(147, 441, 0.46, 'sine', 0.12); noise(0.4, 500, 1900, 0.08, 1.6); },
    matSplay() { for (let i = 0; i < 12; i++) { tone(1700 - i * 70, 600, 0.04, 'triangle', 0.06, i * 0.045); noise(0.04, 4400, 2200, 0.1, 4, 'bandpass', i * 0.045); } voice(520, 230, 0.6, 0.14, 8); },
    matStrum() { [147, 165, 220, 247, 330].forEach((f, i) => tone(f, f * 1.1, 1.5 - i * 0.16, 'triangle', 0.08, i * 0.12)); noise(1.5, 500, 2400, 0.05, 4); },
    matPluck() { [147, 220, 311, 440, 622].forEach((f, i) => { tone(f, f * 0.985, 1.5 - i * 0.2, 'triangle', 0.2 / (1 + i * 0.4), i * 0.018); tone(f * 2, f * 1.9, 0.5, 'sawtooth', 0.03, i * 0.018); }); noise(0.2, 7200, 1600, 0.36, 1); tone(70, 34, 0.5, 'sine', 0.4); },
    matNet() { noise(0.5, 900, 2600, 0.2, 1.2); for (let i = 0; i < 5; i++) noise(0.08, 1600, 700, 0.1, 1.4, 'bandpass', i * 0.1); },
    matWrap() { for (let i = 0; i < 7; i++) { noise(0.09, 2200 + i * 260, 1200, 0.12, 2, 'bandpass', i * 0.04); tone(330 + i * 30, 240, 0.06, 'triangle', 0.05, i * 0.04); } },
    matBarbs() { for (let i = 0; i < 10; i++) { noise(0.05, 7000 - i * 250, 2600, 0.16, 3, 'bandpass', i * 0.014); tone(2300 - i * 90, 1200, 0.05, 'triangle', 0.03, i * 0.014); } },
    matCall() { voice(700, 1250, 0.3, 0.12, 9); voice(1250, 560, 0.5, 0.12, 9, 0.28); for (let i = 0; i < 10; i++) noise(0.02, 4200, 2600, 0.07, 7, 'bandpass', 0.1 + i * 0.06); },
    matScream(s = 1) { voice(760 * s, 1450 * s, 0.3, 0.2, 7); voice(1450 * s, 480 * s, 1.1, 0.2, 7, 0.26); voice(1090 * s, 360 * s, 1, 0.1, 10, 0.3); noise(1.2, 5600, 1400, 0.16, 1.2); tone(92, 46, 1.1, 'sawtooth', 0.16); },
    matWeave() { [110, 139, 165, 208].forEach((f, i) => tone(f, f * 1.9, 3.4, 'triangle', 0.06, i * 0.14)); noise(2.6, 400, 3000, 0.08, 2); },
    matTear() { for (let i = 0; i < 9; i++) noise(0.12, 2600 + i * 420, 900, 0.2, 1.6, 'bandpass', i * 0.05); noise(0.6, 600, 5200, 0.24, 0.9, 'bandpass', 0.1); },
    matSigh() { voice(340, 110, 1.4, 0.1, 5); noise(1.4, 1800, 300, 0.1, 1); },
    // Thole. His own sounds are worn steel, and then nothing at all. Theirs are wet, with a great many voices
    thStep() { noise(0.07, 380, 110, 0.2, 0.8, 'lowpass'); noise(0.05, 2400, 1300, 0.06, 4, 'bandpass', 0.02); tone(310, 250, 0.06, 'square', 0.016, 0.02); },
    thClaw() { noise(0.05, 900, 240, 0.14, 1); noise(0.05, 3200, 1500, 0.06, 4, 'bandpass', 0.015); },
    thScuttle() { for (let i = 0; i < 12; i++) { noise(0.06, 700 + (i % 3) * 240, 200, 0.14, 1, 'bandpass', i * 0.07); noise(0.03, 3400, 1700, 0.06, 4, 'bandpass', i * 0.07 + 0.02); } },
    thSteel() { noise(0.34, 1700, 4600, 0.08, 4); tone(690, 820, 0.3, 'triangle', 0.03); },
    thCut(v = 0) { noise(0.22 + v * 0.05, 4800 - v * 900, 420, 0.3, 1.1); tone(980 - v * 220, 300, 0.2, 'triangle', 0.08); tone(120, 46, 0.26 + v * 0.06, 'sine', 0.36); if (v) noise(0.3, 620, 90, 0.3, 0.8, 'lowpass', 0.04); },
    thStill() { tone(98, 97, 1.1, 'sine', 0.24); tone(294, 293, 0.8, 'triangle', 0.05); noise(0.03, 2600, 1300, 0.18, 3); },
    thRot(v = 0) { noise(0.4 + v * 0.4, 260, 900, 0.18, 2.4); for (let i = 0; i < 5 + v * 5; i++) noise(0.06, 500 + Math.random() * 900, 220, 0.12, 5, 'bandpass', i * 0.07); voice(88, 62, 0.5 + v * 0.4, 0.12, 5); },
    thVoices() { for (let i = 0; i < 7; i++) voice(120 + i * 37 + Math.random() * 20, 96 + i * 26, 0.9 + (i % 3) * 0.2, 0.045, 9, i * 0.07); noise(1.1, 900, 2600, 0.05, 2); },
    thHeave() { voice(150, 70, 0.34, 0.2, 5); noise(0.24, 500, 2200, 0.2, 1); },
    // stone giving way under a great weight
    thFloor() { tone(58, 22, 1.1, 'sine', 0.7); tone(132, 34, 0.3, 'triangle', 0.4); noise(0.9, 900, 60, 0.5, 0.6, 'lowpass'); for (let i = 0; i < 11; i++) noise(0.05 + Math.random() * 0.06, 500 + Math.random() * 1500, 160, 0.13, 3, 'bandpass', 0.05 + i * 0.055 + Math.random() * 0.04); },
    thSlam(v = 0) { tone(v ? 96 : 118, 28, v ? 0.62 : 0.4, 'sine', v ? 0.72 : 0.48); noise(v ? 0.5 : 0.34, 640, 70, 0.46, 0.7, 'lowpass'); for (let i = 0; i < 4 + v * 4; i++) noise(0.05, 1100 + Math.random() * 1100, 320, 0.12, 4, 'bandpass', 0.03 + i * 0.03); },
    thDrag() { noise(0.7, 520, 190, 0.22, 2); for (let i = 0; i < 6; i++) noise(0.07, 1900 - i * 140, 800, 0.08, 5, 'bandpass', i * 0.1); tone(74, 52, 0.6, 'sawtooth', 0.1); },
    thCreak() { for (let i = 0; i < 6; i++) { tone(210 + i * 34, 180 + i * 40, 0.07, 'sawtooth', 0.04, i * 0.09); noise(0.03, 1900, 800, 0.16, 5, 'bandpass', i * 0.09); } voice(70, 120, 0.6, 0.1, 6); },
    thHiss() { noise(0.6, 1200, 4400, 0.12, 1.6); voice(180, 340, 0.6, 0.08, 8); },
    thLeap() { noise(0.4, 380, 2600, 0.28, 0.9); voice(130, 300, 0.4, 0.2, 6); },
    thTumble() { for (let i = 0; i < 5; i++) { noise(0.09, 560 - i * 60, 120, 0.26 - i * 0.03, 0.8, 'lowpass', i * 0.12); noise(0.06, 2300, 1100, 0.09, 4, 'bandpass', i * 0.12 + 0.03); } },
    thTear(v = 0) { noise(0.2, 5200, 600, 0.28, 1.3); noise(0.16, 900, 300, 0.2, 3, 'bandpass', 0.05); tone(140, 52, 0.22 + v * 0.1, 'sine', 0.3 + v * 0.1); },
    thGather(v = 1) { [82, 123, 165].forEach((f, i) => tone(f, f * (1.2 + v * 0.2), 0.7 + v * 0.4, 'triangle', 0.08, i * 0.06)); noise(0.7 + v * 0.4, 300, 1500 + v * 700, 0.1, 2); for (let i = 0; i < 4 + v * 2; i++) noise(0.06, 700 + i * 160, 300, 0.09, 5, 'bandpass', i * 0.12); },
    thThrow() { for (let i = 0; i < 5; i++) { noise(0.16, 700, 2600, 0.15, 1.2, 'bandpass', i * 0.05); tone(180 + i * 24, 420, 0.16, 'triangle', 0.05, i * 0.05); } voice(160, 90, 0.4, 0.16, 5); },
    thOrb() { for (let i = 0; i < 5; i++) { tone(150 + i * 9, 60, 0.24, 'sine', 0.2, i * 0.05); noise(0.16, 900, 200, 0.16, 1, 'bandpass', i * 0.05); } },
    thCall() { voice(96, 190, 0.5, 0.22, 5); voice(190, 120, 1, 0.22, 5, 0.45); [110, 147, 196, 220].forEach((f, i) => tone(f, f * 1.12, 1.4, 'triangle', 0.05, i * 0.1)); },
    thHome(i = 0) { tone(196 + i * 30, 98, 0.26, 'triangle', 0.14); noise(0.22, 2600, 500, 0.2, 1.2); tone(90, 40, 0.3, 'sine', 0.3, 0.12); },
    thSnap() { tone(1480, 190, 0.28, 'triangle', 0.16); noise(0.12, 5600, 900, 0.3, 1.4); voice(420, 190, 0.5, 0.06, 9, 0.05); },
    thBolts() { for (const d of [0, 0.03]) { noise(0.34, 3600, 300, 0.26, 0.9, 'bandpass', d); tone(620, 90, 0.34, 'sawtooth', 0.12, d); } tone(84, 34, 0.5, 'sine', 0.5); },
    thHands() { for (let i = 0; i < 9; i++) { noise(0.12, 380 + i * 50, 120, 0.22, 1.4, 'bandpass', i * 0.035); voice(170 + i * 22, 110, 0.2, 0.04, 8, i * 0.035); } tone(70, 38, 0.6, 'sine', 0.4); },
    thHush() { noise(0.5, 2600, 90, 0.2, 0.8, 'lowpass'); tone(330, 40, 0.5, 'sine', 0.2); },
    thBlast(k = 1) { tone(130, 24, 1.1, 'sine', 0.8 * k); noise(1, 2600, 70, 0.6 * k, 0.6, 'lowpass'); noise(0.5, 5600, 900, 0.22 * k, 1); for (let i = 0; i < 5; i++) voice(300 + i * 60, 110, 0.9, 0.05 * k, 8, i * 0.04); },
    thCharge() { [55, 82, 110, 165].forEach((f, i) => tone(f, f * 2.1, 2.4, 'sawtooth', 0.05, i * 0.1)); noise(2.4, 200, 2800, 0.12, 2); for (let i = 0; i < 8; i++) tone(120 + i * 18, 70, 0.18, 'sine', 0.16 + i * 0.02, 0.2 + i * 0.28); },
    thBeam() { tone(110, 98, 1.7, 'sawtooth', 0.2); tone(165, 147, 1.7, 'square', 0.07); noise(1.8, 2600, 1300, 0.34, 0.7); noise(1.8, 320, 160, 0.4, 0.8, 'lowpass'); for (let i = 0; i < 6; i++) voice(240 + i * 70, 190 + i * 50, 1.6, 0.04, 9); },
    thRoar() { voice(84, 150, 0.4, 0.34, 4); voice(150, 56, 1.4, 0.34, 4, 0.35); for (let i = 0; i < 8; i++) voice(190 + i * 58, 130 + i * 30, 1.2, 0.05, 8, 0.2 + i * 0.05); noise(1.5, 900, 180, 0.28, 0.8); tone(58, 34, 1.4, 'sine', 0.4); },
    thLost() { for (let i = 0; i < 4; i++) voice(340 + i * 90, 150 + i * 20, 0.5, 0.06, 8, i * 0.04); noise(0.3, 700, 160, 0.2, 1.4); },
    thTorch() { noise(0.4, 500, 2400, 0.16, 0.9); tone(147, 220, 0.4, 'triangle', 0.06); },
    thLet(i = 0) { const f = [392, 440, 523, 587, 659, 784][Math.floor(i / 3) % 6]; tone(f, f * 1.01, 1.2, 'sine', 0.07); tone(f * 2, f * 2, 0.7, 'triangle', 0.015, 0.05); },
    thLay() { noise(0.2, 420, 100, 0.22, 0.8, 'lowpass'); noise(0.5, 2100, 1300, 0.06, 5, 'bandpass', 0.08); tone(196, 195, 1.8, 'sine', 0.1, 0.1); tone(294, 293, 1.6, 'sine', 0.07, 0.2); },
    // Ashfang, once he starts to move. A gallop and his breath; claws dug in; tearing through; raking; the bars; off them; shaking
    ashRun() { for (let i = 0; i < 9; i++) { noise(0.07, 320, 90, 0.2, 0.8, 'lowpass', i * 0.12); if (i % 3 === 0) noise(0.16, 900, 1500, 0.06, 2, 'bandpass', i * 0.12 + 0.04); } },
    ashDig() { noise(0.5, 2600, 500, 0.2, 1.2); for (let i = 0; i < 4; i++) noise(0.08, 4200 - i * 500, 1600, 0.08, 5, 'bandpass', i * 0.07); },
    ashCut() { noise(0.34, 500, 4200, 0.3, 0.9); voice(170, 90, 0.35, 0.2, 10); tone(120, 46, 0.3, 'sine', 0.3); },
    ashRake() { for (let i = 0; i < 3; i++) noise(0.16, 5200 - i * 900, 700, 0.22, 1.4, 'bandpass', i * 0.035); noise(0.3, 900, 120, 0.28, 0.8); tone(86, 36, 0.3, 'sine', 0.34); },
    ashCling() { [330, 415, 622].forEach((f, i) => tone(f, f * 0.96, 0.4 - i * 0.08, 'square', 0.04, i * 0.02)); for (let i = 0; i < 5; i++) noise(0.05, 3400 - i * 300, 1500, 0.14, 4, 'bandpass', i * 0.05); tone(90, 44, 0.25, 'sine', 0.3); },
    ashBound() { voice(140, 260, 0.5, 0.2, 9); noise(0.55, 300, 1500, 0.26, 0.8); for (let i = 0; i < 4; i++) noise(0.05, 2800, 1300, 0.1, 4, 'bandpass', i * 0.04); },
    ashShake() { noise(0.1, 1500, 400, 0.16, 0.9); noise(0.05, 5200, 3000, 0.05, 3, 'bandpass', 0.03); },
    ashHowl() { voice(240, 420, 0.5, 0.18, 7); voice(420, 260, 0.9, 0.16, 7, 0.45); },
    rattle() { noise(0.06, 2600, 1800, 0.08, 6); tone(340 + Math.random() * 80, 300, 0.05, 'square', 0.03); },
    collapse() { noise(0.6, 900, 80, 0.4, 0.6, 'lowpass'); tone(70, 30, 0.5, 'sine', 0.5); noise(0.3, 3000, 1500, 0.12, 4, 'bandpass', 0.05); },
    feedStart() { voice(140, 90, 0.5, 0.12, 4); },
    chew() { noise(0.07, 700, 300, 0.12, 1.5); },
    torchOut() { noise(0.25, 1200, 200, 0.12, 0.8, 'lowpass'); },
    packHowl() { voice(330, 560, 0.45, 0.13, 8); voice(560, 300, 0.8, 0.12, 8, 0.42); voice(420, 690, 0.5, 0.05, 9, 0.1); },
    // v: which light in the chain, so the four swings sound different
    // (v: which light in the chain; the scythe's are lower and wider, the gloam blade's brighter)
    swing(v = 0) {
      const j = job(), up = 1 - v * 0.05;
      if (j === 'mourn') swish({ dur: 0.24 + v * 0.02, f0: 420, fp: 2300 * up, f1: 520, q: 1.8, vol: 0.5, pan: 0.8, peak: 0.5 });
      else swish({ dur: 0.16 + v * 0.015, fp: (j === 'gloam' ? 4200 : 3800) * up, vol: 0.45 + v * 0.03 });
    },
    swingHeavy() { swish({ dur: 0.34, f0: 300, fp: 1500, f1: 400, q: 1.1, vol: 0.7 }); thump({ t: 0.12, f0: 110, f1: 40, dur: 0.2, vol: 0.25 }); },
    // the hunter's heavy attack, by job: a heavy cut, a scythe's reap, or a cut that leaves dark fire
    slashHeavy() {
      const j = job();
      if (j === 'mourn') { swish({ dur: 0.55, f0: 220, fp: 900, f1: 180, q: 2.4, vol: 1.3, pan: 1, peak: 0.6 }); swish({ dur: 0.5, f0: 1400, fp: 5200, f1: 1200, q: 3, vol: 0.12, pan: 1, peak: 0.6 }); return; }
      sounds.swingHeavy();
      if (j === 'gloam') { burst({ t: 0.1, dur: 0.55, f: 600, f1: 200, type: 'lowpass', vol: 0.26 }); for (let i = 0; i < 8; i++) burst({ t: 0.12 + Math.random() * 0.45, dur: 0.012, f: 3000 + Math.random() * 3000, q: 3, vol: 0.15 }); }
    },
    hit() { noise(0.08, 900, 300, 0.32, 0.8, 'lowpass'); tone(170, 60, 0.1, 'triangle', 0.3); },
    crit() { noise(0.1, 1400, 300, 0.4, 0.8, 'lowpass'); tone(170, 50, 0.14, 'triangle', 0.4); tone(1300, 650, 0.12, 'square', 0.07); },
    slam() { tone(120, 30, 0.5, 'sine', 0.8); noise(0.4, 600, 80, 0.5, 0.7, 'lowpass'); },
    land() { tone(95, 40, 0.16, 'sine', 0.3); noise(0.1, 420, 120, 0.16, 0.8, 'lowpass'); },
    dash() { noise(0.16, 600, 2600, 0.18, 2); },
    skid() { noise(0.2, 2600, 800, 0.1, 1.6); noise(0.14, 300, 120, 0.12, 0.7, 'lowpass'); },
    perfect() { tone(880, 1760, 0.25, 'sine', 0.25); tone(1320, 2640, 0.3, 'sine', 0.14, 0.05); },
    hurt() { tone(220, 90, 0.2, 'sawtooth', 0.22); noise(0.15, 500, 150, 0.3, 0.8, 'lowpass'); },
    roar() { tone(95, 45, 1.2, 'sawtooth', 0.4); tone(143, 60, 1.1, 'square', 0.13); noise(1.1, 420, 140, 0.3, 0.8); },
    howl() { tone(300, 520, 0.5, 'sawtooth', 0.1); tone(520, 250, 0.9, 'sawtooth', 0.1, 0.5); },
    tell() { tone(700, 700, 0.07, 'square', 0.05); },
    gold() { tone(1400, 1400, 0.14, 'triangle', 0.16); tone(2100, 2100, 0.14, 'triangle', 0.08, 0.05); },
    skill() { noise(0.3, 3000, 400, 0.28, 3); tone(520, 150, 0.3, 'sawtooth', 0.1); },
    potion() { tone(400, 800, 0.25, 'sine', 0.2); },
    // k: how worn the part is. It cracks lower as it gives.
    chip(k = 0) { tone(1500 - k * 700, 900 - k * 400, 0.05, 'square', 0.05); noise(0.05, 5200 - k * 2400, 2400, 0.12, 0.8, 'highpass'); },
    'break'() { noise(0.3, 3000, 900, 0.5, 0.5, 'highpass'); tone(900, 200, 0.3, 'square', 0.18); },
    stagger() { tone(200, 50, 0.6, 'square', 0.25); noise(0.3, 800, 100, 0.3, 0.7, 'lowpass'); },
    death() { noise(0.25, 500, 100, 0.25, 0.8, 'lowpass'); tone(140, 40, 0.25, 'sine', 0.25); },
    ui() { tone(600, 900, 0.06, 'square', 0.06); },
    // the hunter's kit: each has a shape of its own
    blink() { noise(0.2, 2400, 160, 0.24, 1.1); tone(300, 70, 0.22, 'sine', 0.22); tone(90, 420, 0.16, 'triangle', 0.12, 0.07); },
    vital() { noise(0.07, 5200, 2600, 0.2, 3); noise(0.16, 1500, 4200, 0.16, 2.4, 'bandpass', 0.02); tone(820, 1500, 0.12, 'triangle', 0.1); },
    // a parry and cut back: two blades meet, a scrape off, then the answering cut
    riposte() { burst({ dur: 0.025, f: 7000, type: 'highpass', vol: 0.45 }); ring({ f: 1900, dur: 1.1, vol: 0.11, parts: [1, 1.48, 2.76, 4.07, 5.4], bend: 0.99 }); scrape({ t: 0.04, dur: 0.2, f0: 4200, f1: 2400, vol: 0.1 }); swish({ t: 0.12, dur: 0.22, f0: 500, fp: 2600, f1: 500, q: 1.3, vol: 0.6, pan: 0.8 }); tone(120, 46, 0.4, 'sine', 0.3, 0.14); },
    spin(i = 0) { swish({ dur: 0.2, f0: 600, fp: 2400 + (i % 2) * 500, f1: 700, q: 1.6, vol: 0.45, pan: 1 }); },
    backHit() { tone(2300, 1250, 0.07, 'triangle', 0.09); noise(0.05, 5200, 2600, 0.1, 3); },
    // bonds: half a hit taken by a champion, a burst of fire, and a death refused
    bondBlock() { tone(160, 70, 0.22, 'triangle', 0.22); noise(0.14, 700, 220, 0.2, 1); },
    bondFire() { noise(0.4, 900, 160, 0.3, 0.7, 'lowpass'); noise(0.3, 2600, 900, 0.1, 1.2); tone(90, 44, 0.35, 'sine', 0.3); },
    bondStay() { [98, 147, 196, 294].forEach((f, i) => tone(f, f * 1.02, 1.3 - i * 0.15, 'triangle', 0.14, i * 0.05)); noise(0.9, 200, 2600, 0.16, 1.2); tone(60, 34, 0.8, 'sine', 0.5); },
    // the road: doors, gatestones, seals, the fire, spikes
    doors() { [196, 294, 392].forEach((f, i) => tone(f, f * 1.01, 1 - i * 0.2, 'sine', 0.1, i * 0.1)); noise(0.8, 300, 1900, 0.08, 1.5); },
    gift() { [523, 784, 1047].forEach((f, i) => tone(f, f, 0.4, 'triangle', 0.09, i * 0.07)); noise(0.3, 2600, 6000, 0.04, 2); },
    stoneOpen() { tone(120, 420, 0.3, 'sawtooth', 0.07); noise(0.35, 500, 3400, 0.16, 2.2); tone(70, 46, 0.4, 'sine', 0.3, 0.05); },
    stoneCrack() { noise(0.08, 6200, 2200, 0.24, 2.4); tone(1400, 520, 0.12, 'triangle', 0.08); noise(0.16, 900, 300, 0.12, 1, 'bandpass', 0.04); },
    stoneBreak() { noise(0.5, 7000, 700, 0.4, 0.9); [880, 1245, 1661, 2217].forEach((f, i) => tone(f, f * 0.8, 0.5 - i * 0.07, 'triangle', 0.08, i * 0.03)); tone(90, 28, 0.7, 'sine', 0.7); },
    marked() { voice(120, 74, 0.8, 0.2, 4); tone(61, 41, 0.9, 'sine', 0.4); noise(0.5, 260, 900, 0.1, 1.2); },
    sealOn(n = 0) { tone(220 + n * 44, 330 + n * 66, 0.4, 'sine', 0.14); tone(440 + n * 88, 440 + n * 88, 0.5, 'triangle', 0.05, 0.06); },
    tide(k = 1) { noise(1.3, 240, 620, 0.3 * k, 0.6, 'lowpass'); noise(1.1, 1500, 2600, 0.06 * k, 1.2); tone(52, 43, 1.2, 'sawtooth', 0.08 * k); },
    spikeTell() { for (let i = 0; i < 3; i++) { noise(0.04, 2600, 1500, 0.1, 5, 'bandpass', i * 0.09); tone(300 - i * 30, 240, 0.05, 'square', 0.025, i * 0.09); } },
    spikeUp() { noise(0.1, 6400, 1800, 0.28, 1.6); tone(1750, 1400, 0.22, 'triangle', 0.07); tone(130, 48, 0.2, 'sine', 0.36); },
    // Eschar. Silver is steel and weight, crystal is glass, and the light is a choir
    esStep() { tone(74, 36, 0.2, 'sine', 0.26); noise(0.12, 420, 120, 0.16, 0.8, 'lowpass'); noise(0.04, 2400, 1200, 0.04, 4, 'bandpass', 0.03); },
    esBreath() { voice(70, 52, 0.7, 0.12, 3); noise(0.7, 500, 1500, 0.09, 1.4); },
    esBend() { for (let i = 0; i < 5; i++) noise(0.03, 900 + Math.random() * 900, 400, 0.13, 6, 'bandpass', i * 0.09 + Math.random() * 0.03); voice(62, 94, 0.5, 0.1, 4); },
    esDrag() { noise(0.6, 1500, 2600, 0.1, 5); tone(410, 520, 0.5, 'triangle', 0.025); noise(0.5, 300, 160, 0.12, 1); },
    esChime() { [1, 1.5, 2.67].forEach((k, i) => tone(1046 * k, 1040 * k, 0.5 - i * 0.1, 'sine', 0.045, i * 0.06)); noise(0.25, 6200, 8000, 0.03, 3); },
    esCut(v = 0) {
      if (v) { noise(0.2, 7200, 2200, 0.24, 1.3); [2093, 3136, 4186].forEach((f, i) => tone(f, f * 0.82, 0.3 - i * 0.06, 'sine', 0.05, i * 0.015)); tone(160, 60, 0.18, 'sine', 0.22); } else { noise(0.32, 3600, 300, 0.36, 1); tone(620, 210, 0.26, 'triangle', 0.09); tone(104, 38, 0.36, 'sine', 0.44); }
    },
    esSlam(v = 0) { tone(v ? 90 : 112, 26, v ? 0.7 : 0.42, 'sine', v ? 0.74 : 0.46); noise(v ? 0.55 : 0.34, 560, 64, 0.46, 0.7, 'lowpass'); noise(0.07, 3400, 1300, 0.16, 2); if (v) for (let i = 0; i < 6; i++) noise(0.05, 900 + Math.random() * 900, 300, 0.1, 4, 'bandpass', 0.05 + i * 0.04); },
    esGrow() { for (let i = 0; i < 9; i++) { const t = i * 0.035 + Math.random() * 0.03, f = 1800 + Math.random() * 2600; tone(f, f * 1.12, 0.09, 'sine', 0.035, t); noise(0.03, f * 1.6, f, 0.07, 6, 'bandpass', t); } },
    esStrain() { for (let i = 0; i < 6; i++) tone(2300 + i * 190, 2500 + i * 240, 0.06, 'triangle', 0.028, i * 0.07); noise(0.45, 5000, 7600, 0.04, 5); },
    esShatter(v = 0) { noise(v ? 0.55 : 0.3, 8200, 900, v ? 0.4 : 0.24, 0.9); for (let i = 0; i < (v ? 9 : 4); i++) { const f = 1300 + Math.random() * 3200; tone(f, f * 0.7, 0.2 + Math.random() * 0.25, 'triangle', 0.045, i * 0.022); } tone(v ? 130 : 170, 44, v ? 0.4 : 0.2, 'sine', v ? 0.44 : 0.24); },
    esGrip() { noise(0.05, 2400, 900, 0.2, 2); tone(230, 120, 0.12, 'triangle', 0.1); },
    esUnhook(v = 0) { noise(0.09, 1500, 420, 0.32, 1.6); noise(0.2, 700, 180, 0.2, 1, 'bandpass', 0.03); tone(v ? 520 : 980, v ? 660 : 1300, 0.35, 'triangle', 0.06, 0.04); },
    esStow(v = 0) { tone(v ? 84 : 120, 32, v ? 0.6 : 0.36, 'sine', v ? 0.6 : 0.36); noise(0.07, 1900, 700, 0.3, 2); noise(0.07, 1700, 600, 0.22, 2, 'bandpass', 0.09); if (v) noise(0.4, 480, 80, 0.36, 0.8, 'lowpass', 0.02); else tone(1568, 1500, 0.5, 'sine', 0.05); },
    esLeap() { noise(0.3, 300, 1700, 0.26, 1); voice(92, 150, 0.3, 0.2, 4); },
    esSnip() { noise(0.1, 6400, 2400, 0.34, 1.6); noise(0.1, 5200, 1800, 0.3, 1.6, 'bandpass', 0.02); tone(1760, 1200, 0.3, 'triangle', 0.09); tone(120, 40, 0.3, 'sine', 0.4); },
    esWhirl(i = 0) { noise(0.46, 500 + i * 160, 2600 + i * 500, 0.32, 1.1); tone(92 + i * 12, 46, 0.4, 'sine', 0.34); tone(700 + i * 90, 420, 0.3, 'triangle', 0.05); },
    esTear() { noise(0.5, 900, 240, 0.28, 1.6); noise(0.3, 2600, 700, 0.12, 3, 'bandpass', 0.1); voice(120, 72, 0.6, 0.2, 5); },
    esFlare() { noise(0.7, 400, 2400, 0.26, 0.8); tone(60, 130, 0.6, 'sawtooth', 0.1); voice(96, 190, 0.6, 0.16, 5); },
    esFire(v = 1) { noise(0.9 + v * 0.35, 2600, 150, 0.36 + v * 0.06, 0.6, 'lowpass'); noise(0.5 + v * 0.3, 5200, 1500, 0.1, 1.2, 'bandpass', 0.05); tone(82, 28, 0.8, 'sine', 0.6); },
    esInhale() { noise(1.6, 160, 3000, 0.3, 1); voice(44, 110, 1.6, 0.18, 3); tone(50, 96, 1.6, 'sine', 0.2); },
    esHush() { tone(196, 194, 1.2, 'sine', 0.08); tone(294, 293, 1, 'sine', 0.04, 0.05); },
    esRoar(v = 1) { voice(70, 168, 0.35, 0.36 * v, 4); voice(168, 48, 1.5, 0.38 * v, 4, 0.3); for (let i = 0; i < 6; i++) voice(240 + i * 66, 120 + i * 24, 1.3, 0.05 * v, 8, 0.15 + i * 0.05); noise(1.6, 1100, 160, 0.3 * v, 0.8); tone(54, 30, 1.6, 'sine', 0.46 * v); },
    esMoan(v = 1) { voice(190, 74, 0.9, 0.24 * v, 5); voice(286, 118, 0.7, 0.1 * v, 8, 0.05); noise(0.6, 900, 260, 0.1 * v, 1.2); },
    esHeart() { tone(62, 34, 0.18, 'sine', 0.6); tone(54, 30, 0.22, 'sine', 0.46, 0.17); },
    esRip(v = 0) { noise(0.16, 1600, 380, 0.46, 1.3); noise(0.4, 620, 130, 0.36, 1, 'lowpass', 0.03); for (let i = 0; i < 4; i++) noise(0.035, 2100 + Math.random() * 1300, 700, 0.2, 5, 'bandpass', i * 0.04); tone(v ? 84 : 110, 32, 0.4, 'sine', 0.5); },
    esPeel() { noise(1.5, 320, 900, 0.1, 2); for (let i = 0; i < 7; i++) noise(0.05, 700 + Math.random() * 700, 300, 0.09, 4, 'bandpass', 0.1 + i * 0.19); },
    esClang(v = 0) { const k = v ? [1480, 2960, 4430] : [330, 742, 1190]; k.forEach((f, i) => tone(f, f * 0.985, (v ? 0.5 : 0.9) - i * 0.15, 'triangle', 0.1 / (i + 1))); noise(0.07, v ? 6400 : 3200, 1200, 0.3, 1.4); noise(0.06, 2600, 900, 0.14, 2, 'bandpass', 0.16); },
    esFlap() { noise(0.34, 620, 130, 0.26, 0.8, 'lowpass'); noise(0.22, 2600, 1100, 0.05, 1.4, 'bandpass', 0.04); },
    esGust(v = 0) { noise(0.5 + v * 0.25, 1500, 120, 0.4 + v * 0.1, 0.6, 'lowpass'); noise(0.4, 3200, 800, 0.14, 1, 'bandpass', 0.02); tone(70, 34, 0.4, 'sine', 0.3 + v * 0.12); },
    esWhoosh() { noise(1.3, 2600, 90, 0.66, 0.5, 'lowpass'); noise(0.9, 5200, 700, 0.22, 0.9); tone(64, 26, 1, 'sine', 0.74); for (let i = 0; i < 5; i++) noise(0.05, 2400, 900, 0.09, 4, 'bandpass', 0.25 + i * 0.07); },
    esFlutter() { for (let i = 0; i < 8; i++) noise(0.09, 900 - i * 50, 200, 0.22 - i * 0.02, 0.9, 'lowpass', i * 0.1); },
    esDive() { noise(0.6, 900, 5200, 0.22, 1.2); tone(220, 640, 0.55, 'sine', 0.06); },
    esSweep() { noise(1, 4200, 260, 0.5, 0.7); tone(150, 46, 0.9, 'sawtooth', 0.14); tone(76, 30, 0.9, 'sine', 0.5); for (let i = 0; i < 3; i++) tone(1320 + i * 440, 700 + i * 200, 0.7, 'triangle', 0.035, i * 0.05); },
    esChoir() { [196, 247, 294, 392, 494].forEach((f, i) => { tone(f, f * 1.003, 1.7, 'sine', 0.05, i * 0.07); tone(f * 2.01, f * 2, 1.2, 'triangle', 0.012, i * 0.07 + 0.1); }); noise(1.4, 2600, 4200, 0.02, 3); },
    esCreep() { for (let i = 0; i < 8; i++) tone(880 * Math.pow(2, i * 2 / 12), 890 * Math.pow(2, i * 2 / 12), 0.16, 'sine', 0.022, i * 0.07); noise(0.7, 900, 3000, 0.05, 2); },
    esFeather(i = 0) { const f = [784, 880, 988, 1175, 1319, 1568, 1760][i % 7]; tone(f, f * 1.01, 0.3, 'sine', 0.06); noise(0.12, 5200, 7600, 0.03, 3); },
    esLight(v = 0) { const k = v ? 1.5 : 1; [392, 587, 784, 1175].forEach((f, i) => tone(f, f * 1.02, 0.5 * k, 'sine', 0.06 * k, i * 0.012)); noise(0.45 * k, 1200, 6200, 0.16 * k, 1); tone(120, 40, 0.4 * k, 'sine', 0.4 * k); if (v > 1) noise(1.5, 700, 5200, 0.3, 0.8); },
    esTumble() { tone(96, 30, 0.6, 'sine', 0.62); noise(0.5, 620, 80, 0.4, 0.8, 'lowpass'); for (let i = 0; i < 3; i++) noise(0.06, 2400, 900, 0.12, 2.4, 'bandpass', 0.14 + i * 0.12); },
    esSnap() { noise(0.1, 2600, 600, 0.46, 1.4); tone(330, 96, 0.25, 'square', 0.1); noise(0.3, 1300, 240, 0.2, 1, 'bandpass', 0.05); },
    esWind() { noise(2, 420, 900, 0.09, 1); noise(1.6, 1500, 2300, 0.03, 2, 'bandpass', 0.3); },
    esFlower(v = 0) { if (v) [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 1.4, 'sine', 0.06, i * 0.16)); else { tone(1319, 660, 0.5, 'sine', 0.06); noise(0.6, 1500, 4200, 0.08, 1.4, 'bandpass', 0.06); } },
    esBurn() { noise(2.4, 300, 2400, 0.4, 0.5, 'lowpass'); noise(2.2, 2600, 5200, 0.09, 1.2, 'bandpass', 0.2); tone(48, 70, 2, 'sawtooth', 0.12); },
    esMend() { [262, 330, 392, 494, 587, 784].forEach((f, i) => { tone(f, f, 2.2, 'sine', 0.06, i * 0.2); tone(f * 2, f * 2, 1.4, 'triangle', 0.012, i * 0.2 + 0.1); }); noise(2.4, 1800, 5200, 0.035, 1.6); },
    // gear and the Forge
    salt(v) { if (v) { tone(900, 1300, 0.09, 'triangle', 0.04); tone(1700, 1900, 0.07, 'sine', 0.025, 0.05); return; } tone(2100, 2700, 0.07, 'sine', 0.035); tone(3200, 3500, 0.05, 'sine', 0.02, 0.03); },
    feral() { noise(0.16, 3200, 600, 0.34, 1); for (let i = 0; i < 3; i++) noise(0.07, 4200, 1400, 0.2, 2, 'bandpass', 0.03 + i * 0.05); tone(110, 40, 0.3, 'sine', 0.32); },
    greatToll() { [131, 196, 262, 392].forEach((f, i) => tone(f, f * 0.995, 1.6 - i * 0.25, 'sine', 0.2 / (1 + i * 0.5))); noise(0.1, 2600, 900, 0.18, 1); },
    oathbreak() { noise(0.14, 1200, 5600, 0.24, 1.4); tone(220, 110, 0.25, 'triangle', 0.14); },
    oathbreakLit() { noise(0.14, 1200, 5600, 0.26, 1.4); [523, 784, 1047, 1568].forEach((f, i) => tone(f, f, 0.4, 'triangle', 0.08, i * 0.03)); tone(110, 40, 0.4, 'sine', 0.3); },
    widowLine() { noise(0.1, 6000, 2400, 0.16, 3, 'bandpass'); tone(1760, 880, 0.18, 'sine', 0.06); tone(160, 70, 0.2, 'sine', 0.18); },
    thread(n = 1) { const f = 1046 + n * 130; tone(f, f * 1.05, 0.08, 'sine', 0.03); },
    cinch(n = 1) { noise(0.08, 5200, 2000, 0.16, 3, 'bandpass'); tone(700 + n * 90, 300, 0.14, 'triangle', 0.08); },
    lastWatch() { noise(0.8, 600, 2600, 0.16, 0.8); tone(98, 196, 0.5, 'sawtooth', 0.06); [392, 523, 659].forEach((f, i) => tone(f, f, 0.6, 'sine', 0.04, 0.05 + i * 0.04)); },
    bloodwing() { noise(0.4, 900, 4200, 0.26, 0.8); for (let i = 0; i < 4; i++) noise(0.05, 5200, 7600, 0.05, 3, 'bandpass', i * 0.06); tone(140, 60, 0.35, 'sine', 0.26); },
    gearBite() { noise(0.12, 2600, 500, 0.3, 1); noise(0.22, 700, 160, 0.26, 0.8, 'lowpass', 0.03); tone(120, 46, 0.24, 'sine', 0.24); },
    gearHush() { tone(196, 194, 0.5, 'sine', 0.06); noise(0.2, 500, 240, 0.05, 2); },
    gearKnock() { [196, 294, 396, 530].forEach((f, i) => tone(f, f * 0.99, 1 - i * 0.16, 'sine', 0.17 / (1 + i * 0.6))); noise(0.06, 3600, 1200, 0.22, 1); },
    gearOath() { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.26, 'triangle', 0.08, i * 0.035)); noise(0.16, 2400, 7000, 0.07, 4); },
    gearHelm() { tone(880, 900, 0.3, 'sine', 0.05); noise(0.12, 5200, 2600, 0.06, 5, 'bandpass'); },
    gearHide() { noise(0.2, 900, 240, 0.28, 0.9); tone(150, 70, 0.2, 'triangle', 0.2); },
    gearPlate() { tone(147, 147, 0.5, 'triangle', 0.08); noise(0.05, 1800, 900, 0.1, 2); },
    gearBlock() { [262, 393, 530].forEach((f, i) => tone(f, f * 0.985, 0.5 - i * 0.1, 'triangle', 0.14 / (i + 1))); noise(0.07, 4400, 1300, 0.26, 1); },
    gearLeash() { for (let i = 0; i < 3; i++) noise(0.04, 3200 - i * 300, 1900, 0.08, 5, 'bandpass', i * 0.04); tone(110, 165, 0.18, 'sawtooth', 0.05); },
    gearChain() { noise(0.05, 3800, 2400, 0.1, 5, 'bandpass'); tone(620, 480, 0.1, 'triangle', 0.06); },
    gearSun(n = 1) { tone(330 + n * 82, 330 + n * 82, 0.4, 'triangle', 0.09); tone(660 + n * 164, 660 + n * 164, 0.25, 'sine', 0.04, 0.02); },
    gearSunOut() { [988, 784, 659, 494].forEach((f, i) => tone(f, f * 1.02, 0.3, 'triangle', 0.08, i * 0.04)); noise(0.3, 5200, 900, 0.1, 2); },
    forge() { for (const t of [0, 0.26, 0.52]) { noise(0.06, 5200, 1500, 0.32, 1, 'bandpass', t); tone(740, 730, 0.4, 'triangle', 0.1, t); tone(92, 50, 0.16, 'sine', 0.3, t); } [392, 587, 784].forEach((f, i) => tone(f, f, 0.8, 'sine', 0.08, 0.74 + i * 0.07)); },
    wear() { noise(0.1, 1400, 500, 0.14, 1.2); tone(520, 560, 0.14, 'triangle', 0.06, 0.06); },
    // The Living Sheath: breath through teeth, scales on scales, wet mud, and old iron. Its drone is low and
    // never quite in tune.
    spHiss(v = 0) { const k = [0.7, 1, 1.4][v]; noise(0.5 * k + 0.2, 5200, 3600, 0.16 * k, 2.2, 'bandpass'); noise(0.4 * k + 0.1, 8200, 6400, 0.06 * k, 3, 'bandpass', 0.04); if (v) tone(92, 70, 0.6 * k, 'sawtooth', 0.05 * k); },
    spTongue() { for (let i = 0; i < 3; i++) noise(0.03, 6400, 5200, 0.05, 5, 'bandpass', i * 0.07); },
    spScales() { for (let i = 0; i < 7; i++) noise(0.06, 1800 + i * 120, 900, 0.07, 3, 'bandpass', i * 0.05); noise(0.5, 300, 900, 0.06, 1); },
    spRattle() { for (let i = 0; i < 12; i++) noise(0.025, 3600, 2400, 0.07, 6, 'bandpass', i * 0.035); },
    spHood() { noise(0.25, 700, 2400, 0.14, 1.2); tone(140, 220, 0.2, 'triangle', 0.04); noise(0.12, 3400, 1600, 0.05, 3, 'bandpass', 0.08); },
    spBite() { noise(0.06, 3200, 900, 0.36, 1.4); tone(220, 90, 0.12, 'square', 0.08); tone(80, 40, 0.18, 'sine', 0.3); },
    spWhip() { noise(0.32, 600, 4800, 0.26, 1); noise(0.08, 2800, 900, 0.18, 2, 'bandpass', 0.24); tone(96, 40, 0.3, 'sine', 0.3, 0.22); },
    spSlam() { tone(70, 24, 0.8, 'sine', 0.7); noise(0.6, 800, 70, 0.48, 0.7, 'lowpass'); for (let i = 0; i < 5; i++) noise(0.05, 1100 + Math.random() * 700, 400, 0.12, 3, 'bandpass', 0.05 + i * 0.05); noise(0.5, 600, 200, 0.12, 1, 'lowpass', 0.15); },
    spThud() { tone(60, 30, 0.6, 'sine', 0.55); noise(0.5, 500, 90, 0.3, 0.8, 'lowpass'); noise(0.4, 1200, 300, 0.08, 1, 'bandpass', 0.1); },
    spSpray() { noise(0.7, 2400, 900, 0.2, 1.4, 'bandpass'); for (let i = 0; i < 10; i++) noise(0.04, 2600 + Math.random() * 2000, 1200, 0.05, 4, 'bandpass', 0.1 + i * 0.06); },
    spSpurt() { noise(0.25, 900, 2600, 0.2, 1.4); for (let i = 0; i < 5; i++) noise(0.03, 3000 + i * 300, 1800, 0.06, 5, 'bandpass', 0.05 + i * 0.05); },
    spSizzle() { noise(0.3, 5200, 4400, 0.04, 4, 'bandpass'); },
    spDig() { noise(0.7, 400, 120, 0.4, 0.8, 'lowpass'); tone(52, 30, 0.6, 'sine', 0.4); for (let i = 0; i < 6; i++) noise(0.05, 900 + Math.random() * 500, 300, 0.1, 2, 'bandpass', 0.06 + i * 0.07); },
    spBurst(v = 0) { tone(74 - v * 10, 26, 0.6 + v * 0.3, 'sine', 0.6 + v * 0.15); noise(0.45 + v * 0.2, 900, 90, 0.44, 0.7, 'lowpass'); for (let i = 0; i < 7; i++) noise(0.05, 1200 + Math.random() * 900, 400, 0.12, 3, 'bandpass', 0.04 + i * 0.05); },
    // the sword
    spGrind() { noise(0.6, 2600, 4800, 0.08, 6, 'bandpass'); tone(330, 360, 0.5, 'sawtooth', 0.025); },
    spSwing(v = 0) { noise(0.42 + v * 0.18, 4200, 220, 0.42 + v * 0.1, 0.8); tone(150 - v * 30, 44, 0.4 + v * 0.2, 'sine', 0.36 + v * 0.1); tone(660, 300, 0.25, 'triangle', 0.04); },
    spLunge() { noise(0.5, 600, 5200, 0.36, 0.9); tone(120, 300, 0.3, 'sawtooth', 0.06); tone(90, 40, 0.5, 'sine', 0.36, 0.2); },
    spWrap() { for (let i = 0; i < 5; i++) noise(0.06, 1600 + i * 90, 900, 0.08, 3, 'bandpass', i * 0.06); tone(180, 140, 0.25, 'triangle', 0.03); },
    spClick() { noise(0.03, 4200, 2200, 0.24, 3); tone(523, 520, 0.4, 'triangle', 0.05); tone(784, 780, 0.25, 'sine', 0.02, 0.01); },
    spCoat() { noise(1.1, 1200, 3200, 0.08, 1.4); for (let i = 0; i < 6; i++) noise(0.05, 3200 + i * 260, 2000, 0.04, 5, 'bandpass', 0.15 + i * 0.12); },
    spClang() { [196, 262, 330].forEach((f, i) => tone(f, f * 0.99, 1.2 - i * 0.2, 'triangle', 0.08 / (i + 1))); noise(0.08, 3200, 1200, 0.2, 1); },
    spCrack() { noise(0.12, 2600, 600, 0.36, 1.4); noise(0.3, 1200, 300, 0.2, 1, 'bandpass', 0.05); tone(300, 90, 0.2, 'triangle', 0.1); },
    // its scenes
    spWind() { noise(2.4, 300, 800, 0.1, 1.2); noise(1.6, 1400, 2200, 0.03, 3, 'bandpass', 0.4); tone(55, 54, 2.2, 'sine', 0.1); },
    spStrain() { tone(70, 64, 0.5, 'sawtooth', 0.08); noise(0.45, 900, 600, 0.14, 2, 'bandpass'); noise(0.3, 2600, 1800, 0.05, 4, 'bandpass', 0.15); },
    spTear() { noise(0.5, 700, 3600, 0.4, 0.9); noise(0.4, 300, 140, 0.4, 0.8, 'lowpass', 0.05); tone(62, 28, 0.7, 'sine', 0.55); for (let i = 0; i < 6; i++) noise(0.04, 2400 + Math.random() * 1600, 900, 0.1, 4, 'bandpass', 0.1 + i * 0.05); },
    spShed() { noise(1.6, 400, 1400, 0.12, 1.2); tone(58, 62, 1.6, 'sawtooth', 0.06); [131, 139].forEach(f => tone(f, f, 1.4, 'sine', 0.06)); },
    spPeel() { noise(0.12, 2200 + Math.random() * 1400, 900, 0.07, 3, 'bandpass'); },
    // Rourke. Big black-powder cannons: a hard crack with a low boom under it, iron, spurs, and a dead man's laugh
    rkShot() { noise(0.07, 3400, 700, 0.14, 1.1); tone(150, 46, 0.1, 'sine', 0.16); noise(0.18, 600, 90, 0.08, 0.8, 'lowpass', 0.02); },
    rkBlast(v = 0) { noise(0.1, 5200, 900, 0.34 + v * 0.1, 0.9); tone(96, 30, 0.45 + v * 0.3, 'sine', 0.55 + v * 0.15); noise(0.6 + v * 0.4, 900, 70, 0.3, 0.7, 'lowpass', 0.03); },
    rkBoom() { noise(0.08, 4200, 900, 0.3, 1); tone(70, 24, 0.8, 'sine', 0.7); noise(0.9, 1200, 60, 0.36, 0.6, 'lowpass', 0.02); for (let i = 0; i < 4; i++) noise(0.05, 1500 + Math.random() * 1500, 500, 0.06, 4, 'bandpass', 0.1 + i * 0.07); },
    rkBeam(d = 0.8) { noise(d + 0.2, 1800, 260, 0.36, 0.7, 'lowpass'); tone(110, 52, d + 0.2, 'sawtooth', 0.12); tone(220, 104, d, 'square', 0.04); noise(0.1, 6000, 2000, 0.24, 1); tone(60, 30, d + 0.3, 'sine', 0.5); },
    rkGiant() { noise(0.9, 200, 1400, 0.12, 1.4); tone(48, 92, 0.8, 'sawtooth', 0.06); tone(523, 517, 0.5, 'triangle', 0.025, 0.2); },
    rkClank(v = 0) { tone(v ? 820 : 1180, v ? 760 : 1100, 0.22, 'triangle', 0.08); tone(v ? 1960 : 2600, 1900, 0.14, 'sine', 0.05); noise(0.05, 4200, 1600, 0.16, 1.4); if (v) tone(120, 60, 0.2, 'sine', 0.24); },
    rkKick() { tone(90, 40, 0.16, 'sine', 0.4); noise(0.08, 1600, 300, 0.24, 1); tone(1300, 1180, 0.25, 'triangle', 0.06, 0.03); },
    rkFuse() { for (let i = 0; i < 3; i++) { tone(700 - i * 120, 500, 0.08, 'square', 0.05, i * 0.05); noise(0.05, 3600, 1800, 0.12, 4, 'bandpass', i * 0.05); } tone(80, 52, 0.4, 'sine', 0.3); },
    rkCharge() { tone(90, 420, 1.4, 'sawtooth', 0.06); noise(1.4, 300, 3200, 0.1, 1.6); tone(180, 840, 1.4, 'sine', 0.05); },
    rkMortar() { tone(64, 26, 0.9, 'sine', 0.8); noise(1, 900, 60, 0.36, 0.6, 'lowpass'); noise(1.2, 300, 2400, 0.06, 1.6, 'bandpass', 0.3); },
    rkStrain() { voice(70, 92, 0.7, 0.16, 4); noise(0.7, 260, 900, 0.1, 1.2); },
    rkRoar(v = 1) { voice(60, 140, 0.3, 0.3 * v, 4); voice(140, 44, 1.3, 0.34 * v, 4, 0.25); noise(1.4, 900, 140, 0.26 * v, 0.8); tone(46, 28, 1.4, 'sine', 0.4 * v); },
    rkLaugh(v = 0) { for (let i = 0; i < 3 + v * 2; i++) voice(118 - i * 6, 84 - i * 5, 0.16, 0.12, 5, i * 0.2); noise(0.6 + v * 0.4, 500, 260, 0.04, 2); },
    rkCock() { noise(0.03, 5200, 2600, 0.2, 4); tone(1700, 1500, 0.05, 'square', 0.04); noise(0.04, 3800, 1700, 0.18, 4, 'bandpass', 0.11); tone(900, 820, 0.06, 'square', 0.03, 0.11); },
    rkSpurs() { for (let i = 0; i < 2; i++) { tone(2900, 2800, 0.24, 'triangle', 0.025, i * 0.5); tone(4100, 4000, 0.16, 'sine', 0.015, i * 0.5); } },
    rkStep() { tone(80, 40, 0.14, 'sine', 0.16); noise(0.09, 600, 160, 0.08, 0.9, 'lowpass'); if (Math.random() < 0.5) tone(2900, 2850, 0.12, 'triangle', 0.012, 0.04); },
    rkKneel() { tone(70, 32, 0.4, 'sine', 0.5); noise(0.3, 700, 90, 0.26, 0.8, 'lowpass'); tone(980, 900, 0.2, 'triangle', 0.04, 0.05); },
    rkSnap() { noise(0.08, 5600, 1800, 0.34, 1.2); tone(520, 140, 0.18, 'square', 0.08); tone(90, 40, 0.3, 'sine', 0.4); },
    rkRicochet() { tone(3400, 1600, 0.22, 'triangle', 0.08); tone(5200, 2600, 0.12, 'sine', 0.04); noise(0.05, 6000, 3000, 0.16, 2); },
    rkErupt() { noise(0.5, 300, 2400, 0.22, 1.2); tone(70, 140, 0.3, 'sawtooth', 0.1); tone(48, 30, 0.5, 'sine', 0.4); },
    rkVoid() { tone(40, 140, 0.25, 'sawtooth', 0.18); noise(0.2, 200, 3000, 0.3, 1); tone(60, 22, 1.1, 'sine', 0.8, 0.22); noise(1, 1500, 60, 0.4, 0.6, 'lowpass', 0.22); },
    rkVanish() { noise(0.45, 4200, 500, 0.16, 1.4); tone(620, 180, 0.4, 'sine', 0.06); },
    rkRail() { noise(0.08, 7000, 2000, 0.4, 1); tone(1400, 90, 0.5, 'sawtooth', 0.14); tone(80, 26, 0.9, 'sine', 0.75); noise(0.9, 2200, 80, 0.4, 0.6, 'lowpass', 0.04); },
    rkLock() { tone(1800, 1800, 0.06, 'square', 0.05); tone(2400, 2400, 0.09, 'square', 0.05, 0.08); },
    // (his last moves: a casing popping, and the bell that tolls for High Noon)
    rkPop() { noise(0.05, 4800, 1600, 0.16, 1.4); tone(420, 160, 0.12, 'square', 0.05); tone(110, 50, 0.16, 'sine', 0.18); },
    rkBell() { [110, 220, 277, 330, 440].forEach((f, i) => tone(f, f * 0.995, 3.2 - i * 0.45, i ? 'sine' : 'triangle', [0.22, 0.12, 0.05, 0.06, 0.03][i])); noise(0.06, 2400, 900, 0.1, 1.2); },
    rkFade() { noise(2.4, 300, 2600, 0.1, 1.6); tone(196, 92, 2.2, 'sine', 0.08); tone(147, 69, 2.4, 'sine', 0.06, 0.3); },
    // Chiyo: strings, silk and wood. Her scale is D, E flat, G, A, B flat.
    // the click of her sword going home, which everything she has grown is waiting for
    chClick() { noise(0.02, 5600, 2800, 0.5, 2); noise(0.03, 2200, 1300, 0.3, 3, 'bandpass', 0.012); tone(2349, 2340, 0.07, 'square', 0.04); tone(1174.7, 1173, 1.3, 'sine', 0.12, 0.01); tone(1762, 1760, 0.8, 'sine', 0.05, 0.01); tone(120, 58, 0.22, 'sine', 0.36); },
    chStep() { noise(0.05, 1500, 600, 0.045, 1.4); tone(240, 170, 0.04, 'sine', 0.03); },
    chDraw() { noise(0.4, 2100, 6600, 0.16, 5); tone(1174, 1860, 0.36, 'triangle', 0.05); tone(2349, 2345, 0.7, 'sine', 0.03, 0.2); },
    chSlide() { noise(0.7, 5600, 2400, 0.08, 6); tone(1760, 1174, 0.6, 'triangle', 0.02); },
    chCut(v = 0) { noise(0.2 + v * 0.08, 6800, 620, 0.32, 1); tone(1570 - v * 330, 392, 0.2, 'triangle', 0.09); tone(130 - v * 24, 44, 0.24 + v * 0.1, 'sine', 0.34 + v * 0.1); koto(v ? 293.7 : 587.3, 0.05, 0.02, 0.8); },
    chWhirl() { noise(0.5, 700, 3600, 0.16, 1.2); noise(0.3, 2600, 900, 0.1, 1.4, 'bandpass', 0.2); },
    chDash() { noise(0.4, 900, 5200, 0.24, 1); tone(220, 587, 0.32, 'sine', 0.1); },
    chSweep() { noise(0.6, 600, 4200, 0.16, 1.1); [293.7, 311.1, 392, 440, 466.2, 587.3].forEach((f, i) => koto(f, 0.06, i * 0.04, 0.9)); },
    chFlow() { noise(1.5, 1600, 4600, 0.09, 1.2); noise(1.1, 3400, 1300, 0.06, 1.4, 'bandpass', 0.5); },
    chGather() { noise(0.9, 1200, 5000, 0.11, 1.8); [392, 440, 466.2, 587.3].forEach((f, i) => tone(f, f * 1.01, 0.5, 'sine', 0.035, i * 0.12)); },
    // the petal she lets go of: a breeze under it, and the floor
    chBreeze() { noise(0.9, 500, 1500, 0.14, 1.4); koto(466.2, 0.07, 0.05); koto(440, 0.05, 0.3); },
    chLand() { koto(293.7, 0.16); tone(587.3, 586, 0.5, 'sine', 0.05); },
    // her sword going to pieces, and being something else somewhere else
    chScatter() { for (let i = 0; i < 9; i++) { noise(0.06, 5600 - i * 300, 2600, 0.09, 4, 'bandpass', i * 0.04); tone(2349 - i * 140, 1400, 0.07, 'triangle', 0.02, i * 0.04); } },
    chForm() { [147, 220, 293.7, 440].forEach((f, i) => tone(f, f * 1.06, 1.3, 'triangle', 0.06, i * 0.12)); noise(1.3, 400, 3600, 0.11, 1.6); },
    chGiant() { noise(0.5, 4600, 180, 0.46, 0.8); tone(98, 26, 0.8, 'sine', 0.7); tone(587, 147, 0.4, 'triangle', 0.14); koto(147, 0.16, 0.06, 1.6); },
    // her branches, and what happens to them
    chGrow() { for (let i = 0; i < 9; i++) { noise(0.04, 1900 + Math.random() * 900, 700, 0.17, 4, 'bandpass', i * 0.045); tone(170 + i * 16, 110, 0.05, 'sawtooth', 0.035, i * 0.045); } noise(0.5, 260, 1500, 0.12, 1.4); },
    chBloom() { noise(0.6, 1500, 7000, 0.3, 0.9); tone(147, 49, 0.5, 'sine', 0.5); [293.7, 392, 440, 587.3, 880].forEach((f, i) => koto(f, 0.12, i * 0.022, 1.5)); },
    chWither() { for (let i = 0; i < 10; i++) noise(0.05, 2400 - i * 170, 700, 0.1, 3, 'bandpass', i * 0.05); [587.3, 466.2, 440, 311.1].forEach((f, i) => tone(f, f * 0.94, 0.4, 'triangle', 0.05, i * 0.07)); },
    chScrape() { noise(0.8, 2600, 5400, 0.18, 6); tone(880, 1174, 0.7, 'sawtooth', 0.02); },
    chSlam() { tone(84, 27, 0.7, 'sine', 0.66); noise(0.5, 900, 80, 0.42, 0.7, 'lowpass'); for (let i = 0; i < 6; i++) noise(0.05, 1300 + Math.random() * 900, 500, 0.11, 3, 'bandpass', 0.06 + i * 0.05); },
    // wood or cord giving way (1: one of her parts)
    chSnap(v = 0) { noise(0.06, 5200, 1500, 0.28 + v * 0.1, 1.8); tone(v ? 520 : 760, v ? 130 : 300, 0.12, 'triangle', 0.14); if (v) [587.3, 466.2, 311.1].forEach((f, i) => koto(f, 0.09, 0.04 + i * 0.05, 0.7)); },
    // her own voice: a soft laugh (1: lower, through her nose), and the breath knocked out of her
    chLaugh(v = 0) { (v ? [392, 349] : [523, 466, 415]).forEach((f, i) => { voice(f, f * 0.86, 0.13, 0.055, 5, i * 0.15); noise(0.1, 2600, 1600, 0.03, 2, 'bandpass', i * 0.15); }); },
    chGasp() { voice(415, 587, 0.16, 0.1, 5); noise(0.24, 1600, 4200, 0.12, 1.6); },
    // Last Dance: one more string for each turn. The bells and the rest are for her scenes
    chWaltz(i = 0) { [293.7, 311.1, 392, 440, 466.2, 587.3].slice(0, 2 + i).forEach((f, k) => koto(f, 0.1, k * 0.11, 1.8)); noise(0.8, 800, 3000, 0.1, 1.2); },
    chHush() { tone(587, 586, 2.2, 'sine', 0.06); tone(147, 146, 2.4, 'sine', 0.16); noise(0.9, 3600, 300, 0.12, 1); },
    chBell(v = 0) { const f = [293.7, 466.2, 146.8, 587.3][v]; tone(f, f * 0.998, 3.6, 'sine', 0.22); tone(f * 2.76, f * 2.75, 2, 'sine', 0.06); tone(f * 5.4, f * 5.38, 0.8, 'sine', 0.025); noise(0.04, 3200, 1500, 0.1, 3); koto(f * 2, 0.08, 0.5, 2); koto(f * 2 * 1.4983, 0.06, 0.85, 2.2); },
    chHeart() { tone(64, 38, 0.24, 'sine', 0.6); tone(56, 34, 0.26, 'sine', 0.42, 0.2); },
    chGale() { noise(2.4, 400, 5600, 0.3, 0.8); noise(1.8, 3600, 500, 0.18, 1, 'bandpass', 0.5); tone(73, 36, 1.8, 'sine', 0.5); [293.7, 440, 466.2].forEach((f, i) => tone(f, f * 1.5, 1.3, 'sawtooth', 0.025, i * 0.1)); },
    chWind() { noise(2.6, 380, 1100, 0.12, 1.2); noise(1.8, 1900, 2900, 0.03, 3, 'bandpass', 0.4); },
    // talents
    // a cut on the dash through: the blade drawn, one fast cut across the ear
    sever() { scrape({ dur: 0.12, vol: 0.16 }); ring({ t: 0.1, f: 3200, dur: 0.35, vol: 0.03, parts: [1, 2.6] }); swish({ t: 0.1, dur: 0.15, fp: 4400, vol: 0.65, pan: 0.9 }); tone(130, 40, 0.2, 'sine', 0.2, 0.1); },
    severCut() { noise(0.4, 6400, 260, 0.36, 1); tone(1760, 380, 0.36, 'triangle', 0.12); tone(96, 32, 0.5, 'sine', 0.5); noise(0.1, 3200, 900, 0.2, 2, 'bandpass', 0.06); },
    echo() { noise(0.26, 1500, 5200, 0.16, 1.8); tone(330, 90, 0.26, 'triangle', 0.14); },
    reaper() { noise(0.3, 700, 3600, 0.18, 2.2); tone(520, 900, 0.24, 'sine', 0.06); },
    flourish() { [392, 587, 784].forEach((f, i) => tone(f, f, 0.3, 'triangle', 0.1, i * 0.06)); noise(0.2, 2600, 6200, 0.06, 3); },
    blinkCut() { noise(0.16, 1500, 6200, 0.22, 1.8); tone(1100, 420, 0.12, 'triangle', 0.08); },
    slip() { tone(1800, 2600, 0.08, 'sine', 0.07); noise(0.07, 5200, 3600, 0.06, 4); },
    expose() { tone(740, 740, 0.1, 'triangle', 0.1); tone(1110, 1110, 0.22, 'triangle', 0.1, 0.08); noise(0.1, 4200, 2200, 0.1, 3); },
    tempo(n = 1) { tone(440 + n * 110, 540 + n * 130, 0.14, 'triangle', 0.09, 0.08); },
    afterimage() { tone(160, 520, 0.3, 'sine', 0.16, 0.05); noise(0.35, 260, 2600, 0.12, 1.4); },
    burstDecoy() { noise(0.5, 1800, 90, 0.42, 0.7, 'lowpass'); tone(150, 34, 0.45, 'sine', 0.5); noise(0.2, 4200, 1200, 0.12, 1.5); },
    uproot() { noise(0.28, 420, 3800, 0.28, 1.2); tone(110, 330, 0.22, 'triangle', 0.16); },
    pin() { noise(0.06, 5200, 2200, 0.18, 2); tone(260, 120, 0.18, 'sawtooth', 0.07); },
    learn() { tone(196, 196, 0.5, 'triangle', 0.14); tone(392, 394, 0.5, 'sine', 0.12, 0.06); tone(587, 590, 0.6, 'sine', 0.08, 0.12); noise(0.4, 400, 2200, 0.06, 1.8); },
    unlearn() { tone(392, 196, 0.3, 'triangle', 0.12); noise(0.25, 1800, 300, 0.06, 1.6); },
    deny() { tone(190, 140, 0.11, 'square', 0.06); },
    crown() { tone(147, 147, 0.5, 'sawtooth', 0.06); tone(220, 222, 0.6, 'triangle', 0.14, 0.04); tone(330, 331, 0.7, 'sine', 0.13, 0.1); noise(0.5, 300, 1500, 0.07, 1.6); },
    wheel() { tone(420, 120, 0.3, 'sine', 0.2); noise(0.3, 1800, 240, 0.1, 1); },
    signature() { tone(62, 41, 0.6, 'sine', 0.55); voice(150, 96, 0.5, 0.14, 5); noise(0.5, 240, 2300, 0.16, 1.4); },
    fallen() { tone(260, 60, 0.6, 'sine', 0.2); noise(0.5, 700, 90, 0.12, 0.8, 'lowpass'); },
    reform() { tone(70, 210, 0.45, 'sine', 0.3); noise(0.4, 200, 1700, 0.13, 1.5); },
    shadowUp() { tone(294, 294, 0.16, 'triangle', 0.13); tone(440, 440, 0.26, 'triangle', 0.13, 0.1); },
    soul() { tone(220, 660, 0.5, 'sine', 0.2); noise(0.5, 300, 2500, 0.12, 2); },
    levelup() { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.3, 'triangle', 0.2, i * 0.08)); },
    arise() {
      tone(55, 32, 2.6, 'sine', 0.9);
      [110, 165, 220, 330].forEach((f, i) => tone(f, f * 1.5, 1.8, 'sawtooth', 0.08, 0.2 + i * 0.18));
      noise(2.2, 200, 3200, 0.22, 1.5);
    },
    // fought over: the call, each pull on the line, the body dragging it back, then the line breaking,
    // the ash going up, and the scar being cut
    ariseCall() { tone(55, 41, 1.6, 'sine', 0.7); noise(1.5, 160, 1500, 0.14, 1.5); tone(110, 116, 1.4, 'sawtooth', 0.05); },
    arisePull(i = 0) { tone(48 + i * 7, 78 + i * 16, 0.6, 'sine', 0.8); tone(110 + i * 28, 165 + i * 46, 0.65, 'sawtooth', 0.08); noise(0.6, 240, 1500 + i * 700, 0.16, 1.6); tone(70, 60, 0.12, 'square', 0.1); },
    ariseDrag(i = 0) { tone(150 + i * 20, 46, 0.4, 'sawtooth', 0.12); noise(0.35, 1300, 160, 0.16, 1.2); },
    ariseBreak() { noise(0.09, 6500, 2600, 0.5, 1.4); tone(1250, 180, 0.16, 'square', 0.16); tone(82, 26, 1.1, 'sine', 0.95, 0.02); noise(0.9, 2200, 90, 0.36, 0.7, 'lowpass', 0.03); tone(330, 92, 0.9, 'sawtooth', 0.1, 0.05); },
    ariseAsh() { noise(1.6, 900, 4200, 0.09, 1.8); tone(196, 98, 1.5, 'sine', 0.1); tone(233, 116, 1.5, 'sine', 0.07, 0.1); },
    ariseMark() { noise(0.12, 5200, 1500, 0.24, 3); tone(140, 62, 0.35, 'sawtooth', 0.12); },
    command() { tone(330, 660, 0.18, 'sawtooth', 0.12); tone(165, 330, 0.25, 'square', 0.08); },
  };

  return {
    init,
    intensity,
    // a newer version of a sound (core/sfx-new.js, heard first in tools/sfx-lab.html) is played in place of the old
    play(name, arg) {
      const fn = fresh[name] || sounds[name];
      if (!ac || !fn) return;
      last[name] = performance.now();
      const kind = SOUND_KIND_OF[name] || 'fx';
      now = bus[kind];
      if (kind === 'fx' || kind === 'voice') { pk = 1 + (Math.random() * 2 - 1) * 0.035; vk = 1 - Math.random() * 0.12; }
      try { fn(arg); } finally { now = null; pk = vk = 1; }
    },
    playOld(name, arg) {
      if (!ac || !sounds[name]) return;
      now = bus[SOUND_KIND_OF[name] || 'fx'];
      try { sounds[name](arg); } finally { now = null; }
    },
    add(map) { Object.assign(fresh, map); },
    // seconds since a sound last played (Infinity if never)
    since(name) { return last[name] == null ? Infinity : (performance.now() - last[name]) / 1000; },
    // (for tools/sfx-lab.html) a meter on the master volume
    meter() { if (!ac) return null; if (!meter_) { meter_ = ac.createAnalyser(); meter_.fftSize = 2048; master.connect(meter_); } return meter_; },
    has(name) { return !!(fresh[name] || sounds[name]); },
    // the building blocks, for core/sfx-new.js: they go to the sound's own volume, and into the room
    kit: { pk: () => pk, vk: () => vk, tone, noise, voice, koto, swish, ring, burst, thump, scrape, vary, job, STEEL, send: n => send(n), ctx: () => ac, noise_: () => noiseBuf },
    volumes,
    // (core/music.js) the context, the music volume and the noise, once sound has woken
    deck() { return ac ? { ac, out: bus.music, noise: noiseBuf } : null; },
    away(on) { away = !!on; volumes(); },
    // (for the checks) the volumes as they are, and which volume each part of a sound goes to
    levels() { if (!ac) return null; const o = { master: master.gain.value, out: out.gain.value }; for (const k in bus) o[k] = bus[k].gain.value; return o; },
    route(name, arg) { trace = []; try { this.play(name, arg); return trace; } finally { trace = null; } },
    droneKind() { return droneHush ? Object.keys(bus).find(k => { try { droneHush.disconnect(bus[k]); droneHush.connect(bus[k]); return true; } catch (e) { return false; } }) : null; },
    hushDrone,
    droneHushed: () => hushed,
    // A sound of a kind, played as its slider is let go
    sample(kind) {
      if (!ac) return;
      if (kind === 'music') { if (typeof Music !== 'undefined') Music.sample(); } else if (kind === 'voice') this.play('growl'); else if (kind === 'amb') this.play('tide', 0.6); else if (kind === 'ui') this.play('learn'); else if (kind === 'fx' || kind === 'master') this.play('hit', { tier: 2 });
    },
  };
})();

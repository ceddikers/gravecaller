'use strict';
// All sound is synthesised with WebAudio; there are no audio files.

const Sfx = (() => {
  let ac = null, master = null, noiseBuf = null, droneGain = null, droneFilter = null;

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.5;
    master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    startDrone();
  }

  function tone(f0, f1, dur, type = 'sine', vol = 0.3, delay = 0) {
    if (!ac) return;
    const t = ac.currentTime + delay;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, f0, f1, vol = 0.3, q = 1, type = 'bandpass', delay = 0) {
    if (!ac) return;
    const t = ac.currentTime + delay;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.loop = true;
    f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  function startDrone() {
    droneFilter = ac.createBiquadFilter();
    droneFilter.type = 'lowpass'; droneFilter.frequency.value = 160;
    droneGain = ac.createGain(); droneGain.gain.value = 0.07;
    droneFilter.connect(droneGain); droneGain.connect(master);
    for (const f of [55, 55.7, 82.4]) {
      const o = ac.createOscillator();
      o.type = 'sawtooth'; o.frequency.value = f;
      o.connect(droneFilter); o.start();
    }
  }

  // Raise the background drone during a boss fight.
  function intensity(on) {
    if (!ac) return;
    const t = ac.currentTime;
    droneFilter.frequency.linearRampToValueAtTime(on ? 420 : 160, t + 1.5);
    droneGain.gain.linearRampToValueAtTime(on ? 0.11 : 0.07, t + 1.5);
  }

  // A creature voice: a sawtooth through a moving band-pass, which reads as a throat.
  function voice(f0, f1, dur, vol, q = 6, delay = 0) {
    if (!ac) return;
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
    o.connect(f); f.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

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

    // Layered impact, per hit weight: a body (low thump), a texture (noise sweep) and a transient
    // (click). Heavier tiers get a deeper, longer body and a second, lower texture.
    impact(o = {}) {
      const tier = o.tier || 1, big = o.big ? 0.75 : 1;
      tone((150 - tier * 14) * big, 40, 0.07 + tier * 0.035, 'sine', 0.22 + tier * 0.07);
      noise(0.05 + tier * 0.025, 2400 - tier * 220, 380, 0.16 + tier * 0.04, 0.9, 'bandpass');
      noise(0.012, 6000, 3000, 0.12 + tier * 0.02, 0.7, 'highpass');
      if (tier >= 3) noise(0.18 + tier * 0.04, 520, 70, 0.26, 0.7, 'lowpass');
      if (o.crit) { tone(1500, 700, 0.11, 'square', 0.06); noise(0.08, 3800, 1800, 0.12, 2); }
    },
    growl(s = 1) { voice(78 / s, 64 / s, 0.42, 0.13, 4); noise(0.4, 300 / s, 180, 0.05, 3); },
    pounce(s = 1) { noise(0.14, 700, 1800, 0.1, 1.5); voice(170 / s, 120 / s, 0.12, 0.08, 5); },
    yelp(s = 1) { voice(620 / s, 340 / s, 0.16, 0.12, 7); },
    thud(s = 1) { tone(90 / s, 35, 0.2, 'sine', 0.32); noise(0.14, 380, 90, 0.18, 0.7, 'lowpass'); },
    wolfDie(s = 1) { voice(480 / s, 150 / s, 0.34, 0.12, 6); noise(0.22, 600, 120, 0.14, 0.8, 'lowpass'); },
    snarl() { voice(110, 85, 0.35, 0.16, 4); noise(0.3, 500, 200, 0.08, 3); },
    bite() { noise(0.06, 3000, 900, 0.25, 1.2); tone(220, 90, 0.08, 'square', 0.12); },
    counterTell() { tone(1200, 1200, 0.05, 'sine', 0.12); tone(1800, 1800, 0.08, 'sine', 0.08, 0.05); },
    counter() { tone(1600, 400, 0.25, 'square', 0.12); noise(0.3, 4000, 600, 0.3, 1); tone(90, 40, 0.4, 'sine', 0.6); },
    scrape() { noise(0.22, 1600, 500, 0.16, 2.5); },
    chargeRoar() { voice(95, 70, 0.6, 0.2, 3); noise(0.5, 300, 900, 0.1, 1); },
    ashHowl() { voice(240, 420, 0.5, 0.18, 7); voice(420, 260, 0.9, 0.16, 7, 0.45); },
    rattle() { noise(0.06, 2600, 1800, 0.08, 6); tone(340 + Math.random() * 80, 300, 0.05, 'square', 0.03); },
    collapse() { noise(0.6, 900, 80, 0.4, 0.6, 'lowpass'); tone(70, 30, 0.5, 'sine', 0.5); noise(0.3, 3000, 1500, 0.12, 4, 'bandpass', 0.05); },
    feedStart() { voice(140, 90, 0.5, 0.12, 4); },
    chew() { noise(0.07, 700, 300, 0.12, 1.5); },
    torchOut() { noise(0.25, 1200, 200, 0.12, 0.8, 'lowpass'); },
    packHowl() { voice(330, 560, 0.45, 0.13, 8); voice(560, 300, 0.8, 0.12, 8, 0.42); voice(420, 690, 0.5, 0.05, 9, 0.1); },
    // v: which light in the chain, so the four swings sound different
    swing(v = 0) { noise(0.11 + v * 0.015, 2100 - v * 280, 520, 0.15 + v * 0.02, 1.2); },
    swingHeavy() { noise(0.26, 1300, 200, 0.28, 1); tone(180, 70, 0.22, 'triangle', 0.08); },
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
    'break'() { noise(0.3, 3000, 900, 0.5, 0.5, 'highpass'); tone(900, 200, 0.3, 'square', 0.18); },
    stagger() { tone(200, 50, 0.6, 'square', 0.25); noise(0.3, 800, 100, 0.3, 0.7, 'lowpass'); },
    death() { noise(0.25, 500, 100, 0.25, 0.8, 'lowpass'); tone(140, 40, 0.25, 'sine', 0.25); },
    ui() { tone(600, 900, 0.06, 'square', 0.06); },
    soul() { tone(220, 660, 0.5, 'sine', 0.2); noise(0.5, 300, 2500, 0.12, 2); },
    levelup() { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.3, 'triangle', 0.2, i * 0.08)); },
    arise() {
      tone(55, 32, 2.6, 'sine', 0.9);
      [110, 165, 220, 330].forEach((f, i) => tone(f, f * 1.5, 1.8, 'sawtooth', 0.08, 0.2 + i * 0.18));
      noise(2.2, 200, 3200, 0.22, 1.5);
    },
    command() { tone(330, 660, 0.18, 'sawtooth', 0.12); tone(165, 330, 0.25, 'square', 0.08); },
  };

  return {
    init,
    intensity,
    play(name, arg) { if (ac && sounds[name]) sounds[name](arg); },
  };
})();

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

  const sounds = {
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

'use strict';
// The score (docs/plan/11, build 2). Made in code like every other sound: a small step sequencer that plays a theme for
// wherever he is (the title, the opening, home, a gate's floors, a boss, a Red boss), through the MUSIC volume.
// A theme is data: a tempo, a key, a scale, a chord for each bar, and layers of notes over them. Changing place fades
// one theme out and the next in. Nothing here makes a sound before the player has touched a key (core/audio.js).
// The user will bring their own tracks later; docs/plan/12-own-music.md is how they replace these, place by place.
//
// Since 2026-12-05 the score is played on real instruments by core/score.js (songs in js/music/*.js): each place
// and each boss has its own song, and a boss's second phase its own more dire song, reached through an epic rise.
// These code-made themes stay as the fallback when the samples can't load (or haven't yet).
SCORE.level = 0.28;  // the sampled score sits at about the loudness the code-made themes had

// Scales, as semitones over the key
const SCALES = {
  minor: [0, 2, 3, 5, 7, 8, 10],
  harm: [0, 2, 3, 5, 7, 8, 11],     // harmonic minor: the raised seventh gives the bosses their pull
  dorian: [0, 2, 3, 5, 7, 9, 10],   // a minor with a lighter sixth, for home
};
// Each gate's key (a MIDI note: 45 is A2), so its floors and its boss share one
const GATE_KEY = { kennel: 45, chapel: 47, silk: 44, hall: 43, stair: 46, garden: 49, grove: 42, gallows: 41, moon: 40 };

// The instruments. t: when, f: the pitch in Hz, d: how long in seconds, v: how loud
const INST = {
  // a soft pad: two saws a little apart, through a low filter, slow in and slow out
  pad(D, out, t, f, d, v) {
    const { ac } = D, g = ac.createGain(), lp = ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 700; lp.Q.value = 0.4;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + Math.min(0.8, d * 0.4));
    g.gain.setValueAtTime(v, t + d * 0.75);
    g.gain.linearRampToValueAtTime(0, t + d + 0.6);
    lp.connect(g); g.connect(out);
    for (const c of [-7, 7]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = c; o.connect(lp); o.start(t); o.stop(t + d + 0.7); }
  },
  // low notes: a triangle and a sine an octave down
  bass(D, out, t, f, d, v) {
    const { ac } = D, g = ac.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.02);
    g.gain.setTargetAtTime(v * 0.6, t + 0.05, 0.2);
    g.gain.setTargetAtTime(0, t + d * 0.9, 0.06);
    g.connect(out);
    for (const [type, m, k] of [['triangle', 1, 1], ['sine', 0.5, 0.8]]) { const o = ac.createOscillator(), q = ac.createGain(); o.type = type; o.frequency.value = f * m; q.gain.value = k; o.connect(q); q.connect(g); o.start(t); o.stop(t + d + 0.3); }
  },
  // a plucked string, like a lute
  pluck(D, out, t, f, d, v) {
    const { ac } = D, g = ac.createGain(), lp = ac.createBiquadFilter(), o = ac.createOscillator();
    o.type = 'triangle'; o.frequency.value = f;
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 6, t); lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.4);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + Math.max(0.5, d * 1.6));
    o.connect(lp); lp.connect(g); g.connect(out);
    o.start(t); o.stop(t + Math.max(0.5, d * 1.6) + 0.05);
  },
  // a bell: a sine and the bright partial over it, ringing long
  bell(D, out, t, f, d, v) {
    const { ac } = D;
    for (const [m, k, len] of [[1, 1, 2.6], [2.76, 0.35, 1.2], [5.4, 0.12, 0.5]]) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = f * m;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * k, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0006, t + len);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.05);
    }
  },
  // short bowed strings, for a boss's running figure
  saw(D, out, t, f, d, v) {
    const { ac } = D, g = ac.createGain(), lp = ac.createBiquadFilter(), o = ac.createOscillator();
    o.type = 'sawtooth'; o.frequency.value = f;
    lp.type = 'lowpass'; lp.frequency.value = 1500; lp.Q.value = 0.7;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.012); g.gain.setTargetAtTime(0, t + d * 0.7, 0.04);
    o.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.3);
  },
  // a horn line: a saw and a square with a slow swell and a filter that opens with it
  horn(D, out, t, f, d, v) {
    const { ac } = D, g = ac.createGain(), lp = ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(400, t); lp.frequency.linearRampToValueAtTime(1600, t + 0.12); lp.frequency.linearRampToValueAtTime(900, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.06); g.gain.setValueAtTime(v * 0.85, t + d * 0.8); g.gain.linearRampToValueAtTime(0, t + d + 0.12);
    lp.connect(g); g.connect(out);
    for (const [type, c] of [['sawtooth', -4], ['square', 4]]) { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = c; o.connect(lp); o.start(t); o.stop(t + d + 0.2); }
  },
  // drums: a low drum, a high hit, and a hand drum
  kick(D, out, t, f, d, v) {
    const { ac } = D, o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.22);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.4);
  },
  hit(D, out, t, f, d, v) {
    const { ac, noise } = D, s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 0.8;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    s.connect(bp); bp.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + 0.2);
  },
  drum(D, out, t, f, d, v) {
    const { ac } = D, o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.18);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.32);
    INST.hit(D, out, t, 0, 0, v * 0.18);
  },
};

// The themes. bpm; key (or 'gate' for the gate's own key, plus shift); scale; prog: the chord of each bar, as a scale
// degree; vol. Layers: { inst, v, oct (octaves over the key), and one of:
//   chord: the bar's chord held (n: how many notes of it)
//   at: [steps] the chord's root on those sixteenths (deg: which note of the chord, 0 root, 2 fifth)
//   arp: [chord notes] one per `every` sixteenths
//   line: { a: [[step, degree, length]...], b: [...] } a melody over two bars, `a` then `b` in turn; degrees are of the scale
//   bars: only every so many bars (and from: on which) }
const THEMES = {
  title: { bpm: 70, key: 50, scale: 'minor', vol: 0.9, prog: [0, 5, 2, 6], layers: [
    { inst: 'pad', v: 0.05, oct: 0, chord: 3 },
    { inst: 'bass', v: 0.18, oct: -1, at: [0, 8] },
    { inst: 'bell', v: 0.07, oct: 1, line: { a: [[0, 4, 4], [4, 3, 4], [8, 2, 6], [16, 0, 8], [24, 1, 6]], b: [[0, 2, 4], [4, 4, 4], [8, 5, 8], [16, 4, 6], [24, 2, 8]] } },
  ] },
  opening: { bpm: 56, key: 50, scale: 'minor', vol: 0.7, prog: [0, 0, 5, 6], layers: [
    { inst: 'pad', v: 0.045, oct: 0, chord: 2 },
    { inst: 'bell', v: 0.045, oct: 1, line: { a: [[0, 4, 8]], b: [[8, 2, 8]] }, bars: 2 },
  ] },
  home: { bpm: 84, key: 53, scale: 'dorian', vol: 0.85, prog: [0, 3, 0, 6, 0, 3, 5, 4], layers: [
    { inst: 'pad', v: 0.03, oct: 0, chord: 3 },
    { inst: 'pluck', v: 0.09, oct: 0, arp: [0, 1, 2, 1], every: 2 },
    { inst: 'bass', v: 0.15, oct: -1, at: [0, 6, 8] },
    { inst: 'pluck', v: 0.08, oct: 1, line: { a: [[0, 4, 2], [2, 5, 2], [4, 4, 4], [8, 2, 4], [12, 3, 2], [14, 2, 2], [16, 0, 8]], b: [[0, 2, 2], [2, 3, 2], [4, 4, 4], [8, 6, 4], [12, 5, 2], [14, 4, 2], [16, 4, 8]] }, bars: 4, from: 2 },
  ] },
  gate: { bpm: 74, key: 'gate', scale: 'minor', vol: 0.8, prog: [0, 0, 5, 5, 3, 3, 4, 4], layers: [
    { inst: 'pad', v: 0.04, oct: 0, chord: 2 },
    { inst: 'bass', v: 0.14, oct: -1, at: [0] },
    { inst: 'drum', v: 0.07, oct: 0, at: [0, 10], bars: 2 },
    { inst: 'bell', v: 0.05, oct: 1, line: { a: [[4, 4, 4], [12, 3, 4], [20, 2, 8]], b: [[4, 0, 4], [12, 1, 4], [20, -1, 8]] }, bars: 4, from: 2 },
  ] },
  boss: { bpm: 132, key: 'gate', shift: 0, scale: 'harm', vol: 0.95, prog: [0, 5, 3, 4], layers: [
    { inst: 'pad', v: 0.035, oct: 0, chord: 3 },
    { inst: 'saw', v: 0.05, oct: 0, arp: [0, 0, 2, 0, 1, 0, 2, 1], every: 2 },
    { inst: 'bass', v: 0.17, oct: -1, at: [0, 3, 6, 8, 11, 14] },
    { inst: 'kick', v: 0.22, oct: 0, at: [0, 6, 8, 14] },
    { inst: 'hit', v: 0.08, oct: 0, at: [4, 12] },
    { inst: 'horn', v: 0.05, oct: 1, line: { a: [[0, 0, 6], [6, 2, 2], [8, 4, 8], [16, 3, 4], [20, 2, 4], [24, 1, 8]], b: [[0, 0, 6], [6, 2, 2], [8, 5, 8], [16, 4, 6], [22, 6, 2], [24, 7, 8]] }, bars: 4, from: 4 },
  ] },
  // a Red boss: the same figure, faster, a half step down, with more drum
  red: { bpm: 144, key: 'gate', shift: -1, scale: 'harm', vol: 1, prog: [0, 1, 5, 4], layers: [
    { inst: 'pad', v: 0.035, oct: 0, chord: 3 },
    { inst: 'saw', v: 0.055, oct: 0, arp: [0, 0, 2, 0, 1, 0, 2, 1], every: 2 },
    { inst: 'saw', v: 0.03, oct: 1, arp: [2, 1], every: 4 },
    { inst: 'bass', v: 0.18, oct: -1, at: [0, 2, 3, 6, 8, 10, 11, 14] },
    { inst: 'kick', v: 0.24, oct: 0, at: [0, 3, 6, 8, 11, 14] },
    { inst: 'hit', v: 0.09, oct: 0, at: [4, 12, 15] },
    { inst: 'horn', v: 0.055, oct: 1, line: { a: [[0, 0, 4], [4, 1, 4], [8, 4, 8], [16, 3, 4], [20, 1, 4], [24, 0, 8]], b: [[0, 4, 4], [4, 5, 4], [8, 6, 4], [12, 7, 4], [16, 4, 8], [24, 0, 8]] }, bars: 4, from: 2 },
  ] },
  // a boss beaten: four bars that rise, once
  won: { bpm: 90, key: 50, scale: 'minor', vol: 0.9, once: 2, prog: [5, 6, 0, 0], layers: [
    { inst: 'pad', v: 0.05, oct: 0, chord: 3 },
    { inst: 'horn', v: 0.06, oct: 1, line: { a: [[0, 2, 4], [4, 4, 4], [8, 5, 4], [12, 6, 4], [16, 7, 16]], b: [] } },
    { inst: 'kick', v: 0.18, oct: 0, at: [0] },
  ] },
};

const MUSIC = { ahead: 0.25, fade: 1.6, level: 0.5 };
const midiHz = m => 440 * Math.pow(2, (m - 69) / 12);

const Music = {
  cur: null,     // { id, T, key, gain, step, next }
  done: {},      // themes played `once` that have finished: { id: true }

  // What should be playing now
  pick() {
    if (G.settings && G.settings.music === 'off') return null;
    if (G.state === 'title' || G.state === 'bestiary') return 'title';
    if (G.state === 'opening') return 'opening';
    if (G.state === 'hub') return 'home';
    if (G.state !== 'run' || !G.room) return null;
    if (G.sub === 'dead') return null;
    if (G.sub === 'results' || G.sub === 'arisePrompt' || G.sub === 'cine' || G.sub === 'passed') return 'won';
    if (G.yard) return 'home';
    const b = G.boss;
    // (a boss can ask for silence, or a song of its own for a part of its fight: songNow). Its song starts as its name
    // comes up in the intro, not after it (the user, 2026-12-06: "can music for bosses play a bit sooner")
    if (b && !b.dead) return (b.state === 'intro' && (b.t || 0) < (b.nameAt || 0)) || b.songNow === null ? null : (typeof isRed === 'function' && isRed() ? 'red' : 'boss');
    if (G.room.def && G.room.def.boss) return null;
    return 'gate';
  },
  // The song on real instruments for a place, if there is one: the yard has its own; each gate its own floors; each
  // boss its own, and its phase 2 once it reaches its second act (or its health crosses the line that starts it);
  // a Red boss plays its phase 2 from the start.
  scoreId(id) {
    const has = k => SONGS[k] ? k : null;
    if (id === 'home') return G.yard ? has('yard') || has('home') : has('home');
    if (id === 'gate') {
      // the floors are quiet (their hush) until enemies close in, then the fight theme swells in; it ebbs back a few
      // seconds after the last one near him falls (Elden Ring's legacy dungeons)
      const fight = has('gate-' + G.gate) || has('gate-kennel'), hush = fight && has(fight + '-hush'), p = G.player, now = performance.now();
      if (!hush) return fight;
      if (p && G.enemies && G.enemies.some(e => !e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 640)) this.fightUntil = now + 3500;
      return now < (this.fightUntil || 0) ? fight : hush;
    }
    if (id === 'boss' || id === 'red') {
      const b = G.boss, k = 'boss-' + (b && b.type);
      if (b && b.songNow && has(b.songNow)) return b.songNow;
      const act2 = (b.act || 1) >= 2 || (b.toAct || 0) >= 2 || (b.acts && b.acts[0] && b.acts[0].gate && b.hp / b.maxHp <= b.acts[0].gate);
      // a Red boss: its own Red arrangement (music/red.js), harder once it reaches its second act
      if (id === 'red') { const r = 'red-' + (b && b.type); if (has(r)) return act2 && has(r + '-2') ? r + '-2' : r; }
      const two = id === 'red' || act2;
      return two && has(k + '-2') ? k + '-2' : has(k);
    }
    return has(id);
  },
  // Songs worth loading before they're needed: from home, the chosen gate's floors and its boss
  next(id) {
    const g = typeof GATES !== 'undefined' && GATES[G.gate];
    if (id === 'title') return ['home'];
    if (id === 'home' || id === 'yard') return ['gate-' + G.gate + '-hush', 'gate-' + G.gate, g && 'boss-' + g.boss];
    if (id && id.startsWith('gate-')) return [id.replace(/-hush$/, ''), id.replace(/-hush$/, '') + '-hush', g && (typeof isRed === 'function' && isRed() ? 'red-' : 'boss-') + g.boss, 'won'];
    if (id && (id.startsWith('boss-') || id.startsWith('red-'))) return ['won', 'home'];
    return ['home'];
  },
  // The key a theme plays in here
  keyOf(T) { return (T.key === 'gate' ? GATE_KEY[G.gate] || 45 : T.key) + (T.shift || 0); },

  update() {
    const D = Sfx.deck();
    if (!D) return;
    this.play_();
    // the old low drone fades out while any music is heard (it would hum under the songs in another key)
    const V = (G.settings && G.settings.vol) || {};
    Sfx.hushDrone(!!(Score.cur || this.cur) && (V.music ?? 100) > 0);
  },
  play_() {
    const D = Sfx.deck();
    let id = this.pick();
    if (id === 'won' && this.done.won) id = null;
    if (id !== 'won') this.done.won = false;
    // the score on real instruments, when this place has a song and its samples can load
    const sid = id && !Score.failed ? this.scoreId(id) : null;
    // its samples load in the background; the code-made theme plays until they're in
    if (sid && !Score.ready(sid) && !Score.loading) { Score.loading = sid; Score.need(sid).catch(e => { console.warn('score:', e.message); Score.failed = true; }).finally(() => { Score.loading = null; }); }
    if (sid && (Score.ready(sid) || Score.cur || !this.cur)) {
      if (this.cur) this.start(D, null);
      Score.want(sid, D.ac, D.out); Score.update();
      if (sid === 'won' && Score.finished('won')) this.done.won = true;
      // load what's likely next, and let go of what isn't
      if (Score.ready(sid) && !Score.loading && !this.preloading) {
        const more = this.next(sid).filter(k => k && SONGS[k] && !Score.ready(k));
        if (more.length) { this.preloading = true; Score.need(more[0]).catch(() => {}).finally(() => { this.preloading = false; Score.release([sid, ...this.next(sid)]); }); }
      }
      return;
    }
    if (Score.cur || Score.old.length) { Score.want(null, D.ac, D.out); Score.update(); }
    const key = id && this.keyOf(THEMES[id]);
    if (!this.cur ? id : (this.cur.id !== id || this.cur.key !== key)) this.start(D, id, key);
    if (this.cur) this.schedule(D);
  },

  start(D, id, key) {
    const { ac } = D, t = ac.currentTime;
    if (this.cur) {
      const g = this.cur.gain;
      g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + MUSIC.fade);
      setTimeout(() => g.disconnect(), (MUSIC.fade + 4) * 1000);
      this.cur = null;
    }
    if (!id) return;
    const T = THEMES[id], gain = ac.createGain();
    gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(MUSIC.level * T.vol, t + MUSIC.fade);
    gain.connect(D.out);
    this.cur = { id, T, key, gain, step: 0, next: t + 0.1 };
  },

  // Lays the notes of the next quarter second
  schedule(D) {
    const c = this.cur, T = c.T, sixteenth = 60 / T.bpm / 4, end = D.ac.currentTime + MUSIC.ahead;
    while (c.next < end) {
      const bar = Math.floor(c.step / 16), s = c.step % 16;
      if (T.once && bar >= T.prog.length * T.once / 2) { this.done[c.id] = true; this.start(D, null); return; }
      this.play(D, c, T, bar, s, sixteenth);
      c.step++; c.next += sixteenth;
    }
  },

  // The notes that fall on one sixteenth
  play(D, c, T, bar, s, sx) {
    const scale = SCALES[T.scale], root = T.prog[bar % T.prog.length];
    const note = (deg, oct) => { const n = Math.floor(deg / 7), i = ((deg % 7) + 7) % 7; return midiHz(c.key + scale[i] + 12 * (n + oct)); };
    const chordDeg = k => root + [0, 2, 4][k % 3] + (k >= 3 ? 7 : 0);
    for (const L of T.layers) {
      if (L.bars && (bar - (L.from || 0)) % L.bars !== 0 && !(L.line && (bar - (L.from || 0)) % L.bars === 1)) continue;
      if (L.bars && bar < (L.from || 0)) continue;
      const v = L.v, f = INST[L.inst];
      if (L.chord && s === 0) for (let k = 0; k < L.chord; k++) f(D, c.gain, c.next, note(chordDeg(k), L.oct), sx * 16, v);
      if (L.at && L.at.includes(s)) f(D, c.gain, c.next, note(chordDeg(L.deg || 0), L.oct), sx * 2, v);
      if (L.arp && s % L.every === 0) f(D, c.gain, c.next, note(chordDeg(L.arp[(s / L.every) % L.arp.length]), L.oct), sx * L.every, v);
      if (L.line) {
        // a melody over two bars: `a` on the first pair, `b` on the next
        const half = Math.floor((bar - (L.from || 0)) / (L.bars || 2)) % 2 ? 'b' : 'a', at = ((bar - (L.from || 0)) % 2) * 16 + s;
        for (const [st, deg, len] of L.line[half]) if (st === at) f(D, c.gain, c.next, note(deg, L.oct), sx * len, v);
      }
    }
  },

  // The MUSIC slider let go: a bar of the home theme
  sample() {
    const D = Sfx.deck();
    if (!D || this.cur) return;
    const T = THEMES.home, g = D.ac.createGain();
    g.gain.value = MUSIC.level * T.vol; g.connect(D.out);
    const c = { T, key: T.key, gain: g, next: D.ac.currentTime + 0.05 }, sx = 60 / T.bpm / 4;
    for (let s = 0; s < 16; s++, c.next += sx) this.play(D, c, T, 0, s, sx);
    setTimeout(() => g.disconnect(), 4000);
  },
};

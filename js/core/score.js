'use strict';
// The score on real instruments (2026-12-05). The user wanted PS2-era depth, so the music is composed note by note
// (js/music/*.js) and played on recorded samples (music/samples: VSCO 2 CE and Fluid R3 GM, see CREDITS.txt) through
// a sampler with expression: swells and fades, darker when soft, long notes carried on by crossfaded copies, slightly
// human timing, an orchestra's seating left to right, a hall, and a limiter last so nothing clips.
//
// A song is data: SONGS[id] = { bpm, barLen, loop (the section it returns to), mix (each instrument's level),
// sections: [{ name, bars, build() → events }], and optionally gain, amb ('cave'), once (plays through one time),
// p2 (the id of its more dire second phase) and, on a phase 2 song, rise: { bars, build } (the transition into it,
// played at its own tempo while phase 1 fades, ending on phase 2's first downbeat) }.
//
// Mu holds the helpers that write events (seq, arp, pads, drums, hit, and the epic rise and impact); a song file
// takes what it needs from it inside its own function scope, so nothing collides with the game's globals.
// core/music.js decides which song should play; Score loads what it needs, plays it, and moves between songs.

const SCORE = { root: 'music/samples/', ahead: 0.6, fade: 2.2, rate: 32000, level: 1 };
const SONGS = {};

const Mu = (() => {
  const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = n => {
    const m = /^([A-G])(#|b)?(-?\d)$/.exec(n); if (!m) throw new Error('bad note ' + n);
    return 12 * (+m[3] + 1) + NAMES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  };
  const DYN = { ppp: 0.22, pp: 0.32, p: 0.45, mp: 0.6, mf: 0.74, f: 0.88, ff: 1, fff: 1.12 };
  // A line: 'mp A4.4 C5.4 F5.4< | E5.8> D5.2 C5.2 r.4 D3+A3.12'. NOTE.LENGTH in sixteenths (0.5 is a 32nd); '+'
  // stacks a chord; dynamics hold until the next one; '|' is only for reading. After the length: '<' swells, '>'
  // fades, '^' accents, "'" short, '~' tied into the next note, '/' scooped up into from below, '_' falls off.
  // o: oct (octaves up or down), tr (semitones up or down), v (a level), barLen, and anything the sampler reads
  // (attack, release, vib, vibRate, breath).
  function seq(str, inst, bar, o = {}) {
    const out = []; let t = 0, v = DYN[o.dyn || 'mf'];
    for (const tok of str.trim().split(/\s+/)) {
      if (tok === '|' || !tok) continue;
      if (DYN[tok]) { v = DYN[tok]; continue; }
      const m = /^([^.]+)\.([\d.]+)([<>^'~/_]*)$/.exec(tok); if (!m) throw new Error('bad token ' + tok);
      const len = +m[2], fl = m[3];
      if (m[1] !== 'r') for (const n of m[1].split('+')) out.push({
        t: t + bar * (o.barLen || 16), inst, m: midi(n) + 12 * (o.oct || 0) + (o.tr || 0), len: fl.includes("'") ? len * 0.45 : len,
        v: v * (fl.includes('^') ? 1.2 : 1) * (o.v || 1), swell: fl.includes('<') ? 1 : fl.includes('>') ? -1 : 0,
        tie: fl.includes('~'), scoop: fl.includes('/'), fall: fl.includes('_'), o,
      });
      t += len;
    }
    return out;
  }
  // Broken chords: one chord a bar (null for none), notes picked by pat every `every` sixteenths (-1 rests; an
  // index past the chord's top goes up an octave); acc: a level for each step in turn.
  function arp(chords, pat, inst, bar, o = {}) {
    const out = [], bl = o.barLen || 16, every = o.every || 2, v = DYN[o.dyn || 'mp'] * (o.v || 1);
    chords.forEach((ch, b) => {
      if (!ch) return;
      const ns = ch.split(' ').map(midi);
      for (let s = 0, i = 0; s < bl; s += every, i++) {
        const k = pat[i % pat.length]; if (k < 0) continue;
        const acc = o.acc ? o.acc[i % o.acc.length] : o.accent && i === 0 ? 1.15 : 1;
        out.push({ t: (bar + b) * bl + s, inst, m: ns[k % ns.length] + 12 * Math.floor(k / ns.length) + 12 * (o.oct || 0) + (o.tr || 0), len: o.hold || every, v: v * acc, swell: 0, o });
      }
    });
    return out;
  }
  // Held chords, one a bar (or one every `per` bars), each note swelling (swell: 1), fading (-1) or held (0)
  function pads(chords, inst, bar, o = {}) {
    const bl = o.barLen || 16, per = o.per || 1, out = [];
    chords.forEach((ch, b) => { if (ch) for (const n of ch.split(' ')) out.push({ t: (bar + b * per) * bl, inst, m: midi(n) + 12 * (o.oct || 0) + (o.tr || 0), len: bl * per, v: DYN[o.dyn || 'p'] * (o.v || 1), swell: o.swell ?? 1, o }); });
    return out;
  }
  // A drum line: 16 characters a bar ('|' between bars, repeated to fill); '.' nothing, 1-9 how hard (x 6, X 9).
  // ks: which recording for soft..hard hits (sample numbers, see DRUMS); m: the note of a pitched drum.
  function drums(str, inst, bar, bars, o = {}) {
    const pats = str.split('|'), out = [], bl = o.barLen || 16, ks = o.ks || DRUMS[inst] || [0];
    for (let b = 0; b < bars; b++) {
      const p = pats[b % pats.length];
      for (let i = 0; i < p.length; i++) {
        const c = p[i]; if (c === '.' || c === ' ') continue;
        const lv = c === 'x' ? 6 : c === 'X' ? 9 : +c;
        out.push({ t: (bar + b) * bl + i, inst, m: o.m != null ? midi(o.m) : null, k: ks[Math.min(ks.length - 1, Math.floor((lv - 1) / 9 * ks.length))], len: 4, v: (0.35 + 0.65 * lv / 9) * (o.v || 1), swell: 0, o });
      }
    }
    return out;
  }
  // One hit of an unpitched recording, by its number: at a bar and a sixteenth
  const hit = (inst, k, bar, step, dyn = 'mf', o = {}) => ({ t: bar * (o.barLen || 16) + step, inst, k, m: null, len: 4, v: DYN[dyn], swell: 0, o });
  // Which recording each unpitched instrument uses for soft..hard (sample numbers from music/samples/index.json)
  const DRUMS = {
    odaiko: [3, 2, 0, 1], taiko: [3, 2, 0, 1], shime: [3, 2, 0, 1], bdrum: [1, 0], snare: [2, 0, 1], crash: [0, 1],
    wood: [3, 2], timp: [0, 1, 2, 3, 4], timproll: [0, 1], gong: [1, 0], cym: [2, 0], rin: [0, 1, 2, 3], chime: [0],
  };
  // The epic rise into a phase 2: `bars` bars on the root (a note name like 'A1' for the low end) that build from
  // almost nothing to everything, timpani and snare rolls, low brass and trembling cellos swelling a half step
  // apart, a cymbal swell, and the strings climbing. The last bar's end is phase 2's first downbeat.
  // o.barLen for a song not in 4/4 (12 for 3/4 or 6/8); o.light leaves out the low brass.
  function rise(root, bars = 2, o = {}) {
    const r = midi(root), n = x => { const names = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']; return names[x % 12] + (Math.floor(x / 12) - 1); };
    const bl = o.barLen || 16, len = bars * bl, ev = [], B = { barLen: bl };
    ev.push(...seq(`pp ${n(r)}+${n(r + 12)}.${len}<`, 'tuba', 0, { ...B, attack: 0.3 }));
    ev.push(...seq(`pp ${n(r + 12)}+${n(r + 19)}.${len}<`, 'tbn', 0, { ...B, attack: 0.3 }));
    ev.push(...seq(`p ${n(r + 24)}+${n(r + 25)}.${len}<`, 'vctrem', 0, { ...B, attack: 0.2 }));
    ev.push(...seq(`pp ${n(r + 36)}+${n(r + 37)}.${len}<`, 'vln', 0, { ...B, attack: 0.4 }));
    // the strings climb: an eighth each, up the scale of the root's minor, faster at the end
    const scale = [0, 2, 3, 5, 7, 8, 11, 12, 14, 15, 17, 19, 20, 23, 24];
    for (let i = 0; i < len / 2; i++) ev.push({ t: i * 2, inst: 'vlaspic', m: r + 24 + scale[Math.min(scale.length - 1, Math.floor(i * scale.length / (len / 2)))], len: 2, v: 0.4 + 0.6 * i / (len / 2), swell: 0, o: {} });
    ev.push(hit('timproll', 0, 0, 0, 'mf', B), hit('cym', 1, bars - 1, 0, 'mf', B));
    for (let i = 0; i < bl; i++) ev.push({ t: len - bl + i, inst: 'snare', k: i > bl - 4 ? 1 : 0, m: null, len: 1, v: 0.3 + 0.7 * i / (bl - 1), swell: 0, o: {} });
    // the giant drum: on the beats, then every eighth, then every sixteenth into the downbeat
    for (let b = 0; b < bars; b++) for (let i = 0; i < bl; i++) {
      const last = b === bars - 1, step = last ? (i >= bl / 2 ? 1 : 2) : bars > 1 && b === bars - 2 ? 4 : 8;
      if (i % step === 0) ev.push({ t: b * bl + i, inst: 'odaiko', k: last ? 1 : 0, m: null, len: 1, v: last ? 0.75 + 0.25 * i / bl : 0.7, swell: 0, o: {} });
    }
    return o.light ? ev.filter(e => !['tuba', 'tbn'].includes(e.inst)) : ev;
  }
  // The blow that lands on phase 2's first downbeat: gong, crash, bass drum, giant drum, timpani, and the low brass
  // and basses all on the root
  // o.barLen for a song not in 4/4; o.skip: instruments to leave out
  function impact(root, bar = 0, o = {}) {
    const r = midi(root), n = x => ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'][x % 12] + (Math.floor(x / 12) - 1), B = { barLen: o.barLen || 16 };
    return [
      hit('gong', 0, bar, 0, 'ff', B), hit('crash', 1, bar, 0, 'ff', B), hit('bdrum', 0, bar, 0, 'ff', B), hit('odaiko', 1, bar, 0, 'ff', B), hit('timp', 2, bar, 0, 'ff', B),
      ...seq(`ff ${n(r)}+${n(r + 12)}.8>`, 'tuba', bar, { ...B, release: 1.2 }), ...seq(`ff ${n(r + 12)}+${n(r + 19)}.8>`, 'tbn', bar, { ...B, release: 1.2 }),
      ...seq(`ff ${n(r)}.8>`, 'cb', bar, { ...B, release: 1 }), ...seq(`ff ${n(r + 12)}.8>`, 'vc', bar, { ...B, release: 1 }),
    ].filter(e => !(o.skip || []).includes(e.inst)).map(e => ({ ...e, v: e.v * (o.v || 1.5) }));  // the loudest moment of the fight
  }
  return { midi, DYN, seq, arp, pads, drums, hit, rise, impact, DRUMS };
})();

// Where each instrument sits, left to right, as an orchestra is seated, and how much of the hall it gets
const SEAT = {
  vln: [-0.45, 0.55], vla: [0.15, 0.55], vc: [0.4, 0.5], vctrem: [0.35, 0.5], vcpizz: [0.4, 0.5], cb: [0.55, 0.45],
  harp: [-0.6, 0.6], piano: [-0.05, 0.45], flute: [-0.15, 0.6], oboe: [0.05, 0.55], clar: [0.2, 0.55], horn: [-0.3, 0.75],
  glock: [-0.35, 0.7], timp: [0.25, 0.6], timproll: [0.25, 0.65], gong: [0.1, 0.8], cym: [-0.2, 0.75],
  vlnspic: [-0.45, 0.45], vlaspic: [0.15, 0.45], vcspic: [0.4, 0.4], cbspic: [0.55, 0.35],
  tbn: [0.3, 0.6], tbnstac: [0.3, 0.55], hornstac: [-0.3, 0.65], tpt: [0.05, 0.55], tptstac: [0.05, 0.5], tuba: [0.45, 0.5], tubastac: [0.45, 0.45],
  snare: [0.1, 0.5], crash: [-0.25, 0.6], bdrum: [0, 0.5], shime: [0.35, 0.45], odaiko: [-0.1, 0.6], taiko: [0.2, 0.5],
  wood: [-0.2, 0.7], rin: [-0.4, 0.8], chime: [0.4, 0.8], shaku: [0.1, 0.6], sham: [0.35, 0.4],
  gmkoto: [-0.35, 0.55], gmsham: [0.35, 0.4], gmshaku: [0.1, 0.65], gmtaiko: [0, 0.55], gmwood: [-0.15, 0.7],
  organ: [0, 0.85], organped: [0, 0.8], marimba: [-0.3, 0.5], bassoon: [0.25, 0.5],
  // the choir stands behind the orchestra, deep in the hall
  gmchoir: [0, 0.9], gmoohs: [0.1, 0.9], gmtubes: [-0.2, 0.8], gmharpsi: [-0.3, 0.45], gmtrem: [-0.4, 0.5], gmmbox: [0.3, 0.6],
};

const Score = {
  index: null, buf: {}, want_: {}, failed: false, comp: {},
  ac: null, hall: null, cur: null, old: [],

  // ---------------------------------------------------------------- loading
  // Samples are decoded at 32 kHz (the PS2's own rate), which keeps memory down; any context plays them.
  async loadIndex() {
    if (this.index) return this.index;
    if (window.SAMPLE_BUNDLE) return (this.index = window.SAMPLE_BUNDLE['index.json']);
    const r = await fetch(SCORE.root + 'index.json'); if (!r.ok) throw new Error('no sample index');
    return (this.index = await r.json());
  },
  async bytes(f) {
    if (window.SAMPLE_BUNDLE) { const b = atob(window.SAMPLE_BUNDLE.files[f]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }
    const r = await fetch(SCORE.root + f); if (!r.ok) throw new Error('missing ' + f); return r.arrayBuffer();
  },
  // The compiled events of a song (or its rise), cached
  compiled(id, part = 'song') {
    const k = id + ':' + part; if (this.comp[k]) return this.comp[k];
    const S = SONGS[id], secs = part === 'rise' ? [{ name: 'RISE', ...S.rise }] : S.sections, bl = S.barLen || 16;
    let at = 0; const ev = [], starts = [];
    for (const sec of secs) { starts.push(at * bl); for (const e of sec.build()) ev.push({ ...e, t: e.t + at * bl }); at += sec.bars; }
    ev.sort((a, b) => a.t - b.t);
    const insts = [...new Set(ev.map(e => e.inst))];
    return (this.comp[k] = { ev, starts, total: at * bl, loopAt: part === 'rise' ? 0 : starts[S.loop || 0], insts });
  },
  instsOf(id) {
    const S = SONGS[id]; if (!S) return [];
    const set = new Set(this.compiled(id).insts); if (S.rise) for (const i of this.compiled(id, 'rise').insts) set.add(i);
    if (S.p2 && SONGS[S.p2]) for (const i of this.instsOf(S.p2)) set.add(i);
    return [...set];
  },
  // Loads every sample a song (and its phase 2) uses; six at a time. Resolves when they're all in.
  async need(ids, onp) {
    await this.loadIndex();
    const dec = new OfflineAudioContext(1, 1, SCORE.rate), jobs = [];
    for (const id of [].concat(ids)) for (const inst of this.instsOf(id)) {
      if (!this.index[inst]) { console.warn('score: no instrument', inst, 'in', id); continue; }
      for (const s of this.index[inst].notes) if (!this.buf[s.f] && !this.want_[s.f]) { this.want_[s.f] = true; jobs.push(s); }
    }
    let done = 0, next = 0;
    await Promise.all([...Array(6)].map(async () => {
      while (next < jobs.length) {
        const s = jobs[next++];
        try { this.buf[s.f] = await dec.decodeAudioData(await this.bytes(s.f)); } finally { delete this.want_[s.f]; }
        onp && onp(++done, jobs.length);
      }
    }));
  },
  ready(id) {
    if (!this.index || !SONGS[id]) return false;
    for (const inst of this.instsOf(id)) for (const s of (this.index[inst] || { notes: [] }).notes) if (!this.buf[s.f]) return false;
    return true;
  },
  // Lets go of samples no song in `keep` uses
  release(keep) {
    if (!this.index) return;
    const used = new Set(); for (const id of keep) for (const inst of this.instsOf(id)) for (const s of (this.index[inst] || { notes: [] }).notes) used.add(s.f);
    for (const f in this.buf) if (!used.has(f)) delete this.buf[f];
  },

  // ---------------------------------------------------------------- the hall
  makeHall(ac, dest) {
    const sr = ac.sampleRate, len = Math.ceil(sr * 4.2), ir = ac.createBuffer(2, len, sr), pre = Math.floor(sr * 0.03);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c); let lp = 0;
      for (const [ms, a] of [[0, 0.35], [13, 0.3], [23, 0.28], [37, 0.24], [52, 0.2], [71, 0.16], [94, 0.12]]) d[pre + Math.floor(sr * (ms + c * 4.1) / 1000)] += a * (c ? -1 : 1);
      for (let i = pre; i < len; i++) { const x = (i - pre) / (len - pre), k = 0.6 - 0.5 * x; lp += k * ((Math.random() * 2 - 1) - lp); d[i] += lp * Math.exp(-x * 5.5) * Math.min(1, (i - pre) / (sr * 0.08)) * 0.5; }
    }
    const master = ac.createGain(), comp = ac.createDynamicsCompressor(), dry = ac.createGain(), wet = ac.createGain(), rev = ac.createConvolver(), rg = ac.createGain();
    comp.threshold.value = -12; comp.ratio.value = 2.5; comp.attack.value = 0.02; comp.release.value = 0.3;
    // a limiter last, as a mastered track has, so the loudest moments never clip
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.12;
    rev.buffer = ir; rg.gain.value = 0.5; master.gain.value = 2.4 * SCORE.level;
    dry.connect(master); wet.connect(rev); rev.connect(rg); rg.connect(master); master.connect(comp); comp.connect(lim); lim.connect(dest);
    const noise = ac.createBuffer(1, sr * 2, sr), nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    return { ac, master, dry, wet, noise };
  },
  // One song's own way into the hall, so two can cross-fade: its level, and a seat for each instrument
  makeBus(H, gain = 1) {
    const { ac } = H, dry = ac.createGain(), wet = ac.createGain();
    dry.gain.value = wet.gain.value = gain; dry.connect(H.dry); wet.connect(H.wet);
    return { ac, H, dry, wet, seats: {}, noise: H.noise, gain };
  },
  seat(P, inst) {
    if (P.seats[inst]) return P.seats[inst];
    const { ac } = P, [pan, send] = SEAT[inst] || [0, 0.5], g = ac.createGain(), p = ac.createStereoPanner(), w = ac.createGain();
    p.pan.value = pan; w.gain.value = send; g.connect(p); p.connect(P.dry); p.connect(w); w.connect(P.wet);
    return (P.seats[inst] = g);
  },
  pick(inst, m, k) {
    const ns = this.index[inst].notes;
    if (m == null) return ns[(k || 0) % ns.length];
    let d = Infinity; for (const s of ns) d = Math.min(d, Math.abs(s.m - m));
    const near = ns.filter(s => Math.abs(s.m - m) === d);
    return near[(Math.random() * near.length) | 0];
  },

  // ---------------------------------------------------------------- one note
  // Soft notes are darker; a note longer than its sample is carried on by fresh copies of the sample's sustain,
  // crossfaded; plucked and struck notes ring on and are damped gently when they end.
  note(P, e, t, sx, level) {
    const { ac } = P, info = this.index[e.inst]; if (!info) return;
    const s = this.pick(e.inst, e.m, e.k), buf = this.buf[s.f]; if (!buf) return;
    const rate = e.m == null ? (e.o.rate || 1) : Math.pow(2, (e.m - s.m - s.tune / 100) / 12);
    const v = level * e.v * (0.94 + Math.random() * 0.12), held = e.len * sx + (e.tie ? 0.18 : 0);
    const sus = info.kind === 'sus', rel = e.o.release ?? (sus ? 0.45 : 1.2), atk = e.o.attack ?? (sus ? 0.06 : 0.002);
    const out = ac.createGain(), lp = ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.Q.value = 0.5; lp.frequency.value = Math.min(18000, 1400 + 15000 * Math.pow(Math.min(1, e.v), 1.6));
    out.connect(lp); lp.connect(this.seat(P, e.inst));
    const g = out.gain, end = t + held;
    g.setValueAtTime(0, t);
    if (e.swell > 0) { g.linearRampToValueAtTime(v * 0.35, t + atk + 0.05); g.linearRampToValueAtTime(v, t + Math.max(atk + 0.1, held * 0.7)); }
    else if (e.swell < 0) { g.linearRampToValueAtTime(v, t + atk); g.linearRampToValueAtTime(v * 0.3, end); }
    else g.linearRampToValueAtTime(v, t + atk);
    if (e.swell >= 0) g.setValueAtTime(v, end);
    g.setTargetAtTime(0, end, rel / 3);
    const stopAt = end + rel + 0.2, len = buf.duration / rate;
    // bends: scooped up into from below, or falling off at the end; a vibrato that comes in late, as a player's does
    const shape = src => {
      if (e.scoop) { src.detune.setValueAtTime(-160, t); src.detune.setTargetAtTime(0, t, 0.05); }
      if (e.fall) { src.detune.setValueAtTime(0, Math.max(t, end - 0.05)); src.detune.linearRampToValueAtTime(-260, end + rel); }
      if (e.o.vib && held > 0.35) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = e.o.vibRate || 5.2; lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + 0.3); lg.gain.linearRampToValueAtTime(e.o.vib, t + 0.9); l.connect(lg); lg.connect(src.detune); l.start(t); l.stop(stopAt); }
    };
    // a breath of air at the start of a blown note
    if (e.o.breath) {
      const n = ac.createBufferSource(), bp = ac.createBiquadFilter(), ng = ac.createGain(); n.buffer = P.noise;
      bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 1.2;
      ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(v * e.o.breath * (e.scoop ? 1.6 : 1), t + 0.03); ng.gain.setTargetAtTime(v * e.o.breath * 0.15, t + 0.08, 0.1); ng.gain.setTargetAtTime(0, end, rel / 3);
      n.connect(bp); bp.connect(ng); ng.connect(lp); n.start(t, Math.random()); n.stop(Math.min(stopAt, t + 1.9));
    }
    if (!sus || stopAt <= t + len) { const src = ac.createBufferSource(); src.buffer = buf; src.playbackRate.value = rate; shape(src); src.connect(out); src.start(t); src.stop(Math.min(stopAt, t + len)); return; }
    // carry a long note: each copy starts past the attack and overlaps the last by xf seconds
    const xf = Math.min(0.7, len * 0.25), skip = Math.min(1.2, len * 0.3);
    let at = t, off = 0;
    while (at < stopAt) {
      const src = ac.createBufferSource(), cg = ac.createGain(), piece = len - off;
      src.buffer = buf; src.playbackRate.value = rate; shape(src); src.connect(cg); cg.connect(out);
      cg.gain.setValueAtTime(off ? 0 : 1, at); if (off) cg.gain.linearRampToValueAtTime(1, at + xf);
      const fadeAt = at + piece - xf - 0.1;
      if (fadeAt < stopAt) { cg.gain.setValueAtTime(1, fadeAt); cg.gain.linearRampToValueAtTime(0, fadeAt + xf); }
      src.start(at, off * rate); src.stop(Math.min(stopAt, at + piece));
      at = fadeAt; off = skip;
    }
  },

  // The sound of a place under the music: wind through stone, a low rumble, and water dripping somewhere
  ambience(P, kind, t0, t1) {
    const { ac } = P; if (kind !== 'cave') return;
    const wind = ac.createBufferSource(), bp = ac.createBiquadFilter(), wg = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
    wind.buffer = P.noise; wind.loop = true; bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 2.2;
    lfo.frequency.value = 0.07; lg.gain.value = 180; lfo.connect(lg); lg.connect(bp.frequency);
    wg.gain.setValueAtTime(0, t0); wg.gain.linearRampToValueAtTime(0.03, t0 + 4);
    wind.connect(bp); bp.connect(wg); wg.connect(P.dry); wg.connect(P.wet);
    const rum = ac.createBufferSource(), rl = ac.createBiquadFilter(), rgn = ac.createGain();
    rum.buffer = P.noise; rum.loop = true; rum.playbackRate.value = 0.25; rl.type = 'lowpass'; rl.frequency.value = 70; rgn.gain.value = 0.04;
    rum.connect(rl); rl.connect(rgn); rgn.connect(P.dry);
    for (const n of [wind, rum, lfo]) { n.start(t0); n.stop(t1); }
    for (let t = t0 + 1 + Math.random() * 2; t < t1; t += 1.2 + Math.random() * 3.5) {
      const o = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner(), f = 900 + Math.random() * 1500;
      o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.05);
      const a = 0.012 + Math.random() * 0.02; g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      p.pan.value = Math.random() * 1.6 - 0.8; o.connect(g); g.connect(p); p.connect(P.wet); p.connect(P.dry);
      o.start(t); o.stop(t + 0.1);
    }
  },

  // ---------------------------------------------------------------- playing
  // A player runs one song (or one rise) from a time on: events are laid a little ahead, and it loops from `loop`.
  player(id, part, base, gain) {
    const S = SONGS[id], C = this.compiled(id, part);
    return { id, part, S, C, sx: 60 / S.bpm / 4, base, i: 0, looped: false, done: false, bus: this.makeBus(this.hall, gain), ambUntil: 0 };
  },
  human: () => (Math.random() - 0.5) * 0.024,
  run(P, until) {
    const now = this.ac.currentTime, S = P.S;
    if (S.amb && P.part === 'song' && P.ambUntil < until + 5) { const from = Math.max(P.ambUntil, now); this.ambience(P.bus, S.amb, from, from + 30); P.ambUntil = from + 30; }
    while (!P.done) {
      if (P.i >= P.C.ev.length) {
        if (P.part === 'rise' || S.once) { P.done = true; P.endAt = P.base + (P.C.total - (P.looped ? P.C.loopAt : 0)) * P.sx; break; }
        P.base += (P.looped ? P.C.total - P.C.loopAt : P.C.total) * P.sx; P.looped = true; P.i = P.C.ev.findIndex(e => e.t >= P.C.loopAt);
      }
      const e = P.C.ev[P.i], when = P.base + (e.t - (P.looped ? P.C.loopAt : 0)) * P.sx;
      if (when > until) break;
      this.note(P.bus, e, Math.max(now, when + this.human()), P.sx, S.mix[e.inst] ?? 0.3);
      P.i++;
    }
  },
  fadeOut(P, secs) {
    const now = this.ac.currentTime;
    for (const g of [P.bus.dry.gain, P.bus.wet.gain]) { g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0, now + secs); }
    P.dieAt = now + secs; this.old.push(P);
  },
  // Where the current song is, in sixteenths from its start (for the listening page's display)
  pos() { const P = this.cur; if (!P) return -1; const s = (this.ac.currentTime - P.base) / P.sx; return P.looped ? P.C.loopAt + s : s; },

  // What the game (or the listening page) wants playing now: null for silence. Switching fades one out and the
  // next in; into a song's phase 2 the rise plays first, timed so phase 2 lands on its end.
  want(id, ac, out) {
    if (!ac) return;
    if (this.ac !== ac) { this.ac = ac; this.hall = this.makeHall(ac, out); this.cur = null; this.old = []; }
    const cur = this.cur, have = cur && (cur.rise ? cur.to : cur.id);
    if (have === id) return;
    if (!id) { if (cur) { this.fadeOut(cur, SCORE.fade); if (cur.rise) this.fadeOut(cur.rise, 0.5); } this.cur = null; return; }
    const S = SONGS[id]; if (!S) return;
    if (!this.ready(id)) { if (!this.loading) { this.loading = id; this.need(id).catch(e => { console.warn('score:', e.message); this.failed = true; }).finally(() => { this.loading = null; }); } return; }
    const now = ac.currentTime, gain = S.gain || 1;
    if (cur && SONGS[cur.id] && SONGS[cur.id].p2 === id && S.rise && !cur.rise) {
      // into phase 2: start the rise on phase 1's next bar line (never mid-bar); phase 1 fades under it; phase 2
      // starts as it ends. A bar is at most a couple of seconds, so the game's phase scene still lines up.
      const beat = cur.sx * (SONGS[cur.id].barLen || 16), t0 = cur.base + Math.ceil((now + 0.08 - cur.base) / beat) * beat;
      const R = this.player(id, 'rise', t0, gain), riseLen = R.C.total * R.sx;
      const next = this.player(id, 'song', t0 + riseLen, gain);
      for (const g of [cur.bus.dry.gain, cur.bus.wet.gain]) { g.setValueAtTime(g.value, t0); g.linearRampToValueAtTime(0, t0 + riseLen * 0.85); }
      cur.dieAt = t0 + riseLen; this.old.push(cur);
      next.rise = R; next.to = id; this.cur = next; return;
    }
    // S.cut: the old song stops almost at once (a boss falls); a song's own 'out' is how slowly it leaves (a fight
    // ebbing back to the floor's hush); S.in is how slowly a song swells in
    const leave = S.cut ? 0.2 : (cur && SONGS[cur.id] && SONGS[cur.id].out) || SCORE.fade;
    if (cur) { this.fadeOut(cur, leave); if (cur.rise) this.fadeOut(cur.rise, Math.min(leave, 0.5)); }
    const P = this.player(id, 'song', now + (S.cut ? 0.05 : 0.15), gain);
    if (!S.hard) for (const g of [P.bus.dry.gain, P.bus.wet.gain]) { g.setValueAtTime(0, now); g.linearRampToValueAtTime(gain, now + (S.in || 1.2)); }
    this.cur = P;
  },
  // Lays the notes of the next moment; call it often (each frame in the game)
  update() {
    if (!this.ac) return;
    const until = this.ac.currentTime + SCORE.ahead, now = this.ac.currentTime;
    if (this.cur) { if (this.cur.rise) this.run(this.cur.rise, until); this.run(this.cur, until); }
    this.old = this.old.filter(P => {
      if (now < P.dieAt) { if (P.part !== 'song' || now < P.dieAt - 0.5) this.run(P, Math.min(until, P.dieAt)); return true; }
      setTimeout(() => { try { P.bus.dry.disconnect(); P.bus.wet.disconnect(); } catch (e) {} }, 4000); return false;
    });
  },
  // A song that plays once (the fanfare) has finished
  finished(id) { const P = this.cur; return !!(P && P.id === id && P.done && this.ac.currentTime > P.endAt + 1); },

  // ---------------------------------------------------------------- checking
  // Renders sections [from, to) of a song offline (or its rise, part 'rise'); for the listening page's check
  async render(id, from = 0, to = null, tail = 3, part = 'song') {
    const S = SONGS[id], C = this.compiled(id, part), sx = 60 / S.bpm / 4, a = C.starts[from], b = to == null ? C.total : C.starts[to] ?? C.total;
    const secs = (b - a) * sx + tail, ac = new OfflineAudioContext(2, Math.ceil(44100 * secs), 44100), H = this.makeHall(ac, ac.destination), P = this.makeBus(H, S.gain || 1);
    if (S.amb && part === 'song') this.ambience(P, S.amb, 0, secs);
    for (const e of C.ev) if (e.t >= a && e.t < b) this.note(P, e, Math.max(0, 0.05 + (e.t - a) * sx + this.human()), sx, S.mix[e.inst] ?? 0.3);
    return ac.startRendering();
  },
};

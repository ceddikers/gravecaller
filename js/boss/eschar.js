'use strict';
// Eschar, the C-rank promotion boss. It is fought alone, in a field of flowers that its arrival burns.
//
// The question it keeps asking is which sword is out. Silver hits once, and then it's over. Crystal leaves
// something behind, which breaks later. With both, silver lands first and crystal answers. Then its
// wings come, and carry the same body to new places.
//
// How it moves is in eschar-acts.js, eschar-moves.js and eschar-staged.js, and what it leaves on the floor
// is in eschar-fx.js. A move here says which action it plays, how it aims, where it hits and when it is
// over. Its times and its points (forward and right of where it began, in art pixels) are the action's
// own, so what it does, what is painted and what hits can't drift apart.

// What each kind of blow takes: a share of the hunter's whole health, so his level makes no difference.
// shove: how far it throws him. down: true knocks him down, false never does
const ES_BLOWS = {
  cut: { dmg: 0.16 }, heavy: { dmg: 0.21, shove: 520 }, stab: { dmg: 0.2, shove: 520 }, sweep: { dmg: 0.18, shove: 420 },
  ice: { dmg: 0.17, shove: 260 }, shard: { dmg: 0.12, shove: 200 }, pulse: { dmg: 0.13, shove: 560 }, spin: { dmg: 0.16, shove: 360 },
  fire: { dmg: 0.2, shove: 300 }, wall: { dmg: 0.27, shove: 760 }, dive: { dmg: 0.2, shove: 560, down: true }, wings: { dmg: 0.22, shove: 760 },
  fall: { dmg: 0.26, shove: 620 }, light: { dmg: 0.16, shove: 260 }, reap: { dmg: 0.26, shove: 720 }, feather: { dmg: 0.11, shove: 180, down: false }, vigil: { dmg: 0.46, shove: 900 },
};

// Shapes, by the action's own points. raw: how far along it will have gone by then (see ahead).
// a: turned this far to its right
const esCone = (b, raw, f, s, a, span, r) => { const p = b.body.ahead(raw, f, s); return Shape.cone(p.x, p.y, b.body.dir + a, span, r); };
const esRound = (b, raw, f, s, r) => { const p = b.body.ahead(raw, f, s); return Shape.circle(p.x, p.y, r); };
const esStrip = (b, raw, f, s, a, len, w) => { const p = b.body.ahead(raw, f, s); return Shape.lane(p.x, p.y, b.body.dir + a, len, w); };
// a strip through a point, as crystal grows
const esThrough = (b, raw, f, s, a, len, w) => { const l = len * b.body.iceLen; return esStrip(b, raw, f - Math.cos(a) * l * ART_S / 2, s - Math.sin(a) * l * ART_S / 2, a, l, w); };
// (and the spot they all come out of)
const esPetals = (b, n, turn, span, r) => [esRound(b, 0, 0, 0, 46)].concat(Array.from({ length: n }, (_, i) => esCone(b, 0, 0, 0, (i + turn) / n * TAU, span, r * b.body.bloomK)));
// Skyreap: its line, or (turned) the one that crosses it there
const ES_REAP = { len: 1080 * AU, wide: 190, over: 1.3, from: 1.66, lock: 2.45 };
const esReapLane = (b, turn = 0) => { const B = b.body, a = B.dir + turn, o = B.base; return Shape.lane(o.x - Math.cos(a) * ES_REAP.len / 2, o.y - Math.sin(a) * ES_REAP.len / 2, a, ES_REAP.len, ES_REAP.wide); };

// aim: [from, to, radians a second]: when it turns to follow you. raw, near and fit: each window can also
//   stretch how far it goes, so that once it has gone raw, you are near units ahead. fit: the least and most
// hits: t (when it lands), w (when its mark is painted), next (when its faint outline is first shown), lock
//   (when its mark stops following it: the first aim's end if it isn't said), to (it runs out from where it starts
//   until then), g (painted as one with the others of the same g), at(b): its shape, or several
// blue: [from, until] when a Counter stops it. end: when it can do something else. link: when it can go on to the
// next move of a set, or answer someone greedy (see moveOver). sfx: [when, sound, ...]
// far: how close it comes before it starts. room: how far from the edge it has to be
const ESM = {
  // ---- silver
  bow: {
    end: 3.3, link: 2.1, far: 330, aim: [[0, 1.08, 2.6]], raw: [30], near: 170, fit: [0.5, 2.4],
    hits: [{ t: 1.56, w: 0.15, blow: 'heavy', at: b => esStrip(b, 30, 20, 0, 0, 430 * b.body.silverK, 105) }],
    sfx: [[0.1, 'esBreath'], [0.45, 'esBend'], [1.48, 'esCut', 0], [1.56, 'esSlam', 1]],
  },
  harvest: {
    end: 3.1, link: 1.95, far: 240, aim: [[0, 0.95, 3]], raw: [24], near: 140, fit: [0.5, 2.6],
    hits: [{ t: 1.36, w: 0.1, blow: 'sweep', at: b => esCone(b, 24, 10, 0, 0, 3.4, 285 * b.body.silverK) }],
    sfx: [[0.05, 'esBend'], [1.28, 'esCut', 0], [1.4, 'esSlam', 0]],
  },
  turned: {
    end: 3.15, link: 2.1, far: 330, aim: [[0, 1.05, 3.2]], raw: [92], near: 190, fit: [0.4, 1.5], blue: [0.85, 1.46],
    // (from where it began, so that it can be countered from in front as it comes round)
    hits: [{ t: 1.5, w: 0.15, blow: 'stab', at: b => { const B = b.body, p = B.point(8, 0), q = B.ahead(92); return Shape.lane(p.x, p.y, B.dir, Math.max(60, dist(p, q)) + 310 * B.silverK, 104); } }],
    sfx: [[0.1, 'esDrag'], [0.85, 'counterTell'], [1.44, 'esCut', 0], [1.52, 'esSlam', 0]],
  },

  // ---- crystal
  splinter: {
    end: 3.75, link: 3.2, far: 250, room: 190, aim: [[0, 0.7, 3.4]], raw: [52], near: 130, fit: [0.4, 1.8],
    hits: [
      { t: 1.14, w: 0.1, blow: 'cut', at: b => esCone(b, 38, 12, 0, 0, 1.9, 290) },
      { t: 1.68, w: 1.16, next: 0.3, blow: 'cut', at: b => esCone(b, 52, 26, 0, 0, 1.9, 270) },
      { t: 2.85, to: 3.0, w: 1.6, g: 1, blow: 'ice', at: b => [[38, 0], [52, 1]].map(([raw, i]) => { const [f, s, a, len] = ES_CROSS[i]; return esStrip(b, raw, f, s, a, len * b.body.iceLen, 80); }) },
    ],
    sfx: [[0.1, 'esChime'], [1.08, 'esCut', 1], [1.2, 'esGrow'], [1.62, 'esCut', 1], [1.72, 'esGrow'], [2.4, 'esStrain'], [2.85, 'esShatter', 1]],
  },
  scatter: {
    end: 4.6, link: 4.15, far: 250, room: 130, aim: [[0, 0.74, 3.4]],
    hits: [
      { t: 1.18, w: 0.1, blow: 'cut', at: b => esCone(b, 0, 8, 0, 0, 2.2, 245) },
      ...ES_FAN.map((q, i) => ({ t: 2.6 + i * 0.34, w: 1.25 + i * 0.1, blow: 'shard', at: b => esRound(b, 0, q[0], q[1], b.parts.crystal.broken ? 72 : 96) })),
    ],
    sfx: [[0.1, 'esChime'], [1.1, 'esCut', 1], [1.3, 'esGrow'], [2.1, 'esStrain'], ...[0, 1, 2, 3, 4].map(i => [2.6 + i * 0.34, 'esShatter', 0])],
  },
  rime: {
    end: 4.85, link: 4.45, far: 250, room: 200, aim: [[0, 0.62, 3.2]],
    hits: [
      { t: 1.06, w: 0.1, blow: 'cut', at: b => esCone(b, 0, 26, 38, -0.35, 1.9, 235) },
      { t: 1.81, w: 1.08, next: 0.3, blow: 'cut', at: b => esCone(b, 0, 42, -36, 0.35, 1.9, 235) },
      { t: 2.56, w: 1.83, next: 1.08, blow: 'cut', at: b => esStrip(b, 0, 10, 0, 0, 290, 96) },
      ...ES_RIME.map((q, i) => ({ t: 3.3 + i * 0.42, to: 3.44 + i * 0.42, w: 2.6 + i * 0.36, next: 1.06 + i * 0.75, blow: 'ice', at: b => esThrough(b, 0, ...q, 370, 84) })),
    ],
    sfx: [[0.1, 'esChime'], [0.97, 'esCut', 1], [1.15, 'esGrow'], [1.72, 'esCut', 1], [1.9, 'esGrow'], [2.47, 'esCut', 1], [2.62, 'esGrow'], [2.95, 'esStrain'], ...[0, 1, 2].map(i => [3.3 + i * 0.42, 'esShatter', 1])],
  },

  // ---- both
  drawC: {
    end: 2.75, link: 2.2, far: 230, aim: [[0, 1.2, 2.6]], raw: [34], near: 140, fit: [0.4, 2.4],
    hits: [{ t: 1.64, w: 0.35, blow: 'cut', at: b => esCone(b, 34, 16, 0, 0, 2.3, 285) }],
    sfx: [[0.3, 'esBreath'], [1.02, 'esGrip'], [1.31, 'esUnhook'], [1.56, 'esCut', 1]],
  },
  drawS: {
    end: 3.75, link: 2.8, far: 260, aim: [[0, 1.5, 2]], raw: [30], near: 160, fit: [0.4, 2.4],
    hits: [{ t: 2.16, w: 0.6, blow: 'heavy', at: b => esStrip(b, 30, 22, 0, 0, 370 * b.body.silverK, 124) }],
    sfx: [[0.3, 'esBreath'], [1.12, 'esGrip'], [1.64, 'esUnhook', 1], [2.06, 'esCut', 0], [2.14, 'esSlam', 1]],
  },
  voices: {
    end: 4.15, link: 3.85, far: 260, room: 170, aim: [[0, 0.72, 2.6]], raw: [38], near: 160, fit: [0.4, 2.2],
    hits: [
      { t: 1.14, w: 0.1, blow: 'heavy', at: b => esStrip(b, 26, 20, 0, 0, 380 * b.body.silverK, 110) },
      { t: 1.78, w: 1.14, next: 0.15, blow: 'cut', at: b => esStrip(b, 38, 32, 0, 0, 380, 110) },
      { t: 2.66, w: 1.8, next: 1.16, blow: 'sweep', at: b => esCone(b, 38, 38, 0, 0, 2.8, 265 * b.body.silverK) },
      { t: 3.5, to: 3.64, w: 2.3, next: 1.8, blow: 'ice', at: b => esStrip(b, 38, 70, 0, 0, 420 * b.body.iceLen, 100) },
    ],
    sfx: [[0.1, 'esDrag'], [1.04, 'esCut', 0], [1.12, 'esSlam', 0], [1.68, 'esCut', 1], [1.8, 'esGrow'], [2.56, 'esCut', 0], [3.0, 'esStrain'], [3.5, 'esShatter', 1]],
  },
  shears: {
    end: 3.2, link: 2.9, far: 360, aim: [[0, 1.02, 3]], raw: [112], near: 120, fit: [0.15, 1.7],
    hits: [
      { t: 1.72, w: 0.1, blow: 'heavy', at: b => esCone(b, 112, 102, 0, 0, 1.5, 310) },
      { t: 2.46, w: 1.42, next: 0.9, blow: 'spin', at: b => esRound(b, 112, 112, 0, 225) },
    ],
    sfx: [[0.1, 'esBend'], [1.34, 'esLeap'], [1.66, 'esSnip'], [2.38, 'esCut', 0], [2.4, 'esCut', 1]],
  },
  thresh: {
    end: 4.35, link: 3.4, far: 320, aim: [[0, 0.9, 2.6]], raw: [164], near: 70, fit: [0.35, 1.3],
    hits: [1.52, 2.14, 2.74].map((t, i) => ({ t, w: i ? t - 1.15 : 0.1, next: i ? 0.25 + i * 0.3 : undefined, blow: 'spin', at: b => esRound(b, ES_WHIRL[i], ES_WHIRL[i], 0, 205) })),
    sfx: [[0.1, 'esBend'], [1.15, 'esDrag'], [1.45, 'esWhirl', 0], [2.07, 'esWhirl', 1], [2.67, 'esWhirl', 2], [3.2, 'esSlam', 1]],
  },
  keepS: {
    end: 4.05, far: 190, aim: [[0, 0.8, 2.6]],
    hits: [{ t: 1.22, w: 0.1, blow: 'cut', at: b => esCone(b, 0, 8, 0, 0, 2.4, 265) }, { t: 2.88, w: 1.4, blow: 'pulse', at: b => esRound(b, 0, 0, 0, 190) }],
    sfx: [[0.1, 'esChime'], [1.14, 'esCut', 1], [1.8, 'esChime'], [2.86, 'esStow', 0]],
  },
  keepC: {
    end: 4.75, far: 190, aim: [[0, 0.8, 2.6]],
    hits: [{ t: 1.22, w: 0.1, blow: 'sweep', at: b => esCone(b, 0, 8, 0, 0, 2.4, 265 * b.body.silverK) }, { t: 3.02, w: 1.4, blow: 'pulse', at: b => esRound(b, 0, 0, 0, 200) }],
    sfx: [[0.1, 'esDrag'], [1.14, 'esCut', 0], [1.7, 'esDrag'], [3.0, 'esStow', 1]],
  },

  // ---- fire, with either sword
  bloom: {
    end: 4.0, link: 3.35, far: 270, room: 130, aim: [[0, 0.9, 2.4]],
    hits: [{ t: 2.76, to: 2.9, w: 1.0, g: 1, blow: 'fire', at: b => esPetals(b, 8, 0.5, 0.42, 400) }],
    sfx: [[0.2, 'esTear'], [1.15, 'esFlare'], [1.95, 'esSlam', 1], [2.75, 'esFire', 1]],
  },
  backdraft: {
    end: 4.35, link: 3.4, far: 300, aim: [[0, 0.6, 2.4], [0.6, 1.75, 0.4]],
    hits: [{ t: 2.42, to: 2.72, w: 0.3, lock: 1.75, blow: 'wall', at: b => esCone(b, 0, 10, 0, 0, 2, 440) }],
    sfx: [[0.25, 'esInhale'], [1.95, 'esHush'], [2.38, 'esFire', 2], [2.5, 'esRoar', 0.6]],
  },

  // ---- wings
  gale: {
    end: 4.0, link: 3.05, far: 460, room: 300, aim: [[0, 0.62, 3], [0.95, 1.5, 2.6]], raw: [undefined, 104], near: 110, fit: [0.55, 2],
    hits: [
      { t: 1.95, to: 2.26, w: 0.8, lock: 1.5, g: 1, blow: 'dive', at: b => { const B = b.body, p = B.ahead(-130), q = B.ahead(104); return Shape.lane(p.x, p.y, B.dir, Math.max(60, dist(p, q)), 130); } },
      { t: 2.33, w: 0.8, lock: 1.5, g: 1, blow: 'heavy', at: b => esCone(b, 104, 96, 0, 0, 1.3, 280) },
    ],
    sfx: [[0.1, 'esFlap'], [0.72, 'esGust', 0], [1.9, 'esGust', 1], [2.28, 'esSnip'], [2.32, 'esSlam', 0]],
  },
  descent: {
    end: 5.2, far: 560, room: 60, onto: true, aim: [[0, 0.7, 3], [0.7, 1.9, 2.8]], raw: [undefined, 96], near: 20, fit: [0.1, 3.4],
    hits: [
      { t: 2.67, w: 1.0, lock: 1.9, blow: 'fall', at: b => esRound(b, 96, 106, 0, 175) },
      { t: 3.6, w: 2.4, next: 1.9, lock: 1.9, g: 1, blow: 'light', at: b => [0, 1, 2, 3].map(i => esStrip(b, 96, 106, 0, Math.PI / 4 + i * Math.PI / 2, 480, 92)) },
    ],
    sfx: [[0.1, 'esFlap'], [0.72, 'esGust', 1], [1.6, 'esHush'], [2.2, 'esDive'], [2.66, 'esSlam', 1], [2.75, 'esCreep'], [3.6, 'esLight', 1]],
  },
  skyreap: {
    end: 6.4, far: 2000, aim: [[0, 0.8, 2]], fly: { back: 4.1 },
    hits: [{ t: 3.1, to: 3.95, w: 1.8, lock: ES_REAP.lock, blow: 'reap', at: b => esReapLane(b) }],
    sfx: [[0.1, 'esFlap'], [0.97, 'esGust', 1], [1.8, 'esChoir'], [2.9, 'esDive'], [3.12, 'esSweep'], [5.35, 'esFlap']],
  },
  skyreap2: {
    end: 8.0, far: 2000, aim: [[0, 0.8, 2]], fly: { back: 5.75 },
    hits: [
      { t: 3.1, to: 3.95, w: 1.8, lock: ES_REAP.lock, blow: 'reap', at: b => esReapLane(b) },
      { t: 4.75, to: 5.6, w: 3.4, next: 1.8, lock: ES_REAP.lock, blow: 'reap', at: b => esReapLane(b, ES_REAP.over) },
    ],
    sfx: [[0.1, 'esFlap'], [0.97, 'esGust', 1], [1.8, 'esChoir'], [2.9, 'esDive'], [3.12, 'esSweep'], [4.55, 'esDive'], [4.77, 'esSweep'], [7, 'esFlap']],
  },

  // ---- light
  litany: {
    end: 6.5, far: 520, room: 60, aim: [[0, 1.2, 2.6]],
    hits: ES_LANCE.map((q, i) => ({ t: esLit(i), w: 1.35 + i * 0.12, lock: 1.28, blow: 'feather', at: b => { const p = (b.body.marksAt || b.litMarks())[i]; return Shape.circle(p.x, p.y, 74); } })),
    sfx: [[0.1, 'esFlap'], [0.57, 'esGust', 0], [1.3, 'esChoir'], ...ES_LANCE.map((q, i) => [1.3 + i * 0.12, 'esFeather', i]), ...ES_LANCE.map((q, i) => [esLit(i), 'esLight', 0])],
  },
  embrace: {
    end: 3.55, link: 2.6, far: 220, aim: [[0, 1.4, 2.4]], blue: [0.35, 1.7],
    hits: [{ t: 1.83, w: 0.15, blow: 'wings', at: b => esRound(b, 0, 0, 0, 330) }],
    sfx: [[0.1, 'esFlap'], [0.35, 'counterTell'], [0.5, 'esCreep'], [1.76, 'esGust', 1], [1.8, 'esLight', 0]],
  },
  white: {
    end: 5.3, far: 250, room: 130, aim: [[0, 1.0, 2.2]],
    hits: [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const t = 2.45 + i * 0.24; return { t: t + 0.02, w: 1.1 + i * 0.12, next: 1.05, blow: 'light', at: b => esCone(b, 0, 0, 0, (i - 3.5) / 8 * TAU, 0.75, 400 * b.body.bloomK) }; }),
    sfx: [[0.2, 'esTear'], [1, 'esChoir'], [1.78, 'esSlam', 0], [1.9, 'esCreep'], ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [2.45 + i * 0.24, 'esLight', 0])],
  },
  vigil: {
    end: 10.2, far: 2000, aim: [[0, 0.3, 3]], spot: () => ({ x: PIT.cx, y: PIT.cy }),
    hits: [{ t: 8.05, w: 4.9, blow: 'vigil', at: b => esRound(b, 0, 0, 0, 640) }],
    sfx: [[0.3, 'esStow', 1], [1.2, 'esChoir'], [3, 'esChoir'], [4.5, 'esCreep'], [5, 'esChoir'], [6.9, 'esHush'], [8.02, 'esLight', 2], [8.03, 'esGust', 1]],
  },

  // ---- the last act's own
  duet: {
    end: 5.2, far: 260, room: 130, aim: [[0, 1.0, 2.2]],
    hits: [
      { t: 2.42, to: 2.56, w: 0.95, g: 1, blow: 'fire', at: b => esPetals(b, 8, 0.5, 0.44, 420) },
      { t: 3.72, w: 2.5, next: 1.5, g: 2, blow: 'light', at: b => esPetals(b, 8, 0, 0.44, 420) },
    ],
    sfx: [[0.2, 'esTear'], [1.05, 'esFlare'], [1.85, 'esSlam', 1], [2.4, 'esFire', 1], [2.5, 'esCreep'], [3.36, 'esSlam', 0], [3.7, 'esLight', 2]],
  },
};
Object.assign(ESM, {
  bloomC: ESM.bloom, backdraftC: ESM.backdraft,
  voicesW: { ...ESM.voices, sfx: [[0.1, 'esFlap'], [1, 'esGust', 0], ...ESM.voices.sfx] },
  shearsW: { ...ESM.shears, sfx: [[0.1, 'esFlap'], [1.36, 'esGust', 1], ...ESM.shears.sfx] },
  threshW: { ...ESM.thresh, sfx: [[0.1, 'esFlap'], [1.15, 'esGust', 1], ...ESM.thresh.sfx] },
});
for (const m in ESM) ESM[m].sfx = [...ESM[m].sfx].sort((a, b) => a[0] - b[0]);

const ES_FIGHT = {
  // its health is this many times what the hunter's attack comes to, with his speed and critical hits
  hp: 640, might: 1.1, r: 50, pace: [128, 380], fly: 500,
  // how much bigger its blows (and their marks) are than its animations first gave them (bigger() in framework.js)
  reach: 1.2,
  // its sword blows reach further again with its longer swords (ES_REACH), and the rest a little further (user, 2026-12-02)
  swords: ['cut', 'heavy', 'sweep', 'stab', 'spin'], more: 1.1,
  gap: [[0.15, 0.4], [0.1, 0.35], [0.05, 0.25]],
  // where each act ends, and how far down its health can go before that has happened
  wings: 0.5, vigil: 0.35, last: 0.2, floor: [0.42, 0.14, 0], floorVigil: 0.26,
  // what it has with each sword, and with both
  decks: { silver: ['bow', 'harvest', 'turned'], crystal: ['splinter', 'scatter', 'rime'], both: ['voices', 'shears', 'thresh'], fire: ['bloom', 'backdraft'] },
  acts: [
    null,
    { slow: 9, sets: [['gale', 'embrace'], ['shearsW', 'gale'], ['white'], ['embrace', 'gale', 'shearsW'], ['litany'], ['descent', 'threshW'], ['voicesW', 'embrace', 'gale'], ['skyreap'], ['threshW', 'gale', 'shearsW']] },
    { slow: 8, sets: [['duet', 'embrace'], ['gale', 'gale', 'shearsW'], ['skyreap2'], ['threshW', 'embrace', 'gale'], ['descent', 'voicesW'], ['duet', 'shearsW', 'gale'], ['litany', 'gale', 'embrace']] },
  ],
};
// How much of its health each part has (before PARTS.tough), and how much Vigil takes to stop: both
// are measured against its health, so they are the same for everybody.
// Once it has its wings, feathers fall on you while it is busy with its swords. every: how often, in each
// act. with: the moves they fall during (and between moves). Nothing that fills the field is one of them
const ES_FALL = { every: [null, [2.8, 4], [2.1, 3.1]], with: ['gale', 'embrace', 'shearsW', 'voicesW', 'threshW'] };
function esFall(b, x, y) {
  const B = b.body, f = { x0: x + rand(-70, 70), y0: y - 30, z0: 330, tx: x, ty: y, t: 0, hit: 1.3, wait: 0, k: 0.7 };
  Sfx.play('esFeather', Math.floor(rand(7)));
  B.lance.push(f);
  return new Stray(b, x, y, {
    r: 70, wait: 1.3, stay: 0.1,
    alive: () => B.lance.includes(f),
    gone: () => { B.lance = B.lance.filter(q => q !== f); },
    land: q => { Sfx.play('esLight', 0); q.strike(G.player.maxHp * ES_BLOWS.feather.dmg * b.dmgMult, ES_BLOWS.feather.shove, { down: ES_BLOWS.feather.down }); },
  });
}
// What it can answer someone greedy with: whatever suits what it is holding
const ES_ANSWERS = { silver: ['harvest', 'turned'], crystal: ['splinter'], both: ['shears', 'thresh'], wings: ['embrace', 'shearsW'] };
// (wingL: its left wing, only while it has wings. Broken, it tears the wing off itself: ES_ACTS.rip)
const ES_PARTS = { horns: 0.044, silver: 0.047, crystal: 0.047, wingL: 0.05 };
const ES_CHECK = { from: 1.2, until: 7.9, stagger: 1.5, dmg: 1150 };

class Eschar {
  constructor(x, y) {
    const P = G.player;
    this.isBoss = true; this.team = 'foe'; this.type = 'eschar'; this.name = 'ESCHAR'; this.r = ES_FIGHT.r; this.z = 0;
    this.maxHp = this.hp = Math.round(P.atkP * (1 + P.crit * 0.8) * Math.pow(P.aspd, 0.75) * ES_FIGHT.hp);
    this.first = sceneSeen('escharSeen') < 1;
    this.body = new EsBody(x, y);
    this.body.play(this.first ? 'arrive' : 'arrive2', Math.PI / 4);
    this.body.real = true;
    this.rig = this.body.rig;
    this.rig.onStep = (ft, sp) => { if (this.z < 8 && !this.body.air) { Sfx.play('esStep'); FX.dust(ft.x, ft.y, 1, null, { speed: 60, size: 6, life: 0.35 }); } };
    this.nameAt = this.first ? 7.5 : 1.5;
    this.state = 'intro'; this.t = 0; this.did = {}; this.ci = 0;
    this.act = 1; this.setIdx = 0; this.queue = []; this.loops = 0; this.enrage = 0; this.gapT = 1;
    this.stagger = 0; this.flash = 0; this.stutter = 0; this.downT = 0;
    this.parts = bossParts(Object.fromEntries(Object.entries(ES_PARTS).map(([k, v]) => [k, v * this.maxHp])));
    this.move = null; this.M = null; this.marks = []; this.check = null; this.vigilDone = false; this.alpha = 1;
    // the sword cycle: which one has stayed out, and how far through it is
    this.stays = ['silver']; this.ones = 0; this.oneN = 4; this.fireAt = 3; this.twos = 0; this.twoN = 3; this.cycles = 0; this.decks = {};
    this.was = 'silver';
    this.tgt = null; this.dead = false; this.log = [];
    this.sync(); this.px = this.x; this.py = this.y;
  }

  // out of sight, it isn't anywhere
  sync() { const b = this.body, gone = b.z > 560 && this.state !== 'intro'; this.x = gone ? -4000 : b.x; this.y = b.y; this.z = b.z; this.ang = b.ang + b.late; if (gone !== this.gone) { this.gone = gone; this.px = this.x; } }
  get down() { return ['down', 'dying', 'corpse'].includes(this.state); }
  get head() { const J = this.rig.J; return J ? { x: J.head.x, y: J.head.y } : { x: this.x, y: this.y }; }
  get dmgMult() { return ES_FIGHT.might * (1 + this.enrage * 0.1); }
  get staged() { return ['intro', 'change', 'turn', 'rip', 'dying', 'corpse'].includes(this.state); }
  get untimed() { return this.state === 'change' || this.state === 'turn' || this.state === 'rip'; }
  get gaze() { return this.state === 'change' || this.state === 'rip' || this.state === 'dying'; }   // the camera looks at it
  get winged() { return !!this.body.winged; }
  get barName() { return this.act === 1 ? 'ESCHAR, THE BURNT' : 'ESCHAR, THE BLESSED'; }
  light() { const b = this.body; return { col: b.holy > 0.5 ? [200, 176, 140] : [255, 90, 135], a: (0.32 + b.hot * 0.3) * this.alpha, r: 240 + b.hot * 190 + b.holy * 240 }; }
  // what it is holding: 'silver', 'crystal' or 'both'
  get form() { const s = this.body.sw; return s.silver === 'hand' && s.crystal === 'hand' ? 'both' : s.crystal === 'hand' ? 'crystal' : 'silver'; }

  // ------------------------------------------------------------ what it does next

  // Each of a list once, in the order it's written the first time and shuffled after that, and never the
  // same one twice running.
  deal(name) {
    const D = (this.decks[name] = this.decks[name] || { bag: [...ES_FIGHT.decks[name]], last: null });
    if (!D.bag.length) { D.bag = shuffled(ES_FIGHT.decks[name]); if (D.bag[0] === D.last) D.bag.push(D.bag.shift()); }
    return (D.last = D.bag.shift());
  }
  // Which one stays out is up to chance, but never the same one more than twice running.
  putAway() {
    const [a, b] = this.stays.slice(-2), stay = a && a === b ? (a === 'silver' ? 'crystal' : 'silver') : Math.random() < 0.5 ? 'silver' : 'crystal';
    return stay === 'silver' ? 'keepS' : 'keepC';
  }
  // The cycle follows what it is really holding, so cutting off a draw can't put it out of step.
  noteForm() {
    const f = this.form;
    if (f === this.was || this.winged) return;
    if (f === 'both') { this.twos = this.queue.length ? 1 : 0; this.twoN = pick([3, 4]); } else if (this.was === 'both') {
      this.stays.push(f); this.ones = 0; this.oneN = pick([2, 3]); this.fireAt = 1 + Math.floor(Math.random() * (this.oneN - 1));
      if (++this.cycles > 3) this.enrage++;
    }
    this.was = f;
  }
  nextSet() {
    const f = this.form;
    if (this.act > 1) { this.queue = nextSetOf(this, ES_FIGHT.acts[this.act - 1], 4); return; }
    // two at a time, and with both swords out the last of them leads straight into putting one away.
    // (with one, a draw always leads on into something with both)
    this.queue = [];
    if (f === 'both') {
      for (let i = 0; i < 2 && this.twos < this.twoN; i++) { this.twos++; this.queue.push(this.deal('both')); }
      if (this.twos >= this.twoN && this.queue.length < 2) { this.twos++; this.queue.push(this.putAway()); }
    } else if (this.ones >= this.oneN) this.queue = [f === 'silver' ? 'drawC' : 'drawS', this.deal('both')];
    else for (let i = 0; i < 2 && this.ones < this.oneN; i++) { this.queue.push(this.deal(this.ones === this.fireAt ? 'fire' : f)); this.ones++; }
  }

  // Between sets: its health can turn the act.
  seam() {
    const k = this.hp / this.maxHp + 1e-6;
    if (this.act === 1 && k <= ES_FIGHT.wings + 2e-6) {
      // it needs both of them in its hands, so that it can drop them
      if (this.form !== 'both') this.queue = [this.form === 'silver' ? 'drawC' : 'drawS'];
      else this.change();
      return;
    }
    if (this.act === 2 && !this.vigilDone && k <= ES_FIGHT.vigil + 2e-6) { this.vigilDone = true; this.queue = ['vigil']; return; }
    if (this.act === 2 && k <= ES_FIGHT.last + 2e-6) { this.turn(); return; }
    this.nextSet();
  }
  // Whether its act, or Vigil, is due at the next seam.
  get turning() { const k = this.hp / this.maxHp; return k <= [ES_FIGHT.wings, ES_FIGHT.last, 0][this.act - 1] + 1e-5 || (this.act === 2 && !this.vigilDone && k <= ES_FIGHT.vigil + 1e-5); }
  snarl() { Sfx.play('esRoar', 0.6); Sfx.play('esStrain'); }
  get answers() { return this.turning || this.gone || this.z > 30 ? [] : ES_ANSWERS[this.winged ? 'wings' : this.form]; }
  // It can't be taken past the end of an act before that act is over.
  get least() { return this.maxHp * (this.act === 2 && !this.vigilDone ? ES_FIGHT.floorVigil : ES_FIGHT.floor[this.act - 1]); }

  startMove(m) {
    this.choose();
    // (in the lab, anything goes: it gets whatever the move needs)
    if (G.lab && ESM[m]) { const A = ES_ACTS[m], w = A.phase === 2 || !!A.wings; this.body.winged = w; if (!['drawC', 'drawS'].includes(m) || this.form === 'both') this.body.sw = { ...A.sw }; this.was = this.form; }
    if (this.form === 'crystal' && (m === 'bloom' || m === 'backdraft')) m += 'C';
    if (this.form !== 'crystal' && (m === 'bloomC' || m === 'backdraftC')) m = m.slice(0, -1);
    // (a draw that was cut off has left it with one sword, so what was to follow it can't)
    if (!this.winged && !G.lab && this.form !== 'both' && ES_FIGHT.decks.both.includes(m)) { this.gapT = 0; return; }
    this.log.push({ m, t: G.run.time });
    if (this.log.length > 10) this.log.shift();
    this.then = m;
    if (this.ready(m, true)) this.begin(m); else this.go('close');
  }
  // Whether it is near enough to you, and far enough from the edge, to start. If it isn't, to is where it goes.
  ready(m, first) {
    const M = ESM[m], q = this.target(), B = this.body, spot = M.spot && M.spot(this);
    if (spot) { this.to = spot; return dist(B, spot) < (first ? 40 : 26); }
    const out = Math.hypot(B.x - PIT.cx, B.y - PIT.cy), most = PIT.R - (M.room || 100);
    if (out > most + (first ? 20 : 0)) { const k = (most - 40) / out; this.to = { x: PIT.cx + (B.x - PIT.cx) * k, y: PIT.cy + (B.y - PIT.cy) * k }; return false; }
    if (dist(B, q) > M.far + (first ? 30 : 0)) {
      // toward you, as long as that isn't too near the edge
      const a = angTo(B, q), d = dist(B, q) - M.far + 20, p = { x: B.x + Math.cos(a) * d, y: B.y + Math.sin(a) * d }, l = Math.hypot(p.x - PIT.cx, p.y - PIT.cy);
      if (l > most - 20) { const k = (most - 20) / l; p.x = PIT.cx + (p.x - PIT.cx) * k; p.y = PIT.cy + (p.y - PIT.cy) * k; }
      this.to = p;
      return dist(B, p) < 16;
    }
    return true;
  }

  begin(m) {
    const M = ESM[m], B = this.body;
    this.move = m; this.M = M; this.si = 0; this.asked = false; B.marksAt = null; B.home2 = null; this.placed = false;
    B.go(m, angTo(B, this.target()));
    this.marks = (M.hits || []).map(h => ({ h, got: new Set(), shape: null, done: false }));
    this.go('move');
    this.follow(0);
    this.remark();
  }

  // It keeps turning to face you, and changes how far it will go, until it is too late to.
  follow(dt) {
    const M = this.M, B = this.body, t = B.t;
    M.aim.forEach(([from, to, rate], i) => {
      if (t < from || t > to) return;
      this.lookAgain();
      const q = this.target();
      if (dt) B.aim(turnToward(B.dir, angTo(B, q), rate * dt));
      const raw = M.raw && M.raw[i];
      if (raw === undefined) return;
      const left = (raw - B.rawAt) * AU, at = B.ahead(B.rawAt), d = Math.hypot(q.x - at.x, q.y - at.y) * Math.max(0, Math.cos(angDiff(B.dir, angTo(at, q)))), room = pitRay(at.x, at.y, B.dir, 70);
      // (never so far that it ends inside whoever it's going at, unless it means to come down on them)
      if (left > 20) B.fit = Math.min(clamp((d - M.near) / left, ...M.fit), Math.max(0.1, room / left), M.onto ? 1e9 : Math.max(0.05, Path.keep(this, at, B.dir, q, left)));
    });
    if (M.fly) this.soar(t);
    if (this.move === 'litany' && t > 1.28 && !B.marksAt) B.marksAt = this.litMarks();
  }
  // Out of sight, it lines itself up with you. Then it comes down again a little way off.
  soar(t) {
    const B = this.body, q = this.target();
    if (t > ES_REAP.from && t < ES_REAP.lock) {
      if (!this.placed) { this.placed = true; const a = rand(-0.4, 0.4) + (Math.random() < 0.5 ? Math.PI : 0); B.dir = B.ang = a; B.late = 0; }
      const l = Math.hypot(q.x - PIT.cx, q.y - PIT.cy), k = Math.min(1, 480 / Math.max(1, l));
      B.base = { x: PIT.cx + (q.x - PIT.cx) * k, y: PIT.cy + (q.y - PIT.cy) * k };
    }
    if (t < this.M.fly.back) {
      const l = Math.hypot(q.x - PIT.cx, q.y - PIT.cy), a = l < 60 ? -Math.PI / 2 : Math.atan2(PIT.cy - q.y, PIT.cx - q.x);
      B.home2 = { x: q.x + Math.cos(a) * 230, y: q.y + Math.sin(a) * 230, a: a + Math.PI };
    }
  }
  // Litany's marks: one on you and six round it, all inside the arena.
  litMarks() {
    const q = this.target(), l = Math.hypot(q.x - PIT.cx, q.y - PIT.cy), k = Math.min(1, (PIT.R - 110) / Math.max(1, l)), x = PIT.cx + (q.x - PIT.cx) * k, y = PIT.cy + (q.y - PIT.cy) * k;
    return ES_LANCE.map((_, i) => ({ x: x + (i ? Math.cos(this.body.dir + i * TAU / 6) * 142 : 0), y: y + (i ? Math.sin(this.body.dir + i * TAU / 6) * 142 : 0) }));
  }
  // Works out where each blow will land, until its mark is locked.
  remark() {
    const M = this.M, t = this.body.t, lock = M.aim.length ? M.aim[0][1] : 0;
    for (const k of this.marks) if (!k.done && (!k.shape || t <= (k.h.lock || lock))) k.shape = bigger(k.h.at(this), ES_FIGHT.reach * (ES_FIGHT.swords.includes(k.h.blow) ? ES_REACH : ES_FIGHT.more));
  }

  // Everything a blow touches, once each.
  land(blow, got, shapes) {
    const D = ES_BLOWS[blow], P = G.player, blue = this.M && this.M.blue, t0 = this.body.t;
    if (!D || this.dead || this.state !== 'move') return;
    for (const t of hostilesOf('foe')) {
      if (t.dead || got.has(t)) continue;
      const s = shapes.find(v => Shape.hits(v, t));
      if (!s) continue;
      const ang = s.k === 'lane' ? s.ang : angTo(s, t);
      if (t.takeHit(P.maxHp * D.dmg * this.dmgMult, this.gone ? { x: t.x - Math.cos(ang) * 60, y: t.y - Math.sin(ang) * 60, r: 1, isBoss: true, onPerfectDodged: o => this.onPerfectDodged(o) } : this, { ang, shove: D.shove, down: D.down, counterable: !!blue && t0 < blue[1] + 0.2 })) got.add(t);
    }
  }

  // Back to moving round you. (Whatever it was doing, its body carries on from there.)
  roam() { const B = this.body; B.go('roam', B.ang); B.hotTo = B.orbTo = 0; B.hot = Math.min(B.hot, 0.6); B.orb = 0; B.vx = B.vy = B.pace = 0; }
  // What it was in the middle of making comes to nothing.
  hush() { const B = this.body; B.shatter(); B.beams = B.beams.filter(v => v.t >= 0); B.lance = []; B.suck = B.spit = 0; B.last = null; }
  endMove() {
    this.marks = []; this.move = null; this.check = null;
    this.gapT = this.queue.length ? 0.12 : rand(...ES_FIGHT.gap[this.act - 1]);
    this.roam(); this.go('idle');
  }

  // ------------------------------------------------------------ update

  update(dt) {
    this.flash -= dt;
    const B = this.body;
    EsField.update(dt);
    if (this.state === 'corpse') { B.update(dt); return; }
    if (this.stutter > 0) { this.stutter -= dt; return; }
    this.t += dt;
    if (!this.down) this.stagger = Math.max(0, this.stagger - 2.5 * dt);
    switch (this.state) {
      case 'intro': this.updateIntro(); break;

      case 'idle': {
        this.lookAgain();
        const q = this.target(), d = dist(B, q), a = angTo(B, q), v = ES_FIGHT.pace[0] * (this.act === 3 ? 1.2 : 1), far = d > 235 ? 1 : d < 150 ? -0.55 : 0, side = Math.sin(this.rig.time * 0.7) * 0.6;
        this.drive(dt, a, (Math.cos(a) * far - Math.sin(a) * side) * v, (Math.sin(a) * far + Math.cos(a) * side) * v, 3.4);
        this.gapT -= dt;
        if (this.gapT > 0) break;
        if (!this.queue.length) { this.seam(); if (this.state !== 'idle') break; }
        if (this.queue.length) this.startMove(this.queue.shift());
        break;
      }

      // to where the move can start
      case 'close': {
        this.lookAgain();
        if (this.ready(this.then) || this.t > 2.2) { this.begin(this.then); break; }
        const d = dist(B, this.to), a = angTo(B, this.to), v = Math.min(this.winged ? ES_FIGHT.fly : ES_FIGHT.pace[1], Math.max(90, d * 5)) * smooth(clamp(this.t / 0.25, 0.1, 1));
        this.drive(dt, d > 120 ? a : angTo(B, this.target()), Math.cos(a) * v, Math.sin(a) * v, 7);
        break;
      }

      case 'move': this.updateMove(dt); break;

      case 'down':
        if (B.t >= B.act.held && this.once('held')) B.extra = Math.max(0, this.downT - B.act.dur);
        if (B.done) { this.stagger = 0; this.endMove(); }
        break;

      case 'jar': if (B.done) jarDone(this); break;
      case 'change': this.updateChange(); break;
      case 'rip': this.updateRip(); break;
      case 'turn': this.updateTurn(); break;
      case 'dying': this.updateDying(dt); break;
    }
    strayStep(this, dt, this.act > 1 && !this.gone && (['idle', 'close'].includes(this.state) || (this.state === 'move' && ES_FALL.with.includes(this.move))), ES_FALL.every[this.act - 1], (x, y) => esFall(this, x, y));
    if (this.state === 'idle' || this.state === 'close') pitClamp(Object.assign(B, { r: this.r }), 10); else { B.pace = 0; B.vx = B.vy = 0; }
    B.update(dt);
    this.noteForm();
    this.sync();
  }

  // Moves it about, between actions.
  drive(dt, face, vx, vy, rate) {
    const B = this.body;
    B.vx = chase(B.vx, vx, 6, dt); B.vy = chase(B.vy, vy, 6, dt); B.pace = Math.hypot(B.vx, B.vy);
    B.x += B.vx * dt; B.y += B.vy * dt;
    B.ang = B.dir = turnToward(B.ang, face, rate * dt);
    if (this.winged && B.pace > 200 && Math.random() < dt * 8) B.plume(B.x + rand(-60, 60), B.y + rand(-40, 40), B.z + rand(60, 160));
  }

  updateMove(dt) {
    const B = this.body, M = this.M, t = B.t;
    this.follow(dt);
    this.remark();
    while (this.si < M.sfx.length && t >= M.sfx[this.si][0]) Sfx.play(...M.sfx[this.si++].slice(1));
    if (this.blueNow && Math.random() < dt * 34) FX.bit(this.x + rand(-60, 60), this.y + rand(-40, 40), { z: rand(10, 130), vz: 130, cols: ['#ffffff', '#6ab8ff', '#1c4fa0'] });
    for (const k of this.marks) {
      const h = k.h;
      if (k.done || t < h.t) continue;
      const q = h.to ? clamp((t - h.t) / (h.to - h.t), 0, 1) : 1;
      this.land(h.blow, k.got, q >= 1 ? k.shape : k.shape.map(s => (s.k === 'lane' ? { ...s, len: s.len * q } : { ...s, r: s.r * q })));
      if (q >= 1) k.done = true;
    }
    if (this.move === 'vigil') this.updateVigil();
    if (this.state === 'move' && moveOver(this, b => b.answers)) this.endMove();
  }
  get blueNow() { const M = this.M, t = this.body.t; return this.state === 'move' && !!M.blue && t >= M.blue[0] && t < M.blue[1]; }

  // ---- the stagger check: it kneels round one flower, and gathers the light of the whole field

  updateVigil() {
    const t = this.body.t, C = ES_CHECK;
    if (t > C.from && t < C.until && this.once('check')) this.check = { v: 100, max: 100, time: C.until - C.from, left: C.until - C.from };
    if (!this.check) return;
    this.check.left = Math.max(0, C.until - t);
    if (t >= C.until) { this.check = null; return; }
    if (this.check.v > 0) return;
    this.check = null;
    G.run.staggers++; G.player.gainAuth(AUTH.stagger);
    Sfx.play('stagger'); Sfx.play('esShatter', 1); Sfx.play('esMoan'); feel(5, this);
    FX.ring(this.x, this.y, 40, 420, '#ffe6a8', 0.6, 12);
    for (let i = 0; i < 40; i++) this.body.petal(this.x + rand(-140, 140), this.y + rand(-100, 100), 5, true, true);
    this.knockDown(6.5);
  }

  // ---- thrown back, and knocked down

  jar() {
    if (this.body.z > 30 || this.gone) return false;
    const B = this.body;
    this.queue = []; this.marks = []; this.move = null; this.hush();
    B.go(this.winged ? 'jar2' : 'jar1', B.ang);
    this.go('jar');
    Sfx.play('esMoan');
  }
  knockDown(sec) {
    const B = this.body;
    this.downT = sec; this.queue = []; this.marks = []; this.check = null; this.move = null; this.hush();
    B.go(this.winged ? 'down2' : 'down1', B.ang);
    this.go('down');
    Sfx.play('esTumble');
  }

  // ------------------------------------------------------------ being hit

  onPerfectDodged(opts) { this.addStagger(opts && opts.counterable ? 60 : 20); }

  addStagger(v) {
    if (this.down || this.staged || this.check || this.gone) return;
    this.stagger += v * 0.6;
    if (this.stagger < PARTS.full || this.z > 70) return;
    this.stagger = PARTS.full;
    G.run.staggers++; G.player.gainAuth(AUTH.stagger);
    Sfx.play('stagger'); feel(5, this);
    FX.ring(this.x, this.y, 30, 260, '#ffe07a', 0.5, 8);
    this.knockDown(4 + holdFast());
  }

  // From in front, its horns. From behind and to its left while it has wings, its left wing. Otherwise whichever
  // sword is on that side, if it is in its hand.
  partFor(src) {
    const rel = angDiff(this.ang, angTo(this, src)), id = rel > 0 ? 'silver' : 'crystal';
    if (this.wingOpen && (rel < -1.75 || Math.abs(rel) > 2.6)) return 'wingL';
    return Math.abs(rel) < 0.5 || this.body.sw[id] !== 'hand' || (this.parts[id].broken && Math.abs(rel) < 1.3) ? 'horns' : id;
  }

  takeHit(dmg, src, opts = {}) {
    if (this.staged || this.z > 70 || this.gone) return null;
    const P = G.player, mine = src === P, front = Math.abs(angDiff(this.ang, angTo(this, src || P)));
    if ((this.blueNow || lateCounter(this, opts)) && mine && opts.counter && front < COUNTER_ARC) {
      G.run.counters = (G.run.counters || 0) + 1;
      Sfx.play('counter'); Sfx.play('esMoan'); feel(5, this);
      FX.ring(this.x, this.y, 20, 280, '#6ab8ff', 0.5, 10);
      FX.burst(this.head.x, this.head.y, 26, '#9fd0ff', { z: 90, speed: 480, life: 0.6 });
      P.gainAuth(AUTH.counter);
      this.hurt(dmg * 1.5);
      if (this.state !== 'dying') this.knockDown(2.8);
      return 'hit';
    }
    if (this.down) dmg *= 1.3;
    if (mine) this.struckAt = G.simTime;
    if (this.check && mine) this.check.v -= (opts.stagger || 1.5) * ES_CHECK.stagger + dmg / this.maxHp * ES_CHECK.dmg;
    if (mine) chipPart(this, this.partFor(P), dmg * partShare(this), opts.echo);
    this.flash = 0.07;
    if ((opts.tier || 1) >= 2) { const a = opts.ang || 0; for (let i = 0; i < 3 + (opts.tier || 1) * 2; i++) this.body.add({ kind: i % 3 ? 'blood' : 'ember', x: this.x - Math.cos(a) * 30, y: this.y - Math.sin(a) * 30, z: rand(60, 110), vx: Math.cos(a) * rand(60, 320) + rand(-80, 80), vy: Math.sin(a) * rand(60, 320) + rand(-80, 80), vz: rand(20, 220), life: i % 3 ? 3 : 0.6 }); }
    this.rig.flinch(opts.ang || 0, 18);
    this.hurt(dmg);
    if (this.state !== 'dying') this.addStagger(mine ? opts.stagger || 1.5 : opts.stagger || 1);
    return 'hit';
  }
  hurt(v) {
    this.hp = Math.max(this.least, this.hp - v);
    if (this.hp <= 0) this.die();
  }

  get wingOpen() { return this.winged && this.act >= 2 && !this.parts.wingL.broken && !this.body.lost; }
  // (a part that isn't there yet has no pip on the bar)
  partHidden(name) { return name === 'wingL' && !this.winged && !this.parts.wingL.broken; }
  partAt(name) {
    const J = this.rig.J;
    if (name === 'wingL') { const p = this.rig.wingArm(-1), q = V.lerp(p[0], p[1], 0.7); return { x: q.x, y: q.y, u: q.u, r: 48 }; }
    if (name === 'horns') return { x: J.head.x + J.hU.x * 18 * AU, y: J.head.y + J.hU.y * 18 * AU, u: J.head.u + J.hU.u * 18 * AU, r: 44 };
    const h = name === 'silver' ? J.aR[2] : J.aL[2], d = name === 'silver' ? J.w : J.v;
    return { x: h.x + d.x * 34 * AU, y: h.y + d.y * 34 * AU, u: Math.max(4, h.u + d.u * 34 * AU), r: 46 };
  }
  breakPart(name) {
    const part = this.parts[name], at = this.partAt(name), B = this.body;
    part.broken = true; part.hp = 0; B.broke = { ...B.broke, [name]: true };
    G.run.parts = (G.run.parts || 0) + 1;
    G.player.gainAuth(AUTH.part);
    Sfx.play('break'); feel(5, this);
    if (name === 'wingL') { FX.burst(at.x, at.y, 30, '#ffffff', { speed: 420, life: 0.9, size: 8, up: 300, grav: 600, z: at.u }); this.rip(); return; }
    Sfx.play(name === 'crystal' ? 'esShatter' : 'esSnap', 1);
    const cols = { horns: ['#e2bba4', '#a0746f', '#3b2029'], silver: ['#ffffff', '#bccada', '#525f74'], crystal: ['#f2fffa', '#8fdccc', '#2f8488'] }[name];
    FX.burst(at.x, at.y, 30, cols[0], { speed: 520, life: 0.9, size: 9, up: 380, grav: 800, z: at.u + 10 });
    FX.bitBurst(at.x, at.y, at.u + 10, 34, { speed: 430, up: 380, life: 0.9, cols });
    if (name === 'crystal') for (let i = 0; i < 24; i++) B.add({ kind: 'chunk', x: at.x, y: at.y, z: at.u, vx: rand(-300, 300), vy: rand(-220, 220), vz: rand(60, 380), size: rand(1.2, 3), rot: rand(TAU), vr: rand(-14, 14), life: rand(0.7, 1.4), T: ES_ICE[i % 3 ? 0 : 1] });
  }

  // ------------------------------------------------------------ staged moments

  // Sounds, and anything else that happens at a set time in a scene
  cues(list, t) { while (this.ci < list.length && t >= list[this.ci][0]) { const c = list[this.ci++]; if (typeof c[1] === 'function') c[1](this); else Sfx.play(...c.slice(1)); } }

  // It falls out of the sky into a field in flower. The first time, it takes its time.
  updateIntro() {
    const B = this.body;
    if (this.once('setup')) { Stage.letterbox(true); G.lockInput = true; }
    this.cues(ES_CUES[this.first ? 'arrive' : 'arrive2'], B.t);
    if (!B.done) return;
    if (this.first && !G.trial && !G.lab) { G.save.escharSeen = Math.max(1, G.save.escharSeen || 0); writeSave(); }
    Stage.letterbox(false); G.lockInput = false;
    this.roam(); this.go('idle'); this.gapT = 0.7; this.ci = 0;
  }

  // The wings. All of it the first time, and a shorter version after that.
  change() {
    const B = this.body, long = sceneSeen('escharSeen') < 2;
    this.hush(); this.queue = []; this.move = null; this.marks = []; this.ci = 0; this.long = long;
    Stage.letterbox(true); Stage.darken(0.16);
    for (const q of G.projectiles) if (q.team === 'foe') q.dead = true;
    B.go(long ? 'change' : 'change2', Math.PI / 2);
    this.go('change');
  }
  updateChange() {
    const B = this.body, whoosh = this.long ? 14.8 : 2.5;
    this.cues(ES_CUES[this.long ? 'change' : 'change2'], B.t);
    if (B.t >= whoosh && this.once('whoosh')) {
      // the wind of it pushes you back, and doesn't hurt
      const P = G.player, a = angTo(B, P), k = clamp(1 - dist(B, P) / 700, 0, 1);
      P.kx = Math.cos(a) * 900 * k; P.ky = Math.sin(a) * 900 * k;
      Stage.darken(0.04);
    }
    if (!B.done) return;
    if (this.long && !G.trial && !G.lab) { G.save.escharSeen = 2; writeSave(); }
    Stage.letterbox(false); Stage.darken(0);
    B.winged = true; B.holyTo = 1; B.growing = 1; B.props = []; B.sw = { ...ES_B };
    this.nextAct(2);
  }
  // Its left wing broken: the whole of it the first time, and faster after that
  rip() {
    const B = this.body, long = sceneSeen('escharRip') < 1;
    this.hush(); this.queue = []; this.move = null; this.marks = []; this.check = null; this.ci = 0; this.long = long; this.stagger = 0;
    Stage.letterbox(true); Stage.darken(0.14);
    for (const q of G.projectiles) if (q.team === 'foe') q.dead = true;
    B.go(long ? 'rip' : 'rip2', Math.PI / 2 + 0.6);
    this.go('rip');
  }
  updateRip() {
    const B = this.body;
    this.cues(ES_CUES[this.long ? 'rip' : 'rip2'], B.t);
    if (!B.done) return;
    if (this.long && !G.trial && !G.lab) { G.save.escharRip = 1; writeSave(); }
    Stage.letterbox(false); Stage.darken(this.act === 3 ? 0.14 : 0);
    B.sw = { ...ES_B };
    // what it leaves you: the first thing to wear on your back
    if (!G.trial && !G.lab && !G.watch) Backs.give('wing');
    this.queue = []; this.endMove(); this.gapT = 0.5;
  }
  nextAct(n) {
    this.act = n; this.setIdx = 0; this.bag = null; this.queue = []; this.enrage = Math.floor(this.enrage / 2); this.ci = 0;
    this.endMove(); this.gapT = 0.7;
  }

  turn() {
    this.hush(); this.queue = []; this.move = null; this.marks = []; this.ci = 0;
    Stage.letterbox(true); Stage.darken(0.3);
    this.body.go('turn3', this.body.ang);
    this.go('turn');
  }
  updateTurn() {
    const B = this.body;
    this.cues(ES_CUES.turn3, B.t);
    if (!B.done) return;
    Stage.letterbox(false); Stage.darken(0.14);
    this.nextAct(3);
  }

  die() {
    const B = this.body;
    this.hp = 0; this.check = null; this.marks = []; this.move = null; this.queue = []; this.ci = 0; this.hush();
    G.lockInput = true; Stage.letterbox(true);
    feel(6, this); Sfx.play('esMoan'); Sfx.intensity(false);
    FX.ring(this.x, this.y, 40, 600, '#ffffff', 0.8, 12);
    G.hazards = []; G.projectiles = G.projectiles.filter(q => q.team !== 'foe');
    this.go('dying');
    // turned to where it will be seen, and away from you, so that you aren't standing in its place
    B.go('ending', G.player.x > B.x ? Math.PI * 3 / 4 : Math.PI / 4);
    const p = B.point(61, -14);
    EsField.plan = EsField.replan(p.x, p.y);
  }
  updateDying(dt) {
    const B = this.body, t = B.t, J = this.rig.J;
    this.cues(ES_CUES.ending, t);
    // (nobody stands on what is there)
    const spot = B.point(61, -14), who = G.player, gap = dist(who, spot);
    if (gap < 90 && t > 1) { const a = gap > 1 ? angTo(spot, who) : 0; who.x = chase(who.x, spot.x + Math.cos(a) * 95, 3, dt); who.y = chase(who.y, spot.y + Math.sin(a) * 95, 3, dt); }
    if (B.last) B.last.up = smooth(clamp((t - 3.3) / 1.9, 0, 1));
    if (t > 9.5 && !EsField.mend) {
      const p = B.point(61, -14);
      EsField.mend = true; EsField.heal = 0;
      Stage.darken(0);
      FX.ring(p.x, p.y, 8, 200, '#ffe6a8', 0.9, 8);
    }
    if (t > 9.5 && t < 14 && Math.random() < dt * 30) { const a = rand(TAU), r = EsField.heal * rand(0.3, 1); if (r < 800) B.petal(spot.x + Math.cos(a) * r, spot.y + Math.sin(a) * r, 6, true, false); }
    // it comes apart into what it was holding on to
    this.alpha = 1 - smooth(clamp((t - 12.4) / 1.9, 0, 1));
    if (t > 11.9 && t < 14.2 && J) {
      this.leave = (this.leave || 0) + dt * 60;
      for (; this.leave > 1; this.leave--) {
        const from = pick([J.head, J.chest, J.belly, J.O, J.aR[1], J.aL[1], J.aL[2]]), wing = Math.random() < 0.45 && B.rig.c.gR > 0.5 ? B.feather(Math.random() < 0.5 ? 1 : -1, Math.random(), Math.random()) : null, p = wing || { x: from.x + rand(-26, 26), y: from.y + rand(-16, 16), z: from.u + rand(-12, 12) };
        if (wing && Math.random() < 0.5) B.plume(p.x, p.y, p.z); else B.petal(p.x, p.y, p.z, true, Math.random() < 0.5);
        const q = B.bits[B.bits.length - 1]; if (q) { q.vx = rand(-40, 70); q.vy = rand(-30, 30); q.vz = rand(40, 190); }
      }
    }
    if (this.alpha <= 0 && this.once('gone')) { this.r = 0; this.rig = { J, time: 0, flinch() {} }; }
    if (t < 15.2) return;
    this.state = 'corpse';
    examPassed();
  }

  // For the boss lab: as it is in an act.
  labForm(a) {
    const B = this.body;
    B.winged = a > 1; B.sw = a > 1 ? { ...ES_B } : { ...ES_S }; this.was = this.form; this.vigilDone = true;
    B.holy = B.holyTo = a > 1 ? 1 : 0; EsField.reset(true, a > 1 ? 900 : 0);
    if (this.state === 'idle') this.roam();
  }

  // ------------------------------------------------------------ drawing

  drawGround(ctx) {
    const t = this.body.t;
    if (this.state === 'move') {
      // blows that belong together are painted as one
      const groups = {};
      this.marks.forEach((k, i) => {
        const h = k.h;
        if (k.done || !k.shape) return;
        if (t < h.w) { if (h.next !== undefined && t >= h.next) thWarnNext(ctx, k.shape.map(s => shapePts(s))); return; }
        (groups[h.g || 'x' + i] = groups[h.g || 'x' + i] || []).push(k);
      });
      const blue = this.blueNow;
      for (const g of Object.values(groups)) {
        const first = Math.min(...g.map(k => k.h.t)), k = thRamp(t, Math.max(...g.map(q => q.h.w)), first), all = g.flatMap(q => q.shape);
        if (blue) for (const s of all) Shape.draw(ctx, s, k, '90,170,255');
        else if (all.length === 1) Shape.draw(ctx, all[0], k);
        else thWarnAll(ctx, q => all.map(s => shapePts(s.k === 'lane' ? { ...s, len: Math.max(4, s.len * q) } : { ...s, r: Math.max(2, s.r * q) })), k);
      }
    }
    this.body.lit = this.lit;
    this.body.drawGround(ctx);
  }

  draw(ctx, alpha = 1) {
    const B = this.body, J = B.rig.lerpJ(alpha);
    if (!J) return;
    let tint = null;
    if (this.flash > 0) tint = { color: this.flash > 0.5 ? '#ffffff' : '#ffe4ec', a: this.flash > 0.5 ? 1 : Math.min(0.2, this.flash * 4) };
    else if (this.blueNow) tint = { color: '#2a7ce8', a: 0.14 + Math.abs(Math.sin(B.t * 22)) * 0.34 };
    B.lit = this.lit;
    B.draw(ctx, { J, tint, jolt: G.hitstop > 0 && this.flash > 0 ? 1.5 : 0, eye: this.state === 'down' ? 0.4 : this.state === 'dying' ? Math.max(0, 0.8 - B.t * 0.09) : undefined, alpha: this.alpha, cue: [this.parts.horns.broken ? 1 : 0, this.parts.silver.broken ? 1 : 0, this.parts.crystal.broken ? 1 : 0].join('') });
    if (this.check) drawCheckBar(ctx, this.check, { ...J.O, u: 170 }, 60);
  }
}
// the same choices as the other bosses
for (const f of ['go', 'once', 'target', 'lookAgain', 'choose']) Eschar.prototype[f] = Ashfang.prototype[f];

// When each scene makes a sound.
const ES_CUES = {
  arrive: [[0.2, 'esWind'], [1.9, 'esDive'], [2.26, 'esSlam', 1], [2.3, 'esFire', 1], [4.2, 'esHush'], [5.95, 'esFlower'], [6.5, 'esBreath'], [7.2, 'esRoar'], [7.3, 'esBurn']],
  arrive2: [[0.15, 'esDive'], [0.51, 'esSlam', 1], [0.55, 'esFire', 1], [1.3, 'esRoar'], [1.4, 'esBurn']],
  change: [[0.45, 'esHeart'], [1.1, 'esHeart'], [1.95, 'esClang', 0], [2.15, 'esClang', 1], [2.6, 'esMoan', 0.5], [3.3, 'esHeart'], [3.95, 'esHeart'], [4.6, 'esHeart'], [4.7, 'esMoan', 0.7], [5.3, 'esRip', 0], [5.35, 'esRoar', 0.7], [6.4, 'esRip', 1], [8.75, 'esRip', 0], [8.8, 'esRoar', 0.7], [9.15, 'esRip', 1], [10.4, 'esHush'], [11.3, 'esPeel'], [12.1, 'esChoir'], [13.9, 'esInhale'], [14.78, 'esWhoosh'], [15.3, 'esFlutter'], [16.6, 'esChoir'], [18.99, 'esGrip'], [19.05, 'esDrag'], [19.54, 'esChime'], [21.1, 'esRoar'], [21.15, 'esLight', 2]],
  change2: [[0.12, 'esHeart'], [0.55, 'esClang', 0], [0.7, 'esClang', 1], [1.05, 'esRip', 0], [1.3, 'esRip', 1], [1.35, 'esRoar', 0.7], [1.65, 'esRip', 0], [1.88, 'esRip', 1], [2.48, 'esWhoosh'], [2.8, 'esFlutter'], [3.4, 'esChoir'], [4.49, 'esGrip'], [4.55, 'esDrag'], [5.04, 'esChime'], [6.6, 'esRoar'], [6.65, 'esLight', 2]],
  rip: [[0.02, 'esRip', 0], [0.05, 'esMoan', 0.7], [2.34, 'esClang', 0], [2.5, 'esClang', 1], [3.55, 'esGrip'], [4.22, 'esRip', 1], [4.25, 'esMoan', 0.5], [4.82, 'esRip', 0], [5.95, 'esMoan', 0.4], [6.47, 'esTear'], [6.5, 'esRip', 1], [6.52, 'esRoar', 0.7], [8.3, 'esInhale'], [8.87, 'esWhoosh'], [10.42, 'esRoar'], [12.55, 'esGrip'], [12.6, 'esDrag'], [13.6, 'esChime']],
  turn3: [[0.1, 'esTumble'], [0.4, 'esInhale'], [0.8, 'esHeart'], [1.3, 'esHeart'], [1.88, 'esRoar'], [1.9, 'esWhoosh'], [1.95, 'esFire', 1]],
  ending: [[0.05, 'esTear'], [1.6, 'esClang', 0], [1.72, 'esClang', 1], [1.75, 'esTumble'], [3.1, 'esHush'], [3.6, 'esWind'], [6, 'esBreath'], [9.4, 'esFlower', 1], [9.6, 'esMend'], [12.2, 'esChoir'], [12.5, 'esMend']],
};

ES_CUES.rip2 = ES_CUES.rip.map(([t, ...c]) => [t * 0.5, ...c]);

// The field, its ring of fire, and where the light from the ring comes from.
function setupField(room) {
  EsField.plant(room);
  EsField.ringed = true; EsField.mend = false;
  room.torches = Array.from({ length: 8 }, (_, i) => ({ ...pitTorch((i + 0.5) / 8 * TAU, true), z: 18, r: 340, lit: 0, out: true, stand: true }));
}
BOSSES.eschar = {
  name: 'Eschar', title: 'THE BURNT', bar: 'ESCHAR, THE BURNT', size: 66,
  tones: ['#e0357c', '#ffd8e6', '#1a0410', '#ff92b8'],
  act2: ['#ffe6a8', '#e6b25c'],
  xp: 1500,
  place(room) {
    setupField(room);
    return new Eschar(PIT.cx, PIT.cy - 40);
  },
  rise() {},
  lab: ['bow', 'harvest', 'turned', 'splinter', 'scatter', 'rime', 'drawC', 'drawS', 'voices', 'shears', 'thresh', 'keepS', 'keepC', 'bloom', 'backdraft', 'gale', 'descent', 'skyreap', 'litany', 'embrace', 'white', 'voicesW', 'shearsW', 'threshW', 'skyreap2'],
  labAct(b, a) { b.labForm(a); },
  labCheck: ['VIGIL', b => { if (b.act === 1) b.act = 2; b.queue = ['vigil']; b.gapT = 0; }],
};

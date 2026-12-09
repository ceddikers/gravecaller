'use strict';
// Chiyo, the first C-rank gate boss, in her garden.
//
// It isn't over until the sword is home. While it's in her hand, she's dangerous up close. Gone into
// blossoms, it strikes somewhere else, and she has nothing to cut you with. Once it clicks home, she's
// open. Then her blossoms stop falling and start to grow: what she leaves behind are closed buds, and
// the same click makes them all bloom. Anything that stops her first withers them.
//
// How she moves is in chiyo-acts.js, chiyo-moves.js and chiyo-staged.js, and her blossoms are in chiyo-fx.js.
// A move here says which of those it plays, how she aims, where it hits and when it's over. Its
// times and places are the movement's own. The design, and how each is beaten, is in tools/chiyo/MOVES.md.

// shove: how far it throws you. down: false never knocks you down (what keeps hurting while you stand in it)
const CH_BLOWS = {
  snip: { dmg: 11, shove: 140 }, cut: { dmg: 18, shove: 360 }, glide: { dmg: 19, shove: 300 }, sleeve: { dmg: 13, shove: 420 }, spin: { dmg: 22, shove: 520 }, stab: { dmg: 24, shove: 520 }, rise: { dmg: 21, shove: 460 },
  ribbon: { dmg: 14, shove: 180, down: false }, arms: { dmg: 14, shove: 260, down: false }, floor: { dmg: 11, shove: 60, down: false }, giant: { dmg: 29, shove: 640 }, grab: { dmg: 0 }, dance: { dmg: 30, shove: 700 },
  hard: { dmg: 21, shove: 300 }, heavy: { dmg: 27, shove: 560 }, sprout: { dmg: 15, shove: 260 }, tip: { dmg: 13, shove: 300, down: false }, ring: { dmg: 13, shove: 420, down: false }, weep: { dmg: 20, shove: 260, down: false }, bloom: { dmg: 25, shove: 520 }, ages: { dmg: 36, shove: 760 },
};
const CH_LAST = { share: 0.46, each: 2.5, turns: 5, out: 330, stagger: 1.5, dmg: 1 / 52, down: 6.5 };   // Last Dance: what failing takes, and what it takes to stop her

const chDeg = d => d * Math.PI / 180;
// when the sword clicks home, after chHome takes over at t. The buds all open 0.3 after that
const chHomeAt = t => t + CH_CLICK, CH_OPEN = 0.3;
const CH_TIP = 2;   // when the branch that follows you can first hurt
const chHeld = (x, y, r) => ({ x, y, r });

// aim: [from, to, radians a second]: when she turns to follow you. raw, near and fit: the first of them
//   also stretches how far she goes, so that once she has gone raw, you are near units ahead
// hits: t (when it lands), w (when its mark is painted), next (when its faint outline is), lock (when its mark
//   stops following you: the end of the first aim if it isn't said), to (it runs out until then), g (painted
//   as one with the others of the same g), kind ('grab'), bloom (one of hers, which being stopped withers),
//   live (its mark never locks), at(b): its shape, or several, or null
// grow: [[when, b => shapes]]: what she leaves buds on. at: [[when, b => ...]]: anything else
// blue: [from, until] when a Counter stops her. room: how far from the edge she has to be. far: how near
// home: when the sword clicks home. end: when she can do something else. link: when she can go on to the
//   next move of a set. After a click there is always a moment first
// flow: the same, but what is already moving carries on through the next move
const CHM = {
  // ---- the sword in her sleeve
  first: {
    far: 185, aim: [[0, 1.05, 3.2]], home: chHomeAt(3.2),
    hits: [{ t: 2.15, w: 1.05, blow: 'cut', at: b => esCone(b, 0, 4, 0, 0, chDeg(170), 215) }],
    at: [[1.4, b => { if (Math.random() < 0.45) { b.body.extra = 0.75; Sfx.play('chBreeze'); } }], [2.0, () => Sfx.play('chLand')], [2.12, () => Sfx.play('chCut')]],
  },
  eddy: {
    far: 300, room: 150, aim: [[0, 0.4, 5], [1.95, 2.5, 8]], home: chHomeAt(2.8),
    hits: [{ t: 1.5, to: 1.88, w: 0.4, blow: 'glide', at: b => chPath(b.curl(), 90) }],
    at: [[0.41, b => b.ride([{ pts: b.marks[0].shape[0].pts, a: 1.5, b: 1.86 }])], [1.48, () => Sfx.play('chDash')], [1.56, () => Sfx.play('chCut')]],
  },
  sleeves: {
    far: 140, room: 320, aim: [[0, 0.5, 4]], home: chHomeAt(4.4),
    hits: [
      { t: 1.2, w: 0.3, blow: 'sleeve', at: b => esRound(b, 0, 0, 0, 130) },
      { t: 2.0, w: 1.2, blow: 'sleeve', at: b => esRound(b, 0, 0, 0, 130) },
      { t: 3.2, w: 2.0, next: 1.2, blow: 'spin', at: b => esRound(b, 0, 0, 0, 270) },
    ],
    at: [[2.86, () => Sfx.play('chDraw')], [3.14, () => Sfx.play('chCut', 1)]],
  },
  smile: {
    far: 320, aim: [[0, 0.95, 3.4]], raw: 34, near: 70, fit: [0.5, 1.6], blue: [0.45, 1.3], home: chHomeAt(2.85),
    hits: [{ t: 1.36, w: 0.45, blow: 'stab', at: b => { const p = b.body.point(0, 0); return Shape.lane(p.x, p.y, b.body.dir, 440, 80); } }],
    at: [[0.36, () => Sfx.play('chLaugh')], [0.45, () => Sfx.play('counterTell')], [1.33, () => Sfx.play('chCut')]],
  },
  unfinished: {
    far: 2000, aim: [[0, 0.5, 3.4]], raw: 48, near: 80, fit: [0.3, 2], needs: 'hand', home: chHomeAt(2.2),
    hits: [{ t: 0.93, w: 0.1, blow: 'rise', at: b => esCone(b, 48, 18, 0, 0, chDeg(120), 190) }],
    at: [[0.86, () => Sfx.play('chCut', 1)]],
  },

  // ---- the blossoms
  ribbons: {
    far: 2000, aim: [[0, 0.3, 3]], end: 6.15, flow: 2.5,
    at: [[0.3, b => b.ribbon(0.3, 1.5, b.body.dir)], [1.25, () => Sfx.play('chSweep')], [1.5, () => Sfx.play('chFlow')], [3.4, () => Sfx.play('chFlow')]],
  },
  pinwheel: {
    far: 2000, spot: true, aim: [[0, 0.3, 3]], home: chHomeAt(7.85),
    hits: [{ t: CH_PIN.cut, w: 5.7, blow: 'spin', at: b => esRound(b, 0, 0, 0, 170) }],
    at: [[0.3, b => b.pinwheel()], [1.7, () => Sfx.play('chFlow')], [3.6, () => Sfx.play('chFlow')], [6.58, () => Sfx.play('chDraw')], [6.74, () => Sfx.play('chCut', 1)]],
  },
  clearings: {
    far: 2000, spot: true, aim: [[0, 0.3, 3]], end: 7.5,
    at: [[0.3, b => b.clearings()], [0.5, () => Sfx.play('chGather')], [2.1, () => Sfx.play('chFlow')], [4.2, () => Sfx.play('chFlow')]],
  },
  dance: {
    far: 330, aim: [[0, 0.75, 4]], raw: 100, near: 30, fit: [0.3, 2.6], end: 3.2,
    hits: [{ t: 1.38, w: 0.28, blow: 'grab', kind: 'grab', at: b => esRound(b, 100, 116, 0, 110) }],
    at: [[0.3, () => Sfx.play('chLaugh', 1)], [1.0, () => Sfx.play('chDash')]],
  },

  // ---- the blossom blade
  elseF: {
    far: 420, aim: [[0, 1.7, 4]], blade: 1.05, home: chHomeAt(CH_AWAY.home),
    hits: [{ t: 3.2, to: 3.3, w: 1.7, blow: 'giant', at: b => { const g = b.giants[0], o = -60, len = Math.min(b.guardK * 900, pitRay(g.x, g.y, g.a) - o); g.reach = len + o; return chCut(Shape.lane(g.x + Math.cos(g.a) * o, g.y + Math.sin(g.a) * o, g.a, len, 130), b.clear(160)); } }],
    at: [[1.0, b => b.away('fall', 3.2, 4.0)], [1.02, () => Sfx.play('chScatter')], [1.7, () => Sfx.play('chForm')], [3.1, () => Sfx.play('chGiant')], [3.2, b => b.thud()], [4.0, b => b.comeBack()]],
  },
  elseS: {
    far: 420, aim: [[0, 1.7, 4]], blade: 1.05, home: chHomeAt(CH_AWAY.home),
    hits: [{ t: 3.26, to: 3.4, w: 1.7, blow: 'giant', turn: 1, at: b => { const g = b.giants[0]; return chCut(Shape.cone(g.x, g.y, g.mid, chDeg(170), 430 * b.guardK), b.clear(160)); } }],
    at: [[1.0, b => b.away('sweep', 3.28, 4.0)], [1.02, () => Sfx.play('chScatter')], [1.7, () => Sfx.play('chForm')], [3.16, () => Sfx.play('chGiant')], [3.3, b => b.thud()], [4.0, b => b.comeBack()]],
  },

  // ================================================================ phase 2

  bough: {
    far: 185, room: 150, aim: [[0, 1.1, 3.2]], home: chHomeAt(3.18),
    hits: [
      { t: 2.0, w: 1.1, blow: 'hard', at: b => esCone(b, 0, 4, 0, 0, chDeg(170), 210) },
      { bloom: true, g: 1, w: 2.5, at: b => { const p = b.body.point(20, 0); return [Shape.band(p.x, p.y, b.body.dir, chDeg(210), 180, 430), ...b.cross.map(q => Shape.circle(q.x, q.y, 100))]; } },
    ],
    grow: [[2.08, b => [b.marks[1].shape[0]]]],
    at: [[1.96, () => Sfx.play('chCut', 1)], [2.05, b => b.trim()]],
  },
  garland: {
    far: 300, room: 150, aim: [[0, 0.5, 5]], blue: [4.2, 5.4], home: 4.2 + CH_SLOW, end: 9,
    hits: [
      { t: 1.6, to: 1.92, w: 0.5, blow: 'glide', at: b => chPath(b.curl(0), 90) },
      { t: 2.65, to: 2.97, w: 1.62, lock: 1.62, blow: 'glide', at: b => (b.body.t > 1.6 ? chPath(b.curl(1), 90) : null) },
      { t: 3.7, to: 4.02, w: 2.67, lock: 2.67, blow: 'glide', at: b => (b.body.t > 2.65 ? chPath(b.curl(2), 90) : null) },
      { bloom: true, g: 1, w: 4.2, lock: 9, at: b => b.paths.map(p => chPath(p, 78)) },
    ],
    grow: [0, 1, 2].map(i => [CH_GARLAND[i][1], b => [chPath(b.paths[i], 78)]]),
    at: [...CH_GARLAND.flatMap(([a], i) => [[[0.51, 1.63, 2.68][i], b => { b.paths[i] = b.marks[i].shape[0].pts; b.ride([...(b.body.tracks || []), { pts: b.paths[i], a, b: CH_GARLAND[i][1] }]); }], [a - 0.03, () => Sfx.play('chDash')], [a + 0.08, () => Sfx.play('chCut')]]), [4.2, () => Sfx.play('counterTell')]],
  },
  bare: {
    far: 165, room: 260, aim: [[0, 0.55, 5]], home: chHomeAt(4.93),
    hits: [
      { t: 1.35, w: 0.55, blow: 'hard', at: b => esCone(b, 0, 4, 0, 0, chDeg(130), 195) },
      { t: 2.2, w: 1.35, blow: 'hard', at: b => esCone(b, 0, 8, 0, 0, chDeg(130), 190) },
      { t: 3.05, w: 2.2, blow: 'stab', at: b => esStrip(b, 0, 8, 0, 0, 330, 80) },
      { t: 4.15, w: 3.05, blow: 'heavy', at: b => esStrip(b, 0, 10, 0, 0, 425, 100) },
      { bloom: true, g: 1, w: 4.25, at: b => (b.ring ? Shape.band(b.ring.x, b.ring.y, 0, TAU, 190, 350) : esStrip(b, 0, 10, 0, 0, 425, 240)) },
    ],
    grow: [[4.2, b => (b.ring ? [] : [b.marks[4].shape[0]])]],
    at: [[1.28, () => Sfx.play('chCut')], [2.13, () => Sfx.play('chCut')], [3.0, () => Sfx.play('chCut', 1)], [4.12, () => Sfx.play('chSlam')]],
  },
  grove: {
    far: 340, aim: [[0, 1.05, 4]], home: chHomeAt(3.43),
    hits: [
      { t: 2.47, w: 1.27, lock: 1.28, blow: 'sprout', g: 1, at: b => b.seeds().map(p => Shape.circle(p.x, p.y, 42)) },
      { bloom: true, g: 2, w: 2.75, live: true, at: b => b.trees.filter(q => q.live).map(q => Shape.circle(q.x, q.y, 135)) },
    ],
    at: [[1.26, () => Sfx.play('chCut')], [1.3, b => b.sow()], [2.47, () => { Sfx.play('chGrow'); Cam.shake(6, 0.3); }]],
  },
  led: {
    far: 340, aim: [[0, 1.3, 4], [1.6, 6.6, 2.4]], home: chHomeAt(7.28),
    hits: [{ bloom: true, g: 1, w: 6.6, lock: 6.62, at: b => (b.vine && b.vine.pts.length > 1 ? chPath(b.vine.pts, 160) : null) }],
    at: [[1.25, () => Sfx.play('chScrape')], [1.6, b => b.lead()], [3.4, () => Sfx.play('chGrow')], [5.2, () => Sfx.play('chGrow')]],
  },
  twice: {
    far: 420, room: 330, aim: [[0, 1.7, 4]], blade: 1.05, home: chHomeAt(5.58),
    hits: [
      { t: 3.26, to: 3.4, w: 1.7, blow: 'giant', turn: 1, at: b => { const g = b.giants[0]; return chCut(Shape.cone(g.x, g.y, g.mid, chDeg(170), 430 * b.guardK), b.clear(160)); } },
      { t: 4.56, to: 4.7, w: 3.3, next: 1.8, lock: 1.7, blow: 'giant', turn: 1, at: b => { const g = b.giants[1]; return chCut(Shape.cone(g.x, g.y, g.mid, chDeg(170), 430 * b.guardK), b.clear(160)); } },
      { bloom: true, g: 1, w: 4.9, lock: 1.7, at: b => { const g = b.giants[1]; return chCut(Shape.circle(g.x, g.y, 250), b.clear(120)); } },
    ],
    at: [[1.0, b => b.away('twice', 3.28, 3.9)], [1.02, () => Sfx.play('chScatter')], [1.7, () => Sfx.play('chForm')], [3.16, () => Sfx.play('chGiant')], [4.46, () => Sfx.play('chGiant')], [4.6, b => b.thud()], [4.82, b => b.plantBlade()]],
  },
  ages: {
    far: 520, room: 180, aim: [[0, 2.7, 2.2]], blade: 1.05, blue: [4.6, 5.8], home: 4.6 + CH_SLOW, end: 9.4,
    hits: [
      { t: 4.2, to: 4.34, w: 2.7, lock: 2.7, blow: 'ages', at: b => b.across(0, 200) },
      { bloom: true, g: 1, w: 4.6, lock: 2.7, at: b => [b.across(215, 230), b.across(-215, 230)] },
    ],
    grow: [[4.3, b => b.marks[1].shape]],
    at: [[1.0, b => b.away('ages', 4.2, 4.5)], [1.02, () => Sfx.play('chScatter')], [1.1, () => Sfx.play('chGather')], [2.6, () => Sfx.play('chForm')], [4.05, () => Sfx.play('chGiant')], [4.2, b => { Sfx.play('chSlam'); b.thud(); }], [4.45, b => b.comeBack()], [4.6, () => Sfx.play('counterTell')]],
  },
  weep: {
    far: 170, room: 120, aim: [[0, 0.3, 3]], end: 2.7,
    hits: [{ t: 1.9, w: 0.3, blow: 'ring', at: b => { const p = b.body.point(0, 0); return Shape.band(p.x, p.y, 0, TAU, 290, 350); } }],
    at: [[0.4, () => Sfx.play('chGather')], [1.2, b => b.hang()], [1.9, () => { Sfx.play('chGrow'); Sfx.play('chSlam'); }]],
  },
  redrib: {
    far: 2000, aim: [[0, 0.3, 3]], end: 11.35,
    at: [[0.3, b => { b.ribDir = b.body.dir; b.ribbon(0.3, 1.5, b.ribDir); }], [1.25, () => Sfx.play('chSweep')], [1.5, () => Sfx.play('chFlow')], [3.4, () => Sfx.play('chFlow')], [5.5, b => b.ribbon(5.5, 6.7, b.ribDir + Math.PI / 2)], [6.45, () => Sfx.play('chSweep')], [6.7, () => Sfx.play('chFlow')], [8.6, () => Sfx.play('chFlow')], [7.4, b => b.knots()]],
  },

  // ---- the last act's own
  eddyR: {
    far: 300, room: 150, aim: [[0, 0.4, 5], [1.95, 2.5, 8]], home: chHomeAt(2.8),
    hits: [
      { t: 1.5, to: 1.88, w: 0.4, blow: 'glide', at: b => chPath(b.curl(), 90) },
      { bloom: true, g: 1, w: 2.12, lock: 0.4, at: b => chPath(b.marks.length ? b.marks[0].shape[0].pts : b.curl(), 150) },
    ],
    grow: [[1.88, b => b.marks[1].shape]],
    at: [[0.41, b => b.ride([{ pts: b.marks[0].shape[0].pts, a: 1.5, b: 1.86 }])], [1.48, () => Sfx.play('chDash')], [1.56, () => Sfx.play('chCut')]],
  },
  // the other way round from Crescent Bough: this one opens close to her
  firstR: {
    far: 185, aim: [[0, 1.05, 3.2]], home: chHomeAt(3.2),
    hits: [{ t: 2.15, w: 1.05, blow: 'hard', at: b => esCone(b, 0, 4, 0, 0, chDeg(170), 215) }, { bloom: true, g: 1, w: 2.5, at: b => { const p = b.body.point(27, 0); return Shape.circle(p.x, p.y, 240); } }],
    grow: [[2.25, b => b.marks[1].shape]],
    at: [[1.4, b => { if (Math.random() < 0.45) { b.body.extra = 0.75; Sfx.play('chBreeze'); } }], [2.0, () => Sfx.play('chLand')], [2.12, () => Sfx.play('chCut')]],
  },
  // each turn leaves a ring, and they open from the inside out
  reprise: {
    far: 140, room: 320, aim: [[0, 0.5, 4]], home: chHomeAt(4.4), end: 7.6,
    hits: [
      { t: 1.2, w: 0.3, blow: 'sleeve', at: b => esRound(b, 0, 0, 0, 130) },
      { t: 2.0, w: 1.2, blow: 'sleeve', at: b => esRound(b, 0, 0, 0, 130) },
      { t: 3.2, w: 2.0, next: 1.2, blow: 'spin', at: b => esRound(b, 0, 0, 0, 270) },
      ...[0, 1, 2].map(i => ({ bloom: true, late: i * 0.85, w: 3.72 + i * 0.3, next: i ? 3.6 : undefined, g: 2 + i, at: b => { const p = b.body.point(0, 0); return i ? Shape.band(p.x, p.y, 0, TAU, i * 145, (i + 1) * 145) : Shape.circle(p.x, p.y, 145); } })),
    ],
    grow: [1.25, 2.05, 3.25].map((t, i) => [t, b => b.marks[3 + i].shape]),
    at: [[2.86, () => Sfx.play('chDraw')], [3.14, () => Sfx.play('chCut', 1)]],
  },
};
Object.assign(CHM, {
  firstU: { ...CHM.first, home: undefined, end: 3.05 }, sleevesU: { ...CHM.sleeves, home: undefined, end: 4.25 },
  dance2: { ...CHM.dance, at: CHM.dance.at.slice(1) },
  stow: { far: 2000, aim: [], needs: 'hand', home: chHomeAt(0.74) },
});
CHM.stow2 = CHM.stow;
for (const id in CHM) {
  const M = CHM[id];
  M.hits = M.hits || []; M.grow = M.grow || [];
  // after the click, there is always time to hit her
  if (M.home !== undefined && M.end === undefined) M.end = M.home + 1.2;
  if (M.home !== undefined) M.link = M.home + 0.6;
  for (const h of M.hits) if (h.bloom) { h.t = M.home + CH_OPEN + (h.late || 0); h.to = h.t + 0.12; h.blow = 'bloom'; }
  M.at = [...(M.at || [])].sort((a, b) => a[0] - b[0]);
}

const CH_FIGHT = {
  hp: 52000, r: 30, might: 4.4, pace: [116, 400],
  // how much bigger her blows (and their marks) are than her animations first gave them (bigger() in framework.js)
  reach: 1.15,
  gap: [[0.15, 0.35], [0.1, 0.3], [0.05, 0.2]],
  // how much faster than its action each act's attacks are (only the moves in CH_SNIP.with). Her sheathe never is
  tempo: [1.06, 1.12, 1.16],
  // where each act ends, and how far down her health can go before that has happened
  change: 0.55, dance: 0.3, last: 0.2, floor: [0.47, 0.14, 0], floorDance: 0.22,
  // how much longer she fumbles with the sheathe once her sleeve is torn
  fumble: 0.8,
  acts: [
    { slow: 10, sets: [['first', 'eddy'], ['firstU', 'unfinished', 'eddy'], ['ribbons', 'first'], ['sleeves', 'smile'], ['elseF', 'first'], ['smile', 'eddy', 'firstU', 'unfinished'], ['pinwheel'], ['dance', 'eddy'], ['clearings', 'eddy'], ['elseS', 'smile'], ['sleevesU', 'unfinished', 'first'], ['ribbons', 'eddy', 'first']] },
    { slow: 9, sets: [['bough', 'bare'], ['grove', 'bough'], ['garland'], ['redrib', 'bough'], ['bare', 'bough'], ['twice', 'bare'], ['led', 'bough'], ['weep', 'bare'], ['dance2', 'bough'], ['ages']] },
    { slow: 8, sets: [['reprise'], ['eddyR', 'bough'], ['twice', 'firstR'], ['firstR', 'bare'], ['ages'], ['dance2', 'firstR', 'eddyR'], ['garland'], ['weep', 'bare'], ['eddyR', 'firstR', 'bare'], ['eddyR', 'reprise']] },
  ],
};
const CH_PARTS = { branch: 1900, sleeve: 1900, guard: 1700 };

// While her sword is out, petals gather round you and cut as well. The last of them always lands before she
// reaches for her sleeve, so the click still means that it's over. every: how often, in each act.
// with: the moves it happens in. Nothing that fills the court is one of them
const CH_SNIP = { wait: 1.2, r: 66, every: [[1.1, 1.7], [0.9, 1.5], [0.7, 1.2]], with: ['first', 'firstU', 'eddy', 'sleeves', 'sleevesU', 'unfinished', 'smile', 'elseF', 'elseS', 'bough', 'bare', 'garland', 'grove', 'twice', 'eddyR', 'firstR'] };
function chSnip(b, x, y) {
  const B = b.body, red = B.crim > 0.5, turn = rand(TAU);
  Sfx.play('chBreeze');
  return new Stray(b, x, y, {
    r: CH_SNIP.r, wait: CH_SNIP.wait, stay: 0.1,
    mark: (g, q) => chWarn(g, [Shape.circle(q.x, q.y, q.r)], q.t / q.wait),
    // they come down in a ring that turns and draws in, faster and faster
    paint: (g, q) => {
      if (q.done) return;
      const L = PixLayer.begin(g), k = clamp(q.t / q.wait, 0, 1), n = 26;
      for (let i = 0; i < n; i++) {
        const in_ = smooth(clamp((k - 0.72) / 0.28, 0, 1)), a = turn + i / n * TAU + k * k * 7, r = lerp(q.r * (0.72 + 0.3 * hash2(i, q.id, 1)), 10, in_), z = lerp(90 + 70 * hash2(i, q.id, 2), 12 + 26 * hash2(i, q.id, 3), smooth(Math.min(1, k * 1.5)));
        if (hash2(i, q.id, 4) > k * 2.2 + 0.1) continue;
        const [X, Y] = thScr(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, z);
        B.drawPetal(L, { t: q.t + i, seed: i, tone: i % 3, red }, Math.round(X), Math.round(Y), i % 4 === 0);
      }
      L.end();
    },
    land: q => {
      Sfx.play('chCut'); Cam.shake(4, 0.14);
      for (const a of [turn, turn + 1.7]) FX.slash({ x: q.x - Math.cos(a) * 44, y: q.y - Math.sin(a) * 44, ang: a, z: 34, cols: B.cols, big: true, life: 0.2, sweep: 0.07, w: 13, r: 78, a0: 0.9, a1: -0.9, tilt: 0.2 });
      for (let i = 0; i < 22; i++) { const a = rand(TAU), v = rand(60, 260); B.petal(q.x + Math.cos(a) * 12, q.y + Math.sin(a) * 12, rand(10, 46), Math.cos(a) * v, Math.sin(a) * v * 0.8, rand(30, 190)); }
      q.strike(CH_BLOWS.snip.dmg * b.dmgMult, CH_BLOWS.snip.shove);
    },
  });
}

// Whoever she is dancing with: held in front of her as she turns. Petals go round them, fewer as they get free.
class ChHeld {
  constructor(e, boss, t) { Object.assign(this, { e, boss, t, max: t, x: e.x, y: e.y, z: 0, dead: false, strands: 6, light: [255, 190, 210], cols: CH_PINK, snd: 'chSnap' }); }
  update(dt) {
    const e = this.e, b = this.boss;
    this.t -= dt;
    if (this.t <= 0 || e.dead || b.state !== 'hold') { this.dead = true; return; }
    const a = b.body.ang + b.body.late, k = 1 - Math.exp(-14 * dt), q = { x: b.x + Math.cos(a) * 62, y: b.y + Math.sin(a) * 62, r: e.r };
    pitClamp(q);
    e.x += (q.x - e.x) * k; e.y += (q.y - e.y) * k; e.kx = e.ky = 0; if (e.vx !== undefined) e.vx = e.vy = 0;
    this.x = e.x; this.y = e.y;
  }
  draw(g) {
    const L = PixLayer.begin(g);
    for (let i = 0; i < this.strands * 5; i++) { const a = i * 2.4 + G.time * 7, r = 26 + (i % 3) * 5, [X, Y] = thScr(this.x + Math.cos(a) * r, this.y + Math.sin(a) * r, 10 + (i * 7) % 60); this.boss.body.drawPetal(L, { t: G.time + i, seed: i, tone: i % 3, red: this.boss.body.crim > 0.5 }, Math.round(X), Math.round(Y), i % 4 === 0); }
    L.end();
  }
}

class Chiyo {
  constructor(x, y) {
    this.isBoss = true; this.team = 'foe'; this.type = 'chiyo'; this.name = 'CHIYO'; this.r = CH_FIGHT.r; this.z = 0;
    this.maxHp = this.hp = CH_FIGHT.hp;
    this.first = sceneSeen('chiyoSeen') < 1;
    const B = (this.body = new ChBody(x, y));
    B.real = true; B.play(this.first ? 'arrive' : 'arrive2', -Math.PI / 2);
    B.rim = () => this.growRim();
    this.rig = B.rig;
    this.rig.onStep = (ft, sp) => { if (this.z < 8 && sp > 30) Sfx.play('chStep'); };
    this.nameAt = this.first ? 4.2 : 1.3;
    this.state = 'intro'; this.t = 0; this.did = {}; this.ci = 0;
    this.act = 1; this.setIdx = 0; this.queue = []; this.loops = 0; this.enrage = 0; this.gapT = 1; this.fc = 0; this.flowing = false;
    this.stagger = 0; this.flash = 0; this.stutter = 0; this.downT = 0; this.alpha = 1;
    this.parts = bossParts(CH_PARTS);
    this.check = null; this.danceDone = false; this.dead = false; this.tgt = null; this.log = [];
    this.drop();
    this.sync(); this.px = this.x; this.py = this.y;
  }

  sync() { const b = this.body; this.x = b.x; this.y = b.y; this.z = b.z; this.ang = b.ang + b.late; }
  get down() { return ['down', 'dying', 'corpse'].includes(this.state); }
  get head() { const J = this.rig.J; return J ? { x: J.head.x, y: J.head.y } : { x: this.x, y: this.y }; }
  get dmgMult() { return CH_FIGHT.might * (1 + this.enrage * 0.1); }
  get staged() { return ['intro', 'change', 'turn', 'dying', 'corpse'].includes(this.state); }
  get untimed() { return this.state === 'change' || this.state === 'turn'; }
  get gaze() { return this.state === 'change' || this.state === 'dying'; }   // the camera looks at her
  // where the camera is in her scenes. z: how close, k: how near her it's centred, up: how far above her feet
  get shot() {
    const t = this.body.t, at = this.long ? v => v : CH_SOON;
    // the whole tree, and then her as she turns round
    if (this.state === 'intro') return !this.first ? { z: 1.1, k: 0.96, up: 150 } : t < 2.5 ? { z: 1, k: 1, up: 260 } : t < 6.5 ? { z: 1.5, k: 1, up: 90 } : { z: 1.1, k: 0.9, up: 90 };
    // close, for the quiet part, and then back to see her branches reach the edge
    if (this.state === 'change' && (t < at(2.8) || t > at(9.7))) return { z: t > at(11.6) ? 1 : 1.15, k: 0.8, up: 70 };
    if (this.state === 'change') return { z: this.long ? 1.7 : 1.4, k: 0.9, up: 70 };
    return this.state === 'dying' ? { z: t > 8 && t < 11 ? 1.1 : 1.45, k: 0.9, up: 70 } : null;
  }
  get two() { return this.act > 1; }
  get barName() { return this.act === 1 ? 'CHIYO, FALLING' : 'CHIYO, BLOOMING'; }
  // (her giant blades are drawn this much bigger too, so they grow with their blows rather than through bigger())
  get guardK() { return (this.parts.guard.broken ? 0.8 : 1) * CH_FIGHT.reach; }
  light() { const q = this.body.lamp(); return { col: q.col, a: q.a * this.alpha, r: q.r }; }
  clear(r) { return chHeld(this.body.x, this.body.y, r); }

  // ------------------------------------------------------------ what she leaves behind

  // Forgets everything she has made. (It withers, wherever it is.)
  drop() {
    for (const q of [...(this.trees || []), ...(this.hung || [])]) q.end('wither');
    this.flowing = false; this.marks = []; this.move = null; this.M = null; this.fields = []; this.giants = []; this.paths = []; this.trees = []; this.hung = []; this.vine = null; this.ring = null; this.cross = []; this.boughs = [];
    this.body.fx.hush();
  }
  growOn(shapes, o = {}) {
    for (const s of shapes || []) {
      if (!s) continue;
      const from = s.pts ? s.pts[0] : { x: this.x, y: this.y }, b = new ChBough(s, from, { red: true, n: clamp(Math.round(this.body.fx.area(s) / 3400), 6, 46), ...o });
      this.body.fx.boughs.push(b); this.boughs.push(b);
    }
    Sfx.play('chGrow');
  }
  // Every bud opens. It happens as the sword clicks home, whether or not any of them is near you.
  openAll(shapes) {
    for (const b of this.boughs) b.go('bloom');
    for (const q of [...this.trees, ...this.hung]) q.end('bloom');
    this.body.fx.bloom(shapes);
    for (const s of shapes) for (let i = 0; i < 10; i++) this.body.petal(s.x + rand(-120, 120), s.y + rand(-90, 90), rand(4, 30), rand(-160, 160), rand(-120, 120), rand(60, 260));
    Sfx.play('chBloom'); Cam.shake(12, 0.35);
  }

  // Once round where you are, from where she is. n: which curve of Garland it is
  curl(n = 0) {
    const q = this.target(), last = n && this.paths[n - 1], from = last ? last[last.length - 1] : { x: this.body.x, y: this.body.y };
    const l = Math.hypot(q.x - PIT.cx, q.y - PIT.cy), m = Math.min(1, 470 / Math.max(1, l)), mid = { x: PIT.cx + (q.x - PIT.cx) * m, y: PIT.cy + (q.y - PIT.cy) * m };
    if (this.curlAt && this.curlAt.n === n && this.curlAt.t === this.body.t) return this.curlAt.P;
    const r = [135, 190, 245][n], a = angTo(mid, from), d = dist(mid, from);
    const P = chCurl(mid.x, mid.y, a, r, d, n === 1 ? 1 : -1, n ? Math.PI * 0.85 : Math.PI);
    P[0] = { x: from.x, y: from.y };
    for (const p of P) { const k = { x: p.x, y: p.y, r: 34 }; pitClamp(k); p.x = k.x; p.y = k.y; }
    this.curlAt = { n, t: this.body.t, P };
    return P;
  }
  ride(tracks) { this.body.tracks = tracks; }

  // A field: petals that cut for as long as they're there. shape(t): where they are, from 0 as they set off
  // (w and from are the move's own times. The petals go by a clock of their own, so they can outlast it: see flow)
  field(w, from, len, blow, shape, o = {}) { const on = this.fc - this.body.t, f = { w: w + on, from: from + on, len, blow, shape, got: new Map(), ...o }; this.fields.push(f); f.fx = this.body.fx.field({ at: () => { const t = this.fc; return t >= f.from && t < f.from + f.len && this.fields.includes(f) ? shape(t - f.from) : null; } }); return f; }
  ribbon(w, from, turn) {
    const few = this.parts.branch.broken, B = CH_RIB, whole = chRibbonShape(turn, -PIT.R, PIT.R, few);
    this.field(w, from, B.time, 'ribbon', t => { const head = -PIT.R - 60 + B.speed * t; return chRibbonShape(turn, head - B.body, head, few); }, { whole });
  }
  pinwheel() {
    const b = this.body, turn = b.dir + Math.PI / 4, x = b.x, y = b.y;
    this.field(0.3, CH_PIN.from, CH_PIN.to - CH_PIN.from, 'arms', t => chArms(x, y, turn + CH_PIN.spin * t));
  }
  clearings() { const a0 = rand(TAU), wide = this.parts.branch.broken ? 1.25 : 1; this.field(0.3, 2.1, 4.5, 'floor', t => chHoles(t, a0, wide)); }

  // ---- the blossom blade

  // Where a giant blade could stand: off to one side of you, and well away from her.
  post(q, flip = 1) {
    const B = this.body, a = angTo(B, q), out = [];
    for (const s of [1, -1]) for (const k of [0.75, 1.15, 1.6, 2]) {
      const p = { x: q.x + Math.cos(a + s * k) * 350, y: q.y + Math.sin(a + s * k) * 350, r: 50 };
      pitClamp(p);
      out.push({ x: p.x, y: p.y, v: Math.min(dist(p, B), 420) + Math.min(dist(p, q), 360) * 1.4 + rand(60) + (s === flip ? 40 : 0) });
    }
    return out.sort((u, v) => v.v - u.v)[0];
  }
  away(kind, hit, out) {
    const B = this.body, q = this.target(), fx = B.fx, put = o => { const g = fx.giant(o); this.giants.push(g); return g; };
    if (kind === 'ages') put({ kind: 'drop', x: B.x, y: B.y, a: B.dir, len: 1280, wide: 22, form: [1.3, 2.7], hit, out });
    else {
      const p = this.post(q), a = angTo(p, q), len = 430 * this.guardK, sweep = (p0, mid, f0, f1, h, o) => { const s = Math.random() < 0.5 ? 1 : -1; return put({ kind: 'sweep', x: p0.x, y: p0.y, mid, a0: mid - s * chDeg(85), a1: mid + s * chDeg(85), len, form: [f0, f1], hit: h, out: o }); };
      if (kind === 'fall') put({ kind: 'fall', x: p.x, y: p.y, a, len: 560 * this.guardK, wide: 13, form: [1.25, 2.2], hit, out });
      else if (kind === 'sweep') sweep(p, a, 1.25, 2.2, hit, out);
      else {
        sweep(p, a, 1.25, 2.2, 3.28, 3.9);
        const o = { x: B.x * 2 - p.x, y: B.y * 2 - p.y, r: 60 };
        pitClamp(o);
        const g = sweep(o, angTo(o, q), 1.8, 3.0, 4.58, 4.75); g.second = true;
      }
    }
    // the petals go to where each one is forming
    for (const g of this.giants) {
      const at = k => fx.onGiant({ ...g, form: [0, 1] }, k) || g;
      fx.flow(() => B.onBlade(rand(6, CH_BLADE)), () => at(0.5), 0.9, 60, 150);
      for (let i = 0; i < 5; i++) fx.flow(() => ({ x: B.x + rand(-500, 500), y: B.y + rand(-380, 380), u: 4 }), () => at((i + 0.5) / 5), 1.2, 16, 120);
    }
  }
  thud() { Cam.shake(16, 0.4); for (const g of this.giants) for (let i = 0; i < 14; i++) { const p = this.body.fx.onGiant(g, i / 14); if (p && this.body.t < g.out + 0.3) { this.body.petal(p.x, p.y, p.u + 6, rand(-200, 200), rand(-140, 140), rand(60, 260)); if (i % 3 === 0) FX.dust(p.x, p.y, 1, null, { color: '#6a5068', speed: 120, size: 8, life: 0.5 }); } } }
  // its petals stream back to the hilt, and hurt nobody
  comeBack() { for (const g of this.giants) this.body.fx.flow(k => this.body.fx.onGiant(g, k) || g, () => this.body.hand, 0.9, 70, 110); Sfx.play('chGather'); }
  // the second one stands in the floor until it opens
  plantBlade() {
    const g = this.giants[1];
    if (g) { this.giants.push(this.body.fx.giant({ kind: 'stand', x: g.x, y: g.y, len: 250, wide: 11, form: [4.82, 4.9], hit: 5.1, out: this.M.home + CH_OPEN })); this.growOn([Shape.circle(g.x, g.y, 235)], { n: 22 }); }
    this.body.fx.flow(() => ({ x: this.x + rand(-160, 160), y: this.y + rand(-120, 120), u: 10 }), () => this.body.hand, 0.5, 30, 60);
  }
  // a strip right across the arena, along the way she faces, moved over to one side
  across(side, w) {
    const B = this.body, a = this.giants[0] && B.t > 2.7 ? this.giants[0].a : B.dir, p = { x: B.x - Math.sin(a) * side, y: B.y + Math.cos(a) * side };
    if (this.giants[0]) { const g = this.giants[0]; g.a = a; const back = pitRay(B.x, B.y, a + Math.PI), all = back + pitRay(B.x, B.y, a); g.len = all; g.x = B.x - Math.cos(a) * back; g.y = B.y - Math.sin(a) * back; }
    return Shape.lane(p.x - Math.cos(a) * 1280, p.y - Math.sin(a) * 1280, a, 2560, w);
  }

  // ---- things that grow

  seeds() {
    const q = this.target(), B = this.body, l = Math.hypot(q.x - PIT.cx, q.y - PIT.cy), m = Math.min(1, 470 / Math.max(1, l)), out = [];
    this.seedA = this.seedA === undefined ? rand(TAU) : this.seedA;
    for (let k = 0; k < 12 && out.length < 7; k++) {
      const a = k * 2.4 + this.seedA, d = 92 * Math.sqrt(k + 0.4), p = { x: PIT.cx + (q.x - PIT.cx) * m + Math.cos(a) * d, y: PIT.cy + (q.y - PIT.cy) * m + Math.sin(a) * d };
      if (dist(p, B) > 160 && Math.hypot(p.x - PIT.cx, p.y - PIT.cy) < PIT.R - 50) out.push(p);
    }
    return out;
  }
  sow() {
    const k = this.marks[0], h = this.body;
    this.seedA = undefined;
    for (const s of k.shape) { this.trees.push(new ChTree(s.x, s.y, k.h.t - h.t)); this.body.fx.flow(() => h.onBlade(CH_BLADE), () => ({ x: s.x, y: s.y, u: 2 }), 0.5, 3, 90); }
    G.room.things.push(...this.trees); this.body.fx.stood.push(...this.trees);
  }
  // (the hunter's blows that could cut a tree down: see strikeRoom in player/kit.js)
  struck(shape, whole) { for (const q of this.trees) if (q.live && Shape.hits(shape, q)) q.hit(whole); }

  // A branch that follows you, a little slower than you can run. Only its tip hurts.
  lead() {
    const p = this.body.point(34, 2), v = (this.vine = { x: p.x, y: p.y, a: this.body.dir, pts: [{ x: p.x, y: p.y }], got: new Map() });
    v.bough = new ChBough(Shape.circle(p.x, p.y, 4), p, { n: 0 });
    this.body.fx.boughs.push(v.bough); this.boughs.push(v.bough);
    Sfx.play('chGrow');
  }
  stepVine(dt) {
    const v = this.vine, t = this.body.t;
    if (!v || t > 6.6) return;
    const q = this.target();
    v.a = turnToward(v.a, angTo(v, q), (dist(v, q) < 130 ? 6.4 : 3.1) * dt);   // (or it would go round and round somebody who stood still)
    const n = { x: v.x + Math.cos(v.a) * 228 * dt, y: v.y + Math.sin(v.a) * 228 * dt, r: 20 };
    pitClamp(n); v.x = n.x; v.y = n.y;
    const last = v.pts[v.pts.length - 1], d = dist(v, last);
    if (d > 26) {
      const N = v.bough.nodes, b = v.bough, at = { x: v.x, y: v.y };
      v.pts.push(at);
      // the line itself, with a bud now and then to either side
      N.push({ ...at, par: v.tail || 0, d: 10, t0: b.t, t1: b.t + 0.1, size: 1, seed: 1, bend: rand(-0.2, 0.2) });
      v.tail = N.length - 1;
      const s = v.pts.length % 2 ? 1 : -1, r = rand(24, 66);
      N.push({ x: v.x - Math.sin(v.a) * r * s, y: v.y + Math.cos(v.a) * r * s, par: v.tail, d: 120, t0: b.t + 0.1, t1: b.t + 0.4, size: rand(0.8, 1.2), seed: 2, bend: rand(-0.3, 0.3) });
    }
    if (Math.random() < dt * 30) FX.dust(v.x, v.y, 1, null, { color: '#50283c', speed: 70, size: 6, life: 0.4 });
    if (t > CH_TIP) this.touch('tip', v.got, [Shape.circle(v.x, v.y, 40)], 0.8);
  }

  hang() {
    const p = this.body.point(0, 0);
    this.ring = { x: p.x, y: p.y, got: new Map(), from: 1.9 };
    for (let i = 0; i < 30; i++) { const a = i / 30 * TAU, r = 320 + (i % 2 ? 10 : -10); this.hung.push(new ChWeep(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, i, 1.9 - this.body.t)); }
    G.room.things.push(...this.hung); this.body.fx.stood.push(...this.hung);
  }
  knots() {
    this.cross = chCrossings(this.ribDir).filter(p => Math.hypot(p.x - PIT.cx, p.y - PIT.cy) < PIT.R - 30);
    for (const p of this.cross) { const b = new ChBough(Shape.circle(p.x, p.y, 70), p, { n: 8, grow: 1.4 }); b.at = p; this.body.fx.boughs.push(b); this.boughs.push(b); }
    Sfx.play('chGrow');
  }
  // her first cut clears the ones nearest her
  trim() {
    for (const b of this.boughs) if (b.at && dist(b.at, this) < 300) b.go('wither');
    this.cross = this.cross.filter(p => dist(p, this) >= 300);
    const k = this.marks[1];
    if (k && k.shape) k.shape = k.shape.filter((s, i) => !i || dist(s, this) >= 300);
  }
  // At the end of the change: buds all round the edge, where they can't hurt anyone.
  growRim() {
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, p = pitPoint(a, 46); const b = new ChBough(Shape.band(PIT.cx, PIT.cy, a, TAU / 12, PIT.R - 80, PIT.R - 14), { x: lerp(this.x, p.x, 0.75), y: lerp(this.y, p.y, 0.75) }, { n: 12, grow: 0.9 }); this.body.fx.boughs.push(b); this.boughs.push(b); }
    Sfx.play('chGrow'); Sfx.play('chSlam');
  }

  // ------------------------------------------------------------ what she does next

  nextSet() { this.queue = nextSetOf(this, CH_FIGHT.acts[this.act - 1], 4); }
  // Between sets: her health can turn the act.
  seam() {
    const k = this.hp / this.maxHp - 1e-6;
    if (this.body.sword !== 'home') { this.queue = [this.two ? 'stow2' : 'stow']; return; }
    if (this.act === 1 && k <= CH_FIGHT.change) { this.change(); return; }
    if (this.act === 2 && !this.danceDone && k <= CH_FIGHT.dance) { this.danceDone = true; this.waltz(); return; }
    if (this.act === 2 && k <= CH_FIGHT.last) { this.turn(); return; }
    this.nextSet();
  }
  // She can't be taken past the end of an act before that act is over.
  get least() { return this.maxHp * (this.act === 2 && !this.danceDone ? CH_FIGHT.floorDance : CH_FIGHT.floor[this.act - 1]); }

  startMove(m) {
    this.choose();
    if (G.lab && this.act < 2 && CH_ACTS[m].phase === 2) this.labForm(2);
    // it has to be where this move expects it
    const B = this.body, needs = CHM[m].needs || 'home';
    if (needs === 'hand' && B.sword !== 'hand') { if (G.lab && m === 'unfinished') { this.queue = ['firstU', m]; } this.gapT = 0; return; }
    if (needs === 'home' && B.sword !== 'home') { this.queue.unshift(m); m = this.two ? 'stow2' : 'stow'; }
    this.log.push({ m, t: G.run.time });
    if (this.log.length > 10) this.log.shift();
    this.then = m;
    if (this.ready(m, true)) this.begin(m); else this.go('close');
  }
  // Whether she's near enough to you, and far enough from the edge, to start. If she isn't, to is where she goes.
  ready(m, first) {
    const M = CHM[m], q = this.target(), B = this.body;
    if (this.ring && m === 'bare') return true;
    if (M.spot) { this.to = { x: PIT.cx, y: PIT.cy }; return dist(B, this.to) < (first ? 34 : 22); }
    const out = Math.hypot(B.x - PIT.cx, B.y - PIT.cy), most = PIT.R - (M.room || 90);
    if (out > most + (first ? 20 : 0)) { const k = (most - 30) / out; this.to = { x: PIT.cx + (B.x - PIT.cx) * k, y: PIT.cy + (B.y - PIT.cy) * k }; return false; }
    if (dist(B, q) > M.far + (first ? 30 : 0)) {
      const a = angTo(B, q), d = dist(B, q) - M.far + 20, p = { x: B.x + Math.cos(a) * d, y: B.y + Math.sin(a) * d }, l = Math.hypot(p.x - PIT.cx, p.y - PIT.cy);
      if (l > most - 10) { const k = (most - 10) / l; p.x = PIT.cx + (p.x - PIT.cx) * k; p.y = PIT.cy + (p.y - PIT.cy) * k; }
      this.to = p;
      return dist(B, p) < 16;
    }
    return true;
  }

  begin(m) {
    const M = CHM[m], B = this.body, keep = this.ring || this.cross.length;
    if (!keep) { this.boughs = []; this.trees = []; this.hung = []; }
    this.move = m; this.M = M; this.ai = 0; this.gi = 0; this.giants = []; this.paths = []; if (!this.flowing) this.fields = []; this.flowing = false; this.vine = null; this.curlAt = null; this.seedA = undefined; this.fumbled = this.clicked = this.opened = false;
    B.go(m, angTo(B, this.target()));
    this.marks = M.hits.map(h => ({ h, got: new Set(), shape: null, done: false }));
    this.go('move');
    this.follow(0);
    this.remark();
  }

  // She keeps turning to face you, and changes how far she'll go, until it's too late to.
  follow(dt) {
    const M = this.M, B = this.body, t = B.t;
    M.aim.forEach(([from, to, rate], i) => {
      if (t < from || t > to) return;
      this.lookAgain();
      const q = this.vine && this.move === 'led' ? this.vine : this.target();
      if (dt) B.aim(turnToward(B.dir, angTo(B, q), rate * dt));
      if (i || M.raw === undefined) return;
      const d = dist(B, q) * Math.max(0, Math.cos(angDiff(B.dir, angTo(B, q)))), room = pitRay(B.x, B.y, B.dir, 50);
      // (never so far that she ends inside whoever she's going at)
      B.fit = Math.min(clamp((d - M.near) / (M.raw * AU), ...M.fit), Math.max(0.1, room / (M.raw * AU)), M.onto ? 1e9 : Math.max(0.05, Path.keep(this, B, B.dir, q, M.raw * AU)));
    });
  }
  // Works out where each blow will land, until its mark is locked.
  remark() {
    const M = this.M, t = this.body.t, lock = M.aim.length ? M.aim[0][1] : 0;
    for (const k of this.marks) {
      if (k.done || !(k.h.live || !k.shape || t <= (k.h.lock === undefined ? lock : k.h.lock))) continue;
      if (M.blade && !this.giants.length) continue;   // (it isn't anywhere yet)
      const s = k.h.at(this);
      // (giant blades grow through guardK; the hanging ring, and Bare Steel inside it, stay the size of the branches)
      if (s) k.shape = bigger(s, M.blade || this.move === 'weep' || (this.ring && this.move === 'bare') ? 1 : CH_FIGHT.reach);
    }
  }

  blow(t, D, opts) { return t.takeHit((D.share ? G.player.maxHp * D.share : D.dmg) * this.dmgMult / (D.share ? CH_FIGHT.might : 1), this, opts); }
  // Everything a blow touches, once each.
  land(h, got, shapes) {
    const D = CH_BLOWS[h.blow], blue = this.M && this.M.blue, t0 = this.body.t;
    if (this.dead || this.state !== 'move') return;
    for (const t of hostilesOf('foe')) {
      if (t.dead || got.has(t)) continue;
      const s = shapes.find(v => chHits(v, t));
      if (!s) continue;
      if (h.kind === 'grab') {
        if (t.decoy || !t.takeHit) continue;
        // (a dash through it gets away, like any other blow)
        const r = t.takeHit(1, this, { ang: angTo(this, t), shove: 0, down: false });
        got.add(t);
        if (r === 'hit' && !t.dead) { this.catch_(t); return; }
        continue;
      }
      const ang = s.k === 'lane' ? s.ang : angTo(h.bloom ? { x: s.x, y: s.y } : this, t);
      if (this.blow(t, D, { ang, shove: D.shove, down: D.down, counterable: !!blue && !h.bloom && t0 < blue[1] + 0.2 })) { got.add(t); if (h.blow === 'ring' && this.ring) this.ring.got.set(t, G.simTime + 0.8); }
    }
  }
  // Something that goes on hurting: each thing it touches, once every so often.
  touch(blow, got, shapes, every) {
    const D = CH_BLOWS[blow];
    for (const t of hostilesOf('foe')) {
      if (t.dead || (got.get(t) || 0) > G.simTime || (t !== G.player && got.has(t))) continue;
      const s = shapes.find(v => chHits(v, t));
      if (s && this.blow(t, D, { ang: angTo(s.k === 'rib' || s.k === 'circle' ? { x: t.x - Math.cos(s.turn || 0), y: t.y - Math.sin(s.turn || 0) } : this, t), shove: D.shove, down: D.down })) got.set(t, G.simTime + every);
    }
  }

  // Back to moving round you. (Whatever she was doing, her body carries on from there.)
  roam() { const B = this.body; if (B.sword === 'pull') B.sword = 'hand'; B.go('roam', B.ang); B.vx = B.vy = B.pace = 0; }
  // Greed: someone still hitting her as the last move of a set ends can get one more, straight away (greedy() in
  // framework.js). The sword is home by then, as it always is, and it comes out again.
  greed() {
    if (!CHM[this.move] || /^(stow|roam)/.test(this.move)) return;
    const k = this.hp / this.maxHp - 1e-6, turning = this.act === 1 ? k <= CH_FIGHT.change : this.act === 2 && (k <= CH_FIGHT.last || (!this.danceDone && k <= CH_FIGHT.dance));
    greedy(this, [['first', 'eddy'], ['bough', 'bare'], ['firstR', 'eddyR']][this.act - 1].filter(m => m !== this.move), turning, '#ff8fa8');
  }
  endMove() {
    this.marks = []; this.move = null; this.check = null; if (!this.flowing) this.fields = [];
    const keep = this.queue.length && ['bough', 'bare'].includes(this.queue[0]);
    if (!keep) { if (this.cross.length || this.ring) this.drop(); }
    this.gapT = this.queue.length ? 0.08 : rand(...CH_FIGHT.gap[this.act - 1]);
    this.roam(); this.go('idle');
  }

  // ------------------------------------------------------------ update

  update(dt) {
    this.flash -= dt;
    const B = this.body;
    ChGarden.update(dt);
    if (this.state === 'corpse') { B.update(dt); return; }
    if (this.stutter > 0) { this.stutter -= dt; return; }
    this.t += dt; this.fc += dt;
    if (!this.down) this.stagger = Math.max(0, this.stagger - 2.5 * dt);
    // petals that cut while her sword is out, but never once she is about to reach for her sleeve
    const left = this.toReach, rate = left > 0 ? CH_FIGHT.tempo[this.act - 1] : 1;
    strayStep(this, dt, !this.ring && left > (CH_SNIP.wait + 0.1) * rate, CH_SNIP.every[this.act - 1], (x, y) => chSnip(this, x, y));
    // what is moving across the court
    if (this.fields.length && ['move', 'idle', 'close'].includes(this.state)) {
      for (const f of this.fields) if (this.fc >= f.from && this.fc < f.from + f.len) this.touch(f.blow, f.got, [f.shape(this.fc - f.from)], 0.75);
      this.fields = this.fields.filter(f => this.fc < f.from + f.len);
    }
    switch (this.state) {
      case 'intro': this.updateIntro(); break;

      case 'idle': {
        this.lookAgain();
        const q = this.target(), d = dist(B, q), a = angTo(B, q), v = CH_FIGHT.pace[0] * (this.act === 3 ? 1.2 : 1), far = d > 250 ? 1 : d < 130 ? -0.7 : 0, side = Math.sin(B.clock * 0.6) > 0 ? 0.7 : -0.7;
        this.drive(dt, a, (Math.cos(a) * far - Math.sin(a) * side) * v, (Math.sin(a) * far + Math.cos(a) * side) * v, 4);
        this.gapT -= dt;
        if (this.gapT > 0) break;
        if (!this.queue.length) { this.seam(); if (this.state !== 'idle') break; }
        if (this.queue.length) this.startMove(this.queue.shift());
        break;
      }

      // to where the move can start, on a stream of petals if it's far
      case 'close': {
        this.lookAgain();
        if (this.ready(this.then) || this.t > 2.4) { this.begin(this.then); break; }
        const d = dist(B, this.to), a = angTo(B, this.to), v = Math.min(CH_FIGHT.pace[1], Math.max(90, d * 5)) * smooth(clamp(this.t / 0.25, 0.1, 1));
        this.drive(dt, d > 120 ? a : angTo(B, this.target()), Math.cos(a) * v, Math.sin(a) * v, 8);
        break;
      }

      case 'move': this.updateMove(dt); break;
      case 'hold': this.updateHold(dt); break;
      case 'reel': if (B.done) this.endMove(); break;
      case 'waltz': this.updateWaltz(dt); break;

      case 'down':
        if (B.t >= B.act.held && this.once('held')) B.extra = Math.max(0, this.downT - B.act.dur);
        if (B.done) { this.stagger = 0; this.endMove(); }
        break;
      case 'jar': if (B.done) jarDone(this); break;
      case 'change': this.updateChange(); break;
      case 'turn': this.updateTurn(); break;
      case 'dying': this.updateDying(dt); break;
    }
    if (this.state === 'idle' || this.state === 'close') pitClamp(Object.assign(B, { r: this.r }), 10); else { B.pace = 0; B.vx = B.vy = 0; }
    B.wobble = this.state === 'move' && B.extra > 0 && this.fumbled && !this.clicked ? 1.4 : 0;
    B.update(dt * rate);
    this.sync();
  }

  // Moves her about, between moves.
  drive(dt, face, vx, vy, rate) {
    const B = this.body;
    B.vx = chase(B.vx, vx, 6, dt); B.vy = chase(B.vy, vy, 6, dt); B.pace = Math.hypot(B.vx, B.vy);
    B.x += B.vx * dt; B.y += B.vy * dt;
    B.ang = B.dir = turnToward(B.ang, face, rate * dt);
  }

  updateMove(dt) {
    const B = this.body, M = this.M, t = B.t;
    this.follow(dt);
    this.remark();
    while (this.ai < M.at.length && t >= M.at[this.ai][0]) { M.at[this.ai++][1](this); if (this.state !== 'move') return; }
    while (this.gi < M.grow.length && t >= M.grow[this.gi][0]) this.growOn(M.grow[this.gi++][1](this));
    if (this.blueNow && Math.random() < dt * 34) FX.bit(this.x + rand(-40, 40), this.y + rand(-30, 30), { z: rand(10, 120), vz: 130, cols: ['#ffffff', '#6ab8ff', '#1c4fa0'] });
    if (M.home !== undefined) {
      const slow = M.blue && M.blue[0] > 2, reach = M.home - (slow ? CH_SLOW : CH_REACH);
      // with her sleeve torn, she has trouble finding the way in
      if (this.parts.sleeve.broken && !this.fumbled && t > M.home - 0.45) { this.fumbled = true; B.extra = CH_FIGHT.fumble; Sfx.play('chSnap', 0); }
      const armed = t > reach && t < M.home + CH_OPEN;
      for (const b of this.boughs) b.armed = armed;
      for (const q of [...this.trees, ...this.hung]) q.armed = armed;
      if (!this.clicked && t >= M.home) { this.clicked = true; B.gladT = this.two ? 0 : B.clock + 2; }
      if (!this.opened && t >= M.home + CH_OPEN) { this.opened = true; if (this.boughs.length || this.trees.length || this.hung.length) { const s = this.marks.filter(k => k.h.bloom && !k.h.late).flatMap(k => k.shape || []); this.openAll(s); this.ring = null; this.cross = []; } }
    }
    for (const k of this.marks) {
      const h = k.h;
      if (k.done || t < h.t || !k.shape) continue;
      const q = h.to ? clamp((t - h.t) / (h.to - h.t), 0, 1) : 1;
      if (h.late && this.once('late' + h.late)) this.openAll(k.shape);
      this.land(h, k.got, q >= 1 || h.bloom ? k.shape : k.shape.map(s => this.partOf(s, h, q)));
      if (this.state !== 'move') return;
      if (q >= 1) k.done = true;
    }
    if (this.move === 'led') this.stepVine(dt);
    if (this.ring && !this.opened && (this.move !== 'weep' || t > 2.0)) this.touch('ring', this.ring.got, [Shape.band(this.ring.x, this.ring.y, 0, TAU, 290, 350)], 0.8);
    if (this.state !== 'move') return;
    // on to the next move of the set: once her sword is home and you have had a moment, or while what she has
    // sent across the court is still crossing it
    const on = this.queue.length > 0 && B.extra <= 0;
    if (t >= M.end && !this.queue.length) this.greed();
    if (t >= M.end || (on && M.link && t >= M.link && this.clicked && this.marks.every(k => k.done || !k.shape || !k.shape.length))) this.endMove();
    else if (on && M.flow && t >= M.flow) { this.flowing = true; this.endMove(); }
  }
  // As much of a blow as has landed so far: along its curve, round its sweep or out from where it starts.
  partOf(s, h, q) {
    if (s.pts) return chPath(s.pts.slice(0, Math.max(2, Math.ceil(s.pts.length * q))), s.w);
    if (h.turn) { const g = this.giants[this.giants.length > 1 && h.t > 4 ? 1 : 0], a = lerp(g.a0, g.a1, q); return { ...s, ang: (g.a0 + a) / 2, span: Math.max(0.2, Math.abs(a - g.a0)) }; }
    return s.k === 'lane' ? { ...s, len: s.len * q } : { ...s, r: s.r * q };
  }
  // How long until she reaches for her sleeve (or ends a move that has no sheathe), if this is a move with her sword.
  get toReach() {
    const M = this.M;
    return this.state !== 'move' || !M || !CH_SNIP.with.includes(this.move) ? 0 : (M.home === undefined ? M.end : M.home - (M.blue && M.blue[0] > 2 ? CH_SLOW : CH_REACH)) - this.body.t;
  }
  get blueNow() { const M = this.M, t = this.body.t; return this.state === 'move' && !!M.blue && t >= M.blue[0] && t < M.blue[1]; }

  // ---- dancing with you

  catch_(t) {
    const B = this.body, P = G.player;
    if (t === P && P.coatSlip && P.coatSlip()) return;   // (Hangman's Coat: she can't take hold of him)
    this.partner = t; this.hits = 0;
    const q = new ChHeld(t, this, 2.8);   // (she lets go first)
    this.marks = []; this.fields = []; this.M = null; this.move = null;
    this.go('hold');
    B.go('twirl', angTo(B, t));
    if (this.two) B.mood = 'calm';
    if (t === P) {
      P.state = 'move'; P.buf = null; P.leap = null; P.stepIn = null; P.z = 0; P.vx = P.vy = P.kx = P.ky = 0; P.iframes = 0;
      P.wrap = { n: 9, max: 9, q };
    }
    G.projectiles.push(q); this.held = q;
    Sfx.play('chLaugh', 1); Sfx.play('chWhirl');
  }
  updateHold() {
    const B = this.body, t = this.partner, P = G.player, t0 = B.t, mine = t === P;
    const free = mine ? !P.wrap : this.hits >= 10;
    if (t0 < 2.5 && (free || t.dead)) {
      // she was holding on to somebody who isn't there any more
      if (this.held) this.held.dead = true;
      this.go('reel'); B.go('spurned', B.ang); Sfx.play('chGasp');
      return;
    }
    if (t0 > 2.5 && this.once('cut')) {
      if (this.held) this.held.dead = true;
      if (mine && P.wrap) { P.wrap = null; P.iframes = 0; }
      Sfx.play('chCut', 1);
    }
    if (t0 > 2.6 && this.once('blow')) {
      const D = CH_BLOWS.dance, s = Shape.cone(B.x, B.y, B.ang + B.late, chDeg(150), 190);
      if (!t.dead) this.blow(t, D, { ang: angTo(this, t), shove: D.shove });
      for (const q of hostilesOf('foe')) if (q !== t && !q.dead && Shape.hits(s, q)) this.blow(q, D, { ang: angTo(this, q), shove: D.shove });
    }
    if (t0 > chHomeAt(3.5) && this.once('click')) B.gladT = B.clock + 2;
    if (t0 > chHomeAt(3.5) + 1.6) this.endMove();
  }

  // ---- the stagger check: one turn at each of five places, always in the same order

  waltz() {
    const a0 = angTo({ x: PIT.cx, y: PIT.cy }, this.body);
    this.drop();
    this.spots = Array.from({ length: CH_LAST.turns }, (_, i) => ({ x: PIT.cx + Math.cos(a0 + (i + 1) * TAU * 2 / 5) * CH_LAST.out, y: PIT.cy + Math.sin(a0 + (i + 1) * TAU * 2 / 5) * CH_LAST.out }));
    this.turns = 0; this.go('waltz');
    const time = CH_LAST.turns * CH_LAST.each + 1;
    this.check = { v: 100, max: 100, time, left: time };
    Sfx.play('chHush'); Stage.darken(0.22);
    this.nextTurn();
  }
  nextTurn() {
    const B = this.body, to = this.spots[this.turns];
    B.go('waltz', angTo(B, to));
    this.ride([{ pts: [{ x: B.x, y: B.y }, to], a: 0.12, b: 0.9 }]);
    Sfx.play('chWaltz', this.turns);
  }
  updateWaltz(dt) {
    const B = this.body, C = this.check;
    if (C) {
      C.left -= dt;
      if (C.v <= 0) {
        this.check = null; Stage.darken(0);
        G.run.staggers++; G.player.gainAuth(AUTH.stagger);
        Sfx.play('stagger'); Sfx.play('chGasp'); feel(5, this);
        FX.ring(this.x, this.y, 40, 420, '#ff8c9c', 0.6, 12);
        this.flowers = 0;
        this.knockDown(CH_LAST.down, 'trip');
        return;
      }
    }
    this.flowers = this.turns + clamp((B.t - 1) / 1.2, 0, 1);
    if (B.act === CH_ACTS.waltz && B.done) {
      if (++this.turns < CH_LAST.turns) this.nextTurn(); else { B.go('waltzEnd', B.ang); Sfx.play('chHush'); }
    } else if (B.act === CH_ACTS.waltzEnd) {
      if (B.t > 1 && this.once('all')) {
        this.check = null; this.flowers = 0; Stage.darken(0);
        this.openAll([Shape.circle(PIT.cx, PIT.cy, PIT.R)]);
        for (let i = 0; i < 4; i++) this.body.fx.bloom([Shape.circle(PIT.cx + (i % 2 ? 260 : -260), PIT.cy + (i < 2 ? 240 : -240), 260)]);
        FX.ring(this.x, this.y, 40, 900, '#ff4c68', 0.8, 14);
        for (const t of hostilesOf('foe')) if (!t.dead) this.blow(t, t === G.player ? { share: CH_LAST.share } : CH_BLOWS.bloom, { ang: angTo(this, t), shove: 600, hazard: t === G.player, down: true });
      }
      if (B.done) this.endMove();
    }
  }

  // ---- thrown back, and knocked down

  letGo() { if (this.state === 'hold') { const P = G.player; if (this.held) this.held.dead = true; if (P.wrap && P.wrap.q === this.held) P.wrap = null; } }
  // Whatever she'd left behind when she was stopped never opens.
  nip() { if (this.boughs.some(b => b.state === 'bud') || this.trees.some(q => q.live) || this.hung.length) { G.run.nipped = (G.run.nipped || 0) + 1; Sfx.play('chWither'); } }
  jar() {
    if (this.state === 'waltz') return false;
    const B = this.body;
    this.letGo(); this.nip();
    this.queue = []; this.drop();
    if (B.sword === 'pull') B.sword = 'hand';
    B.go('jar', B.ang);
    this.go('jar');
    Sfx.play('chGasp');
  }
  knockDown(sec, how = 'down') {
    const B = this.body;
    this.letGo(); this.nip();
    this.downT = sec; this.queue = []; this.check = null; this.drop();
    if (B.sword === 'pull') B.sword = 'hand';
    B.go(how, B.ang);
    this.go('down');
    Sfx.play('chGasp');
  }

  // ------------------------------------------------------------ being hit

  onPerfectDodged(opts) { this.addStagger(opts && opts.counterable ? 60 : 20); }

  addStagger(v) {
    if (this.down || this.staged || this.check) return;
    this.stagger += v * 0.55;
    if (this.stagger < PARTS.full) return;
    this.stagger = PARTS.full;
    G.run.staggers++; G.player.gainAuth(AUTH.stagger);
    Sfx.play('stagger'); feel(5, this);
    FX.ring(this.x, this.y, 30, 260, '#ffe07a', 0.5, 8);
    this.knockDown(4 + holdFast());
  }

  // From in front, the branch in her hair. From her right, the sword, if it's out, and from her left, the sleeve.
  partFor(src) {
    const rel = angDiff(this.ang, angTo(this, src)), id = rel > 0 ? 'guard' : 'sleeve', there = id === 'sleeve' || (this.body.sword === 'hand' && this.body.blade > 0.5);
    return Math.abs(rel) < 0.45 || !there || (this.parts[id].broken && Math.abs(rel) < 1.4) ? 'branch' : id;
  }

  takeHit(dmg, src, opts = {}) {
    if (this.staged) return null;
    const P = G.player, mine = src === P, front = Math.abs(angDiff(this.ang, angTo(this, src || P)));
    if ((this.blueNow || lateCounter(this, opts)) && mine && opts.counter && front < COUNTER_ARC) {
      G.run.counters = (G.run.counters || 0) + 1;
      if (this.M && this.M.home && this.M.blue && this.M.blue[0] > 2) G.run.slowed = (G.run.slowed || 0) + 1;
      Sfx.play('counter'); feel(5, this);
      FX.ring(this.x, this.y, 20, 280, '#6ab8ff', 0.5, 10);
      FX.burst(this.head.x, this.head.y, 26, '#9fd0ff', { z: 90, speed: 480, life: 0.6 });
      P.gainAuth(AUTH.counter);
      this.hurt(dmg * 1.5);
      if (this.state !== 'dying') this.knockDown(2.9);
      return 'hit';
    }
    if (mine) this.struckAt = G.simTime;
    if (this.down) dmg *= 1.3;
    if (this.check && mine) this.check.v -= (opts.stagger || 1.5) * CH_LAST.stagger + dmg * CH_LAST.dmg;
    // hitting her frees whoever she has hold of
    if (this.state === 'hold') { this.hits++; if (!mine && P.wrap && P.wrap.q === this.held && P.wrap.n > 0) P.struggle(); }
    if (mine) chipPart(this, this.partFor(P), dmg * partShare(this), opts.echo);
    this.flash = 0.07;
    const n = (opts.tier || 1) >= 2 ? 3 + (opts.tier || 1) * 2 : 2, a = opts.ang || 0;
    for (let i = 0; i < n; i++) this.body.petal(this.x, this.y, rand(40, 110), Math.cos(a) * rand(60, 320) + rand(-70, 70), Math.sin(a) * rand(60, 320) + rand(-70, 70), rand(0, 190));
    this.rig.flinch(a, 13);
    this.hurt(dmg);
    if (this.state !== 'dying') this.addStagger(mine ? opts.stagger || 1.5 : opts.stagger || 1);
    return 'hit';
  }
  hurt(v) {
    this.hp = Math.max(this.least, this.hp - v);
    if (this.hp <= 0) this.die();
  }

  partAt(name) {
    const J = this.rig.J, h = J.head;
    if (name === 'branch') return { x: h.x + J.hS.x * 8 * AU + J.hU.x * 8 * AU, y: h.y + J.hS.y * 8 * AU + J.hU.y * 8 * AU, u: h.u + 8 * AU, r: 40 };
    if (name === 'sleeve') { const p = J.aL[2], e = J.aL[1]; return { x: (p.x + e.x) / 2, y: (p.y + e.y) / 2, u: Math.max(20, (p.u + e.u) / 2 - 26), r: 42 }; }
    const p = J.aR[2];
    return { x: p.x + J.w.x * 12, y: p.y + J.w.y * 12, u: Math.max(6, p.u + J.w.u * 12), r: 42 };
  }
  breakPart(name) {
    const part = this.parts[name], at = this.partAt(name), B = this.body;
    part.broken = true; part.hp = 0; B.broke = { ...B.broke, [name]: true };
    G.run.parts = (G.run.parts || 0) + 1;
    G.player.gainAuth(AUTH.part);
    Sfx.play('break'); Sfx.play('chSnap', 1); feel(5, this);
    const cols = { branch: ['#fff3f1', '#f3a9bd', '#583440'], sleeve: ['#ffe8dc', '#e27c9f', '#8c3f78'], guard: ['#ffe7b0', '#bd8143', '#3a1b1a'] }[name];
    FX.burst(at.x, at.y, 30, cols[0], { speed: 520, life: 0.9, size: 9, up: 380, grav: 800, z: at.u + 10 });
    FX.bitBurst(at.x, at.y, at.u + 10, 34, { speed: 430, up: 380, life: 0.9, cols });
    for (let i = 0; i < 26; i++) B.petal(at.x, at.y, at.u, rand(-220, 220), rand(-160, 160), rand(20, 240));
  }

  // ------------------------------------------------------------ staged moments

  cues(list, t) { while (this.ci < list.length && t >= list[this.ci][0]) { const c = list[this.ci++]; if (typeof c[1] === 'function') c[1](this); else Sfx.play(...c.slice(1)); } }

  // She has her back to you. The first time, she takes her time about turning round.
  updateIntro() {
    const B = this.body;
    if (this.once('setup')) { Stage.letterbox(true); G.lockInput = true; }
    this.cues(CH_CUES[this.first ? 'arrive' : 'arrive2'], B.t);
    if (!B.done) return;
    if (this.first && !G.trial && !G.lab) { G.save.chiyoSeen = Math.max(1, G.save.chiyoSeen || 0); writeSave(); }
    Stage.letterbox(false); G.lockInput = false;
    this.roam(); this.go('idle'); this.gapT = 0.8; this.ci = 0;
  }

  // All of it the first time, and a shorter version after that.
  change() {
    const B = this.body, P = G.player;
    this.long = sceneSeen('chiyoSeen') < 2;
    this.drop(); this.queue = []; this.ci = 0;
    Stage.letterbox(true); Stage.darken(0.12);
    for (const q of G.projectiles) if (q.team === 'foe') q.dead = true;
    // in from the edge, so there's room for what grows round it
    const l = Math.hypot(B.x - PIT.cx, B.y - PIT.cy);
    this.slide = l > 300 ? { x: PIT.cx + (B.x - PIT.cx) * 300 / l, y: PIT.cy + (B.y - PIT.cy) * 300 / l } : null;
    if (this.slide) { B.x = this.slide.x; B.y = this.slide.y; B.burst(30, 60, 260); }
    B.go(this.long ? 'change' : 'change2', P.x > B.x ? Math.PI / 4 : Math.PI * 3 / 4);
    this.go('change');
    Sfx.play('chGasp');
  }
  updateChange() {
    const B = this.body, at = t => (this.long ? t : CH_SOON(t)), P = G.player;
    this.cues(CH_CUES.change.map(([t, ...c]) => [at(t), ...c]).filter((c, i) => this.long || CH_CUES.change[i][0] > 6.8 || CH_CUES.change[i][0] < 1), B.t);
    if (B.t >= at(5.5) && this.long && this.once('seep')) ChGarden.turn(B.x, B.y, 260);
    if (B.t >= at(9.95) && this.once('burst')) {
      ChGarden.turn(B.x, B.y, 1500); Stage.darken(0.04);
      // the wind of it pushes you back, and doesn't hurt
      const a = angTo(B, P), k = clamp(1 - dist(B, P) / 600, 0, 1);
      P.kx = Math.cos(a) * 800 * k; P.ky = Math.sin(a) * 800 * k;
    }
    // her first click, and what it does now
    const click = at(13.2) + CH_CLICK;
    for (const b of this.boughs) b.armed = B.t > at(13.2) - 0.4;
    if (B.t >= click + CH_OPEN && this.once('open')) this.openAll(this.boughs.map(b => b.shape));
    if (!B.done) return;
    if (this.long && !G.trial && !G.lab) { G.save.chiyoSeen = 2; writeSave(); }
    Stage.letterbox(false); Stage.darken(0);
    this.labForm(2, true);
    this.nextAct(2);
  }
  nextAct(n) {
    this.act = n; this.setIdx = 0; this.bag = null; this.queue = []; this.enrage = Math.floor(this.enrage / 2); this.ci = 0; this.boughs = [];
    this.endMove(); this.gapT = 0.7;
  }

  turn() {
    this.drop(); this.queue = []; this.ci = 0;
    Stage.letterbox(true); Stage.darken(0.2);
    this.body.go('turn3', this.body.ang);
    this.go('turn');
  }
  updateTurn() {
    const B = this.body;
    this.cues(CH_CUES.turn3, B.t);
    if (B.t > 2.3 && this.once('both')) ChGarden.both(B.x, B.y);
    if (!B.done) return;
    Stage.letterbox(false); Stage.darken(0.06);
    this.nextAct(3);
  }

  die() {
    const B = this.body, P = G.player;
    if (this.state === 'dying') return;
    this.letGo();
    this.hp = 0; this.check = null; this.queue = []; this.ci = 0; this.drop();
    G.lockInput = true; Stage.letterbox(true);
    feel(6, this); Sfx.play('chGasp'); Sfx.intensity(false);
    FX.ring(this.x, this.y, 40, 600, '#ffffff', 0.8, 12);
    G.hazards = []; G.projectiles = G.projectiles.filter(q => q.team !== 'foe');
    if (B.sword !== 'home') { B.sword = 'home'; B.blade = 1; B.puff(20, 160); }
    this.go('dying');
    B.go('ending', P.x > B.x ? Math.PI * 3 / 4 : Math.PI / 4);
  }
  // She puts the sword away for the last time. Everything opens, and none of it hurts.
  updateDying(dt) {
    const B = this.body, t = B.t, J = this.rig.J;
    this.cues(CH_CUES.ending, t);
    if (t > 8.0 && this.once('open')) {
      ChGarden.mend(B.x, B.y); Stage.darken(0);
      B.crim = 0; B.fx.bloom([Shape.circle(B.x, B.y, 300)], 1.2);
      for (let i = 0; i < 6; i++) B.fx.bloom([Shape.circle(PIT.cx + Math.cos(i) * 380, PIT.cy + Math.sin(i) * 380, 190)], 1.2);
      FX.ring(B.x, B.y, 20, 900, '#ffd0dc', 1.4, 10);
    }
    if (t > 10.6 && this.once('land')) { B.one = { x: B.hand.x, y: B.hand.y, z: B.hand.u, t: 0, red: false }; B.oneKept = true; }
    if (t > 8 && Math.random() < dt * 40) B.petal(B.x + rand(-460, 460), B.y + rand(-300, 300), rand(180, 360), rand(-20, 40), rand(-10, 20), -20, { red: false });
    // she goes the way her petals do, from the hem up
    this.alpha = 1 - smooth(clamp((t - 11.6) / 1.5, 0, 1));
    if (t > 11.3 && t < 13.2 && J) {
      this.leave = (this.leave || 0) + dt * 90;
      for (; this.leave > 1; this.leave--) { const k = clamp((t - 11.3) / 1.6, 0, 1), u = lerp(0, J.head.u + 20, clamp(k + rand(-0.2, 0.2), 0, 1)); B.petal(this.x + rand(-24, 24), this.y + rand(-14, 14), u, rand(-30, 90), rand(-20, 40), rand(30, 160), { red: false }); }
    }
    if (t > 13 && this.once('gone')) { B.one = null; B.oneKept = false; this.left = { x: this.x, y: this.y }; }
    if (t < 13.4) return;
    this.state = 'corpse'; this.alpha = 0;
    Stage.letterbox(false);
    onBossDead();
  }

  // ------------------------------------------------------------ Arise
  // Her own (arise.js). All that's left is the branch from her hair; black flame takes it, and her shadow stands
  // up out of the flowers. Her rule holds to the end: it isn't over until the sword is home. Close, she half
  // draws, and each pull is her steel against his: the blade comes further out as she gathers and flashes as it
  // lands; held, he forces it back towards her sleeve; slipped, she draws more. Free: she draws it all the way,
  // cuts the line, and goes to blossom. His: she sheathes it, slowly, for the last time, and the click is the
  // moment she is his.

  get ariseOwn() { return true; }
  get ariseKeeps() { return true; }
  get ariseTimes() { return { howl: SURGE.top + CH_RISE.click(G.cine), end: SURGE.top + CH_RISE.click(G.cine) + 1.9, ash: 1.0 }; }
  ariseY() { return this.shade ? this.shade.y : this.y; }
  ariseAshAt() { return this.shade || this; }
  ariseGrip(c) { const J = this.shade && this.shade.J && c.k > 2.3 && !c.willing ? this.shade.J : this.rig.J; return J ? { ...(J.chest || J.O) } : null; }
  ariseOpen(c) { c.chDrawn = true; Sfx.play('chBreeze'); }
  ariseSurge(c, i, what) {
    if (what === 'tell') Sfx.play('chGather');
    if (what === 'land') { Sfx.play('chDraw'); this.shGleam = 1; }
    if (what === 'held') { Sfx.play('chClick'); this.shDraw = Math.max(0.15, (this.shDraw || 0.4) - 0.12); }
    if (what === 'slip') this.shDraw = Math.min(0.85, (this.shDraw || 0.4) + 0.12);
  }
  ariseBreak(c) {
    // she draws it all the way and cuts the line
    const p = G.player, S = this.shade, a = angTo(S || this, p);
    Sfx.play('chCut'); Sfx.play('ariseBreak'); Cam.shake(14, 0.4); Cam.punch(-0.05);
    FX.flames.forEach(q => { q.life = Math.min(q.life, 0.25); });
    if (S) FX.bitBurst(S.x + Math.cos(a) * 60, S.y + Math.sin(a) * 60, 40, 26, { ang: a, spread: 0.5, speed: 420, up: 120, life: 0.6, cols: ['#ffffff', '#ffd2de', '#e8809c'] });
    p.kx = Math.cos(a) * 300; p.ky = Math.sin(a) * 300; p.gest = null; p.hurtFwd = false;
    return true;
  }

  ariseStep(t, dt, c) {
    if (!this.rig.J) return;
    const a = this.ang;
    if (t > 0.3 && t < 2.6 && !ariseBurnt(c)) {
      const h = clamp((t - 0.3) / 1.8, 0, 1);
      this.lick = (this.lick || 0) + dt * 40;
      for (; this.lick > 1; this.lick--) { const q = rand(TAU), R = rand(10, 40 + h * 20), back = Math.sin(q) < 0; FX.flame(this.x + Math.cos(q) * R, this.y + Math.sin(q) * R, { h: lerp(22, back ? 140 : 50, h) * rand(0.7, 1.2), w: rand(8, 14), life: rand(0.5, 0.9), rise: 30 + h * (back ? 70 : 20) }); }
    }
    if (!this.shade) { const S = (this.shade = CHIYO.rig(this.x, this.y, a)); for (let i = 0; i < 260; i++) { S.t = S.pose(chShadeRise(0)); S.update(STEP); } this.shDraw = c && c.chDrawn ? 0.5 : 0.35; }
    const S = this.shade, p = G.player;
    S.x = this.x; S.y = this.y; S.vx = S.vy = 0;
    this.shGleam = Math.max(0, (this.shGleam || 0) - dt * 3);
    this.shSword = 'home'; this.shMood = 'calm'; this.shBlink = 0;
    let pose;
    if (!c || c.willing || c.kind === 'won') {
      const r = t - SURGE.top, cl = CH_RISE.click(c);
      if (t < SURGE.top + 0.25 && (!c || c.willing)) { S.ang = a; pose = chShadeRise(smooth(clamp((t - 2.9) / 1, 0, 1))); }
      else {
        S.ang = c && !c.willing ? angTo(S, p) : S.ang + angDiff(S.ang, angTo(S, p)) * Math.min(1, dt * 4);
        if (r < cl) {
          // the last sheathe: (a willing one first lets a little of the blade out, to put it away)
          const from = c && c.willing ? 0.45 : this.shDraw, d = c && c.willing && r < 0.6 ? lerp(0, 0.45, smooth(clamp((r - 0.25) / 0.35, 0, 1))) : from * (1 - smooth(clamp((r - (c && c.willing ? 0.6 : 0)) / (cl - (c && c.willing ? 0.6 : 0)), 0, 1)));
          pose = chDrawn(d, { head: -0.12, crouch: 1.6 }); this.shSword = 'pull'; this.shMood = 'soft'; this.shBlink = r > cl - 0.25 ? 1 : 0;
        } else {
          // home. She lets out her breath, and bows
          if (!this.didClick) { this.didClick = true; Sfx.play('chClick'); Sfx.play('chBell', 1); FX.bitBurst(S.x, S.y, 50, 30, { speed: 200, up: 160, life: 1.1, cols: ['#ffffff', '#ffd2de', '#e8809c'] }); }
          const bow = smooth(clamp((r - cl - 0.3) / 0.35, 0, 1)) * (1 - smooth(clamp((r - cl - 1.3) / 0.5, 0, 1)));
          pose = chShadeRise(1, bow); this.shMood = r - cl > 0.5 ? 'smile' : 'calm'; this.shBlink = r - cl < 0.4 ? 1 : 0;
        }
      }
    } else if (c.kind === 'lost') {
      // all the way out, the line cut, and she goes to blossom
      const f = c.t - SURGE.turn;
      S.ang = angTo(S, p);
      pose = f < 0.12 ? chDrawn(1) : { ...CH_LOW, ...chDrawn(1), hR: { f: 14, s: 23, u: 7 }, hL: { f: 2, s: -23, u: -5 }, pull: 0, ry: -0.1, rp: 0.95, crouch: 2, head: 0.05 };
      this.shSword = f < 0.12 ? 'pull' : 'hand'; this.shMood = 'fierce';
      if (f > 0.9 && f < 1.9 && Math.random() < dt * 60) { const J = S.J, o = J ? J.chest : { x: S.x, y: S.y, u: 50 }; FX.bit(o.x + rand(-20, 20), o.y + rand(-10, 10), { z: rand(10, 90), vx: rand(-80, 80), vz: rand(20, 120), grav: -30, drag: 0.6, life: rand(0.9, 1.6), cols: ['#ffd2de', '#e8809c', '#ffffff'] }); }
    } else {
      // half drawn: her steel against his pull
      S.ang = angTo(S, p);
      const sg = surgeAt(c.t);
      let d = this.shDraw;
      if (t < 2.3 && !c.chDrawn) { pose = chShadeRise(smooth(clamp((t - 2.0) / 0.3, 0, 1)) * 0.6); }
      else {
        if (sg && sg.hit < 0) d += 0.3 * easeIn(sg.q);
        else if (sg && sg.hit < 0.15) d += 0.38 * (1 - sg.hit / 0.15);
        pose = chDrawn(clamp(d, 0, 0.95), { crouch: 2.4 + (sg && sg.hit < 0 ? sg.q * 2 : 0), head: -0.08 });
        this.shSword = 'pull'; this.shMood = 'fierce';
      }
    }
    S.t = S.pose(pose);
    S.update(dt);
  }
  drawArise(ctx, t, c) {
    let a = clamp((t - 2.2) / 0.5, 0, 1);
    const f = c && c.kind === 'lost' ? c.t - SURGE.turn : -9, gone = f > 0 ? smooth(clamp((f - 0.9) / 0.9, 0, 1)) : 0;
    if (c && !c.willing && c.kind !== 'won') a = Math.max(a, c.t > SURGE.fire ? 0.6 : 0);
    this.corpseFade = (1 - a) * (1 - gone);
    if (this.shade && this.shade.J && a > 0) pixMon(ctx, this.shade.J, G.settings.style, CHIYO, { rig: this.shade, m: { sword: this.shSword || 'home', mood: this.shMood || 'calm', blink: this.shBlink || 0, gleam: this.shGleam || 0 }, shadow: true, alpha: Math.ceil(a * (1 - gone) * 8) / 8, eyeBright: 1.5 + a, light: this.lit && this.lit.light, fast: true });
  }

  // For the boss lab, and after the change: as she is in an act.
  labForm(a, real) {
    const B = this.body, two = a > 1;
    B.look = { bare: two ? 1 : 0, tied: two, loose: two }; B.crimTo = a === 3 ? 0.5 : two ? 1 : 0; B.crim = B.crimTo; B.crimGo = 0; B.hushTo = 0; this.danceDone = !real && two;
    if (!real) { this.act = a; this.setIdx = 0; this.bag = null; ChGarden.set(two); if (this.state === 'idle') this.roam(); }
  }

  // ------------------------------------------------------------ drawing

  drawGround(ctx) {
    const t = this.body.t;
    if (['move', 'idle', 'close'].includes(this.state)) for (const f of this.fields) if (this.fc >= f.w && this.fc < f.from + f.len) {
      // what is coming, then what is there. (the whole path of a ribbon shows from the start)
      const s = this.fc;
      if (s < f.from) chWarn(ctx, [f.whole || f.shape(0)], (s - f.w) / (f.from - f.w)); else { if (f.whole) thWarnNext(ctx, f.whole.polys()); chWarn(ctx, [f.shape(s - f.from)], 1, 'live'); }
    }
    if (this.state === 'move') {
      // blows that belong together are painted as one
      const groups = {};
      this.marks.forEach((k, i) => {
        const h = k.h;
        if (k.done || !k.shape || !k.shape.length) return;
        if (t < h.w) { if (h.next !== undefined && t >= h.next) thWarnNext(ctx, k.shape.flatMap(s => chPolys(s))); return; }
        (groups[h.g || 'x' + i] = groups[h.g || 'x' + i] || []).push(k);
      });
      for (const g of Object.values(groups)) {
        const h = g[0].h, k = thRamp(t, Math.max(...g.map(q => q.h.w)), Math.min(...g.map(q => q.h.t)));
        chWarn(ctx, g.flatMap(q => q.shape), k, h.kind || (this.blueNow && !h.bloom ? 'blue' : 'red'));
      }
      if (this.vine && t < 6.6) chWarn(ctx, [Shape.circle(this.vine.x, this.vine.y, 40)], (t - 1.6) / (CH_TIP - 1.6));
      if (this.ring && !this.opened && (this.move !== 'weep' || t > 1.9)) chWarn(ctx, [Shape.band(this.ring.x, this.ring.y, 0, TAU, 290, 350)], 0);
    }
    if (this.state === 'waltz' && (this.turns >= CH_LAST.turns - 1)) {
      const k = this.body.act === CH_ACTS.waltzEnd ? (2.5 + this.body.t) / 3.5 : this.body.t / 3.5;
      if (k < 1) chWarn(ctx, [Shape.circle(PIT.cx, PIT.cy, PIT.R)], k);
    }
    this.body.lit = this.lit;
    this.body.drawGround(ctx);
    // the branch she leaves
    if (this.left) {
      const L = PixLayer.begin(ctx), [x, y] = thScr(this.left.x, this.left.y).map(Math.round), C = ['#0d060b', '#341c24', '#8a6068'].map(PK), fade = this.corpseFade === undefined ? 1 : this.corpseFade;
      if (fade > 0.1) { for (let i = -12; i < 13; i++) { const j = Math.round(Math.sin(i * 0.2) * 2); L.row(x + i, y + j, 2, C[0]); L.dot(x + i, y + j - 1, i % 5 ? C[1] : C[2]); } for (const [dx, dy] of [[-9, -3], [-2, -2], [5, -4], [12, -1]]) chBlossom(L, x + dx, y + dy, 3, dx, false); }
      L.end();
    }
  }

  draw(ctx, alpha = 1) {
    const B = this.body, J = B.rig.lerpJ(alpha);
    if (!J) return;
    let tint = null;
    if (this.flash > 0) tint = { color: this.flash > 0.5 ? '#ffffff' : '#fff0f4', a: this.flash > 0.5 ? 1 : Math.min(0.16, this.flash * 3) };
    else if (this.blueNow) tint = { color: '#2a7ce8', a: 0.14 + Math.abs(Math.sin(B.t * 22)) * 0.34 };
    B.lit = this.lit;
    B.draw(ctx, { J, tint, jolt: G.hitstop > 0 && this.flash > 0 ? 1.5 : 0, alpha: this.alpha });
    if (this.check) {
      drawCheckBar(ctx, this.check, { ...J.O, u: 176 }, 60);
      // one flower in the air for each turn she has finished
      const L = PixLayer.begin(ctx), [X, Y] = thScr(J.O.x, J.O.y, 214);
      for (let i = 0; i < CH_LAST.turns; i++) { const k = clamp((this.flowers || 0) - i, 0, 1), x = Math.round(X + (i - 2) * 15), y = Math.round(Y + 16 + Math.abs(i - 2) * 3); if (k > 0) chBlossom(L, x, y, 1 + k * 5, i, true); else { L.row(x - 1, y - 1, 3, PK('#5c0c24')); L.row(x - 1, y, 3, PK('#a81c3c')); } }
      L.end();
    }
  }
}
// the same choices as the other bosses
for (const f of ['go', 'once', 'target', 'lookAgain', 'choose']) Chiyo.prototype[f] = Ashfang.prototype[f];

// Her shadow getting up out of the floor, and its bow.
// Her sword part way out of her sleeve: d 0 (only the hilt in her hand, at the cuff) to 1 (all but out), the way
// chDraw takes it; more: anything else in the pose.
function chDrawn(d, more = {}) {
  const K = [[0, { hL: { f: 13.5, s: -3.6, u: -5 }, hR: { f: 14, s: 0.4, u: -5.2 }, hilt: 0.5, twist: -0.12 }], [0.5, { hL: { f: 11.5, s: -12, u: -4 }, hR: { f: 12, s: 17, u: -2.4 }, hilt: 1, twist: 0.1 }], [1, { hL: { f: 8, s: -21, u: -4.5 }, hR: { f: 8, s: 25.5, u: 0 }, hilt: 1, twist: 0.2 }]];
  const i = d < 0.5 ? 0 : 1, q = clamp((d - K[i][0]) / 0.5, 0, 1), A = K[i][1], B = K[i + 1][1], mix = (u, v) => ({ f: lerp(u.f, v.f, q), s: lerp(u.s, v.s, q), u: lerp(u.u, v.u, q) });
  return { ...CH_REST, k: 1.8, pull: 1, bf: 1, ry: -1.55, rp: 0.05, past: 0, hL: mix(A.hL, B.hL), hR: mix(A.hR, B.hR), hilt: lerp(A.hilt, B.hilt, q), twist: lerp(A.twist, B.twist, q), head: -0.08, crouch: 2.4, shrug: 0.6, ...more };
}
// Her Arise: click: seconds past 2.85 until the sword is home (a willing one rises and lets the blade out first).
const CH_RISE = { click: c => (c && c.willing ? 2.0 : 1.5) };

function chShadeRise(up, bow = 0) {
  return { ...CH_REST, k: 1.6, crouch: lerp(24, 0.3, up) + bow * 2.4, lean: lerp(0.62, 0.03, up) + bow * 0.34, head: lerp(-0.5, 0.06, up) - bow * 0.2, hR: { f: 12, s: lerp(14, 18, up) * (1 - bow * 0.7), u: lerp(-15, -11.5, up) - bow * 2 }, hL: { f: 12, s: lerp(-14, -3.5, up), u: lerp(-16, -12.5, up) - bow * 2 } };
}

// Where a moment of the long change comes in the short one.
const CH_SOON = t => { const A = [[0, 0], [0.7, 0.6], [6.35, 1.0], [7.5, 1.5], [8.72, 2.05], [9.95, 2.65], [10.45, 2.85], [16.4, 8.8]]; let i = 1; while (i < A.length - 1 && A[i][0] < t) i++; const [[a, x], [b, y]] = [A[i - 1], A[i]]; return x + (t - a) / (b - a) * (y - x); };
// When each scene makes a sound.
const CH_CUES = {
  arrive: [[0.2, 'chWind'], [2.2, 'chLand'], [3.0, 'chWhirl'], [4.2, 'chBell', 0], [6.3, 'chLaugh']],
  arrive2: [[0.4, 'chWhirl'], [1.3, 'chBell', 0]],
  change: [[0.2, 'chWind'], [2.2, 'chHush'], [4.4, 'chBell', 1], [5.5, 'chHeart'], [6.2, 'chHeart'], [7.4, 'chSnap', 0], [8.7, 'chSnap', 0], [9.3, 'chHeart'], [9.95, 'chGale'], [10.0, 'chBell', 2], [11.95, 'chCut', 1], [12.1, 'chSlam']],
  turn3: [[0.4, 'chHush'], [1.9, 'chLaugh'], [2.3, 'chGale'], [2.35, 'chBell', 0]],
  ending: [[0.3, 'chWind'], [1.2, 'chHush'], [4.4, 'chBell', 1], [5.2, 'chDraw'], [8.02, 'chBloom'], [8.1, 'chBell', 3], [10.6, 'chLand'], [11.4, 'chWind']],
};

BOSSES.chiyo = {
  name: 'Chiyo', title: 'A THOUSAND AGES', bar: 'CHIYO', size: 66,
  tones: ['#ff8fb4', '#fff0f4', '#2a0818', '#ffc4d4'],
  act2: ['#ff8c8c', '#e0344e'],
  xp: 1300, will: 10, par: [280, 370],
  trick: run => ['Nipped in the bud', Math.min((run.nipped || 0) * 4, 10)],
  earned: run => ({ cNopot: run.potions === 0, cFast: run.time < 285, cParts: (run.parts || 0) >= 2, cNohit: run.hits === 0, cSlow: (run.slowed || 0) >= 1 }),
  record: s => ({ clears: (s.bosses.chiyo || {}).clears || 0, best: (s.bosses.chiyo || {}).best || null }),
  won(s, time) { const r = this.record(s); s.bosses.chiyo = { clears: r.clears + 1, best: r.best === null || time < r.best ? time : r.best }; },
  place(room) {
    ChGarden.plant(room);
    return new Chiyo(PIT.cx, PIT.cy - 400);
  },
  rise() { Sfx.play('chBell', 2); },
  lab: ['first', 'firstU', 'unfinished', 'eddy', 'sleeves', 'smile', 'ribbons', 'pinwheel', 'clearings', 'dance', 'elseF', 'elseS', 'bough', 'garland', 'bare', 'grove', 'led', 'twice', 'ages', 'weep', 'redrib'],
  labAct(b, a) { b.labForm(a); },
  labCheck: ['LAST DANCE', b => { if (b.act === 1) b.labForm(2); b.queue = []; if (b.state === 'idle') b.waltz(); }],
};

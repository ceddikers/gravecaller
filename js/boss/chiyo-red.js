'use strict';
// Red Chiyo: Chiyo in the Red Unswept Garden (world/red.js). What she gains is written only in
// docs/plan/SPOILERS-red-gates.md. Everything here runs only when b.red is set, so a normal fight is exactly as it was.
// Loaded after chiyo.js.
//
// The Red ways of her moves play her own movements with new places to hit and new buds to leave; her new Red moves
// have movements of their own (below). The buds open as the sword clicks home, like every bloom of hers (chiyo.js).

const CHI_RED = { swap: 0.6, lamp: [255, 60, 80] };
const chRedFan = (p, a, n, gap, len, w) => [...Array(n)].map((_, i) => Shape.lane(p.x, p.y, a + (i - (n - 1) / 2) * gap, len, w));
const chRedCross = (q, a, len, w) => [0, Math.PI / 2].map(o => Shape.lane(q.x - Math.cos(a + o) * len / 2, q.y - Math.sin(a + o) * len / 2, a + o, len, w));


// ---------------------------------------------------------------- her Red movements (the user: Red moves "can be new
// moves with new animations")
// Crossing Petals: drawn, one cut flat across from her right, then straight up over her head and down through where
// you stood: a cross. The point stays in the floor a moment, where the buds start. two: once her kimono has slipped
const chRedCrossCut = two => {
  const R0 = two ? CH_REST2 : CH_REST, home = two ? chHome2 : chHome;
  return {
    name: 'Crossing Petals', phase: two ? 2 : 1, sword: 'home', hide: true, dur: 3.05 + CH_HOME, wide: true, planted: 22, back: 16, gleam: [1.0, 1.4],
    ev: [...chDrawEv(0.1), [1.26, T => { T.slash({ r: 200, w: 34, a0: 1.6, a1: -1.6 }); T.burst(18, 120, 240, 20); }], [1.62, T => T.puff(10, 120)],
      [1.9, T => { T.slash({ r: 170, w: 30, a0: -0.12, a1: 0.12, tilt: 1.45, z: 10, sweep: 0.06 }); T.burst(26, 60, 260, 30); Cam.shake(9, 0.25); }], ...chHomeEv(3.05)],
    keys: [
      { t: 0, p: { ...R0, turn: 0 }, mood: two ? 'fierce' : 'calm' },
      ...chDraw(0.1),
      // wound back to her right, low
      { t: 0.95, p: { hR: { f: 0, s: 26, u: 0 }, hL: { f: 12, s: -12, u: -4 }, ry: 2.6, rp: 0.2, twist: 0.9, hyaw: 0.2, crouch: 6, lean: 0.06, turn: -0.3, shrug: 0.6, stand: [[-9, 6], [8, -5]] }, mood: 'fierce' },
      { t: 1.18, p: { hR: { f: -2, s: 27, u: 1 }, twist: 0.96, crouch: 6.6, shrug: 1 } },
      // flat across, right to left
      { t: 1.24, p: { f: 6, hR: { f: 24, s: 10, u: -1 }, hL: { f: -6, s: -23, u: -3 }, ry: -0.2, rp: 0, twist: -0.3, hyaw: -0.2, crouch: 7, lean: 0.2, shrug: 0, hurry: 1, stand: [[-6, 6], [24, -5]] }, mood: 'shout' },
      { t: 1.32, p: { f: 12, hR: { f: 12, s: -16, u: -6 }, ry: -2, twist: -0.86, turn: 0.45 } },
      // up over her head, both hands
      { t: 1.58, p: { f: 12, hR: { f: 6, s: 4, u: 22 }, hL: { f: 6, s: -4, u: 18 }, ry: 0, rp: 1.6, twist: 0, hyaw: 0, crouch: 2, lean: -0.1, turn: 0, head: 0.2, shrug: 1.4 }, mood: 'fierce' },
      { t: 1.8, p: { f: 10, hR: { f: 4, s: 4, u: 24 }, hL: { f: 4, s: -3, u: 21 }, rp: 1.85, lean: -0.16, shrug: 1.7 } },
      // and straight down, the point into the floor in front of her
      { t: 1.88, p: { f: 18, hR: { f: 22, s: 4, u: 4 }, hL: { f: 20, s: -2, u: 2 }, rp: 0.3, lean: 0.3, crouch: 7, head: 0.1, shrug: 0 }, mood: 'shout' },
      { t: 1.96, p: { f: 22, hR: { f: 22, s: 3, u: -11 }, hL: { f: 20, s: -2, u: -12 }, rp: -1.2, lean: 0.46, crouch: 11, head: 0.2, stand: [[6, 6], [30, -5]] } },
      { t: 2.45, p: { f: 22, crouch: 10.4, head: 0.16, ink: 0.3 }, mood: 'fierce' },
      ...chBring(2.6, { f: 22, hurry: 0, stand: [[14, 6], [30, -5]] }), ...home(3.05, 22).map(k => ({ ...k, p: { ...k.p, f: 22 } })),
    ],
  };
};
// Hanami: drawn, the sword turned point down in both hands, and driven into the floor where she stands. She stays
// low over it while the buds spread out round where you are.
const CH_RED_PLANT = {
  name: 'Hanami', phase: 2, sword: 'home', hide: true, dur: 3.43 + CH_HOME, wide: true, planted: true,
  ev: [...chDrawEv(0.1), [1.22, T => { T.burst(30, 40, 220, 8); T.puff(12, 160); Cam.shake(11, 0.3); }], [1.6, T => T.burst(10, 30, 90, 8)], [2.2, T => T.burst(10, 30, 90, 8)], ...chHomeEv(3.43)],
  keys: [
    { t: 0, p: { ...CH_REST2 }, mood: 'fierce' },
    ...chDraw(0.1),
    // turned over: point down, high in front of her
    { t: 0.9, p: { hR: { f: 10, s: 4, u: 16 }, hL: { f: 10, s: -3, u: 12 }, ry: 0, rp: -1.4, twist: 0, hyaw: 0, crouch: 1, lean: -0.08, head: 0.18, turn: 0, shrug: 1.2, stand: [[-4, 6], [4, -6]] }, mood: 'calm' },
    { t: 1.12, p: { hR: { f: 10, s: 3, u: 19 }, hL: { f: 10, s: -2, u: 15 }, lean: -0.12, head: 0.24, shrug: 1.5 } },
    // down into the floor
    { t: 1.2, p: { hR: { f: 13, s: 3, u: -9 }, hL: { f: 13, s: -2, u: -6 }, rp: -1.55, crouch: 12, lean: 0.34, head: -0.1, shrug: 0, hurry: 1 }, mood: 'shout' },
    { t: 1.5, p: { hR: { f: 13, s: 3, u: -10 }, hL: { f: 13, s: -2, u: -7 }, crouch: 13, lean: 0.38, head: -0.16, hurry: 0 }, mood: 'fierce' },
    { t: 2.5, p: { crouch: 12.4, head: -0.06, ink: 0.4 } },
    // pulled back out
    { t: 2.78, p: { hR: { f: 12, s: 6, u: 6 }, hL: { f: 10, s: -8, u: -4 }, rp: 0.4, crouch: 5, lean: 0.12, head: 0 } },
    ...chBring(2.98), ...chHome2(3.43),
  ],
};
// Ages Turned: drawn, held up high in both hands until it trembles, then brought down in one cut that runs the length
// of the garden through her
const CH_RED_FALL = {
  name: 'Ages Turned', phase: 2, sword: 'home', hide: true, dur: 3.7 + CH_HOME, wide: true, planted: true, gleam: [1.0, 2.2],
  ev: [...chDrawEv(0.1), [1.3, T => T.puff(8, 90)], [1.9, T => T.puff(8, 90)], [2.36, T => { T.slash({ r: 260, w: 44, a0: -0.1, a1: 0.1, tilt: 1.5, z: 8, sweep: 0.05, shake: 16 }); T.burst(40, 80, 360, 40); Cam.shake(18, 0.5); }], ...chHomeEv(3.7)],
  keys: [
    { t: 0, p: { ...CH_REST2 }, mood: 'fierce' },
    ...chDraw(0.1),
    { t: 1.0, p: { hR: { f: 6, s: 6, u: 22 }, hL: { f: 6, s: -4, u: 19 }, ry: 0, rp: 1.6, twist: 0, crouch: 0.6, lean: -0.1, head: 0.26, turn: 0, shrug: 1.5, stand: [[-2, 5.6], [3, -5.6]] }, mood: 'calm' },
    { t: 1.8, p: { hR: { f: 3, s: 6, u: 23.6 }, hL: { f: 3, s: -4, u: 20.6 }, rp: 1.85, lean: -0.18, head: 0.3, shrug: 1.8, ink: 0.6 } },
    { t: 2.24, p: { f: -4, hR: { f: 1, s: 6, u: 24 }, hL: { f: 1, s: -4, u: 21 }, rp: 1.95, lean: -0.22, shrug: 2, ink: 1 }, mood: 'shout' },
    { t: 2.32, p: { f: 6, hR: { f: 22, s: 5, u: 8 }, hL: { f: 20, s: -2, u: 6 }, rp: 0.3, lean: 0.24, crouch: 5, shrug: 0, hurry: 1 } },
    { t: 2.4, p: { f: 12, hR: { f: 24, s: 5, u: -12 }, hL: { f: 22, s: -2, u: -12 }, rp: -0.5, lean: 0.44, crouch: 11, head: 0.14, stand: [[-6, 6], [22, -5]] } },
    { t: 3.0, p: { f: 12, crouch: 10, ink: 0.3, hurry: 0 }, mood: 'fierce' },
    ...chBring(3.25, { f: 12 }), ...chHome2(3.7, 12).map(k => ({ ...k, p: { ...k.p, f: 12 } })),
  ],
};

// [id, the movement it plays (a name of hers, or her own Red one), what it does]
const CHI_RED_MOVES = {
  // ---- act 1: her own moves, the Red way (from act 1 on, what she cuts is left in bud)
  rFirst: ['first', {
    ...CHM.first,
    hits: [CHM.first.hits[0], { bloom: true, g: 1, w: 2.25, at: b => { const p = b.body.point(0, 0); return Shape.cone(p.x, p.y, b.body.dir, chDeg(170), 300); } }],
    grow: [[2.25, b => b.marks[1].shape]],
  }],
  rEddy: ['eddy', {
    ...CHM.eddy,
    hits: [CHM.eddy.hits[0], { bloom: true, g: 1, w: 2.12, lock: 0.4, at: b => chPath(b.marks.length ? b.marks[0].shape[0].pts : b.curl(), 150) }],
    grow: [[1.88, b => b.marks[1].shape]],
  }],
  // the three turns leave a bud round her and a ring further out: between them is safe
  rSleeves: ['sleeves', {
    ...CHM.sleeves,
    hits: [...CHM.sleeves.hits, { bloom: true, g: 1, w: 3.3, at: b => { const p = b.body.point(0, 0); return [Shape.circle(p.x, p.y, 120), Shape.band(p.x, p.y, 0, TAU, 280, 410)]; } }],
    grow: [[3.3, b => b.marks[3].shape]],
  }],
  // the stab, and two more lanes either side of it
  rSmile: ['smile', {
    ...CHM.smile,
    hits: [CHM.smile.hits[0], { bloom: true, g: 1, w: 1.45, lock: 1.36, at: b => { const s = b.marks[0] && b.marks[0].shape && b.marks[0].shape[0]; return s ? chRedFan(s, s.ang, 3, 0.55, 460, 80) : null; } }],
    grow: [[1.45, b => b.marks[1].shape || []]],
  }],
  // a new one: the cut, then a cross of buds laid on where you stood as it fell. The corners between are safe
  // a new one: a cut across, then one straight down through where you stood: a cross of buds laid on that spot (where
  // you stood as the second cut fell). The corners between are safe
  rPetal: [chRedCrossCut(false), {
    far: 200, aim: [[0, 1.0, 3.4], [1.4, 1.75, 3]], home: chHomeAt(3.05),
    hits: [
      { t: 1.24, to: 1.32, w: 0.95, blow: 'cut', at: b => { const p = b.body.point(0, 0); return Shape.cone(p.x, p.y, b.body.dir, chDeg(180), 215); } },
      { t: 1.92, w: 1.58, lock: 1.75, blow: 'hard', at: b => { const p = b.body.point(0, 0); return Shape.lane(p.x, p.y, b.body.dir, 280, 80); } },
      { bloom: true, g: 1, w: 2.0, lock: 2.0, at: b => (b.redAt ? chRedCross(b.redAt, b.body.dir, 640, 90) : null) },
    ],
    grow: [[2.0, b => b.marks[2].shape || []]],
    at: [[1.2, () => Sfx.play('chCut')], [1.86, () => Sfx.play('chCut', 1)], [1.95, b => { const q = b.target(); b.redAt = { x: q.x, y: q.y }; Sfx.play('chSlam'); }]],
  }],

  // ---- act 2 on
  // Crescent Bough: what she cuts, and a ring far out round her. Behind her, close in, is safe
  rBough: ['bough', {
    ...CHM.bough,
    hits: [CHM.bough.hits[0], { bloom: true, g: 1, w: 2.5, at: b => { const p = b.body.point(20, 0); return [Shape.cone(p.x, p.y, b.body.dir, chDeg(170), 260), Shape.band(p.x, p.y, 0, TAU, 340, 480)]; } }],
    grow: [[2.08, b => b.marks[1].shape]],
  }],
  // the grove, with a ring of buds round each tree too
  rGrove: ['grove', {
    ...CHM.grove,
    hits: [CHM.grove.hits[0], { bloom: true, g: 2, w: 2.75, live: true, at: b => b.trees.filter(q => q.live).flatMap(q => [Shape.circle(q.x, q.y, 135), Shape.band(q.x, q.y, 0, TAU, 215, 290)]) }],
    grow: [[2.6, b => b.trees.filter(q => q.live).map(q => Shape.band(q.x, q.y, 0, TAU, 215, 290))]],
  }],
  // a new one: a bud on where you are and a wide ring round it, laid as she sows. Stand between them, or well out
  rHanami: [CH_RED_PLANT, {
    far: 340, aim: [[0, 1.05, 4]], home: chHomeAt(3.43),
    hits: [{ t: 1.2, w: 0.9, blow: 'stab', at: b => { const p = b.body.point(13, 0); return Shape.circle(p.x, p.y, 80); } }, { bloom: true, g: 1, w: 1.4, lock: 1.3, at: b => (b.redAt ? [Shape.circle(b.redAt.x, b.redAt.y, 95), Shape.band(b.redAt.x, b.redAt.y, 0, TAU, 200, 330)] : null) }],
    grow: [[1.4, b => b.marks[1].shape || []]],
    at: [[1.18, b => { const q = b.target(); b.redAt = { x: q.x, y: q.y }; }], [1.2, () => Sfx.play('chSlam')], [2.47, () => { Sfx.play('chGrow'); Cam.shake(6, 0.3); }]],
  }],

  // ---- act 3
  // Ages Falling, turned inside out: where the blade fell opens, and so do the far sides. Beside its line is safe
  rFall: [CH_RED_FALL, {
    far: 400, room: 180, aim: [[0, 2.2, 2.4]], home: chHomeAt(3.7),
    hits: [
      { t: 2.36, w: 1.0, lock: 2.2, blow: 'ages', at: b => b.across(0, 200) },
      { bloom: true, g: 1, w: 2.6, lock: 2.2, at: b => [b.across(0, 200), b.across(430, 230), b.across(-430, 230)] },
    ],
    grow: [[2.5, b => b.marks[1].shape]],
    at: [[2.2, () => Sfx.play('chGiant')], [2.36, () => { Sfx.play('chSlam'); Sfx.play('chCut', 1); }]],
  }],
  rPetal3: [chRedCrossCut(true), null],
};
CHI_RED_MOVES.rPetal3[1] = { ...CHI_RED_MOVES.rPetal[1] };

for (const [id, [from, M]] of Object.entries(CHI_RED_MOVES)) {
  CH_ACTS[id] = typeof from === 'string' ? { ...CH_ACTS[from], hide: true } : from;
  M.hits = M.hits.map(h => ({ ...h }));
  if (M.home !== undefined && M.end === undefined) M.end = M.home + 1.2;
  if (M.home !== undefined) M.link = M.home + 0.6;
  for (const h of M.hits) if (h.bloom) { h.t = M.home + CH_OPEN + (h.late || 0); h.to = h.t + 0.12; h.blow = 'bloom'; }
  M.at = [...(M.at || [])].sort((a, b) => a[0] - b[0]);
  CHM[id] = M;
  if (typeof from !== 'string' || CH_SNIP.with.includes(from)) CH_SNIP.with.push(id);
}
// her own moves, played the Red way more often than not, and sets of the new ones
const CHI_RED_WAY = [{ first: 'rFirst', eddy: 'rEddy', sleeves: 'rSleeves', smile: 'rSmile' }, { bough: 'rBough', grove: 'rGrove' }, { bough: 'rBough' }];
const CHI_RED_SETS = [
  [['rPetal', 'eddy'], ['rSmile', 'rPetal'], ['rSleeves', 'rFirst']],
  [['rHanami', 'bough'], ['rGrove', 'rBough'], ['rHanami', 'bare']],
  [['rFall'], ['rHanami', 'firstR'], ['eddyR', 'rFall'], ['rPetal3', 'bare']],
];
const chRedActs = CH_FIGHT.acts.map((A, i) => ({ ...A, sets: [...A.sets, ...CHI_RED_SETS[i]] }));

{
  const CP = Chiyo.prototype, get = k => Object.getOwnPropertyDescriptor(CP, k).get;
  const might = get('dmgMult'), name = get('barName'), next0 = CP.nextSet, light0 = CP.light, blow0 = CP.blow;
  Object.defineProperty(CP, 'dmgMult', { get() { return might.call(this) * (this.red ? RED.bossDmg : 1); }, configurable: true });
  Object.defineProperty(CP, 'barName', { get() { return !this.red ? name.call(this) : this.act === 1 ? 'RED CHIYO, FALLING' : 'RED CHIYO, BLOOMING'; }, configurable: true });
  CP.nextSet = function () {
    if (!this.red) return next0.call(this);
    this.queue = nextSetOf(this, chRedActs[this.act - 1], 4).map(m => { const r = CHI_RED_WAY[this.act - 1][m]; return r && Math.random() < CHI_RED.swap ? r : m; });
  };
  CP.light = function () { const o = light0.call(this); if (this.red && o.col) o.col = o.col.map((v, i) => Math.round(lerp(v, CHI_RED.lamp[i], 0.5))); return o; };
  // caught by a bloom in the Red garden: the feat is gone
  CP.blow = function (t, D, opts) {
    const r = blow0.call(this, t, D, opts);
    if (this.red && r === 'hit' && t === G.player && D === CH_BLOWS.bloom && G.run) G.run.chBloomed = true;
    return r;
  };
}
// a Red Gate's Chiyo: more health, harder blows, her own moves
{
  const B = BOSSES.chiyo, place0 = B.place;
  B.place = function (room) {
    const b = place0.call(this, room);
    if (isRed()) { b.red = true; b.maxHp = b.hp = Math.round(CH_FIGHT.hp * RED.bossHp); }
    return b;
  };
  let lab = B.lab;
  Object.defineProperty(B, 'lab', { get: () => (isRed() ? [...lab, ...Object.keys(CHI_RED_MOVES)] : lab), set: v => { lab = v; }, configurable: true });
}
Object.assign(RANGES.chiyo, { rFall: ':16', rHanami: ':10' });
RED_BOSSES.push('chiyo');
RED_FEATS.push({ id: 'rChiyo', boss: 'chiyo', name: 'Out of Season', title: 'The Unbloomed', desc: 'Beat Red Chiyo without once being caught when her buds open' });
RED_EARNED.chiyo = run => !run.chBloomed;

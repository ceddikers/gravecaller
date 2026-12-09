'use strict';
// Vael, the Oathless (the second gate's boss): how he fights. How he looks is in boss/vael-model.js.
//
// The question the fight asks: "do you read him, or does he read you?" Every cut lights one of the
// broken swords behind him, and how many are lit decides how the chain ends. He guards and answers
// whoever is careless enough to hit the guard, and he learns the finisher you lean on.
//
// Almost everything he does is a list of swings (VAEL.swings). Each is warned of, locks its aim, and
// lands; the one after it shows as an outline. Their poses are in VP, and his shadow uses them too.

const DUSK_STAB = ['#1b1428', '#07040c', '#e8b860', '#fffbe8'];
const DUSK = ['#e8b860', '#07040c', '#1b1428', '#fff0c4'], DUSK_BITS = ['#fffbe8', '#e8b860', '#241810'];

const VAEL = {
  // might: how hard everything he does hits. far: further off than this, he closes in before a chain.
  // reach: how much bigger his blows (and their warnings) are than his first swings gave them (bigger() in
  // framework.js). pace: how much quicker his warnings are, by act (never under 0.45 s for a cut, 1.2 s for a wide one).
  // link: how long he holds the end of a move that has another after it in its set. stagger: how much of a blow fills his bar
  hp: 23000, r: 46, speed: 170, might: 1.7, far: 400, reach: 1.18, pace: [0.97, 0.94, 0.9], link: [0.42, 0.36, 0.3], stagger: 0.8,
  // tell: the warning (next: when it follows another swing). lock: how long before it lands its aim
  // stops. step: how far it carries him, over rush seconds. turn: how far it can turn from the swing
  // before. pip: lights a sword. rec: the opening after it, if it is the last. shove, down: as for takeHit.
  // shapes(v, x, y, a, from): what it hits, from where he will be. hit: what else happens.
  swings: {
    right: { look: 'right', tell: 0.65, next: 0.85, lock: 0.26, step: 110, rush: 0.16, turn: 1, dmg: 17, pip: 1, rec: 0.7, shapes: (v, x, y, a) => [Shape.cone(x, y, a, 2.5, 215)] },
    left: { look: 'left', tell: 0.65, next: 0.85, lock: 0.26, step: 100, rush: 0.16, turn: 1, dmg: 17, pip: 1, rec: 0.7, shapes: (v, x, y, a) => [Shape.cone(x, y, a, 2.5, 215)] },
    thrust: { look: 'thrust', tell: 0.7, next: 0.9, lock: 0.28, step: 130, rush: 0.12, turn: 0.9, dmg: 20, pip: 1, rec: 0.8, shapes: (v, x, y, a) => [Shape.lane(x, y, a, 250, 84)] },
    over: { look: 'over', tell: 0.7, next: 0.9, lock: 0.3, step: 90, rush: 0.14, turn: 1, dmg: 22, pip: 1, rec: 0.9, shapes: (v, x, y, a) => [Shape.circle(x + Math.cos(a) * 130, y + Math.sin(a) * 130, 100)] },
    // the same cut, held: he hangs there, shaking, long after it should have come down, then goes still
    late: { look: 'over', tell: 1.45, next: 1.5, lock: 0.3, step: 120, rush: 0.14, turn: 1.4, dmg: 25, pip: 1, rec: 0.9, shove: 500, shapes: (v, x, y, a) => [Shape.circle(x + Math.cos(a) * 130, y + Math.sin(a) * 130, 100)] },
    crossed: { look: 'crossed', tell: 0.7, next: 0.9, lock: 0.3, step: 90, rush: 0.14, turn: 1, dmg: 22, pip: 1, rec: 0.9, shapes: (v, x, y, a) => [-0.5, 0.5].map(o => Shape.lane(x - Math.cos(a + o) * 60, y - Math.sin(a + o) * 60, a + o, 330, 74)) },
    // how a chain ends: one to five swords lit
    rise: { look: 'rise', tell: 0.9, next: 0.9, lock: 0.3, step: 120, rush: 0.16, turn: 1.2, dmg: 24, rec: 1.1, shove: 500, shapes: (v, x, y, a) => [Shape.cone(x, y, a, 1.15, 270)] },
    reap: { look: 'reap', tell: 1.2, next: 1.2, lock: 0.4, step: 0, rush: 0.1, spin: true, dmg: 26, rec: 1.2, shove: 500, shapes: (v, x, y) => [Shape.circle(x, y, 255)] },
    fall: { look: 'fall', tell: 1.35, next: 1.35, lock: 0.62, leap: 210, rush: 0.52, dmg: 28, rec: 1.3, down: true, shove: 520, shapes: (v, x, y) => [Shape.circle(x, y, 150)] },
    eclipse: { look: 'fall', tell: 2, next: 2, lock: 0.62, leap: 260, rush: 0.56, dmg: 30, rec: 1.4, down: true, shove: 520, shapes: (v, x, y) => [Shape.circle(x, y, 185)] },
    cross: { look: 'plant', tell: 1.2, next: 1.2, lock: 0.5, still: true, dmg: 24, rec: 1.6, swords: true, shapes: (v, x, y, a) => [0, 1, 2, 3].map(i => v.spoke(x, y, a + i * Math.PI / 2, 88)) },
    cross2: { look: 'plant', tell: 1.2, next: 1.2, lock: 0.5, still: true, dmg: 24, rec: 1.7, swords: true, shapes: (v, x, y, a) => [0, 1, 2, 3].map(i => v.spoke(x, y, a + (i + 0.5) * Math.PI / 2, 88)) },
    // the rest
    answer: { look: 'right', tell: 0.55, next: 0.55, lock: 0.2, step: 120, rush: 0.14, dmg: 24, rec: 0.6, shapes: (v, x, y, a) => [Shape.cone(x, y, a, 1.9, 235)] },
    fan: { look: 'plant', tell: 1.35, next: 0.95, lock: 0.6, still: true, turn: 0.6, dmg: 20, rec: 0.9, swords: true, shapes: (v, x, y, a) => [-2, -1, 0, 1, 2].map(i => v.spoke(x, y, a + i * 0.46, 72)) },
    gaps: { look: 'plant', tell: 1.2, next: 0.95, lock: 0.6, still: true, turn: 0, dmg: 20, rec: 1.1, swords: true, shapes: (v, x, y, a) => [-1.5, -0.5, 0.5, 1.5].map(i => v.spoke(x, y, a + i * 0.46, 72)) },
    wave: { look: 'left', tell: 1.25, next: 0.95, lock: 0.45, dmg: 22, rec: 0.8, shapes: () => [], warn: (v, x, y, a) => [v.spoke(x, y, a, 190)], waves: [0] },
    waveX: { look: 'crossed', tell: 1.4, next: 1, lock: 0.5, dmg: 22, rec: 1, shapes: () => [], warn: (v, x, y, a) => [-1, 1].map(s => { const q = v.slant(x, y, a, s); return v.spoke(q.x, q.y, q.a, 150, 0); }), waves: [-1, 1] },
    dash: { look: 'draw', tell: 1.25, next: 0.85, lock: 0.34, dash: true, rush: 0.1, dmg: 22, rec: 0.7, shapes: (v, x, y, a, f) => [{ ...Shape.lane(f.x, f.y, a, dist(f, { x, y }) + 60, 108), path: true }] },
    last: { look: 'draw', tell: 1.25, next: 1, lock: 0.34, dash: true, rush: 0.1, dmg: 30, rec: 1.2, blue: true, shove: 500, shapes: (v, x, y, a, f) => [{ ...Shape.lane(f.x, f.y, a, dist(f, { x, y }) + 60, 108), path: true }] },
    erupt: { look: 'erupt', tell: 1.25, next: 1.25, lock: 1.2, still: true, dmg: 26, rec: 0.9, under: true, down: true, shove: 520, shapes: (v, x, y) => [Shape.circle(x, y, 140)] },
    // out of his chain to their flank, as the hunter can: it hits nothing, and keeps the swords that are lit
    slip: { look: 'slip', tell: 0.44, next: 0.44, lock: 0.24, slip: 165, rush: 0.2, dmg: 0, rec: 0.3, shapes: () => [], warn: () => [] },
    // two blades: thrown wide, with a gap between them, then shut on it
    shearO: { look: 'shearO', tell: 1, next: 0.95, lock: 0.34, step: 60, rush: 0.14, turn: 1, dmg: 22, rec: 0.9, shapes: (v, x, y, a) => [-1, 1].map(s => Shape.cone(x, y, a + s * 1.3, 1.62, 255)) },
    shearC: { look: 'shearC', tell: 0.9, next: 0.95, lock: 0.34, step: 130, rush: 0.14, turn: 0.35, dmg: 28, rec: 1.2, shove: 500, shapes: (v, x, y, a) => [Shape.lane(x, y, a, 300, 150)] },
    // at arm's length, one-handed: the other hand points at them, measuring. The blade comes round at the very end
    // of his reach, so the floor close in under him is safe. Visor broken: he misjudges, and the safe middle grows.
    // Gauntlet broken: nothing to steady the turn, so the arc is narrower.
    measure: { look: 'measure', tell: 0.8, next: 0.9, lock: 0.28, step: 70, rush: 0.14, turn: 1.1, dmg: 24, rec: 1, shapes: (v, x, y, a) => [Shape.band(x, y, a, v.parts.gauntlet.broken ? 1.9 : 2.7, v.parts.visor.broken ? 165 : 125, 290)] },
    // Vigil turned down behind his heels, then up over his head and down in front: one cut along a line through him,
    // behind and in front, and nothing to either side. Gauntlet broken: one-handed, it reaches less far both ways.
    gallows: { look: 'gallows', tell: 0.95, next: 1, lock: 0.32, step: 80, rush: 0.16, turn: 1, dmg: 27, rec: 1.25, shove: 500, shapes: (v, x, y, a) => { const k = v.parts.gauntlet.broken ? 0.75 : 1; return [Shape.lane(x, y, a, 280 * k, 100), Shape.lane(x, y, a + Math.PI, 220 * k, 100)]; } },
    // New in v0.37.0 (docs/plan/10): four moves about what he is: oaths kept and broken, the planted swords, kneeling.
    // Broken Word: he starts a cut and stops it halfway (wordA: it hits nothing), then cuts from the other side (wordB).
    // The floor never lies: the mark is where the true cut will fall from the first moment, while his body says the other.
    wordA: { look: 'right', tell: 0.62, next: 0.62, lock: 0.2, step: 60, rush: 0.14, turn: 1, dmg: 0, rec: 0.3, feint: true, shapes: () => [], warn: (v, x, y, a) => [Shape.cone(x, y, a + v.wordWay * 0.85, 1.9, 240)] },
    wordB: { look: 'left', tell: 0.5, next: 0.44, lock: 0.2, step: 70, rush: 0.12, turn: 0, dmg: 26, rec: 1, shapes: (v, x, y, a) => [Shape.cone(x, y, a + v.wordWay * 0.85, 1.9, 240)] },
    // Kneel: how he rises from it (the blue one). Its arc and its weight grow with every hit he was given on his knees
    kneelRise: { look: 'rise', tell: 0.85, next: 0.85, lock: 0.3, step: 60, rush: 0.16, turn: 1.2, dmg: 20, rec: 1.2, blue: true, kneel: true, shove: 500, shapes: (v, x, y, a) => [Shape.cone(x, y, a, Math.min(3.6, 0.9 + 0.5 * v.kneelN), 285)] },
    // Borrowed Blade: one of the hall's swords, thrown. It stands where it lands, and later he calls it home (BORROW)
    borrow: { look: 'thrust', tell: 0.85, next: 0.85, lock: 0.3, step: 30, rush: 0.12, turn: 1, dmg: 18, rec: 0.7, borrow: true, shapes: (v, x, y, a) => [Shape.lane(x, y, a, clamp(dist({ x, y }, v.target()) + 70, 220, 640), 76)] },
    clash: { look: 'draw', tell: 1, next: 1, lock: 0.3, dash: true, rush: 0.1, dmg: 26, rec: 0.4, blue: true, shove: 500, shapes: (v, x, y, a, f) => [Shape.lane(f.x, f.y, a, dist(f, { x, y }) + 60, 120)] },
  },
  moves: {
    chain1: ['right', 'rise'], chain2: ['right', 'left', 'reap'], chain3: ['right', 'left', 'thrust', 'fall'],
    chain4: ['right', 'left', 'thrust', 'over', 'eclipse', 'cross'], chain5: ['right', 'left', 'thrust', 'over', 'crossed', 'eclipse', 'cross', 'cross2'],
    draw3: ['dash', 'dash', 'last'], draw4: ['dash', 'dash', 'dash', 'last'], draw5: ['dash', 'dash', 'dash', 'dash', 'last'],
    slip1: ['slip', 'right', 'rise'], slip2: ['right', 'slip', 'left', 'reap'], slip3: ['right', 'slip', 'left', 'slip', 'thrust', 'fall'],
    late1: ['late', 'rise'], late2: ['right', 'late', 'reap'], late3: ['right', 'late', 'left', 'fall'],
    shears: ['shearO', 'shearC'], shears3: ['shearO', 'shearC', 'shearO'],
    fan: ['fan', 'gaps'], fan3: ['fan', 'gaps', 'fan'], wave: ['wave'], waveX: ['waveX'],
    word: ['wordA', 'wordB'], word2: ['right', 'wordA', 'wordB'], borrow: ['borrow'], borrow2: ['borrow', 'borrow'],
    measure: ['measure'], gallows: ['gallows'], measure2: ['right', 'left', 'measure'], gallows2: ['slip', 'gallows'], gallows3: ['right', 'slip', 'gallows'],
  },
  // (Outside the Red Hall not all of these come at once: MOVE_DEAL in framework.js holds some back to later acts, and his
  // four from v0.37.0 until he has been beaten once.)
  acts: [
    { name: 'The Oathless', gate: 0.7, slow: 9, sets: [['chain1'], ['chain2', 'slip1'], ['measure'], ['word'], ['guard', 'chain1'], ['gallows'], ['kneel'], ['borrow'], ['slip2', 'measure'], ['late1', 'wave'], ['chain3', 'gallows2'], ['fan', 'slip1', 'measure'], ['sink', 'gallows2'], ['late2', 'measure'], ['slip1', 'guard'], ['draw3', 'measure2'], ['chain2', 'wave', 'gallows2'], ['late1', 'slip2'], ['gallows3', 'chain1']] },
    { name: 'The Dead Sun', gate: 0.42, slow: 9, sets: [['chain4'], ['circle', 'chain2'], ['borrow2', 'word'], ['volley', 'gallows2'], ['loose', 'chain2', 'measure'], ['sink', 'slip1'], ['kneel', 'gallows2'], ['late3', 'gallows2'], ['draw4', 'measure'], ['guard', 'slip2'], ['loose', 'sink', 'gallows3'], ['slip3', 'measure2'], ['waveX', 'late1'], ['fan', 'chain1', 'gallows2'], ['loose', 'draw3'], ['chain3', 'measure'], ['volley', 'chain1'], ['wave', 'sink', 'measure2'], ['late2', 'guard'], ['gallows3', 'chain2']] },
    { name: 'Nothing Left to Guard', gate: 0, slow: 8, sets: [['chain5'], ['circle', 'word2', 'shears'], ['borrow2', 'kneel'], ['word2', 'gallows2'], ['shears', 'gallows2'], ['loose', 'chain3'], ['draw5', 'measure'], ['volley', 'sink'], ['late3', 'slip1'], ['guard', 'late1', 'measure2'], ['loose', 'shears'], ['shears3', 'gallows2'], ['waveX', 'slip1'], ['fan3', 'late2'], ['slip3', 'sink'], ['loose', 'draw3', 'gallows3'], ['chain4'], ['draw3', 'shears'], ['volley', 'chain3', 'measure']] },
  ],
  gap: [[0.45, 0.8], [0.35, 0.6], [0.3, 0.5]],     // by act
  guard: { up: 0.45, hold: 1.9, more: 0.5, arc: 1.15 },
  under: { sink: 0.5, speed: 430, most: 1.5 },
  // the swords of his halo, let go one after another. most: how many, by act
  volley: { most: [3, 5, 7], light: 0.14, every: 0.46, tell: 1.25, lock: 0.46, speed: 1700, half: 35, dmg: 19, rec: 0.55 },
  // the same swords, sent up to hang round him and fly by themselves while he does something else.
  // call: how long he takes to send them. first: when the first one takes aim, and every: each one after it
  loose: { most: [0, 3, 4], call: 0.95, first: 0.35, every: 1.35, r: 175 },
  vow: { time: 5.5 },
  // Kneel: how long he stays down, and how much of each blow he feels while he does
  kneel: { time: 2.4, down: 0.5, soak: 0.6, most: 5, more: 5 },
  // Borrowed Blade: how long a thrown sword stands before he calls it, the warning of its flight home, and that blow
  borrowed: { wait: 2.6, tell: 1.05, lock: 0.4, w: 70, dmg: 20, most: 3 },
  // Sworn Circle: its size, how long it burns, how wide its edge is and what that does, and how much quicker he is inside
  circle: { tell: 1.2, r: 340, time: 10, edge: 34, tick: 0.5, dmg: 9, pace: 0.88 },
  clashAt: 0.08,
};

// ---------------------------------------------------------------- poses

// both hands on the grip
function grip2(f, s, u, wy, wp, gap = 7) {
  return { hR: { f, s, u }, hL: { f: f - Math.cos(wp) * Math.cos(wy) * gap, s: s - Math.cos(wp) * Math.sin(wy) * gap, u: u - Math.sin(wp) * gap }, wy, wp };
}
// The second sword mirrors the first unless a pose says otherwise.
const V2 = { vy: -0.5, vp: -0.9 };

// G: gathered (after easing from his guard). S: [seconds from landing, pose]. F: how he holds it after.
const VP = {
  // from his right, flat, with the whole of him behind it
  right: {
    G: { crouch: 2, fwd: -4, lean: 0.12, twist: 0.8, side: 0.06, head: 0.02, turn: -0.45, ...grip2(1, 17, 1, 2.3, 0.28), gnd: [[-11, 9], [10, -8]] },
    S: [[-0.075, { crouch: 4, fwd: 4, lean: 0.34, twist: 0.2, turn: -0.1, ...grip2(18, 10, 0, 0.75, 0.04), gnd: [[10, 8], [-10, -9]], k: 5 }],
      [-0.02, { crouch: 5, fwd: 8, lean: 0.42, twist: -0.5, turn: 0.2, ...grip2(17, -3, -4, -0.75, -0.08), gnd: [[13, 8], [-11, -9]], k: 5 }],
      [0.04, { crouch: 5, fwd: 8, lean: 0.38, twist: -0.95, turn: 0.4, side: -0.08, ...grip2(9, -13, -5, -2, -0.08), gnd: [[13, 8], [-11, -9]], k: 3.6 }]],
  },
  // and back again
  left: {
    G: { crouch: 2, fwd: -3, lean: 0.14, twist: -0.85, side: -0.06, turn: 0.45, ...grip2(7, -13, 2, -2.1, 0.26), gnd: [[10, 8], [-11, -9]] },
    S: [[-0.075, { crouch: 4, fwd: 4, lean: 0.32, twist: -0.2, turn: 0.1, ...grip2(18, -3, 0, -0.6, 0.04), gnd: [[-9, 9], [11, -8]], k: 5 }],
      [-0.02, { crouch: 5, fwd: 8, lean: 0.38, twist: 0.5, turn: -0.2, hR: { f: 17, s: 13, u: -2 }, wy: 0.9, wp: -0.05, hL: { f: 3, s: -17, u: -6 }, gnd: [[-11, 9], [14, -8]], k: 5 }],
      [0.04, { crouch: 5, fwd: 7, lean: 0.32, twist: 0.9, turn: -0.4, hR: { f: 5, s: 20, u: 1 }, wy: 2, wp: 0.1, hL: { f: -6, s: -19, u: -2 }, gnd: [[-11, 9], [14, -8]], k: 3.6 }]],
  },
  thrust: {
    G: { crouch: 4, fwd: -7, lean: 0.18, twist: 0.8, turn: -0.5, ...grip2(-3, 13, -1, -0.8, 0.02), gnd: [[-12, 9], [12, -7]] },
    S: [[-0.07, { crouch: 8, fwd: 5, lean: 0.42, twist: 0, turn: 0, ...grip2(16, 8, -3, 0, 0.35), gnd: [[13, 7], [-12, -8]], k: 5.5 }],
      [-0.01, { crouch: 9, fwd: 12, lean: 0.56, twist: -0.6, turn: 0.3, hR: { f: 25, s: 11, u: -1 }, wy: 0.6, wp: 0.48, hL: { f: -9, s: -17, u: -2 }, gnd: [[19, 6], [-15, -8]], k: 5.5 }]],
  },
  // both hands over his head, and down
  over: {
    G: { crouch: 0, fwd: -5, lean: -0.22, twist: 0.2, head: 0.16, ...grip2(0, 5, 21, 0.25, 2.5), gnd: [[-10, 8], [11, -8]] },
    S: [[-0.08, { crouch: 3, fwd: 4, lean: 0.3, ...grip2(15, 4, 16, 0, 1.3), gnd: [[10, 8], [-10, -8]], k: 5 }],
      [-0.02, { crouch: 14, fwd: 8, lean: 0.95, twist: -0.15, ...grip2(19, 2, 0, 0, 0.36), gnd: [[14, 8], [-12, -8]], k: 5.5 }]],
  },
  // two blades, down across each other
  crossed: {
    G: { crouch: 1, fwd: -5, lean: -0.16, head: 0.14, hR: { f: 0, s: 14, u: 17 }, wy: 0.9, wp: 2, hL: { f: 0, s: -14, u: 17 }, vy: -0.9, vp: 2, gnd: [[-10, 9], [10, -9]] },
    S: [[-0.08, { crouch: 5, fwd: 4, lean: 0.36, hR: { f: 17, s: 11, u: 8 }, wy: 0.3, wp: 1, hL: { f: 17, s: -11, u: 8 }, vy: -0.3, vp: 1, gnd: [[12, 8], [-10, -9]], k: 5 }],
      [-0.02, { crouch: 13, fwd: 9, lean: 0.72, hR: { f: 17, s: -6, u: -6 }, wy: -0.9, wp: 0.12, hL: { f: 18, s: 6, u: -4 }, vy: 0.9, vp: 0.12, gnd: [[14, 8], [-11, -9]], k: 5.5 }]],
  },
  // out of a deep crouch, up from the floor behind him
  rise: {
    G: { crouch: 17, fwd: -5, lean: 0.52, twist: 0.9, head: 0.25, turn: -0.5, ...grip2(-4, 15, -9, 2.6, -0.3), gnd: [[-13, 10], [11, -8]] },
    S: [[-0.08, { crouch: 9, fwd: 3, lean: 0.4, twist: 0.25, ...grip2(13, 13, -11, 0.8, -0.3), gnd: [[11, 8], [-10, -9]], k: 5 }],
      [-0.03, { crouch: 2, fwd: 8, lean: 0.1, twist: -0.25, ...grip2(19, 4, 6, 0.15, 0.9), gnd: [[13, 8], [-10, -9]], k: 5.5 }],
      [0.03, { crouch: -2, fwd: 8, lean: -0.22, twist: -0.6, head: 0.2, side: -0.1, ...grip2(4, -5, 22, -0.4, 2), gnd: [[13, 8], [-10, -9]], k: 4 }]],
  },
  // winds right round and lets go: a full circle
  reap: {
    G: { crouch: 7, fwd: -2, lean: 0.26, twist: 1.05, side: 0.1, turn: -0.6, ...grip2(-4, 15, -4, 2.6, 0.02), gnd: [[-10, 12], [10, -10]] },
    S: [[-0.16, { crouch: 8, lean: 0.32, twist: -0.1, side: -0.12, hR: { f: 13, s: 18, u: -5 }, wy: 1, wp: -0.1, hL: { f: -3, s: -19, u: -1 }, gnd: [[-9, 11], [10, -9]], k: 4.5 }],
      [0.2, { crouch: 8, lean: 0.38, twist: -0.8, turn: 0.4, ...grip2(9, -12, -7, -1.9, -0.18), gnd: [[-12, 11], [12, -10]], k: 3 }]],
  },
  // crouches right down, leaps, hangs with the point under him, and drives it into the floor
  fall: {
    G: { crouch: 22, fwd: -3, lean: 0.62, head: 0.35, ...grip2(-1, 13, -8, 2.5, -0.25), gnd: [[-8, 10], [8, -9]] },
    air: [[0, { crouch: 0, lean: 0.1, head: 0.1, ...grip2(9, 7, 16, 0.2, 1.8), legs: [[3, 6, -28], [-11, -7, -30]], k: 3 }],
      [0.3, { lean: -0.16, head: -0.25, hR: { f: 12, s: 3, u: 16 }, hL: { f: 13, s: -3, u: 20 }, wy: 0, wp: -1.5, legs: [[9, 6, -18], [-4, -7, -24]], k: 2.6 }],
      [0.72, { lean: 0.4, head: -0.1, hR: { f: 14, s: 3, u: 6 }, hL: { f: 14, s: -3, u: 10 }, wy: 0, wp: -1.15, legs: [[6, 8, -26], [-13, -8, -23]], k: 3.4 }]],
    S: [[-0.02, { crouch: 23, fwd: 2, lean: 0.62, head: -0.2, hR: { f: 17, s: 3, u: -7 }, hL: { f: 17, s: -3, u: -3 }, wy: 0, wp: -0.95, gnd: [[9, 9], [-10, -9]], k: 6 }]],
  },
  // point down in both hands, and into the floor
  plant: {
    G: { crouch: -1, lean: -0.14, head: -0.12, hR: { f: 15, s: 3, u: 14 }, hL: { f: 14, s: -3, u: 18 }, wy: 0, wp: -1.42, gnd: [[-7, 10], [5, -9]] },
    S: [[-0.05, { crouch: 13, fwd: 2, lean: 0.34, head: -0.1, hR: { f: 17, s: 3, u: -5 }, hL: { f: 16, s: -3, u: -1 }, wy: 0, wp: -1.2, gnd: [[-7, 10], [6, -9]], k: 5.5 }]],
  },
  // the sword home at his hip, his hand on it; then he is past you
  draw: {
    G: { crouch: 17, fwd: -2, lean: 0.56, twist: -0.5, side: -0.08, head: 0.3, turn: 0.35, hR: { f: 11, s: -7, u: -14 }, wy: 0, wp: 0, hL: { f: 4, s: -15, u: -16 }, gnd: [[13, 8], [-13, -9]], vy: 2.6, vp: -0.2 },
    S: [[-0.1, { crouch: 16, fwd: 10, lean: 0.8, twist: 0.1, head: 0.4, hR: { f: 20, s: 8, u: -5 }, wy: 0.4, wp: 0.35, hL: { f: -6, s: -17, u: -4 }, vy: -2.5, vp: 0, gnd: [[20, 7], [-18, -8]], k: 6 }],
      [-0.03, { crouch: 16, fwd: 9, lean: 0.74, twist: 0.65, head: 0.35, turn: -0.4, hR: { f: 5, s: 21, u: 1 }, wy: 1.6, wp: 0.1, hL: { f: -8, s: -18, u: 0 }, vy: -2.2, vp: 0.1, gnd: [[20, 7], [-18, -8]], k: 4 }]],
  },
  // folds at the waist and is dragged off sideways, feet trailing, Vigil left behind
  slip: {
    G: { crouch: 9, fwd: -3, lean: 0.5, twist: 0.5, side: -0.2, head: -0.2, turn: 0.4, hR: { f: -4, s: 17, u: -12 }, wy: 2.4, wp: -0.3, hL: { f: 9, s: -17, u: -10 }, gnd: [[-8, 8], [9, -11]] },
    S: [[-0.2, { crouch: 13, fwd: 4, lean: 0.7, twist: 0.8, side: 0.42, head: 0.35, turn: -0.6, hR: { f: -9, s: 19, u: -8 }, wy: 2.7, wp: -0.15, hL: { f: 15, s: -15, u: -12 }, gnd: [[-13, 12], [13, -15]], k: 5 }],
      [0.0, { crouch: 10, fwd: 2, lean: 0.4, twist: -0.4, side: -0.3, head: 0.1, turn: 0.4, hR: { f: 2, s: 20, u: -9 }, wy: 1.9, wp: -0.3, hL: { f: 2, s: -19, u: -9 }, gnd: [[10, 12], [-11, -12]], k: 3.4 }]],
  },
  // both blades crossed in front of him and the points at his shoulders, then flung wide
  shearO: {
    G: { crouch: 6, fwd: -2, lean: 0.34, head: 0.1, hR: { f: 15, s: -9, u: 5 }, wy: -1.9, wp: 0.75, hL: { f: 17, s: 9, u: 1 }, vy: 1.9, vp: 0.75, gnd: [[-9, 10], [10, -9]] },
    S: [[-0.07, { crouch: 5, fwd: 5, lean: 0.26, hR: { f: 19, s: 8, u: 3 }, wy: -0.2, wp: 0.2, hL: { f: 19, s: -8, u: 2 }, vy: 0.2, vp: 0.2, gnd: [[10, 9], [-9, -10]], k: 5.5 }],
      [-0.01, { crouch: 7, fwd: 8, lean: -0.04, head: 0.35, hR: { f: 5, s: 24, u: 1 }, wy: 1.6, wp: 0.06, hL: { f: 5, s: -24, u: 1 }, vy: -1.6, vp: 0.06, gnd: [[14, 10], [-12, -11]], k: 5.5 }]],
  },
  // arms right back, chest out; then the two of them meet
  shearC: {
    G: { crouch: 3, fwd: -6, lean: -0.16, head: 0.2, hR: { f: -9, s: 21, u: 4 }, wy: 1.5, wp: 0.12, hL: { f: -9, s: -21, u: 4 }, vy: -1.5, vp: 0.12, gnd: [[-12, 10], [11, -10]] },
    S: [[-0.07, { crouch: 7, fwd: 6, lean: 0.36, hR: { f: 18, s: 15, u: 1 }, wy: 0.5, wp: 0.1, hL: { f: 18, s: -15, u: 1 }, vy: -0.5, vp: 0.1, gnd: [[13, 8], [-11, -9]], k: 5.5 }],
      [-0.01, { crouch: 12, fwd: 12, lean: 0.74, head: 0.3, hR: { f: 25, s: 1, u: -1 }, wy: -0.1, wp: 0.3, hL: { f: 25, s: -1, u: 1 }, vy: 0.1, vp: 0.3, gnd: [[19, 7], [-15, -9]], k: 5.5 }]],
  },
  // side on, like a fencer: Vigil held back at the end of his right arm, his left hand out, pointing at them.
  // Then the blade comes all the way round at arm's length, and the arm stays out after it.
  measure: {
    G: { crouch: 5, fwd: -3, lean: 0.1, twist: 1.05, side: 0.12, head: 0.12, turn: -0.85, hR: { f: -11, s: 25, u: 7 }, wy: 2.55, wp: 0.1, hL: { f: 23, s: -4, u: 10 }, gnd: [[-14, 11], [15, -8]] },
    S: [[-0.08, { crouch: 6, fwd: 3, lean: 0.18, twist: 0.55, side: 0.06, turn: -0.4, hR: { f: 8, s: 30, u: 6 }, wy: 1.45, wp: 0.06, hL: { f: 15, s: -13, u: 6 }, gnd: [[-12, 11], [17, -8]], k: 5.5 }],
      [-0.02, { crouch: 7, fwd: 7, lean: 0.28, twist: -0.25, turn: 0.1, hR: { f: 25, s: 10, u: 5 }, wy: 0.2, wp: 0.04, hL: { f: -2, s: -19, u: 2 }, gnd: [[-10, 11], [19, -8]], k: 5.5 }],
      [0.05, { crouch: 7, fwd: 7, lean: 0.26, twist: -1.05, turn: 0.45, side: -0.12, hR: { f: 19, s: -12, u: 4 }, wy: -1.35, wp: 0.02, hL: { f: -9, s: -17, u: 0 }, gnd: [[-10, 11], [19, -8]], k: 3.4 }]],
  },
  // Vigil turned point down behind his heels, both hands at his right hip, bent over it. Then up behind him,
  // over his head, and down in front into the floor.
  gallows: {
    G: { crouch: 13, fwd: -4, lean: 0.64, twist: 0.7, side: 0.1, head: 0.05, turn: -0.35, ...grip2(-4, 13, -9, 2.95, -1), gnd: [[-13, 10], [12, -9]] },
    S: [[-0.11, { crouch: 2, fwd: -2, lean: -0.12, twist: 0.35, head: 0.25, turn: -0.15, ...grip2(-3, 9, 19, 3, 1.05), gnd: [[-12, 10], [12, -9]], k: 5 }],
      [-0.05, { crouch: 2, fwd: 2, lean: 0.05, twist: 0.1, head: 0.3, ...grip2(7, 4, 25, 0.1, 1.55), gnd: [[-9, 10], [14, -9]], k: 6 }],
      [0.0, { crouch: 15, fwd: 9, lean: 0.9, twist: -0.1, head: -0.05, ...grip2(20, 3, -1, 0, -0.5), gnd: [[-12, 10], [16, -9]], k: 6 }]],
  },
  // straight up out of the floor behind the point of his sword
  erupt: {
    G: { crouch: 25, lean: 0.4, ...grip2(8, 4, 8, 0, 1.4), gnd: [[-6, 8], [6, -8]] },
    S: [[-0.1, { crouch: -2, lean: -0.1, head: 0.35, hR: { f: 7, s: 5, u: 26 }, hL: { f: -4, s: -19, u: -2 }, wy: 0, wp: 1.6, legs: [[-3, 6, -34], [2, -6, -31]], k: 6 }],
      [0.16, { crouch: 10, lean: 0.4, twist: -0.4, hR: { f: 15, s: 12, u: -8 }, wy: 1, wp: -0.3, hL: { f: -4, s: -18, u: -2 }, gnd: [[10, 10], [-10, -10]], k: 2.6 }]],
  },
};
// He moves like something that only half controls the armour it is in. Left alone he hangs: hunched,
// swaying, arms swinging from the shoulders. Then something jerks him: his head snaps round, a
// shoulder wrenches, he shudders, or he lurches and catches himself. Each fit is a sudden snap and then
// a slow droop, and they come at uneven times. now: the rig's clock, so they carry on through everything.
// Returns kind (0 head, 1 shoulder, 2 lurch, 3 shudder), a (how strong, 0 to 1), dir, id, and whether
// it is snapping right now.
function vaelFit(now) {
  const L = 1.15, n = Math.floor(now / L);
  let f = { kind: -1, a: 0, dir: 1, id: 0, snap: false };
  for (const m of [n - 1, n]) {
    if (hash2(m, 41) > 0.78) continue;
    const t = now - (m + hash2(m, 42) * 0.62) * L, hold = 0.08 + hash2(m, 43) * 0.4, q = t < 0 ? 0 : t < hold ? 1 : Math.exp(-(t - hold) * 4);
    if (q > 0.04) f = { kind: Math.floor(hash2(m, 44) * 4), a: q, dir: hash2(m, 45) < 0.5 ? -1 : 1, id: m, snap: t < 0.1 };
  }
  return f;
}
// Drunken swaying: it never quite repeats.
const vaelSway = now => [Math.sin(now * 1.13) * 0.6 + Math.sin(now * 2.37 + 1) * 0.4, Math.sin(now * 0.87 + 2) * 0.6 + Math.sin(now * 1.91) * 0.4];
// Where a hand ends up when its arm just hangs, however the chest is tipped (its lean and side).
// sw swings it forward and out lifts it away from him.
function hang(lean, side, sd, sw = 0, out = 0.08, len = 25.5) {
  const f = lean + sw, w = side + sd * out, c = Math.cos(w);
  return hnd(len * Math.sin(f) * c, sd * 12.6 + len * Math.sin(w), 1.2 - len * Math.cos(f) * c);
}
// Loose arms trail behind him as he moves, and swing on past him when he stops.
const vaelTrail = R => clamp((R.drag.x * Math.cos(R.ang) + R.drag.y * Math.sin(R.ang)) * 0.45, -0.5, 0.5);
// Adds a fit to a pose (k: how much of it).
function vaelJerk(p, f, now, k = 1) {
  const a = f.a * k, d = f.dir;
  if (f.kind === 0) { p.tilt += d * 0.78 * a; p.turn += d * 0.55 * a; p.head += 0.16 * a; p.side += d * 0.12 * a; } else if (f.kind === 1) { p.twist += d * 0.62 * a; p.side -= d * 0.24 * a; p.lean -= 0.16 * a; p.tilt -= d * 0.35 * a; } else if (f.kind === 2) { p.shift += d * 5 * a; p.side += d * 0.34 * a; p.hips = (p.hips || 0) - d * 0.14 * a; p.lean += 0.2 * a; p.tilt -= d * 0.4 * a; } else if (f.kind === 3) {
    const q = Math.sin(now * 61) * a;
    p.side += q * 0.06; p.twist += Math.sin(now * 47) * 0.1 * a; p.tilt += q * 0.2; p.lean -= 0.2 * a; p.head += 0.3 * a;
  }
  if (f.snap || f.kind === 3 && a > 0.5) p.k = Math.max(p.k, 3.4);
  return p;
}
// At rest: slumped over one leg or the other, never for the same time twice. The point of Vigil holds
// him up. slump: how much further he has folded than usual.
function vaelRest(R, two, slump = 0) {
  const now = R.time, n = Math.floor(now / 2.7 + 0.6 * Math.sin(now * 0.41)), sd = hash2(n, 51) < 0.5 ? -1 : 1, [x, y] = vaelSway(now), f = vaelFit(now), wide = f.kind === 2 && f.a > 0.35 ? f.dir : 0;
  const p = vaelJerk({
    crouch: 0.6 + slump * 3, fwd: -0.6 + y * 1.6, shift: sd * 2.6 + x * 2.6, hips: -sd * 0.16 - x * 0.08, hyaw: sd * 0.16,
    lean: 0.42 + y * 0.12 + slump * 0.34, twist: -sd * 0.14 + Math.sin(now * 0.93) * 0.2, side: sd * 0.1 + x * 0.2,
    head: 0.14 - Math.max(0, Math.sin(now * 0.61)) * 0.34 - slump * 0.5, turn: Math.sin(now * 0.77 + 1) * 0.2, tilt: -x * 0.3 + Math.sin(now * 0.83) * 0.24,
    stand: wide ? (wide > 0 ? [[5, 14], [-3, -5]] : [[-3, 5], [6, -14]]) : sd < 0 ? [[7, 10], [-4, -4]] : [[-4, 4], [8, -10]], hurry: wide ? 1 : 0, k: 0.42,
  }, f, now);
  const sw = vaelTrail(R), jolt = f.kind === 1 ? f.a : 0;
  p.hR = hang(p.lean, p.side, 1, sw - 0.04, 0.12); p.hL = hang(p.lean, p.side, -1, sw + y * 0.14 + jolt * 0.5 * f.dir, 0.06 + Math.max(0, x) * 0.12 + jolt * 0.35);
  [p.wy, p.wp] = tipDown(R, 1.05 + x * 0.08, 60);
  if (two) { p.hL = hang(p.lean, p.side, -1, sw, 0.12); [p.vy, p.vp] = tipDown(R, -1.05 + x * 0.08, 50, true); }
  return p;
}
// Walking: he throws himself off his right leg, and drags the left after it. He falls onto each step
// and heaves himself back up; his head and arms follow late. Vigil scrapes along behind him.
function vaelWalk(R, two) {
  const now = R.time, { leg, over } = R.feet.beat(), late = R.feet.beat(-0.1), [x, y] = vaelSway(now), f = vaelFit(now), fall = Math.max(0, over), drag = Math.max(0, -over);
  const p = vaelJerk({
    crouch: fall * 1.6, fwd: 0.5 + fall * 1.4, shift: over * 3 + x, hips: -over * 0.14, hyaw: -leg * 0.2,
    lean: 0.27 + fall * 0.19 - drag * 0.04 + y * 0.05, twist: 0.1 + leg * 0.3 + x * 0.06, side: over * 0.15 + fall * 0.06 + x * 0.05,
    head: 0.1 - Math.max(0, late.over) * 0.2, turn: -0.06 - leg * 0.1, tilt: -late.over * 0.22 + x * 0.1, k: lerp(0.6, 1.7, R.feet.amp),
  }, f, now, 0.6);
  const sw = vaelTrail(R);
  p.hR = hang(p.lean, p.side, 1, -0.22 - leg * 0.08, 0.14); p.hL = hang(p.lean, p.side, -1, sw * 0.5 + late.leg * 0.52, 0.1 + fall * 0.22);
  [p.wy, p.wp] = tipDown(R, 2.4 + x * 0.12, 60);
  if (two) { p.hL = hang(p.lean, p.side, -1, -0.22 + leg * 0.08, 0.14); [p.vy, p.vp] = tipDown(R, -2.4 + x * 0.12, 50, true); }
  return p;
}

// The pose of a swing: t seconds before (negative) or after it lands, T its whole warning.
function swingPose(look, t, T, air, shake) {
  const P = VP[look], first = air && P.air ? -air : P.S[0][0];
  if (t < first) {
    // gathers fast, then keeps sinking into it, and trembles as it is about to go
    const k = smooth(clamp((t + T) / Math.min(0.5, (T + first) * 0.7), 0, 1)), q = clamp((t + T) / (T + first), 0, 1), tr = q > 0.7 ? Math.sin(shake * 60) * 0.018 : 0;
    return { ...P.G, lean: P.G.lean + tr, twist: (P.G.twist || 0) * (1 + q * 0.1) + tr, crouch: P.G.crouch + q * 1.5, k: 0.75 + k * 0.5 };
  }
  if (air && P.air && t < P.S[0][0]) return keyPose((t + air) / air, P.air);
  return keyPose(t, P.S);
}
// Vael's own swings, over the same key poses. For the first part of a warning he hangs limp; then he is
// wrenched into the wind-up, too far, and twitches there. For the last quarter of a second he is
// perfectly still: that is when it is coming. As it lands he throws all of himself after it.
// off: only the follow-through (a swing that is already over).
const V_STILL = 0.24;
function vaelSwing(look, t, T, air, now, off = false) {
  const P = VP[look], first = air && P.air ? -air : P.S[0][0], G = P.G, d = Math.sign(G.twist || 0) || 1;
  if (!off && t < first) {
    const past = t + T, left = first - t, slack = T > 0.6 ? Math.min(0.26, T * 0.2) : 0, q = past - slack;
    if (q < 0) return { ...G, lean: G.lean + 0.34, side: (G.side || 0) - d * 0.2, tilt: d * 0.5, head: -0.34, hips: d * 0.1, shift: -d * 2, crouch: G.crouch + 1, k: 0.8 };
    // wrenched past where he is going, then back
    const over = Math.exp(-q * 7), busy = clamp((left - V_STILL) / 0.06, 0, 1), n = Math.floor(now / 0.14), jerk = hash2(n, 61) < 0.6 ? (hash2(n, 62) - 0.5) * 2 * busy : 0;
    return {
      ...G, lean: G.lean + 0.09 - over * 0.16 + Math.abs(jerk) * 0.1, twist: (G.twist || 0) * (1 + over * 0.45) + jerk * 0.18, side: (G.side || 0) + d * 0.08 + jerk * 0.15,
      shift: -d * 1.6, hips: d * 0.1, tilt: -d * 0.3 + jerk * 0.75, turn: (G.turn || 0) + jerk * 0.3, crouch: G.crouch + clamp(past / T, 0, 1) * 1.2, k: q < 0.12 || (jerk && busy) ? 3 : 1.3,
    };
  }
  const p = { ...swingPose(look, t, T, air, now) };
  // nothing holds him back: hips, shoulders and head all go with the blade
  const w = t > P.S[0][0] ? Math.sign(p.twist || 0) || -d : 0, go = clamp((t - P.S[0][0]) / 0.1, 0, 1), on = t > 0.04 ? 1 - Math.exp(-(t - 0.04) * 9) : 0;
  p.side = (p.side || 0) + w * (0.1 * go + 0.12 * on); p.tilt = w * (0.2 * go + 0.16 * on); p.shift = w * 2.4 * go; p.hips = w * 0.12 * go;
  if (!P.air || t > 0) { p.lean += 0.05 * go + 0.1 * on; p.fwd = (p.fwd || 0) + 2.5 * on; }
  return p;
}
// After a swing: its weight drags him on, folded right over and reeling. Then his head jerks up at you.
// q: how far through it he is, 0 to 1.
function vaelReel(R, two, q) {
  const up = smooth(clamp((q - 0.5) / 0.3, 0, 1)), p = vaelRest(R, two, 1 - up), s = Math.sin(q * 9) * (1 - q), snap = q > 0.62;
  p.side += s * 0.26; p.shift += s * 3.4; p.tilt = snap ? p.tilt * 0.3 + 0.34 * (1 - clamp((q - 0.62) * 3, 0, 1)) : p.tilt - s * 0.5; p.head = snap ? 0.2 : p.head; p.hurry = 1;
  p.hR = hang(p.lean, p.side, 1, 0.1 - s * 0.3, 0.14); p.hL = hang(p.lean, p.side, -1, 0.1 + s * 0.6, 0.12 + Math.abs(s) * 0.3);
  if (two) p.hL = hang(p.lean, p.side, -1, 0.1, 0.14);
  p.k = snap && q < 0.74 ? 2.6 : 0.95;
  return p;
}

// The arc of black that a swing leaves: e is whose it is.
function swingSlash(e, look, x, y, a, o = {}) {
  // (k: how much further than usual the blade went, for the stabs, which are measured by length)
  const { k = 1, ...rest } = o, base = { x, y, ang: a, z: 92, cols: DUSK, big: true, life: 0.24, sweep: 0.07, w: 58, r: 205, ...rest }, go = q => FX.slash({ ...base, ...q });
  if (look === 'right') go({ a0: 1.35, a1: -1.35, tilt: 0.16 });
  else if (look === 'left') go({ a0: -1.35, a1: 1.35, tilt: -0.14 });
  else if (look === 'thrust') go({ thrust: true, z: base.z * 0.9, w: 22, len: base.len || 265 * k, cols: o.cols || DUSK_STAB });
  else if (look === 'over') go({ a0: 1.9, a1: -0.75, tilt: 1.45, z: base.z * 0.78, r: base.r * 0.96 });
  else if (look === 'crossed') for (const s of [1, -1]) go({ a0: s * 1.5, a1: -s * 1.1, tilt: s * 0.85 });
  else if (look === 'rise') go({ a0: -1, a1: 2.1, tilt: 1.35, z: base.z * 0.78, r: base.r * 1.22, w: 70 });
  else if (look === 'shearO') for (const s of [1, -1]) go({ a0: s * 0.45, a1: s * 2.1, tilt: s * 0.12, r: base.r * 1.16 });
  else if (look === 'shearC') { for (const s of [1, -1]) go({ a0: s * 1.5, a1: s * 0.05, tilt: s * 0.1, r: base.r * 1.1, w: 40 }); go({ thrust: true, z: base.z * 0.9, w: 34, len: 310 * k, cols: o.cols || DUSK_STAB }); }
  // out at the end of his arm, from behind him right round in front
  else if (look === 'measure') go({ a0: 1.65, a1: -1.45, tilt: 0.1, z: base.z * 0.95, r: base.r * 1.42, w: 74, sweep: 0.09, life: 0.26 });
  // up behind him, over his head and down in front: one great wheel
  else if (look === 'gallows') go({ a0: 3.75, a1: -0.7, tilt: 1.5, z: base.z * 0.82, r: base.r * 1.02, w: 66, sweep: 0.11, life: 0.3 });
  else if (look === 'reap') go({ a0: 1.8, a1: 1.8 - TAU * 0.98, tilt: 0.05, r: base.r * 1.16, sweep: 0.2, life: 0.28 });
}

// ---------------------------------------------------------------- what he leaves in the room

// A broken sword standing in the floor, point down. They rise out of it where his lanes strike, and
// the hall is full of them. up: 0 buried, 1 standing; lit: burning.
class OathSword {
  constructor(x, y, o = {}) {
    Object.assign(this, { x, y, z: 0, r: 8, t: 0, up: 0, heat: 0, life: 0, delay: 0, seed: Math.floor(hash2(Math.round(x), Math.round(y)) * 999), keep: false, rise: 0, thing: true }, o);
  }
  update(dt) {
    this.t += dt;
    const q = this.t - this.delay;
    if (!this.keep) {
      this.up = q < 0 ? 0 : q < 0.07 ? q / 0.07 : q < this.life - 0.25 ? 1 : Math.max(0, (this.life - q) / 0.25);
      if (q >= 0 && !this.out) {
        this.out = true;
        FX.bitBurst(this.x, this.y, 10, 4, { speed: 150, up: 300, life: 0.5, cols: ['#8a8494', '#4a4658', '#e8b860'] });
        if (this.seed % 2) FX.dust(this.x, this.y, 2, null, { speed: 100, size: 7 });
      }
      if (q >= this.life) this.gone = true;
    } else { this.z = chase(this.z, this.rise ? this.rise + Math.sin(this.t * 3 + this.seed) * 5 : 0, this.rise ? 2.6 : 9, dt); this.heat = chase(this.heat, this.rise ? 1 : 0, 5, dt); }
  }
  drawGround() {}
  draw(ctx) {
    if (this.up <= 0.02) return;
    const len = 30 + this.seed % 13, lean = ((this.seed >> 3) % 7 - 3) / 3, lit = this.heat > 0.5 ? 1 : 0, h = Math.round(len * this.up);
    const pic = pixPic(`oath${len},${lean.toFixed(1)},${lit},${this.seed % 3}`, 30, len + 3, (dot, w) => oathSwordArt(dot, w, len, lean, lit, this.seed % 3));
    const X = Math.round(scrX(this.x, this.y) * ART_S) - 15, Y = Math.round(scrY(this.x, this.y, this.z) * ART_S) - h;
    const M2 = ctx.getTransform(), k = M2.a / ART_S;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1;
    // only what has come out of the floor; one in the air is whole
    const n = this.z > 2 ? pic.height : h;
    ctx.drawImage(pic, 0, 0, 30, n, M2.e + X * k, M2.f + Y * k, 30 * k, n * k);
    ctx.restore();
    if (lit) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, scrX(this.x, this.y), scrY(this.x, this.y, this.z + 30), 34, '#ffd68a', 0.4 * this.heat); ctx.restore(); }
  }
}
function oathSwordArt(dot, w, len, lean, lit, kind) {
  const P = h => packRGB(...hexRGB(h)), line = P('#06050c'), px = new Map();
  const put = (x, y, c) => px.set(x + y * 100, [x, y, c]);
  const steel = lit ? ['#e8a840', '#ffe9a8', '#fffdf0'] : ['#39404f', '#7c8798', '#c9d3df'], trim = ['#4a4348', '#8c8482', '#cfc5b6'];
  for (let y = 1; y < len + 1; y++) {
    const x = Math.round(w / 2 - lean * (y - len) * 0.16);
    if (y < 8) { for (let i = 0; i < 2; i++) put(x + i, y, P(y < 3 ? trim[2 - i] : i ? '#2a1a1c' : '#5c3e3a')); } else if (y < 10) for (let i = -5; i < 7; i++) put(x + i, y + (Math.abs(i) > 3 ? -1 : 0), P(trim[y === 8 ? 2 : 0]));
    else {
      const wide = kind === 1 ? 3 : 2, nick = kind === 2 && y % 9 === 4 ? 1 : 0;
      for (let i = -wide + 1 + nick; i < wide; i++) put(x + i, y, P(i === -wide + 1 + nick ? steel[2] : i < wide - 1 ? steel[1] : steel[0]));
    }
  }
  for (const [x, y] of [...px.values()]) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!px.has(x + a + (y + b) * 100)) dot(x + a, y + b, line);
  for (const [x, y, c] of px.values()) dot(x, y, c);
}

// A crescent of dark that crosses the hall. It hits what it touches, once.
class DuskWave {
  // from: where its mark starts, ahead of (x, y). Nothing nearer than that is hit.
  constructor(v, x, y, ang, half, from = 0) {
    Object.assign(this, { v, team: v.team, x, y, z: 0, ang, half, from, t: 0, dead: false, speed: 560, hits: new Set(), light: [255, 200, 120] });
    this.end = pitRay(x, y, ang, 10); this.gone = 0;
  }
  update(dt) {
    this.t += dt; this.gone += this.speed * dt;
    this.x += Math.cos(this.ang) * this.speed * dt; this.y += Math.sin(this.ang) * this.speed * dt;
    const c = Math.cos(this.ang), n = Math.sin(this.ang);
    for (const t of hostilesOf(this.team)) {
      if (t.dead || this.hits.has(t) || this.gone < this.from + 26) continue;
      const dx = t.x - this.x, dy = t.y - this.y, along = dx * c + dy * n, side = Math.abs(-dx * n + dy * c);
      if (side < this.half + t.r * 0.5 && Math.abs(along + side * side / this.half * 0.35) < 26 + t.r * 0.5 && t.takeHit(VAEL.swings.wave.dmg * this.v.dmgMult, this.v, { ang: this.ang, down: false })) this.hits.add(t);
    }
    if (Math.random() < dt * 40) { const s = rand(-1, 1) * this.half; FX.flame(this.x - n * s - c * 20, this.y + c * s - n * 20, { h: 20, w: 6, life: 0.4, kind: 'dusk', rise: 10 }); }
    if (this.gone > this.end) { this.dead = true; FX.bitBurst(this.x, this.y, 40, 14, { ang: this.ang + Math.PI, spread: 1.2, speed: 300, up: 260, cols: DUSK_BITS }); Sfx.play('vaelWave', 1); }
  }
  // its floor is marked until it has passed
  drawMark(ctx) {
    // (from a little behind its middle, where its horns trail)
    const left = this.end - this.gone, back = this.half * 0.35 + 26;
    if (left > 20) Shape.draw(ctx, Shape.lane(this.x - Math.cos(this.ang) * back, this.y - Math.sin(this.ang) * back, this.ang, left + back, this.half * 2), 0.02);
  }
  draw(ctx) {
    const L = PixLayer.begin(ctx), c = Math.cos(this.ang), n = Math.sin(this.ang), N = 18, f = Math.floor(this.t * 24);
    const pt = (s, b, u) => { const side = s * this.half, back = s * s * this.half * 0.75 + b; return [scrX(this.x - n * side - c * back, 0) * ART_S, scrY(0, this.y + c * side - n * back, u) * ART_S]; };
    for (const [w, col, jag] of [[62, '#e8b860', 10], [54, '#07040c', 14], [26, '#1b1428', 8], [9, '#fff0c4', 0]]) {
      const out = [], inn = [];
      for (let i = 0; i <= N; i++) { const s = i / N * 2 - 1, th = w * (1 - s * s * 0.9); out.push(pt(s, w > 60 ? -5 : 0, 26)); inn.push(pt(s, th + (i % 2 ? jag * hash2(i, f, 3) : 0), 26)); }
      L.poly([...out, ...inn.reverse()], packRGB(...hexRGB(col)));
    }
    L.end();
  }
}

// One of the swords of his halo. It swings round to point at them, its lane follows, locks, and it goes.
class HaloSword {
  // wait: how long it hangs there first, for one that flies by itself
  constructor(v, i, n, wait = 0) {
    const a = v.ang + Math.PI / 2, s = (i - (n - 1) / 2) * 46, C = VAEL.volley;
    Object.assign(this, { v, team: v.team, i, ox: Math.cos(a) * s - Math.cos(v.ang) * 34, oy: Math.sin(a) * s - Math.sin(v.ang) * 34, up: 168 - Math.abs(s) * 0.34, t: 0, dead: false, flying: false, hits: new Set(), light: [255, 200, 120], r: C.half });
    this.sx = this.x = v.x + this.ox; this.sy = this.y = v.y + this.oy; this.z = this.up; this.went = 0;
    if (wait) {
      // out to its place round where he stands
      const q = v.ang + Math.PI + (i - (n - 1) / 2) * 1.15, to = { x: v.x + Math.cos(q) * VAEL.loose.r, y: v.y + Math.sin(q) * VAEL.loose.r, r: 10 };
      pitClamp(to, 10);
      Object.assign(this, { loose: true, t: -wait, gx: this.x, gy: this.y, hx: to.x, hy: to.y, hung: 0, up: 128, seed: i * 1.7 });
    }
    this.aimAt();
  }
  aimAt() {
    const q = this.v.target();
    this.ang = angTo(this, q);
    this.len = pitRay(this.x, this.y, this.ang, 0);
  }
  lane() { const g = Math.max(0, this.went - 40); return Shape.lane(this.sx + Math.cos(this.ang) * g, this.sy + Math.sin(this.ang) * g, this.ang, Math.max(1, this.len - g), this.r * 2); }
  update(dt) {
    const C = VAEL.volley, v = this.v;
    this.t += dt;
    if (!this.flying) {
      // he has been stopped, so it drops
      if (this.loose ? v.down || v.staged || v.state === 'reel' : v.state !== 'volley' && !(v.state === 'recover' && v.volleyed)) { this.dead = true; G.room.things.push(new OathSword(this.x, this.y, { up: 1, life: 1.1 })); Sfx.play('vaelClang', 1.2); return; }
      if (this.loose && this.t < C.tell - C.lock) {
        this.hung = Math.min(1, this.hung + dt / 0.5);
        const k = smooth(this.hung);
        this.sx = this.x = lerp(this.gx, this.hx, k); this.sy = this.y = lerp(this.gy, this.hy, k);
        this.z = this.up + Math.sin(G.simTime * 2.6 + this.seed) * 7 * k;
        if (Math.random() < dt * 14) FX.flame(this.x, this.y, { z: this.z - 14, h: 14, w: 5, life: 0.3, kind: 'dusk', rise: 8 });
      }
      if (this.t < C.tell - C.lock) this.aimAt(); else if (!this.locked) { this.locked = true; Sfx.play('vaelGlint'); }
      if (this.t < C.tell) return;
      this.flying = true; Sfx.play('vaelSword');
      FX.slash({ x: this.x, y: this.y, ang: this.ang, z: 60, thrust: true, w: 16, len: 240, sweep: 0.05, life: 0.2, cols: DUSK_STAB });
    }
    const was = this.went, c = Math.cos(this.ang), n = Math.sin(this.ang);
    this.went = Math.min(this.len, this.went + C.speed * dt);
    this.x = this.sx + c * this.went; this.y = this.sy + n * this.went;
    this.z = lerp(this.up, 26, clamp(this.went / 130, 0, 1));
    const seg = Shape.lane(this.sx + c * was, this.sy + n * was, this.ang, this.went - was, this.r * 2);
    for (const t of hostilesOf(this.team)) if (!t.dead && !this.hits.has(t) && Shape.hits(seg, t) && t.takeHit(C.dmg * v.dmgMult, v, { ang: this.ang, down: false })) this.hits.add(t);
    if (Math.random() < dt * 90) FX.flame(this.x, this.y, { z: this.z - 10, h: 18, w: 6, life: 0.3, kind: 'dusk', rise: 8 });
    if (this.went < this.len) return;
    this.dead = true;
    G.room.things.push(new OathSword(this.x - c * 12, this.y - n * 12, { up: 1, life: 1.4 }));
    FX.bitBurst(this.x, this.y, 30, 10, { ang: this.ang + Math.PI, spread: 1.2, speed: 260, up: 220, cols: DUSK_BITS }); Sfx.play('thud', 1.2);
  }
  drawMark(ctx) { if (this.t >= 0) Shape.draw(ctx, this.lane(), this.flying ? 1 : clamp(this.t / VAEL.volley.tell, 0, 1)); }
  draw(ctx) {
    // a broken blade, burning, seen from wherever it points
    const L = PixLayer.begin(ctx), c = Math.cos(this.ang), n = Math.sin(this.ang), out = this.flying || this.loose ? 1 : smooth(clamp(this.t / 0.3, 0, 1)), len = 62 * out, dip = this.flying ? 0.04 : 0.42;
    const at = (f, s) => [scrX(this.x + c * f - n * s, 0) * ART_S, scrY(0, this.y + n * f + c * s, this.z - f * dip) * ART_S];
    for (const [g, col] of [[2.6, '#07040c'], [0.6, '#e8a840']]) L.poly([at(-12 - g, -5 - g), at(len * 0.8, -6 - g), at(len + g, 2), at(len * 0.72, 6 + g), at(-12 - g, 5 + g)], packRGB(...hexRGB(col)));
    L.poly([at(-8, -2), at(len * 0.8, -2.5), at(len * 0.9, 1.5), at(-8, 2)], packRGB(...hexRGB('#fff6d0')));
    for (const [g, col] of [[2.4, '#07040c'], [0, '#b88a4a']]) L.poly([at(-16 - g, -15 - g), at(-11 + g, -15 - g), at(-11 + g, 15 + g), at(-16 - g, 15 + g)], packRGB(...hexRGB(col)));
    L.poly([at(-30, -3), at(-16, -3), at(-16, 3), at(-30, 3)], packRGB(...hexRGB('#2a1a1c')));
    L.end();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, scrX(this.x, this.y), scrY(this.x, this.y, this.z), this.locked && !this.flying ? 34 : 28, '#ffb050', this.locked ? 0.34 : 0.24); ctx.restore();
  }
}

// ---------------------------------------------------------------- Vael

// His Arise (see ariseStep): seconds on his clock past 2.85. stand: up out of the fight. up: getting up. walk: to the
// hunter. speed: walking. howl: the oath (the word lands).
const VAEL_RISE = { stand: 0.35, up: 0.4, walk: 1.2, speed: 140, get howl() { return SURGE.top + this.stand + this.up + this.walk + 0.55; } };
// Where he kneels to the hunter: a sword's length in front of him, on the way from where he fell.
function offerSpot(p, H) {
  const d = Math.max(1, dist(p, H)), q = { x: p.x + (H.x - p.x) / d * 130, y: p.y + (H.y - p.y) / d * 130 - 6, r: 40 };
  keepInRoom(q); return q;
}

class Vael {
  constructor(x, y) {
    this.isBoss = true; this.team = 'foe'; this.type = 'vael'; this.name = 'VAEL, THE OATHLESS';
    this.x = x; this.y = y; this.z = 0; this.r = VAEL.r;
    this.maxHp = this.hp = VAEL.hp;
    this.ang = Math.PI / 2; this.aim = this.ang; this.lookAng = null;
    this.state = 'intro'; this.t = 0; this.did = {};
    this.act = 1; this.setIdx = 0; this.queue = []; this.loops = 0; this.enrage = 0; this.gapT = 1;
    this.stagger = 0; this.flash = 0; this.stutter = 0; this.downT = 0; this.hurtT = 0; this.hitS = 0; this.hitF = 0; this.hurtG = 0;
    this.parts = bossParts({ visor: 1450, gauntlet: 1150, halo: 1150 });
    this.plan = []; this.si = 0; this.S = null; this.T = 1; this.shapes = []; this.warn = []; this.was = null; this.wasT = 9;
    this.pips = 0; this.flare = 0; this.halo = 0; this.hot = 0; this.dark = 0; this.fallN = 0; this.two = false; this.depth = 0; this.hidden = false; this.sheath = false; this.plant = null;
    this.runes = 0; this.learnt = null; this.guards = 0; this.spinT = 0;
    this.check = null; this.clash = null; this.clashed = false;
    this.tgt = null; this.dead = false; this.log = [];
    this.rig = KITS.vael.rig(x, y, this.ang);
    this.rig.onStep = (ft, sp) => { if (this.hidden) return; Sfx.play('vaelStep'); FX.dust(ft.x, ft.y, 1, null, { speed: 50, size: 7, life: 0.35 }); };
    this.lx = x; this.ly = y;
    if (isRed()) VaelRed.init(this);   // (the Red Hall: boss/vael-red.js)
  }

  get down() { return ['down', 'dying', 'corpse'].includes(this.state); }
  get head() { const J = this.rig.J; return J ? { x: J.head.x, y: J.head.y } : { x: this.x, y: this.y }; }
  get dmgMult() { return VAEL.might * VaelRed.might(this) * (1 + this.enrage * 0.1); }
  get staged() { return ['intro', 'turn', 'turn3', 'vowGo', 'vow', 'clashGo', 'dying', 'corpse'].includes(this.state); }
  light() { return { col: this.red ? VaelRed.light() : [255, 196, 110], a: (this.hidden ? 0.05 : 0.5 + this.pips * 0.1 + this.hot * 0.15) * (1 - this.dark), r: 300 }; }
  spoke(x, y, a, w, from = 70) { const sx = x + Math.cos(a) * from, sy = y + Math.sin(a) * from; return { ...Shape.lane(sx, sy, a, pitRay(sx, sy, a, 0), w), wall: true }; }
  // His blows, grown by his reach. A lane that runs to the wall, or along the way he dashes, only gets wider.
  // The last stand's draws are as they were.
  big(list, S) {
    const out = bigger(list, S === VAEL.swings.clash ? 1 : VAEL.reach);
    return out.map((q, i) => (q && (q.wall || q.path) ? { ...q, len: list[i].len } : q));
  }
  // How long a swing's warning is in this act: quicker, but never under 0.45 s for a cut or 1.2 s for a wide one.
  // (Not his sidestep, the cut he holds too long, the one out of the floor or the last stand.)
  tell(T, S) {
    const W = VAEL.swings;
    if (S === W.slip || S === W.late || S === W.erupt || S === W.clash) return T;
    const C = this.circle, q = this.target(), inside = C && q && Math.hypot(q.x - C.x, q.y - C.y) < C.r ? VAEL.circle.pace : 1;
    return Math.max(Math.min(T, T >= 1.2 ? 1.2 : 0.45), T * VAEL.pace[this.act - 1] * inside);
  }
  // from one side of him, across in front
  slant(x, y, a, s) { return { x: x - Math.sin(a) * s * 125, y: y + Math.cos(a) * s * 125, a: a - s * 0.42 }; }

  // ------------------------------------------------------------ choreography

  nextSet() {
    this.queue = nextSetOf(this, (this.red ? VAEL_RED.acts : VAEL.acts)[this.act - 1], 4);   // (Red: sets of its own)
  }

  startMove(m) {
    this.choose();
    this.log.push({ m, t: G.run.time });
    if (this.log.length > 10) this.log.shift();
    // without his halo he can light only three swords
    if (this.parts.halo.broken && (m === 'chain4' || m === 'chain5')) m = 'chain3';
    if (m === 'kneel') { this.kneelN = 0; this.go('kneel'); Sfx.play('vaelArmour'); return; }
    if (m === 'circle') { if (this.circle) { this.startPlan(this.closing(this.red ? VaelRed.move(this, 'rChain1') : VAEL.moves.chain1)); return; } this.go('circleGo'); this.ringAt = null; Sfx.play('vaelSheathe'); return; }
    if (m.startsWith('borrow') && G.projectiles.filter(q => q.borrowed && !q.dead).length >= VAEL.borrowed.most) m = 'word';
    if (m === 'loose') {
      this.go('loose'); this.shots = Math.min(VAEL.loose.most[this.act - 1], 7 - this.fallN); this.pips = 0; this.was = null; Sfx.play('vaelCall');
      return;
    }
    if (m === 'volley') { this.go('volley'); this.shots = Math.min(VAEL.volley.most[this.act - 1], 7 - this.fallN); this.shot = 0; this.pips = 0; Sfx.play('vaelCall'); } else if (m === 'guard') { this.go('guard'); this.caught = false; Sfx.play('vaelGuard'); } else if (m === 'sink') { this.go('sink'); Sfx.play('vaelSink'); } else this.startPlan(this.closing(this.red ? VaelRed.move(this, m) : VAEL.moves[m]));
  }

  // There is no sitting out of reach: he is beside them before the first cut.
  closing(list) {
    const S = VAEL.swings[list[0]];
    return S.pip && dist(this, this.target()) > VAEL.far ? ['slip', ...list] : list;
  }
  startPlan(list) {
    this.wordWay = Math.random() < 0.5 ? -1 : 1;
    this.plan = list; this.pips = 0; this.was = null; this.wasT = 9;
    this.sheath = VAEL.swings[list[0]].look === 'draw';
    if (this.sheath) Sfx.play('vaelSheathe');
    this.swing(0);
  }
  swing(i) {
    const S = this.S = VAEL.swings[this.plan[i]];
    this.si = i; this.T = this.tell(i ? S.next : S.tell, S); this.locked = false; this.base = this.aim;
    this.go('swing');
    this.lookAgain();
    if (S.blue) Sfx.play('counterTell');
    if (S.look === 'draw' && i) { this.sheath = true; Sfx.play('vaelSheathe'); }
    this.from = { x: this.x, y: this.y };
    if (S.slip) this.slipWay = Math.random() < 0.5 ? -1 : 1;
    this.aimSwing();
  }
  // where the swing will take him, and what it will hit from there
  aimSwing() {
    const S = this.S, q = this.target();
    if (S.turn !== 0 || !this.si) {
      const a = angTo(this, q);
      this.aim = this.si && S.turn ? this.base + clamp(angDiff(this.base, a), -S.turn, S.turn) : a;
    }
    this.from = { x: this.x, y: this.y, r: this.r };
    this.to = this.landing(S, this.from, this.aim, q);
    this.shapes = this.big(S.shapes(this, this.to.x, this.to.y, this.aim, this.from), S);
    this.warn = S.warn ? this.big(S.warn(this, this.to.x, this.to.y, this.aim), S) : this.shapes;
  }
  landing(S, f, a, q) {
    const to = { x: f.x, y: f.y, r: this.r };
    if (S.slip) {
      // round to one side of them, near enough for the next cut. Near the wall, whichever side there is room on.
      const spot = w => { const b = angTo(q, f) + w * 1.5, s = { x: q.x + Math.cos(b) * S.slip, y: q.y + Math.sin(b) * S.slip, r: this.r }; return { s, out: pitClamp(s, 6) }; }, one = spot(this.slipWay || 1), two = spot(-(this.slipWay || 1));
      const best = one.out && !two.out ? two.s : one.s;
      to.x = best.x; to.y = best.y;
    } else if (S.leap) { to.x = q.x; to.y = q.y; } else {
      const d = dist(f, q), go = S.dash ? Math.min(Math.max(d + 240, 430), pitRay(f.x, f.y, a, this.r + 8)) : S.step ? clamp(d - this.r - 70, 0, S.step) : 0;
      to.x += Math.cos(a) * go; to.y += Math.sin(a) * go;
    }
    pitClamp(to, 6);
    return to;
  }

  land() {
    const S = this.S, { x, y } = this.to, a = this.aim;
    this.x = x; this.y = y; this.z = 0;
    this.was = S; this.wasT = 0;
    if (S.slip && this.red) VaelRed.slipped(this);   // (Red: he answers what he stepped out of)
    if (S.under) this.surface();
    if (S.shapes.length) this.hitAll(this.shapes, (S.dmg + (S.kneel ? VAEL.kneel.more * Math.min(this.kneelN, VAEL.kneel.most) : 0)) * this.dmgMult, { ang: a, counterable: !!S.blue, shove: S.shove, down: S.down });
    if (S.borrow) this.plantBorrowed(this.shapes[0]);
    this.landFx(S, x, y, a);
    if (S.red) VaelRed.landed(this, S);   // (Red-only swings: what else they leave)
    if (S.pip) { this.pips++; this.flare = 1; Sfx.play('oathLit', this.pips); } else if (!S.swords && !S.slip) this.pips = 0;
    if (this.clash) { this.nextBeat(); return; }
    if (this.state !== 'swing') return;      // something stopped him as it landed
    if (this.si + 1 < this.plan.length) this.swing(this.si + 1);
    // (straight on into the next move of the set, when there is one: every blow of this one has landed)
    else { this.pips = 0; this.sheath = false; this.recoverT = this.queue.length && !this.clash ? Math.min(S.rec, VAEL.link[this.act - 1]) : S.rec; this.go('recover'); }
  }
  // Borrowed Blade: the thrown sword stands at the end of its lane. After a while it is called home: its way back to him
  // is marked (it follows him until the last moment), and it flies through whatever is between.
  plantBorrowed(L) {
    const B = VAEL.borrowed, v = this, x = L.x + Math.cos(L.ang) * (L.len - 30), y = L.y + Math.sin(L.ang) * (L.len - 30);
    const sw = new OathSword(x, y, { life: B.wait + B.tell + 0.3 });
    FX.slash({ x: L.x, y: L.y, ang: L.ang, z: 70, thrust: true, w: 18, len: L.len, sweep: 0.06, life: 0.26, cols: DUSK_STAB });
    FX.crack(x, y, 46); FX.dust(x, y, 8, null, { speed: 200, size: 9 }); Sfx.play('swordsRise');
    const way = q => { const a = angTo(q, q.to), d = Math.max(60, dist(q, q.to) + 40); return Shape.lane(q.x, q.y, a, d, B.w); };
    G.projectiles.push(new Stray(this, x, y, {
      borrowed: true, wait: B.wait + B.tell, stay: 0.1, team: 'foe', to: { x: this.x, y: this.y },
      alive() { sw.update(STEP); if (this.t < this.wait - B.lock) this.to = { x: v.x, y: v.y }; return true; },
      mark: (g, q) => { if (q.t >= B.wait) Shape.draw(g, way(q), clamp((q.t - B.wait) / B.tell, 0, 1)); },
      paint: g => sw.draw(g),
      land: q => {
        const L2 = way(q);
        for (const t of hostilesOf('foe')) if (!t.dead && Shape.hits(L2, t)) t.takeHit(B.dmg * v.dmgMult, { x: q.x, y: q.y, r: 1, isBoss: true, onPerfectDodged: o => v.onPerfectDodged(o) }, { ang: L2.ang, down: false });
        FX.slash({ x: q.x, y: q.y, ang: L2.ang, z: 70, thrust: true, w: 20, len: L2.len, sweep: 0.07, life: 0.28, cols: DUSK_STAB });
        FX.bitBurst(q.x, q.y, 10, 10, { speed: 200, up: 260, cols: DUSK_BITS }); Sfx.play('vaelDash'); Sfx.play('oathLit', 2);
        v.flare = 1;
      },
    }));
  }
  // Sworn Circle: the ring's edge burns whoever stands on it, and it ends when its time is up or he is brought down
  circleStep(dt) {
    const C = this.circle, K = VAEL.circle;
    C.t += dt;
    if (C.t >= K.time || this.down || this.dead || this.hp <= 0) { this.circle = null; Sfx.play('oathLit', 1); return; }
    if (Math.random() < dt * 46) { const a = rand(TAU); FX.flame(C.x + Math.cos(a) * C.r, C.y + Math.sin(a) * C.r, { h: rand(22, 48), w: 8, life: rand(0.35, 0.6), kind: 'dusk' }); }
    C.tick -= dt;
    if (C.tick > 0) return;
    C.tick = K.tick;
    for (const t of hostilesOf('foe')) { const d = Math.hypot(t.x - C.x, t.y - C.y); if (!t.dead && Math.abs(d - C.r) < K.edge + t.r) t.takeHit(K.dmg * this.dmgMult * (t === G.player ? 1 : 0.5), { x: C.x + (t.x - C.x) / (d || 1) * C.r, y: C.y + (t.y - C.y) / (d || 1) * C.r, r: 1, isBoss: true }, { ang: angTo(C, t), down: false }); }
  }
  hitAll(shapes, dmg, opts) {
    for (const t of hostilesOf('foe')) if (!t.dead && shapes.some(s => Shape.hits(s, t))) t.takeHit(dmg, this, opts);
  }

  landFx(S, x, y, a) {
    // (Broken Word: the cut he stops. Nothing but the scrape of his heel and the sword checked in the air)
    if (S.feint) { FX.dust(x, y, 6, a, { speed: 160, size: 9 }); Sfx.play('vaelArmour'); return; }
    const c = Math.cos(a), n = Math.sin(a), bits = (d, k) => FX.bitBurst(x + c * d, y + n * d, 60, k, { ang: a, spread: 1, speed: 420, up: 220, cols: DUSK_BITS });
    if (S.slip) {
      for (let i = 0; i < 8; i++) FX.flame(lerp(this.from.x, x, i / 8) + rand(-16, 16), lerp(this.from.y, y, i / 8) + rand(-10, 10), { h: rand(20, 46), w: 8, life: rand(0.3, 0.55), kind: 'dusk' });
      FX.dust(x, y, 8, angTo(this.from, { x, y }), { speed: 220, size: 9 });
      Sfx.play('vaelArmour');
    } else if (S.waves) {
      for (const s of S.waves) { const q = this.slant(x, y, a, s); G.projectiles.push(new DuskWave(this, q.x, q.y, q.a, (s ? 75 : 95) * VAEL.reach, s ? 0 : 70)); }
      swingSlash(this, S.look, x, y, a); Sfx.play('vaelWave', 0); Cam.shake(8, 0.25);
    } else if (S.swords) {
      for (const s of this.shapes) for (let d = 90; d < s.len - 10; d += 62) G.room.things.push(new OathSword(s.x + Math.cos(s.ang) * d, s.y + Math.sin(s.ang) * d, { delay: d / 5200, life: 0.75 }));
      Sfx.play('swordsRise'); Sfx.play('thud', 2); Cam.shake(13, 0.35); FX.crack(x + c * 40, y + n * 40, 80);
      FX.dust(x, y, 12, null, { speed: 240, size: 11 });
    } else if (S.look === 'fall') {
      const r = this.shapes[0].r;
      FX.ring(x, y, 30, r * 1.15, '#ffd68a', 0.45, 12); FX.crack(x, y, r * 0.85); FX.dust(x, y, 20, null, { speed: 320, size: 13, life: 0.8, up: 130 });
      for (let i = 0; i < 16; i++) { const q = i / 16 * TAU; FX.flame(x + Math.cos(q) * r * 0.8, y + Math.sin(q) * r * 0.8, { h: rand(34, 60), w: 9, life: rand(0.35, 0.6), kind: 'dusk' }); }
      FX.bitBurst(x, y, 10, 30, { speed: 520, up: 420, life: 0.8, cols: DUSK_BITS });
      Sfx.play('slam'); Cam.shake(20, 0.45); this.rig.squash(0.8);
    } else if (S.look === 'draw') {
      const d = dist(this.from, this.to), m = { x: (this.from.x + this.to.x) / 2, y: (this.from.y + this.to.y) / 2 };
      FX.slash({ x: this.from.x, y: this.from.y, ang: a, z: 78, thrust: true, w: 26, len: d + 90, sweep: 0.05, life: 0.34, cols: DUSK_STAB });
      FX.cut(m.x, m.y, 66, Math.atan2(n * TILT, c), d * 1.1, 5, { c: '#ffe0a0', dark: '#07040c', life: 0.26 });
      for (let i = 0; i < 9; i++) FX.flame(lerp(this.from.x, this.to.x, i / 9) + rand(-14, 14), lerp(this.from.y, this.to.y, i / 9) + rand(-8, 8), { h: rand(16, 34), w: 7, life: rand(0.3, 0.6), kind: 'dusk' });
      this.sheath = false;
      Sfx.play('vaelDash'); Cam.shake(9, 0.2);
    } else if (S.look === 'erupt') {
      const r = this.shapes[0].r;
      FX.ring(x, y, 20, r * 1.07, '#ffd68a', 0.4, 10); FX.crack(x, y, r * 0.72); FX.dust(x, y, 16, null, { speed: 300, size: 12 });
      for (let i = 0; i < 14; i++) { const q = i / 14 * TAU; FX.flame(x + Math.cos(q) * r * 0.78, y + Math.sin(q) * r * 0.78, { h: rand(50, 90), w: 11, life: rand(0.35, 0.6), kind: 'dusk', rise: 60 }); }
      FX.slash({ x, y, ang: a, z: 40, a0: -0.8, a1: 2.6, tilt: 1.35, r: r * 1.2, w: 60, sweep: 0.08, life: 0.24, big: true, cols: DUSK });
      Sfx.play('vaelErupt'); Cam.shake(17, 0.4);
    } else {
      swingSlash(this, S.look, x, y, a, { r: (S === VAEL.swings.answer ? 225 : 205) * VAEL.reach, k: VAEL.reach });
      bits(120, S.pip ? 12 : 22);
      if (S.look === 'shearO' || S.look === 'shearC') Sfx.play('vaelShear', S.look === 'shearC' ? 1 : 0);
      Sfx.play('vaelCut', S.look === 'over' || S.look === 'rise' || S.look === 'reap' ? 2 : this.si % 2);
      Cam.shake(S.pip ? 6 : 12, 0.22);
      if (S.look === 'over' || S.look === 'crossed') { const p = { x: x + c * 130, y: y + n * 130 }; FX.crack(p.x, p.y, 80 * VAEL.reach); FX.dust(p.x, p.y, 12, null, { speed: 240, size: 10 }); Sfx.play('thud', 1.6); }
      if (S === VAEL.swings.reap) FX.dust(x, y, 18, null, { speed: 360, size: 9 });
      if (S.look === 'measure') {
        // the very end of his reach, cut into the air all the way round
        const b = this.shapes[0], m = (b.r0 + b.r) / 2;
        for (let i = 0; i < 6; i++) { const q = a + (i / 5 - 0.5) * b.span; FX.bitBurst(x + Math.cos(q) * m, y + Math.sin(q) * m, 70, 4, { ang: q - Math.PI / 2, spread: 0.5, speed: 300, up: 160, cols: DUSK_BITS }); }
        Sfx.play('vaelShear', 0);
      }
      if (S.look === 'gallows') {
        // it bites the floor in front, and the floor behind him splits where it came up
        const f = this.shapes[0].len, bk = this.shapes[1].len;
        FX.crack(x + c * f * 0.45, y + n * f * 0.45, 90); FX.crack(x - c * bk * 0.5, y - n * bk * 0.5, 60);
        FX.dust(x + c * f * 0.4, y + n * f * 0.4, 14, a, { speed: 280, size: 11 }); FX.dust(x - c * bk * 0.4, y - n * bk * 0.4, 8, a + Math.PI, { speed: 200, size: 9 });
        for (let i = 0; i < 7; i++) { const d = lerp(-bk, f, i / 6) * 0.9; FX.flame(x + c * d + rand(-12, 12), y + n * d + rand(-8, 8), { h: rand(22, 46), w: 8, life: rand(0.3, 0.5), kind: 'dusk' }); }
        Sfx.play('thud', 1.8); Cam.shake(14, 0.3); this.rig.squash(0.9);
      }
    }
  }

  // At a seam between sets: health gates turn the act; otherwise the next set.
  seam() {
    const A = VAEL.acts[this.act - 1], k = this.hp / this.maxHp;
    if (this.act === 1 && k <= A.gate) { this.go('turn'); return; }
    if (this.act === 2 && k <= A.gate) { this.go('vowGo'); return; }
    if (VaelRed.seam(this)) return;   // (Red: the hunter's own skill, his way)
    this.nextSet();
  }
  // Greed: someone still hitting him as the last move of a set ends can get one more, straight away (greedy() in
  // framework.js): a short chain, the cut at arm's length, or the one along the line through him.
  greed() {
    const turning = this.act < 3 && this.hp / this.maxHp <= VAEL.acts[this.act - 1].gate;
    if (greedy(this, this.red ? VaelRed.greed(this) : this.act === 3 ? ['chain1', 'measure', 'gallows', 'shears'] : ['chain1', 'measure', 'gallows'], turning, '#e8b860')) Sfx.play('vaelParry');
  }
  endMove() {
    this.z = 0; this.pips = 0; this.sheath = false; this.volleyed = false;
    this.gapT = this.queue.length ? 0.06 : rand(...VAEL.gap[this.act - 1]);
    this.go('idle');
  }

  // ------------------------------------------------------------ update

  update(dt) {
    this.flash -= dt; this.hurtT -= dt; this.flare = Math.max(0, this.flare - dt * 3); this.hurtG = Math.max(0, this.hurtG - dt * 5);
    if (this.state === 'corpse') { this.animate(dt, null); return; }
    if (this.stutter > 0) { this.stutter -= dt; this.animate(dt, null); return; }
    this.t += dt; this.wasT += dt;
    if (!this.down) this.stagger = Math.max(0, this.stagger - 2.5 * dt);
    let face = null, rate = 6;
    if (this.circle) this.circleStep(dt);
    if (this.red) VaelRed.step(this, dt);

    switch (this.state) {
      case 'intro': this.updateIntro(dt); break;

      case 'idle': {
        // walks you down with the point of Vigil dragging behind him
        this.lookAgain();
        const q = this.target(), d = dist(this, q);
        face = angTo(this, q); rate = 4;
        if (d > 190) {
          // thrown forward off one leg, slowed as he drags the other: the same speed on the whole
          const fe = this.rig.feet, v = VAEL.speed * (fe.on ? (1 + 0.45 * Math.cos(TAU * (fe.phase - fe.g.duty * 0.75))) / 0.88 : 1), now = this.rig.time;
          const a = face + (Math.sin(now * 1.37) * 0.24 + Math.sin(now * 0.59 + 1) * 0.16) * clamp((d - 190) / 160, 0, 1);
          this.x += Math.cos(a) * v * dt; this.y += Math.sin(a) * v * dt;
        }
        this.gapT -= dt;
        if (this.gapT <= 0) {
          if (!this.queue.length) { this.seam(); if (this.state !== 'idle') break; }
          this.startMove(this.queue.shift());
        }
        break;
      }

      case 'swing': {
        const S = this.S, T = this.T, rush = S.rush || 0.1;
        if (!this.locked) {
          this.lookAgain();
          this.aimSwing();
          if (this.t >= T - S.lock) { this.locked = true; if (!S.under && !S.slip) this.glint(S.blue); }
        }
        face = this.aim; rate = 11;
        const k = clamp((this.t - T + rush) / rush, 0, 1);
        if (k > 0 && (S.step || S.leap || S.dash || S.slip)) {
          if (this.once('off')) {
            if (S.slip) { Sfx.play('vaelSlip'); FX.dust(this.x, this.y, 8, angTo(this.to, this), { speed: 260, size: 9 }); }
            if (S.leap) { Sfx.play('vaelLeap'); FX.dust(this.x, this.y, 14, null, { speed: 260, size: 12 }); this.rig.squash(1.12); }
            if (S.dash) FX.dust(this.x, this.y, 10, this.aim + Math.PI, { speed: 320, size: 10 });
          }
          const e = S.leap || S.slip ? smooth(k) : easeIn(k);
          this.x = lerp(this.from.x, this.to.x, e); this.y = lerp(this.from.y, this.to.y, e);
          if (S.leap) this.z = Math.sin(Math.PI * Math.pow(k, 0.85)) * S.leap;
        }
        if (S.spin && this.t >= T - 0.16 && this.once('spin')) this.spinT = 0.36;
        if (S.slip && this.red) VaelRed.slipping(this);
        if (S.blue && Math.random() < dt * 30) FX.bit(this.x + rand(-30, 30), this.y + rand(-20, 20), { z: rand(20, 130), vz: 120, cols: ['#ffffff', '#6ab8ff', '#1c4fa0'] });
        if (this.t >= T) this.land();
        break;
      }

      case 'recover':
        if (this.t > this.recoverT) { this.greed(); this.endMove(); }
        break;

      case 'kneel': {
        // down on one knee with the point in the floor, as he was found. He counts what he is given
        const K = VAEL.kneel;
        face = angTo(this, this.target()); rate = 1.6;
        if (this.t >= K.time) { this.aim = angTo(this, this.target()); this.startPlan(VaelRed.then(this, ['kneelRise'])); }
        break;
      }
      case 'circleGo': {
        // the point of Vigil drawn round on the floor: the ring is marked, then it lights
        const K = VAEL.circle, q = this.target();
        if (!this.ringAt || this.t < K.tell - 0.5) this.ringAt = { x: (this.x + q.x) / 2, y: (this.y + q.y) / 2, r: 10 };
        pitClamp(this.ringAt, K.r - 40);
        face = angTo(this, q) + Math.sin(this.t * 5.2) * 1.2; rate = 9;
        if (this.t >= K.tell) {
          this.circle = { x: this.ringAt.x, y: this.ringAt.y, r: K.r, t: 0, tick: K.tick };
          for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; FX.flame(this.circle.x + Math.cos(a) * K.r, this.circle.y + Math.sin(a) * K.r, { h: rand(40, 70), w: 10, life: rand(0.4, 0.7), kind: 'dusk' }); }
          FX.ring(this.circle.x, this.circle.y, 40, K.r, '#ffd68a', 0.5, 10); Sfx.play('swordsRise'); Sfx.play('oathLit', 4); Cam.shake(10, 0.3);
          this.recoverT = 0.35; this.go('recover');
        }
        break;
      }

      case 'guard': {
        // the flat of the blade, held out. He turns to whoever he is fighting, but slowly.
        const C = VAEL.guard, hold = (C.hold + this.guards * C.more) * (this.parts.gauntlet.broken ? 0.55 : 1);
        face = angTo(this, this.target()); rate = 2.6;
        if (this.caught && this.t > C.up) { this.aim = angTo(this, G.player); this.tgt = null; this.startPlan(VaelRed.then(this, ['answer'])); break; }
        if (this.t > C.up + hold) { this.recoverT = 0.5; this.go('recover'); }
        break;
      }

      case 'volley': {
        // the swords light one by one, then leave him one by one
        const C = VAEL.volley, n = this.shots, start = 0.35 + n * C.light;
        face = angTo(this, this.target()); rate = 2.4;
        if (this.t < start) { const on = clamp(Math.floor((this.t - 0.2) / C.light) + 1, 0, n); if (on > this.pips) { this.pips = on; this.flare = 1; Sfx.play('oathLit', on); } }
        else if (this.shot < n && this.t >= start + this.shot * C.every) {
          G.projectiles.push(new HaloSword(this, this.shot % 2 ? n - 1 - (this.shot >> 1) : this.shot >> 1, n));
          this.shot++; this.pips = n - this.shot; this.flare = 0.6;
        }
        if (this.t > start + (n - 1) * C.every + 0.5) { this.pips = 0; this.was = null; this.volleyed = true; this.recoverT = C.rec + 0.3; this.go('recover'); }
        break;
      }

      case 'loose': {
        // the swords light together, and one sweep of his hand sends them all up
        const C = VAEL.loose, n = this.shots, off = C.call * 0.62;
        face = angTo(this, this.target()); rate = 3;
        if (this.t < off) { const on = clamp(Math.floor(this.t / (off / (n + 1))), 0, n); if (on > this.pips) { this.pips = on; this.flare = 1; Sfx.play('oathLit', on); } }
        else if (this.once('sent')) {
          for (let i = 0; i < n; i++) G.projectiles.push(new HaloSword(this, i, n, C.first + i * C.every));
          this.pips = 0; this.flare = 1; Sfx.play('vaelSword'); Cam.shake(6, 0.2);
        }
        if (this.t > C.call) this.endMove();
        break;
      }

      // (for longer when his guard is broken than when a part is)
      case 'reel':
        if (this.jarred) jarBack(this, dt, 44);
        if (this.t > (this.jarred ? PARTS.jar : 1.5)) { const was = this.jarred; this.jarred = false; if (was) jarDone(this); else this.endMove(); }
        break;

      case 'sink':
        this.depth = smooth(clamp(this.t / VAEL.under.sink, 0, 1));
        if (Math.random() < dt * 40) { const q = rand(TAU); FX.flame(this.x + Math.cos(q) * 60, this.y + Math.sin(q) * 60, { h: rand(20, 40), w: 8, life: 0.4, kind: 'dusk' }); }
        if (this.t >= VAEL.under.sink) { this.hidden = true; this.go('under'); }
        break;
      case 'under': {
        this.lookAgain();
        const q = this.target(), d = dist(this, q), a = angTo(this, q), v = VAEL.under.speed * Math.min(1, this.t * 4);
        if (d > 12) { const go = Math.min(d, v * dt); this.x += Math.cos(a) * go; this.y += Math.sin(a) * go; }
        this.ang = a;
        if (Math.random() < dt * 24) FX.flame(this.x + rand(-40, 40), this.y + rand(-24, 24), { h: rand(14, 26), w: 6, life: 0.4, kind: 'dusk' });
        if ((d < 20 && this.t > 0.6) || this.t > VAEL.under.most) { this.aim = this.ang; this.startPlan(VaelRed.then(this, ['erupt'])); }
        break;
      }

      case 'turn': this.updateTurn(dt); face = angTo(this, G.player); break;
      case 'turn3': this.updateTurn3(dt); face = angTo(this, G.player); break;
      case 'vowGo': case 'vow': this.updateVow(dt); face = angTo(this, G.player); rate = 3; break;
      case 'rain': this.updateRain(dt); face = angTo(this, G.player); rate = 3; break;
      case 'clashGo': this.updateClashGo(dt); face = angTo(this, G.player); rate = 9; break;

      case 'down':
        if (this.t > this.downT) {
          this.stagger = 0; this.plant = null;
          if (this.afterDown) { const s = this.afterDown; this.afterDown = null; this.go(s); } else this.endMove();
        }
        break;

      case 'dying': this.updateDying(dt); break;
    }

    if (this.spinT > 0) { this.spinT -= dt; this.ang = this.aim - TAU * smooth(clamp(1 - this.spinT / 0.36, 0, 1)); if (this.spinT <= 0) this.ang = this.aim; } else if (face !== null) this.ang = turnToward(this.ang, face, rate * dt);
    if (!this.staged) pitClamp(this, 2);
    this.animate(dt, G.player);
  }

  // His aim has locked: a line of light runs down Vigil.
  glint(blue) {
    const J = this.rig.J;
    if (!J) return;
    const h = J.aR[2], w = J.w, at = k => ({ x: h.x + w.x * k, y: h.y + w.y * k, u: h.u + w.u * k }), m = at(60), e = at(100);
    const sa = Math.atan2(scrY(e.x, e.y, e.u) - scrY(h.x, h.y, h.u), scrX(e.x, e.y) - scrX(h.x, h.y)), o = blue ? { c: '#6ab8ff', dark: '#0a1030', life: 0.26 } : { c: '#ffd68a', dark: '#07040c', life: 0.24 };
    FX.cut(m.x, m.y, m.u, sa, 130, 3, o); FX.cut(m.x, m.y, m.u, sa + Math.PI / 2, 60, 2.4, o);
    Sfx.play('vaelGlint');
  }

  surface() { this.hidden = false; this.depth = 0; }

  jar() {
    if (this.state === 'rain') return false;
    this.surface();
    this.spinT = 0; this.queue = []; this.plan = []; this.pips = 0; this.sheath = false; this.volleyed = false;
    this.go('reel'); this.jarred = true;
    Sfx.play('vaelStep');
  }
  knockDown(sec, kind = 'down') {
    this.surface();
    this.z = 0; this.spinT = 0; this.downT = sec; this.downKind = kind; this.queue = []; this.plan = []; this.pips = 0; this.sheath = false; this.volleyed = false;
    this.go('down');
    Sfx.play('thud', 2.4); Sfx.play('vaelStep');
    FX.dust(this.x, this.y, 16, null, { speed: 220, size: 12, life: 0.9 });
  }

  // ------------------------------------------------------------ being hit

  onPerfectDodged(opts) {
    if (this.clash && !this.clash.beat) { this.clash.beat = true; this.clash.won++; }
    this.addStagger(opts.counterable ? 45 : 15);
  }

  addStagger(v) {
    if (this.down || this.staged || this.hidden || this.clash || this.state === 'rain') return;
    this.stagger += v * VAEL.stagger;
    if (this.stagger >= PARTS.full) {
      this.stagger = PARTS.full;
      G.run.staggers++; G.player.gainAuth(AUTH.stagger);
      Sfx.play('stagger'); feel(5, this);
      FX.ring(this.x, this.y, 30, 240, '#ffe07a', 0.5, 8);
      this.knockDown(4 + holdFast(), 'stagger');
    }
  }

  // Where the blow comes from decides what it can break: the visor from in front, the halo from
  // behind, the left gauntlet from the sides.
  partFor(src) {
    const rel = Math.abs(angDiff(this.ang, angTo(this, src)));
    return rel < 0.9 ? 'visor' : rel > 2.1 ? 'halo' : 'gauntlet';
  }

  takeHit(dmg, src, opts = {}) {
    if (['dying', 'corpse', 'intro', 'turn', 'turn3', 'vowGo', 'clashGo'].includes(this.state) || this.hidden || this.z > 70) return null;
    const P = G.player, mine = src === P, front = Math.abs(angDiff(this.ang, angTo(this, src || P)));

    // Counter: a hit that can counter, on his front during the blue flash.
    if (this.S && this.S.blue && (this.state === 'swing' || (!this.clash && this.state === 'recover' && lateCounter(this, opts))) && mine && opts.counter && front < COUNTER_ARC) {
      G.run.counters = (G.run.counters || 0) + 1;
      Sfx.play('counter'); Sfx.play('vaelParry'); feel(5, this);
      FX.ring(this.x, this.y, 20, 260, '#6ab8ff', 0.5, 10);
      FX.burst(this.head.x, this.head.y, 26, '#9fd0ff', { z: 90, speed: 480, life: 0.6 });
      P.gainAuth(AUTH.counter);
      if (this.clash) { this.clash.beat = true; this.clash.won++; this.shoved = { a: angTo(P, this), t: 0.22 }; this.nextBeat(); return 'hit'; }
      this.hp -= dmg * 1.5;
      if (!this.lastStand()) this.knockDown(2.5, 'countered');
      return 'hit';
    }
    if (this.clash) return null;
    if (this.state === 'kneel' && mine && !opts.echo) { this.kneelN = (this.kneelN || 0) + 1; dmg *= VAEL.kneel.soak; this.flare = 1; Sfx.play('oathLit', Math.min(5, this.kneelN)); FX.text(this.x, this.y, String(this.kneelN), '#ffd68a', 16, 150); }

    // The guard: from in front it stops everything, and he answers the hunter. A blow from behind breaks it.
    if (this.state === 'guard') {
      if (front < VAEL.guard.arc) {
        this.parry(opts);
        if (mine && !opts.echo && this.t > 0.12 && !this.caught) { this.caught = true; this.guards = Math.min(3, this.guards + 1); }
        return 'block';
      }
      if (mine && front > 2.1) {
        Sfx.play('break'); feel(4, this);
        FX.ring(this.x, this.y, 20, 190, '#ffe07a', 0.4, 8);
        this.guards = Math.max(0, this.guards - 1);
        this.go('reel'); this.jarred = false;
        this.addStagger(30);
      }
    }
    // He has seen this finisher three times running: from in front, not again.
    if (mine && opts.smash && !opts.counter && this.runes >= 3 && this.learnt === opts.smash && front < 1.3 && !this.down && !this.parts.visor.broken && ['idle', 'recover'].includes(this.state)) {
      this.runes = 0; this.learnt = null;
      G.run.parried = (G.run.parried || 0) + 1;
      this.parry(opts);
      this.aim = angTo(this, P); this.tgt = null; this.queue = [];
      this.startPlan(VaelRed.then(this, ['answer']));
      return 'block';
    }
    if (mine && opts.smash && !this.down && !this.parts.visor.broken) {
      const was = this.runes;
      this.runes = this.learnt === opts.smash ? Math.min(3, this.runes + 1) : 1;
      this.learnt = opts.smash;
      if (this.runes > was) Sfx.play('rune', this.runes);
      if (this.runes === 3 && was < 3) G.run.read = (G.run.read || 0) + 1;
    }

    if (this.down) dmg *= this.downKind === 'disarmed' ? 1.8 : 1.3;
    if (this.check && mine) this.check.v -= (opts.stagger || 1.5) * 1.6 + dmg / 36;
    if (mine) chipPart(this, this.partFor(P), dmg * partShare(this), opts.echo);
    if (mine) this.struckAt = G.simTime;
    this.hp -= dmg; this.flash = 0.07; this.hurtT = 0.16;
    const rel = angDiff(this.ang, opts.ang || 0);
    this.hitS = Math.sin(rel); this.hitF = Math.cos(rel);
    if ((opts.tier || 1) >= 2) FX.bitBurst(this.x - Math.cos(opts.ang || 0) * this.r * 0.7, this.y - Math.sin(opts.ang || 0) * this.r * 0.7, 80, 3 + (opts.tier || 1) * 2, { ang: opts.ang || 0, speed: 260, up: 200, cols: DUSK_BITS });
    this.rig.flinch(opts.ang || 0, 34);
    if (this.lastStand()) return 'hit';
    this.addStagger(mine ? opts.stagger || 1.5 : opts.stagger || 1);
    if (this.hp <= 0) this.die();
    return 'hit';
  }

  parry(opts) {
    const J = this.rig.J, p = J ? J.aR[2] : { x: this.x, y: this.y, u: 90 }, a = this.ang;
    this.hot = 1; this.hurtG = 1;
    Sfx.play('vaelParry');
    const x = p.x + Math.cos(a) * 20, y = p.y + Math.sin(a) * 20;
    FX.star(x, y, p.u, 1.2, a);
    FX.bitBurst(x, y, p.u, 14, { ang: a, spread: 1.3, speed: 340, up: 240, cols: ['#ffffff', '#ffe08a', '#e07a20'] });
  }

  partAt(name) { const J = this.rig.J; return name === 'visor' ? J.head : name === 'gauntlet' ? J.aL[2] : J.chest; }
  breakPart(name) {
    const part = this.parts[name];
    part.broken = true; part.hp = 0;
    G.run.parts = (G.run.parts || 0) + 1;
    G.player.gainAuth(AUTH.part);
    Sfx.play('break'); feel(5, this);
    const at = this.partAt(name);
    FX.burst(at.x, at.y, 30, name === 'halo' ? '#ffd68a' : '#dfe8f4', { speed: 520, life: 0.9, size: 9, up: 380, grav: 800, z: at.u });
    FX.bitBurst(at.x, at.y, at.u, 22, { speed: 380, up: 360, life: 0.9, cols: ['#ffffff', '#8a99ac', '#1d2433'] });
    if (name === 'visor') { this.runes = 0; this.learnt = null; }
    if (name === 'halo') {
      this.fallN = 4;
      if (this.pips > 3) this.pips = 3;
      for (let i = 0; i < 4; i++) { const q = this.ang + Math.PI + (i - 1.5) * 0.6; G.room.things.push(new OathSword(this.x + Math.cos(q) * 110, this.y + Math.sin(q) * 110, { keep: true, up: 1, z: 150 + i * 20 })); }
    }
  }

  // ------------------------------------------------------------ staged moments

  // He kneels before the dead sun until you come close. The swords light one by one, go out, and he
  // draws Vigil out of the floor.
  updateIntro(dt) {
    const t = this.t;
    if (this.once('setup')) { Stage.letterbox(true); Stage.darken(0.22); }
    if (t > 0.5) this.halo = smooth(clamp((t - 0.5) / 0.9, 0, 1));
    const n = clamp(Math.floor((t - 1.2) / 0.16) + 1, 0, 7);
    if (t < 2.75) { if (n > this.pips) { this.pips = n; this.flare = 1; Sfx.play('oathLit', n); } } else if (this.once('out')) { this.pips = 0; Sfx.play('vaelSink'); }
    if (t > 3 && this.once('pull')) {
      Sfx.play('vaelSheathe'); Sfx.play('vaelHorn'); Cam.shake(10, 0.5);
      FX.ring(this.x, this.y, 30, 420, '#ffd68a', 0.8, 10);
      for (let i = 0; i < 18; i++) { const q = i / 18 * TAU; FX.flame(this.x + Math.cos(q) * 80, this.y + Math.sin(q) * 80, { h: rand(40, 80), w: 10, life: rand(0.5, 0.9), kind: 'dusk', rise: 50 }); }
    }
    if (t > 4.3) { Stage.letterbox(false); Stage.darken(0.06); G.lockInput = false; this.gapT = 0.5; this.nextSet(); this.go('idle'); }
  }

  // Act II: the dead sun swells, and the candles go out.
  updateTurn(dt) {
    if (this.once('start')) { Stage.letterbox(true); this.queue = []; this.sheath = false; Sfx.play('vaelSink'); }
    if (this.t > 0.7 && this.once('horn')) { Sfx.play('vaelHorn'); Cam.shake(16, 0.8); FX.ring(this.x, this.y, 40, 620, '#ffd68a', 0.9, 12); this.flare = 1; }
    this.pips = this.t > 0.7 && this.t < 2 ? 7 - this.fallN : 0;
    const ts = G.room.torches, n = Math.floor(clamp((this.t - 0.7) / 1.4, 0, 1) * ts.length / 2);
    for (let i = 0; i < n; i++) { const q = ts[i * 2]; if (q && !q.out) { q.out = true; Sfx.play('torchOut'); } }
    Stage.darken(0.06 + 0.2 * clamp(this.t / 2, 0, 1));
    if (this.t > 2.6) { Stage.letterbox(false); this.act = 2; this.setIdx = 0; this.enrage = Math.floor(this.enrage / 2); this.pips = 0; this.gapT = 0.4; this.go('idle'); }
  }

  // The vow. He goes to the middle of the hall, plants Vigil and gives himself to it; every fallen
  // sword in the hall rises. Broken in time, they drop. If not, they come down.
  updateVow(dt) {
    if (this.state === 'vowGo') {
      if (this.once('start')) { Stage.letterbox(true); this.queue = []; this.pips = 0; Sfx.play('vaelSink'); this.from = { x: this.x, y: this.y }; }
      // through the floor to the middle
      this.depth = this.t < 0.5 ? smooth(this.t / 0.5) : this.t < 1 ? 1 : 1 - smooth(clamp((this.t - 1) / 0.4, 0, 1));
      this.hidden = this.t > 0.5 && this.t < 1;
      if (this.t > 0.55 && this.once('move')) { this.warp(PIT.cx, PIT.cy - 40, Math.PI / 2); }
      if (this.t > 1.5 && this.once('plant')) { Sfx.play('thud', 2.2); Sfx.play('vaelHorn'); Cam.shake(14, 0.5); FX.crack(this.x, this.y + 30, 110); FX.ring(this.x, this.y, 30, 560, '#ffd68a', 0.8, 10); }
      if (this.t > 2) {
        this.surface(); this.go('vow'); Stage.letterbox(false);
        this.check = { v: 100, max: 100, time: VAEL.vow.time, left: VAEL.vow.time };
        for (const s of G.room.things) if (s.keep) s.rise = rand(150, 230);
        Sfx.play('swordsRise'); Sfx.play('vaelVow');
      }
      return;
    }
    const C = this.check;
    C.left -= dt;
    this.hot = 1;
    this.pips = Math.ceil((1 - C.left / C.time) * (7 - this.fallN));
    if (Math.random() < dt * 30) { const q = rand(TAU), d = rand(60, 110); FX.flame(this.x + Math.cos(q) * d, this.y + Math.sin(q) * d, { h: rand(24, 60), w: 9, life: 0.5, kind: 'dusk', rise: 60 }); }
    if (C.v <= 0) {
      this.check = null; this.pips = 0;
      if (this.red) G.run.vowBroken = true;
      G.run.staggers++; G.player.gainAuth(AUTH.stagger);
      Sfx.play('stagger'); feel(5, this);
      this.dropSwords();
      this.afterDown = 'turn3';
      this.knockDown(3.5, 'torn');
      return;
    }
    if (C.left <= 0) { this.check = null; this.pips = 0; this.go('rain'); Sfx.play('vaelHorn'); Cam.shake(14, 0.6); this.rows = []; }
  }
  dropSwords() { for (const s of G.room.things) if (s.keep) s.rise = 0; Sfx.play('vaelClang', 0.8); }
  warp(x, y, a) {
    this.x = this.px = this.lx = x; this.y = this.py = this.ly = y;
    this.ang = this.aim = a;
    this.rig.reset(x, y, a); this.rig.update(STEP);
  }

  // Swords come down in rows that march across the hall, each with one gap in it.
  updateRain(dt) {
    const N = 6, EVERY = 0.95, TELL = 1.5, R = this.rows;
    if (this.once('set')) {
      this.rainAng = pick([0, Math.PI / 2, Math.PI, -Math.PI / 2]);
      let gap = 0;
      for (let i = 0; i < N; i++) {
        gap = clamp(gap + pick([-1, 1]) * rand(120, 230), -330, 330);
        R.push({ at: 0.2 + i * EVERY, gap, i, done: false });
      }
    }
    const c = Math.cos(this.rainAng), n = Math.sin(this.rainAng), W = 170;
    for (const q of R) {
      if (q.shapes === undefined) {
        const d = (q.i - (N - 1) / 2) * 205, ox = PIT.cx + c * d, oy = PIT.cy + n * d, half = Math.sqrt(Math.max(0, PIT.R * PIT.R - d * d)), H = 105;
        // across the row, either side of its gap
        const g0 = clamp(q.gap, -half + H + 20, half - H - 20);
        q.shapes = [Shape.lane(ox - n * -half, oy + c * -half, this.rainAng + Math.PI / 2, half + g0 - H, W), Shape.lane(ox - n * (g0 + H), oy + c * (g0 + H), this.rainAng + Math.PI / 2, half - g0 - H, W)].filter(s => s.len > 10);
      }
      if (!q.done && this.t >= q.at + TELL) {
        q.done = true;
        this.hitAll(q.shapes, 24 * this.dmgMult, { shove: 500 });
        for (const s of q.shapes) for (let d = 40; d < s.len; d += 70) G.room.things.push(new OathSword(s.x + Math.cos(s.ang) * d + rand(-40, 40), s.y + Math.sin(s.ang) * d + rand(-40, 40), { life: 0.8 }));
        if (this.red) VaelRed.keep(this, q);   // (Red: some of them stay)
        Sfx.play('swordsRise'); Cam.shake(12, 0.3);
      }
    }
    if (this.t > 0.2 + (N - 1) * EVERY + TELL + 0.5) { this.dropSwords(); this.go('turn3'); }
  }

  // Act III: he takes a second sword out of the floor, and the last of the light goes.
  updateTurn3() {
    if (this.once('start')) { Stage.letterbox(true); this.queue = []; this.sheath = false; this.plant = null; Sfx.play('vaelSink'); }
    if (this.t > 1 && this.once('take')) {
      this.two = true; this.flare = 1;
      Sfx.play('vaelSheathe'); Sfx.play('vaelHorn'); Cam.shake(18, 0.8);
      FX.ring(this.x, this.y, 40, 620, '#ffd68a', 0.9, 12); FX.crack(this.x, this.y, 100);
      for (const q of G.room.torches) q.out = true;
      Sfx.play('torchOut');
    }
    Stage.darken(0.26 + 0.28 * clamp((this.t - 1) / 1.2, 0, 1));
    if (this.t > 2.6) { Stage.letterbox(false); this.act = 3; this.setIdx = 0; this.enrage = Math.floor(this.enrage / 2); this.gapT = 0.4; this.go('idle'); }
  }

  // ---- the clash

  // With almost nothing left, he bets everything on three draws. Counter or perfectly dodge two of
  // them and he is beaten; otherwise he takes a little strength back.
  lastStand() {
    if (this.clashed || this.hp > this.maxHp * VAEL.clashAt) return false;
    this.hp = this.maxHp * VAEL.clashAt;
    this.clashed = true; this.check = null; this.afterDown = null; this.plant = null;
    this.surface(); this.z = 0; this.spinT = 0; this.pips = 0; this.queue = []; this.plan = [];
    if (this.act < 3) { this.act = 3; this.two = true; }
    this.dropSwords();
    G.projectiles = G.projectiles.filter(q => q.team !== 'foe');
    feel(5, this);
    this.go('clashGo');
    return true;
  }
  updateClashGo(dt) {
    if (this.once('start')) {
      Stage.letterbox(true); Sfx.play('vaelHorn');
      const a = angTo(G.player, this), d = clamp(430 - dist(this, G.player), 0, 430), to = { x: this.x + Math.cos(a) * d, y: this.y + Math.sin(a) * d, r: this.r };
      pitClamp(to, 20);
      if (dist(to, G.player) < 260) { const b = angTo(G.player, { x: PIT.cx, y: PIT.cy }); to.x = G.player.x + Math.cos(b) * 420; to.y = G.player.y + Math.sin(b) * 420; pitClamp(to, 20); }
      this.from = { x: this.x, y: this.y }; this.to = to;
      FX.ring(this.x, this.y, 40, 500, '#ffd68a', 0.8, 10);
    }
    const k = smooth(clamp((this.t - 0.25) / 0.55, 0, 1));
    this.x = lerp(this.from.x, this.to.x, k); this.y = lerp(this.from.y, this.to.y, k); this.z = Math.sin(Math.PI * k) * 60;
    if (this.t > 1) { this.sheath = true; if (this.once('sh')) Sfx.play('vaelSheathe'); }
    if (this.t > 1.5) {
      this.z = 0;
      Stage.letterbox(false);
      this.clash = { n: 0, won: 0, beat: false };
      this.tgt = null;
      this.aim = angTo(this, G.player);
      this.startPlan(['clash', 'clash', 'clash']);
    }
  }
  nextBeat() {
    const C = this.clash;
    C.n++; C.beat = false;
    if (C.n < 3) { this.swing(C.n); return; }
    this.clash = null; this.sheath = false; this.pips = 0;
    G.run.clash = C.won;
    if (C.won >= 2) {
      const a = this.ang + 1.9;
      this.knockDown(7, 'disarmed');
      this.plant = { x: this.x + Math.cos(a) * 105, y: this.y + Math.sin(a) * 105, u: 0 };
      Sfx.play('vaelClang', 0.6); Sfx.play('stagger'); feel(5, this);
      FX.ring(this.x, this.y, 30, 300, '#ffe07a', 0.6, 10);
    } else {
      this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.05);
      Sfx.play('vaelHorn'); FX.ring(this.x, this.y, 30, 300, '#ffd68a', 0.6, 10);
      this.recoverT = 0.8; this.go('recover');
    }
  }

  // ---- his end

  die() {
    this.hp = 0; this.z = 0; this.check = null; this.clash = null; this.plant = null; this.sheath = false; this.pips = 0;
    this.surface();
    G.lockInput = true;
    feel(6, this); Sfx.play('vaelHorn');
    FX.ring(this.x, this.y, 40, 600, '#ffffff', 0.8, 12);
    for (const e of G.enemies) if (e !== this && !e.dead) e.die({ tier: 3, ang: angTo(this, e) });
    G.hazards = []; G.projectiles = G.projectiles.filter(q => q.team !== 'foe');
    this.dropSwords();
    this.fall0 = this.fallN;
    this.go('dying');
  }
  // He sinks to his knees behind Vigil. The swords of the halo fall one after another, and the sun goes out.
  updateDying() {
    const t = this.t, n = clamp(Math.floor((t - 1.1) / 0.17), 0, 7 - this.fall0);
    if (t > 0.65 && this.once('knees')) { Sfx.play('thud', 2.2); Sfx.play('vaelStep'); Cam.shake(8, 0.3); FX.dust(this.x, this.y, 12, null, { speed: 180, size: 12, life: 1 }); }
    if (this.fall0 + n > this.fallN) { this.fallN = this.fall0 + n; Sfx.play('vaelClang', 1.4); FX.bitBurst(this.x - Math.cos(this.ang) * 30, this.y - Math.sin(this.ang) * 30, 170, 8, { speed: 200, up: 160, cols: DUSK_BITS }); }
    this.dark = smooth(clamp((t - 2.4) / 1, 0, 1));
    this.halo = 1 - smooth(clamp((t - 2.6) / 0.8, 0, 1));
    if (t > 2.6 && this.once('dark')) { Sfx.play('torchOut'); Sfx.play('vaelSink'); }
    if (t > 3.8) { this.state = 'corpse'; onBossDead(); }
  }

  // ------------------------------------------------------------ Arise
  // His own (arise.js). Black flame climbs the armour where he kneels, and his shadow comes up out of it.
  // Close, he plants Vigil between them and holds its hilt: each pull drags him a step, the point scoring the
  // stone and his boots scraping. Free: he will not kneel. He lifts Vigil, snaps it over his knee, lets the
  // blade fall and goes to ash holding the hilt. His: he comes to the hunter, kneels, and offers his sword
  // across his hands; the halo of broken oaths lights again behind him, for a new one.

  get ariseOwn() { return true; }
  get ariseKeeps() { return true; }
  get ariseTimes() { return { howl: VAEL_RISE.howl, end: VAEL_RISE.howl + 1.8, ash: 1.5 }; }
  ariseY() { return this.shade ? this.shade.y : this.y; }
  ariseAshAt() { return this.shade || this; }
  ariseGrip(c) {
    const S = this.shade, J = S && S.J && c.k > 2.3 ? S.J : this.rig.J;
    return J ? { ...J.chest } : null;
  }
  ariseOpen(c) { c.vaelPlanted = true; Sfx.play('vaelStep'); }
  ariseSurge(c, i, what) {
    const S = this.shade;
    if (what === 'tell') Sfx.play('vaelStep');
    if (what === 'land') { Sfx.play('vaelClang', 0.7 + i * 0.2); if (S) S.flinch(angTo(G.player, S), 50); }
    if (what === 'held' && S) {
      // dragged a step: the point scores the stone, his boots scrape
      const a = angTo(S, G.player), tip = { x: S.x + Math.cos(a) * 40, y: S.y + Math.sin(a) * 40 };
      FX.bitBurst(tip.x, tip.y, 4, 14, { speed: 260, up: 160, life: 0.4, cols: ['#ffffff', '#ffd68a', '#8a4412'] });
      FX.dust(S.x, S.y, 8, a + Math.PI, { speed: 160 }); Sfx.play('vaelScrape');
      (this.gouges = this.gouges || []).push({ x0: tip.x, y0: tip.y, a, len: 0, t: 0 });
    }
  }
  ariseBreak(c) {
    const p = G.player, a = angTo(this.shade || this, p);
    Sfx.play('ariseBreak'); Cam.shake(12, 0.4);
    FX.flames.forEach(q => { q.life = Math.min(q.life, 0.25); });
    p.kx = Math.cos(a) * 300; p.ky = Math.sin(a) * 300; p.gest = null; p.hurtFwd = false;
    return true;
  }

  ariseStep(t, dt, c) {
    const J = this.rig.J;
    if (!J) return;
    if (t > 0.3 && t < 2.4 && !ariseBurnt(c)) {
      // a ring of black fire climbs round him, with him still to be seen kneeling inside it
      const h = clamp((t - 0.3) / 1.8, 0, 1);
      this.lick = (this.lick || 0) + dt * 46;
      for (; this.lick > 1; this.lick--) {
        const a = rand(TAU), R = rand(40, 62), back = Math.sin(a) < 0;
        FX.flame(this.x + Math.cos(a) * R, this.y + Math.sin(a) * R, { h: lerp(26, back ? 130 : 58, h) * rand(0.7, 1.2), w: rand(9, 15), life: rand(0.5, 0.9), rise: 30 + h * (back ? 90 : 30) });
      }
    }
    if (!this.shade) {
      this.shade = KITS.vael.rig(this.x, this.y, this.ang);
      easePose(this.shade.c, this.rig.c, 1);
      this.shadeHalo = 0; this.ariseHome = { x: this.x, y: this.y };
    }
    const S = this.shade, p = G.player, H = this.ariseHome, R = VAEL_RISE, toP = angTo(H, p);
    let pose, go = null, speed = 0, face = toP;
    this.shadeHalo = 0; this.shadeLit = 0;
    // planted between them, Vigil's hilt in both hands, leaning back from the line
    const hold = (back, low, twist = 0) => S.pose({ crouch: 8 + low, lean: 0.12 - back, twist, head: -0.15 + back * 0.4, hR: hnd(16, 3, -6 + low * 0.3), hL: hnd(15, -3, -2 + low * 0.3), wy: 0, wp: -1.15, gnd: [[-10 - back * 14, 9], [6 - back * 8, -9]], k: 1.4 });
    if (!c || c.willing || c.kind === 'won') {
      const r = t - SURGE.top, low = c && !c.willing ? R.stand : 0, spot = this.ariseSpot || (this.ariseSpot = offerSpot(p, H));
      if (t < SURGE.top && (!c || c.willing)) {
        // already on one knee as he comes out of the body
        const k = smooth(clamp((t - 3.1) / 0.6, 0, 1));
        pose = S.pose({ ...V_KNEEL, lean: lerp(0.36, 0.22, k), head: lerp(-0.45, 0.1, k), k: 1.1 });
      } else if (r < low + R.up) pose = S.pose({ crouch: 2, lean: 0.12, head: 0, k: 0.9 });
      else if (r < low + R.up + R.walk && dist(S, spot) > 5) { go = spot; speed = R.speed; face = angTo(S, spot); pose = S.pose({ k: 1 }); }
      else {
        // on one knee before him, head bowed, Vigil lifted in both hands over his head with its hilt held out to the
        // hunter; his head comes up as the halo lights
        face = angTo(S, p);
        const h = t - R.howl, up = smooth(clamp((h + 0.2) / 0.5, 0, 1)), lift = smooth(clamp((t - (R.howl - 0.55)) / 0.4, 0, 1));
        pose = S.pose({ crouch: 22, lean: 0.3 - up * 0.12, head: lerp(-0.55, -0.1, up), hR: hnd(lerp(16, 13, lift), 4, lerp(-2, 19, lift)), hL: hnd(lerp(14, 5, lift), -4, lerp(-2, 21, lift)), wy: lerp(0, Math.PI, lift), wp: lerp(-1.1, 0.22, lift), gnd: [[-12, 9], [12, -9]], k: 1.1 });
        this.shadeHalo = smooth(clamp((h + 0.1) / 0.8, 0, 1)); this.shadeLit = h > 0 ? 7 : 0;
        if (h > 0 && !this.didOath) {
          this.didOath = true; Sfx.play('oathLit', 7);
          // the new oath: violet fire runs up the blade
          const a = S.ang + Math.PI / 2;
          for (let i = 0; i < 12; i++) FX.flame(S.x + Math.cos(S.ang) * 30 + Math.cos(a) * (i * 5 - 10), S.y + Math.sin(S.ang) * 30 + Math.sin(a) * (i * 5 - 10), { z: 20, h: rand(20, 40), w: rand(6, 10), life: rand(0.4, 0.7), rise: 40 });
        }
      }
    } else if (c.kind === 'lost') {
      // he will not kneel: Vigil lifted, snapped over his knee, the blade let fall
      const f = c.t - SURGE.turn;
      // (held out level at the hunter, one hand on the hilt and one on the blade; then down across his knee)
      if (f < 0.5) pose = S.pose({ crouch: 2, lean: -0.05, head: 0.15, hR: hnd(9, 7, 4), hL: hnd(26, 1, 5), wy: 0, wp: 0.05, k: 1.6 });
      else if (f < 0.75) pose = S.pose({ crouch: 8, lean: 0.3, head: -0.1, hR: hnd(12, 8, -12), hL: hnd(28, 0, -14), wy: 0, wp: -0.12, gnd: [[10, 8, 15], [-8, -9]], k: 3 });
      else pose = S.pose({ crouch: 0, lean: 0.02, head: 0.2, hR: hnd(8, 15, -14), hL: hnd(4, -14, -17), wy: 0.4, wp: -1.2, k: 1.2 });
      if (f > 0.62 && !this.snapped) {
        this.snapped = true; Sfx.play('break'); Sfx.play('vaelClang', 1.6); Cam.shake(14, 0.35);
        const JJ = S.J, at = JJ ? JJ.aL[2] : { x: S.x, y: S.y, u: 60 }, a = S.ang;
        FX.bitBurst(at.x, at.y, at.u, 22, { speed: 320, up: 240, life: 0.6, cols: ['#ffffff', '#a4b2c6', '#4c586e'] });
        this.blade = { x: at.x + Math.cos(a) * 16, y: at.y + Math.sin(a) * 16, u: at.u, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70 + 30, vu: 140, a: a, spin: 6, rest: false };
      }
    } else {
      const sg = surgeAt(c.t);
      if (t < 2.3 && !c.vaelPlanted) pose = S.pose({ ...V_KNEEL, k: 1.1 });
      else if (!sg) pose = hold(0.3, 6, Math.sin(c.t * 29) * 0.04);
      else if (sg.hit < 0) pose = hold(0.1 + 0.2 * sg.q, 2 + 6 * sg.q);
      else { const d = Math.exp(-sg.hit * 5); pose = hold(0.15 + 0.25 * d, 4 + 6 * d, Math.sin(sg.hit * 40) * 0.08 * d); }
      const lead = c.surges.reduce((a, q) => a + (q.done === 'held' ? 1 : q.done === 'slip' ? -0.6 : 0), 0);
      if (t > 2.3) { go = { x: H.x + Math.cos(toP) * lead * 18, y: H.y + Math.sin(toP) * lead * 18 }; speed = 60; }
    }
    if (go && speed) {
      const d = dist(S, go), v = Math.min(speed, d / Math.max(dt, 1e-3));
      if (d > 1) { const a = angTo(S, go); S.vx = Math.cos(a) * v; S.vy = Math.sin(a) * v; } else S.vx = S.vy = 0;
    } else S.vx = S.vy = 0;
    S.x += S.vx * dt; S.y += S.vy * dt; S.ang = face;
    S.t = pose;
    S.update(dt);
    // the broken half falls, turning, and rings on the stone
    const B = this.blade;
    if (B && !B.rest) {
      B.vu -= 900 * dt; B.x += B.vx * dt; B.y += B.vy * dt; B.u += B.vu * dt; B.a += B.spin * dt;
      if (B.u <= 2) { B.u = 2; if (B.vu < -120) { B.vu *= -0.3; B.vx *= 0.5; B.vy *= 0.5; B.spin *= 0.4; Sfx.play('vaelClang', 2); FX.bitBurst(B.x, B.y, 4, 6, { speed: 120, up: 80, life: 0.3, cols: ['#ffffff', '#a4b2c6'] }); } else B.rest = true; }
    }
    for (const g of this.gouges || []) { g.t += dt; g.len = Math.min(22, g.len + dt * 90); }
  }

  drawArise(ctx, t, c) {
    let a = clamp((t - 2.2) / 0.5, 0, 1);
    const f = c && c.kind === 'lost' ? c.t - SURGE.turn : -9, gone = f > 0 ? smooth(clamp((f - 1.45) / 1, 0, 1)) : 0;
    if (c && !c.willing && c.kind !== 'won') a = Math.max(a, c.t > SURGE.fire ? 0.55 : 0);
    this.corpseFade = (1 - a) * (1 - gone);
    const L = PixLayer.begin(ctx), P = (x, y, u) => [Math.round(scrX(x, y) * ART_S), Math.round(scrY(x, y, u) * ART_S)];
    // where the point scored the floor
    for (const g of this.gouges || []) { const [x0, y0] = P(g.x0, g.y0, 0), [x1, y1] = P(g.x0 - Math.cos(g.a) * g.len, g.y0 - Math.sin(g.a) * g.len, 0); L.line(x0, y0 + 1, x1, y1 + 1, PK('#05040a')); L.line(x0, y0, x1, y1, PK(g.t < 0.3 ? '#ffd68a' : '#3a3448')); }
    L.end();
    if (this.shade && this.shade.J && a > 0) pixMon(ctx, this.shade.J, G.settings.style, KITS.vael, { rig: this.shade, m: { halo: this.shadeHalo, lit: this.shadeLit, hot: this.shadeHalo, half: !!this.snapped, plant: null }, shadow: true, alpha: Math.ceil(a * (1 - gone) * 8) / 8, eyeBright: 1.5 });
    // the half that fell: a dark blade with a pale edge, turning
    const B = this.blade;
    if (B && gone < 1) {
      const Q = PixLayer.begin(ctx), dx = Math.cos(B.a) * 30, dy = Math.sin(B.a) * 30, [x0, y0] = P(B.x - dx, B.y - dy, B.u), [x1, y1] = P(B.x + dx, B.y + dy, B.u + Math.sin(B.a * 0.7) * 10);
      for (const [o, col] of [[2, '#05060b'], [-2, '#05060b'], [1, '#151924'], [0, '#272e3e'], [-1, '#151924']]) Q.line(x0, y0 + o, x1, y1 + o, PK(col));
      Q.line(x0, y0 - 1, x1, y1 - 1, PK('#a4b2c6')); Q.dot(x1, y1, PK('#ffffff'));
      Q.end();
    }
  }

  // ------------------------------------------------------------ animation

  animate(dt, tg) {
    const R = this.rig, st = this.state, t = this.t, now = R.time;
    if (this.shoved) { const q = this.shoved, v = 900 * q.t / 0.22; this.x += Math.cos(q.a) * v * dt; this.y += Math.sin(q.a) * v * dt; pitClamp(this, 4); if ((q.t -= dt) <= 0) this.shoved = null; }
    const vx = (this.x - this.lx) / dt, vy = (this.y - this.ly) / dt;
    this.lx = this.x; this.ly = this.y;
    R.x = this.x; R.y = this.y; R.z = this.z; R.vx = vx; R.vy = vy; R.ang = this.ang;
    const ease = (a, b) => smooth(clamp((t - a) / (b - a), 0, 1)), br = Math.sin(now * 1.7), fe = R.feet, w = fe.sway;
    let hot = this.act > 1 ? 0.25 : 0, p;
    switch (st) {
      case 'intro':
        p = t < 2.9 ? { ...V_KNEEL, head: lerp(-0.55, 0.15, ease(1.8, 2.6)), k: 1 }
          : t < 3.12 ? { crouch: 20, lean: 0.5, head: 0.1, hR: hnd(16, 3, -6), hL: hnd(16, -3, -2), wy: 0, wp: -1.2, gnd: [[10, 8], [-9, -8]], k: 2 }
            : keyPose(t, [[3.12, { crouch: 0, lean: -0.08, twist: 0.35, head: 0.15, hR: hnd(9, 19, 8), wy: 0.9, wp: 1.1, hL: hnd(-2, -18, -8), gnd: [[-8, 9], [8, -8]], k: 1.7 }], [3.75, { crouch: 0, lean: 0.1, twist: 0.2, hR: hnd(-2, 17, -18), wy: 2.3, wp: -0.86, k: 1.2 }]]);
        hot = t > 3 ? 1 - ease(3.4, 4.2) : 0.4 * ease(1, 2.4);
        break;
      case 'swing': {
        const S = this.S, q = t - this.T;
        hot = this.locked ? 1 : 0.25 + 0.5 * clamp(t / this.T, 0, 1);
        // it is still finishing the one before
        if (this.was && this.wasT < Math.min(0.26, this.T * 0.3) && this.si > 0) p = { ...vaelSwing(this.was.look, this.wasT, 1, 0, now, true), k: 3 };
        else p = vaelSwing(S.look, q, this.T, S.leap ? S.rush : 0, now);
        break;
      }
      case 'recover': {
        // held where it ended; then it comes back to his side
        const W = this.was, held = Math.min(0.42, this.recoverT * 0.45);
        p = W && t < held ? { ...vaelSwing(W.look, this.wasT, 1, 0, now, true), k: this.wasT < 0.2 ? 3.4 : 1.2 }
          : W && ['fall', 'plant', 'gallows'].includes(W.look) && t < this.recoverT * 0.75 ? { crouch: 15 - ease(held, this.recoverT) * 7, lean: 0.46, head: -0.2, hR: hnd(16, 4, -5 + Math.max(0, Math.sin((t - held) * 13)) * 3), hL: hnd(15, -3, -1), wy: 0, wp: -1.1, gnd: [[8, 9], [-9, -9]], k: 1.6 }
            : vaelReel(R, this.two, clamp((t - held) / Math.max(0.2, this.recoverT - held), 0, 1));
        break;
      }
      case 'kneel': { const k = ease(0, VAEL.kneel.down); p = { ...V_KNEEL, lean: lerp(0.1, 0.36, k), head: lerp(0, -0.5, k), crouch: lerp(2, V_KNEEL.crouch ?? 14, k), k: 1.6 }; break; }
      case 'circleGo': { const sw = Math.sin(t * 5.2); p = { crouch: 5, lean: 0.3, twist: sw * 0.3, turn: sw * 0.2, head: -0.2, hR: hnd(18, 10 + sw * 8, -14), hL: hnd(14, -8, -6), wy: sw * 0.9, wp: -1.2, k: 2.4 }; break; }
      case 'guard': {
        const up = ease(0, VAEL.guard.up), q = this.hurtG;
        hot = Math.max(up, q);
        const [sx, sy] = vaelSway(now * 1.3), j = vaelFit(now);
        p = { ...vaelJerk({ crouch: 1 + q * 4, fwd: -2 - q * 3 + sy, shift: 2 + sx * 2, hips: -0.12 - sx * 0.05, hyaw: 0.16, lean: 0.2 + sy * 0.05, twist: -0.14, side: 0.09 + sx * 0.1, turn: sx * 0.12, tilt: -0.2 + sy * 0.26, head: 0, k: 1.5 }, this.caught ? { kind: -1, a: 0 } : j, now, 0.6),
          hR: hnd(16 - q * 5, 10, 2 + sy), hL: hnd(17 - q * 5, -12, 4 + sy), wy: -1.45 + sx * 0.07, wp: 0.08 + sy * 0.06, gnd: [[-7, 8], [10, -8]], ...(this.caught ? { k: 3 } : {}), ...(this.two ? { vy: 1.4, vp: 0.5 } : {}) };
        break;
      }
      case 'volley': {
        // the sword hangs; the other hand goes up, shaking, and points them out one after another
        const up = ease(0.05, 0.4), [sx, sy] = vaelSway(now * 1.2), j = vaelFit(now), q = this.shot ? clamp((t - (0.35 + this.shots * VAEL.volley.light + (this.shot - 1) * VAEL.volley.every)) / 0.2, 0, 1) : 1, jab = this.shot && this.shot <= this.shots ? 1 - q : 0;
        p = vaelJerk({ crouch: 1 + jab * 3, fwd: -2 + jab * 5, shift: -1.5 + sx * 2, hips: 0.1, lean: -0.12 * up + jab * 0.24 + sy * 0.05, twist: 0.42 * up - jab * 0.5, side: -0.1 + sx * 0.08, head: 0.22 + sy * 0.08, turn: -0.2, tilt: 0.3 + sx * 0.2, k: jab > 0.4 ? 4 : 1.6 }, j, now, 0.45);
        p.hL = { f: lerp(6, 24, up) - 5 * (1 - jab) * up, s: -11 + sx, u: lerp(-14, 11, up) + Math.sin(now * 37) * 0.5 * up - jab * 4 };
        p.hR = hang(p.lean, p.side, 1, -0.2, 0.16); [p.wy, p.wp] = tipDown(R, 1.3 + sx * 0.08, 60);
        p.gnd = [[-9, 9], [10, -9]];
        if (this.two) { p.vy = 0; p.vp = 0.7; }
        hot = 0.5 + 0.5 * up;
        break;
      }
      case 'loose': {
        // wound up low and away, then his free hand is flung right up and round
        const off = VAEL.loose.call * 0.62, up = ease(0, off * 0.8), go = smooth(clamp((t - off + 0.1) / 0.16, 0, 1)), [sx, sy] = vaelSway(now * 1.2);
        p = vaelJerk({ crouch: 7 * up - 6 * go, fwd: 2 * up - 5 * go, shift: -2 * up + 3 * go, hips: 0, lean: 0.42 * up - 0.62 * go + sy * 0.04, twist: -0.75 * up + 1.35 * go, side: 0.18 * up - 0.34 * go, head: -0.2 * up + 0.6 * go, turn: -0.2, tilt: 0.2 - go * 0.4, k: go ? 4 : 2 }, vaelFit(now), now);
        p.hL = go ? { f: 2, s: -19 - sx, u: 20 } : { f: lerp(6, 15, up), s: lerp(-11, 12, up), u: lerp(-14, -16, up) };
        p.hR = hang(p.lean, p.side, 1, -0.2, 0.16); [p.wy, p.wp] = tipDown(R, 1.3 + sx * 0.08, 60);
        p.gnd = [[-9, 10], [10, -9]];
        if (this.two) { p.vy = 0; p.vp = 0.9; }
        hot = 0.5 + 0.5 * up;
        break;
      }
      case 'reel': p = keyPose(t, [[0, { crouch: 8, fwd: 6, lean: 0.7, twist: 0.5, head: -0.6, hR: hnd(8, 20, -4), wy: 1.6, wp: 0.2, hL: hnd(10, -18, 2), gnd: [[14, 9], [-8, -9]], k: 4 }], [0.5, { crouch: 18, fwd: 3, lean: 0.62 + br * 0.03, head: -0.5, hR: hnd(16, 8, -10), wy: 0.1, wp: -0.9, hL: hnd(9, -12, -14), gnd: [[12, 9], [-9, -9]], k: 1.4 }]]); break;
      case 'sink': p = { crouch: 17 * ease(0, 0.3), lean: 0.4, head: -0.3, hR: hnd(10, 5, -2), hL: hnd(10, -5, -2), wy: 0.1, wp: -1.4, k: 1.6 }; break;
      case 'under': p = VP.erupt.G; break;
      case 'turn': p = t < 0.7 ? { crouch: 13, lean: 0.6, head: -0.5, hR: hnd(6, 14, -14), wy: 1, wp: -0.7, hL: hnd(8, -10, -6), k: 1.2 } : t < 1.9 ? { crouch: -1, lean: -0.22, head: 0.4, hR: hnd(0, 24, 5), wy: 1.2, wp: 0.5 + Math.sin(now * 40) * 0.03, hL: hnd(0, -24, 5), k: 1.8 } : { lean: 0.14, k: 1 }; hot = ease(0.3, 0.8); break;
      case 'vowGo': p = t < 1.5 ? { crouch: 4, lean: 0.2, hR: hnd(14, 3, 13), hL: hnd(13, -3, 17), wy: 0, wp: -1.42, k: 1.4 } : V_VOW; hot = 1; break;
      case 'vow': { const q = 1 - this.check_left(); p = { ...V_VOW, lean: 0.3 + Math.sin(now * 30) * 0.012 * (1 + q), head: -0.4 + q * 0.5, k: 1.2 }; break; }
      case 'rain': p = { crouch: 0, lean: -0.12, head: 0.2, hR: hnd(10, 8, 22), hL: hnd(2, -20, -4), wy: 0, wp: 1.5 + Math.sin(now * 8) * 0.05, gnd: [[-7, 9], [8, -9]], k: 1.4 }; hot = 1; break;
      case 'turn3': p = t < 0.95 ? { crouch: 18 * ease(0.1, 0.8), lean: 0.6 * ease(0.1, 0.8), twist: -0.2, head: -0.2, hR: hnd(2, 18, -14), wy: 1.6, wp: -0.5, hL: hnd(14, -12, -20), vy: 0, vp: -1.5, gnd: [[-8, 9], [9, -9]], k: 1.4 }
        : t < 2 ? { crouch: -1, lean: -0.16, head: 0.3, hR: hnd(3, 24, 6), wy: 1, wp: 0.7, hL: hnd(3, -24, 6), vy: -1, vp: 0.7, k: 2.2 } : { lean: 0.14, k: 1 }; hot = ease(0.6, 1); break;
      case 'clashGo': p = t < 0.8 ? { crouch: 5, lean: 0.1, fwd: -3, twist: 0.3, hR: hnd(6, 19, -6), wy: 1.4, wp: 0, hL: hnd(4, -18, -4), k: 2 } : { ...VP.draw.G, k: 1 }; hot = ease(0.8, 1.4); break;
      case 'down': {
        // down on one knee, holding on to Vigil; at the end he forces himself up
        const up = ease(this.downT - 0.5, this.downT), q = t < 0.14;
        p = q ? { crouch: 6, fwd: -6, lean: -0.3, head: 0.6, twist: 0.4, hR: hnd(2, 23, 10), wy: 1.4, wp: 0.9, hL: hnd(2, -22, 8), k: 4.5 }
          : this.downKind === 'disarmed' ? { crouch: 24, lean: 0.5 + br * 0.05, side: -0.1, head: -0.5, hR: hnd(9, 18, -20), wy: 0, wp: 0, hL: hnd(13, -13, -22), gnd: [[-11, 9], [10, -10]], k: 1.3 }
            : { crouch: 22 - up * 18, lean: 0.4 - up * 0.2 + br * 0.04, side: 0.12 - up * 0.1, twist: -0.1, head: -0.42 + up * 0.4, hR: hnd(19, 11, 1 - up * 4), wy: 0.15, wp: -1.2, hL: hnd(6, -15, -17), gnd: [[-12, 9], [12, -10]], k: t < 0.4 ? 2.2 : 1.2 };
        hot = 0;
        break;
      }
      case 'dying': p = t < 0.6 ? { crouch: 8, fwd: -3, lean: 0.2 + Math.sin(t * 9) * 0.1, side: Math.sin(t * 7) * 0.12, head: -0.4, hR: hnd(13, 8, -6), wy: 0.2, wp: -1, hL: hnd(4, -16, -8), k: 1.5 } : { ...V_KNEEL, k: t < 1 ? 1.5 : 0.9, head: lerp(-0.1, -0.6, ease(1.2, 3)) }; hot = 0; break;
      case 'corpse': p = { ...V_KNEEL, head: -0.6 }; hot = 0; break;
      default:
        p = fe.on ? vaelWalk(R, this.two) : vaelRest(R, this.two);
    }
    if (this.two && p.vy === undefined) Object.assign(p, V2);
    if (this.hurtT > 0 && !this.down) { const q = this.hurtT / 0.16; p.lean = (p.lean || 0) + this.hitF * 0.1 * q; p.side = (p.side || 0) + this.hitS * 0.1 * q; p.turn = (p.turn || 0) + this.hitS * 0.25 * q; }
    this.hot = chase(this.hot, hot, 9, dt);
    if (['idle', 'guard'].includes(st)) { const f = vaelFit(now); if (f.snap && f.id !== this.fitId) { this.fitId = f.id; Sfx.play('vaelArmour'); } }
    R.t = R.pose(p);
    R.update(dt);
    // Vigil's point drags sparks out of the floor as he walks
    if (st === 'idle' && fe.on && Math.random() < dt * 26) {
      const h = R.J.aR[2], v = R.J.w, e = { x: h.x + v.x * 56 * AU, y: h.y + v.y * 56 * AU };
      FX.bit(e.x, e.y, { z: 2, vx: rand(-60, 60), vy: rand(-40, 40), vz: rand(40, 160), life: 0.35, cols: DUSK_BITS });
      if (Math.random() < 0.1) Sfx.play('vaelDrag');
    }
  }
  check_left() { return this.check ? this.check.left / this.check.time : 1; }

  // ------------------------------------------------------------ drawing

  // The dark creeps over the floor round him, under every warning.
  drawDark(ctx) {
    const k = (1 - this.dark) * clamp(1 - this.z / 160, 0, 1) * (this.hidden ? 0 : 1 - clamp(this.depth * 2, 0, 1));
    if (k < 0.05) return;
    const L = PixLayer.begin(ctx), t = Math.floor(G.time * 12) / 12, N = 13;
    for (const [size, a] of [[1, 90], [0.66, 120]]) {
      const pts = [];
      for (let i = 0; i < N * 3; i++) {
        // thin fingers that reach out and draw back, one after another
        const f = i % 3, n = Math.floor(i / 3), reach = f === 1 ? 92 + Math.sin(t * 0.9 + n * 2.4) * 20 + hash2(n, 14) * 22 : 48 + Math.sin(t * 0.7 + i) * 4;
        const q = (n + [0.16, 0.5 + Math.sin(t * 0.6 + n * 1.7) * 0.22, 0.84][f]) / N * TAU, r = reach * size * k;
        pts.push([scrX(this.x + Math.cos(q) * r, 0) * ART_S, scrY(0, this.y + Math.sin(q) * r) * ART_S]);
      }
      L.poly(pts, packRGB(2, 2, 5, a));
    }
    L.end();
  }

  drawGround(ctx) {
    const s = this.state;
    this.drawDark(ctx);
    if (this.depth > 0.02 || this.hidden) {
      const r = 74 * (this.hidden ? 1 : smooth(Math.min(1, this.depth * 2.2)));
      drawPool(ctx, { x: this.x, y: this.y, seed: 2 }, r, '#e8b860', '#0a0710', '#020104', '#8a6a3a');
    }
    // Sworn Circle: its ring while he draws it, and its burning edge once it is lit
    if (s === 'circleGo' && this.ringAt) Shape.draw(ctx, Shape.band(this.ringAt.x, this.ringAt.y, 0, TAU, VAEL.circle.r - VAEL.circle.edge, VAEL.circle.r + VAEL.circle.edge), clamp(this.t / VAEL.circle.tell, 0, 1));
    if (this.circle) Shape.draw(ctx, Shape.band(this.circle.x, this.circle.y, 0, TAU, this.circle.r - VAEL.circle.edge, this.circle.r + VAEL.circle.edge), 1);
    if (s === 'swing') {
      const S = this.S, k = clamp(this.t / this.T, 0, 1), next = VAEL.swings[this.plan[this.si + 1]];
      for (const q of this.warn) Shape.draw(ctx, q, k, S.blue ? '90,170,255' : undefined);
      if (next && !this.clash) {
        // roughly where the one after will fall
        const f = { ...this.to, r: this.r }, tg = this.target(), a = next.turn === 0 || next.still ? this.aim : dist(f, tg) > 20 ? angTo(f, tg) : this.aim, to = this.landing(next, f, a, tg);
        for (const q of this.big(next.warn ? next.warn(this, to.x, to.y, a) : next.shapes(this, to.x, to.y, a, f), next)) Shape.draw(ctx, q, 0, undefined, 'next');
      }
    }
    if (s === 'rain') {
      let n = 0;
      for (const q of this.rows) {
        if (q.done || !q.shapes || this.t < q.at - 1) continue;
        for (const h of q.shapes) if (this.t >= q.at) Shape.draw(ctx, h, (this.t - q.at) / 1.5); else Shape.draw(ctx, h, 0, undefined, 'next');
        if (++n >= 3) break;
      }
    }
  }

  draw(ctx, alpha = 1) {
    const J = this.rig.lerpJ(alpha);
    if (!J || this.hidden) return;
    const s = this.state, S = this.S, blue = s === 'swing' && S.blue;
    let tint = null;
    if (this.flash > 0) tint = { color: this.flash > 0.5 ? '#ffffff' : '#ffe2c0', a: this.flash > 0.5 ? 1 : Math.min(0.2, this.flash * 4) };
    else if (blue) tint = { color: '#4aa8ff', a: 0.3 + Math.abs(Math.sin(this.t * 22)) * 0.4 };   // the counter flash
    else tint = VaelRed.tint(this);   // (Red: a red cast over him)
    const opts = {
      rig: this.rig, ...this.lit, light: this.lit && this.lit.light && { ...this.lit.light, shade: this.lit.light.shade * 0.45 }, m: { lit: this.pips, halo: this.halo, fall: this.fallN, two: this.two, hot: Math.round(this.hot * 5) / 5, runes: this.runes, crack: this.parts.visor.broken, bare: this.parts.gauntlet.broken, dark: this.dark, sheath: this.sheath, plant: this.plant },
      alpha: s === 'corpse' && this.corpseFade !== undefined ? this.corpseFade : 1, tint,
      eyeBright: this.dark > 0.5 ? 0 : this.down ? 0.5 : 1.1 + this.flare * 0.8 + (this.act - 1) * 0.15,
      cue: [s, this.si, this.pips, this.locked ? 1 : 0, this.sheath ? 1 : 0, this.fallN, this.runes, s === 'swing' && this.t > this.T - 0.12 ? 1 + Math.floor((this.t - this.T + 0.12) / 0.04) : this.wasT < 0.12 ? -1 - Math.floor(this.wasT / 0.04) : 0].join('.'),
      fast: s === 'swing' || this.wasT < 0.35 || this.spinT > 0 || ((s === 'down' || s === 'reel') && this.t < 0.4) || s === 'sink' || s === 'volley' || s === 'loose',
      jolt: G.hitstop > 0 && this.flash > 0 ? 1.5 : 0,
    };
    if (this.depth > 0.02) {
      // going down into the floor: only what is still above the pool
      const x = scrX(this.x, this.y), y = scrY(this.x, this.y), r = 74, M2 = ctx.getTransform(), drop = Math.round(this.depth * 230 * ART_S) / ART_S;
      ctx.save();
      ctx.beginPath(); ctx.rect(x - 400, y - 600, 800, 600); ctx.ellipse(x, y, r, r * TILT, 0, 0, Math.PI); ctx.clip();
      ctx.translate(0, drop);
      pixMon(ctx, J, G.settings.style, KITS.vael, opts);
      ctx.restore();
      ctx.setTransform(M2);
    } else pixMon(ctx, J, G.settings.style, KITS.vael, opts);
    if (this.check) drawCheckBar(ctx, this.check, J.head, 110);
  }
}

// the same choices as Ashfang
for (const f of ['go', 'once', 'target', 'lookAgain', 'choose']) Vael.prototype[f] = Ashfang.prototype[f];

// on one knee, both hands on the pommel of a planted Vigil
const V_KNEEL = { crouch: 22, lean: 0.36, head: -0.45, hR: { f: 18, s: 3, u: 0 }, hL: { f: 17, s: -3, u: 4 }, wy: 0, wp: -1.2, gnd: [[-12, 9], [12, -9]] };
const V_VOW = { crouch: 7, lean: 0.3, head: -0.4, hR: { f: 17, s: 3, u: -4 }, hL: { f: 16, s: -3, u: 0 }, wy: 0, wp: -1.25, gnd: [[-8, 10], [8, -10]] };

// ---------------------------------------------------------------- his shadow

// He fights as he did, two-handed and patient, with the same swings. The halo stays dark until he
// commits to one. A swing lands VS.lead seconds after its windup ends, where the blade really is.
const VS = { lead: 0.1, cols: ['#8a6cff', '#05030f', '#1a0e46', '#e4d8ff'], stab: ['#1a0e46', '#05030f', '#8a6cff', '#f4ecff'] };
function vaelCut(look, o) {
  return {
    look, wind: 0.5, lock: 0.6, dur: 0.34, rec: 0.55, weight: 2, cry: 'none', ...o,
    go(m, tg) { m.did = false; m.step = tg && o.step ? clamp(dist(m, tg) - m.r - tg.r - 50, 0, o.step) : 0; },
    run(m, k, dt) {
      if (m.t < VS.lead) m.go(m.step / VS.lead, dt);
      if (m.t < VS.lead || m.did) return;
      m.did = true;
      m.strike(o.shape(m), o.mult, { kb: o.kb || 260, stagger: o.stagger || 3, tier: 3 });
      swingSlash(m, look, m.x, m.y, m.lungeAng, look === 'thrust' ? { cols: VS.stab } : { cols: VS.cols, r: 190 });
      Sfx.play('vaelCut', o.heavy ? 2 : 0); Cam.shake(o.heavy ? 8 : 4, 0.2);
      if (o.fx) o.fx(m);
    },
  };
}

Object.assign(KITS.vael, {
  body: 'brute', boss: true,
  def: { hp: 620, r: 36, s: 2, speed: 205, dmg: 24, xp: 0, soul: 0, armor: true, heavy: true },
  roam: { near: 70, far: 150, circle: 0.3, back: 0.4, face: true }, turn: 5, turnAim: 9, spawnT: 0.8, fallT: 1.2, flairT: 1.6,
  gore: DUSK_BITS, hue: ['#e8b860', '#fff0c4', '#07040c'],
  voice: { tell: 'vaelGlint', attack: 'vaelLeap', none: 'vaelStep', yelp: 'vaelParry', die: 'vaelSink' },
  step() { Sfx.play('vaelStep'); },
  init(m) { Object.assign(m.m, { halo: 0, lit: 0, hot: 0, sheath: false }); },
  tick(m, dt) {
    const on = ['windup', 'strike'].includes(m.state) || !!m.sig;
    m.m.halo = on ? Math.min(1, m.m.halo + dt * 5) : Math.max(0, m.m.halo - dt * 1.6);
    m.m.hot = !on ? 0.2 : m.glint ? 1 : 0.6;
    m.m.lit = m.sig ? 7 : (m.state === 'windup' && m.glint) || m.state === 'strike' ? 3 : 0;
    m.m.sheath = m.state === 'windup' && m.mv === 'draw';
  },
  moves: {
    sweep: vaelCut('right', { range: [0, 190], step: 80, mult: 0.9, shape: m => Shape.cone(m.x, m.y, m.lungeAng, 2.4, 185) }),
    back: vaelCut('left', { range: [0, 190], step: 80, mult: 0.9, shape: m => Shape.cone(m.x, m.y, m.lungeAng, 2.4, 185) }),
    thrust: vaelCut('thrust', { range: [60, 270], step: 110, mult: 1.1, shape: m => Shape.lane(m.x, m.y, m.lungeAng, 225, 72) }),
    fell: vaelCut('over', {
      range: [40, 220], step: 90, wind: 0.62, rec: 0.75, mult: 1.4, weight: 1.5, heavy: true, stagger: 5, kb: 340,
      shape: m => { const p = m.ahead(112); return Shape.circle(p.x, p.y, 84); },
      fx(m) { const p = m.ahead(112); FX.crack(p.x, p.y, 74); FX.dust(p.x, p.y, 10, null, { speed: 220, size: 9 }); Sfx.play('thud', 1.7); },
    }),
    // through everything between him and a spot beyond it
    draw: {
      look: 'draw', range: [130, 430], wind: 0.7, lock: 0.7, dur: 0.4, rec: 0.6, weight: 1.6, cry: 'none',
      len: m => clamp((m.aimD || 300) + 130, 260, 520),
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, KITS.vael.moves.draw.len(m), 92),
      start() { Sfx.play('vaelSheathe'); },
      go(m) { m.did = false; m.len = KITS.vael.moves.draw.len(m); },
      run(m, k, dt) {
        if (m.t < VS.lead) { m.go(m.len / VS.lead, dt); keepInRoom(m); return; }
        if (m.did) return;
        m.did = true;
        const a = m.lungeAng, d = Math.hypot(m.x - m.sx, m.y - m.sy);
        m.strike(Shape.lane(m.sx, m.sy, a, d + 50, 92), 1.5, { kb: 300, stagger: 5, tier: 3 });
        FX.slash({ x: m.sx, y: m.sy, ang: a, z: 74, thrust: true, w: 24, len: d + 70, sweep: 0.05, life: 0.32, cols: VS.stab });
        FX.cut((m.sx + m.x) / 2, (m.sy + m.y) / 2, 62, Math.atan2(Math.sin(a) * TILT, Math.cos(a)), d, 4, { c: '#b49cff', dark: '#05030f', life: 0.26 });
        shadeStreak({ x: m.sx, y: m.sy }, m);
        Sfx.play('vaelDash'); Cam.shake(7, 0.2);
      },
    },
  },
  pose(m, st, t, x) {
    const fe = m.rig.feet, br = Math.sin(x.now * 1.7), look = m.move && m.move.look;
    if (st === 'spawn') return { ...V_KNEEL, head: -0.5 + Math.min(0.7, t), lean: 0.36 - Math.min(0.2, t * 0.3), k: t < 0.1 ? 6 : 1 };
    if (st === 'windup') { const W = m.windDur(); return vaelSwing(look, t - W - VS.lead, W + VS.lead, 0, x.now); }
    if (st === 'strike') return vaelSwing(look, t - VS.lead, 1, 0, x.now, true);
    if (st === 'recover') return t < 0.18 ? { ...vaelSwing(look, 0.3, 1, 0, x.now, true), k: 1.4 } : vaelReel(m.rig, false, clamp((t - 0.18) / 0.4, 0, 1));
    // between fights he plants Vigil and waits
    if (st === 'flair') return { ...V_VOW, crouch: 0, lean: 0.06, head: -0.1 + br * 0.03, hR: hnd(15, 3, -9), hL: hnd(14, -3, -5), gnd: [[0, 8], [0, -8]], k: 1.2 };
    return fe.on ? vaelWalk(m.rig) : vaelRest(m.rig);
  },
  // He goes down on one knee, and the light goes out of him.
  dead(m, D) { return D.landed || D.kind === 'crumple' ? { ...V_KNEEL, head: -0.6, k: 1.2 } : null; },
  deadStep(m, D) { m.m.dark = clamp((D.t - 0.5) / 0.5, 0, 1); m.m.halo = Math.max(0, m.m.halo - 0.02); },
});

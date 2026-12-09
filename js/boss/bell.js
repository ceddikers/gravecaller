'use strict';
// The Bell Warden (the Drowned Chapel): how he fights. How he looks is in boss/bell-model.js.
//
// The question the fight asks: "near him, or far from him?" The chain tells the truth. When he lets it
// out, the danger is far away; when he gathers it in, the danger is close. Every time the bell strikes,
// a ring runs out over the water, and the note says how fast: deep is slow, high is quick.
//
// Like Vael, almost everything he does is a list of strikes (BELL.strikes): each is warned of, locks
// its aim, and lands, and the one after it shows as an outline. Their poses are in BP. Where the bell
// is during each one is in the pose too, as bl: an angle from where he faces, how far out, and how high.

const BELL_COLS = ['#f4fff8', '#7ce8cc', '#1f5a5c'], BRASS_COLS = ['#fff6c8', '#e0a840', '#5a3414'];
const BELL_SLASH = ['#0a2a2e', '#2c8c84', '#8ff0d4', '#f4fffa'];
const BELL_U = (BELL_H + 1) / ART_S;      // how tall the bell is, in ground units
const PEND = { wait: 1.1, out: 560, low: 360, reach: 62, half: 2.2, passes: 7, rise: 150, dmg: 26, turn: 0.62 };

// The bell on its side, rolling. Like any cone, it goes round in a circle, with its crown to the middle.
const ROLL = { tell: 1.35, time: 2.7, half: 62, least: 165, most: 265, dmg: 22, shove: 620 };
// where a throw comes down: on whoever he is fighting, as far as the chain reaches
function castAt(b, x, y, a) {
  const d = Math.min(clamp(dist({ x, y }, b.target()), 200, 480), Math.max(120, pitRay(x, y, a, 60)));
  return Shape.circle(x + Math.cos(a) * d, y + Math.sin(a) * d, 112);
}
// How much bigger his blows (and their warnings) are than they first were (bigger() in framework.js). A blow
// marked fit is built at its full size already: the whirl's three rings, which must still meet edge to edge,
// and the haul, whose lane runs exactly to where the bell lies.
const BELL_REACH = 1.18;
// how far out each turn of the whirl reaches, and where the bell is on it
const WHIRL = [[0, 185, 125], [185, 325, 255], [325, 470, 395]].map(w => w.map(v => v * BELL_REACH));
const whirl = (i, next = 0.95) => ({ look: 'whirl', ring3: i, tell: 1.3, next, lock: 0.3, still: true, dmg: 20, rec: 1.15, free: true, area: true, fit: true, down: true, push: 520, shapes: (b, x, y) => [i ? Shape.band(x, y, 0, TAU, WHIRL[i][0], WHIRL[i][1]) : Shape.circle(x, y, WHIRL[0][1])] });
// The skimming bell: bowled flat along the water, it touches down three times, each further out, the
// splashes edge to edge. Where the wall comes first, it stops there. Without his drum there is only chain
// enough for the first.
const SKIM = { at: [150, 320, 490], r: 72, wall: 50 };
function skimAt(b, x, y, a) {
  const room = pitRay(x, y, a, SKIM.wall), n = b.parts && b.parts.reel.broken ? 1 : 3, out = [];
  for (let i = 0; i < n; i++) if (!i || SKIM.at[i] + SKIM.r * 0.4 < room) { const d = Math.min(SKIM.at[i], Math.max(SKIM.r, room - SKIM.r * 0.4)); out.push(Shape.circle(x + Math.cos(a) * d, y + Math.sin(a) * d, SKIM.r)); }
  return out;
}
// The answering bells: the chapel's own bells, drowned under the floor, ring back to his. The first comes up
// under whoever he is fighting as his foot comes down; the others follow them. wait: how long each is marked.
// New in v0.35.0 (docs/plan/10): four moves about what he is: the hours, the drowned bells, the chain, the water.
// Quarter Hours: four tolls, a quarter turn each time, each ringing a quarter of the floor. r: how far a quarter reaches.
const QTR = { r: 560 };
function qtrAt(b, x, y, a, i) { if (!i) b.qtrA = a; return Shape.cone(x, y, (b.qtrA ?? a) + (b.qtrWay || 1) * i * Math.PI / 2, Math.PI / 2, QTR.r); }
// The Drowned Choir: the bells under the floor ring in rows that march away from him. every: seconds between rows.
// first, step: where the first row is and how far apart they are. apart: between bells in a row. One bell in three is
// silent, and the silent one moves along a place with each row.
const CHOIR = { every: 0.5, first: 180, step: 150, apart: 176, r: 76, rows: 7 };
// Chain Line: after a cast, the chain lies taut to the bell and he heaves it sideways. span: how far round it sweeps.
const HEAVE = { span: 1.9 };
function heaveAt(b, x, y, a) { const R = b.castTo ? dist({ x, y }, b.castTo) + 70 : 430; return Shape.band(x, y, a - HEAVE.span / 2, HEAVE.span, 70, R); }
const ANSWER = { r: 80, wait: 1.2, every: 0.5, more: 2, dmg: 18 };
function answerAt(b) {
  const t = b.target(), q = { x: t.x, y: t.y, r: ANSWER.r * BELL_REACH };
  pitClamp(q, 10);
  return Shape.circle(q.x, q.y, ANSWER.r);
}

const BELL = {
  // might: how hard everything he does hits. reach: how much bigger his blows are (see BELL_REACH). pace: how
  // much quicker his wind-ups are (never under 1.2 s for those that cover the floor round him: area). grit: how
  // much of what he takes goes into his stagger bar. link: how far into his recovery he can go straight on to
  // the next move of a set (hold: never)
  hp: 15500, r: 60, speed: 125, might: 1.1, reach: BELL_REACH, pace: 0.92, grit: 0.85, link: 0.5,
  // As in VAEL.swings. Also: ring: sends out a ring at this speed. push: how far the hunter is shoved (shove does
  // that too, and shoves the others harder). down: true knocks him down, false never does. arc: the bell sweeps across, hitting
  // as it passes. free: the bell is off his arm (in his second act, so nothing guards his front).
  strikes: {
    toll: { look: 'toll', tell: 1, next: 1, lock: 0.3, step: 70, rush: 0.16, turn: 1, dmg: 20, rec: 1, ring: 340, free: true, push: 500, shapes: (b, x, y, a) => [Shape.circle(x + Math.cos(a) * 112, y + Math.sin(a) * 112, 96)] },
    tollF: { look: 'toll', tell: 1, next: 0.95, lock: 0.3, step: 60, rush: 0.16, turn: 1, dmg: 20, rec: 1, ring: 500, free: true, push: 500, shapes: (b, x, y, a) => [Shape.circle(x + Math.cos(a) * 112, y + Math.sin(a) * 112, 96)] },
    tollS: { look: 'toll', tell: 1.1, next: 1.1, lock: 0.3, step: 60, rush: 0.16, turn: 1, dmg: 20, rec: 1, ring: 235, free: true, push: 500, shapes: (b, x, y, a) => [Shape.circle(x + Math.cos(a) * 112, y + Math.sin(a) * 112, 96)] },
    long: { look: 'long', tell: 1.35, next: 1.25, lock: 0.4, turn: 0.8, dmg: 24, rec: 1.1, arc: 0.4, free: true, area: true, down: true, push: 520, shapes: (b, x, y, a) => [Shape.band(x, y, a, 3.5, 225, 430)] },
    short: { look: 'short', tell: 1.1, next: 1.1, lock: 0.3, spin: true, dmg: 22, rec: 1, free: true, area: true, down: true, push: 520, shapes: (b, x, y) => [Shape.circle(x, y, 225)] },
    jabR: { look: 'jabR', tell: 0.6, next: 0.5, lock: 0.2, step: 90, rush: 0.12, turn: 0.9, dmg: 14, rec: 0.6, bare: true, shapes: (b, x, y, a) => [Shape.cone(x, y, a, 1.35, 185)] },
    jabL: { look: 'jabL', tell: 0.6, next: 0.52, lock: 0.2, step: 80, rush: 0.12, turn: 0.9, dmg: 14, rec: 0.6, bare: true, shapes: (b, x, y, a) => [Shape.cone(x, y, a, 1.35, 185)] },
    // the trap: it hangs a long time before it falls
    hammer: { look: 'hammer', tell: 1.5, next: 1.5, lock: 0.42, step: 70, rush: 0.14, turn: 0.5, dmg: 26, rec: 1.5, bare: true, down: true, push: 520, shapes: (b, x, y, a) => [Shape.circle(x + Math.cos(a) * 118, y + Math.sin(a) * 118, 108)] },
    rush: { look: 'rush', tell: 1, next: 1, lock: 0.4, dash: 470, rush: 0.36, dmg: 18, rec: 1, shove: 820, bare: true, shapes: (b, x, y, a, f) => [Shape.lane(f.x, f.y, a, dist(f, { x, y }) + 80, 136)] },
    peal: { look: 'peal', tell: 1.6, next: 1.6, lock: 0.4, step: 60, rush: 0.16, turn: 0.8, dmg: 32, rec: 1.3, ring: 400, blue: true, free: true, down: true, push: 520, shapes: (b, x, y, a) => [Shape.circle(x + Math.cos(a) * 124, y + Math.sin(a) * 124, 150)] },
    // thrown to the end of its chain; then he hauls it home along the floor. drag: how long that takes
    cast: { look: 'cast', tell: 1.35, next: 1.25, lock: 0.5, turn: 1, dmg: 22, rec: 0.9, free: true, push: 500, shapes: (b, x, y, a) => [castAt(b, x, y, a)] },
    haul: { look: 'haul', tell: 1, next: 1, lock: 0.95, turn: 0, still: true, dmg: 22, rec: 1.1, free: true, drag: 0.36, shove: 560, fit: true, shapes: (b, x, y) => { const c = b.S && ['cast', 'skim'].includes(b.S.look) ? b.shapes[b.shapes.length - 1] : b.castTo || b.bell, a = angTo({ x, y }, c); return [Shape.lane(x + Math.cos(a) * 46, y + Math.sin(a) * 46, a, Math.max(60, dist({ x, y }, c) - 46 + 60), 124 * BELL.reach)]; } },
    // bowled low along the water, so that it skips: skip, when each splash lands after the first. Then hauled home
    skim: { look: 'skim', tell: 1.3, next: 1.2, lock: 0.42, turn: 0.9, dmg: 20, rec: 0.9, free: true, skip: [0, 0.19, 0.38], ring: 300, shove: 380, shapes: skimAt },
    // a great foot raised out of the water and brought down: the drowned bells under the floor answer, the first
    // under the hunter at once, the rest after them (ANSWER). He stays bent, listening, until they have all rung
    answer: { look: 'answer', tell: 1.3, next: 1.15, lock: 0.45, still: true, turn: 0.6, dmg: 18, rec: 2.05, hold: true, free: true, echo: true, shapes: b => [answerAt(b)] },
    // round and round his head, the chain let out or taken in a length at a time
    near3: whirl(0), mid3: whirl(1), far3: whirl(2),
    // with the clapper in his hand and the bell on his arm
    maceR: { look: 'maceR', tell: 0.8, next: 0.8, lock: 0.28, step: 110, rush: 0.16, turn: 1, dmg: 20, rec: 0.8, shapes: (b, x, y, a) => [Shape.cone(x, y, a, 2.2, 240)] },
    maceL: { look: 'maceL', tell: 0.8, next: 0.78, lock: 0.28, step: 100, rush: 0.16, turn: 1, dmg: 20, rec: 0.8, shapes: (b, x, y, a) => [Shape.cone(x, y, a, 2.2, 240)] },
    maceO: { look: 'maceO', tell: 1, next: 1.05, lock: 0.34, step: 110, rush: 0.18, turn: 0.8, dmg: 28, rec: 1.4, ring: 300, down: true, push: 520, shapes: (b, x, y, a) => [Shape.circle(x + Math.cos(a) * 150, y + Math.sin(a) * 150, 112)] },
    spin: { look: 'spin', tell: 1, next: 1, lock: 0.3, spin: true, dmg: 24, rec: 1, area: true, down: true, push: 520, shapes: (b, x, y) => [Shape.circle(x, y, 240)] },
    bash: { look: 'bash', tell: 1.15, next: 1.15, lock: 0.34, dash: 300, rush: 0.2, dmg: 26, rec: 1.1, blue: true, shove: 700, shapes: (b, x, y, a, f) => [Shape.lane(f.x, f.y, a, dist(f, { x, y }) + 110, 150)] },
    // (Quarter Hours: the same toll, standing, turning a quarter each time, each sooner than the last)
    qtr0: { look: 'toll', tell: 1.1, next: 1.1, lock: 0.3, still: true, turn: 0, dmg: 20, rec: 1, free: true, area: true, fit: true, qtr: 0, push: 500, shapes: (b, x, y, a) => [qtrAt(b, x, y, a, 0)] },
    qtr1: { look: 'toll', tell: 0.9, next: 0.9, lock: 0.3, still: true, turn: 0, dmg: 20, rec: 1, free: true, area: true, fit: true, qtr: 1, push: 500, shapes: (b, x, y, a) => [qtrAt(b, x, y, a, 1)] },
    qtr2: { look: 'toll', tell: 0.78, next: 0.78, lock: 0.3, still: true, turn: 0, dmg: 20, rec: 1, free: true, area: true, fit: true, qtr: 2, push: 500, shapes: (b, x, y, a) => [qtrAt(b, x, y, a, 2)] },
    qtr3: { look: 'toll', tell: 0.66, next: 0.66, lock: 0.3, still: true, turn: 0, dmg: 20, rec: 1.3, free: true, area: true, fit: true, qtr: 3, push: 500, shapes: (b, x, y, a) => [qtrAt(b, x, y, a, 3)] },
    // Slack Water: the bell driven mouth-down into the water and held. pull: how fast everything is drawn in to it
    // while he holds; then it comes up, and the water goes out again in two waves (ring, and a slower one after it)
    slack: { look: 'peal', tell: 1.8, next: 1.8, lock: 0.4, step: 40, rush: 0.16, turn: 0.8, dmg: 22, rec: 1.3, ring: 460, pull: 175, free: true, down: true, push: 520, shapes: (b, x, y, a) => [Shape.circle(x + Math.cos(a) * 124, y + Math.sin(a) * 124, 118)] },
    // The Drowned Choir: his foot comes down as for the Answer, and then the rows march (updateChoir)
    choir: { look: 'answer', tell: 1.3, next: 1.15, lock: 0.45, still: true, turn: 0.6, dmg: 18, rec: 1.7, hold: true, free: true, choir: true, shapes: b => [answerAt(b)] },
    // Chain Line: the chain, lying where the cast left it, heaved round sideways
    heave: { look: 'long', tell: 1.2, next: 1.15, lock: 0.4, turn: 0, dmg: 24, rec: 1.2, arc: 0.5, free: true, area: true, fit: true, shove: 480, shapes: (b, x, y, a) => [heaveAt(b, x, y, a)] },
    dong: { look: 'dong', tell: 1, next: 1.15, lock: 0.3, still: true, dmg: 18, rec: 0.9, ring: 340, push: 500, shapes: (b, x, y) => [Shape.circle(x, y, 118)] },
    dongF: { look: 'dong', tell: 1, next: 1.1, lock: 0.3, still: true, dmg: 18, rec: 0.9, ring: 500, push: 500, shapes: (b, x, y) => [Shape.circle(x, y, 118)] },
    dongS: { look: 'dong', tell: 1, next: 1.2, lock: 0.3, still: true, dmg: 18, rec: 0.9, ring: 235, push: 500, shapes: (b, x, y) => [Shape.circle(x, y, 118)] },
  },
  moves: {
    toll1: ['toll'], toll2: ['toll', 'tollF'], toll3: ['tollS', 'tollF', 'toll'],
    long: ['long'], short: ['short'], ls: ['long', 'short'], sl: ['short', 'long'], lsl: ['long', 'short', 'long'],
    punch: ['jabR', 'jabL', 'hammer'], rush: ['rush'], peal: ['peal'],
    cast: ['cast', 'haul'], castS: ['cast', 'haul', 'short'], skim: ['skim', 'haul'], answer: ['answer'], rushS: ['rush', 'short'], out3: ['near3', 'mid3', 'far3'], in3: ['far3', 'mid3', 'near3'],
    mace: ['maceR', 'maceL', 'maceO'], sweep: ['maceR', 'spin'], bash: ['bash'],
    dong1: ['dong'], dong2: ['dongS', 'dongF'], dong3: ['dong', 'dongF', 'dongS'],
    midnight: ['dongS', 'dong', 'dongF', 'dongS', 'dongF', 'dong'],
    qhours: ['qtr0', 'qtr1', 'qtr2', 'qtr3'], slack: ['slack'], choir: ['choir'], line: ['cast', 'heave'],
  },
  // (Outside the Red Chapel not all of these come at once: MOVE_DEAL in framework.js holds some back to his second act, and
  // others until he has been beaten once.)
  acts: [
    { name: 'The Hours', gate: 0.52, slow: 13, sets: [['toll1'], ['short'], ['cast'], ['skim'], ['slack'], ['punch', 'long'], ['peal'], ['qhours'], ['line'], ['answer'], ['out3', 'toll1'], ['rushS'], ['toll2', 'short'], ['ls', 'skim'], ['hurl', 'punch', 'rush', 'punch', 'fetch'], ['castS'], ['answer', 'punch'], ['peal'], ['in3', 'rush'], ['toll3'], ['sl', 'punch'], ['rush', 'cast'], ['skim', 'toll2'], ['peal', 'toll2']] },
    { name: 'The Clapper', gate: 0, slow: 12, sets: [['mace'], ['bash'], ['choir', 'mace'], ['roll', 'mace'], ['answer', 'bash'], ['dong2', 'bash'], ['sweep', 'skim'], ['in3'], ['qhours', 'bash'], ['slack', 'sweep'], ['line', 'dong1'], ['peal'], ['mace', 'dong1'], ['cast', 'bash'], ['hurl', 'sweep', 'rush', 'mace', 'fetch'], ['lsl'], ['dong3', 'answer'], ['roll', 'sweep', 'rush'], ['bash', 'sweep'], ['skim', 'mace'], ['peal'], ['out3', 'dong1'], ['sl', 'dong2']] },
  ],
  gap: [[0.45, 0.75], [0.35, 0.6]],     // by act
  check: { time: 6.6, tolls: [0.35, 1.95, 3.55, 5.15], flood: 15 },
  floor: 0.4,      // he can't be brought lower than this before his second act
  last: 0.2,
  guard: 1.25,
};

// ---------------------------------------------------------------- poses

// G, S: as in VP (boss/vael.js). bl: where the bell is. m: the way its mouth faces, forward, to his
// right and up (left out: it hangs, and swings as it moves). bk: how fast it gets there.
const BP = {
  // hauled up over his head by its chain, and brought down mouth first
  toll: {
    G: { crouch: -1, fwd: -4, lean: -0.12, head: 0.12, hR: hnd(5, 9, 24), hL: hnd(6, -8, 21), gnd: [[-9, 13], [10, -13]], bl: [0, 34, 235], m: [0.15, 0, -1], bk: 7 },
    S: [[-0.13, { crouch: 3, fwd: 4, lean: 0.36, hR: hnd(20, 7, 18), hL: hnd(19, -7, 16), gnd: [[11, 13], [-10, -13]], bl: [0, 92, 200], m: [0.1, 0, -1], bk: 22, k: 4 }],
      [-0.03, { crouch: 11, fwd: 7, lean: 0.86, head: -0.2, hR: hnd(27, 6, -4), hL: hnd(26, -6, -6), gnd: [[13, 13], [-11, -13]], bl: [0, 112, BELL_U], m: [0, 0, -1], bk: 60, k: 5 }]],
  },
  // lets the chain run out along the floor, then hauls the whole length of it round
  long: {
    G: { crouch: 5, fwd: -5, shift: 3, lean: 0.36, twist: 0.85, side: 0.16, turn: -0.6, hR: hnd(-4, 25, -12), hL: hnd(13, 2, -14), gnd: [[-13, 15], [11, -13]], bl: [2.05, 305, BELL_U * 0.72], m: [-0.4, 0.75, -0.5], bk: 4.5 },
    S: [[-0.04, { crouch: 6, fwd: 5, lean: 0.4, twist: 0.1, hR: hnd(23, 18, -8), hL: hnd(22, -4, -10), gnd: [[10, 14], [-11, -13]], k: 4 }],
      [0.18, { crouch: 7, fwd: 7, lean: 0.46, twist: -0.6, side: -0.14, hR: hnd(24, -4, -8), hL: hnd(15, -18, -9), gnd: [[12, 14], [-11, -13]], k: 4 }],
      [0.34, { crouch: 7, fwd: 6, lean: 0.44, twist: -1, side: -0.2, turn: 0.5, hR: hnd(12, -17, -8), hL: hnd(0, -26, -10), gnd: [[12, 14], [-11, -13]], k: 3 }]],
  },
  // chain gathered up in both fists, the bell tight against him; then round once
  short: {
    G: { crouch: 9, fwd: -2, lean: 0.4, twist: 0.8, side: 0.1, turn: -0.5, hR: hnd(5, 20, -7), hL: hnd(13, 8, -5), gnd: [[-10, 15], [10, -14]], bl: [0.95, 62, 120], m: [0.2, 0.7, -0.6], bk: 7 },
    S: [[-0.16, { crouch: 8, lean: 0.3, twist: -0.2, side: -0.1, hR: hnd(22, 12, 0), hL: hnd(21, -2, 0), gnd: [[-9, 15], [9, -14]], k: 4 }],
      [0.2, { crouch: 9, lean: 0.42, twist: -0.7, hR: hnd(14, -10, -6), hL: hnd(2, -24, -10), gnd: [[-12, 15], [12, -14]], k: 2.6 }]],
  },
  // swings it back low behind him with both hands, then heaves it, and follows it with his whole body
  cast: {
    G: { crouch: 8, fwd: -7, lean: 0.12, twist: 1.05, side: 0.2, head: 0.16, turn: -0.75, hR: hnd(-15, 20, -13), hL: hnd(2, 13, -14), gnd: [[-15, 14], [13, -14]], bl: [2.75, 150, BELL_U * 0.9], m: [-0.7, 0.3, -0.5], bk: 5 },
    S: [[-0.3, { crouch: 2, fwd: 5, lean: 0.1, twist: -0.2, hR: hnd(20, 13, 14), hL: hnd(18, 1, 10), gnd: [[-12, 14], [13, -13]], k: 4.5 }],
      [-0.14, { crouch: 3, fwd: 10, lean: 0.5, twist: -0.7, side: -0.14, head: 0.3, turn: 0.4, hR: hnd(29, 4, 12), hL: hnd(4, -24, -6), gnd: [[-14, 13], [17, -13]], k: 4 }]],
  },
  // sits back on the chain with both fists on it, and runs it in hand over hand
  haul: {
    G: { crouch: 13, fwd: -9, lean: -0.16, head: 0.28, hR: hnd(24, 4, -6), hL: hnd(27, -3, -6), gnd: [[15, 13], [11, -14]] },
    S: [[-0.1, { crouch: 10, fwd: -10, lean: -0.42, twist: 0.4, head: 0.4, hR: hnd(7, 17, 2), hL: hnd(22, -4, -4), gnd: [[16, 13], [10, -14]], k: 5 }],
      [0.1, { crouch: 11, fwd: -9, lean: -0.36, twist: -0.4, head: 0.36, hR: hnd(21, 4, -4), hL: hnd(5, -18, 2), gnd: [[16, 13], [10, -14]], k: 5 }],
      [0.26, { crouch: 8, fwd: -10, lean: -0.5, twist: 0.5, head: 0.44, hR: hnd(4, 22, 4), hL: hnd(12, -12, -2), gnd: [[14, 13], [8, -14]], k: 5 }],
      [0.4, { crouch: 12, fwd: -2, lean: 0.4, twist: 0.2, hR: hnd(18, 8, -16), hL: hnd(17, -8, -16), gnd: [[11, 14], [-10, -14]], k: 2.6 }]],
  },
  // one arm straight up, his weight going round under it
  whirl: {
    G: { crouch: 3, lean: 0.02, head: 0.22, hR: hnd(6, 11, 29), hL: hnd(12, -20, 0), gnd: [[-10, 16], [10, -15]] },
    S: [[-0.16, { crouch: 10, lean: 0.34, side: 0.1, twist: -0.3, hR: hnd(17, 14, 17), hL: hnd(4, -25, -6), gnd: [[-12, 17], [12, -16]], k: 4 }],
      [0.12, { crouch: 7, lean: 0.2, side: -0.06, twist: 0.3, hR: hnd(9, 14, 25), hL: hnd(8, -23, -3), gnd: [[-11, 16], [11, -15]], k: 2.4 }]],
  },
  jabR: {
    G: { crouch: 5, fwd: -5, lean: 0.26, twist: 0.75, turn: -0.45, hR: hnd(-5, 21, -2), hL: hnd(19, -9, 2), gnd: [[-12, 13], [10, -13]] },
    S: [[-0.04, { crouch: 7, fwd: 9, lean: 0.46, twist: -0.75, turn: 0.4, hR: hnd(33, 9, -1), hL: hnd(4, -20, -4), gnd: [[14, 12], [-13, -13]], k: 5.5 }]],
  },
  jabL: {
    G: { crouch: 5, fwd: -4, lean: 0.26, twist: -0.75, turn: 0.45, hL: hnd(-5, -21, -2), hR: hnd(19, 9, 2), gnd: [[10, 13], [-12, -13]] },
    S: [[-0.04, { crouch: 7, fwd: 9, lean: 0.46, twist: 0.75, turn: -0.4, hL: hnd(33, -9, -1), hR: hnd(4, 20, -4), gnd: [[-13, 12], [14, -13]], k: 5.5 }]],
  },
  // fists locked over his head. He sways there, and you think it has already come
  hammer: {
    G: { crouch: -2, fwd: -6, lean: -0.3, head: 0.25, hR: hnd(-1, 4, 27), hL: hnd(-1, -4, 27), gnd: [[-11, 13], [11, -13]] },
    S: [[-0.12, { crouch: 4, fwd: 4, lean: 0.3, hR: hnd(21, 4, 18), hL: hnd(21, -4, 18), gnd: [[11, 13], [-11, -13]], k: 5 }],
      [-0.03, { crouch: 15, fwd: 8, lean: 1, head: -0.2, hR: hnd(27, 4, -12), hL: hnd(27, -4, -12), gnd: [[14, 13], [-12, -13]], k: 5.5 }]],
  },
  // scrapes a foot, then goes, left shoulder first
  rush: {
    G: { crouch: 9, fwd: -6, lean: 0.62, twist: 0.7, side: -0.1, head: 0.1, turn: -0.5, hR: hnd(-4, 22, -14), hL: hnd(12, -14, -2), gnd: [[-15, 13], [11, -13]] },
    S: [[-0.34, { crouch: 10, fwd: 8, lean: 0.95, twist: 0.95, side: -0.2, head: 0.35, turn: -0.7, hR: hnd(-6, 22, -16), hL: hnd(13, -10, -5), k: 4 }],
      [0.04, { crouch: 12, fwd: 5, lean: 0.7, twist: 0.4, hR: hnd(8, 24, -16), hL: hnd(14, -20, -8), gnd: [[15, 13], [-14, -13]], k: 2.4 }]],
  },
  // held up at arm's length in both hands, right over his own head
  peal: {
    G: { crouch: -2, fwd: -7, lean: -0.42, head: 0.5, hR: hnd(1, 14, 28), hL: hnd(1, -14, 28), gnd: [[-12, 14], [12, -14]], bl: [0, 4, 258], m: [-0.5, 0, -0.85], bk: 6 },
    S: [[-0.14, { crouch: 3, fwd: 4, lean: 0.36, hR: hnd(20, 13, 20), hL: hnd(20, -13, 20), gnd: [[12, 14], [-10, -14]], bl: [0, 90, 220], m: [0.6, 0, -0.8], bk: 24, k: 5 }],
      [-0.03, { crouch: 14, fwd: 9, lean: 0.98, head: -0.2, hR: hnd(27, 12, -6), hL: hnd(27, -12, -6), gnd: [[15, 14], [-12, -14]], bl: [0, 124, BELL_U], m: [0, 0, -1], bk: 60, k: 5.5 }]],
  },
  maceR: {
    G: { crouch: 4, fwd: -4, lean: 0.16, twist: 0.85, side: 0.08, turn: -0.5, hR: hnd(-4, 25, 8), wy: 2.1, wp: 0.7, hL: hnd(19, -10, -2), gnd: [[-12, 14], [11, -13]] },
    S: [[-0.08, { crouch: 6, fwd: 5, lean: 0.4, twist: 0.1, hR: hnd(24, 18, 0), wy: 0.7, wp: 0.1, hL: hnd(10, -20, -6), gnd: [[11, 14], [-11, -13]], k: 4.5 }],
      [0.01, { crouch: 7, fwd: 8, lean: 0.46, twist: -0.8, side: -0.12, turn: 0.4, hR: hnd(20, -8, -8), wy: -1.2, wp: -0.2, hL: hnd(2, -25, -8), gnd: [[13, 14], [-12, -13]], k: 4.5 }]],
  },
  maceL: {
    G: { crouch: 4, fwd: -3, lean: 0.2, twist: -0.8, side: -0.08, turn: 0.45, hR: hnd(14, -10, 4), wy: -2, wp: 0.6, hL: hnd(4, -24, -4), gnd: [[11, 14], [-12, -13]] },
    S: [[-0.08, { crouch: 6, fwd: 5, lean: 0.4, twist: -0.1, hR: hnd(27, 0, 0), wy: -0.5, wp: 0.1, hL: hnd(8, -22, -4), gnd: [[-11, 14], [11, -13]], k: 4.5 }],
      [0.01, { crouch: 7, fwd: 8, lean: 0.4, twist: 0.8, side: 0.12, turn: -0.4, hR: hnd(16, 26, -4), wy: 1.4, wp: -0.05, hL: hnd(16, -15, -4), gnd: [[-12, 14], [13, -13]], k: 4.5 }]],
  },
  maceO: {
    G: { crouch: -1, fwd: -5, lean: -0.22, twist: 0.4, head: 0.2, turn: -0.2, hR: hnd(-2, 15, 25), wy: 2.8, wp: 0.5, hL: hnd(19, -14, 3), gnd: [[-12, 14], [11, -13]] },
    S: [[-0.1, { crouch: 4, fwd: 4, lean: 0.34, hR: hnd(22, 12, 18), wy: 0, wp: 1, hL: hnd(10, -20, -2), gnd: [[12, 14], [-10, -13]], k: 5 }],
      [-0.02, { crouch: 13, fwd: 9, lean: 0.96, twist: -0.3, hR: hnd(27, 7, -8), wy: 0, wp: 0.2, hL: hnd(2, -25, -6), gnd: [[15, 14], [-12, -13]], k: 5.5 }]],
  },
  spin: {
    G: { crouch: 8, fwd: -2, lean: 0.34, twist: 1, side: 0.12, turn: -0.6, hR: hnd(-6, 24, -6), wy: 2.5, wp: 0, hL: hnd(18, -6, -4), gnd: [[-11, 15], [11, -14]] },
    S: [[-0.18, { crouch: 8, lean: 0.36, twist: -0.1, side: -0.12, hR: hnd(20, 25, -4), wy: 0.9, wp: 0, hL: hnd(0, -26, -2), gnd: [[-10, 15], [10, -14]], k: 4.5 }],
      [0.2, { crouch: 10, lean: 0.46, twist: -0.8, hR: hnd(16, -10, -10), wy: -1.6, wp: -0.3, hL: hnd(-4, -24, -6), gnd: [[-13, 15], [13, -14]], k: 2.6 }]],
  },
  // draws the bell back on his arm, and drives it into you
  bash: {
    G: { crouch: 9, fwd: -6, lean: 0.4, twist: -0.7, side: -0.08, turn: 0.5, hL: hnd(6, -18, -2), vy: 0.5, vp: 0.1, hR: hnd(2, 25, -10), wy: 1.8, wp: -0.2, gnd: [[-14, 13], [12, -13]] },
    S: [[-0.16, { crouch: 8, fwd: 8, lean: 0.66, twist: 0.5, turn: -0.3, hL: hnd(30, -8, -2), vy: 0.05, vp: 0, hR: hnd(-8, 24, -8), wy: 2.4, wp: 0, gnd: [[-12, 13], [16, -13]], k: 5 }],
      [0.06, { crouch: 10, fwd: 9, lean: 0.7, twist: 0.7, turn: -0.4, hL: hnd(31, -7, -4), vy: 0.1, vp: 0, hR: hnd(-8, 24, -8), wy: 2.4, wp: 0, gnd: [[-12, 13], [17, -13]], k: 3 }]],
  },
  // holds the bell up on his arm, and strikes it
  dong: {
    G: { crouch: 2, fwd: -2, lean: 0.02, twist: 0.5, head: 0.1, hL: hnd(19, -9, 14), vy: 0.1, vp: 0.5, hR: hnd(2, 27, 14), wy: 1.6, wp: 1, gnd: [[-8, 15], [8, -14]] },
    S: [[-0.07, { crouch: 5, fwd: 2, lean: 0.14, twist: -0.1, hL: hnd(20, -8, 13), vy: 0.1, vp: 0.5, hR: hnd(22, 14, 16), wy: -0.5, wp: 0.3, gnd: [[-8, 15], [8, -14]], k: 6 }],
      [0.05, { crouch: 7, fwd: 0, lean: 0.06, twist: 0.35, side: 0.06, hL: hnd(19, -10, 11), vy: 0.1, vp: 0.5, hR: hnd(14, 24, 8), wy: 0.9, wp: 0.6, gnd: [[-8, 15], [8, -14]], k: 3 }]],
  },
  // sunk low on wide-set legs, right shoulder dropped, the bell out at the end of his arm just over the water
  // and his left hand pointing where it will go; then one flat sweep of the arm, and he watches it skip
  skim: {
    G: { crouch: 15, fwd: -5, shift: 4, lean: 0.55, twist: 0.95, side: 0.36, head: 0.18, turn: -0.75, hR: hnd(-10, 27, -15), wy: 2, wp: -0.4, hL: hnd(24, -12, 2), gnd: [[-12, 17], [15, -16]], bl: [1.95, 150, BELL_U + 6], m: [-0.3, 0.9, -0.2], bk: 4.5 },
    S: [[-0.1, { crouch: 13, fwd: 1, shift: 2, lean: 0.56, twist: 0.25, side: 0.16, head: 0.12, turn: -0.3, hR: hnd(14, 27, -16), wy: 1.2, wp: -0.4, hL: hnd(14, -20, -2), gnd: [[-10, 17], [15, -16]], k: 5 }],
      [-0.02, { crouch: 11, fwd: 7, shift: -2, lean: 0.6, twist: -0.75, side: -0.12, head: 0.2, turn: 0.35, hR: hnd(29, -4, -10), wy: -0.6, wp: -0.2, hL: hnd(-6, -25, -4), gnd: [[14, 16], [-13, -16]], k: 5.5 }],
      [0.3, { crouch: 9, fwd: 6, shift: -3, lean: 0.48, twist: -0.85, side: -0.14, head: 0.3, turn: 0.25, hR: hnd(21, -16, -8), wy: -1, wp: -0.2, hL: hnd(-6, -24, -2), gnd: [[14, 16], [-13, -16]], k: 2.2 }]],
  },
  // up on one leg, the other knee high, the bell lifted beside him on a short chain, his head up as if
  // listening for something far off; then the foot comes down and the bell with it, and he bends to listen
  answer: {
    G: { crouch: -3, fwd: -4, lean: -0.2, side: -0.2, twist: 0.3, hips: -0.08, head: 0.4, tilt: -0.12, hR: hnd(4, 27, 17), wy: 0.6, wp: 0.9, hL: hnd(9, -26, 4), gnd: [[9, 12, 15], [-2, -13]], bl: [1.35, 112, 236], m: [0.1, 0.4, -0.9], bk: 4 },
    S: [[-0.1, { crouch: 3, fwd: 2, lean: 0.18, side: -0.06, twist: 0.15, head: 0.12, hR: hnd(14, 25, 0), wy: 0.4, wp: 0.2, hL: hnd(10, -26, 2), gnd: [[13, 13, 6], [-3, -13]], bl: [1.15, 104, 170], m: [0, 0.2, -1], bk: 20, k: 5 }],
      [-0.02, { crouch: 13, fwd: 4, lean: 0.55, side: 0.06, twist: -0.1, head: -0.3, hR: hnd(17, 25, -12), wy: 0.2, wp: -1.2, hL: hnd(13, -24, -6), gnd: [[15, 14], [-9, -14]], bl: [1.05, 118, BELL_U], m: [0, 0, -1], bk: 60, k: 5.5 }],
      [0.35, { crouch: 11, fwd: 3, lean: 0.46, side: 0.14, twist: -0.25, head: -0.12, turn: 0.4, tilt: 0.12, hR: hnd(16, 25, -11), wy: 0.2, wp: -1.2, hL: hnd(19, -12, 9), gnd: [[15, 14], [-9, -14]], bl: [1.05, 118, BELL_U], m: [0, 0, -1], bk: 30, k: 1.4 }]],
  },
};
const B_KNEEL = { crouch: 17, lean: 0.46, head: -0.4, hR: hnd(19, 8, -20), hL: hnd(19, -8, -20), gnd: [[-13, 14], [13, -13]] };
const B_STAND = { wy: 1.1, wp: 1.05 };

// At rest he sways like something moored. With the bell on his arm it stays between you and him.
function bellRest(R, act) {
  const n = R.time, s = Math.sin(n * 0.8), br = Math.sin(n * 1.35), sd = Math.sin(n * 0.4) > 0 ? 1 : -1;
  const p = { crouch: 1 + br * 0.5, shift: s * 1.4 + sd * 1.5, hips: -sd * 0.07, lean: 0.27 + br * 0.03, side: s * 0.05 + sd * 0.04, twist: Math.sin(n * 0.62) * 0.07, head: -0.04 + br * 0.03, turn: Math.sin(n * 0.5) * 0.13, tilt: s * 0.05, hR: hnd(11 + br * 0.5, 22 + s, -23 + br * 0.6), hL: hnd(9 - br * 0.5, -22 + s, -23 + br * 0.6), k: 0.6 };
  return act < 2 ? p : { ...p, twist: 0.18 + s * 0.04, hL: hnd(20 + s * 0.6, -12, -3 + br), vy: 0.12 + s * 0.04, vp: 0.06, hR: hnd(3, 24 + s * 0.5, 3 + br), ...B_STAND, wp: 1.05 + br * 0.04 };
}
// Walking, he throws his weight from one post of a leg to the other, and the bell drags behind him.
function bellWalk(R, act) {
  const { leg, over } = R.feet.beat(), late = R.feet.beat(-0.12), dip = Math.abs(over), n = R.time;
  const p = { crouch: 1 + dip * 1.6, fwd: 1, shift: over * 3.4, hips: -over * 0.1, hyaw: -leg * 0.12, lean: 0.31 + dip * 0.05, twist: leg * 0.2, side: over * 0.13, head: -0.05 - dip * 0.05, turn: -leg * 0.1, tilt: -late.over * 0.1, hR: hnd(3 - leg * 5, 23, -23 + dip), hL: hnd(9 + leg * 8, -23, -22 + dip), k: lerp(0.7, 1.3, R.feet.amp) };
  return act < 2 ? p : { ...p, twist: 0.16 + leg * 0.08, hL: hnd(20 + leg * 1.5, -12, -3 - dip), vy: 0.12, vp: 0.06 + dip * 0.05, hR: hnd(3 - leg * 1.4, 24, 3 - dip * 1.4), ...B_STAND, wp: 1.05 + Math.sin(n * 2) * 0.03 - dip * 0.08 };
}
// A strike's pose: t seconds before (negative) or after it lands, T its whole warning. He gathers
// slowly, leans further and further back, and is completely still for the last moment.
function bellPose(look, t, T, now) {
  const P = BP[look], first = P.S[0][0];
  if (t >= first) return keyPose(t, P.S);
  const past = t + T, left = first - t, q = clamp(past / (T + first), 0, 1), heave = look === 'hammer' ? clamp((left - 0.3) / 0.2, 0, 1) : clamp((left - 0.26) / 0.1, 0, 1), sw = Math.sin(now * 5) * heave;
  return { ...P.G, lean: P.G.lean + sw * 0.03 - q * 0.04, side: (P.G.side || 0) + sw * 0.05, shift: (P.G.shift || 0) + sw * 1.2, twist: (P.G.twist || 0) * (0.8 + q * 0.3), crouch: P.G.crouch + q * 1.4, k: 0.55 + smooth(Math.min(1, past / 0.5)) * 0.45 };
}

// ---------------------------------------------------------------- a ring on the water

// Runs out over the water from where the bell struck. Dash through it. Once the bell is cracked, every
// ring has a gap in it (gap: which way).
const RING_W = 19, RING_GAP = 0.36;
class TollRing extends FloorRing {
  constructor(o, x, y, speed, dmg, r0 = 90) {
    super({
      team: o.team, x, y, r: r0, speed, w: RING_W, far: PIT.R + Math.hypot(x - PIT.cx, y - PIT.cy),
      gap: o.parts && o.parts.bell.broken ? rand(TAU) : null, gapW: RING_GAP,
      blow: t => t.takeHit(dmg * (t === G.player ? 1 : 0.5), o, { ang: angTo(this, t), kb: 160, down: false }),
    });
  }
}

// The bell when it is too far from him to be in his picture: at the end of its chain, or swinging.
class FarBell {
  constructor(b) { this.b = b; this.x = b.x; this.y = b.y; this.z = 0; this.r = 28; this.spr = {}; this.thing = true; this.ang = 0; this.lit = {}; }
  get on() { return this.b.away && !this.b.gone; }
  get rig() { return this.on ? this : null; }
  update() { const p = this.b.bell; this.x = p.x; this.y = p.y; this.z = Math.max(0, p.u - BELL_U); }
  drawGround() {}
  draw(ctx) {
    if (!this.on) return;
    const b = this.b, p = b.bell, root = { x: p.x, y: p.y, u: this.z }, J = { root, O: p, crown: p, mouth: b.mouth };
    // the chain first, so the bell hangs in front of it
    const from = b.pend ? { x: PIT.cx, y: PIT.cy, u: 1500 } : b.rig.J.aR[2], L = PixLayer.begin(ctx), ax = scrX(from.x, from.y) * ART_S, ay = scrY(from.x, from.y, from.u) * ART_S, bx = scrX(p.x, p.y) * ART_S, by = scrY(p.x, p.y, p.u + 10) * ART_S, n = Math.ceil(Math.hypot(bx - ax, by - ay) / 1.5), sag = b.pend ? 0 : b.taut ? 2 : 12;
    for (let i = 0; i <= n; i++) {
      const k = i / n, X = Math.round(lerp(ax, bx, k)), Y = Math.round(lerp(ay, by, k) + Math.sin(Math.PI * k) * sag);
      L.row(X, Y, i % 4 < 2 ? 2 : 1, PK(i % 4 < 2 ? '#8c9ca4' : '#39454e')); L.dot(X, Y + 1, PK('#0e1218'));
    }
    L.end();
    pixMon(ctx, J, G.settings.style, LOOSE_BELL, { rig: this, yaw: 0, m: { crack: b.parts.bell.broken, empty: b.act > 1 }, ...this.lit, cue: b.state, fast: true });
  }
}

// ---------------------------------------------------------------- the Bell Warden

class BellWarden {
  constructor(x, y) {
    this.isBoss = true; this.team = 'foe'; this.type = 'bell'; this.name = 'THE BELL WARDEN'; this.nameAt = 3;
    this.x = x; this.y = y; this.z = 0; this.r = BELL.r;
    this.maxHp = this.hp = BELL.hp;
    this.ang = Math.PI / 2; this.aim = this.ang;
    this.state = 'intro'; this.t = 0; this.did = {};
    this.act = 1; this.setIdx = 0; this.queue = []; this.loops = 0; this.enrage = 0; this.gapT = 1;
    this.stagger = 0; this.flash = 0; this.stutter = 0; this.downT = 0; this.hurtT = 0; this.hitS = 0; this.hitF = 0; this.hurtG = 0;
    this.parts = bossParts({ helm: 880, reel: 760, bell: 1000 });
    this.plan = []; this.si = 0; this.S = null; this.T = 1; this.shapes = []; this.was = null; this.wasT = 9; this.sweep = null;
    this.pend = null; this.roll = null; this.orb = 0; this.castTo = null; this.hood = false; this.behindT = 0; this.tide = 0; this.rang = 0; this.hot = 0; this.dark = 0.9; this.turn = 0; this.spinT = 0; this.struck = false; this.gone = false;
    this.check = null; this.tgt = null; this.dead = false; this.log = [];
    this.rig = KITS.bell.rig(x, y, this.ang);
    this.rig.onStep = (ft, sp) => { Sfx.play('bellStep'); FX.dust(ft.x, ft.y, sp > 60 ? 4 : 2, null, { speed: 110, size: 9, life: 0.5, up: 60 }); };
    this.bell = { x: x + 40, y: y + 40, u: BELL_U, a: this.ang + 1, r: 60 }; this.mouth = { x: 0, y: 0, u: -1 };
    this.lx = x; this.ly = y;
    this.far = new FarBell(this);
    if (isRed()) BellRed.init(this);   // (the Red Chapel: boss/bell-red.js)
  }

  get down() { return ['down', 'dying', 'corpse'].includes(this.state); }
  get head() { const J = this.rig.J; return J ? { x: J.head.x, y: J.head.y } : { x: this.x, y: this.y }; }
  get dmgMult() { return BELL.might * BellRed.might(this) * (1 + this.enrage * 0.1); }
  get staged() { return ['intro', 'turn', 'requiemGo', 'requiem', 'dying', 'corpse'].includes(this.state); }
  // the bell is on his left arm
  get worn() { return this.act > 1 && !this.pend && !this.roll && !this.hood && !this.gone && !(this.S && this.S.free && ['strike', 'recover'].includes(this.state)) && !['hurl', 'fetch', 'set', 'turn', 'dying', 'corpse'].includes(this.state); }
  get guarding() { return this.worn && ['idle', 'strike'].includes(this.state); }
  // too far out to be in his picture
  get away() { return !this.hood && !this.worn && (!!this.pend || !!this.roll || this.bell.u > 290 || (this.bell.u > 205 && this.bell.r > 100) || this.bell.r > 190); }
  light() { return { col: this.red ? BellRed.light() : [90, 235, 200], a: (0.42 + this.hot * 0.3) * (1 - this.dark), r: 300 }; }

  // ------------------------------------------------------------ choreography

  nextSet() {
    this.queue = nextSetOf(this, (this.red ? BELL_RED.acts : BELL.acts)[this.act - 1], 4);   // (Red: boss/bell-red.js)
  }

  startMove(m) {
    this.choose();
    this.log.push({ m, t: G.run.time });
    if (this.log.length > 10) this.log.shift();
    this.struck = false;
    if (m === 'roll') { if (this.pend || this.roll || this.act < 2) { this.startPlan(BELL.moves[this.act > 1 ? 'mace' : 'punch']); return; } this.go('set'); this.path = null; Sfx.play('bellSet'); return; }
    if (m === 'hurl') { if (this.pend || this.roll) { this.endMove(); return; } this.go('hurl'); Sfx.play('bellChainOut'); return; }
    if (m === 'fetch') { if (!this.pend) { this.endMove(); return; } this.go('fetch'); Sfx.play('bellChainIn'); return; }
    const mv = n => (this.red ? BellRed.list(this, n) : BELL.moves[n]);   // (Red: his own way of each, boss/bell-red.js)
    let list = mv(m);
    // without his drum he has no more chain to let out, and while the bell is swinging he can't use it
    if (this.parts.reel.broken) list = this.red ? BellRed.reel(this, list) : list.includes('cast') ? BELL.moves.toll1 : list.includes('far3') ? BELL.moves.short : list.map(s => (s === 'long' ? 'short' : s));
    const loose = this.pend || this.roll;
    if (loose && list.some(s => BELL.strikes[s].free || BELL.strikes[s].look === 'dong')) list = mv(this.act > 1 ? 'sweep' : 'punch');
    if (loose && (this.red ? list.some(s => BELL.strikes[s].look === 'bash') : list.includes('bash'))) list = mv('rush');
    this.startPlan(list);
  }

  startPlan(list) { this.plan = list; this.was = null; this.wasT = 9; this.qtrWay = Math.random() < 0.5 ? -1 : 1; this.qtrA = undefined; this.hit(0); }
  // (Quarter Hours: he faces the quarter he is about to ring)
  facing() { const S = this.S; return S && S.qtr !== undefined && this.qtrA !== undefined ? this.qtrA + this.qtrWay * S.qtr * Math.PI / 2 : this.aim; }
  hit(i) {
    const S = this.S = BELL.strikes[this.plan[i]];
    const T0 = i ? S.next : S.tell;
    this.si = i; this.T = Math.max(T0 * BELL.pace, Math.min(T0, S.area ? 1.2 : 0.75)); this.locked = false; this.base = this.aim; this.sweep = null;
    this.go('strike');
    this.lookAgain();
    if (S.blue) Sfx.play('counterTell');
    if (S.look === 'haul') Sfx.play('bellCreak'); else if (S.look === 'whirl') Sfx.play('bellWhirl', S.ring3); else if (S.look === 'cast') Sfx.play('bellChainOut');
    if (S.look === 'skim') Sfx.play('bellSwing', 0); else if (S.look === 'answer') Sfx.play('bellLift', 0);
    if (S.look === 'long') Sfx.play('bellChainOut'); else if (S.look === 'short') Sfx.play('bellChainIn'); else if (S.look === 'toll' || S.look === 'peal') Sfx.play('bellLift', S.ring > 400 ? 2 : S.ring < 300 ? 0 : 1);
    this.aimStrike();
  }
  aimStrike() {
    const S = this.S, q = this.target(), a = angTo(this, q);
    this.aim = this.si && S.turn !== undefined ? this.base + clamp(angDiff(this.base, a), -S.turn, S.turn) : a;
    this.from = { x: this.x, y: this.y, r: this.r };
    this.to = this.landing(S, this.from, this.aim, q);
    this.shapes = this.shapesFor(S, this.to.x, this.to.y, this.aim, this.from);
  }
  // what a strike will hit: as it was built, made bigger by his reach (unless it is built to fit already)
  shapesFor(S, x, y, a, f) { const s = S.shapes(this, x, y, a, f); return S.fit ? s : bigger(s, BELL.reach); }
  // (the lab, and the test pages, start a move with this)
  begin(m) { this.startMove(m); }
  landing(S, f, a, q) {
    const to = { x: f.x, y: f.y, r: this.r }, d = dist(f, q), go = S.dash ? Math.min(S.dash, pitRay(f.x, f.y, a, this.r + 8)) : S.step ? clamp(d - this.r - 70, 0, S.step) : 0;
    to.x += Math.cos(a) * go; to.y += Math.sin(a) * go;
    pitClamp(to, 6);
    return to;
  }

  land() {
    const S = this.S, { x, y } = this.to;
    this.x = x; this.y = y;
    this.was = S; this.wasT = 0;
    if (S.drag) { this.sweep = { t: 0, a: 0, drag: true, hits: new Set() }; Sfx.play('bellHaul'); Cam.shake(9, 0.4); return; }
    if (S.arc) { this.sweep = { t: 0, a: 0, hits: new Set() }; Sfx.play('bellSwing', 1); Cam.shake(9, 0.4); return; }
    if (S.skip) { this.sweep = { t: 0, n: 0, skip: true, hits: new Set() }; Sfx.play('bellHurl'); return; }
    if (S.qtr !== undefined) this.aim = this.facing();
    this.hitAll(this.shapes, S);
    if (S.echo) this.answers();
    if (S.choir) this.choir = { ang: this.aim, x: this.x, y: this.y, t: CHOIR.every, row: 0, gap: Math.floor(Math.random() * 3) };
    // (Quarter Hours: water thrown up across the quarter that rang. Slack Water: a second, slower wave behind the first)
    if (S.qtr !== undefined) { const c = this.shapes[0]; for (let i = 0; i < 6; i++) { const a = c.ang + (i % 3 - 1) * 0.42, d = 150 + Math.floor(i / 3) * 190; this.answerFx(x + Math.cos(a) * d, y + Math.sin(a) * d, 60); } }
    if (S.pull) this.ring(this.shapes[0].x, this.shapes[0].y, 290, 16, 100);
    if (S.look === 'cast') this.castTo = { x: this.shapes[0].x, y: this.shapes[0].y };
    if (this.red) BellRed.landed(this, S);   // (Red: what follows his blows, boss/bell-red.js)
    this.landFx(S, x, y, this.aim);
    this.after();
  }
  after() {
    const S = this.S;
    this.sweep = null;
    if (this.state !== 'strike') return;      // something stopped him as it landed
    if (this.si + 1 < this.plan.length) { this.hit(this.si + 1); return; }
    if (this.plan === BELL.moves.midnight || (this.red && S.spent)) { this.knockDown(4.5, 'spent'); return; }
    this.recoverT = S.rec; this.go('recover');
  }
  hitAll(shapes, S, seen) {
    for (const t of hostilesOf('foe')) {
      if (t.dead || (seen && seen.has(t)) || !shapes.some(s => Shape.hits(s, t))) continue;
      if (t.takeHit(S.dmg * this.dmgMult, this, { ang: this.aim, counterable: !!S.blue, shove: S.shove ?? S.push, down: S.down, kb: S.shove ? 420 : 200 }) && seen) seen.add(t);
    }
  }
  ring(x, y, speed, dmg = 16, r0 = 90) {
    const q = new TollRing(this, x, y, speed, dmg * this.dmgMult, r0);
    G.projectiles.push(q);
    this.rang = 1;
    Sfx.play('bellToll', speed > 400 ? 2 : speed < 300 ? 0 : 1);
  }

  // The bell goes across in front of him, right to left, hitting whatever it is passing. Or (drag) back
  // along its lane to him.
  updateSweep(dt) {
    const W = this.sweep, S = this.S, B = this.shapes[0], was = W.a;
    W.t += dt;
    if (W.skip) {
      // each splash where it was marked, one after another; whoever it has hit once, it leaves alone
      const L = this.shapes;
      while (W.n < L.length && W.t >= S.skip[W.n]) {
        const q = L[W.n++], last = W.n === L.length;
        this.hitAll([q], S, W.hits);
        this.skimFx(q, last);
        if (last) { this.castTo = { x: q.x, y: q.y }; if (S.ring) this.ring(q.x, q.y, S.ring, 16, q.r * 0.8); }
      }
      if (W.n >= L.length && W.t >= S.skip[L.length - 1] + 0.12) { this.wasT = W.t; this.after(); }
      return;
    }
    if (W.drag) {
      const q = clamp(W.t / S.drag, 0, 1), c = Math.cos(B.ang), n = Math.sin(B.ang), a0 = B.len - 60;
      W.a = a0 * easeIn(q);
      const far = B.len - was, near = Math.max(0, a0 - W.a - 60);
      this.hitAll([Shape.lane(B.x + c * near, B.y + n * near, B.ang, Math.max(1, far - near), B.w)], S, W.hits);
      const p = this.bell;
      if (Math.random() < dt * 90) { FX.dust(p.x, p.y, 3, B.ang + rand(-1, 1), { speed: 300, size: 10, up: 170, life: 0.6 }); FX.bit(p.x, p.y, { z: 8, vx: c * 200 + rand(-90, 90), vy: n * 200 + rand(-90, 90), vz: rand(60, 240), grav: 600, cols: BRASS_COLS }); }
      if (q >= 1) { this.castTo = null; Sfx.play('bellBlock'); this.rang = 0.8; Cam.shake(11, 0.3); FX.dust(this.x, this.y, 10, null, { speed: 260, size: 10, up: 130 }); this.wasT = S.drag; this.after(); }
      return;
    }
    const k = clamp(W.t / S.arc, 0, 1);
    W.a = B.span * smooth(k);
    if (W.a > was) this.hitAll([Shape.band(B.x, B.y, B.ang + B.span / 2 - (was + W.a) / 2, W.a - was + 0.1, B.r0, B.r)], S, W.hits);
    const p = this.bell;
    if (Math.random() < dt * 70) FX.dust(p.x, p.y, 3, p.a - Math.PI / 2, { speed: 340, size: 10, up: 150, life: 0.6 });
    if (k >= 1) { Cam.shake(8, 0.25); this.wasT = S.arc; this.after(); }
  }

  // ---- the answering bells
  // After the first, the rest come up under whoever he is fighting, one at a time. A cracked bell has only
  // one answer.
  answers() { this.echo = { t: 0, left: this.parts.bell.broken ? 1 : ANSWER.more }; }
  updateEcho(dt) {
    const E = this.echo;
    if (this.down || this.staged || this.check || this.state === 'jar' || this.hp <= 0) { this.echo = null; return; }
    E.t += dt;
    if (E.t < ANSWER.every) return;
    E.t -= ANSWER.every;
    const s = bigger(answerAt(this), BELL.reach)[0];
    G.projectiles.push(this.answerBell(s.x, s.y, s.r));
    if (--E.left <= 0) this.echo = null;
  }
  // The Drowned Choir: a row of drowned bells at a time, each row further from where he stamped, with one bell in three
  // silent and the silent place moving along with each row, so the way through is a slant.
  updateChoir(dt) {
    const C = this.choir;
    if (this.down || this.staged || this.check || this.state === 'jar' || this.hp <= 0) { this.choir = null; return; }
    C.t += dt;
    if (C.t < CHOIR.every) return;
    C.t -= CHOIR.every;
    const d = CHOIR.first + C.row * CHOIR.step, cx = C.x + Math.cos(C.ang) * d, cy = C.y + Math.sin(C.ang) * d;
    let any = false;
    for (let j = -5; j <= 5; j++) {
      if ((j + 60 + C.row + C.gap) % 3 === 0) continue;
      const x = cx - Math.sin(C.ang) * j * CHOIR.apart, y = cy + Math.cos(C.ang) * j * CHOIR.apart;
      if (Math.hypot(x - PIT.cx, y - PIT.cy) > PIT.R - 50) continue;
      G.projectiles.push(this.answerBell(x, y, CHOIR.r));
      any = true;
    }
    if (++C.row >= CHOIR.rows || !any) this.choir = null;
  }
  // Its mark is all it shows until it rings: light coming up through the water, brighter as it comes.
  answerBell(x, y, r) {
    const b = this;
    Sfx.play('bellTap');
    return new Stray(b, x, y, {
      r, wait: ANSWER.wait, stay: 0.4, team: 'foe',
      mark: (g, q) => Shape.draw(g, Shape.circle(q.x, q.y, q.r), clamp(q.t / q.wait, 0, 1)),
      paint: (g, q) => {
        if (q.done) return;
        const k = clamp(q.t / q.wait, 0, 1);
        g.save(); g.globalCompositeOperation = 'lighter';
        glow(g, scrX(q.x, q.y), scrY(q.x, q.y), q.r * (0.3 + 0.3 * k), '#5cf0cc', 0.06 + 0.12 * k * k);
        g.restore();
      },
      land: q => {
        for (const t of hostilesOf('foe')) if (!t.dead && (t.z || 0) < 90 && Shape.hits(Shape.circle(q.x, q.y, q.r), t)) t.takeHit(ANSWER.dmg * b.dmgMult * (t === G.player ? 1 : 0.5), { x: q.x, y: q.y, r: 1, isBoss: true, onPerfectDodged: () => b.onPerfectDodged({}) }, { ang: angTo(q, t), kb: 260, shove: 300, down: false });
        b.answerFx(q.x, q.y, q.r);
      },
    });
  }
  // a column of water thrown straight up, and a high note under it
  answerFx(x, y, r) {
    FX.dust(x, y, 18, null, { speed: 170, size: 12, up: 460, life: 0.95 });
    FX.ring(x, y, 16, r * 1.08, '#7ce8cc', 0.4, 10); FX.ring(x, y, 8, r * 0.6, '#f4fff8', 0.3, 6);
    FX.bitBurst(x, y, 8, 24, { speed: 150, up: 620, life: 1, cols: BELL_COLS });
    FX.star(x, y, 46, 1.1, -Math.PI / 2);
    Water.rip(x, y, r * 1.7, 1);
    Sfx.play('bellTap'); Sfx.play('bellBlock', 1); Cam.shake(6, 0.18);
  }
  // where the skimming bell touches the water
  skimFx(q, last) {
    const a = this.aim;
    FX.dust(q.x, q.y, last ? 18 : 12, a, { speed: 340, size: 11, up: last ? 300 : 240, life: 0.75 });
    FX.ring(q.x, q.y, 16, q.r * 1.06, '#7ce8cc', 0.36, 9);
    FX.bitBurst(q.x, q.y, 10, last ? 18 : 8, { speed: 300, up: 380, life: 0.8, cols: last ? BRASS_COLS : BELL_COLS });
    Water.rip(q.x, q.y, q.r * 1.8, 1);
    Sfx.play('bellBlock', last ? 1 : 0); if (last) Sfx.play('slam');
    Cam.shake(last ? 12 : 7, 0.25); this.rang = 1;
  }

  landFx(S, x, y, a) {
    const c = Math.cos(a), n = Math.sin(a), q = this.shapes[0];
    const slash = o => FX.slash({ x, y, ang: a, z: 84, cols: BELL_SLASH, big: true, life: 0.26, sweep: 0.09, w: 60, r: 225 * BELL.reach, ...o });
    if (S.look === 'answer') {
      // his foot and the bell come down together; the first answer is already coming up under the hunter
      const f = { x: x + c * 40 - n * 40, y: y + n * 40 + c * 40 };
      FX.dust(f.x, f.y, 14, null, { speed: 320, size: 11, up: 170, life: 0.7 }); Water.rip(f.x, f.y, 220, 1.2);
      FX.ring(this.bell.x, this.bell.y, 16, 90, '#7ce8cc', 0.35, 9);
      Sfx.play('thud', 2.6); Sfx.play('bellToll', 0); Cam.shake(13, 0.35); this.rig.squash(0.88); this.rang = 1;
      this.answerFx(q.x, q.y, q.r);
    } else if (S.look === 'cast') {
      FX.ring(q.x, q.y, 20, q.r * 1.15, '#7ce8cc', 0.4, 11); FX.crack(q.x, q.y, q.r * 0.85); FX.dust(q.x, q.y, 18, a, { speed: 420, size: 12, life: 0.8, up: 210 });
      FX.bitBurst(q.x, q.y, 14, 20, { speed: 420, up: 380, life: 0.8, cols: BRASS_COLS });
      Water.rip(q.x, q.y, 190, 1); Sfx.play('slam'); Sfx.play('bellBlock', 1); Cam.shake(14, 0.35); this.rang = 1;
    } else if (S.look === 'whirl') {
      const [r0, r1, r] = WHIRL[S.ring3];
      FX.slash({ x, y, ang: this.orb, z: 24, cols: BELL_SLASH, big: true, a0: 0, a1: -TAU * 0.97, tilt: 0.02, r: r1 - 8, w: Math.min(58, (r1 - r0) * 0.4), sweep: 0.16, life: 0.28 });
      for (let i = 0, k = 10 + S.ring3 * 6; i < k; i++) { const t = i / k * TAU; FX.dust(x + Math.cos(t) * r, y + Math.sin(t) * r, 1, t + Math.PI / 2, { speed: 240, size: 11, up: 120 }); }
      Water.rip(x, y, r1, 0.8); Sfx.play('bellSwing', S.ring3 === 2 ? 0 : 1); Sfx.play('slam'); Cam.shake(10, 0.28);
    } else if (S.look === 'toll' || S.look === 'peal') {
      FX.ring(q.x, q.y, 24, q.r * 1.1, '#7ce8cc', 0.45, 12); FX.crack(q.x, q.y, q.r * 0.8); FX.dust(q.x, q.y, 14, null, { speed: 380, size: 12, life: 0.8, up: 190 });
      FX.bitBurst(q.x, q.y, 14, 26, { speed: 460, up: 420, life: 0.8, cols: BRASS_COLS });
      Sfx.play('slam'); Cam.shake(S.blue ? 22 : 15, 0.4); this.rig.squash(0.86);
      this.ring(q.x, q.y, S.ring, S.blue ? 18 : 16, q.r);
      BellRed.tolled(this, G.projectiles[G.projectiles.length - 1], S);
    } else if (S.look === 'dong') {
      const h = this.rig.J.aL[2];
      FX.star(h.x + c * 20, h.y + n * 20, h.u + 10, 1.7, a); FX.ring(x, y, 30, 132, '#7ce8cc', 0.4, 10);
      FX.bitBurst(h.x + c * 20, h.y + n * 20, h.u, 18, { speed: 380, up: 260, cols: BRASS_COLS });
      FX.dust(x, y, 10, null, { speed: 300, size: 10, up: 120 }); Cam.shake(13, 0.35);
      this.ring(x, y, S.ring, 16, 110);
    } else if (S.look === 'short' || S.look === 'spin') {
      FX.slash({ x, y, ang: a, z: S.look === 'spin' ? 70 : 60, cols: BELL_SLASH, big: true, a0: 1.7, a1: 1.7 - TAU * 0.97, tilt: 0.05, r: q.r, w: 44, sweep: 0.22, life: 0.28 });
      FX.dust(x, y, 18, null, { speed: 420, size: 10, up: 120 }); Sfx.play('bellSwing', 0); Cam.shake(13, 0.35);
    } else if (S.look === 'hammer' || S.look === 'maceO') {
      FX.ring(q.x, q.y, 20, q.r * 1.15, '#a8dcd8', 0.4, 10); FX.crack(q.x, q.y, q.r * 0.9); FX.dust(q.x, q.y, 16, null, { speed: 420, size: 13, life: 0.9, up: 230 });
      if (S.ring) this.ring(q.x, q.y, S.ring, 16, q.r);
      if (S.look === 'maceO') { slash({ a0: 1.9, a1: -0.8, tilt: 1.45, z: 66, r: 215 }); Sfx.play('bellMace', 1); }
      Sfx.play('slam'); Cam.shake(17, 0.4); this.rig.squash(0.86);
    } else if (S.look === 'rush' || S.look === 'bash') {
      FX.dust(x + c * 60, y + n * 60, 16, a, { speed: 480, size: 12, up: 150, life: 0.7 }); FX.ring(x + c * 70, y + n * 70, 16, 110, '#a8dcd8', 0.35, 9);
      if (S.look === 'bash') { const p = { x: x + c * 100, y: y + n * 100 }; FX.star(p.x, p.y, 90, 1.5, a); Sfx.play('bellBlock'); this.rang = 1; } else Sfx.play('thud', 2.6);
      Cam.shake(13, 0.3);
    } else if (S.look === 'jabR' || S.look === 'jabL') {
      const sd = S.look === 'jabR' ? 1 : -1, p = { x: x + c * 130 - n * sd * 18, y: y + n * 130 + c * sd * 18 };
      FX.slash({ x, y, ang: a, z: 96, thrust: true, w: 34, len: q.r, sweep: 0.05, life: 0.2, cols: BELL_SLASH });
      FX.ring(p.x, p.y, 10, 62, '#c8fff0', 0.22, 7); FX.dust(p.x, p.y, 4, a, { speed: 260, size: 8 });
      Sfx.play('thud', 1.8); Sfx.play('bellSwing', 2); Cam.shake(6, 0.18);
    } else {
      slash(S.look === 'maceR' ? { a0: 1.3, a1: -1.3, tilt: 0.14, r: q.r - 15 } : { a0: -1.3, a1: 1.3, tilt: -0.12, r: q.r - 15 });
      FX.dust(x + c * 140, y + n * 140, 6, a, { speed: 320, size: 9, up: 90 });
      Sfx.play('bellMace', 0); Cam.shake(8, 0.22);
    }
  }

  // At a seam between sets: health gates turn the act; otherwise the next set.
  seam() {
    const k = this.hp / this.maxHp;
    if (this.roll) { this.gapT = 0.2; this.queue = []; return; }      // he waits for it
    if (this.pend) { this.queue = ['fetch']; return; }
    if (this.act === 1 && k <= BELL.acts[0].gate) { this.go('requiemGo'); return; }
    if (this.act === 2 && k <= BELL.last && !this.midnight) { this.midnight = true; this.queue = ['midnight']; return; }
    this.nextSet();
  }
  // Greed: someone still hitting him as the last move of a set ends can get one more, straight away (greedy() in
  // framework.js): something for close in, with whatever he has in his hands.
  greed() {
    const k = this.hp / this.maxHp, turning = !!this.roll || !!this.pend || (this.act === 1 ? k <= BELL.acts[0].gate : k <= BELL.last && !this.midnight);
    if (greedy(this, this.red ? BELL_RED.greed[this.act - 1] : this.act === 1 ? ['short', 'punch', 'toll1'] : ['mace', 'sweep', 'dong1'], turning, '#7ce8cc')) Sfx.play('bellBlock');
  }
  endMove() {
    this.gapT = this.queue.length ? 0.12 : rand(...BELL.gap[this.act - 1]);
    this.S = null; this.sweep = null; this.castTo = null; this.kick = false; this.qtrA = undefined;
    this.go('idle');
  }

  // ------------------------------------------------------------ update

  update(dt) {
    this.flash -= dt; this.hurtT -= dt; this.hurtG = Math.max(0, this.hurtG - dt * 4); this.rang = Math.max(0, this.rang - dt * 1.4);
    if (this.state === 'corpse') { this.animate(dt); return; }
    if (this.stutter > 0) { this.stutter -= dt; this.animate(dt); return; }
    this.t += dt; this.wasT += dt;
    if (!this.down) this.stagger = Math.max(0, this.stagger - 2.5 * dt);
    if (this.tide > 0) { this.tide -= dt; if (this.tide <= 0) { Water.on && (G.room.water.to = 0); Sfx.play('bellDrain'); } }
    if (this.pend) this.updatePend(dt);
    if (this.roll) this.updateRoll(dt);
    if (this.echo) this.updateEcho(dt);
    if (this.choir) this.updateChoir(dt);
    let face = null, rate = 3.2;

    switch (this.state) {
      case 'intro': this.updateIntro(); break;

      case 'idle': {
        this.lookAgain();
        const q = this.target(), d = dist(this, q);
        face = angTo(this, q);
        if (d > 170) {
          // heaves himself from one leg to the other: the same speed on the whole
          const fe = this.rig.feet, v = BELL.speed * (fe.on ? 1 + 0.3 * Math.cos(TAU * 2 * (fe.phase - 0.1)) : 1);
          this.x += Math.cos(face) * v * dt; this.y += Math.sin(face) * v * dt;
        }
        // stand behind him too long, and he swings round
        this.behindT = Math.abs(angDiff(this.ang, angTo(this, G.player))) > 2 && dist(this, G.player) < 230 ? this.behindT + dt : 0;
        this.gapT -= dt;
        if (this.gapT <= 0) {
          if (!this.queue.length) { this.seam(); if (this.state !== 'idle' || !this.queue.length) break; }
          this.startMove(this.queue.shift());
        }
        break;
      }

      case 'strike': {
        const S = this.S, T = this.T, rush = S.rush || 0.1;
        if (this.sweep) { this.updateSweep(dt); if (this.red && S.hand && this.sweep) { face = BellRed.handFace(this); rate = 9; } break; }
        if (!this.locked) {
          this.lookAgain();
          this.aimStrike();
          if (this.t >= T - S.lock) { this.locked = true; this.glint(S.blue); }
        }
        face = this.facing(); rate = S.qtr ? 14 : 8;
        // Slack Water: while he holds the bell under, the water runs in to it and takes everyone with it
        if (S.pull && this.t < T) {
          const c = { x: this.to.x + Math.cos(this.aim) * 124, y: this.to.y + Math.sin(this.aim) * 124 }, on = clamp((this.t - 0.35) / 0.4, 0, 1);
          for (const e of [...hostilesOf('foe')]) { const d = dist(e, c); if (e.dead || d < 150 || d > 900) continue; const a = angTo(e, c), v = S.pull * on * dt; e.x += Math.cos(a) * v; e.y += Math.sin(a) * v; }
          if (Math.floor(this.t / 0.34) !== Math.floor((this.t - dt) / 0.34) && this.t > 0.3) { FX.ring(c.x, c.y, 520, 60, '#7ce8cc', 0.5, 7); if (G.room.water) Water.rip(c.x, c.y, 300, 0.7); Sfx.play('bellDrain'); }
        }
        const k = clamp((this.t - T + rush) / rush, 0, 1);
        if (k > 0 && (S.step || S.dash)) {
          if (S.dash && this.once('off')) { Sfx.play('bellRush'); FX.dust(this.x, this.y, 14, this.aim + Math.PI, { speed: 400, size: 12, up: 130 }); }
          const e = S.dash ? easeIn(k) : smooth(k);
          this.x = lerp(this.from.x, this.to.x, e); this.y = lerp(this.from.y, this.to.y, e);
          if (S.dash && Math.random() < dt * 60) FX.dust(this.x, this.y, 3, this.aim + Math.PI + rand(-1, 1), { speed: 300, size: 10, up: 130 });
        }
        if (S.spin && this.t >= T - 0.18 && this.once('spin')) this.spinT = 0.42;
        if (S.blue && Math.random() < dt * 34) FX.bit(this.x + rand(-40, 40), this.y + rand(-24, 24), { z: rand(30, 250), vz: 120, cols: ['#ffffff', '#6ab8ff', '#1c4fa0'] });
        if (this.t >= T) this.land();
        break;
      }

      // (with more of the set to come, he goes straight on to it partway through: a combo)
      case 'recover':
        if (this.t > this.recoverT * (this.queue.length && this.S && !this.S.hold && !this.kick ? BELL.link : 1)) { this.greed(); this.endMove(); }
        break;

      // twice round his head, and up into the rafters
      case 'hurl':
        face = angTo(this, this.target());
        if (this.t < 1.15 && Math.floor(this.t / 0.36) !== Math.floor((this.t - dt) / 0.36)) Sfx.play('bellSwing', 2);
        if (this.t > 1.2 && this.once('go')) { Sfx.play('bellHurl'); Cam.shake(10, 0.3); FX.dust(this.x, this.y, 12, null, { speed: 260, size: 11, up: 120 }); }
        if (this.t > 1.75) {
          this.pend = { ph: -Math.PI / 2, ang: angTo({ x: PIT.cx, y: PIT.cy }, G.player), to: null, n: 0, wait: PEND.wait, hits: new Set() };
          Sfx.play('bellCreak');
          BellRed.hung(this);
          this.recoverT = 0.2; this.S = null; this.go('recover');
        }
        break;
      // lays it on its side, puts a foot to it, and shoves
      case 'set': {
        this.lookAgain();
        const q = this.target();
        if (!this.path || this.t < ROLL.tell - 0.5) { this.aim = angTo(this, q); this.path = this.rollPath(q); }
        face = this.aim; rate = 6;
        if (this.t > 0.45 && this.once('lay')) { Sfx.play('bellBlock'); this.rang = 0.6; Cam.shake(6, 0.2); Water.rip(this.bell.x, this.bell.y, 90, 0.8); }
        if (this.t >= ROLL.tell) {
          this.roll = { ...this.path, t: 0, k: 0, hits: new Set() };
          Sfx.play('bellRoll'); Cam.shake(12, 0.35); FX.dust(this.x, this.y, 14, this.aim, { speed: 360, size: 12, up: 130 });
          this.S = null; this.was = null; this.recoverT = 0.45; this.kick = true; this.go('recover');
        }
        break;
      }
      // hauls it back down to him
      case 'fetch':
        if (this.t > 0.55 && this.pend) { this.pend = null; Sfx.play('bellChainIn'); }
        if (this.t > 1.15 && this.once('got')) { Sfx.play('bellBlock'); Cam.shake(9, 0.3); FX.dust(this.x, this.y, 8, null, { speed: 220, size: 10, up: 100 }); }
        if (this.t > 1.5) this.endMove();
        break;

      case 'requiemGo': case 'requiem': this.updateRequiem(dt); if (this.state === 'requiemGo') { face = this.t < 1.3 ? angTo(this, { x: PIT.cx, y: PIT.cy + 60 }) : Math.PI / 2; rate = 5; } break;
      case 'turn': this.updateTurn(); face = angTo(this, G.player); rate = 2.4; break;

      case 'jar': jarBack(this, dt, 40); if (this.t > PARTS.jar) jarDone(this); break;
      case 'down':
        if (this.t > this.downT) {
          this.stagger = 0; this.hood = false;
          if (this.afterDown) { const s = this.afterDown; this.afterDown = null; this.go(s); } else this.endMove();
        }
        break;

      case 'dying': this.updateDying(); break;
    }
    if (this.behindT > 2.2 && this.state === 'idle' && !this.pend) { this.behindT = 0; this.queue.unshift(this.act > 1 ? 'spinOnly' : 'short'); this.gapT = 0; }

    if (this.spinT > 0) { this.spinT -= dt; this.ang = this.aim - TAU * smooth(clamp(1 - this.spinT / 0.42, 0, 1)); if (this.spinT <= 0) this.ang = this.aim; } else if (face !== null) this.ang = turnToward(this.ang, face, rate * dt);
    pitClamp(this, 2);
    this.animate(dt);
  }

  // His aim has locked: light runs round the lip of the bell, or down the clapper.
  glint(blue) {
    const J = this.rig.J, S = this.S;
    if (!J) return;
    const p = S.free && !this.away ? { x: this.bell.x, y: this.bell.y, u: this.bell.u - 20 } : S.bare ? J.head : J.aR[2], o = blue ? { c: '#6ab8ff', dark: '#0a1030', life: 0.28 } : { c: '#a8ffe4', dark: '#06262c', life: 0.26 };
    FX.cut(p.x, p.y, p.u, 0.12, blue ? 190 : 140, blue ? 4 : 3, o); FX.cut(p.x, p.y, p.u, Math.PI / 2, 70, 2.4, o);
    Sfx.play('bellGlint');
  }

  jar() {
    this.spinT = 0; this.queue = []; this.plan = []; this.sweep = null; this.S = null; this.castTo = null; this.hood = false; this.echo = null;
    this.go('jar');
    Sfx.play('bellStep'); this.rang = Math.max(this.rang, 0.6);
  }
  knockDown(sec, kind = 'down') {
    this.spinT = 0; this.downT = sec; this.downKind = kind; this.queue = []; this.plan = []; this.sweep = null; this.S = null; this.castTo = null; this.echo = null;
    this.hood = kind === 'belled';
    this.go('down');
    Sfx.play('thud', 2.8); Sfx.play('bellStep');
    FX.dust(this.x, this.y, 18, null, { speed: 300, size: 13, life: 0.9, up: 150 });
  }

  // ---- the rolling bell

  // A circle from his feet, over where they stand and back (as near as it can be, inside the nave).
  rollPath(q) {
    if (!this.path) { this.rollWay = Math.random() < 0.5 ? -1 : 1; this.rollSide = Math.random() < 0.5 ? -1 : 1; }
    const half = Math.min(dist(this, q) / 2, ROLL.most), R = clamp(half, ROLL.least, ROLL.most), off = Math.sqrt(R * R - Math.min(R, half) ** 2) * this.rollSide;
    const c = { x: this.x + Math.cos(this.aim) * half - Math.sin(this.aim) * off, y: this.y + Math.sin(this.aim) * half + Math.cos(this.aim) * off }, out = PIT.R - R - ROLL.half - 12, d = Math.hypot(c.x - PIT.cx, c.y - PIT.cy);
    if (d > out) { c.x = PIT.cx + (c.x - PIT.cx) / d * out; c.y = PIT.cy + (c.y - PIT.cy) / d * out; }
    return { x: c.x, y: c.y, R, a0: angTo(c, this), way: this.rollWay };
  }
  // what it has still to pass over. k: how much of the circle it has done
  rollShape(o, k = 0) {
    const span = TAU * (1 - k);
    return k ? Shape.band(o.x, o.y, o.a0 + o.way * (k * TAU + span / 2), span, o.R - ROLL.half, o.R + ROLL.half) : Shape.band(o.x, o.y, 0, TAU, o.R - ROLL.half, o.R + ROLL.half);
  }
  updateRoll(dt) {
    const o = this.roll, was = o.k, b = this.bell;
    o.t += dt;
    const q = clamp(o.t / ROLL.time, 0, 1);
    o.k = lerp(q * q, q, 0.8);      // it takes a moment to get going
    const a = o.a0 + o.way * TAU * o.k, half = 58 / o.R, span = TAU * (o.k - was);
    // the crown is nearer the middle, and the mouth faces out
    b.x = o.x + Math.cos(a) * (o.R - 24); b.y = o.y + Math.sin(a) * (o.R - 24); b.u = 40 + Math.abs(Math.sin(a * o.R / 46)) * 4;
    this.mouth = M.norm({ x: Math.cos(a), y: Math.sin(a), u: -0.12 + Math.sin(a * o.R / 40) * 0.08 });
    this.turn += dt * 14;
    b.a = angTo(this, b); b.r = dist(this, b);
    const hit = Shape.band(o.x, o.y, a - o.way * span / 2, span + half * 2, o.R - ROLL.half, o.R + ROLL.half), dir = a + o.way * Math.PI / 2;
    if (q < 0.97) for (const t of hostilesOf('foe')) {
      if (t.dead || o.hits.has(t) || (t.z || 0) > 60 || !Shape.hits(hit, { x: t.x, y: t.y, r: t.r * 0.6 })) continue;
      if (t.takeHit(ROLL.dmg * this.dmgMult * (t === G.player ? 1 : 0.5), { x: b.x, y: b.y, r: 1, isBoss: true, onPerfectDodged: () => this.onPerfectDodged({}) }, { ang: dir, kb: 400, shove: ROLL.shove })) { o.hits.add(t); Sfx.play('bellBlock'); this.rang = 1; }
    }
    if (Math.floor(o.t / 0.22) !== Math.floor((o.t - dt) / 0.22)) { Sfx.play('bellRumble'); Water.rip(b.x, b.y, 70, 0.6); }
    if (Math.random() < dt * 60) FX.dust(b.x + Math.cos(a) * 40, b.y + Math.sin(a) * 40, 2, dir + Math.PI + rand(-0.6, 0.6), { speed: 220, size: 10, up: 130 });
    // the last of the chain comes tight, and it jumps back to his arm
    if (q >= 1) { this.roll = null; Sfx.play('bellChainIn'); Sfx.play('bellBlock'); this.rang = 0.7; Cam.shake(7, 0.25); }
  }

  // ---- the pendulum

  // Swings across the nave on a steady beat. After each pass it leans round a little, toward the
  // hunter, and where it will go next is marked from then on.
  updatePend(dt) {
    const P = this.pend, was = Math.sin(P.ph) * PEND.out;
    // it hangs up there for a moment before the first swing
    if (P.wait > 0) P.wait -= dt; else P.ph += Math.PI / PEND.half * dt;
    const s = Math.sin(P.ph) * PEND.out, dir = Math.cos(P.ph) > 0 ? 1 : -1, inside = Math.abs(s) < PEND.low;
    // out of the low part: choose the next line
    if (Math.abs(was) < PEND.low && !inside) {
      P.n++; P.hits.clear();
      let want = angDiff(P.ang, angTo({ x: PIT.cx, y: PIT.cy }, G.player));
      if (Math.abs(want) > Math.PI / 2) want -= Math.sign(want) * Math.PI;
      P.from = P.ang; P.to = P.ang + clamp(want, -PEND.turn, PEND.turn); P.tt = 0;
      Sfx.play('bellCreak');
      if (P.n >= PEND.passes && this.state === 'idle' && !this.queue.includes('fetch')) this.queue.push('fetch');
    }
    if (P.to !== null && P.to !== undefined) { P.tt = Math.min(1, P.tt + dt / 1); P.ang = lerp(P.from, P.to, smooth(P.tt)); if (P.tt >= 1) P.to = null; }
    const low = 8 + (s / PEND.out) ** 2 * PEND.rise + Math.max(0, P.wait) ** 2 * 520, b = this.bell;
    b.x = PIT.cx + Math.cos(P.ang) * s; b.y = PIT.cy + Math.sin(P.ang) * s; b.u = low + BELL_U;
    const tip = s / 900;
    this.mouth = M.norm({ x: Math.cos(P.ang) * tip, y: Math.sin(P.ang) * tip, u: -1 });
    b.a = angTo(this, b); b.r = dist(this, b);
    if (inside && Math.abs(was) >= PEND.low) Sfx.play('bellSwing', 1);
    if (inside) {
      for (const t of hostilesOf('foe')) if (!t.dead && !P.hits.has(t) && (t.z || 0) < 90 && dist(t, b) < PEND.reach + t.r && t.takeHit(PEND.dmg * this.dmgMult * (t === G.player ? 1 : 0.5), { x: b.x, y: b.y, r: 1, isBoss: true, onPerfectDodged: () => this.onPerfectDodged({}) }, { ang: P.ang + (dir > 0 ? 0 : Math.PI), kb: 420, shove: 640 })) { P.hits.add(t); Sfx.play('bellBlock'); this.rang = 1; }
      if (Math.random() < dt * 50) FX.dust(b.x, b.y, 2, P.ang + (dir > 0 ? Math.PI : 0), { speed: 200, size: 9, up: 90 });
    }
  }
  // what it will still hit on this pass, or on the next: [shape, how far in the warning is]
  pendMark() {
    const P = this.pend, s = Math.sin(P.ph) * PEND.out, dir = Math.cos(P.ph) > 0 ? 1 : -1, E = PEND.low + PEND.reach;
    const lane = (ang, s0, d) => { const a = d > 0 ? ang : ang + Math.PI; return Shape.lane(PIT.cx + Math.cos(ang) * s0, PIT.cy + Math.sin(ang) * s0, a, Math.max(1, E - s0 * d), PEND.reach * 2); };
    if (Math.abs(s) < PEND.low) return [lane(P.ang, s - dir * PEND.reach, dir), 1];
    // going out, the next pass is the other way; coming back, it is this one
    const next = s * dir > 0 ? -dir : dir, ang = P.to !== null && P.to !== undefined ? P.to : P.ang, edge = Math.asin(PEND.low / PEND.out), full = Math.PI - edge * 2;
    const ph = Math.asin(clamp(Math.abs(s) / PEND.out, 0, 1)), done = s * dir > 0 ? ph - edge : full - (ph - edge);
    // the first time there is only half a swing, and the wait before it
    const half = Math.PI / 2 - edge, first = PEND.wait * Math.PI / PEND.half + half;
    if (!P.n) return [lane(ang, -next * E, next), clamp(((PEND.wait - Math.max(0, P.wait)) * Math.PI / PEND.half + half - (ph - edge)) / first, 0, 1)];
    return [lane(ang, -next * E, next), clamp(done / full, 0, 1)];
  }

  // ------------------------------------------------------------ being hit

  onPerfectDodged(opts) { this.addStagger(opts.counterable ? 45 : 12); }

  addStagger(v) {
    if (this.down || this.staged) return;
    this.stagger += v * BELL.grit;
    if (this.stagger >= PARTS.full) {
      this.stagger = PARTS.full;
      G.run.staggers++; G.player.gainAuth(AUTH.stagger);
      Sfx.play('stagger'); feel(5, this);
      FX.ring(this.x, this.y, 30, 260, '#ffe07a', 0.5, 8);
      this.knockDown(4 + holdFast(), 'stagger');
    }
  }

  // The helm from in front, the drum from behind, the bell from the sides. While the bell covers his front,
  // it is the bell.
  partFor(src) {
    if (this.guarding && Math.abs(angDiff(this.ang, angTo(this, src))) < BELL.guard) return 'bell';
    const rel = Math.abs(angDiff(this.ang, angTo(this, src)));
    return rel < 0.9 ? 'helm' : rel > 2.1 ? 'reel' : 'bell';
  }

  takeHit(dmg, src, opts = {}) {
    if (['dying', 'corpse', 'intro', 'turn', 'requiemGo'].includes(this.state)) return null;
    const P = G.player, mine = src === P, front = Math.abs(angDiff(this.ang, angTo(this, src || P)));

    if (this.S && this.S.blue && (this.state === 'strike' || (this.state === 'recover' && lateCounter(this, opts))) && mine && opts.counter && front < COUNTER_ARC) { this.countered(dmg); return 'hit'; }

    // The bell on his arm stops everything from in front. It can still be cracked.
    if (this.guarding && front < BELL.guard) {
      this.block(opts, src || P);
      if (mine) chipPart(this, 'bell', dmg * (opts.smash ? 0.8 : 0.35), opts.echo);
      return 'block';
    }

    if (mine) this.struckAt = G.simTime;
    if (this.down) dmg *= this.downKind === 'belled' ? 1.5 : 1.3;
    // with his helm broken there is nothing over the light in him
    if (mine && this.parts.helm.broken && front < HEAD.arc && !opts.crit) { dmg *= CRIT; FX.bitBurst(this.head.x, this.head.y, 190, 5, { speed: 200, up: 120, cols: ['#ffffff', '#ffe08a', '#3cf0c0'] }); }
    if (this.check && mine) this.check.v -= (opts.stagger || 1.5) * 1.6 + dmg / 32;
    if (mine) chipPart(this, this.partFor(P), dmg * partShare(this), opts.echo);
    this.hp = this.floored(this.hp - dmg); this.flash = 0.07; this.hurtT = 0.16;
    const rel = angDiff(this.ang, opts.ang || 0);
    this.hitS = Math.sin(rel); this.hitF = Math.cos(rel);
    if ((opts.tier || 1) >= 2) FX.bitBurst(this.x - Math.cos(opts.ang || 0) * this.r * 0.7, this.y - Math.sin(opts.ang || 0) * this.r * 0.7, 90, 3 + (opts.tier || 1) * 2, { ang: opts.ang || 0, speed: 260, up: 200, cols: ['#d8fff0', '#5c9c86', '#14302e'] });
    this.rig.flinch(opts.ang || 0, 20);
    this.addStagger(mine ? opts.stagger || 1.5 : opts.stagger || 1);
    if (this.hp <= 0) this.die();
    return 'hit';
  }

  floored(v) { return this.act > 1 ? v : Math.max(v, this.maxHp * BELL.floor); }

  // Met as he holds the bell over himself, it comes down on his own head. Met behind the shield, his
  // arm is thrown wide.
  countered(dmg) {
    const P = G.player, own = this.S.look === 'peal';
    G.run.counters = (G.run.counters || 0) + 1;
    if (own) G.run.belled = (G.run.belled || 0) + 1;
    Sfx.play('counter'); feel(6, this);
    FX.ring(this.x, this.y, 20, 270, '#6ab8ff', 0.5, 10);
    FX.burst(this.head.x, this.head.y, 26, '#9fd0ff', { z: 150, speed: 480, life: 0.6 });
    P.gainAuth(AUTH.counter);
    this.hp = this.floored(this.hp - dmg * 1.5); this.flash = 0.07;
    if (this.hp <= 0) { this.die(); return; }
    if (own) {
      Sfx.play('bellHood'); Cam.shake(22, 0.6);
      FX.ring(this.x, this.y, 30, 420, '#7ce8cc', 0.8, 10); FX.bitBurst(this.x, this.y, 200, 26, { speed: 420, up: 300, life: 0.8, cols: BRASS_COLS });
      this.rang = 1;
      this.knockDown(5, 'belled');
    } else { Sfx.play('bellBlock'); this.knockDown(2.5, 'countered'); }
  }

  block(opts, src) {
    const J = this.rig.J, p = J ? J.aL[2] : { x: this.x, y: this.y, u: 90 }, a = angTo(this, src), x = p.x + Math.cos(a) * 30, y = p.y + Math.sin(a) * 30;
    this.hurtG = 1; this.rang = Math.max(this.rang, opts.smash ? 0.9 : 0.5);
    Sfx.play('bellBlock', opts.smash ? 1 : 0);
    FX.star(x, y, p.u, opts.smash ? 1.5 : 1, a);
    FX.bitBurst(x, y, p.u, 12, { ang: a, spread: 1.3, speed: 340, up: 240, cols: BRASS_COLS });
    if (opts.smash) Water.rip(x, y, 120, 0.7);
  }

  // (the bell may be up on his arm, over him, or out on its chain)
  partAt(name) {
    const J = this.rig.J;
    if (name === 'helm') return J.head;
    if (name === 'reel') return { x: J.O.x, y: J.O.y, u: J.O.u + 10, r: 42 };
    const q = this.worn ? J.aL[2] : this.away ? J.aR[2] : this.bell;
    return { x: q.x, y: q.y, u: q.u, r: 52 };
  }
  breakPart(name) {
    const part = this.parts[name], J = this.rig.J;
    part.broken = true; part.hp = 0;
    G.run.parts = (G.run.parts || 0) + 1;
    G.player.gainAuth(AUTH.part);
    Sfx.play('break'); feel(5, this);
    const at = this.partAt(name);
    FX.burst(at.x, at.y, 30, name === 'bell' ? '#e0a840' : '#a8dcd8', { speed: 520, life: 0.9, size: 9, up: 380, grav: 800, z: at.u });
    FX.bitBurst(at.x, at.y, at.u, 24, { speed: 400, up: 380, life: 0.9, cols: name === 'helm' ? BELL_COLS : BRASS_COLS });
    if (name === 'bell') {
      this.rang = 1; Sfx.play('bellCrack');
      if (!G.save.bellSkill && !G.trial) { G.save.bellSkill = true; learned('toll', 'LINK SKILL ACQUIRED'); writeSave(); }
    }
    if (name === 'reel') Sfx.play('bellChainOut');
  }

  // ------------------------------------------------------------ staged moments

  // The bell is heard before anything is seen, and its rings reach you first. Then he wades out of the dark.
  updateIntro() {
    const t = this.t, home = { x: PIT.cx, y: PIT.cy - 150 };
    if (this.once('setup')) { Stage.letterbox(true); Stage.dim = 0.8; Stage.darken(0.8); this.from = { x: this.x, y: this.y }; }
    [0.35, 1.35, 2.35].forEach((at, i) => {
      if (t > at && this.once('toll' + i)) {
        Sfx.play('bellToll', 0); Cam.shake(4 + i * 3, 0.5);
        for (let n = 0; n < 3; n++) Water.rip(this.x, this.y + 60, 320 + n * 210 + i * 90, 1.5 + n * 0.3);
        this.rang = 1;
      }
    });
    const k = smooth(clamp((t - 1.4) / 2.3, 0, 1));
    this.x = lerp(this.from.x, home.x, k); this.y = lerp(this.from.y, home.y, k);
    this.dark = 0.9 * (1 - smooth(clamp((t - 2) / 1, 0, 1)));
    if (t > 2.6) Stage.darken(0.1);
    if (t > 4.5 && this.once('slam')) {
      const x = this.x, y = this.y + 100;
      Sfx.play('slam'); Sfx.play('bellToll', 1); Cam.shake(22, 0.7); this.rang = 1;
      FX.ring(x, y, 30, 520, '#7ce8cc', 0.9, 12); FX.dust(x, y, 26, null, { speed: 460, size: 13, up: 240, life: 1 });
      for (let n = 0; n < 4; n++) Water.rip(x, y, 160 + n * 170, 1 + n * 0.25);
    }
    if (t > 5.3) { Stage.letterbox(false); Stage.darken(0.06); G.lockInput = false; this.gapT = 0.5; this.nextSet(); this.go('idle'); }
  }

  // The requiem. He goes to the middle, kneels over the bell and tolls it, and the water climbs. Broken
  // in time, it drains away round him. If not, the nave stays flooded for a while.
  updateRequiem(dt) {
    const C0 = BELL.check;
    if (this.state === 'requiemGo') {
      if (this.once('start')) { Stage.letterbox(true); this.queue = []; this.pend = null; this.from = { x: this.x, y: this.y }; this.S = null; Sfx.play('bellDrone'); }
      const k = smooth(clamp(this.t / 1.4, 0, 1));
      this.x = lerp(this.from.x, PIT.cx, k); this.y = lerp(this.from.y, PIT.cy, k);
      if (this.t > 1.75 && this.once('set')) { Sfx.play('thud', 3); Cam.shake(10, 0.4); FX.dust(this.x, this.y + 50, 14, null, { speed: 260, size: 11, up: 120 }); }
      if (this.t > 2.2) {
        Stage.letterbox(false);
        this.go('requiem'); this.tolls = 0;
        this.check = { v: 100, max: 100, time: C0.time, left: C0.time };
      }
      return;
    }
    const C = this.check, w = G.room.water;
    C.left -= dt;
    if (this.tolls < C0.tolls.length && this.t > C0.tolls[this.tolls]) {
      this.tolls++;
      this.rang = 1; Sfx.play('bellToll', 0); Cam.shake(8, 0.5);
      if (w) { w.rate = 0.4; w.to = this.tolls / C0.tolls.length; }
      const at = { x: this.x, y: this.y + 60 };
      FX.ring(at.x, at.y, 30, 380, '#7ce8cc', 0.8, 9);
      for (let n = 0; n < 4; n++) Water.rip(at.x, at.y, 180 + n * 150, 1.1 + n * 0.2);
      if (this.tolls % 2 === 0) this.raiseThrall();
    }
    if (C.v <= 0) {
      this.check = null;
      G.run.staggers++; G.player.gainAuth(AUTH.stagger);
      Sfx.play('stagger'); Sfx.play('bellDrain'); feel(5, this);
      if (w) { w.to = 0; w.rate = 1.1; }
      FX.dust(this.x, this.y, 30, null, { speed: 520, size: 13, up: 260, life: 1 });
      this.afterDown = 'turn';
      this.knockDown(3.5, 'torn');
    } else if (C.left <= 0) {
      this.check = null;
      this.raiseThrall();
      if (w) w.to = 1;
      this.tide = C0.flood;
      Sfx.play('bellDrone');
      this.go('turn');
    }
  }
  raiseThrall() {
    if (G.enemies.length > 9) return;
    const a0 = angTo(this, G.player) + pick([-1, 1]) * rand(0.9, 2);
    for (let i = 0; i < 2; i++) {
      const a = a0 + i * 0.24, q = { x: PIT.cx + Math.cos(a) * 420, y: PIT.cy + Math.sin(a) * 420, r: 30 };
      pitClamp(q, 20);
      BellRed.raise(this, q, i);
      FX.dust(q.x, q.y, 14, null, { speed: 240, up: 200 });
    }
  }

  // Act II: he sets the bell mouth up, reaches down into it, and tears the clapper out. Then the bell
  // goes onto his arm.
  updateTurn() {
    const t = this.t;
    if (this.once('start')) { Stage.letterbox(true); this.queue = []; this.S = null; this.hood = false; Sfx.play('bellDrone'); }
    if (t > 0.9 && t < 1.7 && Math.random() < 0.12) { Sfx.play('chain'); FX.bitBurst(this.bell.x, this.bell.y, 50, 3, { speed: 160, up: 200, cols: BRASS_COLS }); }
    if (t > 1.75 && this.once('tear')) {
      this.act = 2; this.torn = true;
      Sfx.play('bellTear'); Sfx.play('bellToll', 2); Cam.shake(20, 0.7); this.rang = 1;
      FX.ring(this.x, this.y, 40, 620, '#7ce8cc', 0.9, 12);
      FX.bitBurst(this.bell.x, this.bell.y, 70, 34, { speed: 480, up: 460, life: 0.9, cols: BRASS_COLS });
      for (let n = 0; n < 4; n++) Water.rip(this.x, this.y, 200 + n * 170, 1 + n * 0.2);
      G.room.torches.forEach((q, i) => { if (i % 2) q.out = true; });
      Sfx.play('torchOut');
    }
    Stage.darken(0.06 + 0.2 * clamp((t - 1.6) / 1, 0, 1));
    if (t > 3.3) { Sfx.play('bellBlock'); this.rang = 0.6; Stage.letterbox(false); this.act = 2; this.setIdx = 0; this.enrage = Math.floor(this.enrage / 2); this.gapT = 0.5; this.go('idle'); }
  }

  // ---- his end

  die() {
    BellRed.dying(this);
    this.hp = 0; this.check = null; this.pend = this.roll = this.castTo = this.echo = null; this.hood = false; this.sweep = null; this.S = null;
    G.lockInput = true;
    feel(6, this); Sfx.play('bellDrone');
    FX.ring(this.x, this.y, 40, 600, '#ffffff', 0.8, 12);
    for (const e of G.enemies) if (e !== this && !e.dead) e.die({ tier: 3, ang: angTo(this, e) });
    G.hazards = []; G.projectiles = G.projectiles.filter(q => q.team !== 'foe');
    if (G.room.water) { G.room.water.to = 0; G.room.water.rate = 0.6; }
    this.tide = 0;
    this.act = this.act > 1 ? 2 : 1;
    this.go('dying');
  }
  // He goes down on one knee and sets the bell on the floor as if it could break. Only then does he fall.
  updateDying() {
    const t = this.t;
    if (t > 0.7 && this.once('knee')) { Sfx.play('thud', 2.6); Cam.shake(8, 0.3); FX.dust(this.x, this.y, 14, null, { speed: 200, size: 11, up: 100 }); }
    if (t > 2.3 && this.once('down')) { Sfx.play('bellSet'); this.rang = 0.5; Water.rip(this.bell.x, this.bell.y, 160, 1.6); Water.rip(this.bell.x, this.bell.y, 260, 2); }
    this.dark = smooth(clamp((t - 3) / 0.9, 0, 1));
    if (t > 3.7 && this.once('fall')) { Sfx.play('thud', 3.2); Cam.shake(12, 0.5); FX.dust(this.x, this.y + 20, 24, null, { speed: 360, size: 13, up: 200, life: 1 }); }
    if (t > 4.8) { this.state = 'corpse'; onBossDead(); }
  }

  // ------------------------------------------------------------ Arise
  // His own (arise.js). Black flame climbs the kneeling body, and the shadow gets up with the bell in its hand.
  // Close, he tolls it against the line: he draws it back, swings, and a ring of sound goes out over the water,
  // louder each time. Free: one last toll that cracks the bell; he goes, and the sound goes on after him. His:
  // he lowers it and bows, lifts it, and swings it once, and the ring comes in instead of going out, drawn
  // back into the bell, and after that it hangs silent.

  get ariseOwn() { return true; }
  get ariseKeeps() { return true; }
  get ariseTimes() { return { howl: SURGE.top + 1.3, end: SURGE.top + 3.1, ash: 1.3 }; }
  ariseY() { return this.shade ? this.shade.y : this.y; }
  ariseAshAt() { return this.shade || this; }
  ariseGrip(c) { const J = this.shade && this.shade.J && c.k > 2.3 ? this.shade.J : this.rig.J; return J ? { ...J.chest } : null; }
  ariseOpen(c) { c.bellEarly = true; Sfx.play('bellDrone'); }
  // a ring of sound from the bell: out, or (in) drawn back into it
  toll(r, col, life, w, inward) {
    const c = this.sb; if (!c) return;
    if (inward) FX.ring(c.x, c.y, r, 20, col, life, w); else FX.ring(c.x, c.y, 24, r, col, life, w);
    if (G.room.water) Water.rip(c.x, c.y, r * 0.6, 1.2);
  }
  ariseSurge(c, i, what) {
    if (what === 'tell') Sfx.play('bellSwing');
    if (what === 'land') { Sfx.play('bellToll'); this.toll(260 + i * 110, '#e8c064', 0.7, 7 + i * 2); this.toll(130 + i * 60, '#fff2b0', 0.45, 4); Cam.shake(8 + i * 4, 0.35); }
  }
  ariseBreak(c) {
    const p = G.player, a = angTo(this.shade || this, p);
    FX.flames.forEach(q => { q.life = Math.min(q.life, 0.25); });
    p.kx = Math.cos(a) * 260; p.ky = Math.sin(a) * 260; p.gest = null; p.hurtFwd = false;
    return true;
  }

  ariseStep(t, dt, c) {
    const J = this.rig.J;
    if (!J) return;
    if (t > 0.3 && t < 2.4 && !ariseBurnt(c)) {
      const h = clamp((t - 0.3) / 1.8, 0, 1);
      this.lick = (this.lick || 0) + dt * 50;
      for (; this.lick > 1; this.lick--) {
        const a = rand(TAU), R = rand(58, 84), back = Math.sin(a) < 0;
        FX.flame(this.x + Math.cos(a) * R, this.y + Math.sin(a) * R, { h: lerp(26, back ? 130 : 58, h) * rand(0.7, 1.2), w: rand(10, 16), life: rand(0.5, 0.9), rise: 30 + h * (back ? 90 : 30) });
      }
    }
    if (!this.shade) { this.shade = KITS.bell.rig(this.x, this.y, this.ang); easePose(this.shade.c, this.rig.c, 1); this.sb = { ...this.bell }; this.bellCrack = this.parts.bell.broken; }
    const S = this.shade, p = G.player, toP = angTo(this, p);
    // standing with the bell held up on its chain; sw: how far it swings (+ towards the hunter); high: how high he holds it
    const holding = (sw, high, o = {}) => S.pose({ crouch: 1, lean: 0.05 - sw * 0.1, head: 0.1, side: sw * 0.12, twist: -sw * 0.25, hR: hnd(24 - sw * 6, 12, 6 + high * 7), hL: hnd(7, -22, -23), gnd: [[-5, 13], [7, -13]], k: 1.3, ...o });
    let sw = 0, lift = 1, pose;
    S.x = this.x; S.y = this.y; S.vx = S.vy = 0;
    if (!c || c.willing || c.kind === 'won') {
      const r = t - SURGE.top;
      S.ang = c && !c.willing ? toP : this.ang;
      if (t < SURGE.top) {
        const up = smooth(clamp((t - 2.5) / 0.35, 0, 1));
        lift = 0; pose = up > 0 ? holding(0, -2, { crouch: 1, lean: 0.3, hR: hnd(19, 10, -18), hL: hnd(19, -10, -18) }) : S.pose({ ...B_KNEEL, k: 1 });
      } else if (r < 0.5) { lift = 0.2; pose = holding(0, -2, { crouch: 6, lean: 0.4, head: -0.4, hR: hnd(18, 10, -14) }); }   // he lowers it, and bows
      else {
        lift = smooth(clamp((r - 0.5) / 0.6, 0, 1));
        const h = r - 1.3;
        sw = h > 0 ? Math.sin(h * 6) * 0.35 * Math.exp(-h * 0.9) : 0;
        pose = holding(sw, lift * 1.5, { head: 0.1 + lift * 0.15 });
        // the ring comes in, not out: drawn back into the bell. And then it hangs silent.
        for (const [d, r0] of [[0, 620], [0.35, 460], [0.7, 320]]) if (h > d && !this['hush' + d]) { this['hush' + d] = true; this.toll(r0, '#b49cff', 0.9, 9, true); }
      }
    } else if (c.kind === 'lost') {
      // one last toll, so hard the bell cracks; he goes, and the sound goes on after him
      const f = c.t - SURGE.turn;
      S.ang = toP;
      sw = f < 0.35 ? -0.9 * easeOut(f / 0.35) : 1.1 * Math.cos((f - 0.35) * 8) * Math.exp(-(f - 0.35) * 2.2);
      pose = holding(sw, 1.8, f > 0.9 ? { head: -0.35, crouch: 5 } : {});
      if (f > 0.35 && !this.didCrack) {
        this.didCrack = true; this.bellCrack = true;
        Sfx.play('bellToll'); Sfx.play('break'); Cam.shake(22, 0.6); Cam.punch(-0.05);
        this.toll(700, '#e8c064', 1, 12); this.toll(360, '#ffffff', 0.5, 6);
        const B = this.sb; FX.bitBurst(B.x, B.y, B.u, 30, { speed: 380, up: 260, life: 0.8, cols: ['#fff2b0', '#b98436', '#523012'] });
      }
      for (const at of [1.9, 2.6, 3.3]) if (f > at && !(this['echo' + at])) { this['echo' + at] = true; Sfx.play('bellDrone'); this.toll(420, '#825420', 1.2, 5); }
    } else {
      // the fight: he draws the bell back as it gathers, swings, and it tolls as the surge lands
      S.ang = toP;
      const sg = surgeAt(c.t);
      if (t < 2.3 && !c.bellEarly) { lift = 0; pose = S.pose({ ...B_KNEEL, k: 1 }); }
      else if (!sg) { sw = Math.sin(c.t * 7) * 0.12; pose = holding(sw, 1.4); }
      else if (sg.hit < 0) { sw = -0.75 * easeOut(sg.q); pose = holding(sw, 1 + sg.q * 0.6); }
      else { const h = sg.hit; sw = h < 0.07 ? lerp(-0.75, 0.95, h / 0.07) : 0.95 * Math.cos((h - 0.07) * 9) * Math.exp(-(h - 0.07) * 3); pose = holding(sw, 1.6); }
    }
    S.t = pose;
    S.update(dt);
    // the bell hangs on its chain from his hand and swings on it
    const h = S.J.aR[2], b = this.bell, cb = this.sb, fx = Math.cos(S.ang), fy = Math.sin(S.ang), L = 30;
    const hx = h.x + fx * Math.sin(sw) * L, hy = h.y + 6 + fy * Math.sin(sw) * L, hu = h.u - 8 - Math.cos(sw) * 10;
    cb.x = lerp(b.x, hx, lift); cb.y = lerp(b.y, hy, lift); cb.u = lerp(b.u, Math.max(b.u, hu), lift);
    this.smouth = M.norm({ x: fx * Math.sin(sw), y: fy * Math.sin(sw), u: -Math.cos(sw) });
  }
  drawArise(ctx, t, c) {
    let a = clamp((t - 2.2) / 0.5, 0, 1);
    const f = c && c.kind === 'lost' ? c.t - SURGE.turn : -9, gone = f > 0 ? smooth(clamp((f - 1.3) / 1, 0, 1)) : 0;
    if (c && !c.willing && c.kind !== 'won') a = Math.max(a, c.t > SURGE.fire ? 0.55 : 0);
    this.corpseFade = (1 - a) * (1 - gone); this.gone = a > 0.5;
    if (this.shade && this.shade.J && a > 0) pixMon(ctx, this.shade.J, G.settings.style, KITS.bell, { rig: this.shade, m: { bell: this.sb, mouth: this.smouth, hot: a, crack: this.bellCrack }, shadow: true, alpha: Math.ceil(a * (1 - gone) * 8) / 8, eyeBright: 1.5 });
  }

  // ------------------------------------------------------------ animation

  animate(dt) {
    const R = this.rig, st = this.state, t = this.t, now = R.time, fe = R.feet, br = Math.sin(now * 1.35);
    const vx = (this.x - this.lx) / dt, vy = (this.y - this.ly) / dt;
    this.lx = this.x; this.ly = this.y;
    R.x = this.x; R.y = this.y; R.z = this.z; R.vx = vx; R.vy = vy; R.ang = this.ang;
    const ease = (a, b) => smooth(clamp((t - a) / (b - a), 0, 1));
    let hot = this.act > 1 ? 0.35 : 0.1, p;
    switch (st) {
      case 'intro':
        p = t < 3.7 ? { ...bellWalk(R, 1), head: -0.2 } : t < 4.4 ? { ...BP.toll.G, k: 0.9 } : t < 4.9 ? { ...BP.toll.S[1][1], k: 5 } : { ...bellRest(R, 1), k: 0.9 };
        hot = ease(2, 3);
        break;
      case 'strike': {
        const S = this.S, q = t - this.T;
        hot = this.locked ? 1 : 0.3 + 0.5 * clamp(t / this.T, 0, 1);
        // it is still finishing the one before
        if (this.was && this.wasT < Math.min(0.3, this.T * 0.3) && this.si > 0 && !this.sweep) p = { ...keyPose(this.was.arc || this.was.drag || this.wasT, BP[this.was.look].S), k: 2.6 };
        else p = this.sweep ? { ...keyPose(this.sweep.t, BP[S.look].S) } : bellPose(S.look, q, this.T, now);
        if (S.look === 'rush' && q > -0.34 && q < 0) p = { ...p, gnd: null };
        break;
      }
      case 'recover': {
        // held where it ended, leaning on whatever he hit with; then he heaves himself upright
        const W = this.was && this.S ? this.was : null, held = W && W.hold ? this.recoverT - 0.5 : Math.min(0.55, this.recoverT * 0.5);
        if (this.kick) p = t < 0.3 ? { crouch: 6, fwd: 8, lean: 0.06, twist: -0.3, head: -0.1, hR: hnd(2, 26, 6), wy: 1.5, wp: 0.8, hL: hnd(-2, -27, 2), gnd: [[17, 7], [-10, -13]], k: t < 0.1 ? 6 : 2 } : { ...bellRest(R, 1), crouch: 4, wy: 1.1, wp: 0.9, k: 1.2 };
        else if (W && t < held) p = { ...keyPose(W.arc || W.drag || this.wasT, BP[W.look].S), k: this.wasT < 0.2 ? 3 : 1 };
        else { const q = ease(held, this.recoverT); p = { ...bellRest(R, 1), crouch: lerp(9, 1, q), lean: lerp(0.62, 0.28, q) + br * 0.03, head: lerp(-0.4, -0.04, q), side: Math.sin(q * 5) * 0.1 * (1 - q), wy: 0.5, wp: lerp(-0.7, 0.4, q), vy: -0.6, vp: lerp(-0.8, -0.1, q), k: 0.85 }; }
        break;
      }
      case 'hurl': {
        const w = t * 17;
        p = t < 1.2 ? { crouch: 3, lean: 0.04 + Math.sin(w) * 0.08, side: Math.cos(w) * 0.12, twist: Math.sin(w) * 0.2, head: 0.2, hR: hnd(6 + Math.cos(w) * 4, 11 + Math.sin(w) * 5, 25), hL: hnd(12, -19, 2), gnd: [[-9, 15], [9, -14]], k: 2 } : { crouch: -2, lean: -0.24, side: -0.1, head: 0.55, hR: hnd(8, 10, 30), hL: hnd(2, -24, -8), gnd: [[-11, 14], [10, -13]], k: t < 1.4 ? 5 : 1.4 };
        hot = 0.8;
        break;
      }
      case 'set': {
        // stoops and lays it down, then draws one foot back off the floor
        const q = ease(0.1, 0.5), w = ease(0.55, 1), st = Math.sin(now * 30) * 0.01 * w;
        p = t < 0.55 ? { crouch: 13 * q, fwd: 4 * q, lean: 0.3 + 0.5 * q, twist: -0.3 * q, head: -0.2 * q, hL: hnd(20, -9, -10 - 8 * q), hR: hnd(4, 25, -2), wy: 1.6, wp: 0.3, gnd: [[-10, 15], [11, -14]], k: 1.4 }
          : { crouch: 7, fwd: -5, shift: -3 * w, lean: 0.1 - 0.3 * w + st, side: -0.12 * w, twist: 0.5 * w, head: 0.1, hR: hnd(-4, 24, 9), wy: 2, wp: 0.6, hL: hnd(8, -25, 4), gnd: [[-13 - 3 * w, 9], [6, -12]], k: 1.4 };
        hot = 0.4 + 0.6 * w;
        break;
      }
      case 'fetch': p = t < 0.5 ? { crouch: -1, lean: -0.16, head: 0.5, hR: hnd(14, 9, 27), hL: hnd(15, -6, 22), gnd: [[-9, 14], [9, -13]], k: 1.2 } : t < 1.1 ? { crouch: 8, fwd: -4, lean: 0.34, twist: -0.4, hR: hnd(12, 4, -4), hL: hnd(4, -10, -10), gnd: [[-12, 14], [12, -13]], k: 2.4 } : { ...bellRest(R, 1), crouch: 4, k: 1 }; break;
      case 'requiemGo': p = t < 1.5 ? bellWalk(R, 1) : { ...B_KNEEL, hR: hnd(18, 8, -6), hL: hnd(18, -8, -6), head: -0.3, k: 1 }; hot = ease(1.4, 2.2); break;
      case 'requiem': {
        const list = BELL.check.tolls, i = this.tolls - 1, q = i < 0 ? 9 : t - list[i], nx = this.tolls < list.length ? list[this.tolls] - t : 9, pull = smooth(clamp(1 - nx / 0.9, 0, 1));
        const sw = q < 1.3 ? Math.sin(q * 5) * Math.exp(-q * 1.6) : 0;
        p = { ...B_KNEEL, side: (pull - sw) * 0.22, twist: (pull - sw) * 0.35, hR: hnd(18, 9 + (pull - sw) * 9, -7), hL: hnd(18, -7 + (pull - sw) * 9, -7), head: -0.35 + pull * 0.25, k: q < 0.15 ? 4 : 1.2 };
        this.bellSw = sw - pull;
        hot = 1;
        break;
      }
      case 'turn':
        p = t < 0.8 ? { crouch: 6, lean: 0.5, head: -0.2, hR: hnd(18, 8, -14), hL: hnd(18, -10, -14), k: 1 }
          : t < 1.75 ? { crouch: 13, lean: 0.86, twist: 0.3 + Math.sin(now * 34) * 0.03, head: -0.25, hR: hnd(24, 4, -26 + Math.sin(now * 30) * 0.7), hL: hnd(22, -12, -16), gnd: [[-11, 15], [11, -14]], k: 1.5 }
            : t < 2.6 ? { crouch: -2, lean: -0.3, twist: 0.5, head: 0.45, hR: hnd(4, 18, 28), wy: 0.5, wp: 1.3 + Math.sin(now * 30) * 0.02, hL: hnd(12, -22, -14), gnd: [[-11, 15], [11, -14]], k: t < 1.95 ? 5 : 1.4 }
              : { ...bellRest(R, 2), crouch: 4 * (1 - ease(2.6, 3.2)), k: 1.1 };
        hot = ease(1.6, 1.9);
        break;
      case 'jar': {
        // his weight goes back over his heels, and he has to heave it forward again
        const sd = this.hitS > 0 ? 1 : -1, on = ease(0.6, PARTS.jar);
        p = t < 0.17 ? { crouch: 4, fwd: -7, lean: -0.34, head: 0.5, twist: sd * 0.42, side: -sd * 0.12, hR: hnd(0, 29, 6), wy: 1.5, wp: 0.5, hL: hnd(2, -28, 2), k: 4.2 }
          : t < 0.42 ? { crouch: 11, fwd: -4, lean: 0.1, head: -0.1, twist: -sd * 0.2, side: sd * 0.14, hR: hnd(8, 26, -14), wy: 1.2, wp: -0.5, hL: hnd(8, -25, -14), k: 2 }
            : { crouch: 12 - on * 10, fwd: 2 - on * 2, lean: 0.5 - on * 0.26 + br * 0.05, side: sd * 0.06 * (1 - on), head: -0.4 + on * 0.36, hR: hnd(14, 18, -20 + on * 3), wy: 0.6, wp: -0.9, hL: hnd(12, -17, -20 + on * 3), k: 1.2 };
        break;
      }
      case 'down': {
        const up = ease(this.downT - 0.6, this.downT), q = t < 0.16;
        if (this.downKind === 'belled') {
          // blind under it: he reels, claws at it, and at last heaves it off
          const w = Math.sin(t * 5.2), off = ease(this.downT - 0.5, this.downT - 0.1);
          p = q ? { crouch: 8, lean: 0.5, hR: hnd(12, 22, 4), hL: hnd(12, -22, 4), k: 4.5 } : t < 1 ? { crouch: 9, shift: w * 5, lean: 0.2, side: w * 0.3, twist: Math.cos(t * 4) * 0.4, hR: hnd(10, 28, 2 + w * 6), hL: hnd(8, -28, 2 - w * 6), k: 1.6 }
            : { crouch: 15 - off * 12, shift: w * 2, lean: 0.46 - off * 0.5, side: w * 0.14, twist: Math.sin(t * 7) * 0.14, hR: hnd(8, 13, 10 + Math.sin(t * 11) * 3 + off * 12), hL: hnd(8, -13, 10 - Math.sin(t * 11) * 3 + off * 12), gnd: [[-9, 16], [9, -15]], k: 1.5 };
        } else p = q ? { crouch: 7, fwd: -7, lean: -0.32, head: 0.5, twist: 0.4, hR: hnd(2, 28, 10), wy: 1.4, wp: 0.9, hL: hnd(2, -28, 8), k: 4.5 }
          : { crouch: 18 - up * 16, lean: 0.62 - up * 0.34 + br * 0.05, side: 0.1 - up * 0.1, head: -0.5 + up * 0.45, hR: hnd(21, 13, -23 + up * 4), wy: 0.2, wp: -1, hL: hnd(19, -14, -23 + up * 4), vy: -0.5, vp: -0.9, gnd: [[-13, 15], [12, -15]], k: t < 0.5 ? 2 : 0.9 };
        hot = 0;
        break;
      }
      case 'dying':
        p = t < 0.6 ? { crouch: 7, fwd: -3, lean: 0.24 + Math.sin(t * 8) * 0.1, side: Math.sin(t * 6) * 0.14, head: -0.3, hR: hnd(12, 16, -14), hL: hnd(12, -16, -14), k: 1.4 }
          : t < 2.4 ? { ...B_KNEEL, lean: 0.46 + ease(1.2, 2.3) * 0.26, hR: hnd(20, 8, lerp(-9, -20, ease(1.2, 2.3))), hL: hnd(20, -8, lerp(-9, -20, ease(1.2, 2.3))), head: -0.3, k: 0.8 }
            : { ...B_KNEEL, crouch: 17 + ease(3.4, 3.8) * 5, fwd: ease(3.4, 3.8) * -3, lean: 0.5 + ease(3.4, 3.8) * 0.5, side: 0.06 * ease(3.4, 3.8), head: -0.35 - ease(2.8, 3.8) * 0.4, hR: hnd(8, 22, -24), hL: hnd(8, -22, -24), k: t < 3.4 ? 0.6 : 1.8 };
        hot = 0;
        break;
      case 'corpse': p = { ...B_KNEEL, crouch: 22, fwd: -3, lean: 1, side: 0.06, head: -0.75, hR: hnd(8, 22, -24), hL: hnd(8, -22, -24) }; hot = 0; break;
      default: p = fe.on ? bellWalk(R, this.act) : bellRest(R, this.act);
    }
    if (this.hurtT > 0 && !this.down) { const q = this.hurtT / 0.16; p.lean = (p.lean || 0) + this.hitF * 0.07 * q; p.side = (p.side || 0) + this.hitS * 0.08 * q; p.turn = (p.turn || 0) + this.hitS * 0.2 * q; }
    if (this.hurtG > 0 && this.worn) { const h = p.hL || hnd(20, -12, -3); p.hL = hnd(h.f - this.hurtG * 5, h.s, h.u); p.fwd = (p.fwd || 0) - this.hurtG * 2; p.k = Math.max(p.k || 1, 2.4); }
    this.hot = chase(this.hot, hot, 8, dt);
    const { bl, m, bk, ...pose } = p;
    R.t = R.pose(pose);
    R.update(dt);
    this.moveBell(dt, bl, m, bk);
  }

  // Where the bell goes: where the pose puts it, or round him in a sweep, or hanging from his hand and
  // dragging behind.
  moveBell(dt, bl, m, bk = 9) {
    const b = this.bell, st = this.state, t = this.t, J = this.rig.J, h = J.aR[2], ox = b.x, oy = b.y;
    const S = this.S, thrown = this.castTo || (st === 'strike' && S && S.look === 'cast' && t > this.T - 0.34);
    const skim = !this.castTo && st === 'strike' && S && S.look === 'skim' && t > this.T - 0.16;
    this.taut = !!this.sweep || !!thrown || skim;
    if (this.pend || this.roll) return;
    let a, r, u, k = bk, mv = null;
    if (!skim) this.sk0 = null;
    if (skim) {
      // out of his hand, flat over the water, and down onto each splash in turn, hopping between them
      const L = this.shapes, tt = t - this.T, sk = S.skip;
      let p, h = 0;
      if (tt < 0) {
        const q = clamp((tt + 0.16) / 0.16, 0, 1), o = this.sk0 = this.sk0 || { x: b.x, y: b.y, u: b.u };
        p = { x: lerp(o.x, L[0].x, q), y: lerp(o.y, L[0].y, q) }; h = lerp(o.u - BELL_U, 0, q) + Math.sin(Math.PI * q) * 30;
      } else {
        let i = 0;
        while (i + 1 < L.length && tt >= sk[i + 1]) i++;
        const q = i + 1 < L.length ? clamp((tt - sk[i]) / (sk[i + 1] - sk[i]), 0, 1) : 0, n = L[Math.min(i + 1, L.length - 1)];
        p = { x: lerp(L[i].x, n.x, q), y: lerp(L[i].y, n.y, q) }; h = Math.sin(Math.PI * q) * 70;
      }
      a = angTo(this, p); r = Math.max(40, dist(this, p)); u = BELL_U + h; k = 90;
      mv = { x: Math.cos(this.aim) * 0.9, y: Math.sin(this.aim) * 0.9, u: -0.3 };
    } else if (thrown) {
      // out on the end of its chain: in the air, lying where it landed, or scraping home
      const to = this.castTo || this.shapes[0], far = dist(this, to);
      a = angTo(this, to);
      if (this.sweep && this.sweep.drag) { r = Math.max(70, far - this.sweep.a); u = BELL_U * 0.8; k = 70; mv = { x: Math.cos(a), y: Math.sin(a), u: -0.5 }; } else if (this.castTo) { r = far; u = BELL_U; k = 40; mv = { x: Math.cos(a) * 0.25, y: Math.sin(a) * 0.25, u: -1 }; } else {
        const q = clamp((t - this.T + 0.34) / 0.34, 0, 1);
        if (!this.off0) this.off0 = { r: b.r, a: b.a, u: b.u };
        r = lerp(this.off0.r, far, smooth(q)); a = this.off0.a + angDiff(this.off0.a, a) * Math.min(1, q * 2.4); u = lerp(this.off0.u, BELL_U, q) + Math.sin(Math.PI * q) * 190; k = 70;
        mv = { x: Math.cos(a) * 0.8, y: Math.sin(a) * 0.8, u: -0.5 };
      }
    } else if (st === 'strike' && S && S.look === 'whirl') {
      // round and round over his head, and down onto its ring as it lands
      const R0 = WHIRL[S.ring3][2], drop = smooth(clamp((t - this.T + 0.2) / 0.16, 0, 1)), up = smooth(clamp(this.wasT / 0.25, 0, 1));
      this.orb -= dt * (S.ring3 === 2 ? 9 : S.ring3 ? 11 : 13);
      a = this.orb; r = R0; u = lerp(lerp(BELL_U + 12, 205 + S.ring3 * 14, this.si ? up : smooth(clamp(t / 0.5, 0, 1))), BELL_U + 12, drop); k = this.t < 0.4 ? 9 : 22;
      b.a = a;
      mv = { x: Math.cos(a), y: Math.sin(a), u: -0.35 };
    } else if (st === 'set') {
      // lowered to the floor, then over onto its side
      const q = smooth(clamp((t - 0.35) / 0.3, 0, 1)), o = this.path || { x: this.x, y: this.y, R: 1, a0: 0 }, p0 = { x: o.x + Math.cos(o.a0) * (o.R - 24), y: o.y + Math.sin(o.a0) * (o.R - 24) };
      a = dist(this, p0) > 30 ? angTo(this, p0) : this.aim; r = Math.max(66, Math.min(110, dist(this, p0))); u = lerp(96, 40, q); k = 9;
      mv = { x: lerp(0, Math.cos(o.a0), q), y: lerp(0, Math.sin(o.a0), q), u: -1 + q };
    } else if (this.sweep) {
      const B = this.shapes[0];
      a = B.ang + B.span / 2 - this.sweep.a; r = (B.r0 + B.r) / 2; u = BELL_U + 12; k = 70;
      mv = { x: Math.cos(a), y: Math.sin(a), u: -0.35 };
    } else if (this.spinT > 0 && this.S && this.S.look === 'short') {
      a = this.ang + 0.1; r = 185; u = 112; k = 40;
      mv = { x: Math.cos(a), y: Math.sin(a), u: -0.4 };
    } else if (st === 'hurl') {
      const w = t * 17;
      if (t < 1.2) { a = w; r = 120 + t * 20; u = 225; k = 40; mv = { x: Math.cos(a), y: Math.sin(a), u: -0.3 }; } else { a = b.a; r = lerp(140, 420, clamp((t - 1.2) / 0.5, 0, 1)); u = 225 + (t - 1.2) * 1300; k = 30; }
    } else if (st === 'fetch' && t < 1.1) {
      const q = smooth(clamp((t - 0.55) / 0.55, 0, 1));
      a = this.ang + 0.5; r = lerp(b.r, 80, q * 0.2); u = lerp(b.u, 120, q * 0.2); k = 14;
    } else if (st === 'down' && this.downKind === 'belled') { a = this.ang; r = 10; u = 190; k = 30; } else if (bl) { a = this.aim + bl[0]; r = bl[1]; u = bl[2]; if (['intro'].includes(st)) a = this.ang + bl[0]; } else if (['requiemGo', 'requiem'].includes(st) && (st === 'requiem' || t > 1.5)) {
      a = this.ang; r = 92; u = BELL_U + 26; k = 8;
      mv = { x: -Math.sin(this.ang) * (this.bellSw || 0) * 0.9, y: Math.cos(this.ang) * (this.bellSw || 0) * 0.9, u: -1 };
    } else if (st === 'turn') {
      // mouth up in front of him, then swung onto his arm
      const q = smooth(clamp((t - 2.5) / 0.6, 0, 1)), L = J.aL[2];
      a = t < 2.5 ? this.ang : angTo(this, L); r = t < 2.5 ? 100 : lerp(100, dist(this, L) + 20, q); u = t < 2.5 ? 24 : lerp(24, L.u, q); k = 9;
      mv = t < 2.5 ? { x: 0, y: 0, u: 1 } : { x: -Math.cos(this.ang), y: -Math.sin(this.ang), u: 1 - q };
    } else if (st === 'dying' || st === 'corpse') {
      const q = st === 'corpse' ? 1 : smooth(clamp((t - 1.2) / 1.1, 0, 1));
      a = this.ang + 0.2; r = 112; u = lerp(BELL_U + 46, BELL_U, q); k = 5; mv = { x: 0, y: 0, u: -1 };
    } else if (this.worn) { const L = J.aL[2]; a = angTo(this, L); r = dist(this, L) + 30; u = L.u; k = 30; } else if (st === 'recover' && this.was && this.was.free && this.was !== BELL.strikes.long && t < this.recoverT * 0.5) { a = b.a; r = b.r; u = b.u; } else {
      // hanging from his fist; as he walks, it drags behind
      const trail = this.rig.feet.on ? 1 : 0, ha = angTo(this, h);
      a = ha + trail * 0.5; r = dist(this, h) + 8 + trail * 26; u = Math.min(Math.max(BELL_U, h.u - 8), BELL_U + 8); k = 6;
    }
    if (!thrown) this.off0 = null;
    const e = 1 - Math.exp(-k * dt);
    b.a += angDiff(b.a, a) * e; b.r += (r - b.r) * e; b.u += (u - b.u) * e;
    b.x = this.x + Math.cos(b.a) * b.r; b.y = this.y + Math.sin(b.a) * b.r;
    const vx = (b.x - ox) / dt, vy = (b.y - oy) / dt, c = Math.cos(this.ang), n = Math.sin(this.ang);
    const goal = mv || (m ? { x: c * m[0] - n * m[1], y: n * m[0] + c * m[1], u: m[2] } : { x: clamp(-vx * 0.0016, -0.6, 0.6), y: clamp(-vy * 0.0016, -0.6, 0.6), u: -1 }), g = M.norm(goal), q = 1 - Math.exp(-12 * dt);
    this.mouth = M.norm({ x: lerp(this.mouth.x, g.x, q) + 1e-4, y: lerp(this.mouth.y, g.y, q), u: lerp(this.mouth.u, g.u, q) });
    this.turn += (b.r - (this.lr || b.r)) * 0.03; this.lr = b.r;
    if (Math.hypot(vx, vy) > 60 && b.u < BELL_U + 14 && Math.random() < dt * 16) FX.dust(b.x, b.y, 1, Math.atan2(-vy, -vx), { speed: 90, size: 7 });
  }

  // ------------------------------------------------------------ drawing

  drawGround(ctx) {
    if (this.pend) { const [s, k] = this.pendMark(); Shape.draw(ctx, s, k); }
    if (this.red) BellRed.drawGround(ctx, this);
    // (from just behind the bell: its back half still hits as it goes over)
    if (this.roll && this.roll.k < 0.97) Shape.draw(ctx, this.rollShape(this.roll, Math.max(0.001, this.roll.k - 74 / this.roll.R / TAU)), 1);
    if (this.state === 'set' && this.path) Shape.draw(ctx, this.rollShape(this.path), clamp(this.t / ROLL.tell, 0, 1));
    if (this.state !== 'strike') return;
    const S = this.S, k = clamp(this.t / this.T, 0, 1), next = BELL.strikes[this.plan[this.si + 1]];
    if (this.sweep && this.sweep.skip) {
      for (let i = this.sweep.n; i < this.shapes.length; i++) Shape.draw(ctx, this.shapes[i], 1);
    } else if (this.sweep && this.sweep.drag) {
      const B = this.shapes[0], len = B.len - this.sweep.a;
      if (len > 20) Shape.draw(ctx, Shape.lane(B.x, B.y, B.ang, len, B.w), 1);
    } else if (this.sweep) {
      const B = this.shapes[0], a = this.sweep.a;
      if (a < B.span - 0.06) Shape.draw(ctx, Shape.band(B.x, B.y, B.ang - a / 2, B.span - a, B.r0, B.r), 1);
    } else for (const q of this.shapes) Shape.draw(ctx, q, k, S.blue ? '90,170,255' : undefined);
    if (next) {
      const f = { ...this.to, r: this.r }, tg = this.target(), a = dist(f, tg) > 20 ? angTo(f, tg) : this.aim, to = this.landing(next, f, a, tg);
      for (const q of this.shapesFor(next, to.x, to.y, a, f)) Shape.draw(ctx, q, 0, undefined, 'next');
    }
  }

  draw(ctx, alpha = 1) {
    const J = this.rig.lerpJ(alpha);
    if (!J) return;
    const s = this.state, S = this.S, blue = s === 'strike' && S.blue, w = this.worn;
    let tint = null;
    if (this.flash > 0) tint = { color: this.flash > 0.5 ? '#ffffff' : '#d8fff0', a: this.flash > 0.5 ? 1 : Math.min(0.2, this.flash * 4) };
    else if (blue) tint = { color: '#3a86e8', a: 0.14 + Math.abs(Math.sin(this.t * 22)) * 0.3 };   // the counter flash
    else if (s === 'intro' && this.dark > 0.1) tint = { color: '#04080c', a: this.dark };
    else tint = BellRed.tint(this);   // (Red: a red cast over him)
    const mace = this.act > 1 && !(S && S.look === 'peal' && s === 'strike') && !['dying', 'corpse'].includes(s);
    pixMon(ctx, J, G.settings.style, KITS.bell, {
      rig: this.rig, ...this.lit,
      m: {
        bell: this.bell, mouth: this.mouth, away: this.away || this.gone, worn: w, hood: this.hood, clapper: mace, crack: this.parts.bell.broken, bare: this.parts.helm.broken, jam: this.parts.reel.broken,
        hot: Math.round(this.hot * 5) / 5, dark: s === 'intro' ? 0 : this.dark, turn: this.turn, taut: this.taut,
      },
      alpha: s === 'corpse' && this.corpseFade !== undefined ? this.corpseFade : 1, tint,
      eyeBright: this.dark > 0.5 ? 0 : this.down ? 0.5 : 1.1 + this.hot * 0.4,
      cue: [s, this.si, this.locked ? 1 : 0, w ? 1 : 0, this.hood ? 1 : 0, this.away ? 1 : 0, this.act, s === 'strike' && this.t > this.T - 0.14 ? 1 + Math.floor((this.t - this.T + 0.14) / 0.04) : this.wasT < 0.12 ? -1 - Math.floor(this.wasT / 0.04) : 0].join('.'),
      fast: s === 'strike' || this.wasT < 0.4 || this.spinT > 0 || s === 'hurl' || s === 'set' || (s === 'down' && (this.t < 0.4 || this.hood)) || this.rang > 0.6,
      jolt: (G.hitstop > 0 && this.flash > 0) || this.hurtG > 0.6 ? 1.5 : 0,
    });
    // a ringing bell shivers in the air round it
    if (this.rang > 0.05 && !this.gone) {
      const q = w ? J.aL[2] : this.hood ? J.head : this.bell;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      glow(ctx, scrX(q.x, q.y), scrY(q.x, q.y, q.u - (w ? 0 : 24)), 60 + 40 * this.rang, BellRed.glow(this), 0.4 * this.rang);
      ctx.restore();
    }
    if (this.check) drawCheckBar(ctx, this.check, J.head, 90);
  }
}
for (const f of ['go', 'once', 'target', 'lookAgain', 'choose']) BellWarden.prototype[f] = Ashfang.prototype[f];
BELL.moves.spinOnly = ['spin'];

// ---------------------------------------------------------------- his shadow

// He keeps the clapper and wears the bell, and stands between you and whatever you are fighting.
const BS = { lead: 0.12, cols: ['#12083a', '#5a34d8', '#a88cff', '#f4ecff'] };
function bellBlow(look, o) {
  return {
    look, wind: 0.6, lock: 0.6, dur: 0.4, rec: 0.7, weight: 2, cry: 'none', ...o,
    go(m, tg) { m.did = false; m.step = tg && o.step ? clamp(dist(m, tg) - m.r - tg.r - 60, 0, o.step) : 0; },
    run(m, k, dt) {
      if (m.t < BS.lead) { m.go(m.step / BS.lead, dt); keepInRoom(m); }
      if (m.t < BS.lead || m.did) return;
      m.did = true;
      const hit = m.strike(o.shape(m), o.mult, { kb: o.kb || 300, stagger: o.stagger || 3, tier: 3, on: o.on ? t => o.on(m, t) : undefined });
      o.fx(m, hit);
    },
  };
}
// Holds an enemy's attention. A boss looks at whoever taunted it for as long as it lasts.
const TAUNT = 5;
function taunt(m, t) {
  if (t.isBoss) t.tgt = m, t.tauntT = G.simTime + TAUNT, t.tauntBy = m; else { t.forced = m; t.forcedT = TAUNT; }
  FX.ring(t.x, t.y, 10, 60 + t.r, '#b49cff', 0.4, 6);
}

Object.assign(KITS.bell, {
  body: 'brute', boss: true,
  def: { hp: 980, r: 46, s: 2.6, speed: 165, dmg: 22, xp: 0, soul: 0, armor: true, heavy: true },
  roam: { near: 60, far: 130, circle: 0.15, back: 0.2, face: true }, turn: 4, turnAim: 8, spawnT: 0.9, fallT: 1.3, flairT: 1.8,
  gore: ['#d8fff0', '#5c9c86', '#14302e'], hue: ['#7ce8cc', '#f4fffa', '#0a2a2e'],
  voice: { tell: 'bellGlint', attack: 'bellRush', none: 'bellStep', yelp: 'bellBlock', die: 'bellSet' },
  step(m, ft) { Sfx.play('bellStep'); FX.dust(ft.x, ft.y, 1, null, { speed: 50, size: 8, life: 0.4 }); },
  init(m) { Object.assign(m.m, { worn: true, clapper: true, hot: 0.3 }); },
  tick(m, dt, tg) {
    m.m.hot = chase(m.m.hot, ['windup', 'strike'].includes(m.state) ? 1 : 0.3, 6, dt);
    // the hunter has rung: he answers as soon as he can
    if (!m.ringBy || m.state !== 'chase') return;
    if (G.simTime < m.ringBy) { m.boost = KNELL.his; m.begin('toll', tg); }
    m.ringBy = 0;
  },
  moves: {
    swing: bellBlow('maceR', { range: [0, 190], step: 90, mult: 0.9, shape: m => Shape.cone(m.x, m.y, m.lungeAng, 2.2, 205), fx(m) { FX.slash({ x: m.x, y: m.y, ang: m.lungeAng, z: 76, cols: BS.cols, big: true, life: 0.26, sweep: 0.09, w: 54, r: 195, a0: 1.3, a1: -1.3, tilt: 0.14 }); Sfx.play('bellMace', 0); Cam.shake(4, 0.2); } }),
    over: bellBlow('maceO', { range: [20, 230], step: 100, wind: 0.75, rec: 0.9, mult: 1.5, weight: 1.5, stagger: 6, kb: 380, shape: m => { const p = m.ahead(125); return Shape.circle(p.x, p.y, 92); }, fx(m) { const p = m.ahead(125); FX.crack(p.x, p.y, 80); FX.ring(p.x, p.y, 16, 110, '#8a6cff', 0.4, 8); FX.dust(p.x, p.y, 12, null, { speed: 260, size: 10 }); Sfx.play('bellMace', 1); Cam.shake(8, 0.25); } }),
    bash: bellBlow('bash', { range: [60, 260], step: 190, wind: 0.65, mult: 1, weight: 1, kb: 520, stagger: 5, shape: m => Shape.lane(m.x, m.y, m.lungeAng, 170, 120), fx(m, hit) { const p = m.ahead(110); FX.ring(p.x, p.y, 14, 90, '#8a6cff', 0.35, 8); FX.star(p.x, p.y, 80, 1.2, m.lungeAng); Sfx.play('bellBlock'); Cam.shake(6, 0.2); } }),
    // strikes his own bell: everything near enough to hear it turns on him
    toll: bellBlow('dong', {
      range: [0, 240], wind: 0.8, rec: 0.8, mult: 1, weight: 1, kb: 200, stagger: 4, r: 260, shape: m => Shape.circle(m.x, m.y, 260), on: taunt,
      fx(m) { FX.ring(m.x, m.y, 40, 280, '#8a6cff', 0.6, 12); FX.ring(m.x, m.y, 20, 200, '#e4d8ff', 0.4, 6); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; FX.flame(m.x + Math.cos(a) * 190, m.y + Math.sin(a) * 190, { h: rand(28, 50), w: 9, life: rand(0.35, 0.6) }); } const h = m.rig.J.aL[2]; FX.star(h.x, h.y, h.u, 1.4, m.ang); Sfx.play('bellToll', 1); Cam.shake(8, 0.3); },
    }),
  },
  pose(m, st, t, x) {
    const look = m.move && m.move.look, R = m.rig;
    if (st === 'spawn') return { ...B_KNEEL, hL: hnd(18, -12, -14), vy: 0, vp: -0.2, hR: hnd(16, 14, -16), wp: -0.9, crouch: 17 - Math.min(12, t * 16), k: t < 0.1 ? 6 : 1 };
    if (st === 'windup') { const W = m.windDur(); return bellPose(look, t - W - BS.lead, W + BS.lead, x.now); }
    if (st === 'strike') return keyPose(t - BS.lead, BP[look].S);
    if (st === 'recover') return t < 0.25 ? { ...keyPose(0.3, BP[look].S), k: 1.2 } : { ...bellRest(R, 2), crouch: 4, k: 0.9 };
    // between fights he sets the clapper on the floor and leans on it
    if (st === 'flair') return { crouch: 3, lean: 0.36 + Math.sin(x.now * 1.35) * 0.03, head: -0.2, hR: hnd(19, 9, -9), wy: 0, wp: -1.35, hL: hnd(12, -20, -14), vy: -0.3, vp: -0.5, k: 1 };
    return R.feet.on ? bellWalk(R, 2) : bellRest(R, 2);
  },
  // He kneels, puts the bell down, and bows over it.
  dead(m, D) { return D.landed || D.kind === 'crumple' ? { ...B_KNEEL, lean: 0.8, head: -0.7, vy: 0, vp: -0.8, wp: -1.1, k: 1 } : null; },
  deadStep(m, D) { m.m.dark = clamp((D.t - 0.5) / 0.6, 0, 1); },
});

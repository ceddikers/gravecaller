'use strict';
// The Red Living Sheath: the serpent in the Red Drowned Grove (world/red.js). What it gains is written only in
// docs/plan/SPOILERS-red-gates.md. Everything here runs only when b.red is set, so a normal fight is exactly as it was.
// Loaded after serpent-moves.js.
//
// The Red ways of its moves play its own movements and add venom: seeps that bubble up out of the mud where it says,
// then spurt (spSeep, serpent.js), from the first act on. Its new Red moves have movements of their own (below).

const SP_RED = { swap: 0.6, lamp: [255, 90, 60], rain: { n: 6, from: 1.5, every: 0.36, wait: 0.85 } };
// a seep at (x, y), spurting after wait seconds (kept inside the arena)
function spRedSeep(b, x, y, wait) {
  const q = { x, y, r: 70 }; pitClamp(q, 30);
  const s = spSeep(b, q.x, q.y); s.wait = wait; G.projectiles.push(s);
  return s;
}
// seeps every step along a line from p at angle a, until the wall
function spRedLine(b, p, a, from, step, wait, gap) {
  for (let i = 0, d = from; i < 14; i++, d += step) {
    const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
    if (Math.hypot(x - PIT.cx, y - PIT.cy) > PIT.R - 40) break;
    spRedSeep(b, x, y, wait + i * gap);
  }
}
const spRedRing = (b, p, n, r, wait, a0 = rand(TAU)) => { for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n; spRedSeep(b, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, wait); } };

// ---------------------------------------------------------------- its Red movements (the user: Red moves "can be new
// moves with new animations")
// Bile Rain: it rears straight up, hood wide, head thrown back, and spits up into the air again and again; each gob
// comes down where you are as the venom there spurts
const SP_RED_RAIN = {
  name: 'Bile Rain', phase: 1, dur: 4.4, isNew: true,
  keys: [
    { t: 0, p: {} },
    { t: 0.55, p: { hx: 2, hs: 0, hu: 112, hp: 1.05, hy: 0, hood: 1, lit: 1, jaw: 0.5, nb: 1.4, rc: 23, k: 14, sway: 0 }, e: 'snap' },
    { t: 1.3, p: { hu: 116, hp: 1.15, jaw: 0.3 } },
    ...[...Array(SP_RED.rain.n)].flatMap((_, i) => { const t = SP_RED.rain.from + i * SP_RED.rain.every; return [{ t: t - 0.08, p: { hp: 1.2, hu: 114, jaw: 0.4, hy: (i % 2 ? 0.25 : -0.25) } }, { t: t + 0.04, p: { hp: 0.85, hu: 120, jaw: 1, hy: (i % 2 ? 0.15 : -0.15) }, e: 'in' }]; }),
    { t: 3.7, p: { hu: 90, hp: 0.4, jaw: 0.3, hood: 0.6, hy: 0 } },
    { t: 4.3, p: { ...SP_HOME, k: 10 } },
  ],
  live(b, ch, t) { if (t > 0.55 && t < 1.4) ch.hs += Math.sin(t * 52) * 0.8; if (b.grip === 'm') ch.jaw = Math.min(ch.jaw, 0.2); },
};
// Crossed Venom: the tail brings the sword down in front, then drags it flat across the mud from its left to its
// right: two furrows, crossed
const SP_RED_CROSS = {
  name: 'Crossed Venom', phase: 2, dur: 3.9, armed: true, torn: true, grip: 't', isNew: true,
  keys: [
    { t: 0, p: { ...SP_TAILED } },
    { t: 0.55, p: { tx: -8, ts: 8, tu: 124, tsp: 1.25, tsy: Math.PI, hx: 42, hs: -14, hu: 48, hy: 0, hp: -0.12, hood: 1, lit: 1, rc: 23, k: 13 } },
    { t: 1.0, p: { tu: 130, tsp: 1.35, tx: -14 } },
    { t: 1.22, p: { tx: 66, ts: 16, tu: 22, tsy: 0, tsp: -0.62, hs: -32, hy: -0.15, k: 60 }, e: 'in' },
    { t: 1.7, p: { tu: 22, k: 16 } },
    // drawn out to its left, low, the edge along the ground
    { t: 2.15, p: { tx: 58, ts: -70, tu: 18, tsy: -1.3, tsp: -0.35, hs: 20, hy: 0.35, k: 14 }, e: 'snap' },
    { t: 2.45, p: { tx: 60, ts: -76, tu: 16 } },
    { t: 2.62, p: { tx: 58, ts: 74, tu: 16, tsy: 1.3, tsp: -0.35, hs: -24, hy: -0.35, k: 60 }, e: 'in' },
    { t: 3.0, p: { ts: 78, k: 16 } },
    { t: 3.8, p: { ...SP_TAILED, k: 11, lit: 0, rc: 27, sway: 1 } },
  ],
  ev: [
    [1.28, b => { const s = b.bladeAt(1); FX.crack(s.x, s.y, 120, 1.8); FX.star(s.x, s.y, 4, 1.4); b.dig(s.x, s.y, 26); Cam.shake(10, 0.35); b.freeze = 0.08; FX.slash({ x: b.x, y: b.y, ang: b.dir, a0: 1.9, a1: -0.25, r: 190, w: 34, z: 10, tilt: Math.PI / 2, cols: SP_SLASH, life: 0.22, sweep: 0.06 }); }],
    [2.62, b => { FX.slash({ x: b.x, y: b.y, ang: b.dir, a0: -1.1, a1: 1.1, r: 300, w: 30, z: 6, cols: SP_SLASH, life: 0.26, sweep: 0.14 }); Cam.shake(7, 0.3); }],
  ],
  tick(b, dt, t) { if (t > 2.6 && t < 2.85) { const s = b.bladeAt(0.9); if (s && Math.random() < 0.8) FX.dust(s.x, s.y, 3, null, { speed: 120, up: 60, size: 8, color: SP_DUST, life: 0.5 }); } },
};

// [id, the move it plays (one of its own, or its own Red one), what it adds: [when, b => ...]]
const SP_RED_MOVES = {
  // ---- its own moves, the Red way
  // the bite, then venom up along its line past where it bit
  rStrike: ['strike', [[0.95, b => { const B = b.body; spRedLine(b, B.point(12, 0), B.dir, 200, 95, 0.75, 0.1); }]]],
  // the slam, then a ring of venom round where it fell
  rSlam: ['slam', [[1.35, b => { const p = b.body.point(122, 0); spRedRing(b, p, 7, 230, 0.95); }]]],
  // the spray, and four seeps where it fell farthest
  rSpit: ['spit', [[1.9, b => { const B = b.body; for (let i = 0; i < 4; i++) { const a = B.dir - 0.75 + i * 0.5; spRedSeep(b, B.base.x + Math.cos(a) * 300, B.base.y + Math.sin(a) * 300, 0.9 + i * 0.12); } }]]],
  // the chop, then venom runs on along its line to the wall
  rChop: ['chop', [[1.3, b => { const B = b.body; spRedLine(b, B.base, B.dir, 380, 80, 0.55, 0.07); }]]],
  // the wheel, then a ring of venom just past its reach: step in once it has passed
  rWheel: ['wheel', [[1.95, b => { const B = b.body; spRedRing(b, B.base, 10, 360, 0.9); }]]],

  // ---- new
  // Bile Rain: it sprays up, and the venom comes down on where you are, again and again. Keep moving
  rRain: [SP_RED_RAIN, [...[...Array(SP_RED.rain.n)].map((_, i) => [SP_RED.rain.from + i * SP_RED.rain.every, b => { const P = G.player, s = spRedSeep(b, P.x, P.y, SP_RED.rain.wait); b.body.spit(b.body.mouth(), { x: s.x, y: s.y }, { time: SP_RED.rain.wait, r: 30, big: 1 }); Sfx.play('spSpray'); }])]],
  // Crossed Venom: the tail chops, and venom runs out both ways across the chop's line
  rCross: [SP_RED_CROSS, [[2.58, () => Sfx.play('spSwing', 1)], [1.3, b => { const B = b.body; spRedLine(b, B.base, B.dir, 380, 85, 0.6, 0.08); }], [2.64, b => { const B = b.body, p = { x: B.base.x + Math.cos(B.dir) * 250, y: B.base.y + Math.sin(B.dir) * 250 }; for (const s of [1, -1]) spRedLine(b, p, B.dir + s * Math.PI / 2, 0, 85, 0.5, 0.06); }]]],
};
for (const [id, [from, add]] of Object.entries(SP_RED_MOVES)) {
  SP_ACTS[id] = typeof from === 'string' ? SP_ACTS[from] : from;
  const M = SPM[typeof from === 'string' ? from : id === 'rRain' ? 'spit' : 'chop'];
  SPM[id] = { ...M, red: id, at: [...(M.at || []), ...add].sort((a, b) => a[0] - b[0]), end: SP_ACTS[id].dur };
}
// Crossed Venom's second blow: the drag across, a lane 250 out in front, square to its line
SPM.rCross.hits = [...SPM.chop.hits, { t: 2.62, w: 2.15, blow: 'reap', at: b => { const B = b.body, a = B.dir + Math.PI / 2, c = { x: B.base.x + Math.cos(B.dir) * 230, y: B.base.y + Math.sin(B.dir) * 230 }; return Shape.lane(c.x - Math.cos(a) * 300, c.y - Math.sin(a) * 300, a, 600, 80); } }];
SPM.rCross.link = 3.3;
// Bile Rain: no spray in front; it all comes down from above
SPM.rRain.hits = [];
SPM.rRain.link = SP_RED.rain.from + SP_RED.rain.n * SP_RED.rain.every + 0.2;

const SP_RED_WAY = [{ strike: 'rStrike', slam: 'rSlam', spit: 'rSpit' }, { chop: 'rChop', wheel: 'rWheel', strike: 'rStrike' }, { chop: 'rChop', wheel: 'rWheel', slam: 'rSlam', strike: 'rStrike' }];
const SP_RED_SETS = [
  [['rRain'], ['rRain', 'strike'], ['rSlam', 'rStrike']],
  [['rCross'], ['rRain', 'cut'], ['rWheel', 'rChop']],
  [['rCross', 'wheel'], ['rRain', 'rCross'], ['rWheel', 'rRain']],
];
let spRedActs = null;
const spRedActsNow = () => spRedActs || (spRedActs = SP_FIGHT.acts.map((A, i) => ({ ...A, sets: [...A.sets, ...SP_RED_SETS[i]] })));

{
  const SP = Serpent.prototype, get = k => Object.getOwnPropertyDescriptor(SP, k).get;
  const might = get('dmgMult'), name = get('barName'), seam0 = SP.seam, light0 = SP.light;
  Object.defineProperty(SP, 'dmgMult', { get() { return might.call(this) * (this.red ? RED.bossDmg : 1); }, configurable: true });
  Object.defineProperty(SP, 'barName', { get() { const n = name.call(this); return this.red ? n.replace('THE LIVING SHEATH', 'THE RED SHEATH') : n; }, configurable: true });
  SP.seam = function () {
    if (!this.red) return seam0.call(this);
    const A = SP_FIGHT.acts; SP_FIGHT.acts = spRedActsNow();
    try { seam0.call(this); } finally { SP_FIGHT.acts = A; }
    const W = SP_RED_WAY[this.act - 1];
    this.queue = this.queue.map(m => (W[m] && Math.random() < SP_RED.swap ? W[m] : m));
  };
  SP.light = function () { const o = light0.call(this); if (this.red) o.col = o.col.map((v, i) => Math.round(lerp(v, SP_RED.lamp[i], 0.45))); return o; };
}
// the feat: never poisoned four deep in the Red grove
{
  const poison0 = spPoison;
  spPoison = function (e, n) {
    poison0(e, n);
    if (e !== G.player || !G.boss || !G.boss.red || !G.run) return;
    const q = G.projectiles.find(p => p instanceof SpVenom && p.e === e && !p.dead);
    if (q && q.n >= 4) G.run.spSoaked = true;
  };
}
// a Red Gate's serpent: more health, harder blows, its own moves
{
  const B = BOSSES.serpent, place0 = B.place;
  B.place = function (room) {
    const b = place0.call(this, room);
    if (isRed()) { b.red = true; b.maxHp = b.hp = Math.round(SP_FIGHT.hp * RED.bossHp); }
    return b;
  };
  let lab = B.lab;
  Object.defineProperty(B, 'lab', { get: () => (isRed() ? [...lab, ...Object.keys(SP_RED_MOVES)] : lab), set: v => { lab = v; }, configurable: true });
}
Object.assign(RANGES.serpent, { rRain: ':12', rCross: ':10' });
RED_BOSSES.push('serpent');
RED_FEATS.push({ id: 'rSerpent', boss: 'serpent', name: 'Clean Blood', title: 'The Unpoisoned', desc: 'Beat the Red Living Sheath without ever being poisoned four deep' });
RED_EARNED.serpent = run => !run.spSoaked;

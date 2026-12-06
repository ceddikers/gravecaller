'use strict';
// The Living Sheath, the second C-rank gate boss, in its drowned grove.
//
// A hunter's greatsword has been stuck through this serpent for longer than anyone knows. In the first
// half it fights with its fangs, its venom and its tail, and the hilt stands up out of its coil. Halfway,
// it bites the hilt and tears the sword out of itself. From then on it fights with the sword, held in its
// jaws or wound in the end of its tail, and passes it from one to the other. Whichever holds it decides
// what it can do: with the sword in its jaws, its tail is free to dig and lash; with the sword in its
// tail, its mouth is free to bite and spit. The wound it leaves keeps dripping venom.
//
// Its movements are in serpent-acts.js, its body in serpent-body.js and its look in serpent-model.js.
// A move here says which act it plays, what has to hold the sword, how near it has to be, and where and
// when each blow lands. The times are the act's own. The design is in tools/serpent/DESIGN.md.

// shove: how far it throws you. down: true knocks you down, false never does (blow() passes it on)
const SP_BLOWS = {
  fang: { dmg: 22, shove: 420 }, lash: { dmg: 19, shove: 560, down: true }, fall: { dmg: 26, shove: 560, down: true }, bile: { dmg: 9, shove: 140, venom: 2, down: false },
  erupt: { dmg: 19, shove: 420 }, eruptBig: { dmg: 25, shove: 640 }, seep: { dmg: 12, shove: 200, venom: 1, down: false }, pool: { dmg: 3, shove: 0, venom: 1 },
  cut: { dmg: 24, shove: 540 }, wheel: { dmg: 27, shove: 640 }, chop: { dmg: 29, shove: 520 }, furrow: { dmg: 24, shove: 560, venom: 2, down: false }, lance: { dmg: 31, shove: 720, venom: 1 }, reap: { dmg: 25, shove: 580 },
  shed: { share: 0.42, shove: 700, venom: 3 },
  mill: { dmg: 21, shove: 600, down: false }, ram: { dmg: 20, shove: 640 },   // Millstone: the spinning sword, and its body going round
};
const SP_FIGHT = {
  hp: 60000, r: 60, might: 3.9, reach: 1.12,
  gap: [[0.3, 0.55], [0.18, 0.4], [0.08, 0.25]],
  // how much faster than their acts each act's moves are
  tempo: [1.04, 1.1, 1.18],
  // where each act ends, and how low its health can go before that has happened
  change: 0.55, shed: 0.4, last: 0.25, floor: [0.5, 0.21, 0], floorShed: 0.36,
  turn: [1.5, 1.9, 2.3],   // how fast it turns to face you between moves (radians a second)
  acts: [
    { slow: 10, sets: [['strike', 'lash'], ['spit'], ['strike', 'strike'], ['burrow'], ['slam', 'lash'], ['spit', 'strike'], ['lash', 'slam'], ['burrow', 'strike'], ['strike', 'slam']] },
    { slow: 9, sets: [['cut', 'wheel'], ['lunge'], ['cleave'], ['reap', 'chop'], ['cut', 'cut'], ['strike', 'reap'], ['chop', 'spit'], ['wheel', 'lunge'], ['cut', 'slam'], ['mill']] },
    { slow: 8, sets: [['burrow', 'cut'], ['cleave', 'wheel'], ['reap', 'strike', 'chop'], ['lunge', 'lunge'], ['lash', 'wheel'], ['spit', 'chop', 'reap'], ['cut', 'lunge'], ['cleave'], ['slam', 'cut', 'wheel'], ['mill', 'cut']] },
  ],
};
const SP_PARTS = { hood: 1900, coil: 2300, tail: 1700 };
const SP_VENOM = { tick: 0.5, last: 3, k: 0.006, most: 5, pool: 0.8 };   // poison: each stack takes k of his health every tick. pool: how often standing in venom adds one
const SP_SEEP = { wait: 1.2, r: 66, every: [[9, 9], [2.6, 3.6], [1.9, 2.8]] };
const SP_MILL = { len: 10 + SP_BLADE, spin: 14, fly: 0.6, run: 6.2, fast: 2.1, drift: 110, r: [290, 100] };   // Millstone: the blade's reach (art px), its spin (rad/s), how long it goes round, how fast, how fast its loop drifts, and how near the middle and the wall it goes
const SP_MILL_ACTS = ['mill', 'millRun', 'millCatch'];
const SP_SHED = { time: 8, stagger: 1.4, dmg: 1 / 55, down: 6.5, safe: 150 };   // the stagger check

const spZ = b => AU * b.body.sc;
// part of a ring round its root, between two of its own (local) angles
function spArc(b, a0, a1, r0, r) { const B = b.body; return Shape.band(B.base.x, B.base.y, B.dir + (a0 + a1) / 2, Math.abs(a1 - a0), r0, r); }
function spCone(b, a0, a1, r) { const B = b.body; return Shape.cone(B.base.x, B.base.y, B.dir + (a0 + a1) / 2, Math.abs(a1 - a0), r); }

// needs: what has to be free or hold the sword ('m' jaws, 't' tail, 'mouth' the jaws empty, 'tail' the tail
//   empty). face: false if it doesn't turn to you first. far: how near you it has to be. aim: until when it
//   keeps turning to follow you.
// hits: t (when it lands), to (it sweeps until then), w (when its mark shows), blow, at(b): its shape,
//   sweep: [from, to] (its own angles, for a ring or fan that fills in as it goes), wheel (the same, from
//   wherever the blade is)
// link: when it can go on to the next move of a set. Moves that end with the sword somewhere else say so (grip).
const SPM = {
  strike: {
    needs: 'mouth', far: 330, aim: 0.36,
    hits: [{ t: 0.92, w: 0.38, blow: 'fang', at: b => { const B = b.body, p = B.point(12, 0); return Shape.lane(p.x, p.y, B.dir, 154 * spZ(b), 96); } }],
    link: 1.45, at: [[0.36, () => Sfx.play('spHiss', 0)], [0.88, () => Sfx.play('spBite')]],
  },
  lash: {
    needs: 'tail', face: false, far: 380,
    hits: [{ t: 0.95, to: 1.15, w: 0.42, blow: 'lash', sweep: [Math.PI + 1.65, Math.PI - 1.75], at: b => spArc(b, Math.PI - 1.75, Math.PI + 1.65, 30, 210) }],
    link: 1.6, at: [[0.4, () => Sfx.play('spRattle')], [0.93, () => Sfx.play('spWhip')]],
  },
  slam: {
    far: 320, aim: 0.48,
    hits: [{ t: 1.32, w: 0.5, blow: 'fall', at: b => { const p = b.body.point(122, 0); return Shape.circle(p.x, p.y, 118); } }],
    link: 2.2, at: [[0.45, () => Sfx.play('spHiss', 1)], [1.3, () => Sfx.play('spSlam')]],
  },
  spit: {
    needs: 'mouth', far: 360, aim: 0.38,
    hits: [{ t: 1.32, to: 1.86, w: 0.4, blow: 'bile', sweep: [-0.95, 1.05], at: b => spCone(b, -0.95, 1.05, 345) }],
    link: 2.7, at: [[0.4, () => Sfx.play('spHood')], [1.3, () => Sfx.play('spSpray')]],
  },
  burrow: {
    needs: 'tail', far: 2000, aim: 0.4, hits: [],
    at: [[0.45, () => Sfx.play('spRattle')], [0.98, () => Sfx.play('spDig')], [6.06, () => Sfx.play('spDig')]],
  },
  cut: {
    needs: 'm', far: 300, aim: 0.48,
    hits: [{ t: 1.1, to: 1.36, w: 0.5, blow: 'cut', sweep: [2.85, -0.05], at: b => spArc(b, -0.05, 2.85, 50, 292) }],
    link: 2.1, at: [[0.48, () => Sfx.play('spGrind')], [1.08, () => Sfx.play('spSwing', 0)]],
  },
  wheel: {
    needs: 'm', far: 280, aim: 0.42,
    hits: [{ t: 1.5, to: 1.92, w: 0.45, blow: 'wheel', wheel: true, at: b => { const B = b.body; return Shape.band(B.base.x, B.base.y, 0, TAU, 62, 288); } }],
    link: 2.9, at: [[0.44, () => Sfx.play('spGrind')], [1.48, () => Sfx.play('spSwing', 1)]],
  },
  cleave: {
    needs: 'm', far: 330, aim: 1.25, grip: 'm',
    hits: [{ t: 2.06, w: 1.3, blow: 'chop', at: b => { const B = b.body; return Shape.lane(B.base.x, B.base.y, B.dir, 335, 78); } }],
    at: [[0.7, () => Sfx.play('spWrap')], [1.35, () => Sfx.play('spGrind')], [2.04, () => Sfx.play('spSlam')], [2.6, () => Sfx.play('spDig')], [6.0, () => Sfx.play('spDig')], [6.75, () => Sfx.play('spWrap')]],
  },
  lunge: {
    needs: 'm', far: 560, near: 130, aim: 1.6,
    hits: [{ t: 2.08, to: 2.44, w: 1.62, blow: 'lance', run: true, at: b => { const B = b.body, D = b.lanceD(); B.goK = D / (312 * spZ(b)); return Shape.lane(B.base.x, B.base.y, B.dir, D + 300, 82); } }],
    at: [[0.45, () => Sfx.play('spCoat')], [1.6, () => Sfx.play('spHiss', 1)], [2.06, () => Sfx.play('spLunge')], [2.66, () => Sfx.play('spSpray')]],
  },
  reap: {
    needs: 't', face: false, far: 400,
    hits: [{ t: 1.25, to: 1.62, w: 0.45, blow: 'reap', sweep: [Math.PI + 1.72, Math.PI - 1.78], at: b => spArc(b, Math.PI - 1.78, Math.PI + 1.72, 50, 305) }],
    link: 2.4, at: [[0.44, () => Sfx.play('spRattle')], [1.24, () => Sfx.play('spSwing', 1)]],
  },
  chop: {
    needs: 't', far: 330, aim: 0.52,
    hits: [{ t: 1.27, w: 0.55, blow: 'chop', at: b => { const B = b.body; return Shape.lane(B.base.x, B.base.y, B.dir, 335, 78); } }],
    link: 2.0, at: [[0.55, () => Sfx.play('spGrind')], [1.24, () => Sfx.play('spSlam')]],
  },
  // Millstone: the sword spins in the middle while it goes round the arena (updateMill does the rest)
  mill: { needs: 'm', far: 2000, aim: 0.9, hits: [], custom: true, grip: 'm', at: [[0.5, () => Sfx.play('spGrind')], [1.15, () => Sfx.play('spWhip')]] },
  // passing the sword (a moment to hit it)
  swapT: { needs: 'm', face: false, far: 2000, hits: [], grip: 't', at: [[0.7, () => Sfx.play('spWrap')], [1.0, () => Sfx.play('spClick')]] },
  swapM: { needs: 't', face: false, far: 2000, hits: [], grip: 'm', at: [[0.95, () => Sfx.play('spClick')], [1.15, () => Sfx.play('spWrap')]] },
};

for (const k in SPM) SPM[k].end = SP_ACTS[k].dur;

// Poison: it builds up with each dose of venom, and wears off. It can't kill him.
class SpVenom {
  constructor(e) { Object.assign(this, { e, n: 0, t: 0, left: 0, x: e.x, y: e.y, z: 0, dead: false }); }
  add(n) { this.n = Math.min(SP_VENOM.most, this.n + n); this.left = SP_VENOM.last; }
  update(dt) {
    const e = this.e;
    this.x = e.x; this.y = e.y;
    this.left -= dt; this.t += dt;
    if (this.left <= 0 || e.dead) { this.dead = true; return; }
    if (Math.random() < dt * (6 + this.n * 4)) FX.bit(e.x + rand(-14, 14), e.y + rand(-8, 8), { z: rand(10, 60), vz: rand(40, 90), grav: -20, life: rand(0.4, 0.8), cols: ['#f2ffb4', '#a8d030', '#3e5810'] });
    if (this.t < SP_VENOM.tick) return;
    this.t -= SP_VENOM.tick;
    const v = Math.max(1, Math.round((e.maxHp || 300) * SP_VENOM.k * this.n));
    if (e.hp - v < 1) return;
    e.hp -= v;
    FX.text(e.x, e.y, '-' + v, '#b8e040', 12, 96);
    if (this.n >= 3 && Math.random() < 0.5) Sfx.play('spSizzle');
  }
  draw() {}
}
function spPoison(e, n) {
  if (!n || e.dead || e.decoy) return;
  let q = G.projectiles.find(p => p instanceof SpVenom && p.e === e && !p.dead);
  if (!q) G.projectiles.push((q = new SpVenom(e)));
  q.add(n);
  if (e === G.player) G.run.venom = (G.run.venom || 0) + n;
}

// Once the wound is open, venom seeps up out of the mud under him: it bubbles, then spurts.
function spSeep(b, x, y) {
  return new Stray(b, x, y, {
    r: SP_SEEP.r, wait: SP_SEEP.wait, stay: 0.2,
    mark: (g, q) => Shape.draw(g, Shape.circle(q.x, q.y, q.r), q.t / q.wait),
    paint: (g, q) => {
      if (q.done && q.t > q.wait + 0.15) return;
      const L = PixLayer.begin(g), [X, Y] = thScr(q.x, q.y), V = SP_KIT.pal.venom[0].map(PK), k = clamp(q.t / q.wait, 0, 1);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.39 + q.id, r = q.r * ART_S * 0.7 * hash2(i, q.id), ph = (q.t * (3 + k * 6) + hash2(i, 3, q.id)) % 1;
        if (hash2(i, 5, q.id) > k * 1.6) continue;
        const x = Math.round(X + Math.cos(a) * r), y = Math.round(Y + Math.sin(a) * r * TILT);
        L.dot(x, y, ph < 0.5 ? V[2] : V[3]); if (ph > 0.7) { L.dot(x - 1, y - 1, V[3]); L.dot(x + 1, y - 1, V[3]); }
      }
      L.end();
    },
    land: q => {
      Sfx.play('spSpurt'); Cam.shake(3, 0.12);
      FX.burst(q.x, q.y, 16, '#c2e040', { z: 4, speed: 200, up: 420, grav: 900, life: 0.7, size: 5 });
      FX.ring(q.x, q.y, 6, q.r * 1.1, '#a8d030', 0.3, 4);
      b.body.pool(q.x, q.y, 40, 3.5);
      for (const t of hostilesOf('foe')) if (!t.dead && Shape.hits(Shape.circle(q.x, q.y, q.r), t)) b.blow(t, SP_BLOWS.seep, { ang: angTo(q, t), shove: SP_BLOWS.seep.shove });
    },
  });
}

class Serpent {
  constructor(x, y) {
    this.isBoss = true; this.team = 'foe'; this.type = 'serpent'; this.name = 'THE LIVING SHEATH'; this.r = SP_FIGHT.r; this.z = 0;
    this.maxHp = this.hp = SP_FIGHT.hp;
    this.first = sceneSeen('serpentSeen') < 1;
    const B = (this.body = new SpBody(x, y, { first: this.first ? 'arrive' : 'arrive2', dir: Math.PI / 2 }));
    B.real = true; B.reach = SP_FIGHT.reach;
    B.hunt = () => { const t = this.target(); return { x: t.x, y: t.y }; };
    B.onUp = T => this.erupt(T);
    this.rig = B.rig;
    this.state = 'intro'; this.t = 0; this.did = {}; this.ci = 0;
    this.act = 1; this.setIdx = 0; this.queue = []; this.loops = 0; this.enrage = 0; this.gapT = 1; this.grip = null; this.coated = false;
    this.stagger = 0; this.flash = 0; this.stutter = 0; this.downT = 0; this.alpha = 1;
    this.parts = bossParts(SP_PARTS);
    this.check = null; this.shedDone = false; this.dead = false; this.tgt = null; this.log = [];
    this.marks = []; this.M = null; this.move = null; this.poolT = new Map();
    this.sync(); this.px = this.x; this.py = this.y;
  }

  sync() { const b = this.body; this.x = b.x; this.y = b.y; this.z = 0; this.ang = b.ang; this.segs = this.state === 'corpse' ? null : b.segs; this.rig.J = b.J; }
  get down() { return ['down', 'dying', 'corpse'].includes(this.state); }
  get head() { const J = this.body.J; return J ? { x: J.head.x, y: J.head.y } : { x: this.x, y: this.y }; }
  get dmgMult() { return SP_FIGHT.might * (1 + this.enrage * 0.1); }
  get staged() { return ['intro', 'change', 'turn', 'dying', 'corpse'].includes(this.state); }
  get untimed() { return this.state === 'change' || this.state === 'turn'; }
  get gaze() { return this.state === 'change' || this.state === 'dying' || this.state === 'turn'; }
  get shot() {
    const t = this.body.t;
    if (this.state === 'intro') return this.first ? (t < 3 ? { z: 1.2, k: 0.9, up: 60 } : { z: 1.35, k: 0.9, up: 110 }) : { z: 1.15, k: 0.8, up: 90 };
    if (this.state === 'change') return { z: t < 3.2 ? 1.45 : 1.2, k: 0.9, up: 90 };
    return this.state === 'dying' ? { z: t > 3 ? 1.25 : 1.4, k: 0.9, up: t > 3 ? 40 : 110 } : { z: 1.2, k: 0.8, up: 100 };
  }
  get two() { return this.act > 1; }
  get barName() { return this.act === 1 ? 'THE LIVING SHEATH' : this.act === 2 ? 'THE LIVING SHEATH, DRAWN' : 'THE LIVING SHEATH, BLEEDING'; }
  light() { const J = this.body.J, lit = J ? J.lit || 0 : 0; return { col: [168, 224, 48], a: (0.18 + lit * 0.45 + (this.coated ? 0.15 : 0)) * this.alpha, r: 220 + lit * 120 }; }
  // where he struck it: the part of its body nearest him
  hitPt(src) {
    const S = this.body.segs;
    if (!S || !src) return null;
    let best = S[0], bd = 1e9;
    for (const q of S) { const d = Math.hypot(q.x - src.x, q.y - src.y) - q.r; if (d < bd) { bd = d; best = q; } }
    const a = angTo(best, src);
    return { x: best.x + Math.cos(a) * best.r * 0.7, y: best.y + Math.sin(a) * best.r * 0.7, z: Math.max(18, best.u + 10), i: best.i };
  }
  // the act it rests in, and the one it slithers in, for wherever the sword is
  get stance() { return this.grip === 'm' ? 'guard' : this.grip === 't' ? 'guardT' : 'rest'; }
  get slither() { return this.grip === 'm' ? 'travelM' : this.grip === 't' ? 'travelT' : 'travel'; }
  play(id, dir = this.body.dir, o = {}) {
    if (this.mill && !SP_MILL_ACTS.includes(id)) this.endMill();   // (anything else that starts stops Millstone)
    if (this.cm && !this.cm.acts.includes(id)) this.endCm();         // (and the other set pieces: serpent-moves.js)
    this.body.play(id, dir, { keep: true, grip: this.grip, coat: this.coated, ...o });
  }

  // ------------------------------------------------------------ choosing what to do

  // Whether the sword is where a move needs it.
  fits(m) {
    const n = SPM[m].needs, g = this.grip;
    return !n || (n === 'm' ? g === 'm' : n === 't' ? g === 't' : n === 'bare' ? !g : n === 'mouth' ? g !== 'm' : g !== 't');
  }
  seam() {
    const k = this.hp / this.maxHp - 1e-6;
    if (this.act === 1 && k <= SP_FIGHT.change) { this.change(); return; }
    const back = this.grip === 'x' ? 'fetch' : 'swapM';
    if (this.act === 2 && !this.shedDone && k <= SP_FIGHT.shed) { if (this.grip !== 'm') { this.queue = [back]; return; } this.shed(); return; }
    if (this.act === 2 && this.shedDone && k <= SP_FIGHT.last) { if (this.grip !== 'm') { this.queue = [back]; return; } this.turn(); return; }
    this.queue = nextSetOf(this, SP_FIGHT.acts[this.act - 1], 3);
  }
  get least() { return this.maxHp * (this.act === 2 && !this.shedDone ? SP_FIGHT.floorShed : SP_FIGHT.floor[this.act - 1]); }

  startMove(m) {
    this.choose();
    if (G.lab && this.act < 2 && SPM[m].needs && ['m', 't'].includes(SPM[m].needs)) this.labForm(2);
    if (G.lab && SPM[m].needs === 'bare' && this.grip && this.grip !== 'x') this.labForm(1);
    if (!this.fits(m)) {
      // the sword has to change hands first
      if (!this.grip) { this.gapT = 0; return; }
      this.queue.unshift(m); m = this.grip === 'x' ? 'fetch' : this.grip === 'm' ? 'swapT' : 'swapM';
    }
    this.log.push({ m, t: G.run.time });
    if (this.log.length > 10) this.log.shift();
    this.then = m;
    const r = this.ready(m);
    if (r === true) this.begin(m); else if (r === 'turn') this.go('face'); else this.close();
  }
  // Near enough to start, and facing it (or near enough, and only needing to turn: 'turn').
  ready(m) {
    const M = SPM[m], B = this.body, q = this.target(), d = dist(B, q);
    if (d > M.far || (M.near && d < M.near && Math.hypot(B.x - PIT.cx, B.y - PIT.cy) < PIT.R - 300)) return false;
    const off = Math.abs(angDiff(B.dir, angTo(B, q)));
    return M.face === false || off < 0.55 ? true : off < 2.1 ? 'turn' : false;
  }
  // Slithers to where the move can start.
  close() {
    const M = SPM[this.then], q = this.target(), B = this.body;
    this.go('close');
    B.navTo = this.closeTo(M, q); B.navSlow = 1;
    this.play(this.slither, B.dir, { blend: 0.35 });
  }
  closeTo(M, q) {
    const B = this.body, d = dist(B, q);
    // (too near, for one that needs room: away from you, round toward the middle)
    if (M.near && d < M.near) { const a = angTo(q, { x: PIT.cx, y: PIT.cy }); return { x: q.x + Math.cos(a) * M.near * 1.8, y: q.y + Math.sin(a) * M.near * 1.8 }; }
    return { x: q.x, y: q.y };
  }
  // Stops where it is: the coil forms round a point a little behind its head.
  stopHere(m) {
    const B = this.body, J = B.J, a = B.navA, Z = AU * B.sc, at = { x: J.head.x - Math.cos(a) * 38 * Z, y: J.head.y - Math.sin(a) * 38 * Z };
    pitClamp(Object.assign(at, { r: 90 }), 10);
    const q = this.target(), dir = SPM[m] && SPM[m].face === false ? a : angTo(at, q);
    return { at, dir };
  }

  begin(m) {
    const M = SPM[m], B = this.body, fromTrail = !!B.act.trail;
    this.move = m; this.M = M; this.ai = 0; this.asked = false;
    let dir = B.dir, at;
    if (fromTrail) ({ at, dir } = this.stopHere(m));
    else if (M.face !== false) dir = B.dir + clamp(angDiff(B.dir, angTo(B, this.target())), -0.6, 0.6);
    this.play(m, dir, { at, gather: fromTrail ? 0.9 : 0, blend: 0.25 });
    this.marks = M.hits.map(h => ({ h, got: new Set(), shape: null, done: false }));
    this.go('move');
  }
  // How far the Venom Lance carries its root: past you, but never into the wall.
  lanceD() {
    const B = this.body, q = this.target(), along = (q.x - B.base.x) * Math.cos(B.dir) + (q.y - B.base.y) * Math.sin(B.dir);
    return Math.max(120, Math.min(clamp(along - 120, 200, 620), pitRay(B.base.x, B.base.y, B.dir, 110) - 290));
  }
  // what it can answer greed with, for where the sword is
  answers() { return (this.grip === 'm' ? ['cut', 'wheel'] : this.grip === 't' ? ['reap', 'strike'] : ['strike', 'lash']).filter(m => this.fits(m)); }

  updateMove(dt) {
    const B = this.body, M = this.M, t = B.t;
    // it keeps turning to follow you until its mark is down
    if (M.aim && t < M.aim && M.face !== false) { const want = angDiff(B.dir, angTo(B, this.target())); B.turnBy(clamp(want, -3 * dt, 3 * dt)); }
    while (this.ai < (M.at || []).length && t >= M.at[this.ai][0]) M.at[this.ai++][1](this);
    if (M.custom) { (M.run ? this[M.run] : this.updateMill).call(this, dt); return; }
    for (const k of this.marks) {
      const h = k.h;
      if (k.done) continue;
      if (!k.shape && t >= h.w) k.shape = bigger(h.at(this), h.wheel || h.sweep ? 1 : SP_FIGHT.reach);
      if (h.wheel && t >= h.t - 0.05 && k.a0 === undefined) { const s = B.bladeAt(0.8); k.a0 = s ? Math.atan2(s.y - B.base.y, s.x - B.base.x) : B.dir; }
      if (!k.shape || t < h.t) continue;
      const q = h.to ? clamp((t - h.t) / (h.to - h.t), 0, 1) : 1;
      this.land(h.blow, k.got, this.partOf(k, h, q));
      if (this.state !== 'move') return;
      if (q >= 1) k.done = true;
    }
    if (this.state !== 'move') return;
    if (moveOver(this, b => b.answers())) this.endMove();
  }
  // As much of a sweep as has gone round so far.
  partOf(k, h, q) {
    const s = k.shape[0], B = this.body;
    if (h.sweep) { const a0 = h.sweep[0], a = lerp(a0, h.sweep[1], q); return [{ ...s, ang: B.dir + (a0 + a) / 2, span: Math.max(0.15, Math.abs(a - a0)) }]; }
    if (h.wheel) { const a = -TAU * 1.04 * q; return [{ ...s, ang: k.a0 + a / 2, span: Math.max(0.15, Math.abs(a)) }]; }
    if (h.run) return [{ ...s, len: Math.max(40, s.len * q) }];
    return k.shape;
  }

  blow(t, D, opts) {
    const r = t.takeHit((D.share ? G.player.maxHp * D.share : D.dmg) * this.dmgMult / (D.share ? SP_FIGHT.might : 1), this, { down: D.down, ...opts });
    if (r === 'hit' && D.venom) spPoison(t, D.venom + (this.coated && D !== SP_BLOWS.pool ? 1 : 0));
    return r;
  }
  // Everything a blow touches, once each.
  land(blow, got, shapes) {
    const D = SP_BLOWS[blow];
    for (const t of hostilesOf('foe')) {
      if (t.dead || got.has(t)) continue;
      const s = shapes.find(v => Shape.hits(v, t));
      if (!s) continue;
      if (this.blow(t, D, { ang: s.k === 'lane' ? s.ang : angTo(this, t), shove: D.shove })) got.add(t);
    }
  }
  // The tail (or the blade) bursting up out of the ground.
  erupt(T) {
    const last = T.n === T.of - 1, D = this.move === 'cleave' ? SP_BLOWS.furrow : last ? SP_BLOWS.eruptBig : SP_BLOWS.erupt;
    Sfx.play(this.move === 'cleave' ? 'spSwing' : 'spBurst', last ? 1 : 0);
    if (this.state !== 'move' || !T.shape) return;
    for (const t of hostilesOf('foe')) if (!t.dead && Shape.hits(T.shape, t)) this.blow(t, D, { ang: angTo(T, t), shove: D.shove });
    if (this.coated) this.body.pool(T.x, T.y, 46, 3);
  }

  // ------------------------------------------------------------ Millstone
  // The user's move: it flings the sword into the middle of the arena, where it spins flat round its hilt
  // and cuts whatever touches it, and goes round the arena itself, clockwise or the other way (whichever
  // way it already faces). Its loop drifts toward however far from the middle he stands, so he has to
  // step in or out of its way as the head comes round, or dash through it; it never closes in (that's
  // Nhal's). Then the sword slows, tips and sticks point first, and it comes back and wrenches it out.
  // ph: throw, fly, spin, home, catch.
  updateMill(dt) {
    const B = this.body, c = { x: PIT.cx, y: PIT.cy }, L = SP_MILL.len * AU, P = this.target();
    const S = this.mill || (this.mill = { ph: 'throw', t: 0, a: 0, w: 0, tip: 0, snd: 0, hit: new Map(), ram: new Map() });
    S.t += dt;
    if (S.ph === 'throw' && B.t >= 1.16) {
      // let go: it flies from right where it was
      const o = B.swOut, rx = B.x - c.x, ry = B.y - c.y, z = rx * Math.sin(B.dir) - ry * Math.cos(B.dir);
      S.g0 = o ? { ...o.g } : { x: B.x, y: B.y, u: 90 }; S.d0 = o ? o.d : { x: 1, y: 0, u: 0 };
      S.a = Math.atan2(S.d0.y, S.d0.x); S.s = Math.abs(z) > 20 ? Math.sign(z) : pick([-1, 1]);
      S.ph = 'fly'; S.t = 0; S.w = SP_MILL.spin;
      B.over = { wb: 0, wm: 0, wt: 0, ww: 1 }; B.wDur = 0.01;
    }
    if (S.ph === 'throw') return;
    // the sword: in the air, spinning, slowing, then stuck point first
    S.a += S.w * S.s * dt;
    let g, d, n = { x: 0, y: 0, u: 1 };
    if (S.ph === 'fly') {
      const k = Math.min(1, S.t / SP_MILL.fly), e = smooth(k);
      g = { x: lerp(S.g0.x, c.x, e), y: lerp(S.g0.y, c.y, e), u: lerp(S.g0.u, 36, e) + 150 * Math.sin(Math.PI * k) };
      d = { x: Math.cos(S.a), y: Math.sin(S.a), u: S.d0.u * (1 - e) };
      if (k >= 1) {
        S.ph = 'spin'; S.t = 0; S.r = clamp(dist(P, c), SP_MILL.r[0], PIT.R - SP_MILL.r[1]);
        Sfx.play('spSlam'); Cam.shake(5, 0.25); FX.dust(c.x, c.y, 8, null, { speed: 200, size: 10, color: SP_DUST, life: 0.6 });
        B.navSlow = SP_MILL.fast; this.play('millRun', B.dir, { blend: 0.3 });
      }
    } else {
      if (S.ph !== 'spin' || S.t > SP_MILL.run - 0.8) S.w = Math.max(0, S.w - SP_MILL.spin * dt / 0.9);
      if (S.w < 1.5) S.tip = Math.min(1, S.tip + dt / 0.45);
      const e = smooth(S.tip), dn = { x: Math.cos(S.a) * 0.12, y: Math.sin(S.a) * 0.12, u: -1 }, side = { x: -Math.sin(S.a), y: Math.cos(S.a), u: 0 };
      g = { x: c.x, y: c.y, u: lerp(36 + Math.sin(this.t * 6) * 3, (SP_BLADE * 0.62 + 10) * AU, e) };
      d = { x: lerp(Math.cos(S.a), dn.x, e), y: lerp(Math.sin(S.a), dn.y, e), u: lerp(0.04, dn.u, e) };
      n = { x: side.x * e, y: side.y * e, u: 1 - e };
      if (S.tip >= 1 && !S.stuck) { S.stuck = true; Sfx.play('spClang'); FX.dust(c.x, c.y, 6, null, { speed: 90, size: 7, color: SP_DUST, life: 0.6 }); FX.ring(c.x, c.y, 6, 80, '#8a9a5a', 0.3, 4); B.dig(c.x, c.y, 22); }
    }
    const nl = v => { const l = Math.hypot(v.x, v.y, v.u) || 1; return { x: v.x / l, y: v.y / l, u: v.u / l }; };
    if (S.ph !== 'catch' || !S.caught) B.swW = { g, d: nl(d), n: nl(n) };
    // spinning, it cuts whatever comes near the middle
    if (S.w > 4) {
      S.snd += S.w * dt; if (S.snd > TAU * 2) { S.snd = 0; Sfx.play('spSwing', 0); }
      if (S.ph !== 'fly') for (const t of hostilesOf('foe')) {
        if (t.dead || (t.z || 0) > 60 || (S.hit.get(t) || 0) > G.simTime || dist(t, c) > L + (t.r || 0)) continue;
        if (this.blow(t, SP_BLOWS.mill, { ang: angTo(c, t), shove: SP_BLOWS.mill.shove })) S.hit.set(t, G.simTime + 0.55);
      }
    }
    // going round: the body hits whatever it runs into
    if ((S.ph === 'spin' || S.ph === 'home') && B.segs) for (const t of hostilesOf('foe')) {
      if (t.dead || (t.z || 0) > 50 || (S.ram.get(t) || 0) > G.simTime) continue;
      const q = B.segs.find(v => Math.hypot(v.x - t.x, v.y - t.y) < v.r + (t.r || 0));
      if (q && this.blow(t, SP_BLOWS.ram, { ang: angTo(q, t), shove: SP_BLOWS.ram.shove, down: S.ram.has(t) ? false : undefined })) S.ram.set(t, G.simTime + 0.8);   // (only the first touch knocks down)
    }
    if (S.ph === 'spin') {
      // round the arena, its loop drifting toward how far out he stands
      S.r += clamp(clamp(dist(P, c), SP_MILL.r[0], PIT.R - SP_MILL.r[1]) - S.r, -SP_MILL.drift * dt, SP_MILL.drift * dt);
      const h = B.J.head, th = Math.atan2(h.y - c.y, h.x - c.x) + S.s * 0.6;
      B.navTo = { x: c.x + Math.cos(th) * S.r, y: c.y + Math.sin(th) * S.r };
      if (S.t > SP_MILL.run) { S.ph = 'home'; S.t = 0; B.navSlow = 1.1; Sfx.play('spHiss', 1); }
    } else if (S.ph === 'home') {
      // back for the sword: it waits, slowing, until the sword has stuck
      const h = B.J.head, dh = dist(h, c);
      B.navTo = c; B.navSlow = S.stuck ? 1.1 : dh < 320 ? 0.25 : 1.1;
      if ((S.stuck && dh < SP_PICK.near) || S.t > 4) {
        const { at } = this.stopHere('mill');
        S.ph = 'catch'; S.t = 0;
        this.play('millCatch', angTo(at, c), { at, gather: 0.8, blend: 0.25 });
      }
    } else if (S.ph === 'catch') {
      if (!S.caught && B.t >= SP_PICK.bite) { S.caught = true; S.d0 = B.swW ? B.swW.d : null; B.over = null; B.swW = null; Sfx.play('spBite'); Cam.shake(3, 0.15); }
      this.pullStep(S, c);   // (serpent-moves.js)
      if (B.done) this.endMove();
    }
  }
  endMill() { const B = this.body; B.over = this.away ? SP_AWAY : null; B.navSlow = 1; this.mill = null; }
  drawMill(ctx) {
    const S = this.mill, B = this.body, c = { x: PIT.cx, y: PIT.cy };
    if (!S || S.ph === 'throw' || S.ph === 'catch') return;
    // the circle the sword cuts (a dashed edge: the blade itself is the warning, and so is its head)
    if (S.w > 4 && S.ph !== 'fly') Shape.draw(ctx, Shape.circle(c.x, c.y, SP_MILL.len * AU), 1, undefined, 'next');
    void B;
  }

  // Back to its stance where it is.
  rest() { this.play(this.stance, this.body.dir, { blend: 0.4 }); }
  endMove() {
    const M = this.M;
    if (M && M.grip) this.grip = M.grip;
    this.marks = []; this.move = null; this.M = null; this.check = null;
    this.gapT = this.queue.length ? 0.06 : rand(...SP_FIGHT.gap[this.act - 1]);
    this.rest(); this.go('idle');
  }

  // ------------------------------------------------------------ update

  update(dt) {
    this.flash -= dt;
    const B = this.body;
    if (this.state === 'corpse') { B.update(dt); this.sync(); return; }
    if (this.stutter > 0) { this.stutter -= dt; return; }
    this.t += dt;
    if (!this.down) this.stagger = Math.max(0, this.stagger - 2.5 * dt);
    const rate = ['move', 'close', 'face'].includes(this.state) ? SP_FIGHT.tempo[this.act - 1] : 1;
    // venom seeping up under him, once the wound is open
    strayStep(this, dt, this.act > 1 && ['move', 'idle', 'close', 'face'].includes(this.state) && !['swapT', 'swapM'].includes(this.move) && !this.cm && !this.mill && !this.away, SP_SEEP.every[this.act - 1], (x, y) => spSeep(this, x, y));
    this.poolHurt();
    this.stepExtras(dt);   // (serpent-moves.js)
    switch (this.state) {
      case 'intro': this.updateIntro(); break;
      case 'idle': {
        this.lookAgain();
        const q = this.target(), want = angDiff(B.dir, angTo(B, q)), r = SP_FIGHT.turn[this.act - 1];
        B.turnBy(clamp(want, -r * dt, r * dt));
        this.gapT -= dt;
        if (this.gapT > 0) break;
        if (!this.queue.length) { this.seam(); if (this.state !== 'idle') break; }
        // someone behind it gets its tail
        if (!this.queue.length || this.queue[0] !== 'lash') { const back = Math.abs(want) > 2.2 && dist(B, q) < 300, tailUp = this.fits('lash') ? 'lash' : this.fits('reap') ? 'reap' : null; if (back && tailUp && Math.random() < 0.6 && this.setIdx > 1) this.queue.unshift(tailUp); }
        if (this.queue.length) this.startMove(this.queue.shift());
        break;
      }
      case 'close': {
        this.lookAgain();
        const q = this.target(), M = SPM[this.then];
        B.navTo = this.closeTo(M, q);
        const d = dist(B.J.head, q), ok = M.near && dist(B, q) < M.near ? dist(B, q) > M.near * 1.3 : d < M.far * 0.62;
        if (ok || this.t > 3.2) this.begin(this.then);
        break;
      }
      // turning in place to face you before a move
      case 'face': {
        const want = angDiff(B.dir, angTo(B, this.target()));
        B.turnBy(clamp(want, -2.6 * dt, 2.6 * dt));
        if (Math.abs(want) < 0.4 || this.t > 1.1) this.begin(this.then);
        break;
      }
      case 'move': this.updateMove(dt); break;
      case 'jar': if (B.done) jarDone(this); break;
      case 'down':
        if (this.t >= this.downT && this.once('up')) this.play('getup', B.dir, { blend: 0.15 });
        if (this.did.up && B.done) { this.stagger = 0; this.queue = []; this.endMove(); }
        break;
      case 'shed': this.updateShed(dt); break;
      case 'change': this.updateChange(); break;
      case 'turn': this.updateTurn(); break;
      case 'dying': this.updateDying(dt); break;
    }
    if (this.away) this.awayPose();   // (the sword lying somewhere: serpent-moves.js)
    B.update(dt * rate);
    if (this.state === 'close') { const h = B.J.head; if (Math.hypot(h.x - PIT.cx, h.y - PIT.cy) > PIT.R - 60) B.navTo = { x: PIT.cx, y: PIT.cy }; }
    this.sync();
  }
  // Standing in its venom poisons him.
  poolHurt() {
    const B = this.body;
    if (!B.pools.length || this.staged) return;
    for (const t of hostilesOf('foe')) {
      if (t.dead || (t.z || 0) > 10 || (this.poolT.get(t) || 0) > G.simTime) continue;
      if (B.pools.some(p => p.life > 0.4 && p.max - p.life > 0.25 && Math.hypot(t.x - p.x, t.y - p.y) < p.r * 0.8 + (t.r || 0) * 0.4)) {
        // (it doesn't strike: it only poisons, a little at a time)
        this.poolT.set(t, G.simTime + SP_VENOM.pool);
        spPoison(t, 1);
      }
    }
  }

  // ------------------------------------------------------------ the stagger check: Shedding

  // It coils up tight and its old skin starts to split. Stop it before it's out of it, or it throws the
  // whole skin off in a wave of venom. Right against its coil the wave goes over you.
  shed() {
    this.shedDone = true; this.queue = []; this.marks = [];
    this.go('shed');
    this.play('shed', this.body.dir, { blend: 0.4 });
    this.check = { v: 100, max: 100, time: SP_SHED.time, left: SP_SHED.time };
    Sfx.play('spShed'); Stage.darken(0.2);
  }
  updateShed(dt) {
    const B = this.body, C = this.check;
    if (this.did.burst) { if (B.done) { Stage.darken(0); this.endMove(); } return; }
    C.left -= dt;
    if (Math.random() < 0.2) Sfx.play('spPeel');
    if (C.v <= 0) {
      this.check = null; Stage.darken(0);
      G.run.staggers++; G.run.skinned = (G.run.skinned || 0) + 1; G.player.gainAuth(AUTH.stagger);
      Sfx.play('stagger'); Sfx.play('spHiss', 2); feel(5, this);
      FX.ring(this.x, this.y, 40, 420, '#ded2a8', 0.6, 12);
      this.knockDown(SP_SHED.down);
      return;
    }
    if (C.left <= 0 && this.once('burst')) {
      this.check = null;
      this.play('shedEnd', B.dir, { blend: 0.2 });
      Sfx.play('spBurst', 1); Sfx.play('spHiss', 2); Cam.shake(12, 0.6);
      FX.ring(this.x, this.y, SP_SHED.safe, 900, '#c2e040', 0.8, 14);
      for (let i = 0; i < 40; i++) { const a = rand(TAU), d = rand(SP_SHED.safe, PIT.R); B.spit({ x: this.x, y: this.y, z: 60 }, { x: this.x + Math.cos(a) * d, y: this.y + Math.sin(a) * d }, { time: 0.3 + d / 1400, kind: 'venom', pool: Math.random() < 0.3 ? 4 : 0, r: 30 }); }
      const s = Shape.band(this.x, this.y, 0, TAU, SP_SHED.safe, PIT.R * 2);
      for (const t of hostilesOf('foe')) if (!t.dead && Shape.hits(s, t)) this.blow(t, t === G.player ? SP_BLOWS.shed : SP_BLOWS.eruptBig, { ang: angTo(this, t), shove: 700, hazard: t === G.player, down: true });
    }
  }

  // ------------------------------------------------------------ thrown back, and knocked down

  jar() {
    if (this.state === 'shed') return false;
    this.queue = []; this.marks = []; this.move = null; this.M = null;
    this.play('jar', this.body.dir, { blend: 0.08 });
    this.go('jar');
    Sfx.play('spHiss', 2);
  }
  knockDown(sec) {
    this.downT = sec; this.queue = []; this.check = null; this.marks = []; this.move = null; this.M = null;
    this.play('down', this.body.dir, { blend: 0.1 });
    this.go('down');
    Sfx.play('spThud');
  }
  onPerfectDodged() { this.addStagger(20); }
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

  // ------------------------------------------------------------ being hit

  // Whichever part of it is nearest him: the head and hood, the tail and its spade, or the coil between.
  partFor(src) {
    const p = this.hitPt(src);
    if (!p) return 'coil';
    return p.i < 0 || p.i < 6 ? 'hood' : p.i > 25 ? 'tail' : 'coil';
  }
  takeHit(dmg, src, opts = {}) {
    if (this.staged) return null;
    const P = G.player, mine = src === P;
    if (this.down) dmg *= 1.3;
    if (this.parts.coil.broken) dmg *= 1.12;
    if (this.check && mine) this.check.v -= (opts.stagger || 1.5) * SP_SHED.stagger + dmg * SP_SHED.dmg;
    if (mine) { this.struckAt = G.simTime; chipPart(this, this.partFor(P), dmg * partShare(this), opts.echo); }
    this.flash = 0.07;
    const B = this.body, a = opts.ang || 0, c = Math.cos(a - B.ang), s = Math.sin(a - B.ang), k = (opts.tier || 1) >= 2 ? 3.2 : 1.6;
    if (!this.down && this.state !== 'shed') B.kick = { f: c * k, s: s * k, u: 1.4 * k };
    const at = src && this.hitPt(src);
    if (at) FX.burst(at.x, at.y, (opts.tier || 1) >= 2 ? 6 : 3, '#7aa01c', { z: at.z, speed: 180, up: 120, grav: 700, life: 0.4, size: 3 });
    this.hurt(dmg);
    if (this.state !== 'dying') this.addStagger(mine ? opts.stagger || 1.5 : opts.stagger || 1);
    return 'hit';
  }
  hurt(v) {
    this.hp = Math.max(this.least, this.hp - v);
    if (this.hp <= 0) this.die();
  }
  partAt(name) {
    const J = this.body.J, h = J.head, near = this.hitPt(G.player) || { x: this.x, y: this.y, z: 20 };
    if (name === 'hood') return { x: h.x, y: h.y, u: h.u, r: 44 };
    if (name === 'tail') { const p = J.pts[SP_N - 3]; return { x: p.x, y: p.y, u: p.u + 6, r: 40 }; }
    return { x: near.x, y: near.y, u: near.z, r: 44 };
  }
  breakPart(name) {
    const part = this.parts[name], at = this.partAt(name);
    part.broken = true; part.hp = 0;
    G.run.parts = (G.run.parts || 0) + 1;
    G.player.gainAuth(AUTH.part);
    Sfx.play('break'); Sfx.play('spCrack'); feel(5, this);
    const cols = { hood: ['#949a62', '#4e5c30', '#c2e040'], coil: ['#828a52', '#30422c', '#ded2a8'], tail: ['#cec29a', '#726448', '#262016'] }[name];
    FX.burst(at.x, at.y, 30, cols[0], { speed: 520, life: 0.9, size: 9, up: 380, grav: 800, z: at.u + 10 });
    FX.bitBurst(at.x, at.y, at.u + 10, 34, { speed: 430, up: 380, life: 0.9, cols });
    if (name === 'hood') this.body.broke = { ...this.body.broke, hood: true };
  }

  // ------------------------------------------------------------ staged moments

  cues(list, t) { while (this.ci < list.length && t >= list[this.ci][0]) { const c = list[this.ci++]; if (typeof c[1] === 'function') c[1](this); else Sfx.play(...c.slice(1)); } }

  updateIntro() {
    const B = this.body;
    if (this.once('setup')) { Stage.letterbox(true); G.lockInput = true; }
    this.cues(SP_CUES[this.first ? 'arrive' : 'arrive2'], B.t);
    if (!B.done) return;
    if (this.first && !G.trial && !G.lab) { G.save.serpentSeen = Math.max(1, G.save.serpentSeen || 0); writeSave(); }
    Stage.letterbox(false); G.lockInput = false;
    this.ci = 0; this.endMove(); this.gapT = 0.6;
  }
  // The Unsheathing: it bites the hilt in its own back and tears the sword out.
  change() {
    this.queue = []; this.marks = []; this.ci = 0; this.move = null; this.M = null;
    Stage.letterbox(true); Stage.darken(0.12);
    for (const q of G.projectiles) if (q.team === 'foe' || q instanceof Stray) q.dead = true;
    this.play('tear', this.body.dir, { blend: 0.5 });
    this.go('change');
    Sfx.play('spHiss', 1);
  }
  updateChange() {
    const B = this.body;
    this.cues(SP_CUES.change, B.t);
    if (!B.done) return;
    Stage.letterbox(false); Stage.darken(0);
    this.grip = 'm';
    if (!G.trial && !G.lab) { G.save.serpentSeen = 2; writeSave(); }
    this.nextAct(2);
  }
  nextAct(n) {
    this.act = n; this.setIdx = 0; this.bag = null; this.queue = []; this.enrage = Math.floor(this.enrage / 2); this.ci = 0;
    this.endMove(); this.gapT = 0.7;
  }
  // The last act: the wound opens up, and venom runs down the blade and stays on it.
  turn() {
    this.queue = []; this.marks = []; this.ci = 0; this.move = null; this.M = null;
    Stage.letterbox(true); Stage.darken(0.18);
    this.play('wake3', this.body.dir, { blend: 0.3 });
    this.go('turn');
  }
  updateTurn() {
    const B = this.body;
    this.cues(SP_CUES.wake3, B.t);
    if (!B.done) return;
    Stage.letterbox(false); Stage.darken(0.06);
    this.coated = true;
    this.nextAct(3);
  }

  die() {
    if (this.state === 'dying') return;
    this.hp = 0; this.check = null; this.queue = []; this.ci = 0; this.marks = []; this.move = null; this.M = null;
    this.stopExtras();   // (serpent-moves.js: waves and husks go, a sword in the air comes down)
    G.lockInput = true; Stage.letterbox(true);
    feel(6, this); Sfx.intensity(false);
    FX.ring(this.x, this.y, 40, 600, '#ffffff', 0.8, 12);
    G.hazards = []; G.projectiles = G.projectiles.filter(q => q.team !== 'foe' && !(q instanceof Stray));
    this.go('dying');
    this.play('dying', this.body.dir, { blend: 0.2 });
  }
  updateDying() {
    const B = this.body;
    this.cues(SP_CUES.dying, B.t);
    if (B.t < 6) return;
    this.state = 'corpse';
    Stage.letterbox(false);
    onBossDead();
  }

  // ------------------------------------------------------------ Arise
  // Its own (arise.js). Black flame runs along the body where it lies, and its shadow lifts itself out of the
  // floor with the sword in its jaws. Close, it coils tight round the line and squeezes, and the line creaks; each
  // surge it reels and wrenches. Free: it sheds. He is left holding an empty skin while it slides away under the
  // floor. His: it is drawn out of the body towards him in one long pull, like a blade from a sheath, coils at his
  // side and lifts its head and hisses, the sword in its jaws.

  get ariseOwn() { return true; }
  get ariseKeeps() { return true; }
  get ariseTimes() { const w = G.cine && G.cine.willing; return { howl: SURGE.top + (w ? 2.0 : 1.3), end: SURGE.top + (w ? 2.0 : 1.3) + 1.9, ash: 1.7 }; }
  ariseY() { return this.shade ? this.shade.y : this.y; }
  ariseAshAt(c) { return c && c.kind === 'lost' ? this : this.shade || this; }
  ariseGrip(c) {
    const S = this.shade;
    // (refused: the line ends in the skin it left)
    if (c.kind === 'lost' || !S || !S.J || c.k < 2.3 || c.willing) { const J = this.body.J; return J ? { ...J.pts[Math.floor(SP_N * 0.35)], u: 14 } : null; }
    return { x: S.x, y: S.y, u: 22 };
  }
  ariseOpen(c) { c.spCoiled = true; Sfx.play('spHiss', 0); }
  ariseSurge(c, i, what) {
    const S = this.shade;
    if (what === 'tell') { Sfx.play('spHiss', 0); this.creak = 1; }
    if (what === 'land' && S) { Sfx.play('spGrind'); S.play('jar', angTo(S, G.player), { keep: true, grip: 'm', blend: 0.12 }); this.spBack = c.t + 0.5; }
  }
  ariseBreak(c) {
    // it sheds: he is left holding the skin, and the line only goes slack once it has slipped away
    const S = this.shade;
    c.sever = -1;
    Sfx.play('spHiss', 1); Sfx.play('ariseBreak'); Cam.shake(10, 0.4);
    FX.flames.forEach(q => { q.life = Math.min(q.life, 0.25); });
    if (S) S.play('shedEnd', S.dir, { keep: true, grip: 'm', blend: 0.2 });
    return true;
  }

  ariseStep(t, dt, c) {
    const B = this.body, J = B.J;
    if (!J) return;
    if (t > 0.3 && t < 2.6 && !ariseBurnt(c)) {
      const h = clamp((t - 0.3) / 1.8, 0, 1);
      this.lick = (this.lick || 0) + dt * 50;
      for (; this.lick > 1; this.lick--) { const p = J.pts[Math.floor(rand(SP_N))]; FX.flame(p.x + rand(-10, 10), p.y + rand(-6, 6), { h: lerp(20, 70, h) * rand(0.7, 1.2), w: rand(8, 14), life: rand(0.5, 0.9), rise: 30 + h * 50 }); }
    }
    if (!this.shade) {
      const S = (this.shade = new SpBody(B.x, B.y, { first: 'down', dir: B.dir, quiet: true }));
      S.shadowForm = true; S.real = true; S.torn = true;
      for (let i = 0; i < 80; i++) S.update(STEP);
      this.ariseHome = { x: S.home.x, y: S.home.y };
    }
    const S = this.shade, p = G.player, H = this.ariseHome, once = k => !this.did[k] && (this.did[k] = true);
    this.creak = Math.max(0, (this.creak || 0) - dt * 2);
    if (!c || c.willing || c.kind === 'won') {
      const w = !c || c.willing, r = t - SURGE.top, go = w ? 0.8 : 0.1, coil = go + 0.5, howl = this.ariseTimes.howl - SURGE.top;
      if (w && t > 2.9 && once('shadeUp')) S.play('getup', S.dir, { keep: true, grip: 'm', blend: 0.3 });
      // drawn out towards him in one long pull, like a blade from its sheath
      const spot = this.ariseSpot || (this.ariseSpot = (() => { const d = Math.max(1, dist(p, H)), q = { x: p.x + (H.x - p.x) / d * 95, y: p.y + (H.y - p.y) / d * 95 - 40, r: 40 }; keepInRoom(q); return q; })());
      if (r > go && once('drawn')) { S.play('rest', angTo(H, p), { keep: true, grip: 'm', blend: 0.15 }); Sfx.play('spHiss', 2); Sfx.play('spSwing'); }
      if (r > go) { const q = easeOut(clamp((r - go) / 0.5, 0, 1)); S.base.x = S.home.x = lerp(H.x, spot.x, q); S.base.y = S.home.y = lerp(H.y, spot.y, q); }
      if (r > coil && once('coiled')) S.play('shed', angTo(spot, p) + Math.PI * 0.4, { keep: true, grip: 'm', blend: 0.35 });
      if (r > howl && once('shadeHiss')) S.play('arrive2', angTo(spot, p) + Math.PI * 0.6, { keep: true, grip: 'm', blend: 0.3 });
    } else if (c.kind === 'lost') {
      // and away under the floor
      const f = c.t - SURGE.turn;
      if (f > 0.5 && f < 1.5 && Math.random() < dt * 8) { const q = S.J ? S.J.pts[Math.floor(rand(SP_N))] : S; S.dig(q.x, q.y, 8); }
      if (f > 0.5 && once('spGone')) Sfx.play('spDig');
      if (f > 1.6 && c.sever < 0) c.sever = 0;
    } else {
      // coiled tight on the line
      if (t > 2.3 && once('spCoil') && (Sfx.play('spWrap'), true)) S.play('shed', angTo(H, p), { keep: true, grip: 'm', blend: 0.4 });
      if (this.spBack && c.t > this.spBack) { this.spBack = 0; S.play('shed', angTo(H, p), { keep: true, grip: 'm', blend: 0.3 }); }
      const lead = c.surges.reduce((a, q) => a + (q.done === 'held' ? 1 : q.done === 'slip' ? -0.6 : 0), 0), a = angTo(H, p);
      S.base.x = S.home.x = H.x + Math.cos(a) * lead * 14; S.base.y = S.home.y = H.y + Math.sin(a) * lead * 14;
    }
    S.update(dt);
  }
  drawArise(ctx, t, c) {
    let a = clamp((t - 2.2) / 0.5, 0, 1);
    const f = c && c.kind === 'lost' ? c.t - SURGE.turn : -9, gone = f > 0 ? smooth(clamp((f - 0.5) / 1, 0, 1)) : 0;
    if (c && !c.willing && c.kind !== 'won') a = Math.max(a, c.t > SURGE.fire ? 0.6 : 0);
    // (refused, the skin it left lies there: the old body, pale, until it goes to ash)
    this.corpseFade = f > 0 ? lerp(1 - a, 0.85, smooth(clamp(f / 0.5, 0, 1))) * (1 - smooth(clamp((f - 1.7) / 1, 0, 1))) : 1 - a;
    const S = this.shade;
    // the line wound in its coils creaks
    if (c && S && S.J && c.kind === 'fight' && c.t > SURGE.fire) {
      const L = PixLayer.begin(ctx), [x, y] = [Math.round(scrX(S.x, S.y) * ART_S), Math.round(scrY(S.x, S.y, 22) * ART_S)], T = Math.floor(G.time * 20);
      for (let i = 0; i < 3; i++) { const R = 10 + i * 5 + (this.creak > 0.3 ? (T % 2) : 0); for (let k = 0; k < 24; k++) { const v = k / 24 * TAU; if ((k + i * 3) % 4 === 0) continue; L.dot(Math.round(x + Math.cos(v) * R), Math.round(y + Math.sin(v) * R * 0.45 - i * 3), PK(k % 6 < 3 ? '#2a1478' : '#05030f')); } }
      L.end();
    }
    if (S && S.J && a > 0) S.draw(ctx, { alpha: Math.ceil(a * (1 - gone) * 8) / 8, eyeBright: 1.5 + a, light: this.lit && this.lit.light });
  }

  // For the boss lab: as it is in an act.
  labForm(a) {
    this.act = a; this.setIdx = 0; this.bag = null;
    if (a > 1) { this.grip = this.grip || 'm'; this.body.torn = true; this.shedDone = a > 2; } else { this.grip = null; this.body.torn = false; }
    this.coated = a === 3;
    if (this.state === 'idle') this.rest();
  }

  // ------------------------------------------------------------ drawing

  drawGround(ctx) {
    const t = this.body.t;
    if (this.state === 'move') {
      for (const k of this.marks) {
        const h = k.h;
        if (k.done || !k.shape || t < h.w) continue;
        const end = h.to || h.t;
        if (t < end) for (const s of k.shape) Shape.draw(ctx, s, clamp((t - h.w) / Math.max(0.05, h.t - h.w), 0, 1));
      }
    }
    if (this.state === 'move' && this.mill) this.drawMill(ctx);
    this.drawExtras(ctx);   // (serpent-moves.js)
    if (this.state === 'shed' && this.check) {
      const k = 1 - this.check.left / this.check.time;
      if (k > 0.55) Shape.draw(ctx, Shape.band(this.x, this.y, 0, TAU, SP_SHED.safe, PIT.R), (k - 0.55) / 0.45);
    }
    this.body.lit = this.lit;
    this.body.drawGround(ctx);
  }
  draw(ctx) {
    const B = this.body;
    if (!B.J) return;
    if (this.state === 'corpse' && this.corpseFade !== undefined && this.corpseFade <= 0.01) return;
    let tint = null;
    if (this.flash > 0) tint = { color: '#ffffff', a: Math.min(0.16, this.flash * 3) };
    B.lit = this.lit;
    for (const h of this.husks || []) h.draw(ctx);
    // (a sword away from it is drawn on its own, in front of or behind the body: serpent-moves.js)
    const SW = this.loose(), front = SW && SW.g.y + SW.d.y * 80 > B.y;
    if (SW && !front) this.drawLoose(ctx, SW);
    if (SW) B.J.sword = null;
    B.draw(ctx, { tint, alpha: (this.corpseFade === undefined ? 1 : this.corpseFade) * this.alpha, jolt: G.hitstop > 0 && this.flash > 0 ? 1.5 : 0 });
    if (SW) { B.J.sword = SW; if (front) this.drawLoose(ctx, SW); }
    this.drawTrail(ctx);   // (a thrown or spinning sword's smear: serpent-moves.js)
    if (this.check) drawCheckBar(ctx, this.check, { x: this.x, y: this.y, u: 150 }, 60);
  }
}
// the same choices as the other bosses
for (const f of ['go', 'once', 'target', 'lookAgain', 'choose']) Serpent.prototype[f] = Ashfang.prototype[f];
Serpent.prototype.snarl = function () { Sfx.play('spHiss', 2); };

// When each scene makes a sound.
const SP_CUES = {
  arrive: [[0.3, 'spWind'], [1.7, 'spTongue'], [2.4, 'spScales'], [3.4, 'spTongue'], [4.25, 'spHood'], [4.3, 'spHiss', 2]],
  arrive2: [[0.2, 'spScales'], [0.65, 'spHood'], [0.7, 'spHiss', 2]],
  change: [[0.5, 'spTongue'], [1.15, 'spHood'], [1.4, 'spBite'], [1.9, 'spStrain'], [2.3, 'spStrain'], [2.74, 'spTear'], [2.8, 'spHiss', 2], [3.15, 'spSwing', 1]],
  wake3: [[0.4, 'spHood'], [0.6, 'spTear'], [0.65, 'spHiss', 2], [1.3, 'spCoat']],
  dying: [[0.35, 'spHiss', 2], [2.5, 'spTongue'], [3.6, 'spThud'], [4.6, 'spWind']],   // (the sword rings as it lands: serpent-acts dying)
};

BOSSES.serpent = {
  name: 'The Living Sheath', title: 'IT WEARS THE SWORD THAT KILLED IT', bar: 'THE LIVING SHEATH', size: 66,
  tones: ['#a8d030', '#f4ffc8', '#0c1406', '#d8f080'],
  act2: ['#f2ffb4', '#a8d030'],
  xp: 1500, will: 9, par: [300, 390],
  trick: run => ['Clean blood', Math.max(0, 10 - Math.floor((run.venom || 0) / 3))],
  earned: run => ({ sNopot: run.potions === 0, sFast: run.time < 300, sParts: (run.parts || 0) >= 2, sNohit: run.hits === 0, sSkin: (run.skinned || 0) >= 1 }),
  record: s => ({ clears: (s.bosses.serpent || {}).clears || 0, best: (s.bosses.serpent || {}).best || null }),
  won(s, time) { const r = this.record(s); s.bosses.serpent = { clears: r.clears + 1, best: r.best === null || time < r.best ? time : r.best }; },
  place(room) {
    SpSwamp.plant(room);
    return new Serpent(PIT.cx, PIT.cy - 330);
  },
  rise() { Sfx.play('spHiss', 1); },
  lab: ['strike', 'lash', 'slam', 'spit', 'burrow', 'cut', 'wheel', 'cleave', 'lunge', 'reap', 'chop', 'mill', 'swapT', 'swapM'],
  labAct(b, a) { b.labForm(a); },
  labCheck: ['SHEDDING', b => { if (b.act === 1) b.labForm(2); b.queue = []; if (b.state === 'idle') b.shed(); }],
};

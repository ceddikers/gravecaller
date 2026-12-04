'use strict';
// Red Thole: Thole in the Red Watch Hall (world/red.js). What he gains is written only in docs/plan/SPOILERS-red-gates.md.
// Thole's own file calls into this one only when this.red is set, so a normal fight is exactly as it was.

// echo: which blows leave their shape, how long until it strikes again, and how hard. grasp: how often hands come up
// during the move they didn't before. well: how near a broken slab counts, and how often each well can reach.
const TH_RED = {
  echo: { blows: ['fell', 'arm', 'drag'], wait: 1.4, k: 0.6 },
  grasp: { moves: ['outcry'], every: [2.2, 3] },
  well: { near: 130, every: 2.4 },
  tint: { color: '#ff2a3a', a: 0.12 },
};

const TholeRed = {
  init(b) {
    b.red = true;
    b.maxHp = b.hp = Math.round(TH_FIGHT.hp * RED.bossHp);
    b.barName = 'THOLE, THE RED WATCH';
    b.wells = [];
  },
  might: b => (b.red ? RED.bossDmg : 1),
  tint: b => (b.red ? TH_RED.tint : null),
  light: () => [230, 120, 70],
  // whether hands come up during this move as well
  grasps: (b, m) => !!b.red && (TH_RED.grasp.moves.includes(m) || !!(THM_RED[m] && THM_RED[m].grasp)),

  // every frame of a Red move: where it is held a moment longer, and what it leaves behind
  during(b, dt) {
    const M = b.M, B = b.body, t = B.t, R = b.run1;
    if (!M || b.state !== 'move') return;
    for (const [at, s] of M.holds || []) if (t >= at && !R['h' + at]) { R['h' + at] = true; B.extra = Math.max(B.extra || 0, s); }
    if (M.during) M.during(b, t, R);
  },
  // Where the hunter will be in a moment, from how he is moving (at most `most` away)
  lead(b, q, k, most) {
    const v = q === G.player && b.pv ? b.pv : { x: 0, y: 0 }, dx = clamp(v.x * k, -most, most), dy = clamp(v.y * k, -most, most), p = { x: q.x + dx, y: q.y + dy, r: 30 };
    pitClamp(p); return p;
  },

  // One of his blows has landed: the knight's great ones leave their shape for the rot
  landed(b, blow, shapes) {
    const E = TH_RED.echo;
    if (!b.red || !E.blows.includes(blow) || !shapes || !shapes.length) return;
    const c = shapes[0], D = TH_BLOWS[blow];
    G.projectiles.push(new Stray(b, c.x, c.y, {
      wait: E.wait, stay: 0.1, r: 10, shapes,
      mark: (g, q) => { for (const s of shapes) Shape.draw(g, s, clamp(q.t / q.wait, 0, 1)); },
      land: q => {
        for (const t of hostilesOf('foe')) if (!t.dead && shapes.some(s => Shape.hits(s, t))) t.takeHit(D.dmg * E.k * b.dmgMult, { x: c.x, y: c.y, r: 1, isBoss: true }, { ang: angTo(c, t), shove: (D.shove || 0) * 0.5 });
        for (const s of shapes) {
          const at = s.k === 'lane' ? { x: s.x + Math.cos(s.ang) * s.len / 2, y: s.y + Math.sin(s.ang) * s.len / 2 } : s;
          FX.bitBurst(at.x, at.y, 8, 16, { cols: TH_GREEN, speed: 220, up: 360, life: 0.6 });
          FX.dust(at.x, at.y, 8, null, { speed: 180, size: 10 });
        }
        Sfx.play('thHands', 0.8); Sfx.play('thTear'); Cam.shake(7, 0.2);
      },
    }));
  },

  // A slab has broken: what lay under it is the rot's now
  broke(slab) {
    if (!isRed() || !G.boss || !G.boss.red) return;
    G.run.slabBroken = true;
    G.boss.wells.push({ x: slab.x, y: slab.y, cd: 1.5 });
    FX.ring(slab.x, slab.y, 10, 140, '#7aff4a', 0.5, 8);
  },
  // every frame: a hand comes up under whoever stands near a well
  step(b, dt) {
    // (how the hunter is moving, smoothed: Red Litter aims where he is going)
    const P = G.player;
    if (P && dt > 0) { const was = b.pAt || { x: P.x, y: P.y }, k = Math.min(1, dt * 8); b.pv = b.pv || { x: 0, y: 0 }; b.pv.x += ((P.x - was.x) / dt - b.pv.x) * k; b.pv.y += ((P.y - was.y) / dt - b.pv.y) * k; b.pAt = { x: P.x, y: P.y }; }
    if (!b.red || !b.wells.length || b.staged || b.down || b.dead || b.hp <= 0) return;
    for (const w of b.wells) {
      w.cd -= dt;
      if (w.cd > 0) continue;
      const t = hostilesOf('foe').find(e => !e.dead && (e.z || 0) < 30 && dist(e, w) < TH_RED.well.near);
      if (!t) continue;
      w.cd = TH_RED.well.every;
      const q = { x: t.x, y: t.y, r: 64 };
      pitClamp(q);
      G.projectiles.push(thGrasp(b, q.x, q.y));
    }
  },
  // the wells: a pool of the rot where the slab was
  drawGround(ctx, b) {
    if (!b.red || !b.wells.length) return;
    const L = PixLayer.begin(ctx);
    for (const w of b.wells) {
      const [X, Y] = thScr(w.x, w.y).map(Math.round), k = 1 + Math.sin(G.time * 2 + w.x) * 0.06;
      L.oval(X, Y, 20 * k, 10 * k, TH_RAY[1]); L.oval(X, Y, 16 * k, 8 * k, TH_RAY[0]);
      markDashes(L, shapePts(Shape.circle(w.x, w.y, TH_RED.well.near)), packRGB(255, 70, 50, 110), 5);
    }
    L.end();
  },
};

// ---------------------------------------------------------------- his moves, as the Red Watch has them
// A Red move is a move of his own played another way (same name, so it rests and answers as the plain one does),
// or one of three new ones played with one of his own actions (act). On top of what THM says:
// tempo: how much faster than its action it runs (instead of TH_FIGHT.tempo). holds: [when, seconds] the action is
// held where it is, still turning to follow, before it goes on. grasp: hands come up during it (Acts II and III).
// during(b, t, R): every frame, with R its own notes for this go.

Object.assign(TH_BLOWS, { rClutch: { dmg: 16, shove: 420 }, rTether: { dmg: 16, shove: 300 } });

// A blow the rot strikes on its own, under a mark that fills for `wait` seconds (like his own marks).
TholeRed.strike = (b, shapes, wait, blow, k = 1) => {
  const c = shapes[0], D = TH_BLOWS[blow], mid = s => (s.k === 'lane' ? { x: s.x + Math.cos(s.ang) * s.len / 2, y: s.y + Math.sin(s.ang) * s.len / 2 } : s);
  G.projectiles.push(new Stray(b, c.x, c.y, {
    wait, stay: 0.1, r: 10, shapes,
    mark: (g, q) => thWarnAll(g, f => shapes.map(s => shapePts(s.k === 'lane' ? { ...s, len: Math.max(4, s.len * f) } : { ...s, r: Math.max(2, s.r * f) })), q.t / q.wait),
    land: () => {
      for (const t of hostilesOf('foe')) if (!t.dead && shapes.some(s => Shape.hits(s, t))) t.takeHit(D.dmg * k * b.dmgMult, { x: c.x, y: c.y, r: 1, isBoss: true }, { ang: angTo(mid(c), t), shove: D.shove || 0 });
      for (const s of shapes) {
        const n = s.k === 'lane' ? Math.max(1, Math.round(s.len / 120)) : 1;
        for (let i = 0; i < n; i++) { const f = (i + 0.5) / n, p = s.k === 'lane' ? { x: s.x + Math.cos(s.ang) * s.len * f, y: s.y + Math.sin(s.ang) * s.len * f } : s; FX.bitBurst(p.x, p.y, 8, 10, { cols: TH_GREEN, speed: 200, up: 340, life: 0.6 }); FX.dust(p.x, p.y, 5, null, { speed: 160, size: 9 }); }
      }
      Sfx.play('thHands', 0.8); Sfx.play('thTear'); Cam.shake(6, 0.18);
    },
  }));
};

// Two Abreast: a bolt that reaches the wall is not let go. Its line stays marked, and then it comes back along it to him.
const TH_RED_BACK = { wait: 0.8, speed: 1100, k: 0.8, shove: 200 };
class ThBack extends Stray {
  constructor(b, bo) {
    const ex = bo.x + Math.cos(bo.a) * bo.far, ey = bo.y + Math.sin(bo.a) * bo.far;
    super(b, ex, ey, { wait: TH_RED_BACK.wait, r: 10, a: bo.a + Math.PI, len: bo.far, got: new Set(), seed: (bo.id || 0) + 11 });
    this.stay = bo.far / TH_RED_BACK.speed + 0.4;
  }
  get run() { return this.done ? (this.t - this.wait) * TH_RED_BACK.speed : -1; }
  update(dt) {
    super.update(dt);
    const d = this.run;
    if (!this.done || this.dead || d > this.len + 40) return;
    const tip = Math.min(d, this.len), back = Math.min(tip, 110), q = tip - back, c = Math.cos(this.a), n = Math.sin(this.a);
    const s = Shape.lane(this.x + c * q, this.y + n * q, this.a, Math.max(1, back), TH_PAIR.wide), D = TH_BLOWS.pair;
    for (const t of hostilesOf('foe')) if (!t.dead && !this.got.has(t) && Shape.hits(s, t) && t.takeHit(D.dmg * TH_RED_BACK.k * this.boss.dmgMult, { x: this.x, y: this.y, r: 1, isBoss: true }, { ang: this.a, shove: TH_RED_BACK.shove })) this.got.add(t);
  }
  land() { Sfx.play('thBolts'); Cam.shake(4, 0.15); FX.bitBurst(this.x, this.y, 30, 14, { cols: TH_GREEN, speed: 260, up: 260, life: 0.6, ang: this.a, spread: 1 }); }
  drawMark(g) {
    const c = Math.cos(this.a), n = Math.sin(this.a), from = this.done ? Math.max(0, this.run - 110) : 0;
    if (from < this.len - 10) thWarnAll(g, f => [thLane(this.x + c * from, this.y + n * from, this.x + c * this.len, this.y + n * this.len, TH_PAIR.wide, this.done ? 1 : f)], this.done ? 1 : this.t / this.wait);
  }
  draw(g) {
    const d = this.run, h = Math.min(d, this.len), z = Math.max(0, d - 300);
    if (!this.done || h - z < 10 || d > this.len + 280) return;
    const c = Math.cos(this.a), n = Math.sin(this.a), at = r => thScr(this.x + c * r, this.y + n * r, 26), [ax, ay] = at(z), [bx, by] = at(h), L = PixLayer.begin(g);
    thBoltPx(L, ax, ay, bx, by, 16, Math.floor(this.t * 30), this.seed);
    const l = Math.hypot(bx - ax, by - ay) || 1;
    if (d < this.len) thHandPx(L, bx, by, (bx - ax) / l, (by - ay) / l, 1.5, 0.8);
    L.end();
    if (d < this.len) thGlow(g, this.x + c * h, this.y + n * h, 26, 80, 0.3);
  }
}

// green bits along a lane, where it was struck
const thRedSpray = s => { for (let i = 1; i <= 3; i++) { const f = i / 3, x = s.x + Math.cos(s.ang) * s.len * f, y = s.y + Math.sin(s.ang) * s.len * f; FX.bitBurst(x, y, 10, 10, { cols: TH_GREEN, speed: 220, up: 300, life: 0.6 }); FX.dust(x, y, 4, s.ang, { speed: 160 }); } };

const THM_RED = {
  // Last Drill, held: a wider first cut; then the sword stays over his head half a second longer while he turns
  // after you, and the fell runs further.
  drill: {
    ...THM.drill, tempo: 1.12, holds: [[1.45, 0.5]],
    hits: [{ t: 0.66, w: 0, blow: 'cut', at: b => thAtCone(b, 27, -8, 3.3, 200) }, { t: 2, w: 0.7, next: 0, lock: 1.6, blow: 'fell', at: b => thAtLane(b, 60, -10, 300, 100) }],
  },
  // Litter, led: he goes where you are going, and the floor along his line keeps hold: three hands come up along it.
  litter: {
    ...THM.litter, tempo: 1, way: (b, q) => angTo(b, TholeRed.lead(b, q, 0.45, 170)),
    during(b, t, R) {
      const k = b.marks[0];
      if (!k || !k.done || R.kept) return;
      R.kept = true;
      const s = k.shape[0];
      [0.3, 0.62, 0.94].forEach((f, i) => { const p = { x: s.x + Math.cos(s.ang) * s.len * f, y: s.y + Math.sin(s.ang) * s.len * f, r: 64 }; pitClamp(p); const g = thGrasp(b, p.x, p.y); g.wait = 1.2 + i * 0.18; G.projectiles.push(g); });
    },
  },
  // Not His Arm, waiting: the arm hangs over him a moment longer, comes down wider, and the drag turns after you.
  notmine: {
    ...THM.notmine, holds: [[1.05, 0.55]], aim: [[0, 0.46, 4], [0.6, 1.25, 2.2], [1.75, 2.05, 3.4]],
    hits: [{ t: 1.71, w: 0.5, lock: 1.25, blow: 'arm', at: b => thAtCircle(b, 46, 62, -6, b.parts.shoulder.broken ? 110 : 140) }, { t: 2.9, w: 1.75, lock: 2.05, blow: 'drag', at: b => thAtLane(b, 66, -8, b.parts.shoulder.broken ? 170 : 250, 140) }],
  },
  // Two Abreast, called back: each bolt that reaches the wall comes back along its line.
  pair: {
    ...THM.pair,
    during(b) { for (const bo of b.body.en.bolts || []) if (bo.hit && !bo.back && bo.far > 120) { bo.back = true; G.projectiles.push(new ThBack(b, bo)); } },
  },
  // Bolt, run on: thrown faster, and the rot carries on from where he lands, all the way to the wall.
  bolt: {
    ...THM.bolt, tempo: 1.2,
    during(b, t, R) {
      const k = b.marks[1];
      if (!k || !k.done || R.run) return;
      R.run = true;
      const c = k.shape[0], a = b.body.dir, from = { x: c.x + Math.cos(a) * c.r * 0.5, y: c.y + Math.sin(a) * c.r * 0.5 }, len = pitRay(from.x, from.y, a, 20);
      if (len > 60) TholeRed.strike(b, [Shape.lane(from.x, from.y, a, len, 100)], 0.95, 'tear', 1.2);
    },
  },
  // Backbreaker, whipped back: once he is over, the rot lashes back the way he came, through where he went over.
  whip: {
    ...THM.whip,
    during(b, t, R) {
      const k = b.marks[1];
      if (!k || !k.done || R.back) return;
      R.back = true;
      const p = k.shape[0];
      TholeRed.strike(b, [Shape.lane(p.x, p.y, b.body.dir + Math.PI, 400, 96)], 0.85, 'tear', 1);
    },
  },
  // Rend, by turns: each handful is torn out on the side of the hand that tears it, and the fall at the end lands too.
  rend: {
    ...THM.rend,
    hits: [THM.rend.hits[0], ...[1.93, 2.23, 2.51, 2.77].map((t, i) => ({ t, w: 0, g: 1, blow: 'tear', at: b => thAtCircle(b, 50 + i * 26, 38, [1, -1, 1, -1][i] * 30, 104) })), { t: 3.12, w: 1.95, blow: 'smash', at: b => thAtCircle(b, 156, 22, 0, 96) }],
  },
  // Homecoming, overfull: what came home to him doesn't stay in. It bursts out round him as the last one arrives.
  home: { ...THM.home, hits: [{ t: 5.62, w: 4.35, blow: 'crash', at: b => thAtCircle(b, 112, 0, 0, 150) }] },

  // ---- new

  // The Watch Kept (his own): the drill, but the fell splits three ways as it lands.
  vigil: {
    act: 'drill', grasp: true, tempo: 1.05, end: 2.65, link: 2.36, aim: [[0, 0.4, 4], [0.9, 1.6, 2.4]], raw: [27, 60], near: 120, fit: [0.5, 2.8],
    hits: [{ t: 0.66, w: 0, blow: 'cut', at: b => thAtCone(b, 27, -8, 2.5, 190) }, { t: 2, w: 0.7, next: 0, lock: 1.6, blow: 'fell', at: b => [-0.5, 0, 0.5].map(o => { const p = b.body.ahead(60, -10); return Shape.lane(p.x, p.y, b.body.dir + o, 260, 84); }) }],
    sfx: [[0.02, 'thSteel'], [0.6, 'thCut', 0], [1.3, 'thSteel'], [1.93, 'thCut', 1], [2.02, 'thTear'], [2.04, 'thStill']],
    during(b, t, R) { const k = b.marks[1]; if (k && k.done && !R.fx) { R.fx = true; thRedSpray(k.shape[0]); thRedSpray(k.shape[2]); } },
  },
  // Clutch (the rot): the hands that have hold of him reach for you as well, three times as he fights them, and
  // when he drives his sword into the floor to hold on, the rot round him lashes out.
  clutch: {
    act: 'spasm', end: 3.4, aim: [],
    hits: [{ t: 1.84, w: 0.3, blow: 'rClutch', at: b => thAtCircle(b, 0, 26, 0, 150) }],
    sfx: THM.spasm.sfx,
    during(b, t, R) {
      [0.25, 0.75, 1.2].forEach((at, i) => {
        if (t < at || R['c' + i]) return;
        R['c' + i] = true;
        const q = b.target(), p = { x: q.x, y: q.y, r: 64 };
        pitClamp(p);
        const g = thGrasp(b, p.x, p.y); g.wait = 1.2; G.projectiles.push(g);
      });
    },
  },
  // Tether (theirs): it throws itself as in Bolt, but what it threw itself from keeps hold of it: the rot snaps back
  // along the whole line, to where it started.
  tether: {
    act: 'bolt', grasp: true, end: 3.45, link: 3.05, aim: [[0, 0.82, 3]], raw: [150], near: 50, fit: [0.5, 2],
    hits: [THM.bolt.hits[0], THM.bolt.hits[1], { t: 2.95, w: 1.58, next: 0.4, blow: 'rTether', at: b => { const p = b.body.ahead(150, 0), q = b.body.ahead(0, -20); return Shape.lane(p.x, p.y, b.body.dir + Math.PI, Math.max(40, dist(p, q)), 110); } }],
    sfx: [[0.1, 'thHiss'], [1.1, 'thLeap'], [1.58, 'thSlam', 1], [1.8, 'thTumble'], [2.85, 'thDrag'], [2.95, 'thSlam', 0]],
    during(b, t, R) { const k = b.marks[2]; if (k && k.done && !R.fx) { R.fx = true; thRedSpray(k.shape[0]); Cam.shake(7, 0.2); } },
  },
};

// His sets in the Red hall: the new moves come up often, and lead each act. (The rest are his usual sets, which
// in Red are played the Red way.)
const TH_RED_ACTS = TH_FIGHT.acts.map((A, i) => ({ ...A, sets: [
  [['vigil', 'litter'], ['clutch', 'drill'], ['litter', 'vigil', 'notmine'], ['clutch', 'pair', 'vigil']],
  [['tether', 'whip'], ['rend', 'tether'], ['home', 'tether', 'bolt'], ['tether', 'rend', 'whip']],
  [['vigil', 'litter', 'pair'], ['drop', 'tether', 'whip'], ['stand', 'clutch', 'notmine', 'vigil'], ['drop', 'rend', 'tether', 'home']],
][i].concat(A.sets) }));

Object.assign(RANGES.thole, { vigil: 'close', clutch: 'close:12', tether: 'mid:12' });

// The boss lab: the new moves too, in the Red hall only. (gates.js comes after this file.)
addEventListener('DOMContentLoaded', () => {
  const B = typeof BOSSES !== 'undefined' && BOSSES.thole;
  if (!B || Object.getOwnPropertyDescriptor(B, 'lab').get) return;
  const plain = B.lab, red = [...plain.slice(0, -2), 'vigil', 'clutch', 'tether', ...plain.slice(-2)];
  Object.defineProperty(B, 'lab', { get: () => (isRed() ? red : plain), configurable: true, enumerable: true });
});

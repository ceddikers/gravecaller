'use strict';
// What Chiyo gives him: her shadow, and its bond (Held Breath).
//
// Her shadow moves as she does, and puts its sword away after every blow. Its giant blade is drawn
// with the same flowers as hers, in violet.

// One of her movements at a moment, for a body the game moves: her pose, and where her sword is
function chShadeAt(id, t) {
  const A = CH_ACTS[id], P = ChBody.prototype.sample.call({ act: A }, clamp(t, 0, A.dur)), f = P.f, s = P.s;
  if (A.planted && P.stand) P.stand = P.stand.map(q => [q[0] - f, q[1] - s]);
  for (const k in CH_ZERO) delete P[k];
  let sword = A.sword || 'home', mood = 'calm';
  for (const k of A.keys) if (k.t <= t) { if (k.sword) sword = k.sword; if (k.mood) mood = k.mood; }
  return { P, sword, mood };
}
function chShadePose(m, id, t) { const q = chShadeAt(id, t); m.m.sword = q.sword; m.m.mood = q.mood; return q.P; }
const chArc = (m, o) => FX.slash({ src: m, ang: m.lungeAng, r: 165, w: 28, z: 66, sweep: 0.07, life: 0.24, cols: VS.cols, big: true, ...o });
function chShadePetals(x, y, u, n, v = 160) { for (let i = 0; i < n; i++) FX.bit(x + rand(-20, 20), y + rand(-12, 12), { z: u + rand(-20, 20), vx: rand(-v, v), vy: rand(-v, v) * 0.7, vz: rand(0, v), life: rand(0.5, 1), grav: 160, cols: SHADE_BITS }); }

// A giant blade of flowers, off to one side of whatever it's for.
class ShadeBlade {
  constructor(m, tg, wind) {
    const a = angTo(m, tg) + (Math.random() < 0.5 ? 1 : -1) * rand(1, 1.8), s = Math.random() < 0.5 ? 1 : -1;
    const p = { x: tg.x + Math.cos(a) * 190, y: tg.y + Math.sin(a) * 190, r: 20 };
    keepInRoom(p);
    const mid = angTo(p, tg);
    Object.assign(this, { x: p.x, y: p.y, z: 0, owner: m, t: 0, dead: false, mid, wind, done: false, light: [110, 80, 230] });
    this.q = { kind: 'sweep', x: p.x, y: p.y, mid, a0: mid - s * 1.4, a1: mid + s * 1.4, len: 290, wide: 9, form: [0, wind * 0.75], hit: wind + 0.05, out: wind + 0.4, seed: Math.floor(rand(99)), shade: true };
    this.fx = new ChFx({ t: 0, drawPetal: (L, b, X, Y) => { L.row(X, Y, 2, SHADE_RAY[5]); L.dot(X + 1, Y + 1, SHADE_RAY[3]); } });
    chShadePetals(m.x, m.y, 80, 14);
  }
  get shape() { return Shape.cone(this.x, this.y, this.mid, 2.8, 300); }
  update(dt) {
    this.t += dt; this.fx.T.t = this.t;
    // anything that stops her stops it
    const m = this.owner;
    if (!this.done && (m.dead || m.mv !== 'away' || !['windup', 'strike'].includes(m.state))) this.q.cut = this.q.cut || 0;
    if (this.q.cut !== undefined) this.q.cut += dt;
    if (this.t > this.q.out + 0.6 || this.q.cut > 0.5) this.dead = true;
  }
  draw(ctx) { const L = PixLayer.begin(ctx); this.fx.drawGiant(L, this.q); L.end(); }
}

KITS.chiyo = {
  ...CHIYO,
  body: 'brute', boss: true, spawnT: 1.1, flairT: 1.7,
  def: { hp: 780, r: 30, s: 2.2, speed: 232, dmg: 25, xp: 0, soul: 0, armor: true, heavy: true },
  roam: { near: 120, far: 200, circle: 0.6, back: 0.6, face: true }, turn: 5, turnAim: 9, acc: 6,
  gore: SHADE_BITS, hue: ['#8a6cff', '#f0e6ff', '#140a34'],
  voice: { tell: 'chDraw', attack: 'chCut', yelp: 'chGasp', die: 'chWither' },
  step() { Sfx.play('chStep'); },
  init(m) { Object.assign(m.m, { sword: 'home', mood: 'calm', walk: 0 }); },
  tick(m, dt) { if (Math.random() < dt * 1.6) FX.bit(m.x + rand(-40, 40), m.y + rand(-20, 20), { z: rand(60, 170), vx: rand(10, 40), vy: rand(0, 16), vz: -24, life: rand(0.8, 1.5), grav: 0, cols: SHADE_BITS }); },
  moves: {
    // First Petal, without the petal
    first: {
      range: [0, 185], wind: 0.75, lock: 0.7, dur: 0.5, rec: 1.5, weight: 3, firm: true,
      shape: m => Shape.cone(m.x, m.y, m.lungeAng, 2.9, 205),
      go(m) { m.did = false; },
      run(m, k, dt, tg) {
        if (m.t < 0.1 && (!tg || dist(m, tg) - tg.r > 60)) m.go(420, dt);
        if (m.did || m.t < 0.1) return;
        m.did = true;
        chArc(m, { a0: -1.45, a1: 1.75, tilt: 0.1, r: 190, w: 30 }); chShadePetals(m.x + Math.cos(m.lungeAng) * 90, m.y + Math.sin(m.lungeAng) * 90, 50, 12);
        m.strike(Shape.cone(m.x, m.y, m.lungeAng, 2.9, 205), 1.7, { kb: 200, stagger: 4, tier: 3 });
      },
      pose: (m, st, t, x) => (st === 'recover' ? chShadePose(m, 'first', 3.2 + t * 1.15) : chShadePose(m, 'first', st === 'windup' ? lerp(1.2, 2.03, x.k) : 2.05 + t * 1.3)),
    },
    // past whatever it's for, with the sword held out
    eddy: {
      range: [110, 340], wind: 0.6, lock: 0.75, dur: 0.6, rec: 1.3, weight: 2, firm: true,
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, 360, 100),
      go(m) { m.m.side = Math.random() < 0.5 ? 1 : -1; Sfx.play('chDash'); },
      run(m, k, dt) {
        if (m.t > 0.3) return;
        const way = m.lungeAng + Math.cos(m.t / 0.3 * Math.PI) * 0.45 * m.m.side, x = m.x, y = m.y;
        m.x += Math.cos(way) * 1050 * dt; m.y += Math.sin(way) * 1050 * dt; keepInRoom(m);
        m.strike(Shape.lane(x, y, way, dist(m, { x, y }) + 60, 100), 1.3, { kb: 160, stagger: 4, tier: 2, ang: way });
        if (Math.random() < dt * 90) chShadePetals(m.x, m.y, rand(20, 120), 1, 50);
      },
      pose: (m, st, t, x) => (st === 'recover' ? chShadePose(m, 'eddy', 2.8 + t * 1.15) : chShadePose(m, 'eddy', st === 'windup' ? lerp(0.7, 1.46, x.k) : 1.5 + t)),
    },
    // Elsewhere: her sword goes to pieces, and comes down somewhere else
    away: {
      range: [60, 420], wind: 1, lock: 0.5, dur: 0.6, rec: 1, weight: 2.2, firm: true,
      start(m, tg) { m.m.far = tg ? new ShadeBlade(m, tg, m.windDur()) : null; if (m.m.far) G.projectiles.push(m.m.far); Sfx.play('chScatter'); },
      shape: m => (m.m.far ? m.m.far.shape : Shape.circle(m.x, m.y, 10)),
      go(m) { m.did = false; Sfx.play('chGiant'); },
      run(m, k) {
        const q = m.m.far;
        if (!q || m.did || m.t < 0.12) return;
        m.did = q.done = true;
        m.strike(q.shape, 2.1, { kb: 260, stagger: 6, tier: 3, ang: q.mid });
        Cam.shake(6, 0.25);
        for (let i = 0; i < 8; i++) { const a = q.mid + rand(-1.3, 1.3), d = rand(60, 280); chShadePetals(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d, 10, 2); }
      },
      pose: (m, st, t, x) => { const P = chShadePose(m, 'elseS', st === 'windup' ? lerp(1.3, 3.0, x.k) : st === 'strike' ? 3.1 + t : 4.6); m.m.sword = 'home'; return P; },
    },
  },
  pose(m, st, t, x) {
    const own = ownPose(m, st, t, x);
    if (own) return own;
    m.m.sword = 'home'; m.m.mood = st === 'flair' ? 'smile' : 'calm';
    if (st === 'spawn') return chShadeRise(smooth(clamp((t - 0.2) / 0.7, 0, 1)));
    // a laugh, behind her sleeve
    if (st === 'flair') return chShadePose(m, 'smile', Math.min(0.8, t * 0.8));
    return chRoam(Object.assign(m.m.T || (m.m.T = { look: { bare: 0 }, sword: 'home', walk: 0 }), { pace: x.sp, rig: m.rig, clock: x.now }));
  },
  dead: () => ({ ...chShadeRise(0), k: 1.2 }),
};

// ---------------------------------------------------------------- Held Breath

// The buds his light attacks have left on one enemy. Once he has gone long enough without attacking,
// they all bloom.
class HeldBuds {
  constructor(e) { Object.assign(this, { e, n: 0, t: 0, still: 0, x: e.x, y: e.y, z: 0, dead: false, light: [90, 70, 210] }); }
  update(dt) {
    const e = this.e, P = G.player, w = bondNow('chiyo'), B = BONDS.chiyo;
    this.t += dt; this.x = e.x; this.y = e.y;
    if (!w || e.dead || ['corpse', 'dying'].includes(e.state)) { this.dead = true; return; }
    this.still = ['move', 'dash'].includes(P.state) && !P.leap && !P.stepIn ? this.still + dt : 0;
    if (this.still < B.still || e.hidden || (e.z || 0) > 70) return;
    this.dead = true;
    Sfx.play('chClick');
    P.strike(e, P.atkP * B.mult[w.grade] * this.n, { id: 'BLOOM', echo: true, stagger: B.stagger * this.n, kb: 60, tier: 2 }, true);
    FX.ring(e.x, e.y, 10, 60 + this.n * 8, '#8a6cff', 0.35, 7);
    chShadePetals(e.x, e.y, 40 + (e.z || 0), 6 + this.n * 3);
    w.rig.flinch && shadeBurst(w.x, w.y, 4, 40, w.r);
  }
  draw(ctx) {
    const e = this.e, L = PixLayer.begin(ctx), R = e.r * 0.95 * ART_S, k = clamp(this.still / BONDS.chiyo.still, 0, 1), [X, Y] = thScr(e.x, e.y, (e.z || 0) + e.r * 0.9);
    for (let i = 0; i < this.n; i++) {
      const a = i * 2.4 + 0.6, x = Math.round(X + Math.cos(a) * R), y = Math.round(Y + Math.sin(a) * R * 0.5 - (i % 3) * 6 + 4), hot = k > i / this.n;
      L.row(x - 1, y - 2, 3, SHADE_RAY[0]); L.row(x - 2, y - 1, 5, SHADE_RAY[0]); L.row(x - 2, y, 5, SHADE_RAY[0]); L.row(x - 1, y + 1, 3, SHADE_RAY[0]);
      L.row(x - 1, y - 1, 3, SHADE_RAY[hot ? 6 : 4]); L.row(x - 1, y, 3, SHADE_RAY[hot ? 5 : 3]); L.dot(x, y - 2, SHADE_RAY[hot ? 6 : 5]);
    }
    L.end();
  }
}
const heldBuds = () => G.projectiles.filter(q => q instanceof HeldBuds && !q.dead);
function leaveBud(e) {
  let q = heldBuds().find(v => v.e === e);
  if (!q) G.projectiles.push((q = new HeldBuds(e)));
  q.still = 0;
  if (q.n < BONDS.chiyo.most) { q.n++; chShadePetals(e.x, e.y, 40, 2, 80); }
}

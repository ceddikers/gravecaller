'use strict';
// What Thole gives him: his shadow, its bond (Homeward), and Outcry. They are drawn with the same
// shapes as his own light, in violet.
//
// The shadow is him as he was. It stands straight, nothing holds on to it, and every blow ends still.

const SHADE_RAY = ['#05021a', '#1c1060', '#4a2aa8', '#7c5cff', '#b49cff', '#e4d8ff', '#ffffff'].map(h => packRGB(...hexRGB(h)));
const SHADE_BITS = ['#f0e6ff', '#8a5cff', '#2a1478'];

// A beam from (x, y), u up, along the floor. w: how wide, in art pixels
function shadeRay(ctx, x, y, u, ang, len, w, t, o = {}) {   // (o: the glow along it: from which of its 4 points, size, strength; u2: how high its far end is)
  const L = PixLayer.begin(ctx), [ax, ay] = thScr(x, y, u), [bx, by] = thScr(x + Math.cos(ang) * len, y + Math.sin(ang) * len, o.u2 === undefined ? 8 : o.u2), tk = Math.floor(t * 30);
  // its light on the floor
  const [fx, fy] = thScr(x, y), [gx, gy] = thScr(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
  thStrip(L, fx, fy, gx, gy, w * 2, (X, Y, s, v) => { if ((1 - Math.abs(v) / (w * 2)) * 0.8 > bayer(X, Y)) L.dot(X, Y, packRGB(90, 60, 220, 110)); });
  thStrip(L, ax, ay, bx, by, w * 1.4, (X, Y, s, v) => {
    const r = w * (0.5 + 0.5 * Math.min(1, s / 30)) + (hash2(Math.floor(s / 4) - tk, v > 0 ? 1 : 2, 7) - 0.5) * 2.6, d = Math.abs(v) / r;
    if (d > 1) return;
    const rope = Math.abs(v - Math.sin(s * 0.11 - tk * 0.9) * r * 0.8) < w * 0.13;
    L.dot(X, Y, rope ? SHADE_RAY[0] : SHADE_RAY[d > 0.84 ? 1 : d > 0.62 ? 3 : d > 0.4 ? 4 : d > 0.2 ? 5 : 6]);
  });
  // where it meets the wall
  const r = w * (1 + 0.2 * Math.sin(tk));
  L.oval(bx, by, r + 1, r * 0.8 + 1, SHADE_RAY[2]); L.oval(bx, by, r, r * 0.8, SHADE_RAY[5]);
  L.end();
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = o.from || 0; i <= 3; i++) glow(ctx, lerp(ax, bx, i / 3) / ART_S, lerp(ay, by, i / 3) / ART_S, (o.r || 40) + w * (o.rw || 5), '#7c5cff', o.a || 0.28);
  ctx.restore();
}

// ---------------------------------------------------------------- Outcry

// It gathers in front of him, and then he sweeps it across. Anything that stops him stops it.
class OutcryRay {
  constructor(P) {
    Object.assign(this, { P, x: P.x, y: P.y, z: 0, t: 0, k: -1, ang: P.atkAng, mid: 0, dead: false, got: new Set(), light: [90, 70, 220], a: P.atk && P.atk.id === 'OUTCRY' ? P.atk : OUTCRY });   // (a: Walking Beam's copy, jobs/versions.js)
    // (looks only) a circle draws in round his feet as it gathers
    SkillFX.sigil(P.x, P.y, 84, { life: 0.2, marks: 8, spin: -3, grow: () => 1 - 0.55 * clamp(P.t / atkTimes(OUTCRY).air, 0, 1), on: () => !this.dead && this.k < 0 && G.projectiles.includes(this), step: q => { q.x = P.x; q.y = P.y; } });
  }
  // (looks only) Rings where it leaves him, and what it leaves on the floor.
  sweepFx() {
    const P = this.P;
    SkillFX.add('pierce', this.x, this.y, { ang: this.mid, z: 46, len: 130, life: 0.36, cols: [SKF[0], SKF[2], SKF[3], SKF[4]] });
    SkillFX.add('scorch', P.x, P.y, {
      marks: [], life: 0.6, on: () => !this.dead && G.projectiles.includes(this),
      step: q => { const m = q.marks[q.marks.length - 1]; if (!m || Math.abs(m.a - this.ang) > 0.032) q.marks.push({ a: this.ang, len: this.len, at: q.age }); },
    });
  }
  get len() { return Math.min(OUTCRY.len, Math.max(60, rayToEdge(this.P.x, this.P.y, this.ang))); }
  update(dt) {
    const P = this.P, a = this.a, T = atkTimes(a);
    this.t += dt;
    if (P.dead || P.state !== 'attack' || P.atk !== a) { this.dead = true; return; }
    const was = this.k;
    this.k = (P.t - T.air) / a.active;
    this.x = P.x + Math.cos(P.atkAng) * 44; this.y = P.y + Math.sin(P.atkAng) * 44; this.u = 46;
    // (looks only) it gathers on, and leaves from, the point of his sword; the Gloamblade's from his shadow hand
    const J = P.rig && P.rig.J, job = typeof JOB !== 'undefined' ? JOB.on : null;
    if (J) { const q = job === 'gloam' ? hunterHandL(J) : hunterBlade(J).tip; this.x = q.x + Math.cos(P.atkAng) * 6; this.y = q.y + Math.sin(P.atkAng) * 6; this.u = clamp(q.u, 14, 70); }
    if (this.k < 0) {
      this.ang = P.atkAng;
      if (Math.random() < dt * 50) { const q = rand(TAU), r = rand(50, 110); FX.bit(this.x + Math.cos(q) * r, this.y + Math.sin(q) * r, { z: 40, vx: -Math.cos(q) * r * 3, vy: -Math.sin(q) * r * 3, vz: 0, grav: 0, life: 0.3, cols: SHADE_BITS }); }
      return;
    }
    if (was < 0) {
      this.mid = P.atkAng;
      this.sweepFx();
      Sfx.play('thBeam'); Cam.shake(6, 0.3);
      P.strikeRoom(Shape.cone(P.x, P.y, this.mid, a.span, a.len), a, true, true);
    }
    if (this.k >= 1) { this.dead = true; for (const w of G.allies) if (w.type === 'thole') tholeAnswer(w, this.mid); return; }
    this.ang = this.mid + a.span * (0.5 - this.k);
    P.atkAng = this.ang;
    Cam.shake(3, 0.1);
    const len = this.len, s = Shape.lane(P.x, P.y, this.ang, len, a.wide);
    for (const e of [...G.enemies]) {
      if (e.dead || this.got.has(e) || (e.z || 0) > 70 || !Shape.hits(s, e)) continue;
      if (!P.strike(e, P.atkP * a.mult * P.skillP, { ...a, echo: true }, true)) continue;
      this.got.add(e); feel(a.tier, e);
    }
    const ex = P.x + Math.cos(this.ang) * len, ey = P.y + Math.sin(this.ang) * len;
    if (Math.random() < dt * 60) FX.bitBurst(ex, ey, 10, 4, { ang: this.ang + Math.PI, spread: 1.2, speed: 300, up: 240, cols: SHADE_BITS });
  }
  draw(ctx) {
    const P = this.P, w = clamp(this.k, 0, 1), tk = Math.floor(this.t * 30);
    // (the hunter's: the glow kept off him, so that he shows through it)
    if (this.k >= 0) shadeRay(ctx, this.x, this.y, this.u || 46, this.ang, this.len - Math.hypot(this.x - P.x, this.y - P.y), 8 * (this.a.wide / OUTCRY.wide) * Math.min(1, this.k * 8 + 0.3, (1 - w) * 8 + 0.2), this.t, { from: 1, r: 30, rw: 3, a: 0.22 });
    const k = this.k < 0 ? clamp(P.t / atkTimes(OUTCRY).air, 0, 1) : 1, [X, Y] = thScr(this.x, this.y, this.u || 46), L = PixLayer.begin(ctx);
    thMotePx(L, X, Y, 2 + 8 * Math.min(1, Math.floor(k * 4 + 0.4) / 4) + Math.sin(this.t * 24) * 0.6, tk, 3, 4, SHADE_RAY);
    L.end();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, X / ART_S, Y / ART_S, 12 + 20 * k, '#8a6cff', 0.4); ctx.restore();
  }
}
// His shadow sweeps back the other way.
function tholeAnswer(w, ang) {
  if (w.dead || w.sig || w.sigNext || !SIG_FREE.includes(w.state)) return false;
  w.move = null; w.z = 0;
  const tg = w.pickTarget();
  w.begin('outcry', tg);
  if (!tg) w.lungeAng = ang;
  shadeRing(w.x, w.y, w.r * 1.4, 7, 20);
  return true;
}

// ---------------------------------------------------------------- Homeward

// Left where a finisher landed. When he dodges, it goes home to Thole, through whatever is in the way.
class HomeOrb {
  constructor(x, y) { Object.assign(this, { x, y, z: 26, t: 0, dead: false, home: null, got: new Set(), id: Math.floor(rand(99)), light: [80, 60, 200] }); keepInRoom(Object.assign(this, { r: 12 })); }
  update(dt) {
    this.t += dt;
    if (!this.home) {
      this.z = 26 + Math.sin(this.t * 4 + this.id) * 3;
      if (this.t > BONDS.thole.life) { this.dead = true; FX.bitBurst(this.x, this.y, 20, 8, { speed: 120, up: 120, cols: SHADE_BITS }); }
      return;
    }
    const w = this.home, d = dist(this, w);
    if (w.dead) { this.dead = true; return; }
    const P = G.player, a = angTo(this, w), v = Math.min(d, 1050 * dt);
    this.x += Math.cos(a) * v; this.y += Math.sin(a) * v; this.z = chase(this.z, 60, 5, dt);
    for (const e of [...G.enemies]) {
      if (e.dead || this.got.has(e) || (e.z || 0) > 70 || !Shape.hits(Shape.circle(this.x, this.y, 30), e)) continue;
      if (P.strike(e, P.atkP * BONDS.thole.mult[w.grade], { id: 'ECHO', echo: true, stagger: 4, kb: 90, tier: 2 }, true)) { this.got.add(e); FX.ring(this.x, this.y, 8, 60, '#8a6cff', 0.25, 5); }
    }
    if (Math.random() < dt * 60) FX.bit(this.x, this.y, { z: this.z, vx: rand(-30, 30), vy: rand(-30, 30), vz: rand(-30, 30), life: 0.3, cols: SHADE_BITS });
    if (d < 24 || this.t > 12) { this.dead = true; w.rig.flinch(a, 60); FX.bitBurst(w.x, w.y, 60, 10, { speed: 160, up: 160, cols: SHADE_BITS }); }
  }
  draw(ctx) {
    const [X, Y] = thScr(this.x, this.y, this.z), left = BONDS.thole.life - this.t, L = PixLayer.begin(ctx);
    if (this.home || left > 1 || Math.floor(left * 10) % 3) {
      const w = this.home;
      if (w && w.rig.J) { const p = w.rig.J.chest, [bx, by] = thScr(p.x, p.y, p.u), n = Math.ceil(Math.hypot(bx - X, by - Y)), tk = Math.floor(this.t * 20); for (let i = 0; i < n; i++) { const x = Math.round(lerp(X, bx, i / n)), y = Math.round(lerp(Y, by, i / n)); L.dot(x, y + 1, SHADE_RAY[0]); L.dot(x, y, SHADE_RAY[(i + tk) % 7 < 2 ? 5 : 3]); } }
      thMotePx(L, X, Y, 5 + Math.sin(this.t * 7) * 0.5, Math.floor(this.t * 20), this.id, 3, SHADE_RAY);
    }
    L.end();
  }
}
const homeOrbs = () => G.projectiles.filter(q => q instanceof HomeOrb && !q.home && !q.dead);
Object.assign(Player.prototype, {
  leaveOrb(e) {
    const list = homeOrbs();
    if (list.length >= BONDS.thole.most) list[0].dead = true;
    G.projectiles.push(new HomeOrb(e.x + rand(-20, 20), e.y + rand(10, 30)));
  },
  callOrbs(w) {
    const list = homeOrbs();
    list.forEach(q => { q.home = w; q.t = 0; });
    if (list.length) Sfx.play('thHome', 2);
  },
});

// ---------------------------------------------------------------- his shadow

// Hands, one after another, all along a line.
function paintHands(q, ctx) {
  const L = PixLayer.begin(ctx), tk = Math.floor(q.t * 15), C = q.al ? SHADE_RAY : TH_RAY, list = [];
  for (let i = 0, d = 30; d < q.d; i++, d += 26) {
    const age = (q.gone - d) / q.speed, up = Math.min(1, age / 0.1) * (1 - smooth(clamp((age - 0.3) / 0.2, 0, 1)));
    if (up > 0.05) list.push([q.sx + Math.cos(q.ang) * d + (hash2(i, 2, q.seed) - 0.5) * 22, q.sy + Math.sin(q.ang) * d + (hash2(i, 3, q.seed) - 0.5) * 22, (15 + hash2(i, 4, q.seed) * 9) * up, i]);
  }
  for (const [x, y, h, i] of list.sort((a, b) => a[1] - b[1])) { const [X, Y] = thScr(x, y); L.oval(X, Y, 6, 3.6, C[0]); thArmPx(L, Math.round(X), Math.round(Y), h, tk, i + q.seed, C); }
  L.end();
}

// A line of them. Once it has gone as far as it goes, the last ones are still up for a moment.
class HandLine extends Runner {
  update(dt) {
    if (this.over) { this.t += dt; this.gone += this.speed * dt; this.dead = this.gone > this.d + this.speed * 0.5; return; }
    super.update(dt);
    this.gone = this.d;
    if (this.dead) { this.dead = false; this.over = true; }
  }
  drawMark(ctx) { if (!this.over) super.drawMark(ctx); }
}

// One of his actions as poses for a body the game moves: each with its feet round where he is then.
function thShadeKeys(id) {
  let full = {}, at = 0, st = null;
  return TH_ACTS[id].keys.map(k => {
    if (k.at) at = k.at[0];
    if (k.st) st = k.st;
    full = { ...full, ...k.p };
    return [k.t, { ...full, pull: 0, spill: 0.04, hot: 0.2, surge: 0, slack: 1, jaw: 0, stand: st && st.map(v => [v[0] - at, v[1]]), hurry: 1, k: k.k }];
  });
}
const TH_SHADE = { drill: thShadeKeys('drill'), litter: thShadeKeys('litter').slice(0, 3) };
const TH_EASE = { ...TH_TALL, two: 0, slack: 1, stand: [[-5, 10], [5, -10]], hR: { f: 6, s: 22, u: -20 }, hL: { f: 4, s: -20, u: -27 }, wy: 0.3, wp: -0.85 };
const thArc = (m, o) => FX.slash({ src: m, ang: m.lungeAng, r: 150, w: 34, z: 60, sweep: 0.06, life: 0.22, cols: VS.cols, big: true, ...o });

KITS.thole = {
  ...THOLE,
  rig: (x, y, a) => new TholeRig({ ...TH_SPEC, shW: 17.6, pose: { ...TH_POSE, ...TH_EASE } }, x, y, a),
  body: 'brute', boss: true, spawnT: 1.1, flairT: 2,
  def: { hp: 900, r: 40, s: 2.4, speed: 205, dmg: 25, xp: 0, soul: 0, armor: true, heavy: true },
  roam: { near: 110, far: 180, circle: 0.4, back: 0.5, face: true }, turn: 4, turnAim: 8, acc: 7,
  gore: SHADE_BITS, hue: ['#8a6cff', '#f0e6ff', '#140a34'],
  voice: { tell: 'thSteel', attack: 'swingHeavy', yelp: 'armour', die: 'thLay' },
  step() { Sfx.play('thStep'); },
  init(m) { m.m.held = 0; },
  onFlair: () => Sfx.play('thStill'),
  moves: {
    // the Last Drill: across, up, and down, and then not a movement
    drill: {
      range: [0, 190], wind: 0.62, lock: 0.7, dur: 1.5, rec: 0.75, weight: 3, firm: true,
      shape: m => Shape.cone(m.x, m.y, m.lungeAng, 2.4, 190),
      go(m) { m.n = 0; },
      run(m, k, dt, tg) {
        const t = m.t;
        if (t < 0.12 && (!tg || dist(m, tg) - tg.r > 60)) m.go(440, dt);
        if (t >= 0.05 && !m.n) { m.n = 1; thArc(m, { a0: 1.9, a1: -1.9, tilt: 0.12 }); Sfx.play('thCut', 0); m.strike(Shape.cone(m.x, m.y, m.lungeAng, 2.4, 190), 0.7, { kb: 120, stagger: 2, tier: 2 }); m.hits.clear(); }
        if (m.n === 1 && t > 0.3 && t < 1.1 && tg) m.lungeAng = turnToward(m.lungeAng, angTo(m, tg), 4 * dt);
        if (t > 1.26 && t < 1.38 && (!tg || dist(m, tg) - tg.r > 60)) m.go(420, dt);
        if (t < 1.38 || m.n !== 1) return;
        m.n = 2;
        thArc(m, { a0: 2.4, a1: -0.5, tilt: 1.45, r: 176, w: 40 });
        m.strike(Shape.lane(m.x, m.y, m.lungeAng, 240, 90), 1.5, { kb: 280, stagger: 5, tier: 3, ang: m.lungeAng });
        const p = m.ahead(130); FX.crack(p.x, p.y, 60); FX.dust(p.x, p.y, 9, null, { speed: 220, size: 8 }); Cam.shake(6, 0.2);
        Sfx.play('thCut', 1); Sfx.play('thStill');
      },
      pose(m, st, t) {
        if (st === 'recover') return { ...TH_SHADE.drill[4][1], k: t < m.move.rec * 0.8 ? 4 : 1 };
        return keyPose(st === 'windup' ? 0 : 0.63 + t, TH_SHADE.drill.slice(0, 5));
      },
    },
    // behind both points, a long way. He knows it once he is Elite
    litter: {
      range: [90, 330], wind: 0.8, lock: 0.75, dur: 0.5, rec: 0.7, weight: 2, firm: true,
      start(m, tg) { if (m.grade < 1) m.begin('drill', tg); },
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, 330, 90),
      go(m) { m.did = false; },
      run(m, k, dt) {
        if (m.t < 0.2) { m.go(880, dt); m.strike(Shape.lane(m.sx, m.sy, m.lungeAng, dist(m, { x: m.sx, y: m.sy }) + 130, 90), 1.3, { kb: 320, stagger: 4, tier: 3, ang: m.lungeAng }); if (Math.random() < dt * 70) FX.dust(m.x, m.y, 1, m.lungeAng + Math.PI, { speed: 160, size: 7 }); }
        if (m.did) return;
        m.did = true; thArc(m, { thrust: true, len: 250, w: 15, z: 50, cols: VS.stab }); Sfx.play('thCut', 2);
      },
      pose: (m, st, t) => TH_SHADE.litter[st === 'windup' ? 0 : st === 'strike' && t < 0.24 ? 1 : 2][1],
    },
    // Reaching, small: his sword goes into the floor, and hands come up in lines. Five lines, from Knight
    reach: {
      range: [40, 330], wind: 0.85, lock: 0.7, dur: 0.5, rec: 0.8, weight: 2.4, firm: true, len: 400, wide: 64,
      shape(m) { return Shape.lane(m.x, m.y, m.lungeAng, this.len, this.wide); },
      go(m) { m.did = false; },
      run(m, k) {
        if (m.did || k < 0.2) return;
        m.did = true;
        const n = m.grade >= 2 ? 5 : 3, hits = new Set(), p = m.ahead(70);
        // (each enemy is hit once, however many lines reach it)
        for (let i = 0; i < n; i++) G.projectiles.push(new HandLine(m, 1.5, { ang: m.lungeAng + (i - (n - 1) / 2) * 0.34, len: this.len, w: this.wide, deep: 60, d: 30, speed: 760, hits, gone: 0, seed: i * 7 + 3, paint: paintHands, blow: { kb: 120, stagger: 5, tier: 3 } }));
        m.strike(Shape.circle(p.x, p.y, 80), 0.6, { kb: 160, stagger: 3, tier: 2 });
        FX.crack(p.x, p.y, 80); FX.dust(p.x, p.y, 10, null, { speed: 240, size: 8 }); FX.ring(p.x, p.y, 10, 110, '#8a6cff', 0.35, 8); Cam.shake(7, 0.25);
        Sfx.play('thSlam', 1); Sfx.play('thHands');
      },
      pose(m, st, t, x) {
        if (st === 'windup') return { ...TH_EASE, two: 1, crouch: 2, lean: -0.24, arch: -0.14, head: 0.2, stand: [[-12, 11], [12, -11]], hR: { f: 4, s: 5, u: 24 }, hL: { f: 4, s: 0, u: 22 }, wy: 0, wp: -1.3, k: x.k < 0.3 ? 1.1 : 0.7 };
        return { ...TH_EASE, two: 1, crouch: 24, fwd: 2, pel: 0.3, lean: 0.85, arch: 0.2, head: -0.3, stand: [[18, 12], [-20, -12]], hR: { f: 24, s: 3, u: -4 }, hL: { f: 24, s: 0, u: 0 }, wy: 0, wp: -1.1, k: st === 'strike' ? 4.6 : 1 };
      },
    },
    // only ever in answer to his
    outcry: {
      range: [1e5, 1e6], wind: 0.35, lock: 0.8, dur: 0.8, rec: 0.6, firm: true, span: 1.047, len: 520,
      shape(m) { return Shape.cone(m.x, m.y, m.lungeAng, this.span, this.len); },
      go(m) { m.m.mid = m.lungeAng; Sfx.play('thBeam'); },
      run(m, k) {
        const a = m.m.mid + this.span * (k - 0.5);
        m.lungeAng = a; m.m.ray = k;
        m.strike(Shape.lane(m.x, m.y, a, this.len, 56), 2, { kb: 90, stagger: 5, tier: 3, ang: a });
        Cam.shake(3, 0.1);
      },
      end(m) { m.m.ray = undefined; },
      pose: (m, st) => ({ ...TH_EASE, two: 1, crouch: 14, lean: st === 'windup' ? 0.2 : 0.5, head: 0, stand: [[-18, 13], [18, -11]], hR: { f: st === 'windup' ? 6 : 24, s: 6, u: -4 }, hL: { f: st === 'windup' ? 6 : 22, s: 0, u: -4 }, wy: 0, wp: 0.1, k: st === 'strike' ? 4 : 1.4 }),
    },
  },
  stop(m) { m.m.ray = undefined; },
  over(m, ctx) {
    if (m.state !== 'strike' || m.mv !== 'outcry' || m.m.ray === undefined) return;
    const k = m.m.ray, len = Math.min(520, Math.max(60, rayToEdge(m.x, m.y, m.lungeAng))), p = m.ahead(70);
    shadeRay(ctx, p.x, p.y, 70, m.lungeAng, len - 70, 8 * Math.min(1, k * 8 + 0.3, (1 - k) * 8 + 0.2), m.t);
  },
  pose(m, st, t, x) {
    const own = ownPose(m, st, t, x), fe = m.rig.feet, br = Math.sin(x.now * 1.5);
    if (own) return own;
    // he gets up from where he knelt
    if (st === 'spawn') return { ...thKneel(1 - smooth(clamp((t - 0.35) / 0.6, 0, 1))), k: t < 0.1 ? 6 : 1.6 };
    // his sword straight up in front of him
    if (st === 'flair') return { ...TH_EASE, two: t < 1.6 ? 1 : 0, head: 0.06, hR: { f: 14, s: 4, u: 2 }, hL: { f: 14, s: 0, u: -3 }, wy: 0, wp: 1.54, k: 1.4 };
    if (!fe.on || !fe.beat) return { ...TH_EASE, lean: 0.03 + br * 0.012, head: 0.02 + br * 0.015, turn: Math.sin(x.now * 0.6) * 0.16, k: 0.8 };
    const { leg, over } = fe.beat(), swing = Math.abs(over);
    return { ...TH_EASE, stand: null, crouch: 5 - swing * 2, lean: 0.14, shift: over * 1.6, hips: -over * 0.06, hyaw: -leg * 0.14, twist: leg * 0.16, hR: { f: 6 - leg * 3, s: 22, u: -20 }, hL: { f: 4 + leg * 4, s: -20, u: -27 }, k: 1.2 };
  },
  dead: (m, D) => ({ ...thKneel(1), head: -0.8, k: D.t < 0.2 ? 1.6 : 1.1 }),
};

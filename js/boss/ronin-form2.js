'use strict';
// The Ronin General's form 2 (plan 19 section 7): the stances. Rending Tiger is in ronin-moves.js; here are the rest.
//   Tiger:   Three Claws, The Stalk
//   Crane:   Falling Cranes, The Wing, Still Water (and its thrust, when it's struck)
//   Serpent: Fang Draw, Shed Skin, The Coiling Serpent
// Same rules as form 1: what he writes is the attack, each warning is the exact shape that hits, and the spirits are
// abilities, not units (no health, can't be hit or targeted; only the move's own warning hurts).

// ---------------------------------------------------------------- spirits besides the tiger
// fx.spirit(o): anything with step(fx, dt) and draw(g, front); gone when o.gone
{
  const P = RnFx.prototype, clear = P.clear, step = P.step, over = P.over, ground = P.ground;
  P.clear = function () { clear.call(this); this.spirits = []; this.ghosts = []; };
  P.spirit = function (o) { this.spirits.push(o); return o; };
  P.step = function (dt) { step.call(this, dt); for (const s of this.spirits) s.step(this, dt); this.spirits = this.spirits.filter(s => !s.gone); for (const q of this.ghosts) q.t += dt; this.ghosts = this.ghosts.filter(q => !q.done); };
  P.ground = function (g) {
    ground.call(this, g);
    for (const s of this.spirits) if (s.ground) s.ground(g);
    // shadow animals on the floor apart from him (The Stalk)
    for (const q of this.ghosts) rnShadowDraw(g, q, q.k, q.grow, q.t);
  };
  P.over = function (g) { over.call(this, g); for (const s of this.spirits) s.draw(g); };
}

// The crane spirit: written in from the head back at `from` (out of the blade), it climbs to hang over `spot`,
// circles there, and dives onto it at `hit` seconds; it bursts into ink and white feathers on the floor. Or (rise)
// it bursts up out of the floor at the spot, wings open, and goes to ink.
class RnCraneSpirit {
  constructor(o) {
    Object.assign(this, { t: 0, k: 1.35, born: 0, burst: 0, high: 170, climb: 0.9, ...o });
    this.R = KITS.crane.rig(o.from.x, o.from.y, o.a || 0, this.k);
    this.x = o.from.x; this.y = o.from.y; this.z = o.from.u || 0; this.S = {};
    this.R.z = this.z; this.pose('rise', 1);
  }
  pose(n, now) { Object.assign(this.R.t, { ...CR_POSES[n], lift: 0 }); if (now) easePose(this.R.c, this.R.t, 1); }
  step(fx, dt) {
    const t = (this.t += dt), R = this.R, sp = this.spot, px = this.x, py = this.y;
    if (this.rise) {
      // up out of the floor: wings flung open, neck up, calling; then gone to ink
      const k = clamp(t / 0.35, 0, 1);
      this.born = smooth(k); this.z = ease5(k) * 70;
      this.pose(t < 0.3 ? 'rise' : 'call');
      if (t > 0.65) this.burst = clamp((t - 0.65) / 0.22, 0, 1);
      if (t > 0.65 && !this.popped) { this.popped = true; this.pop(fx, 0.8); }
      if (this.burst >= 1) this.gone = true;
    } else {
      this.born = clamp(t / 0.45, 0, 1);
      const dive = this.hit - 0.42;
      if (t < this.climb) {
        // climbing away from the blade toward the spot, beating hard
        const k = ease5(t / this.climb), hx = sp.x + Math.cos(this.seed || 0) * 40, hy = sp.y + Math.sin(this.seed || 0) * 40;
        this.x = lerp(this.from.x, hx, k); this.y = lerp(this.from.y, hy, k); this.z = lerp(this.from.u || 30, this.high, Math.sqrt(k));
        this.pose('rise');
      } else if (t < dive) {
        // hanging over its spot: a slow circle, gliding between beats
        const a = (this.seed || 0) + (t - this.climb) * 1.6;
        this.x = sp.x + Math.cos(a) * 40; this.y = sp.y + Math.sin(a) * 40; this.z = this.high + Math.sin(t * 3) * 6;
        this.pose(Math.sin(t * 2.2 + (this.seed || 0)) > 0.3 ? 'glide' : 'fly');
        this.hx = this.x; this.hy = this.y;
      } else if (t < this.hit) {
        // the dive: folded, gathering speed, the bill first; it opens its wings to strike just before
        const k = clamp((t - dive) / 0.42, 0, 1), e = k * k;
        this.x = lerp(this.hx, sp.x, e); this.y = lerp(this.hy, sp.y, e); this.z = lerp(this.high, 10, e);
        this.pose(k < 0.7 ? 'dive' : 'strike');
      } else {
        if (!this.popped) { this.popped = true; this.pop(fx, 1); }
        this.burst = clamp((t - this.hit) / 0.16, 0, 1);
        if (this.burst >= 1) this.gone = true;
      }
    }
    const vx = (this.x - px) / Math.max(dt, 1e-4), vy = (this.y - py) / Math.max(dt, 1e-4);
    if (Math.hypot(vx, vy) > 30) R.ang = turnToward(R.ang, Math.atan2(vy, vx), 10 * dt);
    R.x = this.x; R.y = this.y; R.z = this.z; R.vx = vx; R.vy = vy;
    R.update(dt);
    RnAura.step(this.S, rnAuraCrane(R.J), dt, { fx, amt: this.burst > 0 ? 0 : this.born * 0.45, k: this.k });
  }
  // it lands: a burst of ink and white feathers, a pool, ink thrown out
  pop(fx, k) {
    const p = { x: this.spot.x, y: this.spot.y, u: 0 };
    fx.wash(p.x, p.y, 34 * k * AU, { life: 3, grow: 9, lobes: 7 });
    fx.splash({ ...p, u: 14 }, Math.round(26 * k), 0, Math.PI, 1.1 * k);
    fx.feathers(p, Math.round(14 * k));
    fx.wisp({ ...p, u: 10 }, 8);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + rand(-0.2, 0.2), L = rand(50, 80) * k, pts = []; for (let j = 0; j <= 5; j++) { const f = j / 5; pts.push({ x: p.x + Math.cos(a) * lerp(14, L, f), y: p.y + Math.sin(a) * lerp(14, L, f), u: 0 }); } fx.stroke(pts, { w: 3.4, write: 0.1, hold: 0.6, dry: 0.9 }); }
    if (typeof Cam !== 'undefined' && Cam.shake) Cam.shake(4 * k, 0.25);
  }
  draw(g) {
    if (this.gone) return;
    RnAura.draw(g, this.S, false);
    pixMon(g, this.R.J, 'A', KITS.crane, { rig: this.R, yaw: this.R.ang, fast: true, alpha: 0.96, m: { born: this.born, burst: this.burst, k: this.k } });
    RnAura.draw(g, this.S, true);
  }
}

// white feathers from a crane's burst: little curved quills that see-saw down
{
  const P = RnFx.prototype, clear = P.clear, step = P.step, over = P.over;
  P.feathers = function (p, n) { for (let i = 0; i < n; i++) { const a = rand(TAU), v = rand(40, 150); this.quills.push({ x: p.x, y: p.y, u: (p.u || 0) + rand(10, 40), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vu: rand(80, 220), t: 0, life: rand(1.4, 2.2), ph: rand(TAU), len: rand(3, 5) }); } };
  P.clear = function () { clear.call(this); this.quills = []; };
  P.step = function (dt) {
    step.call(this, dt);
    for (const q of this.quills) { q.t += dt; q.vx *= Math.exp(-2.2 * dt); q.vy *= Math.exp(-2.2 * dt); q.vu = Math.max(-36, q.vu - 300 * dt); q.x += (q.vx + Math.sin(q.t * 5 + q.ph) * 30) * dt; q.y += q.vy * dt; q.u = Math.max(0, q.u + q.vu * dt); }
    this.quills = this.quills.filter(q => q.t < q.life);
  };
  P.over = function (g) {
    over.call(this, g);
    if (!this.quills.length) return;
    const L = PixLayer.begin(g), W = rnPx([246, 242, 232], 1), S = rnPx([168, 164, 172], 1), I = rnPx(RN_INK.ink, 1);
    for (const q of this.quills) {
      const [X, Y] = rnScr(q.x, q.y, q.u), a = Math.sin(q.t * 5 + q.ph) * 0.9, dx = Math.cos(a) * q.len, dy = Math.sin(a) * q.len * 0.6, f = q.t / q.life;
      if (f > 0.85 && Math.floor(q.t * 20) % 2) continue;
      L.line(Math.round(X - dx), Math.round(Y - dy), Math.round(X + dx), Math.round(Y + dy), W);
      L.dot(Math.round(X - dx), Math.round(Y - dy + 1), S); L.dot(Math.round(X + dx), Math.round(Y + dy), I);
    }
    L.end();
  };
}

// ---------------------------------------------------------------- the serpent
// Sculpted and realistic like the crane: a heavy rat snake in paper and ink, pale grey above with black ink saddles
// down its back, a white belly, a small flat head with a black cap and a vermilion eye, a forked tongue. Its own
// skeleton: a spine of 30 bones that lies where its head has been (a snake's body follows its head along the ground).
const RS_N = 30, RS_SEG = 8.6;
const RN_SERPENT_KIT = KITS.rnSerpent = {
  name: 'Spirit serpent', box: [150, 110, 110], tilt: 0.5,
  pal: {
    hide: [['#4a4854', '#6c6a76', '#908e98', '#b2b0b4', '#cfccc8', '#e6e2d8', '#f6f2e8'], 'veil', 1],
    ink: [['#030305', '#08070b', '#0f0e14', '#18161e', '#24222c', '#363440'], 'body', 1],
    belly: [['#8a867e', '#b0ab9e', '#d2cdbe', '#e8e3d4', '#f8f4e8'], 'veil', 0],
    tongue: [['#3a0806', '#7a140e', '#b4261a', '#dc4030', '#f4684e'], 'body', 1],
  },
  light: { eye: '#f05a3a', glow: '#ff5a3a', hot: '#ffffff' },
  paint(M, J, K, f) {
    const q = f.m || {}, sc = q.k || 1, S = J.spine.map(M.L), R = r => r * sc, n = S.length;
    const rad = i => { const k = i / (n - 1); return R(k < 0.08 ? lerp(2.6, 3.6, k / 0.08) : k < 0.55 ? 3.8 + Math.sin(k * Math.PI) * 0.6 : lerp(3.8, 0.7, (k - 0.55) / 0.45)); };
    const up = { x: 0, y: 0, u: 1 };
    for (let i = 0; i < n - 1; i++) {
      M.mass(S[i], S[i + 1], rad(i), rad(i + 1), 'hide', 0.5);
      // the white belly, low along each side
      M.mass(M.add(S[i], up, -rad(i) * 0.45), M.add(S[i + 1], up, -rad(i + 1) * 0.45), rad(i) * 0.7, rad(i + 1) * 0.7, 'belly', 0.4);
      // black saddles down the back, every third bone, and a fleck between
      if (i > 2 && i % 3 === 0 && i < n - 3) M.ball(M.add(S[i], up, rad(i) * 0.55), rad(i) * 0.62, 'ink', 1);
      else if (i > 2 && i % 3 === 1 && i < n - 6) M.ball(M.add(S[i], up, rad(i) * 0.75), rad(i) * 0.28, 'ink', 1);
    }
    // the head: flat, a little wider than the neck, a black cap; the jaw drops when it strikes
    const hd = M.L(J.head), nk = S[1], F = M.norm(M.sub(hd, nk)), side = M.norm(M.cross(F, up));
    M.mass(nk, hd, R(2.8), R(3.2), 'hide', 0.6);
    M.mass(hd, M.add(hd, F, R(4.6)), R(3), R(1.6), 'hide', 0.7);
    M.mass(M.add(hd, up, R(1.4)), M.add(M.add(hd, F, R(3.4)), up, R(1)), R(2.2), R(1.1), 'ink', 1);
    if (J.jaw > 0.05) { const jd = M.norm(M.add(F, up, -J.jaw * 0.9)); M.mass(M.add(hd, up, R(-1)), M.add(M.add(hd, up, R(-1)), jd, R(4.4)), R(1.8), R(0.8), 'belly', 0.6); }
    if (J.tongue > 0.05) { const t0 = M.add(M.add(hd, F, R(4.8)), up, R(-0.4)), t1 = M.add(t0, F, R(5 * J.tongue)); M.mass(t0, t1, R(0.4), R(0.35), 'tongue', 1); for (const s of [-1, 1]) M.mass(t1, M.add(M.add(t1, F, R(1.6)), side, R(s * 0.9)), R(0.35), R(0.25), 'tongue', 1); }
    M.flush();
    for (const s of [-1, 1]) M.eye(M.add(M.add(M.add(hd, F, R(1.6)), side, R(s * 2.2)), up, R(1)), M.norm(M.add(F, side, s * 1.4)), 1, R(1.8), 0.45);
    // written in from the head back, and burst into ink
    const born = q.born ?? 1, burst = q.burst || 0;
    if (born < 1 || burst > 0) {
      const L0 = [], hq = M.Q(S[0]); let tot = 0; L0.push(0);
      for (let i = 1; i < n; i++) { const a = M.Q(S[i - 1]), b = M.Q(S[i]); tot += Math.hypot(b.x - a.x, b.y - a.y); L0.push(tot); }
      const P2 = S.map(M.Q), band = 0.25, wr = lerp(-band, 1 + band, born), ink = K.R.ink;
      for (let y = 0; y < PR.h; y++) for (let x = 0; x < PR.w; x++) {
        const i = y * PR.SW + x; if (!PR.col[i]) continue;
        // how far down the body this pixel is: the nearest bone's place along it
        let best = 1e9, bt = 0; const X = x + PR.ox, Y = y + PR.oy;
        for (let j = 0; j < n; j += 2) { const d = (P2[j].x - X) ** 2 + (P2[j].y - Y) ** 2; if (d < best) { best = d; bt = L0[j] / (tot || 1); } }
        const a = clamp((wr - bt) / band, 0, 1), h = inoise2(47, x / 2.5, y / 2.5) * 0.85 + hash2(x, y, 47) * 0.15;
        if (h >= a) PR.col[i] = 0; else if (a < 0.5 && h > a * 0.6) PR.col[i] = ink[1];
        if (burst > 0 && PR.col[i]) { const hb = hash2(x >> 1, y >> 1, 59); if (hb < burst * 1.15) PR.col[i] = 0; else if (hb < burst + 0.45) PR.col[i] = ink[1]; }
      }
      void hq;
    }
  },
};

// The serpent spirit: its head goes where go(t) says; the body lies along where the head has been. It chases, coils,
// and bursts. o.from (where it leaves the blade), o.dir, o.path(sp, t) -> {x, y, u, jaw, tongue} or null when done.
class RnSerpentSpirit {
  constructor(o) {
    Object.assign(this, { t: 0, k: 1.5, born: 0, burst: 0, ...o });
    this.trail = [];
    // a body laid out straight behind the head to begin with
    for (let i = RS_N * 2; i >= 0; i--) this.trail.push({ x: o.from.x - Math.cos(o.dir) * i * 4, y: o.from.y - Math.sin(o.dir) * i * 4 });
    this.hx = o.from.x; this.hy = o.from.y; this.hu = 6; this.jaw = 0; this.tongue = 0; this.S = {};
    this.rig = { spr: {}, ang: o.dir, x: o.from.x, y: o.from.y };
  }
  spine() {
    // points every RS_SEG*k along the trail from the head back
    const out = [{ x: this.hx, y: this.hy, u: this.hu }], seg = RS_SEG * this.k;
    let need = seg, i = this.trail.length - 1, px = this.hx, py = this.hy;
    while (out.length < RS_N && i >= 0) {
      const q = this.trail[i], d = Math.hypot(q.x - px, q.y - py);
      if (d >= need) { const f = need / d; px = lerp(px, q.x, f); py = lerp(py, q.y, f); out.push({ x: px, y: py }); need = seg; }
      else { need -= d; px = q.x; py = q.y; i--; }
    }
    while (out.length < RS_N) { const l = out[out.length - 1]; out.push({ x: l.x - Math.cos(this.rig.ang) * seg, y: l.y - Math.sin(this.rig.ang) * seg }); }
    // it lies on the floor, its height its own thickness; the head and neck lift when it rears
    return out.map((p, j) => ({ x: p.x, y: p.y, u: j === 0 ? p.u : Math.max(3.6 * this.k * AU * 0.9, (this.hu - 3.6 * this.k * AU) * Math.max(0, 1 - j / 5) + 3.6 * this.k * AU) }));
  }
  step(fx, dt) {
    this.t += dt;
    const p = this.burst > 0 ? null : this.path(this, this.t);
    if (p) {
      const ox = this.hx, oy = this.hy;
      this.hx = p.x; this.hy = p.y; this.hu = p.u ?? 4 * this.k * AU; this.jaw = p.jaw || 0; this.tongue = p.tongue || 0;
      if (Math.hypot(this.hx - ox, this.hy - oy) > 0.2) { this.rig.ang = Math.atan2(this.hy - oy, this.hx - ox); this.trail.push({ x: this.hx, y: this.hy }); if (this.trail.length > 400) this.trail.shift(); }
      this.born = clamp(this.t / 0.5, 0, 1);
    } else {
      if (!this.popped) { this.popped = true; if (this.onPop) this.onPop(this); }
      this.burst = clamp(this.burst + dt / 0.2, 0, 1);
      if (this.burst >= 1) this.gone = true;
    }
    this.J = { spine: this.spine(), jaw: this.jaw, tongue: this.tongue };
    this.J.head = this.J.spine[0]; this.J.chest = this.J.spine[Math.floor(RS_N / 3)]; this.J.root = { x: this.hx, y: this.hy, u: 0 };
    this.rig.x = this.hx; this.rig.y = this.hy;
    const sp = this.J.spine;
    RnAura.step(this.S, { at: sp[Math.floor(RS_N / 2)], smoke: sp.filter((_, i) => i % 3 === 1).map((q, i) => [q, i < 2 ? 1.4 : 1, 0, i > 6 ? 0.6 : 0.9]), drip: [[sp[0], 1, 1.5 * AU]] }, dt, { fx, amt: this.burst > 0 ? 0 : this.born, k: this.k });
  }
  draw(g) {
    if (this.gone || !this.J) return;
    RnAura.draw(g, this.S, false);
    pixMon(g, this.J, 'A', KITS.rnSerpent, { rig: this.rig, yaw: this.rig.ang, fast: true, alpha: 0.96, m: { born: this.born, burst: this.burst, k: this.k } });
    RnAura.draw(g, this.S, true);
  }
}

// ---------------------------------------------------------------- poses
// crane: standing tall, the blade held high and level like a bill, his left arm out like a wing
const RN_CRANE = { ...RN_IDLE2, crouch: 0.2, lean: -0.04, twist: -0.1, hyaw: -0.04, head: 0.12, turn: 0.04, tilt: 0,
  hR: { f: 16, s: 6, u: 24 }, hL: { f: -2, s: -26, u: 12 }, wy: 0.06, wp: 0.1 };
// still water: tall and still, the blade low ahead, the point near the floor
const RN_STILL = { ...RN_IDLE2, crouch: 0.6, lean: 0.02, twist: 0.06, head: 0.06, hR: { f: 14, s: 8, u: -14 }, hL: { f: 2, s: -13, u: -4 }, wy: 0.24, wp: -0.52 };
// serpent: low and forward, the blade held low out ahead, swaying
const RN_SERP = { ...RN_IDLE2, stand: [[-6, 11], [7, -10]], crouch: 7, lean: 0.24, twist: 0.1, head: -0.04, turn: 0, hR: { f: 18, s: 8, u: -14 }, hL: { f: 8, s: -10, u: -4 }, wy: 0.14, wp: -0.36 };
// the end of a lunge: arm out ahead, blade level
const RN_LUNGE = { ...RN_SERP, crouch: 8, lean: 0.38, twist: -0.3, hyaw: -0.12, head: 0, hR: { f: 30, s: 6, u: -4 }, hL: { f: -6, s: -16, u: -6 }, wy: 0.05, wp: -0.12, gnd: RN_GLIDE };

// prey, for moves that aim at the hunter: in the viewer, where the stand-in is
const rnAimAt = (T, t) => rnPrey(T, t);

Object.assign(RN_ACTS, {
  // ---- TIGER ------------------------------------------------------------------------------------------------------
  // Three heavy diagonal cuts in a row, each raking three wet claw strokes across the gravel ahead; the strokes stand
  // up a beat later. On the third, the tiger's forequarters lunge out of the blade for one swipe and burst.
  claws: {
    form: 2, stance: 'tiger', name: 'Three Claws', line: 'Three heavy cuts, each raking three claw strokes into the gravel; on the third, the tiger lunges out of the blade.', dur: 3.6, breathe: 0.1,
    keys: [
      { t: 0, p: { ...RN_IDLE2 } },
      { t: 0.4, p: { ...RN_TIGER, crouch: 6, twist: 0.5, hR: { f: 8, s: 20, u: 24 }, hL: { f: 18, s: -8, u: 8 }, wy: 1.0, wp: 0.95 } },
      { t: 0.58, p: { ...RN_TIGER, f: 30, crouch: 8, lean: 0.34, twist: -0.45, hyaw: -0.2, hR: { f: 24, s: -12, u: -12 }, hL: { f: 6, s: -16, u: -4 }, wy: -1.1, wp: -0.7 } },
      { t: 0.86, p: { ...RN_TIGER, f: 38, crouch: 6, lean: 0.2, twist: -0.6, hR: { f: 6, s: -16, u: 22 }, hL: { f: 10, s: -10, u: 0 }, wy: -1.3, wp: 0.9 } },
      { t: 1.04, p: { ...RN_TIGER, f: 70, crouch: 8.4, lean: 0.36, twist: 0.45, hyaw: 0.2, hR: { f: 24, s: 16, u: -10 }, hL: { f: 4, s: -18, u: -6 }, wy: 1.15, wp: -0.6 } },
      { t: 1.36, p: { ...RN_TIGER, f: 76, crouch: 5, lean: 0.1, twist: 0.1, head: 0.1, hR: { f: 10, s: 6, u: 32 }, hL: { f: 8, s: -12, u: 6 }, wy: 0.2, wp: 1.3 } },
      { t: 1.56, p: { ...RN_TIGER, f: 104, crouch: 9.6, lean: 0.44, twist: 0, head: -0.06, hR: { f: 28, s: 3, u: -14 }, hL: { f: 6, s: -16, u: -8 }, wy: 0.02, wp: -0.95 } },
      { t: 2.4, p: { ...RN_TIGER, f: 104, crouch: 8.8, lean: 0.36, hR: { f: 27, s: 3, u: -13 }, hL: { f: 6, s: -16, u: -8 }, wy: 0.02, wp: -0.9 } },
      { t: 3.6, p: { ...RN_IDLE2, f: 104 } },
    ],
    ev: [
      // each cut's three strokes are warned from its wind-up and rake in on the cut; they stand up 0.6 s later
      ...[[0.04, 0.58, 30, 0.6], [0.5, 1.04, 70, -0.6], [1.0, 1.56, 104, 0]].map(([w, at, f, tw], i) => [w, T => {
        const c = T.at(f + 60), a = T.dir + tw, L = i === 2 ? 150 : 120, gap = 20, P = [];
        for (let j = -1; j <= 1; j++) { const o = { x: c.x - Math.sin(a) * j * gap - Math.cos(a) * L / 2, y: c.y + Math.cos(a) * j * gap - Math.sin(a) * L / 2 }; P.push(o); }
        T.fx.warn(P.map(o => rnLane(o.x, o.y, a, L, 22)), at - w, { blow: 'claw' + (i + 1) });
        T.fx.after(at - w, () => {
          T.fx.claw({ x: c.x - Math.cos(a) * L / 2, y: c.y - Math.sin(a) * L / 2 }, a, { len: L, gap, n: 3, life: 2.4 });
          T.fx.splash({ ...T.tip(), u: 4 }, 8, a, 0.6, 0.7);
          // the strokes stand up
          T.fx.warn(P.map(o => rnLane(o.x, o.y, a, L, 18)), 0.6, { blow: 'clawThorn' });
          T.fx.after(0.6, () => { for (const o of P) T.fx.thorn(rnLine(o, { x: o.x + Math.cos(a) * L, y: o.y + Math.sin(a) * L }, 8), { h: 26, w: 3.4, gap: 12, run: 0.1, life: 0.7 }); });
        });
      }]),
      // the third: the tiger's forequarters out of the blade, one swipe, and it bursts
      [1.5, T => { const p = T.tip(); T.fx.warn(rnLane(p.x, p.y, T.dir, 230, 70), 0.34, { blow: 'clawTiger' }); T.fx.beast({ x: p.x, y: p.y, u: 20, a: T.dir, form: 0.12, run: 0.04, sp: 300, gather: 0.04, leap: 0.22, high: 24, to: { x: p.x + Math.cos(T.dir) * 200, y: p.y + Math.sin(T.dir) * 200 }, scale: 1.8 }); }],
    ],
  },
  // He sinks into a crouch and circles you at a walk, and his tiger shadow circles with him on the far side of you,
  // out of step. Then both strike at once: he cuts in from his side and the shadow tiger leaps up out of the floor and
  // through you from the other. Two cones from opposite sides; step out sideways, between them.
  stalk: {
    form: 2, stance: 'tiger', name: 'The Stalk', line: 'He circles you at a crouch and his tiger shadow circles opposite; then both strike from either side at once.', dur: 4.6, breathe: 0.1,
    keys: [
      { t: 0, p: { ...RN_IDLE2 } },
      { t: 0.5, p: { ...RN_TIGER, crouch: 9, lean: 0.3, head: 0.06 } },
      { t: 2.5, p: { ...RN_TIGER, crouch: 9.4, lean: 0.34, head: 0.04 } },
      { t: 2.8, p: { ...RN_TIGER, crouch: 9.8, lean: 0.4, head: -0.02, hR: { f: -12, s: 20, u: -10 }, wy: 2.6, wp: -0.2 } },
      // the cut, in toward you
      { t: 3.0, p: { stand: [[-7, 12], [7.4, -11]], crouch: 6, lean: 0.36, twist: -0.5, hyaw: -0.24, head: 0.06, hR: { f: 26, s: -8, u: 4 }, hL: { f: 4, s: -18, u: -6 }, wy: -1.0, wp: 0.1 } },
      { t: 3.6, p: { stand: [[-7, 12], [7.4, -11]], crouch: 5.4, lean: 0.3, twist: -0.48, hR: { f: 25, s: -9, u: 4 }, wy: -1.0, wp: 0.1 } },
      { t: 4.6, p: { ...RN_IDLE2 } },
    ],
    // circling the hunter: a quarter turn at a walk, facing in; the last stride is the cut
    at(T, t) {
      const c = T.stalkC; if (!c) return null;
      const a = T.stalkA + clamp((t - 0.4) / 2.4, 0, 1) * 1.6 * T.stalkS, r = lerp(T.stalkR, 230, smooth(clamp(t / 0.6, 0, 1))) - smooth(clamp((t - 2.85) / 0.2, 0, 1)) * 60;
      const x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r;
      return { x, y, ang: Math.atan2(c.y - y, c.x - x) };
    },
    ev: [
      [0.01, T => { const q = rnAimAt(T, 0); T.stalkC = { ...q }; T.stalkA = Math.atan2(T.y - q.y, T.x - q.x); T.stalkR = Math.hypot(T.x - q.x, T.y - q.y); T.stalkS = 1; T.fx.ghosts.push(T.ghost = { k: 'tiger', grow: 0, t: 0, x: q.x, y: q.y, shM: 1 }); }],
      // both cones show together
      [2.3, T => {
        const c = T.stalkC, a = T.stalkA + 1.6 * T.stalkS, me = { x: c.x + Math.cos(a) * 230, y: c.y + Math.sin(a) * 230 }, sh = { x: c.x - Math.cos(a) * 240, y: c.y - Math.sin(a) * 240 };
        T.fx.warn(rnCone(me, a + Math.PI, 0.7, 250), 0.72, { blow: 'stalkCut' });
        T.fx.warn(rnLane(sh.x, sh.y, a, 300, 64), 0.72, { blow: 'stalkTiger' });
        T.shAt = sh; T.shA = a;
      }],
      [3.0, T => { const P = T.cut || []; if (P.length > 2) T.fx.stroke(P, { air: true, w: 6, write: 0.05, hold: 0.2, dry: 0.5 }); }],
      [2.82, T => { T.cut = []; }],
      // the shadow tiger leaps up out of the floor and through
      [2.72, T => { const s = T.shAt, a = T.shA; T.ghost.done = true; T.fx.wash(s.x, s.y, 40 * AU, { life: 2.4, grow: 9 }); T.fx.beast({ x: s.x, y: s.y, u: 0, a, form: 0.18, run: 0.04, sp: 200, gather: 0.02, leap: 0.4, high: 50, to: { x: s.x + Math.cos(a) * 300, y: s.y + Math.sin(a) * 300 }, scale: 2.1 }); }],
    ],
    each(T) {
      rnTrace(T, 'cut', T.t > 2.82 && T.t < 3.0);
      // the shadow tiger, opposite him across you, walking with him a little behind
      const G0 = T.ghost, c = T.stalkC; if (!G0 || G0.done || !c) return;
      const a = T.stalkA + Math.PI + clamp((T.t - 0.55) / 2.4, 0, 1) * 1.6 * T.stalkS;
      const px = G0.x; G0.x = c.x + Math.cos(a) * 240; G0.y = c.y + Math.sin(a) * 240; G0.grow = smooth(clamp(T.t / 0.8, 0, 1));
      const vx = G0.x - px; if (Math.abs(vx) > 0.05) G0.shM = clamp(G0.shM + Math.sign(vx) * 0.2, -1, 1);
    },
  },

  // ---- CRANE ------------------------------------------------------------------------------------------------------
  // Standing tall, the blade high and level like a bill, his left arm out like a wing. A flick, and three cranes are
  // written out of the blade and climb. They hang over three marked spots and dive one after another; each circle
  // fills until its crane hits, so the order reads from how full they are.
  cranes: {
    form: 2, stance: 'crane', name: 'Falling Cranes', line: 'The blade held high like a bill; a flick, and three cranes climb out of it, hang over three spots, and dive one by one.', dur: 5.2, breathe: 0.2,
    keys: [
      { t: 0, p: { ...RN_IDLE2 } },
      { t: 0.6, p: { ...RN_CRANE } },
      { t: 1.0, p: { ...RN_CRANE, crouch: 1.4, hR: { f: 14, s: 6, u: 20 }, wp: -0.1 } },
      // the flick: up and over
      { t: 1.18, p: { ...RN_CRANE, crouch: 0, lean: -0.08, head: 0.2, hR: { f: 12, s: 4, u: 34 }, wy: 0.04, wp: 1.0 } },
      { t: 1.5, p: { ...RN_CRANE } },
      { t: 4.2, p: { ...RN_CRANE, head: 0.22, turn: 0.1 } },
      { t: 5.2, p: { ...RN_IDLE2 } },
    ],
    ev: [
      [1.16, T => {
        const q = rnAimAt(T, 1.2), a = Math.atan2(q.y - T.y, q.x - T.x), side = { x: -Math.sin(a), y: Math.cos(a) };
        const spots = [q, { x: q.x + side.x * 140 + Math.cos(a) * 40, y: q.y + side.y * 140 + Math.sin(a) * 40 }, { x: q.x - side.x * 140 + Math.cos(a) * 40, y: q.y - side.y * 140 + Math.sin(a) * 40 }];
        const tip = T.tip();
        spots.forEach((s, i) => {
          const hit = 2.0 + i * 0.5;
          T.fx.warn(rnCircle(s, 72), hit + 0.02, { blow: 'crane' });
          T.fx.spirit(new RnCraneSpirit({ from: { ...tip, u: Math.max(40, tip.u) }, spot: s, a: T.dir - 0.6 + i * 0.6, hit: hit + 0.02, climb: 0.8 + i * 0.1, high: 160 + i * 14, seed: i * 2.1 }));
        });
        T.fx.splash(tip, 12, T.dir, 0.8, 0.8); T.fx.wisp(tip, 6);
      }],
    ],
    each(T) { if (T.t > 0.6 && T.t < 1.16 && (T.drip = (T.drip || 0) + STEP) > 0.08) { T.drip = 0; const p = T.along(rand(10, RN_BLADE - 4)); T.fx.drops.push({ x: p.x, y: p.y, u: p.u, vx: rand(-8, 8), vy: rand(-8, 8), vu: 0, t: 0, r: rand(1, 1.8) }); } },
  },
  // One huge level sweep; the blade's ink fans out behind it into the long feathers of a crane's wing, which land in
  // a fan on the gravel and stand up as thin thorns. One gap between the feathers, where the wing's elbow is.
  wing: {
    form: 2, stance: 'crane', name: 'The Wing', line: 'One huge level sweep; the ink fans out into a crane\'s wing on the gravel, and its feathers stand up. One gap, at the elbow.', dur: 3.6, breathe: 0.1,
    keys: [
      { t: 0, p: { ...RN_IDLE2 } },
      { t: 0.6, p: { ...RN_CRANE, crouch: 5, lean: 0.12, twist: 0.75, hyaw: 0.3, turn: -0.3, hR: { f: -6, s: -18, u: 8 }, hL: { f: 10, s: -4, u: 2 }, wy: -2.5, wp: 0.06 } },
      { t: 0.92, p: { ...RN_CRANE, crouch: 6.4, lean: 0.16, twist: -0.75, hyaw: -0.3, turn: 0.3, hR: { f: 8, s: 24, u: 6 }, hL: { f: -4, s: -26, u: 14 }, wy: 2.3, wp: 0.06 } },
      { t: 1.5, p: { ...RN_CRANE, crouch: 5.4, lean: 0.1, twist: -0.7, hR: { f: 6, s: 24, u: 8 }, hL: { f: -4, s: -26, u: 14 }, wy: 2.3, wp: 0.1 } },
      { t: 3.6, p: { ...RN_IDLE2 } },
    ],
    ev: [
      [0.04, T => {
        // the sweep: the whole fan in front of him except the elbow's gap
        const g0 = T.dir + 0.32, gw = 0.24, a0 = T.dir - 1.45, a1 = T.dir + 1.45, o = { x: T.x, y: T.y };
        T.wingGap = [g0 - gw / 2, g0 + gw / 2];
        T.fx.warn([rnCone(o, (a0 + g0 - gw / 2) / 2, g0 - gw / 2 - a0, 250), rnCone(o, (g0 + gw / 2 + a1) / 2, a1 - g0 - gw / 2, 250)], 0.88, { blow: 'wing' });
      }],
      [0.7, T => { T.cut = []; }],
      [0.92, T => {
        const P = T.cut || []; if (P.length > 2) T.fx.stroke(P, { air: true, w: 7, write: 0.06, hold: 0.3, dry: 0.5 });
        // the feathers: written out from him across the fan in the order the blade passed, long and gently curved
        const [ga, gb] = T.wingGap, F = [];
        for (let i = 0; i < 15; i++) {
          const a = T.dir + 1.4 - i / 14 * 2.8; if (a > ga - 0.06 && a < gb + 0.06) continue;
          const L = lerp(270, 200, Math.abs(i - 7) / 7) + rand(-10, 10), bend = -0.12, pts = [];
          for (let j = 0; j <= 8; j++) { const f = j / 8, r = lerp(46, L, f), b = a + bend * f * f; pts.push({ x: T.x + Math.cos(b) * r, y: T.y + Math.sin(b) * r, u: 0 }); }
          F.push(pts);
          T.fx.stroke(pts, { w: lerp(7, 4.5, Math.abs(i - 7) / 7), wait: i * 0.012, write: 0.16, hold: 1.1, dry: 1.1 });
        }
        T.feathers = F;
        for (const pts of F) T.fx.warn(rnLane(pts[0].x, pts[0].y, Math.atan2(pts[8].y - pts[0].y, pts[8].x - pts[0].x), Math.hypot(pts[8].y - pts[0].y, pts[8].x - pts[0].x), 22), 0.7, { blow: 'wingThorn' });
        T.fx.feathers({ ...T.tip(), u: 30 }, 10);
      }],
      [1.62, T => { for (const pts of T.feathers || []) T.fx.thorn(pts, { h: 30, w: 2.8, gap: 11, run: 0.18, life: 0.8 }); }],
    ],
    each(T) { rnTrace(T, 'cut', T.t > 0.7 && T.t < 0.92); },
  },
  // He stands perfectly still, blade low, like a crane in a pond. Strike him and he answers with one thrust (blue: a
  // perfect counter breaks his stance; that's stillHit). Wait, and a crane bursts up out of the floor under you after 2 s.
  still: {
    form: 2, stance: 'crane', name: 'Still Water', line: 'Perfectly still, blade low. Strike him and he answers with a thrust; wait, and a crane bursts up out of the floor under you.', dur: 3.6, breathe: 0.05,
    keys: [
      { t: 0, p: { ...RN_IDLE2 } },
      { t: 0.5, p: { ...RN_STILL } },
      { t: 2.6, p: { ...RN_STILL, head: 0.08, turn: 0.04 } },
      { t: 3.6, p: { ...RN_IDLE2 } },
    ],
    ev: [
      // the spot under the hunter is marked once he's still; it fills for 2 s, then the crane
      [0.5, T => { const q = { ...rnAimAt(T, 0.5) }; T.stillAt = q; T.fx.warn(rnCircle(q, 64), 2.0, { blow: 'stillCrane' }); T.fx.ripple(q.x, q.y, { r0: 8, r1: 64, life: 2, n: 3 }); }],
      [2.5, T => { T.fx.spirit(new RnCraneSpirit({ from: { ...T.stillAt, u: 0 }, spot: T.stillAt, rise: true, a: T.dir })); T.fx.wash(T.stillAt.x, T.stillAt.y, 34 * AU, { life: 3, grow: 9 }); }],
    ],
  },
  // Still Water, struck: one thrust straight at you (blue; a perfect counter breaks his stance)
  stillHit: {
    form: 2, stance: 'crane', name: 'Still Water: the answer', line: 'Struck while still, he answers with one thrust.', dur: 2.0, breathe: 0.05,
    keys: [
      { t: 0, p: { ...RN_STILL } },
      { t: 0.32, p: { ...RN_STILL, crouch: 3, lean: -0.04, twist: 0.3, hR: { f: 4, s: 10, u: -4 }, wy: 0.1, wp: -0.1 } },
      { t: 0.46, p: { ...RN_STILL, f: 70, crouch: 5, lean: 0.36, twist: -0.3, hR: { f: 32, s: 4, u: -2 }, hL: { f: -6, s: -16, u: -4 }, wy: 0.02, wp: -0.08, gnd: RN_GLIDE } },
      { t: 1.1, p: { ...RN_STILL, f: 70, crouch: 4.4, lean: 0.3, twist: -0.28, hR: { f: 31, s: 4, u: -2 }, wy: 0.02, wp: -0.08 } },
      { t: 2.0, p: { ...RN_IDLE2, f: 70 } },
    ],
    ev: [
      [0.01, T => T.fx.warn(rnLane(T.x, T.y, T.dir, 230, 54), 0.46, { col: 'blue', blow: 'stillThrust' })],
      [0.46, T => { const p = T.tip(); T.fx.stroke(rnLine(T.at(20), { x: p.x, y: p.y }, 6, 40), { air: true, w: 5, write: 0.04, hold: 0.2, dry: 0.4 }); T.fx.splash(p, 10, T.dir, 0.4, 0.9); }],
    ],
  },

  // ---- SERPENT ----------------------------------------------------------------------------------------------------
  // Two lightning lunges, each leaving a thin, unbroken stroke behind him like a shed skin; both stand up together
  // when the second ends.
  fang: {
    form: 2, stance: 'serpent', name: 'Fang Draw', line: 'Two lightning lunges, each leaving a thin unbroken stroke; both stand up together when the second ends.', dur: 3.2, breathe: 0.1,
    keys: [
      { t: 0, p: { ...RN_IDLE2 } },
      { t: 0.5, p: { ...RN_SERP } },
      { t: 0.62, p: { ...RN_SERP, crouch: 8, lean: 0.3 } },
      { t: 0.78, p: { ...RN_LUNGE, f: 160, s: 44 } },
      { t: 1.0, p: { ...RN_SERP, f: 166, s: 46, spin: -0.55 } },
      { t: 1.14, p: { ...RN_SERP, f: 168, s: 46, spin: -0.55, crouch: 8, lean: 0.3 } },
      { t: 1.3, p: { ...RN_LUNGE, f: 330, s: -50, spin: -0.55 } },
      { t: 2.0, p: { ...RN_SERP, f: 334, s: -52, spin: -0.55 } },
      { t: 3.2, p: { ...RN_IDLE2, f: 334, s: -52, spin: -0.55 } },
    ],
    ev: [
      [0.02, T => { const a = T.at(0), b = T.at(160 / 0.95 * 0.95, 44); T.fx.warn(rnLane(a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), Math.hypot(b.x - a.x, b.y - a.y) + 40, 52), 0.74, { blow: 'fang1' }); }],
      [0.62, T => { const R = rnTrack(T, 0.62, 0.8, 0, 0); T.fang1 = R.pts; T.fx.stroke(R.pts, { w: 4.5, times: R.times, hold: 1.4, dry: 1, press: false }); }],
      [0.95, T => { const a = T.at(166, 46), b = T.at(330, -50); T.fx.warn(rnLane(a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), Math.hypot(b.x - a.x, b.y - a.y) + 40, 52), 0.33, { blow: 'fang2' }); }],
      [1.14, T => { const R = rnTrack(T, 1.14, 1.32, 0, 0); T.fang2 = R.pts; T.fx.stroke(R.pts, { w: 4.5, times: R.times, hold: 1.0, dry: 1, press: false }); }],
      // both strokes stand up together
      [1.32, T => { for (const P of [T.fang1, T.fang2]) if (P && P.length > 1) { const a = P[0], b = P[P.length - 1]; T.fx.warn(rnLane(a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), Math.hypot(b.x - a.x, b.y - a.y), 30), 0.5, { blow: 'fangThorn' }); } }],
      [1.82, T => { for (const P of [T.fang1, T.fang2]) if (P && P.length > 1) T.fx.thorn(P, { h: 34, w: 3, gap: 11, run: 0.12, life: 0.8 }); }],
    ],
  },
  // A low cut along the floor, and a serpent slithers out of it after you in an S; then it coils round where you are
  // and tightens: a ring closing in, its one gap at the serpent's head. Get out through the head.
  coil: {
    form: 2, stance: 'serpent', name: 'The Coiling Serpent', line: 'A low cut, and a serpent slithers after you; it coils round where you are and tightens. Out through the head.', dur: 5.6, breathe: 0.1,
    keys: [
      { t: 0, p: { ...RN_IDLE2 } },
      { t: 0.5, p: { ...RN_SERP, twist: 0.5, hR: { f: 8, s: -18, u: -14 }, wy: -1.6, wp: -0.4 } },
      { t: 0.74, p: { ...RN_SERP, f: 20, twist: -0.5, crouch: 8.4, lean: 0.32, hR: { f: 20, s: 20, u: -16 }, wy: 1.4, wp: -0.36 } },
      { t: 1.4, p: { ...RN_SERP, f: 20, twist: -0.4, hR: { f: 18, s: 18, u: -14 }, wy: 1.3, wp: -0.36 } },
      { t: 2.6, p: { ...RN_SERP, f: 20, head: 0.06 } },
      { t: 5.6, p: { ...RN_IDLE2, f: 20 } },
    ],
    ev: [
      [0.6, T => { T.cut = []; }],
      [0.74, T => {
        const P = T.cut || []; if (P.length > 2) T.fx.stroke(P, { w: 6, write: 0.05, hold: 1, dry: 0.8 });
        const tip = T.tip(), from = { x: tip.x, y: tip.y };
        T.fx.wash(from.x, from.y, 24 * AU, { life: 2.6, grow: 7 });
        const CH = 1.5, COIL = 0.7, TIGHT = 0.6;
        T.coilS = T.fx.spirit(new RnSerpentSpirit({ from, dir: T.dir, k: 1.6,
          path(s, t) {
            if (t < CH) {
              // the chase: toward you, weaving
              const q = rnAimAt(T, 0.74 + t), dx = q.x - s.hx, dy = q.y - s.hy, d = Math.hypot(dx, dy) || 1, sp = 330 * Math.min(1, t / 0.3 + 0.2);
              const wav = Math.sin(t * 9) * 0.75, ax = dx / d * Math.cos(wav) - dy / d * Math.sin(wav), ay = dx / d * Math.sin(wav) + dy / d * Math.cos(wav);
              const step = Math.min(d - 40, sp * STEP); if (step <= 0) return { x: s.hx, y: s.hy, tongue: 1 };
              return { x: s.hx + ax * step, y: s.hy + ay * step, tongue: (Math.sin(t * 14) > 0.4) ? 1 : 0 };
            }
            if (!s.c) {
              // fix the spot it coils round, and where round it the head starts
              s.c = rnAimAt(T, 0.74 + t); s.a0 = Math.atan2(s.hy - s.c.y, s.hx - s.c.x); s.r0 = clamp(Math.hypot(s.hx - s.c.x, s.hy - s.c.y), 60, 170);
              const a1 = s.a0 + 0.86 * TAU;
              T.fx.warn(Shape.band(s.c.x, s.c.y, (s.a0 + a1) / 2, a1 - s.a0, 0, 175), COIL + TIGHT, { blow: 'coil' });
            }
            const k = t - CH;
            if (k < COIL) { const f = ease5(k / COIL), a = s.a0 + f * 0.86 * TAU, r = lerp(s.r0, 160, Math.min(1, f * 2)); return { x: s.c.x + Math.cos(a) * r, y: s.c.y + Math.sin(a) * r, jaw: 0, tongue: 1 }; }
            if (k < COIL + TIGHT) { const f = ease5((k - COIL) / TIGHT), a = s.a0 + 0.86 * TAU + f * 0.5, r = lerp(160, 70, f); return { x: s.c.x + Math.cos(a) * r, y: s.c.y + Math.sin(a) * r, u: lerp(4, 30, f) * AU * 0.5, jaw: f }; }
            return null;
          },
          onPop(s) { const c = s.c || { x: s.hx, y: s.hy }; T.fx.wash(c.x, c.y, 90 * AU, { life: 3.2, grow: 8, lobes: 9 }); for (const p of s.J.spine.filter((_, i) => i % 3 === 0)) rnBurst(T.fx, p, 0.7); },
        }));
      }],
    ],
    each(T) { rnTrace(T, 'cut', T.t > 0.6 && T.t < 0.74); },
  },
  // Shed Skin: he steps out of an ink copy of himself, left standing where he was. The copy (dry grey ink, so it can't
  // be mistaken for him) does his last move again a second later while he does a new one, then dries away. Here: the
  // copy does Fang Draw while he does The Wing.
  shed: {
    form: 2, stance: 'serpent', name: 'Shed Skin', line: 'He steps out of an ink copy of himself; a second later the copy does his last move again while he does a new one.', dur: 0.8, breathe: 0.1,
    keys: [
      { t: 0, p: { ...RN_IDLE2 } },
      { t: 0.3, p: { ...RN_SERP, f: -60, s: -30, crouch: 8, gnd: RN_GLIDE } },
      { t: 0.8, p: { ...RN_SERP, f: -60, s: -30 } },
    ],
    ev: [[0.02, T => rnShed(T, T.lastMove || 'fang', 1.0)]],
  },
});
// the viewer's film of Shed Skin: the copy does Fang Draw while he steps out and does The Wing
RN_ACTS.shedFilm = rnChain('shed', 'wing', 0.8, 'Shed Skin, then The Wing (the copy does Fang Draw)');
RN_ACTS.shedFilm.form = 2; RN_ACTS.shedFilm.stance = 'serpent';
RN_ACTS.shedFilm.ev[0] = [0.02, T => rnShed(T, 'fang', 1.0)];

// the copy: his own body, played in dry grey ink, its own kit of ink; it starts its move `wait` seconds later
function rnShed(T, id, wait) {
  const C = new RnBody(T.x, T.y);
  C.home = { x: T.x, y: T.y }; C.fx = new RnFx(C); C.play('rest2', T.dir); C.isCopy = true; C.alpha = 0.9;
  C.waitT = wait; C.copyId = id; C.lifeT = 0;
  (T.copies = T.copies || []).push(C);
  T.fx.wisp({ x: T.x, y: T.y, u: 40 }, 8);
}
{
  const P = RnBody.prototype, update = P.update, draw = P.draw, play = P.play;
  P.play = function (id, dir) { play.call(this, id, dir); if (!this.isCopy) this.copies = []; };
  P.update = function (dt) {
    update.call(this, dt);
    if (this.isCopy) return;
    for (const C of this.copies || []) {
      C.lifeT += dt;
      if (C.waitT > 0 && (C.waitT -= dt) <= 0) { C.play(C.copyId, C.dir); C.started = true; }
      update.call(C, dt);
      if (C.started && C.t >= (C.act.dur || 2)) C.dry = (C.dry || 0) + dt;
      C.alpha = 0.9 * (1 - clamp((C.dry || 0) / 0.8, 0, 1));
    }
    this.copies = (this.copies || []).filter(C => (C.dry || 0) < 2.4);
  };
  P.draw = function (g, o = {}) {
    if (!this.isCopy) for (const C of this.copies || []) draw.call(C, g, { ...o, tint: { color: '#a8a4a0', a: 0.75 }, cue: 'copy' });
    draw.call(this, g, o);
  };
  const dg = P.drawGround; P.drawGround = function (g) { dg.call(this, g); if (!this.isCopy) for (const C of this.copies || []) if (C.fx) C.fx.ground(g); };
}

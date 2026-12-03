'use strict';
// Rourke's body: what plays his movements and carries him about. The fight (rourke.js) decides what he does; this
// plays it. The same body is shown in the viewer in tools/rourke, where nothing it does hurts anyone.
//
// Each movement is a list of poses (keys) with one smooth curve through them, or a pose worked out every
// step (pose). Where he is comes from the movement's own f and s (forward and to his right of where it
// began, in art pixels), so what he does, what is marked and what is hit can't drift apart.
// Besides the rig's own channels, a key can set:
//   f, s, spin, z        where he is, how far he has turned, height off the floor
//   fused, charge, hatUp, look, blink    as in rk-model.js (numbers, so they ease like the rest)
//   gR, gL, mood         (beside p) what each hand holds, and his face. They stay until a later key changes them

const RK_ZERO = { f: 0, s: 0, spin: 0, z: 0, blink: 0, fused: 0, charge: 0, hatUp: 0, look: 0, aura: 0, veil: 0, dark: 0 };
// veil: 0 to 1, how far he has gone to smoke (Phantom Draw). dark: the fused gun's charge is violet, not brass
// phase 2: every move plays this much faster (the user: "all of his moves get a little bit faster")
const RK_HASTE = 1.25;

function rkFulls(A) {
  if (!A.full) { let full = { ...RK_POSE, ...RK_ZERO }; A.full = A.keys.map(k => (full = { ...full, ...k.p })); }
  return A.full;
}

// how hard each size of kick is: A, how far the muzzle flips up (radians) and tp, how soon it's highest (seconds);
// v, how hard the hand is driven back; body, how much his chest and head rock with it
const RK_KICK = { big: { A: 0.66, tp: 0.055, v: 240, body: 1 }, mid: { A: 0.34, tp: 0.032, v: 140, body: 0.6 }, small: { A: 0.17, tp: 0.02, v: 70, body: 0.3 } };
// a small spring at rest at 0, for the give in his arms when a shot kicks
const rkSpring = () => ({ f: { x: 0, v: 0 }, s: { x: 0, v: 0 }, u: { x: 0, v: 0 } });
function rkSpringStep(q, k, z, dt) { q.v += (-q.x * k - q.v * 2 * z * Math.sqrt(k)) * dt; q.x += q.v * dt; }

class RkBody {
  // o.real: in a real fight (kept inside the arena; what he leaves in the world is drawn by his own layer)
  constructor(x, y, o = {}) {
    this.rig = ROURKE.rig(x, y, 0.8);
    this.real = !!o.real; this.boss = o.boss || null; this.isShade = !!o.shade; this.alpha = 1; this.broke = {};
    Object.assign(this, { spr: {}, x, y, z: 0, ang: 0, r: 22, isBoss: true, team: 'foe', state: 'intro', type: 'rourke', home: { x, y }, vx: 0, vy: 0, dir: 0, late: 0, clock: 0, off: 0, side: 0, fit: 1 });
    this.kit = { lamp: () => (this.aura > 0.3 ? { r: 230 + this.aura * 80, col: [176, 110, 255], a: 0.26 + this.aura * 0.1 } : { r: 230, col: [255, 214, 150], a: 0.26 }) };
    // p2: he's in phase 2 (aura on, every move faster). aura: how much of it shows, 0 to 1
    this.p2 = false; this.aura = 0;
    // ghost: how far he's a ghost (High Noon): hovering, his legs gone to smoke, gliding, not walking. ghostTo: where it's going
    this.ghostK = 0; this.ghostTo = 0; this.trailT = 0;
    this.fx = new RkFx(this);
    this.look = { gR: 'gun', gL: 'gun', mood: 'grin', mask: true };
    this.play('rest', 0.8);
  }

  start(id, dir) {
    const A = RK_ACTS[id];
    // (events play in list order, so they're put in time order once: one listed late would hold up the rest)
    if (A.ev && !A.sorted) { A.ev.sort((a, b) => a[0] - b[0]); A.sorted = true; }
    Object.assign(this, { id, act: A, dir, ang: dir, t: 0, ei: 0, ki: -1, gnd: null, off: 0, side: 0, fit: 1, lanes: {}, locks: [], ring: null, duel: null, slide: null });
    // (anything else he starts ends High Noon: his shadow goes, and the night comes back)
    if (this.shade && id !== 'noon') { this.shade.dead = true; this.shade = null; }
    if (!this.isShade && id !== 'noon') this.ghostTo = 0;
    if (this.boss && !this.isShade && id !== 'noon' && typeof RkNoon !== 'undefined' && RkNoon.to > 0) RkNoon.set(0, 0.8);
    if (!this.kicks) this.kicks = {}, this.smoke = {}, this.give = { R: rkSpring(), L: rkSpring() };
    this.look = { gR: A.gR || 'gun', gL: A.gL || A.gR || 'gun', mood: A.mood || 'grin', mask: A.mask !== undefined ? A.mask : true };
    this.base = { x: this.x, y: this.y };
  }
  go(id, dir = this.dir) {
    const was = this.ang + this.late;
    this.from = this.last ? { ...this.last } : null; this.blend = this.from ? RK_ACTS[id].blend || 0.25 : 0;
    this.start(id, dir); this.late = angDiff(dir, was);
  }
  play(id, dir = this.dir) {
    const A = RK_ACTS[id], R = this.rig, back = (A.back || 0) * AU + (A.go ? 200 : 0);
    this.x = this.home.x - Math.cos(dir) * back; this.y = this.home.y - Math.sin(dir) * back;
    Object.assign(this, { from: null, blend: 0, late: 0, clock: 0, speed: 0, z: 0, last: null, spr: {}, auraBurst: undefined, kicks: null });
    this.start(id, dir); this.fx.clear();
    R.reset(this.x, this.y, dir); R.time = 0;
    for (let i = 0; i < 300; i++) { R.t = R.pose(this.strip(A.pose ? A.pose(this) : this.sample(0))); R.update(STEP); }
    R.spr = undefined; this.px = this.x; this.py = this.y; this.pz = 0;
  }
  get done() { return this.t >= (this.act.loop || this.act.dur); }

  // a point, in art pixels forward and right of where the movement began
  point(f, s) { const c = Math.cos(this.dir), n = Math.sin(this.dir), o = this.base; return { x: o.x + (f * c - s * n) * AU, y: o.y + (f * n + s * c) * AU }; }
  // what he's aiming at: whoever the fight has chosen, or (in the viewer) a spot 300 ahead of where he faces
  aimAt() { const q = this.boss && this.boss.target(); return q ? { x: q.x, y: q.y } : { x: this.home.x + Math.cos(this.dir) * 300, y: this.home.y + Math.sin(this.dir) * 300 }; }
  // a point ahead of him at angle a (from where he faces), r world units away
  around(a, r) { return { x: this.x + Math.cos(this.dir + a) * r, y: this.y + Math.sin(this.dir + a) * r }; }

  sample(t) {
    const K = this.act.keys, F = rkFulls(this.act);
    let i = 0;
    while (i < K.length - 2 && t >= K[i + 1].t) i++;
    const a = F[i], b = F[i + 1], gap = K[i + 1].t - K[i].t, q = clamp((t - K[i].t) / gap, 0, 1), z = F[i - 1], c = F[i + 2], P = {};
    for (const n in b) {
      if (n === 'k') P[n] = 4;
      else if (typeof b[n] === 'number' || (b[n] && b[n].f !== undefined)) P[n] = esCurve(z && z[n], a[n], b[n], c && c[n], z ? K[i].t - K[i - 1].t : 1, gap, c ? K[i + 2].t - K[i + 1].t : 1, q);
    }
    P.stand = (q > 0 ? b : a).stand;
    // feet held at set places (a kick): eased between two sets, or snapped to when one side has none
    P.legs = a.legs && b.legs ? a.legs.map((l, j) => l.map((v, k) => lerp(v, b.legs[j][k], smooth(q)))) : q > 0 ? b.legs : a.legs;
    P.k = 4;
    return P;
  }
  // (keys give a held foot's height off the floor; the rig wants it from his hips)
  // The moves were written for arms 22 long from shoulders 10.5 out; hands are moved out from each shoulder by
  // as much longer as this skeleton's arms are, and its own hunch is added
  strip(P) {
    const o = { ...P }, S = ROURKE.spec, ka = (S.upper + S.fore) / 22;
    for (const k in RK_ZERO) delete o[k];
    if (o.legs) o.legs = o.legs.map(([f, s, h]) => [f, s, h - (S.hip - (o.crouch || 0))]);
    // straight arms (the user's ask): each hand is pushed out along its line from the shoulder toward full reach,
    // so the elbow barely bends. A move can ask for less (straight: 0 to 1) when a hand has to come in close
    const reach = (S.upper + S.fore) * 0.96, st = this.act.straight === undefined ? 0.9 : this.act.straight;
    for (const [k, sd] of [['hR', 1], ['hL', -1]]) if (o[k]) {
      const v = { f: o[k].f * ka, s: (o[k].s - sd * 10.5) * ka, u: o[k].u * ka - (S.shU || 0) }, l = Math.hypot(v.f, v.s, v.u) || 1, want = l < reach ? lerp(l, reach, st) : l;
      o[k] = { f: v.f / l * want, s: sd * S.shW + v.s / l * want, u: v.u / l * want + (S.shU || 0) };
      // (a shot's kick: the hand driven back past where the straight arm would hold it, so the elbow gives)
      const g = this.give && this.give[k === 'hR' ? 'R' : 'L'];
      if (g) { o[k].f += g.f.x; o[k].s += g.s.x; o[k].u += g.u.x; }
    }
    if (typeof o.lean === 'number') o.lean += S.lean || 0;
    return o;
  }

  update(dt) {
    const A = this.act, R = this.rig, p2 = this.p2 || A.phase === 2;
    // in phase 2 everything runs faster, except the moment he changes, which is shown at its own pace
    // (High Noon, his last stand, keeps its own pace too)
    if (p2 && !A.change && !A.own) dt *= RK_HASTE;
    this.t += dt; this.clock += dt; this.late *= Math.exp(-9 * dt);
    let P;
    if (A.pose) {
      if (A.go) { this.speed = chase(this.speed || 0, A.go * (this.goK || 1), 5, dt); this.x += Math.cos(this.dir) * this.speed * dt; this.y += Math.sin(this.dir) * this.speed * dt; this.keepIn(); }
      P = A.pose(this);
      if (A.face) this.look.mood = A.face(this.clock);
      this.ang = this.dir; this.z = 0;
    } else P = this.keyed();
    while (A.ev && this.ei < A.ev.length && this.t >= A.ev[this.ei][0]) A.ev[this.ei++][1](this);
    // (a move that works something out every step, like a crosshair following you)
    if (A.tick) A.tick(this, dt);
    // (his shadow, in High Noon, moves in time with him)
    if (this.shade) { this.shade.step(dt); if (this.shade && this.shade.dead) this.shade = null; }
    if (R.J) this.handWas = { R: { ...R.J.aR[2] }, L: { ...R.J.aL[2] } };
    if (this.blend > 0 && this.from) {
      const q = smooth(clamp(this.t / this.blend, 0, 1));
      if (q >= 1) this.from = null;
      else for (const n in P) { const a = this.from[n], b = P[n]; if (typeof b === 'number' && typeof a === 'number' && n !== 'k') P[n] = lerp(a, b, q); else if (b && b.f !== undefined && a && a.f !== undefined) P[n] = { f: lerp(a.f, b.f, q), s: lerp(a.s, b.s, q), u: lerp(a.u, b.u, q) }; }
    }
    this.last = { ...P };
    // a ghost floats: off the floor and bobbing, his legs hanging limp under the coat, leaning into the way he glides
    this.ghostK = chase(this.ghostK, this.ghostTo, 5, dt);
    if (this.ghostK > 0.01) {
      const k = this.ghostK, gl = this.glide || { f: 0, s: 0 };
      this.z += k * (15 + Math.sin(this.clock * 2.3) * 4.5);
      if (k > 0.3 && !P.legs) P.legs = [[-3 - gl.f * 4, 5, 11 + Math.sin(this.clock * 2.3 + 1) * 2], [-7 - gl.f * 5, -4, 14 + Math.sin(this.clock * 2.3 + 2) * 2]];
      P.lean = (P.lean || 0) + clamp(gl.f, -1, 1) * 0.22 * k;
      P.tilt = (P.tilt || 0) + clamp(gl.s, -1, 1) * 0.2 * k;
      // gliding fast he leaves himself behind: afterimages, and smoke off his tail
      const v = this.slide ? Math.hypot(this.slide.x, this.slide.y) : 0;
      if (k > 0.6 && v > 90 && (this.trailT -= dt) <= 0) { this.trailT = 0.05; this.fx.afterimage(this); }
      if (k > 0.5 && Math.random() < dt * (6 + v * 0.05) && this.rig.J) { const o = this.rig.J.O; this.fx.wispAt(o.x, o.y, 14); }
    }
    this.loosen(P, dt);
    this.aimHeld(P);
    this.recoil(P, dt);
    // the aura: on for the whole of phase 2; while he changes, it follows the movement's own aura key
    // while he changes it follows the movement exactly, so it can erupt in an instant; after, it eases
    this.aura = A.change ? clamp(P.aura || 0, 0, 1) : chase(this.aura, p2 ? 1 : 0, 6, dt);
    if (this.auraBurst !== undefined) this.auraBurst += dt;
    this.m = { fused: P.fused || 0, charge: P.charge || 0, hatUp: P.hatUp || 0, look: P.look || 0, veil: P.veil || 0, dark: P.dark || 0, blink: Math.max(P.blink || 0, (this.clock % 4.1) > 3.98 ? 1 : 0) };
    if (this.gnd) P.gnd = this.gnd;
    // (a move that carries him round, like circling you in High Noon, says how fast: slide; his feet walk it)
    R.vx = A.pose ? Math.cos(this.dir) * (this.speed || 0) : this.slide ? this.slide.x : 0; R.vy = A.pose ? Math.sin(this.dir) * (this.speed || 0) : this.slide ? this.slide.y : 0;
    R.x = this.x; R.y = this.y; R.z = this.z; R.ang = this.ang + this.late; R.t = R.pose(this.strip(P));
    R.update(dt);
    this.barrelSmoke(dt);
    this.fx.step(dt);
  }

  // A shot's kick (rkFire). The muzzle flips up hard about the grip, the hand is driven back along the barrel and up
  // (the elbow gives), and the arm brings it back down over about a third of a second; the shoulder behind the gun is
  // shoved back, so his chest rocks and his head jolts. size: 'big', a full kick, for a hand's last round for now;
  // 'mid', when that hand has another round lined up soon; 'small', inside a fast string, back on its line before the
  // next round. air: fired straight up, it only drives the hand down.
  kick(side, size = 'big', air = false) {
    const J = this.rig.J;
    if (!J || !J.cF || !this.give) return;
    if (size === true) size = 'big'; else if (size === false) size = 'small';
    const K = RK_KICK[size] || RK_KICK.big, d = side === 'R' ? J.w : J.v, dot = v => d.x * v.x + d.y * v.y + d.u * v.u, f = dot(J.cF), s = dot(J.cS), u = dot(J.cU);
    // (it starts a frame after the round is out, so the flash is seen at the barrel's mouth before the barrel jumps)
    this.kicks[side] = { t: -0.017, A: air ? 0 : K.A, tp: K.tp, hit: () => {
      const g = this.give[side], S = this.spr, push = (n, x) => { if (S[n]) S[n].v += x; }, v = K.v, k = K.body;
      g.f.v -= f * v; g.s.v -= s * v; g.u.v -= u * v - (air ? 0 : v * 0.3);
      push('lean', -f * 0.9 * k); push('twist', (side === 'R' ? 1 : -1) * f * 1.1 * k); push('head', 0.8 * k); push('shrug', 1.0 * k);
    } };
    this.smoke[side] = { t: 0, n: 0, hex: false };
    return this.smoke[side];
  }
  // the muzzle's flip, laid over whatever aim it has: up hard, then eased back down
  recoil(P, dt) {
    if (!this.kicks) return;
    for (const [sd, n] of [['R', 'wp'], ['L', 'vp']]) {
      const q = this.kicks[sd];
      if (!q) continue;
      q.t += dt;
      if (q.t < 0) continue;
      if (q.hit) { q.hit(); q.hit = null; }
      const x = q.t / q.tp;
      if (x > 9) { this.kicks[sd] = null; continue; }
      P[n] = (P[n] || 0) + q.A * x * Math.exp(1 - x);
    }
    for (const sd of 'RL') { const g = this.give[sd]; for (const n of 'fsu') rkSpringStep(g[n], 240, 0.6, dt); }
  }
  // After a shot, a thin thread of smoke curls up off the barrel's mouth and trails behind it as the gun moves,
  // thinning away over most of a second
  barrelSmoke(dt) {
    if (!this.smoke || !this.rig.J) return;
    for (const sd of 'RL') {
      const s = this.smoke[sd];
      if (!s) continue;
      s.t += dt;
      if (s.t > 0.95) { this.smoke[sd] = null; continue; }
      if (s.t < 0.07 || (s.n -= dt) > 0 || this.fx.puffs.length > 360) continue;
      s.n = 0.04;
      const m = rkMuzzle(this.rig.J, sd), k = 1 - s.t / 0.95;
      this.fx.puff(m.x + rand(-1.5, 1.5), m.y + rand(-1.5, 1.5), m.u + 2, rand(-5, 5), rand(-5, 5), rand(18, 34), 1.4 + k * 1.6, 0.5 + k * 0.3);
      const p = this.fx.puffs[this.fx.puffs.length - 1]; p.thin = true; if (s.hex) p.hex = true;
    }
  }

  // A cannon held along a lane (rkAim in rourke-acts.js): its yaw and pitch, worked out in his chest's own frame
  // from the last step, so the barrel points along the ground angle whatever his body is doing. It eases in over a
  // fifth of a second, and out over a sixth once let go; a later hold on the same hand waits for the earlier one.
  aimHeld(P) {
    const J = this.rig.J;
    if (!J || !J.cF || !this.locks.length) return;
    const t = this.t;
    for (const [side, y, p] of [['R', 'wy', 'wp'], ['L', 'vy', 'vp']]) {
      // each hold, in order, laid over the one before: once a hand's round is out it whips straight on to its next
      // lane (fast if it's already been holding one, softer from rest), and only eases back once nothing is left
      let from = null;
      const mine = this.locks.filter(k => k.side === side);
      mine.forEach((k, i) => {
        const on = from === null ? k.start : Math.max(k.start, from), fast = from !== null && from > k.start;
        from = k.fired === undefined ? 1e9 : k.fired;
        const out = k.end === null || i < mine.length - 1 ? 1 : 1 - smooth(clamp((t - k.end) / 0.16, 0, 1));
        const w = smooth(clamp((t - on) / (fast ? 0.06 : 0.13), 0, 1)) * out;
        if (w <= 0) return;
        let { ang, pitch } = k;
        // (a hold on a point on the ground: from wherever the hand is now)
        if (k.at) { const h = (side === 'R' ? J.aR : J.aL)[2], dd = Math.hypot(k.at.x - h.x, k.at.y - h.y); ang = Math.atan2(k.at.y - h.y, k.at.x - h.x); pitch = -Math.atan2(h.u, dd); }
        const c = Math.cos(pitch), d = { x: Math.cos(ang) * c, y: Math.sin(ang) * c, u: Math.sin(pitch) }, dot = v => d.x * v.x + d.y * v.y + d.u * v.u;
        const wy = Math.atan2(dot(J.cS), dot(J.cF)), wp = Math.asin(clamp(dot(J.cU), -1, 1));
        P[y] = (P[y] || 0) + angDiff(P[y] || 0, wy) * w; P[p] = (P[p] || 0) + angDiff(P[p] || 0, wp) * w;
      });
    }
    this.locks = this.locks.filter(q => q.end === null || t < q.end + 0.3);
  }

  // Loose, not stiff: his body and hands are springs that run a little past each pose and swing back, so a
  // snap of the hips carries on up through his shoulders and head, and his arms keep swinging after he stops.
  // Hands are stiffer than the body, and stiffer still while he's lining up a shot (wp/vp near level).
  loosen(P, dt) {
    const S = this.spr, go = (n, x, k, z) => { const q = S[n] || (S[n] = { x, v: 0 }), c = 2 * z * Math.sqrt(k); q.v += ((x - q.x) * k - q.v * c) * dt; q.x += q.v * dt; return q.x; };
    // a heavy body: soft springs that overshoot, so every snap rolls on up through his shoulders and head
    for (const [n, k] of [['lean', 70], ['twist', 60], ['side', 55], ['tilt', 40], ['head', 45], ['turn', 50], ['shrug', 75], ['hips', 70], ['hyaw', 60], ['shift', 80], ['crouch', 110]]) if (typeof P[n] === 'number') P[n] = go(n, P[n], k, 0.3);
    // arms hang like weights: they drag behind the body's lean and twist, and swing on after it stops.
    // While he's lining up a shot (gun near level) the hand is held much firmer
    // arms are heavy: they follow the body with a short lag and settle without flapping (well damped, small drag).
    // While he's lining up a shot (gun near level) the hand is held firmer still
    const dl = S.lean ? S.lean.v : 0, dtw = S.twist ? S.twist.v : 0;
    for (const [k, sd] of [['hR', 1], ['hL', -1]]) {
      const aim = Math.abs(k === 'hR' ? P.wp : P.vp) < 0.5 && !this.act.loose, K = aim ? 520 : 170, h = P[k];
      if (!h) continue;
      const drag = aim ? 0 : 0.35, tf = h.f - dl * 6 * drag, ts = h.s + dtw * 4 * drag;
      P[k] = { f: go(k + 'f', tf, K, 0.75), s: go(k + 's', ts, K, 0.75), u: go(k + 'u', h.u, K, 0.75) };
    }
    // his jaw: hangs open to laugh or shout, and chatters while he laughs
    const L = this.look.mood, want = L === 'cackle' ? 0.25 + Math.abs(Math.sin(this.clock * 13)) * 0.25 : L === 'laugh' ? 0.55 + Math.abs(Math.sin(this.clock * 15)) * 0.35 : L === 'shout' ? 1 : L === 'wow' ? 0.6 : L === 'mad' ? 0.15 : L === 'daze' ? 0.4 : 0.2;
    P.jaw = go('jaw', want, 260, 0.45);
  }

  keyed() {
    const A = this.act, t = A.loop ? this.t % A.loop : Math.min(this.t, A.dur), K = A.keys;
    if (A.loop && this.ki >= 0 && t < K[this.ki].t) { this.ki = -1; this.look = { gR: A.gR || 'gun', gL: A.gL || A.gR || 'gun', mood: A.mood || 'grin', mask: A.mask !== undefined ? A.mask : true }; }
    while (this.ki + 1 < K.length && t >= K[this.ki + 1].t) {
      const k = K[++this.ki];
      for (const n of ['gR', 'gL', 'mood']) if (k[n]) this.look[n] = k[n];
      if (k.mask !== undefined) this.look.mask = k.mask;
      if (k.gnd) this.gnd = k.gnd;
      if (k.off) this.gnd = null;
    }
    const P = this.sample(t);
    if (A.breathe) rkBreathe(P, this.clock, A.breathe);
    // (a move that comes in at you, like the gun kata, covers only as much ground as there is: fit, set as it starts)
    if (A.fit && this.fit !== 1) { P.f *= this.fit; if (P.stand) P.stand = P.stand.map(([f, s]) => [f * this.fit, s]); }
    this.off = P.f; this.side = P.s;
    const at = this.point(this.off, this.side);
    this.x = at.x; this.y = at.y;
    this.keepIn();
    this.ang = this.dir + P.spin; this.z = P.z * AU;
    return P;
  }

  // (in a real fight, past the wall a movement's start moves in, so he goes on from where he's stopped)
  keepIn() {
    if (!this.real) return;
    const e = { x: this.x, y: this.y, r: 34 };
    if (!pitClamp(e, 8)) return;
    if (this.base) { this.base.x += e.x - this.x; this.base.y += e.y - this.y; }
    this.x = e.x; this.y = e.y;
  }

  drawGround(g) { this.fx.ground(g); }
  draw(g, o = {}) {
    const li = this.lit || {}, L = this.look, m = this.m || {};
    this.fx.behind(g);
    pixMon(g, o.J || this.rig.J, 'A', ROURKE, {
      rig: this.rig, yaw: this.ang + this.late, ...li, ...o,
      ghost: this.ghostK > 0.02 ? { k: this.ghostK, col: this.isShade ? '#6a2cc8' : '#8c56e8' } : null,
      m: { ...L, ...m, broke: this.broke }, alpha: (o.alpha === undefined ? 1 : o.alpha) * this.alpha * (1 - smooth(clamp(m.veil || 0, 0, 1))),
      cue: [this.id, L.gR, L.gL, L.mood, L.mask, m.blink, m.fused >= 1, Math.round(m.charge * 6), Math.round(m.hatUp * 8), Math.round(m.look * 2), m.dark > 0.5 ? 1 : 0, this.broke.hat ? 1 : 0, this.broke.gunR ? 1 : 0, this.broke.gunL ? 1 : 0, Math.round(this.ghostK * 8), o.cue || ''].join(), fast: true,
    });
    this.fx.front(g);
  }
}

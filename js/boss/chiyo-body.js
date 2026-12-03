'use strict';
// Chiyo's body: what plays her movements, carries her about, and keeps the petals round her.
//
// The viewer uses play(), which starts a movement from nothing. In a fight, go() starts one from whatever
// pose she is in. Either way, where she is comes from the movement's own f and s (forward and to her right
// of where it began, in art pixels), so what she does, what is marked and what hits can't drift apart.
//   fit     stretches how far forward a movement takes her
//   tracks  curves across the floor for her to follow instead: [{ pts, a, b }], from time a to time b
//   extra   seconds for which the movement waits where it is (a fumbled sheathe, or a breeze under a petal)

const CH_ZERO = { f: 0, s: 0, spin: 0, z: 0, blink: 0, blade: 1, ink: 0 };

// Each key's whole pose: what it sets, and everything the ones before it did.
function chFulls(A) {
  if (!A.full) { let full = { ...CH_POSE, ...CH_ZERO }; A.full = A.keys.map(k => (full = { ...full, ...k.p })); }
  return A.full;
}
// Where a point is along a curve on the floor, and which way the curve is going there. q: 0 to 1
function chOnTrack(P, q) {
  if (!P.len) { P.len = [0]; for (let i = 1; i < P.length; i++) P.len.push(P.len[i - 1] + dist(P[i - 1], P[i])); }
  const L = P.len, d = clamp(q, 0, 1) * L[L.length - 1];
  let i = 1;
  while (i < L.length - 1 && L[i] < d) i++;
  const k = (d - L[i - 1]) / Math.max(0.01, L[i] - L[i - 1]), p = V.lerp({ ...P[i - 1], u: 0 }, { ...P[i], u: 0 }, k);
  return { x: p.x, y: p.y, a: angTo(P[i - 1], P[i]) };
}

class ChBody {
  constructor(x, y) {
    this.rig = CHIYO.rig(x, y, 0.8);
    Object.assign(this, { x, y, z: 0, ang: 0, r: 24, isBoss: true, team: 'foe', state: 'intro', type: 'chiyo', home: { x, y }, petals: [], vx: 0, vy: 0, dir: 0, pace: 0, walk: 0, late: 0, clock: 0, off: 0, side: 0, fit: 1, extra: 0, crim: 0, crimTo: 0, crimR: 0, crimGo: 0, inkNow: 0, air: 1, hushed: 0, hushTo: 0, gale: 0 });
    this.look = { bare: 0, tied: false, loose: false }; this.broke = {}; this.blade = 1;
    this.kit = { lamp: () => this.lamp() };
    this.fx = new ChFx(this);
    this.play('rest', 0.8);
  }
  lamp() { return { r: 250 + this.inkNow * 90, col: this.crim > 0.5 ? [255, 96, 120] : [255, 176, 200], a: 0.3 + this.inkNow * 0.12 }; }

  start(id, dir) {
    const A = CH_ACTS[id];
    Object.assign(this, { id, act: A, dir, ang: dir, t: 0, ei: 0, ki: -1, gnd: null, off: 0, side: 0, fit: 1, extra: 0, tracks: null, on: -1, blinkTo: 0, wobble: 0, face: null });
    if (A.sword) { this.sword = A.sword; this.blade = 1; }
    this.mood = A.mood || (A.keys && A.keys[0].mood) || this.mood || 'calm';
    this.base = { x: this.x, y: this.y };
  }
  // From wherever she is, in whatever pose she's in.
  go(id, dir = this.dir) {
    const was = this.ang + this.late;
    this.from = this.last ? { ...this.last } : null; this.blend = this.from ? CH_ACTS[id].blend || 0.3 : 0;
    this.start(id, dir);
    this.late = angDiff(dir, was);
  }
  // From nothing, for the viewer.
  play(id, dir = this.dir) {
    const A = CH_ACTS[id], R = this.rig, two = A.phase === 2 || A.phase === 3, back = (A.back || 0) * AU + (A.go ? 230 : 0);
    this.x = this.home.x - Math.cos(dir) * back; this.y = this.home.y - Math.sin(dir) * back;
    this.sword = 'home'; this.from = null; this.blend = 0; this.late = 0; this.clock = 0; this.speed = 0; this.z = 0; this.blink = 0; this.one = null; this.petals = []; this.drift = 0; this.last = null; this.walk = 0; this.mood = 'calm';
    if (!this.real) { this.look = A.look ? { ...A.look } : { bare: two ? 1 : 0, tied: two, loose: two }; this.crim = this.crimTo = two ? 1 : 0; this.inkNow = 0; this.broke = {}; }
    this.start(id, dir); this.fx.clear();
    if (A.demo) A.demo(this);
    R.reset(this.x, this.y, dir); R.time = 0;
    for (let i = 0; i < 360; i++) { R.t = R.pose(A.pose ? A.pose(this) : this.sample(0)); R.update(STEP); }
    R.spr = undefined; this.px = this.x; this.py = this.y; this.pz = 0;
  }
  get done() { return this.t >= (this.act.loop || this.act.dur); }

  // ---- where things are

  // a point, in art pixels forward and right of where the movement began
  point(f, s) { const c = Math.cos(this.dir), n = Math.sin(this.dir), o = this.base; return { x: o.x + (f * c - s * n) * AU, y: o.y + (f * n + s * c) * AU }; }
  far(raw) { return raw > 0 ? raw * this.fit : raw; }
  // where she will be once she has gone raw, and a point from there
  ahead(raw, f = raw, s = 0) { return this.point(this.far(raw) + f - raw, s); }
  // Turns the whole movement to face another way, round where she is now.
  aim(dir) {
    const d = angDiff(this.dir, dir);
    if (!d) return;
    this.dir += d; this.ang += d; this.late -= d * 0.3;
    const c = Math.cos(this.dir), n = Math.sin(this.dir);
    this.base = { x: this.x - (this.off * c - this.side * n) * AU, y: this.y - (this.off * n + this.side * c) * AU };
  }
  get hand() { return this.rig.J.aR[2]; }
  // how far along her blade, from the hilt (art pixels)
  onBlade(k) { const h = this.hand, w = this.rig.J.w; return { x: h.x + w.x * k * AU, y: h.y + w.y * k * AU, u: h.u + w.u * k * AU }; }

  // her pose at one moment: a smooth curve through the keys either side of it
  sample(t) {
    const K = this.act.keys, F = chFulls(this.act);
    let i = 0;
    while (i < K.length - 2 && t >= K[i + 1].t) i++;
    const a = F[i], b = F[i + 1], gap = K[i + 1].t - K[i].t, q = clamp((t - K[i].t) / gap, 0, 1), z = F[i - 1], c = F[i + 2], P = {};
    for (const n in b) {
      if (n === 'k') P[n] = 4;
      else if (typeof b[n] === 'number' || (b[n] && b[n].f !== undefined)) P[n] = esCurve(z && z[n], a[n], b[n], c && c[n], z ? K[i].t - K[i - 1].t : 1, gap, c ? K[i + 2].t - K[i + 1].t : 1, q);
    }
    // feet set off as soon as she begins to move to the next pose
    P.stand = (q > 0 ? b : a).stand;
    P.k = 4;
    return P;
  }

  update(dt) {
    const A = this.act, R = this.rig;
    if (this.extra > 0) this.extra -= dt; else this.t += dt;
    this.clock += dt; this.late *= Math.exp(-(this.riding ? 26 : 9) * dt);
    const wasX = this.x, wasY = this.y;
    let P;
    if (A.pose) {
      if (A.go) {
        this.speed = chase(this.speed || 0, A.go, 5, dt);
        this.x += Math.cos(this.dir) * this.speed * dt; this.y += Math.sin(this.dir) * this.speed * dt;
      }
      P = A.pose(this); if (A.face) this.mood = A.face(this.clock);
      this.z = chase(this.z, 0, 9, dt); this.blinkTo = 0; this.inkTo = this.roamInk || 0;
      if (this.sword !== 'pull') this.blade = chase(this.blade, 1, 5, dt);
    } else P = this.keyed(dt);
    while (A.ev && this.ei < A.ev.length && this.t >= A.ev[this.ei][0]) A.ev[this.ei++][1](this);
    if (this.blend > 0 && this.from) {
      const q = smooth(clamp((A.pose ? this.t : this.t + this.held) / this.blend, 0, 1));
      if (q >= 1) this.from = null;
      else for (const n in P) { const a = this.from[n], b = P[n]; if (typeof b === 'number' && typeof a === 'number' && n !== 'k') P[n] = lerp(a, b, q); else if (b && b.f !== undefined && a && a.f !== undefined) P[n] = { f: lerp(a.f, b.f, q), s: lerp(a.s, b.s, q), u: lerp(a.u, b.u, q) }; }
    }
    this.last = { ...P };
    if (this.gnd) P.gnd = this.gnd;
    this.inkNow = chase(this.inkNow, this.inkTo || 0, 5, dt); this.crim = chase(this.crim, this.crimTo, 2.4, dt);
    this.hushed = chase(this.hushed, this.hushTo, this.hushTo ? 6 : 12, dt); this.crimR = Math.min(this.crimGo, this.crimR + 620 * dt);
    if (this.look.slip !== undefined) this.look.bare = chase(this.look.bare, this.look.slip, 9, dt);
    this.blink = Math.max(this.blinkTo || 0, (this.clock % 3.7) > 3.56 ? 1 : 0);
    this.gleam = A.gleam ? clamp((this.t - A.gleam[0]) / (A.gleam[1] - A.gleam[0]), 0, 1) % 1 : 0;
    const vx = (this.x - wasX) / dt, vy = (this.y - wasY) / dt;
    const flowing = A.stream && (Array.isArray(A.stream[0]) ? A.stream : [A.stream]).some(([a, b]) => this.t > a && this.t < b);
    if (flowing || (A.pose && this.pace > 210)) for (let i = 0; i < 2; i++) if (Math.random() < (flowing ? 0.6 : 0.22)) this.petal(this.x + rand(-22, 22), this.y + rand(-14, 14), rand(6, 130), vx * rand(0.05, 0.3), vy * rand(0.05, 0.3), rand(-20, 60));
    if (A.pose) { const s = this.real; R.vx = s ? this.vx : Math.cos(this.dir) * this.speed; R.vy = s ? this.vy : Math.sin(this.dir) * this.speed; } else { R.vx = 0; R.vy = 0; R.fly = { vx, vy }; }
    R.x = this.x; R.y = this.y; R.z = this.z; R.ang = this.ang + this.late; R.t = R.pose(P);
    R.update(dt);
    this.world(dt);
    this.fx.step(dt);
  }

  keyed(dt) {
    const A = this.act, t = A.loop ? this.t % A.loop : Math.min(this.t, A.dur), K = A.keys;
    this.held = this.extra > 0 ? 0.3 : 0;
    if (A.loop && this.ki >= 0 && t < K[this.ki].t) this.ki = -1;
    while (this.ki + 1 < K.length && t >= K[this.ki + 1].t) {
      const k = K[++this.ki];
      if (k.sword) this.sword = k.sword;
      if (k.mood) this.mood = k.mood;
      if (k.gnd) this.gnd = k.gnd;
      if (k.off) this.gnd = null;
      if (k.look) Object.assign(this.look, k.look);
    }
    const P = this.sample(t);
    if (A.breathe) chBreathe(P, this.clock, A.breathe);
    if (this.wobble > 0) { const n = Math.floor(this.clock * 16), j = i => (hash2(n, i) - 0.5) * 2 * this.wobble; P.hR = { f: P.hR.f + j(1), s: P.hR.s + j(2) * 1.6, u: P.hR.u + j(3) }; P.hL = { f: P.hL.f + j(4), s: P.hL.s, u: P.hL.u + j(5) }; P.tilt += j(6) * 0.03; }
    this.off = this.far(P.f); this.side = P.s;
    // along a curve, if it's following one
    const T = this.tracks;
    this.riding = !!T && T.some(k => t > k.a && t < k.b + 0.1);
    if (T) {
      for (let i = 0; i < T.length; i++) {
        if (t < T[i].a || (i < T.length - 1 && t >= T[i + 1].a)) continue;
        const q = clamp((t - T[i].a) / (T[i].b - T[i].a), 0, 1), p = chOnTrack(T[i].pts, lerp(q, smooth(q), T[i].even ? 0.15 : 0.6));
        if (q < 1 || this.on !== i + 0.5) {
          const turn = T[i].steady ? 0 : angDiff(this.dir, p.a);
          this.dir += turn; this.late -= turn;
          this.base = { x: p.x, y: p.y };
          if (q >= 1) this.on = i + 0.5;
        }
        // between two curves, she turns to face the start of the next as she winds up for it
        const N = T[i + 1], left = N ? N.a - 0.1 - t : 0;
        if (N && !N.steady && t > T[i].b + 0.08 && left > 0) this.dir += angDiff(this.dir, chOnTrack(N.pts, 0).a) * Math.min(1, dt / left);
      }
      this.off = this.side = 0;
    }
    const at = this.point(this.off, this.side);
    if (this.real && !A.free) { const q = { ...at, r: 30 }; if (pitClamp(q)) { at.x = q.x; at.y = q.y; } }
    this.x = at.x; this.y = at.y;
    this.ang = this.dir + P.spin; this.z = P.z * AU; this.blinkTo = P.blink; this.inkTo = P.ink; if (A.blade) this.blade = P.blade;
    // planted: places to stand are from where she began. Her feet only know where she is now
    if (A.planted && P.stand) { const raw = A.planted === true ? 30 : A.planted, more = (this.fit - 1) * raw; P.stand = P.stand.map(q => [q[0] + more * smooth(clamp(q[0] / raw, 0, 1)) - this.off, q[1] - P.s]); }
    for (const k in CH_ZERO) delete P[k];
    return P;
  }

  // ---- petals

  petal(x, y, z, vx, vy, vz, o = {}) { if (this.petals.length < 420) this.petals.push({ x, y, z, vx, vy, vz, t: rand(2), seed: rand(99), tone: Math.floor(rand(3)), red: Math.random() < this.crim, ...o }); }
  // a ring of them, thrown out from round her
  burst(n, r, v, f = 0) { const c = Math.cos(this.dir) * f * AU, s = Math.sin(this.dir) * f * AU; for (let i = 0; i < n; i++) { const a = rand(TAU), k = rand(0.4, 1); this.petal(this.x + c + Math.cos(a) * r * k, this.y + s + Math.sin(a) * r * k * 0.7, rand(4, 110), Math.cos(a) * v * k - Math.sin(a) * v * 0.6, Math.sin(a) * v * k + Math.cos(a) * v * 0.6, rand(10, 130)); } }
  // a few, shaken out of her left sleeve
  puff(n, v = 60) { const p = this.rig.J.cuffL; for (let i = 0; i < n; i++) this.petal(p.x + rand(-5, 5), p.y + rand(-5, 5), p.u + rand(-6, 6), rand(-1, 1) * v, rand(-1, 1) * v * 0.7, rand(-0.2, 1) * v); }
  // her hair comes loose all at once
  fling(n) { const h = this.rig.J.head; for (let i = 0; i < n; i++) this.petal(h.x + rand(-14, 14), h.y + rand(-10, 10), h.u + rand(-10, 16), rand(-140, 140), rand(-90, 90), rand(20, 190)); for (const k in this.rig.hang) if (k[0] === 'h') for (const c of this.rig.hang[k].n || []) c.forEach((p, i) => { p.pu -= i * 1.1; p.px -= rand(-1, 1) * i * 0.7; }); }
  get cols() { return this.crim > 0.5 ? CH_RED : CH_PINK; }
  // o: changes to the arc of a cut. Angles are from the way she faces, and it sweeps from a0 to a1
  slash(o = {}) {
    FX.slash({ x: this.x, y: this.y, ang: this.dir, z: 74, cols: this.cols, big: true, life: 0.24, sweep: 0.08, w: 27, r: 152, a0: 1.5, a1: -1.95, tilt: 0.1, ...o });
    Cam.shake(o.shake || 5, 0.16);
  }

  world(dt) {
    // the same wind that moves her hair
    // petals she has let go of for good, or one she's holding
    if (this.oneKept && this.one) { const [, e, h] = this.rig.J.aR, l = Math.hypot(h.x - e.x, h.y - e.y) || 1; Object.assign(this.one, { x: h.x + (h.x - e.x) / l * 3 * AU, y: h.y + (h.y - e.y) / l * 3 * AU + 2, z: h.u + 3 * AU, t: 0 }); }
    if (this.gale > 0) { for (const b of this.petals) { if (b.down) { b.down = 0; b.z = 2; } const a = angTo(this, b), k = rand(200, 620) * this.gale; b.vx = Math.cos(a) * k; b.vy = Math.sin(a) * k * 0.8; b.vz = rand(20, 220); if (this.crimTo !== undefined) b.red = Math.random() < this.crimTo; } this.gale = 0; }
    const J = this.rig.J, wx = this.real ? 0.8 : J.bS.x * 0.8 - J.bF.x * 0.6, wy = this.real ? 0.3 : J.bS.y * 0.8 - J.bF.y * 0.6, hush = this.hushed || 0;
    // a few are always drifting down round her
    this.drift -= dt;
    if (this.drift < 0 && this.air > 0.02 && hush < 0.5) { this.drift = rand(0.12, 0.3) / this.air; this.petal(this.x + rand(-420, 420), this.y + rand(-240, 240), rand(170, 320), wx * rand(14, 40), wy * rand(10, 26), -20); }
    for (const b of this.petals) {
      if (this.crimGo && !b.red && dist(b, this) < this.crimR) b.red = true;
      if (hush > 0.95 && !b.down) continue;
      b.t += dt;
      if (b.down) continue;
      const d = Math.exp(-(2.1 + hush * 12) * dt);
      b.vx = b.vx * d + (wx * 46 + Math.sin(b.t * 2.3 + b.seed) * 58) * dt; b.vy = b.vy * d + (wy * 28 + Math.cos(b.t * 1.7 + b.seed) * 24) * dt;
      b.vz = Math.max(b.vz * d - 92 * dt, -44);
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.z < 1) { b.z = 0; b.down = b.t; }
    }
    this.petals = this.petals.filter(b => !b.down || b.t - b.down < 5);
    // the one she catches: it comes down to her hand, rests there, then slips off
    const C = this.act.petal;
    if (C) {
      const t = this.t % this.act.loop, [, e, h] = J.aR, l = Math.hypot(h.x - e.x, h.y - e.y) || 1;
      const at = { x: h.x + (h.x - e.x) / l * 3 * AU, y: h.y + (h.y - e.y) / l * 3 * AU + 2, z: h.u + 3 * AU };
      if (t > C[0] && t < C[1]) { const k = (t - C[0]) / (C[1] - C[0]), o = 1 - k; this.one = { x: at.x + Math.sin(k * 9) * 26 * o - 40 * o, y: at.y - 8 * o, z: at.z + 150 * o * o + 14 * o, t }; } else if (t >= C[1] && t < C[2]) this.one = { ...at, t: 0 }; else if (!this.oneKept) { if (this.one && t >= C[2] && t < C[2] + 0.1) this.petal(this.one.x, this.one.y, this.one.z, 46, 14, 12, { tone: 2 }); this.one = null; }
    }
  }

  drawPetal(L, b, x, y, big) {
    const set = (ChBody.tones = ChBody.tones || [[['#fff3f1', '#f3a9bd'], ['#ffd5de', '#e889a6'], ['#f7b2c5', '#c95f88']], [['#ff8a94', '#c42848'], ['#e8405c', '#8c1634'], ['#b81e40', '#5c0c26']]].map(s => s.map(a => a.map(c => PK(chDim(c, 0.8))))));
    const C = set[b.red ? 1 : 0][b.tone || 0], k = b.down ? Math.floor(b.seed) % 2 : Math.floor(b.t * 7 + b.seed) % 4;
    if (big) { const n = k % 2; L.row(x, y - n, 3, C[0]); L.row(x + n, y + 1 - n, 3 - n, C[0]); L.row(x + 1, y + 2 - n, 1, C[1]); } else if (k === 0) { L.row(x, y, 2, C[0]); L.row(x + 1, y + 1, 1, C[1]); } else if (k === 1) { L.row(x, y, 3, C[0]); L.row(x + 1, y + 1, 1, C[1]); } else if (k === 2) { L.row(x, y, 1, C[0]); L.row(x, y + 1, 1, C[1]); } else { L.row(x, y, 2, C[1]); L.row(x, y + 1, 1, C[0]); }
  }
  drawPetals(g, which) {
    const L = PixLayer.begin(g);
    for (const b of this.petals) {
      if (which === 'floor' ? !b.down : b.down || (Depth.on ? which !== 'front' || !Depth.here(b.y) : (b.y > this.y) !== (which === 'front'))) continue;
      if (b.down && b.t - b.down > 4 && Math.floor(b.t * 12) % 2) continue;
      this.drawPetal(L, b, Math.round(scrX(b.x, b.y) * ART_S), Math.round(scrY(b.x, b.y, b.z) * ART_S));
    }
    if (which === 'front' && this.one && Depth.here(this.one.y)) this.drawPetal(L, { t: this.one.t * 0.7, seed: 0, tone: 0, red: this.one.red }, Math.round(scrX(this.one.x, this.one.y) * ART_S) - 1, Math.round(scrY(this.one.x, this.one.y, this.one.z) * ART_S), true);
    L.end();
  }

  drawGround(g) { this.fx.ground(g); this.drawPetals(g, 'floor'); }
  // Her petals in the air, the trails of her dashes and her cuts reach out over the arena: in the game each is drawn
  // at its own depth among the bodies (Depth.here; jobs.js depthSlices), not in front of or behind her as a whole.
  depths(add) {
    for (const b of this.petals) if (!b.down) add(b.y);
    if (this.one) add(this.one.y);
    const F = this.fx;
    for (const q of F.trails) for (const p of q.pts) add(p.y);
    for (const q of F.marks) { if (q.k === 'whirl') add(q.y - q.r, q.y + q.r); else { const e = q.y + Math.sin(q.a) * q.len; add(Math.min(q.y, e), Math.max(q.y, e)); } }
    if (F.one) add(F.one.Y === undefined ? F.one.y : F.one.Y);
  }
  spread(g) { this.drawPetals(g, 'front'); this.fx.front(g); }
  // o: { J, tint, jolt, alpha }, all from the fight
  draw(g, o = {}) {
    const li = this.lit || {}, w = this.look;
    this.fx.behind(g);
    this.drawPetals(g, 'behind');
    if (o.alpha === undefined || o.alpha > 0) {
      const bare = Math.round(w.bare * 6) / 6, ink = Math.round(this.inkNow * 8) / 8, blade = Math.round(this.blade * 24) / 24;
      // fast: her cloth moves all the time, so she's drawn 30 times a second
      pixMon(g, o.J || this.rig.J, 'A', CHIYO, {
        rig: this.rig, yaw: this.ang + this.late, ...li, light: li.light && { ...li.light, shade: CH_LOOK.shade + li.light.shade * 0.3 }, ...o,
        m: { sword: this.sword, blink: this.blink, gleam: this.gleam, mood: this.mood, blade, bare, tied: w.tied, loose: w.loose, ink, broke: this.broke },
        cue: [this.id, this.sword, this.blink > 0.5, this.mood, blade, bare, w.tied, w.loose, ink, this.broke.branch, this.broke.sleeve, this.broke.guard, CH_LOOK.face, CH_LOOK.mood].join(), fast: true,
      });
    }
    this.drawPetals(g, 'front');
    this.fx.front(g);
  }
}

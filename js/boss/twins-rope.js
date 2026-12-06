'use strict';
// Hale and Hollow's moves as scenes (a concept, tools/ only). A scene moves both brothers over the yard by keys, runs
// the long rope between them and the hunter, and draws each warning as the game would: the exact shape that hits,
// filling with the wind-up. Positions are ground units from the middle of the yard (x to the east, y to the south,
// toward the viewer); a body's face is the way it looks (0 east, PI/2 south).
//
// A scene: { name, line, act ('I' or 'II'), dur, cam: [x, y], zoom, block, rings: [angles],
//   hale: { keys, ev }, hollow: { keys, ev },           keys as in twins-body.js, plus x, y, face, z (art pixels up)
//   hunter: [{ t, at: [x, y] } | { t, run: [x, y] } | { t, dash: [x, y] } | { t, drag: [x, y], dur } | { t, face: [x, y] }
//     | { t, carry: (S, t) => ({ x, y, z, hurt, pose, roll }) or null }],   carry: held or thrown, in world places, until it gives null
//     (pose: a body pose drawn while held, from the game's PP, or a pose object; roll: his body turned over that far, as when
//     knocked down)
//   marks: [{ t0, t1, s: shape (or S => shape), col, style, full }],   col: 'red', 'blue' or 'grab'; style 'next' is faint;
//     full: shown filled the whole time (a danger that lasts, after its own wind-up was shown by an earlier mark)
//   ev: [[t, S => ...]] for the scene itself (the rope, dust, cracks) }

const TW_COL = { red: '255,50,40', blue: '90,170,255', grab: '190,24,48' };
const TW_ROPE = { dark: ['#140e0a', '#2a1d14', '#433022'], lit: ['#7c766c', '#c9c1b2', '#e9e2d4'] };
const TW_YARD_R = 640;

// ---------------------------------------------------------------- where a scene is played
// In the films a scene sits about the yard's middle, as it was filmed. In the game it is placed and turned to fit the
// fight (twins.js): S.mid is where the scene's middle is in the world, and S.rot how far it is turned. Every point a
// scene names from its middle goes through twXY, every way it names goes through twAn, and twBack goes the other way.
const twRot = S => (S && S.rot) || 0;
function twXY(S, x, y) {
  const r = twRot(S);
  if (!r) return [S.mid.x + x, S.mid.y + y];
  const c = Math.cos(r), n = Math.sin(r);
  return [S.mid.x + x * c - y * n, S.mid.y + x * n + y * c];
}
// the same as an object (keys: the names it goes in, x and y unless said)
function twO(S, x, y, kx = 'x', ky = 'y') { const [a, b] = twXY(S, x, y); return { [kx]: a, [ky]: b }; }
const twAn = (S, a) => (a === null || a === undefined ? a : a + twRot(S));
// a world point, back in the scene's own terms
function twBack(S, wx, wy) {
  const dx = wx - S.mid.x, dy = wy - S.mid.y, r = twRot(S);
  if (!r) return [dx, dy];
  const c = Math.cos(r), n = Math.sin(r);
  return [dx * c + dy * n, -dx * n + dy * c];
}
function twBk(S, wx, wy) { const [x, y] = twBack(S, wx, wy); return { x, y }; }
// how far a world point is from a point of the scene
function twDist(S, wx, wy, x, y) { const [a, b] = twXY(S, x, y); return Math.hypot(wx - a, wy - b); }
// a point down a lane that starts at the scene's (x, y) and runs along its angle a: as far along as the world point h is
// (or dflt, without one). Gives [x, y, how far along]
function twAlong(S, x, y, a, h, dflt) {
  const [ox, oy] = twXY(S, x, y), A = twAn(S, a), c = Math.cos(A), n = Math.sin(A), d = h ? (h.x - ox) * c + (h.y - oy) * n : dflt;
  return [ox + c * d, oy + n * d, d];
}
// a step the scene names (dx, dy), turned into the world's
function twStep(S, dx, dy) { const r = twRot(S), c = Math.cos(r), n = Math.sin(r); return [dx * c - dy * n, dx * n + dy * c]; }
// The scenes' own blows on the hunter (the films show him caught every time). In the game only a catch that really
// landed lets them through; everything else hits through the warnings (twins.js).
// a scene's own effect on the hunter is skipped in the game when its move missed him
const twMissed = () => { const S = TwScene.S; return !!(S && S.game && !S.caught); };
function twPHit(p, ...a) { const S = TwScene.S; return S && S.game && !(S.caught && S.scriptHits) ? null : p.takeHit(...a); }

// ---------------------------------------------------------------- the long rope

// A tarred rope in the world: a chain of points with weight. Its ends follow whatever holds them (a hand, a ring, the
// hook in flight, a wall); through a ring it slides, pinned where the ring is. lit: how far the bone white has run
// from the holder's end (0 to 1).
class TwRope {
  constructor() { this.N = 30; this.on = false; this.lit = 0; this.litGo = 0; }
  // A: the holder's end (a function giving a world point), B: the hook end; via: a ring it runs through, or none.
  // slack: how much longer than the straight line it is (0.05 nearly tight); len: a fixed length instead
  set(o) {
    const first = !this.on;
    Object.assign(this, { via: null, slack: 0.12, len: 0, hook: true, noose: null, script: null, init: null, ...o });
    this.on = true;
    if (first || o.fresh) {
      this.cur = 0; this.age = 0;
      const a = this.A(), b = this.B();
      this.P = Array.from({ length: this.N }, (_, i) => { const k = i / (this.N - 1), q = this.init ? this.init(k, a, b) : { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), u: lerp(a.u, b.u, k) }; return { x: q.x, y: q.y, u: q.u, px: 0, py: 0, pu: 0 }; });
      for (const p of this.P) { p.px = p.x; p.py = p.y; p.pu = p.u; }
    }
  }
  off() { this.on = false; this.lit = 0; this.litGo = 0; }
  length() {
    if (this.len) return this.len;
    const a = this.A(), b = this.B(), v = this.via && this.via();
    const d = v ? Math.hypot(v.x - a.x, v.y - a.y, v.u - a.u) + Math.hypot(b.x - v.x, b.y - v.y, b.u - v.u) : Math.hypot(b.x - a.x, b.y - a.y, b.u - a.u);
    return Math.max(30, d * (1 + this.slack));
  }
  step(dt) {
    if (!this.on) return;
    this.lit = chase(this.lit, this.litGo, this.litGo > this.lit ? 3.4 : 2, dt);
    // (a rope turned by two men in great loops is laid where its shape says, not left to fall)
    if (this.script) { this.P.forEach((p, i) => { const q = this.script(i / (this.N - 1)); p.x = p.px = q.x; p.y = p.py = q.y; p.u = p.pu = Math.max(0.8, q.u); }); return; }
    const P = this.P, N = this.N, a = this.A(), b = this.B(), v = this.via && this.via(), L = this.length();
    // the length wanted now, eased so a rope paid out or hauled in does it over a moment
    this.cur = this.cur ? chase(this.cur, L, 14, dt) : L;
    // (just laid, it settles quickly: no whip from the moment it was put down)
    this.age = (this.age || 0) + dt;
    const seg = this.cur / (N - 1), damp = Math.exp(-(this.age < 0.5 ? 16 : 2.4) * dt);
    for (let i = 1; i < N - 1; i++) {
      const p = P[i], vx = (p.x - p.px) * damp, vy = (p.y - p.py) * damp, vu = (p.u - p.pu) * damp;
      p.px = p.x; p.py = p.y; p.pu = p.u;
      p.x += vx; p.y += vy; p.u += vu - 900 * dt * dt;
    }
    let vi = -1;
    if (v) {
      const da = Math.hypot(v.x - a.x, v.y - a.y), db = Math.hypot(b.x - v.x, b.y - v.y);
      vi = clamp(Math.round(da / (da + db || 1) * (N - 1)), 1, N - 2);
    }
    const pin = (i, q) => { const p = P[i]; p.x = q.x; p.y = q.y; p.u = q.u; };
    for (let it = 0; it < 40; it++) {
      pin(0, a); pin(N - 1, b); if (vi > 0) pin(vi, v);
      for (let i = 1; i < N; i++) {
        const p = P[i - 1], q = P[i], dx = q.x - p.x, dy = q.y - p.y, du = q.u - p.u, d = Math.hypot(dx, dy, du) || 1e-6;
        if (d <= seg) continue;
        const m = (d - seg) / d, kp = i - 1 === 0 || i - 1 === vi ? 0 : 0.5, kq = i === N - 1 || i === vi ? 0 : 0.5, s = kp + kq || 1;
        p.x += dx * m * kp / s; p.y += dy * m * kp / s; p.u += du * m * kp / s;
        q.x -= dx * m * kq / s; q.y -= dy * m * kq / s; q.u -= du * m * kq / s;
      }
      for (const p of P) if (p.u < 0.8) { p.u = 0.8; p.px = p.x - (p.x - p.px) * 0.4; p.py = p.y - (p.y - p.py) * 0.4; }
    }
    pin(0, a); pin(N - 1, b); if (vi > 0) pin(vi, v);
  }
  // 2 pixels thick, in two tones so the twist shows; lit from the holder's end. low: only the parts lying on the
  // stones (drawn under the bodies), else only the parts off them
  draw(ctx, low) {
    if (!this.on) return;
    const L = PixLayer.begin(ctx), P = this.P, N = this.N, D = TW_ROPE.dark.map(PK), W = TW_ROPE.lit.map(PK);
    const scr = p => [scrX(p.x, p.y) * ART_S, scrY(p.x, p.y, p.u) * ART_S];
    let along = 0;
    for (let i = 0; i < N - 1; i++) {
      const p = P[i], q = P[i + 1], up = (p.u + q.u) / 2 > 4;
      if (up === low) { along += Math.hypot(q.x - p.x, q.y - p.y); continue; }
      const [x0, y0] = scr(p), [x1, y1] = scr(q), n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
      const lit = (i + 0.5) / (N - 1) < this.lit;
      for (let j = 0; j < n; j++) {
        const x = Math.round(lerp(x0, x1, j / n)), y = Math.round(lerp(y0, y1, j / n)), C = lit ? W : D, tw = (Math.floor(along / 2 + j) % 3);
        L.dot(x, y, C[tw === 0 ? 0 : 1]); L.dot(x, y + 1, C[tw === 2 ? 2 : 0]);
      }
      along += n;
      // its shadow on the stones, when it's off them
      if (!low && (p.u + q.u) / 2 > 6) { /* (the bodies' light makes no rope shadow here) */ }
    }
    L.end();
  }
  // the hook at the end: a black iron hook, 9 across and 11 tall, hanging the way the rope pulls it
  drawHook(ctx) {
    if (this.on && this.noose) this.drawNoose(ctx);
    if (!this.on || !this.hook) return;
    const P = this.P, e = P[this.N - 1], f = P[this.N - 3], L = PixLayer.begin(ctx), I = ['#0d0c10', '#2c2a34', '#5a5666'].map(PK);
    const X = scrX(e.x, e.y) * ART_S, Y = scrY(e.x, e.y, e.u) * ART_S;
    let dx = X - scrX(f.x, f.y) * ART_S, dy = Y - scrY(f.x, f.y, f.u) * ART_S; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    if (this.hookAim) { dx = this.hookAim[0]; dy = this.hookAim[1]; }
    // (it turns toward the way the rope pulls at most a full turn in half a second, so a short or slack end of rope
    // never spins it; drawn once a frame, so this is its step)
    else {
      const a = Math.atan2(dy, dx), h = this.hookA, now = TwScene.t;
      if (h === undefined || dl < 0.5 || !(now > (this.hookAt || 0)) || now - (this.hookAt || 0) > 0.2) this.hookA = dl < 0.5 && h !== undefined ? h : a;
      else { const d = Math.atan2(Math.sin(a - h), Math.cos(a - h)), mx = 12 * (now - this.hookAt); this.hookA = h + clamp(d, -mx, mx); }
      this.hookAt = now; dx = Math.cos(this.hookA); dy = Math.sin(this.hookA);
    }
    const nx = -dy, ny = dx, at = (a, o) => [Math.round(X + dx * a + nx * o), Math.round(Y + dy * a + ny * o)];
    // the shank, then the bend round and up to the point
    const pts = [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [7, 0.5], [8, 1.5], [8.5, 3], [8, 4.5], [7, 5.5], [5.5, 6], [4, 5.6], [3, 5]];
    for (let i = 0; i < pts.length; i++) { const [x, y] = at(...pts[i]); L.dot(x, y, I[0]); const [x2, y2] = at(pts[i][0], pts[i][1] + 1); L.dot(x2, y2, I[i > 6 && i < 12 ? 1 : 0]); }
    const [hx, hy] = at(7.6, 1.6); L.dot(hx, hy, I[2]); const [ex, ey] = at(-0.5, 0.5); L.dot(ex, ey, I[1]);
    L.end();
  }
}

// the noose: an open loop at the rope's end, flat on the stones (or round whoever it caught), or upright as he spins it
TwRope.prototype.drawNoose = function (ctx) {
  const e = this.P[this.N - 1], n = this.noose, L = PixLayer.begin(ctx), C = (this.lit > 0.95 ? TW_ROPE.lit : TW_ROPE.dark).map(PK);
  const c = n.at ? n.at() : e, r = n.r || 14, M = 26;
  for (let i = 0; i < M; i++) {
    const a = i / M * TAU, x = c.x + Math.cos(a) * r, y = c.y + (n.flat === false ? 0 : Math.sin(a) * r), u = c.u + (n.flat === false ? Math.sin(a) * r : 0);
    const X = Math.round(scrX(x, y) * ART_S), Y = Math.round(scrY(x, y, u) * ART_S);
    L.dot(X, Y, C[i % 3 ? 1 : 0]); L.dot(X, Y + 1, C[0]);
  }
  L.end();
};

// ---------------------------------------------------------------- the block, and the rings in the wall

const TW_BLOCK = {
  x: 0, y: 0, r: 40, noPool: true, team: 'prop',
  draw(ctx) {
    const L = PixLayer.begin(ctx), X = Math.round(scrX(this.x, this.y) * ART_S), Y = Math.round(scrY(this.x, this.y) * ART_S);
    const S = ['#2a2724', '#3e3a36', '#56514b', '#6f6962', '#857e75'].map(PK), W = ['#1a120c', '#2b1e14', '#3f2c1d', '#55402c'].map(PK), I = ['#0d0c10', '#2c2a34', '#5a5666'].map(PK);
    // the low round step
    L.oval(X, Y + 1, 30, 19, S[0]); L.oval(X, Y, 30, 18, S[1]); L.oval(X, Y - 2, 29, 17, S[2]); L.oval(X, Y - 3, 27, 15, S[3]);
    for (let a = 0; a < 40; a++) { const t = a / 40 * TAU, x = X + Math.cos(t) * 27, y = Y - 3 + Math.sin(t) * 15; if (Math.sin(t) < -0.2) L.dot(Math.round(x), Math.round(y), S[4]); }
    // the block: a squat chopping block of black oak, scarred across the top
    const bw = 15, bd = 9, bh = 13, top = Y - 4 - bh;
    for (let y = 0; y < bh; y++) L.row(X - bw, top + bd + y, bw * 2 + 1, y < 2 ? W[2] : y > bh - 3 ? W[0] : W[1]);
    for (let y = 0; y <= bd * 2; y++) { const w = Math.round(bw * Math.sqrt(1 - Math.pow((y - bd) / bd, 2))); L.row(X - w, top + y, w * 2 + 1, y < bd - 2 ? W[3] : W[2]); }
    for (let i = -10; i <= 10; i += 4) L.line(X + i - 3, top + bd - 2 + (i % 3), X + i + 3, top + bd + 1 + (i % 3), W[0]);
    // the iron ring on its side
    for (let a = 0; a < 16; a++) { const t = a / 16 * TAU, x = Math.round(X + 9 + Math.cos(t) * 3.4), y = Math.round(top + bd + 6 + Math.sin(t) * 4.2); L.dot(x, y, a < 5 ? I[2] : I[0]); }
    L.end();
  },
};
// where a ring in the wall is (a world point at chest height), by its angle round the yard from the middle
function twRingAt(S, ang) { const a = twAn(S, ang), c = S.ring || S.mid; return { x: c.x + Math.cos(a) * (TW_YARD_R - 6), y: c.y + Math.sin(a) * (TW_YARD_R - 6), u: 46 }; }
function twDrawRings(ctx, S, list) {
  const L = PixLayer.begin(ctx), St = ['#1a1816', '#2e2b28', '#46423d'].map(PK), I = ['#0d0c10', '#2c2a34', '#5a5666'].map(PK);
  for (const a of list) {
    const p = twRingAt(S, a), X = Math.round(scrX(p.x, p.y) * ART_S), Y = Math.round(scrY(p.x, p.y) * ART_S), H = Math.round(p.u * ART_S);
    // a short stone pier to hold it (the yard wall itself isn't built here)
    for (let y = -H - 6; y <= 0; y++) L.row(X - 4, Y + y, 9, y < -H - 3 ? St[2] : y > -3 ? St[0] : St[1]);
    for (let k = 0; k < 14; k++) { const t = k / 14 * TAU, x = Math.round(X + Math.cos(t) * 3), y = Math.round(Y - H + 3 + Math.sin(t) * 3.4); L.dot(x, y, k < 4 ? I[2] : I[0]); }
  }
  L.end();
}

// ---------------------------------------------------------------- shapes

// a shape given from the middle of the yard, made into one the game's ground code reads (world units)
function twShape(S, s) {
  const [x, y] = twXY(S, s.x || 0, s.y || 0), o = { ...s, x, y };
  if (o.k === 'lane' && o.to) { const dx = o.to[0] - (s.x || 0), dy = o.to[1] - (s.y || 0); o.ang = Math.atan2(dy, dx); o.len = Math.hypot(dx, dy); }
  if (o.ang !== undefined) o.ang = twAn(S, o.ang);
  if (o.k === 'circle' || o.k === 'band' && o.span >= TAU - 0.001) delete o.to;
  // (a fight scene can fall short: Hale's split haft, twins.js begin)
  if (S.game && S.short && o.k !== 'circle') { if (o.len) o.len *= S.short; else if (o.r) o.r *= S.short; }
  return o;
}

// ---------------------------------------------------------------- the scene player

const TwScene = {
  S: null, def: null, t: 0,
  start(S, def) {
    if (!S.game) { delete G.player.computePose; delete G.player.kdRoll; }
    this.S = S; this.def = def; this.t = 0; this.ei = 0; this.hi = 0; this.carry = null; this.drag = null; this.aimAt = null; this.faceAt = null; this.hits = 0;
    S.rope = S.rope || new TwRope(); S.rope2 = S.rope2 || new TwRope();
    // (in the game the other brother may be in a scene of his own: only what this scene's brothers hold is put back)
    if (!S.game) { S.rope.off(); S.rope2.off(); for (const T of [S.hale, S.hollow]) { T.rig.noAxe = false; T.rig.noHook = false; } }
    else { if (def.hale) S.hale.rig.noAxe = false; if (def.hollow) { S.rope.off(); S.hollow.rig.noHook = false; } if (def.hale && def.hollow) S.rope2.off(); }
    if (def.ev && !def.sorted) { def.ev.sort((a, b) => a[0] - b[0]); def.sorted = true; }
    const room = G.room;
    if (S.game) {
      // (the game keeps the block where it stands, and draws the warnings itself: twins.js)
      this.things = def.things ? def.things(S) : [];
      room.things = (room.things || []).filter(q => q.twScene !== this).concat(this.things.map(q => Object.assign(q, { twScene: this, update: q.update || (() => {}) })));
      S.dragFx = false; S.caught = false;
      if (def.start) def.start(S);
      return;
    }
    room.things = def.block ? [Object.assign(TW_BLOCK, { x: S.mid.x, y: S.mid.y })] : [];
    if (def.things) room.things.push(...def.things(S));
    room.goal = { marks: g => this.marks(g), over: g => this.over(g) };
    // the hunter
    const p = G.player, H = def.hunter || [];
    p.absent = !H.length;
    if (H.length) { const a = H[0].at || [0, 120]; p.place(S.mid.x + a[0], S.mid.y + a[1], H[0].look || -Math.PI / 2); this.hunterGoal = null; this.drag = null; }
    S.dragFx = false;
    if (def.start) def.start(S);
    if (typeof TwFX !== 'undefined') TwFX.start(S);
  },
  // the brothers' bodies are moved by their own keys (TwBody); this runs everything else, once a step
  step(dt) {
    const S = this.S, D = this.def;
    this.t += dt;
    if (S.game && S.onMarks) S.onMarks(this.t);
    while (D.ev && this.ei < D.ev.length && this.t >= D.ev[this.ei][0]) D.ev[this.ei++][1](S, this);
    if (S.game) { this.gameHunter(dt); if (D.step) D.step(S, this); S.rope.step(dt); S.rope2.step(dt); return; }
    // the hunter: runs to a spot, dashes, or is dragged (Hooked)
    const H = D.hunter || [], p = G.player;
    while (this.hi < H.length && this.t >= H[this.hi].t) {
      const k = H[this.hi++];
      if (k.at && this.hi > 1) p.place(S.mid.x + k.at[0], S.mid.y + k.at[1], p.ang);
      if (k.run) this.hunterGoal = { x: S.mid.x + k.run[0], y: S.mid.y + k.run[1], dash: false };
      if (k.dash) this.hunterGoal = { x: S.mid.x + k.dash[0], y: S.mid.y + k.dash[1], dash: true };
      if (k.drag) this.drag = { x0: p.x, y0: p.y, x1: S.mid.x + k.drag[0], y1: S.mid.y + k.drag[1], t: 0, dur: k.dur || 0.8 };
      if (k.face) this.faceAt = { x: S.mid.x + k.face[0], y: S.mid.y + k.face[1] };
      if (k.carry) { this.carry = k.carry; this.hunterGoal = null; this.drag = null; }
      if (k.stop) { this.hunterGoal = null; this.drag = null; }
      if (k.hit) this.hits = (this.hits || 0) + k.hit;
      if (k.aim !== undefined) this.aimAt = k.aim && { x: S.mid.x + k.aim[0], y: S.mid.y + k.aim[1] };
    }
    if (!p.absent) {
      let mx = 0, my = 0, dash = false;
      const look = this.faceAt || (S.hollow && { x: (S.hale.x + S.hollow.x) / 2, y: (S.hale.y + S.hollow.y) / 2 });
      if (this.drag) {
        const d = this.drag; d.t += dt; const k = smooth(clamp(d.t / d.dur, 0, 1));
        p.x = lerp(d.x0, d.x1, k); p.y = lerp(d.y0, d.y1, k);
        if (d.t >= d.dur) this.drag = null;
      } else if (this.carry) {
        // held or thrown: put where the scene says, off the ground if it says so, flinching if hurt
        const c = this.carry(S, this.t);
        if (c) {
          p.x = c.x; p.y = c.y; p.z = c.z || 0; p.kx = p.ky = p.vx = p.vy = p.fvx = p.fvy = 0; if (c.hurt) p.hurtFlash = Math.max(p.hurtFlash, 0.2);
          // his body while held: the pose and the turn the scene gives (put back when it lets go)
          if (c.pose) { const q = typeof c.pose === 'string' ? PP[c.pose] : c.pose; p.computePose = () => clonePose(q); } else delete p.computePose;
          if (c.roll !== undefined) { const r = c.roll; p.kdRoll = () => r; } else delete p.kdRoll;
        }
        else { this.carry = null; p.z = 0; delete p.computePose; delete p.kdRoll; if (this.carryOff) { p.kx = this.carryOff[0]; p.ky = this.carryOff[1]; this.carryOff = null; } }
      } else if (this.hunterGoal) {
        const g = this.hunterGoal, dx = g.x - p.x, dy = g.y - p.y, d = Math.hypot(dx, dy);
        if (d > 10) { mx = dx / d; my = dy / d; if (g.dash) { dash = true; g.dash = false; } } else this.hunterGoal = null;
      }
      // a light attack at whichever brother is nearer (hit: how many presses)
      let light = false, aim = look || { x: p.x, y: p.y - 100 };
      if (this.hits > 0 && !p.buf) { light = true; this.hits--; const n = [S.hale, S.hollow].sort((a, b) => dist(a, p) - dist(b, p))[0]; aim = this.aimAt || { x: n.x, y: n.y }; }
      p.readInput({ mx, my, dash, light, aim });
      if (this.drag || this.carry) { p.mv.x = 0; p.mv.y = 0; }
      p.update(dt);
    }
    if (D.step) D.step(S, this);
    S.rope.step(dt); S.rope2.step(dt);
    if (typeof TwFX !== 'undefined') TwFX.step(dt, this.t);
  },
  // In the game the hunter is his own: only a scene's carry (held, thrown) and its drags move him, and only once he is
  // caught (S.caught, set by twins.js when a catching warning lands on him).
  gameHunter(dt) {
    const S = this.S, D = this.def, H = D.hunter || [], p = G.player;
    while (this.hi < H.length && this.t >= H[this.hi].t) { const k = H[this.hi++]; if (k.carry && S.caught) { this.carry = k.carry; this.drag = null; } }
    if (!S.caught) { this.drag = null; this.carry = null; return; }
    if (this.drag) {
      const d = this.drag; d.t += dt; const k = smooth(clamp(d.t / d.dur, 0, 1));
      p.x = lerp(d.x0, d.x1, k); p.y = lerp(d.y0, d.y1, k); p.kx = p.ky = p.vx = p.vy = 0;
      if (d.t >= d.dur) this.drag = null;
    } else if (this.carry) {
      const c = this.carry(S, this.t);
      if (c) {
        p.x = c.x; p.y = c.y; p.z = c.z || 0; p.kx = p.ky = p.vx = p.vy = p.fvx = p.fvy = 0; if (c.hurt) p.hurtFlash = Math.max(p.hurtFlash, 0.2);
        if (c.pose) { const q = typeof c.pose === 'string' ? PP[c.pose] : c.pose; p.computePose = () => clonePose(q); } else delete p.computePose;
        if (c.roll !== undefined) { const r = c.roll; p.kdRoll = () => r; } else delete p.kdRoll;
      } else { this.carry = null; p.z = 0; delete p.computePose; delete p.kdRoll; }
    }
    keepInRoom(p, 2);
  },
  // held or dragged by the scene right now
  get holding() { return !!(this.S && this.S.game && this.S.caught && (this.drag || this.carry)); },
  // under the bodies: the warnings, and rope lying on the stones
  marks(g) {
    const S = this.S, D = this.def;
    for (const m of D.marks || []) {
      if (this.t < m.t0 || this.t >= m.t1) continue;
      const s = twShape(S, typeof m.s === 'function' ? m.s(S, this) : m.s);
      Shape.draw(g, s, m.full ? 1 : (this.t - m.t0) / (m.t1 - m.t0), TW_COL[m.col || 'red'], m.style || 'solid');
    }
    // (in the game the ropes and effects are drawn once by twins.js, whatever scenes are running)
    if (!S.game) { if (typeof TwFX !== 'undefined') TwFX.drawUnder(g); S.rope.draw(g, true); S.rope2.draw(g, true); }
    if (D.under) D.under(g, S, this);
  },
  // over them: rope in the air, the hook, the rings
  over(g) {
    const S = this.S, D = this.def;
    if (D.rings) twDrawRings(g, S, D.rings);
    if (!S.game) { S.rope.draw(g, false); S.rope.drawHook(g); S.rope2.draw(g, false); S.rope2.drawHook(g); if (typeof TwFX !== 'undefined') TwFX.drawOver(g); }
    if (D.over) D.over(g, S, this);
  },
};
// In the game two scenes can run at once, one for each brother: each is a lane, made from TwScene, with its own time and
// state. The scenes read TwScene.t and TwScene.S, so while a lane runs or draws (twIn) the plain TwScene reads through
// to it. (In the films there is only TwScene itself.)
for (const k of ['S', 'def', 't', 'penned']) {
  const v = TwScene[k];
  Object.defineProperty(TwScene, k, {
    get() { return (this === TwScene && TwScene.cur ? TwScene.cur : this)['_' + k]; },
    set(x) { (this === TwScene && TwScene.cur ? TwScene.cur : this)['_' + k] = x; },
    configurable: true,
  });
  TwScene['_' + k] = v;
}
TwScene.cur = null;
const twLane = () => Object.assign(Object.create(TwScene), { _S: null, _def: null, _t: 0, _penned: false });
function twIn(L, fn) { const was = TwScene.cur; TwScene.cur = L; try { return fn(); } finally { TwScene.cur = was; } }

// The scenes are played by each body as an act of the same name, whose keys say where it is
const TW_SCENES = {};
function twScene(id, def) {
  TW_SCENES[id] = def;
  for (const who of ['hale', 'hollow']) {
    // (a solo move: the other brother waits well out of the picture)
    const part = def[who] || { keys: [{ t: 0, p: { ...(who === 'hale' ? HALE_IDLE : HOLLOW_IDLE), x: who === 'hale' ? -300 : 300, y: -1500 } }] };
    TW_ACTS[who][id] = { name: def.name, line: def.line, dur: def.dur, scene: true, keys: part.keys, ev: part.ev, hold: part.hold, breathe: part.breathe, sway: part.sway, rises: part.rises, wide: true };
  }
}

// ---------------------------------------------------------------- the axe on its own (thrown)
const TW_AXE_KIT = {
  box: [90, 110, 90], tilt: 0.5, burn: 1, get pal() { return KITS.hale.pal; }, get light() { return KITS.hale.light; },
  paint(M, J, K, f) { const edges = []; twAxe(M, M.L(J.b), M.norm(M.D(J.w)), M.norm(M.D(J.e)), 0, TW_LOOK.axe, edges); M.flush(); for (const E of edges) for (let i = 0; i < E.length - 1; i++) M.line(E[i], E[i + 1], K.R.edge[1], 1.2, true); },
};
// where it is is worked out by the scene (pose(t) gives its middle, its spin and its edge); it is a thing in the room
class TwFlyAxe {
  constructor(pose) { this.pose = pose; this.spr = {}; this.ang = 0; this.x = 0; this.y = 0; this.z = 0; this.on = true; this.thing = true; this.lit = {}; }
  get rig() { return this; }
  draw(ctx) {
    if (!this.on) return;
    const q = this.pose(TwScene.t); if (!q) return;
    const L = 84 * TW_LOOK.axe * AU, b = { x: q.x - q.w.x * L * 0.62, y: q.y - q.w.y * L * 0.62, u: q.u - q.w.u * L * 0.62 };
    this.x = q.x; this.y = q.y;
    // (the drawing box hangs from the root: lift it with the axe, or a high throw runs off the top of the box)
    const J = { root: { x: q.x, y: q.y, u: Math.max(0, q.u - 50) }, O: { x: q.x, y: q.y, u: q.u }, b, w: q.w, e: q.e };
    pixMon(ctx, J, G.settings.style, TW_AXE_KIT, { rig: this, yaw: 0, ...this.lit, cue: 'axe' + Math.floor(TwScene.t * 60), fast: true });
  }
}

'use strict';
// What Vorn leaves in the world (docs/plan/15): his warnings and what lands on them, the shadow pools he travels
// through, his cuts hanging in the air, black flame, blood, sparks, the sword he throws, and the domain's eyes and
// reflections. One of these lives on each of his bodies (DmBody.fx). Every blow lands through its own warning: when
// a warning's time is up, whatever is in its shape is hit (the boss's strike(), only in the fight).
//
// Colours: black, his deep red, a hot red, and a pale pink-white for the brightest edge. Nothing strobes or pops
// (the user's rule): things grow in, hold, and fade.

const DM_COL = {
  black: [6, 3, 10], ink: [18, 8, 16], deep: [110, 12, 28], red: [214, 40, 58], hot: [255, 138, 122], pale: [255, 226, 216], moon: [255, 70, 80], dust: [120, 108, 130],
};
const dmPx = (c, a = 1) => packRGB(c[0], c[1], c[2], Math.round(clamp(a, 0, 1) * 255));
// a world point to art pixels on screen
const dmScr = (x, y, u = 0) => [Math.round(scrX(x, y) * ART_S), Math.round(scrY(x, y, u) * ART_S)];
// warning colours, as the game's warnings take them
const DM_WARN = { red: '255,50,40', blue: '60,150,255', grab: '150,10,40' };

class DmFx {
  constructor(T) { this.T = T; this.clear(); }
  clear() {
    this.marks = []; this.later = []; this.pools = []; this.shades = []; this.slashes = []; this.lines = []; this.flames = []; this.drops = []; this.sparks = [];
    this.blades = []; this.copies = []; this.rings = []; this.eyes = []; this.ripples = []; this.trail = []; this.timers = [];
  }
  // (everything still to come that can hurt: his move isn't over while any of it is)
  get busy() { return this.marks.some(k => k.blow) || this.later.length > 0 || this.drops.some(d => !d.landed) || this.lines.some(l => l.blow && !l.cut); }
  // stops everything that could still hurt (a staged moment, or the fight's end); what is only to look at fades
  disarm() { this.marks = []; this.later = []; for (const d of this.drops) d.blow = null; for (const l of this.lines) l.blow = null; }
  hurt(blow, shapes, from) { const b = this.T.boss; return !!(b && blow && b.strike(blow, shapes, new Set(), from || this.T)); }

  // ---- what the moves ask for

  // a warning on the floor, exactly the shape (or shapes) that will be hit, for dur seconds; blow: what lands when it fills.
  // col: 'red', 'blue' (it can be countered) or 'grab'. from: where the blow comes from (for which way it throws you)
  warn(s, dur, blow, o = {}) { const k = { s: Array.isArray(s) ? s : [s], t: 0, dur, blow, col: o.col || 'red', from: o.from || null, then: o.then || null }; this.marks.push(k); return k; }
  warnLater(wait, s, dur, blow, o = {}) { this.later.push({ wait, s, dur, blow, o }); }
  // a pool of shadow sliding over the floor from one place to another, staying a while; red: when its edge turns red
  pool(x0, y0, x1, y1, dur, stay = 0.4, red = dur * 0.6, r = 26) { const q = { x0, y0, x1, y1, dur, stay, red, r, t: 0 }; this.pools.push(q); return q; }
  // a shadow on the floor turning red at its edge (where he is about to rise): s is a shape, or a function giving one
  shade(s, dur, o = {}) { const q = { s, t: 0, dur, stretch: o.stretch || 0, who: o.who || null }; this.shades.push(q); return q; }
  // a cut seen in the air: an arc round (x, y) at height u, from a0 to a1 (ground angles), radius r, thickness w
  slash(x, y, u, a0, a1, r, o = {}) { this.slashes.push({ x, y, u, a0, a1, r, w: o.w || 18, t: 0, life: o.life || 0.42, sweep: o.sweep || 0.1, col: o.col || 'red', tilt: o.tilt || 0 }); }
  // a straight cut in the air from one point to another (the Passing Line, Time Stop): it hangs until cut, then flashes
  line(x0, y0, x1, y1, u, o = {}) { const L = { x0, y0, x1, y1, u, t: 0, grow: o.grow || 0.12, hang: o.hang || 0, life: (o.hang || 0) + 0.5, blow: o.blow || null, w: o.w || 46, cut: false }; this.lines.push(L); return L; }
  // black flame: a lick of it rising from a point
  flame(x, y, u, k = 1) { this.flames.push({ x, y, u, vx: rand(-20, 20), vy: rand(-12, 12), vu: rand(60, 150) * k, t: 0, life: rand(0.35, 0.7), s: rand(2, 4) * k }); }
  burst(x, y, u, n = 18, k = 1) { for (let i = 0; i < n; i++) { const a = rand(TAU), v = rand(40, 200) * k; this.flames.push({ x, y, u, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vu: rand(40, 220) * k, t: 0, life: rand(0.4, 0.9), s: rand(2, 5) * k }); } }
  // drops of blood flicked off the blade: each flies to its spot, lands, and bursts fuse seconds later
  drop(from, x, y, air, fuse, r, blow) { this.drops.push({ x0: from.x, y0: from.y, u0: from.u, x, y, air, fuse, r, blow, t: 0, landed: false }); this.warnLater(air, { k: 'circle', x, y, r }, fuse, null); }
  // something to do a while from now, in his own time (so it slows and speeds with him)
  after(wait, fn) { this.timers.push({ wait, fn }); }
  spark(p, n = 10, k = 1) { for (let i = 0; i < n; i++) { const a = rand(TAU); this.sparks.push({ x: p.x, y: p.y, u: p.u, vx: Math.cos(a) * rand(80, 280) * k, vy: Math.sin(a) * rand(60, 200) * k, vu: rand(40, 260) * k, t: 0, life: rand(0.2, 0.55) }); } }
  ring(x, y, r0, r1, life = 0.5, col = 'red') { this.rings.push({ x, y, r0, r1, t: 0, life, col }); }
  // his sword, thrown into the floor (or one of the blades that rise out of the shadows)
  blade(x, y, ang, o = {}) { const b = { x, y, ang, t: 0, rise: o.rise || 0, life: o.life || 99, len: o.len || 60, up: o.up || 0 }; this.blades.push(b); return b; }

  // ---- each step

  step(dt) {
    for (const k of this.timers) if ((k.wait -= dt) <= 0 && !k.ran) { k.ran = true; k.fn(); }
    this.timers = this.timers.filter(k => !k.ran);
    for (const k of this.later) if ((k.wait -= dt) <= 0) this.warn(k.s, k.dur, k.blow, k.o);
    this.later = this.later.filter(k => k.wait > 0);
    for (const k of this.marks) {
      k.t += dt;
      if (k.t >= k.dur && !k.done) { k.done = true; if (k.blow) this.hurt(k.blow, k.s, k.from); if (k.then) k.then(k); }
    }
    this.marks = this.marks.filter(k => k.t < k.dur);
    for (const q of this.pools) q.t += dt;
    this.pools = this.pools.filter(q => q.t < q.dur + q.stay + 0.4);
    for (const q of this.shades) q.t += dt;
    this.shades = this.shades.filter(q => q.t < q.dur + 0.3);
    for (const q of this.slashes) q.t += dt;
    this.slashes = this.slashes.filter(q => q.t < q.life);
    for (const L of this.lines) {
      L.t += dt;
      if (!L.cut && L.t >= L.hang) { L.cut = true; L.cutT = L.t; if (L.blow) this.hurt(L.blow, [dmLaneOf(L)]); }
    }
    this.lines = this.lines.filter(L => L.t < L.life);
    for (const f of this.flames) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.u += f.vu * dt; f.vx *= 1 - dt * 2; f.vy *= 1 - dt * 2; f.vu *= 1 - dt * 1.2; }
    this.flames = this.flames.filter(f => f.t < f.life);
    for (const d of this.drops) {
      d.t += dt;
      if (!d.landed && d.t >= d.air) { d.landed = true; }
      if (d.landed && !d.burst && d.t >= d.air + d.fuse) { d.burst = true; if (d.blow) this.hurt(d.blow, [{ k: 'circle', x: d.x, y: d.y, r: d.r }]); this.burst(d.x, d.y, 4, 8, 0.8); this.ring(d.x, d.y, 4, d.r, 0.4); }
    }
    this.drops = this.drops.filter(d => !d.burst || d.t < d.air + d.fuse + 0.1);
    for (const s of this.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.u = Math.max(0, s.u + s.vu * dt); s.vu -= 700 * dt; }
    this.sparks = this.sparks.filter(s => s.t < s.life);
    for (const q of this.rings) q.t += dt;
    this.rings = this.rings.filter(q => q.t < q.life);
    for (const b of this.blades) b.t += dt;
    this.blades = this.blades.filter(b => b.t < b.life);
    for (const c of this.copies) c.t += dt;
    this.copies = this.copies.filter(c => c.t < c.life);
    for (const q of this.ripples) q.t += dt;
    this.ripples = this.ripples.filter(q => q.t < q.life);
    // an afterimage of him, now and then, while he moves fast (a glide, the wheel)
    const T = this.T;
    if (T.trailOn && T.rig.J && (this.trailAcc = (this.trailAcc || 0) + dt) > 0.05) { this.trailAcc = 0; this.trail.push({ J: dmCopyJ(T.rig.J, 0, 0), t: 0, m: { ...T.m }, ang: T.ang }); }
    for (const q of this.trail) q.t += dt;
    this.trail = this.trail.filter(q => q.t < 0.3);
  }

  // ---- drawing

  // under the bodies: warnings, pools, red shadows, landed blood
  ground(g) {
    const L = PixLayer.begin(g);
    for (const q of this.pools) {
      const k = clamp(q.t / q.dur, 0, 1), hk = smooth(k), tk = smooth(clamp((q.t - q.dur * 0.3) / (q.dur * 0.7), 0, 1)) * 0.9, out = clamp((q.t - q.dur - q.stay) / 0.4, 0, 1);
      const red = q.t >= q.red ? Math.min(1, (q.t - q.red) / 0.25) : 0;
      dmBlob(L, lerp(q.x0, q.x1, tk), lerp(q.y0, q.y1, tk), lerp(q.x0, q.x1, hk), lerp(q.y0, q.y1, hk), q.r * (1 - out * 0.6), 1 - out, red, q.t);
    }
    for (const q of this.shades) {
      const s = typeof q.s === 'function' ? q.s() : q.s, k = clamp(q.t / q.dur, 0, 1), out = clamp((q.t - q.dur) / 0.3, 0, 1);
      if (s) dmShadeDraw(L, s, k, 1 - out, q.stretch, q.t);
    }
    for (const d of this.drops) if (d.landed) { const [X, Y] = dmScr(d.x, d.y); L.oval(X, Y, 2.5, 1.6, dmPx(DM_COL.deep)); L.dot(X, Y - 1, dmPx(DM_COL.red)); }
    for (const q of this.ripples) {
      const k = q.t / q.life, r = lerp(q.r0, q.r1, k) * ART_S, [X, Y] = dmScr(q.x, q.y), a = (1 - k) * 0.7;
      for (let i = 0; i < 48; i++) { const t = i / 48 * TAU; L.dot(Math.round(X + Math.cos(t) * r), Math.round(Y + Math.sin(t) * r * TILT), dmPx(DM_COL.red, a)); }
    }
    L.end();
    for (const k of this.marks) for (const s of k.s) Shape.draw(g, s, k.t / k.dur, DM_WARN[k.col] || DM_WARN.red, 'solid');
  }
  // over the bodies: cuts in the air, flame, sparks, blood in flight, the thrown sword, rings
  over(g) {
    const L = PixLayer.begin(g);
    for (const b of this.blades) dmBladeDraw(L, b);
    for (const q of this.slashes) dmSlashDraw(L, q);
    for (const l of this.lines) dmLineDraw(L, l);
    for (const q of this.rings) {
      const k = q.t / q.life, r = lerp(q.r0, q.r1, smooth(k)) * ART_S, [X, Y] = dmScr(q.x, q.y), a = (1 - k), C = q.col === 'pale' ? DM_COL.pale : q.col === 'dust' ? DM_COL.dust : DM_COL.red;
      for (let i = 0; i < 64; i++) { const t = i / 64 * TAU; L.dot(Math.round(X + Math.cos(t) * r), Math.round(Y + Math.sin(t) * r * TILT), dmPx(C, a * 0.8)); }
    }
    for (const d of this.drops) if (!d.landed) {
      const k = d.t / d.air, x = lerp(d.x0, d.x, k), y = lerp(d.y0, d.y, k), u = lerp(d.u0, 0, k) + Math.sin(Math.PI * k) * 60, [X, Y] = dmScr(x, y, u);
      L.dot(X, Y, dmPx(DM_COL.red)); L.dot(X, Y - 1, dmPx(DM_COL.deep));
    }
    for (const f of this.flames) {
      const k = f.t / f.life, [X, Y] = dmScr(f.x, f.y, f.u), s = Math.max(1, Math.round(f.s * (1 - k * 0.6)));
      const C = k < 0.15 ? DM_COL.deep : DM_COL.black;
      for (let y = 0; y < s * 2; y++) L.row(X - Math.floor(s / 2 * (1 - y / (s * 2))), Y - y, Math.max(1, Math.round(s * (1 - y / (s * 2)))), dmPx(C, (1 - k) * 0.9));
      if (k < 0.3) L.dot(X, Y, dmPx(DM_COL.red, 0.8));
    }
    for (const s of this.sparks) { const k = s.t / s.life, [X, Y] = dmScr(s.x, s.y, s.u); L.dot(X, Y, dmPx(k < 0.4 ? DM_COL.pale : DM_COL.hot, 1 - k)); }
    L.end();
  }
  // his afterimages and copies, drawn with the bodies
  bodies(g) {
    const T = this.T;
    for (const q of this.trail) pixMon(g, q.J, 'A', T.art, { rig: dmOwnRig(T.rig, q), yaw: q.ang, m: q.m, alpha: (1 - q.t / 0.3) * (q.a || 0.35), tint: q.tint || { color: '#200008', a: 0.6 }, cue: 'trail', fast: true });
    for (const c of this.copies) {
      if (!T.rig.J || c.t < 0) continue;
      const a = Math.min(1, c.t / 0.25) * (c.t > c.life - 0.3 ? (c.life - c.t) / 0.3 : 1);
      pixMon(g, dmCopyJ(T.rig.J, c.x - T.x, c.y - T.y), 'A', T.art, { rig: dmOwnRig(T.rig, c), yaw: T.ang + (c.turn || 0), m: { ...T.m }, alpha: a * 0.92, cue: 'copy', fast: true });
    }
  }
}

// a body drawn more than once a frame (an afterimage, a copy, a reflection) needs its own sprite memory: sharing his,
// a copy could be shown a picture drawn for another one, facing another way, when redraws are held back (2026-12-07:
// the copies "freaking out"). holder keeps it from frame to frame
const dmOwnRig = (rig, holder) => Object.assign(Object.create(rig), { spr: holder.spr || (holder.spr = {}) });
// the lane a hanging line cuts along
const dmLaneOf = L => ({ k: 'lane', x: L.x0, y: L.y0, ang: Math.atan2(L.y1 - L.y0, L.x1 - L.x0), len: Math.hypot(L.x1 - L.x0, L.y1 - L.y0), w: L.w });
// his joints moved by (dx, dy): a copy of him somewhere else, in the same pose
function dmCopyJ(J, dx, dy) {
  // (directions are left as they are: the frames' axes, and the swords' w, v, x, y)
  const mv = v => (v && typeof v === 'object' && 'x' in v && 'u' in v ? { ...v, x: v.x + dx, y: v.y + dy } : v), deep = v => (Array.isArray(v) ? v.map(deep) : mv(v));
  const out = {};
  for (const k in J) out[k] = /^(w|v|x|y|e|[a-z]?[FSU])$/.test(k) ? J[k] : deep(J[k]);
  return out;
}
// a pool of shadow from (ax, ay) (its tail) to (bx, by) (its head): black, ragged, its edge turning red
function dmBlob(L, ax, ay, bx, by, r, a, red, t) {
  const [AX, AY] = dmScr(ax, ay), [BX, BY] = dmScr(bx, by), R = r * ART_S, ex = BX - AX, ey = (BY - AY) / TILT, l2 = ex * ex + ey * ey || 1;
  for (let y = Math.floor(Math.min(AY, BY) - R * TILT - 2); y <= Math.max(AY, BY) + R * TILT + 2; y++) for (let x = Math.floor(Math.min(AX, BX) - R - 2); x <= Math.max(AX, BX) + R + 2; x++) {
    const u = clamp(((x - AX) * ex + (y - AY) / TILT * ey) / l2, 0, 1), w = R * (0.5 + 0.5 * u), d = Math.hypot(x - AX - ex * u, (y - AY) / TILT - ey * u) / w + (hash2(x, y, Math.floor(t * 8)) - 0.5) * 0.14;
    if (d > 1) continue;
    const edge = d > 0.8;
    L.dot(x, y, edge && red > 0 ? dmPx(mixRGB(DM_COL.ink, DM_COL.red, red), a) : dmPx(d < 0.5 ? DM_COL.black : DM_COL.ink, a * 0.92));
  }
}
// a shadow lying on the floor, its edge turning red as k goes to 1; stretch: how much longer it grows
function dmShadeDraw(L, s, k, a, stretch, t) {
  if (s.k === 'lane') {
    const c = Math.cos(s.ang), n = Math.sin(s.ang), len = s.len * (1 + stretch * smooth(k)), w = s.w / 2;
    const P = (f, q) => dmScr(s.x + c * f - n * q, s.y + n * f + c * q);
    const pts = [P(0, -w * 0.7), P(len, -w), P(len, w), P(0, w * 0.7)];
    const pulse = 0.65 + 0.35 * Math.sin(t * 14);
    L.poly(pts, dmPx(DM_COL.black, a * 0.55 * k));
    for (let i = 0; i < 4; i++) { const p = pts[i], q = pts[(i + 1) % 4]; L.line(p[0], p[1], q[0], q[1], dmPx(DM_COL.red, a * k * pulse)); }
    return;
  }
  const r = s.r * (1 + stretch * smooth(k)), [X, Y] = dmScr(s.x, s.y), R = r * ART_S;
  L.oval(X, Y, R, R * TILT, dmPx(DM_COL.black, a * 0.5 * k));
  for (let i = 0; i < 56; i++) { const q = i / 56 * TAU; L.dot(Math.round(X + Math.cos(q) * R), Math.round(Y + Math.sin(q) * R * TILT), dmPx(DM_COL.red, a * k * (0.7 + 0.3 * Math.sin(t * 14 + i)))); }
}
// a cut in the air: a crescent drawn across the arc as it sweeps, thick in the middle, fading from its tail
function dmSlashDraw(L, q) {
  const k = q.t / q.life, head = Math.min(1, q.t / q.sweep), fade = 1 - smooth(clamp((q.t - q.sweep) / (q.life - q.sweep), 0, 1)), n = Math.max(8, Math.ceil(Math.abs(q.a1 - q.a0) * q.r * ART_S / 1.5));
  const C = q.col === 'pale' ? DM_COL.pale : DM_COL.hot, D = DM_COL.red;
  for (let i = 0; i <= n * head; i++) {
    const f = i / n, a = lerp(q.a0, q.a1, f), thick = Math.sin(Math.PI * f) * q.w * fade, tail = clamp((head - f) * 3, 0, 1);
    const c = Math.cos(a), s = Math.sin(a), u = q.u + Math.sin(f * Math.PI) * q.tilt;
    const [X0, Y0] = dmScr(q.x + c * q.r, q.y + s * q.r, u), [X1, Y1] = dmScr(q.x + c * (q.r - thick), q.y + s * (q.r - thick), u);
    L.line(X1, Y1, X0, Y0, dmPx(D, fade * 0.85 * (0.4 + 0.6 * tail)));
    L.dot(X0, Y0, dmPx(C, fade));
    const [X2, Y2] = dmScr(q.x + c * (q.r - 2), q.y + s * (q.r - 2), u); L.dot(X2, Y2, dmPx(DM_COL.pale, fade * 0.8));
  }
}
// a line of red hanging in the air; once cut, it flashes wide and fades
function dmLineDraw(L, l) {
  const g = Math.min(1, l.t / l.grow), [X0, Y0] = dmScr(l.x0, l.y0, l.u), [X1, Y1] = dmScr(lerp(l.x0, l.x1, g), lerp(l.y0, l.y1, g), l.u);
  if (!l.cut) { L.line(X0, Y0, X1, Y1, dmPx(DM_COL.red, 0.9)); L.line(X0, Y0 + 1, X1, Y1 + 1, dmPx(DM_COL.deep, 0.6)); return; }
  const k = (l.t - l.cutT) / 0.5, a = 1 - k, w = Math.round((1 - k) * 3);
  for (let j = -w; j <= w; j++) L.line(X0, Y0 + j, X1, Y1 + j, dmPx(j === 0 ? DM_COL.pale : DM_COL.hot, a * (1 - Math.abs(j) / (w + 1))));
}
// a sword standing in the floor, or rising out of it (rise: how long it takes to come up)
function dmBladeDraw(L, b) {
  const k = b.rise ? smooth(clamp(b.t / b.rise, 0, 1)) : 1, out = b.life < 90 ? clamp((b.life - b.t) / 0.3, 0, 1) : 1, len = b.len * k;
  const [X, Y] = dmScr(b.x, b.y), lean = Math.cos(b.ang) * 0.35;
  for (let i = 0; i < len * ART_S; i++) {
    const x = Math.round(X + lean * i * 0.4), y = Y - i;
    L.dot(x, y, dmPx(DM_COL.black, out)); L.dot(x + 1, y, dmPx(i > len * ART_S * 0.3 ? DM_COL.red : DM_COL.ink, out * 0.9));
  }
  if (k >= 1 && !b.rise) { const y = Y - Math.round(len * ART_S); L.row(Math.round(X + lean * len * ART_S * 0.4) - 3, y + 6, 7, dmPx(DM_COL.ink, out)); L.row(Math.round(X + lean * len * ART_S * 0.4), y - 8, 1, dmPx(DM_COL.deep, out)); }
  // its shadow on the floor, long, the way the moonlight throws it
  for (let i = 0; i < len * ART_S * 0.9; i++) L.dot(Math.round(X + i * 0.8), Math.round(Y + i * 0.22), dmPx(DM_COL.black, out * 0.5));
}

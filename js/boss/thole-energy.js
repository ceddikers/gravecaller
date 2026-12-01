'use strict';
// Thole's other energy moves: what they draw in the world, and where they hit (T.hurt, which does
// nothing in the viewer).
// His body's part is in thole-acts.js (poses) and thole-model.js (the orb, the small orbs in his hands
// and the light between his blades). The beam is in thole-beam.js.
//
// The idea behind all of them: he can't put anyone down, so whatever he lets go of comes back to him or
// keeps hold of him.
//
// Each move has an entry in TH_ENERGY: step (every simulation step), ground (under everything) and
// air (after his body). T.en holds whatever the move needs to remember. It is emptied when it starts.

const thScr = (x, y, u = 0) => [scrX(x, y) * ART_S, scrY(x, y, u) * ART_S];
const thRamp = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

// A warning made of several shapes that may overlap, drawn as one: no outlines show inside it.
// make(q) gives its polygons (art pixels) when it is q of the way out, from 0 to 1.
const TH_MASK = { a: null, b: null };
function thWarnAll(g, make, k) {
  const L = PixLayer.begin(g), W = L.vw, H = L.vh, n = W * H;
  for (const m of ['a', 'b']) if (!TH_MASK[m] || TH_MASK[m].length < n) TH_MASK[m] = new Uint8Array(n); else TH_MASK[m].fill(0, 0, n);
  let x0 = W, x1 = 0, y0 = H, y1 = 0;
  const stamp = (m, q) => { for (const pts of make(q)) polySpans(pts, (y, a, b) => {
    y -= L.oy; a = Math.max(0, a - L.ox); b = Math.min(W, b - L.ox);
    if (y < 0 || y >= H || a >= b) return;
    m.fill(1, y * W + a, y * W + b); x0 = Math.min(x0, a); x1 = Math.max(x1, b); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1);
  }); };
  const A = TH_MASK.a, B = TH_MASK.b, tone = (al, w = 0) => packRGB(255, 50 + 205 * w, 40 + 215 * w, al * 255);
  stamp(A, 1);
  if (k > 0.02) stamp(B, Math.min(1, k));
  const edge = tone(0.95, 0.12), soft = tone(0.42), base = tone(0.15), dark = tone(0.34), hatch = tone(0.46), rim = tone(k < 1 ? 0.62 : 0.34, 0.1);
  const inside = (m, i, x, y) => x > 0 && y > 0 && x < W - 1 && y < H - 1 ? m[i - 1] && m[i + 1] && m[i - W] && m[i + W] : 1;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = y * W + x;
    if (!A[i]) continue;
    const X = x + L.ox, Y = y + L.oy;
    if (!inside(A, i, x, y)) L.dot(X, Y, edge);
    else if (!B[i]) L.dot(X, Y, A[i - 2] && A[i + 2] ? base : soft);
    else if (!inside(B, i, x, y)) L.dot(X, Y, rim);
    else L.dot(X, Y, (((X + Y) % 8) + 8) % 8 < 2 ? hatch : dark);
  }
  L.end();
}
// A faint outline of what comes after.
function thWarnNext(g, polys) { const L = PixLayer.begin(g); for (const p of polys) markDashes(L, p, packRGB(255, 50, 40, 128), 5); L.end(); }

const thDisc = (x, y, r) => shapePts(Shape.circle(x, y, r));
const thLane = (x0, y0, x1, y1, w, q = 1) => shapePts(Shape.lane(x0, y0, Math.atan2(y1 - y0, x1 - x0), Math.hypot(x1 - x0, y1 - y0) * q, w));

// ---------------------------------------------------------------- things made of the same light

// A hand of rot, as pixels: its wrist at (x, y), reaching along (fx, fy).
function thHandPx(L, x, y, fx, fy, size, open = 0.8, col = TH_RAY[0], rim = TH_RAY[2]) {
  for (let p = -2; p <= 1; p++) L.oval(x + fx * p * size, y + fy * p * size, 1.5 * size, 1.5 * size, col);
  for (let f = -1; f <= 1; f++) {
    const ax = fx - fy * f * open, ay = fy + fx * f * open, l = (5.4 - Math.abs(f)) * size, n = Math.hypot(ax, ay) || 1, ex = x + fx * 2 + ax / n * l, ey = y + fy * 2 + ay / n * l;
    L.line(x + fx, y + fy, ex, ey, col);
    if (size > 0.9) L.line(x + fx + 1, y + fy, ex, ey, col);
    L.dot(Math.round(ex), Math.round(ey), rim);
  }
}

// A small orb on its own: molten, with ropes of rot across it and hands feeling around it.
function thMotePx(L, X, Y, R, tk, id, hands = 3, C = TH_RAY) {
  for (let y = Math.floor(Y - R * 1.4); y <= Y + R * 1.4; y++) for (let x = Math.floor(X - R * 1.4); x <= X + R * 1.4; x++) {
    const dx = (x + 0.5 - X) / R, dy = (y + 0.5 - Y) / R, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), e = 1 + 0.11 * Math.sin(a * 3 + tk * 0.5 + id) + 0.08 * Math.sin(a * 5 - tk * 0.7 + id * 2);
    if (d > e) continue;
    const rope = Math.abs(Math.sin(a * 1.5 + d * 4.4 + tk * 0.24 + id * 1.7)) < 0.2 && d > 0.2, v = 1.02 - d / e * 0.72 + Math.sin(a * 3 + d * 6 - tk * 0.4) * 0.12;
    L.dot(x, y, d > e - 1.2 / R ? C[1] : rope ? C[0] : C[clamp(Math.floor(v * 6.4), 2, 6)]);
  }
  for (let k = 0; k < hands; k++) {
    const a = k / hands * TAU + id + Math.sin(tk * 0.13 + k * 2 + id) * 0.5, out = Math.sin(tk * 0.3 + k * 2.2 + id);
    if (out > -0.2) thHandPx(L, X + Math.cos(a) * R * (0.85 + out * 0.3), Y + Math.sin(a) * R * (0.85 + out * 0.3), Math.cos(a), Math.sin(a), 0.8 + R / 30, 0.6 + out * 0.4, C[0], C[2]);
  }
}

// A streak of it, from its tail (x0, y0) to its head (x1, y1).
function thBoltPx(L, x0, y0, x1, y1, W, tk, seed) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  if (len < 3) return;
  thStrip(L, x0, y0, x1, y1, W * 1.35, (x, y, s, v) => {
    const k = s / len, tip = (s - (len - W)) / W, r = W * Math.pow(k, 0.75) * (tip > 0 ? Math.sqrt(Math.max(0, 1 - tip * tip)) : 1) + (hash2(Math.floor(s / 4) - tk, v > 0 ? 1 : 2, seed) - 0.5) * 3 * (1 - k * 0.5);
    if (r < 0.6 || Math.abs(v) > r) return;
    const d = Math.abs(v) / r, rope = Math.abs(v - Math.sin(s * 0.11 - tk * 0.9 + seed) * r * 0.8) < W * 0.13;
    L.dot(x, y, rope ? TH_RAY[0] : TH_RAY[d > 0.82 ? 1 : d > 0.62 ? 3 : d > 0.36 ? 4 : d > 0.18 ? 5 : 6]);
  });
}

// An arm of rot thrust up out of the floor to the elbow: a thick forearm, a bent wrist and a big
// hand that claws at the air. h: its height in art pixels, to the wrist. C: its colours, dark to light.
// tips: a list to add where its wrist, forearm and fingertips are to.
function thArmPx(L, X, Y, h, tk, id, C = TH_RAY, tips) {
  if (h < 3) return;
  const side = hash2(id, 6, 95) < 0.5 ? -1 : 1, lean = (hash2(id, 1, 95) - 0.5) * 0.7 + Math.sin(tk * 0.3 + id) * 0.05, grip = 0.5 + 0.5 * Math.sin(tk * 0.45 + id * 1.9);
  const wx = X + lean * h, wy = Y - h, bend = -Math.PI / 2 + lean + side * (0.25 + 0.3 * grip), c = Math.cos(bend), n = Math.sin(bend), px = wx + c * 5, py = wy + n * 5;
  const draw = (grow, col) => {
    const m = Math.ceil(h / 2.5);
    for (let i = 0; i <= m; i++) { const z = i / m, r = (z < 0.45 ? lerp(4.4, 4.9, z / 0.45) : lerp(4.9, 2.7, (z - 0.45) / 0.55)) + grow; L.oval(lerp(X, wx, z), lerp(Y, wy, z), r, r, col); }
    L.oval(px, py, 4.6 + grow, 4.3 + grow, col);
    // four fingers and a thumb, each bent once
    for (let f = 0; f < 5; f++) {
      const thumb = f === 4, off = thumb ? -side * 1.25 : (f - 1.5) * 0.42, a1 = bend + off, a2 = a1 + (thumb ? side : side * 0.4 - off * 0.5) * (0.5 + grip * 0.9), l1 = thumb ? 4.5 : 6.5 - Math.abs(f - 1.5) * 0.8, l2 = thumb ? 4 : 6;
      const sx = px + Math.cos(a1) * 3, sy = py + Math.sin(a1) * 3, kx = sx + Math.cos(a1) * l1, ky = sy + Math.sin(a1) * l1, ex = kx + Math.cos(a2) * l2, ey = ky + Math.sin(a2) * l2;
      for (let i = 0; i <= 3; i++) { const q = i / 3; L.oval(lerp(sx, kx, q), lerp(sy, ky, q), 1.25 + grow, 1.25 + grow, col); L.oval(lerp(kx, ex, q), lerp(ky, ey, q), 1.1 - q * 0.6 + grow, 1.1 - q * 0.6 + grow, col); }
      if (!grow) L.dot(Math.round(ex), Math.round(ey), C[5]);
      if (!grow && tips) tips.push([ex, ey]);
    }
  };
  if (tips) tips.push([wx, wy], [lerp(X, wx, 0.6) + side * 3, lerp(Y, wy, 0.6)]);
  draw(1, C[2]); draw(0, C[0]);
  // one lit tendon up the forearm
  for (let i = 2; i < h - 1; i++) if ((i + (tk >> 1)) % 7 < 4) L.dot(Math.round(lerp(X, wx, i / h) - side * 1.6), Math.round(Y - i), C[1]);
}

// A burst of it: one white flash, then spikes of light and black rot thrown out in every direction,
// some of them up, with hands at the front of the longest. Every one tapers to a point and no two match,
// so it never closes into a disc. k: 0 to 1.
function thBlastPx(g, x, y, R, k, seed) {
  if (k <= 0 || k >= 1) return;
  const [X, Y] = thScr(x, y), full = R * ART_S, tk = Math.floor(k * 18), L = PixLayer.begin(g);
  const spike = (a, reach, up, W, born, rot) => {
    const z = clamp((k - born) / (1 - born), 0, 1);
    if (z <= 0 || z >= 0.97) return;
    const q = 1 - (1 - z) ** 4, r0 = reach * clamp(z * 1.5 - 0.25, 0, 0.97), r1 = reach * (0.25 + 0.75 * q), c = Math.cos(a), n = Math.sin(a) * TILT - up, w = W * (1 - z) ** 0.7;
    if (r1 - r0 < 4) return;
    const x0 = X + c * r0, y0 = Y - 12 + n * r0, x1 = X + c * r1, y1 = Y - 12 * (1 - q) + n * r1, len = Math.hypot(x1 - x0, y1 - y0), id = Math.floor(a * 50);
    thStrip(L, x0, y0, x1, y1, w + 2, (px, py, s, v) => {
      const u = s / len, h = w * Math.min(1, u * 5 + 0.25) * (1 - u) ** 0.8 + (hash2(Math.floor(s / 4), tk + (v > 0 ? 1 : 2), id) - 0.5) * 2.2, d = Math.abs(v + Math.sin(s * 0.09 + id) * w * 0.25);
      if (h < 0.4 || d > h) return;
      const e = d / h;
      // it cools from its tail, and breaks up as it goes
      if (z > 0.35 && hash2(Math.floor(s / 5), id, 21) < (z - 0.35) * 1.5 - u * 0.3) return;
      if (rot) L.dot(px, py, e > 0.72 && z < 0.7 ? TH_RAY[2] : TH_RAY[0]);
      else L.dot(px, py, TH_RAY[clamp(Math.round((e > 0.8 ? 1 : e > 0.5 ? 3 : e > 0.25 ? 5 : 6) - z * 3.4 + u * 1.2), 0, 6)]);
    });
    return [x1, y1, (x1 - x0) / len, (y1 - y0) / len, z];
  };
  // the light, long and short mixed; then the rot it drags with it, over the top
  for (let i = 0; i < 34; i++) { const h = j => hash2(i, j, seed), long = i % 3 === 0; spike((i + h(1) * 0.9) / 34 * TAU, full * (long ? 0.88 + h(2) * 0.12 : 0.35 + h(2) * 0.35), h(3) < 0.4 ? h(4) * 0.5 : 0, long ? 8 + h(5) * 5 : 5 + h(5) * 4, h(6) * 0.1, false); }
  for (let i = 0; i < 17; i++) {
    const h = j => hash2(i, j, seed + 5), tip = spike((i + h(1) * 0.9) / 17 * TAU, full * (0.6 + h(2) * 0.4), h(3) * 0.55, 4 + h(5) * 3, 0.03 + h(6) * 0.08, true);
    if (tip && tip[4] < 0.75) { thHandPx(L, tip[0], tip[1], tip[2], tip[3], 2.2, 0.9, TH_RAY[2], TH_RAY[4]); thHandPx(L, tip[0], tip[1], tip[2], tip[3], 1.8, 0.9, TH_RAY[0], TH_RAY[4]); }
  }
  if (k < 0.1) for (const [s, c] of [[1, 4], [0.8, 5], [0.62, 6]]) {
    const pts = [];
    for (let i = 0; i < 38; i++) { const a = (i + hash2(i, 8, seed) * 0.6) / 38 * TAU, z = full * 0.42 * s * (1 - k * 5) * (i % 2 ? 0.4 : 0.45 + 0.75 * hash2(i, 9, seed)); pts.push([X + Math.cos(a) * z, Y - 14 + Math.sin(a) * z * 0.75]); }
    L.poly(pts, TH_RAY[c]);
  }
  L.end();
}

const thLight = (T, x, y, v = 1) => T.rays.push({ x, y, z: 0, light: [150 * v, 225 * v, 60 * v], draw() {} });
const thGlow = (g, x, y, u, r, a) => { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, scrX(x, y), scrY(x, y, u), r, '#8fd024', a); g.restore(); };
const thInside = (x, y, m = 16) => (G.room.pit ? (x - PIT.cx) ** 2 + (y - PIT.cy) ** 2 < (PIT.R - m) ** 2 : x > m && y > m && x < G.room.W - m && y < G.room.H - m);

// ---------------------------------------------------------------- Two Abreast

// Each swing looses two bolts, one from each blade, with room for a person between them.
// [when it is swung, how far round he is aiming]
const TH_PAIR = { shots: [[1.5, 0.3], [2.75, -0.3]], gap: 66, wide: 62, speed: 1250 };
function thPairLanes(T, aim, q = 1) {
  const a = T.dir + aim, c = Math.cos(a), n = Math.sin(a), o = T.en.from || { x: T.x, y: T.y };
  return (T.one ? [T.one] : [-1, 1]).map(s => {
    const x = o.x + c * 60 - n * s * TH_PAIR.gap, y = o.y + n * 60 + c * s * TH_PAIR.gap, far = thToWall(x, y, a);
    return { x, y, a, far, ex: x + c * far * q, ey: y + n * far * q };
  }).filter(l => l.far > 20);   // none from past the wall: there would be no floor to mark
}

// ---------------------------------------------------------------- Homecoming

const TH_HOME = { throw: 1.3, land: 2.05, leap: 2.5, call: 3.05, back: 4.35, fly: 0.42, late: 0.16, r: 92, wide: 58 };
// Where the five land: round the middle of the arena, where he leaps to call them. They are in
// art pixels forward and right of where he began. (They don't change, so the move can be learned.)
const TH_HOME_AT = [[-58, -103], [182, -215], [336, 0], [182, 215], [-58, 103]];

// ---------------------------------------------------------------- Reaching

const TH_ROOTS = { plan: 0.72, slam: 1.1, burst: 2.65, run: 0.85, last: 0.85, wide: 52 };
// Veins that branch from where his hands went in, out to the wall. Each is a list of points with how
// far along it they are.
function thRoots(x, y, dir, seed, blocks = []) {
  const out = [], grow = (px, py, base, d, left, forks, id) => {
    let a = base;
    const path = [{ x: px, y: py, d }];
    for (let i = 0; i < left; i++) {
      a = base + (hash2(id, i, seed) - 0.5) * 0.7; // it wanders, but never off into the next one's ground
      const free = v => blocks.every(b => [0.5, 1].every(q => Math.hypot(px + Math.cos(v) * 92 * q - b.x, py + Math.sin(v) * 92 * q - b.y) > b.r + 34));
      if (!free(a)) { const side = id % 2 ? 1 : -1, go = [0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6].map(v => a + v * side).find(free); if (go !== undefined) a = go; }
      const nx = px + Math.cos(a) * 92, ny = py + Math.sin(a) * 92;
      if (!thInside(nx, ny, 10)) { const far = thToWall(px, py, a); path.push({ x: px + Math.cos(a) * far, y: py + Math.sin(a) * far, d: d + far }); break; }
      px = nx; py = ny; d += 92; path.push({ x: px, y: py, d });
      if (forks && i % 3 === 1) grow(px, py, base + 0.62, d, 2 + Math.floor(hash2(id, i, seed + 2) * 3), 0, id * 7 + i + 1);
    }
    out.push(path);
  };
  for (let k = 0; k < 6; k++) grow(x, y, dir + (k + 0.5) / 6 * TAU + (hash2(k, 9, seed) - 0.5) * 0.2, 0, 12, 1, k + 1);
  return out;
}
const thRootsFar = roots => roots.reduce((m, p) => Math.max(m, p[p.length - 1].d), 1);

// ---------------------------------------------------------------- Heavy Heart

const TH_HEART = { grow: 0.7, full: 2.35, burst: 3.05, r: 360, land: 3.75, hit: 120, back: -168 };

const TH_ENERGY = {
  pair: {
    step(T) {
      const E = T.en, P = TH_PAIR;
      E.from = E.from || { x: T.x, y: T.y };
      E.bolts = E.bolts || [];
      P.shots.forEach(([t, aim], i) => {
        if (T.t >= t + 0.06 && !(E.shot > i)) {
          E.shot = i + 1;
          thPairLanes(T, aim).forEach((q, k) => E.bolts.push({ ...q, t: T.t, id: i * 2 + k }));
          Cam.shake(6, 0.2); G.hitstop = 0.04;
        }
      });
      for (const b of E.bolts) {
        const d = (T.t - b.t) * P.speed, x = b.x + Math.cos(b.a) * Math.min(d, b.far), y = b.y + Math.sin(b.a) * Math.min(d, b.far);
        b.got = b.got || new Set();
        // (never from further back than where its line starts)
        if (d < b.far + 40) { const tip = Math.min(d, b.far), back = Math.min(tip, 110), q = tip - back; T.hurt('pair', b.got, [Shape.lane(b.x + Math.cos(b.a) * q, b.y + Math.sin(b.a) * q, b.a, back, P.wide)], b.a); }
        if (d < b.far) {
          thLight(T, x, y);
          if (hash2(Math.floor(T.t * 60), b.id) > 0.5) FX.bitBurst(x, y, 12, 2, { cols: TH_GREEN, speed: 130, up: 200, life: 0.5 });
        } else if (!b.hit) { b.hit = true; thCrack(T, x - Math.cos(b.a) * 24, y - Math.sin(b.a) * 24, 62, 2.2); FX.bitBurst(x, y, 40, 18, { cols: TH_GREEN, speed: 360, up: 340, life: 0.7, ang: b.a + Math.PI, spread: 1.2 }); FX.dust(x, y, 6, b.a + Math.PI, { speed: 220 }); Cam.shake(4, 0.15); }
      }
    },
    ground(g, T) {
      const P = TH_PAIR, polys = (aim, q) => thPairLanes(T, aim).map(l => thLane(l.x, l.y, l.x + Math.cos(l.a) * l.far, l.y + Math.sin(l.a) * l.far, P.wide, q));
      const next = P.shots.findIndex(s => T.t < s[0] + 0.06);
      if (next >= 0) {
        const start = next ? P.shots[next - 1][0] + 0.06 : 0.1;
        thWarnAll(g, q => polys(P.shots[next][1], q), thRamp(T.t, start, P.shots[next][0]));
        if (P.shots[next + 1]) thWarnNext(g, polys(P.shots[next + 1][1], 1));
      }
      // the rest of the way each bolt on the floor still has to go
      const fly = (T.en.bolts || []).map(b => ({ b, d: (T.t - b.t) * P.speed })).filter(q => q.d < q.b.far + 40);
      if (fly.length) thWarnAll(g, () => fly.map(({ b, d }) => { const s = clamp(d - 110, 0, b.far - 10); return thLane(b.x + Math.cos(b.a) * s, b.y + Math.sin(b.a) * s, b.x + Math.cos(b.a) * b.far, b.y + Math.sin(b.a) * b.far, P.wide); }), 1);
      // what they scored into the floor, still hot
      const L = PixLayer.begin(g);
      for (const b of T.en.bolts || []) {
        const age = T.t - b.t, d = Math.min(age * P.speed, b.far), left = 1 - thRamp(age, 0.5, 1.5);
        if (left <= 0) continue;
        const [ax, ay] = thScr(b.x, b.y), [bx, by] = thScr(b.x + Math.cos(b.a) * d, b.y + Math.sin(b.a) * d);
        thStrip(L, ax, ay, bx, by, 4, (x, y, s, v0) => {
          const j = Math.floor(s / 7), v = Math.abs(v0 + (hash2(j, b.id, 102) - 0.5) * 2.6), w = 0.9 + hash2(j, b.id, 103) * 1.7;
          if (v < w + 1 && left * 1.4 > bayer(x, y)) L.dot(x, y, v > w ? TH_RAY[0] : hash2(j, b.id, 104) < left * 0.8 ? TH_RAY[v < 0.7 && left > 0.7 ? 4 : 3] : TH_RAY[1]);
        });
      }
      L.end();
    },
    air(g, T) {
      const P = TH_PAIR, tk = Math.floor(T.t * 30), L = PixLayer.begin(g), lit = [];
      for (const b of T.en.bolts || []) {
        const d = (T.t - b.t) * P.speed;
        if (d > b.far + 280) continue;
        const h = Math.min(d, b.far), z = Math.max(0, d - 300);
        if (h - z < 10) continue;
        const at = r => thScr(b.x + Math.cos(b.a) * r, b.y + Math.sin(b.a) * r, 26), [ax, ay] = at(z), [bx, by] = at(h);
        thBoltPx(L, ax, ay, bx, by, 16, tk, b.id + 3);
        // a hand at the front of each, reaching
        const l = Math.hypot(bx - ax, by - ay) || 1;
        if (d < b.far) thHandPx(L, bx, by, (bx - ax) / l, (by - ay) / l, 1.5, 0.8);
        lit.push([b.x + Math.cos(b.a) * h, b.y + Math.sin(b.a) * h]);
      }
      L.end();
      for (const [x, y] of lit) thGlow(g, x, y, 26, 80, 0.3);
    },
  },

  home: {
    step(T) {
      const E = T.en, H = TH_HOME;
      E.orbs = E.orbs || TH_HOME_AT.map(([f, s], i) => ({ ...T.spot(f, s), i }));
      if (T.t >= H.throw && !E.from) E.from = E.orbs.map((o, i) => { const J = T.rig.J, p = J.chest; return { x: p.x + (i - 2) * 14, y: p.y, u: p.u + 70 }; });
      for (const o of E.orbs) {
        const land = H.land + o.i * 0.05, go = H.back + o.i * H.late;
        if (T.t >= land && !o.down) { o.down = true; T.hurt('orbs', new Set(), [Shape.circle(o.x, o.y, H.r)]); thCrack(T, o.x, o.y, 46, 4); FX.bitBurst(o.x, o.y, 10, 12, { cols: TH_GREEN, speed: 240, up: 260, life: 0.6 }); FX.ring(o.x, o.y, 20, H.r, '#a6e030', 0.25, 5); Cam.shake(3, 0.12); }
        if (T.t > land && T.t < go) thLight(T, o.x, o.y, 0.6 + 0.3 * thRamp(T.t, H.call, H.back));
        if (o.cut) { o.home = true; continue; }
        if (T.t >= go && T.t < go + H.fly) { const k = thRamp(T.t, go, go + H.fly); T.hurt('home', o.got = o.got || new Set(), [Shape.lane(lerp(o.x, T.x, Math.max(0, k * k - 0.3)), lerp(o.y, T.y, Math.max(0, k * k - 0.3)), angTo(o, T), dist(o, T) * Math.min(k * k, 0.3), H.wide)], angTo(o, T)); thLight(T, lerp(o.x, T.x, k), lerp(o.y, T.y, k)); }
        if (T.t >= go + H.fly && !o.home) { o.home = true; const p = T.head(); FX.bitBurst(p.x, p.y, p.u, 14, { cols: TH_GREEN, speed: 320, up: 260, life: 0.6 }); T.rig.flinch(Math.atan2(T.y - o.y, T.x - o.x), 150); Cam.shake(6, 0.15); G.hitstop = 0.03; }
      }
    },
    ground(g, T) {
      const E = T.en, H = TH_HOME;
      if (!E.orbs) return;
      if (T.t < H.land + 0.2) { const left = E.orbs.filter(o => !o.down); if (left.length) thWarnAll(g, q => left.map(o => thDisc(o.x, o.y, H.r * q)), thRamp(T.t, 0.35, H.land)); }
      // then every way home, to wherever he is now
      if (T.t > H.call) { const left = E.orbs.filter(o => !o.home); if (left.length) thWarnAll(g, q => left.map(o => thLane(o.x, o.y, T.x, T.y, H.wide, q)), thRamp(T.t, H.call, H.back)); }
      // a thread joins each to him
      if (T.t > H.land && T.t < H.back + 0.5) {
        const L = PixLayer.begin(g), tk = Math.floor(T.t * 30), hot = T.t > H.call;
        for (const o of E.orbs) if (o.down && !o.home) {
          const [ax, ay] = thScr(o.x, o.y), [bx, by] = thScr(T.x, T.y);
          thStrip(L, ax, ay, bx, by, hot ? 1.6 : 0.9, (x, y, s, v) => { const on = ((s - tk * (hot ? 9 : 2)) % 22 + 22) % 22; if (on < (hot ? 14 : 5)) L.dot(x, y, TH_RAY[hot ? (Math.abs(v) < 0.7 ? 5 : 3) : 2]); });
        }
        L.end();
      }
    },
    air(g, T) {
      const E = T.en, H = TH_HOME, tk = Math.floor(T.t * 15), fast = Math.floor(T.t * 30);
      if (!E.orbs || !E.from) return;
      const L = PixLayer.begin(g), lit = [];
      for (const o of [...E.orbs].sort((a, b) => a.y - b.y)) {
        const start = H.throw + o.i * 0.03, land = H.land + o.i * 0.05, go = H.back + o.i * H.late;
        if (T.t < start || o.home) continue;
        if (T.t < land) {
          // thrown: a high arc, with a tail
          const f = E.from[o.i], at = k => { const x = lerp(f.x, o.x, k), y = lerp(f.y, o.y, k), u = lerp(f.u, 16, k) + 230 * 4 * k * (1 - k) * 0.5; return thScr(x, y, u); };
          const k = thRamp(T.t, start, land), [x, y] = at(k), [px, py] = at(Math.max(0, k - 0.12));
          thBoltPx(L, px, py, x, y, 6, fast, o.i + 5); thMotePx(L, x, y, 8, fast, o.i, 2);
        } else if (T.t < go) {
          // it beats where it lies, and strains toward him once he calls
          const call = thRamp(T.t, H.call, H.back), beat = Math.max(0, Math.sin(T.t * (6 + call * 12) + o.i)), d = dist(o, T) || 1, pull = call * (6 + beat * 6);
          const [x, y] = thScr(o.x + (T.x - o.x) / d * pull, o.y + (T.y - o.y) / d * pull, 17 + beat * 5);
          thMotePx(L, x, y, 10 + beat * 2 + call * 2.5, tk, o.i, 5);
          lit.push([o.x, o.y, 18, 60 + beat * 30, 0.2 + call * 0.15]);
        } else {
          const k = thRamp(T.t, go, go + H.fly), e = k * k, p = T.head(), at = q => thScr(lerp(o.x, p.x, q), lerp(o.y, p.y, q), lerp(17, p.u, q ** 5)), [x, y] = at(e), [px, py] = at(Math.max(0, e - 0.42));
          thBoltPx(L, px, py, x, y, 13, fast, o.i + 5); thMotePx(L, x, y, 10, fast, o.i, 3);
          lit.push([lerp(o.x, p.x, e), lerp(o.y, p.y, e), 30, 90, 0.35]);
        }
      }
      L.end();
      for (const q of lit) thGlow(g, ...q);
    },
  },

  roots: {
    step(T, dt) {
      const E = T.en, R = TH_ROOTS;
      thHandFling(T, dt);
      // The floor is worked out a little at a time once he has picked his spot. All of it in one go, as he lands,
      // would be felt. (If he is turned after all, it starts again.)
      const plan = () => { const at = T.spot(58, 0), dir = T.dir + (T.real ? Math.PI / 6 : 0), roots = thRoots(at.x, at.y, dir, T.seed || 31, T.blocks), far = thRootsFar(roots); return { at, dir, seed: T.seed, roots, far, work: thFissureWork(roots, at, far, R.wide, 61), floor: null }; };
      const fits = p => p && p.seed === T.seed && dist(p.at, T.spot(58, 0)) < 0.5 && Math.abs(angDiff(p.dir, T.dir + (T.real ? Math.PI / 6 : 0))) < 0.001;
      const on = n => { for (let i = 0; i < n && !E.plan.floor; i++) { const r = E.plan.work.next(); if (r.done) E.plan.floor = r.value; } };
      if (!E.roots && T.t > R.plan) { if (!fits(E.plan)) E.plan = plan(); on(T.t >= R.slam ? 1e6 : 4); }
      if (!E.roots && T.t >= R.slam) {
        E.slam = T.t; E.at = E.plan.at; E.roots = E.plan.roots; E.far = E.plan.far; E.floor = E.plan.floor; E.arms = [];
        let id = 0;
        E.roots.forEach(p => { for (let i = 0; i + 1 < p.length; i++) {
          const q = 0.35 + 0.4 * hash2(i, p.length, 96), a = p[i], b = p[i + 1], d = lerp(a.d, b.d, q);
          if (d < 50) continue;
          id++;
          E.arms.push({ x: lerp(a.x, b.x, q) + (hash2(id, 3, 97) - 0.5) * 26, y: lerp(a.y, b.y, q) + (hash2(id, 4, 97) - 0.5) * 26, d, id, h: 20 + hash2(id, 5, 97) * 14 });
        } });
      }
      if (!E.roots) return;
      // the cracks tear outward in lurches, and the floor shakes with each
      const torn = thTorn(T.t - E.slam), before = thTorn(T.t - dt - E.slam);
      if (torn > before) { thFloorTear(T, E.floor, before, torn); if (T.t - E.slam > 0.1) Cam.shake(9, 0.16); }
      if (T.t - E.slam < 0.4) thLight(T, E.at.x, E.at.y, 1.6 * (1 - (T.t - E.slam) / 0.4));
      const front = thRamp(T.t, R.burst, R.burst + R.run) * E.far, was = thRamp(T.t - dt, R.burst, R.burst + R.run) * E.far;
      if (front > was) for (const a of E.arms) if (a.d > was && a.d <= front) {
        FX.bitBurst(a.x, a.y, 6, 3, { cols: TH_ROCK_BITS[a.id % 3], speed: 150, up: 380, life: 0.7 });
        if (a.id % 2) { FX.bitBurst(a.x, a.y, 8, 2, { cols: TH_GREEN, speed: 130, up: 300, life: 0.5 }); FX.dust(a.x, a.y, 2, null, { speed: 130, up: 120, size: 9 }); }
      }
      if (front > 0 && front < E.far + 1 && T.t < R.burst + R.run + dt * 2) {
        E.got = E.got || new Set();
        const near = [];
        for (const p of E.roots) for (let i = 0; i + 1 < p.length; i++) {
          const a = p[i], b = p[i + 1], lo = Math.max(a.d, front - 90), hi = Math.min(b.d, front);
          if (lo >= hi) continue;
          const at = d => ({ x: lerp(a.x, b.x, (d - a.d) / (b.d - a.d)), y: lerp(a.y, b.y, (d - a.d) / (b.d - a.d)) }), u = at(lo), v = at(hi);
          near.push(Shape.lane(u.x, u.y, angTo(u, v), hi - lo, R.wide));
        }
        T.hurt('roots', E.got, near);
      }
      if (front > was) Cam.shake(6, 0.12);
      // its light runs out along them
      if (T.t < R.burst + R.run + 0.4) { let n = 0; for (const p of E.roots) for (const q of p) if (n < 7 && q.d > 0 && Math.abs(q.d - (T.t < R.burst ? thRamp(T.t, R.slam, R.burst) * E.far * 0.9 : front)) < 60) { thLight(T, q.x, q.y, T.t < R.burst ? 0.5 : 1); n++; } thLight(T, E.at.x, E.at.y); }
    },
    ground(g, T) {
      const E = T.en, R = TH_ROOTS;
      // (still lit through the pause as he hits the floor)
      const tk = Math.floor(T.t * 30);
      if (T.t < R.slam + 0.02) { const p = T.spot(58, 0), [X, Y] = thScr(p.x, p.y), k = thRamp(T.t, 0, R.slam), dx = Math.round(X), dy = Math.round(Y); thEmber(g, thSlamLit(110), { fill: k, far: 110, dx, dy, tick: tk, flat: true }); thStrain(g, dx, dy, smooth(k), tk); }
      if (!E.roots) return;
      const age = T.t - E.slam, end = R.burst + R.run, front = T.t < R.burst ? -1 : (T.t - R.burst) / R.run * E.far;
      // the light goes out behind the hands, once they can't hit there any more
      if (T.t < end) thEmber(g, E.floor.lit, { fill: thRamp(T.t, R.slam, R.burst), far: E.far, gone: front - 120, tick: tk });
      thShock(g, E.at, age);
      const left = 1 - thRamp(T.t, end + 0.5, end + 1.6);
      if (left <= 0) return;
      thDrawFissures(g, E.floor, { torn: thTorn(age) * E.far, hot: thRamp(T.t, R.slam + 0.3, R.burst), front, left, tick: tk });
      thCrater(g, E.floor, age, left);
      thHandGlow(g, T);
      thBuried(g, T, false, left);
      this.arms(g, T, a => a.y <= T.y);
    },
    arms(g, T, which) {
      const E = T.en, R = TH_ROOTS, tk = Math.floor(T.t * 15);
      if (!E.arms || T.t < R.burst) return;
      const L = PixLayer.begin(g);
      for (const a of E.arms.filter(which).sort((p, q) => p.y - q.y)) {
        const age = T.t - (R.burst + a.d / E.far * R.run), up = Math.min(1.12 * easeOut(thRamp(age, 0, 0.1)), 1.12 - 0.12 * thRamp(age, 0.1, 0.22)) * (1 - smooth(thRamp(age, R.last * 0.6, R.last)));
        if (age <= 0 || up <= 0) continue;
        const [x, y] = thScr(a.x, a.y);
        if (x < L.ox - 24 || x > L.ox + L.vw + 24 || y < L.oy - 8 || y > L.oy + L.vh + 64) continue;
        // it comes up through the floor: a ragged hole, with what it broke pushed up round it
        for (let j = 0; j < 7; j++) {
          const v = (j + hash2(a.id, j, 99) * 0.8) / 7 * TAU, q = 7.5 + hash2(a.id, j, 100) * 2.5, X = x + Math.cos(v) * q, Y = y + Math.sin(v) * q * 0.56, w = 1.4 + hash2(a.id, j, 101) * 1.8;
          L.oval(X, Y + 1, w, 1.4, TH_ROCK[0]); L.oval(X, Y, w, 1.1, TH_ROCK[3]); L.row(Math.round(X - w * 0.5), Math.round(Y - 1), Math.ceil(w), TH_ROCK[5]);
        }
        // and what runs off it, round that
        const wet = thRamp(age, 0.1, 0.5) * (1 - thRamp(age, R.last * 0.8, R.last));
        for (const [q, col] of [[1, TH_RAY[1]], [0, TH_RAY[0]]]) for (let j = 0; j < 3; j++) { const v = hash2(a.id, j, 103) * TAU, w = (2 + 2.6 * hash2(a.id, j, 104)) * wet; if (w > 0.7) L.oval(x + Math.cos(v) * 10, y + Math.sin(v) * 5.5, w + q, w * 0.55 + q, col); }
        L.oval(x, y, 7, 3.8, TH_RAY[0]);
        if (age < 0.12) L.oval(x, y, 5 * (1 - age / 0.12) + 1, 2.4, TH_RAY[4]);
        const tips = [];
        thArmPx(L, Math.round(x), Math.round(y), a.h * up, tk, a.id, TH_RAY, tips);
        if (up > 0.5) {
          const now = Math.floor(T.t * 20) / 20, floor = Math.round(y) + 2;
          // (tips: wrist, forearm, then four fingers and a thumb. The longest strings are off the outer two)
          const ends = tips.slice(2).sort((p, q) => p[0] - q[0]);
          [[ends[0], 17], [ends[4], 17], [ends[1 + a.id % 3], 9], [tips[1], 9]].forEach(([q, long], j) => thDripPx(L, q[0] + (j === 0 ? -1 : j === 1 ? 1 : 0), q[1] + 1, floor, long, age * 1.5 + 0.35, a.id * 7 + j, TH_RAY[3]));
          thReekPx(L, x + (tips[0][0] - x), tips[0][1] - 4, 4, 18, now, a.id);
        }
      }
      L.end();
    },
    air(g, T) {
      thHandRot(g, T);
      if (T.en.floor) thBuried(g, T, true, 1);
      this.arms(g, T, a => a.y > T.y);
    },
  },

  heart: {
    step(T) {
      const E = T.en, H = T.act.heart || TH_HEART;
      E.at = E.at || T.spot(0, 0);
      if (T.t >= H.burst && !E.gone) {
        E.gone = true; T.hurt(H.name || 'heart', new Set(), [Shape.circle(E.at.x, E.at.y, H.r)]); FX.ring(E.at.x, E.at.y, 60, H.r, '#e2ff74', 0.3, 14); thCrack(T, E.at.x, E.at.y, 210, 3.4); thCrack(T, E.at.x + 20, E.at.y - 12, 130, 3.4);
        FX.bitBurst(E.at.x, E.at.y, 40, 90, { cols: TH_GREEN, speed: 640, up: 520, life: 1 }); FX.dust(E.at.x, E.at.y, 22, null, { speed: 420, size: 13, up: 200, life: 1 });
        for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.2, r = 110 + hash2(i, 99) * 190; T.pools.push({ x: E.at.x + Math.cos(a) * r, y: E.at.y + Math.sin(a) * r, r: 8 + hash2(i, 100) * 12, t: 0, life: 4.5, id: i + 40 }); }
        Cam.shake(18, 0.6); Cam.punch(0.07); G.hitstop = 0.12;
      }
      if (T.t >= H.land && !E.landed) { E.landed = true; const to = T.spot(H.back, 0); T.hurt('crash', new Set(), [Shape.circle(to.x, to.y, H.hit)]); }
      const k = T.t < H.burst ? thRamp(T.t, H.grow, H.full) : 0;
      if (k > 0) thLight(T, T.x, T.y, 0.4 + k * 0.6);
      const b = thRamp(T.t, H.burst, H.burst + 0.5);
      if (b > 0 && b < 1) { thLight(T, E.at.x, E.at.y); for (let i = 0; i < 5; i++) thLight(T, E.at.x + Math.cos(i / 5 * TAU) * 190, E.at.y + Math.sin(i / 5 * TAU) * 190, 1 - b); }
    },
    ground(g, T) {
      const E = T.en, H = T.act.heart || TH_HEART;
      if (!E.at) return;
      const to = T.spot(H.back, 0);
      if (T.t < H.burst) { thWarnAll(g, q => [thDisc(E.at.x, E.at.y, H.r * q)], thRamp(T.t, 0.2, H.burst)); thWarnNext(g, [thDisc(to.x, to.y, H.hit)]); }
      else if (T.t < H.land) thWarnAll(g, q => [thDisc(to.x, to.y, H.hit * q)], thRamp(T.t, H.burst, H.land));
    },
    air(g, T) {
      const E = T.en, H = T.act.heart || TH_HEART, o = T.rig.spr && T.rig.spr.orb;
      // light gets out between his arms
      if (o && T.t > H.grow + 0.5 && T.t < H.burst) {
        const [bx, by] = thScr(T.x, T.y, T.z), X = Math.round(bx) + o.q.x, Y = Math.round(by) + o.q.y, L = PixLayer.begin(g), tk = Math.floor(T.t * 20), hot = thRamp(T.t, H.grow + 0.5, H.burst);
        for (let i = 0; i < 9; i++) {
          const on = hash2(i, tk >> 1, 101);
          if (on > 0.25 + hot * 0.65) continue;
          const a = i / 9 * TAU + Math.sin(T.t * 1.3 + i * 2) * 0.3, r0 = o.R * 0.9, r1 = r0 + 12 + hot * 46 * (0.5 + on), c = Math.cos(a), n = Math.sin(a);
          thStrip(L, X + c * r0, Y + n * r0, X + c * r1, Y + n * r1, 1.5 + hot * 2, (x, y, s, v) => { const k = 1 - s / (r1 - r0); if (Math.abs(v) < (1.5 + hot * 2) * (0.35 + 0.65 * (1 - k)) && k * 1.5 > bayer(x, y)) L.dot(x, y, TH_RAY[k > 0.6 ? 5 : k > 0.3 ? 4 : 3]); });
        }
        L.end();
      }
      if (E.at && E.gone) {
        const k = thRamp(T.t, H.burst, H.burst + 0.7);
        thBlastPx(g, E.at.x, E.at.y, H.r, Math.max(0.02, k), 7);
        if (k < 1) thGlow(g, E.at.x, E.at.y, 30, 360, 0.22 * (1 - k) ** 2);
      }
    },
  },
};

// How big the orb he hugs is: it grows in throbs, and he crushes it smaller before it goes off.
function thHeartSize(t, H = TH_HEART) {
  if (t < H.grow || t >= H.burst) return 0;
  if (t < H.full) { const n = thRamp(t, H.grow, H.full) * 5, i = Math.floor(n), f = n - i; return 0.15 + (H.big || 0.6) * (i + smooth(clamp(f * 2.4, 0, 1)) + 0.4 * Math.sin(Math.PI * clamp(f * 1.5, 0, 1))) / 5; }
  return lerp(0.15 + (H.big || 0.6), 0.52, easeOut(thRamp(t, H.full, H.full + 0.3))) + 0.04 * Math.sin(t * 60);
}

'use strict';
// What Reaching does to the floor. His arms go through it: the slabs round them tip up out of a crater,
// and cracks tear out from it to the wall. What is under there lights the stone from below, and that
// light is the warning.
//
// All of it is worked out once, as lists of pixels, and then only coloured. Distances along a crack are
// in ground units from where his arms went in.

const TH_ROCK = ['#0a0e11', '#161d21', '#263034', '#39464a', '#54625f', '#7d8b80', '#a9b59f'].map(PK);
const TH_ROCK_BITS = [['#a9b59f', '#54625f', '#161d21'], ['#7d8b80', '#39464a', '#0a0e11'], ['#54625f', '#263034', '#0a0e11']];
// the light on the stone, from the edge of it in to the crack
const TH_EMBER = [[74, 4, 14, 124], [100, 6, 16, 138], [130, 9, 18, 150], [162, 14, 22, 162], [200, 26, 28, 176], [240, 70, 52, 192]].map(c => packRGB(...c));
const TH_LIP = [packRGB(196, 30, 34, 215), packRGB(120, 12, 20, 190)], TH_FAINT = [packRGB(110, 8, 18, 104), packRGB(110, 8, 18, 70)];

const TH_FLICK = Array.from({ length: 256 }, (_, i) => hash2(i, 3, 23));

const thGround = (X, Y) => [(X + 0.5) / ART_S, (Y + 0.5) / (ART_S * TILT)];
// how far the edge of the light is chipped outward here, in ground units. (Never inward: all that can
// be hit is lit.)
const thChip = (X, Y, seed) => hash2(Math.floor((X + Math.floor(Y / 3) * 2) / 5), Math.floor(Y / 3), seed) * 9;

// A patch of lit floor. cover(X, Y, put) is called by the builder for each pixel: lo and hi are how far
// along it is (there are two where cracks overlap), side is 0 in the middle and 1 at its edge.
class ThLit {
  constructor(x0, y0, x1, y1) {
    Object.assign(this, { x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 });
    const n = this.w * this.h;
    this.side = new Float32Array(n).fill(9); this.lo = new Float32Array(n).fill(1e9); this.hi = new Float32Array(n).fill(-1);
  }
  put(X, Y, side, d) {
    const x = X - this.x0, y = Y - this.y0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    if (side < this.side[i]) this.side[i] = side;
    if (d < this.lo[i]) this.lo[i] = d;
    if (d > this.hi[i]) this.hi[i] = d;
  }
  // Lists its pixels: where each is, its place here, whether it's at the edge, and two steady random numbers.
  done() { for (const _ of this.listing()) void _; return this; }
  *listing() {
    const list = [], { w, h, side } = this, out = (x, y) => x < 0 || y < 0 || x >= w || y >= h || side[y * w + x] > 1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (side[i] > 1) continue;
        const X = x + this.x0, Y = y + this.y0;
        list.push(X, Y, i, out(x - 1, y) || out(x + 1, y) || out(x, y - 1) || out(x, y + 1) ? 1 : 0, hash2(X >> 1, Y >> 1, 17) * 255 | 0, hash2(X >> 2, Y >> 2, 23) * 255 | 0);
      }
      if (y % 24 === 23) yield;
    }
    this.px = Int32Array.from(list);
  }
  // Whether this pixel is lit. (dx, dy): how far the patch has been moved. gone: what is nearer than this has passed
  at(X, Y, dx = 0, dy = 0, gone = -1) {
    const x = X - dx - this.x0, y = Y - dy - this.y0;
    return x >= 0 && y >= 0 && x < this.w && y < this.h && this.side[y * this.w + x] <= 1 && this.hi[y * this.w + x] >= gone;
  }
}

// Draws one. o: fill (how far the heat has got, 0 to 1), far (how far there is to go), gone, tick, dx, dy
function thEmber(g, F, o) {
  const L = PixLayer.begin(g), { px, side, lo, hi } = F, dx = o.dx || 0, dy = o.dy || 0, heat = o.fill * (o.far + 20), gone = o.gone === undefined ? -1 : o.gone;
  // just before it goes off, it beats
  const beat = o.fill > 0.8 ? 0.16 + 0.16 * Math.sin((o.fill - 0.8) * 5 * TAU * 2) : 0;
  const when = Math.floor(o.tick / 5) * 37;
  for (let p = 0; p < px.length; p += 6) {
    const X = px[p] + dx, Y = px[p + 1] + dy, i = px[p + 2];
    if (X < L.ox || Y < L.oy || X >= L.ox + L.vw || Y >= L.oy + L.vh || hi[i] < gone) continue;
    if (px[p + 3]) { L.dot(X, Y, TH_LIP[px[p + 4] < 102 ? 1 : 0]); continue; }
    const b = bayer(X, Y), ahead = lo[i] - heat;
    if (ahead > 0) { L.dot(X, Y, TH_FAINT[b < 0.5 ? 0 : 1]); continue; }
    // hottest by the crack, and where the heat has just got to. It creeps and flickers in patches
    const v = (o.flat ? 0.9 : (1 - side[i]) ** 1.6 * 3.1) + o.fill * 1.2 + beat * 3 + (ahead > -22 ? 1.2 : 0) + (TH_FLICK[(px[p + 5] + when) & 255] - 0.5) * 0.7 + b - 0.5;
    L.dot(X, Y, TH_EMBER[clamp(Math.floor(v), 0, 5)]);
  }
  L.end();
}

// The round patch his arms come down on, from its own middle, and how the floor starts to give under it.
let thDiscLit = null, thDiscCrack = null;
function thStrain(g, dx, dy, k, tick) {
  thDiscCrack = thDiscCrack || thFissures(Array.from({ length: 7 }, (_, i) => { const a = i / 7 * TAU + hash2(i, 1, 33), p = [[0, 0]]; for (const d of [40, 74, 106]) { const v = a + (hash2(i, d, 33) - 0.5) * 0.7, [x, y] = p[p.length - 1]; p.push([x + Math.cos(v) * 35, y + Math.sin(v) * 35]); } return p.map(([x, y], j) => ({ x, y, d: j * 35 })); }), { x: 0, y: 0 }, 106, 8, 33, 0.3);
  thDrawFissures(g, thDiscCrack, { torn: k * 112, hot: k * 0.5, front: -1, left: 1, tick, dx, dy });
}
function thSlamLit(r) {
  if (thDiscLit) return thDiscLit;
  const R = Math.ceil((r + 12) * ART_S), F = new ThLit(-R, -R, R, R);
  for (let Y = -R; Y <= R; Y++) for (let X = -R; X <= R; X++) { const [x, y] = thGround(X, Y), d = Math.hypot(x, y), m = r + 3 + thChip(X, Y, 5); if (d <= m) F.put(X, Y, d / m, d); }
  return (thDiscLit = F.done());
}

// ---------------------------------------------------------------- the cracks

// roots: from thRoots. wide: how wide they hit. It takes long enough to be felt, so thFissureWork can be
// done a little at a time; its last value is the same as what thFissures gives.
function thFissures(...a) { const w = thFissureWork(...a); for (;;) { const r = w.next(); if (r.done) return r.value; } }
function* thFissureWork(roots, at, far, wide, seed, thick = 1) {
  const all = roots.flat(), [X0, Y0] = thScr(Math.min(...all.map(q => q.x)), Math.min(...all.map(q => q.y))), [X1, Y1] = thScr(Math.max(...all.map(q => q.x)), Math.max(...all.map(q => q.y)));
  const F = new ThLit(Math.floor(X0) - 30, Math.floor(Y0) - 24, Math.ceil(X1) + 30, Math.ceil(Y1) + 24), reach = wide / 2 + 13, half = wide / 2 + 3;
  for (const path of roots) for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i], b = path[i + 1], l = b.d - a.d || 1, ux = (b.x - a.x) / l, uy = (b.y - a.y) / l, tip = i + 2 === path.length;
    const [ax, ay] = thScr(Math.min(a.x, b.x) - reach, Math.min(a.y, b.y) - reach), [bx, by] = thScr(Math.max(a.x, b.x) + reach, Math.max(a.y, b.y) + reach);
    for (let Y = Math.floor(ay); Y <= by; Y++) for (let X = Math.floor(ax); X <= bx; X++) {
      const [x, y] = thGround(X, Y), s = (x - a.x) * ux + (y - a.y) * uy, c = clamp(s, 0, l), ex = x - a.x - ux * c, ey = y - a.y - uy * c, dd = ex * ex + ey * ey;
      if (dd > (half + 9) * (half + 9)) continue;
      const d = Math.sqrt(dd), chip = d > half || (tip && s > l) ? thChip(X, Y, seed) : 0;
      // (it breaks off at its end; it doesn't round off)
      if (d > half + chip || (tip && s > l + 2 + chip) || !thInside(x, y, -14)) continue;
      F.put(X, Y, Math.min(1, d / (half + 4)), a.d + c);
    }
    yield;
  }
  yield* F.listing();

  // the cracks themselves: jagged, and narrower further out. 1 the dark in them, 2 the light deep in it,
  // 3 a hair-thin one
  const n = F.w * F.h, kind = new Uint8Array(n), along = new Float32Array(n), chips = [];
  const set = (X, Y, k, d) => {
    X = Math.round(X) - F.x0; Y = Math.round(Y) - F.y0;
    if (X < 1 || Y < 1 || X >= F.w - 1 || Y >= F.h - 1) return;
    const i = Y * F.w + X;
    if (k === 3 ? kind[i] : kind[i] === 2) return;
    if (!kind[i] || d < along[i]) along[i] = d;
    kind[i] = k;
  };
  const walk = (p, q, fn) => { const m = Math.max(1, Math.ceil(Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])) * 1.5)); for (let j = 0; j <= m; j++) fn(lerp(p[0], q[0], j / m), lerp(p[1], q[1], j / m), j / m); };
  let id = 0;
  for (const path of roots) for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i], b = path[i + 1], l = b.d - a.d || 1, ux = (b.x - a.x) / l, uy = (b.y - a.y) / l, N = Math.max(2, Math.round(l / 19)), pts = [];
    id++;
    for (let j = 0; j <= N; j++) {
      const q = j / N, off = j && j < N ? ((j + id) % 2 ? 1 : -1) * (2 + hash2(id, j, seed) * 8) : 0, s = q * l + (j && j < N ? (hash2(id, j, seed + 1) - 0.5) * 8 : 0);
      pts.push([...thScr(a.x + ux * s - uy * off, a.y + uy * s + ux * off), a.d + q * l]);
    }
    for (let j = 0; j < N; j++) {
      const p = pts[j], q = pts[j + 1], d = p[2], w = lerp(2.7, 0.7, Math.min(1, d / far * 1.25)) * (0.75 + hash2(id, j, seed + 2) * 0.55) * thick;
      walk(p, q, (X, Y, k) => {
        const D = lerp(d, q[2], k), r = Math.max(0.5, w);
        for (let y = -Math.round(r * 0.75); y <= Math.round(r * 0.75); y++) for (let x = -Math.round(r * 0.8); x <= Math.round(r * 0.8); x++) set(X + x, Y + y, 1, D);
      });
      walk(p, q, (X, Y, k) => { const D = lerp(d, q[2], k); set(X, Y + (w > 1.7 ? 1 : 0), 2, D); if (w > 1.7) set(X + 1, Y + 1, 2, D); });
      const roll = hash2(id, j, seed + 3);
      if (roll < 0.5) {
        const dir = Math.atan2(q[1] - p[1], q[0] - p[0]) + (roll < 0.25 ? 1 : -1) * (0.6 + roll * 1.4), len = (5 + hash2(id, j, seed + 4) * 10) * (1 - d / far * 0.5), turn = dir + (hash2(id, j, seed + 5) - 0.5) * 1.6;
        const m = [p[0] + Math.cos(dir) * len * 0.6, p[1] + Math.sin(dir) * len * 0.45];
        walk(p, m, (X, Y) => set(X, Y, 3, d)); walk(m, [m[0] + Math.cos(turn) * len * 0.5, m[1] + Math.sin(turn) * len * 0.4], (X, Y) => set(X, Y, 3, d));
      }
      // bits of slab it has levered up
      const c = hash2(id, j, seed + 6);
      if (d > 120 && c < 0.24 * (1 - d / far * 0.5)) chips.push({ x: p[0] + (c < 0.11 ? -1 : 1) * (w + 4), y: p[1] + (hash2(id, j, seed + 7) - 0.5) * 3, w: 2.4 + hash2(id, j, seed + 8) * 2.8, way: c < 0.11 ? -1 : 1, d, id: id * 9 + j });
    }
    if (id % 4 === 0) yield;
  }
  // its far side shows a little wall, and its near side a lit edge
  const list = [];
  for (let y = 1; y < F.h - 1; y++) for (let x = y % 24 ? 1 : (yield, 1); x < F.w - 1; x++) {
    const i = y * F.w + x, k = kind[i], up = kind[i - F.w], X = x + F.x0, Y = y + F.y0;
    if (k) list.push(X, Y, k === 1 && (!up || up === 3) && kind[i + F.w] && kind[i + F.w] !== 3 ? 4 : k, Math.round(along[i]));
    else if (up === 1 || up === 2) list.push(X, Y, 5, Math.round(along[i - F.w]));
  }
  return { lit: F, crack: Int32Array.from(list), chips: chips.sort((p, q) => p.y - q.y), at, far, seed };
}

// How far the cracks have torn: in three lurches.
const TH_TEAR = [[0, 0.06, 0.3], [0.15, 0.07, 0.64], [0.31, 0.08, 1]];
function thTorn(t) {
  let was = 0, v = 0;
  for (const [at, dur, to] of TH_TEAR) { if (t < at) break; v = lerp(was, to, easeOut(clamp((t - at) / dur, 0, 1))); was = to; }
  return v;
}

// o: torn (how far they reach), hot (0 to 1), front (how far out the hands have come up), left (1 to 0 as it all
// fades), tick
function thDrawFissures(g, B, o) {
  const L = PixLayer.begin(g), C = B.crack, S = TH_ROCK, dx = o.dx || 0, dy = o.dy || 0, inView = (X, Y, m) => X >= L.ox - m && Y >= L.oy - m && X < L.ox + L.vw + m && Y < L.oy + L.vh + m;
  for (let p = 0; p < C.length; p += 4) {
    const X = C[p] + dx, Y = C[p + 1] + dy, k = C[p + 2], d = C[p + 3];
    if (d > o.torn || !inView(X, Y, 0) || o.left < bayer(X, Y)) continue;
    if (k === 1) L.dot(X, Y, TH_RAY[0]);
    else if (k === 3) L.dot(X, Y, S[0]);
    else if (k === 4) L.dot(X, Y, S[hash2(X, Y, 3) < 0.35 ? 3 : 2]);
    else if (k === 5) L.dot(X, Y, S[hash2(X >> 1, Y, 4) < 0.25 ? 5 : hash2(X >> 1, Y, 4) < 0.7 ? 4 : 3]);
    else {
      // what is down there. It only shows in places, until it is about to come up
      const past = o.front - d, lit = past > 0 ? 5.4 - past / 46 : o.hot * 3.4 - 0.5 + Math.sin(d * 0.03 - o.tick * 0.16) * 0.5;
      L.dot(X, Y, TH_RAY[clamp(Math.floor(lit + hash2(X >> 1, Y >> 1, 8) * 1.2), 0, 6)]);
    }
  }
  for (const c of B.chips) {
    if (c.d > o.torn || !inView(c.x, c.y, 16) || o.left < hash2(c.id, 5, 2)) continue;
    const past = (o.front - c.d) / 760, hop = past > 0 && past < 0.34 ? Math.sin(past / 0.34 * Math.PI) * (6 + hash2(c.id, 2, 3) * 8) : o.hot > 0.72 && !((o.tick + c.id) % 3) ? 1 : 0;
    const x = c.x, y = c.y - hop, w = c.w, t = c.way * 1.6;
    if (hop > 1.5) L.oval(x, c.y + 2, w * 0.8, 1.2, S[0]);
    polySpans([[x - w, y - t], [x + w, y + t], [x + w, y + t + 3], [x - w, y - t + 3]], (Y, a, b) => L.row(a, Y, b - a, S[1]));
    polySpans([[x - w, y - t], [x - w * 0.4, y - t - 2.6], [x + w * 1.1, y + t - 2.4], [x + w, y + t]], (Y, a, b) => L.row(a, Y, b - a, S[3]));
    L.line(x - w * 0.4, y - t - 2.6, x + w * 1.1, y + t - 2.4, S[5]);
  }
  L.end();
}

// ---------------------------------------------------------------- the crater

// Where his arms went in. The middle has caved in, and the slabs round it have tipped up: their outer edges
// stand clear of the floor. They jump as it hits, then drop back.
function thCrater(g, B, age, left) {
  const L = PixLayer.begin(g), S = TH_ROCK, [cx, cy] = thScr(B.at.x, B.at.y), R = 33, seed = B.seed;
  const X0 = Math.round(cx), Y0 = Math.round(cy);
  for (let y = -Math.ceil(R * TILT); y <= R * TILT; y++) for (let x = -R; x <= R; x++) {
    const a = Math.atan2(y / TILT, x), d = Math.hypot(x, y / TILT) / R, rim = 0.8 + 0.2 * hash2(Math.floor((a + 4) * 4), 1, seed);
    if (d > rim || left < bayer(X0 + x, Y0 + y)) continue;
    const step = Math.floor((d / rim) * 4 + (hash2((X0 + x) >> 2, (Y0 + y) >> 1, seed) - 0.5) * 1.1);
    // the far side of the bowl is turned toward us, so it catches more light
    L.dot(X0 + x, Y0 + y, d < 0.16 ? TH_RAY[0] : S[clamp(step - 1 + (y < -4 ? 1 : 0), 0, 3)]);
  }
  const N = 14, plates = [];
  for (let i = 0; i < N; i++) {
    const a = (i + 0.5 + (hash2(i, 1, seed) - 0.5) * 0.5) / N * TAU, w = TAU / N * (0.36 + hash2(i, 2, seed) * 0.15), r0 = 21 + hash2(i, 3, seed) * 6, r1 = 39 + hash2(i, 4, seed) * 15, rest = 5 + hash2(i, 5, seed) * 6;
    const jump = age < 0.05 ? age / 0.05 * 2.3 : age < 0.26 ? lerp(2.3, 1, smooth((age - 0.05) / 0.21)) : 1 + 0.22 * Math.sin((age - 0.26) * 30) * Math.exp(-(age - 0.26) * 11);
    plates.push({ a, w, r0, r1, up: rest * jump, i, y: Math.sin(a) * (r0 + r1) / 2 });
  }
  for (const q of plates.sort((p, v) => p.y - v.y)) {
    if (left < 0.12 + hash2(q.i, 9, seed) * 0.8) continue;
    const at = (a, r, up) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r * TILT - up], A = q.a - q.w, Z = q.a + q.w, cut = (hash2(q.i, 6, seed) - 0.5) * 9, back = Math.sin(q.a) < 0;
    const in0 = at(A, q.r0, -1), in1 = at(Z, q.r0, -1), out0 = at(A, q.r1 + cut, q.up), out1 = at(Z, q.r1 - cut, q.up * 0.86), dn0 = at(A, q.r1 + cut, 0), dn1 = at(Z, q.r1 - cut, 0);
    const fill = (pts, col, spot) => polySpans(pts, (Y, a, b) => { L.row(a, Y, b - a, col); if (spot) for (let X = a; X < b; X++) if (hash2(X, Y, seed) < 0.13) L.dot(X, Y, spot); });
    // its shadow, the broken edges under it, and then its top
    fill([dn0, dn1, [dn1[0] + 3, dn1[1] + 3], [dn0[0] + 3, dn0[1] + 3]], S[0]);
    fill([in0, out0, dn0], S[1]); fill([in1, out1, dn1], S[1]);
    fill([out0, out1, dn1, dn0], S[back ? 0 : 1], S[2]);
    fill([in0, out0, out1, in1], S[back ? 4 : Math.cos(q.a) < -0.5 ? 3 : 2], S[back ? 3 : 1]);
    L.line(out0[0], out0[1], out1[0], out1[1], S[back ? 6 : 5]);
    L.line(in0[0], in0[1], out0[0], out0[1], S[Math.cos(q.a) > 0 ? 4 : 1]);
  }
  L.end();
}

// The blow going out through the floor: joints between the slabs jump as it passes. It is broken up and never a ring.
function thShock(g, at, age) {
  if (age < 0 || age > 0.42) return;
  const L = PixLayer.begin(g), k = age / 0.42, r = lerp(80, 330, easeOut(k)), S = TH_ROCK, [cx, cy] = thScr(at.x, at.y), N = 150;
  for (let i = 0; i < N; i++) {
    const a = (i + hash2(i, 1, 41)) / N * TAU, q = r * (0.95 + hash2(i, 2, 41) * 0.08), x = Math.round(cx + Math.cos(a) * q * ART_S), y = Math.round(cy + Math.sin(a) * q * ART_S * TILT);
    if (hash2(Math.floor(i / 4), 3, 41) < k * 1.05 - 0.1 || !thInside(at.x + Math.cos(a) * q, at.y + Math.sin(a) * q, 6)) continue;
    const w = 4 + Math.floor(hash2(i, 4, 41) * 5), up = Math.round(7 * (1 - k) * (0.4 + 0.6 * hash2(i, 5, 41)));
    L.row(x - 1, y + 1, w + 2, S[0]);
    for (let j = 1; j <= up; j++) L.row(x, y - j, w, S[j === up ? 4 : j > up - 2 ? 3 : 1]);
  }
  L.end();
}

// Everything thrown up as his arms go in.
function thFloorSlam(T) {
  const p = T.spot(58, 0);
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + rand(-0.1, 0.1), r = rand(50, 100); FX.dust(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 2, a, { speed: 560, up: 60, life: 1, size: 14 }); }
  FX.dust(p.x, p.y, 16, null, { speed: 170, up: 380, life: 1.1, size: 15 });
  for (let i = 0; i < 54; i++) {
    const a = rand(TAU), v = rand(60, 430), high = Math.random() < 0.4;
    FX.bit(p.x + Math.cos(a) * 60, p.y + Math.sin(a) * 60, { z: 8, vx: Math.cos(a) * v * (high ? 0.5 : 1), vy: Math.sin(a) * v * (high ? 0.5 : 1), vz: high ? rand(460, 780) : rand(140, 380), grav: 1300, drag: 0.6, life: rand(0.7, 1.35), n: high ? pick([3, 4]) : pick([2, 2, 3]), cols: pick(TH_ROCK_BITS) });
  }
  thSplash(T, 58, 0, 18, { pools: 2, up: 360 });
  Cam.shake(21, 0.6); Cam.punch(0.075); G.hitstop = 0.14;
}
// As each lurch of the cracks reaches further out.
function thFloorTear(T, B, was, now) {
  let n = 0;
  for (const c of B.chips) {
    if (c.d <= was * B.far || c.d > now * B.far || n > 9) continue;
    n++;
    const x = c.x / ART_S, y = c.y / (ART_S * TILT);
    FX.bitBurst(x, y, 4, 3, { cols: TH_ROCK_BITS[n % 3], speed: 130, up: 330, life: 0.7 });
    if (n % 2) FX.dust(x, y, 2, null, { speed: 110, size: 9 });
  }
}

// Where each of his hands went in, right and then left, and when it comes out (see the keys in thole-acts.js).
const TH_HOLES = [[64, 19, 4.5], [66, -18, 4.34]];
// Whether one of them is nearer the viewer than his chest, going by which way he faces: his chest moves
// too much to go by where it is.
const thNearHand = (T, h) => (TH_HOLES[h][0] - 41) * Math.sin(T.dir) + TH_HOLES[h][1] * Math.cos(T.dir) > -6;
// How hard he is pushing it down each arm: the same three heaves as his body makes, then all of it at once.
const thHeaveAt = (t, h) => { const at = (c, w) => Math.max(0, 1 - Math.abs(t - c) / w); return Math.max(at(1.62, 0.34) * (h ? 0.4 : 1), at(2.12, 0.34) * (h ? 1 : 0.4), at(2.62, 0.3)); };
// The holes his hands are in, and then (over) the stone that has closed on his fingers. That is only drawn
// for a hand nearer the viewer than he is: further off, he is in front of it.
function thBuried(g, T, over, left) {
  const age = T.t - TH_ROOTS.slam;
  if (age < 0) return;
  const L = PixLayer.begin(g), S = TH_ROCK;
  TH_HOLES.forEach(([f, s, out], h) => {
    const p = T.spot(f, s), [x, y] = thScr(p.x, p.y);
    if (!over) {
      // what has run down his arm, spreading round the hole and swelling with each heave
      const grow = easeOut(thRamp(age, 0.1, 1.5)) * smooth(clamp(left * 1.6, 0, 1)), push = T.t < out ? thHeaveAt(T.t, h) : 0, r = (7 + grow * 6 + push * 3) * smooth(clamp(left * 2, 0, 1));
      if (r < 2) return;
      const blob = (q, col) => {
        L.oval(x, y, r + q, (r + q) * 0.56, col);
        for (let i = 0; i < 6; i++) { const v = hash2(i, h, 81) * TAU, d = r * (0.75 + 0.45 * hash2(i, h, 82)), w = r * (0.22 + 0.26 * hash2(i, h, 83)) * grow + q; if (w > 0.6) L.oval(x + Math.cos(v) * d, y + Math.sin(v) * d * 0.6, w, w * 0.6, col); }
      };
      blob(1, TH_RAY[1]); blob(0, TH_RAY[0]);
      L.oval(x, y - 1, 8, 4.4, S[0]); L.oval(x, y - 1, 6.4, 3.2, TH_RAY[0]);
      return;
    }
    if (T.t >= out || !thNearHand(T, h)) return;
    // it strains upward when he pulls on it
    const up = T.t > 3.55 ? thRamp(T.t, 3.6, 3.8) * (1 - thRamp(T.t, 3.82, 3.95)) * 2 + thRamp(T.t, 4, out) * 3 : 0;
    for (let j = 0; j < 7; j++) {
      const v = -0.15 + (j + hash2(j, h, 71) * 0.7) / 7 * 3.4, q = 8 + hash2(j, h, 72) * 5, X = x + 1 + Math.cos(v) * q, Y = y + Math.sin(v) * q * 0.4 - up * hash2(j, h, 74), w = 1.8 + hash2(j, h, 73) * 3, hi = 2.5 + hash2(j, h, 75) * 5.5, e = Math.cos(v) * -2.4 + (hash2(j, h, 76) - 0.5) * 3;
      // (each is a lit top and a dark broken side, leaning in over his fingers)
      const a0 = [X - w, Y + 0.5], a1 = [X - w * 0.3 + e, Y - hi], a2 = [X + w * 0.7 + e, Y - hi * 0.6], a3 = [X + w, Y + 1.5];
      polySpans([a0, a1, a2, a3], (Q, c, d) => L.row(c, Q, d - c, S[j % 2 ? 2 : 1]));
      polySpans([a1, a2, a3, [X + w * 0.2, Y + 1]], (Q, c, d) => L.row(c, Q, d - c, S[0]));
      L.line(Math.round(a0[0]), Math.round(a0[1]), Math.round(a1[0]), Math.round(a1[1]), S[j % 2 ? 4 : 3]);
      L.dot(Math.round(a1[0]), Math.round(a1[1]), S[5]);
    }
  });
  L.end();
}

// Rot hanging off something: it gathers, stretches into a string with a drop on the end, and the drop
// falls. Black, and only just lit underneath. x, y: where it hangs from. floor: the row it lands on.
// long: the longest it gets. lit: how bright its underside is.
function thDripPx(L, x, y, floor, long, t, id, lit = TH_RAY[2]) {
  const u = t * (0.75 + 0.5 * hash2(id, 1, 91)) + hash2(id, 2, 91), n = Math.floor(u), z = u - n, most = Math.min(long * (0.6 + 0.4 * hash2(id, n, 92)), Math.round(floor) - Math.round(y) - 4);
  x = Math.round(x); y = Math.round(y); floor = Math.round(floor);
  if (most < 2) return;
  const cut = 0.68, len = Math.round(z < cut ? most * (z / cut) ** 2 : most * (1 - (z - cut) / (1 - cut)) ** 2 * 0.6);
  L.row(x - 1, y, 4, TH_RAY[0]); L.row(x - 1, y + 1, 3, TH_RAY[0]);
  for (let j = 2; j <= len; j++) { L.row(x, y + j, j < 4 ? 2 : 1, TH_RAY[0]); if (j % 5 < 3) L.dot(x + (j < 4 ? 2 : 1), y + j, TH_RAY[1]); }
  const drop = Y => { L.row(x, Y - 1, 2, TH_RAY[0]); L.row(x - 1, Y, 4, TH_RAY[0]); L.row(x - 1, Y + 1, 4, TH_RAY[0]); L.row(x, Y + 2, 2, lit); L.dot(x + 2, Y + 1, TH_RAY[1]); L.dot(x - 1, Y, TH_RAY[1]); };
  if (z < cut) { if (len > 2) drop(y + len); return; }
  // it falls, and lands flat
  const e = z - cut, fell = y + most + e * e * 900;
  if (fell < floor) { drop(Math.round(fell)); return; }
  const on = Math.sqrt((floor - y - most) / 900), k = (e - on) / Math.max(0.05, 1 - cut - on), w = Math.round(2 + k * 2);
  if (k >= 1) return;
  L.row(x - w, floor, w * 2 + 1, TH_RAY[1]); L.row(x - w + 1, floor, w * 2 - 1, TH_RAY[0]);
  if (k < 0.35) { L.dot(x - w - 1, floor - 2, TH_RAY[0]); L.dot(x + w + 1, floor - 3, TH_RAY[1]); }
}
// What comes off it into the air: thin, dark, and only just lit, curling as it rises and breaking up.
function thReekPx(L, x, y, n, high, t, id) {
  for (let i = 0; i < n; i++) {
    const u = t * (0.55 + 0.4 * hash2(id, i, 93)) + hash2(id, i, 94), z = u % 1, X = x + (hash2(id + Math.floor(u), i, 95) - 0.5) * 13 + Math.sin(z * 5 + i * 2 + id) * 2.5 * z, Y = y - z * high, r = 2 * Math.sin(z * Math.PI);
    if (r < 0.5 || z > 0.85 && i % 2) continue;
    L.oval(X, Y, r, r, TH_RAY[z < 0.45 ? 1 : 0]);
    if (z < 0.4 && i % 3 === 0) L.dot(Math.round(X), Math.round(Y), TH_RAY[3]);
  }
}
// Rot on his own hands and forearms. While they are up it hangs off them in strings. While they are buried
// it runs down into the floor in lumps. Only an arm that isn't behind him is drawn on.
function thHandRot(g, T) {
  const t = T.t, J = T.rig.J, L = PixLayer.begin(g), tk = Math.floor(t * 20) / 20;
  TH_HOLES.forEach(([, , out], h) => {
    const A = h ? J.aL : J.aR, held = t >= TH_ROOTS.slam - 0.02 && t < out, hand = A[2], [x, y] = thScr(hand.x, hand.y, hand.u), [ex, ey] = thScr(A[1].x, A[1].y, A[1].u), fy = Math.round(thScr(hand.x, hand.y)[1]);
    const front = held ? thNearHand(T, h) : hand.y > J.chest.y - 4;
    if (!front || t < 0.2 || t > 5.4) return;
    const k = held ? 1 : t < 1.1 ? 1 : 1 - thRamp(t, 5, 5.4);
    if (!held) {
      const long = (t < 1.1 ? 15 : 12) * k;
      for (let i = 0; i < 5; i++) { const q = i < 2 ? 1 : 0.9 - i * 0.14; thDripPx(L, lerp(ex, x, q) + (i < 2 ? i * 6 - 3 : 0), lerp(ey, y, q) + 2, fy + (i % 3), long * (i < 2 ? 1 : 0.6), tk, i + h * 9 + 200); }
      if (t > 0.35) thReekPx(L, x, y, 5, 22, tk, h + 70);
      return;
    }
    const push = thHeaveAt(t, h), n = 5, dx = x - ex, dy = y - ey, len = Math.hypot(dx, dy) || 1;
    for (let i = 0; i < n; i++) {
      const u = (tk * (0.7 + push * 0.25) + i / n + hash2(i, h, 85) * 0.1) % 1, at = 0.1 + u * 0.82, side = (i % 3 - 1) * 1.6, run = 5 + push * 5;
      if (t > 2.9 && i % 2) continue;
      // a runnel: thin where it has been, fat where it has got to
      for (let j = 0; j < run; j++) {
        const q = at - j / len, w = (j < 2 ? 1.6 + push * 0.8 : 1.1) * (1 - j / run * 0.6);
        if (q < 0.05) break;
        const X = ex + dx * q - dy / len * (side + Math.sin(q * 14 + i) * 0.7), Y = ey + dy * q + dx / len * (side + Math.sin(q * 14 + i) * 0.7);
        L.oval(X, Y, w, w, TH_RAY[j < 2 ? 0 : j % 3 ? 0 : 1]);
        if (j === 1) L.dot(Math.round(X - 1), Math.round(Y - 1), TH_RAY[push > 0.4 ? 3 : 2]);
      }
    }
    for (let i = 0; i < 2; i++) thDripPx(L, lerp(ex, x, 0.3 + i * 0.3), lerp(ey, y, 0.3 + i * 0.3) + 2, fy + 1, 9, tk, i + h * 9 + 230);
    thReekPx(L, x, y - 2, push > 0.3 ? 8 : 4, 20 + push * 10, tk, h + 70);
  });
  L.end();
}
// Its light, where it goes into the floor.
function thHandGlow(g, T) {
  TH_HOLES.forEach(([f, s, out], h) => { if (T.t < TH_ROOTS.slam + 0.1 || T.t > out) return; const p = T.spot(f, s), k = thHeaveAt(T.t, h); thGlow(g, p.x, p.y, 4, 52 + k * 34, (0.09 + k * 0.17) * (1 - thRamp(T.t, 2.9, 3.6) * 0.7)); });
}
// Flung off them: on the way over, and for a moment after each comes free.
function thHandFling(T, dt) {
  const J = T.rig.J, was = T.en.hands, now = T.en.hands = [J.aR[2], J.aL[2]].map(q => ({ x: q.x, y: q.y, u: q.u }));
  if (!was) return;
  now.forEach((p, h) => {
    const t = T.t, out = TH_HOLES[h][2], on = t > 0.3 && t < TH_ROOTS.slam - 0.03 || t > out && t < out + 0.3;
    if (!on || p.u < 12) return;
    T.en.fling = T.en.fling || [0, 0];
    const v = Math.hypot(p.x - was[h].x, p.y - was[h].y, p.u - was[h].u) / dt;
    T.en.fling[h] += Math.min(v, 1400) * dt / 34;
    while (T.en.fling[h] >= 1) { T.en.fling[h]--; FX.bit(p.x + rand(-10, 10), p.y + rand(-8, 8), { z: p.u, vx: (p.x - was[h].x) / dt * 0.3 + rand(-50, 50), vy: (p.y - was[h].y) / dt * 0.3 + rand(-50, 50), vz: (p.u - was[h].u) / dt * 0.2 + rand(0, 130), grav: 1100, drag: 0.8, life: rand(0.35, 0.75), n: pick([2, 3, 3]), cols: pick([['#4f8512', '#16300a', '#030702'], ['#16300a', '#16300a', '#030702'], ['#8fd024', '#27480f', '#16300a']]) }); }
  });
}
// One of his hands coming out of it.
function thTornOut(T, f, s) {
  const p = T.spot(f, s);
  for (let i = 0; i < 20; i++) { const a = rand(TAU), v = rand(60, 300); FX.bit(p.x, p.y, { z: 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(160, 560), grav: 1200, drag: 0.6, life: rand(0.5, 1), n: pick([2, 2, 3]), cols: pick(TH_ROCK_BITS) }); }
  thSplash(T, f, s, 18, { z: 14, up: 420, pools: 2 });
  FX.dust(p.x, p.y, 10, null, { speed: 220, up: 160, size: 11 });
  Cam.shake(8, 0.22); G.hitstop = 0.03;
}

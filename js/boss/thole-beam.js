'use strict';
// Outcry: the orb the hands gather, and the beam that comes out of it. The orb is part of his body, so the hands really do go round it (THOLE.orb, called from
// his paint). The beam is drawn in the world, from the orb to the wall.

// When everything happens, in seconds. The beam starts at his right and ends at his left, like the
// Bell Warden's long sweep.
const TH_BEAM = { form: 0.55, full: 2.75, fire: 3.1, go: 3.25, stop: 4.85, end: 5.15, span: Math.PI * 2 / 3, beats: 6, wide: 15 };

// How far round he is at time t, from the middle of the arc.
function thBeamTurn(t) {
  const B = TH_BEAM, h = B.span / 2;
  if (t < B.go) return h * smooth(clamp(t / 0.95, 0, 1));
  const q = clamp((t - B.go) / (B.stop - B.go), 0, 1);
  return h - B.span * lerp(q, smooth(q), 0.7);
}

// How big the orb is. It grows a step with each beat, swelling past where it will settle.
function thOrbSize(t) {
  const B = TH_BEAM;
  if (t < B.form) return 0;
  if (t < B.full) {
    const n = (t - B.form) / (B.full - B.form) * B.beats, i = Math.floor(n), f = n - i;
    return (i + smooth(clamp(f * 2.4, 0, 1)) + 0.42 * Math.sin(Math.PI * clamp(f * 1.5, 0, 1))) / B.beats;
  }
  if (t < B.fire) return lerp(1, 0.5, easeOut(clamp((t - B.full) / 0.22, 0, 1)));   // squeezed
  if (t < B.stop) return 0.72 + 0.05 * Math.sin(t * 41);
  return 0.72 * (1 - smooth(clamp((t - B.stop) / (B.end - B.stop), 0, 1)));
}

// How wide the beam is, from 0 to a little over 1.
function thBeamWidth(t) {
  const B = TH_BEAM;
  if (t < B.fire || t >= B.end) return 0;
  const open = clamp((t - B.fire) / 0.06, 0, 1), burst = Math.max(0, 1 - (t - B.fire) / 0.3) * 0.55;
  return (open + burst) * (1 - smooth(clamp((t - B.stop) / (B.end - B.stop), 0, 1)));
}

// How far it is to the arena's edge from a point on the floor.
function thToWall(x, y, a) {
  if (!G.room.pit) return rayToEdge(x, y, a);
  const c = Math.cos(a), n = Math.sin(a), dx = x - PIT.cx, dy = y - PIT.cy, b = dx * c + dy * n, q = b * b - (dx * dx + dy * dy - PIT.R * PIT.R);
  return q < 0 ? 0 : Math.max(0, -b + Math.sqrt(q));
}

// The part of the arc that is still to come, all the way to the wall. It looks like the game's own
// warnings (drawWarning in js/fx/marks.js), which can't follow a wall.
function thWarn(g, x, y, a0, a1, k) {
  if (a1 - a0 < 0.03) return;
  const at = (a, r) => [scrX(x + Math.cos(a) * r, 0) * ART_S, scrY(0, y + Math.sin(a) * r) * ART_S], N = Math.max(2, Math.ceil((a1 - a0) * 40));
  const shape = q => { const p = [at(0, 0)]; for (let i = 0; i <= N; i++) { const a = lerp(a0, a1, i / N); p.push(at(a, thToWall(x, y, a) * q)); } return spanRows(p); };
  const tone = (al, w = 0) => packRGB(255, 50 + 205 * w, 40 + 215 * w, al * 255), L = PixLayer.begin(g);
  const each = (R, fn) => R.rows.forEach((r, i) => { for (let j = 0; j < r.length; j += 2) fn(R.y0 + i, r[j], r[j + 1]); }), fill = (R, col) => each(R, (Y, a, b) => L.row(a, Y, b - a, col));
  const full = shape(1), in1 = spansIn(full), in2 = spansIn(in1);
  fill(full, tone(0.95, 0.12)); fill(in1, tone(0.42)); fill(in2, tone(0.15));
  if (k > 0.02) {
    const part = shape(clamp(k, 0, 1)), inner = spansIn(part), clip = R => ({ y0: R.y0, rows: R.rows.map((r, i) => spansAnd(r, in2.rows[R.y0 + i - in2.y0] || [])) });
    fill(clip(part), tone(k < 1 ? 0.62 : 0.34, 0.1));
    const body = clip(inner), dark = tone(0.34), hatch = tone(0.46);
    fill(body, dark);
    each(body, (Y, a, b) => { for (let X = a - ((((a + Y) % 8) + 8) % 8); X < b; X += 8) { const m = Math.max(a, X), n = Math.min(b, X + 2); if (n > m) L.row(m, Y, n - m, hatch); } });
  }
  L.end();
}

// ---------------------------------------------------------------- the orb

// Something bright and hot, with ropes of rot crawling over it and hands pushing out from inside.
// at: its middle, R: its size in art pixels. Both in his body's own space.
THOLE.orb = function (M, at, R, kit, up) {
  const t = MO.tick, v3 = (a, b) => ({ x: Math.cos(a) * Math.cos(b), y: Math.sin(a) * Math.cos(b), u: Math.sin(b) });
  // the skin is never round: slow lumps press out from inside
  M.ball(at, R * 0.9, 'bile', 1);
  for (let k = 0; k < 7; k++) {
    const d = v3(k * 2.4 + t * 0.07 * (k % 2 ? 1 : -1), Math.sin(k * 1.9 + t * 0.11) * 1.1), p = 0.5 + 0.5 * Math.sin(t * 0.55 + k * 2.1);
    M.ball(M.add(at, d, R * (0.5 + p * 0.28)), R * 0.42, k === 2 ? 'tar' : 'bile', 1);
  }
  // ropes round it, each sliding along itself and writhing from side to side
  for (let k = 0; k < (R > 8 ? 9 : 5); k++) {
    const n = v3(k * 1.7 + t * 0.045, Math.sin(k * 2.3) * 1.3), e = M.norm(M.cross(n, Math.abs(n.u) > 0.8 ? { x: 1, y: 0, u: 0 } : up)), f = M.cross(n, e);
    const a0 = k * 2.1 + t * (0.13 + (k % 3) * 0.05) * (k % 2 ? 1 : -1), len = 7;
    let q = null;
    for (let i = 0; i <= len; i++) {
      const a = a0 + i * 0.42, s = Math.sin(t * 0.7 + k * 1.3 + i * 1.05) * 0.2, r = R * (1.0 + 0.09 * Math.sin(t * 0.5 + i + k));
      const d = M.norm(M.add(M.add(M.add({ x: 0, y: 0, u: 0 }, e, Math.cos(a)), f, Math.sin(a)), n, s)), p = M.add(at, d, r), w = Math.max(0.8, R * 0.115 * Math.sin(Math.PI * (i + 1) / (len + 2)));
      if (q) thMass(q.p, p, q.w, w, 'tar', 1.2);
      q = { p, w };
    }
  }
  // hands come out of it, grasp at the air and are dragged back under
  if (R > 6) for (let k = 0; k < 7; k++) {
    const out = Math.sin(t * 0.34 + k * 2.4), seed = Math.floor((t * 0.34 + k * 2.4) / TAU);
    if (out < 0.05) continue;
    const d = M.norm(v3(hash2(k, seed, 71) * TAU, (hash2(k, seed, 72) - 0.35) * 2)), bend = M.norm(M.cross(d, up)), p = M.add(M.add(at, d, R * (0.85 + out * 0.6)), bend, Math.sin(t * 0.9 + k) * R * 0.12);
    thMass(M.add(at, d, R * 0.6), p, R * 0.17, R * 0.1, 'tar', 1);
    kit.tar(p, d, bend, 0.9 + out * 0.5, R * 0.04);
  }
  MO.st.orb = { at, q: M.Q(at), R };
};

// The orb makes its own light, so the room's doesn't shade it. What shows between the ropes is
// coloured from its middle outward, in bands that swirl, and brightens as it beats.
THOLE.orbLight = function (K, orb, swell) {
  if (!orb) return;
  const { SW, w, h, col, ox, oy } = PR, N = SC.m, bile = K.m.bile, C = K.R.bile, n = C.length, r = orb.R * 1.35, t = MO.tick;
  const X = orb.q.x - ox, Y = orb.q.y - oy;
  for (let y = Math.max(0, Math.floor(Y - r)); y <= Math.min(h - 1, Y + r); y++) for (let x = Math.max(0, Math.floor(X - r)); x <= Math.min(w - 1, X + r); x++) {
    const i = y * SW + x;
    if (N[i] !== bile) continue;
    const dx = (x + 0.5 - X) / orb.R, dy = (y + 0.5 - Y) / orb.R, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    const v = 0.93 - d * 0.55 + Math.sin(a * 3 + d * 7 - t * 0.42) * 0.13 + Math.sin(a * 5 - d * 4 + t * 0.27) * 0.08 + swell * 0.16;
    col[i] = C[clamp(Math.floor(v * n), 0, n - 1)];
  }
};

// ---------------------------------------------------------------- the beam

// Where the beam starts and ends, in art pixels on the screen and on the floor. It starts from the
// orb as it was last drawn, so the two always meet.
function thBeamLine(T) {
  const S = T.rig.spr, o = S && S.orb;
  if (!o) return null;
  const a = T.dir + thBeamTurn(T.t), far = thToWall(T.x, T.y, a), end = { x: T.x + Math.cos(a) * far, y: T.y + Math.sin(a) * far };
  const from = { x: T.x + o.at.x / ART_S, y: T.y + o.at.y / ART_S }, u = Math.max(20, T.z + o.at.u / ART_S);
  return {
    a, far, end, from, u, R: o.R,
    sx: Math.round(scrX(T.x, T.y) * ART_S) + o.q.x, sy: Math.round(scrY(T.x, T.y, T.z) * ART_S) + o.q.y,
    ex: scrX(end.x, end.y) * ART_S, ey: scrY(end.x, end.y, u) * ART_S, gx: scrX(end.x, end.y) * ART_S, gy: scrY(end.x, end.y) * ART_S,
    fx: scrX(from.x, from.y) * ART_S, fy: scrY(from.x, from.y) * ART_S,
  };
}

// Calls put(x, y, along, across) for every pixel in a straight strip, whatever way it points.
function thStrip(L, x0, y0, x1, y1, half, put) {
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
  if (len < 1) return;
  const c = dx / len, n = dy / len, flat = Math.abs(c) >= Math.abs(n), m = flat ? c : n, reach = half / Math.abs(m);
  const lo = flat ? L.ox : L.oy, hi = lo + (flat ? L.vw : L.vh), p0 = flat ? x0 : y0, p1 = flat ? x1 : y1, pad = half * Math.abs(flat ? n : c);
  for (let i = Math.max(lo, Math.floor(Math.min(p0, p1) - pad)); i <= Math.min(hi, Math.ceil(Math.max(p0, p1) + pad)); i++) {
    const mid = flat ? y0 + (i + 0.5 - x0) / c * n : x0 + (i + 0.5 - y0) / n * c;
    for (let j = Math.floor(mid - reach); j <= mid + reach; j++) {
      const X = flat ? i : j, Y = flat ? j : i, rx = X + 0.5 - x0, ry = Y + 0.5 - y0, s = rx * c + ry * n, v = ry * c - rx * n;
      if (s >= 0 && s <= len && Math.abs(v) <= half) put(X, Y, s, v);
    }
  }
}

const TH_RAY = ['#030702', '#16300a', '#4f8512', '#8fd024', '#d4ff4c', '#f4ffb8', '#ffffff'].map(h => packRGB(...hexRGB(h)));

// On the floor: what it lights up, and a fading wake where it has just been.
function thBeamGround(g, T) {
  const t = T.t, B = TH_BEAM, w = thBeamWidth(t);
  if (t < B.go) thWarn(g, T.x, T.y, T.dir - B.span / 2, T.dir + B.span / 2, t / B.fire);
  else if (t < B.stop) thWarn(g, T.x, T.y, T.dir - B.span / 2, T.dir + thBeamTurn(t), 1);
  // While he squeezes the orb, a thread of light runs out along the side it will start from.
  if (t > B.full && t < B.fire) {
    const a = T.dir + B.span / 2, far = thToWall(T.x, T.y, a), L = PixLayer.begin(g), X = scrX(T.x, T.y) * ART_S, Y = scrY(T.x, T.y) * ART_S, q = smooth(clamp((t - B.full) / 0.2, 0, 1));
    const ex = lerp(X, scrX(T.x + Math.cos(a) * far, 0) * ART_S, q), ey = lerp(Y, scrY(0, T.y + Math.sin(a) * far) * ART_S, q), tk = Math.floor(t * 30);
    thStrip(L, X, Y, ex, ey, 2.2, (x, y, s, v) => { if (hash2(Math.floor(s / 6) - tk, 87) > 0.25) L.dot(x, y, TH_RAY[Math.abs(v) < 0.8 ? 5 : Math.abs(v) < 1.6 ? 3 : 2]); });
    L.end();
  }
  const K = w > 0 && thBeamLine(T);
  if (!K) return;
  const L = PixLayer.begin(g), at = (a, r) => [scrX(T.x + Math.cos(a) * r, 0) * ART_S, scrY(0, T.y + Math.sin(a) * r) * ART_S];
  for (let i = 0; i < 7; i++) {
    const a = T.dir + thBeamTurn(Math.max(B.go, t - i * 0.03)), b = T.dir + thBeamTurn(Math.max(B.go, t - (i + 1) * 0.03));
    if (b - a < 0.002) continue;
    const pts = [at(a, 70)];
    for (let k = 0; k <= 4; k++) { const q = lerp(a, b, k / 4); pts.push(at(q, thToWall(T.x, T.y, q))); }
    pts.push(at(b, 70));
    const v = (1 - i / 7) * 0.5, col = packRGB(60, 120, 14, 90);
    polySpans(pts, (y, x0, x1) => { for (let x = x0; x < x1; x++) if (bayer(x, y) < v) L.dot(x, y, col); });
  }
  const half = B.wide * 2.1 * Math.min(1.2, w);
  thStrip(L, K.fx, K.fy, K.gx, K.gy, half, (x, y, s, v) => {
    const k = 1 - Math.abs(v) / half;
    if (k * 1.3 * clamp(s / 70, 0, 1) > bayer(x, y)) L.dot(x, y, k > 0.6 ? packRGB(110, 190, 30, 110) : packRGB(60, 120, 14, 100));
  });
  L.end('lighter');
}

// In the air: the beam itself.
function thBeamAir(g, T) {
  const w = thBeamWidth(T.t), K = w > 0 && thBeamLine(T);
  if (!K) return;
  const tk = Math.floor(T.t * 30), B = TH_BEAM, W = B.wide * w, len = Math.hypot(K.ex - K.sx, K.ey - K.sy) || 1, c = (K.ex - K.sx) / len, n = (K.ey - K.sy) / len;
  // a halo, dithered away from the edge
  const H = PixLayer.begin(g), halo = W * 1.75;
  thStrip(H, K.sx, K.sy, K.ex, K.ey, halo, (x, y, s, v) => { const k = 1 - Math.abs(v) / halo; if (k * 1.3 > bayer(x, y)) H.dot(x, y, packRGB(90, 170, 24, 90)); });
  H.end('lighter');
  const L = PixLayer.begin(g);
  // It starts narrow at the orb and swells out. Its edges boil, and the light inside runs outward.
  const size = s => W * (0.6 + 0.4 * smooth(clamp(s / 34, 0, 1)));
  const turn = (s, k) => s * (0.026 + k * 0.011) + Math.sin(s * 0.019 + k * 4 - tk * 0.11) * 1.9 - tk * (0.55 + k * 0.17) + k * 2.6, rope = (s, k) => Math.sin(turn(s, k)), front = (s, k) => Math.cos(turn(s, k));
  // each comes and goes along its length, as if it keeps being torn apart
  const body = (s, k) => clamp(Math.sin(s * 0.043 + k * 2.2 - tk * 0.42) + Math.sin(s * 0.017 - tk * 0.2 + k * 5) * 0.8 + 0.35, 0, 1);
  // (all of this is the same right across the beam, so it is worked out once for each step along it)
  const cuts = [];
  for (let s = 0; s <= len + 1; s++) {
    const r = [1, 2].map(k => size(s) + Math.sin(s * 0.11 - tk * 1.5 + (k === 1 ? 2 : 0)) * 1.3 + (hash2(Math.floor(s / 5) - tk, k, 81) - 0.5) * 2.4), ropes = [];
    for (let k = 0; k < 3; k++) {
      if (front(s, k) <= -0.15) continue;
      const th = W * 0.15 * body(s, k) * (0.8 + 0.4 * hash2(Math.floor(s / 7) - tk, k, 83)), q = rope(s, k);
      if (th >= 0.35) ropes.push([q * (q > 0 ? r[0] : r[1]) * 1.04, th]);
    }
    cuts.push([r[0], r[1], ropes]);
  }
  thStrip(L, K.sx, K.sy, K.ex, K.ey, W * 1.3 + 4, (x, y, s, v) => {
    const cut = cuts[s | 0], r = v > 0 ? cut[0] : cut[1], d = Math.abs(v) / r;
    // three ropes of rot twist round it. They show when they are on the near side
    for (const [at, th] of cut[2]) {
      const e = Math.abs(v - at);
      if (e < th) { L.dot(x, y, TH_RAY[0]); return; }
      if (e < th + 1 && d < 1.12) { L.dot(x, y, TH_RAY[1]); return; }
    }
    if (d > 1) return;
    const run = hash2(Math.floor((s - tk * 13) / 9), Math.floor((v + 99) / 2), 82), q = d + (run > 0.8 ? -0.16 : run < 0.16 ? 0.14 : 0);
    L.dot(x, y, TH_RAY[d > 0.9 ? 1 : q > 0.76 ? 2 : q > 0.56 ? 3 : q > 0.36 ? 4 : q > 0.18 ? 5 : 6]);
  });
  // hands are carried along in it, reaching out of its sides
  for (let k = 0; k < Math.ceil(len / 44); k++) {
    const s = (k * 44 + tk * 7) % len, sd = k % 2 ? 1 : -1, grab = Math.sin(tk * 0.5 + k * 1.7), out = (size(s) + 2.5 + grab * 1.5) * sd;
    if (s < 30 || s > len - 12 || w < 0.4) continue;
    const X = K.sx + c * s - n * out, Y = K.sy + n * s + c * out, fx = -n * sd, fy = c * sd;
    for (let p = -3; p <= 2; p++) L.oval(X + fx * p, Y + fy * p, 1.6, 1.6, TH_RAY[0]);
    for (let f = -1; f <= 1; f++) {
      const ax = fx + c * (f * 0.75 + 0.3), ay = fy + n * (f * 0.75 + 0.3), l = 5.5 - Math.abs(f) + grab;
      L.line(X + fx * 2, Y + fy * 2, X + fx * 2 + ax * l, Y + fy * 2 + ay * l, TH_RAY[0]);
      L.dot(Math.round(X + fx * 2 + ax * l), Math.round(Y + fy * 2 + ay * l), TH_RAY[2]);
    }
  }
  // where it leaves the orb, and where it bursts against the wall
  const burst = (x, y, r, seed) => {
    // a boiling blob: the same lumps at each size, so its colours follow its edge
    for (const [k, col] of [[1, 2], [0.86, 3], [0.66, 4], [0.44, 6]]) for (let i = 0; i < 9; i++) {
      const a = i / 9 * TAU + hash2(i, tk >> 1, seed), q = r * (0.3 + 0.4 * hash2(i, tk, seed)), z = r * k * (0.4 + 0.25 * hash2(i, tk, seed + 1));
      L.oval(x + Math.cos(a) * q * k, y + Math.sin(a) * q * k, z, z, TH_RAY[col]);
    }
  };
  burst(K.ex, K.ey, W * 1.35, 85);
  burst(K.sx + c * K.R * 0.9, K.sy + n * K.R * 0.9, W * 0.8, 86);
  L.end();
  g.save(); g.globalCompositeOperation = 'lighter';
  glow(g, K.sx / ART_S, K.sy / ART_S, 90 * w, '#8fd024', 0.2);
  glow(g, K.ex / ART_S, K.ey / ART_S, 150 * w, '#8fd024', 0.45);
  g.restore();
}

// While it grows, scraps of light spiral in to the orb.
function thOrbMotes(g, T) {
  const B = TH_BEAM, t = T.t, o = T.rig.spr && T.rig.spr.orb;
  if (!o || t < B.form - 0.3 || t > B.full) return;
  const X = Math.round(scrX(T.x, T.y) * ART_S) + o.q.x, Y = Math.round(scrY(T.x, T.y, T.z) * ART_S) + o.q.y, L = PixLayer.begin(g), N = 34, on = clamp((t - B.form + 0.3) / 1.2, 0.3, 1);
  for (let i = 0; i < N * on; i++) {
    const p = t * (0.75 + hash2(i, 91) * 0.5) + hash2(i, 92), life = Math.floor(p), f = p - life, start = 46 + hash2(i, life, 93) * 40, a0 = hash2(i, life, 94) * TAU;
    const spot = k => { const r = o.R + (start - o.R) * (1 - k * k), a = a0 + k * k * 1.8; return [X + Math.cos(a) * r, Y + Math.sin(a) * r * 0.8]; };
    if (f < 0.06) continue;
    const a = spot(f), b = spot(Math.max(0, f - 0.05 - f * 0.05));
    L.line(b[0], b[1], a[0], a[1], TH_RAY[f > 0.7 ? 4 : f > 0.35 ? 3 : 2]);
    L.dot(Math.round(a[0]), Math.round(a[1]), TH_RAY[f > 0.5 ? 5 : 4]);
  }
  L.end();
}

// What it does to the room as it goes. Called every step.
function thBeamStep(T, dt) {
  if (T.t > TH_BEAM.fire + 0.05 && T.t < TH_BEAM.stop) { const a = T.dir + thBeamTurn(T.t); T.hurt('outcry', T.en.got = T.en.got || new Set(), [Shape.lane(T.x + Math.cos(a) * 30, T.y + Math.sin(a) * 30, a, thToWall(T.x, T.y, a), 62)], a); }
  const B = TH_BEAM, t = T.t, beat = (t - B.form) / (B.full - B.form) * B.beats, was = (t - dt - B.form) / (B.full - B.form) * B.beats;
  if (t > B.form && t < B.full && Math.floor(beat) > Math.floor(was)) {
    const p = T.spot(0, 0), n = Math.floor(beat);
    FX.ring(p.x, p.y, 120 + n * 26, 30, '#8fd024', 0.32, 3 + n * 0.5); Cam.shake(1 + n * 0.6, 0.16);
  }
  const w = thBeamWidth(t), K = w > 0.15 && thBeamLine(T);
  T.rays = [];
  if (!K) return;
  // its light, all the way along
  const n = Math.max(2, Math.ceil(K.far / 170));
  for (let i = 1; i <= n; i++) T.rays.push({ x: T.x + Math.cos(K.a) * K.far * i / n, y: T.y + Math.sin(K.a) * K.far * i / n, z: 0, light: [150 * w, 225 * w, 60 * w].map(v => Math.min(255, v)), draw() {} });
  T.rayT = (T.rayT || 0) - dt;
  if (T.rayT > 0) return;
  T.rayT = 0.035; T.rayN = (T.rayN || 0) + 1;
  Cam.shake(4, 0.1);
  const back = K.a + Math.PI, in1 = { x: K.end.x + Math.cos(back) * 26, y: K.end.y + Math.sin(back) * 26 };
  FX.bitBurst(in1.x, in1.y, K.u, 5, { cols: TH_GREEN, speed: 420, up: 380, life: 0.7, ang: back, spread: 1.2 });
  if (T.rayN % 2) FX.dust(in1.x, in1.y, 3, back, { speed: 260, size: 11, up: 160, life: 0.8 });
  if (T.rayN % 5 === 0) thCrack(T, in1.x, in1.y, 70, 2.4);
  const r = lerp(90, K.far - 30, Math.random()), q = { x: T.x + Math.cos(K.a) * r, y: T.y + Math.sin(K.a) * r };
  FX.bitBurst(q.x, q.y, 10, 2, { cols: TH_GREEN, speed: 120, up: 240, life: 0.6 });
  if (T.rayN % 2 === 0 && T.pools.length < 80) T.pools.push({ x: q.x, y: q.y, r: rand(5, 15), t: 0, life: rand(3, 5), id: Math.floor(rand(999)) });
}

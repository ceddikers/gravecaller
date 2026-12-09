'use strict';
// The Ronin General's ink, drawn pixel by pixel (plan 19, section 5). Matched against the reference sheets in
// ref/ink. Everything here is whole art pixels in a few fixed tones; nothing fades with see-through, nothing uses
// Math.random (all of it comes from seeds, so a frame drawn twice is the same frame).
//   InkMark   one piece of laid ink (a stroke, a blot, a splat): per pixel how much ink, when it was laid, how far it
//             is from the edge, and whether it shines. Drawn at any moment with render(S, t, timeline).
//   inkStroke a brush made of bristles following a path: press, body, flying white, lift or flick, drips.
//   inkSplat  a landed drop: a star, a comet or a blot.
//   InkWash   ink spreading into the floor, faster along the raked grooves, with a tide line.
//   InkThorns thorns of ink rising out of a stroke, cracking and breaking into flakes.
//   InkSeal   the vermilion seal stamp coming down.
// A sink S takes the pixels: S.put(x, y, colour).

const INK_HEX = ['#0b0a0e', '#1d1b23', '#2f2c37', '#4a4752', '#6b6874', '#8a8794', '#aaa6ab', '#c8c3c0'];
const INK_VHEX = ['#e0553a', '#c42e24', '#8e2019', '#6a1414', '#3a0a0c'];
const inkPack = h => (((255 << 24) | (parseInt(h.slice(5, 7), 16) << 16) | (parseInt(h.slice(3, 5), 16) << 8) | parseInt(h.slice(1, 3), 16)) >>> 0);
const INK_C = INK_HEX.map(inkPack), INK_V = INK_VHEX.map(inkPack);

// ---- seeded noise
function ihash(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296;
}
const ismooth = f => f * f * (3 - 2 * f);
function inoise1(s, x) { const i = Math.floor(x), u = ismooth(x - i); return ihash(i, 7, s) * (1 - u) + ihash(i + 1, 7, s) * u; }
function inoise2(s, x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = ismooth(x - i), v = ismooth(y - j);
  const a = ihash(i, j, s), b = ihash(i + 1, j, s), c = ihash(i, j + 1, s), d = ihash(i + 1, j + 1, s);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}
function irng(seed) { let a = (seed * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const ilerp = (a, b, k) => a + (b - a) * k, iclamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// How far a piece of ink has dried at time t. A timeline: write (seconds to lay it), hold (stays wet), dry (wet black
// steps down to the grey it rests at), rest (the grey stays: "dead ink"), fade (the grey goes and the last bits flake).
// s is the step count reached (0 wet, about 3.4 resting grey, 10 gone); k how fast it is moving.
function inkStage(t, T) {
  let u = t - T.write - T.hold;
  if (u < 0) return { s: u, k: 0 };
  if (u < T.dry) return { s: u / T.dry * 3.4, k: 3.4 / T.dry };
  u -= T.dry; const rest = T.rest || 0;
  if (u < rest) return { s: 3.4, k: 0 };
  u -= rest; const K = 7 / (T.fade || 0.8); return { s: 3.4 + u * K, k: K };
}
// One ink pixel at tone lv. top: the palest tone the floor allows (7 on pale paper or gravel; on a dark floor the pale
// tones would read as white, so there it rests at 2, a stain darker than the floor). Past top the ink doesn't lighten any more:
// it shrinks away in small soft patches (smooth noise, the same every frame, so nothing shimmers) until it's gone.
function inkPut(S, X, Y, lv, seed, top = 7) {
  if (lv >= 8) return;
  if (lv > top) { if (inoise2(seed + 3, X / 2.5, Y / 2.5) * 0.8 + ihash(X, Y, seed + 3) * 0.2 < (lv - top) / (8 - top)) return; lv = top; }
  S.put(X, Y, INK_C[lv]);
}
const INK_AIR = { write: 0.12, hold: 0.5, dry: 0.45, rest: 0, fade: 0.6, air: 1 };
const INK_FLOOR = { write: 0.15, hold: 0.4, dry: 1.1, rest: 6, fade: 1.2 };

// ---- one piece of laid ink
class InkMark {
  constructor(x0, y0, w, h, seed) {
    this.x0 = Math.floor(x0); this.y0 = Math.floor(y0); this.w = Math.ceil(w); this.h = Math.ceil(h); this.seed = seed | 0;
    const n = this.w * this.h;
    this.amt = new Float32Array(n); this.f = new Float32Array(n).fill(9); this.own = new Float32Array(n).fill(9);
    this.G = new Uint8Array(n); this.d = new Uint8Array(n); this.red = new Uint8Array(n); this.bid = new Int8Array(n).fill(-1); this.cur = -1;
  }
  idx(x, y) { x = Math.round(x) - this.x0; y = Math.round(y) - this.y0; return x < 0 || y < 0 || x >= this.w || y >= this.h ? -1 : y * this.w + x; }
  // ink a at (x, y), laid at fraction f of the writing. o: how far from its bristle's middle (the nearest bristle wins
  // a pixel, so a thin grey bristle keeps its own streak); below 0 always wins (heads, blots)
  lay(x, y, a, f, o = 0) {
    const i = this.idx(x, y); if (i < 0) return;
    if (o <= this.own[i]) { this.own[i] = o; this.amt[i] = a; this.bid[i] = this.cur; }
    if (f < this.f[i]) this.f[i] = f;
  }
  disc(cx, cy, r, a, f, own = 0) {
    if (r < 0.75) { this.lay(cx, cy, a, f, own < 0 ? own : 0); return; }
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      const q = Math.hypot(x - cx, y - cy) / r; if (q <= 1) this.lay(x, y, a, f, own < 0 ? own : own + q);
    }
  }
  // a lumpy round blot (a brush head, a pooled drop): its edge wobbles with a few slow lobes
  blob(cx, cy, r, a, f, seed, lob = 0.12, own = -1) {
    for (let y = Math.floor(cy - r * 1.4); y <= Math.ceil(cy + r * 1.4); y++) for (let x = Math.floor(cx - r * 1.4); x <= Math.ceil(cx + r * 1.4); x++) {
      const th = Math.atan2(y - cy, x - cx), e = r * (1 + lob * Math.sin(5 * th + seed) + lob * 0.5 * Math.sin(9 * th + seed * 2) + lob * 1.4 * (inoise1(seed, th * 1.6 + 9) - 0.5));
      if (Math.hypot(x - cx, y - cy) <= e) this.lay(x, y, a, f, own);
    }
  }
  // a tapering line, width w0 to w1
  line(x0, y0, x1, y1, w0, w1, a, f, own = -0.5) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
    for (let i = 0; i <= n; i++) { const k = i / n; this.disc(ilerp(x0, x1, k), ilerp(y0, y1, k), ilerp(w0, w1, k) / 2, a, f, own); }
  }
  // how far each pixel is from the edge of the ink (drying runs from the edge inward)
  finish() {
    const { w, h, amt } = this, D = new Float32Array(w * h), at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : D[y * w + x]);
    for (let i = 0; i < w * h; i++) D[i] = amt[i] > 0 ? 99 : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (D[i]) D[i] = Math.min(D[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.4, at(x + 1, y - 1) + 1.4); }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (D[i]) D[i] = Math.min(D[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.4, at(x - 1, y + 1) + 1.4); }
    for (let i = 0; i < w * h; i++) this.d[i] = Math.min(255, Math.round(D[i]));
    return this;
  }
  // written along at its own pace: pace(f) gives the share of the writing time at which fraction f of the stroke is
  // reached (so the ink can arrive under a brush that speeds up and slows down); without it, an even speed
  retime(pace) { this.rv = new Float32Array(this.f.length); for (let i = 0; i < this.f.length; i++) { const f = this.f[i]; this.rv[i] = f >= 9 ? 9 : f > 1 ? pace(1) + (f - 1) : pace(Math.max(0, f)); } return this; }
  // the mark at time t on timeline T. Tones come from how much ink is there, stepped lighter as it dries; the shine
  // shows only while wet; the last grey leaves as dark flakes that drift (air ink falls, floor ink barely moves).
  render(S, t, T) {
    const { s: sNow, k: slope } = inkStage(t, T), air = !!T.air, seed = this.seed;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const i = y * this.w + x, a0 = this.amt[i];
      if (a0 <= 0 || t < (this.rv ? this.rv[i] : this.f[i]) * T.write) continue;
      const X = x + this.x0, Y = y + this.y0;
      const a = a0 < 1.2 ? a0 * (0.9 + 0.18 * inoise2(seed, X / 8, Y / 8)) : a0;
      const base = a >= 0.78 ? 0 : a >= 0.6 ? 1 : a >= 0.44 ? 2 : 3;
      const sp = sNow - Math.min(this.d[i] - 1, 5) / 5 * 1.3 + (inoise2(seed + 2, X / 3, Y / 3) - 0.5) * 0.6;
      const st = Math.max(0, Math.floor(sp));
      let lv = base + st;
      if (st === 0 && sNow < 0.15 && this.G[i]) lv = this.G[i] === 2 ? 5 : 3;
      if (sp >= 4.4 && ihash(X, Y, seed + 7) < 0.09) {
        const age = (sp - 4.4) / Math.max(0.5, slope); if (age > 0.9) continue;
        const g = air ? 80 : 10, vx = (ihash(X, Y, seed + 8) - 0.3) * (air ? 16 : 26), vy = (ihash(X, Y, seed + 9) - 0.65) * 12;
        S.put(X + vx * age, Y + vy * age + 0.5 * g * age * age, INK_C[Math.min(T.top ?? 7, 4, 2 + Math.floor(age * 3))]);
        continue;
      }
      if (this.red[i] && lv < 3) S.put(X, Y, INK_V[lv + 1]); else inkPut(S, X, Y, lv, seed, T.top);
    }
  }
}

// a wet shine on a round blot: a crescent just inside its top-left edge (light comes from the top left)
function inkShine(M, cx, cy, r, min = 1) {
  for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
    const i = M.idx(x, y); if (i < 0 || M.amt[i] < min) continue;
    const d = Math.hypot(x - cx, y - cy) / r, a = Math.atan2(y - cy, x - cx), off = Math.abs(((a + 2.2 + Math.PI) % (2 * Math.PI)) - Math.PI);
    if (d > 0.5 && d < 0.8 && off < 0.55) M.G[i] = off < 0.3 && d > 0.58 && d < 0.74 ? 2 : 1;
  }
}

// ---- the brush
// pts: the blade's path [{x, y, t?}] in art pixels (t: when the blade was there, which gives its speed).
// o: w width, seed, speed (0 slow wet .. 1 fast dry; or taken from t with vmax), dryness (how fast the bristles run
//    out), lift (the share of the stroke that tapers), press (a heavy head where the brush lands), flick (drops thrown
//    off the end), hair (feathered spikes off the edges), hang (drips under an air stroke, with ground: the floor's y),
//    red (cinnabar cores)
function inkStroke(pts, o = {}) {
  const W = o.w || 12, seed = o.seed || 1, R = irng(seed * 7919 + 3);
  const P = []; let s = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(d / 0.5));
    for (let k = 0; k < n; k++) { const q = k / n; P.push({ x: ilerp(a.x, b.x, q), y: ilerp(a.y, b.y, q), t: a.t == null ? null : ilerp(a.t, b.t, q), s: s + d * q }); }
    s += d;
  }
  const last = pts[pts.length - 1]; P.push({ x: last.x, y: last.y, t: last.t, s });
  const L = s || 1;
  for (let k = 0; k < P.length; k++) {
    const a = P[Math.max(0, k - 3)], b = P[Math.min(P.length - 1, k + 3)], d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    P[k].tx = (b.x - a.x) / d; P[k].ty = (b.y - a.y) / d;
    if (P[0].t != null) { const dt = (b.t - a.t) || 1e-3; P[k].v = iclamp(Math.abs(b.s - a.s) / dt / (o.vmax || 900), 0, 1); }
    else P[k].v = typeof o.speed === 'function' ? o.speed(P[k].s / L) : (o.speed ?? 0.4);
  }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of P) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  const pad = W + 24, M = new InkMark(x0 - pad, y0 - pad, x1 - x0 + pad * 2, y1 - y0 + pad * 2 + (o.hang ? 6 : 0), seed);
  M.P = P; M.L = L;
  // the bristles: side by side across the brush, each with its own ink, its own rate of running dry and its own end
  const nb = iclamp(Math.round(W / 1.7), 4, 9), B = [], dry = o.dryness ?? 1, lift = o.lift ?? 0.3;
  for (let i = 0; i < nb; i++) {
    const thin = i > 0 && i < nb - 1 && R() < 0.24;
    B.push({ i, thin, off: -1 + 2 * (i + 0.5) / nb + (R() - 0.5) * 0.5 / nb, rr: 0.85 + R() * 0.4, load: thin ? 0.52 : 1.1 - R() * 0.16, dec: thin ? 0 : dry * (0.55 + R() * 0.9), per: 6 + R() * 12, end: 1 - R() * 0.16 * (0.3 + dry * 0.5) });
  }
  for (const p of P) {
    const f = p.s / L, v = p.v;
    let pr = f < 0.08 ? ilerp(1.12, 1, f / 0.08) : 1;
    if (f > 1 - lift) pr *= Math.pow(Math.max(0, (1 - f) / lift), 0.75);
    if (o.press === false && f < 0.12) pr *= (o.start ?? 0.45) + (1 - (o.start ?? 0.45)) * f / 0.12;
    const width = Math.max(1, W * pr * (1 - 0.5 * v) * (1 + 0.07 * Math.sin(p.s * 0.19 + seed)));
    const half = (p.half = width / 2), nx = -p.ty, ny = p.tx, spread = half * (1 + (o.splay ?? 0.9) * f * f * v);
    // wet, slow ink bleeds a ragged grey rim round itself
    if (v < 0.5 && f < 0.9) M.disc(p.x, p.y, half + 1.1 + inoise1(seed + 3, p.s / 3) * 1.2, 0.47 + inoise1(seed + 4, p.s / 2) * 0.16, f, 0.99);
    for (const b of B) {
      if (f > b.end) continue;
      // the ink holds most of the way, then runs out fast near the end (sooner when the blade is fast); a dry bristle
      // still drags a broken one-pixel track to the end
      const load = Math.max(0.2, b.load - b.dec * Math.pow(f, 1.6) * (0.35 + v));
      if (!b.thin && load < 0.66 && inoise1(seed * 31 + b.i, p.s / b.per) > (load + 0.12) / 0.7) continue;
      const r = !b.thin && load < 0.5 ? 0.55 : Math.max(0.55, width / nb * 0.9 * b.rr * iclamp(load + 0.15, 0.45, 1));
      M.cur = b.i; M.disc(p.x + nx * b.off * spread, p.y + ny * b.off * spread, r, iclamp(load, 0.46, 1.15), f); M.cur = -1;
    }
  }
  // feathered spikes off the edges, trailing back the way the brush came (more when it's fast)
  const hair = o.hair ?? 0.35;
  for (let k = 0; k < P.length; k += 4) {
    const p = P[k], f = p.s / L; if (f < 0.06 || f > 0.9 || R() > hair * (0.25 + p.v * 0.5)) continue;
    const side = R() < 0.5 ? -1 : 1, nx = -p.ty * side, ny = p.tx * side, ex = p.x + nx * p.half * 0.95, ey = p.y + ny * p.half * 0.95;
    let dx = -p.tx * 0.92 + nx * 0.36, dy = -p.ty * 0.92 + ny * 0.36; const dl = Math.hypot(dx, dy); dx /= dl; dy /= dl;
    const len = 2.5 + R() * 5 * (0.5 + p.v);
    M.line(ex, ey, ex + dx * len, ey + dy * len, 1.6, 0.6, 0.9, f, -0.2);
  }
  // the press: a heavy round head where the brush lands, lumpy at the back, with a wet shine at its top left
  if (o.press !== false) {
    const p0 = P[0], r = W * (o.pressR || 0.72), cx = p0.x + p0.tx * r * 0.15, cy = p0.y + p0.ty * r * 0.15, back = Math.atan2(-p0.ty, -p0.tx);
    M.blob(cx, cy, r * 1.14, 0.5, 0, seed + 11, 0.12, 0.995);
    M.blob(cx, cy, r, 1.3, 0, seed, 0.1);
    for (let j = 0; j < 3; j++) { const an = back + (j - 1) * 0.95 + (R() - 0.5) * 0.4, rr = r * (0.34 + R() * 0.14); M.blob(cx + Math.cos(an) * r * 0.66, cy + Math.sin(an) * r * 0.66, rr * 1.25, 0.5, 0, seed + 20 + j, 0.15, 0.995); M.blob(cx + Math.cos(an) * r * 0.66, cy + Math.sin(an) * r * 0.66, rr, 1.25, 0, seed + j + 1, 0.15); }
    for (let j = 0; j < 3; j++) { const an = back + (R() - 0.5) * 2.2, d = r * (1.3 + R() * 0.6); M.disc(cx + Math.cos(an) * d, cy + Math.sin(an) * d, 0.5 + R() * 0.8, 1, 0, -1); }
    inkShine(M, cx, cy, r, 1.2);
  }
  // the thin bristles' streaks shine while wet: pale streaks running along the stroke
  if (o.sheen !== false) for (let i = 0; i < M.amt.length; i++) {
    const b = M.bid[i]; if (b < 0 || !B[b].thin || M.own[i] > 0.6) continue;
    const x = i % M.w + M.x0, y = ((i / M.w) | 0) + M.y0, n = inoise1(seed * 5 + b, M.f[i] * M.L / 7);
    if (n > 0.35) M.G[i] = n > 0.7 && M.own[i] < 0.3 ? 2 : 1;
  }
  // slow wet ink catches the light along its top edge
  for (let y = 1; y < M.h; y++) for (let x = 0; x < M.w; x++) {
    const i = y * M.w + x; if (M.amt[i] < 0.78 || M.G[i] || M.f[i] > 0.6 || M.amt[i - M.w] > 0 || (y > 1 && M.amt[i - 2 * M.w] > 0)) continue;
    const v = P[Math.min(P.length - 1, Math.round(M.f[i] * (P.length - 1)))].v;
    if (v < 0.35 && ihash(x, y, seed + 5) < 0.75) M.G[i + M.w] = M.amt[i + M.w] >= 0.78 ? 1 : 0;
  }
  // a hard flick: drops thrown off the end along the line of the stroke, each with a short tail
  if (o.flick) {
    const pe = P[P.length - 1], n = 6 + Math.floor(R() * 7); let d = 2, curl = (R() - 0.5) * 0.08;
    for (let j = 0; j < n; j++) {
      d += 1.6 + R() * 3.2 + j * 0.45; const lat = (R() - 0.5) * (1 + j * 0.45) * 1.5 + curl * d * d * 0.1 + (o.curl || 0) * d * d * 0.01;
      const x = pe.x + pe.tx * d - pe.ty * lat, y = pe.y + pe.ty * d + pe.tx * lat, r = Math.max(0.5, (1.5 - j * 0.1) * (0.6 + R() * 0.7)), f = 1 + j * 0.015;
      M.disc(x, y, r, 1, f, -1);
      M.line(x, y, x - pe.tx * (1 + r * 1.6), y - pe.ty * (1 + r * 1.6), r * 1.2, 0.5, 0.8, f, -0.5);
    }
  }
  if (o.red) for (let i = 0; i < M.amt.length; i++) if (M.amt[i] >= 0.95 && M.own[i] < 0.45 && M.own[i] >= 0) M.red[i] = 1;
  if (o.hang) M.hang = inkHang(M, o, R);
  return M.finish();
}

// ---- drips under a stroke hanging in the air: ink runs down from its underside, a drop forms, lets go, falls and
// splats on the floor right under it; a smaller drop or two follow
function inkHang(M, o, R) {
  const cands = [];
  for (let x = 0; x < M.w; x++) for (let y = M.h - 1; y >= 0; y--) {
    const i = y * M.w + x; if (M.amt[i] >= 0.6 && M.own[i] < 0.99) { if (M.f[i] > 0.15 && M.f[i] < 0.8) cands.push({ x: x + M.x0, y: y + M.y0, f: M.f[i] }); break; }
  }
  cands.sort((a, b) => a.f - b.f);
  const n = o.hang === true ? 3 : o.hang, out = [], T = o.T || INK_AIR, g = 520, ground = o.ground;
  for (let i = 0; i < n && cands.length; i++) {
    const c = cands[Math.min(cands.length - 1, Math.floor(cands.length * iclamp((i + 0.5) / n + (R() - 0.5) * 0.2, 0, 0.99)))];
    M.disc(c.x, c.y + 0.6, 1.2, 0.95, c.f, -0.3);
    const dr = { x: c.x, y: c.y + 1, t0: T.write + T.hold * 0.08 + i * 0.1 + R() * 0.08, len: 9 + R() * 12, gs: 60 + R() * 30, drops: [] };
    const nd = 1 + (R() < 0.6 ? 1 : 0) + (R() < 0.3 ? 1 : 0);
    for (let k = 0; k < nd; k++) {
      const td = dr.t0 + dr.len / dr.gs + k * (0.18 + R() * 0.1), ys = dr.y + (k ? dr.len * 0.45 : dr.len), tl = td + Math.sqrt(2 * Math.max(1, ground - ys) / g);
      dr.drops.push({ td, ys, tl, g, land: inkSplat(c.x + (R() - 0.5) * 2, ground + (R() - 0.5) * 3, { kind: k ? 'blot' : 'star', r: k ? 0.9 + R() * 0.5 : 1.5 + R() * 0.8, seed: o.seed * 13 + i * 5 + k }) });
    }
    out.push(dr);
  }
  return out;
}
function inkHangDraw(S, M, t, T) {
  if (!M.hang) return;
  const st = inkStage(t, T).s;
  for (const dr of M.hang) {
    if (t >= dr.t0 && st < 2.6) {
      const first = dr.drops[0].td, L = t < first ? Math.min(dr.len, (t - dr.t0) * dr.gs) : dr.len * 0.45, lv = Math.max(0, Math.floor(st));
      for (let j = 0; j <= L; j++) { S.put(dr.x, dr.y + j, INK_C[lv]); if (j < L * 0.5) S.put(dr.x + 1, dr.y + j, INK_C[lv]); if (j < L * 0.2) S.put(dr.x - 1, dr.y + j, INK_C[lv]); }
      if (L > 2.5) { const ty = dr.y + L; S.put(dr.x - 1, ty, INK_C[lv]); S.put(dr.x + 1, ty, INK_C[lv]); S.put(dr.x, ty + 1, INK_C[lv]); S.put(dr.x - 1, ty - 1, INK_C[lv]); S.put(dr.x + 1, ty - 1, INK_C[lv]); if (st < 0.2) S.put(dr.x - 1, ty - 1, INK_C[4]); }
    }
    for (const d of dr.drops) {
      if (t >= d.td && t < d.tl) { const a = t - d.td, y = d.ys + 0.5 * d.g * a * a, e = Math.min(3, 1 + a * 14); for (let j = 0; j <= e; j++) S.put(dr.x, y + j, INK_C[0]); }
      if (t >= d.tl) d.land.render(S, t - d.tl, { ...INK_FLOOR, write: 0.08, hold: Math.max(0, T.write + T.hold + T.dry - d.tl), dry: T.dry * 2, rest: 0, fade: T.fade * 1.5, top: T.top });
    }
  }
}

// ---- a landed drop
// kind 'star' (it hit straight down: spikes all round, some ending in beads), 'comet' (it hit moving along ang: a
// blot with a tail behind and beads flung ahead), 'blot' (a small round drop)
function inkSplat(x, y, o = {}) {
  const r = o.r || 3, seed = o.seed || 1, R = irng(seed * 104729 + 17), pad = r * 6 + 6, M = new InkMark(x - pad, y - pad, pad * 2, pad * 2, seed), kind = o.kind || 'star';
  if (kind === 'star') {
    M.blob(x, y, r * 1.6, 0.5, 0, seed + 3, 0.22, 0.995);
    M.blob(x, y, r, 1.15, 0, seed, 0.18);
    const n = 6 + Math.floor(R() * 6);
    for (let k = 0; k < n; k++) {
      const a = (k + R() * 0.7) / n * Math.PI * 2, len = r * (1.3 + R() * 1.9), c = Math.cos(a), s = Math.sin(a);
      M.line(x + c * r * 0.6, y + s * r * 0.6, x + c * len, y + s * len, Math.min(3.2, r * 0.85), 0.6, 1, 0, -0.5);
      if (R() < 0.55) { const d = len + 1.5 + R() * 3; M.disc(x + c * d, y + s * d, 0.6 + R() * 0.8, 1, 0, -1); }
    }
    for (let k = 0; k < 3 + R() * 5; k++) { const a = R() * Math.PI * 2, d = r * (2.5 + R() * 2.5); M.disc(x + Math.cos(a) * d, y + Math.sin(a) * d, 0.5 + R() * 0.5, 1, 0, -1); }
    if (r > 2.2) inkShine(M, x, y, r, 1);
  } else if (kind === 'comet') {
    const a = o.ang || 0, c = Math.cos(a), s = Math.sin(a);
    M.blob(x, y, r * 1.6, 0.5, 0, seed + 3, 0.18, 0.995);
    M.line(x, y, x - c * r * 2.6, y - s * r * 2.6, r * 2.6, 0.8, 0.5, 0, 0.99);
    M.blob(x, y, r, 1.15, 0, seed, 0.14);
    if (r > 2.2) inkShine(M, x, y, r, 1);
    let d = r * 1.6;
    for (let k = 0; k < 5 + R() * 5; k++) {
      d += r * (0.6 + R() * 1.1) + k * 0.4; const lat = (R() - 0.5) * r * (0.8 + k * 0.25), q = Math.max(0.5, r * (0.62 - k * 0.06) * (0.7 + R() * 0.6));
      const px = x + c * d - s * lat, py = y + s * d + c * lat;
      M.disc(px, py, q, 1, 0, -1); if (q > 0.8) M.line(px, py, px - c * q * 2, py - s * q * 2, q * 1.4, 0.5, 0.9, 0, -0.5);
    }
  } else {
    M.blob(x, y, r * 1.3, 0.5, 0, seed + 3, 0.2, 0.995);
    M.blob(x, y, r, 1.1, 0, seed, 0.2);
  }
  // each pixel is laid as the splash reaches it: out from the middle
  let far = 1; for (let i = 0; i < M.amt.length; i++) if (M.amt[i] > 0) far = Math.max(far, Math.hypot(i % M.w + M.x0 - x, ((i / M.w) | 0) + M.y0 - y));
  for (let i = 0; i < M.amt.length; i++) if (M.amt[i] > 0) M.f[i] = Math.hypot(i % M.w + M.x0 - x, ((i / M.w) | 0) + M.y0 - y) / far;
  return M.finish();
}

// ---- ink spreading into the floor. grain(x, y) -> {g, tx, ty}: where the raked grooves are (g) and which way they
// run; the ink runs along them, so the wash grows fingers. A wet black heart with a shine, a grey bleed, darker ink
// down the grooves, and a tide line where it stops.
class InkWash {
  constructor(cx, cy, R, o = {}) {
    this.cx = cx; this.cy = cy; this.R = R; this.seed = o.seed || 1; this.grain = o.grain || null; this.tilt = o.tilt ?? 0.8; this.reach = o.reach ?? 1.1;
    const P = Math.ceil(R * (1.2 + this.reach)) + 2, w = (this.w = P * 2 + 1), h = (this.h = P * 2 + 1), x0 = (this.x0 = Math.floor(cx) - P), y0 = (this.y0 = Math.floor(cy) - P), seed = this.seed;
    const C = new Float32Array(w * h); this.gr = new Uint8Array(w * h); this.tx = new Float32Array(w * h); this.ty = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, gr = this.grain && this.grain(x + x0, y + y0);
      if (gr && gr.g) { this.gr[i] = gr.mid ? 2 : 1; this.tx[i] = gr.tx; this.ty[i] = gr.ty; }
      C[i] = 0.75 + 0.6 * inoise2(seed, (x + x0) / 3.2, (y + y0) / 3.2);
    }
    // the pool: the cheapest way out from the middle over lumpy paper (Dijkstra over the pixels)
    this.A = this.spread(w, h, [P * w + P], (i, j, dx, dy) => C[j] * Math.hypot(dx, dy / this.tilt), R * 1.3);
    // the fingers: from the pool's edge, ink runs only down the middle of a groove, along it
    const edge = []; for (let i = 0; i < w * h; i++) if (this.gr[i] === 2 && this.A[i] > R * 0.75 && this.A[i] < R) edge.push(i);
    this.B = this.spread(w, h, edge, (i, j, dx, dy) => (this.gr[j] === 2 ? (1.6 - 0.8 * Math.abs(dx * this.tx[j] + dy * this.ty[j]) / Math.hypot(dx, dy)) * C[j] * Math.hypot(dx, dy) : 1e9), R * this.reach * 1.6, this.A);
  }
  spread(w, h, starts, cost, lim, base) {
    const A = new Float32Array(w * h).fill(1e9), H = [];
    const push = (k, i) => { H.push([k, i]); let j = H.length - 1; while (j) { const p = (j - 1) >> 1; if (H[p][0] <= H[j][0]) break; [H[p], H[j]] = [H[j], H[p]]; j = p; } };
    const pop = () => { const top = H[0], e = H.pop(); if (H.length) { H[0] = e; let j = 0; for (;;) { const l = j * 2 + 1, r = l + 1; let m = j; if (l < H.length && H[l][0] < H[m][0]) m = l; if (r < H.length && H[r][0] < H[m][0]) m = r; if (m === j) break; [H[m], H[j]] = [H[j], H[m]]; j = m; } } return top; };
    for (const i of starts) { A[i] = base ? base[i] : 0; push(A[i], i); }
    const N = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]], top = (base ? this.R : 0) + lim;
    while (H.length) {
      const [k, i] = pop(); if (k > A[i] || k > top) continue;
      const x = i % w, y = (i / w) | 0;
      for (const [dx, dy] of N) {
        const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const j = Y * w + X, c = cost(i, j, dx, dy); if (k + c < A[j]) { A[j] = k + c; push(A[j], j); }
      }
    }
    return A;
  }
  render(S, t, T = {}) {
    const grow = T.grow || 7, settle = 1 - Math.exp(-t * grow), F = this.R * settle;
    const st = inkStage(t, { write: 0, hold: T.hold ?? 1, dry: T.dry ?? 1.2, rest: T.rest ?? 0, fade: T.fade ?? 0.9 });
    const Hr = F * 0.5, seed = this.seed;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const i = y * this.w + x, a = this.A[i], X = x + this.x0, Y = y + this.y0;
      let lv, rel;
      if (a < F) {
        rel = a / F;
        lv = rel < 0.42 ? 0 : rel < 0.55 ? 1 : 4;
        if (lv === 4 && rel < 0.75 && inoise2(seed + 5, X / 3, Y / 3) < 0.45) lv = 3;
        if (F - a < 1.15 && settle > 0.75) lv = Math.min(lv, 3);
        if (st.s < 0.1 && rel < 0.42 && F > 4) {   // the wet heart shines along its top left
          const d = Math.hypot(X - this.cx, (Y - this.cy) / this.tilt) / Hr, an = Math.atan2(Y - this.cy, X - this.cx), off = Math.abs(((an + 2.2 + Math.PI) % (2 * Math.PI)) - Math.PI);
          if (d > 0.45 && d < 0.8 && off < 0.6) lv = off < 0.32 && d > 0.55 && d < 0.72 ? 5 : 3;
        }
      } else if (F > this.R * 0.6 && this.B[i] < this.R * 0.75 + iclamp((F / this.R - 0.6) / 0.4, 0, 1) * this.R * this.reach) { rel = 1; lv = this.B[i] < this.R * (0.75 + this.reach * 0.45) ? 2 : 3; }
      else continue;
      const sp = st.s - (1 - rel) * 1.6 + (inoise2(seed + 2, X / 3, Y / 3) - 0.5) * 0.6;
      lv += Math.max(0, Math.floor(sp));
      inkPut(S, X, Y, lv, seed, T.top);
    }
  }
}

// ---- thorns of ink rising out of a stroke on the floor, leaning the way it was written, taller toward its end;
// a wet shine on the way up, cracks, then they break into flakes that fly up and fall
class InkThorns {
  constructor(pts, o = {}) {
    const seed = (this.seed = o.seed || 1), R = irng(seed * 31337 + 1), H = o.h || 34;
    this.base = inkStroke(pts, { w: o.w || 8, seed, speed: 0.65, press: false, hair: 0.8, lift: 0.45, dryness: 0.9 });
    this.noBase = o.base === false;
    const P = this.base.P, L = this.base.L, dir = Math.sign(pts[pts.length - 1].x - pts[0].x) || 1;
    this.T = []; let s = 4 + R() * 4;
    while (s < L - 3) {
      const f = s / L, p = P[Math.min(P.length - 1, Math.round(f * (P.length - 1)))], h = H * (0.3 + 0.7 * Math.pow(f, 0.8)) * (0.6 + R() * 0.55);
      const th = { x: Math.round(p.x + (R() - 0.5) * 3), y: Math.round(p.y + (R() - 0.5) * 2), h, w: 1.8 + h * 0.12, bend: dir * (0.45 + R() * 0.4), t0: (o.wait || 0) + f * (o.run || 0.25) + R() * 0.04, barbs: [] };
      for (let b = 0; b < (h > 14 ? 1 + Math.floor(R() * 2.2) : 0); b++) th.barbs.push({ f: 0.25 + R() * 0.4, side: R() < 0.5 ? -1 : 1, len: 2 + R() * 3 });
      this.T.push(th);
      if (R() < 0.45) this.T.push({ x: th.x + Math.round((R() - 0.5) * 6), y: th.y + 1, h: 3 + R() * 5, w: 1.2, bend: dir * 0.4, t0: th.t0 + 0.03, barbs: [] });
      s += (o.gap || 9) * (0.55 + R() * 0.9);
    }
    this.T.sort((a, b) => a.y - b.y);
    this.crack = o.crack ?? 0.9; this.brk = this.crack + 0.12;
  }
  // every pixel of one thorn at height hc (with its tone), from the base up
  shape(th, hc, out) {
    for (let j = 0; j <= hc; j++) {
      const f = j / Math.max(1, hc), cx = th.x + th.bend * hc * f * f * f * 1.3, half = th.w * Math.pow(1 - f, 0.85) * (f < 0.1 ? 1.35 - f * 3.5 : 1), y = th.y - j;
      const xl = cx - half, xr = cx + half;
      for (let x = Math.round(xl); x <= Math.round(xr); x++) {
        const q = (x - xl) / (xr - xl + 1e-6);
        let lv = half < 1.3 ? 0 : q < 0.14 ? 0 : q < 0.24 ? 2 : q < 0.46 && f > 0.08 && f < 0.85 ? 4 : q < 0.56 ? 2 : q > 0.84 ? 0 : 1;
        out(x, y, lv, f);
      }
      for (const b of th.barbs) if (Math.abs(f - b.f) < 0.5 / hc) for (let k = 1; k <= b.len; k++) out(Math.round(cx + b.side * (half + k * 0.8)), Math.round(y - k * 0.9), 0, f);
    }
  }
  render(S, t, T = {}) {
    const top = T.top ?? 7, put = (x, y, lv) => inkPut(S, Math.round(x), Math.round(y), lv, this.seed, top);
    if (!this.noBase) this.base.render(S, t, T.base || { write: 0.2, hold: this.brk + 0.2, dry: 1, rest: 0, fade: 1, top });
    for (const th of this.T) {
      const tau = (t - th.t0) / 0.2; if (tau <= 0) continue;
      if (t < this.brk) {
        const k = tau < 1 ? 1 + 2.2 * Math.pow(tau - 1, 3) + 1.2 * Math.pow(tau - 1, 2) : 1, hc = Math.max(1, Math.round(th.h * k));
        let tip = null;
        this.shape(th, hc, (x, y, lv) => { put(x, y, lv); if (!tip || y < tip[1]) tip = [x, y]; });
        if (tau < 1 && tip) put(tip[0], tip[1], 5);
        if (t > this.crack) for (let j = 2; j < hc * 0.9; j += 1) { const f = j / hc, cx = th.x + th.bend * hc * f * f * f * 1.3; put(cx + (inoise1(this.seed + th.x, j * 0.5) - 0.5) * th.w * 1.4, th.y - j, Math.min(top, 6)); }
      } else {
        // broken: each 3x3 block of the thorn flies off on its own and steps paler; the stump stays a moment
        const hc = Math.round(th.h), a0 = t - this.brk;
        this.shape(th, hc, (x, y, lv, f) => {
          const cx = Math.floor((x - th.x + 60) / 3), cy = Math.floor((th.y - y) / 3), h1 = ihash(cx, cy, th.x * 7 + th.y), h2 = ihash(cx, cy, th.x * 11 + 3);
          if (cy === 0) { put(x, y, lv + 3 + Math.floor(a0 * 5)); return; }
          const age = a0 - (1 - f) * 0.06; if (age < 0) { put(x, y, lv); return; }
          if (age > 0.5 + h2 * 0.2 || (h1 < 0.25 && age > 0.05)) return;
          const vx = (h1 - 0.35) * 70 + th.bend * 40, vy = -(25 + h2 * 80) * (0.4 + f);
          put(x + vx * age, y + vy * age + 90 * age * age, Math.min(7, lv + 1 + Math.floor(age * 8)));
        });
      }
    }
  }
}

// ---- the vermilion seal. A carved block comes down on the floor, presses (the print comes in as its outline, then
// filled, then the ink squeezes out at its edges), and lifts away, leaving the print.
function inkGlyph(seed, n = 24) {
  const R = irng(seed * 271 + 9), G = new Uint8Array(n * n).fill(1), cut = (x, y) => { if (x >= 3 && y >= 3 && x < n - 3 && y < n - 3) G[y * n + x] = 0; };
  const node = k => 4 + k * 4, seg = (a, b, c, d) => { for (let i = 0; i <= Math.abs(c - a) + Math.abs(d - b); i++) { const x = a + Math.sign(c - a) * Math.min(i, Math.abs(c - a)), y = b + Math.sign(d - b) * Math.max(0, i - Math.abs(c - a)); cut(x, y); cut(x + 1, y); cut(x, y + 1); cut(x + 1, y + 1); } };
  const used = new Set();
  for (let w = 0; w < 9; w++) {
    let i = Math.floor(R() * 5), j = Math.floor(R() * 5), dir = Math.floor(R() * 4);
    const steps = 2 + Math.floor(R() * 4);
    for (let st = 0; st < steps; st++) {
      if (R() < 0.4) dir = (dir + (R() < 0.5 ? 1 : 3)) % 4;
      let ok = false;
      for (let tr = 0; tr < 4 && !ok; tr++) {
        const ni = i + [1, 0, -1, 0][dir], nj = j + [0, 1, 0, -1][dir];
        if (ni < 0 || nj < 0 || ni > 4 || nj > 4 || used.has([i, j, ni, nj].join())) { dir = (dir + 1) % 4; continue; }
        used.add([i, j, ni, nj].join()); used.add([ni, nj, i, j].join());
        seg(node(i), node(j), node(ni), node(nj)); i = ni; j = nj; ok = true;
      }
      if (!ok) break;
    }
  }
  for (let k = 0; k < 3; k++) { const x = node(Math.floor(R() * 5)), y = node(Math.floor(R() * 5)); cut(x, y); cut(x + 1, y); }
  return G;
}
class InkSeal {
  constructor(x, y, o = {}) {
    this.x = x; this.y = y; this.n = o.size || 24; this.d = Math.round(this.n * 0.3); this.seed = o.seed || 1; this.G = inkGlyph(this.seed, this.n);
    this.tc = o.tc ?? 0.4; this.lift = o.lift ?? 0.8;
    // the ink squeezed out from under it
    const n = this.n, hh = Math.round(n * 0.5), R = irng(this.seed * 7 + 1), M = new InkMark(x - n, y - n, n * 2, n * 2, this.seed + 1);
    for (let k = 0; k < 18; k++) {
      const side = Math.floor(R() * 4), u = R();
      let px, py, dx, dy;
      if (side === 0) { px = x - n / 2 + u * n; py = y - hh / 2 - 1; dx = (u - 0.5) * 0.6; dy = -1; }
      else if (side === 1) { px = x - n / 2 + u * n; py = y + hh / 2; dx = (u - 0.5) * 0.6; dy = 1; }
      else if (side === 2) { px = x - n / 2 - 1; py = y - hh / 2 + u * hh; dx = -1; dy = (u - 0.5) * 0.5; }
      else { px = x + n / 2; py = y - hh / 2 + u * hh; dx = 1; dy = (u - 0.5) * 0.5; }
      const len = 2 + R() * 6; M.line(px, py, px + dx * len, py + dy * len * 0.6, 2.2, 0.6, 1, 0, -0.5);
      if (R() < 0.5) M.disc(px + dx * (len + 2 + R() * 3), py + dy * (len + 2) * 0.6, 0.6 + R() * 0.6, 1, 0, -1);
    }
    this.squeeze = M.finish();
  }
  print(S, stage) {
    const { n, x, y, G } = this, hh = Math.round(n * 0.5);
    for (let r = 0; r < hh; r++) {
      const gy = Math.floor(r / hh * n), sh = Math.round((r - hh / 2) * 0.25);
      for (let gx = 0; gx < n; gx++) {
        const edge = gx < 2 || gx >= n - 2 || gy < 2 || gy >= n - 2;
        if (stage === 0 && !edge) continue;
        if (!G[gy * n + gx]) continue;
        const rim = stage >= 2 && (gx === 0 || gx === n - 1 || r === 0 || r === hh - 1);
        S.put(x - n / 2 + gx + sh, y - hh / 2 + r, INK_V[rim ? 3 : 1]);
      }
    }
  }
  block(S, h, squash) {
    const n = this.n + squash * 2, D = this.d, x0 = Math.round(this.x - n / 2), by = Math.round(this.y - this.n * 0.25 + 3 - h), fh = this.n - squash * 2, top = by - fh, G = this.G, N = this.n;
    for (let r = 1; r <= D; r++) for (let c = 0; c < n; c++) S.put(x0 + c + r * 0.55, top - r * 0.55, INK_V[r === D || c === 0 ? 4 : r < 2 ? 0 : 1]);
    for (let c = 1; c <= D * 0.55; c++) for (let r = 0; r < fh; r++) S.put(x0 + n - 1 + c, top + r - c, INK_V[c >= D * 0.55 - 1 || r === fh - 1 ? 4 : 2]);
    for (let r = 0; r < fh; r++) for (let c = 0; c < n; c++) {
      const gx = Math.floor(c / n * N), gy = Math.floor(r / fh * N), edge = c === 0 || c === n - 1 || r === fh - 1;
      S.put(x0 + c, top + r, INK_V[edge ? 4 : r === 0 || c === 1 ? 0 : G[gy * N + gx] ? 1 : 3]);
    }
  }
  render(S, t) {
    const n = this.n, tc = this.tc, c = t - tc;
    if (c >= 0) { if (c >= 0.08) this.squeeze.render(S, c - 0.08, { ...INK_FLOOR, write: 0.04, hold: 0.6 }); this.print(S, c < 0.035 ? 0 : c < 0.07 ? 1 : 2); }
    let h;
    if (t < tc - 0.1) h = 40 - 12 * ismooth(iclamp(t / (tc - 0.1), 0, 1));
    else if (t < tc) { const k = (t - tc + 0.1) / 0.1; h = 28 * (1 - k * k); }
    else if (t < this.lift) h = 0;
    else h = 50 * Math.pow((t - this.lift) / 0.25, 2);
    if (h > 60) return;
    if (h > 0 && c < 0) {   // its shadow on the floor, a fixed checker
      const rx = n * 0.55 * (1 - h / 70), ry = rx * 0.35;
      for (let y = -Math.ceil(ry); y <= ry; y++) for (let x = -Math.ceil(rx); x <= rx; x++) if ((x / rx) ** 2 + (y / ry) ** 2 <= 1 && ((x + y) & 1) === 0) S.put(this.x + x, this.y + y, INK_C[h < 16 ? 1 : 3]);
    }
    this.block(S, h, c >= 0 && c < 0.1 ? 1 : 0);
  }
}

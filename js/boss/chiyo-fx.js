'use strict';
// Chiyo's blossoms: the shapes they hit, and how all of it is drawn.
//
// In phase 1 they fall: ribbons, a pinwheel, a floor that rises. In phase 2 they grow: black boughs with
// closed buds, which all open when her sword goes home. In both, the sword can go into petals and come
// back somewhere else as a giant blade. Her own petals are in chiyo-body.js.

const CH_RED = ['#22030e', '#8c1030', '#ff4c68', '#ffd8d4'];

// ---------------------------------------------------------------- shapes

// Besides the game's own (space/ground.js): anything that has has(x, y, r), whether it touches something
// of size r there, and polys(q), its outlines when it is q of the way out (art pixels).
// holes: circles cut out of it, which are safe for anyone who is all the way inside one.
const chRound = (x, y, r) => shapePts(Shape.circle(x, y, r));
const chPolys = (s, q = 1) => (s.polys ? s.polys(q) : [shapePts(s.k === 'lane' ? { ...s, len: Math.max(4, s.len * q) } : s.k === 'band' ? { ...s, r: lerp(s.r0, s.r, Math.max(0.04, q)) } : { ...s, r: Math.max(2, s.r * q) })]);
function chHits(s, t) {
  const r = t.r || 0;
  if (s.holes && s.holes.some(h => Math.hypot(t.x - h.x, t.y - h.y) < h.r - r * 0.5)) return false;
  return s.has ? s.has(t.x, t.y, r) : Shape.hits(s, t);
}
const chCut = (s, ...holes) => ({ ...s, holes });

// A band of even width along a curve.
function chPath(pts, w) {
  return {
    k: 'path', pts, w, x: pts[0].x, y: pts[0].y,
    has(x, y, r) {
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dy = b.y - a.y, q = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
        if (Math.hypot(x - a.x - dx * q, y - a.y - dy * q) < w / 2 + r) return true;
      }
      return false;
    },
    polys(q) {
      const out = [], n = Math.max(1, Math.ceil((pts.length - 1) * q));
      for (let i = 1; i <= n; i++) {
        const a = pts[i - 1], b = pts[i];
        out.push(shapePts(Shape.lane(a.x, a.y, angTo(a, b), dist(a, b), w)));
        if (i < n) out.push(chRound(b.x, b.y, w / 2));
      }
      return out;
    },
  };
}

// The ribbons: side by side and bending together. k: which one, from -2 to 2. turn: which way they go.
const CH_RIB = { gap: 240, wide: 80, speed: 420, body: 520, bend: 70, wave: 150, time: 4.6 };
function chRibAt(k, u, turn) {
  const v = k * CH_RIB.gap + CH_RIB.bend * Math.sin(u / CH_RIB.wave), c = Math.cos(turn), n = Math.sin(turn);
  return { x: PIT.cx + u * c - v * n, y: PIT.cy + u * n + v * c };
}
// The stretch of them from tail to head. (few: how many there are, one fewer once her branch is broken)
function chRibbonShape(turn, tail, head, few) {
  const ks = few ? [-2, -1, 1, 2] : [-2, -1, 0, 1, 2], c = Math.cos(turn), n = Math.sin(turn), B = CH_RIB;
  return {
    k: 'rib', x: PIT.cx, y: PIT.cy, turn, tail, head, ks,
    has(x, y, r) {
      const dx = x - PIT.cx, dy = y - PIT.cy, u = dx * c + dy * n, v = -dx * n + dy * c;
      if (u > head + r || u < tail - r) return false;
      return ks.some(k => Math.abs(v - k * B.gap - B.bend * Math.sin(u / B.wave)) < B.wide / 2 + r);
    },
    polys() {
      const a = Math.max(-PIT.R, tail), z = Math.min(PIT.R, head), N = Math.max(1, Math.ceil((z - a) / 40));
      if (z - a < 4) return [];
      return ks.map(k => {
        const up = [], dn = [];
        for (let i = 0; i <= N; i++) {
          const u = lerp(a, z, i / N);
          for (const [l, s] of [[up, -1], [dn, 1]]) {
            let v = k * B.gap + B.bend * Math.sin(u / B.wave) + s * B.wide / 2;
            const most = Math.sqrt(Math.max(0, PIT.R * PIT.R - u * u));
            v = clamp(v, -most, most);
            l.push(thScr(PIT.cx + u * c - v * n, PIT.cy + u * n + v * c));
          }
        }
        return up.concat(dn.reverse());
      });
    },
  };
}
// Where the ones going one way cross the ones going the other.
function chCrossings(turn) {
  const out = [], c = Math.cos(turn), n = Math.sin(turn), B = CH_RIB;
  for (const k of [-1, 0, 1]) for (const m of [-1, 0, 1]) {
    let u = -B.gap * m, v = B.gap * k;
    for (let i = 0; i < 40; i++) { u = -B.gap * m - B.bend * Math.sin(v / B.wave); v = B.gap * k + B.bend * Math.sin(u / B.wave); }
    out.push({ x: PIT.cx + u * c - v * n, y: PIT.cy + u * n + v * c });
  }
  return out;
}
// Four curved arms round her, turned this far.
const CH_ARMS = { r0: 70, r1: 420, wide: 70, twist: 300 };
function chArms(x, y, turn) {
  const B = CH_ARMS;
  return {
    k: 'arms', x, y, turn,
    has(px, py, r) {
      const d = Math.hypot(px - x, py - y), a = Math.atan2(py - y, px - x), q = Math.PI / 2, off = Math.abs((((a - d / B.twist - turn + q / 2) % q) + q) % q - q / 2);
      return d > B.r0 - r && d < B.r1 + r && d * Math.sin(off) < B.wide / 2 + r;
    },
    polys() {
      return [0, 1, 2, 3].map(i => {
        const up = [], dn = [];
        for (let j = 0; j <= 14; j++) {
          const d = lerp(B.r0, B.r1, j / 14), a = turn + i * Math.PI / 2 + d / B.twist, w = Math.asin(Math.min(1, B.wide / 2 / d));
          up.push(thScr(x + Math.cos(a - w) * d, y + Math.sin(a - w) * d)); dn.push(thScr(x + Math.cos(a + w) * d, y + Math.sin(a + w) * d));
        }
        return up.concat(dn.reverse());
      });
    },
  };
}
// The whole floor, but for a few drifting circles. t: seconds since it rose, wide: how much wider they are
const CH_HOLES = { n: 4, r: 115, out: 360, speed: 0.32 };
function chHoles(t, a0, wide = 1) {
  const B = CH_HOLES;
  const holes = Array.from({ length: B.n }, (_, k) => { const a = a0 + k / B.n * TAU + B.speed * t, d = B.out * (1 - 0.1 * Math.sin(t * 1.1 + k)); return { x: PIT.cx + Math.cos(a) * d, y: PIT.cy + Math.sin(a) * d, r: B.r * wide }; });
  return chCut(Shape.circle(PIT.cx, PIT.cy, PIT.R), ...holes);
}

// A warning made of any of these, drawn as one, with the holes left out. k: how near it is.
// (thWarnAll in thole-energy.js, which this follows, can't leave anything out)
const CH_TONE = { red: [255, 50, 40], blue: [90, 170, 255], grab: [214, 12, 58] };
function chWarn(g, shapes, k, kind = 'red') {
  const live = kind === 'live', L = PixLayer.begin(g), W = L.vw, H = L.vh, n = W * H, [cr, cg, cb] = CH_TONE[live ? 'red' : kind];
  for (const m of ['a', 'b']) if (!TH_MASK[m] || TH_MASK[m].length < n) TH_MASK[m] = new Uint8Array(n); else TH_MASK[m].fill(0, 0, n);
  let x0 = W, x1 = 0, y0 = H, y1 = 0;
  const spans = (pts, fn) => polySpans(pts, (y, a, b) => { y -= L.oy; a = Math.max(0, a - L.ox); b = Math.min(W, b - L.ox); if (y >= 0 && y < H && a < b) fn(y, a, b); });
  const A = TH_MASK.a, B = TH_MASK.b;
  const stamp = (m, q) => {
    for (const s of shapes) for (const p of chPolys(s, q)) spans(p, (y, a, b) => { m.fill(1, y * W + a, y * W + b); x0 = Math.min(x0, a); x1 = Math.max(x1, b); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); });
    // (a hole is only cut out of everything, so shapes with holes are always marked by themselves)
    for (const s of shapes) for (const h of s.holes || []) spans(chRound(h.x, h.y, h.r), (y, a, b) => m.fill(0, y * W + a, y * W + b));
  };
  // (nothing is marked outside the court)
  const [ex, ey] = thScr(PIT.cx, PIT.cy), eR = (PIT.R - 4) * ART_S;
  const clip = m => { for (let y = y0; y < y1; y++) { const d = (y + L.oy - ey) / TILT, r = d * d < eR * eR ? Math.sqrt(eR * eR - d * d) : -1, a = clamp(Math.round(ex - r) - L.ox, 0, W), b = clamp(Math.round(ex + r) - L.ox, 0, W); if (r < 0) m.fill(0, y * W, y * W + W); else { m.fill(0, y * W, y * W + a); m.fill(0, y * W + b, y * W + W); } } };
  stamp(A, 1); clip(A);
  const q = clamp(k, 0, 1);
  if (q > 0.02 && !live) { stamp(B, q); clip(B); }
  const tone = (al, w = 0) => packRGB(cr + (255 - cr) * w, cg + (255 - cg) * w, cb + (255 - cb) * w, al * 255);
  const edge = tone(0.95, 0.12), soft = tone(0.42), base = tone(live ? 0.24 : 0.15), dark = tone(0.34), hatch = tone(0.46), rim = tone(q < 1 ? 0.62 : 0.34, 0.1);
  const inside = (m, i, x, y) => (x > 0 && y > 0 && x < W - 1 && y < H - 1 ? m[i - 1] && m[i + 1] && m[i - W] && m[i + W] : 1);
  // (straight into the layer: a whole court of it is a great many pixels)
  const px = L.px;
  for (let y = y0; y < y1; y++) for (let x = x0, i = y * W + x0, o = y * L.w + x0, v = (((x0 + L.ox + y + L.oy) % 8) + 8) % 8; x < x1; x++, i++, o++, v = v === 7 ? 0 : v + 1) {
    if (!A[i]) continue;
    px[o] = !inside(A, i, x, y) ? edge : !B[i] ? (A[i - 2] && A[i + 2] ? base : soft) : !inside(B, i, x, y) ? rim : v < 2 ? hatch : dark;
  }
  if (x1 > x0 && y1 > y0) { L.x0 = Math.min(L.x0, x0); L.x1 = Math.max(L.x1, x1); L.y0 = Math.min(L.y0, y0); L.y1 = Math.max(L.y1, y1); }
  L.end();
}

// The petal she lets fall, turning over. w: bright, p: pink, d: its darker side
const CH_FALL = [
  ['...ww.ww...', '..wwwwwww..', '.wwwwwwwpp.', '.wwwwwwppp.', '..wwwwppp..', '...wwppp...', '....ppd....', '.....d.....'],
  ['...........', '.www...ww..', 'wwwwwwwwwp.', '.wwwwwwwpp.', '..wwwppppd.', '....pppd...', '......d....', '...........'],
  ['...........', '...........', '.dddddddd..', 'wwwwwwwwwdd', '.wwwwwwwpd.', '..ppppppd..', '...........', '...........'],
  ['.....ww....', '...wwwww...', '..wwwwwwp..', '..wwwwwwpp.', '...wwwwpp..', '....wwppp..', '....ppd....', '....d......'],
];

// ---------------------------------------------------------------- flowers

// A blossom as pixels [x, y, tone], seen from a little above. r: how big (art pixels), n: which way round
const chFlowers = {};
function chFlower(r, n) {
  r = Math.max(1, Math.round(r)); n = ((n % 3) + 3) % 3;
  const key = r * 4 + n;
  if (chFlowers[key]) return chFlowers[key];
  const out = [];
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const X = x, Y = y / 0.78, d = Math.hypot(X, Y) / (r + 0.2), a = Math.atan2(Y, X) + n * 0.42, c = Math.cos(a * 5), edge = 0.74 + 0.26 * c;
    if (d > edge) continue;
    // a notch at the end of each petal
    if (r > 3 && c > 0.93 && d > edge - 0.14) continue;
    out.push([x, y, d < 0.2 ? 0 : d < 0.36 ? 1 : c < -0.45 ? 2 : d > edge - 0.2 ? 4 : 3]);
  }
  return (chFlowers[key] = out);
}
const CH_FLOWER = {
  pink: ['#b83c62', '#e87c9c', '#f2a4ba', '#ffd2dc', '#fff2f0'],
  red: ['#ffd87c', '#8c1030', '#a8183c', '#e0344e', '#ff8c8c'],
};
let chTones = null;
const chTone = red => { chTones = chTones || { pink: CH_FLOWER.pink.map(c => PK(chDim(c, 0.82))), red: CH_FLOWER.red.map(c => PK(chDim(c, 0.82))) }; return red ? chTones.red : chTones.pink; };
function chBlossom(L, X, Y, r, n, red) { const C = chTone(red); for (const [x, y, t] of chFlower(r, n)) L.dot(X + x, Y + y, C[t]); }

// ---------------------------------------------------------------- boughs

// A bough: black wood that branches out over a shape on the floor, with closed buds on it.
// From 'bud' it can be armed (she's reaching for her sleeve), and then it blooms or withers.
class ChBough {
  // grow: how long it takes. n: how many buds
  constructor(shape, from, o = {}) {
    Object.assign(this, { shape, t: 0, state: 'bud', armed: 0, red: true, grow: 0.5, n: 24, ...o });
    this.nodes = [{ x: from.x, y: from.y, par: -1, t0: 0, t1: 0.02 }];
    const box = this.spots(this.n);
    while (box.length) {
      // whichever is nearest to what has grown so far
      let best = null, bd = 1e9;
      box.forEach((p, i) => this.nodes.forEach((q, j) => { const d = dist(p, q) + j * 0.5; if (d < bd) { bd = d; best = [i, j]; } }));
      const [p] = box.splice(best[0], 1), par = this.nodes[best[1]];
      this.nodes.push({ x: p.x, y: p.y, par: best[1], d: par.d === undefined ? bd : par.d + bd, size: rand(0.75, 1.25), seed: Math.floor(rand(99)), bend: rand(-0.2, 0.2) });
    }
    // twigs off to either side, with a bud on the end of each
    if (this.n) for (let i = this.nodes.length - 1; i > 0; i--) {
      const q = this.nodes[i], p = this.nodes[q.par], a = angTo(p, q);
      for (const sd of [1, -1]) {
        if (Math.random() < 0.25) continue;
        const k = rand(0.3, 0.95), l = rand(17, 34), b = a + sd * rand(0.6, 1.2), t = { x: lerp(p.x, q.x, k) + Math.cos(b) * l, y: lerp(p.y, q.y, k) + Math.sin(b) * l, r: -2 };
        if (chHits(this.shape, t)) this.nodes.push({ x: t.x, y: t.y, par: i, side: { x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k) }, d: q.d + l, size: rand(0.7, 1), seed: 1, bend: rand(-0.3, 0.3) });
      }
    }
    const far = Math.max(1, ...this.nodes.map(q => q.d || 0));
    for (const q of this.nodes) if (q.par >= 0) { q.t1 = q.d / far * this.grow; q.t0 = (this.nodes[q.par].d || 0) / far * this.grow; }
  }
  // points spread over the shape, none too near another
  spots(n) {
    const s = this.shape, out = [];
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of chPolys(s)) for (const [x, y] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    for (let i = 0; i < n * 30 && out.length < n; i++) {
      const p = { x: rand(x0, x1) / ART_S, y: rand(y0, y1) / ART_S / TILT, r: -10 };
      if (!chHits(s, p) || Math.hypot(p.x - PIT.cx, p.y - PIT.cy) > PIT.R - 12) continue;
      const gap = 30 * (1 - i / (n * 30)) + 12;
      if (out.every(q => dist(p, q) > gap)) out.push(p);
    }
    return out;
  }
  go(state) { if (this.state === 'bud') { this.state = state; this.since = 0; } }
  get gone() { return this.state !== 'bud' && this.since > (this.state === 'bloom' ? 1.1 : 0.8); }
  step(dt) { this.t += dt; if (this.since !== undefined) this.since += dt; this.lit = chase(this.lit || 0, this.armed ? 1 : 0, 6, dt); }
  draw(L) {
    const C = (ChBough.C = ChBough.C || ['#0c060c', '#281420', '#50283c'].map(PK)), gone = this.state === 'bud' ? 0 : clamp(this.since / (this.state === 'bloom' ? 1 : 0.7) - 0.15, 0, 1), N = this.nodes, B = (ChBough.B = ChBough.B || ['#5c0c24', '#a81c3c', '#ff4c64', '#ffd0c8'].map(PK));
    N.forEach((q, i) => {
      if (q.par < 0 || this.t < q.t0) return;
      const p = q.side || N[q.par], k = clamp((this.t - q.t0) / Math.max(0.03, q.t1 - q.t0), 0, 1), [ax, ay] = thScr(p.x, p.y), [bx, by] = thScr(q.x, q.y), dx = bx - ax, dy = by - ay, n = Math.ceil(Math.hypot(dx, dy)), thick = q.d < 90 ? 2 : 1;
      for (let j = 0; j <= n * k; j++) {
        if (gone && hash2(i, j, 5) < gone) continue;
        const u = j / Math.max(1, n), w = Math.sin(u * Math.PI) * q.bend, jag = (hash2(i, j >> 2, 9) - 0.5) * 1.6, x = Math.round(ax + dx * u - dy * w + jag), y = Math.round(ay + dy * u + dx * w * 0.6);
        L.row(x - 1, y + 1, thick + 2, C[0]); L.row(x, y - thick + 1, thick + 1, C[1]); L.dot(x, y - thick, C[2]);
      }
    });
    if (this.state !== 'bud') return;
    N.forEach((q, i) => {
      if (q.par < 0 || this.t < q.t1) return;
      const [x, y] = thScr(q.x, q.y).map(Math.round), up = clamp((this.t - q.t1) / 0.2, 0, 1), puls = 0.5 + 0.5 * Math.sin(this.t * (4 + this.lit * 14) + i), hot = this.lit * 0.7 + puls * 0.3;
      const X = x + (this.lit > 0.5 && Math.floor(this.t * 24 + i) % 3 === 0 ? 1 : 0), s = q.size * up;
      // a fat bud on a short stalk, splitting open a little once it's armed
      L.row(X - 1, y - 7, 3, B[0]); L.row(X - 2, y - 6, 5, B[0]); L.row(X - 3, y - 5, 7, B[0]); L.row(X - 3, y - 4, 7, B[0]); L.row(X - 2, y - 3, 5, B[0]); L.row(X - 1, y - 2, 3, B[0]); L.row(X, y - 1, 1, C[2]);
      if (s > 0.55) { L.row(X - 1, y - 6, 2, hot > 0.5 ? B[2] : B[1]); L.row(X - 2, y - 5, 4, hot > 0.6 ? B[2] : B[1]); L.row(X - 2, y - 4, 5, B[1]); L.row(X - 1, y - 3, 3, B[1]); L.row(X - 1, y - 5, 2, hot > 0.72 ? B[3] : B[2]); }
      if (this.lit > 0.4) { L.dot(X, y - 8, B[3]); L.dot(X, y - 6, B[3]); L.dot(X, y - 5, B[3]); }
    });
  }
}

// ---------------------------------------------------------------- things that stand up

// One of Grove's small trees. Two light attacks or a heavy one cut it down, and then it can't bloom.
class ChTree {
  constructor(x, y, born) { Object.assign(this, { x, y, z: 0, r: 22, thing: true, t: -born, hp: 2, seed: Math.floor(rand(99)), flip: Math.random() < 0.5 ? -1 : 1, shake: 0, armed: false, gone: false }); }
  get live() { return this.hp > 0 && !this.state; }
  update(dt) { this.t += dt; this.shake = chase(this.shake, 0, 9, dt); if (this.state) { this.left -= dt; if (this.left <= 0) this.gone = true; } }
  hit(whole) {
    if (!this.live || this.t < 0) return;
    this.hp -= whole ? 2 : 1; this.shake = 4;
    Sfx.play('chSnap', this.hp <= 0 ? 1 : 0);
    FX.bitBurst(this.x, this.y, 40, this.hp <= 0 ? 22 : 9, { speed: 240, up: 200, cols: ['#50283c', '#ff4c64', '#8c1030'] });
    if (this.hp <= 0) this.end('wither');
  }
  end(state) { if (this.state) return; this.state = state; this.left = state === 'bloom' ? 0.9 : 0.6; }
  draw(g) {
    if (this.t < 0) return;
    const L = PixLayer.begin(g), up = smooth(clamp(this.t / 0.22, 0, 1)), [sx, sy] = thScr(this.x, this.y), X = Math.round(sx + Math.sin(G.time * 70) * this.shake * 0.5), Y = Math.round(sy), C = (ChTree.C = ChTree.C || ['#0c060c', '#2c1622', '#5c3044'].map(PK)), B = (ChTree.B = ChTree.B || ['#5c0c24', '#a81c3c', '#ff4c64', '#ffd0c8'].map(PK)), f = this.flip, gone = this.state ? clamp(1 - this.left / 0.6, 0, 1) : 0, hot = this.armed ? 0.6 + 0.4 * Math.sin(this.t * 20) : 0.3 + 0.3 * Math.sin(this.t * 4 + this.seed);
    const limb = (x0, y0, x1, y1, w) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let j = 0; j <= n; j++) { if (gone && hash2(j, y1, this.seed) < gone) continue; const x = Math.round(X + lerp(x0, x1, j / n) * f * up), y = Math.round(Y - lerp(y0, y1, j / n) * up), q = Math.max(1, Math.round(w * (1 - j / n * 0.5))); L.row(x - 1, y, q + 2, C[0]); L.row(x, y, q, C[1]); L.dot(x, y, C[2]); } };
    limb(0, 0, 2, 14, 4); limb(2, 13, -3, 26, 3); limb(-3, 25, 3, 38, 2); limb(1, 17, 13, 27, 2); limb(12, 26, 17, 36, 1); limb(-3, 25, -14, 33, 2); limb(-13, 32, -15, 41, 1); limb(0, 31, 9, 42, 1);
    for (const q of [-3, 3, 6]) L.row(X + q - 1, Y + (q > 4 ? 0 : 1), 3, C[0]);
    if (up > 0.9) [[3, 39], [13, 28], [17, 37], [-14, 34], [-15, 42], [9, 43], [-5, 27], [7, 23], [-9, 30], [2, 33]].forEach(([x, y], i) => {
      const px = X + Math.round(x * f), py = Y - y;
      if (this.state === 'bloom') { chBlossom(L, px, py, 2 + 5 * Math.sin(Math.min(1, (0.9 - this.left) / 0.5) * Math.PI * 0.6), i, true); return; }
      if (this.state) return;
      L.row(px - 1, py - 1, 3, B[0]); L.row(px - 1, py, 3, B[1]); L.row(px, py + 1, 2, B[1]); L.dot(px, py, hot > 0.55 ? B[3] : B[2]); if (hot > 0.75) L.dot(px, py - 2, B[2]);
    });
    L.end();
  }
}

// Part of the ring of hanging branches. All of them come down together.
class ChWeep {
  constructor(x, y, i, down) { Object.assign(this, { x, y, z: 0, r: 10, thing: true, i, t: -down, gone: false }); }
  update(dt) { this.t += dt; if (this.state) { this.left -= dt; if (this.left <= 0) this.gone = true; } }
  end(state) { if (this.state) return; this.state = state; this.left = state === 'bloom' ? 0.9 : 0.7; }
  draw(g) {
    if (this.t < -0.5) return;
    const L = PixLayer.begin(g), [sx, sy] = thScr(this.x, this.y), C = (ChTree.C = ChTree.C || ['#0c060c', '#2c1622', '#5c3044'].map(PK)), B = (ChTree.B = ChTree.B || ['#5c0c24', '#a81c3c', '#ff4c64', '#ffd0c8'].map(PK)), drop = this.t < 0 ? this.t * this.t * 4 * 170 : 0, gone = this.state ? clamp(1 - this.left / 0.7, 0, 1) : 0;
    for (let s = 0; s < 3; s++) {
      const x0 = sx + (s - 1) * 9 + (hash2(this.i, s, 3) - 0.5) * 5, len = 78 + hash2(this.i, s, 4) * 26;
      for (let j = 0; j < len; j++) {
        if (gone && hash2(j >> 1, s, this.i) < gone) continue;
        const k = j / len, x = Math.round(x0 + Math.sin(k * 3 + this.i + G.time * 0.9) * (1 - k) * 1.2 + Math.sin(j * 0.13 + s * 2 + this.i) * 2 * k * (1 - k) * 2), y = Math.round(sy - j - drop), see = k > 0.62 ? (hash2(x, y, 2) > (k - 0.62) / 0.38) : true;
        if (!see) continue;
        L.dot(x, y, C[0]); L.dot(x + 1, y, k < 0.75 ? C[2] : C[1]);
        // dark leaves all the way down, so it hangs like a curtain
        if (j % 3 === 0 && this.state !== 'wither') { const w = hash2(j, s, this.i + 9), sd = w > 0.5 ? 1 : -1, c = w * 7 % 1 > 0.55 ? B[1] : B[0]; L.row(x + (sd > 0 ? 1 : -3), y, 3, c); L.row(x + (sd > 0 ? 2 : -3), y + 1, 2, w * 3 % 1 > 0.5 ? C[1] : B[0]); }
        if (j % 9 === (s * 3 + this.i) % 9 && k < 0.85) {
          const sd = (j >> 3) % 2 ? 1 : -1;
          if (this.state === 'bloom') chBlossom(L, x + sd * 2, y, 1 + 4 * Math.sin(Math.min(1, (0.9 - this.left) / 0.5) * Math.PI * 0.6), j, true);
          else if (!this.state) { L.row(x + sd * 3 - 1, y, 3, B[1]); L.row(x + sd * 3 - 1, y + 1, 2, B[2]); L.dot(x + sd * 3, y + 2, Math.sin(this.t * (this.armed ? 20 : 4) + j) > 0.2 ? B[3] : B[2]); }
        }
      }
    }
    L.end();
  }
}

// ---------------------------------------------------------------- all of it together

class ChFx {
  constructor(T) { this.T = T; this.clear(); }
  clear() {
    this.giants = []; this.boughs = []; this.blooms = []; this.flows = []; this.marks = []; this.fields = []; this.trails = []; this.one = null; this.lost = null; this.air = [];
    for (const q of this.stood || []) q.end('wither');
    this.stood = [];
  }
  // Whatever she was in the middle of comes to nothing, harmlessly.
  hush() {
    for (const b of this.boughs) b.go('wither');
    for (const q of this.stood) q.end('wither');
    for (const q of this.giants) if (q.cut === undefined) { q.cut = 0; for (let i = 0; i < 26; i++) { const p = this.onGiant(q, Math.random()); if (p) this.T.petal(p.x, p.y, p.u, rand(-90, 90), rand(-60, 60), rand(-10, 90)); } }
    this.fields = []; this.one = null; this.tip = null;
  }
  get red() { return this.T.crim > 0.5; }

  // ---- what her movements ask for

  // the petal she lets go of
  drop(p, dur) { this.one = { ...p, t0: this.T.t, dur, lift: 0, sway: rand(TAU) }; }
  whirl(r, dur) { const T = this.T; this.marks.push({ k: 'whirl', x: T.x, y: T.y, r, t: 0, dur, a: rand(TAU) }); Sfx.play('chWhirl'); }
  trail(dur) { this.trails.push({ t: 0, dur, pts: [] }); }
  thrust(len) { const T = this.T, h = T.hand; this.marks.push({ k: 'thrust', x: T.x, y: T.y, u: h.u, a: T.dir, len, t: 0, dur: 0.26 }); Cam.shake(6, 0.2); }
  fall(len) { const T = this.T; this.marks.push({ k: 'fall', x: T.x, y: T.y, u: 2, a: T.dir, len, t: 0, dur: 0.4 }); }
  scratch() { const T = this.T; for (let i = 0; i < 16; i++) { const p = T.onBlade(CH_BLADE); FX.bit(p.x + rand(-12, 12), p.y + rand(-8, 8), { z: 4, vz: rand(60, 200), vx: rand(-90, 90), vy: rand(-60, 60), cols: ['#ffffff', '#ff8c8c', '#8c1030'] }); } }
  // her sword slides away across the floor, and later goes back to her as petals
  spill() { const T = this.T, c = T.rig.J.cuffL, a = T.dir - 0.5; this.lost = { x: c.x, y: c.y, u: c.u, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, a, spin: 7, t: 0 }; Sfx.play('chSlide'); }
  recall() {
    const q = this.lost; this.lost = null;
    if (!q) return;
    this.flow(() => ({ x: q.x + rand(-40, 40), y: q.y + rand(-20, 20), u: 6 }), () => this.T.rig.J.cuffL, 0.6, 40, 60);
    Sfx.play('chGather');
  }
  // petals streaming from one place to another. from and to give points
  flow(from, to, dur, n, arc = 90) { for (let i = 0; i < n; i++) this.air.push({ from: from(i / n), to, t: -rand(dur * 0.5), dur: dur * rand(0.7, 1), arc: arc * rand(0.4, 1.4), side: rand(-70, 70), seed: rand(99), tone: Math.floor(rand(3)), red: this.red }); if (this.air.length > 500) this.air.splice(0, this.air.length - 500); }

  // Flowers opening all over a shape. (its boughs open separately)
  bloom(shapes, size = 1) {
    for (const s of shapes) {
      const b = new ChBough(s, { x: s.x, y: s.y }, { n: clamp(Math.round(this.area(s) / 2100), 8, 60) });
      for (const q of b.nodes) if (q.par >= 0) this.blooms.push({ x: q.x, y: q.y, r: rand(3.4, 7.2) * size, t: -rand(0.12), n: Math.floor(rand(3)), z: rand(2, 16), red: this.red });
    }
    if (this.blooms.length > 240) this.blooms.splice(0, this.blooms.length - 240);
  }
  area(s) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of chPolys(s)) for (const [x, y] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return Math.min(9e5, (x1 - x0) / ART_S * (y1 - y0) / ART_S / TILT) * 0.6; }

  // ---- the giant blades

  // All of its times are the movement's own.
  //   kind: 'fall' (swings down along a), 'sweep' (from a0 to a1), 'drop' (comes down flat) or 'stand' (point down)
  //   x, y: its hilt. form: [from, until] when it gathers. hit: when it strikes. out: when it comes apart
  giant(o) { const q = { len: 430, wide: 11, seed: Math.floor(rand(99)), red: this.red, ...o }; this.giants.push(q); return q; }
  // where its hilt is, and which way it points, at time t
  giantAt(q, t) {
    const up = smooth(clamp((t - q.form[0]) / (q.form[1] - q.form[0]), 0, 1)), on = clamp((t - q.hit + 0.14) / 0.14, 0, 1), e = on * on;
    if (q.kind === 'fall') { const p = lerp(lerp(0.9, 1.28, clamp((t - q.form[0]) / (q.hit - q.form[0]), 0, 1)), 0.02, e); return { x: q.x, y: q.y, u: lerp(26, 8, e), a: q.a, p, up, len: lerp(q.len, q.reach || q.len, e) }; }   // (it stretches as it comes down, to the end of its mark)
    if (q.kind === 'sweep') {
      const back = smooth(clamp((t - q.form[1]) / (q.hit - q.form[1] - 0.1), 0, 1)) * 0.22, s = clamp((t - q.hit + 0.04) / 0.17, 0, 1), dir = Math.sign(q.a1 - q.a0);
      return { x: q.x, y: q.y, u: 22, a: lerp(q.a0 - dir * back, q.a1, smooth(s)), p: 0.1 * (1 - s), up };
    }
    if (q.kind === 'stand') { const k = clamp((t - q.form[0]) / 0.3, 0, 1); return { x: q.x, y: q.y, u: lerp(q.len + 240, q.len - 12, k * k), a: 0, p: -Math.PI / 2, up: 1 }; }
    return { x: q.x, y: q.y, u: lerp(250 + Math.sin(t * 2) * 8, 6, e), a: q.a, p: 0, up };
  }
  onGiant(q, k) {
    if (this.T.t < q.form[0]) return null;
    const w = this.giantAt(q, this.T.t), d = k * (w.len || q.len), c = Math.cos(w.p);
    return { x: w.x + Math.cos(w.a) * c * d, y: w.y + Math.sin(w.a) * c * d, u: Math.max(2, w.u + Math.sin(w.p) * d) };
  }
  drawGiant(L, q) {
    const t = this.T.t, w = this.giantAt(q, t), out = q.cut !== undefined ? clamp(q.cut / 0.5, 0, 1) : clamp((t - q.out) / 0.55, 0, 1), form = w.up * (1 - out);
    if (form < 0.02) return;
    const len = w.len || q.len, c = Math.cos(w.p), end = { x: w.x + Math.cos(w.a) * c * len, y: w.y + Math.sin(w.a) * c * len, u: w.u + Math.sin(w.p) * len }, [ax, ay] = thScr(w.x, w.y, w.u), [bx, by] = thScr(end.x, end.y, end.u), dx = bx - ax, dy = by - ay, n = Math.ceil(Math.hypot(dx, dy)) || 1, ux = dx / n, uy = dy / n;
    // the edge is on whichever side it's moving toward
    let nx = -uy, ny = ux;
    const sd = q.kind === 'sweep' ? Math.sign(q.a1 - q.a0) : q.kind === 'fall' || q.kind === 'drop' ? (ny > 0 ? 1 : -1) : 1;
    nx *= sd; ny *= sd;
    // dark, then the flowers it's made of from its back to its edge, and the edge itself
    const C = (ChFx.C = ChFx.C || [['#2c0a22', '#5c1e44', '#8c3460', '#b45480', '#d27c9c', '#f0b4c4', '#fff6f2'], ['#140208', '#38061a', '#680e28', '#9c1c38', '#c43c50', '#ec7c80', '#ffe8dc'], ['#08031e', '#1c1060', '#33208c', '#4a2aa8', '#7c5cff', '#b49cff', '#f0e6ff']].map(a => a.map(v => PK(chDim(v, 0.78)))))[q.shade ? 2 : q.red ? 1 : 0];
    const tk = Math.floor(G.time * 14), all = q.kind === 'drop' || q.kind === 'stand' ? 1.2 : 1, gone = (i, j) => hash2((i + tk) >> 2, (j + 40) >> 1, q.seed) > form * 1.15 * all;
    const at = k => { const b = -Math.sin(k * Math.PI * 0.94) * n * 0.034; return [ax + ux * k * n + nx * b, ay + uy * k * n + ny * b]; };
    // half as wide as it is, back and edge: the tip is cut across from the edge to the back
    const back = k => q.wide * (0.92 - k * 0.2), edge = k => q.wide * (0.92 - k * 0.2) - (k > 0.88 ? Math.pow((k - 0.88) / 0.12, 1.5) * q.wide * 1.44 : 0);
    for (let i = 0; i <= n; i++) {
      const k = i / n, [cx, cy] = at(k), hi = edge(k), lo = -back(k);
      for (let j = Math.floor(lo) - 1; j <= hi + 1; j++) {
        if (gone(i, j)) continue;
        const x = Math.round(cx + nx * j), y = Math.round(cy + ny * j), v = j < lo || j > hi ? C[0] : C[1 + (hash2(i >> 1, j, q.seed) > 0.6 ? 1 : 0)];
        L.dot(x, y, v); L.dot(x + 1, y, v);
      }
    }
    // (they stay where they are on the blade, and turn a little now and then)
    const gap = 4.6, many = Math.floor(n / gap), rows = Math.max(2, Math.round(q.wide * 1.7 / gap));
    for (let i = 0; i < many; i++) for (let r = 0; r < rows; r++) {
      const id = i * 13 + r, k = clamp((i + (r % 2) * 0.5 + (hash2(id, 3, q.seed) - 0.5) * 0.5) / many, 0, 1), hi = edge(k) - 2.4, lo = -back(k) + 2, e = (r + 0.5 + (hash2(id, 4, q.seed) - 0.5) * 0.5) / rows, j = lerp(-back(0) + 2, edge(0) - 2.4, e);
      if (j > hi || j < lo || hash2(id, 5, q.seed) > form * 1.1 * all) continue;
      const [cx, cy] = at(k), X = Math.round(cx + nx * j), Y = Math.round(cy + ny * j), big = 2 + (hash2(id, 6) > 0.45 ? 1 : 0), lit = clamp(Math.floor(e * 2.6 + hash2(id, 7) * 0.9), 0, 2);
      for (const [x, y, t] of chFlower(big, Math.floor(hash2(id, 8) * 3 + G.time * 2 * hash2(id, 9)))) L.dot(X + x, Y + y, C[clamp((t === 0 ? 1 : t === 1 ? 2 : t === 2 ? 2 : 3) + lit - (t === 0 ? lit : 0), 0, 5)]);
    }
    const run = (G.time * 1.1 + q.seed) % 1.6;
    for (let i = 0; i <= n; i++) {
      const k = i / n, [cx, cy] = at(k), hi = edge(k);
      if (gone(i, 9)) continue;
      const glint = Math.abs(k - run) < 0.05;
      for (let j = 0; j < (glint ? 4 : 2); j++) { if (hi - j < -back(k)) break; const x = Math.round(cx + nx * (hi - j)), y = Math.round(cy + ny * (hi - j)); L.dot(x, y, C[j === 0 ? 6 : glint ? 6 : 5]); }
      const x = Math.round(cx - nx * back(k)), y = Math.round(cy - ny * back(k));
      L.dot(x, y, C[4]);
    }
    // the hilt below it, wrapped, with a tassel of petals
    if (form > 0.3 && q.kind !== 'stand') {
      const hl = Math.min(46, q.wide * 3.4), hw = Math.max(2, q.wide * 0.34);
      for (let i = 0; i < hl; i++) for (let j = -Math.ceil(hw) - 1; j <= hw + 1; j++) {
        const x = Math.round(ax - ux * i + nx * j), y = Math.round(ay - uy * i + ny * j), wrap = modp(i + Math.abs(j) * 1.4, 7) < 2.4;
        L.dot(x, y, Math.abs(j) > hw || i > hl - 2 ? C[0] : wrap ? C[5] : C[2]); L.dot(x + 1, y, Math.abs(j) > hw || i > hl - 2 ? C[0] : wrap ? C[4] : C[2]);
      }
    }
    // a blossom for a guard, and loose petals coming off it
    if (form > 0.4) { for (const [x, y] of chFlower(q.wide * 1.25, 0)) L.dot(Math.round(ax) + x, Math.round(ay) + y, C[0]); for (const [x, y, t] of chFlower(q.wide * 1.1, 0)) L.dot(Math.round(ax) + x, Math.round(ay) + y, C[[6, 3, 2, 4, 5][t]]); }
    for (let i = 0; i < 26; i++) { const k = hash2(i, q.seed, 1), s = (G.time * (0.5 + hash2(i, 2) * 0.6) + hash2(i, 3)) % 1, off = (hash2(i, 4) - 0.5) * 2 * (q.wide + 4 + s * 16); if (form > 0.2) this.T.drawPetal(L, { t: G.time + i, seed: i, tone: i % 3, red: q.red }, Math.round(ax + ux * k * n + nx * off), Math.round(ay + uy * k * n + ny * off + s * 7)); }
  }

  // ---- the moving fields: ribbons, the pinwheel and the rising floor

  // at(): its shape now, or null. Its petals are drawn inside that
  field(o) { this.fields.push({ t: 0, seed: Math.floor(rand(99)), red: this.red, ...o }); return this.fields[this.fields.length - 1]; }
  drawField(L, f) {
    const s = f.at(), T = this.T;
    if (!s) return;
    // up: how high on its wave each one is, from 0 to 1. The top of a wave is brighter
    const C = f.red ? (ChFx.K = ChFx.K || ['#5c0c22', '#98183a', '#d43450', '#ff7078', '#ffc4b4'].map(c => PK(chDim(c, 0.8)))) : chTone(false), now = G.time, put = (i, x, y, z, up) => {
      const [x0, y0] = thScr(x, y, z), X = Math.round(x0), Y = Math.round(y0), v = clamp(Math.floor(up * 3.4 + hash2(i, 11) * 1.2), 0, 3), hi = C[Math.min(4, v + 1)], lo = C[Math.max(0, v - 1)], n = Math.floor(now * 5 + i * 0.37) % 4;
      if (i % 23 === 0) { chBlossom(L, X, Y, 3, i, f.red); return; }
      if (n === 0) { L.row(X, Y, 3, hi); L.row(X + 1, Y + 1, 2, lo); } else if (n === 1) { L.row(X, Y, 2, hi); L.row(X, Y + 1, 3, lo); } else if (n === 2) { L.row(X + 1, Y - 1, 2, hi); L.row(X, Y, 3, C[v]); L.dot(X + 1, Y + 1, lo); } else { L.row(X, Y, 4, hi); L.row(X + 1, Y + 1, 2, lo); }
    };
    if (s.k === 'rib') {
      // silk, made of petals: rows of them along it, rippling together
      const rows = 9, gap = 10, run = (now * 210) % gap;
      for (const k of s.ks) for (let m = 0; m < rows; m++) {
        const off = ((m + 0.5) / rows - 0.5) * (CH_RIB.wide - 6);
        for (let u = Math.ceil(s.tail / gap) * gap + run + (m % 2) * gap * 0.5, i = 0; u < s.head; u += gap, i++) {
          const p = chRibAt(k, u, s.turn);
          if (Math.hypot(p.x - PIT.cx, p.y - PIT.cy) > PIT.R + 20) continue;
          const id = Math.round((u - run) / gap) * 9 + m, w = Math.sin(u * 0.028 - now * 5 + m * 0.5 + k), j = (hash2(id, 3) - 0.5) * 9;
          put(id, p.x - Math.sin(s.turn) * off + j, p.y + Math.cos(s.turn) * off + (hash2(id, 4) - 0.5) * 9, 3 + (w + 1) * 5, (w + 1) / 2);
        }
      }
    } else if (s.k === 'arms') {
      const rows = 8, gap = 10, run = (now * 130) % gap;
      for (let a = 0; a < 4; a++) for (let m = 0; m < rows; m++) for (let d = CH_ARMS.r0 + run + (m % 2) * 7; d < CH_ARMS.r1; d += gap) {
        const id = Math.round((d - run) / gap) * 31 + m + a * 7, off = ((m + 0.5) / rows - 0.5) * (CH_ARMS.wide - 8) + (hash2(id, 3) - 0.5) * 8, q = s.turn + a * Math.PI / 2 + d / CH_ARMS.twist + off / d, w = Math.sin(d * 0.03 - now * 6 + m * 0.6);
        put(id, s.x + Math.cos(q) * d, s.y + Math.sin(q) * d, 3 + (w + 1) * 5, (w + 1) / 2);
      }
    } else for (let i = 0; i < 2000; i++) {
      // a sea of them, with waves running out from the middle
      const d = Math.sqrt(hash2(i, 2, f.seed)) * (PIT.R - 8), a = hash2(i, 1, f.seed) * TAU + now * 0.22, x = PIT.cx + Math.cos(a) * d, y = PIT.cy + Math.sin(a) * d;
      if ((s.holes || []).some(h => Math.hypot(x - h.x, y - h.y) < h.r + 4)) continue;
      const w = Math.sin(d * 0.026 - now * 3.4 + Math.sin(a * 3) * 0.8);
      put(i, x, y, 2 + (w + 1) * 8, (w + 1) / 2);
    }
  }

  step(dt) {
    const T = this.T;
    for (const l of ['marks', 'trails', 'blooms', 'air', 'fields']) for (const q of this[l]) q.t += dt;
    this.marks = this.marks.filter(q => q.t < q.dur); this.blooms = this.blooms.filter(q => q.t < 0.95); this.air = this.air.filter(q => q.t < q.dur);
    this.trails = this.trails.filter(q => q.t < q.dur + 0.4);
    for (const q of this.trails) if (q.t < q.dur) { const p = T.sword === 'hand' ? T.onBlade(CH_BLADE * 0.8) : { x: T.x, y: T.y, u: 60 }; q.pts.push({ ...p, x0: T.x, y0: T.y }); }
    for (const b of this.boughs) b.step(dt);
    this.boughs = this.boughs.filter(b => !b.gone);
    for (const q of this.giants) if (q.cut !== undefined) q.cut += dt;
    this.giants = this.giants.filter(q => (q.cut === undefined ? T.t < q.out + 0.6 : q.cut < 0.5));
    this.stood = this.stood.filter(q => !q.gone);
    if (this.one) {
      const q = this.one; q.lift = chase(q.lift, T.extra > 0 ? 46 : 0, 5, dt);
      if (T.t - q.t0 >= q.dur) { FX.ring(q.X, q.Y, 4, 40, '#ffd0dc', 0.3, 4); this.one = null; }
    }
    const l = this.lost;
    if (l) {
      l.t += dt; const k = Math.exp(-2.6 * dt); l.vx *= k; l.vy *= k; l.spin *= k; l.x += l.vx * dt; l.y += l.vy * dt; l.a += l.spin * dt; l.u = Math.max(2, l.u - 300 * dt);
      const p = { x: l.x, y: l.y, r: 20 }; if (pitClamp(p)) { l.x = p.x; l.y = p.y; }
    }
  }

  ground(g) {
    const L = PixLayer.begin(g);
    for (const b of this.boughs) b.draw(L);
    const l = this.lost;
    if (l) {
      const C = (ChFx.S = ChFx.S || ['#1c1426', '#c9c1d4', '#ffffff', '#b42a42', '#e8b96c'].map(PK)), [X, Y] = thScr(l.x, l.y, l.u), c = Math.cos(l.a), n = Math.sin(l.a) * TILT;
      for (let i = -14; i < 42; i++) { const x = Math.round(X + c * i), y = Math.round(Y + n * i); L.row(x - 1, y + 1, 3, C[0]); L.dot(x, y, i < 0 ? C[3] : i < 3 ? C[4] : C[2]); L.dot(x, y + 1, i < 0 ? C[0] : C[1]); }
    }
    L.end();
  }

  behind() {}
  front(g) {
    const L = PixLayer.begin(g), T = this.T, hot = this.red ? ['#ff5c70', '#ffd8d4'] : ['#ff9ab8', '#fff4f0'], A = PK(hot[0]), B = PK(hot[1]);
    // the path of a dash: a bright edge, with petals left along it
    for (const q of this.trails) {
      const fade = clamp((q.t - q.dur) / 0.4, 0, 1);
      for (let i = 1; i < q.pts.length; i++) {
        const p = q.pts[i - 1], z = q.pts[i];
        if (!Depth.here(z.y)) continue;
        const [x0, y0] = thScr(p.x, p.y, p.u), [x1, y1] = thScr(z.x, z.y, z.u), n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) || 1, age = i / q.pts.length;
        if (age < fade) continue;
        for (let j = 0; j < n; j++) { const x = Math.round(lerp(x0, x1, j / n)), y = Math.round(lerp(y0, y1, j / n)); L.dot(x, y, B); if (age > 0.3) L.dot(x, y + 1, A); if (age > 0.6) L.dot(x, y + 2, A); }
      }
    }
    for (const q of this.marks) {
      const k = q.t / q.dur;
      if (q.k === 'whirl') {
        for (let i = 0; i < 64; i++) { const a = q.a + i / 64 * TAU + k * 4.4, r = q.r * (0.35 + 0.65 * smooth(Math.min(1, k * 1.6))) * (0.82 + 0.18 * hash2(i, 5)), [X, Y] = thScr(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, 30 + Math.sin(i * 1.7) * 22); if (hash2(i, 9) > k * 0.8 && Depth.here(q.y + Math.sin(a) * r)) T.drawPetal(L, { t: G.time + i, seed: i, tone: i % 3, red: this.red }, Math.round(X), Math.round(Y), i % 3 === 0); }
      } else {
        // a straight cut, out along the floor
        const reach = q.len * Math.min(1, k * 5), from = q.len * smooth(Math.max(0, (k - 0.35) / 0.65)), [x0, y0] = thScr(q.x + Math.cos(q.a) * from, q.y + Math.sin(q.a) * from, q.u), [x1, y1] = thScr(q.x + Math.cos(q.a) * reach, q.y + Math.sin(q.a) * reach, q.u), n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
        if (reach > from) for (let j = 0; j <= n; j++) { if (!Depth.here(q.y + Math.sin(q.a) * lerp(from, reach, j / n))) continue; const x = Math.round(lerp(x0, x1, j / n)), y = Math.round(lerp(y0, y1, j / n)), w = Math.sin(j / n * Math.PI) * (q.k === 'fall' ? 5 : 3) * (1 - k); for (let m = -Math.round(w); m <= w; m++) L.dot(x, y + m, Math.abs(m) < w * 0.5 ? B : A); }
      }
    }
    const q = this.one;
    if (q && Depth.here(q.Y === undefined ? q.y : q.Y)) {
      const k = clamp((T.t - q.t0) / q.dur, 0, 1), a = T.dir;
      q.X = q.x + Math.cos(a) * 46 * k; q.Y = q.y + Math.sin(a) * 46 * k;
      const sway = Math.sin(k * 11 + q.sway) * 14 * (1 - k), [X, Y] = thScr(q.X + sway, q.Y, Math.max(2, q.z * (1 - k * k) + q.lift)), x = Math.round(X), y = Math.round(Y), C = chTone(this.red), n = Math.floor(G.time * 6) % 2;
      // Much bigger than the rest, with a dark edge and a trail, so it's easy to follow. On the floor, a ring
      // closes on where it lands: she cuts as it touches down.
      const D = PK('#4a0d22'), S = CH_FALL[Math.floor(T.t * 7) % 4], past = (q.past = q.past || []), [fx, fy] = thScr(q.X, q.Y), R = 4 + 26 * Math.max(0, 1 - k), m = Math.ceil(R * 5);
      for (let i = 0; i < m; i++) { const v = i / m * TAU; if (i % 6 < 4) L.dot(Math.round(fx + Math.cos(v) * R), Math.round(fy + Math.sin(v) * R * TILT), B); }
      for (let i = -3; i < 4; i++) L.dot(Math.round(fx) + i, Math.round(fy), D);
      if (!past.length || Math.hypot(past[0][0] - x, past[0][1] - y) > 3) { past.unshift([x, y]); past.length = Math.min(past.length, 9); }
      past.forEach(([u, v], i) => { if (i > 1) { L.dot(u, v, i < 5 ? B : A); if (i < 5) L.dot(u + 1, v, A); } });
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) S.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') L.dot(x - 5 + i + dx, y - 4 + j + dy, D); });
      S.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') L.dot(x - 5 + i, y - 4 + j, r[i] === 'w' ? B : r[i] === 'p' ? C[3] : A); });
    }
    L.end();
  }

  // Over everyone: giant blades, petals crossing the arena, and flowers as they open. (The garden calls this.)
  over(g) {
    const L = PixLayer.begin(g), T = this.T, at = q => Depth.in(q.y !== undefined ? q.y : q.from ? q.from.y : 1e8);   // (each at its own depth: Depth in fx/fx.js)
    for (const f of this.fields) if (at(f)) this.drawField(L, f);
    for (const q of this.giants) if (T.t >= q.form[0] && at(q)) this.drawGiant(L, q);
    for (const q of this.air) {
      if (q.t < 0 || !q.from || !at(q)) continue;
      const k = q.t / q.dur, e = k * k * (3 - 2 * k), z = q.to();
      if (!z) continue;
      const arc = Math.sin(e * Math.PI), [X, Y] = thScr(lerp(q.from.x, z.x, e) + arc * q.side, lerp(q.from.y, z.y, e) + arc * q.side * 0.5, lerp(q.from.u, z.u, e) + arc * q.arc);
      T.drawPetal(L, { t: q.t * 2 + q.seed, seed: q.seed, tone: q.tone, red: q.red }, Math.round(X), Math.round(Y));
    }
    for (const q of this.blooms) {
      if (q.t < 0 || !at(q)) continue;
      const open = smooth(Math.min(1, q.t / 0.14)), shut = clamp((q.t - 0.42) / 0.5, 0, 1), r = q.r * open * (1 - shut * 0.5), [X, Y] = thScr(q.x, q.y, q.z + open * 10 + shut * 18);
      if (shut < 0.65 || hash2(Math.floor(q.x), Math.floor(q.t * 30)) > shut) chBlossom(L, Math.round(X), Math.round(Y), r, q.n, q.red);
    }
    L.end();
  }
}

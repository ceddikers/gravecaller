'use strict';
// Webs on the floor. A room with room.web keeps two kinds: knots, which are laid down one by one and can
// be cut, and the great web, which covers everything further than `rim` from the middle of a round room
// and can't. Whoever is on one is on hers: the hunter runs slower there, though he can still dash.
//
// It is painted once into a picture the size of the room, and again only when something changes.

const WEB = {
  slow: 0.5, r: 46, gap: 54, most: 120, grow: 0.35,
  film: packRGB(206, 196, 228, 34), shade: packRGB(10, 6, 18, 120), line: packRGB(196, 186, 214, 190), hot: packRGB(250, 244, 255, 235),
  warn: [packRGB(255, 80, 70, 232), packRGB(255, 50, 40, 46), packRGB(255, 50, 40, 112), packRGB(255, 60, 46, 150)],
};

const Web = {
  make: () => ({ knots: [], rim: Infinity, rimTo: Infinity, rimRate: 0, dirty: true, shiver: 0, pluck: null, n: 0 }),
  get w() { return G.room && G.room.web; },
  get on() { return !!this.w; },

  // Whether a spot is on a web.
  under(x, y) {
    const w = this.w;
    if (!w) return false;
    if (G.room.pit && Math.hypot(x - PIT.cx, y - PIT.cy) > w.rim) return true;
    for (const k of w.knots) if (k.k > 0.5 && !k.cut && Math.hypot(x - k.x, y - k.y) < k.r) return true;
    return false;
  },
  // How much of a circle is on one, 0 to 1.
  cover(x, y, r) {
    let n = this.under(x, y) ? 2 : 0;
    for (let i = 0; i < 8; i++) if (this.under(x + Math.cos(i * TAU / 8) * r * 0.6, y + Math.sin(i * TAU / 8) * r * 0.6)) n++;
    return n / 10;
  },
  // how fast the hunter can run on it
  drag(p) { return p.z < 12 && this.on && this.under(p.x, p.y) ? 1 - WEB.slow : 1; },

  // ---- laying it down

  knot(x, y, r = WEB.r, wait = 0, to = null) {
    const w = this.w;
    if (!w) return null;
    if (G.room.pit ? Math.hypot(x - PIT.cx, y - PIT.cy) > Math.min(PIT.R - 12, w.rim + r) : x < 40 || y < 40 || x > G.room.W - 40 || y > G.room.H - 40 || Blocks.at(x, y, 10)) return null;
    const near = w.knots.find(k => !k.cut && Math.hypot(k.x - x, k.y - y) < WEB.gap * 0.55);
    if (near) return near;
    if (w.knots.length >= WEB.most) w.knots.shift();
    const k = { x, y, r, k: 0, wait, hp: 3, cut: 0, seed: ++w.n, to };
    w.knots.push(k);
    return k;
  },
  // Along a line, running out from its start.
  line(x0, y0, ang, len, speed = 1500) {
    const n = Math.max(1, Math.round(len / WEB.gap));
    let last = null;
    for (let i = 0; i <= n; i++) {
      const d = len * i / n, k = this.knot(x0 + Math.cos(ang) * d, y0 + Math.sin(ang) * d, WEB.r, d / speed, last);
      if (k) last = k;
    }
  },
  // A round patch.
  patch(x, y, r, wait = 0) {
    this.knot(x, y, WEB.r, wait);
    for (let R = WEB.gap; R < r - WEB.r * 0.5; R += WEB.gap) {
      const n = Math.round(TAU * R / (WEB.gap * 1.15)), a0 = hash2(Math.round(x), R) * TAU;
      for (let i = 0; i < n; i++) this.knot(x + Math.cos(a0 + i / n * TAU) * R, y + Math.sin(a0 + i / n * TAU) * R, WEB.r, wait + R / 900);
    }
  },

  // n patches and a few long lines about a room, as if they had always been there. Never where he comes in.
  strew(n) {
    const { W, H } = G.room, P = G.player, ok = (x, y) => Math.hypot(x - P.x, y - P.y) > 260 && !Blocks.at(x, y, 40);
    for (let i = 0; i < n; i++) {
      for (let t = 0; t < 40; t++) {
        const x = rand(140, W - 140), y = rand(140, H - 240), r = rand(60, 115);
        if (!ok(x, y) || this.w.knots.some(k => Math.hypot(k.x - x, k.y - y) < 260)) continue;
        this.patch(x, y, r);
        if (i % 2) this.line(x, y, rand(TAU), rand(160, 320));
        break;
      }
    }
    this.w.knots = this.w.knots.filter(k => ok(k.x, k.y));
    this.settle();
  },
  settle() { for (const k of this.w.knots) { k.wait = 0; k.k = 1; } this.w.dirty = true; },

  // ---- taking it up

  // A blow of the hunter's over some of it: a finisher or a skill goes straight through, and three lights
  // do. Returns how many knots it cut.
  cut(shape, whole = true) {
    const w = this.w;
    if (!w) return 0;
    let n = 0, hurt = 0;
    for (const k of w.knots) {
      if (k.cut || k.k < 0.3 || !Shape.hits(shape, { x: k.x, y: k.y, r: k.r * 0.35 })) continue;
      k.hp -= whole ? 3 : 1; hurt++;
      if (k.hp > 0) { if (hurt < 4) FX.bitBurst(k.x, k.y, 4, 3, { speed: 120, up: 120, cols: SILK_BITS }); continue; }
      this.snap(k, n++ < 8);
    }
    if (n) Sfx.play('webCut', Math.min(3, n)); else if (hurt) Sfx.play('webCut', 0);
    if (hurt) w.dirty = true;
    return n;
  },
  snap(k, fx = true) {
    k.cut = 0.001;
    if (!fx) return;
    FX.bitBurst(k.x, k.y, 6, 9, { speed: 240, up: 260, life: 0.6, cols: SILK_BITS });
    for (let i = 0; i < 2; i++) FX.cut(k.x + rand(-20, 20), k.y + rand(-14, 14), rand(4, 20), rand(TAU), rand(40, 80), 1.6, { c: '#f4ecff', dark: '#2a2032', life: 0.3 });
  },
  clear() { const w = this.w; if (!w) return; w.knots.forEach((k, i) => this.snap(k, i % 3 === 0)); w.pluck = null; w.dirty = true; },

  // ---- plucking it: everything standing on any of it is cut

  // t: how long it warns
  strum(x, y, t) { this.w.pluck = { x, y, t: 0, max: t }; },
  // Everything it covers, as the shapes that hit.
  shapes() { return this.w.knots.filter(k => !k.cut && k.k > 0.5).map(k => Shape.circle(k.x, k.y, k.r)); },
  touches(t) {
    const w = this.w;
    return (G.room.pit && Math.hypot(t.x - PIT.cx, t.y - PIT.cy) + (t.r || 0) > w.rim) || w.knots.some(k => !k.cut && k.k > 0.5 && Shape.hits(Shape.circle(k.x, k.y, k.r), t));
  },

  // ----

  step(dt) {
    const w = this.w;
    w.shiver = Math.max(0, w.shiver - dt);
    if (w.pluck) { w.pluck.t += dt; if (w.pluck.t > w.pluck.max + 0.12) w.pluck = null; }
    if (w.rim !== w.rimTo) {
      const was = w.rim === Infinity ? PIT.R : w.rim, to = w.rimTo === Infinity ? PIT.R : w.rimTo;
      w.rim = was < to ? Math.min(to, was + w.rimRate * dt) : Math.max(to, was - w.rimRate * dt);
      if (w.rim >= PIT.R) w.rim = w.rimTo = Infinity;
      w.dirty = true;
    }
    for (const k of w.knots) {
      if (k.cut) { k.cut += dt; w.dirty = true; continue; }
      if (k.wait > 0) { k.wait -= dt; if (k.wait <= 0) FX.bitBurst(k.x, k.y, 3, 2, { speed: 90, up: 60, cols: SILK_BITS }); continue; }
      if (k.k < 1) { k.k = Math.min(1, k.k + dt / WEB.grow); w.dirty = true; }
    }
    w.knots = w.knots.filter(k => k.cut < 0.22);
  },
  // Moves the edge of the great web.
  pull(to, rate) { const w = this.w; if (w.rim === Infinity) w.rim = PIT.R; w.rimTo = to; w.rimRate = rate; },

  // ---- drawing

  // The great web, worked out once: how far each pixel is from the middle, and what is there
  // (0 only film, 1 a thread, 2 the shade under one, 3 where two threads meet).
  great(A) {
    const n = A.w * A.h;
    A.far = new Uint16Array(n); A.th = new Uint8Array(n);
    const SP = 40, at = (x, y) => y * A.w + x;
    for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) {
      const gx = (x + A.ox + 0.5) / ART_S - PIT.cx, gy = (y + A.oy + 0.5) / ART_S / TILT - PIT.cy, d = Math.hypot(gx, gy);
      A.far[at(x, y)] = Math.min(65535, Math.round(d));
      if (d > PIT.R) continue;
      const q = modp(Math.atan2(gy, gx) / TAU * SP + Math.sin(d * 0.011) * 0.16, SP), f = q - Math.floor(q), side = Math.min(f, 1 - f) / SP * TAU * d;
      // the rings sag inward between the spokes, and each stretch hangs a little differently
      const sag = Math.sin(Math.PI * f) * (9 + hash2(Math.floor(q), Math.floor(d / 34), 3) * 9), ring = modp(d + sag, 34 + (Math.floor(q) % 3)), spoke = side < 1.1, cross = ring < 2 && hash2(Math.floor(q), Math.floor((d + sag) / 34), 9) < 0.86;
      if (spoke || cross) A.th[at(x, y)] = spoke && ring < 3.4 ? 3 : 1;
    }
    for (let y = A.h - 1; y > 0; y--) for (let x = 0; x < A.w; x++) if (!A.th[at(x, y)] && (A.th[at(x, y - 1)] === 1 || A.th[at(x, y - 1)] === 3)) A.th[at(x, y)] = 2;
  },

  paint(room) {
    const w = room.web;
    let A = w.art;
    if (!A) {
      const c = document.createElement('canvas');
      A = w.art = { c, ox: 0, oy: 0, w: Math.ceil(room.W * ART_S) + 2, h: Math.ceil(room.H * TILT * ART_S) + 2 };
      c.width = A.w; c.height = A.h;
      A.g = c.getContext('2d'); A.img = A.g.createImageData(A.w, A.h); A.px = new Uint32Array(A.img.data.buffer); A.on = new Uint8Array(A.w * A.h);
      if (room.pit) this.great(A);
    }
    w.dirty = false;
    const { px, on } = A, W = A.w, H = A.h;
    px.fill(0); on.fill(0);
    if (room.pit && w.rim < PIT.R) {
      for (let i = 0, n = W * H; i < n; i++) {
        const d = A.far[i];
        if (d <= w.rim || d > PIT.R - 4) continue;
        on[i] = 1;
        const t = A.th[i];
        px[i] = d < w.rim + 5 ? WEB.hot : t === 1 ? WEB.line : t === 3 ? WEB.hot : t === 2 ? WEB.shade : WEB.film;
      }
    }
    // the film under the knots, then their threads
    const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = c; };
    const line = (x0, y0, x1, y1, sag, c) => {
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
      for (let i = 0; i <= n; i++) { const u = i / n, x = Math.round(lerp(x0, x1, u)), y = Math.round(lerp(y0, y1, u) + Math.sin(Math.PI * u) * sag); if (c === WEB.shade && y >= 0 && x >= 0 && x < W && y < H && px[y * W + x] !== 0 && px[y * W + x] !== WEB.film) continue; set(x, y, c); }
    };
    const live = w.knots.filter(k => !k.cut && k.k > 0);
    for (const k of live) {
      const r = k.r * ART_S * smooth(k.k), X = k.x * ART_S, Y = k.y * TILT * ART_S;
      for (let y = Math.ceil(Y - r * TILT - 0.5); y + 0.5 < Y + r * TILT; y++) {
        if (y < 0 || y >= H) continue;
        const v = (y + 0.5 - Y) / (r * TILT), q = r * Math.sqrt(Math.max(0, 1 - v * v));
        for (let x = Math.max(0, Math.ceil(X - q - 0.5)); x < Math.min(W, X + q - 0.5); x++) { const i = y * W + x; on[i] = 1; if (!px[i]) px[i] = WEB.film; }
      }
    }
    for (const pass of [0, 1]) for (const k of live) {
      const g = smooth(k.k), r = k.r * ART_S * g, X = k.x * ART_S, Y = k.y * TILT * ART_S, N = 9, worn = 3 - k.hp, dy = pass ? 0 : 1, col = pass ? WEB.line : WEB.shade;
      const a = i => (i + hash2(k.seed, i, 4) * 0.6) / N * TAU + k.seed, p = (i, f) => [X + Math.cos(a(i)) * r * f, Y + Math.sin(a(i)) * r * TILT * f + dy];
      for (let i = 0; i < N; i++) {
        if (worn && hash2(k.seed, i, 8) < worn * 0.3) continue;
        const e = 0.86 + hash2(k.seed, i, 5) * 0.16, [x1, y1] = p(i, e);
        line(X, Y + dy, x1, y1, 0, col);
        for (const f of [0.34, 0.62, 0.9]) if (hash2(k.seed, i, f * 10) > 0.12 + worn * 0.25) { const [xa, ya] = p(i, f * e), [xb, yb] = p((i + 1) % N, f * e); line(xa, ya, xb, yb, 0, col); }
      }
      // the line it was laid along
      if (k.to && !k.to.cut && k.to.k > 0) for (const s of [-1, 0, 1]) {
        const q = Math.atan2(k.to.y - k.y, k.to.x - k.x) + Math.PI / 2, ox = Math.cos(q) * s * 15, oy = Math.sin(q) * s * 15;
        line((k.x + ox) * ART_S, (k.y + oy) * TILT * ART_S + dy, (k.to.x + ox) * ART_S, (k.to.y + oy) * TILT * ART_S + dy, s * 1.4, pass && !s ? WEB.hot : col);
      }
      if (pass) { set(Math.round(X), Math.round(Y), WEB.hot); set(Math.round(X) + 1, Math.round(Y), WEB.hot); }
    }
    A.g.putImageData(A.img, 0, 0);
  },

  // On the floor, before light.
  draw(g, room) {
    const w = room.web;
    if (!w.knots.length && w.rim >= PIT.R && !w.art) return;
    if (w.dirty) this.paint(room);
    const A = w.art;
    if (!A) return;
    const M = g.getTransform(), j = w.shiver > 0 ? Math.round(Math.sin(G.time * 70) * Math.min(1, w.shiver * 2)) : 0;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
    g.drawImage(A.c, M.e + A.ox * APX, M.f + (A.oy + j) * APX, A.w * APX, A.h * APX);
    g.restore();
  },

  // The warning before it is plucked: every bit of web, and nothing else, filling outward from her.
  drawMark(ctx) {
    const w = this.w;
    if (!w || !w.pluck || !w.art) return;
    if (w.dirty) this.paint(G.room);
    const A = w.art, { on } = A, L = PixLayer.begin(ctx), k = clamp(w.pluck.t / w.pluck.max, 0, 1), X = w.pluck.x * ART_S, Y = w.pluck.y * TILT * ART_S, far = PIT.R * 2 * ART_S * k, [edge, body, full, hatch] = WEB.warn;
    const x0 = Math.max(1, L.ox), x1 = Math.min(A.w - 1, L.ox + L.vw), y0 = Math.max(1, L.oy), y1 = Math.min(A.h - 1, L.oy + L.vh);
    for (let y = y0; y < y1; y++) {
      const dy = (y - Y) / TILT;
      for (let x = x0; x < x1; x++) {
        const i = y * A.w + x;
        if (!on[i]) continue;
        const d = (x - X) * (x - X) + dy * dy;
        L.row(x, y, 1, !on[i - 1] || !on[i + 1] || !on[i - A.w] || !on[i + A.w] ? edge : d > far * far ? body : (x + y) % 8 < 2 ? hatch : full);
      }
    }
    L.end();
  },
};
const SILK_BITS = ['#ffffff', '#e6dcf0', '#9a8ab0'];

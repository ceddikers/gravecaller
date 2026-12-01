'use strict';
// Particles, slashes, shock rings, ground cracks, impact stars, floating numbers, afterimages.
// All positions are ground units (x, y) with a height z.

const glowCache = {};
// Soft additive light blob, cached per colour.
function glow(ctx, x, y, r, color, alpha = 1) {
  let c = glowCache[color];
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, color);
    gr.addColorStop(0.35, color);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = 0.9;
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    glowCache[color] = c;
  }
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * alpha;
  ctx.drawImage(c, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = prev;
}

// Loose flames: outline, body, edge, hot edge, tip. Black flame uses the same tones as burnShadow
// (pixel/pix.js); ember is the fire in Ashfang's mane.
const FLAME = {
  shade: ['#05030f', '#0b0626', '#2a1478', '#6a48e0', '#b49cff'],
  ember: ['#1a0405', '#4a0e08', '#a42a0c', '#ff8a2e', '#ffe08a'],
  dusk: ['#020104', '#07050c', '#2c2018', '#d8a050', '#fff0c4'],
};

// Impact stars: outline, deep, light, white (the tones of the hunter's slashes).
const STAR = ['#0b1036', '#2f86f0', '#a8ecff', '#ffffff'];

// A sheet of art pixels that effects are built on and then drawn in one go. begin() lines it up with
// the floor: x and y count art pixels from the room's corner, so what is drawn stays put on the floor
// as the camera moves, and it works at any zoom. Colours are packed (packRGB), with no soft edges.
// u: how big an art pixel is in ctx's own units (the world's by default; 2 on menus).
const PixLayer = {
  w: 0, h: 0, px: null,
  start(ctx, w, h, k, mx, my) {
    if (!this.px || w > this.w || h > this.h) {
      this.w = Math.max(w, this.w); this.h = Math.max(h, this.h);
      this.c = document.createElement('canvas'); this.c.width = this.w; this.c.height = this.h;
      this.g = this.c.getContext('2d');
      this.img = new ImageData(this.w, this.h);
      this.px = new Uint32Array(this.img.data.buffer);
    }
    this.ctx = ctx; this.k = k; this.mx = mx; this.my = my; this.vw = w; this.vh = h;
    this.ox = Math.floor(-mx / k); this.oy = Math.floor(-my / k);
    this.x0 = w; this.y0 = h; this.x1 = 0; this.y1 = 0;
    return this;
  },
  begin(ctx, u = 1 / ART_S) {
    const M = ctx.getTransform(), k = M.a * u;
    return this.start(ctx, Math.ceil(ctx.canvas.width / k) + 2, Math.ceil(ctx.canvas.height / k) + 2, k, M.e, M.f);
  },
  dot(x, y, col) { this.row(x, y, 1, col); },
  row(x, y, n, col) {
    x -= this.ox; y -= this.oy;
    const a = Math.max(0, x), b = Math.min(this.vw, x + n);
    if (y < 0 || y >= this.vh || a >= b) return;
    const px = this.px, o = y * this.w;
    for (let i = o + a, e = o + b; i < e; i++) px[i] = col;   // (quicker than fill, for a few pixels)
    if (a < this.x0) this.x0 = a; if (b > this.x1) this.x1 = b; if (y < this.y0) this.y0 = y; if (y >= this.y1) this.y1 = y + 1;
  },
  at(x, y) { x -= this.ox; y -= this.oy; return x < 0 || y < 0 || x >= this.vw || y >= this.vh ? 0 : this.px[y * this.w + x]; },
  // A filled shape: [[x, y], ...] in art pixels. Every pixel whose middle is inside.
  poly(pts, col) { polySpans(pts, (y, a, b) => this.row(a, y, b - a, col)); },
  oval(x, y, rx, ry, col) {
    for (let j = Math.ceil(y - ry - 0.5); j + 0.5 < y + ry; j++) {
      const v = (j + 0.5 - y) / ry, w = rx * Math.sqrt(Math.max(0, 1 - v * v)), a = Math.ceil(x - w - 0.5);
      this.row(a, j, Math.ceil(x + w - 0.5) - a, col);
    }
  },
  // A line one pixel wide. dash: that many on, that many off.
  line(x0, y0, x1, y1, col, dash = 0, at = 0) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i < n; i++) if (!dash || Math.floor((at + i) / dash) % 2 === 0) this.dot(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), col);
    return at + n;
  },
  // op: how it goes over what is already there ('lighter' for light)
  end(op = 'source-over') {
    const { ctx, x0, y0, k, px } = this, w = this.x1 - x0, h = this.y1 - y0;
    if (w <= 0 || h <= 0) return;
    this.g.putImageData(this.img, 0, 0, x0, y0, w, h);
    for (let y = y0; y < y0 + h; y++) px.fill(0, y * this.w + x0, y * this.w + x0 + w);   // ready for next time
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = op; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.c, x0, y0, w, h, this.mx + (this.ox + x0) * k, this.my + (this.oy + y0) * k, w * k, h * k);
    ctx.restore();
  },
};

// Calls row(y, a, b) for each run of pixels (a up to b) whose middles are inside a shape. It walks
// each edge once, noting where it crosses each row.
const spanPool = [];
function polySpans(pts, row) {
  const n = pts.length;
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < n; i++) { const y = pts[i][1]; if (y < lo) lo = y; if (y > hi) hi = y; }
  const y0 = Math.ceil(lo - 0.5), y1 = Math.ceil(hi - 0.5);      // rows y0 up to y1
  if (!(y1 > y0) || y1 - y0 > 4000) return;
  while (spanPool.length < y1 - y0) spanPool.push([]);
  for (let i = 0; i < y1 - y0; i++) spanPool[i].length = 0;
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[i + 1 === n ? 0 : i + 1];
    if (p[1] === q[1]) continue;
    const down = p[1] < q[1], ax = down ? p[0] : q[0], ay = down ? p[1] : q[1], bx = down ? q[0] : p[0], by = down ? q[1] : p[1];
    const a = Math.ceil(ay - 0.5), b = Math.ceil(by - 0.5), k = (bx - ax) / (by - ay);
    for (let y = a; y < b; y++) spanPool[y - y0].push(ax + (y + 0.5 - ay) * k);
  }
  for (let y = y0; y < y1; y++) {
    const xs = spanPool[y - y0];
    if (xs.length > 2) xs.sort((a, b) => a - b);
    else if (xs[0] > xs[1]) { const t = xs[0]; xs[0] = xs[1]; xs[1] = t; }
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const a = Math.ceil(xs[i] - 0.5), b = Math.ceil(xs[i + 1] - 0.5);
      if (b > a) row(y, a, b);
    }
  }
}

// A small picture kept for next time. paint(dot, w, h): dot(x, y, packed colour).
const pixPics = new Map();
function pixPic(key, w, h, paint) {
  let c = pixPics.get(key);
  if (c) return c;
  if (pixPics.size > 400) pixPics.clear();
  pixPics.set(key, c = paintPic(null, w, h, paint));
  return c;
}
function paintPic(c, w, h, paint) {
  if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; }
  const img = new ImageData(w, h), px = new Uint32Array(img.data.buffer);
  paint((x, y, col) => { if (x >= 0 && y >= 0 && x < w && y < h) px[y * w + x] = col; }, w, h);
  c.getContext('2d').putImageData(img, 0, 0);
  return c;
}
// Draws pictures on the floor's pixel grid: [picture, x, y], their corners in art pixels.
function drawPics(ctx, list, op = 'source-over', u = 1 / ART_S) {
  if (!list.length) return;
  const M = ctx.getTransform(), k = M.a * u;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = op; ctx.imageSmoothingEnabled = false;
  for (const [c, x, y] of list) ctx.drawImage(c, M.e + x * k, M.f + y * k, c.width * k, c.height * k);
  ctx.restore();
}

// A colour from a style sheet ('#abc', '#aabbcc', 'rgb(...)', 'rgba(...)') as [r, g, b, a].
const cssCache = {};
function cssRGB(c) {
  if (cssCache[c]) return cssCache[c];
  const m = /rgba?\(([^)]+)\)/.exec(c);
  if (m) { const v = m[1].split(',').map(Number); return (cssCache[c] = [v[0], v[1], v[2], v[3] === undefined ? 1 : v[3]]); }
  return (cssCache[c] = [...hexRGB(c.length === 4 ? '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c), 1]);
}

// Ordered dither: how far along (0 to 1) the pixel at (x, y) switches on.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

// The tones of an effect in one colour, light to dark: hot edge, the colour itself, two deeper ones.
const fxToneCache = {};
function fxTones(color) {
  if (fxToneCache[color]) return fxToneCache[color];
  const c = cssRGB(color).slice(0, 3), pale = Math.min(...c) > 225, P = (a, b, k) => packRGB(...mixRGB(a, b, k));
  return (fxToneCache[color] = [P(c, [255, 255, 255], 0.65), pale ? P(c, [130, 160, 235], 0.4) : packRGB(...c), P(c, [34, 18, 92], 0.5), P(c, [8, 6, 26], 0.8)]);
}

const FX = {
  sparks: 0, parts: [], rings: [], texts: [], stars: [], cracks: [], ghosts: [], flames: [],
  slashes: [], cuts: [], bits: [], jaws: [],
  lastStar: -1,

  clear() { this.parts = []; this.rings = []; this.texts = []; this.stars = []; this.cracks = []; this.ghosts = []; this.flames = []; this.slashes = []; this.cuts = []; this.bits = []; this.jaws = []; },

  // Shade flame: a single black tongue of fire with a violet edge that licks upward, flickers and
  // shrinks away. The game's signature effect (shadows, dissolving bodies, Arise). ember: the
  // orange version used for the Howler's frenzy. kind: any of FLAME (dusk is Vael's).
  flame(x, y, o = {}) {
    if (this.flames.length > 260) return;
    const life = o.life || 0.6;
    this.flames.push({
      x, y, z: o.z || 0, h: o.h || 20, w: o.w || 6, life, max: life, seed: rand(TAU),
      lean: rand(-0.35, 0.35), rise: o.rise === undefined ? 30 : o.rise, kind: o.kind || (o.ember ? 'ember' : 'shade'),
    });
  },

  spark(x, y, o) {
    if (this.parts.length > 1400) return;
    const p = Object.assign({ x, y, z: 0, vx: 0, vy: 0, vz: 0, life: 0.4, size: 6, color: '#ffffff', drag: 3, grav: 0, soft: false, seed: this.sparks++ }, o);
    p.max = p.life;
    this.parts.push(p);
  },

  burst(x, y, n, color, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = o.ang !== undefined ? o.ang + rand(-(o.spread || 0.6), o.spread || 0.6) : rand(TAU);
      const sp = rand(o.min || 60, o.speed || 300);
      this.spark(x, y, {
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        z: o.z === undefined ? 24 : o.z, vz: rand(0, o.up || 120),
        life: rand(0.2, o.life || 0.5), size: rand(3, o.size || 8),
        color, grav: o.grav || 0, drag: o.drag || 3,
      });
    }
  },

  // Slow rising motes, used for shadow smoke and embers.
  smoke(x, y, color, o = {}) {
    this.spark(x + rand(-1, 1) * (o.spread || 10), y + rand(-4, 4), {
      z: o.z || rand(5, 40), vz: rand(30, o.up || 90), vx: rand(-15, 15), vy: 0,
      life: rand(0.4, o.life || 0.9), size: rand(4, o.size || 10), color, drag: 1,
    });
  },

  // Kicked-up dust: drawn with normal blending so it reads as matter, not light.
  dust(x, y, n, ang, o = {}) {
    if (Water.on && !o.color) { Water.splash(x, y, n, ang, o); return; }
    for (let i = 0; i < n; i++) {
      const a = ang === undefined || ang === null ? rand(TAU) : ang + rand(-0.9, 0.9);
      const sp = rand(30, o.speed || 160);
      this.spark(x + rand(-4, 4), y + rand(-3, 3), {
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, z: rand(0, 6), vz: rand(20, o.up || 70),
        life: rand(0.3, o.life || 0.6), size: rand(3, o.size || 7), drag: 4, grav: 60,
        color: o.color || 'rgba(120,112,128,0.45)', soft: true,
      });
    }
  },

  ring(x, y, r0, r1, color, life = 0.4, width = 6) {
    this.rings.push({ x, y, r0, r1, color, life, max: life, width, seed: Math.floor(rand(999)) });
  },

  // Cracks in the floor that stay for a moment after a slam. Their pixels are worked out once:
  // [x, y, how far along it is (0 to 1), how wide], counted from the middle in art pixels.
  crack(x, y, r, life = 1.6) {
    const n = 7 + Math.floor(r / 30), px = [];
    const line = (ax, ay, a, len, from, to, wide) => {
      // a jagged walk over the floor; returns the points it turned at
      const pts = [[ax, ay]], N = wide > 1 ? 4 : 2;
      for (let j = 0; j < N; j++) {
        ax += Math.cos(a + rand(-0.5, 0.5)) * len / N; ay += Math.sin(a + rand(-0.5, 0.5)) * len / N;
        pts.push([ax, ay]);
      }
      for (let j = 0; j < N; j++) {
        const [x0, y0] = pts[j], [x1, y1] = pts[j + 1], X0 = x0 * ART_S, Y0 = y0 * ART_S * TILT, dx = (x1 - x0) * ART_S, dy = (y1 - y0) * ART_S * TILT;
        const m = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)))), flat = Math.abs(dx) > Math.abs(dy);
        for (let i = 0; i < m; i++) {
          const k = i / m, d = lerp(from, to, (j + k) / N), w = wide * (1 - d) > 1.2 ? 2 : 1;
          const X = Math.round(X0 + dx * k), Y = Math.round(Y0 + dy * k);
          px.push([X, Y, d]);
          if (w > 1) px.push([X + (flat ? 0 : 1), Y + (flat ? 1 : 0), Math.min(1, d + 0.2)]);
        }
      }
      return pts;
    };
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + rand(-0.25, 0.25), len = r * rand(0.55, 1), pts = line(0, 0, a, len, 0, len / r, r > 70 ? 1.8 : 1.5);
      // it forks
      for (let j = 1; j < 4; j++) if (Math.random() < Math.min(0.5, r / 240)) {
        const at = j / 4 * len / r;
        line(pts[j][0], pts[j][1], a + pick([-1, 1]) * rand(0.6, 1.1), len * rand(0.15, 0.32), at, Math.min(1, at + 0.3), 1);
      }
    }
    this.cracks.push({ x, y, px, life, max: life });
  },

  text(x, y, str, color = '#ffffff', size = 20, z = 70) {
    this.texts.push({ x: x + rand(-10, 10), y, z, str: String(str), color, size, life: 0.8, max: 0.8 });
  },

  // What shadows take off something, to the right of the hunter's own numbers. Blows that land within a
  // quarter of a second of each other are added up in one number, so a big squad doesn't hide the fight.
  tally(e, n) {
    if (!(n > 0)) return;
    let q = this.texts.find(t => t.of === e && t.max - t.life < 0.25);
    if (!q) this.texts.push(q = { of: e, n: 0, x: e.x + e.r * 0.5 + rand(34, 44), y: e.y, z: e.r * 1.8 + 24, color: '#c2a0ff', size: 13, life: 0.8, max: 0.8 });
    q.n += n;
    q.str = String(Math.max(1, Math.round(q.n)));
  },

  // A slash that hangs in the air where the blade went (see SLASHES in anim/player-poses.js). It
  // follows src, sweeps out over `sweep` seconds, then burns away from its tail.
  slash(o) {
    const life = o.life || 0.19;
    if (this.slashes.length > 10) this.slashes.shift();
    this.slashes.push({ z: 36, tilt: 0, w: 30, len: 150, sweep: 0.05, ...o, t: 0, life: life + (o.sweep || 0.05), seed: rand(100) });
  },

  // A thin line of light cut across something: screen angle a, length len.
  cut(x, y, z, a, len, w = 4, o = {}) { this.cuts.push({ x, y, z, a, len, w, t: 0, life: o.life || 0.16, c: o.c || '#4fd8ff', dark: o.dark || '#0a1030', drift: o.drift || 0 }); },

  // Square sparks, one or two art pixels each.
  bit(x, y, o) {
    if (this.bits.length > 320) return;
    const b = { x, y, z: 30, vx: 0, vy: 0, vz: 0, life: 0.4, n: 1, grav: 500, drag: 2, cols: ['#f0ffff', '#5fe2ff', '#1c6fe0'], ...o };
    b.max = b.life;
    this.bits.push(b);
  },
  bitBurst(x, y, z, n, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = o.ang === undefined ? rand(TAU) : o.ang + rand(-1, 1) * (o.spread || 0.6), v = rand(0.3, 1) * (o.speed || 260);
      this.bit(x, y, { z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(-0.2, 1) * (o.up || 200), life: rand(0.2, o.life || 0.5), n: Math.random() < 0.35 ? 2 : 1, ...(o.cols ? { cols: o.cols } : {}) });
    }
  },

  // Two rows of teeth snapping shut. size: half the width of the bite, in ground units.
  bite(x, y, z, size, c = '#ffb08a') { this.jaws.push({ x, y, z, size, c, t: 0, life: 0.24 }); },

  // Impact star at the contact point. At most one every 55 ms so a crowd hit stays readable.
  star(x, y, z, power = 1, ang = 0) {
    if (G.time - this.lastStar < 0.055) return;
    this.lastStar = G.time;
    this.stars.push({ x, y, z, size: 18 + power * 16, ang, life: 0.17, max: 0.17 });
  },

  update(dt) {
    for (const p of this.parts) {
      p.life -= dt;
      const d = Math.exp(-p.drag * dt);
      p.vx *= d; p.vy *= d;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vz -= p.grav * dt; p.z += p.vz * dt;
      if (p.z < 0) { p.z = 0; p.vz *= -0.4; }
    }
    this.parts = this.parts.filter(p => p.life > 0);
    for (const list of [this.rings, this.stars, this.cracks, this.ghosts]) for (const a of list) a.life -= dt;
    this.rings = this.rings.filter(r => r.life > 0);
    this.stars = this.stars.filter(s => s.life > 0);
    this.cracks = this.cracks.filter(c => c.life > 0);
    this.ghosts = this.ghosts.filter(g => g.life > 0);
    for (const t of this.texts) { t.life -= dt; t.z += 50 * dt; }
    this.texts = this.texts.filter(t => t.life > 0);
    for (const f of this.flames) { f.life -= dt; f.z += f.rise * dt; }
    for (const list of [this.slashes, this.cuts, this.jaws]) for (const s of list) s.t += dt;
    this.slashes = this.slashes.filter(s => s.t < s.life);
    this.cuts = this.cuts.filter(s => s.t < s.life);
    this.jaws = this.jaws.filter(s => s.t < s.life);
    for (const b of this.bits) {
      const d = Math.exp(-b.drag * dt);
      b.life -= dt; b.vx *= d; b.vy *= d; b.vz -= b.grav * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.z < 0) { b.z = 0; b.vz *= -0.4; b.vx *= 0.6; b.vy *= 0.6; }
    }
    this.bits = this.bits.filter(b => b.life > 0);
    this.flames = this.flames.filter(f => f.life > 0);
  },

  // Loose tongues of flame, pixel by pixel like the ones that burn on a shadow (burnShadow): a dark
  // body, a bright edge that gets hotter toward the tip, a dark outline, twelve frames a second and no
  // fading. A dying one burns away from the bottom up. Call it inside Lens.chunky, where one pixel of
  // ctx is one art pixel. They are all built in one buffer and drawn at once, because a call to
  // the canvas for each row of each flame is more than twice as slow. Flames that overlap burn as one
  // fire: the bright edge runs round all of them together, with only faint licks inside.
  drawFlames(ctx) {
    if (!this.flames.length) return;
    const M = ctx.getTransform(), CW = ctx.canvas.width, CH = ctx.canvas.height, L = PixLayer.start(ctx, CW, CH, 1, 0, 0);
    const row = (x, y, n, col) => L.row(x, y, n, col);
    for (const kind in FLAME) {
      const lines = [];
      for (const f of this.flames) {
        if (f.kind !== kind) continue;
        const k = f.life / f.max, grow = Math.min(1, (1 - k) * 5);   // shoots up fast, then dies down
        const H = Math.round(f.h * M.d * grow * (0.55 + k * 0.45)), W = Math.max(1.2, f.w * M.a * (0.5 + k * 0.5));
        if (H < 2) continue;
        const X = Math.round(M.a * scrX(f.x, f.y) + M.e), Y = Math.round(M.d * scrY(f.x, f.y, f.z) + M.f);
        if (X < -40 || Y < -10 || X > CW + 40 || Y > CH + 60) continue;
        const t = Math.floor(G.time * 12 + f.seed), gone = k < 0.4 ? (1 - k / 0.4) * 0.75 : 0;
        // a big one has a smaller tongue licking up beside it
        const tongues = H > 13 ? [[(f.lean > 0 ? -1 : 1) * W * 0.75, H * (0.5 + 0.12 * Math.sin(t * 1.3 + f.seed)), W * 0.6], [0, H, W]] : [[0, H, W]];
        for (const [ox, h, wide] of tongues) {
          const hh = Math.round(h), from = Math.floor(H * gone);
          for (let j = from; j <= hh; j++) {
            const q = j / hh, up = (j - from + 1) / Math.max(2, (hh - from) * 0.36);   // round at the bottom
            const w = wide * Math.pow(1 - q, 0.8) * (up < 1 ? 0.15 + 0.85 * Math.sqrt(up) : 1);
            const mx = ox * (1 - q * 0.3) + f.lean * hh * q * q + Math.sin(t * 0.9 + f.seed + ox + q * 3) * q * Math.min(2.4, 0.8 + hh * 0.08);
            const x0 = Math.round(mx - w), x1 = Math.max(x0, Math.round(mx + w) - 1);
            lines.push([X + x0, Y - j, x1 - x0 + 1, q, j >= hh - (hh > 8 ? 1 : 0), j === from]);
          }
        }
      }
      const [line, dark, mid, hot, tip] = FLAME[kind].map(h => packRGB(...hexRGB(h)));
      for (const [x, y, n, , end, first] of lines) {
        row(x - 1, y, n + 2, line);
        if (end) row(x, y - 1, n, line);
        if (first) row(x, y + 1, n, line);
      }
      for (const [x, y, n, q, end] of lines) row(x, y, n, end ? tip : q > 0.4 ? hot : mid);
      for (const [x, y, n, , end, first] of lines) if (n > 2 && !end && !first) row(x + 1, y, n - 2, dark);
      for (const [x, y, n, q, end] of lines) {
        if (q < 0.55) continue;
        for (const i of n > 1 ? [x, x + n - 1] : [x]) if (L.at(i, y) === dark) L.dot(i, y, end ? hot : mid);
      }
    }
    L.end();
  },

  // Slashes, cuts, bites and square sparks: flat bands of colour with hard pixel edges.
  drawSlashes(ctx, styleKey) {
    const C = styleKey === 'B' ? ['#17357c', '#4c8cf0', '#a4ecff', '#ffffff'] : ['#0b1036', '#2257e8', '#43c8ff', '#f0ffff'];
    if (!this.slashes.length && !this.cuts.length && !this.jaws.length && !this.bits.length) return;
    const own = C, L = PixLayer.begin(ctx);
    // see-through bands come in quarters, so they step instead of fading
    const tone = (c, a = 1) => { const q = cssRGB(c); return packRGB(q[0], q[1], q[2], Math.round(a * 4) / 4 * 255); };
    const fill = (pts, c, a = 1) => { if (a > 0.124) L.poly(pts.map(p => [p[0] * ART_S, p[1] * ART_S]), tone(c, a)); };
    for (const s of this.slashes) {
      const C = s.cols || own;
      const o = s.src || s, x0 = o.x, y0 = o.y, z0 = s.z + (s.src ? s.src.z || 0 : 0);
      if (s.src && s.t < s.sweep && s.src.atkAng !== undefined) s.ang = s.src.atkAng;   // it turns with him as it is cut
      const c = Math.cos(s.ang), n = Math.sin(s.ang);
      // an upright slash seen edge on would be a line, so it leans over as he turns to or from the viewer
      const tl = Math.abs(s.tilt) > 0.8 ? Math.sign(s.tilt) * lerp(Math.abs(s.tilt), 0.72, n * n) : s.tilt, ct = Math.cos(tl), sn = Math.sin(tl);
      const die = clamp((s.t - s.sweep) / (s.life - s.sweep), 0, 1), frame = Math.floor(s.t * 40);
      const rnd = i => { const v = Math.sin((i + s.seed) * 91.7 + frame * 3.1) * 43758.5; return v - Math.floor(v); };
      const P = (f, sd, u) => [scrX(x0 + f * c - sd * n, 0), scrY(0, y0 + f * n + sd * c, Math.max(2, z0 + u))];
      if (s.thrust) {
        // a spear of light out along the blade, thinning to nothing
        const go = easeOut(clamp(s.t / s.sweep, 0, 1)), b = s.len * (0.1 + 0.65 * smooth(die)), e = s.len * (0.3 + 0.7 * go);
        for (const [k, col, a] of [[1.5, C[0], 0.55], [1, C[1], 0.85], [0.62, C[2], 1], [0.26, C[3], 1]]) {
          const w = s.w * k * (1 - die), at = lerp(b, e, 0.62), flat = Math.abs(n) > 0.8;
          const up = (f, q) => (flat ? P(f, q, 0) : P(f, 0, q));
          fill([up(b, 0), up(at, w), up(e + s.w * k, 0), up(at, -w)], col, a * (1 - die * 0.5));
        }
        continue;
      }
      const head = easeOut(clamp(s.t / s.sweep, 0, 1)), tail = smooth(die) * 0.94, span = Math.abs(s.a1 - s.a0);
      if (head - tail < 0.02) continue;
      const N = Math.ceil(9 + span * 7), pt = (p, r) => { const q = lerp(s.a0, s.a1, p), sd = Math.sin(q) * r; return P(Math.cos(q) * r, sd * ct, sd * sn); };
      const ring = span > 5;
      // thick toward the leading edge, ragged along the inside, drawn thinner as it burns out
      const wide = p => { const k = clamp((p - tail) / Math.max(0.05, head - tail), 0, 1); return s.w * (ring ? 0.12 + 0.88 * k * k : Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, k * 0.94 + 0.02), 1.35)), 0.8)) * (1 - 0.75 * die); };
      const band = (f0, f1, col, a, jag) => {
        const out = [], inn = [];
        for (let i = 0; i <= N; i++) {
          const p = lerp(tail, head, i / N), w = wide(p);
          out.push(pt(p, s.r - w * f0)); inn.push(pt(p, s.r - w * (f1 + (i % 2 ? jag * rnd(i) : 0))));
        }
        fill([...out, ...inn.reverse()], col, a);
      };
      band(-0.1, 1.2, C[0], 0.5 * (1 - die), 0.5);
      band(0, 1, C[1], 0.9, 0.5);
      band(0, 0.62, C[2], 1, 0.25);
      band(0, 0.26, C[3], 1, 0);
      // speed lines left inside a finisher's arc
      if (s.big) for (let j = 0; j < 3; j++) {
        const r = s.r - s.w * (1.35 + j * 0.42), l0 = lerp(tail, head, 0.15 + j * 0.16), pts = [], M = Math.max(8, Math.ceil(span * 7));   // enough pieces that a long arc stays round
        for (let i = 0; i <= M; i++) pts.push(pt(lerp(l0, lerp(tail, head, 0.95 - j * 0.08), i / M), r));
        if (die < 0.75) for (let i = 1; i < pts.length; i++) L.line(pts[i - 1][0] * ART_S, pts[i - 1][1] * ART_S, pts[i][0] * ART_S, pts[i][1] * ART_S, tone(j ? C[1] : C[2], 0.75));
      }
    }
    for (const s of this.cuts) {
      const k = s.t / s.life, go = easeOut(Math.min(1, k * 3)), L2 = s.len * 0.4 * go, w = Math.max(0.75 / ART_S, s.w * (1 - smooth(k)));
      const x = scrX(s.x, s.y) + Math.cos(s.a) * s.drift * k, y = scrY(s.x, s.y, s.z) + Math.sin(s.a) * s.drift * k, ux = Math.cos(s.a), uy = Math.sin(s.a);
      for (const [q, col] of [[1.9, s.dark], [1.2, s.c], [0.6, '#ffffff']]) {
        fill([[x - ux * L2, y - uy * L2], [x - uy * w * q, y + ux * w * q], [x + ux * L2, y + uy * L2], [x + uy * w * q, y - ux * w * q]], col, q > 1.5 ? 0.6 : 1);
      }
    }
    for (const j of this.jaws) {
      const k = j.t / j.life, shut = easeIn(clamp(k / 0.3, 0, 1)), a = 1 - smooth(clamp((k - 0.45) / 0.55, 0, 1));
      const x = scrX(j.x, j.y), y = scrY(j.x, j.y, j.z), S = j.size, gap = S * 0.9 * (1 - shut);
      for (const sd of [-1, 1]) {
        for (let i = -2; i <= 2; i++) {
          const tx = x + i * S * 0.4 + (sd > 0 ? S * 0.12 : 0), bow = (1 - Math.abs(i) / 3.4), hgt = S * (Math.abs(i) === 1 ? 0.75 : 0.5) * bow, base = y + sd * (gap + S * 0.34 * bow + S * 0.08);
          for (const [g, col] of [[1 / ART_S, '#2a0608'], [0, i % 2 ? '#ffffff' : j.c]]) {
            if (a > hash2(i + 5, sd + 5, 4) * 0.8) fill([[tx - S * 0.15 - g, base + sd * g], [tx + S * 0.15 + g, base + sd * g], [tx, base - sd * (hgt + g * 1.5)]], col);
          }
        }
      }
    }
    for (const b of this.bits) {
      const k = b.life / b.max, n = k < 0.4 ? 1 : b.n, col = tone(b.cols[Math.min(b.cols.length - 1, Math.floor((1 - k) * b.cols.length))]);
      const X = Math.round(scrX(b.x, b.y) * ART_S), Y = Math.round(scrY(b.x, b.y, b.z) * ART_S);
      for (let i = 0; i < n; i++) L.row(X, Y + i, n, col);
    }
    L.end();
  },

  // Floor layer, under the characters and under every warning.
  drawGround(ctx) {
    if (!this.cracks.length && !this.rings.length) return;
    const L = PixLayer.begin(ctx);
    for (const c of this.cracks) this.drawCrack(L, c);
    for (const r of this.rings) this.drawRing(L, r);
    L.end();
  },

  // A crack: a dark groove with a lit lip on its far side, still glowing inside when it is new. It
  // tears outward from the middle, and closes again from its tips.
  drawCrack(L, c) {
    const X = Math.round(scrX(c.x, c.y) * ART_S), Y = Math.round(scrY(c.x, c.y) * ART_S), a = c.life / c.max;
    const reach = Math.min(1, (c.max - c.life) / 0.07 + 0.2) * Math.min(1, a * 2);
    const lip = packRGB(206, 212, 255, 70), dark = packRGB(8, 7, 22, 225);
    const glow = a > 0.9 ? ['#dfe8ff', '#6f8cf4'] : a > 0.78 ? ['#8fa8ff', '#3f52c8'] : a > 0.64 ? ['#4a5cd0', '#232a78'] : a > 0.5 ? ['#262c80', null] : null;
    const on = c.px.filter(p => p[2] <= reach);
    for (const [x, y] of on) L.dot(X + x + 1, Y + y + 1, lip);
    for (const [x, y] of on) L.dot(X + x, Y + y, dark);
    if (!glow) return;
    const [g0, g1] = glow.map(h => h && packRGB(...hexRGB(h)));
    for (const [x, y, d] of on) {
      const g = d < 0.16 * a ? g0 : d < 0.48 * a ? g1 : 0;
      if (g) L.dot(X + x, Y + y, g);
    }
  },

  // A shock ring: a band with a hot leading edge, deeper and ragged behind, that thins and breaks up
  // into arcs instead of fading. Thirty frames a second.
  drawRing(L, r) {
    const k = Math.min(1, Math.floor((r.max - r.life) * 30 + 0.01) / 30 / r.max), out = r.r1 >= r.r0;
    const rad = lerp(r.r0, r.r1, easeOut(k)) * ART_S, w = Math.max(2, r.width * (1 - k * 0.6) * ART_S);
    const X = Math.round(scrX(r.x, r.y) * ART_S), Y = Math.round(scrY(r.x, r.y) * ART_S);
    const R = rad + w / 2, Ri = Math.max(0, rad - w / 2), T = fxTones(r.color), cells = clamp(Math.round(Math.max(r.r0, r.r1) * ART_S * 0.4), 14, 80);
    const old = k > 0.8 ? 2 : k > 0.5 ? 1 : 0, gap = clamp((k - 0.4) / 0.6, 0, 1) * 0.92, H = Math.ceil(R * TILT);
    for (let y = -H; y <= H; y++) {
      if (Y + y < L.oy || Y + y >= L.oy + L.vh) continue;
      const v = y / TILT;
      if (Math.abs(v) > R) continue;
      const xo = Math.floor(Math.sqrt(R * R - v * v)), xi = Math.abs(v) < Ri ? Math.ceil(Math.sqrt(Ri * Ri - v * v)) : 0;
      for (let x = -xo; x <= xo; x++) {
        if (x === -xi + 1 && xi > 0) x = xi;   // skip the middle
        if (x > xo) break;
        let f = (R - Math.sqrt(x * x + v * v)) / w;   // 0 outside, 1 inside
        if (!out) f = 1 - f;
        const q = (Math.atan2(v, x) / TAU + 0.5) * cells, cell = Math.floor(q) % cells, n = hash2(cell, r.seed, 3), mid = Math.abs(q - Math.floor(q) - 0.5) * 2;
        if (n + 0.1 - mid * 0.1 < gap) continue;
        if (w > 2.6 && f > 0.6 + hash2(cell * 3 + Math.floor((q % 1) * 3), r.seed, 5) * 0.4) continue;
        const tone = (f < 0.3 ? 0 : f < 0.66 || w < 2.6 ? 1 : 2) + old;
        L.dot(X + x, Y + y, T[Math.min(3, tone)]);
      }
    }
  },

  // An impact star: a hot four-pointed flash that splits into streaks flying outward. Five frames,
  // drawn from its shape each time (never turned as a picture), with a dark outline like a sprite's.
  drawStar(L, s, C) {
    const f = Math.min(4, Math.floor((1 - s.life / s.max) * 5)), S = s.size * ART_S, N = 48, W = N * 2;
    const X = Math.round(scrX(s.x, s.y) * ART_S), Y = Math.round(scrY(s.x, s.y, s.z) * ART_S);
    const B = (this.starBuf = this.starBuf || new Uint32Array(W * W));
    B.fill(0);
    const set = (x, y, c) => { x += N; y += N; if (x > 0 && y > 0 && x < W - 1 && y < W - 1) B[y * W + x] = c; };
    const [line, deep, light, white] = C;
    // streaks
    const from = [0.5, 0.58, 0.72, 0.92, 1.12][f] * S, to = [0.8, 1.08, 1.24, 1.36, 1.46][f] * S;
    for (let i = 0; i < 7; i++) {
      const a = s.ang + i / 7 * TAU + 0.3, long = 0.75 + hash2(i, Math.floor(s.size), 7) * 0.4, e = to * long, b = Math.min(from * (0.8 + long * 0.2), e - 1), n = Math.ceil(e - b);
      for (let j = 0; j <= n; j++) {
        const q = j / n, x = Math.round(Math.cos(a) * (b + j)), y = Math.round(Math.sin(a) * (b + j));
        const c = f > 2 ? (q > 0.6 ? light : deep) : q > 0.55 ? white : q > 0.2 ? light : deep;
        set(x, y, c);
        if (f < 3 && q > 0.25 && q < 0.8) set(x + (Math.abs(Math.cos(a)) > 0.7 ? 0 : 1), y + (Math.abs(Math.cos(a)) > 0.7 ? 1 : 0), f ? deep : light);
      }
    }
    // the flash, longest along the cut
    const len = [0.4, 0.62, 0.54, 0.3, 0][f] * S, fat = Math.min(5, [0.17, 0.18, 0.12, 0.07, 0][f] * S), R = Math.ceil(len * 1.2);
    if (len) for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      let best = 0;
      for (let i = 0; i < 2; i++) {
        const a = s.ang + i * Math.PI / 2, u = Math.abs(x * Math.cos(a) + y * Math.sin(a)), v = Math.abs(-x * Math.sin(a) + y * Math.cos(a)), l = i ? len * 0.72 : len * 1.15;
        if (u < l) best = Math.max(best, 1 - v / Math.max(0.7, fat * Math.pow(1 - u / l, 1.7)));
      }
      if (best > 0) set(x, y, best > 0.42 ? white : best > 0.16 ? light : deep);
    }
    for (let y = 1; y < W - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (B[i]) L.dot(X + x - N, Y + y - N, B[i]);
      else if (f < 4 && (B[i - 1] || B[i + 1] || B[i - W] || B[i + W])) L.dot(X + x - N, Y + y - N, line);
    }
  },

  // tag: draw only afterimages captured with this tag (the showcase draws each style separately)
  drawGhosts(ctx, tag) {
    for (const g of this.ghosts) {
      if (g.tag !== tag) continue;
      ctx.globalAlpha = Math.ceil(g.life / g.max * 4) / 4 * 0.5;   // afterimages step out
      ctx.drawImage(g.img, 0, 0, g.pw, g.ph, g.dx, g.dy, g.w, g.h);
    }
    ctx.globalAlpha = 1;
  },

  // Over characters.
  draw(ctx) {
    if (this.parts.length) {
      const L = PixLayer.begin(ctx);
      for (const p of this.parts) if (p.soft) this.drawPuff(L, p);
      for (const p of this.parts) if (!p.soft) this.drawSpark(L, p);
      L.end();
    }
    if (this.stars.length) {
      const L = PixLayer.begin(ctx), C = STAR.map(h => packRGB(...hexRGB(h)));
      for (const s of this.stars) this.drawStar(L, s, C);
      L.end();
    }
  },

  // A puff of dust: lit from the upper left. It swells, then holes eat it away.
  drawPuff(L, p) {
    const k = p.life / p.max, r = p.size * (1.25 - k * 0.45) * ART_S * 0.85, R = Math.ceil(r), gone = clamp((0.85 - k) / 0.8, 0, 1);
    const X = Math.round(scrX(p.x, p.y) * ART_S), Y = Math.round(scrY(p.x, p.y, p.z) * ART_S), [cr, cg, cb] = cssRGB(p.color);
    const T = [[1.22, 14], [0.92, 0], [0.62, 0]].map(([m, a]) => packRGB(Math.min(255, cr * m + a), Math.min(255, cg * m + a), Math.min(255, cb * m + a), k > 0.5 ? 150 : 115));
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      const d = (x * x + y * y * 1.25) / (r * r);
      if (d > 1 || (d > 0.5 && hash2(x, y, p.seed) < (d - 0.5) * 1.1) || hash2((x + p.seed) >> 1, (y + p.seed) >> 1, p.seed) + (1 - d) * 0.25 < gone) continue;
      const lit = (-x - y * 1.3) / r;
      L.dot(X + x, Y + y, T[lit > 0.75 ? 0 : lit > -0.5 ? 1 : 2]);
    }
  },

  // A spark: a small diamond with a hot middle that shrinks and cools. The lens adds its glow.
  drawSpark(L, p) {
    const k = p.life / p.max, r = p.size * (0.3 + 0.7 * k) * ART_S * 0.38, T = fxTones(p.color), old = k < 0.22 ? 2 : k < 0.45 ? 1 : 0;
    const X = Math.round(scrX(p.x, p.y) * ART_S), Y = Math.round(scrY(p.x, p.y, p.z) * ART_S);
    if (r < 0.85) { L.dot(X, Y, T[Math.min(3, 1 + (k < 0.3 ? 1 : 0))]); return; }
    const R = Math.min(4, Math.round(r));
    for (let y = -R; y <= R; y++) {
      const w = R - Math.abs(y);
      L.row(X - w, Y + y, w * 2 + 1, T[Math.min(3, 1 + old)]);
      if (w > 1) L.row(X - w + 1, Y + y, w * 2 - 1, T[Math.min(3, old)]);
    }
    if (R === 1) L.dot(X, Y, T[old]);
  },

  // Damage numbers and words. They pop up large, then step away.
  drawTexts(ctx) {
    for (const t of this.texts) {
      const k = t.life / t.max, pop = 1 + Math.max(0, k - 0.8) * 3;
      ctx.globalAlpha = Math.min(1, Math.ceil(k * 8) / 4);
      txt(t.str, scrX(t.x, t.y), scrY(t.x, t.y, t.z), t.size * pop, t.color, 'center', 800, 0, 'line');
    }
    ctx.globalAlpha = 1;
  },
};

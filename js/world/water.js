'use strict';
// Flooded rooms. A room whose definition says water has room.water: level 0 is ankle deep and 1 is up
// to the hunter's waist. Everything standing in it is mirrored in it, moves it, and splashes instead
// of raising dust. Deep water slows the hunter (and nothing that has already drowned).
//
// The still parts (the colour of the floor, the light moving on it) are in the painted room: see wet()
// in pixel/rooms.js.

const WATER = { deep: 38, slow: 0.5, tint: [12, 58, 70], cols: ['#f0fffb', '#8fd8d0', '#2c7480'] };

const Water = {
  make: () => ({ level: 0, to: 0, rate: 0.6, rips: [] }),
  get on() { return !!(G.room && G.room.water); },
  // how fast the hunter can run in it
  get drag() { return this.on ? 1 - WATER.slow * smooth(clamp(G.room.water.level, 0, 1)) : 1; },
  get height() { return this.on ? G.room.water.level * WATER.deep : 0; },
  // Whether (x, y) is under water. On a dungeon floor only some places are flooded (pixel/floor-art.js sets place.wet),
  // and a passage between two of them.
  wet(x, y) {
    const r = G.room;
    if (!r || !r.water) return false;
    if (!r.floor) return true;
    const i = Floor.regionAt(x, y), n = r.places.length;
    if (i < n) return !!(r.places[i] && r.places[i].wet);
    const w = r.ways[i - n];
    return !!w && !!r.places[w.a].wet && !!r.places[w.b].wet;
  },

  rip(x, y, r = 34, life = 0.9) {
    const w = G.room.water;
    if (w.rips.length < 46) w.rips.push({ x, y, r, t: 0, life });
  },
  // Instead of dust. n, ang and o are the same as for FX.dust.
  splash(x, y, n, ang, o = {}) {
    const sp = o.speed || 160, big = Math.min(26, n * 2), z = this.height;
    for (let i = 0; i < big; i++) {
      const a = ang === undefined || ang === null ? rand(TAU) : ang + rand(-0.9, 0.9), v = rand(0.15, 0.8) * sp;
      FX.bit(x + rand(-6, 6), y + rand(-4, 4), { z: z + 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(60, 120 + (o.up || 70) * 1.6), grav: 780, drag: 1.2, life: rand(0.25, (o.life || 0.6)), n: Math.random() < 0.3 ? 2 : 1, cols: WATER.cols });
    }
    if (n > 1 || Math.random() < 0.6) this.rip(x, y, 18 + Math.min(90, n * 4 + sp * 0.1));
  },

  step(dt) {
    const w = G.room.water;
    w.level = w.level < w.to ? Math.min(w.to, w.level + w.rate * dt) : Math.max(w.to, w.level - w.rate * dt);
    for (const q of w.rips) q.t += dt;
    w.rips = w.rips.filter(q => q.t < q.life);
    // whoever is moving leaves rings behind
    for (const e of [G.player, ...G.enemies, ...G.allies, ...G.phantoms]) {
      if (e.dead || e.hidden || (e.z || 0) > 12 || e.wx === undefined) { e.wx = e.x; e.wy = e.y; continue; }
      const d = Math.hypot(e.x - e.wx, e.y - e.wy);
      if (d > 26 + (e.r || 18) * 0.7) {
        if (d < 260 && this.wet(e.x, e.y)) this.rip(e.x, e.y, 14 + (e.r || 18) * 1.1, 0.8);
        e.wx = e.x; e.wy = e.y;
      }
    }
  },

  // ---- drawing

  // Over the floor, under the light map. list: everything standing in the room.
  drawUnder(g, room, list) {
    const w = room.water, T = G.time;
    if (w.level > 0.01) {
      g.save();
      g.fillStyle = `rgba(${WATER.tint.join()},${(0.6 * smooth(Math.min(1, w.level))).toFixed(3)})`;
      g.beginPath();
      if (room.pit) g.ellipse(scrX(PIT.cx, 0), scrY(0, PIT.cy), PIT.R, PIT.R * TILT, 0, 0, TAU); else g.rect(0, 0, room.W, room.H * TILT);
      g.fill();
      g.restore();
    }
    for (const e of list) if (e.rig && e.rig.spr && !e.hidden && (!room.floor || this.wet(e.x, e.y))) this.mirror(g, e);
    const L = PixLayer.begin(g), up = this.height;
    // thin lines of light lying on the surface, drifting
    const t = Math.floor(T * 8) / 8, c1 = packRGB(150, 214, 214, 78), c2 = packRGB(214, 250, 240, 120);
    const X0 = L.ox, Y0 = L.oy, ext = room.pit;
    for (let cy = Math.floor(Y0 / 13); cy <= (Y0 + L.vh) / 13; cy++) for (let cx = Math.floor(X0 / 34); cx <= (X0 + L.vw) / 34; cx++) {
      const h = hash2(cx, cy, 71);
      if (h > 0.62) continue;
      const ph = Math.sin(t * (0.5 + h) + h * 40);
      if (ph < 0.1) continue;
      const x = Math.round(cx * 34 + hash2(cx, cy, 5) * 30 + Math.sin(t * 0.4 + h * 9) * 5), y = Math.round(cy * 13 + hash2(cx, cy, 8) * 11), n = Math.round(2 + ph * 6 * (0.5 + h));
      const wx = x / ART_S, wy = y / ART_S / TILT;
      if (ext ? Math.hypot(wx - PIT.cx, wy - PIT.cy) > PIT.R - 30 : wx < 20 || wy < 20 || wx > room.W - 20 || wy > room.H - 10) continue;
      if (room.floor && !this.wet(wx, wy)) continue;
      L.row(x, y, n, c1);
      if (ph > 0.75) L.row(x + 1, y, Math.max(1, n - 3), c2);
    }
    for (const q of w.rips) {
      const k = q.t / q.life, r = q.r * (0.25 + 0.75 * easeOut(k)), a = (1 - k);
      this.oval(L, q.x, q.y, r, up, packRGB(196, 244, 238, 150 * a), k > 0.45 ? 3 : 0);
      if (q.r > 30) this.oval(L, q.x, q.y, r * 0.6, up, packRGB(120, 196, 200, 120 * a), 2);
    }
    L.end();
  },
  // A ring on the surface, one pixel thick. gap: every so many pixels are left out.
  oval(L, x, y, r, up, col, gap = 0) {
    const n = Math.ceil(r * ART_S * TAU * 0.85), X = scrX(x, y) * ART_S, Y = scrY(x, y, up) * ART_S;
    let lx = null, ly = null;
    for (let i = 0; i < n; i++) {
      if (gap && Math.floor(i / 3) % gap === 0) continue;
      const a = i / n * TAU, px = Math.round(X + Math.cos(a) * r * ART_S), py = Math.round(Y + Math.sin(a) * r * TILT * ART_S);
      if (px === lx && py === ly) continue;
      L.dot(px, py, col); lx = px; ly = py;
    }
  },

  // Its reflection: the sprite upside down, a little squashed, broken into strips that wobble.
  mirror(g, e) {
    const st = e.rig.spr, z = e.z || 0;
    if (!st.w || z > 220) return;
    const Mx = g.getTransform(), k = APX * Mx.a / BASE_ZOOM, X = Math.round(Mx.a * scrX(e.x, e.y) + Mx.e) + st.ox * k, Y = Math.round(Mx.d * scrY(e.x, e.y) + Mx.f) + Math.round(z * ART_S * 0.8) * k;
    const foot = -st.oy, tall = Math.min(foot, st.h), SQ = 0.78, N = 2, a0 = 0.58 * (1 - z / 240) * (e.dead && e.fade !== undefined ? e.fade : 1), t = Math.floor(G.time * 10);
    if (X > g.canvas.width || X + st.w * k < 0 || Y > g.canvas.height || Y + tall * k < 0 || a0 <= 0) return;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
    for (let d = 1; d < tall * SQ; d += N) {
      const sy = foot - Math.round((d + N) / SQ);
      if (sy < 0 || sy >= st.h) continue;
      const wob = Math.round(Math.sin(t * 0.55 + d * 0.5) * (0.5 + d * 0.03));
      g.globalAlpha = a0 * (1 - d / (tall * SQ) * 0.75);
      g.drawImage(st.c, 0, sy, st.w, N, X + wob * k, Y + d * k, st.w * k, N * k);
    }
    g.restore();
  },

  // In deep water: what is under the surface, seen through it, and a line of foam where it meets it.
  drawOver(g, e) {
    const st = e.rig && e.rig.spr, up = Math.round((this.height - (e.z || 0)) * ART_S);
    if (!st || !st.w || up < 2 || e.hidden) return;
    const row = -up - st.oy, h = st.h - row;
    if (row < 1 || h < 1) return;
    const c = this.c = this.c || document.createElement('canvas');
    if (c.width < st.w || c.height < h) { c.width = Math.max(c.width, st.w + 8); c.height = Math.max(c.height, h + 8); }
    const q = c.getContext('2d');
    q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, c.width, c.height); q.imageSmoothingEnabled = false;
    q.drawImage(st.c, st.w, row, st.w, h, 0, 0, st.w, h);
    q.globalCompositeOperation = 'source-atop';
    q.fillStyle = `rgb(${WATER.tint.map(v => Math.round(v * 0.8)).join()})`; q.fillRect(0, 0, st.w, h);
    q.fillStyle = '#9cd8d4'; q.fillRect(0, 0, st.w, 1);
    q.fillStyle = '#2f7680'; q.fillRect(0, 1, st.w, 1);
    const Mx = g.getTransform(), k = APX * Mx.a / BASE_ZOOM, X = Math.round(Mx.a * scrX(e.x, e.y) + Mx.e) + st.ox * k, Y = Math.round(Mx.d * scrY(e.x, e.y, e.z || 0) + Mx.f) + st.oy * k;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
    g.globalAlpha = 0.72 * (e.dead && e.fade !== undefined ? e.fade : 1);
    // the surface bends round the near side of it, and laps at it
    const S = 3, half = Math.max(6, (e.r || 18) * ART_S * 1.5), mid = -st.ox, t = Math.floor(G.time * 7);
    for (let x = 0; x < st.w; x += S) {
      const b = Math.max(0, 1 - ((x - mid) / half) ** 2), d = Math.round(b * Math.min(6, half * TILT * 0.42) + Math.sin(x * 0.7 + t * 0.8) * 0.8), w = Math.min(S, st.w - x), y0 = Math.max(0, d);
      if (h - y0 > 0) g.drawImage(c, x, 0, w, h - y0, X + x * k, Y + (row + d) * k, w * k, (h - y0) * k);
    }
    g.restore();
  },

  // After the light map: each flame laid out along the water below it.
  drawStreaks(g, room) {
    const L = PixLayer.begin(g), A = room.art, t = Math.floor(G.time * 9), hot = packRGB(...hexRGB(A.flame[1]), 90), core = packRGB(...hexRGB(A.flame[2]), 130);
    for (const q of torchList(room)) {
      if (q.lit < 0.1 || (room.pit && q.y > PIT.cy) || (room.floor && !this.wet(q.x, q.y + 60))) continue;
      const X = Math.round(scrX(q.x, q.y) * ART_S), Y = Math.round(scrY(q.x, q.y) * ART_S);
      for (let j = 6; j < 74; j += 2) {
        const k = 1 - j / 74, r = hash2(j, t >> 1, X & 63);
        if (r > k * 0.85 + 0.12) continue;
        const n = 1 + Math.floor(r * 9 * k * q.lit), x = X + Math.round(Math.sin(j * 0.7 + t * 0.6) * 2.2 - n / 2);
        L.row(x, Y + j, n, r < 0.2 * k ? core : hot);
      }
    }
    L.end();
  },
};

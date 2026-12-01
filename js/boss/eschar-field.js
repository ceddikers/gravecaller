'use strict';
// The field of flowers, and what Eschar does to it. The whole field is painted twice, alive and burnt.
// A ragged front runs out from where it lands and swaps one picture for the other, pixel by pixel.
// Nearby flowers are drawn one by one, so they sway until the front reaches them. In phase 2, pale
// flowers grow back out of the ash. (The game calls draw() after it has painted the room: pixel/rooms.js.)

const ES_ART = {
  floor: ['#16301f', '#234a2a', '#356634', '#528843', '#7aa852', '#a8c868'], wall: ['#1a1526', '#2c2440', '#463a5c', '#67587a', '#8f8098', '#baabb8'],
  light: [255, 150, 170], rim: '#ffb8a8', empty: true, flame: ['#c02860', '#ff7aa0', '#fff0f4'], shaft: '#ffe2c4', mist: '#6a4668',
  moss: ['#22283a', '#343c54', '#505a74'], cloth: ['#0c0a14', '#1e1a2c', '#383050'], amb: [0.94, 0.87, 0.9],
};
const ES_FIRE = ['#3c0820', '#a81c50', '#ff5c90', '#ffc0d0', '#fffafa'].map(PK);

const EsField = {
  // how big the picture is, and (in art pixels) where the room starts in it
  W: 2600, H: 2020, sky: 150, ox: Math.round(500 * ART_S), oy: Math.round(280 * TILT * ART_S),
  r: 0, grow: 0, heal: 0, edge: 0, holy: 0, at: { x: PIT.cx, y: PIT.cy },

  // Puts a room in the middle of the field. Only that room is ever drawn with it.
  plant(room) {
    if (!this.alive) this.paint();
    room.art = { ...ES_ART, flame: [...ES_ART.flame] };
    room.set = { K: { c: this.c, ox: -this.ox, oy: -this.sky - this.oy, w: this.w, h: this.h }, props: [] };
    room.goal = { ground: g => { this.fires(g); this.ring(g); } };
    room.cages = []; room.torches = [];
    this.now = room;
    return room;
  },
  // a room by itself, for the viewer
  room() { return this.plant({ i: 1, W: 1600, H: 1500, def: { waves: [] }, wave: 0, cleared: true, portal: null, arena: { torches: [] }, things: [] }); },

  paint() {
    const w = (this.w = Math.ceil(this.W * ART_S)), gh = Math.ceil(this.H * TILT * ART_S), sky = this.sky, h = (this.h = gh + sky);
    this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h; this.g = this.c.getContext('2d');
    this.img = this.g.createImageData(w, h); this.px = new Uint32Array(this.img.data.buffer);
    const A = (this.alive = new Uint32Array(w * h)), B = (this.burnt = new Uint32Array(w * h));
    const noise = (x, y, s, k) => { const X = Math.floor(x / s), Y = Math.floor(y / s), u = smooth(x / s - X), v = smooth(y / s - Y); return lerp(lerp(hash2(X, Y, k), hash2(X + 1, Y, k), u), lerp(hash2(X, Y + 1, k), hash2(X + 1, Y + 1, k), u), v); };
    const ramp = a => a.map(PK), G0 = ramp(ES_ART.floor), ASH = ramp(['#1c171e', '#2b232c', '#3d333c', '#52464e', '#6c5d63', '#8a7a7c']);
    const SK = ramp(['#4c4274', '#6f5088', '#9c6490', '#cc8090', '#eaa48c', '#f8cc9c', '#ffe6b8']), SB = ramp(['#0c0812', '#140c1a', '#201022', '#34142a', '#541a34', '#7c2840', '#a83c50']);
    const HL = ramp(['#4e4668', '#5f5a70', '#6c7468']), HB = ramp(['#120c16', '#1a1119', '#22161c']);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, di = (hash2(x, y, 2) - 0.5);
      if (y < sky) {
        const t = y / sky, k = clamp(Math.floor(t * 7 + di * 0.9 + (noise(x, y * 4, 60, 8) - 0.5) * 1.6), 0, 6);
        A[i] = SK[k]; B[i] = SB[k];
        for (let l = 0; l < 3; l++) { const top = sky - 34 + l * 11 - noise(x, l * 90, 90 - l * 20, 12 + l) * 24; if (y > top) { A[i] = HL[l]; B[i] = HB[l]; } }
      } else {
        const gy = y - sky, n = noise(x, gy * 1.6, 70, 3) * 0.5 + noise(x, gy * 1.6, 17, 4) * 0.3 + hash2(x, gy >> 1, 5) * 0.2;
        A[i] = G0[clamp(Math.floor(n * 6 - 0.3), 0, 4)]; B[i] = ASH[clamp(Math.floor(n * 5.4 - 0.5), 0, 5)];
      }
    }
    const put = (P, x, y, c) => { if (x >= 0 && x < w && y >= sky - 2 && y < h) P[y * w + x] = c; };
    // blades of grass, then thick drifts of flowers with paths of green between them
    for (let n = 0; n < w * gh / 12; n++) {
      const y = sky + Math.floor(gh * n / (w * gh / 12)), x = Math.floor(hash2(n, 31) * w), l = 2 + Math.floor(hash2(n, 32) * 3), c = G0[2 + Math.floor(hash2(n, 33) * 3)];
      for (let j = 0; j < l; j++) put(A, x + (j > 1 && n % 2 ? 1 : 0), y - j, c);
      if (n % 4 === 0) for (let j = 0; j < 2 + n % 3; j++) put(B, x + (j > 1 ? 1 : 0), y - j, ASH[j ? 0 : 1]);
    }
    const N = Math.floor(w * gh / 22);
    this.live = [];
    for (let n = 0; n < N; n++) {
      const y = sky + Math.floor(gh * n / N), x = Math.floor(hash2(n, 41) * w), d = noise(x, (y - sky) * 1.6, 46, 9);
      if (d < 0.36 || hash2(n, 42) > (d - 0.28) * 2.4) continue;
      const kind = Math.floor(noise(x, (y - sky) * 1.6, 88, 10) * 5.2 + hash2(n, 43) * 1.6) % 5, big = hash2(n, 44) > 0.55, near = Math.hypot((x - this.ox) / ART_S - this.at.x, (y - sky - this.oy) / ART_S / TILT - this.at.y) < 1050;
      if (near && n % 4 === 0) { this.live.push({ x: x - this.ox, y: y - sky - this.oy, kind, big, tall: 5 + Math.floor(hash2(n, 45) * 5), id: n }); continue; }
      this.flower((X, Y, c) => put(A, X, Y, c), x, y, 2 + n % 3, kind, big, 0);
    }
    // embers in the ash
    for (let n = 0; n < w * gh / 420; n++) { const x = Math.floor(hash2(n, 51) * w), y = sky + Math.floor(hash2(n, 52) * gh); if (noise(x, y, 40, 14) > 0.5) put(B, x, y, n % 5 ? ES_FIRE[1] : ES_FIRE[2]); }
    // the order it burns in
    const R = 1500, D = (this.D = 500), when = new Uint16Array(w * h), count = new Uint32Array(D + 2);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const gx = (x - this.ox) / ART_S, gy = (y - sky - this.oy) / ART_S / TILT, d = (y < sky ? Math.hypot(gx - this.at.x, this.at.y + 280) + (sky - y) * 2 : Math.hypot(gx - this.at.x, gy - this.at.y)) + (noise(x, y * 1.6, 34, 15) - 0.5) * 90 + (noise(x, y * 1.6, 11, 17) - 0.5) * 34 + (hash2(x, y, 16) - 0.5) * 14;
      const k = clamp(Math.floor(Math.max(0, d) / R * D), 0, D); when[y * w + x] = k; count[k + 1]++;
    }
    for (let k = 1; k < D + 2; k++) count[k] += count[k - 1];
    this.first = count.slice(); this.order = new Uint32Array(w * h);
    const next = count.slice(); for (let i = 0; i < w * h; i++) this.order[next[when[i]]++] = i;
    this.R = R; this.reset(false);
  },

  // One flower: put(x, y, colour). kinds 0 to 4 are alive, 5 grows in the ash
  flower(put, x, y, tall, kind, big, sway, last) {
    const C = (this.cols = this.cols || [['#fff8f0', '#e6d0dc', '#ffd05a'], ['#ffc2d2', '#e0809c', '#fff0b0'], ['#f07898', '#b84470', '#ffe0a0'], ['#d8c0f4', '#9c80cc', '#fff4c0'], ['#ffe9a4', '#e2a860', '#fffbe8'], ['#ffffff', '#d4cde0', '#ffe28a']].map(a => a.map(PK)))[kind];
    const stem = kind === 5 ? PK('#4f6a5c') : PK('#3f7a3a');
    for (let j = 0; j < tall; j++) put(x + Math.round(sway * j / tall), y - j, stem);
    const X = x + Math.round(sway), Y = y - tall;
    put(X, Y - 1, C[0]); put(X - 1, Y, C[0]); put(X + 1, Y, C[1]); put(X, Y + 1, C[1]); put(X, Y, C[2]);
    if (last) for (let a = 0; a < 6; a++) for (let j = 1; j < 5; j++) { const px = X + Math.round(Math.cos(a * TAU / 6) * j), py = Y + Math.round(Math.sin(a * TAU / 6) * j * 0.8); put(px, py, j < 2 ? C[2] : C[0]); put(px, py + 1, j < 2 ? C[2] : C[1]); }
    if (big) { put(X - 1, Y - 1, C[0]); put(X + 1, Y - 1, C[0]); put(X - 1, Y + 1, C[1]); put(X + 1, Y + 1, C[1]); put(X - 2, Y, C[0]); put(X + 2, Y, C[1]); }
  },

  // burnt: start with it already burnt away. grown: how far the pale flowers have spread
  reset(burnt, grown = 0) {
    this.r = burnt ? this.R : 0; this.grow = grown; this.done = -1; this.burning = false; this.heal = 0; this.healed = -1; this.plan = null; this.from = this.at; this.edge = burnt && this.ringed ? 1 : 0; this.holy = grown ? 1 : 0;
    this.px.set(burnt ? this.burnt : this.alive);
    if (burnt) this.done = this.D;
    this.g.putImageData(this.img, 0, 0);
    this.mood(0, true);
  },

  mood(dt, now) {
    if (!this.now) return;
    const well = 1 - clamp(this.heal / 700, 0, 1), b = clamp(this.r / 900, 0, 1) * well, h = clamp(this.grow / 500, 0, 1) * well, want = [0.94, 0.87, 0.9].map((v, i) => lerp(lerp(v, [0.74, 0.6, 0.7][i], b), [0.86, 0.79, 0.84][i], h));
    this.now.art.amb = this.now.art.amb.map((v, i) => (now ? want[i] : chase(v, want[i], 3, dt)));
    this.now.art.shaft = h > 0.2 ? '#6e6258' : b > 0.5 ? '#33202c' : '#ffe2c4';
    this.now.art.mist = b > 0.5 && h < 0.2 ? '#4a1c34' : '#6a4668';
  },

  // Burns everything within r at once.
  scorch(r) {
    this.r = r; const k = Math.floor(r / this.R * this.D);
    for (let n = this.first[this.done + 1]; n < this.first[k + 1]; n++) { const i = this.order[n]; this.px[i] = this.burnt[i]; }
    this.done = Math.max(this.done, k); this.show(r);
  },
  // Works out the order it grows back in, starting from (x, y): the burning only ever starts in the middle.
  // There are nearly three million pixels, so it does a few at a time (see update).
  *replan(x, y) {
    const { w, h, sky, D, R } = this, when = new Uint16Array(w * h), count = new Uint32Array(D + 2), X = x * ART_S + this.ox, Y = sky + this.oy + y * TILT * ART_S, rows = 10;
    for (let j = 0; j < h; j++) {
      const low = Math.max(j, sky), dy = (low - Y) / TILT, up = (low - j) * 2;
      for (let i = 0; i < w; i++) {
        const dx = i - X, d = (Math.sqrt(dx * dx + dy * dy) + up) / ART_S + Math.sin(i * 0.09 + Math.sin(j * 0.13) * 2.4) * 24 + Math.sin(j * 0.21 + i * 0.05) * 15 + (((i * 7919 + j * 104729) >>> 3) % 17 - 8);
        const k = d < 0 ? 0 : Math.min(D, Math.floor(d / R * D)); when[j * w + i] = k; count[k + 1]++;
      }
      if (j % rows === 0) yield;
    }
    for (let k = 1; k < D + 2; k++) count[k] += count[k - 1];
    const next = count.slice(), order = new Uint32Array(w * h);
    for (let j = 0; j < h; j++) { for (let i = j * w; i < (j + 1) * w; i++) order[next[when[i]]++] = i; if (j % rows === 0) yield; }
    this.regrow = { first: count, order }; this.from = { x, y };
  },
  // Puts what has changed, as far out as r, on the picture.
  show(r, at = this.at) {
    const X = at.x * ART_S + this.ox, Y = this.sky + this.oy + at.y * TILT * ART_S, rx = (r + 90) * ART_S, ry = rx * TILT, x = Math.max(0, Math.floor(X - rx)), w = Math.min(this.w, Math.ceil(X + rx)) - x;
    // (the sky burns last of all)
    const y = r > 700 ? 0 : Math.max(0, Math.floor(Y - ry)), h = Math.min(this.h, Math.ceil(Y + ry)) - y;
    this.g.putImageData(this.img, 0, 0, x, y, w, h);
  },

  update(dt) {
    if (this.burning && this.r < this.R) {
      this.r += dt * (150 + this.r * 0.72);
      const k = Math.min(this.D, Math.floor(this.r / this.R * this.D));
      if (k > this.done) {
        for (let n = this.first[this.done + 1]; n < this.first[k + 1]; n++) { const i = this.order[n]; this.px[i] = this.burnt[i]; }
        this.done = k; this.show(this.r);
      }
    }
    if (this.plan && this.plan.next().done) this.plan = null;
    if (this.mend && this.heal < this.R && this.regrow && !this.plan) {
      const { first, order } = this.regrow;
      this.heal += dt * (60 + this.heal * 0.62);
      const k = Math.min(this.D, Math.floor(this.heal / this.R * this.D));
      if (k > this.healed) { for (let n = first[this.healed + 1]; n < first[k + 1]; n++) { const i = order[n]; this.px[i] = this.alive[i]; } this.healed = k; this.show(this.heal, this.from); }
    }
    // what burns round the edge of the arena, once the fire has got that far
    this.edge = chase(this.edge, this.ringed && this.r > PIT.R && !this.mend ? 1 : 0, 1.6, dt);
    this.holy = chase(this.holy, this.grow > 60 ? 1 : 0, 0.7, dt);
    if (this.now) { for (const t of this.now.torches) t.out = this.edge < 0.3; this.now.art.flame = this.holy > 0.5 ? ['#b8703c', '#ffd890', '#fffaf0'] : ES_ART.flame; }
    this.mood(dt);
  },

  // The flowers that sway, and the pale ones. Drawn with the floor, so the room's light falls on them.
  draw(g) {
    const L = PixLayer.begin(g), t = Math.floor(G.time * 10) / 10, put = (x, y, c) => L.dot(x, y, c), cx = this.at.x, cy = this.at.y;
    for (const f of this.live) {
      if (f.x < L.ox - 8 || f.x > L.ox + L.vw + 8 || f.y < L.oy - 4 || f.y > L.oy + L.vh + 16) continue;
      const d = Math.hypot(f.x / ART_S - cx, f.y / ART_S / TILT - cy);
      if (d > this.r || (this.heal && Math.hypot(f.x / ART_S - this.from.x, f.y / ART_S / TILT - this.from.y) < this.heal)) this.flower(put, f.x, f.y, f.tall, f.kind, f.big, Math.sin(t * 1.7 + f.x * 0.03 + f.y * 0.02) * 1.5 + Math.sin(t * 4 + f.id) * 0.4);
      else if (this.grow > d * (0.8 + hash2(f.id, 5) * 0.4)) {
        const k = clamp((this.grow - d) / 90, 0, 1);
        if (hash2(f.id, 6) < 0.5) this.flower(put, f.x, f.y, Math.max(1, Math.round((f.tall * 0.6) * k)), 5, k > 0.6, Math.sin(t * 1.5 + f.id) * 0.8);
      } else L.row(f.x, f.y - 1, 1, ES_FIRE[0]);
    }
    L.end();
  },

  // The ring that shuts the arena: a hedge of fire, or of light once the pale flowers are out.
  ring(g) {
    if (this.edge < 0.04) return;
    const L = PixLayer.begin(g), tk = Math.floor(G.time * 12), n = 190, R = PIT.R + 12, gold = (this.gold = this.gold || ['#4a2a1c', '#a8683c', '#e6a85c', '#ffe6a8', '#ffffff'].map(PK)), list = [];
    for (let i = 0; i < n; i++) {
      const a = (i + hash2(i, 5, 8) * 0.7) / n * TAU, rr = R + hash2(i, 6, 8) * 46, x = Math.round((PIT.cx + Math.cos(a) * rr) * ART_S), y = Math.round((PIT.cy + Math.sin(a) * rr) * ART_S * TILT);
      if (x < L.ox - 8 || x > L.ox + L.vw + 8 || y < L.oy - 4 || y > L.oy + L.vh + 40) continue;
      list.push([x, y, (8 + hash2(i, 7, 8) ** 2 * 17 + hash2(i, tk) * 5) * this.edge, i, hash2(i, 9, 8) < this.holy ? gold : ES_FIRE]);
    }
    list.sort((p, q) => p[1] - q[1]);
    for (const [x, y, hgt, i, C] of list) for (const [pass, w0, k0] of [[0, 4.2, 1.06], [1, 3.4, 1], [2, 2.3, 0.7], [3, 1.2, 0.4], [4, 0.5, 0.18]]) {
      const hh = hgt * k0;
      for (let j = 0; j < hh; j++) { const k = j / hgt, ww = w0 * Math.sin(Math.PI * Math.min(1, (j / hh) * 0.72 + 0.3)), mx = x + Math.sin(tk * 0.7 + i * 2 + k * 4) * 2.6 * k; L.row(Math.round(mx - ww), y - j, Math.max(1, Math.round(ww * 2)), C[pass]); }
    }
    L.end();
  },

  // The burning front: separate tongues of rose fire all along it.
  fires(g) {
    if (!this.burning || this.r >= this.R || this.r < 12) return;
    const L = PixLayer.begin(g), tk = Math.floor(G.time * 14), n = Math.min(340, Math.ceil(this.r * 0.5)), list = [];
    for (let i = 0; i < n; i++) {
      const a = (i + hash2(i, 3)) / n * TAU, r = this.r + (hash2(i, tk >> 1, 4) - 0.75) * 70;
      list.push([Math.round((this.at.x + Math.cos(a) * r) * ART_S), Math.round((this.at.y + Math.sin(a) * r) * ART_S * TILT), 7 + hash2(i, tk, 6) * 15 + Math.min(8, this.r / 60), i]);
    }
    for (const [pass, w0, k0] of [[0, 3.6, 1], [1, 2.8, 0.9], [2, 1.9, 0.68], [3, 1, 0.42], [4, 0.5, 0.2]]) for (const [x, y, hgt, i] of list) {
      const hh = hgt * k0;
      for (let j = 0; j < hh; j++) { const k = j / hgt, ww = w0 * Math.sin(Math.PI * Math.min(1, (j / hh) * 0.72 + 0.3)), mx = x + Math.sin(tk * 0.8 + i + k * 4) * 2.4 * k; L.row(Math.round(mx - ww), y - j, Math.max(1, Math.round(ww * 2)), ES_FIRE[pass]); }
    }
    L.end();
  },
};

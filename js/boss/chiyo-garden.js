'use strict';
// Chiyo's garden: a round stone court at night, under one very old cherry tree.
//
// It's painted twice, in pink and in crimson. A ragged front runs out from her and swaps one picture for
// the other, pixel by pixel: to crimson as she changes, to some of each in the last act, and back at the end.

const CH_ART = {
  floor: ['#1b1b2c', '#232338', '#2b2b44', '#343450', '#40405e', '#54547a'], wall: ['#1a1526', '#2c2440', '#463a5c', '#67587a', '#8f8098', '#baabb8'],
  light: [255, 186, 170], rim: '#ffd0dc', empty: true, flame: ['#c8603c', '#ffc080', '#fff6e0'], shaft: '#8c98c8', mist: '#5a4a84',
  moss: ['#22283a', '#343c54', '#505a74'], cloth: ['#0c0a14', '#1e1a2c', '#383050'], amb: [0.86, 0.82, 1],
};
const CH_AMB = [[0.86, 0.82, 1], [0.92, 0.74, 0.86]];

const ChGarden = {
  W: 2600, H: 2020, sky: 150, ox: Math.round(500 * ART_S), oy: Math.round(280 * TILT * ART_S), red: 0, redTo: 0, front: null,

  // Puts a boss room in the garden. Only one room is ever in it at a time.
  plant(room) {
    if (!this.pink) this.paint();
    room.art = { ...CH_ART };
    room.cages = [];
    room.torches = [-2.62, -2.02, 2.02, 2.62, -1.02, 1.02].map(a => pitTorch(PIT_BACK + a, true));
    const props = room.torches.map((t, i) => ({ st: chLantern(room.art), x: t.gx, y: t.gy, z: 0, fire: i }));
    room.set = { K: { c: this.c, ox: -this.ox, oy: -this.sky - this.oy, w: this.w, h: this.h }, props };
    room.goal = { over: g => { this.air(g); if (G.boss && G.boss.body && G.boss.body.fx) G.boss.body.fx.over(g); } };
    this.now = room;
    this.set(false);
  },

  // All of it at once.
  set(red) { this.front = null; this.px.set(red ? this.crimson : this.pink); this.g.putImageData(this.img, 0, 0); this.red = this.redTo = red ? 1 : 0; this.mood(0, true); },
  turn(x, y, r) { this.spread(x, y, r, this.crimson, 1); },
  mend(x, y) { this.spread(x, y, 1800, this.pink, 0, 620); },
  both(x, y) {
    const M = this.mixed || (this.mixed = new Uint32Array(this.crimson.length));
    for (let i = 0; i < M.length; i++) M[i] = this.petals[i] && hash2((i % this.w) >> 2, Math.floor(i / this.w) >> 1, 77) > 0.5 ? this.pink[i] : this.crimson[i];
    this.spread(x, y, 1800, M, 0.5);
  },
  spread(x, y, r, to, red, speed = 760) {
    // (carrying on from where it already is, if it's the same one)
    const F = this.front, on = F && F.to === to && F.x === x && F.y === y;
    this.front = { x, y, r: on ? F.r : 0, most: r, to, speed, acc: 0 };
    if (r > 600) this.redTo = red;
  },
  update(dt) {
    this.red = chase(this.red, this.redTo, 1.6, dt); this.mood(dt);
    const F = this.front;
    if (!F || F.r >= F.most) return;
    F.acc += dt;
    if (F.acc < 1 / 30) return;
    const r0 = F.r, r1 = Math.min(F.most, F.r + F.speed * F.acc);
    F.r = r1; F.acc = 0;
    const X = F.x * ART_S + this.ox, Y = this.sky + this.oy + F.y * TILT * ART_S, rx = (r1 + 60) * ART_S, ry = rx * TILT, { w, h } = this;
    const x0 = Math.max(0, Math.floor(X - rx)), x1 = Math.min(w, Math.ceil(X + rx)), y0 = Math.max(0, Math.floor(Y - ry * (r1 > 500 ? 1.6 : 1))), y1 = Math.min(h, Math.ceil(Y + ry)), a = this.px, b = F.to, k2 = 1 / TILT;
    for (let j = y0; j < y1; j++) {
      // only where the front can be: it's ragged, from 112 behind to 30 ahead
      const dy = (j - Y) * k2 * (j < this.sky + 60 ? 0.7 : 1), dy2 = dy * dy, wob = Math.sin(j * 0.21) * 9, far = ((r1 + 30) * ART_S) ** 2 - dy2, gap = Math.sqrt(Math.max(0, (Math.max(0, r0 - 112) * ART_S) ** 2 - dy2));
      if (far <= 0) continue;
      const a0 = Math.max(x0, Math.floor(X - Math.sqrt(far))), b0 = Math.min(x1, Math.ceil(X + Math.sqrt(far)));
      for (let i = a0, n = j * w + a0; i < b0; i++, n++) {
        if (gap > 2 && i > X - gap && i < X + gap - 2) { const to = Math.floor(X + gap - 1); n += to - i; i = to; if (i >= b0) break; }
        const dx = i - X, d = Math.sqrt(dx * dx + dy2) / ART_S + Math.sin(i * 0.09 + wob * 0.3) * 20 + wob + ((i * 7919 + j * 104729) >>> 3) % 23;
        if (d < r1 && d >= r0 - 60) a[n] = b[n];
      }
    }
    this.g.putImageData(this.img, 0, 0, x0, y0, x1 - x0, y1 - y0);
  },
  mood(dt, now) {
    if (!this.now) return;
    const A = this.now.art, want = CH_AMB[0].map((v, i) => lerp(v, CH_AMB[1][i], this.red));
    A.amb = now ? want : A.amb.map((v, i) => chase(v, want[i], 2, dt));
    A.mist = this.red > 0.6 ? '#7a2c50' : '#5a4a84'; A.shaft = this.red > 0.6 ? '#a0626e' : '#8c98c8';
  },

  // Petals on the wind, all over the garden.
  air(g) {
    const L = PixLayer.begin(g), b = G.boss && G.boss.body, hush = b ? b.hushed || 0 : 0;
    if (!b || !b.drawPetal) return;
    this.clock = (this.clock || 0) + Math.min(0.05, Math.max(0, G.time - (this.was || G.time))) * (1 - hush); this.was = G.time;
    const T = this.clock, cx = Cam.x * ART_S, cy = Cam.y * ART_S, W = 700, H = 420;
    for (let i = 0; i < 54; i++) {
      const s = 14 + (i % 5) * 7, x = ((i * 137.3 + T * s + Math.sin(T * 1.1 + i) * 14) % W + W) % W, y = ((i * 89.7 + T * (9 + (i % 4) * 4) + Math.sin(T * 0.9 + i * 2) * 8) % H + H) % H;
      // (kept to where they are in the world, however the camera moves)
      const X = Math.round(((x - cx) % W + W) % W + cx - W / 2), Y = Math.round(((y - cy) % H + H) % H + cy - H / 2);
      b.drawPetal(L, { t: T + i, seed: i * 2.3, tone: i % 3, red: hash2(i, 5) < this.red }, X, Y, i % 9 === 0);
    }
    L.end();
  },

  // ---- painting it

  paint() {
    const w = (this.w = Math.ceil(this.W * ART_S)), gh = Math.ceil(this.H * TILT * ART_S), sky = this.sky, h = (this.h = gh + sky);
    this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h; this.g = this.c.getContext('2d');
    this.img = this.g.createImageData(w, h); this.px = new Uint32Array(this.img.data.buffer);
    const A = (this.pink = new Uint32Array(w * h)), B = (this.crimson = new Uint32Array(w * h)), P = (this.petals = new Uint8Array(w * h)), tone = a => a.map(PK);
    const noise = (x, y, s, k) => { const X = Math.floor(x / s), Y = Math.floor(y / s), u = smooth(x / s - X), v = smooth(y / s - Y); return lerp(lerp(hash2(X, Y, k), hash2(X + 1, Y, k), u), lerp(hash2(X, Y + 1, k), hash2(X + 1, Y + 1, k), u), v); };
    const cx = this.ox + PIT.cx * ART_S, cy = sky + this.oy + PIT.cy * TILT * ART_S, R = PIT.R * ART_S;
    const put = (x, y, a, b, petal) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= w || y >= h) return; const i = y * w + x; A[i] = a; B[i] = b; P[i] = petal ? 1 : 0; };

    // ---- the sky, with a low moon, and hills
    const SK = tone(['#14132e', '#1b1840', '#262052', '#372a66', '#513878', '#784c86', '#a8688e']), SR = tone(['#180818', '#220a20', '#340e2a', '#501434', '#74203c', '#a03848', '#cc5c58']);
    const HL = [tone(['#3c3264', '#4c2038']), tone(['#2a2650', '#34142c']), tone(['#1c1c3a', '#200e20'])], MOON = [tone(['#fff6e8', '#f4dcd8', '#d8b8cc']), tone(['#ffd8c0', '#f49080', '#c85464'])], mx = cx - 336, my = 122;
    for (let y = 0; y < sky + 60; y++) for (let x = 0; x < w; x++) {
      const di = hash2(x, y, 2) - 0.5, k = clamp(Math.floor((y - 50) / (sky - 20) * 7 + di * 0.9 + (noise(x, y * 4, 70, 8) - 0.5) * 1.5), 0, 6);
      let a = SK[k], b = SR[k];
      const m = Math.hypot(x - mx, y - my);
      if (m < 25) { const t = m > 23 ? 2 : noise(x, y, 8, 30) > 0.62 || m > 20 ? 1 : 0; a = MOON[0][t]; b = MOON[1][t]; } else if (m < 42 && di * 18 + m < 38) { a = SK[Math.min(6, k + 1)]; b = SR[Math.min(6, k + 1)]; } else if (y < 140 && hash2(x, y, 3) > 0.9985) { a = PK('#c8c8f0'); b = PK('#f0b0b0'); }
      for (let l = 0; l < 3; l++) if (y > sky - 8 + l * 12 - noise(x, l * 90, 110 - l * 26, 12 + l) * 24) { a = HL[l][0]; b = HL[l][1]; }
      put(x, y, a, b);
    }

    // ---- moss and raked gravel outside, and the stone court
    const MO_A = tone(['#141c2c', '#1b2836', '#243642', '#30464e']), MO_B = tone(['#160e1c', '#1f1422', '#2c1a2a', '#3c2434']), GR_A = tone(['#3a3856', '#4a486a', '#5e5c80']), GR_B = tone(['#2e1c30', '#3e263c', '#54344a']);
    const S_A = tone(CH_ART.floor), S_B = tone(['#150f1c', '#1d1526', '#271c32', '#33243e', '#42304c', '#5c4462']), moss = tone(['#1c2a30', '#27393c', '#34494a']), mossB = tone(['#1c1018', '#2a1620', '#3c1e2a']);
    const cw = 58, chh = 34, at = (i, j) => [(i + 0.5 + (hash2(i, j, 21) - 0.5) * 0.8) * cw, (j + 0.5 + (hash2(i, j, 22) - 0.5) * 0.8) * chh];
    for (let y = sky + 30; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = x - cx, dy = (y - cy) / TILT, d = Math.hypot(dx, dy), n = noise(x, y * 1.6, 22, 5);
      if (d > R + 5) {
        const g = noise(x, y * 1.7, 120, 6) * 0.6 + noise(x, y * 1.7, 34, 7) * 0.4;
        if (g > 0.5 && d < R * 1.75) { const k = Math.floor((d + Math.sin(Math.atan2(dy, dx) * 5) * 8) / 2) % 4; put(x, y, GR_A[k === 0 ? 0 : k === 2 ? 2 : 1], GR_B[k === 0 ? 0 : k === 2 ? 2 : 1]); } else { const k = clamp(Math.floor(n * 3 + hash2(x, y, 8) * 1.2), 0, 3); put(x, y, MO_A[k], MO_B[k]); }
        continue;
      }
      if (d > R - 11) {
        // a kerb of long stones round the court
        const a = Math.atan2(dy, dx), seg = Math.floor(a * 26), gap = Math.abs((a * 26) % 1) < 0.06, e = d - (R - 11), k = gap || e < 1.5 ? 0 : e < 4 ? 5 : e > 12 ? 1 : 3 + (hash2(seg, 4) > 0.6 ? 1 : 0);
        put(x, y, S_A[k], S_B[k]); continue;
      }
      // a blossom as wide as a house, let into the middle in paler stone
      const fa = Math.atan2(dy, dx) + Math.PI / 2, pet = 62 * (0.72 + 0.28 * Math.cos(fa * 5)), inlay = d < pet - 2 || Math.abs(d - 78) < 2 ? 1 : 0, line = Math.abs(d - pet) < 1.6 || Math.abs(d - 13) < 1.2 ? 1 : 0;
      const gi = Math.floor(x / cw), gj = Math.floor(y / chh), wob = (noise(x, y, 9, 6) - 0.5) * 5;
      let d1 = 1e9, d2 = 1e9, id = 0, up = 0;
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const [px0, py0] = at(gi + a, gj + b), ex = x + wob - px0, ey = (y - py0) * 1.62, q = Math.hypot(ex, ey); if (q < d1) { d2 = d1; d1 = q; id = hash2(gi + a, gj + b, 4); up = ey + ex * 0.5; } else if (q < d2) d2 = q; }
      const e = d2 - d1, gap = e < 2.2, v = clamp(Math.floor(1.1 + id * 1.1 + n * 0.6 + (e < 5 ? (up < 0 ? 0.6 : -0.55) : 0) + inlay * 0.9 - line * 2 + (hash2(x, y, 7) - 0.5) * 0.22), 0, 5);
      if (gap) put(x, y, n > 0.5 ? moss[0] : S_A[0], n > 0.5 ? mossB[1] : S_B[0]); else put(x, y, S_A[v], S_B[v]);
      if (!gap && n > 0.7 && e < 4.5 && hash2(x >> 1, y, 9) > 0.55) put(x, y, moss[1], mossB[2]);
    }

    // ---- petals, blown into drifts. They're deepest outside the court
    const PA = tone(['#e8a3ba', '#c9759a', '#f3c2cf', '#99527c']), PB = tone(['#c82c48', '#8c1838', '#f05c6c', '#54102c']);
    for (let n = 0; n < w * gh / 9; n++) {
      // long drifts, all blown the same way, and one all along the inside of the kerb
      const x = 2 + Math.floor(hash2(n, 41) * (w - 5)), y = sky + 40 + Math.floor(hash2(n, 42) * (gh - 42)), u = x * 0.94 + y * 0.5, v = y * 1.7 - x * 0.42, d = noise(u, v * 2.2, 130, 11) * 0.62 + noise(u, v * 1.8, 30, 12) * 0.38;
      const out = Math.hypot(x - cx, (y - cy) / TILT) / R, more = out > 1.03 ? 0.1 : out > 0.9 ? 0.16 * smooth((out - 0.9) / 0.07) : -0.02;
      if (hash2(n, 43) > Math.pow(clamp((d + more - 0.5) * 3.4, 0, 1), 2) + 0.004) continue;
      const k = Math.floor(hash2(n, 44) * 3);
      put(x, y, PA[k], PB[k], true); put(x + 1, y, PA[k ? 1 : 3], PB[k ? 1 : 3], true); if (hash2(n, 45) > 0.6) put(x + (n % 2), y + 1, PA[3], PB[3], true);
    }

    // ---- trees round the far side, furthest first, and the old one in the middle
    const LF_A = tone(['#4a2858', '#7c3f78', '#b05c90', '#d884a8', '#f2aec2', '#ffd8dc', '#fff4ee']), LF_B = tone(['#24060e', '#480c1e', '#7c1430', '#ac2440', '#d84858', '#f47c78', '#ffc0ac']);
    const WD_A = tone(['#0c0814', '#1c1222', '#322030', '#4e3444', '#765264']), WD_B = tone(['#080408', '#140a10', '#24121a', '#3c1c26', '#5e3038']);
    const limb = (x0, y0, x1, y1, r0, r1, bend = 0) => {
      const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
      for (let j = 0; j <= n; j++) {
        const k = j / n, r = lerp(r0, r1, k), px = lerp(x0, x1, k) + Math.sin(k * Math.PI) * bend + Math.sin(j * 0.3) * r * 0.1, py = lerp(y0, y1, k);
        for (let i = -Math.ceil(r); i <= r; i++) { const e = i / r, v = clamp(Math.floor(2.2 - e * 1.9 + (hash2(Math.round(px + i) >> 1, j >> 2, 61) - 0.5) * 1.6), 0, 4); put(px + i, py, Math.abs(e) > 0.94 ? WD_A[0] : WD_A[v], Math.abs(e) > 0.94 ? WD_B[0] : WD_B[v]); }
      }
    };
    // a cloud of blossom: round clumps, each lit from above and to the left
    const cloud = (clumps, seed, far) => {
      let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0;
      for (const [x, y, r] of clumps) { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); }
      for (let y = Math.max(0, Math.floor(y0)); y <= y1; y++) for (let x = Math.max(0, Math.floor(x0)); x <= x1 && x < w; x++) {
        let best = -1, nx = 0, ny = 0;
        for (const [px, py, r] of clumps) { const ex = (x - px) / r, ey = (y - py) / (r * 0.8), q = 1 - Math.hypot(ex, ey); if (q > best) { best = q; nx = ex; ny = ey; } }
        const rag = (noise(x, y, 5, seed) - 0.5) * 0.3 + (hash2(x, y, seed) - 0.5) * 0.22;
        if (best + rag < 0.06) continue;
        const v = 3 - nx * 1.3 - ny * 2 + (noise(x, y, 4, seed + 1) - 0.5) * 2 + (hash2(x >> 1, y, seed + 2) - 0.5) * 1.1 - (best < 0.16 ? 0.8 : 0) - far;
        const k = clamp(Math.floor(v), 0, 6);
        put(x, y, LF_A[k], LF_B[k], true);
      }
    };
    const rnd = seeded(41), trees = [];
    for (const [y, r, far, k] of [[sky + 25, 11, 2.7, 60], [sky + 33, 15, 2, 46]]) {
      const C = [];
      for (let i = 0; i < k; i++) for (let j = 0; j < 3; j++) C.push([(i + rnd()) * w / k, y - rnd() * r * 0.9, r * (0.55 + rnd() * 0.5)]);
      cloud(C, 280 + r, far);
    }
    for (let i = 0; i < 17; i++) { const a = PIT_BACK + (i - 8) / 8 * 1.62 + (rnd() - 0.5) * 0.08; if (Math.abs(angDiff(a, PIT_BACK)) > 0.44) trees.push([a, R * (1.18 + rnd() * 0.34), 0.75 + rnd() * 0.5]); }
    trees.sort((a, b) => Math.sin(a[0]) * a[1] - Math.sin(b[0]) * b[1]);
    trees.forEach(([a, d, s], i) => {
      const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * TILT, t = 34 * s, lean = (rnd() - 0.5) * 16;
      for (let j = -5; j < 6; j++) for (let k = -14; k < 15; k++) if (Math.hypot(k / 14, j / 5) < 1 && hash2(k, j, i) > 0.3) put(x + k * s, y + j, MO_A[0], MO_B[0]);
      limb(x, y, x + lean, y - t, 4.4 * s, 2.6 * s, lean * 0.3); limb(x + lean, y - t, x + lean - 18 * s, y - t - 18 * s, 2.4 * s, 1); limb(x + lean, y - t, x + lean + 17 * s, y - t - 20 * s, 2.4 * s, 1);
      const C = [];
      for (let k = 0; k < 9; k++) C.push([x + lean + (rnd() - 0.5) * 62 * s, y - t - 20 * s - rnd() * 22 * s, (11 + rnd() * 8) * s]);
      cloud(C, 100 + i * 5, Math.sin(a) < -0.8 ? 0.8 : 0.4);
    });
    // the old tree: a trunk that leans and twists, and limbs held out as wide as half the court
    const tx = cx + 10, ty = cy - R * TILT - 15, arc = (u, up = 0) => [tx - 6 + u * 262, ty - 146 - up * (1 - u * u * 0.6) + u * u * 70];
    for (let j = -11; j < 12; j++) for (let k = -84; k < 85; k++) if (Math.hypot(k / 84, j / 11) < 0.7 + hash2(k, j, 3) * 0.3) put(tx + k, ty + j, MO_A[hash2(k, j, 5) > 0.6 ? 1 : 0], MO_B[0]);
    for (const [k, r] of [[-66, 5], [-42, 8], [44, 7], [70, 5], [14, 8], [-14, 7]]) limb(tx + k * 0.3, ty - 22, tx + k, ty + 4, r + 3, 1.4);
    const hang = (n, seed, dark) => {
      for (let k = 0; k < n; k++) {
        const u = (hash2(k, seed) - 0.5) * 2, [x, y] = arc(u * 1.02, -6), l = (18 + hash2(k, seed + 1) * 62) * (0.55 + Math.abs(u) * 0.75), thick = hash2(k, seed + 2) > 0.55;
        for (let j = 0; j < l; j++) {
          const q = j / l, X = x + Math.sin(j * 0.06 + k) * 2.4 + u * j * 0.1;
          if (hash2(k, j >> 1, seed) < 0.16 + q * 0.4) continue;
          const v = clamp(1 + Math.floor(hash2(k, j, seed + 3) * 4 + (1 - q) * 1.2 - dark), 0, 6);
          put(X, y + j, LF_A[v], LF_B[v], true); if (thick && q < 0.8) put(X + 1, y + j, LF_A[Math.max(0, v - 1)], LF_B[Math.max(0, v - 1)], true);
        }
      }
    };
    const tier = (n, up, size, seed, far) => { const C = []; for (let k = 0; k < n; k++) { const [x, y] = arc((k / (n - 1) * 2 - 1) * (0.94 + rnd() * 0.1), up); C.push([x + (rnd() - 0.5) * 22, y + (rnd() - 0.5) * 22, size * (0.7 + rnd() * 0.55)]); } cloud(C, seed, far); };
    tier(17, 44, 24, 301, 2); tier(19, 18, 25, 305, 1.5); hang(90, 401, 2);
    // trunk and limbs
    limb(tx, ty, tx - 20, ty - 52, 25, 17, -8); limb(tx - 20, ty - 48, tx + 2, ty - 96, 17.5, 12, 8);
    limb(tx - 16, ty - 58, tx - 108, ty - 112, 11, 4.4, -12); limb(tx - 74, ty - 98, tx - 196, ty - 104, 5.6, 2, -6); limb(tx - 100, ty - 108, tx - 136, ty - 144, 4, 1.6);
    limb(tx + 2, ty - 80, tx + 104, ty - 122, 10, 4.2, 10); limb(tx + 70, ty - 108, tx + 190, ty - 106, 5.4, 2, 6); limb(tx + 92, ty - 116, tx + 128, ty - 150, 4, 1.6);
    limb(tx + 2, ty - 92, tx - 34, ty - 154, 8.4, 3); limb(tx + 4, ty - 92, tx + 44, ty - 160, 7.6, 3);
    for (let k = 0; k < 9; k++) { const u = (k / 8 * 2 - 1) * 0.8, [x, y] = arc(u, 4); limb(tx + u * 120, ty - 116 + Math.abs(u) * 8, x, y, 2.4, 1); }
    // a straw rope round it, with folded paper hanging from it
    for (let k = -23; k < 22; k++) { const q = (k + 23) / 44, x = tx - 12 + k, y = ty - 34 + Math.round(Math.sin(q * Math.PI) * 5); for (let j = 0; j < 4; j++) { const c = (k + j * 2) % 5 === 0 || j === 3; put(x, y + j, PK(c ? '#8c7448' : j ? '#c8b07c' : '#f0e0b0'), PK(c ? '#6c4430' : j ? '#a87c60' : '#dcb098')); } if (modp(k, 11) === 4) for (let j = 4; j < 15; j++) { const o = (j >> 2) % 2 * 2; for (let i = 0; i < 3; i++) put(x + o + i, y + j, PK(i === 2 ? '#b8b4d0' : '#fff8f4'), PK(i === 2 ? '#a87c90' : '#ffd8d0')); } }
    tier(20, 30, 21, 311, 0.7); tier(17, 4, 20, 315, 0.1); tier(12, -16, 15, 319, -0.2);
    hang(110, 431, 0);
  },
};

// A stone lantern. Its flame is drawn live inside it.
function chLantern(A) {
  const st = {}, S = ramp('#6c6484', 0.4, 0.6), D = ramp('#4a4464', 0.4), snow = ramp('#c88ca8', 0.4);
  prBegin(-14, -46, 14, 6);
  prPart(); prPoly([{ x: -8, y: 2 }, { x: 8, y: 2 }, { x: 5, y: -3 }, { x: -5, y: -3 }], D, 0.6);
  prPart(); prCap({ x: 0, y: -3 }, { x: 0, y: -14 }, 2.6, 2.4, S);
  prPart(); prPoly([{ x: -7, y: -14 }, { x: 7, y: -14 }, { x: 6, y: -17 }, { x: -6, y: -17 }], S, 0.8);
  for (const x of [-5, 5]) { prPart(); prCap({ x, y: -17 }, { x, y: -27 }, 1.1, 1.1, S); }
  prPart(); prPoly([{ x: -11, y: -27 }, { x: 11, y: -27 }, { x: 4, y: -34 }, { x: -4, y: -34 }], S, 0.9);
  prPart(); prEll({ x: 0, y: -35 }, 2, 2.4, D);
  prPart(); prEll({ x: -4, y: -31 }, 4, 1.2, snow);
  return sprKeep(st, true, null, A.rim);
}

'use strict';
// What the road's goals (world/goals.js) look like, all in whole art pixels.

// ---------------------------------------------------------------- pictures in the world

// An icon (ui/icons.js) as a picture on the world's own pixels, with a dark line round it.
function iconPic(id) {
  return pixPic('icon' + id, 18, 18, dot => {
    const rows = ICONS[id], at = (x, y) => (rows[y] && rows[y][x] && rows[y][x] !== '.' ? rows[y][x] : null), line = packRGB(3, 4, 15);
    for (let y = -1; y <= 16; y++) for (let x = -1; x <= 16; x++) {
      const ch = at(x, y);
      if (ch) dot(x + 1, y + 1, packRGB(...hexRGB(ICON_PAL[ch])));
      else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) dot(x + 1, y + 1, line);
    }
  });
}

// The sign over a door: what is through it, on a small hanging plate.
function drawSign(ctx, d) {
  const X = Math.round(scrX(d.x, d.y) * ART_S), Y = Math.round(scrY(d.x, d.y, 168) * ART_S), c = roadNow().glow;
  const plate = pixPic('sign' + c, 28, 32, (dot, w, h) => {
    const line = packRGB(4, 4, 14), [hot, mid, deep] = fxTones(c), face = packRGB(16, 18, 44), low = packRGB(10, 11, 30);
    for (let y = 4; y < h; y++) for (let x = 0; x < w; x++) {
      // a plate that comes to a point
      const e = Math.min(x, w - 1 - x, y - 4, (h - 1 - y) * 1.1 - Math.abs(x - 13.5) * 0.45 + 5);
      if (e < 0) continue;
      dot(x, y, e < 1 ? line : e < 2 ? (y < 12 ? hot : mid) : e < 3 ? deep : y < 18 ? face : low);
    }
    for (const x of [5, 22]) for (let y = 0; y < 5; y++) dot(x + (y & 1), y, y & 1 ? mid : line);
  });
  drawPics(ctx, [[plate, X - 14, Y - 16], [iconPic(GOALS[d.def.goal].icon), X - 9, Y - 10]]);
}

// ---------------------------------------------------------------- gatestones

// Black stone, broken like glass, with the gate's light in its heart. stage: how broken it is (4 is
// what is left of it). heat: 0 to 3, as it is about to let something through.
const gatestones = new Map();
function gatestoneArt(glow, stage, heat, white, n = 0) {
  const key = [glow, stage, heat, white, n].join();
  let st = gatestones.get(key);
  if (st) return st;
  st = {};
  const seed = 11 + n * 7, flip = n % 2 ? -1 : 1, lit = ['#3c3458', '#332c4c', '#443a62'][n % 3], face = { l: ramp(lit, 0.2), r: ramp('#171226', 0.14) }, [hot, mid, deep] = fxTones(glow), shine = PK('#a89cd0'), dark = PK('#0a0714');
  prBegin(-40, -86, 40, 16);
  // a blade of stone: x, half its width, its height, how far it leans, how far forward its foot is
  const blade = (x, w, h, lean, y = 0) => {
    const P = (a, b) => ({ x: flip * (x + a), y: y - b }), top = P(lean, h), sl = P(-w * 0.86 + lean * 0.5, h * 0.62), sr = P(w * 0.8 + lean * 0.5, h * 0.7), sm = P(w * 0.14 + lean * 0.55, h * 0.6), bl = P(-w, 0), br = P(w, 1), bm = P(w * 0.1, -w * 0.36);
    prPart(); prPoly([top, sl, bl, bm, sm], flip > 0 ? face.l : face.r, 0.25);
    prPart(); prPoly([top, sm, bm, br, sr], flip > 0 ? face.r : face.l, 0.25);
    prLine(top, flip > 0 ? sl : sr, shine); prLine(top, sm, PK('#6c6290')); prLine(sm, bm, PK('#2c2544'));
    // chips
    for (let i = 0; i < h / 7; i++) { const q = hash2(i, seed, x + 50), v = hash2(i, seed + 3, x + 50); prLine(P((q - 0.5) * w * 1.1 + lean * v * 0.5, h * v * 0.75 + 2), P((q - 0.5) * w * 1.1 + lean * v * 0.5 + 3, h * v * 0.75 + 4), q > 0.5 ? dark : PK('#544a78'), true); }
  };
  if (stage === 4) { blade(-11, 8, 13, -3, -2); blade(10, 9, 10, 3, -1); blade(0, 10, 17, 2, 3); } else {
    blade(-17, 8, 33, -9, -4); blade(18, 8, 40, 10, -4);
    blade(0, 14, 74 - (stage === 3 ? 9 : 0), 2, 3);
    blade(-10, 6, 18, -6, 7); blade(13, 6, 14, 6, 7);
    // the wound down its middle, and cracks running out from it
    prPart();
    const wide = 1.7 + heat * 0.7 + stage * 0.3;
    for (let k = 0; k < 46; k++) {
      const y = -14 - k, u = k / 46, x = flip * (2 + Math.sin(k * 0.55 + seed) * 1.6 + u * 1.5), w = Math.round(wide * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.08)) * 1.3);
      for (let i = -w - 1; i <= w + 1; i++) prDot({ x: Math.round(x) + i, y }, Math.abs(i) > w ? deep : Math.abs(i) === w && w ? mid : heat > 1 || k % 5 ? hot : mid);
    }
    for (let c = 0; c < stage * 3 + 1; c++) {
      let x = flip * 2, y = -20 - hash2(c, seed, 1) * 40, dx = (c % 2 ? 1 : -1) * flip;
      for (let i = 0, m = 5 + hash2(c, seed, 2) * 8; i < m; i++) { x += dx; y += Math.round((hash2(c, i, seed) - 0.5) * 2.6); prDot({ x: Math.round(x), y: Math.round(y) }, i < 3 ? hot : i < m - 2 ? mid : deep); }
    }
  }
  // splinters round its foot
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * TAU + seed, d = 22 + hash2(i, seed, 5) * 12, x = Math.round(Math.cos(a) * d), y = Math.round(Math.sin(a) * d * 0.5) + 2, h = 3 + Math.floor(hash2(i, seed, 6) * 4), lean = Math.cos(a) * 3;
    prPart(); prPoly([{ x: x + lean, y: y - h }, { x: x - 3, y }, { x: x + 3, y: y + 1 }], i % 2 ? face.l : face.r, 0.3);
    prLine({ x: x + lean, y: y - h }, { x: x - 2, y }, PK('#6c6290'));
  }
  sprKeep(st, true, white ? { color: '#ffffff', a: 0.65 } : null, glow);
  gatestones.set(key, st);
  return st;
}

// ---------------------------------------------------------------- the marked

// A brand burning over its head, and, while it has one, shards of its ward turning round it.
const BRAND = ['#...........#', '##....#....##', '###..###..###', '.###.###.###.', '..#########..', '..##.###.##..', '..#...#...#..', '..##.###.##..', '...#######...', '....#.#.#....', '......#......'];
function drawMark(ctx, e) {
  const st = e.rig.spr, top = st && st.h ? -st.oy : 60, X = Math.round(scrX(e.x, e.y) * ART_S), Y = Math.round(scrY(e.x, e.y, e.z) * ART_S), t = Math.floor(G.time * 10), [hot, mid, deep] = fxTones(e.mark), line = packRGB(6, 4, 14);
  const L = PixLayer.begin(ctx), bob = [0, 0, -1, -1, -1, 0][t % 6], y0 = Y - top - 19 + bob;
  for (const pass of [0, 1]) BRAND.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '#') return; const x = X + i - 6; if (!pass) { L.row(x - 1, y0 + j, 3, line); L.dot(x, y0 + j - 1, line); L.dot(x, y0 + j + 1, line); } else L.dot(x, y0 + j, j < 4 ? hot : j < 9 ? mid : deep); }));
  for (let i = 0; i < 3; i++) { const q = (t + i * 5) % 12; if (q < 8) L.dot(X + [-6, 6, 0][i], y0 - 1 - (q >> 1), q < 3 ? hot : mid); }
  if (e.marked.ward) {
    const R = e.r * 1.5 * ART_S + 8, mid2 = Y - Math.round(top * 0.45);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU + t * 0.09, x = X + Math.round(Math.cos(a) * R), y = mid2 + Math.round(Math.sin(a) * R * 0.45), near = Math.sin(a) > -0.2, h = near ? 7 : 5;
      for (let j = -h; j <= h; j++) { const w = Math.round((1 - Math.abs(j) / h) * 2.4); L.row(x - w - 1, y + j, w * 2 + 3, line); }
      for (let j = -h + 1; j < h; j++) { const w = Math.round((1 - Math.abs(j) / h) * 2.4); L.row(x - w, y + j, w * 2 + 1, near ? mid : deep); if (near && w > 0) L.row(x - w, y + j, w, hot); }
    }
  }
  L.end();
}

// ---------------------------------------------------------------- seals

// A circle cut into the floor. state: 0 waiting, 1 the one to stand in, 2 done. on: he is in it
function drawSeal(ctx, s, r, state, on, glow) {
  const X = Math.round(scrX(s.x, s.y) * ART_S), Y = Math.round(scrY(s.x, s.y) * ART_S), R = Math.round(r * ART_S), H = Math.round(R * TILT);
  const pic = pixPic(`seal${R},${state},${glow}`, R * 2 + 3, H * 2 + 3, (dot, w, h) => {
    const [hot, mid, deep] = fxTones(glow), cut = packRGB(10, 8, 22, 190), lip = packRGB(190, 180, 210, 70);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = x - R - 1, dy = (y - H - 1) / TILT, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      if (d > R + 0.5) continue;
      const tick = d > R * 0.74 && d < R * 0.84 && Math.abs(modp(a / TAU * 24, 1) - 0.5) > 0.42;
      // three long strokes crossing in the middle, and a small ring where they meet
      let stroke = false;
      for (let k = 0; k < 3; k++) { const q = k * TAU / 3 + Math.PI / 6, px = Math.cos(q) * R * 0.34, py = Math.sin(q) * R * 0.34, u = (dx - px) * -Math.sin(q) + (dy - py) * Math.cos(q), v = (dx - px) * Math.cos(q) + (dy - py) * Math.sin(q); if (Math.abs(v) < 1.05 && Math.abs(u) < R * 0.59) stroke = true; }
      const ring = Math.abs(d - R + 1) < 1.2 || Math.abs(d - R * 0.86) < 0.9 || Math.abs(d - R * 0.72) < 0.9 || Math.abs(d - R * 0.16) < 0.9;
      if (ring || tick || stroke) dot(x, y, state === 0 ? cut : state === 1 ? (Math.abs(d - R + 1) < 1.2 ? hot : mid) : stroke ? hot : mid);
      else if (state === 0) { if (Math.abs(d - R - 0.2) < 0.5) dot(x, y, lip); } else if (d < R * 0.72 && bayer(x, y) < (state === 2 ? 0.3 : 0.12)) dot(x, y, deep);
      else if (d > R * 0.86) dot(x, y, packRGB(8, 8, 26, 150));
    }
  });
  drawPics(ctx, [[pic, X - R - 1, Y - H - 1]]);
  if (state !== 1) return;
  // the band round its edge fills as he stands in it, from the top
  const L = PixLayer.begin(ctx), [hot, mid] = fxTones(glow), t = Math.floor(G.time * 12), white = packRGB(255, 255, 255);
  for (let y = -H; y <= H; y++) for (let x = -R; x <= R; x++) {
    const d = Math.hypot(x, y / TILT);
    if (d > R - 2.2 || d < R * 0.88) continue;
    const a = modp(Math.atan2(y / TILT, x) / TAU + 0.25, 1);
    if (a < s.k) L.dot(X + x, Y + y, s.k - a < 0.012 ? white : modp(a * 40 - t * 0.12, 1) < 0.5 ? hot : mid);
  }
  // small lights run round it until he comes, then rise out of it
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU + (on ? 0 : t * 0.05), up = on ? (t + i * 7) % 14 : 0;
    const x = X + Math.round(Math.cos(a) * R * (on ? 0.94 : 1)), y = Y + Math.round(Math.sin(a) * R * TILT * (on ? 0.94 : 1)) - up;
    L.dot(x, y, up > 9 ? mid : white); if (up < 6) { L.dot(x - 1, y, hot); L.dot(x + 1, y, hot); L.dot(x, y - 1, hot); }
  }
  L.end();
}

// ---------------------------------------------------------------- the burning road

// Everything the fire has passed over: black, and still glowing in places.
function drawTideFloor(ctx, room, y, cols, k) {
  const L = PixLayer.begin(ctx), C = cols.map(h => packRGB(...hexRGB(h))), char = packRGB(20, 10, 18), ash = packRGB(34, 20, 28), W = Math.round(room.W * ART_S), Y0 = Math.round(scrY(0, y) * ART_S), Y1 = Math.round(scrY(0, room.H) * ART_S), slow = Math.floor(G.time * 6);
  const from = Math.max(Y0, L.oy), to = Math.min(Y1, L.oy + L.vh);
  for (let Y = from; Y < to; Y++) {
    const d = Y - Y0;
    if (d > 7) { L.row(0, Y, W, char); continue; }
    // its edge is broken, and changes as it burns
    for (let x = 0; x < W; x += 3) if (d >= Math.floor(hash2(x, slow >> 1, 3) * 8)) L.row(x, Y, Math.min(3, W - x), d < 5 ? C[2] : C[3]);
  }
  for (let cy = Math.floor(from / 5); cy * 5 < to; cy++) for (let cx = 0; cx * 9 < W; cx++) {
    const q = hash2(cx, cy, 31), Y = cy * 5 + Math.floor(hash2(cx, cy, 32) * 4), x = cx * 9 + Math.floor(hash2(cx, cy, 33) * 6), n = 2 + Math.floor(q * 5);
    if (Y < from + 3 || Y >= to || x + n > W) continue;
    if (q > 0.62) { const hot = Math.sin(slow * 0.5 + q * 60) - (Y - Y0) / 190 + (k - 1) * 3; if (hot > -0.5) L.row(x, Y, n, hot > 0.5 ? C[1] : hot > 0 ? C[2] : C[3]); } else if (q < 0.2) L.row(x, Y, n, ash);
  }
  L.end();
}

// The wall of fire itself: four ranks of flames, the nearest in front. They all start as tongues from
// one bed of fire, and the tall ones come and go.
function drawTide(ctx, room, y, cols, k) {
  const L = PixLayer.begin(ctx), C = cols.map(h => packRGB(...hexRGB(h))), W = Math.round(room.W * ART_S), Y0 = Math.round(scrY(0, y) * ART_S), t = Math.floor(G.time * 12);
  if (Y0 - 70 > L.oy + L.vh) { L.end(); return; }
  for (let rank = 0; rank < 4; rank++) {
    const base = Y0 + rank * 8, step = 11;
    for (let i = -1; i * step < W + step; i++) {
      const x0 = i * step + (rank % 2) * 5 + Math.round(hash2(i, rank, 4) * 5), big = Math.sin(i * 0.7 + rank * 1.9 + t * 0.21) * 0.5 + 0.5;
      const h = Math.round((15 + big * 24 + hash2(t >> 1, i, rank) * 9) * [1, 0.86, 0.66, 0.46][rank] * k), w0 = 5.5 + big * 2.5;
      for (let j = -2; j < h; j++) {
        const u = Math.max(0, j) / h, sway = Math.round(Math.sin(t * 0.8 + u * 3.4 + i * 1.7 + rank) * 3 * u), w = w0 * Math.pow(1 - u, 0.85) * (u < 0.1 ? 0.86 : 1);
        // dark outside, pale at its heart, and each colour stops lower down than the last
        for (const [c, f, top] of [[3, 1, 1], [2, 0.8, 0.94], [1, 0.52, 0.74], [0, 0.24, 0.46]]) {
          if (u > top) continue;
          const q = Math.round(w * f * (c === 3 ? 1.1 : 1)), a = Math.max(0, x0 + sway - q), b = Math.min(W, x0 + sway + q + 1);
          if (b > a) L.row(a, base - j, b - a, C[c]);
        }
      }
    }
  }
  // sparks thrown ahead of it
  for (let i = 0; i < 34; i++) {
    const q = ((t + i * 5) % 22) / 22, x = Math.round(hash2(i, 8, Math.floor((t + i * 5) / 22)) * W + Math.sin(t * 0.3 + i) * 3), yy = Y0 - 12 - Math.round(q * (38 + hash2(i, 9) * 40));
    if (x > 0 && x < W && k > 0.5) L.row(x, yy, q < 0.4 && i % 3 === 0 ? 2 : 1, q < 0.35 ? C[0] : q < 0.7 ? C[1] : C[2]);
  }
  L.end();
}

// ---------------------------------------------------------------- iron floors

// A row of spikes, as far out of the floor as their plate says.
function drawSpikeRow(ctx, plate, y) {
  const len = 19, pic = pixPic('spike', 9, len, (dot, w, h) => {
    const line = packRGB(10, 8, 16), tone = ['#3c3846', '#6c6876', '#a4a2ae', '#e4e2ea'].map(q => packRGB(...hexRGB(q))), rust = packRGB(122, 70, 48);
    for (let j = 0; j < h; j++) {
      // bright at the point, and dark and rusty by the floor
      const q = Math.min(3, Math.floor((j + 2) / 5)), low = j > 15 ? 2 : j > 12 ? 1 : 0;
      for (let i = -q - 1; i <= q + 1; i++) dot(4 + i, j, Math.abs(i) > q ? line : hash2(i, j >> 1, 4) > 0.85 && j > 11 ? rust : tone[Math.max(0, (j < 4 || i < 0 ? 3 : i === 0 ? 2 : i === q ? 0 : 1) - low)]);
    }
    dot(4, 0, line);
  });
  const up = Math.round(len * plate.up), M = ctx.getTransform(), k = M.a / ART_S, Y = Math.round(scrY(0, y) * ART_S);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1;
  const n = Math.max(1, Math.floor(plate.w / 38)), row = Math.floor((y - plate.y) / 34), odd = row % 2;
  for (let i = 0; i < n - odd; i++) {
    const x = plate.x + (i + 0.5 + odd / 2) * plate.w / n, X = Math.round(x * ART_S) - 4, short = Math.min(up, len - Math.floor(hash2(i, row, 6) * 4));
    if (short > 0) ctx.drawImage(pic, 0, 0, 9, short, M.e + X * k, M.f + (Y - short) * k, 9 * k, short * k);
  }
  ctx.restore();
}

// The floor the spikes come out of: an iron plate with a slot for each, set in the stone. This is
// painted into the room. (gx, gy): a point on the plate, in ground units. Returns a colour.
const PLATE = ['#17141c', '#2c2832', '#46404a', '#6a626c', '#8e868c'].map(h => packRGB(...hexRGB(h)));
function plateAt(q, gx, gy, px, py) {
  const [x, y, w, h] = q, n = Math.max(1, Math.floor(w / 38)), step = w / n, odd = Math.floor((gy - y) / 34) % 2, edge = Math.min(gx - x, x + w - gx, gy - y, y + h - gy);
  if (edge < 4) return PLATE[gy - y < 4 || gx - x < 4 ? 0 : 4];
  if (edge < 13) return PLATE[(Math.floor((gx + gy) / 26) % 3 === 0 ? 1 : 3) + (edge > 10 ? -1 : 0)];
  const cx = modp(gx - x - odd * step / 2, step) - step / 2, cy = modp(gy - y, 34) - 17, off = odd && (gx - x < step / 2 || x + w - gx < step / 2), d = off ? 99 : Math.hypot(cx, cy);
  if (d < 6.5) return PLATE[0];
  if (d < 10) return PLATE[cy > 0 ? 4 : 1];
  if (hash2(px >> 1, py >> 1, 17) > 0.91) return packRGB(88, 52, 40);
  return PLATE[2 + (hash2(px >> 2, py >> 1, 18) > 0.72 ? 1 : 0) - (Math.abs(cx) > step / 2 - 2 ? 1 : 0)];
}

// ---------------------------------------------------------------- a quiet fire

// A ring of stones with logs burning in it. Its flames are drawn live (drawCampFlames).
function campSprite(A) {
  const st = {}, log = ramp('#5c3c28', 0.35), end = ramp('#b48a5c', 0.3), rock = [ramp(A.wall[3]), ramp(A.wall[4])];
  prBegin(-30, -24, 30, 16);
  const stones = Array.from({ length: 12 }, (_, i) => ({ a: i / 12 * TAU, n: i })).sort((p, q) => Math.sin(p.a) - Math.sin(q.a));
  const put = q => { prPart(); prEll({ x: Math.cos(q.a) * 21, y: Math.sin(q.a) * 11 }, 4.6 + hash2(q.n, 1) * 1.4, 3.4 + hash2(q.n, 2), rock[q.n % 2]); };
  for (const q of stones) if (Math.sin(q.a) < -0.1) put(q);
  prPart(); prEll({ x: 0, y: 0 }, 15, 8, solid('#2a1418'), 0); prPart(); prEll({ x: 0, y: 0 }, 10, 5, solid(A.flame[0]), 0);
  for (const [ax, ay, bx, by] of [[-15, 1, 9, -9], [15, 0, -8, -10], [-11, 6, 12, 2]]) { prPart(); prCap({ x: ax, y: ay }, { x: bx, y: by }, 3, 2.6, log); prPart(); prEll({ x: ax, y: ay }, 2.4, 2.4, end); }
  for (const q of stones) if (Math.sin(q.a) >= -0.1) put(q);
  return sprKeep(st, true, null, A.rim);
}
function drawCampFlames(g, t, cols) {
  for (const [dx, dy, z, n] of [[-11, -6, 8, 1], [12, -6, 8, 2], [0, 0, 12, 3], [-5, 6, 5, 4], [7, 6, 5, 5]]) pixFlame(g, t.x + dx, t.y + dy, t.z + z, 1 + (n === 3 ? 0.9 : 0.15), cols, n * 2.3 + t.x, true);
}

// ---------------------------------------------------------------- gifts

const GIFT_LIGHT = { spring: '#ff9a8a', flask: '#8affb8', pact: '#ff4a5a' };

// Each is on a worn stone stand. It floats, and fades once he has chosen.
const giftStands = {};
function drawGift(ctx, q) {
  const A = G.room.art, sx = scrX(q.x, q.y), sy = scrY(q.x, q.y), li = q.lit && q.lit.light, kept = giftStands[G.gate] = giftStands[G.gate] || stubSprite(packRamp(A.wall), A, 5, 30, 18, 14);
  sprDraw(ctx, kept, sx - 15 / ART_S, sy + 9 / ART_S, { shade: li ? li.shade * 0.7 : 0, rimL: li ? li.L : 0, rimR: li ? li.R : 0 });
  if (q.left <= 0.02) return;
  const t = Math.floor(G.time * 8), bob = [0, -1, -2, -2, -1, 0][(t + q.id.length) % 6], X = Math.round(sx * ART_S), Y = Math.round(sy * ART_S) - 50 + bob, c = GIFT_LIGHT[q.id];
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, sx, (Y + 9) / ART_S, 62, c, 0.4 * q.left); ctx.restore();
  if (q.left > 0.5 || t % 2) drawPics(ctx, [[iconPic(GIFTS[q.id].icon), X - 9, Y]]);
  const L = PixLayer.begin(ctx), [hot, mid] = fxTones(c);
  for (let i = 0; i < 5; i++) { const u = (t + i * 4) % 20; if (u < 18 * q.left) L.dot(X + Math.round(Math.sin(i * 2.4 + u * 0.2) * 11), Y + 22 - u, u < 9 ? hot : mid); }
  if (q.hold > 0) holdRing(L, X, Y + 9, q.hold / REFORM.hold);
  L.end();
}

// ---------------------------------------------------------------- icons

Object.assign(ICONS, {
  // two blades crossed
  gFight: [
    'ww............ww', 'wcw..........wcw', '.wcw........wcw.', '..wcw......wcw..', '...wcw....wcw...', '....wcw..wcw....', '.....wcwwcw.....', '......wccw......',
    '......wccw......', '.y...wcwwcw...y.', '..y.wcw..wcw.y..', '...ycw....wcy...', '...yy......yy...', '..YY.y....y.YY..', '.YY...y..y...YY.', 'YY............YY',
  ],
  // a splinter of the gate
  gStones: [
    '.......w........', '......wcs.......', '......wcS.......', '.....wscSn......', '.....wsbSn......', '.....wcbSn...w..', '.s...wsbSn..wS..', '.sS..wsbbn..wSn.',
    'wsS.wsscbSn.wSn.', 'wsSnwsbcSSn.wSn.', 'wsSnwssbSSnwsSn.', 'wsSnwssbSSnwsSn.', '.sSnwssSSSnwsSn.', '.nSnnsSSSnnnSn..', '..nn.nnnnn..nn..', '................',
  ],
  // a beast's skull, branded
  gHunt: [
    '.s............s.', '.ws..........sw.', '.wss........ssw.', '..wss.ssss.ssS..', '..swwwwwwwwssS..', '..swwwwwwwwwsS..', '..swrRwwwwRrsS..', '..swRRwwwwRRsS..',
    '...swwwssswwsS..', '....swwsSwwsS...', '....swwwwwssS...', '.....swkwksS....', '.....wswswsS....', '.....w.w.w.S....', '......rrrr......', '.......rr.......',
  ],
  // a seal, partly lit
  gHold: [
    '.....wwwcc......', '...wwc...bbb....', '..wc.......bb...', '.wc....c....bb..', '.w....ccc....b..', 'wc....c.c....bb.', 'w....cc.cc....b.', 'w....c...c....d.',
    'w...cc...cc...d.', 'wc..ccccccc..dd.', '.w...........d..', '.wc.........dd..', '..wc.......dd...', '...wwc...ddd....', '.....wwcdd......', '................',
  ],
  // fire, and somebody running from it
  gChase: [
    '................', '...........ww...', '.r.........ww...', '.rr....c..ww....', '.ryr....cwwww...', 'rryr......ww.w..', 'ryyrr.....ww....', 'rywyr....wwww...',
    'rywyyr..ww..ww..', 'rywwyr.ww....w..', 'rywwyyr......ww.', 'ryywwyr.........', 'RryywyrR........', 'RrryyyrR.ssssss.', '.RRrrrR.........', '................',
  ],
  // spikes
  gTraps: [
    '................', '...w....w....w..', '...w....w....w..', '..ws...ws...ws..', '..wsS..wsS..wsS.', '..wsS..wsS..wsS.', '..wsS..wsS..wsS.', '.wssS.wssS.wssS.',
    '.wssSnwssSnwssSn', '.wssSnwssSnwssSn', '.wssSnwssSnwssSn', 'nnnnnnnnnnnnnnnn', 'nSSSSSSSSSSSSSSn', 'nSrSSrSSrSSrSSSn', 'nnnnnnnnnnnnnnnn', '................',
  ],
  // the way down: a portal in a ring of stone (dungeon floors)
  gPortal: [
    '.....nSSSSn.....', '...nSsddddsSn...', '..nsddbbbbddsn..', '.nsdbbccccbbdsn.', '.Sdbccwwwwccbdn.', 'nsdbcw....wcbdsn', 'Sdbcw......wcbdS', 'Sdbcw......wcbdS',
    'Sdbcw......wcbdS', 'Sdbcw......wcbdS', 'nsdbcw....wcbdsn', '.Sdbccwwwwccbdn.', '.nsdbbccccbbdsn.', '..nsddbbbbddsn..', '...nSsddddsSn...', '.....nSSSSn.....',
  ],
  // a small fire
  gRest: [
    '................', '.......r........', '.......rr.......', '......ryr.......', '......ryrr......', '.....ryyyr......', '.....rywyrr.....', '....ryywwyr.....',
    '....ryywwyr.....', '....RryyyyrR....', '.....RryyrR.....', '..YY..RRRR..YY..', '...YyYY..YYyY...', '.....YyYYyY.....', '...YYyY..YyYY...', '..YY........YY..',
  ],
  // a hand's worth of blood
  gPact: [
    '.......r........', '.......rr.......', '......rrr.......', '......rwrr......', '.....rrwrr......', '.....rwrrrr.....', '....rrwrrrR.....', '....rwrrrrRR....',
    '...rrwrrrrRR....', '...rwrrrrrRR....', '...rwrrrrRRR....', '...rrrrrrRRR....', '....rrrrRRR.....', '.....RRRRR......', '................', '................',
  ],
  mend: [
    '................', '...rrr....rrr...', '..rrrrr..rrrrR..', '.rrwwrrrrrrrrRR.', '.rwwrrrrrrrrrRR.', '.rwrrrrrrrrrrRR.', '.rrrrrrrrrrrrRR.', '.rrrrrrrrrrrrRR.',
    '..rrrrrrrrrrRR..', '...rrrrrrrrRR...', '....rrrrrrRR....', '.....rrrrRR.....', '......rrRR......', '.......RR.......', '................', '................',
  ],
});

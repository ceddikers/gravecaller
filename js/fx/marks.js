'use strict';
// What the world is marked with, in whole art pixels: attack warnings, shadows on the floor, burning
// ground, pools, portals, souls, shafts of light and the motes in the air. All drawn on PixLayer.

// ---------------------------------------------------------------- warnings

// A shape as rows of pixels: rows[i] is the spans [a, b, a, b, ...] of row y0 + i.
function spanRows(pts) {
  const R = { y0: 0, rows: [] };
  polySpans(pts, (y, a, b) => {
    if (!R.rows.length) R.y0 = y;
    while (R.rows.length <= y - R.y0) R.rows.push([]);
    R.rows[y - R.y0].push(a, b);
  });
  return R;
}
function spansAnd(p, q) {
  const out = [];
  for (let i = 0, j = 0; i < p.length && j < q.length;) {
    const a = Math.max(p[i], q[j]), b = Math.min(p[i + 1], q[j + 1]);
    if (a < b) out.push(a, b);
    if (p[i + 1] < q[j + 1]) i += 2; else j += 2;
  }
  return out;
}
// The same shape without its outermost pixels, so what is left over is an outline.
function spansIn(R) {
  const none = [];
  return {
    y0: R.y0,
    rows: R.rows.map((r, i) => {
      const s = [];
      for (let j = 0; j < r.length; j += 2) if (r[j + 1] - r[j] > 2) s.push(r[j] + 1, r[j + 1] - 1);
      return s.length ? spansAnd(s, spansAnd(R.rows[i - 1] || none, R.rows[i + 1] || none)) : none;
    }),
  };
}

// A hit shape (space/ground.js) on the floor, in art pixels. size: how far it reaches (its full
// reach if left out).
function shapePts(s, size) {
  const at = (x, y) => [scrX(s.x + x, s.y + y) * ART_S, scrY(s.x + x, s.y + y) * ART_S], pts = [];
  if (s.k === 'lane') {
    const c = Math.cos(s.ang), n = Math.sin(s.ang), w = s.w / 2, l = size === undefined ? s.len : size;
    return [at(n * w, -c * w), at(l * c + n * w, l * n - c * w), at(l * c - n * w, l * n + c * w), at(-n * w, c * w)];
  }
  if (s.k === 'band') {
    // out along one edge and back along the other
    const r1 = size === undefined ? s.r : lerp(s.r0, s.r, size / s.r), N = Math.ceil(clamp(s.r * ART_S * s.span / TAU * 1.5, 12, 160)), a0 = s.ang - s.span / 2;
    for (let i = 0; i <= N; i++) { const a = a0 + s.span * i / N; pts.push(at(Math.cos(a) * r1, Math.sin(a) * r1)); }
    for (let i = N; i >= 0; i--) { const a = a0 + s.span * i / N; pts.push(at(Math.cos(a) * s.r0, Math.sin(a) * s.r0)); }
    return pts;
  }
  const r = size === undefined ? s.r : size, cone = s.k === 'cone', a0 = cone ? s.ang - s.span / 2 : 0, span = cone ? s.span : TAU;
  const N = Math.ceil(clamp(r * ART_S * span / TAU * 1.5, 12, 160));
  if (cone) pts.push(at(0, 0));
  for (let i = 0; i <= (cone ? N : N - 1); i++) { const a = a0 + span * i / N; pts.push(at(Math.cos(a) * r, Math.sin(a) * r)); }
  return pts;
}

// A dashed outline one pixel wide.
function markDashes(L, pts, col, dash) {
  let at = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    at = L.line(Math.floor(a[0]), Math.floor(a[1]), Math.floor(b[0]), Math.floor(b[1]), col, dash, at);
  }
}

// An attack warning. Every pixel inside the hit shape is marked and none outside it is. The darker,
// hatched part grows with the wind-up (k), and its front edge is bright. The hatching belongs to the
// floor, so it stays still as the camera moves.
// WARNING COLOURS (Options, GAME): the second pair turns the reds to amber, which stays bright for every kind of colour
// sight, and cross-hatches the blue ones, so a counter never depends on colour alone.
function warnColour(c) {
  if (!G.settings || G.settings.warnColours !== 'second') return c;
  const [r, g, b] = c;
  if (r > 150 && r > g + 60 && r > b + 40) return [255, 178 + Math.round((g / r) * 40), 24];
  if (b > 170 && b > r + 50) return [96, 196, 255];
  return c;
}
const warnBlue = c => !!(G.settings && G.settings.warnColours === 'second' && c[2] > 170 && c[2] > c[0] + 50);
function drawWarning(ctx, s, k, color, style) {
  const raw = color.split(',').map(Number), c = warnColour(raw), tone = (a, w = 0) => packRGB(c[0] + (255 - c[0]) * w, c[1] + (255 - c[1]) * w, c[2] + (255 - c[2]) * w, a * 255);
  const L = PixLayer.begin(ctx);
  if (style === 'next') { markDashes(L, shapePts(s), tone(0.5), 5); L.end(); return; }
  const each = (R, fn) => R.rows.forEach((r, i) => { for (let j = 0; j < r.length; j += 2) fn(R.y0 + i, r[j], r[j + 1]); });
  const fill = (R, col) => each(R, (y, a, b) => L.row(a, y, b - a, col));
  const full = spanRows(shapePts(s)), in1 = spansIn(full), in2 = spansIn(in1), q = clamp(k, 0, 1);
  fill(full, tone(0.95, 0.12));
  fill(in1, tone(0.42));
  fill(in2, tone(0.15));
  if (q > 0.02) {
    const part = spanRows(shapePts(s, (s.k === 'lane' ? s.len : s.r) * q)), inner = spansIn(part);
    const clip = R => ({ y0: R.y0, rows: R.rows.map((r, i) => spansAnd(r, in2.rows[R.y0 + i - in2.y0] || [])) });
    fill(clip(part), tone(q < 1 ? 0.62 : 0.34, 0.1));
    const body = clip(inner), dark = tone(0.34), hatch = tone(0.46);
    fill(body, dark);
    each(body, (y, a, b) => {
      for (let x = a - ((((a + y) % 8) + 8) % 8); x < b; x += 8) { const x0 = Math.max(a, x), x1 = Math.min(b, x + 2); if (x1 > x0) L.row(x0, y, x1 - x0, hatch); }
      if (warnBlue(raw)) for (let x = a - ((((a - y) % 8) + 8) % 8); x < b; x += 8) { const x0 = Math.max(a, x), x1 = Math.min(b, x + 2); if (x1 > x0) L.row(x0, y, x1 - x0, hatch); }
    });
  }
  L.end();
}

// ---------------------------------------------------------------- floor

// The dark under each body, in three steps. list: [x, y, radius, how strong]
function drawUnderfoot(ctx, list) {
  drawPics(ctx, list.filter(q => q[3] > 0.02).map(([x, y, r, a]) => {
    const R = Math.max(2, Math.round(r * 1.25 * ART_S)), q = Math.ceil(clamp(a, 0, 1) * 4), H = Math.ceil(R / 2) + 1;
    const c = pixPic(`foot${R},${q}`, R * 2 + 1, H * 2 + 1, (dot, w, h) => {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const d = Math.hypot((i - R) / R, (j - H) / (R / 2));
        if (d < 1) dot(i, j, packRGB(5, 3, 12, (d < 0.56 ? 0.61 : d < 0.8 ? 0.44 : 0.2) * q / 4 * 255));
      }
    });
    return [c, Math.round(scrX(x, y) * ART_S) - R, Math.round(scrY(x, y) * ART_S) - H];
  }));
}

// A faint pool of red under each foe, thinning out in a dither, so a crowd stays easy to read.
// list: [x, y, radius, colour]
function drawFoePools(ctx, list) {
  drawPics(ctx, list.map(([x, y, r, color]) => {
    const R = Math.max(2, Math.round(r * ART_S)), H = Math.ceil(R * TILT), [cr, cg, cb] = cssRGB(color), col = packRGB(cr, cg, cb, 30);
    const c = pixPic(`pool${R}${color}`, R * 2 + 1, H * 2 + 1, (dot, w, h) => {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (bayer(i, j) < (1 - Math.hypot(i - R, (j - H) / TILT) / R) * 2.4) dot(i, j, col);
    });
    return [c, Math.round(scrX(x, y) * ART_S) - R, Math.round(scrY(x, y) * ART_S) - H];
  }), 'lighter');
}

// Burning ground: charred to the edge of what burns you, cracked into plates that glow between, with
// a hot rim and tongues of fire. Patches that touch burn as one.
// What never changes about a patch is worked out once: [x, y, how far out (0 to 1), how far into a
// plate, which plate], and the pixels of its rim.
function burnArt(h) {
  const X = Math.round(scrX(h.x, h.y) * ART_S), Y = Math.round(scrY(h.x, h.y) * ART_S), r = h.r * ART_S, H = Math.floor(r * TILT), A = { X, Y, r, H, W: Math.floor(r), seed: Math.round(h.x + h.y * 3) & 1023, rim: [], body: [] };
  for (let py = -H; py <= H; py++) {
    const v = py / TILT, W = Math.floor(Math.sqrt(Math.max(0, r * r - v * v)));
    for (let px = -W; px <= W; px++) {
      const x = X + px, y = Y + py, d = Math.sqrt(px * px + v * v);
      if (d > r - 1.5) { A.rim.push([x, y]); continue; }
      // plates: each is everything nearest to one point
      const cx = Math.floor(x / 8), cy = Math.floor(y / 5);
      let n1 = 99, n2 = 99, id = 0;
      for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) {
        const u = (i + hash2(i, j, 21)) * 8 - x, w = ((j + hash2(i, j, 22)) * 5 - y) * 1.6, q = Math.sqrt(u * u + w * w);
        if (q < n1) { n2 = n1; n1 = q; id = hash2(i, j, 23); } else if (q < n2) n2 = q;
      }
      A.body.push([x, y, d / (r - 1.5), n2 - n1, id]);
    }
  }
  return A;
}
function drawBurning(ctx, list) {
  if (!list.length) return;
  const C = ['#ffe08a', '#ff8a2e', '#c8380c', '#6a1608', '#2a0a0a'].map(h => packRGB(...hexRGB(h))), char = packRGB(24, 11, 18);
  const t = Math.floor(G.time * 12);
  const P = list.map((h, i) => {
    const p = h.art = h.art || burnArt(h), cool = p.cool = h.life < 0.3 ? 2 : h.life < 0.8 ? 1 : 0, w = p.W * 2 + 1, ht = p.H * 2 + 1, ox = p.X - p.W, oy = p.Y - p.H;
    // its glow changes six times a second; patches take turns, so no frame repaints them all
    const slow = Math.floor(G.time * 6 + i * 0.37), key = slow * 4 + cool;
    if (p.key !== key) {
      p.key = key;
      p.rimPic = paintPic(p.rimPic, w, ht, dot => { for (const [x, y] of p.rim) dot(x - ox, y - oy, C[Math.min(4, (hash2(x >> 1, y, slow) > 0.6 ? 0 : 1) + cool)]); });
      p.bodyPic = paintPic(p.bodyPic, w, ht, dot => {
        for (const [x, y, d, gap, id] of p.body) {
          const hot = gap < 2.1 ? Math.sin(slow * 0.55 + id * 30 + x * 0.12) : 0;
          const e = d > 0.94 - hash2(x >> 1, y >> 1, slow) * 0.06 ? 2 : gap < 1.15 ? (hot > 0.35 ? 1 : hot > -0.4 ? 2 : 3) : gap < 2.1 && hot > 0 ? 3 : id > 0.8 ? 4 : -1;
          dot(x - ox, y - oy, e < 0 ? char : C[Math.min(4, e + cool)]);
        }
      });
    }
    return p;
  });
  drawPics(ctx, P.map(p => [p.rimPic, p.X - p.W, p.Y - p.H]));
  drawPics(ctx, P.map(p => [p.bodyPic, p.X - p.W, p.Y - p.H]));
  const L = PixLayer.begin(ctx);
  // the fire, back to front
  for (const p of P) {
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4 + p.seed, q = 0.25 + 0.55 * hash2(i, p.seed), x = Math.round(p.X + Math.cos(a) * p.r * q), y = Math.round(p.Y + Math.sin(a) * p.r * q * TILT);
      const h = Math.round((10 + hash2(i, p.seed, 2) * 7) * (0.75 + hash2(t, i, p.seed) * 0.45) * [1, 0.65, 0.35][p.cool]);
      for (let j = 0; j < h; j++) {
        const k = j / h, sway = Math.round(Math.sin(t * 0.9 + k * 3 + i * 2) * 2.2 * k), w = Math.round(3.3 * Math.pow(1 - k, 1.1) * (k < 0.12 ? 0.7 : 1));
        L.row(x + sway - w, y - j, w * 2 + 1, C[2]);
        if (k < 0.75 && w > 0) L.row(x + sway - w + 1, y - j, w * 2 - 1, C[1]);
        if (k < 0.4 && w > 1) L.row(x + sway - w + 2, y - j, w * 2 - 3, C[0]);
      }
    }
  }
  L.end();
}

// A pool of dark water (the Cistern Eel's), with ripples running outward.
function drawPool(ctx, p, r, rim, body, deep, ripple) {
  const L = PixLayer.begin(ctx), t = Math.floor(G.time * 12) / 12;
  const ring = q => {
    const pts = [];
    for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, w = q * (1 + Math.sin(a * 3 + p.seed) * 0.07 + Math.sin(a * 5 - t * 1.3) * 0.02); pts.push([scrX(p.x + Math.cos(a) * w, 0) * ART_S, scrY(0, p.y + Math.sin(a) * w) * ART_S]); }
    return pts;
  };
  L.poly(ring(r * 1.05), packRGB(...hexRGB(rim), 190));
  L.poly(ring(r), packRGB(...hexRGB(body)));
  L.poly(ring(r * 0.78), packRGB(...hexRGB(deep)));
  for (let i = 0; i < 3; i++) {
    const q = (t * 0.4 + i / 3) % 1, c = cssRGB(ripple);
    if (q < 0.94) markDashes(L, ring(r * (0.3 + q * 0.6)), packRGB(c[0], c[1], c[2], q < 0.4 ? 150 : q < 0.72 ? 95 : 50), q < 0.4 ? 0 : 9);
  }
  L.end();
}

// ---------------------------------------------------------------- portal and souls

// A swirling gate: a ragged, burning rim around arms of light that wind into its heart. Twelve frames
// a second. u: how big an art pixel is in ctx's units (as for PixLayer.begin).
function drawPortal(ctx, x, y, r, color, t, u = 1 / ART_S) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, x, y, r * 2.2, color, 0.35);
  ctx.restore();
  const L = PixLayer.begin(ctx, u), R = r / u, X = Math.round(x / u), Y = Math.round(y / u), f = Math.floor(t * 12), T = f / 12, K = 0.62;
  const [hot, mid, deep, dark] = fxTones(color), white = packRGB(255, 255, 255), W = Math.ceil(R * K * 1.12), H = Math.ceil(R * 1.12), cells = Math.round(R * 1.1);
  for (let py = -H; py <= H; py++) for (let px = -W; px <= W; px++) {
    const dx = px / (R * K), dy = py / R, d = Math.sqrt(dx * dx + dy * dy);
    if (d > 1.12) continue;
    const a = Math.atan2(dy, dx) / TAU + 0.5, cell = Math.floor(a * cells) % cells, out = 0.97 + hash2(cell, f >> 1, 1) * 0.13;
    if (d > out) continue;
    if (d > 0.93) { L.dot(X + px, Y + py, d > out - 0.04 ? mid : hot); continue; }
    if (d > 0.87 - hash2(cell, f >> 1, 2) * 0.05) { L.dot(X + px, Y + py, mid); continue; }
    if (d < 0.2) { L.dot(X + px, Y + py, d < 0.12 + 0.03 * Math.sin(T * 5) ? white : hot); continue; }
    // three arms, tighter toward the middle
    const s = a * 3 + 1.5 * Math.log(d) + T * 0.75, q = s - Math.floor(s), w = 0.2 + (1 - d) * 0.2;
    L.dot(X + px, Y + py, q < w * 0.34 ? hot : q < w ? mid : q < w + 0.24 ? deep : dark);
  }
  // sparks drawn in around it
  for (let i = 0; i < 9; i++) {
    const q = (T * 0.45 + i * 0.37) % 1, a = i * 2.4 - T * (0.8 + i % 3 * 0.3), d = 1.5 - q * 0.45;
    L.dot(X + Math.round(Math.cos(a) * d * R * K), Y + Math.round(Math.sin(a) * d * R), q > 0.6 ? hot : mid);
  }
  L.end();
}

// A soul waiting to be raised: a wisp of violet fire with a bright heart. hold: how far through
// raising it the hunter is, 0 to 1 (shown as a ring), or 0.
function drawSoul(ctx, s, hold) {
  const sx = scrX(s.x, s.y), sy = scrY(s.x, s.y, 30) + Math.sin(G.time * 4 + s.x) * 5;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  glow(ctx, sx, sy, 34, '#7a5cff', 0.6 * Math.min(1, s.life / 2));
  ctx.restore();
  const L = PixLayer.begin(ctx), X = Math.round(sx * ART_S), Y = Math.round(sy * ART_S), t = Math.floor(G.time * 12), n = s.life > 1.4 ? 5 : s.life > 0.7 ? 4 : 3;
  const [line, , edge, hot, tip] = FLAME.shade.map(h => packRGB(...hexRGB(h))), white = packRGB(255, 255, 255), rows = [];
  for (let j = -n; j <= n; j++) rows.push([0, j, Math.sqrt(n * n + 1 - j * j)]);
  for (let j = 2; j < n * 3; j++) { const k = j / (n * 3); rows.push([Math.round(Math.sin(t * 0.8 + k * 4 + s.x) * 2 * k), -j, n * 0.85 * Math.pow(1 - k, 0.9)]); }
  for (const [ox, y, w] of rows) { const q = Math.round(w) + 1; L.row(X + ox - q, Y + y, q * 2 + 1, line); L.row(X + ox - q + 1, Y + y - 1, q * 2 - 1, line); L.row(X + ox - q + 1, Y + y + 1, q * 2 - 1, line); }
  for (const [c, f] of [[edge, 1], [hot, 0.72], [tip, 0.42]]) for (const [ox, y, w] of rows) if (y > -n * 3 * f) { const q = Math.round(w * f); L.row(X + ox - q, Y + Math.round(y * (y > 0 ? f : 1)), q * 2 + 1, c); }
  L.oval(X + 0.5, Y + 0.5, n * 0.42, n * 0.42, white);
  for (let i = 0; i < 3; i++) { const a = t * 0.22 + i * TAU / 3; L.dot(X + Math.round(Math.cos(a) * (n + 5)), Y + Math.round(Math.sin(a) * (n + 5) * 0.45), i ? hot : tip); }
  if (hold > 0) holdRing(L, X, Y, hold);
  L.end();
}

// The ring that fills while F is held.
function holdRing(L, X, Y, hold) {
  const R = 14, [line, , edge, hot, tip] = FLAME.shade.map(h => packRGB(...hexRGB(h)));
  for (let y = -R - 2; y <= R + 2; y++) for (let x = -R - 2; x <= R + 2; x++) {
    const d = Math.sqrt(x * x + y * y);
    if (d < R - 2.5 || d > R + 1.5) continue;
    const a = (Math.atan2(y, x) / TAU + 1.25) % 1, rim = d < R - 1.5 || d > R + 0.5;
    L.dot(X + x, Y + y, rim ? line : a < hold ? (d > R - 0.5 ? tip : hot) : edge);
  }
}

// A fallen shadow: a pool of shade on the floor. Its rim lights up all the way round as it gathers
// itself (k, 0 to 1), and the flames on it grow.
function drawShadePool(ctx, q, k, hold) {
  const L = PixLayer.begin(ctx), X = Math.round(scrX(q.x, q.y) * ART_S), Y = Math.round(scrY(q.x, q.y) * ART_S), t = Math.floor(G.time * 10);
  const [line, dark, edge, hot, tip] = FLAME.shade.map(h => packRGB(...hexRGB(h))), black = packRGB(5, 3, 14), deep = packRGB(16, 9, 44);
  const R = Math.max(3, (9 + q.r * 0.28) * Math.min(1, q.t / 0.5)), H = Math.ceil(R * TILT) + 1, W = Math.ceil(R) + 1;
  for (let y = -H; y <= H; y++) for (let x = -W; x <= W; x++) {
    const v = y / TILT, a = Math.atan2(v, x), d = Math.sqrt(x * x + v * v) / (R * (1 + Math.sin(a * 3 + q.seed) * 0.09 + Math.sin(a * 5 - t * 0.35) * 0.035));
    if (d > 1) continue;
    const lit = (a / TAU + 1.25) % 1 < k;
    if (d > 0.86) L.dot(X + x, Y + y, lit ? (d > 0.93 ? hot : tip) : edge);
    else L.dot(X + x, Y + y, d > 0.72 ? dark : Math.sin(d * 14 - t * 0.5 + Math.sin(a * 2 + q.seed)) > 0.72 ? deep : black);
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4 + q.seed, px = X + Math.round(Math.cos(a) * R * 0.55), py = Y + Math.round(Math.sin(a) * R * 0.55 * TILT);
    const h = Math.round((4 + 12 * k) * (0.6 + hash2(t, i, 5) * 0.6) * Math.min(1, q.t / 0.5));
    for (let j = 0; j < h; j++) {
      const u = j / h, sway = Math.round(Math.sin(t * 0.8 + u * 3 + i * 2) * 1.8 * u), w = Math.round(2.4 * (1 - u));
      L.row(px + sway - w - 1, py - j, w * 2 + 3, line);
      L.row(px + sway - w, py - j, w * 2 + 1, u > 0.6 ? hot : edge);
      if (w > 1) L.row(px + sway - w + 1, py - j, w * 2 - 1, black);
    }
  }
  if (hold > 0) holdRing(L, X, Y - 16, hold);
  L.end();
}

// Who a signature is aimed at: four corners closing on it.
function drawSigMark(ctx, e) {
  const L = PixLayer.begin(ctx), t = Math.floor(G.time * 10) % 4, r = e.r * 1.6 + 24 + (t === 3 ? 1 : t) * 3, X = scrX(e.x, e.y) * ART_S, Y = scrY(e.x, e.y) * ART_S;
  const [line, , , hot, tip] = FLAME.shade.map(h => packRGB(...hexRGB(h))), W = Math.round(r * ART_S), H = Math.round(W * TILT);
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const x = Math.round(X) + sx * W, y = Math.round(Y) + sy * H;
    for (const [o, c] of [[1, line], [0, 0]]) for (let i = 0; i < 9; i++) {
      const col = c || (i < 5 ? tip : hot);
      L.row(x - sx * i - o, y - o, 1 + o * 2, col); if (o) L.row(x - sx * i - o, y + o, 1 + o * 2, col);
      if (i < 6) { L.row(x - o, y - sy * i, 1 + o * 2, col); }
    }
  }
  L.end();
}

// ---------------------------------------------------------------- air

// A slanting shaft of light, ready to be drawn many times, dithering away as it reaches the floor. Sizes are in art pixels.
const shaftCache = {};
function shaftArt(h, lean, wTop, wBot, color, a) {
  const key = [h, lean, wTop, wBot, color, a].join();
  if (shaftCache[key]) return shaftCache[key];
  const x0 = -lean - wTop, W = Math.ceil(Math.max(wBot, wTop - lean) - Math.min(-wBot, x0)) + 2, ox = Math.floor(Math.min(-wBot, x0)) - 1;
  const c = document.createElement('canvas'); c.width = W; c.height = h;
  const g = c.getContext('2d'), img = new ImageData(W, h), px = new Uint32Array(img.data.buffer), [cr, cg, cb] = cssRGB(color);
  for (let y = 0; y < h; y++) {
    const k = y / h, mid = -lean * (1 - k), w = lerp(wTop, wBot, k), v = k < 0.75 ? lerp(1, 0.7, k / 0.75) * Math.min(1, k * 5) : 0.7 * (1 - k) / 0.25;
    for (let x = 0; x < W; x++) {
      const d = Math.abs(x + ox + 0.5 - mid) / w;
      if (d >= 1) continue;
      // a bright core inside a fainter beam, both with hard edges; down its length it steps, dithered
      const q = Math.floor(v * 10 + bayer(x, y)) / 10 * (d < 0.55 ? 1 : 0.5);
      if (q > 0) px[y * W + x] = packRGB(cr, cg, cb, q * a * 255);
    }
  }
  g.putImageData(img, 0, 0);
  return (shaftCache[key] = { c, ox });
}
// (x, y): where it lands, in ctx's units.
function drawShaft(ctx, x, y, art, alpha, u = 1 / ART_S) {
  const M = ctx.getTransform(), k = M.a * u, X = Math.round(x / u), Y = Math.round(y / u);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = alpha; ctx.globalCompositeOperation = 'lighter'; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(art.c, M.e + (X + art.ox) * k, M.f + (Y - art.c.height) * k, art.c.width * k, art.c.height * k);
  ctx.restore();
}

// Motes of light: each is one pixel, or a small cross when it is big and bright.
// list: [x, y, colour, strength 0 to 1, big], in art pixels.
function drawMotePixels(ctx, list, u = 1 / ART_S) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, color, a, big] of list) {
    const q = Math.ceil(a * 4) / 4;
    if (q <= 0) continue;
    ctx.fillStyle = color;
    if (big && q > 0.5) { ctx.globalAlpha = q * 0.37; ctx.fillRect((x - 1) * u, y * u, 3 * u, u); ctx.fillRect(x * u, (y - 1) * u, u, 3 * u); }
    ctx.globalAlpha = q;
    ctx.fillRect(x * u, y * u, u, u);
  }
  ctx.restore();
}

// Two eyes shining in the dark, each one pixel with a soft light.
function drawEyeDots(ctx, list, r, color, dot) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [x, y] of list) glow(ctx, x, y, r, color, 0.75);
  ctx.restore();
  const L = PixLayer.begin(ctx), c = packRGB(...hexRGB(dot));
  for (const [x, y] of list) L.dot(Math.floor(x * ART_S), Math.floor(y * ART_S), c);
  L.end();
}

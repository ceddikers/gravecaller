'use strict';
// Pixel sprites.
//
// Characters are small pixel-art sprites with eight facings. Heads and torsos are hand-drawn pixel
// maps (pixel/hunter.js, pixel/beasts.js); arms, legs, cloth and blades are plotted around them, one
// animation frame at a time, from the pose the rig is in. A finished frame is kept and reused until
// the next one, so a sprite holds its pose the way hand-drawn frames do.
//
// All sprite coordinates are art pixels (ART_S per ground unit) from the sprite's anchor, its feet.

// A crisp one-pixel line on a canvas.
function pxLine(g, ax, ay, bx, by, color) {
  g.fillStyle = color;
  let x0 = Math.round(ax), y0 = Math.round(ay);
  const x1 = Math.round(bx), y1 = Math.round(by), dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let e = dx + dy, n = 0;
  for (;;) {
    g.fillRect(x0, y0, 1, 1);
    if ((x0 === x1 && y0 === y1) || ++n > 2000) break;
    const e2 = 2 * e;
    if (e2 >= dy) { e += dy; x0 += sx; }
    if (e2 <= dx) { e += dx; y0 += sy; }
  }
}

// ---------------------------------------------------------------- colour

function hexRGB(c) {
  if (typeof c === 'number') return [(c >> 16) & 255, (c >> 8) & 255, c & 255];
  let s = c.replace('#', '');
  if (s.length === 3) s = s.split('').map(x => x + x).join('');
  const n = parseInt(s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const packRGB = (r, g, b, a = 255) => (((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255)) >>> 0;
const mixRGB = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const rgbHex = c => '#' + c.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');

// Four tones of one colour, the way a sprite artist builds a ramp: the shadow turns toward plum and
// the light toward cream (or ice, for cool colours), with strong steps between them. sep is the line drawn where a part
// crosses something behind it.
const RAMPS = new Map();
function ramp(c, lit = 0.3, shade = 0.48) {
  const key = c + '|' + lit + '|' + shade;
  let R = RAMPS.get(key);
  if (R) return R;
  const b = hexRGB(c), cool = b[2] > b[0] * 1.08;
  const up = k => mixRGB(b, cool ? [206, 226, 255] : [255, 222, 204], k).map(v => Math.min(255, v + 6));
  const pk = v => packRGB(...v.map(Math.round));
  R = { d: pk(mixRGB(b, [34, 12, 40], shade)), m: pk(b), l: pk(up(lit)), h: pk(up(lit + 0.3)), sep: pk(mixRGB(b, [24, 8, 24], 0.72)), rgb: b };
  RAMPS.set(key, R);
  return R;
}
const solid = c => { const v = packRGB(...hexRGB(c)); return { d: v, m: v, l: v, h: v, sep: v, rgb: hexRGB(c) }; };

// ---------------------------------------------------------------- the rasteriser

// One sprite at a time: colour and part-id buffers with a fixed stride, in art pixels from (ox, oy).
const PR = {
  SW: 360, SH: 360, w: 0, h: 0, ox: 0, oy: 0, cur: 0,
  col: null, id: null, edge: null, sheet: null, s32: null,
};
// light from the upper left and toward the viewer
const PLX = -0.52, PLY = -0.6, PLZ = 0.61;

function prBegin(x0, y0, x1, y1) {
  if (!PR.col) {
    PR.col = new Uint32Array(PR.SW * PR.SH); PR.id = new Uint8Array(PR.SW * PR.SH); PR.edge = new Int32Array(PR.SW * PR.SH);
  }
  PR.ox = Math.floor(x0); PR.oy = Math.floor(y0);
  PR.w = clamp(Math.ceil(x1) - PR.ox, 1, PR.SW); PR.h = clamp(Math.ceil(y1) - PR.oy, 1, PR.SH);
  for (let y = 0; y < PR.h; y++) { const o = y * PR.SW; PR.col.fill(0, o, o + PR.w); PR.id.fill(0, o, o + PR.w); }
  PR.cur = 0;
}
function prPart() { PR.cur = PR.cur >= 250 ? 1 : PR.cur + 1; }
// Turns everything drawn so far by a radians (+ clockwise on screen) about the art point (px, py), then moves it up or
// down so that its lowest pixel sits where the lowest one was before: a body tipped over still lies on the floor.
// Each pixel is first doubled with EPX (Scale2x), so lines keep their shape at angles between the right ones.
// pts: points in art pixels (glows, sparks) to carry along. Returns how far it was moved down.
function prRoll(a, px, py, pts = [], floor = Infinity, skip = null) {
  // (only his body rests on the floor: the sword (part ids skip, [first, last]) and anything below the floor line don't count)
  const { SW, w, h, col, id, ox, oy } = PR, W2 = w * 2, H2 = h * 2;
  if (!PR.r2 || PR.r2.length < W2 * H2) { PR.r2 = new Uint32Array(W2 * H2); PR.i2 = new Uint8Array(W2 * H2); }
  const c2 = PR.r2, i2 = PR.i2, fl = floor - oy + 1.5, own = v => !(skip && v >= skip[0] && v <= skip[1]);
  let low0 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = y * SW + x, P = col[o];
    if (P && y <= fl && own(id[o])) low0 = y;
    const A = y > 0 ? col[o - SW] : 0, D = y < h - 1 ? col[o + SW] : 0, C = x > 0 ? col[o - 1] : 0, B = x < w - 1 ? col[o + 1] : 0;
    const iA = y > 0 ? id[o - SW] : 0, iD = y < h - 1 ? id[o + SW] : 0, iC = x > 0 ? id[o - 1] : 0, iB = x < w - 1 ? id[o + 1] : 0;
    const q = y * 2 * W2 + x * 2, put = (k, v, vi) => { c2[k] = v; i2[k] = vi; };
    put(q, C === A && C !== D && A !== B ? A : P, C === A && C !== D && A !== B ? iA : id[o]);
    put(q + 1, A === B && A !== C && B !== D ? B : P, A === B && A !== C && B !== D ? iB : id[o]);
    put(q + W2, D === C && D !== B && C !== A ? C : P, D === C && D !== B && C !== A ? iC : id[o]);
    put(q + W2 + 1, B === D && B !== A && D !== C ? D : P, B === D && B !== A && D !== C ? iD : id[o]);
  }
  if (low0 < 0) return 0;
  const ca = Math.cos(a), sa = Math.sin(a), cx = px - ox, cy = py - oy;
  let low = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, sx = ca * dx + sa * dy + cx, sy = -sa * dx + ca * dy + cy;
    const X = Math.floor(sx * 2), Y = Math.floor(sy * 2), o = y * SW + x;
    if (X < 0 || Y < 0 || X >= W2 || Y >= H2) { col[o] = 0; id[o] = 0; continue; }
    col[o] = c2[Y * W2 + X]; id[o] = i2[Y * W2 + X];
    if (col[o] && sy <= fl && own(id[o])) low = y;
  }
  // (back down onto the floor)
  const sh = low < 0 ? 0 : low0 - low;
  if (sh) {
    for (let y = sh > 0 ? h - 1 : 0; sh > 0 ? y >= 0 : y < h; y += sh > 0 ? -1 : 1) {
      const from = y - sh, o = y * SW;
      for (let x = 0; x < w; x++) { const ok = from >= 0 && from < h; col[o + x] = ok ? col[from * SW + x] : 0; id[o + x] = ok ? id[from * SW + x] : 0; }
    }
  }
  for (const q of pts) { const dx = q.x - px, dy = q.y - py; q.x = px + ca * dx - sa * dy; q.y = py + sa * dx + ca * dy + sh; }
  return sh;
}

function band(nx, ny, flat) {
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * flat;
  const l = nx * PLX + ny * PLY + nz * PLZ;
  return l > 0.93 ? 3 : l > 0.68 ? 2 : l > 0.16 ? 1 : 0;
}
function prPut(i, R, b) { PR.col[i] = b === 3 ? R.h : b === 2 ? R.l : b === 1 ? R.m : R.d; PR.id[i] = PR.cur; }
function prSep(i, R) { const o = PR.id[i]; if (o && o !== PR.cur) PR.col[i] = R.sep; }

function prBox(minx, miny, maxx, maxy) {
  return [Math.max(0, Math.floor(minx - PR.ox)), Math.max(0, Math.floor(miny - PR.oy)),
    Math.min(PR.w - 1, Math.ceil(maxx - PR.ox)), Math.min(PR.h - 1, Math.ceil(maxy - PR.oy))];
}

// Tapered capsule from a to b (art pixels), radii ra, rb. flat: 1 round shading, 0 flat.
function prCap(a, b, ra, rb, R, flat = 1) {
  ra = Math.max(ra, 0.5); rb = Math.max(rb, 0.5);
  const ax = a.x - PR.ox, ay = a.y - PR.oy, dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy || 1e-6;
  const rm = Math.max(ra, rb) + 1.5;
  const [x0, y0, x1, y1] = prBox(Math.min(a.x, b.x) - rm, Math.min(a.y, b.y) - rm, Math.max(a.x, b.x) + rm, Math.max(a.y, b.y) + rm);
  const SW = PR.SW;
  for (let y = y0; y <= y1; y++) {
    const py = y + 0.5;
    for (let x = x0; x <= x1; x++) {
      const px = x + 0.5;
      let t = ((px - ax) * dx + (py - ay) * dy) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = px - (ax + dx * t), ey = py - (ay + dy * t), r = ra + (rb - ra) * t, d2 = ex * ex + ey * ey;
      const i = y * SW + x;
      if (d2 <= r * r) prPut(i, R, band(ex / r, ey / r, flat));
      else if (d2 <= (r + 1) * (r + 1)) prSep(i, R);
    }
  }
}

// a chain of capsules through pts with radii rs
function prChain(pts, rs, R, flat = 1) {
  for (let i = 0; i < pts.length - 1; i++) prCap(pts[i], pts[i + 1], rs[i], rs[i + 1], R, flat);
}

function prEll(c, rx, ry, R, flat = 1) {
  rx = Math.max(rx, 0.5); ry = Math.max(ry, 0.5);
  const cx = c.x - PR.ox, cy = c.y - PR.oy;
  const [x0, y0, x1, y1] = prBox(c.x - rx - 1.5, c.y - ry - 1.5, c.x + rx + 1.5, c.y + ry + 1.5);
  const SW = PR.SW;
  for (let y = y0; y <= y1; y++) {
    const ny = (y + 0.5 - cy) / ry, oy = (y + 0.5 - cy) / (ry + 1);
    for (let x = x0; x <= x1; x++) {
      const nx = (x + 0.5 - cx) / rx, i = y * SW + x;
      if (nx * nx + ny * ny <= 1) prPut(i, R, band(nx, ny, flat));
      else { const ox = (x + 0.5 - cx) / (rx + 1); if (ox * ox + oy * oy <= 1) prSep(i, R); }
    }
  }
}

// Filled polygon, shaded as if it bulged out from its middle (bulge 0 is flat).
function prPoly(pts, R, bulge = 0.8) {
  const n = pts.length;
  if (n < 3) return;
  let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9, cx = 0, cy = 0;
  for (const p of pts) { minx = Math.min(minx, p.x); maxx = Math.max(maxx, p.x); miny = Math.min(miny, p.y); maxy = Math.max(maxy, p.y); cx += p.x; cy += p.y; }
  cx /= n; cy /= n;
  const hx = Math.max(1, (maxx - minx) / 2), hy = Math.max(1, (maxy - miny) / 2);
  const [x0, y0, x1, y1] = prBox(minx - 1.5, miny - 1.5, maxx + 1.5, maxy + 1.5);
  const SW = PR.SW, ox = PR.ox, oy = PR.oy;
  for (let y = y0; y <= y1; y++) {
    const py = y + 0.5 + oy;
    for (let x = x0; x <= x1; x++) {
      const px = x + 0.5 + ox;
      let inside = false;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const a = pts[i], b = pts[j];
        if ((a.y > py) !== (b.y > py) && px < (b.x - a.x) * (py - a.y) / (b.y - a.y) + a.x) inside = !inside;
      }
      const i = y * SW + x;
      if (inside) {
        const nx = clamp((px - cx) / hx, -1, 1) * bulge, ny = clamp((py - cy) / hy, -1, 1) * bulge;
        prPut(i, R, band(nx * 0.75, ny * 0.75, 1));
      } else if (PR.id[i] && PR.id[i] !== PR.cur) {
        // the dark line only matters over another part
        let md = 1e9;
        for (let e = 0, j = n - 1; e < n; j = e++) {
          const a = pts[e], b = pts[j], ex = b.x - a.x, ey = b.y - a.y, L2 = ex * ex + ey * ey || 1e-6;
          let t = ((px - a.x) * ex + (py - a.y) * ey) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const qx = px - a.x - ex * t, qy = py - a.y - ey * t, d = qx * qx + qy * qy;
          if (d < md) md = d;
        }
        if (md <= 1) prSep(i, R);
      }
    }
  }
}

function prDot(p, color) {
  const x = Math.floor(p.x - PR.ox), y = Math.floor(p.y - PR.oy);
  if (x < 0 || y < 0 || x >= PR.w || y >= PR.h) return;
  PR.col[y * PR.SW + x] = color; PR.id[y * PR.SW + x] = PR.cur;
}

function prLine(a, b, color, only = false) {
  let x0 = Math.floor(a.x - PR.ox), y0 = Math.floor(a.y - PR.oy);
  const x1 = Math.floor(b.x - PR.ox), y1 = Math.floor(b.y - PR.oy), dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let e = dx + dy, n = 0;
  for (;;) {
    if (x0 >= 0 && y0 >= 0 && x0 < PR.w && y0 < PR.h) {
      const i = y0 * PR.SW + x0;
      // only: draw only over this part (a seam or a highlight on it)
      if (!only || PR.id[i] === PR.cur) { PR.col[i] = color; PR.id[i] = PR.cur; }
    }
    if ((x0 === x1 && y0 === y1) || ++n > 600) break;
    const e2 = 2 * e;
    if (e2 >= dy) { e += dy; x0 += sx; }
    if (e2 <= dx) { e += dx; y0 += sy; }
  }
}

// The box that holds the sprite's pixels, with room for its outline.
function prCrop() {
  const { w, h, SW, col } = PR;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0, i = y * SW; x < w; x++, i++) {
      if (!col[i]) continue;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y;
    }
  }
  PR.b = x1 < 0 ? [0, 0, 0, 0] : [Math.max(0, x0 - 1), Math.max(0, y0 - 1), Math.min(w - 1, x1 + 1), Math.min(h - 1, y1 + 1)];
  return PR.b;
}

// A one-pixel line around the whole silhouette, coloured rather than black: each pixel takes the
// colour of the part it borders, darkened, a little less on the side the light comes from.
function prOutline() {
  const { w, h, SW, col, edge } = PR, [bx0, by0, bx1, by1] = PR.b;
  let n = 0;
  if (!PR.ecol) PR.ecol = new Uint32Array(PR.SW * PR.SH);
  for (let y = by0; y <= by1; y++) {
    for (let x = bx0; x <= bx1; x++) {
      const i = y * SW + x;
      if (col[i]) continue;
      const L = x > 0 ? col[i - 1] : 0, Rt = x < w - 1 ? col[i + 1] : 0, U = y > 0 ? col[i - SW] : 0, D = y < h - 1 ? col[i + SW] : 0;
      const c = D || Rt || L || U;
      if (!c) continue;
      const k = (D || Rt) && !U && !L ? 0.7 : 0.8;
      PR.ecol[n] = packRGB((c & 255) * (1 - k) + 26 * k, ((c >> 8) & 255) * (1 - k) + 10 * k, ((c >> 16) & 255) * (1 - k) + 18 * k);
      edge[n++] = i;
    }
  }
  for (let k = 0; k < n; k++) col[edge[k]] = PR.ecol[k];
}

// Wash every pixel toward one colour (hit flash, the shade of a spawning body).
// A ghost's lower half: from frame row top down to bot the body passes into smoke. Its rows wave sideways, its
// pixels thin out to nothing (in a pattern that drifts up, so it flows rather than flickers), and its colours go over
// to col. k: how far (0 to 1). Set as PR.ghost before sprKeep; it's applied after any tint, so the smoke keeps its colour.
function prGhost({ top, bot, k, col, t }) {
  const { w, h, SW } = PR, C = PR.col, rgb = hexRGB(col), span = Math.max(4, bot - top), row = PR.grow || (PR.grow = new Uint32Array(PR.SW)), drift = Math.floor(t * 14);
  for (let y = 0; y < h; y++) {
    const Y = y + PR.oy, f = clamp((Y - top) / span, 0, 1.25) * k;
    if (f <= 0) continue;
    const o = y * SW, sh = Math.round(Math.sin(Y * 0.3 + t * 5.5) * f * 2.6 + Math.sin(Y * 0.11 - t * 2.7) * f * 1.6);
    for (let x = 0; x < w; x++) row[x] = C[o + x];
    for (let x = 0; x < w; x++) {
      const sx = x - sh, c = sx >= 0 && sx < w ? row[sx] : 0;
      if (!c || hash2(x >> 1, Y + drift, 41) < f * f * 0.9) { C[o + x] = 0; continue; }
      const a = Math.min(0.9, f * 1.15), r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255;
      C[o + x] = packRGB(r + (rgb[0] - r) * a, g + (rgb[1] - g) * a, b + (rgb[2] - b) * a);
    }
  }
}
function prTint(rgb, a) {
  a = clamp(a, 0, 1);
  const { w, h, SW, col } = PR;
  // a counter's blue flash, with the second WARNING COLOURS: in stripes, so it reads without its colour
  const stripes = warnBlue(rgb);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * SW + x, c = col[i];
      if (!c) continue;
      const r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255, k = stripes ? (((x + y) & 3) < 2 ? Math.min(1, a * 1.8) : a * 0.25) : a;
      col[i] = packRGB(r + (rgb[0] - r) * k, g + (rgb[1] - g) * k, b + (rgb[2] - b) * k);
    }
  }
}

// ---------------------------------------------------------------- finished sprites

// Stamps hand-drawn pixel art: rows of characters, pal maps a character to a packed colour.
// (x, y) is where the art's top-left pixel goes. flip mirrors it left to right.
function prArt(rows, pal, x, y, flip = false) {
  x = Math.round(x) - PR.ox; y = Math.round(y) - PR.oy;
  for (let j = 0; j < rows.length; j++) {
    const row = rows[j], n = row.length, py = y + j;
    if (py < 0 || py >= PR.h) continue;
    for (let i = 0; i < n; i++) {
      const c = pal[row[flip ? n - 1 - i : i]], px = x + i;
      if (c === undefined || px < 0 || px >= PR.w) continue;
      PR.col[py * PR.SW + px] = c; PR.id[py * PR.SW + px] = PR.cur;
    }
  }
}

// Keeps the sprite just rasterised. The store's canvas holds four panels side by side: the sprite,
// its dark silhouette (shade and cast shadows), and the lit edge of its left and right sides (the
// rim). Positions are relative to the sprite's anchor, its feet.
const SIL = packRGB(9, 6, 20);
// Whether a sprite needs drawing again. `cue` is anything that must show at once (it turned, was hit,
// struck); `beat` is only the next frame of what it is already doing. In a crowd, when this frame has
// already spent `most` ms on redrawing, a beat can wait a few frames: never long enough to see. (A big
// crowd spends less, and waits a little longer.)
const Redraw = { used: 0, most: 5, late: 5, on: false, t0: 0 };
function sprFrame(bodies = 0) {      // the game calls this before drawing each frame
  Redraw.used = 0; Redraw.on = true;
  Redraw.most = bodies > 30 ? 2.5 : bodies > 20 ? 3.5 : 5; Redraw.late = bodies > 20 ? 6 : 5;
}
function sprDue(mem, cue, beat, must) {
  Redraw.t0 = 0;
  if (mem.cue === cue) {
    if (mem.beatAt === beat) { mem.late = 0; return false; }
    if (!must && Redraw.on && Redraw.used > Redraw.most && (mem.late = (mem.late || 0) + 1) < Redraw.late) return false;
  }
  mem.cue = cue; mem.beatAt = beat; mem.late = 0;
  Redraw.t0 = performance.now();
  return true;
}
function sprDone() { if (Redraw.t0) { Redraw.used += performance.now() - Redraw.t0; Redraw.t0 = 0; } }

function sprKeep(st, outline, tint, rim = '#ffffff') {
  const { SW, col } = PR, [x0, y0, x1, y1] = prCrop(), w = x1 - x0 + 1, h = y1 - y0 + 1, W4 = w * 4;
  if (!PR.sheet || PR.sheet.width < W4 || PR.sheet.height < h) {
    PR.sheet = new ImageData(Math.max(W4, PR.sheet ? PR.sheet.width : 400), Math.max(h, PR.sheet ? PR.sheet.height : 200));
    PR.s32 = new Uint32Array(PR.sheet.data.buffer);
  }
  const out = PR.s32, ST = PR.sheet.width, rc = packRGB(...hexRGB(rim));
  const lit = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const o = (y + y0) * SW + x0;
    for (let x = 0; x < w; x++) {
      if (!col[o + x]) continue;
      const up = y === 0 || !col[o + x - SW];
      lit[y * w + x] = ((x === 0 || !col[o + x - 1] || (up && x < w / 2)) ? 1 : 0) | ((x === w - 1 || !col[o + x + 1] || (up && x >= w / 2)) ? 2 : 0);
    }
  }
  if (outline) prOutline();
  if (tint && tint.a > 0) prTint(hexRGB(tint.color), tint.a);
  if (PR.ghost) { prGhost(PR.ghost); PR.ghost = null; }
  for (let y = 0; y < h; y++) {
    const o = (y + y0) * SW + x0, d = y * ST;
    for (let x = 0; x < w; x++) {
      const c = col[o + x], m = lit[y * w + x];
      out[d + x] = c;
      out[d + w + x] = c ? SIL : 0;
      out[d + w * 2 + x] = c && m & 1 ? rc : 0;
      out[d + w * 3 + x] = c && m & 2 ? rc : 0;
    }
  }
  if (!st.c) { st.c = document.createElement('canvas'); st.g = st.c.getContext('2d'); }
  if (st.c.width < W4 || st.c.height < h) { st.c.width = Math.max(st.c.width, W4 + 40); st.c.height = Math.max(st.c.height, h + 10); }
  st.g.clearRect(0, 0, st.c.width, st.c.height);
  st.g.putImageData(PR.sheet, 0, 0, 0, 0, W4, h);
  st.w = w; st.h = h; st.ox = PR.ox + x0; st.oy = PR.oy + y0;
  st.drawn = (st.drawn || 0) + 1;
  return st;
}

// Draws a kept sprite with its anchor at (x, y) in g's current space, in whole scene pixels.
// o: alpha, shade 0..1 (how far into the dark), rimL / rimR 0..1 (light on each side)
function sprDraw(g, st, x, y, o = {}) {
  const a = o.alpha === undefined ? 1 : o.alpha;
  if (a <= 0 || !st.w) return;
  const M = g.getTransform(), k = APX * M.a / BASE_ZOOM;
  const X = Math.round(M.a * x + M.e) + st.ox * k, Y = Math.round(M.d * y + M.f) + st.oy * k, { w, h } = st;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = false;
  g.globalAlpha = a;
  g.drawImage(st.c, 0, 0, w, h, X, Y, w * k, h * k);
  if (o.shade > 0.01) { g.globalAlpha = a * o.shade; g.drawImage(st.c, w, 0, w, h, X, Y, w * k, h * k); }
  g.globalCompositeOperation = 'lighter';
  if (o.rimL > 0.02) { g.globalAlpha = a * o.rimL; g.drawImage(st.c, w * 2, 0, w, h, X, Y, w * k, h * k); }
  if (o.rimR > 0.02) { g.globalAlpha = a * o.rimR; g.drawImage(st.c, w * 3, 0, w, h, X, Y, w * k, h * k); }
  g.restore();
}

// The sprite's silhouette laid over the floor: (sx, sy) is how far the shadow reaches, in screen
// units, per unit of the sprite's height.
function sprShadow(g, st, x, y, sx, sy, alpha) {
  if (!st || !st.w || alpha <= 0.01) return;
  // laid out in whole pixels first, then drawn at their size
  sx = Math.round(sx * 48) / 48; sy = Math.round(sy * 48) / 48;
  const M = g.getTransform(), k = M.a / ART_S, top = st.oy, low = st.oy + st.h;
  const x0 = Math.floor(st.ox - Math.max(sx * top, sx * low)) - 1, x1 = Math.ceil(st.ox + st.w - Math.min(sx * top, sx * low)) + 1;
  const y0 = Math.floor(Math.min(-sy * top, -sy * low)) - 1, y1 = Math.ceil(Math.max(-sy * top, -sy * low)) + 1, w = x1 - x0, h = y1 - y0;
  const key = `${st.drawn},${sx},${sy}`, c = st.cast = st.cast || document.createElement('canvas');
  if (st.castKey !== key) {
    st.castKey = key;
    if (c.width < w || c.height < h) { c.width = Math.max(c.width, w + 16); c.height = Math.max(c.height, h + 8); }
    const q = c.getContext('2d');
    q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, c.width, c.height);
    q.imageSmoothingEnabled = false;
    q.setTransform(1, 0, -sx, -sy, -x0, -y0);
    q.drawImage(st.c, st.w, 0, st.w, st.h, st.ox, st.oy, st.w, st.h);
  }
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = false;
  g.globalAlpha = alpha;
  g.drawImage(c, 0, 0, w, h, M.e + (Math.round(x * M.a / k) + x0) * k, M.f + (Math.round(y * M.d / k) + y0) * k, w * k, h * k);
  g.restore();
}

// Afterimage: the silhouette in one colour, fading out where FX draws ghosts.
const PixGhosts = { pool: [], i: 0 };
function sprGhost(st, x, y, color, life, tag, wy = Depth.cur) {
  const pool = PixGhosts.pool;
  if (pool.length < 16) { const c = document.createElement('canvas'); pool.push({ c, g: c.getContext('2d') }); }
  const L = pool[PixGhosts.i++ % pool.length], q = L.g;
  if (L.c.width < st.w || L.c.height < st.h) { L.c.width = Math.max(L.c.width, st.w); L.c.height = Math.max(L.c.height, st.h); }
  q.globalCompositeOperation = 'source-over';
  q.clearRect(0, 0, L.c.width, L.c.height);
  q.drawImage(st.c, st.w, 0, st.w, st.h, 0, 0, st.w, st.h);
  q.globalCompositeOperation = 'source-in';
  q.fillStyle = color; q.fillRect(0, 0, st.w, st.h);
  FX.ghosts = FX.ghosts.filter(n => n.img !== L.c);
  FX.ghosts.push({ img: L.c, pw: st.w, ph: st.h, dx: x + st.ox / ART_S, dy: y + st.oy / ART_S, w: st.w / ART_S, h: st.h / ART_S, life, max: life, tag, wy });
}

// ---------------------------------------------------------------- eight directions

// The nearest of the eight facings to an angle: 0 right, 1 down-right, 2 down, … 7 up-right. A
// facing is kept until the angle is clearly nearer another, so sprites never flicker between two.
function dir8(ang, prev) {
  const t = ((ang / (Math.PI / 4)) % 8 + 8) % 8, n = Math.round(t) % 8;
  if (prev === undefined || prev === n) return n;
  let d = Math.abs(t - prev); d = Math.min(d, 8 - d);
  return d < 0.64 ? prev : n;
}
const DIR_ANG = Math.PI / 4;
// Bodies that are sculpted in depth (wolves, monsters) can be drawn from any side, so they turn in
// steps too fine to see.
const FINE = 32, FINE_ANG = TAU / FINE;
function dirFine(ang, prev) {
  const t = ((ang / FINE_ANG) % FINE + FINE) % FINE, n = Math.round(t) % FINE;
  if (prev === undefined || prev === n) return n;
  let d = Math.abs(t - prev); d = Math.min(d, FINE - d);
  return d < 0.7 ? prev : n;
}
// Five drawn views (right, down-right, down, up-right, up) cover all eight facings; the left three
// are mirrored.
const VIEW8 = [['E', false], ['SE', false], ['S', false], ['SE', true], ['E', true], ['NE', true], ['N', false], ['NE', false]];

// ---------------------------------------------------------------- shadows

// Every colour of a shadow, darkest first. Wolves (beasts.js) and every other monster (sculpt.js) use
// these and burnShadow, so the whole army looks like one army.
const SHADE = {
  body: ['#05030f', '#0c0826', '#171142', '#2a2270', '#4a42a8', '#8a84e8', '#e4e4ff'],
  veil: ['#080318', '#160936', '#2b145e', '#4a2a94', '#7850d0', '#b490ff', '#f2e6ff'],
  iron: ['#03030b', '#090c24', '#121942', '#22316c', '#4460ac', '#8ab0f0', '#f0faff'],
  bone: ['#140a38', '#2e1c70', '#5a3ebc', '#9478f4', '#d8ccff', '#ffffff'],
  fire: ['#4a20c0', '#8a5cff', '#c8acff', '#f8f0ff'],
};

// What makes a shadow a shadow: black flame with a violet edge burns off the top of it, its feet
// come apart into smoke, and a thin line of light runs down its edges.
// o.big: how much wider and further apart the tongues are, for something huge; o.edge: how far down the
// light on the sides goes (1: all the way); o.calm: [from, to] columns (a head) where they stay low;
// o.solid: they only grow where there is body below, not off the tip of a stray hair
function burnShadow(tick, power = 1, o = {}) {
  const big = o.big || 1, calm = o.calm;
  const { w, h, SW, col } = PR, [x0, y0, x1, y1] = prCrop();
  if (x1 <= x0) return;
  const dark = PK('#0b0626'), mid = PK('#2a1478'), hot = PK('#6a48e0'), tip = PK('#b49cff'), H = y1 - y0;
  const top = new Int16Array(w).fill(-1);
  for (let x = x0; x <= x1; x++) {
    for (let y = y0; y <= y1; y++) if (col[y * SW + x]) { top[x] = y; break; }
    // a thin light down the sides
    for (let y = y0; y < (o.edge ? Math.min(y1 - 4, y0 + H * o.edge) : y1 - 4); y++) {
      const i = y * SW + x;
      // (only where there is some body behind it, so thin legs and claws stay dark)
      const l = !col[i - 1], r = !col[i + 1];
      if (col[i] && l !== r && (l ? col[i + 2] && col[i + 4] : col[i - 2] && col[i - 4]) && hash2(x >> 1, y >> 2, 31) > 0.45) col[i] = hot;
    }
  }
  // the lowest rows break up and drift
  const n = Math.min(6, Math.round(H * 0.12));
  for (let y = y1 - n; y <= y1; y++) {
    const k = (y - (y1 - n)) / n;
    for (let x = x0; x <= x1; x++) {
      const i = y * SW + x;
      if (col[i] && hash2(x >> 1, (y + (tick >> 1)) >> 1, 9) < k * 0.6) col[i] = hash2(x, y, tick >> 1) > 0.6 ? mid : 0;
    }
  }
  // tongues of black flame, each a few pixels wide, licking and leaning on its own beat
  for (let g = x0; g <= x1; g += Math.round(4 * big)) {
    const s = hash2(g, 5, 17), cx = g + Math.round((hash2(g, 8, 3) - 0.5) * 3), ph = s * 20;
    if (s < 0.3 || cx < x0 || cx > x1 || top[cx] < 0) continue;
    if (o.solid && !(col[(top[cx] + 3) * SW + cx] && col[(top[cx] + 5) * SW + cx])) continue;
    const life = (tick * (0.07 + s * 0.05) + s * 7) % 1, tall = (4.5 + s * 8) * power * Math.sin(Math.PI * Math.min(1, life * 1.25 + 0.1)) * (1 - (top[cx] - y0) / (H + 1) * 0.5);
    if (tall < 1.5 || (calm && cx > calm[0] - PR.ox && cx < calm[1] - PR.ox && tall > 3)) continue;
    const lean = Math.sin(tick * 0.5 + ph), wide = (1.5 + s) * big;
    for (let k = -2; k <= tall; k++) {
      const q = Math.max(0, k) / tall, hw = wide * (1 - q), mx = cx + lean * q * q * 2.6 + Math.sin(tick * 0.8 + ph + k * 0.8) * q * 0.8;
      for (let x = Math.round(mx - hw); x <= Math.round(mx + hw); x++) {
        const y = top[cx] - k;
        if (x < 1 || y < 1 || x >= w - 1 || col[y * SW + x]) continue;
        const edge = Math.abs(x - mx) > hw - 0.8;
        col[y * SW + x] = k >= tall - 1 ? (tall > 5 ? tip : hot) : edge ? (q > 0.4 ? hot : mid) : dark;
      }
    }
  }
}

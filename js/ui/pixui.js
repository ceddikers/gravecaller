'use strict';
// The interface's pixel art: two hand-drawn fonts, windows, buttons, bars and the cursor.
//
// Everything is drawn on a sheet half the size of the logical view (one of its pixels is two logical
// pixels, about the size of a pixel in the world) and enlarged without smoothing. Positions are still
// given in logical pixels; txt, box and the rest snap them to the sheet.

const UI_S = 0.5, UI_W = VW * UI_S, UI_H = VH * UI_S;

const UI = { main: null, c: null, big: null };

// Points ctx at the sheet. Anything that must blend with the scene is drawn before this.
function uiStart() {
  if (UI.main) return;
  if (!UI.c) { UI.c = document.createElement('canvas'); UI.c.width = UI_W; UI.c.height = UI_H; UI.g = UI.c.getContext('2d'); }
  UI.main = ctx; ctx = UI.g;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, UI_W, UI_H);
  ctx.setTransform(UI_S, 0, 0, UI_S, 0, 0);
}

// Puts the sheet on the screen. When a pixel isn't a whole number of screen pixels it is enlarged
// past its size first and then shrunk a little, so all pixels look the same size and stay crisp.
function uiEnd() {
  if (!UI.main) return;
  ctx = UI.main; UI.main = null;
  const k = view.s / UI_S, n = Math.ceil(k - 0.001);
  let src = UI.c;
  if (Math.abs(k - Math.round(k)) > 0.001 && n > 1) {
    if (!UI.big) UI.big = document.createElement('canvas');
    if (UI.big.width !== UI_W * n) { UI.big.width = UI_W * n; UI.big.height = UI_H * n; }
    const g = UI.big.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, UI_W * n, UI_H * n);
    g.drawImage(UI.c, 0, 0, UI_W * n, UI_H * n);
    src = UI.big;
  }
  ctx.save();
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.imageSmoothingEnabled = src === UI.big;
  ctx.drawImage(src, 0, 0, VW, VH);
  ctx.restore();
}

// Draws with ctx counting whole pixels of the sheet.
function inPixels(fn) {
  const M = ctx.getTransform();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  fn(M);
  ctx.setTransform(M);
}

// ---------------------------------------------------------------- fonts

// Letters as rows of pixels, separated by '/'. "#..#*3" is the same row three times. A number and a
// colon first: the row it starts on, counted from the top of the capitals.
function makeFont(cap, space, letters) {
  const F = { cap, space, g: {} };
  for (const [ch, art] of Object.entries(letters)) {
    const m = /^(\d+):(.*)$/.exec(art), rows = [];
    for (const r of (m ? m[2] : art).split('/')) { const [row, n] = r.split('*'); for (let i = 0; i < (+n || 1); i++) rows.push(row); }
    F.g[ch] = { y: m ? +m[1] : 0, w: rows[0].length, rows };
  }
  return F;
}

const FONT_S = makeFont(6, 3, {
  A: '.##./#..#/#..#/####/#..#/#..#', B: '###./#..#/###./#..#/#..#/###.', C: '.###/#...*4/.###', D: '###./#..#*4/###.',
  E: '####/#.../###./#...*2/####', F: '####/#.../###./#...*3', G: '.###/#.../#.##/#..#*2/.###', H: '#..#*2/####/#..#*3',
  I: '###/.#.*4/###', J: '..##/...#*3/#..#/.##.', K: '#..#/#.#./##../#.#./#..#*2', L: '#...*5/####',
  M: '#...#/##.##/#.#.#*2/#...#*2', N: '#..#/##.#*2/#.##*2/#..#', O: '.##./#..#*4/.##.', P: '###./#..#*2/###./#...*2',
  Q: '.##./#..#*3/#.##/.###', R: '###./#..#*2/###./#.#./#..#', S: '.###/#.../.##./...#*2/###.', T: '#####/..#..*5',
  U: '#..#*5/.##.', V: '#...#*3/.#.#.*2/..#..', W: '#...#*2/#.#.#*3/.#.#.', X: '#..#*2/.##.*2/#..#*2',
  Y: '#...#*2/.#.#./..#..*3', Z: '####/...#/..#./.#../#.../####',
  0: '.##./#..#*4/.##.', 1: '.#./##./.#.*3/###', 2: '###./...#/.##./#...*2/####', 3: '###./...#/.##./...#*2/###.',
  4: '#..#*2/####/...#*3', 5: '####/#.../###./...#*2/###.', 6: '.##./#.../###./#..#*2/.##.', 7: '####/...#/..#.*2/.#..*2',
  8: '.##./#..#/.##./#..#*2/.##.', 9: '.##./#..#*2/.###/...#/.##.',
  a: '2:.###/#..#*2/.###', b: '#...*2/###./#..#*2/###.', c: '2:.##/#..*2/.##', d: '...#*2/.###/#..#*2/.###',
  e: '2:.##./####/#.../.###', f: '.##/#../###/#..*3', g: '2:.###/#..#*2/.###/...#/###.', h: '#...*2/###./#..#*3',
  i: '#/./#*4', j: '.#/../.#*5/#.', k: '#...*2/#.#./##../#.#./#..#', l: '#.*5/.#', m: '2:####./#.#.#*3', n: '2:###./#..#*3',
  o: '2:.##./#..#*2/.##.', p: '2:###./#..#*2/###./#...*2', q: '2:.###/#..#*2/.###/...#*2', r: '2:#.#/##./#..*2',
  s: '2:.###/##../..##/###.', t: '1:.#./###/.#.*2/..#', u: '2:#..#*3/.###', v: '2:#.#*3/.#.', w: '2:#...#/#.#.#*2/.#.#.',
  x: '2:#.#/.#.*2/#.#', y: '2:#..#*3/.###/...#/.##.', z: '2:####/..#./.#../####',
  '.': '5:#', ',': '5:.#/#.', ':': '2:#/.*2/#', ';': '2:.#/../../.#/#.', "'": '#*2', '"': '#.#*2',
  '-': '3:###', '+': '1:..#..*2/#####/..#..*2', '/': '...#/..#.*2/.#..*2/#...', '(': '.#/#.*4/.#', ')': '#./.#*4/#.',
  '[': '##/#.*4/##', ']': '##/.#*4/##', '!': '#*4/./#', '?': '###./...#/.##./.#../..../.#..', '%': '##..#/##.#./...#./.#.../.#.##/#..##',
  '<': '1:..#/.#./#../.#./..#', '>': '1:#../.#./..#/.#./#..', '=': '2:###/.../###', '*': '1:#.#/.#./#.#', '&': '.##../#..../.##.#/#..#.*2/.##.#',
  '·': '3:#', '×': '2:#.#/.#./#.#', '°': '.#./#.#/.#.', _: '6:####', '–': '3:####', '—': '3:#####', '’': '#*2',
});

const FONT_M = makeFont(9, 4, {
  A: '...##.../...###../..#.##../..#.##../.#...##./.######./.#...##./#.....##/##....##',
  B: '######./.##..##*3/.#####./.##..##*3/######.', C: '..####./.##..##/##....#/##.....*3/##....#/.##..##/..####.',
  D: '######../.##..##./.##...##*5/.##..##./######..', E: '#######/.##...#/.##..../.##..#./.#####./.##..#./.##..../.##...#/#######',
  F: '#######/.##...#/.##..../.##..#./.#####./.##..#./.##....*2/####...', G: '..####../.##..##./##.....#/##....../##....../##..####/##....##/.##...##/..#####.',
  H: '###..###/.##..##.*3/.######./.##..##.*3/###..###', I: '####/.##.*7/####', J: '..####/...##.*5/#..##./##.##./.###..',
  K: '###..##./.##.##../.##.#.../.####.../.###..../.####.../.##.##../.##..##./###..###', L: '####.../.##....*6/.##...#/#######',
  M: '##.....##/###...###/####.####/##.###.##*2/##..#..##*2/##.....##*2', N: '###..###/.###..#.*2/.#.##.#.*2/.#..###.*2/.#...##./###...#.',
  O: '..####../.##..##./##....##*5/.##..##./..####..', P: '######./.##..##*3/.#####./.##....*3/####...',
  Q: '..####../.##..##./##....##*4/##.##.##/.##.###./..###.##', R: '######../.##..##.*3/.#####../.##.##../.##..##.*2/####..##',
  S: '.####.#/##..###/##....#/###..../.#####./....###/#....##/###..##/#.####.', T: '########/#..##..#/...##...*6/..####..',
  U: '####.###/.##...#.*7/..####..', V: '####.###/.##...#.*2/..##.#..*3/...##...*2/...#....',
  W: '##......##*2/##..##..##*3/##.####.##/.###..###./.##....##./.#......#.', X: '###..###/.##..##./..####../...##...*3/..####../.##..##./###..###',
  Y: '###..###/.##..##./.##..#../..####../...##...*4/..####..', Z: '#######/#...##./...##../...##../..##.../.##..../.##..../##....#/#######',
  0: '.####./##..##*7/.####.', 1: '..##../.###../..##..*6/.####.', 2: '.####./##..##/#...##/....##/...##./..##../.##.../##...#/######',
  3: '.####./##..##/....##*2/..###./....##*2/##..##/.####.', 4: '....##./...###./..#.##./..#.##./.#..##./#######/....##.*2/...####',
  5: '######/##....*2/#####./##..##/....##*2/##..##/.####.', 6: '..###./.##.../##..../#####./##..##*4/.####.',
  7: '######/#...##/....##/...##.*2/..##..*2/.##...*2', 8: '.####./##..##*3/.####./##..##*3/.####.', 9: '.####./##..##*4/.#####/....##/...##./.###..',
  '.': '7:##*2', ',': '7:##*2/.#/#.', ':': '3:##*2/..*2/##*2', ';': '3:##*2/..*2/##*2/.#/#.', "'": '##*2/.#', '"': '##.##*2',
  '-': '4:#####*2', '+': '2:..##..*2/######*2/..##..*2', '/': '....#/...##/...#./..##./..#../.##../.#.../##.../#....',
  '(': '..#/.##/##.*5/.##/..#', ')': '#../##./.##*5/##./#..', '[': '###/##.*7/###', ']': '###/.##*7/###',
  '!': '##*6/../##*2', '?': '.####./##..##/....##/...##./..##..*2/....../..##..*2', '%': '##....#/##...##/....##./...##../..##.../.##..../##...##/#....##',
  '<': '1:...##/..##./.##../##.../.##../..##./...##', '>': '1:##.../.##../..##./...##/..##./.##../##...', '=': '3:#####/.....*2/#####',
  '*': '1:#.#.#/.###./#.#.#', '·': '4:##*2', '×': '3:##..##/.####./..##../.####./##..##', '°': '.##./#..#*2/.##.', _: '9:######', '–': '4:######*2', '—': '4:########*2', '’': '##*2/.#',
});

// Which font, how many times its size, for a text size in logical pixels.
function fontFor(size) {
  if (size < 17.5) return [FONT_S, 1];
  if (size < 40) return [FONT_M, 1];
  const want = size * 0.36 / FONT_M.cap;
  return [FONT_M, [2, 3, 4, 6, 8].reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a))];
}
const trackFor = spacing => Math.max(0, Math.round(spacing / 2 - 1));

// Enlarges a black and white picture two or three times, rounding its diagonals (Scale2x, Scale3x).
function scaleMask(p, n) {
  const { w, h, m } = p, out = new Uint8Array(w * n * h * n), at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : m[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const E = at(x, y), A = at(x - 1, y - 1), B = at(x, y - 1), C = at(x + 1, y - 1), D = at(x - 1, y), F = at(x + 1, y), G = at(x - 1, y + 1), H = at(x, y + 1), I = at(x + 1, y + 1);
    let e;
    if (B === H || D === F) e = new Array(n * n).fill(E);
    else if (n === 2) e = [D === B ? D : E, B === F ? F : E, D === H ? D : E, H === F ? F : E];
    else e = [
      D === B ? D : E, (D === B && E !== C) || (B === F && E !== A) ? B : E, B === F ? F : E,
      (D === B && E !== G) || (D === H && E !== A) ? D : E, E, (B === F && E !== I) || (H === F && E !== C) ? F : E,
      D === H ? D : E, (D === H && E !== I) || (H === F && E !== G) ? H : E, H === F ? F : E,
    ];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) out[(y * n + j) * w * n + x * n + i] = e[j * n + i];
  }
  return { w: w * n, h: h * n, m: out };
}

function lettersOf(s, F, track) {
  const out = [];
  let x = 0;
  for (let ch of s) {
    if (ch === ' ') { x += F.space + track; continue; }
    if (!F.g[ch]) ch = F.g[ch.toUpperCase()] ? ch.toUpperCase() : '?';
    out.push([F.g[ch], x]);
    x += F.g[ch].w + 1 + track;
  }
  const last = out[out.length - 1];
  return { out, w: last ? last[1] + last[0].w : 0 };
}

// How wide a text will be, in logical pixels.
function txtWidth(s, size, spacing = 0) {
  const [F, n] = fontFor(size);
  return lettersOf(String(s), F, n > 1 ? Math.floor(trackFor(spacing) / n) : trackFor(spacing)).w * n / UI_S;
}

// A text as a picture, kept for next time. edge: 'line' puts a dark line all the way round (large text
// always has one), a colour adds a halo of that colour outside it.
const textCache = new Map();
function textArt(s, F, n, track, color, edge) {
  const key = [s, F.cap, n, track, color, edge].join('|');
  let T = textCache.get(key);
  if (T) return T;
  if (textCache.size > 700) textCache.clear();
  const L = lettersOf(s, F, n > 1 ? Math.floor(track / n) : track), P0 = 1;
  let p = { w: L.w + P0 * 2, h: F.cap + 2 + P0 * 2 };
  p.m = new Uint8Array(p.w * p.h);
  for (const [g, gx] of L.out) g.rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') p.m[(P0 + g.y + j) * p.w + P0 + gx + i] = 1; });
  for (let q = n; q > 1;) { const f = q % 3 === 0 ? 3 : 2; p = scaleMask(p, f); q /= f; }

  const pad = n > 1 ? 5 : 2, w = p.w + pad * 2, h = p.h + pad * 2, img = new ImageData(w, h), px = new Uint32Array(img.data.buffer);
  const on = (x, y) => { x -= pad; y -= pad; return x >= 0 && y >= 0 && x < p.w && y < p.h && p.m[y * p.w + x] === 1; };
  const near = (x, y, r) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + 1 && on(x + i, y + j)) return true; return false; };
  const [cr, cg, cb, ca] = cssRGB(color), dark = a => packRGB(4, 5, 18, a), halo = edge && edge !== 'line' ? cssRGB(edge) : null;
  const top = pad + P0 * n, tall = F.cap * n;
  // large letters are cast in metal: light above, a hard line across the middle, then dark to light again
  const pale = Math.min(cr, cg, cb) > 215, mix = (to, k) => [cr + (to[0] - cr) * k, cg + (to[1] - cg) * k, cb + (to[2] - cb) * k];
  const R = (pale ? ['#ffffff', '#d4e8ff', '#94bbf4', '#4f74cc', '#7ea6ee', '#c4ddff'].map(hexRGB)
    : [mix([255, 255, 255], 0.7), mix([255, 255, 255], 0.35), [cr, cg, cb], mix([10, 4, 30], 0.5), mix([10, 4, 30], 0.2), mix([255, 255, 255], 0.15)]).map(c => packRGB(...c));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let c = 0;
    if (on(x, y)) {
      if (n === 1) c = packRGB(cr, cg, cb, ca * 255);
      else {
        const t = clamp((y - top) / tall, 0, 0.999), half = t < 0.52, v = half ? t / 0.52 * 2 : 3 + (t - 0.52) / 0.48 * 2;
        c = !on(x, y - 1) ? R[0] : !on(x, y + 1) ? R[3] : R[Math.min(half ? 2 : 5, Math.floor(v + bayer(x, y) * 0.9))];
      }
    } else if (n > 1) {
      if (near(x, y, 1)) c = dark(255);
      else if (near(x, y - 2, 1)) c = dark(200);
      else if (halo && near(x, y, 3)) c = packRGB(halo[0], halo[1], halo[2], 170);
      else if (halo && near(x, y, 4) && bayer(x, y) < 0.5) c = packRGB(halo[0], halo[1], halo[2], 110);
    } else if (edge) { if (near(x, y, 1) || on(x - 1, y - 2) || on(x, y - 2)) c = dark(235); }
    else if (on(x - 1, y - 1) || on(x, y - 1)) c = dark(Math.round(170 * Math.max(0.5, ca)));
    px[y * w + x] = c;
  }
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  cv.getContext('2d').putImageData(img, 0, 0);
  T = { c: cv, w: p.w - P0 * n * 2, x: -(pad + P0 * n), y: -(top + tall) };
  textCache.set(key, T);
  return T;
}

// Text with its baseline at (x, y). size and spacing are in logical pixels; the nearest pixel font is
// used. (weight does nothing now, but every call passes it.)
function txt(s, x, y, size, color = '#dfeaff', align = 'left', weight = 600, spacing = 0, edge) {
  s = String(s);
  inPixels(M => {
    const [F, n] = fontFor(size * M.a / UI_S), T = textArt(s, F, n, trackFor(spacing), color, edge);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(T.c, Math.round(M.a * x + M.e) - (align === 'center' ? Math.round(T.w / 2) : align === 'right' ? T.w : 0) + T.x, Math.round(M.d * y + M.f) + T.y);
  });
}

// Text over as many lines as it needs. Returns how many it took.
// A sign and its number stay together ("× 0.9", "= 156", "+ 20"), so no line ends on a lone sign.
function txtWrap(s, x, y, width, size, color, align = 'left', spacing = 0, step = 18) {
  const lines = [], glued = s.replace(/([×=+]) (?=\S)/g, '$1\u0001'), real = l => l.replace(/\u0001/g, ' ');
  for (const word of glued.split(' ')) {
    const last = lines.length - 1;
    if (last >= 0 && txtWidth(real(lines[last] + ' ' + word), size, spacing) <= width) lines[last] += ' ' + word;
    else lines.push(word);
  }
  lines.forEach((l, i) => txt(real(l), x, y + i * step, size, color, align, 600, spacing));
  return lines.length;
}

// ---------------------------------------------------------------- shapes

// A flat rectangle, snapped to whole pixels.
function box(x, y, w, h, color) {
  if (w <= 0 || h <= 0) return;
  inPixels(M => {
    const X = Math.round(M.a * x + M.e), Y = Math.round(M.d * y + M.f);
    ctx.fillStyle = color;
    ctx.fillRect(X, Y, Math.max(1, Math.round(M.a * (x + w) + M.e) - X), Math.max(1, Math.round(M.d * (y + h) + M.f) - Y));
  });
}

// A diamond with its middle at (x, y). r: pixels from the middle to a point. k: how full it is.
function diamond(x, y, r, color, line = '#04050f', k = 1, empty = 'rgba(255,255,255,0.1)') {
  inPixels(M => {
    const X = Math.round(M.a * x + M.e), Y = Math.round(M.d * y + M.f), lit = toneOf(color, 0.4, 153), low = toneOf(color, 0.6);
    for (let j = -r; j <= r; j++) {
      const w = r - Math.abs(j);
      ctx.fillStyle = line; ctx.fillRect(X - w - 1, Y + j, w * 2 + 3, 1);
      if (j === -r || j === r) ctx.fillRect(X, Y + j + Math.sign(j), 1, 1);
    }
    for (let j = -r; j <= r; j++) {
      const w = r - Math.abs(j), full = (r - j) / (r * 2) <= k + 0.001 && k > 0;
      ctx.fillStyle = !full ? empty : color; ctx.fillRect(X - w, Y + j, w * 2 + 1, 1);
      if (!full) continue;
      if (j >= 0) { ctx.fillStyle = low; ctx.fillRect(X + (j > r / 2 ? -w : 0), Y + j, j > r / 2 ? w * 2 + 1 : w + 1, 1); }
      ctx.fillStyle = lit; ctx.fillRect(X - w, Y + j, j <= 0 ? Math.min(2, w + 1) : 0, 1);
    }
  });
}

// A picture of one colour whose strength is f(x, y), 0 to 1, in steps that dither into each other.
const ditherCache = {};
function ditherArt(key, w, h, color, f, steps = 8) {
  if (ditherCache[key]) return ditherCache[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const img = new ImageData(w, h), px = new Uint32Array(img.data.buffer), [r, g, b] = cssRGB(color);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const q = Math.floor(clamp(f(x, y), 0, 1) * steps + bayer(x, y)) / steps;
    if (q > 0) px[y * w + x] = packRGB(r, g, b, q * 255);
  }
  c.getContext('2d').putImageData(img, 0, 0);
  return (ditherCache[key] = c);
}
// Draws a picture at its own size, its corner at a logical position.
function stamp(c, x, y) { inPixels(M => ctx.drawImage(c, Math.round(M.a * x + M.e), Math.round(M.d * y + M.f))); }

// Dark that fades out sideways, from x0 to x1.
function sideFade(x0, x1) {
  const w = Math.abs(x1 - x0) * UI_S, flip = x1 < x0;
  stamp(ditherArt(`side${x0},${x1}`, w, UI_H, '#03030c', x => { const t = (flip ? w - 1 - x : x) / w; return t < 0.6 ? lerp(0.9, 0.55, t / 0.6) : 0.55 * (1 - t) / 0.4; }), Math.min(x0, x1), 0);
}
// The edges of the view, darkened or lit.
function edgeFade(color, from, to, strength) {
  const c = ditherArt(`edge${color},${from},${to}`, UI_W, UI_H, color, (x, y) => (Math.hypot(x - UI_W / 2, y - UI_H / 2) / UI_H - from) / (to - from));
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * strength; stamp(c, 0, 0); ctx.globalAlpha = a;
}

// ---------------------------------------------------------------- windows

// A picture of w x h pixels built once. fn(R, g, w, h): R(x, y, w, h, colour) fills a rectangle.
const artCache = {};
function uiArt(key, w, h, fn) {
  if (artCache[key]) return artCache[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  fn((x, y, rw, rh, col) => { g.fillStyle = col; g.fillRect(x, y, rw, rh); }, g, w, h);
  capCache(artCache, 800);
  return (artCache[key] = c);
}
// Fills a rectangle from one tone to the next, dithered. tones: light to dark, top to bottom.
function shadeArea(g, x, y, w, h, tones, a = 255) {
  const img = new ImageData(w, h), px = new Uint32Array(img.data.buffer), T = tones.map(t => packRGB(...hexRGB(t), a));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px[j * w + i] = T[Math.min(T.length - 1, Math.floor(j / h * (T.length - 1) + bayer(i, j)))];
  g.putImageData(img, x, y);
}

// The System window used for every menu: a dark blue plate in a layered frame with cut corners,
// bright brackets and a hard shadow.
function panel(x, y, w, h, title) {
  const W = Math.round(w * UI_S), H = Math.round(h * UI_S), S = 3;
  const art = uiArt(`panel${W},${H}`, W + S, H + S, (R, g) => {
    R(S + 2, H, W - 4, S, 'rgba(0,0,8,0.55)'); R(W, S + 2, S, H - 4, 'rgba(0,0,8,0.55)'); R(W - 2, H - 2, S + 1, S + 1, 'rgba(0,0,8,0.55)');
    shadeArea(g, 1, 1, W - 2, H - 2, ['#14245c', '#0f1b48', '#0b1438', '#080f2b', '#060a20']);
    // frame: dark, bright, dark, with a faint line further in
    const frame = (o, top, side, low) => { R(o + 2, o, W - o * 2 - 4, 1, top); R(o + 2, H - 1 - o, W - o * 2 - 4, 1, low); R(o, o + 2, 1, H - o * 2 - 4, side); R(W - 1 - o, o + 2, 1, H - o * 2 - 4, side); R(o + 1, o + 1, 1, 1, top); R(W - 2 - o, o + 1, 1, 1, top); R(o + 1, H - 2 - o, 1, 1, low); R(W - 2 - o, H - 2 - o, 1, 1, low); };
    frame(0, '#03040f', '#03040f', '#03040f');
    frame(1, '#7cc0ff', '#3f84e8', '#2a5cbc');
    frame(2, '#050a22', '#050a22', '#050a22');
    if (W > 60 && H > 40) frame(4, '#23489c', '#1d3c88', '#193374');
    g.clearRect(0, 0, 2, 1); g.clearRect(0, 1, 1, 1); g.clearRect(W - 2, 0, 2, 1); g.clearRect(W - 1, 1, 1, 1); g.clearRect(0, H - 1, 2, 1); g.clearRect(0, H - 2, 1, 1);
    // corner brackets, each with a stud
    const L = Math.min(10, Math.floor(H / 4));
    for (const [cx, cy, dx, dy] of [[1, 1, 1, 1], [W - 2, 1, -1, 1], [1, H - 2, 1, -1], [W - 2, H - 2, -1, -1]]) {
      for (let i = 1; i < L; i++) { const c = i < L - 3 ? '#eaf6ff' : '#a4d4ff'; R(cx + dx * i, cy, 1, 1, c); R(cx, cy + dy * i, 1, 1, c); }
      R(cx + dx, cy + dy, 1, 1, '#eaf6ff');
      if (H > 40) { R(cx + dx * 3, cy + dy * 3, 1, 1, '#eaf6ff'); R(cx + dx * 4, cy + dy * 3, 1, 1, '#7cc0ff'); R(cx + dx * 3, cy + dy * 4, 1, 1, '#7cc0ff'); }
    }
  });
  stamp(art, x, y);
  if (!title) return;
  txt(title, x + w / 2, y + 42, 21, '#e4f2ff', 'center', 700, 5);
  const c = x + w / 2, half = w / 2 - 30;
  box(x + 30, y + 56, w - 60, 2, '#2f66cc');
  box(c - half * 0.6, y + 56, half * 1.2, 2, '#5fa8f8');
  box(x + 30, y + 58, w - 60, 2, 'rgba(0,0,10,0.5)');
  diamond(c, y + 56, 3, '#7cc0ff');
  for (const s of [-1, 1]) diamond(c + s * 16, y + 56, 1, '#7cc0ff');
}

// A plain dark plate, for things that sit over the world.
function slab(x, y, w, h) {
  const W = Math.round(w * UI_S), H = Math.round(h * UI_S);
  stamp(uiArt(`slab${W},${H}`, W, H, (R, g) => {
    shadeArea(g, 1, 1, W - 2, H - 2, ['#0c1538', '#080e28', '#060a1e'], 205);
    R(1, 0, W - 2, 1, '#03040f'); R(1, H - 1, W - 2, 1, '#03040f'); R(0, 1, 1, H - 2, '#03040f'); R(W - 1, 1, 1, H - 2, '#03040f');
    R(2, 1, W - 4, 1, '#3f6cc0'); R(1, 2, 1, H - 4, '#28488c'); R(W - 2, 2, 1, H - 4, '#28488c'); R(2, H - 2, W - 4, 1, '#1c3470');
  }), x, y);
}

// A row in a list.
function rowPlate(x, y, w, h, tint = 'blue') {
  const W = Math.round(w * UI_S), H = Math.round(h * UI_S), C = { blue: ['#1a2f6c', '#132454', '#35589c', '#0b1636'], violet: ['#35257c', '#261a5c', '#6f54cc', '#150e38'], gold: ['#4a3c22', '#352a1a', '#a8843c', '#1c1610'] }[tint];
  stamp(uiArt(`row${tint}${W},${H}`, W, H, (R, g) => {
    shadeArea(g, 0, 0, W, H, [C[0], C[1]], 150);
    R(0, 0, W, 1, C[2]); R(0, H - 1, W, 1, C[3]); R(0, 0, 2, H, C[2]);
  }), x, y);
}

const BTN_LOOK = {   // dark edge, frame, light, face from top to bottom, low edge
  normal: ['#03040f', '#3f7ee0', '#6fa8f4', ['#1c3880', '#152b66', '#0f2050'], '#0a1638'],
  hover: ['#03040f', '#cfe8ff', '#a8d4ff', ['#3468c8', '#2852a8', '#1d3f8a'], '#122a64'],
  active: ['#03040f', '#f4fbff', '#d4ecff', ['#4c8cec', '#356cc8', '#2753a4'], '#183a80'],
  disabled: ['#03040f', '#34405c', '#3a4868', ['#161e38', '#121930', '#0f152a'], '#0a0f20'],
};
function btn(x, y, w, h, label, o = {}) {
  const m = Input.mouse;
  const hov = !o.disabled && m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h, down = hov && m.l;
  const look = o.disabled ? 'disabled' : o.active ? 'active' : hov ? 'hover' : 'normal', W = Math.round(w * UI_S), H = Math.round(h * UI_S);
  stamp(uiArt(`btn${look}${W},${H}`, W, H + 1, (R, g) => {
    const [edge, frame, light, face, low] = BTN_LOOK[look];
    R(2, 0, W - 4, H, edge); R(0, 2, W, H - 4, edge); R(1, 1, W - 2, H - 2, edge);
    R(2, H, W - 4, 1, 'rgba(0,0,8,0.5)');
    R(2, 1, W - 4, H - 2, frame); R(1, 2, W - 2, H - 4, frame);
    shadeArea(g, 2, 2, W - 4, H - 4, face);
    R(3, 2, W - 6, 1, light); R(2, 3, 1, H - 6, light);
    R(3, H - 3, W - 6, 1, low); R(W - 3, 3, 1, H - 6, low);
  }), x, y);
  // the label, squeezed if it has to be
  let size = o.size || 15, gap = o.gap === undefined ? 4 : o.gap;
  const room = w - 20;
  if (txtWidth(label, size, gap) > room) gap = 0;
  if (txtWidth(label, size, gap) > room && size > 17) size = 17;
  const cap = fontFor(size)[0].cap / UI_S, ly = y + Math.round((h + cap) / 4) * 2 + (down ? 2 : 0);
  if (label) txt(label, x + w / 2, ly, size, o.disabled ? '#66748f' : look === 'normal' ? '#dcecff' : '#ffffff', 'center', 700, gap);
  // little arrows either side of what the pointer is on
  if ((hov || o.active) && !o.disabled && label && w >= 180 && txtWidth(label, size, gap) < w - 60) {
    const nudge = Math.floor(G.time * 3) % 2 * 2;
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(x + w / 2 + s * (w / 2 - 14 - nudge + i * 2) - (s > 0 ? 2 : 0) - s * 4, y + h / 2 - 1 - (2 - i) * 0 - i * 2, 2, 2 + i * 4, '#ffffff');
  }
  if (hov && m.lp) { m.lp = false; Sfx.play('ui'); return true; }
  return false;
}

// A box to tick, with its label beside it; x is the middle of the two together. True when either is clicked.
function tickBox(x, y, label, on, size = 11) {
  const m = Input.mouse, w = 26 + txtWidth(label, size, 2), x0 = Math.round((x - w / 2) / 2) * 2;
  const hov = m.x >= x0 - 6 && m.x <= x0 + w + 6 && m.y >= y - 4 && m.y <= y + 20, edge = hov ? '#bfe0ff' : on ? '#7cc0ff' : '#5a6c98';
  box(x0, y, 16, 16, '#04050f'); box(x0 + 2, y + 2, 12, 12, edge); box(x0 + 4, y + 4, 8, 8, '#0a1230');
  if (on) for (const [dx, dy] of [[4, 8], [6, 10], [8, 8], [10, 6], [12, 4]]) { box(x0 + dx, y + dy - 2, 2, 4, '#04050f'); box(x0 + dx, y + dy - 2, 2, 2, '#ffd75a'); }
  txt(label, x0 + 26, y + 13, size, hov ? '#ffffff' : on ? '#e4f2ff' : '#a4bce4', 'left', 700, 2, 'line');
  if (hov && m.lp) { m.lp = false; Sfx.play('ui'); return true; }
  return false;
}

// ---------------------------------------------------------------- the options menu's widgets (ui/options.js)

const hit = (x, y, w, h) => { const m = Input.mouse; return m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h; };

// A slider: a row of pips, one for each step of 5, with a diamond for its handle. It follows a held mouse button
// (the first widget that does). Returns the value it is set to, or null when untouched. o.sel: picked by the keys.
// o.id: which slider it is, so a drag that leaves it keeps going.
function slider(x, y, w, v, o = {}) {
  const m = Input.mouse, n = 20, step = w / n, hov = hit(x - 8, y - 10, w + 16, 22);
  if (hov && m.lp) { m.lp = false; slider.drag = o.id; }
  if (!m.l && slider.drag === o.id) { slider.drag = null; slider.let = o.id; }
  let out = null;
  if (slider.drag === o.id) { const nv = clamp(Math.round((m.x - x) / w * n), 0, n) * 5; if (nv !== v) out = v = nv; }
  const lit = hov || o.sel || slider.drag === o.id, k = v / 100;
  box(x - 2, y - 2, w + 4, 8, '#04050f');
  for (let i = 0; i < n; i++) {
    const on = (i + 0.5) / n < k;
    box(x + i * step + 1, y, step - 2, 4, on ? (lit ? '#8fd0ff' : '#4f94e8') : '#1a2444');
    if (on) box(x + i * step + 1, y, step - 2, 2, lit ? '#e4f6ff' : '#7cc0ff');
  }
  diamond(Math.round(x + k * w), y + 2, lit ? 6 : 5, lit ? '#ffffff' : '#a8d4ff');
  txt(String(v), x + w + 30, y + 7, 13, lit ? '#ffffff' : '#cfe2ff', 'left', 800, 1);
  return out;
}

// One of a few values: < value >. The arrows step it; a click on the value steps it on. Returns -1, 1 or 0.
function choice(x, y, w, h, value, o = {}) {
  const m = Input.mouse, hov = hit(x, y, w, h), L = hit(x, y, 30, h), R = hit(x + w - 30, y, 30, h);
  box(x, y, w, h, '#04050f'); box(x + 2, y + 2, w - 4, h - 4, hov || o.sel ? '#1d3f8a' : '#10204c');
  box(x + 2, y + 2, w - 4, 2, hov || o.sel ? '#5f9cf0' : '#2a4c98');
  for (const [s, ax, on] of [[-1, x + 16, L], [1, x + w - 16, R]]) for (let i = 0; i < 4; i++) {
    const hh = 2 + i * 4;
    box(s < 0 ? ax - 4 + i * 2 : ax + 2 - i * 2, Math.round(y + h / 2 - hh / 2), 2, hh, on ? '#ffffff' : '#7cc0ff');
  }
  txt(value, x + w / 2, y + h / 2 + 6, 12, o.sel || hov ? '#ffffff' : '#dcecff', 'center', 700, 2);
  if (hov && m.lp) { m.lp = false; Sfx.play('ui'); return L ? -1 : 1; }
  return 0;
}

// A key, drawn as a key cap with what is on it. look: normal, hover, listen, flash, empty.
const KEYCAP_LOOK = {   // edge, top face, face, lip, writing
  normal: ['#03040f', '#4a6cb0', ['#2a4890', '#203a78', '#1a3066'], '#0e1a40', '#e4f2ff'],
  hover: ['#03040f', '#a8d4ff', ['#4a80dc', '#3a6cc4', '#2c58a8'], '#16306c', '#ffffff'],
  listen: ['#03040f', '#ffe9a8', ['#c89c48', '#a8803a', '#8a6630'], '#4a3618', '#ffffff'],
  flash: ['#03040f', '#d4ecff', ['#7cc0ff', '#5fa8f8', '#3f84e8'], '#1d3c88', '#ffffff'],
  empty: ['#03040f', '#2c3a64', ['#141c38', '#111830', '#0e1428'], '#080c1c', '#5c6890'],
};
function keyCap(x, y, w, h, label, look = 'normal') {
  const W = Math.round(w * UI_S), H = Math.round(h * UI_S), [edge, top, face, lip, ink] = KEYCAP_LOOK[look];
  stamp(uiArt(`cap${look}${W},${H}`, W, H, (R, g) => {
    R(1, 0, W - 2, H, edge); R(0, 1, W, H - 2, edge);
    R(1, 1, W - 2, H - 2, lip);
    shadeArea(g, 2, 1, W - 4, H - 5, face);
    R(2, 1, W - 4, 1, top); R(1, 2, 1, H - 6, top);
  }), x, y);
  const size = txtWidth(label, 12, 1) > w - 12 ? 10 : 12;
  txt(label, x + w / 2, y + Math.round(h / 2) + 4, size, ink, 'center', 800, 1);
}

// A question over everything else, with its two answers. Returns 'yes', 'no' or null. c: { title, lines, yes, no,
// sel (0 no, 1 yes; the keys move it, and it starts on no), wait (the yes stays shut until this is true) }
function drawConfirm(c, lines = c.lines || []) {
  box(0, 0, VW, VH, 'rgba(2,3,12,0.55)');
  const w = 640, h = 170 + lines.length * 22, x = VW / 2 - w / 2, y = VH / 2 - h / 2;
  panel(x, y, w, h, c.title);
  lines.forEach((l, i) => { const [t, col] = Array.isArray(l) ? l : [l, '#d7e8ff']; txt(t, VW / 2, y + 98 + i * 22, 12, col, 'center', 600, 1); });
  const by = y + h - 60, shut = c.wait && !c.wait();
  if (Bind.menu('left', true) || Bind.menu('right', true)) { c.sel = c.sel ? 0 : 1; Sfx.play('ui'); }   // (arrows only: the letters may be being typed)
  let out = null;
  if (btn(x + 60, by, 240, 40, c.no || 'CANCEL', { size: 12, active: !c.sel })) out = 'no';
  if (btn(x + w - 300, by, 240, 40, c.yes || 'YES', { size: 12, active: c.sel === 1 && !shut, disabled: shut })) out = 'yes';
  if (Bind.menu('back')) { Bind.eatMenu('back'); out = 'no'; }
  if (Bind.menu('ok')) out = c.sel === 1 && !shut ? 'yes' : 'no';
  if (out === 'yes' && shut) out = null;
  return out;
}

const toneCache = {};
// A colour made brighter or darker: times f, plus up.
function toneOf(color, f, up = 0) {
  const key = color + f + ',' + up;
  if (!toneCache[key]) capCache(toneCache, 3000);
  return toneCache[key] || (toneCache[key] = `rgb(${cssRGB(color).slice(0, 3).map(v => Math.round(Math.min(255, v * f + up))).join()})`);
}

// A bar in three tones. lagK: where it was a moment ago, shown pale.
function bar(x, y, w, h, k, color, lagK) {
  inPixels(M => {
    const X = Math.round(M.a * x + M.e), Y = Math.round(M.d * y + M.f), W = Math.round(M.a * w), H = Math.max(2, Math.round(M.d * h)), q = clamp(k, 0, 1);
    const R = (rx, ry, rw, rh, c) => { if (rw > 0 && rh > 0) { ctx.fillStyle = c; ctx.fillRect(rx, ry, rw, rh); } };
    const tone = (f, up) => toneOf(color, f, up);
    R(X - 1, Y - 2, W + 2, H + 4, '#04050f'); R(X - 2, Y - 1, W + 4, H + 2, '#04050f');
    R(X - 1, Y - 1, W + 2, 1, '#2c3a64'); R(X - 1, Y + H, W + 2, 1, '#4a5c90'); R(X - 1, Y, 1, H, '#2c3a64'); R(X + W, Y, 1, H, '#2c3a64');
    R(X, Y, W, H, '#0c1126'); R(X, Y, W, 1, '#060814');
    const f = q > 0 ? Math.max(1, Math.round(W * q)) : 0;
    if (lagK !== undefined) { const l = Math.round(W * clamp(lagK, 0, 1)); R(X + f, Y, l - f, H, '#f4d8c0'); R(X + f, Y + H - 1, l - f, 1, '#b8948c'); }
    R(X, Y, f, H, color);
    R(X, Y, f, Math.max(1, Math.round(H * 0.3)), tone(0.75, 95));
    if (H > 2) R(X, Y + H - Math.max(1, Math.round(H * 0.28)), f, Math.max(1, Math.round(H * 0.28)), tone(0.62));
    if (f > 1 && f < W) R(X + f - 1, Y, 1, H, tone(0.55, 125));
  });
}

// A fancy end for the boss's bar: a spike and a diamond. s: -1 at the left, 1 at the right.
function barEnd(x, y, s, color) {
  inPixels(M => {
    const X = Math.round(M.a * x + M.e), Y = Math.round(M.d * y + M.f);
    for (let i = 0; i < 14; i++) { const r = i < 4 ? 5 - i : i < 8 ? 2 : 1, c = i < 8 ? '#c89c48' : '#8a6630'; ctx.fillStyle = '#04050f'; ctx.fillRect(X + s * (3 + i), Y - r - 1, 1, r * 2 + 3); ctx.fillStyle = c; ctx.fillRect(X + s * (3 + i), Y - r, 1, r * 2 + 1); ctx.fillStyle = '#ffe9a8'; ctx.fillRect(X + s * (3 + i), Y - r, 1, 1); }
  });
  diamond(x + s * 8, y, 6, '#c89c48'); diamond(x + s * 8, y, 3, color);
}

// ---------------------------------------------------------------- cursor

const CURSOR = [
  '......ooo......', '......owo......', '......owo......', '......owo......', '......obo......', '......ooo......',
  'oooooo...oooooo', 'owwwbo.r.obwwwo', 'oooooo...oooooo',
  '......ooo......', '......obo......', '......owo......', '......owo......', '......owo......', '......ooo......',
];
// The mouse pointer: a crosshair, drawn as big as the interface's pixels are on this screen.
function setCursor(el) {
  const k = clamp(Math.round(Input.view.scale / UI_S), 1, 6), n = CURSOR.length, c = document.createElement('canvas');
  if (UI.cursor === k) return;
  UI.cursor = k;
  c.width = c.height = n * k;
  const g = c.getContext('2d'), C = { o: '#04050f', w: '#f4fbff', b: '#6fc0ff', r: '#ff5a4a' };
  CURSOR.forEach((row, y) => [...row].forEach((ch, x) => { if (C[ch]) { g.fillStyle = C[ch]; g.fillRect(x * k, y * k, k, k); } }));
  const mid = Math.floor(n * k / 2);
  el.style.cursor = `url(${c.toDataURL()}) ${mid} ${mid}, crosshair`;
}

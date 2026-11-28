'use strict';
// Character painting.
//
// Body parts are flat cel shapes drawn in depth order into an offscreen layer. Then, for the whole
// silhouette at once: a tinted copy stamped at eight offsets makes the outline, and a shade side
// and a rim side are baked in with source-atop. Accents (eyes, blade edge) go on last.
// This is the approach Chalice shipped. Never use ctx.filter or shadowBlur here: both cost far too
// much on a software-rendered canvas.

const STYLES = {
  // A. Ink and ember: dark cel-shaded bodies, glow kept to accents.
  A: {
    name: 'Ink and ember',
    outline: '#020309', ol: 2.0,
    skin: '#141a2b', hair: '#090c16', hairLit: '#1f2a4a',
    coat: '#111523', coatLit: '#1d2338', coatIn: '#2a1f4a', trim: '#2b3d75', belt: '#07080e',
    pants: '#0d0f19', pantsLit: '#181c2c', boot: '#06070c', glove: '#0a0c15',
    scarf: '#171e38', scarfLit: '#2a3566',
    grip: '#0a0b12', guard: '#2c3550', steel: '#252d42', steelLit: '#3a4562',
    edge: '#cfe2ff', edgeGlow: '#5f8dff', eye: '#7fd8ff', eyeGlow: true, eyeWhite: null,
    shade: 'rgba(0,0,0,0.45)', rim: 'rgba(118,160,255,0.95)',
    smear: '#5f6dff', smearEdge: '#e8f0ff', smearBlend: 'lighter', smearA: 0.38,
    ghost: '#3f63ff',
  },
  // B. Full cel anime: coloured characters, flat colour and bold lines, glow only on magic.
  B: {
    name: 'Cel anime',
    outline: '#120f1a', ol: 1.8,
    skin: '#f0c9a8', hair: '#1d1d2a', hairLit: '#3e4260',
    coat: '#1c2132', coatLit: '#2f3852', coatIn: '#8c2433', trim: '#4a76e8', belt: '#3b2a22',
    pants: '#262a36', pantsLit: '#383d4d', boot: '#151519', glove: '#1b1b22',
    scarf: '#b8303d', scarfLit: '#df5560',
    grip: '#2a1d18', guard: '#8b93a8', steel: '#9aa6bd', steelLit: '#e3ebfb',
    edge: '#ffffff', edgeGlow: null, eye: '#2d5fd6', eyeGlow: false, eyeWhite: '#ffffff',
    shade: 'rgba(36,18,64,0.34)', rim: 'rgba(255,246,232,0.9)',
    smear: '#bfe6ff', smearEdge: '#ffffff', smearBlend: 'source-over', smearA: 0.42,
    ghost: '#8fd2ff',
  },
};
const LIGHT = { x: -0.6, y: -0.8 }; // screen direction the light comes from

// ---------------------------------------------------------------- drawing primitives

function hull(pts) {
  const p = pts.slice().sort((a, b) => a.x - b.x || a.y - b.y);
  if (p.length < 3) return p;
  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  up.pop(); lo.pop();
  return lo.concat(up);
}

function polyFill(g, pts, color) {
  if (pts.length < 3) return;
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
  g.closePath();
  g.fill();
  g.strokeStyle = color; g.lineWidth = 1.2; g.lineJoin = 'round';
  g.stroke();
}

function circ(g, p, r, color) {
  g.fillStyle = color;
  g.beginPath(); g.arc(p.x, p.y, r, 0, TAU); g.fill();
}

function strokePath(g, pts, w, color) {
  g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
  g.stroke();
}

// Tapered capsule from a to b. `lit`: a thin lighter strip on the side facing the light.
function limb(g, a, b, w0, w1, color, lit) {
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 0.001, nx = -dy / L, ny = dx / L;
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(a.x + nx * w0 / 2, a.y + ny * w0 / 2);
  g.lineTo(b.x + nx * w1 / 2, b.y + ny * w1 / 2);
  g.lineTo(b.x - nx * w1 / 2, b.y - ny * w1 / 2);
  g.lineTo(a.x - nx * w0 / 2, a.y - ny * w0 / 2);
  g.closePath(); g.fill();
  g.beginPath(); g.arc(a.x, a.y, w0 / 2, 0, TAU); g.fill();
  g.beginPath(); g.arc(b.x, b.y, w1 / 2, 0, TAU); g.fill();
  if (lit) {
    const sd = nx * LIGHT.x + ny * LIGHT.y > 0 ? 1 : -1;
    g.strokeStyle = lit; g.lineCap = 'round';
    g.lineWidth = Math.min(w0, w1) * 0.3;
    g.beginPath();
    g.moveTo(a.x + nx * sd * w0 * 0.24, a.y + ny * sd * w0 * 0.24);
    g.lineTo(b.x + nx * sd * w1 * 0.24, b.y + ny * sd * w1 * 0.24);
    g.stroke();
  }
}

function tri(g, a, b, c, color) {
  g.fillStyle = color;
  g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.closePath(); g.fill();
}

// ---------------------------------------------------------------- the body

// Paints the biped from solved joints J into g, whose origin is the ground point under the body.
// Returns the accents to draw after outline and shading.
function paintBiped(g, J, pal) {
  const R = J.root;
  const P = j => ({ x: j.x - R.x, y: (j.y - R.y) * TILT - j.u });
  const PA = arr => arr.map(P);
  const D = (...js) => { let s = 0; for (const j of js) s += j.y; return s / js.length; };
  const acc = { eyes: [], blade: null, bladeFront: false };
  const items = [];

  const leg = s => () => {
    const hip = P(J['hip' + s]), kn = P(J['kn' + s]), an = P(J['an' + s]), toe = P(J['toe' + s]);
    limb(g, hip, kn, 11.5, 9.5, pal.pants, pal.pantsLit);
    limb(g, kn, an, 9.5, 7.5, pal.pants, pal.pantsLit);
    const mid = { x: lerp(kn.x, an.x, 0.42), y: lerp(kn.y, an.y, 0.42) };
    limb(g, mid, an, 10, 8.8, pal.boot);
    limb(g, an, toe, 8.4, 6, pal.boot);
  };

  const arm = s => () => {
    const sh = P(J['sh' + s]), el = P(J['el' + s]), ha = P(J['ha' + s]);
    limb(g, sh, el, 11, 8.8, pal.coat, pal.coatLit);
    limb(g, el, ha, 8.8, 7.6, pal.coat, pal.coatLit);
    const cuff = { x: lerp(el.x, ha.x, 0.74), y: lerp(el.y, ha.y, 0.74) };
    limb(g, cuff, ha, 9, 8.4, pal.trim);
    circ(g, ha, 4.4, pal.glove);
  };

  const skirt = () => {
    const pts = [P(J.wsL), ...PA(J.tailL), ...PA(J.tailR).reverse(), P(J.wsR)];
    polyFill(g, pts, pal.coat);
    strokePath(g, PA(J.tailL.slice(1)), 1.6, pal.coatIn);
    strokePath(g, PA(J.tailR.slice(1)), 1.6, pal.coatIn);
  };

  const torso = () => {
    polyFill(g, hull(PA([J.chL, J.chR, J.chF, J.chB, J.wsL, J.wsR, J.wsF, J.wsB])), pal.coat);
    // a lighter plane over the shoulders, on the side toward the light
    polyFill(g, hull(PA([J.chL, J.chR, J.colL, J.colR])), pal.coatLit);
    const front = J.chF.y - J.chB.y > -3;
    if (front) strokePath(g, PA([J.colF, J.wsF]), 1.6, pal.trim);
    strokePath(g, PA([J.wsL, front ? J.wsF : J.wsB, J.wsR]), 2.6, pal.belt);
    polyFill(g, hull(PA([J.colL, J.colR, J.colB, J.colF])), pal.coatLit);
  };

  const headF = () => {
    const aH = J.aH, r = BODY.headR;
    const H = (f, s, u) => P(V.at(J.head, aH, f, s, u));
    const h = P(J.head);
    limb(g, P(J.neck), h, 6.5, 6.5, pal.skin);
    circ(g, h, r, pal.skin);
    // hair: a mass over the back and top of the head, then spikes swept back
    const tipT = P(J.hair[J.hair.length - 1]), tipM = P(J.hair[1]);
    circ(g, H(-3.5, 0, 3.5), r + 0.6, pal.hair);
    tri(g, H(-2, -6, 7), H(-6, 0, 10), H(-13, -7, 2), pal.hair);
    tri(g, H(-6, 0, 10), H(-2, 6, 7), H(-13, 7, 2), pal.hair);
    tri(g, H(-5, -3.5, 8), H(-5, 3.5, 8), tipT, pal.hair);
    tri(g, H(-4, -2, 5), H(-4, 2, 5), tipM, pal.hair);
    tri(g, H(0, -7.5, 7), H(2, 0, 11), H(-4, -12.5, 3), pal.hair);
    tri(g, H(0, 7.5, 7), H(2, 0, 11), H(-4, 12.5, 3), pal.hair);
    tri(g, H(-2, -4, 10), H(-2, 4, 10), H(-8, 0, 16), pal.hair);
    // face, only from the front and sides
    const faceSide = Math.sin(aH) > -0.45;
    if (faceSide) {
      for (const k of ['eyeL', 'eyeR']) {
        if (J[k].y - J.head.y < -2) continue;
        const e = P(J[k]);
        if (pal.eyeWhite) {
          g.fillStyle = pal.eyeWhite; g.beginPath(); g.ellipse(e.x, e.y, 1.7, 1.9, 0, 0, TAU); g.fill();
          g.fillStyle = pal.eye; g.beginPath(); g.ellipse(e.x, e.y + 0.2, 1.1, 1.5, 0, 0, TAU); g.fill();
          g.fillStyle = '#0a0a12'; g.fillRect(e.x - 0.5, e.y - 0.3, 1, 1.2);
        } else {
          g.fillStyle = '#04060c'; g.fillRect(e.x - 1.6, e.y - 0.8, 3.2, 1.6);
        }
        acc.eyes.push(e);
      }
      tri(g, H(4, -6.5, 7), H(6, 0, 8.5), H(10, -5, -1.5), pal.hair);
      tri(g, H(5, -1, 8.5), H(6, 6, 7), H(10, 3.5, -2.5), pal.hair);
      tri(g, H(6, -3, 8.5), H(6, 3, 8.5), H(11, -0.5, -3.5), pal.hair);
    }
    // one highlight band across the hair, on the side toward the light
    g.strokeStyle = pal.hairLit; g.lineWidth = 1.3; g.lineCap = 'round';
    const c = H(-3.5, 0, 3.5);
    g.beginPath(); g.arc(c.x, c.y, r - 1.5, Math.PI * 1.05, Math.PI * 1.45); g.stroke();
  };

  const scarf = () => {
    const pts = PA(J.scarf);
    for (let i = 0; i < pts.length - 1; i++) {
      limb(g, pts[i], pts[i + 1], 6.5 - i * 0.9, 6.5 - (i + 1) * 0.9, pal.scarf, pal.scarfLit);
    }
  };

  const weapon = () => {
    const gd = P(J.guard), tp = P(J.tip), pm = P(J.pommel);
    limb(g, pm, gd, 3.4, 3.4, pal.grip);
    circ(g, pm, 2.5, pal.guard);
    limb(g, P(J.gL), P(J.gR), 3.2, 3.2, pal.guard);
    const dx = tp.x - gd.x, dy = tp.y - gd.y, L = Math.hypot(dx, dy) || 0.001;
    const nx = -dy / L, ny = dx / L, w = 2.8;
    const m = { x: gd.x + dx * 0.86, y: gd.y + dy * 0.86 };
    polyFill(g, [
      { x: gd.x + nx * w, y: gd.y + ny * w }, { x: m.x + nx * w * 0.85, y: m.y + ny * w * 0.85 }, tp,
      { x: m.x - nx * w * 0.85, y: m.y - ny * w * 0.85 }, { x: gd.x - nx * w, y: gd.y - ny * w },
    ], pal.steel);
    // the half of the blade facing the light
    const sd = nx * LIGHT.x + ny * LIGHT.y > 0 ? 1 : -1;
    g.fillStyle = pal.steelLit;
    g.beginPath();
    g.moveTo(gd.x, gd.y); g.lineTo(gd.x + nx * w * sd, gd.y + ny * w * sd);
    g.lineTo(m.x + nx * w * 0.85 * sd, m.y + ny * w * 0.85 * sd); g.lineTo(tp.x, tp.y);
    g.closePath(); g.fill();
    acc.blade = { gd, tp, nx: nx * sd, ny: ny * sd, w };
  };

  items.push({ d: D(J.knL, J.anL), f: leg('L') }, { d: D(J.knR, J.anR), f: leg('R') });
  items.push({ d: D(...J.tailL, ...J.tailR) - 3, f: skirt });
  items.push({ d: D(J.pel, J.chest), f: torso, torso: true });
  items.push({ d: D(J.elL, J.haL) + 0.2, f: arm('L') }, { d: D(J.elR, J.haR) + 0.2, f: arm('R') });
  items.push({ d: J.head.y + 0.6, f: headF, head: true });
  items.push({ d: D(...J.scarf) - 0.5, f: scarf });
  items.push({ d: D(J.grip, J.tip) + 0.4, f: weapon, weapon: true });
  items.sort((a, b) => a.d - b.d);

  // The blade never covers the face.
  const hi = items.findIndex(i => i.head), wi = items.findIndex(i => i.weapon);
  if (wi > hi && segDist(P(J.head), P(J.guard), P(J.tip)) < BODY.headR + 2) {
    const [h] = items.splice(hi, 1);
    items.splice(wi, 0, h);
  }
  acc.bladeFront = items.findIndex(i => i.weapon) > items.findIndex(i => i.torso);
  for (const it of items) it.f();
  return acc;
}

function paintAccents(g, acc, pal) {
  const b = acc.blade;
  if (b && acc.bladeFront) {
    const ex = b.nx * b.w * 0.7, ey = b.ny * b.w * 0.7;
    if (pal.edgeGlow) {
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.45;
      strokePath(g, [{ x: b.gd.x + ex, y: b.gd.y + ey }, b.tp], 3.2, pal.edgeGlow);
      g.restore();
    }
    strokePath(g, [{ x: b.gd.x + ex, y: b.gd.y + ey }, b.tp], 0.9, pal.edge);
  }
  if (pal.eyeGlow) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const e of acc.eyes) { glow(g, e.x, e.y, 5, pal.eye, 0.9); g.fillStyle = '#e8fbff'; g.fillRect(e.x - 1.1, e.y - 0.5, 2.2, 1); }
    g.restore();
  }
}

// ---------------------------------------------------------------- the layer pipeline

const CharLayer = { body: null, tmp: null, out: null, ghosts: [], gi: 0 };
const BOX = { w: 260, h: 300, ox: 130, oy: 262 }; // character box in world units; origin = ground under the body
const DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.71, 0.71], [-0.71, 0.71], [0.71, -0.71], [-0.71, -0.71]];

function mkLayer() { const c = document.createElement('canvas'); return { c, g: c.getContext('2d') }; }

function resetG(g) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }

// dst = src's silhouette filled with one colour
function tintInto(dst, src, color, W, H) {
  const g = dst.g;
  resetG(g); g.clearRect(0, 0, W, H);
  g.drawImage(src.c, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over';
}

// opts: scale (device pixels per world unit), outline (default true), alpha, ghost (capture an
// afterimage; ghostColor, ghostLife and ghostTag override the defaults)
function renderBiped(ctx, J, styleKey, opts = {}) {
  const pal = STYLES[styleKey] || STYLES.A;
  const s = clamp(opts.scale || 1, 0.6, 3.2);
  const W = Math.ceil(BOX.w * s), H = Math.ceil(BOX.h * s);
  if (!CharLayer.body) { CharLayer.body = mkLayer(); CharLayer.tmp = mkLayer(); CharLayer.out = mkLayer(); }
  const { body, tmp, out } = CharLayer;
  for (const L of [body, tmp, out]) if (L.c.width !== W || L.c.height !== H) { L.c.width = W; L.c.height = H; }

  const g = body.g;
  resetG(g); g.clearRect(0, 0, W, H);
  g.setTransform(s, 0, 0, s, BOX.ox * s, BOX.oy * s);
  const acc = paintBiped(g, J, pal);

  let src = body;
  if (opts.outline !== false) {
    tintInto(tmp, body, pal.outline, W, H);
    const o = out.g;
    resetG(o); o.clearRect(0, 0, W, H);
    const d = pal.ol * s;
    for (const [ax, ay] of DIRS8) o.drawImage(tmp.c, ax * d, ay * d);
    // shade on the side away from the light, rim on the side toward it, on the body only
    tintInto(tmp, body, pal.shade, W, H);
    tmp.g.globalCompositeOperation = 'destination-out';
    tmp.g.drawImage(body.c, LIGHT.x * 5 * s, LIGHT.y * 5 * s);
    resetG(g); g.globalCompositeOperation = 'source-atop'; g.drawImage(tmp.c, 0, 0);
    tintInto(tmp, body, pal.rim, W, H);
    tmp.g.globalCompositeOperation = 'destination-out';
    tmp.g.drawImage(body.c, -LIGHT.x * 1.6 * s, -LIGHT.y * 1.6 * s);
    resetG(g); g.globalCompositeOperation = 'source-atop'; g.drawImage(tmp.c, 0, 0);
    resetG(g);
    o.drawImage(body.c, 0, 0);
    src = out;
  }
  src.g.setTransform(s, 0, 0, s, BOX.ox * s, BOX.oy * s);
  paintAccents(src.g, acc, pal);
  resetG(src.g);

  const dx = J.root.x - BOX.ox, dy = J.root.y * TILT - BOX.oy;
  const prevA = ctx.globalAlpha;
  const a = opts.alpha === undefined ? 1 : opts.alpha;
  if (a > 0) {
    ctx.globalAlpha = prevA * a;
    ctx.drawImage(src.c, 0, 0, W, H, dx, dy, BOX.w, BOX.h);
    ctx.globalAlpha = prevA;
  }

  if (opts.ghost) captureGhost(src, opts.ghostColor || pal.ghost, W, H, dx, dy, opts.ghostTag, opts.ghostLife || 0.25);
}

// Afterimage: a flat-tinted copy of this frame's silhouette that fades out.
function captureGhost(src, color, W, H, dx, dy, tag, life) {
  const pool = CharLayer.ghosts;
  if (pool.length < 16) pool.push(mkLayer());
  const L = pool[CharLayer.gi++ % pool.length];
  if (L.c.width < W || L.c.height < H) { L.c.width = W; L.c.height = H; }
  const g = L.g;
  resetG(g); g.clearRect(0, 0, L.c.width, L.c.height);
  g.drawImage(src.c, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over';
  FX.ghosts = FX.ghosts.filter(x => x.img !== L.c);
  FX.ghosts.push({ img: L.c, pw: W, ph: H, dx, dy, w: BOX.w, h: BOX.h, life, max: life, tag });
}

// Weapon smear: a crescent between the tip's recent path and a line 42% down the blade, with a
// hard bright edge and a tail that tapers with age. Drawn only when the tip has really travelled.
function drawSmear(ctx, samples, styleKey, now) {
  if (samples.length < 3) return;
  const pal = STYLES[styleKey] || STYLES.A;
  const pts = samples.map(s => ({
    tx: s.tip.x, ty: s.tip.y * TILT - s.tip.u, ix: s.inner.x, iy: s.inner.y * TILT - s.inner.u,
    k: 1 - clamp((now - s.t) / 0.11, 0, 1),
  }));
  let travel = 0;
  for (let i = 1; i < pts.length; i++) travel += Math.hypot(pts[i].tx - pts[i - 1].tx, pts[i].ty - pts[i - 1].ty);
  if (travel < 46) return;
  ctx.save();
  ctx.globalCompositeOperation = pal.smearBlend;
  ctx.fillStyle = pal.smear;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    ctx.globalAlpha = Math.min(a.k, b.k) * pal.smearA;
    ctx.beginPath();
    ctx.moveTo(a.tx, a.ty); ctx.lineTo(b.tx, b.ty); ctx.lineTo(b.ix, b.iy); ctx.lineTo(a.ix, a.iy);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = pal.smearEdge; ctx.lineCap = 'round';
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    ctx.globalAlpha = Math.min(1, b.k * 1.2);
    ctx.lineWidth = 0.5 + 2.2 * b.k;
    ctx.beginPath(); ctx.moveTo(a.tx, a.ty); ctx.lineTo(b.tx, b.ty); ctx.stroke();
  }
  ctx.restore();
}

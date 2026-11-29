'use strict';
// Wolves, their shadows and Ashfang, as detailed monster sprites in eight facings.
//
// The pose is turned to the nearest facing, then the body is sculpted: each muscle (shoulder, ribs,
// haunch, forearm…) is a rounded mass with its own depth. Masses are merged by depth, lit with a hard
// gloss, creased with dark where one passes behind another, and cut down to a short ramp of tones.
// Fur (mane, ruff, crest, tail, belly) is drawn over that strand by strand. Heads are designed view
// by view so the face always reads.

// Ramps run from darkest to lightest.
const BEAST_PAL = {
  A: {
    // lean and rust-brown
    foe: {
      hide: ['#1c1014', '#3a2426', '#5e3c38', '#86594a', '#ae7e60', '#d6a87c', '#fae2b0'],
      belly: ['#2e2224', '#5a4640', '#8c7460', '#c0a683', '#ead8b0'],
      fur: ['#1a1014', '#38272a', '#5e463e', '#8e6e56', '#c4a078', '#f4deb0'],
      eye: '#ffe23c', glow: '#ff8a2a',
    },
    // the armoured brute: slate hide, bone plates down the spine
    brute: {
      hide: ['#0d1218', '#1b2730', '#2f4350', '#4b6672', '#749296', '#a8c2b8', '#e8f4dc'],
      belly: ['#22262c', '#454c50', '#74787a', '#a8a69c', '#dcd6c0'],
      fur: ['#10151c', '#26313c', '#445562', '#6e838a', '#a4b6b0', '#e0ead4'],
      spike: ['#3a2a26', '#6e5646', '#a88c6c', '#dcc498', '#fff2cc'], eye: '#ff6a3a', glow: '#ff4a2a',
    },
    // the howler: pale hide under a blood-red mane
    howler: {
      hide: ['#1a1218', '#352630', '#58424e', '#82666e', '#ac8e8e', '#d4bcae', '#fbeccf'],
      belly: ['#33282c', '#62504e', '#96827a', '#c8b4a0', '#f0e2c6'],
      fur: ['#26080f', '#561420', '#8e2628', '#c44a36', '#ec8452', '#ffcc8e'],
      eye: '#ffe23c', glow: '#ff6a2a',
    },
    // a shadow: a smooth, dark body whose fur has turned to black flame
    shadow: {
      hide: SHADE.body, face: ['#080518', '#1a1446', '#30287a', '#5048ae', '#7a72d8', '#b0aaf6', '#f0f0ff'], belly: ['#05030f', '#0c0826', '#171142', '#2a2270', '#4a42a8'],
      fur: ['#080318', '#120a34', '#21124e', '#3c2288', '#6a48e0', '#b49cff'],
      spike: ['#0a0522', '#20124e', '#48309a', '#8468ea', '#d8ccff'], eye: '#f0ffff', glow: '#8a9cff', burn: true,
    },
    // Ashfang: scorched black hide, burning mane
    boss: {
      hide: ['#0b0609', '#1c1013', '#341f20', '#54352e', '#80543e', '#ba8554', '#f8d08a'],
      belly: ['#1c1214', '#3c2a28', '#68503f', '#9c7c5a', '#d4b480'],
      fur: ['#240608', '#5e1208', '#a42a0c', '#e0581a', '#ff9a3a', '#ffe08a'],
      spike: ['#0c0a0e', '#221c22', '#443a40', '#786a6c', '#c8b4a4'], eye: '#fff07a', glow: '#ff9a30', ember: '#ffc060',
    },
    carcass: {
      hide: ['#151012', '#2c2224', '#4a3c3a', '#6c5a52', '#8e7a6c', '#b09c88', '#d2c2a8'],
      belly: ['#2c1c1c', '#5a2c28', '#8c4438', '#ac7460', '#c8a488'],
      fur: ['#1a1416', '#382e2e', '#5a4c48', '#7e6e64', '#a29282', '#c8baa2'],
      eye: null, glow: null,
    },
  },
};
// B. Cel anime: the same beasts, one step brighter
BEAST_PAL.B = {};
for (const k in BEAST_PAL.A) {
  const P = BEAST_PAL.A[k], up = r => r && r.map((h, i) => (i ? rgbHex(mixRGB(hexRGB(h), [255, 236, 224], 0.13)) : h));
  BEAST_PAL.B[k] = { ...P, hide: up(P.hide), belly: up(P.belly), fur: up(P.fur), spike: up(P.spike) };
}

// ---------------------------------------------------------------- sculpting

// Depth, brightness and material for each art pixel of the group of masses being built.
// b is the box the group covers.
// rough: how much short fur shows on the hide.
const SC = { z: null, v: null, m: null, mats: [], b: [0, 0, -1, -1], rough: 1 };
const SCL = (() => { const l = [-0.5, -0.66, 0.56], n = Math.hypot(...l); return l.map(v => v / n); })();
const SCH = (() => { const h = [SCL[0], SCL[1], SCL[2] + 1], n = Math.hypot(...h); return h.map(v => v / n); })();

function scBegin(mats) {
  if (!SC.z) { SC.z = new Float32Array(PR.SW * PR.SH); SC.v = new Float32Array(PR.SW * PR.SH); SC.m = new Uint8Array(PR.SW * PR.SH); SC.z.fill(-1e6); }
  const [x0, y0, x1, y1] = SC.b;
  for (let y = y0; y <= y1; y++) { const o = y * PR.SW; SC.z.fill(-1e6, o + x0, o + x1 + 1); SC.m.fill(0, o + x0, o + x1 + 1); }
  SC.mats = mats; SC.b = [PR.SW, PR.SH, -1, -1];
}

// A rounded mass from a to b ({x, y, z}: art pixels, z toward the viewer), radii ra and rb.
function scMass(a, b, ra, rb, mat = 1, gloss = 1) {
  ra = Math.max(ra, 0.6); rb = Math.max(rb, 0.6);
  const ax = a.x - PR.ox, ay = a.y - PR.oy, dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy || 1e-6, rm = Math.max(ra, rb);
  const [x0, y0, x1, y1] = prBox(Math.min(a.x, b.x) - rm, Math.min(a.y, b.y) - rm, Math.max(a.x, b.x) + rm, Math.max(a.y, b.y) + rm), B = SC.b;
  if (x0 > x1 || y0 > y1) return;
  B[0] = Math.min(B[0], x0); B[1] = Math.min(B[1], y0); B[2] = Math.max(B[2], x1); B[3] = Math.max(B[3], y1);
  const Z = SC.z, Vv = SC.v, Mm = SC.m, SW = PR.SW, az = a.z, dz = b.z - a.z, dr = rb - ra, front = Math.max(az, b.z) + rm;
  const lx = SCL[0], ly = SCL[1], lz = SCL[2], hx = SCH[0], hy = SCH[1], hz = SCH[2], k = 1 / L2, shine = 0.27 * gloss;
  for (let y = y0; y <= y1; y++) {
    const py = y + 0.5 - ay, row = y * SW;
    for (let x = x0; x <= x1; x++) {
      const i = row + x;
      if (Z[i] >= front) continue;   // something nearer is already here
      const px = x + 0.5 - ax;
      let t = (px * dx + py * dy) * k; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const r = ra + dr * t, ex = px - dx * t, ey = py - dy * t, e2 = ex * ex + ey * ey, rr = r * r;
      if (e2 > rr) continue;
      const nz = Math.sqrt(1 - e2 / rr), z = az + dz * t + nz * r;
      if (z <= Z[i]) continue;
      const nx = ex / r, ny = ey / r;
      let dif = nx * lx + ny * ly + nz * lz, sp = nx * hx + ny * hy + nz * hz;
      if (dif < 0) dif = 0;
      if (sp > 0) { sp *= sp; sp *= sp; sp *= sp; sp *= sp; } else sp = 0;   // to the 16th
      // light from above, a tight gloss, and a little light bounced back up from the floor
      Z[i] = z; Mm[i] = mat;
      Vv[i] = 0.15 + dif * dif * 0.56 + sp * shine + (ny > 0.7 && nx > 0 ? 0.1 : 0);
    }
  }
}

// Turns the group into pixels over what is already drawn, with a dark crease where one mass passes
// behind another.
function scFlush(crease = 1) {
  const { w, h, SW } = PR, { z, v, m, b: box } = SC;
  prPart();
  for (let y = Math.max(0, box[1] - 1); y <= Math.min(h - 1, box[3] + 1); y++) {
    for (let x = Math.max(0, box[0] - 1); x <= Math.min(w - 1, box[2] + 1); x++) {
      const i = y * SW + x;
      if (!m[i]) {
        // a dark line round the whole group where it covers something else
        if (PR.id[i] && PR.id[i] !== PR.cur && ((x > 0 && m[i - 1]) || (x < w - 1 && m[i + 1]) || (y > 0 && m[i - SW]) || (y < h - 1 && m[i + SW]))) PR.col[i] = SC.mats[1][0];
        continue;
      }
      let d = 0, q;
      const zi = z[i];
      if (m[i - 1] && (q = z[i - 1] - zi) > d) d = q;
      if (m[i + 1] && (q = z[i + 1] - zi) > d) d = q;
      if (m[i - SW] && (q = z[i - SW] - zi) > d) d = q;
      if (m[i + SW] && (q = z[i + SW] - zi) > d) d = q;
      // short fur: fine flecks that follow the slope of the hide
      let b = v[i] + (hash2((x + (y >> 1)) >> 1, y, 23) - 0.5) * 0.15 * SC.rough;
      if (d > 2.4 * crease) b = Math.min(b * 0.45, 0.16); else if (d > 1.3 * crease) b *= 0.72;
      const R = SC.mats[m[i]], n = R.length;
      PR.col[i] = R[clamp(Math.floor(b * n), 0, n - 1)]; PR.id[i] = PR.cur;
    }
  }
}

// One strand of fur: a tapering, curving stroke that lightens toward its tip and ends in a fine point.
// tone 0..1 picks where in the ramp it sits. flame: a lick of fire instead, dark until its tip, and only bright against the air: over the body it stays dark.
function furStrand(x, y, dx, dy, len, curl, R, tone, wide, flame) {
  let a = Math.atan2(dy, dx);
  const n = Math.max(2, Math.round(len)), top = R.length - 1;
  if (flame) {
    const most = len > 8 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const px = Math.floor(x) - PR.ox, py = Math.floor(y) - PR.oy, over = px > 0 && py > 0 && px < PR.w && py < PR.h && PR.col[py * PR.SW + px];
      const k = (i + 1) / n, c = R[clamp(Math.round((tone * 0.3 + k * k * k * (0.35 + tone * 0.6)) * top), 0, over ? Math.min(most, top) : top)], up = Math.abs(Math.cos(a)) > 0.7;
      prDot({ x, y }, c);
      if (k < 0.7) prDot({ x: x + (up ? 0 : 1), y: y + (up ? 1 : 0) }, c);
      if (wide > 1 && k < 0.45) prDot({ x: x + (up ? 0 : -1), y: y + (up ? -1 : 0) }, c);
      x += Math.cos(a); y += Math.sin(a); a += curl / n;
    }
    return;
  }
  for (let i = 0; i < n; i++) {
    const k = i / n, c = R[clamp(Math.round((tone * 0.75 + k * 0.35) * top), 0, top)];
    prDot({ x, y }, c);
    if (wide > 1 && k < 0.6) prDot({ x: x + (Math.abs(Math.cos(a)) > 0.7 ? 0 : 1), y: y + (Math.abs(Math.cos(a)) > 0.7 ? 1 : 0) }, R[clamp(Math.round((tone * 0.75 + k * 0.35) * top) - 1, 0, top)]);
    if (wide > 2 && k < 0.35) prDot({ x: x + (Math.abs(Math.cos(a)) > 0.7 ? 0 : -1), y: y + (Math.abs(Math.cos(a)) > 0.7 ? -1 : 0) }, R[clamp(Math.round(tone * 0.75 * top), 0, top)]);
    x += Math.cos(a); y += Math.sin(a); a += curl / n;
  }
}

const tones = (R, i) => ({ d: R[Math.max(0, i - 1)], m: R[i], l: R[Math.min(R.length - 1, i + 1)], h: R[Math.min(R.length - 1, i + 2)], sep: R[0] });

// ---------------------------------------------------------------- heads

// Coordinates are in head radii from the centre of the skull, x forward (or right), y down, z toward
// the viewer. o: flip, pitch (nose up +), jaw 0..1, ears (0 up, 1 flat), tilt, fang, st, P (packed)
function beastHead(view, c, r, o) {
  const P = { ...o.P, hide: o.P.face }, fx = o.flip ? -1 : 1, M = [null, P.hide, P.belly];
  const side = view === 'E' ? 1 : view === 'SE' || view === 'NE' ? 0.6 : 0;
  const th = -(o.pitch || 0) * side * 0.85 + (o.tilt || 0), tc = Math.cos(th), ts = Math.sin(th), lift = -(o.pitch || 0) * (1 - side) * 0.5;
  const pt = (x, y, z = 0) => ({ x: c.x + (x * tc - (y + lift * Math.max(0, y + 0.4)) * ts) * r * fx, y: c.y + (x * ts + (y + lift * Math.max(0, y + 0.4)) * tc) * r, z: z * r });
  const mass = (x, y, z, ra, x2 = x, y2 = y, z2 = z, rb = ra, mat = 1, gl = P.burn && r < 7.5 ? 0.6 : 1) => scMass(pt(x, y, z), pt(x2, y2, z2), ra * r, rb * r, mat, gl);
  const poly = (pts, R, b = 0) => prPoly(pts.map(q => pt(q[0], q[1])), R, b);
  const big = r > 7.5, ink = P.hide[0], fang = P.fang, gum = P.gum, jaw = clamp(o.jaw || 0, 0, 1), snarl = jaw > 0.1 || o.fang;
  const flat = clamp(o.ears || 0, 0, 1);
  // narrow ears, ragged at the base, that fold back
  const ear = (bx, by, tx, ty, w, near) => {
    prPart();
    const X = tx - flat * (side ? 0.55 : -Math.sign(tx) * 0.3), Y = ty + flat * 0.6, nx = -(Y - by), ny = X - bx, n = Math.hypot(nx, ny) || 1, ox = nx / n * w, oy = ny / n * w;
    poly([[bx - ox, by - oy], [bx + ox, by + oy], [X, Y]], tones(P.hide, near ? 3 : 1), 0.4);
    if (near && r > 4) prLine(pt(bx, by), pt(lerp(bx, X, 0.65), lerp(by, Y, 0.65)), P.hide[0]);
  };
  const eye = (x, y, dir) => {
    const e = pt(x, y);
    // a dark, slanted socket with a narrow burning eye in it
    const a = pt(x - 0.3 * dir, y - 0.18), b = pt(x + 0.28 * dir, y + 0.06);
    prLine({ x: a.x, y: a.y - 1 }, { x: b.x, y: b.y - 1 }, ink);
    prLine(a, b, ink);
    if (!P.eye) return;
    prDot(e, P.eye);
    if (big) { prDot({ x: e.x - dir * fx, y: e.y }, P.eye); prDot({ x: e.x + dir * fx, y: e.y }, P.eyeD); prLine({ x: e.x - 2, y: e.y + 1 }, { x: e.x + 2, y: e.y + 1 }, ink); }
    if (P.glow) o.st.glow.push({ x: Math.floor(e.x) + 0.5, y: Math.floor(e.y) + 0.5, r: 1.4 + r * 0.14, a: 0.34, c: P.glow });
  };
  const tooth = (x, y, len, w = 0.09) => {
    const q = pt(x, y), t = pt(x, y + len);
    if (big && Math.abs(len) > 0.25) prPoly([pt(x - w, y), pt(x + w, y), t], { ...tones(P.teeth, 1), l: fang, h: fang }, 0);
    else prLine(q, t, fang);
  };
  const wrinkle = (x, y, x2, y2) => { if (big) prLine(pt(x, y), pt(x2, y2), P.hide[1], true); };
  const strands = (list) => { for (const [x, y, dx, dy, len, tone] of list) { const q = pt(x, y); furStrand(q.x, q.y, dx * fx, dy, len * r, 0.3 * fx, P.hide, P.burn ? tone * 0.4 : tone, big ? 2 : 1, P.burn); } };

  if (view === 'E') {
    ear(-0.15, -0.6, -0.3, -1.35, 0.26, false);
    if (jaw > 0.1) {
      prPart();
      poly([[0.35, 0.35], [1.6, 0.42], [1.45, 0.5 + jaw * 0.85], [0.3, 0.75]], gum);
      for (const x of [0.8, 1.05, 1.3]) tooth(x, 0.56 + jaw * (x - 0.3) * 0.62, -0.2);
    }
    scBegin(M);
    mass(0.05, 0.5, -0.2, 0.36, 1.35, 0.56 + jaw * 0.85, -0.2, 0.17, 2);
    scFlush();
    if (jaw > 0.1) { tooth(1.38, 0.5 + jaw * 0.78, -0.4); }
    scBegin(M);
    mass(-0.45, 0.2, 0, 0.72); mass(-0.1, -0.1, 0.1, 0.72); mass(0, 0.32, 0.3, 0.48);
    mass(0.2, -0.26, 0.35, 0.36, 0.5, -0.12, 0.3, 0.26);
    mass(0.45, 0.06, 0.1, 0.4, 1.62, 0.2, 0.1, 0.23);
    mass(0.7, 0.3, 0.18, 0.2, 1.55, 0.38, 0.16, 0.15, 2, 0.5);
    scFlush(0.6);
    prEll(pt(1.82, 0.13), Math.max(0.8, 0.17 * r), Math.max(0.7, 0.14 * r), P.noseR);
    wrinkle(0.85, -0.12, 0.98, 0.18); wrinkle(1.08, -0.06, 1.2, 0.2);
    prLine(pt(0.45, 0.46), pt(1.7, 0.46), ink, true);
    if (snarl) { tooth(1.5, 0.46, o.fang ? 0.62 : 0.4, 0.1); if (r > 5) { tooth(1.2, 0.46, 0.2); tooth(0.95, 0.46, 0.22); tooth(0.72, 0.44, 0.18); } }
    eye(0.42, -0.1, 1);
    ear(-0.5, -0.5, -0.85, -1.45, 0.3, true);
    strands([[-0.5, 0.35, -0.8, 0.5, 0.8, 0.5], [-0.25, 0.6, -0.6, 0.8, 0.7, 0.3], [-0.6, 0.05, -1, 0.3, 0.8, 0.75], [-0.05, 0.72, -0.4, 0.9, 0.6, 0.5]]);
  } else if (view === 'SE') {
    ear(0.32, -0.62, 0.5, -1.4, 0.24, false);
    if (jaw > 0.1) {
      scBegin(M); mass(0.4, 0.75, 0, 0.3, 0.85, 1.0 + jaw * 0.6, 0.2, 0.2, 2); scFlush();
      prPart(); poly([[0.35, 0.75], [1.1, 0.8], [1.02, 0.95 + jaw * 0.55], [0.55, 0.95 + jaw * 0.5]], gum);
      tooth(0.68, 0.96 + jaw * 0.5, -0.26); tooth(0.96, 0.94 + jaw * 0.5, -0.26);
    }
    scBegin(M);
    mass(-0.3, 0.2, 0, 0.7); mass(0, -0.1, 0.1, 0.76); mass(-0.3, 0.36, 0.3, 0.44); mass(0.62, 0.26, 0.1, 0.36);
    mass(-0.02, -0.22, 0.4, 0.3, 0.25, -0.1, 0.5, 0.24); mass(0.5, -0.2, 0.35, 0.28);
    mass(0.3, 0.14, 0.4, 0.4, 0.92, 0.62, 0.9, 0.28);
    mass(0.45, 0.6, 0.5, 0.2, 0.86, 0.82, 0.75, 0.17, 2, 0.5);
    scFlush(0.6);
    prEll(pt(1.04, 0.58), Math.max(0.8, 0.18 * r), Math.max(0.7, 0.14 * r), P.noseR);
    wrinkle(0.42, 0.3, 0.6, 0.5); wrinkle(0.62, 0.14, 0.78, 0.36);
    if (snarl) { tooth(0.66, 0.9, o.fang ? 0.6 : 0.36, 0.1); tooth(1.06, 0.82, o.fang ? 0.55 : 0.32, 0.1); }
    eye(0.08, 0, 1); eye(0.66, -0.06, -1);
    ear(-0.5, -0.5, -0.75, -1.5, 0.28, true);
    strands([[-0.6, 0.3, -0.9, 0.5, 0.8, 0.6], [-0.4, 0.62, -0.6, 0.8, 0.7, 0.35], [0, 0.8, -0.2, 1, 0.5, 0.45], [-0.7, 0, -1, 0.2, 0.7, 0.8]]);
  } else if (view === 'S') {
    ear(-0.5, -0.5, -0.85, -1.42, 0.26, true); ear(0.5, -0.5, 0.85, -1.42, 0.26, true);
    if (jaw > 0.1) {
      scBegin(M); mass(0, 0.85, 0, 0.32, 0, 1.0 + jaw * 0.6, 0.2, 0.26, 2); scFlush();
      prPart(); poly([[-0.34, 0.8], [0.34, 0.8], [0.22, 0.98 + jaw * 0.55], [-0.22, 0.98 + jaw * 0.55]], gum);
      tooth(-0.17, 0.97 + jaw * 0.55, -0.26); tooth(0.17, 0.97 + jaw * 0.55, -0.26);
    }
    scBegin(M);
    mass(0, -0.1, 0, 0.78); mass(-0.52, 0.24, 0.1, 0.42); mass(0.52, 0.24, 0.1, 0.42);
    mass(-0.4, -0.2, 0.4, 0.28, -0.16, -0.06, 0.5, 0.22); mass(0.4, -0.2, 0.4, 0.28, 0.16, -0.06, 0.5, 0.22);
    mass(0, 0.08, 0.5, 0.32, 0, 0.68, 1, 0.3);
    mass(-0.18, 0.74, 0.8, 0.2, -0.18, 0.74, 0.8, 0.2, 2, 0.5); mass(0.18, 0.74, 0.8, 0.2, 0.18, 0.74, 0.8, 0.2, 2, 0.5);
    scFlush(0.6);
    prEll(pt(0, 0.6), Math.max(0.9, 0.2 * r), Math.max(0.7, 0.14 * r), P.noseR);
    wrinkle(-0.2, 0.24, 0, 0.32); wrinkle(0.2, 0.24, 0, 0.32); wrinkle(-0.24, 0.4, 0, 0.46); wrinkle(0.24, 0.4, 0, 0.46);
    if (snarl) { tooth(-0.26, 0.88, o.fang ? 0.66 : 0.36, 0.1); tooth(0.26, 0.88, o.fang ? 0.66 : 0.36, 0.1); }
    eye(-0.38, 0, 1); eye(0.38, 0, -1);
    strands([[-0.7, 0.2, -0.9, 0.6, 0.75, 0.6], [0.7, 0.2, 0.9, 0.6, 0.75, 0.4], [-0.55, 0.55, -0.6, 0.9, 0.6, 0.4], [0.55, 0.55, 0.6, 0.9, 0.6, 0.3]]);
  } else {
    const ne = view === 'NE';
    if (ne) {
      scBegin(M);
      if (jaw > 0.1) mass(0.4, 0.25, -0.5, 0.26, 1.15, 0.25 + jaw * 0.5, -0.5, 0.15, 2);
      mass(0.4, -0.1, -0.4, 0.38, 1.3, -0.2, -0.6, 0.22);
      scFlush();
      prEll(pt(1.48, -0.28), Math.max(0.8, 0.16 * r), Math.max(0.7, 0.13 * r), P.noseR);
    }
    scBegin(M);
    mass(0, -0.05, 0, 0.8); mass(-0.1, 0.4, 0.2, 0.7); mass(-0.5, 0.2, 0, 0.4); mass(0.5, 0.2, 0, 0.4);
    scFlush(0.7);
    if (ne) { ear(0.3, -0.5, 0.35, -1.4, 0.26, true); ear(-0.45, -0.48, -0.65, -1.45, 0.28, true); }
    else { ear(-0.48, -0.45, -0.8, -1.4, 0.28, true); ear(0.48, -0.45, 0.8, -1.4, 0.28, true); }
    strands([[-0.3, 0.1, -0.2, 1, 0.7, 0.6], [0, 0, 0, 1, 0.8, 0.8], [0.3, 0.1, 0.2, 1, 0.7, 0.45], [-0.6, 0.3, -0.7, 0.8, 0.6, 0.5], [0.6, 0.3, 0.7, 0.8, 0.6, 0.35]]);
  }
}

// ---------------------------------------------------------------- bodies

function beastColors(P) {
  if (P.pk) return P.pk;
  const K = {};
  for (const n of ['hide', 'belly', 'fur', 'spike', 'face']) if (P[n]) K[n] = packRamp(P[n]);
  K.face = K.face || K.hide;
  K.teeth = packRamp(P.burn ? ['#3a2a90', '#9c90ec', '#eceaff'] : ['#7a6650', '#d8c8a4', '#fff8e0']); K.fang = PK(P.burn ? '#eceaff' : '#fff8e0');
  K.claw = P.burn ? [PK('#6a60d0'), PK('#2a2270')] : [K.fang, K.teeth[1]];
  K.gum = P.burn ? { ...solid('#5a34d8'), sep: PK('#1a0c50') } : { ...solid('#8a1c22'), sep: PK('#3a0a10') };
  K.noseR = { d: PK('#0c080c'), m: PK('#1c151a'), l: PK('#4c444c'), h: PK('#8c848c'), sep: PK('#0c080c') };
  K.eye = P.eye ? PK(P.eye) : 0; K.eyeD = P.eye ? PK(rgbHex(mixRGB(hexRGB(P.eye), P.burn ? [70, 60, 220] : [160, 40, 10], 0.5))) : 0;
  K.glow = P.glow;
  return (P.pk = K);
}

function beastFrame(st, J, P, f, opts) {
  const K = beastColors(P), S = ART_S * f.grow, sz = f.size, k = S * sz, B = opts.bulk || 1, o = J.root;
  const rc = Math.cos(f.turn), rn = Math.sin(f.turn);
  // ground units around the anchor, turned to the facing
  const W = j => { const x = j.x - o.x, y = j.y - o.y; return { x: x * rc - y * rn, y: x * rn + y * rc, u: j.u - o.u }; };
  const T = {};
  for (const q of ['hip', 'sho', 'neckBase', 'head', 'nose', 'hinge', 'jawTip']) T[q] = W(J[q]);
  const dir = v => ({ x: v.x * rc - v.y * rn, y: v.x * rn + v.y * rc, u: v.u });
  const F = dir(J.fwd), U = dir(J.up), arch = J.bend ? J.bend.x : 0, hackle = J.bend ? clamp(J.bend.y, 0, 1.4) : 0;
  const coat = J.coat ? dir(J.coat) : { x: 0, y: 0, u: 0 };
  const D = { x: U.y * F.u - U.u * F.y, y: U.u * F.x - U.x * F.u, u: U.x * F.y - U.y * F.x };   // toward one side
  const at = (j, fw, up, sd = 0) => ({
    x: j.x + (F.x * fw + U.x * up + D.x * sd) * sz, y: j.y + (F.y * fw + U.y * up + D.y * sd) * sz, u: j.u + (F.u * fw + U.u * up + D.u * sd) * sz,
  });
  // To the sprite. Seen head-on or from behind, a long body is drawn shorter than it really is.
  const FS_ = 0.46, Q = j => ({ x: j.x * S, y: (j.y * FS_ - j.u) * S, z: (j.y + j.u * FS_) * S * 0.9 });
  const facing = v => v.y + v.u * FS_;                  // above 0: turned toward the viewer
  const big = k > 1.25, c = Math.cos(f.dB * DIR_ANG), n = Math.sin(f.dB * DIR_ANG), lying = U.u < 0.5;
  const reach = 50 * k + 10;
  prBegin(-reach, -reach - 14 * k, reach, reach * 0.8 + 6);
  st.glow = [];
  SC.rough = P.burn ? 0.3 : 1;   // a shadow is smooth: shape, not surface

  // fur is gathered first, then drawn behind or in front of the body by which way it faces
  const back = [], front = [];
  const fur = (p, v, len, tone, R = K.fur, wide = 1, curl = 0) => {
    v = { ...v, x: v.x + coat.x, y: v.y + coat.y, u: v.u + coat.u };
    const a = Q(p), b = Q({ x: p.x + v.x, y: p.y + v.y, u: p.u + v.u });
    const dx = b.x - a.x, dy = b.y - a.y;
    // a shadow's fur is fire, so it always curls upward
    (facing(v.nr || v) < -0.12 ? back : front).push({ a, dx, dy, len: len * k, tone, R, wide, curl: P.burn ? -Math.sign(dx) * (0.25 + tone * 0.35) : curl, z: a.z });
  };
  const draw = list => { list.sort((p, q) => p.z - q.z); prPart(); for (const q of list) furStrand(q.a.x, q.a.y, q.dx, q.dy, q.len, q.curl, q.R, q.tone, q.wide, P.burn); };
  const wave = P.burn ? i => 0.16 + Math.sin(f.tick * 0.8 + i * 1.7) * 0.32 : i => Math.sin(f.tick * 0.7 + i * 1.7) * 0.18;

  // the spine bends between the hips and the shoulders
  const spine = t => at(V.lerp(T.hip, T.sho, t), 0, arch * Math.sin(Math.PI * clamp(t, 0, 1)));
  const loin = spine(0.38), rib = spine(0.72);

  // the mane or ruff: rings of strands from the withers to the back of the skull
  const full = !!opts.mane, rings = full ? 7 : 4, per = full ? (big ? 22 : 15) : (big ? 14 : 9), mL = full ? 13 : 7.5;
  for (let i = 0; i < rings; i++) {
    const t = i / (rings - 1), m = V.lerp(at(T.sho, full ? -3.5 : 0, 2.5), at(T.head, -2.2, 0.2), t), rad = lerp(full ? 6.6 : 5.6, 4.4, t) * (full ? 1 : B);
    for (let j = 0; j < per; j++) {
      const h = hash2(i, j, 5), an = ((j + (i % 2) * 0.5 + (h - 0.5) * 0.6) / per) * TAU, cs = Math.cos(an), sn = Math.sin(an);
      if (!full && sn < -0.5 && t < 0.4) continue;
      const nr = { x: D.x * cs + U.x * sn, y: D.y * cs + U.y * sn, u: D.u * cs + U.u * sn };
      const p = at(m, 0, sn * rad, cs * rad), out = (full ? 0.95 + hackle * 0.35 : 0.55 + hackle * 0.7), bk = (full ? 0.85 : 1) * (1 - hackle * (full ? 0.2 : 0.45));
      const v = { x: nr.x * out - F.x * bk, y: nr.y * out - F.y * bk, u: nr.u * out - F.u * bk - 0.22 + wave(i * per + j), nr };
      const lit = clamp(0.42 + (nr.u * 0.75 - nr.x * 0.4) * 0.42 + (h - 0.5) * 0.5, 0, 1);
      fur(p, v, mL * (1 + hackle * (full ? 0.12 : 0.3)) * (0.65 + h * 0.6) * (full && sn < -0.3 ? 0.7 : 1), lit, K.fur, big ? (full ? 3 : 2) : full ? 2 : 1, (hash2(j, i, 8) - 0.5) * 1.3);
    }
  }
  // a crest along the spine
  if (!lying && !(P.burn && opts.spikes)) for (let i = 0; i < (big ? 22 : 12); i++) {
    const t = i / (big ? 22 : 12), h = hash2(i, 3, 9), p = at(spine(t), 0, 4.8, (h - 0.5) * 2.4), bk = 1 - hackle * 0.6, rise = 0.5 + hackle * 0.8;
    fur(p, { x: -F.x * bk + U.x * rise, y: -F.y * bk + U.y * rise, u: -F.u * bk + U.u * rise + wave(i) * 0.5, nr: { x: 0, y: 0, u: 1 } }, (3 + t * 2.5) * (1 + hackle * 0.9) * (0.7 + h * 0.6), 0.25 + h * 0.6, K.fur, big ? 2 : 1, -0.4);
  }
  // a ragged tail, tipped in light
  const tail = J.tail.map(W);
  for (let i = 0; i < (big ? 44 : 24); i++) {
    const h = hash2(i, 6, 2), t = i / (big ? 44 : 24) * (tail.length - 1.001), a = Math.floor(t), p = V.lerp(tail[a], tail[a + 1], t - a);
    const dx = tail[a + 1].x - tail[a].x, dy = tail[a + 1].y - tail[a].y, du = tail[a + 1].u - tail[a].u, L = Math.hypot(dx, dy, du) || 1;
    const an = h * TAU, sp = 0.6, cs = Math.cos(an) * sp, sn = Math.sin(an) * sp;
    const v = { x: dx / L + D.x * cs + U.x * sn, y: dy / L + D.y * cs + U.y * sn, u: du / L + D.u * cs + U.u * sn + wave(i), nr: facing(F) > 0.3 ? { x: 0, y: -1, u: 0 } : { x: 0, y: 1, u: 0 } };
    fur(p, v, (5 + Math.sin(t) * 3) * (0.6 + h * 0.7), clamp(0.15 + sn * 0.4 + hash2(i, 1, 4) * 0.6, 0, 1), K.fur, big ? 2 : 1, (h - 0.5) * 1.4);
  }
  draw(back);

  // the body: legs, trunk and neck, merged by depth
  scBegin([null, K.hide, K.belly]);
  const paws = [];
  const X = (a, b, ra, rb, mat, gl = P.burn && !big ? 0.45 : 1) => scMass(Q(a), Q(b), ra * k, rb * k, mat, gl);
  for (let i = 0; i < 4; i++) {
    const lg = J['lg' + i].map(W), fr = i < 2, sd = (lg[0].x - (fr ? T.sho : T.hip).x) * D.x + (lg[0].y - (fr ? T.sho : T.hip).y) * D.y + (lg[0].u - (fr ? T.sho : T.hip).u) * D.u > 0 ? 1 : -1;
    if (fr) {
      X(at(T.sho, -1.6, 2.2, sd * 3.6 * B), lg[1], 4.5 * B, 2.5);            // shoulder blade to elbow
      X(at(T.sho, 1.6, -1.4, sd * 3.8 * B), V.lerp(lg[0], lg[1], 0.8), 3.4 * B, 2.2);   // the point of the shoulder
      X(lg[1], V.lerp(lg[1], lg[2], 0.5), 2.5, 2.1);
      X(V.lerp(lg[1], lg[2], 0.4), lg[2], 2, 1.35);
    } else {
      X(at(T.hip, 0.4, 0.8, sd * 3.2 * B), lg[1], 5.4 * B, 3);               // haunch
      X(at(T.hip, -2.6, -1, sd * 3.2 * B), V.lerp(lg[1], lg[2], 0.45), 3.6 * B, 2.1);   // back of the thigh
      X(lg[1], lg[2], 2.6, 1.4);
    }
    X(lg[2], lg[3], 1.4, 1.5);
    const toe = { x: lg[3].x + F.x * 1.8 * sz, y: lg[3].y + F.y * 1.8 * sz, u: lg[3].u + 0.5 * sz };
    X({ ...lg[3], u: lg[3].u + 0.8 * sz }, toe, 1.9, 1.7);
    paws.push(toe);
  }
  X(at(T.sho, 1.6, -2.6), at(T.sho, 3.4, 0.6), 5.4 * B, 4.6 * B);            // breast
  X(at(T.sho, -1.4, 2), at(rib, 0, 0.6), 5.9 * B, 5.8 * B);                  // withers and ribs
  X(at(rib, 0.8, -1.8), at(loin, 2.4, -0.2), 5.9 * B, 4.1 * B);
  X(loin, at(T.hip, 0, 0.8), 4.3 * B, 5 * B);
  X(at(T.hip, -2, 1), at(T.hip, -3.6, 0.2), 4.3 * B, 3 * B);                 // rump
  X(at(T.sho, -1.5, -5.4), at(loin, 1, -2.6), 2.5 * B, 1.9 * B, 2, 0.4);     // the paler underside
  X(T.neckBase, T.head, 5.2 * B, 3.9);
  const tq = tail;
  for (let i = 0; i < tq.length - 1; i++) X(tq[i], tq[i + 1], [1.6, 2.2, 2.3, 1.6][i] || 1.4, [2.2, 2.3, 1.6, 0.7][i] || 0.7);
  scFlush();

  // ribs under the hide, the shaggy underside, and feathering on the legs
  if (big && !lying && Math.abs(c) > 0.5) {
    for (let i = 0; i < 4; i++) {
      const p = at(V.lerp(loin, rib, 0.15 + i * 0.28), 0, 0.5, (facing(D) > 0 ? 1 : -1) * 5), a = Q(p);
      prLine(a, { x: a.x - c * 1.6 * k, y: a.y + 4 * k }, K.hide[1], true);
    }
  }
  const under = [];
  for (let i = 0; i < (big ? 20 : 10); i++) {
    const h = hash2(i, 11, 3), p = at(V.lerp(T.sho, loin, i / (big ? 20 : 10)), 0, -6.2 * B + i / (big ? 20 : 10) * 3.4, (h - 0.5) * 3);
    if (lying) break;
    const a = Q(p), b = Q({ x: p.x - F.x * 0.7, y: p.y - F.y * 0.7, u: p.u - 1 });
    under.push({ a, dx: b.x - a.x, dy: b.y - a.y, len: (2.2 + h * 2.4) * k, curl: 0.3, R: K.belly, tone: 0.2 + h * 0.5, wide: 1, z: a.z });
  }
  for (let i = 0; i < 4; i++) {
    const lg = J['lg' + i].map(W), p0 = lg[1];
    for (let q = 0; q < (big ? 6 : 3); q++) {
      const h = hash2(i, q, 14), p = V.lerp(p0, lg[2], q / 8), a = Q({ x: p.x - F.x * 1.6 * sz, y: p.y - F.y * 1.6 * sz, u: p.u }), b = Q({ x: p.x - F.x * 3, y: p.y - F.y * 3, u: p.u - 1.6 });
      if (facing(F) < 0.5) under.push({ a, dx: b.x - Q(p).x, dy: b.y - Q(p).y, len: (2.4 + h * 2) * k, curl: 0.4, R: P.burn ? K.belly : K.hide, tone: 0.3 + h * 0.5, wide: 1, z: a.z });
    }
  }
  draw(under);

  // pale claws
  for (const p of paws) {
    const a = Q(p), i = Math.floor(a.y - PR.oy) * PR.SW + Math.floor(a.x - PR.ox);
    if (i < 0 || SC.z[i] > a.z + 3 * k + 1.5) continue;
    for (const s of big ? [-1, 0, 1] : [-0.6, 0.6]) {
      const x = a.x + c * 1.5 * k - n * s * 1.5 * k, y = a.y + n * 0.9 * k + c * s * 0.8 * k + 0.9 * k;
      prDot({ x, y }, K.claw[0]);
      if (big) prDot({ x: x + c, y: y + 1 }, K.claw[1]);
    }
  }

  // bone plates down the spine (on a shadow they stand clear of its fire, so they go on after it)
  const plates = () => {
    if (!opts.spikes || !K.spike) return;
    for (let i = 0; i < 7; i++) {
      prPart();
      const t = 0.02 + i * 0.155, q = spine(t), hgt = 4 + (i % 2) * 2.2 + t * 4.5;
      const a = Q(at(q, -2.2, 4.6 * B)), b = Q(at(q, 2.4, 4.9 * B)), tip = Q(at(q, -4.4, 4.8 * B + hgt));
      if (P.burn && Math.abs(c) < 0.3) { prLine(b, tip, K.spike[3], true); continue; }   // edge on
      prPoly([a, b, tip], tones(K.spike, P.burn ? 3 : 2), 0.3);
      prLine(b, tip, K.spike[4], true); prLine({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, tip, K.spike[1], true);
    }
  };
  const clear = P.burn && Math.abs(c) > 0.3;
  if (!clear) plates();

  // head: it faces the way the body does, or one step to the side (see pixQuad)
  const hp = Q({ x: T.head.x, y: T.head.y, u: T.head.u + 0.6 * sz }), r = Math.max(3.9, 6.1 * k);
  const len = Math.hypot(T.nose.x - T.head.x, T.nose.y - T.head.y, T.nose.u - T.head.u) || 1;
  const pitch = Math.asin(clamp((T.nose.u - T.head.u) / len, -1, 1)) + 0.22;
  const nv = { x: T.nose.x - T.hinge.x, y: T.nose.y - T.hinge.y, u: T.nose.u - T.hinge.u }, jv = { x: T.jawTip.x - T.hinge.x, y: T.jawTip.y - T.hinge.y, u: T.jawTip.u - T.hinge.u };
  const open = Math.acos(clamp((nv.x * jv.x + nv.y * jv.y + nv.u * jv.u) / (Math.hypot(nv.x, nv.y, nv.u) * Math.hypot(jv.x, jv.y, jv.u) || 1), -1, 1));
  const eh = (J.earLt.u - J.head.u) / sz, [hv, hf] = VIEW8[f.dH];
  const sh = Q(T.sho);
  st.at = { hx: hp.x, hy: hp.y, cx: sh.x, cy: sh.y, b: f.dB, h: f.dH };   // for tools/sync.html
  const head = () => beastHead(hv, hp, r, { P: K, flip: hf, pitch, jaw: clamp((open - 0.12) / 0.7, 0, 1), ears: clamp(1 - (eh - 1) / 8, 0, 1), tilt: lying ? 0.9 : 0, fang: opts.fang, st });
  const coatOn = () => { draw(front); if (clear) plates(); };
  if (n < -0.3) { head(); coatOn(); } else { coatOn(); head(); }

  // embers through the burning boss's coat
  if (P.ember) {
    for (let i = 0; i < 12; i++) {
      if (Math.sin(f.tick * (0.5 + i * 0.13) + i * 1.7) < 0) continue;
      const q = Q(at(V.lerp(T.hip, T.neckBase, i * 0.09), 0, 5 + (i * 7) % 5, ((i * 5) % 7 - 3) * 0.8));
      prDot(q, PK(P.ember));
      st.glow.push({ x: q.x, y: q.y, r: 4, a: 0.42, c: P.ember });
    }
  }
  if (P.burn) burnShadow(f.tick, 0.8 + k * 0.25, { big: Math.max(1, k * 0.6), edge: 0.6, solid: true,
    calm: [hp.x - r * (1 + Math.max(0, hf ? 1 : -1) * (hv === 'E' || hv === 'SE' || hv === 'NE' ? 1 : 0)), hp.x + r * (1 + (hf || hv === 'S' || hv === 'N' ? 0 : 1))] });
  SC.rough = 1;
  return sprKeep(st, true, opts.tint, opts.rim);
}

// opts: rig, size, bulk, spikes, fang, mane, alpha, tint, eyeBright, light, rim
function pixQuad(g, J, styleKey, kind, opts = {}) {
  const set = BEAST_PAL[styleKey] || BEAST_PAL.A, look = kind === 'foe' ? (opts.spikes ? 'brute' : opts.mane ? 'howler' : 'foe') : kind, P = set[look] || set.foe;
  const rig = opts.rig, mem = rig ? (rig.spr = rig.spr || {}) : (pixQuad.mem = pixQuad.mem || {});
  const yaw = rig ? rig.ang : Math.atan2(J.fwd.y, J.fwd.x);
  const was = mem.dB;
  mem.dB = dir8(yaw, mem.dB);
  const turn = mem.dB * DIR_ANG - yaw;
  // The head's facing is a step from the body's, never a facing of its own. It is chosen afresh in
  // the frame the body turns. In between it takes a real look to the side to change it, and it stays
  // changed for a moment: a shake of the head is drawn by moving it, not by flicking between views.
  const now = G.time, side = Math.sign(J.look), far = Math.abs(J.look), fresh = was !== mem.dB || !(mem.offT <= now);
  const want = far > (fresh ? 0.5 : mem.off === side ? 0.3 : 0.66) ? side : 0;
  if (fresh || (want !== mem.off && now - mem.offT > 0.28)) { mem.off = want; mem.offT = now; }
  const dH = (mem.dB + mem.off + 8) % 8;
  const gait = rig && rig.gait ? Math.floor(rig.phase * 8) % 8 : -1;
  // each beast changes frame on its own beat, so a pack never redraws all at once
  if (mem.beat === undefined) mem.beat = Math.random();
  // fast moves change frame at once and more often (opts.cue names the moment, opts.fast speeds it up)
  const tick = opts.still ? 0 : Math.floor(G.time * (opts.fast ? 30 : gait >= 0 ? 12 : 15) + mem.beat);
  const tk = opts.tint && opts.tint.a > 0 ? Math.ceil(opts.tint.a * 6) / 6 : 0;
  if (sprDue(mem, [mem.dB, dH, tk, tk ? opts.tint.color : '', styleKey, look, !!opts.fang, !!opts.mane, opts.rim, opts.cue].join(), tick + gait * 1e6, (opts.size || 1) > 2.3)) {
    const size = opts.size || 1;
    // the small ones are drawn a little over life size, so there is room for detail
    beastFrame(mem, J, P, { dB: mem.dB, dH, turn, size, grow: size > 2.6 ? 1.1 : 1.26, tick: Math.floor(G.time * 10) },
      { ...opts, tint: tk ? { color: opts.tint.color, a: tk } : null });
  }
  sprDone();
  sprPlace(g, mem, scrX(J.root.x, J.root.y), scrY(J.root.x, J.root.y, J.root.u), { ...opts, glow: opts.eyeBright });
}

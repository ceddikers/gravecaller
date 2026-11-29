'use strict';
// Wolves, their shadows and Ashfang, as detailed monster sprites that turn smoothly.
//
// The pose is turned to the nearest of 32 facings, then the body is sculpted: each muscle (shoulder, ribs,
// haunch, forearm…) is a rounded mass with its own depth. Masses are merged by depth, lit with a hard
// gloss, creased with dark where one passes behind another, and cut down to a short ramp of tones.
// Fur (mane, ruff, crest, tail, belly) is drawn over that strand by strand. The head is sculpted the
// same way and turns with the body: a separate drawing of it for each view would change on its own
// beat, and look like the head moving and then the body.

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

// One sculpted head, turned with the body to any angle. Coordinates are in head radii from the centre
// of the skull: forward, to its right, and down. o: F, U (the way it faces, and its up), jaw 0..1,
// ears (0 up, 1 flat), fang, st, P (packed)
function beastHead(c, r, o) {
  // (it is carried a little higher than the skull of the rig)
  const up = 0.24, F = { x: o.F.x * Math.cos(up) + o.U.x * Math.sin(up), y: o.F.y * Math.cos(up) + o.U.y * Math.sin(up), u: o.F.u * Math.cos(up) + o.U.u * Math.sin(up) };
  const U = { x: o.U.x * Math.cos(up) - o.F.x * Math.sin(up), y: o.U.y * Math.cos(up) - o.F.y * Math.sin(up), u: o.U.u * Math.cos(up) - o.F.u * Math.sin(up) };
  const P = { ...o.P, hide: o.P.face }, HF = 0.5;
  const S = { x: F.y * U.u - F.u * U.y, y: F.u * U.x - F.x * U.u, u: F.x * U.y - F.y * U.x };
  const sgn = S.x * -F.y + S.y * F.x < 0 ? -1 : 1;       // its right, whichever way round the cross product came out
  const pt = (f, s, d) => {
    const x = (F.x * f + sgn * S.x * s - U.x * d) * r, y = (F.y * f + sgn * S.y * s - U.y * d) * r, u = (F.u * f + sgn * S.u * s - U.u * d) * r;
    return { x: c.x + x, y: c.y + y * HF - u, z: y + u * HF };
  };
  // how much a direction points at the viewer
  const faces = (f, s, d) => (F.y * f + sgn * S.y * s - U.y * d) + (F.u * f + sgn * S.u * s - U.u * d) * HF;
  const big = r > 7.5, ink = P.hide[0], fang = P.fang, jaw = clamp(o.jaw || 0, 0, 1), snarl = jaw > 0.1 || o.fang, flat = clamp(o.ears || 0, 0, 1);
  const gl = P.burn && r < 7.5 ? 0.6 : 1;
  const mass = (f, s, d, ra, f2 = f, s2 = s, d2 = d, rb = ra, mat = 1, g = gl) => scMass(pt(f, s, d), pt(f2, s2, d2), ra * r, rb * r, mat, g);
  const both = fn => { fn(-1); fn(1); };

  // narrow ears, ragged at the base, that fold back; the far one goes behind the skull
  const ears = [-1, 1].map(s => {
    const b0 = pt(-0.02, s * 0.36, -0.5), b1 = pt(-0.42, s * 0.62, -0.28), tip = pt(-0.34 - flat * 0.75, s * (0.8 + flat * 0.1), -1.5 + flat * 0.75), m = pt(-0.22, s * 0.5, -0.4);
    return { b0, b1, tip, m, z: m.z };
  });
  const ear = e => {
    // never thinner than it can be seen
    const nx = -(e.tip.y - e.m.y), ny = e.tip.x - e.m.x, n = Math.hypot(nx, ny) || 1, along = ((e.b1.x - e.b0.x) * nx + (e.b1.y - e.b0.y) * ny) / n;
    const w = Math.max(0.2 * r, Math.abs(along) / 2) * (along < 0 ? -1 : 1), a = { x: e.m.x - nx / n * w, y: e.m.y - ny / n * w }, b = { x: e.m.x + nx / n * w, y: e.m.y + ny / n * w };
    prPart();
    prPoly([a, b, e.tip], tones(P.hide, e.z > 0.1 * r ? 3 : e.z > -0.12 * r ? 2 : 1), 0.4);
    if (e.z > -0.05 * r && r > 4) prLine({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, V.lerp({ ...e.m, u: 0 }, { ...e.tip, u: 0 }, 0.65), P.hide[0]);
  };
  const behind = ears.filter(e => e.z < 0.05 * r), before = ears.filter(e => e.z >= 0.05 * r);
  for (const e of behind) ear(e);

  scBegin([null, P.hide, P.belly, P.noseA, P.gumA]);
  mass(-0.42, 0, 0.14, 0.72); mass(-0.06, 0, -0.1, 0.76);
  both(s => {
    mass(-0.08, s * 0.4, 0.3, 0.45);                                     // cheeks
    mass(0.12, s * 0.36, -0.24, 0.3, 0.52, s * 0.18, -0.1, 0.22);        // brows
    mass(0.66, s * 0.15, 0.32, 0.2, 1.5, s * 0.13, 0.42, 0.15, 2, 0.5);  // lips
  });
  mass(0.42, 0, 0.06, 0.42, 1.6, 0, 0.22, 0.24);                         // muzzle
  mass(1.78, 0, 0.14, 0.17, 1.78, 0, 0.14, 0.17, 3, 1.4);                // nose
  const jd = jaw * 0.85;
  if (jaw > 0.1) mass(0.5, 0, 0.5, 0.2, 1.24, 0, 0.5 + jd * 0.45, 0.12, 4, 0.3);
  mass(0.05, 0, 0.52, 0.36, 1.34, 0, 0.58 + jd, 0.17, 2);                // lower jaw
  scFlush(0.6);

  // details hide behind whatever is nearer
  const seen = (p, eps = 0.3) => {
    const x = Math.floor(p.x - PR.ox), y = Math.floor(p.y - PR.oy);
    if (x < 1 || y < 1 || x >= PR.w - 1 || y >= PR.h - 1) return false;
    const i = y * PR.SW + x;
    return !(SC.m[i] && SC.z[i] > p.z + eps * r);
  };
  const stroke = (a, b, col, eps = 0.3) => {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y))));
    for (let i = 0; i <= n; i++) { const k = i / n, p = { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k) }; if (seen(p, eps)) prDot(p, col); }
  };
  // teeth keep a gap between them, or they would run together into a white bar
  const gaps = [];
  const tooth = (f, s, d, len, w = 0.09) => {
    const p = pt(f, s, d), q = pt(f, s, d + len);
    if (faces(Math.abs(len) > 0.25 ? 1 : 0.3, s * 5, 0) < 0.1 || !seen(p, 0.2) || gaps.some(o => Math.abs(Math.floor(o.x) - Math.floor(p.x)) < 2 && Math.abs(o.y - p.y) < 4)) return;
    gaps.push(p);
    if (big && Math.abs(len) > 0.25) prPoly([{ x: p.x - w * r, y: p.y }, { x: p.x + w * r, y: p.y }, q], { ...tones(P.teeth, 1), l: fang, h: fang }, 0);
    else prLine(p, q, fang);
  };
  if (big) both(s => { stroke(pt(0.84, s * 0.3, -0.16), pt(0.96, s * 0.34, 0.14), P.hide[1], 0.2); stroke(pt(1.08, s * 0.26, -0.1), pt(1.2, s * 0.3, 0.16), P.hide[1], 0.2); });
  both(s => { if (faces(0.25, s, 0.2) > 0.1) stroke(pt(0.46, s * 0.4, 0.44), pt(1.66, s * 0.18, 0.44), ink, 0.22); });
  if (snarl) both(s => { tooth(1.5, s * 0.2, 0.44, o.fang ? 0.62 : 0.4, 0.1); if (r > 5) for (let i = 1, f; (f = 1.5 - i * Math.max(0.25, 2.1 / r)) > 0.6; i++) tooth(f, s * (0.2 + (1.2 - f) * 0.2), 0.44, 0.2); });
  gaps.length = 0;
  if (jaw > 0.4) both(s => { tooth(1.32, s * 0.16, 0.46 + jd * 0.86, -0.4); if (big) for (const f of [1.02, 0.76]) tooth(f, s * 0.2, 0.52 + jd * (f - 0.3) * 0.75, -0.2); });
  both(s => {
    // a dark, slanted socket with a narrow burning eye in it
    if (faces(0.62, s * 0.8, -0.15) < 0.16) return;
    const a = pt(0.2, s * 0.56, -0.42), b = pt(0.62, s * 0.34, -0.2), e = pt(0.45, s * 0.43, -0.28), dir = b.x < a.x ? -1 : 1;
    if (!seen(e, 0.6)) return;
    prPart();
    stroke({ ...a, y: a.y - 1 }, { ...b, y: b.y - 1 }, ink, 0.6); stroke(a, b, ink, 0.6);
    if (!P.eye) return;
    prDot(e, P.eye);
    if (big) { if (Math.abs(b.x - a.x) > 2.5) { prDot({ x: e.x - dir, y: e.y }, P.eye); prDot({ x: e.x + dir, y: e.y }, P.eyeD); } stroke({ ...e, x: e.x - 2, y: e.y + 1 }, { ...e, x: e.x + 2, y: e.y + 1 }, ink, 0.5); }
    if (P.glow) o.st.glow.push({ x: Math.floor(e.x) + 0.5, y: Math.floor(e.y) + 0.5, r: 1.4 + r * 0.14, a: 0.34, c: P.glow });
  });
  for (const e of before) ear(e);

  // fur on its cheeks, under its jaw and down its nape
  const strand = (f, s, d, vf, vs, vd, len, tone) => {
    if (faces(f * 0.3, s, d * 0.6) < -0.15) return;
    const a = pt(f, s, d), b = pt(f + vf, s + vs, d + vd);
    prPart();
    furStrand(a.x, a.y, b.x - a.x, b.y - a.y, len * r, 0.3 * Math.sign(b.x - a.x), P.hide, P.burn ? tone * 0.4 : tone, big ? 2 : 1, P.burn);
  };
  both(s => {
    strand(-0.5, s * 0.6, 0.25, -0.8, s * 0.2, 0.5, 0.75, 0.5); strand(-0.25, s * 0.5, 0.6, -0.6, s * 0.1, 0.8, 0.7, 0.3);
    strand(-0.6, s * 0.6, 0, -1, s * 0.25, 0.3, 0.75, 0.75); strand(0, s * 0.4, 0.72, -0.4, 0, 0.9, 0.55, 0.45);
  });
  if (faces(-1, 0, -0.1) > 0.25) for (const [s, tone] of [[-0.5, 0.5], [-0.25, 0.65], [0, 0.8], [0.25, 0.5], [0.5, 0.35]]) { const a = pt(-0.9, s, -0.1), b = pt(-1.2, s * 1.2, 0.8); prPart(); furStrand(a.x, a.y, b.x - a.x, b.y - a.y, 0.75 * r, 0.2, P.hide, P.burn ? tone * 0.4 : tone, big ? 2 : 1, P.burn); }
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
  K.noseA = packRamp(['#0c080c', '#1c151a', '#2a2228', '#4c444c', '#8c848c']); K.gumA = packRamp(P.burn ? ['#1a0c50', '#3a1fa0', '#5a34d8', '#7a56ee'] : ['#3a0a10', '#64141c', '#8a1c22', '#b03a36']);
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
  // three sets of directions: the middle of the body, its shoulders and its hips
  const axes = (a, b) => { const F = dir(a), U = dir(b); return { F, U, D: { x: U.y * F.u - U.u * F.y, y: U.u * F.x - U.x * F.u, u: U.x * F.y - U.y * F.x } }; };
  const mid = axes(J.fwd, J.up), fS = J.fwdS ? axes(J.fwdS, J.upS) : mid, fH = J.fwdH ? axes(J.fwdH, J.upH) : mid, curve = J.curve ? dir(J.curve) : { x: 0, y: 0, u: 0 };
  const axesAt = t => { const k = clamp(t, 0, 1); return { F: V.lerp(fH.F, fS.F, k), U: V.lerp(fH.U, fS.U, k), D: V.lerp(fH.D, fS.D, k) }; };
  const { F, U, D } = mid, arch = J.bend ? J.bend.x : 0, hackle = J.bend ? clamp(J.bend.y, 0, 1.4) : 0;
  const coat = J.coat ? dir(J.coat) : { x: 0, y: 0, u: 0 };
  const at = (j, fw, up, sd, A) => ({
    x: j.x + (A.F.x * fw + A.U.x * up + A.D.x * sd) * sz, y: j.y + (A.F.y * fw + A.U.y * up + A.D.y * sd) * sz, u: j.u + (A.F.u * fw + A.U.u * up + A.D.u * sd) * sz,
  });
  const atS = (j, fw, up, sd = 0) => at(j, fw, up, sd, fS), atH = (j, fw, up, sd = 0) => at(j, fw, up, sd, fH);
  // To the sprite. Seen head-on or from behind, a long body is drawn shorter than it really is.
  const FS_ = 0.46, Q = j => ({ x: j.x * S, y: (j.y * FS_ - j.u) * S, z: (j.y + j.u * FS_) * S * 0.9 });
  const facing = v => v.y + v.u * FS_;                  // above 0: turned toward the viewer
  const big = k > 1.25, c = Math.cos(f.yaw), n = Math.sin(f.yaw), lying = U.u < 0.5;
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

  // the spine bends between the hips and the shoulders: up and down, and round a turn
  const spine = (t, up = 0, sd = 0, fw = 0) => {
    const q = V.lerp(T.hip, T.sho, t), w = 4 * clamp(t, 0, 1) * (1 - clamp(t, 0, 1));
    return at({ x: q.x + curve.x * w, y: q.y + curve.y * w, u: q.u + curve.u * w }, fw, arch * Math.sin(Math.PI * clamp(t, 0, 1)) + up, sd, axesAt(t));
  };
  const loin = spine(0.38), rib = spine(0.72);

  // the mane or ruff: rings of strands from the withers to the back of the skull
  const full = !!opts.mane, rings = full ? 7 : 4, per = full ? (big ? 22 : 15) : (big ? 14 : 9), mL = full ? 13 : 7.5;
  for (let i = 0; i < rings; i++) {
    const t = i / (rings - 1), m = V.lerp(atS(T.sho, full ? -3.5 : 0, 2.5), atS(T.head, -2.2, 0.2), t), rad = lerp(full ? 6.6 : 5.6, 4.4, t) * (full ? 1 : B);
    for (let j = 0; j < per; j++) {
      const h = hash2(i, j, 5), an = ((j + (i % 2) * 0.5 + (h - 0.5) * 0.6) / per) * TAU, cs = Math.cos(an), sn = Math.sin(an);
      if (!full && sn < -0.5 && t < 0.4) continue;
      const { F, U, D } = fS, nr = { x: D.x * cs + U.x * sn, y: D.y * cs + U.y * sn, u: D.u * cs + U.u * sn };
      const p = atS(m, 0, sn * rad, cs * rad), out = (full ? 0.95 + hackle * 0.35 : 0.55 + hackle * 0.7), bk = (full ? 0.85 : 1) * (1 - hackle * (full ? 0.2 : 0.45));
      const v = { x: nr.x * out - F.x * bk, y: nr.y * out - F.y * bk, u: nr.u * out - F.u * bk - 0.22 + wave(i * per + j), nr };
      const lit = clamp(0.42 + (nr.u * 0.75 - nr.x * 0.4) * 0.42 + (h - 0.5) * 0.5, 0, 1);
      fur(p, v, mL * (1 + hackle * (full ? 0.12 : 0.3)) * (0.65 + h * 0.6) * (full && sn < -0.3 ? 0.7 : 1), lit, K.fur, big ? (full ? 3 : 2) : full ? 2 : 1, (hash2(j, i, 8) - 0.5) * 1.3);
    }
  }
  // a crest along the spine
  if (!lying && !(P.burn && opts.spikes)) for (let i = 0; i < (big ? 22 : 12); i++) {
    const t = i / (big ? 22 : 12), h = hash2(i, 3, 9), { F, U } = axesAt(t), p = spine(t, 4.8, (h - 0.5) * 2.4), bk = 1 - hackle * 0.6, rise = 0.5 + hackle * 0.8;
    fur(p, { x: -F.x * bk + U.x * rise, y: -F.y * bk + U.y * rise, u: -F.u * bk + U.u * rise + wave(i) * 0.5, nr: { x: 0, y: 0, u: 1 } }, (3 + t * 2.5) * (1 + hackle * 0.9) * (0.7 + h * 0.6), 0.25 + h * 0.6, K.fur, big ? 2 : 1, -0.4);
  }
  // a ragged tail, tipped in light
  const tail = J.tail.map(W);
  for (let i = 0; i < (big ? 44 : 24); i++) {
    const h = hash2(i, 6, 2), t = i / (big ? 44 : 24) * (tail.length - 1.001), a = Math.floor(t), p = V.lerp(tail[a], tail[a + 1], t - a);
    const dx = tail[a + 1].x - tail[a].x, dy = tail[a + 1].y - tail[a].y, du = tail[a + 1].u - tail[a].u, L = Math.hypot(dx, dy, du) || 1;
    const { F, U, D } = fH, an = h * TAU, sp = 0.6, cs = Math.cos(an) * sp, sn = Math.sin(an) * sp;
    const v = { x: dx / L + D.x * cs + U.x * sn, y: dy / L + D.y * cs + U.y * sn, u: du / L + D.u * cs + U.u * sn + wave(i), nr: facing(F) > 0.3 ? { x: 0, y: -1, u: 0 } : { x: 0, y: 1, u: 0 } };
    fur(p, v, (5 + Math.sin(t) * 3) * (0.6 + h * 0.7), clamp(0.15 + sn * 0.4 + hash2(i, 1, 4) * 0.6, 0, 1), K.fur, big ? 2 : 1, (h - 0.5) * 1.4);
  }
  draw(back);

  // the body: legs, trunk and neck, merged by depth
  scBegin([null, K.hide, K.belly]);
  const paws = [];
  const X = (a, b, ra, rb, mat, gl = P.burn && !big ? 0.45 : 1) => scMass(Q(a), Q(b), ra * k, rb * k, mat, gl);
  for (let i = 0; i < 4; i++) {
    const fr = i < 2, { F, D } = fr ? fS : fH, lg = J['lg' + i].map(W), sd = (lg[0].x - (fr ? T.sho : T.hip).x) * D.x + (lg[0].y - (fr ? T.sho : T.hip).y) * D.y + (lg[0].u - (fr ? T.sho : T.hip).u) * D.u > 0 ? 1 : -1;
    if (fr) {
      X(atS(T.sho, -1.6, 2.2, sd * 3.6 * B), lg[1], 4.5 * B, 2.5);            // shoulder blade to elbow
      X(atS(T.sho, 1.6, -1.4, sd * 3.8 * B), V.lerp(lg[0], lg[1], 0.8), 3.4 * B, 2.2);   // the point of the shoulder
      X(lg[1], V.lerp(lg[1], lg[2], 0.5), 2.5, 2.1);
      X(V.lerp(lg[1], lg[2], 0.4), lg[2], 2, 1.35);
    } else {
      X(atH(T.hip, 0.4, 0.8, sd * 3.2 * B), lg[1], 5.4 * B, 3);               // haunch
      X(atH(T.hip, -2.6, -1, sd * 3.2 * B), V.lerp(lg[1], lg[2], 0.45), 3.6 * B, 2.1);   // back of the thigh
      X(lg[1], lg[2], 2.6, 1.4);
    }
    X(lg[2], lg[3], 1.4, 1.5);
    const toe = { x: lg[3].x + F.x * 1.8 * sz, y: lg[3].y + F.y * 1.8 * sz, u: lg[3].u + 0.5 * sz };
    X({ ...lg[3], u: lg[3].u + 0.8 * sz }, toe, 1.9, 1.7);
    paws.push(toe);
  }
  X(atS(T.sho, 1.6, -2.6), atS(T.sho, 3.4, 0.6), 5.4 * B, 4.6 * B);            // breast
  X(atS(T.sho, -1.4, 2), spine(0.72, 0.6), 5.9 * B, 5.8 * B);                  // withers and ribs
  X(spine(0.72, -1.8, 0, 0.8), spine(0.38, -0.2, 0, 2.4), 5.9 * B, 4.1 * B);
  X(loin, atH(T.hip, 0, 0.8), 4.3 * B, 5 * B);
  X(atH(T.hip, -2, 1), atH(T.hip, -3.6, 0.2), 4.3 * B, 3 * B);                 // rump
  X(atS(T.sho, -1.5, -5.4), spine(0.38, -2.6, 0, 1), 2.5 * B, 1.9 * B, 2, 0.4);     // the paler underside
  X(T.neckBase, T.head, 5.2 * B, 3.9);
  const tq = tail;
  for (let i = 0; i < tq.length - 1; i++) X(tq[i], tq[i + 1], [1.6, 2.2, 2.3, 1.6][i] || 1.4, [2.2, 2.3, 1.6, 0.7][i] || 0.7);
  scFlush();

  // ribs under the hide, the shaggy underside, and feathering on the legs
  if (big && !lying && Math.abs(c) > 0.5) {
    for (let i = 0; i < 4; i++) {
      const a = Q(spine(0.43 + i * 0.095, 0.5, (facing(D) > 0 ? 1 : -1) * 5));
      prLine(a, { x: a.x - c * 1.6 * k, y: a.y + 4 * k }, K.hide[1], true);
    }
  }
  const under = [];
  for (let i = 0; i < (big ? 20 : 10); i++) {
    const h = hash2(i, 11, 3), q = i / (big ? 20 : 10), p = spine(1 - q * 0.62, -6.2 * B + q * 3.4, (h - 0.5) * 3);
    if (lying) break;
    const a = Q(p), b = Q({ x: p.x - F.x * 0.7, y: p.y - F.y * 0.7, u: p.u - 1 });
    under.push({ a, dx: b.x - a.x, dy: b.y - a.y, len: (2.2 + h * 2.4) * k, curl: 0.3, R: K.belly, tone: 0.2 + h * 0.5, wide: 1, z: a.z });
  }
  for (let i = 0; i < 4; i++) {
    const lg = J['lg' + i].map(W), p0 = lg[1], { F } = i < 2 ? fS : fH;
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
      const t = 0.02 + i * 0.155, hgt = 4 + (i % 2) * 2.2 + t * 4.5;
      const a = Q(spine(t, 4.6 * B, 0, -2.2)), b = Q(spine(t, 4.9 * B, 0, 2.4)), tip = Q(spine(t, 4.8 * B + hgt, 0, -4.4));
      if (P.burn && Math.abs(c) < 0.3) { prLine(b, tip, K.spike[3], true); continue; }   // edge on
      prPoly([a, b, tip], tones(K.spike, P.burn ? 3 : 2), 0.3);
      prLine(b, tip, K.spike[4], true); prLine({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, tip, K.spike[1], true);
    }
  };
  const clear = P.burn && Math.abs(c) > 0.3;
  if (!clear) plates();

  // head: it faces the way the body does, or one step to the side (see pixQuad)
  const hp = Q({ x: T.head.x, y: T.head.y, u: T.head.u + 0.6 * sz }), r = Math.max(3.9, 6.1 * k);
  const nv = { x: T.nose.x - T.hinge.x, y: T.nose.y - T.hinge.y, u: T.nose.u - T.hinge.u }, jv = { x: T.jawTip.x - T.hinge.x, y: T.jawTip.y - T.hinge.y, u: T.jawTip.u - T.hinge.u };
  const open = Math.acos(clamp((nv.x * jv.x + nv.y * jv.y + nv.u * jv.u) / (Math.hypot(nv.x, nv.y, nv.u) * Math.hypot(jv.x, jv.y, jv.u) || 1), -1, 1));
  const eh = (J.earLt.u - J.head.u) / sz, hF = dir(J.faceF || J.fwd), hU = dir(J.faceU || J.up);
  const sh = Q(T.sho);
  st.at = { hx: hp.x, hy: hp.y, cx: sh.x, cy: sh.y, b: f.dB, h: f.dB };   // for tools/sync.html
  const head = () => beastHead(hp, r, { P: K, F: hF, U: hU, jaw: clamp((open - 0.12) / 0.7, 0, 1), ears: clamp(1 - (eh - 1) / 8, 0, 1), fang: opts.fang, st });
  // the coat goes on strand by strand, behind the head or in front of it
  const hz = Q(T.head).z + r * 0.25;
  draw(front.filter(q => q.z <= hz));
  if (clear && n >= -0.3) plates();
  head();
  draw(front.filter(q => q.z > hz));
  if (clear && n < -0.3) plates();

  // embers through the burning boss's coat
  if (P.ember) {
    for (let i = 0; i < 12; i++) {
      if (Math.sin(f.tick * (0.5 + i * 0.13) + i * 1.7) < 0) continue;
      const q = Q(spine(i * 0.09, 5 + (i * 7) % 5, ((i * 5) % 7 - 3) * 0.8));
      prDot(q, PK(P.ember));
      st.glow.push({ x: q.x, y: q.y, r: 4, a: 0.42, c: P.ember });
    }
  }
  if (P.burn) burnShadow(f.tick, 0.8 + k * 0.25, { big: Math.max(1, k * 0.6), edge: 0.6, solid: true,
    calm: [hp.x - r * (1 + Math.max(0, -hF.x)), hp.x + r * (1 + Math.max(0, hF.x))] });
  SC.rough = 1;
  return sprKeep(st, true, opts.tint, opts.rim);
}

// opts: rig, size, bulk, spikes, fang, mane, alpha, tint, eyeBright, light, rim
function pixQuad(g, J, styleKey, kind, opts = {}) {
  const set = BEAST_PAL[styleKey] || BEAST_PAL.A, look = kind === 'foe' ? (opts.spikes ? 'brute' : opts.mane ? 'howler' : 'foe') : kind, P = set[look] || set.foe;
  const rig = opts.rig, mem = rig ? (rig.spr = rig.spr || {}) : (pixQuad.mem = pixQuad.mem || {});
  // one facing for the whole body, head and all
  const yaw = J.yaw !== undefined ? J.yaw : Math.atan2(J.fwd.y, J.fwd.x);
  mem.dB = dirFine(yaw, mem.dB);
  const turn = mem.dB * FINE_ANG - yaw;
  const gait = rig && rig.gait ? Math.floor(rig.phase * 8) % 8 : -1;
  // each beast changes frame on its own beat, so a pack never redraws all at once
  if (mem.beat === undefined) mem.beat = Math.random();
  // fast moves change frame at once and more often (opts.cue names the moment, opts.fast speeds it up)
  const tick = opts.still ? 0 : Math.floor(G.time * (opts.fast ? 30 : gait >= 0 ? 12 : 15) + mem.beat);
  const tk = opts.tint && opts.tint.a > 0 ? Math.ceil(opts.tint.a * 6) / 6 : 0;
  if (sprDue(mem, [tk, tk ? opts.tint.color : '', styleKey, look, !!opts.fang, !!opts.mane, opts.rim, opts.cue].join(), tick + gait * 1e6 + mem.dB * 1e9, (opts.size || 1) > 2.3)) {
    const size = opts.size || 1;
    // the small ones are drawn a little over life size, so there is room for detail
    beastFrame(mem, J, P, { dB: mem.dB, yaw: mem.dB * FINE_ANG, turn, size, grow: size > 2.6 ? 1.1 : 1.26, tick: Math.floor(G.time * 10) },
      { ...opts, tint: tk ? { color: opts.tint.color, a: tk } : null });
  }
  sprDone();
  sprPlace(g, mem, scrX(J.root.x, J.root.y), scrY(J.root.x, J.root.y, J.root.u), { ...opts, glow: opts.eyeBright });
}

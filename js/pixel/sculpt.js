'use strict';
// How the monsters are drawn. Like the wolves (pixel/beasts.js) they are sculpted from rounded
// masses with real depth, but here flat things (robes, wings, shields, plates, blades) go into the
// same depth buffer, so everything passes in front of and behind everything else correctly
// however it is turned. Details (cracks, stitches, hair, teeth, eyes) are put on afterwards and hide behind
// whatever is nearer.
//
// A kit's paint(M, J, K, f) builds one frame. Points are art pixels from the sprite's anchor:
// { x: across, y: toward the viewer, u: up }.

// Packs a kit's palette for one style: K.m (material numbers), K.R (ramps by name), K.mats.
function kitColors(kit, style, shadow) {
  const key = style + (shadow ? 's' : '');
  kit.packed = kit.packed || {};
  if (kit.packed[key]) return kit.packed[key];
  const K = { m: {}, R: {}, mats: [null], tex: [0], shadow, C: {} };
  const up = r => (style === 'B' ? r.map((h, i) => (i ? rgbHex(mixRGB(hexRGB(h), [255, 236, 224], 0.13)) : h)) : r);
  for (const n in kit.pal) {
    const [ramp, shade, tex] = kit.pal[n];
    K.m[n] = K.mats.length;
    K.R[n] = packRamp(up(shadow ? SHADE[shade] : ramp));
    K.mats.push(K.R[n]); K.tex.push(tex || 0);
  }
  const L = shadow ? { eye: '#f0ffff', glow: '#8a9cff', hot: '#b8a0ff', ...kit.lightS } : kit.light;
  for (const n in L) { K.C[n] = L[n]; K.C[n + 'P'] = PK(L[n]); }
  return (kit.packed[key] = K);
}

const MO = { rc: 1, rn: 0, o: null, T: 0.5, st: null, K: null, tick: 0, floor: -1e6 };

const M = {
  // a joint of the rig, and a direction, as drawn
  L(j) { const x = (j.x - MO.o.x) * ART_S, y = (j.y - MO.o.y) * ART_S; return { x: x * MO.rc - y * MO.rn, y: x * MO.rn + y * MO.rc, u: (j.u - MO.o.u) * ART_S }; },
  D(v) { return { x: v.x * MO.rc - v.y * MO.rn, y: v.x * MO.rn + v.y * MO.rc, u: v.u }; },
  // a frame of the rig: at(p, forward, right, up)
  fr(J, n) {
    const F = M.D(J[n + 'F']), S = M.D(J[n + 'S']), U = M.D(J[n + 'U']);
    return { F, S, U, at: (p, f, s, u) => ({ x: p.x + F.x * f + S.x * s + U.x * u, y: p.y + F.y * f + S.y * s + U.y * u, u: p.u + F.u * f + S.u * s + U.u * u }) };
  },
  Q(p) { return { x: p.x, y: p.y * MO.T - p.u, z: (p.y + p.u * MO.T) * 0.9 }; },
  // how much a direction points at the viewer (1: straight at them)
  face(v) { return (v.y + v.u * MO.T) / Math.hypot(1, MO.T); },
  mix: (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, u: a.u + (b.u - a.u) * t }),
  add: (p, v, k = 1) => ({ x: p.x + v.x * k, y: p.y + v.y * k, u: p.u + v.u * k }),
  sub: (a, b) => ({ x: a.x - b.x, y: a.y - b.y, u: a.u - b.u }),
  norm(v) { const l = Math.hypot(v.x, v.y, v.u) || 1; return { x: v.x / l, y: v.y / l, u: v.u / l }; },
  cross: (a, b) => ({ x: a.y * b.u - a.u * b.y, y: a.u * b.x - a.x * b.u, u: a.x * b.y - a.y * b.x }),

  // ---- into the depth buffer

  mass(a, b, ra, rb, mat, gloss = 1) { scMass(M.Q(a), M.Q(b), ra, rb, MO.K.m[mat], gloss); },
  ball(a, r, mat, gloss = 1) { scMass(M.Q(a), M.Q(a), r, r, MO.K.m[mat], gloss); },

  // A flat shape. o.b: one brightness, or one for each corner (added to the light); o.self: use b
  // alone (things that glow); o.edge: brightness of a line round it; o.z: nudge toward the viewer.
  poly(pts, mat, o = {}) {
    const q = pts.map(M.Q), m = MO.K.m[mat], dz = o.z || 0, n = q.length;
    let base = 0;
    if (!o.self) {
      const a = q[0], b = q[1], c = q[n > 3 ? 3 : 2];
      let nx = (b.y - a.y) * (c.z - a.z) - (b.z - a.z) * (c.y - a.y), ny = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z), nz = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
      const l = (Math.hypot(nx, ny, nz) || 1) * (nz < 0 ? -1 : 1);
      nx /= l; ny /= l; nz /= l;
      const dif = Math.max(0, nx * SCL[0] + ny * SCL[1] + nz * SCL[2]), sp = Math.max(0, nx * SCH[0] + ny * SCH[1] + nz * SCH[2]);
      base = 0.17 + dif * dif * 0.52 + Math.pow(sp, 16) * 0.2;
    }
    const add = i => (o.b === undefined ? 0 : Array.isArray(o.b) ? o.b[i] : o.b), B = SC.b, SW = PR.SW;
    for (let t = 1; t < n - 1; t++) {
      const a = q[0], b = q[t], c = q[t + 1], ba = add(0), bb = add(t), bc = add(t + 1);
      const ax = a.x - PR.ox, ay = a.y - PR.oy, bx = b.x - PR.ox, by = b.y - PR.oy, cx = c.x - PR.ox, cy = c.y - PR.oy;
      const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (Math.abs(den) < 1e-4) continue;
      const [x0, y0, x1, y1] = prBox(Math.min(a.x, b.x, c.x), Math.min(a.y, b.y, c.y), Math.max(a.x, b.x, c.x), Math.max(a.y, b.y, c.y));
      if (x0 > x1 || y0 > y1) continue;
      B[0] = Math.min(B[0], x0); B[1] = Math.min(B[1], y0); B[2] = Math.max(B[2], x1); B[3] = Math.max(B[3], y1);
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const px = x + 0.5, py = y + 0.5;
          const wa = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / den, wb = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / den, wc = 1 - wa - wb;
          if (wa < -0.001 || wb < -0.001 || wc < -0.001) continue;
          const z = wa * a.z + wb * b.z + wc * c.z + dz, i = y * SW + x;
          if (z <= SC.z[i]) continue;
          SC.z[i] = z; SC.m[i] = m; SC.v[i] = base + wa * ba + wb * bb + wc * bc;
        }
      }
    }
    if (o.edge !== undefined) for (let i = 0; i < n; i++) M.rod(pts[i], pts[(i + 1) % n], mat, o.edge, dz + 0.5);
  },

  // a line one pixel thick, with depth
  rod(a, b, mat, v = 0.6, dz = 0.4) {
    const p = M.Q(a), q = M.Q(b), n = Math.max(1, Math.ceil(Math.max(Math.abs(q.x - p.x), Math.abs(q.y - p.y)))), m = MO.K.m[mat], B = SC.b;
    for (let i = 0; i <= n; i++) {
      const k = i / n, x = Math.floor(lerp(p.x, q.x, k) - PR.ox), y = Math.floor(lerp(p.y, q.y, k) - PR.oy), z = lerp(p.z, q.z, k) + dz;
      if (x < 1 || y < 1 || x >= PR.w - 1 || y >= PR.h - 1) continue;
      const j = y * PR.SW + x;
      if (z <= SC.z[j]) continue;
      SC.z[j] = z; SC.m[j] = m; SC.v[j] = v;
      B[0] = Math.min(B[0], x); B[1] = Math.min(B[1], y); B[2] = Math.max(B[2], x); B[3] = Math.max(B[3], y);
    }
  },

  // a solid block: its middle, then three half edges
  box(p, a, b, c, mat, v = 0) {
    const at = (x, y, z) => M.add(M.add(M.add(p, a, x), b, y), c, z);
    for (const s of [-1, 1]) {
      M.poly([at(s, -1, -1), at(s, 1, -1), at(s, 1, 1), at(s, -1, 1)], mat, { b: v });
      M.poly([at(-1, s, -1), at(1, s, -1), at(1, s, 1), at(-1, s, 1)], mat, { b: v });
      M.poly([at(-1, -1, s), at(1, -1, s), at(1, 1, s), at(-1, 1, s)], mat, { b: v });
    }
  },

  // a horn, claw or spike: straight out, then curving toward `to`
  horn(p, dir, to, len, r, mat, n = 3, gloss = 1.2) {
    let a = p, d = dir;
    for (let i = 0; i < n; i++) {
      const b = M.add(a, d, len / n);
      M.mass(a, b, r * (1 - i / n), Math.max(0.45, r * (1 - (i + 1) / n)), mat, gloss);
      a = b; d = M.norm(M.add(M.add({ x: 0, y: 0, u: 0 }, d, 1), to, 0.6));
    }
    return a;
  },

  // Turns everything so far into pixels.
  // Textures: 0 smooth, 1 short fur or skin, 2 stone and rust, 3 scales, 4 cloth, 5 wet, 6 worn metal
  flush(crease = 1) {
    const { w, h, SW } = PR, { z, v, m, b: box } = SC, K = MO.K, tex = K.tex;
    prPart();
    for (let y = Math.max(1, box[1]); y <= Math.min(h - 2, box[3]); y++) {
      for (let x = Math.max(1, box[0]); x <= Math.min(w - 2, box[2]); x++) {
        const i = y * SW + x, mt = m[i];
        if (!mt) continue;
        const zi = z[i];
        let d = 0, q;
        if (m[i - 1] && (q = z[i - 1] - zi) > d) d = q;
        if (m[i + 1] && (q = z[i + 1] - zi) > d) d = q;
        if (m[i - SW] && (q = z[i - SW] - zi) > d) d = q;
        if (m[i + SW] && (q = z[i + SW] - zi) > d) d = q;
        let b = v[i];
        const t = tex[mt], raw = b;
        if (t === 1) b += (hash2((x + (y >> 1)) >> 1, y, 23) - 0.5) * 0.14;
        else if (t === 2) { const n = hash2(x >> 1, y >> 1, 7); b += n > 0.86 ? -0.16 : n < 0.1 ? 0.12 : (hash2(x, y, 3) - 0.5) * 0.07; } else if (t === 3) b += ((x + (y >> 1) * 2) % 4 === 0 && y % 2 ? -0.13 : y % 2 ? 0.04 : 0);
        else if (t === 4) b += (hash2(x >> 1, y >> 2, 5) - 0.5) * 0.07;
        else if (t === 6) { const n = hash2(x >> 1, y, 13); b += n > 0.94 ? 0.14 : n < 0.07 ? -0.12 : 0; } else if (t === 5) { const n = hash2(x, y >> 1, 11); b += n > 0.95 ? 0.22 : (n - 0.5) * 0.08; }
        if (K.shadow) b = raw + (b - raw) * 0.3;   // a shadow is smooth: shape, not surface
        // a dark line where something passes behind something else (nothing darkens what glows)
        if (t !== 9) { if (d > 2.4 * crease) b = Math.min(b * 0.42, 0.16); else if (d > 1.25 * crease) b *= 0.72; }
        const R = K.mats[mt], n = R.length;
        PR.col[i] = R[clamp(Math.floor(b * n), 0, n - 1)]; PR.id[i] = PR.cur;
      }
    }
  },

  // ---- details, after flush

  // A pixel at a point, unless something nearer covers it. Returns whether it shows.
  dot(p, col, eps = 1.6) {
    const q = M.Q(p), x = Math.floor(q.x - PR.ox), y = Math.floor(q.y - PR.oy);
    if (x < 1 || y < 1 || x >= PR.w - 1 || y >= PR.h - 1) return false;
    const i = y * PR.SW + x;
    if (SC.m[i] && SC.z[i] > q.z + eps) return false;
    PR.col[i] = col; PR.id[i] = PR.cur;
    return true;
  },
  // on: only over the body itself (a crack, a seam)
  line(a, b, col, eps = 1.6, on = false) {
    const p = M.Q(a), q = M.Q(b), n = Math.max(1, Math.ceil(Math.max(Math.abs(q.x - p.x), Math.abs(q.y - p.y))));
    for (let i = 0; i <= n; i++) {
      const k = i / n, x = Math.floor(lerp(p.x, q.x, k) - PR.ox), y = Math.floor(lerp(p.y, q.y, k) - PR.oy), z = lerp(p.z, q.z, k);
      if (x < 1 || y < 1 || x >= PR.w - 1 || y >= PR.h - 1) continue;
      const j = y * PR.SW + x;
      if (SC.m[j] ? SC.z[j] > z + eps : on) continue;
      PR.col[j] = col; PR.id[j] = PR.cur;
    }
  },
  // One strand (fur, weed, bristles): from p along v, bending as it falls.
  hair(p, v, len, R, tone, wide = 1, fall = 0, eps = 1.5) {
    const n = Math.max(2, Math.round(len)), top = R.length - 1;
    let a = p, d = M.norm(v);
    for (let i = 0; i < n; i++) {
      const k = i / n, c = R[clamp(Math.round((tone * 0.75 + k * 0.35) * top), 0, top)];
      M.dot(a, c, eps);
      if (wide > 1 && k < 0.6) M.dot({ ...a, x: a.x + 1 }, R[clamp(Math.round((tone * 0.75 + k * 0.35) * top) - 1, 0, top)], eps);
      a = M.add(a, d); d = M.norm({ x: d.x, y: d.y, u: d.u - fall });
      if (a.u < MO.floor + 0.5) break;
    }
    return a;
  },
  // whether nothing nearer covers a point
  seen(p, eps = 1.6) { const q = M.Q(p), x = Math.floor(q.x - PR.ox), y = Math.floor(q.y - PR.oy); return x < 1 || y < 1 || x >= PR.w - 1 || y >= PR.h - 1 || !SC.m[y * PR.SW + x] || SC.z[y * PR.SW + x] <= q.z + eps; },
  glow(p, r, a, c) { const q = M.Q(p); MO.st.glow.push({ x: q.x, y: q.y, r, a, c }); },
  // a single pixel of light over the sprite
  ember(p, c, a = 1) { const q = M.Q(p); MO.st.fx.push({ x: Math.round(q.x), y: Math.round(q.y), c, a }); },
  rnd(k, rate = 1) { const v = Math.sin((Math.floor(MO.tick * rate) + 1) * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); },
  wave(i, sp = 0.7) { return Math.sin(MO.tick * sp + i * 1.7); },

  // A burning eye, or a slit if w > 1. Only shows when it faces the viewer.
  eye(p, out, w = 1, size = 2.4, a = 0.4) {
    if (M.face(out) < -0.05) return;
    const C = MO.K.C;
    let seen = false;
    for (let i = 0; i < w; i++) seen = M.dot({ ...p, x: p.x + i - (w - 1) / 2 }, C.eyeP, 2.4) || seen;
    if (seen) M.glow(p, size, a, C.glow);
  },
};

// opts: rig, kit, shadow, alpha, tint, eyeBright, light, rim, cue, fast, still
function pixMon(g, J, styleKey, kit, opts = {}) {
  const rig = opts.rig, mem = (rig.spr = rig.spr || {});
  // one facing for the whole body
  mem.dB = dirFine(opts.yaw === undefined ? rig.ang : opts.yaw, mem.dB);
  const gait = rig.feet && rig.feet.on ? Math.floor(rig.feet.phase * 8) % 8 : rig.flap !== undefined ? Math.floor(rig.flap * 8) : -1;
  if (mem.beat === undefined) mem.beat = Math.random();
  const tick = opts.still ? 0 : Math.floor(G.time * (opts.fast ? 30 : 15) + mem.beat);
  const tk = opts.tint && opts.tint.a > 0 ? Math.ceil(opts.tint.a * 6) / 6 : 0;
  if (sprDue(mem, [tk, tk ? opts.tint.color : '', styleKey, opts.shadow ? 1 : 0, opts.rim, opts.cue].join(), tick + gait * 1e6 + mem.dB * 1e9)) {
    const turn = mem.dB * FINE_ANG - (opts.yaw === undefined ? rig.ang : opts.yaw), K = kitColors(kit, styleKey, opts.shadow), B = kit.box;
    Object.assign(MO, { rc: Math.cos(turn), rn: Math.sin(turn), o: J.root, T: kit.tilt || 0.5, st: mem, K, tick: Math.floor(G.time * 12), floor: -J.root.u * ART_S });
    prBegin(-B[0], -B[1], B[0], B[2]);
    mem.glow = []; mem.fx = [];
    scBegin(K.mats);
    kit.paint(M, J, K, { dB: mem.dB, c: Math.cos(mem.dB * FINE_ANG), n: Math.sin(mem.dB * FINE_ANG), tick: MO.tick, m: opts.m || {} });
    if (opts.shadow) burnShadow(Math.floor(G.time * 12), kit.burn || 1);
    const h = M.L(J.head || J.O), c = M.Q(J.chest ? M.L(J.chest) : J.O ? M.L(J.O) : h), q = M.Q(h);
    mem.at = { hx: q.x, hy: q.y, cx: c.x, cy: c.y, b: mem.dB, h: mem.dB };   // for tools/sync.html
    // (a ghost: below the hips it passes into smoke, gone by about the feet. opts.ghost: { k, col })
    if (opts.ghost && opts.ghost.k > 0.02 && J.O && J.l0) { const hy = M.Q(M.L(J.O)).y, fy = Math.max(M.Q(M.L(J.l0[2])).y, M.Q(M.L(J.l1[2])).y); PR.ghost = { top: hy - 3, bot: hy + Math.max(8, fy - hy) * 0.8, k: opts.ghost.k, col: opts.ghost.col, t: G.time }; }
    sprKeep(mem, true, tk ? { color: opts.tint.color, a: tk } : null, opts.rim);
  }
  sprDone();
  sprPlace(g, mem, scrX(J.root.x, J.root.y), scrY(J.root.x, J.root.y, J.root.u), { ...opts, glow: opts.eyeBright });
}

'use strict';
// Chiyo's silk: how it moves, and how it is drawn.
//
// Other monsters' robes are flat pieces, each with one brightness. That suits torn cloaks, but makes silk
// look folded out of card. Here a piece of cloth is a grid of points. Its brightness comes from the way
// the whole surface curves, so it runs smoothly across, and each side can be its own colour: the lining
// shows wherever the cloth turns over. Dye and patterns belong to the cloth, so they move with it.

// ---------------------------------------------------------------- how it moves

// A hanging piece of cloth, in ground units: lines of points side by side, each hung from its own anchor.
// len: how long each line is (art pixels). gap: how far apart they hang. A single line is a lock of hair.
// spread: how much further apart they are at the bottom, wide: how close they can be pushed together
// slack: how much shorter it can bunch up (a share of its length)
// lean: the least either diagonal of a square of it can be (a share of its length). Without this, the lines
//       can all slide onto each other, and a wide sleeve turns into a rope
// most: how fast it can be thrown (ground units a second), rise: below 1, it's held back as it goes up
// push: a steady wind { x, y, u }, set by whoever owns it. It's felt more toward the free end
// curl: how strongly a slow up and down wave runs along it in that wind
// g: how heavily it falls, air: how much the air slows it, body: how far out it's kept from her body
class ChHang {
  constructor(o) { Object.assign(this, { rows: 7, gap: 0, g: 560, air: 3.2, body: 1, wind: 1, seed: 0, stiff: 0.3, wide: 0.72, spread: 0, most: 760, rise: 1, slack: 0.8, lean: 0 }, o); this.cols = this.len.length; this.n = null; }

  step(dt, at, hit, time) {
    const { cols, rows, len } = this, seg = c => len[c] * AU / (rows - 1);
    if (!this.n) this.n = at.map((a, c) => Array.from({ length: rows }, (_, r) => ({ x: a.x, y: a.y, u: a.u - seg(c) * r, px: a.x, py: a.y, pu: a.u - seg(c) * r })));
    const N = this.n, damp = Math.exp(-this.air * dt), w = this.wind * 26;
    for (let c = 0; c < cols; c++) {
      Object.assign(N[c][0], { x: at[c].x, y: at[c].y, u: at[c].u });
      for (let r = 1; r < rows; r++) {
        const p = N[c][r], k = r / (rows - 1), v = Math.hypot(p.x - p.px, p.y - p.py, p.u - p.pu), slow = damp * Math.min(1, this.most * dt / (v || 1));
        const vx = (p.x - p.px) * slow, vy = (p.y - p.py) * slow, vu = (p.u - p.pu) * slow * (p.u > p.pu ? this.rise : 1);
        p.px = p.x; p.py = p.y; p.pu = p.u;
        // a light, uneven breeze, which reaches each line a moment after the one before
        const s = time * 1.15 + this.seed - k * 1.5 - c * 0.22;
        p.x += vx + (Math.sin(s) + Math.sin(s * 2.3 + 1) * 0.5) * w * k * dt * dt;
        p.y += vy + Math.sin(s * 0.8 + 2) * w * 0.5 * k * dt * dt;
        p.u += vu - this.g * dt * dt;
        if (this.push) { const gust = (0.75 + 0.25 * Math.sin(time * 1.3 + this.seed * 0.7 - k * 2.4) + 0.14 * Math.sin(time * 3.1 + this.seed * 1.9 - k * 4)) * (0.25 + k * 0.9) * dt * dt; p.x += this.push.x * gust; p.y += this.push.y * gust; p.u += this.push.u * gust + (this.curl || 0) * Math.sin(time * 1.5 + this.seed * 2.1 - k * 5.2) * k * dt * dt; }
      }
    }
    for (let it = 0; it < 5; it++) {
      for (let c = 0; c < cols; c++) {
        const L = seg(c);
        for (let r = 1; r < rows; r++) {
          const a = N[c][r - 1], p = N[c][r], dx = p.x - a.x, dy = p.y - a.y, du = p.u - a.u, d = Math.hypot(dx, dy, du) || 1e-6;
          if (d > L || d < L * this.slack) {
            const m = (d - (d > L ? L : L * this.slack)) / d, ka = r === 1 ? 0 : 0.35, kb = 1 - ka;
            a.x += dx * m * ka; a.y += dy * m * ka; a.u += du * m * ka;
            p.x -= dx * m * kb; p.y -= dy * m * kb; p.u -= du * m * kb;
          }
          // it never folds sharply from one point to the next
          if (r > 1) {
            const b = N[c][r - 2], ex = p.x - b.x, ey = p.y - b.y, eu = p.u - b.u, e = Math.hypot(ex, ey, eu) || 1e-6, lo = L * 1.5;
            if (e < lo) { const m = (lo - e) / e * this.stiff; p.x += ex * m; p.y += ey * m; p.u += eu * m; }
          }
        }
      }
      for (let r = 1; r < rows; r++) for (let c = 1; c < cols; c++) {
        const a = N[c - 1][r], b = N[c][r], gap = (Array.isArray(this.gap) ? this.gap[c - 1] : this.gap) * (1 + this.spread * r / (rows - 1)) * AU, dx = b.x - a.x, dy = b.y - a.y, du = b.u - a.u, d = Math.hypot(dx, dy, du) || 1e-6;
        const lo = gap * this.wide, hi = gap * 1.06;
        if (d < lo || d > hi) {
          const m = (d - (d < lo ? lo : hi)) / d * 0.5;
          a.x += dx * m; a.y += dy * m; a.u += du * m; b.x -= dx * m; b.y -= dy * m; b.u -= du * m;
        }
      }
      if (this.lean) for (let c = 1; c < cols; c++) {
        const g = (Array.isArray(this.gap) ? this.gap[c - 1] : this.gap) * AU, L = (seg(c - 1) + seg(c)) / 2;
        for (let r = 1; r < rows; r++) for (let k = 0; k < 2; k++) {
          const a = N[c - 1][r - k], b = N[c][r - 1 + k], lo = Math.hypot(g * (1 + this.spread * r / (rows - 1)), L) * this.lean, dx = b.x - a.x, dy = b.y - a.y, du = b.u - a.u, d = Math.hypot(dx, dy, du) || 1e-6;
          if (d >= lo) continue;
          // the top row is held by her arm, so only the lower point moves
          const m = (lo - d) / d, ka = r - k === 0 ? 0 : r === 1 ? 1 : 0.5, kb = 1 - ka;
          a.x -= dx * m * ka; a.y -= dy * m * ka; a.u -= du * m * ka; b.x += dx * m * kb; b.y += dy * m * kb; b.u += du * m * kb;
        }
      }
      if (it !== 2 && it !== 4) continue;
      for (let c = 0; c < cols; c++) for (let r = 1; r < rows; r++) {
        const p = N[c][r];
        if (hit && this.body) {
          // being pushed out of her body doesn't throw it
          const x = p.x, y = p.y;
          hit(p, this.body);
          p.px += (p.x - x) * 0.85; p.py += (p.y - y) * 0.85;
        }
        if (p.u < 1.2 * AU) { p.u = 1.2 * AU; p.px += (p.x - p.px) * 0.4; p.py += (p.y - p.py) * 0.4; }
      }
    }
  }
  out() { return this.n.flat().map(p => ({ x: p.x, y: p.y, u: p.u })); }
}

// ---------------------------------------------------------------- how it is drawn

// The smooth curve through b and c, between the points either side of them.
function chCurve(a, b, c, d, t) {
  const t2 = t * t, t3 = t2 * t, A = (-t3 + 2 * t2 - t) / 2, B = (3 * t3 - 5 * t2 + 2) / 2, C = (-3 * t3 + 4 * t2 + t) / 2, E = (t3 - t2) / 2;
  return { x: a.x * A + b.x * B + c.x * C + d.x * E, y: a.y * A + b.y * B + c.y * C + d.y * E, u: a.u * A + b.u * B + c.u * C + d.u * E };
}
// a point part of the way along a list of points
function chAlong(L, t) {
  const n = L.length - 1, q = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(q));
  return chCurve(L[Math.max(0, i - 1)], L[i], L[i + 1], L[Math.min(n, i + 2)], q - i);
}
// the same grid, with more points in it
function chFine(G, R, C) {
  const rows = G.map(r => Array.from({ length: C + 1 }, (_, c) => chAlong(r, c / C))), out = [];
  const cols = Array.from({ length: C + 1 }, (_, c) => rows.map(q => q[c]));
  for (let r = 0; r <= R; r++) out.push(cols.map(L => chAlong(L, r / R)));
  return out;
}

// A piece of cloth. P[row][column] are points as drawn, rows running down it. out: 1 if its outside is
// the way (columns x rows) points, -1 if it's the other side.
// front and back(u, v, x, y): the material's number (0 for a hole). u runs across the cloth and v down it
// shade(u, v): added to the brightness
// knee: past this brightness it only brightens a quarter as fast. Pale cloth facing the light burns out otherwise
// con: how strong the light and shadow are
// one: draw only the side that is the outside (for anything closed, the rest can't be seen)
const CH_BUF = { n: 0, q: null, v: null };
function chSheet(P, o) {
  const R = P.length, C = P[0].length, total = R * C, B = SC.b, SW = PR.SW, out = o.out || 1, dz = o.z || 0, con = o.con || 1, shine = o.gloss === undefined ? 0.14 : o.gloss, T = MO.T;
  // each point: where it is on screen and its depth (q), and its brightness from either side (v)
  if (total > CH_BUF.n) { CH_BUF.n = total; CH_BUF.q = new Float64Array(total * 3); CH_BUF.v = new Float32Array(total * 2); }
  const q = CH_BUF.q, v = CH_BUF.v, ox = PR.ox, oy = PR.oy, right = PR.w - 1, low0 = PR.h - 1;
  for (let r = 0, i = 0; r < R; r++) for (let c = 0; c < C; c++, i += 3) { const p = P[r][c]; q[i] = p.x - ox; q[i + 1] = p.y * T - p.u - oy; q[i + 2] = (p.y + p.u * T) * 0.9; }
  const lit = (dif, sp) => 0.3 + (dif > 0 ? Math.pow(dif, 1.35) * 0.48 : 0) + (sp > 0.6 ? Math.pow(sp, 14) * shine : 0);
  for (let r = 0, i = 0; r < R; r++) for (let c = 0; c < C; c++, i++) {
    const a = (c ? i - 1 : i) * 3, b = (c < C - 1 ? i + 1 : i) * 3, d = (r ? i - C : i) * 3, e = (r < R - 1 ? i + C : i) * 3;
    const ux = q[b] - q[a], uy = q[b + 1] - q[a + 1], uz = q[b + 2] - q[a + 2], vx = q[e] - q[d], vy = q[e + 1] - q[d + 1], vz = q[e + 2] - q[d + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    const dif = (nx * SCL[0] + ny * SCL[1] + nz * SCL[2]) / l, sp = (nx * SCH[0] + ny * SCH[1] + nz * SCH[2]) / l, more = o.shade ? o.shade(c / (C - 1), r / (R - 1)) : 0;
    v[i * 2] = 0.54 + (lit(dif, sp) - 0.54) * con + more; v[i * 2 + 1] = 0.54 + (lit(-dif, -sp) - 0.54) * con + more;
  }
  const knee = o.knee || 9, iu = 1 / (C - 1), iv = 1 / (R - 1), front = o.front, back = o.back || o.front;
  const tri = (r0, c0, r1, c1, r2, c2) => {
    const k0 = r0 * C + c0, k1 = r1 * C + c1, k2 = r2 * C + c2, a = k0 * 3, b = k1 * 3, c = k2 * 3;
    const ax = q[a], ay = q[a + 1], bx = q[b], by = q[b + 1], cx = q[c], cy = q[c + 1], den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (den < 1e-4 && den > -1e-4) return;
    // which side of it faces the viewer
    const side = den > 0 ? 0 : 1, face = (side ? -out : out) > 0;
    if (!face && o.one) return;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(right, Math.ceil(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(low0, Math.ceil(Math.max(ay, by, cy)));
    if (x0 > x1 || y0 > y1) return;
    const mat = face ? front : back, low = face ? 0 : o.dark || 0, least = face ? 0 : o.least || 0, va = v[k0 * 2 + side], vb = v[k1 * 2 + side], vc = v[k2 * 2 + side], az = q[a + 2] + dz, bz = q[b + 2] + dz, cz = q[c + 2] + dz;
    if (x0 < B[0]) B[0] = x0; if (y0 < B[1]) B[1] = y0; if (x1 > B[2]) B[2] = x1; if (y1 > B[3]) B[3] = y1;
    const ia = (by - cy) / den, ib = (cy - ay) / den, Z = SC.z;
    for (let y = y0; y <= y1; y++) {
      const py = y + 0.5 - cy;
      let wa = ((by - cy) * (x0 + 0.5 - cx) + (cx - bx) * py) / den, wb = ((cy - ay) * (x0 + 0.5 - cx) + (ax - cx) * py) / den;
      for (let x = x0, i = y * SW + x0; x <= x1; x++, i++, wa += ia, wb += ib) {
        const wc = 1 - wa - wb;
        if (wa < -0.001 || wb < -0.001 || wc < -0.001) continue;
        const z = wa * az + wb * bz + wc * cz;
        if (z <= Z[i]) continue;
        const m = mat((wa * c0 + wb * c1 + wc * c2) * iu, (wa * r0 + wb * r1 + wc * r2) * iv);
        if (!m) continue;
        Z[i] = z; SC.m[i] = m; let l = wa * va + wb * vb + wc * vc - low; if (l > knee) l = knee + (l - knee) * 0.25; SC.v[i] = l < least ? least : l;
      }
    }
  };
  for (let r = 0; r < R - 1; r++) for (let c = 0; c < C - 1; c++) { tri(r, c, r, c + 1, r + 1, c + 1); tri(r, c, r + 1, c + 1, r + 1, c); }
}

// A lock of hair: a flat ribbon that always faces the viewer, so it never goes thin or lumpy. L: points as
// drawn, from its root to its tip. wide(t): half its width
function chLock(L, wide, o) {
  const N = o.n || 14, P = Array.from({ length: N + 1 }, (_, i) => chAlong(L, i / N)), sx = p => p.x, sy = p => p.y * MO.T - p.u;
  chSheet(P.map((p, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)], dx = sx(b) - sx(a), dy = sy(b) - sy(a), l = Math.hypot(dx, dy) || 1, w = wide(i / N);
    return [-1, 0, 1].map(k => ({ x: p.x - dy / l * w * k, y: p.y, u: p.u - dx / l * w * k }));
  }), o);
}

// A cherry blossom, as pixels [x, y, tone]: five petals round a heart. thin: 1 seen straight on, less
// when it's seen from the side. tone: 0 the heart, 1 near it, 2 the petals
const CH_STAMPS = {
  1: ['.a.', 'aoa', '.a.'],
  2: ['..a..', 'aabaa', 'aboba', '.a.a.'],
  3: ['..aaa..', 'aa.a.aa', 'aaabaaa', '..bob..', '.aabaa.', '.aa.aa.'],
};
const chStamps = {};
function chStamp(r, thin = 1) {
  thin = thin > 0.85 ? 1 : thin > 0.6 ? 0.72 : 0.45;
  const size = r > 2.7 ? 3 : r > 2 ? 2 : 1, key = size + ',' + thin;
  if (chStamps[key]) return chStamps[key];
  const A = CH_STAMPS[size], seen = new Map(), cx = (A[0].length - 1) / 2, cy = size;
  A.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '.') return;
    const X = Math.round((x - cx) * thin), k = X + ',' + y, t = 'oba'.indexOf(c);
    if (!seen.has(k) || t < seen.get(k)[2]) seen.set(k, [X, y - cy, t]);
  }));
  return (chStamps[key] = [...seen.values()]);
}

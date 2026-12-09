'use strict';
// The Ronin General's courtyard (plan 19 section 4; reference ref/temple/01-courtyard.png): a walled mountain temple
// court. Pale raked gravel in long waves, raked in rings round four sunk ink wells; a stone kerb; covered walkways on
// three sides with red lacquered posts and paper screens; a huge blank hanging scroll on the back wall; dark tiled roofs;
// pines and misty mountains beyond; at the front a stone wall, steps down and a red railing. Overcast, soft light.
// Painted once into one picture in art pixels (like Chiyo's garden), the floor plane and the sky band above it.
// The room is W x H in the world (0..1600, 0..1500): the gravel is exactly that.

const RN_COURT = { W: 1600, H: 1500, ox: 500, oy: 400, sky: 330 };
// the ink wells, in the world
const RN_WELLS = [[250, 230], [1350, 230], [250, 1270], [1350, 1270]];
const rnArt = (x, y) => [x * ART_S, y * TILT * ART_S];
const RN_WELLS_ART = RN_WELLS.map(([x, y]) => rnArt(x, y));
const RN_RING = 84;   // how far the rings raked round a well reach (art pixels)

// The rake, in art pixels: waves across the court, rings round each well. v counts grooves (a groove where v's
// fraction is small); rnRake gives the groove and the way it runs, which the ink follows when it bleeds.
function rnRakeV(x, y) {
  for (const [cx, cy] of RN_WELLS_ART) { const d = Math.hypot(x - cx, (y - cy) / 0.6); if (d < RN_RING) return d / 6.5; }
  return (y + 5 * Math.sin(x * 0.045 + 0.7) + 3 * Math.sin(x * 0.017)) / 7;
}
function rnRake(x, y) {
  const v = rnRakeV(x, y), fr = v - Math.floor(v); if (fr > 0.22) return null;
  for (const [cx, cy] of RN_WELLS_ART) {
    const dx = x - cx, dy = (y - cy) / 0.6, d = Math.hypot(dx, dy);
    if (d < RN_RING) return { g: 1, mid: fr > 0.03 && fr < 0.19, tx: -dy / (d || 1), ty: dx / (d || 1) * 0.6 };
  }
  const dy = -(5 * 0.045 * Math.cos(x * 0.045 + 0.7) + 3 * 0.017 * Math.cos(x * 0.017)), l = Math.hypot(1, dy);
  return { g: 1, mid: fr > 0.03 && fr < 0.19, tx: 1 / l, ty: dy / l };
}

const RnCourt = {
  paint() {
    const C = RN_COURT, ox = Math.round(C.ox * ART_S), oy = Math.round(C.oy * TILT * ART_S), sky = C.sky;
    const w = Math.ceil((C.W + C.ox * 2) * ART_S), h = Math.ceil((C.H + C.oy * 2) * TILT * ART_S) + sky;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'), img = g.createImageData(w, h), px = new Uint32Array(img.data.buffer);
    const T = a => a.map(PK);
    // (x, y) in art pixels of the floor plane: the gravel's corner is (0, 0)
    const put = (x, y, c) => { x = Math.round(x) + ox; y = Math.round(y) + oy + sky; if (x >= 0 && y >= 0 && x < w && y < h) px[y * w + x] = c; };
    const rect = (x0, y0, x1, y1, f) => { for (let y = Math.floor(y0); y < y1; y++) for (let x = Math.floor(x0); x < x1; x++) { const c = f(x, y); if (c) put(x, y, c); } };
    const noise = (x, y, s, k) => { const X = Math.floor(x / s), Y = Math.floor(y / s), u = smooth(x / s - X), v = smooth(y / s - Y); return lerp(lerp(hash2(X, Y, k), hash2(X + 1, Y, k), u), lerp(hash2(X, Y + 1, k), hash2(X + 1, Y + 1, k), u), v); };
    const FW = Math.round(C.W * ART_S), FH = Math.round(C.H * TILT * ART_S), X0 = -ox, Y0 = -oy - sky, X1 = w - ox, Y1 = h - oy - sky;

    const SKY = T(['#c9cbd0', '#d3d5d9', '#dcdee1', '#e5e6e8']), MT = [T(['#a7aab2', '#b4b7be']), T(['#8f939c', '#9ea2aa']), T(['#787c86', '#868a94'])];
    const PINE = T(['#1c2a26', '#263a32', '#33493e', '#43594b']), ROCK = T(['#4c4c52', '#64646a', '#7e7e84', '#9a9aa0']);
    const GRAV = T(['#aeaba4', '#c6c3bc', '#dddad2', '#e6e3dc', '#efede7']);
    const STONE = T(['#5c5c62', '#76767c', '#8e8e94', '#a6a6ac', '#bcbcc0']);
    const WOOD = T(['#2e2018', '#46301f', '#5e4029', '#765236', '#8a6444']);
    const RED = T(['#4a1210', '#7a1e1a', '#a42a22', '#c43a2c', '#d8553e']), GOLD = T(['#7a5a22', '#b08a34', '#d8b456']);
    const ROOF = T(['#24252b', '#33343b', '#43444c', '#55565e', '#6a6b73']), PAPER = T(['#b8b0a0', '#d4ccba', '#e6e0d0', '#f0ebdf']), LAT = PK('#5e4c3a');
    const WATER = T(['#141a22', '#1e2630', '#2c3644', '#56606e']), BAMBOO = T(['#3e5a2a', '#58783a', '#7c9a50', '#a4bc72']);

    // ---- the wooded slopes round the temple, under everything else
    rect(X0, -170, X1, Y1, (x, y) => { const n = noise(x, y, 5, 81) * 0.7 + noise(x, y, 17, 82) * 0.5; return PINE[clamp(Math.floor(n * 3.2 - 0.5), 0, 3)]; });
    // ---- sky, misty mountains, pines: everything behind the roofs
    rect(X0, Y0, X1, -150, (x, y) => {
      let c = SKY[clamp(Math.floor((y - Y0) / 30 + (hash2(x, y, 1) - 0.5) * 0.6), 0, 3)];
      for (let l = 0; l < 3; l++) { const top = Y0 + 40 + l * 30 + (1 - noise(x + l * 300, 0, 90 - l * 20, 11 + l)) * 60 - noise(x, l, 24, 21 + l) * 10; if (y > top) c = MT[l][(noise(x, y, 7, 31 + l) > 0.6) ? 1 : 0]; }
      // mist lying in the valleys
      const m = noise(x * 0.3, y * 3, 40, 41) - Math.abs(((y - Y0) % 46) - 30) / 60; if (y > Y0 + 110 && hash2(x, y, 42) < (m - 0.38) * 3) c = SKY[2 + (m > 0.6 ? 1 : 0)];
      return c;
    });
    const pine = (cx, cy, s, seed) => {
      // a pine: a leaning trunk, flat round tiers of needles
      for (let j = 0; j < 40 * s; j++) for (let i = -2; i <= 2; i++) put(cx + i + j * 0.15, cy - j, WOOD[i === 2 ? 0 : 1]);
      for (let t = 0; t < 4; t++) {
        const tx = cx + (hash2(t, seed) - 0.5) * 40 * s + t * 3, ty = cy - (16 + t * 13) * s, rx = (26 - t * 4) * s, ry = 7 * s;
        rect(tx - rx - 2, ty - ry - 2, tx + rx + 2, ty + ry + 2, (x, y) => { const e = Math.hypot((x - tx) / rx, (y - ty) / ry) + (noise(x, y, 3, seed + t) - 0.5) * 0.5; if (e > 1) return 0; const up = (y - ty) / ry; return PINE[clamp(Math.floor(2.4 - up * 1.6 - e * 0.6 + (hash2(x, y, seed) - 0.5)), 0, 3)]; });
      }
    };

    // ---- the back hall: roof, eaves, lintel, posts and screens, the scroll, the walkway
    const BW = -190, BT = BW - 64, ridge = BT - 8;   // its wall's top, the roof's eave line and top
    pine(-120, BT - 10, 1.3, 5); pine(FW + 110, BT - 4, 1.2, 9); pine(-40, ridge + 4, 0.9, 13); pine(FW + 40, ridge + 6, 0.8, 17);
    rect(-150, ridge - 6, FW + 150, BW - 14, (x, y) => {
      // tiles: columns of round tiles running down the slope, rows every 7 px, the ridge darker, the ends swept up
      const curl = Math.max(0, Math.abs(x - FW / 2) - FW / 2 - 60) * 0.18;
      if (y < ridge - curl) return 0;
      if (y < ridge + 3 - curl) return ROOF[0];
      const col = (x + 1000) % 6, row = (y - ridge) % 7;
      return ROOF[col === 0 ? 0 : row === 0 ? 1 : col < 3 ? 3 : 2] ;
    });
    rect(-150, BW - 14, FW + 150, BW - 8, (x, y) => (y < BW - 12 ? ROOF[0] : (x % 9 < 2 ? GOLD[0] : RED[1])));   // the eave and its red beam
    rect(-90, BW - 8, FW + 90, -44, (x, y) => {
      // posts every 72 px; between them paper screens on a dark wood skirting
      const p = (x + 1000) % 72;
      if (p < 7) return y < BW - 4 ? GOLD[1] : RED[p === 0 || p === 6 ? 0 : p < 3 ? 4 : 2];
      if (y < BW - 4) return RED[1];
      if (y > -60) return WOOD[(x % 12 === 0) ? 0 : 2];
      const lx = (p - 7) % 11, ly = (y - BW) % 12;
      return lx === 0 || ly === 0 ? LAT : PAPER[hash2(x, y, 5) < 0.1 ? 1 : 2];
    });
    // the scroll: a huge blank sheet on a gold rod, a dark brocade border
    const sx0 = Math.round(FW / 2 - 92), sx1 = Math.round(FW / 2 + 92), sy0 = BW - 2, sy1 = -52;
    rect(sx0 - 6, sy0 - 4, sx1 + 6, sy0, (x) => (x < sx0 - 2 || x > sx1 + 2 ? GOLD[2] : GOLD[1]));
    rect(sx0, sy0, sx1, sy1, (x, y) => {
      const e = Math.min(x - sx0, sx1 - 1 - x, y - sy0, sy1 - 1 - y);
      if (e < 4 || y > sy1 - 8) return ROOF[(x + y) % 5 === 0 ? 3 : 1];
      return PAPER[noise(x, y, 6, 61) > 0.7 ? 2 : 3];
    });
    rect(sx0 - 3, sy1, sx1 + 3, sy1 + 3, () => ROOF[0]);
    // the walkway: boards, then its front face over the kerb
    rect(-90, -44, FW + 90, -16, (x, y) => (y === -44 ? WOOD[0] : WOOD[(y + 44) % 6 === 0 ? 1 : (hash2(x >> 3, (y + 44) / 6 | 0, 7) > 0.5 ? 3 : 2)]));
    rect(-90, -16, FW + 90, -6, (x, y) => ((x + 1000) % 72 < 7 ? WOOD[0] : WOOD[y < -14 ? 3 : 1]));

    // ---- the side walkways: kerb, boards, a screen wall seen edge on, the roof beyond
    for (const s of [-1, 1]) {
      const edge = s < 0 ? -8 : FW + 8, at = k => edge + s * k;
      rect(Math.min(at(0), at(58)), -44, Math.max(at(0), at(58)), FH + 8, (x, y) => WOOD[Math.abs(x - edge) % 7 === 0 ? 1 : (hash2((y + 500) >> 4, Math.abs(x - edge) / 7 | 0, 9) > 0.5 ? 3 : 2)]);
      rect(Math.min(at(58), at(76)), -50, Math.max(at(58), at(76)), FH + 4, (x, y) => {
        const p = (y + 1000) % 64;
        if (p < 5) return RED[p < 2 ? 3 : 1];
        return (y + 1000) % 9 === 0 || Math.abs(x - at(67)) < 1 ? LAT : PAPER[s < 0 ? 1 : 2];
      });
      rect(Math.min(at(76), at(170)), -60, Math.max(at(76), at(170)), FH + 10, (x, y) => {
        const k = Math.abs(x - edge) - 76;
        if (k < 3) return ROOF[0];
        return ROOF[(y + k * 0.4 + 1000) % 6 < 1 ? 0 : k % 7 === 0 ? 1 : k > 80 ? 1 : 3 - (k > 50 ? 1 : 0)];
      });
      // red posts standing along its inner edge, with lanterns on some
      for (let y = 8; y < FH; y += 64) {
        rect(at(54) - 2, y - 34, at(54) + 3, y, (x, yy) => RED[x === at(54) - 2 ? 1 : yy < y - 32 ? 4 : 2]);
        if ((y / 64 | 0) % 2) rect(at(48) - 3, y - 26, at(48) + 3, y - 16, (x, yy) => (yy === y - 26 || yy === y - 17 ? ROOF[0] : PAPER[3]));
      }
    }

    // ---- the kerb round the gravel
    const kerb = (x, y) => STONE[(Math.floor((x + 1000) / 14) + Math.floor((y + 1000) / 6)) % 2 ? 3 : 2];
    rect(-8, -6, FW + 8, 0, kerb); rect(-8, FH, FW + 8, FH + 7, kerb); rect(-8, 0, 0, FH, kerb); rect(FW, 0, FW + 8, FH, kerb);

    // ---- the gravel
    rect(0, 0, FW, FH, (x, y) => {
      const v = rnRakeV(x, y), fr = v - Math.floor(v), n = hash2(x, y, 9);
      let k = 3 + (n < 0.08 ? -1 : n > 0.93 ? 1 : 0);
      if (fr < 0.08) k = 0; else if (fr < 0.2) k = 1; else if (fr < 0.28) k = 4;
      return GRAV[k];
    });
    // the ink wells: each a basin cut from one rough stone, sunk level with the gravel. Its rim is uneven and rounded
    // over (lit from the upper left, smooth patches of grain, no speckle), its outer face shows on the near side, its
    // inner wall on the far side, and inside it still black ink holding a pale band of the overcast sky, two faint
    // rings and a wet sheen. Ink has run over the lip in one place; a few loose stones lie in the raked rings.
    const INKW = T(['#060609', '#0c0c11', '#15151c', '#20212a', '#363944', '#596070', '#8c929e']);
    const GRIT = T(['#4e4e55', '#66666d', '#7f7f86', '#98989e', '#b2b2b6', '#c8c8ca']);
    RN_WELLS_ART.forEach(([cx, cy], wi) => {
      const RX = 34, RY = 20, sd = wi * 1.7 + 0.4;
      const wob = (a, k) => 1 + 0.025 * Math.sin(3 * a + sd) + 0.016 * Math.sin(5 * a + sd * 2.3 + k) + 0.01 * Math.sin(9 * a - sd + k * 2);
      const stain = 1.5 + Math.sin(sd * 3.1) * 0.5;   // where ink ran over the lip (the near left or right)
      // the ink's run over the lip: a thin line out from the inside edge along this way, wider where it pooled
      const sx = Math.cos(stain), sy = Math.sin(stain), run = (x, y, w) => { const ux = (x - cx) / RX, uy = (y - cy) / RY, along = ux * sx + uy * sy; return along > 0.6 && Math.abs((-ux * sy + uy * sx) * RX) < w * (0.7 + (along - 0.6) * 2.4); };
      const angD = (a, b) => Math.abs(((a - b) % TAU + TAU * 1.5) % TAU - Math.PI);
      // loose stones first: under the rim's shadow
      for (let k = 0; k < 4; k++) {
        const a = sd * 2 + k * 1.9 + Math.sin(k * 7 + sd) * 0.5, rr = 1.2 + 0.18 * hash2(k, wi, 5), px0 = cx + Math.cos(a) * RX * rr, py0 = cy + Math.sin(a) * RY * rr, r = 2 + Math.round(hash2(k, wi, 6) * 2);
        rect(px0 - r - 1, py0 - r, px0 + r + 2, py0 + r + 2, (x, y) => {
          const ex = (x - px0) / r, ey = (y - py0) / (r * 0.7); if (ex * ex + ey * ey > 1) return Math.hypot(ex - 0.2, ey - 0.9) < 0.9 ? GRAV[1] : 0;
          return GRIT[ey < -0.3 && ex < 0.3 ? 4 : ey > 0.45 ? 1 : 2 + (noise(x, y, 2, 40 + k) > 0.6 ? 1 : 0)];
        });
      }
      rect(cx - RX - 6, cy - RY - 5, cx + RX + 7, cy + RY + 9, (x, y) => {
        const dx = (x - cx) / RX, dy = (y - cy) / RY, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), out = wob(a, 0), inn = 0.64 * wob(a, 1.3);
        const grain = noise(x, y, 3, 50 + wi) * 0.6 + noise(x, y, 9, 60 + wi) * 0.4;
        if (d > out) {
          // its near side's outer face, 3 px tall, and the shadow it throws on the gravel
          const af = Math.atan2((y - 4 - cy) / RY, dx);
          if (dy > 0 && Math.hypot(dx, (y - 4 - cy) / RY) <= wob(af, 0)) {
            if (run(x, y - 3, 1.4)) return GRIT[0];
            const k = y - (cy + Math.sqrt(Math.max(0, 1 - dx * dx / (out * out))) * RY * out);
            return GRIT[k < 1 ? 3 : k < 2 ? 1 : grain > 0.62 ? 1 : 0];
          }
          const e = d - out;
          if (e < 0.05 + Math.max(0, dy) * 0.07) return GRAV[dy > -0.2 ? 1 : 2];
          if (e < 0.1 + Math.max(0, dy) * 0.1 && dy > -0.4) return GRAV[2];
          return 0;
        }
        if (d > inn) {
          // the rim, rounded over: t 0 at the inside edge, 1 at the outside
          const t = (d - inn) / (out - inn), lit = -(dx * 0.55 + dy * 0.85) / (d || 1);
          if (run(x, y, 1.8)) return t < 0.3 ? INKW[2] : GRIT[t > 0.7 ? 1 : 0];
          if (t < 0.14 && dy > 0.1) return GRIT[4];
          if (t > 0.9 && dy < -0.2) return GRIT[5];
          const v = Math.sin(t * Math.PI) * 0.55 + (t - 0.5) * lit * 1.1 + (grain - 0.5) * 0.55 + 0.2;
          return GRIT[clamp(Math.round(1 + v * 3.4), 1, 5)];
        }
        // inside: the ink sits 4 px down; the far inner wall shows above it
        const iy = (y - cy - 5) / RY, ex = dx / (inn * 0.94), ey = iy / (inn * 0.9), di = Math.hypot(ex, ey);
        if (di > 1) return dy < 0 ? (di < 1.12 ? INKW[2] : GRIT[grain > 0.55 ? 1 : 0]) : INKW[1];
        // the ink: darker toward the walls, the sky's pale band held near the far side, two broken rings, a sheen
        let k = di > 0.84 ? 0 : 1;
        const band = 1 - Math.abs((ey + 0.42) / 0.2), fade = 1 - Math.abs(ex) / 0.75, wave = noise(x * 0.5, y * 2, 4, 70 + wi);
        if (band > 0 && fade > 0) { const q = band * fade * (0.6 + wave * 0.6); k = q > 0.75 ? 4 : q > 0.42 ? 3 : q > 0.15 ? 2 : k; }
        for (const rr of [0.38, 0.66]) if (Math.abs(di - rr) < 0.035 && Math.sin(Math.atan2(ey, ex) * 3 + sd + rr * 9) > -0.2) k = Math.max(k, 2);
        const hx = ex + 0.42, hy = ey + 0.5;
        if (hx * hx * 2 + hy * hy * 9 < 0.02) k = 6; else if (hx * hx * 2 + hy * hy * 9 < 0.06) k = Math.max(k, 5);
        return INKW[k];
      });
    });
    // the bamboo spout into a round stone basin, by the back right well
    { const bx = FW - 60, by = 16;
      rect(bx - 16, by - 6, bx + 16, by + 10, (x, y) => { const e = Math.hypot((x - bx) / 16, (y - by - 2) / 8); if (e > 1) return 0; return e < 0.62 ? WATER[(x + y) % 7 ? 1 : 3] : ROCK[y < by ? 3 : 2]; });
      rect(bx + 10, by - 50, bx + 15, by - 2, (x, y) => BAMBOO[x === bx + 10 ? 0 : (y + 100) % 16 === 0 ? 1 : x === bx + 11 ? 3 : 2]);
      for (let j = 0; j < 14; j++) for (let i = 0; i < 3; i++) put(bx + 12 - j, by - 44 + j * 0.45 + i, BAMBOO[i === 0 ? 3 : 1]);
      for (let j = 0; j < 10; j++) if (j % 3 !== 2) put(bx - 2, by - 38 + j * 3.4, PAPER[3]);
      for (const [rx, ry, r] of [[bx - 22, by + 4, 6], [bx + 20, by + 6, 5]]) rect(rx - r, ry - r, rx + r, ry + r, (x, y) => (Math.hypot(x - rx, (y - ry) * 1.4) < r ? ROCK[y < ry - 1 ? 3 : 1] : 0)); }

    // ---- the front: a stone wall down to the slope, steps in the middle, a red railing along the top
    const stepX0 = Math.round(FW / 2 - 60), stepX1 = Math.round(FW / 2 + 60);
    rect(-170, FH + 7, FW + 170, Y1, (x, y) => {
      const k = y - FH - 7;
      if (x >= stepX0 && x < stepX1) return STONE[k % 9 < 2 ? 0 : k % 9 < 4 ? 4 : 3];
      if (k > 70) return PINE[noise(x, y, 6, 71) > 0.55 ? 1 : 0];
      const row = Math.floor(k / 9), b = Math.floor((x + row * 11 + 1000) / 22);
      return (k % 9 === 0 || (x + row * 11 + 1000) % 22 === 0) ? STONE[0] : STONE[1 + (hash2(b, row, 3) > 0.6 ? 1 : 0)];
    });
    for (let x = -8; x < FW + 8; x++) {
      if (x >= stepX0 - 6 && x < stepX1 + 6) continue;
      for (const ry of [-20, -10]) { put(x, FH + 4 + ry, RED[3]); put(x, FH + 5 + ry, RED[1]); }
      const p = (x + 1000) % 56;
      if (p < 4 || x === stepX0 - 7 || x === stepX1 + 6) for (let y = FH - 22; y < FH + 6; y++) put(x, y, y < FH - 19 ? GOLD[2] : RED[p === 0 ? 1 : 2]);
    }
    for (const sx of [-150, FW + 150]) pine(sx, FH + 70, 1.1, sx > 0 ? 23 : 29);

    g.putImageData(img, 0, 0);
    return { c: cv, ox: -ox, oy: -oy - sky, w, h };
  },
};

// ---------------------------------------------------------------- in the game
// His room is the courtyard itself, square, not the round pit: the gravel is the floor, kept to its kerb. It is lit flat
// and overcast (no pools of light, shafts, edge mist or motes), so black ink reads on the pale gravel.
const RN_COURT_ART = {
  floor: ['#22232a', '#2a2c34', '#33363f', '#3d404b', '#484c58', '#545966'], wall: ['#101118', '#1a1c26', '#262a36', '#343948', '#454b5c', '#596074'],
  light: [214, 210, 236], rim: '#ece8f4', empty: true, flame: ['#4a1a12', '#c05030', '#ffd8c0'], shaft: '#000000', mist: '#000000',
  moss: ['#1a1c22', '#22252c', '#2c3038'], cloth: ['#0c0a10', '#1a1620', '#2a2430'], amb: [0.93, 0.93, 0.96], overcast: true, lens: { bloom: 0.15, vig: 0.35, sat: 1 },
};
{
  const b = Light.build; Light.build = function (r) { b.call(this, r); if (r.art && r.art.overcast) this.list = []; };
  const air = drawAir, mo = drawMotes;
  drawAir = (g, r) => (r.art && r.art.overcast ? 0 : air(g, r));
  drawMotes = (g, r) => (r.art && r.art.overcast ? 0 : mo(g, r));
}
Object.assign(RnCourt, {
  // the picture is painted once and kept: the court (and, from the release, the domain over it)
  plant(room) {
    if (!this.K) {
      this.K = this.paint();
      const { c, w, h } = this.K, g = c.getContext('2d');
      this.g = g; this.img = g.getImageData(0, 0, w, h); this.px = new Uint32Array(this.img.data.buffer); this.court = this.px.slice();
    } else this.reset();
    room.pit = false; room.cages = []; room.torches = []; room.arena = { torches: [] };
    room.art = { ...RN_COURT_ART };
    room.set = { K: this.K, props: [] };
    RnDomain.now = room;
  },
  // back to the clean court, as he left it before the fight
  reset() { this.px.set(this.court); this.g.putImageData(this.img, 0, 0); RnDomain.reset(); },
  // art pixels of the floor plane (0, 0 the gravel's corner) to the picture's pixels
  at(x, y) { return [Math.round(x - this.K.ox), Math.round(y - this.K.oy)]; },
  dot(x, y, c) { const [X, Y] = this.at(x, y), { w, h } = this.K; if (X >= 0 && Y >= 0 && X < w && Y < h) this.px[Y * w + X] = c; },
  show() { this.g.putImageData(this.img, 0, 0); },
});

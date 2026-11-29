'use strict';
// The rooms, built like small stage sets. Everything that never moves (floor, ledges, walls, cells)
// is painted once, pixel by pixel, from a few short colour ramps; light comes later (pixel/light.js).
// Columns, braziers and rubble are sprites of their own, so bodies pass in front of and behind them.

const KB = { ledgeH: 16, ledgeD: 96, wallH: 205, bay: 260, side: 84, lip: 60 };   // kennel measurements, ground units

const ROOM_ART = {
  // the upper kennels: cold stone, warm lamps, moonlight through the roof
  kennel: {
    floor: ['#2a2328', '#463b40', '#65595a', '#86786f', '#a79886', '#cabb9e'],
    wall: ['#211b24', '#3a3038', '#574a50', '#776769', '#988781', '#bca998'],
    amb: [0.5, 0.5, 0.66], light: [255, 190, 116], rim: '#ffb468',
    flame: ['#ff6a1e', '#ffb03c', '#fff2b8'], shaft: '#c4d4f4', mist: '#5a78b0', moss: ['#34502e', '#567a3c', '#8cac54'], cloth: ['#4a1626', '#7c2436', '#b03c48'],
  },
  // the lower kennels: bluer stone, ghost-fire
  deep: {
    floor: ['#161a2c', '#283048', '#3e4862', '#58637c', '#76829a', '#9aa6b8'],
    wall: ['#121628', '#222a44', '#36405e', '#4e5a78', '#6a7794', '#8c9ab0'],
    amb: [0.4, 0.46, 0.68], light: [110, 190, 255], rim: '#7cc8ff',
    flame: ['#2a6cff', '#66c0ff', '#eafcff'], shaft: '#a08cff', mist: '#4460d0', moss: ['#263a5a', '#3a5c7c', '#64909c'], cloth: ['#2c1a4c', '#4a2c7a', '#6e48a8'],
  },
  // the pit: scorched stone, firelight
  pit: {
    floor: ['#2a1c20', '#463238', '#644a4a', '#81645e', '#a08274', '#c0a48e'],
    wall: ['#22181e', '#3a2a32', '#544046', '#70585a', '#8e7470', '#ae968a'],
    amb: [0.5, 0.38, 0.46], light: [255, 152, 80], rim: '#ff9a50',
    flame: ['#ff4a12', '#ffa038', '#fff0b4'], shaft: '#ff9a70', mist: '#a04a30', moss: ['#4a2420', '#6a3026', '#8c4430'], cloth: ['#4a1014', '#7c1c1c', '#b03428'],
  },
  // the long vigil: the road to Vael's hall. Cold slate, candles, nobody left in the cells
  vigil: {
    floor: ['#14161f', '#252a38', '#3a4152', '#545d70', '#737d90', '#98a2b2'],
    wall: ['#10121b', '#1f2330', '#333a4c', '#4b5468', '#687286', '#8c97a8'],
    amb: [0.4, 0.43, 0.6], light: [255, 214, 150], rim: '#ffd68a', empty: true,
    flame: ['#d8902c', '#ffd884', '#fffbe8'], shaft: '#d8e4ff', mist: '#4a5478', moss: ['#22283a', '#343c54', '#505a74'], cloth: ['#0c0a14', '#1e1a2c', '#383050'],
  },
  // the hall of broken oaths: black marble, pale gold
  hall: {
    floor: ['#0c0d15', '#171a26', '#252a3a', '#383f52', '#525b70', '#8490a4'],
    wall: ['#0d0e17', '#1a1d2b', '#2a3042', '#40485c', '#5c667c', '#8a95a8'],
    amb: [0.52, 0.54, 0.74], light: [255, 214, 150], rim: '#ffd68a',
    flame: ['#d8902c', '#ffd884', '#fffbe8'], shaft: '#dfe8ff', mist: '#3c4468', moss: ['#22283a', '#343c54', '#505a74'], cloth: ['#0c0a14', '#1e1a2c', '#383050'],
    gold: ['#2c2014', '#5a4224', '#96733a', '#d2ab60', '#f4dfa4'],
  },
};

function seeded(n) { let s = (n * 2654435761) >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// a colour from a ramp of tones for a value 0..1, dithered a little between neighbours
const packRamp = r => r.map(h => packRGB(...hexRGB(h)));
function toneAt(R, v, px, py, dither = 0.55) {
  const i = v * (R.length - 1) + (BAYER4[(py & 3) * 4 + (px & 3)] / 16 - 0.47) * dither;
  return R[clamp(Math.round(i), 0, R.length - 1)];
}
const modp = (a, n) => ((a % n) + n) % n;

// Irregular flagstones, in art pixels: big slabs of uneven width, some split in two or four. Returns
// the value 0..1 of pixel (x, y), whether it is a joint, and which of the floor's tints it has.
const FS = { h: 24, w: 46 };
function flagstone(x, y, seed) {
  const j = Math.floor(y / FS.h), sh = hash2(j, 3, seed) * FS.w, edge = i => Math.round(i * FS.w + sh + (hash2(i, j, seed) - 0.5) * 26);
  let i = Math.floor((x - sh) / FS.w);
  while (x < edge(i)) i--;
  while (x >= edge(i + 1)) i++;
  let fx = x - edge(i), w = edge(i + 1) - edge(i), fy = y - j * FS.h, h = FS.h, id = i * 4;
  const cutk = hash2(i, j, seed + 21);
  if (cutk < 0.42) { const at = 10 + Math.floor(hash2(i, j, seed + 22) * 5); if (fy >= at) { fy -= at; h -= at; id += 1; } else h = at; }
  if ((cutk > 0.3 && cutk < 0.55) || (w > 50 && cutk > 0.8)) { const at = Math.round(w * (0.36 + hash2(i, j + id, seed + 23) * 0.28)); if (fx >= at) { fx -= at; w -= at; id += 2; } else w = at; }
  const t = hash2(id, j, seed + 7), tint = hash2(id, j, seed + 31);
  const c = { t, joint: true, v: 0.1, tint: tint < 0.2 ? 1 : tint > 0.82 ? 2 : 0 };
  if (fx === 0 || fy === 0) return c;
  if ((fx === 1 || fx === w - 1) && (fy === 1 || fy === h - 1)) { c.v = 0.16; return c; }
  let v = 0.5 + (t - 0.5) * 0.2;
  if (fy === 1) v += 0.2; else if (fx === 1) v += 0.1; else if (fy === h - 1) v -= 0.16; else if (fx === w - 1) v -= 0.1;
  // worn hollows, pits and flecks
  if (hash2(x >> 3, y >> 2, seed + 17) > 0.86) v -= 0.07;
  const n = hash2(x >> 1, y, seed + 3);
  if (n > 0.965) v -= 0.16; else if (n < 0.025) v += 0.14;
  c.joint = false; c.v = v;
  return c;
}
// A floor's ramps: its own, one toward warm earth and one toward cool slate
const floorRamps = r => [packRamp(r), packRamp(r.map(h => rgbHex(mixRGB(hexRGB(h), [150, 120, 92], 0.2)))), packRamp(r.map(h => rgbHex(mixRGB(hexRGB(h), [88, 120, 150], 0.22))))];
// Coursed stone for walls: value of pixel (u, z), z up from the wall's foot
function coursed(u, z, seed, h = 13, w = 28) {
  const row = Math.floor(z / h), uu = u + (row & 1) * (w >> 1), i = Math.floor(uu / w), fu = uu - i * w, fz = z - row * h;
  if (fu === 0 || fz === 0) return 0.05;
  let v = 0.42 + (hash2(i, row, seed) - 0.5) * 0.26;
  if (fz === h - 1) v += 0.22; else if (fz === 1) v -= 0.16; else if (fu === 1) v += 0.08; else if (fu === w - 1) v -= 0.1;
  const n = hash2(u >> 1, z >> 1, seed + 5);
  if (n > 0.94) v -= 0.14; else if (n < 0.04) v += 0.1;
  return v;
}

// An image covering the projected area (x0..x1, y0..y1), one pixel per art pixel.
function bakeCanvas(x0, y0, x1, y1) {
  const S = ART_S, ox = Math.floor(x0 * S), oy = Math.floor(y0 * S), w = Math.ceil(x1 * S) - ox, h = Math.ceil(y1 * S) - oy;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), img = g.createImageData(w, h);
  return {
    c, g, img, px: new Uint32Array(img.data.buffer), w, h, ox, oy,
    at: (x, y, z = 0) => ({ x: Math.round(scrX(x, y) * S) - ox, y: Math.round(scrY(x, y, z) * S) - oy }),
    put(x, y, col) { if (x >= 0 && y >= 0 && x < w && y < h) this.px[y * w + x] = col; },
  };
}

// small things scattered on the floor, painted straight into the finished image
function scatter(K, A, rng, spots) {
  const g = K.g, dot = (x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const kinds = {
    tuft(x, y) {
      const n = 3 + Math.floor(rng() * 4);
      dot(x - n, y + 1, 'rgba(0,0,0,0.3)', n * 2, 1);
      for (let i = 0; i < n; i++) {
        const bx = x - n + i * 2 + (rng() > 0.5 ? 1 : 0), bh = 2 + Math.floor(rng() * 4), lean = Math.round((rng() - 0.5) * 2);
        for (let k = 0; k < bh; k++) dot(bx + (k > bh / 2 ? lean : 0), y - k, A.moss[k === bh - 1 ? 2 : k === 0 ? 0 : 1]);
      }
    },
    moss(x, y) { for (let i = 0; i < 26; i++) { const a = rng() * TAU, d = Math.sqrt(rng()); dot(Math.round(x + Math.cos(a) * d * 13), Math.round(y + Math.sin(a) * d * 6), A.moss[rng() > 0.75 ? 1 : 0], rng() > 0.5 ? 2 : 1); } },
    bone(x, y) {
      const a = rng() * Math.PI, L = 4 + rng() * 4, dx = Math.cos(a) * L, dy = Math.sin(a) * L * 0.6;
      pxLine(g, x - dx, y - dy + 1, x + dx, y + dy + 1, 'rgba(0,0,0,0.4)');
      pxLine(g, x - dx, y - dy, x + dx, y + dy, '#d8ccb4');
      for (const s of [-1, 1]) { dot(Math.round(x + dx * s) - 1, Math.round(y + dy * s), '#f2e8d2', 2, 1); dot(Math.round(x + dx * s), Math.round(y + dy * s) - 1, '#f2e8d2'); }
    },
    skull(x, y) {
      dot(x - 3, y + 3, 'rgba(0,0,0,0.4)', 8, 1);
      dot(x - 2, y - 3, '#e8dcc4', 5, 1); dot(x - 3, y - 2, '#e8dcc4', 7, 3); dot(x - 2, y + 1, '#c8b89c', 5, 1); dot(x - 1, y + 2, '#e8dcc4', 3, 1);
      dot(x - 2, y - 1, '#1a1018', 2, 2); dot(x + 1, y - 1, '#1a1018', 2, 2); dot(x, y + 1, '#1a1018');
    },
    rubble(x, y) {
      for (let i = 0; i < 5; i++) {
        const rx = Math.round(x + (rng() - 0.5) * 18), ry = Math.round(y + (rng() - 0.5) * 7), w = 2 + Math.floor(rng() * 4), h = 2 + Math.floor(rng() * 2);
        dot(rx - 1, ry + h, 'rgba(0,0,0,0.4)', w + 2, 1); dot(rx, ry, A.floor[3], w, h); dot(rx, ry, A.floor[5], w - 1, 1); dot(rx, ry + h - 1, A.floor[1], w, 1);
      }
    },
    straw(x, y) {
      for (let i = 0; i < 34; i++) {
        const a = rng() * TAU, d = Math.sqrt(rng()), sx = x + Math.cos(a) * d * 22, sy = y + Math.sin(a) * d * 9, t = (rng() - 0.5) * 1.6, l = 2 + rng() * 4;
        pxLine(g, sx - Math.cos(t) * l, sy - Math.sin(t) * l * 0.5, sx + Math.cos(t) * l, sy + Math.sin(t) * l * 0.5, ['#5c4a30', '#8a7040', '#b89a58', '#d8c078'][Math.floor(rng() * 4)]);
      }
    },
    puddle(x, y) {
      const rx = 12 + rng() * 14, ry = rx * 0.36;
      for (let j = -Math.ceil(ry); j <= ry; j++) {
        const w = Math.round(Math.sqrt(Math.max(0, 1 - (j / ry) ** 2)) * rx + Math.sin(j * 1.7) * 1.5);
        dot(x - w, y + j, '#1c2440', w * 2, 1);
        if (j < -ry * 0.4) dot(x - w + 2, y + j, '#5c78ac', Math.max(1, w - 3), 1); else if (j > ry * 0.5) dot(x, y + j, '#38508a', Math.max(1, w - 4), 1);
      }
    },
    blood(x, y) { for (let i = 0; i < 46; i++) { const a = rng() * TAU, d = rng() * rng(); dot(Math.round(x + Math.cos(a) * d * 24), Math.round(y + Math.sin(a) * d * 11), rng() > 0.5 ? 'rgba(80,14,22,0.7)' : 'rgba(54,8,18,0.7)', rng() > 0.6 ? 2 : 1); } },
    crack(x, y) {
      for (let j = 0; j < 4; j++) { const nx = x + (rng() - 0.5) * 24, ny = y + (rng() - 0.5) * 12; pxLine(g, x, y, nx, ny, A.floor[0]); pxLine(g, x, y + 1, nx, ny + 1, 'rgba(255,255,255,0.08)'); x = nx; y = ny; }
    },
    claw(x, y) { const s = rng() > 0.5 ? 1 : -1; for (let i = 0; i < 3; i++) { pxLine(g, x + i * 5, y, x + i * 5 + 11 * s, y + 12, A.floor[0]); pxLine(g, x + i * 5 + 1, y, x + i * 5 + 11 * s + 1, y + 12, A.floor[4]); } },
  };
  for (const [kind, n] of spots.kinds) for (let i = 0; i < n; i++) { const p = spots.pick(kind); if (p) kinds[kind](K.at(p.x, p.y).x, K.at(p.x, p.y).y); }
}

// ---------------------------------------------------------------- the kennels

// pillars stand either side of the middle bay (the gate) and every bay after that
function kennelPillars(W) {
  const xs = [];
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { const x = W / 2 + s * KB.bay * (k + 0.5); if (x > -30 && x < W + 30) xs.push(x); }
  return xs.sort((a, b) => a - b);
}

function bakeKennel(room, A) {
  const W = room.W, H = room.H, S = ART_S, seed = room.i * 13 + 5;
  const K = bakeCanvas(-KB.side - 190, -KB.ledgeD * TILT - KB.ledgeH - KB.wallH - 90, W + KB.side + 190, H * TILT + KB.lip + 70);
  const FRS = floorRamps(A.floor), FR = FRS[0], WR = packRamp(A.wall), dark = packRGB(8, 6, 16);
  const X = v => Math.round(v * S), aW = X(W), aF = X(H * TILT), step = X(KB.ledgeH), ledge = X(KB.ledgeD * TILT), wallH = X(KB.wallH), side = X(KB.side), lip = X(KB.lip);
  const wallFoot = -step - ledge, pil = kennelPillars(W).map(X), mid = X(W / 2), half = 14, stairs = X(78);
  const cxR = X(W / 2), cyR = X(H * 0.52 * TILT);
  const bays = []; for (let i = 0; i < pil.length - 1; i++) bays.push((pil[i] + pil[i + 1]) / 2);
  const rng = seeded(seed);

  for (let py = 0; py < K.h; py++) {
    const y = py + K.oy;
    for (let px = 0; px < K.w; px++) {
      const x = px + K.ox, inX = x >= 0 && x < aW;
      let col = dark;
      if (inX && y >= 0 && y < aF) {
        // the floor
        const f = flagstone(x, y, seed);
        let v = f.v;
        // a worn path of paler stone up the middle to the gate
        const path = Math.abs(x - mid + Math.sin(y * 0.05) * 4);
        if (path < 40 && !f.joint) v += 0.14 * (1 - path / 40);
        // the rune circle, cut into the stone
        const ex = x - cxR, ey = (y - cyR) / TILT, rr = Math.hypot(ex, ey), ang = Math.atan2(ey, ex);
        const spoke = rr > 66 && rr < 98 && Math.abs(modp(ang / TAU * 12, 1) - 0.5) > 0.485;
        if (Math.abs(rr - 106) < 1.3 || Math.abs(rr - 98) < 0.8 || Math.abs(rr - 66) < 1 || spoke) v = 0.12;
        else if (Math.abs(rr - 108) < 0.8 || Math.abs(rr - 67.8) < 0.8) v += 0.16;
        // soft shade where the floor meets the ledges
        const wd = Math.min(x, aW - 1 - x, y * 1.6);
        if (wd < 14) v *= 0.55 + 0.45 * wd / 14;
        col = toneAt(FRS[f.tint], v, px, py);
      } else if (inX && y < 0 && y >= -step) {
        // the step up to the ledge: a face of cut stone, with stairs before the gate
        const d = Math.abs(x - mid), z = -y - 1;
        if (d < stairs) col = toneAt(FR, (z % 3 === 2 ? 0.75 : z % 3 === 1 ? 0.4 : 0.22) + (d > stairs - 3 ? 0.14 : 0), px, py, 0.2);
        else col = toneAt(WR, modp(x, 24) === 0 ? 0.05 : z === step - 1 ? 0.8 : 0.3 - (z < 2 ? 0.15 : 0), px, py, 0.3);
      } else if (inX && y < -step && y >= wallFoot) {
        // the ledge, up against the wall
        const f = flagstone(x, y + 400, seed + 40), near = y - wallFoot;
        col = toneAt(FR, (f.v + (y === -step - 1 ? 0.3 : 0.04)) * (near < 12 ? 0.5 + near / 24 : 1), px, py);
      } else if (x >= -side - 4 && x < aW + side + 4 && y < wallFoot && y >= wallFoot - wallH) {
        // the back wall
        const z = wallFoot - 1 - y;
        let pd = 1e9; for (const p of pil) { const d = Math.abs(x - p); if (d < pd) pd = d; }
        let bx = 0, bd = 1e9; for (const b of bays) if (Math.abs(x - b) < Math.abs(bd)) { bd = x - b; bx = b; }
        const gate = Math.abs(bx - mid) < 2, aw = gate ? 40 : 33, spring = gate ? 52 : 38, d = Math.abs(bd);
        const archTop = spring + Math.sqrt(Math.max(0, 1 - (d / aw) ** 2)) * (gate ? 26 : 18);
        const rim = Math.sqrt((d / (aw + 6)) ** 2 + Math.max(0, (z - spring) / (gate ? 32 : 24)) ** 2);
        if (z >= wallH - 9) {
          // cornice
          col = toneAt(WR, z === wallH - 1 ? 1 : z === wallH - 9 ? 0.1 : z > wallH - 5 ? 0.66 : 0.45 + (modp(x, 12) < 6 ? 0.12 : -0.12), px, py, 0.3);
        } else if (pd <= half + (z < 10 || z > wallH - 22 ? 4 : 0)) {
          // pillars stand proud of the wall: lit down the middle, dark at the sides, with a foot and a capital
          const w = half + (z < 10 || z > wallH - 22 ? 4 : 0), e = pd / w;
          let v = 0.72 - e * e * 0.5;
          if (z < 10) v += z === 9 ? 0.25 : z === 0 ? -0.2 : -0.04; else if (z > wallH - 22) v += z === wallH - 21 ? -0.4 : z > wallH - 13 ? 0.1 : 0;
          else if (z % 24 === 0) v -= 0.4; else if (z % 24 === 23) v += 0.12; else if (pd % 7 === 5) v -= 0.14;
          if (hash2(x >> 1, y >> 1, 77) > 0.95) v -= 0.18;
          col = toneAt(WR, v, px, py, 0.4);
        } else if (d < aw && z < archTop) {
          // an opening: the dark of a cell, or the gate
          const deep = clamp(Math.min(aw - d, archTop - z) / 10, 0, 1);
          let v = gate ? 0.02 : 0.2 * (1 - deep) + (z < 8 ? 0.12 - z * 0.012 : 0.02);
          if (!gate && z < 26 && hash2(x >> 1, (z >> 1) + 9, 5) > 0.9) v += 0.1;
          col = toneAt(WR, v, px, py, 0.4);
          if (!gate) {
            // iron bars, with two cross pieces
            const bar = modp(Math.round(bd) + 200, 9);
            if (bar < 2 || z === 14 || z === 36 || z === 15 || z === 37) col = packRGB(...hexRGB(bar === 0 || z === 15 || z === 37 ? '#8c7c84' : '#3a3038'));
          }
        } else if (d < aw + 7 && rim < 1.06 && (z >= spring - 2 || d >= aw)) {
          // the arch's frame of wedge stones
          const a = z > spring ? Math.atan2(z - spring, bd) * 7 : z / 8;
          col = toneAt(WR, modp(a, 1) < 0.14 ? 0.1 : rim > 0.98 ? 0.4 : 0.78, px, py, 0.3);
        } else {
          let v = coursed(x, z, seed + 60);
          if (z < 16) v *= 0.55 + z / 36;                                   // damp at the foot
          const sh = pd - half; if (sh < 6) v *= 0.55 + sh * 0.07;           // the pillar's shade
          if (z > wallH - 22) v *= 0.75;
          col = toneAt(WR, v, px, py);
        }
      } else if (x >= -side - 4 && x < aW + side + 4 && y < wallFoot - wallH && y >= wallFoot - wallH - 10) {
        col = toneAt(WR, y === wallFoot - wallH - 1 ? 0.7 : 0.35, px, py, 0.3);
      } else if ((x >= -side && x < 0) || (x >= aW && x < aW + side)) {
        // side ledges, a step above the floor
        const sx = x < 0 ? -1 - x : x - aW;
        if (y >= wallFoot && y < aF - step) {
          const f = flagstone(x + 900, y + 700, seed + 90);
          col = toneAt(FR, f.v * (sx > side - 12 ? 0.45 : 0.92) + (sx === 0 ? 0.35 : 0), px, py);
        } else if (y >= aF - step && y < aF + lip) col = toneAt(WR, coursed(x, aF + lip - y, seed + 8, 11, 22) * (1 - (y - aF + step) / (lip + step) * 0.9), px, py);
      } else if (inX && y >= aF && y < aF + lip) {
        // the front edge of the floor, falling into the dark
        const k = (y - aF) / lip;
        col = toneAt(WR, (y === aF ? 1 : y === aF + 1 ? 0.7 : coursed(x, aF + lip - y, seed + 8, 11, 22)) * (1 - k * 1.05), px, py);
      }
      K.px[py * K.w + px] = col;
    }
  }
  K.g.putImageData(K.img, 0, 0);

  const pick = kind => {
    for (let t = 0; t < 20; t++) {
      const edge = kind === 'straw' || kind === 'tuft' || kind === 'moss' || kind === 'rubble' || kind === 'skull';
      let x = 30 + rng() * (W - 60), y = 20 + rng() * (H - 40);
      if (edge && rng() < 0.8) { if (rng() < 0.5) x = rng() < 0.5 ? 14 + rng() * 120 : W - 14 - rng() * 120; else y = rng() < 0.6 ? 14 + rng() * 90 : H - 20 - rng() * 80; }
      if (Math.hypot(x - W / 2, y - H * 0.52) > 230 && Math.abs(x - W / 2) > 70) return { x, y };
    }
    return null;
  };
  scatter(K, A, rng, { pick, kinds: [['puddle', 6], ['moss', 44], ['crack', 26], ['blood', 6], ['straw', 12], ['rubble', 16], ['bone', 12], ['skull', 4], ['tuft', 70]] });

  // torn banners on the wall, beside the gate
  const g = K.g;
  for (const s of [-1, 1]) {
    const bx = mid + s * X(KB.bay * 0.5), top = wallFoot - wallH + 26 - K.oy, x0 = bx - 9 - K.ox;
    for (let i = 0; i < 19; i++) {
      const len = 34 + Math.round(Math.sin(i * 1.9 + s) * 3 + (i > 5 && i < 13 ? 6 : 0));
      for (let j = 0; j < len; j++) {
        const fold = Math.sin(i * 0.9 + j * 0.04);
        g.fillStyle = A.cloth[fold > 0.45 ? 2 : fold < -0.4 ? 0 : 1];
        if (i === 0 || i === 18) g.fillStyle = A.cloth[0];
        if (Math.abs(Math.hypot(i - 9, (j - 16) * 0.8) - 5) < 0.8 || (i === 9 && j > 12 && j < 24)) g.fillStyle = '#e0b860';
        g.fillRect(x0 + i, top + j, 1, 1);
      }
    }
    g.fillStyle = '#c89c48'; g.fillRect(x0 - 2, top - 2, 23, 2); g.fillStyle = '#6a4c24'; g.fillRect(x0 - 2, top, 23, 1);
  }
  // hanging chains
  for (let i = 0; i < bays.length; i++) {
    if (Math.abs(bays[i] - mid) < 2) continue;
    for (const o of [-40, 41]) {
      const cx = bays[i] + o - K.ox, n = 14 + Math.floor(rng() * 14);
      for (let j = 0; j < n; j++) { g.fillStyle = j % 2 ? '#7a6e7c' : '#2c2430'; g.fillRect(cx, wallFoot - wallH + 10 - K.oy + j * 2, j % 2 ? 1 : 2, 2); }
    }
  }

  // props, as sprites that sort with the bodies
  const props = [];
  const ys = [H * 0.16, H * 0.5, H * 0.84];
  ys.forEach((y, i) => { for (const s of [0, 1]) props.push({ st: columnSprite(WR, A, seed + i * 3 + s, (i + s) % 3 === 1 ? 44 : 100), x: s ? W + 44 : -44, y, z: KB.ledgeH }); });
  room.arena.torches.forEach((t, i) => { if (t.stand) props.push({ st: brazierSprite(A), x: t.x, y: t.y, z: t.base || 0, fire: i }); });
  return { K, props };
}

// A square column, whole or broken off at a height.
function columnSprite(WR, A, seed, h) {
  const w = 30, broken = h < 80, st = {};
  prBegin(-w / 2 - 4, -h - 12, w / 2 + 4, 5);
  prPart();
  for (let z = -3; z < h + 8; z++) {
    for (let x = -w / 2 - 3; x < w / 2 + 3; x++) {
      const foot = z < 9, cap = !broken && z > h - 12 && z < h, hw = w / 2 + (foot || cap ? 3 : 0);
      if (x < -hw || x >= hw) continue;
      const jag = broken ? h - 4 + Math.round(Math.sin(x * 0.9 + seed) * 4 + hash2(x >> 1, seed) * 6) : h + 7;
      if (z >= jag) continue;
      let v;
      if (!broken && z >= h) v = 0.78 - (z - h) * 0.02;                    // its top, seen from above
      else {
        v = coursed(x + 200, Math.max(0, z), seed + 4, 15, 34) * 0.9 + 0.1;
        if (x < -hw + 4) v += 0.16; else if (x > hw - 5) v -= 0.26;
        if (foot) v += z === 8 ? 0.3 : 0; if (cap) v += z === h - 11 ? -0.3 : z === h - 1 ? 0.3 : 0.06;
        if (z < 12) v *= 0.7 + z * 0.025;
      }
      if (broken && z > jag - 3) v += 0.25;
      if (z < 22 && hash2(x, z, seed + 9) > 0.62 + z * 0.016) { prDot({ x, y: -z }, PK(A.moss[z % 3 === 0 ? 1 : 0])); continue; }
      prDot({ x, y: -z }, toneAt(WR, v, x + 64, 128 - z, 0.5));
    }
  }
  return sprKeep(st, true, null, A.rim);
}

// An iron fire bowl on three legs. The flame is drawn live above it.
function brazierSprite(A) {
  const st = {}, iron = ramp('#4c4250', 0.4), rim = ramp('#a08a70', 0.4);
  prBegin(-14, -30, 14, 5);
  for (const x of [-6, 6, 0]) { prPart(); prCap({ x: x * 0.5, y: -14 }, { x, y: x ? -1 : 1 }, 1, 1, iron); }
  prPart(); prPoly([{ x: -8, y: -20 }, { x: 8, y: -20 }, { x: 5, y: -13 }, { x: -5, y: -13 }], iron, 0.9);
  prPart(); prEll({ x: 0, y: -20 }, 8.5, 2.6, rim); prEll({ x: 0, y: -20 }, 6.4, 1.6, solid(A.flame[0]), 0);
  return sprKeep(st, true, null, A.rim);
}

// ---------------------------------------------------------------- the pit

// What is different from one round arena to the next. wall(u, z, top, s1) and floor(q) give a
// brightness 0..1, or a finished colour as [colour]. q: gx, gy (from the middle), d (how far), sx, sy
// (on screen), px, py, A. kinds: what lies about.
const ROUND_LOOK = {
  pit: {
    wall: (u, z, top, s1) => coursed(u, z, 41, 15, 34),
    floor({ gx, gy, d, sx, sy, px, py }) {
      // packed earth, raked by claws and feet
      let v = 0.4 + (hash2(Math.floor(sx * ART_S / 5), Math.floor(sy * ART_S / 3), 3) - 0.5) * 0.12 + Math.sin(gx * 0.021 + gy * 0.013) * 0.05 + Math.sin(gx * 0.007 - gy * 0.019) * 0.05;
      const n = hash2(px, py, 8); if (n > 0.965) v += 0.24; else if (n < 0.04) v -= 0.2;
      // the burnt circle in the middle
      const b = Math.abs(d - 250 - Math.sin(Math.atan2(gy, gx) * 9) * 8);
      return b < 10 ? v - 0.2 * (1 - b / 10) : v;
    },
    kinds: [['blood', 15], ['crack', 24], ['claw', 12], ['rubble', 16], ['bone', 26], ['skull', 9], ['tuft', 10]],
  },

  hall: {
    // pilasters, with a tall blind arch between each pair
    wall(u, z, top) {
      const m = modp(u, 56) - 28, am = Math.abs(m);
      if (am > 21) { const e = am - 21; return z < 10 || z > top - 20 ? 0.62 + (z === 9 || z === top - 19 ? 0.3 : 0) - e * 0.02 : 0.5 + (m > 0 ? 0.2 - e * 0.03 : -0.1 + e * 0.03) + (hash2(u, z >> 2, 4) > 0.93 ? -0.2 : 0); }
      const arch = 44 + Math.sqrt(Math.max(0, 1 - (m / 18) ** 2)) * 14;
      if (am < 18 && z > 5 && z < arch) return z > arch - 2 || am > 16 ? 0.7 : 0.06 + (coursed(u, z, 12, 9, 18) - 0.3) * 0.22;
      return coursed(u, z, 41, 15, 34) * 0.85;
    },
    // polished tiles, and in the middle a dead sun with seven swords for rays, let into the floor in gold
    floor({ gx, gy, d, px, py, A }) {
      const an = Math.atan2(gy, gx), gold = k => [toneAt(A.goldR, k + (hash2(px >> 1, py, 6) - 0.5) * 0.24, px, py, 0.5)], worn = hash2(px >> 2, py >> 1, 14) > 0.9;
      if (d < 128) return d > 120 ? (worn ? 0.3 : gold(0.7)) : 0.02 + (hash2(px, py, 5) > 0.985 ? 0.25 : 0) + (gy < -d * 0.75 && d > 60 ? 0.07 : 0);
      if (Math.abs(d - 142) < 2 || Math.abs(d - 432) < 3 || Math.abs(d - 446) < 1.6) return worn ? 0.35 : gold(0.55);
      // the swords: hilts by the sun, points outward, the middle one upward
      const step = TAU / 7, k = Math.round((an - PIT_BACK) / step), off = angDiff(PIT_BACK + k * step, an), along = Math.cos(off) * d, side = Math.sin(off) * d, as = Math.abs(side);
      if (along > 152 && along < 412) {
        const jag = 372 + hash2(k + 9, 4) * 34 + (side > 0 ? 8 : -6);
        if (along < 190 && as < 5) return gold(0.4);
        if (Math.abs(along - 196) < 6 && as < 30) return worn ? 0.4 : gold(0.75);
        if (along > 202 && along < jag && as < 13) return as > 10 ? (worn ? 0.4 : gold(0.5)) : as < 2 ? 0.2 : side < 0 ? 0.72 : 0.5;
      }
      // square tiles laid in a ring, so the joints run toward the middle
      const ring = Math.floor((d - 140) / 58), n = Math.max(8, Math.round(TAU * (170 + ring * 58) / 92)), fa = modp(an / TAU + (ring & 1) * 0.5 / n, 1) * n, seg = Math.floor(fa), fr = modp(d - 140, 58), aw = TAU * d / n, ea = (fa - seg) * aw;
      if (fr < 2.2 || ea < 2.2) return 0.06;
      let v = 0.36 + (hash2(seg, ring, 7) - 0.5) * 0.22;
      if (fr < 5 || ea < 5) v += 0.16; else if (fr > 54 || ea > aw - 4) v -= 0.1;
      // veins in the marble, and a long soft shine
      const vein = Math.sin(gx * 0.031 + gy * 0.023 + Math.sin(gx * 0.011 - gy * 0.04 + seg * 2) * 2.4);
      if (Math.abs(vein) < 0.035) v += 0.2;
      v += Math.max(0, Math.sin(gx * 0.008 + 1.2)) * 0.07;
      return v;
    },
    kinds: [['crack', 34], ['rubble', 20], ['bone', 5]],
    props(room, A) {
      const p = pitPoint(PIT_BACK, 26);
      return [{ st: throneSprite(A), x: p.x, y: p.y, z: 0 }];
    },
  },
};

// An empty throne: black stone, its tall back a broken sun.
function throneSprite(A) {
  const st = {}, stone = ramp('#4a5266', 0.3, 0.7), dark = ramp('#272c3c', 0.3, 0.6), gold = ramp('#c89c50', 0.4, 0.8);
  prBegin(-46, -104, 46, 8);
  for (const [w, y0, y1] of [[42, 4, -2], [35, -2, -8], [28, -8, -14]]) { prPart(); prPoly([{ x: -w, y: y0 }, { x: w, y: y0 }, { x: w - 2, y: y1 }, { x: 2 - w, y: y1 }], stone, 0.9); }
  // the rays, some of them snapped
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.36, l = [20, 32, 14, 36, 42, 24, 34, 12, 26][i], at = (r, o) => ({ x: Math.cos(a + o) * r, y: -58 + Math.sin(a + o) * r });
    prPart(); prPoly([at(22, -0.14), at(22 + l, -0.02), at(22 + l - (i % 2) * 3, 0.03), at(22, 0.14)], i % 2 ? dark : gold, 0.8);
  }
  prPart(); prEll({ x: 0, y: -58 }, 27, 27, gold); prPart(); prEll({ x: 0, y: -58 }, 24, 24, dark); prEll({ x: 0, y: -58 }, 20, 20, solid('#05060c'), 0);
  prPart(); prPoly([{ x: -16, y: -14 }, { x: 16, y: -14 }, { x: 13, y: -62 }, { x: 0, y: -70 }, { x: -13, y: -62 }], stone, 0.8);
  prPart(); prPoly([{ x: -10, y: -24 }, { x: 10, y: -24 }, { x: 8, y: -58 }, { x: 0, y: -63 }, { x: -8, y: -58 }], solid(A.cloth[1]), 0.4);
  for (const s of [-1, 1]) { prPart(); prPoly([{ x: s * 14, y: -14 }, { x: s * 22, y: -14 }, { x: s * 21, y: -33 }, { x: s * 14, y: -33 }], dark, 0.9); prPart(); prEll({ x: s * 18, y: -34 }, 5.5, 3.2, gold); }
  prPart(); prPoly([{ x: -15, y: -14 }, { x: 15, y: -14 }, { x: 14, y: -25 }, { x: -14, y: -25 }], stone, 1);
  return sprKeep(st, true, null, A.rim);
}

function bakeRound(room, A, look) {
  const R = PIT.R, WH = PIT.wallH, S = ART_S, cxs = PIT.cx, cys = PIT.cy * TILT, RING = 60, T2 = 120;
  const K = bakeCanvas(cxs - R - RING - 160, cys - R * TILT - WH - RING * TILT - T2 - 30, cxs + R + RING + 160, cys + (R + RING) * TILT + 90);
  const FR = packRamp(A.floor), WR = packRamp(A.wall), dark = packRGB(10, 6, 12), rng = seeded(97);
  if (A.gold) A.goldR = packRamp(A.gold);
  for (let py = 0; py < K.h; py++) {
    for (let px = 0; px < K.w; px++) {
      const sx = (px + K.ox + 0.5) / S, sy = (py + K.oy + 0.5) / S;
      const c = (sx - cxs) / R, on = Math.abs(c) <= 1, s1 = on ? Math.sqrt(1 - c * c) : 0;
      const zFar = cys - R * TILT * s1 - sy;
      const gx = sx - PIT.cx, gy = sy / TILT - PIT.cy, d = Math.hypot(gx, gy);
      let col = dark;
      if (on && zFar > 0 && zFar <= WH) {
        // the far wall, curving away at the sides
        const u = Math.round(R * Math.acos(c) * S), z = Math.floor(zFar * S), top = Math.floor(WH * S);
        let v = look.wall(u, z, top, s1) * (0.62 + 0.38 * s1);
        if (z < 14) v *= 0.5 + z / 28;
        if (z > top - 8) v = z === top - 8 ? 0.06 : z >= top - 2 ? 0.95 : 0.6 + (modp(u, 14) < 1 ? -0.4 : 0);
        col = toneAt(WR, v, px, py);
      } else if (d < R && (zFar <= 0)) {
        let v;
        const rim = R - d;
        if (rim < 120) {
          // two rings of flagstones round the wall
          const an = Math.atan2(gy, gx) / TAU + 1, ring = Math.floor(rim / 60), n = 44 - ring * 4, fr = rim - ring * 60, fa = modp(an * n, 1), seg = Math.floor(an * n), aw = TAU * d / n;
          v = 0.46 + (hash2(seg, ring, 7) - 0.5) * 0.24;
          if (fr < 2.4 || fa * aw < 2.4) v = 0.06; else if (fr < 5) v += 0.15; else if (fr > 57) v -= 0.14;
        } else {
          v = look.floor({ gx, gy, d, sx, sy, px, py, A });
          if (Array.isArray(v)) { K.px[py * K.w + px] = v[0]; continue; }
        }
        if (n2near(px, py) && rim > 120) v -= 0.06;
        if (gy < 0 && rim < 46) v *= 0.5 + rim / 92;
        col = toneAt(FR, v, px, py);
      } else {
        // above the far wall: a walk, then a second tier; on the near side, the rim and the dark
        const ty = (sy + WH) / TILT - PIT.cy, td = Math.hypot(gx, ty), R2 = R + RING;
        const c2 = (sx - cxs) / R2, on2 = Math.abs(c2) <= 1, s2 = on2 ? Math.sqrt(1 - c2 * c2) : 0, z2 = cys - WH - R2 * TILT * s2 - sy;
        const ax = Math.abs(sx - cxs), up = cys - sy;
        if (ax >= R && ax < R2 && up > 0 && up <= WH) {
          // the two ends of the wall, cut off square
          const z = Math.floor(up * S);
          col = toneAt(WR, up > WH - 4 ? 0.95 : coursed(px, z, 41, 15, 34) * (0.45 + 0.4 * up / WH), px, py);
        } else if (gy < 0 && td >= R && td < R2 && ty < 0) col = toneAt(FR, (td < R + 4 ? 0.95 : flagstone(px, py, 31).v * 0.85) * (td > R2 - 14 ? 0.5 : 1), px, py);
        else if (on2 && z2 > 0 && z2 < T2 && sy < cys - WH) {
          const u = Math.round(R2 * Math.acos(c2) * S), z = Math.floor(z2 * S), m = modp(u, 60) - 30, arch = z < 26 + Math.sqrt(Math.max(0, 1 - (m / 17) ** 2)) * 13 && Math.abs(m) < 17;
          col = toneAt(WR, (arch ? 0.02 : Math.abs(m) < 20 && z < 46 ? 0.5 : coursed(u, z, 88) * 0.8) * (0.5 + 0.5 * s2) * (1 - z2 / T2 * 0.6), px, py);
        } else if (gy >= 0 && d >= R && d < R + RING) {
          const r0 = d - R;
          col = toneAt(FR, (r0 < 4 ? 1 : r0 < 8 ? 0.2 : flagstone(px, py, 12).v) * (1 - r0 / RING * 0.35), px, py);
        } else if (gy >= 0) {
          const e = Math.hypot(gx, (sy - 50) / TILT - PIT.cy);
          if (e < R + RING && d >= R + RING) col = toneAt(WR, coursed(px, py, 55, 11, 22) * clamp(1 - (d - R - RING) / 80, 0, 1), px, py);
        }
      }
      K.px[py * K.w + px] = col;
    }
  }
  K.g.putImageData(K.img, 0, 0);
  const pick = kind => {
    const edge = kind === 'rubble' || kind === 'skull' || kind === 'bone' || kind === 'tuft', an = rng() * TAU, r = edge ? R * (0.62 + rng() * 0.33) : R * Math.sqrt(rng()) * 0.9;
    return { x: PIT.cx + Math.cos(an) * r, y: PIT.cy + Math.sin(an) * r };
  };
  scatter(K, A, rng, { pick, kinds: look.kinds });
  // wall brackets under the torches
  for (const t of room.torches) if (!t.stand) bracket(K, t.gx, t.gy, t.z);

  const props = look.props ? look.props(room, A) : [];
  room.torches.forEach((t, i) => { if (t.stand) props.push({ st: brazierSprite(A), x: t.gx, y: t.gy, z: 0, fire: i }); });
  return { K, props };
}
const n2near = (px, py) => hash2(px >> 3, py >> 2, 19) > 0.7;

function bracket(K, x, y, z) {
  const p = K.at(x, y, z), g = K.g;
  g.fillStyle = '#17121a'; g.fillRect(p.x - 1, p.y, 3, 10);
  g.fillStyle = '#8a7058'; g.fillRect(p.x - 3, p.y, 7, 2); g.fillRect(p.x - 2, p.y + 2, 5, 1);
  g.fillStyle = '#4a3c38'; g.fillRect(p.x - 2, p.y + 8, 5, 2);
}

// ---------------------------------------------------------------- drawing

function roomArt(room) {
  if (!room.set) {
    const own = room.def && ROOM_ART[room.def.art];
    room.art = own || (room.pit ? ROOM_ART.pit : room.i ? ROOM_ART.deep : ROOM_ART.kennel);
    room.set = room.pit ? bakeRound(room, room.art, ROUND_LOOK[room.def && room.def.art] || ROUND_LOOK.pit) : bakeKennel(room, room.art);
    if (!room.pit) for (const t of room.arena.torches) if (!t.stand) bracket(room.set.K, t.x, t.y, t.z);
  }
  return room.set;
}

// Every flame in the room: x, y, z of the fire, how lit it is, and its reach.
function torchList(room) {
  return room.pit ? room.torches.map(t => ({ x: t.gx, y: t.gy, z: t.z, lit: t.lit, r: t.r }))
    : room.arena.torches.map(t => ({ x: t.x, y: t.y, z: t.z, lit: 1, r: t.r }));
}

function flicker(t, x) { return 0.84 + Math.sin(t * 9 + x) * 0.08 + Math.sin(t * 23 + x * 2) * 0.06; }

// A torch flame: a few hand-placed frames' worth of pixels, redrawn twelve times a second.
function pixFlame(g, x, y, z, lit, cols, seed, big) {
  if (lit <= 0.05) return;
  const M = g.getTransform(), X = Math.round(M.a * scrX(x, y) + M.e), Y = Math.round(M.d * scrY(x, y, z) + M.f);
  const t = Math.floor(G.time * 12) + Math.round(seed * 7), h = Math.round((big ? 13 : 10) * lit * (0.85 + hash2(t, 3) * 0.3)), w = (big ? 5 : 3) * lit;
  g.save(); g.setTransform(APX, 0, 0, APX, X, Y);
  for (let j = -1; j < h; j++) {
    const k = j / h, sway = Math.round(Math.sin(t * 0.9 + k * 3 + seed) * 1.4 * k), ww = w * Math.pow(Math.max(0, 1 - k), 0.8) * (k < 0.15 ? 0.8 : 1);
    for (const [c, f] of [[0, 1], [1, 0.66], [2, 0.3]]) {
      if (k > 1 - c * 0.22) continue;
      const q = Math.round(ww * f);
      g.fillStyle = cols[c]; g.fillRect(sway - q, -j, q * 2 + 1, 1);
    }
  }
  for (let i = 0; i < 2; i++) { const e = hash2(t >> 1, i + 5); if (e > 0.6) { g.fillStyle = cols[1]; g.fillRect(Math.round((e - 0.8) * 20), -h - 2 - ((t + i * 3) % 5), 1, 1); } }
  g.restore();
}

// The painted room and the cage doors, before light.
function drawRoomPix(g, room) {
  const { K } = roomArt(room), M = g.getTransform();
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = false;
  g.drawImage(K.c, M.e + K.ox * APX, M.f + K.oy * APX, K.w * APX, K.h * APX);
  g.restore();
  if (room.pit) for (const c of room.cages) c.draw(g);
  else {
    // eyes in the cells, opening and closing
    const W = room.W;
    if (!room.art.empty) for (let k = 1; k < 4; k++) for (const s of [-1, 1]) {
      const bx = W / 2 + s * KB.bay * k;
      if (bx < 0 || bx > W) continue;
      room.cellEyes = room.cellEyes || [];
      for (let i = 0; i < 2; i++) {
        const ph = G.time * 0.35 + k * 2.1 + s * 1.3 + i * 2.7;
        if (Math.sin(ph) > 0.35 && Math.sin(G.time * 1.1 + i * 3 + k) > -0.93) room.cellEyes.push({ x: bx + (i ? 26 : -22) + Math.sin(ph * 2) * 6, z: KB.ledgeH + 24 + i * 9 });
      }
    }
  }
}

// Flames, the glow around them and their shine on the floor: after the light map, at full strength.
function drawRoomFires(g, room) {
  const A = room.art, list = torchList(room);
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (const t of list) {
    if (t.lit <= 0.02) continue;
    const f = flicker(G.time, t.x + t.y) * t.lit, sx = scrX(t.x, t.y), sy = scrY(t.x, t.y, t.z);
    glow(g, sx, sy - 8, 110 * f, A.flame[0], 0.16);
    glow(g, sx, sy - 8, 34 * f, A.flame[1], 0.34);
  }
  g.restore();
  if (room.cellEyes) {
    drawEyeDots(g, room.cellEyes.flatMap(e => [-4, 4].map(o => [scrX(e.x, 0) + o, scrY(0, -KB.ledgeD, e.z)])), 7, '#ff5a2a', '#ffd890');
    room.cellEyes.length = 0;
  }
  const src = room.pit ? room.torches : room.arena.torches;
  list.forEach((t, i) => { if (!src[i].stand) pixFlame(g, t.x, t.y, t.z, t.lit, A.flame, i * 3.7, t.z < 60); });
}

// Where each shaft of light from above lands on the floor
function shaftList(room) {
  const n = room.pit ? 3 : 4, out = [];
  for (let i = 0; i < n; i++) {
    const sway = Math.sin(G.time * 0.13 + i * 2) * 26, x = room.W * (0.14 + i * 0.72 / (n - 1));
    out.push({ x: x + sway, y: room.H * (0.36 + 0.34 * (i % 2)), w: 60 + (i % 2) * 46, a: 1 + Math.sin(G.time * 0.4 + i * 1.9) * 0.28 });
  }
  return out;
}

// Air: slanting shafts of light from above, and mist lying at the edges of the room.
function drawAir(g, room) {
  const A = room.art, T = G.time, k = 1 - Stage.dim * 0.9, W = room.W, bottom = room.H * TILT;
  for (const { x, y, w, a } of shaftList(room)) {
    drawShaft(g, x, y * TILT + 20, shaftArt(400, 110, w * 0.26, w * 0.52, A.shaft, 0.26), Math.min(1, 0.77 * a * k));
  }
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 12; i++) {
    const side = i % 3, t = T * (6 + i % 4 * 3) + i * 211;
    const x = side === 0 ? modp(t, W + 400) - 200 : side === 1 ? -70 + Math.sin(T * 0.2 + i) * 40 : W + 70 + Math.sin(T * 0.23 + i) * 40;
    const y = side === 0 ? bottom + 46 + Math.sin(T * 0.3 + i) * 14 : modp(i * 173 + T * 5, bottom);
    glow(g, x, y, 130 + (i % 4) * 30, A.mist, 0.1 * k);
  }
  g.restore();
}

// Motes drifting up through the light: embers and ash in the pit, dust in the kennels.
function drawMotes(g, room) {
  const T = G.time, A = room.art, W = room.W, H = room.H, pit = !!room.pit, list = [];
  for (let i = 0; i < 60; i++) {
    const rise = 9 + (i % 7) * 4, span = 210, u = (i * 53.7 + T * rise) % span, life = Math.sin(Math.PI * u / span);
    const x = ((i * 197.3) % W) + Math.sin(T * 0.7 + i) * 20, y = (i * 311.7) % H, ember = pit ? i % 2 === 0 : i % 5 === 0;
    list.push([Math.round(scrX(x, y) * ART_S), Math.round(scrY(x, y, u) * ART_S), ember ? A.flame[1] : A.shaft, life * (ember ? 0.95 : 0.55), i % 3 === 2]);
  }
  drawMotePixels(g, list);
}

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
  // the drowned cloister: green-black stone under a few inches of water, and candles still burning
  cloister: {
    floor: ['#071319', '#0d232b', '#16383f', '#245256', '#3c7270', '#68a094'],
    wall: ['#0c141a', '#18262e', '#2a3c42', '#415656', '#60746c', '#8c9c8a'],
    amb: [0.44, 0.56, 0.66], light: [255, 196, 124], rim: '#ffcf90', wet: true, empty: true,
    flame: ['#e07a24', '#ffc468', '#fff6cc'], shaft: '#b8f0ec', mist: '#2c7480', moss: ['#12382c', '#245c3e', '#549258'], cloth: ['#1c0c16', '#481622', '#7c3438'],
  },
  // the nave: the same water, and moonlight through what is left of the windows
  nave: {
    floor: ['#06111a', '#0b1f2b', '#143241', '#214b58', '#3a6b74', '#6ea09e'],
    wall: ['#0a1119', '#151f2b', '#24333f', '#3a4c56', '#5a6c70', '#8a9a94'],
    amb: [0.46, 0.58, 0.74], light: [255, 190, 116], rim: '#ffcf90', wet: true,
    flame: ['#e07a24', '#ffc468', '#fff6cc'], shaft: '#a8f4e8', mist: '#2c7c88', moss: ['#12382c', '#245c3e', '#549258'], cloth: ['#1c0c16', '#481622', '#7c3438'],
    gold: ['#0e2224', '#1f423c', '#47634a', '#8c8750', '#d0b870'],
  },
};
// the measuring hall: pale stone ruled like an instrument, and cold white fire
ROOM_ART.measure = {
  floor: ['#141a2c', '#26314a', '#3c4b6a', '#58698a', '#7e90ae', '#b4c4da'],
  wall: ['#121728', '#202a42', '#34425e', '#50607e', '#7484a2', '#a8b8d0'],
  amb: [0.5, 0.56, 0.76], light: [170, 214, 255], rim: '#a8dcff',
  flame: ['#3f8cff', '#a8ecff', '#ffffff'], shaft: '#d4ecff', mist: '#4c6cb0', moss: ['#22283a', '#343c54', '#505a74'], cloth: ['#101830', '#24386c', '#4468b0'],
  gold: ['#1c2c48', '#3c5c88', '#6c98c4', '#a8dcf4', '#f0ffff'],
};
// the burrow: the road to the Silk Hollow. Bare rock, plum-dark, hung with silk, and old lanterns
ROOM_ART.burrow = {
  floor: ['#140d1a', '#271b2e', '#3d2d44', '#57445c', '#76627a', '#9c88a0'],
  wall: ['#100a17', '#1f1527', '#34263e', '#4d3b58', '#6b5676', '#947e9c'],
  amb: [0.48, 0.4, 0.6], light: [255, 186, 128], rim: '#ffc08c', empty: true, cave: true,
  flame: ['#d85c28', '#ffb468', '#fff4d8'], shaft: '#f0cce0', mist: '#744068', moss: ['#2a1c38', '#48345a', '#78609a'], cloth: ['#6c607c', '#a89cb8', '#e4dcee'],
};
// the larder: where she keeps what she has caught
ROOM_ART.larder = {
  floor: ['#1a1222', '#32253c', '#4e3d58', '#6c5874', '#8c7892', '#b09cb4'],
  wall: ['#0c0812', '#180f20', '#2a1d34', '#42304c', '#604a6a', '#8a7294'],
  amb: [0.5, 0.42, 0.62], light: [255, 186, 128], rim: '#ffc08c', cave: true,
  flame: ['#d85c28', '#ffb468', '#fff4d8'], shaft: '#f4d4e8', mist: '#7c3c68', moss: ['#2a1c38', '#48345a', '#78609a'], cloth: ['#6c607c', '#a89cb8', '#e4dcee'],
};
// the long stair: the way down to the watch hall. Worn grey-green stone, the watch's lamps still lit,
// and where there would be cells, shelves with their dead on
ROOM_ART.stair = {
  floor: ['#15171a', '#272b2c', '#3d4341', '#586058', '#788072', '#a2a892'],
  wall: ['#111416', '#202526', '#343b3a', '#4e5751', '#6e776b', '#969e88'],
  amb: [0.44, 0.48, 0.54], light: [255, 206, 138], rim: '#ffcf8c', empty: true, shelves: true,
  flame: ['#c87a24', '#ffcc70', '#fffae0'], shaft: '#d8e8c8', mist: '#4c6450', moss: ['#22301e', '#3a5028', '#5c7838'], cloth: ['#1a2620', '#2e443a', '#4c6a58'],
};
// the watch hall: the same stone, and every name they had, kept as a mark in the floor
ROOM_ART.watch = {
  floor: ['#13161a', '#22282c', '#363e42', '#50595a', '#707a74', '#9ea692'],
  wall: ['#0e1114', '#1b2023', '#2e3538', '#465050', '#66706a', '#909a88'],
  amb: [0.52, 0.56, 0.64], light: [255, 206, 138], rim: '#ffcf8c',
  flame: ['#c87a24', '#ffcc70', '#fffae0'], shaft: '#d4e8c4', mist: '#46604c', moss: ['#22301e', '#3a5028', '#5c7838'], cloth: ['#1a2620', '#2e443a', '#4c6a58'],
  gold: ['#26241c', '#4c4630', '#7c7048', '#b0a06c', '#e0d4a4'],
};
// the drowned way to the grove: black mud and rotted stone under still water, moss on everything, and the
// light the colour of its venom
ROOM_ART.mire = {
  floor: ['#0e100b', '#191c13', '#25291b', '#333924', '#454c30', '#5e6542'],
  wall: ['#0c0f0b', '#171c14', '#242c1e', '#36412b', '#4e5a3c', '#727c56'],
  amb: [0.5, 0.58, 0.46], light: [200, 226, 140], rim: '#d8f0a0', wet: true, empty: true,
  flame: ['#4a6a14', '#a8d030', '#f4ffc8'], shaft: '#d8e6b0', mist: '#3a4a36', moss: ['#1e2a16', '#33461c', '#4e6626'], cloth: ['#0c100a', '#1a2016', '#2c3424'],
};
// the cloisters round the garden: pale stone by moonlight, paper lamps, and petals in every joint
ROOM_ART.blossom = {
  floor: ['#1a1a2c', '#2e2e46', '#484760', '#67647e', '#8b879e', '#b8b2c4'],
  wall: ['#141424', '#24233a', '#3c3952', '#585370', '#7a748e', '#a8a0b4'],
  amb: [0.5, 0.5, 0.72], light: [255, 198, 150], rim: '#ffd0b0', empty: true,
  flame: ['#e07a4a', '#ffc890', '#fff6e4'], shaft: '#ffe0ec', mist: '#6a5a90', moss: ['#8a4468', '#d080a0', '#f4bccc'], cloth: ['#5c1c38', '#a44468', '#e498b0'],
  petals: ['#f4bccc', '#d880a0', '#b05c88', '#74406c'],
};
// Petals blown in: long drifts, all lying the same way. ok: whether there's floor there
// amount: how many, against a full room (the dungeon floors on the way to her garden have fewer)
function petalDrifts(K, cols, seed, ok, amount = 1) {
  const P = cols.map(h => packRGB(...hexRGB(h))), g = K.g, img = g.getImageData(0, 0, K.w, K.h), px = new Uint32Array(img.data.buffer);
  const noise = (x, y, k) => { const X = Math.floor(x), Y = Math.floor(y), u = smooth(x - X), v = smooth(y - Y); return lerp(lerp(hash2(X, Y, k), hash2(X + 1, Y, k), u), lerp(hash2(X, Y + 1, k), hash2(X + 1, Y + 1, k), u), v); };
  for (let n = 0; n < K.w * K.h / 8 * amount; n++) {
    const x = Math.floor(hash2(n, seed, 1) * (K.w - 2)), y = Math.floor(hash2(n, seed, 2) * (K.h - 2)), X = x + K.ox, Y = y + K.oy;
    if (!ok(X / ART_S, Y / ART_S / TILT)) continue;
    const u = X * 0.94 + Y * 0.5, v = Y * 1.7 - X * 0.42, d = noise(u / 120, v / 52, seed + 3) * 0.62 + noise(u / 28, v / 17, seed + 4) * 0.38;
    if (hash2(n, seed, 5) > Math.pow(clamp((d - 0.46) * 3.2, 0, 1), 1.8) + 0.008) continue;
    const i = y * K.w + x, k = Math.floor(hash2(n, seed, 6) * 3);
    px[i] = P[k]; px[i + 1] = P[k ? k : 3]; if (n % 3 === 0) px[i + K.w + n % 2] = P[3];
  }
  g.putImageData(img, 0, 0);
}
// A few still in the air, and always in the same place in the room, however the camera moves
function drawLoosePetals(g, cols) {
  if (G.room && G.room.petals) Petals.drawAir(g, G.room);   // (the loose ones he has swept up: pixel/floor-art.js)
  const L = PixLayer.begin(g), P = cols.map(h => packRGB(...hexRGB(h))), T = G.time, cx = Cam.x * ART_S, cy = Cam.y * ART_S, W = 700, H = 420;
  const n = (G.room && G.room.art && G.room.art.petalAir !== undefined) ? G.room.art.petalAir : 34;   // (fewer on the floors before her garden)
  for (let i = 0; i < n; i++) {
    const x = i * 137.3 + T * (13 + (i % 5) * 6) + Math.sin(T * 1.1 + i) * 14, y = i * 89.7 + T * (9 + (i % 4) * 4) + Math.sin(T * 0.9 + i * 2) * 8;
    const X = Math.round(modp(x - cx, W) + cx - W / 2), Y = Math.round(modp(y - cy, H) + cy - H / 2), k = Math.floor(T * 5 + i) % 3, a = P[i % 2], b = P[2];
    if (k === 0) { L.row(X, Y, 3, a); L.dot(X + 1, Y + 1, b); } else if (k === 1) { L.row(X, Y, 2, a); L.row(X, Y + 1, 2, b); } else { L.dot(X + 1, Y - 1, a); L.row(X, Y, 3, a); L.dot(X, Y + 1, b); }
  }
  L.end();
}
// Someone laid on a shelf under a sheet. (x, z) is from the middle of the shelf's front edge, and half
// is half its length. Returns how bright it is there, or -1 if there is nothing
function laidOut(x, z, half, seed) {
  if (hash2(seed, 71) < 0.24) return -1;                                   // (a shelf still waiting)
  const way = hash2(seed, 72) < 0.5 ? 1 : -1, u = x * way / (half - 3), h = Math.abs(u) > 1 ? 0 : u > 0.66 ? 6.4 * Math.sqrt(Math.max(0, 1 - ((u - 0.8) / 0.17) ** 2)) : u < -0.74 ? 5.6 - Math.abs(u + 0.87) * 22 : 4.2 + Math.sin((u + 0.8) * 2.6) * 1.5;
  if (z >= h || z < 0) return -1;
  const fold = modp(x * 0.8 + z * 0.6 + hash2(seed, 73) * 9, 5) < 1;
  return 0.42 + z / Math.max(3, h) * 0.5 - (fold ? 0.22 : 0);
}
// A floor seen through moving water: less contrast, with a net of light over it.
function wet(v, px, py) {
  const a = Math.sin(px * 0.083 + Math.sin(py * 0.17) * 1.7) + Math.sin(py * 0.21 + Math.sin(px * 0.061 + 2) * 2.1), b = Math.sin(px * 0.047 - py * 0.09 + 1), net = Math.abs(a + b * 0.5);
  return 0.1 + v * 0.62 + (net < 0.09 ? 0.2 : net < 0.2 ? 0.07 : 0) + b * 0.045;
}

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

// Bare rock in a wall: layers that dip and bulge, split here and there.
function strata(u, z, seed) {
  const q = (z + Math.sin(u * 0.043 + seed) * 5 + Math.sin(u * 0.017 + seed * 2) * 9 + Math.sin(u * 0.13) * 1.5) / 11, row = Math.floor(q), f = q - row;
  if (modp(u + Math.sin(z * 0.3 + row) * 2.4 + hash2(row, seed, 3) * 60, 26 + hash2(row, seed, 4) * 34) < 1) return 0.07;
  let v = 0.36 + (hash2(row, seed) - 0.5) * 0.22 + (f > 0.85 ? 0.22 : f < 0.13 ? -0.24 : (f - 0.5) * 0.18) + Math.sin(u * 0.06 + row) * 0.06;
  const n = hash2(u >> 1, z >> 1, seed + 5);
  if (n > 0.94) v -= 0.14; else if (n < 0.04) v += 0.12;
  return v;
}
// Bare rock underfoot: uneven slabs, some split from each other and some grown together, pitted and
// worn. The same for every room of one kind, so nothing repeats inside a room.
function rockFloor(x, y, seed, cw = 40, ch = 25) {
  const wx = x + Math.sin(y * 0.11 + seed) * 3.4 + Math.sin(x * 0.05 + y * 0.031) * 5, wy = y + Math.sin(x * 0.083 + seed) * 2.6 + Math.sin(x * 0.027 - y * 0.06) * 3;
  const cx = Math.floor(wx / cw), cy = Math.floor(wy / ch);
  let a = 1e9, b = 1e9, id = 0, ax = 0, ay = 0, bi = 0;
  for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) {
    const dx = wx - (i + 0.05 + hash2(i, j, seed) * 0.9) * cw, dy = (wy - (j + 0.05 + hash2(i, j, seed + 1) * 0.9) * ch) / TILT, d = dx * dx + dy * dy, h = hash2(i, j, seed + 2);
    if (d < a) { b = a; bi = id; a = d; id = h; ax = dx; ay = dy; } else if (d < b) { b = d; bi = h; }
  }
  const edge = Math.sqrt(b) - Math.sqrt(a), split = Math.abs(id * 7 + bi * 7) % 1, lump = Math.sin(wx * 0.19 + Math.sin(wy * 0.23) * 1.4) * Math.sin(wy * 0.31 + Math.sin(wx * 0.11) * 1.6), n = hash2(x, y, seed + 6), m = hash2(x >> 1, y >> 1, seed + 7);
  if (edge < (split < 0.45 ? 0.5 : 1.7) && hash2(x >> 2, y >> 1, seed + 8) > (split < 0.45 ? 0.5 : 0.06)) return { v: split < 0.45 ? 0.2 : 0.05, joint: true, tint: 0 };
  const lit = clamp((-ax * 0.5 - ay) / cw, -0.5, 0.5);
  return { v: 0.35 + (id - 0.5) * 0.12 + lit * 0.16 + lump * 0.09 + (edge < 3.6 && split > 0.45 ? (lit > 0 ? 0.16 : -0.12) : 0) + (n > 0.972 ? 0.14 : n < 0.03 ? -0.14 : 0) + (m > 0.965 ? -0.16 : 0), joint: false, tint: 0 };
}
// Whether a thread runs through here, in a web hung round (0, 0): 0 no, 1 yes, 2 where two meet.
function webAt(x, y, R, seed, spokes = 11, gap = 6) {
  const d = Math.hypot(x, y);
  if (d > R * 1.25) return 0;
  const q = modp(Math.atan2(y, x) / TAU * spokes + hash2(seed, 2), spokes), k = Math.floor(q), f = q - k, far = i => R * (0.78 + hash2(modp(i, spokes), seed) * 0.45);
  const side = Math.min(f, 1 - f) / spokes * TAU * d, spoke = side < 0.55 && d < far(f < 0.5 ? k : k + 1), sag = modp(d + Math.sin(Math.PI * f) * gap * 0.55, gap);
  const ring = sag < 0.95 && d > 4 && d < Math.min(far(k), far(k + 1)) && hash2(k, Math.floor((d + Math.sin(Math.PI * f) * gap * 0.55) / gap), seed + 4) < 0.84;
  return spoke && ring ? 2 : spoke || ring ? 1 : 0;
}
const SILK_INK = ['#5c4e70', '#8e80a4', '#d4c8e0'].map(h => packRGB(...hexRGB(h)));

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
    // votive candles, standing in the shallows in their own wax
    candle(x, y) {
      const n = 2 + Math.floor(rng() * 3), all = [];
      for (let i = 0; i < n; i++) all.push({ cx: x + Math.round((i - (n - 1) / 2) * 4 + (rng() - 0.5) * 2), cy: y + Math.round((rng() - 0.5) * 5), h: 3 + Math.floor(rng() * 5), lit: rng() > 0.25 });
      all.sort((p, q) => p.cy - q.cy);
      // their light on the water
      for (const c of all) if (c.lit) for (let j = -4; j <= 5; j++) { const w = Math.round(Math.sqrt(1 - (j / 6) ** 2) * 11); for (let i = -w; i <= w; i++) if ((c.cx + i + c.cy + j) & 1 && rng() > Math.abs(i) / 13) dot(c.cx + i, c.cy + j, 'rgba(255,176,84,0.16)'); }
      for (const c of all) {
        dot(c.cx - 1, c.cy, '#6c4c40', 3, 1); dot(c.cx, c.cy + 1, 'rgba(0,0,0,0.35)', 2, 1);
        dot(c.cx, c.cy - c.h, '#e8c890', 1, c.h); dot(c.cx + 1, c.cy - c.h + 1, '#8a6450', 1, c.h - 1);
        if (!c.lit) { dot(c.cx, c.cy - c.h - 1, '#2c1c24'); continue; }
        dot(c.cx - 1, c.cy - c.h - 2, 'rgba(255,150,50,0.5)', 3, 2);
        dot(c.cx, c.cy - c.h - 1, '#fffbe8'); dot(c.cx, c.cy - c.h - 2, '#ffd884'); dot(c.cx, c.cy - c.h - 3, '#ff9c38');
      }
    },
    // something small, wrapped up and left
    husk(x, y) {
      const w = 3 + Math.floor(rng() * 5), h = 2 + Math.floor(rng() * 2), lean = (rng() - 0.5) * 0.8;
      for (let i = 0, n = 3 + Math.floor(rng() * 3); i < n; i++) { const a = rng() * TAU, l = w + 3 + rng() * 6; for (let k = w * 0.7; k < l; k++) dot(Math.round(x + Math.cos(a) * k), Math.round(y + 1 + Math.sin(a) * k * 0.6), k > l - 2 ? A.cloth[0] : A.cloth[1]); }
      for (let j = -h; j <= h; j++) { const q = Math.round(Math.sqrt(1 - (j / (h + 0.6)) ** 2) * w); for (let i = -q; i <= q; i++) { const s = modp(i + j * lean * 3, 4) < 1.1; dot(x + i, y + j, j === h ? A.wall[1] : s ? A.cloth[0] : j < 0 ? A.cloth[2] : A.cloth[1]); } }
      dot(x - w, y + h + 1, 'rgba(0,0,0,0.4)', w * 2, 1);
    },
    // weed, trailing with the water
    weed(x, y) {
      for (let i = 0, n = 4 + Math.floor(rng() * 5); i < n; i++) { let wx = x + (rng() - 0.5) * 14, wy = y + (rng() - 0.5) * 6; for (let k = 0, m = 5 + rng() * 9; k < m; k++) { dot(Math.round(wx), Math.round(wy), A.moss[k > m * 0.6 ? 2 : 1]); wx += 1; wy += Math.sin(k * 0.8 + i) * 0.6; } }
    },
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

// Where fires and columns stand down the two sides. A long room has more of them.
const kennelSpots = (H, at) => (H > 1800 ? Array.from({ length: at.length + 2 }, (_, i) => H * (at.length > 2 ? i + 0.5 : i + 1) / 5) : at.map(k => H * k));
const WOOD = ['#1a1110', '#38251a', '#5a3f2a', '#80623f', '#a88656'];

// Built a few rows at a time (it yields every 16 rows), so a floor can be painted behind the loading card while the
// page stays alive (ui/loading.js). bakeKennel runs it all at once, as it always did.
function* bakeKennelSteps(room, A) {
  const W = room.W, H = room.H, S = ART_S, seed = room.i * 13 + 5;
  const K = bakeCanvas(-KB.side - 190, -KB.ledgeD * TILT - KB.ledgeH - KB.wallH - 90, W + KB.side + 190, H * TILT + KB.lip + 70);
  const FRS = floorRamps(A.floor), FR = FRS[0], WR = packRamp(A.wall), dark = packRGB(8, 6, 16);
  const X = v => Math.round(v * S), aW = X(W), aF = X(H * TILT), step = X(KB.ledgeH), ledge = X(KB.ledgeD * TILT), wallH = X(KB.wallH), side = X(KB.side), lip = X(KB.lip);
  const wallFoot = -step - ledge, pil = kennelPillars(W).map(X), mid = X(W / 2), half = 14, stairs = X(78);
  const cxR = X(W / 2), cyR = X(H * 0.52 * TILT);
  const bays = []; for (let i = 0; i < pil.length - 1; i++) bays.push((pil[i] + pil[i + 1]) / 2);
  const rng = seeded(seed), cave = !!A.cave;
  // On a dungeon floor: doorways through the walls and ledges (gaps, in ground units along each side), with a
  // pillar either side of each one in the back wall. What lies outside the room is left clear, for the passages.
  const gp = room.gaps || {}, bare = room.gaps ? 0 : null;
  const colN = new Uint8Array(K.w), colS = new Uint8Array(K.w), rowW = new Uint8Array(K.h), rowE = new Uint8Array(K.h);
  for (const [a, b] of gp.n || []) { for (let x = X(a); x < X(b); x++) if (x - K.ox >= 0 && x - K.ox < K.w) colN[x - K.ox] = 1; pil.push(X(a) - half, X(b) + half); }
  for (const [a, b] of gp.s || []) for (let x = X(a); x < X(b); x++) if (x - K.ox >= 0 && x - K.ox < K.w) colS[x - K.ox] = 1;
  for (const [q, row] of [[gp.w, rowW], [gp.e, rowE]]) for (const [a, b] of q || []) for (let y = X(a * TILT) - step; y < X(b * TILT); y++) if (y - K.oy >= 0 && y - K.oy < K.h) row[y - K.oy] = 1;

  // what its layout puts in it
  const def = room.def || {}, blocks = room.blocks || NO_BLOCKS, rune = !cave && (!def.layout || def.rune), worn = !def.layout || def.path;
  const box = (b, j = 0) => ({ x0: X(b.x) - j, x1: X(b.x + b.w) + j, y0: X(b.y * TILT) - j, y1: X((b.y + b.h) * TILT) + j });
  const pits = blocks.filter(b => b.k === 'pit').map(b => box(b)), boards = (def.planks || []).map(([bx, by, w, h]) => box({ x: bx, y: by - 20, w, h: h + 40 }));
  const feet = blocks.filter(b => b.k !== 'pit').map(b => (b.r ? { cx: X(b.x), cy: X(b.y * TILT), r: X(b.r) } : box(b)));
  // What is at each pixel, worked out once: 1 in a pit, 2 near one. And how dark it is round what
  // stands on the floor. A pit's edge is broken off a little differently every few pixels, except
  // where it meets a wall.
  const what = pits.length ? new Uint8Array(K.w * K.h) : null, shade = feet.length ? new Uint8Array(K.w * K.h) : null;
  const each = (x0, y0, x1, y1, fn) => { for (let y = Math.max(y0, K.oy); y < Math.min(y1, K.oy + K.h); y++) for (let x = Math.max(x0, K.ox); x < Math.min(x1, K.ox + K.w); x++) fn(x, y, (y - K.oy) * K.w + x - K.ox); };
  const jag = (k, n) => Math.round((hash2(k >> 3, n, seed) - 0.5) * 7 + (hash2(k >> 1, n + 40, seed) - 0.5) * 3);
  for (const p of pits) each(p.x0 - 10, p.y0 - 10, p.x1 + 10, p.y1 + 10, (x, y, i) => { what[i] = 2; });
  pits.forEach((p, n) => {
    const L = {}, R = {}, T = {}, B = {};
    for (let y = p.y0 - 6; y < p.y1 + 6; y++) { L[y] = p.x0 + (p.x0 > 0 ? jag(y, n * 4) : 0); R[y] = p.x1 + (p.x1 < aW ? jag(y, n * 4 + 1) : 0); }
    for (let x = p.x0 - 6; x < p.x1 + 6; x++) { T[x] = p.y0 + (p.y0 > 0 ? jag(x, n * 4 + 2) : 0); B[x] = p.y1 + (p.y1 < aF ? jag(x, n * 4 + 3) : 0); }
    each(Math.max(0, p.x0 - 6), Math.max(0, p.y0 - 6), Math.min(aW, p.x1 + 6), Math.min(aF, p.y1 + 6), (x, y, i) => { if (x >= L[y] && x < R[y] && y >= T[x] && y < B[x]) what[i] = 1; });
  });
  const inPit = (x, y) => what[(y - K.oy) * K.w + x - K.ox] === 1;
  for (const q of feet) {
    const [x0, y0, x1, y1] = q.r ? [q.cx - q.r, q.cy - q.r, q.cx + q.r, q.cy + q.r] : [q.x0, q.y0, q.x1, q.y1];
    each(x0 - 10, y0 - 10, x1 + 10, y1 + 10, (x, y, i) => {
      const d = q.r ? Math.hypot(x - q.cx, (y - q.cy) / TILT) - q.r : Math.hypot(Math.max(x0 - x, 0, x - x1 + 1), Math.max(y0 - y, 0, y - y1 + 1) / TILT);
      if (d < 9) shade[i] = Math.max(shade[i], Math.round((9 - Math.max(0, d)) / 9 * 250));
    });
  }
  const from = new Int32Array(K.w).fill(-1), last = new Int32Array(K.w).fill(-99), deepest = X(96), WD = packRamp(WOOD);
  const fog = packRGB(...mixRGB([8, 6, 16], hexRGB(A.mist), 0.2)), fog2 = packRGB(...mixRGB([8, 6, 16], hexRGB(A.mist), 0.09));
  // d: how far down the screen from the pit's far edge
  const pitCol = (x, d, px, py) => {
    if (d < deepest) {
      const k = 1 - d / deepest, v = d < 1 ? 0.9 : d < 6 ? 0.5 + (hash2(x >> 2, d >> 1, seed) - 0.5) * 0.2 : d < 8 ? 0.04 : coursed(x, 900 - d, seed + 70, 12, 26) * 0.95;
      if (BAYER4[(py & 3) * 4 + (px & 3)] / 16 > k * 2.4) return dark;        // (it fades out into the dark)
      return toneAt(WR, d < 8 ? v : v * k * k - (1 - k) * 0.06, px, py, 0.5);
    }
    // a little mist a long way down
    const b = BAYER4[(py & 3) * 4 + (px & 3)] / 16, m = clamp((d - deepest) / 70, 0, 1) * (0.55 + 0.45 * Math.sin(x * 0.035 + d * 0.02) * Math.sin(x * 0.013 - d * 0.05));
    return b < m * 0.5 ? fog : b < m * 1.1 ? fog2 : dark;
  };

  for (let py = 0; py < K.h; py++) {
    if (py && !(py & 15)) yield;
    const y = py + K.oy;
    for (let px = 0; px < K.w; px++) {
      const x = px + K.ox, inX = x >= 0 && x < aW, gN = colN[px], gS = colS[px];
      let col = bare === null ? dark : bare;
      const board = inX && boards.length ? boards.find(q => x >= q.x0 - 3 && x < q.x1 + 3 && y >= q.y0 && y < q.y1) : null;
      if (board) {
        // boards laid across two beams, each cut and split a little differently
        const n = Math.floor((y - board.y0) / 8), fy = modp(y - board.y0, 8), l = board.x0 + Math.round((hash2(n, 1, seed) - 0.5) * 5), r = board.x1 + Math.round((hash2(n, 2, seed) - 0.5) * 5);
        if (x < l || x >= r || fy === 7) col = x > board.x0 + 12 && x < board.x1 - 12 ? packRGB(14, 9, 12) : dark;
        else {
          const grain = hash2(x >> 3, n * 5 + (fy >> 1), seed + 6), beam = Math.min(Math.abs(x - board.x0 - 16), Math.abs(x - board.x1 + 16));
          let v = 0.5 + (hash2(n, 3, seed) - 0.5) * 0.34 + (grain > 0.8 ? -0.16 : grain < 0.16 ? 0.12 : 0) + (fy === 0 ? 0.26 : fy === 6 ? -0.24 : 0);
          if (x === l || x === r - 1) v -= 0.2;
          if (beam < 1 && (fy === 2 || fy === 3)) v = 0.02;                  // nails
          if (hash2(n, 8, seed) > 0.7 && Math.abs(x - (l + r) / 2 - (hash2(n, 9, seed) - 0.5) * 40 - Math.sin(fy) * 2) < 0.8) v = 0.04;   // a split board
          if (y < board.y0 + 2 || y >= board.y1 - 2) v *= 0.6;
          col = toneAt(WD, v, px, py, 0.4);
        }
      } else if (pits.length && inX && y >= 0 && y < aF && inPit(x, y)) {
        if (from[px] < 0) from[px] = y;
        last[px] = y;
        col = pitCol(x, y - from[px], px, py);
      } else if (pits.length && inX && y >= aF && last[px] >= aF - 1) {
        col = pitCol(x, y - from[px], px, py);                               // a pit that runs out past the near edge
      } else if (inX && y >= 0 && y < aF) {
        // the floor
        from[px] = -1;
        const f = cave ? rockFloor(x, y, seed) : flagstone(x, y, seed);
        let v = f.v;
        // a worn path of paler stone up the middle to the gate
        const path = Math.abs(x - mid + Math.sin(y * 0.05) * 4), gx = (x + 0.5) / S, gy = (y + 0.5) / S / TILT;
        const plate = def.plates && def.plates.find(q => gx >= q[0] && gx < q[0] + q[2] && gy >= q[1] && gy < q[1] + q[3]);
        if (plate) { K.px[py * K.w + px] = plateAt(plate, gx, gy, px, py); continue; }
        if (worn && path < 40 && !f.joint) v += 0.14 * (1 - path / 40);
        // the rune circle, cut into the stone
        const ex = x - cxR, ey = (y - cyR) / TILT, rr = Math.hypot(ex, ey), ang = Math.atan2(ey, ex);
        const spoke = rr > 66 && rr < 98 && Math.abs(modp(ang / TAU * 12, 1) - 0.5) > 0.485;
        if (!rune) ; else if (Math.abs(rr - 106) < 1.3 || Math.abs(rr - 98) < 0.8 || Math.abs(rr - 66) < 1 || spoke) v = 0.12;
        else if (Math.abs(rr - 108) < 0.8 || Math.abs(rr - 67.8) < 0.8) v += 0.16;
        // soft shade where the floor meets the ledges
        const wd = Math.min(x, aW - 1 - x, y * 1.6);
        if (wd < 14) v *= 0.55 + 0.45 * wd / 14;
        // the broken edge of a pit: lit where the floor begins again, and cracked on its other sides
        const here = py * K.w + px;
        if (what && what[here]) {
          const n = y - last[px];
          if (n === 1) v = 0.96; else if (n === 2) v = 0.72; else if (n < 6) v += 0.08;
          if (inPit(x, y + 2)) v *= 0.5; else if (inPit(x + 2, y) || inPit(x - 2, y)) v *= 0.62; else if (hash2(x >> 2, y >> 1, seed + 11) > 0.82) v -= 0.12;
        }
        // and the shade round whatever stands on it
        if (shade && shade[here]) v *= 1 - shade[here] / 500;
        if (A.wet) v = wet(v, px, py);
        col = toneAt(FRS[A.wet ? 0 : f.tint], v, px, py);
      } else if (gN && y < 0) {
        // (a doorway: the passage is painted there)
      } else if (inX && y < 0 && y >= -step) {
        // the step up to the ledge: a face of cut stone, with stairs before the gate
        const d = Math.abs(x - mid), z = -y - 1;
        if (d < stairs) col = toneAt(FR, (z % 3 === 2 ? 0.75 : z % 3 === 1 ? 0.4 : 0.22) + (d > stairs - 3 ? 0.14 : 0), px, py, 0.2);
        else col = toneAt(WR, cave ? strata(x, z + 300, seed) * (0.5 + z / step * 0.7) : modp(x, 24) === 0 ? 0.05 : z === step - 1 ? 0.8 : 0.3 - (z < 2 ? 0.15 : 0), px, py, 0.3);
      } else if (inX && y < -step && y >= wallFoot) {
        // the ledge, up against the wall
        const f = cave ? rockFloor(x, y + 400, seed + 40) : flagstone(x, y + 400, seed + 40), near = y - wallFoot;
        col = toneAt(FR, (f.v + (y === -step - 1 ? 0.3 : 0.04)) * (near < 12 ? 0.5 + near / 24 : 1), px, py);
      } else if (x >= -side - 4 && x < aW + side + 4 && y < wallFoot && y >= wallFoot - wallH) {
        // the back wall
        const z = wallFoot - 1 - y;
        let pd = 1e9; for (const p of pil) { const d = Math.abs(x - p); if (d < pd) pd = d; }
        let bx = 0, bd = 1e9; for (const b of bays) if (Math.abs(x - b) < Math.abs(bd)) { bd = x - b; bx = b; }
        const gate = Math.abs(bx - mid) < 2, aw = gate ? 40 : 33, spring = gate ? 52 : 38, d = Math.abs(bd);
        const archTop = spring + Math.sqrt(Math.max(0, 1 - (d / aw) ** 2)) * (gate ? 26 : 18);
        const rim = Math.sqrt((d / (aw + 6)) ** 2 + Math.max(0, (z - spring) / (gate ? 32 : 24)) ** 2);
        if (cave && !(gate && rim < 1.06 && d < aw + 7)) {
          // rock, with flowstone where the pillars would be, and burrows with webs spun across them
          const hole = hash2(bx, seed, 3), hw = 20 + hole * 10, hz = 26 + hole * 14, h2 = Math.hypot(bd / hw, (z - hz) / (hw * 1.1)) + (hash2(bd >> 2, z >> 2, seed) - 0.5) * 0.1, web = gate ? 0 : webAt(bd, z - hz, hw * 1.5, bx + seed);
          let v = strata(x, z, seed + 60);
          if (z < 16) v *= 0.55 + z / 36;
          if (z > wallH - 22) v *= 0.8;
          if (z > wallH - 12 - Math.sin(x * 0.11) * 4 - hash2(x >> 2, seed) * 5) v = 0.02;
          const fw = half * (0.75 + Math.abs(z / wallH - 0.5) * 0.9) + Math.sin(z * 0.2 + pd) * 0.8;
          if (pd < fw) v = 0.62 - (pd / fw) ** 2 * 0.5 + (modp(pd + Math.sin(z * 0.05) * 2, 5) < 1 ? -0.18 : 0) + (modp(z + pd * 0.4, 13) < 1 ? 0.1 : 0);
          else if (pd < fw + 6) v *= 0.55 + (pd - fw) * 0.07;
          if (!gate && h2 < 1) v = h2 > 0.86 ? 0.14 : 0.02; else if (!gate && h2 < 1.14) v += 0.2;
          col = toneAt(WR, v, px, py, 0.4);
          if (web && pd > fw) col = SILK_INK[h2 < 1 ? web : web - 1];
        } else if (z >= wallH - 9) {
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
          if (A.shelves && !gate) {
            // three shelves, deep in the wall
            const row = Math.floor(z / 19), fz = z - row * 19, body = laidOut(bd, fz - 4, Math.min(aw, aw * Math.sqrt(Math.max(0.1, 1 - Math.max(0, (z - spring) / 24) ** 2))) - 2, Math.round(bx) * 3 + row + seed);
            col = fz < 4 ? toneAt(WR, fz === 3 ? 0.8 : fz === 0 ? 0.1 : 0.5, px, py, 0.3) : body >= 0 && archTop - z > 2 ? toneAt(FR, body * 0.85, px, py, 0.4) : toneAt(WR, 0.02 + 0.14 * (1 - deep), px, py, 0.4);
            K.px[py * K.w + px] = col;
            continue;
          }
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
      } else if ((x < 0 ? rowW : rowE)[py] && ((x >= -side - 4 && x < 0) || (x >= aW && x < aW + side + 4))) {
        // (a doorway in a side)
      } else if ((x >= -side && x < 0) || (x >= aW && x < aW + side)) {
        // side ledges, a step above the floor
        const sx = x < 0 ? -1 - x : x - aW;
        if (y >= wallFoot && y < aF - step) {
          const f = cave ? rockFloor(x + 900, y + 700, seed + 90) : flagstone(x + 900, y + 700, seed + 90);
          col = toneAt(FR, f.v * (sx > side - 12 ? 0.45 : 0.92) + (sx === 0 ? 0.35 : 0), px, py);
        } else if (y >= aF - step && y < aF + lip) col = toneAt(WR, coursed(x, aF + lip - y, seed + 8, 11, 22) * (1 - (y - aF + step) / (lip + step) * 0.9), px, py);
      } else if (gS && y >= aF) {
        // (a doorway in the near edge)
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
      const edge = kind === 'candle' || kind === 'straw' || kind === 'tuft' || kind === 'moss' || kind === 'rubble' || kind === 'skull';
      let x = 30 + rng() * (W - 60), y = 20 + rng() * (H - 40);
      if (edge && rng() < 0.8) { if (rng() < 0.5) x = rng() < 0.5 ? 14 + rng() * 120 : W - 14 - rng() * 120; else y = rng() < 0.6 ? 14 + rng() * 90 : H - 20 - rng() * 80; }
      if (def.plates && kind !== 'blood' && def.plates.some(([bx, by, w, h]) => x > bx - 24 && x < bx + w + 24 && y > by - 24 && y < by + h + 24)) continue;
      if (blocks.length && (Blocks.at(x, y, 26, blocks) || (def.planks || []).some(([bx, by, w, h]) => x > bx - 30 && x < bx + w + 30 && y > by - 50 && y < by + h + 50))) continue;
      if ((!rune || Math.hypot(x - W / 2, y - H * 0.52) > 230) && (!worn || Math.abs(x - W / 2) > 70)) return { x, y };
    }
    return null;
  };
  scatter(K, A, rng, def.litter ? { pick, kinds: def.litter } : cave ? { pick, kinds: [['crack', 34], ['moss', 16], ['rubble', 26], ['bone', 22], ['skull', 8], ['husk', 22]] } : A.wet ? { pick, kinds: [['moss', 34], ['crack', 22], ['weed', 46], ['rubble', 16], ['bone', 10], ['skull', 5], ['candle', 34]] } : { pick, kinds: [['puddle', 6], ['moss', 44], ['crack', 26], ['blood', 6], ['straw', 12], ['rubble', 16], ['bone', 12], ['skull', 4], ['tuft', 70]] });

  if (A.petals) petalDrifts(K, A.petals, seed, (x, y) => x > 2 && y > 2 && x < W - 4 && y < H - 4 && !(blocks.length && Blocks.at(x, y, 6, blocks)), A.petalK === undefined ? 1 : A.petalK);

  // torn banners on the wall, beside the gate
  const g = K.g;
  if (cave) hangSilk(K, A, rng, bays.filter(b => Math.abs(b - mid) > 2), wallFoot - wallH, mid);
  for (const s of cave ? [] : [-1, 1]) {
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
    if (cave || Math.abs(bays[i] - mid) < 2) continue;
    for (const o of [-40, 41]) {
      const cx = bays[i] + o - K.ox, n = 14 + Math.floor(rng() * 14);
      for (let j = 0; j < n; j++) { g.fillStyle = j % 2 ? '#7a6e7c' : '#2c2430'; g.fillRect(cx, wallFoot - wallH + 10 - K.oy + j * 2, j % 2 ? 1 : 2, 2); }
    }
  }

  // props, as sprites that sort with the bodies
  const props = [];
  const ys = kennelSpots(H, [0.16, 0.5, 0.84]), inGap = (l, v, m) => (l || []).some(([a, b]) => v > a - m && v < b + m);
  ys.forEach((y, i) => { for (const s of [0, 1]) if (!inGap(s ? gp.e : gp.w, y, 70)) props.push({ st: columnSprite(WR, A, seed + i * 3 + s, (i + s) % 3 === 1 ? 44 : 100), x: s ? W + 44 : -44, y, z: KB.ledgeH }); });
  room.arena.torches.forEach((t, i) => { if (t.stand) props.push({ st: t.camp ? campSprite(A) : brazierSprite(A), x: t.x, y: t.y, z: t.base || 0, fire: i, camp: t.camp }); });
  props.push(...blockProps(blocks, WR, A, seed));
  return { K, props };
}
function bakeKennel(room, A) { const g = bakeKennelSteps(room, A); let r; while (!(r = g.next()).done); return r.value; }

// What hangs in a cave of hers: rags of silk, and what is wrapped in it.
function hangSilk(K, A, rng, bays, top, mid) {
  const g = K.g, put = (x, y, c) => { g.fillStyle = c; g.fillRect(x - K.ox, y - K.oy, 1, 1); };
  for (const b of [mid - 62, mid + 62, ...bays.flatMap(q => [q - 48, q + 46])]) {
    const w = 8 + Math.floor(rng() * 14), l = 16 + rng() * 30, s = Math.floor(rng() * 99);
    for (let i = 0; i < w; i++) {
      const len = l * (0.55 + hash2(i >> 1, s) * 0.5) * Math.sin(Math.PI * (i + 1) / (w + 1)) ** 0.5;
      for (let j = 0; j < len; j++) if (i % 3 === 0 || ((i + j) & 1) || j > len - 2) put(Math.round(b - w / 2 + i), top + 8 + j, A.cloth[j > len - 2 ? 2 : i % 3 === 0 ? 1 : 0]);
    }
  }
  bays.forEach((b, n) => {
    if (hash2(n, 5, top) > 0.7) return;
    const x = Math.round(b + (hash2(n, 6, top) - 0.5) * 70), y = top + 34 + Math.round(hash2(n, 7, top) * 18), h = 15 + Math.round(hash2(n, 8, top) * 8);
    for (let j = top + 6; j < y - h; j++) put(x + Math.round(Math.sin(j * 0.1)), j, A.cloth[1]);
    for (let j = -h; j <= h; j++) {
      const w = Math.round(Math.sqrt(1 - (j / (h + 1)) ** 2) * 6 * (j < -h * 0.4 ? 0.8 : 1));
      for (let i = -w; i <= w; i++) put(x + i, y + j, Math.abs(i) === w ? A.wall[0] : modp(j + i * 0.6 + Math.sin(j) * 1.5, 5) < 1.2 ? A.cloth[0] : i < w * 0.2 ? A.cloth[j % 7 === 0 ? 2 : 1] : A.cloth[0]);
    }
  });
}

// Everything low that stands on the floor. A wall is many loose stones, each lit and sorted on its
// own, so a body can stand in front of one end of it and behind the other.
function blockProps(blocks, WR, A, seed) {
  const out = [], X = v => Math.round(v * ART_S), kept = {};
  const put = (key, make, px, py) => out.push({ st: kept[key] = kept[key] || make(), x: px / ART_S, y: py / ART_S / TILT, z: 0, flat: true });
  blocks.forEach((b, n) => {
    if (b.k === 'bones') { put(`b${n}`, () => bonesSprite(A, X(b.r), seed + n * 7), X(b.x), X(b.y * TILT)); return; }
    if (b.k !== 'pen' && b.k !== 'stub') return;
    const x0 = X(b.x), x1 = X(b.x + b.w), y0 = X(b.y * TILT), y1 = X((b.y + b.h) * TILT);
    if (b.k === 'stub') { put(`s${n}`, () => stubSprite(WR, A, seed + n * 5, x1 - x0, y1 - y0, 15 + (n * 5) % 9), x0, y1); return; }
    const nx = Math.max(1, Math.round((x1 - x0) / 24)), ny = Math.max(1, Math.round((y1 - y0) / 13));
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const xa = Math.round(lerp(x0, x1, i / nx)), xb = Math.round(lerp(x0, x1, (i + 1) / nx)), ya = Math.round(lerp(y0, y1, j / ny)), yb = Math.round(lerp(y0, y1, (j + 1) / ny));
      const v = Math.floor(hash2(i + n * 31, j + 7, seed) * 7), stake = (j === ny >> 1) && (nx > 2 ? i % 2 === 1 : true) && hash2(i, n + j, seed + 3) > 0.25;
      put(`p${xb - xa},${yb - ya},${v},${stake}`, () => stoneSprite(WR, A, v + 1, xb - xa, yb - ya, 14 + (v % 4) - (v === 5 ? 5 : 0), stake), xa, yb);
    }
  });
  return out;
}

// One stone of a pen's wall, w across, d deep and h high, from its near left corner.
function stoneSprite(WR, A, seed, w, d, h, stake) {
  const st = {};
  prBegin(-3, -h - d - 30, w + 3, 3);
  prPart();
  for (let x = 0; x < w; x++) {
    for (let y = 1; y <= h + d; y++) {
      let v;
      if (y > h) {
        // its top
        const t = y - h;
        v = 0.66 + (hash2(x >> 1, t >> 1, seed) - 0.5) * 0.2 + (t === 1 ? 0.28 : t === d ? -0.12 : 0) + (x === 0 ? -0.28 : x === 1 ? 0.12 : x === w - 1 ? -0.16 : 0);
      } else {
        v = 0.36 + (hash2(x >> 1, y >> 1, seed + 9) - 0.5) * 0.2 + (y === h ? 0.1 : 0) + (x === 0 ? -0.3 : x === 1 ? 0.12 : x === w - 1 ? -0.14 : 0);
        if (y === 7 + seed % 3) v -= 0.22;
        if (y < 5) v *= 0.55 + y * 0.08;
        if (y < 8 && hash2(x, y, seed + 4) > 0.5 + y * 0.06) { prDot({ x, y: -y }, PK(A.moss[y % 3 === 0 ? 1 : 0])); continue; }
      }
      prDot({ x, y: -y }, toneAt(WR, v, x + 64, 128 - y, 0.5));
    }
  }
  if (stake) {
    // an iron bar, cut off or bent over
    const sx = (w >> 1) - 1, foot = -h - (d >> 1), tall = 17 + (seed * 5) % 10, bend = seed % 3 === 0 ? (seed % 2 ? 1 : -1) : 0, line = [PK('#1c161e'), PK('#b0a2a6'), PK('#74656e'), PK('#1c161e')];
    prPart();
    for (const q of [-2, -1, 0, 1, 2, 3]) { prDot({ x: sx + q + 1, y: foot + 1 }, line[0]); prDot({ x: sx + q, y: foot }, PK('#5a4c52')); }
    for (let i = 1; i <= tall; i++) {
      const u = i / tall, q = bend ? Math.round(Math.max(0, u - 0.45) ** 1.5 * 22) * bend : 0;
      line.forEach((c, j) => prDot({ x: sx - 1 + j + q, y: foot - i }, i === tall && (j === 1 || j === 2) ? PK('#e8dcd8') : i % 8 === 5 && j === 1 ? PK('#8c5a40') : c));   // (a little rust)
    }
  }
  return sprKeep(st, true, null, A.rim);
}

// What is left of a column: the square foot it stood on, and a little of the round shaft, snapped
// off at a slant. Its near left corner is at the origin.
function stubSprite(WR, A, seed, w, d, h) {
  const st = {}, foot = 6, cx = w / 2, rx = w / 2 - 3, ry = rx * TILT, cy = -foot - d / 2, tip = seed % 2 ? 1 : -1;
  const tone = (v, x, y) => toneAt(WR, v, x + 64, 128 + y, 0.5);
  prBegin(-4, -h - d - 24, w + 4, 3);
  prPart();
  for (let x = 0; x < w; x++) for (let y = 1; y <= foot + d; y++) {
    const t = y - foot, v = (t > 0 ? 0.6 + (t === 1 ? 0.3 : t === d ? -0.1 : 0) : 0.32 + (y < 3 ? -0.14 : 0) + (y === foot ? 0.12 : 0)) + (x === 0 || x === w - 1 ? -0.2 : 0) + (hash2(x >> 1, y >> 1, seed) - 0.5) * 0.16;
    // its shade on the foot
    const e = Math.hypot((x - cx) / (rx + 3), (-y - cy - 1) / (ry + 2));
    prDot({ x, y: -y }, tone(t > 0 && e < 1 ? v * 0.5 : v, x, -y));
  }
  prPart();
  const high = a => h + tip * Math.cos(a) * 6 + (hash2(Math.floor(a * 2.2 + 20), seed) - 0.5) * 5;   // how much of it is left, round the rim
  for (let x = Math.ceil(cx - rx); x < cx + rx; x++) {
    const u = clamp((x + 0.5 - cx) / rx, -1, 1), s = Math.sqrt(1 - u * u), near = Math.round(cy + ry * s), af = Math.acos(u), front = Math.round(high(af)), back = Math.round(high(-af));
    const rimNear = near - front, rimFar = Math.round(cy - ry * s) - back;
    // the broken top: rough and pale, lower in the middle
    for (let y = Math.min(rimFar, rimNear); y <= Math.max(rimNear, rimFar); y++) {
      const k = (y - rimFar) / Math.max(1, rimNear - rimFar);
      prDot({ x, y }, tone(0.6 + (hash2(x >> 1, y >> 1, seed + 2) - 0.5) * 0.4 + (y === rimFar ? 0.3 : y >= rimNear - 1 ? 0.26 : 0) - (k > 0.1 && k < 0.45 ? 0.16 : 0), x, y));
    }
    // the side, fluted
    const flute = modp(af * 5.4, 1);
    for (let y = rimNear + 1; y <= near; y++) {
      const z = near - y;
      let v = 0.66 - Math.abs(u + 0.25) ** 2 * 0.44 + (flute < 0.22 ? -0.22 : flute > 0.8 ? 0.1 : 0) + (z < 2 ? -0.26 : z === 3 ? 0.14 : 0) + (y === rimNear + 1 ? -0.14 : 0);
      if (hash2(x >> 1, y >> 1, seed + 5) > 0.94) v -= 0.2;
      prDot({ x, y }, z > 2 && z < 11 && hash2(x, y, seed + 8) > 0.45 + z * 0.05 ? PK(A.moss[y % 3 === 0 ? 1 : 0]) : tone(v, x, y));
    }
  }
  return sprKeep(st, true, null, A.rim);
}

// A heap of bones, r across (half of it), from its middle.
function bonesSprite(A, r, seed) {
  const st = {}, rng = seeded(seed + 3), ry = r * TILT, earth = ramp('#30242a', 0.4, 0.5), BONE = ['#6c5a50', '#a8967e', '#d8ccb4', '#f4ead4'].map(PK), ink = PK('#1c1218');
  prBegin(-r - 6, -ry - 26, r + 6, ry + 6);
  prPart();
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + seed, q = 0.5 + rng() * 0.14; prEll({ x: Math.cos(a) * r * q, y: Math.sin(a) * ry * q }, r * 0.4, ry * 0.42, earth); }
  prEll({ x: 0, y: -5 }, r * 0.78, ry * 0.8, earth); prEll({ x: 1, y: -10 }, r * 0.54, ry * 0.56, earth);
  const spot = k => { const a = rng() * TAU, q = Math.sqrt(rng()) * k; return { x: Math.cos(a) * q * r, y: Math.sin(a) * q * ry - 11 * (1 - q) - 1 }; };
  const list = [];
  for (let i = 0; i < r * 3.4; i++) list.push(spot(1));
  list.sort((a, b) => a.y - b.y);
  prPart();
  for (const p of list) {
    const a = rng() * Math.PI, l = 2.5 + rng() * 4, dx = Math.cos(a) * l, dy = Math.sin(a) * l * 0.6;
    prLine({ x: p.x - dx, y: p.y - dy + 1 }, { x: p.x + dx, y: p.y + dy + 1 }, ink);
    prLine({ x: p.x - dx, y: p.y - dy }, { x: p.x + dx, y: p.y + dy }, BONE[rng() < 0.3 ? 1 : 2]);
    for (const s of [-1, 1]) { prDot({ x: p.x + dx * s, y: p.y + dy * s }, BONE[3]); prDot({ x: p.x + dx * s, y: p.y + dy * s + 1 }, BONE[1]); }
  }
  // a rib cage standing out of the top, and skulls
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) for (let k = 0; k <= 7; k++) { const q = k / 7; prDot({ x: i * 4 - 6 + s * Math.sin(q * 2.6) * 5, y: -12 - Math.sin(q * Math.PI * 0.62) * 9 + i * 0.4 }, BONE[k > 5 ? 3 : s > 0 ? 1 : 2]); }
  for (const p of [spot(0.5), spot(0.75), { x: -r * 0.55, y: ry * 0.3 }, { x: r * 0.5, y: ry * 0.36 }]) {
    const x = Math.round(p.x), y = Math.round(p.y);
    ['.222233.', '22333332', '2kk33kk2', '2kk23kk2', '.222222.', '..2121..'].forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') prDot({ x: x + i - 4, y: y + j - 4 }, c === 'k' ? ink : BONE[+c]); }));
    for (let i = -3; i < 3; i++) prDot({ x: x + i, y: y + 2 }, ink);
  }
  return sprKeep(st, true, null, A.rim);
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

  nave: {
    // tall pointed windows between buttresses. Some still have their glass, and the moon is behind it
    wall(u, z, top) {
      const n = Math.floor((u + 35) / 70), m = modp(u + 35, 70) - 35, am = Math.abs(m);
      if (am > 25) { const e = am - 25; return z < 12 || z > top - 16 ? 0.6 + (z === 11 || z === top - 15 ? 0.3 : 0) - e * 0.02 : 0.46 + (m > 0 ? 0.2 - e * 0.03 : -0.1 + e * 0.03) + (hash2(u, z >> 2, 4) > 0.93 ? -0.2 : 0); }
      const w = 14, head = 46 + (1 - Math.pow(am / w, 1.6)) * 18, inside = am < w && z > 18 && z < head;
      if (inside) {
        if (z > head - 2.4 || am > w - 2 || z < 20) return 0.82;
        const lead = m === 0 || (z - 20) % 13 === 0 || Math.abs(am - (z % 13) * 0.55 - 2) < 0.6, broken = hash2(n, Math.floor(z / 13), 5) < 0.34;
        if (broken) return 0.03 + (hash2(u, z, 3) > 0.985 ? 0.7 : 0);
        return lead ? 0.06 : [GLASS[Math.floor(hash2(n * 3 + (m > 0 ? 1 : 0), Math.floor((z + am) / 13), 9) * GLASS.length)][hash2(u, z, 2) < 0.3 ? 1 : 0]];
      }
      // how high the water once stood
      const v = coursed(u, z, 41, 15, 34) * 0.92, weed = z < 24 + Math.sin(u * 0.3) * 3 + hash2(u >> 1, 3) * 6;
      return weed && hash2(u, z >> 1, 8) > 0.45 ? v * 0.55 : v;
    },
    // rings of slabs round a great bell-metal disc, each ring edged with it, like sound going out
    floor({ gx, gy, d, px, py, A }) {
      const an = Math.atan2(gy, gx), worn = hash2(px >> 2, py >> 1, 14) > 0.82, gold = k => [toneAt(A.goldR, wet(k, px, py) * 0.9 + (hash2(px >> 1, py, 6) - 0.5) * 0.2, px, py, 0.5)];
      for (const [r, w] of [[70, 3], [168, 2.6], [290, 2.6], [430, 3.4]]) if (Math.abs(d - r) < w) return worn ? 0.3 : gold(0.62);
      if (d < 70) {
        // a bell, seen from below: the lip, the dark, and the clapper
        return d > 56 ? gold(0.5 + Math.cos(an + 2) * 0.2) : d < 15 ? gold(0.4 + Math.cos(an + 2) * 0.25) : 0.05;
      }
      const ring = Math.floor((d - 70) / 49), n = 10 + ring * 5, fr = modp(d - 70, 49), fa = modp(an / TAU * n + (ring & 1) * 0.5, 1), seg = Math.floor(modp(an / TAU, 1) * n + (ring & 1) * 0.5) % n, aw = TAU * d / n;
      if (fr < 2.4 || fa * aw < 2.4) return 0.05;
      let v = 0.44 + (hash2(seg, ring, 7) - 0.5) * 0.3;
      if (fr < 5 || fa * aw < 5) v += 0.14; else if (fr > 45) v -= 0.12;
      return hash2(px, py, 5) > 0.97 ? v - 0.16 : v;
    },
    kinds: [['crack', 26], ['rubble', 22], ['moss', 16], ['bone', 10], ['skull', 4]],
    props(room, A) {
      const p = pitPoint(PIT_BACK, 24), out = [{ st: belfrySprite(A), x: p.x, y: p.y, z: 0 }];
      for (const [a, f] of [[-1.02, 1], [1.02, -1], [-1.42, 1], [1.42, -1]]) { const q = pitPoint(PIT_BACK + a, 12); out.push({ st: pewSprite(A, f, a > 1.2 || a < -1.2), x: q.x, y: q.y, z: 0 }); }
      return out;
    },
  },
};
ROUND_LOOK.measure = {
  // tall smooth panels between thin ribs, each ruled up one side like a measuring rod
  wall(u, z, top) {
    const m = modp(u, 64) - 32, am = Math.abs(m);
    if (am > 27) return z < 9 || z > top - 14 ? 0.7 + (z === 8 || z === top - 13 ? 0.2 : 0) : 0.56 + (m > 0 ? 0.16 : -0.12);
    if (am > 25) return 0.1;
    const mark = z % 20 === 10 ? 15 : z % 10 === 0 ? 10 : z % 5 === 0 ? 6 : 0;
    if (z > 8 && z < top - 16 && m < -21 + mark && m >= -23) return [packRGB(...hexRGB(mark === 15 ? '#a8dcf4' : '#5c86b4'))];
    if (z % 32 === 0) return 0.14;
    return 0.34 + (hash2(Math.floor((u + 32) / 64), Math.floor(z / 32), 5) - 0.5) * 0.14 + (z % 32 === 31 ? 0.12 : 0) + (hash2(u, z, 8) > 0.97 ? 0.1 : 0);
  },
  // a great dial: rings let in with pale metal, every degree marked round the outer one
  floor({ gx, gy, d, px, py, A }) {
    const an = Math.atan2(gy, gx), metal = k => [toneAt(A.goldR, k + (hash2(px >> 1, py, 6) - 0.5) * 0.2, px, py, 0.5)], deg = modp(an / TAU * 72, 1), near = Math.min(deg, 1 - deg) / 72 * TAU * d;
    for (const [r, w] of [[60, 2.4], [150, 2], [300, 2.4], [400, 2], [516, 3]]) if (Math.abs(d - r) < w) return metal(0.6);
    const n = Math.round(modp(an / TAU * 72, 72)), long = n % 18 === 0 ? 96 : n % 6 === 0 ? 34 : 18;
    if (d > 404 && d < 404 + long && near < (n % 6 === 0 ? 1.9 : 1.1)) return metal(n % 18 === 0 ? 0.85 : 0.5);
    // a hairline across, each way, and a star of eight in the middle
    if (d > 150 && d < 400 && (Math.abs(gx) < 1.3 || Math.abs(gy) < 1.8)) return metal(0.4);
    if (d < 150) {
      const k = modp(an / TAU * 8, 1) - 0.5, edge = 62 + (0.5 - Math.abs(k)) * 2 * 82;
      if (d > 62 && d < edge) return k > 0 ? 0.52 : 0.34;
      if (d < 60) return d < 14 ? metal(0.8) : 0.16 + (hash2(px, py, 5) > 0.97 ? 0.2 : 0);
    }
    const ring = Math.floor(d / 62), seg = 8 + ring * 4, fr = modp(d, 62), fa = modp(an / TAU * seg + (ring & 1) * 0.5, 1), id = Math.floor(modp(an / TAU, 1) * seg + (ring & 1) * 0.5) % seg, aw = TAU * Math.max(d, 1) / seg;
    if (fr < 2.2 || fa * aw < 2.2) return 0.1;
    let v = 0.42 + (hash2(id, ring, 7) - 0.5) * 0.16;
    if (fr < 4.6 || fa * aw < 4.6) v += 0.14; else if (fr > 58 || (1 - fa) * aw < 4) v -= 0.08;
    return hash2(px, py, 5) > 0.98 ? v - 0.12 : v;
  },
  kinds: [['crack', 9]],
};
ROUND_LOOK.larder = {
  // rock, with burrows high and low in it, and webs across every one
  wall(u, z, top, s1) {
    const n = Math.floor(u / 62), m = modp(u, 62) - 31, hi = n & 1, hw = 13 + hash2(n, 3) * 6, hz = hi ? 50 + hash2(n, 4) * 5 : 17 + hash2(n, 4) * 8;
    const h = Math.hypot(m / hw, (z - hz) / (hw * 1.05)) + (hash2(m >> 2, z >> 2, n) - 0.5) * 0.1, web = webAt(m, z - hz, hw * 1.7, n + 40, 12, 5);
    if (web && (h < 1 || hash2(u >> 2, z >> 2, 6) < 0.8)) return [SILK_INK[h < 1 ? web : web - 1]];
    if (h < 1) return h > 0.86 ? 0.12 : 0.01;
    return strata(u, z, 41) * (h < 1.16 ? 1.5 : 1);
  },
  // plates of rock, with one worn smooth in the middle where she hangs, and grooves her feet have cut round it
  floor({ gx, gy, d, sx, sy, px, py }) {
    const an = Math.atan2(gy, gx), f = rockFloor(Math.floor(sx * ART_S) + 2000, Math.floor(sy * ART_S) + 2000, 23, 54, 33);
    let v = f.v;
    const groove = modp(d + Math.sin(an * 5) * 7 + Math.sin(an * 11 + 2) * 3, 112);
    if (d > 130 && d < 500 && hash2(Math.floor(an * 24), Math.floor(d / 112), 3) < 0.72) { if (groove < 4) v = 0.08; else if (groove < 7) v += 0.14; }
    if (d < 96 + Math.sin(an * 7) * 7) v = 0.3 + Math.sin(d * 0.16 + Math.sin(an * 3) * 1.4) * 0.07 + (gy < 0 ? -0.04 : 0.05);
    return v;
  },
  kinds: [['crack', 26], ['rubble', 22], ['bone', 34], ['skull', 12], ['husk', 16]],
  props(room, A) {
    const p = pitPoint(PIT_BACK, 30), out = [{ st: hoardSprite(A), x: p.x, y: p.y, z: 0 }];
    for (const [a, k] of [[-0.42, 0], [0.46, 1], [-0.98, 2], [1.02, 3], [-1.5, 1], [1.52, 0], [-1.94, 2], [2.02, 3]]) { const q = pitPoint(PIT_BACK + a, 16); out.push({ st: cocoonSprite(A, k), x: q.x, y: q.y, z: 0 }); }
    return out;
  },
};
ROUND_LOOK.watch = {
  // shelves for the dead, four high, between heavy piers. Over each pier is a helmet
  wall(u, z, top) {
    const n = Math.floor((u + 36) / 72), m = modp(u + 36, 72) - 36, am = Math.abs(m);
    if (am > 27) {
      const e = am - 27;
      if (z < 11 || z > top - 18) return 0.6 + (z === 10 || z === top - 17 ? 0.3 : 0) - e * 0.02;
      const hm = m > 0 ? m - 36 : m + 36, hz = z - 56, helm = Math.hypot(hm / 5.6, (hz - (hz > 0 ? 0 : 0)) / (hz > 0 ? 6.5 : 8));
      if (helm < 1) return hz < 0 && hz > -3 && Math.abs(hm) < 4 ? 0.02 : Math.abs(hm) < 0.8 ? 0.95 : 0.74 - hm * 0.05;
      return 0.44 + (m > 0 ? 0.2 - e * 0.03 : -0.08 + e * 0.02) + (hash2(u, z >> 2, 4) > 0.93 ? -0.2 : 0) + (z % 26 === 0 ? -0.26 : 0);
    }
    const row = Math.floor((z - 3) / 18), fz = z - 3 - row * 18;
    if (z < 3 || row > 3) return coursed(u, z, 41, 12, 24) * 0.85;
    if (am > 24) return am > 26 ? 0.14 : m < 0 ? 0.3 : 0.62;
    if (fz < 4) return fz === 3 ? 0.84 : fz === 0 ? 0.12 : 0.5;
    const body = laidOut(m, fz - 4, 24, n * 5 + row + 11);
    return body >= 0 ? body * 0.82 : fz > 15 ? 0.03 : 0.06 + (am > 21 ? 0.08 : 0);
  },
  // long slabs laid in a ring, and cut into them, row on row, a short mark for everyone who was ever
  // carried here. The rows stop part of the way round the last one
  floor({ gx, gy, d, px, py, A }) {
    const an = modp(Math.atan2(gy, gx) - PIT_BACK, TAU), worn = hash2(px >> 2, py >> 1, 14) > 0.86, brass = k => [toneAt(A.goldR, k + (hash2(px >> 1, py, 6) - 0.5) * 0.24, px, py, 0.5)];
    // the middle: a lamp, held up in a hand
    if (d < 92) {
      if (d > 85) return worn ? 0.3 : brass(0.6);
      if (d > 78) return 0.1;
      const x = gx, y = -gy * 0.9, A1 = Math.abs(x);
      if (y > 2 && y < 50 && A1 < 20 - Math.abs(y - 26) * 0.3) return A1 > 15 - Math.abs(y - 26) * 0.3 || y < 7 || y > 45 ? brass(0.72) : Math.hypot(x / 6, (y - 24) / 13) < 1 ? brass(0.95) : 0.08;
      if (y >= 50 && Math.abs(Math.hypot(x, y - 54) - 9) < 2.4) return brass(0.6);
      if (y <= 2 && y > -16 && A1 < 17) return modp(x + 17, 8.5) < 2 ? 0.16 : 0.72;
      if (y <= -16 && y > -62 && A1 < 11 + (y < -40 ? 5 : 0)) return y > -42 && y < -38 ? 0.14 : 0.5 - x * 0.012;
      return 0.24 + (hash2(px, py, 5) > 0.97 ? 0.16 : 0);
    }
    const band = 70, ring = Math.floor((d - 92) / band), fr = d - 92 - ring * band, n = 8 + ring * 4, fa = modp(an / TAU * n + (ring & 1) * 0.5, 1), seg = Math.floor(an / TAU * n + (ring & 1) * 0.5) % n, aw = TAU * d / n;
    if (fr < 2.4 || fa * aw < 2.4) return 0.05;
    let v = 0.42 + (hash2(seg, ring, 7) - 0.5) * 0.16;
    if (fr < 5 || fa * aw < 5) v += 0.15; else if (fr > band - 4 || (1 - fa) * aw < 4) v -= 0.1;
    // the marks: tallied in fives, two rows on each ring of slabs
    const row = Math.floor((fr - 10) / 26), fz = fr - 10 - row * 26;
    if (fr > 10 && row < 2 && fz < 18 && fa * aw > 12 && (1 - fa) * aw > 12 && !(ring >= 5 && an > 4.1)) {
      const along = fa * aw - 12, g = modp(along, 62), k = Math.floor(g / 10), b = Math.abs(g - 5 - k * 10);
      if (!worn && ((k < 4 && b < 1.6 && fz > 2 + hash2(Math.floor(along / 10), seg, ring) * 4) || (g < 44 && Math.abs(fz - 3 - g * 0.3) < 1.5))) return 0.1;
    }
    return hash2(px, py, 5) > 0.975 ? v - 0.14 : v;
  },
  kinds: [['crack', 24], ['rubble', 14], ['moss', 10]],
  props(room, A) {
    const out = [];
    for (const [a, k] of [[-0.24, 0], [0.25, 1], [-0.95, 1], [0.96, 0]]) { const q = pitPoint(PIT_BACK + a, 14); out.push({ st: litterSprite(A, k), x: q.x, y: q.y, z: 0 }); }
    return out;
  },
};
// Litters stood up against the wall, their cloth worn through: two, or one that has lost a pole.
function litterSprite(A, k) {
  const st = {}, wood = ramp('#6a5038', 0.4, 0.7), dark = ramp('#42301f', 0.4, 0.6), cloth = A.cloth.map(PK);
  prBegin(-34, -96, 34, 6);
  const one = (x, lean, tall, broke) => {
    const at = (s, u) => ({ x: x + s * 10 + u * lean, y: -u });
    prPart();
    for (let u = 14; u < tall - 12; u++) for (let s = -10; s <= 10; s++) {
      if (hash2(s >> 1, u >> 2, k + 5) > 0.9 || (Math.hypot(s - 3, (u - tall * 0.45) * 0.6) < 4.5 + hash2(s, u, 4) * 2)) continue;
      const sag = modp(u + s * s * 0.05, 7);
      prDot({ x: Math.round(x + s + u * lean), y: -u }, cloth[sag < 1 ? 0 : s < -4 || sag > 5 ? 2 : 1]);
    }
    for (const s of [-1, 1]) { prPart(); prCap(at(s, 0), at(s, broke && s > 0 ? tall * 0.62 : tall), 1.7, broke && s > 0 ? 0.8 : 1.5, s < 0 ? wood : dark); }
    for (const u of [12, tall - 11]) { if (broke && u > 20) continue; prPart(); prCap(at(-1.1, u), at(1.1, u), 1.4, 1.4, wood); }
  };
  if (k) one(4, 0.07, 78, true); else { one(-10, -0.1, 84, false); one(9, 0.12, 76, false); }
  return sprKeep(st, true, null, A.rim);
}
const GLASS = [['#2c9c94', '#7ce8d4'], ['#1f6c8c', '#5cc0dc'], ['#8c3444', '#d8686c'], ['#b88430', '#f4d070'], ['#2c5c9c', '#7cacf0']].map(l => l.map(h => packRGB(...hexRGB(h))));

// The frame a great bell hung in. Its beam is gone (he is wearing it), and one leg has split.
function belfrySprite(A) {
  const st = {}, wood = ramp('#6a4c34', 0.35, 0.6), dark = ramp('#3e2c22', 0.35, 0.5), iron = ramp('#5c6870', 0.4, 0.8), stone = ramp('#4a6064', 0.3, 0.7);
  prBegin(-62, -118, 62, 8);
  for (const [w, y0, y1] of [[58, 5, -2], [50, -2, -9]]) { prPart(); prPoly([{ x: -w, y: y0 }, { x: w, y: y0 }, { x: w - 2, y: y1 }, { x: 2 - w, y: y1 }], stone, 0.9); }
  for (const s of [-1, 1]) {
    const tall = s > 0 ? -104 : -88;
    prPart(); prCap({ x: s * 46, y: -9 }, { x: s * 32, y: tall }, 4.6, 4, dark);
    prPart(); prCap({ x: s * 20, y: -9 }, { x: s * 30, y: tall }, 4.6, 4, wood);
    prPart(); prCap({ x: s * 40, y: -36 }, { x: s * 22, y: -36 }, 2.6, 2.6, dark);
    prPart(); prCap({ x: s * 36, y: -66 }, { x: s * 26, y: -66 }, 2.4, 2.4, dark);
    // the cradle the beam turned in
    prPart(); prPoly([{ x: s * 24, y: tall + 6 }, { x: s * 38, y: tall + 6 }, { x: s * 39, y: tall - 7 }, { x: s * 34, y: tall - 2 }, { x: s * 28, y: tall - 2 }, { x: s * 23, y: tall - 7 }], iron, 1);
    if (s < 0) for (const [x, y] of [[-34, -96], [-30, -99], [-27, -94]]) { prPart(); prCap({ x, y: -86 }, { x: x - 1, y }, 1.6, 0.7, wood); }
  }
  // a rope still hangs where it was pulled from
  prPart(); prCap({ x: 30, y: -100 }, { x: 8, y: -58 }, 0.9, 0.9, ramp('#b09a68', 0.3)); prCap({ x: 8, y: -58 }, { x: 5, y: -14 }, 0.9, 1.2, ramp('#b09a68', 0.3));
  return sprKeep(st, true, null, A.rim);
}

// A pew against the wall, its end to the room, tipped over or sunk at one side.
function pewSprite(A, f, sunk) {
  const st = {}, wood = ramp('#5e4432', 0.35, 0.6), dark = ramp('#37281f', 0.35, 0.5), dy = sunk ? 7 : 0;
  prBegin(-40, -46, 40, 8);
  const at = (x, y) => ({ x: x * f, y: y + dy * (x + 30) / 60 });
  prPart(); prPoly([at(-30, -20), at(26, -24), at(26, -40), at(-30, -36)], dark, 0.8);
  prPart(); prPoly([at(-32, -4), at(30, -8), at(26, -20), at(-30, -16)], wood, 0.9);
  for (const x of [-32, 26]) { prPart(); prPoly([at(x, 4), at(x + 6, 4), at(x + 6, -26), at(x + 4, -44), at(x - 1, -44), at(x, -24)], wood, 1); }
  for (let i = 0; i < 9; i++) prDot(at(-28 + i * 6, -37 + (i % 2)), PK(A.moss[1 + i % 2]));
  return sprKeep(st, true, null, A.rim);
}

// Silk wound round something: a shape filled in with bands, each with a shadow under it, and loose ends.
// edge(y): its half width there (y is negative upward). o: x, y (where its foot is), lean, dark
function wound(edge, tall, A, seed, { x: X = 0, y: Y = 0, lean = 0, dark = 0 } = {}) {
  const cols = [A.wall[1], A.wall[2], A.wall[3], A.cloth[0], A.cloth[1], A.cloth[2]].map(PK), way = hash2(seed, 5) > 0.5 ? 1 : -1;
  for (let y = -tall; y <= 0; y++) {
    const w = Math.round(edge(y) + (hash2(y >> 1, seed) - 0.5) * 1.6), ox = X + Math.round(-y * lean);
    for (let x = -w; x <= w; x++) {
      const u = w ? x / w : 0, b = modp(y + x * 0.34 * way + Math.sin(y * 0.4 + x * 0.2) * 1.6 + Math.sin(u * 2.4) * 2.5, 6), cross = modp(y - x * 0.5 * way + seed, 17) < 1;
      const k = (0.74 - u * 0.5 - u * u * 0.55) * 3.5 + (b < 1 ? -1.6 : b < 2 ? 0.9 : 0) + (cross ? 1 : 0) + (hash2(x, y, seed) > 0.86 ? -0.8 : 0) - dark + (y > -6 ? -0.8 : 0);
      prDot({ x: x + ox, y: y + Y }, cols[clamp(Math.round(k), 0, 5)]);
    }
  }
  for (let i = 0; i < 7; i++) { const y = Math.round(-tall + 3 + (tall - 7) * hash2(i, seed, 3)), s = i % 2 ? 1 : -1, x = X + s * edge(y) - y * lean; prLine({ x, y: y + Y }, { x: x + s * (2 + hash2(i, seed, 4) * 5), y: y + Y + 3 + hash2(i, seed, 6) * 5 }, cols[3]); }
}

// Someone she caught, wound up against the wall, with whatever was in their hands. Four of them.
function cocoonSprite(A, k) {
  const st = {}, steel = ramp('#6c7688', 0.4, 0.8), hilt = ramp('#6c4c34'), lean = [0.1, -0.16, 0.05, -0.08][k], tall = [62, 50, 66, 46][k], w = [12, 13, 11, 14][k];
  const at = (x, y) => ({ x: x - y * lean, y });
  prBegin(-40, -92, 40, 8);
  // hung from a fan of threads
  for (const x of [-15, -5, 6, 17]) { prPart(); prLine(at(x * 0.15, -tall + 2), { x, y: -tall - 22 + Math.abs(x) * 0.5 }, PK(A.cloth[0])); }
  if (k === 0 || k === 3) { prPart(); prCap(at(6, -tall * 0.5), at(26, -tall * 0.5 - 20), 1.4, 0.9, steel); prCap(at(2, -tall * 0.5 + 3), at(9, -tall * 0.5 - 3), 1.3, 1.3, hilt); }
  if (k === 1) { prPart(); prPoly([at(5, -tall * 0.66), at(15, -tall * 0.72), at(19, -tall * 0.52), at(12, -tall * 0.34), at(5, -tall * 0.42)], ramp('#5c2834', 0.4, 0.6), 1); }
  // head, shoulders, and the feet drawn together
  prPart();
  const head = tall * 0.8, top = tall * 0.66, arc = v => Math.sqrt(Math.max(0, 1 - v * v));
  const edge = y => { const h = -y, a = h > head - 4 ? arc((h - head - 1) / (tall - head)) * w * 0.52 : 0, b = h < head + 4 ? w * (0.4 + 0.6 * smooth(clamp(h / (tall * 0.5), 0, 1))) * (h > top ? arc((h - top) / (head + 5 - top)) : 1) : 0; return Math.max(a, b); };
  wound(edge, tall, A, k * 7 + 3, { lean, dark: -0.55 });
  // one of them nearly got a hand out
  if (k === 2) for (const [x, y] of [[0, 0], [2, -5], [5, -6], [8, -4]]) { prPart(); prCap(at(w * 0.7, -tall * 0.55), at(w * 0.7 + 4 + x * 0.6, -tall * 0.55 - 5 + y * 0.6), 1.2, 0.7, ramp('#a8947c', 0.4)); }
  return sprKeep(st, true, null, A.rim);
}

// Everything they were carrying, in one heap under the wall, sinking into old silk.
function hoardSprite(A) {
  const st = {}, steel = ramp('#7c889c', 0.45, 0.9), gold = ramp('#a87c44', 0.4, 0.8), wood = ramp('#5c4030'), bone = ramp('#a8987f', 0.4);
  prBegin(-84, -96, 84, 10);
  for (const [x0, y0, x1, y1] of [[-78, -86, -22, -20], [-44, -92, 2, -30], [78, -84, 28, -20], [46, -92, 10, -30], [-78, -50, -52, -8], [78, -46, 56, -8]]) { prPart(); prLine({ x: x0, y: y0 }, { x: x1, y: y1 }, PK(A.cloth[0])); }
  for (const [x, y, a, l, g] of [[-36, -18, -2.2, 36, 0], [-17, -28, -1.85, 46, 1], [4, -32, -1.5, 54, 0], [24, -25, -1.12, 42, 1], [44, -15, -0.8, 32, 0], [-52, -10, -2.5, 26, 1], [14, -29, -1.3, 36, 0]]) {
    // each stands point down, so it is the hilts that show
    const p = d => ({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d }), q = a + Math.PI / 2, gx = Math.cos(q) * 5, gy = Math.sin(q) * 5, e = p(l - 11);
    prPart(); prCap(p(-14), e, 1.4, 1.4, steel);
    prPart(); prCap({ x: e.x - gx, y: e.y - gy }, { x: e.x + gx, y: e.y + gy }, 1.1, 1.1, g ? gold : steel); prCap(e, p(l - 3), 1.2, 1.2, wood); prEll(p(l - 1), 1.7, 1.7, g ? gold : steel);
  }
  // bundles, one on another, the lowest in front
  const lump = (x, y, w, h, n, dark) => { prPart(); wound(v => Math.sqrt(Math.max(0, 1 - ((v + h) / h) ** 2)) * w, h * 2, A, n, { x, y, dark: dark - 0.8 }); };
  lump(0, -14, 15, 11, 1, 1.7); lump(-18, -9, 14, 10, 2, 1.5); lump(19, -9, 15, 10, 3, 1.5);
  lump(-40, -3, 17, 9, 4, 1.2); lump(41, -3, 18, 9, 5, 1.2);
  prPart(); prEll({ x: -27, y: -18 }, 9, 10, ramp('#54222e', 0.4, 0.6)); prEll({ x: -27, y: -18 }, 2.8, 3, gold);
  lump(-4, 0, 19, 10, 6, 0.9); lump(-61, 2, 13, 6, 7, 0.7); lump(62, 2, 14, 6, 8, 0.7); lump(24, 3, 14, 7, 9, 0.6); lump(-28, 3, 13, 6, 11, 0.6);
  for (const [x, y] of [[-46, -2], [8, 4], [47, 1]]) { prPart(); prEll({ x, y: y - 4 }, 4.2, 4, bone); prPoly([{ x: x - 2.6, y: y - 1 }, { x: x + 2.6, y: y - 1 }, { x: x + 2, y: y + 1.4 }, { x: x - 2, y: y + 1.4 }], bone, 0.6); for (const s of [-1, 1]) for (const q of [-4, -3]) prDot({ x: x + s * 2, y: y + q }, PK('#140c18')); }
  return sprKeep(st, true, null, A.rim);
}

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
        const wv = look.wall(u, z, top, s1);
        if (Array.isArray(wv)) { K.px[py * K.w + px] = wv[0]; continue; }
        let v = wv * (0.62 + 0.38 * s1);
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
        if (A.wet) v = wet(v, px, py);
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
  if (room.floor) return FloorArt.set(room);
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
    : room.arena.torches.map(t => ({ x: t.x, y: t.y, z: t.z, lit: 1, r: t.r, col: t.col, flame: t.flame }));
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
  if (room.floor) { FloorArt.draw(g, room); return; }
  const { K } = roomArt(room), M = g.getTransform();
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = false;
  g.drawImage(K.c, M.e + K.ox * APX, M.f + K.oy * APX, K.w * APX, K.h * APX);
  g.restore();
  if (typeof EsField !== 'undefined' && room === EsField.now) EsField.draw(g);
  if (room.pit) for (const c of room.cages) c.draw(g);
  else {
    // eyes a long way down the pits
    (room.blocks || NO_BLOCKS).forEach((b, n) => {
      if (b.k !== 'pit' || b.h < 240 || room.art.empty) return;
      for (let i = 0; i < 3; i++) {
        const ph = G.time * 0.3 + n * 1.7 + i * 2.3;
        if (Math.sin(ph) > 0.3 && Math.sin(G.time * 1.3 + i * 3 + n) > -0.92) (room.cellEyes = room.cellEyes || []).push({ x: b.x + b.w * (0.22 + 0.28 * i) + Math.sin(ph * 2) * 8, y: b.y, z: -100 - (b.h * TILT - 110) * (0.25 + 0.5 * hash2(i, n)) });
      }
    });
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
  const v = room.floor && FloorArt.view(200);
  for (const t of list) {
    if (t.lit <= 0.02 || (v && !FloorArt.near(t.x, t.y, v))) continue;
    const f = flicker(G.time, t.x + t.y) * t.lit, sx = scrX(t.x, t.y), sy = scrY(t.x, t.y, t.z), fl = t.flame || A.flame;
    glow(g, sx, sy - 8, 110 * f, fl[0], 0.16);
    glow(g, sx, sy - 8, 34 * f, fl[1], 0.34);
  }
  g.restore();
  if (room.cellEyes) {
    drawEyeDots(g, room.cellEyes.flatMap(e => [-4, 4].map(o => [scrX(e.x, 0) + o, scrY(0, e.y === undefined ? -KB.ledgeD : e.y, e.z)])), 7, '#ff5a2a', '#ffd890');
    room.cellEyes.length = 0;
  }
  const src = room.pit ? room.torches : room.arena.torches;
  list.forEach((t, i) => { if (!src[i].stand && (!v || FloorArt.near(t.x, t.y, v))) pixFlame(g, t.x, t.y, t.z, t.lit, t.flame || A.flame, i * 3.7, t.z < 60); });
}

// Where each shaft of light from above lands on the floor
function shaftList(room) {
  if (room.floor) return FloorArt.shafts(room);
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
  if (room.floor) return;   // (no mist round the edges of a whole floor)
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
  const T = G.time, A = room.art, pit = !!room.pit, list = [];
  // (on a dungeon floor, the dust drifts round wherever the camera is)
  const X0 = room.floor ? Cam.x - 800 : 0, Y0 = room.floor ? Cam.y / TILT - 800 : 0, W = room.floor ? 1600 : room.W, H = room.floor ? 1600 : room.H;
  for (let i = 0; i < 60; i++) {
    const rise = 9 + (i % 7) * 4, span = 210, u = (i * 53.7 + T * rise) % span, life = Math.sin(Math.PI * u / span);
    const x = X0 + modp(i * 197.3 - X0, W) + Math.sin(T * 0.7 + i) * 20, y = Y0 + modp(i * 311.7 - Y0, H), ember = pit ? i % 2 === 0 : i % 5 === 0;
    list.push([Math.round(scrX(x, y) * ART_S), Math.round(scrY(x, y, u) * ART_S), ember ? A.flame[1] : A.shaft, life * (ember ? 0.95 : 0.55), i % 3 === 2]);
  }
  drawMotePixels(g, list);
}

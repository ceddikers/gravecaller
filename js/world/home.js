'use strict';
// Home (docs/plan/09, Part D): the hunters' gatehouse, built round the first gate that ever opened. He walks in it.
// The room is the sketch the user approved (2026-12-04), painted by the same means as the gates (coursed stone,
// flagstones, the rasteriser's props) and lit by the same light map. The people in it are js/pixel/people.js.
//
// Places, from the back wall to the front:
//   the main gate (back wall, middle): the gate picker (ui/gates.js)
//   the Low Gate (beside it, small and violet): the shadows he has (Dispatch comes in a later build)
//   the smithy (back left, cut into the wall, its forge built into its back wall): Dagny, and the Forge tab
//   the bunk (an arched alcove beside it): Quill's box bed, map and pack
//   the seat (a dark alcove on the right): the Throne tab. Its bowls stay cold until his first Ashfang kill
//   the registry (front right, a timber room): Pell, the desk and the Mastery tab. The lost parties' lanterns hang on its
//     back wall, dark
//   the lodge (left, a timber room open to the yard) and the yard (front left, a sunken ring): Brannoch. The ring, its
//     training post and the slate beside it are world/yard.js
// Each person has a room of their own (the user's ask, 2026-12-04, "an actual in depth room"): Dagny's smithy and Quill's
// bunk are cut into the back wall; Pell's registry and Brannoch's lodge are timber rooms built in the hall (HOME_RECESS,
// HOME_ROOMS below).
// Quill comes and goes. The System window opens anywhere (the status key), so walking is never needed except to go
// through the gate.
//
// The sketch was drawn in art pixels with the back wall meeting the floor at row FOOT; the room keeps that: an art
// pixel (x, y) of the sketch is the world point (x / ART_S, (y - FOOT) / (ART_S * TILT)) on the floor, or height
// (FOOT - y) / ART_S up the back wall. So the room is 2,286 by 1,450.

const HOME_FOOT = 128;
const HOME_COL = {
  floor: ['#211c22', '#383036', '#52474a', '#6e6260', '#8e8076', '#b2a290'],
  wall: ['#1a1620', '#2e2834', '#463e4a', '#605660', '#7e7276', '#a2948e'],
  sand: ['#2a2220', '#433630', '#5e4c40', '#7c6650', '#9c8264'],
  wood: ['#1a1210', '#33231a', '#523a28', '#73543a', '#987452'],
  cloth: ['#1c2440', '#2c3a64', '#40568c'], gold: '#d8b060',
};
ROOM_ART.home = {
  floor: HOME_COL.floor, wall: HOME_COL.wall,
  amb: [0.42, 0.41, 0.56], light: [255, 180, 110], rim: '#ffb468', empty: true,
  flame: ['#ff6a1e', '#ffb03c', '#fff2b8'], shaft: '#c4d4f4', mist: '#5a78b0',
  moss: ['#34502e', '#567a3c', '#8cac54'], cloth: ['#4a1626', '#7c2436', '#b03c48'],
};
const HOME_THRONE_FLAME = ['#5a2cff', '#9a7cff', '#efe6ff'];

// where things are, in the sketch's art pixels (converted below)
const HOME_SK = {
  W: 1200, H: 600,
  pillars: [330, 470, 730, 930, 1170],
  gate: { x: 600, w: 58, spring: 64, top: 50 }, low: { x: 806, w: 20, spring: 30, top: 16 }, nook: { x: 1080, w: 52, h: 104 },
  yard: { x: 276, y: 468, rx: 176, ry: 78 }, ring: { y: 214, r: 70 },
};
// Each person has a room of their own (the user's ask, 2026-12-04: "an actual in depth room", not things set down on the floor).
// Two are cut into the back wall: an opening x0..x1 as tall as `open`, a floor d rows deep, and a back wall narrower by `inset`
// on each side, so the side walls show, slanting in, as a stage set's do. The other two are built inside the hall from timber:
// a back wall and two slanting side walls (props, so people sort in front of and behind them), the front left open.
const HOME_RECESS = [
  { id: 'smithy', x0: 22, x1: 318, d: 50, open: 96, inset: 34 },
  { id: 'bunk', x0: 349, x1: 451, d: 38, open: 88, inset: 16, arch: 22 },
];
// Where the lost parties' lanterns hang along the registry's top plate, as a share of its half width: one for each of
// the nine gates' parties (world/lost.js, which loads after this file, so the count is written here: raise it with a new party)
const LANTERN_AT = [...Array(9)].map((_, i) => -0.84 + i * 0.21);
const HOME_ROOMS = [
  { id: 'registry', yb: 404, yf: 520, bx0: 904, bx1: 1152, fx0: 858, fx1: 1198, H: 88, floor: 'planks' },
  { id: 'lodge', yb: 302, yf: 384, bx0: 42, bx1: 188, fx0: 6, fx1: 224, H: 78, floor: 'earth' },
];
const hx = ax => ax / ART_S, hy = ay => (ay - HOME_FOOT) / (ART_S * TILT), hz = ay => (HOME_FOOT - ay) / ART_S;

const HOME = {
  W: Math.round(hx(HOME_SK.W)), H: Math.round(hy(HOME_SK.H)),
  door: { x: hx(600), y: 64 },                       // where he walks out of the gate
  portal: { x: hx(600), y: 4, z: hz(72) },
  // what he can walk up to and use: where, how near, its name, and what it does (see Hub.use)
  places: [
    { id: 'gate', x: hx(600), y: 70, reach: 160, name: 'THE GATE', act: 'gates' },
    { id: 'low', x: hx(806), y: 62, reach: 110, name: 'THE LOW GATE', act: 'low' },
    { id: 'forge', x: hx(150), y: hy(HOME_FOOT - 30), reach: 120, name: 'THE FORGE', act: 'forge' },
    { id: 'seat', x: hx(1080), y: 78, reach: 140, name: 'THE SEAT', act: 'throne' },
    { id: 'desk', x: hx(930), y: hy(470) + 50, reach: 100, name: 'THE DESK', act: 'feats' },
    { id: 'slate', x: hx(492), y: hy(446) + 34, reach: 95, name: 'THE SLATE', act: 'slate' },
    { id: 'chest', x: hx(884), y: hy(HOME_FOOT + 8) + 40, reach: 95, name: 'YOUR CHEST', act: 'chest' },
  ],
  // who stands where, and the way they face when nobody is near (2 is toward the viewer, 3 down and to the left)
  people: [
    { id: 'dagny', x: hx(232), y: hy(HOME_FOOT - 14), rest: 2 },
    { id: 'pell', x: hx(1000), y: hy(462), rest: 2 },
    { id: 'brannoch', x: hx(170), y: hy(372), rest: 2 },
    { id: 'quill', x: hx(414), y: hy(HOME_FOOT - 12), rest: 2, sometimes: 0.7 },
  ],
};

// ---------------------------------------------------------------- the room, before light
// boards running across: v for a floor board at art (x, y)
function homePlanks(x, y, seed, len = 38) {
  const row = Math.floor(y / 5), off = hash2(row, 1, seed) * len, bx = Math.floor((x + off) / len), fy = y - row * 5, fx = Math.floor(x + off) - bx * len;
  let v = 0.5 + (hash2(bx, row, seed) - 0.5) * 0.2 + (hash2(x >> 2, y, seed + 1) - 0.5) * 0.07;
  if (fy === 0) v = 0.16; else if (fy === 1) v += 0.1;
  if (fx === 0) v = 0.2;
  if (fx === 3 && fy === 2) v = 0.12;                                                                 // a nail
  return v;
}
// inside one of the rooms cut into the back wall, seen through its opening: k rows up from the hall's floor line
function homeRecessPixel(Rc, x, k, y, R, fade) {
  const { x0, x1, d, inset } = Rc, t = Math.min(1, k / d), lx = x0 + inset * t, rx = x1 - inset * t;
  let part, h = 0, dep = 0, side = 0;
  if (k < d && x >= lx && x <= rx) { part = 'floor'; dep = k; }
  else if (k >= d && x >= x0 + inset && x <= x1 - inset) { part = 'back'; h = k - d; dep = d; }
  else { side = x < (x0 + x1) / 2 ? -1 : 1; const uw = side < 0 ? (x - x0) / inset : (x1 - x) / inset; dep = uw * d; h = k - dep; part = 'side'; }
  const deep = dep / d, ao = 1 - deep * 0.32;                                                          // darker toward the back
  const nearSide = Math.min(x - lx, rx - x);
  let v, ramp = R.WR, dith = 0.55;
  if (Rc.id === 'smithy') {
    if (part === 'floor') {
      v = flagstone(x + 31, y + 17, 23).v * (0.62 + 0.2 * (1 - deep)) * ao * (nearSide < 6 ? 0.7 : 1);
      if (Math.hypot(x - 150, (dep - d) * 2) < 40 && hash2(x, y, 77) > 0.975) return hash2(x, y, 78) > 0.5 ? packRGB(255, 150, 60) : packRGB(150, 50, 24);
      ramp = R.FR;
    } else if (part === 'back') {
      // the forge, built into the back wall: a hearth of dressed stone, its mouth, the coals, a hood and the flue above
      const fx = x - 150, ax = Math.abs(fx);
      v = coursed(x + 400, h + 60, 7, 13, 30) * 0.7;
      if (h > 30) v *= 0.75 - Math.min(0.3, (h - 30) * 0.02);                                            // soot up the wall
      if (ax < 34 && h < 24) { v = coursed(x + 91, h, 6, 10, 18) * 0.5 + 0.38 + (ax > 31 ? -0.25 : 0) + (h > 21 ? 0.2 : 0); }
      const mouth = 15 - (fx * fx) / 40;
      if (ax < 22 && h < mouth) {
        if (h < 4) { const q = hash2(x, h, 79); return q > 0.66 ? packRGB(255, 214, 120) : q > 0.3 ? packRGB(232, 110, 40) : packRGB(130, 40, 20); }
        return h < 6 && hash2(x, h, 80) > 0.6 ? packRGB(170, 60, 24) : packRGB(18, 10, 12);
      }
      if (ax < 22 && h < mouth + 2) v = 0.85;                                                              // the arch stones
      if (h >= 24 && h < 30 && ax < 40 - (h - 24)) v = 0.72 - (h - 24) * 0.06 + (h === 24 ? 0.18 : 0);     // the hood's lip
      if (h >= 30 && ax < 18) v = coursed(x + 33, h, 5, 9, 14) * 0.45 + (ax > 15 ? -0.12 : 0.05);       // the flue
    } else {
      v = coursed(x + (side < 0 ? 200 : 600), h + Math.round(dep * 0.5), 7, 13, 30) * (side < 0 ? 0.6 : 0.82);
      if (h > 34) v *= 0.8;
      // racks on the side walls: a bar with rings and chain on the left, rods of stock on the right
      if (side < 0 && h > 26 && h < 29) v = 0.86;
      if (side < 0 && h > 10 && h < 26 && Math.round(dep) % 9 === 4) v = (h % 3) ? 0.2 : 0.55;
      if (side > 0 && h > 12 && h < 40 && Math.round(dep) % 6 === 2) v = 0.25 + (h % 4 === 0 ? 0.4 : 0);
    }
  } else {
    // Quill's bunk: boards underfoot, the walls panelled low and limewashed above
    if (part === 'floor') { v = homePlanks(x, y, 61, 30) * ao * (nearSide < 4 ? 0.7 : 1); ramp = R.KR; }
    else {
      const w = part === 'back' ? x : Math.round(dep * 2);
      if (h < 16) { v = homePlanks(h * 7 + 3, w, 62, 9) * (part === 'side' ? (side < 0 ? 0.7 : 0.9) : 1) * ao; ramp = R.KR; if (h === 15) v = 0.75; }
      else { v = (0.62 + (hash2(x >> 1, h >> 1, 63) - 0.5) * 0.1) * (part === 'side' ? (side < 0 ? 0.62 : 0.85) : 0.8) * ao; ramp = R.LR; dith = 0.3; }
    }
    // a curtain pulled back to the left of the opening
    if (x < x0 + 11 && k > 8) { const fold = Math.sin((x - x0) * 1.3 + k * 0.05); return toneAt(R.CR, clamp((0.5 + fold * 0.22 - (k < 14 ? 0.1 : 0)) * fade, 0, 1), x, y, 0.3); }
  }
  return toneAt(ramp, clamp(v * fade, 0, 1), x, y, dith);
}
// the top of a back-wall opening at x (an arch for the bunk, flat for the smithy)
function homeRecessTop(Rc, x) {
  if (!Rc.arch) return Rc.open;
  const e = (x - (Rc.x0 + Rc.x1) / 2) / ((Rc.x1 - Rc.x0) / 2);
  return Rc.open - Rc.arch + Math.sqrt(Math.max(0, 1 - e * e)) * Rc.arch;
}
// the floor of a timber room: is (x, y) on it, and how far in
function homeRoomAt(Rm, x, y) {
  if (y < Rm.yb || y > Rm.yf) return null;
  const t = (y - Rm.yb) / (Rm.yf - Rm.yb), lx = Rm.bx0 + (Rm.fx0 - Rm.bx0) * t, rx = Rm.bx1 + (Rm.fx1 - Rm.bx1) * t;
  return x >= lx && x <= rx ? { t, side: Math.min(x - lx, rx - x), back: y - Rm.yb } : null;
}

function homePixel(x, y, R) {
  const { FR, WR, SR } = R, S = HOME_SK, z = HOME_FOOT - 1 - y;
  // past the sketch's edges the room falls away into the dark
  const out = Math.max(0, -x, x - S.W) / 50 + Math.max(0, y - S.H) / 34, fade = clamp(1 - out, 0.08, 1);
  if (z >= 0) {
    // the rooms cut into the wall: what shows through the opening, its jambs, and the lintel over it
    for (const Rc of HOME_RECESS) {
      if (x < Rc.x0 - 8 || x > Rc.x1 + 8) continue;
      const top = homeRecessTop(Rc, x), inX = x > Rc.x0 && x < Rc.x1;
      if (inX && z < top) return homeRecessPixel(Rc, x, z, y, R, fade);
      if (Rc.arch) { if (z < top + 7 && (inX || z < Rc.open - Rc.arch + 2)) return toneAt(WR, clamp(((z + x) % 8 === 0 ? 0.25 : 0.84) * fade, 0, 1), x, y, 0.3); }
      else if (z >= top && z < top + 8) {                                                                  // a timber lintel with iron straps
        const strap = (x - Rc.x0) % 46 < 4;
        return toneAt(strap ? WR : R.KR, clamp((strap ? 0.3 + (z === top + 7 ? 0.3 : 0) : z === top + 7 ? 0.85 : z === top ? 0.18 : 0.55 + (hash2(x >> 2, z, 64) - 0.5) * 0.15) * fade, 0, 1), x, y, 0.3);
      } else if (!inX && z < top) return toneAt(WR, clamp((0.8 - (z % 12 === 0 ? 0.45 : 0)) * fade, 0, 1), x, y, 0.3);   // dressed jambs
    }
    let v = coursed(x + 400, z, 7, 13, 30);
    if (z > 104 && z < 112) v = 0.18 + (z === 111 ? 0.5 : 0) + (hash2(x >> 3, 2) - 0.5) * 0.1;           // the beam
    if (z >= 112) v = 0.06 + hash2(x >> 2, z >> 2, 3) * 0.05;                                            // the dark above it
    const pc = S.pillars.find(p => Math.abs(x - p) < 13);
    if (pc !== undefined && z < 104) v = coursed(x + 700, z, 9, 15, 34) * 0.9 + (Math.abs(x - pc) > 10 ? -0.2 : 0.12);
    if (z < 10) v *= 0.6 + z * 0.04;
    let col = toneAt(WR, clamp(v * fade, 0, 1), x, y);
    const arch = (o, d) => { const e = d / o.w, top = o.spring + Math.sqrt(Math.max(0, 1 - e * e)) * o.top; return { inside: d < o.w && z < top, rim: d < o.w + 7 && z < top + 7 && !(d < o.w && z < top) }; };
    const A = arch(S.gate, Math.abs(x - S.gate.x));                                                    // the main gate: black inside
    if (A.inside) col = toneAt(WR, 0.02, x, y);
    else if (A.rim) col = toneAt(WR, (z + x) % 9 === 0 ? 0.2 : 0.86, x, y, 0.3);
    const L = arch(S.low, Math.abs(x - S.low.x));                                                      // the Low Gate: violet inside
    if (L.inside) col = packRGB(10 + (z % 7 === 0 ? 8 : 0), 6, 22);
    else if (L.rim) col = toneAt(WR, 0.45, x, y, 0.3);
    if (Math.abs(x - S.nook.x) < S.nook.w && z < S.nook.h) { const edge = S.nook.w - Math.abs(x - S.nook.x); col = toneAt(WR, edge < 5 ? 0.6 : 0.03 + (z / S.nook.h) * 0.04, x, y); }
    return col;
  }
  const sy = -z - 1, G0 = S.gate;
  const half = 82 + sy * 0.7;
  if (sy < 21 && Math.abs(x - G0.x) < half) {                                                         // the steps up to the gate
    const st = sy % 7;
    return toneAt(FR, (st === 0 ? 0.95 : st < 4 ? 0.62 : st === 4 ? 0.45 : 0.2) + (Math.abs(x - G0.x) > half - 3 ? -0.2 : 0), x, y, 0.4);
  }
  // the timber rooms' floors, a step up at their open fronts, and the dark where their walls stand
  for (const Rm of HOME_ROOMS) {
    const at = homeRoomAt(Rm, x, y);
    if (at) {
      const ao = (at.back < 10 ? 0.6 + at.back * 0.04 : 1) * (at.side < 5 ? 0.65 + at.side * 0.07 : 1);
      if (Rm.floor === 'planks') return toneAt(R.KR, clamp(homePlanks(x, y, 65) * ao * fade, 0, 1), x, y, 0.5);
      const straw = hash2(x, y >> 1, 66) > 0.9 ? 0.25 : 0;
      return toneAt(straw ? R.TR : SR, clamp((0.42 + (hash2(x >> 1, y >> 1, 67) - 0.5) * 0.2 + straw) * ao * fade, 0, 1), x, y, 0.5);
    }
    const lip = homeRoomAt(Rm, x, Rm.yf);
    if (lip && y > Rm.yf && y <= Rm.yf + 3) return toneAt(Rm.floor === 'planks' ? R.KR : SR, clamp((y === Rm.yf + 1 ? 0.85 : 0.22) * fade, 0, 1), x, y, 0.3);
  }
  const f = flagstone(x + 31, y + 17, 23);
  let v = f.v;
  if (Math.abs(x - G0.x) < 46 - sy * 0.02) v = v * 0.9 + 0.12;                                        // a worn way from the gate
  const ds = Math.hypot((x - 170) / 170, (y - HOME_FOOT) / 46);                                         // soot spilling out of the smithy
  if (ds < 1) v *= 0.7 + 0.3 * ds * ds;
  const rd = Math.hypot((x - G0.x) / S.ring.r, (y - S.ring.y) / S.ring.r / TILT);
  if (rd < 1 && rd > 0.86) v = 0.86 + ((x + y) % 5 === 0 ? -0.2 : 0);                                  // a ring of pale stone set in the floor
  else if (rd < 0.5 && rd > 0.42) v = 0.7;
  else if (rd < 1) v = v * 0.75;
  const open = HOME_RECESS.some(Rc => x > Rc.x0 + 2 && x < Rc.x1 - 2);
  if (sy < 8 && !open) v *= 0.55 + sy * 0.05;                                                           // dark where the wall stands
  let col = toneAt(FR, clamp(v * fade, 0, 1), x, y);
  const Y = S.yard, d = Math.hypot((x - Y.x) / Y.rx, (y - Y.y) / Y.ry);                                 // the yard: sand behind a kerb
  if (d < 1.1 && d >= 1) col = toneAt(FR, (y < Y.y ? 0.9 - (d - 1) * 3 : 0.55) * fade, x, y, 0.3);
  else if (d < 1) col = toneAt(SR, clamp((0.55 + (hash2(x >> 1, y >> 1, 41) - 0.5) * 0.25 - (y < Y.y && d > 0.86 ? 0.25 : 0) - (d > 0.95 ? 0.15 : 0)) * fade, 0, 1), x, y);
  if (Math.abs(x - S.nook.x) < S.nook.w + 6 && sy < 20) col = toneAt(FR, v * 0.4 * fade, x, y);        // the dark in front of the alcove
  return col;
}

function homeBanner(g, x0, top) {
  for (let i = 0; i < 19; i++) {
    const len = 52 + Math.round(Math.sin(i * 1.7) * 2 + (i > 5 && i < 13 ? 6 : 0));
    for (let j = 0; j < len; j++) {
      const fold = Math.sin(i * 0.9 + j * 0.05), r = Math.hypot(i - 9, (j - 22) * 0.85);
      g.fillStyle = i === 0 || i === 18 ? HOME_COL.cloth[0] : HOME_COL.cloth[fold > 0.45 ? 2 : fold < -0.4 ? 0 : 1];
      if (Math.abs(r - 6) < 0.8 || (Math.abs(i - 9) < 2.5 && Math.abs(j - 22) < 4 && (i + j) % 2)) g.fillStyle = HOME_COL.gold;   // a gate within a ring
      g.fillRect(x0 + i, top + j, 1, 1);
    }
  }
  g.fillStyle = '#8a6a3a'; g.fillRect(x0 - 2, top - 2, 23, 2); g.fillStyle = '#c89c58'; g.fillRect(x0 - 2, top - 2, 23, 1);
}

// Dagny's tools on the wall beside the chimney: a board of pegs with tongs, hammers, a file and a horseshoe
function homeToolBoard(g, x0, top) {
  const P = (c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x0 + x, top + y, w, h); };
  const W = HOME_COL.wood, I = ['#1e1e26', '#3a3c48', '#5e6272', '#8a8e9c'];
  P(W[0], 0, 0, 84, 6); P(W[2], 0, 1, 84, 4); P(W[3], 0, 1, 84, 1); P(W[1], 0, 5, 84, 1);
  for (let x = 6; x < 84; x += 13) { P(W[1], x, 2, 2, 2); P(W[4], x, 2, 1, 1); }
  // tongs
  for (const [x, o] of [[6, 0], [19, 1]]) { P(I[0], x - 2 + o, 6, 1, 22); P(I[2], x - 1 + o, 6, 1, 22); P(I[0], x + 2, 6, 1, 22); P(I[1], x + 3, 6, 1, 22); P(I[1], x - 2, 27, 6, 2); }
  // a sledge and a hand hammer
  P(W[1], 32, 6, 2, 20); P(W[3], 32, 6, 1, 20); P(I[0], 28, 25, 10, 5); P(I[2], 28, 25, 10, 2); P(I[3], 29, 25, 3, 1);
  P(W[1], 45, 6, 2, 14); P(W[3], 45, 6, 1, 14); P(I[0], 42, 19, 8, 4); P(I[2], 42, 19, 8, 1);
  // a file and a horseshoe
  P(I[0], 58, 6, 2, 16); P(I[2], 58, 6, 1, 16); P(W[2], 58, 4, 2, 3);
  for (let a = 0; a < 14; a++) { const t = Math.PI * (0.1 + a / 13 * 0.8), x = Math.round(72 + Math.cos(t) * 5), y = Math.round(12 + Math.sin(t) * 6); P(I[1], x, y, 1, 1); P(I[3], x, y - 1, 1, 1); }
}
// Quill's map of the gates, pinned to the wall, a few marked in red
function homeMap(g, x0, top) {
  const P = (c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x0 + x, top + y, w, h); };
  P('#3a2e20', 0, 0, 44, 28); P('#a8987a', 1, 1, 42, 26); P('#c4b494', 2, 2, 40, 24);
  P('#b0a080', 0 + 42, 0, 2, 3); P('#8a7a5e', 1, 25, 3, 2);                                // a curled corner, a torn one
  for (const [x, y, w] of [[5, 6, 14], [16, 11, 10], [8, 17, 18], [26, 7, 12], [30, 16, 8]]) P('#7a6a50', x, y, w, 1);   // roads
  for (const [x, y] of [[6, 5], [19, 10], [27, 6], [36, 15], [12, 18]]) { P('#5a4a38', x, y, 2, 2); }
  for (const [x, y] of [[19, 10], [36, 15]]) { P('#a0282c', x - 1, y - 1, 4, 4); P('#d84a40', x, y, 2, 2); }            // gates he means to try
  for (const [x, y] of [[2, 2], [40, 2], [2, 24], [40, 24]]) { P('#5a5a66', x, y, 2, 2); P('#a0a0b0', x, y, 1, 1); }       // pins
}

function bakeHome(room) {
  const A = room.art, K = bakeCanvas(-240, -270, room.W + 240, room.H * TILT + 90);
  const R = { FR: packRamp(HOME_COL.floor), WR: packRamp(HOME_COL.wall), SR: packRamp(HOME_COL.sand), TR: packRamp(['#2a2214', '#4a3c22', '#6e5a32', '#927a46', '#b49c5c']), KR: packRamp(['#1a120c', '#30221a', '#4a3424', '#684a32', '#8a6646', '#a8825a']), LR: packRamp(['#2a2626', '#4a4440', '#6e665c', '#928878', '#b0a690']), CR: packRamp(['#200c14', '#3e1622', '#5e2232', '#7e3242']) };
  for (let py = 0; py < K.h; py++) for (let px = 0; px < K.w; px++) K.px[py * K.w + px] = homePixel(px + K.ox, HOME_FOOT + py + K.oy, R);
  K.g.putImageData(K.img, 0, 0);
  const g = K.g;
  g.save(); g.translate(-K.ox, -HOME_FOOT - K.oy);
  homeBanner(g, 1000, 22);
  // on the rooms' back walls (art y = FOOT - 1 - (d + height))
  homeToolBoard(g, 196, HOME_FOOT - 1 - 50 - 40); homeMap(g, 378, HOME_FOOT - 1 - 38 - 46);
  g.restore();
  // cracks, moss and tufts, as the gates have, away from the yard and the worn way
  const rng = seeded(11), Y = HOME_SK.yard;
  const pick = () => {
    for (let t = 0; t < 30; t++) {
      const x = rng() * room.W, y = 60 + rng() * (room.H - 100), ax = x * ART_S, ay = HOME_FOOT + y * ART_S * TILT;
      if (Math.hypot((ax - Y.x) / Y.rx, (ay - Y.y) / Y.ry) > 1.15 && Math.abs(ax - 600) > 50) return { x, y };
    }
    return null;
  };
  scatter(K, A, rng, { pick, kinds: [['crack', 18], ['moss', 6], ['tuft', 8]] });
  for (const t of room.arena.torches) if (!t.stand) bracket(K, t.x, t.y, t.z);
  return K;
}

// ---------------------------------------------------------------- props (the rasteriser, as the gates' props are)
const HP = (x, y) => ({ x, y });
const HRR = (d, m, l, h, sep = d) => ({ d: PK(d), m: PK(m), l: PK(l), h: PK(h), sep: PK(sep), rgb: hexRGB(m) });
const HOME_SPR = {
  anvil() {
    const iron = ramp('#3e424e', 0.45, 0.55), wood = HRR(...HOME_COL.wood.slice(1));
    prBegin(-18, -30, 18, 4);
    prPart(); prPoly([HP(-8, 2), HP(8, 2), HP(7, -12), HP(-7, -12)], wood, 0.6);
    prPart(); prPoly([HP(-5, -12), HP(5, -12), HP(4, -17), HP(-4, -17)], iron, 0.6);
    prPart(); prPoly([HP(-12, -17), HP(9, -17), HP(16, -19), HP(9, -22), HP(-12, -22)], iron, 0.9);
    return sprKeep({}, true, null, '#ffb468');
  },
  barrel() {
    const wood = HRR(...HOME_COL.wood.slice(1)), iron = ramp('#3a3a46', 0.4);
    prBegin(-10, -24, 10, 4);
    prPart(); prPoly([HP(-7, 2), HP(7, 2), HP(8, -9), HP(7, -18), HP(-7, -18), HP(-8, -9)], wood, 0.9);
    for (const y of [-3, -15]) { prPart(); prCap(HP(-7.6, y), HP(7.6, y), 0.7, 0.7, iron); }
    prPart(); prEll(HP(0, -18), 7, 2, ramp('#20304c', 0.5));
    return sprKeep({}, true, null, '#ffffff');
  },
  desk() {
    const wood = HRR(...HOME_COL.wood.slice(1)), dark = HRR(...HOME_COL.wood.slice(0, 4)), paper = ramp('#c8bca0', 0.3, 0.5), red = ramp('#6a1c22', 0.4), brass = ramp('#a07a38', 0.5);
    prBegin(-48, -40, 48, 4);
    prPart(); prPoly([HP(-42, 2), HP(42, 2), HP(42, -22), HP(-42, -22)], dark, 0.3);
    for (const x of [-28, 0, 28]) { prPart(); prPoly([HP(x - 10, -4), HP(x + 10, -4), HP(x + 10, -18), HP(x - 10, -18)], wood, 0.5); }
    prPart(); prPoly([HP(-45, -22), HP(45, -22), HP(43, -28), HP(-43, -28)], wood, 0.9);
    prPart(); prPoly([HP(-22, -28), HP(-2, -28), HP(-1, -31), HP(-12, -32), HP(-23, -31)], paper, 0.6);
    prLine(HP(-20, -30), HP(-4, -30), PK('#4a3a30'));
    prPart(); prPoly([HP(8, -28), HP(20, -28), HP(20, -33), HP(8, -33)], red, 0.6);
    prPart(); prCap(HP(30, -28), HP(30, -33), 1.4, 1.2, brass); prDot(HP(30, -35), PK('#ffe8a0'));
    return sprKeep({}, true, null, '#ffd27a');
  },
  // the seat: a heavy stone chair in the alcove, its back carved with the ring of the banners
  seat() {
    const stone = ramp('#3e4254', 0.3, 0.6), dark = ramp('#1e2230', 0.3, 0.6);
    prBegin(-30, -78, 30, 6);
    for (const [w, y0, y1] of [[28, 4, -2], [24, -2, -7]]) { prPart(); prPoly([HP(-w, y0), HP(w, y0), HP(w - 2, y1), HP(2 - w, y1)], stone, 0.9); }
    prPart(); prPoly([HP(-15, -7), HP(15, -7), HP(14, -66), HP(0, -74), HP(-14, -66)], stone, 0.7);
    prPart(); prEll(HP(0, -46), 8, 8, dark); prEll(HP(0, -46), 5, 5, solid('#0a0c14'), 0);
    for (const s of [-1, 1]) { prPart(); prPoly([HP(s * 13, -7), HP(s * 21, -7), HP(s * 20, -25), HP(s * 13, -25)], dark, 0.9); prPart(); prEll(HP(s * 17, -26), 5, 3, stone); }
    prPart(); prPoly([HP(-14, -7), HP(14, -7), HP(13, -17), HP(-13, -17)], stone, 1);
    return sprKeep({}, true, null, '#9ab0ff');
  },
  table() {
    const wood = HRR(...HOME_COL.wood.slice(1)), dark = HRR(...HOME_COL.wood.slice(0, 4)), cup = ramp('#7a6a5a', 0.4), bread = ramp('#a07840', 0.4);
    prBegin(-70, -30, 70, 14);
    prPart(); prPoly([HP(-62, 12), HP(62, 12), HP(62, 7), HP(-62, 7)], dark, 0.8);
    for (const x of [-56, 56]) { prPart(); prCap(HP(x, -12), HP(x, 2), 2, 2, dark); }
    prPart(); prPoly([HP(-60, -12), HP(60, -12), HP(64, -20), HP(-64, -20)], wood, 0.9);
    prPart(); prPoly([HP(-60, -12), HP(60, -12), HP(60, -9), HP(-60, -9)], dark, 0.3);
    for (const [x, k] of [[-40, 0], [-30, 1], [8, 0], [24, 2], [44, 0]]) { prPart(); if (k === 2) prEll(HP(x, -18), 5, 2, bread); else prCap(HP(x, -17), HP(x, -21), 1.6, 1.4, cup); }
    return sprKeep({}, true, null, '#ffb468');
  },
  // ---- in Dagny's smithy
  // a bin of coal with a shovel in it
  coal() {
    const wood = HRR(...HOME_COL.wood.slice(1)), coal = ramp('#2a2830', 0.45, 0.55), iron = ramp('#4a4e5c', 0.5);
    prBegin(-18, -34, 18, 4);
    prPart(); prPoly([HP(-14, 2), HP(14, 2), HP(14, -10), HP(-14, -10)], wood, 0.4);
    prPart(); prPoly([HP(-15, -10), HP(15, -10), HP(14, -13), HP(-14, -13)], wood, 0.9);
    for (const [x, y, r] of [[-9, -14, 4], [-3, -16, 5], [4, -15, 4.5], [10, -13, 3.5], [0, -19, 3.5], [-7, -18, 3], [7, -18, 3]]) { prPart(); prEll(HP(x, y), r, r * 0.75, coal); }
    prPart(); prCap(HP(5, -18), HP(11, -32), 0.9, 0.9, wood);
    prPart(); prPoly([HP(1, -14), HP(7, -14), HP(8, -20), HP(2, -21)], iron, 0.6);
    for (const x of [-8, 0, 8]) { prPart(); prLine(HP(x, 0), HP(x, -9), PK(HOME_COL.wood[1])); }
    return sprKeep({}, true, null, '#ffb468');
  },
  // the quench: a stone trough of dark water, a pair of tongs across it
  trough() {
    const stone = ramp('#4e464c', 0.35, 0.6), water = ramp('#1a2a3a', 0.6, 0.4), iron = ramp('#3e424e', 0.5);
    prBegin(-24, -26, 24, 4);
    prPart(); prPoly([HP(-20, 2), HP(20, 2), HP(21, -8), HP(-21, -8)], stone, 0.5);
    prPart(); prPoly([HP(-21, -8), HP(21, -8), HP(19, -20), HP(-19, -20)], stone, 0.9);
    prPart(); prPoly([HP(-17, -10.5), HP(17, -10.5), HP(15.5, -17.5), HP(-15.5, -17.5)], water, 0.15);
    for (const [x, y, w] of [[-10, -15, 5], [3, -13, 7], [-4, -12, 3]]) prLine(HP(x, y), HP(x + w, y), PK('#4e6e8c'));
    prDot(HP(9, -16), PK('#8aaac8'));
    prPart(); prCap(HP(-15, -20), HP(13, -9), 0.7, 0.7, iron); prPart(); prCap(HP(-13, -21), HP(15, -11), 0.7, 0.7, iron);
    return sprKeep({}, true, null, '#ffb468');
  },
  // a grindstone on a wooden frame, with its crank
  grind() {
    const wood = HRR(...HOME_COL.wood.slice(1)), stone = ramp('#7a7270', 0.35, 0.5), iron = ramp('#3e424e', 0.5);
    prBegin(-20, -36, 20, 4);
    for (const x of [-10, 10]) { prPart(); prCap(HP(x, 0), HP(x * 0.6, -20), 1.6, 1.4, wood); }
    prPart(); prCap(HP(-12, -6), HP(12, -6), 1.2, 1.2, wood);
    prPart(); prEll(HP(0, -22), 5, 11, stone);
    prPart(); prEll(HP(0, -22), 1.5, 1.5, iron, 0);
    prPart(); prCap(HP(2, -22), HP(12, -22), 0.8, 0.8, iron); prPart(); prCap(HP(12, -22), HP(12, -16), 0.8, 0.8, wood);
    return sprKeep({}, true, null, '#ffb468');
  },

  // a plain bench, with whatever lies on it
  bench(w = 26, what = '') {
    const wood = HRR(...HOME_COL.wood.slice(1)), dark = HRR(...HOME_COL.wood.slice(0, 4));
    prBegin(-w - 6, -36, w + 6, 4);
    for (const x of [-w + 4, w - 4]) { prPart(); prPoly([HP(x - 2, 2), HP(x + 2, 2), HP(x + 2, -10), HP(x - 2, -10)], dark, 0.4); }
    prPart(); prPoly([HP(-w, -9), HP(w, -9), HP(w, -12), HP(-w, -12)], dark, 0.4);
    prPart(); prPoly([HP(-w - 1, -12), HP(w + 1, -12), HP(w - 1, -15), HP(-w + 1, -15)], wood, 0.9);
    if (what === 'brannoch') {
      // his cloak folded, a cup, and a whetstone
      prPart(); prPoly([HP(-w + 4, -15), HP(-w + 20, -15), HP(-w + 19, -21), HP(-w + 5, -21)], ramp('#4a3a2e', 0.35), 0.8);
      prPart(); prCap(HP(-w + 4, -21), HP(-w + 19, -21), 1.2, 1.2, ramp('#5c4838', 0.35));
      prPart(); prCap(HP(6, -15), HP(6, -20), 1.8, 1.6, ramp('#7a6a5a', 0.4)); prDot(HP(6, -20), PK('#2a2020'));
      prPart(); prPoly([HP(13, -15), HP(21, -15), HP(20, -17), HP(14, -17)], ramp('#6a6a72', 0.4), 0.5);
    }
    return sprKeep({}, true, null, '#ffb468');
  },
  // his pack, its bedroll strapped on top (only there while he is)
  pack() {
    const canvas = ramp('#5a5236', 0.35, 0.55), roll = ramp('#3c4a5a', 0.4), strap = ramp('#3a2618', 0.3);
    prBegin(-12, -28, 12, 4);
    prPart(); prPoly([HP(-8, 1), HP(8, 1), HP(9, -10), HP(7, -18), HP(-7, -18), HP(-9, -10)], canvas, 0.9);
    prPart(); prPoly([HP(-5, -8), HP(5, -8), HP(5, -2), HP(-5, -2)], canvas, 0.5);
    prPart(); prCap(HP(-10, -20), HP(10, -20), 3.4, 3.4, roll);
    for (const x of [-5, 5]) { prPart(); prLine(HP(x, -24), HP(x, -16), strap.m); }
    prPart(); prLine(HP(-5, -8), HP(5, -8), strap.d);
    return sprKeep({}, true, null, '#ffb468');
  },
  // a lantern on the floor: its glass lit from within
  lantern() {
    const iron = ramp('#34343e', 0.45), glow = { d: PK('#c07a28'), m: PK('#ffb848'), l: PK('#ffe08a'), h: PK('#fff6d0'), sep: PK('#5a3410'), rgb: [255, 184, 72] };
    prBegin(-8, -22, 8, 2);
    prPart(); prPoly([HP(-4, 0), HP(4, 0), HP(4, -2), HP(-4, -2)], iron, 0.3);
    prPart(); prPoly([HP(-3.5, -2), HP(3.5, -2), HP(3, -10), HP(-3, -10)], glow, 0.9);
    for (const x of [-3.5, 3.5]) { prPart(); prLine(HP(x, -2), HP(x * 0.86, -10), iron.d); }
    prPart(); prPoly([HP(-4.5, -10), HP(4.5, -10), HP(0, -14)], iron, 0.5);
    prPart(); prCap(HP(-2, -15), HP(2, -15), 0.6, 0.6, iron);
    return sprKeep({}, true, null, '#ffd27a');
  },
  // a bucket of wooden practice swords
  bucket() {
    const wood = HRR(...HOME_COL.wood.slice(1)), iron = ramp('#3a3a46', 0.4), pale = ramp('#a08a68', 0.35);
    prBegin(-12, -36, 12, 4);
    [[-4, -32, -2], [1, -34, 1], [5, -30, 3]].forEach(([x, top, lean]) => { prPart(); prCap(HP(x, -10), HP(x + lean, top), 1.4, 1.1, pale); prPart(); prCap(HP(x + lean * 0.7 - 3, top + 8), HP(x + lean * 0.7 + 3, top + 8), 0.8, 0.8, wood); });
    prPart(); prPoly([HP(-7, 1), HP(7, 1), HP(8, -12), HP(-8, -12)], wood, 0.8);
    for (const y of [-2, -10]) { prPart(); prCap(HP(-7.6, y), HP(7.6, y), 0.6, 0.6, iron); }
    prPart(); prEll(HP(0, -12), 7.5, 2, HRR(...HOME_COL.wood.slice(0, 4)));
    return sprKeep({}, true, null, '#ffb468');
  },

  // an iron-banded strongbox: what the Association pays out of
  strongbox() {
    const wood = HRR('#2a1c14', '#4a3220', '#6a4a30', '#8a6640'), iron = ramp('#3a3c48', 0.45), brass = ramp('#a07a38', 0.5);
    prBegin(-16, -24, 16, 4);
    prPart(); prPoly([HP(-13, 1), HP(13, 1), HP(13, -11), HP(-13, -11)], wood, 0.5);
    prPart(); prPoly([HP(-13, -11), HP(13, -11), HP(12, -17), HP(-12, -17)], wood, 0.9);
    for (const x of [-9, 9]) { prPart(); prPoly([HP(x - 1.5, 1), HP(x + 1.5, 1), HP(x + 1.5, -17), HP(x - 1.5, -17)], iron, 0.5); }
    prPart(); prPoly([HP(-3, -8), HP(3, -8), HP(3, -13), HP(-3, -13)], brass, 0.5); prDot(HP(0, -10), PK('#1a1010'));
    return sprKeep({}, true, null, '#ffd27a');
  },
  // his chest: a domed travelling chest, iron-banded, with a violet clasp (everything he has gathered: ui/chest.js)
  chest() {
    const wood = HRR('#2e2028', '#523a3c', '#7a5a50', '#a4826a'), iron = ramp('#8a7440', 0.5), clasp = ramp('#8a6cf0', 0.55);
    prBegin(-22, -30, 22, 4);
    prPart(); prPoly([HP(-17, 1), HP(17, 1), HP(17, -12), HP(-17, -12)], wood, 0.5);
    prPart(); prPoly([HP(-17, -12), HP(17, -12), HP(16, -17), HP(12, -21), HP(-12, -21), HP(-16, -17)], wood, 0.9);
    for (const x of [-11, 11]) { prPart(); prPoly([HP(x - 1.5, 1), HP(x + 1.5, 1), HP(x + 1.5, -20.5), HP(x - 1.5, -20.5)], iron, 0.5); }
    prPart(); prLine(HP(-17, -12), HP(17, -12), iron.d);
    prPart(); prPoly([HP(-2.5, -8), HP(2.5, -8), HP(2.5, -15), HP(-2.5, -15)], clasp, 0.6); prDot(HP(0, -11), PK('#efe6ff'));
    return sprKeep({}, true, null, '#ffb468');
  },
  // ledgers waiting to be shelved, and a scroll come loose
  ledgers() {
    const paper = ramp('#c8bca0', 0.3, 0.5), covers = ['#6a1c22', '#2c3a64', '#4a3a24', '#3a4a2a'].map(c => ramp(c, 0.4, 0.5));
    prBegin(-16, -20, 16, 4);
    [[0, 0, 11], [1, -4, 10], [-1, -8, 10], [2, -12, 9]].forEach(([x, y, w], i) => { prPart(); prPoly([HP(x - w, y + 1), HP(x + w, y + 1), HP(x + w, y - 3), HP(x - w, y - 3)], covers[i], 0.5); prPart(); prLine(HP(x - w + 1, y - 1), HP(x + w - 1, y - 1), paper.l); });
    prPart(); prCap(HP(9, 1), HP(15, -1), 1.8, 1.8, paper);
    return sprKeep({}, true, null, '#ffd27a');
  },
  // ---- the rooms built from timber inside the hall (HOME_ROOMS): a back wall, and a slanting side wall each side
  // Each is anchored on the room's back line (the back wall at its middle, a side wall halfway across its slant), so they sort there.
  roomBack(id, lit = '') {
    const Rm = HOME_ROOMS.find(q => q.id === id), half = (Rm.bx1 - Rm.bx0) / 2, H = Rm.H, reg = id === 'registry';
    const wood = HRR(...HOME_COL.wood.slice(1)), dark = HRR(...HOME_COL.wood.slice(0, 4)), iron = ramp('#34343e', 0.45);
    const fill = reg ? ramp('#7e7466', 0.22, 0.5) : HRR('#24180f', '#3a2a1c', '#55402a', '#6e5638');
    const paper = ramp('#c8bca0', 0.3, 0.5), glass = ramp('#1c2030', 0.5);
    prBegin(-half - 8, -H - 10, half + 8, 6);
    prPart(); prPoly([HP(-half, 0), HP(half, 0), HP(half, -H), HP(-half, -H)], fill, 0.12);
    if (!reg) for (let y = -6; y > -H; y -= 6) prLine(HP(-half + 1, y), HP(half - 1, y + ((y / 6) % 2 ? 0 : 0)), fill.d);    // boards
    const posts = [-half, -half / 2, 0, half / 2, half], rail = -Math.round(H * 0.5);
    const panel = i => [posts[i] + 4, posts[i + 1] - 4];
    // what each room keeps on its wall, panel by panel
    if (reg) {
      // ledgers on two shelves of panels 0 and 1, scroll cubbies above panel 0, notices above panel 1
      const spines = ['#6a1c22', '#2c3a64', '#4a3a24', '#3a4a2a', '#5a2a4a', '#7a5a2a'].map(c => ramp(c, 0.4, 0.5));
      for (const i of [0, 1]) {
        const [a, b] = panel(i);
        for (const y of [-3, -22]) {
          prPart(); prPoly([HP(a, y), HP(b, y), HP(b, y - 2), HP(a, y - 2)], wood, 0.6);
          let x = a + 1, k = i * 7 + (y < -10 ? 3 : 0);
          while (x < b - 3) { const w = 2 + ((k * 7) % 3), h = 11 + ((k * 5) % 5); prPart(); prPoly([HP(x, y - 2), HP(x + w, y - 2), HP(x + w, y - 2 - h), HP(x, y - 2 - h)], spines[k % spines.length], 0.5); prDot(HP(x + w / 2, y - h), PK(HOME_COL.gold)); x += w + 1; k++; }
        }
      }
      { const [a, b] = panel(0); for (let i = 0; a + 4 + i * 8 < b - 2; i++) for (let j = 0; j < 3; j++) { prPart(); prEll(HP(a + 5 + i * 8, rail - 8 - j * 9), 2.8, 2.6, paper); prDot(HP(a + 5 + i * 8, rail - 8 - j * 9), PK('#6a5a48')); } }
      { const [a, b] = panel(1); prPart(); prPoly([HP(a + 2, rail - 4), HP(b - 2, rail - 4), HP(b - 2, -H + 10), HP(a + 2, -H + 10)], HRR('#3a2a1c', '#5a4430', '#6e5638', '#86704a'), 0.2);
        [[a + 6, rail - 26, 10, 12], [a + 19, rail - 30, 12, 9], [a + 34, rail - 24, 9, 13], [a + 8, rail - 12, 13, 6], [a + 26, rail - 13, 11, 8]].forEach(([x, y, w, h]) => { prPart(); prPoly([HP(x, y), HP(x + w, y), HP(x + w, y + h), HP(x, y + h)], paper, 0.3); prDot(HP(x + w / 2, y + 1), PK('#a0282c')); for (let q = y + 4; q < y + h - 1; q += 2) prLine(HP(x + 2, q), HP(x + w - 3, q), PK('#7a6e5a')); }); }
      // the Roll above panel 2: names in columns; a cabinet below
      { const [a, b] = panel(2); prPart(); prPoly([HP(a + 3, rail - 4), HP(b - 3, rail - 4), HP(b - 3, -H + 12), HP(a + 3, -H + 12)], ramp('#a89878', 0.3, 0.5), 0.2);
        for (let q = rail - 9; q > -H + 15; q -= 3) { prLine(HP(a + 6, q), HP(a + (b - a) / 2 - 3, q), PK('#5a4c3a')); prLine(HP(a + (b - a) / 2 + 2, q), HP(b - 7, q), PK('#5a4c3a')); }
        prPart(); prPoly([HP(a, -1), HP(b, -1), HP(b, rail + 4), HP(a, rail + 4)], wood, 0.4); prLine(HP((a + b) / 2, -2), HP((a + b) / 2, rail + 5), dark.d); prDot(HP((a + b) / 2 - 3, rail / 2), PK(HOME_COL.gold)); prDot(HP((a + b) / 2 + 3, rail / 2), PK(HOME_COL.gold)); }
      // a lit lamp on a bracket in panel 3, and a chest of drawers under it
      { const [a, b] = panel(3), m = (a + b) / 2; prPart(); prCap(HP(m, rail - 16), HP(m + 6, rail - 16), 0.8, 0.8, iron);
        prPart(); prPoly([HP(m + 3, rail - 15), HP(m + 9, rail - 15), HP(m + 8.5, rail - 24), HP(m + 3.5, rail - 24)], { d: PK('#c07a28'), m: PK('#ffb848'), l: PK('#ffe08a'), h: PK('#fff6d0'), sep: PK('#5a3410'), rgb: [255, 184, 72] }, 0.9);
        prPart(); prPoly([HP(m + 2, rail - 24), HP(m + 10, rail - 24), HP(m + 6, rail - 28)], iron, 0.5);
        prPart(); prPoly([HP(a + 2, -1), HP(b - 2, -1), HP(b - 2, rail + 10), HP(a + 2, rail + 10)], wood, 0.4);
        for (let q = -8; q > rail + 10; q -= 8) { prLine(HP(a + 3, q), HP(b - 3, q), dark.d); prDot(HP(m, q - 4), PK(HOME_COL.gold)); } }
    } else {
      // Brannoch's: spears on pegs, swords hung point down, two old shields, a helm and a coil of rope
      const pale = ramp('#a08a68', 0.35), steel = ramp('#6a6e7c', 0.5);
      { const [a, b] = panel(0); for (let i = 0; i < 3; i++) { const x = a + 6 + i * 10; prPart(); prCap(HP(x, -3), HP(x + 4, -H + 8), 0.9, 0.9, wood); prPart(); prPoly([HP(x + 3, -H + 9), HP(x + 6, -H + 9), HP(x + 4.6, -H + 2)], steel, 0.6); } prPart(); prCap(HP(a + 2, rail - 6), HP(b - 2, rail - 6), 0.9, 0.9, dark); }
      { const [a, b] = panel(1); prPart(); prCap(HP(a + 2, rail - 10), HP(b - 2, rail - 10), 1, 1, dark);
        for (let i = 0; i < 4; i++) { const x = a + 6 + i * 9; prPart(); prPoly([HP(x - 1, rail - 6), HP(x + 1, rail - 6), HP(x + 1, rail + 20), HP(x, rail + 23), HP(x - 1, rail + 20)], i % 2 ? pale : steel, 0.5); prPart(); prCap(HP(x - 3, rail - 6), HP(x + 3, rail - 6), 0.8, 0.8, wood); prPart(); prCap(HP(x, rail - 7), HP(x, rail - 13), 0.8, 0.8, dark); } }
      { const [a, b] = panel(2); [[a + 12, rail - 12, ramp('#6a2a24', 0.35)], [b - 12, rail + 8, ramp('#2c3a5a', 0.35)]].forEach(([x, y, f]) => { prPart(); prEll(HP(x, y), 10, 10, iron); prPart(); prEll(HP(x, y), 8.5, 8.5, f); prPart(); prEll(HP(x, y), 2.4, 2.4, iron); prPart(); prLine(HP(x - 6, y + 4), HP(x - 2, y - 1), f.d); }); }
      { const [a, b] = panel(3), m = (a + b) / 2; prPart(); prCap(HP(m, rail - 2), HP(m, rail - 6), 0.8, 0.8, dark); prPart(); prEll(HP(m, rail + 3), 7, 6, steel); prPart(); prPoly([HP(m - 7, rail + 4), HP(m + 7, rail + 4), HP(m + 6, rail + 9), HP(m - 6, rail + 9)], steel, 0.6); prLine(HP(m - 4, rail + 5), HP(m + 4, rail + 5), PK('#1a1a22'));
        prPart(); prEll(HP(m, -H + 22), 9, 7, ramp('#8a7450', 0.4)); prPart(); prEll(HP(m, -H + 22), 4, 3, ramp('#5a4a32', 0.3)); prPart(); prCap(HP(m, -H + 14), HP(m, -H + 10), 0.8, 0.8, dark); }
    }
    // the frame over all of it: sill, middle rail, top plate, posts
    prPart(); prPoly([HP(-half - 2, 2), HP(half + 2, 2), HP(half + 2, -3), HP(-half - 2, -3)], dark, 0.5);
    prPart(); prPoly([HP(-half, rail + 2), HP(half, rail + 2), HP(half, rail - 2), HP(-half, rail - 2)], wood, 0.7);
    prPart(); prPoly([HP(-half - 4, -H + 3), HP(half + 4, -H + 3), HP(half + 4, -H - 4), HP(-half - 4, -H - 4)], wood, 0.9);
    for (const x of posts) { prPart(); prPoly([HP(x - 3, 2), HP(x + 3, 2), HP(x + 3, -H), HP(x - 3, -H)], wood, 0.8); }
    if (reg) LANTERN_AT.forEach((f, i) => {
      // the lost parties' lanterns hang from the top plate, dark until a party is found
      // (lit: how many of that party he has found, 0 to 4: world/lost.js. The more, the warmer)
      const x = half * f, y = -H + 14 + (i % 2) * 3, n = +(String(lit).split(',')[i] || 0);
      prPart(); prLine(HP(x, -H + 3), HP(x, y - 5), iron.m);
      prPart(); prPoly([HP(x - 3, y - 4), HP(x + 3, y - 4), HP(x + 3.6, y + 4), HP(x - 3.6, y + 4)], n ? ramp(['#5a2c10', '#8c4a14', '#c8781c', '#ffb83c'][n - 1], 0.4, 0.6) : glass, 0.5);
      if (n) { prDot(HP(x, y), PK(n > 2 ? '#fff4c8' : '#ffd27a')); prDot(HP(x, y + 1), PK('#ffb050')); }
      prPart(); prCap(HP(x - 4, y - 5), HP(x + 4, y - 5), 0.8, 0.8, iron); prCap(HP(x - 4, y + 5), HP(x + 4, y + 5), 0.8, 0.8, iron);
    });
    return sprKeep({}, true, null, reg ? '#ffd27a' : '#ffb468');
  },
  roomSide(id, side) {
    const Rm = HOME_ROOMS.find(q => q.id === id), H = Rm.H, D = Rm.yf - Rm.yb, reg = id === 'registry';
    const bx = side < 0 ? Rm.bx0 : Rm.bx1, fx = side < 0 ? Rm.fx0 : Rm.fx1, ax = (bx + fx) / 2, B = bx - ax, F = fx - ax, t = 4 * side;
    const wood = HRR(...HOME_COL.wood.slice(1)), dark = HRR(...HOME_COL.wood.slice(0, 4));
    const fill = reg ? ramp(side < 0 ? '#5e564c' : '#8a8070', 0.2, 0.5) : HRR(...(side < 0 ? ['#1a120c', '#2c1e14', '#40301e', '#55402a'] : ['#24180f', '#3a2a1c', '#55402a', '#6e5638']));
    prBegin(Math.min(B, F) - 8, -H - 8, Math.max(B, F) + 8, D + 4);
    const at = (s, h) => HP(B + (F - B) * s, D * s - h);                // a point on the face: s from back (0) to front (1), h up
    prPart(); prPoly([at(0, 0), at(0, H), at(1, H), at(1, 0)], fill, 0.1);
    if (!reg) for (let h = 6; h < H; h += 6) prLine(at(0, h), at(1, h), fill.d);                                    // boards
    if (reg) { prPart(); prPoly([at(0.2, 30), at(0.2, 70), at(0.62, 70), at(0.62, 30)], ramp('#3a2a1c', 0.3), 0.1);  // a shuttered hatch to the store
      prLine(at(0.41, 31), at(0.41, 69), dark.d); prDot(at(0.38, 50), PK(HOME_COL.gold)); prDot(at(0.44, 50), PK(HOME_COL.gold)); }
    else { for (const s of [0.25, 0.5, 0.75]) { prPart(); prCap(at(s, 46), at(s, 42), 0.9, 0.9, dark); }                // pegs, a cloak on one
      prPart(); prPoly([at(0.47, 44), at(0.56, 44), at(0.6, 14), at(0.43, 14)], ramp('#4a3a2e', 0.3), 0.6); }
    // sill, rail, studs, the cap on top, and the post at its open end
    prPart(); prPoly([at(0, 0), at(1, 0), at(1, 3), at(0, 3)], dark, 0.5);
    prPart(); prPoly([at(0, H / 2 - 2), at(1, H / 2 - 2), at(1, H / 2 + 2), at(0, H / 2 + 2)], wood, 0.6);
    for (const s of [0, 0.5]) { const p = at(s, 0); prPart(); prPoly([HP(p.x - 2, p.y), HP(p.x + 2, p.y), HP(p.x + 2, p.y - H), HP(p.x - 2, p.y - H)], wood, 0.7); }
    prPart(); prPoly([at(0, H), at(1, H), HP(F - t, D - H), HP(B - t, -H)], wood, 0.9);
    prPart(); prPoly([HP(F - t, D + 2), HP(F + side, D + 2), HP(F + side, D - H), HP(F - t, D - H)], wood, 0.8);
    return sprKeep({}, true, null, reg ? '#ffd27a' : '#ffb468');
  },
  // Quill's box bed, built across the back of his alcove: blanket thrown back, a shelf over it with his things
  bunk() {
    const wood = HRR(...HOME_COL.wood.slice(1)), dark = HRR(...HOME_COL.wood.slice(0, 4)), wool = ramp('#3c4a5a', 0.35, 0.5), linen = ramp('#9a8c70', 0.35), pillow = ramp('#a89878', 0.4);
    prBegin(-38, -44, 38, 4);
    prPart(); prPoly([HP(-34, 1), HP(34, 1), HP(34, -12), HP(-34, -12)], dark, 0.4);
    prPart(); prPoly([HP(-33, -12), HP(33, -12), HP(31, -20), HP(-31, -20)], linen, 0.6);
    prPart(); prPoly([HP(-8, -12), HP(33, -12), HP(31, -20), HP(-6, -21)], wool, 0.7);
    prPart(); prCap(HP(-27, -18), HP(-18, -19), 3.2, 3.2, pillow);
    for (const x of [-35, 35]) { prPart(); prPoly([HP(x - 2, 2), HP(x + 2, 2), HP(x + 2, -26), HP(x - 2, -26)], wood, 0.8); }
    prPart(); prPoly([HP(-34, -12), HP(34, -12), HP(34, -9), HP(-34, -9)], wood, 0.8);
    // the shelf: a whittled bird, a waterskin, a stub of candle
    prPart(); prPoly([HP(-30, -34), HP(30, -34), HP(30, -37), HP(-30, -37)], wood, 0.8);
    prPart(); prEll(HP(-18, -38.5), 3, 2, ramp('#b09068', 0.4)); prPart(); prCap(HP(-16, -39), HP(-14, -41), 1, 0.6, ramp('#b09068', 0.4));
    prPart(); prEll(HP(4, -40), 4.5, 3.5, ramp('#6a4a30', 0.4));
    prPart(); prCap(HP(20, -37), HP(20, -41), 1.2, 1.2, ramp('#d8ccb0', 0.4)); prDot(HP(20, -42), PK('#3a2a20'));
    return sprKeep({}, true, null, '#ffb468');
  },
};
const homeSprites = {};
const homeSprite = (k, ...a) => { const key = k + ':' + a.join(); return homeSprites[key] || (homeSprites[key] = HOME_SPR[k](...a)); };

// ---------------------------------------------------------------- the room
const Home = {
  room: null,
  news: null,      // what happened since he was last home ({ died: boss }), for what people say (data/talk.js)

  make() {
    const s = G.save, W = HOME.W, H = HOME.H, warm = s.clears > 0;   // (the seat's fire: his first Ashfang kill)
    const torches = [], dim = ['#3a1c08', '#5a3410', '#fff2b8'];
    const T = (x, y, z, r, o = {}) => { torches.push({ x, y, z, r, ...o }); return torches.length - 1; };
    for (const ax of [330, 470, 730, 930]) T(hx(ax), 2, hz(61), 300);                                      // lamps on the pillars
    const bowls = [[hx(536), hy(HOME_FOOT + 26)], [hx(664), hy(HOME_FOOT + 26)], [hx(496), hy(392)], [hx(140), hy(470)], [hx(760), hy(260)]].map(([x, y]) => [x, y, T(x, y, 42, 430, { base: 0, stand: true })]);
    T(hx(150), hy(HOME_FOOT - 48), 10, 560, { stand: true, col: [255, 140, 70] });                           // the forge, at the back of the smithy
    T(hx(964), hy(470) - 14, 32, 230, { stand: true, col: [255, 200, 120], flame: dim });                     // the desk's candle
    T(hx(1060), hy(404) + 4, 48, 300, { stand: true, col: [255, 200, 130], flame: dim });                     // the registry's wall lamp
    T(hx(114), hy(302) + 6, 60, 300, { stand: true, col: [255, 180, 110], flame: dim });                      // a lamp in the lodge
    T(hx(372), hy(HOME_FOOT - 22), 8, 200, { stand: true, col: [255, 190, 110], flame: dim });                // Quill's lantern
    if (Shown.place(s, 'low')) T(hx(806), 6, 40, 250, { stand: true, col: [140, 90, 255], flame: ['#2a1460', '#4a2ca0', '#efe6ff'] });   // the Low Gate (dark until it can be used: data/shown.js)
    if (Shown.place(s, 'chest')) T(hx(884), hy(HOME_FOOT + 8) + 10, 26, 170, { stand: true, col: [255, 214, 150], flame: ['#020306', '#04060c', '#ffffff'] });   // a little light on his chest, so it is found (once it holds something)
    T(hx(276), hy(430), 260, 560, { stand: true, col: [190, 200, 240], flame: ['#020306', '#04060c', '#ffffff'] });   // moonlight on the yard (no glow of its own)
    const gateLamp = T(HOME.portal.x, 6, HOME.portal.z, 520, { stand: true, col: [90, 150, 255], flame: ['#020306', '#04060c', '#ffffff'] });          // the gate's own light
    const seat = [[hx(1036), hy(HOME_FOOT + 20)], [hx(1124), hy(HOME_FOOT + 20)]].map(([x, y]) => [x, y, warm ? T(x, y, 42, 330, { base: 0, stand: true, col: [150, 110, 255], flame: HOME_THRONE_FLAME }) : null]);
    const room = this.room = {
      i: 0, W, H, home: true, def: { waves: [], art: 'home' }, wave: 0, cleared: true, portal: null, blocks: NO_BLOCKS,
      arena: { torches }, art: ROOM_ART.home, gateLamp, things: [],
    };
    const K = bakeHome(room), A = room.art, props = [];
    const put = (k, ax, ay, ...a) => props.push({ st: homeSprite(k, ...a), x: hx(ax), y: hy(ay), z: 0 });
    // who is in today (Quill isn't always): his pack is by his bed only while he is
    const first = !(s.homes > 1), here = HOME.people.filter(q => !q.sometimes || first || Math.random() < q.sometimes);
    // the hall
    put('table', 820, HOME_FOOT + 166); put('seat', 1080, HOME_FOOT + 6);
    put('chest', 884, HOME_FOOT + 8);                                                                            // his own, against the back wall
    // the yard: the training post (a thing of its own, with its own skeleton: world/yard.js) and the slate by the ring
    Yard.make(room); put('slate', 492, 446);
    // Dagny's smithy, cut into the back wall (its forge is part of the wall)
    put('anvil', 192, HOME_FOOT - 20); put('trough', 274, HOME_FOOT - 30); put('coal', 80, HOME_FOOT - 36); put('grind', 62, HOME_FOOT - 8); put('barrel', 108, HOME_FOOT - 4);
    // Quill's bunk: the box bed across the back, his lantern, and his pack while he's in
    put('bunk', 400, HOME_FOOT - 33); put('lantern', 372, HOME_FOOT - 22);
    if (here.some(q => q.id === 'quill')) put('pack', 432, HOME_FOOT - 24);
    // the two timber rooms: walls, then what's in them
    for (const Rm of HOME_ROOMS) {
      const lit = Rm.id === 'registry' ? Object.keys(LOST).map(g => Lost.found(s, g).length).join() : '';
      put('roomBack', (Rm.bx0 + Rm.bx1) / 2, Rm.yb, Rm.id, lit);
      // a lost party's lantern gives a little light for each of them found
      if (lit) lit.split(',').forEach((n, i) => { if (+n) T(hx((Rm.bx0 + Rm.bx1) / 2 + (Rm.bx1 - Rm.bx0) / 2 * LANTERN_AT[i]), hy(Rm.yb) + 2, (Rm.H - 14 - (i % 2) * 3) / ART_S, 70 + 30 * n, { stand: true, col: [255, 190, 110], flame: ['#020306', '#04060c', '#ffffff'] }); });
      put('roomSide', (Rm.bx0 + Rm.fx0) / 2, Rm.yb, Rm.id, -1); put('roomSide', (Rm.bx1 + Rm.fx1) / 2, Rm.yb, Rm.id, 1);
    }
    put('desk', 940, 470); put('strongbox', 1134, 434); put('ledgers', 1120, 508);                           // Pell's registry
    put('bench', 104, 318, 30, 'brannoch'); put('bucket', 50, 362);                                            // Brannoch's lodge
    for (const [x, y, fire] of bowls) props.push({ st: brazierSprite(A), x, y, z: 0, fire });
    for (const [x, y, fire] of seat) props.push(fire === null ? { st: brazierSprite(A), x, y, z: 0 } : { st: brazierSprite(A), x, y, z: 0, fire });
    room.set = { K, props };
    // what he can't walk through: rectangles [x0, y0, x1, y1], circles [x, y, r] and walls [x0, y0, x1, y1] (art pixels, below)
    const box = ([ax, ay, w, d]) => [hx(ax - w), hy(ay - d), hx(ax + w), hy(ay) + 6];
    room.walls = {
      rects: [[192, HOME_FOOT - 20, 16, 8], [274, HOME_FOOT - 30, 22, 8], [80, HOME_FOOT - 36, 16, 8], [62, HOME_FOOT - 8, 12, 5], [400, HOME_FOOT - 33, 36, 8],
        [104, 318, 32, 6], [1134, 434, 14, 7], [884, HOME_FOOT + 8, 19, 8]].map(box).concat([[hx(940) - 86, hy(470) - 40, hx(940) + 86, hy(470) + 8], [hx(820) - 126, hy(HOME_FOOT + 166) - 44, hx(820) + 126, hy(HOME_FOOT + 166) + 26],
        [hx(1080) - 104, 0, hx(1080) + 104, hy(HOME_FOOT + 6) + 40]]),
      circles: [[hx(276), hy(470), 18], [hx(492), hy(446), 16], [hx(108), hy(HOME_FOOT - 4), 18], [hx(372), hy(HOME_FOOT - 22), 8], [hx(432), hy(HOME_FOOT - 24), 12], [hx(50), hy(362), 16], [hx(1120), hy(508), 14],
        ...bowls.map(([x, y]) => [x, y, 20]), ...seat.map(([x, y]) => [x, y, 20])],
      segs: HOME_ROOMS.flatMap(Rm => [[Rm.bx0, Rm.yb, Rm.bx1, Rm.yb], [Rm.bx0, Rm.yb, Rm.fx0, Rm.yf], [Rm.bx1, Rm.yb, Rm.fx1, Rm.yf]]).map(([a, b, c, d]) => [hx(a), hy(b), hx(c), hy(d)]),
    };
    // the gate, drawn into the arch with the depth of the back wall
    room.things.push({ x: HOME.portal.x, y: 1, z: 0, r: 0, thing: true, update() {}, draw: g => drawPortal(g, scrX(HOME.portal.x, 0), scrY(HOME.portal.x, 0, HOME.portal.z), 80, Hub.glow(), G.time * 0.6) });
    room.people = here.map(q => {
      const P = new Person(q.id, q.x, q.y, q.rest), w = { x: q.x, y: q.y, z: 0, r: 16, person: P, rig: { spr: P.mem }, update() {}, draw(g) { P.draw(g, { light: this.lit && this.lit.light, rim: room.art.rim }); } };
      room.walls.circles.push([q.x, q.y, 18]);
      room.things.push(w);
      return P;
    });
    return room;
  },

  // Keeps a body out of the walls and the props. Only he (deep) goes into the rooms cut into the back wall: his shadows,
  // which are bigger than the openings, wait in the hall.
  collide(e, r = e.r || 18, deep = false) {
    const room = this.room;
    if (!room) return;
    e.x = clamp(e.x, 50, room.W - 50); e.y = Math.min(e.y, room.H - 44);
    const line = 58;
    if (e.y < line) {
      const Rc = deep && HOME_RECESS.find(q => e.x > hx(q.x0) - 10 && e.x < hx(q.x1) + 10);
      if (!Rc) e.y = line;
      else {
        const back = hy(HOME_FOOT - Rc.d) + r * 0.7, k = clamp((line - e.y) / (line - back), 0, 1);
        e.y = Math.max(e.y, back);
        const lo = hx(Rc.x0 + Rc.inset * k) + r * 0.9, hi = hx(Rc.x1 - Rc.inset * k) - r * 0.9;
        e.x = clamp(e.x, lo, hi);
      }
    }
    for (const [x0, y0, x1, y1] of room.walls.rects) {
      if (e.x < x0 - r || e.x > x1 + r || e.y < y0 - r * 0.6 || e.y > y1 + r * 0.6) continue;
      const out = [[e.x - (x0 - r), -1, 0], [(x1 + r) - e.x, 1, 0], [e.y - (y0 - r * 0.6), 0, -1], [(y1 + r * 0.6) - e.y, 0, 1]].sort((a, b) => a[0] - b[0])[0];
      e.x += out[1] * out[0]; e.y += out[2] * out[0];
    }
    for (const [x, y, cr] of room.walls.circles) {
      const d = Math.hypot(e.x - x, e.y - y), min = cr + r * 0.8;
      if (d < min && d > 0.01) { e.x = x + (e.x - x) / d * min; e.y = y + (e.y - y) / d * min; }
    }
    // the timber rooms' walls: thin, so he can't pass through them (the fronts are open)
    for (const [x0, y0, x1, y1] of room.walls.segs) {
      const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy, t = clamp(((e.x - x0) * dx + (e.y - y0) * dy) / L2, 0, 1);
      const px = x0 + dx * t, py = y0 + dy * t, d = Math.hypot(e.x - px, e.y - py), min = r * 0.8 + 8;
      if (d < min) {
        // push out on the side it is already on
        const nx = -dy / Math.sqrt(L2), ny = dx / Math.sqrt(L2), sd = (e.x - px) * nx + (e.y - py) * ny >= 0 ? 1 : -1;
        e.x = px + nx * sd * min; e.y = py + ny * sd * min;
      }
    }
  },

  // The nearest thing he can use from where he stands: a place, or someone to talk to
  near(p) {
    const room = this.room;
    if (!room) return null;
    let best = null, bd = 1e9;
    for (const q of HOME.places) { if (!Shown.place(G.save, q.id)) continue; const d = Math.hypot(p.x - q.x, p.y - q.y); if (d < q.reach && d < bd) { bd = d; best = { kind: 'place', ...q }; } }
    for (const P of room.people) {
      const d = Math.hypot(p.x - P.x, p.y - P.y) - 25;
      if (d < 70 && d < bd) { bd = d; best = { kind: 'talk', id: P.id, name: PEOPLE[P.id].name.toUpperCase(), P }; }
    }
    return best;
  },
};

// When he dies to a boss, the people at home hear of it (data/talk.js)
const onPlayerDeath0 = onPlayerDeath;
onPlayerDeath = function () { if (G.boss && !G.exam && !G.trial && !G.again && !G.yard) { Home.news = { died: G.boss.type }; G.save.bossMet = 1; } onPlayerDeath0(); };

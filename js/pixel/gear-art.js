'use strict';
// What gear looks like on the hunter. A weapon has its own blade, soul fire and slashes. Armour is black
// iron from his neck to his feet, and each set has its own outline. Its glow is always his weapon's.
// Nothing here changes a swing's reach or timing, and without armour he is drawn exactly as he always was.

// Blades. half: how far along the blade (0 to 1), and half its width there (and on its back edge, if that
// is different). core: where its fire shows. tint: colours that replace his own (HUNTER_PAL).
// slash: for the shape a swing leaves. smear: its trail
const BLADES = {
  // a fang longer than his arm: one long cutting edge, and a back edge broken into teeth
  tooth: {
    half: [[0, 1.5, 1.5], [0.08, 1.8, 2.2], [0.14, 2.6, 5.2], [0.2, 2.8, 2], [0.31, 3.1, 4.4], [0.37, 3.1, 1.8], [0.48, 3.2, 3.9], [0.54, 3.1, 1.4], [0.64, 2.8, 3], [0.7, 2.6, 1], [0.82, 1.9, 0.8], [1, 0.1, 0.1]], core: [0.16, 0.5],
    tint: { steel: ['#0c0608', '#24171a', '#8c7468', '#fff2dc'], guard: ['#140c0e', '#4a342e', '#c8a88c'], grip: '#3a1418', soul: ['#b01c18', '#ff6a3a', '#ffe8c0'], edgeGlow: '#ff6a3a' },
    slash: ['#16080e', '#7c1c2c', '#e6c6a6', '#fffaf0'], smear: ['#8c2430', '#e6c6a6', '#fffaf0'],
  },
  // the bell's own striker, torn out and forged into a war hammer: a black shaft, a blunt face, a hooked beak
  // behind it, and its fire in a crack across the head
  clapper: {
    half: [[0, 1.2], [0.06, 1.2], [0.08, 2.2], [0.12, 1.2], [0.6, 1.3], [1, 0.6]], core: [0.14, 0.34], maul: true,
    tint: { steel: ['#070a0a', '#141a1b', '#3a4a4a', '#9cb4ae'], maul: ['#050809', '#141d1f', '#3c5c58', '#cfeee4'], guard: ['#0c1010', '#2c3636', '#84989a'], grip: '#2a2420', soul: ['#107a60', '#3cf0c0', '#f0fff8'], edgeGlow: '#3cf0c0' },
    slash: ['#04181a', '#14705c', '#5ae8bc', '#f0fff8'], smear: ['#1c8a70', '#6cf0cc', '#f0fff8'],
  },
  // an oath-knight's blade, black and narrow, with a long point, a hooked back edge and the last of its gilding.
  // The two halves of its guard are swept forward like barbs
  oathless: {
    half: [[0, 1.2, 1.2], [0.04, 1.6, 1.6], [0.13, 5, 5], [0.145, 2.1, 2.1], [0.3, 2.2, 2.3], [0.44, 2.4, 4.6], [0.47, 2.5, 1.9], [0.7, 2.6, 2], [0.8, 2, 1.6], [1, 0.1, 0.1]], core: [0.2, 0.46],
    tint: { steel: ['#060508', '#15121a', '#4c3c30', '#f4d898'], guard: ['#120e12', '#4a3826', '#c8a060'], grip: '#1c1822', soul: ['#a8681c', '#ffc65a', '#fffae4'], edgeGlow: '#ffc65a' },
    slash: ['#120c08', '#8a5418', '#ffcf6a', '#fffbe8'], smear: ['#b87420', '#ffd67a', '#fffbe8'],
  },
  // Matron Silk's needle, drawn out long: a thin pale point with a little cupped guard, wound with her thread
  needle: {
    half: [[0, 1, 1], [0.04, 1.2, 1.2], [0.06, 3.6, 3.6], [0.1, 1.3, 1.3], [0.5, 1.4, 1.4], [0.85, 1, 1], [1, 0.1, 0.1]], core: [0.12, 0.6],
    tint: { steel: ['#0a0408', '#22121c', '#a07890', '#fff0f6'], guard: ['#140810', '#4c1c34', '#d08aa8'], grip: '#2a0c1c', soul: ['#c42c6c', '#ff8cb4', '#fff0f6'], edgeGlow: '#ff8cb4' },
    slash: ['#1a0814', '#7c1c48', '#ff9cc4', '#fff6fa'], smear: ['#a02c64', '#ff9cc4', '#fff6fa'],
  },
  // a watchman's greatsword, broad and notched halfway up, with lantern light caught in the notch
  watch: {
    half: [[0, 1.4, 1.4], [0.05, 4.6, 4.6], [0.1, 3.4, 3.4], [0.3, 3.6, 3.2], [0.34, 3.6, 2.2], [0.38, 3.6, 3.4], [0.7, 3.4, 3.4], [0.86, 2.6, 2.6], [1, 0.4, 0.4]], core: [0.3, 0.4],
    tint: { steel: ['#060806', '#161c12', '#4c5a3a', '#e8f4c8'], guard: ['#0c100a', '#3a4426', '#a8c070'], grip: '#1c2014', soul: ['#4c8418', '#a8dc3c', '#f4ffb8'], edgeGlow: '#a8dc3c' },
    slash: ['#16300a', '#4c8418', '#c8f05a', '#f8ffe0'], smear: ['#5c9a20', '#c8f05a', '#f8ffe0'],
  },
  // a blade shaped like a flight feather, widest past the middle, the red of what came out of its wings
  pinion: {
    half: [[0, 1.2, 1.2], [0.05, 3.8, 3.8], [0.1, 2, 2], [0.3, 2.6, 3], [0.5, 3.2, 3.9], [0.56, 3.2, 2.6], [0.72, 3, 3.2], [0.86, 2, 2.2], [1, 0.1, 0.1]], core: [0.2, 0.62],
    tint: { steel: ['#0c0406', '#2a0a10', '#8c2a34', '#ffe0e4'], guard: ['#140608', '#5c1420', '#d86a74'], grip: '#2a060c', soul: ['#a0101e', '#ff4a5a', '#ffe0e4'], edgeGlow: '#ff4a5a' },
    slash: ['#24040a', '#8c0c1c', '#ff5a6a', '#fff0f2'], smear: ['#a8142a', '#ff6a7a', '#fff0f2'],
  },
};
// iron: the plate, from almost black to one sharp glint. Most of it is nearly black, and only the last two
// tones shine. coat is the torn cloth, and lining its other side.
const COATS = {
  hide: {
    iron: ['#050406', '#100e13', '#1e1b22', '#3a3540', '#9a92a4', '#ece6ee'], fur: ['#080709', '#171419', '#383238', '#867c7e'], bone: ['#201c1f', '#524c4c', '#8e8784', '#dcd5cc'],
    coat: ['#060506', '#0e0c0e', '#1a1619', '#2c262a', '#5c5256'], lining: ['#14080c', '#341820'],
  },
  plate: {
    iron: ['#040506', '#0c0e11', '#171b1f', '#2d343a', '#8696a2', '#e8f2f6'],
    coat: ['#040506', '#0a0c0f', '#13171b', '#22292f', '#4a545c'], lining: ['#080c10', '#1a242c'],
  },
  helm: {
    // (blue steel and a cape of old wine, so that he stands out beside Vael, who is grey, black and gold)
    iron: ['#05060e', '#0f1222', '#1c223c', '#2f3960', '#7c8fc0', '#e6eefc'],
    coat: ['#0c0408', '#1e0912', '#38111f', '#541b2c', '#7a3346'], lining: ['#16040c', '#48101f'],
  },
};
for (const C of Object.values(COATS)) {
  const k = C.iron;
  Object.assign(C, { trim: [k[2], k[3]], leather: [k[0], k[2]], belt: k[0], buckle: k[4], legs: [k[0], k[1], k[2]], boots: [k[0], k[2], k[4]], plate: [k[1], k[2], k[3], k[4]] });
}

// The name of his look: the style in the settings, and whatever he has on. (In the Forge he tries on the
// item he is looking at.) Each look's colours are made once.
function gearStyle() {
  const base = G.settings.style, w = { ...(G.save.worn || newWorn()) };
  if (G.state === 'hub' && G.hubTab === 'forge' && ITEMS[Hub.tryOn]) w[ITEMS[Hub.tryOn].slot] = Hub.tryOn;
  return gearLook(base, w.weapon, w.armour);
}
function gearLook(base, weapon, armour) {
  if (!weapon && !armour) return base;
  const key = [base, weapon || '', armour || ''].join('+');
  if (HUNTER_PAL[key]) return key;
  const B = BLADES[weapon], C = COATS[armour], { chars, R, ...own } = HUNTER_PAL[base] || HUNTER_PAL.A;
  const P = HUNTER_PAL[key] = { ...own, ...(C || {}), ...(B ? B.tint : {}), blade: B || null, armour: armour || null };
  // nobody's eyes are in the helm, only his weapon's fire
  if (armour === 'helm') P.iris = P.soul[1];
  STYLES[key] = { ...(STYLES[base] || STYLES.A), ...(B ? { smear: B.smear[0], smearCore: B.smear[1], smearEdge: B.smear[2], ghost: B.tint.edgeGlow } : {}) };
  if (B) P.ghost = B.tint.edgeGlow;
  return key;
}
// The colours of his slashes, or nothing for his own sword's.
const slashCols = () => (G.save.worn && !G.save.job && BLADES[G.save.worn.weapon] ? { cols: BLADES[G.save.worn.weapon].slash } : {});

// The letters and ramps of armour, added to his own. dim: a colour on the leg further away
function gearChars(P, c, R, dim) {
  const k = P.iron;
  [...'0ADEFH'].forEach((q, i) => { c[q] = PK(k[i]); });
  [...'bjmw'].forEach((q, i) => { c[q] = PK((P.bone || k.slice(2))[i]); });
  Object.assign(c, { Y: PK(k[4]), T: PK(k[2]), I: PK(dim(k[4])), P: PK(k[1]) });
  P.ironR = R(k[1], k[2], k[3], k[4], k[0]);
  P.furR = P.fur ? R(...P.fur) : null;
  P.capeR = n => (n > 0.3 ? P.R.lining : P.R.coat);
  // the light along his upper-left edges: each tone and the one it turns into
  P.edge = new Map([[0, 3], [1, 3], [2, 4], [3, 4]].map(([a, b]) => [PK(k[a]), PK(k[b])]));
  for (const [a, b] of [[1, 3], [2, 3], [0, 2]]) if (!P.edge.has(PK(P.coat[a]))) P.edge.set(PK(P.coat[a]), PK(P.coat[b]));
}

// Near-black armour is lost in a dark room without some light on its edges. Only the upper-left side
// catches it, and how brightly depends on the tone already there. Nothing one pixel wide is lit.
function gearEdge(P) {
  const { w, h, SW, col } = PR, E = P.edge, put = [];
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1, i = y * SW + 1; x < w - 1; x++, i++) {
      if (!col[i] || (col[i - 1] && col[i - SW]) || !col[i + 1] || !col[i + SW]) continue;
      const to = E.get(col[i]);
      if (to !== undefined) put.push(i, to);
    }
  }
  for (let k = 0; k < put.length; k += 2) col[put[k]] = put[k + 1];
}

// A plate of iron: the outline around some points, flat and dark, with light only on its upper-left edges.
function gearSlab(pts, R, bulge = 0.3) {
  const p = pts.slice().sort((a, b) => a.x - b.x || a.y - b.y), half = list => {
    const out = [];
    for (const q of list) {
      while (out.length > 1 && (out[out.length - 1].x - out[out.length - 2].x) * (q.y - out[out.length - 2].y) - (out[out.length - 1].y - out[out.length - 2].y) * (q.x - out[out.length - 2].x) <= 0) out.pop();
      out.push(q);
    }
    out.pop();
    return out;
  };
  const hull = [...half(p), ...half(p.slice().reverse())], N = hull.length;
  if (N < 3) return;
  const mx = hull.reduce((s, q) => s + q.x, 0) / N, my = hull.reduce((s, q) => s + q.y, 0) / N;
  const inset = q => { const L = Math.hypot(q.x - mx, q.y - my) || 1; return { x: q.x - (q.x - mx) / L * 0.8, y: q.y - (q.y - my) / L * 0.8 }; };
  prPart(); prPoly(hull, R, bulge);
  hull.forEach((a, i) => {
    const b = hull[(i + 1) % N], L = Math.hypot(b.x - a.x, b.y - a.y) || 1, lit = ((b.y - a.y) * PLX - (b.x - a.x) * PLY) / L;
    if (lit > 0.3) prLine(inset(a), inset(b), lit > 0.6 ? R.h : R.l, true);
    else if (lit < -0.5) prLine(inset(a), inset(b), R.sep, true);
  });
}
// A spike: dark, with a pale line up its lit side and a glint at its point.
function gearSpike(a, b, r, R) {
  prPart(); prCap(a, b, r, 0.6, R, 0.8);
  prLine({ x: lerp(a.x, b.x, 0.62), y: lerp(a.y, b.y, 0.62) }, b, R.l, true);
  prDot(b, R.h);
}

// An arm in plate, from shoulder A to elbow E to hand H. tip: where the spike on his elbow ends.
function gearArm(P, A, E, H, tip, sd) {
  const R = P.ironR, at = (p, q, t) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
  const ux = H.x - E.x, uy = H.y - E.y, L = Math.hypot(ux, uy) || 1, x = ux / L, y = uy / L;
  prPart(); prCap(A, E, 1.9, 1.5, R);
  prPart(); prCap(at(A, E, 0.3), at(A, E, 0.62), 2.2, 1.7, R);
  gearSpike(E, tip, 1.5, R);
  // a forearm plate that flares toward the elbow, and a clawed gauntlet
  prPart(); prCap(at(E, H, 0.1), at(E, H, 0.8), 2.3, 1.5, R);
  prLine(at(E, H, 0.1), at(E, H, 0.7), R.h, true);
  prPart(); prEll(H, 1.6, 1.5, R);
  for (const k of [-1, 0, 1]) {
    prDot({ x: H.x + x * 1.9 - y * k * 1.3, y: H.y + y * 1.9 + x * k * 1.3 }, R.l);
    if (k) prDot({ x: H.x + x * 2.9 - y * k * 1.5, y: H.y + y * 2.9 + x * k * 1.5 }, R.h);
  }
  prDot(H, PK(P.soul[sd > 0 ? 0 : 1]));
}

// A pointed knee plate, on legs built for an action. tip: where it points
function gearKnee(P, K, tip, dark) {
  const R = P.ironR;
  prPart(); prCap({ x: K.x, y: K.y + 0.6 }, tip, 1.9, 0.5, dark ? P.R.greaveD : R);
  prDot(tip, dark ? R.l : R.h);
}
// The same on the drawn legs: wherever a greave begins, a point stands up over the knee.
const KNEES = new Map();
function gearLegs(rows, view) {
  if (view === 'N' || view === 'NE') return rows;
  let out = KNEES.get(rows);
  if (out) return out;
  const px = rows.map(r => [...r]), seen = new Set(), H = rows.length, W = rows[0].length;
  const set = (x, y, ch, solid) => { if (px[y] && x >= 0 && x < W && (!solid || rows[y][x] !== '.')) px[y][x] = ch; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const own = 'oOQ'.includes(rows[y][x]) ? 'oOQ' : '89'.includes(rows[y][x]) ? '89' : '';
    if (!own || seen.has(y * W + x)) continue;
    const todo = [[x, y]], top = []; let n = 0;
    seen.add(y * W + x);
    while (todo.length) {
      const [a, b] = todo.pop(); n++;
      if (b === y) top.push(a);
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
        const X = a + i, Y = b + j;
        if (rows[Y] && rows[Y][X] && own.includes(rows[Y][X]) && !seen.has(Y * W + X)) { seen.add(Y * W + X); todo.push([X, Y]); }
      }
    }
    if (n < 8) continue;
    const m = Math.round((Math.min(...top) + Math.max(...top)) / 2) + (view === 'S' ? 0 : 1), [hi, lo] = own === '89' ? 'IP' : 'YT';
    set(m, y - 2, hi, true); set(m - 1, y - 1, hi, true); set(m, y - 1, lo, true); set(m + 1, y - 1, lo, true);
    set(m - 1, y, hi); set(m, y, lo); set(m + 1, y, lo, true); set(m, y + 1, lo, true);
  }
  out = px.map(r => r.join(''));
  KNEES.set(rows, out);
  return out;
}

// Everything below is placed with B.at(forward, right, up): a point on his chest, in art pixels from
// the middle of his hips, which turns and leans as his chest does. B.c and B.n are the cosine and sine of
// the way his chest faces (n > 0: toward the viewer), and B.near(forward, right) is how near a point is.

// Armour on one shoulder. sd: 1 for his sword arm.
function gearShoulder(P, B, sd) {
  // (the tilt of the view would lift a wide far shoulder over his head, and drop the near one to his belt)
  const R = P.ironR, s = (f, o, u) => { const q = B.at(f, sd * o, u); q.y -= B.c * sd * (o - 4.8) * TILT * 0.75; return q; };
  const hidden = Math.abs(B.n) < 0.3 && B.c * sd < 0;   // behind his head, where only the tips of its spikes would show
  if (P.armour === 'plate') {
    // three slabs, each over the one below, and three spikes fanned out along the top
    gearSlab([s(-3, 7, 3), s(3, 7, 3), s(-3.4, 11.6, 2), s(3.4, 11.6, 2), s(0, 11, -4)], R);
    gearSlab([s(-4, 6, 6.5), s(4, 6, 6.5), s(-4.6, 13.4, 5.4), s(4.6, 13.4, 5.4), s(0, 13, -0.6)], R);
    prLine(s(-4.2, 13, 5), s(-0.6, 12.6, 0.6), R.l, true);
    const far = B.c * sd < -0.3 && B.n > 0.3;   // (there the tallest spike would stand up out of his hair)
    if (!hidden) for (const [f, o, u, f1, o1, u1] of [[-4.6, 9.6, 9.4, -14.5, 12.4, 14.4], ...(far ? [] : [[-1, 11.6, 11, -5.4, 13.4, 18]]), [4, 13, 8.4, 12, 18.6, 12.4]]) gearSpike(s(f, o, u), s(f1, o1, u1), 2.8, R);
    gearSlab([s(-3.4, 4.6, 8), s(3.4, 4.6, 8), s(-6, 13.4, 13), s(5.6, 13.4, 13), s(-4.6, 14.4, 5), s(4.6, 14.4, 5), s(0, 12.6, 2.6)], R, 0);
    prLine(s(-4.4, 14, 5), s(-0.4, 12.4, 3.2), R.h, true); prLine(s(0.4, 12.4, 3.2), s(4.2, 14, 5), R.l, true);
    // the ridge along the top of it, and a burning crack
    prLine(s(0, 5, 8), s(0, 13.4, 12), R.l, true); prDot(s(0, 13.4, 12), R.h);
    for (const [a, b, q] of [[[1.6, 12.8, 5], [-0.6, 11.6, 7], 0], [[-0.6, 11.6, 7], [1, 10.6, 8.6], 1]]) prLine(s(...a), s(...b), PK(P.soul[q]), true);
  } else if (P.armour === 'hide') {
    if (sd > 0) {
      // a wolf's skull bites down over the sword arm. It looks out from his shoulder (never straight at the viewer).
      const out = (Math.round(Math.atan2(B.n, B.c) / DIR_ANG) + 2 + 8) % 8, [v, flip] = VIEW8[out === 2 ? 1 : out], art = WOLF_SKULL[v], A = B.at(0.4, 8, 8 + 0.6 * B.c);
      prPart(); prArt(art, P.chars.open, Math.round(A.x) - Math.round(art[0].length / 2), Math.round(A.y) - 4, flip);
    } else {
      // an iron cap, and two long hooked spikes
      if (!hidden) for (const [a, b, d, r] of [[[1.6, 9, 5.6], [4, 13, 5.6], [6.4, 15.6, 8.4], 1.6], [[-1.6, 8, 7.4], [-5, 11.8, 9.4], [-8, 13, 14.4], 1.9]]) {
        prPart(); prChain([s(...a), s(...b), s(...d)], [r, r * 0.8, 0.5], R);
        prLine(s(...b), s(...d), R.l, true); prDot(s(...d), R.h);
      }
      gearSlab([s(-2.6, 5, 7), s(2.6, 5, 7), s(-2.4, 8.6, 9), s(2.4, 8.6, 9), s(-2.6, 11, 5.4), s(2.6, 11, 5.4), s(0, 11.4, 2)], R);
    }
  } else {
    // three blades, swept out, back and up, one over another
    for (const [pts, r] of [
      [[[-1, 5.4, 2], [-4, 9.4, 0.4], [-9, 12.4, 0]], 1.8],
      [[[0, 5.2, 4.4], [-2, 10, 3.8], [-6.4, 13.4, 4.4], [-12, 15.6, 6.8]], 2],
      [[[0.6, 5, 6.6], [-1.4, 9.4, 7.2], [-5, 12.8, 9.4], [-11, 14.4, 14.8]], 2.5]]) {
      const q = pts.map(p => s(...p));
      prPart(); prChain(q, [r, r, r * 0.65, 0.5].slice(q.length === 3 ? 1 : 0), R, 0.7);
      for (let i = 0; i < q.length - 1; i++) prLine({ x: q[i].x, y: q[i].y - (i ? 0.4 : 1) }, { x: q[i + 1].x, y: q[i + 1].y - 0.4 }, i === q.length - 2 ? R.h : R.l, true);
    }
    gearSlab([s(-2.6, 4.6, 8.4), s(3, 4.6, 8), s(3.6, 9.6, 8), s(-2.6, 10, 8.6), s(1, 10, 0.6), s(2.4, 8, 3)], R, 0);
    prDot(s(1, 9.4, 5.6), PK(P.soul[1]));
  }
}

// Fallen, on his back: what still stands up from his shoulder.
function gearDown(P) {
  if (P.armour === 'hide') { prPart(); prArt(WOLF_SKULL.E, { ...P.chars.open, C: P.chars.open[0] }, -5, -11); }
  if (P.armour === 'plate') {
    for (const [x0, x1, y1] of [[-2, -5, -10], [0.5, 0.5, -13], [3, 8.5, -10]]) gearSpike({ x: x0, y: -5 }, { x: x1, y: y1 }, 1.8, P.ironR);
    gearSlab([{ x: -3.5, y: -3.5 }, { x: -1, y: -7 }, { x: 5.5, y: -7.5 }, { x: 8, y: -5 }, { x: 1, y: -1.5 }], P.ironR, 0);
    gearSlab([{ x: 2, y: -1.5 }, { x: 5, y: -5 }, { x: 10, y: -5 }, { x: 6, y: -1 }], P.ironR, 0);
  }
}

// What goes round his neck. under: the parts behind him, drawn before his body.
function gearCollar(P, B, under) {
  if (P.armour === 'hide') {
    // a mantle of burnt fur, open in front: long locks, black at the root and ashen at the tip
    const F = P.furR;
    for (let ring = 0; ring < 2; ring++) {
      for (let k = 0; k < 13 - ring; k++) {
        const a = (0.3 + 1.4 * (k + ring * 0.5) / 12) * Math.PI, ca = Math.cos(a), sa = Math.sin(a);
        if ((B.near(ca, sa) < -0.35) !== under) continue;
        const r = ring ? 0.72 : 1 + ((k * 7) % 5) * 0.06, drop = (k * 5) % 3;
        const root = B.at(ca * 2.4, sa * 4, 8.6 + ring), mid = B.at(ca * (ca < 0 ? 8.6 : 5) * r, sa * 9 * r, 8 + ring * 1.4), tip = B.at(ca * (ca < 0 ? 14 : 7.4) * r, sa * 12.4 * r, 1.4 + ring * 3.4 + drop);
        prPart(); prCap(root, mid, 1.4, 1.8, F, 0.6); prCap(mid, tip, 1.8, 0.5, F, 0.6);
        prLine({ x: lerp(mid.x, tip.x, 0.2), y: lerp(mid.y, tip.y, 0.2) }, tip, k % 2 ? F.l : F.m, true);
        prDot({ x: lerp(mid.x, tip.x, 0.7), y: lerp(mid.y, tip.y, 0.7) }, F.h); prDot(tip, F.h);
      }
    }
  } else if (P.armour === 'plate') {
    // a high collar of five pointed plates
    for (const k of [0, -1, 1, -2, 2]) {
      const a = Math.PI + k * 0.82, at = (q, r, u) => B.at(Math.cos(a + q) * 4.4 * r, Math.sin(a + q) * 6 * r, u);
      if ((B.near(Math.cos(a), Math.sin(a)) < 0.2) !== under) continue;
      gearSlab([at(-0.46, 1, 6.4), at(0.46, 1, 6.4), at(-0.4, 1.15, 10.4), at(0.4, 1.15, 10.4), at(0, 1.4, 14.4)], P.ironR);
    }
  }
}

// The torn cape of the Empty Helm. tail(sd): the cloth down one side of him, from his belt to the ground.
function gearCape(P, B, Q, tail, n) {
  const R = P.capeR(n), side = sd => {
    const t = tail(sd), a = B.p(-2.6, sd * 5, 7);
    return [a, ...t.map((q, i) => ({ x: q.x + (i ? (q.x - t[0].x) * 0.12 : 0) + B.x(-1.4, sd * (1 + i * 0.8)), g: q.g + B.g(-1.4, sd * (1 + i * 0.8)), u: Math.max(1, q.u - i * 0.7) }))];
  };
  const L = side(-1), Rt = side(1), k = L.length - 1, mid = L.map((q, i) => ({ x: (q.x + Rt[i].x) / 2, g: (q.g + Rt[i].g) / 2, u: (q.u + Rt[i].u) / 2 + (i ? 0.4 : 0) }));
  for (const edge of [L, Rt]) {
    const h0 = Q(edge[k]), h1 = Q(mid[k]), hem = [], on = (i, t) => Q({ x: lerp(edge[i].x, mid[i].x, t), g: lerp(edge[i].g, mid[i].g, t), u: lerp(edge[i].u, mid[i].u, t) });
    // long tears up from the hem
    for (let t = 1; t < 7; t++) hem.push({ x: lerp(h0.x, h1.x, t / 7), y: lerp(h0.y, h1.y, t / 7) + [0, -5, 0.6, -3, 1, -6, 0][t] });
    prPart(); prPoly([...edge.map(Q), ...hem, ...mid.slice().reverse().map(Q)], R, 0.5);
    for (const [t, col] of [[0.62, R.sep], [0.3, R.sep], [0.12, R.l]]) if (col !== R.l || edge === L) for (let i = 1; i < k; i++) prLine(on(i, t), on(i + 1, t), col, true);
  }
}

// The Empty Helm's horns: out from each temple, back, and up. at(forward, right, up): a point on his head,
// from the middle of it, which tips as it does. under: the ones that belong behind his head.
function gearHorns(P, at, c, n, under) {
  const R = P.ironR;
  for (const sd of [-1, 1]) {
    const near = n < -0.3 || c * sd > 0.5;
    if (near === under) continue;
    const q = [[1, 5, 0], [-2.6, 8.8, 1], [-7, 11, 5.4], [-8.8, 11, 11], [-6, 9.2, 15.6]].map(([f, o, u]) => at(f, sd * o, u));
    prPart(); prChain(q, [2.4, 2.3, 2, 1.4, 0.5], R, 0.8);
    for (let i = 0; i < 4; i++) { prLine({ x: q[i].x - 0.5, y: q[i].y - 0.8 }, { x: q[i + 1].x - 0.3, y: q[i + 1].y - 0.3 }, i > 2 ? R.h : R.l, true); if (i) prDot({ x: q[i].x + 0.6, y: q[i].y + 0.6 }, R.sep); }
    prDot(q[4], R.h);
  }
}

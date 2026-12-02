'use strict';
// Chiyo: her skeleton and how she is drawn. A tall, calm swordswoman in her twenties, in a pale pink kimono
// whose hem and long sleeves are dyed down into deep rose, as if dipped in dusk. Dark cherry boughs climb it.
// Almost everything about her is soft, so the few hard, dark things stand out:
//   the sash     near-black plum and gold, with one huge bow tied on a slant, like a blade over her left shoulder
//   the bough    a real, broken cherry branch through her hair, over her right ear
//   the sword    far too long for where she keeps it: up her left sleeve, out of sight
// Her hair is tied once, low on her neck, and turns the colour of petals at its ends.
//
// What paint() reads from opts.m:
//   sword   'home' (up her sleeve), 'pull' (part of the way out of it) or 'hand'
//   blink   0 open to 1 shut     gleam  0 to 1, light along the blade
//   blade   how much of the blade there is, from the hilt (1: all of it). The rest has gone into petals
//   bare    0 to 1: how far her kimono has slipped off her shoulders
//   loose   the cord is out of her hair          tied   it's round her right sleeve instead
//   ink     0 to 1: how brightly the branch tattooed across her shoulders glows, and how far its buds have opened
//   broke   which of her parts are broken: { branch, sleeve, guard }

const CH_POSE = {
  ...BRUTE_POSE, lean: 0.03, head: 0.06, hR: { f: 8, s: 19, u: -10.5 }, hL: { f: 10, s: -3.5, u: -12.5 },
  wy: 0.2, wp: -0.6, ry: 0.5, rp: -0.5, bf: 0, pull: 0, part: 0.1, open: 0,
  shrug: 0,   // how far her shoulders are raised (art pixels)
  // while it's partly up her sleeve: how far its point shows past the cuff (art pixels), and how much of its hilt is out
  past: 0, hilt: 1,
};
const CH_STAND = [[-1.5, 3.4], [2.6, -3]];
const CH_BLADE = 58;                                     // from her hand to its point
const CH_LV = [0, 0.14, 0.3, 0.48, 0.66, 0.84, 1];       // how far down the skirt each ring of points is
const CH_AROUND = 16;
// half as wide as the skirt is at each ring: to the sides, and to the front and back
const CH_WIDE = [5.6, 6, 6.3, 6.6, 7.6, 9.4, 12], CH_DEEP = [5.1, 5.9, 6.3, 6.6, 7.4, 9, 11.2];
const chLevel = (L, t) => { const q = t * 6, n = CH_LV.findIndex(v => v >= t), i = Math.max(1, n < 0 ? 6 : n), k = (t - CH_LV[i - 1]) / (CH_LV[i] - CH_LV[i - 1]); return q < 0 ? L[0] : lerp(L[i - 1], L[i], k); };

// The game's lens makes anything over about half brightness glow, and adds the glow back on top. On her
// that's nearly everything, so big pale areas would burn out to white. Her colours are written below as
// they should look in the end. This takes their brightness down first, by as much as the glow will add.
const CH_TOP = 0.7;                                      // how much is left of any brightness over 0.46
function chDim(hex, top = CH_TOP) {
  const c = hexRGB(hex), m = Math.max(...c) / 255 || 1, to = m < 0.46 ? m : 0.46 + (m - 0.46) * top;
  return rgbHex(c.map(v => v * to / m));
}

// where each loose lock starts on her head (forward, right, up), how long it is and half its width
const CH_LOCKS = [[-6, 3.6, -3.6, 52, 2.6], [-6, -3.6, -3.6, 47, 2.6], [-7.4, 1.6, -3, 60, 3], [-7.4, -1.6, -3, 55, 3], [-7.6, 0, -2, 64, 3], [-5, 5.2, -2.6, 43, 1.7], [-5, -5.2, -2.6, 39, 1.7], [-7.9, 2.6, 0.4, 56, 1.3], [-7.9, -0.8, 0.6, 67, 1.2], [-7, 4.4, -1, 49, 1.1]];

class ChRig extends Brute {
  setup() {
    super.setup();
    const sleeve = seed => new ChHang({ len: [30, 34, 36, 36], gap: [5.8, 6, 5.8], spread: 0.3, rows: 7, g: 520, air: 3.4, body: 1.04, seed, wide: 0.93, lean: 0.64 });
    this.hang = {
      slR: sleeve(0), slL: sleeve(2.4),
      lkR: new ChHang({ len: [17], rows: 5, g: 1300, air: 5, body: 1.06, seed: 1, wind: 2, most: 330, rise: 0.8, slack: 0.94 }), lkL: new ChHang({ len: [19], rows: 5, g: 1300, air: 5, body: 1.06, seed: 6, wind: 2, most: 330, rise: 0.8, slack: 0.94 }),
      obR: new ChHang({ len: [29, 31], gap: 4.6, rows: 7, g: 900, air: 3.6, body: 1.34, seed: 3, wind: 1, most: 600, slack: 0.92 }), obL: new ChHang({ len: [36, 34], gap: 4.6, rows: 7, g: 900, air: 3.6, body: 1.34, seed: 7, wind: 1, most: 600, slack: 0.92 }),
      pin: new ChHang({ len: [8, 6.5], gap: 1.6, rows: 4, g: 520, air: 2, body: 0, seed: 5, wind: 1.6 }),
    };
    // her loose hair. Each lock has its own length and timing, so they part and come together in the wind
    CH_LOCKS.forEach(([, , , len], i) => { this.hang['h' + i] = new ChHang({ len: [len], rows: 9, g: 980, air: 4, body: 1.22, seed: 4 + (i * 0.37) % 0.9, curl: 460, stiff: 0.4, wind: 2, most: 400, rise: 0.8, slack: 0.95 }); });
    this.spin = 0; this.was = null; this.sk = null;
  }
  reset(x, y, a) { super.reset(x, y, a); for (const k in this.hang) this.hang[k].n = null; this.sk = null; this.was = null; this.spin = 0; }

  // a point down the middle of one leg, from her waist (0) to the floor under her foot (1). It's worked out
  // once each step at 21 places, and looked up from those after that
  leg(J, i, t) {
    const L = this.legs, q = clamp(t, 0, 1) * 20, n = Math.min(19, q | 0), k = q - n, a = L[i][n], b = L[i][n + 1];
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, u: a.u + (b.u - a.u) * k };
  }
  legAt(J, i, t) {
    const [hp, kn, an] = J['l' + i], sd = i ? -1 : 1;
    if (t < 0.2) { const w = { x: J.O.x + (J.mU.x * 6 + J.mS.x * sd * 2) * AU, y: J.O.y + (J.mU.y * 6 + J.mS.y * sd * 2) * AU, u: J.O.u + (J.mU.u * 6 + J.mS.u * sd * 2) * AU }; return V.lerp(w, hp, t / 0.2); }
    const k = (t - 0.2) / 0.8;
    if (k < 0.5) return V.lerp(hp, kn, k * 2);
    return V.lerp(kn, { x: an.x, y: an.y, u: an.u - 2.4 * AU }, k * 2 - 1);
  }
  // where a point of her skirt hangs when nothing is moving. th: round from the front, to her right
  rest(J, t, th) {
    const R = this.leg(J, 0, t), L = this.leg(J, 1, t), c = Math.cos(th), s = Math.sin(th), flare = 1 + Math.min(0.95, Math.abs(this.spin) * 0.07) * t * t;
    const d = { x: J.bF.x * c + J.bS.x * s, y: J.bF.y * c + J.bS.y * s };
    const hx = (R.x - L.x) / 2, hy = (R.y - L.y) / 2, hl = Math.hypot(hx, hy), on = d.x * hx + d.y * hy, w = hl > 0.01 ? clamp(on / hl * 1.35, -1, 1) : 0;
    let r = Math.hypot(chLevel(CH_DEEP, t) * c, chLevel(CH_WIDE, t) * s) * AU - Math.abs(on) * 0.45;
    r = Math.max(3.2 * AU, r) * flare;
    // a short train behind her, along the floor
    const back = t > 0.55 ? Math.pow((t - 0.55) / 0.45, 2) * Math.pow(Math.max(0, -c), 1.6) : 0;
    r += back * 10 * AU;
    const gust = (0.62 + 0.38 * Math.sin(this.time * 1.3 + c * 0.8 + s * 0.5)) * Math.pow(t, 2.6) * 5.2 * AU;
    const bx = (J.bS.x * 0.8 - J.bF.x * 0.6) * gust, by = (J.bS.y * 0.8 - J.bF.y * 0.6) * gust;
    const k = (w + 1) / 2, lift = t > 0.8 ? (t - 0.8) / 0.2 * Math.max(0, c) ** 2 * 4.4 * AU : 0;
    return { x: (R.x + L.x) / 2 + hx * w + d.x * r + bx, y: (R.y + L.y) / 2 + hy * w + d.y * r + by, u: lerp(L.u, R.u, k) + lift * 0.7 - back * 0.8 * AU + (flare - 1) * t * t * 9 * AU };
  }

  // keeps a point of hanging cloth out of her body. k: how far out, as a share of how wide she is
  hit(J, p, k) {
    const top = J.O.u + 6 * AU;
    let x, y, r;
    if (p.u > top) {
      const q = clamp((p.u - J.O.u) / (J.chest.u - J.O.u), 0, 1), c = V.lerp(J.O, J.chest, q);
      if (p.u > J.chest.u + 5 * AU) return;
      x = c.x; y = c.y; r = 6.4 * AU * k;
    } else {
      const low = Math.min(J.l0[2].u, J.l1[2].u) - 2 * AU, t = clamp((top - p.u) / Math.max(1, top - low), 0, 1), R = this.leg(J, 0, t), L = this.leg(J, 1, t), hx = R.x - L.x, hy = R.y - L.y, l2 = hx * hx + hy * hy || 1;
      const q = clamp(((p.x - L.x) * hx + (p.y - L.y) * hy) / l2, 0, 1);
      x = L.x + hx * q; y = L.y + hy * q; r = chLevel(CH_WIDE, t) * AU * k;
    }
    const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy);
    if (d < r) { const m = d > 0.01 ? r / d : 0; if (m) { p.x = x + dx * m; p.y = y + dy * m; } else p.x = x + r; }
  }

  solve(dt) {
    this.sp.shU = 2 + (this.c.shrug || 0);
    super.solve(dt);
    const J = this.J, C = this.c, unit = v => { const l = Math.hypot(v.x, v.y, v.u) || 1; return { x: v.x / l, y: v.y / l, u: v.u / l }; };
    // the sword can be aimed from her body instead of her chest, so it stays level however she leans
    if (C.bf > 0.001) { const a = vdir([J.bF, Math.cos(C.rp) * Math.cos(C.ry)], [J.bS, Math.cos(C.rp) * Math.sin(C.ry)], [J.bU, Math.sin(C.rp)]); J.w = unit(vdir([J.w, 1 - C.bf], [a, C.bf])); }
    const fore = unit({ x: J.aL[2].x - J.aL[1].x, y: J.aL[2].y - J.aL[1].y, u: J.aL[2].u - J.aL[1].u });
    J.cuffL = { x: J.aL[2].x + fore.x * 0.6 * AU, y: J.aL[2].y + fore.y * 0.6 * AU, u: J.aL[2].u + fore.u * 0.6 * AU };
    // while it's coming out, it points back into the sleeve it's coming from
    if (C.pull > 0.001) {
      const h = J.aR[2], to = { x: J.cuffL.x - h.x, y: J.cuffL.y - h.y, u: J.cuffL.u - h.u }, l = Math.hypot(to.x, to.y, to.u) || 1;
      const b = l > 4 * AU ? unit(to) : vdir([fore, -1]);
      J.w = unit(vdir([J.w, 1 - C.pull], [b, C.pull]));
    }
    J.part = C.part; J.open = C.open; J.pull = C.pull; J.past = C.past; J.hilt = C.hilt;

    this.legs = [0, 1].map(i => Array.from({ length: 21 }, (_, n) => this.legAt(J, i, n / 20)));

    // how fast she's turning
    const a = Math.atan2(J.bF.y, J.bF.x), w = this.was === null ? 0 : angDiff(this.was, a) / dt;
    this.was = a; this.spin = chase(this.spin, clamp(w, -14, 14), 10, dt);

    // the skirt: every point is pulled toward where it would hang, more loosely lower down
    const n = CH_LV.length, rest = [];
    for (let r = 0; r < n; r++) for (let i = 0; i < CH_AROUND; i++) rest.push(this.rest(J, CH_LV[r], i / CH_AROUND * TAU));
    if (!this.sk) this.sk = rest.map(p => ({ ...p, vx: 0, vy: 0, vu: 0 }));
    for (let r = 0; r < n; r++) {
      const t = CH_LV[r], k = [0, 0, 1500, 620, 300, 165, 110][r] * (r > 2 ? 1 + 2.2 * (C.hurry || 0) : 1), c = 2 * 0.58 * Math.sqrt(k), far = (2 + t * (20 - 11 * (C.hurry || 0))) * AU;
      for (let i = 0; i < CH_AROUND; i++) {
        const p = this.sk[r * CH_AROUND + i], g = rest[r * CH_AROUND + i];
        if (!k) { p.x = g.x; p.y = g.y; p.u = g.u; continue; }
        const s = this.time * 1.1 + i * 0.5 - t;
        p.vx += ((g.x - p.x) * k - p.vx * c + Math.sin(s) * 70 * t * t) * dt; p.vy += ((g.y - p.y) * k - p.vy * c + Math.sin(s * 1.3) * 40 * t * t) * dt; p.vu += ((g.u - p.u) * k * 1.6 - p.vu * c * 1.3) * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.u += p.vu * dt;
        const ex = p.x - g.x, ey = p.y - g.y, eu = p.u - g.u, e = Math.hypot(ex, ey, eu);
        if (e > far) { const m = far / e; p.x = g.x + ex * m; p.y = g.y + ey * m; p.u = g.u + eu * m; }
        const R = this.leg(J, 0, t), L = this.leg(J, 1, t), hx = R.x - L.x, hy = R.y - L.y, l2 = hx * hx + hy * hy || 1, q = clamp(((p.x - L.x) * hx + (p.y - L.y) * hy) / l2, 0, 1), cx = L.x + hx * q, cy = L.y + hy * q;
        const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy) || 0.01, min = chLevel(CH_WIDE, t) * 0.7 * AU;
        if (d < min) { p.x = cx + dx / d * min; p.y = cy + dy / d * min; }
        p.u = Math.max(0.7 * AU, p.u);
      }
    }
    J.sk = this.sk.map(p => ({ x: p.x, y: p.y, u: p.u }));
    J.skC = CH_LV.map(t => V.lerp(this.leg(J, 0, t), this.leg(J, 1, t), 0.5));

    // everything that hangs from her
    const hit = (p, k) => this.hit(J, p, k), H = this.hang, ch = (f, s, u) => { const o = vdir([J.cF, f * AU], [J.cS, s * AU], [J.cU, u * AU]); return { x: J.chest.x + o.x, y: J.chest.y + o.y, u: J.chest.u + o.u }; };
    const hd = (f, s, u) => { const o = vdir([J.hF, f * AU], [J.hS, s * AU], [J.hU, u * AU]); return { x: J.head.x + o.x, y: J.head.y + o.y, u: J.head.u + o.u }; };
    for (const k of ['R', 'L']) { const [sh, el, ha] = J['a' + k]; H['sl' + k].step(dt, [V.lerp(sh, el, 0.66), el, V.lerp(el, ha, 0.5), V.lerp(el, ha, 0.97)], hit, this.time); }
    // the wind always comes from in front of her and to her left, so her hair streams out behind her and never over her face
    const blow = (k, up) => ({ x: (J.bS.x * 0.8 - J.bF.x * 0.6) * k, y: (J.bS.y * 0.8 - J.bF.y * 0.6) * k, u: up });
    CH_LOCKS.forEach(([f, s, u], i) => { H['h' + i].push = blow(1170 + (i % 4) * 26, 100); H['h' + i].step(dt, [hd(f, s, u)], hit, this.time); });
    H.lkR.push = H.lkL.push = blow(230, 0); H.obR.push = H.obL.push = blow(330, 30); H.slR.push = H.slL.push = blow(105, 0); H.pin.push = blow(170, 0);
    H.lkR.step(dt, [hd(-4.8, 6.4, -1.4)], hit, this.time); H.lkL.step(dt, [hd(-4.8, -6.4, -1.4)], hit, this.time);
    H.obR.step(dt, [ch(-9, 4.4, -7), ch(-9.4, 0.2, -7)], hit, this.time); H.obL.step(dt, [ch(-9.8, 0.6, -7), ch(-9.4, -3.8, -7)], hit, this.time);
    H.pin.step(dt, [hd(2, 9.4, 3.4), hd(0.2, 9.7, 3.6)], null, this.time);
    for (const k in H) J[k] = H[k].out();
  }
}

const CHIYO = KITS.chiyo = {
  name: 'Chiyo', box: [112, 166, 46], tilt: 0.5, burn: 1.1, flash: 0.25,
  rig: (x, y, a) => new ChRig(CHIYO.spec, x, y, a),
  spec: {
    hip: 43.5, spine: 17, neckF: 0.6, neckU: 5.3, headF: 1.2, headU: 11.8, shW: 6.9, shU: 2, hipW: 3.1, stance: 3.4,
    thigh: 20.6, shin: 20, upper: 14, fore: 13.6, lieH: 6, bob: 0, sway: 0.004, rate: 15, level: 0.85, knee: 1.2, ankle: 3.4, upright: 0.99, elbow: [-0.6, 0.3, -1],
    gait: { stride: 25, ext: 0.12, duty: 0.62, lift: 1.6, prompt: 1, trig: 2.4, min: 12 },
    pose: CH_POSE,
  },
  pal: {
    // the silk, from its own pale pink down to the deep rose it's dyed
    silk0: [['#6a4a8e', '#b585b6', '#e8acc2', '#f5bdc9', '#f9c8cd', '#fcd6d1', '#ffe8dc'], 'veil', 0],
    arm: [['#6a4a8e', '#b585b6', '#e8acc2', '#f5bdc9', '#f9c8cd', '#fcd6d1', '#ffe8dc'], 'veil', 0],
    silk1: [['#573c84', '#9c689f', '#d98bab', '#f0a3b7', '#f8b9c1', '#fdcdc9', '#ffe2d4'], 'veil', 0],
    silk2: [['#422d72', '#7c4889', '#bf6092', '#e27c9f', '#ef96a9', '#f6b1b3', '#fccfc3'], 'veil', 0],
    silk3: [['#2a1c54', '#56306f', '#8c3f78', '#b94f82', '#d8698d', '#e98a98', '#f4b0a6'], 'veil', 0],
    red: [['#2c0617', '#560c25', '#861732', '#b42a42', '#d64c56', '#f08a7e'], 'veil', 0],
    lining: [['#5a1736', '#8c2746', '#b83e58', '#d8626e', '#f0958f'], 'veil', 0],
    white: [['#8f7a92', '#c9b7c4', '#e9dbe0', '#f7ecea', '#fff8f2'], 'veil', 0],
    obi: [['#09050f', '#130a1b', '#21102a', '#34183c', '#522a52', '#7c4a70', '#b98aa2'], 'iron', 0],
    gold: [['#3a1b1a', '#7a4328', '#bd8143', '#e8b96c', '#ffe7b0'], 'bone', 0],
    cord: [['#4a0a20', '#8e1a34', '#cf3a50', '#f2767a', '#ffbfb2'], 'veil', 0],
    hair: [['#07040b', '#0f0717', '#190c23', '#2a1636', '#472850', '#7d4f7a', '#c796b4'], 'body', 0],
    hair1: [['#170820', '#301338', '#562452', '#864070', '#b5648e', '#dd94b0'], 'body', 0],
    hair2: [['#481d43', '#7c3d69', '#b4668e', '#dc8fab', '#f2b7c6', '#fddcdf'], 'body', 0],
    face: [['#dca09a', '#f0c2b4', '#fbdccf', '#ffe8dd', '#fff2ea'], 'body', 0],
    neck: [['#b98a90', '#dcb0a6', '#f2d2c2', '#fbe4d6', '#ffeee2', '#fff4ea'], 'body', 0],
    skin: [['#7c4258', '#b77482', '#e0a79b', '#f5cbb9', '#fbdccd', '#ffe9de'], 'body', 0],
    wrap: [['#8a7388', '#bfa9b4', '#e2d2d4', '#f3e8e2', '#fff6ee'], 'veil', 0],
    wood: [['#0d060b', '#1c0e15', '#341c24', '#583440', '#8a6068'], 'bone', 2],
    lacquer: [['#1c0812', '#3a0e1e', '#651a2e', '#9c3346', '#e08088'], 'iron', 0],
    steel: [['#2a2338', '#5a5270', '#958da8', '#c9c1d4', '#eee8f2', '#ffffff'], 'iron', 0],
  },
  light: { eye: '#ff9ab8', glow: '#ff8fb4', hot: '#ffe0ea' },

  paint(M, J, K, f) {
    const m = K.m, q = f.m, R = K.R, b = M.fr(J, 'b'), mid = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h');
    const O = M.L(J.O), chest = M.L(J.chest), head = M.L(J.head), neck = M.L(J.neck), up = { x: 0, y: 0, u: 1 }, none = { x: 0, y: 0, u: 0 };
    const way = (...t) => { let v = none; for (let i = 0; i < t.length; i += 2) v = M.add(v, t[i], t[i + 1]); return M.norm(v); };
    const grid = (L, cols) => { const rows = L.length / cols, G = []; for (let r = 0; r < rows; r++) G.push(Array.from({ length: cols }, (_, k) => M.L(L[k * rows + r]))); return G; };
    const silks = [m.silk0, m.silk1, m.silk2, m.silk3], isSilk = v => v === silks[0] || v === silks[1] || v === silks[2] || v === silks[3];
    // how far the dye has crept up the cloth, at v of the way down it. Its edge wanders, like ink in water
    const dye = (u, v, seed, from, to) => { const e = (v + (q.bare || 0) * 0.12 - from) / (to - from) + Math.sin(u * 9 + seed) * 0.07 + Math.sin(u * 23 + seed * 2) * 0.035; return silks[e < 0 ? 0 : e < 0.42 ? 1 : e < 0.8 ? 2 : 3]; };

    // ---- her feet: white socks on black lacquer, with a red strap
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, [, kn, an] = J['l' + i].map(M.L), tF = way(b.F, 1, b.S, sd * 0.12), fl = { x: an.x, y: an.y, u: an.u - 3.4 }, toe = M.add(fl, tF, 6), heel = M.add(fl, tF, -2);
      M.mass(M.mix(kn, an, 0.74), an, 1.9, 1.6, 'white', 0);
      for (const s of [-0.5, 0.5]) M.mass(M.add(M.add(heel, b.S, s), up, 2.5), M.add(M.add(M.add(fl, tF, 4.6), b.S, s), up, 2.5), 1.45, 1.35, 'white', 0);
      for (const s of [-1.6, -0.8, 0, 0.8, 1.6]) M.rod(M.add(M.add(heel, b.S, s), up, 0.6), M.add(M.add(toe, b.S, s * 0.7), up, 0.6), 'lacquer', 0.3, 0.2);
    }

    // ---- the skirt. ring(r, th) is a point on it, round from the front to her right
    const sk = J.sk.map(M.L), mids = J.skC.map(M.L), NA = CH_AROUND;
    const ringAt = (r, th) => { const k = ((th / TAU) % 1 + 1) % 1 * NA, i = Math.floor(k), at = n => sk[r * NA + ((i + n) % NA + NA) % NA]; return chCurve(at(-1), at(0), at(1), at(2), k - i); };
    const down = (th, t) => { let i = 1; while (i < CH_LV.length - 1 && CH_LV[i] < t) i++; const P = r => ringAt(clamp(r, 0, CH_LV.length - 1), th); return chCurve(P(i - 2), P(i - 1), P(i), P(i + 1), (t - CH_LV[i - 1]) / (CH_LV[i] - CH_LV[i - 1])); };
    const center = t => { let i = 1; while (i < CH_LV.length - 1 && CH_LV[i] < t) i++; return M.mix(mids[i - 1], mids[i], (t - CH_LV[i - 1]) / (CH_LV[i] - CH_LV[i - 1])); };
    // on a long, quick step her foot gets well past the hem. Then her shin shows, wrapped in the red robe
    for (let i = 0; i < 2; i++) {
      const [, kn, an] = J['l' + i].map(M.L), o = mids[6], dx = an.x - o.x, dy = an.y - o.y, d = Math.hypot(dx, dy) || 1;
      let hem = 0;
      for (let k = 0; k < NA; k++) { const p = sk[6 * NA + k]; hem = Math.max(hem, ((p.x - o.x) * dx + (p.y - o.y) * dy) / d); }
      if (d > hem + 1.5) M.mass(M.mix(kn, an, 0.3), M.mix(kn, an, 0.78), 2.4, 2, 'red', 0.3);
    }
    const part = J.part, edgeL = t => 0.5 - (0.42 + part) * Math.pow(t, 1.5), edgeR = t => -0.4 + (1.2 + part * 1.3) * Math.pow(t, 1.5);
    const ROWS = 11, COLS = 26, skirt = [];
    const fold = (th, t) => (Math.sin(th * 5 + 0.7) * 0.55 + Math.sin(th * 9 + 2.1) * 0.35) * t * t;
    for (let r = 0; r <= ROWS; r++) {
      const t = Math.pow(r / ROWS, 0.9), row = [], a0 = edgeL(t), a1 = edgeR(t) - TAU;
      for (let j = 0; j <= COLS; j++) {
        const th = lerp(a0, a1, j / COLS), p = down(th, t), o = center(t), dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || 1, under = j > COLS - 5 ? Math.min(0.8, (j - COLS + 5) * 0.3) : 0, k = (fold(th, t) * 1.1 - under) / d;
        row.push({ x: p.x + dx * k, y: p.y + dy * k, u: p.u });
      }
      skirt.push(row);
    }
    chSheet(skirt, {
      front: (u, v) => dye(u, v, 1, 0.56, 1.02), back: () => m.red, dark: 0.06, least: 0.3, knee: 0.53, con: 1.35,
      shade: (u, v) => fold(lerp(edgeL(v), edgeR(v) - TAU, u), v) * 0.2 - (u > 0.97 ? 0.1 : 0) - Math.max(0, 1 - v / 0.13) * 0.2,
    });
    // the red robe under it, which shows where it parts
    const inner = [];
    for (let r = 0; r <= 6; r++) { const t = 0.3 + r / 6 * 0.66, row = [], o = center(t); for (let j = 0; j <= 16; j++) { const p = down(-j / 16 * TAU, t); row.push({ ...M.mix(p, o, 0.2), u: p.u }); } inner.push(row); }
    chSheet(inner, { one: true, z: -1.6, front: (u, v) => (v > 0.965 ? m.white : m.red), shade: (u, v) => Math.sin(u * 60) * 0.06 - 0.04 });
    // its edge, and the padded roll along the hem
    for (let r = 0; r < ROWS; r++) { M.mass(skirt[r][0], skirt[r + 1][0], 0.5, 0.6, 'red', 0.5); }
    for (let j = 0; j < COLS; j++) M.mass(skirt[ROWS][j], skirt[ROWS][j + 1], 0.75, 0.75, 'red', 0.7);

    // ---- her body
    const bare = q.bare || 0, bared = bare > 0.3, broke = q.broke || {};
    for (const sd of [-1, 1]) {
      const [sh] = J[sd > 0 ? 'aR' : 'aL'].map(M.L);
      M.mass(c.at(chest, 0.5, sd * 2.4, -5), c.at(chest, 0.9, sd * 2.9, -1.2), bared ? 4.2 : 4.4, bared ? 4.3 : 4.5, bared ? 'wrap' : 'arm', 0.3);
      if (bared) M.mass(c.at(chest, -0.8, sd * 1.4, 1.6), M.add(sh, c.U, -0.6), 3.1, 2.7, 'neck', 0);
      else M.mass(c.at(chest, -0.8, sd * 1.4, 2.4), M.add(sh, c.U, -0.4), 3.5, 3.5, 'arm', 0.3);
    }
    if (bared) { M.mass(c.at(chest, -1.4, -2, -3), c.at(chest, -1.4, 2, -3), 4.7, 4.7, 'neck', 0); M.mass(c.at(chest, 1, -2.6, 1.2), c.at(chest, 1, 2.6, 1.2), 2.6, 2.6, 'neck', 0); }
    M.mass(c.at(chest, -0.2, 0, 1), neck, 3, 2.3, 'neck', 0);
    M.mass(neck, h.at(head, 1.5, 0, -4), 2.3, 2.4, 'neck', 0);
    M.mass(neck, h.at(head, -0.6, 0, -4), 2.3, 2.7, 'neck', 0);
    M.mass(c.at(chest, 2, 0, 1.6), c.at(chest, 3.2, 0, 0.4), 2.4, 1.7, 'neck', 0);
    // the collars: white, then red, then her kimono's own, left over right, and set well back from her neck
    const collars = [];
    if (bared) {
      // her kimono, slipped down: a soft roll of silk round her above the sash, lower behind her, and out to each sleeve
      const at = a => { const b0 = Math.max(0, -Math.cos(a)); return c.at(chest, Math.cos(a) * 6.7, Math.sin(a) * 7.3, lerp(3.4, -2.7 - b0 * 1.2 + Math.cos(a * 2) * 0.4, smooth(bare))); };
      for (let j = 0; j < 20; j++) {
        const a = j / 20 * TAU, z = (j + 1) / 20 * TAU, p0 = at(a), p1 = at(z);
        M.mass(M.add(p0, c.U, -1.4), M.add(p1, c.U, -1.4), 1.9, 1.9, 'arm', 0.3);
        M.mass(M.add(p0, c.U, 0.4), M.add(p1, c.U, 0.4), 0.95, 0.95, 'red', 0.4);
      }
      // the wrap round her chest
      const band = [];
      for (let r = 0; r <= 4; r++) { const k = r / 4; band.push(Array.from({ length: 17 }, (_, j) => { const a = -j / 16 * TAU, f = Math.max(0, Math.cos(a)); return c.at(chest, Math.cos(a) * (5.9 + f * f * (0.9 + 0.9 * Math.sin(Math.min(1, k * 1.5) * 1.57)) - (1 - f) * 0.4), Math.sin(a) * 7, lerp(1.9, -4.2, k)); })); }
      chSheet(band, { one: true, z: 1.5, front: () => m.wrap, shade: (u, v) => (Math.abs((v * 3 + Math.sin(u * TAU * 2) * 0.35 + 8) % 1 - 0.5) < 0.17 ? -0.2 : 0.1) });
    } else for (const sd of [1, -1]) {
      const over = sd < 0 ? 0.7 : 0, line = (o, fw) => [c.at(chest, -5.4 - o * 0.5, 0, 4.4 - o * 0.5), c.at(chest, -4 - o * 0.2, sd * (3.2 + o * 0.6), 4.9 - o * 0.4), c.at(chest, -0.2, sd * (3.7 + o * 0.9), 3.9 - o * 0.3), c.at(chest, 3.2 + fw, sd * (2.4 + o * 0.9), 1.7 - o * 0.4), c.at(chest, 5.2 + fw, -sd * 0.3, -1.2 - o * 1.1), c.at(chest, 5.8 + fw, -sd * (2.2 - o * 0.4), -3.8 - o * 0.6)];
      const W = line(0, over), E = line(1.2, over + 0.2), S = line(2.5, over);
      for (let i = 0; i < 5; i++) { M.mass(S[i], S[i + 1], 1.25, 1.25, 'arm', 0.3); M.mass(W[i], W[i + 1], 0.8, 0.8, 'white', 0); }
      collars.push([sd, W, E]);
    }

    // ---- the sash
    const ring = (p, fr, wide, deep, n = 18) => Array.from({ length: n + 1 }, (_, j) => { const a = -j / n * TAU; return fr.at(p, Math.cos(a) * deep, Math.sin(a) * wide, 0); });
    const lo = mid.at(O, 0.1, 0, 4), hi = c.at(chest, 0.5, 0, -2.7), sash = [];
    for (let r = 0; r <= 5; r++) { const k = r / 5; sash.push(ring(M.mix(hi, lo, k), k < 0.5 ? c : mid, 6.5 - Math.sin(k * 3.1) * 0.25, 6 - k * 0.2)); }
    chSheet(sash, { one: true, front: (u, v) => (v < 0.1 || (v > 0.84 && v < 0.94) ? m.gold : m.obi), gloss: 0.3, shade: (u, v) => (v > 0.12 && v < 0.82 && Math.abs((u * 24 + v * 3) % 2 - 1) < 0.22 ? 0.12 : 0) });
    const top = ring(hi, c, 6.2, 5.8), cordRing = ring(M.mix(hi, lo, 0.5), c, 6.9, 6.4);
    for (let j = 0; j < 18; j++) { M.mass(top[j], top[j + 1], 0.8, 0.8, 'cord', 0.6); M.mass(cordRing[j], cordRing[j + 1], 0.62, 0.62, 'cord', 0.8); }
    const clasp = M.add(M.mix(hi, lo, 0.5), c.F, 6.9);
    M.ball(clasp, 1.2, 'gold', 1.4);
    for (const s of [-1, 1]) M.mass(M.add(clasp, c.S, s * 0.9), M.add(M.add(clasp, c.S, s * 1.8), c.U, -4.6), 0.6, 0.5, 'cord', 0.6);

    // its bow: two full, soft loops low on her back, one a little higher than the other
    const knot = c.at(chest, -8, 0, -5.4), bn = c.F, be = way(c.U, 1, c.F, -0.1);
    for (const [dir, len, rise] of [[1, 12, -0.3], [-1, 13.5, 0.5]]) for (const layer of [1, -1]) {
      const bd = way(c.S, dir, c.U, rise, c.F, -0.3), bw = M.norm(M.cross(bn, bd)), G = [];
      for (let r = 0; r <= 6; r++) {
        const k = r / 6, w = lerp(1.6, 5, Math.sin(Math.min(1, k * 1.25) * 1.57)) * (k > 0.8 ? 1 - (k - 0.8) * 0.6 : 1), row = [];
        for (let j = 0; j <= 5; j++) { const e = j / 5 * 2 - 1, bulge = (Math.sin(Math.PI * Math.min(1, k * 0.85 + 0.15)) * 1.5 + 0.3) * (1 - e * e * 0.65) * layer, pleat = Math.cos(e * 7) * 0.35 * (1 - k * 0.5); row.push(M.add(M.add(M.add(M.add(knot, bd, 1 + k * len), bw, e * w), bn, bulge + pleat - 0.5 - k * 0.6), up, -k * k * 2.4)); }
        G.push(row);
      }
      chSheet(G, { out: -layer, front: (u, v) => (u < 0.12 || u > 0.88 ? m.gold : m.obi), back: () => m.red, gloss: 0.3, con: 1.2, shade: (u, v) => Math.cos((u * 2 - 1) * 7) * 0.09 * (1 - v * 0.4) + (Math.abs((u * 5 + v * 7) % 2 - 1) < 0.16 ? 0.12 : 0) });
    }
    M.mass(M.add(knot, be, -1.5), M.add(knot, be, 1.5), 2.7, 2.7, 'obi', 1.3);
    M.mass(M.add(M.add(knot, be, -1.6), bn, -2.3), M.add(M.add(knot, be, 1.6), bn, -2.3), 0.8, 0.8, 'cord');
    // and its two long ends
    for (const k of ['obR', 'obL']) chSheet(chFine(grid(J[k], 2), 10, 4), { out: -1, front: (u, v) => (u < 0.14 || u > 0.86 || (v > 0.86 && v < 0.91) ? m.gold : v >= 0.91 ? m.red : m.obi), back: () => m.red, gloss: 0.26, shade: (u, v) => (Math.abs((u * 3 + v * 12) % 2 - 1) < 0.16 ? 0.13 : 0) });

    for (const k of ['obR', 'obL']) { const G = grid(J[k], 2), L = G.map(r => M.mix(r[0], r[1], 0.5)); for (let i = 0; i < 10; i++) M.mass(chAlong(L, i / 10), chAlong(L, (i + 1) / 10), 0.75, 0.75, i > 8 ? 'red' : 'obi', 0.5); }

    // ---- arms and the long sleeves. Each sleeve is two layers with her arm between them, open at the wrist
    const marks = [];
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const [sh, el, ha] = J['a' + k].map(M.L), fore = M.norm(M.sub(ha, el)), cuff = M.mix(el, ha, 0.9);
      if (bared) {
        // bare to halfway down her upper arm, where the sleeve begins
        const low = M.mix(sh, el, 0.5);
        M.mass(sh, M.mix(sh, el, 0.7), 2.5, 2.2, 'neck', 0);
        if (!(q.tied && sd > 0)) { M.mass(low, el, 3.5, 3.2, 'arm', 0.4); M.mass(low, M.mix(low, el, 0.12), 3.2, 3.3, 'red', 0.4); }
        M.mass(c.at(chest, -2.4, sd * 6.6, -3.6), low, 1.8, 2, 'arm', 0.3);
      } else M.mass(sh, el, 3.4, 3.2, 'arm', 0.4);
      if (q.tied && sd > 0) {
        // tied back: the silk is bunched high on her arm under the cord, and the rest of that arm is bare
        const a = M.mix(sh, el, bared ? 0.45 : 0.2), z = M.mix(sh, el, 0.86), d = M.norm(M.sub(el, sh));
        M.mass(a, z, 3.5, 3.9, 'arm', 0.4); M.mass(z, M.add(z, d, 0.8), 3.7, 3.2, 'red', 0.4);
        const t = M.mix(a, z, 0.5), out = M.norm(M.cross(d, c.F)), back = M.norm(M.cross(d, out));
        for (let j = 0; j < 10; j++) { const r = n => { const w = n / 10 * TAU; return M.add(M.add(t, out, Math.cos(w) * 3.9), back, Math.sin(w) * 3.9); }; M.mass(r(j), r(j + 1), 0.75, 0.75, 'cord', 0.9); }
        for (const k of [0, 1]) { const e = M.add(M.add(t, c.S, 3.6), c.F, k ? -2.4 : 0.8); M.mass(e, M.add(M.add(e, up, -6 + k * 1.6), c.F, k ? -1.4 : 0.5), 0.75, 0.6, 'cord', 0.8); }
        M.mass(M.add(t, c.F, -2.6), M.add(M.add(t, c.F, -5), up, -6.4), 2.5, 1.5, 'silk2', 0.3);
        M.mass(el, M.mix(el, ha, 0.95), 2, 1.5, 'neck', 0); M.mass(M.mix(sh, el, 0.8), el, 2.2, 2.1, 'neck', 0);
      } else {
      M.mass(el, cuff, 3.2, 3.5, 'arm', 0.4);
      M.mass(M.mix(el, ha, 0.84), M.add(cuff, fore, 0.1), 2.9, 2.6, 'red', 0.4);
      M.mass(M.mix(el, ha, 0.86), M.add(cuff, fore, 0.5), 2.1, 1.9, 'white', 0.3);
      const G = chFine(grid(J['sl' + k], 4), 10, 8), n = G.map((row, r) => row.map((p, j) => M.norm(M.cross(M.sub(row[Math.min(8, j + 1)], row[Math.max(0, j - 1)]), M.sub(G[Math.min(10, r + 1)][j], G[Math.max(0, r - 1)][j])))));
      // rounded at the bottom corners
      const torn = broke.sleeve && sd < 0;
      const corner = (u, v) => { if (torn && v > 0.5 + Math.sin(u * 17) * 0.07 + Math.sin(u * 41 + 1) * 0.05 + u * 0.12) return true; const e = Math.min(u, 1 - u) * 16, l = (1 - v) * 34, rr = u > 0.5 ? 5 : 3; return e < rr && l < rr && Math.hypot(rr - e, rr - l) > rr; };
      // seen edge on, the two layers stand further apart, so a sleeve never thins to a ribbon
      const vl = Math.hypot(1, MO.T), edge = n.map(row => clamp(1 - row.reduce((t, p) => t + Math.abs(p.y + p.u * MO.T), 0) / 9 / vl * 1.9, 0, 1));
      const full = edge.map((e, r) => ((edge[Math.max(0, r - 1)] + e * 2 + edge[Math.min(10, r + 1)]) / 4) * 3.2 * Math.min(1, r / 3));
      for (const layer of [1, -1]) {
        const P = G.map((row, r) => row.map((p, j) => { const v = r / 10, u = j / 8; return M.add(p, n[r][j], layer * ((u > 0.9 ? 0.06 : 0.2) + Math.pow(1 - v, 3) * 1.9 * (1 - u * 0.6) + (Math.sin(v * 2.8) * 1.1 + full[r]) * Math.sin(Math.PI * u))); }));
        chSheet(P, {
          out: layer, front: (u, v) => (corner(u, v) ? 0 : u > 0.965 ? m.silk2 : dye(u * 0.5, v, sd * 3, 0.46, 1.04)), back: (u, v) => (corner(u, v) ? 0 : m.lining), least: 0.34, gloss: 0.04, knee: 0.56, con: 1.3,
          shade: (u, v) => Math.sin(u * 11 + v * 2 + sd) * 0.1 * v + Math.sin(u * 5 - v * 3) * 0.04 - 0.05 * v,
        });
        for (const [u, v, r, t] of [[0.34, 0.5, 2.5, 0], [0.7, 0.66, 3, 0.5], [0.36, 0.8, 3, 0.25], [0.76, 0.88, 2, 0.75], [0.62, 0.36, 1.9, 0.5]]) { if (torn && v > 0.5) continue; const a = chAlong(P[Math.round(v * 10)], u); marks.push([a, M.norm(M.add(none, n[Math.round(v * 10)][Math.round(u * 8)], layer)), r, t + (layer < 0 ? 0.5 : 0)]); }
      }
      }
      // her hand
      if (J.open > 0.5 && sd > 0) {
        // held out, palm up
        const pF = way(fore, 1, b.F, 0.3), pS = M.norm(M.cross(pF, up));
        M.mass(M.add(ha, fore, -0.6), M.add(ha, pF, 2.2), 1.3, 1.5, 'face', 0);
        for (let i = -1; i <= 1; i++) M.mass(M.add(M.add(ha, pF, 2.4), pS, i * 0.9), M.add(M.add(M.add(ha, pF, 5.8 - Math.abs(i) * 0.6), pS, i * 1.5), up, 0.9), 0.62, 0.55, 'face', 0);
        M.mass(M.add(M.add(ha, pF, 0.6), pS, -sd * 1.1), M.add(M.add(M.add(ha, pF, 1.8), pS, -sd * 2.2), up, 0.9), 0.6, 0.5, 'skin', 0.2);
      } else if (sd > 0 && q.sword !== 'home') {
        M.mass(M.add(ha, fore, -1.4), ha, 1.3, 1.5, 'skin', 0.2); M.ball(M.add(ha, fore, 0.5), 1.6, 'skin', 0.2);
      } else {
        const d = way(fore, 1, up, -0.3);
        M.mass(M.add(ha, fore, -1.2), M.add(ha, d, 1.3), 1.15, 1.25, 'skin', 0.2);
        M.mass(M.add(ha, d, 1.3), M.add(ha, d, 3.8), 0.95, 0.6, 'skin', 0.2);
        M.mass(M.add(M.add(ha, d, 0.4), c.F, 0.9), M.add(M.add(ha, d, 2), c.F, 1.7), 0.55, 0.5, 'skin', 0.2);
      }
    }

    // ---- her head. H is a point on it, from its middle
    const HZ = 1.17, H = (fw, s, u) => h.at(head, fw * HZ, s * HZ, u * HZ + 0.7), hm = (p, r, o, z, mat, gl) => M.mass(p, o, r * HZ, z * HZ, mat, gl);
    hm(H(0.9, 0, 0.8), 4.4, H(1.9, 0, -3.4), 1.9, 'face', 0);
    hm(H(-1.7, 0, 2), 6.5, H(-2.8, 0, -0.2), 5.9, 'hair', 0.35);
    hm(H(0.9, 0, 4), 4, H(-1.6, 0, 4), 4.4, 'hair', 0.35);
    hm(H(-3, 0, -2), 4.8, H(-6, 0, -6), 2.2, 'hair', 0.35);
    // a point on the surface of her hair, s to her right and u up, out from it by `o`
    const on = (s, u, o = 0) => { const r = 7 + o, z = r * r - s * s - (u - 1.4) * (u - 1.4); return H(-0.7 + Math.sqrt(Math.max(0.5, z)), s, u); };
    const lock = (pts, r0, r1, mat = 'hair', gl = 0.45) => { for (let i = 0; i < pts.length - 1; i++) { const n = pts.length - 1; M.mass(pts[i], pts[i + 1], lerp(r0, r1, i / n), lerp(r0, r1, (i + 1) / n), mat, gl); } };
    // her fringe sweeps out both ways from a parting over her left eye, and leaves her face clear
    const px = -1.9;
    for (const [s, u, r] of [[5.3, 1.7, 1.4], [4.2, 2.8, 1.4], [2.7, 1.7, 1.3], [1, 3.3, 1.3], [-0.5, 2.6, 1], [-3.3, 2.7, 1.3], [-4.4, 2.5, 1.3], [-5.4, 1.6, 1.4]]) {
      const k = s > px ? 1 : -1, a = on(px + k * 0.4, 5.8), m1 = on(lerp(px, s, 0.5), 6.4 - Math.abs(s - px) * 0.1, 0.2), m2 = on(lerp(px, s, 0.86), lerp(6.2, u, 0.6), 0.3);
      lock([a, m1, m2, on(s, u, 0.1)], r, 0.55);
    }
    for (const sd of [-1, 1]) lock([on(px + sd * 0.4, 5.8), on(sd * 3.6, 5.2, 0.1), H(1.4, sd * 5.5, 3.6), H(0, sd * 6.1, 0.4)], 1.6, 1);
    // swept back over her ears, to where it's tied
    for (const sd of [-1, 1]) for (const [u, r] of [[3.6, 2.3], [-0.4, 2]]) lock([H(u > 0 ? 0 : -1.6, sd * 4.9, u + 0.6), H(-1.4, sd * 6.1, u - 0.4), H(-5, sd * 4.4, u - 1.4), H(-7.6, sd * 1, 0.4)], r, r * 0.8);
    // long locks behind each ear, clear of her neck from the side
    for (const [k, sd] of [['lkR', 1], ['lkL', -1]]) {
      const L = J[k].map(M.L);
      lock([H(-1.6, sd * 5.4, 2.6), H(-2.9, sd * 5.9, 0.4), L[0]], 1.2, 1.3);
      for (let i = 0; i < 8; i++) { const t = i / 8, r = n => (1.35 - n * 0.95); M.mass(chAlong(L, t), chAlong(L, t + 0.125), r(t), r(t + 0.125), t < 0.4 ? 'hair' : t < 0.7 ? 'hair1' : 'hair2', 0.4); }
    }
    // and the rest of it, loose: long locks that taper to a point, with a few thin strands between them
    const tie = H(-8, 0, 0.4);
    CH_LOCKS.forEach(([, , , , w], n) => {
      const L = J['h' + n].map(M.L), root = M.mix(L[0], H(-3, 0, 0), 0.3), pts = [root, ...L];
      const hairAt = t => (t < 0.8 ? m.hair : t < 0.93 ? m.hair1 : m.hair2);
      chLock(pts, t => w * (0.9 + 0.35 * Math.sin(Math.min(1, t * 3) * 1.57)) * Math.pow(Math.max(0, 1 - t), 0.74) + 0.22, {
        z: n > 6 ? 1.4 : n > 4 ? 0.8 : 0, n: 18, gloss: 0, front: (u, v) => hairAt(v + n % 2 * 0.03),
        // thin strands of light along it, and a soft band of shine round the back of her head
        shade: (u, v) => -0.2 + (Math.abs((u * 2.6 + n * 0.37 + Math.sin(v * 3 + n) * 0.22) % 1 - 0.5) < 0.17 && v > 0.1 ? 0.17 : 0) + 0.18 * Math.exp(-Math.pow((v - 0.27 - (n % 3) * 0.03) / 0.06, 2)),
      });
    });
    if (!q.loose) M.mass(M.add(tie, h.S, -1.3), M.add(tie, h.S, 1.3), 2, 2, 'cord', 0.9);
    if (!q.loose) for (const s of [-1, 1]) { const e = M.add(M.add(tie, h.S, s * 5.2), h.U, 1.8); M.mass(M.add(tie, h.F, -1), e, 0.7, 1.5, 'cord', 0.7); M.mass(M.add(tie, h.F, -1.4), M.add(M.add(tie, h.S, s * 3.4), up, -6.5), 0.7, 0.6, 'cord', 0.7); }
    if (CH_LOOK.face === 'mask') for (const sd of [-1, 1]) lock([H(2.6, sd * 5.5, -0.2), H(-1.2, sd * 7.1, 0.3), H(-5, sd * 5.9, 0.6), tie], 0.55, 0.55, 'cord', 1);
    if (CH_LOOK.face === 'mask') { const a = H(0.6, -7.4, 0.1), b = M.add(a, up, -3.4); M.ball(a, 0.95, 'gold', 1.2); M.mass(a, b, 0.5, 0.6, 'cord', 1); M.mass(b, M.add(b, up, -5), 0.8, 1.15, 'cord', 1); }
    // the cherry bough: dark wood, pushed through from behind, and sweeping up past her crown
    const bough = [H(-4.6, 4.8, 0.4), H(-1.4, 6.8, 2.6), H(-0.4, 7.9, 6), H(-1.6, 9, 9.6), H(-3.6, 9.8, 12)];
    lock(broke.branch ? bough.slice(0, 3) : bough, 0.95, broke.branch ? 0.8 : 0.5, 'wood', 1);
    if (!broke.branch) lock([bough[2], H(1.6, 9.8, 7.8), H(2.4, 11.4, 8.4)], 0.6, 0.5, 'wood', 1); if (!broke.branch) lock([bough[3], H(-0.6, 11.4, 11)], 0.55, 0.5, 'wood', 1); lock([bough[1], H(-4.6, 9.6, 5)], 0.6, 0.5, 'wood', 1);

    // ---- the sword
    const hand = M.L(J.aR[2]);
    const blade = q.blade === undefined ? 1 : q.blade;
    if (q.sword === 'hand') CH_sword(M, hand, M.norm(M.D(J.w)), c.S, CH_BLADE * blade, 1, broke.guard);
    else if (q.sword === 'pull') CH_sword(M, hand, M.norm(M.D(J.w)), c.S, blade < 0.5 ? 0 : Math.min(CH_BLADE, J.past + Math.hypot(...['x', 'y', 'u'].map(n => hand[n] - M.L(J.cuffL)[n]))), J.hilt, broke.guard);
    M.flush();

    // ==== what goes on last

    const { SW } = PR, tone = (list, top = 0.8) => list.map(v => PK(chDim(v, top)));
    // a pixel, but only over some materials. z: how far in front of it something has to be to hide it
    const put = (X, Y, col, ok, z = null) => { const x = X - PR.ox, y = Y - PR.oy; if (x < 1 || y < 1 || x >= PR.w - 1 || y >= PR.h - 1) return; const i = y * SW + x; if (SC.m[i] && ok(SC.m[i]) && (z === null || Math.abs(SC.z[i] - z) < 4.5)) PR.col[i] = col; };
    // the red and white edges of her collars
    const bodice = v => v === m.arm || v === m.white || v === m.skin || v === m.neck, WHITE = PK(chDim('#fff6f0', 0.8)), CREAM = PK(chDim('#e4d2d8')), CRIM = PK('#c8324a');
    for (const [sd, W, E] of collars) for (let i = 1; i < 5; i++) for (const [L, col] of [[E, CRIM], [W, sd < 0 ? WHITE : CREAM]]) {
      if (sd > 0 && i > 3) continue;                    // (the right side tucks in under the left)
      const a = M.Q(L[i]), z = M.Q(L[i + 1]), k = Math.max(1, Math.ceil(Math.max(Math.abs(z.x - a.x), Math.abs(z.y - a.y))));
      for (let j = 0; j <= k; j++) put(Math.floor(lerp(a.x, z.x, j / k)), Math.floor(lerp(a.y, z.y, j / k)), col, bodice, lerp(a.z, z.z, j / k) + 0.5);
    }
    // the pattern: pale blossoms on the dyed part, and rose ones higher up
    const PALE = tone(['#c8455e', '#f4b6c6', '#ffe9e6'], 0.72), ROSE = tone(['#8e2248', '#c65480', '#e58fa8']), DIM = tone(['#b03a5c', '#d690a8', '#e6b4c2']);
    const bloom = (p, n, r, turn) => {
      const fc = M.face(n);
      if (fc < 0.12) return;
      const s = M.Q(p), X = Math.floor(s.x), Y = Math.floor(s.y), i = (Y - PR.oy) * SW + X - PR.ox;
      if (!isSilk(SC.m[i])) return;
      const pal = SC.m[i] === silks[0] ? ROSE : SC.v[i] < 0.34 ? DIM : PALE;
      for (const [dx, dy, t] of chStamp(r, Math.min(1, 0.35 + fc * 0.85))) put(X + dx, Y + dy, pal[t], isSilk, s.z);
    };
    const onSkirt = (th, t) => { const p = down(th, t), o = center(t), d = M.norm({ x: p.x - o.x, y: p.y - o.y, u: 0 }); return [M.add(p, d, 0.6 + fold(th, t) * 1.1), d]; };
    // boughs climb from the hem, up her left side and round the back
    const twig = (L, col) => { for (let i = 0; i < L.length - 1; i++) { const [a, n] = onSkirt(...L[i]), [z] = onSkirt(...L[i + 1]); if (M.face(n) > 0) { const s = M.Q(a), e = M.Q(z), k = Math.max(1, Math.ceil(Math.max(Math.abs(e.x - s.x), Math.abs(e.y - s.y)))); for (let j = 0; j <= k; j++) put(Math.floor(lerp(s.x, e.x, j / k)), Math.floor(lerp(s.y, e.y, j / k)), col, isSilk, lerp(s.z, e.z, j / k)); } } };
    const BARK = PK('#54203f'), BARK2 = PK('#8a4468');
    twig([[-0.5, 1], [-0.72, 0.9], [-0.7, 0.8], [-0.95, 0.68], [-0.9, 0.56], [-1.15, 0.42]], BARK); twig([[-0.7, 0.8], [-0.4, 0.7], [-0.36, 0.62]], BARK2); twig([[-0.95, 0.68], [-1.4, 0.6]], BARK2);
    twig([[2.5, 1], [2.75, 0.88], [2.6, 0.76], [2.9, 0.6], [2.8, 0.46]], BARK); twig([[2.6, 0.76], [2.2, 0.66]], BARK2); twig([[1.3, 1], [1.45, 0.86], [1.3, 0.76]], BARK);
    for (const [th, t, r, turn] of [[-0.36, 0.6, 2.4, 0], [-0.95, 0.67, 2.5, 0.5], [-0.6, 0.83, 3.1, 0.25], [-1.15, 0.41, 2, 0.75], [-1.42, 0.59, 2, 0], [-1.3, 0.86, 3, 0.5], [-0.2, 0.92, 2.2, 0.75], [1.3, 0.75, 2.5, 0.5], [1.75, 0.89, 3, 0.25], [2.2, 0.65, 2.4, 0], [2.65, 0.84, 3.1, 0.5], [2.9, 0.58, 2.4, 0.25], [3.4, 0.86, 3, 0], [3.15, 0.95, 2, 0.6], [4.1, 0.74, 2.3, 0.5], [4.35, 0.9, 3, 0.2], [2.8, 0.45, 1.9, 0.5], [-0.82, 0.95, 3.1, 0.1], [-0.42, 0.73, 2.9, 0.4], [-1.05, 0.79, 2.6, 0.9], [-1.6, 0.95, 3, 0.3], [-1.45, 0.73, 2.4, 0.6], [0.95, 0.92, 2.9, 0.15], [1.15, 0.62, 2, 0.5], [0.8, 0.8, 2.1, 0.7], [2, 0.95, 3, 0.8], [2.4, 0.93, 2.5, 0.35], [3.7, 0.95, 2.9, 0.1], [4, 0.6, 2, 0.45]]) bloom(...onSkirt(th, t), r, turn);
    for (const k of marks) bloom(...k);
    // a few loose petals, falling down the pale silk
    for (const [th, t] of [[0.2, 0.34], [-0.5, 0.45], [1.1, 0.5], [0.9, 0.36], [-1.5, 0.3], [2.3, 0.4], [3.4, 0.5], [3.9, 0.36], [4.5, 0.52]]) { const [p, n] = onSkirt(th, t); if (M.face(n) > 0.3) { const s = M.Q(p), X = Math.floor(s.x), Y = Math.floor(s.y); put(X, Y, ROSE[2], isSilk, s.z); put(X + 1, Y + 1, ROSE[1], isSilk, s.z); } }

    // the cherry branch across her shoulders and upper back. Its buds glow, and open as she uses her power
    if (bared) {
      const INK = PK('#1c0c1c'), INK2 = PK('#3c2038'), ink = q.ink || 0, skin = v => v === m.neck;
      const HOT = [PK('#5c1030'), PK('#c8284c'), PK('#ff5c7c'), PK('#ffc4cc')];
      const back = (s, u) => c.at(chest, -5.9 + Math.abs(s) * 0.17 + Math.max(0, u - 1) * 0.6, s, u), draw = (L, col, z = 2) => {
        for (let i = 0; i < L.length - 1; i++) { const a = M.Q(L[i]), e = M.Q(L[i + 1]), k = Math.max(1, Math.ceil(Math.max(Math.abs(e.x - a.x), Math.abs(e.y - a.y)))); for (let j = 0; j <= k; j++) put(Math.floor(lerp(a.x, e.x, j / k)), Math.floor(lerp(a.y, e.y, j / k)), col, skin, lerp(a.z, e.z, j / k) + z); }
      };
      const [shR, elR] = J.aR.map(M.L), [shL, elL] = J.aL.map(M.L), onArm = (sh, el, k, f, sd) => M.add(M.add(M.add(M.mix(sh, el, k), c.F, f), c.S, sd * 1.8), c.U, 1.2);
      const buds = [];
      if (M.face(c.F) < 0.25) {
        draw([back(-7, 1.6), back(-4.6, 0.2), back(-2, 0.9), back(0.6, -0.8), back(3.4, 0.6), back(7, 1.8)], INK); draw([back(-2, 0.9), back(-1.2, 2.8), back(0.4, 3.6)], INK2); draw([back(0.6, -0.8), back(0.2, -2.6)], INK2); draw([back(-4.6, 0.2), back(-4.8, -1.8)], INK2); draw([back(3.4, 0.6), back(3.2, -1.6)], INK2);
        buds.push(back(0.6, 3.5), back(-3.2, 1.6), back(0.2, -2.5), back(2, 0.9), back(5, 1.5), back(-5.6, -1.2), back(3.6, -1.8));
      }
      for (const [sh, el, sd] of [[shR, elR, 1], [shL, elL, -1]]) {
        draw([M.add(sh, c.U, 2.2), onArm(sh, el, 0.15, 0.6, sd), onArm(sh, el, 0.34, 1.6, sd), onArm(sh, el, 0.48, 0.4, sd)], INK, 4); draw([onArm(sh, el, 0.2, 1, sd), c.at(chest, 2.6, sd * 5.4, 2.6), c.at(chest, 3.4, sd * 4.2, 2.2)], INK2, 4);
        buds.push(onArm(sh, el, 0.3, 1.5, sd), c.at(chest, 3, sd * 5, 2.8));
      }
      buds.forEach((p, i) => {
        if (!M.seen(p, 2.6)) return;
        const s = M.Q(p), X = Math.floor(s.x), Y = Math.floor(s.y), k = clamp(ink * 1.5 - (i % 4) * 0.12, 0, 1), col = HOT[k > 0.7 ? 3 : k > 0.4 ? 2 : 1];
        put(X, Y, col, skin, s.z + 4); if (k > 0.25) { put(X + 1, Y, HOT[k > 0.6 ? 2 : 1], skin, s.z + 4); put(X, Y + 1, HOT[1], skin, s.z + 4); }
        if (k > 0.55) { put(X - 1, Y, HOT[2], skin, s.z + 4); put(X, Y - 1, HOT[2], skin, s.z + 4); }
        if (k > 0.3) M.glow(p, 3.4, 0.3 * k, '#ff3c64');
      });
    }

    // strands that follow the way it's combed, and a band of light round it
    const hairs = v => v === m.hair, SHEEN = tone(['#4c2c56', '#8d5886', '#d7a0bd']), DARK = PK('#0c0613');
    for (let k = 0; k < 15; k++) {
      const a = (k + 0.5) / 15 * TAU;
      let last = null;
      for (let j = 0; j < 7; j++) {
        const e = 1.35 - j * 0.22, n = way(h.F, Math.cos(a) * Math.cos(e), h.S, Math.sin(a) * Math.cos(e), h.U, Math.sin(e)), p = M.add(H(-0.9, 0, 1.6), n, 8.1);
        if (last && M.face(n) > 0.2 && Math.cos(a) < 0.55) { const s0 = M.Q(last), s1 = M.Q(p); put(Math.floor(s0.x), Math.floor(s0.y), DARK, hairs); put(Math.floor((s0.x + s1.x) / 2), Math.floor((s0.y + s1.y) / 2), DARK, hairs); }
        last = p;
      }
    }
    for (let k = 0; k < 64; k++) {
      const a = k / 64 * TAU, n = way(h.F, Math.cos(a) * 0.74, h.S, Math.sin(a) * 0.74, h.U, 0.67), l = -n.x * 0.5 + n.u * 0.6 + n.y * 0.1, tooth = [0, 1, 2, 1][(k >> 1) % 4];
      if (M.face(n) < 0.3 || l < 0.22) continue;
      const s = M.Q(M.add(H(-0.9, 0, 1.6), n, 7.9)), X = Math.floor(s.x), Y = Math.floor(s.y);
      put(X, Y, SHEEN[l > 0.48 ? 2 : 1], hairs); put(X, Y + 1, SHEEN[l > 0.48 && tooth ? 1 : 0], hairs); if (tooth > 1) put(X, Y + 2, SHEEN[0], hairs);
    }

    CH_face(M, K, H, h, q);

    // blossoms on the bough, and two strings of petals hanging from it
    const petal = tone(['#a83458', '#f08ca8', '#ffd3dc', '#fff3f2']);
    if (!broke.branch) for (const L of grid(J.pin, 2)[0].map((_, n) => grid(J.pin, 2).map(r => r[n]))) for (let i = 0; i < 6; i++) M.dot(chAlong(L, (i + 0.5) / 6), i % 2 ? petal[1] : petal[3], 4);
    for (const [p, r, t] of [[bough[4], 2.2, 0], [H(2.4, 11.4, 8.4), 2.4, 0.5], [H(-0.6, 11.4, 11), 1.9, 0.25], [H(0.8, 7.6, 2.9), 3.1, 0.2], [H(-1.8, 8, 5.4), 2.3, 0.6], [H(-4.6, 9.8, 5), 1.9, 0]]) {
      if (broke.branch && r !== 1.9 && r !== 3.1) continue;
      const s = M.Q(p), X = Math.floor(s.x), Y = Math.floor(s.y);
      if (!M.seen(p, 3)) continue;
      for (const [dx, dy, k] of chStamp(r, 1)) { const x = X + dx - PR.ox, y = Y + dy - PR.oy, i = y * SW + x; if (x < 1 || y < 1 || x >= PR.w - 1 || y >= PR.h - 1 || (SC.m[i] && SC.z[i] > s.z + 3)) continue; PR.col[i] = k === 0 ? petal[0] : k === 1 ? petal[1] : dx + dy > 1 ? petal[2] : petal[3]; PR.id[i] = PR.cur; }
    }
    // the clasp on her sash is a little silver blossom
    if (M.face(c.F) > 0.1 && M.seen(clasp, 2.4)) { const s = M.Q(clasp); for (const [dx, dy, k] of chStamp(1.9, M.face(c.F) > 0.6 ? 1 : 0.7)) put(Math.floor(s.x) + dx, Math.floor(s.y) + dy, k ? PALE[2] : PALE[0], () => true, s.z); }
    if (q.gleam > 0.02 && q.sword !== 'home' && blade > 0.9) {
      const d = M.norm(M.D(J.w)), cuff = M.L(J.cuffL), out = q.sword === 'pull' ? Math.min(CH_BLADE, Math.hypot(hand.x - cuff.x, hand.y - cuff.y, hand.u - cuff.u)) : CH_BLADE, p = M.add(hand, d, lerp(5, out, q.gleam));
      if (out > 9) M.glow(p, 4.5, 0.42 * Math.sin(q.gleam * Math.PI), K.C.hot);
    }
  },
};

for (const n in CHIYO.pal) CHIYO.pal[n][0] = CHIYO.pal[n][0].map(c => chDim(c, n === 'steel' || n === 'gold' ? 0.8 : CH_TOP));

// What she wears on her face, drawn by hand from six angles: facing the viewer, then turned a little further right each time,
// to just past side on. Facing left, they're mirrored. Her hair is in 3D, and falls in front wherever it's nearer.
//   s skin   n under her nose   d shadow   b brow   e lashes   w white of the eye   h dark of the iris
//   i light of the iris   l the light in her eye   r q lips   H the hair that frames her face
// CH_LOOK.face: 'paint' is her white makeup, which the user chose. 'mask' is the smooth porcelain mask they
// compared it with, kept as an option. Her bare face is in _backup/chiyo-v2.
//   for the mask   m porcelain   p its shaded rim   x the dark gap behind the rim   c red paint   g the glint of her eye in the slit
//   for the makeup   s the white of it   c red at the corners of her eyes   y a trace of warmth on her cheeks
//   k a rose eyelid   x inside her mouth
// shade: the game's glow brightens pale colours a great deal, so she starts out this much darker than she was painted
const CH_LOOK = { face: 'paint', shade: 0.24 };
const CH_FACES = {
  mask: [
    ['HHHHHHmHHHHHH', 'HHHHHmmmHHHHH', 'HHHbbmmmbbHHH', 'HHmmmmmmmmmHH', 'HcmmmmmmmmmcH', 'HmcccmmmcccmH', 'HmegemmmegemH', 'HmmmmmmmmmmmH', 'HHpmmmmmmmpHH', 'H.pmmmpmmmp.H', '..pmmrrrmmp..', '...pmmrmmp...', '....ppppp....'],
    ['HHHHHHHmHHHHH', 'HHHHHHmmmHHHH', 'HHHHbbmmmbbHH', 'HHHmmmmmmmmmH', 'HHcmmmmmmmmcH', 'HHmcccmmmccmH', 'HHmegemmmgemH', 'HHpmmmmmmmmmH', 'HHpmmmmmmmmm.', 'H.xpmmmpmmm..', '..xpmmrrrm...', '...xpmmrmm...', '....xpppp....'],
    ['HHHHHHHHmHHH.', 'HHHHHHHmmmHH.', 'HHHHHbbmmbbH.', 'HHHmmmmmmmmH.', 'HHcmmmmmmmm..', 'HHmcccmmmcc..', 'HHmegemmmge..', 'HHpmmmmmmmm..', 'Hxpmmmmmmmm..', '.xpmmmmmpm...', '..xpmmmrrm...', '...xpmmmm....', '....xppp.....'],
    ['HHHHHHHHHH...', 'HHHHHHHHHm...', 'HHHHHHHbbm...', 'HHHHHHmmmm...', 'HHHHcmmmmm...', 'HHHHmcccmm...', 'HHHHmegemm...', 'HHHxpmmmmm...', 'HHxpmmmmmmm..', '..xpmmmmmp...', '...xpmmmrr...', '....xpmmm....', '.....xpp.....'],
    ['HHHHHHHHH....', 'HHHHHHHHHm...', 'HHHHHHHHbm...', 'HHHHHHHmmm...', 'HHHHHHcmmm...', 'HHHHHHmccm...', 'HHHHHHmgem...', 'HHHHHxpmmm...', 'HHHsxpmmmmm..', '..ssxpmmmm...', '...sxpmmmr...', '.....xpmm....', '......xp.....'],
    ['.............', '.............', '........pm...', '......sxpm...', '......sxpm...', '......sxpm...', '......sxpm...', '......sxpm...', '......sxpm...', '.......spm...', '........p....', '.............', '.............'],
  ],
  paint: [
    ['HHHHHHsHHHHHH', 'HHHHHHssHHHHH', 'HHHHssssHHHHH', 'HHHbbsssbbHHH', 'HcssssssssscH', 'HceeessseeecH', 'HchlhssshlhcH', 'HssiisssiissH', 'HsyyssnssyysH', '..sssrrrsss..', '..ssssqssss..', '...sssssss...', '.....sss.....'],
    ['HHHHHHHsHHHHH', 'HHHHHHHssHHHH', 'HHHHHssssHHHH', 'HHHHbbsssbbHH', 'HHcsssssssscH', 'HHceeessseecH', 'HHchlhssslhcH', 'HHssiisssissH', 'HssyysssnsysH', '..ssssrrrss..', '..sssssqsss..', '....ssssss...', '......sss....'],
    ['HHHHHHHHsHHH.', 'HHHHHHHsssHH.', 'HHHHHHssssHH.', 'HHHHbbbssbbH.', 'HHcssssssss..', 'HHceeesssee..', 'HHchlhssshl..', 'HHssiisssis..', 'HHssyysssns..', '..sssssrrss..', '..ssssssqs...', '....ssssss...', '......sss....'],
    ['HHHHHHHHHH...', 'HHHHHHHHHs...', 'HHHHHHHHss...', 'HHHHHHHbbs...', 'HHHHcsssss...', 'HHHHceeess...', 'HHHHchlhss...', 'HHHsssiiss...', 'HHHssyyssss..', '...sssssrr...', '...sssssqs...', '....ssssss...', '......sss....'],
    ['HHHHHHHHH....', 'HHHHHHHHHH...', 'HHHHHHHHss...', 'HHHHHHHbbs...', 'HHHHHHcsss...', 'HHHHHceees...', 'HHHHHsswhs...', 'HHHHHsswis...', 'HHHssyysssn..', '...ssssssr...', '..dssssssq...', '..ddsssss....', '.....dss.....'],
    ['.............', '.............', '......ssss...', '......ssss...', '......ssss...', '......ssse...', '......ssss...', '......ssss...', '.....sssss...', '.....sssss...', '....dssss....', '.....dss.....', '.............'],
  ],
};
const CH_EYE = 6;                                        // which row the middle of her eyes is on
const CH_FACE = Object.fromEntries(Object.entries({ c: '#d8334f', y: '#ffe2dc', k: '#f6a9b4', x: '#4a0d22', s: '#fff1ec', n: '#e9c3c0', d: '#dcb9c6', b: '#b98295', e: '#2a0e22', w: '#fffaf6', h: '#64163f', i: '#e4648f', r: '#c01f3e', q: '#ee8b97', j: '#f6a5ad', l: '#ffd9e6', H: '#1b0d26' }).map(([k, v]) => [k, PK(chDim(v, k === 'w' ? 0.85 : CH_TOP))]));
const CH_MASK = Object.fromEntries(Object.entries({ m: '#fff6f0', p: '#cdb6d2', d: '#d3bdd6', c: '#d8334f', r: '#b81a38', x: '#35152f', e: '#1d0a1c', g: '#ff6f9c', b: '#a58aa8', s: '#e9b3a6', H: '#1b0d26' }).map(([k, v]) => [k, PK(chDim(v, CH_TOP))]));
const CH_NECK = PK(chDim('#9c5a6c')), CH_NECK2 = PK(chDim('#cf9390'));
// Her expressions. Each changes a few pixels of the drawing for that angle, so all of them work as she turns.
//   calm     nothing changed              smile    the corners of her mouth lift
//   joy      smiling with her eyes shut   soft     looking down, her brows raised in the middle
//   fierce   brows down toward her nose, and her eyes narrowed
//   shout    fierce brows and an open mouth
const CH_BROW = 3, CH_LASH = 5, CH_LIPS = 9, CH_MADE = {};
function chMood(n, mood, shut) {
  const key = n + mood + shut;
  if (CH_MADE[key]) return CH_MADE[key];
  const G = CH_FACES.paint[n].map(r => [...r]), eye = t => 'whil'.includes(t), skin = t => t === 's' || t === 'y', iris = [[...G[CH_EYE]], [...G[CH_EYE + 1]]], lash = [...G[CH_LASH]];
  const lips = G[CH_LIPS].flatMap((t, c) => (t === 'r' ? [c] : [])), mid = lips.length ? lips.reduce((a, b) => a + b) / lips.length : 9;
  // each brow, as the columns it covers, and which of those is nearest her nose
  const brows = []; G[CH_BROW].forEach((t, c) => { if (t === 'b') { const l = brows[brows.length - 1]; if (l && l[l.length - 1] === c - 1) l.push(c); else brows.push([c]); } });
  const brow = (to, inner) => { for (const b of brows) { const near = b.reduce((x, c) => (Math.abs(c - mid) < Math.abs(x - mid) ? c : x)); for (const c of b) { const r = c === near ? inner : to; if (r === CH_BROW) continue; G[CH_BROW][c] = 's'; if (skin(G[r][c]) || G[r][c] === 'H') G[r][c] = 'b'; } } };
  const each = f => { for (let c = 0; c < 13; c++) if (eye(iris[0][c]) || eye(iris[1][c])) f(c); };
  if (shut && mood !== 'joy') {
    // lashes curve along the bottom of her eye, up to their outer corner, and her brows come down a little
    for (let c = 0; c < 13; c++) { if (eye(iris[0][c]) || eye(iris[1][c])) { if (lash[c] === 'e') G[CH_LASH][c] = 'k'; G[CH_EYE][c] = 's'; G[CH_EYE + 1][c] = 'e'; } else if (lash[c] === 'e') { G[CH_LASH][c] = 's'; G[CH_EYE][c] = 'e'; } }
    brow(CH_BROW + 1, CH_BROW + 1);
  } else if (mood === 'joy') {
    // two happy arches
    const cols = []; each(c => cols.push(c));
    each(c => { const side = !cols.includes(c - 1) || !cols.includes(c + 1); G[CH_LASH][c] = 's'; G[CH_EYE][c] = side ? 's' : 'e'; G[CH_EYE + 1][c] = side ? 'e' : 's'; });
  } else if (mood === 'soft') {
    each(c => { if (lash[c] === 'e') G[CH_LASH][c] = 'k'; G[CH_EYE][c] = 'e'; if (eye(iris[1][c])) G[CH_EYE + 1][c] = 'h'; });
    brow(CH_BROW, CH_BROW - 1);
  } else if (mood === 'fierce' || mood === 'shout') {
    if (mood === 'fierce') each(c => { if (eye(iris[1][c])) G[CH_EYE + 1][c] = 's'; });
    brow(CH_BROW, CH_BROW + 1);
    // her lips pressed into a firm line
    G[CH_LIPS + 1] = G[CH_LIPS + 1].map(t => (t === 'q' ? 's' : t));
  }
  if ((mood === 'smile' || mood === 'joy') && lips.length) {
    for (const c of [lips[0] - 1, lips[lips.length - 1] + 1]) if (skin(G[CH_LIPS - 1][c]) && skin(G[CH_LIPS][c])) G[CH_LIPS - 1][c] = 'j';
  }
  if (mood === 'shout') for (const c of lips) {
    // open, with the corners of her lower lip rounded off
    const side = lips.length > 2 && (c === lips[0] || c === lips[lips.length - 1]);
    G[CH_LIPS + 1][c] = side ? 'r' : 'x'; if (!side) G[CH_LIPS + 2][c] = 'r';
  }
  return (CH_MADE[key] = G);
}
function CH_face(M, K, H, h, q) {
  const { SW } = PR, mask = CH_LOOK.face === 'mask', C = mask ? CH_MASK : CH_FACE, yaw = Math.atan2(h.F.x, h.F.y), n = Math.round(Math.abs(yaw) / (Math.PI / 8)), flip = yaw < 0 ? -1 : 1, closed = (q.blink || 0) > 0.5;
  if (!CH_FACES.paint[n]) return;
  const base = CH_FACES[CH_LOOK.face][n], map = mask ? base : chMood(n, CH_LOOK.mood || q.mood || 'calm', closed), eyes = t => 'ewhilgck'.includes(t);
  const mid = M.Q(H(0.6, 0, -0.6)), X = Math.floor(mid.x + h.F.x * 3.1), Y = Math.round(M.Q(H(5, 0, -0.6)).y - 0.5), m = K.m, hair = v => v === m.hair || v === m.hair1 || v === m.hair2;
  // (from the side, her face also shows over the hair at her temple, or it covers her eye)
  map.forEach((row, r) => {
    for (let c = 0; c < 13; c++) {
      let t = row[c];
      if (t === '.') continue;
      if (closed && t === 'g') t = 'e';
      const x = X + (c - 6) * flip - PR.ox, y = Y + r - CH_EYE - PR.oy, i = y * SW + x, dx = x + PR.ox + 0.5 - mid.x, dy = (r - CH_EYE) * 0.7;
      if (x < 1 || y < 1 || x >= PR.w - 1 || y >= PR.h - 1) continue;
      const z = mid.z + 0.95 * Math.sqrt(Math.max(0, 40 - dx * dx - dy * dy)) + (n === 3 || n === 4 ? 4 : -0.4), was = SC.m[i];
      // her eyes and lashes always show over her own hair
      if (was && was !== m.face && was !== m.neck && SC.z[i] > z && !((eyes(t) || eyes(base[r][c])) && hair(was) && SC.z[i] < z + 7)) continue;
      // her hair casts a thin shadow on her skin
      if ((t === 's' || t === 'm') && r < CH_EYE - 1 && hair(SC.m[i - SW]) && SC.z[i - SW] > z) t = 'd';
      // her own hair already lies over it there, with its own shine
      if (t === 'H' && hair(was)) continue;
      PR.col[i] = C[t]; PR.id[i] = PR.cur; SC.m[i] = t === 'H' ? m.hair : m.face; SC.z[i] = z;
    }
  });
  // the shadow her jaw casts on her neck, so the two don't run together
  for (let x = X - 7 - PR.ox; x <= X + 7 - PR.ox; x++) for (let y = Y + 2 - PR.oy; y < Y + 12 - PR.oy; y++) {
    const i = y * SW + x;
    if (x > 0 && y > 2 && x < PR.w - 1 && y < PR.h - 1 && SC.m[i] === m.neck) { let near = 9;
      for (let k = 1; k < 5 && near > 8; k++) for (let e = -k; e <= k; e++) if (y - k > 0 && SC.m[i - SW * k + e] === m.face) near = Math.min(near, k);
      if (near < 2) PR.col[i] = CH_NECK; else if (near < 3) PR.col[i] = CH_NECK2; }
  }
}

// Her sword: long, slim and gently curved. Only as much of it is drawn as is out of her sleeve: the blade
// as far as `to`, and a share of the hilt.
function CH_sword(M, hand, d, side, to, hilt = 1, plain = false) {
  const n0 = M.cross(d, side), n = Math.hypot(n0.x, n0.y, n0.u) < 0.2 ? M.norm(M.cross(d, { x: 0, y: 0, u: 1 })) : M.norm(n0), e = M.norm(M.cross(n, d));
  const bend = x => Math.pow(Math.max(0, x) / CH_BLADE, 2) * -4.2, at = (x, w = 0, z = 0) => M.add(M.add(M.add(hand, d, x), e, w + bend(x)), n, z);
  // the hilt: black, bound with red, with a gold blossom for a guard
  const end = lerp(2.5, -9.5, hilt);
  if (hilt < 0.04) return;
  M.mass(at(end), at(3), 0.95, 0.95, 'lacquer', 1);
  for (let x = -8; x < 2.5; x += 2.2) if (x > end) M.rod(at(x, -0.9, 0.6), at(x + 1.1, 0.9, 0.6), 'cord', 0.62, 1.2);
  if (hilt > 0.9) M.ball(at(-10), 1.15, 'gold', 1.2);
  if (plain && hilt > 0.35) M.ball(at(3.4), 1.2, 'gold', 0.6);
  if (!plain && hilt > 0.35) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; M.ball(at(3.4, Math.cos(a) * 1.9, Math.sin(a) * 1.9), 1, 'gold', 1.2); }
  if (to < 6) return;
  const q0 = M.Q(at(10)), q1 = M.Q(at(20)), qe = M.Q(at(10, 1.15)), ql = Math.hypot(q1.x - q0.x, q1.y - q0.y) || 1, flat = Math.abs((q1.x - q0.x) * (qe.y - q0.y) - (q1.y - q0.y) * (qe.x - q0.x)) / ql > 0.62;
  const N = 10, w = x => (x > CH_BLADE - 6 ? 1.15 * Math.max(0.05, (CH_BLADE - x) / 6) : 1.15);
  for (let i = 0; i < N; i++) {
    const a = lerp(4.4, to, i / N), z = lerp(4.4, to, (i + 1) / N);
    M.poly([at(a, -1.15), at(z, -w(z)), at(z, w(z)), at(a, w(a))], 'steel', { self: true, b: 0.62 });
    M.poly([at(a, 0, -0.6), at(z, 0, -0.5), at(z, 0, 0.5), at(a, 0, 0.6)], 'steel', { self: true, b: 0.7 });
    M.rod(at(a, w(a), 0), at(z, w(z), 0), 'steel', 0.95, flat ? 0.9 : 1.6);
    if (flat) M.rod(at(a, -w(a), 0), at(z, -w(z), 0), 'steel', 0.32, 0.7);
  }
}

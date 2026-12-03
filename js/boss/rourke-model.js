'use strict';
// Rourke, the D-rank exam: his skeleton and how he's drawn. A dead gunslinger from the user's second reference
// picture (2026-12-02): a dark skull under a wide, torn hat with two curling horns, two burning violet eyes, a ragged
// crimson shawl over his shoulders, a long black duster torn to rags, spiked iron vambraces, chains hanging from
// his belt, violet fire licking round his boots, and two huge hand cannons with spiked, skull-marked frames.
// Near-black and dark plum with rare highlights; crimson cloth; violet for his eyes and his fire. Brass stays
// for what hurts (rounds, muzzle flashes, warnings). Build A ("Revenant") of the six the user was shown.
// The concept, its viewer and its history are in tools/rourke/.
//
// What paint() reads from opts.m:
//   gR, gL   what each hand holds: 'gun' (default), 'none' (open gauntlet) or 'fist'
//   fused    0 to 1: both guns forced together into one (only drawn at 1)
//   charge   0 to 1: light gathering in the big gun's mouth
//   hatUp    0 to 1: his hat lifted off his head in his left hand
//   mood     mad (default), cackle, shout   blink 0 or 1
//   broke    { hat, gunR, gunL }: parts the hunter has broken (a horn snapped off; a cannon's spikes gone and its frame split)

const RK_POSE = {
  ...BRUTE_POSE, lean: 0.04, head: 0.06, hR: { f: 2, s: 11, u: -20 }, hL: { f: 2, s: -11, u: -20 }, wy: 0, wp: -1.3, vy: 0, vp: -1.3,
  shrug: 0,   // shoulders raised (art pixels)
};
const RK_BARREL = 13;                                   // from his hand to a pistol's mouth, before scaling by RK_GUN
const RK_BIG = 30;                                      // the fused gun, from between his hands to its mouth
const RK_LOOK = {};
const RK_GUN = 2.6;                                     // his hand cannons: this many times a plain revolver
const RK_GK = RK_GUN / 2.1;                             // (how much bigger than they were first made: the fused gun and a dropped one grow with them)

// his build: spec is his skeleton; bulk, how thick his body and limbs are; armour 1 (2 would add pauldrons);
// digi, legs that bend back like a beast's; coat, the duster's length
const RK_BASE = {
  hip: 38, spine: 18, neckF: 1, neckU: 4.4, headF: 0.6, headU: 6.2, shW: 8.6, shU: 0.8, hipW: 3.6, stance: 4.8,
  thigh: 18, shin: 17.5, upper: 13.2, fore: 12.4, lieH: 6, bob: 1, sway: 0.02, rate: 15, level: 0.75, knee: 1.2, ankle: 3, upright: 0.99,
  elbow: [-0.75, 0.12, -0.9], lean: 0,
  gait: { stride: 31, ext: 0.1, duty: 0.62, lift: 2.6, prompt: 1, trig: 2.4, min: 12 },
};
const RK_V = { name: 'Revenant', bulk: 1, armour: 1, digi: false, coat: 1, gun: 2.1, head: 1 };


const rkDim = (hex, top = 0.74) => chDim(hex, top);
const RK_COAT_N = 11, RK_COAT_A = Array.from({ length: RK_COAT_N }, (_, j) => lerp(-2.55, 2.55, j / (RK_COAT_N - 1)));
const RK_SHAWL_N = 13, RK_SHAWL_A = Array.from({ length: RK_SHAWL_N }, (_, j) => lerp(-2.75, 2.75, j / (RK_SHAWL_N - 1)));

class RkRig extends Brute {
  setup() {
    super.setup();
    const V = RK_V, s = this.sp;
    this.coat = new ChHang({ len: RK_COAT_A.map(a => (s.hip + 7) * V.coat - Math.abs(a) * 1.6), gap: 3.8 * V.bulk, spread: 1.3, rows: 9, g: 760, air: 2.6, body: 1, seed: 1.3, wind: 0.6, most: 700, wide: 0.95, slack: 0.9, lean: 0.62, stiff: 0.35 });
    this.shawl = new ChHang({ len: RK_SHAWL_A.map(a => lerp(26, 12, Math.abs(a) / 2.75) * (0.85 + V.bulk * 0.15)), gap: 2.6 * (s.shW / 8.6), spread: 1.5, rows: 7, g: 700, air: 3, body: 1, seed: 2.7, wind: 1.1, most: 700, wide: 0.9, slack: 0.9, lean: 0.5, stiff: 0.3 });
  }
  reset(x, y, a) { super.reset(x, y, a); this.coat.n = null; this.shawl.n = null; }
  solve(dt) {
    this.sp.shU = 0.8 + (RK_V.shrug || 0) + (this.c.shrug || 0);
    super.solve(dt);
    const J = this.J, s = this.sp, V = RK_V, B = V.bulk;
    // knees: forward like a man's, or back like a beast's
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, [hp, , an] = J['l' + i], pole = V.digi ? vdir([J.bF, -1], [J.bS, sd * 0.85], [J.bU, -0.05]) : vdir([J.bF, 1], [J.bS, sd * 0.1], [J.bU, 0.12]);
      const l = ik2(hp, an, s.thigh * AU, s.shin * AU, pole);
      J['l' + i] = [hp, l.mid, l.end];
    }
    const keep = (p, a, b, r) => { const dx = b.x - a.x, dy = b.y - a.y, du = b.u - a.u, l2 = dx * dx + dy * dy + du * du || 1, t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy + (p.u - a.u) * du) / l2, 0, 1), cx = a.x + dx * t, cy = a.y + dy * t, ex = p.x - cx, ey = p.y - cy, e = Math.hypot(ex, ey); if (e < r && Math.abs(p.u - (a.u + du * t)) < r * 2) { const m = e > 0.01 ? r / e : 0; if (m) { p.x = cx + ex * m; p.y = cy + ey * m; } } };
    const v = Math.hypot(this.vx || 0, this.vy || 0), push = { x: -(this.vx || 0) * 0.9, y: -(this.vy || 0) * 0.9, u: v * 0.25 };
    // the duster's skirt, hung round his hips and kept out of his legs and body
    const at = a => { const o = vdir([J.mF, -Math.cos(a) * 7.2 * B], [J.mS, Math.sin(a) * (s.hipW + 4.6) * B], [J.mU, 4.6]); return { x: J.O.x + o.x * AU, y: J.O.y + o.y * AU, u: J.O.u + o.u * AU }; };
    const hit = p => {
      keep(p, J.O, J.chest, 7.4 * B * AU);
      for (let i = 0; i < 2; i++) { const [hp, kn, an] = J['l' + i]; keep(p, hp, kn, 4.2 * B * AU); keep(p, kn, an, 3.3 * B * AU); }
      p.u = Math.max(0.6 * AU, p.u);
    };
    this.coat.push = push; this.coat.step(dt, RK_COAT_A.map(at), hit, this.time); J.coat = this.coat.out();
    // the shawl, round his shoulders and over them, longest down his back; kept off his chest and arms
    const at2 = a => { const o = vdir([J.cF, -Math.cos(a) * 4.8 * B + 0.8], [J.cS, Math.sin(a) * (s.shW + 2.6)], [J.cU, 4.4 - Math.abs(Math.sin(a)) * 0.4]); return { x: J.chest.x + o.x * AU, y: J.chest.y + o.y * AU, u: J.chest.u + o.u * AU }; };
    const hit2 = p => {
      keep(p, J.O, J.chest, 7 * B * AU);
      for (const k of ['aR', 'aL']) { const [sh, el] = J[k]; keep(p, sh, el, 3.6 * B * AU); }
      p.u = Math.max(0.6 * AU, p.u);
    };
    this.shawl.push = push; this.shawl.step(dt, RK_SHAWL_A.map(at2), hit2, this.time); J.shawl = this.shawl.out();
  }
}

const ROURKE = KITS.rourke = {
  name: 'Rourke', box: [176, 176, 64], tilt: 0.5, burn: 1.1, flash: 0.25,
  rig: (x, y, a) => new RkRig(ROURKE.spec, x, y, a),
  spec: { ...RK_BASE, pose: RK_POSE },
  pal: {
    coat: [['#09070a', '#110d12', '#1a1419', '#251c23', '#33272f', '#4a3842', '#6e5660'], 'veil', 4],
    lining: [['#1a0507', '#2e080c', '#4a0e14', '#6a161c', '#8c2226'], 'veil', 4],
    shawl: [['#1c0507', '#330a0d', '#521216', '#741c1e', '#962a28', '#b23c34'], 'veil', 4],
    under: [['#0c0608', '#160a0d', '#221013', '#30181a'], 'veil', 4],
    pants: [['#09080b', '#121016', '#1b1820', '#26222c', '#35303c'], 'veil', 4],
    boot: [['#060508', '#0e0c10', '#18151b', '#241f28', '#352e3a', '#54485a'], 'iron', 0],
    leather: [['#110c09', '#211812', '#33251b', '#473427', '#5f4634', '#7c5d45'], 'body', 1],
    iron: [['#08070a', '#121016', '#1e1a22', '#2c2732', '#3e3846', '#5a5264', '#8a8098'], 'iron', 6],
    bone: [['#2a2226', '#443a3e', '#62565a', '#857a7e', '#a89ca0', '#cabec2'], 'bone', 2],
    horn: [['#0a0809', '#16121a', '#241e28', '#342c38', '#4a4050', '#6a5e70'], 'bone', 0],
    void: [['#020103', '#040206', '#07040a'], 'body', 9],
    hat: [['#070609', '#0f0c12', '#17121a', '#211a24', '#2e2430', '#433440', '#62505e'], 'veil', 4],
    flame: [['#2a0848', '#5014a0', '#8a30e0', '#c07cff', '#ecd2ff'], 'fire', 9],
    gold: [['#2e1a08', '#6a4214', '#ad7a26', '#e2b04e', '#ffe08e', '#fff6d0'], 'bone', 0],
    gun: [['#100e14', '#1e1b25', '#302b39', '#474052', '#655c74', '#8e849e', '#c4bad6'], 'iron', 6],
    grip: [['#140c08', '#24160e', '#382216', '#4e3020', '#68422c'], 'body', 1],
  },
  light: { eye: '#e0b0ff', glow: '#a040ff', hot: '#f4e0ff' },

  paint(M, J, K, f) {
    const m = K.m, q = f.m, V = RK_V, S = ROURKE.spec, B = V.bulk, W = S.shW / 8.6, b = M.fr(J, 'b'), mid = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h');
    const O = M.L(J.O), chest = M.L(J.chest), head = M.L(J.head), up = { x: 0, y: 0, u: 1 }, none = { x: 0, y: 0, u: 0 };
    const way = (...t) => { let v = none; for (let i = 0; i < t.length; i += 2) v = M.add(v, t[i], t[i + 1]); return M.norm(v); };
    const grid = (L, cols) => { const rows = L.length / cols, G = []; for (let r = 0; r < rows; r++) G.push(Array.from({ length: cols }, (_, k) => M.L(L[k * rows + r]))); return G; };
    const HZ = V.head, H = (fw, s, u) => h.at(head, fw * HZ, s * HZ, u * HZ);
    const C = (fw, s, u) => c.at(chest, fw * B, s * W, u);
    const spike = (p, d, len, r) => M.horn(p, d, d, len, r, 'iron', 2, 1.4);
    const strands = [], studs = [], fire = [], mouths = [];

    // ---- legs: dark trousers, tall strapped boots with iron toecaps (or, on beast legs, a raised iron-shod heel)
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, [hp, kn, an] = J['l' + i].map(M.L), lb = 0.75 + B * 0.25;
      M.mass(hp, kn, 3.8 * lb, 3.1 * lb, 'pants', 0.3);
      M.mass(kn, M.mix(kn, an, 0.3), 2.9 * lb, 2.6 * lb, 'pants', 0.3);
      M.mass(M.add(kn, b.U, 0.6), an, 3.1 * lb, 2.5 * lb, 'boot', 1);
      M.mass(M.add(M.add(kn, b.U, 1.4), b.F, V.digi ? -0.7 : 0.7), M.add(kn, b.U, -0.6), 3.5 * lb, 3.2 * lb, 'iron', 1.1);
      spike(M.add(kn, b.F, V.digi ? -3 : 3), way(b.F, V.digi ? -1 : 1, up, 0.3), 2.6, 0.8);
      for (const t of [0.35, 0.68]) { const p = M.mix(kn, an, t); M.mass(M.add(p, b.U, 0.4), M.add(p, b.U, -0.4), (3.2 - t * 0.6) * lb, (3.2 - t * 0.6) * lb, 'leather', 0.6); }
      const tF = way(b.F, 1, b.S, sd * 0.12);
      if (V.digi) {
        // a long raised foot from the ankle down to the toes on the ground
        const toe = { ...M.add(an, tF, 5.6), u: an.u - S.ankle + 1.4 };
        M.mass(an, toe, 2.4, 2, 'boot', 1.1);
        M.mass(M.add(toe, tF, -0.8), M.add(M.add(toe, tF, 3), up, -0.4), 2.2, 1.6, 'iron', 1.2);
        for (const o of [-1, 0, 1]) M.horn(M.add(M.add(toe, tF, 3), b.S, o * 1.1), way(tF, 1, up, -0.4), way(up, -1), 2, 0.6, 'horn', 2, 1.2);
        fire.push(toe);
      } else {
        const fl = { x: an.x, y: an.y, u: an.u - 2.6 }, heel = M.add(fl, tF, -2), toe = M.add(fl, tF, 6.6);
        M.mass(M.add(heel, up, 1.6), M.add(toe, up, 1.1), 2.2 * lb, 1.5 * lb, 'boot', 1.2);
        M.mass(M.add(M.add(toe, tF, -1.4), up, 1.2), M.add(toe, up, 1.1), 1.7 * lb, 1.4 * lb, 'iron', 1.2);
        M.mass(M.add(heel, up, 0.5), M.add(M.add(heel, tF, 1.2), up, 0.5), 1.2, 1.2, 'boot', 0.6);
        fire.push(M.mix(heel, toe, 0.5));
      }
    }

    // ---- body: a dark plated chest with ridges, a wide belt with a skull buckle, chains looping off it
    M.mass(O, mid.at(O, 0.3, 0, 6), 6 * B, 5.4 * B, 'pants', 0.3);
    M.mass(mid.at(O, 0.4, 0, 5), C(0.2, 0, -6), 6 * B, 7 * B, 'under', 0.4);
    M.mass(C(-0.6, -5, -1), C(-0.6, 5, -1), 4.4 * B, 4.4 * B, 'under', 0.4);
    if (V.armour > 1) {
      M.mass(C(1.2, -3.6, -0.6), C(1.2, 3.6, -0.6), 4.6 * B, 4.6 * B, 'iron', 1);
      M.mass(C(1.4, 0, 1), mid.at(O, 2.2 * B, 0, 7), 5 * B, 4.6 * B, 'iron', 1);
    }
    for (let k = 0; k < 4; k++) M.mass(C(5.6, -3.6 + k * 0.2, 1 - k * 2.4), C(5.8, 3.6 - k * 0.2, 1 - k * 2.4), 0.7, 0.7, 'iron', 1.1);
    const belt = [];
    for (let j = 0; j <= 18; j++) { const a = -j / 18 * TAU; belt.push(mid.at(O, Math.cos(a) * 6.4 * B + 0.3, Math.sin(a) * 6.8 * B, 2 - Math.max(0, Math.cos(a)) * 1 + Math.sin(a) * 0.6)); }
    for (let j = 0; j < 18; j++) M.mass(belt[j], belt[j + 1], 1.6, 1.6, 'leather', 0.6);
    const buckle = mid.at(O, 6.9 * B, 0, 1.2);
    M.ball(buckle, 2.1, 'bone', 0.8);
    // chains: two loops off the belt, sagging down over his thigh
    for (const [a0, a1, sag] of [[0.5, 1.4, 7], [-0.3, 1.1, 11]]) {
      const p0 = mid.at(O, Math.cos(a0) * 6.6 * B, Math.sin(a0) * 7 * B, 1.4), p1 = mid.at(O, Math.cos(a1) * 6.6 * B, Math.sin(a1) * 7 * B, 1.4);
      for (let k = 0; k <= 14; k++) { const t = k / 14, p = M.add(M.mix(p0, p1, t), up, -Math.sin(t * Math.PI) * sag); M.ball(p, k % 2 ? 0.55 : 0.75, 'iron', 1.3); }
    }

    // ---- the duster: long, open down the front, torn to tongues at the hem, crimson lining
    M.mass(C(-2.4, 0, -0.5), mid.at(O, -2.8 * B, 0, 6), 6 * B, 5.4 * B, 'coat', 0.4);
    for (const sd of [-1, 1]) M.mass(C(0.2, sd * 6.2, -0.5), mid.at(O, 0.8, sd * 6.4 * B, 6), 3.8 * B, 3.4 * B, 'coat', 0.4);
    const G = chFine(grid(J.coat, RK_COAT_N), 12, 18);
    const torn = (u, v) => v > 0.84 + Math.sin(u * 37) * 0.05 + Math.sin(u * 83 + 1) * 0.04 + (hash2(Math.floor(u * 22), 3) > 0.55 ? -0.2 : 0) - (hash2(Math.floor(u * 22), 4) > 0.84 ? 0.14 : 0) || (v > 0.45 && hash2(Math.floor(u * 15), Math.floor(v * 9), 5) > 0.93);
    chSheet(G, { front: (u, v) => (torn(u, v) ? 0 : m.coat), back: (u, v) => (torn(u, v) ? 0 : m.lining), least: 0.26, gloss: 0.06, knee: 0.5, con: 1.25,
      shade: (u, v) => Math.sin(u * 23 + v * 2) * 0.08 * v + Math.sin(u * 9 - v) * 0.05 - 0.04 });
    // the shawl: crimson, ragged, flaring off his shoulders
    const G2 = chFine(grid(J.shawl, RK_SHAWL_N), 8, 20);
    const torn2 = (u, v) => v > 0.62 + Math.sin(u * 41) * 0.08 + Math.sin(u * 97 + 2) * 0.06 + (hash2(Math.floor(u * 26), 13) > 0.5 ? -0.16 : 0) - (hash2(Math.floor(u * 26), 14) > 0.8 ? 0.2 : 0) || (v > 0.3 && hash2(Math.floor(u * 18), Math.floor(v * 7), 15) > 0.92);
    chSheet(G2, { front: (u, v) => (torn2(u, v) ? 0 : m.shawl), back: (u, v) => (torn2(u, v) ? 0 : m.under), least: 0.3, gloss: 0.05, knee: 0.5, con: 1.3,
      shade: (u, v) => Math.sin(u * 31 + v * 3) * 0.09 * v + Math.sin(u * 7 - v * 2) * 0.05 - 0.02 });
    // a high ragged collar of the shawl round his neck
    for (let j = 0; j < 12; j++) { const a = j / 12 * TAU, z = (j + 1) / 12 * TAU, r = s => C(Math.cos(s) * 3.4 + 0.6, Math.sin(s) * 4 / W, 3.6 + Math.sin(s * 3) * 0.4); M.mass(r(a), r(z), 2.1, 2.1, 'shawl', 0.3); }
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, p = C(Math.cos(a) * 3.6 + 0.6, Math.sin(a) * 4.6 / W, 4.6); if (Math.cos(a) > 0.7) continue; strands.push([p, way(up, 1, c.S, Math.sin(a) * 0.8, c.F, Math.cos(a) * 0.5), 2.5 + hash2(i, 33) * 3, 0.45, 'shawl']); }

    // ---- shoulders: under the shawl, or (armour 2) great spiked pauldrons over it
    for (const sd of [-1, 1]) {
      const sp = C(-0.6, sd * 8.6, 1);
      M.ball(sp, 3.8 * B, 'coat', 0.5);
      if (V.armour > 1) {
        const top = M.add(sp, c.U, 2.2);
        M.ball(top, 4.6 * B, 'iron', 1.1);
        M.mass(M.add(top, c.S, sd * 1.6), M.add(M.add(top, c.S, sd * 4.2), c.U, -2.4), 3.6 * B, 2.6 * B, 'iron', 1.1);
        for (const [fo, so] of [[0, 0.6], [-1, 0.3], [1, 0.3]]) spike(M.add(M.add(top, c.F, fo * 2.4), c.S, sd * so * 3), way(c.U, 1, c.S, sd * 0.9, c.F, fo * 0.2), 4.4, 1.3);
      }
    }

    // ---- arms: coat sleeves to the elbow, then spiked iron vambraces and heavy gauntlets
    const gripped = [];
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const [sh, el, ha] = J['a' + k].map(M.L), hold = q['g' + k] || 'gun', fore = M.norm(M.sub(ha, el)), wrist = M.add(ha, fore, -1.8), ab = 0.7 + B * 0.3;
      const out = M.norm(M.cross(fore, way(c.F, 1))), side = M.norm({ x: out.x * sd, y: out.y * sd, u: out.u * sd });
      M.mass(sh, el, 3.1 * ab, 2.8 * ab, 'coat', 0.45);
      M.ball(el, 2.8 * ab, 'iron', 1);
      M.mass(M.mix(el, wrist, 0.05), wrist, 3 * ab, 3.3 * ab, 'iron', 1);
      M.mass(M.mix(el, wrist, 0.45), M.mix(el, wrist, 0.6), 3.5 * ab, 3.5 * ab, 'iron', 1.1);
      for (const t of [0.2, 0.5, 0.8]) spike(M.add(M.mix(el, wrist, t), side, 2.8 * ab), way(side, 1, fore, -0.5, up, 0.25), 4.2 + (t === 0.5 ? 1.4 : 0), 1.3);
      studs.push(M.add(M.mix(el, wrist, 0.5), way(c.F, 1), 3.4 * ab));
      if (hold === 'none' && !q.fused) {
        const pF = way(fore, 1, up, -0.2), pS = M.norm(M.cross(pF, up));
        M.mass(M.add(ha, fore, -0.8), M.add(ha, pF, 1.4), 1.9, 1.9, 'iron', 0.8);
        for (let i = -1; i <= 1; i++) M.horn(M.add(M.add(ha, pF, 1.8), pS, i * 1), way(pF, 1, up, -0.3), way(up, -1), 3.2, 0.8, 'iron', 2, 1.2);
      } else if (hold === 'fist' && !q.fused) {
        M.mass(M.add(ha, fore, -0.8), M.add(ha, fore, 1.4), 2.4, 2.5, 'iron', 0.9);
      } else {
        M.mass(M.add(ha, fore, -0.8), M.add(ha, fore, 0.9), 2.1, 2.2, 'iron', 0.8);
        gripped.push([k, ha]);
      }
    }
    if (q.fused >= 1) {
      const hr = M.L(J.aR[2]), hl = M.L(J.aL[2]), at = M.mix(hr, hl, 0.5), d = M.norm(M.D(J.w));
      rkBig(M, at, d, c.S, q.charge || 0, q.dark > 0.5);
    } else for (const [k, ha] of gripped) rkGun(M, ha, M.norm(M.D(k === 'R' ? J.w : J.v)), c.S, RK_GUN, mouths, !!(q.broke && q.broke['gun' + k]));

    // ---- head: a dark skull, deep sockets, a lipless grin of teeth; the jaw drops when he laughs or roars
    M.mass(C(0.8, 0, 2.6), H(0, 0, -3), 1.8, 1.4, 'bone', 0.3);
    M.mass(H(-0.4, 0, 1.4), H(0.4, 0, -0.6), 4.4, 4, 'bone', 0.5);
    M.mass(H(2.4, -1.6, -1.6), H(2.4, 1.6, -1.6), 2.2, 2.2, 'bone', 0.5);
    for (const sd of [-1, 1]) { M.ball(H(3.4, sd * 1.7, 0.6), 1.35, 'void', 0); M.mass(H(2.6, sd * 3, -0.6), H(1.6, sd * 3.4, -2), 1, 0.8, 'bone', 0.6); }
    M.mass(H(3.9, 0, -0.9), H(4, 0, -1.6), 0.6, 0.5, 'void', 0);
    const jo = clamp(J.jaw || 0, 0, 1) * 0.5, jd = way(h.F, Math.cos(jo), h.U, -Math.sin(jo)), hinge = H(0.4, 0, -2.6), jaw = t => M.add(hinge, jd, t * 3.6 * HZ);
    M.mass(H(2.4, 0, -2.6), H(3.4, 0, -2.6), 1.6, 1.3, 'void', 0);
    M.mass(M.add(jaw(0.3), h.U, -0.8), M.add(jaw(1), h.U, -1), 1.9, 1.5, 'bone', 0.5);
    // hair: a few long dark strands hanging from under the hat behind the skull
    for (let i = 0; i < 12; i++) { const a = lerp(-2.6, 2.6, i / 11); if (Math.abs(a) < 1.6) continue; strands.push([H(-Math.cos(a) * 3.4, Math.sin(a) * 4.2, 0.6), way(up, -1, h.F, -0.3, h.S, Math.sin(a) * 0.3), 6 + hash2(i, 41) * 4, 0.2, 'horn']); }

    // ---- the hat: wide and torn, the brim pulled down at the front, two horns curling out of the crown
    const hu = smooth(clamp(q.hatUp || 0, 0, 1)), hl = M.L(J.aL[2]), lift = M.sub(M.add(M.add(hl, up, 4), c.F, 0.6), H(0, 0, 3.6));
    const T = (fw, s, u) => M.add(H(fw, s, u), lift, hu);
    const nick = a => { const n = hash2(Math.floor((a / TAU + 1) * 30), 17); return n > 0.78 ? 0.8 : n > 0.6 ? 0.91 : 1; };
    const rim = a => { const cs = Math.cos(a), sn = Math.sin(a), k = nick(a); return T(0.6 + cs * (cs > 0 ? 7.6 : 10.4) * k, sn * 12 * k, 5.6 + sn ** 4 * 2 - Math.max(0, cs) ** 2 * 0.3 + Math.max(0, -cs) * 1.2); };
    const ctr = T(0.3, 0, 5.2);
    for (let j = 0; j < 30; j++) { const a = j / 30 * TAU, z = (j + 1) / 30 * TAU; M.poly([ctr, rim(a), rim(z)], 'hat', { b: 0.02 }); }
    for (let j = 0; j < 30; j++) M.mass(rim(j / 30 * TAU), rim((j + 1) / 30 * TAU), 0.6, 0.6, 'hat', 0.7);
    for (const sd of [-1, 1]) M.mass(T(0.2, sd * 1.8, 5.6), T(-0.6, sd * 1.6, 10), 4, 2.9, 'hat', 0.4);
    M.mass(T(1, 0, 5.6), T(0.6, 0, 8.6), 2.9, 2.1, 'hat', 0.4);
    const band = [];
    for (let j = 0; j <= 18; j++) { const a = j / 18 * TAU; band.push(T(0.1 + Math.cos(a) * 4.7, Math.sin(a) * 5.6, 6.3)); }
    for (let j = 0; j < 18; j++) M.mass(band[j], band[j + 1], 0.75, 0.75, 'leather', 0.5);
    M.ball(T(4.5, 0, 6.6), 1.1, 'bone', 0.8);
    const hS = M.norm(M.sub(T(0, 1, 0), T(0, 0, 0))), hU = M.norm(M.sub(T(0, 0, 1), T(0, 0, 0))), hF = M.norm(M.sub(T(1, 0, 0), T(0, 0, 0)));
    for (const sd of [-1, 1]) {
      // thick at the root, sweeping out sideways, then curling up and forward to a point. Broken, the right one is a
      // jagged stump: a short root with a pale splintered end
      const base = T(-0.6, sd * 4, 8), d0 = way(hS, sd, hU, -0.05, hF, -0.1);
      if (sd === 1 && q.broke && q.broke.hat) { const stub = M.horn(base, d0, way(hU, 0.4, hS, 1), 3.6 * HZ, 2.8 * HZ, 'horn', 2, 1.1); M.ball(stub, 1.7 * HZ, 'bone', 0.5); continue; }
      const mid1 = M.horn(base, d0, way(hU, 1, hS, sd * 0.3), 8 * HZ, 2.8 * HZ, 'horn', 3, 1.1);
      M.horn(mid1, way(hU, 1, hS, sd * 0.35), way(hF, 1, hS, -sd * 0.4, hU, 0.2), 9 * HZ, 1.8 * HZ, 'horn', 4, 1.1);
    }

    M.flush();

    // ==== on top: ragged edges, studs, violet fire at his feet, and his eyes
    for (const [p, d, len, tone, ramp] of strands) M.hair(p, d, len, K.R[ramp], tone, 1, ramp === 'horn' ? 0.05 : 0.08, 1.6);
    for (const p of studs) M.dot(p, K.R.iron[6], 1.2);
    // the skull's teeth: a row of pale dots along the upper jaw, and along the lower
    for (let i = -2; i <= 2; i++) { M.dot(H(4, i * 0.55, -2.1), K.R.bone[5], 1.4); M.dot(M.add(M.add(jaw(0.95), h.S, i * 0.55 * HZ), h.U, -0.4), K.R.bone[4], 1.4); }
    M.dot(buckle, K.R.void[0], 1.6);
    // each cannon's mouth: a pale steel rim round a black bore, so it reads even pointed straight at you
    for (const [p, d, r] of mouths) {
      const a = M.norm(M.cross(d, Math.abs(d.u) > 0.9 ? { x: 1, y: 0, u: 0 } : up)), e = M.norm(M.cross(d, a)), n = Math.ceil(r * 7);
      for (let i = 0; i < n; i++) { const t = i / n * TAU, o = M.add(M.add(p, a, Math.cos(t) * r), e, Math.sin(t) * r); M.dot(o, K.R.gun[Math.sin(t) > 0.2 ? 6 : 4], 2); }
      for (const [x, y] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) M.dot(M.add(M.add(p, a, x * r * 0.9), e, y * r * 0.9), K.R.void[0], 2.2);
    }
    for (const [i, p] of fire.entries()) {
      for (let k = 0; k < 12; k++) {
        const a = k / 12 * TAU + f.tick * 0.2 + i, r = 2 + hash2(k, i + 50) * 2.4, o = M.add(M.add(p, b.F, Math.cos(a) * r * 1.3), b.S, Math.sin(a) * r), wv = Math.sin(f.tick * 0.9 + k * 2.1 + i);
        M.hair({ ...o, u: 0.6 }, way(up, 1, b.S, wv * 0.35, b.F, Math.cos(a) * 0.25), 2 + Math.abs(Math.sin(k * 1.7 + f.tick * 0.6)) * (5 - r * 0.6), K.R.flame, 0.5, k % 3 ? 1 : 2, -0.03, 2.4);
      }
      M.glow({ ...p, u: 1 }, 14, 0.32, '#8a30e0');
    }
    if (!(q.blink > 0.5)) {
      const mood = q.mood || 'mad', hot = mood === 'shout' || mood === 'cackle';
      for (const sd of [-1, 1]) M.eye(H(4.9, sd * 1.7, 0.5), way(h.F, 1, h.S, sd * 0.4), 1, hot ? 3.4 : 2.6, hot ? 0.6 : 0.45);
    }
  },
};
for (const n in ROURKE.pal) ROURKE.pal[n][0] = ROURKE.pal[n][0].map(v => rkDim(v, n === 'gold' || n === 'gun' || n === 'iron' ? 0.84 : n === 'flame' ? 0.92 : 0.76));

// A hand cannon: a dark grip, a heavy frame with a skull on its side, a big drum, a long thick barrel banded
// with iron and spiked along the top, and a flared mouth. d points down the barrel; k: its size
// up: which way its top faces (a gun lying on its side has its top to one side); left out, the top faces up
function rkGun(M, hand, d, side, k = 1, mouths = null, broke = false, up = null) {
  const U = up || { x: 0, y: 0, u: 1 }, g0 = M.add(U, d, -(U.x * d.x + U.y * d.y + U.u * d.u)), gu = Math.hypot(g0.x, g0.y, g0.u) < 0.25 ? M.norm(M.cross(d, side)) : M.norm(g0), gs = M.norm(M.cross(d, gu));
  const at = (x, y, z = 0) => M.add(M.add(M.add(hand, d, x * k), gu, y * k), gs, z * k);
  M.mass(at(-0.3, 0.3), at(-1.6, -2.6), 0.95 * k, 0.85 * k, 'grip', 0.9);
  M.mass(at(-0.9, 1.2), at(2.8, 1.5), 1.5 * k, 1.4 * k, 'gun', 1);
  M.mass(at(0.8, 1.8), at(3.4, 1.8), 2.1 * k, 2.1 * k, 'gun', 1.1);
  M.mass(at(3, 1.8), at(RK_BARREL - 1, 1.8), 1.2 * k, 1.1 * k, 'gun', 1.2);
  M.mass(at(3, 0.9), at(8.2, 0.9), 0.62 * k, 0.55 * k, 'gun', 1);
  for (const x of [4.6, 7.4, 10.2]) M.mass(at(x, 1.8), at(x + 0.5, 1.8), 1.45 * k, 1.45 * k, 'iron', 1.2);
  M.mass(at(RK_BARREL - 1.6, 1.8), at(RK_BARREL, 1.8), 1.2 * k, 1.7 * k, 'iron', 1.2);
  // (broken: the spikes are shot off, leaving stubs, and the frame is split open over the drum)
  if (broke) { for (const x of [5.6, 8.8, 3.2]) M.ball(at(x, 2.5), 0.45 * k, 'iron', 1.3); M.mass(at(0.4, 2.7), at(2.6, 2.2), 0.5 * k, 0.4 * k, 'void', 0); }
  else for (const x of [5.6, 8.8, 3.2]) M.horn(at(x, 2.8), gu, d, 1.7 * k, 0.5 * k, 'iron', 2, 1.3);
  for (const z of [-1, 1]) M.ball(at(1.8, 1.6, z * 1.6), 0.8 * k, 'bone', 0.8);
  M.ball(at(RK_BARREL + 0.1, 1.8), 0.8 * k, 'void', 0);
  if (mouths) mouths.push([at(RK_BARREL + 0.15, 1.8), d, 1.35 * k]);
}
// Both cannons forced together into one: a double drum, a huge banded barrel, a wide spiked mouth
function rkBig(M, at0, d, side, charge, dark = false) {
  const g0 = M.add({ x: 0, y: 0, u: 1 }, d, -d.u), gu = Math.hypot(g0.x, g0.y, g0.u) < 0.25 ? M.norm(M.cross(d, side)) : M.norm(g0);
  const K = RK_GK, at = (x, y) => M.add(M.add(at0, d, x * K), gu, y * K);
  M.mass(at(-1, 0.5), at(-3.4, -4), 1.7 * K, 1.5 * K, 'grip', 0.9);
  M.mass(at(1, 2.6), at(7, 2.6), 4 * K, 4 * K, 'gun', 1.1);
  M.mass(at(6, 2.8), at(RK_BIG - 4, 3), 2.8 * K, 2.5 * K, 'gun', 1.2);
  M.mass(at(RK_BIG - 4.4, 3), at(RK_BIG, 3.1), 3 * K, 4.4 * K, 'iron', 1.2);
  for (const x of [9, 14, 19]) M.mass(at(x, 2.9), at(x + 1, 2.9), 3 * K, 3 * K, 'iron', 1.2);
  for (const x of [10, 16, 22]) M.horn(at(x, 5.4), gu, d, 3 * K, 0.9 * K, 'iron', 2, 1.3);
  if (charge > 0.02) M.glow(at(RK_BIG + 1, 3.1), (5 + charge * 12) * K, 0.25 + charge * 0.5, dark ? '#a040ff' : '#ffd36a');
}

// Where a cannon's mouth is, in the world, and which way it points. side: 'R' or 'L'
function rkMuzzle(J, side, fused = false) {
  const d = side === 'R' || fused ? J.w : J.v, ha = fused ? V.lerp(J.aR[2], J.aL[2], 0.5) : (side === 'R' ? J.aR : J.aL)[2];
  const g0 = { x: -d.x * d.u, y: -d.y * d.u, u: 1 - d.u * d.u }, l = Math.hypot(g0.x, g0.y, g0.u);
  const gu = l < 0.25 ? { x: 0, y: 0, u: 1 } : { x: g0.x / l, y: g0.y / l, u: g0.u / l }, len = fused ? (RK_BIG + 1) * RK_GK : (RK_BARREL + 0.6) * RK_GUN, hi = fused ? 3.1 * RK_GK : 1.8 * RK_GUN;
  return { x: ha.x + (d.x * len + gu.x * hi) * AU, y: ha.y + (d.y * len + gu.y * hi) * AU, u: ha.u + (d.u * len + gu.u * hi) * AU, d };
}

// A cannon out of his hand (dropped, kicked, let go at his end): the very same gun as the one he holds, drawn on its
// own. J: root (on the floor under it), O (its grip), d (down its barrel), s (which way its top faces)
const RK_PROP = {
  ...ROURKE, box: [48, 48, 64],
  paint(M, J, K, f) {
    const mouths = [];
    rkGun(M, M.L(J.O), M.norm(M.D(J.d)), { x: 0, y: 1, u: 0 }, RK_GUN, mouths, !!f.m.broke, M.norm(M.D(J.s)));
    M.flush();
    for (const [p, d, r] of mouths) {
      const up = { x: 0, y: 0, u: 1 }, a = M.norm(M.cross(d, Math.abs(d.u) > 0.9 ? { x: 1, y: 0, u: 0 } : up)), e = M.norm(M.cross(d, a)), n = Math.ceil(r * 7);
      for (let i = 0; i < n; i++) { const t = i / n * TAU, o = M.add(M.add(p, a, Math.cos(t) * r), e, Math.sin(t) * r); M.dot(o, K.R.gun[Math.sin(t) > 0.2 ? 6 : 4], 2); }
      for (const [x, y] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) M.dot(M.add(M.add(p, a, x * r * 0.9), e, y * r * 0.9), K.R.void[0], 2.2);
    }
  },
};
const RK_GUN_W = (RK_BARREL + 0.6) * RK_GUN * AU;   // from a cannon's grip to its mouth, in ground units
const RK_LIE_U = 2.2 * RK_GUN * AU;                 // how high its grip sits when it lies on its side on the floor
// which way a loose cannon's barrel points (d) and its top faces (up): a along the floor, p tipped muzzle-down,
// roll 0 upright as it was held to 1 lying on its side
function rkPropFrame(s) {
  const a = s.a, p = s.p || 0, r = clamp(s.roll || 0, 0, 1) * Math.PI / 2, d = { x: Math.cos(a) * Math.cos(p), y: Math.sin(a) * Math.cos(p), u: -Math.sin(p) };
  const side = { x: -Math.sin(a), y: Math.cos(a), u: 0 }, up0 = { x: Math.cos(a) * Math.sin(p), y: Math.sin(a) * Math.sin(p), u: Math.cos(p) };
  return { d, up: { x: up0.x * Math.cos(r) + side.x * Math.sin(r), y: up0.y * Math.cos(r) + side.y * Math.sin(r), u: up0.u * Math.cos(r) } };
}

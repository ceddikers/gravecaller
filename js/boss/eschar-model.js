'use strict';
// Eschar: the skeleton and how it is drawn. A huge, hunched demon. Its burnt crust has split, and raw,
// stringy muscle shows through. Its head hangs from a hump of shoulders, low in front of its chest, and
// its arms nearly reach the floor. It has a long bone face, and two crooked horns that curve up and
// almost meet, like a closed bud, round an empty space. In phase 2 a ring of light hangs there, and an
// angel's wings, far too fine for it, stand out of its back.
//
// It owns two swords, each as heavy as a door. Each always goes in the same hand, so its outline shows
// which one is drawn:
//   silver   right hand, sheathed on its left hip. A broad slab, chipped along its edge
//   crystal  left hand, sheathed on its right hip. A jagged growth of sea-glass
//
// What paint() reads from opts.m: silver, crystal ('hand', 'home' or 'gone'), hot (0 to 1), holy (0 to 1)

// The wings, as angles (radians up from level, seen from behind): wU the upper arm, wF the forearm,
// wH the hand, wI the innermost feather, which the rest fan between. wS sweeps them back (or forward
// round the body, below 0). wD lifts the right one and lowers the left. gR and gL are how far each has
// come out of its back, and furl presses its feathers shut like a spearhead.
const ES_WING = {
  none: { gR: 0, gL: 0, furl: 1, wU: 0.9, wF: 0.95, wH: 1, wI: 0.9, wS: 0.9 },
  spear: { furl: 1, wU: 0.95, wF: 1.0, wH: 1.05, wI: 1.0, wS: 0.65 },
  fold: { gR: 1, gL: 1, furl: 0, wU: 1.05, wF: -1.05, wH: -1.5, wI: -1.75, wS: 0.72 },
  rest: { gR: 1, gL: 1, furl: 0, wU: 0.95, wF: 0.12, wH: -0.95, wI: -1.72, wS: 0.5 },
  open: { gR: 1, gL: 1, furl: 0, wU: 1.0, wF: 0.74, wH: 0.42, wI: -1.45, wS: 0.3 },
  high: { gR: 1, gL: 1, furl: 0, wU: 1.2, wF: 1.0, wH: 0.8, wI: -1.0, wS: 0.28 },
  down: { gR: 1, gL: 1, furl: 0, wU: 0.1, wF: -0.45, wH: -0.7, wI: -1.75, wS: -0.1 },
  wrap: { gR: 1, gL: 1, furl: 0, wU: 0.6, wF: -0.2, wH: -0.6, wI: -1.6, wS: -0.95 },
  // thrown as wide as they go, then heavy with blood, then drawn up and back before that
  wide: { gR: 1, gL: 1, furl: 0, wU: 0.72, wF: 0.5, wH: 0.24, wI: -1.5, wS: -0.02 },
  heavy: { gR: 1, gL: 1, furl: 0.08, wU: 0.86, wF: 0.3, wH: -0.12, wI: -1.5, wS: 0.4 },
  drawn: { gR: 1, gL: 1, furl: 0.42, wU: 1.3, wF: 1.12, wH: 0.95, wI: -0.2, wS: 0.75 },
  dive: { gR: 1, gL: 1, furl: 0.15, wU: 0.45, wF: 0.2, wH: -0.1, wI: -0.5, wS: 1.0 },
};
// which of its swords are broken short, for whatever is being drawn now
const ES_SNAP = { silver: false, crystal: false };
const ES_POSE = {
  ...BRUTE_POSE, ...ES_WING.none, crouch: 3, lean: 0.3, head: -0.05, jaw: 0.05, wD: 0,
  hR: { f: 6, s: 20, u: -22 }, hL: { f: 6, s: -20, u: -22 }, wy: 0.3, wp: -0.7, vy: -0.3, vp: -0.7, ry: 0, rp: 0, ly: 0, lp: 0, bfR: 0, bfL: 0, face: 0, grabR: 0, grabL: 0, backR: 0, backL: 0, b: -1.5, bulge: 0.15, wet: 0, st: null,
  // its left wing on its own (lk of the way from the shared angles to these), and its right hand on that wing (holdW)
  lk: 0, lU: 0.95, lF: 0.12, lH: -0.95, lI: -1.72, lS: 0.5, lfu: 0, holdW: 0,
};
const ES_STAND = [[-5, 18], [7, -17]];
const ES_ROOT = [-10, 8.5, 7];   // where each wing comes out: forward, to its side and up from its chest
const ES_ARM = 1.3;              // its poses were made for shorter arms, so its hands go this much further out

// Where a sword hangs when it's put away: its hilt above its own shoulder (forward, to that side and up from
// the chest), and the way its blade runs, down across the back. y and p are a sword's yaw and pitch from
// the chest. The pitch is past straight up, so a blade comes off its back by swinging over the shoulder.
const ES_BACK = { f: -15, s: 17, u: 25, y: 1.12, p: 3.95 };
function esBack(F, S, U, sd) {
  const B = ES_BACK, c = Math.cos(B.p), mix = (a, b, d) => ({ x: F.x * a + S.x * b + U.x * d, y: F.y * a + S.y * b + U.y * d, u: F.u * a + S.u * b + U.u * d });
  const d = [c * Math.cos(B.y), c * Math.sin(B.y) * sd, Math.sin(B.p)], n = Math.hypot(d[1], d[2]);
  return { at: mix(B.f, B.s * sd, B.u), d: mix(...d), side: mix(0, -d[2] / n, d[1] / n) };
}

class EsRig extends Brute {
  solve(dt) {
    const C = this.c, hR = C.hR, hL = C.hL, far = h => ({ f: h.f * ES_ARM, s: h.s * ES_ARM, u: h.u * ES_ARM });
    C.hR = far(hR); C.hL = far(hL);
    super.solve(dt);
    C.hR = hR; C.hL = hL;
    const J = this.J;
    // A sword's angle can be set from its body instead of its chest (ry and rp on the right, ly and lp
    // on the left), so a low swing stays low however far it bends.
    for (const [n, y, p, k] of [['w', C.ry, C.rp, C.bfR], ['v', C.ly, C.lp, C.bfL]]) if (k > 0.001) {
      const a = vdir([J.bF, Math.cos(p) * Math.cos(y)], [J.bS, Math.cos(p) * Math.sin(y)], [J.bU, Math.sin(p)]), d = vdir([J[n], 1 - k], [a, k]), l = Math.hypot(d.x, d.y, d.u) || 1;
      J[n] = { x: d.x / l, y: d.y / l, u: d.u / l };
    }
    // face: its hands are on its face, and stay there however it throws itself about
    if (C.face > 0.001) for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const [sh, , ha] = J['a' + k], o = vdir([J.hF, 12 * AU], [J.hS, sd * 6.4 * AU], [J.hU, 1.5 * AU]), to = V.lerp(ha, { x: J.head.x + o.x, y: J.head.y + o.y, u: J.head.u + o.u }, C.face);
      const a = ik2(sh, to, this.sp.upper * AU, this.sp.fore * AU, vdir([J.cF, 0.3], [J.cS, sd * 0.9], [J.cU, -1.1]));
      J['a' + k] = [sh, a.mid, a.end];
    }
    // grabR, grabL: its hand is on the hilt of a sword on the floor (hold), wherever its body is
    for (const [k, sd, g] of [['R', 1, C.grabR], ['L', -1, C.grabL]]) if (g > 0.001 && this.hold && this.hold[k]) {
      const [sh, , ha] = J['a' + k], a = ik2(sh, V.lerp(ha, this.hold[k], clamp(g, 0, 1)), this.sp.upper * AU, this.sp.fore * AU, vdir([J.cF, -0.5], [J.cS, sd * 0.7], [J.cU, 0.5]));
      J['a' + k] = [sh, a.mid, a.end];
    }
    // backR, backL: its hand is on the hilt of the sword on its back, and the blade (if it's holding one) lies there too
    for (const [k, sd, g, n] of [['R', 1, C.backR, 'w'], ['L', -1, C.backL, 'v']]) {
      J[n + 'Sd'] = J.cS;
      if (g < 0.001) continue;
      const e = clamp(g, 0, 1), B = esBack(J.cF, J.cS, J.cU, sd), el = this.sp.elbow || [-0.5, 0.7, -0.6], [sh, , ha] = J['a' + k], unit = v => { const l = Math.hypot(v.x, v.y, v.u) || 1; return { x: v.x / l, y: v.y / l, u: v.u / l }; };
      const to = { x: J.chest.x + B.at.x * AU, y: J.chest.y + B.at.y * AU, u: J.chest.u + B.at.u * AU };
      const a = ik2(sh, V.lerp(ha, to, e), this.sp.upper * AU, this.sp.fore * AU, vdir([J.cF, lerp(el[0], 0.9, e)], [J.cS, sd * lerp(el[1], 0.8, e)], [J.cU, lerp(el[2], 0.5, e)]));
      J['a' + k] = [sh, a.mid, a.end];
      J[n] = unit(V.lerp(J[n], B.d, smooth(e))); J[n + 'Sd'] = unit(V.lerp(J.cS, B.side, smooth(e)));
    }
    // a sword it has just picked up starts at the angle it was lying at
    for (const [n, k] of [['w', 'R'], ['v', 'L']]) {
      const q = this.took && this.took[k]; if (!q) continue;
      q.t += dt; const e = smooth(clamp(q.t / 0.5, 0, 1)), unit = v => { const l = Math.hypot(v.x, v.y, v.u) || 1; return { x: v.x / l, y: v.y / l, u: v.u / l }; };
      J[n] = unit(V.lerp(q.d, J[n], e)); J[n + 'Sd'] = unit(V.lerp(q.s, J.cS, e));
    }
    // feathers trail a little behind the arm of the wing
    const L = (this.wlag = this.wlag || { h: C.wH, i: C.wI });
    L.h = chase(L.h, C.wH, 13, dt); L.i = chase(L.i, C.wI, 10, dt);
    const fl = this.flut || 0, fp = this.flutP || 0;
    J.face = C.face; J.hooks = this.hooks;
    J.wing = { gR: C.gR, gL: this.lostL ? 0 : C.gL, furl: C.furl, wU: C.wU + Math.sin(fp) * 0.1 * fl, wF: C.wF + Math.sin(fp - 0.7) * 0.2 * fl, wH: L.h + Math.sin(fp - 1.5) * 0.34 * fl, wI: L.i + Math.sin(fp - 1.1) * 0.12 * fl, wS: C.wS, wD: C.wD, wet: C.wet, bulge: C.bulge, lost: !!this.lostL, held: !!this.heldW };
    // the left wing, posed apart from the right one
    const lk = clamp(C.lk, 0, 1), W = J.wing, mx = (a, b) => a + (b - a) * lk;
    W.L = lk > 0.001 ? { wU: mx(W.wU, C.lU), wF: mx(W.wF, C.lF), wH: mx(W.wH, C.lH), wI: mx(W.wI, C.lI), wS: mx(W.wS, C.lS), furl: mx(W.furl, C.lfu) } : null;
    // holdW: its right hand closes on the left wing, a little short of the wing's first joint
    if (C.holdW > 0.001 && !this.lostL && C.gL > 0.3) {
      const [sh, , ha] = J.aR, p = this.wingArm(-1), to = V.lerp(p[0], p[1], 0.42);
      const a = ik2(sh, V.lerp(ha, to, clamp(C.holdW, 0, 1)), this.sp.upper * AU, this.sp.fore * AU, vdir([J.cF, 0.15], [J.cS, 0.75], [J.cU, 0.7]));
      J.aR = [sh, a.mid, a.end];
    }
  }
  // The bones along the front of a wing, in the world: where it comes out, and its three joints. The same as ES_wing works out.
  wingArm(sd) {
    const J = this.J, W = J.wing, A = sd < 0 && W.L ? W.L : W, g = sd < 0 ? W.gL : W.gR, unit = v => { const l = Math.hypot(v.x, v.y, v.u) || 1; return { x: v.x / l, y: v.y / l, u: v.u / l }; };
    const U = unit(vdir([J.cU, 1], [{ x: 0, y: 0, u: 1 }, 0.9])), S = vdir([J.cS, sd]), cr = (a, b) => ({ x: a.y * b.u - a.u * b.y, y: a.u * b.x - a.x * b.u, u: a.x * b.y - a.y * b.x });
    let F = unit(cr(U, J.cS)); if (F.x * J.cF.x + F.y * J.cF.y + F.u * J.cF.u < 0) F = { x: -F.x, y: -F.y, u: -F.u };
    const dir = (e, w) => unit(vdir([S, Math.cos(e) * Math.cos(w)], [F, -(Math.abs(Math.cos(e)) * 0.75 + 0.25) * Math.sin(w)], [U, Math.sin(e)]));
    const lift = W.wD * sd, sw = A.wS, curl = Math.min(0, sw), o = vdir([J.cF, ES_ROOT[0] * AU], [J.cS, sd * ES_ROOT[1] * AU], [J.cU, ES_ROOT[2] * AU]);
    const p0 = { x: J.chest.x + o.x, y: J.chest.y + o.y, u: J.chest.u + o.u }, step = (p, d, l) => ({ x: p.x + d.x * l * g * AU, y: p.y + d.y * l * g * AU, u: p.u + d.u * l * g * AU });
    const p1 = step(p0, dir(A.wU + lift, sw + 0.15), 33), p2 = step(p1, dir(A.wF + lift, sw + curl * 1.05), 35), p3 = step(p2, dir(A.wH + lift * 1.3, sw + curl * 1.7 + 0.1), 22);
    return [p0, p1, p2, p3];
  }
  reset(x, y, a) { this.wlag = null; this.flut = this.flutP = 0; this.hold = {}; this.took = {}; super.reset(x, y, a); }
}

const ESCHAR = KITS.eschar = {
  name: 'Eschar', box: [179, 268, 104], tilt: 0.5, burn: 1.2, flash: 0.25,
  rig: (x, y, a) => new EsRig(ESCHAR.spec, x, y, a),
  spec: {
    hip: 46, spine: 30, neckF: 14, neckU: 5, headF: 8.5, headU: 3, shW: 23, shU: 3, hipW: 6.4, stance: 17,
    thigh: 18.5, shin: 18, upper: 27, fore: 27, lieH: 10, bob: 1.1, sway: 0.05, rate: 15, level: 0.8, knee: 1.5, ankle: 13,
    tail: 10, tailF: 5,
    gait: { stride: 50, ext: 0.1, duty: 0.6, lift: 7 },
    pose: ES_POSE,
  },
  pal: {
    raw: [['#18080f', '#33121e', '#572737', '#824754', '#ac6c76', '#cf9a9c', '#eac8c2', '#fcebe4'], 'body', 0],
    rag: [['#040305', '#0a080b', '#141016', '#221a22', '#372a33', '#5c4850'], 'veil', 4],
    skin: [['#060307', '#0d060c', '#180a13', '#280f1b', '#421926', '#6d2e36', '#a85a52', '#eaa88c'], 'body', 1],
    char: [['#040306', '#0a070c', '#150f17', '#261c27', '#44343f', '#78626b', '#ccb6b6'], 'iron', 2],
    bone: [['#24151d', '#4a3038', '#7c5c5c', '#b4968a', '#e0cab4', '#fff6e4'], 'bone', 6],
    horn: [['#0c060b', '#1f1018', '#3b2029', '#664049', '#a0746f', '#e2bba4'], 'bone', 6],
    mane: [['#060308', '#120812', '#24101f', '#421a30', '#7c3049', '#bf6672'], 'veil', 4],
    petal: [['#0a040a', '#180813', '#2e0e20', '#531a32', '#8a3650', '#d88290'], 'veil', 4],
    void: [['#020103', '#030204', '#060308'], 'body', 9],
    flesh: [['#240409', '#520a14', '#8c1822', '#c83a3c', '#ff8e7c'], 'body', 5],
    gore: [['#12030a', '#2c0610', '#4e0c18', '#761722', '#a43a3c', '#e2a598'], 'body', 0],
    fire: [['#7a1040', '#e0357c', '#ff92b8', '#fff2f6'], 'fire', 9],
    silver: [['#12151f', '#2c3444', '#525f74', '#8794a8', '#bccada', '#eaf3fb', '#ffffff'], 'iron', 0],
    crystal: [['#0f303c', '#1a5260', '#2f8488', '#5ab8ac', '#92dcc8', '#cdeee0', '#fff0f8'], 'bone', 0],
    gold: [['#2c1410', '#6b3722', '#b4703c', '#eab26a', '#ffe9b8'], 'iron', 0],
    sheath: [['#08050a', '#160d18', '#291a2b', '#463048', '#7a5c74'], 'iron', 0],
    plume: [['#37323c', '#5b5560', '#858088', '#aca7aa', '#cbc7c4', '#e2ded6', '#f8f4ea'], 'bone', 0],
    soak: [['#14030a', '#2e060f', '#500b17', '#741320', '#98202c', '#c24a4c', '#f0a89c'], 'bone', 0],   // a feather full of blood
    stain: [['#38242c', '#5e3a42', '#8a5a5e', '#b08482', '#ceaaa2', '#e4cabe', '#f8eae0'], 'bone', 0],  // and one it has nearly left
    tip: [['#4e4746', '#837a74', '#b5aa9c', '#d6ccb8', '#ebe3d0', '#fbf5e4'], 'bone', 0],
    ring: [['#e0a04a', '#ffd680', '#fff2c4', '#ffffff'], 'fire', 9],
  },
  light: { eye: '#ffd8e6', glow: '#ff4a8c', hot: '#ffa8c8', holy: '#ffe6a8' },

  paint(M, J, K, f) {
    const R = K.R, q = f.m, W = J.wing, worn = q.broke || {};
    ES_SNAP.silver = !!worn.silver; ES_SNAP.crystal = !!worn.crystal;
    const b = M.fr(J, 'b'), m = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h');
    const O = M.L(J.O), belly = M.L(J.belly), chest = M.L(J.chest), neck = M.L(J.neck), head = M.L(J.head), drag = M.D(J.drag);
    const up = { x: 0, y: 0, u: 1 }, none = { x: 0, y: 0, u: 0 }, neg = v => M.sub(none, v);
    const way = (...t) => { let v = none; for (let i = 0; i < t.length; i += 2) v = M.add(v, t[i], t[i + 1]); return M.norm(v); };
    const on = p => (p.u < MO.floor + 0.8 ? { ...p, u: MO.floor + 0.8 } : p);
    const holy = q.holy || 0, hot = q.hot || 0;
    // a curved horn or limb through several points
    const curve = (pts, r0, r1, mat, gl = 1.3, each = 4) => {
      const n = (pts.length - 1) * each; let a = pts[0];
      for (let i = 1; i <= n; i++) {
        const t = i / each, k = Math.min(pts.length - 2, Math.floor(t)), u = t - k, P = j => pts[clamp(j, 0, pts.length - 1)];
        const [p0, p1, p2, p3] = [P(k - 1), P(k), P(k + 1), P(k + 2)], cr = n_ => 0.5 * (2 * p1[n_] + (p2[n_] - p0[n_]) * u + (2 * p0[n_] - 5 * p1[n_] + 4 * p2[n_] - p3[n_]) * u * u + (3 * p1[n_] - p0[n_] - 3 * p2[n_] + p3[n_]) * u * u * u);
        const z = { x: cr('x'), y: cr('y'), u: cr('u') };
        M.mass(a, z, lerp(r0, r1, (i - 1) / n), lerp(r0, r1, i / n), mat, gl);
        a = z;
      }
      return a;
    };

    // A muscle, as a bundle of strands: thin where it starts and ends, and thickest t of the way along.
    const muscle = (a, z, rad, n = 6, t = 0.45, mat = 'raw', e0 = 0.3, e1 = 0.3) => {
      const d = M.norm(M.sub(z, a)), x = M.norm(M.cross(d, Math.abs(d.u) > 0.9 ? b.F : up)), y = M.cross(d, x), mid = M.mix(a, z, t);
      M.mass(a, mid, rad * 0.62, rad * 1.0, mat, 0.4); M.mass(mid, z, rad * 1.0, rad * 0.55, mat, 0.4);
      for (let i = 0; i < n; i++) {
        const g = i / n * TAU + 0.3;
        // strands round the far side can't be seen
        if (M.face(M.add(M.add(none, x, Math.cos(g)), y, Math.sin(g))) < -0.4) continue;
        const v = (k, w) => M.add(M.add(k, x, Math.cos(g + w) * rad), y, Math.sin(g + w) * rad), at = (k, o, w) => M.mix(k, v(k, w), o), th = rad * (1.2 / n + 0.15);
        const A = at(a, e0, -0.25), B = at(mid, 0.72, 0), Z = at(z, e1, 0.25);
        M.mass(A, B, th * 0.7, th, mat, 0.5); M.mass(B, Z, th, th * 0.6, mat, 0.5);
      }
    };
    // A piece of burnt crust lying over the flesh. Its edges have lifted away.
    const crust = (p, out, along, size, seed) => {
      if (M.face(out) < -0.5) return;
      const x = M.norm(along), y = M.norm(M.cross(out, x)), pts = [];
      for (let i = 0; i < 7; i++) { const g = i / 7 * TAU, rr = size * (0.65 + hash2(i, seed, 3) * 0.6); pts.push(M.add(M.add(M.add(p, x, Math.cos(g) * rr * 1.25), y, Math.sin(g) * rr * 0.85), out, 0.6 + hash2(i, seed) * 1.6)); }
      M.poly(pts, 'char', { b: pts.map((_, i) => hash2(i, seed, 5) * 0.16 - 0.1) });
      for (let i = 0; i < 1; i++) M.horn(pts[i * 3], way(out, 1, M.sub(pts[i * 3], p), 0.16), out, 3 + hash2(i, seed) * 3, 1.1, 'char', 2, 1.3);
    };

    // ---- legs: an animal's, standing on its toes
    const shins = [];
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, [hp, kn, hk] = J['l' + i].map(M.L), tF = way(b.F, 1, b.S, sd * 0.3), o = { x: b.S.x * sd, y: b.S.y * sd, u: 0 };
      const pad = on(M.add(M.add(hk, tF, 6.5), up, -11)), th = M.norm(M.sub(kn, hp)), sh = M.norm(M.sub(hk, kn));
      muscle(hp, kn, 7.6, 7, 0.35, 'raw', 0.6, 0.4);
      crust(M.add(M.mix(hp, kn, 0.45), tF, 6.2), tF, th, 4.6, i + 3); crust(M.add(M.mix(hp, kn, 0.4), o, 6.4), o, th, 4.4, i + 9);
      M.ball(M.add(kn, tF, 0.8), 4.6, 'char', 1.3); M.horn(M.add(kn, tF, 3), way(tF, 1, up, 0.5), up, 8, 1.9, 'horn', 3);
      M.mass(kn, hk, 4.6, 2.6, 'char'); M.mass(M.add(M.mix(kn, hk, 0.12), tF, -2), M.mix(kn, hk, 0.62), 4.2, 2.4, 'char');
      M.ball(hk, 3, 'char'); M.horn(M.add(hk, tF, -1.6), way(tF, -1, up, 0.55), up, 8, 1.6, 'horn', 3);
      M.mass(hk, pad, 2.8, 3.2, 'char', 1.1); M.mass(M.add(M.mix(hk, pad, 0.2), tF, 1.6), M.add(pad, up, 1.6), 1.8, 2, 'char', 1.4);
      for (const z of [-1, 0, 1]) { const e = M.add(M.add(pad, tF, 3.4), o, z * 2.8); M.mass(pad, e, 2.5, 1.7, 'char', 1.3); M.horn(e, way(tF, 1, up, -0.12, o, z * 0.25), neg(up), 5.4, 1.4, 'horn', 2, 1.5); }
      M.horn(M.add(pad, tF, -1.5), way(tF, -1, up, -0.1), neg(up), 4, 1.1, 'horn', 2);
      shins.push([kn, hk, tF, hp, th, sh]);
    }

    // ---- tail: spined, with something like a closed bud on the end of it
    if (J.tail) {
      const T = J.tail.map(p => on(M.L(p))), n = T.length;
      for (let i = 1; i < n; i++) {
        const r = lerp(4.4, 1.5, (i - 1) / (n - 1)); M.mass(T[i - 1], T[i], r, lerp(4.4, 1.5, i / (n - 1)), i % 2 ? 'raw' : 'char');
        M.horn(M.add(T[i - 1], up, r * 0.6), way(up, 1, M.sub(T[i], T[i - 1]), 0.08), M.sub(T[i], T[i - 1]), 5.6 - i * 0.5, 1.1, 'horn', 2);
      }
      const e = T[n - 1], d = M.norm(M.sub(e, T[n - 2])), s = M.norm(M.cross(d, Math.abs(d.u) > 0.9 ? b.F : up)), v = M.norm(M.cross(d, s));
      M.mass(e, M.add(e, d, 5), 2.4, 3, 'flesh', 1);
      for (let k = 0; k < 5; k++) { const a = k / 5 * TAU, r = way(s, Math.cos(a), v, Math.sin(a)); M.horn(M.add(M.add(e, d, 0.5), r, 1.6), way(d, 1, r, 0.55), way(d, 1, r, -0.5), 11, 2, 'petal', 4, 1.3); }
    }

    // ---- a starved waist under a huge, flayed back
    M.mass(m.at(O, 0, -3.5, 0.5), m.at(O, 0, 3.5, 0.5), 6.8, 6.8, 'raw');
    M.mass(m.at(O, -1, 0, 2), m.at(belly, -1, 0, 1), 4.6, 5, 'gore', 0.6);
    for (const sd of [-1, 1]) {
      muscle(m.at(O, 1.5, sd * 4.6, 3), c.at(chest, 5, sd * 5, -7), 3.4, 5, 0.6);
      muscle(m.at(O, -3, sd * 4, 2), c.at(chest, -5, sd * 8, -2), 4.4, 6, 0.65);
      // ribs, standing out of the sides
      for (let n = 0; n < 4; n++) { const z = -11 + n * 3.2, w = 8 + n * 2.1; M.mass(c.at(chest, -4, sd * (w - 1.5), z + 2), c.at(chest, 2.6, sd * w, z), 1.3, 1.2, 'raw', 1.4); M.mass(c.at(chest, 2.6, sd * w, z), c.at(chest, 8, sd * w * 0.42, z - 1.6), 1.2, 0.9, 'raw', 1.4); }
      M.mass(c.at(belly, 0, sd * 2, 3), c.at(chest, -1, sd * 9, -1), 5, 9.5, 'gore', 0.6);
      // the chest, pulled across to each shoulder
      muscle(c.at(chest, 8, sd * 1.8, -2.5), c.at(chest, 4, sd * 20, 4), 6.2, 7, 0.4, 'raw', 0.9, 0.35);
      // the hump: three great bundles, from the spine out to the arm
      muscle(c.at(chest, -7, sd * 2, 12), c.at(chest, 0, sd * 22, 6), 8, 8, 0.45, 'raw', 0.7, 0.4);
      muscle(c.at(chest, -9, sd * 2.5, 5), c.at(chest, -3, sd * 21, 2), 7.4, 8, 0.4, 'raw', 0.8, 0.35);
      muscle(c.at(chest, -8, sd * 2.5, -6), c.at(chest, -4, sd * 18, 0), 6, 7, 0.45, 'raw', 0.8, 0.35);
      crust(c.at(chest, -7, sd * 12, 17), way(c.U, 1, c.F, -0.4, c.S, sd * 0.3), c.S, 6, sd + 21);
      crust(c.at(chest, -14.5, sd * 13, 4), way(c.F, -1, c.U, 0.3, c.S, sd * 0.3), c.S, 5.4, sd + 25);
      crust(c.at(chest, 9.4, sd * 12.5, 4.5), way(c.F, 1, c.U, 0.5), c.S, 4.2, sd + 29);
    }
    M.mass(c.at(chest, -5, -5, 7), c.at(chest, -5, 5, 7), 10, 10, 'raw', 0.5);
    for (const sd of [-1, 1]) { muscle(c.at(chest, -12, sd * 4, 10), c.at(chest, 12, sd * 3, 9), 6, 6, 0.4, 'raw', 0.8, 0.5); muscle(c.at(chest, 13, sd * 3, 7), c.at(chest, -2, sd * 20, 8), 5, 6, 0.5, 'raw', 0.7, 0.4); }
    M.mass(c.at(chest, -3, 0, 2), c.at(belly, -1, 0, 2), 9, 5, 'gore', 0.5);
    // The crown of the hump is burnt black. Bare muscle there looks like a second face behind its horns.
    M.mass(c.at(chest, 1, -10, 10), c.at(chest, -1, 8, 12), 10, 11.4, 'char', 0.7); M.mass(c.at(chest, 8, -4, 9), c.at(chest, 7, 6, 10), 8, 7, 'char', 0.7);
    // its spine has come through the skin
    for (let n = 0; n < 8; n++) {
      const t = n / 7, p = n < 5 ? c.at(chest, -8 - Math.sin(t * 4) * 6.5, 0, 17 - n * 6.4) : m.at(belly, -6.4, 0, -2 - (n - 5) * 5), out = n < 5 ? way(c.F, -1, c.U, 1.1 - n * 0.34) : way(m.F, -1, m.U, 0.1);
      M.mass(M.add(p, c.S, -1.8), M.add(p, c.S, 1.8), 1.9, 1.9, 'bone', 1.3); M.horn(p, out, M.sub(none, up), [10, 12, 10, 8, 6, 5, 5, 4][n], 1.9, 'bone', 3, 1.5);
    }
    // what moves under its back before the wings come
    for (const [g, sd] of [[W.gR, 1], [W.gL, -1]]) {
      const p = c.at(chest, ES_ROOT[0] - 4, sd * ES_ROOT[1], ES_ROOT[2]), rr = 3 + W.bulge * 6 * (1 + M.wave(sd, 0.5) * 0.14);
      if (sd < 0 && W.lost) { ES_stump(M, p, c, way); continue; }
      if (g < 0.02) { M.mass(p, M.add(p, c.U, -4), rr, rr * 0.7, W.bulge > 0.6 ? 'gore' : 'raw', 1.6); continue; }
      // the torn edge it came out of
      for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; M.horn(M.add(M.add(p, c.S, Math.cos(a) * 4), c.U, Math.sin(a) * 5.6), way(c.F, -1, c.S, Math.cos(a) * 1.1, c.U, Math.sin(a) * 1.1), c.F, 5 + hash2(k, sd + 3) * 4, 1.6, k % 3 ? 'gore' : 'flesh', 3, 1.5); }
      M.ball(p, 5.4, 'gore', 1.2);
    }

    // ---- rags: long filthy strips, some dragging on the floor, with a few burnt petals left among them
    for (let k = 0; k < 15; k++) {
      const a = (k - 7) * 0.42 + 0.1, d = way(b.F, Math.cos(a), b.S, Math.sin(a)), e = { x: -d.y, y: d.x, u: 0 }, petal = k % 5 === 2, len = 22 + hash2(k, 61) * 24 + (Math.cos(a) < -0.3 ? 8 : 0), w = petal ? 5.4 : 2.6 + hash2(k, 62) * 2;
      const root = M.add(m.at(O, 0, 0, 5), d, 6.8 + (k % 2) * 0.8), fall = way(up, -1, d, 0.24 + hash2(k, 63) * 0.2 + M.wave(k, 0.16) * 0.06, drag, 0.6), mat = petal ? 'petal' : 'rag';
      const sway = t => M.wave(k * 0.7 + t * 2, 0.15) * t * 2, P = (t, sd) => on(M.add(M.add(M.add(root, fall, len * t), e, sd * w * (petal ? Math.sin(Math.PI * (0.25 + t * 0.7)) : 1 - t * 0.45) + sway(t)), d, (hash2(k, Math.round(t * 4), 7) - 0.5) * 3));
      let last = [P(0, -1), P(0, 1)];
      for (let n = 1; n <= 3; n++) {
        const t = n / 4, next = [P(t, -1), P(t, 1)], lit = 0.06 + hash2(k, n, 9) * 0.16 + (petal ? 0.1 : 0);
        M.poly([last[0], last[1], next[1], next[0]], mat, { b: [lit, lit + 0.1, lit + 0.06, lit - 0.06] }); last = next;
      }
      // torn into two ends
      M.poly([last[0], M.mix(last[0], last[1], 0.55), P(1, -0.7)], mat, { b: 0.1 }); M.poly([M.mix(last[0], last[1], 0.4), last[1], P(0.86, 0.9)], mat, { b: 0.2 });
    }
    // cord, wound round and round its waist
    for (let n = 0; n < 3; n++) for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, rr = 6.9 - n * 0.5, at = g => m.at(O, Math.cos(g) * rr, Math.sin(g) * (rr + 1.4), 4 + n * 2.6 + Math.sin(g * 2 + n * 2) * 0.9); M.mass(at(a), at(a + TAU / 9), 1.3, 1.3, n % 2 ? 'char' : 'rag', 1.1); }

    // ---- its swords, when they're put away: bare on its back, held by hooks of its own bone
    for (const [k, id, sd] of [['R', 'silver', 1], ['L', 'crystal', -1]]) {
      const B = esBack(c.F, c.S, c.U, sd), home = q[id] === 'home', open = J.hooks ? J.hooks[k] : home ? 0 : 1, p = M.add(chest, B.at, 1), n = M.norm(M.cross(B.d, B.side)), out = n.x * c.F.x + n.y * c.F.y + n.u * c.F.u > 0 ? neg(n) : n;
      // (the wings come out where the hooks were)
      if ((sd > 0 ? W.gR : W.gL) < 0.25 && !(sd < 0 && W.lost)) for (const [x, w] of [[24, 10.5], [39, 10]]) for (const e of [-1, 1]) {
        const a = M.add(M.add(M.add(p, B.d, x), B.side, e * w * (0.86 - open * 0.3)), out, -5);
        const b1 = M.add(M.add(a, out, lerp(9, 5, open)), B.side, e * lerp(1, 2.5, open)), tip = M.add(M.add(b1, out, lerp(1.5, 3, open)), B.side, -e * lerp(w * 0.72, -2, open));
        // each one is a rib that has grown out through its back
        M.mass(M.mix(c.at(chest, -6, 0, x < 30 ? 6 : -6), a, 0.45), a, 2.8, 2.4, 'bone', 1);
        M.mass(a, b1, 2.3, 1.8, 'bone', 1.2); M.horn(b1, M.norm(M.sub(tip, b1)), neg(out), lerp(8.5, 5, open), 1.8, 'bone', 3, 1.5);
      }
      if (home) ES_sword(M, id, p, B.d, B.side, 0, 0);
    }

    // ---- arms: burnt to the elbow, with long claws
    const arms = [];
    for (const [k, sd, id] of [['R', 1, 'silver'], ['L', -1, 'crystal']]) {
      const [sh, el, ha] = J['a' + k].map(M.L), o = { x: c.S.x * sd, y: c.S.y * sd, u: c.S.u * sd }, fore = M.norm(M.sub(ha, el)), arm = M.norm(M.sub(el, sh));
      const back = M.norm(M.cross(arm, M.cross(c.F, arm)));
      muscle(M.add(M.add(sh, o, -5), c.U, 5), M.mix(sh, el, 0.5), 8.6, 8, 0.4, 'raw', 0.6, 0.3);
      muscle(M.mix(sh, el, 0.1), el, 6.8, 7, 0.5, 'raw', 0.5, 0.4);
      M.ball(el, 4.6, 'char', 1.1); M.horn(M.add(el, arm, 1), way(arm, 1, fore, -0.9), neg(fore), 11, 2.4, 'bone', 4, 1.4);
      // the forearm is the thickest part of it. The flesh runs out into burnt crust toward the hand
      muscle(el, M.mix(el, ha, 0.72), 7.6, 8, 0.35, 'raw', 0.6, 0.5);
      M.mass(M.mix(el, ha, 0.5), M.mix(el, ha, 0.8), 5.4, 4.8, 'char', 0.9); M.mass(M.mix(el, ha, 0.75), ha, 4.8, 4, 'char');
      for (const [t, g, z] of [[0.3, 1, 4.6], [0.5, -1, 4.4], [0.66, 0.4, 4]]) { const out = way(o, g, c.F, 0.7, back, 0.3); crust(M.add(M.mix(el, ha, t), out, 6.6 - t * 2), out, fore, z, g * 7 + sd + 40); }
      M.horn(M.add(M.mix(el, ha, 0.7), o, 3.6), way(o, 1, fore, -0.8), neg(fore), 8, 1.7, 'horn', 3);
      // strips of cloth tied round the arm, with loose ends
      for (const t of [0.56, 0.66]) { const p = M.mix(sh, el, t); M.mass(M.add(p, o, -1.6), M.add(p, o, 1.6), 6, 6, 'rag', 0.7); }
      { const p = M.add(M.mix(sh, el, 0.62), o, 5), w = M.wave(sd * 2, 0.17) * 2; M.poly([p, M.add(p, c.F, 3), on({ x: p.x + drag.x * 12 + w + o.x * 4, y: p.y + drag.y * 12 + o.y * 4, u: p.u - 17 })], 'rag', { b: 0.14 }); M.poly([M.add(p, c.F, -2), p, on({ x: p.x + drag.x * 9 - w, y: p.y + drag.y * 9, u: p.u - 11 })], 'rag', { b: 0.24 }); }
      // burnt spikes on the shoulder
      for (let n = 0; n < 3; n++) M.horn(M.add(M.add(M.add(sh, o, n * 3.4 - 5), c.U, 10 - n * 2.6), c.F, -3 + n), way(c.U, 1 - n * 0.22, o, 0.3 + n * 0.34, c.F, -0.5), c.F, 14 - n * 2.6 + (sd > 0 ? n % 2 : 1 - n % 2) * 4, 2.6 - n * 0.3, 'char', 4, 1.3);
      M.ball(ha, 4.4, 'char'); M.mass(ha, M.add(ha, fore, 3), 4.3, 3.8, 'char', 1.1);
      const held = q[id] === 'hand', side = M.norm(M.cross(fore, Math.abs(fore.u) > 0.95 ? c.F : up));
      // on its face, its palms are flat against the cheekbones and its fingers spread up over its eyes
      if (J.face > 0.5) {
        const pm = M.add(M.add(ha, h.U, 5), h.F, -1.5); M.mass(ha, pm, 4.4, 4.2, 'char', 1.1);
        for (let n = -1.5; n <= 1.5; n++) { const a = M.add(M.add(pm, h.S, n * 2.4), h.U, 2), k = M.add(M.add(M.add(a, h.U, 6 - Math.abs(n)), h.S, n * 1.5), h.F, -1.5); M.mass(a, k, 1.8, 1.5, 'char', 1.6); M.horn(k, way(h.U, 1, h.S, n * 0.2, h.F, -0.5), way(h.F, -1), 8, 1.5, 'horn', 3, 1.9); }
      } else for (let n = -1.5; n <= 1.5; n++) {
        const a = M.add(M.add(ha, side, n * 2.4), fore, 3.6);
        if (held) { M.mass(a, M.add(a, fore, 2.4), 1.9, 1.6, 'char', 1.3); M.ball(M.add(a, fore, 2.6), 1.7, 'raw', 1.2); }
        else { const k = M.add(M.add(a, fore, 6), side, n * 1.4); M.mass(a, k, 1.8, 1.4, 'char', 1.3); M.horn(k, way(fore, 1, c.F, -0.25, side, n * 0.1), way(fore, 0.6, c.F, -1), 9.5 - Math.abs(n), 1.5, 'horn', 4, 1.7); }
      }
      if (!held && !(J.face > 0.5)) M.horn(M.add(ha, side, -3.6), way(side, -1, fore, 0.7), fore, 10, 1.8, 'horn', 4, 1.5);
      if (held) { const sd2 = J[k === 'R' ? 'wSd' : 'vSd']; ES_sword(M, id, ha, M.norm(M.D(k === 'R' ? J.w : J.v)), sd2 ? M.norm(M.D(sd2)) : c.S, hot, holy); }
      arms.push([sh, el, ha, o]);
    }

    // ---- neck and mane
    // its neck comes forward and down out of the hump
    const nape = c.at(chest, 2, 0, 9), skull = h.at(head, -5, 0, 2);
    muscle(nape, skull, 7.4, 8, 0.35, 'raw', 0.8, 0.55); M.mass(nape, neck, 8, 6, 'raw', 0.7);
    for (const sd of [-1, 1]) muscle(c.at(chest, 5, sd * 7, 6), h.at(head, -3, sd * 4, -3), 3, 5, 0.5);
    for (let n = 0; n < 3; n++) { const p = M.add(M.mix(nape, skull, 0.15 + n * 0.3), c.U, 6); M.horn(p, way(c.F, -1, c.U, 0.5), neg(c.F), 4, 1.6, 'bone', 2, 1.5); }
    const lock = (p, d, len, rr) => M.horn(p, way(d, 1, drag, 0.3, up, M.wave(p.x + rr, 0.15) * 0.05), way(up, -1, drag, 0.8), len, rr, 'mane', 5, 0.8);
    // thin matted ropes of hair, hanging
    for (let k = 0; k < 5; k++) for (const sd of [-1, 1]) lock(M.add(M.mix(nape, skull, k / 4), c.S, sd * (6 - k * 0.3)), way(c.S, sd, c.U, 0.4, c.F, -0.5), 20 + hash2(k, sd + 3) * 14, 1.9);
    for (let k = 0; k < 4; k++) for (const sd of [-1, 1]) lock(h.at(head, -6, sd * (2 + k * 1.5), 6 - k * 2), way(h.F, -1, h.S, sd * 0.7, h.U, 0.2), 17 + hash2(k, sd + 8) * 10, 1.8);

    // ---- the head: a long bone face, no nose, no lips
    const HZ = 1.6, H = (fw, s, u) => h.at(head, fw * HZ, s * HZ, u * HZ + 1), jaw = 0.3 + clamp(J.jaw, 0, 1.2) * 0.75, hm = (a, z, ra, rb, mt, gl) => M.mass(a, z, ra * HZ, rb * HZ, mt, gl);
    hm(H(-2.6, 0, 2), H(1.2, 0, 2.2), 5.2, 4.8, 'bone', 1.1);
    hm(H(2, 0, 1.4), H(8.4, 0, -2.2), 4.2, 2.1, 'bone', 1.3);
    hm(H(-4.4, 0, 0.6), H(-1.6, 0, 1), 5.2, 5.4, 'raw', 0.8);                          // flesh still grips the back of the skull
    hm(H(1, 0, 4.6), H(7.2, 0, 0.4), 1.3, 0.8, 'bone', 1.6);
    for (const sd of [-1, 1]) {
      hm(H(4.5, sd * 0.9, 3.5), H(-0.6, sd * 5, 4.8), 1.5, 1.7, 'bone', 1.5);        // brow
      hm(H(4.3, sd * 2.6, 1.4), H(2.4, sd * 3.9, 2), 1.1, 1.1, 'void', 0);            // socket
      hm(H(0.2, sd * 4.6, -0.4), H(4.6, sd * 2.6, -1.4), 1.5, 1, 'bone', 1.4);        // cheekbone
      for (let t = 0; t < 4; t++) M.horn(H(8 - t * 1.6, sd * (1 + t * 0.5), -3 + t * 0.2), way(h.U, -1, h.F, 0.15), neg(h.U), (t ? 4.2 - t * 0.5 : 6.4) + hash2(t, sd + 2) * 1.5, 1.15, 'bone', 2, 1.6);
    }
    // its jaw never quite shuts, and strings of flesh hold it on
    const cj = Math.cos(jaw), sj = Math.sin(jaw), Jw = (fw, s, u) => H(0.4 + fw * cj + u * sj, s, -2 - fw * sj + u * cj);
    if (jaw > 0.15) hm(H(1, 0, -2.4), Jw(4.5, 0, -0.4), 2.8, 1.6, 'flesh', 1.4);
    for (const sd of [-1, 1]) {
      hm(Jw(-0.6, sd * 3.8, -0.6), Jw(6.6, sd * 1, -2), 1.6, 1.1, 'bone', 1.3);
      for (let t = 0; t < 4; t++) M.horn(Jw(6.4 - t * 1.5, sd * (1 + t * 0.6), -1.4), way(h.U, cj, h.F, sj + 0.1, h.S, sd * 0.2), h.U, (t ? 3 : 5.4) + hash2(t, sd + 6) * 1.4, 1, 'bone', 2, 1.6);
      for (let t = 0; t < 3; t++) M.mass(H(2.4 - t * 1.1, sd * (3.8 + t * 0.3), -1), Jw(1.8 - t * 1.1, sd * (3.2 + t * 0.2), -1), 0.8, 0.6, t % 2 ? 'gore' : 'raw', 1.3);
    }
    M.horn(Jw(6.2, 0, -2.4), way(h.U, -1, h.F, 0.4), neg(h.U), 5, 1.2, 'bone', 2);
    // horns, closed like a bud over an empty space
    const tips = [];
    for (const sd of [-1, 1]) {
      // (crooked, and not quite a pair)
      const w = sd > 0 ? 1 : 0.6, P = [H(-1.4, sd * 3.6, 4.6), H(-2.2, sd * 10.5, 5), H(-5.6, sd * 14.5, 11.5 + w), H(-5, sd * (12 + w * 1.6), 20), H(-6.4, sd * 10.4, 26 + w), H(-4, sd * 3.4, 30.5 + w * 2), H(-3, sd * 4.4, 34 + w * 3)];
      if (worn.horns) {
        // snapped off half way, one lower than the other, with splinters round the break
        const n = sd > 0 ? 4 : 3, e = curve(P.slice(0, n), 4.8, 3.2, 'horn', 1.3, 4), d = M.norm(M.sub(P[n - 1], P[n - 2]));
        tips.push(e);
        for (let k = 0; k < 4; k++) { const a = k / 4 * TAU, o2 = way(h.F, Math.cos(a), h.S, Math.sin(a)); M.horn(M.add(e, o2, 1.6), way(d, 1, o2, 0.35), d, 3.5 + hash2(k, sd + 4) * 4, 1.4, k % 2 ? 'bone' : 'horn', 2, 1.6); }
        for (let k = 1; k < n - 1; k++) M.ball(P[k], 4.9 - k * 0.55, 'horn', 1.5);
        M.horn(H(-2.6, sd * 4.6, 3), way(h.F, -0.6, h.S, sd, h.U, -0.1), neg(h.U), 11, 1.8, 'horn', 4, 1.4);
        continue;
      }
      tips.push(curve(P, 4.8, 0.7, 'horn', 1.3, 4));
      for (let k = 1; k < 5; k++) { M.ball(P[k], 4.9 - k * 0.55, 'horn', 1.5); M.ball(M.mix(P[k], P[k + 1], 0.5), 4.4 - k * 0.5, 'horn', 1.3); }
      M.horn(P[2], way(h.S, sd, h.U, 0.5), h.U, 8, 1.5, 'horn', 3, 1.4); M.horn(P[3], way(h.S, sd, h.U, 0.9), h.U, 6, 1.2, 'horn', 3, 1.4);
      M.horn(H(-2.6, sd * 4.6, 3), way(h.F, -0.6, h.S, sd, h.U, -0.1), neg(h.U), 11, 1.8, 'horn', 4, 1.4);
    }
    const ring = H(-5.4, 0, 17.4), RR = 12.5;
    if (holy > 0.02) for (let i = 0; i < 24; i++) {
      const a0 = i / 24 * TAU + f.tick * 0.02, a1 = a0 + TAU / 24, r = RR * (0.5 + holy * 0.5), at = (a, v) => M.add(M.add(ring, h.S, Math.sin(a) * v), h.U, Math.cos(a) * v);
      if (hash2(i, 77) > holy) continue;
      M.mass(at(a0, r), at(a1, r), 0.8, 0.8, 'ring', 0);
      if (i % 3 === 0) M.rod(at(a0, r + 1.5), at(a0, r + 4.5 * holy + M.wave(i, 0.4)), 'ring', 0.7);
    }

    // ---- the wings
    const out = [];
    for (const [k, sd] of [['R', 1], ['L', -1]]) if (W['g' + k] > 0.02) out.push(ES_wing(M, c, chest, sd, W['g' + k], W, f, drag));
    // the one it has torn off, in its right fist: it goes on the way the forearm points, and hangs from there
    if (W.held && W.L) {
      const [, el, ha] = arms[0], fore = M.norm(M.sub(ha, el)), d = fore.u;
      let U2 = M.add(up, fore, -d); if (Math.hypot(U2.x, U2.y, U2.u) < 0.35) U2 = M.add(U2, c.F, -0.6);
      U2 = M.norm(M.add(U2, fore, -(U2.x * fore.x + U2.y * fore.y + U2.u * fore.u)));
      ES_wing(M, { F: c.F, S: neg(fore), U: U2 }, ha, -1, 1, { ...W.L, wD: 0, wet: Math.max(W.wet, 0.32) }, f, drag, { p0: M.add(ha, fore, -3), free: true });
      M.ball(M.add(ha, fore, -2), 4.6, 'gore', 1.2);
    }

    M.flush();
    ES_rim(K);

    // ---- what goes on last
    const C = K.C, beat = 0.5 + 0.5 * Math.sin(f.tick * 0.22), v = Math.max(hot, beat * 0.45), E = n => R.fire[n];
    const crack = (p, z, e = 2.6) => { const k = M.add(M.mix(p, z, 0.5), c.S, 1.3); M.line(p, k, E(v > 0.6 ? 2 : 1), e, true); M.line(k, z, E(v > 0.8 ? 2 : 1), e, true); };
    if (M.face(c.F) > -0.1) {
      crack(c.at(chest, 14, 0.4, 3), c.at(chest, 11, -0.8, -6), 6); crack(c.at(chest, 11, -0.8, -6), m.at(belly, 6, 0.6, -2), 6);
      crack(c.at(chest, 12, -0.8, -1), c.at(chest, 10, -9, -3), 6);
      M.glow(c.at(chest, 8, 0, -1), 9, 0.1 + v * 0.16, C.glow);
    }
    for (const [, el, ha, o] of arms) { crack(M.add(M.mix(el, ha, 0.52), c.F, 6), M.add(ha, o, 2.4), 4); if (hot > 0.2) M.glow(ha, 7, hot * 0.22, C.glow); }
    for (const [kn, hk, tF] of shins) crack(M.add(M.mix(kn, hk, 0.2), tF, 3), M.add(hk, tF, 1.6), 4);
    if (M.face(h.F) > -0.2 && !(J.face > 0.5)) for (const sd of [-1, 1]) {
      if (M.face(way(h.F, 1, h.S, sd * 0.8)) < 0.02) continue;
      M.line(H(5, sd * 2.1, 1.3), H(3.8, sd * 3.6, 2.4), holy > 0.5 ? R.ring[2] : C.eyeP, 3.6);
      M.glow(H(4.6, sd * 2.8, 1.8), 2.6, 0.14, holy > 0.5 ? C.holy : C.glow);
    }
    if (holy > 0.05) { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; M.glow(M.add(M.add(ring, h.S, Math.sin(a) * RR), h.U, Math.cos(a) * RR), 6, 0.1 * holy, C.holy); } }
    // embers, like petals, rise off it
    for (let k = 0; k < 7; k++) {
      const t = (f.tick * 0.03 + k / 7) % 1, r = M.rnd(k, 0.03), from = k % 2 ? arms[k % 4 >> 1][1] : c.at(chest, -2, (r - 0.5) * 22, 6);
      M.ember(M.add(M.add(from, up, t * 26), b.S, Math.sin(t * 5 + k * 2) * 5), t > 0.5 ? (holy > 0.5 ? C.holy : C.glow) : C.hot, 0.8 * (1 - t));
    }
    f.m.tips = tips;
  },
};

// The same as M.poly for a shape that ignores the light, but it works out where each row starts and
// ends. Feathers are long and thin, so M.poly spends most of its time on pixels outside them.
function ES_fill(pts, mat, bs, dz) {
  const q = pts.map(M.Q), m = MO.K.m[mat], Z = SC.z, V2 = SC.v, N = SC.m, B = SC.b, SW = PR.SW;
  for (let t = 1; t < q.length - 1; t++) {
    const a = q[0], b = q[t], c = q[t + 1], ax = a.x - PR.ox, ay = a.y - PR.oy, bx = b.x - PR.ox, by = b.y - PR.oy, cx = c.x - PR.ox, cy = c.y - PR.oy;
    const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(den) < 1e-4) continue;
    const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), y1 = Math.min(PR.h - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
    const ka = (by - cy) / den, kb = (cy - ay) / den;
    for (let y = y0; y <= y1; y++) {
      const py = y + 0.5;
      let lo = Infinity, hi = -Infinity;
      for (let e = 0; e < 3; e++) {
        const x0 = e === 0 ? ax : e === 1 ? bx : cx, v0 = e === 0 ? ay : e === 1 ? by : cy, x1 = e === 0 ? bx : e === 1 ? cx : ax, v1 = e === 0 ? by : e === 1 ? cy : ay;
        if ((v0 <= py) === (v1 <= py)) continue;
        const x = x0 + (x1 - x0) * (py - v0) / (v1 - v0);
        if (x < lo) lo = x; if (x > hi) hi = x;
      }
      const xa = Math.max(0, Math.ceil(lo - 0.505)), xb = Math.min(PR.w - 1, Math.floor(hi - 0.495));
      if (xa > xb) continue;
      if (xa < B[0]) B[0] = xa; if (xb > B[2]) B[2] = xb; if (y < B[1]) B[1] = y; if (y > B[3]) B[3] = y;
      for (let x = xa; x <= xb; x++) {
        const wa = ka * (x + 0.5 - cx) + (cx - bx) / den * (py - cy), wb = kb * (x + 0.5 - cx) + (ax - cx) / den * (py - cy), wc = 1 - wa - wb, z = wa * a.z + wb * b.z + wc * c.z + dz, i = y * SW + x;
        if (z <= Z[i]) continue;
        Z[i] = z; N[i] = m; V2[i] = wa * bs[0] + wb * bs[t] + wc * bs[t + 1];
      }
    }
  }
}

// Where its left wing was, once it has torn it off: a raw hole, the snapped bone of the wing standing out of it,
// strips of torn flesh round it and the stubs of a few feathers.
function ES_stump(M, p, c, way) {
  const out = way(c.S, -1, c.U, 0.9, c.F, -0.45), side = M.norm(M.cross(out, c.F)), e = M.add(p, out, 13);
  M.ball(p, 6.4, 'gore', 0.9); M.ball(M.add(p, out, 2), 4.6, 'flesh', 1.2);
  M.mass(M.add(p, out, 1), e, 3.8, 2.8, 'bone', 1.3); M.mass(M.add(p, out, 3), M.add(p, out, 8), 4.2, 3.4, 'gore', 0.9);
  for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + 0.4, o2 = M.norm(M.add(M.add({ x: 0, y: 0, u: 0 }, side, Math.cos(a)), M.cross(out, side), Math.sin(a))); M.horn(M.add(e, o2, 1.4), way(out, 1, o2, 0.3), out, 3 + hash2(k, 41) * 3.5, 1.3, 'bone', 2, 1.6); }
  for (let k = 0; k < 9; k++) {
    const a = k / 9 * TAU, o2 = M.norm(M.add(M.add({ x: 0, y: 0, u: 0 }, side, Math.cos(a)), M.cross(out, side), Math.sin(a)));
    M.horn(M.add(p, o2, 5.4), way(out, 0.7, o2, 1, c.U, -0.5), out, 5 + hash2(k, 43) * 6, 1.7, k % 3 ? 'gore' : 'flesh', 3, 1.3);
  }
  for (let k = 0; k < 4; k++) M.horn(M.add(M.add(p, out, 4 + k * 1.6), side, (k - 1.5) * 2.2), way(out, 1, c.U, 0.4, side, (k - 1.5) * 0.3), c.F, 4 + hash2(k, 47) * 3, 1.1, k % 2 ? 'stain' : 'soak', 2, 1.5);
}

// One wing. Every feather is two flat halves either side of its shaft. They overlap in three layers:
// long flight feathers, then two rows of shorter ones, then the soft leading edge over the bone.
function ES_wing(M, c, chest, sd, grow, W, f, drag, o = {}) {
  const up = { x: 0, y: 0, u: 1 }, none = { x: 0, y: 0, u: 0 }, A = sd < 0 && W.L ? W.L : W;
  // it half follows the lean of the chest and half stays level (o.free: a wing that isn't on its back any more
  // keeps the frame it is given, and o.p0 is where its torn end is)
  const U = o.free ? M.norm(c.U) : M.norm(M.add(c.U, up, 0.9)), S = M.norm({ x: c.S.x * sd, y: c.S.y * sd, u: c.S.u * sd }), F = M.norm(M.cross(U, M.add(none, c.S, 1))), fw = F.x * c.F.x + F.y * c.F.y + F.u * c.F.u < 0 ? M.sub(none, F) : F;
  const dir = (e, w) => M.norm(M.add(M.add(M.add(none, S, Math.cos(e) * Math.cos(w)), fw, -(Math.abs(Math.cos(e)) * 0.75 + 0.25) * Math.sin(w)), U, Math.sin(e)));
  const g = clamp(grow, 0, 1), lift = (W.wD || 0) * sd, fu = A.furl, sw = A.wS;
  const eU = A.wU + lift, eF = A.wF + lift, eH = A.wH + lift * 1.3;
  const p0 = o.p0 || c.at(chest, ES_ROOT[0], sd * ES_ROOT[1], ES_ROOT[2]), p1 = M.add(p0, dir(eU, sw + 0.15), 33 * g), curl = Math.min(0, sw), sF = sw + curl * 1.05, sH = sw + curl * 1.7, p2 = M.add(p1, dir(eF, sF), 35 * g), p3 = M.add(p2, dir(eH, sH + 0.1), 22 * g);
  const arm = [p0, p1, p2, p3], len = [33, 35, 22], total = 90;
  const along = t => { let d = t * total; for (let i = 0; i < 3; i++) { if (d <= len[i] || i === 2) return M.mix(arm[i], arm[i + 1], Math.min(1, d / len[i])); d -= len[i]; } };
  const wet = W.wet, // the blood leaves the feathers nearest its body first, and the wingtips last. 0 clean, 1 all of it
    stain = (i, r, t) => (wet < 0.02 ? 0 : clamp((wet * 1.6 - hash2(i, r, 9) * 0.3 - t * 0.75) * 1.9, 0, 1));

  // t: 0 at the wing's tip, 1 against its body
  const feather = (root, d, L, w, i, row, z, nrm, t) => {
    if (L < 2) return;
    // the width of a feather lies in the wing, so it is never edge-on when the wing isn't
    const e = M.norm(M.cross(nrm, d)), bend = M.wave(i * 0.5 + row, 0.2) * 0.5 * (1 - fu), at = (x, s, n = 0) => M.add(M.add(M.add(root, d, x * L), e, s * w), nrm, n);
    const bl = stain(i, row + sd * 3 + 5, t), mat = bl > 0.72 ? 'soak' : bl > 0.3 ? 'stain' : 'plume', end = bl > 0.42 ? 'soak' : bl > 0.08 ? 'stain' : row ? 'plume' : 'tip', o = row === 0 ? 0 : 0.06, v = hash2(i, row, 4) * 0.08 - 0.04;
    const lite = 0.23 + o + v, dark = 0.02 + o + v, cut = row === 0 ? 0.74 : 0.8;
    ES_fill([at(0, 0), at(0.1, -0.7), at(cut, -1, bend), at(cut, 0, bend)], mat, [0.28, dark + 0.1, dark + 0.4, lite + 0.42], z);
    ES_fill([at(0, 0), at(cut, 0, bend), at(cut, 0.9, bend), at(0.1, 0.6)], mat, [0.34, lite + 0.42, lite + 0.36, lite + 0.1], z);
    ES_fill([at(cut, 0, bend), at(cut, -1, bend), at(0.92, -0.8, bend * 2), at(1, 0.1, bend * 2)], end, [0.56, 0.22, 0.1, 0.5], z);
    ES_fill([at(cut, 0, bend), at(1, 0.1, bend * 2), at(0.94, 0.75, bend * 2), at(cut, 0.9, bend)], end, [0.7, 0.76, 0.86, 0.64], z);
    // the edge that the next one throws a shadow on
    M.rod(at(0.14, -0.85), at(cut, -1.05, bend), mat, 0.1, z + 0.2); M.rod(at(cut, -1.05, bend), at(0.92, -0.85, bend * 2), end, 0.12, z + 0.2);
  };
  const eI = A.wI + lift * 0.5, rows = [[23, 1, 4.6], [20, 0.55, 4.2], [18, 0.31, 3.6], [16, 0.17, 3]];
  rows.forEach(([n, k, w], row) => {
    for (let j = 0; j < n; j++) {
      const t = j / (n - 1), a = Math.pow(t, 0.82), ang = lerp(lerp(eH, eI, a), eF, fu * 0.88);
      const tipy = t < 0.4 ? lerp(64, 80, Math.sin(t / 0.4 * Math.PI * 0.8)) : lerp(72, 46, smooth((t - 0.4) / 0.6));
      // wild, not preened: no two are the same length, they don't lie quite straight, and some are gone
      const wild = 0.82 + hash2(j, row + 2, sd + 5) * 0.28, skew = (hash2(j, row + 7, sd + 2) - 0.5) * 0.15 * (1 - fu);
      if (row === 0 && hash2(j, sd + 4, 11) < 0.04) continue;
      const flutter = Math.sin(f.tick * 0.24 + j * 0.55) * 0.02 * (1 - fu);
      const L = tipy * wild * k * (0.25 + 0.75 * g) * g * lerp(1, 0.72, fu), root = along(1 - t * 0.94);
      const s = lerp(sH, sw, smooth(t)), nrm = M.norm(M.cross(dir(0.1, s), dir(1.5, s)));
      feather(root, dir(ang + flutter + skew, s + 0.06 + row * 0.02), L, w * (row ? 1 : lerp(0.72, 1.06, Math.min(1, t * 2.2))) * lerp(1, 1.5, fu) * (0.5 + 0.5 * g), j, row, row * 1.8 - Math.abs(t - 0.4) * 1.2 + j * 0.02, nrm, t);
    }
  });
  // the leading edge
  const soft = wet > 0.7 ? 'soak' : wet > 0.25 ? 'stain' : 'plume';
  M.mass(p0, M.mix(p0, p1, 0.4), 6.4 * (0.5 + g * 0.5), 4.6 * g + 0.6, 'gore', 1); M.mass(p0, p1, 4.8 * (0.5 + g * 0.5), 4.2 * g + 0.6, soft, 0.6); M.mass(p1, p2, 3.4 * g + 0.6, 2.7 * g + 0.6, soft, 0.6); M.mass(p2, p3, 2.7 * g + 0.6, 1.2, soft, 0.6);
  if (g > 0.5) M.ball(p1, 3.7, soft, 0.8);
  if (fu > 0.4) M.horn(p3, dir(eH, sw), dir(eH, sw), 9 * g, 1.8, 'bone', 3, 1.5);
  return arm;
}

// ---- the swords. d: the way it points. e: its width

function ES_hilt(M, id, p, d, e) {
  const at = (x, w = 0) => M.add(M.add(p, d, x), e, w);
  if (id === 'silver') { M.mass(at(1), at(2, 6), 1.4, 0.8, 'gold', 1.4); M.mass(at(1), at(2, -6), 1.4, 0.8, 'gold', 1.4); M.mass(at(1), at(13), 1.3, 1.2, 'char'); M.ball(at(14), 2, 'silver', 1.5); } else {
    M.mass(at(1), at(12), 1.3, 1.1, 'char'); for (const s of [-1, 1]) M.horn(at(1), M.norm(M.add(M.sub({ x: 0, y: 0, u: 0 }, d), e, s * 1.6)), d, 6, 1.5, 'crystal', 2, 1.8); M.horn(at(12), d, d, 6, 1.6, 'crystal', 2, 1.8);
  }
}

const ES_LEN = { silver: 86, crystal: 84 };
// The user asked for bigger swords (2026-12-02): every length and width along both blades is this many times
// what it was drawn at (the hilts stay the size of its hands). ES_REACH: how much further its blows reach for it,
// counting its arm and body as well as the longer blade. Its slashes and its sword blows' marks use it.
const ES_BLADE = 1.35, ES_REACH = 1.2;
function ES_sword(M, id, hand, d, side, hot, holy, floor) {
  const none = { x: 0, y: 0, u: 0 }, up = { x: 0, y: 0, u: 1 };
  let n = M.cross(d, side); n = Math.hypot(n.x, n.y, n.u) < 0.25 ? M.norm(M.cross(d, up)) : M.norm(n);
  const e = M.norm(M.cross(n, d));
  // stuck in the floor, only what is above it shows
  const cut = d.u < -0.12 ? (hand.u - MO.floor) / -d.u : 1e9, snap = ES_SNAP[id], L = Math.min((snap ? 57 : ES_LEN[id]) * ES_BLADE, cut), at = (x, w = 0, z = 0) => M.add(M.add(M.add(hand, d, Math.min(x * 1.18 * ES_BLADE, L)), e, w * 1.1 * ES_BLADE), n, z * ES_BLADE);
  ES_hilt(M, id, M.add(hand, d, 5), M.sub(none, d), e);
  // (x is measured in art pixels here, along a blade that stops at the floor)
  const P = (x, w = 0, z = 0) => M.add(M.add(M.add(hand, d, Math.min(x * ES_BLADE, L)), e, w * ES_BLADE), n, z * ES_BLADE);
  if (id === 'silver') {
    // a slab: thick, squared off at a slant, with pieces broken out of its edge
    const top = [[7, 6], [20, 7], [25, 4.6], [29, 7.6], [47, 8.2], [51, 6.4], [54, 8.6], [68, 8.8], [72, 6], [76, 9.2], [86, 9.6]];
    for (const z of [-2.2, 2.2]) {
      M.poly([P(7, -5, z), P(7, 1.5, z), P(78, 1.5, z), P(74, -6.6, z)], 'silver', { b: -0.06 });
      for (let i = 0; i < top.length - 1; i++) M.poly([P(top[i][0], 1.5, z), P(top[i][0], top[i][1]), P(top[i + 1][0], top[i + 1][1]), P(Math.min(78, top[i + 1][0]), 1.5, z)], 'silver', { b: 0.2 });
      M.poly([P(78, 1.5, z), P(86, 9.6), P(74, -6.6)], 'silver', { b: 0.12 });
      M.rod(P(9, 1.5, z), P(76, 1.5, z), 'silver', 0.1, 0.6);
      for (const [x, w] of [[16, -2], [33, -3.6], [42, -1], [60, -3], [66, -1.6]]) M.rod(P(x, w, z), P(x + 7, w + 1.6, z), 'silver', 0.16, 0.6);
    }
    M.poly([P(7, -5, -2.2), P(7, -5, 2.2), P(74, -6.6, 2.2), P(74, -6.6, -2.2)], 'silver', { b: 0.04 });
    for (let i = 0; i < top.length - 1; i++) M.rod(P(top[i][0], top[i][1]), P(top[i + 1][0], top[i + 1][1]), 'silver', 0.98, 1);
    if (holy > 0.5 && L > 80 * ES_BLADE) M.rod(P(8, 7), P(86, 10.4), 'ring', 0.6, 1);
    // what is left of its guard, bound on with cord
    M.mass(P(5, -7), P(6, 8), 2.2, 1.8, 'char', 1.1); for (const x of [-9, -5, -1]) M.mass(P(x, -0.8), P(x + 1.4, 0.8), 1.9, 1.9, 'rag', 0.9);
  } else {
    // grown, not forged: heavy facets, with shards as long as a hand splitting off it
    const E = [[6, 4.4, -3.8], [17, 8, -5.8], [28, 6, -8.2], [42, 9, -6.2], [55, 6.4, -7.8], [66, 6, -4]];
    for (let i = 0; i < E.length - 1; i++) for (const z of [-3, 3]) {
      const [x0, a0, b0] = E[i], [x1, a1, b1] = E[i + 1], mid = (x0 + x1) / 2, k = i % 2, w = (hash2(i, z + 5) - 0.5) * 3;
      M.poly([P(x0, a0), P(x1, a1), P(mid, w, z)], 'crystal', { b: k ? 0.26 : 0.08 }); M.poly([P(x0, b0), P(x1, b1), P(mid, w, z)], 'crystal', { b: k ? -0.1 : 0.05 });
      M.poly([P(x0, a0), P(x0, b0), P(mid, w, z)], 'crystal', { b: 0 }); M.poly([P(x1, a1), P(x1, b1), P(mid, w, z)], 'crystal', { b: 0.18 });
    }
    for (const z of [-2, 2]) { M.poly([P(66, 6), P(66, 0.6, z), P(84, -1)], 'crystal', { b: 0.26 }); M.poly([P(66, 0.6, z), P(66, -4), P(84, -1)], 'crystal', { b: 0 }); }
    for (const [x, sg, l] of [[13, 1, 13], [24, -1, 16], [38, 1, 15], [50, -1, 13], [60, 1, 11]]) if ((x + l) * ES_BLADE < L) for (const z of [-1.2, 1.2]) M.poly([P(x - 5, sg * 4), P(x + l, sg * 13.5), P(x + 5, sg * 5, z)], 'crystal', { b: [0.02, 0.5, z > 0 ? 0.28 : 0.1] });
    for (let i = 0; i < E.length - 1; i++) M.rod(P(E[i][0], E[i][1] + 0.3), P(E[i + 1][0], E[i + 1][1] + 0.3), 'crystal', i % 2 ? 0.95 : 0.72, 1);
    // it has grown over the hilt as well
    for (const [x, w, l] of [[3, 4, 8], [1, -4, 7], [5, 5, 6]]) M.horn(P(x, w * 0.4), M.norm(M.add(M.add(none, d, 0.3), e, w)), d, l, 2.2, 'crystal', 2, 1.6);
    if (L > 80 * ES_BLADE) { const k = (MO.tick * 0.06) % 2; if (k < 1) M.glow(P(10 + k * 62), 4, 0.3 * Math.sin(k * Math.PI), '#b8ffe8'); }
  }
  // broken short: what is left ends in splinters
  if (snap && L > 50) for (const [w, l] of id === 'silver' ? [[-4, 9], [0, 4], [4, 12], [7, 6]] : [[-5, 7], [-1, 13], [3, 6], [6, 10]]) for (const z of [-1.6, 1.6]) M.poly([P(55, w - 2.4, z), P(55, w + 2.4, -z), M.add(P(L, w), d, l)], id, { b: z > 0 ? 0.4 : 0.1 });
  if (hot > 0.3 && L > 40) { const col = id === 'silver' ? '#e8f2ff' : '#7dffe0'; for (const x of [24, 44]) if (M.seen(at(x), 6)) M.glow(at(x), 8, (hot - 0.3) * 0.28, col); }
}

// A thin warm light along its upper edges, so a burnt body still shows against burnt ground.
const ES_EDGE = ['#24121e', '#4a2a3a', '#a0707a'].map(PK);
function ES_rim(K) {
  if (K.shadow) return;
  const { SW, w, h, col } = PR, B = SC.b, N = SC.m, b = SC.v, dark = new Set(['raw', 'char', 'mane', 'petal', 'rag', 'sheath', 'horn'].map(n => K.m[n]));
  for (let y = Math.max(1, B[1]); y <= Math.min(h - 2, B[3]); y++) for (let x = Math.max(1, B[0]); x <= Math.min(w - 2, B[2]); x++) {
    const i = y * SW + x;
    if (!dark.has(N[i])) continue;
    const u = !N[i - SW], l = !N[i - 1], r = !N[i + 1];
    const n = (b[i] > 0.6 ? 3 : b[i] > 0.36 ? 2 : 1) - (u || l ? 0 : 2) - (l && r ? 1 : 0);
    if ((u || l || r) && n > 0) col[i] = ES_EDGE[n - 1];
  }
}

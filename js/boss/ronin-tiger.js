'use strict';
// The spirit tiger (plan 19 section 7): the Ronin General's tiger stance sends it. An ability, never a unit.
// Redone 2026-12-09 to stand next to the crane (which the user likes) as the same kind of thing: a sumi-e ink painting
// done as detailed pixel art. Paper-white body with bold black ink stripes that taper to a point and wrap the form, the
// legs dipped in ink to the paws (like the crane's feather tips), ink rings down a heavy tail that ends in black, black
// ear backs, one vermilion eye. Sculpted and lit with the monsters' own system (js/pixel/sculpt.js), few grey tones.
// Its own skeleton, built for a big cat (the user's rule: each monster's rig fits its own body):
//   - a long, low trunk on a spine of three joints (hips, loins, withers) that gathers and stretches in the gallop
//   - heavy shoulder blades that ride up over the withers, a deep chest, a waist that tucks up to the haunches
//   - forelegs nearly straight columns: upper arm back to the elbow, forearm down to the wrist, a short pastern to a
//     big paw; hind legs in a Z: thigh forward to the knee, shin back to a high hock, a long foot down to the paw
//   - a thick neck that carries a broad head low, level with the withers or below
//   - a tail of nine bones, as long as the trunk: hanging low with its tip curled up, streaming in the run
// Its gallop is a cat's rotary gallop (hind, hind, fore, fore, then a gathered float), worked out from its speed so
// planted paws never slide.
// The fight's moves drive it with the four-legged pose channels (qpose: legs 'walk' | 'spring' | 'reach' | 'lunge',
// crouch, pitch, headPitch, headYaw, jaw, ears, neck, tail, arch, k); the test page adds 'stand', 'stalk'.
// Sizes are art pixels at k = 1 (new TigerRig(2.1) is k = 1, as big as the old tiger at that size).

const TG_SPEC = {
  shH: 27.5, hipH: 25.5, len: 31, upper: 8.2, fore: 9.6, past: 3.2, thigh: 9.6, shin: 10, met: 6.8, shW: 3.9, hipW: 4.2,
  neck: 9, tailN: 9, tailL: 3.5, stride: 58, duty: 0.3, rate: 14,
  pose: qpose({ legs: 'walk' }),
};
// when each paw lands in the gallop, as a share of the stride (0 left fore, 1 right fore, 2 left hind, 3 right hind)
const TG_OFF = [0.52, 0.42, 0, 0.09];
// the head is drawn this much bigger than the skeleton's other measures (a big cat's head is big)
const TG_HS = 1.26;

class TigerRig extends MonRig {
  constructor(size, x, y, ang) {
    super({ ...TG_SPEC, k: size / 2.1 }, x, y, ang);
    this.sc = size; this.k = size / 2.1;
  }
  setup() { this.phase = 0; this.amp = 0; this.fp = null; this.pv = null; this.td = null; this.cv = {}; this.down = [true, true, true, true]; }
  reset(x, y, a) { super.reset(x, y, a); this.fp = null; this.pv = null; this.td = null; this.cv = {}; this.rp = null; this.phase = 0; this.amp = 0; }

  // As MonRig's, except its pose channels ride a critically damped spring instead of easing straight at the target: a
  // new pose then starts from the speed the body already has and gathers speed over a few frames, so changing pose
  // never kicks a joint (the plain ease jumps to its full speed in the first frame). Smooth motion, measured in
  // tools/ronin/tiger.html?probe (NOTES-tiger.md).
  update(dt) {
    const T = this.t, C = this.c, V = this.cv, w = (this.sp.rate || 14) * 1.5 * Math.min(T.k || 1, 2);
    for (const n in T) {
      const t = T[n];
      if (n === 'k' || typeof t !== 'number' || typeof C[n] !== 'number') continue;
      const x = C[n] - t, v = V[n] || 0, e = Math.exp(-w * dt), q = (v + w * x) * dt;
      C[n] = t + (x + q) * e; V[n] = (v - w * q) * e;
    }
    for (const n in T) if (typeof T[n] !== 'number' || typeof C[n] !== 'number') C[n] = T[n];
    C.k = T.k;
    const prev = this.J, f = this.fl, W = this.drag, qd = 0.0034;
    this.time += dt;
    f.vx += (-190 * f.x - 19 * f.vx) * dt; f.vy += (-190 * f.y - 19 * f.vy) * dt;
    f.x += f.vx * dt; f.y += f.vy * dt;
    const vz = (this.z - this.pz) / dt; this.pz = this.z; this.vz = vz;
    const goal = { x: clamp(-this.vx * qd, -1.6, 1.6), y: clamp(-this.vy * qd, -1.6, 1.6), u: clamp(-vz * qd, -1.4, 1.4) };
    for (const a of ['x', 'y', 'u']) { W['v' + a] += (150 * (goal[a] - W[a]) - 11 * W['v' + a]) * dt; W[a] += W['v' + a] * dt; }
    this.stretchV = chase(this.stretchV, 1, 14, dt);
    this.solve(dt);
    this.J.drag = { x: W.x, y: W.y, u: W.u };
    this.P = prev || this.J;
  }

  solve(dt) {
    const C = this.c, T = this.t, s = this.sp, k = this.k, sp = Math.hypot(this.vx, this.vy);
    // ---- the gallop: how far into a stride it is, from how fast it goes
    const runs = T.legs === 'walk' && sp > 30;
    this.amp = chase(this.amp, runs ? clamp((sp - 30) / 110, 0, 1) : 0, 9, dt);
    if (sp > 1 && T.legs === 'walk') this.phase = (this.phase + sp / (s.stride * k * AU) * dt) % 1;
    const ph = this.phase, A = this.amp;
    const flex = A * Math.cos(TAU * (ph - 0.42));                // + stretched out, - gathered up
    const bob = A * 1.5 * Math.cos(TAU * 2 * (ph - 0.4));          // highest in its two floats
    const rock = A * 0.09 * Math.sin(TAU * (ph - 0.08));          // nose up as the hind legs drive, down on the fore
    const ca = Math.cos(this.ang), sa = Math.sin(this.ang);
    const fq = qframe(this.ang, (C.pitch || 0) + rock, C.roll || 0), b0 = mframe(fq.F, fq.S, fq.U);
    const at = (o, f, sd, u) => b0.at(o, f * k, sd * k, u * k);
    const hgt = ((s.shH + s.hipH) / 2 - 1 - C.crouch + bob) * this.stretchV;
    const O = { x: this.x + this.fl.x, y: this.y + this.fl.y, u: this.z + hgt * k * AU };
    // ---- the spine: withers a little higher than the hips; it gathers (arches, shortens) and stretches in the run
    const half = s.len / 2 * (1 + 0.07 * flex), arch = (C.arch || 0) - flex * 1.8;
    const sho = at(O, half + C.neck * 0.6, 0, 1), hip = at(O, -half, 0, -1), mid = at(O, -0.5, 0, arch + 0.3);
    // ---- the neck and head: carried low and level; the head stays steady while the body rocks under it
    const nb = at(sho, 3.5, 0, -3.2), e = -0.3 + C.headPitch * 0.55 - C.neck * 0.12 - C.crouch * 0.02 - rock;
    const nf = fturn(b0, -e, (C.headYaw || 0) * 0.6), head = nf.at(nb, s.neck * (1 + 0.22 * C.neck) * k, 0, 0);
    const hd = fturn(b0, -(C.headPitch || 0) + rock * 0.9 + (C.pitch || 0) * 0.5, C.headYaw || 0);
    const H = (f, sd, u) => hd.at(head, f * k * TG_HS, sd * k * TG_HS, u * k * TG_HS);
    const jd = fturn(hd, 0.12 + C.jaw * 0.62), hinge = H(0.6, 0, -2.4), jawTip = jd.at(hinge, 5 * k * TG_HS, 0, 0);
    // ---- the legs
    const fl = (f, sd, u = 0) => ({ x: O.x + (f * ca - sd * sa) * k * AU, y: O.y + (f * sa + sd * ca) * k * AU, u: this.z + u * k * AU });
    // (in the air: from how high it is, and coming down, from how high it will be in a few frames, so the legs reach
    // for the floor before it lands instead of being snapped down onto it)
    const air = smooth(clamp((this.z + Math.min(0, this.vz || 0) * 0.07) / (10 * k * AU), 0, 1)), mode = T.legs;
    if (!this.fp) this.fp = [0, 1, 2, 3].map(() => null);
    if (!this.pv) this.pv = [0, 1, 2, 3].map(() => ({ x: 0, y: 0, u: 0 }));
    const rt = { x: this.x, y: this.y, u: this.z }, rp = this.rp || rt, fp0 = this.fp.map(p => (p && dt > 0 ? { ...p } : null));
    this.rp = rt;
    const J = { root: { x: this.x, y: this.y, u: this.z }, O, sho, mid, hip, neckBase: nb, head, hinge, jawTip, nose: H(5.9, 0, 0), k, jaw: C.jaw, ears: C.ears, run: A, phase: ph };
    for (let i = 0; i < 4; i++) {
      const fr = i < 2, sd = i % 2 ? 1 : -1, w = fr ? s.shW : s.hipW;
      const root = fr ? at(sho, 3, sd * w, -9) : at(hip, -0.5, sd * w, -5.4);
      const home = fr ? half + 3.2 : -half - 3.2;
      // where this paw wants to be
      let want;
      if (mode === 'walk' || mode === 'stand' || mode === 'stalk') {
        // standing (or stalking: one fore paw reaching on, the hind one opposite tucked under)
        const st = mode === 'stalk' ? [5, -2, -1.5, 3][i] : (C.crouch > 2 ? [1.5, 1.5, 1.2, 1.2][i] : 0);
        let f = st, u = 0;
        if (A > 0.01) {
          const p = (ph - TG_OFF[i] + 1) % 1, sw = s.stride * s.duty;
          let gf, gu = 0;
          if (p < s.duty) gf = sw / 2 - (p / s.duty) * sw;
          else {
            const q = (p - s.duty) / (1 - s.duty), e2 = smooth(q);
            // the fore paw folds up and back, then reaches far out; the hind one sweeps through under the body
            // (lifting off it follows through further back; it reaches out past where it lands, and sets down)
            gf = lerp(-sw / 2, sw / 2, e2) - Math.sin(Math.PI * Math.min(1, q * 2.2)) * (fr ? 3 : 5) + Math.sin(Math.PI * clamp((q - 0.35) / 0.65, 0, 1)) * (fr ? 7 : 3);
            gu = Math.sin(Math.PI * q) * (fr ? 6.5 : 6) + (fr ? Math.sin(Math.PI * Math.min(1, q * 2)) * 2.5 : 0);
          }
          const isDown = p < s.duty;
          if (isDown && !this.down[i] && this.onStep && A > 0.5) this.onStep(fl(home + gf, sd * w * 0.9), sp);
          this.down[i] = isDown;
          f = lerp(f, gf, A); u = gu * A;
        }
        want = fl(home + f, sd * w * 0.92, u);
      } else {
        // held: on the floor when it's down, out from the body when it's in the air
        const G = {
          spring: [[4, 0], [4, 0], [-2.5, 0], [-2.5, 0]],
          reach: [[3, 0], [3, 0], [-2, 0], [-2, 0]],
          lunge: [[9, 1.3], [8, 1.3], [-1, 0], [-1, 0]],
        }[mode] || [[0, 0], [0, 0], [0, 0], [0, 0]];
        const Aa = {
          spring: [[2.5, -9.5], [3.5, -10], [-12, -11.5], [-11, -12]],
          reach: [[19, -4.5], [17, -6.5], [-14, -6.5], [-12.5, -8.5]],
          lunge: [[19, -4.5], [17, -6.5], [-14, -6.5], [-12.5, -8.5]],
        }[mode] || [[0, -14], [0, -14], [0, -14], [0, -14]];
        const g = fl(home + G[i][0], sd * w * (0.92 + G[i][1] * 0.2), 0), a = b0.at(root, Aa[i][0] * k, sd * 0.4 * k, Aa[i][1] * k);
        want = V.lerp(g, a, air);
      }
      want.u = Math.max(0.3 * k * AU, want.u);
      // held poses are eased into, so changing one never snaps; the gallop is followed exactly, so paws never slide.
      // The ease is a critically damped spring on where the paw is from the body (not the world), started from the
      // paw's own speed: a paw leaving the gallop carries on as it was going, and one held out in the pounce keeps up
      // with the body instead of trailing it
      const fp = this.fp[i], pv = this.pv[i];
      if (!fp || (mode === 'walk' && A > 0.02)) this.fp[i] = { ...want };
      else {
        const e = Math.exp(-28 * dt);
        for (const c of ['x', 'y', 'u']) {
          const x0 = fp[c] - rp[c] - (want[c] - rt[c]), q = (pv[c] + 28 * x0) * dt;
          fp[c] = want[c] + (x0 + q) * e;
        }
      }
      const paw = this.fp[i];
      // its speed from the body, for the next frame
      if (fp0[i]) for (const c of ['x', 'y', 'u']) pv[c] = ((paw[c] - rt[c]) - (fp0[i][c] - rp[c])) / dt;
      fp0[i] = null;
      // the short bone above the paw: near upright, swinging with the leg
      const dx = root.x - paw.x, dy = root.y - paw.y, du = root.u - paw.u, dl = Math.hypot(dx, dy, du) || 1;
      const ud = vdir([b0.U, fr ? 1 : 0.8], [b0.F, fr ? -0.05 : -0.75], [{ x: dx / dl, y: dy / dl, u: du / dl }, fr ? 0.35 : 0.45]);
      const ul = Math.hypot(ud.x, ud.y, ud.u) || 1, bl = (fr ? s.past : s.met) * k * AU;
      const joint = { x: paw.x + ud.x / ul * bl, y: paw.y + ud.y / ul * bl, u: paw.u + ud.u / ul * bl };
      // (a leg near straight is eased the last of the way, so the elbow or knee never snaps flat as it straightens)
      {
        const L = ((fr ? s.upper + s.fore : s.thigh + s.shin) - 0.02) * k * AU, d0 = L * 0.9, jx = joint.x - root.x, jy = joint.y - root.y, ju = joint.u - root.u, dj = Math.hypot(jx, jy, ju);
        if (dj > d0) { const ds = d0 + (L - d0) * (1 - Math.exp(-(dj - d0) / (L - d0))), r = ds / dj; joint.x = root.x + jx * r; joint.y = root.y + jy * r; joint.u = root.u + ju * r; }
      }
      const l = ik2(root, joint, (fr ? s.upper : s.thigh) * k * AU, (fr ? s.fore : s.shin) * k * AU, fr ? vdir([b0.F, -1], [b0.U, -0.4]) : vdir([b0.F, 1], [b0.U, -0.4]));
      // (the elbow's and knee's pull has some down in it, so a leg held out level, in the pounce, still bends one
      // steady way instead of the joint flicking from side to side)
      // (if the leg couldn't reach, the paw stays on the end of it)
      const end = l.end, pw = { x: paw.x + end.x - joint.x, y: paw.y + end.y - joint.y, u: paw.u + end.u - joint.u };
      J['lg' + i] = [root, l.mid, end, pw];
    }
    // ---- the tail: hangs low, its tip curled up; streams out behind in the run, whipping with the stride
    // (each bone's way follows where it wants to point a little late, later toward the tip, so the tail follows
    // through: it trails the body's pitch and rock, droops as it springs up and swings up as it lands)
    const tl = [], tr = at(hip, -3.2, 0, -1), up = clamp(C.tail, 0, 1.5), Wu = this.drag.u || 0;
    if (!this.td) this.td = [];
    let p = tr;
    for (let i = 0; i < s.tailN; i++) {
      const q = i / (s.tailN - 1);
      const el = lerp(-1.05, -0.05, up / 1.3) + q * q * lerp(1.7, 0.55, clamp(up / 1.3, 0, 1)) + A * 0.22 * Math.sin(TAU * ph - i * 0.55) + Wu * 0.35 * q;
      const yw = Math.sin(this.time * 1.7 - i * 0.5) * 0.2 * q * (1 - A * 0.6) + Math.sin(TAU * ph - i * 0.7) * 0.12 * A * q;
      let d = vdir([b0.F, -Math.cos(el) * Math.cos(yw)], [b0.S, Math.cos(el) * Math.sin(yw)], [b0.U, Math.sin(el)]);
      const o = this.td[i];
      if (o && dt > 0) { const kq = 1 - Math.exp(-lerp(34, 13, q) * dt); d = vdir([o, 1 - kq], [d, kq]); const dl = Math.hypot(d.x, d.y, d.u) || 1; d = { x: d.x / dl, y: d.y / dl, u: d.u / dl }; }
      this.td[i] = d;
      tl.push(p);
      p = { x: p.x + d.x * s.tailL * k * AU, y: p.y + d.y * s.tailL * k * AU, u: Math.max(0.4 * AU, p.u + d.u * s.tailL * k * AU) };
    }
    tl.push(p);
    J.tail = tl;
    J.chest = at(sho, 1, 0, -10); J.belly = at(mid, 0, 0, -10.5);
    this.keep(J, 'b', b0); this.keep(J, 'h', hd); this.keep(J, 'j', jd);
    this.J = J;
  }
}

// ---------------------------------------------------------------- how it's painted
const TIGER = KITS.tiger = {
  name: 'Spirit tiger', box: [170, 130, 70], tilt: 0.5,
  rig: (x, y, a, size = 2.1) => new TigerRig(size, x, y, a),
  spec: TG_SPEC,
  pal: {
    // paper white with only light shading (the crane's white, a step paler in its shadows)
    coat: [['#9895a0', '#c4c1c0', '#e0dcd2', '#f1ede3', '#fdfaf1'], 'veil', 0],
    white: [['#a3a0aa', '#cfccca', '#e9e5db', '#f6f2e8', '#fffdf5'], 'veil', 0],
    leg: [['#9895a0', '#c4c1c0', '#e0dcd2', '#f1ede3', '#fdfaf1'], 'veil', 0],
    tail: [['#9895a0', '#c4c1c0', '#e0dcd2', '#f1ede3', '#fdfaf1'], 'veil', 0],
    // ink: stripes, ear backs, the nose, paws, the tail's end
    ink: [['#030305', '#08070b', '#0f0e14', '#18161e', '#24222c', '#363440'], 'body', 1],
    mouth: [['#12050a', '#2a080c', '#4a0e10', '#6e1614'], 'body', 0],
    fang: [['#a8a49a', '#d4d0c4', '#f4f0e4', '#fffcf2'], 'bone', 0],
  },
  light: { eye: '#f05a3a', glow: '#ff5a3a', hot: '#ffffff' },

  paint(M, J, K, f) {
    const q = f.m || {}, k = J.k || q.k || 1, b = M.fr(J, 'b'), h = M.fr(J, 'h'), jf = M.fr(J, 'j'), zero = { x: 0, y: 0, u: 0 };
    const sho = M.L(J.sho), mid = M.L(J.mid), hip = M.L(J.hip), nb = M.L(J.neckBase), head = M.L(J.head);
    const hs = TG_HS, A = (p, fw, sd, u) => b.at(p, fw * k, sd * k, u * k), H = (fw, sd, u) => h.at(head, fw * k * hs, sd * k * hs, u * k * hs), R = r => r * k, RH = r => r * k * hs;
    const lg = [0, 1, 2, 3].map(i => J['lg' + i].map(M.L)), tail = J.tail.map(M.L);
    const flat = M.norm({ x: b.F.x, y: b.F.y, u: 0 });
    // ---- legs: heavy shoulders and haunches, thick forearms, big paws
    for (let i = 0; i < 4; i++) {
      const [r, m, w, p] = lg[i], fr = i < 2, sd = i % 2 ? 1 : -1, toe = M.add(M.add(p, flat, R(2.3)), zero, 0);
      if (fr) {
        M.mass(A(sho, -0.6, sd * 2.6, -2.2), M.mix(A(sho, -0.6, sd * 2.6, -2.2), m, 0.8), R(4.2), R(3.1), 'coat', 0.5);           // the shoulder blade, down to the elbow
        M.mass(r, m, R(4), R(3.1), 'coat', 0.5);                                        // the point of the shoulder, the upper arm
        M.mass(m, M.mix(m, w, 0.5), R(3.1), R(2.5), 'leg', 0.5);                          // a thick forearm
        M.mass(M.mix(m, w, 0.45), w, R(2.5), R(1.9), 'leg', 0.5);
        M.mass(w, p, R(1.7), R(1.9), 'leg', 0.45);
        M.mass({ ...p, u: p.u + R(1.3) }, { ...toe, u: toe.u + R(0.9) }, R(2.2), R(1.7), 'leg', 0.4);   // the big paw, its toes spread
        for (const t of [-1, 0, 1]) M.ball(M.add({ ...toe, u: toe.u + R(0.8) }, b.S, R(t * 1.25)), R(1.05), 'leg', 0.4);
      } else {
        // the haunch, rounded like a big cat's: a full thigh muscle swelling out and forward from the hip, tapering into
        // the knee; behind it the hamstrings curve from the sitting bone back and down into the gaskin (no flat slab)
        const top = A(hip, 0.2, sd * 2.7, -3.4), belly = M.add(M.mix(top, m, 0.42), b.S, R(sd * 0.7)), isch = A(hip, -3, sd * 2.1, -5.4);
        const ham = M.add(M.add(M.mix(m, w, 0.18), flat, R(-2.2)), b.U, R(1.6)), gas = M.mix(m, w, 0.55);
        M.mass(top, belly, R(4.6), R(5.1), 'coat', 0.5);                                   // the top of the thigh, off the hip
        M.mass(belly, M.mix(belly, m, 0.9), R(5.1), R(2.6), 'coat', 0.5);                  // the thigh's swell, into the knee
        M.mass(isch, ham, R(3.9), R(2.9), 'coat', 0.5);                                    // the hamstrings, curving back
        M.mass(ham, gas, R(2.9), R(1.7), 'coat', 0.5);                                     // ...and down into the gaskin
        M.mass(m, w, R(2.1), R(1.4), 'leg', 0.5);                                         // the shin, to a bony hock
        M.mass(w, p, R(1.4), R(1.7), 'leg', 0.45);
        M.mass({ ...p, u: p.u + R(1.1) }, { ...toe, u: toe.u + R(0.8) }, R(1.9), R(1.5), 'leg', 0.4);
        for (const t of [-1, 0, 1]) M.ball(M.add({ ...toe, u: toe.u + R(0.7) }, b.S, R(t * 1.1)), R(0.95), 'leg', 0.4);
      }
    }
    // ---- the trunk: a deep chest, a level back, a waist tucked up to the haunches
    M.mass(A(sho, 0.5, 0, -5.8), A(sho, -5, 0, -6.2), R(6.4), R(6.4), 'coat', 0.5);      // withers and chest
    M.mass(A(sho, 2.2, 0, -8.8), A(sho, -4.5, 0, -10.2), R(4.6), R(4.4), 'white', 0.5);  // the white brisket under it
    M.mass(A(mid, 3, 0, -5.4), A(hip, 4.5, 0, -4.8), R(6.2), R(4.9), 'coat', 0.5);       // ribs to the waist
    M.mass(A(mid, 2, 0, -9.2), A(hip, 5.5, 0, -7.4), R(3.8), R(2.8), 'white', 0.5);      // the white belly
    M.mass(A(mid, -1, 0, -4.4), A(hip, 0, 0, -4.4), R(5), R(5), 'coat', 0.5);            // the loins
    M.mass(A(hip, -1.2, 0, -4.4), A(hip, -3.1, 0, -5.4), R(5.4), R(4.3), 'coat', 0.5);   // the rump, rounding down to the tail
    // ---- a thick neck, a white throat
    M.mass(A(sho, 1.5, 0, -4.2), M.mix(nb, head, 0.75), R(6.2), R(4.9), 'coat', 0.5);
    M.mass(M.add(nb, b.U, R(-3.6)), H(-0.8, 0, -3.4), R(4), R(3.2), 'white', 0.5);
    // ---- the head: broad and short, the cheeks' white ruff flaring out, a short square muzzle
    M.mass(H(-2.2, 0, 0.4), H(-0.4, 0, 1.1), RH(4.4), RH(4.8), 'coat', 0.55);              // a big round skull
    for (const sd of [-1, 1]) M.mass(H(0, sd * 3.2, -1.3), H(-2.4, sd * 4.3, -2.4), RH(3), RH(2.2), 'white', 0.5);   // the cheeks' ruff
    M.mass(H(1.8, 0, 2), H(4.7, 0, 0.6), RH(2.3), RH(1.8), 'coat', 0.55);                   // the bridge of the nose
    for (const sd of [-1, 1]) M.mass(H(3, sd * 1.1, -0.9), H(4.8, sd * 0.9, -1.2), RH(2.2), RH(1.85), 'white', 0.5);   // the whisker pads
    M.ball(H(5.9, 0, 0.1), RH(1.15), 'ink', 1.2);                                           // the nose
    const jaw = J.jaw || 0, jt = M.L(J.jawTip), hg = M.L(J.hinge);
    if (jaw > 0.15) M.mass(M.mix(hg, jt, 0.25), M.mix(H(4.6, 0, -1.7), jt, 0.4), RH(1.8), RH(1.4), 'mouth', 0.3);   // the open mouth
    M.mass(M.mix(hg, jt, 0.2), jt, RH(2.3), RH(1.6), 'white', 0.5);                          // the chin and lower jaw
    // ears: small and round, set wide, black backs; laid back when it commits
    // (white fronts, black backs. Each is a round-tipped plate standing up off the skull so it shows against the paper
    // from behind and three-quarter behind, not a black ball sunk in the head; from the side a little mass gives it body)
    const ea = clamp(J.ears || 0, 0, 1);
    for (const sd of [-1, 1]) {
      const base = H(-1.6 - ea * 0.4, sd * 3, 4.5 - ea * 0.6), sv = M.norm(M.add(h.S, h.U, -sd * 0.25));
      const upv = M.norm(M.add(M.add(h.U, h.F, -(0.12 + ea * 1.1)), h.S, sd * (0.1 + ea * 0.2)));
      const E = (x, y, z = 0) => M.add(M.add(M.add(base, sv, RH(sd * x)), upv, RH(y)), h.F, RH(z));
      const rim = [[-1.5, 0], [-1.65, 1.2], [-1.3, 2.3], [-0.55, 3], [0.25, 3.15], [1, 2.6], [1.45, 1.5], [1.45, 0]];
      M.mass(E(0, -1.2, -0.85), E(0.1, 1.6, -0.85), RH(1.3), RH(0.85), 'ink', 0.6);    // its root and back: round and black from the side
      M.poly(rim.map(([x, y]) => E(x, y, -0.35)), 'ink', { b: 0.08 });                    // the black back
      M.poly(rim.map(([x, y]) => E(x * 0.72, y * 0.8 + 0.2, 0.5)), 'white', { b: 0.12 }); // the pale inside
      M.ball(E(0.05, 1.05, -1.35), RH(0.72), 'white', 0.3);                               // the white spot on its back
          }
    // ---- the tail: heavy at the root
    for (let i = 0; i < tail.length - 1; i++) { const t0 = i / (tail.length - 1), t1 = (i + 1) / (tail.length - 1); M.mass(tail[i], tail[i + 1], R(lerp(2.5, 1.45, t0)), R(lerp(2.5, 1.45, t1)), 'tail', 0.45); }
    M.flush(0.75);

    // ---- every sculpted pixel back into the body's own space, to paint on it
    const { SW } = PR, B0 = SC.b, T = MO.T, KM = K.m, ink = K.R.ink;
    const un = (x, y, z) => { const a = z / 0.9, Y = y + PR.oy + 0.5, yy = (Y * T + a) / (T * T + 1); return { x: x + PR.ox + 0.5, y: yy, u: yy * T - Y }; };
    const near = (P, pts) => {
      // the nearest point on a run of joints: which bone, how far along it, and the bone's length so far
      let best = 1e9, bi = 0, bt = 0, acc = 0, bacc = 0;
      for (let j = 0; j < pts.length - 1; j++) {
        const a = pts[j], c = pts[j + 1], dx = c.x - a.x, dy = c.y - a.y, du = c.u - a.u, L2 = dx * dx + dy * dy + du * du || 1e-6, L = Math.sqrt(L2);
        const t = clamp(((P.x - a.x) * dx + (P.y - a.y) * dy + (P.u - a.u) * du) / L2, 0, 1), ex = P.x - a.x - dx * t, ey = P.y - a.y - dy * t, eu = P.u - a.u - du * t, d = ex * ex + ey * ey + eu * eu;
        if (d < best) { best = d; bi = j; bt = t; bacc = acc + t * L; }
        acc += L;
      }
      return { i: bi, t: bt, s: bacc, len: acc, d: Math.sqrt(best) };
    };
    const spine = [A(hip, -3, 0, -3.5), A(hip, 0, 0, -4), A(mid, 0, 0, -4.6), A(sho, 0, 0, -4.6), M.add(nb, b.U, R(-1)), H(-1.5, 0, 0.4)];
    const legR = lg.map(l => [l[0], l[1], l[2], l[3]]);
    const stripe = (s, ang, sd) => {
      // stripes start at the spine, run down the flank slanting back and taper to a point before the white; each its
      // own length, some forked; closer together on the haunch and the neck
      if (ang > 2.25) return 0;
      const gap = s < 9 ? 3.5 : s > 34 ? 3.6 : 4.6, ph = s / gap + ang * 0.62 + Math.sin(ang * 2.6 + s * 0.31) * 0.14 + Math.sin(ang * 5.3 + s * 0.9) * 0.05;
      const n = Math.floor(ph), fr = ph - n, hh = hash2(n, sd > 0 ? 1 : 2, 5);
      const len = (hash2(n, 7, sd > 0 ? 3 : 4) < 0.15 ? 0.55 : 1) * (1.15 + hh * 1);
      if (ang > len) return 0;
      const w = (0.5 + hash2(n, 3, 5) * 0.16) * Math.pow(1 - ang / len, 0.55), d = Math.abs(fr - 0.5);
      if (hh > 0.6 && ang > len * 0.42 && d < w * 0.14 + 0.02) return 0;
      return d < w / 2 ? 1 : 0;
    };
    const mT = KM.tail, mL = KM.leg, mC = KM.coat;
    for (let y = Math.max(1, B0[1]); y <= Math.min(PR.h - 2, B0[3]); y++) for (let x = Math.max(1, B0[0]); x <= Math.min(PR.w - 2, B0[2]); x++) {
      const i = y * SW + x, m = SC.m[i];
      if (m !== mC && m !== mL && m !== mT) continue;
      const P = un(x, y, SC.z[i]), vi = clamp(Math.floor(SC.v[i] * 4.5), 0, 5);
      let mark = 0;
      if (m === mC) {
        const n = near(P, spine);
        if (n.i === spine.length - 2 && n.t > 0.55) continue;        // the head has its own marks
        const a0 = spine[n.i], a1 = spine[n.i + 1], d = M.norm(M.sub(a1, a0)), Qp = M.mix(a0, a1, n.t), r = M.sub(P, Qp);
        const Up = M.norm(M.sub(b.U, d, b.U.x * d.x + b.U.y * d.y + b.U.u * d.u)), Sp = M.cross(d, Up);
        const up = r.x * Up.x + r.y * Up.y + r.u * Up.u, sd = r.x * Sp.x + r.y * Sp.y + r.u * Sp.u;
        mark = stripe(n.s / k, Math.atan2(Math.abs(sd), up), sd);
      } else if (m === mL) {
        // dipped in ink: black at the paw, ragged up the leg in dry streaks like a brush lifted off; a bar or two above
        let best = null;
        for (let li = 0; li < 4; li++) { const n = near(P, legR[li]); if (!best || n.d < best.d) best = { ...n, li }; }
        const fromPaw = (best.len - best.s) / k, streak = hash2(x, y >> 2, 61) * 0.45 + hash2(x, 3, 62) * 0.55;
        if (fromPaw < 1.4 + streak * streak * 4.2) mark = 1;
        else if (fromPaw > 10 && Math.abs(((fromPaw - 10) / 3.6) % 1 - 0.5) < 0.15 && hash2(Math.floor((fromPaw - 10) / 3.6), best.li + 9, 3) < 0.7) mark = 1;
      } else {
        // the tail: ink rings, then black from three quarters of the way out
        const n = near(P, tail), qn = n.s / n.len, streak = hash2(x, y >> 1, 71);
        if (qn > 0.72 + streak * 0.07) mark = 1;
        else if (qn > 0.06 && ((qn * 7.2 + 0.3) % 1) < 0.38 + qn * 0.1) mark = 1;
      }
      if (mark) PR.col[i] = ink[Math.min(3, vi)];
    }

    // ---- the face: bold marks over the brow and down the cheeks, a dark line from the eye, the mouth line
    const brush = (pts, wide) => {
      for (let j = 0; j < pts.length - 1; j++) {
        const g = j / (pts.length - 1);
        M.line(pts[j], pts[j + 1], ink[1], 1.6 * k, true);
        if (wide && g < 0.6) M.line(M.add(pts[j], h.U, 0.7), M.add(pts[j + 1], h.U, 0.7), ink[1], 1.6 * k, true);
      }
    };
    const big = k >= 1.4;
    brush([H(3, 0, 2.9), H(1.6, 0, 4.6), H(-0.4, 0, 5.6)], big);                             // down the middle of the brow
    for (const sd of [-1, 1]) {
      brush([H(3.3, sd * 0.8, 2.7), H(2.2, sd * 1.9, 3.7), H(0.6, sd * 2.6, 4.6)], big);      // over the eye
      brush([H(1.4, sd * 0.8, 4.9), H(-0.2, sd * 1.7, 5.4)], false);
      brush([H(3.6, sd * 1.5, 1.7), H(2.2, sd * 2.9, 2), H(0.6, sd * 3.8, 1.4)], big);        // the line back from the eye
      brush([H(0.6, sd * 3.9, -0.5), H(-1, sd * 4.6, -0.9), H(-2.8, sd * 4.9, -1.5)], big);   // across the cheek
      brush([H(0.4, sd * 3.8, -1.9), H(-1, sd * 4.4, -2.5), H(-2.4, sd * 4.5, -3.1)], false);
      brush([H(5.8, 0, -0.6), H(5.3, sd * 0.9, -1.4), H(4.1, sd * 1.9, -1.7)], false);        // the mouth line
    }
    if (jaw > 0.3) for (const sd of [-1, 1]) {
      M.line(H(4.8, sd * 1, -1.4), H(4.8, sd * 1, -2 - jaw * 0.6), K.R.fang[3], 1.2 * k);
      M.line(M.mix(hg, jt, 0.85), M.add(M.mix(hg, jt, 0.85), jf.U, R(0.6 + jaw * 0.6)), K.R.fang[2], 1.2 * k);
    }
    // the white spot on the back of each ear
    // the white ruff: tufts sweeping back and out off its cheeks, the tiger's outline
    for (const sd of [-1, 1]) for (let j = 0; j < (big ? 6 : 4); j++) {
      const hh = hash2(j, sd + 3, 13), t = j / 5, p = H(-1.2 - t * 1.6, sd * (4 + hh * 0.5), 0.6 - t * 3.6);
      const v = M.add(M.add(M.add(zero, h.F, -0.8), h.S, sd * 0.75), h.U, -0.25 * t);
      M.hair(p, v, R(2 + hh * 1.8 + Math.sin(t * Math.PI) * 1.4), K.R.white, 0.55 + hh * 0.4, big ? 2 : 1, 0.05, 1.8 * k);
    }
    // claws, out when it reaches for something
    if ((q.claws || 0) > 0.2) for (let i = 0; i < 2; i++) {
      const p = lg[i][3];
      for (const s2 of [-1, 0, 1]) { const a = M.add(M.add(p, flat, R(3.4)), b.S, R(s2 * 1.2)); M.line(a, M.add(M.add(a, flat, R(1.6)), b.U, R(-1.4)), K.R.fang[3], 1.4 * k); }
    }

    // ---- written in from the nose back (q.born), gone back to ink from the tail forward (q.gone), burst (q.burst):
    // pixels past the edge are not there yet, those at it are wet ink, dithered since a pixel can't be half there
    const born = q.born ?? 1, gone = q.gone || 0, burst = q.burst || 0;
    if (born < 1 || gone > 0 || burst > 0) {
      const line = [H(6.5, 0, 0), H(0, 0, 1), M.add(nb, b.U, R(-1)), A(sho, 0, 0, -4.6), A(mid, 0, 0, -4.6), A(hip, 0, 0, -4), ...tail];
      const band = 0.18, wrF = born < 1 ? lerp(-band, 1 + band, born) : 99, gnF = gone > 0 ? lerp(1 + band, -band, gone) : 99;
      const tAt = new Float32Array(PR.w);
      for (let x = 0; x < PR.w; x++) tAt[x] = -1;
      for (let y = 0; y < PR.h; y++) for (let x = 0; x < PR.w; x++) {
        const i = y * SW + x; if (!PR.col[i]) continue;
        let t;
        if (SC.m[i]) { const n = near(un(x, y, SC.z[i]), line); t = n.s / n.len; tAt[x] = t; } else t = tAt[x] >= 0 ? tAt[x] : 0.5;
        const a = Math.min(clamp((wrF - t) / band, 0, 1), clamp((gnF - t) / band, 0, 1)), nz = inoise2(43, x / 2.5, y / 2.5) * 0.85 + hash2(x, y, 43) * 0.15;
        if (nz >= a) PR.col[i] = 0; else if (a < 0.5 && nz > a * 0.6) PR.col[i] = ink[1];
        if (burst > 0 && PR.col[i]) { const hb = hash2(x >> 1, y >> 1, 53); if (hb < burst * 1.15) PR.col[i] = 0; else if (hb < burst + 0.45) PR.col[i] = ink[1]; }
      }
    }
    // the eye: vermilion, lit first of all as it is written in (its socket dark over it)
    if (born > 0.02 && burst < 0.6) for (const sd of [-1, 1]) {
      const out = M.norm(M.add(h.F, h.S, sd * 1.5)), sk = M.norm(M.add(M.add(M.add(zero, h.F, 0.8), h.S, sd * 0.5), h.U, 0.2)), e = M.add(H(-0.4, 0, 1.1), sk, RH(4.9));
      if (M.face(out) < -0.05) continue;
      if (born >= 1) M.line(H(4, sd * 1.2, 2.1), H(2.6, sd * 2.1, 2.5), ink[1], 1.6 * k, true);
      M.eye(e, out, big ? 2 : 1, R(2.1), 0.45);
    }
  },
};

// its poses (the fight sets its own; these are for the test page)
const TG_POSES = {
  stand: { legs: 'stand', crouch: 0, tail: 0.5, ears: 0.1, neck: 0.1, jaw: 0, headPitch: 0 },
  stalk: { legs: 'stalk', crouch: 4.5, tail: 0.35, ears: 0.6, neck: 0.7, jaw: 0, headPitch: -0.2, pitch: -0.03 },
  roar: { legs: 'stand', crouch: 3, pitch: 0.1, headPitch: 0.45, jaw: 1, ears: 1, neck: 0.6, tail: 0.9 },
  run: { legs: 'walk', headPitch: -0.1, crouch: 2.2, tail: 0.95, ears: 0.5, neck: 0.5, pitch: -0.04, jaw: 0.15, k: 1.4 },
  spring: { legs: 'spring', jaw: 0.5, pitch: 0.3, headPitch: 0, ears: 1, neck: 1, crouch: 0, tail: 1.3, k: 3 },
  reach: { legs: 'reach', jaw: 1, pitch: -0.1, headPitch: 0, ears: 1, neck: 1, crouch: 0, tail: 1.3, k: 3 },
  lunge: { legs: 'lunge', jaw: 1, crouch: 4, pitch: -0.16, ears: 1, neck: 1, tail: 1.3, k: 3 },
};

// The rig, posed and stepped by the move (rnBeastStep), then drawn and placed. As it runs it leaves an afterimage of
// ink: copies of its last few frames, flat ink, fading out behind it, so it reads as a strike in motion.
function tgDraw(g, b) {
  if (!b.rig || !b.rig.J) return;
  if (b.gone) { RnAura.draw(g, b, false); RnAura.draw(g, b, true); return; }   // (burst: its last strands drifting off)
  const R = b.rig, x = scrX(R.J.root.x, R.J.root.y), y = scrY(R.J.root.x, R.J.root.y, R.J.root.u), trail = b.ghosts = b.ghosts || [];
  RnAura.draw(g, b, false);
  const M2 = g.getTransform(), k = APX * M2.a / BASE_ZOOM;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
  for (const q of trail) {
    const a = 0.42 * (1 - (b.t - q.t) / 0.3) * (b.alpha || 0);
    if (a <= 0.01) continue;
    g.globalAlpha = a;
    g.drawImage(q.c, 0, 0, q.w, q.h, Math.round(M2.a * q.x + M2.e) + q.ox * k, Math.round(M2.d * q.y + M2.f) + q.oy * k, q.w * k, q.h * k);
  }
  g.restore();
  pixMon(g, R.J, 'A', KITS.tiger, { rig: R, yaw: R.ang, fast: true, alpha: b.alpha === undefined ? 1 : b.alpha, m: { born: b.born, gone: b.fade || 0, burst: b.burst || 0, claws: b.claws || 0, k: R.k } });
  const mem = R.spr;
  if (mem && mem.c && b.go > 40 && (b.gk = (b.gk || 0) + 1) % 3 === 0) {
    const c = document.createElement('canvas'); c.width = mem.w; c.height = mem.h;
    c.getContext('2d').drawImage(mem.c, mem.w, 0, mem.w, mem.h, 0, 0, mem.w, mem.h);   // its silhouette, in ink
    trail.push({ c, w: mem.w, h: mem.h, ox: mem.ox, oy: mem.oy, x, y, t: b.t });
    if (trail.length > 5) trail.shift();
  }
  RnAura.draw(g, b, true);
}

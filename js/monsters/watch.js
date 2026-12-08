'use strict';
// The Long Stair: what is left of the watch, and of everyone it carried down here.
//
// Watchmen fight the way they were drilled, and every blow ends dead still. Bearers work in pairs, and
// what one of them throws finds its way to the other. Clutches are the hands themselves, come up
// through the floor.

const WATCH_PAL = {
  coat: [['#0b1110', '#182220', '#293833', '#40544a', '#5f7864', '#8ca282'], 'veil', 4],
  quilt: [['#17140f', '#2c271d', '#473f2f', '#6b6049', '#968968', '#c6ba92'], 'body', 4],
  plate: [['#0a0d10', '#181e22', '#2b353a', '#465459', '#6c7c7e', '#a4b2aa', '#eef4e2'], 'iron', 6],
  mail: [['#0a0d0f', '#171d20', '#2a3336', '#414d4f', '#66736f'], 'body', 3],
  steel: [['#0b0e11', '#222a2e', '#465257', '#7c8a8a', '#c2cec2', '#ffffff'], 'iron', 2],
  grip: [['#120d0a', '#2c2018', '#4e3a2a', '#78593e'], 'body', 2],
  brass: [['#2a1c0c', '#5e4420', '#a07c3c', '#dcb868', '#fff0c0'], 'bone', 2],
  flame: [['#d88428', '#ffd070', '#fffbe4'], 'fire', 9],
  void: [['#010302', '#040807', '#0a100e'], 'body', 9],
  rot: [['#050a04', '#0d1a08', '#1c3210', '#325a14', '#5c9420', '#a8dc3c', '#eaff9c'], 'veil', 4],
};
const WATCH_BITS = ['#f4ffb8', '#8fd024', '#24400c'], WATCH_EDGE = ['#141a1c', '#56666a', '#b4c4bc', '#ffffff'];
const watchCols = m => edgeCols(m, WATCH_EDGE);

// A little growth of rot: short fingers of it, from p outward along way.
function rotTuft(M, p, way, n, size, id) {
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + id, side = M.norm(M.cross(way, { x: 0.3, y: 0.2, u: 1 })), up = M.norm(M.cross(side, way));
    const d = M.norm(M.add(M.add(way, side, Math.cos(a) * 0.8 + M.wave(i + id, 0.12) * 0.2), up, Math.sin(a) * 0.8)), l = size * (0.7 + hash2(i, id, 6) * 0.6), k = M.add(p, d, l * 0.6);
    M.mass(p, k, size * 0.24, size * 0.18, 'rot'); M.mass(k, M.add(M.add(k, way, l * 0.45), d, l * 0.15), size * 0.18, size * 0.09, 'rot');
  }
}

// ---------------------------------------------------------------- Watchman

// A broad-brimmed iron hat over a curtain of mail, a long quilted coat, a heavy single-edged sword and
// the lamp it was told never to let go out.
KITS.watchman = {
  name: 'Watchman', gate: 'The Long Stair', box: [58, 74, 36], tilt: 0.5,
  rig: (x, y, a) => new Brute(KITS.watchman.spec, x, y, a),
  spec: oathSpec(0.97, { hip: 22.6, shW: 6.6, pose: { ...BRUTE_POSE, crouch: 1, lean: 0.16, hR: { f: 5, s: 9, u: -9 }, hL: { f: 10, s: -6, u: -6 }, wy: 0.4, wp: 0.4 } }),
  pal: WATCH_PAL, light: { eye: '#d8ff6c', glow: '#8fd024', hot: '#f4ffb8', lamp: '#ffc468' },
  paint(M, J, K, f) {
    const R = K.R, q = f.m, b = M.fr(J, 'b'), m = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h'), up = { x: 0, y: 0, u: 1 };
    const O = M.L(J.O), belly = M.L(J.belly), chest = M.L(J.chest), head = M.L(J.head), drag = M.D(J.drag), out = q.dark || 0;
    for (let i = 0; i < 2; i++) {
      const [hp, kn, an] = J['l' + i].map(M.L), toe = toeAt(an, { F: M.norm(M.add(b.F, b.S, i ? -0.3 : 0.3)), U: b.U }, 4.2, 1.4);
      M.mass(hp, kn, 3.3, 2.5, 'quilt'); M.mass(kn, an, 2.5, 2, 'grip'); M.ball(M.add(kn, b.F, 1), 2.3, 'plate'); M.mass(an, toe, 2.1, 1.4, 'grip');
    }
    // the coat, to the knee: front and back panels that swing
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU + 0.2, a2 = a + TAU / 8 * 0.94, at = (z, t) => { const w = 5 + t * 2.6; return M.add(m.at(O, Math.cos(z) * w * 0.86, Math.sin(z) * w, 2.4), { x: drag.x * 7 * t * t, y: drag.y * 7 * t * t, u: -15.5 * t + (t > 0.9 ? hash2(Math.round(z * 4), 7) * 2.6 : 0) }); };
      for (let r = 0; r < 3; r++) { const ps = [at(a, r / 3), at(a2, r / 3), at(a2, (r + 1) / 3), at(a, (r + 1) / 3)]; for (const p of ps) p.u = Math.max(MO.floor + 1, p.u); M.poly(ps, i % 4 === 3 ? 'quilt' : 'coat', { b: (i % 2) * 0.12 - r * 0.03 }); }
    }
    M.mass(m.at(O, 0, -1.4, 1.4), m.at(O, 0, 1.4, 1.4), 4.5, 4.5, 'coat');
    M.mass(m.at(O, 0, 0, 3), m.at(belly, 0, 0, 0), 4.5, 4.9, 'coat', 0.8);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; M.ball(m.at(O, Math.cos(a) * 4.5, Math.sin(a) * 5, 2.9), 1.1, i ? 'grip' : 'brass', 1.2); }
    M.mass(c.at(belly, 0.3, -1.6, 1), c.at(chest, 0.2, -2.6, -0.2), 4.5, 5.2, 'coat', 0.8); M.mass(c.at(belly, 0.3, 1.6, 1), c.at(chest, 0.2, 2.6, -0.2), 4.5, 5.2, 'coat', 0.8);
    // the mail that hangs from the hat, spread over its shoulders
    M.mass(c.at(chest, -0.2, -4, 3), c.at(chest, -0.2, 4, 3), 3.5, 3.5, 'mail', 1);
    M.mass(M.add(head, h.U, -1), c.at(chest, 0.4, 0, 3.4), 4.2, 5, 'mail', 1);
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const [sh, el, ha] = J['a' + k].map(M.L);
      M.mass(sh, el, 3, 2.5, 'quilt'); M.mass(el, ha, 2.5, 2.1, 'quilt'); M.mass(M.mix(el, ha, 0.35), M.mix(el, ha, 0.85), 2.5, 2.6, 'plate'); M.ball(ha, 2, 'grip');
      M.ball(M.add(M.add(sh, c.S, sd * 0.6), c.U, 1), 3.4, 'plate', 1.1);
    }
    // what has got into it, at one shoulder
    rotTuft(M, c.at(chest, -2.6, -6.6, 4.6), M.norm(M.add(M.add(c.U, c.S, -0.8), c.F, -0.5)), 4, 6.4, 1);
    // the hat
    const H = (fw, s, u) => h.at(head, fw, s, u);
    M.ball(H(0.6, 0, 0.2), 3.8, 'void'); M.mass(H(-0.2, 0, 2.4), H(-0.2, 0, 5), 4.2, 2.7, 'plate'); M.ball(H(-0.2, 0, 7), 1.1, 'brass');
    const rim = i => { const a = i / 12 * TAU; return H(Math.cos(a) * 8 - 0.2, Math.sin(a) * 8, 1.8 - Math.abs(Math.sin(a)) * 0.6); }, ring = i => { const a = i / 12 * TAU; return H(Math.cos(a) * 3.6 - 0.2, Math.sin(a) * 3.6, 3.8); };
    for (let i = 0; i < 12; i++) { M.poly([ring(i), ring(i + 1), rim(i + 1), rim(i)], 'plate', { b: 0.14 }); M.mass(rim(i), rim(i + 1), 0.7, 0.7, 'plate', 1.4); }

    if (!q.dropped) {
      const hand = M.L(J.aR[2]), d = M.norm(M.D(J.w)), e = M.norm(M.cross(M.norm(M.cross(d, c.S)), d)), at = (x, w = 0, z = 0) => M.add(M.add(M.add(hand, d, x), e, w), M.cross(d, e), z);
      // broad toward the point, with a straight back
      M.mass(at(-5), at(2), 1, 1, 'grip', 0.6); M.ball(at(-6), 1.4, 'brass'); M.mass(at(2.6, -3.4), at(2.6, 3.4), 1, 1, 'brass', 1.3);
      for (const z of [0.5, -0.5]) { M.poly([at(3, -1.6, z), at(24, -1.6, z), at(24, 1.4, z), at(3, 1, z)], 'steel', { b: 0.06 }); M.poly([at(3, 1, z), at(24, 1.4, z), at(27, 2.6, 0), at(22, 4, 0), at(12, 2.6, 0)], 'steel', { b: 0.32 }); M.poly([at(24, -1.6, z), at(30, 0.4, 0), at(27, 2.6, 0), at(24, 1.4, z)], 'steel', { b: 0.2 }); }
      // the lamp hangs straight down, whatever the arm is doing
      const l0 = M.add(M.L(J.aL[2]), up, -1.5), l = M.add(l0, { x: drag.x * 2, y: drag.y * 2, u: -5 });
      M.rod(l0, l, 'brass', 0.8, 1); M.ball(l, 1.6, 'brass'); M.mass(M.add(l, up, -2.6), M.add(l, up, -5), 2.2, 2.2, out < 0.5 ? 'flame' : 'void', 1); M.mass(M.add(l, up, -1.4), M.add(l, up, -1.5), 2.7, 2.7, 'brass', 1.3); M.ball(M.add(l, up, -7), 2.3, 'brass', 1.1);
      for (const s of [-1, 1]) M.rod(M.add(M.add(l, b.S, s * 2.3), up, -1.5), M.add(M.add(l, b.S, s * 2.3), up, -6.6), 'brass', 0.7, 1.6);
      f.lampAt = M.add(l, up, -4);
    }
    M.flush();
    if (out < 0.8 && M.face(h.F) > -0.2) { for (const s of [-1.3, 1.3]) M.dot(H(4.3, s, 0.4), K.C.eyeP, 3); M.glow(H(4, 0, 0.4), 3.4, 0.4, K.C.glow); }
    if (f.lampAt && out < 0.5) M.glow(f.lampAt, 11, 0.4 + M.wave(2, 0.4) * 0.05, K.shadow ? K.C.glow : K.C.lamp);
  },
};

const WATCH_REST = { crouch: 1, lean: 0.14, twist: -0.1, hR: hnd(5, 9, -9), wy: 0.4, wp: 0.4, hL: hnd(9, -6, -5) };
// A drilled swing (a smaller body's version of Vael's: see oathSwing), and then no movement at all.
const watchSwing = (look, t, T, now) => { const v = oathSwing(look, Math.min(t, 0.1), T, t > 0.1 ? 0 : now); return { ...v, hL: hnd(5, -10, -4), k: t > 0.1 ? 3 : v.k }; };
const watchArc = (m, look, o = {}) => swingSlash(m, look, m.x, m.y, m.lungeAng, { z: 50, r: 116, w: 32, big: false, cols: watchCols(m), ...o });

Object.assign(KITS.watchman, {
  body: 'brute', spawnT: 0.8, fallT: 0.95, flairT: 1.5,
  def: { hp: 235, r: 22, s: 1.3, speed: 148, dmg: 15, xp: 48, soul: 0.06, grit: 3 },
  roam: { near: 84, far: 150, circle: 0.4, back: 0.5, face: true }, turn: 5, turnAim: 8,
  gore: ['#f4ffb8', '#8fd024', '#24322c'], hue: ['#8fd024', '#f4ffb8', '#0a1206'],
  voice: { tell: 'thSteel', attack: 'swingHeavy', yelp: 'armour', die: 'fallen' },
  step(m) { if (Math.random() < 0.5) Sfx.play('armour'); },
  deadStep(m, D, was) {
    m.m.dark = clamp((D.t - 0.2) / 0.5, 0, 1);
    if (D.kind === 'crumple' && was < 0.85 && D.t >= 0.85) { Sfx.play('thud', 1.3); FX.dust(m.x, m.y, 6, null, { speed: 130, size: 7 }); }
  },
  lamp: m => ({ r: m.horde ? 130 : 210, col: m.team === 'ally' ? [120, 90, 255] : [255, 196, 110], a: (m.dead ? 0 : 0.5) * (m.horde ? 0.6 : 1) }),
  moves: {
    cut: {
      look: 'right', range: [0, 105], wind: 0.56, lock: 0.6, dur: 0.3, rec: 0.6, weight: 3,
      shape: m => Shape.cone(m.x, m.y, m.lungeAng, 2, 130), ...OATH_HELD,
      run(m, k, dt) {
        if (m.t < 0.1) { m.go(270, dt); return; }
        if (m.did) return;
        m.did = true; watchArc(m, 'right'); Sfx.play('watchCut', 0);
        m.strike(m.zone, 1, { kb: 200 });
      },
    },
    // the drill: across, and then down, a step further on. He holds it when it is done
    drill: {
      look: 'left', range: [0, 135], wind: 0.65, lock: 0.62, dur: 1.2, rec: 1, weight: 2, firm: true,
      shape: m => Shape.cone(m.x, m.y, m.lungeAng, 1.9, 135),
      go(m) { m.did = 0; m.zone = this.shape(m); },
      mark: m => (m.did === 2 ? null : [m.zone, m.did ? clamp((m.t - 0.1) / 0.85, 0, 1) : 1]),
      run(m, k, dt, tg) {
        if (m.t < 0.1) m.go(300, dt);
        else if (!m.did) { m.did = 1; watchArc(m, 'left'); Sfx.play('watchCut', 0); m.strike(m.zone, 0.8, { kb: 110 }); m.hits.clear(); } else if (m.did === 1) {
          if (m.t < 0.55) { if (tg) m.lungeAng = turnToward(m.lungeAng, angTo(m, tg), 2.2 * dt); m.zone = Shape.lane(m.x, m.y, m.lungeAng, 190, 62); }
          if (m.t >= 0.86 && m.t < 0.95) m.go(420, dt);
          if (m.t >= 0.95) {
            m.did = 2; watchArc(m, 'over', { r: 128 }); Sfx.play('watchCut', 1); Sfx.play('watchStill');
            m.strike(m.zone, 1.3, { kb: 280, stagger: 3, tier: 3 });
            const p = m.ahead(96); FX.crack(p.x, p.y, 46); FX.dust(p.x, p.y, 6, m.lungeAng, { speed: 180, size: 6 }); Cam.shake(4, 0.16);
          }
        }
      },
    },
    // a long step in, behind the point
    point: {
      look: 'thrust', range: [90, 230], wind: 0.6, lock: 0.62, dur: 0.34, rec: 0.75, weight: 2.4,
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, 250, 50), ...OATH_HELD,
      run(m, k, dt) {
        if (m.t < 0.15) { m.go(820, dt); return; }
        if (m.did) return;
        m.did = true; watchArc(m, 'thrust', { w: 12, len: 130, z: 44 }); Sfx.play('vital');
        m.strike(m.zone, 1, { kb: 220 });
      },
    },
  },
  pose(m, st, t, x) {
    const fe = m.rig.feet, br = Math.sin(x.now * 1.6), look = m.move && m.move.look, W = m.move && st === 'windup' ? m.windDur() : 0;
    if (st === 'spawn') return OATH_RISE(t, WATCH_REST);
    if (st === 'windup') return { ...oathSwing(look, t - W - 0.1, W + 0.1, x.now), hL: hnd(6, -11, -3) };
    if (st === 'strike') return m.mv === 'drill' && t > 0.36 ? watchSwing('over', t - 0.95, 0.59, x.now) : watchSwing(look, t - (look === 'thrust' ? 0.15 : 0.1), 1, x.now);
    // dead still
    if (st === 'recover') return t < m.move.rec * 0.72 ? { ...watchSwing(m.mv === 'drill' ? 'over' : look, 0.4, 1, 0), k: 2 } : { ...WATCH_REST, crouch: 3, k: 1.2 };
    // holds the lamp up, and looks along it
    if (st === 'flair') return { crouch: 0, lean: 0.02, twist: 0.5, head: 0.1, turn: -0.3 + Math.sin(t * 2.4) * 0.3, hL: hnd(13, -7, 9), hR: hnd(0, 10, -15), wy: 0.6, wp: -0.9, k: 0.9 };
    const [wy, wp] = tipDown(m.rig, fe.on ? 1.8 : 0.9, 36), easy = { hR: hnd(1, 9.5, -14.5 + br * 0.2), hL: hnd(9, -7, -3 + br * 0.4), wy, wp: Math.max(wp, -1.1), twist: 0.14 };
    return fe.on ? oathWalk(m.rig, 0.97, easy) : oathRest(m.rig, 0.97, easy);
  },
});

// ---------------------------------------------------------------- Bearer

const BEAR = { r: 46, w: 54, speed: 520, home: 620, wait: 1.1, len: 400, find: 620 };

// What a Bearer throws: a knot of rot. It goes to the end of its line, waits there, and then comes back
// to the other Bearer, or to whoever threw it. Either way, its line is marked.
class Burden extends Loose {
  constructor(m, ang, len) {
    super(m, m.x + Math.cos(ang) * 40, m.y + Math.sin(ang) * 40, 1, { ang, len: len - 40, d: 0, sx: 0, sy: 0, phase: 0, z: 34, light: m.team === 'ally' ? [90, 70, 210] : [90, 140, 34] });
    this.sx = this.x; this.sy = this.y;
  }
  get to() {
    const m = this.owner;
    if (!this.back || this.back.dead) {
      let best = null, bd = BEAR.find;
      for (const o of this.al ? G.allies : G.enemies) if (o !== m && o.type === 'bearer' && !o.dead && dist(this, o) < bd) { bd = dist(this, o); best = o; }
      this.back = best || m;
    }
    return this.back;
  }
  update(dt) {
    this.t += dt;
    const bits = this.al ? this.cols : WATCH_BITS;
    if (Math.random() < dt * 34) FX.bit(this.x, this.y, { z: this.z, vx: rand(-30, 30), vy: rand(-30, 30), vz: rand(-40, 30), life: 0.4, cols: bits });
    if (this.phase === 0) {
      this.z = chase(this.z, 20, 8, dt);
      this.d = Math.min(this.len, this.d + BEAR.speed * dt);
      this.x = this.sx + Math.cos(this.ang) * this.d; this.y = this.sy + Math.sin(this.ang) * this.d;
      this.hit(Shape.circle(this.x, this.y, BEAR.w / 2), this, { ang: this.ang, kb: 200, stagger: 2 });
      if (this.d >= this.len || rayToEdge(this.x, this.y, this.ang) < 24) { this.phase = 1; this.t = 0; Sfx.play('bearerLand'); FX.ring(this.x, this.y, 8, 70, this.hue[0], 0.3, 5); FX.bitBurst(this.x, this.y, 8, 8, { speed: 160, up: 160, cols: bits }); }
      return;
    }
    const to = this.to;
    if (to.dead) { this.dead = true; FX.bitBurst(this.x, this.y, 14, 14, { speed: 180, up: 160, cols: bits }); return; }
    if (this.phase === 1) { this.z = 20 + Math.sin(this.t * 9) * 3; if (this.t >= BEAR.wait) { this.phase = 2; this.hits.clear(); Sfx.play('bearerHome'); } return; }
    const a = angTo(this, to), v = BEAR.home * dt;
    this.x += Math.cos(a) * v; this.y += Math.sin(a) * v; this.z = chase(this.z, 34, 4, dt);
    this.hit(Shape.circle(this.x, this.y, BEAR.w / 2), this, { ang: a, kb: 200, stagger: 2 });
    if (dist(this, to) < 34 || this.t > 4) { this.dead = true; if (to.m) to.m.orb = 1; to.rig.flinch(a, 110); Sfx.play('bearerCatch'); FX.bitBurst(to.x, to.y, 34, 10, { speed: 160, up: 160, cols: bits }); }
  }
  drawMark(ctx) {
    if (this.al || this.dead) return;
    if (this.phase === 0) { Shape.draw(ctx, Shape.lane(this.x, this.y, this.ang, Math.max(8, this.len - this.d), BEAR.w), 1); return; }
    const to = this.to;
    if (!to.dead) Shape.draw(ctx, Shape.lane(this.x, this.y, angTo(this, to), Math.max(8, dist(this, to)), BEAR.w), this.phase === 2 ? 1 : this.t / BEAR.wait);
  }
  draw(ctx) {
    const al = this.al, C = al ? ['#120a3a', '#5a34d8', '#a88cff', '#f4ecff'] : ['#0a1406', '#2c5010', '#8fd024', '#f4ffb8'], to = this.phase ? this.to : this.owner, beat = Math.sin(this.t * 14) * 0.6;
    if (to && !to.dead && to.rig && to.rig.J) {
      // what joins it to them
      const L = PixLayer.begin(ctx), p = to.rig.J.chest || to.rig.J.O, ax = scrX(this.x, this.y) * ART_S, ay = scrY(this.x, this.y, this.z) * ART_S, bx = scrX(p.x, p.y) * ART_S, by = scrY(p.x, p.y, p.u) * ART_S, n = Math.ceil(Math.hypot(bx - ax, by - ay)), ink = C.map(PK), tk = Math.floor(this.t * 14);
      for (let i = 0; i < n; i++) { const q = i / n, x = Math.round(lerp(ax, bx, q)), y = Math.round(lerp(ay, by, q) + Math.sin(Math.PI * q) * 5 + Math.sin(i * 0.5 + tk) * 0.8); L.dot(x, y + 1, ink[0]); L.dot(x, y, ink[(i + tk) % 7 < 2 ? 2 : 1]); }
      L.end();
    }
    paintBlob(ctx, this.x, this.y, this.z, [[7 + beat, C[0]], [6 + beat, C[1]], [4, C[2]], [1.8, C[3]]]);
  }
}

// Bent double under the poles of a litter that has long since rotted off them, with a sack tied over
// its head, and one of the hands from its back holding on to the poles.
KITS.bearer = {
  name: 'Bearer', gate: 'The Long Stair', box: [84, 76, 40], tilt: 0.5,
  rig: (x, y, a) => new Brute(KITS.bearer.spec, x, y, a),
  spec: {
    hip: 17, spine: 14.5, neckF: 4, neckU: 0.6, headF: 2.6, headU: 2.8, shW: 8.6, shU: 0, hipW: 3.8, stance: 5.2,
    thigh: 9.2, shin: 9.2, upper: 10.4, fore: 10.6, lieH: 6, bob: 0.8, sway: 0.12, rate: 13,
    gait: { stride: 19, ext: 0.1, duty: 0.66, lift: 2.6 },
    pose: { ...BRUTE_POSE, crouch: 2, lean: 0.62, head: 0.2, hR: { f: 8, s: 10, u: -6 }, hL: { f: 8, s: -10, u: -6 } },
  },
  pal: { ...WATCH_PAL, sack: [['#1c170f', '#3a3122', '#5e523a', '#8a7a58', '#b8a880', '#e2d6ae'], 'body', 4], wood: [['#140e0a', '#2c2018', '#4c3828', '#72563c', '#a08058'], 'iron', 2] },
  light: { eye: '#d8ff6c', glow: '#8fd024', hot: '#f4ffb8' },
  paint(M, J, K, f) {
    const R = K.R, q = f.m, b = M.fr(J, 'b'), m = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h'), up = { x: 0, y: 0, u: 1 };
    const O = M.L(J.O), belly = M.L(J.belly), chest = M.L(J.chest), head = M.L(J.head), drag = M.D(J.drag);
    for (let i = 0; i < 2; i++) {
      const [hp, kn, an] = J['l' + i].map(M.L), toe = toeAt(an, b, 4.4, 1.4);
      M.mass(hp, kn, 4, 3.1, 'coat'); M.mass(kn, an, 3, 2.3, 'coat'); M.mass(an, toe, 2.3, 1.6, 'grip');
      for (const z of [0.25, 0.55, 0.85]) { const p = M.mix(kn, an, z); M.mass(M.add(p, b.S, -1.6), M.add(p, b.S, 1.6), 1.7, 1.7, 'sack', 1.3); }
    }
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * TAU, at = (z, d) => m.at(O, Math.cos(z) * 7 * d, Math.sin(z) * 7.4 * d, 3), p0 = at(a - 0.4, 1), p1 = at(a + 0.4, 1), e = M.add(at(a, 1.2), { x: drag.x * 4, y: drag.y * 4, u: -13 - (i * 37 % 6) });
      e.u = Math.max(MO.floor + 1, e.u);
      M.poly([p0, p1, M.add(e, M.sub(p1, p0), 0.3), M.add(e, M.sub(p0, p1), 0.3)], 'coat', { b: (i % 2) * 0.14 });
    }
    M.ball(m.at(O, 0, 0, 1.5), 6, 'coat'); M.mass(m.at(O, 0.6, 0, 3), m.at(belly, 0.8, 0, 0), 6, 6.8, 'coat'); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; M.ball(m.at(O, Math.cos(a) * 6.2, Math.sin(a) * 6.8, 4), 1.2, 'grip', 1.3); }
    M.mass(c.at(chest, -0.6, -3.2, 0), c.at(chest, -0.6, 3.2, 0), 6.4, 6.4, 'coat'); M.mass(c.at(chest, -3.4, -3, 2.4), c.at(chest, -3.4, 3, 2.4), 4.4, 4.4, 'coat');
    for (const s of [-1, 1]) M.mass(c.at(chest, 4.6, s * 5, 2), m.at(O, 4.2, -s * 3.6, 4), 1.1, 1.1, 'grip', 1.5);
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const [sh, el, ha] = J['a' + k].map(M.L), d = M.norm(M.sub(ha, el)), s2 = M.norm(M.cross(d, b.F));
      M.ball(sh, 4, 'coat'); M.mass(sh, el, 3.6, 2.8, 'coat'); M.mass(el, ha, 2.9, 2.3, 'sack');
      for (const z of [0.3, 0.6]) { const p = M.mix(el, ha, z); M.mass(M.add(p, s2, -1.3), M.add(p, s2, 1.3), 1.9, 1.9, 'sack', 1.4); }
      const pl = M.add(ha, d, 1.4); M.ball(pl, 2.4, 'grip'); for (let n = -1; n <= 1; n++) M.mass(M.add(pl, s2, n * 1.3), M.add(M.add(pl, d, 3.4), s2, n * 1.6), 1, 0.8, 'grip', 0.6);
    }
    // the poles, over its back, with a rag still tied between them
    const tilt = q.poles || 0, pF = M.norm(M.add(M.add(c.F, c.U, 0.16 + tilt), up, 0.1)), top = c.at(chest, -2.6, 0, 8);
    if (!q.dropped) {
      const ends = [-1, 1].map(s => { const o = M.add(top, c.S, s * 6.6); M.mass(M.add(o, pF, -25), M.add(o, pF, s > 0 ? 20 : 13), 1.5, 1.5, 'wood', 1.2); return o; });
      M.mass(M.add(ends[0], pF, -6), M.add(ends[1], pF, -6), 1.1, 1.1, 'wood', 1.3); M.mass(M.add(ends[0], pF, -19), M.add(ends[1], pF, -19), 1.1, 1.1, 'wood', 1.3);
      let last = null;
      for (let i = 0; i <= 4; i++) { const t = i / 4, p = M.add(M.add(M.add(M.mix(ends[0], ends[1], t), pF, -19), up, -Math.sin(Math.PI * t) * 3), { x: drag.x * 2, y: drag.y * 2, u: 0 }), e = M.add(M.add(p, up, -8 - hash2(i, 5) * 7), { x: drag.x * 6, y: drag.y * 6, u: M.wave(i, 0.2) * 0.5 }); e.u = Math.max(MO.floor + 1, e.u); if (last && i !== 2) M.poly([last[0], p, e, last[1]], 'coat', { b: 0.1 * (i % 2) }); last = [p, e]; }
      // the hand that holds on
      const root = c.at(chest, -5, 2, 3), grip = M.add(ends[1], pF, -11), el = M.add(M.mix(root, grip, 0.55), up, 6);
      M.mass(root, el, 2.6, 2.2, 'rot'); M.mass(el, grip, 2.2, 1.6, 'rot'); for (let i = -1; i <= 2; i++) M.mass(M.add(grip, pF, i * 1.5 - 0.7), M.add(M.add(M.add(grip, pF, i * 1.6 - 0.7), up, -2.2), c.S, 2), 0.9, 0.6, 'rot', 1.4);
    }
    // the sack, tied at the neck
    const H = (fw, s, u) => h.at(head, fw, s, u);
    M.mass(H(-0.4, 0, 0.2), H(1, 0, 1.6), 5, 4.6, 'sack'); M.mass(H(-1.6, -1, 4), H(-3.6, -1.6, 7), 2.4, 1, 'sack', 1.2); M.mass(H(2.6, 0, -2), H(1.4, 0, -3.4), 3, 3, 'sack');
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; M.ball(H(0.6 + Math.cos(a) * 3.7, Math.sin(a) * 3.7, -3.6), 1, 'grip', 1.3); }
    M.flush();
    if (M.face(h.F) > -0.1) {
      for (const [s, u] of [[-1.5, 1.4], [1.7, 1]]) { M.dot(H(5.4, s, u), R.void[0], 3); M.dot(H(5.4, s + 1, u), R.void[0], 3); if (!f.m.dark) M.eye(H(5.5, s, u), h.F, 1, 3, 0.4); }
      for (let i = -2; i <= 2; i++) M.line(H(5.2, i, -1.2), H(5.1, i, -2.4), R.sack[0], 3, true);
    }
    // what it is about to throw
    if (q.orb > 0.05) {
      const p = M.mix(M.L(J.aR[2]), M.L(J.aL[2]), 0.5), r = q.orb * (5 + M.wave(1, 0.5) * 0.4);
      M.glow(p, r * 2.6, 0.5, K.C.glow);
      for (const [v, col] of [[r, R.rot[1]], [r * 0.8, R.rot[3]], [r * 0.5, R.rot[5]], [r * 0.25, R.rot[6]]]) for (let y = -v; y <= v; y++) { const w = Math.sqrt(Math.max(0, v * v - y * y)); for (let x = -w; x <= w; x++) M.dot(M.add(M.add(p, c.S, x), up, y), col, 9); }
    }
  },
};

const BEAR_REST = { crouch: 2, lean: 0.62, head: 0.18, hR: hnd(8, 9, 1), hL: hnd(8, -9, 1) };
Object.assign(KITS.bearer, {
  body: 'brute', spawnT: 0.9, fallT: 1.1, flairT: 1.5,
  def: { hp: 330, r: 26, s: 1.6, speed: 128, dmg: 15, xp: 62, soul: 0.2, grit: 3 },
  roam: { near: 190, far: 300, circle: 0.6, back: 0.8, face: true }, turn: 4, turnAim: 7,
  gore: ['#f4ffb8', '#8fd024', '#2c281c'], hue: ['#8fd024', '#f4ffb8', '#0a1206'],
  voice: { tell: 'groan', attack: 'thHeave', yelp: 'groan', die: 'groan' },
  init(m) { m.m.orb = 1; m.m.poles = 0; },
  tick(m, dt) {
    const out = G.projectiles.some(q => q instanceof Burden && q.owner === m && !q.dead);
    if (m.state === 'windup' && m.mv === 'send') m.m.orb = Math.min(1.5, m.m.orb + dt);
    else m.m.orb = chase(m.m.orb, out || m.dead || m.mv !== 'send' && ['windup', 'strike'].includes(m.state) ? 0 : 0.7, 6, dt);
    m.m.poles = chase(m.m.poles, m.mv === 'poles' && m.state === 'strike' ? -0.5 : 0, 10, dt);
  },
  deadStep(m, D) { m.m.dark = D.t > 0.4 ? 1 : 0; },
  // there is only one burden between two of them
  moves: {
    send: {
      range: [60, 430], wind: 0.95, lock: 0.7, dur: 0.4, rec: 1, weight: 3, cry: 'thThrow',
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, Math.min(BEAR.len, Math.max(60, rayToEdge(m.x, m.y, m.lungeAng))), BEAR.w),
      mark(m, k) { return k < 0.3 ? [this.shape(m), 1] : null; },
      start() { Sfx.play('watchGather'); },
      run(m, k) {
        if (k < 0.3 || m.did) return;
        m.did = true; m.m.orb = 0;
        G.projectiles.push(new Burden(m, m.lungeAng, this.shape(m).len));
        const p = m.ahead(40); FX.bitBurst(p.x, p.y, 34, 8, { ang: m.lungeAng, spread: 0.8, speed: 240, up: 120, cols: m.gore });
      },
      pose(m, st, t, x) {
        const sh = x.lock ? Math.sin(x.now * 60) * 0.6 : 0;
        if (st === 'windup') return keyPose(x.k, [[0, { crouch: 4, lean: 0.75, head: -0.1, hR: hnd(9, 4, -8), hL: hnd(9, -4, -8), k: 1 }], [0.4, { crouch: 1, fwd: -3, lean: 0.05, twist: 0.35, head: 0.3, hR: hnd(0, 6, 13 + sh), hL: hnd(1, -5, 13 + sh), gnd: [[-9, 6], [8, -6]], k: 1 }]]);
        if (st === 'strike') return { crouch: 5, fwd: 6, lean: 0.95, twist: -0.2, head: 0.4, hR: hnd(19, 5, 0), hL: hnd(18, -5, 0), gnd: [[10, 6], [-9, -6]], k: 4.2 };
        return t < 0.45 ? { crouch: 5, fwd: 5, lean: 0.9, head: 0.4, hR: hnd(16, 6, -4), hL: hnd(15, -6, -4), k: 1 } : { ...BEAR_REST, k: 0.8 };
      },
    },
    // swings the poles round with its whole back
    poles: {
      range: [0, 125], wind: 0.8, lock: 0.55, dur: 0.42, rec: 0.9, weight: 3, firm: true, free: true, cry: 'thHeave',
      shape: m => Shape.circle(m.x, m.y, 122), ...OATH_HELD,
      go(m) { OATH_HELD.go.call(this, m); m.spin0 = m.ang; },
      run(m, k) {
        m.ang = m.spin0 + TAU * smooth(k);
        if (m.t < 0.16 || m.did) return;
        m.did = true; swingSlash(m, 'reap', m.x, m.y, m.lungeAng, { z: 44, r: 92, w: 24, big: false, cols: watchCols(m) }); Sfx.play('swingHeavy');
        m.strike(m.zone, 1.1, { kb: 340, stagger: 2.5 }); FX.dust(m.x, m.y, 8, null, { speed: 220, size: 7 });
      },
      pose(m, st, t, x) {
        if (st === 'windup') return { crouch: 6, lean: 0.8, twist: -0.9, side: -0.1, turn: 0.5, head: 0.1, hR: hnd(10, 4, 3), hL: hnd(2, -13, 3), gnd: [[7, 7], [-6, -7]], k: 1.1 };
        if (st === 'strike') return { crouch: 6, lean: 0.95, twist: 0.5, head: 0.2, hR: hnd(3, 14, 4), hL: hnd(10, -7, 4), gnd: [[7, 7], [-6, -7]], k: 3 };
        return keyPose(t, [[0, { crouch: 7, lean: 1.05, twist: 0.5, head: -0.4, side: Math.sin(t * 6) * 0.08, hR: hnd(8, 10, -10), hL: hnd(8, -9, -9), k: 1 }], [0.6, { ...BEAR_REST, k: 0.9 }]]);
      },
    },
  },
  pose(m, st, t, x) {
    const own = ownPose(m, st, t, x), fe = m.rig.feet, br = Math.sin(x.now * 1.7), low = m.m.orb > 0.3 ? { hR: hnd(9, 4, -6 + br * 0.4), hL: hnd(9, -4, -6 + br * 0.4) } : { hR: hnd(7, 10, -9), hL: hnd(7, -10, -9) };
    if (own) return own;
    if (st === 'spawn') return keyPose(t, [[0, { crouch: 12, lean: 1.2, head: -0.5, hR: hnd(8, 9, -14), hL: hnd(8, -9, -14), k: 5 }], [0.4, { ...BEAR_REST, ...low, k: 0.7 }]]);
    // shrugs the poles higher, and looks about for the other one
    if (st === 'flair') return { ...BEAR_REST, ...low, crouch: t < 0.4 ? 6 : 1, lean: t < 0.4 ? 0.8 : 0.4, turn: Math.sin(t * 4) * 0.6, head: 0.3, k: 1 };
    return fe.on ? { ...BEAR_REST, ...low, crouch: 2 + Math.max(0, fe.bob) * 1.4, side: fe.sway * 0.07, twist: fe.sway * 0.1, k: 1.2 } : { ...BEAR_REST, ...low, crouch: 2 + br * 0.5, side: Math.sin(x.now * 0.9) * 0.05, turn: Math.sin(x.now * 0.7) * 0.25, k: 0.6 };
  },
});

// ---------------------------------------------------------------- Clutch

// An arm of them, as tall as a man, with a hand big enough to close round one. It can't leave the
// floor, but it can go under it.
KITS.clutch = {
  name: 'Clutch', gate: 'The Long Stair', box: [120, 96, 76], tilt: 0.56,
  rig: (x, y, a) => new Eel(KITS.clutch.spec, x, y, a),
  spec: { n: 15, seg: 4.6, r: 5, rate: 14, pose: { ...EEL_POSE, rise: 36, fwd: 3, bend: 5, head: 0, jaw: 0.35, fin: 0 } },
  pal: { ...WATCH_PAL, rot: [['#030603', '#070e06', '#0e1a0a', '#17290d', '#264012', '#4c7c1a', '#b4e84c'], 'veil', 3], cord: [['#050a04', '#0d1a08', '#1a300e', '#2e5414', '#5c9420', '#a8dc3c'], 'veil', 4], nail: [['#2c3a1c', '#8ca04c', '#f4ffb8'], 'bone', 2] },
  light: { eye: '#f4ffb8', glow: '#8fd024', hot: '#eaff9c' },
  paint(M, J, K, f) {
    const R = K.R, h = M.fr(J, 'h'), P = J.pts.map(M.L), n = P.length, fl = MO.floor, wr = P[0], up = { x: 0, y: 0, u: 1 };
    const rad = i => (i < 2 ? 3.3 : i < 5 ? 3.3 + (i - 1) * 0.5 : 5 + Math.min(3, (i - 4) * 0.3)) * (1 + Math.sin(f.tick * 0.3 - i * 0.8) * 0.04);
    let foot = null;
    for (let i = 0; i < n - 1; i++) {
      let a = P[i], z = P[i + 1];
      if (a.u < fl && z.u < fl) continue;
      if (a.u < fl || z.u < fl) { const q = M.mix(a, z, (fl - a.u) / (z.u - a.u)); foot = q; if (a.u < fl) a = q; else z = q; }
      M.mass(a, z, rad(i), rad(i + 1), 'rot', 1.4);
      // sinews down it
      const t = M.norm(M.sub(a, z)), s = M.norm(M.cross(t, h.F));
      if (i < n - 2) for (const v of [-1, 0, 1]) { const w = k => v * 1.3 + Math.sin(k * 0.55 + v * 2) * 0.5, on = (p, k) => M.add(M.add(p, s, Math.sin(w(k)) * rad(k) * 0.86), h.F, Math.cos(w(k)) * rad(k) * 0.86); M.mass(on(a, i), on(z, i + 1), 1.2, 1.2, 'cord', 1.3); }
    }
    if (wr.u > fl - 2) {
      // the arm goes up into the hand; the hand bends over toward what it wants
      const arm = M.norm(M.sub(P[0], P[2])), U = M.norm(M.add(arm, h.F, 0.15 + J.jaw * 0.5)), Ff = M.norm(M.add(h.F, U, -(h.F.x * U.x + h.F.y * U.y + h.F.u * U.u))), S = M.norm(M.cross(U, Ff));
      const at = (u, s, fw) => M.add(M.add(M.add(wr, U, u), S, s), Ff, fw), shut = J.jaw, wig = k => M.wave(k + 3, 0.2) * 0.1 * (1 - shut);
      M.mass(wr, at(4, 0, 0), 3.6, 4.4, 'rot'); for (let s = -1.5; s <= 1.5; s++) M.mass(at(2, s * 1.6, 0.2), at(8.6 - Math.abs(s) * 0.5, s * 2.6, 0.4), 2.5, 2.2, 'rot', 1.2);
      const finger = (o, side, len, r, k) => {
        let p = o, a = -0.25 + shut * 0.75 + wig(k);
        for (let j = 0; j < 3; j++) {
          const d = M.norm(M.add(M.add(M.add({ x: 0, y: 0, u: 0 }, U, Math.cos(a)), Ff, Math.sin(a)), S, side * (1 - shut * 0.8) * 0.5)), e = M.add(p, d, len * [0.42, 0.34, 0.3][j]);
          M.mass(p, e, r * (1 - j * 0.16), r * (0.84 - j * 0.16), 'rot', 1.2); M.ball(p, r * (1.08 - j * 0.14), 'rot', 1.4);
          if (j === 2) M.horn(e, d, Ff, 3.2, r * 0.4, 'nail', 2);
          p = e; a += 0.16 + shut * 0.95;
        }
      };
      for (let s = -1.5; s <= 1.5; s++) finger(at(8.4 - Math.abs(s) * 0.6, s * 2.7, 0.4), s * 0.8, 14 - Math.abs(s + 0.3) * 1.4, 2, s);
      finger(at(2.4, 4, 0.8), 2.4, 10, 2, 9);
    }
    M.flush();
    if (wr.u > fl) {
      // light in its veins, running up into the hand
      for (let i = 1; i < n - 2; i++) { if (P[i].u < fl + 1) continue; const on = Math.sin(f.tick * 0.4 + i * 0.9); if (on > 0.1 && M.dot(M.add(P[i], h.F, rad(i) * 0.9), R.rot[on > 0.7 ? 6 : 5], 2)) M.glow(P[i], 3, 0.2 * on, K.C.glow); }
      M.glow(wr, 9, 0.16 + J.ca * 0.35, K.C.glow);
    }
    if (foot) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3, v = r => ({ x: foot.x + Math.cos(a + r * 0.03) * r, y: foot.y + Math.sin(a + r * 0.03) * r, u: fl + 0.2 }); M.line(v(8), v(11 + hash2(i, 8) * 5), R.rot[2], 3); }
  },
};

const CLUTCH = { grab: 64, up: 80, hold: 0.9 };
// Where it has come through the floor, and the veins it left by.
function clutchGround(m, ctx) {
  const al = m.team === 'ally', C = (al ? ['#0c0530', '#2c1890', '#8a6cff'] : ['#0a1406', '#1c3210', '#8fd024']).map(PK), L = PixLayer.begin(ctx), fade = m.dead ? (m.fade === undefined ? 1 : m.fade) : 1, tk = Math.floor(G.time * 8);
  const spot = (x, y, r, seed) => {
    const X = scrX(x, y) * ART_S, Y = scrY(x, y) * ART_S;
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * TAU + seed, l = r * (0.9 + hash2(i, seed * 9) * 0.7);
      for (let d = 2; d < l; d += 1) { const w = a + Math.sin(d * 0.3 + i + seed) * 0.35, x1 = Math.round(X + Math.cos(w) * d), y1 = Math.round(Y + Math.sin(w) * d * TILT); if (bayer(x1, y1) < fade) { L.dot(x1, y1, (d + tk) % 11 < 2 ? C[2] : C[1]); L.dot(x1, y1 + 1, C[0]); } }
    }
    if (fade > 0.5) L.oval(X, Y, r * 0.5, r * 0.5 * TILT, C[0]);
  };
  if (!m.hidden || m.state !== 'strike') spot(m.x, m.y, 15, 1 + (m.m.seed || 0));
  if (m.m.path && m.m.pathT > 0) {
    const A = m.m.path, d = Math.hypot(A.x1 - A.x0, A.y1 - A.y0) || 1, n = Math.ceil(d * ART_S), grown = clamp(A.k, 0, 1), vx = -(A.y1 - A.y0) / d, vy = (A.x1 - A.x0) / d;
    for (let i = 0; i < n * grown; i++) { const q = i / n, o = Math.sin(i * 0.13 + A.s) * 9 + Math.sin(i * 0.31) * 4, x = Math.round(scrX(lerp(A.x0, A.x1, q) + vx * o, 0) * ART_S), y = Math.round(scrY(0, lerp(A.y0, A.y1, q) + vy * o) * ART_S); if (bayer(x, y) < m.m.pathT * 1.5) { L.oval(x, y, 1.6, 1.2, C[0]); if ((i - tk * 3) % 13 < 4) L.dot(x, y, C[2]); else L.dot(x, y, C[1]); } }
  }
  L.end();
}

Object.assign(KITS.clutch, {
  body: 'eel', spawnT: 1, flairT: 1.6,
  def: { hp: 270, r: 26, s: 1.6, speed: 0, dmg: 15, xp: 58, soul: 0.2, rooted: true },
  roam: { near: 0, far: 9999, circle: 0, face: true }, turn: 4, turnAim: 7,
  gore: ['#f4ffb8', '#5c9420', '#0d1a08'], hue: ['#8fd024', '#f4ffb8', '#0a1206'],
  voice: { tell: 'thRot', attack: 'thHeave', yelp: 'thRot', die: 'thLost' },
  init(m) { m.hidden = true; m.rig.c.rise = 0; m.m.seed = rand(9); m.m.pathT = 0; },
  tick(m, dt) {
    m.m.pathT = Math.max(0, m.m.pathT - dt * 0.8);
    if (m.state === 'spawn' && m.t > 0.35 && m.hidden) { m.hidden = false; m.rig.c.rise = 0; m.rig.pts = null; FX.bitBurst(m.x, m.y, 6, 14, { speed: 200, up: 260, cols: m.gore }); FX.crack(m.x, m.y, 50); Sfx.play('clutchRise'); }
    // an allied one keeps up with him
    if (m.team === 'ally' && m.state === 'chase' && !foesLeft(m) && dist(m, G.player) > 260) { const a = rand(TAU); m.begin('under', null); m.aimAt = { x: G.player.x + Math.cos(a) * 100, y: G.player.y + Math.sin(a) * 100 }; }
  },
  ground: clutchGround,
  moves: {
    // comes down with its hand open, and shuts it. Then it has hold of the floor, and has to let go
    grab: {
      range: [0, 170], wind: 0.75, lock: 0.68, dur: 0.3, rec: 1.5, weight: 4,
      shape: m => { const p = m.ahead(clamp(m.aimD || 110, 60, 150)); return Shape.circle(p.x, p.y, CLUTCH.grab); },
      ...OATH_HELD,
      go(m) { OATH_HELD.go.call(this, m); m.m.out = clamp(m.aimD || 110, 60, 150); },
      run(m, k) {
        if (k < 0.4 || m.did) return;
        m.did = true;
        m.strike(m.zone, 1.1, { kb: 60, stagger: 2.5, on: t => m.pull(t, 80) });
        const z = m.zone; Sfx.play('clutchAttack'); Cam.shake(4, 0.18); FX.crack(z.x, z.y, 54); FX.dust(z.x, z.y, 7, null, { speed: 180, size: 7 }); FX.bitBurst(z.x, z.y, 6, 10, { speed: 200, up: 200, cols: m.gore });
      },
      pose(m, st, t, x) {
        const out = (m.m.out || 110) * ART_S, sh = x.lock ? Math.sin(x.now * 70) : 0;
        if (st === 'windup') return { rise: 46, fwd: -13 + sh, bend: 9, sway: sh, head: 0.3, jaw: 0, a: x.k, k: 0.8 };
        if (st === 'strike') return { rise: 9, fwd: out, bend: -6, jaw: x.k < 0.5 ? 0.1 : 1, a: 1, k: 2.2 };
        // pulls, twice, before it comes free
        const q = t / m.move.rec, tug = q < 0.75 ? Math.max(0, Math.sin(q * 16)) : 0;
        return q < 0.75 ? { rise: 9 + tug * 5, fwd: out - 2, bend: -6 - tug * 7, sway: Math.sin(x.now * 30) * tug * 2, jaw: 1, a: 0.2, k: 1 } : { jaw: 0.2, k: 0.6 };
      },
    },
    // under the floor, along a vein, and up where you were
    under: {
      range: [170, 2000], wind: 0.6, lock: 1, dur: 1.7, rec: 1, weight: 2, firm: true, free: true, cry: 'thRot',
      go(m, tg) { m.hidden = true; m.did = false; if (tg) m.aimAt = { x: tg.x, y: tg.y }; m.m.path = { x0: m.x, y0: m.y, x1: m.aimAt.x, y1: m.aimAt.y, k: 0, s: rand(9) }; FX.bitBurst(m.x, m.y, 4, 10, { speed: 160, up: 120, cols: m.gore }); },
      mark: (m, k) => (k < 0.2 || k > 0.91 ? null : [Shape.circle(m.aimAt.x, m.aimAt.y, CLUTCH.up), clamp((k - 0.2) / 0.7, 0, 1)]),
      run(m, k, dt, tg) {
        const A = m.m.path;
        m.m.pathT = 1;
        if (k < 0.9) {
          if (tg && k < 0.55) { m.aimAt.x = chase(m.aimAt.x, tg.x, 8, dt); m.aimAt.y = chase(m.aimAt.y, tg.y, 8, dt); const p = { ...m.aimAt, r: 50 }; keepInRoom(p); m.aimAt = { x: p.x, y: p.y }; }
          A.x1 = m.aimAt.x; A.y1 = m.aimAt.y; A.k = k / 0.85;
          const q = clamp(A.k, 0, 1);
          m.x = lerp(A.x0, A.x1, q); m.y = lerp(A.y0, A.y1, q);
          if (Math.random() < dt * 34) FX.bit(m.x + rand(-16, 16), m.y + rand(-12, 12), { z: 2, vx: rand(-40, 40), vy: rand(-40, 40), vz: rand(60, 200), life: 0.4, cols: m.gore });
          return;
        }
        if (m.did) return;
        m.did = true; m.hidden = false; m.x = m.aimAt.x; m.y = m.aimAt.y;
        m.rig.x = m.x; m.rig.y = m.y; m.rig.c.rise = 4; m.rig.pts = null;
        if (tg || m.team === 'foe') m.strike(Shape.circle(m.x, m.y, CLUTCH.up), 1.2, { kb: 320, stagger: 3, tier: 3 });
        Cam.shake(7, 0.25); FX.crack(m.x, m.y, 76); FX.dust(m.x, m.y, 10, null, { speed: 240, size: 8 }); FX.bitBurst(m.x, m.y, 6, 18, { speed: 260, up: 420, cols: m.gore }); Sfx.play('clutchAttack');
      },
      pose(m, st, t, x) {
        if (st === 'windup') return { rise: 44 * (1 - x.ease(0.05, 0.55)) - 14, fwd: 2, bend: 6, jaw: 0.9, k: 1.2 };
        if (st === 'strike') return x.k < 0.9 ? { rise: 0, jaw: 1, k: 3 } : { rise: 50, fwd: 0, bend: 0, jaw: 0, a: 1, k: 1.8 };
        return keyPose(t, [[0, { rise: 48, bend: 1, jaw: 0, a: 1, k: 0.7 }], [0.4, { rise: 30, fwd: 8, bend: 8, sway: Math.sin(t * 5) * 3, jaw: 0.5, k: 0.5 }]]);
      },
    },
  },
  stop(m) { m.hidden = false; },
  pose(m, st, t, x) {
    const own = ownPose(m, st, t, x), n = x.now;
    if (own) return own;
    if (st === 'spawn') return t < 0.35 ? { rise: 0, jaw: 1, k: 3 } : { rise: 46, fwd: -1, bend: 2, jaw: 0, a: 1, k: 1 };
    // opens and shuts, one finger after another
    if (st === 'flair') return { rise: 42, fwd: 2, bend: 3, sway: Math.sin(t * 4) * 4, jaw: 0.5 + Math.sin(t * 7) * 0.5, a: 0.8, k: 1 };
    return { rise: 36 + Math.sin(n * 1.3) * 2, fwd: 4 + Math.sin(n * 0.9) * 3, bend: 5 + Math.sin(n * 1.1) * 2, sway: Math.sin(n * 0.8) * 5, turn: Math.sin(n * 0.7) * 0.2, jaw: 0.3 + Math.sin(n * 2.1) * 0.15, a: 0.1, k: 0.7 };
  },
});

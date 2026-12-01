'use strict';
// The Silk Hollow: Spiderlings and the Leaper.

// Both spiders are built here. o: k (size), heavy (how thick the legs are), eyes, mark(a frame of the
// abdomen) for what is painted on its back
function paintSpider(M, J, K, f, o) {
  const R = K.R, b = M.fr(J, 'b'), a = M.fr(J, 'a'), O = M.L(J.O), ab = M.L(J.abd), drag = M.D(J.drag), k = o.k, big = k > 1.6;
  const at = (x, y, z) => b.at(O, x * k, y * k, z * k), jaw = J.jaw, palp = J.palp;
  // legs: thigh, knee, shin and a fine foot, banded pale at the joints
  for (let i = 0; i < 8; i++) {
    const [hp, kn, ft] = J['l' + i].map(M.L), w = k * o.heavy * (i % 4 === 0 ? 1.3 : 1), an = M.mix(kn, ft, 0.62);
    M.mass(hp, M.mix(hp, kn, 0.3), 1.15 * w, 1.35 * w, 'shell'); M.mass(M.mix(hp, kn, 0.28), M.mix(hp, kn, 0.86), 1.4 * w, 0.95 * w, 'shell');
    M.mass(M.mix(hp, kn, 0.86), M.mix(kn, ft, 0.1), 1.0 * w, 1.0 * w, 'band');
    M.mass(M.mix(kn, ft, 0.12), an, 1.02 * w, 0.72 * w, 'shell'); M.ball(an, 0.82 * w, 'band');
    M.mass(an, ft, 0.66 * w, 0.4, 'shell');
  }
  // thorax, with a ridge and grooves running to the legs, and the waist
  M.mass(at(-2, 0, 0.2), at(1.8, 0, 0.4), 3.1 * k, 3.5 * k, 'shell', 1.3);
  M.mass(at(1.6, -1, 1.6), at(1.6, 1, 1.6), 2.2 * k, 2.2 * k, 'shell', 1.3);
  M.mass(at(3, 0, 0.6), at(4.2, 0, 0.6), 2.6 * k, 2.2 * k, 'shell');
  M.mass(at(-3, 0, 0.6), M.mix(at(-4, 0, 1), ab, 0.35), 1.3 * k, 1.8 * k, 'shell');
  // abdomen: swollen, narrowing to the spinnerets
  const A = (x, y, z) => a.at(ab, x * k, y * k, z * k);
  M.mass(A(2.6, 0, 0), A(-1.4, 0, 0.5), 3.8 * k, 5 * k, 'sac', 1.3); M.mass(A(-1.4, 0, 0.4), A(-5.4, 0, -0.6), 4.7 * k, 1.8 * k, 'sac', 1.3);
  for (const s of [-1, 1]) M.mass(A(-6.2, s * 0.8, -0.8), A(-7.8, s * 1.1, -0.9), 0.8 * k, 0.5 * k, 'shell');
  // jaws and fangs, and the feelers beside them
  for (const s of [-1, 1]) {
    const j0 = at(5, s * 1.2, 0), j1 = at(6.1, s * (1.3 + jaw * 1.3), -2.3 + jaw * 0.6);
    M.mass(j0, j1, 1.55 * k, 1.25 * k, 'shell', 1.4);
    M.horn(j1, M.norm(M.add(M.add(M.add({ x: 0, y: 0, u: 0 }, b.U, -1), b.S, s * jaw * 0.7), b.F, 0.25 + jaw * 0.5)), M.add(M.add({ x: 0, y: 0, u: 0 }, b.S, -s), b.U, -0.4), 3.2 * k, 0.75 * k, 'fang', 3);
    const p1 = at(6.4, s * 3.2, 0.6 + palp * 3), p2 = at(8.6 + M.wave(s, 0.6) * 0.3, s * 2.8, -2.2 + palp * 6 + M.wave(s + 2, 0.6) * 0.4);
    M.mass(at(4, s * 2.2, 0), p1, 0.85 * k, 0.75 * k, 'shell'); M.mass(p1, p2, 0.75 * k, 0.95 * k, 'band');
  }
  M.flush();

  // eyes: two big ones in front, the rest around them
  const face = M.face(b.F);
  for (const [x, y, z, main] of o.eyes) {
    const p = at(x, y, z);
    if (main) {
      if (face < -0.05) continue;
      if (big) for (const [dx, dz] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) M.dot(M.add(M.add(p, b.S, dx), b.U, dz), R.shell[0], 2.6);
      M.eye(p, b.F, big ? 2 : 1, 1.4 + k * 0.7, 0.45);
      if (big) M.dot({ ...p, u: p.u + 1 }, K.C.glintP || K.C.eyeP, 3);
    } else if (M.face(M.norm(M.add(M.add({ x: 0, y: 0, u: 0 }, b.F, 0.5), b.U, 0.8))) > 0.1 && M.dot(p, K.C.eye2P || K.C.eyeP, 2) && big) M.glow(p, 1.6, 0.25, K.C.glow);
  }
  // grooves and gloss on the back
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) M.line(at(0.6 - i * 0.9, s * 0.8, 3.4), at(1.4 - i * 1.6, s * 2.8, 2.2), R.shell[0], 2.6, true);
  M.dot(at(1.6, -1.2, 3.9), R.shell[6] || R.shell[5], 3);
  o.mark(A);
  // bristles: on the abdomen, the thorax, the knees and down the legs
  const bris = (p, v, l, t, i, w = 1) => M.hair(p, { x: v.x + drag.x * 0.4, y: v.y + drag.y * 0.4, u: v.u + M.wave(i) * 0.06 }, l, R.hair, t, w, 0.05, 1.2);
  const n = big ? 46 : 20, raise = J.ca;
  for (let i = 0; i < n; i++) {
    const h = hash2(i, 2, 3), t = i / n * TAU * 3, x = 2.4 - (i / n) * 8, r = (x > -1.4 ? 4.4 : 4.6 - (-1.4 - x) * 0.75) * k;
    const nr = M.add(M.add({ x: 0, y: 0, u: 0 }, a.S, Math.cos(t)), a.U, Math.max(-0.3, Math.sin(t)));
    bris(M.add(A(x, 0, 0.3), M.norm(nr), r), M.add(nr, a.F, -0.9 + raise * 0.9), (big ? 2.6 : 1.6) * (0.6 + h * 0.8) * (1 + raise * 0.6), 0.3 + h * 0.6, i);
  }
  for (let i = 0; i < 8; i++) {
    const [hp, kn, ft] = J['l' + i].map(M.L), out = M.norm(M.sub(kn, hp));
    for (let q = 0; q < (big ? 6 : 2); q++) { const h = hash2(i, q, 12), p = q < 3 ? M.mix(hp, kn, 0.45 + q * 0.2) : M.mix(kn, ft, (q - 2) * 0.22); bris(M.add(p, { x: 0, y: 0, u: 1 }, k * 0.8), M.add(M.add({ x: 0, y: 0, u: 0.9 }, out, 0.4), b.F, -0.3), (big ? 2.2 : 1.4) * (0.7 + h * 0.7), 0.3 + h * 0.6, i * 7 + q); }
  }
}

// ---------------------------------------------------------------- Spiderling

// Pale as the silk it hatched from, quick, and never alone.
KITS.spiderling = {
  name: 'Spiderling', gate: 'Silk Hollow',
  box: [50, 48, 32], tilt: 0.56, burn: 0.7,
  rig: (x, y, a) => new Arach(KITS.spiderling.spec, x, y, a),
  spec: {
    h: 8.6, r: 5, abR: 7.4, out: 20, femur: 13.5, tibia: 15, low: 4, bob: 0.5, rate: 17,
    span: [1.08, 0.86, 0.86, 1.04], fan: [0.48, 1.1, 1.85, 2.6],
    gait: { stride: 17, ext: 0.05, duty: 0.54, lift: 5, trig: 3.4, reach: 10 },
    pose: { ...ARACH_POSE },
  },
  pal: {
    shell: [['#160c16', '#2e1a2c', '#503044', '#7e4e5e', '#b07a7c', '#e0b0a0', '#fff0d8'], 'body', 1],
    sac: [['#2a2032', '#54445e', '#8a7888', '#bcaeb0', '#e6dcd0', '#fffaf0'], 'veil'],
    band: [['#5a4250', '#947480', '#c8a8a4', '#f2dcc8'], 'bone'],
    fang: [['#140a10', '#341420', '#8c2434', '#f06a5c'], 'bone'],
    hair: [['#1c1220', '#46323e', '#8a6c70', '#cdb0a4', '#fff2dc'], 'veil'],
  },
  light: { eye: '#ff5a5a', glow: '#ff2a3a', eye2: '#c02030' },
  lightS: { eye2: '#a090ff' },
  paint(M, J, K, f) {
    paintSpider(M, J, K, f, {
      k: 1.55, heavy: 0.66, eyes: [[6, -1, 1.3, 1], [6, 1, 1.3, 1], [4.8, -2.1, 2.3], [4.8, 2.1, 2.3]],
      // a row of dark chevrons, with a red bead at the point of each
      mark: A => { for (let i = 0; i < 3; i++) { for (const s of [-1, 1]) for (const d of [0, 0.45]) M.line(A(2 - i * 2.2 - d, 0, 5.2 - i * 0.45), A(0.6 - i * 2.2 - d, s * (3.2 - i * 0.5), 4.1 - i * 0.45), K.R.shell[d ? 2 : 1], 2.6, true); M.dot(A(2.5 - i * 2.2, 0, 5.4 - i * 0.45), K.R.fang[2], 3); } },
    });
  },
};

// ---------------------------------------------------------------- Leaper

// A hunting spider the size of a cart. It doesn't spin webs; it waits above you. The pale pattern on
// its back is the last thing most people see coming down.
KITS.leaper = {
  name: 'Leaper', gate: 'Silk Hollow',
  box: [84, 78, 52], tilt: 0.56,
  rig: (x, y, a) => new Arach(KITS.leaper.spec, x, y, a),
  spec: {
    h: 17, r: 8, abR: 12.5, out: 31, femur: 20, tibia: 23, low: 7, bob: 0.8, rate: 15,
    span: [1.08, 0.86, 0.84, 1.06], fan: [0.5, 1.12, 1.85, 2.6],
    gait: { stride: 26, ext: 0.07, duty: 0.56, lift: 7, trig: 5, reach: 15 },
    pose: { ...ARACH_POSE },
  },
  pal: {
    shell: [['#0a0710', '#1a1222', '#322236', '#543a50', '#835e70', '#c09a98', '#fae6d0'], 'body', 1],
    sac: [['#0c0812', '#1e1426', '#3a2438', '#642f46', '#9c4450', '#d87c64', '#ffc890'], 'veil', 1],
    band: [['#4a3a44', '#887076', '#c4aaa0', '#f6e2c8'], 'bone', 1],
    fang: [['#12060c', '#4a101c', '#9c2230', '#f0605a', '#ffd0b0'], 'bone'],
    hair: [['#0e0a14', '#2c1e2e', '#5c4050', '#a07c80', '#e8c8b0', '#fff4e0'], 'veil'],
    pale: [['#8c7c80', '#c8b8ac', '#fff6e0'], 'bone'],
  },
  light: { eye: '#ffe08a', glow: '#ff6a3a', eye2: '#ff7a4a', glint: '#ffffff' },
  lightS: { eye2: '#b0a0ff', glint: '#ffffff' },
  paint(M, J, K, f) {
    paintSpider(M, J, K, f, {
      k: 2.5, heavy: 0.98,
      eyes: [[6.1, -0.95, 1.5, 1], [6.1, 0.95, 1.5, 1], [5.4, -2.2, 1.8], [5.4, 2.2, 1.8], [4, -1.9, 3], [4, 1.9, 3]],
      // a pale death's head: brow, two hollow eyes, a notch, teeth
      mark: A => {
        const px = (x, y, c) => M.dot(A(x, y * 0.5, 5.6 - Math.abs(y) * 0.22 - (x < -2 ? (-2 - x) * 0.5 : 0)), c, 4.5);
        const pale = K.R.pale;
        for (let x = 2.4; x > -4.4; x -= 0.32) {
          const w = x > -1.8 ? 4.6 - Math.pow((x - 0.4) / 2.2, 2) * 1.4 : 2.4 + (x + 4.4) * 0.3;
          for (let y = -w; y <= w; y += 0.7) {
            const hole = Math.hypot((x + 0.2) * 1.2, Math.abs(y) - 2.3) < 1.35 || (x < -1.6 && x > -2.3 && Math.abs(y) < 0.7), tooth = x < -3 && Math.round((y + 5) / 0.7) % 2 === 0;
            px(x, y, hole || tooth ? K.R.sac[0] : pale[x > 1.4 || y < -w + 1 ? 2 : x < -2.2 ? 0 : 1]);
          }
        }
      },
    });
    // venom, and threads of silk caught on its legs
    const b = M.fr(J, 'b'), O = M.L(J.O);
    for (let i = 0; i < 2; i++) { const t = (f.tick * 0.1 + i * 0.5) % 1; M.ember({ ...b.at(O, 15, (i ? 1 : -1) * 4, -12), u: Math.max(MO.floor, b.at(O, 15, 0, -13).u - t * t * 9) }, K.shadow ? K.C.hot : '#b8ff6a', 0.9 * (1 - t)); }
    if (!K.shadow) for (const i of [1, 2, 5, 6]) { const p = M.L(J['l' + i][1]); M.hair(M.add(p, { x: 0, y: 0, u: -1 }), { x: M.wave(i, 0.3) * 0.2, y: 0, u: -1 }, 7 + i, K.R.pale, 0.4, 1, 0.1, 2); }
  },
};

// ---------------------------------------------------------------- how they move and fight

// Both come down from the ceiling on a thread.
const silkDrop = (m, h, dur) => { m.z = h * (1 - smooth(clamp(m.t / dur, 0, 1))); };
function silkThread(m, ctx, J) {
  if (m.state !== 'spawn' || m.t > (m.kit.spawnT || 0.6) * 0.9) return;
  const x = scrX(J.abd.x, J.abd.y), y = scrY(J.abd.x, J.abd.y, J.abd.u), P = 1 / ART_S;
  ctx.fillStyle = m.team === 'ally' ? 'rgba(150,120,255,0.8)' : 'rgba(255,250,235,0.8)';
  ctx.fillRect(Math.round(x / P) * P, y - 700, P, 700);
}

// A cloud of barbed hairs that hangs over one spot, and stings whatever is in it every so often. It
// thins out as its warning shrinks.
class Haze extends Loose {
  constructor(m, x, y, r) { super(m, x, y, 0.5, { r, life: 3, tick: 0, light: [34, 26, 34] }); }
  update(dt) {
    const a = rand(TAU), d = Math.sqrt(Math.random()) * this.r * 0.9, left = 1 - this.t / this.life;
    this.t += dt; this.tick -= dt;
    if (Math.random() < dt * (14 + 26 * left)) FX.dust(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d, 1, null, { speed: 34, size: 11, up: 120, life: 0.8, color: this.al ? 'rgba(84,60,170,0.4)' : 'rgba(150,104,100,0.4)' });
    if (Math.random() < dt * 60 * left) FX.bit(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d, { z: rand(6, 56), vx: rand(-40, 40), vy: rand(-40, 40), vz: rand(-10, 40), grav: 60, life: 0.5, cols: this.al ? ['#f4ecff', '#8a6cff', '#3a2488'] : ['#fff4e0', '#d09a90', '#5c4050'] });
    if (this.tick <= 0 && left > 0.06) { this.tick = 0.6; this.mult = this.t < 0.1 ? 0.7 : 0.4; this.hits.clear(); this.hit(Shape.circle(this.x, this.y, this.r), this, { kb: 120, stagger: 1, tier: this.t < 0.1 ? 2 : 1 }); }
    if (this.t >= this.life) this.dead = true;
  }
  drawMark(ctx) { if (!this.al) Shape.draw(ctx, Shape.circle(this.x, this.y, this.r), Math.max(0.03, 1 - this.t / this.life)); }
}

// Runs in bursts, stops dead, runs again. One is nothing; they are never one.
Object.assign(KITS.spiderling, {
  body: 'arach',
  def: { hp: 38, r: 16, s: 1, speed: 265, dmg: 6, xp: 8, soul: 0.05 },
  roam: { near: 90, far: 150, circle: 0.8, back: 0.8, face: true }, turn: 13, turnAim: 16, acc: 18, spawnT: 0.7, flairT: 0.9,
  gore: ['#fff6e0', '#c8d06a', '#5a3048'],
  voice: { tell: 'skitter', attack: 'hiss', yelp: 'screech', die: 'screech' },
  gaitSpeed: m => (Math.sin(m.rig.time * 4.4 + m.strafe * 2) > -0.35 ? 1.2 : 0),
  step() {},
  init(m) { m.z = 420; },
  tick(m) { if (m.state === 'spawn') silkDrop(m, 420, 0.5); else if (m.state === 'chase' || m.state === 'windup' || m.state === 'recover') m.z = 0; },
  over: silkThread,
  onFlair: () => Sfx.play('skitter'),

  moves: {
    pounce: {
      range: [0, 220], wind: 0.5, lock: 0.62, dur: 0.34, rec: 0.42, weight: 1,
      start(m) { m.len = 150; },
      aim(m) { if (!m.glint) m.len = clamp(m.aimD + 50, 110, 250); },
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, m.len, 40),
      go(m) { FX.dust(m.x, m.y, 3, m.lungeAng + Math.PI, { speed: 120, size: 4 }); },
      run(m, k, dt) {
        m.go((m.len - 24) / m.move.dur, dt); m.z = Math.sin(Math.PI * k) * 44;
        if (m.strike(Shape.lane(m.sx, m.sy, m.lungeAng, m.len * Math.min(1, k * 1.15), 40))) { const p = m.ahead(14); FX.bite(p.x, p.y, 18, 13, m.team === 'ally' ? '#b0a0ff' : '#ffc09a'); }
      },
      end(m) { m.z = 0; m.rig.squash(0.7); FX.dust(m.x, m.y, 3, null, { speed: 90, size: 4 }); },
    },
    // in, one bite, and straight back out again before you can swing
    nip: {
      range: [0, 100], wind: 0.45, lock: 0.62, dur: 0.46, rec: 0.34, weight: 3, cry: 'skitter',
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, 108, 46),
      go(m) { m.m.bit = false; },
      run(m, k, dt) {
        if (k < 0.3) { m.go(430, dt); if (m.strike(Shape.lane(m.sx, m.sy, m.lungeAng, 108 * Math.min(1, 0.5 + k * 1.7), 46), 0.8, { kb: 90 })) { const p = m.ahead(22); FX.bite(p.x, p.y, 14, 12, m.team === 'ally' ? '#b0a0ff' : '#ffc09a'); } return; }
        if (!m.m.bit) { m.m.bit = true; Sfx.play('bite'); FX.dust(m.x, m.y, 4, m.lungeAng, { speed: 150, size: 5 }); }
        const q = (k - 0.3) / 0.7;
        m.go(-560 * (1 - q * 0.6), dt); m.z = Math.sin(Math.PI * q) * 24;
      },
      end(m) { m.z = 0; m.rig.squash(0.8); FX.dust(m.x, m.y, 3, m.lungeAng + Math.PI, { speed: 110, size: 4 }); },
      pose(m, st, t, x) {
        const n = x.now;
        // nose down, tail up, rocking from side to side like a sprinter
        if (st === 'windup') return { crouch: 3.4, fwd: -2 - x.k * 3, tip: -0.3, roll: Math.sin(n * 22) * 0.12, abd: 0.75, abs: Math.sin(n * 22) * 0.25, jaw: 0.3 + x.k * 0.7, palp: 0.1, a: 0.5, k: 1.8 };
        if (st === 'strike') return x.k < 0.3 ? { crouch: 1.5, fwd: 6, tip: -0.12, jaw: x.k < 0.16 ? 1 : 0, palp: 0.8, abd: 0.1, hold: { 0: [17, 6, -4], 4: [17, -6, -4] }, k: 3.6 } : { legs: 'reach', tip: 0.42, fwd: -2, jaw: 0.4, palp: 1, abd: -0.2, a: 0.5, k: 3 };
        return t < 0.12 ? { crouch: 4, fwd: -2, tip: 0.15, abd: -0.1, jaw: 0.3, k: 2.6 } : { crouch: 1, jaw: 0.3, palp: 0.6, k: 1.4 };
      },
    },
    // Like the shuttle of a loom: low and fast right through you, stops dead, turns on the spot, and
    // comes back down the same line. The line stays marked.
    shuttle: {
      range: [70, 250], wind: 0.6, lock: 0.62, dur: 1.1, rec: 0.5, weight: 2, cry: 'thread', turn: [0.28, 0.62, 0.9],
      start(m) { m.len = 240; m.m.back = false; },
      aim(m) { if (!m.glint) { const p = { ...m.ahead(clamp(m.aimD + 100, 190, 330)), r: m.r }; keepInRoom(p); m.len = Math.max(120, dist(m, p)); } },
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, m.len, 42),
      mark(m, k) { const [a, b, c] = this.turn; return k > c ? null : [Shape.lane(m.sx, m.sy, m.lungeAng, m.len, 42), k < a ? 1 : Math.min(1, (k - a) / (b - a))]; },
      go(m) { m.m.back = false; m.m.trail = 0; FX.dust(m.x, m.y, 4, m.lungeAng + Math.PI, { speed: 140, size: 4 }); },
      run(m, k, dt) {
        const [a, b, c] = this.turn, al = m.team === 'ally';
        if (k >= a && !m.m.back) {   // the far end: the line now runs the other way
          m.m.back = true; m.hits.clear(); m.rig.squash(0.7);
          m.sx = m.x; m.sy = m.y; m.lungeAng += Math.PI;
          Sfx.play('skid'); FX.dust(m.x, m.y, 6, m.lungeAng + Math.PI, { speed: 170, size: 5 });
        }
        if (k < a || (k >= b && k < c)) {
          const q = k < a ? k / a : (k - b) / (c - b), v = (m.len - 20) / ((k < a ? a : c - b) * this.dur);
          if (k >= b && m.m.trail < 1) { m.m.trail = 1; Sfx.play('skim', 0.7); }
          m.go(v, dt);
          if (m.strike(Shape.lane(m.sx, m.sy, m.lungeAng, m.len * Math.min(1, q * 1.1), 42), 0.7, { ang: m.lungeAng, kb: 110 })) { const p = m.ahead(10); FX.bite(p.x, p.y, 14, 12, al ? '#b0a0ff' : '#ffc09a'); }
          const b2 = m.ahead(-64);
          if (q > 0.2 && Math.random() < dt * 60) FX.cut(b2.x, b2.y, 3, cutAng(m.lungeAng), rand(50, 100), 1.2, { c: al ? '#8a6cff' : '#fff0d8', dark: '#2a2032', life: 0.4 });
        }
      },
      end(m) { m.rig.squash(0.8); m.kx = Math.cos(m.lungeAng) * 120; m.ky = Math.sin(m.lungeAng) * 120; FX.dust(m.x, m.y, 4, m.lungeAng, { speed: 130, size: 4 }); },
      pose(m, st, t, x) {
        const n = x.now, d = Math.sin(n * 34);
        // flat to the floor with its legs spread, drumming with the front pair
        if (st === 'windup') return { crouch: 5, fwd: -3, tip: -0.04, abd: 0.15, abs: Math.sin(n * 12) * 0.16, jaw: 0.5, palp: 0.5 + d * 0.4, a: 1, hold: { 0: [20, 13, -4 + Math.max(0, d) * 8], 4: [20, -13, -4 + Math.max(0, -d) * 8] }, k: 1.8 };
        if (st === 'strike') {
          const [a, b, c] = m.move.turn, run = x.k < a || (x.k >= b && x.k < c);
          if (run) return { crouch: 3.6, fwd: 4, tip: -0.12, abd: 0.28, jaw: 1, palp: 0, k: 3 };
          return x.k < a + 0.1 ? { crouch: 5, fwd: -4, tip: 0.24, abd: -0.15, jaw: 0.4, k: 2.6 } : { crouch: 5, fwd: -2, tip: -0.06, abd: 0.2, jaw: 0.6 + d * 0.3, palp: 0.6, a: 1, k: 2 };
        }
        return t < 0.16 ? { crouch: 4.4, fwd: -2, tip: 0.15, abd: 0.1, jaw: 0.2, k: 2.4 } : { crouch: 1, jaw: 0.3 + Math.sin(n * 30) * 0.15, k: 1.3 };
      },
    },
    // Tips onto its head, brings its tail up over its back, and shoots a strand of silk down the line it
    // was aiming along. If it sticks, it yanks you closer.
    strand: {
      range: [100, 290], wind: 0.75, lock: 0.72, dur: 0.32, rec: 0.6, weight: 2, cry: 'twang',
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, 360, 28),
      mark(m, k) { return k < 0.12 ? [this.shape(m), 1] : null; },
      run(m, k) {
        if (k < 0.12 || m.did) return;
        m.did = true;
        const al = m.team === 'ally', J = m.rig.J, from = { x: J.abd.x, y: J.abd.y, u: J.abd.u + 8 };
        G.projectiles.push(new Runner(m, 0.7, {
          ang: m.lungeAng, len: 360, w: 28, deep: 34, d: 26, speed: 820, light: [40, 40, 48],
          blow: { kb: 60, stagger: 1, on: t => { m.shove(t, angTo(t, m), 520); Sfx.play('twang'); for (let i = 0; i < 3; i++) FX.cut(t.x, t.y, 26 + i * 6, rand(TAU), 70, 2, { c: al ? '#b49cff' : '#fff6e4', dark: '#2a2032', life: 0.3 }); } },
          paint(q, ctx) {
            // the knot, and the thread behind it
            const L = PixLayer.begin(ctx), T = q.al ? ['#f4ecff', '#a88cff', '#24107a'] : ['#ffffff', '#e6dcd0', '#54445e'], f = clamp(q.d / 120, 0, 1), z = lerp(from.u, 16, f), b = Math.max(0, q.d - 130), zb = lerp(from.u, 16, clamp(b / 120, 0, 1));
            const X = Math.round(scrX(q.x, q.y) * ART_S), Y = Math.round(scrY(q.x, q.y, z) * ART_S), bx = q.sx + Math.cos(q.ang) * b, by = q.sy + Math.sin(q.ang) * b, X0 = Math.round(scrX(bx, by) * ART_S), Y0 = Math.round(scrY(bx, by, zb) * ART_S);
            L.line(X0, Y0 + 1, X, Y + 1, PK(T[2])); L.line(X0, Y0, X, Y, PK(T[1]));
            L.oval(X + 0.5, Y + 0.5, 3.2, 2.8, PK(T[2])); L.oval(X + 0.5, Y, 2.4, 2, PK(T[1])); L.row(X - 1, Y - 1, 2, PK(T[0]));
            L.end();
          },
          stop(q) { FX.bitBurst(q.x, q.y, 10, 6, { ang: q.ang, speed: 130, up: 90, cols: al ? q.cols : ['#ffffff', '#e6dcd0', '#8a7888'] }); },
        }));
        FX.bitBurst(from.x, from.y, from.u, 5, { ang: m.lungeAng, speed: 160, up: 60, cols: al ? m.gore : ['#ffffff', '#e6dcd0', '#8a7888'] });
      },
      pose(m, st, t, x) {
        const q = x.lock ? Math.sin(x.now * 70) * 0.05 : 0;
        if (st === 'windup') return keyPose(x.k, [
          [0, { crouch: -1, fwd: -1, tip: -0.2, abd: 0.5, jaw: 0.2, palp: 0.2, k: 1.2 }],
          [0.28, { crouch: -2, fwd: -3, tip: -0.5 + q, abd: 1.75 + q, jaw: 0.5, palp: 0, a: 1, k: 1.1 }]]);
        if (st === 'strike') return x.k < 0.5 ? { crouch: 1.5, fwd: 3, tip: -0.62, abd: 2.15, jaw: 0.9, palp: 0, a: 1, k: 4 } : { crouch: 0, fwd: -3, tip: -0.4, abd: 1.5, jaw: 0.5, k: 2 };
        return t < 0.22 ? { crouch: 0, tip: -0.3, abd: 1.1, jaw: 0.3, k: 1.4 } : { crouch: 1, abd: -0.1, jaw: 0.3, palp: 0.6, k: 1.2 };
      },
    },
  },
  stop(m) { if (!m.dead && m.state !== 'air') m.z = 0; },

  pose(m, st, t, x) {
    const n = x.now, lock = x.lock ? Math.sin(n * 80) * 0.06 : 0, own = ownPose(m, st, t, x);
    if (own) return own;
    if (st === 'spawn') return t < 0.48 ? { legs: 'drop', tip: -0.5 + Math.sin(t * 9) * 0.12, yaw: Math.sin(t * 7) * 0.5, abd: 0.5, palp: 0.6, k: 3 } : { crouch: 4, abd: -0.1, jaw: 0.6, k: 3 };
    if (st === 'windup') return x.k < 0.35
      ? { crouch: 1, fwd: -2, tip: 0.2, jaw: 0.6, palp: 1, abd: 0.2, hold: { 0: [12, 9, 6], 4: [12, -9, 6] }, a: 0.6, k: 1.4 }
      : { crouch: 4, fwd: -5, tip: 0.36 + lock, abs: lock, jaw: 1, palp: 1, abd: -0.15, hold: { 0: [9, 10, 13], 4: [9, -10, 13] }, a: 1, k: 1.2 };
    if (st === 'strike') return x.k < 0.55 ? { legs: 'leap', tip: 0.3, jaw: 1, palp: 1, abd: -0.25, a: 1, k: 3.4 } : { legs: 'reach', tip: -0.4, fwd: 3, jaw: 1, palp: 0.6, abd: 0.3, k: 3 };
    if (st === 'recover') return t < 0.14 ? { crouch: 4.4, fwd: 2, tip: -0.2, jaw: 0.1, abd: 0.35, k: 2.6 } : { crouch: 1, jaw: 0.4 + Math.sin(n * 30) * 0.2, abd: 0.05, k: 1.3 };
    if (st === 'flair') return { crouch: 1, tip: 0.28, jaw: 0.5 + Math.sin(n * 26) * 0.3, palp: 0.7, abd: 0.25 + Math.sin(n * 34) * 0.08, hold: { 0: [13, 8, 5 + Math.sin(n * 24) * 5], 4: [13, -8, 5 - Math.sin(n * 24) * 5] }, a: 0.6, k: 2.4 };
    return m.rig.feet.on
      ? { crouch: 0.6, tip: -0.06, abd: -0.06 + m.rig.feet.bob * 0.06, abs: m.rig.feet.sway * 0.14, palp: 0.2, k: 1.6 }
      : { crouch: Math.sin(n * 2.6) * 0.4, abd: 0.06 + Math.sin(n * 2.6 + 1) * 0.06, palp: 0.25 + Math.sin(n * 9) * 0.2, jaw: 0.1, abs: Math.sin(n * 1.4) * 0.08, k: 1 };
  },
});

// It leaves. All you get is the mark it makes on the floor, following you, and then it stops.
Object.assign(KITS.leaper, {
  body: 'arach',
  def: { hp: 420, r: 36, s: 2.1, speed: 165, dmg: 18, xp: 65, soul: 1, armor: true },
  roam: { near: 120, far: 210, circle: 0.55, back: 0.5, face: true }, turn: 5, turnAim: 9, acc: 8, spawnT: 1, flairT: 1.4,
  gore: ['#f4ffb0', '#8cc040', '#2c1a30'],
  voice: { tell: 'hiss', attack: 'hiss', yelp: 'screech', die: 'screech' },
  step(m, ft, sp) { if (Math.random() < 0.3) FX.dust(ft.x, ft.y, 1, null, { speed: 40, size: 5, life: 0.3 }); if (Math.random() < 0.25) Sfx.play('skitter'); },
  init(m) { m.z = 560; },
  tick(m, dt) {
    if (m.state === 'spawn') { const was = m.z; silkDrop(m, 560, 0.62); if (was > 4 && m.z <= 4 && !m.landed) { m.landed = true; m.rig.squash(0.5); Sfx.play('thud', 2); FX.dust(m.x, m.y, 10, null, { speed: 200, size: 9 }); Cam.shake(5, 0.2); } } else if (['chase', 'windup', 'recover', 'stagger', 'stumble'].includes(m.state)) m.z = 0;
  },
  over: silkThread,
  onFlair: m => m.cry('tell'),

  moves: {
    leap: {
      range: [140, 700], wind: 0.8, lock: 1, dur: 1.65, rec: 0.85, weight: 3, firm: true, free: true,
      go(m, tg) {
        m.up = { x: m.x, y: m.y }; m.did = false;
        if (tg) m.aimAt = { x: tg.x, y: tg.y };
        Sfx.play('pounce', 2); FX.dust(m.x, m.y, 14, null, { speed: 260, size: 9 }); FX.crack(m.x, m.y, 60); FX.ring(m.x, m.y, 10, 100, m.hue[0], 0.35, 5);
      },
      // where it will land follows you, then stops
      mark: (m, k) => (k < 0.14 || k > 0.95 ? null : [Shape.circle(m.aimAt.x, m.aimAt.y, 104), (k - 0.14) / 0.8]),
      run(m, k, dt, tg) {
        if (k < 0.16) m.z = 1000 * Math.pow(k / 0.16, 1.4);
        else if (k < 0.84) { m.z = 1000; m.x = chase(m.x, m.aimAt.x, 8, dt); m.y = chase(m.y, m.aimAt.y, 8, dt); } else m.z = 1000 * Math.pow(Math.max(0, 1 - (k - 0.84) / 0.1), 1.2);
        m.hidden = m.z > 620;
        if (tg && k < 0.64) { m.aimAt.x = chase(m.aimAt.x, tg.x, 7, dt); m.aimAt.y = chase(m.aimAt.y, tg.y, 7, dt); }
        if (k >= 0.84) { m.x = m.aimAt.x; m.y = m.aimAt.y; }
        if (k < 0.94 || m.did) return;
        m.did = true; m.z = 0;
        m.strike(Shape.circle(m.x, m.y, 104), 1.4, { kb: 420, stagger: 4, tier: 3 });
        m.rig.squash(0.35); Cam.shake(13, 0.35); Sfx.play('thud', 2.4); FX.crack(m.x, m.y, 100); FX.ring(m.x, m.y, 20, 150, m.hue[0], 0.45, 9);
        FX.dust(m.x, m.y, 18, null, { speed: 300, size: 10 }); FX.bitBurst(m.x, m.y, 4, 22, { speed: 320, up: 320, life: 0.7, cols: ['#d8c8b0', '#8a7a6c', '#4a4048'] });
      },
      end(m) { m.z = 0; m.hidden = false; },
    },
    bite: {
      range: [0, 140], wind: 0.66, lock: 0.66, dur: 0.3, rec: 0.65, weight: 4,
      shape: m => Shape.cone(m.x, m.y, m.lungeAng, 1.15, 158),
      run(m, k, dt) {
        m.go(300 * (1 - k), dt);
        if (k < 0.3 || m.did) return;
        m.did = true;
        m.strike(Shape.cone(m.sx, m.sy, m.lungeAng, 1.15, 158), 1, { kb: 240, stagger: 2.5 });
        const p = m.ahead(62); FX.bite(p.x, p.y, 30, 34, m.team === 'ally' ? '#b0a0ff' : '#e8ff9a');
        FX.bitBurst(p.x, p.y, 26, 8, { speed: 180, up: 140, cols: m.team === 'ally' ? m.gore : ['#f4ffb0', '#9ce040', '#3c5c18'] });
      },
    },
    // Walks its front legs into the floor like spears: the right one, the left one, then both at once.
    // It steps in and aims again before each.
    impale: {
      range: [0, 225], wind: 0.75, lock: 0.6, dur: 1.85, rec: 0.95, weight: 3, cry: 'hiss', hits: [0.09, 0.42, 0.8], aimFor: 0.17,
      // which spot it is going for: each leg comes down a little to its own side
      spot(m, n) { const d = clamp(m.aimD || 100, 84, 120), s = [20, -20, 0][n], p = m.ahead(d); return Shape.circle(p.x - Math.sin(m.lungeAng) * s, p.y + Math.cos(m.lungeAng) * s, [44, 44, 70][n]); },
      start(m) { m.n = 0; m.m.at = null; },
      shape(m) { return this.spot(m, 0); },
      mark(m, k) { const n = m.n, h = this.hits; return n > 2 ? null : n === 0 ? [this.spot(m, 0), 1] : k < h[n - 1] + 0.06 ? null : [this.spot(m, n), (k - h[n - 1] - 0.06) / (h[n] - h[n - 1] - 0.06)]; },
      go(m) { m.n = 0; },
      run(m, k, dt, tg) {
        const n = m.n, h = this.hits;
        if (n > 2) return;
        if (n && k > h[n - 1] + 0.06 && k < h[n - 1] + 0.06 + this.aimFor) {
          if (tg) { m.lungeAng = turnToward(m.lungeAng, angTo(m, tg), 4 * dt); m.aimD = dist(m, tg); }
          if (!tg || dist(m, tg) - tg.r > 78) m.go(230, dt);
        }
        if (k < h[n]) return;
        const s = this.spot(m, n), al = m.team === 'ally', big = n === 2;
        m.hits.clear(); m.n++;
        m.strike(s, big ? 1.1 : 0.6, { kb: big ? 320 : 120, stagger: big ? 3 : 1.5 });
        Sfx.play('spear', big ? 1.6 : 1.1 - n * 0.15); Cam.shake(big ? 7 : 3, 0.18);
        for (const q of big ? [-20, 20] : [0]) {
          const x = s.x - Math.sin(m.lungeAng) * q, y = s.y + Math.cos(m.lungeAng) * q;
          FX.crack(x, y, big ? 46 : 38, 1.1); FX.dust(x, y, 5, null, { speed: 150, size: 7 });
          FX.bitBurst(x, y, 3, 8, { speed: 210, up: 280, cols: al ? m.gore : ['#d8c8b0', '#8a7a6c', '#4a4048'] });
        }
        if (big) FX.ring(s.x, s.y, 12, 84, m.hue[0], 0.3, 5);
      },
      pose(m, st, t, x) {
        const n = x.now, d = clamp(m.aimD || 100, 84, 120) * ART_S, q = x.lock ? Math.sin(n * 60) : 0;
        // up: where a cocked leg is held, folded high beside its head; hit: where it goes in
        const up = s => [25, s * 17, 40 + q], hit = (s, fwd, side) => [d - fwd, s * side, -15], rest = s => [26, s * 21, -13];
        if (st === 'windup') return x.k < 0.3 ? { tip: 0.14, fwd: -4, crouch: 2, jaw: 0.4, palp: 0.6, a: 0.6, hold: { 0: [24, 18, 12] }, k: 1.2 }
          : { tip: 0.32, roll: 0.22, yaw: -0.1, fwd: -8, crouch: 0, jaw: 0.8, palp: 1, a: 1, abd: -0.2, abs: 0.15, hold: { 0: up(1), 4: rest(-1) }, k: 1.2 };
        if (st === 'strike') {
          const h = m.move.hits, T = [h[0] - 0.05, h[0] + 0.07, h[1] - 0.05, h[1] + 0.07, h[2] - 0.05];
          return keyPose(x.k, [
            [0, { tip: 0.32, roll: 0.22, fwd: -8, crouch: 0, jaw: 1, palp: 1, a: 1, hold: { 0: up(1), 4: rest(-1) }, k: 1.4 }],
            [T[0], { tip: -0.16, roll: -0.14, yaw: 0.1, fwd: 18, crouch: 4, jaw: 0.5, palp: 0.3, a: 1, abd: 0.3, abs: -0.15, hold: { 0: hit(1, 18, 10) }, k: 4.4 }],
            [T[1], { tip: 0.28, roll: -0.22, yaw: 0.12, fwd: -2, crouch: 0, jaw: 0.8, palp: 1, a: 1, abd: -0.15, abs: -0.15, hold: { 4: up(-1), 0: rest(1) }, k: 1.6 }],
            [T[2], { tip: -0.16, roll: 0.14, yaw: -0.1, fwd: 18, crouch: 4, jaw: 0.5, palp: 0.3, a: 1, abd: 0.3, abs: 0.15, hold: { 4: hit(-1, 18, 10) }, k: 4.4 }],
            [T[3], { tip: 0.5, fwd: -6, crouch: -2, jaw: 1, palp: 1, a: 1, abd: -0.3, hold: { 0: [14, 20, 33 + Math.sin(n * 50)], 4: [14, -20, 33 - Math.sin(n * 50)] }, k: 1.5 }],
            [T[4], { tip: -0.28, fwd: 19, crouch: 7, jaw: 0.6, palp: 0.2, a: 1, abd: 0.5, hold: { 0: hit(1, 19, 9), 4: hit(-1, 19, 9) }, k: 4.8 }]]);
        }
        return keyPose(t / m.move.rec, [   // both legs are in deep: it has to lean back and pull
          [0, { tip: -0.24, fwd: 18, crouch: 7, jaw: 0.5, abd: 0.4, hold: { 0: hit(1, 18, 9), 4: hit(-1, 18, 9) }, k: 1.4 }],
          [0.35, { tip: -0.04 + Math.sin(t * 34) * 0.03, fwd: 12, crouch: 3, jaw: 0.8, abd: 0.1, hold: { 0: hit(1, 12, 9), 4: hit(-1, 12, 9) }, k: 1.4 }],
          [0.65, { tip: 0.3, fwd: -5, crouch: 0, jaw: 0.6, palp: 0.8, hold: { 0: [26, 18, 8], 4: [26, -18, 8] }, k: 2 }],
          [0.85, { crouch: 1, k: 1 }]]);
      },
    },
    // Rakes its back with its hind legs until the barbed hairs stand out, then throws itself backward
    // and leaves them hanging in the air where it was.
    bristle: {
      range: [0, 160], wind: 0.85, lock: 0.5, dur: 0.5, rec: 0.6, weight: 3, cry: 'rustle',
      shape: m => { const p = m.ahead(34); return Shape.circle(p.x, p.y, 98); },
      start() { Sfx.play('skitter'); },
      aim(m, k, dt) { if (k > 0.35 && Math.random() < dt * 26) { const a = m.rig.J.abd; FX.bit(a.x, a.y, { z: a.u + 18, vx: rand(-70, 70), vy: rand(-70, 70), vz: rand(40, 130), grav: 160, life: 0.5, cols: m.team === 'ally' ? m.gore : ['#fff4e0', '#a07c80', '#5c4050'] }); } },
      go(m) {
        const p = m.ahead(34);
        G.projectiles.push(new Haze(m, p.x, p.y, 98));
        Sfx.play('pounce', 1.6);
        FX.dust(m.x, m.y, 10, m.lungeAng, { speed: 240, size: 9 });
      },
      run(m, k, dt) { m.go(-470 * (1 - k * 0.5), dt); m.z = Math.sin(Math.PI * k) * 58; },
      end(m) { m.z = 0; m.rig.squash(0.5); Sfx.play('thud', 1.6); Cam.shake(4, 0.18); FX.dust(m.x, m.y, 9, m.lungeAng + Math.PI, { speed: 180, size: 8 }); },
      pose(m, st, t, x) {
        const r = Math.sin(x.now * 40) * 5;
        // bows down in front with its whole tail end in the air, the hind legs scraping over it
        if (st === 'windup') return x.k < 0.25 ? { crouch: 3, tip: -0.12, abd: 0.4, a: 0.6, k: 1.1 }
          : { crouch: 6, fwd: -2, tip: -0.34, abd: 0.95, abs: Math.sin(x.now * 20) * 0.12, jaw: 0.7, palp: 0.2, a: 1.6, hold: { 3: [-25 + r, 13, 25], 7: [-25 - r, -13, 25] }, k: 1.3 };
        if (st === 'strike') return x.k < 0.35 ? { legs: 'reach', tip: 0.3, fwd: -4, abd: 0.5, jaw: 1, palp: 1, a: 1.2, k: 4 } : { legs: 'drop', tip: 0.12, abd: 0.2, jaw: 0.8, a: 0.8, k: 2.6 };
        return keyPose(t / m.move.rec, [[0, { crouch: 10, abd: -0.25, jaw: 0.6, a: 0.6, k: 2 }], [0.5, { crouch: 3, tip: 0.12, abd: 0.1, jaw: 0.5, palp: 0.8, k: 1 }]]);
      },
    },
  },
  stop(m) { if (m.hidden || m.z > 200) { m.hidden = false; m.z = Math.min(m.z, 200); } },

  pose(m, st, t, x) {
    const n = x.now, lock = x.lock ? Math.sin(n * 70) * 0.03 : 0, fe = m.rig.feet, own = ownPose(m, st, t, x);
    if (own) return own;
    if (st === 'spawn') return t < 0.58 ? { legs: 'drop', tip: -0.35 + Math.sin(t * 7) * 0.08, yaw: Math.sin(t * 5) * 0.35, abd: 0.4, palp: 0.5, k: 3 }
      : keyPose(t, [[0, { crouch: 9, abd: -0.15, jaw: 0.5, a: 1, k: 3 }], [0.78, { tip: 0.4, fwd: -4, crouch: -2, jaw: 1, palp: 1, a: 1, hold: { 0: [22, 20, 20], 4: [22, -20, 20] }, k: 1.5 }]]);
    if (st === 'windup') return m.mv === 'leap'
      ? keyPose(x.k, [   // gathers itself, lower and lower, every bristle up
        [0, { crouch: -2, tip: 0.1, abd: 0.15, a: 0.4, palp: 0.6, k: 1 }],
        [0.28, { crouch: 7, abd: -0.2, a: 1, jaw: 0.5, palp: 0.2, k: 1 }],
        [0.65, { crouch: 11 + lock * 10, abd: -0.34, abs: Math.sin(n * 50) * 0.05, a: 1, jaw: 0.9, k: 1 }]])
      : keyPose(x.k, [
        [0, { tip: 0.3, fwd: -3, crouch: -1, jaw: 0.6, palp: 1, a: 0.6, hold: { 0: [24, 20, 10], 4: [24, -20, 10] }, k: 1.2 }],
        [0.4, { tip: 0.56 + lock, fwd: -8, crouch: -3, jaw: 1, palp: 1, a: 1, abd: -0.3, hold: { 0: [19, 22, 24 + lock * 30], 4: [19, -22, 24 - lock * 30] }, k: 1.2 }]]);
    if (st === 'strike') return m.mv === 'leap'
      ? (x.k < 0.3 ? { legs: 'leap', tip: 0.5, lift: 2, abd: -0.4, a: 1, jaw: 0.6, k: 4 } : x.k < 0.94 ? { legs: 'drop', tip: -0.15, abd: 0.35, a: 1, jaw: 1, palp: 1, k: 3 } : { crouch: 13, abd: -0.4, jaw: 1, a: 1, k: 5 })
      : { tip: -0.34, fwd: 12, crouch: 3, abd: 0.4, jaw: x.k < 0.3 ? 1 : 0, palp: 0.2, a: 0.8, hold: { 0: [30, 15, -14], 4: [30, -15, -14] }, k: 3.6 };
    if (st === 'recover') return m.mv === 'leap'
      ? keyPose(t / m.move.rec, [[0, { crouch: 11, abd: -0.3, jaw: 0.6, a: 0.7, k: 1.6 }], [0.4, { crouch: 5, abd: 0.15, abs: 0.12, jaw: 0.3, k: 0.8 }], [0.75, { crouch: 1, tip: shakeOff(t, 0.6, 0.25) * 0.1, k: 1.4 }]])
      : keyPose(t / m.move.rec, [[0, { crouch: 4, fwd: 8, tip: -0.25, jaw: 0.1 + Math.abs(Math.sin(t * 26)) * 0.5, abd: 0.3, k: 1.4 }], [0.5, { crouch: 1, jaw: 0.3, k: 0.9 }]]);
    if (st === 'flair') return { tip: 0.5, fwd: -6, crouch: -2, jaw: 0.8 + Math.sin(n * 22) * 0.2, palp: 1, a: 1, abd: -0.2 + Math.sin(n * 30) * 0.05, hold: { 0: [20, 23, 23 + Math.sin(n * 8) * 3], 4: [20, -23, 23 - Math.sin(n * 8) * 3] }, k: 1.4 };
    return fe.on
      ? { crouch: 1 + fe.bob * 0.4, tip: fe.bob * 0.03, abd: fe.bob * 0.05, abs: fe.sway * 0.1, palp: 0.2, k: 1.2 }
      : { crouch: Math.sin(n * 1.6) * 0.7, abd: 0.05 + Math.sin(n * 1.6 + 0.8) * 0.05, abs: Math.sin(n * 0.9) * 0.06, palp: 0.2 + Math.sin(n * 5) * 0.16, jaw: 0.12 + Math.max(0, Math.sin(n * 1.1)) * 0.2, k: 0.8 };
  },
  deadStep(m, D, was) { const at = D.kind === 'crumple' ? 0.45 : (D.landT || 9); if (D.landed && was < at && D.t >= at) { Sfx.play('thud', 2); Cam.shake(6, 0.25); FX.dust(m.x, m.y, 12, null, { speed: 200, size: 9 }); } },
});

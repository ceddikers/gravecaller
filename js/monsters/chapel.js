'use strict';
// The Drowned Chapel: Drowned Thralls and Chain Acolytes.

const KITS = {};

// Small helpers several kits share.
const flatDir = v => { const l = Math.hypot(v.x, v.y) || 1; return { x: v.x / l, y: v.y / l, u: 0 }; };
// Where a foot's toes end up: flat on the floor if it is near it.
function toeAt(an, fr, len, r) {
  const low = an.u - MO.floor < 4.5, d = low ? flatDir(fr.F) : M.norm(M.add(fr.F, fr.U, -0.5));
  const p = M.add(an, d, len);
  if (low) p.u = Math.min(an.u, MO.floor + r);
  return p;
}
// A hanging chain from a to b (or just down from a): links turn edge on one after another.
function chainLinks(a, b, sag, n, R, dark) {
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = M.mix(a, b, t);
    p.u -= Math.sin(Math.PI * t) * sag;
    if (p.u < MO.floor + 0.6) p.u = MO.floor + 0.6;
    if (M.dot(p, i % 2 ? R[R.length - 2] : R[2], 2.5) && i % 2) M.dot({ ...p, u: p.u - 1 }, dark, 2.5);
  }
}

// ---------------------------------------------------------------- what the moves share

// A move can have a pose(m, st, t, x) of its own, for windup, strike and recover. A kit's pose asks
// for it first.
const ownPose = (m, st, t, x) => (m.move && m.move.pose && (st === 'windup' || st === 'strike' || st === 'recover') ? m.move.pose(m, st, t, x) : null);
// The four tones of a slash, dark to light: violet for a shadow's.
const edgeCols = (m, foe) => (m.team === 'ally' ? ['#12083a', '#5a34d8', '#a88cff', '#f4ecff'] : foe);
// How a ground angle looks on screen, for FX.cut.
const cutAng = a => Math.atan2(Math.sin(a) * TILT, Math.cos(a));

// Something a monster has let go of. It carries on by itself, so it keeps its own list of what it has
// hit, and hits as hard as its owner would have when it let go.
class Loose {
  constructor(m, x, y, mult, o = {}) {
    const al = m.team === 'ally';
    Object.assign(this, { owner: m, team: m.team, al, x, y, z: 0, t: 0, dead: false, hits: new Set(), full: m.dmg * m.boost * (m.buffed ? 1.3 : 1), mult, boost: m.boost, hue: m.hue, cols: m.gore, light: al ? [60, 44, 130] : [60, 60, 66] }, o);
  }
  // Hits everything in a shape that it hasn't hit yet. Things are thrown along o.ang, or away from at.
  hit(shape, at, o = {}) {
    let n = 0;
    for (const t of hostilesOf(this.team)) {
      if (t.dead || this.hits.has(t) || !Shape.hits(shape, t)) continue;
      const a = o.ang === undefined ? angTo(at, t) : o.ang, src = o.ang === undefined ? { x: at.x, y: at.y, r: 1 } : { x: t.x - Math.cos(a) * 60, y: t.y - Math.sin(a) * 60, r: 1 };
      const r = landBlow(this.al, t, this.full * this.mult, src, { ang: a, kb: o.kb || 160, stagger: this.al ? (o.stagger || 1.5) * this.boost : 0, tier: this.al ? o.tier || 2 : 1 });
      if (!r) continue;
      this.hits.add(t); n++;
      if (r === 'hit' && o.on) o.on(t);
    }
    if (this.al && n) G.player.shadowHit();
    return n;
  }
  draw(ctx) { if (this.paint) this.paint(this, ctx); }
}

// Runs along the floor in a straight line. What is left of its line stays marked until it gets there.
// o: ang, len, w (how wide it hits), deep (how far back from its front), d (where it starts), speed,
// blow (see hit), fly(q, dt), stop(q), paint(q, ctx)
class Runner extends Loose {
  constructor(m, mult, o) { super(m, m.x, m.y, mult, { sx: m.x, sy: m.y, d: 0, ...o }); this.move(0); }
  move(v) { this.d = Math.min(this.len, this.d + v); this.x = this.sx + Math.cos(this.ang) * this.d; this.y = this.sy + Math.sin(this.ang) * this.d; }
  lane(a, l) { return Shape.lane(this.sx + Math.cos(this.ang) * a, this.sy + Math.sin(this.ang) * a, this.ang, l, this.w); }
  get back() { return Math.max(0, this.d - this.deep); }
  update(dt) {
    this.t += dt;
    this.move(this.speed * dt);
    if (this.fly) this.fly(this, dt);
    this.hit(this.lane(this.back, this.d - this.back), this, { ang: this.ang, ...this.blow });
    if (this.d < this.len && rayToEdge(this.x, this.y, this.ang) > 4) return;
    this.dead = true;
    if (this.stop) this.stop(this);
  }
  drawMark(ctx) { if (!this.al && !this.dead) Shape.draw(ctx, this.lane(this.back, this.len - this.back), 1); }
}

// Marks spots on the floor, and each goes off when its time comes. None do once its owner is dead.
// o: blow (see hit), pop(q, spot, i), wait(q, spot, dt), paint(q, ctx)
class Fuse extends Loose {
  constructor(m, o) { super(m, m.x, m.y, 1, { spots: [], gone: 0, ...o }); }
  // share: how much of its warning has already filled in
  add(x, y, r, dur, mult, share = 0) { this.spots.push({ x, y, r, dur, mult, share, t: 0 }); if (this.spots.length === 1) { this.x = x; this.y = y; } return this; }
  update(dt) {
    this.t += dt;
    if (this.owner.dead) { this.dead = true; return; }
    for (const s of this.spots) {
      s.t += dt;
      if (this.wait) this.wait(this, s, dt);
      if (s.t < s.dur) continue;
      this.mult = s.mult; this.hits.clear();
      this.hit(Shape.circle(s.x, s.y, s.r), s, this.blow);
      this.pop(this, s, this.gone++);
    }
    this.spots = this.spots.filter(s => s.t < s.dur);
    if (this.spots.length) { this.x = this.spots[0].x; this.y = this.spots[0].y; } else this.dead = true;
  }
  drawMark(ctx) { if (!this.al) for (const s of this.spots) Shape.draw(ctx, Shape.circle(s.x, s.y, s.r), s.share + (1 - s.share) * Math.min(1, s.t / s.dur)); }
}

// A round lump in whole art pixels, lit from the upper left. layers: [radius in art pixels, colour],
// biggest first
function paintBlob(ctx, x, y, z, layers) {
  const L = PixLayer.begin(ctx), X = Math.round(scrX(x, y) * ART_S), Y = Math.round(scrY(x, y, z) * ART_S);
  layers.forEach(([r, c], i) => L.oval(X - i * 0.5, Y - i * 0.6, r, r, PK(c)));
  L.end();
}

// A low wave with a broken crest, square on to the way it is going.
function paintWave(q, ctx) {
  const L = PixLayer.begin(ctx), c = Math.cos(q.ang), n = Math.sin(q.ang), N = Math.round(q.w * ART_S), tick = Math.floor(q.t * 16);
  const big = Math.min(1, q.t * 5) * Math.min(1, (q.len - q.d) / 40 + 0.25), C = (q.al ? ['#f4ecff', '#a88cff', '#5a34d8', '#24107a', '#0c0530'] : ['#f0fffa', '#8ee4d4', '#3a9c98', '#1c5c64', '#0c2c38']).map(PK), cols = [];
  for (let rank = 0; rank < 7; rank++) for (let i = 0; i <= N; i++) {
    const s = (i / N - 0.5) * 2, off = -s * s * 17 - (6 - rank) * 3.8, side = s * (q.w / 2 - 3), x = q.x + c * off - n * side, y = q.y + n * off + c * side;
    const h = (1 + rank * 2.1 + Math.sin(i * 0.5 + tick * 0.9) * 1.6 + hash2(i >> 1, tick) * 2.4) * Math.sqrt(1 - s * s * 0.9) * big;
    cols.push([Math.round(scrX(x, y) * ART_S), Math.round(scrY(x, y) * ART_S), Math.round(h), rank, i]);
  }
  cols.sort((a, b) => a[1] - b[1]);
  for (const [X, Y, h, rank, i] of cols) for (let j = 0; j <= h; j++) {
    const k = j / Math.max(1, h), foam = rank === 6 && h - j < 2 + (hash2(i, tick, 9) > 0.6 ? 1 : 0), fleck = rank < 6 && j === h && hash2(i >> 1, rank, tick >> 1) > 0.8;
    L.row(X - 1, Y - j, 3, foam ? C[j === h ? 0 : 1] : fleck ? C[1] : k > 0.6 ? C[2] : k > 0.15 ? C[3] : C[4]);
  }
  L.end();
}

// ---------------------------------------------------------------- Drowned Thrall

// A drowned worshipper, bloated and barnacled, dragging arms too long for it. Weed for hair; its jaw
// has come loose; cold light where its eyes were. One wrist is still chained.
KITS.thrall = {
  name: 'Drowned Thrall', gate: 'Drowned Chapel',
  box: [58, 66, 34], tilt: 0.5,
  rig: (x, y, a) => new Brute(KITS.thrall.spec, x, y, a),
  spec: {
    hip: 15.5, spine: 15, neckF: 3.5, neckU: 1.5, headF: 2.6, headU: 3.6, shW: 7.6, shU: -0.5, hipW: 3.4, stance: 4.6,
    thigh: 8.6, shin: 8.6, upper: 11.5, fore: 12.5, lieH: 6, bob: 0.9, sway: 0.16, rate: 13,
    gait: { stride: 17, ext: 0.1, duty: 0.68, lift: 2.4 },
    pose: { ...BRUTE_POSE, crouch: 1.5, lean: 0.44, head: 0.06, hR: { f: 9, s: 9.5, u: -17 }, hL: { f: 4, s: -10.5, u: -18 } },
  },
  pal: {
    skin: [['#0a181c', '#163038', '#28505a', '#467a7a', '#74a898', '#aed2b2', '#eafadc'], 'body', 5],
    gut: [['#1a2426', '#37494a', '#5c7470', '#8aa494', '#bcd0b2', '#eef6da'], 'veil', 5],
    weed: [['#060f0a', '#122616', '#26461c', '#4a6e28', '#86a044', '#c8d878'], 'veil'],
    cloth: [['#120c10', '#2a1c20', '#46302e', '#684a3c', '#8e6c50', '#b89870'], 'iron', 4],
    shell: [['#2c2a30', '#5e5a5a', '#96907e', '#ccc4a4', '#f8f2d4'], 'bone'],
    iron: [['#0a0a10', '#22242c', '#44424a', '#70625c', '#a4886c', '#dcc498'], 'iron', 2],
    maw: [['#12060c', '#2c0e18', '#541c28', '#86363c'], 'fire', 9],
  },
  light: { eye: '#c8fff0', glow: '#48e8c8' },

  paint(M, J, K, f) {
    const R = K.R, b = M.fr(J, 'b'), m = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h');
    const O = M.L(J.O), belly = M.L(J.belly), chest = M.L(J.chest), neck = M.L(J.neck), head = M.L(J.head), drag = M.D(J.drag), jaw = J.jaw;
    for (let i = 0; i < 2; i++) {
      const [hp, kn, an] = J['l' + i].map(M.L), toe = toeAt(an, b, 4.4, 1.2);
      M.mass(hp, kn, 3.9, 2.9, 'skin'); M.mass(kn, an, 2.8, 2, 'skin');
      M.mass(an, toe, 2, 1.5, 'skin');
      M.ball(M.add(kn, b.F, 0.8), 2.4, 'skin');
    }
    // sodden rags from the hips
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * TAU, w = 0.42, r = 5.6, at = (q, d) => m.at(O, Math.cos(q) * r * d, Math.sin(q) * r * d, 1.5);
      const len = 8 + (i * 37 % 5), p0 = at(a - w, 1), p1 = at(a + w, 1), e = M.add(at(a, 1.2), { x: drag.x * 3, y: drag.y * 3, u: -len });
      M.poly([p0, p1, M.add(e, M.sub(p1, p0), 0.3), M.add(e, M.sub(p0, p1), 0.2)], 'cloth', { b: [0.12, 0.12, -0.15, -0.1] });
    }
    M.ball(m.at(O, 0, 0, 1.5), 5.6, 'skin');
    M.mass(m.at(O, 1.6, 0, 3), m.at(belly, 4, 0, -1), 6.6, 7.6, 'gut', 1.3);       // the swollen belly
    M.mass(m.at(belly, -1.5, 0, 0), c.at(chest, -1.2, 0, -1), 6.6, 6.6, 'skin');
    M.mass(c.at(chest, -3.6, -2, 0), c.at(chest, -3.4, 2.5, 0.6), 4.8, 5.4, 'skin');   // the hump
    M.mass(c.at(chest, 2.2, -3, -3), c.at(chest, 2.2, 3, -3), 3.6, 3.6, 'skin');
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const [sh, el, ha] = J['a' + k].map(M.L), d = M.norm(M.sub(ha, el)), s2 = M.norm(M.cross(d, b.F));
      M.ball(sh, 3.9, 'skin'); M.mass(sh, el, 3.2, 2.3, 'skin'); M.mass(el, ha, 2.5, 1.7, 'skin');
      M.mass(M.mix(el, ha, 0.2), M.mix(el, ha, 0.5), 2.8, 2.3, 'skin');
      // a big webbed hand
      const pl = M.add(ha, d, 1.6);
      M.ball(pl, 2.3, 'skin');
      for (let q = -1; q <= 2; q++) M.mass(M.add(pl, s2, q * 1.1 - 0.5), M.add(M.add(pl, d, q === 2 ? 2.6 : 4.8), s2, q * 1.7 - 0.8), 0.95, 0.6, 'skin', 0.5);
      if (k === 'R') M.mass(M.mix(el, ha, 0.72), M.mix(el, ha, 0.9), 2.7, 2.7, 'iron');
    }
    // head: low brow, sunken cheeks, the jaw hanging off one hinge
    M.mass(c.at(chest, 0.5, 0, 1), head, 4, 3, 'skin');
    M.mass(h.at(head, -1.2, 0, 1.4), h.at(head, 0.8, 0, 1), 5.5, 5, 'skin');
    M.mass(h.at(head, 3, -2.4, 1.4), h.at(head, 3, 2.4, 1.4), 1.6, 1.6, 'skin', 1.5);
    M.mass(h.at(head, 3.1, 0, 0), h.at(head, 3.9, 0, -1.4), 1.3, 1, 'skin');
    M.mass(h.at(head, 1.2, 0, -2.4), h.at(head, 3, 0, -2.2), 2.5, 2, 'maw', 0);
    const jw = h.at(head, 1.6, 0.4, -4 - jaw * 2.6);
    M.mass(h.at(head, 0.2, 1.6, -2.4), jw, 1.5, 1.6, 'skin'); M.mass(jw, h.at(head, 3.8 - jaw, -0.2, -4.2 - jaw * 3.2), 1.7, 1.5, 'skin');
    // barnacles
    const shells = [[c, chest, -6, -4, 4, 1.8], [c, chest, -7, -1, 3, 1.4], [c, chest, -6.4, -5, 0.4, 1.5], [c, chest, 0, -9.6, 3.4, 1.7], [m, belly, -6, 4.2, 1, 1.5], [c, chest, -4, 5.6, 4.4, 1.4]];
    for (const [fr, p, x, y, z, r] of shells) M.ball(fr.at(p, x, y, z), r, 'shell', 0.6);
    M.flush();

    for (const [fr, p, x, y, z, r] of shells) M.dot(M.add(fr.at(p, x, y, z), { x: 0, y: 1, u: 0.4 }), R.shell[0], r + 1);
    // ribs showing through, stitches across the belly
    for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) M.line(c.at(chest, 5, sd * 2.2, -3.4 - i * 2), c.at(chest, 2.4, sd * 6.4, -2 - i * 2), R.skin[i % 2 ? 1 : 5], 3.4, true);
    for (let i = 0; i < 4; i++) { const p = m.at(belly, 10, -3 + i * 2, -3 + i); M.line(p, M.add(p, m.U, 2), R.gut[0], 3.6, true); }
    // eyes, teeth
    for (const sd of [-1, 1]) {
      const p = h.at(head, 4.4, sd * 2.1, -0.6);
      if (M.face(h.F) > -0.05) for (const [x, y] of [[-1, 0], [0, 0], [1, 0], [0, -1], [-1, -1], [1, -1]]) M.dot(M.add(M.add(p, h.S, x), h.U, y), R.skin[0], 2.4);
      M.eye(p, h.F, 1, 2.8, 0.5);
    }
    if (M.face(h.F) > -0.1) for (let i = -1; i <= 1; i++) { M.dot(h.at(head, 4.4, i * 1.3, -2.6), R.shell[4], 2); M.dot(h.at(head, 4 - jaw, i * 1.3, -3.6 - jaw * 3), R.shell[3], 2); }
    // weed hanging off its head, hump and arms
    const fall = (p, v, l, t, i, w = 1) => M.hair(p, { x: v.x + drag.x * 0.7 + M.wave(i) * 0.1, y: v.y + drag.y * 0.7, u: v.u + drag.u * 0.6 }, l, R.weed, t, w, 0.35, 2.6);
    for (let i = 0; i < 17; i++) {
      const a = (i / 17 - 0.5) * 3.4, r = hash2(i, 4, 2);
      fall(h.at(head, -Math.cos(a) * 4 - 0.6, Math.sin(a) * 4.6, 3.8 - Math.abs(a) * 0.4), M.add(M.add({ x: 0, y: 0, u: 0.1 }, h.F, -Math.cos(a) * 0.8), h.S, Math.sin(a) * 0.9), 6 + r * 7, 0.2 + r * 0.6, i, r > 0.5 ? 2 : 1);
    }
    for (let i = 0; i < 10; i++) { const r = hash2(i, 9, 5); fall(c.at(chest, -6 + r * 3, (i - 4.5) * 1.9, 4), M.add({ x: 0, y: 0, u: 0 }, c.F, -0.9), 6 + r * 9, 0.15 + r * 0.6, i + 20, r > 0.6 ? 2 : 1); }
    for (const k of ['R', 'L']) { const [, el, ha] = J['a' + k].map(M.L); for (let i = 0; i < 4; i++) { const r = hash2(i, k === 'R' ? 1 : 2, 8); fall(M.mix(el, ha, i * 0.24), { x: 0, y: 0.1, u: -1 }, 3 + r * 5, 0.3 + r * 0.5, i + 40); } }
    // the broken chain on its wrist
    const [, , wr] = J.aR.map(M.L);
    chainLinks(wr, { x: wr.x + drag.x * 9 - b.F.x * 3, y: wr.y + drag.y * 9 - b.F.y * 3, u: wr.u - 9 }, 1, 8, R.iron, R.iron[0]);
    // water running off it
    if (!K.shadow) for (let i = 0; i < 4; i++) { const t = (f.tick * 0.16 + i * 0.27) % 1, p = i < 2 ? M.L(J[i ? 'aL' : 'aR'][2]) : c.at(chest, 0, i === 2 ? 6 : -6, -4); M.ember({ ...p, u: Math.max(MO.floor, p.u - 3 - t * t * 14) }, '#7fd8d0', 0.75 * (1 - t)); }
  },
};

// ---------------------------------------------------------------- Chain Acolyte

// A bell-ringer who kept ringing under the water. A cracked bronze bell where the face should be, lit
// from inside through one slit; a robe with nothing under it; and a hook on a long chain.
KITS.acolyte = {
  name: 'Chain Acolyte', gate: 'Drowned Chapel',
  box: [96, 92, 70], tilt: 0.5,
  rig: (x, y, a) => new Brute(KITS.acolyte.spec, x, y, a),
  spec: {
    hip: 20, spine: 14, neckF: 1.2, neckU: 2, headF: 0.6, headU: 4.4, shW: 5.6, shU: 0, hipW: 2, stance: 3,
    thigh: 10, shin: 11, upper: 9, fore: 9.5, lieH: 5, bob: 0.5, sway: 0.1, rate: 14, level: 0.85,
    gait: { stride: 18, duty: 0.6, lift: 2 },
    pose: { ...BRUTE_POSE, lean: 0.22, head: -0.12, hR: { f: 8, s: 5, u: -6 }, hL: { f: 7, s: -4, u: -8 } },
  },
  pal: {
    robe: [['#07090f', '#111a2c', '#1d2d48', '#30486a', '#4c6c90', '#80a2b8', '#c8e0dc'], 'body', 4],
    lining: [['#16060c', '#350e18', '#5e1a24', '#903434', '#c45c48'], 'veil', 4],
    bronze: [['#1a0c08', '#40220e', '#744618', '#ac7828', '#dcb04c', '#f8e08c', '#fffbd8'], 'iron', 2],
    wrap: [['#241c1a', '#544638', '#8c785a', '#c4ae84', '#f2e4bc'], 'bone'],
    iron: [['#08090e', '#1e222a', '#3c444e', '#667280', '#9cb0b8', '#e4f4f0'], 'iron'],
    void: [['#020206', '#05060e', '#0a0c18'], 'body', 9],
  },
  light: { eye: '#dcfff4', glow: '#3cf0c0' },

  paint(M, J, K, f) {
    const R = K.R, b = M.fr(J, 'b'), m = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h');
    const flat = clamp(J.ca, 0, 1), full = 1 - flat * 0.5;   // flat: 1 the robe has fallen in on itself
    const P = j => { const p = M.L(j); p.u = MO.floor + (p.u - MO.floor) * (1 - flat * 0.62); return p; };
    const O = P(J.O), belly = P(J.belly), chest = P(J.chest), head = P(J.head), drag = M.D(J.drag);
    // the robe: rings from the waist to a torn hem, with deep folds, trailing behind as it moves
    const N = 14, rows = 5, ring = (q, i) => {
      const t = q / (rows - 1), a = i / N * TAU, fold = Math.cos(a * 7) * (0.4 + t * 1.1), r = (4.6 + t * 6.4 + fold) * full;
      const p = m.at(O, Math.cos(a) * r * 0.86, Math.sin(a) * r, 3), down = 23 * t * (1 - J.lie * 0.5);
      const w = Math.sin(a * 3 + f.tick * 0.35 + t * 2) * t * 0.8;
      const z = M.add(p, { x: drag.x * 7 * t * t + w, y: drag.y * 7 * t * t, u: -down });
      if (J.lie > 0.3) { const e = M.add(p, b.U, -down); z.x = lerp(z.x, e.x, J.lie); z.y = lerp(z.y, e.y, J.lie); z.u = lerp(z.u, e.u, J.lie); }
      if (q === rows - 1) z.u += (i % 2 ? 2.6 : 0) + hash2(i, 2, 6) * 1.6;
      z.u = Math.max(MO.floor + 0.4, z.u);
      return { p: z, b: Math.cos(a * 7) * 0.16 * (0.4 + t) + 0.05 };
    };
    const g = []; for (let q = 0; q < rows; q++) { g.push([]); for (let i = 0; i < N * 2; i++) g[q].push(ring(q, i / 2)); }
    for (let q = 0; q < rows - 1; q++) for (let i = 0; i < N * 2; i++) {
      const j = (i + 1) % (N * 2), A = g[q][i], B = g[q][j], C = g[q + 1][j], D = g[q + 1][i];
      M.poly([A.p, B.p, C.p, D.p], 'robe', { b: [A.b, B.b, C.b, D.b] });
    }
    // a dark core, so nothing shows through
    M.mass(m.at(O, 0, 0, 0), { ...O, u: Math.max(MO.floor + 4, O.u - 14) }, 4.2 * full, 5.4 * full, 'void', 0);
    M.mass(m.at(O, 0, 0, 2), m.at(belly, 0, 0, 0), 5 * full, 5 * full, 'robe');
    M.mass(m.at(belly, 0, 0, 0), c.at(chest, 0, 0, 0.5), 5.2 * full, 5.8 * full, 'robe');
    // a stole down the front, edged in bronze
    for (const sd of [-1, 1]) {
      const t0 = c.at(chest, 5, sd * 2.6, 2), t1 = m.at(belly, 6, sd * 2.4, -3), t2 = M.add(m.at(O, 7.4 * full, sd * 2.8, -6), { x: drag.x * 2, y: drag.y * 2, u: 0 }), w = c.S;
      M.poly([M.add(t0, w, -1.1), M.add(t0, w, 1.1), M.add(t1, w, 1.2), M.add(t1, w, -1.2)], 'lining', { z: 1.2, b: 0.1 });
      M.poly([M.add(t1, w, -1.2), M.add(t1, w, 1.2), M.add(t2, w, 1.5), M.add(t2, w, -1.5)], 'lining', { z: 1.6, b: [0.1, 0.1, -0.1, -0.1] });
      M.rod(M.add(t2, w, -1.5), M.add(t2, w, 1.5), 'bronze', 0.75, 2.4);
    }
    // a belt of small bells
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.2, sw = M.wave(i, 0.5) * 0.4; M.mass(m.at(O, Math.cos(a) * 5, Math.sin(a) * 5.6 + sw, 2.6), m.at(O, Math.cos(a) * 5.4, Math.sin(a) * 6 + sw, 0.8), 0.7, 1.35, 'bronze', 1.4); }
    // arms: wide sleeves over bandaged hands
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const [sh, el, ha] = J['a' + k].map(P), d = M.norm(M.sub(ha, el));
      M.mass(sh, el, 3.3, 3, 'robe'); M.mass(el, M.mix(el, ha, 0.62), 2.9, 3.9, 'robe', 0.7);
      M.ball(M.mix(el, ha, 0.68), 3.1, 'void', 0);
      const cuff = M.mix(el, ha, 0.5), tip = M.add(cuff, { x: drag.x * 4, y: drag.y * 4, u: -8.5 - M.wave(sd) * 0.6 });
      M.poly([M.add(M.mix(el, ha, 0.15), { x: 0, y: 0, u: -2 }), M.add(M.mix(el, ha, 0.72), { x: 0, y: 0, u: -2.6 }), tip], 'robe', { b: [0, 0.1, -0.15] });
      M.mass(M.mix(el, ha, 0.6), ha, 1.6, 1.5, 'wrap'); M.ball(M.add(ha, d, 0.8), 1.9, 'wrap');
      for (let q = -1; q <= 1; q++) M.mass(M.add(M.add(ha, d, 1.4), b.U, q), M.add(M.add(ha, d, 3.6), b.U, q * 1.2 - 0.8), 0.75, 0.5, 'wrap', 0.5);
    }
    // a heavy cowl over the shoulders, and a hood standing up behind the bell
    M.mass(c.at(chest, 0.2, -4, 1.4), c.at(chest, 0.2, 4, 1.4), 4, 4, 'robe');
    M.mass(c.at(chest, -2, 0, 2), h.at(head, -2.8, 0, -1), 4.8, 4.8, 'robe');
    M.mass(h.at(head, -2.6, 0, -0.5), h.at(head, -3.6, 0, 3.6), 5, 3.6, 'robe');
    M.horn(h.at(head, -4, 0, 4.5), M.norm(M.add(h.U, h.F, -0.6)), M.add({ x: 0, y: 0, u: -0.6 }, h.F, -0.6), 9, 2.8, 'robe', 4, 0.8);
    for (const sd of [-1, 1]) M.mass(h.at(head, -0.6, sd * 3.6, 3.4), h.at(head, 0.4, sd * 4.2, -3), 1.7, 1.9, 'robe');
    M.ball(h.at(head, -0.6, 0, 0), 4, 'void', 0);
    // the bell: crown, shoulder, waist and a flared lip
    const bell = (u0, u1, r0, r1) => M.mass(h.at(head, 1.2, 0, u0), h.at(head, 1.2, 0, u1), r0, r1, 'bronze', 1.5);
    bell(3.6, 1.5, 2.2, 3.3); bell(1.5, -2, 3.3, 3.6); bell(-2, -3.6, 3.6, 4.4);
    M.mass(h.at(head, 1.2, 0, 5.4), h.at(head, 1.2, 0, 6.2), 1, 1, 'bronze');
    M.flush();

    // the lip, a worn band, the crack, and the light inside
    for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; M.dot(h.at(head, 1.2 + Math.cos(a) * 4.5, Math.sin(a) * 4.5, -4.8), R.bronze[i % 3 ? 5 : 6], 1.2); M.dot(h.at(head, 1.2 + Math.cos(a) * 3.5, Math.sin(a) * 3.5, 1.2), R.bronze[1], 0.9); }
    if (M.face(h.F) > -0.15) {
      for (let i = 0; i < 4; i++) M.eye(h.at(head, 4.9, 0.2, 0.6 - i), h.F, 1, 1.8, 0.4);
      M.dot(h.at(head, 4.6, -1, 1.2), R.bronze[0], 2); M.dot(h.at(head, 4.6, 1.3, -2.2), R.bronze[0], 2); M.dot(h.at(head, 4.4, 2, -3), R.bronze[0], 2);
      M.line(h.at(head, 4.2, -1.6, 3), h.at(head, 4.6, -2.2, -0.4), R.bronze[0], 1.8, true);
    }
    if (!flat) M.glow(h.at(head, 1.2, 0, -5.5), 5, 0.16 + M.wave(0, 0.4) * 0.04, K.C.glow);
    // chain: wound round the left arm, across to the right hand, then out to the hook
    const [, eL, hL] = J.aL.map(P), [, , hR] = J.aR.map(P), hook = f.m.hook;
    for (let i = 0; i < 3; i++) { const p = M.mix(eL, hL, 0.62 + i * 0.14), s = M.norm(M.cross(M.sub(hL, eL), b.F)); M.line(M.add(p, s, -2), M.add(p, s, 2), R.iron[i % 2 ? 5 : 4], 3); }
    chainLinks(hL, hR, 5, 13, R.iron, R.iron[0]);
    const drop = { x: hR.x + drag.x * 5 + M.wave(3, 0.35) * 0.8, y: hR.y + drag.y * 5, u: hR.u - 9 };
    const hk = hook ? M.L(hook) : drop, far = Math.hypot(hk.x - hR.x, hk.y - hR.y, hk.u - hR.u), dir = M.norm(M.sub(hk, hR));
    f.m.paid = !!hook && far > 58;   // too long to fit in its sprite: see over
    if (!f.m.paid) {
      chainLinks(hR, hk, hook ? Math.max(0, 5 - far * 0.1) : 0, Math.max(5, Math.round(far * 0.85)), R.iron, R.iron[0]);
      KITS.acolyte.drawHook(M, hk, hook ? dir : { x: 0, y: 0, u: -1 }, R.iron, b);
    }
    if (!K.shadow && !flat) for (let i = 0; i < 2; i++) { const t = (f.tick * 0.13 + i * 0.5) % 1, p = h.at(head, 1 + i * 2, 2 - i * 4, -5); M.ember({ ...p, u: p.u - t * t * 18 }, '#7fe8d0', 0.8 * (1 - t)); }
  },

  // the hook: a shank, a barb, and a wide bright curve back to the point
  drawHook(M, p, d, R, b) {
    let s = M.cross(d, { x: 0, y: 1, u: 0.3 });
    if (Math.hypot(s.x, s.y, s.u) < 0.2) s = b.S;
    s = M.norm(s);
    const at = (x, y) => M.add(M.add(p, d, x), s, y);
    M.line(p, at(3, 0), R[3], 3); M.line(M.add(p, s, 1), M.add(at(3, 0), s, 1), R[1], 3);
    let last = at(3, 0);
    for (let i = 1; i <= 7; i++) {
      const a = i / 7 * 4, q = at(3 + Math.sin(a) * 3.6, 3.4 - Math.cos(a) * 3.4);
      M.line(last, q, R[5], 3); M.line(M.add(last, d, -1), M.add(q, d, -1), R[2], 2.4);
      last = q;
    }
    M.line(last, at(1.4, 4.6), R[5], 3);
  },

  // the chain and the hook when they are a long way out, drawn over the floor instead of in its sprite
  over(m, ctx, J) {
    const hk = m.m.hook;
    if (!hk || !m.m.paid || m.dead) return;
    const R = kitColors(m.kit, G.settings.style, m.team === 'ally').R.iron, L = PixLayer.begin(ctx), h = J.aR[2], o = J.root, S = ART_S;
    // it starts at the hand as its sprite has it, and ends where the hook is on the floor
    const a = { x: scrX(o.x, o.y) * S + (h.x - o.x) * S, y: scrY(o.x, o.y, o.u) * S + (h.y - o.y) * S * m.kit.tilt - (h.u - o.u) * S };
    const b = { x: scrX(hk.x, hk.y) * S, y: scrY(hk.x, hk.y, hk.u) * S }, len = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(6, Math.round(len * 0.85));
    const dx = (b.x - a.x) / (len || 1), dy = (b.y - a.y) / (len || 1), sag = Math.max(0, 12 - len * 0.05), px = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, X = Math.round(lerp(a.x, b.x, t)), Y = Math.round(lerp(a.y, b.y, t) + Math.sin(Math.PI * t) * sag);
      px.push([X, Y, i % 2 ? R[R.length - 2] : R[2]]);
      if (i % 2) px.push([X, Y + 1, R[0]]);
    }
    // the hook: a shank, then a wide curve back to its point
    const sd = dx < 0 ? -1 : 1, at = (x, y) => [Math.round(b.x + dx * x + dy * y * sd), Math.round(b.y + dy * x - dx * y * sd)];
    let last = at(0, 0);
    const line = (q, col, w) => { const k = Math.max(1, Math.abs(q[0] - last[0]), Math.abs(q[1] - last[1])); for (let i = 0; i <= k; i++) { const X = Math.round(lerp(last[0], q[0], i / k)), Y = Math.round(lerp(last[1], q[1], i / k)); px.push([X, Y, col]); if (w) px.push([X, Y + 1, R[3]]); } last = q; };
    line(at(4, 0), R[4], true);
    for (let i = 1; i <= 8; i++) { const q = i / 8 * 4; line(at(4 + Math.sin(q) * 4.4, 4.2 - Math.cos(q) * 4.2), R[5], i < 7); }
    line(at(1.4, 5.4), R[5], false);
    for (const [X, Y] of px) { L.row(X - 1, Y, 3, SIL); L.dot(X, Y - 1, SIL); L.dot(X, Y + 1, SIL); }
    for (const [X, Y, col] of px) L.dot(X, Y, col);
    L.end();
  },
};

// ---------------------------------------------------------------- how they move and fight

const hnd = (f, s, u) => ({ f, s, u });

// Slow, and it lurches: every step is a fall it just catches. It wants to get its arms round you.
Object.assign(KITS.thrall, {
  body: 'brute',
  def: { hp: 190, grit: 1, r: 22, s: 1.35, speed: 118, dmg: 13, xp: 25, soul: 0.06 },
  roam: { near: 46, far: 96, circle: 0.25, back: 0 }, turn: 3.6, turnAim: 7, spawnT: 0.95, fallT: 1.05, flairT: 1.5,
  gore: ['#e4fff0', '#4a9c90', '#163c44'],
  voice: { tell: 'groan', attack: 'gurgle', yelp: 'gurgle', die: 'groan', slam: 'thud' },
  gaitSpeed: m => (m.rig.feet.on ? 0.45 + 1.1 * Math.max(0, Math.sin(m.rig.feet.phase * TAU * 2)) : 1),
  step: (m, ft, sp) => { if (m.team === 'foe' && Math.random() < 0.6) FX.bitBurst(ft.x, ft.y, 2, 3, { speed: 70, up: 90, life: 0.4, cols: ['#d8fff4', '#5ab8b0', '#1c4a54'] }); },

  moves: {
    // throws itself at you with both arms, and drags you in
    grab: {
      range: [0, 135], wind: 0.72, lock: 0.66, dur: 0.36, rec: 0.75, weight: 3,
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, 150, 64),
      run(m, k, dt) {
        m.go(560 * (1 - k) * (1 - k), dt);
        if (k < 0.75) m.strike(Shape.lane(m.sx, m.sy, m.lungeAng, 150 * Math.min(1, 0.45 + k), 64), 1, { on: t => { m.pull(t, 62); Sfx.play('splash', 1); } });
      },
    },
    // both fists, straight down
    slam: {
      range: [0, 100], wind: 0.95, lock: 0.7, dur: 0.26, rec: 0.95, weight: 2,
      shape: m => { const p = m.ahead(54); return Shape.circle(p.x, p.y, 66); },
      run(m, k) {
        if (k < 0.42 || m.did) return;
        m.did = true;
        const p = m.ahead(54);
        m.strike(Shape.circle(p.x, p.y, 66), 1.4, { kb: 260 });
        Sfx.play('thud', 1.6); Sfx.play('splash', 1.3); FX.crack(p.x, p.y, 60); Cam.shake(5, 0.2);
        FX.dust(p.x, p.y, 8, null, { speed: 190, size: 8 });
        FX.bitBurst(p.x, p.y, 4, 22, { speed: 260, up: 320, life: 0.6, cols: m.team === 'ally' ? m.gore : ['#e8fff8', '#6cc8c0', '#1c4a54'] });
      },
    },
    // rocks back on its heels, belly out, and lets itself fall on you, full length; then it has to get up
    topple: {
      range: [0, 112], wind: 0.85, lock: 0.7, dur: 0.36, rec: 1.5, weight: 2, cry: 'groan',
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, 132, 96),
      mark(m, k) { return k < 0.6 ? [this.shape(m), 1] : null; },
      run(m, k) {
        if (k < 0.6 || m.did) return;
        m.did = true;
        const al = m.team === 'ally';
        m.strike(Shape.lane(m.x, m.y, m.lungeAng, 132, 96), 1.5, { kb: 220, stagger: 3, ang: m.lungeAng });
        Sfx.play('thud', 2); Sfx.play('splash', 1.6); Cam.shake(7, 0.25); m.rig.squash(0.7);
        for (const d of [26, 66, 106]) for (const s of [-1, 1]) {
          const q = m.ahead(d), x = q.x - Math.sin(m.lungeAng) * s * 40, y = q.y + Math.cos(m.lungeAng) * s * 40;
          FX.dust(x, y, 2, m.lungeAng + s * Math.PI / 2, { speed: 200, size: 8 });
          FX.bitBurst(x, y, 3, 7, { ang: m.lungeAng + s * Math.PI / 2, spread: 0.8, speed: 260, up: 260, life: 0.6, cols: al ? m.gore : ['#e8fff8', '#6cc8c0', '#1c4a54'] });
        }
      },
      pose(m, st, t, x) {
        const teeter = Math.sin(x.now * 17), L = m.rig.sp.thigh + m.rig.sp.shin;
        if (st === 'windup') return keyPose(x.k, [
          [0, { crouch: 5, fwd: -1, lean: 0.75, head: -0.2, jaw: 0.3, hR: hnd(2, 11, -18), hL: hnd(2, -11, -18), k: 1.1 }],
          [0.22, { crouch: -1, fwd: 3, lean: -0.42, head: 0.5, jaw: 0.8, hR: hnd(-9, 13, -14), hL: hnd(-9, -13, -14), k: 0.8 }],
          [0.6, { crouch: -2, fwd: 4, lean: -0.6 + teeter * 0.03, side: teeter * 0.09, head: 0.6, jaw: 1, hR: hnd(-12, 15, -10 + teeter * 2), hL: hnd(-12, -15, -10 - teeter * 2), k: 1.1 }]]);
        if (st === 'strike') return keyPose(x.k, [
          [0, { tip: -0.55, fwd: 8, crouch: -1, lean: -0.15, head: 0.4, jaw: 1, hR: hnd(6, 13, 12), hL: hnd(6, -13, 12), gnd: [[0, 5], [0, -5]], k: 1.6 }],
          [0.36, { tip: -1.5, lie: 1, fwd: 15, lean: 0.02, head: 0.35, jaw: 0.9, legs: [[0, 5, -L * 0.85], [1, -5, -L * 0.85]], hR: hnd(2, 13, 18), hL: hnd(2, -13, 18), k: 3.2 }]]);
        const q = t / m.move.rec;
        return keyPose(q, [
          [0, { tip: -1.5, lie: 1, fwd: 15, lean: 0.02, head: 0.1, jaw: 0.4, legs: [[0, 5, -L * 0.85], [1, -5, -L * 0.85]], hR: hnd(1, 14, 16), hL: hnd(1, -14, 16), k: 1.2 }],
          // gets its hands under it, heaves, slips, and heaves again
          [0.4, { tip: -1.15, lie: 0.75, fwd: 13, lean: -0.1, head: 0.5, jaw: 0.6, legs: [[1, 5, -L * 0.8], [2, -5, -L * 0.8]], hR: hnd(11, 10, 1), hL: hnd(11, -10, 1), k: 0.9 }],
          [0.52, { tip: -1.4, lie: 0.95, fwd: 14, lean: 0, head: 0, jaw: 0.8, legs: [[1, 5, -L * 0.8], [2, -5, -L * 0.8]], hR: hnd(8, 13, 6), hL: hnd(10, -12, 4), k: 1.4 }],
          [0.64, { tip: 0, lie: 0.1, fwd: 8, lean: 1.1, crouch: 8, head: -0.1, jaw: 0.5, hR: hnd(14, 8, -13), hL: hnd(14, -8, -13), gnd: [[2, 6], [-4, -5]], k: 0.7 }],
          [0.84, { lean: 0.6, crouch: 3, side: 0.1, head: -0.1, jaw: 0.4, k: 0.8 }]]);
      },
    },
    // scoops the water up from beside it with both arms and throws it at you as a wave
    heave: {
      range: [55, 165], wind: 1, lock: 0.72, dur: 0.42, rec: 0.9, weight: 1.2, cry: 'wave',
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, 320, 112),
      mark(m, k) { return k < 0.3 ? [this.shape(m), 1] : null; },
      aim(m, k, dt) { if (k > 0.35 && Math.random() < dt * 40) { const h = m.rig.J[Math.random() < 0.5 ? 'aR' : 'aL'][2]; FX.bit(h.x, h.y, { z: 4, vx: rand(-60, 60), vy: rand(-60, 60), vz: rand(40, 150), life: 0.4, cols: m.team === 'ally' ? m.gore : ['#e8fff8', '#6cc8c0', '#1c4a54'] }); } },
      run(m, k) {
        if (k < 0.3 || m.did) return;
        m.did = true;
        const p = m.ahead(40), al = m.team === 'ally';
        Sfx.play('splash', 1.4);
        FX.bitBurst(p.x, p.y, 10, 16, { ang: m.lungeAng, spread: 1.2, speed: 240, up: 340, life: 0.6, cols: al ? m.gore : ['#e8fff8', '#6cc8c0', '#1c4a54'] });
        G.projectiles.push(new Runner(m, 1, {
          ang: m.lungeAng, len: 320, w: 112, deep: 40, d: 36, speed: 350, paint: paintWave, blow: { kb: 260, stagger: 2, on: t => m.shove(t, angTo(m, t), 200) },
          fly(q, dt) { if (Math.random() < dt * 45) { const s = rand(-0.5, 0.5) * q.w; FX.bit(q.x - Math.sin(q.ang) * s, q.y + Math.cos(q.ang) * s, { z: 14, vx: Math.cos(q.ang) * rand(120, 300), vy: Math.sin(q.ang) * rand(120, 300), vz: rand(20, 130), life: 0.4, cols: al ? q.cols : ['#f0fffa', '#8ee4d4', '#1c5c64'] }); } },
          stop(q) { for (const s of [-36, 0, 36]) FX.bitBurst(q.x - Math.sin(q.ang) * s, q.y + Math.cos(q.ang) * s, 4, 7, { ang: q.ang, spread: 0.9, speed: 160, up: 140, cols: al ? q.cols : ['#f0fffa', '#8ee4d4', '#1c5c64'] }); Sfx.play('splash', 0.8); },
        }));
      },
      pose(m, st, t, x) {
        const lock = x.lock ? Math.sin(x.now * 60) * 0.02 : 0;
        if (st === 'windup') return keyPose(x.k, [
          [0, { crouch: 4, lean: 0.6, twist: 0.4, side: 0.15, head: 0, jaw: 0.3, hR: hnd(8, 14, -17), hL: hnd(14, 3, -15), k: 0.9 }],
          [0.35, { crouch: 8, fwd: -3, lean: 0.62 + lock, twist: 1.15 + lock, side: 0.34, head: 0.15, turn: -0.5, jaw: 0.6, hR: hnd(7, 16, -16), hL: hnd(15, 7, -14), gnd: [[-8, 7], [8, -6]], k: 0.8 }]]);
        if (st === 'strike') return keyPose(x.k, [
          [0, { crouch: 6, fwd: 1, lean: 0.8, twist: 0.1, head: 0.2, jaw: 0.9, hR: hnd(14, 8, -14), hL: hnd(15, -2, -12), gnd: [[-8, 7], [8, -6]], k: 3 }],
          [0.3, { crouch: -1, fwd: 6, lean: -0.1, twist: -0.75, side: -0.12, head: 0.3, turn: 0.35, jaw: 1, hR: hnd(15, -3, 14), hL: hnd(8, -14, 15), gnd: [[-7, 6], [9, -6]], k: 3.2 }]]);
        return keyPose(t / m.move.rec, [
          [0, { crouch: 0, fwd: 5, lean: 0, twist: -0.7, side: -0.14, head: 0.25, turn: 0.3, jaw: 0.8, hR: hnd(14, -5, 10), hL: hnd(5, -15, 10), gnd: [[-7, 6], [9, -6]], k: 1 }],
          [0.35, { crouch: 6, lean: 0.95, twist: -0.2, side: 0.1, head: -0.3, jaw: 0.5, hR: hnd(8, 8, -18), hL: hnd(6, -8, -18), k: 0.8 }]]);
      },
    },
  },
  onFlair: m => m.cry('yelp'),
  tick(m, dt) {
    if (m.state === 'chase' && m.flairT > 0 && m.flairT < 0.95 && m.flairT > 0.45 && Math.random() < dt * 60) { const p = m.ahead(26, m.ang); FX.bit(p.x, p.y, { z: 34, vx: Math.cos(m.ang) * rand(20, 90), vy: Math.sin(m.ang) * rand(20, 90), vz: rand(-40, 40), life: 0.5, cols: ['#d8fff4', '#5ab8b0', '#1c4a54'] }); }
  },

  pose(m, st, t, x) {
    const fe = m.rig.feet, { leg, over } = fe.beat(), br = Math.sin(x.now * 1.7), lock = x.lock ? Math.sin(x.now * 70) * 0.03 : 0, own = ownPose(m, st, t, x);
    if (own) return own;
    if (st === 'spawn') return keyPose(t, [
      [0, { crouch: 13.4, lean: 1.25, head: -0.6, jaw: 0.1, hR: hnd(8, 8, -10), hL: hnd(8, -8, -10), k: 3 }],
      [0.14, { crouch: 12, lean: 1.2, head: 0.4, jaw: 0.6, side: 0.12, hR: hnd(16, 9, -8), hL: hnd(5, -9, -12), k: 0.9 }],
      [0.46, { crouch: 6, lean: 0.95, head: -0.1, jaw: 0.4, side: -0.14, hR: hnd(12, 9, -15), hL: hnd(10, -9, -15), k: 0.8 }],
      [0.72, { crouch: 1, lean: 0.4, head: 0.35, jaw: 0.9, k: 0.8 }]]);
    if (st === 'windup') return m.mv === 'grab'
      ? keyPose(x.k, [
        [0, { crouch: 4, fwd: -2, lean: 0.1, head: 0.25, jaw: 0.7, side: 0.1, twist: 0.1, hR: hnd(8, 16, -2), hL: hnd(8, -16, -4), k: 0.8 }],
        [0.45, { crouch: 5.5, fwd: -4, lean: -0.06 + lock, head: 0.4, jaw: 1, side: lock, hR: hnd(6, 15, 14), hL: hnd(2, -16, 11), k: 0.9 }]])
      : keyPose(x.k, [
        [0, { crouch: 4, lean: 0.75, head: 0, jaw: 0.4, hR: hnd(10, 4, -16), hL: hnd(10, -4, -16), k: 1 }],
        [0.28, { crouch: 0, fwd: -2, lean: -0.22 + lock, head: 0.35, jaw: 0.9, hR: hnd(3, 4, 21), hL: hnd(3, -4, 21), k: 0.85 }],
        [0.8, { crouch: -1, fwd: -3, lean: -0.36 + lock, head: 0.5, jaw: 1, hR: hnd(-2, 4, 23), hL: hnd(-2, -4, 23), k: 1 }]]);
    if (st === 'strike') return m.mv === 'grab'
      ? keyPose(x.k, [
        [0, { crouch: 3, fwd: 5, lean: 1.02, head: 0.3, jaw: 1, hR: hnd(16, 15, 4), hL: hnd(16, -15, 4), gnd: [[10, 5], [-9, -5]], k: 3.4 }],
        [0.4, { crouch: 4, fwd: 7, lean: 1.05, head: 0.2, jaw: 0.9, hR: hnd(20, 1, 1), hL: hnd(19, -2, 4), gnd: [[10, 5], [-9, -5]], k: 3 }]])
      : keyPose(x.k, [
        [0, { crouch: 3, fwd: 2, lean: 0.6, head: 0.1, jaw: 1, hR: hnd(20, 4, 8), hL: hnd(20, -4, 8), k: 3.6 }],
        [0.28, { crouch: 7, fwd: 4, lean: 1.12, head: 0.2, jaw: 0.9, hR: hnd(23, 4, 3), hL: hnd(23, -4, 3), k: 4 }]]);
    if (st === 'recover') {
      const D = m.move.rec;
      return m.mv === 'grab'
        ? keyPose(t / D, [
          [0, { crouch: 6, fwd: 5, lean: 1.1, side: 0.12, head: -0.1, jaw: 0.6, hR: hnd(13, -3, -4), hL: hnd(11, 3, -2), gnd: [[9, 5], [-7, -5]], k: 1.2 }],
          [0.45, { crouch: 4, lean: 0.8, side: -0.14, head: -0.3, jaw: 0.5, hR: hnd(8, 8, -19), hL: hnd(7, -8, -19), k: 0.8 }]])
        : keyPose(t / D, [
          [0, { crouch: 8, fwd: 4, lean: 1.16 - Math.sin(Math.min(1, t * 9) * Math.PI) * 0.08, head: 0.1, jaw: 0.7, hR: hnd(23, 4, 2), hL: hnd(23, -4, 2), k: 1.4 }],
          [0.5, { crouch: 4, lean: 0.95, side: 0.14, twist: 0.2, head: -0.3, jaw: 0.4, hR: hnd(8, 9, -18), hL: hnd(14, -5, -16), k: 0.75 }]]);
    }
    if (st === 'flair') return keyPose(t, [   // something comes up
      [0, { crouch: 2, lean: 0.1, head: 0.45, jaw: 0.2, hR: hnd(8, 4, -8), hL: hnd(8, -4, -9), k: 0.9 }],
      [0.5, { crouch: 5, lean: 1 + Math.sin(x.now * 30) * 0.05, head: -0.1, jaw: 1, hR: hnd(9, 6, -14), hL: hnd(9, -6, -14), k: 2 }],
      [1.1, { crouch: 2, lean: 0.6, turn: Math.sin(x.now * 26) * 0.3, jaw: 0.5, k: 1.2 }]]);
    // the walk: the whole body swings over the leg it is falling onto, the arms dragging after
    return fe.on
      ? { lean: 0.5 + fe.bob * 0.09, twist: leg * 0.2, side: over * 0.1, head: 0.02 - fe.bob * 0.06, turn: -leg * 0.1, jaw: 0.3 + fe.bob * 0.15, crouch: 1.5 + Math.max(0, fe.bob) * 1.4, hR: hnd(8 - leg * 6, 9.5, -17), hL: hnd(6 + leg * 6, -10.5, -18), k: 1.1 }
      : { lean: 0.44 + br * 0.035, side: Math.sin(x.now * 0.9) * 0.05, twist: Math.sin(x.now * 0.7) * 0.06, turn: Math.sin(x.now * 0.8) * 0.16, jaw: 0.22 + br * 0.1, hR: hnd(9, 9.5 + br * 0.4, -17 + br * 0.5), hL: hnd(4, -10.5 - br * 0.4, -18 + br * 0.5), k: 0.7 };
  },

  onDie(m) { if (m.team === 'foe') FX.bitBurst(m.x, m.y, 26, 30, { speed: 240, up: 260, life: 0.8, cols: ['#e8fff8', '#6cc8c0', '#1c4a54'] }); },
  // everything it was holding in comes out as it hits the floor
  deadStep(m, D, was) {
    const at = D.kind === 'crumple' ? 0.95 : (D.landT || 0);
    if (!D.landed || !(was <= at && D.t > at)) return;
    Sfx.play('thud', 1.3); Sfx.play('splash', 1.4);
    const al = m.team === 'ally';
    FX.ring(m.x, m.y, 10, 110, al ? '#6a4cff' : '#58d8c8', 0.6, 6); FX.dust(m.x, m.y, 6, null, { speed: 150, size: 8 });
    FX.bitBurst(m.x, m.y, 5, 26, { speed: 260, up: 180, life: 0.8, cols: al ? m.gore : ['#e8fff8', '#6cc8c0', '#1c4a54'] });
  },
});

// Keeps its distance, whirls the hook over its head, and reels you in. Get close and it spins the
// chain round itself to clear some room.
Object.assign(KITS.acolyte, {
  body: 'brute',
  def: { hp: 115, r: 19, s: 1.3, speed: 125, dmg: 12, xp: 28, soul: 0.16 },
  roam: { near: 230, far: 340, circle: 0.4, back: 0.9, face: true }, turn: 5, turnAim: 9, spawnT: 0.95, fallT: 0.7, flairT: 1.7,
  gore: ['#dcfff4', '#38b0a0', '#182c44'],
  voice: { tell: 'chain', attack: 'chain', yelp: 'clang', die: 'toll' },
  step() {},

  moves: {
    hook: {
      range: [100, 430], wind: 1.05, lock: 0.74, dur: 0.62, rec: 0.75, weight: 4, len: 440,
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, 440, 46),
      start(m) { m.whirl = 0; m.caught = null; },
      // round and round over its head, wider and faster
      aim(m, k, dt) {
        m.whirl += dt * (9 + k * 12);
        const h = m.rig.J.aR[2], r = 20 + k * 34;
        m.m.hook = { x: h.x + Math.cos(m.whirl) * r, y: h.y + Math.sin(m.whirl) * r, u: h.u + 12 };
        if (Math.floor(m.whirl / TAU) !== Math.floor((m.whirl - dt * 18) / TAU)) Sfx.play('chain');
      },
      go(m) { m.reach = 0; m.caught = null; },
      run(m, k, dt) {
        const out = k < 0.42, was = m.reach;
        m.reach = out ? 440 * easeOut(k / 0.42) : m.caught ? Math.min(m.reach, Math.max(70, dist(m, m.caught))) : 440 * (1 - smooth((k - 0.42) / 0.58));
        const p = m.ahead(Math.max(34, m.reach)), h = m.rig.J.aR[2], low = out ? 22 + 26 * (1 - k / 0.42) : 12 + 20 * k;
        m.m.hook = { x: p.x, y: p.y, u: lerp(h.u, low, Math.min(1, m.reach / 90)) };
        if (out && !m.caught) m.strike(Shape.lane(m.x, m.y, m.lungeAng, m.reach, 46), 1, { kb: 60, on: t => { if (t === G.player && t.coatSlip && t.coatSlip()) return; m.caught = m.caught || t; Sfx.play('clang', 1.2); FX.cut(t.x, t.y, 30, rand(TAU), 90, 3, { c: m.hue[0], dark: m.hue[2], life: 0.2 }); } });
        if (!out && m.caught && !m.caught.dead) {
          // hauled in, hand over hand
          const t = m.caught, d = dist(m, t), v = clamp((d - 85) * 7, 0, 950), a = angTo(t, m);
          if (!t.isBoss && !(t.def && (t.def.rooted || t.def.heavy))) { t.kx = Math.cos(a) * v; t.ky = Math.sin(a) * v; if (v > 200 && Math.random() < dt * 40) FX.dust(t.x, t.y, 1, a + Math.PI, { speed: 90, size: 6 }); }
          m.m.hook = { x: t.x, y: t.y, u: 26 };
        } else if (!out && was > 300 && Math.random() < dt * 30) FX.dust(p.x, p.y, 1, m.lungeAng + Math.PI, { speed: 60, size: 4 });
      },
      end(m) { m.m.hook = null; m.caught = null; },
    },
    ward: {
      range: [0, 130], wind: 0.6, lock: 0.2, dur: 0.42, rec: 0.6, weight: 3,
      shape: m => Shape.circle(m.x, m.y, 128),
      aim(m, k) { const h = m.rig.J.aR[2], a = m.ang + 2.2 + k * 0.8; m.m.hook = { x: h.x + Math.cos(a) * 30, y: h.y + Math.sin(a) * 30, u: Math.max(8, h.u - 24) }; },
      run(m, k) {
        // low and wide, all the way round
        const a = m.ang + 2.6 - k * (TAU + 0.6), r = 118 * Math.min(1, k * 4);
        m.m.hook = { x: m.x + Math.cos(a) * r, y: m.y + Math.sin(a) * r, u: 18 };
        if (k > 0.12) m.strike(Shape.circle(m.x, m.y, 128), 0.8, { kb: 320, stagger: 1 });
        if (Math.random() < 0.3) FX.dust(m.x + Math.cos(a) * r, m.y + Math.sin(a) * r, 1, a - Math.PI / 2, { speed: 110, size: 5 });
      },
      end(m) { m.m.hook = null; m.rig.c.yaw += TAU; },
    },
    // Throws its arms wide and nods its head: the bell tolls three times, and each time the floor under
    // you lights up. A moment later the same three notes come back up out of it. Keep moving.
    knell: {
      range: [130, 520], wind: 0.75, lock: 0.5, dur: 1.3, rec: 0.75, weight: 3, cry: 'toll', beats: [0.05, 0.4, 0.75],
      start(m) { m.n = 0; },
      go(m) { m.m.fuse = null; m.n = 0; },
      run(m, k, dt, tg) {
        if (m.n >= 3 || k < this.beats[m.n]) return;
        const al = m.team === 'ally', at = tg || m.aimAt, h = m.rig.J.head;
        if (m.n++) Sfx.play('toll', 1.2);
        FX.ring(m.x, m.y, 14, 110, al ? '#7a5cff' : '#3cc8a8', 0.5, 5);
        FX.bitBurst(h.x, h.y, h.u - 6, 5, { speed: 120, up: 60, cols: m.gore });
        if (!m.m.fuse || m.m.fuse.dead) G.projectiles.push((m.m.fuse = new Fuse(m, {
          light: al ? [80, 60, 200] : [40, 130, 110], blow: { kb: 220, stagger: 1.5 },
          wait(q, s, dt2) { if (Math.random() < dt2 * 14) { const a = rand(TAU), r = rand(0.2, 0.9) * s.r; FX.bit(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r, { z: 2, vz: rand(60, 170), grav: 40, life: 0.5, cols: al ? q.cols : ['#dcfff4', '#38c8a8', '#143c48'] }); } },
          pop(q, s, i) {
            const c = al ? { c: '#a88cff', dark: '#140a3c' } : { c: '#5cf0cc', dark: '#06262c' };
            Sfx.play('knell', 1 + i * 0.12); Cam.shake(3, 0.15);
            FX.ring(s.x, s.y, 8, s.r * 1.1, al ? '#8a6cff' : '#3cd8b0', 0.4, 6);
            for (const d of [-0.55, 0, 0.55]) FX.cut(s.x + d * s.r, s.y + (d ? 8 : 0), d ? 34 : 56, Math.PI / 2, d ? 90 : 150, d ? 4 : 7, { ...c, life: 0.28 });
            FX.bitBurst(s.x, s.y, 4, 14, { speed: 150, up: 360, life: 0.6, cols: al ? q.cols : ['#dcfff4', '#38c8a8', '#143c48'] });
          },
        })));
        m.m.fuse.add(at.x, at.y, 60, 0.85, 0.7);
      },
      pose(m, st, t, x) {
        const sh = x.lock ? Math.sin(x.now * 60) * 0.02 : 0;
        // a priest with his arms up; each nod folds the whole of it forward from the waist
        if (st === 'windup') return keyPose(x.k, [
          [0, { crouch: 3, lean: 0.4, head: -0.3, hR: hnd(10, 3, -5), hL: hnd(10, -3, -5), k: 1 }],
          [0.28, { crouch: -1.5, fwd: -1, lean: -0.16 + sh, head: 0.25, hR: hnd(5, 13, 14), hL: hnd(5, -13, 14), k: 0.9 }],
          [0.7, { crouch: -2, fwd: -2, lean: -0.26 + sh, head: 0.4, hR: hnd(4, 11, 18), hL: hnd(4, -11, 18), k: 1 }]]);
        if (st === 'strike') {
          const bt = m.move.beats, i = x.k < bt[0] ? -1 : x.k < bt[1] ? 0 : x.k < bt[2] ? 1 : 2, q = i < 0 ? 1 : (x.k - bt[i]) * m.move.dur;
          return q < 0.17 ? { crouch: 4, fwd: 3, lean: 0.62, head: -0.2, hR: hnd(1, 17, 1), hL: hnd(1, -17, 1), gnd: [[-4, 5], [4, -5]], k: 3 }
            : { crouch: -1, fwd: -1, lean: -0.14, side: (i % 2 ? -1 : 1) * 0.08, head: 0.3, hR: hnd(4, 12, 16), hL: hnd(4, -12, 16), gnd: [[-4, 5], [4, -5]], k: 1.3 };
        }
        return keyPose(t / m.move.rec, [[0, { crouch: 5, fwd: 2, lean: 0.6, head: -0.5, hR: hnd(6, 10, -6), hL: hnd(6, -10, -6), k: 1.2 }], [0.5, { crouch: 1, lean: 0.3, k: 0.9 }]]);
      },
    },
    // pays the chain out along the floor beside it, then swings the hook all the way across
    reap: {
      range: [60, 330], wind: 0.95, lock: 0.6, dur: 0.62, rec: 0.9, weight: 3, cry: 'reap', far: 350, span: 1.5,
      shape(m) { return Shape.cone(m.x, m.y, m.lungeAng, this.span, this.far); },
      // a: how far round it has come; b: where it stops (both from where it starts)
      part(m, a, b) { return Shape.cone(m.x, m.y, m.lungeAng + this.span / 2 - (a + b) / 2, Math.max(0.02, b - a), this.far); },
      mark(m, k) { const a = this.span * clamp((k - 0.14) / 0.72, 0, 1) - 0.3; return a < this.span - 0.32 ? [this.part(m, Math.max(0, a), this.span), 1] : null; },
      start() { Sfx.play('chain'); },
      aim(m, k, dt) {
        const a = m.lungeAng + 1.95 - 0.2 * k, r = 46 + 130 * smooth(Math.min(1, k * 1.5));
        m.m.hook = { x: m.x + Math.cos(a) * r, y: m.y + Math.sin(a) * r, u: 3 };
        if (k < 0.7 && Math.random() < dt * 30) FX.dust(m.m.hook.x, m.m.hook.y, 1, a, { speed: 60, size: 4 });
        if (Math.random() < dt * 5) Sfx.play('chain');
      },
      run(m, k, dt) {
        const H = this.span / 2, q = clamp((k - 0.14) / 0.72, 0, 1), swept = this.span * q, a = k < 0.14 ? lerp(1.75, H, k / 0.14) : H - swept - Math.max(0, k - 0.86) * 3;
        const r = lerp(176, this.far - 12, Math.min(1, k * 5)), w = m.lungeAng + a;
        m.m.hook = { x: m.x + Math.cos(w) * r, y: m.y + Math.sin(w) * r, u: 8 };
        if (q > 0 && k < 0.9) m.strike(this.part(m, Math.max(0, swept - 0.3), swept), 1, { kb: 300, stagger: 2, ang: w - Math.PI / 2, on: t => { Sfx.play('clang', 1.2); FX.cut(t.x, t.y, 30, rand(TAU), 80, 3, { c: m.hue[0], dark: m.hue[2], life: 0.2 }); } });
        if (q > 0 && q < 1) for (const d of [0.55, 0.8, 1]) if (Math.random() < dt * 50) FX.dust(m.x + Math.cos(w) * r * d, m.y + Math.sin(w) * r * d, 1, w - Math.PI / 2, { speed: 200, size: 5 });
      },
      end(m) { m.m.hook = null; },
      pose(m, st, t, x) {
        const sh = x.lock ? Math.sin(x.now * 60) * 0.02 : 0;
        // low and wound right round to its right, both hands on the chain; then it hauls it across its body
        if (st === 'windup') return keyPose(x.k, [
          [0, { crouch: 3, lean: 0.2, twist: 0.5, head: 0, turn: -0.2, hR: hnd(2, 14, -5), hL: hnd(9, 3, -5), k: 1 }],
          [0.4, { crouch: 8, fwd: -3, lean: 0.4 + sh, twist: 1 + sh, side: 0.22, head: 0.1, turn: -0.55, hR: hnd(-3, 15, -5), hL: hnd(7, 9, -5), gnd: [[-7, 6], [7, -5]], k: 1 }]]);
        if (st === 'strike') return keyPose(x.k, [
          [0, { crouch: 6, fwd: 0, lean: 0.4, twist: 0.5, side: 0.1, head: 0, turn: -0.2, hR: hnd(9, 12, -3), hL: hnd(11, 6, -4), gnd: [[-8, 6], [8, -5]], k: 2.4 }],
          [0.3, { crouch: 4, fwd: 3, lean: 0.35, twist: -0.25, side: -0.1, head: 0, hR: hnd(16, 2, -1), hL: hnd(12, -4, -2), gnd: [[-8, 6], [8, -5]], k: 2.2 }],
          [0.65, { crouch: 5, fwd: 4, lean: 0.4, twist: -0.95, side: -0.18, head: 0, turn: 0.4, hR: hnd(9, -11, 2), hL: hnd(0, -14, 0), gnd: [[-8, 6], [8, -5]], k: 2.6 }]]);
        return keyPose(t / m.move.rec, [[0, { crouch: 6, fwd: 3, lean: 0.5, twist: -0.8, side: -0.16, head: -0.1, turn: 0.2, hR: hnd(8, -8, -4), hL: hnd(1, -12, -5), k: 1.2 }], [0.45, { crouch: 2, lean: 0.26, hR: hnd(9, 3, -5 + Math.sin(x.now * 14) * 1.5), hL: hnd(9, -3, -5 - Math.sin(x.now * 14) * 1.5), k: 1 }]]);
      },
    },
  },
  stop(m) { m.m.hook = null; m.caught = null; },
  // between attacks it tolls its own bell
  tick(m, dt) {
    if (m.state !== 'chase' || m.flairT <= 0) return;
    const t = m.flairDur - m.flairT;
    for (const b of [0.45, 1.0]) if (t - dt < b && t >= b) { Sfx.play('toll', 1.2); FX.ring(m.x, m.y, 14, 150, m.team === 'ally' ? '#7a5cff' : '#3cc8a8', 0.8, 4); }
  },

  pose(m, st, t, x) {
    const fe = m.rig.feet, { leg, over } = fe.beat(), br = Math.sin(x.now * 1.5), sh = x.lock ? Math.sin(x.now * 60) * 0.02 : 0, own = ownPose(m, st, t, x);
    if (own) return own;
    if (st === 'spawn') { const e = x.ease(0.1, 0.85); return { a: 1 - e, crouch: 17 * (1 - e), lean: 0.5 - 0.3 * e, head: -0.5 + 0.4 * e, hR: hnd(8, 5, -9 + 3 * e), hL: hnd(7, -4, -10 + 3 * e), k: t < 0.1 ? 6 : 1.4 }; }
    if (st === 'windup') {
      if (m.mv === 'hook') { const a = m.whirl || 0; return { crouch: 2.5, fwd: -1.5, lean: 0.02 + Math.sin(a) * 0.05 + sh, side: Math.cos(a) * 0.07, twist: 0.35 + Math.cos(a) * 0.1, head: -0.02, turn: 0.1, hR: hnd(2 + Math.cos(a) * 2.5, 6 + Math.sin(a) * 2.5, 16), hL: hnd(13, -4, 1), gnd: [[-6, 5], [6, -4]], k: t < 0.12 ? 1 : 1.8 }; }
      return { crouch: 5, fwd: 1, lean: 0.42, twist: 0.85 + sh * 2, side: 0.1, head: 0.05, turn: -0.3, hR: hnd(-6, 12, -6), hL: hnd(8, 3, -5), k: 1.2 };
    }
    if (st === 'strike') {
      if (m.mv === 'hook') return x.k < 0.42
        ? { crouch: 4, fwd: 5, lean: 0.62, twist: -0.6, head: 0.1, turn: 0, hR: hnd(17, 1, 1), hL: hnd(-2, -10, -5), gnd: [[-9, 5], [9, -4]], k: 3.4 }
        : { crouch: 5 + Math.sin(x.k * 34), fwd: -4, lean: -0.12 + Math.sin(x.k * 34) * 0.08, twist: 0.3 + Math.sin(x.k * 34) * 0.25, head: -0.1, hR: hnd(4 + Math.sin(x.k * 34) * 5, 5, -2), hL: hnd(9 - Math.sin(x.k * 34) * 5, -3, -1), gnd: [[-7, 5], [8, -4]], k: 2 };
      return { yaw: -TAU * Math.min(1, x.k * 1.1), crouch: 5, lean: 0.35, side: 0.16, twist: -0.35, head: 0, hR: hnd(12, 11, -4), hL: hnd(2, -12, 0), k: 3.6 };
    }
    if (st === 'recover') return m.mv === 'hook'
      ? keyPose(t / m.move.rec, [[0, { crouch: 4, fwd: -2, lean: 0.3, twist: 0.5, head: -0.2, hR: hnd(3, 9, -7), hL: hnd(8, 1, -5), k: 1.6 }], [0.4, { lean: 0.26, twist: 0.1, head: -0.16, hR: hnd(9, 3, -5 + Math.sin(x.now * 14) * 1.5), hL: hnd(9, -3, -5 - Math.sin(x.now * 14) * 1.5), k: 1 }]])
      : keyPose(t / m.move.rec, [[0, { crouch: 6, lean: 0.4, twist: -0.4, side: -0.1, hR: hnd(6, -1, -8), hL: hnd(3, -9, -6), k: 2 }], [0.35, { crouch: 2, lean: 0.25, k: 1 }]]);
    if (st === 'flair') { const r = Math.sin(t * 11) * (1 - t / 1.8); return { crouch: 1.5 - Math.abs(r) * 1.5, lean: 0.08, side: r * 0.3, head: 0.16, turn: r * 0.6, twist: r * 0.3, hR: hnd(6, 11 + r * 2, 2 - r * 3), hL: hnd(6, -11 + r * 2, 2 + r * 3), k: 1.8 }; }
    const idle = hnd(8 + br * 0.4, 5 + Math.sin(x.now * 2.3) * 0.8, -6 + br * 0.4);
    return fe.on
      ? { lean: 0.26 + fe.bob * 0.03, twist: leg * 0.12, side: over * 0.04, head: -0.12, hR: hnd(8 - leg * 2, 5, -6), hL: hnd(7 + leg * 2, -4, -8), k: 1 }
      : { lean: 0.2 + br * 0.02, side: Math.sin(x.now * 1.1) * 0.03, turn: Math.sin(x.now * 0.6) * 0.1, head: -0.12 + br * 0.02, hR: idle, hL: hnd(7, -4, -8 - br * 0.4), k: 0.8 };
  },

  // there was never anyone in there: the robe falls in on itself and the bell rings on the floor
  dead(m, D, x) {
    const q = D.kind === 'crumple' ? D.t : D.landed ? D.t - D.landT + 0.16 : -1;
    if (q < 0) return null;
    if (q < 0.16) return null;
    const e = smooth(clamp((q - 0.16) / 0.5, 0, 1));
    return { a: e, lie: 0, tip: 0, crouch: 17.5 * e, lean: 0.3 + 0.35 * e, side: Math.sin(q * 16) * 0.2 * (1 - e) + 0.2 * e, head: -0.4 * e, turn: 0.5 * e, hR: hnd(7, 8 + 3 * e, -6 - 2 * e), hL: hnd(5, -8 - 3 * e, -6 - 2 * e), k: 1.5 };
  },
  onDie(m) { m.m.hook = null; },
  deadStep(m, D, was) {
    const at = D.kind === 'crumple' ? 0.6 : (D.landT || 9) + 0.4;
    if (!D.landed || !(was < at && D.t >= at)) return;
    Sfx.play('toll', 0.8); Sfx.play('clang', 1);
    FX.dust(m.x, m.y, 8, null, { speed: 120, size: 7 }); FX.ring(m.x, m.y, 8, 90, m.team === 'ally' ? '#6a4cff' : '#3cc8a8', 0.7, 4);
  },
});

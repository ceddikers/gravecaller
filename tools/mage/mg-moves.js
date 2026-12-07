'use strict';
// The Archmage's moves (docs/plan/18 section 5), played in the viewer for GIFs before the fight is built. Each move is
// a list of poses (keys) plus events (ev: [time, what happens]) that lay the warnings and effects. Every blow lands
// through its own warning, the exact shape that hits, filled before it lands.

// ---- the body gets an effects kit, and plays a move's events as it passes their times
{
  const P = MgBody.prototype, play = P.play, update = P.update, draw = P.draw;
  P.play = function (id, dir) { this.fx = this.fx || new MgFx(this); this.fx.clear(); this.noStone = false; this.jump = null; this.crownA = 0; this.crownFast = 0; this.z = 0; play.call(this, id, dir); };
  P.update = function (dt) {
    const t0 = this.t, J0 = this.jump;
    // a leap: up and down along a curve, in his own time
    this.z = J0 && this.t >= J0.t0 && this.t < J0.t0 + J0.dur ? Math.sin(Math.PI * (this.t - J0.t0) / J0.dur) * J0.h : 0;
    this.crownA += dt * this.crownFast;
    update.call(this, dt);
    this.m.crown = this.crownA;
    const A = this.act;
    if (A.ev) for (const [at, fn] of A.ev) if (t0 < at && this.t >= at) fn(this);
    this.fx.step(dt);
    // (the staff's stone, when it is out of its roots)
    this.m.nostone = !!this.noStone;
  };
  P.drawGround = function (g) { if (this.fx) this.fx.ground(g); };
  P.draw = function (g, o) { draw.call(this, g, o); if (this.fx) this.fx.over(g); };
}
// where he aims: the hunter if he's there, else a spot in front of him
MgBody.prototype.tgt = function (d = 130) { const p = G.player; return p && !p.absent ? { x: p.x, y: p.y } : { x: this.x + Math.cos(this.dir) * d, y: this.y + Math.sin(this.dir) * d }; };
// points on his body: the staff's stone, his hands
MgBody.prototype.stoneAt = function () { const J = this.rig.J, h = J.aR[2], w = J.w; return { x: h.x + w.x * MG_UP * AU, y: h.y + w.y * MG_UP * AU, u: h.u + w.u * MG_UP * AU }; };
MgBody.prototype.hand = function (k) { const J = this.rig.J; return { ...(k === 'L' ? J.aL : J.aR)[2] }; };
const mgAhead = (T, d, side = 0) => ({ x: T.x + Math.cos(T.dir) * d - Math.sin(T.dir) * side, y: T.y + Math.sin(T.dir) * d + Math.cos(T.dir) * side });
// (his right, as a ground angle, is his facing plus a quarter turn)
const MG_RIGHT = Math.PI / 2;

// the staff swung back to his right, both hands on it, ready to sweep across
const MG1_BACK = { twist: 0.55, hyaw: 0.2, crouch: 3, lean: 0.04, hR: { f: -4, s: 22, u: 2 }, hL: { f: 2, s: 12, u: 0 }, wy: 1.9, wp: 0.3 };
// ...and swept through to his left
const MG1_ACROSS = { twist: -0.55, hyaw: -0.2, crouch: 4.5, lean: 0.14, hR: { f: 14, s: -12, u: 2 }, hL: { f: 12, s: -4, u: -2 }, wy: -1.6, wp: 0.15 };
const mgSweep = (T, from, to, r = 150) => { const s = T.stoneAt(); T.fx.slash(T.x, T.y, Math.max(30, s.u), T.dir + from, T.dir + to, r, { sweep: 0.14, w: 24 }); T.fx.mote(s, 6); };

Object.assign(MG_ACTS, {
  // ---- act 1
  sweep1: {
    form: 1, name: 'Staff Sweep', line: 'Draws the staff back low to his right, then sweeps it across in front of him.', dur: 1.9, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG_IDLE } },
      { t: 0.5, p: { ...MG1_BACK, hot: 0.4 } },
      { t: 0.62, p: { ...MG1_BACK, twist: 0.6, hot: 0.5 } },
      { t: 0.8, p: { ...MG1_ACROSS, hot: 0.8 } },
      { t: 1.15, p: { ...MG1_ACROSS, crouch: 4, hot: 0.3 } },
      { t: 1.9, p: { ...MG_IDLE } },
    ],
    ev: [
      [0.01, T => T.fx.warn(mgCone(T, T.dir, 2.6, 165), 0.66, 'sweep')],
      [0.66, T => mgSweep(T, 1.3, -1.3, 155)],
    ],
  },
  four1: {
    form: 1, name: 'Four Lines', line: 'Right to left, left to right, a thrust, then the staff raised high, its stone flaring blue, and slammed down: the last can be countered.', dur: 3.8, breathe: 0.2,
    keys: [
      { t: 0, p: { ...MG_IDLE } },
      { t: 0.45, p: { ...MG1_BACK, hot: 0.4 } },
      { t: 0.75, p: { ...MG1_ACROSS, hot: 0.6 } },
      // back the other way
      { t: 1.3, p: { twist: 0.5, hyaw: 0.15, crouch: 4, lean: 0.12, hR: { f: 14, s: 26, u: 4 }, hL: { f: 12, s: 18, u: 0 }, wy: 1.5, wp: 0.15, hot: 0.6 } },
      // drawn back for the thrust
      { t: 1.65, p: { twist: 0.2, hyaw: 0.1, crouch: 2.5, lean: -0.06, hR: { f: -8, s: 14, u: 8 }, hL: { f: -2, s: 6, u: 6 }, wy: 0.05, wp: 0.06, hot: 0.4 } },
      { t: 1.9, p: { twist: -0.1, hyaw: -0.05, crouch: 5, lean: 0.22, f: 14, hR: { f: 30, s: 8, u: 4 }, hL: { f: 22, s: 2, u: 4 }, wy: 0, wp: -0.04, hot: 0.6 } },
      // raised high, the stone flaring
      { t: 2.45, p: { twist: 0.05, crouch: -1, lean: -0.08, f: 14, hR: { f: 4, s: 14, u: 32 }, hL: { f: 6, s: 6, u: 26 }, wy: 0.2, wp: 1.45, head: 0.2, hot: 1 } },
      { t: 2.85, p: { twist: 0.05, crouch: -1.4, lean: -0.1, f: 14, hR: { f: 4, s: 14, u: 34 }, hL: { f: 6, s: 6, u: 28 }, wy: 0.2, wp: 1.5, head: 0.22, hot: 1 } },
      // slammed
      { t: 3.02, p: { twist: 0, crouch: 9, lean: 0.38, f: 16, hR: { f: 28, s: 6, u: -4 }, hL: { f: 24, s: 0, u: -6 }, wy: 0, wp: -0.72, head: -0.1, hot: 1 } },
      { t: 3.35, p: { crouch: 8, lean: 0.34, f: 16, hot: 0.5 } },
      { t: 3.8, p: { ...MG_IDLE, f: 16 } },
    ],
    ev: [
      [0.01, T => T.fx.warn(mgCone(T, T.dir, 2.4, 160), 0.6, 'four1')],
      [0.6, T => mgSweep(T, 1.25, -1.25, 150)],
      [0.66, T => T.fx.warn(mgCone(T, T.dir, 2.4, 160), 0.54, 'four2')],
      [1.18, T => mgSweep(T, -1.25, 1.25, 150)],
      [1.25, T => T.fx.warn(mgLane(T.x, T.y, T.dir, 215, 46), 0.6, 'four3')],
      [1.85, T => { const p = mgAhead(T, 150); T.fx.spark({ ...p, u: 40 }, 12); T.fx.ring(p.x, p.y, 4, 30, 0.3, 'pale'); }],
      [2.0, T => { const p = T.at = mgAhead(T, 126, 12); T.fx.warn(mgCircle(p, 96), 1.22, 'four4', { col: 'blue' }); }],
      [2.1, T => T.fx.mote(T.stoneAt(), 14, { gather: true, r: 60, life: 0.7 })],
      [2.6, T => T.fx.mote(T.stoneAt(), 10, { gather: true, r: 50, life: 0.5 })],
      [3.22, T => { const p = T.at; T.fx.ring(p.x, p.y, 10, 120, 0.6); T.fx.ring(p.x, p.y, 6, 80, 0.45, 'pale'); T.fx.column(p.x, p.y, 56, 140, 0.6); T.fx.crack(p.x, p.y, 100, 11); T.fx.spark({ ...p, u: 6 }, 30, 1.4); T.fx.mote({ ...p, u: 6 }, 24, { k: 1.6 }); }],
    ],
  },
  sigil1: {
    form: 1, name: 'Two-Part Sigil', line: 'Writes a circle in the air with his left hand; it appears on the floor under you. The middle goes off first, then the ring.', dur: 3.2, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG_IDLE } },
      // the left hand writes round, palm out
      { t: 0.3, p: { hL: { f: 28, s: -16, u: 26 }, twist: -0.3, head: 0.05, hot: 0.4 } },
      { t: 0.55, p: { hL: { f: 30, s: -32, u: 12 } } },
      { t: 0.8, p: { hL: { f: 28, s: -18, u: -2 } } },
      { t: 1.05, p: { hL: { f: 30, s: -2, u: 12 } } },
      { t: 1.3, p: { hL: { f: 28, s: -14, u: 26 }, hot: 0.7 } },
      // closes the hand: the middle goes
      { t: 1.65, p: { hL: { f: 32, s: -12, u: 10 }, crouch: 1.6, lean: 0.08, hot: 1 } },
      // opens it outward: the ring goes
      { t: 2.25, p: { hL: { f: 20, s: -34, u: 16 }, twist: -0.4, crouch: 1, lean: 0.02, hot: 1 } },
      { t: 2.7, p: { hL: { f: 16, s: -24, u: 6 }, hot: 0.4 } },
      { t: 3.2, p: { ...MG_IDLE } },
    ],
    ev: [
      [0.1, T => { const p = T.at = T.tgt(150); T.fx.sigil(p.x, p.y, 62, 128, 0.9, 2.35, { spin: 0.6 }); T.fx.warn(mgCircle(p, 62), 1.6, 'sigilIn'); T.fx.warn(mgBand(p, 62, 128), 2.2, 'sigilOut'); }],
      [0.2, T => T.fx.mote(T.hand('L'), 8)],
      [1.7, T => { const p = T.at; T.fx.column(p.x, p.y, 54, 120, 0.6); T.fx.ring(p.x, p.y, 8, 62, 0.4, 'pale'); T.fx.mote({ ...p, u: 4 }, 16, { k: 1.2 }); }],
      [2.3, T => { const p = T.at; T.fx.ring(p.x, p.y, 62, 132, 0.5); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; T.fx.column(p.x + Math.cos(a) * 95, p.y + Math.sin(a) * 95, 16, 80, 0.5); } T.fx.mote({ ...p, u: 4 }, 12, { k: 1.6 }); }],
    ],
  },
  lance1: {
    form: 1, name: 'Gauntlet Lance', line: 'Points his left hand; the stone in the gauntlet gathers light, then a long thin beam.', dur: 2.4, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG_IDLE } },
      { t: 0.35, p: { hL: { f: 36, s: -4, u: 8 }, twist: -0.6, hyaw: -0.25, lean: 0.06, crouch: 2, head: 0.04, hot: 0.5 } },
      { t: 1.0, p: { hL: { f: 37, s: -4, u: 8 }, twist: -0.62, hyaw: -0.25, crouch: 2.4, hot: 0.9 } },
      // the beam: the arm kicks up and back
      { t: 1.15, p: { hL: { f: 28, s: -6, u: 18 }, twist: -0.5, hyaw: -0.2, lean: -0.1, crouch: 3, hot: 1 } },
      { t: 1.7, p: { hL: { f: 30, s: -6, u: 12 }, twist: -0.5, lean: -0.02, hot: 0.4 } },
      { t: 2.4, p: { ...MG_IDLE } },
    ],
    ev: [
      [0.15, T => { const o = mgAhead(T, 26, -6); T.fx.warn(mgLane(o.x, o.y, T.dir, 470, 34), 0.95, 'lance'); }],
      [0.3, T => T.fx.mote(T.hand('L'), 12, { gather: true, r: 40, life: 0.6 })],
      [0.7, T => T.fx.mote(T.hand('L'), 10, { gather: true, r: 30, life: 0.4 })],
      [1.1, T => { const h = T.hand('L'), e = mgAhead(T, 490, -6); T.fx.beam(h.x, h.y, h.u, e.x, e.y, { w: 6, life: 0.75 }); T.fx.spark({ ...e, u: 8 }, 18); for (let i = 1; i < 9; i++) { const q = mgAhead(T, 26 + i * 52, -6); T.fx.after(i * 0.02, () => { T.fx.spark({ ...q, u: 4 }, 3, 0.6); T.fx.mote({ ...q, u: 4 }, 3); }); } T.fx.column(e.x, e.y, 18, 60, 0.4); T.fx.ring(h.x, h.y, 2, 18, 0.25, 'pale'); }],
    ],
  },
});

// ---- act 1, the rest
// the staff raised high in both hands over his right shoulder, the stone up
const MG1_HIGH = { twist: 0.05, crouch: -1, lean: -0.08, hR: { f: 4, s: 14, u: 32 }, hL: { f: 6, s: 6, u: 26 }, wy: 0.2, wp: 1.45, head: 0.2 };
// the staff planted in front of him, both hands on it, head bowed: reading
const MG1_READ = { twist: 0, crouch: 2.2, lean: 0.1, hR: { f: 14, s: 4, u: -2 }, hL: { f: 14, s: -2, u: 4 }, wy: 0.1, wp: 1.46, head: -0.28, turn: 0 };
const mgLaneAng = [-0.52, -0.17, 0.17, 0.52];
Object.assign(MG_ACTS, {
  pages1: {
    form: 1, name: 'Page Storm', line: 'Opens his left hand over the book at his hip; pages lift and fly out in lanes, one lane after another.', dur: 3.8, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG_IDLE } },
      { t: 0.35, p: { hL: { f: 12, s: -16, u: -18 }, twist: -0.2, head: -0.1, hot: 0.4 } },
      { t: 0.7, p: { hL: { f: 26, s: -18, u: 8 }, twist: -0.3, head: 0.06, hot: 0.7 } },
      { t: 1.1, p: { hL: { f: 30, s: -6, u: 12 }, twist: -0.12 } },
      { t: 1.5, p: { hL: { f: 30, s: 6, u: 12 }, twist: 0.02 } },
      { t: 1.9, p: { hL: { f: 28, s: 14, u: 10 }, twist: 0.12, hot: 1 } },
      { t: 2.6, p: { hL: { f: 24, s: 0, u: 6 }, twist: 0, hot: 0.4 } },
      { t: 3.8, p: { ...MG_IDLE } },
    ],
    ev: [
      [0.3, T => { const h = T.hand('L'); T.fx.mote(h, 10); for (let i = 0; i < 10; i++) T.fx.page(h.x + rand(-20, 20), h.y + rand(-20, 20), 10, h.x + rand(-30, 30), h.y + rand(-30, 30), 70 + rand(30), 0.6, i * 0.04); }],
      ...mgLaneAng.map((a, i) => [0.4 + i * 0.36, T => T.fx.warn(mgLane(T.x, T.y, T.dir + a, 400, 44), 1.0, 'pages')]),
      ...mgLaneAng.map((a, i) => [1.4 + i * 0.36, T => {
        const h = T.hand('L'), c = Math.cos(T.dir + a), n = Math.sin(T.dir + a);
        for (let j = 0; j < 14; j++) { const d = rand(40, 400), w = rand(-16, 16); T.fx.page(h.x, h.y, h.u, T.x + c * d - n * w, T.y + n * d + c * w, rand(10, 40), 0.3 + d / 1400, j * 0.015); }
        T.fx.after(0.3, () => T.fx.spark({ x: T.x + c * 400, y: T.y + n * 400, u: 20 }, 6, 0.6));
      }]),
    ],
  },
  stone1: {
    form: 1, name: 'Falling Stone', line: 'Raises the staff; the stone rises out of its roots, arcs high, falls where you stood, and flies back.', dur: 3.6, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG_IDLE } },
      { t: 0.45, p: { ...MG1_HIGH, hot: 0.8 } },
      { t: 0.7, p: { ...MG1_HIGH, crouch: -2, hR: { f: 6, s: 14, u: 36 }, hot: 1 } },
      // he watches it fall
      { t: 1.4, p: { ...MG1_HIGH, head: 0.05, turn: 0, hot: 0.6 } },
      { t: 2.0, p: { ...MG1_HIGH, head: -0.05, crouch: 0.6, hot: 0.4 } },
      // and holds the staff up for it to come home
      { t: 2.9, p: { ...MG1_HIGH, crouch: 1.8, hot: 1 } },
      { t: 3.6, p: { ...MG_IDLE } },
    ],
    ev: [
      [0.25, T => { const p = T.at = T.tgt(170); T.fx.warn(mgCircle(p, 84), 1.72, 'stone'); T.fx.mote(T.stoneAt(), 12, { gather: true, r: 40, life: 0.5 }); }],
      [0.75, T => { const s = T.stoneAt(), p = T.at; T.noStone = true; T.fx.stone(s.x, s.y, s.u, p.x, p.y, 90, 1.22, { back: 0.8, r: 11 }); T.fx.mote(s, 10, { k: 0.8 }); }],
      [1.97, T => { const p = T.at; T.fx.ring(p.x, p.y, 8, 100, 0.55); T.fx.column(p.x, p.y, 44, 130, 0.5); T.fx.crack(p.x, p.y, 84, 9); T.fx.spark({ ...p, u: 4 }, 26, 1.2); T.fx.mote({ ...p, u: 4 }, 16, { k: 1.4 }); }],
      [2.79, T => { T.noStone = false; T.fx.mote(T.stoneAt(), 14, { k: 0.6 }); T.fx.ring(T.stoneAt().x, T.stoneAt().y, 2, 20, 0.3, 'pale'); }],
    ],
  },
  bind1: {
    form: 1, name: 'Bound Page', line: 'Turns the book toward you and reaches out; the pages fly at you and wrap you: a grab.', dur: 2.6, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG_IDLE } },
      { t: 0.4, p: { hL: { f: 34, s: -10, u: 4 }, twist: -0.4, hyaw: -0.15, lean: 0.12, crouch: 2, head: 0.02, hot: 0.6 } },
      { t: 0.85, p: { hL: { f: 38, s: -8, u: 4 }, twist: -0.44, lean: 0.16, crouch: 2.4, hot: 1 } },
      // he closes the hand and pulls
      { t: 1.1, p: { hL: { f: 18, s: -12, u: 8 }, twist: -0.2, lean: -0.06, crouch: 1.6, hot: 0.8 } },
      { t: 2.6, p: { ...MG_IDLE } },
    ],
    ev: [
      [0.05, T => { const p = T.tgt(170), a = Math.atan2(p.y - T.y, p.x - T.x); T.at = { x: T.x + Math.cos(a) * 200, y: T.y + Math.sin(a) * 200, a }; T.fx.warn(mgLane(T.x, T.y, a, 230, 70), 0.85, 'bind', { col: 'grab' }); }],
      [0.3, T => { const h = T.hand('L'); for (let i = 0; i < 12; i++) T.fx.page(h.x + rand(-14, 14), h.y + rand(-14, 14), h.u - 20, h.x + rand(-24, 24), h.y + rand(-24, 24), h.u + rand(-6, 14), 0.5, i * 0.03); }],
      [0.88, T => { const h = T.hand('L'), A = T.at; for (let i = 0; i < 26; i++) { const d = rand(60, 220), w = rand(-30, 30), x = T.x + Math.cos(A.a) * d - Math.sin(A.a) * w, y = T.y + Math.sin(A.a) * d + Math.cos(A.a) * w; T.fx.page(h.x, h.y, h.u, x, y, rand(10, 50), 0.22 + d / 1600, i * 0.008); } }],
    ],
  },
  long1: {
    form: 1, name: 'The Long Spell', line: 'Plants the staff and reads aloud. The floor circle glows where it is safe; if he finishes, everything else is hit. Break his stagger to stop it.', dur: 6, breathe: 0.2,
    keys: [
      { t: 0, p: { ...MG_IDLE } },
      { t: 0.6, p: { ...MG1_READ, hot: 0.6 } },
      { t: 2.5, p: { ...MG1_READ, head: -0.22, crouch: 2.6, hot: 0.8 } },
      { t: 4.2, p: { ...MG1_READ, head: -0.3, crouch: 2.2, hot: 1 } },
      // the last word: he straightens, the staff lifted and driven down
      { t: 4.55, p: { ...MG1_HIGH, hot: 1 } },
      { t: 4.75, p: { ...MG1_READ, crouch: 6, lean: 0.2, head: -0.1, hot: 1 } },
      { t: 5.3, p: { ...MG1_READ, crouch: 4, hot: 0.5 } },
      { t: 6, p: { ...MG_IDLE } },
    ],
    ev: [
      [0.5, T => { const p = T.at = mgAhead(T, 230, -110); T.fx.sigil(p.x, p.y, 0, 64, 1.2, 4.8, { spin: 0.3 }); T.fx.sigil(T.x, T.y, 30, 70, 1.4, 4.8, { spin: -0.5 }); T.fx.warn(mgBand(p, 64, 1200), 4.25, 'long'); }],
      ...[0.9, 1.5, 2.1, 2.7, 3.3, 3.9].map(t => [t, T => { const s = T.stoneAt(); T.fx.mote(s, 8, { k: 0.6 }); const h = T.hand('L'); T.fx.page(h.x, h.y, h.u, h.x + rand(-40, 40), h.y + rand(-40, 40), h.u + 40, 0.9); }]),
      [4.75, T => { const p = T.at; for (let i = 0; i < 4; i++) T.fx.ring(T.x, T.y, 30 + i * 10, 520 + i * 90, 0.8 + i * 0.12, i % 2 ? 'pale' : 'blue'); for (let i = 0; i < 22; i++) { const a = rand(TAU), d = rand(90, 480), x = T.x + Math.cos(a) * d, y = T.y + Math.sin(a) * d; if (Math.hypot(x - p.x, y - p.y) > 70) T.fx.after(d / 900, () => { T.fx.column(x, y, 18, 90, 0.5); T.fx.spark({ x, y, u: 4 }, 4); }); } T.fx.crack(T.x, T.y, 120, 12); }],
    ],
  },
});

// ---- act 2: the Opened Book
// points on his act 2 body: the heart-stone in the gap, a shard of the crown
MgBody.prototype.heart = function () { const J = this.rig.J; return { x: J.fork.x + (J.cU.x * 16 + J.cF.x * 4) * AU, y: J.fork.y + (J.cU.y * 16 + J.cF.y * 4) * AU, u: J.fork.u + (J.cU.u * 16 + J.cF.u * 4) * AU }; };
MgBody.prototype.shard = function (j) {
  const J = this.rig.J, a = Math.floor(G.time * 12) * 0.006 + this.crownAn() + j / 9 * TAU, c = Math.cos(a) * 44, n = Math.sin(a) * 44;
  return { x: J.fork.x + (J.bU.x * 46 + J.bS.x * c + J.bF.x * n) * AU, y: J.fork.y + (J.bU.y * 46 + J.bS.y * c + J.bF.y * n) * AU, u: J.fork.u + (J.bU.u * 46 + J.bS.u * c + J.bF.u * n) * AU };
};
MgBody.prototype.crownAn = function () { return this.crownA || 0; };
MgBody.prototype.hand3 = function (k) { const J = this.rig.J; return { ...(k === 'L' ? J.aL : J.aR)[4] }; };
const MG3_SHARDS = [0, 1, 3, 4, 5, 7, 8];
const mgRake = (T, from, to, r, u = 20) => { T.fx.slash(T.x, T.y, u, T.dir + from, T.dir + to, r, { sweep: 0.1, w: 16, life: 0.4 }); };
Object.assign(MG_ACTS, {
  unfold2: {
    form: 3, name: 'Unfold', line: 'Folds the clawed arm tight against him, then unfolds it across half the room in one rake.', dur: 2, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG3_IDLE } },
      // folded tight, the hand up by his shoulder, leaning away
      { t: 0.5, p: { ...MG3_IDLE, hL: { f: 6, s: -30, u: 78 }, twist: 0.35, lean: 0.25, crouch: 6, spread: 0.45 } },
      // unfolded: thrown out to his right-front first...
      { t: 0.62, p: { ...MG3_IDLE, hL: { f: 112, s: 40, u: 16 }, twist: -0.1, lean: 0.55, crouch: 8, spread: 0.7 } },
      // ...and raked round to his far left
      { t: 0.82, p: { ...MG3_IDLE, hL: { f: 50, s: -120, u: 12 }, twist: -0.5, lean: 0.5, crouch: 8, spread: 0.7 } },
      { t: 1.3, p: { ...MG3_IDLE, hL: { f: 46, s: -100, u: 18 }, twist: -0.4, lean: 0.45 } },
      { t: 2, p: { ...MG3_IDLE } },
    ],
    ev: [
      [0.05, T => T.fx.warn({ k: 'band', x: T.x, y: T.y, ang: T.dir - 0.3, span: 2.4, r0: 55, r: 175 }, 0.62, 'unfold')],
      [0.64, T => mgRake(T, 0.95, -1.55, 150, 14)],
      [0.7, T => { for (let i = 0; i < 3; i++) mgRake(T, 0.9, -1.5, 135 - i * 9, 10); }],
    ],
  },
  drag2: {
    form: 3, name: 'Blade Drag', line: 'Drops the blade to the floor and lunges along a line, the blade scraping; the scraped line bursts after him.', dur: 2.6, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG3_IDLE } },
      { t: 0.55, p: { ...MG3_IDLE, hR: { f: 10, s: 40, u: 34 }, wy: 0.25, wp: -0.6, lean: 0.6, crouch: 10, twist: 0.25 } },
      { t: 0.9, p: { ...MG3_IDLE, f: 230, hR: { f: 70, s: 30, u: 30 }, wy: 0.1, wp: -0.45, lean: 0.75, crouch: 8, twist: -0.1 } },
      { t: 1.3, p: { ...MG3_IDLE, f: 240, hR: { f: 50, s: 46, u: 40 }, wy: 0.5, wp: -0.2, lean: 0.5, crouch: 6, twist: -0.2 } },
      { t: 2.6, p: { ...MG3_IDLE, f: 240 } },
    ],
    ev: [
      [0.02, T => { T.at = { x: T.x, y: T.y }; T.fx.warn(mgLane(T.x, T.y, T.dir, 340, 70), 0.62, 'drag'); }],
      ...[0.62, 0.68, 0.74, 0.8, 0.86].map(t => [t, T => { const h = T.hand3('R'), J = T.rig.J, w = J.w, p = { x: h.x + w.x * MG3_BLADE * AU, y: h.y + w.y * MG3_BLADE * AU, u: 4 }; T.fx.spark(p, 8, 0.8); T.fx.crack(p.x, p.y, 14, 3, 1.4); }]),
      [0.7, T => T.fx.warn(mgLane(T.at.x, T.at.y, T.dir, 340, 50), 0.9, 'dragBurst')],
      [1.6, T => { const A = T.at; for (let i = 0; i < 9; i++) { const d = 20 + i * 38; T.fx.after(i * 0.03, () => { const x = A.x + Math.cos(T.dir) * d, y = A.y + Math.sin(T.dir) * d; T.fx.column(x, y, 22, 90, 0.5); T.fx.spark({ x, y, u: 4 }, 5); }); } }],
    ],
  },
  snap2: {
    form: 3, name: 'Rib Snap', line: 'The halves of his body draw wide apart, then clap shut on whatever is in front of him: a grab.', dur: 2.2, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG3_IDLE } },
      { t: 0.45, p: { ...MG3_IDLE, spread: 1.15, lean: 0.15, crouch: 2, hR: { f: 30, s: 70, u: 60 }, hL: { f: 26, s: -70, u: 56 }, wp: 0.3, head: 0.15, hot: 0.8 } },
      { t: 0.58, p: { ...MG3_IDLE, spread: 0.02, lean: 0.62, crouch: 9, f: 22, hR: { f: 56, s: 12, u: 24 }, hL: { f: 54, s: -12, u: 22 }, wp: -0.2, hot: 1 } },
      { t: 1.2, p: { ...MG3_IDLE, spread: 0.1, lean: 0.55, crouch: 8, f: 22, hot: 0.4 } },
      { t: 2.2, p: { ...MG3_IDLE, f: 22 } },
    ],
    ev: [
      [0.02, T => T.fx.warn(mgCone(T, T.dir, 1.8, 150), 0.56, 'snap', { col: 'grab' })],
      [0.58, T => { const p = mgAhead(T, 80); T.fx.ring(p.x, p.y, 90, 6, 0.3, 'pale'); T.fx.ring(T.x, T.y, 20, 160, 0.4, 'dust'); T.fx.spark({ ...p, u: 50 }, 26, 1.2); T.fx.spark({ ...mgAhead(T, 80, 50), u: 40 }, 10); T.fx.spark({ ...mgAhead(T, 80, -50), u: 40 }, 10); T.fx.mote(T.heart(), 12, { k: 1.2 }); }],
    ],
  },
  volley2: {
    form: 3, name: 'Crown Volley', line: 'The crown spins faster and its shards turn toward you, then fly one at a time at where you stand.', dur: 3.4, breathe: 0.5,
    keys: [
      { t: 0, p: { ...MG3_IDLE } },
      { t: 0.5, p: { ...MG3_IDLE, lean: 0.1, crouch: 1, head: 0.2, neck: 0.3, spread: 0.7, hot: 0.8 } },
      { t: 2.6, p: { ...MG3_IDLE, lean: 0.12, crouch: 1.5, head: 0.18, neck: 0.3, spread: 0.7, hot: 0.8 } },
      { t: 3.4, p: { ...MG3_IDLE } },
    ],
    ev: [
      [0.05, T => { T.crownFast = 4; }],
      ...[0, 1, 2, 3, 4].map(i => [0.4 + i * 0.32, T => { const pl = G.player && !G.player.absent, p = pl ? T.tgt() : mgAhead(T, 190, (i - 2) * 55), o = pl ? { x: p.x, y: p.y } : p; (T.shots = T.shots || [])[i] = o; T.fx.warn(mgCircle(o, 44), 0.75, 'shard'); }]),
      ...[0, 1, 2, 3, 4].map(i => [0.85 + i * 0.32, T => { const s = T.shard(MG3_SHARDS[i]), o = T.shots[i]; T.fx.stone(s.x, s.y, s.u, o.x, o.y, 0, 0.3, { r: 9 }); T.fx.after(0.3, () => { T.fx.spark({ ...o, u: 4 }, 14); T.fx.ring(o.x, o.y, 4, 48, 0.35); T.fx.crack(o.x, o.y, 30, 5, 1.6); }); }]),
      [2.6, T => { T.crownFast = 0; }],
    ],
  },
  leap2: {
    form: 3, name: 'Spider Leap', line: 'Crouches low with all four limbs on the floor, then leaps and comes down on you, both arms first.', dur: 2.8, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG3_IDLE } },
      { t: 0.55, p: { ...MG3_IDLE, crouch: 18, lean: 0.95, hR: { f: 46, s: 40, u: 6 }, hL: { f: 46, s: -40, u: 4 }, wp: -0.1, spread: 0.4, head: 0.25 } },
      { t: 0.9, p: { ...MG3_IDLE, crouch: 2, lean: 0.4, f: 90, hR: { f: 40, s: 50, u: 90 }, hL: { f: 40, s: -50, u: 90 }, wp: 0.9, spread: 0.95, head: 0.1 } },
      { t: 1.25, p: { ...MG3_IDLE, crouch: 4, lean: 0.55, f: 200, hR: { f: 70, s: 30, u: 40 }, hL: { f: 70, s: -30, u: 40 }, wp: -0.4, spread: 0.9 } },
      // down: both arms into the floor
      { t: 1.4, p: { ...MG3_IDLE, crouch: 16, lean: 0.85, f: 220, hR: { f: 64, s: 22, u: 4 }, hL: { f: 64, s: -22, u: 4 }, wp: -0.6, spread: 0.6 } },
      { t: 2, p: { ...MG3_IDLE, crouch: 10, lean: 0.6, f: 220 } },
      { t: 2.8, p: { ...MG3_IDLE, f: 220 } },
    ],
    ev: [
      [0.05, T => { const p = T.at = mgAhead(T, 280); T.fx.warn(mgCircle(p, 100), 1.38, 'leap'); }],
      [0.6, T => { T.jump = { t0: 0.6, dur: 0.82, h: 120 }; T.fx.ring(T.x, T.y, 10, 60, 0.4, 'dust'); }],
      [1.42, T => { const p = T.at; T.fx.ring(p.x, p.y, 10, 120, 0.55); T.fx.ring(p.x, p.y, 4, 80, 0.4, 'dust'); T.fx.crack(p.x, p.y, 100, 11); T.fx.spark({ ...p, u: 6 }, 30, 1.3); }],
    ],
  },
  sigil2: {
    form: 3, name: 'Gouged Sigil', line: 'Rakes runes into the floor with his claws: three small sigils, their middles first, then their rings.', dur: 3.2, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG3_IDLE } },
      { t: 0.35, p: { ...MG3_IDLE, hL: { f: 60, s: 10, u: 3 }, lean: 0.7, crouch: 12, twist: -0.2 } },
      { t: 0.65, p: { ...MG3_IDLE, hL: { f: 40, s: -70, u: 3 }, lean: 0.7, crouch: 12, twist: 0.2 } },
      { t: 0.95, p: { ...MG3_IDLE, hL: { f: 70, s: -20, u: 3 }, lean: 0.7, crouch: 12, twist: -0.1 } },
      { t: 1.5, p: { ...MG3_IDLE, spread: 0.8, lean: 0.2, hot: 1 } },
      { t: 3.2, p: { ...MG3_IDLE } },
    ],
    ev: [
      ...[0, 1, 2].map(i => [0.35 + i * 0.3, T => { const p = T.tgt(170), a = T.dir + (i - 1) * 1.3, o = { x: p.x + Math.cos(a) * (i === 1 ? 0 : 160), y: p.y + Math.sin(a) * (i === 1 ? 0 : 160) }; (T.sig = T.sig || [])[i] = o; T.fx.sigil(o.x, o.y, 40, 82, 0.4, 1.9 - i * 0.3, { spin: 1.2 }); T.fx.warn(mgCircle(o, 40), 1.2 - i * 0.3 + 0.3, 'gIn'); T.fx.warn(mgBand(o, 40, 82), 1.75 - i * 0.3 + 0.3, 'gOut'); T.fx.spark({ ...T.hand3('L'), u: 3 }, 8, 0.6); }]),
      ...[0, 1, 2].map(i => [0.35 + i * 0.3 + 1.5 - i * 0.3, T => { const o = T.sig[i]; T.fx.column(o.x, o.y, 36, 110, 0.55); T.fx.ring(o.x, o.y, 4, 44, 0.35); T.fx.spark({ ...o, u: 4 }, 12); }]),
      ...[0, 1, 2].map(i => [0.35 + 2.05, T => { const o = T.sig[i]; T.fx.ring(o.x, o.y, 40, 88, 0.45); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; T.fx.column(o.x + Math.cos(a) * 62, o.y + Math.sin(a) * 62, 12, 70, 0.45); } }]),
    ],
  },
  savage2: {
    form: 3, name: 'Savage Four', line: 'Claw, blade, claw; then the halves open, the heart flares blue, and he lunges: the last can be countered.', dur: 3.4, breathe: 0.2,
    keys: [
      { t: 0, p: { ...MG3_IDLE } },
      { t: 0.35, p: { ...MG3_IDLE, hL: { f: 20, s: -10, u: 80 }, twist: 0.4, lean: 0.3, crouch: 5 } },
      { t: 0.5, p: { ...MG3_IDLE, hL: { f: 90, s: -60, u: 10 }, twist: -0.3, lean: 0.55, crouch: 7, f: 20 } },
      { t: 0.8, p: { ...MG3_IDLE, hR: { f: 20, s: 20, u: 90 }, wy: 0.6, wp: 1.0, twist: -0.4, lean: 0.3, crouch: 5, f: 30 } },
      { t: 0.95, p: { ...MG3_IDLE, hR: { f: 80, s: -40, u: 20 }, wy: -0.8, wp: -0.2, twist: 0.35, lean: 0.6, crouch: 8, f: 50 } },
      { t: 1.25, p: { ...MG3_IDLE, hL: { f: 30, s: -60, u: 70 }, twist: 0.3, lean: 0.35, crouch: 5, f: 55 } },
      { t: 1.4, p: { ...MG3_IDLE, hL: { f: 90, s: 40, u: 12 }, twist: -0.35, lean: 0.6, crouch: 8, f: 70 } },
      // the halves open, the heart flares: he is about to lunge
      { t: 2.1, p: { ...MG3_IDLE, spread: 1.1, lean: 0.05, crouch: 3, f: 70, hR: { f: 20, s: 60, u: 70 }, hL: { f: 20, s: -60, u: 70 }, wp: 0.5, head: 0.2, hot: 1 } },
      { t: 2.35, p: { ...MG3_IDLE, spread: 0.5, lean: 0.8, crouch: 10, f: 220, hR: { f: 90, s: 20, u: 30 }, hL: { f: 90, s: -20, u: 30 }, wy: 0, wp: -0.1, hot: 1 } },
      { t: 2.8, p: { ...MG3_IDLE, lean: 0.6, crouch: 8, f: 230 } },
      { t: 3.4, p: { ...MG3_IDLE, f: 230 } },
    ],
    ev: [
      [0.02, T => T.fx.warn(mgCone(T, T.dir, 2.2, 165), 0.5, 's1')],
      [0.5, T => mgRake(T, -1.1, 1.1, 145, 20)],
      [0.5, T => T.fx.warn(mgCone(T, T.dir, 2.2, 175), 0.45, 's2')],
      [0.95, T => mgRake(T, 1.1, -1.1, 160, 40)],
      [0.95, T => T.fx.warn(mgCone(T, T.dir, 2.2, 165), 0.45, 's3')],
      [1.4, T => mgRake(T, -1.1, 1.1, 145, 20)],
      [1.45, T => { T.at = { x: T.x, y: T.y }; T.fx.warn(mgLane(T.x, T.y, T.dir, 270, 80), 0.9, 's4', { col: 'blue' }); T.fx.mote(T.heart(), 16, { gather: true, r: 50, life: 0.6 }); }],
      [2.35, T => { const p = mgAhead(T, 40); T.fx.spark({ ...p, u: 30 }, 18); T.fx.ring(p.x, p.y, 6, 60, 0.35, 'pale'); }],
    ],
  },
  heart2: {
    form: 3, name: 'Opened Heart', line: 'Throws himself open; the heart burns and its light sweeps across in front of him. Get behind him; hit the heart now and he staggers.', dur: 3.8, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG3_IDLE } },
      { t: 0.5, p: { crouch: 9, lean: 0.6, spread: 0.4, hR: { f: 16, s: 30, u: 14 }, hL: { f: 14, s: -30, u: 6 } } },
      { t: 1.0, p: { crouch: -3, lean: -0.12, spread: 1, neck: 0.5, head: 0.4, hot: 1, hR: { f: 12, s: 62, u: 128 }, hL: { f: 10, s: -64, u: 120 }, wy: 0.9, wp: 1.1 } },
      { t: 1.9, p: { crouch: -2, lean: -0.08, spread: 1, neck: 0.45, head: 0.38, hot: 1, twist: -0.35, hR: { f: 14, s: 64, u: 126 }, hL: { f: 12, s: -66, u: 118 }, wy: 0.9, wp: 1.1 } },
      { t: 2.5, p: { crouch: -2, lean: -0.08, spread: 1, neck: 0.45, head: 0.38, hot: 1, twist: 0.35, hR: { f: 14, s: 64, u: 126 }, hL: { f: 12, s: -66, u: 118 }, wy: 0.9, wp: 1.1 } },
      { t: 3.8, p: { ...MG3_IDLE } },
    ],
    ev: [
      [0.05, T => T.fx.warn(mgCone(T, T.dir, 1.9, 380), 1.85, 'heart')],
      [0.6, T => T.fx.mote(T.heart(), 20, { gather: true, r: 60, life: 0.8 })],
      ...Array.from({ length: 13 }, (_, i) => [1.9 + i * 0.05, T => { const h = T.heart(), a = T.dir - 0.9 + i * 0.15, e = { x: T.x + Math.cos(a) * 380, y: T.y + Math.sin(a) * 380 }; T.fx.beam(h.x, h.y, h.u, e.x, e.y, { w: 7, life: 0.4 }); T.fx.spark({ ...e, u: 6 }, 4); T.fx.crack(e.x, e.y, 26, 4, 1.4); }]),
    ],
  },
});

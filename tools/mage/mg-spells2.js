'use strict';
// The Archmage, pass 3 (docs/plan/18 section 5c): seven more moves for each act, and the old moves' effects made
// better. The user (2026-12-07): "give at least 6 new moves to both forms and revfx the old ones and make them better".

// ======================================================================================== the old moves, more
const mgAddEv = (id, ...ev) => { MG_ACTS[id].ev.push(...ev); };
// the grabs freeze you solid
mgAddEv('bind1', [1.27, T => { const p = T.at; T.fx.cluster(p.x, p.y, { n: 7, h: 54, w: 16, r: 14, strain: 0, grow: 0.08, hold: 1.0 }); T.fx.star({ ...p, u: 40 }, 1.3, 0.3); }]);
mgAddEv('snap2', [0.58, T => { const p = mgAhead(T, 90); T.fx.star({ ...p, u: 50 }, 1.5, T.dir + Math.PI / 2); mgSpikeRing(T, p, 50, 7, { strain: 0, h: 44, tilt: -0.5, hold: 0.8 }); }]);
// scrapes where the blade and claws drag
mgAddEv('drag2', [0.62, T => { const A = T.at; T.fx.groove(A.x, A.y, A.x + Math.cos(T.dir) * 480, A.y + Math.sin(T.dir) * 480, { grow: 0.3, life: 2.2 }); T.fx.groove(A.x + 8, A.y + 6, A.x + Math.cos(T.dir) * 470 + 8, A.y + Math.sin(T.dir) * 470 + 6, { grow: 0.32, life: 2 }); }]);
mgAddEv('unfold2', [0.66, T => { for (let g = 0; g < 4; g++) for (let i = 0; i < 6; i++) { const a0 = T.dir + 0.9 - i * 0.4, a1 = a0 - 0.4, r = 170 + g * 34; T.fx.groove(T.x + Math.cos(a0) * r, T.y + Math.sin(a0) * r, T.x + Math.cos(a1) * r, T.y + Math.sin(a1) * r, { delay: i * 0.025, grow: 0.06, life: 1.8 }); } }]);
mgAddEv('sigil2', ...[0, 1, 2].map(i => [0.4 + i * 0.3, T => { const o = T.sig[i]; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + i; T.fx.groove(o.x + Math.cos(a) * 30, o.y + Math.sin(a) * 30, o.x + Math.cos(a) * 92, o.y + Math.sin(a) * 92, { grow: 0.15, life: 1.8 }); } }]));
mgAddEv('savage2', ...[0.5, 0.95, 1.4].map(t => [t + 0.05, T => T.fx.star({ ...mgAhead(T, 160), u: 30 }, 1.1, T.dir + Math.PI / 2)]));
mgAddEv('four1', [1.86, T => T.fx.star({ ...mgAhead(T, 150), u: 40 }, 1.2, T.dir)]);
// the frozen pages land as small clusters at the ends of their lanes
mgAddEv('pages1', ...mgLaneAng.map((a, i) => [1.75 + i * 0.36, T => { const e = mgAt(T, T.dir + a, 600); T.fx.cluster(e.x, e.y, { n: 3, h: 46, w: 12, r: 12, strain: 0, grow: 0.06, hold: 0.6 }); }]));
// the crown's shards turn round him before they fly
mgAddEv('volley2', [0.1, T => { T.vorb = T.fx.orbit(() => ({ ...T.heart(), u: T.heart().u + 30 }), { n: 5, r: 60, u: 0, spin: 4, life: 2.2, grow: 0.3 }); }],
  ...[0, 1, 2, 3, 4].map(i => [0.85 + i * 0.32, T => T.vorb && T.vorb.gone.add(i)]));
// the stone lands in a star and scrapes
mgAddEv('stone1', [1.97, T => T.fx.star({ ...T.at, u: 30 }, 1.8, 0.4)]);
mgAddEv('sweep1', [0.66, T => { for (let i = 0; i < 5; i++) { const a = T.dir + 1.2 - i * 0.6; T.fx.groove(T.x + Math.cos(a) * 120, T.y + Math.sin(a) * 120, T.x + Math.cos(a - 0.5) * 200, T.y + Math.sin(a - 0.5) * 200, { delay: i * 0.03, grow: 0.08, life: 1.6 }); } }]);

// ======================================================================================== act 1: seven new spells
const mgBez = (a, b, c, t) => ({ x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * b.x + t * t * c.x, y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * b.y + t * t * c.y });
Object.assign(MG_ACTS, {
  comet1: {
    form: 1, name: 'Glacial Comet', line: 'Holds the staff up to the sky; a comet of ice comes down out of it across the hall, onto you, and the crater bursts into a ring of spikes.', dur: 4.8, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG_IDLE } },
      { t: 0.5, p: { ...MG1_HIGH, head: 0.4, hot: 1 } },
      { t: 2.4, p: { ...MG1_HIGH, head: 0.45, crouch: -1.6, hR: { f: 6, s: 14, u: 38 }, hot: 1 } },
      { t: 2.8, p: { twist: -0.1, crouch: 3, lean: 0.14, hR: { f: 26, s: 10, u: 20 }, hL: { f: 20, s: -4, u: 16 }, wy: 0, wp: 0.5, head: 0.05, hot: 1 } },
      { t: 3.6, p: { twist: -0.1, crouch: 2, lean: 0.1, hR: { f: 24, s: 10, u: 18 }, hL: { f: 18, s: -4, u: 14 }, wy: 0, wp: 0.5, hot: 0.5 } },
      { t: 4.8, p: { ...MG_IDLE } },
    ],
    ev: [
      [0.2, T => { mgGather(T, 20, 70); T.at = T.tgt(420); }],
      [0.5, T => { const p = T.at; T.fx.warn(mgCircle(p, 170), 2.7, 'comet'); T.fx.warn(mgBand(p, 170, 290), 3.4, 'cometRing'); T.fx.frost(p.x, p.y, 200, { grow: 2.4, hold: 1.6 }); }],
      [0.8, T => { const p = T.at; T.fx.blizzard(p.x - 200, p.y - 120, 220, 70, { wind: 140, life: 2.4, spread: 1.2 }); }],
      [1.0, T => { const p = T.at; T.fx.spear(p.x - 700, p.y - 260, 1100, p.x, p.y, 10, 2.2, { s: 5, stick: false }); }],
      [3.2, T => { const p = T.at; mgBoom(T, p, 210, { shake: 13 }); T.fx.cluster(p.x, p.y, { n: 9, h: 170, w: 32, r: 36, strain: 0, hold: 1.1 }); T.fx.column(p.x, p.y, 90, 240, 0.7); T.fx.nova(p.x, p.y, 20, 320, 0.9, { k: 1 }); }],
      [3.25, T => mgSpikeRing(T, T.at, 230, 20, { delay: 0.25, strain: 0.3, h: 80, hold: 0.8 })],
    ],
  },
  vortex1: {
    form: 1, name: 'Frost Vortex', line: 'Swings the staff round over his head; two tornadoes of snow and ice rise in front of him and weave across the hall, crossing where you stand.', dur: 4.6, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG_IDLE } },
      { t: 0.4, p: { ...MG1_HIGH, hot: 0.8 } },
      { t: 0.8, p: { ...MG1_HIGH, twist: 0.6, hR: { f: 0, s: 22, u: 30 }, hot: 1 } },
      { t: 1.2, p: { ...MG1_HIGH, twist: -0.6, hR: { f: 10, s: 4, u: 30 }, hot: 1 } },
      { t: 1.6, p: { twist: -0.2, crouch: 3, lean: 0.12, hR: { f: 26, s: 10, u: 16 }, hL: { f: 30, s: -10, u: 14 }, wy: 0, wp: 0.3, hot: 1 } },
      { t: 3.8, p: { twist: -0.2, crouch: 2, lean: 0.1, hR: { f: 24, s: 10, u: 14 }, hL: { f: 28, s: -10, u: 12 }, wy: 0, wp: 0.3, hot: 0.6 } },
      { t: 4.6, p: { ...MG_IDLE } },
    ],
    ev: [
      [0.3, T => { mgGather(T, 16, 60); T.at = T.tgt(420); }],
      [0.6, T => {
        const p = T.at, ang = Math.atan2(p.y - T.y, p.x - T.x);
        for (const sd of [-1, 1]) {
          const a = mgAt(T, ang, 110, sd * 120), b = mgAt(T, ang, 280, -sd * 240), c = mgAt(p, ang, 140, sd * 120), path = t => mgBez(a, b, c, clamp((t - 0.4) / 2.6, 0, 1));
          T.fx.tornado(path, { delay: 0.6, life: 3.4, r: 42, h: 150 });
          for (let i = 0; i < 5; i++) { const q0 = path(0.4 + i / 5 * 2.6), q1 = path(0.4 + (i + 1) / 5 * 2.6), g = Math.atan2(q1.y - q0.y, q1.x - q0.x); T.fx.warn(mgLane(q0.x, q0.y, g, Math.hypot(q1.x - q0.x, q1.y - q0.y), 100), 0.6 + 0.4 + (i + 0.5) / 5 * 2.6, 'vortex'); }
        }
      }],
      [3.3, T => T.fx.flash(T.at, 400, 0.9, 0.5, 5)],
    ],
  },
  blade1: {
    form: 1, name: 'Conjured Greatsword', line: 'Raises his hand and a greatsword of ice forms in the air beside him. It sweeps the whole front of the hall, then rises over his head and is brought down on you.', dur: 4.2, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG_IDLE } },
      { t: 0.5, p: { ...MG1_ARMS_UP } },
      { t: 1.25, p: { ...MG1_HIGH, hL: { f: 10, s: 30, u: 30 }, twist: 0.6, crouch: 2, hot: 1 } },
      { t: 1.6, p: { ...MG1_HIGH, hL: { f: 30, s: -34, u: 20 }, twist: -0.65, crouch: 4, lean: 0.15, hot: 1 } },
      { t: 2.0, p: { ...MG1_HIGH, hL: { f: 26, s: -28, u: 22 }, twist: -0.5, crouch: 2, hot: 0.8 } },
      { t: 2.5, p: { ...MG1_ARMS_UP, hL: { f: 14, s: -6, u: 46 } } },
      { t: 2.92, p: { ...MG1_HIGH, hL: { f: 36, s: -6, u: -4 }, crouch: 5.5, lean: 0.26, head: -0.05, hot: 1 } },
      { t: 3.5, p: { ...MG1_HIGH, hL: { f: 32, s: -8, u: 2 }, crouch: 4, lean: 0.2, hot: 0.5 } },
      { t: 4.2, p: { ...MG_IDLE } },
    ],
    ev: [
      [0.05, T => { T.fx.warn(mgCone(T, T.dir, 3.2, 400), 1.55, 'greatSweep'); T.fx.sigil(mgAhead(T, 60, -60).x, mgAhead(T, 60, -60).y, 20, 60, 0.5, 1.2, { spin: 1 }); mgGather(T, 20, 70); }],
      [0.2, T => {
        const H = mgAhead(T, 40, -10), d = T.dir, L = 400, W = 34;
        T.fx.sword([
          { t: 0, x: H.x, y: H.y, u: 150, a: d + 1.2, p: 1.3, len: L * 0.3, w: W * 0.6, al: 0 },
          { t: 0.5, x: H.x, y: H.y, u: 140, a: d + 1.5, p: 0.6, len: L, w: W, al: 1 },
          { t: 1.05, x: H.x, y: H.y, u: 110, a: d + 1.75, p: 0.12, len: L, w: W, al: 1 },
          { t: 1.4, x: H.x, y: H.y, u: 100, a: d - 1.75, p: 0.06, len: L, w: W, al: 1 },
          { t: 1.8, x: H.x, y: H.y, u: 110, a: d - 1.6, p: 0.4, len: L, w: W, al: 1 },
          { t: 2.3, x: H.x, y: H.y, u: 150, a: d, p: 1.45, len: L, w: W, al: 1 },
          { t: 2.72, x: H.x, y: H.y, u: 110, a: d, p: -0.27, len: L, w: W, al: 1 },
          { t: 3.3, x: H.x, y: H.y, u: 110, a: d, p: -0.27, len: L, w: W, al: 1 },
          { t: 3.8, x: H.x, y: H.y, u: 130, a: d, p: -0.1, len: L, w: W * 1.2, al: 0 },
        ]);
      }],
      [1.45, T => { const H = mgAhead(T, 40, -10); T.fx.slash(H.x, H.y, 80, T.dir + 1.6, T.dir - 1.6, 360, { w: 40, sweep: 0.16, life: 0.55 }); T.fx.slash(H.x, H.y, 60, T.dir + 1.5, T.dir - 1.5, 300, { w: 20, sweep: 0.18, life: 0.5 }); T.fx.flash(mgAhead(T, 200), 500, 1, 0.4, 6); T.fx.warn(mgLane(T.x, T.y, T.dir, 460, 110), 1.47, 'greatSlam', { col: 'blue' }); }],
      [1.6, T => { for (let i = 0; i < 12; i++) { const a = T.dir + 1.5 - i * 0.27; T.fx.spike(T.x + Math.cos(a) * rand(260, 380), T.y + Math.sin(a) * rand(260, 380), { delay: i * 0.02, h: rand(50, 80), lean: a, tilt: 0.4, strain: 0.25, hold: 0.6 }); } }],
      [2.92, T => { const e = mgAhead(T, 420); mgBoom(T, e, 130, { shake: 11 }); mgIceRun(T, mgAhead(T, 60), T.dir, 420, { dt: 0.012, h0: 50, h1: 100, step: 30, strain: 0.02, hold: 0.8, wob: 30 }); T.fx.groove(mgAhead(T, 60).x, mgAhead(T, 60).y, e.x, e.y, { grow: 0.1, life: 2.4 }); }],
    ],
  },
  prison1: {
    form: 1, name: 'Rime Cage', line: 'Points at you and closes his fist: a ring of ice bars shoots up round you, then the inside of the cage freezes and bursts. Get out before the bars rise.', dur: 3.6, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG_IDLE } },
      { t: 0.4, p: { hL: { f: 38, s: -6, u: 10 }, twist: -0.55, hyaw: -0.2, lean: 0.08, crouch: 2, hot: 0.8 } },
      { t: 1.0, p: { hL: { f: 39, s: -6, u: 10 }, twist: -0.58, crouch: 2.2, hot: 1 } },
      { t: 1.2, p: { hL: { f: 30, s: -8, u: 16 }, twist: -0.45, crouch: 3, lean: 0.02, hot: 1 } },
      { t: 2.3, p: { hL: { f: 30, s: -8, u: 18 }, twist: -0.45, crouch: 3, hot: 1 } },
      { t: 2.55, p: { hL: { f: 30, s: -34, u: 28 }, twist: -0.65, crouch: 1, lean: -0.06, hot: 1 } },
      { t: 3.6, p: { ...MG_IDLE } },
    ],
    ev: [
      [0.05, T => { const p = T.at = T.tgt(420); T.fx.warn(mgBand(p, 110, 160), 1.0, 'cageBars'); T.fx.warn(mgCircle(p, 110), 2.5, 'cageBurst'); T.fx.sigil(p.x, p.y, 110, 160, 0.6, 2.5, { spin: 0.8 }); T.fx.mote(T.hand('L'), 14, { gather: true, r: 50 }); }],
      [0.75, T => { const p = T.at; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; T.fx.spike(p.x + Math.cos(a) * 135, p.y + Math.sin(a) * 135, { h: rand(100, 130), w: 16, lean: a + Math.PI, tilt: 0.18, strain: 0.25, grow: 0.08, hold: 1.85 }); } }],
      [1.05, T => { const p = T.at; T.fx.frost(p.x, p.y, 120, { grow: 1.4, hold: 1 }); T.fx.blizzard(p.x, p.y, 100, 50, { swirl: 300, life: 1.4, spread: 1 }); T.fx.flash(p, 260, 0.6, 1.4); }],
      [2.55, T => { const p = T.at; mgBoom(T, p, 110, { shake: 9 }); T.fx.cluster(p.x, p.y, { n: 7, h: 120, w: 24, r: 28, strain: 0, hold: 0.7 }); for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU, e = mgAt(p, a, 320); T.fx.spear(p.x, p.y, 40, e.x, e.y, 8, 0.25, { s: 1, stick: i % 4 === 0 }); } }],
    ],
  },
  aegis1: {
    form: 1, name: 'Frost Aegis', line: 'Plants the staff; a ring of ice blades forms and turns round him, then he sends them at you one after another.', dur: 4.6, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG_IDLE } },
      { t: 0.6, p: { ...MG1_READ, head: -0.1, hL: { f: 20, s: -24, u: 14 }, hot: 0.8 } },
      { t: 1.4, p: { ...MG1_READ, head: 0.05, hL: { f: 30, s: -16, u: 20 }, hot: 1 } },
      ...[0, 1, 2, 3, 4].map(i => ({ t: 1.8 + i * 0.36, p: { ...MG1_READ, head: 0.05, hL: { f: 36 - (i % 2) * 8, s: -10 + (i % 2) * 8, u: 16 + (i % 2) * 6 }, twist: -0.3 + (i % 2) * 0.2, hot: 1 } })),
      { t: 4.6, p: { ...MG_IDLE } },
    ],
    ev: [
      [0.3, T => { T.aeg = T.fx.orbit(() => ({ x: T.x, y: T.y, u: 0 }), { n: 10, r: 100, u: 70, spin: 2.2, life: 4.2, grow: 0.8 }); T.fx.sigil(T.x, T.y, 70, 120, 0.8, 4, { spin: -0.6 }); T.fx.frost(T.x, T.y, 130, { grow: 0.8, hold: 3.4 }); }],
      ...Array.from({ length: 10 }, (_, i) => [1.5 + i * 0.2, T => { const p = T.tgt(420), q = { x: p.x + rand(-40, 40), y: p.y + rand(-30, 30) }; (T.aim = T.aim || [])[i] = q; T.fx.warn(mgCircle(q, 50), 0.55, 'aegis'); }]),
      ...Array.from({ length: 10 }, (_, i) => [1.75 + i * 0.2, T => { const q = T.aim[i], s = mgOrbitPos(T.aeg, i); T.aeg.gone.add(i); T.fx.spear(s.x, s.y, s.u, q.x, q.y, 4, 0.3, { s: 1.1, stick: i % 3 === 0 }); }]),
    ],
  },
  grasp1: {
    form: 1, name: 'Grasping Ground', line: 'Claws at the air again and again; each time a fist of ice punches up out of the floor where you stand, one after another, hunting you.', dur: 4.2, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG_IDLE } },
      { t: 0.4, p: { hL: { f: 30, s: -16, u: 24 }, twist: -0.35, head: 0.05, hot: 0.8 } },
      ...[0, 1, 2, 3, 4, 5].map(i => ({ t: 0.75 + i * 0.42, p: { hL: { f: 34, s: -14 + (i % 2) * 8, u: i % 2 ? 22 : -2 }, twist: -0.35 + (i % 2) * 0.1, crouch: i % 2 ? 1.5 : 3.5, lean: i % 2 ? 0.02 : 0.12, hot: 1 } })),
      { t: 4.2, p: { ...MG_IDLE } },
    ],
    ev: [
      [0.2, T => mgGather(T, 12, 50)],
      ...[0, 1, 2, 3, 4, 5].map(i => [0.2 + i * 0.42, T => {
        const p = T.tgt(420), q = { x: p.x + (i - 2.5) * 22, y: p.y + (i % 2 ? 16 : -16) };
        T.fx.warn(mgCircle(q, 72), 0.75, 'grasp'); T.fx.frost(q.x, q.y, 80, { grow: 0.7, hold: 1 }); T.fx.crack(q.x, q.y, 40, 6, 1.6);
        T.fx.hand([
          { t: 0, x: q.x, y: q.y, u: -40, rot: 0, curl: 0.2, spread: 0.6, s: 64, a: 0 },
          { t: 0.6, x: q.x, y: q.y, u: -30, rot: 0, curl: 0.3, spread: 0.5, s: 64, a: 0.5 },
          { t: 0.78, x: q.x, y: q.y, u: 80, rot: (i % 2 ? 0.2 : -0.2), curl: 1, spread: 0, s: 72, a: 1 },
          { t: 1.2, x: q.x, y: q.y, u: 70, rot: (i % 2 ? 0.25 : -0.25), curl: 1, spread: 0, s: 72, a: 1 },
          { t: 1.6, x: q.x, y: q.y, u: 0, rot: 0, curl: 0.6, spread: 0, s: 66, a: 0 },
        ]);
        T.fx.after(0.78, () => { T.fx.nova(q.x, q.y, 6, 70, 0.4); T.fx.shatter({ ...q, u: 10 }, 12, 1.2); T.fx.star({ ...q, u: 60 }, 1, -Math.PI / 2); T.fx.flash(q, 220, 0.8, 0.3, 3); });
      }]),
    ],
  },
  avalanche1: {
    form: 1, name: 'Avalanche', line: 'Lifts the staff and drives it down: a wall of snow and ice rolls the length of the hall at you. It breaks in two places; stand in a gap.', dur: 4.4, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG_IDLE } },
      { t: 0.5, p: { ...MG1_HIGH, hot: 0.9 } },
      { t: 1.6, p: { ...MG1_HIGH, crouch: -1.8, hR: { f: 6, s: 14, u: 38 }, hot: 1 } },
      { t: 1.85, p: { ...MG1_READ, crouch: 7, lean: 0.24, head: -0.05, hot: 1 } },
      { t: 3.4, p: { ...MG1_READ, crouch: 5, hot: 0.6 } },
      { t: 4.4, p: { ...MG_IDLE } },
    ],
    ev: [
      [0.1, T => {
        mgGather(T, 18, 60); const p = T.tgt(420), ang = T.av = Math.atan2(p.y - T.y, p.x - T.x);
        // two gaps, one off to each side of where you stand now (so you have to move)
        T.gaps = [[-150, -80], [95, 165]];
        const st = [[-330, -150], [-80, 95], [165, 330]];
        for (const [a, b] of st) { const m = (a + b) / 2, o = mgAt(T, ang, 80, m); T.fx.warn(mgLane(o.x, o.y, ang, 720, b - a), 1.75 + 0.25 + 0.55, 'avalanche'); }
      }],
      [1.85, T => { mgBoom(T, mgAhead(T, 40), 70, { shake: 7 }); T.fx.wave(T.x, T.y, T.av, 660, 80, 800, 1.4, { gaps: T.gaps, h: 62 }); }],
    ],
  },
});

// ======================================================================================== act 2: seven new moves
Object.assign(MG_ACTS, {
  pound2: {
    form: 3, name: 'Glacier Fists', line: 'Slams the claw, then the blade, then both arms into the floor; every slam sends rings of black ice rolling outward, the last the widest.', dur: 3.8, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG3_IDLE } },
      { t: 0.4, p: { ...MG3_IDLE, hL: { f: 30, s: -40, u: 110 }, twist: 0.3, lean: 0.2, crouch: 4, spread: 0.7 } },
      { t: 0.6, p: { ...MG3_IDLE, hL: { f: 66, s: -24, u: 4 }, twist: -0.15, lean: 0.85, crouch: 15 } },
      { t: 1.05, p: { ...MG3_IDLE, hR: { f: 20, s: 40, u: 120 }, wp: 1.1, wy: 0.5, twist: -0.3, lean: 0.2, crouch: 4 } },
      { t: 1.3, p: { ...MG3_IDLE, hR: { f: 66, s: 24, u: 6 }, wp: -0.6, wy: 0, twist: 0.15, lean: 0.85, crouch: 15 } },
      { t: 1.8, p: { ...MG3_IDLE, hR: { f: 20, s: 40, u: 130 }, hL: { f: 20, s: -40, u: 130 }, wp: 1.2, spread: 0.95, lean: -0.05, crouch: 0, head: 0.25 } },
      { t: 2.1, p: { ...MG3_IDLE, hR: { f: 64, s: 22, u: 4 }, hL: { f: 64, s: -22, u: 4 }, wp: -0.6, spread: 0.5, lean: 0.9, crouch: 17 } },
      { t: 2.8, p: { ...MG3_IDLE, lean: 0.6, crouch: 10 } },
      { t: 3.8, p: { ...MG3_IDLE } },
    ],
    ev: [
      ...[[0.05, 0.6, -30, 200], [0.6, 1.3, 30, 230], [1.2, 2.1, 0, 320]].map(([w, t, sd, R]) => [w, T => { const p = mgAhead(T, 110, sd); (T.pp = T.pp || {})[t] = p; T.fx.warn(mgCircle(p, 90), t - w, 'fist'); T.fx.warn(mgBand(p, 90, R), t - w + 0.45, 'fistRing'); }]),
      ...[[0.6, 200], [1.3, 230], [2.1, 320]].map(([t, R]) => [t, T => { const p = T.pp[t]; mgBoom(T, p, 90 + (R - 200) * 0.4, { shake: R > 300 ? 11 : 6 }); for (let r = 1; r <= 3; r++) mgSpikeRing(T, p, 90 + (R - 90) * r / 3, 7 + r * 4, { delay: r * 0.1, strain: 0.2, h: 44 + r * 10, hold: 0.5 }); }]),
    ],
  },
  javelin2: {
    form: 3, name: 'Black Javelin', line: 'Grows a javelin of black ice along the blade and throws it; it stands in the floor where you were like a pillar, and he leaps after it and smashes it down.', dur: 3.8, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG3_IDLE } },
      { t: 0.55, p: { ...MG3_IDLE, hR: { f: -10, s: 50, u: 110 }, wp: 1.2, wy: 0.6, twist: 0.5, lean: -0.05, head: 0.15, hot: 1 } },
      { t: 1.15, p: { ...MG3_IDLE, hR: { f: -14, s: 54, u: 116 }, wp: 1.25, wy: 0.7, twist: 0.55, lean: -0.08, hot: 1 } },
      { t: 1.3, p: { ...MG3_IDLE, hR: { f: 110, s: 10, u: 60 }, wp: 0.1, wy: 0, twist: -0.5, lean: 0.5, crouch: 6 } },
      { t: 1.55, p: { ...MG3_IDLE, crouch: 18, lean: 0.95, hR: { f: 46, s: 40, u: 6 }, hL: { f: 46, s: -40, u: 4 }, wp: -0.1, spread: 0.4 } },
      { t: 1.85, p: { ...MG3_IDLE, crouch: 2, lean: 0.4, f: 100, hR: { f: 40, s: 50, u: 90 }, hL: { f: 40, s: -50, u: 90 }, wp: 0.9, spread: 0.95 } },
      { t: 2.25, p: { ...MG3_IDLE, crouch: 4, lean: 0.55, f: 205, hR: { f: 70, s: 30, u: 50 }, hL: { f: 70, s: -30, u: 50 }, wp: -0.3, spread: 0.9 } },
      { t: 2.4, p: { ...MG3_IDLE, crouch: 16, lean: 0.85, f: 215, hR: { f: 64, s: 22, u: 4 }, hL: { f: 64, s: -22, u: 4 }, wp: -0.6, spread: 0.6 } },
      { t: 3.0, p: { ...MG3_IDLE, crouch: 10, lean: 0.6, f: 215 } },
      { t: 3.8, p: { ...MG3_IDLE, f: 215 } },
    ],
    ev: [
      [0.1, T => { const p = T.at = mgAhead(T, 410); T.fx.warn(mgCircle(p, 80), 1.3, 'javelin'); T.fx.warn(mgCircle(p, 150), 2.3, 'javelinDive'); T.fx.warn(mgBand(p, 150, 260), 2.75, 'javelinRing'); T.fx.mote(T.heart(), 18, { gather: true, r: 60 }); }],
      [0.4, T => { T.jav = true; }],
      [1.3, T => { const b = mgBlade(T), p = T.at; T.jav = false; T.fx.spear(b.x, b.y, b.u, p.x, p.y, 20, 0.14, { s: 2.6, stick: false }); }],
      [1.44, T => { const p = T.at; T.fx.spike(p.x, p.y, { h: 150, w: 26, strain: 0, grow: 0.04, hold: 0.95, tilt: 0.25, lean: T.dir }); T.fx.nova(p.x, p.y, 6, 80, 0.4); T.fx.frost(p.x, p.y, 120, { grow: 0.3, hold: 2 }); }],
      [1.55, T => { T.jump = { t0: 1.55, dur: 0.85, h: 170 }; T.fx.nova(T.x, T.y, 10, 70, 0.4, { w: 5 }); }],
      [2.4, T => { const p = T.at; mgBoom(T, p, 160, { shake: 12 }); T.fx.shatter({ ...p, u: 80 }, 30, 1.4); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, e = mgAt(p, a, 250); T.fx.spear(p.x, p.y, 70, e.x, e.y, 6, 0.25, { s: 1.1, stick: false }); } }],
      [2.45, T => mgSpikeRing(T, T.at, 205, 16, { delay: 0.1, strain: 0.25, h: 70 })],
    ],
  },
  whirl2: {
    form: 3, name: 'Black Blizzard', line: 'Throws both arms out and spins down the room, claw and blade cutting full circles; a blizzard whirls round him and he leaves rings of ice behind.', dur: 3.4, breathe: 0.2,
    keys: [
      { t: 0, p: { ...MG3_IDLE } },
      { t: 0.45, p: { ...MG3_IDLE, hL: { f: 10, s: -110, u: 50 }, hR: { f: 10, s: 110, u: 50 }, wy: 1.4, wp: 0, spread: 0.8, crouch: 6, lean: 0.2, spin: 0.6 } },
      { t: 0.8, p: { ...MG3_IDLE, hL: { f: 10, s: -116, u: 40 }, hR: { f: 10, s: 116, u: 40 }, wy: 1.5, wp: 0, spread: 0.8, crouch: 8, lean: 0.25, spin: -Math.PI * 1.2, f: 60 } },
      { t: 1.25, p: { ...MG3_IDLE, hL: { f: 10, s: -116, u: 40 }, hR: { f: 10, s: 116, u: 40 }, wy: 1.5, wp: 0, spread: 0.8, crouch: 8, lean: 0.25, spin: -Math.PI * 3, f: 130 } },
      { t: 1.7, p: { ...MG3_IDLE, hL: { f: 10, s: -116, u: 40 }, hR: { f: 10, s: 116, u: 40 }, wy: 1.5, wp: 0, spread: 0.8, crouch: 8, lean: 0.25, spin: -Math.PI * 4.8, f: 190 } },
      { t: 2.0, p: { ...MG3_IDLE, crouch: 9, lean: 0.5, spin: -Math.PI * 5.6, f: 200 } },
      { t: 3.4, p: { ...MG3_IDLE, spin: -Math.PI * 6, f: 200 } },
    ],
    ev: [
      [0.05, T => { T.fx.warn(mgLane(T.x, T.y, T.dir, 470, 320), 0.75, 'whirl'); T.fx.mote(T.heart(), 16, { gather: true, r: 50 }); T.st = { x: T.x, y: T.y }; }],
      ...[0.8, 1.05, 1.3, 1.55, 1.8].map(t => [t, T => { T.fx.slash(T.x, T.y, 40, T.ang, T.ang - TAU * 0.9, 150, { w: 22, sweep: 0.2, life: 0.4 }); T.fx.blizzard(T.x, T.y, 140, 30, { swirl: 320, life: 0.6 }); T.fx.nova(T.x, T.y, 30, 170, 0.4); mgSpikeRing(T, T, 170, 8, { delay: 0.15, strain: 0.2, h: 50, hold: 0.5 }); T.fx.frost(T.x, T.y, 170, { grow: 0.2, hold: 1.4 }); }]),
      [1.95, T => T.fx.flash(T, 400, 1, 0.4, 6)],
    ],
  },
  hunt2: {
    form: 3, name: 'Hunting Ice', line: 'Drives the claw into the floor; a line of black-ice spikes snakes after you wherever you go, and bursts into a cluster under you.', dur: 3.6, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG3_IDLE } },
      { t: 0.45, p: { ...MG3_IDLE, hL: { f: 30, s: -30, u: 100 }, twist: 0.4, lean: 0.2, crouch: 4, spread: 0.7 } },
      { t: 0.62, p: { ...MG3_IDLE, hL: { f: 84, s: -10, u: -4 }, lean: 0.9, crouch: 16, twist: -0.2, spread: 0.5 } },
      { t: 2.6, p: { ...MG3_IDLE, hL: { f: 82, s: -10, u: -2 }, lean: 0.85, crouch: 15, twist: -0.2, hot: 1 } },
      { t: 3.0, p: { ...MG3_IDLE, hL: { f: 40, s: -40, u: 90 }, lean: 0.2, crouch: 3, spread: 0.9, head: 0.2 } },
      { t: 3.6, p: { ...MG3_IDLE } },
    ],
    ev: [
      [0.62, T => { const h = T.hand3('L'); T.hp = { x: h.x, y: h.y, a: T.dir }; mgBoom(T, { x: h.x, y: h.y }, 60, { shake: 5 }); }],
      ...Array.from({ length: 22 }, (_, i) => [0.7 + i * 0.07, T => {
        const q = T.hp, p = T.tgt(420), want = Math.atan2(p.y - q.y, p.x - q.x), d = Math.hypot(p.y - q.y, p.x - q.x);
        if (d < 50) return;
        let turn = want - q.a; while (turn > Math.PI) turn -= TAU; while (turn < -Math.PI) turn += TAU;
        q.a += clamp(turn, -0.35, 0.35) + Math.sin(i * 0.9) * 0.35;
        q.x += Math.cos(q.a) * 26; q.y += Math.sin(q.a) * 26;
        T.fx.spike(q.x, q.y, { h: 50 + i * 2, w: 13, lean: q.a, tilt: 0.35, strain: 0.06, hold: 0.5 }); T.fx.groove(q.x - Math.cos(q.a) * 26, q.y - Math.sin(q.a) * 26, q.x, q.y, { grow: 0.05, life: 1.6 });
      }]),
      [1.6, T => { const p = T.tgt(420); T.hEnd = p; T.fx.warn(mgCircle(p, 95), 0.9, 'huntBurst'); }],
      [2.5, T => { const p = T.hEnd; mgBoom(T, p, 110, { shake: 8 }); T.fx.cluster(p.x, p.y, { n: 7, h: 120, w: 22, r: 24, strain: 0, hold: 0.8 }); }],
    ],
  },
  cage2: {
    form: 3, name: 'Rib Cage', line: 'Curved bars of black ice rise round you and lean in like ribs; then he slides in and cleaves straight through the cage, and it bursts outward.', dur: 3.4, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG3_IDLE } },
      { t: 0.5, p: { ...MG3_IDLE, spread: 1.1, hL: { f: 50, s: -60, u: 90 }, hR: { f: 30, s: 60, u: 80 }, wp: 0.6, head: 0.2, hot: 1 } },
      { t: 1.1, p: { ...MG3_IDLE, spread: 0.6, crouch: 12, lean: 0.8, hR: { f: 10, s: 50, u: 100 }, wy: 0.6, wp: 1.1, twist: 0.4 } },
      { t: 1.55, p: { ...MG3_IDLE, f: 190, spread: 0.6, crouch: 10, lean: 0.8, hR: { f: 20, s: 50, u: 110 }, wy: 0.6, wp: 1.2, twist: 0.4 } },
      // the cleave down through the cage
      { t: 1.72, p: { ...MG3_IDLE, f: 205, crouch: 14, lean: 0.9, hR: { f: 100, s: 0, u: 10 }, wy: 0, wp: -0.5, twist: -0.3 } },
      { t: 2.4, p: { ...MG3_IDLE, f: 205, crouch: 9, lean: 0.6 } },
      { t: 3.4, p: { ...MG3_IDLE, f: 205 } },
    ],
    ev: [
      [0.05, T => { const p = T.at = T.tgt(420); T.fx.warn(mgBand(p, 95, 135), 0.85, 'ribs'); T.fx.warn(mgLane(T.x, T.y, T.dir, 520, 110), 1.67, 'cleave'); T.fx.mote(T.heart(), 18, { gather: true, r: 60 }); }],
      [0.6, T => { const p = T.at; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; T.fx.spike(p.x + Math.cos(a) * 118, p.y + Math.sin(a) * 118, { h: rand(110, 140), w: 15, lean: a + Math.PI, tilt: 0.55, strain: 0.25, grow: 0.08, hold: 1.0 }); } T.fx.frost(p.x, p.y, 130, { grow: 0.6, hold: 2 }); }],
      [1.1, T => { for (let i = 0; i < 7; i++) { const p = mgAhead(T, 40 + i * 60); T.fx.frost(p.x, p.y, 50, { delay: i * 0.03, grow: 0.15, hold: 1.4, ferns: 3 }); } }],
      [1.72, T => { const p = T.at; mgBoom(T, p, 120, { shake: 11 }); T.fx.slash(T.x, T.y, 60, T.dir - 0.3, T.dir + 0.3, 230, { w: 34, sweep: 0.06 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, s = mgAt(p, a, 118), e = mgAt(p, a, 320); T.fx.spear(s.x, s.y, 50, e.x, e.y, 6, 0.24, { s: 1.2, stick: i % 3 === 0 }); } T.fx.groove(T.x, T.y, mgAhead(T, 260).x, mgAhead(T, 260).y, { grow: 0.1 }); }],
    ],
  },
  charge2: {
    form: 3, name: 'Avalanche Charge', line: 'Drops onto all fours and charges down the room behind a plough of snow and ice, black ice bursting in his wake; at the end he rears and rips a pillar of ice up out of the floor.', dur: 3.4, breathe: 0.2,
    keys: [
      { t: 0, p: { ...MG3_IDLE } },
      { t: 0.5, p: { ...MG3_IDLE, crouch: 18, lean: 0.95, hR: { f: 46, s: 40, u: 6 }, hL: { f: 46, s: -40, u: 4 }, wp: -0.1, spread: 0.4, head: 0.25 } },
      { t: 0.8, p: { ...MG3_IDLE, f: 70, crouch: 16, lean: 1.0, hR: { f: 70, s: 36, u: 10 }, hL: { f: 30, s: -40, u: 20 }, wp: -0.3, spread: 0.4 } },
      { t: 1.05, p: { ...MG3_IDLE, f: 150, crouch: 16, lean: 1.0, hR: { f: 30, s: 40, u: 20 }, hL: { f: 70, s: -36, u: 10 }, wp: -0.3, spread: 0.4 } },
      { t: 1.3, p: { ...MG3_IDLE, f: 225, crouch: 16, lean: 1.0, hR: { f: 70, s: 36, u: 10 }, hL: { f: 30, s: -40, u: 20 }, wp: -0.3, spread: 0.4 } },
      { t: 1.5, p: { ...MG3_IDLE, f: 260, crouch: 14, lean: 0.9, hR: { f: 80, s: 20, u: 2 }, wp: -0.6, spread: 0.5 } },
      // rears: the blade comes up from the floor
      { t: 1.72, p: { ...MG3_IDLE, f: 268, crouch: -3, lean: -0.15, hR: { f: 30, s: 30, u: 150 }, wp: 1.4, wy: 0.2, spread: 1, head: 0.4, neck: 0.4, hot: 1 } },
      { t: 2.4, p: { ...MG3_IDLE, f: 268, crouch: 2, lean: 0.1, hot: 0.6 } },
      { t: 3.4, p: { ...MG3_IDLE, f: 268 } },
    ],
    ev: [
      [0.05, T => { T.st = { x: T.x, y: T.y }; T.fx.warn(mgLane(T.x, T.y, T.dir, 540, 150), 1.45, 'charge'); const e = mgAt(T, T.dir, 560); T.cend = e; T.fx.warn(mgCircle(e, 120), 1.67, 'pillar'); }],
      [0.6, T => T.fx.wave(T.st.x, T.st.y, T.dir, 170, 100, 560, 0.95, { h: 36 })],
      ...Array.from({ length: 10 }, (_, i) => [0.7 + i * 0.08, T => { T.fx.spike(T.x + rand(-30, 30), T.y + rand(-30, 30), { delay: 0.2, h: rand(40, 70), lean: T.dir + Math.PI + rand(-0.6, 0.6), tilt: 0.4, strain: 0.15, hold: 0.6 }); T.fx.shatter({ x: T.x, y: T.y }, 3, 0.8); }]),
      [1.72, T => { const p = T.cend; mgBoom(T, p, 120, { shake: 11 }); T.fx.cluster(p.x, p.y, { n: 8, h: 180, w: 34, r: 34, strain: 0, grow: 0.07, hold: 0.9 }); for (let i = 0; i < 8; i++) { const a = rand(TAU); T.fx.spear(p.x, p.y, 120, p.x + Math.cos(a) * 220, p.y + Math.sin(a) * 220, 4, 0.5, { s: 0.9, arc: 120, stick: false }); } T.fx.slash(T.x, T.y, 60, T.dir - 0.4, T.dir + 0.4, 160, { w: 30, tilt: 60 }); }],
    ],
  },
  storm2: {
    form: 3, name: 'Shard Storm', line: 'Throws himself open; the crown flies apart and its shards circle you in a turning ring that closes in, then they all dive at you at once.', dur: 4.0, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG3_IDLE } },
      { t: 0.5, p: { crouch: 9, lean: 0.6, spread: 0.4, hR: { f: 16, s: 30, u: 14 }, hL: { f: 14, s: -30, u: 6 } } },
      { t: 1.0, p: { crouch: -3, lean: -0.12, spread: 1, neck: 0.5, head: 0.4, hot: 1, hR: { f: 12, s: 62, u: 128 }, hL: { f: 10, s: -64, u: 120 }, wy: 0.9, wp: 1.1 } },
      { t: 2.5, p: { crouch: -2, lean: -0.08, spread: 1, neck: 0.45, head: 0.38, hot: 1, hR: { f: 14, s: 64, u: 126 }, hL: { f: 12, s: -66, u: 118 }, wy: 0.9, wp: 1.1 } },
      // the claw closes: they dive
      { t: 2.75, p: { crouch: 4, lean: 0.3, spread: 0.6, hR: { f: 40, s: 40, u: 60 }, hL: { f: 90, s: -10, u: 40 }, wy: 0.4, wp: 0.3, hot: 1 } },
      { t: 4.0, p: { ...MG3_IDLE } },
    ],
    ev: [
      [0.7, T => { const p = T.at = T.tgt(420); T.crownFast = 6; T.fx.warn(mgBand(p, 60, 240), 1.9, 'stormRing'); T.fx.warn(mgCircle(p, 110), 2.1, 'stormDive'); T.sto = T.fx.orbit(() => ({ x: T.at.x, y: T.at.y, u: 0 }), { n: 14, r: t => lerp(260, 120, clamp((t - 0.4) / 1.6, 0, 1)), u: 50, spin: 3, life: 2.2, grow: 0.4 }); T.fx.frost(p.x, p.y, 240, { grow: 1.6, hold: 1.4 }); T.fx.blizzard(p.x, p.y, 220, 60, { swirl: 260, life: 1.8, spread: 0.6 }); }],
      [2.62, T => { const q = T.sto; for (let i = 0; i < q.n; i++) { const s = mgOrbitPos(q, i); q.gone.add(i); T.fx.spear(s.x, s.y, s.u, T.at.x + rand(-20, 20), T.at.y + rand(-14, 14), 10, 0.18, { s: 1.1, stick: false }); } }],
      [2.8, T => { const p = T.at; T.crownFast = 0; mgBoom(T, p, 120, { shake: 10 }); T.fx.cluster(p.x, p.y, { n: 8, h: 110, w: 20, r: 28, strain: 0, hold: 0.8 }); }],
    ],
  },
});
// the javelin along his blade while he draws back
{
  const P = MgBody.prototype, draw = P.draw;
  P.draw = function (g, o) {
    draw.call(this, g, o);
    if (!this.jav) return;
    const h = this.hand3('R'), w = this.rig.J.w, L = PixLayer.begin(g), e = { x: h.x + w.x * MG3_BLADE * AU * 1.5, y: h.y + w.y * MG3_BLADE * AU * 1.5, u: h.u + w.u * MG3_BLADE * AU * 1.5 };
    mgSpearDraw(L, { x0: h.x, y0: h.y, u0: h.u, x1: e.x, y1: e.y, u1: e.u, air: 1, t: 1, s: 2.6, arc: 0, pal: MG_ICE2 });
    L.end();
  };
}

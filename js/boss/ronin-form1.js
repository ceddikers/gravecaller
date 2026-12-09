'use strict';
// The rest of the Ronin General's form 1 (plan 19 sections 6 and 6b): Flicked Ink, Grinding the Ink, Seal Behind,
// Ink Rain, The Eight Strokes, Becoming the Stroke and Your Shadow in Ink. Same rules as ronin-moves.js: what he writes
// is the attack, the warning is the exact shape that hits, and the red seal is the last word, never the first.

// a drop thrown from p to land on q: flight time from its upward speed
function rnThrow(fx, p, q, vu = 180, r = 1.8) {
  const u0 = p.u || 0, g = 410, t = (vu + Math.sqrt(vu * vu + 4 * g * u0)) / (2 * g);
  fx.drops.push({ x: p.x, y: p.y, u: u0, vx: (q.x - p.x) / t, vy: (q.y - p.y) / t, vu, t: 0, r });
  return t;
}
// a straight floor stroke from a to b, as points
// eases in and out with no jolt at either end (its speed and its push both start and end at nothing)
const ease5 = k => k * k * k * (k * (k * 6 - 15) + 10);
// and back: how far through the time he is when he has run share f of the way (for ink that keeps pace with him)
const rnInvEase5 = f => { let a = 0, b = 1; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (ease5(m) < f) a = m; else b = m; } return (a + b) / 2; };
const rnLine = (a, b, n = 10, u = 0) => Array.from({ length: n + 1 }, (_, i) => ({ x: lerp(a.x, b.x, i / n), y: lerp(a.y, b.y, i / n), u }));
// along a list of points, by distance: where you are at f (0..1) and which way it runs
function rnRun(P, f) {
  const L = []; let tot = 0; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); L.push(d); tot += d; }
  let s = clamp(f, 0, 1) * tot, i = 0; while (i < L.length - 1 && s > L[i]) { s -= L[i]; i++; }
  const a = P[i], b = P[i + 1] || a, k = L[i] ? s / L[i] : 0;
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), ang: Math.atan2(b.y - a.y, b.x - a.x) };
}
// a burst: ink thrown up and a pool where something he wrote goes off
function rnBurst(fx, p, k = 1) {
  fx.splash({ ...p, u: 4 }, Math.round(10 * k), 0, Math.PI, 0.8 * k);
  fx.wash(p.x, p.y, 22 * k * AU, { life: 2.4, grow: 9, reach: 0.5 });
  if (k > 0.8) fx.scrap({ ...p, u: 10 }, 2, 0.6);
}
// where the hunter is; in the viewer, a stand-in walking a slow circle round him (so the moves that follow can be filmed)
function rnPrey(T, t = 0) {
  const p = G.player;
  if (p && !p.absent && !(typeof RnStage !== 'undefined' && G.state === 'ronin')) return { x: p.x, y: p.y };
  const c = T.base || T, a = T.dir + 0.3 + t * 1.15;
  return { x: c.x + Math.cos(a) * 240, y: c.y + Math.sin(a) * 240 };
}

// the eight strokes of the character for "eternity", the eight basic strokes, in a unit box (x right, y down)
const RN_EIGHT = [
  { k: 'dot', p: [[0.46, 0.04], [0.54, 0.14]] },
  { k: 'level', p: [[0.24, 0.3], [0.4, 0.29], [0.56, 0.3]] },
  { k: 'upright', p: [[0.56, 0.3], [0.56, 0.62], [0.555, 0.94]] },
  { k: 'hook', p: [[0.555, 0.94], [0.5, 0.9], [0.44, 0.86]] },
  { k: 'rise', p: [[0.12, 0.6], [0.28, 0.52], [0.42, 0.44]] },
  { k: 'sweep left', p: [[0.42, 0.44], [0.34, 0.62], [0.16, 0.84]] },
  { k: 'short sweep', p: [[0.88, 0.34], [0.78, 0.44], [0.68, 0.52]] },
  { k: 'sweep right', p: [[0.64, 0.5], [0.78, 0.7], [0.96, 0.9]] },
];
const RN_EIGHT_BOX = 980, RN_EIGHT_T0 = 0.8, RN_EIGHT_EACH = 0.64, RN_EIGHT_RUN = 0.36;
// (back in the middle after the last stroke: the seal and the thorns are timed from here)
const RN_EIGHT_END = RN_EIGHT_T0 + 7 * RN_EIGHT_EACH + RN_EIGHT_RUN + 0.45;
const rnEightPts = (c, s) => { const P = []; for (let i = 0; i < s.p.length - 1; i++) for (let j = 0; j < 6; j++) { const f = j / 6; P.push({ x: c.x + (lerp(s.p[i][0], s.p[i + 1][0], f) - 0.5) * RN_EIGHT_BOX, y: c.y + (lerp(s.p[i][1], s.p[i + 1][1], f) - 0.5) * RN_EIGHT_BOX * 0.8, u: 0 }); } const e = s.p[s.p.length - 1]; P.push({ x: c.x + (e[0] - 0.5) * RN_EIGHT_BOX, y: c.y + (e[1] - 0.5) * RN_EIGHT_BOX * 0.8, u: 0 }); return P; };

// a person painted on the floor in a few strokes: the hunter's shadow, in ink, lying away from the light
function rnFigure(fx, c, o) {
  const at = (dx, dy) => ({ x: c.x + dx, y: c.y - dy * 2.2, u: 0 });
  const S = [
    [[0, 6], [1, 26], [0, 44]],          // body
    [[0, 44], [-9, 30], [-15, 16]],      // arm
    [[0, 44], [9, 32], [13, 18]],        // arm
    [[0, 6], [-6, -6], [-9, -20]],       // leg
    [[0, 6], [6, -6], [8, -20]],         // leg
  ];
  S.forEach((s, i) => fx.stroke(s.map(([x, y]) => at(x, y)), { w: i ? 2.4 : 3.6, press: false, ...o, wait: (o.wait || 0) + i * 0.02 }));
  fx.stroke([at(-3, 50), at(0, 54), at(3, 50)], { w: 5, press: false, ...o });   // head
}

Object.assign(RN_ACTS, {
  // 4. A short snap of the bound sword through half a circle, and a fan of drops spatters the gravel ahead, each a
  // small blot. A beat later the seal stamps the middle of the fan, and every blot bursts at once. The gaps between
  // blots are safe, and they're different every time.
  flick: {
    form: 1, name: 'Flicked Ink', line: 'A snap of the sword; a fan of blots on the gravel; the seal stamps the middle and every blot bursts.', dur: 3.2, breathe: 0.15,
    keys: [
      { t: 0, p: { ...RN_IDLE } },
      { t: 0.5, p: { crouch: 5, lean: 0.08, twist: 0.55, hyaw: 0.24, head: -0.04, turn: -0.16, hR: { f: 6, s: -16, u: -4 }, hL: { f: 4, s: -12, u: -8 }, wy: -2.3, wp: -0.25 } },
      { t: 0.72, p: { crouch: 4, lean: 0.16, twist: -0.55, hyaw: -0.24, head: 0.04, turn: 0.16, hR: { f: 22, s: 18, u: 4 }, hL: { f: 0, s: -16, u: -6 }, wy: 1.3, wp: 0.12 } },
      { t: 0.95, p: { crouch: 3.6, lean: 0.12, twist: -0.6, hR: { f: 18, s: 22, u: 0 }, hL: { f: 0, s: -16, u: -6 }, wy: 1.6, wp: -0.1 } },
      // he points the sword at the fan's middle, and the seal comes down there
      { t: 1.6, p: { crouch: 3, lean: 0.06, twist: -0.1, head: 0.02, hR: { f: 24, s: 4, u: 8 }, hL: { f: 2, s: -14, u: -6 }, wy: 0, wp: -0.15 } },
      { t: 3.2, p: { ...RN_IDLE } },
    ],
    ev: [
      [0.62, T => {
        T.blots = [];
        const from = T.tip();
        for (let i = 0; i < 9; i++) {
          const a = T.dir + (i / 8 - 0.5) * 2.0 + rand(-0.05, 0.05), r = (i % 2 ? rand(170, 290) : rand(80, 160)), q = { x: T.x + Math.cos(a) * r, y: T.y + Math.sin(a) * r };
          rnThrow(T.fx, from, q, rand(120, 200), rand(1.8, 2.4));
          T.blots.push(q);
        }
        T.fx.splash(from, 10, T.dir, 0.9, 0.7);
      }],
      // each blot is warned as it lands
      [1.1, T => { for (const q of T.blots) T.fx.warn(rnCircle(q, 36), 1.0); }],
      [1.7, T => T.fx.seal(rnAhead(T, 150), { size: 18 })],
      [2.1, T => { for (const q of T.blots) rnBurst(T.fx, q, 1); T.fx.scrap(rnAhead(T, 150), 5, 0.8); }],
    ],
  },

  // 5. A greed answer. He grinds the sword's point round and round in the gravel at his feet, and a wet pool spreads
  // round him in rings. Then he rips the sword up in one rising spiral, and the pool goes up as a ring of ink and
  // thorns. Safe outside the ring, or right against his feet in the eye.
  grind: {
    form: 1, name: 'Grinding the Ink', line: 'He grinds the point in the gravel and a pool spreads round him; then a rising spiral, and the pool goes up as a ring.', dur: 4.2, breathe: 0.1,
    keys: [
      { t: 0, p: { ...RN_IDLE } },
      { t: 0.4, p: { crouch: 5, lean: 0.16, head: -0.14, hR: { f: 10, s: 10, u: -10 }, hL: { f: 8, s: -8, u: -8 }, wy: 0.5, wp: -1.3 } },
      { t: 0.7, p: { crouch: 5.4, lean: 0.18, head: -0.16, twist: 0.1, hR: { f: 14, s: 4, u: -12 }, hL: { f: 8, s: -8, u: -8 }, wy: 0.2, wp: -1.32 } },
      { t: 1.0, p: { crouch: 5.2, lean: 0.17, head: -0.16, twist: -0.06, hR: { f: 8, s: 14, u: -12 }, wy: 0.7, wp: -1.32 } },
      { t: 1.3, p: { crouch: 5.6, lean: 0.19, head: -0.16, twist: 0.12, hR: { f: 15, s: 6, u: -12 }, wy: 0.25, wp: -1.34 } },
      { t: 1.6, p: { crouch: 5.4, lean: 0.18, head: -0.16, twist: -0.06, hR: { f: 8, s: 14, u: -12 }, wy: 0.7, wp: -1.34 } },
      { t: 1.9, p: { crouch: 6, lean: 0.2, head: -0.18, twist: 0.14, hR: { f: 14, s: 6, u: -12 }, wy: 0.3, wp: -1.36 } },
      { t: 2.2, p: { crouch: 7.6, lean: 0.24, head: -0.2, twist: 0.5, hR: { f: 4, s: 16, u: -12 }, wy: 1.2, wp: -1.1 } },
      // up in a spiral: one full turn, the sword ripped up over his head
      { t: 2.5, p: { crouch: 1, lean: -0.12, head: 0.24, twist: -0.4, spin: 6.28, hR: { f: 10, s: -2, u: 34 }, hL: { f: 4, s: -14, u: 4 }, wy: -0.4, wp: 1.35 } },
      { t: 2.9, p: { crouch: 2.4, lean: -0.04, head: 0.1, spin: 6.28, hR: { f: 14, s: 6, u: 20 }, wy: 0, wp: 0.8 } },
      { t: 4.2, p: { ...RN_IDLE, spin: 6.28 } },
    ],
    ev: [
      [0.5, T => { T.fx.warn(Shape.band(T.x, T.y, 0, TAU, 46, 150), 2.0); }],
      [0.55, T => { const p = T.tip(); T.fx.wash(T.x, T.y, 60, { life: 3.6, grow: 2, reach: 0.4 }); T.fx.ripple(p.x, p.y, { r0: 10, r1: 60, life: 1, n: 2 }); }],
      [1.1, T => { T.fx.wash(T.x, T.y, 105, { life: 3.4, grow: 2.5, reach: 0.5 }); T.fx.ripple(T.x, T.y, { r0: 20, r1: 110, life: 1.2, n: 3 }); }],
      [1.7, T => { T.fx.wash(T.x, T.y, 145, { life: 3.2, grow: 3, reach: 0.6 }); T.fx.ripple(T.x, T.y, { r0: 40, r1: 150, life: 1, n: 3 }); }],
      [2.25, T => { T.cut = []; }],
      // the ring goes up: spiral strokes rising off the pool, a ring of thorns, ink flung out and up
      [2.5, T => {
        const c = { x: T.x, y: T.y };
        for (let j = 0; j < 3; j++) { const pts = []; for (let k = 0; k <= 24; k++) { const f = k / 24, a = j * TAU / 3 + f * 2.6; pts.push({ x: c.x + Math.cos(a) * lerp(120, 90, f), y: c.y + Math.sin(a) * lerp(120, 90, f), u: 4 + f * 110 }); } T.fx.stroke(pts, { air: true, w: 6, wait: j * 0.04, write: 0.16, hold: 0.25, dry: 0.5 }); }
        const ring = []; for (let k = 0; k <= 40; k++) { const a = k / 40 * TAU; ring.push({ x: c.x + Math.cos(a) * 100, y: c.y + Math.sin(a) * 100 }); }
        T.fx.thorn(ring, { h: 44, w: 4.4, gap: 12, run: 0.12, life: 1 });
        for (let i = 0; i < 40; i++) { const a = rand(TAU), r = rand(60, 140), v = rand(60, 160); T.fx.drops.push({ x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r, u: 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vu: rand(220, 380), t: 0, r: rand(1, 2.2) }); }
      }],
      [2.85, T => { const P = T.cut || []; if (P.length > 2) T.fx.stroke(P, { air: true, w: 6, write: 0.05, hold: 0.2, dry: 0.5 }); }],
    ],
    each(T) { rnTrace(T, 'cut', T.t > 2.25 && T.t < 2.85); },
  },

  // 7. Without turning, he jams the pommel back into the gravel behind him. The seal stamps there and the ink it
  // presses out bursts in a short cone behind him. Fast; the warning shows from the moment his elbow goes back.
  behind: {
    form: 1, name: 'Seal Behind', line: 'Without turning, he jams the pommel back into the gravel; the seal stamps there and bursts behind him.', dur: 2.4, breathe: 0.2,
    keys: [
      { t: 0, p: { ...RN_IDLE } },
      // the elbow goes back, the blade turned up along his forearm
      { t: 0.22, p: { crouch: 3, lean: 0.06, twist: 0.3, hyaw: 0.1, head: 0.02, turn: 0.4, hR: { f: -2, s: 12, u: 8 }, hL: { f: 6, s: -10, u: -2 }, wy: 0.1, wp: 1.15 } },
      // driven back and down
      { t: 0.42, p: { crouch: 7, lean: -0.06, twist: 0.4, hyaw: 0.12, head: -0.06, turn: 0.5, hR: { f: -18, s: 8, u: -8 }, hL: { f: 6, s: -12, u: -6 }, wy: 0.05, wp: 1.3 } },
      { t: 1.1, p: { crouch: 6.4, lean: -0.04, twist: 0.36, turn: 0.46, hR: { f: -17, s: 8, u: -7 }, hL: { f: 6, s: -12, u: -6 }, wy: 0.05, wp: 1.3 } },
      { t: 2.4, p: { ...RN_IDLE } },
    ],
    ev: [
      [0.02, T => T.fx.warn(rnCone({ x: T.x, y: T.y }, T.dir + Math.PI, 1.5, 170), 0.62)],
      [0.2, T => T.fx.seal(rnAhead(T, -46), { size: 20 })],
      [0.6, T => {
        for (let i = 0; i < 9; i++) { const a = T.dir + Math.PI + (i / 8 - 0.5) * 1.4, r = rand(70, 160); rnBurst(T.fx, { x: T.x + Math.cos(a) * r, y: T.y + Math.sin(a) * r }, 0.8); }
        T.fx.splash({ ...rnAhead(T, -46), u: 4 }, 18, T.dir + Math.PI, 0.8, 1);
        T.fx.scrap({ ...rnAhead(T, -46), u: 6 }, 6, 1);
      }],
    ],
  },

  // 8. One big rising swing throws ink straight up out of sight. It comes down over 2 seconds as single heavy drops,
  // each landing where the hunter is at that moment: a circle fills, and the drop lands when it's full. Keep moving,
  // and not in a straight line.
  rain: {
    form: 1, name: 'Ink Rain', line: 'A rising swing throws ink out of sight; it comes back down as heavy drops on wherever you are.', dur: 4.6, breathe: 0.15,
    keys: [
      { t: 0, p: { ...RN_IDLE } },
      { t: 0.6, p: { ...RN_TRAIL, crouch: 8 } },
      { t: 0.86, p: { crouch: 0.6, lean: -0.18, twist: -0.2, head: 0.34, hR: { f: 8, s: 0, u: 36 }, hL: { f: 2, s: -14, u: 0 }, wy: -0.2, wp: 1.45 } },
      { t: 1.4, p: { crouch: 1, lean: -0.14, head: 0.3, hR: { f: 8, s: 2, u: 34 }, wy: -0.2, wp: 1.4 } },
      // he lowers it and watches the sky
      { t: 2.2, p: { crouch: 2, lean: -0.06, head: 0.22, hR: { f: 12, s: 10, u: 0 }, hL: { f: 2, s: -12, u: -6 }, wy: 0.9, wp: -0.5 } },
      { t: 4.6, p: { ...RN_IDLE } },
    ],
    ev: [
      [0.62, T => { T.cut = []; }],
      [0.88, T => {
        const P = T.cut || []; if (P.length > 2) T.fx.stroke(P, { air: true, w: 6, write: 0.05, hold: 0.2, dry: 0.4 });
        const p = T.tip(); for (let i = 0; i < 30; i++) T.fx.drops.push({ x: p.x + rand(-10, 10), y: p.y + rand(-10, 10), u: p.u, vx: rand(-30, 30), vy: rand(-30, 30), vu: rand(700, 900), t: 0, r: rand(1.2, 2.4) });
      }],
      // the drops: each aimed at the hunter as it starts to fall, warned for 0.55 s
      ...Array.from({ length: 10 }, (_, i) => [1.5 + i * 0.22, T => {
        const q = rnPrey(T, 1.5 + i * 0.22), fall = 0.55;
        T.fx.warn(rnCircle(q, 44), fall);
        T.fx.drops.push({ x: q.x, y: q.y, u: 410 * fall * fall, vx: 0, vy: 0, vu: 0, t: 0, r: 2.6, big: 1 });
        T.fx.after(fall, () => { rnBurst(T.fx, q, 1.1); T.fx.ripple(q.x, q.y, { r0: 10, r1: 44, life: 0.6 }); });
      }]),
    ],
    each(T) { rnTrace(T, 'cut', T.t > 0.62 && T.t < 0.88); },
  },

  // 9. The showpiece of form 1, from 80%. He writes the character for "eternity" across the whole courtyard: its
  // eight strokes are the eight basic strokes of the brush, written in order. For each one he dashes to where it
  // starts and runs it with the sword's point in the gravel. Each stroke's lane shows before he runs it and stays.
  // Then the seal in the middle, and every stroke stands up as thorns at once. The gaps between strokes are where you
  // live, and the order never changes, so it's a dance you can learn.
  eight: {
    form: 1, name: 'The Eight Strokes', line: 'He writes one giant character across the whole court, stroke by stroke at a run; the seal, and it all stands up.', dur: RN_EIGHT_END + 2.33, breathe: 0.1,
    keys: [
      { t: 0, p: { ...RN_IDLE } },
      { t: 0.5, p: { ...RN_TRAIL, crouch: 7, gnd: RN_GLIDE } },
      { t: RN_EIGHT_END - 0.27, p: { ...RN_TRAIL, crouch: 7.4, lean: 0.34, gnd: RN_GLIDE } },
      // the seal: back in the middle, the pommel driven down
      { t: RN_EIGHT_END + 0.03, p: { crouch: 5, lean: 0.1, head: -0.08, hR: { f: 12, s: 4, u: 16 }, hL: { f: 10, s: -4, u: 12 }, wy: 0, wp: 1.4 } },
      { t: RN_EIGHT_END + 0.33, p: { crouch: 9, lean: 0.34, head: -0.16, hR: { f: 18, s: 3, u: -6 }, hL: { f: 16, s: -3, u: -9 }, wy: 0, wp: 1.45 } },
      { t: RN_EIGHT_END + 1.03, p: { crouch: 8, lean: 0.28, head: -0.12, hR: { f: 18, s: 3, u: -4 }, hL: { f: 16, s: -3, u: -7 }, wy: 0, wp: 1.45 } },
      { t: RN_EIGHT_END + 2.33, p: { ...RN_IDLE } },
    ],
    // where he is: running each stroke at an even speed, and between strokes on a curve that leaves one stroke at the
    // speed and heading he ran it and meets the next already moving its way (so nothing starts or stops dead)
    at(T, t) {
      const c = T.home, S = T.eight || (T.eight = RN_EIGHT.map(s => rnEightPts(c, s))), R = RN_EIGHT_RUN, E = RN_EIGHT_EACH, gap = E - R;
      const vel = (P, end) => { const a = end ? P[P.length - 2] : P[0], b = end ? P[P.length - 1] : P[1], L = rnLen(P) / R, d = Math.hypot(b.x - a.x, b.y - a.y) || 1; return { x: (b.x - a.x) / d * L, y: (b.y - a.y) / d * L }; };
      const hermite = (p0, v0, p1, v1, dur, k) => {
        const k2 = k * k, k3 = k2 * k, h00 = 2 * k3 - 3 * k2 + 1, h10 = k3 - 2 * k2 + k, h01 = -2 * k3 + 3 * k2, h11 = k3 - k2;
        const g00 = 6 * k2 - 6 * k, g10 = 3 * k2 - 4 * k + 1, g01 = -6 * k2 + 6 * k, g11 = 3 * k2 - 2 * k;
        const x = h00 * p0.x + h10 * v0.x * dur + h01 * p1.x + h11 * v1.x * dur, y = h00 * p0.y + h10 * v0.y * dur + h01 * p1.y + h11 * v1.y * dur;
        const dx = g00 * p0.x + g10 * v0.x * dur + g01 * p1.x + g11 * v1.x * dur, dy = g00 * p0.y + g10 * v0.y * dur + g01 * p1.y + g11 * v1.y * dur;
        return { x, y, ang: Math.hypot(dx, dy) > 1e-3 ? Math.atan2(dy, dx) : undefined };
      };
      const zero = { x: 0, y: 0 }, t00 = RN_EIGHT_T0 - 0.42;
      if (t < t00) return null;
      for (let i = 0; i < 8; i++) {
        const t0 = RN_EIGHT_T0 + i * E, P = S[i];
        if (t < t0) { const from = i ? S[i - 1][S[i - 1].length - 1] : c, d0 = i ? gap : 0.42; const k = ease5(clamp((t - (t0 - d0)) / d0, 0, 1)), dash = Math.atan2(P[0].y - from.y, P[0].x - from.x);
          const mixA = (a, b, w) => a + ((((b - a) % TAU) + TAU * 1.5) % TAU - Math.PI) * w, inA = i ? rnRun(S[i - 1], 1).ang : T.dir, outA = rnRun(P, 0.02).ang;
          // (he turns from the stroke he finished, through the dash, to face along the next stroke as he gets there)
          const ang = k < 0.5 ? mixA(inA, dash, smooth(k * 2)) : mixA(dash, outA, smooth(k * 2 - 1));
          return { x: lerp(from.x, P[0].x, k), y: lerp(from.y, P[0].y, k), ang }; }
        if (t < t0 + R) { const q = rnRun(P, ease5((t - t0) / R)); return q; }
        if (i === 7) { const e = P[P.length - 1], k = ease5(clamp((t - t0 - R) / 0.45, 0, 1)); return k < 1 ? { x: lerp(e.x, c.x, k), y: lerp(e.y, c.y, k), ang: Math.atan2(c.y - e.y, c.x - e.x) } : { x: c.x, y: c.y, ang: T.dir }; }
      }
      return null;
    },
    ev: [
      [0.05, T => { T.eight = null; }],
      ...RN_EIGHT.map((s, i) => [RN_EIGHT_T0 + i * RN_EIGHT_EACH - 0.45, T => {
        const P = T.eight[i], end = (RN_EIGHT_END + 0.73) - (RN_EIGHT_T0 + i * RN_EIGHT_EACH - 0.45);
        for (let j = 0; j + 1 < P.length; j++) { const a = P[j], b = P[j + 1]; T.fx.warn(rnLane(a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), Math.hypot(b.x - a.x, b.y - a.y) + 4, s.k === 'dot' ? 70 : 52), end); }
        T.fx.after(0.45, () => { T.fx.stroke(P, { w: s.k === 'dot' ? 16 : 11, press: s.k === 'dot' || s.k === 'upright', write: RN_EIGHT_RUN, pace: rnInvEase5, hold: (RN_EIGHT_END + 0.73) - (RN_EIGHT_T0 + i * RN_EIGHT_EACH) - RN_EIGHT_RUN + 0.3, dry: 1, rest: 2 }); T.fx.splash({ ...P[0], u: 4 }, 5, T.ang, 0.8, 0.5); });
      }]),
      [RN_EIGHT_END + 0.33, T => T.fx.seal({ x: T.x + Math.cos(T.dir) * 30, y: T.y + Math.sin(T.dir) * 30 }, { size: 24, life: 3 })],
      [(RN_EIGHT_END + 0.73), T => { T.eight.forEach((P, i) => T.fx.thorn(P, { h: 40, w: 4.6, gap: 14, run: 0.12, life: 1.1 })); T.fx.scrap({ x: T.x, y: T.y, u: 8 }, 8, 1); }],
    ],
  },

  // 14. He lunges, and his body smears into one brushstroke that zig-zags across the court in three legs faster than
  // anything else in the fight. He re-forms out of the ink at its end, and the stroke stands up behind him. All three
  // legs show at once before he goes.
  smear: {
    form: 1, name: 'Becoming the Stroke', line: 'His body smears into one brushstroke that zig-zags across the court; he re-forms at its end and it stands up.', dur: 3.6, breathe: 0.1,
    keys: [
      { t: 0, p: { ...RN_IDLE } },
      { t: 0.6, p: { ...RN_TRAIL, crouch: 8.4, lean: 0.36, head: -0.12 } },
      { t: 0.7, p: { ...RN_TRAIL, crouch: 6, lean: 0.5, twist: 0.3 } },
      { t: 1.25, p: { ...RN_TRAIL, crouch: 6, lean: 0.5, twist: 0.3 } },
      // re-formed: low, the sword out to his right, the cut already done
      { t: 1.4, p: { crouch: 8.6, lean: 0.3, twist: -0.62, hyaw: -0.26, turn: 0.18, hR: { f: 24, s: 27, u: 3 }, hL: { f: -4, s: -19, u: -8 }, wy: 1.62, wp: 0.06 } },
      { t: 2.3, p: { crouch: 7.6, lean: 0.24, twist: -0.56, turn: 0.16, hR: { f: 24, s: 26, u: 4 }, hL: { f: -4, s: -19, u: -8 }, wy: 1.6, wp: 0.04 } },
      { t: 3.6, p: { ...RN_IDLE } },
    ],
    at(T, t) {
      const P = T.zig; if (!P || t < 0.7) return null;
      const f = clamp((t - 0.7) / 0.55, 0, 1), q = rnRun(P, f);
      return t < 1.25 ? q : { ...P[P.length - 1], ang: T.endAng };
    },
    ev: [
      [0.02, T => {
        const c = { x: T.x, y: T.y }, A = (f, s) => ({ x: c.x + Math.cos(T.dir) * f - Math.sin(T.dir) * s, y: c.y + Math.sin(T.dir) * f + Math.cos(T.dir) * s });
        const K = [A(0, 0), A(240, 170), A(420, -170), A(620, 40)], P = [];
        for (let i = 0; i < 3; i++) P.push(...rnLine(K[i], K[i + 1], 12).slice(i ? 1 : 0));
        T.zig = P; T.endAng = Math.atan2(K[3].y - K[2].y, K[3].x - K[2].x);
        for (let i = 0; i < 3; i++) { const a = K[i], b = K[i + 1]; T.fx.warn(rnLane(a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), Math.hypot(b.x - a.x, b.y - a.y), 56), 2.0); }
      }],
      // gone into the stroke: the ink of him, at waist height, and its mark on the floor under it
      [0.7, T => {
        T.fx.stroke(T.zig.map(p => ({ ...p, u: 34 })), { air: true, w: 13, write: 0.55, hold: 0.15, dry: 0.5 });
        T.fx.stroke(T.zig, { w: 8, write: 0.55, hold: 0.9, dry: 1, rest: 2 });
        T.fx.wisp({ x: T.x, y: T.y, u: 30 }, 8);
      }],
      [1.25, T => { const e = T.zig[T.zig.length - 1]; T.fx.splash({ ...e, u: 30 }, 24, T.endAng, 1, 1); T.fx.wisp({ ...e, u: 30 }, 6); T.fx.wash(e.x, e.y, 30 * AU, { life: 2.4, grow: 8 }); }],
      // (his feet are set under him where he re-forms, while he can't be seen)
      [1.262, T => { if (T.rig.feet) T.rig.feet.reset(); }],
      [2.0, T => { T.fx.thorn(T.zig, { h: 44, w: 4.6, gap: 13, run: 0.25, life: 1 }); }],
    ],
    each(T) {
      // smeared out of sight for the run, never popped: he thins into the ink and thickens back out of it
      const t = T.t; T.alpha = t < 0.62 ? 1 : t < 0.72 ? 1 - (t - 0.62) / 0.1 : t < 1.28 ? 0 : t < 1.46 ? (t - 1.28) / 0.18 : 1;
      if (t > 0.7 && t < 1.25 && (T.smk = (T.smk || 0) + STEP) > 0.04) { T.smk = 0; T.fx.wisp({ x: T.x, y: T.y, u: 30 }, 2); }
    },
  },

  // 15. He flicks the sword at the hunter, and the hunter's own shadow turns to wet ink: for 2 seconds, everywhere it
  // falls it stays painted on the gravel, a trail of the hunter's own figure. Then his seal, and every one bursts.
  shadow: {
    form: 1, name: 'Your Shadow in Ink', line: 'A flick at you, and your own shadow turns to ink: it stays painted wherever you go, then every copy bursts.', dur: 4.8, breathe: 0.15,
    keys: [
      { t: 0, p: { ...RN_IDLE } },
      { t: 0.45, p: { crouch: 4, lean: 0.04, twist: 0.45, hyaw: 0.2, head: 0.04, turn: -0.2, hR: { f: 4, s: -12, u: 10 }, hL: { f: 4, s: -12, u: -6 }, wy: -1.9, wp: 0.3 } },
      { t: 0.62, p: { crouch: 3.4, lean: 0.12, twist: -0.4, hyaw: -0.2, head: 0.08, turn: 0.2, hR: { f: 24, s: 10, u: 8 }, hL: { f: 0, s: -16, u: -6 }, wy: 0.5, wp: 0.1 } },
      { t: 1.2, p: { crouch: 2.6, lean: 0.04, twist: -0.2, head: 0.06, turn: 0.3, hR: { f: 18, s: 12, u: 0 }, hL: { f: 0, s: -14, u: -6 }, wy: 0.8, wp: -0.3 } },
      // the seal, down on the gravel in front of him; he watches you
      { t: 2.9, p: { crouch: 5, lean: 0.1, head: -0.04, hR: { f: 12, s: 4, u: 16 }, hL: { f: 10, s: -4, u: 12 }, wy: 0, wp: 1.4 } },
      { t: 3.15, p: { crouch: 8.4, lean: 0.3, head: -0.1, hR: { f: 18, s: 3, u: -6 }, hL: { f: 16, s: -3, u: -9 }, wy: 0, wp: 1.45 } },
      { t: 4.8, p: { ...RN_IDLE } },
    ],
    ev: [
      [0.62, T => { rnThrow(T.fx, T.tip(), rnPrey(T, 0.62), 120, 2.2); }],
      ...Array.from({ length: 8 }, (_, i) => [0.95 + i * 0.28, T => {
        const q = rnPrey(T, 0.95 + i * 0.28);
        rnFigure(T.fx, q, { write: 0.08, hold: 3.45 - (0.95 + i * 0.28), dry: 0.8, rest: 1.5 });
        T.fx.warn(rnCircle({ x: q.x, y: q.y - 20 }, 42), 3.45 - (0.95 + i * 0.28));
        (T.figs = T.figs || []).push(q);
      }]),
      [0.1, T => { T.figs = []; }],
      [3.05, T => T.fx.seal(rnAhead(T, 40), { size: 20 })],
      [3.45, T => { for (const q of T.figs) { rnBurst(T.fx, { x: q.x, y: q.y - 20 }, 1); } }],
    ],
    // in the viewer, a stand-in for the hunter walks the path his shadow is painted along
    each(T) { if (T.marker !== false && typeof RnStage !== 'undefined' && G.state === 'ronin') { const q = rnPrey(T, T.t); (T.fx.prey = q); } },
  },
});

// the viewer's stand-in for the hunter: a small violet ring on the gravel (the hunter's own colour), drawn under him
{
  const ground = RnFx.prototype.ground;
  RnFx.prototype.ground = function (g) {
    ground.call(this, g);
    const q = this.prey; if (!q || !['rain', 'shadow'].includes(this.T.id)) return;
    const L = PixLayer.begin(g), [X, Y] = rnScr(q.x, q.y), r = 9;
    for (let k = 0; k < 40; k++) { const a = k / 40 * TAU; L.dot(Math.round(X + Math.cos(a) * r), Math.round(Y + Math.sin(a) * r * TILT), PK('#8a6cff')); }
    L.end();
  };
  const clear = RnFx.prototype.clear;
  RnFx.prototype.clear = function () { clear.call(this); this.prey = null; };
}
// Ink Rain's stand-in too
{
  const each0 = RN_ACTS.rain.each;
  RN_ACTS.rain.each = function (T) { each0(T); if (typeof RnStage !== 'undefined' && G.state === 'ronin') T.fx.prey = rnPrey(T, T.t); };
}

// ---- combos (plan 19 section 6, number 10): one move cut short and run straight into the next, from wherever the
// first left him. The second move's poses, events and hooks are carried into the first one's frame (where it ended
// and which way it turned him), so its warnings land where he really is.
function rnChain(a, b, cut, name) {
  const A = RN_ACTS[a], B = RN_ACTS[b], FA = rnFulls(A), keep = A.keys.filter(k => k.t <= cut), last = FA[keep.length - 1];
  const F = last.f || 0, S = last.s || 0, sg = last.spin || 0, c = Math.cos(sg), n = Math.sin(sg);
  const keys = keep.map(k => ({ t: k.t, p: { ...k.p } }));
  for (const k of B.keys) {
    if (k.t === 0) continue;
    const f = k.p.f || 0, s = k.p.s || 0;
    keys.push({ t: cut + k.t, p: { ...k.p, f: F + f * c - s * n, s: S + f * n + s * c, spin: sg + (k.p.spin || 0) } });
  }
  // (b's events see b's own frame: its start point and its facing)
  const inB = fn => T => { const ob = T.base, od = T.dir; T.base = T.bBase; T.dir = od + sg; try { fn(T); } finally { T.base = ob; T.dir = od; } };
  const ev = [...(A.ev || []).filter(([t]) => t <= cut), [cut - 0.001, T => { T.bBase = T.point(F, S); }], ...(B.ev || []).map(([t, fn]) => [cut + t, inB(fn)])];
  return {
    form: 1, name, line: `${A.name} into ${B.name}.`, dur: cut + B.dur, breathe: A.breathe, keys, ev,
    each(T) { if (T.t < cut) { if (A.each) A.each(T); } else if (B.each) { const t = T.t; T.t = t - cut; inB(B.each)(T); T.t = t; } },
    z(T, t) { return t < cut ? (A.z ? A.z(T, t) : 0) : (B.z ? B.z(T, t - cut) : 0); },
  };
}
Object.assign(RN_ACTS, {
  combo1: rnChain('stride', 'ichi', 2.0, 'Ink Stride, then The Single Line'),
  combo2: rnChain('flick', 'plant', 2.3, 'Flicked Ink, then The Planted Brush'),
  combo3: rnChain('scroll', 'rain', 3.6, 'The Blank Scroll, then Ink Rain'),
});

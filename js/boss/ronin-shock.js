'use strict';
// The Ronin General's shock moves (plan 19 section 6b): moves that use the courtyard itself, so the room turns out to be
// part of his writing. The Ink Well (he sinks into his own ink and comes up out of a well), The Raked Garden (his rush
// floods the rake's grooves across the court) and The Blank Scroll (he writes on the hanging scroll from across the
// court, and its ink pours down into the court).

// ---- more ink for the kit: ripples on wet ink, a well's water swelling, and the vermilion seal
Object.assign(RnFx.prototype, {
  // rings spreading on wet ink round (x, y), from r0 to r1 over life
  ripple(x, y, o = {}) { (this.ripples = this.ripples || []).push({ x, y, t: -(o.wait || 0), life: o.life || 1, r0: o.r0 || 6, r1: o.r1 || 60, n: o.n || 1 }); },
  // a well's water heaving up into a dark glossy dome
  swell(x, y, o = {}) { (this.swells = this.swells || []).push({ x, y, t: -(o.wait || 0), life: o.life || 1.2, r: o.r || 40, seed: rand(1e5) }); },
  // his seal pressed down at p: block, print and the ink squeezed out (ronin-ink.js InkSeal)
  seal(p, o = {}) { const [X, Y] = rnScr(p.x, p.y); (this.seals = this.seals || []).push({ t: -(o.wait || 0), life: o.life || 2.4, ink: new InkSeal(Math.round(X), Math.round(Y), { size: o.size || 20, seed: Math.floor(rand(1e5)) + 1 }) }); },
});
{
  const P = RnFx.prototype, step = P.step, ground = P.ground, clear = P.clear;
  P.clear = function () { clear.call(this); this.ripples = []; this.swells = []; this.seals = []; };
  P.step = function (dt) {
    step.call(this, dt);
    for (const k of ['ripples', 'swells', 'seals']) { const A = this[k] || []; for (const q of A) q.t += dt; this[k] = A.filter(q => q.t < q.life); }
  };
  P.ground = function (g) {
    ground.call(this, g);
    const L = PixLayer.begin(g), S = rnSink(L);
    for (const q of this.swells || []) if (q.t >= 0) rnSwellDraw(L, q);
    for (const q of this.ripples || []) if (q.t >= 0) rnRippleDraw(L, q);
    for (const q of this.seals || []) if (q.t >= 0) q.ink.render(S, q.t);
    L.end();
  };
}
// a ripple: thin rings of shine on the black, wobbly, thinning out to nothing as they spread (no fade)
function rnRippleDraw(L, q) {
  const [X, Y] = rnScr(q.x, q.y);
  for (let i = 0; i < q.n; i++) {
    const f = (q.t / q.life) - i * 0.22; if (f <= 0 || f >= 1) continue;
    const e = 1 - Math.pow(1 - f, 2), r = lerp(q.r0, q.r1, e) * ART_S, ry = r * TILT, n = Math.ceil(r * 7);
    for (let k = 0; k < n; k++) {
      const a = k / n * TAU, w = 1 + 0.06 * Math.sin(a * 3 + q.x), x = Math.round(X + Math.cos(a) * r * w), y = Math.round(Y + Math.sin(a) * ry * w);
      if (ihash(x, y, 7 + i) < f * 1.1) continue;
      const back = Math.sin(a) < 0;   // the far side of a ring catches the light, the near side is a dark trough
      L.dot(x, y, back ? INK_C[6] : INK_C[0]);
      if (!back && ihash(x, y, 9) < 0.5) L.dot(x, y + 1, INK_C[2]);
    }
  }
}
// the water in a well heaving up: a black dome with a hard highlight, rings of shine round its foot
function rnSwellDraw(L, q) {
  const [X, Y] = rnScr(q.x, q.y), f = clamp(q.t / q.life, 0, 1), up = Math.sin(f * Math.PI * 0.5), r = q.r * ART_S * (0.55 + 0.45 * up), h = 3 + up * 9, ry = r * TILT;
  for (let y = Math.floor(-ry - h); y <= Math.ceil(ry); y++) for (let x = Math.floor(-r); x <= Math.ceil(r); x++) {
    const nx = x / r, base = (y + h * (1 - nx * nx)) / ry;
    if (nx * nx + Math.max(0, y / ry) ** 2 > 1 || y < -h * (1 - nx * nx) - 1 - (1 - nx * nx) * 2 * up) continue;
    const top = y < 0 ? -y / (h + 2) : 0, lit = top - Math.abs(nx + 0.3) * 0.6;
    L.dot(Math.round(X + x), Math.round(Y + y), lit > 0.55 && Math.abs(nx + 0.3) < 0.18 ? INK_C[6] : lit > 0.35 ? INK_C[3] : base > 0.7 ? INK_C[0] : INK_C[1]);
  }
}

// the court's wells, nearest first to a point
const rnWellNear = p => RN_WELLS.map(([x, y]) => ({ x, y })).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
// the middle of groove n of the rake, at world x, as a world point
function rnGroove(n, x) { const X = x * ART_S, Y = 7 * (n + 0.05) - 5 * Math.sin(X * 0.045 + 0.7) - 3 * Math.sin(X * 0.017); return { x, y: Y / (TILT * ART_S) }; }
const rnGrooveAt = (x, y) => Math.floor(rnRakeV(x * ART_S, y * TILT * ART_S));
const ease = t => t * t * (3 - 2 * t);

// poses
const RN_DOWN = { crouch: 6, lean: 0.12, head: -0.1, hR: { f: 15, s: 3, u: 6 }, hL: { f: 14, s: -2, u: 3 }, wy: 0, wp: -1.48 };
const RN_RISE = { crouch: 2, lean: -0.12, twist: -0.5, hyaw: -0.2, head: 0.24, turn: 0.06, hR: { f: 16, s: -2, u: 30 }, hL: { f: 6, s: -16, u: -2 }, wy: -0.9, wp: 1.25 };

Object.assign(RN_ACTS, {
  // He sets the bound sword point-down at his feet like a brush in an inkstone; ink floods out round him and he sinks
  // straight down into it, still and upright, the hat last, the ink closing over him in rings. The court goes quiet.
  // Then the well nearest the hunter heaves: its water swells up into a black dome, and he comes up out of it in a
  // rising cut, throwing the well's ink up in a column that falls back round the well in a ring. Read the well that
  // swells (red circle), then stand right by it, inside the ring the column falls in, or far away.
  well: {
    form: 1, name: 'The Ink Well', line: 'He sinks into his own ink and comes up out of the well nearest you, throwing its ink up in a column.', dur: 4.8, breathe: 0.1,
    keys: [
      { t: 0, p: { ...RN_IDLE } },
      { t: 0.45, p: { crouch: 3.6, lean: 0.06, head: 0.06, hR: { f: 16, s: 3, u: 12 }, hL: { f: 15, s: -2, u: 8 }, wy: 0, wp: -1.36 } },
      { t: 0.7, p: { ...RN_DOWN } },
      { t: 1.0, p: { ...RN_DOWN, crouch: 4, lean: 0.04, head: -0.2 } },
      { t: 1.9, p: { ...RN_DOWN, crouch: 3.4, lean: 0.02, head: -0.22 } },
      // under: he turns to come up in the cut
      { t: 2.5, p: { ...RN_DOWN, crouch: 7, lean: 0.2, head: 0.1, twist: 0.4, hR: { f: 6, s: 14, u: -8 }, wp: -0.5 } },
      { t: 2.66, p: { ...RN_RISE } },
      { t: 2.95, p: { ...RN_RISE, crouch: 1, hR: { f: 14, s: -4, u: 32 }, wp: 1.32 } },
      { t: 3.5, p: { ...RN_RISE, crouch: 3.4, lean: 0.06, head: 0.06, hR: { f: 18, s: 6, u: 10 }, wy: -0.3, wp: 0.2 } },
      { t: 4.8, p: { ...RN_IDLE } },
    ],
    // how far under the floor he is: down slowly, gone, up fast, a small hop out of the water
    z(T, t) {
      if (t < 1.0) return 0;
      if (t < 2.0) return -150 * ease((t - 1.0) / 1.0);
      if (t < 2.55) return -150;
      // up out of the water in one motion, carried a little above the floor, and down onto it
      if (t < 2.85) return -150 + 176 * (1 - Math.pow(1 - (t - 2.55) / 0.3, 3));
      if (t < 3.1) return 26 * (1 - ease((t - 2.85) / 0.25));
      return 0;
    },
    ev: [
      [0.72, T => {
        const p = { x: T.x, y: T.y };
        T.fx.wash(p.x, p.y, 46 * AU, { life: 2.8, grow: 6, reach: 0.4 });
        T.fx.splash({ ...p, u: 4 }, 10, 0, Math.PI, 0.5);
        T.fx.ripple(p.x, p.y, { r0: 18, r1: 70, life: 1.2, n: 1 });
      }],
      [1.2, T => T.fx.ripple(T.x, T.y, { r0: 14, r1: 76, life: 1.4, n: 3 })],
      [1.9, T => { T.fx.ripple(T.x, T.y, { r0: 6, r1: 40, life: 1.2, n: 2 }); T.fx.wisp({ x: T.x, y: T.y, u: 2 }, 4); }],
      [2.0, T => { T.alpha = 0; T.r = 0; }],
      // the well heaves: the one nearest the hunter (in the viewer, the one he faces)
      [2.0, T => {
        const w = (T.well = rnWellNear(G.player && !G.player.absent ? G.player : rnAhead(T, 600)));
        T.fx.warn(rnCircle(w, 120), 0.7);
        T.fx.swell(w.x, w.y, { life: 0.6, r: 46 });
        T.fx.ripple(w.x, w.y, { r0: 30, r1: 110, life: 0.7, n: 3 });
        T.fx.wisp({ ...w, u: 4 }, 6);
      }],
      // he moves under the floor to it
      [2.3, T => { const w = T.well; T.base = { x: w.x - Math.cos(T.dir) * 0, y: w.y }; T.rig.reset(w.x, w.y, T.dir); T.x = w.x; T.y = w.y; }],
      // up: the column of ink, the circle bursts
      [2.6, T => {
        const w = T.well; T.alpha = 1; T.r = 26;
        for (let i = 0; i < 70; i++) { const a = rand(TAU), v = rand(30, 160); T.fx.drops.push({ x: w.x + Math.cos(a) * 10, y: w.y + Math.sin(a) * 10, u: 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vu: rand(300, 560), t: 0, r: rand(1, 2.6) }); }
        T.fx.splash({ ...w, u: 10 }, 24, 0, Math.PI, 0.9);
        // the jet itself: three thick strokes thrown straight up out of the water, leaning apart a little
        for (let j = 0; j < 3; j++) { const lx = (j - 1) * 0.5, pts = []; for (let k = 0; k <= 12; k++) { const f = k / 12; pts.push({ x: w.x + (j - 1) * 6 + lx * f * 40 + Math.sin(f * 5 + j) * 3, y: w.y + (j - 1) * 3, u: 6 + f * (210 + j * 30) }); } T.fx.stroke(pts, { air: true, w: [9, 13, 8][j], wait: j * 0.03, write: 0.12, hold: 0.25, dry: 0.4 }); }
        T.fx.wash(w.x, w.y, 70 * AU, { life: 3.2, grow: 9, reach: 0.5 });
        T.fx.ripple(w.x, w.y, { r0: 30, r1: 150, life: 1, n: 2 });
        T.fx.scrap({ ...w, u: 40 }, 6, 1);
        // the column comes down round the well a beat later: a ring, the middle safe
        T.fx.warn(Shape.band(w.x, w.y, 0, TAU, 110, 220), 1.15);
      }],
      [2.62, T => { T.cut = []; }],
      [2.92, T => { const P = T.cut || []; if (P.length > 2) T.fx.stroke(P, { air: true, w: 6, write: 0.05, hold: 0.25, dry: 0.5 }); }],
      [3.7, T => { const w = T.well; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + rand(0.2), r = rand(120, 210); T.fx.wash(w.x + Math.cos(a) * r, w.y + Math.sin(a) * r, rand(10, 18) * AU, { wait: rand(0.06), life: 2.6, grow: 9, reach: 0.4 }); } }],
    ],
    each(T) { rnTrace(T, 'cut', T.t > 2.62 && T.t < 2.92); },
  },

  // He runs the bound sword's point through the gravel in one rush straight across the grooves of the rake. Every
  // fourth groove he crosses drinks the ink and carries it away to both walls, racing out along the waves of the rake:
  // the whole court is ruled in black lines. He turns and stamps his seal on his own line, and every inked groove
  // stands up as thorns, from his line outward. Live in the dry grooves between, which are wide enough for you.
  rake: {
    form: 1, name: 'The Raked Garden', line: 'One rush across the rake; the ink runs out along the grooves to both walls and the whole court stands up in rows of thorns.', dur: 4.4, breathe: 0.15,
    keys: [
      { t: 0, p: { ...RN_IDLE } },
      { t: 0.5, p: { ...RN_TRAIL } },
      { t: 0.85, p: { ...RN_TRAIL, crouch: 7.8, lean: 0.3, head: -0.1 } },
      { t: 1.25, p: { ...RN_TRAIL, f: 250, crouch: 6.4, lean: 0.4, twist: 0.36, gnd: RN_GLIDE } },
      { t: 1.42, p: { ...RN_TRAIL, f: 262, crouch: 8.4, lean: 0.12, twist: 0.3, spin: 0.4, gnd: RN_GLIDE } },
      // he turns back to his line and stamps the pommel down on it
      { t: 2.1, p: { f: 262, spin: 3.1, crouch: 5, lean: 0.1, twist: 0.1, head: -0.08, hR: { f: 12, s: 4, u: 16 }, hL: { f: 10, s: -4, u: 12 }, wy: 0, wp: 1.4 } },
      { t: 2.36, p: { f: 262, spin: 3.1, crouch: 9, lean: 0.34, head: -0.16, hR: { f: 18, s: 3, u: -6 }, hL: { f: 16, s: -3, u: -9 }, wy: 0, wp: 1.45 } },
      { t: 3.0, p: { f: 262, spin: 3.1, crouch: 8, lean: 0.28, head: -0.12, hR: { f: 18, s: 3, u: -4 }, hL: { f: 16, s: -3, u: -7 }, wy: 0, wp: 1.45 } },
      { t: 4.4, p: { ...RN_IDLE, f: 262, spin: 3.1 } },
    ],
    ev: [
      [0.02, T => { const a = T.at(-20, 22); T.fx.warn(rnLane(a.x, a.y, T.dir, 540, 44), 1.4); }],
      [0.6, T => { const p = T.tip(); T.fx.wash(p.x, p.y, 14 * AU, { life: 2.4, grow: 5 }); }],
      // the line he runs, written in under the sword's end as he goes; each fourth groove floods the moment he crosses it
      [0.95, T => {
        const R = rnTrack(T, 0.95, 1.42, 30, 22), P = R.pts; T.trace = P; if (P.length < 3) return;
        T.fx.stroke(P, { w: 9, times: R.times, hold: 1.4, dry: 1.2 });
        const seen = new Set(), xs = [];
        P.forEach((p, i) => { const n = rnGrooveAt(p.x, p.y); if (n % 4 === 0 && !seen.has(n)) { seen.add(n); xs.push([n, p.x, R.times[i]]); } });
        T.rows = [];
        for (const [n, x0, at] of xs) for (const s of [-1, 1]) {
          const pts = [], end = s < 0 ? 8 : RN_COURT.W - 8;
          for (let x = x0; s < 0 ? x >= end : x <= end; x += s * 18) pts.push({ ...rnGroove(n, x), u: 0 });
          if (pts.length < 3) continue;
          const run = Math.abs(end - x0) / 1300, wet = 2.1 + 0.47 - at - run;
          // the ink racing along it, and the warning laid along it as it goes
          T.fx.after(at, () => {
            T.fx.stroke(pts, { w: 4.2, write: run, hold: wet, dry: 0.9, rest: 2 });
            for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1]; T.fx.warn(rnLane(a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), Math.hypot(b.x - a.x, b.y - a.y) + 2, 24), 1.83 - at); }
          });
          T.rows.push(pts);
        }
      }],
      // the seal, stamped on his own line
      [1.96, T => T.fx.seal({ x: T.x + Math.cos(T.ang) * 26, y: T.y + Math.sin(T.ang) * 26 }, { size: 22, life: 2.6 })],
      [2.36, T => {
        for (const pts of T.rows || []) T.fx.thorn(pts, { h: 36, w: 3.8, gap: 15, run: 0.3, life: 1 });
        T.fx.scrap({ x: T.x, y: T.y, u: 10 }, 6, 0.8);
      }],
    ],
  },

  // He turns his back on the hunter and faces the great blank scroll on the hall's back wall. He lifts the bound sword
  // at it like a brush held out at arm's length and writes in the air, and the strokes appear on the scroll across
  // the court, huge. The wet character runs down the paper and pours off the bottom of the scroll, over the walkway
  // and down the court as a tide of ink in long rows, row after row toward the front. Each row is written fast, so it
  // runs dry in places: the bands of flying white in each row are where you pass through.
  scroll: {
    form: 1, name: 'The Blank Scroll', line: 'He writes on the hanging scroll from across the court; the character runs and pours down the court in rows, with dry gaps to slip through.', dur: 6, breathe: 0.1,
    keys: [
      { t: 0, p: { ...RN_IDLE } },
      // the sword held out at the scroll at arm's length, point up, like a brush held at a wall
      { t: 0.6, p: { crouch: 2, lean: -0.04, twist: 0.2, head: 0.18, hR: { f: 26, s: 4, u: 26 }, hL: { f: 2, s: -14, u: -6 }, wy: -0.1, wp: 0.5 } },
      { t: 0.9, p: { crouch: 2.4, lean: -0.02, twist: 0.1, head: 0.2, hR: { f: 26, s: -8, u: 30 }, hL: { f: 2, s: -14, u: -6 }, wy: -0.2, wp: 0.55 } },
      { t: 1.25, p: { crouch: 2.4, twist: 0.3, head: 0.2, hR: { f: 26, s: 10, u: 30 }, wy: 0.1, wp: 0.55 } },
      { t: 1.55, p: { crouch: 3, twist: 0.2, head: 0.16, hR: { f: 27, s: 0, u: 32 }, wy: 0, wp: 0.6 } },
      { t: 1.9, p: { crouch: 3.4, twist: 0.2, head: 0.12, hR: { f: 27, s: 0, u: 14 }, wy: 0, wp: 0.3 } },
      { t: 2.15, p: { crouch: 3.2, twist: 0.35, head: 0.14, hR: { f: 24, s: -10, u: 22 }, wy: -0.3, wp: 0.4 } },
      { t: 2.45, p: { crouch: 3.4, twist: -0.1, head: 0.14, hR: { f: 24, s: 14, u: 18 }, wy: 0.4, wp: 0.3 } },
      // done: he lowers it and turns half back to watch it come
      { t: 3.1, p: { crouch: 2.6, twist: -0.3, head: 0.06, turn: -0.4, hR: { f: 14, s: 12, u: -4 }, hL: { f: 4, s: -12, u: -4 }, wy: 1, wp: -0.6 } },
      { t: 6, p: { ...RN_IDLE, spin: 0 } },
    ],
    ev: [
      // the character, on the scroll (its paper is at world x 625..975, y -590..-160 on the floor plane)
      [0.9, T => {
        const S = [
          [[655, -520], [800, -526], [945, -516]],
          [[800, -560], [802, -440], [798, -320], [792, -230], [770, -214]],
          [[790, -420], [740, -340], [690, -290], [655, -262]],
          [[812, -420], [860, -330], [915, -270], [955, -250]],
        ];
        S.forEach((s, i) => {
          const pts = []; for (let k = 0; k < s.length - 1; k++) for (let j = 0; j < 6; j++) { const f = j / 6; pts.push({ x: lerp(s[k][0], s[k + 1][0], f), y: lerp(s[k][1], s[k + 1][1], f), u: 0 }); }
          pts.push({ x: s[s.length - 1][0], y: s[s.length - 1][1], u: 0 });
          T.fx.stroke(pts, { w: 12, wait: [0, 0.35, 0.95, 1.25][i], write: [0.25, 0.4, 0.22, 0.22][i], hold: 3.2 - [0, 0.35, 0.95, 1.25][i], dry: 1.2, rest: 1 });
        });
      }],
      // it runs: drops down the paper and off its bottom edge
      [2.4, T => { for (let i = 0; i < 18; i++) { const x = rand(650, 950); T.fx.drops.push({ x, y: -170, u: 0, vx: 0, vy: rand(80, 200), vu: 0, t: 0, r: rand(1.2, 2.2) }); } }],
      // it pours off the bottom of the scroll and across the walkway into the court
      [2.45, T => { for (const dx of [-60, 0, 50]) { const pts = []; for (let y = -165; y <= 60; y += 15) pts.push({ x: 800 + dx + Math.sin(y * 0.03 + dx) * 8, y, u: 0 }); T.fx.stroke(pts, { w: dx ? 7 : 11, press: false, wait: Math.abs(dx) * 0.002, write: 0.3, hold: 1.4, dry: 1, rest: 1.5 }); } }],
      // the tide: rows of ink down the court toward the front, each written in one sweep across (back and forth, like a
      // brush laying rows), running dry in two places
      [2.5, T => {
        const W = RN_COURT.W, rows = 6, ROW = 0.62, x0 = 20, x1 = W - 20, when = (x, d) => (d > 0 ? x - x0 : x1 - x) / (x1 - x0) * ROW;
        for (let r = 0; r < rows; r++) {
          const y = 120 + r * 150, wait = 0.35 + r * 0.32, g1 = rand(200, 650), g2 = rand(950, 1400), gw = 110, d = r % 2 ? -1 : 1;
          const segs = [[x0, g1 - gw / 2], [g1 + gw / 2, g2 - gw / 2], [g2 + gw / 2, x1]];
          for (const [a, b] of segs) {
            let pts = []; for (let x = a; x <= b; x += 24) pts.push({ x, y: y + 10 * Math.sin(x * 0.006 + r), u: 0 });
            if (pts.length < 2) continue;
            if (d < 0) pts = pts.reverse();
            const t0 = when(d > 0 ? a : b, d), wr = (b - a) / (x1 - x0) * ROW;
            T.fx.warn(rnLane(a, y, 0, b - a, 64), wait + t0 + wr + 0.02);
            T.fx.after(wait + t0, () => T.fx.stroke(pts, { w: 12, press: false, write: wr, hold: 0.8 + 0.16 - wr, dry: 0.9, rest: 2 }));
            T.fx.after(wait + t0 + wr * 0.5, () => T.fx.splash({ x: (a + b) / 2, y, u: 4 }, 6, Math.PI / 2, Math.PI, 0.6));
          }
          // the gaps: flying white, a few streaks and specks only, dragged through as the sweep passes
          for (const gx of [g1, g2]) T.fx.after(wait + when(gx - d * gw / 2, d), () => { for (let k = -1; k <= 1; k++) { const e = [{ x: gx - gw / 2, y: y + k * 12, u: 0 }, { x: gx + gw / 2, y: y + k * 12 + 4, u: 0 }]; T.fx.stroke(d > 0 ? e : e.reverse(), { w: 1.4, write: gw / (x1 - x0) * ROW, hold: 0.4, dry: 0.6, rest: 1 }); } });
        }
      }],
    ],
  },
});

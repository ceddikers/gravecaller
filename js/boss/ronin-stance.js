'use strict';
// The Ronin General's stances (plan 19 section 7, build step 6): how he changes stance, and how you read which one he
// is in.
//   The change (1.2 s): he brings the blade level across his chest and draws two fingers of his left hand along its
//   flat from the guard. The old ink comes off under his fingers and the new stance's ink is laid behind them, written
//   in along the blade (tiger: stripes of ink and paper; crane: white, a red crown, a black tip; serpent: grey in dark
//   scales; dragon: vermilion in darker scales). His fingers run out of reach and flick off; the ink runs on to the
//   point by itself.
//   The shadow: while he does it, his shadow on the gravel drains back into his feet, and the new animal's shadow
//   spreads out of them like ink into paper, and takes its shape: a side-on silhouette lying on the floor to his right,
//   moving as the animal would (the tiger breathing and swishing its tail, the crane opening its wings, the serpent's
//   coils rolling under a raised head, the dragon's long body rippling). One vermilion eye. It's on the floor, so it
//   reads the same from all eight sides, and it needs no text. It's whole a full second before his first move.

// ---- the shadows, side on: a (along his heading, forward +) and h (height, laid on the floor to his right), in world
// units; his feet stand at a = 0. caps: [a0, h0, r0, a1, h1, r1]; marks: darker lines over it; eye: [a, h].
const rnCap = (C, a0, h0, r0, a1, h1, r1) => C.push([a0, h0, r0, a1, h1, r1]);
// a chain of points as caps, the radius running r0 to r1
const rnChainCaps = (C, P, r0, r1) => { for (let i = 0; i + 1 < P.length; i++) rnCap(C, P[i][0], P[i][1], lerp(r0, r1, i / (P.length - 1)), P[i + 1][0], P[i + 1][1], lerp(r0, r1, (i + 1) / (P.length - 1))); };
const RN_SHADOWS = {
  // stalking in place: the back rises and falls with its breath, the head low and swaying, a forepaw lifting, the
  // tail swinging and curling up at its end
  tiger(t) {
    const C = [], M = [], br = Math.sin(t * 1.7) * 1.6, sw = Math.sin(t * 1.1), paw = Math.max(0, Math.sin(t * 1.3)) * 8;
    // a long heavy body on legs a little shorter than it is deep; the back level from the shoulder to the hip
    rnCap(C, 28, 66 + br, 22, -78, 64 + br, 22);                   // the body
    rnCap(C, 30, 64 + br, 23, 30, 64 + br, 23);                    // the shoulder
    rnCap(C, -78, 62 + br, 25, -78, 62 + br, 25);                  // the haunch
    rnCap(C, 30, 54, 17, 0, 50, 14); rnCap(C, 0, 50, 14, -60, 52, 14);   // a deep chest, the belly hanging a little
    // the head, held low and forward as it stalks; broad, short muzzle, small round ears
    const hx = 66 + sw * 2, hh = 56 + sw * 3;
    rnCap(C, 40, 64 + br, 18, hx, hh, 15);                         // neck
    rnCap(C, hx, hh + 2, 17, hx + 20, hh - 2, 15);                 // skull
    rnCap(C, hx + 20, hh - 2, 11, hx + 33, hh - 8, 9);             // muzzle
    rnCap(C, hx + 16, hh - 12, 8, hx + 30, hh - 15, 6);            // jaw
    rnCap(C, hx + 1, hh + 18, 6, hx - 1, hh + 23, 5);              // ear
    // forelegs: straight and thick, big paws; the near one lifting as it stalks
    rnChainCaps(C, [[40, 50], [43, 24], [45 + paw * 0.5, 8 + paw]], 12, 8); rnCap(C, 45 + paw * 0.5, 7 + paw, 7, 56 + paw * 0.5, 6 + paw, 6);
    rnChainCaps(C, [[20, 50], [21, 24], [20, 8]], 11, 8); rnCap(C, 20, 7, 7, 31, 6, 6);
    // hind legs: from the haunch, the long shank bent back to the hock, then down to the paw
    rnChainCaps(C, [[-80, 56], [-64, 30], [-88, 14], [-86, 7]], 15, 7); rnCap(C, -86, 7, 7, -75, 6, 6);
    rnChainCaps(C, [[-66, 54], [-52, 30], [-74, 14], [-72, 7]], 13, 7); rnCap(C, -72, 7, 6, -62, 6, 5);
    // the tail: thick all the way, low behind, swinging, its end curling up
    const T = []; for (let i = 0; i <= 10; i++) T.push([-100 - i * 12, 70 - i * 6 + (i > 6 ? (i - 6) * (i - 6) * 3 : 0) + Math.sin(t * 2.1 - i * 0.45) * i * 1.1]);
    rnChainCaps(C, T, 8, 6);
    // stripes: broken, slanted, down from the back over the flank and shoulder; rings round the tail (kept on the body)
    for (let a = -88; a <= 30; a += 15) { const l = 18 + ((a * 7) % 11 + 11) % 11; M.push([a + 3, 88 + br, a - 5, 88 + br - l]); }
    for (let i = 4; i <= 10; i += 2) M.push([T[i][0] + 2, T[i][1] + 7, T[i][0] - 2, T[i][1] - 7]);
    return { caps: C, marks: M, eye: [hx + 14, hh + 6] };
  },
  // standing on one leg, the other drawn up; the neck an S that bobs; both wings opening slowly up and back and folding
  crane(t) {
    const C = [], M = [], open = 0.5 - 0.5 * Math.cos(t * 0.9), bob = Math.sin(t * 1.3) * 3;
    rnCap(C, -34, 72, 20, 26, 80, 22);                           // body
    rnCap(C, -34, 74, 14, -62, 64, 9);                           // the black bustle of its tail
    const N = [[26, 88], [34, 104], [24, 122], [30, 140 + bob], [46, 150 + bob]];
    rnChainCaps(C, N, 8, 6);                                     // the neck, an S
    rnCap(C, 46, 150 + bob, 7, 54, 152 + bob, 6);                // head
    rnCap(C, 56, 151 + bob, 3, 94, 144 + bob, 1.6);              // the long beak
    rnChainCaps(C, [[-2, 60], [0, 30], [-1, 2]], 4, 2.6); rnCap(C, -1, 2, 2.2, 15, 1, 1.6); rnCap(C, -1, 2, 2, -10, 1, 1.4);   // the leg it stands on
    rnChainCaps(C, [[8, 60], [22, 44], [8, 34]], 4, 2.6);         // the leg drawn up
    // the wings: a fan of long feathers from the shoulder, rising and opening
    const root = [12, 92], a0 = lerp(2.05, 1.25, open);
    for (let j = 0; j < 8; j++) { const q = a0 + j * lerp(0.07, 0.15, open), L = 118 - j * 7; rnCap(C, root[0], root[1], 9, root[0] + Math.cos(q) * L, root[1] + Math.sin(q) * L, 3); }
    // the gaps between its feathers, and its black wing tips
    for (let j = 0; j < 7; j++) { const q = a0 + (j + 0.5) * lerp(0.07, 0.15, open), L = 108 - j * 7; M.push([root[0] + Math.cos(q) * L * 0.45, root[1] + Math.sin(q) * L * 0.45, root[0] + Math.cos(q) * L, root[1] + Math.sin(q) * L]); }
    return { caps: C, marks: M, eye: [52, 154 + bob], reach: 200 };
  },
  // low coils rolling along the floor behind, the front third reared up in an S, jaws open, the tongue flicking
  serpent(t) {
    const C = [], M = [], B = [];
    for (let i = 0; i <= 26; i++) { const a = -250 + i * 9.6; B.push([a, 7 + Math.max(0, Math.sin(i * 0.5 - t * 2.4)) * (6 + i * 1.1)]); }
    rnChainCaps(C, B, 3, 10);
    const sway = Math.sin(t * 1.4) * 5, R = [[0, 9], [14, 30], [4 + sway * 0.4, 54], [16 + sway, 76], [34 + sway, 86]];
    rnChainCaps(C, R, 10, 9);
    const hx = 34 + sway, hh = 86, gape = 0.6 + 0.4 * Math.sin(t * 2.6);
    rnCap(C, hx - 2, hh + 2, 13, hx + 22, hh - 1, 9);             // head, a broad wedge
    rnCap(C, hx + 18, hh + 1, 4, hx + 32, hh + 2 + gape * 4, 2.5); // upper jaw
    rnCap(C, hx + 14, hh - 6, 4, hx + 28, hh - 10 - gape * 8, 2); // lower jaw, open
    // the tongue: out, forked, back in
    const tg = Math.max(0, Math.sin(t * 5)) * 16;
    if (tg > 2) { M.push([hx + 26, hh - 4, hx + 26 + tg, hh - 4]); M.push([hx + 26 + tg, hh - 4, hx + 32 + tg, hh]); M.push([hx + 26 + tg, hh - 4, hx + 32 + tg, hh - 8]); }
    // the belly line along its length
    for (let i = 0; i + 1 < B.length; i += 2) M.push([B[i][0], B[i][1] - 4, B[i + 1][0], B[i + 1][1] - 4]);
    return { caps: C, marks: M, eye: [hx + 12, hh + 3], reach: 300 };
  },
  // a long body high off the floor in waves that run back along it, on four clawed legs; antlers, a mane of spikes,
  // long whiskers, a finned tail
  dragon(t) {
    const C = [], M = [], S = [];
    for (let i = 0; i <= 30; i++) { const a = 96 - i * 12.5; S.push([a, 74 + Math.sin(i * 0.42 - t * 2) * (8 + i * 0.7) - (i > 24 ? (i - 24) * 3 : 0)]); }
    for (let i = 0; i + 1 < S.length; i++) { const k = i / 30, r = k < 0.12 ? lerp(11, 16, k / 0.12) : lerp(16, 3, (k - 0.12) / 0.88); rnCap(C, S[i][0], S[i][1], r, S[i + 1][0], S[i + 1][1], Math.max(3, r - 0.5)); }
    const [hx, hh] = S[0], g = 0.5 + 0.5 * Math.sin(t * 1.7);
    rnCap(C, hx, hh + 4, 14, hx + 26, hh + 2, 12);               // skull
    rnCap(C, hx + 26, hh + 2, 9, hx + 50, hh - 2, 7);            // snout
    rnCap(C, hx + 18, hh - 8, 6, hx + 44, hh - 14 - g * 6, 4);   // jaw
    // antlers, each with a tine
    for (const [d, l] of [[0, 1], [6, 0.85]]) { const r0 = [hx + 4 + d, hh + 14], tip = [hx - 26 + d, hh + 42 * l]; rnCap(C, r0[0], r0[1], 3.4, tip[0], tip[1], 1.6); const m = [lerp(r0[0], tip[0], 0.5), lerp(r0[1], tip[1], 0.5)]; rnCap(C, m[0], m[1], 2.4, m[0] - 4, m[1] + 14 * l, 1.2); }
    // whiskers: long, thin, trailing and curling
    for (const s of [0, 1]) { let p = [hx + 46, hh - 2 - s * 6]; for (let j = 1; j <= 8; j++) { const q = [hx + 46 - j * 8, hh - 2 - s * 6 - j * 3 + Math.sin(t * 2 + j * 0.7 + s) * j * 0.9]; M.push([p[0], p[1], q[0], q[1]]); p = q; } }
    // the mane: spikes along its back
    for (let i = 1; i < 26; i += 2) { const [a, h] = S[i], k = i / 30; rnCap(C, a, h + 10, 3.2, a - 7, h + 24 - k * 10, 1); }
    // four legs, each reaching down to splayed claws
    for (const [i, sh] of [[4, 0], [5, 10], [17, 0], [18, 10]]) {
      const [a, h] = S[i], k = Math.sin(t * 2 + i) * 4;
      rnChainCaps(C, [[a, h - 6], [a + 8 + sh * 0.3, h * 0.45], [a + 2 + k, 5]], 7, 4);
      for (const c of [-6, 0, 6]) rnCap(C, a + 2 + k, 5, 2.4, a + 10 + k + c, 1, 1.2);
    }
    // the tail's fin
    const e = S[S.length - 1]; for (let j = 0; j < 4; j++) rnCap(C, e[0] + 10, e[1], 2.6, e[0] - 8 - j * 4, e[1] + 18 - j * 10, 1);
    return { caps: C, marks: M, eye: [hx + 18, hh + 8], reach: 380 };
  },
};
const RN_STANCES = ['tiger', 'crane', 'serpent', 'dragon'];
// how big the shadows are, and where along each one his feet are (each stands out ahead of him)
const RN_SHADOW_K = 1.35, RN_SHADOW_AT = { tiger: -84, crane: -70, serpent: -60, dragon: -150 };

// Draws one stance's shadow under him: k the animal, grow 0..1 (how far it has spread out of his feet; it spreads like
// ink into paper, its front wandering, and drains back the same way).
function rnShadowDraw(g, T, k, grow, t) {
  if (grow <= 0.001 || !RN_SHADOWS[k]) return;
  // Upright, behind him on the floor, the animal standing out ahead of him to the side he faces (left or right, so it
  // always reads side on and the right way up); when he turns across, it turns too (squeezes through and opens out the
  // other way). Bigger than life: it's his spirit.
  const S = RN_SHADOWS[k](t), m = Math.sin((T.shM ?? 1) * Math.PI / 2), z = RN_SHADOW_K, o = RN_SHADOW_AT[k] || 0;
  const W = (a, h) => ({ x: T.x + m * (a - o) * z, y: T.y - h * z * 1.3 }), A = p => [p.x * ART_S, p.y * TILT * ART_S];
  let far = 0; for (const [a0, h0, r0, a1, h1, r1] of S.caps) far = Math.max(far, Math.hypot(a0 - o, h0) + r0, Math.hypot(a1 - o, h1) + r1);
  const reach = (far + 30) * grow;
  // cover every pixel inside a cap (tested on the floor, in world units, so the tilt foreshortens it rightly)
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const caps = S.caps.map(([a0, h0, r0, a1, h1, r1]) => { const p = W(a0, h0), q = W(a1, h1); const P = A(p), Q = A(q), R = Math.max(r0, r1) * z * ART_S + 1;
    x0 = Math.min(x0, P[0] - R, Q[0] - R); x1 = Math.max(x1, P[0] + R, Q[0] + R); y0 = Math.min(y0, P[1] - R, Q[1] - R); y1 = Math.max(y1, P[1] + R, Q[1] + R);
    return { p, q, r0: r0 * z, r1: r1 * z, X0: Math.floor(Math.min(P[0], Q[0]) - R), X1: Math.ceil(Math.max(P[0], Q[0]) + R), Y0: Math.floor(Math.min(P[1], Q[1]) - R), Y1: Math.ceil(Math.max(P[1], Q[1]) + R), da: Math.hypot(a0 - o, h0), db: Math.hypot(a1 - o, h1) }; });
  x0 = Math.floor(x0); y0 = Math.floor(y0); const w = Math.ceil(x1) - x0 + 1, h = Math.ceil(y1) - y0 + 1;
  if (w <= 0 || h <= 0 || w * h > 400000) return;
  const on = new Uint8Array(w * h), seed = RN_STANCES.indexOf(k) * 31 + 7;
  for (const C of caps) {
    const dx = C.q.x - C.p.x, dy = C.q.y - C.p.y, L2 = dx * dx + dy * dy || 1;
    for (let Y = C.Y0; Y <= C.Y1; Y++) for (let X = C.X0; X <= C.X1; X++) {
      const wx = (X + 0.5) / ART_S, wy = (Y + 0.5) / (TILT * ART_S), u = clamp(((wx - C.p.x) * dx + (wy - C.p.y) * dy) / L2, 0, 1);
      const ex = wx - C.p.x - dx * u, ey = wy - C.p.y - dy * u;
      if (ex * ex + ey * ey > Math.pow(lerp(C.r0, C.r1, u), 2)) continue;
      // spread: only as far out from his feet as the ink has run (its front wanders)
      const d = lerp(C.da, C.db, u) + (inoise2(seed, X / 9, Y / 9) - 0.5) * 46;
      if (d > reach) continue;
      on[(Y - y0) * w + (X - x0)] = 1;
    }
  }
  const L = PixLayer.begin(g), core = rnPx([30, 28, 42], 0.5), rim = rnPx([30, 28, 42], 0.25), dark = rnPx([14, 12, 20], 0.75);
  const at = (X, Y) => (X < x0 || Y < y0 || X >= x0 + w || Y >= y0 + h ? 0 : on[(Y - y0) * w + (X - x0)]);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (!on[j * w + i]) continue;
    const X = i + x0, Y = j + y0, edge = !at(X - 1, Y) || !at(X + 1, Y) || !at(X, Y - 1) || !at(X, Y + 1);
    L.dot(X, Y, edge ? rim : core);
  }
  // its markings (stripes, feather gaps, a tongue, whiskers): darker, and only where the shadow has spread
  for (const [a0, h0, a1, h1] of S.marks) {
    const P = A(W(a0, h0)), Q = A(W(a1, h1)), n = Math.max(1, Math.ceil(Math.hypot(Q[0] - P[0], Q[1] - P[1])));
    for (let i = 0; i <= n; i++) {
      const X = Math.round(lerp(P[0], Q[0], i / n)), Y = Math.round(lerp(P[1], Q[1], i / n)), d = Math.hypot(lerp(a0, a1, i / n) - o, lerp(h0, h1, i / n));
      if (d > reach) continue;
      // (whiskers and tongues run past the body, so they're drawn off it too; stripes stay on it)
      if (at(X, Y)) L.dot(X, Y, dark); else if (k !== 'tiger') L.dot(X, Y, core);
    }
  }
  // one vermilion eye, once the shadow has reached it
  const E = S.eye; if (Math.hypot(E[0] - o, E[1]) < reach - 10) { const [X, Y] = A(W(E[0], E[1])); L.dot(Math.round(X), Math.round(Y), rnPx(RN_INK.verm, 1)); L.dot(Math.round(X) + 1, Math.round(Y), rnPx(RN_INK.vermD, 1)); }
  L.end();
}

// ---- the body: shadows under him, and the blade's ink. A move says which stance it's in (stance: 'tiger'), or plays a
// change (shade(T, t) gives the shadows as [[animal, grow], ...] and coat(T, t) the blade's ink).
{
  const P = RnBody.prototype, update = P.update, ground = P.drawGround, draw = P.draw;
  const play = P.play; P.play = function (id, dir) { this.shM = undefined; this.shFace = 0; play.call(this, id, dir); };
  P.update = function (dt) {
    update.call(this, dt);
    const A = this.act, t = this.t;
    // which way the shadow faces: the side he faces, changed only once he's clearly turned (then turned through)
    const cx = Math.cos(this.ang); if (cx > 0.25) this.shFace = 1; else if (cx < -0.25) this.shFace = -1; else if (!this.shFace) this.shFace = 1;
    if (this.shM === undefined) this.shM = this.shFace; else this.shM += clamp(this.shFace - this.shM, -dt * 5.5, dt * 5.5);
    this.shades = A.shade ? A.shade(this, t) : A.stance ? [[A.stance, 1]] : [];
    this.m.coat = A.coat ? A.coat(this, t) : A.stance ? { k: A.stance, len: 1 } : null;
  };
  P.drawGround = function (g) { for (const [k, gr] of this.shades || []) rnShadowDraw(g, this, k, gr, this.clock); ground.call(this, g); };
  P.draw = function (g, o = {}) { const c = this.m && this.m.coat; draw.call(this, g, c ? { ...o, cue: (o.cue || '') + c.k + (c.old || '') + Math.round(c.len * 40) } : o); };
}

// the change: blade level across his chest, pointing left; two fingers drawn out along its flat from the guard
const RN_CHANGE = 1.2;
const RN_LEVEL = { ...RN_IDLE2, crouch: 2.4, lean: 0.02, twist: 0.12, hyaw: 0.08, head: 0.1, turn: -0.1, hR: { f: 15, s: 9, u: 1 }, wy: -1.42, wp: 0.04 };
function rnStanceChange(to, from) {
  return {
    form: 2, name: `Stance: the ${to}`, line: `Two fingers drawn down the blade; the ${to}'s ink on it, and the ${to}'s shadow under him.`, dur: RN_CHANGE + 2.4, breathe: 0.3,
    keys: [
      { t: 0, p: { ...RN_IDLE2 } },
      // up level across his chest; the left hand's two fingers set on the flat by the guard
      { t: 0.3, p: { ...RN_LEVEL, hL: { f: 16, s: 5, u: 3.5 } } },
      // drawn out along the flat as far as he can reach
      { t: 0.78, p: { ...RN_LEVEL, twist: 0.2, turn: -0.2, head: 0.12, hL: { f: 18, s: -17, u: 3.5 } } },
      // and flicked off
      { t: 0.9, p: { ...RN_LEVEL, twist: 0.24, turn: -0.24, hL: { f: 17, s: -24, u: 9 } } },
      { t: RN_CHANGE, p: { ...RN_IDLE2 } },
      { t: RN_CHANGE + 2.4, p: { ...RN_IDLE2 } },
    ],
    // the ink runs out along the blade behind his fingers (to about a third of it), then on by itself to the point
    coat(T, t) { const k = t < 0.3 ? 0 : t < 0.78 ? (t - 0.3) / 0.48 * 0.36 : 0.36 + 0.64 * smooth(Math.min(1, (t - 0.78) / 0.3)); return { k: to, len: k, old: from }; },
    // the old shadow drains into his feet as the new one spreads out of them (whole by 1.2 s)
    shade(T, t) { return [...(from ? [[from, 1 - smooth(clamp((t - 0.1) / 0.5, 0, 1))]] : []), [to, smooth(clamp((t - 0.5) / 0.7, 0, 1))]]; },
    ev: [
      [0.9, T => { const p = T.hand('L'); for (let i = 0; i < 6; i++) T.fx.drops.push({ x: p.x, y: p.y, u: p.u, vx: rand(-50, 10) + Math.cos(T.dir + Math.PI / 2) * -60, vy: rand(-20, 20) + Math.sin(T.dir + Math.PI / 2) * -60, vu: rand(20, 80), t: 0, r: rand(1, 1.8) }); }],
    ],
  };
}
Object.assign(RN_ACTS, {
  'st-tiger': rnStanceChange('tiger', null),
  'st-crane': rnStanceChange('crane', 'tiger'),
  'st-serpent': rnStanceChange('serpent', 'crane'),
  'st-dragon': rnStanceChange('dragon', 'serpent'),
  // each shadow alone, held, for looking at
  'sh-tiger': { form: 2, name: 'Tiger shadow', line: '', loop: 6, breathe: 1, stance: 'tiger', keys: [{ t: 0, p: { ...RN_IDLE2 } }, { t: 6, p: { ...RN_IDLE2 } }] },
  'sh-crane': { form: 2, name: 'Crane shadow', line: '', loop: 6, breathe: 1, stance: 'crane', keys: [{ t: 0, p: { ...RN_IDLE2 } }, { t: 6, p: { ...RN_IDLE2 } }] },
  'sh-serpent': { form: 2, name: 'Serpent shadow', line: '', loop: 6, breathe: 1, stance: 'serpent', keys: [{ t: 0, p: { ...RN_IDLE2 } }, { t: 6, p: { ...RN_IDLE2 } }] },
  'sh-dragon': { form: 2, name: 'Dragon shadow', line: '', loop: 6, breathe: 1, stance: 'dragon', keys: [{ t: 0, p: { ...RN_IDLE2 } }, { t: 6, p: { ...RN_IDLE2 } }] },
});
RN_ACTS.tiger.stance = 'tiger';
// all four in turn, each held a moment: tiger, crane, serpent, dragon
{
  const order = [['tiger', null], ['crane', 'tiger'], ['serpent', 'crane'], ['dragon', 'serpent']], E = 3.2;
  const parts = order.map(([to, from]) => rnStanceChange(to, from)), keys = [{ t: 0, p: { ...RN_IDLE2 } }];
  parts.forEach((A, i) => { for (const k of A.keys) if (k.t > 0 && k.t <= RN_CHANGE) keys.push({ t: i * E + k.t, p: k.p }); keys.push({ t: (i + 1) * E, p: { ...RN_IDLE2 } }); });
  const at = t => { const i = clamp(Math.floor(t / E), 0, 3); return [parts[i], t - i * E]; };
  RN_ACTS['st-all'] = {
    form: 2, name: 'The four stances', line: 'Tiger, crane, serpent, dragon: the blade wiped and inked, the shadow changing under him.', dur: 4 * E, breathe: 0.3, keys,
    coat(T, t) { const [A, u] = at(t); return A.coat(T, u); },
    shade(T, t) { const [A, u] = at(t); return A.shade(T, u); },
    ev: parts.map((A, i) => [i * E + 0.9, A.ev[0][1]]),
  };
}

'use strict';
// Five more of Vorn's attacks, after the last phase of a big raid fight the user loves (2026-12-07: "add those
// ... with beautiful vfx"). Each one, like his swords, asks something of its own:
//   wake    (form 2) three dashes that leave his blades standing in the floor along his path; then they all cut up
//           at once, near to far. Get off his path
//   rush    (form 2) four charges at you, one after another; the fourth can be countered
//   mirage  (form 3) eight of him in a ring round you, swords up. Six face you; two face away. All cut at once along
//           where they face: stand on the inside of one that faces away
//   abyss   (form 3) a black hole opens in the lake and pulls everything in; spikes rise round the edge. When it
//           collapses, be out of the middle: at the end its pull is stronger than you can walk, so dash
//   slice   (form 3) he stomps and the whole floor cracks red except one slice; then again, the slice somewhere else
// They use his own four swords, not ones out of the tears (each of those keeps its one rule). Loaded after
// demon-scenes.js.

Object.assign(DM_BLOWS, {
  wake: { dmg: 30, shove: 560 },
  rush: { dmg: 24, shove: 420, down: false }, rushL: { dmg: 34, shove: 760 },
  mirage: { dmg: 42, shove: 700 },
  abyss: { dmg: 64, shove: 900 }, spikes: { dmg: 14, shove: 380, down: false },
  slice: { dmg: 46, shove: 640 },
});
const DMR = {
  wake: { n: 3, len: 420, every: 46, w: 54 },
  rush: { n: 4, len: 520, w: 70, at: [0.95, 1.75, 2.55, 3.55] },
  mirage: { n: 8, r: 330, w: 100, cut: 3.4, warn: 0.55 },
  abyss: { pull: 150, last: 340, hole: 230, edge: 120, open: 5.4 },
  slice: { safe: 0.62, first: 1.35, second: 1.05 },
};
const DMRC = { red: packRGB(255, 42, 58, 255), hot: packRGB(255, 214, 200, 255), deep: packRGB(110, 10, 24, 255), void: packRGB(3, 1, 6, 255), pale: packRGB(236, 240, 255, 255), rim: packRGB(255, 120, 110, 255) };
const dmrA = (c, a) => ((c & 0x00ffffff) | (Math.round(clamp(a, 0, 1) * 255) << 24)) >>> 0;
// the lake's middle (or his place in the lab)
const dmMid = T => (T.real ? { x: PIT.cx, y: PIT.cy } : { x: T.home.x, y: T.home.y });

// a copy of him turned th about his own feet, then moved to (x, y): joints and the frames' directions both turn
function dmCopyTurn(J, T, x, y, th, du = 0) {
  const c = Math.cos(th), s = Math.sin(th);
  const pos = v => { const dx = v.x - T.x, dy = v.y - T.y; return { ...v, x: x + dx * c - dy * s, y: y + dx * s + dy * c, u: v.u + du }; };
  const dir = v => ({ ...v, x: v.x * c - v.y * s, y: v.x * s + v.y * c });
  const deep = (v, f) => (Array.isArray(v) ? v.map(w => deep(w, f)) : v && typeof v === 'object' && 'x' in v && 'u' in v ? f(v) : v);
  const out = {};
  for (const k in J) out[k] = deep(J[k], /^(w|v|x|y|e|[a-z]?[FSU])$/.test(k) ? dir : pos);
  return out;
}
// the mirage's copies are drawn with his other bodies
{
  const b0 = DmFx.prototype.bodies;
  DmFx.prototype.bodies = function (g) {
    b0.call(this, g);
    const T = this.T, M = T && T.mirage;
    if (!M || !T.rig.J) return;
    for (const c of M.copies) {
      const a = clamp((M.t - c.at) / 0.3, 0, 1) * clamp((M.end - M.t) / 0.25, 0, 1) * (c.y > M.C.y + 120 ? 0.55 : 1); if (a <= 0) continue;   // (the ones below you are fainter: they would stand over you on screen)
      // (each breathes and sways a little, out of step with the others, so they don't stand frozen)
      const sw = Math.sin(M.t * 1.3 + c.ph) * 0.05, bob = Math.sin(M.t * 2.4 + c.ph) * 3;
      pixMon(g, dmCopyTurn(T.rig.J, T, c.x, c.y, c.face - T.ang + sw, bob), 'A', T.art, { rig: dmOwnRig(T.rig, c), yaw: c.face + sw, m: { ...T.m }, alpha: a * 0.9, tint: { color: '#14040a', a: 0.35 }, cue: 'mirage', fast: true });
    }
  };
}

const DM_RAID_MOVES = {
  // ---------------------------------------------------------------- Wake of Blades (form 2)
  // three dashes past you; along each, his swords' energy is left standing in the floor as blades. A beat after the
  // last dash they all cut upward at once, from where he started to where he stopped
  wake: {
    form: 2, dur: 4.6,
    keys: [
      { t: 0, p: { form: true } },
      ...[0.55, 1.25, 1.95].flatMap((t, i) => [
        { t: t - 0.25, p: { crouch: 10, lean: 0.4, twist: i % 2 ? -0.6 : 0.6, hR: { f: -4, s: 20, u: -10 }, wp: -0.6, hL: { f: -4, s: -20, u: -10 }, vp: -0.6, bR: { f: -6, s: 26, u: 4 }, bL: { f: -6, s: -26, u: 4 }, spread: 0.5 } },
        { t: t + 0.12, p: { crouch: 6, lean: 0.56, twist: i % 2 ? 0.4 : -0.4, hR: { f: 16, s: 24, u: -20 }, wp: -1.1, hL: { f: 16, s: -24, u: -20 }, vp: -1.1, bR: { f: 4, s: 30, u: -14 }, xp: -1, bL: { f: 4, s: -30, u: -14 }, yp: -1, spread: 0.9 } },
      ]),
      { t: 2.6, p: { crouch: 4, lean: 0.1, head: -0.1, twist: 0, hR: { f: 6, s: 12, u: 26 }, wp: 1.4, hL: { f: 6, s: -12, u: 26 }, vp: 1.4 } },
      { t: 3.0, p: { crouch: 12, lean: 0.4, hR: { f: 20, s: 6, u: -26 }, wp: -1.3, hL: { f: 20, s: -6, u: -26 }, vp: -1.3 } },
      { t: 4.6, p: { form: true } },
    ],
    ev: [
      [0.02, T => {
        const W = T.wake = { blades: [], paths: [] }; dmSnd(T, 'dmStill');
        // the blades: each stands point down in the lake, a dark steel shard with a red edge, until it cuts up
        T.fx.addLive({ life: 4.9, fragile: true, W,
          ground(L, T2, h) {
            const now = h.t + 0.02;
            for (const b of h.W.blades) {
              const k = clamp((now - b.t0) / 0.15, 0, 1), up = b.up ? (now - b.up) / 0.3 : -1; if (up > 0.15) continue;
              const [X, Y] = dmScr(b.x, b.y), len = Math.round((10 + (b.seed % 3) * 2) * k), sh = b.seed > 4.5 ? 1 : -1, glow = b.up ? clamp(1 - (b.up - now) / 0.7, 0, 1) : 0;
              L.oval(X, Y, 3, 1, dmrA(DMRC.void, 0.6 * k));
              L.line(X, Y, X + sh, Y - len, DMRC.deep); L.line(X + 1, Y, X + 1 + sh, Y - len, glow > 0.5 && Math.floor(now * 20) % 2 ? DMRC.hot : DMRC.red);
              L.line(X - 2 + sh, Y - len + 2, X + 3 + sh, Y - len + 2, DMRC.deep);
              if (glow) L.dot(X, Y, dmrA(DMRC.hot, glow));
            }
          },
          over(L, T2, h) {
            const now = h.t + 0.02;
            for (const b of h.W.blades) {
              const up = b.up ? (now - b.up) / 0.3 : -1; if (up < 0 || up > 1) continue;
              const [X, Y] = dmScr(b.x, b.y), top = Math.round(Y - 12 - 46 * Math.min(1, up * 3)), a = 1 - up;
              L.line(X, Y, X, top, dmrA(DMRC.hot, a)); L.line(X - 1, Y, X - 1, top + 6, dmrA(DMRC.red, a)); L.line(X + 1, Y, X + 1, top + 6, dmrA(DMRC.red, a * 0.7));
              L.oval(X, Y, Math.round(4 + up * 8), Math.round(2 + up * 3), dmrA(DMRC.red, a * 0.5));
            }
          } });
      }],
      ...[0.3, 1.0, 1.7].map((at, i) => [at, T => {
        // each dash goes past you, crossing your line, a little to the side each time
        const q = T.aimAt(), a = Math.atan2(q.y - T.y, q.x - T.x) + (i - 1) * 0.35, K = DMR.wake;
        const from = { x: T.x, y: T.y }, to = dmKeep({ x: q.x + Math.cos(a) * 160, y: q.y + Math.sin(a) * 160 }), len = Math.hypot(to.x - from.x, to.y - from.y);
        T.wake.paths.push({ from, to, a: Math.atan2(to.y - from.y, to.x - from.x), len, go: at + 0.25 });
        T.fx.warn(dmLane(from.x, from.y, Math.atan2(to.y - from.y, to.x - from.x), len, 40), 0.25, null, { noMirror: true });
      }]),
      [2.75, T => {
        // the cut: every blade at once, a little later the farther along it stands
        const K = DMR.wake, W = T.wake; dmSnd(T, 'dmLine'); dmSnd(T, 'dmRise', 0.8);
        for (const p of W.paths) T.fx.warn(dmLane(p.from.x, p.from.y, p.a, p.len, K.w), 0.7, 'wake', { then: () => { dmShake(T, 6, 0.3); } });
        for (const b of W.blades) b.up = 2.75 + 0.7 + b.k * 0.25;
      }],
    ],
    step(T, dt) {
      const W = T.wake; if (!W) return;
      for (const p of W.paths) {
        const k = clamp((T.t - p.go) / 0.2, 0, 1);
        if (T.t >= p.go && !p.done) {
          T.trailOn = k < 1;
          const b = T.base; b.x = lerp(p.from.x, p.to.x, k); b.y = lerp(p.from.y, p.to.y, k); T.dir = p.a;
          // blades left standing every so often along the way
          const d = k * p.len; p.left = p.left || 0;
          while (p.left <= d) { const s = p.left, side = (Math.round(s / DMR.wake.every) % 2 ? 1 : -1) * 12; W.blades.push({ x: p.from.x + Math.cos(p.a) * s - Math.sin(p.a) * side, y: p.from.y + Math.sin(p.a) * s + Math.cos(p.a) * side, k: s / p.len, t0: T.t, seed: rand(9) }); p.left += DMR.wake.every; }
          if (k >= 1) { p.done = true; T.trailOn = false; dmSnd(T, 'dmFlick', 0.5); T.fx.burst(p.to.x, p.to.y, 4, 10, 0.6); }
          if (k > 0 && !p.snd) { p.snd = true; dmSnd(T, 'dmLeap', 0.6); T.fx.ring(p.from.x, p.from.y, 10, 90, 0.3, 'dust'); }
        }
      }
    },
  },

  // ---------------------------------------------------------------- Four Charges (form 2)
  rush: {
    form: 2, dur: 4.6, blue: [3.45, 3.72],
    keys: [
      { t: 0, p: { form: true } },
      ...DMR.rush.at.flatMap((t, i) => [
        { t: t - (i === 3 ? 0.5 : 0.35), p: { crouch: i === 3 ? 14 : 9, lean: 0.3, twist: i % 2 ? -0.7 : 0.7, hR: { f: -6, s: 22, u: 6 }, wy: 1.4, wp: 0.2, bR: { f: -6, s: 28, u: 16 }, bL: { f: -6, s: -28, u: 16 }, spread: 0.4 } },
        { t: t + 0.1, p: { crouch: 6, lean: 0.6, twist: i % 2 ? 0.5 : -0.5, hR: { f: 26, s: -6, u: -2 }, wy: -0.8, wp: -0.1, hL: { f: 20, s: -14, u: -4 }, bR: { f: 14, s: 20, u: -4 }, bL: { f: 14, s: -20, u: -4 }, spread: 1.0 } },
      ]),
      { t: 4.6, p: { form: true } },
    ],
    ev: [
      ...DMR.rush.at.map((at, i) => [at - (i === 3 ? 0.6 : 0.45), T => {
        const K = DMR.rush, last = i === 3, q = T.aimAt(), a = Math.atan2(q.y - T.y, q.x - T.x), from = { x: T.x, y: T.y };
        const d0 = Math.max(420, Math.hypot(q.x - from.x, q.y - from.y) + 280)   // (on past you: a charge never ends on you)
        , to = dmKeep({ x: from.x + Math.cos(a) * d0, y: from.y + Math.sin(a) * d0 }), len = Math.hypot(to.x - from.x, to.y - from.y);
        T.rushes = T.rushes || []; T.rushes[i] = { from, to, a, len };
        T.fx.warn(dmLane(from.x, from.y, a, len, K.w), last ? 0.6 : 0.45, last ? 'rushL' : 'rush', { col: last ? 'blue' : 'red', from, then: () => { T.fx.line(from.x, from.y, to.x, to.y, 34, { w: last ? 24 : 14, grow: 0.04 }); dmSnd(T, last ? 'dmLine' : 'dmCut', 0.6); dmShake(T, last ? 7 : 4, 0.2); } });
      }]),
      [4.2, T => { T.rushes = null; }],
    ],
    step(T, dt) {
      DMR.rush.at.forEach((at, i) => {
        const R = T.rushes && T.rushes[i]; if (!R) return;
        const k = clamp((T.t - at) / 0.14, 0, 1);
        if (T.t >= at - 0.02 && !R.done) {
          T.trailOn = k < 1; const b = T.base; b.x = lerp(R.from.x, R.to.x, k); b.y = lerp(R.from.y, R.to.y, k); T.dir = R.a;
          if (!R.snd) { R.snd = true; dmSnd(T, 'dmLeap', 0.5); T.fx.ring(R.from.x, R.from.y, 10, 110, 0.35, 'dust'); DmAura.gust(T, 6, 0.6); }
          if (k >= 1) { R.done = true; T.trailOn = false; T.fx.burst(R.to.x, R.to.y, 4, 12, 0.7); }
        }
      });
    },
  },

  // ---------------------------------------------------------------- Mirage (form 3)
  mirage: {
    form: 3, dur: 4.5,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.5, p: { ...DM_IDLE3, crouch: 4, head: 0.1, spread: 1.2 } },
      // all of them: swords raised high and pointed ahead
      { t: 1.2, p: { crouch: 0, lean: -0.08, head: -0.1, hR: { f: 10, s: 6, u: 34 }, wy: 0, wp: 0.9, hL: { f: 10, s: -6, u: 34 }, vy: 0, vp: 0.9, bR: { f: 4, s: 20, u: 40 }, xy: 0.2, xp: 0.9, bL: { f: 4, s: -20, u: 40 }, yy: -0.2, yp: 0.9, spread: 1.35 } },
      { t: 2.0, p: { crouch: 2, head: -0.04, tilt: 0.04, hR: { f: 11, s: 6, u: 36 }, hL: { f: 11, s: -6, u: 36 }, spread: 1.25 } },
      { t: 2.7, p: { crouch: 0.5, head: -0.12, tilt: -0.03, hR: { f: 10, s: 6, u: 35 }, hL: { f: 10, s: -6, u: 35 }, spread: 1.35 } },
      { t: 3.3, p: { hR: { f: 12, s: 6, u: 38 }, hL: { f: 12, s: -6, u: 38 } } },
      { t: 3.45, p: { crouch: 10, lean: 0.5, hR: { f: 30, s: 2, u: -10 }, wp: -0.6, hL: { f: 30, s: -2, u: -10 }, vp: -0.6, bR: { f: 24, s: 12, u: -4 }, xp: -0.6, bL: { f: 24, s: -12, u: -4 }, yp: -0.6 } },
      { t: 4.5, p: { form: true } },
    ],
    ev: [
      [0.3, T => {
        const K = DMR.mirage, q = T.aimAt(), C = dmKeep({ x: q.x, y: q.y });
        // (round you, but the whole ring on the lake: near the wall it is drawn in toward the middle)
        if (T.real) { const dx = C.x - PIT.cx, dy = C.y - PIT.cy, d = Math.hypot(dx, dy), most = PIT.R - K.r - 50; if (d > most) { C.x = PIT.cx + dx / d * most; C.y = PIT.cy + dy / d * most; } }
        let a0 = rand(TAU); const safe = Math.floor(rand(K.n / 2));
        // the safe pair points somewhere new every time: never within 45 degrees of the last one (the pair is a line,
        // so directions half a turn apart count as the same)
        const sa = a0 + safe / K.n * TAU, last = T.boss && T.boss.mirageLast;
        if (last !== undefined) { const d = Math.abs(((sa - last) % Math.PI + Math.PI * 1.5) % Math.PI - Math.PI / 2); if (d < Math.PI / 4) a0 += Math.PI / 2; }
        if (T.boss) T.boss.mirageLast = a0 + safe / K.n * TAU;
        const spots = [...Array(K.n)].map((_, i) => { const a = a0 + i / K.n * TAU; return { a, x: C.x + Math.cos(a) * K.r, y: C.y + Math.sin(a) * K.r, out: i % (K.n / 2) === safe, ph: rand(TAU) }; });
        // he takes one of the inward spots himself; the other seven are copies
        let mine = -1; spots.forEach((s, i) => { if (!s.out && (mine < 0 || s.y < spots[mine].y)) mine = i; }); const me = spots[mine];   // (the one farthest up the screen, so he never stands over you)
        dmMoveTo(T, me, me.a + Math.PI); T.fx.burst(me.x, me.y, 30, 16, 0.8);
        T.mirage = { C, spots, t: 0, end: K.cut + 0.5, copies: spots.filter((_, i) => i !== mine).map((s, j) => ({ x: s.x, y: s.y, out: s.out, ph: s.ph, at: 0.1 + j * 0.06, face: s.out ? s.a : s.a + Math.PI })) };
        dmSnd(T, 'dmSink'); dmSnd(T, 'dmStill');
        // where each of him faces: a faint line of blood on the lake in front of him (the one tell)
        const M = T.mirage;
        T.fx.addLive({ life: K.cut + 0.2, fragile: true, M, ground(L, T2, h) {
          const k = clamp((h.t - 0.8) / 0.5, 0, 1); if (!k) return;
          for (const s of h.M.spots) {
            const a = s.out ? s.a : s.a + Math.PI, [X0, Y0] = dmScr(s.x + Math.cos(a) * 24, s.y + Math.sin(a) * 24), [X1, Y1] = dmScr(s.x + Math.cos(a) * (24 + 70 * k), s.y + Math.sin(a) * (24 + 70 * k));
            L.line(X0, Y0, X1, Y1, dmrA(DMRC.deep, 0.8)); L.dot(X1, Y1, dmrA(DMRC.rim, 0.7));
          }
        } });
      }],
      [1.05, T => {
        // the tell: each of them holds a long sword straight out at chest height, the way it will cut. Six point at
        // you; the two that face away point out, plainly the wrong way
        const M = T.mirage; if (!M) return; dmSnd(T, 'dmDraw', 0.7);
        const A = dmArms(T); M.swords = [];
        for (const s of M.spots) {
          const a = s.out ? s.a : s.a + Math.PI, c = Math.cos(a), n = Math.sin(a);
          const w = A.put('night', { x: s.x + c * 16, y: s.y + n * 16, u: 44 }, { x: c, y: n, u: 0.05 }, { scale: 1.35 });
          w.t = 0; w.spot = s; M.swords.push(w);
          // the two that point away glow a soft pale (a hint for anyone who doesn't read the swords yet)
          if (s.out) { w.glow = '#e6eeff'; w.glowA = 0.3; } T.fx.spark({ x: s.x + c * 16, y: s.y + n * 16, u: 44 }, 6, 0.6);
        }
      }],
      [DMR.mirage.cut - DMR.mirage.warn, T => {
        // only now the red: each copy's line, along where it faces; the two that face away cut outward
        const K = DMR.mirage, M = T.mirage; if (!M) return;
        const L = M.spots.map(s => s.out ? dmLane(s.x, s.y, s.a, 320, K.w) : dmLane(s.x, s.y, s.a + Math.PI, K.r * 2 + 80, K.w));
        T.fx.warn(L, K.warn, 'mirage', { then: () => {
          for (const s of M.spots) { const a = s.out ? s.a : s.a + Math.PI, l = s.out ? 320 : K.r * 2 + 80; T.fx.line(s.x, s.y, s.x + Math.cos(a) * l, s.y + Math.sin(a) * l, 40, { w: 18, grow: 0.04 }); T.fx.burst(s.x, s.y, 40, 10, 0.6); }
          dmSnd(T, 'dmLine'); dmSnd(T, 'dmCut'); dmShake(T, 9, 0.4); if (T.real) G.flash = Math.max(G.flash || 0, 0.15);
        } });
      }],
      [DMR.mirage.cut + 0.4, T => { const M = T.mirage; if (M) { for (const c of M.copies) T.fx.burst(c.x, c.y, 40, 14, 0.7); for (const w of M.swords || []) dmArms(T).unmake(w); } dmSnd(T, 'dmPop'); }],
      [4.3, T => { T.mirage = null; }],
    ],
    step(T, dt) {
      const M = T.mirage; if (!M) return; M.t += dt;
      // the held swords move with the copies holding them
      for (const w of M.swords || []) {
        if (w.unmakeAt !== undefined || !w.spot) continue;
        const s = w.spot, a = (s.out ? s.a : s.a + Math.PI) + Math.sin(M.t * 1.3 + s.ph) * 0.05, c = Math.cos(a), n = Math.sin(a);
        Object.assign(w, { x: s.x + c * 16, y: s.y + n * 16, u: 44 + Math.sin(M.t * 2.4 + s.ph) * 3 }); if (s.out) w.glowA = 0.3 + 0.12 * Math.sin(M.t * 3); w.d = vaUnit({ x: c, y: n, u: 0.05 }); w.side = vaSide(w.d);
      }
    },
  },

  // ---------------------------------------------------------------- Abyss (form 3)
  abyss: {
    form: 3, dur: 7.2,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.6, p: { ...DM_IDLE3, z: 120, head: -0.2, spread: 1.3, hR: { f: 8, s: 14, u: 16 }, wp: 0.4, hL: { f: 8, s: -14, u: 16 }, vp: 0.4 } },
      { t: 1.1, p: { z: 130, crouch: 0, lean: 0.3, head: 0.25, hR: { f: 20, s: 6, u: -30 }, wp: -1.4, hL: { f: 20, s: -6, u: -30 }, vp: -1.4, bR: { f: 14, s: 20, u: -20 }, bL: { f: 14, s: -20, u: -20 } } },
      { t: 5.8, p: { z: 140, head: 0.3 } },
      { t: 6.3, p: { ...DM_IDLE3, z: 30 } },
      { t: 7.2, p: { form: true } },
    ],
    ev: [
      [0.1, T => { dmLift(T, 1); T.flying = true; }],
      [1.1, T => {
        const K = DMR.abyss, C = dmMid(T), P = T.real ? G.player : null, Rm = T.real ? PIT.R : 560;
        dmSnd(T, 'dmTear'); dmSnd(T, 'dmSink'); dmShake(T, 7, 0.5); T.fx.ring(C.x, C.y, 200, 10, 0.5);
        // the spikes round the edge: shown first, then up
        T.fx.warn({ k: 'band', x: C.x, y: C.y, ang: 0, span: TAU, r0: Rm - K.edge, r: Rm }, 0.9, 'spikes', { then: () => { dmSnd(T, 'dmRise'); dmShake(T, 4, 0.3); } });
        T.fx.addLive({ life: K.open + 0.9, fragile: true, abyss: true, C, Rm, parts: [...Array(70)].map(() => ({ a: rand(TAU), r: rand(80, Rm), sp: rand(0.6, 1.6), hot: Math.random() < 0.3 })), tick: 0,
          step(T2, dt, h) {
            const left = K.open - h.t, f = left < 0.9 ? K.last : K.pull * (0.6 + 0.4 * Math.min(1, h.t / K.open));
            if (h.t < K.open) for (const e of [P, ...(T2.real ? G.allies : [])]) {
              if (!e || e.dead) continue;
              const dx = C.x - e.x, dy = C.y - e.y, d = Math.hypot(dx, dy); if (d < 4) continue;
              const v = f * (e === P ? 1 : 0.6) * dt; e.x += dx / d * Math.min(v, d); e.y += dy / d * Math.min(v, d);
            }
            for (const q of h.parts) { q.a += q.sp * dt * (300 / Math.max(60, q.r)); q.r -= (40 + 260 * (1 - q.r / h.Rm)) * dt * q.sp; if (q.r < 30) { q.r = rand(h.Rm * 0.6, h.Rm); q.a = rand(TAU); } }
            // the spikes, once up, cut anyone at the edge
            if (h.t > 0.9 && (h.tick -= dt) <= 0) { h.tick = 0.5; h.got = new Set(); dmHit(T2, 'spikes', { k: 'band', x: C.x, y: C.y, ang: 0, span: TAU, r0: h.Rm - K.edge, r: h.Rm }, h, C); }
            if (h.t >= K.open - 1.0 && !h.warned) { h.warned = true; T2.fx.warn(dmCircle(C, K.hole), 1.0, 'abyss', { then: () => { T2.fx.ring(C.x, C.y, K.hole, 10, 0.25); T2.fx.ring(C.x, C.y, 10, K.hole + 120, 0.5, 'pale'); dmShake(T2, 12, 0.6); dmSnd(T2, 'dmTearShut'); dmSnd(T2, 'dmStone'); if (T2.real) G.flash = Math.max(G.flash || 0, 0.3); } }); }
          },
          ground(L, T2, h) {
            const [X, Y] = dmScr(C.x, C.y), grow = clamp(h.t / 0.6, 0, 1) * (h.t > K.open ? Math.max(0, 1 - (h.t - K.open) / 0.3) : 1), R = (60 + 70 * Math.min(1, h.t / K.open)) * ART_S * grow;
            // the hole: black, its rim red-hot, the floor round it dimmed in rings
            for (let k = 4; k >= 1; k--) L.oval(X, Y, Math.round(R * (1 + k * 0.5)), Math.max(1, Math.round(R * (1 + k * 0.5) * TILT)), dmrA(DMRC.void, 0.18 * grow));
            // the edge of where it will close: a thin dark ring the whole time
            for (let i = 0; i < 96; i++) { if (i % 2) continue; const t = i / 96 * TAU, r = K.hole * ART_S; L.dot(Math.round(X + Math.cos(t) * r), Math.round(Y + Math.sin(t) * r * TILT), dmrA(DMRC.rim, 0.35 * grow)); }
            L.oval(X, Y, Math.round(R), Math.max(1, Math.round(R * TILT)), dmrA(DMRC.void, grow));
            for (let i = 0; i < 64; i++) { const t = i / 64 * TAU + h.t * 2, w = 1 + 0.08 * Math.sin(t * 5 + h.t * 9); L.dot(Math.round(X + Math.cos(t) * R * w), Math.round(Y + Math.sin(t) * R * w * TILT), i % 4 ? DMRC.red : DMRC.hot); }
            // what it drags in: streaks spiralling to it
            for (const q of h.parts) { const r = q.r * ART_S, x = X + Math.cos(q.a) * r, y = Y + Math.sin(q.a) * r * TILT, x2 = X + Math.cos(q.a - 0.12) * r * 1.04, y2 = Y + Math.sin(q.a - 0.12) * r * 1.04 * TILT; L.line(Math.round(x), Math.round(y), Math.round(x2), Math.round(y2), dmrA(q.hot ? DMRC.rim : DMRC.pale, 0.5 * grow)); }
            // the spikes round the edge
            if (h.t > 0.9) {
              const up = clamp((h.t - 0.9) / 0.25, 0, 1) * (h.t > K.open + 0.5 ? Math.max(0, 1 - (h.t - K.open - 0.5) / 0.4) : 1);
              for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, r = (h.Rm - 40 - (i % 3) * 18) * ART_S, x = Math.round(X + Math.cos(a) * r), y = Math.round(Y + Math.sin(a) * r * TILT), len = Math.round((8 + (i % 4) * 4) * up); L.line(x, y, x + (i % 2 ? 1 : -1), y - len, i % 2 ? DMRC.red : DMRC.deep); L.dot(x + (i % 2 ? 1 : -1), y - len - 1, DMRC.hot); }
            }
          } });
      }],
      [6.3, T => { T.flying = false; dmTouch(T, 0.6); }],
    ],
    step(T, dt) { if (T.t > 0.2 && T.t < 1.1) { const C = dmMid(T), b = T.base, d = Math.hypot(C.x - b.x, C.y - b.y), s = Math.min(d, 900 * dt); if (d > 1) { b.x += (C.x - b.x) / d * s; b.y += (C.y - b.y) / d * s; } } },
  },

  // ---------------------------------------------------------------- One Slice (form 3)
  slice: {
    form: 3, dur: 4.8,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.5, p: { ...DM_IDLE3, z: 90, head: -0.2, spread: 1.3, hR: { f: 4, s: 10, u: 30 }, wp: 1.5, hL: { f: 4, s: -10, u: 30 }, vp: 1.5, legs: [[3, 6, -42], [-4, -6, -38]] } },
      { t: 1.35, p: { z: 0, legs: null, crouch: 18, lean: 0.5, hR: { f: 22, s: 6, u: -34 }, wp: -1.4, hL: { f: 22, s: -6, u: -34 }, vp: -1.4, bR: { f: 16, s: 18, u: -22 }, xp: -1.2, bL: { f: 16, s: -18, u: -22 }, yp: -1.2 } },
      { t: 1.8, p: { ...DM_IDLE3, z: 80, spread: 1.2, hR: { f: 4, s: 10, u: 30 }, wp: 1.5, hL: { f: 4, s: -10, u: 30 }, vp: 1.5 } },
      { t: 2.4, p: { z: 0, crouch: 18, lean: 0.5, hR: { f: 22, s: 6, u: -34 }, wp: -1.4, hL: { f: 22, s: -6, u: -34 }, vp: -1.4, bR: { f: 16, s: 18, u: -22 }, xp: -1.2, bL: { f: 16, s: -18, u: -22 }, yp: -1.2 } },
      { t: 4.8, p: { form: true } },
    ],
    ev: [
      [0.0, T => { const C = dmMid(T), q = T.aimAt(); T.sliceC = C; T.slice0 = Math.atan2(q.y - C.y, q.x - C.x) + rand(-0.7, 0.7); }],   // (the first slice on your side of the lake, so you can see it)
      ...[[0.05, DMR.slice.first, 0], [1.45, DMR.slice.second, 1]].map(([at, dur, n]) => [at, T => {
        const K = DMR.slice, C = T.sliceC, safe = n ? T.slice0 + (Math.random() < 0.5 ? -1 : 1) * Math.PI * rand(0.45, 0.75) : T.slice0,   // (the second a quarter to a third of a turn round: far enough to run, near enough to see)
           Rm = T.real ? PIT.R + 40 : 600;
        T.fx.warn({ k: 'cone', x: C.x, y: C.y, ang: safe + Math.PI, span: TAU - K.safe, r: Rm }, dur, 'slice', { then: () => {
          dmShake(T, 11, 0.5); dmSnd(T, 'dmStone'); dmSnd(T, 'dmCrack'); T.fx.ring(C.x, C.y, 20, Rm, 0.6);
          for (let i = 0; i < 26; i++) { const a = safe + K.safe / 2 + rand(0, TAU - K.safe), r = rand(60, Rm * 0.95); T.fx.burst(C.x + Math.cos(a) * r, C.y + Math.sin(a) * r, 4, 6, 0.8); }
        } });
        // the cracks across the floor, and the one slice left lit
        T.fx.addLive({ life: dur + 0.5, fragile: true, slice: true, C, safe, Rm, dur, seeds: [...Array(18)].map(() => ({ a: safe + K.safe / 2 + 0.1 + rand(0, TAU - K.safe - 0.2), j: rand(9) })),
          ground(L, T2, h) {
            const [X, Y] = dmScr(C.x, C.y), k = clamp(h.t / h.dur, 0, 1), boom = h.t > h.dur ? Math.max(0, 1 - (h.t - h.dur) / 0.5) : 0;
            for (const s of h.seeds) {
              let px = X, py = Y; const R = h.Rm * ART_S * k;
              for (let i = 1; i <= 10; i++) { const r = R * i / 10, a = s.a + Math.sin(s.j + i * 1.7) * 0.06, x = Math.round(X + Math.cos(a) * r), y = Math.round(Y + Math.sin(a) * r * TILT); L.line(px, py, x, y, boom ? DMRC.hot : i % 3 ? DMRC.red : DMRC.deep); px = x; py = y; }
            }
            // the one slice left, lit pale as moonlight, its edges brighter
            { const pts = [[X, Y]]; for (let i = 0; i <= 12; i++) { const e = h.safe - DMR.slice.safe / 2 + DMR.slice.safe * i / 12; pts.push(dmScr(C.x + Math.cos(e) * h.Rm, C.y + Math.sin(e) * h.Rm)); } L.poly(pts, dmrA(DMRC.pale, 0.24 * Math.min(1, h.t / 0.3) * (1 - boom))); }
            for (const e of [h.safe - DMR.slice.safe / 2, h.safe + DMR.slice.safe / 2]) { const [X1, Y1] = dmScr(C.x + Math.cos(e) * h.Rm, C.y + Math.sin(e) * h.Rm); L.line(X, Y, X1, Y1, dmrA(DMRC.pale, 0.9 * (1 - boom)), 3, Math.floor(h.t * 10)); }
          } });
        if (n) dmSnd(T, 'dmLeap', 0.6);
      }]),
    ],
  },
};

for (const id in DM_RAID_MOVES) DM_ACTS[id] = DM_RAID_MOVES[id];
Object.assign(DMM, {
  wake: { far: 640, aim: 0.3, link: 4.2 }, rush: { far: 600, link: 4.1 }, mirage: { far: 2000, link: 4.1 }, abyss: { far: 2000, link: 6.8 }, slice: { far: 2000, link: 4.4 },
});
for (const id in DM_RAID_MOVES) DMM[id].end = DM_ACTS[id].dur;
Object.assign(RANGES.demon, { wake: 'any:14', rush: 'mid', mirage: 'any:14', abyss: 'any:18', slice: 'any:16' });
DM_FIGHT.acts[1].sets.push(['wake'], ['rush'], ['rush', 'hooks'], ['wake', 'kris'], ['plumage', 'rush']);
DM_FIGHT.acts[2].sets.push(['mirage'], ['abyss'], ['slice'], ['abyss', 'slice'], ['mirage', 'unseen'], ['grasp', 'slice'], ['crown', 'mirage']);
BOSSES.demon.lab.push('wake', 'rush', 'mirage', 'abyss', 'slice');

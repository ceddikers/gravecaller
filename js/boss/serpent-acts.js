'use strict';
// What the serpent does: at rest, on the move, and its five attacks (two before the sword, three
// with it), plus the moment it pulls the sword out of itself. Times are seconds; keys are poses
// (channels in serp-body.js). e: how it gets there (snap: fast then slow, hard: slow then fast).
// warn: [from, to, shape] is the exact shape that will be hit, saved when the warning starts.

// local art-pixel position of a world point, as the body sees it
function spLocal(b, w) { const Z = AU * b.sc, c = Math.cos(b.ang), n = Math.sin(b.ang), dx = (w.x - b.x) / Z, dy = (w.y - b.y) / Z; return { f: dx * c + dy * n, s: -dx * n + dy * c, u: (w.u === undefined ? w.z || 0 : w.u) / Z }; }
// a slither path: a wide ring round where it started, with the snake's own S laid on the ground
function spRing(b, sd, flat) {
  const Rp = 250, ph = b.dir - Math.PI / 2 + sd * AU / Rp, w = flat ? 0 : 13 * Math.sin(TAU * sd / 84) * AU;
  return { x: b.home.x + Math.cos(b.dir + Math.PI / 2) * Rp + Math.cos(ph) * (Rp + w), y: b.home.y + Math.sin(b.dir + Math.PI / 2) * Rp + Math.sin(ph) * (Rp + w) };
}
// the head looks at a world point, as far as its neck allows
function spLook(b, ch, w, k = 1, max = 1.7) { const a = angDiff(b.dir + ch.rot, Math.atan2(w.y - b.y, w.x - b.x)); ch.hy = lerp(ch.hy, clamp(a, -max, max), k); }
// the hunter runs round it during moves that hunt him (stage.js does the running)
const SP_RUN = (b, t) => ({ a: b.dir + 0.5 - t * 0.55, r: 250 });
// the sword held in the tail: raised behind and to its right, the blade up and forward, clear of its head
const SP_TAILED = { wb: 0, wm: 0, wt: 1, tw: 1, tx: 6, ts: 38, tu: 24, tsy: 0.55, tsp: -0.17, hood: 0.5, hu: 54, hx: 38, hp: -0.15, jaw: 0.08, hy: -0.1 };   // low, beside the coil, the blade forward and down
// Passing the sword. tp: the tail comes to the pommel of the sword in the jaws (and keeps that spot
// once it holds it). tg: the tail brings the sword it holds up beside the head. hg: the head moves its
// jaws onto the grip, turned across the blade, to bite it. Everything follows the sword itself, so
// both holders are on it before it changes hands.
function spHand(b, ch) {
  const S = b.swOut;
  if (ch.tp > 0.001 && S) {
    if (b.holder === 'm') b.tpAt = spLocal(b, { x: S.g.x - S.d.x * 6.5 * AU, y: S.g.y - S.d.y * 6.5 * AU, u: S.g.u - S.d.u * 6.5 * AU });
    const m = b.tpAt; if (m) { ch.tx = lerp(ch.tx, m.f, ch.tp); ch.ts = lerp(ch.ts, m.s, ch.tp); ch.tu = lerp(ch.tu, m.u, ch.tp); }
  }
  if (ch.tg > 0.001 && b.hat) { const m = spLocal(b, b.hat(-2, 17, -3)); ch.tx = lerp(ch.tx, m.f, ch.tg); ch.ts = lerp(ch.ts, m.s, ch.tg); ch.tu = lerp(ch.tu, m.u, ch.tg); }
  if (ch.hg > 0.001 && S) {
    if (b.holder === 't' || b.holder === 'w') { const w = b.biteAt(S.g), yw = Math.atan2(S.d.y, S.d.x) - Math.PI / 2; b.hgAt = { ...w, hy: angDiff(b.ang, yw), sp: Math.asin(clamp(S.d.u, -1, 1)) }; }
    const m = b.hgAt; if (m) { ch.hx = lerp(ch.hx, m.f, ch.hg); ch.hs = lerp(ch.hs, m.s, ch.hg); ch.hu = lerp(ch.hu, m.u, ch.hg); ch.hy = lerp(ch.hy, m.hy, ch.hg); ch.hp = lerp(ch.hp, -0.1, ch.hg); ch.sy = lerp(ch.sy, 0, ch.hg); ch.sp = lerp(ch.sp, m.sp, ch.hg); }
  }
}
// jaws to tail: the head lowers and turns so the pommel comes back over the coil, and the tail reaches for it
const SP_TAKE = { hx: 14, hs: 22, hu: 34, hy: 1.6, hp: -0.25, sp: 0, sy: 0, tw: 1, tp: 1, sway: 0, hood: 0.6, k: 11 };

// ---- an underground hunter: the tail or the blade, moving toward the target, coming up three times
function spTunnel(b, o) {
  return { x: o.x, y: o.y, ang: Math.atan2(b.target().y - o.y, b.target().x - o.x), st: 'go', t: 0, n: 0, of: o.n || 3, trail: { pts: [{ x: o.x, y: o.y }], age: 0, keep: 99, seed: Math.random() * 99, venom: o.venom }, last: 0, ...o };
}
function spTunnelStep(b, T, dt, cb) {
  T.t += dt;
  if (T.st === 'go') {
    const tg = b.target(), want = Math.atan2(tg.y - T.y, tg.x - T.x), d = Math.hypot(tg.x - T.x, tg.y - T.y);
    T.ang += clamp(angDiff(T.ang, want), -T.turn * dt, T.turn * dt);
    const v = T.speed * Math.min(1, T.t / 0.15);
    T.x += Math.cos(T.ang) * v * dt; T.y += Math.sin(T.ang) * v * dt;
    if (Math.hypot(T.x - T.trail.pts[T.trail.pts.length - 1].x, T.y - T.trail.pts[T.trail.pts.length - 1].y) > 10) T.trail.pts.push({ x: T.x, y: T.y });
    if ((T.last += dt) > 0.05) { T.last = 0; FX.dust(T.x, T.y, 3, T.ang + Math.PI, { speed: 90, up: 70, size: 6, color: SP_DUST, life: 0.5 }); FX.burst(T.x, T.y, 1, '#2e2a1c', { z: 4, speed: 70, up: 140, grav: 700, life: 0.4, size: 4 }); }
    if (d < 26 || T.t > T.travel) { T.st = 'rumble'; T.t = 0; const r = (T.n === T.of - 1 ? T.big : T.r) * (b.reach || 1); T.shape = Shape.circle(T.x, T.y, r); b.dyn.push({ s: T.shape, t: 0, dur: T.wait }); cb('rumble', T); }
  } else if (T.st === 'rumble') {
    if (Math.random() < dt * 30) FX.dust(T.x + (Math.random() - 0.5) * 40, T.y + (Math.random() - 0.5) * 24, 1, null, { speed: 40, up: 60, size: 5, color: SP_DUST, life: 0.4 });
    if (T.t > T.wait) { T.st = 'up'; T.t = 0; cb('up', T); if (b.onUp) b.onUp(T); }
  } else if (T.st === 'up') {
    if (T.t > T.hold) { T.n++; T.t = 0; T.st = T.n >= T.of ? 'done' : 'go'; cb(T.st === 'done' ? 'done' : 'down', T); }
  }
}

const SP_ACTS = {
  // ================================================================ phase 1
  rest: {
    name: 'At rest', phase: 1, loop: 9, line: 'It tastes the air, watches, and now and then turns on the sword stuck in its back.',
    keys: [
      { t: 0, p: {} },
      { t: 2.0, p: { hy: 0.55, hs: 3, hu: 56 } },
      { t: 3.4, p: { hy: 0.5, hs: 2 } },
      { t: 4.4, p: { hy: 0, hs: -4, hu: 54 } },
      // it turns on the sword in its back and hisses at it
      { t: 5.5, p: { hx: 4, hs: 22, hu: 40, hy: 1.9, hp: -0.55, hood: 0.55, jaw: 0.1, sway: 0.4 } },
      { t: 6.0, p: { jaw: 0.6, hood: 0.8, lit: 0.3 }, e: 'snap' },
      { t: 6.6, p: { jaw: 0.15, hood: 0.5, lit: 0 } },
      { t: 7.8, p: { hx: 38, hs: -4, hu: 54, hy: 0, hp: -0.25, hood: 0.2, jaw: 0.05, sway: 1 } },
    ],
  },
  slither: {
    name: 'Slither', phase: 1, loop: 7, go: true, path: spRing, speed: 64, line: 'It moves the way snakes do: every part of it follows the head along the same track.',
    keys: [{ t: 0, p: { hu: 15, hp: -0.06, hood: 0.08, sway: 0.15, k: 34, coil: 0, jaw: 0 } }],
  },
  spit: {
    name: 'Bile Fan', phase: 1, dur: 3.8, isNew: true, line: 'Attack 1: it rears up, flares its hood, and sprays venom across a wide fan. Where it lands, it pools.',
    warn: [[0.4, 1.3, b => Shape.cone(b.x, b.y, b.dir, 2.0, 340)]],
    keys: [
      { t: 0, p: {} },
      { t: 0.4, p: { hx: 18, hu: 76, hp: 0.32, hy: -0.95, hood: 1, lit: 1, jaw: 0.4, nb: 0.9, rc: 24, k: 16, sway: 0 }, e: 'snap' },
      { t: 1.2, p: { hu: 78, hp: 0.36 } },
      { t: 1.32, p: { hy: -0.85, jaw: 1, hp: -0.12, hx: 30, hu: 66 }, e: 'in' },
      { t: 1.86, p: { hy: 0.98, hx: 42, hu: 58, hp: -0.34 }, e: 'lin' },
      { t: 2.3, p: { hy: 1.08, jaw: 0.5, hu: 55, hp: -0.3 }, e: 'out' },
      { t: 2.7, p: {} },
      { t: 3.6, p: { hx: 38, hu: 54, hp: -0.25, hy: 0, hood: 0.2, lit: 0, jaw: 0.05, nb: 0, rc: 27, k: 12, sway: 1 } },
    ],
    live(b, ch, t) { if (t > 0.4 && t < 1.3) ch.hs += Math.sin(t * 47) * 0.7; },
    tick(b, dt, t) {
      if (t < 1.3 || t > 1.9) return;
      b.sprayT = (b.sprayT || 0) + dt;
      while (b.sprayT > 0.018) {
        b.sprayT -= 0.018;
        const m = b.mouth(), a = b.ang + b.hyaw + (Math.random() - 0.5) * 0.16, d = 130 + Math.random() * 210;
        b.spit(m, { x: b.x + Math.cos(a) * d, y: b.y + Math.sin(a) * d }, { time: 0.32 + d / 900, pool: Math.random() < 0.3 ? 4.5 + Math.random() : 0, r: 26 + Math.random() * 18, big: Math.random() < 0.3 });
      }
    },
  },
  burrow: {
    name: 'Underfang', phase: 1, dur: 7.0, isNew: true, run: SP_RUN, line: 'Attack 2: it drives its tail into the ground. The tail hunts you from below and bursts up three times.',
    keys: [
      { t: 0, p: {} },
      { t: 0.45, p: { hu: 36, hx: 38, hp: -0.18, hood: 0.7, lit: 0.6, rc: 23, tw: 1, tx: -24, ts: 30, tu: 50, k: 14, sway: 0 }, e: 'snap' },
      { t: 0.85, p: { tu: 54, tx: -26 } },
      { t: 1.0, p: { tu: -38, tx: 4, ts: 46, k: 24 }, e: 'hard' },
      { t: 1.4, p: { k: 12, rc: 21 } },
      { t: 5.8, p: { tu: -38 } },
      { t: 6.1, p: { tu: 34, tx: -12, ts: 40, k: 16 }, e: 'snap' },
      { t: 6.9, p: { hx: 38, hu: 54, hp: -0.25, hood: 0.2, lit: 0, rc: 27, tw: 0, tu: 8, tx: -30, k: 12, sway: 1 } },
    ],
    live(b, ch, t) {
      if (t > 0.45 && t < 0.98) ch.tu += Math.sin(t * 38) * 1.6;
      if (b.tun) spLook(b, ch, b.tun, clamp((t - 1) * 3, 0, 1) * clamp((6.2 - t) * 2, 0, 1));
      if (t > 1.1 && t < 5.8) { ch.hood = 0.6 + Math.sin(t * 6) * 0.12; ch.lit = b.tun && b.tun.st === 'rumble' ? 1 : 0.5; }
    },
    ev: [
      [0.99, b => { const p = b.point(4, 46); b.hole(p.x, p.y, 12); b.dig(p.x, p.y, 22); FX.crack(p.x, p.y, 60, 1.6); Cam.shake(5, 0.25); b.freeze = 0.06; }],
      [1.05, b => { const p = b.point(4, 46); b.tun = spTunnel(b, { x: p.x, y: p.y, speed: 330, turn: 2.8, travel: 0.8, wait: 0.48, hold: 0.36, r: 64, big: 92 }); b.trails.push(b.tun.trail); }],
      [6.08, b => { const p = b.point(4, 46); b.dig(p.x, p.y, 26); b.tun = null; for (const tr of b.trails) tr.keep = tr.age + 1.2; }],
    ],
    tick(b, dt, t) {
      const T = b.tun; if (!T) return;
      if (T.st !== 'done') spTunnelStep(b, T, dt, (what, T) => {
        if (what === 'up') {
          const big = T.n === T.of - 1;
          b.t2 = { x: T.x, y: T.y, h: 0, tall: big ? 84 : 62, lean: Math.random() < 0.5 ? 1 : -1, ang: T.ang, up: true };
          b.hole(T.x, T.y, big ? 15 : 11); b.dig(T.x, T.y, big ? 30 : 18);
          FX.crack(T.x, T.y, big ? 110 : 70, 1.4); FX.ring(T.x, T.y, 10, big ? 120 : 80, '#8a9a5a', 0.35, 5);
          Cam.shake(big ? 9 : 5, 0.3); b.freeze = 0.05;
        }
        if (what === 'down' || what === 'done') { if (b.t2) b.t2.up = false; b.trails.push((T.trail = { pts: [{ x: T.x, y: T.y }], age: 0, keep: 99, seed: Math.random() * 99 })); }
      });
      if (b.t2) { b.t2.h = clamp(b.t2.h + dt * (b.t2.up ? 9 : -4), 0, 1); if (!b.t2.up && b.t2.h <= 0) b.t2 = null; }
    },
  },

  // ================================================================ the sword comes out
  tear: {
    name: 'The Unsheathing', phase: 3, dur: 5.6, isNew: true, line: 'Between the halves: it bites the hilt stuck in its own back and tears the sword out.',
    keys: [
      { t: 0, p: { rb: 0, pull: 0 } },
      { t: 0.5, p: { hood: 0.6, jaw: 0.2, sway: 0, k: 9 } },
      { t: 1.15, p: { rb: 1, jaw: 0.8, hood: 0.8, lit: 0.3 } },
      { t: 1.34, p: { jaw: 0.75 } },
      { t: 1.42, p: { jaw: 0.2, wb: 0, wm: 1, ali: 1, k: 20 }, e: 'snap' },
      { t: 1.9, p: { pull: 0.18 }, e: 'out' },
      { t: 2.3, p: { pull: 0.24 } },
      { t: 2.75, p: { pull: 1.0 }, e: 'hard' },
      { t: 2.8, p: { rb: 0, pull: 1, hx: 30, hs: 30, hu: 74, hp: 0.2, hy: 0.6, hood: 1, lit: 1 }, e: 'lin' },
      { t: 3.2, p: { ali: 0, hx: 40, hs: -4, hu: 66, hy: -0.2, sp: 0.4, sy: 0.15, pull: 0, k: 12 }, e: 'snap' },
      { t: 4.1, p: { hy: 0.1, sp: 0.3 } },
      { t: 5.2, p: { ...SP_ARMED, hood: 0.5, lit: 0, sway: 1 } },
    ],
    live(b, ch, t, dt) {
      const im = b.impale; if (!im || !b.hat) return;
      // reach for the hilt, then drag it out along the blade
      if (ch.rb > 0.001 || ch.pull > 0.001) {
        const g = spLocal(b, { x: im.g.x, y: im.g.y, u: im.g.u }), dl = spLocal(b, { x: b.x + im.d.x, y: b.y + im.d.y, u: im.d.u });
        const back = Math.hypot(g.f - ch.bx * 0.4, g.s), Fh = { f: (g.f - 10) / Math.max(1, Math.hypot(g.f - 10, g.s)), s: g.s / Math.max(1, Math.hypot(g.f - 10, g.s)) };
        const pullD = (b.pullFrom || 0) + ch.pull * 80, k = Math.max(ch.rb, ch.pull > 0 ? 1 : 0);
        if (ch.pull < 0.001) b.pullG = g;
        const G0 = ch.pull > 0.001 && b.pullG ? b.pullG : g;
        const want = { f: G0.f - dl.f * pullD - Fh.f * 3, s: G0.s - dl.s * pullD - Fh.s * 3, u: G0.u - dl.u * pullD + 4 };
        // the mouth, not the middle of the head, goes on the hilt
        if (b.mouthErr) { want.f -= b.mouthErr.f; want.s -= b.mouthErr.s; want.u -= b.mouthErr.u; }
        ch.hx = lerp(ch.hx, want.f, k); ch.hs = lerp(ch.hs, want.s, k); ch.hu = lerp(ch.hu, Math.max(14, want.u), k);
        ch.hy = lerp(ch.hy, Math.atan2(Fh.s, Fh.f), k); ch.hp = lerp(ch.hp, -0.75, k);
        if (t > 1.42 && t < 2.8) { ch.hs += Math.sin(t * 61) * 1.3; ch.hu += Math.sin(t * 47) * 0.9; ch.lift = 6; }
        void back;
      }
      const m = b.hat(5, 0, -1.6), hc = b.J ? b.J.head : null;
      if (hc) b.mouthErr = { f: (spLocal(b, { x: m.x, y: m.y, u: m.u }).f - spLocal(b, hc).f), s: (spLocal(b, { x: m.x, y: m.y, u: m.u }).s - spLocal(b, hc).s), u: (m.u - hc.u) / AU / b.sc };
    },
    ev: [
      [1.42, b => { const m = b.mouth(); FX.burst(m.x, m.y, 6, '#d8dcd0', { z: m.z, speed: 160, up: 120, life: 0.25, size: 3 }); b.freeze = 0.05; }],
      [2.74, b => { b.torn = true; const p = b.J.pts[SP_IMPALE]; for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, d = 40 + Math.random() * 120; b.spit({ x: p.x, y: p.y, z: p.u + 20 }, { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d }, { time: 0.4 + Math.random() * 0.3, kind: Math.random() < 0.6 ? 'blood' : 'venom', pool: Math.random() < 0.2 ? 3 : 0, r: 20, big: 1 }); } Cam.shake(7, 0.4); FX.ring(p.x, p.y, 10, 140, '#a8d030', 0.4, 5); b.freeze = 0.08; }],
      [3.1, b => { const s = b.bladeAt(1); for (let i = 0; i < 10; i++) { const a = Math.random() * TAU, d = 60 + Math.random() * 120; b.spit({ x: s.x, y: s.y, z: s.z }, { x: s.x + Math.cos(a) * d, y: s.y + Math.sin(a) * d }, { time: 0.45, kind: 'blood' }); } }],
    ],
    tick(b, dt, t) {
      if (t > 1.6 && t < 2.8 && b.J) {
        b.bleed = (b.bleed || 0) + dt;
        const p = b.J.pts[SP_IMPALE];
        while (b.bleed > 0.06) { b.bleed -= 0.06; const a = Math.random() * TAU, d = 15 + Math.random() * 50; b.spit({ x: p.x, y: p.y, z: p.u + 16 }, { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d }, { time: 0.35, kind: Math.random() < 0.7 ? 'blood' : 'venom' }); }
      }
    },
  },

  // ================================================================ phase 2: the sword
  guard: {
    name: 'At rest, armed', phase: 2, loop: 8, armed: true, torn: true, line: 'The sword in its jaws, held by the grip like a dog with a stick, the blade out to its right.',
    keys: [
      { t: 0, p: {} },
      { t: 2.2, p: { sp: 0.05, hu: 56, hp: -0.2, hy: -0.2 } },
      { t: 3.6, p: { sp: 0.22, hu: 60, hp: -0.1, hy: 0.1 } },
      { t: 5.0, p: { hy: 0.5, hs: 4, sy: 0.35, hood: 0.7, lit: 0.25 }, e: 'snap' },
      { t: 5.8, p: { hy: 0.45 } },
      { t: 7.0, p: { hy: 0, hs: -4, sy: 0.15, hood: 0.45, lit: 0 } },
    ],
  },
  stalk: {
    name: 'Slither, armed', phase: 2, loop: 7, go: true, path: spRing, speed: 70, armed: true, torn: true, line: 'On the move it lifts the blade clear of the ground.',
    keys: [{ t: 0, p: { hu: 22, hp: 0.02, hood: 0.3, sway: 0.15, k: 34, coil: 0, sp: 0.45, sy: 0.4 } }],
  },
  swapT: {
    name: 'Jaws to tail', phase: 2, dur: 2.7, armed: true, torn: true, isNew: true, line: 'It turns its head back, its tail winds round the pommel, both hold the sword, then the jaws let go.',
    keys: [
      { t: 0, p: { tp: 0, tg: 0, hg: 0 } },
      { t: 0.6, p: { ...SP_TAKE } },
      { t: 0.85, p: { tp: 1 } },
      { t: 1.0, p: { wm: 0, wt: 1, jaw: 0.45 } },
      { t: 1.45, p: { jaw: 0.1, tsy: 1.5, tsp: 0.05 } },
      { t: 2.0, p: { ...SP_TAILED, tp: 0, hs: -4, sway: 1, k: 11 } },
      { t: 2.6, p: {} },
    ],
    live: (b, ch) => spHand(b, ch),
  },
  guardT: {
    name: 'At rest, tail grip', phase: 2, loop: 8, armed: true, torn: true, isNew: true, line: 'The sword wound in the end of its tail, held up like a sting. Now and then it spins the blade.',
    keys: [
      { t: 0, p: { ...SP_TAILED } },
      { t: 2.6, p: { hy: 0.3, hs: 2, sp: 1.05 } },
      { t: 3.8, p: { hy: -0.1, hs: -4, sp: 0.95 } },
      // a flourish: the tail turns the whole sword round once
      { t: 4.4, p: { tsy: 0.4, tu: 70, hood: 0.7 } },
      { t: 5.3, p: { tsy: 0.4 + TAU, tu: 62, hood: 0.5 }, e: 'io' },
      { t: 8, p: { tsy: 0.4 + TAU } },
    ],
    live(b, ch) { const c = b.clock; ch.tu += Math.sin(c * 1.3) * 3; ch.ts += Math.sin(c * 0.9 + 1) * 3; ch.tx += Math.sin(c * 0.7) * 2; },
  },
  stalkT: {
    name: 'Slither, tail grip', phase: 2, loop: 7, go: true, path: spRing, speed: 66, armed: true, torn: true, isNew: true, line: 'It drags the greatsword behind it by the tail, the point scraping the ground.',
    keys: [{ t: 0, p: { ...SP_TAILED, hu: 22, hp: 0.02, hood: 0.3, sway: 0.15, k: 34, coil: 0, tx: 12, ts: 0, tu: 34, tsy: 0, tsp: -0.48 } }],
    tick(b) { const s = b.J && b.bladeAt(1); if (s && s.z < 14 && Math.random() < 0.45) { FX.bitBurst(s.x, s.y, 3, 2, { cols: ['#fffbe8', '#ffd890', '#5a3a1a'], speed: 140, up: 120, life: 0.25 }); if (Math.random() < 0.3) FX.dust(s.x, s.y, 1, null, { speed: 50, size: 5, color: SP_DUST, life: 0.4 }); } },
  },
  swapM: {
    name: 'Tail to jaws', phase: 2, dur: 2.7, armed: true, torn: true, isNew: true, line: 'The tail brings the sword up beside its head; it turns and bites the grip, and the tail lets go.',
    keys: [
      { t: 0, p: { ...SP_TAILED, tp: 0, tg: 0, hg: 0 } },
      { t: 0.6, p: { tg: 1, tsy: 1.5, tsp: 0.06, hy: 0.45, hood: 0.6, sway: 0, k: 11 } },
      { t: 0.75, p: { jaw: 0.55 } },
      { t: 1.0, p: { hg: 1 } },
      { t: 1.1, p: { jaw: 0.12 } },
      { t: 1.2, p: { wt: 0, wm: 1 } },
      { t: 2.0, p: { ...SP_ARMED, tg: 0, hg: 0, tw: 0, tu: 8, tx: -30, ts: 40, hs: -4, hy: 0, sway: 1 } },
      { t: 2.6, p: {} },
    ],
    live: (b, ch) => spHand(b, ch),
  },
  reap: {
    name: 'Tail Reap', phase: 2, dur: 3.6, armed: true, torn: true, isNew: true, line: 'Tail grip: it looks back over its shoulder, then the tail sweeps the sword right across its back. Behind it is not safe.',
    warn: [[0.45, 1.27, b => Shape.band(b.x, b.y, b.dir + Math.PI, 3.4, 50, 305)]],
    keys: [
      { t: 0, p: { ...SP_TAILED, rw: 0, phi: Math.PI + 1.2 } },
      { t: 0.45, p: { rw: 1, phi: Math.PI + 1.62, tu: 18, tsp: 0.08, hy: -1.7, hs: -12, hu: 46, hp: -0.25, hood: 1, lit: 0.8, rc: 23, sway: 0, k: 14 }, e: 'snap' },
      { t: 1.2, p: { phi: Math.PI + 1.72, tu: 16 } },
      { t: 1.4, p: { phi: Math.PI + 0.1, k: 34, hy: -0.6 }, e: 'in' },
      { t: 1.62, p: { phi: Math.PI - 1.78, tu: 20, hy: 0.4 }, e: 'carry' },
      { t: 2.25, p: { phi: Math.PI - 1.82 } },
      { t: 3.4, p: { ...SP_TAILED, rw: 0, phi: Math.PI - 1.82, k: 11, sway: 1, lit: 0, rc: 27 } },
    ],
    live(b, ch) {
      if (ch.rw > 0.001) { const R = 60; ch.tx = lerp(ch.tx, R * Math.cos(ch.phi), ch.rw); ch.ts = lerp(ch.ts, R * Math.sin(ch.phi), ch.rw); ch.tsy = lerp(ch.tsy, ch.phi, ch.rw); }
    },
    ev: [[1.27, b => { FX.slash({ x: b.x, y: b.y, ang: b.dir + Math.PI, a0: 1.7, a1: -1.75, r: 300, w: 42, z: 14, cols: SP_SLASH, life: 0.28, sweep: 0.36 }); Cam.shake(6, 0.3); }]],
    tick(b, dt, t) { if (t > 1.27 && t < 1.66) { const s = b.bladeAt(0.9); if (s && Math.random() < 0.7) FX.dust(s.x, s.y, 2, null, { speed: 120, up: 60, size: 7, color: SP_DUST, life: 0.5 }); } },
  },
  wheel: {
    name: 'Grave Wheel', phase: 2, dur: 3.8, armed: true, torn: true, isNew: true, line: 'Attack 3: it coils low, then whips its whole body round once, the blade sweeping everything around it. Right against its coil is safe.',
    warn: [[0.45, 1.3, b => Shape.band(b.x, b.y, 0, TAU, 62, 285)]],
    keys: [
      { t: 0, p: {} },
      { t: 0.45, p: { hu: 20, hx: 42, hs: 0, hy: -1.5, hp: -0.06, rc: 21, hood: 1, lit: 0.8, sp: 0.02, sy: 0, k: 16, sway: 0, rot: 0.4, jaw: 0.1 }, e: 'snap' },
      { t: 1.15, p: { rot: 0.48, hu: 18 } },
      { t: 1.5, p: { rot: -2.4, k: 30 }, e: 'in' },
      { t: 1.92, p: { rot: -TAU - 0.4, hu: 22 }, e: 'carry' },
      { t: 2.5, p: { rot: -TAU - 0.46 } },
      { t: 3.5, p: { ...SP_ARMED, rot: -TAU, k: 12, sway: 1, lit: 0 } },
    ],
    ev: [[1.3, b => { FX.slash({ x: b.x, y: b.y, ang: b.dir + 0.3, a0: 0, a1: -TAU, r: 275, w: 46, z: 16, cols: SP_SLASH, life: 0.3, sweep: 0.58 }); Cam.shake(6, 0.35); FX.ring(b.x, b.y, 60, 280, '#8a9a5a', 0.45, 6); }]],
    tick(b, dt, t) {
      if (t < 1.3 || t > 1.95) return;
      const s = b.bladeAt(0.85); if (s && Math.random() < 0.7) FX.dust(s.x, s.y, 2, null, { speed: 120, up: 60, size: 7, color: SP_DUST, life: 0.5 });
    },
  },
  cleave: {
    name: 'Furrow Cleave', phase: 2, dur: 7.9, armed: true, torn: true, isNew: true, run: SP_RUN, line: 'Attack 4: it hands the sword to its tail, slams it down, then drags the blade under the ground after you and cuts up through the floor.',
    warn: [[1.3, 2.08, b => Shape.lane(b.x, b.y, b.dir, 330, 74)]],
    keys: [
      { t: 0, p: { tp: 0, tg: 0, hg: 0 } },
      // the head turns back, and the tail winds round the pommel of the sword in its jaws
      { t: 0.45, p: { ...SP_TAKE } },
      { t: 0.7, p: { tp: 1 } },
      { t: 0.82, p: { wm: 0, wt: 1, jaw: 0.4 } },
      // up it goes: a tower of tail with a sword on top
      { t: 1.35, p: { tp: 0, jaw: 0.1, tx: -8, ts: 8, tu: 124, tsp: 1.25, tsy: Math.PI, hx: 42, hs: -14, hu: 48, hy: 0, hp: -0.12, hood: 1, lit: 1, rc: 23, k: 13 } },
      { t: 1.8, p: { tu: 130, tsp: 1.35, tx: -14 } },
      // down
      { t: 2.02, p: { tx: 66, ts: 16, tu: 22, tsy: 0, tsp: -0.62, hs: -32, hy: -0.15, k: 60 }, e: 'in' },
      { t: 2.6, p: { tu: 20, k: 16 } },
      // into the ground with it
      { t: 2.85, p: { tu: -30, tx: 72, wt: 0, ww: 1, k: 16, coat: 1 }, e: 'in' },
      { t: 5.7, p: { tu: -30 } },
      // it pulls the tail out where it went in, and gives the sword back to its jaws
      { t: 6.0, p: { tu: 40, tx: 10, ts: 30, ww: 0, wt: 1, tsy: 1.4, tsp: 0.05, hs: 0, hy: 0.4, coat: 0.6 }, e: 'snap' },
      { t: 6.45, p: { tg: 1, hy: 0.5, jaw: 0.55 } },
      { t: 6.75, p: { hg: 1 } },
      { t: 6.85, p: { jaw: 0.12 } },
      { t: 6.95, p: { ww: 0, wt: 0, wm: 1 } },
      { t: 7.7, p: { ...SP_ARMED, coat: 0, tg: 0, hg: 0, tw: 0, tu: 8, tx: -30, ts: 40, k: 12, sway: 1, lit: 0, hs: -4, hy: 0 } },
    ],
    live(b, ch, t) {
      // the tail meets the jaws to pass the sword
      spHand(b, ch);
      if (b.fur) spLook(b, ch, b.fur, clamp((t - 2.6) * 3, 0, 1) * clamp((6 - t) * 2, 0, 1), 1.2);
    },
    ev: [
      [2.08, b => { const s = b.bladeAt(1); FX.crack(s.x, s.y, 120, 1.8); FX.star(s.x, s.y, 4, 1.4); FX.ring(s.x, s.y, 10, 110, '#8a9a5a', 0.4, 6); b.dig(s.x, s.y, 26); Cam.shake(10, 0.35); b.freeze = 0.08; b.slam = { x: s.x, y: s.y }; FX.slash({ x: b.x, y: b.y, ang: b.dir, a0: 1.9, a1: -0.25, r: 190, w: 34, z: 10, tilt: Math.PI / 2, cols: SP_SLASH, life: 0.22, sweep: 0.06 }); }],
      [2.6, b => { const s = b.slam; b.fur = spTunnel(b, { x: s.x, y: s.y, speed: 340, turn: 2.4, travel: 1.5, wait: 0.55, hold: 0.55, r: 80, big: 80, n: 1, venom: true }); b.trails.push(b.fur.trail); b.hole(b.point(70, 16).x, b.point(70, 16).y, 10); }],
      [5.95, b => { const p = b.point(70, 16); b.dig(p.x, p.y, 22); for (const tr of b.trails) tr.keep = tr.age + 1.4; }],
    ],
    tick(b, dt, t) {
      const T = b.fur;
      if (T && T.st !== 'done') spTunnelStep(b, T, dt, (what, T) => {
        if (what === 'up') { b.dig(T.x, T.y, 30); FX.crack(T.x, T.y, 90, 1.4); b.hole(T.x, T.y, 12); Cam.shake(8, 0.3); b.freeze = 0.06; b.t2 = { x: T.x, y: T.y, h: 0, tall: 46, lean: 0, ang: T.ang, up: true, sword: true }; FX.slash({ x: T.x - Math.cos(T.ang) * 40, y: T.y - Math.sin(T.ang) * 40, ang: T.ang, a0: -0.5, a1: 1.7, r: 120, w: 30, z: 0, tilt: Math.PI / 2, cols: SP_SLASH, life: 0.24, sweep: 0.07 }); }
        if (what === 'done') { if (b.t2) b.t2.up = false; }
      });
      if (b.t2) { b.t2.h = clamp(b.t2.h + dt * (b.t2.up ? 9 : -3.5), 0, 1); if (!b.t2.up && b.t2.h <= 0) b.t2 = null; }
      // the blade under the ground: only its point shows, like a fin, until it cuts up
      if (T) {
        const a = T.ang, up = T.st === 'up' ? smooth(clamp(T.t / 0.14, 0, 1)) * (1 - smooth(clamp((T.t - 0.32) / 0.22, 0, 1))) : 0, sink = T.st === 'done' ? clamp(1 - T.t * 3, 0, 1) : 1;
        const tilt = lerp(-0.55, 0.35, up), d = { x: Math.cos(a) * Math.sin(tilt), y: Math.sin(a) * Math.sin(tilt), u: Math.cos(tilt) };
        const gu = lerp(-62, 18, up) - (1 - sink) * 60;
        b.swW = { g: { x: T.x - d.x * 20 * AU, y: T.y - d.y * 20 * AU, u: gu * AU }, d, n: { x: -Math.sin(a), y: Math.cos(a), u: 0 } };
        if (T.st === 'go') { if (Math.random() < 0.6) FX.burst(T.x, T.y, 1, '#c2e040', { z: 2, speed: 60, up: 90, grav: 600, life: 0.3, size: 3 }); if (Math.random() < 0.35) FX.bitBurst(T.x, T.y, 8, 2, { cols: ['#f4ffc8', '#c2e040', '#3e5810'], speed: 120, up: 160, life: 0.3 }); }
      }
    },
  },
  lunge: {
    name: 'Venom Lance', phase: 2, dur: 4.8, armed: true, torn: true, isNew: true, line: 'Attack 5: venom runs down the blade, it turns the sword point-first, coils like a spring and shoots across the arena.',
    warn: [[1.6, 2.1, b => Shape.lane(b.x, b.y, b.dir, 400, 76)]],
    keys: [
      { t: 0, p: {} },
      { t: 0.45, p: { hp: -0.45, hy: 0.25, sp: -0.42, jaw: 0.14, hood: 0.7, lit: 0.7, coat: 0, sway: 0, hu: 58 } },
      { t: 1.35, p: { coat: 1, hp: -0.4 }, e: 'lin' },
      { t: 1.65, p: { hx: 6, hu: 22, hs: 0, hp: -0.02, nb: 1.5, rc: 20, hy: 0, sy: 1.5, sp: 0.02, k: 16 }, e: 'snap' },
      { t: 2.1, p: { hx: 2, hu: 20 } },
      { t: 2.4, p: { coil: 0, bx: 56, hx: 108, hu: 17, hp: -0.06, nb: 0, k: 30, hood: 1 }, e: 'out' },
      { t: 2.72, p: { hx: 112, sp: 0.8, hp: 0.15, hu: 26 }, e: 'snap' },
      { t: 3.3, p: { sp: 0.7 } },
      { t: 4.5, p: { ...SP_ARMED, coat: 0, coil: 1, bx: 26, k: 10, sway: 1, lit: 0 } },
    ],
    go(b, t) { const q = clamp((t - 2.04) / 0.4, 0, 1); return [t < 2.04 ? -12 * smooth(clamp((t - 1.35) / 0.3, 0, 1)) : -12 + 312 * (b.goK || 1) * spRamp(x => 1 - Math.pow(1 - x, 2.2), 5)(q), 0]; },
    ev: [
      [2.1, b => { FX.slash({ x: b.x, y: b.y, ang: b.dir, z: 18, thrust: true, w: 18, len: 360, sweep: 0.06, life: 0.24, cols: SP_SLASH }); Cam.shake(6, 0.3); }],
      [2.66, b => { const s = b.bladeAt(1); for (let i = 0; i < 16; i++) { const a = b.dir + (Math.random() - 0.5) * 1.6, d = 70 + Math.random() * 170; b.spit({ x: s.x, y: s.y, z: s.z }, { x: s.x + Math.cos(a) * d, y: s.y + Math.sin(a) * d }, { time: 0.4 + d / 900, pool: Math.random() < 0.35 ? 4 : 0, r: 24 + Math.random() * 12 }); } }],
    ],
    tick(b, dt, t) {
      if (t > 2.1 && t < 2.45) { b.trailT = (b.trailT || 0) + dt; if (b.trailT > 0.05) { b.trailT = 0; const m = b.mouth(); b.pool(m.x, m.y, 26 + Math.random() * 8, 4.5); FX.dust(m.x, m.y, 4, b.dir + Math.PI, { speed: 140, size: 7, color: SP_DUST }); } }
      if (t > 0.5 && t < 1.4 && Math.random() < 0.5) { const m = b.mouth(); b.spit(m, { x: m.x + (Math.random() - 0.5) * 14, y: m.y + (Math.random() - 0.5) * 8 }, { time: 0.22 }); }
    },
  },
};

// ================================================================ for the fight
// The fight's own movements: slithering anywhere (the body follows the head's own track), five more
// attacks so each half has enough to mix, and the moments that aren't attacks (waking, reeling, being
// knocked down and getting up, the last act, and dying). An act that doesn't say what holds the sword
// keeps it where it is (play's o.grip).
const spTrack = (b, s) => b.trailAt(s);
const SP_HOME = { hx: 38, hs: -4, hu: 54, hp: -0.25, hy: 0, hood: 0.2, lit: 0, jaw: 0.05, nb: 0, rc: 27, k: 11, sway: 1 };
const spSparks = b => { const s = b.J && b.bladeAt(1); if (s && s.z < 14 && Math.random() < 0.45) { FX.bitBurst(s.x, s.y, 3, 2, { cols: ['#fffbe8', '#ffd890', '#5a3a1a'], speed: 140, up: 120, life: 0.25 }); if (Math.random() < 0.3) FX.dust(s.x, s.y, 1, null, { speed: 50, size: 5, color: SP_DUST, life: 0.4 }); } };
Object.assign(SP_ACTS, {
  travel: {
    name: 'Slither (fight)', phase: 1, loop: 99, trail: true, path: spTrack, speed: 118, turn: 2.3, swing: 0.95, wl: 84, fight: true,
    keys: [{ t: 0, p: { hu: 15, hp: -0.06, hy: 0, hs: 0, hood: 0.08, sway: 0.15, k: 34, coil: 0, jaw: 0 } }],
  },
  travelM: {
    name: 'Slither, armed (fight)', phase: 2, loop: 99, trail: true, path: spTrack, speed: 122, turn: 2.3, swing: 0.95, wl: 84, armed: true, torn: true, fight: true,
    keys: [{ t: 0, p: { hu: 22, hp: 0.02, hy: 0, hs: 0, hood: 0.3, sway: 0.15, k: 34, coil: 0, sp: 0.45, sy: 0.4 } }],
  },
  travelT: {
    name: 'Slither, tail grip (fight)', phase: 2, loop: 99, trail: true, path: spTrack, speed: 116, turn: 2.2, swing: 0.95, wl: 84, armed: true, torn: true, grip: 't', fight: true,
    keys: [{ t: 0, p: { ...SP_TAILED, hu: 22, hp: 0.02, hy: 0, hs: 0, hood: 0.3, sway: 0.15, k: 34, coil: 0, tx: 12, ts: 0, tu: 34, tsy: 0, tsp: -0.48 } }],
    tick: b => spSparks(b),
  },

  // ---- more attacks
  strike: {
    name: 'Fang Strike', phase: 1, dur: 2.1, isNew: true, line: 'It draws its head back, holds, and strikes along the ground, the body feeding out behind it.',
    keys: [
      { t: 0, p: {} },
      { t: 0.38, p: { hx: 18, hs: 0, hu: 70, hp: 0.3, hy: 0, hood: 0.9, lit: 0.35, jaw: 0.35, nb: 1.3, rc: 25, k: 15, sway: 0 }, e: 'snap' },
      { t: 0.74, p: { hu: 72, hx: 16 } },
      { t: 0.92, p: { hx: 148, hu: 18, hp: -0.12, jaw: 1, nb: 0, k: 30 }, e: 'io' },
      { t: 1.04, p: { hx: 144, jaw: 0.05, hu: 14 }, e: 'io' },
      { t: 1.55, p: { hx: 136, hu: 16, jaw: 0.1, k: 12 } },
      { t: 2.05, p: { ...SP_HOME, k: 10 } },
    ],
    live(b, ch, t) { if (t > 0.4 && t < 0.86) ch.hu += Math.sin(t * 52) * 0.8; },
    ev: [[0.97, b => { const m = b.mouth(); FX.burst(m.x, m.y, 6, '#d8dcd0', { z: m.z, speed: 160, up: 80, life: 0.2, size: 3 }); FX.dust(m.x, m.y, 8, b.dir + Math.PI, { speed: 160, size: 8, color: SP_DUST }); b.freeze = 0.05; }]],
  },
  lash: {
    name: 'Tail Lash', phase: 1, dur: 2.6, isNew: true, line: 'It looks back over its coil, and the tail whips across everything behind it.',
    keys: [
      { t: 0, p: { rw: 0, phi: Math.PI + 1.2 } },
      { t: 0.42, p: { rw: 1, phi: Math.PI + 1.65, tw: 1, tu: 26, hy: -1.5, hs: -10, hu: 46, hp: -0.2, hood: 0.8, lit: 0.3, rc: 23, sway: 0, k: 14 }, e: 'snap' },
      { t: 0.8, p: { phi: Math.PI + 1.74, tu: 30 } },
      { t: 0.95, p: { phi: Math.PI + 0.1, tu: 12, k: 34, hy: -0.6 }, e: 'in' },
      { t: 1.15, p: { phi: Math.PI - 1.75, tu: 16, hy: 0.3 }, e: 'carry' },
      { t: 1.6, p: { phi: Math.PI - 1.8 } },
      { t: 2.45, p: { ...SP_HOME, rw: 0, tw: 0, tu: 8, tx: -30, ts: 40 } },
    ],
    live(b, ch) { if (ch.rw > 0.001) { const R = 76; ch.tx = lerp(ch.tx, R * Math.cos(ch.phi), ch.rw); ch.ts = lerp(ch.ts, R * Math.sin(ch.phi), ch.rw); } },
    ev: [[0.98, () => Cam.shake(4, 0.2)]],
    tick(b, dt, t) { if (t > 0.95 && t < 1.2 && b.J && Math.random() < 0.7) { const p = b.J.pts[SP_N - 1]; FX.dust(p.x, p.y, 2, null, { speed: 120, up: 60, size: 7, color: SP_DUST, life: 0.5 }); } },
  },
  slam: {
    name: 'Crushing Fall', phase: 1, dur: 3.0, isNew: true, line: 'It rears up tall, sways, and brings its whole head and neck down on the ground in front of it.',
    keys: [
      { t: 0, p: {} },
      { t: 0.5, p: { hx: 6, hs: 0, hu: 100, hp: 0.55, hy: 0, nb: 1.5, hood: 1, lit: 0.5, jaw: 0.6, rc: 24, k: 13, sway: 0 }, e: 'snap' },
      { t: 1.08, p: { hu: 106, hp: 0.62, hx: 2 } },
      { t: 1.3, p: { hx: 122, hu: 10, hp: -0.45, jaw: 0.95, nb: 0, k: 26 }, e: 'in' },
      { t: 1.5, p: { hu: 8, hp: -0.3, jaw: 0.4 } },
      { t: 2.2, p: { hx: 110, hu: 14, jaw: 0.2, k: 12 } },
      { t: 2.9, p: { ...SP_HOME, k: 10 } },
    ],
    live(b, ch, t) { if (t > 0.55 && t < 1.25) ch.hs += Math.sin(t * 40) * 0.9; if (b.grip === 'm') ch.jaw = Math.min(ch.jaw, 0.2); },
    ev: [[1.34, b => { const p = b.point(122, 0); FX.crack(p.x, p.y, 120, 1.6); FX.ring(p.x, p.y, 10, 140, '#8a9a5a', 0.4, 6); b.dig(p.x, p.y, 24); Cam.shake(9, 0.35); b.freeze = 0.07; }]],
  },
  cut: {
    name: 'Grave Cut', phase: 2, dur: 2.9, armed: true, torn: true, isNew: true, line: 'Jaw grip: it turns its head away, then whips it back, and the blade sweeps everything on its right and in front.',
    keys: [
      { t: 0, p: {} },
      { t: 0.5, p: { hy: 1.25, hs: 12, hu: 46, hx: 30, hp: -0.08, sy: 0.3, sp: 0.08, hood: 0.9, lit: 0.4, rc: 24, k: 14, sway: 0 }, e: 'snap' },
      { t: 1.05, p: { hy: 1.35, hs: 14 } },
      { t: 1.32, p: { hy: -1.25, hs: -16, hx: 44, sp: -0.02, k: 40 }, e: 'in' },
      { t: 1.6, p: { hy: -1.35, hs: -18 }, e: 'carry' },
      { t: 2.7, p: { ...SP_ARMED, hs: -4, hy: 0, rc: 27, k: 11, sway: 1, lit: 0 } },
    ],
    ev: [[1.12, b => { FX.slash({ x: b.x, y: b.y, ang: b.dir + 1.4, a0: 1.45, a1: -1.45, r: 270, w: 40, z: 40, cols: SP_SLASH, life: 0.26, sweep: 0.2 }); }], [1.3, () => Cam.shake(5, 0.25)]],
    tick(b, dt, t) { if (t > 1.1 && t < 1.4) { const s = b.bladeAt(0.9); if (s && s.z < 30 && Math.random() < 0.6) FX.dust(s.x, s.y, 2, null, { speed: 110, up: 50, size: 7, color: SP_DUST, life: 0.4 }); } },
  },
  chop: {
    name: 'Tail Chop', phase: 2, dur: 3.0, armed: true, torn: true, grip: 't', isNew: true, line: 'Tail grip: the tail rears up with the sword on top, and brings it straight down in front of it.',
    keys: [
      { t: 0, p: { ...SP_TAILED } },
      { t: 0.55, p: { tx: -8, ts: 8, tu: 124, tsp: 1.25, tsy: Math.PI, hx: 42, hs: -14, hu: 48, hy: 0, hp: -0.12, hood: 1, lit: 1, rc: 23, k: 13 } },
      { t: 1.0, p: { tu: 130, tsp: 1.35, tx: -14 } },
      { t: 1.22, p: { tx: 66, ts: 16, tu: 22, tsy: 0, tsp: -0.62, hs: -32, hy: -0.15, k: 60 }, e: 'in' },
      { t: 1.8, p: { tu: 20, k: 16 } },
      { t: 2.8, p: { ...SP_TAILED, k: 11, lit: 0, rc: 27, sway: 1 } },
    ],
    ev: [[1.28, b => { const s = b.bladeAt(1); FX.crack(s.x, s.y, 120, 1.8); FX.star(s.x, s.y, 4, 1.4); FX.ring(s.x, s.y, 10, 110, '#8a9a5a', 0.4, 6); b.dig(s.x, s.y, 26); Cam.shake(10, 0.35); b.freeze = 0.08; FX.slash({ x: b.x, y: b.y, ang: b.dir, a0: 1.9, a1: -0.25, r: 190, w: 34, z: 10, tilt: Math.PI / 2, cols: SP_SLASH, life: 0.22, sweep: 0.06 }); }]],
  },

  // ---- not attacks
  arrive: {
    name: 'Waking', phase: 1, dur: 6.2, line: 'Asleep in its coil, the hilt standing out of its back. The head comes up, the hood opens, and it hisses.',
    keys: [
      { t: 0, p: { hx: 46, hs: 6, hu: 9, hp: -0.04, hy: 0.3, hood: 0, jaw: 0, sway: 0.15, lit: 0, rc: 28 } },
      { t: 1.6, p: { hu: 10 } },
      { t: 2.4, p: { hu: 26, hp: 0.12, hy: 0.1 } },
      { t: 3.4, p: { hx: 30, hs: -2, hu: 64, hp: 0.22, hy: -0.2, hood: 0.4, sway: 0.6 } },
      { t: 3.9, p: { hy: 0.15 } },
      { t: 4.3, p: { hu: 74, hp: 0.3, hood: 1, jaw: 0.85, lit: 0.8, nb: 0.8 }, e: 'snap' },
      { t: 5.3, p: { jaw: 0.75, hu: 72 } },
      { t: 6.0, p: { ...SP_HOME } },
    ],
    live(b, ch, t) { if (t > 4.3 && t < 5.4) ch.hs += Math.sin(t * 60) * 0.6; },
  },
  arrive2: {
    name: 'Waking (again)', phase: 1, dur: 2.6,
    keys: [
      { t: 0, p: { hx: 30, hu: 64, hp: 0.22, hood: 0.4 } },
      { t: 0.7, p: { hu: 74, hp: 0.3, hood: 1, jaw: 0.85, lit: 0.8, nb: 0.8 }, e: 'snap' },
      { t: 1.7, p: { jaw: 0.75 } },
      { t: 2.5, p: { ...SP_HOME } },
    ],
    live(b, ch, t) { if (t > 0.7 && t < 1.8) ch.hs += Math.sin(t * 60) * 0.6; },
  },
  wake3: {
    name: 'The wound opens', phase: 2, dur: 2.8, isNew: true, line: 'The last act: venom bursts from the wound and runs down the blade, and stays on it.',
    keys: [
      { t: 0, p: {} },
      { t: 0.45, p: { hu: 84, hp: 0.45, hx: 22, hood: 1, lit: 1, nb: 1.1, sway: 0, k: 13 }, e: 'snap' },
      { t: 1.7, p: { hu: 86, coat: 1 } },
      { t: 2.65, p: { hu: 60, hp: -0.12, hx: 40, hood: 0.6, lit: 0.4, nb: 0, sway: 1, coat: 1, k: 11 } },
    ],
    live(b, ch, t) { if (t > 0.5 && t < 1.8) { ch.hs += Math.sin(t * 57) * 1.1; ch.hu += Math.sin(t * 43) * 0.8; } if (b.grip !== 'm') ch.jaw = Math.max(ch.jaw, ch.lit * 0.8); },
    ev: [[0.6, b => {
      const p = b.J.pts[SP_IMPALE];
      for (let i = 0; i < 30; i++) { const a = Math.random() * TAU, d = 50 + Math.random() * 170; b.spit({ x: p.x, y: p.y, z: p.u + 20 }, { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d }, { time: 0.45 + Math.random() * 0.3, kind: Math.random() < 0.3 ? 'blood' : 'venom', pool: Math.random() < 0.25 ? 4 : 0, r: 24, big: 1 }); }
      Cam.shake(8, 0.5); FX.ring(p.x, p.y, 10, 200, '#a8d030', 0.5, 8);
    }]],
  },
  jar: {
    name: 'Reels', phase: 1, dur: 1.1,
    keys: [
      { t: 0, p: {} },
      { t: 0.14, p: { hx: 20, hu: 66, hp: 0.42, hy: 0.35, jaw: 0.7, hood: 1, k: 26, sway: 0 }, e: 'snap' },
      { t: 0.55, p: { hu: 60, hp: 0.2, jaw: 0.3 } },
      { t: 1.05, p: { hx: 38, hu: 54, hp: -0.25, hy: 0, jaw: 0.05, hood: 0.3, k: 11, sway: 1 } },
    ],
    live(b, ch, t) { if (t > 0.14 && t < 0.6) ch.hs += Math.sin(t * 50) * 1.5 * (0.6 - t); if (b.grip === 'm') ch.jaw = Math.min(ch.jaw, 0.25); },
  },
  down: {
    name: 'Knocked down', phase: 1, loop: 99,
    keys: [
      { t: 0, p: {} },
      { t: 0.4, p: { hx: 62, hs: 14, hu: 6, hp: -0.06, hy: 0.45, jaw: 0.55, hood: 0, lit: 0, rc: 31, sway: 0, k: 8, nb: 0, tu: 12, tsp: -0.3 }, e: 'in' },
    ],
    live(b, ch, t) { if (t > 0.4) { ch.hu += Math.max(0, Math.sin(t * 2.2)) * 1.5; ch.jaw += Math.sin(t * 3) * 0.08; } if (b.grip === 'm') ch.jaw = Math.min(ch.jaw, 0.25); },
    ev: [[0.42, b => { const m = b.mouth(); b.dig(m.x, m.y, 16); Cam.shake(6, 0.3); }]],
  },
  getup: {
    name: 'Gets up', phase: 1, dur: 1.2,
    keys: [
      { t: 0, p: { hx: 62, hs: 14, hu: 6, hp: -0.06, hy: 0.45, jaw: 0.55, hood: 0, lit: 0, rc: 31, sway: 0, k: 8, nb: 0 } },
      { t: 0.45, p: { hx: 34, hs: 0, hu: 40, hp: 0.15, hy: 0, jaw: 0.3, hood: 0.6, k: 12 } },
      { t: 1.15, p: { hx: 38, hs: -4, hu: 54, hp: -0.25, jaw: 0.05, hood: 0.3, rc: 27, sway: 1, k: 11 } },
    ],
    live(b, ch) { if (b.grip === 'm') ch.jaw = Math.min(ch.jaw, 0.25); },
  },
  dying: {
    name: 'Death', phase: 1, dur: 6.0,
    keys: [
      { t: 0, p: { drop: 0 } },
      { t: 0.35, p: { hu: 92, hp: 0.6, hx: 20, hs: 0, hy: 0, nb: 1.2, hood: 1, jaw: 1, lit: 0.7, sway: 0, k: 11 }, e: 'snap' },
      { t: 1.7, p: { hu: 96, hp: 0.66 } },
      { t: 2.5, p: { hu: 74, hp: 0.2, hx: 30, hood: 0.3, jaw: 0.5, lit: 0, nb: 0.4, k: 8 } },
      { t: 2.9, p: { hu: 80, hp: 0.3 } },
      // (user, 2026-12-02: it curls up as it dies) the head comes down on its own coils, the neck wrapped
      // round the outside of them, and the whole body draws in tighter as it goes still
      { t: 3.6, p: { hx: 18, hs: -16, hu: 22, hp: -0.12, hy: -2.27, a0: 0.9, jaw: 0.6, hood: 0, rc: 25, coil: 1, nb: 0, k: 5, drop: 1, tu: 8, tw: 0 }, e: 'in' },
      { t: 5.8, p: { hx: 14, hs: -16, hu: 21, hy: -2.42, a0: 1.15, rc: 22, jaw: 0.5, k: 4 }, e: 'out' },
    ],
    live(b, ch, t) {
      if (t > 0.4 && t < 1.7) { ch.hs += Math.sin(t * 61) * 1.2; ch.hu += Math.sin(t * 47) * 0.8; }
      // As it shrieks it lets go of the sword, from the jaws or the tail, whichever holds it: the sword
      // falls from right there, tips point down, and stands in the mud (body's dropStep). A sword a move
      // had already planted stays where it is.
      // (from the tail, the spasm lifts the sword point down first, and the tail sinks again once it lets go)
      if (b.grip === 't' && !(b.dropAt < 0)) {
        const k = b.dropAt === undefined ? smooth(clamp(t / 0.42, 0, 1)) : 1 - smooth(clamp((t - b.dropAt) / 0.9, 0, 1));
        ch.tu = lerp(ch.tu, 82, k); ch.tsp = lerp(ch.tsp, -1.3, k);
      }
      if (b.dropAt === undefined && t > 0.42) b.dropAt = b.grip && !b.swW ? t : -1;
      if (b.dropAt >= 0) {
        const w = b.dropStep(t - b.dropAt);
        if (w) { b.swW = w; b.wDur = 0.01; }
        if (b.swLand) {
          b.swLand = false;
          const p = b.bladeAt(1);
          if (p) { FX.bitBurst(p.x, p.y, 14, 3, { cols: ['#fffbe8', '#ffd890', '#5a4a2a', '#3a3020'], speed: 220, up: 200, life: 0.4 }); FX.dust(p.x, p.y, 6, null, { speed: 90, size: 7, color: SP_DUST, life: 0.6 }); FX.ring(p.x, p.y, 6, 70, '#8a9a5a', 0.3, 4); }
          Sfx.play('spClang'); Cam.shake(4, 0.2);
        }
      }
      if (b.swW) { ch.ww = 1; ch.wm = ch.wt = 0; }
    },
    ev: [[3.62, b => { const m = b.mouth(); FX.dust(m.x, m.y, 8, null, { speed: 120, size: 9, color: SP_DUST, life: 0.7 }); FX.ring(b.x, b.y, 30, 150, '#8a9a5a', 0.35, 5); Cam.shake(8, 0.45); }]],   // (the head comes down on its coils)
  },
});

// ---- Millstone (the user's move, 2026-12-03): it flings the sword into the middle of the arena, where it
// spins flat round its hilt, and goes round the arena itself while it spins; then it pulls it out of the
// ground. The fight (serpent.js, updateMill) puts the sword where it is and steers the slither.
Object.assign(SP_ACTS, {
  mill: {
    name: 'Millstone: the fling', phase: 2, dur: 2.0, armed: true, torn: true, isNew: true, fight: true,
    line: 'Jaw grip: it turns its head away and back, then whips it round and lets the sword fly into the middle of the arena.',
    keys: [
      { t: 0, p: {} },
      { t: 0.55, p: { hy: 1.4, hs: 14, hu: 72, hx: 22, hp: 0.18, sy: 0.5, sp: 0.4, hood: 1, lit: 0.7, rc: 24, k: 13, sway: 0 }, e: 'snap' },
      { t: 1.0, p: { hy: 1.55, hs: 16, hu: 76 } },
      { t: 1.2, p: { hy: -0.7, hs: -12, hx: 48, hu: 62, hp: -0.1, jaw: 0.7, k: 42 }, e: 'in' },
      { t: 1.5, p: { hy: -0.85, hs: -14, jaw: 0.5 }, e: 'carry' },
      { t: 1.95, p: { hy: 0, hs: -4, hx: 36, hu: 40, hp: 0.05, jaw: 0.15, hood: 0.5, lit: 0.2, rc: 27, k: 11, sway: 0.4 } },
    ],
    ev: [[1.16, () => { Cam.shake(4, 0.2); }]],
  },
  millRun: {
    name: 'Millstone: round the arena', phase: 2, loop: 99, trail: true, path: spTrack, speed: 120, turn: 3.0, swing: 0.7, wl: 96, torn: true, fight: true,
    keys: [{ t: 0, p: { hu: 17, hp: -0.1, hy: 0, hs: 0, hood: 0.9, lit: 0.5, sway: 0.1, k: 36, coil: 0, jaw: 0.35 } }],
    tick: b => { if (Math.random() < 0.5) { const p = b.J.pts[Math.floor(Math.random() * SP_N)]; FX.dust(p.x, p.y, 1, null, { speed: 70, size: 6, color: SP_DUST, life: 0.45 }); } },
  },
  millCatch: {
    name: 'Millstone: pulled out', phase: 2, dur: 1.9, armed: true, torn: true, fight: true,
    line: 'It lowers its head over the sword standing in the ground, bites the grip, draws the blade straight up out of the mud along its own line, and swings it up into its jaws.',
    // (hg: the jaws go onto the grip, wherever the sword stands; the fight lifts them as it pulls: pullStep)
    keys: [
      { t: 0, p: { hg: 0 } },
      { t: 0.45, p: { hg: 1, jaw: 0.9, hood: 1, lit: 0.4, rc: 25, k: 12, sway: 0 }, e: 'out' },
      { t: 0.56, p: { jaw: 0.9 } },
      { t: 0.63, p: { jaw: 0.12 } },
      { t: 1.0, p: { hg: 1, hood: 0.9 } },
      { t: 1.75, p: { ...SP_ARMED, hg: 0, hs: -4, rc: 27, k: 11, sway: 1, lit: 0 }, e: 'out' },
    ],
    live: (b, ch) => spHand(b, ch),
  },
});

// ---- its shadow: the head goes where the game puts it (stepTrail), and the body follows its track
SP_ACTS.shade = {
  name: 'Its shadow', phase: 2, loop: 99, trail: true, ext: true, path: spTrack, speed: 0, turn: 0, swing: 9, wl: 84, armed: true, torn: true,
  keys: [{ t: 0, p: { hu: 26, hp: 0.02, hy: 0, hs: 0, hood: 0.4, sway: 0.15, k: 34, coil: 0, sp: 0.45, sy: 0.4, jaw: 0.12 } }],
};

// ---- Shedding (the stagger check): it coils up tight and its old skin starts to split
const spFlake = b => { const J = b.J; if (!J) return; const p = J.pts[Math.floor(Math.random() * SP_N)]; FX.bit(p.x + (Math.random() - 0.5) * 20, p.y + (Math.random() - 0.5) * 12, { z: p.u + 8, vz: 60 + Math.random() * 60, vx: (Math.random() - 0.5) * 60, grav: 40, life: 0.8 + Math.random() * 0.6, cols: ['#ded2a8', '#b8aa80', '#6a5a3c'] }); };
Object.assign(SP_ACTS, {
  shed: {
    name: 'Shedding', phase: 2, loop: 99, isNew: true, line: 'The stagger check: it coils up tight and its old skin starts to split. Stop it, or stand right against its coil.',
    keys: [
      { t: 0, p: {} },
      { t: 0.6, p: { hx: 22, hs: 6, hu: 26, hp: -0.55, hy: 0.4, hood: 0.3, lit: 0.6, rc: 22, sway: 0, k: 9, jaw: 0.1 } },
    ],
    live(b, ch, t) { ch.hs += Math.sin(t * 31) * 0.6; ch.rc += Math.sin(t * 2.6) * 0.8; ch.lit = 0.45 + Math.sin(t * 5) * 0.2 + Math.min(0.4, t / 20); },
    tick(b, dt) { b.flakeT = (b.flakeT || 0) + dt; while (b.flakeT > 0.03) { b.flakeT -= 0.03; spFlake(b); } },
  },
  shedEnd: {
    name: 'Out of its skin', phase: 2, dur: 2.4,
    keys: [
      { t: 0, p: {} },
      { t: 0.35, p: { hu: 88, hp: 0.5, hx: 20, hs: 0, hy: 0, hood: 1, lit: 1, rc: 29, nb: 1, k: 18, sway: 0 }, e: 'snap' },
      { t: 1.4, p: { hu: 84 } },
      { t: 2.3, p: { hx: 38, hu: 56, hp: -0.15, hood: 0.5, lit: 0.2, rc: 27, nb: 0, k: 11, sway: 1 } },
    ],
    live(b, ch) { if (b.grip === 'm') ch.jaw = Math.min(ch.jaw, 0.25); },
    ev: [[0.3, b => { for (let i = 0; i < 70; i++) spFlake(b); }]],
  },
});

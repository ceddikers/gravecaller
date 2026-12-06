'use strict';
// Vorn's arsenal in the fight, form 2 (docs/plan/16, section 5): swords 11 to 21, wings out, four arms. The user's rule
// (2026-12-07): "make sure each sword has its own UNIQUE thing it does". So each of these asks the hunter for something
// no other move in his fight asks for:
//   11 Spine     rings of force roll out from his landing: dash THROUGH each one (they reach the walls)
//   12 Headsman  a sentence round your neck: get hit by anything while it's there and the big blade falls on you
//   13 Reaper    it goes for your raised shadows first; each one it cuts makes the next sweep wider
//   14 Plumage   a swarm of feathers that turns after you: outrun it, turn tight
//   15 Longreach a clock hand: he turns in the air and the blade sweeps the whole floor round; run ahead or dash through
//   16 Hooks     thrown hooks drag you in to his other arms: dodge the hook
//   17 Thorn     thorns that stay as walls for the rest of the form; touching them hurts; your attacks break them
//   18 Mirror    planted upright, it doubles every warning across its line until you break it
//   19 Maw       a jaw left open on the floor as a trap: step in and it bites and holds
//   20 Kris      knives that bounce off the walls and pillars; each path is drawn first, bounces and all
//   21 Ribbon    he flies a loop round you and the ribbon hangs along his path: get out of the loop before it closes
// Some of them leave something in the hall that outlives the move (DmFx.live: things that step and draw themselves).
// Loaded after demon-flight.js: adds to DM_ACTS, DMM, DM_BLOWS, RANGES, his form 2 sets and the lab list.

Object.assign(DM_BLOWS, {
  spine: { dmg: 40, shove: 700 }, quake: { dmg: 22, shove: 520 },
  nick: { dmg: 8, shove: 160, down: false }, axe: { dmg: 70, shove: 900 },
  reap: { dmg: 26, shove: 560 },
  plume: { dmg: 7, shove: 120, down: false },
  reach: { dmg: 30, shove: 600 },
  hook: { dmg: 10, shove: 0, down: false }, hookcut: { dmg: 30, shove: 560 },
  thorn: { dmg: 18, shove: 420 }, thornwall: { dmg: 9, shove: 340, down: false },
  mirror: { dmg: 24, shove: 460 },
  maw: { dmg: 22, shove: 300 }, bite: { dmg: 6, shove: 0, down: false, hold: true },
  kris: { dmg: 12, shove: 260, down: false },
  ribbon: { dmg: 20, shove: 380 },
});
// the numbers each one is built on
const DM2 = {
  ring: { n: 3, gap: 0.55, speed: 520, w: 34 },
  sentence: { time: 4.2, axe: 0.45 },
  reap: { r: 270, more: 90, most: 560 },
  plume: { n: 14, speed: 250, top: 420, turn: 2.4, life: 3.2 },
  reach: { len: 560, turn: 1.35, w: 34 },
  thorn: { arms: 6, waves: 3, step: 95, stay: 9, r: 26 },
  mirror: { stay: 10, r: 22 },
  maw: { stay: 3.2, r: 58 },
  kris: { n: 5, speed: 820, bounces: 2 },
  ribbon: { r: 230, w: 36, hang: 1.6 },
};

// ---------------------------------------------------------------- things left in the hall (DmFx.live)
// each: { t, life, step(T, dt, h), ground(L, T, h), over(L, T, h) }; gone when t >= life or h.dead
{
  const P0 = DmFx.prototype;
  const clear0 = P0.clear, disarm0 = P0.disarm, step0 = P0.step, ground0 = P0.ground, over0 = P0.over;
  P0.clear = function () { clear0.call(this); this.live = []; this.mirror = null; };
  P0.disarm = function () { disarm0.call(this); for (const h of this.live || []) if (h.fragile) h.dead = true; };
  P0.step = function (dt) {
    step0.call(this, dt);
    for (const h of this.live || []) { h.t += dt; if (h.step) h.step(this.T, dt, h); }
    if (this.live) this.live = this.live.filter(h => !h.dead && h.t < h.life);
    if (this.mirror && (this.mirror.dead || this.mirror.t >= this.mirror.life)) this.mirror = null;
  };
  P0.ground = function (g) {
    ground0.call(this, g);
    const hs = (this.live || []).filter(h => h.ground); if (!hs.length) return;
    const L = PixLayer.begin(g); for (const h of hs) h.ground(L, this.T, h, g); L.end();
  };
  P0.over = function (g) {
    over0.call(this, g);
    const hs = (this.live || []).filter(h => h.over); if (!hs.length) return;
    const L = PixLayer.begin(g); for (const h of hs) h.over(L, this.T, h, g); L.end('lighter');
  };
  P0.addLive = function (h) { (this.live || (this.live = [])).push({ t: 0, life: 99, ...h }); return this.live[this.live.length - 1]; };
  // the Mirror: while one stands, every warning is made again, reflected across its line
  const warn0 = P0.warn;
  P0.warn = function (s, dur, blow, o = {}) {
    const k = warn0.call(this, s, dur, blow, o), M = this.mirror;
    if (M && !o.noMirror && !M.dead) {
      const ref = q => { const dx = q.x - M.x, dy = q.y - M.y, c = Math.cos(2 * M.ang), n = Math.sin(2 * M.ang); return { ...q, x: M.x + dx * c + dy * n, y: M.y + dx * n - dy * c, ...(q.ang !== undefined ? { ang: 2 * M.ang - q.ang } : {}) }; };
      const S = (Array.isArray(s) ? s : [s]).map(ref);
      warn0.call(this, S, dur, blow, { col: o.col, noMirror: true, then: () => { for (const q of S) { this.ring(q.x, q.y, 8, 60, 0.3, 'pale'); } } });
    }
    return k;
  };
}
// one strike against whatever stands in shapes, each target once per h (h.got)
const dmHit = (T, blow, shapes, h, from) => { const b = T.boss; if (!b || !T.real) return false; h.got = h.got || new Set(); return b.strike(blow, Array.isArray(shapes) ? shapes : [shapes], h.got, from || T); };
// is the hunter swinging (or dashing) right by p? (what breaks thorns and the mirror)
const dmSwingAt = (p, r) => { const P = G.player; return !!P && !P.dead && (P.state === 'attack' || P.state === 'rush') && Math.hypot(P.x - p.x, P.y - p.y) < r + 60; };
const dm2Px = (x, y, u = 0) => dmAuPx(x, y, u);
const DM2C = { red: packRGB(255, 42, 58, 255), hot: packRGB(255, 208, 196, 255), deep: packRGB(110, 10, 24, 255), dark: packRGB(20, 6, 14, 255), bone: packRGB(214, 200, 190, 255), boneD: packRGB(120, 100, 96, 255), glass: packRGB(220, 236, 255, 255), glassD: packRGB(120, 140, 170, 255), plume: packRGB(30, 22, 48, 255) };
const dm2A = (c, a) => ((c & 0x00ffffff) | (Math.round(clamp(a, 0, 1) * 255) << 24)) >>> 0;

// a sword caught in the front left hand (in form 2 it puts its own away to take it)
const DM2_CATCH = { hL: { f: 2, s: -14, u: 16 }, vy: -0.3, vp: 1.2 };

// ---------------------------------------------------------------- the moves
const DM_SWORD_MOVES2 = {
  // 11. Spine: up out of sight with the spine greatsword, his shadow hunting you, then down; three rings of force roll
  // out of the crater to the walls, one after another. You can't outrun them: dash through each
  spine: {
    form: 2, dur: 5.2,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DM2_CATCH } },
      { t: 0.7, p: { ...DMF.gather, hL: { f: 4, s: -8, u: -10 }, vy: -0.2, vp: -1.0 } },
      { t: 0.92, p: { ...DMF.air, z: 120, flap: 0.9, hL: { f: 2, s: -6, u: 30 }, vy: 0, vp: 1.5 } },
      { t: 1.2, p: { z: 300 } },
      ...dmBeats(1.2, 2.6, 0.7),
      { t: 2.6, p: { z: 320 } },
      { t: 3.0, p: { ...DMF.land, hL: { f: 22, s: -2, u: -34 }, vy: 0, vp: -1.3, hR: { f: 20, s: 6, u: -30 }, wp: -1.1, bR: { f: 18, s: 16, u: -20 }, xp: -1, bL: { f: 18, s: -16, u: -20 }, yp: -1 } },
      { t: 4.4, p: { crouch: 17 } },
      { t: 5.2, p: { form: true } },
    ],
    ev: [
      [0.02, T => dmCallL(T, 'spine', { emerge: 0.4 })],
      [0.82, T => dmLift(T, 1.3)],
      [0.95, T => { T.flying = true; }],
      [2.45, T => {
        const q = T.aimAt(); T.lock = dmKeep({ x: q.x, y: q.y });
        T.fx.warn(dmCircle(T.lock, 130), 0.55, 'spine');
      }],
      [3.0, T => {
        T.flying = false; dmTouch(T, 1.6); dmSnd(T, 'dmStone'); if (T.real) G.flash = Math.max(G.flash || 0, 0.2);
        // the rings: each rolls from the crater out to the walls; a faint copy of the next shows where it starts
        const C = { x: T.x, y: T.y }, R = DM2.ring;
        for (let i = 0; i < R.n; i++) T.fx.after(0.25 + i * R.gap, () => {
          dmSnd(T, 'dmRise', 0.6); dmShake(T, 3, 0.15);
          T.fx.addLive({ life: 1.5, fragile: true, r: 40, step(T2, dt, h) { h.r += R.speed * dt; dmHit(T2, 'quake', { k: 'band', x: C.x, y: C.y, ang: 0, span: TAU, r0: h.r - R.w, r: h.r }, h, C); },
            ground(L, T2, h) {
              // a solid band of force: hot at its front edge, red behind, dust thrown up off its back
              const [X, Y] = dmScr(C.x, C.y), a = Math.max(0, 1 - h.t / 1.5), W = Math.max(2, Math.round(R.w * ART_S)), r0 = h.r * ART_S, n = Math.max(96, Math.round(r0 * 3));
              for (let j = 0; j < W; j++) { const r = r0 - j, col = j === 0 ? DM2C.hot : j < 2 ? DM2C.red : DM2C.deep, al = a * (j === 0 ? 1 : 1 - j / W * 0.7); let px = null, py = null; for (let k = 0; k <= n; k++) { const t = k / n * TAU, x = Math.round(X + Math.cos(t) * r), y = Math.round(Y + Math.sin(t) * r * TILT); if (px !== null) L.line(px, py, x, y, dm2A(col, al)); px = x; py = y; } }
            } });
        });
      }],
      [3.0, T => { const w = dmHeld(T); if (w) { T.arms.stick(w, { x: T.x + Math.cos(T.dir) * 24, y: T.y + Math.sin(T.dir) * 24 }, 0.1); T.arms.unmake(w, 1.6); } }],
    ],
    step(T, dt) {
      if (T.t > 1.0 && T.t < 2.45) dmTrack(T, dt, 300);
      else if (T.t >= 2.6 && T.t < 3.0 && T.lock) { const k = clamp((T.t - 2.6) / 0.4, 0, 1), b = T.base; b.x = lerp(b.x, T.lock.x, k); b.y = lerp(b.y, T.lock.y, k); }
    },
  },

  // 12. Headsman: a red line rings your neck. Until it fades, anything that hits you brings the headsman's blade down on
  // you. He fills that time with fast small cuts
  headsman: {
    form: 2, dur: 5.4,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DM2_CATCH } },
      { t: 0.8, p: { hL: { f: 4, s: -10, u: 36 }, vy: 0, vp: 1.6, lean: -0.1, head: -0.1 }, mood: 'grin' },
      ...[1.4, 2.0, 2.6, 3.2, 3.8].flatMap((t, i) => [{ t, p: { twist: i % 2 ? 0.5 : -0.5, lean: 0.24, bR: { f: 22, s: i % 2 ? -6 : 18, u: -6 }, xp: -0.3, bL: { f: 22, s: i % 2 ? -18 : 6, u: -6 }, yp: -0.3 } }, { t: t + 0.25, p: { twist: 0, lean: 0.1, bR: { f: -2, s: 22, u: 20 }, xp: 1, bL: { f: -2, s: -22, u: 20 }, yp: 1 } }]),
      { t: 5.4, p: { form: true } },
    ],
    ev: [
      [0.02, T => dmCallL(T, 'headsman', { emerge: 0.42 })],
      [0.8, T => {
        if (!T.real) return;
        const P = G.player, S = DM2.sentence; dmSnd(T, 'dmStill'); dmSnd(T, 'dmTear', 0.6);
        T.fx.addLive({ life: S.time, fragile: true, hp: P.hp, fell: false,
          step(T2, dt, h) {
            if (h.fell) return;
            if (P.dead) { h.dead = true; return; }
            if (P.hp < h.hp - 0.5) {
              // a hit while sentenced: the blade falls on where you are
              h.fell = true; h.t = h.life - 0.9; const p = { x: P.x, y: P.y };
              const A = T2.arms, w = A && A.swords.find(x => x.id === 'headsman');
              if (w) A.fly(w, { ...p, u: 0 }, S.axe, { then: w2 => { A.stick(w2, p, 0.05); A.unmake(w2, 0.6); } });
              T2.fx.warn(dmCircle(p, 70), S.axe, 'axe', { noMirror: true, then: () => { dmShake(T2, 12, 0.4); dmSnd(T2, 'dmStone'); T2.fx.ring(p.x, p.y, 10, 120, 0.4); T2.fx.burst(p.x, p.y, 4, 20, 1.2); } });
              dmSnd(T2, 'dmThrow');
            }
            h.hp = P.hp;
          },
          over(L, T2, h) {
            if (h.fell) return;
            const [X, Y] = dm2Px(P.x, P.y, 44), k = h.t / h.life, on = k < 0.75 || Math.floor(h.t * 10) % 2;
            if (!on) return;
            for (let i = 0; i < 28; i++) { const t = i / 28 * TAU; L.dot(Math.round(X + Math.cos(t) * 6), Math.round(Y + Math.sin(t) * 2), i % 3 ? DM2C.red : DM2C.hot); }
          } });
      }],
      // the small cuts: quick and light, but each one is a hit
      ...[1.4, 2.0, 2.6, 3.2, 3.8].map((at, i) => [at - 0.34, T => {
        const q = T.aimAt(), a = dmFaceTo(T, q) + (i % 2 ? 0.35 : -0.35), L = dmRun(T.x, T.y, a, 420, 30);
        T.fx.warn(L, 0.34, 'nick', { then: () => { T.fx.line(L.x, L.y, L.x + Math.cos(a) * L.len, L.y + Math.sin(a) * L.len, 30, { w: 10, grow: 0.04 }); dmSnd(T, 'dmFlick', 0.4); } });
      }]),
      [5.0, T => dmDone(T)],
    ],
  },

  // 13. Reaper: a scythe sweep that goes for your raised shadows first. Every one it cuts down feeds the second sweep,
  // which comes at you, wider for each
  reaper: {
    form: 2, dur: 4.6,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DM2_CATCH } },
      { t: 0.9, p: { ...DMF.air, z: 80, flap: 0.6, twist: 0.8, hL: { f: -6, s: -22, u: 10 }, vy: -2.6, vp: 0.3 } },
      { t: 1.35, p: { twist: -0.9, hL: { f: 14, s: 20, u: 0 }, vy: 2.2, vp: -0.1, spin: TAU * 0.5 } },
      { t: 1.6, p: { twist: 0.6, spin: TAU, hL: { f: -6, s: -22, u: 10 }, vy: -2.6, vp: 0.3 } },
      { t: 2.9, p: { twist: -1, hL: { f: 18, s: 22, u: -6 }, vy: 2.4, vp: -0.2, spin: TAU * 1.6 } },
      { t: 3.3, p: { ...DMF.land, spin: TAU * 2 } },
      { t: 4.6, p: { form: true, spin: TAU * 2 } },
    ],
    ev: [
      [0.02, T => dmCallL(T, 'reaper', { emerge: 0.42 })],
      [0.6, T => {
        // the first sweep: where your shadows stand thickest, or on you if you have none
        const A = T.real ? G.allies.filter(a => !a.dead) : [], q = T.aimAt();
        const at = A.length ? A.reduce((s, a) => ({ x: s.x + a.x / A.length, y: s.y + a.y / A.length }), { x: 0, y: 0 }) : { x: q.x, y: q.y };
        T.reapAt = dmKeep(at);
        T.fx.warn(dmCircle(T.reapAt, DM2.reap.r), 0.75, 'reap', { then: () => {
          const C = T.reapAt; let n = 0;
          T.fx.slash(C.x, C.y, 30, 0, TAU * 0.99, DM2.reap.r, { w: 26, life: 0.5, sweep: 0.3 }); dmSnd(T, 'dmSpin'); dmShake(T, 5, 0.25);
          if (T.real) for (const a of G.allies) if (!a.dead && Math.hypot(a.x - C.x, a.y - C.y) < DM2.reap.r + (a.r || 12)) { n++; a.takeHit(a.maxHp * 0.55, { x: C.x, y: C.y, isBoss: true }, { ang: angTo(C, a), shove: 420 }); }
          T.reaped = n;
        } });
      }],
      [0.8, T => { dmLift(T, 0.8); T.flying = true; }],
      [2.1, T => {
        const q = T.aimAt(), r = Math.min(DM2.reap.most, DM2.reap.r + DM2.reap.more * (T.reaped || 0)), C = dmKeep({ x: q.x, y: q.y });
        T.reapAt2 = C; dmMoveTo(T, { x: T.x, y: T.y }, dmFaceTo(T, C));
        T.fx.warn(dmCircle(C, r), 0.8, 'reap', { then: () => { T.fx.slash(C.x, C.y, 30, 0, TAU * 0.99, r, { w: 30, life: 0.55, sweep: 0.3 }); dmSnd(T, 'dmSpin'); dmShake(T, 7, 0.3); } });
      }],
      [3.3, T => { T.flying = false; dmTouch(T, 0.8); }],
      [3.9, T => dmDone(T)],
    ],
    step(T, dt) { if (T.t > 0.95 && T.t < 1.9 && T.reapAt) { const b = T.base, d = Math.hypot(T.reapAt.x - b.x, T.reapAt.y - b.y), s = Math.min(d, 420 * dt); if (d > 1) { b.x += (T.reapAt.x - b.x) / d * s; b.y += (T.reapAt.y - b.y) / d * s; } } else if (T.t >= 2.2 && T.t < 2.9 && T.reapAt2) { const b = T.base, d = Math.hypot(T.reapAt2.x - b.x, T.reapAt2.y - b.y), s = Math.min(d, 520 * dt); if (d > 1) { b.x += (T.reapAt2.x - b.x) / d * s; b.y += (T.reapAt2.y - b.y) / d * s; } } },
  },

  // 14. Plumage: one swing throws a cloud of his feathers; they hang, turn their points to you, and come after you, each
  // turning as it flies. Run, and turn sharp: they can't
  plumage: {
    form: 2, dur: 3.6,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DM2_CATCH } },
      { t: 0.85, p: { twist: 0.7, hL: { f: -4, s: -22, u: 12 }, vy: -2.4, vp: 0.4, spread: 1.3, flap: 0.6 } },
      { t: 1.05, p: { twist: -0.7, lean: 0.2, hL: { f: 18, s: 20, u: 4 }, vy: 2.2, vp: 0, spread: 1.1, flap: -0.5 } },
      { t: 3.6, p: { form: true } },
    ],
    ev: [
      [0.02, T => dmCallL(T, 'feather', { emerge: 0.35 })],
      [1.05, T => {
        dmSnd(T, 'dmWing'); dmSnd(T, 'dmCut', 0.6); DmAura.gust(T, 30, 1.2);
        const w = dmHeld(T); if (w) { w.state = 'gone'; }
        const K = DM2.plume, P = T.real ? G.player : null;
        for (let i = 0; i < K.n; i++) {
          const a = T.dir + (i / (K.n - 1) - 0.5) * 2.4, f = { x: T.x + Math.cos(a) * 40, y: T.y + Math.sin(a) * 40, u: 50 + rand(-10, 20), ang: a, v: 60, wait: 0.5 + i * 0.06 };
          T.fx.addLive({ life: K.life + f.wait, fragile: true, f,
            step(T2, dt, h) {
              const f = h.f, q = P || T2.aimAt();
              if (h.t < f.wait) { f.x += Math.cos(f.ang) * f.v * dt; f.y += Math.sin(f.ang) * f.v * dt; f.v *= Math.exp(-3 * dt); f.ang += angDiff(f.ang, Math.atan2(q.y - f.y, q.x - f.x)) * Math.min(1, dt * 4); return; }
              f.v = Math.min(K.top, f.v + 900 * dt); const want = Math.atan2(q.y - f.y, q.x - f.x), d = angDiff(f.ang, want);
              f.ang += clamp(d, -K.turn * dt, K.turn * dt); f.x += Math.cos(f.ang) * f.v * dt; f.y += Math.sin(f.ang) * f.v * dt; f.u = Math.max(20, f.u - 40 * dt);
              if (dmHit(T2, 'plume', dmCircle(f, 16), h, f)) h.dead = true;
              if (h.got && h.got.size) h.dead = true;
              if (pitRay(f.x, f.y, f.ang, 0) < 4) h.dead = true;
            },
            over(L, T2, h) {
              // a black feather with a red-hot quill, point first; it leaves a short red streak while it hunts
              const f = h.f, [X, Y] = dm2Px(f.x, f.y, f.u), c = Math.cos(f.ang), s = Math.sin(f.ang) * TILT, live = h.t > f.wait, n = -s, m = c;
              const at = (k, w) => [Math.round(X - c * k + n * w), Math.round(Y - s * k + m * w)];
              for (let k = 2; k <= 11; k++) { const w = Math.sin(k / 12 * Math.PI) * 2.6, A = at(k, w), B = at(k, -w); L.line(A[0], A[1], B[0], B[1], DM2C.plume); }
              const T0 = at(0, 0), T1 = at(12, 0); L.line(T0[0], T0[1], T1[0], T1[1], live ? DM2C.red : DM2C.deep); L.dot(T0[0], T0[1], DM2C.hot);
              if (live && f.v > 200) { const E = at(20, 0); L.line(T1[0], T1[1], E[0], E[1], dm2A(DM2C.red, 0.5)); }
            } });
        }
      }],
    ],
  },

  // 15. Longreach: he hangs in the middle of the hall and holds the long blade out; then he turns all the way round, and
  // the blade's light sweeps the floor like the hand of a clock. Run ahead of it, or dash through it as it comes
  lance: {
    form: 2, dur: 7.2,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DM2_CATCH } },
      { t: 0.9, p: { ...DMF.air, z: 100, flap: 0.8, hL: { f: 22, s: -8, u: 4 }, vy: 0, vp: 0.05, twist: -0.2 } },
      ...dmBeats(0.9, 6.3, 0.8, 0.35),
      { t: 6.4, p: { ...DMF.land } },
      { t: 7.2, p: { form: true } },
    ],
    ev: [
      [0.02, T => dmCallL(T, 'lance', { emerge: 0.5 })],
      [0.75, T => { dmLift(T, 1); T.flying = true; }],
      [1.4, T => {
        const K = DM2.reach, C = T.real ? { x: PIT.cx, y: PIT.cy } : { x: T.x, y: T.y }, q = T.aimAt(), sd = Math.random() < 0.5 ? 1 : -1;
        const a0 = Math.atan2(q.y - C.y, q.x - C.x) - sd * 1.1, len = T.real ? PIT.R : K.len;
        dmSnd(T, 'dmStill');
        T.fx.addLive({ life: 1.2 + TAU / K.turn, fragile: true, a: a0,
          step(T2, dt, h) {
            if (h.t < 1.2) return;
            h.a += sd * K.turn * dt * Math.min(1, (h.t - 1.2) * 2 + 0.3);
            // (each target once per quarter turn)
            if (Math.floor((h.t - 1.2) * K.turn / (Math.PI / 2)) !== h.q) { h.q = Math.floor((h.t - 1.2) * K.turn / (Math.PI / 2)); h.got = new Set(); }
            dmHit(T2, 'reach', { k: 'lane', x: C.x, y: C.y, ang: h.a, len, w: K.w }, h, C);
            T2.dir = h.a; T2.ang = h.a;
            if (Math.random() < dt * 30) { const d = rand(60, len); T2.fx.spark({ x: C.x + Math.cos(h.a) * d, y: C.y + Math.sin(h.a) * d, u: 2 }, 2, 0.6); }
          },
          ground(L, T2, h, g) {
            // where the hand is going: the next stretch of floor it will cross, ahead of it
            const ahead = h.t < 1.2 ? 0.9 * (h.t / 1.2) : 0.55;
            Shape.draw(g, { k: 'cone', x: C.x, y: C.y, ang: h.a + sd * ahead / 2, span: ahead, r: len }, h.t < 1.2 ? h.t / 1.2 : 0.5, DM_WARN.red, 'next');
            if (h.t < 1.2) return;
            const [X0, Y0] = dmScr(C.x, C.y), [X1, Y1] = dmScr(C.x + Math.cos(h.a) * len, C.y + Math.sin(h.a) * len);
            L.line(X0, Y0, X1, Y1, DM2C.red); L.line(X0, Y0 + 1, X1, Y1 + 1, DM2C.hot);
            for (let k = 1; k < 5; k++) { const b = h.a - sd * k * 0.05, [X2, Y2] = dmScr(C.x + Math.cos(b) * len, C.y + Math.sin(b) * len); L.line(X0, Y0, X2, Y2, dm2A(DM2C.deep, 0.6 - k * 0.12)); }
          } });
      }],
      [6.4, T => { T.flying = false; dmTouch(T, 0.9); }],
      [6.6, T => dmDone(T)],
    ],
    step(T, dt) { if (T.real && T.t > 0.9 && T.t < 1.5) { const b = T.base, d = Math.hypot(PIT.cx - b.x, PIT.cy - b.y), s = Math.min(d, 700 * dt); if (d > 1) { b.x += (PIT.cx - b.x) / d * s; b.y += (PIT.cy - b.y) / d * s; } } },
  },

  // 16. Hooks: two hooked swords in the back hands, thrown on their chains, one after the other. One that catches you
  // drags you in to the front pair, which cut. Dodge the hooks and there is nothing to cut
  hooks: {
    form: 2, dur: 3.8,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DM2_CATCH } },
      { t: 0.85, p: { twist: 0.5, bR: { f: -8, s: 28, u: 24 }, xp: 1.2, bL: { f: -8, s: -28, u: 24 }, yp: 1.2, lean: -0.1 } },
      { t: 1.05, p: { twist: -0.4, lean: 0.24, bR: { f: 26, s: 8, u: 6 }, xp: 0, xy: 0 } },
      { t: 1.65, p: { twist: 0.4, lean: 0.24, bL: { f: 26, s: -8, u: 6 }, yp: 0, yy: 0 } },
      { t: 2.3, p: { crouch: 6, lean: 0.36, hR: { f: 24, s: 6, u: -6 }, wy: 0, wp: -0.3, hL: { f: 24, s: -6, u: -6 }, vy: 0, vp: -0.3 } },
      { t: 3.8, p: { form: true } },
    ],
    ev: [
      [0.02, T => dmCallL(T, 'hooks', { emerge: 0.38 })],
      ...[[0.55, 1.05], [1.15, 1.65]].map(([at, land]) => [at, T => {
        const a = dmFaceTo(T, T.aimAt()), L = dmRun(T.x, T.y, a, 520, 36);
        T.fx.warn(L, land - at, 'hook', { then: () => {
          const e = { x: L.x + Math.cos(a) * L.len, y: L.y + Math.sin(a) * L.len }, h = T.hand('L');
          T.fx.line(h.x, h.y, e.x, e.y, 30, { w: 8, grow: 0.05 }); dmSnd(T, 'dmSnap'); dmSnd(T, 'dmClank', 0.5);
          const P = G.player;
          if (T.real && P && !P.dead && P.hp < (T.hookHp === undefined ? P.hp + 1 : T.hookHp) && Shape.hits(L, P)) {
            // caught: dragged in to stand in front of him
            // (reeled in on the chain over a quarter of a second, to stand just in front of him)
            T.hooked = true; dmSnd(T, 'dmGrind');
            T.fx.addLive({ life: 0.28, fragile: true, step(T2, dt, h) { if (P.dead) return; const to = { x: T2.x + Math.cos(T2.dir) * 70, y: T2.y + Math.sin(T2.dir) * 70 }, k = Math.min(1, dt / Math.max(dt, h.life - h.t + dt)); P.x = lerp(P.x, to.x, k); P.y = lerp(P.y, to.y, k); P.kx = P.ky = 0; },
              over(L, T2) { const h = T2.hand('L'), [X0, Y0] = dm2Px(h.x, h.y, h.u), [X1, Y1] = dm2Px(P.x, P.y, 30); L.line(X0, Y0, X1, Y1, DM2C.red); } });
          }
        } });
        T.fx.after(land - at - 0.02, () => { if (T.real && G.player) T.hookHp = G.player.hp; });
      }]),
      [1.9, T => { T.fx.warn(dmCone(T, 170, 1.8), 0.4, 'hookcut', { then: () => { T.fx.slash(T.x, T.y, 40, T.dir - 1, T.dir + 1, 160, { w: 22, life: 0.4 }); dmSnd(T, 'dmCut'); } }); }],
      [3.2, T => dmDone(T)],
    ],
  },

  // 17. Thorn: stabbed into the floor, thorns burst out of it in a spreading star, wave after wave; they stay, as walls,
  // for the rest of the form. Touching one hurts. Your attacks break them
  thorn: {
    form: 2, dur: 3.4,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DM2_CATCH } },
      { t: 0.85, p: { crouch: 0, hL: { f: 4, s: -4, u: 34 }, vy: 0, vp: 1.5, lean: -0.1 } },
      { t: 1.05, p: { crouch: 16, lean: 0.5, hL: { f: 14, s: -2, u: -36 }, vy: 0, vp: -1.5, head: 0.2 } },
      { t: 2.4, p: { crouch: 15 } },
      { t: 3.4, p: { form: true } },
    ],
    ev: [
      [0.02, T => dmCallL(T, 'thorn', { emerge: 0.4 })],
      [0.35, T => {
        const K = DM2.thorn, a0 = dmFaceTo(T, T.aimAt());
        T.thorns = [];
        for (let w = 1; w <= K.waves; w++) for (let i = 0; i < K.arms; i++) {
          const a = a0 + (i / K.arms) * TAU, p = dmKeep({ x: T.x + Math.cos(a) * K.step * w, y: T.y + Math.sin(a) * K.step * w });
          T.thorns.push(p); T.fx.warnLater(0.6 + (w - 1) * 0.22, dmCircle(p, K.r + 14), 0.3, 'thorn');
        }
      }],
      [1.05, T => {
        dmSnd(T, 'dmStone'); dmShake(T, 6, 0.3);
        const w = dmHeld(T); if (w) { T.arms.stick(w, { x: T.x + Math.cos(T.dir) * 20, y: T.y + Math.sin(T.dir) * 20 }, 0.1); T.arms.unmake(w, 1.6); }
        const K = DM2.thorn;
        (T.thorns || []).forEach((p, i) => T.fx.after(0.15 + Math.floor(i / K.arms) * 0.22, () => {
          dmSnd(T, 'dmRise', 0.3);
          T.fx.addLive({ life: K.stay, thorn: true, p, seed: rand(9), up: 0,
            step(T2, dt, h) {
              h.up = Math.min(1, h.up + dt * 8);
              if (dmSwingAt(h.p, K.r)) { h.dead = true; T2.fx.spark({ ...h.p, u: 10 }, 8, 0.8); dmSnd(T2, 'dmGlass', 0.3); return; }
              // touching it hurts (once a second)
              if (h.t - (h.last || -9) > 1) { h.got = new Set(); if (dmHit(T2, 'thornwall', dmCircle(h.p, K.r), h, h.p)) h.last = h.t; }
              // it holds the hunter back like a wall
              const P = G.player; if (T2.real && P && !P.dead) { const dx = P.x - h.p.x, dy = P.y - h.p.y, d = Math.hypot(dx, dy), m = K.r + (P.r || 14); if (d < m && d > 0.01) { P.x = h.p.x + dx / d * m; P.y = h.p.y + dy / d * m; } }
            },
            ground(L, T2, h) {
              const [X, Y] = dmScr(h.p.x, h.p.y), k = h.up, fade = h.life - h.t < 0.6 && Math.floor(h.t * 12) % 2;
              if (fade) return;
              for (let j = 0; j < 7; j++) {
                const a = h.seed + j * 1.3, len = (11 + (j % 3) * 5) * k, lean = Math.cos(a) * 5;
                L.line(X + Math.round(Math.cos(a) * 2), Y, Math.round(X + lean + Math.cos(a) * 3), Math.round(Y - len), j % 2 ? DM2C.deep : DM2C.red);
                L.dot(Math.round(X + lean + Math.cos(a) * 3), Math.round(Y - len - 1), DM2C.hot);
              }
            } });
        }));
      }],
    ],
  },

  // 18. Mirror: he plants the bright blade upright between you. While it stands every warning he makes is made again,
  // reflected across it. Break it (your attacks, close to it) to end that
  mirror: {
    form: 2, dur: 3.0,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DM2_CATCH } },
      { t: 0.85, p: { hL: { f: 18, s: -4, u: 24 }, vy: 0, vp: 1.2, lean: 0.1 } },
      { t: 1.05, p: { hL: { f: 22, s: -4, u: -8 }, vy: 0, vp: -1.4, lean: 0.3, crouch: 8 } },
      { t: 1.9, p: { twist: -0.5, bR: { f: 22, s: 10, u: -4 }, xp: -0.2, lean: 0.24 } },
      { t: 3.0, p: { form: true } },
    ],
    ev: [
      [0.02, T => dmCallL(T, 'mirror', { emerge: 0.4 })],
      [1.05, T => {
        const q = T.aimAt(), m = dmKeep({ x: (T.x + q.x) / 2, y: (T.y + q.y) / 2 }), a = Math.atan2(q.y - T.y, q.x - T.x) + Math.PI / 2;
        const w = dmHeld(T); if (w) { T.arms.fly(w, { ...m, u: 30 }, 0.2, { then: w2 => { w2.d = { x: 0, y: 0, u: -1 }; w2.side = vaSide(w2.d); w2.u = w2.L * 0.85; w2.state = 'stuck'; } }); }
        dmSnd(T, 'dmGlass', 0.7); dmSnd(T, 'dmStick');
        const M = T.fx.addLive({ life: DM2.mirror.stay, x: m.x, y: m.y, ang: a, mirror: true,
          step(T2, dt, h) { if (h.t > 0.3 && dmSwingAt(h, DM2.mirror.r)) { h.dead = true; dmSnd(T2, 'dmGlass'); T2.fx.spark({ x: h.x, y: h.y, u: 30 }, 24, 1.2); const s = T2.arms && T2.arms.swords.find(x => x.id === 'mirror'); if (s) s.state = 'gone'; } },
          ground(L, T2, h) {
            // its line across the floor, faint and glassy
            const len = 900, c = Math.cos(h.ang), s = Math.sin(h.ang), [X0, Y0] = dmScr(h.x - c * len, h.y - s * len), [X1, Y1] = dmScr(h.x + c * len, h.y + s * len);
            const a = (0.25 + 0.1 * Math.sin(h.t * 6)) * Math.min(1, h.t * 4) * (h.life - h.t < 1 ? (h.life - h.t) : 1);
            L.line(X0, Y0, X1, Y1, dm2A(DM2C.glass, a)); L.line(X0, Y0 + 1, X1, Y1 + 1, dm2A(DM2C.glassD, a * 0.6));
          } });
        T.fx.mirror = M;
        T.fx.after(DM2.mirror.stay, () => { const s = T.arms && T.arms.swords.find(x => x.id === 'mirror'); if (s) T.arms.unmake(s); });
      }],
      // a cut to show it: it comes twice
      [1.45, T => { T.fx.warn(dmCone(T, 220, 1.4, -0.3), 0.45, 'mirror', { then: () => { T.fx.slash(T.x, T.y, 40, T.dir - 1.0, T.dir + 0.4, 210, { w: 20, life: 0.4 }); dmSnd(T, 'dmCut'); } }); }],
    ],
  },

  // 19. Maw: the blade of teeth opens like a jaw. He lunges, and it bites where you stood: counter the lunge (blue).
  // Then he leaves it open on the floor: step into it and it shuts on you and holds you
  maw: {
    form: 2, dur: 3.2, blue: [1.0, 1.26],
    keys: [
      { t: 0, p: { form: true, f: 0 } },
      { t: 0.35, p: { ...DM2_CATCH, f: 0 } },
      { t: 0.8, p: { crouch: 8, lean: 0.1, twist: 0.4, hL: { f: 4, s: -14, u: 4 }, vy: -0.6, vp: 0.3, f: 0 } },
      { t: 1.25, p: { crouch: 6, lean: 0.5, twist: -0.2, hL: { f: 30, s: -2, u: -6 }, vy: 0, vp: -0.2, f: 'far' } },
      { t: 1.8, p: { crouch: 4, lean: 0.2, hL: { f: 10, s: -6, u: -20 }, vy: 0, vp: -1.3, f: 'far' } },
      { t: 3.2, p: { form: true, f: 'far' } },
    ],
    ev: [
      [0.02, T => { dmCallL(T, 'maw', { emerge: 0.38 }); const q = T.aimAt(), d = Math.hypot(q.x - T.x, q.y - T.y); T.dir = dmFaceTo(T, q); T.far = clamp(d - 70, 0, 200) / AU; T.full = null; }],
      [0.7, T => { const e = { x: T.x + Math.cos(T.dir) * (T.far * AU + 70), y: T.y + Math.sin(T.dir) * (T.far * AU + 70) }; T.mawAt = dmKeep(e); T.fx.warn([dmRun(T.x, T.y, T.dir, T.far * AU + 70, 70), dmCircle(T.mawAt, 80)], 0.55, 'maw', { col: 'blue', then: () => { dmSnd(T, 'dmClank'); dmSnd(T, 'dmStab'); T.fx.spark({ ...T.mawAt, u: 20 }, 14, 1); } }); }],
      [1.8, T => {
        // left on the floor, open
        const p = T.mawAt, w = dmHeld(T); if (!p) return;
        if (w) { T.arms.fly(w, { ...p, u: 4 }, 0.15, { then: w2 => { w2.state = 'stuck'; w2.d = vaUnit({ x: 0.2, y: 0.1, u: 1 }); w2.side = vaSide(w2.d); w2.u = 2; } }); }
        dmSnd(T, 'dmStick');
        T.fx.addLive({ life: DM2.maw.stay, p,
          step(T2, dt, h) {
            const P = G.player; if (!T2.real || !P || P.dead || h.t < 0.25) return;
            if (Math.hypot(P.x - h.p.x, P.y - h.p.y) < DM2.maw.r * 0.7 && P.state !== 'dash') {
              h.dead = true; dmSnd(T2, 'dmClank'); T2.fx.spark({ ...h.p, u: 10 }, 18, 1.2);
              dmHit(T2, 'maw', dmCircle(h.p, DM2.maw.r), h, h.p);
            }
          },
          ground(L, T2, h) {
            const [X, Y] = dmScr(h.p.x, h.p.y), R = Math.round(DM2.maw.r * ART_S), open = 0.6 + 0.4 * Math.sin(h.t * 5);
            for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, x = Math.round(X + Math.cos(a) * R), y = Math.round(Y + Math.sin(a) * R * TILT); L.line(x, y, Math.round(X + Math.cos(a) * R * (1 - 0.3 * open)), Math.round(Y + Math.sin(a) * R * TILT * (1 - 0.3 * open)), i % 2 ? DM2C.bone : DM2C.boneD); }
            for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; L.dot(Math.round(X + Math.cos(a) * R), Math.round(Y + Math.sin(a) * R * TILT), dm2A(DM2C.red, 0.5)); }
          } });
        T.fx.after(DM2.maw.stay, () => { const s = T.arms && T.arms.swords.find(x => x.id === 'maw'); if (s) T.arms.unmake(s); });
      }],
    ],
  },

  // 20. Kris Ring: eight wavy knives in a ring round him; he throws them, and they bounce off the walls and the pillars.
  // Each knife's whole path, bounces and all, is drawn on the floor before it goes
  kris: {
    form: 2, dur: 3.8,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DM2_CATCH } },
      { t: 0.9, p: { hL: { f: 6, s: -18, u: 14 }, vy: -1.4, vp: 0.5, bR: { f: 4, s: 26, u: 18 }, xp: 0.6, bL: { f: 4, s: -26, u: 18 }, yp: 0.6, spread: 1.2 } },
      ...[1.4, 1.7, 2.0, 2.3, 2.6].map((t, i) => ({ t, p: { twist: i % 2 ? 0.5 : -0.5, lean: 0.2, hL: { f: 22, s: i % 2 ? 10 : -10, u: 2 }, vy: i % 2 ? 1 : -1, vp: 0 } })),
      { t: 3.8, p: { form: true } },
    ],
    ev: [
      [0.02, T => dmCallL(T, 'kris', { emerge: 0.3 })],
      ...[...Array(DM2.kris.n)].map((_, i) => [0.75 + i * 0.3, T => {
        const K = DM2.kris, q = T.aimAt(), a = dmFaceTo(T, q) + (i - (K.n - 1) / 2) * 0.5;
        const path = dmBounce({ x: T.x, y: T.y }, a, K.bounces, 1400);
        let t = 0.65;
        for (const seg of path) {
          const L = dmLane(seg.x, seg.y, seg.ang, seg.len, 26);
          T.fx.warn(L, t, 'kris', { noMirror: true });
          t += seg.len / K.speed;
        }
        T.fx.after(0.65, () => {
          dmSnd(T, 'dmThrow', 0.6);
          const A = T.arms; if (!A) return;
          const s = A.put('kris', { x: T.x, y: T.y, u: 40 }, { x: Math.cos(a), y: Math.sin(a), u: 0 });
          const go = j => { if (j >= path.length) { A.unmake(s); return; } const g = path[j], e = { x: g.x + Math.cos(g.ang) * g.len, y: g.y + Math.sin(g.ang) * g.len, u: 30 }; A.fly(s, e, g.len / DM2.kris.speed, { then: () => { if (j < path.length - 1) { dmSnd(T, 'dmClank', 0.4); T.fx.spark({ ...e }, 6, 0.6); } go(j + 1); } }); };
          go(0);
        });
      }]),
      [3.2, T => dmDone(T)],
    ],
  },

  // 21. Ribbon: he takes off and flies a loop round you; a ribbon of red light hangs along his whole path, and a beat
  // after he passes, it cuts. You start inside the loop: get out through the part he hasn't drawn yet
  ribbon: {
    form: 2, dur: 4.6,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DM2_CATCH } },
      { t: 0.8, p: { ...DMF.air, z: 70, flap: 0.8, hL: { f: 10, s: -24, u: 6 }, vy: -2, vp: 0 } },
      ...dmBeats(0.8, 3.4, 0.5, 0.45),
      { t: 3.6, p: { ...DMF.land } },
      { t: 4.6, p: { form: true } },
    ],
    ev: [
      [0.02, T => dmCallL(T, 'ribbon', { emerge: 0.36 })],
      [0.7, T => {
        dmLift(T, 0.8); T.flying = true;
        const q = T.aimAt(), K = DM2.ribbon, C = dmKeep({ x: q.x, y: q.y }), a0 = Math.atan2(T.y - C.y, T.x - C.x), sd = Math.random() < 0.5 ? 1 : -1;
        T.rib = { C, a0, sd, pts: [] };
      }],
    ],
    step(T, dt) {
      const R = T.rib; if (!R || T.t < 0.8) return;
      const K = DM2.ribbon, k = clamp((T.t - 0.9) / 2.4, 0, 1);
      if (T.t > 0.9 && T.t < 3.4) {
        // round the loop, a little wider at the far side, so it reads as drawn by hand
        const a = R.a0 + R.sd * k * TAU * 0.96, r = K.r * (1 + 0.18 * Math.sin(k * Math.PI)), p = dmKeep({ x: R.C.x + Math.cos(a) * r, y: R.C.y + Math.sin(a) * r });
        const b = T.base; b.x = p.x; b.y = p.y; T.dir = a + R.sd * Math.PI / 2;
        const last = R.pts[R.pts.length - 1];
        if (!last || Math.hypot(p.x - last.x, p.y - last.y) > 34) {
          R.pts.push(p);
          if (last) { const L = dmLane(last.x, last.y, Math.atan2(p.y - last.y, p.x - last.x), Math.hypot(p.x - last.x, p.y - last.y) + 10, K.w); T.fx.warn(L, 0.75, 'ribbon', { then: () => { if (R.pts.length % 3 === 0) dmSnd(T, 'dmFlick', 0.3); } }); T.fx.line(last.x, last.y, p.x, p.y, 20, { hang: K.hang, grow: 0.08, w: 10 }); }
        }
      }
      if (T.t >= 3.4 && !R.down) { R.down = true; T.flying = false; dmTouch(T, 0.7); dmDone(T, 0.3); }
    },
  },
};
// where a thrown thing goes: straight, off the hall's round wall and the standing pillars, bounces times
function dmBounce(p, ang, bounces, most) {
  const out = [];
  let x = p.x, y = p.y, a = ang, left = most;
  for (let b = 0; b <= bounces && left > 20; b++) {
    const real = G.boss && G.boss.type === 'demon';
    let d = real ? Math.max(10, pitRay(x, y, a, 30)) : Math.min(left, 500), nx = 0, ny = 0;
    if (real) { const hx = x + Math.cos(a) * d, hy = y + Math.sin(a) * d, l = Math.hypot(hx - PIT.cx, hy - PIT.cy) || 1; nx = (hx - PIT.cx) / l; ny = (hy - PIT.cy) / l; }
    else { nx = -Math.cos(a); ny = -Math.sin(a); }
    // (a standing pillar in the way stops it sooner, and it bounces off that instead)
    if (real) for (const P of DmHall.pillars) {
      if (P.fallen) continue;
      const dx = P.x - x, dy = P.y - y, along = dx * Math.cos(a) + dy * Math.sin(a); if (along <= 0 || along > d) continue;
      const perp = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)); if (perp > P.r + 6) continue;
      const hit = along - Math.sqrt(Math.max(0, (P.r + 6) ** 2 - perp * perp)); if (hit < d) { d = Math.max(4, hit); const hx = x + Math.cos(a) * d, hy = y + Math.sin(a) * d, l = Math.hypot(hx - P.x, hy - P.y) || 1; nx = (hx - P.x) / l; ny = (hy - P.y) / l; }
    }
    d = Math.min(d, left);
    out.push({ x, y, ang: a, len: d });
    x += Math.cos(a) * d; y += Math.sin(a) * d; left -= d;
    const vx = Math.cos(a), vy = Math.sin(a), dot = vx * nx + vy * ny; a = Math.atan2(vy - 2 * dot * ny, vx - 2 * dot * nx);
  }
  return out;
}

for (const id in DM_SWORD_MOVES2) DM_ACTS[id] = DM_SWORD_MOVES2[id];
Object.assign(DMM, {
  spine: { far: 2000, link: 5.0 }, headsman: { far: 600, aim: 0.6, link: 5.0 }, reaper: { far: 2000, link: 4.2 }, plumage: { far: 700, aim: 0.9, link: 2.6 },
  lance: { far: 2000, link: 6.8 }, hooks: { far: 560, aim: 0.5, link: 3.4 }, thorn: { far: 380, aim: 0.3, link: 3.0 }, mirror: { far: 700, aim: 0.8, link: 2.4 },
  maw: { far: 460, aim: 0.6, link: 2.9 }, kris: { far: 900, aim: 0.5, link: 3.4 }, ribbon: { far: 700, link: 4.2 },
});
for (const id in DM_SWORD_MOVES2) DMM[id].end = DM_ACTS[id].dur;
Object.assign(RANGES.demon, { spine: 'any:12', headsman: 'mid', reaper: 'any:12', plumage: 'mid', lance: 'any:18', hooks: 'mid', thorn: 'close', mirror: 'mid', maw: 'mid', kris: 'far', ribbon: 'mid' });
// (Spine takes over the plain dive; Mirror and Thorn are best followed by something for them to work on)
DM_FIGHT.acts[1].sets = DM_FIGHT.acts[1].sets.filter(s => !s.includes('dive'));
DM_FIGHT.acts[1].sets.push(['spine'], ['headsman'], ['reaper'], ['plumage'], ['lance'], ['hooks'], ['thorn'], ['maw'], ['kris'], ['ribbon'],
  ['mirror', 'four'], ['mirror', 'kris'], ['thorn', 'wheel'], ['hooks', 'embrace'], ['plumage', 'spine'], ['maw', 'rain'], ['headsman', 'four']);
BOSSES.demon.lab = BOSSES.demon.lab.filter(id => id !== 'dive');
BOSSES.demon.lab.push('spine', 'headsman', 'reaper', 'plumage', 'lance', 'hooks', 'thorn', 'mirror', 'maw', 'kris', 'ribbon');

// in form 2 his front left hand puts its own sword away while it holds one out of a tear
{
  const up0 = DmBody.prototype.update, draw0 = DmBody.prototype.draw;
  DmBody.prototype.update = function (dt) { up0.call(this, dt); if (this.m && this.arms && this.arms.swords.some(w => w.state === 'held' && w.hand === 'L')) this.m.swordL = false; };
  DmBody.prototype.draw = function (g, o = {}) { return draw0.call(this, g, this.m && this.m.swordL === false ? { ...o, cue: (o.cue || '') + 'nL' } : o); };
}

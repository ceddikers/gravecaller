'use strict';
// Vorn's arsenal in the fight, form 1 (docs/plan/16, section 5): swords 2 to 10. Each comes out of a tear in the air,
// hilt first, into his free left hand (or hangs where it came out), does its one move, and comes apart into feathers.
// The hilt coming out is the first warning: each sword has its own shape, so a player who has seen it knows what's
// coming. Every blow still lands through its own warning on the floor (DmFx.warn). No names on screen.
// Loaded after demon.js: adds to DM_ACTS, DMM, DM_BLOWS, RANGES, his form 1 sets and the lab list.

Object.assign(DM_BLOWS, {
  needle: { dmg: 9, shove: 140, down: false }, needleL: { dmg: 16, shove: 420 },
  cleave: { dmg: 34, shove: 620 }, erupt: { dmg: 18, shove: 380 },
  crescent: { dmg: 22, shove: 420 },
  sawrun: { dmg: 12, shove: 240, down: false }, sawup: { dmg: 30, shove: 560 },
  lash: { dmg: 21, shove: 420 },
  glasscut: { dmg: 20, shove: 300 }, shard: { dmg: 9, shove: 160, down: false },
  fang: { dmg: 16, shove: 280 }, fangdown: { dmg: 26, shove: 520 },
  flamb: { dmg: 26, shove: 480 }, burn: { dmg: 9, shove: 120, down: false },
  iai: { dmg: 42, shove: 760 }, iaiQuick: { dmg: 48, shove: 820 },
});

// ---------------------------------------------------------------- helpers
// a sword called out of a tear over his left shoulder, sliding down hilt first into his left hand
function dmCallL(T, id, o = {}) {
  // (the tear opens up and out to his left, clear of his face; the hilt slides down out of it into his hand)
  const A = dmArms(T), h = T.hand('L'), c = Math.cos(T.dir), n = Math.sin(T.dir), L = VA_DEF[id].len * AU;
  const d = vaUnit({ x: -c * 0.15 + n * 0.55, y: -n * 0.15 - c * 0.55, u: 1 });
  const p = { x: h.x + d.x * L, y: h.y + d.y * L, u: h.u + d.u * L };
  const w = A.call(id, p, d, { emerge: o.emerge || 0.32, tearAng: Math.atan2(d.y * 0.5 - d.u, d.x) + Math.PI / 2 });
  T.fx.after((o.emerge || 0.32) + 0.04, () => { if (A.swords.includes(w)) A.hold(w, 'L'); });
  dmSnd(T, 'dmDraw', 0.6);
  return w;
}
const dmHeld = T => T.arms && T.arms.swords.find(w => w.state === 'held' && w.hand === 'L');
const dmDone = (T, after = 0) => { const w = dmHeld(T); if (w) T.arms.unmake(w, after); };
// the left hand raised to catch what comes out of the tear
const DMC = { hL: { f: 2, s: -12, u: 14 }, vy: -0.3, vp: 1.2 };

const DM_SWORD_MOVES = {
  // 2. Needle: twelve thrusts, each a thin line of sword energy out in a cone; the last can be countered
  needle: {
    form: 1, dur: 3.3, blue: [2.62, 2.86],
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DMC, turn: 0.3 } },
      { t: 0.75, p: { stand: [[-8, 7], [8, -6]], crouch: 5, lean: 0.12, twist: -0.5, hL: { f: 10, s: -6, u: 4 }, vy: 0, vp: 0.05, hR: { f: -2, s: 14, u: -22 }, wy: 2.4, wp: -0.7 } },
      ...[...Array(12)].map((_, i) => ({ t: 0.95 + i * 0.15, p: { hL: { f: i % 2 ? 12 : 26, s: -4 + (i % 3), u: 2 - (i % 2) * 2 }, twist: i % 2 ? -0.4 : -0.15, lean: i % 2 ? 0.14 : 0.24 } })),
      { t: 2.75, p: { hL: { f: 30, s: -2, u: 0 }, lean: 0.3, twist: -0.1, crouch: 7 } },
      { t: 3.3, p: { form: true } },
    ],
    ev: [
      [0.02, T => dmCallL(T, 'needle')],
      ...[...Array(12)].map((_, i) => [0.5 + i * 0.15, T => {
        const last = i === 11, q = T.aimAt(), a = dmFaceTo(T, q) + (last ? 0 : rand(-0.42, 0.42)), L = dmRun(T.x, T.y, a, last ? 460 : 400, last ? 40 : 26);
        T.fx.warn(L, last ? 0.6 : 0.45, last ? 'needleL' : 'needle', { col: last ? 'blue' : 'red', then: () => { T.fx.line(L.x, L.y, L.x + Math.cos(a) * L.len, L.y + Math.sin(a) * L.len, 40, { w: last ? 20 : 10, grow: 0.05 }); dmSnd(T, last ? 'dmLine' : 'dmFlick', 0.5); } });
      }]),
      [3.0, T => dmDone(T)],
    ],
  },
  // 3. Cleaver: one overhead chop; the floor splits along the line, and red light erupts along the crack, near to far
  cleaver: {
    form: 1, dur: 3.0,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DMC } },
      { t: 0.95, p: { crouch: 0, lean: -0.12, head: -0.08, hL: { f: 2, s: -3, u: 30 }, vy: 0, vp: 1.4, hR: { f: 2, s: 8, u: 26 }, wy: 0.4, wp: 1.4, shrug: 0.8 } },
      { t: 1.12, p: { stand: [[-10, 7], [10, -6]], crouch: 10, lean: 0.36, head: 0.1, hL: { f: 24, s: -2, u: -16 }, vy: 0, vp: -1.0, hR: { f: 22, s: 4, u: -14 }, wy: 0, wp: -1.0 } },
      { t: 2.0, p: { stand: [[-10, 7], [10, -6]], crouch: 8, lean: 0.3 } },
      { t: 3.0, p: { form: true } },
    ],
    ev: [
      [0.02, T => dmCallL(T, 'cleaver', { emerge: 0.4 })],
      [0.25, T => { const L = dmRun(T.x, T.y, T.dir, 640, 70); T.cleave = L; T.fx.warn(L, 0.87, 'cleave', { from: T }); }],
      [1.12, T => {
        const L = T.cleave; dmSnd(T, 'dmCrack'); dmSnd(T, 'dmStone'); dmShake(T, 8, 0.35);
        T.fx.line(L.x, L.y, L.x + Math.cos(L.ang) * L.len, L.y + Math.sin(L.ang) * L.len, 2, { w: 30, grow: 0.25, hang: 0 });
        T.fx.burst(L.x + Math.cos(L.ang) * 60, L.y + Math.sin(L.ang) * 60, 4, 18, 1);
        // the crack: red light bursts out of it, one length after another, out to its end
        const n = Math.max(3, Math.floor(L.len / 90));
        for (let i = 0; i < n; i++) {
          const d = 70 + (i * (L.len - 70)) / Math.max(1, n - 1), x = L.x + Math.cos(L.ang) * d, y = L.y + Math.sin(L.ang) * d;
          T.fx.warn(dmCircle({ x, y }, 62), 0.4 + i * 0.07, 'erupt', { then: () => { T.fx.burst(x, y, 2, 14, 1.2); T.fx.ring(x, y, 10, 62, 0.35); if (i % 2 === 0) dmSnd(T, 'dmRise', 0.4); } });
        }
      }],
      [2.2, T => dmDone(T)],
    ],
  },
  // 4. Crescent: thrown out in a wide arc past you, and back round behind you into his hand
  crescent: {
    form: 1, dur: 3.6,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DMC } },
      { t: 0.8, p: { crouch: 3, twist: 0.6, lean: -0.06, hL: { f: -6, s: -20, u: 6 }, vy: -2.2, vp: 0.2, turn: -0.3 } },
      { t: 0.98, p: { crouch: 5, twist: -0.5, lean: 0.2, hL: { f: 24, s: 6, u: 2 }, vy: 0.6, vp: 0, turn: 0.2 } },
      { t: 2.6, p: { crouch: 2, twist: 0.1, hL: { f: 12, s: -10, u: 6 }, vy: -0.6, vp: 0.6 }, mood: 'grin' },
      { t: 3.6, p: { form: true } },
    ],
    ev: [
      [0.02, T => dmCallL(T, 'crescent')],
      [0.5, T => {
        // its path, worked out now so the warning can run ahead of it: out past you on one side, back past you on the other
        const q = T.aimAt(), a = dmFaceTo(T, q), d = Math.min(640, Math.hypot(q.x - T.x, q.y - T.y) + 200), sd = Math.random() < 0.5 ? 1 : -1;
        const far = dmKeep({ x: T.x + Math.cos(a) * d, y: T.y + Math.sin(a) * d }), home = { x: T.x, y: T.y };
        T.cres = { far, home, sd, bend: 150 * sd };
        const path = (p0, p1, bend, k) => { const nx = -(p1.y - p0.y), ny = p1.x - p0.x, nl = Math.hypot(nx, ny) || 1, b = Math.sin(k * Math.PI) * bend; return { x: lerp(p0.x, p1.x, k) + nx / nl * b, y: lerp(p0.y, p1.y, k) + ny / nl * b }; };
        const out = 0.7, back = 0.75;
        for (let i = 1; i <= 8; i++) { const k = i / 8, p = path(home, far, T.cres.bend, k); T.fx.warnLater(0.48 + k * out - 0.4, dmCircle(p, 46), 0.4, 'crescent'); }
        for (let i = 1; i <= 7; i++) { const k = i / 8, p = path(far, home, T.cres.bend, k); T.fx.warnLater(0.48 + out + k * back - 0.4, dmCircle(p, 46), 0.4, 'crescent'); }
      }],
      [0.98, T => {
        const w = dmHeld(T), C = T.cres; if (!w || !C) return;
        dmSnd(T, 'dmThrow');
        T.arms.fly(w, { ...C.far, u: 50 }, 0.7, { spin: 3, bend: C.bend, then: w2 => { dmSnd(T, 'dmSpin', 0.6); T.arms.fly(w2, { x: T.hand('L').x, y: T.hand('L').y, u: T.hand('L').u }, 0.75, { spin: 3, bend: C.bend, then: w3 => { T.arms.hold(w3, 'L'); dmSnd(T, 'dmClank', 0.6); } }); } });
      }],
      [3.1, T => dmDone(T)],
    ],
  },
  // 5. Sawtooth: dragged along the floor at a run in a shower of sparks, then ripped up through you
  saw: {
    form: 1, dur: 3.0,
    keys: [
      { t: 0, p: { form: true, f: 0 } },
      { t: 0.35, p: { ...DMC, f: 0 } },
      { t: 0.75, p: { crouch: 9, lean: 0.4, twist: 0.3, hL: { f: 6, s: -16, u: -30 }, vy: -0.5, vp: -1.2, hR: { f: -4, s: 14, u: -20 }, wy: 2.6, wp: -0.6, f: 0 } },
      { t: 1.45, p: { crouch: 9, lean: 0.44, f: 'far' } },
      { t: 1.62, p: { crouch: 0, lean: -0.1, twist: -0.4, hL: { f: 12, s: 2, u: 26 }, vy: 0.4, vp: 1.4, f: 'far2' } },
      { t: 3.0, p: { form: true, f: 'far2' } },
    ],
    walk: true,
    ev: [
      [0.02, T => {
        dmCallL(T, 'saw');
        const q = T.aimAt(), d = Math.hypot(q.x - T.x, q.y - T.y);
        T.dir = dmFaceTo(T, q);
        const L = dmRun(T.x, T.y, T.dir, Math.max(160, d - 60), 54);
        T.far = L.len / AU; T.far2 = L.len / AU + 12; T.full = null; T.sawL = L;
      }],
      [0.7, T => { const L = T.sawL; T.fx.warn(L, 0.75, 'sawrun'); const e = { x: L.x + Math.cos(L.ang) * L.len, y: L.y + Math.sin(L.ang) * L.len }; T.fx.warn(dmCone({ x: e.x, y: e.y, dir: L.ang, broke: T.broke }, 170, 1.5), 0.92, 'sawup'); }],
      ...[...Array(8)].map((_, i) => [0.78 + i * 0.09, T => { const w = dmHeld(T); if (w) { T.fx.spark(T.arms.tip(w), 8, 0.9); if (i % 2 === 0) dmSnd(T, 'dmGrind', 0.5); } }]),
      [1.6, T => { T.fx.slash(T.x, T.y, 30, T.dir + 1.2, T.dir - 1.0, 160, { w: 20, life: 0.45, tilt: 50 }); dmSnd(T, 'dmCut'); dmShake(T, 4, 0.2); }],
      [2.5, T => dmDone(T)],
    ],
  },
  // 6. Chainblade: the blade comes apart into links on a red thread and lashes out three times as far, three times
  chain: {
    form: 1, dur: 3.2,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DMC } },
      { t: 0.8, p: { twist: -0.5, hL: { f: -2, s: -20, u: 16 }, vy: -2.4, vp: 0.6 } },
      { t: 1.0, p: { twist: 0.4, lean: 0.16, hL: { f: 22, s: 8, u: -4 }, vy: 0.8, vp: -0.2 } },
      { t: 1.45, p: { twist: 0.5, hL: { f: 4, s: 16, u: 18 }, vy: 2.4, vp: 0.6 } },
      { t: 1.65, p: { twist: -0.4, lean: 0.16, hL: { f: 22, s: -12, u: -4 }, vy: -0.8, vp: -0.2 } },
      { t: 2.05, p: { twist: 0, hL: { f: 4, s: -6, u: 30 }, vy: 0, vp: 1.5, lean: -0.1 } },
      { t: 2.3, p: { twist: 0, lean: 0.3, crouch: 6, hL: { f: 26, s: -2, u: -10 }, vy: 0, vp: -0.4 } },
      { t: 3.2, p: { form: true } },
    ],
    ev: [
      [0.02, T => dmCallL(T, 'chain')],
      ...[[0.4, 0.45, 1.0], [1.05, -0.45, 1.65], [1.7, 0, 2.3]].map(([at, off, land]) => [at, T => {
        const a = dmFaceTo(T, T.aimAt()) + off, L = dmRun(T.x, T.y, a, 440, 44);
        T.fx.warn(L, land - at, 'lash', { then: () => {
          const h = T.hand('L'), e = { x: L.x + Math.cos(a) * L.len, y: L.y + Math.sin(a) * L.len };
          T.fx.line(h.x, h.y, e.x, e.y, 30, { w: 14, grow: 0.06 }); T.fx.spark({ ...e, u: 10 }, 12, 1); dmSnd(T, 'dmSnap'); dmSnd(T, 'dmClank', 0.5);
        } });
      }]),
      [2.8, T => dmDone(T)],
    ],
  },
  // 7. Red Glass: one cut, then it shatters; the shards hang in a ring round you for a breath, then all fly at you
  glass: {
    form: 1, dur: 3.2,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DMC } },
      { t: 0.75, p: { twist: -0.5, crouch: 3, hL: { f: 0, s: -18, u: 10 }, vy: -2.0, vp: 0.5 } },
      { t: 0.92, p: { twist: 0.5, crouch: 5, lean: 0.2, hL: { f: 22, s: 10, u: -6 }, vy: 1.4, vp: -0.3 } },
      { t: 1.3, p: { hL: { f: 14, s: -2, u: 22 }, vy: 0, vp: 1.5, lean: -0.06 }, mood: 'grin' },
      { t: 3.2, p: { form: true } },
    ],
    ev: [
      [0.02, T => dmCallL(T, 'glass')],
      [0.3, T => T.fx.warn(dmCone(T, 170, 1.9), 0.62, 'glasscut')],
      [0.92, T => { T.fx.slash(T.x, T.y, 40, T.dir - 1.0, T.dir + 1.0, 160, { w: 16, life: 0.35 }); dmSnd(T, 'dmCut'); }],
      [1.3, T => {
        // it shatters overhead; the shards go out to a ring round whoever he aims at, and hang there pointing in
        const w = dmHeld(T); if (!w) return;
        const A = T.arms, from = A.at(w, w.S.len * 0.5), q = T.aimAt(), Q = { x: q.x, y: q.y }, n = 10, a0 = rand(TAU);
        w.state = 'gone'; dmSnd(T, 'dmGlass'); T.fx.spark(from, 18, 1.1);
        for (let i = 0; i < n; i++) {
          const a = a0 + (i / n) * TAU, p = dmKeep({ x: Q.x + Math.cos(a) * 170, y: Q.y + Math.sin(a) * 170 });
          const s = A.put('shard', from, { x: Math.cos(a), y: Math.sin(a), u: 0 });
          A.fly(s, { ...p, u: 36 }, 0.3 + i * 0.02, { arc: 40, then: s2 => { s2.d = vaUnit({ x: Q.x - s2.x, y: Q.y - s2.y, u: -0.2 }); s2.side = vaSide(s2.d); } });
          const L = dmLane(p.x, p.y, Math.atan2(Q.y - p.y, Q.x - p.x), 340, 22);
          T.fx.warnLater(0.35, L, 0.8, 'shard', { then: () => { A.fly(s, { x: p.x + Math.cos(L.ang) * 340, y: p.y + Math.sin(L.ang) * 340, u: 10 }, 0.22, { then: s3 => A.unmake(s3) }); if (i % 3 === 0) dmSnd(T, 'dmFlick', 0.5); } });
        }
      }],
    ],
  },
  // 8. Twin Fangs: he blinks round you four times, stabbing each time; the last comes down from above
  fangs: {
    form: 1, dur: 3.4,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DMC } },
      ...[0.85, 1.4, 1.95].flatMap(t => [{ t, p: { crouch: 7, lean: 0.36, twist: 0.2, hL: { f: 24, s: -2, u: -6 }, vy: 0, vp: -0.2, hR: { f: 18, s: 8, u: -12 }, wy: 0.2, wp: -0.6 } }, { t: t + 0.25, p: { crouch: 3, lean: 0.1, hL: { f: 8, s: -12, u: 0 }, vy: -0.6, vp: 0.4 } }]),
      { t: 2.45, p: { z: 70, crouch: 4, lean: 0.3, hL: { f: 10, s: -4, u: 20 }, vy: 0, vp: -1.3, hR: { f: 10, s: 4, u: 20 }, wy: 0, wp: -1.3 } },
      { t: 2.7, p: { z: 0, crouch: 12, lean: 0.5, hL: { f: 20, s: -4, u: -24 }, vy: 0, vp: -1.4, hR: { f: 20, s: 4, u: -24 }, wy: 0, wp: -1.4 } },
      { t: 3.4, p: { form: true } },
    ],
    ev: [
      [0.02, T => dmCallL(T, 'fangs')],
      ...[0.85, 1.4, 1.95, 2.7].map((at, i) => [at - 0.5, T => {
        const q = T.aimAt(), a = rand(TAU), last = i === 3, p = last ? { x: q.x, y: q.y } : dmKeep({ x: q.x + Math.cos(a) * 64, y: q.y + Math.sin(a) * 64 });
        T.fang = p;
        T.fx.warn(dmCircle(last ? p : { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, last ? 110 : 80), 0.5, last ? 'fangdown' : 'fang', { then: () => { T.fx.burst(q.x, q.y, 20, 10, 0.8); dmSnd(T, last ? 'dmStab' : 'dmCut', 0.7); if (last) { dmShake(T, 6, 0.25); T.fx.ring(p.x, p.y, 10, 110, 0.4); } } });
      }]),
      ...[0.85, 1.4, 1.95, 2.45].map(at => [at - 0.08, T => { T.fx.burst(T.x, T.y, 30, 10, 0.6); const p = T.fang, q = T.aimAt(); dmMoveTo(T, p, dmFaceTo(p, q)); T.fx.burst(T.x, T.y, 30, 10, 0.6); dmSnd(T, 'dmPop', 0.5); }]),
      [3.0, T => dmDone(T)],
    ],
  },
  // 9. Flamberge: a wide swing that leaves a wall of red-black flame across the floor for a few seconds
  flame: {
    form: 1, dur: 2.8,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DMC } },
      { t: 0.85, p: { twist: 0.6, crouch: 3, hL: { f: -2, s: -22, u: 8 }, vy: -2.4, vp: 0.3, turn: -0.4 } },
      { t: 1.05, p: { twist: -0.6, crouch: 6, lean: 0.22, hL: { f: 18, s: 18, u: -10 }, vy: 2.0, vp: -0.3, turn: 0.4 } },
      { t: 2.8, p: { form: true } },
    ],
    ev: [
      [0.02, T => dmCallL(T, 'flamberge', { emerge: 0.4 })],
      [0.35, T => {
        T.fx.warn(dmCone(T, 200, 2.4), 0.7, 'flamb');
        // the wall: across his front, past where you stand
        const q = T.aimAt(), d = clamp(Math.hypot(q.x - T.x, q.y - T.y), 140, 320), c = { x: T.x + Math.cos(T.dir) * d, y: T.y + Math.sin(T.dir) * d }, a = T.dir + Math.PI / 2;
        T.wall = dmRun(c.x - Math.cos(a) * 260, c.y - Math.sin(a) * 260, a, 520, 46);
      }],
      [1.05, T => {
        T.fx.slash(T.x, T.y, 40, T.dir - 1.2, T.dir + 1.2, 190, { w: 22, life: 0.45 }); dmSnd(T, 'dmCut'); dmSnd(T, 'dmFlood', 0.5);
        const L = T.wall;
        for (let k = 0; k < 6; k++) T.fx.warn(L, 0.6 * (k + 1), k === 0 ? null : 'burn', { col: 'red' });
        for (let i = 0; i < 90; i++) T.fx.after(i * 0.04, () => { const d = rand(L.len); T.fx.flame(L.x + Math.cos(L.ang) * d + rand(-10, 10), L.y + Math.sin(L.ang) * d + rand(-8, 8), rand(0, 8), 1.4); });
      }],
      [2.2, T => dmDone(T)],
    ],
  },
  // 10. Sheathed: he sheathes it and waits; one red line crosses the whole hall through you; then it is cut
  iai: {
    form: 1, dur: 3.4,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DMC } },
      { t: 0.8, p: { stand: [[-9, 7], [9, -6]], crouch: 8, lean: 0.18, twist: -0.4, hL: { f: 2, s: -10, u: -14 }, vy: -0.2, vp: -0.3, hR: { f: 4, s: -6, u: -12 }, wy: -0.4, wp: -0.4, head: 0.1 } },
      { t: 2.15, p: { stand: [[-9, 7], [9, -6]], crouch: 9, lean: 0.2, twist: -0.42, head: 0.12 } },
      { t: 2.3, p: { stand: [[-12, 8], [12, -6]], crouch: 6, lean: 0.3, twist: 0.5, hR: { f: 24, s: -14, u: 0 }, wy: -1.4, wp: 0, hL: { f: -2, s: -14, u: -16 }, vy: -0.2, vp: -0.4 } },
      { t: 3.4, p: { form: true } },
    ],
    ev: [
      [0.02, T => { const w = dmCallL(T, 'iai'); T.fx.after(0.4, () => { w.cut = 0.5; }); }],
      [0.85, T => {
        const q = T.aimAt(), a = dmFaceTo(T, q), back = 700, x = q.x - Math.cos(a) * back, y = q.y - Math.sin(a) * back;
        const L = DmHall && G.boss && G.boss.type === 'demon' ? DmHall.clip(dmLane(x, y, a, back * 2, 64)) : dmLane(x, y, a, back * 2, 64);
        T.iaiWarn = T.fx.warn(L, 1.45, 'iai'); T.iaiLine = T.fx.line(L.x, L.y, L.x + Math.cos(a) * L.len, L.y + Math.sin(a) * L.len, 40, { hang: 1.45, grow: 0.5, w: 30 });
        T.drew = false;
        dmSnd(T, 'dmStill');
      }],
      [2.3, T => { const w = dmHeld(T); if (w) w.cut = 999; dmSnd(T, 'dmLine'); dmShake(T, 9, 0.35); if (T.real) G.flash = Math.max(G.flash || 0, 0.25); }],
      [2.9, T => dmDone(T)],
    ],
    // the stance: attack or dash inside his reach and he draws at once, through you. Waiting is the answer
    step(T, dt) {
      if (T.drew || T.t < 0.9 || T.t > 2.2) return;
      // (his reach, pulsing faintly on the floor while he waits)
      if (Math.floor(T.t / 0.45) !== Math.floor((T.t - dt) / 0.45)) T.fx.ring(T.x, T.y, DM_IAI.reach - 6, DM_IAI.reach + 4, 0.45, 'pale');
      if (!T.real) return;
      const P = G.player; if (!P || P.dead) return;
      const acting = P.state === 'attack' || P.state === 'dash' || P.state === 'rush';
      if (!acting || Math.hypot(P.x - T.x, P.y - T.y) > DM_IAI.reach) return;
      T.drew = true;
      // (the hall line is called off: this cut replaces it)
      const F = T.fx; F.marks = F.marks.filter(k => k !== T.iaiWarn); if (T.iaiLine) T.iaiLine.blow = null, T.iaiLine.life = 0;
      // (a dash is followed to where it ends, and the cut comes just as its untouchable moment runs out)
      const run = P.state === 'dash' ? Math.max(0, DASH.dur - P.dashT) * DASH.speed : 0, Q = { x: P.x + Math.cos(P.dashAng || 0) * run, y: P.y + Math.sin(P.dashAng || 0) * run };
      const a = Math.atan2(Q.y - T.y, Q.x - T.x), from = { x: T.x, y: T.y }, to = dmKeep({ x: Q.x + Math.cos(a) * 90, y: Q.y + Math.sin(a) * 90 });
      const len = Math.hypot(to.x - from.x, to.y - from.y);
      F.warn(dmLane(from.x, from.y, a, len, 80), DM_IAI.cut, 'iaiQuick', { then: () => { F.line(from.x, from.y, to.x, to.y, 40, { grow: 0.03, w: 40 }); F.ring(Q.x, Q.y, 10, 90, 0.3, 'pale'); } });
      dmMoveTo(T, to, a + Math.PI); T.t = 2.26;
      dmSnd(T, 'dmLine'); dmShake(T, 11, 0.4); if (G.flash !== undefined) G.flash = Math.max(G.flash || 0, 0.35);
    },
  },
};
// Sheathed: how near you can be and still be safe to swing (he draws on anyone acting closer)
const DM_IAI = { reach: 300, cut: 0.26 };
for (const id in DM_SWORD_MOVES) DM_ACTS[id] = DM_SWORD_MOVES[id];
VA_DEF.shard = { id: 'shard', len: 12, parts: () => [{ m: 'glass', pts: [[0, -1.6], [5, -1], [12, 0], [5, 1.2], [0, 1.6]] }, { m: 'hot', line: [[2, 0], [9, 0]], w: 1 }] };

Object.assign(DMM, {
  needle: { far: 420, aim: 0.7, link: 3.0 }, cleaver: { far: 300, aim: 0.24, link: 2.6 }, crescent: { far: 900, aim: 0.5, link: 3.3 },
  saw: { far: 600, link: 2.6 }, chain: { far: 460, aim: 0.4, link: 2.9 }, glass: { far: 260, aim: 0.3, link: 2.9 },
  fangs: { far: 2000, link: 3.1 }, flame: { far: 380, aim: 0.35, link: 2.5 }, iai: { far: 2000, aim: 0.8, link: 3.0 },
});
for (const id in DM_SWORD_MOVES) DMM[id].end = DM_ACTS[id].dur;
Object.assign(RANGES.demon, { needle: 'mid', cleaver: 'close', crescent: 'far', saw: 'mid', chain: 'mid', glass: 'close', fangs: 'any:10', flame: 'mid', iai: 'any:16' });
DM_FIGHT.acts[0].sets.push(['needle'], ['cleaver'], ['crescent'], ['saw'], ['chain'], ['glass'], ['fangs'], ['flame'], ['iai'],
  ['step', 'cleaver'], ['crescent', 'needle'], ['saw', 'glass'], ['behind', 'flame'], ['chain', 'idle'], ['fangs', 'iai']);
BOSSES.demon.lab.splice(8, 0, 'needle', 'cleaver', 'crescent', 'saw', 'chain', 'glass', 'fangs', 'flame', 'iai');

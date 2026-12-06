'use strict';
// Vorn's arsenal in the fight, form 3, the domain (docs/plan/16, section 5): swords 22 to 29. The user's rule
// (2026-12-07): every sword has its own UNIQUE thing. Each of these asks the hunter for something no other move asks:
//   22 Watcher  it remembers: the eye watches you for four seconds, then the blade runs your own path. Don't cross it
//   23 Coffin   one way out: walls seal round you, cuts from every side; break the lid end and get out before it shuts
//   24 Grasp    a tether: your shadow is pinned to a spot; go past the thread's length and it yanks you back into a cut
//   25 Crown    break the crown: twelve swords stand round where he was; while one stands he can't be hurt and heals
//   26 Hollow   a pull you walk against: each cut leaves a tear in the air that drags you in, then slams shut
//   27 Pale Moon darkness: the lake goes black; his warnings only show inside two strips of moonlight
//   28 Unseen   no warnings at all: only the blade's shadow on the lake, swinging; read it
//   29 Hundred  the gap turns: a spiral of blades fills the lake and turns; move with the gap between its turns
// In form 3 he never touches the lake again: he hovers a little off it (see the bottom of this file).
// Loaded after demon-swords2.js (uses its DmFx.live, dmHit, dmSwingAt, DM2C, dm2A, DM2_CATCH).

Object.assign(DM_BLOWS, {
  watch: { dmg: 30, shove: 520 },
  coffin: { dmg: 16, shove: 260, down: false }, coffinshut: { dmg: 64, shove: 900 },
  graspstab: { dmg: 14, shove: 0, down: false }, graspcut: { dmg: 36, shove: 640 }, grasplane: { dmg: 24, shove: 460 },
  crownfall: { dmg: 22, shove: 420 },
  hollowcut: { dmg: 24, shove: 420 }, hollow: { dmg: 6, shove: 0, down: false }, hollowshut: { dmg: 40, shove: 760 },
  moonlit: { dmg: 28, shove: 480 },
  unseen: { dmg: 32, shove: 560 }, unseenL: { dmg: 40, shove: 720 },
  hundred: { dmg: 14, shove: 300, down: false },
});
const DM3 = {
  watch: { time: 4.0, every: 0.08, step: 46, speed: 1500, w: 46 },
  coffin: { len: 128, wid: 62, lid: 3, life: 4.4, crush: 3.2 },
  grasp: { len: 210, life: 5.8, rest: 1.2 },
  crown: { n: 12, r: 150, life: 10, heal: 0.003, most: 0.04 },
  hollow: { pull: 175, reach: 560, r: 40, open: 2.6 },
  moon: { life: 6.6, w: 140, drift: 26 },
  unseen: { len: 380, back: 0.75, sweep: 0.14 },
  hundred: { pitch: 190, w: 54, turn: 1.4, life: 8.2 },
};
const DM3C = { gold: packRGB(240, 196, 90, 255), goldD: packRGB(140, 96, 30, 255), void: packRGB(4, 2, 8, 255), pale: packRGB(236, 240, 255, 255), steel: packRGB(190, 196, 210, 255) };
// is the hunter swinging near p? (counted once a swing: the breakable things here take one blow per swing)
const dm3Swing = (h, p, r) => { if (!dmSwingAt(p, r) || G.simTime - (h.swungAt || -9) < 0.28) return false; h.swungAt = G.simTime; return true; };
// a sword stood point down in the floor where it is
const dm3Stand = w => { w.d = { x: 0, y: 0, u: -1 }; w.side = vaSide(w.d); w.u = w.L * 0.85; w.state = 'stuck'; };

const DM_SWORD_MOVES3 = {
  // 22. Watcher: the eye sword hangs over him and watches you for four seconds; a red trail shows where you have been.
  // Then the blade runs that trail, start to end. Don't cross your own tracks
  watcher: {
    form: 3, dur: 6.6,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DM2_CATCH } },
      { t: 0.75, p: { hL: { f: 0, s: -10, u: 40 }, vy: 0, vp: 1.6, head: -0.2, spread: 1.2 }, mood: 'grin' },
      { t: 4.6, p: { head: -0.24, spread: 1.25 } },
      { t: 5.0, p: { hL: { f: 22, s: -4, u: 6 }, vy: 0, vp: 0, lean: 0.2, head: 0.1 } },
      { t: 6.6, p: { form: true } },
    ],
    ev: [
      [0.02, T => dmCallL(T, 'eye', { emerge: 0.38 })],
      [0.75, T => {
        const w = dmHeld(T), K = DM3.watch; dmSnd(T, 'dmEyes'); dmSnd(T, 'dmStill');
        if (w) T.arms.fly(w, { x: T.x - Math.cos(T.dir) * 10, y: T.y - Math.sin(T.dir) * 10, u: 150 }, 0.35, { then: w2 => { w2.state = 'hang'; } });
        T.watch = T.fx.addLive({ life: K.time + 2.4, fragile: true, pts: [], at: -1,
          step(T2, dt, h) {
            // (where you really were, not where he guesses you are going)
            const q = T2.real && G.player && !G.player.dead ? G.player : T2.aimAt();
            if (h.t < K.time) { if (h.t - h.at >= K.every) { h.at = h.t; h.pts.push({ x: q.x, y: q.y, t: h.t }); } return; }
            if (h.ran) return;
            h.ran = true; dmSnd(T2, 'dmLine');
            // the trail, thinned to steps, becomes lanes; each fills when the blade reaches it
            const S = [h.pts[0]]; for (const p of h.pts) if (Math.hypot(p.x - S[S.length - 1].x, p.y - S[S.length - 1].y) >= K.step) S.push(p);
            const end = h.pts[h.pts.length - 1]; if (S[S.length - 1] !== end) S.push(end);
            let t = 0.6; h.path = S;
            for (let i = 1; i < S.length; i++) { const a = S[i - 1], b = S[i], d = Math.hypot(b.x - a.x, b.y - a.y); if (d < 1) continue; t += d / K.speed; T2.fx.warn(dmLane(a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), d + 10, K.w), t, 'watch'); }
            T2.fx.warn(dmCircle(end, 70), t + 0.05, 'watch', { then: () => { T2.fx.ring(end.x, end.y, 10, 90, 0.35); dmSnd(T2, 'dmCut'); } });
            // the blade itself runs the path
            const A = T2.arms, s = A && A.swords.find(x => x.id === 'eye');
            if (s) { const go = j => { if (j >= S.length) { A.unmake(s, 0.2); return; } const p = S[j], last = j ? S[j - 1] : { x: s.x, y: s.y }; A.fly(s, { x: p.x, y: p.y, u: 24 }, j ? Math.hypot(p.x - last.x, p.y - last.y) / K.speed : 0.6, { then: () => go(j + 1) }); }; go(0); }
          },
          ground(L, T2, h) {
            // your trail, as it is made: red footfalls, older ones darker
            for (let i = 0; i < h.pts.length; i += 2) { const p = h.pts[i], [X, Y] = dmScr(p.x, p.y), age = clamp((h.t - p.t) / 3, 0, 1); L.dot(X, Y, dm2A(age > 0.5 ? DM3C.steel : DM3C.pale, 0.9 - age * 0.4)); L.dot(X + 1, Y, dm2A(DM3C.void, 0.7)); }
          },
          over(L, T2, h) {
            // the eye's gaze: a thin flickering line from the blade to you while it watches
            if (h.t >= K.time) return;
            const A = T2.arms, s = A && A.swords.find(x => x.id === 'eye'); if (!s) return;
            const q = T2.aimAt(), [X0, Y0] = dm2Px(s.x, s.y, s.u), [X1, Y1] = dm2Px(q.x, q.y, 20);
            L.line(X0, Y0, X1, Y1, dm2A(DM2C.hot, 0.45 + 0.25 * Math.sin(h.t * 20)), 3, Math.floor(h.t * 30));
          } });
      }],
    ],
  },

  // 23. Coffin: driven down, a coffin of black walls closes round you. Inside, cuts come from every side, and then it
  // shuts. One way out: break the lid (the narrow end away from him) and leave by it
  coffin: {
    form: 3, dur: 4.2,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DM2_CATCH } },
      { t: 0.9, p: { hL: { f: 4, s: -6, u: 40 }, vy: 0, vp: 1.6, hR: { f: 4, s: 6, u: 38 }, wy: 0, wp: 1.5, lean: -0.14, head: -0.1 } },
      { t: 1.2, p: { hL: { f: 26, s: -2, u: -20 }, vy: 0, vp: -1.2, hR: { f: 24, s: 2, u: -20 }, wp: -1.2, lean: 0.4, head: 0.16 } },
      { t: 4.2, p: { form: true } },
    ],
    ev: [
      [0.02, T => dmCallL(T, 'coffin', { emerge: 0.42 })],
      [0.5, T => {
        const q = T.aimAt(), K = DM3.coffin; T.cof = { C: dmKeep({ x: q.x, y: q.y }), ang: Math.atan2(q.y - T.y, q.x - T.x) };
        T.fx.warn(dmLane(T.cof.C.x - Math.cos(T.cof.ang) * K.len, T.cof.C.y - Math.sin(T.cof.ang) * K.len, T.cof.ang, K.len * 2, K.wid * 2), 0.7, 'coffin');
      }],
      [1.2, T => {
        const K = DM3.coffin, C = T.cof.C, a = T.cof.ang, c = Math.cos(a), s = Math.sin(a), P = T.real ? G.player : null;
        dmSnd(T, 'dmStone'); dmSnd(T, 'dmClank'); dmShake(T, 8, 0.35);
        const w = dmHeld(T); if (w) T.arms.fly(w, { x: C.x - c * K.len, y: C.y - s * K.len, u: 0 }, 0.12, { then: w2 => dm3Stand(w2) });
        const loc = p => ({ u: (p.x - C.x) * c + (p.y - C.y) * s, v: -(p.x - C.x) * s + (p.y - C.y) * c });
        const inside = p => { const l = loc(p); return Math.abs(l.u) < K.len && Math.abs(l.v) < K.wid; };
        T.fx.addLive({ life: K.life, coffin: true, C, a, lid: K.lid, inn: !!P && inside(P),
          step(T2, dt, h) {
            if (!P || P.dead) return;
            const lidAt = { x: C.x + c * K.len, y: C.y + s * K.len };
            if (h.lid > 0 && h.t > 0.1 && dm3Swing(h, lidAt, 34)) { h.lid--; dmSnd(T2, h.lid ? 'dmClank' : 'dmStone'); T2.fx.spark({ ...lidAt, u: 30 }, h.lid ? 8 : 24, 1); if (!h.lid) T2.fx.burst(lidAt.x, lidAt.y, 6, 18, 1); }
            if (!h.inn) return;
            // the walls hold you in; once the lid is broken that end is open
            const l = loc(P), r = (P.r || 14), mu = K.len - r, mv = K.wid - r;
            if (!h.lid && l.u > mu - 4) { if (l.u > K.len + r) h.inn = false; else l.v = clamp(l.v, -mv, mv); }
            else { l.u = clamp(l.u, -mu, mu); l.v = clamp(l.v, -mv, mv); }
            P.x = C.x + l.u * c - l.v * s; P.y = C.y + l.u * s + l.v * c;
          },
          ground(L, T2, h) {
            // the coffin's outline in black stone, widest near the head end; the lid end cracks as it is struck
            const pt = (u, v) => dmScr(C.x + u * c - v * s, C.y + u * s + v * c), Lg = K.len, W = K.wid, k = Math.min(1, h.t * 6);
            const out = [[-Lg, -W * 0.7], [-Lg * 0.45, -W], [Lg, -W * 0.8], [Lg, W * 0.8], [-Lg * 0.45, W], [-Lg, W * 0.7]];
            for (let i = 0; i < out.length; i++) {
              if (i === 2 && !h.lid) continue;
              const A = pt(out[i][0] * k, out[i][1] * k), B = pt(out[(i + 1) % out.length][0] * k, out[(i + 1) % out.length][1] * k), lid = i === 2;
              for (let j = 0; j < 6; j++) L.line(A[0], A[1] - j, B[0], B[1] - j, j === 5 ? (lid ? DM2C.hot : DM2C.bone) : j === 4 ? DM2C.boneD : DM3C.void);
              if (lid && h.lid < K.lid) for (let n = 0; n < (K.lid - h.lid) * 3; n++) { const f = (n + 0.5) / ((K.lid - h.lid) * 3), x = Math.round(lerp(A[0], B[0], f)), y = Math.round(lerp(A[1], B[1], f)); L.line(x, y - 3, x + (n % 2 ? 2 : -2), y + 1, DM2C.hot); }
            }
          } });
        // the cuts from every side, then it shuts on whoever is still inside
        [0.55, 1.3, 2.05].forEach((at, i) => T.fx.after(at, () => {
          const b = a + Math.PI / 2 + (i - 1) * 0.7 + rand(-0.2, 0.2), off = rand(-30, 30);
          T.fx.warn(dmLane(C.x - Math.cos(b) * 200 - s * off, C.y - Math.sin(b) * 200 + c * off, b, 400, 48), 0.55, 'coffin', { then: () => { T.fx.line(C.x - Math.cos(b) * 160, C.y - Math.sin(b) * 160, C.x + Math.cos(b) * 160, C.y + Math.sin(b) * 160, 26, { w: 12, grow: 0.05 }); dmSnd(T, 'dmFlick', 0.5); } });
        }));
        T.fx.after(K.crush - 0.9, () => T.fx.warn(dmLane(C.x - c * K.len, C.y - s * K.len, a, K.len * 2, K.wid * 2), 0.9, 'coffinshut', { then: () => { dmSnd(T, 'dmStone'); dmShake(T, 10, 0.4); T.fx.burst(C.x, C.y, 8, 26, 1.2); } }));
      }],
      [3.6, T => { const s = T.arms && T.arms.swords.find(x => x.id === 'coffin'); if (s) T.arms.unmake(s, 0.6); }],
    ],
  },

  // 24. Grasp: the fingered blade stabs into your shadow and holds it; a red thread ties you to that spot. Go past its
  // length and it yanks you back, and he cuts there. Meanwhile he sends wide cuts through the circle: dodge inside it
  grasp: {
    form: 3, dur: 6.6,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DM2_CATCH } },
      { t: 0.75, p: { hL: { f: 4, s: -14, u: 30 }, vy: -0.4, vp: 1.4, twist: 0.4 } },
      { t: 0.95, p: { hL: { f: 26, s: -2, u: 0 }, vy: 0, vp: 0, twist: -0.3, lean: 0.24 } },
      ...[1.75, 2.95, 4.15].flatMap((t, i) => [{ t: t - 0.3, p: { twist: i % 2 ? -0.6 : 0.6, bR: { f: -2, s: 22, u: 24 }, xp: 1.2, bL: { f: -2, s: -22, u: 24 }, yp: 1.2 } }, { t, p: { twist: 0, lean: 0.24, bR: { f: 24, s: 8, u: -6 }, xp: -0.4, bL: { f: 24, s: -8, u: -6 }, yp: -0.4 } }]),
      { t: 6.6, p: { form: true } },
    ],
    ev: [
      [0.02, T => dmCallL(T, 'grasp', { emerge: 0.36 })],
      [0.55, T => { const q = T.aimAt(); T.anchor = dmKeep({ x: q.x, y: q.y }); T.fx.warn(dmCircle(T.anchor, 60), 0.4, 'graspstab'); }],
      [0.95, T => {
        const K = DM3.grasp, Q = T.anchor, P = T.real ? G.player : null, w = dmHeld(T);
        if (w) T.arms.fly(w, { ...Q, u: 0 }, 0.12, { then: w2 => dm3Stand(w2) });
        dmSnd(T, 'dmStab'); dmSnd(T, 'dmStill'); T.fx.burst(Q.x, Q.y, 4, 12, 0.8);
        T.fx.addLive({ life: K.life, fragile: true, tether: true, Q, rest: 0,
          step(T2, dt, h) {
            if (!P || P.dead) return;
            h.rest -= dt;
            const d = Math.hypot(P.x - Q.x, P.y - Q.y);
            if (d > K.len && h.rest <= 0) {
              // yanked back on the thread, and cut where it holds you
              h.rest = K.rest; dmSnd(T2, 'dmSnap'); dmSnd(T2, 'dmGrind', 0.6);
              T2.fx.addLive({ life: 0.22, step(T3, dt2, g) { const k = Math.min(1, dt2 / Math.max(dt2, g.life - g.t + dt2)); P.x = lerp(P.x, Q.x, k); P.y = lerp(P.y, Q.y, k); P.kx = P.ky = 0; } });
              T2.fx.warn(dmCircle(Q, 90), 0.5, 'graspcut', { then: () => { T2.fx.slash(Q.x, Q.y, 30, rand(TAU), 0, 90, { w: 24, life: 0.4, sweep: 0.2 }); T2.fx.ring(Q.x, Q.y, 10, 100, 0.3); dmSnd(T2, 'dmCut'); } });
            }
          },
          ground(L, T2, h) {
            // how far the thread reaches: a faint ring on the lake
            const [X, Y] = dmScr(Q.x, Q.y), r = K.len * ART_S, a = 0.65 * Math.min(1, h.t * 3) * Math.min(1, (h.life - h.t) * 2);
            for (let i = 0; i < 90; i++) { const t = i / 90 * TAU; if (i % 3) L.dot(Math.round(X + Math.cos(t) * r), Math.round(Y + Math.sin(t) * r * TILT), dm2A(DM3C.pale, a)); }
          },
          over(L, T2, h) {
            if (!P || P.dead) return;
            // the thread: slack and dark near the spot, bright and taut near its length
            const d = Math.hypot(P.x - Q.x, P.y - Q.y), taut = clamp(d / K.len, 0, 1), [X0, Y0] = dm2Px(Q.x, Q.y, 2), [X1, Y1] = dm2Px(P.x, P.y, 18), sag = (1 - taut) * 10;
            let px = X0, py = Y0;
            for (let i = 1; i <= 16; i++) { const f = i / 16, x = Math.round(lerp(X0, X1, f)), y = Math.round(lerp(Y0, Y1, f) + Math.sin(f * Math.PI) * sag); L.line(px, py, x, y, taut > 0.85 ? DM2C.hot : taut > 0.5 ? DM3C.pale : DM3C.steel); L.line(px, py + 1, x, y + 1, DM3C.void); px = x; py = y; }
          } });
      }],
      // wide cuts through the circle while it holds you
      ...[1.75, 2.95, 4.15].map(at => [at - 0.6, T => {
        const q = T.aimAt(), a = dmFaceTo(T, q) + rand(-0.15, 0.15), L = dmRun(T.x, T.y, a, 900, 74);
        T.fx.warn(L, 0.6, 'grasplane', { then: () => { T.fx.line(L.x, L.y, L.x + Math.cos(a) * L.len, L.y + Math.sin(a) * L.len, 30, { w: 22, grow: 0.06 }); dmSnd(T, 'dmLine', 0.5); } });
      }]),
      [6.0, T => { const s = T.arms && T.arms.swords.find(x => x.id === 'grasp'); if (s) T.arms.unmake(s); }],
    ],
  },

  // 25. Crown: raised high, it calls twelve swords down out of the sky; they stand in a ring round where he hangs.
  // While any of them stands he can't be hurt and heals a little. Each breaks to one blow
  crown: {
    form: 3, dur: 3.0,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DM2_CATCH } },
      { t: 0.8, p: { z: 60, hL: { f: 0, s: -6, u: 48 }, vy: 0, vp: 1.6, head: -0.3, spread: 1.3, lean: -0.1 }, mood: 'grin' },
      { t: 2.2, p: { z: 70 } },
      { t: 3.0, p: { form: true } },
    ],
    ev: [
      [0.02, T => dmCallL(T, 'crown', { emerge: 0.36 })],
      [0.9, T => {
        const K = DM3.crown, C = { x: T.x, y: T.y }, ids = ['needle', 'cleaver', 'saw', 'glass', 'fangs', 'flamberge', 'needle', 'cleaver', 'saw', 'glass', 'fangs', 'flamberge'], A = T.arms;
        dmSnd(T, 'dmBell'); dmSnd(T, 'dmStill');
        const spots = [...Array(K.n)].map((_, i) => dmKeep({ x: C.x + Math.cos(i / K.n * TAU) * K.r, y: C.y + Math.sin(i / K.n * TAU) * K.r }));
        T.fx.warn(spots.map(p => dmCircle(p, 34)), 0.6, 'crownfall', { then: () => { dmSnd(T, 'dmStone'); dmShake(T, 6, 0.3); } });
        const sw = spots.map((p, i) => { if (!A) return null; const w = A.put(ids[i], { x: p.x, y: p.y, u: 420 }, { x: 0, y: 0, u: -1 }); A.fly(w, { ...p, u: 0 }, 0.6, { then: w2 => dm3Stand(w2) }); return w; });
        const B = T.boss;
        T.fx.addLive({ life: K.life, crown: true, spots, sw, up: spots.map(() => true), healed: 0,
          step(T2, dt, h) {
            if (h.t < 0.6) return;
            spots.forEach((p, i) => { if (!h.up[i]) return; const g = h.g || (h.g = spots.map(() => ({}))); if (dm3Swing(g[i], p, 22)) { h.up[i] = false; dmSnd(T2, 'dmGlass', 0.6); T2.fx.spark({ ...p, u: 30 }, 14, 1); if (sw[i] && A) A.unmake(sw[i]); } });
            if (!h.up.some(Boolean)) { h.dead = true; dmSnd(T2, 'dmSnap'); return; }
            if (B && T2.real && h.healed < K.most) { const v = Math.min(K.heal * dt, K.most - h.healed); h.healed += v; B.hp = Math.min(B.maxHp, B.hp + B.maxHp * v); }
          },
          ground(L, T2, h) {
            // a gold ring joins the swords still standing
            if (h.t < 0.6) return;
            for (let i = 0; i < K.n; i++) { if (!h.up[i] || !h.up[(i + 1) % K.n]) continue; const [X0, Y0] = dmScr(spots[i].x, spots[i].y), [X1, Y1] = dmScr(spots[(i + 1) % K.n].x, spots[(i + 1) % K.n].y); L.line(X0, Y0, X1, Y1, dm2A(DM3C.gold, 0.5 + 0.2 * Math.sin(h.t * 4 + i)), 2, 0); }
          },
          over(L, T2, h) {
            // and a gold glint goes round him while he is shielded
            if (h.t < 0.6) return;
            const [X, Y] = dm2Px(T2.x, T2.y, (T2.z || 0) + 40);
            for (let i = 0; i < 6; i++) { const t = h.t * 2 + i / 6 * TAU; L.dot(Math.round(X + Math.cos(t) * 14), Math.round(Y + Math.sin(t) * 5), i % 2 ? DM3C.gold : DM3C.goldD); }
          } });
      }],
      [2.6, T => dmDone(T)],
    ],
  },

  // 26. Hollow: each cut leaves a tear in the air that pulls you toward it, and then slams shut. Walk against it
  hollow: {
    form: 3, dur: 4.6,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DM2_CATCH } },
      { t: 0.7, p: { twist: 0.7, hL: { f: -4, s: -22, u: 14 }, vy: -2.4, vp: 0.4 } },
      { t: 0.95, p: { twist: -0.7, lean: 0.24, hL: { f: 20, s: 18, u: 0 }, vy: 2.2, vp: 0 } },
      { t: 2.2, p: { twist: -0.6, hL: { f: -4, s: 20, u: 14 }, vy: 2.4, vp: 0.4 } },
      { t: 2.45, p: { twist: 0.7, lean: 0.24, hL: { f: 20, s: -18, u: 0 }, vy: -2.2, vp: 0 } },
      { t: 4.6, p: { form: true } },
    ],
    ev: [
      [0.02, T => dmCallL(T, 'hollow', { emerge: 0.34 })],
      ...[0.5, 2.0].map((at, i) => [at, T => {
        T.fx.warn(dmCone(T, 190, 1.6), 0.45, 'hollowcut', { then: () => {
          const K = DM3.hollow, a = T.dir, side = i ? -1 : 1, p = dmKeep({ x: T.x + Math.cos(a + side * 0.4) * 200, y: T.y + Math.sin(a + side * 0.4) * 200 });
          T.fx.slash(T.x, T.y, 40, a - side * 1.0, a + side * 1.0, 180, { w: 20, life: 0.4 }); dmSnd(T, 'dmCut'); dmSnd(T, 'dmTear', 0.7);
          if (T.arms) T.arms.tear({ ...p, u: 36 }, { ang: a + side * 0.6, len: 80, open: 0.2, shut: K.open, big: 1.7 });
          const P = T.real ? G.player : null;
          T.fx.addLive({ life: K.open + 0.1, fragile: true, p, hole: true, tick: 0,
            step(T2, dt, h) {
              if (P && !P.dead && h.t < K.open) {
                // the pull: strong close in, nothing past its reach
                const dx = p.x - P.x, dy = p.y - P.y, d = Math.hypot(dx, dy);
                if (d > 2 && d < K.reach) { const v = K.pull * (0.55 + 0.45 * (1 - d / K.reach)) * dt; P.x += dx / d * Math.min(v, d); P.y += dy / d * Math.min(v, d); }
              }
              if ((h.tick -= dt) <= 0) { h.tick = 0.45; h.got = new Set(); dmHit(T2, 'hollow', dmCircle(p, K.r), h, p); }
              if (Math.random() < dt * 40) T2.fx.spark({ x: p.x + rand(-120, 120), y: p.y + rand(-80, 80), u: rand(10, 60) }, 1, 0.4);
            },
            ground(L, T2, h) {
              // dust and light dragged in along the floor
              const [X, Y] = dmScr(p.x, p.y), a = Math.min(1, h.t * 3) * (h.t < K.open ? 1 : 0);
              for (let n = 0; n < 18; n++) { const t = n / 18 * TAU + h.t * 1.5, f = 1 - ((h.t * 0.9 + n * 0.37) % 1), r = (30 + f * 150) * ART_S; L.dot(Math.round(X + Math.cos(t) * r), Math.round(Y + Math.sin(t) * r * TILT), dm2A(n % 3 ? DM2C.deep : DM2C.red, a * (1 - f * 0.6))); }
            } });
          T.fx.after(K.open - 0.5, () => T.fx.warn(dmCircle(p, 120), 0.5, 'hollowshut', { then: () => { T.fx.ring(p.x, p.y, 120, 10, 0.3); dmShake(T, 7, 0.3); dmSnd(T, 'dmTearShut'); } }));
        } });
      }]),
      [4.0, T => dmDone(T)],
    ],
  },

  // 27. Pale Moon: he cuts the moon in two and the lake goes black. Only two strips of moonlight show the floor, and
  // his warnings can only be seen inside them. Stay in the light
  palemoon: {
    form: 3, dur: 7.6,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DM2_CATCH } },
      { t: 0.7, p: { z: 80, hL: { f: -2, s: -10, u: 44 }, vy: 0, vp: 1.6, lean: -0.2, spread: 1.3 } },
      { t: 0.95, p: { z: 90, hL: { f: 22, s: 4, u: -14 }, vy: 0, vp: -1.0, lean: 0.3 } },
      { t: 7.6, p: { form: true } },
    ],
    ev: [
      [0.02, T => dmCallL(T, 'moon', { emerge: 0.4 })],
      [0.95, T => {
        const K = DM3.moon, q = T.aimAt(), d = DM_SUN + Math.PI / 2, n = { x: -Math.sin(d), y: Math.cos(d) }, sd = Math.random() < 0.5 ? 1 : -1;
        dmSnd(T, 'dmMoon'); dmShake(T, 8, 0.5); if (T.real) G.flash = Math.max(G.flash || 0, 0.35);
        T.fx.slash(T.x, T.y, 200, Math.PI * 1.1, Math.PI * 1.9, 260, { w: 30, life: 0.6, col: 'pale' });
        // two strips of light, one each side of you, drifting apart and back
        T.fx.addLive({ life: K.life, dark: true, O: { x: q.x, y: q.y }, d, n, o: [-120 * sd, 150 * sd],
          step(T2, dt, h) { h.o[0] += Math.sin(h.t * 0.9) * K.drift * dt; h.o[1] -= Math.sin(h.t * 0.9) * K.drift * dt; },
          ground(L, T2, h) {
            const a = 0.94 * Math.min(1, h.t * 3) * Math.min(1, (h.life - h.t) * 2), D = 1500, W = K.w / 2, cd = Math.cos(h.d), sn = Math.sin(h.d);
            const o = [...h.o].sort((x, y) => x - y), cuts = [[-D, o[0] - W], [o[0] + W, o[1] - W], [o[1] + W, D]];
            const at = (al, ac) => dmScr(h.O.x + cd * al + h.n.x * ac, h.O.y + sn * al + h.n.y * ac);
            for (const [c0, c1] of cuts) if (c1 > c0) L.poly([at(-D, c0), at(D, c0), at(D, c1), at(-D, c1)], dm2A(DM3C.void, a));
            // the strips' edges, pale
            for (const c of o) for (const e of [c - W, c + W]) { const A = at(-D, e), B = at(D, e); L.line(A[0], A[1], B[0], B[1], dm2A(DM3C.pale, a * 0.25), 2, Math.floor(h.t * 8)); }
          } });
      }],
      // in the dark: cuts where you are, seen only in the light
      ...[0, 1, 2, 3, 4, 5].map(i => [1.5 + i * 0.85, T => {
        const q = T.aimAt(), p = dmKeep({ x: q.x + (q.vx || 0) * 0.35, y: q.y + (q.vy || 0) * 0.35 });
        if (i % 3 === 2) { const a = dmFaceTo(T, p), L = dmRun(T.x, T.y, a, 900, 60); T.fx.warn(L, 0.9, 'moonlit', { then: () => { T.fx.line(L.x, L.y, L.x + Math.cos(a) * L.len, L.y + Math.sin(a) * L.len, 30, { w: 16, grow: 0.05 }); dmSnd(T, 'dmLine', 0.5); } }); }
        else T.fx.warn(dmCircle(p, 84), 0.9, 'moonlit', { then: () => { T.fx.ring(p.x, p.y, 10, 90, 0.35, 'pale'); T.fx.slash(p.x, p.y, 4, rand(TAU), 0, 0, {}); dmSnd(T, 'dmCut', 0.6); } });
      }]),
      [7.2, T => dmDone(T)],
    ],
  },

  // 28. Unseen: there is no blade, only its shadow on the lake. No warnings at all: the shadow swings back, then
  // through, and whatever it passes over is cut. Four swings and a thrust
  unseen: {
    form: 3, dur: 6.4,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DM2_CATCH } },
      ...[1.4, 2.4, 3.4, 4.4].flatMap((t, i) => [{ t: t - 0.4, p: { twist: i % 2 ? -0.8 : 0.8, hL: { f: -4, s: i % 2 ? 22 : -22, u: 16 }, vy: i % 2 ? 2.4 : -2.4, vp: 0.3 } }, { t: t + 0.1, p: { twist: i % 2 ? 0.7 : -0.7, lean: 0.26, hL: { f: 20, s: i % 2 ? -18 : 18, u: 0 }, vy: i % 2 ? -2.2 : 2.2, vp: 0 } }]),
      { t: 5.2, p: { hL: { f: -6, s: -6, u: 10 }, vy: 0, vp: 0, lean: -0.1, twist: 0.3 } },
      { t: 5.65, p: { hL: { f: 30, s: -2, u: 0 }, lean: 0.4, twist: -0.1 } },
      { t: 6.4, p: { form: true } },
    ],
    ev: [
      [0.02, T => dmCallL(T, 'shade', { emerge: 0.3 })],
      [0.6, T => {
        const K = DM3.unseen;
        // each swing: [start, side]; the shadow creeps back for K.back seconds, then sweeps through in K.sweep
        T.fx.addLive({ life: 5.4, fragile: true, unseen: true, sw: [1.4, 2.4, 3.4, 4.4].map((t, i) => ({ t: t - 0.6 - K.back, side: i % 2 ? -1 : 1 })), cur: null,
          step(T2, dt, h) {
            const now = h.t, q = T2.aimAt();
            h.cur = null;
            for (const s of h.sw) {
              const k = now - s.t; if (k < 0 || k > K.back + K.sweep + 0.25) continue;
              if (s.aim === undefined) { s.aim = Math.atan2(q.y - T2.y, q.x - T2.x); s.o = { x: T2.x, y: T2.y }; s.got = new Set(); }
              const a0 = s.aim + s.side * 1.5, back = s.aim + s.side * 1.9, a1 = s.aim - s.side * 1.3;
              let a = k < K.back ? lerp(a0, back, smooth(k / K.back)) : k < K.back + K.sweep ? lerp(back, a1, (k - K.back) / K.sweep) : a1;
              if (k >= K.back && k < K.back + K.sweep + dt) { const p = s.last === undefined ? back : s.last, lo = Math.min(p, a), hi = Math.max(p, a); dmHit(T2, 'unseen', { k: 'cone', x: s.o.x, y: s.o.y, ang: (lo + hi) / 2, span: hi - lo + 0.12, r: K.len }, s, s.o); if (k - K.back < dt * 1.5) { dmSnd(T2, 'dmSpin', 0.5); } }
              s.last = a; h.cur = { o: s.o, a, len: K.len, hot: k >= K.back };
            }
            // the thrust: the shadow points at you, grows, and snaps forward
            const th = now - 4.45;
            if (th >= 0 && th < 1.0) {
              if (h.ta === undefined) { h.ta = Math.atan2(q.y - T2.y, q.x - T2.x); h.to = { x: T2.x, y: T2.y }; h.tg = new Set(); }
              const len = th < 0.6 ? lerp(120, 260, th / 0.6) : 620;
              if (th >= 0.6 && !h.thrust) { h.thrust = true; dmSnd(T2, 'dmLine'); T2.boss && T2.real && T2.boss.strike('unseenL', [dmLane(h.to.x, h.to.y, h.ta, 620, 50)], h.tg, h.to); }
              h.cur = { o: h.to, a: h.ta, len, hot: th >= 0.6 };
            }
          },
          ground(L, T2, h) {
            // only a shadow: a long dark blade shape on the lake (its edge goes faintly red as it cuts)
            const c = h.cur; if (!c) return;
            const ca = Math.cos(c.a), sa = Math.sin(c.a), nx = -sa, ny = ca, at = (f, w) => dmScr(c.o.x + ca * f + nx * w, c.o.y + sa * f + ny * w);
            const pts = [at(30, -10), at(c.len * 0.4, -26), at(c.len, 0), at(c.len * 0.4, 26), at(30, 10)];
            L.poly(pts, dm2A(DM3C.void, 0.72));
            if (c.hot) { const A = at(30, 0), B = at(c.len, 0); L.line(A[0], A[1], B[0], B[1], dm2A(DM2C.deep, 0.7)); }
          } });
      }],
      [6.0, T => dmDone(T)],
    ],
  },

  // 29. Hundred: a hundred small blades on one thread unwind into a spiral that fills the lake. It turns, so the gaps
  // between its turns move: move with a gap. Then it winds back in
  hundred: {
    form: 3, dur: 9.0,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DM2_CATCH } },
      { t: 0.8, p: { z: 70, hL: { f: 14, s: -18, u: 20 }, vy: -1.2, vp: 0.6, spread: 1.3, head: -0.2 } },
      ...dmBeats(0.8, 8.2, 0.9, 0.3),
      { t: 9.0, p: { form: true } },
    ],
    ev: [
      [0.02, T => dmCallL(T, 'hundred', { emerge: 0.4 })],
      [0.8, T => {
        const K = DM3.hundred, C = T.real ? { x: PIT.cx, y: PIT.cy } : { x: T.x, y: T.y }, Rm = T.real ? PIT.R - 20 : 520, b = K.pitch / TAU, sd = Math.random() < 0.5 ? 1 : -1;
        dmSnd(T, 'dmClank', 0.5); dmSnd(T, 'dmStill');
        const w = dmHeld(T); if (w) w.state = 'gone';
        // a point is on the thread if its distance out, less the spiral's at its angle, is near a whole number of turns
        const on = (h, x, y) => { const dx = x - C.x, dy = y - C.y, r = Math.hypot(dx, dy); if (r < 30 || r > h.ext) return false; const m = ((r - b * (Math.atan2(dy, dx) - h.rot)) % K.pitch + K.pitch * 4) % K.pitch; return Math.min(m, K.pitch - m) < K.w / 2; };
        T.fx.addLive({ life: K.life, fragile: true, spiral: true, C, rot: 0, ext: 0, cool: new Map(), on,
          step(T2, dt, h) {
            // 0-1 it shows faint; 1-2.6 it unwinds; to 6 it turns; then it winds back in
            h.rot += (h.t > 1 ? K.turn : 0) * sd * dt;
            h.ext = h.t < 1 ? Rm : h.t < 2.6 ? Rm * (h.t - 1) / 1.6 : h.t < 6.4 ? Rm : Rm * Math.max(0, 1 - (h.t - 6.4) / 1.6);
            if (h.t < 1 || !T2.real || !T2.boss) return;
            for (const e of [G.player, ...G.allies]) {
              if (!e || e.dead) continue;
              if ((h.cool.get(e) || 0) > h.t || !on(h, e.x, e.y)) continue;
              h.cool.set(e, h.t + 0.6); T2.boss.strike('hundred', [dmCircle(e, 4)], new Set(), { x: e.x, y: e.y });
            }
          },
          ground(L, T2, h) {
            // the thread and its blades; faint and dotted while it only shows where it will be
            const live = h.t >= 1, a = Math.min(1, h.t * 2) * Math.min(1, (h.life - h.t) * 3), n = Math.ceil(h.ext / b) ;
            let px = null, py = null, k = 0;
            for (let th = 30 / b; th <= n; th += 0.06) {
              const r = b * th; if (r > h.ext) break;
              const ang = th + h.rot, [X, Y] = dmScr(C.x + Math.cos(ang) * r, C.y + Math.sin(ang) * r);
              if (px !== null) L.line(px, py, X, Y, live ? dm2A(DM2C.red, a * 0.8) : dm2A(DM2C.deep, a * 0.5), live ? 0 : 2);
              if (live && k++ % 3 === 0) { const t2 = ang + Math.PI / 2, cx = Math.cos(t2) * 3, cy = Math.sin(t2) * 3 * TILT; L.line(X - Math.round(cx), Y - Math.round(cy) - 1, X + Math.round(cx), Y + Math.round(cy) - 1, dm2A(DM3C.steel, a)); L.dot(X, Y - 2, dm2A(DM2C.hot, a)); }
              px = X; py = Y;
            }
          } });
      }],
    ],
  },
};

for (const id in DM_SWORD_MOVES3) DM_ACTS[id] = DM_SWORD_MOVES3[id];
Object.assign(DMM, {
  watcher: { far: 700, link: 6.0 }, coffin: { far: 600, aim: 0.5, link: 3.8 }, grasp: { far: 600, aim: 0.5, link: 6.2 }, crown: { far: 2000, link: 2.6 },
  hollow: { far: 420, aim: 0.5, link: 4.2 }, palemoon: { far: 2000, link: 7.2 }, unseen: { far: 360, aim: 0.6, link: 6.0 }, hundred: { far: 2000, link: 8.6 },
});
for (const id in DM_SWORD_MOVES3) DMM[id].end = DM_ACTS[id].dur;
Object.assign(RANGES.demon, { watcher: 'any:14', coffin: 'mid', grasp: 'mid', crown: 'any:16', hollow: 'close', palemoon: 'any:18', unseen: 'close', hundred: 'any:20' });
// (the Crown is best followed by something to keep you busy among its swords; Grasp and Coffin hold you for what follows)
DM_FIGHT.acts[2].sets.push(['watcher'], ['coffin'], ['grasp'], ['crown'], ['hollow'], ['palemoon'], ['unseen'], ['hundred'],
  ['crown', 'eyes'], ['crown', 'unseen'], ['grasp', 'every'], ['coffin', 'four'], ['hollow', 'reflect'], ['palemoon', 'stop'], ['watcher', 'hollow']);
BOSSES.demon.lab.push('watcher', 'coffin', 'grasp', 'crown', 'hollow', 'palemoon', 'unseen', 'hundred');
Object.assign(VA_DEF.grasp, { move: 'A blade ending in long fingers: it stabs into your shadow and holds it on a red thread; go too far and it pulls you back into his cut' });
Object.assign(VA_DEF.crown, { move: 'Spikes all round its head: raised high, it calls twelve swords down round him; while one stands he cannot be hurt and heals' });
Object.assign(VA_DEF.moon, { move: 'White as the moon: he cuts the moon in two and the lake goes dark; his cuts only show in the two strips of moonlight' });
Object.assign(VA_DEF.shade, { move: 'There is no blade, only its shadow on the lake: no warning, only the shadow swinging back and through' });
Object.assign(VA_DEF.eye, { move: 'An eye in its guard watches you for four seconds; then the blade runs the path you took' });

// the Crown's shield: while one of its swords stands, nothing hurts him
{
  const take0 = Vorn.prototype.takeHit;
  Vorn.prototype.takeHit = function (dmg, src, opts = {}) {
    const F = this.body && this.body.fx;
    if (F && (F.live || []).some(h => h.crown && !h.dead && h.t >= 0.6)) {
      if (src === G.player && (this.clinkT || 0) < G.simTime) { this.clinkT = G.simTime + 0.15; Sfx.play('dmClank', 0.4); FX.ring(this.x, this.y, 10, 60, '#f0c45a', 0.25, 4); }
      return null;
    }
    return take0.call(this, dmg, src, opts);
  };
}

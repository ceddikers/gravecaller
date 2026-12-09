'use strict';
// The Ronin General's raid mechanics, played live (docs/plan/19 section 6 and 7; the rules are plan 18 section 5e: health
// gated, a clock you can see in the world, no text, can always be done solo, a huge hit on Normal):
//   the Seal Comes Down (form 1, 75%)  his seal hangs over the court on four ink cords, coming down; each cord is tied
//                                      at one of the corner ink wells. Cut all four (3 seconds of hitting each) and it
//                                      crashes onto him instead: 8 seconds on one knee, taking 50% more.
//   Dotting the Eyes (form 2, 40%)     he paints a dragon across the whole floor, tail to head; five vermilion knots are
//                                      stitched along it. Break them all (2 seconds of hitting each) before he dots the
//                                      eyes and the painting tears apart: 10 seconds down. The wet painting slows you.
// He can't be hurt in either. Blows on the anchors and knots come through the room (player kit strikeRoom, the
// boss's struck()), so any of the hunter's attacks count; shadows standing at one chip it too.

const RN_MECHS = [{ id: 'seal', act: 1, at: 0.75 }, { id: 'dot', act: 2, at: 0.4 }];
const RN_LIVE = {
  seal: { clock: 30, hits: 7, down: 8, high: 640, size: 190, shot: 4.2, fail: { share: 0.65, shove: 600, sure: true }, freeze: 2 },
  dot: { clock: 30, hits: 5, down: 10, shot: 4.8, slow: 0.6, fail: { share: 0.7, shove: 900, sure: true } },
};
// the dragon he paints: tail to head, winding over the whole court
const RN_DRAGON = [[230, 1280], [520, 1120], [880, 1250], [1290, 1130], [1380, 820], [1040, 640], [620, 720], [330, 560], [300, 300], [640, 200], [1000, 260], [1250, 380]];
const RN_KNOTS = [0.17, 0.34, 0.52, 0.69, 0.85];

// ---- his poses for them: writing in the air at the scroll; the blade planted, painting
{
  const WR = { ...RN_IDLE, crouch: 2.2, lean: -0.04, twist: 0.2, head: 0.2, hR: { f: 26, s: -8, u: 30 }, hL: { f: 2, s: -14, u: -6 }, wy: -0.2, wp: 0.55 };
  const PT = { ...RN_IDLE2, crouch: 5, lean: 0.16, head: -0.06, hR: { f: 14, s: 4, u: 0 }, hL: { f: 12, s: -4, u: 2 }, wy: 0, wp: -1.45 };
  Object.assign(RN_ACTS, {
    sealWrite: { form: 1, loop: 2.4, breathe: 0.3, keys: [{ t: 0, p: { ...WR } }, { t: 0.6, p: { ...WR, twist: -0.1, hR: { f: 26, s: 12, u: 28 } } }, { t: 1.2, p: { ...WR, hR: { f: 27, s: 2, u: 16 }, wp: 0.3 } },
      { t: 1.8, p: { ...WR, twist: 0.3, hR: { f: 24, s: -12, u: 24 } } }, { t: 2.4, p: { ...WR } }] },
    sealShot: { form: 1, dur: 0.8, keys: [{ t: 0, p: { ...WR } }, { t: 0.2, p: { ...RN_IDLE, twist: -0.4, turn: 0.3, hR: { f: 24, s: 14, u: 4 }, wy: 1, wp: 0 } }, { t: 0.8, p: { ...WR } }] },
    dotPaint: { form: 2, loop: 3, breathe: 0.3, keys: [{ t: 0, p: { ...PT } }, { t: 1.5, p: { ...PT, twist: 0.12, head: 0 } }, { t: 3, p: { ...PT } }] },
  });
}

// a smooth path through points (Catmull-Rom), every `step` along it, with how far along each point is
function rnPath(P, step = 14) {
  const pts = [];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)];
    const n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step);
    for (let j = 0; j < n; j++) {
      const t = j / n, t2 = t * t, t3 = t2 * t, f = (p0, p1, p2, p3) => 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
      pts.push({ x: f(a[0], b[0], c[0], d[0]), y: f(a[1], b[1], c[1], d[1]) });
    }
  }
  const e = P[P.length - 1]; pts.push({ x: e[0], y: e[1] });
  let s = 0; pts.forEach((p, i) => { if (i) s += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y); p.s = s; });
  pts.forEach(p => { p.f = p.s / s; });
  for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; pts[i].ang = Math.atan2(b.y - a.y, b.x - a.x); }
  return pts;
}

Object.assign(RoninGeneral.prototype, {
  startMech(id) {
    const B = this.body, f = B.fx;
    this.queue = []; this.move = null; this.check = null; f.disarm(); B.copies = [];
    this.mechId = id;
    const L = RN_LIVE[id];
    // he sinks into his own ink where he stands and comes up where the mechanic is his
    const at = id === 'seal' ? { x: 800, y: 150 } : { x: 800, y: 760 };
    f.wash(B.x, B.y, 30 * AU, { life: 2.4, grow: 9 }); f.wisp({ x: B.x, y: B.y, u: 40 }, 10); Sfx.play('rnSink');
    this.M = { id, t: 0, at, L, phase: 'sink', shotT: 2.5, shots: 0 };
    if (id === 'seal') Object.assign(this.M, { anchors: RN_WELLS.map(([x, y]) => ({ x, y, r: 60, hp: L.hits, max: L.hits, cut: false, hitT: 0, side: x < 800 ? 1 : -1 })), sc: { x: 800, y: 760 }, u: L.high });
    else {
      const path = rnPath(RN_DRAGON);
      Object.assign(this.M, { path, done: 0, knots: RN_KNOTS.map(k => { const p = path[Math.round(k * (path.length - 1))]; return { x: p.x, y: p.y, f: k, r: 46, hp: L.hits, max: L.hits, cut: false, hitT: 0 }; }) });
      this.M.saved = RnCourt.px.slice();
      this.M.ink = rnDragonInk(path);
      // the whole dragon sketched faintly on the floor in a broken pale wash, so it can be read before the brush gets there
      { const has = new Set(this.M.ink.px.map(q => q[2] * 8192 + q[1]));
        for (const q of this.M.ink.px) { const k = q[2] * 8192 + q[1], edge = !has.has(k - 1) || !has.has(k + 1) || !has.has(k - 8192) || !has.has(k + 8192);
          if (edge ? inoise2(52, q[1] / 3, q[2] / 3) > 0.3 : inoise2(53, q[1] / 2, q[2] / 2) > 0.8) RnCourt.dot(q[1], q[2], INK_C[edge ? 5 : 6]); } }
      RnCourt.show();
    }
    this.go('mech');
  },
  updateMech(dt) {
    const M = this.M, B = this.body, f = B.fx, P = G.player;
    if (!M) return;
    M.t += dt;
    if (M.phase === 'sink') {
      B.alpha = 1 - Math.min(3, Math.floor(M.t / 0.15)) / 4;
      if (M.t < 0.6) return;
      B.x = B.home.x = M.at.x; B.y = B.home.y = M.at.y; B.wTo = null;
      f.wash(B.x, B.y, 30 * AU, { life: 2.4, grow: 9 }); f.splash({ x: B.x, y: B.y, u: 4 }, 14, 0, Math.PI, 0.8);
      if (M.id === 'seal') this.play('sealWrite', -Math.PI / 2); else this.play('dotPaint', angTo(B, P));
      B.alpha = 1; M.phase = 'live'; M.t0 = M.t; Sfx.play('rnRise');
      return;
    }
    // shadows standing at an anchor or a knot chip at it too
    for (const q of M.anchors || M.knots || []) if (!q.cut) for (const a of G.allies) if (!a.dead && Math.hypot(a.x - q.x, a.y - q.y) < 90) q.hp -= 0.7 * dt;
    if (M.id === 'seal') this.tickSeal(dt); else this.tickDot(dt);
  },
  // what he can't take: a dull knock off him
  mechHit(dmg, src, opts) {
    if (src === G.player && (this.dullAt || 0) < G.simTime - 0.3) { this.dullAt = G.simTime; FX.bitBurst(this.x, this.y, 60, 3, { speed: 160, up: 120, life: 0.3, cols: ['#8a8794', '#4a4752'] }); Sfx.play('rnDull'); }
    return null;
  },
  // the hunter's blows on the room: on an anchor or a knot, they cut at it
  struck(shape, whole) {
    const M = this.state === 'mech' && this.M; if (!M || M.phase !== 'live' || M.over) return;
    for (const q of M.anchors || M.knots || []) if (!q.cut && Shape.hits(shape, q)) {
      q.hp -= whole ? 1 : 0.6; q.hitT = 0.18;
      FX.bitBurst(q.x, q.y, 14, 4, { speed: 200, up: 160, life: 0.35, cols: ['#c42e24', '#6a1414', '#0b0a0e'] });
      Sfx.play('rnCord');
    }
  },
  // he goes down for a while, taking more; or the fight goes on (the failure was the hit)
  mechEnd(won) {
    const L = RN_LIVE[this.mechId];
    (this.mechDone = this.mechDone || {})[this.mechId] = true;
    this.M = null; this.mechId = null; G.dragK = 1;
    if (won) { G.run.staggers++; G.run.mechs = (G.run.mechs || 0) + 1; feel(5, this); this.weak = true; this.knockDown(L.down); }
    else { this.endMove(); this.gapT = 1.0; }
  },
  // a hit that dashing can't slip
  mechFail(D) {
    const P = G.player; if (!P || P.dead) return;
    P.iframes = 0; P.dashI = 0;
    RN_BLOWS.mechFail = D; this.strike('mechFail', [rnCircle({ x: P.x, y: P.y }, 400)], new Set(), { x: P.x, y: P.y - 1 }, 'red');
    Cam.shake(12, 0.6);
  },

  // ============================================================ the Seal Comes Down
  tickSeal(dt) {
    const M = this.M, L = M.L, B = this.body, f = B.fx, P = G.player, k = M.t - M.t0;
    for (const q of M.anchors) {
      q.hitT = Math.max(0, q.hitT - dt);
      if (!q.cut && q.hp <= 0) {
        q.cut = true; Sfx.play('rnSnap'); feel(3, this);
        // the cord snaps: ink thrown off it all along its length
        const top = { x: M.sc.x, y: M.sc.y };
        for (let i = 1; i < 8; i++) { const p = { x: lerp(q.x, top.x, i / 8), y: lerp(q.y, top.y, i / 8), u: M.u * i / 8 }; f.splash(p, 3, rand(TAU), 1, 0.6); }
        // (no wash: grey ink over the well's black reads as blotches; the stake's foot throws drops instead)
        f.splash({ x: q.x, y: q.y, u: 4 }, 8, 0, Math.PI, 0.8);
      }
    }
    if (M.over) {
      M.ot += dt;
      if (M.over === 'won') {
        // it tips and crashes down on him
        const q = clamp(M.ot / 0.55, 0, 1), e = q * q;
        M.drawAt = { x: lerp(M.sc.x, B.x, e), y: lerp(M.sc.y, B.y + 10, e) }; M.u = lerp(M.u0, 0, e);
        if (q >= 1 && !M.landed) {
          M.landed = true; Sfx.play('rnSeal'); Sfx.play('rnCrash'); Cam.shake(14, 0.7); feel(6, this);
          f.seal({ x: B.x, y: B.y + 30 }, { size: 40, life: 4 }); rnBurst(f, { x: B.x, y: B.y }, 2.2);
          for (let i = 0; i < 16; i++) f.scrap({ x: B.x + rand(-80, 80), y: B.y + rand(-60, 60), u: 10 }, 1, 1);
        }
        if (M.ot > 1.0) this.mechEnd(true);
      } else {
        // it stamps the whole court: every bit of his ink goes off
        const q = clamp(M.ot / 0.4, 0, 1); M.u = lerp(M.u0, 0, q * q);
        if (q >= 1 && !M.landed) {
          M.landed = true; Sfx.play('rnSeal'); Sfx.play('rnCrash'); Cam.shake(16, 0.8);
          for (let i = 0; i < 24; i++) rnBurst(f, { x: rand(80, 1520), y: rand(80, 1420) }, 1);
          this.mechFail(L.fail);
          rnFreeze(true); f.after(L.freeze, () => rnFreeze(false));
        }
        if (M.ot > L.freeze + 0.6) { rnFreeze(false); this.mechEnd(false); }
      }
      return;
    }
    M.u = lerp(L.high, 30, clamp(k / L.clock, 0, 1));
    if (M.anchors.every(q => q.cut)) { M.over = 'won'; M.ot = 0; M.u0 = M.u; this.play('rest', angTo(B, M.sc)); Sfx.play('rnCreak'); return; }
    if (k >= L.clock) { M.over = 'fail'; M.ot = 0; M.u0 = M.u; return; }
    // every few seconds he turns from the scroll and sends a stroke at you
    if ((M.shotT -= dt) <= 0) {
      M.shotT = L.shot; M.shots++;
      this.play('sealShot', angTo(B, P));
      f.after(0.8, () => { if (this.M === M && !M.over) this.play('sealWrite', -Math.PI / 2); });
      if (M.shots % 2) {
        const a = angTo(B, P), len = Math.min(1500, dist(B, P) + 260), tip = B.tip();
        f.warn(rnLane(B.x, B.y, a, len, 56), 1.15, { blow: 'stride' });
        const pts = rnLine({ x: B.x + Math.cos(a) * 40, y: B.y + Math.sin(a) * 40 }, { x: B.x + Math.cos(a) * len, y: B.y + Math.sin(a) * len }, 16);
        f.stroke(pts, { w: 9, times: pts.map((_, j) => 0.2 + j / 16 * 0.9), hold: 0.5, dry: 0.9 }); f.splash(tip, 8, a, 0.6, 0.8);
      } else {
        for (let i = 0; i < 3; i++) { const q = { x: P.x + rand(-90, 90) + P.vx * 0.5, y: P.y + rand(-70, 70) + P.vy * 0.5 }; keepInRoom(q, 30); f.warn(rnCircle(q, 46), 1.3 + i * 0.25, { blow: 'rain' }); f.after(1.3 + i * 0.25 - 0.45, () => rnThrow(f, { x: q.x, y: q.y, u: 220 }, q, -60, 2.2)); }
      }
      Sfx.play('rnFlick');
    }
  },
});

// the hunter held still in the seal's ink
function rnFreeze(on) {
  const p = G.player; if (!p) return;
  if (on) { p.vx = p.vy = p.kx = p.ky = 0; p.buf = null; }
  G.lockInput = on || (G.boss && G.boss.state === 'dying');
}

Object.assign(RoninGeneral.prototype, {
  // ============================================================ Dotting the Eyes
  tickDot(dt) {
    const M = this.M, L = M.L, B = this.body, f = B.fx, P = G.player, k = M.t - M.t0, path = M.path, n = path.length;
    for (const q of M.knots) {
      q.hitT = Math.max(0, q.hitT - dt);
      if (!q.cut && q.hp <= 0) { q.cut = true; Sfx.play('rnSnap'); feel(3, this); f.splash({ x: q.x, y: q.y, u: 6 }, 12, 0, Math.PI, 0.9); f.scrap({ x: q.x, y: q.y, u: 6 }, 6, 0.8); }
    }
    if (M.over) {
      M.ot += dt;
      if (M.over === 'won') {
        // the painting tears along the broken knots, writhes, and rips into shreds of paper
        if (!M.torn) {
          M.torn = true; Sfx.play('rnTear'); Sfx.play('rnDragon'); Cam.shake(8, 0.5);
          for (let i = 0; i < M.done; i += 3) { const p = path[i]; f.scrap({ x: p.x, y: p.y, u: 4 }, 2, 1.2); }
          RnCourt.px.set(M.saved); RnCourt.show();
        }
        if (M.ot > 1.2) this.mechEnd(true);
      } else {
        // the eyes are dotted: the dragon tears up out of the floor and sweeps the whole court in one pass
        if (!M.risen) {
          M.risen = true; Sfx.play('rnDragon'); Cam.shake(14, 1.0);
          const head = path[n - 1];
          f.spirit(new RnDragonSpirit({ from: path[0], dir: path[0].ang, k: 3, path(s, t) { const q = Math.min(n - 1, Math.floor(t / 1.1 * (n - 1))); if (t > 1.3) return null; const p = path[q]; return { x: p.x, y: p.y, u: 30, jaw: 0.8 }; }, onPop: S => rnBurst(f, { x: S.hx, y: S.hy }, 2) }));
          f.after(0.6, () => { RnCourt.px.set(M.saved); RnCourt.show(); this.mechFail(L.fail); });
          M.head = head;
        }
        if (M.ot > 2.2) this.mechEnd(false);
      }
      G.dragK = 1;
      return;
    }
    // the painting: tail to head over the clock, written into the floor's own picture as it goes
    const want = Math.min(n, Math.floor(clamp(k / L.clock, 0, 1) * n));
    const wet = rnDragonReveal(M.ink, want / n, k); M.done = Math.max(M.done, want);
    if ((wet || want > M.done) && (M.showT = (M.showT || 0) + dt) > 0.06) { M.showT = 0; RnCourt.show(); }
    if (want < n && (M.dropT = (M.dropT || 0) - dt) <= 0) { M.dropT = 0.22; const p = path[want]; f.splash({ x: p.x, y: p.y, u: 3 }, 3, p.ang, 0.8, 0.5); }
    if (want < n && (M.brushT = (M.brushT || 0) - dt) <= 0) { M.brushT = 1.5; Sfx.play('rnBrush'); }
    if (M.knots.every(q => q.cut)) { M.over = 'won'; M.ot = 0; return; }
    if (k >= L.clock) { M.over = 'fail'; M.ot = 0; for (const e of [-1, 1]) { const h = path[n - 1], c = Math.cos(h.ang), s = Math.sin(h.ang), [X, Y] = rnArt(h.x - s * e * 26 + c * 12, h.y + c * e * 26 + s * 12).map(Math.round); for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j * 1.6 <= 10) RnCourt.dot(X + i, Y + j, INK_V[1]); } RnCourt.show(); Sfx.play('rnSeal'); return; }
    // the wet painting slows the hunter
    let on = false; for (let i = 0; i < M.done; i += 2) { const p = path[i]; if (Math.hypot(p.x - P.x, p.y - P.y) < rnDragonW(p.f) + 10) { on = true; break; } }
    G.dragK = on ? L.slow : 1;
    // the stances keep coming: a crane falling on you, or the tiger down the dragon's body
    if ((M.shotT -= dt) <= 0) {
      M.shotT = L.shot; M.shots++;
      const tip = B.tip();
      if (M.shots % 2) {
        const s = { x: P.x + P.vx * 0.6, y: P.y + P.vy * 0.6 }; keepInRoom(s, 40);
        f.warn(rnCircle(s, 72), 1.7, { blow: 'crane' });
        f.spirit(new RnCraneSpirit({ from: { ...tip, u: Math.max(40, tip.u) }, spot: s, a: angTo(B, s), hit: 1.7, climb: 0.7, high: 150, seed: M.shots }));
        Sfx.play('rnCrane');
      } else {
        // along the painted body, through the part of it nearest the hunter
        let best = 0, bd = 1e9; for (let i = 0; i < M.done; i += 4) { const d = Math.hypot(path[i].x - P.x, path[i].y - P.y); if (d < bd) { bd = d; best = i; } }
        const a0 = path[Math.max(0, best - 30)], a1 = path[Math.min(M.done - 1 > 0 ? M.done - 1 : 0, best + 30)] || path[best];
        const ang = Math.atan2(P.y - a0.y, P.x - a0.x), len = Math.max(400, Math.hypot(P.x - a0.x, P.y - a0.y) + 300), e = { x: a0.x + Math.cos(ang) * len, y: a0.y + Math.sin(ang) * len }; keepInRoom(e, 30);
        f.warn(rnLane(a0.x, a0.y, ang, Math.hypot(e.x - a0.x, e.y - a0.y), 70), 1.5, { blow: 'tiger' });
        f.beast({ x: a0.x, y: a0.y, u: 0, a: ang, form: 0.4, run: 0.9, sp: 520, gather: 0.05, leap: 0.3, high: 40, to: e, scale: 1.8 });
        Sfx.play('rnTiger'); void a1;
      }
    }
  },
});
// the dragon's width along its length: a thin tail, thick body, a neck, a big head
function rnDragonW(f) { return f < 0.15 ? 10 + f / 0.15 * 22 : f < 0.8 ? 32 + Math.sin((f - 0.15) / 0.65 * Math.PI) * 10 : f < 0.92 ? 30 : 30 + (f - 0.92) / 0.08 * 18; }
// The painted dragon, in his ink (ronin-ink.js tones): painted pixel by pixel round its path, the way a big brush
// would lay it. The body is solid wet black with an uneven edge and grey bleeding into the paper in patches; the
// brush runs dry toward the tail and at the edges, leaving streaks of paper along its length (never in a repeating
// pattern); a few loose scales in a lighter wash; a big round head with a slit of a mouth and two empty eyes (bare
// paper: dotting them is what wakes it); spines swept back off its back, bent legs with claws, horns, a mane and long
// whiskers, all as solid tapering ink. Built once when the mechanic starts, as a list of pixels each with the moment
// the painting reaches it; rnDragonReveal lays them tail to head.
function rnDragonInk(path) {
  const n = path.length, S = ART_S, TS = TILT * ART_S, buf = new Map(), key = (X, Y) => Y * 8192 + X;
  const put = (X, Y, f, lv) => { const k = key(X, Y), o = buf.get(k); if (!o || lv < o[1] || (lv === o[1] && f < o[0])) buf.set(k, [f, lv]); };
  const hole = new Set(), R = irng(9137);
  // the path, finer, with its length
  const P = []; for (let i = 0; i < n - 1; i++) { const a = path[i], b = path[i + 1], d = Math.hypot(b.x - a.x, b.y - a.y), m = Math.max(1, Math.ceil(d / 3)); for (let k = 0; k < m; k++) { const t = k / m; P.push({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), f: lerp(a.f, b.f, t), ang: b.ang }); } }
  P.push({ ...path[n - 1] }); let len = 0; P.forEach((p, i) => { if (i) len += Math.hypot(p.x - P[i - 1].x, p.y - P[i - 1].y); p.s = len; });
  const W = f => (f < 0.04 ? 3 + f / 0.04 * 9 : rnDragonW(f) * 1.35);
  // the eyes and the mouth, near the head
  const h = P[P.length - 1], hc = Math.cos(h.ang), hs = Math.sin(h.ang), eyes = [-1, 1].map(e => ({ x: h.x - hs * e * 26 + hc * 12, y: h.y + hc * e * 26 + hs * 12 }));
  // nearest point on the path for every pixel round it: along s, across v (signed), and how far along (f)
  const near = new Map();
  for (let i = 0; i < P.length; i++) {
    const p = P[i], w = W(p.f) + 8, c = Math.cos(p.ang), sn = Math.sin(p.ang), last = i === P.length - 1, rr = last ? w + 30 : w;
    for (let Y = Math.floor((p.y - rr) * TS); Y <= Math.ceil((p.y + rr) * TS); Y++) for (let X = Math.floor((p.x - rr) * S); X <= Math.ceil((p.x + rr) * S); X++) {
      const dx = X / S - p.x, dy = Y / TS - p.y, al = dx * c + dy * sn; let v = -dx * sn + dy * c;
      if (!last && Math.abs(al) > 2.2) continue;
      if (last && al > 0) v = Math.sign(v || 1) * Math.hypot(al, v * 0.85); else if (last && al < -2.2) continue;
      const k = key(X, Y), o = near.get(k); if (!o || Math.abs(v) < Math.abs(o.v)) near.set(k, { X, Y, v, s: p.s + (last ? Math.max(0, al) : 0), f: p.f, ny: c, i });
    }
  }
  for (const q of near.values()) {
    const { X, Y, v, s, f } = q, x = X / S, y = Y / TS;
    if (eyes.some(e => Math.hypot(x - e.x, y - e.y) < 6.5)) continue;   // the empty eyes
    if (f > 0.985 && Math.abs(v) < 1.6 && q.i > P.length - 6) continue;  // the mouth
    const we = W(f) * (1 + 0.1 * (inoise1(41, s / 70) - 0.5)) + (inoise2(42, s / 5, v > 0 ? 1 : 3) - 0.5) * 4, a = Math.abs(v), qv = a / we;
    if (qv > 1) { if (qv < 1 + 3.5 / we && inoise2(43, s / 9, v / 4) > 0.5) put(X, Y, f, 5); continue; }
    // the brush running dry: streaks of paper along the body, more toward the tail and the edges
    const dry = 0.08 + 0.75 * Math.pow(1 - f, 2.2) + 0.45 * Math.pow(qv, 4), st = inoise2(44, v * 0.55, s / 46) * 0.75 + inoise2(45, v * 1.3, s / 15) * 0.25;
    if (st < dry * 0.6) continue;
    let lv = st < dry * 0.6 + 0.05 ? 3 : 0;
    if (!lv && inoise2(46, s / 26, v / 9) > 0.74) lv = 1;
    // a few loose scales: lighter crescents opening toward the head, dropped here and there
    if (!lv && f > 0.12 && f < 0.9 && qv < 0.78) {
      const row = Math.floor((v / we + 1) * 2.4), cs = 15, u = s / cs + (row % 2) * 0.5, cu = Math.floor(u), hsh = ihash(cu, row, 47);
      if (hsh > 0.45) { const fx = (u - cu) * cs, fy = ((v / we + 1) * 2.4 - row - 0.5) * (we / 2.4), dd = Math.hypot(fx - 2, fy) - (6 + hsh * 3); if (Math.abs(dd) < 0.9 && fx > 1.5) lv = 2; }
    }
    // the wet shine, in patches on its upper side
    if (!lv && v * q.ny < 0 && qv > 0.25 && qv < 0.62 && inoise2(48, s / 18, v / 6) > 0.7) lv = 3;
    put(X, Y, f + 0.011 * qv * qv + (inoise2(51, X / 4, Y / 4) - 0.5) * 0.004, lv);
  }
  // solid tapering ink along a curve (spines, legs, claws, horns, mane, whiskers): w0 at the root to w1 at the tip
  const taper = (pts, w0, w1, f, dryTip = 0.3) => {
    let L = 0; const seg = []; for (let k = 1; k < pts.length; k++) { const d = Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y); seg.push(d); L += d; }
    let acc = 0;
    for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k], m = Math.max(1, Math.ceil(seg[k - 1] / 0.8));
      for (let j = 0; j < m; j++) { const t = (acc + seg[k - 1] * j / m) / (L || 1), cx = lerp(a.x, b.x, j / m), cy = lerp(a.y, b.y, j / m), r = lerp(w0, w1, Math.pow(t, 0.8)) / 2;
        for (let Y = Math.floor((cy - r - 1) * TS); Y <= Math.ceil((cy + r + 1) * TS); Y++) for (let X = Math.floor((cx - r - 1) * S); X <= Math.ceil((cx + r + 1) * S); X++) {
          const d = Math.hypot(X / S - cx, Y / TS - cy); if (d > r + 0.3) continue;
          if (t > 1 - dryTip && inoise2(49, X / 1.5, Y / 1.5) < (t - 1 + dryTip) / dryTip * 0.7) continue;
          put(X, Y, f, d > r - 0.6 && r > 2 && inoise2(50, X / 3, Y / 3) > 0.6 ? 1 : 0);
        } }
      acc += seg[k - 1]; }
  };
  const at = f => { const q = clamp(f, 0, 1) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(q)); return P[i]; };
  const frame = p => [Math.cos(p.ang), Math.sin(p.ang), -Math.sin(p.ang), Math.cos(p.ang)];
  // spines off its back, swept toward the tail, longest over the shoulders
  for (let f = 0.08; f < 0.9; f += 0.028 + R() * 0.014) {
    const p = at(f), [c, sn, nx, ny] = frame(p), w = W(f), L = (34 + 52 * Math.sin(f * Math.PI)) * (0.75 + R() * 0.5);
    const b = { x: p.x + nx * w * 0.75, y: p.y + ny * w * 0.75 }, pt = (k, side) => ({ x: b.x + nx * L * side - c * L * k, y: b.y + ny * L * side - sn * L * k });
    taper([b, pt(0.35, 0.45), pt(0.9, 0.7), pt(1.25, 0.72)], 22 * (0.8 + R() * 0.4), 0.6, f);
  }
  // four bent legs off its belly, three claws each
  for (const [f, fw] of [[0.3, 1], [0.42, -1], [0.66, 1], [0.78, -1]]) {
    const p = at(f), [c, sn, nx, ny] = frame(p), w = W(f), hip = { x: p.x - nx * w * 0.6, y: p.y - ny * w * 0.6 };
    const knee = { x: hip.x - nx * 62 + c * 30 * fw, y: hip.y - ny * 62 + sn * 30 * fw }, foot = { x: knee.x - nx * 34 - c * 34 * fw, y: knee.y - ny * 34 - sn * 34 * fw };
    taper([hip, { x: lerp(hip.x, knee.x, 0.5) - c * 6 * fw, y: lerp(hip.y, knee.y, 0.5) - sn * 6 * fw }, knee, foot], 26, 12, f, 0.05);
    const ga = Math.atan2(foot.y - knee.y, foot.x - knee.x);
    for (const k of [-1, 0, 1]) { const a = ga + k * 0.6, m = { x: foot.x + Math.cos(a) * 14, y: foot.y + Math.sin(a) * 14 }, e = { x: m.x + Math.cos(a + 0.7 * fw) * 12, y: m.y + Math.sin(a + 0.7 * fw) * 12 }; taper([foot, m, e], 7, 0.5, f + 0.01, 0.1); }
  }
  // the head: horns and a mane swept back, two long whiskers curling ahead
  const H = (fw, sd) => ({ x: h.x + hc * fw - hs * sd, y: h.y + hs * fw + hc * sd });
  for (const sd of [-1, 1]) {
    taper([H(-12, sd * 22), H(-60, sd * 44), H(-120, sd * 50), H(-170, sd * 78)], 11, 1, 1, 0.2);
    for (let k = 0; k < 4; k++) taper([H(-26 - k * 18, sd * 30), H(-70 - k * 22, sd * (64 + k * 10)), H(-110 - k * 24, sd * (70 + k * 22))], 14 - k, 0.5, 0.99, 0.45);
    const wh = []; for (let k = 0; k <= 16; k++) { const t = k / 16; wh.push(H(44 + t * 230, sd * (16 + t * 50 + Math.sin(t * 5.5) * 34))); }
    taper(wh, 5, 0.6, 1, 0.3);
  }
  // ink flung off the brush: drops beside the body, each with a few small satellites, landing as the brush passes
  for (let k = 0; k < 90; k++) {
    const f0 = 0.03 + R() * 0.95, p = at(f0), [c, sn, nx, ny] = frame(p), sd = R() < 0.5 ? -1 : 1, dd = W(f0) * (1.05 + R() * 0.7) + R() * R() * 60, al = (R() - 0.3) * 30;
    const cx = (p.x + nx * sd * dd + c * al) * S, cy = (p.y + ny * sd * dd + sn * al) * TS, rp = 0.6 + R() * R() * 2.6, lag = 0.004 + dd / 4000;
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j <= rp * rp) put(Math.round(cx) + i, Math.round(cy) + j, f0 + lag, rp > 1.6 ? 0 : 1);
    for (let m = 0; m < 3; m++) if (R() < 0.6) put(Math.round(cx + (c * 6 + (R() - 0.5) * 8) * (m + 1) * 0.7), Math.round(cy + (sn * 6 + (R() - 0.5) * 8) * (m + 1) * 0.5), f0 + lag + 0.002, 2);
  }
  // every pixel with the moment the painting reaches it (0..1 of the clock)
  const out = [];
  for (const [k, [f, lv]] of buf) out.push([f, k % 8192, Math.floor(k / 8192), INK_C[Math.min(lv, RN_FLOOR_TOP)], INK_C[Math.min(lv + 3, RN_FLOOR_TOP)], INK_C[Math.min(lv + 1, RN_FLOOR_TOP)]]);
  out.sort((p, q) => p[0] - q[0]);
  return { px: out, i: 0 };
}
// lay the painting up to fraction f of its length
// lay the painting up to fraction f of its length at time now: fresh ink lands pale, darkens, and soaks in to its tone
// over about half a second, so the brush leaves a wet edge behind it. Returns whether any ink is still wet.
function rnDragonReveal(K, f, now) {
  const P = K.px, Wt = K.wet || (K.wet = []);
  while (K.i < P.length && P[K.i][0] <= f) { const q = P[K.i]; RnCourt.dot(q[1], q[2], q[4]); Wt.push([now, K.i, 0]); K.i++; }
  let j = 0;
  for (const w of Wt) { const age = now - w[0], q = P[w[1]];
    if (age > 0.55) { RnCourt.dot(q[1], q[2], q[3]); continue; }
    if (age > 0.18 && !w[2]) { w[2] = 1; RnCourt.dot(q[1], q[2], q[5]); }
    Wt[j++] = w; }
  Wt.length = j; return j > 0;
}

// ---------------------------------------------------------------- drawing the mechanics
Object.assign(RoninGeneral.prototype, {
  drawMechGround(g) {
    const M = this.state === 'mech' && this.M; if (!M || M.phase !== 'live') return;
    const L = PixLayer.begin(g);
    if (M.id === 'seal') {
      // the seal's shadow on the gravel: soft and wide while it hangs high, darker and sharper as it comes down
      // (see-through ink in six even steps, no dither)
      const at = M.drawAt || M.sc, h = RN_LIVE.seal.size / 2, dk = 1 - M.u / RN_LIVE.seal.high;
      const [X0, Y0] = rnScr(at.x - h, at.y - h), [X1, Y1] = rnScr(at.x + h, at.y + h), bl = lerp(22, 3, dk), cr = 6, top = lerp(0.16, 0.5, dk);
      const mx = (X0 + X1) / 2, my = (Y0 + Y1) / 2, hx = (X1 - X0) / 2 - cr, hy = (Y1 - Y0) / 2 - cr;
      for (let Y = Math.round(Y0 - bl); Y <= Y1 + bl; Y++) for (let X = Math.round(X0 - bl); X <= X1 + bl; X++) {
        const qx = Math.max(Math.abs(X - mx) - hx, 0), qy = Math.max(Math.abs(Y - my) - hy, 0), sdf = Math.hypot(qx, qy) - cr;
        const a = top * smooth(clamp(0.5 - sdf / (bl * 2), 0, 1)), st = Math.round(a / top * 6) / 6 * top;
        if (st > 0.01) L.dot(X, Y, rnPx([11, 10, 14], st));
      }
      // the anchors: a vermilion knot on an iron ring at each well's rim
      for (const q of M.anchors) rnStakeDraw(L, q, M.t - M.t0);
    } else for (const q of M.knots) rnKnotDraw(L, q, M.t - M.t0);
    L.end();
  },
  drawMechOver(g) {
    const M = this.state === 'mech' && this.M; if (!M || M.phase !== 'live' || M.id !== 'seal') return;
    const L = PixLayer.begin(g), at = M.drawAt || M.sc, h = RN_LIVE.seal.size / 2, u = M.u;
    // the cords: from the block's four corners down to the anchors, sagging a little
    const corners = [[-h, -h], [h, -h], [-h, h], [h, h]];
    M.anchors.forEach((q, i) => {
      if (q.cut) return;
      const [cx, cy] = corners[i], a = rnScr(at.x + cx * 0.8, at.y + cy * 0.8, u + 40), b = rnScr(q.x, q.y, RN_STAKE_KNOT * rnStakeUp(M.t - M.t0)), sh = q.hitT > 0 ? Math.round(Math.sin(q.hitT * 90) * 2) : 0;
      const N = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]));
      for (let j = 0; j <= N; j++) { const t = j / N, X = Math.round(lerp(a[0], b[0], t) + sh * t), Y = Math.round(lerp(a[1], b[1], t) + Math.sin(t * Math.PI) * 10); L.dot(X, Y, INK_C[0]); L.dot(X + 1, Y, INK_C[1]); }
    });
    // the block: a vermilion seal stone, its carved face down. Seen from above: its top with chamfered, lit edges and
    // smooth patches of grain, the glyph cut into it (grooves dark, their lower lips caught by the light), a round
    // stone knob in the middle with a black cord tied round it; below, its front face, darker, worn in vertical streaks
    const [X0, Y0] = rnScr(at.x - h, at.y - h, u + 70), [X1, Y1] = rnScr(at.x + h, at.y + h, u + 70), [, Yb] = rnScr(at.x + h, at.y + h, u);
    const x0 = Math.round(X0), x1 = Math.round(X1), top = Math.round(Y0), mid = Math.round(Y1), bot = Math.round(Yb), ch = 3;
    const VS = ['#f07a58', '#e0553a', '#c42e24', '#a42420', '#8e2019', '#6a1414', '#3a0a0c'].map(inkPack);
    for (let Y = top; Y <= bot; Y++) {
      const face = Y > mid, cut = face ? Math.max(0, ch - (bot - Y)) : Math.max(0, ch - (Y - top), ch - (mid - Y) - 1, 0);
      for (let X = x0 + cut; X <= x1 - cut; X++) {
        const gr = inoise2(61, X / 5, Y / 4) * 0.7 + inoise2(62, X / 14, Y / 9) * 0.3;
        let c;
        if (face) {
          const k = (Y - mid) / Math.max(1, bot - mid), st = inoise2(63, X / 1.6, Y / 18);
          c = Y === mid + 1 ? 2 : k > 0.85 ? 6 : st > 0.68 ? 5 : 4;
          if (X === x0 + cut) c = 3; if (X === x1 - cut) c = 6;
        } else {
          const edgeL = X - x0 - cut < 1 || Y - top < 1, edgeR = x1 - cut - X < 1 || mid - Y < 1;
          c = edgeL ? 0 : edgeR ? 3 : inoise2(64, X / 11, Y / 8) > 0.68 ? 1 : 2;
          if (!edgeL && !edgeR && (X - x0 < ch + 2 || Y - top < ch)) c = Math.min(c, 1);
        }
        L.dot(X, Y, VS[c]);
      }
    }
    // the glyph cut into its top: each cell of it a groove (whole blocks, joined), dark, its lower lip lit
    const n = 16, G2 = this.sealGlyph || (this.sealGlyph = inkGlyph(4242, n)), gx0 = x0 + ch + 3, gy0 = top + ch + 2, cw = (x1 - x0 - (ch + 3) * 2) / n, chh = (mid - top - (ch + 2) * 2) / n;
    for (let gy = 0; gy < n; gy++) for (let gx = 0; gx < n; gx++) if (G2[gy * n + gx]) {
      const ax = Math.round(gx0 + gx * cw), bx = Math.round(gx0 + (gx + 1) * cw), ay = Math.round(gy0 + gy * chh), by = Math.round(gy0 + (gy + 1) * chh);
      const open = gy === 0 || !G2[(gy - 1) * n + gx];
      for (let Y = ay; Y < by; Y++) L.row(ax, Y, bx - ax, VS[Y === ay && open ? 6 : 5]);
      if (gy === n - 1 || !G2[(gy + 1) * n + gx]) L.row(ax, by, bx - ax, VS[0]);
    }
    // the knob: a stone dome lit from the upper left, its shadow on the top, a black cord tied round its neck
    const kx = Math.round((x0 + x1) / 2), kr = Math.max(5, Math.round((x1 - x0) * 0.13)), kh = Math.round(kr * 1.1), kyb = Math.round((top + mid) / 2) + Math.round(kr * 0.3);
    for (let i = -kr - 1; i <= kr + 2; i++) { const w = Math.sqrt(Math.max(0, 1 - (i / (kr + 2)) ** 2)); for (let j = 0; j <= Math.round(w * 3); j++) L.dot(kx + i + 1, kyb + j, VS[5]); }
    for (let j = -kh * 2; j <= 0; j++) for (let i = -kr; i <= kr; i++) {
      const ex = i / kr, ey = (j + kh) / kh, e = ex * ex + ey * ey; if (e > 1) continue;
      const lit = -(ex * 0.6 + ey * 0.8) + (1 - e) * 0.5;
      L.dot(kx + i, kyb + j, VS[lit > 0.75 ? 0 : lit > 0.3 ? 1 : lit > -0.15 ? 2 : lit > -0.5 ? 3 : 4]);
    }
    const cy0 = kyb - Math.round(kh * 0.35);
    for (let i = -kr; i <= kr; i++) { const dy = Math.round(Math.sqrt(Math.max(0, 1 - (i / kr) ** 2)) * 1.5); L.dot(kx + i, cy0 + dy, INK_C[i < 0 ? 2 : 0]); L.dot(kx + i, cy0 + dy + 1, INK_C[1]); }
    for (let t = 0; t < kr + 6; t++) { L.dot(kx + kr - 1 + Math.round(t * 0.7), cy0 + 2 + t, INK_C[t % 3 ? 1 : 0]); L.dot(kx + kr + 2 + Math.round(t * 0.4), cy0 + 2 + Math.round(t * 0.85), INK_C[0]); }
    L.dot(kx + kr + Math.round((kr + 5) * 0.7), cy0 + kr + 8, INK_C[2]);
    L.end();
  },
});
const RN_BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// The anchors (the Seal Comes Down): an iron mooring stake that rises out of the middle of each ink well as the
// mechanic starts, ink running off it, rings spreading on the ink round its foot. The vermilion cord is wound round its
// neck under an iron ring and knotted on the side toward the block, two tasselled ends hanging. Each blow frays it: the
// windings come loose one by one and fibres stick out; it shakes when it's hit (no flashing). Cut, a frayed stub
// hangs from the ring.
const RN_STAKE = 44, RN_STAKE_KNOT = 36;   // its height and where the cord is wound (ground units)
const RN_IRON = ['#121217', '#1d1d24', '#2b2b34', '#3e3e4a', '#5a5a68', '#7c7c8a'].map(inkPack);
const rnStakeUp = t => smooth(clamp((t - 0.2) / 0.9, 0, 1));
function rnStakeDraw(L, q, t) {
  const up = rnStakeUp(t), sh = q.hitT > 0 ? Math.round(Math.sin(q.hitT * 90) * 2) : 0;
  const [bx, by] = rnScr(q.x, q.y, 0).map(Math.round), [, ty] = rnScr(q.x, q.y, RN_STAKE * up).map(Math.round), [, ky] = rnScr(q.x, q.y, RN_STAKE_KNOT * up).map(Math.round);
  // rings on the ink round its foot, spreading and fading (pale ink so they read on the black)
  for (let k = 0; k < 2; k++) {
    const f = ((t * 0.55 + k * 0.5) % 1), rx = 4 + f * 16, ry = rx * 0.45, a = (1 - f) * 0.55 * (up > 0 ? 1 : 0);
    for (let i = 0; i < 40; i++) { const an = i / 40 * TAU; if (Math.sin(an * 3 + k) < -0.5) continue; L.dot(Math.round(bx + Math.cos(an) * rx), Math.round(by + Math.sin(an) * ry), rnPx([140, 136, 150], a)); }
  }
  if (up <= 0) return;
  const X = bx + sh;
  // the shaft: tapered, lit from the left, wet near its foot
  for (let Y = ty + 2; Y <= by; Y++) {
    const f = (Y - ty) / Math.max(1, by - ty), w = f < 0.15 ? 2 : 3;
    L.row(X - w, Y, w * 2 + 1, RN_IRON[1]); L.dot(X - w, Y, RN_IRON[f > 0.8 ? 2 : 4]); L.dot(X - w + 1, Y, RN_IRON[3]); L.dot(X + w, Y, RN_IRON[0]);
    if (f > 0.75 && (Y + X) % 3 === 0) L.dot(X + 1, Y, INK_C[0]);
  }
  // the cap and the iron ring above the windings
  L.row(X - 3, ty, 7, RN_IRON[2]); L.row(X - 3, ty + 1, 7, RN_IRON[1]); L.row(X - 2, ty - 1, 5, RN_IRON[4]);
  for (let i = 0; i < 24; i++) { const an = i / 24 * TAU, rx = X + Math.round(Math.cos(an) * 5), ry = ty + 4 + Math.round(Math.sin(an) * 2.4); if (Math.sin(an) > -0.2 || Math.abs(Math.cos(an)) > 0.6) L.dot(rx, ry, RN_IRON[Math.sin(an) < 0 ? 3 : 1]); }
  // the cord
  const left = Math.max(0, q.hp) / q.max, side = q.side || 1;
  if (q.cut) { for (let j = 0; j < 5; j++) L.dot(X + side * 3 + (j % 2), ky + j, INK_V[j < 2 ? 1 : 2]); L.dot(X + side * 4, ky + 5, INK_V[0]); return; }
  const wraps = Math.max(1, Math.ceil(left * 4));
  for (let j = 0; j < wraps; j++) { const Y = ky - 1 + j * 2; for (let i = -3; i <= 3; i++) L.dot(X + i, Y, INK_V[(i + j) % 3 === 0 ? 2 : i < 0 ? 0 : 1]); for (let i = -3; i <= 3; i++) L.dot(X + i, Y + 1, INK_V[i > 1 ? 3 : 2]); }
  // the knot, on the side toward the block, and its two ends hanging, stirring a little
  const kx = X + side * 4;
  for (const [i, j, c] of [[0, -1, 1], [1, -1, 0], [0, 0, 0], [1, 0, 1], [2, 0, 2], [0, 1, 2], [1, 1, 3]]) L.dot(kx + side * i, ky + j, INK_V[c]);
  for (const e of [0, 1]) {
    const n = Math.round(4 + left * 4) - e, sw = Math.sin(t * 2.3 + e * 1.7 + q.x) * 0.8;
    for (let j = 1; j <= n; j++) L.dot(Math.round(kx + side * (e + 1) + sw * j / n), ky + 1 + j, INK_V[j === n ? 0 : 2]);
  }
  // fibres sticking out where it's frayed
  const fr = Math.round((1 - left) * 6);
  for (let i = 0; i < fr; i++) L.dot(X - 4 - (i % 2) + (i % 3 === 0 ? 8 : 0), ky + (i * 5) % (wraps * 2 + 1) - 1, INK_V[0]);
}
// The knots (Dotting the Eyes): a vermilion cord knot tied flat on the painting, two loops and two ends round a wound
// middle, like a gift knot; fresh ones swell in, blows fray it (loops shrink, fibres out); it shakes when it's hit.
function rnKnotDraw(L, q, t = 9) {
  if (q.cut) return;
  const [X0, Y] = rnScr(q.x, q.y, 2).map(Math.round), sh = q.hitT > 0 ? Math.round(Math.sin(q.hitT * 90) * 2) : 0, X = X0 + sh;
  const left = Math.max(0, q.hp) / q.max, grow = smooth(clamp(t / 0.6, 0, 1)), lr = Math.round((5 + left * 3) * grow);
  // its shadow on the paper
  const sw = lr * 2 + 3, shh = lr * 0.75 + 2;
  for (let j = -Math.ceil(shh); j <= Math.ceil(shh); j++) { const n = Math.round(sw * Math.sqrt(Math.max(0, 1 - (j / shh) ** 2))); if (n > 0) L.row(X - n, Y + j + 3, n * 2 + 1, rnPx([11, 10, 14], 0.22)); }
  // the two loops: folded flat like a ribbon, filled, a fold line through each toward the middle
  for (const s of [-1, 1]) { const cx = X + s * (lr + 1), rx = lr - 1, ry = (lr - 1) * 0.6;
    for (let j = -Math.ceil(ry); j <= Math.ceil(ry); j++) { const n = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2))); if (n > 0) L.row(cx - n, Y + j, n * 2 + 1, INK_V[j < -ry * 0.3 ? 1 : j > ry * 0.4 ? 3 : 2]); }
    for (let i = 1; i < lr; i++) L.dot(cx + s * (i - lr / 2), Y + (i % 3 === 0 ? 0 : 0), INK_V[3]); }
  // and the cord round their edges, lit along the top, dark under
  for (const s of [-1, 1]) for (let i = 0; i < 44; i++) {
    const an = i / 44 * TAU, sn = Math.sin(an);
    for (const [rr, c] of [[lr, sn < -0.3 ? 0 : sn > 0.4 ? 3 : 1], [lr - 1, sn < -0.3 ? 1 : 2], [lr - 2, sn > 0.3 ? 3 : 2]]) {
      if (rr < 1) continue;
      L.dot(Math.round(X + s * (lr + 1) + Math.cos(an) * rr), Math.round(Y + sn * rr * 0.6), INK_V[c]);
    }
  }
  // the two ends, falling away under it
  for (const s of [-1, 1]) for (let j = 1; j <= Math.round((3 + left * 4) * grow); j++) { L.dot(X + s * Math.round(1 + j * 0.6), Y + 1 + j, INK_V[j % 2 ? 1 : 2]); L.dot(X + s * Math.round(2 + j * 0.6), Y + 1 + j, INK_V[3]); }
  // the wound middle
  for (let j = -2; j <= 2; j++) L.row(X - 2, Y + j, 5, INK_V[j === -2 ? 0 : j === 2 ? 3 : (j + 9) % 2 ? 1 : 2]);
  L.dot(X - 1, Y - 1, INK_V[0]);
  // frayed fibres
  for (let i = 0; i < Math.round((1 - left) * 8); i++) { const an = i * 2.4; L.dot(Math.round(X + Math.cos(an) * (lr * 2 + 2)), Math.round(Y + Math.sin(an) * (lr * 0.6 + 1)), INK_V[0]); }
}

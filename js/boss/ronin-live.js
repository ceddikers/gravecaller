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
    if (id === 'seal') Object.assign(this.M, { anchors: RN_WELLS.map(([x, y]) => ({ x, y, r: 60, hp: L.hits, max: L.hits, cut: false, hitT: 0 })), sc: { x: 800, y: 760 }, u: L.high });
    else {
      const path = rnPath(RN_DRAGON);
      Object.assign(this.M, { path, done: 0, knots: RN_KNOTS.map(k => { const p = path[Math.round(k * (path.length - 1))]; return { x: p.x, y: p.y, f: k, r: 46, hp: L.hits, max: L.hits, cut: false, hitT: 0 }; }) });
      this.M.saved = RnCourt.px.slice();
      // a faint grey sketch of where he'll paint, so its whole length can be read from the start
      for (let i = 0; i < path.length; i += 2) { const [X, Y] = rnArt(path[i].x, path[i].y); RnCourt.dot(X, Y, INK_C[6]); RnCourt.dot(X + 1, Y, INK_C[6]); }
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
        f.wash(q.x, q.y, 22 * AU, { life: 3, grow: 8 });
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
    if (want > M.done) { for (let i = M.done; i < want; i++) rnDragonStamp(path, i); M.done = want; if ((M.showT = (M.showT || 0) + dt) > 0.08) { M.showT = 0; RnCourt.show(); } }
    if (M.knots.every(q => q.cut)) { M.over = 'won'; M.ot = 0; return; }
    if (k >= L.clock) { M.over = 'fail'; M.ot = 0; for (const e of [-1, 1]) { const h = path[n - 1], c = Math.cos(h.ang), s = Math.sin(h.ang), [X, Y] = rnArt(h.x - s * e * 14 + c * 6, h.y + c * e * 14 + s * 6); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) RnCourt.dot(X + i, Y + j, INK_V[1]); } RnCourt.show(); Sfx.play('rnSeal'); return; }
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
// one step of the painting at path point i: the body in wet ink, scales in its wash, a dark spine, the mane's strokes
function rnDragonStamp(path, i) {
  const p = path[i], w = rnDragonW(p.f), c = Math.cos(p.ang), s = Math.sin(p.ang), n = Math.ceil(w);
  for (let j = -n; j <= n; j++) for (let a = -6; a <= 6; a += 2) {
    const x = p.x + c * a - s * j, y = p.y + s * a + c * j, [X, Y] = rnArt(x, y), q = Math.abs(j) / w;
    if (q > 1) continue;
    const sc = ((p.s + a) * 0.06 + q * 1.7) % 1, edge = q > 0.86;
    const col = edge ? INK_C[0] : Math.abs(j) < 2.5 ? INK_C[0] : sc < 0.16 ? INK_C[3] : sc < 0.3 ? INK_C[2] : INK_C[1];
    RnCourt.dot(Math.round(X), Math.round(Y), col);
  }
  // the mane: a short stroke up and back off one side every so often
  if (i % 7 === 0 && p.f > 0.15 && p.f < 0.95) for (let t = 0; t < 10; t++) { const x = p.x - s * (w + t * 2) - c * t * 1.5, y = p.y + c * (w + t * 2) - s * t * 1.5, [X, Y] = rnArt(x, y); RnCourt.dot(Math.round(X), Math.round(Y), INK_C[t < 6 ? 0 : 1]); }
}

// ---------------------------------------------------------------- drawing the mechanics
Object.assign(RoninGeneral.prototype, {
  drawMechGround(g) {
    const M = this.state === 'mech' && this.M; if (!M || M.phase !== 'live') return;
    const L = PixLayer.begin(g);
    if (M.id === 'seal') {
      // the seal's square shadow on the gravel, darker as it comes down (in quarter steps)
      const at = M.drawAt || M.sc, h = RN_LIVE.seal.size / 2, dk = 1 - M.u / RN_LIVE.seal.high, lv = Math.min(3, 1 + Math.floor(dk * 3));
      const [X0, Y0] = rnScr(at.x - h, at.y - h), [X1, Y1] = rnScr(at.x + h, at.y + h);
      for (let Y = Math.round(Y0); Y <= Y1; Y++) for (let X = Math.round(X0); X <= X1; X++) if (RN_BAYER[(Y & 3) * 4 + (X & 3)] < lv * 4) L.dot(X, Y, INK_C[2]);
      // the anchors: a vermilion knot on an iron ring at each well's rim
      for (const q of M.anchors) rnKnotDraw(L, q);
    } else for (const q of M.knots) rnKnotDraw(L, q);
    L.end();
  },
  drawMechOver(g) {
    const M = this.state === 'mech' && this.M; if (!M || M.phase !== 'live' || M.id !== 'seal') return;
    const L = PixLayer.begin(g), at = M.drawAt || M.sc, h = RN_LIVE.seal.size / 2, u = M.u;
    // the cords: from the block's four corners down to the anchors, sagging a little
    const corners = [[-h, -h], [h, -h], [-h, h], [h, h]];
    M.anchors.forEach((q, i) => {
      if (q.cut) return;
      const [cx, cy] = corners[i], a = rnScr(at.x + cx * 0.8, at.y + cy * 0.8, u + 40), b = rnScr(q.x, q.y, 8), sh = q.hitT > 0 ? Math.round(Math.sin(q.hitT * 90) * 2) : 0;
      const N = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]));
      for (let j = 0; j <= N; j++) { const t = j / N, X = Math.round(lerp(a[0], b[0], t) + sh * t), Y = Math.round(lerp(a[1], b[1], t) + Math.sin(t * Math.PI) * 10); L.dot(X, Y, INK_C[0]); L.dot(X + 1, Y, INK_C[1]); }
    });
    // the block: a vermilion seal stone, its carved face down, its sides and top seen from above
    const [X0, Y0] = rnScr(at.x - h, at.y - h, u + 70), [X1, Y1] = rnScr(at.x + h, at.y + h, u + 70), [, Yb] = rnScr(at.x + h, at.y + h, u);
    const top = Math.round(Y0), mid = Math.round(Y1), bot = Math.round(Yb);
    for (let Y = top; Y <= bot; Y++) {
      const face = Y > mid;
      L.row(Math.round(X0), Y, Math.round(X1 - X0) + 1, INK_V[face ? (Y > bot - 2 ? 3 : 2) : Y === top || Y === mid ? 0 : 1]);
    }
    // carved marks on its top, like the print it will leave
    const n = 16, G2 = this.sealGlyph || (this.sealGlyph = inkGlyph(4242, n)), cx = (X0 + X1) / 2, cy = (top + mid) / 2, sx = (X1 - X0) / n * 0.7, sy = (mid - top) / n * 0.7;
    for (let gy = 0; gy < n; gy++) for (let gx = 0; gx < n; gx++) if (G2[gy * n + gx] && !(gx === 0 || gy === 0 || gx === n - 1 || gy === n - 1)) L.dot(Math.round(cx + (gx - n / 2) * sx), Math.round(cy + (gy - n / 2) * sy), INK_V[3]);
    L.end();
  },
});
const RN_BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// a knot: a vermilion tie, wound tighter the less is left of it; it shakes when it's hit (no flashing)
function rnKnotDraw(L, q) {
  if (q.cut) return;
  const [X, Y] = rnScr(q.x, q.y, 6).map(Math.round), sh = q.hitT > 0 ? Math.round(Math.sin(q.hitT * 90) * 2) : 0, r = 5;
  for (let j = -r; j <= r; j++) for (let i = -r - 2; i <= r + 2; i++) {
    const e = (i / (r + 2)) ** 2 + (j / r) ** 2; if (e > 1) continue;
    L.dot(X + i + sh, Y + j, INK_V[e > 0.7 ? 3 : (i + j) % 3 === 0 ? 0 : 1]);
  }
  // its loose ends, and cracks across it as it's cut
  for (let t = 1; t < 6; t++) { L.dot(X + sh - r - 2 - t, Y + Math.round(t * 0.6), INK_V[2]); L.dot(X + sh + r + 2 + t, Y + Math.round(t * 0.7), INK_V[2]); }
  const cut = 1 - Math.max(0, q.hp) / q.max;
  for (let t = 0; t < Math.round(cut * 8); t++) L.dot(X + sh - 3 + t, Y - 2 + (t % 3), INK_C[0]);
}

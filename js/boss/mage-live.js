'use strict';
// The Archmage's three raid mechanics played live in the fight (docs/plan/18 sections 5e and 11, build step 2). The
// viewer filmed them on fixed timelines with a scripted hunter (mage-mech.js); here the same pieces answer what the
// hunter really does:
//   the Ward (act 1, 75%)       his lance is aimed at the hunter; a pillar in its lane is torn apart. Three and he
//                               falls to one knee. If the frost reaches him first, the hall freezes and shatters.
//   the Shelter (act 2, 42%)    orbs break after three blows (a heavy attack counts two). All five before the clock and
//                               the icicle wall falls; then stand in the black ice until it freezes you solid, and the
//                               shell takes his blast. Not frozen when it goes off: a huge hit.
//   the Loose Heart (act 2, 28%) blows on the open heart fill its bar, a heavy attack on its blue flare fills more. Fill
//                               it before the crown runs out and he collapses after it; if not, it flies home and bursts.
// Success throws him down to be punished; failure is a hit that dashing can't avoid.

const MG_LIVE = {
  ward: { clock: 19.5, down: 6.5, fail: { share: 0.6, shove: 700 } },
  shelter: { hits: 3, down: 6.5, cold: 1.6, fail: { share: 0.75, shove: 900 } },
  heart: { down: 6.5, fail: { share: 0.65, shove: 900 } },
};
// the order: where in his health each comes (he can't be brought below it until it has)
const MG_MECHS = [{ id: 'ward', act: 1, at: 0.75 }, { id: 'shelter', act: 2, at: 0.42 }, { id: 'heart', act: 2, at: 0.28 }];

// a mechanic's own step keeps running when he changes act inside it (to stand, or to reel)
{
  const P = MgBody.prototype, update = P.update, go = P.go;
  P.update = function (dt) {
    update.call(this, dt);
    const M = this.mech;
    if (M && M.tick && this.act.tick !== M.tick) M.tick(this, dt);
    // a field left behind when the mechanic ends fades out instead of vanishing
    const r = this.relic; if (r) { r.fade = true; r.a = (r.a ?? 1) - dt * 0.5; if (r.a <= 0) this.relic = null; }
  };
  P.go = function (id, dir) {
    const M = this.mech;
    if (M && M.field) this.relic = M.field;
    if (M && this.m) { this.m.noheart = false; this.m.lost = 0; }
    go.call(this, id, dir);
  };
  const ground = MgFx.prototype.ground;
  MgFx.prototype.ground = function (g) {
    ground.call(this, g);
    const T = this.T, r = T && T.relic; if (!r) return;
    const L = PixLayer.begin(g); mkFieldDraw(L, T, r); L.end();
  };
  // the lance tears through any pillar in its lane, the moment its head runs past
  const hurt = MgFx.prototype.hurt;
  MgFx.prototype.hurt = function (blow, shapes, from, col) {
    const T = this.T, M = T && T.mech;
    if (blow === 'lance' && M && M.live && M.pillars) {
      for (const q of M.pillars) if (q && q.alive && !q.doomed && shapes.some(s => Shape.hits(s, { x: q.x, y: q.y, r: 28 }))) {
        q.doomed = true; this.after(0.95 * clamp(Math.hypot(q.x - T.x, q.y - T.y) / 740, 0, 1), () => mkPillarBreak(T, q.i));
      }
    }
    return hurt.call(this, blow, shapes, from, col);
  };
}
// a hit that dashing can't slip: the mechanic failed
function mgFailHit(T, D) {
  const B = T.boss, P = G.player; if (!B || !P || P.dead) return;
  P.iframes = 0; P.dashI = 0;
  MG_BLOWS.mechFail = D; B.strike('mechFail', [mgCircle({ x: T.x, y: T.y }, 2400)], new Set(), T, 'red');
  Cam.shake(12, 0.6);
}

// ================================================================ the Ward
{
  const W = MG_ACTS.ward, CH = (() => { const l = ['lance1']; for (let i = 0; i < 3; i++) l.push('wardRead', 'lance1'); return mkMoveChain(l, 3.2); })();
  const tick = W.tick;
  MG_ACTS.wardLive = {
    form: 1, name: '', line: '', dur: MG_LIVE.ward.clock + 4, breathe: 0.2,
    keys: [...W.keys.filter(k => k.t < 2.2), ...CH.keys, { t: CH.end + 0.6, p: { ...MG1_READ, hot: 0.8 } }, { t: MG_LIVE.ward.clock + 4, p: { ...MG1_READ, hot: 0.8 } }],
    ev: [...W.ev.filter(e => e[0] < 2.2), [0.02, T => { Object.assign(T.mech, { live: true, tick: MG_ACTS.wardLive.tick }); }], ...CH.ev],
    tick(T, dt) {
      const c = MK_WARD.clock; MK_WARD.clock = MG_LIVE.ward.clock; tick(T, dt); MK_WARD.clock = c;
      const M = T.mech; if (!M || M.broken || M.failT !== undefined) return;
      if (M.fT >= MG_LIVE.ward.clock) wardFail(T);
    },
  };
  // the frost reaches him: the whole hall freezes solid, the hunter in it, then shatters
  function wardFail(T) {
    const f = T.fx, M = T.mech; M.failT = 0; M.field.r0 = 0;
    f.disarm(); T.start('wardRead', T.dir);
    f.flash({ x: T.x, y: T.y, u: 40 }, 500, 1, 0.8, 3);
    for (let i = 0; i < 60; i++) { const a = rand(TAU), r = rand(90, 620); f.spike(T.x + Math.cos(a) * r, T.y + Math.sin(a) * r * 0.9, { delay: r / 900, strain: 0, grow: 0.1, h: rand(50, 110), w: rand(12, 20), lean: a, tilt: rand(0.1, 0.4), hold: 1.2 - r / 900 }); }
    M.coat = { lv: 3, shell: 0, pal: MG_ICE1 };
    f.after(0.3, () => { if (T.mech !== M) return; M.coat.shell = 0.01; mgFreeze(true); });
    f.after(0.9, () => {
      if (T.mech !== M) return;
      mgFreeze(false);
      f.nova(T.x, T.y, 10, 900, 0.8); f.nova(T.x, T.y, 10, 600, 0.6, { w: 5 }); f.flash({ x: T.x, y: T.y, u: 40 }, 900, 1, 0.8, 9);
      const p = G.player; f.shatter({ x: p.x, y: p.y, u: 20 }, 24, 1.4, { pal: MG_ICE1, big: 1.5 }); M.coat = null;
      for (const q of M.ward.concat(...M.pillars.filter(q => q && q.alive).map(q => q.xs))) q.hold = q.t - q.sd - q.grow + 0.01;
      for (const q of M.pillars) if (q) q.alive = false; M.pages = false;
      mgFailHit(T, MG_LIVE.ward.fail);
    });
    f.after(1.4, () => { if (T.mech === M) { M.field.fade = true; M.done = 'fail'; } });
  }
}

// ================================================================ the Shelter
{
  const S = MG_ACTS.shelter, keep = new Set([0.01, 0.6, 1.4, 1.8, 9.0, 9.3]), tick = S.tick;
  MG_ACTS.shelterLive = {
    form: 3, name: '', line: '', dur: 16, breathe: 0.3,
    keys: [...S.keys.filter(k => k.t <= 13.5), { t: 16, p: { ...MG3_IDLE } }],
    ev: [...S.ev.filter(e => keep.has(e[0])), [0.02, T => { Object.assign(T.mech, { live: true, tick: MG_ACTS.shelterLive.tick, cold: 0 }); }],
      [13.4, T => shelterBlast(T)]],
    tick(T, dt) {
      tick(T, dt);
      const M = T.mech; if (!M) return;
      const p = G.player, L = MG_LIVE.shelter;
      // a heavy attack near an orb counts two
      if (p.buf && p.buf.type === 'smash' && p.buf !== M.lastBuf) {
        M.lastBuf = p.buf; let best = null, bd = 130;
        for (const q of M.orbs) { const d = Math.hypot(q.x - p.x, q.y - p.y); if (!q.broken && d < bd) { bd = d; best = q; } }
        if (best) T.fx.after(0.12, () => { if (!best.broken) { best.hits = Math.min(4, (best.hits || 0) + 2); mkHitFX(T, best, p, true); } });
      }
      for (let i = 0; i < M.orbs.length; i++) if (!M.orbs[i].broken && (M.orbs[i].hits || 0) >= L.hits) mkOrbBreak(T, i);
      // the wall keeps him in while it stands
      if (M.wall && !M.wallDown && !p.dead) {
        const dx = p.x - T.home.x, dy = p.y - T.home.y, d = Math.hypot(dx, dy), R = MK_RING - 28;
        if (d > R) { p.x = T.home.x + dx / d * R; p.y = T.home.y + dy / d * R; }
      }
      // standing in the black ice once the clock is out: the cold climbs him; stepping out lets it fall away
      if (M.clock && M.clock.done || T.t > 9) {
        if (!M.frozen && !M.blasted) {
          const inIce = M.wallDown && Math.hypot(p.x - T.home.x, p.y - T.home.y) > MK_RING + 6;
          M.cold = clamp(M.cold + (inIce ? dt : -dt * 2), 0, L.cold);
          const lv = M.cold > L.cold * 0.75 ? 3 : M.cold > L.cold * 0.45 ? 2 : M.cold > L.cold * 0.15 ? 1 : 0;
          if (lv && !M.coat) { M.coat = { lv, shell: 0, pal: MG_ICE2 }; T.fx.frost(p.x, p.y, 40, { grow: 0.2, hold: 3 }); }
          if (M.coat) { if (lv > M.coat.lv) T.fx.spark({ x: p.x, y: p.y, u: 10 + lv * 10 }, 6, 0.6); M.coat.lv = lv; if (!lv) M.coat = null; }
          if (M.cold >= L.cold) { M.coat.shell = 0.01; M.frozen = true; mgFreeze(true); T.fx.flash({ x: p.x, y: p.y, u: 20 }, 160, 0.8, 0.3); T.fx.nova(p.x, p.y, 4, 50, 0.3); T.fx.shatter({ x: p.x, y: p.y, u: 6 }, 8, 0.8); }
        }
      }
    },
  };
  function shelterBlast(T) {
    const f = T.fx, M = T.mech; M.gather = false; M.blasted = true;
    f.nova(T.x, T.y, 10, 1000, 0.9); f.nova(T.x, T.y, 10, 700, 0.7, { w: 5 }); f.flash({ x: T.x, y: T.y, u: 40 }, 1000, 1, 0.9, 10);
    const p0 = G.player;
    for (let i = 0; i < 130; i++) { const a = rand(TAU), r = rand(70, 640), x = T.x + Math.cos(a) * r, y = T.y + Math.sin(a) * r; if (M.frozen && Math.hypot(x - p0.x, y - p0.y) < 46) continue; f.spike(x, y, { delay: r / 1500, strain: 0, grow: 0.08, h: rand(50, 120), w: rand(12, 20), lean: a, tilt: rand(0.2, 0.5), hold: 0.6 }); }
    if (!M.wallDown) mkWallBreak(T);
    if (M.frozen) {
      // the shell takes it: it cracks, then he breaks out, and the Archmage is spent
      M.coat.crack = 0.4;
      f.after(0.4, () => { if (T.mech === M && M.coat) M.coat.crack = 1; });
      f.after(1.0, () => { if (T.mech !== M) return; const p = G.player; f.shatter({ x: p.x, y: p.y, u: 20 }, 22, 1.4, { big: 1.5 }); f.flash({ x: p.x, y: p.y, u: 20 }, 200, 1, 0.4, 4); f.nova(p.x, p.y, 4, 60, 0.35); M.coat = null; M.frozen = false; mgFreeze(false); M.field.fade = true; M.done = 'won'; });
    } else {
      M.coat = null; const p = G.player; f.flash({ x: p.x, y: p.y, u: 20 }, 260, 1, 0.4, 8); f.shatter({ x: p.x, y: p.y, u: 30 }, 18, 1.3); f.spark({ x: p.x, y: p.y, u: 30 }, 14, 1.2);
      mgFailHit(T, MG_LIVE.shelter.fail);
      f.after(0.6, () => { if (T.mech === M) { M.field.fade = true; M.done = 'fail'; } });
    }
  }
}

// ================================================================ the Loose Heart
{
  const H = MG_ACTS.heart, tick = H.tick;
  const CH = (() => { const l = [], pool = ['unfold2', 'snap2', 'volley2', 'drag2']; let n = 0, t = 0; while (t < 22) { const id = pool[n++ % pool.length]; l.push(id); t += MG_ACTS[id].dur; } return mkMoveChain(l, 1.9); })();
  MG_ACTS.heartLive = {
    form: 3, name: '', line: '', dur: CH.end + 4, breathe: 0.3,
    keys: [...H.keys.filter(k => k.t <= 1.6), ...CH.keys, { t: CH.end + 4, p: { ...MG3_IDLE } }],
    ev: [...H.ev.filter(e => e[0] < 1.1), [0.02, T => { Object.assign(T.mech, { live: true, tick: MG_ACTS.heartLive.tick }); }], ...CH.ev],
    tick(T, dt) {
      tick(T, dt);
      const M = T.mech, q = M && M.heartQ; if (!q || M.fall || M.home) return;
      if (M.bar && M.bar.v >= 1) heartWon(T);
      else if (M.lost >= 7) heartLost(T);
    },
  };
  // full: the shell cracks and the heart drops; it's pulled back in as he collapses after it
  function heartWon(T) {
    const M = T.mech, f = T.fx, q = M.heartQ;
    f.disarm(); T.start('stand3', Math.atan2(q.y - T.y, q.x - T.x));
    M.fall = true; M.bar = null; q.open = 1; q.crack = 1;
    f.flash(q, 420, 1, 0.5, 8); f.shatter(q, 30, 1.5, { big: 1.4 }); f.nova(q.x, q.y, 6, 120, 0.5); f.spark(q, 24, 1.4);
    f.after(0.8, () => { if (T.mech !== M) return; M.fall = false; M.home = true; f.mote(q, 20, { gather: true, r: 40, life: 0.4 }); });
    f.after(1.35, () => { if (T.mech !== M) return; const h = T.heart(); f.flash(h, 360, 1, 0.5, 6); f.spark(h, 16, 1); M.heartQ = null; M.noheart = false; M.done = 'won'; });
  }
  // the crown is gone: the heart flies home, blazing, and black ice bursts over the whole room
  function heartLost(T) {
    const M = T.mech, f = T.fx;
    f.disarm(); T.start('stand3', T.dir);
    M.home = true; M.bar = null;
    f.after(0.7, () => { if (T.mech !== M) return; M.heartQ = null; M.noheart = false; f.flash(T.heart(), 500, 1, 0.6, 8); f.mote(T.heart(), 30, { gather: true, r: 120, life: 0.6 }); f.warn(mgCircle({ x: T.x, y: T.y }, 900), 0.7, null); });
    f.after(1.4, () => {
      if (T.mech !== M) return;
      f.nova(T.x, T.y, 10, 900, 0.8); f.nova(T.x, T.y, 10, 600, 0.6, { w: 5 }); f.flash({ x: T.x, y: T.y, u: 40 }, 900, 1, 0.8, 10);
      for (let i = 0; i < 70; i++) { const a = rand(TAU), r = rand(80, 640); f.spike(T.x + Math.cos(a) * r, T.y + Math.sin(a) * r * 0.9, { delay: r / 1400, strain: 0, grow: 0.08, h: rand(50, 120), w: rand(12, 20), lean: a, tilt: rand(0.2, 0.5), hold: 0.5 }); }
      mgFailHit(T, MG_LIVE.heart.fail);
      M.done = 'fail';
    });
  }
}

// the hunter frozen in the ice: he can't act until it breaks
function mgFreeze(on) {
  const p = G.player; if (!p) return;
  if (on) { p.vx = p.vy = p.kx = p.ky = 0; p.buf = null; p.state = p.dead ? p.state : 'move'; }
  G.mgFrozen = on; G.lockInput = on || (G.boss && G.boss.state === 'dying');
}

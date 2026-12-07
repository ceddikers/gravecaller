'use strict';
// The jobs (docs/plan/07; made in tools/jobs): each job's own animation for the four skills learned by level, with its small twist
// (docs/plan/07 section 9.4d). The numbers stay the game's own.
//   Umbral Rend   Gloamblade: the shadow arm throws a crescent of black fire; each enemy it cuts sends a mote back (up to 2)
//                 Mourncaller: the scythe flings a pale sickle that curves onto the aimed line; it threads what it cuts
//   Shade Step    Gloamblade: he bursts into black flame and forms again out of it; the shade's arm grabs its attacker
//                 Mourncaller: he sinks into his shadow and rises from it; the shade swings its scythe as it fades
//   Vital Thrust  Gloamblade: the shadow hand drives the pommel; the lance goes on into one enemy behind, at half
//                 Mourncaller: the scythe hooks from behind and drags through; a target his shadows are on is hit from behind
//   Cyclone Cut   Gloamblade: the arm is a whip of shadow, a little longer every turn while held
//                 Mourncaller: the scythe turns like a wheel, and his shadows close in and circle him

{
  // ---------------------------------------------------------------- poses
  const BASE = { REND: AP.REND, VITAL: AP.VITAL, sink: PP.sink, arise: PP.arise, sR: SLASHES.REND, sV: SLASHES.VITAL, rush: PP.rush, KNELL: AP.KNELL, TRAP: AP.TRAP, OUTCRY: AP.OUTCRY, CALL: AP.CALL };
  const SK = {
    gloam: {
      // the shadow hand wound back across his body, then flung out high: the sword stays low in his right
      REND: {
        G: mod(AP.GL2.G, { hL: { f: -14, s: 8, u: 50 }, twist: 0.95, crouch: 13 }),
        S: mod(AP.GL2.S, { hL: { f: 40, s: 0, u: 74 } }),
        F: mod(AP.GL2.F, { hL: { f: 32, s: -6, u: 68 } }),
      },
      // the shadow hand comes up behind the pommel and drives it
      VITAL: {
        G: mod(AP.VITAL.G, { hL: { f: -13, s: 12, u: 62 } }),
        S: mod(AP.VITAL.S, { hL: { f: 26, s: 15, u: 60 } }),
        F: mod(AP.VITAL.F, { hL: { f: 25, s: 17, u: 60 } }),
        E: AP.VITAL.E,
      },
      sink: mod(PP.sink, { hL: { f: 18, s: -22, u: 40 } }),
      arise: mod(PP.arise, { hL: { f: 16, s: -26, u: 84 } }),
      sR: null,
      sV: { ...BASE.sV, cols: DARK_SLASH },
      // Alpha Lunge: the shadow arm out in front as the wolf's head, the sword trailing
      rush: mod(PP.rush, { hL: { f: 36, s: -2, u: 60 }, hR: { f: -16, s: 14, u: 48 }, bYaw: 2.8, bPitch: -0.5 }),
      // Toll: the shadow fist up, then down into the floor (as Rising Gloam)
      KNELL: { G: GH1G, S: GH1S, F: mod(GH1S, { crouch: 20 }) },
      TRAP: BASE.TRAP,
      // Outcry: the shadow hand drawn back round what it gathers, then thrust out; the sword stays low behind
      OUTCRY: {
        G: mod(AP.OUTCRY.G, { hL: { f: -6, s: -12, u: 62 }, hR: { f: -6, s: 18, u: 46 }, bYaw: 2.6, bPitch: -0.6 }),
        S: mod(AP.OUTCRY.S, { hL: { f: 34, s: -2, u: 62 }, hR: { f: -8, s: 18, u: 46 }, bYaw: 2.7, bPitch: -0.6 }),
        F: mod(AP.OUTCRY.F, { hL: { f: 31, s: -3, u: 60 }, hR: { f: -8, s: 18, u: 46 }, bYaw: 2.7, bPitch: -0.6 }),
        G2: mod(AP.OUTCRY.G2, { hL: { f: -10, s: -8, u: 58 }, hR: { f: -8, s: 18, u: 44 }, bYaw: 2.7, bPitch: -0.6 }), strikeT: 0.1, holdF: true, shake: 1.1,
      },
      CALL: BASE.CALL,
    },
    mourn: {
      // the scythe swung low to high, letting the sickle go off the end of the blade
      REND: {
        G: mod(AP.ML1.G, { hR: { f: -8, s: 22, u: 56 }, hL: { f: 2, s: 14, u: 60 }, twist: 1.0 }),
        S: mod(AP.ML1.S, { hR: { f: 26, s: -2, u: 70 }, hL: { f: 18, s: -8, u: 72 } }),
        F: mod(AP.ML1.F, { hR: { f: 12, s: -20, u: 68 }, hL: { f: 4, s: -18, u: 72 } }),
      },
      // the blade reached out past the target, then hauled back through it
      VITAL: { G: mod(AP.MH0.G, { leanF: 0.48, hR: { f: 32, s: 6, u: 50 }, hL: { f: 26, s: -2, u: 54 } }), S: AP.MH0.S, F: AP.MH0.F },
      sink: mod(PP.sink, { crouch: 30, leanF: 0.3, hR: { f: 8, s: 12, u: 30 }, hL: { f: 4, s: 4, u: 34 } }),
      arise: mod(PP.arise, { hR: { f: 6, s: 14, u: 62 }, hL: { f: 4, s: 4, u: 68 } }),
      sR: { ...SLASHES.ML1, r: 120, cols: GHOST_SLASH },
      sV: { ...SLASHES.L2, a0: -0.6, a1: 2.0, w: 32, r: 140, cols: GHOST_SLASH },
      rush: mod(PP.rush, { hR: { f: -12, s: 14, u: 48 }, hL: { f: -4, s: 6, u: 50 }, bPitch: 0.4 }),
      // Toll: the scythe raised upright, then its haft driven into the floor so the blade rings
      KNELL: { G: AP.MH1.G, S: AP.MH1.S, F: AP.MH1.F },
      // Web Trap: the threads gathered on the blade behind him, then flicked out low off its tip
      TRAP: {
        G: mod(AP.TRAP.G, { hR: { f: -4, s: 20, u: 58 }, hL: { f: -8, s: 4, u: 60 }, bYaw: 2.2, bPitch: 0.6 }),
        S: mod(AP.TRAP.S, { hR: { f: 24, s: 6, u: 58 }, hL: { f: 18, s: -2, u: 60 }, bYaw: 0.2, bPitch: 0.3 }),
        F: mod(AP.TRAP.F, { hR: { f: 22, s: 4, u: 60 }, hL: { f: 16, s: -4, u: 62 }, bYaw: 0.1, bPitch: 0.35 }),
      },
      // Outcry: the scythe held out level in both hands, its edge to the front
      OUTCRY: { G: mod(AP.OUTCRY.G, { bYaw: 0.5, bPitch: 0.5 }), G2: mod(AP.OUTCRY.G2, { bYaw: 2.4, bPitch: 0.7 }), S: mod(AP.OUTCRY.S, { bYaw: 0.4, bPitch: 0.45 }), F: mod(AP.OUTCRY.F, { bYaw: 0.4, bPitch: 0.45 }), strikeT: 0.12, holdF: true, shake: 1.1 },
      // Gravecall: down on one knee, his hand on the floor; then the scythe raised high in both hands
      CALL: { G: AP.CALL.G, S: mod(AP.CALL.S, { hR: { f: 6, s: 10, u: 112 }, hL: { f: 6, s: 2, u: 104 }, bYaw: 0.3, bPitch: 1.4 }), F: mod(AP.CALL.F, { hR: { f: 6, s: 10, u: 108 }, hL: { f: 6, s: 2, u: 100 }, bYaw: 0.3, bPitch: 1.4 }) },
    },
  };
  const use0 = jobUse;
  jobUse = function (job) {
    use0(job);
    const S = SK[job] || BASE;
    AP.REND = S.REND; AP.VITAL = S.VITAL; PP.sink = S.sink; PP.arise = S.arise; SLASHES.VITAL = S.sV;
    PP.rush = S.rush; AP.KNELL = S.KNELL; AP.TRAP = S.TRAP; AP.OUTCRY = S.OUTCRY; AP.CALL = S.CALL;
    if (S.sR) SLASHES.REND = S.sR; else delete SLASHES.REND;
  };

  // ---------------------------------------------------------------- helpers
  const later = (d, fn) => JobFX.add('emit', { life: d + 0.03, tick: q => { if (!q.done && q.t >= d) { q.done = true; fn(); } } });
  const emit = (life, fn) => JobFX.add('emit', { life, acc: 0, tick: (q, dt) => { q.acc += dt; while (q.acc >= 1 / 30) { q.acc -= 1 / 30; fn(q.t, q); } } });
  const bolt = (x0, y0, z0, x1, y1, z1, life = 0.3, delay = 0) => JobFX.add('bolt', { x0, y0, z0, x1, y1, z1, life, t: -delay, seed: (Math.random() * 1000) | 0 });
  const breathAt = (x, y, z, n, o = {}) => { for (let i = 0; i < n; i++) JobFX.add('breath', { cx: x, cy: y, a: rand(TAU), spin: Math.random() < 0.5 ? -1 : 1, speed: rand(2, 4), span: rand(1, 1.8), seed: rand(TAU), r0: rand(2, 6), dr: rand(24, 46), z: z + rand(-6, 6), vz: rand(10, 40), climb: rand(-6, 10), w: rand(1.4, 2.4), dense: rand(0.85, 1.1), life: rand(0.3, 0.5), ...o, t: -(o.delay || 0) * Math.random() }); };
  const drift = (x0, y0, z0, x1, y1, z1, o = {}) => JobFX.add('drift', { x0, y0, z0, x1, y1, z1, len: 0.35, w: 2.2, wave: 4, dense: 1, seed: rand(TAU), life: 0.5, ...o });
  const hand = (p, ang, d = 16) => [p.x + Math.cos(ang) * d, p.y + Math.sin(ang) * d];
  const allies = () => G.allies.filter(a => !a.dead);
  const near = (p, ang, reach, arc = 0.9) => G.enemies.filter(e => !e.dead && dist(p, e) < reach + e.r && Math.abs(angDiff(ang, angTo(p, e))) < arc).sort((a, b) => dist(p, a) - dist(p, b))[0] || null;
  const thread = e => JOB.threads.set(e, { t: 0, seed: rand(9) });
  const send = (a, e) => {
    if (a.dead || e.dead) return;
    if (dist(a, e) > 150) { const g = angTo(e, a); a.x = e.x + Math.cos(g) * 90; a.y = e.y + Math.sin(g) * 90; if (a.rig && a.rig.warp) a.rig.warp(a.x, a.y); breathAt(a.x, a.y, 20, 6, { pal: 'pale' }); }
    a.startWindup(e, 'lunge');
  };
  const PALE = '#d6c8f0';

  // the job's own colours on his Cyclone Cut slashes
  const slash0 = FX.slash.bind(FX);
  FX.slash = o => {
    const P = G.player, sp = P && o.src === P && P.state === 'spin';
    // the Mourncaller's lunge has its own wheel of cuts instead of the thrust
    if (!sp && JOB.on === 'mourn' && P && o.src === P && P.state === 'rush' && o.thrust) return null;
    if (!sp) return slash0(JOB.on && P && o.src === P && P.state === 'rush' ? { ...o, cols: JOB.on === 'gloam' ? DARK_SLASH : GHOST_SLASH } : o);
    const q = { ...o };
    if (JOB.on) q.cols = JOB.on === 'gloam' ? DARK_SLASH : GHOST_SLASH;
    // the low turns cut flat and low, the high ones tipped up over the shoulder
    if (!P.spin.out) { const hi = Math.floor(P.t / CYCLONE.every + 0.01) % 2 === 1; q.tilt = hi ? 0.32 : -0.08; q.z = hi ? 52 : 26; }
    return slash0(q);
  };
  // the base Vital Thrust's spike of air is replaced by each job's own
  const sfx0 = SkillFX.add.bind(SkillFX);
  SkillFX.add = (kind, ...r) => { if (JOB.on && kind === 'pierce' && G.player && G.player.atk === VITAL) return null; return sfx0(kind, ...r); };

  // ---------------------------------------------------------------- Umbral Rend
  const throw0 = Player.prototype.throwRend, rfx0 = Player.prototype.rendFx;
  Player.prototype.throwRend = function (dmg) {
    const n0 = G.projectiles.length;
    throw0.call(this, dmg);
    if (!JOB.on) return;
    for (const r of G.projectiles.slice(n0)) {
      if (!(r instanceof Rend)) continue;
      r.o.job = JOB.on; r.o.fx = false; r.o.motes = 0;
      if (JOB.on === 'gloam') { r.o.cols = ['#030108', '#1c0a44', '#6a3ae0', '#d6c6ff']; r.o.glow = '#3a1a90'; }
      else { r.o.cols = ['#0a0612', '#4a3a6a', '#bfaee0', '#f6f0ff']; r.o.glow = '#7a6aa8'; const aim = this.atkAng, sd = Math.sign(angDiff(aim, r.ang)) || 1; r.o.aimA = aim; r.ang = aim + 0.55 * sd; }
    }
  };
  Player.prototype.rendFx = function (list) {
    if (!JOB.on) return rfx0.call(this, list);
    const p = this, ang = this.atkAng;
    if (JOB.on === 'gloam') {
      // the hand opens and smoke tears off it after the crescent
      const [hx, hy] = hand(p, ang, 22);
      breathAt(hx, hy, 40, 9, { dr: rand(30, 60) });
      JobFX.add('claw', { x: p.x, y: p.y, z: 40, a: ang, len: 60, life: 0.2 });
      JobFX.fire(hx, hy, 22, 6, 0.3, 30);
      for (let i = 0; i < 4; i++) drift(hx, hy, 40, hx + Math.cos(ang + rand(-0.5, 0.5)) * 90, hy + Math.sin(ang + rand(-0.5, 0.5)) * 90, 44 + rand(-10, 10), { w: 1.8, life: 0.35 });
    } else {
      // pale breath peels off the end of the swing
      for (let i = 0; i < 6; i++) { const a = ang + rand(-0.9, 0.9); breathAt(p.x + Math.cos(a) * 60, p.y + Math.sin(a) * 60, 46, 1, { pal: 'pale', dr: rand(20, 40) }); }
      for (const s of allies()) breathAt(s.x, s.y, 24, 3, { pal: 'pale' });
    }
  };
  const ru0 = Rend.prototype.update;
  Rend.prototype.update = function (dt) {
    const o = this.o;
    // the Mourncaller's sickle is thrown wide and bends back onto the line he aimed
    if (o.seek && !o.seek.dead) o.aimA = angTo(this, o.seek);   // (Reaper's Reach: it hunts the one it bends to)
    if (o.aimA != null) { const d = Math.atan2(Math.sin(o.aimA - this.ang), Math.cos(o.aimA - this.ang)), turn = o.turn || 2.2; this.ang += Math.max(-turn * dt, Math.min(turn * dt, d)); }
    const had = new Set(this.hit);
    ru0.call(this, dt);
    if (!o.job) return;
    const c = Math.cos(this.ang), s = Math.sin(this.ang), arc = (q, R) => { const t = this.ang + q * 0.95; return [this.x + Math.cos(t) * R - c * 40, this.y + Math.sin(t) * R - s * 40]; };
    o.acc = (o.acc || 0) + dt;
    while (o.acc > 1 / 40) {
      o.acc -= 1 / 40;
      if (o.job === 'gloam') {
        // black fire licking off the crescent, tallest at its belly, and a low trail of it on the floor behind
        const q = rand(-0.85, 0.85), [fx, fy] = arc(q, 68 - rand(0, 12) * (1 - q * q));
        JobFX.fire(fx, fy, rand(14, 24) * (1 - q * q * 0.6), rand(4, 6), 0.22, 26);
        if (Math.random() < 0.45) JobFX.fire(this.x - c * 34 + rand(-16, 16), this.y - s * 34 + rand(-16, 16), rand(12, 22), 5, 0.32);
      } else if (Math.random() < 0.6) {
        // pale breath streaming off both horns
        for (const sd of [-1, 1]) { const [tx, ty] = arc(sd * 0.85, 66); drift(tx, ty, 30, tx - c * 70 + rand(-8, 8), ty - s * 70 + rand(-8, 8), 32 + rand(-6, 6), { pal: 'pale', w: 1.8, len: 0.5, life: 0.32 }); }
      }
    }
    for (const e of this.hit) {
      if (had.has(e) || e.dead) continue;
      if (o.job === 'gloam') {
        // a mote of darkness comes home to the blade, for the first two cut
        breathAt(e.x, e.y, 30, 5);
        if (++o.motes <= 2) { const P = G.player; drift(e.x, e.y, 34, P.x, P.y, 40, { w: 2, len: 0.45, life: 0.45 }); JobFX.add('twinkle', { x: e.x, y: e.y, z: 40, life: 0.4 }); }
        else JOB.motes = Math.max(0, JOB.motes - 1);
      } else {
        thread(e);
        breathAt(e.x, e.y, 30, 5, { pal: 'pale' });
        FX.burst(e.x, e.y, 6, PALE, { z: e.r, speed: 150 });
      }
    }
  };

  // ---------------------------------------------------------------- Vital Thrust
  const start0 = Player.prototype.startAttack, doHit0 = Player.prototype.doHit, strike0 = Player.prototype.strike;
  Player.prototype.startAttack = function (a, kind, moving) {
    start0.call(this, a, kind, moving);
    if (a !== VITAL || !JOB.on) return;
    const p = this, T = atkTimes(a);
    if (JOB.on === 'gloam') {
      // smoke gathers on the shadow hand behind the pommel
      emit(T.air, () => { const [hx, hy] = hand(p, p.atkAng + Math.PI, 8); breathAt(hx, hy, 50, 1, { dr: -rand(10, 20), r0: rand(14, 24), life: 0.25 }); });
    } else {
      // his shadows go for it first, so the hook takes it from behind
      const e = near(p, p.atkAng, 260);
      // they rise out of the floor on its far side, so it turns to them
      if (e) allies().forEach((s, i, all) => {
        const g = angTo(p, e) + (all.length > 1 ? (i / (all.length - 1) - 0.5) * 1.6 : 0);
        JobFX.add('pool', { x: s.x, y: s.y, r: 26, life: 0.4, seed: rand(9) });
        s.x = e.x + Math.cos(g) * (e.r + 46); s.y = e.y + Math.sin(g) * (e.r + 46); if (s.rig && s.rig.warp) s.rig.warp(s.x, s.y);
        JobFX.add('pool', { x: s.x, y: s.y, r: 30, life: 0.5, seed: rand(9) }); breathAt(s.x, s.y, 16, 6, { pal: 'pale', vz: rand(50, 90) });
        s.ang = angTo(s, e); if (s.rig) s.rig.ang = s.ang; s.startWindup(e, 'lunge');
      });
    }
  };
  Player.prototype.strike = function (e, dmg, a, isSkill) {
    if (JOB.on === 'mourn' && a === VITAL && e && G.allies.some(s => !s.dead && dist(s, e) < 170)) {
      const r = strike0.call(this, e, dmg, { ...a, back: true }, isSkill);
      if (r) { FX.ring(e.x, e.y, 10, 70, PALE, 0.3, 4); breathAt(e.x, e.y, 30, 8, { pal: 'pale', dr: rand(40, 70) }); }
      return r;
    }
    return strike0.call(this, e, dmg, a, isSkill);
  };
  Player.prototype.doHit = function (a) {
    doHit0.call(this, a);
    if (a !== VITAL || !JOB.on) return;
    const p = this, ang = this.atkAng, e = near(p, ang, VITAL.range + 30, 0.6);
    if (JOB.on === 'gloam') {
      JobFX.add('lance', { x: p.x, y: p.y, z: 34, a: ang, len: 250, life: 0.36 });
      const [hx, hy] = hand(p, ang, 20); breathAt(hx, hy, 44, 6);
      if (!e) return;
      // on through it into the next one in line, for half
      const d0 = dist(p, e), next = G.enemies.filter(q => q !== e && !q.dead).map(q => { const dx = q.x - p.x, dy = q.y - p.y, f = dx * Math.cos(ang) + dy * Math.sin(ang), sd = -dx * Math.sin(ang) + dy * Math.cos(ang); return { q, f, sd }; })
        .filter(v => v.f > d0 && v.f < d0 + 160 && Math.abs(v.sd) < 40 + v.q.r).sort((v1, v2) => v1.f - v2.f)[0];
      breathAt(e.x, e.y, 34, 5);
      if (next) later(0.07, () => {
        const q = next.q; if (q.dead) return;
        strike0.call(p, q, p.atkP * VITAL.mult * p.skillP * 0.5, { stagger: 7, kb: 160, tier: 2 }, true);
        bolt(e.x, e.y, 34, q.x, q.y, 34, 0.2); breathAt(q.x, q.y, 34, 6); FX.burst(q.x, q.y, 6, '#7a5cff', { z: q.r, speed: 160 });
      });
    } else {
      // the hook: the blade comes round behind it and is hauled back through, trailing pale breath
      const tx = e ? e.x : p.x + Math.cos(ang) * 130, ty = e ? e.y : p.y + Math.sin(ang) * 130;
      FX.slash({ src: { x: tx + Math.cos(ang) * 46, y: ty + Math.sin(ang) * 46 }, ang: ang + Math.PI, z: 32, r: 66, a0: -1.3, a1: 1.3, tilt: 0.1, w: 30, sweep: 0.1, life: 0.22, big: true, cols: GHOST_SLASH });
      for (let i = 0; i < 4; i++) drift(tx + Math.cos(ang) * 60 + rand(-14, 14), ty + Math.sin(ang) * 60 + rand(-14, 14), 30 + rand(-8, 8), p.x + Math.cos(ang) * 30, p.y + Math.sin(ang) * 30, 40, { pal: 'pale', w: 2, len: 0.5, life: 0.35 });
      if (e) { thread(e); breathAt(e.x, e.y, 30, 5, { pal: 'pale' }); }
    }
  };

  // ---------------------------------------------------------------- Shade Step
  const stepFx0 = Player.prototype.stepFx;
  Player.prototype.stepFx = function (was, pic) {
    if (!JOB.on) return stepFx0.call(this, was, pic);
    const p = this;
    if (JOB.on === 'gloam') {
      // where he was: a burst of black fire. Where he goes: the fire draws in and he forms out of it
      for (let i = 0; i < 6; i++) { const a = rand(TAU), r = rand(0, 18); JobFX.fire(was.x + Math.cos(a) * r, was.y + Math.sin(a) * r * 0.6, rand(46, 78), rand(7, 10), rand(0.35, 0.5)); }
      breathAt(was.x, was.y, 30, 10, { dr: rand(40, 70) });
      for (let i = 0; i < 6; i++) drift(was.x, was.y, 30 + rand(-10, 10), p.x + rand(-10, 10), p.y + rand(-6, 6), 34 + rand(-10, 10), { w: 2.2, len: 0.45, life: 0.28 });
      for (let i = 0; i < 12; i++) JobFX.add('breath', { cx: p.x, cy: p.y, a: rand(TAU), spin: i % 2 ? 1 : -1, speed: rand(5, 8), span: rand(1, 1.6), seed: rand(TAU), r0: rand(50, 70), dr: -rand(36, 50), z: rand(10, 60), vz: rand(-10, 20), climb: rand(-8, 8), w: rand(2, 3), dense: 1.1, life: rand(0.25, 0.4) });
      later(0.12, () => { for (let i = 0; i < 4; i++) JobFX.fire(p.x + rand(-16, 16), p.y + rand(-6, 6), rand(30, 50), 7, 0.3); });
    } else {
      // he goes down into his own shadow and comes up out of it; a pale handprint is left where he went in
      JobFX.add('pool', { x: was.x, y: was.y, r: 40, life: 0.6, seed: rand(9) });
      JobFX.add('palm', { x: was.x + Math.cos(p.aim + 2.2) * 18, y: was.y + Math.sin(p.aim + 2.2) * 18, a: p.aim, life: 1.6 });
      breathAt(was.x, was.y, 10, 6, { pal: 'pale', vz: rand(40, 70) });
      JobFX.add('pool', { x: p.x, y: p.y, r: 46, life: 0.55, seed: rand(9) });
      for (let i = 0; i < 10; i++) JobFX.add('breath', { cx: p.x, cy: p.y, a: rand(TAU), spin: i % 2 ? 1 : -1, speed: rand(2, 4), span: rand(0.8, 1.4), seed: rand(TAU), r0: rand(18, 30), dr: rand(6, 20), z: rand(0, 14), vz: rand(60, 110), climb: rand(0, 14), w: rand(1.8, 2.8), dense: 1, life: rand(0.4, 0.6), pal: i % 3 ? 'pale' : 'dark' });
    }
  };
  const du0 = Decoy.prototype.update, dh0 = Decoy.prototype.takeHit;
  Decoy.prototype.takeHit = function (dmg, src, opts = {}) {
    const r = dh0.call(this, dmg, src, opts);
    if (JOB.on === 'gloam' && r && src && !src.dead && G.enemies.includes(src)) this.grabIt(src);
    return r;
  };
  // the Gloamblade's shade: its shadow arm takes hold of whatever struck it, for half a second
  Decoy.prototype.grabIt = function (e) {
    if (this.grabbed) return;
    this.grabbed = e;
    const d = this, a = angTo(d, e), hold = { x: e.x, y: e.y };
    JobFX.add('maw', { src: d, e, a, life: 0.6, claw: true });
    breathAt(e.x, e.y, 30, 8, { dr: -rand(10, 20), r0: rand(26, 36) });
    emit(0.5, () => {
      if (e.dead || e.isBoss) return;   // (a boss has no such state: it would never get out of it)
      e.x = hold.x; e.y = hold.y; e.kx = e.ky = 0; e.state = 'recover'; e.t = -9; e.move = null;
      if (Math.random() < 0.5) JobFX.add('breath', { cx: e.x, cy: e.y, a: rand(TAU), spin: 1, speed: rand(5, 8), span: rand(1, 1.6), seed: rand(TAU), r0: e.r + 12, dr: -6, z: rand(8, 40), vz: 0, climb: rand(-6, 6), w: 2, dense: 1.05, life: 0.3 });
    });
  };
  Decoy.prototype.update = function (dt) {
    if (!JOB.on) return du0.call(this, dt);
    this.life -= dt; this.jolt -= dt; this.age = (this.age || 0) + dt;
    const p = G.player;
    if (JOB.on === 'gloam') {
      // it smoulders, and its arm stays a moving shadow
      if (Math.random() < dt * 9) breathAt(this.x + rand(-10, 10), this.y + rand(-4, 4), rand(10, 50), 1, { vz: rand(30, 60) });
      if (Math.random() < dt * 5) JobFX.fire(this.x + rand(-10, 10), this.y + rand(-4, 4), rand(14, 24), 4, 0.3);
      // (the film's wolves stand still unless told: the nearest is sent at it, as one would come in a fight)
      if (!this.lured && this.age > 0.2) {
        this.lured = true;
        const w = G.enemies.filter(e => !e.dead && !e.isBoss && typeof e.startWindup === 'function').sort((a, b) => dist(this, a) - dist(this, b))[0];
        if (w) { w.free = true; w.startWindup(this, 'lunge'); this.lure = w; }
      }
      if (!this.grabbed && this.lure && this.age > 0.9 && dist(this, this.lure) < 240) this.grabIt(this.lure);
    } else {
      if (Math.random() < dt * 8) breathAt(this.x + rand(-10, 10), this.y + rand(-4, 4), rand(6, 40), 1, { pal: 'pale', vz: rand(30, 60) });
      // as it fades it swings its scythe once: a small hit that threads what it touches
      if (!this.swung && !this.burst && this.life < 0.42) {   // (with Burst Decoy it writhes and bursts instead)
      
        this.swung = true;
        FX.slash({ src: this, ang: this.ang, z: 34, r: 110, a0: 1.8, a1: -1.6, tilt: 0.1, w: 36, sweep: 0.14, life: 0.26, big: true, cols: GHOST_SLASH });
        later(0.07, () => {
          for (const e of G.enemies) {
            if (e.dead || dist(this, e) > 130 + e.r || Math.abs(angDiff(this.ang, angTo(this, e))) > 1.4) continue;
            strike0.call(p, e, p.atkP * 0.6 * p.skillP, { stagger: 4, kb: 90, tier: 1 }, true); thread(e); FX.burst(e.x, e.y, 5, PALE, { z: e.r, speed: 140 });
          }
        });
      }
    }
    if (this.life <= 0) {
      this.dead = true;
      if (JOB.on === 'gloam') { breathAt(this.x, this.y, 30, 10, { dr: rand(30, 60) }); for (let i = 0; i < 3; i++) JobFX.fire(this.x + rand(-10, 10), this.y + rand(-4, 4), rand(20, 34), 6, 0.3); }
      else breathAt(this.x, this.y, 30, 12, { pal: 'pale', dr: rand(30, 60), vz: rand(20, 50) });
    }
  };

  // ---------------------------------------------------------------- Cyclone Cut
  const spinFx0 = Player.prototype.spinFx, upd0 = Player.prototype.updateSpin, pose0 = Player.prototype.spinPose;
  const R0 = CYCLONE.range;
  // the Gloamblade's reach grows a twentieth a turn after the first three, up to a quarter more
  const grow = S => 1 + Math.min(0.25, Math.max(0, S.cut - 3) * 0.05);
  Player.prototype.spinFx = function () {
    if (!JOB.on) return spinFx0.call(this);
    const p = this, S = this.spin;
    if (JOB.on !== 'mourn') return;
    // his shadows close in round him and run the circle with him while he turns
    const list = allies().map((s, i, all) => ({ s, a0: i / all.length * TAU }));
    JobFX.add('emit', { life: 30, tick: (q, dt) => {
      if (p.state !== 'spin' || p.spin !== S) { q.life = 0; return; }
      for (const { s, a0 } of list) {
        if (s.dead) continue;
        const a = a0 + q.t * 5.5, tx = p.x + Math.cos(a) * 96, ty = p.y + Math.sin(a) * 96, k = Math.min(1, dt * 9);
        s.x += (tx - s.x) * k; s.y += (ty - s.y) * k; s.ang = a + Math.PI / 2; if (s.rig) s.rig.ang = s.ang;
        s.state = 'idle'; s.kx = s.ky = 0;
        if (Math.random() < dt * 10) breathAt(s.x, s.y, rand(10, 30), 1, { pal: 'pale', life: 0.3 });
      }
    } });
  };
  Player.prototype.updateSpin = function (dt) {
    if (!JOB.on) { const S = this.spin; if (!OLD && !S.out) { const b = this.t / CYCLONE.every; this.z = Math.floor(b) % 2 ? 7 * Math.sin(Math.PI * (b % 1)) : 0; } return upd0.call(this, dt); }
    const S = this.spin, cut0 = S.cut;
    if (!OLD && !S.out) { const b = this.t / CYCLONE.every, ph = b % 1; this.z = Math.floor(b) % 2 ? 7 * Math.sin(Math.PI * ph) : 0; }
    if (JOB.on === 'gloam') CYCLONE.range = R0 * grow(S);
    upd0.call(this, dt);
    CYCLONE.range = R0;
    if (S.cut === cut0 || S.out) return;
    const p = this, a = 1.45 - Math.PI * (S.cut - 1);
    if (JOB.on === 'gloam') {
      // the arm thrown out as a whip, sweeping the same half turn as the blade on the other side
      const r = R0 * grow(S) * 1.1, w0 = p.thU - a + Math.PI;
      JobFX.add('whip', { src: p, a0: w0, a1: w0 - Math.PI, r, life: 0.26 });
      // the smoke it is made of, swept round with it: a soft dark band riding the whip's outer half
      for (let i = 0; i < 3; i++) JobFX.add('breath', { cx: p.x, cy: p.y, a: w0 + rand(-0.2, 0.2), spin: -1, speed: Math.PI / CYCLONE.every * rand(0.9, 1.05), span: rand(0.9, 1.3), seed: rand(TAU), r0: r * rand(0.6, 0.95), dr: r * 0.08, z: 30 + rand(-5, 5), vz: rand(-5, 10), climb: rand(-4, 4), w: rand(2.8, 3.8), dense: 1.2, life: rand(0.22, 0.3) });
      const tip = w0 - Math.PI * 0.6; breathAt(p.x + Math.cos(tip) * r, p.y + Math.sin(tip) * r, 30, 2);
      if (S.cut % 2) JobFX.fire(p.x + Math.cos(tip) * r * 0.9, p.y + Math.sin(tip) * r * 0.9, rand(16, 26), 5, 0.3);
    } else {
      // pale breath wound round him the way the blade turns
      for (let i = 0; i < 2; i++) JobFX.add('breath', { cx: p.x, cy: p.y, a: p.thU - a + rand(-0.4, 0.4), spin: -1, speed: rand(7, 10), span: rand(1, 1.6), seed: rand(TAU), r0: rand(70, 100), dr: rand(-10, 10), z: rand(20, 46), vz: rand(-5, 15), climb: rand(-6, 6), w: rand(1.8, 2.6), dense: 1, life: rand(0.25, 0.35), pal: 'pale' });
    }
  };
  // Cyclone Cut, for every job including the base one (user, 2026-12-02: "the character is a spinning top"). The game
  // turns the whole body as one piece at one speed, feet and all. Here each half turn is a step:
  //   - the turn is slow at the plant and fastest through the cut
  //   - the chest leads and the hips follow; the head trails behind, then catches up
  //   - he sinks into each cut and comes up between, leaning away from the blade
  //   - the sword arm draws in at the plant and is thrown out through the cut, low on one turn and high on the next
  //   - the feet take turns: one stays under him and swivels, the other lifts, steps round and sets down
  //   ?oldspin=1 films the game's own spin, to compare
  const OLD = false;
  const sm = x => x * x * (3 - 2 * x), cl = x => Math.max(0, Math.min(1, x));
  Player.prototype.spinPose = function (base) {
    if (OLD || this.spin.out > 0) {
      const q = pose0.call(this, base);
      if (!OLD && JOB.on === 'gloam' && this.spin.out <= 0) q.hL = { f: -4, s: -36, u: 60 };
      return q;
    }
    const turn = -Math.PI, b = this.t / CYCLONE.every, beat = Math.floor(b), ph = b - beat, hi = beat % 2 === 1, S = AP.REAP.S;
    const e = ph - Math.sin(TAU * ph) / TAU * 0.75;                         // eased turn: 0.25x at the plant, 1.75x at the cut
    const swing = Math.sin(Math.PI * ph);                                     // 0 at the plant, 1 at the cut
    const h = ph < 0.45 ? 0.2 * ph / 0.45 : 0.2 + 0.8 * sm((ph - 0.45) / 0.45 > 1 ? 1 : (ph - 0.45) / 0.45);   // the head: holds, then whips round
    const q = clonePose(S);
    q.k = 9;
    q.spin = turn * (beat + e);
    q.twist = S.twist + turn / Math.PI * 0.42 * swing;                        // the chest ahead of the hips
    q.headYaw = Math.max(-0.7, Math.min(0.7, turn * (h - e)));
    // two kinds of turn, one after the other: low (bent over a flat sweep at knee height) and high (tall, blade
    // over his shoulder, a little hop). The silhouette changes every half turn instead of staying one shape
    if (hi) { q.crouch = S.crouch - 2 - 8 * swing; q.leanF = 0.04 - 0.14 * swing; q.leanS = 0.12 + 0.24 * swing; }
    else { q.crouch = S.crouch + 4 + 14 * swing; q.leanF = 0.16 + 0.34 * swing; q.leanS = 0.1 + 0.2 * swing; }
    const out = 0.5 + 0.5 * swing;
    q.hR = hi ? { f: 2 + 4 * swing, s: 16 + 14 * out, u: 60 + 26 * swing } : { f: 6 + 8 * swing, s: 18 + 18 * out, u: 46 - 14 * swing };
    q.hL = hi ? { f: 4 - 8 * swing, s: -14 - 8 * swing, u: 62 + 6 * swing } : { f: 6 - 10 * swing, s: -16 - 14 * swing, u: 48 };
    q.bPitch = hi ? 0.15 + 0.45 * swing : -0.15 - 0.3 * swing;
    // the feet: the pivot foot under him swivels; the other lifts, swings round behind and sets down wide
    const piv = hi ? 'R' : 'L', sw = hi ? 'L' : 'R', sp = piv === 'L' ? -1 : 1, ss = -sp;
    const up = Math.sin(Math.PI * cl(ph / 0.8)), go = sm(cl(ph / 0.85));
    q.feet = {};
    q.feet[piv] = { f: 1, s: sp * 4, u: 0 };
    q.feet[sw] = { f: 4 - 16 * Math.sin(Math.PI * go), s: ss * (4 + 9 * go - 3 * Math.sin(Math.PI * go)), u: (hi ? 4 : 9) * up };
    if (hi) { q.feet[piv].u = 0; }
    if (q.st) q.st = { ...q.st, h: q.st.h + (hi ? 1.5 : -3) * swing };
    // a quick gather before the first turn: wound up the other way, low, the blade back
    if (b < 0.45) { const g = 1 - sm(b / 0.45); q.twist += 1.1 * g; q.crouch += 8 * g; q.spin -= turn * 0.25 * g; }
    // the jobs keep the low/high turns: the Gloamblade's shadow arm is flung out wide on the other side, and the
    // Mourncaller has both hands on the haft, the scythe out flat (high over his head on the high turns)
    if (JOB.on === 'gloam') q.hL = hi ? { f: 0, s: -24 - 12 * out, u: 64 + 10 * swing } : { f: 2, s: -26 - 14 * out, u: 50 };
    else if (JOB.on === 'mourn') { const u = hi ? 62 + 22 * swing : 46 - 10 * swing; q.hR = { f: 4 + 6 * swing, s: 20 + 14 * out, u }; q.hL = { f: 2, s: 8 + 8 * out, u: u + 2 }; }
    return q;
  };

  // a pale handprint on the floor, where the Mourncaller went down into his shadow
  const ground0 = JobFX.drawGround.bind(JobFX);
  JobFX.drawGround = function (g) {
    ground0(g);
    const L = PixLayer.begin(g), cols = [packRGB(70, 60, 110), packRGB(150, 136, 200), packRGB(214, 204, 244)];
    for (const q of this.list) {
      if (q.kind !== 'palm' || q.t < 0) continue;
      const k = q.t / q.life, fade = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1, c = cols[fade > 0.66 ? 2 : fade > 0.33 ? 1 : 0];
      const P = (f, s) => [Math.round(scrX(q.x + Math.cos(q.a) * f - Math.sin(q.a) * s, q.y + Math.sin(q.a) * f + Math.cos(q.a) * s) * ART_S), Math.round(scrY(q.x + Math.cos(q.a) * f - Math.sin(q.a) * s, q.y + Math.sin(q.a) * f + Math.cos(q.a) * s) * ART_S)];
      const [cx, cy] = P(0, 0); L.oval(cx, cy, 3, 2, c);
      for (const [s, len] of [[-4, 7], [-1.5, 9], [1.5, 9], [4, 7.5], [6, 4]]) { const [x0, y0] = P(3, s * (s === 6 ? 0.9 : 1)), [x1, y1] = P(3 + len, s * 1.25); L.line(x0, y0, x1, y1, c); }
    }
    L.end();
  };

  // ================================================================ the five skills taken from bosses

  // ---------------------------------------------------------------- Alpha Lunge
  const lfx0 = Player.prototype.lungeFx, rush0 = Player.prototype.updateRush;
  Player.prototype.lungeFx = function () {
    if (!JOB.on) return lfx0.call(this);
    const p = this, ang = this.atkAng, c = Math.cos(ang), n = Math.sin(ang);
    if (JOB.on === 'gloam') {
      // his shadow arm stretched out ahead as a claw of smoke the whole way (user, 2026-12-02: no big mouths on bites)
      const head = { x: p.x + c * 130, y: p.y + n * 130, r: 10 };
      JobFX.add('maw', { src: p, e: head, a: ang, life: LUNGE.dur + 0.18, claw: true, tick: () => { head.x = p.x + c * 130; head.y = p.y + n * 130; } });
      p.bitten = [];
    } else {
      // a wolf of his shadows comes up beside him and runs it with him. If Ashfang's shadow is out it does that
      // instead; if not, this one lunges too, at half of what Ashfang would
      if (!G.allies.some(a => a.type === 'ashfang' && !a.dead)) {
        const sd = c > 0 ? -1 : 1, sx = p.x - n * 46 * sd, sy = p.y + c * 46 * sd, w = new Wolf('fangling', sx, sy, 'ally', 2);
        w.ang = ang; w.rig.reset(sx, sy, ang); w.pale = true; G.allies.push(w);
        JobFX.add('pool', { x: sx, y: sy, r: 28, life: 0.4, seed: rand(9) }); breathAt(sx, sy, 16, 6, { pal: 'pale', vz: rand(50, 90) });
        JobFX.add('emit', { life: 1.2, tick: (q) => {
          if (q.t < LUNGE.dur) { w.x = p.x - n * 52 * sd - c * 6; w.y = p.y + c * 52 * sd - n * 6; w.ang = ang; w.state = 'idle'; if (Math.random() < 0.6) drift(w.x, w.y, 20, w.x - c * 60, w.y - n * 60, 22, { pal: 'pale', w: 1.8, life: 0.3 }); return; }
          if (!q.went) { q.went = true; const e = G.enemies.filter(f => !f.dead).sort((a, b) => dist(w, a) - dist(w, b))[0]; if (e) { w.dmgK = 0.5; w.startWindup(e, 'lunge'); w.t = 0.25; } }
          if (q.t > 1.0 && !q.gone) { q.gone = true; breathAt(w.x, w.y, 20, 10, { pal: 'pale', dr: rand(30, 50) }); G.allies.splice(G.allies.indexOf(w), 1); }
        } });
      }
    }
    for (let i = 0; i < 6; i++) drift(p.x - n * rand(-20, 20), p.y + c * rand(-20, 20), rand(16, 50), p.x + c * 160, p.y + n * 160, 30, { pal: JOB.on === 'mourn' ? 'pale' : 'dark', w: 2, len: 0.5, life: 0.3 });
  };
  // the Mourncaller twirls the scythe in front of him as he goes (user, 2026-12-02: "the scythe be spun for the attack"):
  // gripped at the middle of the haft, both hands forward, the blade whirling round flat like a wheel of pale cuts
  const cpose0 = Player.prototype.computePose;
  Player.prototype.computePose = function () {
    if (JOB.on !== 'mourn' || this.state !== 'rush') return cpose0.call(this);
    const q = clonePose(PP.rush), k = Math.min(1, this.t / LUNGE.dur);
    q.hR = { f: 26, s: 5, u: 60 }; q.hL = { f: 23, s: -3, u: 60 };
    q.bYaw = 0.6 - TAU * 1.75 * (k * (2 - k)) ; q.bPitch = 0.08; q.twist = -0.1; q.k = 14;
    return q;
  };
  Player.prototype.updateRush = function (dt) {
    if (JOB.on === 'mourn' && this.t === 0) {
      // the blade's wheel: pale cuts going round in front of him, one after another
      const p = this, hub = { x: p.x, y: p.y, z: 0 }, ang = this.atkAng;
      JobFX.add('emit', { life: LUNGE.dur + 0.1, tick: () => { hub.x = p.x + Math.cos(ang) * 30; hub.y = p.y + Math.sin(ang) * 30; } });
      for (let i = 0; i < 4; i++) later(i * LUNGE.dur / 4, () => FX.slash({ src: hub, ang, z: 50, r: 66, a0: 1.2 - i * 1.6, a1: 1.2 - i * 1.6 - Math.PI * 1.2, tilt: 0.12, w: 26, sweep: LUNGE.dur / 3, life: 0.16, cols: GHOST_SLASH }));
    }
    rush0.call(this, dt);
    if (!JOB.on) return;
    const p = this, c = Math.cos(this.atkAng), n = Math.sin(this.atkAng);
    if (Math.random() < 0.8) drift(p.x + rand(-14, 14), p.y + rand(-14, 14), rand(14, 50), p.x - c * 90, p.y - n * 90, rand(14, 50), { pal: JOB.on === 'mourn' ? 'pale' : 'dark', w: 1.8, len: 0.6, life: 0.25 });
    // the Gloamblade: what the claw catches, it holds, and drags along to the end of the lunge
    if (JOB.on === 'gloam' && p.bitten) {
      for (const e of p.rushSet) if (!p.bitten.includes(e) && !e.dead && !e.isBoss) { p.bitten.push(e); breathAt(e.x, e.y, 30, 8); }
      for (const e of p.bitten) { if (e.dead) continue; e.x = p.x + c * (60 + e.r); e.y = p.y + n * (60 + e.r); e.kx = e.ky = 0; e.state = 'recover'; e.t = -9; }
      if (p.state !== 'rush') { for (const e of p.bitten) { e.kx = c * 380; e.ky = n * 380; breathAt(e.x, e.y, 30, 6); } p.bitten = null; }
    }
  };

  // ---------------------------------------------------------------- Toll
  const toll0 = Player.prototype.toll;
  Player.prototype.toll = function () {
    if (!JOB.on) return toll0.call(this);
    const p = this, x = this.x + Math.cos(this.atkAng) * 26, y = this.y + Math.sin(this.atkAng) * 26;
    this.ringOut({ x, y, r: 36, far: KNELL.r, speed: KNELL.speed, w: 24, tall: 11 }, this.atkP * KNELL.mult * this.skillP, KNELL);
    FX.crack(x, y, 60); Cam.shake(7, 0.25);
    const out = KNELL.r / KNELL.speed;
    if (JOB.on === 'gloam') {
      // the fist goes into the floor, and a ring of black fire runs out from it
      // (plan 17 step 7: the flames burst up round where the fist went in, out ahead of him and kept low, so that they
      // never stand up over him and hide him; before, five tall ones rose on his own spot)
      const fx = this.x + Math.cos(this.atkAng) * 44, fy = this.y + Math.sin(this.atkAng) * 44;
      JobFX.add('pool', { x: fx, y: fy, r: 44, life: 0.6, seed: rand(9) });
      for (let i = 0; i < 6; i++) { const a = this.atkAng + (i - 2.5) * 0.55, d = rand(16, 28); JobFX.fire(fx + Math.cos(a) * d, fy + Math.sin(a) * d * 0.7, rand(22, 34), 7, 0.32); }
      FX.bitBurst(fx, fy, 6, 10, { speed: 220, up: 220, life: 0.5, cols: ['#f6ecff', '#b070ff', '#2a0c4c'] });
      emit(out, (t) => { const r = 36 + KNELL.speed * t; for (let i = 0; i < 9; i++) { const a = rand(TAU); JobFX.fire(x + Math.cos(a) * r, y + Math.sin(a) * r, rand(16, 30), 6, 0.26); } });
    } else {
      // the haft goes into the floor and the blade rings: pale rings, one after another, with breath on the first
      for (let i = 0; i < 3; i++) later(i * 0.12, () => FX.ring(x, y, 20, KNELL.r * (1 - i * 0.18), PALE, out * (1 + i * 0.2), 5 - i));
      emit(out, (t) => { const r = 36 + KNELL.speed * t; for (let i = 0; i < 3; i++) { const a = rand(TAU); breathAt(x + Math.cos(a) * r, y + Math.sin(a) * r, 14, 1, { pal: 'pale', vz: rand(40, 80) }); } });
      // his shadows inside the ring answer it: they go at once, and fight faster for a while
      for (const s of allies()) {
        if (dist(s, { x, y }) > KNELL.r) continue;
        later(dist(s, { x, y }) / KNELL.speed, () => {
          const e = G.enemies.filter(f => !f.dead).sort((a, b) => dist(s, a) - dist(s, b))[0];
          FX.ring(s.x, s.y, 10, 50, PALE, 0.3, 4); if (e) send(s, e);
          emit(4, () => { if (!s.dead && Math.random() < 0.35) JobFX.add('breath', { cx: s.x, cy: s.y, a: rand(TAU), spin: 1, speed: rand(5, 8), span: rand(1, 1.6), seed: rand(TAU), r0: s.r + 10, dr: rand(-4, 6), z: rand(6, 30), vz: rand(10, 30), climb: rand(-4, 8), w: 1.8, dense: 1, life: 0.35, pal: 'pale' }); });
        });
      }
    }
  };

  // ---------------------------------------------------------------- the strike rules the twists change
  const strike1 = Player.prototype.strike;
  Player.prototype.strike = function (e, dmg, a, isSkill) {
    // the Gloamblade's Toll: the ring pulls small things a step in toward him, instead of throwing them out
    if (JOB.on === 'gloam' && a === KNELL && e && !e.isBoss) {
      const r = strike1.call(this, e, dmg, { ...a, kb: 1 }, isSkill);
      if (r && !e.dead) { const g = angTo(e, this); e.kx = Math.cos(g) * 320; e.ky = Math.sin(g) * 320; breathAt(e.x, e.y, 24, 4); }
      return r;
    }
    // the Mourncaller's Outcry: what it kills is more likely to leave an Arise flame (looks: pale motes rise off what it hits)
    if (JOB.on === 'mourn' && a && a.id === 'OUTCRY') {
      const r = strike1.call(this, e, dmg, a, isSkill);
      if (r) for (let i = 0; i < 4; i++) JobFX.add('twinkle', { x: e.x + rand(-12, 12), y: e.y + rand(-8, 8), z: rand(20, 50), life: 0.6 });
      return r;
    }
    return strike1.call(this, e, dmg, a, isSkill);
  };

  // ---------------------------------------------------------------- Web Trap
  const trap0 = Player.prototype.throwTrap, web0 = ShadeWeb.prototype.update;
  Player.prototype.throwTrap = function () {
    const n0 = G.projectiles.length;
    trap0.call(this);
    if (!JOB.on) return;
    const w = G.projectiles.slice(n0).find(q => q instanceof ShadeWeb);
    if (!w) return;
    w.job = JOB.on;
    const p = this, [hx, hy] = hand(p, this.atkAng, 20), pal = JOB.on === 'mourn' ? 'pale' : 'dark';
    // the threads stream out to where it lands: off his shadow hand, or off the scythe's tip
    for (let i = 0; i < 8; i++) { const a = rand(TAU), r = rand(0.4, 1) * TRAP.r; drift(hx, hy, 40, w.x + Math.cos(a) * r, w.y + Math.sin(a) * r, 4, { pal, w: 1.4, len: 0.7, wave: 6, life: TRAP.fly + 0.1, delay: 0 }); }
    if (JOB.on === 'gloam') breathAt(hx, hy, 44, 6);
  };
  ShadeWeb.prototype.update = function (dt) {
    const had = new Set(this.done), landed = this.t >= this.fly;
    web0.call(this, dt);
    if (!this.job) return;
    if (!landed && this.t >= this.fly) {
      if (this.job === 'gloam') for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; JobFX.fire(this.x + Math.cos(a) * this.r * 0.9, this.y + Math.sin(a) * this.r * 0.9, rand(14, 22), 5, 0.3); }
      else for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; breathAt(this.x + Math.cos(a) * this.r * 0.9, this.y + Math.sin(a) * this.r * 0.9, 6, 1, { pal: 'pale', vz: rand(30, 60) }); }
    }
    for (const e of this.done) {
      if (had.has(e) || e.dead) continue;
      if (this.job === 'gloam') {
        // what it catches burns in black fire for 2 s
        const P = G.player; let acc = 0;
        emit(2, (t) => { if (e.dead) return; if (Math.random() < 0.5) JobFX.fire(e.x + rand(-e.r, e.r) * 0.6, e.y + rand(-4, 4), rand(18, 30), 6, 0.3); if ((acc += 1 / 30) >= 0.5) { acc = 0; strike0.call(P, e, P.atkP * 0.12 * P.skillP, { stagger: 0, kb: 1, tier: 1 }, true); } });
      } else {
        // everything it catches is threaded, and his shadows go for it first
        thread(e); breathAt(e.x, e.y, 20, 5, { pal: 'pale' });
        allies().forEach((s, i) => later(0.1 + i * 0.08, () => send(s, e)));
      }
    }
  };

  // ---------------------------------------------------------------- Outcry
  const RAY_G = [[150, 104, 255], [104, 48, 226], [46, 18, 112], [30, 10, 70], [16, 6, 36], [10, 4, 24], [58, 24, 146]].map(c => packRGB(...c));
  const RAY_M = [[246, 240, 255], [120, 104, 170], [90, 80, 130], [170, 156, 210], [200, 190, 236], [226, 220, 248], [250, 248, 255]].map(c => packRGB(...c));
  const rayDraw0 = OutcryRay.prototype.draw, rayUpd0 = OutcryRay.prototype.update;
  OutcryRay.prototype.draw = function (ctx) {
    if (!JOB.on) return rayDraw0.call(this, ctx);
    const keep = SHADE_RAY.slice(), use = JOB.on === 'gloam' ? RAY_G : RAY_M;
    for (let i = 0; i < use.length; i++) SHADE_RAY[i] = use[i];
    try { rayDraw0.call(this, ctx); } finally { for (let i = 0; i < keep.length; i++) SHADE_RAY[i] = keep[i]; }
  };
  OutcryRay.prototype.update = function (dt) {
    rayUpd0.call(this, dt);
    if (!JOB.on || this.dead) return;
    const P = this.P, [hx, hy] = hand(P, P.atkAng, 40);
    if (this.k < 0) {
      // it gathers: breaths drawn in onto his shadow hand, or onto the scythe's edge
      if (Math.random() < dt * 30) { const a = rand(TAU), r = rand(50, 90); drift(hx + Math.cos(a) * r, hy + Math.sin(a) * r, 46 + rand(-20, 20), hx, hy, 46, { pal: JOB.on === 'mourn' ? 'pale' : 'dark', w: 1.8, len: 0.5, life: 0.3 }); }
      return;
    }
    if (JOB.on === 'gloam') {
      // a low wall of black fire left along the line it sweeps, burning for 2 s
      this.acc = (this.acc || 0) + dt;
      while (this.acc > 1 / 50) { this.acc -= 1 / 50; const d = rand(60, this.len); JobFX.fire(P.x + Math.cos(this.ang) * d, P.y + Math.sin(this.ang) * d, rand(18, 30), 6, 2); }
    } else if (Math.random() < dt * 20) { const d = rand(60, this.len); breathAt(P.x + Math.cos(this.ang) * d, P.y + Math.sin(this.ang) * d, 20, 1, { pal: 'pale', vz: rand(30, 60) }); }
  };

  // ---------------------------------------------------------------- Gravecall
  // While Gravecall plays, its flames are the job's own: black fire tongues for the Gloamblade, pale breath for the
  // Mourncaller (the base skill burns violet shadow flame)
  let inGrave = false, fn = 0;
  const flame0 = FX.flame.bind(FX);
  FX.flame = (x, y, o = {}) => {
    if (!inGrave || !JOB.on) return flame0(x, y, o);
    if (++fn % (JOB.on === 'gloam' ? 4 : 5)) return;
    if (JOB.on === 'gloam') JobFX.fire(x, y, (o.h || 30) * 0.9, (o.w || 8) * 0.7, Math.max(0.22, o.life || 0.3));
    else breathAt(x, y, 8, 1, { pal: 'pale', vz: rand(50, 90), life: rand(0.3, 0.45) });
  };
  const inG = f => (...r) => { inGrave = true; try { return f(...r); } finally { inGrave = false; } };
  Grave.step = inG(Grave.step.bind(Grave));
  const call0 = inG(Grave.call.bind(Grave)), rise0 = inG(Grave.rise.bind(Grave)), end0 = inG(Grave.end.bind(Grave));
  Grave.call = function (p) {
    // the Mourncaller's call reaches a fifth further
    const r0 = GRAVE.r;
    if (JOB.on === 'mourn') GRAVE.r = r0 * 1.2;
    try { call0(p); } finally { GRAVE.r = r0; }
    if (JOB.on === 'mourn') { FX.ring(p.x, p.y, 20, r0 * 1.2, PALE, r0 * 1.2 / GRAVE.speed, 5); breathAt(p.x, p.y, 10, 10, { pal: 'pale', dr: rand(40, 80), vz: rand(30, 60) }); }
    if (JOB.on === 'gloam') { JobFX.add('pool', { x: p.x, y: p.y, r: 60, life: 0.9, seed: rand(9) }); for (let i = 0; i < 6; i++) JobFX.fire(p.x + rand(-30, 30), p.y + rand(-16, 16), rand(30, 60), 8, 0.5); }
  };
  Grave.rise = function (q) {
    rise0(q);
    if (JOB.on === 'gloam') {
      // they come up out of black fire
      for (let i = 0; i < 4; i++) JobFX.fire(q.x + rand(-16, 16), q.y + rand(-8, 8), rand(40, 70), 8, rand(0.4, 0.6));
      breathAt(q.x, q.y, 20, 5);
    } else if (JOB.on === 'mourn') {
      // they come up in pale light, as if lifted
      JobFX.add('pool', { x: q.x, y: q.y, r: 30, life: 0.6, seed: rand(9) });
      for (let i = 0; i < 8; i++) JobFX.add('breath', { cx: q.x, cy: q.y, a: rand(TAU), spin: i % 2 ? 1 : -1, speed: rand(2, 4), span: rand(0.8, 1.4), seed: rand(TAU), r0: rand(12, 22), dr: rand(4, 12), z: rand(0, 10), vz: rand(70, 120), climb: rand(0, 14), w: rand(1.8, 2.6), dense: 1, life: rand(0.5, 0.7), pal: 'pale' });
      for (let i = 0; i < 4; i++) JobFX.add('twinkle', { x: q.x + rand(-14, 14), y: q.y + rand(-8, 8), z: rand(20, 60), life: 0.6 });
    }
  };
  Grave.end = function (w) {
    end0(w);
    if (JOB.on !== 'gloam') return;
    // the Gloamblade's risen dead burst in black fire when they fall again
    for (let i = 0; i < 6; i++) { const a = rand(TAU), r = rand(0, 24); JobFX.fire(w.x + Math.cos(a) * r, w.y + Math.sin(a) * r * 0.6, rand(40, 70), 8, 0.45); }
    breathAt(w.x, w.y, 24, 8, { dr: rand(40, 70) });
    const P = G.player;
    for (const e of G.enemies) if (!e.dead && dist(e, w) < 90 + e.r) strike0.call(P, e, P.atkP * 0.8 * P.skillP, { stagger: 6, kb: 200, tier: 2 }, true);
  };

  // ================================================================ upgrades, and the small things every skill shares
  // (user, 2026-12-02: "make sure any animations that change based on upgrades are accounted for too")

  // No mouth drawn on a bite (user, 2026-12-02: "the big mouth appearing on attacks by bites is a bit tacky").
  // In the game this is FX.bite (js/fx/fx.js), used by every wolf, Ashfang, the Matron and the beasts of the deeps.
  FX.bite = () => {};

  // the skill effects' sparks and flares in the job's colours (the base ones are the hero's blue)
  const AIR = { gloam: DARK_SLASH.map(h => packRGB(...hexRGB(h))), mourn: GHOST_SLASH.map(h => packRGB(...hexRGB(h))) };
  const SHARD = { gloam: [[214, 198, 255], [106, 72, 224], [42, 20, 120]], mourn: [[250, 248, 255], [200, 190, 236], [120, 104, 170]] };
  const sadd0 = SkillFX.add.bind(SkillFX);
  SkillFX.add = (kind, x, y, o = {}) => {
    if (jobFlames && JOB.on && kind === 'tongues') return null;   // (the base skill's violet crystal spikes: the job's fire stands in for them)
    if (JOB.on && o.cols && o.cols.length === 4 && skfAir().every((c, i) => c === o.cols[i])) o = { ...o, cols: AIR[JOB.on] };
    if (JOB.on && kind === 'shards' && o.cols && o.cols[0] === SKF[4]) o = { ...o, cols: SHARD[JOB.on].map(c => skfPack(...c)) };
    return sadd0(kind, x, y, o);
  };
  // any shadow flame the base skills make, in the job's own: black fire tongues, or pale breath
  let jobFlames = 0, fc = 0;
  const flame1 = FX.flame;
  FX.flame = (x, y, o = {}) => {
    if (!jobFlames || !JOB.on) return flame1(x, y, o);
    if (++fc % 2) return;
    if (JOB.on === 'gloam') JobFX.fire(x, y, (o.h || 30) * 0.9, (o.w || 8) * 0.7, Math.max(0.22, o.life || 0.3));
    else breathAt(x, y, 8, 1, { pal: 'pale', vz: rand(50, 90), life: rand(0.3, 0.45) });
  };
  const withJobFlames = f => function (...r) { jobFlames++; try { return f.apply(this, r); } finally { jobFlames--; } };

  // ---- Twin Rend (A): handled where the crescents are thrown (the Mourncaller's two curve in and cross)
  // ---- Rend Step (B): he goes to the first enemy it hits the job's way: through black fire, or down through his shadow
  const rstep0 = Player.prototype.rendStep;
  Player.prototype.rendStep = function (e) {
    const was = { x: this.x, y: this.y };
    rstep0.call(this, e);
    if (!JOB.on || dist(was, this) < 20) return;
    if (JOB.on === 'gloam') {
      for (let i = 0; i < 4; i++) JobFX.fire(was.x + rand(-14, 14), was.y + rand(-8, 8), rand(40, 64), 8, 0.4);
      for (let i = 0; i < 4; i++) drift(was.x, was.y, 34, this.x, this.y, 34, { w: 2, len: 0.5, life: 0.25 });
      later(0.05, () => { for (let i = 0; i < 3; i++) JobFX.fire(this.x + rand(-12, 12), this.y + rand(-6, 6), rand(30, 50), 7, 0.3); });
    } else {
      JobFX.add('pool', { x: was.x, y: was.y, r: 34, life: 0.5, seed: rand(9) }); JobFX.add('pool', { x: this.x, y: this.y, r: 38, life: 0.5, seed: rand(9) });
      breathAt(this.x, this.y, 10, 8, { pal: 'pale', vz: rand(60, 100) });
      // and as he comes up he whips the scythe round in one full turn (user, 2026-12-02: "rend step for scythe should
      // have the dude spin at the end of the teleport too"): a pale ring of a cut, a small hit that threads
      const p = this;
      p.rsAt = G.simTime;
      later(0.04, () => {
        FX.slash({ src: p, ang: p.thU, z: 36, r: 118, a0: 1.4, a1: 1.4 - TAU, tilt: 0.06, w: 32, sweep: RS_SPIN * 0.75, life: RS_SPIN, big: true, cols: GHOST_SLASH });
        for (let i = 0; i < 8; i++) JobFX.add('breath', { cx: p.x, cy: p.y, a: rand(TAU), spin: -1, speed: rand(8, 11), span: rand(1, 1.6), seed: rand(TAU), r0: rand(70, 100), dr: rand(-10, 20), z: rand(20, 44), vz: rand(-5, 15), climb: rand(-6, 6), w: rand(1.8, 2.6), dense: 1, life: rand(0.25, 0.35), pal: 'pale' });
        for (const f of G.enemies) if (!f.dead && dist(p, f) < 120 + f.r) { strike0.call(p, f, p.atkP * 0.3 * p.skillP, { stagger: 2, kb: 120, tier: 1 }, true); thread(f); }
      });
    }
  };
  // the turn itself: both hands on the haft, the scythe out flat, the whole body round once, fast then easing
  const RS_SPIN = 0.34, cpose1 = Player.prototype.computePose;
  Player.prototype.computePose = function () {
    const k = this.rsAt != null ? (G.simTime - this.rsAt) / RS_SPIN : 9;
    if (JOB.on !== 'mourn' || k >= 1 || ['dash', 'rush', 'blink', 'spin'].includes(this.state)) return cpose1.call(this);
    const q = clonePose(AP.REAP.S), e = 1 - (1 - k) * (1 - k) * (1 - k);
    q.spin = -TAU * e; q.k = 16; q.crouch = 12 + 6 * Math.sin(Math.PI * k); q.leanS = 0.2 * Math.sin(Math.PI * k);
    q.hR = { f: 6, s: 30, u: 58 }; q.hL = { f: 0, s: 14, u: 58 };
    return q;
  };

  // ---- Burst Decoy (A): the shade goes up as it fades, in black fire, or in a pale ring
  const boom0 = withJobFlames(Decoy.prototype.explode);
  Decoy.prototype.explode = function () {
    boom0.call(this);
    if (JOB.on === 'gloam') { for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = BURST.r * rand(0.5, 0.95); JobFX.fire(this.x + Math.cos(a) * r, this.y + Math.sin(a) * r, rand(30, 56), 8, 0.45); } JobFX.add('pool', { x: this.x, y: this.y, r: 70, life: 0.6, seed: rand(9) }); }
    else if (JOB.on === 'mourn') { for (let i = 0; i < 3; i++) later(i * 0.06, () => FX.ring(this.x, this.y, 20, BURST.r * (1 - i * 0.2), PALE, 0.4, 6 - i)); breathAt(this.x, this.y, 20, 14, { pal: 'pale', dr: rand(60, 120) }); }
  };
  const du1 = Decoy.prototype.update;
  Decoy.prototype.update = function (dt) {
    const life0 = this.life;
    du1.call(this, dt);
    if (!JOB.on || !this.burst) return;
    // (the job versions of the shade replace its update, so the burst is set off here: a warning, then the blast)
    if (!this.warned && this.life < 0.5) { this.warned = true; SkillFX.sigil(this.x, this.y, BURST.r, { life: 0.12, marks: 10, spin: -4, open: 0.1, on: () => !this.dead && G.decoys.includes(this) }); }
    if (this.life < 0.5 && Math.random() < dt * 30) { if (JOB.on === 'gloam') JobFX.fire(this.x + rand(-20, 20), this.y + rand(-8, 8), rand(16, 30), 6, 0.3); else breathAt(this.x + rand(-20, 20), this.y + rand(-8, 8), 10, 1, { pal: 'pale', vz: rand(60, 90) }); }
    if (life0 > 0 && this.life <= 0) this.explode();
  };

  // ---- Twin Step (B): no shade is left, only the two halves he leaves in. They take the shade's twist:
  // the Gloamblade's shadow-arm half takes hold of the nearest enemy; the Mourncaller's halves each swing once
  const stepFx1 = Player.prototype.stepFx;
  Player.prototype.stepFx = function (was, pic) {
    stepFx1.call(this, was, pic);
    if (!JOB.on || !pic) return;
    SkillFX.add('split', was.x, was.y, { pics: [skfHalf(pic, -1), skfHalf(pic, 1)], life: 0.4 });
    const p = this, e = G.enemies.filter(f => !f.dead).sort((a, b) => dist(was, a) - dist(was, b))[0];
    if (JOB.on === 'gloam') {
      if (e && dist(was, e) < 220) {
        const hold = { x: e.x, y: e.y };
        JobFX.add('maw', { src: was, e, a: angTo(was, e), life: 0.5, claw: true });
        emit(0.5, () => { if (!e.dead && !e.isBoss) { e.x = hold.x; e.y = hold.y; e.kx = e.ky = 0; e.state = 'recover'; e.t = -9; } });
      }
    } else {
      for (const sd of [-1, 1]) later(0.18 + (sd > 0 ? 0.06 : 0), () => {
        const src = { x: was.x - Math.sin(p.aim) * sd * 10, y: was.y + Math.cos(p.aim) * sd * 10, z: 0 };
        FX.slash({ src, ang: p.aim + Math.PI + sd * 0.6, z: 34, r: 80, a0: 1.6 * sd, a1: -1.4 * sd, tilt: 0.1, w: 26, sweep: 0.1, life: 0.2, cols: GHOST_SLASH });
        for (const f of G.enemies) if (!f.dead && dist(src, f) < 90 + f.r) { strike0.call(p, f, p.atkP * 0.3 * p.skillP, { stagger: 2, kb: 60, tier: 1 }, true); thread(f); }
      });
    }
  };

  // ---- Vital Chain (A): ready again at once after a crit from behind. A flash on the job's hand or blade
  const chain0 = Player.prototype.chainFx;
  Player.prototype.chainFx = function (e) {
    chain0.call(this, e);
    if (JOB.on === 'gloam') { const [hx, hy] = hand(this, this.atkAng, 14); JobFX.fire(hx, hy, 34, 7, 0.4, 30); breathAt(hx, hy, 44, 8, { dr: rand(30, 50) }); }
    else if (JOB.on === 'mourn') { FX.ring(this.x, this.y, 10, 60, PALE, 0.3, 4); breathAt(this.x, this.y, 40, 8, { pal: 'pale' }); }
  };
  // ---- Impale (B): the blade left in the wound is the job's: a spike of black fire, or a pale thorn tied by a thread
  const pin0 = Pin.prototype.update;
  Pin.prototype.update = function (dt) {
    pin0.call(this, dt);
    if (!JOB.on || this.dead) return;
    const e = this.e;
    if (JOB.on === 'gloam') { if (Math.random() < dt * 14) JobFX.fire(e.x + rand(-6, 6), e.y + rand(-3, 3), rand(26, 40), 5, 0.3, 4); }
    else { if (!this.th) { this.th = true; thread(e); } if (Math.random() < dt * 10) breathAt(e.x, e.y, rand(14, 34), 1, { pal: 'pale', vz: rand(20, 50) }); }
  };

  // ---- Maelstrom (A): what it drags in, the job's way: breaths of shadow, or pale breath, winding in to him
  const spinFx1 = Player.prototype.spinFx;
  Player.prototype.spinFx = function () {
    spinFx1.call(this);
    if (!JOB.on || mutOf('cyclone') !== 'A') return;
    const p = this, S = this.spin, pal = JOB.on === 'mourn' ? 'pale' : 'dark';
    JobFX.add('emit', { life: 30, acc: 0, tick: (q, dt) => {
      if (p.state !== 'spin' || p.spin !== S || S.out) { q.life = 0; return; }
      q.acc += dt;
      while (q.acc > 1 / 30) { q.acc -= 1 / 30; for (let i = 0; i < 2; i++) JobFX.add('breath', { cx: p.x, cy: p.y, a: rand(TAU), spin: -1, speed: rand(3, 5), span: rand(0.9, 1.5), seed: rand(TAU), r0: MAELSTROM.r * rand(0.6, 1), dr: -MAELSTROM.r * rand(0.4, 0.6), z: rand(4, 24), vz: rand(0, 20), climb: rand(-4, 6), w: rand(1.6, 2.4), dense: 0.95, life: rand(0.4, 0.6), pal }); }
    } });
  };
  // ---- Rising Cyclone (B): the last upward cut throws up a column of black fire, or of pale breath
  const up0 = withJobFlames(Player.prototype.uproot);
  Player.prototype.uproot = function () {
    up0.call(this);
    if (JOB.on === 'gloam') { for (let i = 0; i < 6; i++) JobFX.fire(this.x + rand(-20, 20), this.y + rand(-10, 10), rand(70, 110), 10, 0.45); JobFX.add('swirl', { src: this, n: 2, r: 46, z: 18, wob: 8, climb: 60, span: 3.6, spin: 7, w: 3.2, life: 0.5, seed: rand(TAU) }); }
    else if (JOB.on === 'mourn') { for (let i = 0; i < 14; i++) JobFX.add('breath', { cx: this.x, cy: this.y, a: rand(TAU), spin: -1, speed: rand(6, 9), span: rand(1, 1.6), seed: rand(TAU), r0: rand(30, 60), dr: rand(-10, 10), z: rand(10, 40), vz: rand(120, 180), climb: rand(10, 30), w: rand(2, 3), dense: 1.05, life: rand(0.35, 0.5), pal: 'pale' }); }
  };

  // ================================================================ Burst Decoy and Impale, redrawn (user, 2026-12-02)
  // For every job, the base one too.

  // ---- Burst Decoy: "instead of having a big circle appear, I want it to kind of writhe around and grow a bit bigger
  // and explode into shadows". No warning circle, no rings, no pool: in its last moments the shade writhes (each row
  // of it pulled side to side, more at the top), swells, and shudders, wisps lashing round it; then it bursts into
  // breaths of shadow flung out in every direction
  const WRITHE = 1.0;   // (how long before it bursts that it starts to boil)
  const pal3 = () => (JOB.on === 'mourn' ? 'pale' : 'dark');
  const sadd1 = SkillFX.add;
  SkillFX.add = (kind, x, y, o = {}) => (kind === 'sigil' && o.open === 0.1 && o.marks === 10 ? null : (kind === 'shackle' || kind === 'blades') ? null : sadd1(kind, x, y, o));
  // (user, 2026-12-02: "i want the black clone itself to like grow in certain parts like its bubbling and about to
  // burst? maybe ballooning in parts?") Parts of the clone itself balloon out: round swellings of its own dark body
  // push out of its outline here and there (a shoulder, the head, its back), each starting at its own moment and
  // growing until it bursts, throbbing as they grow. They keep the clone's colours: black inside, its violet rim
  // only where they stand out of it, a dim sheen where they are stretched tight. It jitters and swells a little too
  const ddraw0 = Decoy.prototype.draw;
  const CL = ['#06030f', '#0f0926', '#1d1248', '#3a2488', '#7a58e0', '#b49cff'].map(h => packRGB(...hexRGB(h)));
  Decoy.prototype.draw = function (ctx) {
    const st = this.rig.spr;
    if (!this.burst || !st || this.life > WRITHE || this.dead) return ddraw0.call(this, ctx);
    const k = 1 - Math.max(0, this.life) / WRITHE, t = G.simTime, w = st.w, h = st.h, m = 24, W = w + m * 2, H = h + m * 2;
    if (!this.bsrc) {
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(st.c, 0, 0, w, h, 0, 0, w, h);
      this.bsrc = new Uint32Array(g.getImageData(0, 0, w, h).data.buffer.slice(0));
      this.bc = document.createElement('canvas'); this.bc.width = W; this.bc.height = H; this.bimg = new ImageData(W, H);
      const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && (this.bsrc[y * w + x] >>> 24);
      // where they swell: points on its edge, pushed a little out, spread over the body (one high, others lower)
      const edge = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y) && (!on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1))) edge.push([x, y]);
      const cx = w / 2, cy = h / 2, picks = [];
      for (let i = 0; i < 7 && edge.length; i++) {
        let best = null, bd = -1;
        for (let n = 0; n < 24; n++) { const p = edge[(Math.random() * edge.length) | 0], d = Math.min(...picks.map(q => Math.hypot(q[0] - p[0], q[1] - p[1])), 99); if (d > bd) { bd = d; best = p; } }
        picks.push(best);
      }
      this.balloons = picks.map(([x, y], i) => { const a = Math.atan2(y - cy, x - cx); return { x: x - Math.cos(a) * 2, y: y - Math.sin(a) * 2, start: [0, 0.08, 0.2, 0.32, 0.45, 0.58, 0.7][i], r: [15, 12, 13, 11, 10, 9, 8][i] * rand(0.85, 1.15), ph: rand(TAU),
        cracks: [...Array(2 + (i % 2))].map(() => { let a = rand(TAU), r = 0; return [...Array(4)].map(() => { a += rand(-0.7, 0.7); r += rand(0.18, 0.3); return [Math.cos(a) * r, Math.sin(a) * r]; }); }) }; });
    }
    const src = this.bsrc, out = new Uint32Array(this.bimg.data.buffer), on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && (src[y * w + x] >>> 24);
    const jx = Math.round(rand(-1, 1) * k * k * 3), jy = Math.round(rand(-1, 1) * k * k * 2);
    const B = this.balloons.map(b => { const g = Math.max(0, (k - b.start) / (1 - b.start)); return { ...b, R: g > 0 ? b.r * (0.2 + 0.8 * Math.pow(g, 0.6)) * (1 + (0.08 + 0.16 * k) * Math.sin(t * (24 + 40 * k) + b.ph)) : 0 }; }).filter(b => b.R > 1);
    const lump = (b, x, y) => { const a = Math.atan2(y - b.y, x - b.x); return b.R * (1 + 0.14 * Math.sin(3 * a + b.ph) + 0.09 * Math.sin(5 * a - t * (6 + 10 * k) + b.ph * 2)); };
    const inB = (x, y) => { for (const b of B) { const d = Math.hypot(x - b.x, (y - b.y) * 1.1), R = lump(b, x, y); if (d <= R) return [{ ...b, R }, d]; } return null; };
    const crack = k > 0.72, last = k > 0.93, WHITE = packRGB(240, 232, 255);
    out.fill(0);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const x = X - m - jx, y = Y - m - jy, q = inB(x, y), s0 = on(x, y) ? src[y * w + x] : 0;
      if (!q) { if (s0) out[Y * W + X] = s0; continue; }
      const [b, d] = q, u = d / b.R;
      // the rim only where it stands out of the body; inside, black, with a dim sheen to the upper left where it is tight
      const edgeOut = u > 1 - 1.2 / b.R && !on(Math.round(x + (x - b.x) / d), Math.round(y + (y - b.y) / d));
      if (edgeOut) { out[Y * W + X] = last ? WHITE : CL[5]; continue; }
      if (u > 1 - 2.2 / b.R && !s0) { out[Y * W + X] = CL[3]; continue; }
      const sx = (x - b.x) / b.R, sy = (y - b.y) / b.R, sheen = Math.max(0, -sx * 0.6 - sy * 0.8) * (1 - u * 0.5);
      out[Y * W + X] = sheen > 0.55 && bayer(X, Y) < 0.6 ? CL[3] : sheen > 0.3 && bayer(X, Y) < 0.5 ? CL[2] : CL[1];
    }
    if (crack) {
      const open = (k - 0.72) / 0.28;
      for (const b of B) {
        if (!b.cracks) continue;
        for (const path of b.cracks) {
          let px0 = b.x, py0 = b.y;
          const n = Math.max(1, Math.round(path.length * open));
          for (let i = 0; i < n; i++) {
            const [dx, dy] = path[i], px1 = b.x + dx * b.R, py1 = b.y + dy * b.R, steps = Math.ceil(Math.hypot(px1 - px0, py1 - py0) * 1.5) || 1;
            for (let j = 0; j <= steps; j++) {
              const cx = Math.round(px0 + (px1 - px0) * j / steps) + m + jx, cy = Math.round(py0 + (py1 - py0) * j / steps) + m + jy;
              if (cx < 1 || cy < 1 || cx >= W - 1 || cy >= H - 1 || !(out[cy * W + cx] >>> 24)) continue;
              out[cy * W + cx] = last ? WHITE : CL[5];
              if (open > 0.5 && (out[cy * W + cx + 1] >>> 24)) out[cy * W + cx + 1] = last ? CL[5] : CL[4];   // the crack widens
            }
            px0 = px1; py0 = py1;
          }
        }
      }
    }
    // the last squeeze, a few frames: it pinches in, its inside lifts a shade (dithered) and its cracks and rim burn white
    const pinch = this.life < 0.05;
    if (pinch) for (let i = 0; i < out.length; i++) if (out[i] === CL[1] && (i + ((i / W) | 0)) % 2) out[i] = CL[2];
    this.bc.getContext('2d').putImageData(this.bimg, 0, 0);
    // (kept for the burst: where each pixel of it was on the last frame it was seen)
    this.snap = { s: (1 + 0.4 * k * k) * (pinch ? 0.9 : 1), m, ox: st.ox, oy: st.oy, W, H };
    const s = this.snap.s, M = ctx.getTransform(), px = APX * M.a / BASE_ZOOM, fx = Math.round(M.a * scrX(this.x, this.y) + M.e), fy = Math.round(M.d * scrY(this.x, this.y) + M.f);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.bc, 0, 0, W, H, Math.round(fx + (st.ox - m) * px * s), Math.round(fy + (st.oy - m) * px * s), Math.round(W * px * s), Math.round(H * px * s));
    ctx.restore();
  };
  const du2 = Decoy.prototype.update;
  Decoy.prototype.update = function (dt) {
    if (this.burst && this.life <= WRITHE && !this.dead) {
      // wisps lash out from it and are pulled back in, faster as it swells
      const k = 1 - this.life / WRITHE;
      if (Math.random() < dt * (20 + 60 * k)) JobFX.add('breath', { cx: this.x, cy: this.y, a: rand(TAU), spin: Math.random() < 0.5 ? -1 : 1, speed: rand(4, 8), span: rand(1, 1.8), seed: rand(TAU), r0: rand(14, 30) * (1 + k), dr: -rand(6, 16), z: rand(8, 60), vz: rand(-10, 20), climb: rand(-10, 10), w: rand(1.6, 2.6) * (1 + k * 0.5), dense: 1.05, life: rand(0.25, 0.4), pal: pal3() });
      if (JOB.on === 'gloam' && Math.random() < dt * 10 * k) JobFX.fire(this.x + rand(-14, 14), this.y + rand(-6, 6), rand(18, 34), 5, 0.3);
    }
    du2.call(this, dt);
  };
  const draw3 = JobFX.draw.bind(JobFX);
  JobFX.draw = function (g) {
    draw3(g);
    const M = g.getTransform(), px = APX * M.a / BASE_ZOOM;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
    for (const q of this.list) {
      if (q.kind !== 'chunk' || q.t < 0) continue;
      const k = q.t / q.life, fx = Math.round(M.a * scrX(q.x, q.y) + M.e), fy = Math.round(M.d * scrY(q.x, q.y) + M.f);
      const ax = q.ox + q.vx * q.t, ay = q.oy + q.vy * q.t + 40 * q.t * q.t, sz = Math.max(0, Math.round(q.b * (1 - k * k)));
      if (sz < 1) continue;
      const o = (q.b - sz) / 2;
      g.drawImage(q.src, q.sx + o, q.sy + o, sz, sz, Math.round(fx + (ax + o * q.s) * px), Math.round(fy + (ay + o * q.s) * px), Math.ceil(sz * px * q.s), Math.ceil(sz * px * q.s));
      if (!q.smoked && k > 0.55) { q.smoked = true; breathAt(q.x + ax / ART_S, q.y, Math.max(4, -ay / ART_S * 1.3), 1, { pal: q.pal, life: rand(0.25, 0.4), dr: rand(10, 20) }); }
    }
    g.restore();
  };
  // A blast: a jagged starburst of light for its first frames, then a ball of shadow that swells out fast, its edge
  // rolling and lit, and thins into holes as it spreads until it is gone
  const BLAST = {
    base: { core: [255, 255, 255], hot: [200, 180, 255], rim: [150, 120, 255], smoke: [[26, 12, 70], [12, 5, 34], [42, 20, 120]] },
    gloam: { core: [240, 230, 255], hot: [150, 104, 255], rim: [104, 48, 226], smoke: [[16, 6, 36], [6, 2, 14], [46, 18, 112]] },
    mourn: { core: [255, 255, 255], hot: [236, 230, 250], rim: [200, 190, 236], smoke: [[58, 50, 84], [30, 24, 48], [120, 104, 170]] },
  };
  const draw4 = JobFX.draw.bind(JobFX);
  JobFX.draw = function (g) {
    draw4(g);
    const L = PixLayer.begin(g);
    for (const q of this.list) {
      if (q.kind !== 'blast' || q.t < 0) continue;
      const k = q.t / q.life, C = BLAST[q.job], pk = v => packRGB(...v), X0 = scrX(q.x, q.y) * ART_S, Y0 = scrY(q.x, q.y, q.z) * ART_S, Rmax = q.R * ART_S;
      if (k < 0.12) {
        // the flash: ragged, not a star. A hot core, and spikes of light of every length torn out of it at odd angles
        const f = k / 0.12, Rf = Rmax * (0.3 + 0.5 * f);
        if (!q.rays) q.rays = [...Array(11)].map((_, i) => ({ a: rand(TAU), len: rand(0.35, 1), w: rand(0.06, 0.16) }));
        const ray = a => { let r = 0.32 + 0.08 * Math.sin(a * 7 + q.seed); for (const p of q.rays) { const d = Math.abs(Math.atan2(Math.sin(a - p.a), Math.cos(a - p.a))); if (d < p.w) r = Math.max(r, p.len * Math.pow(1 - d / p.w, 1.6)); } return Rf * r; };
        for (let dy = -Math.ceil(Rf); dy <= Math.ceil(Rf); dy++) for (let dx = -Math.ceil(Rf); dx <= Math.ceil(Rf); dx++) {
          const d = Math.hypot(dx, dy * 1.25), r = ray(Math.atan2(dy * 1.25, dx));
          if (d > r) continue;
          L.dot(Math.round(X0 + dx), Math.round(Y0 + dy), pk(d < r * 0.35 ? C.core : d < r * 0.7 ? C.hot : C.rim));
        }
        continue;
      }
      // the ball of shadow: a dozen billows rolling out from the middle at their own speeds, each lit on top and
      // dark beneath, hot inside at first, then thinning into holes as it spends itself
      const u = (k - 0.12) / 0.88, grow = 1 - Math.pow(1 - u, 3), thin = Math.pow(u, 1.3), fr = Math.floor(G.simTime * 24);
      if (!q.bil) q.bil = [...Array(13)].map((_, i) => ({ a: i / 13 * TAU + rand(-0.25, 0.25), d: i < 3 ? rand(0, 0.25) : rand(0.45, 0.85), s: i < 3 ? rand(0.4, 0.5) : rand(0.26, 0.38), up: rand(0, 0.5) }));
      const bil = q.bil.map(b => ({ ...b, cx: X0 + Math.cos(b.a) * Rmax * b.d * (0.3 + 0.7 * grow), cy: Y0 + Math.sin(b.a) * Rmax * b.d * (0.3 + 0.7 * grow) * 0.75 - b.up * Rmax * 0.3 * grow, r: Rmax * b.s * (0.45 + 0.55 * grow) })).sort((p, q2) => p.cy - q2.cy);
      for (const b of bil) {
        const r = Math.ceil(b.r);
        for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
          const d = Math.hypot(dx, dy * 1.15), rr = b.r * (1 + 0.12 * Math.sin(Math.atan2(dy, dx) * 4 + b.a * 3 + u * 5));
          if (d > rr) continue;
          const X = Math.round(b.cx + dx), Y = Math.round(b.cy + dy + u * 8);
          if (hash2(X >> 1, Y >> 1, fr >> 1) < thin * (1.2 - d / rr * 0.4)) continue;
          const lit = (-dx * 0.55 - dy * 0.85) / rr, inner = d / rr;
          let c = (X + Y) % 2 ? C.smoke[0] : C.smoke[1];
          if (lit > 0.55 && inner > 0.55) c = C.rim; else if (lit > 0.2) c = C.smoke[2]; else if (lit < -0.45) c = C.smoke[1];
          if (u < 0.35 && b.d < 0.3 && inner < 0.55 - u) c = u < 0.15 ? C.core : C.hot;     // hot inside at first
          L.dot(X, Y, pk(c));
        }
      }
    }
    L.end();
  };
  Decoy.prototype.explode = function () {
    if (this.boomed) return;
    this.boomed = true;
    const shape = Shape.circle(this.x, this.y, BURST.r), P = G.player, x = this.x, y = this.y, pal = pal3();
    // (user, 2026-12-02: "it should look like the clone itself explodes"): its own swollen body, as it was on the
    // last frame, breaks into pieces that fly out from its middle, tumbling and wearing away into smoke
    if (this.snap && this.bc) {
      const S = this.snap, src = this.bc, data = new Uint32Array(this.bimg.data.buffer);
      let sx = 0, sy = 0, n = 0;
      for (let Y = 0; Y < S.H; Y++) for (let X = 0; X < S.W; X++) if (data[Y * S.W + X] >>> 24) { sx += X; sy += Y; n++; }
      const cx = n ? sx / n : S.W / 2, cy = n ? sy / n : S.H / 2;
      for (let Y = 0, row = 0; Y < S.H; row++) {
        const B = 3 + (row % 3);
        for (let X = (row % 2) * 2; X < S.W; X += B) {
        let c = 0; for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) if (Y + j < S.H && X + i < S.W && (data[(Y + j) * S.W + X + i] >>> 24)) c++;
        if (c < 5) continue;
        const dx = X + B / 2 - cx, dy = Y + B / 2 - cy, d = Math.hypot(dx, dy) || 1, sp = rand(320, 620) * (0.5 + d / 24), wob = rand(-0.4, 0.4);
        JobFX.add('chunk', { src, x, y, sx: X, sy: Y, b: B, ox: (S.ox - S.m + X) * S.s, oy: (S.oy - S.m + Y) * S.s, s: S.s, vx: (dx / d + wob * dy / d) * sp, vy: (dy / d - wob * dx / d) * sp - rand(20, 70), life: rand(0.3, 0.55), pal });
        }
        Y += B;
      }
    }
    // and it bursts into shadows: breaths flung out every way from its full size, streaks torn off it, a few that rise
    for (let i = 0; i < 80; i++) JobFX.add('breath', { cx: x, cy: y, a: rand(TAU), spin: Math.random() < 0.5 ? -1 : 1, speed: rand(1.5, 3.5), span: rand(0.8, 1.6), seed: rand(TAU), r0: rand(24, 50), dr: BURST.r * rand(0.9, 1.5), z: rand(6, 90), vz: rand(0, 90), climb: rand(-10, 20), w: rand(2.6, 4.4), dense: rand(1.05, 1.3), life: rand(0.45, 0.8), pal: JOB.on === 'mourn' && i % 3 === 0 ? 'dark' : pal });
    for (let i = 0; i < 40; i++) { const a = rand(TAU), r = BURST.r * rand(1, 1.7), z = rand(10, 80); drift(x, y, z, x + Math.cos(a) * r, y + Math.sin(a) * r, z + rand(-10, 30), { pal, w: rand(2, 3), len: 0.45, wave: 6, life: rand(0.3, 0.45) }); }
    // (user, 2026-12-02: "the explosion doesnt really match force of the build up"): a blinding flash at its heart,
    // then a heavy ball of shadow that blasts out to the edge of the burst and tears apart; two smaller pops just
    // after; the floor cracks and dust is thrown out; a hard shake and a held frame. The Gloamblade's goes up in a
    // ring of tall black fire; the Mourncaller's throws up a column of pale breath
    const job = JOB.on || 'base';
    JobFX.add('blast', { x, y, z: 30, R: BURST.r, life: 0.6, job, seed: rand(99) });
    for (const [d, a, dl, sc] of [[46, rand(TAU), 0.07, 0.45], [52, rand(TAU), 0.14, 0.38]]) later(dl, () => { const bx = x + Math.cos(a) * d, by = y + Math.sin(a) * d * 0.7; JobFX.add('blast', { x: bx, y: by, z: rand(20, 50), R: BURST.r * sc, life: 0.4, job, seed: rand(99) }); Cam.shake(6, 0.15); });
    FX.crack(x, y, 90); FX.crack(x, y, 60);
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; FX.dust(x + Math.cos(a) * 40, y + Math.sin(a) * 40, 1, a, { speed: 420, size: 10, up: 80 }); }
    if (job === 'gloam') for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + rand(-0.15, 0.15), r = BURST.r * rand(0.35, 0.7); JobFX.fire(x + Math.cos(a) * r, y + Math.sin(a) * r, rand(70, 120), 11, rand(0.4, 0.6)); }
    if (job === 'mourn') for (let i = 0; i < 20; i++) JobFX.add('breath', { cx: x, cy: y, a: rand(TAU), spin: i % 2 ? 1 : -1, speed: rand(4, 7), span: rand(1, 1.8), seed: rand(TAU), r0: rand(10, 30), dr: rand(10, 30), z: rand(10, 40), vz: rand(180, 300), climb: rand(10, 40), w: rand(2.4, 3.6), dense: 1.15, life: rand(0.45, 0.7), pal: i % 3 ? 'pale' : 'dark' });
    FX.bitBurst(x, y, 40, 30, { speed: 620, up: 420, cols: job === 'mourn' ? ['#f6f0ff', '#bfaee0', '#4a3a6a'] : ['#e6dcff', '#7a5cff', '#1a0a3a'] });
    Sfx.play('burstDecoy'); Cam.shake(20, 0.55); G.hitstop = Math.max(G.hitstop || 0, 0.07);
    let first = null;
    if (!P.dead) for (const e of G.enemies) if (!e.dead && (e.z || 0) <= 70 && Shape.hits(shape, e) && P.strike(e, this.burst, { id: 'BURST', echo: true, ...BURST }, true)) first = first || e;
    if (first) feel(BURST.tier, first);
  };

  // ---- Impale (user, 2026-12-02: "the impale should look like something from the ground holding it in place, around
  // it and not from the middle"): claws of shade come up out of the floor in a ring round it and curl in over it,
  // gripping it where it stands. The far ones are drawn behind it and the near ones in front. They squeeze each time
  // it bites and sink back into the floor at the end. The Gloamblade's lick with black fire; the Mourncaller's are
  // pale, bony fingers; the base hero's are violet shade
  const pin1 = Pin.prototype.update;
  Pin.prototype.update = function (dt) {
    if (!this.drawn) {
      this.drawn = true;
      const e = this.e;
      this.fx = JobFX.add('impale', { e, life: 99, job: JOB.on || 'base', kick: 0, n: this.small ? 6 : 5, seed: rand(TAU) });
      JobFX.add('pool', { x: e.x, y: e.y, r: e.r + 12, life: IMPALE.time + 0.2, seed: rand(9) });
      breathAt(e.x, e.y, 10, 6, { pal: JOB.on === 'mourn' ? 'pale' : 'dark', vz: rand(40, 80) });
    }
    const n0 = this.n;
    pin1.call(this, dt);
    const e = this.e, pal = JOB.on === 'mourn' ? 'pale' : 'dark', q = this.fx;
    if (this.n > n0 && q) { q.kick = 1; breathAt(e.x, e.y, 26, 2, { pal }); }
    if (q) q.kick = Math.max(0, q.kick - dt * 7);
    if (this.dead && q && q.closing == null) {
      // they let go and sink back into the floor, breathing out as they go
      q.closing = q.t; q.life = q.t + 0.2;
      for (let i = 0; i < q.n; i++) { const a = q.seed + i / q.n * TAU; breathAt(e.x + Math.cos(a) * (e.r + 6), e.y + Math.sin(a) * (e.r + 6), 8, 1, { pal, vz: rand(30, 60) }); }
    }
  };
  const PIN_COLS = {
    base: { out: [8, 4, 26], body: [42, 20, 120], rim: [150, 120, 255], tip: [220, 210, 255] },
    gloam: { out: [3, 1, 8], body: [16, 6, 36], rim: [104, 48, 226], tip: [170, 130, 255] },
    mourn: { out: [36, 28, 54], body: [176, 164, 210], rim: [236, 230, 250], tip: [255, 255, 255] },
  };
  // one claw: up out of the floor, out a little, then hooked in over the enemy
  const claws = (g, front) => {
    const L = PixLayer.begin(g), P3 = (x, y, z) => [scrX(x, y) * ART_S, scrY(x, y, z) * ART_S];
    for (const q of JobFX.list) {
      if (q.kind !== 'impale' || q.t < 0) continue;
      const e = q.e, C = PIN_COLS[q.job], pk = v => packRGB(...v), ez = e.z || 0;
      const up = q.closing != null ? Math.max(0, 1 - (q.t - q.closing) / 0.2) : 1 - Math.pow(1 - Math.min(1, q.t / 0.14), 3), sq = q.kick || 0;
      const R = e.r + 6, Ht = (e.r * 1.1 + 18) * up;
      for (let i = 0; i < q.n; i++) {
        const a = q.seed + i / q.n * TAU + Math.sin(i * 2.3) * 0.2, ca = Math.cos(a), sa = Math.sin(a), by = e.y + sa * R;
        if ((by >= e.y) !== front || up <= 0.02) continue;
        const hi = 0.7 + 0.45 * hash2(i, 3, q.seed * 10 | 0), lean = (hash2(i, 5, q.seed * 10 | 0) - 0.5) * 0.7, reach = 0.32 - 0.16 * sq;
        const pts = [];
        for (let j = 0; j <= 10; j++) {
          const u = j / 10, rr = R * ((1 - u) * (1 - u) * 1 + 2 * u * (1 - u) * 1.2 + u * u * reach), zz = (2 * u * (1 - u) * 0.85 + u * u * 0.9) * Ht * hi + ez * u, aa = a + lean * u * u;
          pts.push(P3(e.x + Math.cos(aa) * rr, e.y + Math.sin(aa) * rr, zz));
        }
        const wd = j => (q.job === 'mourn' ? 1.5 : 2.0) * Math.pow(1 - j / 10, 1.4) + 0.3;
        const side = (sgn, grow) => pts.map((p, j) => { const a2 = pts[Math.max(0, j - 1)], b2 = pts[Math.min(10, j + 1)], dx = b2[0] - a2[0], dy = b2[1] - a2[1], l = Math.hypot(dx, dy) || 1; return [p[0] - dy / l * sgn * (wd(j) + grow), p[1] + dx / l * sgn * (wd(j) + grow)]; });
        L.poly([...side(1, 1), ...side(-1, 1).reverse()], pk(C.out));
        L.poly([...side(1, 0), ...side(-1, 0).reverse()], pk(C.body));
        const rim = side(ca > 0 ? 1 : -1, -0.4); for (let j = 0; j < 9; j++) L.line(rim[j][0], rim[j][1], rim[j + 1][0], rim[j + 1][1], pk(C.rim));
        if (q.job === 'mourn') for (const j of [3, 6]) L.dot(Math.round(pts[j][0]), Math.round(pts[j][1]), pk(C.out));   // knuckles
        L.dot(Math.round(pts[10][0]), Math.round(pts[10][1]), pk(sq > 0.3 ? C.tip : C.rim));
        if (q.job === 'gloam' && front && Math.random() < 0.05) JobFX.fire(e.x + ca * R * 0.8, e.y + sa * R * 0.8, rand(10, 16), 2.5, 0.2, Ht * 0.5);
      }
    }
    L.end();
  };
  const ground2 = JobFX.drawGround.bind(JobFX);
  JobFX.drawGround = function (g) { ground2(g); claws(g, false); };
  const draw2 = JobFX.draw.bind(JobFX);
  JobFX.draw = function (g) { draw2(g); claws(g, true); };

  // ================================================================ talents that change the job combos (user, 2026-12-02:
  // "make sure any animations that change based on upgrades are accounted for too"). Each keeps what the talent does;
  // only the look and a small twist are the job's.
  const JCOL = { gloam: DARK_SLASH, mourn: GHOST_SLASH };
  const JTONE = { gloam: { c: '#7a5cff', dark: '#05030f' }, mourn: { c: '#f6f0ff', dark: '#2a1e40' } };
  const JRING = { gloam: '#7a5cff', mourn: PALE }, JBRIGHT = { gloam: '#c8b4ff', mourn: '#ffffff' };
  const JBITS = { gloam: ['#e6dcff', '#7a5cff', '#1a0a3a'], mourn: ['#f6f0ff', '#bfaee0', '#4a3a6a'] };
  const hands = P => ({ hR: P.hR, hL: P.hL, bYaw: P.bYaw, bPitch: P.bPitch });
  let tint = 0;   // inside something of his own (an Afterimage's swing): its violet becomes the job's

  // ---- the hero's own blue and gold, where a talent shows them (the perfect-dodge rings, Slip's sparks, the
  // Flourish ring, the streaks torn off as he dashes), in the job's colours
  const ring1 = FX.ring.bind(FX);
  FX.ring = (x, y, r0, r1, c, ...r) => ring1(x, y, r0, r1, !JOB.on ? c : c === '#7fe0ff' || (tint && c === '#8a6cff') ? JRING[JOB.on] : c === '#ffd75a' ? JBRIGHT[JOB.on] : c, ...r);
  const bits1 = FX.bitBurst.bind(FX);
  FX.bitBurst = (x, y, z, n, o = {}) => bits1(x, y, z, n, JOB.on && o.cols && (o.cols.includes('#8ff0ff') || o.cols.includes('#ffe08a') || (tint && o.cols.includes('#8a5cff'))) ? { ...o, cols: JBITS[JOB.on] } : o);
  const cut1 = FX.cut.bind(FX);
  FX.cut = (x, y, z, a, len, w, o = {}) => cut1(x, y, z, a, len, w, JOB.on && (tint || o.c === '#2c6cff') ? { ...o, ...JTONE[JOB.on] } : o);
  // the shade's swings and Blink Cut's slash in the job's colours
  const slash2 = FX.slash;
  FX.slash = o => {
    const P = G.player;
    if (JOB.on && (o.src instanceof Afterimage || (P && o.src === P && P.state === 'dash'))) o = { ...o, cols: JCOL[JOB.on] };
    return slash2(o);
  };

  // ---- Severance (Fifth Strike): the job's own pose for the dash, and the cut opening the job's way
  const SEV0 = AP.SEVER, RIP0 = AP.RIPOSTE, sRIP0 = SLASHES.RIPOSTE;
  const SEV = {
    // the shadow arm dragged low behind him through the floor as he goes
    gloam: { G: mod(SEV0.G, { hL: { f: -10, s: -14, u: 40 } }), S: mod(SEV0.S, { hL: { f: -26, s: -12, u: 20 } }), F: mod(SEV0.F, { hL: { f: -16, s: -18, u: 28 } }) },
    // the scythe drawn back low, swept across as he passes, and carried round behind
    mourn: { G: mod(SEV0.G, hands(AP.ML1.G)), S: mod(SEV0.S, hands(AP.ML1.S)), F: mod(SEV0.F, hands(AP.ML1.F)) },
  };
  // ---- Riposte: the Gloamblade's arm takes hold of it from behind as his blade comes round; the Mourncaller hooks
  // it with the scythe's backswing and pulls it to him
  const RIP = {
    gloam: { G: mod(RIP0.G, { hL: { f: 24, s: -8, u: 56 } }), S: mod(RIP0.S, { hL: { f: 28, s: -10, u: 58 } }), F: mod(RIP0.F, { hL: { f: 22, s: -14, u: 56 } }), E: RIP0.E },
    mourn: { G: mod(RIP0.G, hands(AP.ML2.G)), S: mod(RIP0.S, hands(AP.ML2.S)), F: mod(RIP0.F, hands(AP.ML2.F)), E: mod(RIP0.E, hands(AP.ML2.F)) },
  };
  const SRIP = { gloam: { ...sRIP0, cols: DARK_SLASH }, mourn: { ...sRIP0, a0: -1.8, a1: 2.0, w: 44, cols: GHOST_SLASH } };
  const use2 = jobUse;
  jobUse = function (job) {
    use2(job);
    AP.SEVER = SEV[job] || SEV0; AP.RIPOSTE = RIP[job] || RIP0; SLASHES.RIPOSTE = SRIP[job] || sRIP0;
  };

  // during the dash: the Gloamblade's arm leaves a smouldering furrow; pale breath streams off the Mourncaller's blade
  const ua1 = Player.prototype.updateAttack;
  Player.prototype.updateAttack = function (dt) {
    ua1.call(this, dt);
    const a = this.atk;
    if (!JOB.on || !a || !a.through || this.state !== 'attack' || this.phase() !== 'active') return;
    if (JOB.on === 'gloam' && a.id === 'ODRAW') return;   // (Oathless Draw: the sword burns instead, jobs/bossskills.js)
    this.sevAcc = (this.sevAcc || 0) + dt;
    const c = Math.cos(this.atkAng), s = Math.sin(this.atkAng);
    while (this.sevAcc > 1 / 30) {
      this.sevAcc -= 1 / 30;
      if (JOB.on === 'gloam') {
        const hx = this.x - c * 20 + s * 10, hy = this.y - s * 20 - c * 10;
        JobFX.fire(hx + rand(-6, 6), hy + rand(-3, 3), rand(20, 32), 7, rand(0.6, 0.8));
        if (Math.random() < 0.25) breathAt(hx, hy, 8, 1, { dr: rand(10, 20), vz: rand(10, 30) });
      } else {
        drift(this.x - c * 20, this.y - s * 20, 30, this.x - c * 90 + rand(-12, 12), this.y - s * 90 + rand(-12, 12), 34 + rand(-6, 6), { pal: 'pale', w: 1.8, len: 0.5, life: 0.3 });
      }
    }
  };
  // the Mourncaller's shadows go for the first thing the cut opens
  const sever0 = Player.prototype.sever;
  Player.prototype.sever = function (a, dmg) {
    const n0 = G.projectiles.length;
    sever0.call(this, a, dmg);
    const E = G.projectiles[n0];
    if (JOB.on !== 'mourn' || !(E instanceof Echo)) return;
    const then0 = E.then;
    E.then = first => { then0(first); allies().forEach((s, i) => later(0.05 * i, () => send(s, first))); };
  };

  // ---- the cut that comes later (Severance's lane, and Aftercut's repeat of a four-pip heavy attack)
  const show0 = Echo.prototype.show;
  Echo.prototype.show = function (main) {
    if (!JOB.on) return show0.call(this, main);
    const job = JOB.on, s = this.shape, tone = main ? (job === 'mourn' ? { c: '#d6c8f0', dark: '#2a1e40' } : JTONE[job]) : { c: job === 'gloam' ? '#4a22b8' : '#bfaee0', dark: JTONE[job].dark }, pal = job === 'mourn' ? 'pale' : 'dark';
    Sfx.play(main ? 'severCut' : 'echo');
    if (s.k === 'lane') {
      const c = Math.cos(s.ang), n = Math.sin(s.ang), sa = Math.atan2(n * TILT, c), m = Math.max(4, Math.round(s.len / 70));
      for (let i = 0; i < m; i++) {
        const d = (i + 0.5) / m * s.len, off = (i % 2 ? 1 : -1) * s.w * 0.16, x = s.x + c * d, y = s.y + n * d;
        FX.cut(x - n * off, y + c * off, 26 + (i % 3) * 12, sa + (i % 2 ? 0.5 : -0.5), s.w * (main ? 1.9 : 1.4), main ? 6 : 4, { life: 0.22 + i * 0.015, ...tone });
        // the Gloamblade's furrow goes up in a wall of black fire, end to end; the Mourncaller's lane lets out pale breath
        if (job === 'gloam') later(i * 0.025, () => { for (let j = 0; j < 2; j++) JobFX.fire(x + rand(-18, 18), y + rand(-10, 10), rand(46, 74) * (main ? 1 : 0.7), rand(9, 12), rand(0.55, 0.85)); });
        else breathAt(x, y, 30, main ? 4 : 2, { pal, dr: rand(24, 44) });
      }
      FX.cut(s.x + c * s.len / 2, s.y + n * s.len / 2, 34, sa, s.len * 1.05, main ? 7 : 4, { life: 0.28, c: job === 'gloam' ? '#d6c6ff' : '#ffffff', dark: tone.dark });
      if (job === 'gloam' && main) {
        for (let i = 0; i < 3; i++) { const u0 = i / 3, u1 = (i + 1) / 3; bolt(s.x + c * s.len * u0, s.y + n * s.len * u0, 2, s.x + c * s.len * u1, s.y + n * s.len * u1, 2, 0.26, i * 0.04); }
        // it keeps burning low for a moment
        emit(0.7, () => { const d = rand(0, s.len); JobFX.fire(s.x + c * d + rand(-14, 14), s.y + n * d + rand(-8, 8), rand(16, 30), 6, rand(0.3, 0.45)); });
      }
      // the Mourncaller's lane opens as a row of reaping hooks, one after another down its length
      if (job === 'mourn') for (let i = 0; i < 3; i++) later(i * 0.05, () => { const d = (i + 0.5) / 3 * s.len, sd = i % 2 ? 1 : -1; FX.slash({ src: { x: s.x + c * d + n * sd * 26, y: s.y + n * d - c * sd * 26 }, ang: s.ang + sd * Math.PI / 2, z: 30, r: main ? 74 : 56, a0: 1.5, a1: -1.5, tilt: 0.12, w: main ? 30 : 22, sweep: 0.07, life: 0.24, cols: GHOST_SLASH }); });
      if (job === 'mourn' && main) for (const sd of [-1, 1]) drift(s.x, s.y, 30, s.x + c * s.len - n * sd * 30, s.y + n * s.len + c * sd * 30, 34, { pal: 'pale', w: 2.2, len: 0.6, wave: 6, life: 0.4 });
      return;
    }
    if (s.k === 'cone') { FX.slash({ src: { x: s.x, y: s.y }, ang: s.ang, z: 40, r: s.r * 0.8, a0: 2.1, a1: -2.2, tilt: 0.3, w: 40, sweep: 0.05, life: 0.24, big: true, cols: JCOL[job] }); if (job === 'mourn') breathAt(s.x + Math.cos(s.ang) * s.r * 0.5, s.y + Math.sin(s.ang) * s.r * 0.5, 34, 6, { pal }); return; }
    ring1(s.x, s.y, s.r * 0.3, s.r, JRING[job], 0.38, 9);
    for (let i = 0; i < 3; i++) FX.cut(s.x, s.y, 14 + i * 12, -0.5 + i * 0.5, s.r * 1.5, 5, { life: 0.24, ...tone });
    if (job === 'gloam') for (let i = 0; i < 12; i++) { const a = rand(TAU), r = rand(0.2, 0.9) * s.r; JobFX.fire(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r, rand(40, 64), rand(8, 11), rand(0.4, 0.6)); }
    else for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; breathAt(s.x + Math.cos(a) * s.r * 0.7, s.y + Math.sin(a) * s.r * 0.7, 20, 1, { pal, vz: rand(60, 100) }); }
  };

  // ---- Reaper's Reach: what a finisher kills throws a crescent on. The Gloamblade's goes up out of the body in black
  // fire; the Mourncaller's is pale and bends toward the nearest one still standing
  const reap0 = Player.prototype.reaper;
  Player.prototype.reaper = function (e, ang) {
    const n0 = G.projectiles.length;
    reap0.call(this, e, ang);
    if (!JOB.on) return;
    for (const r of G.projectiles.slice(n0)) {
      if (!(r instanceof Rend)) continue;
      r.o.job = JOB.on; r.o.fx = false; r.o.motes = 0;
      if (JOB.on === 'gloam') { r.o.cols = ['#030108', '#1c0a44', '#6a3ae0', '#d6c6ff']; r.o.glow = '#3a1a90'; }
      else {
        r.o.cols = ['#0a0612', '#4a3a6a', '#bfaee0', '#f6f0ff']; r.o.glow = '#7a6aa8';
        const t = G.enemies.filter(q => !q.dead && q !== e).sort((a, b) => dist(e, a) - dist(e, b))[0];
        if (t) { r.o.seek = t; r.o.turn = 7; }
      }
    }
    if (JOB.on === 'gloam') { for (let i = 0; i < 4; i++) JobFX.fire(e.x + rand(-12, 12), e.y + rand(-6, 6), rand(40, 60), 8, 0.4); breathAt(e.x, e.y, 30, 6); }
    else breathAt(e.x, e.y, 30, 8, { pal: 'pale', vz: rand(60, 100) });
  };

  // ---- Heavy Rhythm: the Flourish ring is in the job's colours (above); its free finisher is already the job's own
  // four-pip heavy attack. The Gloamblade's arm catches fire as it's ready; pale breath wraps the Mourncaller's blade
  const land0 = Player.prototype.landFinisher;
  Player.prototype.landFinisher = function (a) {
    const was = this.flourish;
    land0.call(this, a);
    if (!JOB.on || was || !this.flourish) return;
    const p = this;
    if (JOB.on === 'gloam') emit(0.5, () => { const [hx, hy] = hand(p, p.thU - 1.2, 12); JobFX.fire(hx, hy, rand(20, 34), 5, 0.3, 36); });
    else for (let i = 0; i < 8; i++) JobFX.add('breath', { cx: p.x, cy: p.y, a: i / 8 * TAU, spin: 1, speed: rand(5, 7), span: rand(1, 1.4), seed: rand(TAU), r0: rand(22, 30), dr: rand(-4, 6), z: rand(10, 30), vz: rand(60, 100), climb: rand(10, 20), w: rand(1.8, 2.4), dense: 1, life: rand(0.4, 0.5), pal: 'pale' });
  };

  // ---- the perfect dodge, Riposte and Twin Riposte
  const pd0 = Player.prototype.perfectDodge;
  Player.prototype.perfectDodge = function (src, opts) {
    // (Phantom's burst and the Afterimage's arrival make the job's flames)
    jobFlames++; tint++;
    try { pd0.call(this, src, opts); } finally { jobFlames--; tint--; }
    if (!JOB.on) return;
    const e = src && G.enemies.includes(src) && !src.dead ? src : null;
    if (JOB.on === 'gloam') {
      // the arm answers: it lashes back at what swung, by itself, as he goes
      if (e && dist(this, e) < 260) {
        const p = this;
        JobFX.add('claw', { x: p.x, y: p.y, z: 40, a: angTo(p, e), len: Math.min(210, dist(p, e)), life: 0.3 });
        later(0.07, () => { if (!e.dead) strike0.call(p, e, p.atkP * 0.5, { id: 'ANSWER', stagger: 3, kb: 120, tier: 2 }, true); });
      }
      breathAt(this.x, this.y, 30, 6);
    } else {
      // the dead remember who swung: a thread is tied to it, and pale breath slips off where he was
      if (e) thread(e);
      breathAt(this.x, this.y, 30, 8, { pal: 'pale' });
    }
  };
  const rip1 = Player.prototype.riposte;
  Player.prototype.riposte = function () {
    const was = { x: this.x, y: this.y }, e = this.stepTo;
    // (the trail he leaves as he goes is the job's flame)
    jobFlames++;
    try { if (!rip1.call(this)) return false; } finally { jobFlames--; }
    if (!JOB.on || !e) return true;
    const p = this;
    if (JOB.on === 'gloam') {
      // gone in black fire, out of it behind, and the arm has hold of it before the blade comes round
      for (let i = 0; i < 4; i++) JobFX.fire(was.x + rand(-14, 14), was.y + rand(-8, 8), rand(36, 56), 8, 0.35);
      for (let i = 0; i < 3; i++) JobFX.fire(p.x + rand(-12, 12), p.y + rand(-6, 6), rand(30, 48), 7, 0.3);
      JobFX.add('maw', { src: p, e, a: angTo(p, e), life: 0.4, claw: true });
      if (!e.isBoss) { const hold = { x: e.x, y: e.y }; emit(0.3, () => { if (!e.dead) { e.x = hold.x; e.y = hold.y; e.kx = e.ky = 0; } }); }
    } else {
      // down through his shadow and up out of it behind it; his shadows go for it with him
      JobFX.add('pool', { x: was.x, y: was.y, r: 30, life: 0.45, seed: rand(9) }); JobFX.add('pool', { x: p.x, y: p.y, r: 34, life: 0.5, seed: rand(9) });
      breathAt(p.x, p.y, 10, 8, { pal: 'pale', vz: rand(60, 110) });
      allies().forEach((s, i) => later(0.08 + 0.05 * i, () => send(s, e)));
    }
    return true;
  };
  // the Mourncaller's riposte hooks what it hits toward him
  const strike2 = Player.prototype.strike;
  Player.prototype.strike = function (e, dmg, a, isSkill) {
    const r = strike2.call(this, e, dmg, a, isSkill);
    if (r && JOB.on === 'mourn' && a && a.id === 'RIPOSTE' && !e.isBoss) { const to = angTo(e, this); e.kx = Math.cos(to) * 300; e.ky = Math.sin(to) * 300; }
    return r;
  };

  // ---- Blink Cut and Slip (cutting through as he dashes): the slash and sparks in the job's colours (above). The
  // Gloamblade's arm rakes along beside the blade; the Mourncaller leaves pale breath on what he cuts
  const past0 = Player.prototype.dashPast;
  Player.prototype.dashPast = function () {
    const was = this.cutting, seen = new Set(this.cutSet);
    past0.call(this);
    if (!JOB.on) return;
    if (!was && this.cutting && JOB.on === 'gloam') JobFX.add('claw', { x: this.x, y: this.y, z: 30, a: this.dashAng + 0.25, len: 110, life: 0.24 });
    if (this.cutting && JOB.on === 'gloam' && Math.random() < 0.5) JobFX.fire(this.x + rand(-8, 8), this.y + rand(-5, 5), rand(14, 24), 5, 0.3);
    if (JOB.on === 'mourn') for (const e of this.cutSet) if (!seen.has(e)) breathAt(e.x, e.y, 30, 5, { pal: 'pale' });
  };

  // ---- Afterimage (Phantom): the shade that copies his attacks swings in the job's colours, burns the job's flames,
  // and arrives and leaves the job's way
  for (const f of ['update', 'begin', 'hit', 'leave']) {
    const f0 = Afterimage.prototype[f];
    Afterimage.prototype[f] = function (...r) { jobFlames++; tint++; try { return f0.apply(this, r); } finally { jobFlames--; tint--; } };
  }
}

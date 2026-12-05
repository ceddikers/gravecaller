'use strict';
// The hunter's shadows: how they grow, how they fall and re-form, and the F key (tap to order a
// strike, hold for the signature wheel, hold by a soul or a fallen shadow to raise it). Numbers are
// in data/skills.js. A shadow fighting in the room keeps its entry in the save as `sh`.

// ---------------------------------------------------------------- growth

// Fixed by type, grade and level. Nothing about the hunter changes them.
function shadowStats(type, grade, level) {
  const d = mobDef(type), m = gradeMult(type, grade) * shadowLvlMult(level);
  return { hp: d.hp * SHADOW_HP * m, dmg: d.dmg * m };
}
function bindShadow(w, sh) {
  w.sh = sh; w.grade = sh.grade;
  const q = shadowStats(sh.type, sh.grade, sh.level || 1), k = w.hp / w.maxHp;
  w.maxHp = q.hp; w.hp = q.hp * k; w.dmg = q.dmg;
}

// Small shadows rise a grade at these levels (a boss's shadow only by Dominance), and their grades multiply more gently
// than a boss's (docs/plan/09, 7.2: the gentler steps, so a full pack of Knights doesn't outdo a boss).
const SMALL_GRADE_AT = [0, 8, 14, 20];
const SMALL_GRADE_MULT = [1, 1.15, 1.3, 1.5, 1.8];
const gradeMult = (type, grade) => (SHADOW_DEFS[type] && SHADOW_DEFS[type].boss ? GRADE_MULT : SMALL_GRADE_MULT)[grade] || 1;
function gradeByLevel(sh) {
  if (!SHADOW_DEFS[sh.type] || SHADOW_DEFS[sh.type].boss) return false;
  let g = 0;
  SMALL_GRADE_AT.forEach((lv, i) => { if (sh.level >= lv) g = i; });
  if (g <= sh.grade) return false;
  sh.grade = g;
  return true;
}
// What a flame of a type he already has is worth to that shadow: a share of its next level (docs/plan/09, 7.2).
// A marked enemy's flame is worth twice its row; killing a boss he already has, half a level every time.
const SOUL_XP = { horde: 0.2, small: 0.3, champion: 0.5, boss: 0.5, marked: 2 };
const HORDE_TYPES = ['fangling', 'spiderling', 'imp', 'thrall', 'oathblade'];
const soulShare = (type, marked) => (SHADOW_DEFS[type].boss ? SOUL_XP.boss : isChampion(type) ? SOUL_XP.champion : HORDE_TYPES.includes(type) ? SOUL_XP.horde : SOUL_XP.small) * (marked ? SOUL_XP.marked : 1);
// XP from play stops at his own level; XP from repeat arises can take a shadow this many levels past it.
const PAST_CAP = 3;

// Puts XP into one shadow, levelling it as far as `most` allows (his level, or past it for a repeat arise). What doesn't
// fit is kept, up to one level's worth. Returns how many levels it rose.
function feedXp(s, sh, n, most = s.level + PAST_CAP) {
  sh.xp += n;
  let up = 0;
  while (sh.level < most && sh.xp >= shadowXpNeed(sh.level)) { sh.xp -= shadowXpNeed(sh.level); sh.level++; up++; }
  if (sh.level >= most) sh.xp = Math.min(sh.xp, shadowXpNeed(sh.level));
  gradeByLevel(sh);
  return up;
}
// A shadow that rose: every body of it standing takes its new strength, and shows it
function shadowRose(sh) {
  for (const w of G.allies.filter(a => a.sh === sh && !a.dead)) {
    bindShadow(w, sh);
    w.hp = w.maxHp;
    shadeBurst(w.x, w.y, 10, 60, w.r);
    FX.text(w.x, w.y, 'LV ' + sh.level, '#c8b4ff', 18, w.r * 1.8 + 60);
  }
  Sfx.play('shadowUp');
}

// Every shadow learns from what the hunter kills; those left behind learn a quarter as much, those away working half.
// XP from play can't take one past the hunter's own level (one that a repeat arise has taken past it keeps its level).
function shadowXp(n) {
  const s = G.save;
  for (const sh of s.shadows) {
    const was = sh.level, g = sh.grade, k = sh.deployed ? 1 : isAway(s, sh) ? AWAY_XP : STORED_XP;
    if (sh.level >= s.level) { sh.xp = Math.min(sh.xp + n * k, shadowXpNeed(sh.level)); continue; }
    feedXp(s, sh, n * k, s.level);
    if (sh.level > was || sh.grade > g) shadowRose(sh);
  }
}

// ---------------------------------------------------------------- falling and re-forming

// A fallen shadow becomes a pool of shade where it fell.
function shadowFell(w) {
  if (w.sigNext && !w.sigNext.free) G.player.auth = Math.min(AUTH.max, G.player.auth + AUTH.seg);   // it never got to it
  if (!w.sh || G.state !== 'run') return;
  if (hasMem('grief')) { G.player.gainAuth(AUTH.seg); FX.ring(G.player.x, G.player.y, 10, 110, '#b49cff', 0.4, 6); }   // Grief: a piece of his crown for it
  if (hasMem('rally')) G.player.mend(G.player.maxHp * MEM.rally.heal);   // Rally
  Run.fell(w);
  G.pools.push({ x: w.x, y: w.y, r: w.r, sh: w.sh, type: w.type, t: 0, hold: 0, seed: rand(9) });
  Sfx.play('fallen');
}
function reform(q, byHand) {
  q.done = true;
  if (byHand) { G.player.mp -= REFORM.cost; G.player.gesture('raise', 0.6); }
  spawnWolf(q.type, q.x, q.y, 'ally', q.sh.grade, q.sh);
  shadeBurst(q.x, q.y, 16, 70, q.r);
  Sfx.play('reform');
}

// The soul or fallen shadow that holding Command would raise, or the gift it would take (world/goals.js).
function holdTarget() {
  const p = G.player;
  let near = null, nd = 90;
  for (const s of [...G.souls, ...G.pools, ...(G.room.gifts || []).filter(q => !q.used), ...(G.room.picks || []).filter(q => !q.used && q.ready())]) {
    const d = dist(p, s);
    if (d < nd && (!s.sh || p.mp >= REFORM.cost)) { nd = d; near = s; }
  }
  return near;
}
function updateHolds(dt) {
  const near = G.wheel ? null : holdTarget(), holding = near && Bind.holding('command') && !(G.fKey && G.fKey.on);
  if (!near) Bind.latch.command = false;   // (HOLDS: PRESS lets go when there's nothing left to hold)
  const stay = hasDeal('restless') && !!G.room.floor;   // Restless Dead: flames wait for him
  for (const s of G.souls) { if (!stay) s.life -= dt; if (s !== near) s.hold = 0; }
  const pack = packOnly(G.save.shadows) && G.allies.some(a => a.sh && !a.dead);
  for (const q of G.pools) { q.t += dt * (pack ? PACK_REFORM : 1); if (q !== near) q.hold = 0; }
  for (const q of G.room.gifts || []) if (q !== near) q.hold = 0;
  for (const q of G.room.picks || []) if (q !== near) q.hold = 0;
  if (near) near.hold = holding ? near.hold + dt : 0;
  if (near && near.hold >= REFORM.hold) { Bind.latch.command = false; if (near.pick) near.take(); else if (near.gift) takeGift(near); else if (near.sh) reform(near, true); else raiseSoul(near); }
  for (const q of G.pools) if (!q.done && q.t >= REFORM.time) reform(q, false);
  G.pools = G.pools.filter(q => !q.done);
}

// ---------------------------------------------------------------- the Command key

const WHEEL = { open: 0.2, slow: 0.12, slowFor: 2.5 };

// Time while the wheel is open. It can't be used to dodge for ever: after a moment it runs on.
const wheelTime = () => (G.wheel && G.wheel.t < WHEEL.slowFor ? WHEEL.slow : 1);

// Called once a frame, in real time.
function updateCommand(rdt) {
  const p = G.player, down = Bind.down('command'), lost = Input.lost;
  Input.lost = false;
  if (lost || G.sub !== 'play' || p.dead || G.lockInput) { G.wheel = null; G.fKey = null; return; }
  if (Bind.pressed('command')) {
    Bind.eat('command');
    const near = holdTarget();
    G.fKey = { t: 0, on: !near };
    if (near && Bind.toggles()) Bind.latch.command = !Bind.latch.command;
  }
  const K = G.fKey;
  if (!K) return;
  K.t += rdt;
  if (K.on && down && !G.wheel && K.t > WHEEL.open && hasCrown(G.save) && (G.allies.some(a => !a.temp) || G.pools.length)) openWheel();
  if (G.wheel) aimWheel(rdt);
  if (down) return;
  if (G.wheel) closeWheel(); else if (K.on) orderStrike();
  G.fKey = null;
}

// The living enemy nearest a point on the floor.
function enemyNear(at) {
  let tg = null, td = 1e9;
  for (const e of G.enemies) {
    if (e.dead || e.hidden || ['corpse', 'dying', 'intro'].includes(e.state)) continue;
    const d = dist(at, e);
    if (d < td) { td = d; tg = e; }
  }
  return tg;
}

// A tap: every shadow strikes the enemy nearest the cursor, at twice its damage.
function orderStrike() {
  const p = G.player, tg = p.cd.f <= 0 && G.allies.length ? enemyNear(G.mouseWorld) : null;
  if (!tg) return;
  p.cd.f = 8;
  for (const a of G.allies) a.command(tg, 2);
  p.gesture('point', 0.45, angTo(p, tg));
  Sfx.play('command');
  FX.ring(tg.x, tg.y, 140, 20, '#9a7bff', 0.4, 6);
  FX.ring(p.x, p.y, 10, 90, '#9a7bff', 0.3, 4);
}

function openWheel() {
  // one for each shadow, not each body: the nearest of its bodies standing does it, or one of its pools re-forms for it
  const m = Input.mouse, p = G.player, list = [], seen = new Set();
  for (const w of G.allies.filter(a => !a.dead && !a.temp && SIGS[a.type]).sort((a, b) => dist(a, p) - dist(b, p))) { const k = w.sh || w; if (!seen.has(k)) { seen.add(k); list.push({ type: w.type, w }); } }
  for (const pool of G.pools) { const k = pool.sh || pool; if (!seen.has(k)) { seen.add(k); list.push({ type: pool.type, pool }); } }
  if (!list.length) return;
  const R = 104 + Math.max(0, list.length - 6) * 15;
  G.wheel = { t: 0, ox: m.x, oy: m.y, cx: clamp(m.x, R + 60, VW - R - 60), cy: clamp(m.y, R + 70, VH - R - 70), R, list, sel: -1, target: enemyNear(G.mouseWorld) };
  Sfx.play('wheel');
}
// Nothing is picked until the mouse has really moved, so letting go at once does nothing.
function aimWheel(rdt) {
  const W = G.wheel, m = Input.mouse, dx = m.x - W.cx, dy = m.y - W.cy, n = W.list.length, was = W.sel;
  W.t += rdt;
  if (W.target && (W.target.dead || W.target.state === 'corpse')) W.target = enemyNear(W.target);
  W.sel = Math.hypot(dx, dy) < 34 || Math.hypot(m.x - W.ox, m.y - W.oy) < 14 ? -1 : Math.round((Math.atan2(dy, dx) + Math.PI / 2) / TAU * n + n) % n;
  if (W.sel !== was && W.sel >= 0) Sfx.play('ui');
}
// Whether the wheel's choice can be fired now.
function canFire(e, target) { return !!(e && e.w && !e.w.dead && !e.w.sig && !e.w.sigNext && G.player.auth >= AUTH.seg && (target || e.type === 'ashfang')); }
function closeWheel() {
  const W = G.wheel, e = W.list[W.sel];
  G.wheel = null;
  if (!e) return;
  if (!canFire(e, W.target)) { Sfx.play('deny'); return; }
  G.player.auth -= AUTH.seg;
  e.w.sigNext = { target: W.target };
  G.player.gesture('point', 0.5, W.target ? angTo(G.player, W.target) : undefined);
}

// ---------------------------------------------------------------- signatures

// A signature waits for the shadow to finish what it is in the middle of.
const SIG_FREE = ['chase', 'windup', 'recover', 'stagger', 'stumble', 'getup'];

function trySignature(w) {
  if (w.dead || !SIG_FREE.includes(w.state) || !w.rig.J) return;
  const S = SIGS[w.type], hi = !!w.sh && w.sh.level >= 15;
  let tg = w.sigNext.target;
  const free = !!w.sigNext.free;   // (set off by another's: Twin Signature)
  if (!tg || tg.dead || tg.state === 'corpse') tg = enemyNear(w);
  w.sigNext = null;
  if (!tg && w.type !== 'ashfang') { if (!free) G.player.auth = Math.min(AUTH.max, G.player.auth + AUTH.seg); return; }
  if (w.kit) w.stop(); else { w.move = null; w.rig.paw = null; }
  w.sig = { tg, hi };
  if (tg) { w.forced = tg; w.forcedT = 5; }
  Sfx.play('signature');
  Cam.shake(6, 0.25);
  FX.ring(w.x, w.y, 10, 90 + w.r, '#8a6cff', 0.45, 8);
  shadeRing(w.x, w.y, w.r * 1.5 + 18, 9, 22);
  // too far away: it goes through the dark to get there
  const near = (lo, hi2) => { const d = dist(w, tg) - tg.r; if (d > hi2 || d < lo || Nav.way(w, tg)) sigWarp(w, tg, tg.r + (lo + Math.min(hi2, lo + 260)) / 2); };
  if (w.type === 'ashfang') { w.state = 'howl'; w.t = 0; w.z = 0; w.howled = false; Sfx.play('growl', w.def.s); } else if (w.type === 'fangling') {
    near(60, 300);
    w.sig.left = S.n[+hi]; w.boost = S.mult; w.z = 0;
    w.startWindup(tg, 'lunge'); w.t = w.windDur() * 0.4;
  } else if (w.type === 'ridgeback') {
    near(90, 360);
    w.state = 'quake'; w.t = 0; w.z = 0; w.landed = false; w.lungeAng = angTo(w, tg);
    Sfx.play('growl', w.def.s);
  } else {
    const M = w.kit.moves[S.move];
    near(M.range[0], M.range[1]);
    w.sig.stagger = SIG_STAGGER; w.boost = SIG_MULT;
    w.begin(S.move, tg);
  }
  // Twin Signature: the nearest other shadow follows with its own, weaker and for nothing
  if (free) { w.sig.half = MEM.twin.k; if (w.boost) w.boost *= MEM.twin.k; if (w.sig.stagger) w.sig.stagger *= MEM.twin.k; }
  else if (hasMem('twin') && tg) {
    let o = null, od = MEM.twin.reach;
    for (const a of G.allies) { const d = dist(a, w); if (a !== w && !a.dead && !a.temp && SIGS[a.type] && a.type !== 'ashfang' && !a.sig && !a.sigNext && d < od) { od = d; o = a; } }
    if (o) o.sigNext = { target: tg, free: true };
  }
}

// Into the floor, and up beside its mark.
function sigWarp(w, tg, d) {
  const a = angTo(tg, w), from = { x: w.x, y: w.y }, q = { r: w.r };
  // (round to another side, if there is something in the way)
  for (const off of Blocks.list.length ? [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6, Math.PI] : [0]) {
    const x = q.x = tg.x + Math.cos(a + off) * d, y = q.y = tg.y + Math.sin(a + off) * d;
    keepInRoom(q);
    if (Math.hypot(q.x - x, q.y - y) < 20 && Blocks.clear(q, tg, 6)) break;
  }
  w.x = w.px = w.lx = q.x; w.y = w.py = w.ly = q.y;
  w.kx = w.ky = 0;
  w.ang = angTo(w, tg);
  w.rig.reset(w.x, w.y, w.ang);
  w.rig.update(STEP);
  shadeStreak(from, w);
  shadeBurst(from.x, from.y, 12, 60, w.r);
}

// What a wolf shadow does in its own signature and its second move (its update calls this).
const QUAKE = { wind: 0.42, air: 0.5, h: 130, rec: 0.6 };
Object.assign(Wolf.prototype, {
  // Trait bonuses against one target.
  traitK(t) {
    const T = TRAITS[this.type];
    if (!T || !this.sh || this.sh.level < 5) return 1;
    if (this.type === 'fangling') return 1 + T.k * Math.min(T.most, G.allies.filter(a => a !== this && !a.dead && a.type === 'fangling').length);
    if (this.type === 'matron') return t && (t.down || G.projectiles.some(q => q instanceof Snare && q.e === t && !q.dead)) ? T.k : 1;
    if (this.type === 'thole') return t && t.maxHp && t.hp < t.maxHp * T.half ? T.k : 1;
    if (this.type === 'chiyo') return t && t.maxHp && t.hp > t.maxHp * T.half ? T.k : 1;
    if (this.type === 'ashfang') return t && t.ang !== undefined && Math.abs(angDiff(t.ang, angTo(t, this))) > BACK.arc ? T.k : 1;
    return 1;
  },

  // Between lunges, a striker works its way round to its prey's back, unless it is what the prey is facing.
  flank(tg) {
    if (this.type !== 'ashfang' || tg.ang === undefined || tg.tgt === this) return;
    const off = angDiff(angTo(tg, this), tg.ang + Math.PI);
    if (Math.abs(off) > 0.5 && Math.abs(off) < 2.6) this.strafe = off > 0 ? -1 : 1;
  },

  updateQuake(dt) {
    const Q = QUAKE, S = SIGS.ridgeback, tg = this.sig && this.sig.tg && !this.sig.tg.dead ? this.sig.tg : null, t = this.t;
    if (t < Q.wind) {
      if (tg && t < Q.wind * 0.75) { this.lungeAng = angTo(this, tg); this.qTo = { x: tg.x, y: tg.y, r: this.r }; }
      this.qTo = this.qTo || { x: this.x, y: this.y, r: this.r };
      this.qFrom = { x: this.x, y: this.y };
    } else if (t < Q.wind + Q.air) {
      if (this.z === 0) { Sfx.play('pounce', this.def.s); this.rig.squash(1.1); FX.dust(this.x, this.y, 10, this.lungeAng + Math.PI, { speed: 220, size: 10 }); }
      const k = (t - Q.wind) / Q.air;
      this.x = lerp(this.qFrom.x, this.qTo.x, smooth(k)); this.y = lerp(this.qFrom.y, this.qTo.y, smooth(k));
      this.z = Math.max(0.5, Math.sin(Math.PI * k) * Q.h);
    } else if (!this.landed) {
      const r = S.r[+!!(this.sig && this.sig.hi)];
      this.landed = true; this.z = 0; this.qTo = null;
      this.rig.squash(0.78);
      FX.ring(this.x, this.y, 30, r * 1.1, '#8a6cff', 0.5, 14);
      FX.crack(this.x, this.y, r * 0.75);
      FX.dust(this.x, this.y, 18, null, { speed: 300, size: 12, life: 0.8, up: 120 });
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; FX.flame(this.x + Math.cos(a) * r * 0.7, this.y + Math.sin(a) * r * 0.7, { h: rand(30, 54), w: rand(8, 12), life: rand(0.35, 0.6) }); }
      Sfx.play('slam'); Cam.shake(14, 0.4);
      if (hitCircle(this, this.x, this.y, r, this.dmg * S.mult * (this.buffed ? 1.3 : 1) * ((this.sig && this.sig.half) || 1), { ang: this.lungeAng, kb: 520, stagger: S.stagger, tier: 4 })) G.player.shadowHit();
    } else if (t > Q.wind + Q.air + Q.rec) this.toChase();
    return this.lungeAng;
  },

  // Level 10: it bites again at whatever its lunge has left it next to.
  canGnash(tg) { return this.team === 'ally' && this.sh && this.sh.level >= 10 && !this.sig && tg && !this.gnashed && dist(this, tg) < this.r + tg.r + GNASH.reach * 0.8; },
  updateGnash(tg) {
    const N = GNASH;
    if (tg && this.t < N.wind * 0.8) this.lungeAng = angTo(this, tg);
    if (this.t >= N.wind && !this.hitDone) {
      this.hitDone = true;
      const s = Shape.cone(this.x, this.y, this.lungeAng, N.span, this.r + N.reach);
      this.snap(this.x + Math.cos(this.lungeAng) * (this.r + 26), this.y + Math.sin(this.lungeAng) * (this.r + 26));
      Sfx.play('bite');
      if (hitShape(this, s, this.dmg * N.mult * (this.buffed ? 1.3 : 1) * this.traitK(tg), { ang: this.lungeAng, kb: 120, stagger: N.stagger, tier: 2 })) G.player.shadowHit();
    }
    if (this.t >= N.dur) this.toChase();
    return this.lungeAng;
  },

  // Their poses: see animate in enemies/wolf.js.
  sigPose(st, k, now) {
    if (st === 'gnash') {
      const N = GNASH, w = smooth(clamp(k / N.wind, 0, 1)), q = k - N.wind;
      return q < -0.04 ? qpose({ crouch: 3 + 3 * w, pitch: -0.1 * w, headPitch: -0.2, neck: -1.2 * w, arch: 3 * w, bristle: w, jaw: 0.6 + Math.sin(now * 40) * 0.08, ears: 1, tail: 0.4, k: 2 })
        : q < 0.05 ? qpose({ crouch: 1, pitch: 0.05, headPitch: 0.1, neck: 1.4, arch: -3, jaw: this.snapped && q > 0 ? 0 : 1, ears: 1, bristle: 0.5, tail: 0.1, k: 5 })
          : qpose({ crouch: 3, pitch: -0.12, headPitch: -0.45, headYaw: Math.sin(q * 46) * 0.45 * clamp(1 - q / 0.34, 0, 1), neck: 0.9 - q * 2, arch: -0.5, roll: Math.sin(q * 46) * 0.09 * clamp(1 - q / 0.34, 0, 1), jaw: 0.05, ears: 1, bristle: 0.4, tail: 0.2, k: 3 });
    }
    // quake: digs in and coils, springs high, hangs with its back arched, and comes down on all four feet
    const Q = QUAKE, w = clamp(k / Q.wind, 0, 1), a = (k - Q.wind) / Q.air, r = clamp((k - Q.wind - Q.air) / Q.rec, 0, 1);
    return a < 0 ? qpose({ crouch: 5 * smooth(w) + 5 * smooth(clamp(w * 2 - 1, 0, 1)), pitch: -0.2 * smooth(w) + Math.sin(now * 60) * 0.02, headPitch: -0.4, neck: -0.9 * w, arch: 4.5 * smooth(w), bristle: w * 1.2, jaw: 0.4 + Math.sin(now * 44) * 0.08, ears: 1, tail: 0.5, k: 1.9 })
      : a < 0.22 ? qpose({ legs: 'spring', crouch: -1, pitch: 0.46, arch: -3, neck: 0.4, jaw: 0.8, ears: 1, bristle: 1, tail: 0.1, k: 4 })
        : a < 0.62 ? qpose({ legs: 'lunge', crouch: -1, pitch: 0.1, arch: 4.5, neck: -0.2, headPitch: -0.5, jaw: 1, ears: 1, bristle: 1.2, tail: 0.6, k: 3 })
          : a < 1 ? qpose({ legs: 'reach', crouch: 0, pitch: -0.42, arch: 3, neck: 0.6, headPitch: -0.3, jaw: 1, ears: 1, bristle: 1, tail: 0.8, k: 3 })
            : qpose({ crouch: 10 * (1 - smooth(r)) + 1.5, pitch: -0.3 * (1 - smooth(clamp(r * 1.6, 0, 1))), headPitch: -0.5 * (1 - r), neck: 0.3 * (1 - r), arch: 4 * (1 - smooth(r)), headYaw: r > 0.45 ? Math.sin(k * 40) * 0.35 * (1 - r) : 0, bristle: 1 - r, jaw: 0.6 * (1 - r) + 0.1, ears: 0.8, tail: 0.3, k: r < 0.12 ? 4 : 1.7 });
  },
});

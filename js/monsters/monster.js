'use strict';
// How every monster that isn't a wolf lives, fights, gets hurt and dies. Each kit (js/monsters/*.js)
// says what is its own: its numbers, its moves and its poses. Hits, juggles, knockdowns and how a
// body dissolves are the wolf's (enemies/wolf.js), so every enemy answers a blow the same way.
//
// A kit has:
//   def     hp, r (body radius), s (how big its sounds and dust are), speed, dmg, soul;
//           armor, heavy (can't be thrown), rooted (can't be moved at all), grit (how many quick light
//           blows stagger it before it shrugs them off; 3)
//   roam    { near, far }: the distance it likes to keep; circle and back: how fast it sidesteps and
//           backs away; face: true if it always faces its target; acc, turn
//   moves   name: { range: [min, max], wind, lock (when its aim stops following, 0 to 1), dur, rec,
//           weight, firm (can't be interrupted once it starts), free (doesn't hold its facing),
//           shape(m) (the telegraph, and what it hits), mark(m, k) (the telegraph during the move),
//           share (how much of the telegraph fills in the wind-up), start, aim(m, k, dt, tg), go, run(m, k, dt, tg), end }
//                (a move can have a pose of its own, the same way: see ownPose in chapel.js)
//   pose(m, st, t, x)   the pose for spawn, chase, windup, strike, recover and flair
//   dead(m, D, x)       its own death, or nothing for the usual one; deadStep for what happens during it
//   tick, step, guard, stop, onDie, onFlair, ground (drawn under it), over (drawn on it), voice, gore,
//   lamp(m): a light it carries, { r, col, a }

// The last pose in a list of [time, pose] whose time has come.
const keyPose = (t, list) => { let p = list[0][1]; for (const [a, q] of list) if (t >= a) p = q; return p; };

class Monster extends Wolf {
  constructor(type, x, y, team, grade = 0) {
    super(type, x, y, team, grade);
    this.vx = this.vy = 0; this.mv = ''; this.move = null; this.hits = new Set(); this.m = {};
    this.aimAt = { x, y }; this.jabs = 0; this.jabT = 0; this.shrug = 0; this.rage = false; this.flairT = 0; this.flairCd = rand(2, 5); this.fall = 1; this.hidden = false;
    this.lungeAng = this.ang;
    const k = this.kit, s = this.def.s;
    this.rig.onStep = (ft, sp) => (k.step ? k.step(this, ft, sp) : sp > 140 && Math.random() < 0.5 && FX.dust(ft.x, ft.y, 1, null, { speed: 40, size: 4 * s, life: 0.3 }));
    if (k.init) k.init(this);
  }

  get kit() { return KITS[this.type]; }
  newRig(d, x, y) { return this.kit.rig(x, y, this.ang); }
  get gore() { return this.team === 'ally' ? ['#e8dcff', '#8a6cff', '#3a2488'] : this.kit.gore || ['#ffd0a0', '#c02a20', '#4c0c14']; }
  cry(what) { const c = this.kit.voice && this.kit.voice[what]; if (c) Sfx.play(c, this.def.s); else Sfx.play(what === 'die' ? 'wolfDie' : what, this.def.s); }

  windDur() { return this.move.wind * (this.team === 'ally' ? (this.buffed ? 0.53 : 0.75) : this.buffed ? 0.8 : 1); }
  lockAt() { return this.windDur() * (this.move.lock || 0.65); }

  startWindup(tg) {
    const d = dist(this, tg) - tg.r, ok = Object.keys(this.kit.moves).filter(n => { const M = this.kit.moves[n]; return d >= M.range[0] && d <= M.range[1]; });
    if (!ok.length) { this.eager = 1; return; }
    let n = rand(ok.reduce((s, q) => s + (this.kit.moves[q].weight || 1), 0)), i = 0;
    while (i < ok.length - 1 && (n -= this.kit.moves[ok[i]].weight || 1) > 0) i++;
    this.begin(ok[i], tg);
  }

  begin(name, tg) {
    this.mv = name; this.move = this.kit.moves[name];
    this.state = 'windup'; this.t = 0; this.glint = false; this.flairT = 0; this.eager = 0; this.boost = this.boost || 1;
    if (tg) { this.lungeAng = angTo(this, tg); this.aimAt = { x: tg.x, y: tg.y }; this.aimD = dist(this, tg); }
    if (this.team === 'foe' && !this.hasToken) { this.hasToken = true; G.tokens++; }
    this.cry('tell');
    if (this.move.start) this.move.start(this, tg);
  }

  command(target, boost) {
    if (!target || this.dead || this.state === 'spawn') return;
    this.forced = target; this.forcedT = 4;
    if (this.state === 'chase') { this.wait = 0; this.boost = boost; }
  }

  // ---- for moves

  // Drags something toward it, to stop about `gap` away.
  pull(t, gap) {
    if (t.isBoss || (t.def && (t.def.rooted || t.def.heavy))) return;
    const a = angTo(t, this), v = clamp((dist(this, t) - gap) * 8, 0, 700);
    t.kx = Math.cos(a) * v; t.ky = Math.sin(a) * v;
  }
  go(v, dt) { this.x += Math.cos(this.lungeAng) * v * dt; this.y += Math.sin(this.lungeAng) * v * dt; }
  get hue() { return this.team === 'ally' ? ['#8a6cff', '#c8b4ff', '#1a0a4a'] : this.kit.hue || ['#ff5a3a', '#ffc09a', '#2a0608']; }

  // ---- each step

  update(dt) {
    if (this.dead) { this.updateDeath(dt); return; }
    this.flash -= dt; this.t += dt; this.forcedT -= dt; this.buffT -= dt; this.hopT += dt; this.jabT -= dt; this.shrug -= dt;
    if (this.sigNext) trySignature(this);
    if (this.rage && this.state === 'chase') { this.rage = false; this.wait = Math.min(this.wait, 0.1); }
    const kit = this.kit, d = this.def, ally = this.team === 'ally', tg = this.pickTarget(), ox = this.x, oy = this.y;
    let face = null;
    if (!d.rooted) { this.x += this.kx * dt; this.y += this.ky * dt; }
    const kd = Math.exp(-(this.state === 'down' || this.state === 'air' ? 2.6 : 8) * dt);
    this.kx *= kd; this.ky *= kd;
    // its own flames are part of the sprite: these only lick the floor beside it
    if (ally && !this.hidden && this.z < 30 && Math.random() < dt * 2.5) FX.flame(this.x + pick([-1, 1]) * this.r * rand(0.9, 1.25), this.y + rand(-6, 2), { z: 0, h: 10 + 4 * d.s, w: 4 + d.s, life: 0.5 });
    if (this.buffed && Math.random() < dt * 9) FX.flame(this.x + rand(-1, 1) * this.r * (ally ? 1.3 : 0.6), this.y + rand(-4, 4), { z: ally ? 0 : this.z + d.s * 16, h: 18 * d.s, w: 5.5 * d.s, life: 0.5, ember: !ally });
    if (kit.tick && this.rig.J) kit.tick(this, dt, tg);

    const mv = this.move;
    switch (this.state) {
      case 'spawn':
        if (this.t > (kit.spawnT || 0.6)) { this.state = 'chase'; this.t = 0; }
        break;
      case 'chase': face = this.roam(dt, tg); break;
      case 'windup': {
        const W = this.windDur(), lock = this.lockAt();
        if (tg && this.t < lock) { this.lungeAng = angTo(this, tg); this.aimAt = { x: tg.x, y: tg.y }; this.aimD = dist(this, tg); }
        if (mv.aim) mv.aim(this, clamp(this.t / W, 0, 1), dt, tg);
        this.vx = chase(this.vx, 0, 9, dt); this.vy = chase(this.vy, 0, 9, dt);
        this.x += this.vx * dt; this.y += this.vy * dt;
        face = this.lungeAng;
        if (this.t >= lock && !this.glint) {
          this.glint = true;   // its aim is locked
          const J = this.rig.J, at = J && (J.head || J.O), [c, , dark] = this.hue;
          if (at) { FX.cut(at.x, at.y, at.u + 2, 0, 34 + d.s * 9, 2.2, { c, dark, life: 0.22 }); FX.cut(at.x, at.y, at.u + 2, Math.PI / 2, 20 + d.s * 5, 1.8, { c, dark, life: 0.22 }); }
        }
        if (this.t >= W) { this.state = 'strike'; this.t = 0; this.hits.clear(); this.did = false; this.sx = this.x; this.sy = this.y; if (mv.go) mv.go(this, tg); this.cry(mv.cry || 'attack'); }
        break;
      }
      case 'strike': {
        const D = this.strikeDur || mv.dur;
        mv.run(this, clamp(this.t / D, 0, 1), dt, tg);
        face = mv.free ? null : this.lungeAng;
        if (this.state === 'strike' && this.t >= D) { if (mv.end) mv.end(this); this.state = 'recover'; this.t = 0; this.strikeDur = 0; this.releaseToken(); this.boost = 1; }
        break;
      }
      case 'recover':
        this.vx = this.vy = 0;
        if (this.t >= mv.rec * (ally ? (this.buffed ? 0.42 : 0.6) : 1)) this.toChase();
        break;
      default: this.stepReact(dt); this.vx = this.vy = 0;
    }
    // things that fly settle back to their height
    if (kit.hover && !['strike', 'air', 'down', 'getup'].includes(this.state) && !kit.holdZ) this.z = chase(this.z, kit.hoverAt ? kit.hoverAt(this) : kit.hover, 5, dt);

    if (face !== null) this.steer(face, dt, this.state === 'chase' ? kit.turn || 6 : kit.turnAim || 12, this.state === 'chase' ? 1 : 2.4);
    else this.turnV = chase(this.turnV, 0, 12, dt);
    if (this.state !== 'air' && !this.hidden && this.z < 120) {
      for (const o of ally ? G.allies : G.enemies) {
        if (o === this || o.dead || o.isBoss || o.hidden || (o.z || 0) > 120) continue;
        const dx = this.x - o.x, dy = this.y - o.y, dd = Math.hypot(dx, dy), min = this.r + o.r;
        if (dd > 0 && dd < min && !d.rooted) { const q = (d.heavy ? 0.2 : 0.5) * (min - dd) / dd; this.x += dx * q; this.y += dy * q; }
      }
      // and never inside him or anyone on his side: through and out on a lunge, otherwise back out (space/ground.js)
      Path.spacing(this, ally ? G.enemies : [G.player, ...G.allies, ...G.decoys], dt);
    }
    keepInRoom(this);
    this.animate(dt, ox, oy, tg);
  }

  // Keeps the distance it likes, circling or standing its ground, and picks its moment.
  roam(dt, tg) {
    const kit = this.kit, d = this.def, ally = this.team === 'ally', goal = tg || (ally ? G.player : null), R = kit.roam;
    const spd = d.speed * (this.buffed ? 1.3 : 1) * (kit.gaitSpeed ? kit.gaitSpeed(this) : 1) * (ally && !tg ? 1 + (SPRINT.k - 1) * ((G.player && G.player.sprintK) || 0) : 1);   // (keeping up with him on a sprint)
    let wx = 0, wy = 0, a = this.ang;
    if (this.flairT > 0) this.flairT -= dt;
    if (goal) {
      const dd = dist(this, goal) - (tg ? goal.r : 0);
      a = angTo(this, goal);
      const way = Nav.way(this, goal);
      let { near, far } = tg ? R : { near: 60, far: 120 };
      // it has been waiting and nothing is in reach: close in
      if (tg && this.eager) { far = Math.min(far, Math.max(...Object.values(kit.moves).map(q => q.range[1])) - 12); near = Math.min(near, far * 0.5); }
      if (this.flairT <= 0) {
        const c = Math.cos(a), n = Math.sin(a);
        if (way && (tg || dd > far)) { const q = angTo(this, way); wx = Math.cos(q); wy = Math.sin(q); } else if (dd > far) { wx = c; wy = n; } else if (dd < near && tg) { wx = -c * (R.back || 0.5); wy = -n * (R.back || 0.5); } else if (tg && R.circle) { wx = -n * this.strafe * R.circle; wy = c * this.strafe * R.circle; }
      }
      if (tg) {
        this.wait -= dt; this.flairCd -= dt;
        if (this.wait <= 0 && !way && (ally || mayAttack(this))) this.startWindup(tg);
        else if (this.flairCd <= 0 && this.wait > 0.7 && dd > near && dd < far + 160) this.flair();
      } else { this.flairCd -= dt; if (this.flairCd <= 0 && dd < far + 30) this.flair(); }
    }
    this.vx = chase(this.vx, wx * spd, kit.acc || 9, dt); this.vy = chase(this.vy, wy * spd, kit.acc || 9, dt);
    if (!d.rooted && this.state === 'chase') { this.x += this.vx * dt; this.y += this.vy * dt; }
    return (kit.roam.face && tg) || Math.hypot(this.vx, this.vy) < 14 ? a : Math.atan2(this.vy, this.vx);
  }

  // Something it does between attacks, just because of what it is.
  flair() { this.flairT = this.kit.flairT || 1.2; this.flairDur = this.flairT; this.flairCd = rand(5, 9); if (this.kit.onFlair) this.kit.onFlair(this); }

  // ---- being hit

  takeHit(dmg, src, opts = {}) {
    if (this.dead || this.state === 'spawn' || this.hidden) return null;
    const kit = this.kit, d = this.def, was = this.state;
    if (kit.guard) { const g = kit.guard(this, dmg, src, opts); if (g) return g; }
    let o = opts;
    const firm = this.state === 'strike' && this.move.firm, light = (opts.tier || 1) < 2 && !opts.launch;
    if (d.heavy || d.rooted || firm) o = { ...opts, launch: false, kb: Math.min(opts.kb || 100, 300) * 0.5, tier: Math.min(firm ? 1 : 3, opts.tier || 1) };
    // Once its aim has locked, only a heavy blow stops it; and it can't be held in place with light
    // ones for ever: after three it shrugs them off for a moment, and comes back at you.
    const t = this.t, kept = light && ((was === 'windup' && this.glint) || this.shrug > 0) && ['windup', 'chase', 'recover'].includes(was), token = this.hasToken;
    const r = super.takeHit(dmg, src, o);
    if (this.dead) return r;
    if (kept && this.state === 'stagger') {
      this.state = was; this.t = t; this.kx *= 0.4; this.ky *= 0.4;
      if (token && !this.hasToken) { this.hasToken = true; G.tokens++; }
      return r;
    }
    if (this.state === 'stagger' && this.team === 'foe') { this.jabs = this.jabT > 0 ? this.jabs + 1 : 1; this.jabT = 1.2; if (this.jabs >= (d.grit || 3)) { this.jabs = 0; this.shrug = 1.8; this.rage = true; } }
    if (['air', 'stagger', 'stumble'].includes(this.state) && this.state !== was) { this.fall = this.hitF > 0 ? -1 : 1; this.flairT = 0; this.stop(); }
    return r;
  }
  // An attack was interrupted.
  stop() { this.strikeDur = 0; this.boost = 1; if (this.kit.stop) this.kit.stop(this); }

  die(opts = {}) {
    if (this.dead) return;
    this.lungeAng = this.lungeAng === undefined ? this.ang : this.lungeAng;
    if (!this.rig.J) this.animate(STEP, this.x, this.y, null);   // it has only just appeared, and has no pose yet
    const o = this.def.heavy || this.def.rooted ? { ...opts, launch: false, tier: 1 } : opts;
    if (this.def.rooted || this.def.heavy) this.state = 'stagger';
    super.die(o);
    this.fall = this.hitF > 0 ? -1 : 1;
    if (this.death.kind === 'crumple') { this.death.landT = this.kit.fallT || 0.9; if (this.kit.hover) { this.death.kind = 'thrown'; this.death.landed = false; this.death.landT = 0; this.vz = 120; } }
    this.stop();
    if (this.kit.onDie) this.kit.onDie(this);
  }

  updateDeath(dt) {
    const D = this.death, was = D.t;
    super.updateDeath(dt);
    if (this.kit.deadStep) this.kit.deadStep(this, D, was, dt);
  }

  // ---- animation

  animate(dt, ox, oy, tg) {
    const R = this.rig, st = this.state, t = this.t, vx = (this.x - this.lx) / dt, vy = (this.y - this.ly) / dt;
    this.lx = this.x; this.ly = this.y;
    const jump = Math.hypot(vx, vy) > 2600;   // moved somewhere, not travelled there
    R.x = this.x; R.y = this.y; R.z = this.z + this.hopZ; R.vx = jump ? 0 : vx; R.vy = jump ? 0 : vy; R.ang = this.ang;
    const x = { now: R.time, tg, sp: Math.hypot(R.vx, R.vy), ease: (a, b) => smooth(clamp((t - a) / (b - a), 0, 1)), lock: this.glint ? 1 : 0, k: this.move && st === 'windup' ? clamp(t / this.windDur(), 0, 1) : this.move && st === 'strike' ? clamp(t / (this.strikeDur || this.move.dur), 0, 1) : 0 };
    let p = null;
    if (this.dead) p = (this.kit.dead && this.kit.dead(this, this.death, x)) || REACTS[this.kit.body].dead(this, this.death, x);
    else if (['stagger', 'stumble', 'air', 'down', 'getup'].includes(st)) p = REACTS[this.kit.body][st === 'stumble' ? 'stagger' : st](this, t, x, st === 'stumble');
    else p = this.kit.pose(this, st === 'chase' && this.flairT > 0 ? 'flair' : st, st === 'chase' && this.flairT > 0 ? this.flairDur - this.flairT : t, x);
    R.t = R.pose(p);
    R.update(dt);
  }

  // ---- drawing

  drawGround(ctx) {
    if (this.kit.ground) this.kit.ground(this, ctx);
    if (this.dead || this.team !== 'foe') return;
    if (this.state === 'windup' && this.move.shape) Shape.draw(ctx, this.move.shape(this), clamp(this.t / this.windDur(), 0, 1) * (this.move.share || 1));
    else if (this.state === 'strike' && this.move.mark) { const q = this.move.mark(this, clamp(this.t / (this.strikeDur || this.move.dur), 0, 1)); if (q) Shape.draw(ctx, q[0], q[1]); }
  }

  draw(ctx, alpha = 1) {
    const J = this.rig.lerpJ(alpha);
    if (!J || this.hidden) return;
    const kit = this.kit;
    let a = this.state === 'spawn' ? clamp(this.t / 0.3, 0, 1) : 1;
    if (this.dead && this.fade !== undefined) a = this.fade;
    a *= tempAlpha(this);
    pixMon(ctx, J, G.settings.style, kit, {
      rig: this.rig, m: this.m, shadow: this.team === 'ally', ...this.lit, alpha: a,
      tint: this.flash > 0 ? { color: '#ffffff', a: this.flash > 0.5 ? 1 : Math.min(kit.flash || 0.6, this.flash * 7) } : this.shade ? { color: '#05030c', a: this.shade * 0.92 } : this.mark ? { color: this.mark, a: 0.16 } : null,
      eyeBright: this.dead ? Math.max(0, 0.7 - this.death.t) : this.state === 'windup' ? 1 + clamp(this.t / this.windDur(), 0, 1) * 1.2 : this.buffed ? 1.5 : 1,
      cue: (this.dead ? 'dead' + (this.death.landed ? 1 : 0) : this.state + this.mv) + (this.state === 'windup' ? +this.glint : this.state === 'strike' ? Math.floor(this.t / (this.strikeDur || this.move.dur) * 6) : ''),
      fast: ['strike', 'stagger', 'stumble', 'air'].includes(this.state) || (this.dead && this.death.t < 0.8),
      jolt: G.hitstop > 0 && this.flash > 0 ? 1.5 : 0,
    });
    if (kit.over) kit.over(this, ctx, J);
  }
}

// ---------------------------------------------------------------- how each kind of body reacts

// How hard it is still reeling: 1 as the blow lands, then 0. hard: knocked back, not just stung
function reeling(m, t, hard) { return (hard ? 1.5 : 1) * (1 - smooth(clamp((t - (hard ? 0.14 : 0.08)) / Math.max(0.05, m.react - (hard ? 0.14 : 0.08)), 0, 1))); }
const shakeOff = (t, from, dur, f = 42) => (t > from && t < from + dur ? Math.sin((t - from) * f) * (1 - (t - from) / dur) : 0);

const REACTS = {
  brute: {
    // thrown the way the blow went: chest, head and arms together, then it catches itself
    stagger(m, t, x, hard) {
      const r = reeling(m, t, hard), F = m.hitF, S = m.hitS, s = m.rig.sp, h = s.pose, w = s.shW / 7;
      const sh = hard ? shakeOff(t, m.react * 0.6, m.react * 0.4) : 0;
      return {
        lean: h.lean + F * 0.62 * r, side: S * 0.4 * r + sh * 0.12, twist: S * 0.5 * r, head: h.head - F * 0.45 * r, turn: S * 0.4 * r + sh * 0.3, jaw: r, crouch: h.crouch + (hard ? 4 : 2.4) * r * w, fwd: F * 2 * r * w,
        hR: { f: h.hR.f - F * 4 * r, s: h.hR.s + 6 * r * w, u: h.hR.u + 10 * r * w }, hL: { f: h.hL.f - F * 3 * r, s: h.hL.s - 6 * r * w, u: h.hL.u + 8 * r * w }, wy: h.wy + r * 0.6, wp: h.wp + r * 0.6, k: t < 0.1 ? 3.4 : 1.4,
      };
    },
    air(m, t, x) {
      const s = m.rig.sp, L = s.thigh + s.shin, w = Math.sin(x.now * 19), v = Math.cos(x.now * 19), a = s.upper + s.fore;
      return { tip: m.fall * (0.75 + Math.sin(m.tumble) * 0.4), roll: Math.sin(m.tumble * 0.7) * 0.5, lean: -0.1 * m.fall, head: 0.4 * m.fall, jaw: 1, legs: [[3 + w * 4, s.hipW + 2, -L * 0.66], [3 - w * 4, -s.hipW - 2, -L * 0.66]], hR: { f: a * 0.4 + v * 3, s: s.shW + 5, u: a * 0.35 }, hL: { f: a * 0.4 - v * 3, s: -s.shW - 5, u: a * 0.35 }, wy: 0.8, wp: 1, k: 2.4 };
    },
    down(m, t, x) {
      const s = m.rig.sp, a = s.upper + s.fore, stir = t > m.downT - 0.2 ? 1 : 0, L = s.thigh + s.shin;
      return { lie: 1, tip: m.fall * 1.5, lean: 0.05, head: stir ? 0.3 : -0.1, jaw: 0.4 + Math.sin(x.now * 8) * 0.15, legs: [[1 + stir * 4, s.hipW + 2, -L * (0.9 - stir * 0.25)], [1, -s.hipW - 2, -L * 0.82]], hR: { f: 1, s: s.shW + a * 0.5, u: -a * 0.25 + stir * 3 }, hL: { f: 1, s: -s.shW - a * 0.45, u: a * 0.2 }, wy: 1.2, wp: 0, k: t < 0.25 ? 2.4 : 1.2 };
    },
    // rolls up onto a knee, leaning on its hands, then straightens and shakes itself
    getup(m, t, x) {
      const s = m.rig.sp, h = s.pose, g = clamp(t / 0.42, 0, 1), up = smooth(clamp((g - 0.35) / 0.6, 0, 1)), a = s.upper + s.fore, sh = shakeOff(g, 0.6, 0.4, 24);
      return { lie: (1 - up) * 0.35, tip: 0, lean: lerp(1.0, h.lean, up), crouch: lerp(s.hip * 0.5, h.crouch, up), head: lerp(-0.3, h.head, up), turn: sh * 0.3, side: sh * 0.1, hR: { f: lerp(a * 0.55, h.hR.f, up), s: h.hR.s, u: lerp(-a * 0.6, h.hR.u, up) }, hL: { f: lerp(a * 0.5, h.hL.f, up), s: h.hL.s, u: lerp(-a * 0.6, h.hL.u, up) }, k: 1.7 };
    },
    // rocked by the blow; its knees go; it hangs there a moment; then it goes over on its face
    dead(m, D, x) {
      const s = m.rig.sp, h = s.pose, a = s.upper + s.fore, t = D.t, L = s.thigh + s.shin, T = m.kit.fallT || 0.9;
      if (!D.landed) return this.air(m, t, x);
      if (D.kind !== 'crumple') return { ...this.down(m, 0.5, x), jaw: 0.5, head: -0.2, k: t - (D.landT || 0) < 0.2 ? 2.4 : 1 };
      if (t < 0.14) return { ...this.stagger(Object.assign(m, { react: 1 }), 0, x, true), k: 3.4 };
      if (t < T * 0.72) return { crouch: s.hip * 0.58, lean: 0.35, side: Math.sin(t * 9) * 0.06, head: -0.5, jaw: 0.7, gnd: [[-2, s.hipW + 2], [-5, -s.hipW - 2]], hR: { f: 3, s: s.shW + 1, u: -a * 0.85 }, hL: { f: 3, s: -s.shW - 1, u: -a * 0.85 }, wy: 0.4, wp: -0.9, k: 1.1 };
      return { lie: 1, tip: -1.5, lean: 0.05, head: 0.1, jaw: 0.4, legs: [[0, s.hipW + 1, -L * 0.85], [2, -s.hipW - 2, -L * 0.8]], hR: { f: 1, s: s.shW + 5, u: a * 0.5 }, hL: { f: 1, s: -s.shW - 7, u: -a * 0.2 }, wy: 0.5, wp: 0, k: 1.35 };
    },
  },

  arach: {
    stagger(m, t, x, hard) {
      const r = reeling(m, t, hard), F = m.hitF, S = m.hitS, w = m.rig.sp.r / 3.2;
      return { tip: -F * 0.34 * r, roll: S * 0.4 * r + (hard ? shakeOff(t, m.react * 0.6, m.react * 0.4) * 0.14 : 0), crouch: 2.4 * r * w, fwd: F * 2 * r * w, abd: 0.5 * r, abs: -S * 0.5 * r, jaw: r, palp: r, hold: F < 0 && r > 0.45 ? { 0: [7 * w, 7 * w, 6 * w], 4: [7 * w, -7 * w, 6 * w] } : null, a: r, k: t < 0.1 ? 3.4 : 1.5 };
    },
    air(m, t, x) { return { legs: 'flail', roll: m.tumble, tip: Math.sin(m.tumble * 0.8) * 0.4, abd: 0.3, jaw: 1, palp: 1, a: 1, k: 2.6 }; },
    down(m, t, x) { return { legs: t < m.downT - 0.15 ? 'flail' : 'curl', roll: Math.PI * m.rollSide * 0.94 + Math.sin(x.now * 15) * 0.12, crouch: m.rig.sp.h * 0.4, abd: 0.1, jaw: 0.6, k: 2 }; },
    getup(m, t, x) { const g = clamp(t / 0.42, 0, 1), o = smooth(Math.min(1, g * 1.7)); return { legs: g < 0.4 ? 'reach' : 'walk', roll: Math.PI * m.rollSide * 0.94 * (1 - o), lift: Math.sin(Math.PI * o) * 5, tip: shakeOff(g, 0.6, 0.4, 24) * 0.12, a: g, jaw: 0.5, k: 2.2 }; },
    // flips onto its back, kicking, and its legs fold in
    dead(m, D, x) {
      const t = D.t, s = m.rig.sp;
      if (!D.landed) return this.air(m, t, x);
      const q = D.kind === 'crumple' ? t : t - (D.landT || 0) + 0.4;
      if (q < 0.12) return { ...this.stagger(Object.assign(m, { react: 1 }), 0, x, true), k: 3.4 };
      return { legs: q < 0.5 ? 'flail' : 'curl', roll: Math.PI * m.rollSide * smooth(clamp((q - 0.12) / 0.3, 0, 1)), lift: Math.sin(Math.PI * clamp((q - 0.12) / 0.32, 0, 1)) * 5, crouch: s.h * 0.45, jaw: 0.7 - Math.min(0.5, q * 0.4), abd: 0, k: q < 0.9 ? 1.8 : 0.9 };
    },
  },

  drake: {
    stagger(m, t, x, hard) {
      const r = reeling(m, t, hard), F = m.hitF, S = m.hitS;
      return { tip: -F * 0.5 * r, roll: S * 0.6 * r, neck: 0.3 * r, head: -F * 0.6 * r, turn: S * 0.6 * r, jaw: r, wing: 0.7 * r + 0.2, amp: 0.5 + 0.4 * r, beat: 4 + 3 * r, sweep: -0.3 * r, tail: 0.4 * r, crouch: hard ? 3 * r : 0, legs: 'tuck', k: t < 0.1 ? 3.4 : 1.5 };
    },
    air(m, t, x) { return { tip: Math.sin(m.tumble) * 0.7, roll: m.tumble * 0.8, wing: 0.9, amp: 0.35, beat: 6, fold: 0.25, sweep: 0.5, jaw: 1, head: 0.4, tail: 0.6, legs: 'tuck', k: 2.4 }; },
    down(m, t, x) { const up = t > m.downT - 0.18; return { crouch: 9, tip: -0.12, roll: 0.25 * m.rollSide, neck: -0.75, reach: 0.5, head: up ? 0.3 : -0.1, jaw: 0.4 + Math.sin(x.now * 8) * 0.12, wing: -0.1, amp: 0.05, fold: 0.15, sweep: 0.4, beat: 1, legs: 'tuck', k: 1.8 }; },
    getup(m, t, x) { const g = clamp(t / 0.42, 0, 1); return { crouch: 7 * (1 - g), tip: 0.2 * Math.sin(Math.PI * g), wing: 0.3 + 0.5 * g, amp: 0.6, beat: 5, turn: shakeOff(g, 0.4, 0.5, 26) * 0.5, jaw: 0.4, legs: 'walk', k: 2 }; },
    dead(m, D, x) {
      if (!D.landed) return this.air(m, D.t, x);
      const q = D.t - (D.landT || 0), tw = q > 0.15 && q < 0.5;
      return { crouch: 10, roll: 0.5 * m.rollSide, tip: -0.14, neck: -0.9, reach: 0.9, turn: 0.5 * m.rollSide, head: tw ? 0.2 : -0.15, jaw: 0.5, wing: tw ? 0.25 : -0.12, amp: 0, beat: 1, fold: 0.1, sweep: 0.5, tail: -0.2, legs: 'tuck', k: q < 0.3 ? 2.4 : 1 };
    },
  },

  eel: {
    stagger(m, t, x, hard) {
      const r = reeling(m, t, hard), F = m.hitF, S = m.hitS, h = m.rig.sp.pose;
      return { rise: h.rise - 5 * r, fwd: h.fwd + F * 15 * r, sway: S * 14 * r, bend: h.bend - F * 5 * r, head: -F * 0.6 * r, turn: S * 0.6 * r + (hard ? shakeOff(t, m.react * 0.6, m.react * 0.4) * 0.4 : 0), jaw: r, fin: 1, a: r, k: t < 0.1 ? 2.4 : 1 };
    },
    air(m, t, x) { return this.stagger(m, 0, x, true); },
    down(m, t, x) { return { lie: 1, jaw: 0.6, fin: 0.1, k: 1 }; },
    getup(m, t, x) { return { jaw: 0.6, fin: 0.8 }; },
    // rears right up, screaming, whips once, and comes down along the floor
    dead(m, D, x) {
      const t = D.t;
      return t < 0.6 ? { rise: 58, fwd: -6, bend: 9, sway: Math.sin(t * 22) * 8, head: 0.7, turn: Math.sin(t * 24) * 0.4, jaw: 1, fin: 1, a: 1, k: 1.3 }
        : { lie: 1, rise: 46, fwd: 20, head: t < 1.05 ? 0.2 : -0.05, jaw: t > 1.25 && t < 1.5 ? 0.8 : 0.4, fin: t < 1.3 ? 0.4 : 0.05, k: t < 1.1 ? 0.55 : 0.35 };
    },
  },
};

// ---------------------------------------------------------------- what they throw

// Molten slag, lobbed at a spot. It leaves the floor burning.
class Slag {
  constructor(m, tx, ty, flight) {
    const J = m.rig.J, h = J.aR[2];
    Object.assign(this, { owner: m, team: m.team, x: h.x, y: h.y, z: h.u, sx: h.x, sy: h.y, sz: h.u, tx, ty, t: 0, dur: flight, dead: false, r: 62, dmg: m.dmg * m.boost, extra: (m.sig && m.sig.stagger) || 0 });
    this.light = m.team === 'ally' ? [130, 100, 255] : [255, 120, 40];
  }
  update(dt) {
    this.t += dt;
    const k = Math.min(1, this.t / this.dur), al = this.team === 'ally';
    this.x = lerp(this.sx, this.tx, k); this.y = lerp(this.sy, this.ty, k); this.z = lerp(this.sz, 0, k) + Math.sin(Math.PI * k) * 120;
    if (Math.random() < dt * 60) FX.bit(this.x, this.y, { z: this.z, vx: rand(-30, 30), vy: rand(-30, 30), vz: rand(-20, 60), cols: al ? ['#f4ecff', '#8a5cff', '#2a1478'] : ['#fff6b0', '#ff7a1c', '#7c1c08'] });
    if (k < 1) return;
    this.dead = true;
    const o = this.owner; o.hits.clear();
    let some = false;
    const sv = { x: o.x, y: o.y };
    for (const t of hostilesOf(this.team)) if (!t.dead && Shape.hits(Shape.circle(this.tx, this.ty, this.r), t)) {
      if (landBlow(al, t, this.dmg, { ...sv, x: this.tx, y: this.ty, r: 1 }, { ang: angTo(this, t), kb: 180, stagger: al ? 2 + this.extra : 0, tier: al ? 2 : 1 })) { some = true; this.extra = 0; }
    }
    if (al && some) G.player.shadowHit();
    FX.ring(this.x, this.y, 8, this.r * 1.2, al ? '#8a6cff' : '#ff7a2a', 0.4, 8);
    FX.bitBurst(this.x, this.y, 6, 26, { speed: 300, up: 360, life: 0.7, cols: al ? ['#f4ecff', '#8a5cff', '#2a1478'] : ['#fff6b0', '#ff7a1c', '#7c1c08'] });
    FX.burst(this.x, this.y, 12, al ? '#8a6cff' : '#ff7a2a', { speed: 260, up: 200 });
    Sfx.play('slag');
    if (!al) G.hazards.push({ x: this.x, y: this.y, r: this.r * 0.8, life: 3.2, tick: 0.5 });
    else for (let i = 0; i < 6; i++) FX.flame(this.x + rand(-40, 40), this.y + rand(-30, 30), { h: 26, w: 8, life: 0.8 });
  }
  drawMark(ctx) { if (this.team === 'foe') Shape.draw(ctx, Shape.circle(this.tx, this.ty, this.r), this.t / this.dur); }
  draw(ctx) {
    const al = this.team === 'ally', x = scrX(this.x, this.y), y = scrY(this.x, this.y, this.z), P = 1 / ART_S, cols = al ? ['#3a1ea0', '#8a5cff', '#f4ecff'] : ['#9c1c06', '#ff7a1c', '#fff6b0'];
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, 34, al ? '#8a5cff' : '#ff6a1a', 0.6); ctx.restore();
    [[3, cols[0]], [2, cols[1]], [1, cols[2]]].forEach(([r, c], i) => {
      ctx.fillStyle = c;
      for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r + 0.8 - j * j)); ctx.fillRect(Math.round((x / P) - w - i * 0.3) * P, (Math.round(y / P) + j - i) * P, (w * 2 + 1) * P, P); }
    });
  }
}

// Which class a type of enemy is.
const makeMob = (type, x, y, team, grade) => (WOLF[type] ? new Wolf(type, x, y, team, grade) : KITS[type] && KITS[type].cls ? new KITS[type].cls(type, x, y, team, grade) : new Monster(type, x, y, team, grade));

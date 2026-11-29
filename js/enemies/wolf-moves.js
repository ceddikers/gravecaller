'use strict';
// Everything a wolf can do besides its pounce (which is in enemies/wolf.js). Their shadows can do all
// of it too. A move has:
//   of       which wolves have it
//   range    how far away its prey may be (edge to edge) when it picks this; none: it never picks it on
//            its own (something else starts it)
//   weight   how often it is picked
//   wind, lock, dur, rec    how long it winds up, when its aim stops following (seconds), how long it
//            lasts, and how long it needs afterwards
//   shape(w) what it hits, and the warning on the floor (none for a move that hits nothing)
//   go(w)    as it starts; run(w, k, dt) while it lasts (k: 0 to 1); end(w) as it ends
//   aim(w, dt)   during the wind-up
//   pose(w, st, k, now)     st: windup (k: how far through), act, or recover
// Every move starts with a body shape and a sound of its own.

const clawSwipe = (w, ang, way) => {
  const al = w.team === 'ally', s = w.def.s, cols = al ? ['#12083a', '#5a34d8', '#a88cff', '#f4ecff'] : ['#2a0608', '#a8341a', '#ff9a5a', '#fff0d0'];
  for (let i = 0; i < 3; i++) FX.slash({ x: w.x, y: w.y, ang, z: 10 + s * 7 - i * 3, r: w.r + 28 + s * 14 + i * 8 * s, a0: way * 0.95, a1: -way * 0.95, tilt: way * 0.5, w: 6 + s * 2, sweep: 0.06, life: 0.13, cols });
};

const WOLF_MOVES = {
  // ---- Fangling

  // Coils as if to pounce, springs to one side instead, and pounces from there.
  feint: {
    of: ['fangling'], range: [60, 260], weight: 2, wind: 0.26, lock: 0.1, dur: 0.27, rec: 0,
    go(w) {
      w.side = w.wayRound(w.lastTg || G.player);
      Sfx.play('pounce', w.def.s * 0.8);
      FX.dust(w.x, w.y, 5, w.lungeAng - w.side * Math.PI / 2, { speed: 170, size: 6 });
    },
    run(w, k, dt) {
      const a = w.lungeAng + w.side * 1.25;
      w.x += Math.cos(a) * 470 * dt; w.y += Math.sin(a) * 470 * dt;
      w.z = Math.sin(Math.PI * k) * 13 * w.def.s;
      if (w.lastTg) w.face = angTo(w, w.lastTg);
    },
    end(w) { w.z = 0; w.rig.squash(0.9); FX.dust(w.x, w.y, 3, null, { speed: 90, size: 5 }); if (w.lastTg) { w.startWindup(w.lastTg, 'lunge'); w.t = w.windDur() * 0.22; } },
    pose: (w, st, k) => (st === 'windup' ? qpose({ crouch: 6 * k, pitch: -0.2 * k, headPitch: -0.3, neck: -0.8 * k, arch: 3 * k, ears: 1, bristle: k, jaw: 0.35, tail: 0.3, k: 2.4 })
      : qpose({ legs: k < 0.3 ? 'spring' : k < 0.75 ? 'lunge' : 'reach', crouch: -1, pitch: 0.12 - k * 0.3, roll: -w.side * 0.34 * Math.sin(Math.PI * k), arch: -1.5, headPitch: -0.1, jaw: 0.5, ears: 1, bristle: 0.5, tail: 0.3 + w.side * 0.1, k: 3.4 })),
  },

  // Runs low along the floor and bites on the way past.
  skim: {
    of: ['fangling', 'ashfang'], range: [90, 420], weight: 2, wind: 0.52, lock: 0.34, dur: 0.46, rec: 0.36, speed: 760,
    shape: w => Shape.lane(w.x, w.y, w.lungeAng, 760 * 0.46 + w.r, w.r * 1.5 + 14),
    go(w) { Sfx.play('skim', w.def.s); FX.dust(w.x, w.y, 7, w.lungeAng + Math.PI, { speed: 230, size: 6 }); },
    run(w, k, dt) {
      w.x += Math.cos(w.lungeAng) * 760 * dt; w.y += Math.sin(w.lungeAng) * 760 * dt;
      if (Math.random() < dt * 40) FX.dust(w.x, w.y, 1, w.lungeAng + Math.PI, { speed: 120, size: 6 });
      const at = w.ahead(w.r * 0.5);
      if (w.strike(Shape.circle(at.x, at.y, w.r * 0.75 + 7), 1, { ang: w.lungeAng, kb: 120 })) { w.snap(at.x, at.y); }
    },
    end(w) { w.kx = Math.cos(w.lungeAng) * 300; w.ky = Math.sin(w.lungeAng) * 300; },
    pose: (w, st, k, now) => (st === 'windup' ? qpose({ crouch: 7.5 * smooth(k), pitch: 0.05, headPitch: -0.5, neck: 0.5 - k, arch: -1.5 * k, ears: 1, bristle: 0.4, jaw: 0.15, tail: 0.55 + Math.sin(now * 26) * 0.12, k: 2 })
      : st === 'act' ? qpose({ crouch: 5, pitch: -0.05, headPitch: w.snapped ? -0.5 : 0.05, headYaw: w.snapped ? Math.sin(now * 50) * 0.35 : 0.2, neck: 1.3, arch: -1, ears: 1, bristle: 0.2, jaw: w.snapped ? 0.05 : 1, tail: 0.85, k: 3 })
        : qpose({ crouch: 5 * (1 - k), pitch: 0.16 * (1 - k), neck: -0.4, headPitch: 0.1, jaw: 0.4, ears: 0.5, tail: 0.6, k: 2.2 })),
  },

  // Up off its front feet, and down with one set of claws and then the other. Follows a pounce that
  // has left it next to its prey.
  rake: {
    of: ['fangling', 'howler', 'ashfang'], range: [0, 90], weight: 3, follow: 0.45, wind: 0.46, lock: 0.32, dur: 0.5, rec: 0.42,
    reach: w => w.r + 34 + w.def.s * 22,
    shape: w => Shape.cone(w.x, w.y, w.lungeAng, 1.9, w.def.s * 22 + w.r + 34),
    go(w) { w.n = 0; },
    run(w, k) {
      if (w.n >= 2 || k < [0.06, 0.5][w.n]) return;
      w.n++; w.hits.clear();
      const way = w.n === 1 ? 1 : -1;
      clawSwipe(w, w.lungeAng, way); Sfx.play('claws', w.def.s);
      w.x += Math.cos(w.lungeAng) * 6; w.y += Math.sin(w.lungeAng) * 6;
      w.strike(this.shape(w), 0.6, { ang: w.lungeAng, kb: 110, stagger: 1 });
    },
    pose(w, st, k, now) {
      if (st === 'windup') { const u = smooth(clamp(k * 1.3, 0, 1)); return qpose({ legs: 'rear', crouch: 1, pitch: 0.62 * u, headPitch: -0.75 * u, neck: -0.6 * u, arch: 1.5 * u, ears: 1, bristle: u, jaw: 0.6, headYaw: Math.sin(now * 14) * 0.08, tail: -0.3, k: 2 }); }
      if (st === 'act') { const first = k < 0.45, q = first ? k / 0.45 : (k - 0.45) / 0.55, d = smooth(clamp(q * 2.2, 0, 1)), way = first ? 1 : -1; return qpose({ legs: 'rear', crouch: 1 + d * 2, pitch: 0.62 - d * 0.42, roll: way * 0.34 * d, headPitch: -0.5, headYaw: -way * 0.3 * d, neck: 0.4 + d * 0.4, arch: 1, ears: 1, bristle: 0.8, jaw: 0.9, tail: 0.2, k: 4 }); }
      return qpose({ crouch: 5 * (1 - k), pitch: -0.2 * (1 - k), arch: 2 * (1 - k), neck: -0.3, headPitch: -0.2, jaw: 0.35, ears: 0.6, k: 2 });
    },
  },

  // ---- Ridgeback

  // Heaves itself up onto its hind legs, hangs there, and comes down with all its weight.
  stomp: {
    of: ['ridgeback'], range: [0, 130], weight: 3, wind: 0.85, lock: 0.5, dur: 0.16, rec: 0.75, firm: true,
    shape: w => { const p = w.ahead(46); return Shape.circle(p.x, p.y, 118); },
    run(w, k) {
      if (w.n || k < 0.5) return;
      w.n = 1;
      const s = this.shape(w), al = w.team === 'ally';
      w.rig.squash(0.78);
      FX.ring(s.x, s.y, 24, 126, al ? '#8a6cff' : '#ff6a3a', 0.4, 10); FX.crack(s.x, s.y, 84);
      FX.dust(s.x, s.y, 16, null, { speed: 270, size: 11, life: 0.7, up: 110 });
      Sfx.play('slam'); Cam.shake(9, 0.3);
      w.strike(s, 1.2, { kb: 340, stagger: 4, tier: 3 });
    },
    go(w) { w.n = 0; },
    pose(w, st, k, now) {
      if (st === 'windup') { const u = smooth(clamp(k / 0.6, 0, 1)), hold = k > 0.6 ? Math.sin(now * 40) * 0.02 : 0; return qpose({ legs: 'rear', crouch: 2, pitch: 0.86 * u + hold, headPitch: -0.5 * u, neck: -0.4, arch: -2 * u, ears: 1, bristle: u, jaw: 0.3 + 0.6 * u, tail: -0.5, k: 1.5 }); }
      if (st === 'act') return k < 0.5 ? qpose({ legs: 'reach', crouch: 2, pitch: -0.2, headPitch: -0.4, neck: 0.6, arch: 2, ears: 1, jaw: 1, bristle: 1, k: 5 }) : qpose({ crouch: 10, pitch: -0.34, headPitch: -0.5, neck: 0.3, arch: 4, ears: 1, jaw: 0.8, bristle: 1, tail: 0.6, k: 4 });
      return qpose({ crouch: 9 * (1 - smooth(k)), pitch: -0.3 * (1 - smooth(k)), arch: 3.5 * (1 - k), headPitch: -0.4 * (1 - k), headYaw: k > 0.5 ? Math.sin(k * 40) * 0.3 * (1 - k) : 0, jaw: 0.4, ears: 0.6, k: 1.7 });
    },
  },

  // Paws the floor and charges. It can't stop: if a wall is in the way it hits that instead, and is
  // left reeling.
  rush: {
    of: ['ridgeback'], range: [190, 620], weight: 2, wind: 0.95, lock: 0.72, dur: 0.8, rec: 0.6, firm: true, speed: 740,
    shape: w => Shape.lane(w.x, w.y, w.lungeAng, 740 * 0.8, w.r * 2 + 18),
    aim(w, dt) {
      const q = clamp(w.t / w.windDur(), 0, 1) * 3 % 1;
      w.rig.paw = { i: 0, back: 2 + Math.sin(q * Math.PI) * 9, lift: q < 0.5 ? 2 : 0 };
      if (q > 0.5 && !w.pawed) { w.pawed = true; Sfx.play('scrape'); FX.dust(w.x, w.y, 4, w.lungeAng + Math.PI, { speed: 150, size: 7 }); } else if (q < 0.5) w.pawed = false;
    },
    go(w) { w.rig.paw = null; Sfx.play('chargeRoar'); FX.dust(w.x, w.y, 10, w.lungeAng + Math.PI, { speed: 240, size: 9 }); },
    run(w, k, dt) {
      const v = this.speed * smooth(Math.min(1, k * 5 + 0.2)) * dt, x = w.x + Math.cos(w.lungeAng) * v, y = w.y + Math.sin(w.lungeAng) * v;
      w.x = x; w.y = y;
      if (Math.random() < dt * 50) FX.dust(w.x, w.y, 1, w.lungeAng + Math.PI, { speed: 130, size: 8 });
      const at = w.ahead(w.r * 0.6);
      if (w.strike(Shape.circle(at.x, at.y, w.r + 9), 1.4, { ang: w.lungeAng, kb: 560, stagger: 4, tier: 3 })) { Cam.shake(6, 0.2); Sfx.play('thud', w.def.s); }
      keepInRoom(w);
      if (Math.hypot(w.x - x, w.y - y) > 2.5) {
        w.releaseToken(); w.rig.squash(0.8);
        w.state = 'stumble'; w.t = 0; w.react = 1.5; w.hitF = 1; w.hitS = 0.5;
        w.kx = -Math.cos(w.lungeAng) * 190; w.ky = -Math.sin(w.lungeAng) * 190;
        Sfx.play('slam'); w.cry('yelp'); Cam.shake(8, 0.25);
        FX.dust(w.x, w.y, 14, w.lungeAng + Math.PI, { speed: 260, size: 11, up: 120 });
      }
    },
    end(w) { w.kx = Math.cos(w.lungeAng) * 340; w.ky = Math.sin(w.lungeAng) * 340; },
    pose: (w, st, k, now) => (st === 'windup' ? qpose({ crouch: 3 + 3 * k, pitch: -0.3 * smooth(Math.min(1, k * 2)), headPitch: -0.75, neck: -0.5, arch: 2.5 * k, ears: 1, bristle: 1, jaw: 0.35 + Math.sin(now * 38) * 0.07, tail: 0.7, k: 1.6 })
      : st === 'act' ? qpose({ crouch: 3, pitch: -0.12, headPitch: -0.65, neck: 1.2, arch: 1, ears: 1, bristle: 1, jaw: 0.3, tail: 0.8, k: 3 })
        : qpose({ crouch: 6 * (1 - k), pitch: 0.24 * (1 - k), headPitch: 0.1, neck: -0.8 * (1 - k), arch: -1, jaw: 0.6, ears: 0.6, tail: 0.4, k: 2 })),
  },

  // Looks back over its shoulder, drops its chest, and kicks out behind with both hind legs.
  kick: {
    of: ['ridgeback'], wind: 0.55, lock: 0, dur: 0.22, rec: 0.5, behind: true,
    shape: w => Shape.cone(w.x, w.y, w.ang + Math.PI, 1.7, 150),
    go(w) { w.n = 0; Sfx.play('pounce', w.def.s); },
    run(w, k) {
      if (w.n || k < 0.3) return;
      w.n = 1;
      const s = this.shape(w), p = w.ahead(95, s.ang);
      FX.dust(p.x, p.y, 10, s.ang, { speed: 280, size: 9, up: 90 });
      for (const q of [-18, 18]) FX.cut(p.x - Math.sin(s.ang) * q, p.y + Math.cos(s.ang) * q, 34, Math.atan2(Math.sin(s.ang) * TILT, Math.cos(s.ang)), 80, 5, w.team === 'ally' ? { c: '#8a6cff' } : { c: '#ffd0a0', dark: '#3a0a06' });
      Sfx.play('thud', w.def.s);
      w.strike(s, 1.2, { ang: s.ang, kb: 520, stagger: 4, tier: 3 });
    },
    pose(w, st, k, now) {
      const side = w.side || 1;
      if (st === 'windup') { const u = smooth(Math.min(1, k * 1.6)); return qpose({ crouch: 4 * u, pitch: -0.3 * u, headYaw: side * 0.9 * u, headPitch: 0.1, neck: -0.6, roll: side * 0.08 * u, arch: 2.5 * u, ears: 1, bristle: u, jaw: 0.7, tail: 0.9, k: 2.2 }); }
      if (st === 'act') return qpose({ legs: 'buck', crouch: -2, pitch: -0.56, headYaw: side * 0.5, headPitch: -0.5, arch: -3, ears: 1, bristle: 1, jaw: 1, tail: 1, k: 5 });
      return qpose({ crouch: 5 * (1 - k), pitch: -0.2 * (1 - k), headYaw: side * 0.4 * (1 - k), arch: 2 * (1 - k), jaw: 0.4, ears: 0.6, tail: 0.5, k: 2 });
    },
  },

  // ---- Howler

  // Plants its feet, sweeps its head down low, and screams: anything close in front is thrown back.
  shriek: {
    of: ['howler'], range: [0, 250], weight: 3, wind: 0.8, lock: 0.55, dur: 0.55, rec: 0.6, firm: true, span: 1.15, far: 320,
    shape(w) { return Shape.cone(w.x, w.y, w.lungeAng, this.span, this.far); },
    go(w) { w.n = 0; Sfx.play('shriek'); Cam.shake(5, 0.4); },
    run(w, k) {
      const al = w.team === 'ally';
      while (w.n < 4 && k >= w.n * 0.2) {
        FX.slash({ x: w.x, y: w.y, ang: w.lungeAng, z: 24, r: 80 + w.n * 76, a0: -this.span / 2, a1: this.span / 2, tilt: 0.04, w: 13, sweep: 0.05, life: 0.2, cols: al ? ['#12083a', '#5a34d8', '#a88cff', '#f4ecff'] : ['#2a0410', '#8e1c38', '#ff6a5a', '#ffe0c0'] });
        w.n++;
      }
      w.strike(this.shape(w), 0.9, { kb: 520, stagger: 3, tier: 2 });
    },
    pose(w, st, k, now) {
      if (st === 'windup') { const u = smooth(Math.min(1, k * 1.4)); return qpose({ crouch: 5 * u, pitch: 0.22 * u, headPitch: 0.9 * u - 0.2, neck: -1.6 * u, arch: 4 * u, bristle: u, ears: u, jaw: 0.08, tail: -0.3, k: 1.8 }); }
      if (st === 'act') return qpose({ crouch: 6, pitch: -0.3, headPitch: -0.2 + Math.sin(now * 60) * 0.05, headYaw: Math.sin(now * 44) * 0.06, neck: 1.8, arch: -2.5, bristle: 1.3, ears: 1, jaw: 1, tail: 0.6, k: 4 });
      return qpose({ crouch: 4 * (1 - k), pitch: -0.1 * (1 - k), neck: 0.3 * (1 - k), headPitch: -0.3 * (1 - k), jaw: 0.5, ears: 0.4, k: 1.8 });
    },
  },
};

// What a wolf does next: weighted by how often it uses each, rarely the same twice running.
Wolf.prototype.pickMove = function (tg) {
  const d = dist(this, tg) - tg.r, list = [['lunge', 3]];
  for (const n in WOLF_MOVES) { const M = WOLF_MOVES[n]; if (M.range && M.of.includes(this.type) && d >= M.range[0] && d <= M.range[1]) list.push([n, M.weight]); }
  for (const q of list) if (q[0] === this.lastMv) q[1] *= 0.3;
  let n = rand(list.reduce((s, q) => s + q[1], 0)), i = 0;
  while (i < list.length - 1 && (n -= list[i][1]) > 0) i++;
  return list[i][0];
};
// Straight after another attack: something it only does when its prey has ended up close by.
Wolf.prototype.followUp = function (tg) {
  if (!tg || this.sig || this.followed) return false;
  const d = dist(this, tg) - tg.r - this.r, off = Math.abs(angDiff(this.ang, angTo(this, tg)));
  let n = '';
  if (this.type === 'ridgeback' && off > 2 && d < 90) n = 'kick';
  else if (WOLF_MOVES.rake.of.includes(this.type) && d < 70 && Math.random() < WOLF_MOVES.rake.follow) n = 'rake';
  this.followed = true;
  if (!n) return false;
  this.side = this.wayRound(tg) * (n === 'kick' ? 1 : -1);
  this.startWindup(tg, n);
  return true;
};

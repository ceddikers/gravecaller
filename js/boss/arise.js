'use strict';
// Arise: raising a boss once it is dead. The first time is a chance, shown before he tries; after that a
// cleaner kill always raises the shadow's grade. Numbers: docs/plan/05-progression-gear-jobs.md.
//
// What happens is decided and saved as the boss dies, so closing the game can't change it. The scene
// only shows it. A win and a loss look the same until the last moment.

// dom: for each point of Dominance. feat: for each of the boss's feats. grudge: for each time it has
// refused. (Each boss's own chance is its will, in BOSSES.) hold: added for each surge he holds through in the
// scene. calm: won by at least this much, it comes willingly and doesn't fight him.
const ARISE = { dom: 0.3, feat: 3, grudge: 15, hold: 4, calm: 15, pair: 15 };

// The shadow a dead boss gives: its own, or (Hale and Hollow) the one of them left standing. from: the boss a shadow
// came from; pair: a shadow whose owner finds this one easier to raise (ARISE.pair)
const ariseKind = (b = G.boss) => (b && b.ariseType) || (b ? b.type : gateNow().boss);
const shadeFrom = type => (SHADOW_DEFS[type] && SHADOW_DEFS[type].from) || type;
const shadeName = type => (SHADOW_DEFS[type] && SHADOW_DEFS[type].from ? SHADOW_DEFS[type].name : BOSSES[shadeFrom(type)].name);

// The chance, and what it is made of.
function ariseOdds(s, type, dom) {
  const D = SHADOW_DEFS[type], from = shadeFrom(type);
  const parts = [
    ['WILL', BOSSES[from].will],
    ['DOMINANCE', Math.round(dom * ARISE.dom)],
    ['CHALLENGES', featsOf(from).filter(f => s.feats[f.id]).length * ARISE.feat],
    ...(D && D.pair && s.shadows.some(x => x.type === D.pair) ? [['BROTHER', ARISE.pair]] : []),
    ['GRUDGE', (s.grudge[type] || 0) * ARISE.grudge],
    ...(wears('candle') ? [['CANDLE', GEAR.candle.arise]] : []),
    ...(lightsAll() ? [['GRAVE LIGHTS', LIGHTS.arise]] : []),   // all three of this run's lit (world/run.js)
    ...(FGRADE.arise[fightGrade(dom)] ? [[`GRADE ${FGRADE.names[fightGrade(dom)]}`, FGRADE.arise[fightGrade(dom)]]] : []),   // S or better (boss/grade.js)
  ];
  return { parts, total: Math.min(100, parts.reduce((a, p) => a + p[1], 0)) };
}

// Call it once, as the boss dies and after its feats are given. odds is null if there is no chance in
// it: he already has this shadow. gift: what rises instead, the first time he ever tries and fails.
function settleArise(s, type, dom) {
  const owned = s.shadows.find(x => x.type === type), first = !s.ariseUnlocked;
  s.ariseUnlocked = true;
  // (Gravecall now comes with the Bell Warden: Hub.enter puts it on a key when it opens, plan 21)
  if (owned) {
    // a boss he already has: half a level every kill, and a grade if this kill was cleaner
    const improved = dom.grade > owned.grade, was = owned.level;
    feedXp(s, owned, SOUL_XP.boss * shadowXpNeed(owned.level));
    if (improved) s.owed.push({ type, grade: dom.grade });
    return { odds: null, won: improved, gift: null, fed: { share: SOUL_XP.boss, up: owned.level - was } };
  }
  // (the dice are thrown and saved now. The surges he holds in the scene can only add to his side of it.)
  const grudge = s.grudge[type] || 0, odds = ariseOdds(s, type, dom.total), roll = Math.random() * 100, won = roll < odds.total, gift = !won && first ? 'fangling' : null;
  if (won) s.owed.push({ type, grade: dom.grade });
  else {
    s.grudge[type] = grudge + 1;
    if (gift) s.owed.push({ type: gift, grade: 0 });
  }
  return { odds, won, gift, roll, need: odds.total, grudge };
}

// Saved as a refusal, it rose after all because of the surges he held: undo the refusal and give him the shadow.
function flipArise(s, res, type) {
  if ((s.grudge[type] || 0) > 1) s.grudge[type]--; else delete s.grudge[type];
  if (res.gift) { s.owed = s.owed.filter(o => o.type !== res.gift); res.gift = null; }
  s.owed.push({ type, grade: res.dom.grade });
  res.won = true;
  writeSave();
}

// Gives him a shadow he is owed. A boss's leads, and as many of the others as still fit stay with it.
function claimShadow(s, o) {
  const boss = !!SHADOW_DEFS[o.type].boss;
  s.owed = s.owed.filter(q => q.type !== o.type);
  let sh = s.shadows.find(x => x.type === o.type);
  if (sh && boss) sh.grade = Math.max(sh.grade, o.grade);
  else if (sh) { feedXp(s, sh, soulShare(o.type) * shadowXpNeed(sh.level)); return sh; }   // (a small one he has: it feeds it)
  else { sh = { type: o.type, grade: o.grade, deployed: false, level: 1, xp: 0 }; s.shadows.push(sh); }
  if (boss) delete s.grudge[o.type];
  if (!sh.deployed) {
    if (boss) { sh.deployed = true; fixSquad(s, sh); } else deployShadow(s, sh);
  }
  return sh;
}

// The game was closed before he raised them: they are waiting for him.
function fixArise(s) {
  if (!s.grudge || typeof s.grudge !== 'object' || Array.isArray(s.grudge)) s.grudge = {};
  // (grudges are kept by boss, or by the shadow kind a boss's Arise is for: vorn, the twins, the Ronin General)
  for (const id in s.grudge) if (!(BOSSES[id] || SHADOW_DEFS[id]) || !(s.grudge[id] > 0)) delete s.grudge[id];
  s.owed = (Array.isArray(s.owed) ? s.owed : []).filter(o => o && SHADOW_DEFS[o.type] && GRADES[o.grade]);
  for (const o of [...s.owed]) {
    claimShadow(s, o);
    G.toast = { text: `${SHADOW_DEFS[o.type].name.toUpperCase()}'S SHADOW WAS WAITING FOR YOU`, t: 6 };
  }
}

// ---------------------------------------------------------------- the scene

// Each boss has its own scene (user, 2026-12-03: "a unique Arise for each boss... sometimes they try to resist").
// What happens was rolled and saved as it died; the scene shows how close it was:
//  willing: it was already his (sure), or never in doubt (calm). It comes to him.
//  fight: it was close. It resists SURGE.n times, each time its own way. F pressed as a surge lands holds the line
//   (+ARISE.hold to the chance); too soon, or not at all, and it slips. Settled at the turn. Quit before then and it
//   stands as saved, with no holds.
// The boss plays its side in ariseStep(k, dt, c) and drawArise(ctx, k, c) on the clock k (black flame climbs the
// body, the shadow comes out of it from 2.2 and is free at 2.85). Optional, for a boss with its own scene:
//  ariseOwn: true (the scene leaves its shadow where it puts it), ariseKeeps (a refusal keeps it out: it escapes its
//  own way), ariseTimes { howl, end, ash }, ariseGrip(c) (where the line holds it), ariseY() (its depth),
//  ariseAshAt(c), ariseOpen(c) (it remembers him), ariseSurge(c, i, what) ('tell', 'land', 'held', 'slip'),
//  ariseBreak(c) (true: it tears free its own way), ariseWon(c) (true: it rises its own way).
const SURGE = { fire: 1.4, n: 3, tell: 0.62, after: 0.5, early: 0.26, late: 0.14, strain: 0.6, from: 2.2, top: 2.85, gone: 0.16, start: 0.3, held: 0.24, slip: 0.1 };
SURGE.turn = SURGE.fire + SURGE.n * (SURGE.tell + SURGE.after) + SURGE.strain;   // the moment it is settled
// after the turn, for a refusal
const FIGHT = { end: 4.1, gift: 2.5, giftEnd: 5.6 };
const ARISE_TIMES = { howl: 3.7, end: 5.2, ash: 0.9 };
const ariseTimes = () => ({ ...ARISE_TIMES, ...(G.boss.ariseTimes || {}) });

// When surge i lands; and the surge going on at t: { i, q (0 to 1 through its warning), hit (seconds since it landed, or -1) }
const surgeLands = i => SURGE.fire + i * (SURGE.tell + SURGE.after) + SURGE.tell;
function surgeAt(t) {
  const u = t - SURGE.fire, len = SURGE.tell + SURGE.after;
  if (u < 0 || u >= SURGE.n * len) return null;
  const i = Math.floor(u / len), v = u - i * len;
  return { i, q: clamp(v / SURGE.tell, 0, 1), hit: v >= SURGE.tell ? v - SURGE.tell : -1 };
}
const ariseLevel = v => SURGE.from + (SURGE.top - SURGE.from) * v;
// The black flame has done its work (in a fight its clock stays low, so the boss's own flame would never stop).
const ariseBurnt = c => !!c && !c.willing && c.t > SURGE.fire + 0.2;

// Where the boss's clock is, and how hard he is pulling (0 to 1).
function ariseClock(c) {
  const t = c.t;
  if (c.willing) return { k: t, pull: smooth(clamp(t / 0.8, 0, 1)) * (t < 3.6 ? 0.6 : 0) };
  if (t < SURGE.fire) return { k: t / SURGE.fire * ariseLevel(c.lv), pull: smooth(clamp((t - 0.7) / 0.6, 0, 1)) * 0.3 };
  const f = t - SURGE.turn;
  if (f < 0) {
    const sg = surgeAt(t);
    if (!sg) return { k: ariseLevel(c.lv), pull: 0.75 + 0.25 * clamp((t - SURGE.turn + SURGE.strain) / 0.25, 0, 1) };
    return { k: ariseLevel(c.lv), pull: sg.hit < 0 ? 0.4 + 0.5 * sg.q : 1 - 0.45 * clamp(sg.hit / SURGE.after, 0, 1) };
  }
  if (c.kind === 'won') return { k: SURGE.top + f, pull: f < 0.6 ? 1 - f / 0.6 : 0 };
  if (G.boss.ariseKeeps) return { k: ariseLevel(c.lv), pull: 0 };
  return { k: f < SURGE.gone ? lerp(ariseLevel(c.lv), 0, f / SURGE.gone) : 0, pull: 0 };
}

// Room to frame them in between the word and the box under them (screen px), and how tall a boss stands
// once it has risen (ground units).
const SHOT = { top: 192, bottom: 512, tall: 215, foot: 30 };

function startCine() {
  const res = G.results, p = G.player, b = G.boss;
  // (a boss can come willingly for its own reasons: ariseWilling)
  const mode = !res.odds ? 'sure' : res.need - res.roll >= ARISE.calm || (res.won && b.ariseWilling && b.ariseWilling()) ? 'calm' : 'fight';
  G.sub = 'cine';
  G.cine = { t: 0, did: {}, acc: 0, mode, willing: mode !== 'fight', kind: mode === 'fight' ? 'fight' : mode === 'sure' ? 'sure' : 'won', tones: bossInfo().tones,
    holds: 0, surges: [...Array(SURGE.n)].map(() => ({})), lv: SURGE.start, aim: SURGE.start, fray: 0, snap: 0, sever: -1, fWas: true, grudge: res.grudge || 0 };
  p.kx = p.ky = 0; p.gest = null;
  // where he stands to do it: to one side of the body, where it can't hide him and both fit in the shot
  const dx = p.x - b.x, side = Math.abs(dx) > 1 ? Math.sign(dx) : b.x > PIT.cx ? -1 : 1, lean = clamp(Math.atan2(p.y - b.y, Math.abs(dx)), -0.45, 0.4), d = clamp(dist(p, b), 150, 230);
  const spot = side => { const q = { x: b.x + Math.cos(lean) * d * side, y: b.y + Math.sin(lean) * d, r: p.r }; keepInRoom(q); return q; };
  const s = G.cine.spot = [spot(side), spot(-side)].sort((u, v) => (dist(u, b) < 120) - (dist(v, b) < 120))[0];   // (the other side, if a wall is in the way)
  // too far off to get there in time: cut to him already on his way
  if (dist(p, s) > 320) {
    const q = { x: s.x + Math.sign(s.x - b.x) * 160, y: s.y, r: p.r }; keepInRoom(q);
    p.place(q.x, q.y, angTo(q, b));
    Cam.snap(scrX(lerp(b.x, s.x, 0.3), 0), scrY(0, lerp(b.y, s.y, 0.3), 70), BASE_ZOOM * 1.25);
    G.fade = 1;
  }
  Sfx.play(res.odds ? 'ariseCall' : 'arise');
  if (G.cine.grudge && b.ariseOpen) b.ariseOpen(G.cine);
}

// The hunter, who goes to his spot, then holds out his hand over the body. The world stays still.
function stepCaller(c, dt, pull) {
  const p = G.player, b = G.boss, f = c.t - SURGE.turn, far = c.t < 1.3 && !c.there && dist(p, c.spot) > 10, a = angTo(p, c.spot);
  if (!far) c.there = true;
  for (const e of [p, ...(c.wolf ? [c.wolf] : [])]) { e.px = e.x; e.py = e.y; e.pz = e.z || 0; }
  if (c.kind === 'lost' && f > 0) {
    if (f > 0.4 && f < 1.9) p.gest = { id: 'kneel', t: 1 };
    else if (p.gest && p.gest.t > 0.18) p.gest.t = 0.18;
  } else if (!c.willing && f > -0.1 && f < 1.5 || c.willing && c.t > 3.6) p.gest = { id: 'raise', t: 1 };
  else if (!far && pull > 0.02) p.gest = { id: pull > 0.6 ? 'haul' : 'call', t: 1 };
  G.lockInput = false;
  p.readInput({ mx: far ? Math.cos(a) : 0, my: far ? Math.sin(a) : 0, aim: { x: b.x, y: b.y }, held: [] });
  p.update(dt);
  G.lockInput = true;
  if (c.wolf) c.wolf.update(dt);
}

// The surges: F pressed in the moment each lands holds it. Pressed while it is still gathering itself, it slips.
function stepSurges(c) {
  const b = G.boss, p = G.player, down = Bind.down('command'), press = down && !c.fWas, once = k => !c.did[k] && (c.did[k] = true);
  c.fWas = down;
  for (let i = 0; i < SURGE.n; i++) {
    const S = c.surges[i], at = surgeLands(i);
    if (c.t > at - SURGE.tell && once('tell' + i)) { if (b.ariseSurge) b.ariseSurge(c, i, 'tell'); c.aim = Math.max(0.1, c.aim - 0.1); }
    if (S.done) continue;
    if (press && !S.ok && !S.early) {
      if (c.t >= at - SURGE.early && c.t <= at + SURGE.late) S.ok = true;
      else if (c.t >= at - SURGE.tell && c.t < at - SURGE.early) S.early = true;
    }
    if (c.t >= at && once('land' + i)) {
      if (b.ariseSurge) b.ariseSurge(c, i, 'land');
      Cam.shake(7 + i * 3, 0.3);
    }
    if (S.ok && c.t >= at) {
      S.done = 'held'; c.holds++; c.aim = Math.min(0.95, c.aim + 0.1 + SURGE.held); c.snap = 1; c.heldT = 0.7;
      Sfx.play('arisePull', i); Cam.punch(0.035); shadeBurst(b.x, b.y, 10, 90, b.r);
      p.gest = { id: 'haul', t: 1 };
      if (b.ariseSurge) b.ariseSurge(c, i, 'held');
    } else if (c.t > at + SURGE.late) {
      S.done = 'slip'; c.aim = Math.max(0.08, c.aim + 0.1 - SURGE.slip); c.fray = 1; c.slipT = 0.7;
      Sfx.play('ariseDrag', i); FX.dust(b.x, b.y, 10, null, { speed: 180 });
      // it drags him a step towards it
      const a = angTo(p, b); p.kx = Math.cos(a) * 340; p.ky = Math.sin(a) * 340;
      if (b.ariseSurge) b.ariseSurge(c, i, 'slip');
    }
  }
}

function updateCine(rdt) {
  const c = G.cine, b = G.boss, p = G.player, s = G.save, res = G.results, T = ariseTimes();
  const once = k => !c.did[k] && (c.did[k] = true);
  c.t += rdt;
  if (c.kind === 'fight') stepSurges(c);
  else c.fWas = Bind.down('command');
  // how far out of the body the shadow is: it eases to where the surges leave it, and it hangs at the top in the strain
  if (!c.willing && c.t > SURGE.turn - SURGE.strain && c.kind === 'fight') c.aim = Math.max(c.aim, 0.85);
  c.lv = chase(c.lv, c.aim, 9, rdt);
  c.fray = Math.max(0, c.fray - rdt * 1.6); c.snap = Math.max(0, c.snap - rdt * 3); c.heldT = Math.max(0, (c.heldT || 0) - rdt); c.slipT = Math.max(0, (c.slipT || 0) - rdt);
  if (c.sever >= 0) c.sever += rdt;
  // settled: the dice saved as it died, and every surge he held
  if (c.kind === 'fight' && c.t >= SURGE.turn) {
    const won = res.roll < res.need + c.holds * ARISE.hold;
    if (won && !res.won) flipArise(s, res, ariseKind(b));
    c.kind = won ? 'won' : 'lost';
  }
  const { k, pull } = ariseClock(c), f = c.willing ? -9 : c.t - SURGE.turn, [hot, pale] = c.tones;
  c.k = k; c.pull = pull; c.f = f;
  // on both of them, and closer the harder he pulls
  // (and on the hunter, once it is lost)
  const mid = c.kind !== 'lost' ? 0.3 : lerp(0.3, 0.9, smooth(clamp((f - 1) / 1.2, 0, 1))), reach = f > 1 ? 1 : Math.min(1, 300 / Math.max(1, dist(b, p)));
  const at = { x: lerp(b.x, p.x, mid * reach), y: lerp(b.y, p.y, mid * reach) };
  // once it rises, both of them fit between the word and the box. (Here the camera can
  // go past the top and bottom of the room.)
  const fit = smooth(clamp((k - 2.9) / 0.9, 0, 1)), z = BASE_ZOOM * lerp(1.25 + (c.willing ? 0 : pull * 0.12), 1.1, fit);
  const all = (scrY(b.x, b.y, SHOT.tall) + Math.max(scrY(b.x, b.y), scrY(p.x, p.y)) + SHOT.foot) / 2 + (VH - SHOT.top - SHOT.bottom) / 2 / z;
  Cam.update(rdt, scrX(at.x, at.y), lerp(scrY(at.x, at.y, 84), all, fit), z, G.room, true);
  for (c.acc += rdt; c.acc >= STEP; c.acc -= STEP) stepCaller(c, STEP, pull);
  b.ariseStep(k, rdt, c);

  if (!c.willing && f < 0) {
    if (c.t > SURGE.turn - SURGE.strain && once('last')) { Sfx.play('arisePull', 2); Cam.shake(14, 0.8); Cam.punch(0.04); shadeBurst(b.x, b.y, 16, 120, b.r * 1.2); }
    if (pull > 0.5 && Math.random() < rdt * 40 * pull) FX.bit(b.x + rand(-b.r, b.r), b.y + rand(-b.r, b.r) * 0.6, { z: rand(2, 30), vz: rand(120, 320) * pull, grav: -40, life: rand(0.4, 0.8), cols: ['#f4ecff', '#8a6cff', '#2a1478'] });
  }

  if (c.kind === 'lost') {
    if (f > 0 && once('break')) {
      c.sever = 0;
      if (!(b.ariseBreak && b.ariseBreak(c))) {
        // it tears itself back, and the line whips home to his hand
        Sfx.play('ariseBreak'); Cam.shake(26, 0.7); Cam.punch(-0.07);
        FX.ring(b.x, b.y, 20, 520, hot, 0.8, 14); FX.ring(b.x, b.y, 10, 260, pale, 0.5, 6);
        FX.crack(b.x, b.y, 130);
        FX.bitBurst(b.x, b.y, 50, 50, { speed: 620, up: 420, life: 0.9, cols: ['#ffffff', pale, hot] });
        FX.flames.forEach(q => { q.life = Math.min(q.life, 0.18); });
        const a = angTo(b, p), h = p.rig.spr && p.rig.spr.hand;
        if (h) FX.bitBurst(p.x + h.x / ART_S, p.y, -h.y / ART_S, 26, { ang: a, spread: 0.9, speed: 480, up: 260, life: 0.7, cols: ['#ffffff', '#b49cff', hot] });
        p.kx = Math.cos(a) * 620; p.ky = Math.sin(a) * 620; p.gest = null;
        p.hurtFwd = false; p.hurtFlash = 0.42;
        FX.dust(p.x, p.y, 8, a, { speed: 200 });
      }
    }
    if (f > 0.5 && once('knee')) Sfx.play('thud', 0.7);
    // what is left of it goes up in its own colours, out of his reach
    if (f > T.ash && once('ash')) Sfx.play('ariseAsh');
    if (f > T.ash && f < T.ash + 1.4) {
      const gone = (f - T.ash) / 1.4, o = b.ariseAshAt ? b.ariseAshAt(c) : b;
      for (c.ash = (c.ash || 0) + rdt * 130 * (1 - gone * 0.6); c.ash > 1; c.ash--) {
        const a = rand(TAU), r = rand(0, b.r * 1.2);
        FX.bit(o.x + Math.cos(a) * r, o.y + Math.sin(a) * r * 0.7, { z: rand(4, 70), vx: rand(-30, 30), vz: rand(60, 210), grav: -60, drag: 0.8, life: rand(0.7, 1.5), n: Math.random() < 0.3 ? 2 : 1, cols: Math.random() < 0.4 ? [pale, hot, c.tones[2]] : ['#b8b2b0', '#6a6468', '#2c282e'] });
      }
    }
    if (f > T.ash + 0.6 && once('mark')) { Sfx.play('ariseMark'); Cam.shake(6, 0.2); }
    // the first time, something smaller answers him instead
    if (res.gift && f > FIGHT.gift + T.ash - 0.9 && once('gift')) {
      const sh = claimShadow(s, { type: res.gift, grade: 0 }), q = { x: p.x + (p.x > PIT.cx ? -1 : 1) * 118, y: p.y + 14, r: 24 };   // beside him, towards the middle
      keepInRoom(q);
      const w = c.wolf = makeMob(res.gift, q.x, q.y, 'ally', 0);
      bindShadow(w, sh);
      w.pickTarget = () => null; w.home = { x: q.x, y: q.y };
      w.ang = w.rig.ang = w.lastAng = angTo(q, p); w.rig.reset(q.x, q.y, w.ang);
      G.allies.push(w);
      Sfx.play('soul'); Sfx.play('reform'); shadeBurst(q.x, q.y, 22, 90, 26);
      FX.ring(q.x, q.y, 10, 150, '#8a6cff', 0.6, 8);
      writeSave();
    }
    if (f > (res.gift ? FIGHT.giftEnd : FIGHT.end) + T.ash - 0.9) G.sub = 'results';
    return;
  }

  if (c.kind === 'won' && f > 0 && once('won') && !(b.ariseWon && b.ariseWon(c))) {
    Sfx.play('arise'); Cam.shake(18, 0.6); Cam.punch(0.06);
    FX.ring(b.x, b.y, 20, 420, '#b49cff', 0.7, 12); shadeBurst(b.x, b.y, 34, 170, b.r * 1.4);
    FX.bitBurst(b.x, b.y, 60, 40, { speed: 520, up: 460, life: 0.9, cols: ['#ffffff', '#b49cff', '#4a24c0'] });
  }
  if (k > T.howl && once('howl')) {
    const o = b.ariseY ? { x: b.shade ? b.shade.x : b.x, y: b.ariseY() } : b;
    bossInfo().rise(b); Cam.shake(20, 0.6);
    FX.ring(o.x, o.y, 40, 700, '#8a6cff', 1, 14);
    FX.burst(o.x, o.y, 70, '#8a6cff', { speed: 700, life: 1.1, size: 14, up: 300 });
    claimShadow(s, { type: ariseKind(b), grade: res.dom.grade });
    writeSave();
  }
  if (k > T.end) G.sub = 'results';
}

// The line from his hand into the body: black fire, violet at its edges. It hangs loose, then pulls tight. It frays
// when a surge gets the better of him, flashes when he holds one, and once cut it whips back to his hand.
function drawTether(g, c) {
  const p = G.player, h = p.rig.spr && p.rig.spr.hand, b = G.boss;
  if (!h || (c.pull < 0.02 && c.sever < 0)) return;
  if (c.sever > 0.45) return;
  const o = b.ariseGrip && b.ariseGrip(c) || { x: b.x, y: b.y, u: 34 };
  const L = PixLayer.begin(g), ax = Math.round(scrX(p.x, p.y) * ART_S) + h.x, ay = Math.round(scrY(p.x, p.y, p.z) * ART_S) + h.y, bx = scrX(o.x, o.y) * ART_S, by = scrY(o.x, o.y, o.u) * ART_S;
  const cut = c.sever >= 0 ? easeOut(clamp(c.sever / 0.4, 0, 1)) : 0, pull = c.sever >= 0 ? 0.2 : c.pull;
  const n = Math.ceil(Math.hypot(bx - ax, by - ay)), out = clamp(c.t / 1.1, 0, 1) * (1 - cut), sag = (1 - pull) * 16 + cut * 22, wave = 1 + (1 - pull) * 2.4 + cut * 5, T = Math.floor(G.time * 30);
  const core = PK('#05030f'), deep = PK('#2a1478'), lit = PK('#8a6cff'), hot = PK('#e4d8ff'), white = PK('#ffffff');
  for (let i = 0; i <= n * out; i++) {
    const k = i / n, w = Math.sin(Math.PI * Math.min(1, k / Math.max(0.05, out) * (out < 1 ? 0.5 : 1)));
    // frayed: torn gaps along it, more of them near the middle
    if (c.fray > 0 && hash2(Math.floor(i / 3), T >> 1, 11) < c.fray * 0.45 * w) continue;
    const X = Math.round(lerp(ax, bx, k)), Y = Math.round(lerp(ay, by, k) + w * sag + Math.sin(k * 15 - G.time * 11) * wave * w + (pull > 0.95 || c.fray > 0.3 ? hash2(i, T) * (1.6 + c.fray * 2) - 0.8 - c.fray : 0));
    const r = hash2(i * 3, T), fat = 1 + Math.round(w * 1.2 + pull * 0.6);
    L.row(X - 1, Y - fat, 3, deep); L.row(X - 1, Y + fat, 3, deep);
    for (let y = 1 - fat; y < fat; y++) L.row(X - 1, Y + y, 3, c.snap > 0.4 && (i + T) % 5 < 3 ? hot : core);
    if (c.snap > 0.1) L.dot(X, Y, c.snap > 0.6 ? white : hot);
    if (r < 0.34) { L.dot(X, Y - fat - 1, lit); if (r < 0.14) L.dot(X, Y - fat - 2, lit); if (r < 0.05) L.dot(X, Y - fat - 3, hot); }
    if (pull > 0.6 && (i + T) % 14 < 2) L.dot(X, Y, hot);
  }
  L.end();
}

function drawCineScene() {
  const b = G.boss, p = G.player, c = G.cine, f = c.kind === 'lost' ? c.t - SURGE.turn : -9, k = c.k === undefined ? 0 : c.k, pull = c.pull || 0;
  for (const e of [b, p, ...(c.wolf ? [c.wolf] : [])]) e.lit = {};
  inScene(() => {
    // the room falls away into the dark around them, tinted the boss's own colour, and comes back if he loses it
    drawRoomPix(ctx, G.room);
    const dark = Math.min(0.75, c.t * 1.5) * (f > 0 ? 1 - 0.55 * smooth(clamp((f - 0.5) / 1.6, 0, 1)) : 1), tone = hexRGB(c.tones[0]).map(v => v / 255);
    Light.amb = [0.3, 0.24, 0.6].map((v, i) => v * (1 - dark) + tone[i] * 0.16 * dark);
    if (f > 0) Light.amb = Light.amb.map((v, i) => Math.min(1, v + tone[i] * 0.8 * Math.exp(-f * 5)));
    Light.list = [];
    Light.apply(ctx);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    onGround(ctx, b.x, b.y, () => {
      if (f < 0) glow(ctx, 0, 0, 260 + pull * 60, '#6a4cff', clamp(c.t / 0.6, 0, 1) * (0.5 + pull * 0.2));
      else glow(ctx, 0, 0, 300, c.tones[0], 0.7 * Math.exp(-f * 1.4));
      if (c.snap > 0) glow(ctx, 0, 0, 200, '#b49cff', c.snap * 0.5);
    });
    ctx.restore();
    // rings and cracks on the floor (tolls, howls, breaks)
    FX.drawGround(ctx);
    // the corpse, the black flame climbing it, then the shadow standing up out of it
    const body = () => {
      if (!b.ariseOwn) b.corpseFade = f > 0.9 ? 1 - smooth(clamp((f - 0.9) / 1.4, 0, 1)) : 1 - clamp((k - SURGE.from) / 0.5, 0, 1);
      b.draw(ctx, 1);
      if (b.ariseOwn) { b.drawArise(ctx, k, c); return; }
      // while it is fought over, the shadow is dragged up towards him and shakes
      const px = 1 / ART_S, tug = c.willing || k > SURGE.top ? 0 : clamp((k - SURGE.from) / (SURGE.top - SURGE.from), 0, 1), sh = tug > 0.1 ? Math.round((hash2(Math.floor(G.time * 40), 7) - 0.5) * (1 + pull * 3.4)) : 0;
      ctx.save();
      ctx.translate((Math.round(Math.sign(scrX(p.x, p.y) - scrX(b.x, b.y)) * tug * 4) + sh) * px, -Math.round(tug * 5) * px);
      b.drawArise(ctx, k, c);
      ctx.restore();
    };
    const order = [[b.ariseY ? b.ariseY() : b.y, body], [p.y, () => p.draw(ctx, 1)], ...(c.wolf ? [[c.wolf.y, () => c.wolf.draw(ctx, 1)]] : [])];
    for (const q of order.sort((u, v) => u[0] - v[0])) q[1]();
    drawTether(ctx, c);
    Lens.chunky(g => { FX.drawFlames(g); FX.drawSlashes(g, G.settings.style); });
    // it looks at him once more before it goes
    if (!b.ariseOwn && f > 0.1 && f < 1.7 && b.rig.J) {
      const e = b.rig.J.head || b.rig.J.O, a = smooth(clamp((f - 0.1) / 0.3, 0, 1)) * (1 - smooth(clamp((f - 1.1) / 0.6, 0, 1)));
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      glow(ctx, scrX(e.x, e.y), scrY(e.x, e.y, e.u), 46 + 6 * Math.sin(c.t * 30), c.tones[0], a * 0.9);
      ctx.restore();
    }
    FX.draw(ctx);
  });
}

// The word, broken into pieces that fall away. q: seconds since it broke.
function drawShattered(q) {
  const x = VW / 2, y = 154, w = 430, cols = 9, step = UI_S > 0 ? 1 / UI_S : 1, snap = v => Math.round(v / step) * step;
  for (let i = 0; i < cols; i++) for (let j = 0; j < 2; j++) {
    const r = hash2(i, j + 3), r2 = hash2(i + 9, j), late = Math.max(0, q - r * 0.14), x0 = x - w / 2 + i * w / cols, y0 = y - 66 + j * 56;
    const dx = snap((i - (cols - 1) / 2) * late * (40 + 60 * r) + (r2 - 0.5) * 12 * Math.min(1, q * 20)), dy = snap(-90 * r2 * late + 520 * late * late);
    ctx.save();
    ctx.globalAlpha *= clamp((1.1 - q) / 0.4, 0, 1);
    ctx.translate(dx, dy);
    // a slanted cut between each piece and the next
    const s0 = (hash2(i, 5) - 0.5) * 26, s1 = (hash2(i + 1, 5) - 0.5) * 26;
    ctx.beginPath(); ctx.moveTo(x0 + (j ? s0 : -s0), y0); ctx.lineTo(x0 + w / cols + (j ? s1 : -s1), y0); ctx.lineTo(x0 + w / cols + (j ? -s1 : s1), y0 + 56); ctx.lineTo(x0 + (j ? -s0 : s0), y0 + 56); ctx.closePath(); ctx.clip();
    txt('ARISE', x, y + 30, 96, q < 0.08 ? '#ffffff' : '#8f86b4', 'center', 800, 28, '#2a1478');
    ctx.restore();
  }
}

// One scar for each time a boss has refused, in its own colour. Returns how wide they all are.
const scarArt = (hot, pale) => uiArt(`scar${hot}${pale}`, 9, 15, (R, g) => {
  const line = [[7, 0, 1], [6, 1, 2], [5, 2, 3], [5, 3, 3], [4, 4, 3], [4, 5, 3], [3, 6, 4], [3, 7, 3], [2, 8, 4], [2, 9, 3], [2, 10, 3], [1, 11, 3], [1, 12, 2], [1, 13, 1]];
  for (const [x, y, w] of line) R(x - 1, y, w + 2, 2, '#05030c');
  for (const [x, y, w] of line) { R(x, y, w, 1, hot); if (w > 2) R(x + 1, y, 1, 1, pale); }
});
function drawScars(type, n, cx, y, fresh = 0) {
  const [hot, pale] = BOSSES[shadeFrom(type)].tones, art = scarArt(hot, pale), gap = 20, w = n * gap;
  for (let i = 0; i < n; i++) {
    const a = ctx.globalAlpha;
    if (i === n - 1) ctx.globalAlpha = a * (1 - fresh);
    stamp(art, cx - w / 2 + i * gap, y);
    ctx.globalAlpha = a;
  }
  return w;
}

// The key to press as a surge lands: a stone key with F on it, and a frame closing on it as the surge gathers. It lights
// in the moment that holds; HELD or SLIPPED over it after. Under it, a mark for each surge: held, slipped, or to come.
const keyArt = (lit, hot) => uiArt(`ariseKey${lit}${hot}`, 24, 24, R => {
  R(1, 0, 22, 24, '#03040f'); R(0, 1, 24, 22, '#03040f');
  R(2, 1, 20, 21, lit ? '#3a2a7c' : '#141838'); R(2, 1, 20, 2, lit ? hot : '#2c3468'); R(2, 19, 20, 3, lit ? '#1c1244' : '#0a0c22');
  R(1, 2, 1, 19, lit ? hot : '#2c3468'); R(22, 2, 1, 19, lit ? '#1c1244' : '#0a0c22');
});
const frameArt = (n, col) => uiArt(`ariseFrame${n}${col}`, n, n, R => {
  const c = Math.max(3, Math.round(n / 5));
  for (const [x, y, dx, dy] of [[0, 0, 1, 1], [n - 1, 0, -1, 1], [0, n - 1, 1, -1], [n - 1, n - 1, -1, -1]]) {
    for (let i = 0; i < c; i++) { R(x + dx * i, y, 1, 1, col); R(x, y + dy * i, 1, 1, col); R(x + dx * i, y + dy, 1, 1, '#03040f'); }
  }
});
const pipArt = (state, hot) => uiArt(`arisePip${state}${hot}`, 9, 9, R => {
  const rows = [[4, 1], [3, 3], [2, 5], [1, 7], [0, 9], [1, 7], [2, 5], [3, 3], [4, 1]];
  rows.forEach(([x, w], y) => R(x, y, w, 1, '#03040f'));
  const fill = state === 'held' ? '#b49cff' : state === 'slip' ? '#3a1820' : '#1a1e44';
  rows.forEach(([x, w], y) => { if (w > 2) R(x + 1, y, w - 2, 1, y < 3 && state === 'held' ? '#f4ecff' : fill); });
  if (state === 'slip') { R(3, 3, 1, 1, hot); R(5, 5, 1, 1, hot); R(4, 4, 1, 1, hot); R(5, 3, 1, 1, hot); R(3, 5, 1, 1, hot); }
});
function drawHolds(c) {
  const cx = VW / 2, cy = 548, sg = surgeAt(c.t), step = 1 / UI_S, snap = v => Math.round(v / step) * step, hot = c.tones[1];
  const at = sg ? surgeLands(sg.i) : 0, live = sg && !c.surges[sg.i].done, inWin = live && c.t >= at - SURGE.early && c.t <= at + SURGE.late;
  if (live || c.heldT > 0 || c.slipT > 0) {
    const lit = inWin || c.heldT > 0.45;
    stamp(keyArt(lit ? 1 : 0, '#e4d8ff'), snap(cx - 24), snap(cy - 24));
    const k = Bind.label('command');
    txt(k, cx, cy + (k.length > 1 ? 5 : 9), k.length > 1 ? 13 : 22, lit ? '#ffffff' : '#9aa4d8', 'center', 800, 0, '#03040f');
    if (live && sg.hit < 0) {
      // the frame closes on the key as it gathers itself, and meets it as it lands
      const n = Math.round((24 + (1 - sg.q) * 40) / 2) * 2;
      stamp(frameArt(n, inWin ? '#ffffff' : '#8f86b4'), snap(cx - n), snap(cy - n));
    }
    if (c.heldT > 0) { ctx.save(); ctx.globalAlpha *= Math.ceil(Math.min(1, c.heldT / 0.3) * 4) / 4; txt('HELD', cx, cy - 34, 16, '#e4d8ff', 'center', 800, 6, '#2a1478'); ctx.restore(); }
    else if (c.slipT > 0) { ctx.save(); ctx.globalAlpha *= Math.ceil(Math.min(1, c.slipT / 0.3) * 4) / 4; txt('SLIPPED', cx, cy - 34, 14, hot, 'center', 800, 5, '#03040f'); ctx.restore(); }
  }
  for (let i = 0; i < SURGE.n; i++) stamp(pipArt(c.surges[i].done || 'wait', hot), snap(cx - 9 + (i - 1) * 26), snap(cy + 34));
}

function drawCine() {
  const c = G.cine, k = c.k || 0, f = c.willing ? -9 : c.t - SURGE.turn, res = G.results, T = ariseTimes(), late = T.ash - ARISE_TIMES.ash;
  withCam(() => FX.drawTexts(ctx));
  letterbox(70);
  // the word: it comes and goes as he pulls, shakes as it fights him, and lands when the shadow is free, or breaks
  if (c.kind === 'lost' && f > 0) { if (f < 1.1) drawShattered(f); }
  else if (!c.willing && c.t > SURGE.fire && k <= SURGE.top + 0.01 && f < 0.05) {
    const a = clamp((c.pull - 0.3) / 0.7, 0, 1), sg = surgeAt(c.t), jolt = sg && sg.hit >= 0 && sg.hit < 0.2 ? Math.round((hash2(Math.floor(c.t * 30), 3) - 0.5) * 8) : 0;
    ctx.save();
    ctx.globalAlpha = Math.ceil(a * 6) / 6 * 0.85;
    txt('ARISE', VW / 2 + jolt, 184, 96, a > 0.95 && Math.sin(c.t * 60) > 0 ? '#e4d8ff' : '#8f86b4', 'center', 800, 28, '#2a1478');
    ctx.restore();
  } else if (k > T.howl - 0.1 && k < T.end) {
    const q = easeOut(clamp((k - T.howl + 0.1) / 0.4, 0, 1)), out = clamp((T.end - k) / 0.5, 0, 1);
    ctx.save();
    ctx.globalAlpha = q * out;
    ctx.translate(VW / 2, 154); ctx.scale(2.2 - q * 1.2, 2.2 - q * 1.2);
    // it lands white, and takes on the boss's own colour as it goes
    txt('ARISE', 0, 30, 96, q < 1 || out > 0.85 ? '#ffffff' : c.tones[1], 'center', 800, 28, out > 0.85 ? '#7a5cff' : c.tones[0]);
    ctx.restore();
  }
  if (c.kind === 'fight' || (!c.willing && (c.heldT > 0 || c.slipT > 0) && f < 0.8)) drawHolds(c);
  if (c.kind === 'lost') {
    if (f < 1.5 + late) return;
    ctx.globalAlpha = clamp((f - 1.5 - late) / 0.3, 0, 1);
    const n = G.save.grudge[ariseKind()] || 1, wolf = res.gift && f > FIGHT.gift + 0.6 + late;
    panel(VW / 2 - 290, 520, 580, 96);
    if (wolf) {
      txt(`A ${SHADOW_DEFS[res.gift].name.toUpperCase()} ANSWERS INSTEAD`, VW / 2, 558, 17, '#cfeaff', 'center', 700, 4);
      txt('YOU CAN NOW RAISE THE SOULS ENEMIES LEAVE', VW / 2, 590, 13, '#b49cff', 'center', 700, 2);
    } else {
      txt(`${shadeName(ariseKind()).toUpperCase()} REFUSES TO RISE`, VW / 2, 556, 17, '#cfeaff', 'center', 700, 4);
      const w = drawScars(ariseKind(), n, VW / 2 - 64, 572, 1 - clamp((f - 1.6 - late) / 0.25, 0, 1));
      txt(`GRUDGE  +${n * ARISE.grudge}%`, VW / 2 - 50 + w / 2, 594, 14, c.tones[1], 'left', 800, 2);
    }
    ctx.globalAlpha = 1;
    return;
  }
  if (k > T.howl + 0.5) {
    const g = res.dom.grade;
    ctx.globalAlpha = clamp((k - T.howl - 0.5) / 0.4, 0, 1);
    panel(VW / 2 - 290, 520, 580, 96);
    txt(`${shadeName(ariseKind()).toUpperCase()} HAS BECOME YOUR SHADOW`, VW / 2, 558, 17, '#cfeaff', 'center', 700, 4);
    txt(`${GRADES[g].toUpperCase()} GRADE CHAMPION   -   BOND: ${BONDS[ariseKind()].name.toUpperCase()}`, VW / 2, 590, 14, GRADE_COL[g], 'center', 800, 3);
    ctx.globalAlpha = 1;
  }
}

// Before he tries: the chance and what makes it up, or that it is certain.
function drawArisePrompt() {
  const res = G.results, O = res.odds, name = shadeName(ariseKind()).toUpperCase();
  if (!O) {
    panel(VW / 2 - 300, 470, 600, 150);
    txt(`${name}'S SHADOW CAN RISE HIGHER`, VW / 2, 510, 16, '#cfeaff', 'center', 700, 3);
    txt(`DOMINANCE ${res.dom.total}  -  ${GRADES[res.dom.grade].toUpperCase()} GRADE`, VW / 2, 540, 15, GRADE_COL[res.dom.grade], 'center', 800, 3);
  } else {
    const x = VW / 2 - 330, y = 388, w = 660;
    panel(x, y, w, 232);
    txt(`THE SHADOW OF ${name}`, VW / 2, y + 36, 16, '#cfeaff', 'center', 700, 3);
    txt(`${O.total}%`, x + 112, y + 112, 46, O.total >= 70 ? '#8ff0ff' : O.total >= 40 ? '#ffffff' : '#ffb48a', 'center', 800, 2);
    txt('CHANCE', x + 112, y + 138, 11, 'rgba(180,210,255,0.8)', 'center', 700, 3);
    const n = O.parts.length, step = n > 6 ? 24 : n > 4 ? 29 : 36, top = n > 4 ? 72 : 82, under = Math.max(n > 4 ? 160 : 148, top + (Math.ceil(n / 2) - 1) * step + 26);
    O.parts.forEach((q, i) => {
      const cx = x + 222 + (i % 2) * 212, cy = y + top + Math.floor(i / 2) * step;
      txt(q[0], cx, cy, 12, q[1] ? '#cfe2ff' : 'rgba(160,180,210,0.5)', 'left', 700, 2);
      txt(`+${q[1]}`, cx + 186, cy, 16, q[1] ? '#ffffff' : 'rgba(160,180,210,0.5)', 'right', 800, 1);
    });
    txt(`${GRADES[res.dom.grade].toUpperCase()} GRADE IF IT RISES`, x + 222, y + under, 12, GRADE_COL[res.dom.grade], 'left', 700, 2);
    txt(`IF IT RESISTS, PRESS [${Bind.label('command')}] AS IT LANDS TO HOLD THE LINE:  +${ARISE.hold}% EACH`, VW / 2, y - 14, 12, '#b49cff', 'center', 700, 2, '#03040f');
  }
  txt(`${Bind.holdWord()}  [${Bind.label('command')}]`, VW / 2, 586, 24, '#ffffff', 'center', 800, 8);
  bar(VW / 2 - 120, 598, 240, 6, G.hold, '#b49cff');
}

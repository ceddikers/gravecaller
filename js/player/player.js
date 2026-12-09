'use strict';
// The player: movement, the longsword chain and finishers, dash, skills, and the rig that animates it.
//
// The legs always belong to the player: attacks only slow movement (lights 60%, smash wind-up 35%,
// smash recovery 50%). Only a smash's strike plants the feet, and leaps are steered in the air.

const RUN_SPEED = 300, ACCEL = 3750, DECEL = 5000;
// Out of a fight he breaks into a sprint after a moment of running: faster, lower, the blade trailing. Any foe
// close by (or a room shut round him) brings him straight back to his fighting run.
const SPRINT = { k: 1.6, after: 0.35, up: 2.2, down: 9, near: 900 };
// Dash charges (the user, 2026-12-05: "otherwise players can just spam dashes"): three, one back every cd seconds
// (agility shortens it), at least gap seconds from one dash to the next, and a perfect dodge gives one back.
const DASH = { dur: 0.18, speed: 944, iframes: 0.22, perfect: 0.14, cd: 1.2, charges: 3, gap: 0.3 };
const DEATH = { fall: 1.15, lie: 1.42 };   // how he dies: kneels until fall, has gone over by lie
// Knocked about (the user, 2026-12-06). A hit's shove says what it does to him: under reel, a flinch; from reel,
// he reels back a few steps and can't act for reelT; from down (or a move that says down: true), he is thrown off
// his feet and tumbles over in the air (a whole turn more from the hardest hits), lands, bounces, slides, lies and
// rocks back up, unhittable all the while. His own body goes over: the drawn frame is turned (roll, pixel/pix.js
// prRoll), never swapped for another drawing. He lies for lie seconds, or presses a key to get up after lieMin: that
// quick get-up has a cooldown of cd seconds (GET UP on the HUD). Up again, he can't be knocked down for guard seconds.
// Sure Footing and Steady Legs (kdGuardK) make STEADY longer and the get-up cooldown shorter. Hits still hurt and
// push. down: false never knocks him down or reels him (shots, ticking hazards).
const KNOCK = { reel: 420, down: 620, reelT: 0.34, bounce: 0.22, lie: 1.1, lieMin: 0.2, up: 0.85,  guard: 3, cd: 15, spin: 800 };
// GET UP (SPACE while down), on the floor the whole way: his hands take his weight (a push-up face down, sitting up
// on them on his back) until push, he shoves himself up onto hands and feet by crawl, his feet are set under him by
// set, a low hop carries him on and up, he lands (land) and is back in his guard by end. Seconds; d: distance, h: hop.
const GU = { push: 0.16, crawl: 0.31, set: 0.41, land: 0.6, end: 0.8, d: 130, h: 7 };
const WIND_TURN = 12.57;   // rad/s the attack can still re-aim during wind-up (720°/s)

class Player {
  constructor() {
    this.team = 'ally';
    this.x = 0; this.y = 0; this.z = 0; this.r = 16;
    this.vx = 0; this.vy = 0;     // own movement
    this.fvx = 0; this.fvy = 0;   // forced this step: step-ins, dashes, lunges
    this.kx = 0; this.ky = 0;     // knockback
    this.thU = -Math.PI / 2; this.aim = this.thU;
    this.mv = { x: 0, y: 0 }; this.aimPt = { x: 0, y: -100 };
    this.state = 'move'; this.t = 0; this.atk = null; this.kind = ''; this.atkAng = 0;
    this.hitDone = false; this.struck = false; this.stepIn = null; this.leap = null; this.ringT = -1;
    this.pips = 0; this.chainT = 0; this.decayT = 0; this.savedPips = 0;
    this.buf = null;
    this.dashT = 0; this.dashAng = 0; this.dashI = 0; this.dashCd = 0; this.dashGap = 0; this.skidT = 0; this.skidMax = 0.16;
    this.perfectLock = 0; this.counterT = 0; this.ghostT = 0;
    this.stepT = 0; this.stepTo = null;             // a Riposte is ready, and on whom (player/kit.js)
    this.route = null; this.ontoE = null; this.clearT = 0; this.clearAng = 0;   // where a move takes him (Path), and getting out of a body after one
    this.auth = 0; this.authWin = { t: 0, got: 0 }; this.crownT = 0;
    this.spent = 0; this.spin = null; this.heldSkill = []; this.blinked = false;
    this.warped = { x: 0, y: 0 };                   // how far he was moved this step without travelling
    this.rushSet = null;
    this.cd = { f: 0 };                             // and each skill, by name
    for (const id in SKILLS) this.cd[id] = 0;
    this.lightHeld = false; this.slipSet = new Set(); this.cutSet = new Set();
    this.unseenT = 0; this.lastSeen = null; this.stepN = 0; this.howlT = 0;
    this.resetTalents();                            // (player/talents.js)
    this.potions = 3;
    this.wrap = null;                               // wound up in silk (player/kit.js)
    this.dead = false; this.hurtFlash = 0; this.iframes = 0;
    this.kn = null; this.kdGuard = 0; this.upCd = 0; this.upNoteT = -9; this.upEndT = -9;   // knocked about; can't be knocked down again; the quick get-up's cooldown
    this.accLean = 0; this.pvx = 0; this.pvy = 0;
    this.smear = []; this.slashed = false; this.brakeT = 0; this.gest = null; this.deadT = 0; this.hurtFwd = false;
    this.rig = new Biped(0, 0, this.thU);
    this.rig.onStep = (ft, sp) => { if (sp > 180) FX.dust(ft.x, ft.y, sp > 400 ? 3 : 1, null, { speed: sp > 400 ? 110 : 50, size: sp > 400 ? 7 : 5, life: sp > 400 ? 0.5 : 0.35 }); };
    this.recalc();
    this.hp = this.maxHp; this.mp = this.maxMp; this.hpLag = this.hp;
  }

  place(x, y, ang = -Math.PI / 2) {
    this.x = x; this.y = y; this.z = 0;
    this.vx = this.vy = this.kx = this.ky = 0;
    this.thU = this.aim = ang;
    this.state = 'move'; this.buf = null; this.leap = null; this.wrap = null; this.kn = null; this.kdGuard = 0; this.upCd = 0;
    this.rig.reset(x, y, ang);
    this.smear = [];
    this.resetTalents();
  }

  // How much faster he moves and attacks (Deadly Tempo, and Ashfang's howl).
  get haste() { return 1 + this.tempo * TN.tempo.k + (this.howlT > G.simTime ? SIGS.ashfang.you : 0); }
  // Nothing can stand in his way.
  get passing() { return this.state === 'dash' || this.state === 'rush' || (this.state === 'attack' && ((!!this.atk.through && this.phase() === 'active') || (!!this.route && this.route.mode !== 'close' && this.route.k !== 1))) || this.clearT > 0; }

  recalc() {
    const s = G.save.stats, N = STATS;
    this.maxHp = N.hp + s.vit * N.vitHp;
    this.maxMp = N.mp + s.int * N.intMp;
    this.atkP = N.atk + (G.save.level - 1) * N.lvlAtk + s.str * N.strAtk;
    this.crit = Math.min(1, N.crit + s.agi * N.agiCrit);
    this.aspd = 1 + Math.min(N.spdMax, s.agi * N.agiSpd);
    this.skillP = 1 + Math.min(N.skillMax, s.int * N.intSkill);
    this.dashCdMax = Math.max(N.dashMin, DASH.cd - s.agi * N.agiDash);
    this.gearStats();                               // (player/gear.js)
    // his best fight grade with each boss (boss/grade.js)
    const gk = gradeK();
    if (gk > 1) { this.maxHp = Math.round(this.maxHp * gk); this.maxMp = Math.round(this.maxMp * gk); this.atkP *= gk; this.skillP *= gk; this.crit = Math.min(1, this.crit * gk); }
    this.skillP *= this.sunK || 1;
    if (typeof applyBoons === 'function') applyBoons(this);   // what hazard rooms gave him this run (world/goals.js)
  }

  // ctrl: { mx, my, aim:{x,y}, light, lightHeld, smash, dash, q, e, r, t, held, potion } (presses
  // already consumed; held: whether each skill key is down)
  readInput(ctrl) {
    this.mv.x = ctrl.mx; this.mv.y = ctrl.my;
    this.aimPt = ctrl.aim;
    this.lightHeld = !this.dead && !G.lockInput && !!(ctrl.lightHeld || ctrl.light);
    this.lightDown = !this.dead && !G.lockInput && !!(ctrl.lightDown || ctrl.lightHeld || ctrl.light);   // (the button down, even with HOLD TO KEEP ATTACKING off: Blink Strike)
    if (this.dead || G.lockInput) { this.buf = null; return; }
    if (ctrl.potion && this.state !== 'knock') this.usePotion();
    if (this.wrap) { this.buf = null; if (ctrl.light || ctrl.smash || ctrl.dash || SLOT_KEYS.some(k => ctrl[k.toLowerCase()])) this.struggle(); return; }
    if (ctrl.light) { this.buf = { type: 'light', t: 0.25 }; this.lightPress = G.simTime; }   // (when it was pressed: On the Beat, player/memories.js)
    else if (ctrl.lightHeld && !this.buf) this.buf = { type: 'light', t: 0.03 }; // hold to keep chaining
    if (ctrl.smash) this.buf = { type: 'smash', t: 0.25 };
    if (ctrl.dash) {
      // no charge, and none back before the press would run out: said at once, not swallowed
      if (this.dashN < 1 && this.dashCd > 0.25 && this.state !== 'knock') { this.deny(2); this.buf = null; }
      else this.buf = { type: 'dash', t: 0.25 };
    }
    SLOT_KEYS.forEach((k, i) => { if (ctrl[k.toLowerCase()]) this.buf = { type: 'skill', slot: i, t: 0.25 }; });
    this.heldSkill = ctrl.held || [];
  }

  // ------------------------------------------------------------------ update

  update(dt) {
    for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt);
    this.dashCd -= dt; this.dashGap -= dt; this.dashI -= dt; this.iframes -= dt;
    this.perfectLock -= dt; this.counterT -= dt; this.hurtFlash -= dt; this.kdGuard -= dt; this.upCd -= dt;
    if (this.wrap && this.wrap.q.dead) this.freed();
    this.tickKit(dt);
    this.tickTalents(dt);
    this.tickGear(dt);
    this.tickMem(dt);                               // (a fallen hunter's memories: player/memories.js)
    this.hpLag = Math.max(this.hp, this.hpLag - 40 * dt);
    this.mp = Math.min(this.maxMp, this.mp + 2 * dt);

    if (this.dead) {
      // knocked back, down onto one knee on the planted sword, then over
      const t0 = this.deadT, t = this.deadT += dt, at = k => t0 < k && t >= k;
      // (he goes over sideways on the screen, onto his face, so he faces across it)
      if (t0 === 0 && Math.abs(Math.cos(this.thU)) < 0.45) this.thU = Math.atan2(Math.sign(Math.sin(this.thU)) * 0.7, (Math.cos(this.thU) < 0 ? -1 : 1) * 0.7);
      this.rig.thU = this.thU;
      this.rig.t = clonePose(t < 0.22 ? (this.hurtFwd ? PP.hurtB : PP.hurt) : t < DEATH.fall ? PP.kneel : t < DEATH.lie ? PP.topple : PP.flatB);
      if (t > 0.22 && t < DEATH.fall) this.rig.t.st = mixStance(PP.kneel.st, PP.topple.st, 0.22 * Math.max(0, Math.sin((t - 0.22) * 7)));   // fighting for breath
      if (at(0.34)) { Sfx.play('thud', 0.8); FX.dust(this.x, this.y, 8, null, { speed: 120 }); FX.bitBurst(this.x + Math.cos(this.thU) * 30, this.y + Math.sin(this.thU) * 30, 2, 8, { speed: 120, up: 160 }); }
      if (at(DEATH.lie)) { Sfx.play('thud', 1); FX.dust(this.x, this.y, 14, null, { speed: 190, size: 9 }); }
      this.rig.vx = this.rig.vy = 0; this.rig.z = 0;
      this.rig.update(dt);
      return;
    }
    const ox = this.x, oy = this.y, was = Math.hypot(this.vx, this.vy);
    this.brakeT -= dt;
    if (this.gest && (this.gest.t -= dt) <= 0) this.gest = null;

    // own movement: quick to start (0.08 s to full speed), quicker to stop (0.06 s)
    let mx = this.mv.x, my = this.mv.y;
    const ml = Math.hypot(mx, my);
    if (ml > 0) { mx /= ml; my /= ml; }
    const lock = G.lockInput;
    this.updateSprint(dt, ml, lock);
    const mult = lock || this.wrap || this.state === 'knock' ? 0 : this.moveMult() * this.haste * Water.drag * Web.drag(this) * (G.dragK || 1) * (1 + (SPRINT.k - 1) * this.sprintK);
    const tx = mx * RUN_SPEED * mult, ty = my * RUN_SPEED * mult;
    const dvx = tx - this.vx, dvy = ty - this.vy, dl = Math.hypot(dvx, dvy);
    const acc = (Math.hypot(tx, ty) > Math.hypot(this.vx, this.vy) ? ACCEL : DECEL) * dt;
    if (dl <= acc) { this.vx = tx; this.vy = ty; } else { this.vx += dvx / dl * acc; this.vy += dvy / dl * acc; }
    this.fvx = 0; this.fvy = 0;
    // letting go at a full run digs the heels in; setting off kicks up dust (looks only)
    if (this.state === 'move' && ml === 0 && was > 240 && this.brakeT <= 0 && this.skidT <= 0) {
      this.brakeT = 0.2;
      FX.dust(this.x + this.vx * 0.04, this.y + this.vy * 0.04, 5, Math.atan2(this.vy, this.vx), { speed: 120, size: 6 });
    }
    if (this.state === 'move' && ml > 0 && was < 30 && !lock) FX.dust(this.x, this.y, 4, Math.atan2(my, mx) + Math.PI, { speed: 130, size: 6 });

    this.aim = Math.atan2(this.aimPt.y - this.y, this.aimPt.x - this.x);

    switch (this.state) {
      case 'move':
        // Running faces where you run; standing still, you turn to face the cursor. Attacks
        // always go toward the cursor and turn the body on their own.
        if (!lock) {
          if (ml > 0) this.thU = turnToward(this.thU, Math.atan2(my, mx), 13 * dt);
          else this.thU = turnToward(this.thU, this.aim, 5 * dt);
        }
        this.updateChain(dt);
        if (this.skidT > 0) {
          this.skidT -= dt;
          if (Math.random() < dt * 40) FX.dust(this.x, this.y, 1, this.dashAng + Math.PI, { speed: 90 });
        }
        break;
      case 'attack': this.updateAttack(dt); break;
      case 'dash': this.updateDash(dt); break;
      case 'rush': this.updateRush(dt); break;
      case 'blink': this.updateBlink(dt); break;
      case 'spin': this.updateSpin(dt); break;
      case 'knock': this.updateKnock(dt, ml > 0 && !lock); break;
      case 'pair': this.updatePair(dt); break;   // (a move with his lead shadow: shadows/pair.js)
    }

    if (this.buf) {
      this.buf.t -= dt;
      if (this.tryAct(this.buf.type, mx, my, ml > 0, this.buf.slot)) this.buf = null;
      else if (this.buf.t <= 0) this.buf = null;
    }

    // coming out of a dash, a lunge or a cut through someone while still inside them: on out the far side
    if (this.clearT > 0) {
      this.clearT -= dt;
      const inside = G.enemies.some(e => !e.dead && !e.hidden && (e.z || 0) < 40 && dist(this, e) < (e.r + this.r) * 0.75);
      if (inside && this.state === 'move') { this.fvx += Math.cos(this.clearAng) * 520; this.fvy += Math.sin(this.clearAng) * 520; } else if (!inside) this.clearT = 0;
    }
    const kd = Math.exp(-9 * dt);
    this.kx *= kd; this.ky *= kd;
    if (!(this.leap && this.leap.on && !this.leap.landed)) {
      this.x += (this.vx + this.fvx + this.kx) * dt;
      this.y += (this.vy + this.fvy + this.ky) * dt;
    }
    keepInRoom(this, 0, 26);   // (coming down over a pit, he slides to its edge)

    // The real velocity drives the legs and coat; changes in it lean the body.
    const rvx = (this.x - ox - this.warped.x) / dt, rvy = (this.y - oy - this.warped.y) / dt;
    this.warped.x = this.warped.y = 0;
    const along = ((this.vx - this.pvx) * Math.cos(this.thU) + (this.vy - this.pvy) * Math.sin(this.thU)) / dt;
    this.pvx = this.vx; this.pvy = this.vy;
    // builds fast, lets go slowly, so a hard stop reads as a lean back that settles
    const leanGoal = clamp(along * 0.00025, -0.48, 0.22);
    this.accLean = chase(this.accLean, leanGoal, Math.abs(leanGoal) > Math.abs(this.accLean) ? 30 : 2.6, dt);

    const R = this.rig;
    R.x = this.x; R.y = this.y; R.z = this.z; R.vx = rvx; R.vy = rvy; R.thU = this.thU;
    R.t = this.computePose();
    R.update(dt);
    // each swing throws his scarf and coat, against the way it goes (looks only)
    if (this.state === 'attack' && this.slashed && !this.flung) {
      this.flung = true;
      const S = SLASHES[this.atk.id], big = this.kind === 'light' ? 0.6 : 1;
      if (S) R.gust(-150 * big, S.thrust ? 0 : Math.sign(S.a1 - S.a0) * -130 * big, (S.tilt > 1 ? 150 : 70) * big);
    }
    this.sampleSmear();

    const swing = this.state === 'attack' && this.kind === 'smash' && this.slashed && this.phase() === 'active';
    const slip = this.state === 'attack' && this.route && this.route.mode !== 'close' && this.route.k !== 1 && this.t >= this.route.t0;   // (slipping through or round someone)
    const trail = ['dash', 'rush', 'spin'].includes(this.state) || swing || slip || (this.leap && this.leap.on && !this.leap.landed);
    if (trail) { this.ghostT -= dt; if (this.ghostT <= 0) { this.ghostT = 0.04; R.wantGhost = true; } }
  }

  // Whether he can sprint now: running, not fighting, and nothing hostile near
  calm() {
    const r = G.room;
    if (!r || !r.def || r.def.boss || G.boss || G.exam || G.trial || this.state !== 'move' || this.hurtFlash > 0) return false;
    if (r.floor ? r.locked.size > 0 : !r.cleared) return false;
    for (const e of G.enemies) if (!e.dead && !e.stone && !e.hidden && e.team === 'foe' && dist(this, e) < SPRINT.near) return false;
    return true;
  }
  updateSprint(dt, ml, lock) {
    this.sprintT = ml > 0 && !lock ? (this.sprintT || 0) + dt : 0;
    const want = this.sprintT > SPRINT.after && this.calm() && !(G.settings && G.settings.sprint === false) ? 1 : 0;
    this.sprintK = chase(this.sprintK || 0, want, want > (this.sprintK || 0) ? SPRINT.up : SPRINT.down, dt);
    if (want && this.sprintK > 0.9 && Math.random() < dt * 6) FX.dust(this.x - this.vx * 0.05, this.y - this.vy * 0.05, 1, Math.atan2(this.vy, this.vx) + Math.PI, { speed: 90, size: 6, life: 0.4 });
  }

  moveMult() {
    if (this.state === 'move') return 1;
    if (this.state === 'spin') return CYCLONE.moveK;
    if (this.state !== 'attack') return 0;
    const a = this.atk;
    if (a.leap || a.plant) return 0;
    if (a.moveK) return a.moveK;
    if (this.kind === 'light') return tal('moving') ? TN.moving : 0.6;
    if (this.kind === 'skill') return 0.6;
    const ph = this.phase();
    return ph === 'wind' || ph === 'hold' ? 0.35 : ph === 'active' ? 0 : 0.5;
  }

  phase() {
    const T = atkTimes(this.atk), t = this.t;
    if (t < T.w) return 'wind';
    if (t < T.h) return 'hold';
    if (t < T.air) return 'air';
    if (t < T.act) return 'active';
    return t < T.end ? 'rec' : 'done';
  }

  // Pips stay for a moment after a chain ends, then fall away one at a time.
  updateChain(dt) {
    if (this.pips <= 0 || this.pipsHeld()) return;
    if (this.chainT > 0) { this.chainT -= dt; this.decayT = 0.25; return; }
    this.decayT -= dt;
    if (this.decayT <= 0) { this.pips--; this.decayT = 0.25; }
  }

  // A press that can't go: a dull click, and its slot on the action bar (2 dash, 3+ skills) flashes red and shakes
  // (ui/ui.js; the dash dial too: ui/dial.js). Sounds no more than once in a fifth of a second, and not twice
  // when the skill already said it.
  deny(i) {
    if (Sfx.since('deny') > 0.2 && G.time - (this.denied ? this.denied.t : -9) > 0.2) Sfx.play('deny');
    this.denied = { i, t: G.time };
  }
  skillMark() { return `${this.mp}|${this.state}|${this.t}|${Object.values(this.cd).join()}|${this.shadeN}|${G.projectiles.length}`; }

  // What the current state allows next (the cancel table in docs/plan/02-combat-and-skills.md).
  canAct(type) {
    if (this.state === 'move') return true;
    if (this.state === 'blink') return this.t >= BLINK.sink + 0.1;
    if (this.state === 'spin') return this.spin.out > CYCLONE.out * 0.5;
    if (this.state !== 'attack') return false;
    const a = this.atk, ph = this.phase(), T = atkTimes(a);
    const recK = ph === 'rec' ? (this.t - T.act) / a.rec : 0;
    if (this.kind === 'light') {
      if (type === 'smash') return ph === 'active' || ph === 'rec';
      if (type === 'light') return ph === 'rec' && recK >= 0.45;
      return ph === 'rec';
    }
    if (this.kind === 'skill' || this.kind === 'riposte') return ph === 'rec' && recK >= 0.5;
    return ph === 'rec' && recK >= (type === 'light' && tal('roll') ? TN.roll.at : 0.6) && type !== 'smash';
  }

  tryAct(type, mx, my, moving, slot) {
    if (type === 'dash') {
      if (this.dashN < 1 || this.dashGap > 0 || ['dash', 'rush', 'blink', 'knock'].includes(this.state)) return false;
      if (this.state === 'attack') {
        const ph = this.phase();
        if ((this.atk.leap || this.atk.through) && ph !== 'rec' && (ph !== 'wind' || this.atk.leap)) return false;
        if ((this.kind === 'smash' || this.kind === 'riposte') && ph === 'active') return false;
      }
      this.startDash(mx, my, moving);
      return true;
    }
    if (!this.canAct(type)) return false;
    if ((type === 'light' || type === 'smash') && this.riposte()) return true;
    if (type === 'light') {
      if (tal('roll') && this.state === 'attack' && this.kind === 'smash') this.pips = Math.max(this.pips, TN.roll.pips);
      if (this.pips >= chainMax()) this.pips = tal('unbroken') ? chainMax() - 1 : 0;   // (Unbroken Chain: the last light again)
      this.startAttack(this.nextLight(), 'light', moving);
      this.pips++; this.lightN = (this.lightN || 0) + 1;   // (Honed counts them)
      this.memLight();
      return true;
    }
    if (type === 'smash') {
      const { n, free } = this.nextSmash();
      this.spent = n; this.freeSwing = free;
      this.startAttack(smashFor(n), 'smash', moving);
      if (free) this.flourish = false; else this.pips = 0;
      this.lightN = (this.lightN || 0) + 2;   // (a heavy attack breaks Honed's count)
      return true;
    }
    if (type === 'skill') {
      // a press it can't use is swallowed, but says so: if nothing about him changed, it didn't go
      const was = this.skillMark();
      this.useSkill(slot, moving);
      if (this.skillMark() === was) this.deny(3 + slot);
      return true;
    }
    return false;
  }

  // ------------------------------------------------------------------ attacks

  startAttack(a, kind, moving) {
    this.state = 'attack'; this.t = 0; this.atk = a; this.kind = kind;
    // a counter is judged as it starts (boss/parts.js: lateCounter). A heavy attack that can't counter, thrown into a
    // blue flash, says so, since only the one after a single light attack can
    const flash = G.boss && bossBlue(G.boss);
    this.ctrAt = a.counter && flash ? G.simTime : -9; this.ctrOf = a.counter && flash ? G.boss : null;
    if (flash && kind === 'smash' && !a.counter && dist(this, G.boss) < 420) FX.text(this.x, this.y, 'NOT A COUNTER', '#9fc4f0', 13, 130);
    this.hitDone = false; this.struck = false; this.slashed = this.flung = false; this.atkAng = this.aim; this.ringT = -1;
    this.gest = null; this.brakeT = 0;
    this.chainT = 0; this.stepIn = null; this.leap = null; this.skidT = 0; this.from = null; this.route = null;
    // Where it takes him, from where the enemy he's going at really is (space/ground.js: Path): a step stops at striking
    // distance; a spin that travels goes through and out behind; some finishers slip round behind it, or land on it.
    const pos = POS.off ? null : a.pos || (a.leap ? 'onto' : a.move && !a.through ? 'through' : a.plant || a.proj || a === KNELL ? null : 'close');
    const T0 = atkTimes(a), foes = G.enemies.filter(e => e.team === 'foe');
    if (pos === 'through' || pos === 'behind' || (pos === 'onto' && !a.leap)) {
      const e = Path.target(this, this.aim, pos === 'through' ? (a.move || 0) + (a.range || 120) + 60 : 280, foes);
      if (e || pos === 'through') {
        const R = Path.plan(this, pos, this.aim, a.move || 0, e, a.range || a.aoe || 120, pos === 'through' ? (a.move || 0) * 2.5 + 160 : 300);
        // a spin goes in its active part; slipping round or onto it, while it winds up
        R.t0 = pos === 'through' ? T0.air : 0; R.t1 = pos === 'through' ? T0.act : T0.h;
        this.route = R;
        if (e) this.atkAng = angTo(this, e);
      }
    }
    if (pos === 'onto' && a.leap) this.ontoE = Path.target(this, this.aim, a.leap + 60, foes); else this.ontoE = null;
    // With no move key held, step toward the aim, to striking distance of an enemy there (never into it)
    if (pos === 'close' && !moving && !a.leap && !a.spin && a !== KNELL) {
      const e = Path.target(this, this.aim, (a.range || 100) + 140, foes, 0.6);
      if (e) {
        const R = Path.plan(this, 'close', this.aim, a.step || 40, e, a.range || 100, 150);
        R.t0 = 0; R.t1 = T0.act * 0.7; this.route = R; this.atkAng = angTo(this, e);
      }
    }
    if (!this.route && !moving && !a.leap && !a.spin && !a.proj && !a.plant && a !== KNELL) {
      let d = a.step || 40;
      const reach = a.range || 100;
      for (const e of G.enemies) {
        if (e.dead || e.state === 'corpse' || (e.z || 0) > 70) continue;
        const ed = dist(this, e) - e.r;
        if (ed > reach * 0.8 && ed < reach + 60 && Math.abs(angDiff(this.aim, angTo(this, e))) < 0.44) {
          d = Math.max(d, Math.min(140, ed - reach * 0.75));
        }
      }
      const T = atkTimes(a);
      this.stepIn = { d, dur: T.act };
    }
    if (a.leap) this.leap = { on: false, landed: false, fx: this.x, fy: this.y, tx: this.x, ty: this.y };
    for (const q of G.phantoms) if (q.follow) q.follow(a, kind);
  }

  updateAttack(dt) {
    const a = this.atk;
    this.t += dt * this.aspd * this.haste;
    const ph = this.phase(), T = atkTimes(a);
    if (a.plant) { if (ph === 'wind' && this.stepTo && !this.stepTo.dead) this.atkAng = angTo(this, this.stepTo); }
    else if (ph === 'wind' || ph === 'hold') this.atkAng = turnToward(this.atkAng, this.aim, WIND_TURN * dt);
    // the body whips round to the attack (180° in about 0.08 s) instead of snapping
    this.thU = turnToward(this.thU, this.atkAng, 40 * dt);

    // following the route its target gave it
    const R = this.route;
    if (R && this.t >= R.t0 && R.k !== 1) {
      const k = clamp((this.t - R.t0) / Math.max(0.01, R.t1 - R.t0), 0, 1), e = R.mode === 'close' ? 1 - (1 - k) * (1 - k) : smooth(k), q = Path.at(R, e);
      this.fvx += (q.x - this.x) / dt - this.vx - this.kx; this.fvy += (q.y - this.y) / dt - this.vy - this.ky;
      if (R.mode === 'behind' || R.mode === 'onto') { this.atkAng = k < 1 && R.mode === 'behind' ? Path.dir(R, e) : R.face; if (k >= 1) this.atkAng = R.e && !R.e.dead ? angTo(this, R.e) : R.face; }
      else if (R.mode === 'through' && k < 0.98) this.thU = turnToward(this.thU, Path.dir(R, e), 30 * dt);
      if (k >= 1) { R.k = 1; if (R.mode === 'through') { this.clearT = 0.25; this.clearAng = Path.dir(R, 1); } }
    }
    if (this.stepIn && this.t < this.stepIn.dur) {
      const k = this.t / this.stepIn.dur, v = this.stepIn.d / this.stepIn.dur * 2 * (1 - k);
      this.fvx += Math.cos(this.atkAng) * v; this.fvy += Math.sin(this.atkAng) * v;
    }
    if (a.move && ph === 'active' && !(R && R.mode === 'through')) {
      let v = a.move / a.active;
      if (a.through) v = Math.min(v * this.aspd * this.haste, (this.from ? Math.max(0, a.move - dist(this.from, this)) : a.move) / dt);   // Severance always goes as far
      this.fvx += Math.cos(this.atkAng) * v; this.fvy += Math.sin(this.atkAng) * v;
    }
    if (a.leap) this.updateLeap(ph, T);
    // (Feral Pounce: he springs back off what he mauled, in the recovery)
    if (a.back && ph === 'rec') {
      const k = (this.t - T.act) / a.back.dur;
      if (k < 1) { const v = a.back.d / a.back.dur * 2 * (1 - k); this.fvx -= Math.cos(this.atkAng) * v; this.fvy -= Math.sin(this.atkAng) * v; this.z = Math.sin(Math.PI * k) * a.back.h; } else this.z = 0;
    }
    if (a.hop) {
      const k = clamp((this.t - T.air) / (a.active + a.rec * 0.5), 0, 1);
      this.z = k > 0 ? Math.sin(Math.PI * k) * a.hop : this.settle(dt);
    } else if (!a.leap) this.z = this.settle(dt);
    if (!this.slashed && this.t >= T.air - this.lead(a)) {
      this.slashed = true;
      const S = SLASHES[a.id];
      if (a === VITAL) SkillFX.add('pierce', this.x, this.y, { ang: this.atkAng, z: 18, len: a.range, life: 0.28, cols: skfAir() });
      if (S) {
        FX.slash({ src: this, ang: this.atkAng, z: 38, r: (a.range || 120) * 0.85, ...slashCols(), ...S, sweep: (this.lead(a) + a.active * (a.spin ? 1 : 0.55)) / this.aspd });
        const q = this.atkAng + (S.thrust ? 0 : clamp(S.a1, -1.2, 1.2)), d = S.thrust ? 90 : 70;
        FX.bitBurst(this.x + Math.cos(q) * d, this.y + Math.sin(q) * d, 40 + this.z, S.big ? 12 : 5, { ang: this.atkAng - Math.sign(S.a0 || 0) * 0.9, spread: 0.5, speed: S.big ? 380 : 260, up: 160 });
      }
    }
    if (!this.struck && this.t >= T.air) {
      this.struck = true;
      if (a.through) { this.from = { x: this.x, y: this.y }; this.dashI = Math.max(this.dashI, a.active / this.aspd / this.haste + 0.06); Sfx.play('sever'); FX.dust(this.x, this.y, 10, this.atkAng + Math.PI, { speed: 240 }); } else if (this.kind === 'smash') Sfx.play('slashHeavy');
      else if (this.kind === 'riposte') Sfx.play('riposte');
      else if (a === VITAL) Sfx.play('vital');
      else if (a === KNELL || a === TRAP) Sfx.play('poke');
      else if (this.kind === 'light') Sfx.play('swing', a === PROWL ? 4 : a.id.charCodeAt(1) - 49);
      else if (a !== GRAVE && a !== OUTCRY) Sfx.play('skill');
    }
    if (!this.hitDone && this.t >= T.air + a.active * (a.hitAt || 0)) { this.hitDone = true; this.doHit(a); }
    if (this.ringT >= 0) { this.ringT -= dt; if (this.ringT < 0) this.doRing(a); }
    if (ph === 'done') this.endAttack();
  }

  // Comes down from a hop that another attack cut short.
  settle(dt) { return this.z < 0.5 ? 0 : chase(this.z, 0, 22, dt); }

  // How long before the damage the swing starts, so the blade is cutting through as the hit lands
  // (and that is the picture the hit-stop holds).
  lead(a) { const K = AP[a.id]; return K && K.lead ? K.lead : a.spin ? 0 : a.leap ? 0.07 : Math.min(0.045, a.wind * 0.5); }

  // A gesture outside combat: the hand raised to the dead, the sword pointed at a target.
  gesture(id, t, ang) {
    if (this.state !== 'move' || this.dead) return;
    this.gest = { id, t };
    if (ang !== undefined && Math.hypot(this.mv.x, this.mv.y) === 0) this.thU = ang;
  }

  get aloft() { return !!(this.leap && this.leap.on && !this.leap.landed); }

  // Leaps are committed but steered: the landing point follows the cursor until the apex.
  updateLeap(ph, T) {
    const L = this.leap, a = this.atk;
    const target = () => {
      const E = this.ontoE && !this.ontoE.dead ? this.ontoE : null, to = E || this.aimPt;
      const ang = angTo({ x: L.fx, y: L.fy }, to);
      const d = Math.min(a.leap, E ? Math.max(0, dist({ x: L.fx, y: L.fy }, E) - (E.r + this.r * 0.8 + POS.gap)) : dist({ x: L.fx, y: L.fy }, this.aimPt));
      L.tx = clamp(L.fx + Math.cos(ang) * d, 30, G.room.W - 30);
      L.ty = clamp(L.fy + Math.sin(ang) * d, 40, G.room.H - 30);
      if (Blocks.list.length) { const q = { x: L.tx, y: L.ty, r: this.r }; keepInRoom(q, 2); L.tx = q.x; L.ty = q.y; }
    };
    if (ph === 'wind' || ph === 'hold') { L.fx = this.x; L.fy = this.y; target(); return; }
    if (ph === 'air') {
      if (!L.on) { L.on = true; L.fx = this.x; L.fy = this.y; this.rig.squash(1.1); Sfx.play('dash'); FX.dust(this.x, this.y, 6, null, { speed: 120 }); }
      const k = (this.t - T.h) / a.air;
      let u = k;
      if (a.apex) u = k < 0.38 ? 0.5 * k / 0.38 : k < 0.62 ? 0.5 : 0.5 + 0.5 * (k - 0.62) / 0.38;
      if (u < 0.5) target();
      const e = smooth(u);
      this.x = lerp(L.fx, L.tx, e); this.y = lerp(L.fy, L.ty, e);
      this.z = Math.sin(Math.PI * u) * a.height;
      if (dist({ x: L.fx, y: L.fy }, { x: L.tx, y: L.ty }) > 5) this.atkAng = angTo({ x: L.fx, y: L.fy }, { x: L.tx, y: L.ty });
      return;
    }
    if (!L.landed) {
      L.landed = true;
      this.x = L.tx; this.y = L.ty; this.z = 0;
      this.rig.squash(0.85);
      FX.bitBurst(this.x, this.y, 4, 26, { speed: 420, up: 420, life: 0.7 });
    }
  }

  endAttack() {
    if (this.atk && this.atk.through) { this.clearT = 0.25; this.clearAng = this.atkAng; }
    const wasLight = this.kind === 'light';
    this.state = 'move'; this.z = 0; this.leap = null; this.stepIn = null;
    this.chainT = wasLight ? 0.35 : this.keepChain ? 1.4 : 0;   // (Oathbreaker can keep pips: player/gear.js)
    this.keepChain = false;
  }

  doHit(a) {
    if (a === KNELL) { this.toll(); return; }
    if (a === TRAP) { this.throwTrap(); return; }
    if (a === OUTCRY) return;                   // (its beam does the rest: boss/thole-shadow.js)
    if (a === GRAVE) { Grave.call(this); return; }
    if (a.proj) {
      this.throwRend(this.atkP * REND.mult * this.skillP);
      return;
    }
    const smash = this.kind === 'smash', skill = this.kind === 'skill';
    const dmg = this.kind === 'light' ? this.lightDmg(a.mult) * (chainLight(a) ? LIGHT_K * this.memLightK(a) : 1) : this.atkP * a.mult * (skill ? this.skillP : 1);
    if (a.through) { this.sever(a, dmg); return; }
    let first = null;
    const hit = e => { if (this.strike(e, dmg, a, skill)) { first = first || e; return true; } return false; };

    if (a.aoe) {
      this.z = 0;
      const shape = Shape.circle(this.x, this.y, a.aoe);
      if (a.wfin) this.wfinBefore(a, shape); else {
        FX.ring(this.x, this.y, 30, a.aoe, '#7fa0ff', 0.45, 14);
        FX.ring(this.x, this.y, 10, a.aoe * 0.7, '#ffffff', 0.3, 6);
        FX.crack(this.x, this.y, a.aoe * 0.8);
        FX.burst(this.x, this.y, 30, '#6f8cff', { speed: 560, life: 0.6, size: 11, up: 300, grav: 700 });
        FX.dust(this.x, this.y, 18, null, { speed: 320, size: 10, up: 120, life: 0.8 });
        Sfx.play('slam');
      }
      const hits = [];
      for (const e of G.enemies) if (!e.dead && (e.z || 0) <= 70 && Shape.hits(shape, e) && hit(e)) hits.push(e);
      this.strikeRoom(shape, a);
      if (a.ring) this.ringT = 0.12;
      if (a.wfin) this.wfinAfter(a, hits, shape, dmg);
      if (first) { this.landFinisher(a); this.aftercut(shape, dmg, a); this.bondFinisher(first, shape, dmg, a); }
      feel(a.tier, first);
      if (!first) { Cam.shake(10, 0.3); Cam.punch(0.03); }
      return;
    }
    const full = a.span >= TAU - 0.01;
    const shape = full ? Shape.circle(this.x, this.y, a.range) : Shape.cone(this.x, this.y, this.atkAng, a.span, a.range);
    if (a.wfin) this.wfinBefore(a, shape);
    const hits = [];
    for (const e of G.enemies) if (!e.dead && (e.z || 0) <= 70 && Shape.hits(shape, e) && hit(e)) hits.push(e);
    this.strikeRoom(shape, a, smash, this.kind !== 'light');
    if (a.wfin) this.wfinAfter(a, hits, shape, dmg);
    if (first && smash) { this.landFinisher(a); this.aftercut(shape, dmg, a); this.bondFinisher(first, shape, dmg, a); }   // (Aftercut: cones and spins too, not only the big slams)
    if (first && this.kind === 'riposte' && tal('rMirror')) G.projectiles.push(new Echo(shape, dmg * TN.mirror.k[gradeOf('vael')], { id: 'ECHO', back: true, stagger: a.stagger * TN.mirror.k[gradeOf('vael')], kb: 120, tier: 3 }, TN.mirror.delay));
    if (first) feel(a.tier, first);
  }

  // The true Gravebreaker's outward ring, a beat after the slam.
  doRing(a) {
    FX.ring(this.x, this.y, a.aoe, a.ring, '#b9ccff', 0.35, 10);
    const outer = Shape.circle(this.x, this.y, a.ring), inner = Shape.circle(this.x, this.y, a.aoe);
    let first = null;
    for (const e of G.enemies) {
      if (e.dead || (e.z || 0) > 70 || !Shape.hits(outer, e) || Shape.hits(inner, e)) continue;
      if (this.strike(e, this.atkP * a.mult * 0.4, { kb: 300, stagger: 6, tier: 3 })) first = first || e;
    }
    if (first) feel(3, first);
  }

  // One hit on one enemy, with the bonuses for crits, perfect dodges and where he is standing.
  strike(e, dmg, a, isSkill) {
    const slip = e.slipT > G.simTime, open = this.memOpen(a, isSkill), side = a.back || slip || open ? 'back' : this.sideOf(e), back = side === 'back';
    const light = this.kind === 'light' && !isSkill, fin = a.finisher || (this.kind === 'smash' && !isSkill && !!a.id), air = light && tal('launcher');
    const spot = tal('predator') ? this.spotOf(e) : null;
    let crit = Math.random() < this.crit + (back || (side === '' && tal('keen')) ? BACK.crit : 0);   // (Flank)
    if ((a.vital && back) || (spot && this.exposed(e, spot)) || open || this.memSure(a)) crit = true;
    if (air && e.state === 'air') dmg *= TN.launcher.dmg;
    if (back) dmg *= BACK.dmg;
    if (this.counterT > 0) { crit = true; dmg *= DODGE_BONUS; }
    if (crit) dmg *= CRIT;
    dmg *= this.gearDmg(e) * this.memDmg(e, a, isSkill, fin) * rand(0.93, 1.07);   // (memories: player/memories.js)
    const asp = this.aspectHit ? this.aspectHit(a, isSkill, fin, crit, dmg, 1) : [dmg, 1];   // (Aspects: shadows/aspects.js)
    dmg = asp[0];
    const owed = this.memDebt(fin, a);   // (Blood Debt)
    dmg += owed;
    const ang = angTo(this, e);
    const tier = a.tier || 1;
    this.finNow = fin && !isSkill;   // (for Sentence: data/talents.js)
    const res = e.takeHit(dmg, this, {
      ang, kb: a.kb || 110, crit, tier, launch: !!a.launch, armourToo: ['RISING', 'GH1', 'MH1'].includes(a.id) && tal('launcher'), hold: air ? TN.launcher.hold : 0, counter: !!a.counter, ctrAt: this.ctrAt, ctrOf: this.ctrOf, echo: !!a.echo, smash: fin ? a.id : null,
      stagger: (a.stagger || 1.5) * (side === 'front' ? HEAD.stagger : 1) * (a.vital && back ? 2 : 1) * (e.isBoss && ['RISING', 'GH1', 'MH1'].includes(a.id) && tal('launcher') ? TN.launcher.boss : 1) * (isSkill ? 1 : this.gearStagger(e, a)) * this.memStagger(fin && !isSkill) * asp[1],
    });
    this.finNow = false;
    if (!res) return false;
    if (res === 'block') { FX.text(e.x, e.y, Math.round(dmg * 0.15), 'rgba(160,170,190,0.8)', 12, e.r * 1.8 + 40); return true; }
    // (where it was struck: a long body says which part of it was nearest)
    const hp = e.hitPt ? e.hitPt(this) : null;
    if (SKF_HITS.has(a.id)) SkillFX.hit(a.id, hp ? hp.x : e.x - Math.cos(ang) * e.r * 0.7, hp ? hp.y : e.y - Math.sin(ang) * e.r * 0.7, hp ? hp.z : e.isBoss ? 70 : (e.z || 0) + 26 * (e.def ? e.def.s : 1), ang, e);
    if (slip) e.slipT = 0;
    this.memLanded(e, open);
    if (owed) this.memPaid(e, owed);
    if (this.kind === 'light' && !isSkill && !a.echo && !fin) this.bondLight(e);
    if (spot && !a.echo) this.stalk(e, spot);
    this.gearHit(e, dmg, a, fin, isSkill);
    this.memHit(e, dmg, a, fin, isSkill, crit);
    if (fin && e.dead && tal('reach')) this.reaper(e, ang);
    if (a.vital && back && crit && verIs('vital', 'A') && (this.vchain = (this.vchain || []).filter(t => G.simTime - t < 6)).length < 2) { this.vchain.push(G.simTime); this.cd.vital = 0; Sfx.play('slip'); this.chainFx(e); }   // (at most twice in 6 s)
    if (a.vital && !e.dead && verIs('vital', 'B')) G.projectiles.push(new Pin(e, this));
    if (!isSkill) this.mp = Math.min(this.maxMp, this.mp + (fin ? 6 : 3));
    Sfx.play('impact', { tier, crit, big: !!e.isBoss, type: e.type });
    const cz = hp ? hp.z : e.isBoss ? 70 : (e.z || 0) + 26 * (e.def ? e.def.s : 1);
    const cx = hp ? hp.x : e.x - Math.cos(ang) * e.r * 0.7, cy = hp ? hp.y : e.y - Math.sin(ang) * e.r * 0.7;
    const power = tier / 2 + (crit ? 0.5 : 0);
    FX.star(cx, cy, cz, power, ang);
    // a line of light across them, the way the blade went
    const S = SLASHES[a.id], up = S && S.tilt > 1 ? (S.a1 > S.a0 ? -1.2 : 1.2) : S && S.tilt < -0.5 ? -0.7 : 0.3;
    const slant = S && S.thrust || !S ? Math.atan2(Math.sin(ang) * TILT, Math.cos(ang)) : (Math.cos(ang) >= 0 ? up : Math.PI - up) + rand(-0.15, 0.15);
    FX.cut(cx, cy, cz, slant, (70 + tier * 30) * (e.isBoss ? 1.3 : 1), 2 + tier * 0.9, crit ? { c: '#ffd76a', dark: '#3a1606', life: 0.2 } : {});
    if (tier >= 3) FX.cut(cx, cy, cz, slant + 1.5, 60 + tier * 18, 2.4, { life: 0.12 });
    FX.bitBurst(cx, cy, cz, 3 + tier * 3, { ang, spread: 0.8, speed: 220 + tier * 70, up: 120 + tier * 60, ...(crit ? { cols: ['#ffffff', '#ffe08a', '#e07a20'] } : {}) });
    FX.burst(cx, cy, crit ? 10 : 4 + tier, crit ? '#ffd76a' : '#9fc0ff', { speed: crit ? 420 : 260 + tier * 30, z: cz, ang, spread: 0.7 });
    if (back) this.backMark(cx, cy, cz, slant, tier);
    // damage numbers stay, and stay small: gold for a crit, pale blue from behind
    FX.text(hp ? hp.x : e.x, hp ? hp.y : e.y, Math.round(dmg), crit ? '#ffd75a' : back ? '#8ff0ff' : 'rgba(235,242,255,0.92)', crit ? 19 : 14, hp ? hp.z + 30 : e.r * 1.8 + 40);
    if (e.isBoss) e.stutter = 0.06;
    return true;
  }

  // ------------------------------------------------------------------ dash and lunge

  startDash(mx, my, moving) {
    this.dashAng = moving ? Math.atan2(my, mx) : this.aim;
    this.state = 'dash'; this.dashT = 0; this.z = 0; this.leap = null; this.stepIn = null;
    this.dashI = DASH.iframes;
    this.dashN--; this.dashGap = DASH.gap;
    if (this.dashCd <= 0) this.dashCd = this.dashCdMax;   // (a second charge doesn't start it again)
    this.savedPips = this.pips;
    if (tal('unbroken')) this.chainT = 0.6; else { this.pips = 0; this.chainT = 0; }
    this.cutting = false; this.slipSet.clear(); this.cutSet.clear();
    if (tal('rWolf')) dashWolf(this);
    Sfx.play('dash');
    this.gest = null; this.brakeT = 0; this.ghostT = 0;
    FX.dust(this.x, this.y, 7, this.dashAng + Math.PI, { speed: 180 });
    // he tears away from where he stood
    const sa = Math.atan2(Math.sin(this.dashAng) * TILT, Math.cos(this.dashAng));
    for (let i = 0; i < 5; i++) FX.cut(this.x + Math.cos(this.dashAng) * rand(10, 70), this.y + Math.sin(this.dashAng) * rand(10, 70), 8 + i * 13, sa, rand(60, 130), 1.5, { life: rand(0.14, 0.24), drift: 30, c: '#2c6cff' });
    FX.bitBurst(this.x, this.y, 20, 10, { ang: this.dashAng + Math.PI, speed: 260, up: 180 });
    // worn wings shake off a few feathers, thrown back and up from his shoulders
    if (G.save && G.save.back === 'wing') FX.shed(this.x, this.y, this.dashAng);
  }

  updateDash(dt) {
    this.dashT += dt;
    this.fvx = Math.cos(this.dashAng) * DASH.speed;
    this.fvy = Math.sin(this.dashAng) * DASH.speed;
    this.thU = turnToward(this.thU, this.dashAng, 30 * dt);
    this.dashPast();
    if (this.dashT >= DASH.dur) {
      this.state = 'move';
      this.clearT = 0.2; this.clearAng = this.dashAng;
      this.dashDone();
      const carry = 420;
      this.vx = Math.cos(this.dashAng) * carry; this.vy = Math.sin(this.dashAng) * carry;
      const ml = Math.hypot(this.mv.x, this.mv.y);
      const keepRunning = ml > 0 && Math.abs(angDiff(this.dashAng, Math.atan2(this.mv.y, this.mv.x))) < 1;
      this.skidT = this.skidMax = keepRunning ? 0 : 0.18;
      if (!keepRunning) { Sfx.play('skid'); FX.dust(this.x, this.y, 6, this.dashAng, { speed: 160 }); }
    }
  }

  updateRush(dt) {
    if (this.t === 0) this.lungeFx();
    if (this.t === 0) FX.slash({ src: this, ang: this.atkAng, z: 42, ...slashCols(), thrust: true, w: 26, len: 190, sweep: LUNGE.dur * 0.6, life: 0.26 });
    this.t += dt;
    this.fvx = Math.cos(this.atkAng) * LUNGE.speed; this.fvy = Math.sin(this.atkAng) * LUNGE.speed;
    this.thU = turnToward(this.thU, this.atkAng, 40 * dt);
    for (const e of G.enemies) {
      if (e.dead || this.rushSet.has(e) || (e.z || 0) > 70) continue;
      if (dist(this, e) < e.r + 46) {
        this.rushSet.add(e);
        if (this.strike(e, this.atkP * LUNGE.mult * this.skillP, { kb: 260, stagger: LUNGE.stagger, tier: 3 }, true)) { feel(3, e); SkillFX.hit('LUNGE', e.x, e.y, e.isBoss ? 70 : 30, this.atkAng, e); }
      }
    }
    if (this.t >= LUNGE.dur) { this.state = 'move'; this.clearT = 0.25; this.clearAng = this.atkAng; this.chainT = 0.6; this.vx = Math.cos(this.atkAng) * 300; this.vy = Math.sin(this.atkAng) * 300; }
  }

  usePotion() {
    if (this.potions <= 0 || this.hp >= this.maxHp) return;
    this.potions--;
    const heal = this.maxHp * (hasMem('dose') ? MEM.dose.heal : 0.4);   // (Double Dose)
    this.hp = Math.min(this.maxHp, this.hp + heal);
    if (G.boss) G.run.potions++;
    if (G.boss && G.boss.onPotion) G.boss.onPotion(this);   // (a boss that notices: boss/ashfang-red.js)
    this.memPotion();
    Sfx.play('potion');
    FX.burst(this.x, this.y, 16, '#5cff9a', { speed: 160, up: 260, life: 0.8 });
    FX.text(this.x, this.y, '+' + Math.round(heal), '#5cff9a', 22, 110);
  }

  // ------------------------------------------------------------------ being hit

  takeHit(dmg, src, opts = {}) {
    if (this.dead) return null;
    if (this.state === 'dash' && this.dashT < DASH.perfect * this.memPerfectK() && !opts.hazard && this.perfectLock <= 0) {
      this.perfectDodge(src, opts);
      return 'dodge';
    }
    if (this.dashI > 0) return opts.hazard ? null : 'dodge';
    if (this.iframes > 0) return null;
    if (G.lab && G.lab.god) dmg = 0;
    dmg *= this.memTaken(src) * Enrage.hurt(src);   // (Falter, Braced, Grudge: player/memories.js)
    const left = this.bondGuard(dmg, src, opts);
    if (left === null) return 'dodge';
    const kept = this.gearGuard(left, src, opts);
    dmg = kept.dmg;
    this.hp -= dmg; this.tempo = 0;
    this.memHurt(dmg);
    this.iframes = 0.5; this.hurtFlash = 0.25;
    // how hard it landed, 0.5 to 1 (a quarter of his health or more is the most): a freeze on the blow and red
    // at the screen's edges (game.js), longer and redder the harder (a hazard's tick gets neither)
    this.hurtK = clamp(dmg / this.maxHp * 4, 0.5, 1);
    if (!opts.hazard && dmg > 0) G.hitstop = Math.max(G.hitstop, 0.035 + 0.075 * (this.hurtK - 0.5) * 2);
    this.rig.flinch = 1;
    if (G.boss) G.run.hits++;
    const a = src ? angTo(src, this) : 0, shove = opts.shove ?? 380;   // (shove: 0 is no push at all)
    if (!kept.firm && src) { this.kx = Math.cos(a) * shove; this.ky = Math.sin(a) * shove; }
    this.hurtFwd = !!src && Math.cos(angDiff(this.thU, a)) > 0.25;   // struck from behind
    FX.bitBurst(this.x, this.y, 50, 12, { ang: a, speed: 300, cols: ['#ffffff', '#ff6a4a', '#8c1020'] });
    Sfx.play('hurt'); Cam.shake(src ? 6 : 10, 0.3);
    if (src) Cam.kick(a, 4 + 6 * this.hurtK);   // (the view is knocked the way he is)
    FX.burst(this.x, this.y, 12, '#ff5a4a', { z: 50 });
    FX.text(this.x, this.y, '-' + Math.round(dmg), '#ff6a5a', 16, 110);
    if (this.hp <= 0 && !this.bondStay()) { this.hp = 0; this.dead = true; this.deadT = 0; this.state = 'dead'; this.z = 0; onPlayerDeath(); }
    else if (!kept.firm && src) this.knockFrom(a, shove, opts);
    return 'hit';
  }

  // How hard a hit throws him (KNOCK): reeling back, or knocked down
  knockFrom(a, shove, opts) {
    if (this.wrap || ['blink', 'rush', 'knock'].includes(this.state) || opts.down === false || (opts.hazard && !opts.down)) return;
    const down = opts.down || shove >= KNOCK.down;
    if (down && this.kdGuard > 0) { FX.ring(this.x, this.y, 8, 46, '#e8d8a8', 0.25, 3); return; }   // (just got up: it only pushes)
    if (!down && shove < KNOCK.reel) return;
    if (this.state === 'attack') this.endAttack();
    this.state = 'knock'; this.t = 0; this.buf = null; this.leap = null; this.stepIn = null; this.z = 0;
    this.pips = 0; this.chainT = 0;
    const back = this.hurtFwd;
    if (!down) { this.kn = { down: false, a, back, T: KNOCK.reelT }; this.kx *= 1.25; this.ky *= 1.25; return; }
    // thrown: further and higher the harder the hit. He goes over sideways on the screen, so he faces across it: on
    // his back he faces the hit (his head goes the way he flies), on his front he faces the way he flies.
    let view = back ? a : a + Math.PI;
    // (nearly side on: turned more toward or away from the camera, his arms and legs on the floor point into the
    // screen and he reads as a heap)
    { const sx = Math.sign(Math.cos(view)) || (Math.cos(this.thU) < 0 ? -1 : 1), off = clamp(Math.atan2(Math.sin(view), Math.abs(Math.cos(view))), -0.35, 0.35);
      view = sx > 0 ? off : Math.PI - off; }
    const d = clamp(shove * 0.3, 130, 300), T = clamp(0.36 + shove * 0.00024, 0.48, 0.66);
    this.kn = { down: true, a, back, T, view, sg: (back ? 1 : -1) * Math.sign(Math.cos(view)), spin: shove >= KNOCK.spin ? 1 : 0,
      H: clamp(shove * 0.06, 34, 62), v: d * 0.8 / T, lyT: 0, upAt: 0, fell: false, hit2: false, held: true };
    this.kx = this.ky = 0;
    this.iframes = Math.max(this.iframes, 0.3);
  }
  // Sure Footing (data/talents.js) and Steady Legs (data/memories.js): STEADY lasts this many times longer, and the
  // quick get-up's cooldown is this many times shorter
  kdGuardK() { return 1 + footingK() + (hasDeal('legs') ? DEAL.legs : 0); }
  upCdMax() { return KNOCK.cd / this.kdGuardK(); }
  // On the floor, waiting to get up (not still flying or bouncing)
  kdLying() { const K = this.kn; return this.state === 'knock' && !!K && K.down && K.hit2 && !K.upAt; }

  updateKnock(dt, moving) {
    const K = this.kn, t = this.t += dt;
    if (!K.down) { if (t >= K.T) this.state = 'move'; return; }
    this.iframes = Math.max(this.iframes, 0.3);
    if (t >= 0.06 && !(K.spring && K.spring.turned)) this.thU = K.view;
    let fv = 0, fa = K.a;
    if (t < K.T) {
      const u = t / K.T; this.z = 4 * K.H * u * (1 - u); fv = K.v;
      if (Math.random() < dt * 14) FX.dust(this.x, this.y, 1, K.a + Math.PI, { speed: 40, size: 4, life: 0.3 });
    } else if (t < K.T + KNOCK.bounce) {
      if (!K.fell) {
        K.fell = true;
        Sfx.play('thud', 0.9); Cam.shake(7, 0.22);
        FX.dust(this.x, this.y, 14, K.a, { speed: 190, size: 9 });
        FX.dust(this.x, this.y, 8, null, { speed: 90, size: 7 });
        FX.bitBurst(this.x, this.y, 4, 10, { speed: 160, up: 180 });
      }
      const u = (t - K.T) / KNOCK.bounce; this.z = 4 * K.H * 0.22 * u * (1 - u); fv = K.v * 0.45;
    } else if (K.spring) {
      // GET UP (like Lost Ark's Stand Up): his hands push him up off the floor onto hands and feet, and from there
      // he springs on and up onto his feet in one go (GU has the timings)
      const S = K.spring, u = t - S.at, ca = Math.cos(S.ang), sa = Math.sin(S.ang), sk = Math.atan2(sa * TILT, ca);
      const hands = (n, sp) => { for (const k of [-1, 1]) FX.dust(this.x + Math.cos(K.view + k * 0.9) * 14, this.y + Math.sin(K.view + k * 0.9) * 14, n, null, { speed: sp, size: 5, life: 0.35 }); };
      if (!S.plant) { S.plant = true; Sfx.play('thud', 0.25); hands(2, 40); }
      if (u >= GU.push && !S.push) {
        // the shove: dust squeezed out from under his hands, a small ring
        S.push = true; Sfx.play('thud', 0.45); hands(4, 90);
        FX.ring(this.x, this.y, 6, 36, '#cfe2ff', 0.24, 3);
      }
      if (u >= GU.set && !S.jump) {
        // the spring off his set feet: a brighter ring, dust and grit kicked back, a few streaks
        S.jump = true; Sfx.play('dash', 0.75); Cam.shake(3, 0.12);
        FX.ring(this.x, this.y, 6, 52, '#e8f2ff', 0.28, 4);
        FX.dust(this.x, this.y, 12, S.ang + Math.PI, { speed: 200, size: 7 });
        FX.bitBurst(this.x, this.y, 4, 10, { ang: S.ang + Math.PI, speed: 220, up: 140 });
        for (let i = 0; i < 3; i++) FX.cut(this.x + ca * rand(10, 40), this.y + sa * rand(10, 40), 10 + i * 10, sk, rand(40, 80), 1.5, { life: rand(0.12, 0.2), drift: 30, c: '#2c6cff' });
      }
      // only the hop leaves the floor, and only a little; the speed builds through the shove and peaks in the hop
      this.z = u > GU.set && u < GU.land ? GU.h * Math.sin(Math.PI * (u - GU.set) / (GU.land - GU.set)) : 0;
      const e = clamp((u - GU.push + 0.04) / (GU.land + 0.1 - GU.push + 0.04), 0, 1);
      fa = S.ang; fv = GU.d * 12 * e * e * (1 - e) / (GU.land + 0.1 - GU.push + 0.04);
      if (u > GU.push && u < GU.set && Math.random() < dt * 20) FX.dust(this.x, this.y, 1, S.ang + Math.PI, { speed: 50, size: 4, life: 0.3 });
      if (u >= GU.land && !S.landed) {
        // landing on his feet: a skid of dust out ahead, a low ring
        S.landed = true; Sfx.play('skid', 0.55); Cam.shake(2, 0.08);
        FX.dust(this.x, this.y, 9, S.ang, { speed: 160, size: 7 }); FX.ring(this.x, this.y, 6, 32, '#8a8fa8', 0.22, 3);
        if (this.rig.squash) this.rig.squash(1.08);
      }
      if (u >= GU.land && u < GU.land + 0.12 && Math.random() < dt * 40) FX.dust(this.x, this.y, 1, S.ang + Math.PI, { speed: 90, size: 5 });
      if (u >= GU.end) {
        this.state = 'move'; this.z = 0; this.kn = null;
        this.kdGuard = KNOCK.guard * this.kdGuardK();
        this.iframes = Math.max(this.iframes, 0.3); this.upEndT = G.time;
        this.vx = ca * 90; this.vy = sa * 90;
        return;
      }
    } else if (!K.upAt) {
      if (!K.hit2) { K.hit2 = true; Sfx.play('thud', 0.55); FX.dust(this.x, this.y, 9, K.a, { speed: 130, size: 7 }); }
      this.z = 0; K.lyT += dt;
      fv = K.v * 0.45 * Math.max(0, 1 - K.lyT / 0.22);
      if (fv > 50 && Math.random() < dt * 40) FX.dust(this.x - Math.cos(K.a) * 14, this.y - Math.sin(K.a) * 14, 1, K.a + Math.PI, { speed: 80, size: 5 });
      // he gets up by himself after a while; SPACE (GET UP, on a cooldown) has him leap up to the side at once. If it
      // isn't ready, it says how long. (a press is kept until he can act on it)
      if (this.buf && this.buf.type === 'dash') K.want = true;
      if (K.want && K.lyT >= KNOCK.lieMin) {
        K.want = false;
        if (this.upCd > 0) this.upNoteT = G.simTime;
        else this.sideUp(t, moving, Math.PI / 2, clonePose(K.back ? PP.flatB : PP.flat));
      }
      if (!K.spring && K.lyT >= KNOCK.lie) { K.upAt = t; FX.dust(this.x, this.y, 6, null, { speed: 90, size: 6 }); }
    } else {
      // getting up by himself: SPACE early on still leaps him up to the side, from however far up he is
      const u = (t - K.upAt) / KNOCK.up;
      if (this.buf && this.buf.type === 'dash' && u < 0.35) {
        this.buf = null;
        if (this.upCd > 0) this.upNoteT = G.simTime;
        else { const r0 = Math.abs(this.kdRoll()), p0 = this.knockPose(); this.sideUp(t, moving, r0, p0); K.upAt = 0; return; }
      }
      if (u >= 1) {
        this.state = 'move'; this.z = 0; this.kn = null;
        this.kdGuard = KNOCK.guard * this.kdGuardK();
        this.iframes = Math.max(this.iframes, 0.25); this.upEndT = G.time;   // (a moment's grace, without the flicker)
        return;
      }
    }
    this.buf = null;
    this.fvx = Math.cos(fa) * fv; this.fvy = Math.sin(fa) * fv;
  }
  // GET UP starts: from how far over he is (r0) and the pose he is in. He springs the way you hold, or toward the
  // cursor (as a dash does); still facing the way he lay, so the landing takes his left or right
  sideUp(t, moving, r0, p0) {
    const K = this.kn;
    this.upCd = this.upCdMax();
    const ang = moving ? Math.atan2(this.mv.y, this.mv.x) : this.aim;
    K.spring = { at: t, ang, side: Math.sin(ang - K.view) < 0 ? -1 : 1, r0, p0 };
  }
  // Dying, he topples over onto his face, his head the way he faces (his own body, turned: see kdRoll)
  deadRoll() {
    const t = this.deadT;
    if (t < DEATH.fall) return 0;
    return (Math.cos(this.thU) < 0 ? -1 : 1) * Math.PI / 2 * Math.pow(Math.min(1, (t - DEATH.fall) / (DEATH.lie - DEATH.fall)), 1.6);
  }
  // How far over his body is turned (radians, + clockwise on the screen)
  kdRoll() {
    const K = this.kn, t = this.t, Q = Math.PI / 2;
    if (this.state !== 'knock' || !K || !K.down || t < 0.06) return 0;
    let r, lean = 0;
    if (t < K.T) r = (Q - 0.7 + K.spin * TAU) * (1 - Math.pow(1 - (t - 0.06) / (K.T - 0.06), 1.7));   // (his flung pose already leans back the rest of the way)
    else if (t < K.T + KNOCK.bounce) r = Q - 0.34 * Math.sin(Math.PI * (t - K.T) / KNOCK.bounce);   // (the bounce lifts his shoulders)
    else if (K.spring) {
      // one turn from the floor to upright: the poses carry the push-up and the crouch, the turn only rights him
      const u = t - K.spring.at, r0 = K.spring.r0;
      r = r0 * (1 - smooth(clamp(u / (GU.set + 0.1), 0, 1)));
      lean = 0.16 * Math.cos(K.spring.ang) * Math.sin(Math.PI * clamp((u - GU.set) / (GU.land - GU.set), 0, 1));
    }
    else if (!K.upAt) r = Q;
    else {
      // rocking up: one eased turn from flat to upright, slow off the floor, quickest half-way, settling as he stands
      const x = clamp((t - K.upAt) / KNOCK.up / 0.82, 0, 1);
      r = Q * (1 - x * x * x * (x * (x * 6 - 15) + 10));
    }
    return r * K.sg + lean;
  }
  knockPose() {
    const K = this.kn, t = this.t;
    if (!K.down) return mixPose(K.back ? PP.reelB : PP.reel, PP.guard, smooth(clamp((t - K.T * 0.55) / (K.T * 0.45), 0, 1)));
    if (t < 0.06) return clonePose(K.back ? PP.hurtB : PP.hurt);
    if (t < K.T) {
      // flung: arms and legs thrash as he goes over
      const p = clonePose(K.back ? PP.thrownB : PP.thrown), w = t * 24;
      p.hR.u += Math.sin(w) * 12; p.hR.f += Math.cos(w * 0.8) * 8; p.hL.u += Math.cos(w * 1.1) * 12; p.hL.f -= Math.sin(w * 0.9) * 8;
      if (p.st) { p.st = { ...p.st, L: { ...p.st.L, f: p.st.L.f + Math.sin(w * 0.7) * 4, u: p.st.L.u + Math.max(0, Math.sin(w)) * 3 }, R: { ...p.st.R, f: p.st.R.f - Math.sin(w * 0.7) * 4 } }; }
      return p;
    }
    if (K.spring) {
      // GET UP: a push-up on straight arms (face down) or sitting up on his hands (on his back); up onto hands and
      // feet, knees under him (or feet drawn in); a crouch with his feet set; the hop; landing; back to his guard
      const S = K.spring, u = t - S.at, e = v => smooth(clamp(v, 0, 1)), sd = q => S.side > 0 ? q : sidePose(q);
      let p = mixPose(S.p0, K.back ? PP.pushUpF : PP.sitB, e(u / GU.push));
      p = mixPose(p, K.back ? PP.crawlF : PP.tuckB, e((u - GU.push) / (GU.crawl - GU.push)));
      p = mixPose(p, sd(PP.crouch3), e((u - GU.crawl + 0.02) / (GU.set - GU.crawl + 0.02)));
      p = mixPose(p, sd(PP.sideLeap), e((u - GU.set) / 0.1));
      p = mixPose(p, sd(PP.sideLand), e((u - GU.land + 0.06) / 0.08));
      return mixPose(p, PP.guard, e((u - GU.land - 0.02) / (GU.end - GU.land - 0.02)));
    }
    if (!K.upAt) {
      const p = clonePose(K.back ? PP.flatB : PP.flat);
      if (t < K.T + KNOCK.bounce) { const b = Math.sin(Math.PI * (t - K.T) / KNOCK.bounce); p.hR.u += b * 14; p.hL.u += b * 16; }
      else { const br = Math.sin(K.lyT * 5) * 1.2; p.hR.u += br; p.hL.u += br; }   // (breathing)
      return p;
    }
    const u = (t - K.upAt) / KNOCK.up;
    // curling (or pushing up), onto one knee, back to his guard: each starts before the last has finished, so he
    // never stops between them
    const e = v => smooth(clamp(v, 0, 1));
    const lie = K.back ? PP.flatB : PP.flat;
    let p = mixPose(lie, K.back ? PP.pushB : PP.curl, e(u / 0.36));
    p = mixPose(p, PP.kneel, e((u - 0.22) / 0.4));
    // (the sword comes round on its own slower curve, from where it fell to planted, so it never whips across)
    const b = e((u - 0.04) / 0.6);
    p.bYaw = lie.bYaw + (PP.kneel.bYaw - lie.bYaw) * b; p.bPitch = lie.bPitch + (PP.kneel.bPitch - lie.bPitch) * b;
    return mixPose(p, PP.guard, e((u - 0.6) / 0.4));
  }

  perfectDodge(src, opts) {
    this.perfectLock = 0.6;
    this.dashI = Math.max(this.dashI, 0.4);
    this.counterT = 1.8; this.perfectAt = G.simTime;
    this.pips = Math.max(this.pips, this.savedPips); this.chainT = 1.4;   // a perfect dodge keeps the chain
    this.dashN = Math.min(dashMax(), this.dashN + 1);                     // and gives back the charge it used
    this.mp = Math.min(this.maxMp, this.mp + 10);
    G.slowT = 0.75;
    if (G.boss) G.run.perfects++;
    this.gainAuth(AUTH.dodge);
    this.armStep(src);
    this.bondDodge(src);
    this.dodgeTalents();
    this.gearDodge(src);
    Sfx.play('perfect');
    // shown by the slow motion, the ring and a bright afterimage, not a word
    FX.ring(this.x, this.y, 10, 130, '#7fe0ff', 0.5, 8);
    FX.ring(this.x, this.y, 4, 70, '#ffffff', 0.25, 4);
    this.rig.wantGhost = true;
    if (src && src.onPerfectDodged) src.onPerfectDodged(opts || {});
  }

  // ------------------------------------------------------------------ animation

  // The katana at rest: his sword hand goes across to the hilt at his left hip, and the blade lies in its scabbard.
  hilted(p, k = this.sheathAmt || 0) {
    if (k <= 0) return p;
    const H = PP.hilt;
    p.hR = { f: lerp(p.hR.f, H.hR.f, k), s: lerp(p.hR.s, H.hR.s, k), u: lerp(p.hR.u, H.hR.u, k) };
    p.bYaw = lerp(p.bYaw, H.bYaw, k); p.bPitch = lerp(p.bPitch, H.bPitch, k);
    return p;
  }
  computePose() {
    // (how much of the blade is in the scabbard, for the drawing: all of it at rest, none once it is drawn)
    this.sheathK = this.sheathAmt || 0;
    if (this.state === 'dash') return this.cutting ? clonePose(PP.rush) : this.hilted(clonePose(PP.dash));
    if (this.state === 'rush') return clonePose(PP.rush);
    if (this.state === 'blink') return this.blinkPose();
    if (this.state === 'knock') return this.knockPose();
    const sp = Math.hypot(this.vx, this.vy);
    const runK = smooth(clamp(sp / RUN_SPEED, 0, 1));
    const sprK = smooth(clamp((sp - RUN_SPEED) / (RUN_SPEED * (SPRINT.k - 1)), 0, 1));
    const base = sprK > 0 ? mixPose(mixPose(PP.guard, PP.run, runK), PP.sprint, sprK) : mixPose(PP.guard, PP.run, runK);
    // Arms swing against the legs: the left hand is back when the left foot is forward. The sword
    // hand swings less because it carries the blade. (Sprinting, the free arm pumps hard.)
    const R = this.rig, g = Math.cos(TAU * R.phase), a = R.amp * (1 + sprK * 0.7);
    base.hL.f -= g * 11 * a; base.hL.u += Math.max(0, -g) * 5 * a; base.hL.s -= Math.max(0, -g) * 2 * a;
    base.hR.f += g * 5 * a; base.hR.u += Math.max(0, g) * 3 * a;
    base.bPitch += g * 0.06 * a;
    base.leanF += this.accLean;
    this.hilted(base);
    if (this.state === 'attack') return this.attackPose(base);
    if (this.state === 'spin') return this.spinPose(base);
    if (this.state === 'pair') return this.pairPose(base);
    if (this.skidT > 0) return mixPose(base, PP.skid, smooth(clamp(this.skidT / this.skidMax * 1.6, 0, 1)));
    // these never stop him moving; on the run only his upper body plays them
    const still = Math.hypot(this.mv.x, this.mv.y) === 0 || G.lockInput;
    const over = (P, k) => { const p = mixPose(base, P, k); p.feet = null; p.k = P.k; if (!still) p.st = null; return p; };
    if (this.hurtFlash > 0) return over(this.hurtFwd ? PP.hurtB : PP.hurt, smooth(clamp(this.hurtFlash / 0.14, 0, 1)));
    if (this.gest) return over(PP[this.gest.id], smooth(clamp(this.gest.t / 0.18, 0, 1)));
    if (still && [...G.souls, ...G.pools, ...((G.room && G.room.picks) || [])].some(q => q.hold > 0)) return clonePose(PP.call);
    if (still && this.brakeT > 0) return over(PP.brake, smooth(clamp(this.brakeT / 0.13, 0, 1)));
    return base;
  }

  // G (gather, snapped into and held) → A (in the air) → S (the strike, from a moment before the
  // damage) → F (follow-through: overshoots, holds) → E (if it has one) → guard
  attackPose(base) {
    const a = this.atk, K = AP[a.id], T = atkTimes(a), t = this.t, go = T.air - this.lead(a);
    // (K.strikeT: a quick release however long the attack's active time; K.holdF: then it holds the follow-through,
    // braced and shaking by K.shake, until the active time ends, as a beam does)
    const strike = K.strikeT || (T.air - go) + a.active * (a.spin ? 1 : 0.55), done = go + strike;
    let p;
    if (t < go && (!a.air || t < T.h)) {
      // the rig chases this pose, so it arrives fast; then it keeps sinking a little, never frozen
      // (K.G2: a long wind-up that keeps rising, from G to G2, instead of holding one pose; K.strain: it shakes at the top)
      p = K.G2 ? mixPose(K.G, K.G2, Math.pow(clamp(t / (T.h || go), 0, 1), 0.75)) : mixPose(base, K.G, 1 + 0.12 * smooth(clamp(t / go, 0, 1)));
      p.k = this.kind === 'light' ? 2.6 : 2.1; p.feet = null;
      if (this.kind === 'smash' || (K.strain && t > T.w * 0.6)) { const s = K.strain || 0.8; p.hR.u += rand(-s, s); p.hR.s += rand(-s, s); p.hL.u = p.hR.u - 2; }   // strain
    } else if (t < go) {
      p = mixPose(K.G, K.A, easeOut(clamp((t - T.h) / a.air * 2.6, 0, 1))); p.k = 1.8;
    } else if (K.flurry && t >= T.air && t < T.act) {
      // too fast to follow: a different cut every few hundredths of a second
      p = clonePose(K.flurry[Math.floor((t - T.air) / (K.flurryT || 0.07)) % K.flurry.length]); p.k = 7; p.feet = null;
    } else if (t < done) {
      const k = (t - go) / strike;
      // (K.mid: a pose the blade passes through on the way down, so a chop is seen to travel; it speeds up as it falls)
      if (K.mid) { const e = Math.pow(k, 1.5); p = e < 0.45 ? mixPose(K.G2 || K.G, K.mid, e / 0.45) : mixPose(K.mid, K.S, (e - 0.45) / 0.55); } else
      p = mixPose(K.A || K.G, K.S, smooth(k));
      p.k = 5;
      if (K.S.feet) p.feet = clonePose(K.S).feet;   // feet placed for the whole strike (the spin pivots)
      if (a.spin) p.spin = -TAU * smooth((t - T.air) / a.active);
    } else if (K.holdF && t < T.act) {
      p = mixPose(K.S, K.F, easeOut(clamp((t - done) / 0.18, 0, 1))); p.k = 3;
      const s = K.shake || 0, dx = rand(-s, s), du = rand(-s, s);
      for (const h of [p.hR, p.hL]) { h.f += dx; h.u += du; }
      p.leanF += Math.sin(t * 37) * s * 0.012;
    } else if (K.holdF) {
      p = mixPose(K.F, base, smooth(clamp((t - T.act) / (T.end - T.act), 0, 1))); p.k = 1.4;
    } else {
      const k = clamp((t - done) / (T.end - done), 0, 1);
      const held = K.E ? 0.46 : 0.55, u = (k - held) / (1 - held);
      // (a blade that is sheathed: how far in it is, for the drawing. It comes out again as he straightens up)
      if (K.sheathe) this.sheathK = this.sheathAmt = Math.max(u < 0 ? smooth(clamp((t - T.act) / (a.storm ? a.storm.sheathe : 0.3), 0, 1)) : wears('katana') ? 1 : 1 - smooth(clamp(u / 0.6, 0, 1)), 0);
      if (u < 0) {
        // the weight behind a blow carries him further than he meant to go, and back
        const over = this.kind === 'light' ? 0.15 : 0.35;
        p = mixPose(K.S, K.F, easeOut(Math.min(1, k / 0.22)) + over * Math.sin(Math.PI * Math.min(1, k / 0.36)) + 0.12 * k); p.k = 2.4;
      } else {
        p = !K.E ? mixPose(K.F, base, smooth(u)) : u < 0.5 ? mixPose(K.F, K.E, smooth(u / 0.5)) : mixPose(K.E, base, smooth((u - 0.5) / 0.5));
        p.k = K.E ? 1.6 : 1.2;
        // the blade goes right over at his side (the rig takes the whole turns off afterwards)
        if (K.wheel) { p.bPitch = lerp(K.F.bPitch, base.bPitch - TAU * K.wheel, smooth(Math.min(1, u / 0.9))); p.k = 2; }
      }
    }
    // the legs keep walking under light attacks, and while a finisher is gathered on the move
    const moving = Math.hypot(this.mv.x, this.mv.y) > 0;
    if (!K.S.feet && this.kind !== 'smash') p.feet = null;
    if (moving && (this.kind !== 'smash' || t < go) && !a.leap) p.st = null;
    return p;
  }

  sampleSmear() {
    const J = this.rig.J, now = G.simTime;
    let on = this.state === 'rush' || (this.state === 'dash' && this.cutting) || (this.state === 'spin' && !this.spin.out);
    if (this.state === 'attack') {
      const ph = this.phase(), T = atkTimes(this.atk);
      on = ph === 'active' || (ph === 'rec' && this.t - T.act < this.atk.rec * 0.4);
    }
    if (on) {
      const b = hunterBlade(J), k = rand(0.1, 1);   // the drawn sword, not the rig's
      this.smear.push({ ...b, t: now });
      // soul fire sheds off the blade
      if (Math.random() < 0.3) {
        FX.spark(lerp(b.inner.x, b.tip.x, k), lerp(b.inner.y, b.tip.y, k), {
          z: lerp(b.inner.u, b.tip.u, k), vx: rand(-25, 25), vy: rand(-25, 25), vz: rand(30, 90),
          life: rand(0.2, 0.45), size: rand(3, 6), color: Math.random() < 0.5 ? '#5fe2ff' : '#2c6cff',
        });
      }
    }
    while (this.smear.length && now - this.smear[0].t > 0.11) this.smear.shift();
  }

  // ------------------------------------------------------------------ drawing

  drawGround(ctx) {
    this.drawSlips(ctx);
    this.drawGearGround(ctx);
    // where a leap will land
    if (this.leap && !this.leap.landed) {
      const L = this.leap, a = this.atk;
      const P = PixLayer.begin(ctx);
      markDashes(P, shapePts(Shape.circle(L.tx, L.ty, a.aoe)), packRGB(140, 180, 255, 190), 4);
      P.end();
    }
  }

  draw(ctx, alpha = 1) {
    const J = this.rig.lerpJ(alpha);
    if (!J) return;
    if (this.counterT > 0 && !this.dead) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      glow(ctx, scrX(J.chest.x, J.chest.y), scrY(J.root.x, J.root.y, this.z + 34), 50, '#4fb8ff', 0.3);
      ctx.restore();
    }
    this.drawSuns(ctx);
    const blink = !this.dead && this.state !== 'knock' && G.time - this.upEndT > 0.4 && this.iframes > 0 && this.dashI <= 0 && Math.floor(G.time * 30) % 2 === 0;
    const coil = this.state === 'attack' && !this.slashed && this.atk.wind >= 0.14;
    const act = !this.dead && (this.state !== 'move' || this.skidT > 0);
    renderBiped(ctx, J, gearStyle(), { rig: this.rig, act, coil, swing: !this.dead && this.state === 'attack', cue: this.state === 'attack' ? this.atk.id + this.phase() + this.slashed : this.state === 'blink' ? 'blink' + (this.t > BLINK.sink + 0.08) : this.state + (this.cutting ? 'cut' : ''), roll: this.dead ? this.deadRoll() : this.kdRoll(), jolt: G.hitstop > 0 && this.hurtFlash > 0 ? 1 : 0, alpha: blink ? 0.45 : this.unseenT > 0 ? 0.6 : 1, ghost: this.rig.wantGhost, ...this.lit });
    this.rig.wantGhost = false;
  }

  drawFront(ctx) {
    SkillFX.over(ctx);
    if (!Depth.after) drawSmear(ctx, this.smear, gearStyle(), G.simTime);   // (in the game it's drawn just in front of him, among the others: jobs.js)
  }
}

// Umbral Rend: a piercing crescent. o: returns (it comes back to him), step (he steps to the first
// enemy it hits), skip (an enemy it passes by), and its own speed, life, stagger and colours.
class Rend {
  constructor(x, y, ang, dmg, o = {}) {
    this.x = x; this.y = y; this.ang = ang; this.dmg = dmg;
    this.o = { speed: REND.speed, life: REND.life, stagger: REND.stagger, cols: ['#0b0626', '#6a48e0', '#b49cff', '#ffffff'], glow: '#6a4cff', ...o };
    this.life = this.o.life; this.hit = new Set(o.skip ? [o.skip] : []); this.dead = this.back = this.stepped = false;
  }
  update(dt) {
    const o = this.o, P = G.player;
    this.life -= dt;
    if (this.back) { this.ang = angTo(this, P); if (dist(this, P) < 46) { this.dead = true; return; } }
    this.x += Math.cos(this.ang) * o.speed * dt; this.y += Math.sin(this.ang) * o.speed * dt;
    FX.spark(this.x + rand(-20, 20), this.y + rand(-20, 20), { z: 30, life: 0.3, size: 9, color: o.glow });
    if (Web.on) Web.cut(Shape.circle(this.x, this.y, 58));
    for (const e of G.enemies) {
      if (e.dead || this.hit.has(e) || (e.z || 0) > 70) continue;
      if (dist(this, e) < 52 + e.r) {
        this.hit.add(e);
        if (P.strike(e, this.dmg, { stagger: o.stagger, kb: 220, tier: 2 }, true)) {
          feel(2, e);
          if (o.fx) SkillFX.hit('REND', e.x, e.y, 34, this.ang, e);
          if (o.step && !this.stepped) { this.stepped = true; P.rendStep(e); }
        }
      }
    }
    if (this.life > 0 && this.x > -50 && this.y > -50 && this.x < G.room.W + 50 && this.y < G.room.H + 50) return;
    if (!o.returns || this.back) this.dead = true;
    else { this.back = true; this.life = TWIN.back; this.hit.clear(); }
  }
  draw(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, scrX(this.x, this.y), scrY(this.x, this.y, 30), 60, this.o.glow, 0.4);
    ctx.restore();
    // a crescent, thick in the middle, with a ragged back edge
    const L = PixLayer.begin(ctx), f = Math.floor(this.life * 24), N = 14, C = this.o.cols;
    if (this.o.fx) this.wake(L, f);
    for (const [out, back, col] of [[1.5, 1.35, C[0]], [0, 1, C[1]], [0, 0.62, C[2]], [0, 0.3, C[3]]]) {
      const a = [], b = [];
      for (let i = 0; i <= N; i++) {
        const q = i / N * 2 - 1, t = this.ang + q * (0.95 + out * 0.03), w = 22 * (1 - q * q) + 1, r = 68 + out, ri = 68 - w * back - (back > 0.5 && i % 2 ? w * 0.4 * hash2(i, f) : 0);
        const P = r => [scrX(this.x + Math.cos(t) * r - Math.cos(this.ang) * 40, 0) * ART_S, scrY(0, this.y + Math.sin(t) * r - Math.sin(this.ang) * 40, 30) * ART_S];
        a.push(P(r)); b.push(P(ri));
      }
      L.poly([...a, ...b.reverse()], packRGB(...hexRGB(col)));
    }
    if (this.o.fx) {   // a glint that runs along its edge
      const q = ((this.life * 5) % 1) * 1.6 - 0.8, t = this.ang + q * 0.95, x = this.x + Math.cos(t) * 68 - Math.cos(this.ang) * 40, y = this.y + Math.sin(t) * 68 - Math.sin(this.ang) * 40;
      const X = skfX(x), Y = skfY(y, 30);
      L.row(X - 3, Y, 7, SKF[4]); L.row(X, Y - 2, 1, SKF[4]); L.row(X, Y + 2, 1, SKF[4]); L.row(X - 1, Y - 1, 3, SKF[4]); L.row(X - 1, Y + 1, 3, SKF[4]);
    }
    L.end();
  }
  // Black flame torn off its back edge. It never reaches back as far as him.
  wake(L, f) {
    const room = (this.back ? dist(this, G.player) : (this.o.life - this.life) * this.o.speed) - 46;
    if (room < 8 && !this.back) return;
    const c = Math.cos(this.ang), n = Math.sin(this.ang), P = (d, s) => [scrX(this.x + c * d - n * s, 0) * ART_S, scrY(0, this.y + n * d + c * s, 30) * ART_S];
    for (const [m, col] of [[1.25, SKF[0]], [1, SKF[2]], [0.55, SKF[3]]]) for (let i = -2; i <= 2; i++) {
      const s = i * 17, far = Math.min(this.back ? 60 : room, (34 + hash2(i + 9, f, 3) * 26 - Math.abs(i) * 8) * m), w = 5 * m, at = 8 - Math.abs(i) * 9;
      L.poly([P(at, s - w), P(at, s + w), P(at - far * 0.55, s + w * 0.7 + (hash2(i + 9, f, 5) - 0.5) * 9), P(at - far, s * 1.08 + (hash2(i + 9, f, 7) - 0.5) * 12)], col);
    }
  }
}

// A pose for the other side: left for right (GET UP leaps either way)
function sidePose(p) {
  const q = clonePose(p), fl = h => h && { ...h, s: -h.s };
  q.hR = fl(q.hR); q.hL = fl(q.hL); q.leanS = -q.leanS; q.twist = -q.twist; q.headYaw = -(q.headYaw || 0); q.bYaw = -q.bYaw;
  if (q.st) q.st = { ...q.st, L: fl(q.st.R), R: fl(q.st.L) };
  if (q.feet) q.feet = { L: fl(q.feet.R), R: fl(q.feet.L) };
  return q;
}

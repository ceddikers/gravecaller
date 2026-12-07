'use strict';
// The Archmage's staged moments in the fight (docs/plan/18 sections 5 and 7, build step 3):
//   his entrance   reading at the far side of the hall; he shuts the book, looks up, and plants the staff: the floor's
//                  rune circle flares
//   the turn       (55%) he drives the staff into his own chest; he trembles as the runes crack open; then the light
//                  bursts and he stands opened, the stone's shards rising into a crown, and roars: the shelves come down.
//                  The first time in full; after that a short version.
//   the prison     Bound Page and Rib Snap are real grabs: pages (or ribs) wrap the hunter; mash to tear free before
//                  the seal closes, or be crushed
//   his ending     (sealed: see the spoilers file)

// ---------------------------------------------------------------- the poses
{
  // the staff level in front of him, stone out, the butt toward his chest; then both hands pull it into himself
  const STAB0 = { ...MG_IDLE, crouch: -0.5, lean: -0.1, head: 0.25, hot: 1, twist: 0.1, hR: { f: 32, s: 6, u: 26 }, hL: { f: 24, s: -2, u: 24 }, wy: 0, wp: 0.12 };
  const STAB1 = { ...MG_IDLE, crouch: 6, lean: 0.35, head: -0.25, hot: 1, twist: -0.05, hR: { f: 12, s: 5, u: 20 }, hL: { f: 7, s: -1, u: 18 }, wy: 0, wp: 0.08 };
  Object.assign(MG_ACTS, {
    // reading where he waits: the book open on his hand, the head bowed over it
    readWait: { form: 1, loop: 4, breathe: 1, keys: [{ t: 0, p: { ...MG1_READ } }, { t: 2, p: { ...MG1_READ, head: -0.24, turn: 0.04 } }, { t: 4, p: { ...MG1_READ } }] },
    // he shuts the book, looks up, and plants the staff
    introShut: { form: 1, dur: 2.2, breathe: 0.4, keys: [
      { t: 0, p: { ...MG1_READ } },
      { t: 0.35, p: { ...MG1_READ, hL: { f: 12, s: 2, u: 8 }, head: -0.1 } },
      { t: 0.8, p: { ...MG_IDLE, head: 0.18 } },
      { t: 1.3, p: { ...MG1_HIGH, hot: 0.7 } },
      { t: 1.6, p: { ...MG1_READ, crouch: 4, lean: 0.2, hot: 1 } },
      { t: 2.2, p: { ...MG_IDLE } },
    ] },
    // the turn, act 1's half: the staff raised, then driven into his own chest, then the trembling
    turnStab: { form: 1, dur: 3.4, breathe: 0.2, keys: [
      { t: 0, p: { ...MG_IDLE } },
      { t: 0.7, p: STAB0 },
      { t: 1.0, p: STAB1 },
      ...Array.from({ length: 10 }, (_, i) => ({ t: 1.2 + i * 0.22, p: { ...STAB1, crouch: 7 + i * 0.4, twist: (i % 2 ? 1 : -1) * (0.04 + i * 0.008), side: (i % 2 ? 1 : -1) * (2 + i * 0.4), head: -0.3 + i * 0.05 } })),
      { t: 3.4, p: { ...STAB1, crouch: 11, lean: 0.55 } },
    ] },
  });
}

// ---------------------------------------------------------------- the entrance
Archmage.prototype.updateIntro = function () {
  const B = this.body, P = G.player, f = B.fx;
  if (this.once('setup')) { if (!G.lab) Sfx.intensity(false); B.go('readWait', B.dir); }
  if (!this.did.seen) {
    if ((this.mutter = (this.mutter || 0) + STEP) > 3.5) { this.mutter = 0; Sfx.play('mgMurmur'); }
    if (dist(P, B) < 520 || this.t > 12 || G.lab) { this.did.seen = true; this.seenAt = this.t; B.go('introShut', angTo(B, P)); }
    return;
  }
  const k = this.t - this.seenAt;
  if (k > 0.35 && this.once('shut')) { Sfx.play('mgPages'); f.flash(B.hand('L'), 160, 0.8, 0.3); f.page(B.hand('L').x, B.hand('L').y, B.hand('L').u, B.hand('L').x + 20, B.hand('L').y - 10, 60, 0.6, 0); }
  if (k > 1.6 && this.once('plant')) {
    // the staff strikes the floor: the inlaid circle lights ring by ring
    Sfx.play('mgSlam'); Cam.shake(6, 0.4);
    f.nova(PIT.cx, PIT.cy, 20, 372, 0.9); f.nova(PIT.cx, PIT.cy, 10, 332, 0.8, { delay: 0.1 }); f.nova(PIT.cx, PIT.cy, 8, 150, 0.6, { delay: 0.2 });
    f.flash({ x: B.x, y: B.y, u: 20 }, 420, 0.9, 0.6); f.crack(B.x, B.y, 60, 8, 3);
  }
  if (k < 2.3) return;
  Sfx.intensity(true);
  this.endMove(); this.gapT = 0.4;
};

// ---------------------------------------------------------------- the turn
Archmage.prototype.turn = function () {
  const B = this.body;
  this.queue = []; this.move = null; this.check = null; B.fx.disarm();
  Stage.letterbox(true); Stage.darken(0.15);
  this.short = !!(G.save && G.save.seen && G.save.seen.mageTurn);
  if (G.save) (G.save.seen = G.save.seen || {}).mageTurn = true;
  this.play('turnStab', angTo(B, G.player));
  if (this.short) B.t = 0.6;
  this.go('turn'); this.turnK = 0;
};
// where the staff goes in, in the first body (it has no heart yet)
const mgChest = B => { const J = B.rig.J, c = J && (J.chest || J.neck); return c ? { x: c.x, y: c.y, u: c.u || 100 } : { x: B.x, y: B.y, u: 100 }; };
Archmage.prototype.updateTurn = function () {
  const B = this.body, P = G.player, f = B.fx;
  if (B.form === 1) {
    const at = k => B.t >= k && this.once('turn' + k);
    if (at(0.7)) { Sfx.play('mgChime'); f.flash(B.stoneAt(), 300, 1, 0.4); }
    // the staff goes in
    if (at(1.0)) { const h = mgChest(B); Sfx.play('mgCrack'); Sfx.play('mgTear'); Cam.shake(7, 0.4); f.flash(h, 300, 1, 0.4, 4); f.shatter(h, 18, 1.2); f.spark(h, 18, 1.2); }
    if (B.t > 1.0 && (this.turnK += STEP) > 0.14) { this.turnK = 0; const h = mgChest(B); f.spark({ ...h, u: h.u + rand(-30, 30) }, 4, 0.8); f.mote(h, 4, { gather: true, r: 140, life: 0.5 }); if (Math.random() < 0.4) Sfx.play('mgBone'); }
    if (at(2.2)) { Sfx.play('mgGroan'); f.flash(mgChest(B), 220, 0.8, 0.4); f.crack(B.x, B.y, 90, 10, 3); }
    if (B.t < 3.3) return;
    // he bursts open; the stone's shards rise round his head as his crown
    this.play('roar3', angTo(B, P));
    B.crownLost = 7; this.crownT = 0;
    const h = B.heart(); f.flash(h, 900, 1, 0.8, 10); f.nova(B.x, B.y, 10, 600, 0.7); f.shatter(h, 30, 1.6, { big: 1.4 }); f.spark(h, 26, 1.5);
    Cam.shake(12, 0.6); Sfx.play('mgBlast');
    return;
  }
  // the crown builds, a shard at a time
  if (B.crownLost > 0 && (this.crownT += STEP) > 0.12) { this.crownT = 0; B.crownLost--; const h = B.heart(); f.shard({ x: h.x + rand(-20, 20), y: h.y, u: h.u + 40 }, 4, 0.8); f.spark({ x: h.x, y: h.y, u: h.u + 60 }, 4, 0.6); Sfx.play('mgShard'); }
  // the roar: the shockwave throws the hunter back and brings the shelves down
  if (B.t >= 1.0 && this.once('roared')) {
    f.nova(B.x, B.y, 20, 700, 0.8); f.nova(B.x, B.y, 10, 420, 0.6, { w: 5 }); Cam.shake(14, 0.8);
    const a = angTo(B, P), k = clamp(1 - dist(B, P) / 600, 0, 1); P.kx = Math.cos(a) * 900 * k; P.ky = Math.sin(a) * 900 * k;
    MgHall.spill(B); Sfx.play('mgBooks');
  }
  if (B.t < (B.act.dur || 3)) return;
  B.crownLost = 0;
  Stage.letterbox(false); Stage.darken(0);
  this.act = 2; this.setIdx = 0; this.queue = []; this.enrage = Math.floor(this.enrage / 2); this.lastSet = null;
  this.endMove(); this.gapT = 0.5;
};

// ---------------------------------------------------------------- the shelves come down: books thrown out over the floor
MgHall.books = [];
MgHall.spill = function (B) {
  const L = this.books = [];
  for (let i = 0; i < 70; i++) {
    const a = rand(TAU), r0 = 600, r1 = rand(420, 590), s = i * 0.02 + rand(0, 0.5);
    L.push({ x: PIT.cx + Math.cos(a) * r0, y: PIT.cy + Math.sin(a) * r0 * 0.95, u: rand(90, 170), tx: PIT.cx + Math.cos(a) * r1, ty: PIT.cy + Math.sin(a) * r1 * 0.95, vu: rand(-20, 60), wait: s, t: 0, lie: false,
      col: [[74, 32, 30], [30, 58, 40], [70, 52, 28], [36, 44, 80], [62, 40, 58]][i % 5], wide: Math.random() < 0.5, open: Math.random() < 0.3 });
  }
};
// (they move with the fight's time, from the body's step)
{
  const P = MgBody.prototype, update = P.update;
  P.update = function (dt) {
    update.call(this, dt);
    if (!(G.boss && G.boss.body === this)) return;
    // the crown's shards, counted while they rise (the turn) or fall (the end)
    if (this.crownLost && !this.mech) this.m.lost = this.crownLost;
    for (const b of MgHall.books) {
      if (b.lie || (b.wait -= dt) > 0) continue;
      b.t += dt; b.vu -= 900 * dt; b.u += b.vu * dt;
      const k = Math.min(1, dt * 3); b.x = lerp(b.x, b.tx, k); b.y = lerp(b.y, b.ty, k);
      if (b.u <= 0) { b.u = 0; b.lie = true; if (Math.random() < 0.25) this.fx.mist({ x: b.x, y: b.y }, 18, 2, 0.6); }
    }
  };
  const ground = MgFx.prototype.ground, over = MgFx.prototype.over;
  MgFx.prototype.ground = function (g) {
    ground.call(this, g);
    if (!(G.boss && G.boss.body === this.T) || !MgHall.books.length) return;
    const L = PixLayer.begin(g); for (const b of MgHall.books) if (b.wait <= 0) { if (b.lie) mhBookDraw(L, b); else mkShadow(L, b.x, b.y, b.u, 7); } L.end();
  };
  MgFx.prototype.over = function (g) {
    over.call(this, g);
    if (!(G.boss && G.boss.body === this.T)) return;
    const L = PixLayer.begin(g);
    for (const b of MgHall.books) if (b.wait <= 0 && !b.lie) mhBookDraw(L, b);
    if (this.T.trophy) mhTrophyDraw(L, this.T.trophy);
    L.end();
  };
}
// a fallen book: a small cover, its page edges, open ones showing pale pages
function mhBookDraw(L, b) {
  const [X, Y] = mgScr(b.x, b.y, b.u), C = b.col, d = C.map(v => v * 0.55), hi = C.map(v => Math.min(255, v * 1.4));
  const w = b.wide ? 5 : 3, h = b.wide ? 3 : 5;
  if (b.open) {
    L.poly([[X - 6, Y - 2], [X + 6, Y - 2], [X + 6, Y + 3], [X - 6, Y + 3]], mgI(d));
    L.poly([[X - 5, Y - 2], [X - 1, Y - 1], [X - 1, Y + 2], [X - 5, Y + 2]], mgI(MK_PAPER.mid)); L.poly([[X + 1, Y - 1], [X + 5, Y - 2], [X + 5, Y + 2], [X + 1, Y + 2]], mgI(MK_PAPER.lit));
    L.row(X - 4, Y, 2, mgI(MK_PAPER.deep, 0.5)); L.row(X + 2, Y + 1, 2, mgI(MK_PAPER.deep, 0.5));
    return;
  }
  L.poly([[X - w - 1, Y - h - 1], [X + w + 1, Y - h - 1], [X + w + 1, Y + h], [X - w - 1, Y + h]], mgI(MK_BOOK.ink, 0.75));
  L.poly([[X - w, Y - h], [X + w, Y - h], [X + w, Y + h - 1], [X - w, Y + h - 1]], mgI(C));
  L.row(X - w, Y - h, w * 2 + 1, mgI(hi)); L.row(X - w, Y + h - 1, w * 2 + 1, mgI(MK_PAPER.mid));
}
// the staff's stone, rolled to the hunter's feet at the end
function mhTrophyDraw(L, q) {
  const [X, Y] = mgScr(q.x, q.y, q.u), P = MG_ICE1, s = Math.floor(q.spin * 4) % 4;
  L.oval(X, Y + 6, 7, 3, mgI(P.ink, 0.5));
  L.poly([[X, Y - 7], [X + 6, Y - 1], [X, Y + 5], [X - 6, Y - 1]], mgI(P.ink));
  L.poly([[X, Y - 6], [X + 5, Y - 1], [X, Y + 4], [X - 5, Y - 1]], mgI(P.ice));
  L.poly([[X, Y - 6], [X + (s % 2 ? 2 : -2), Y - 1], [X, Y + 1], [X - 5, Y - 1]], mgI(P.frost));
  L.dot(X - 1, Y - 3, mgI(P.snow)); if (q.glow) L.oval(X, Y, 12, 8, mgI(P.light, 0.25 * q.glow));
}

// ---------------------------------------------------------------- the prison: a grab that wraps the hunter
// Pages (Bound Page) or ribs (Rib Snap) close round him; every press tears some away. Still held when the seal closes,
// and he's crushed.
const MG_PRISON = { bind: { n: 6, t: 3.0, crush: { dmg: 34, shove: 500 } }, snap: { n: 8, t: 2.6, crush: { dmg: 46, shove: 760 } } };
class MgPrison extends Snare {
  constructor(p, kind) { const S = MG_PRISON[kind]; super(p, S.t); this.kind = kind; this.cols = kind === 'snap' ? ['#e8dcc8', '#9a8a74', '#2a2018'] : ['#e2dac6', '#a89a80', '#1e1820']; this.snd = 'mgFree'; this.drip = 0; }
  update(dt) {
    if ((this.drip += dt) > 0.45) { this.drip = 0; Sfx.play('mgInk'); }
    if (this.t - dt <= 0 && !this.dead && this.e.wrap && this.e.wrap.q === this) {
      // the seal closes
      const B = G.boss, P = this.e;
      this.dead = true; P.freed();
      if (B && B.type === 'mage') { MG_BLOWS.prison = MG_PRISON[this.kind].crush; P.iframes = 0; P.dashI = 0; B.strike('prison', [mgCircle(P, 30)], new Set(), { x: P.x + 1, y: P.y }, 'red'); }
      Sfx.play(this.kind === 'snap' ? 'mgBone' : 'mgSlam'); Cam.shake(7, 0.4);
      return;
    }
    super.update(dt);
  }
  draw(ctx) {
    const L = PixLayer.begin(ctx), e = this.e, X = Math.round(scrX(e.x, e.y) * ART_S), Y = Math.round(scrY(e.x, e.y, 0) * ART_S);
    const n = this.strands || 6, k = Math.min(1, (this.max - this.t) / 0.2), seal = 1 - this.t / this.max, bone = this.kind === 'snap';
    // the strips (or ribs) closing round him, fewer as he tears them
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + this.max * 3, R = 13, H = Math.round((bone ? 34 : 28) * k);
      for (let j = 0; j <= H; j++) {
        const lean = Math.sin(j / H * Math.PI * 0.5) * (bone ? 7 : 4) * (1 - seal * 0.6), x = Math.round(X + Math.cos(a) * (R - lean)), y = Math.round(Y + Math.sin(a) * R * 0.45 - j);
        const front = Math.sin(a) > -0.2;
        L.dot(x, y, mgI(bone ? (j % 9 < 1 ? [154, 138, 116] : [232, 220, 200]) : (j % 6 === 0 ? MK_PAPER.deep : MK_PAPER.lit), front ? 1 : 0.5));
        L.dot(x + 1, y, mgI(bone ? [120, 104, 86] : MK_PAPER.mid, front ? 1 : 0.5));
        if (!bone && j % 7 === 3) L.dot(x, y, mgI(MK_PAPER.ink, 0.75));
      }
    }
    // the seal: a rune ring under him that closes as the time runs out
    const m = Math.round(48 * seal);
    for (let i = 0; i < m; i++) { const a = i / 48 * TAU - Math.PI / 2, x = Math.round(X + Math.cos(a) * 18), y = Math.round(Y + Math.sin(a) * 8); L.dot(x, y, mgI(seal > 0.75 ? [255, 120, 100] : MG_ICE1.frost, 0.75)); }
    L.end();
  }
}
// (the first time, the tutorial's HELD tip explains it: ui/tutor.js)
// a grab that lands wraps him instead of only hurting
{
  const strike = Archmage.prototype.strike;
  Archmage.prototype.strike = function (blow, shapes, got, from, col) {
    const D = MG_BLOWS[blow], P = G.player;
    if (!D || !D.grab) return strike.call(this, blow, shapes, got, from, col);
    const hp = P.hp, kind = blow === 'snap' ? 'snap' : 'bind';
    const hurt = strike.call(this, blow, shapes, got, from, col);
    if (hurt && got.has(P) && P.hp < hp && !P.dead && !P.wrap) {
      P.state = 'move'; P.buf = null; P.leap = null; P.stepIn = null; P.z = 0; P.vx = P.vy = P.kx = P.ky = 0;
      const q = new MgPrison(P, kind);
      P.wrap = { n: MG_PRISON[kind].n, max: MG_PRISON[kind].n, q };
      G.projectiles.push(q);
      G.run.bound = (G.run.bound || 0) + 1;
      Sfx.play('mgBind');
    }
    return hurt;
  };
  // (the grab's own hit is lighter: the crush is the real cost)
  MG_BLOWS.bind = { dmg: 14, shove: 0, grab: true, down: false };
  // (the pages along the lane wrap him too: a shove there used to throw him clear before the wrap could land)
  MG_BLOWS.bindLane = { dmg: 12, shove: 0, grab: true, down: false };
  MG_BLOWS.snap = { dmg: 18, shove: 0, grab: true, down: false };
}

// ---------------------------------------------------------------- the ending (sealed: docs/plan/SPOILERS-archmage.md)
{
  const INK = { ink: [4, 4, 8], deep: [10, 10, 18], glac: [20, 20, 34], ice: [34, 32, 52], frost: [60, 56, 86], snow: [96, 92, 130], light: [60, 60, 110] };
  Archmage.prototype.updateDying = function () {
    const B = this.body, f = B.fx, at = k => this.t >= k && this.once('end' + k);
    if (at(0.3)) { Sfx.play('mgGroan'); f.flash(B.heart(), 400, 0.8, 0.6, 6); }
    // the crown's shards drop like drops of ink
    if (B.crownLost == null) B.crownLost = 0;
    if (this.t > 0.9 && this.t < 2.4 && (this.inkT = (this.inkT || 0) + STEP) > 0.2 && B.crownLost < 7) { this.inkT = 0; B.crownLost++; const h = B.heart(); f.shard({ x: h.x + rand(-26, 26), y: h.y + rand(-6, 6), u: h.u + 50 }, 4, 1.2, INK); Sfx.play('mgInk'); }
    // the stone comes loose and rolls to the hunter's feet
    if (at(2.6)) { const h = B.heart(), P = G.player, a = angTo(h, P), d = Math.max(60, dist(h, P) - 44); B.trophy = { x: h.x, y: h.y, u: h.u, tx: h.x + Math.cos(a) * d, ty: h.y + Math.sin(a) * d, vu: 80, spin: 0, glow: 1 }; f.flash(h, 300, 0.8, 0.4); Sfx.play('mgShard'); }
    const q = B.trophy;
    if (q) { q.vu -= 900 * STEP; q.u = Math.max(0, q.u + q.vu * STEP); if (q.u === 0) q.vu = Math.abs(q.vu) > 120 ? -q.vu * 0.3 : 0; const k = Math.min(1, STEP * 1.6); q.x = lerp(q.x, q.tx, k); q.y = lerp(q.y, q.ty, k); q.spin += Math.hypot(q.tx - q.x, q.ty - q.y) * STEP * 0.1; q.glow = Math.max(0.3, q.glow - STEP * 0.4); }
    if (this.t > 0.8 && this.once('crack')) Cam.shake(8, 0.5);
    if (this.t < 5) return;
    this.state = 'corpse'; this.r = 0;
    Stage.letterbox(false);
    if (!G.exam) { onBossDead(); return; }
    // (a promotion: the exam's own window. His challenges are kept here, since the exam has no results screen)
    const S = G.save, got = BOSSES.mage.earned(G.run), won = G.lab ? [] : featsOf('mage').filter(f => got[f.id] && !S.feats[f.id]);
    for (const f of won) { S.feats[f.id] = true; S.points += FEAT_REWARD; }
    examPassed();
    if (won.length) { const t = 'CHALLENGE' + (won.length > 1 ? 'S' : '') + ': ' + won.map(f => f.name.toUpperCase()).join(', '); G.exam.note = G.exam.note ? G.exam.note + '   ' + t : t; writeSave(); }
  };
}

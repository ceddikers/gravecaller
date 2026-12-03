'use strict';
// The Red Bell Warden: the Bell Warden in the Red Chapel (world/red.js; what he gains: docs/plan/SPOILERS-red-gates.md).
// Everything he had, a rank harder, and:
//  - a toll's ring comes back off the walls, slower, and hits again on its way in;
//  - while the bell swings from the roof, a second one swings across it, on a faster beat;
//  - the Requiem raises a choir of tollers, and every one still standing rings again after each of his tolls.
// The Bell Warden's own file calls into this one only when this.red is set, so a normal fight is exactly as it was.

// back: how far past the middle a ring turns, and how fast it comes back. choir: the most of them, how long after
// a toll each rings, and its ring. rafter: the second bell's half swing, how long it hangs first, and its colour.
const BELL_RED = {
  back: { turn: 0.4, speed: 0.75, least: 50 },
  choir: { most: 3, late: 0.4, speed: 0.8, dmg: 14 },
  rafter: { half: 1.55, wait: 1.6 },
  crest: ['#fff0ec', '#ff8a8a', '#c8243a', '#4a0814'],
};

// A toll's ring that comes back in off the wall
function ringBack(q) {
  const B = BELL_RED.back, up = q.update.bind(q), turn = PIT.R + Math.hypot(q.x - PIT.cx, q.y - PIT.cy) * B.turn;
  q.update = dt => {
    if (!q.back && q.r + q.speed * dt > turn) {
      q.back = true; q.speed = -Math.abs(q.speed) * B.speed; q.hits.clear(); q.far = 1e9;
      q.cols = BELL_RED.crest; q.light = [255, 70, 80];
      Sfx.play('bellToll', 0);
    }
    up(dt);
    if (q.back && q.r < B.least) q.dead = true;
  };
  return q;
}

// One of the choir rings after him, from where it stands
class ChoirRing {
  constructor(b, e, wait, speed) { Object.assign(this, { owner: b, e, team: 'foe', x: e.x, y: e.y, z: 0, t: 0, wait, speed, dead: false }); }
  update(dt) {
    this.t += dt;
    const e = this.e;
    if (e.dead || this.owner.hp <= 0) { this.dead = true; return; }
    this.x = e.x; this.y = e.y;
    if (this.t < this.wait) return;
    this.dead = true;
    const C = BELL_RED.choir, q = new TollRing(this.owner, e.x, e.y, this.speed * C.speed, C.dmg * this.owner.dmgMult, 50);
    q.cols = BELL_RED.crest; q.light = [255, 70, 80];
    G.projectiles.push(q);
    FX.ring(e.x, e.y, 10, 90, '#ff6a7a', 0.35, 7);
    Sfx.play('bellTap'); Sfx.play('bellToll', 2);
  }
  draw() {}
}

// The second bell, swinging from the roof across the first one's line (one of the room's things, so it is drawn in
// its place among the others; its line is drawn with his marks)
class RafterBell {
  constructor(b) {
    const R = BELL_RED.rafter;
    Object.assign(this, { b, x: PIT.cx, y: PIT.cy, z: 0, r: 28, spr: {}, thing: true, team: 'foe', ang: 0, lit: {}, gone: false, ph: -Math.PI / 2, wait: R.wait, hits: new Set(), line: b.pend.ang + Math.PI / 2, mouth: { x: 0, y: 0, u: -1 } });
  }
  get rig() { return this; }
  update(dt) {
    const b = this.b, R = BELL_RED.rafter;
    // it goes back up into the roof when his comes down
    if (!b.pend || b.hp <= 0) { this.wait += dt * 2; if (this.wait > 2) this.gone = true; this.place(); return; }
    const was = Math.sin(this.ph) * PEND.out;
    if (this.wait > 0) this.wait -= dt; else this.ph += Math.PI / R.half * dt;
    const s = this.place(), inside = Math.abs(s) < PEND.low, dir = Math.cos(this.ph) > 0 ? 1 : -1;
    if (Math.abs(was) < PEND.low && !inside) { this.hits.clear(); Sfx.play('bellCreak'); }
    if (inside && Math.abs(was) >= PEND.low) Sfx.play('bellSwing', 2);
    if (!inside || this.wait > 0) return;
    for (const t of hostilesOf('foe')) {
      if (t.dead || this.hits.has(t) || (t.z || 0) > 90 || dist(t, this) >= PEND.reach + t.r) continue;
      if (t.takeHit(PEND.dmg * b.dmgMult * (t === G.player ? 1 : 0.5), { x: this.x, y: this.y, r: 1, isBoss: true, onPerfectDodged: () => b.onPerfectDodged({}) }, { ang: this.line + (dir > 0 ? 0 : Math.PI), kb: 420, shove: 640 })) { this.hits.add(t); Sfx.play('bellBlock'); }
    }
    if (Math.random() < dt * 50) FX.dust(this.x, this.y, 2, this.line + (dir > 0 ? Math.PI : 0), { speed: 200, size: 9, up: 90 });
  }
  place() {
    const s = Math.sin(this.ph) * PEND.out;
    this.x = PIT.cx + Math.cos(this.line) * s; this.y = PIT.cy + Math.sin(this.line) * s;
    this.z = 8 + (s / PEND.out) ** 2 * PEND.rise + Math.max(0, this.wait) ** 2 * 520;
    const tip = s / 900;
    this.mouth = M.norm({ x: Math.cos(this.line) * tip, y: Math.sin(this.line) * tip, u: -1 });
    return s;
  }
  // its line across the floor, filling in as it comes back down to it
  drawMark(ctx) {
    if (this.gone || !this.b.pend) return;
    const s = Math.sin(this.ph) * PEND.out, dir = Math.cos(this.ph) > 0 ? 1 : -1, E = PEND.low + PEND.reach, coming = s * dir < 0 || Math.abs(s) < PEND.low;
    const k = Math.abs(s) < PEND.low ? 1 : coming ? clamp(1 - (Math.abs(s) - PEND.low) / (PEND.out - PEND.low), 0, 1) : 0;
    const a = this.line, lane = Shape.lane(PIT.cx - Math.cos(a) * E, PIT.cy - Math.sin(a) * E, a, E * 2, PEND.reach * 2);
    if (this.wait > 0) Shape.draw(ctx, lane, 0, '255,90,100', 'next'); else Shape.draw(ctx, lane, k, '255,90,100');
  }
  drawGround() {}
  draw(ctx) {
    if (this.gone) return;
    const root = { x: this.x, y: this.y, u: this.z }, J = { root, O: { x: this.x, y: this.y, u: this.z + BELL_U }, crown: { x: this.x, y: this.y, u: this.z + BELL_U }, mouth: this.mouth };
    const L = PixLayer.begin(ctx), from = { x: PIT.cx, y: PIT.cy, u: 1500 }, ax = scrX(from.x, from.y) * ART_S, ay = scrY(from.x, from.y, from.u) * ART_S, bx = scrX(this.x, this.y) * ART_S, by = scrY(this.x, this.y, this.z + BELL_U + 10) * ART_S, n = Math.ceil(Math.hypot(bx - ax, by - ay) / 1.5);
    for (let i = 0; i <= n; i++) {
      const k = i / n, X = Math.round(lerp(ax, bx, k)), Y = Math.round(lerp(ay, by, k));
      L.row(X, Y, i % 4 < 2 ? 2 : 1, PK(i % 4 < 2 ? '#9c8a90' : '#4a3438')); L.dot(X, Y + 1, PK('#140a0e'));
    }
    L.end();
    pixMon(ctx, J, G.settings.style, LOOSE_BELL, { rig: this, yaw: 0, m: { crack: false, empty: true }, ...this.lit, tint: { color: '#ff2a3a', a: 0.33 }, cue: 'rafter', fast: true });
  }
}

const BellRed = {
  init(b) {
    b.red = true;
    b.maxHp = b.hp = Math.round(BELL.hp * RED.bossHp);
    b.barName = 'THE BELL WARDEN, RED TIDE';
  },
  might: b => (b.red ? RED.bossDmg : 1),
  tint: b => (b.red ? { color: '#ff2a3a', a: 0.12 } : null),
  glow: b => (b.red ? '#ff5a6a' : '#5cf0cc'),

  // after one of his tolls: the ring comes back, and the choir answers
  tolled(b, q, S) {
    if (!b.red) return;
    ringBack(q);
    const C = BELL_RED.choir;
    G.enemies.filter(e => e.choir && !e.dead).slice(0, C.most).forEach((e, i) => G.projectiles.push(new ChoirRing(b, e, C.late * (i + 1), S.ring || 300)));
  },
  // the bell goes up on its chain: a second one comes down from the roof
  hung(b) { if (b.red && b.pend) G.room.things.push(b.rafter = new RafterBell(b)); },
  drawGround(ctx, b) { if (b.rafter && !b.rafter.gone) b.rafter.drawMark(ctx); },
  // the Requiem: of every pair it raises, one is a toller of his choir
  raise(b, q, i) {
    if (!b.red || i || G.enemies.filter(e => e.choir && !e.dead).length >= BELL_RED.choir.most) return spawnWolf('thrall', q.x, q.y, 'foe');
    const e = spawnWolf('toller', q.x, q.y, 'foe');
    e.choir = true; G.run.choirRose = true;
    FX.ring(q.x, q.y, 10, 120, '#ff6a7a', 0.5, 8);
    return e;
  },
  // as he falls: was any of his choir still standing?
  dying(b) { if (b.red) G.run.choirLeft = G.enemies.some(e => e.choir && !e.dead); },
  light: () => [255, 80, 96],
};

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
  tide: { least: 120 },     // (the Drowned Choir, Red: its last row comes no nearer him than this)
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

// ---------------------------------------------------------------- his Red ways (v0.41.0)
//
// In the Red Chapel almost every move he has comes out his Red way (BELL_RED.moves, under the same names, so his sets,
// his greed answers and the lab all get them): other counts, other beats, other angles, and things that follow on.
// And three moves of his own: The Hour Hand, Ring the Changes and the Sounding Board.
// Every one of them is a strike like his others (bell.js): warned of, locked, landed; area blows are warned 1.2 s or more.
const bellAs = (k, o) => ({ ...BELL.strikes[k], ...o });
// Skipping Bell, Red: four splashes, the middle two off to either side of the line
const RSKIM = { at: [[140, 0], [270, 78], [400, -78], [530, 0]], r: 72 };
function rSkimAt(b, x, y, a) {
  const room = pitRay(x, y, a, SKIM.wall), n = b.parts && b.parts.reel.broken ? 1 : RSKIM.at.length, out = [], c = Math.cos(a), s = Math.sin(a);
  for (let i = 0; i < n; i++) {
    const [d0, side] = RSKIM.at[i];
    if (i && d0 + RSKIM.r * 0.4 >= room) break;
    const d = Math.min(d0, Math.max(RSKIM.r, room - RSKIM.r * 0.4)), q = { x: x + c * d - s * side, y: y + s * d + c * side, r: RSKIM.r };
    pitClamp(q, 30);
    out.push(Shape.circle(q.x, q.y, RSKIM.r));
  }
  return out;
}
// Quarter Hours, Red: the hand goes across, back, and across again (quarters 0, 2, 1, 3), each warned 1.2 s
const rQtr = (i, last) => bellAs('qtr0', { qtr: i, tell: 1.2, next: 1.2, rec: last ? 1.3 : 1, shapes: (b, x, y, a) => [qtrAt(b, x, y, a, i)] });
// The Hour Hand: the chain laid out along the floor and dragged once all the way round him. In close to him (inside
// r0) and out past its end are safe, or dash through it. hand: how long the round takes, and how far it reaches.
const BHAND = { arc: 1.7, r0: 130, r: 480, jam: 330 };
// Ring the Changes: the drowned bells round the one he rings, rung in turn round it and then it again.
// out: how far round it they are. at: when each of the four rings (from his stamp), and the middle one again.
const BCHANGES = { out: 175, at: [1.05, 1.4, 1.75, 2.1], mid: 2.5 };
// The Sounding Board: three strokes on the bell on his arm, the sound thrown forward, each wider and shorter
const BBOARD = { span: [0.8, 1.5, 2.6], r: [560, 440, 330], ring: [235, 340, 500] };
const rBoard = i => ({ look: 'dong', tell: 1.25, next: 1.2, lock: 0.35, still: true, turn: 0.7, dmg: 20, rec: 1.1, ring: BBOARD.ring[i], area: true, fit: true, board: i, shapes: (b, x, y, a) => [Shape.cone(x, y, a, BBOARD.span[i], BBOARD.r[i])] });

Object.assign(BELL.strikes, {
  // a toll that hangs at the top far longer than his others, and then its ring runs quick
  rTollH: bellAs('toll', { tell: 1.55, next: 1.4, lock: 0.32, ring: 500, dmg: 22 }),
  // the half hour: straight after the one before, wherever he has turned, and its ring slow
  rTollQ: bellAs('toll', { next: 0.55, lock: 0.25, step: 40, turn: 1.6, ring: 235 }),
  // turned: he comes right round for it, so going behind him after the first is no escape
  rTollT: bellAs('tollF', { next: 1, turn: 3.2, ring: 340 }),
  // after the Peal (if it isn't met), the bell lifted and brought down again on the same place
  rTollHere: bellAs('toll', { next: 0.9, turn: 0, step: 0, still: true, ring: 340 }),
  // the Peal sends a second, slow ring out after its first
  rPeal: bellAs('peal', { ring2: 235 }),
  // the long swing all the way round, leaving only a wedge behind his left
  rLong: bellAs('long', { tell: 1.5, next: 1.35, arc: 0.6, rec: 1.2, shapes: (b, x, y, a) => [Shape.band(x, y, a + 0.3, 5, 225, 430)] }),
  // the close swing, then the chain let out on the way round: the ring just outside the first
  rShortO: bellAs('short', { next: 1.25, fit: true, shapes: (b, x, y) => [Shape.band(x, y, 0, TAU, 225 * BELL_REACH, b.parts.reel.broken ? 360 : 472)] }),
  // the same fist twice, and the hammer without its long hang
  rJabR: bellAs('jabR', { next: 0.48 }),
  rHammerQ: bellAs('hammer', { tell: 0.95, next: 0.95, lock: 0.3 }),
  // through you, and straight back
  rRushB: bellAs('rush', { next: 0.95, lock: 0.35 }),
  rSkim: bellAs('skim', { skip: [0, 0.17, 0.34, 0.51], shapes: rSkimAt }),
  // the Answer with four more after the first
  rAnswer: bellAs('answer', { more: 4 }),
  // the whirl, out of order
  rNear3: whirl(0, 1.2), rMid3: whirl(1, 1.2), rFar3: whirl(2, 1.2),
  rQa: rQtr(0), rQb: rQtr(2), rQc: rQtr(1), rQd: rQtr(3, true),
  // Spring Tide: the water is thrown out from the bell, not drawn in; then the waves, which come back off the walls
  rSlack: bellAs('slack', { pull: -190 }),
  // the Drowned Choir from the far wall in toward him
  rChoir: bellAs('choir', { choir: false, inward: true }),
  rHand: { look: 'long', tell: 1.6, next: 1.4, lock: 0.45, turn: 0.6, still: true, dmg: 24, rec: 1.3, arc: BHAND.arc, free: true, area: true, fit: true, hand: true, shove: 480, shapes: (b, x, y, a) => [Shape.band(x, y, a + 2.05 - Math.PI + 0.01, TAU - 0.02, BHAND.r0, b.parts.reel.broken ? BHAND.jam : BHAND.r)] },
  rChanges: bellAs('answer', { echo: false, rec: 2.4, changes: true }),
  rBoard0: rBoard(0), rBoard1: rBoard(1), rBoard2: rBoard(2),
  // Act II: the clapper starts from the other side, the third cut comes quick and the overhead hangs
  rMaceL2: bellAs('maceL', { next: 0.5 }),
  rMaceOH: bellAs('maceO', { next: 1.45, lock: 0.4 }),
  rSpinO: bellAs('spin', { next: 1.25, fit: true, shapes: (b, x, y) => [Shape.band(x, y, 0, TAU, 240 * BELL_REACH, 470)] }),
  // a bash that is not blue (a shove), and then the blue one
  rBashF: bellAs('bash', { blue: false, tell: 0.85, next: 0.85, dash: 200, dmg: 18, rec: 0.8, shove: 500 }),
  rDongW: bellAs('dong', { ring: 500, ring2: 235 }),
  rDongH: bellAs('dong', { tell: 1.6, next: 1.6, ring: 235 }),
  rDongQ: bellAs('dong', { next: 0.6, ring: 340 }),
  rDongEnd: bellAs('dongS', { spent: true }),
});

Object.assign(BELL_RED, {
  // his moves, his Red way, by the names his sets use
  moves: {
    toll1: ['rTollH'], toll2: ['toll', 'rTollQ'], toll3: ['tollS', 'rTollT', 'rTollQ'],
    long: ['rLong'], short: ['short', 'rShortO'], ls: ['rLong', 'short'], sl: ['short', 'rLong'], lsl: ['rLong', 'short', 'rShortO'],
    punch: ['jabR', 'rJabR', 'rHammerQ'], rush: ['rush', 'rRushB'], peal: ['rPeal', 'rTollHere'],
    cast: ['cast', 'heave', 'haul'], castS: ['cast', 'haul', 'rShortO'], skim: ['rSkim', 'haul'], answer: ['rAnswer'], rushS: ['rush', 'short', 'rShortO'],
    out3: ['rNear3', 'rFar3', 'rMid3'], in3: ['rFar3', 'rNear3', 'rMid3'],
    mace: ['maceL', 'maceR', 'rMaceL2', 'rMaceOH'], sweep: ['spin', 'rSpinO'], bash: ['rBashF', 'bash'],
    dong1: ['rDongW'], dong2: ['rDongH', 'dongF'], dong3: ['dongF', 'rDongQ', 'dongS', 'rDongQ'],
    midnight: ['dongS', 'rDongQ', 'rDongQ', 'rDongH', 'dongF', 'rDongQ', 'dongS', 'rDongEnd'],
    qhours: ['rQa', 'rQb', 'rQc', 'rQd'], slack: ['rSlack'], choir: ['rChoir'], line: ['rSkim', 'heave', 'haul'],
    hand: ['rHand'], changes: ['rChanges'], board: ['rBoard0', 'rBoard1', 'rBoard2'],
  },
  // his acts: all his sets (each his Red way), the new moves added in, and each act opened differently
  acts: [
    { ...BELL.acts[0], sets: [['toll2', 'hand'], ...BELL.acts[0].sets, ['hand'], ['changes'], ['changes', 'punch'], ['rush', 'hand'], ['toll3', 'changes'], ['hand', 'toll1'], ['skim', 'changes']] },
    { ...BELL.acts[1], sets: [['board', 'mace'], ...BELL.acts[1].sets, ['board'], ['changes', 'bash'], ['hand', 'sweep'], ['roll', 'board'], ['mace', 'board'], ['dong1', 'changes'], ['bash', 'hand']] },
  ],
  greed: [['short', 'punch', 'toll2'], ['bash', 'sweep', 'dong1']],
  lab: ['hand', 'changes', 'board'],
});
Object.assign(RANGES.bell, { hand: 'mid:16', changes: 'far:16', board: 'close:14' });

// The Drowned Choir, Red: rows of drowned bells come in from the far wall toward him, the silent place moving the
// other way with each row (CHOIR in bell.js)
class InTide {
  constructor(b) {
    const a = b.aim;
    Object.assign(this, { owner: b, team: 'foe', x: b.x, y: b.y, z: 0, ang: a, t: CHOIR.every, row: 0, gap: Math.floor(Math.random() * 3), dead: false, far: pitRay(b.x, b.y, a, 60) });
  }
  update(dt) {
    const b = this.owner;
    if (b.down || b.staged || b.check || b.state === 'jar' || b.hp <= 0) { this.dead = true; return; }
    this.t += dt;
    if (this.t < CHOIR.every) return;
    this.t -= CHOIR.every;
    const d = this.far - this.row * CHOIR.step, cx = this.x + Math.cos(this.ang) * d, cy = this.y + Math.sin(this.ang) * d;
    if (d < BELL_RED.tide.least) { this.dead = true; return; }
    for (let j = -5; j <= 5; j++) {
      if ((j + 60 - this.row + this.gap) % 3 === 0) continue;
      const x = cx - Math.sin(this.ang) * j * CHOIR.apart, y = cy + Math.cos(this.ang) * j * CHOIR.apart;
      if (Math.hypot(x - PIT.cx, y - PIT.cy) > PIT.R - 50) continue;
      G.projectiles.push(b.answerBell(x, y, CHOIR.r));
    }
    if (++this.row >= CHOIR.rows) this.dead = true;
  }
  draw() {}
}

const BellRed = {
  init(b) {
    b.red = true;
    b.maxHp = b.hp = Math.round(BELL.hp * RED.bossHp);
    b.barName = 'THE BELL WARDEN, RED TIDE';
    // (the lab lists his own Red moves too, only in a Red run)
    const B = BOSSES.bell;
    if (!B.labBase) { const base = B.lab; B.labBase = base; Object.defineProperty(B, 'lab', { get: () => (isRed() ? [...base, ...BELL_RED.lab] : base), configurable: true }); }
  },
  // a move by name, his Red way
  list: (b, m) => BELL_RED.moves[m] || BELL.moves[m],
  // without his drum: no cast, no far whirl, no long swing (the Hour Hand and the skim are shorter on their own)
  reel(b, list) {
    if (list.includes('cast') || list.includes('heave')) return BellRed.list(b, 'toll1');
    if (list.includes('far3') || list.includes('rFar3')) return BellRed.list(b, 'short');
    return list.map(s => (s === 'long' || s === 'rLong' ? 'short' : s));
  },
  // the Hour Hand: he turns with the chain, a little ahead of the bell
  handFace(b) { const B = b.shapes[0]; return B.ang + B.span / 2 - b.sweep.a - 0.5; },
  // as one of his Red blows lands: what follows it
  landed(b, S) {
    if (S.more && b.echo) b.echo.left = b.parts.bell.broken ? 1 : S.more;
    if (S.ring2) {
      const q = S.look === 'dong' ? { x: b.x, y: b.y, r: 110 } : b.shapes[0];
      b.ring(q.x, q.y, S.ring2, 16, q.r);
      if (S.look !== 'dong') ringBack(G.projectiles[G.projectiles.length - 1]);
    }
    if (S.inward) G.projectiles.push(new InTide(b));
    if (S.changes) {
      const c = b.shapes[0], a0 = b.aim, C = BCHANGES;
      C.at.forEach((w, i) => {
        const q = { x: c.x + Math.cos(a0 + i * Math.PI / 2) * C.out, y: c.y + Math.sin(a0 + i * Math.PI / 2) * C.out, r: ANSWER.r };
        pitClamp(q, 10);
        const s = b.answerBell(q.x, q.y, ANSWER.r); s.wait = w; G.projectiles.push(s);
      });
      const s = b.answerBell(c.x, c.y, ANSWER.r); s.wait = C.mid; G.projectiles.push(s);
    }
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

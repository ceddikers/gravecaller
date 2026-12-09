'use strict';
// Shared boss systems: staging (letterbox, dim, held beats), the round pit arena with its cage doors
// and torches, hittable props, and the carcass. Boss-specific moves live in each boss's own file.
// See docs/plan/03-bosses.md section 2.

// ---------------------------------------------------------------- staging

const Stage = {
  lb: 0, lbTo: 0, dim: 0, dimTo: 0,
  reset() { this.lb = this.lbTo = this.dim = this.dimTo = 0; },
  letterbox(on) { this.lbTo = on ? 1 : 0; },
  darken(v) { this.dimTo = v; },
  update(rdt) {
    this.lb = chase(this.lb, this.lbTo, 6, rdt);
    this.dim = chase(this.dim, this.dimTo, 2.2, rdt);
  },
};

// The bar of a stagger check, over his head: what is left of it, and its draining timer.
function drawCheckBar(ctx, C, head, up) {
  const x = scrX(head.x, head.y), y = scrY(head.x, head.y, head.u + up);
  const L = PixLayer.begin(ctx), X = Math.round((x - 80) * ART_S), Y = Math.round(y * ART_S), W = Math.round(160 * ART_S), f = Math.round(W * clamp(C.v / C.max, 0, 1));
  const row = (dy, dx, n, c) => L.row(X + dx, Y + dy, n, packRGB(...hexRGB(c)));
  for (let j = -2; j < 7; j++) row(j, j === -2 || j === 6 ? -1 : -2, W + (j === -2 || j === 6 ? 2 : 4), '#04050f');
  row(-1, -1, W + 2, '#8a6630'); row(5, -1, W + 2, '#4a3418');
  ['#fff0b0', '#ffd75a', '#b8862c'].forEach((c, j) => row(j, 0, f, c));
  row(4, 0, Math.round(W * clamp(C.left / C.time, 0, 1)), '#dfe6f4');
  L.end();
}

// ---------------------------------------------------------------- range and cooldowns
//
// Every move suits a range: close, mid or far. When a boss picks its next set, it looks at how far off the
// hunter is, and a set that opens with a move for that range is much more likely (any set can still come).
// A move that has just been used rests for a while. One that opened a set (or answered greed) can't open another
// until it has rested. One that only came later in a set, or is only later in the set being weighed, makes that
// set less likely instead: with moves shared between so many sets, nothing else would be left to pick.
//
// near, mid: how far off the hunter is, at most, to be close, or at middle range (further is far).
// match, next, off: how likely a set is when its opener suits the range, is one range out, or two.
// any: for a move that suits every range. cool: how long a move rests, in seconds, if it doesn't say.
// also: how much less likely a set is for each resting move in it that isn't barred outright.
const RANGE = { near: 270, mid: 540, match: 3, next: 1, off: 0.35, any: 1.2, cool: 8, also: 0.55 };
// What each move suits: 'close', 'mid', 'far' or 'any', and (after a colon) how long it rests if not RANGE.cool.
// A move's number is left off (snap3 is snap), so each kind of move rests together.
const RANGES = {
  ashfang: { snap: 'close', kick: 'close', blaze: 'close', shake: 'close', pounce: 'mid', lunge: 'mid', stalk: 'mid', charge: 'far', rebound: 'far', call: 'far:30', fling: 'far:14', chain: 'mid:10', jaw: 'mid:14', bars: 'far:22', pack: 'any:24' },
  bell: {
    toll: 'close', short: 'close', punch: 'close', peal: 'close:14', mace: 'close', sweep: 'close', dong: 'close', out: 'close:12',
    long: 'mid', ls: 'mid', sl: 'mid', lsl: 'mid', rush: 'mid', rushS: 'mid', bash: 'mid', in: 'mid:12', roll: 'mid:14',
    qhours: 'close:18', slack: 'far:18', choir: 'any:22', line: 'mid:16',
    cast: 'far', castS: 'far', skim: 'far', answer: 'far', hurl: 'far:14',
  },
  matron: { stabs: 'close', bite: 'close', cage: 'close', lunge: 'mid', venom: 'mid', spit: 'far', pull: 'far', drop: 'far', net: 'far', pluck: 'any:12', brood: 'far:25', cradle: 'any:22', rope: 'mid:14', loom: 'far:16', dress: 'any:16' },
  vael: {
    chain: 'close', slip: 'close', late: 'close', gallows: 'close', shears: 'close', guard: 'close:12', word: 'close:10', kneel: 'any:26', borrow: 'far:14', circle: 'any:30', measure: 'mid',
    draw: 'far', fan: 'far', wave: 'far', waveX: 'far', sink: 'far', volley: 'far:14', loose: 'far:12',
  },
  thole: {
    drill: 'close', notmine: 'close', spasm: 'close', whip: 'close', rend: 'close', drop: 'close', stand: 'any', litter: 'mid', bolt: 'mid',
    pair: 'far', home: 'far:16', roots: 'far:14', heart: 'far:16', outcry: 'far:22',
  },
  // (the rest are worked out from how near each of their moves has them come before it starts: its far)
  chiyo: { pinwheel: ':16', clearings: ':16', redrib: ':18', garland: ':14', ages: ':16' },
  eschar: { skyreap: ':16', litany: ':14', white: ':14' },
  serpent: { mill: ':20', burrow: ':12' },
  rourke: { bigguns: ':18', rites: ':14', eclipse: ':14' },
};
const RANGE_FAR = { chiyo: () => CHM, eschar: () => ESM, serpent: () => SPM, rourke: () => RKM };
const RANGE_NAMES = ['close', 'mid', 'far'];

// A move's range and rest: { fam (what it rests with), r, cool }
function moveRange(b, m) {
  const T = RANGES[b.type] || {}, F = RANGE_FAR[b.type], M = F ? F() : null, bare = m.replace(/\d+$/, '');
  // (a winged, or unsheathed, or hardened version of a move rests with the plain one)
  const short = /[a-z][A-Z]$/.test(bare) && (T[bare.slice(0, -1)] || (M && M[bare.slice(0, -1)])) ? bare.slice(0, -1) : bare;
  const fam = T[m] ? m : T[bare] ? bare : short, [r, cool] = (T[m] || T[bare] || T[short] || '').split(':');
  const far = M && (M[m] || M[bare]) ? (M[m] || M[bare]).far : 0;
  return { fam, r: r || (far ? (far <= 400 ? 'close' : far <= 640 ? 'mid' : 'far') : 'any'), cool: +cool || RANGE.cool };
}
// How far off the hunter is: 0 close, 1 mid, 2 far. (Whoever it is after, if he is dead.)
function rangeNow(b) {
  const P = G.player.dead && b.target ? b.target() : G.player, d = dist(b, P);
  return d <= RANGE.near ? 0 : d <= RANGE.mid ? 1 : 2;
}
// lead: it opened a set, or answered greed
function coolMove(b, m, lead) { const R = moveRange(b, m); (b.cools = b.cools || {})[R.fam] = { until: G.simTime + R.cool, lead }; }
// 0: rested. 1: resting. 2: resting, and it led
function moveCooling(b, m) { const c = (b.cools || {})[moveRange(b, m).fam]; return c && c.until > G.simTime ? (c.lead ? 2 : 1) : 0; }
// How likely a set is, from here. rest: whether resting moves count
function setWeight(b, set, at, rest = true) {
  const R = moveRange(b, set[0]), i = RANGE_NAMES.indexOf(R.r), gap = Math.abs(i - at);
  let w = i < 0 ? RANGE.any : gap === 0 ? RANGE.match : gap === 1 ? RANGE.next : RANGE.off;
  if (rest) set.forEach((m, j) => { const c = moveCooling(b, m); if (c) w *= !j && c === 2 ? 0 : RANGE.also; });
  return w;
}

// The early bosses meet the hunter a few moves at a time (docs/plan/21, build 6): at most 6 kinds of move in the first
// act, and at most 5 new ones in each act after it. Their act tables (and the Red versions, which keep everything) are
// left as they are; this takes moves out of them. Moves are named as RANGES knows them (snap3 is snap, toll2 is toll).
// from: the act a move first comes in; until then it is taken out of every set it is in.
// held: their hardest moves, taken out until the boss has been beaten once.
//   Ashfang:  act I snap, pounce, charge, lunge, call; II adds kick, stalk, blaze, rebound, shake
//   Warden:   act I toll, long, short, punch (jabs), cast, peal; II adds rush, mace, sweep, bash, dong (and the
//             long/short, cast/short and rush/short combinations)
//   Matron:   act I stabs, spit, pull, drop, lunge, brood; II adds net, pluck, cage, venom; III adds bite
//   Vael:     act I chain, late, measure, gallows, guard, draw; II adds slip, wave, sink, volley, loose; III adds fan,
//             waveX, shears
// (The Warden's skim, Drowned Answer, whirls, swinging bell and rolled bell wait with his four as well: he has two
// acts, so there is no later act left to give them.)
const MOVE_DEAL = {
  ashfang: { from: { kick: 2, stalk: 2, blaze: 2, rebound: 2, shake: 2 }, held: ['chain', 'jaw', 'bars', 'pack'] },
  bell: { from: { ls: 2, sl: 2, lsl: 2, castS: 2, rushS: 2, rush: 2, mace: 2, sweep: 2, bash: 2, dong: 2 }, held: ['qhours', 'slack', 'choir', 'line', 'skim', 'answer', 'out', 'in', 'hurl', 'fetch', 'roll'] },
  matron: { from: { net: 2, pluck: 2, cage: 2, venom: 2, bite: 3 }, held: ['cradle', 'rope', 'loom', 'dress'] },
  vael: { from: { slip: 2, wave: 2, sink: 2, volley: 2, loose: 2, fan: 3, waveX: 3, shears: 3 }, held: ['circle', 'word', 'borrow', 'kneel'] },
};
// Whether the hunter has beaten this boss (no save, as on some test pages: as if he had)
const bossBeatenOnce = b => !G.save || typeof bossRec !== 'function' || bossRec(G.save, b.type).clears > 0;
// The sets an act can use now. A set loses the moves that aren't come yet; one left empty, or left the same as a whole
// set already in the act, goes. If nothing at all were left, the act keeps every set it has.
function dealtSets(b, sets) {
  const D = MOVE_DEAL[b.type];
  if (!D || b.red) return sets;
  const beaten = bossBeatenOnce(b), ok = m => { const f = moveRange(b, m).fam; return (D.from[f] || 1) <= b.act && (beaten || !D.held.includes(f)); };
  const kept = sets.map(s => s.filter(ok)), seen = new Set(sets.filter((s, j) => kept[j].length === s.length).map(s => s.join())), out = [];
  kept.forEach((s, j) => {
    if (!s.length) return;
    if (s.length < sets[j].length) { if (seen.has(s.join())) return; seen.add(s.join()); }
    out.push(s);
  });
  return out.length ? out : sets;
}

// The next set of an act. An act opens with its first set. After that, each is picked by how far off the hunter
// is and by what is rested (see above), and never the same one twice running. From the act's `slow`th set on, a
// slow kill makes him angrier: enrage goes up once every `every` sets. (Only the sets MOVE_DEAL leaves are weighed.)
// once: those that only come once in an act.
function nextSetOf(b, { sets: all, slow }, every, once = () => false) {
  const sets = dealtSets(b, all), i = b.setIdx++, key = s => s.join();
  if (i >= slow && (i - slow) % every === 0) { b.loops++; b.enrage++; }
  if (!i) b.onceDone = {};
  let set = sets[0];
  if (i) {
    const at = rangeNow(b), can = sets.filter(s => key(s) !== b.lastSet && !(once(s) && b.onceDone[key(s)]));
    let ws = can.map(s => setWeight(b, s, at));
    // (everything it could open with is resting: the range alone decides)
    if (!ws.some(w => w > 0)) ws = can.map(s => setWeight(b, s, at, false));
    let k = Math.random() * ws.reduce((a, w) => a + w, 0);
    set = can[can.length - 1] || sets[0];
    for (let n = 0; n < can.length; n++) { k -= ws[n]; if (k < 0) { set = can[n]; break; } }
  }
  b.lastSet = key(set);
  if (once(set)) b.onceDone[key(set)] = true;
  set.forEach((m, j) => coolMove(b, m, !j));
  return set.slice();
}

// Combos. A move with a link time goes straight into the next one of its set then, rather than playing out
// the rest of its recovery. Every blow of it has landed by that time, and the next has its own whole warning.
//
// Greed: someone who is still hitting a boss as it recovers from the last move of a set can be answered
// with one more, from the same point. It is never answered twice running, or when the act is about to turn.
// chance: how often. near: how close he has to be. fresh: how recently he has to have hit it.
const GREED = { chance: [0.35, 0.45, 0.55], near: 300, fresh: 0.7 };

// Bigger blows (the user asked for larger attacks and warnings). A blow's shape is grown about its own starting
// point by k: circles and cones reach further, lanes are longer and wider, and rings reach further out (standing
// close in stays as safe as it was). Holes cut out of a shape, and shapes drawn by hand, keep their size.
// The warning is the same object, so it grows with it.
function bigger(s, k) {
  const one = q => {
    if (!q || q.polys || k === 1) return q;
    if (q.k === 'circle' || q.k === 'cone' || q.k === 'band') return { ...q, r: q.r * k };
    if (q.k === 'lane') return { ...q, len: q.len * k, w: q.w * k };
    return q;
  };
  return Array.isArray(s) ? s.map(one) : [one(s)];
}

// Whether a boss is ready to leave its move. answers(b): what it could answer with
function moveOver(b, answers) {
  const M = b.M, t = b.body.t;
  if (t >= M.end) { b.answered = false; return true; }
  if (!M.link || t < M.link || b.body.extra > 0 || b.marks.some(k => !k.done)) return false;
  if (b.queue.length) { b.answered = false; return true; }
  if (b.asked || !answers || G.lab) return false;
  const P = G.player;
  if (P.dead || G.simTime - (b.struckAt || -9) > GREED.fresh || dist(b, P) > GREED.near) return false;
  b.asked = true;   // (it only thinks about it once in each move)
  if (b.answered || Math.random() > GREED.chance[b.act - 1]) return false;
  const list = answers(b).filter(m => m !== b.move);
  if (!list.length) return false;
  b.queue = [pick(list)];
  b.answered = true;
  coolMove(b, b.queue[0], true);
  // it snarls, and something flares round it
  b.snarl();
  FX.ring(b.x, b.y, 30, 150, '#ff5a3c', 0.32, 7);
  b.flash = 0.12;
  return true;
}
// The same, for a boss whose moves are states of its own: asked as the last move of a set finishes its recovery.
// list: what it could answer with. turning: its act is about to turn. true if it has queued an answer
function greedy(b, list, turning, col = '#ff5a3c') {
  if (b.queue.length || G.lab) return false;
  const P = G.player, was = b.answered;
  b.answered = false;
  if (was || turning || P.dead || G.simTime - (b.struckAt || -9) > GREED.fresh || dist(b, P) > GREED.near || Math.random() > GREED.chance[b.act - 1]) return false;
  if (!list.length) return false;
  b.queue = [pick(list)];
  b.answered = true;
  coolMove(b, b.queue[0], true);
  FX.ring(b.x, b.y, 30, 150, col, 0.32, 7);
  b.flash = 0.12;
  return true;
}

// Strays: something that comes down (or up) on a spot of its own while the boss is busy with other things.
// Its mark is on the floor for `wait` seconds, and never moves. Stopping the boss stops it too, and so does
// anything staged.
// land(q): what it does. paint(g, q): how it looks, all through. mark(g, q): its warning, if it has one of its own.
// alive(): whether it still can
class Stray {
  constructor(boss, x, y, o) { Object.assign(this, { boss, x, y, z: 0, t: 0, dead: false, done: false, r: 64, wait: 1.15, stay: 0.7, id: Math.floor(rand(999)) }, o); }
  update(dt) {
    const b = this.boss;
    if (!this.done && (b.down || b.staged || b.dead || b.check || b.hp <= 0 || b.state === 'jar' || (this.alive && !this.alive()))) { this.dead = true; if (this.gone) this.gone(); return; }
    this.t += dt;
    if (!this.done && this.t >= this.wait) { this.done = true; this.land(this); }
    if (this.t >= this.wait + this.stay) this.dead = true;
  }
  // (whatever is further off than the boss is drawn behind it)
  drawMark(g) {
    if (!this.done && this.mark) this.mark(g, this);
    else if (!this.done) thWarnAll(g, q => [thDisc(this.x, this.y, this.r * q)], this.t / this.wait);
    if (this.paint && this.y < this.boss.y) this.paint(g, this);
  }
  draw(g) { if (this.paint && this.y >= this.boss.y) this.paint(g, this); }
  // Hits everyone on its mark. more: extra hit opts (down and the like)
  strike(dmg, shove, more) {
    for (const t of hostilesOf('foe')) if (!t.dead && Shape.hits(Shape.circle(this.x, this.y, this.r), t)) t.takeHit(dmg, { x: this.x, y: this.y, r: 1, isBoss: true }, { ang: angTo(this, t), shove, ...more });
  }
}
// Sends one to where the hunter is standing, every so often. on: whether this is a moment for it
function strayStep(b, dt, on, every, make) {
  const P = G.player;
  if (!on || P.dead) return;
  b.strayT = (b.strayT === undefined ? 1.5 : b.strayT) - dt;
  if (b.strayT > 0) return;
  b.strayT = rand(...every);
  const q = { x: P.x, y: P.y, r: 70 };
  pitClamp(q);
  G.projectiles.push(make(q.x, q.y));
}

// ---------------------------------------------------------------- the pit

// A round pit: everything is kept inside the circle; the far half of the wall is drawn as a face
// with cage doors set into it.
const PIT = { cx: 800, cy: 780, R: 640, wallH: 150 };

function pitClamp(e, margin = 0) {
  const dx = e.x - PIT.cx, dy = e.y - PIT.cy, d = Math.hypot(dx, dy), m = PIT.R - (e.r || 0) - margin;
  if (d > m) { e.x = PIT.cx + dx / d * m; e.y = PIT.cy + dy / d * m; return true; }
  return false;
}

// Distance from (x, y) along ang to the pit wall, less a margin.
function pitRay(x, y, ang, margin = 0) {
  const dx = x - PIT.cx, dy = y - PIT.cy, c = Math.cos(ang), s = Math.sin(ang), R = PIT.R - margin;
  const b = dx * c + dy * s, cc = dx * dx + dy * dy - R * R;
  const disc = b * b - cc;
  return disc < 0 ? 0 : Math.max(0, -b + Math.sqrt(disc));
}

const pitPoint = (ang, inset = 0) => ({ x: PIT.cx + Math.cos(ang) * (PIT.R - inset), y: PIT.cy + Math.sin(ang) * (PIT.R - inset) });

// Cage doors along the far wall. shut → rattling (a call) → open (the pack poured out), or gone
// (collapsed by a charge or by the hunter's blade; that cage is finished for the fight).
class Cage {
  constructor(ang, bent = false) {
    this.ang = ang;
    const p = pitPoint(ang, 26);
    this.x = p.x; this.y = p.y; this.r = 46;
    this.state = bent ? 'bent' : 'shut'; this.t = 0; this.hp = 3; this.shake = 0;
  }
  get usable() { return this.state === 'shut'; }
  rattle() { this.state = 'rattle'; this.t = 0; }
  update(dt) {
    this.t += dt;
    this.shake = this.state === 'rattle' ? Math.sin(this.t * 60) * 3 : chase(this.shake, 0, 10, dt);
    if (this.state === 'rattle' && Math.random() < dt * 8) Sfx.play('rattle');
  }
  // The hunter can break a door before the pack gets out: three blows, or one finisher.
  hit(a, smash) {
    if (this.state !== 'shut' && this.state !== 'rattle') return false;
    this.hp -= smash ? 3 : 1;
    this.shake = 6;
    Sfx.play('impact', { tier: 2 });
    FX.burst(this.x, this.y, 6, '#c9a27a', { z: 50, speed: 200 });
    if (this.hp <= 0) this.collapse(false);
    return true;
  }
  collapse(byCharge) {
    this.state = 'gone'; this.t = 0;
    Sfx.play('collapse');
    Cam.shake(16, 0.5);
    FX.dust(this.x, this.y, 22, null, { speed: 260, size: 14, life: 1.1, up: 160 });
    FX.burst(this.x, this.y, 18, '#c9a27a', { z: 60, speed: 340, grav: 900, up: 260, life: 0.9 });
    if (byCharge) G.run.cages = (G.run.cages || 0) + 1;
  }
  // Set into the wall: the dark opening under its arch, then bars, rubble or eyes. The sprite is
  // kept and redrawn only when something about it changes.
  draw(g) {
    const n = this.state === 'rattle' ? 3 : this.state === 'shut' ? 1 : 0;
    let mask = 0;
    for (let i = 0; i < n; i++) if (Math.sin(G.time * 1.3 + i * 2 + this.ang * 5) > -0.6) mask |= 1 << i;
    const key = this.state + '|' + Math.round(this.shake) + '|' + mask, st = this.spr = this.spr || {};
    if (st.key !== key) { st.key = key; this.paint(st, mask); }
    const p = pitPoint(this.ang, 1);
    sprDraw(g, st, scrX(p.x, p.y), scrY(p.x, p.y));
  }

  // after the light map: the eyes inside shine at full strength
  drawEyes(g) {
    const st = this.spr;
    if (!st || !st.eyes || !st.eyes.length) return;
    const p = pitPoint(this.ang, 1), x = scrX(p.x, p.y), y = scrY(p.x, p.y);
    drawEyeDots(g, st.eyes.map(e => [x + e.x / ART_S, y + e.y / ART_S]), 9, '#ff4a2a', '#ffd0a0');
  }

  paint(st, mask) {
    const hw = 48, h = 96, R = PIT.R, o = pitPoint(this.ang, 1), sh = Math.round(this.shake);
    const W = (u, z) => {
      const a = this.ang + u / R, x = PIT.cx + Math.cos(a) * (R - 1) - o.x, y = PIT.cy + Math.sin(a) * (R - 1) - o.y;
      return { x: x * ART_S, y: (y * TILT - z) * ART_S };
    };
    const B = (u, z) => { const q = W(u, z); return { x: q.x + sh * 0.5, y: q.y }; };   // the bars shake, the stone doesn't
    const top = k => h * 0.72 + Math.sqrt(Math.max(0, 1 - (2 * k - 1) ** 2)) * h * 0.36;
    const arch = (grow, n = 12) => {
      const a = [W(-hw - grow, 0)];
      for (let i = 0; i <= n; i++) a.push(W(lerp(-hw - grow, hw + grow, i / n), top(i / n) + grow));
      a.push(W(hw + grow, 0));
      return a;
    };
    prBegin(-44, -84, 44, 44);
    // the frame: wedge stones round the arch
    const out = arch(9), inn = arch(0), joint = PK('#3a2a32');
    prPart(); prPoly(out, ramp('#a08478', 0.35, 0.55), 0.4);
    for (let i = 1; i < out.length - 1; i++) prLine(out[i], inn[i], joint, true);
    prPart();
    prPoly(inn, solid(this.state === 'gone' ? '#120b0c' : '#060308'), 0);
    const eyes = [];
    if (this.state === 'gone') {
      for (let i = 0; i < 11; i++) {
        prPart();
        const k = i / 10;
        prEll(W(lerp(-hw, hw, k), 7 + Math.sin(k * Math.PI) * 26 + (i % 2) * 7), 4.4, 3.4, ramp(i % 3 ? '#70585a' : '#8e7470'));
      }
    } else {
      if (this.state === 'shut' || this.state === 'rattle') {
        const n = this.state === 'rattle' ? 3 : 1;
        for (let i = 0; i < n; i++) {
          if (!(mask & (1 << i))) continue;
          const du = (i - (n - 1) / 2) * 22, z = 34 + (i % 2) * 8;
          for (const e of [W(du - 4, z), W(du + 4, z)]) { prDot(e, PK('#ff6a3a')); eyes.push(e); }
        }
      }
      const lift = this.state === 'open' ? h * 0.72 : 0, iron = ramp('#86747a', 0.4, 0.6), bent = this.state === 'bent';
      for (let i = 1; i < 7; i++) {
        prPart();
        const k = i / 7, u = lerp(-hw, hw, k), t = top(k);
        if (bent && i > 1 && i < 6) prChain([W(u, t), W(u + (i - 3.5) * 9, t * 0.5), W(u + (i - 3.5) * 16, 4)], [1.1, 1.1, 1.1], iron);
        else if (t > lift) prCap(B(u, t), B(u, lift), 1.1, 1.1, iron);
      }
      if (!bent) for (const z of [h * 0.28, h * 0.66]) if (z + lift < h * 1.05) { prPart(); prCap(B(-hw, z + lift), B(hw, z + lift), 1.2, 1.2, iron); }
    }
    sprKeep(st, true, null);
    st.eyes = eyes;
  }
}

// The pit room itself is painted by pixel/rooms.js.
function buildPit() { return { torches: [], pit: true }; }

// Six cage doors across the back wall (the far half of the circle, the top of the screen), torches
// between them. The far middle cage is the one he broke out of: already bent open.
const PIT_BACK = -Math.PI / 2;   // the ground direction of the top of the screen
function setupPit(room) {
  const angs = [-1.38, -0.85, -0.31, 0.31, 0.85, 1.38].map(a => PIT_BACK + a);
  room.cages = angs.map((a, i) => new Cage(a, i === 2));
  room.torches = [];
  for (let i = 0; i < angs.length - 1; i++) {
    room.torches.push(pitTorch((angs[i] + angs[i + 1]) / 2));
  }
  // and fire bowls standing on the rim of the near side
  for (const a of [-2.45, -1.8, 1.8, 2.45]) room.torches.push(pitTorch(PIT_BACK + a, true));
}

// x, y: the flame on screen (projected); gx, gy, z: where it is in the room
function pitTorch(a, stand = false) {
  const p = pitPoint(a, stand ? -30 : 4), z = stand ? 42 : 100;
  return { ang: a, stand, r: stand ? 360 : 400, gx: p.x, gy: p.y, z, x: scrX(p.x, p.y), y: scrY(p.x, p.y, z), lit: 1, out: false };
}

// ---------------------------------------------------------------- the carcass

// What Ashfang feeds on: a dead beast lying in the pit, drawn on the quadruped rig.
class Carcass {
  constructor(x, y, ang) {
    this.x = x; this.y = y; this.z = 0; this.r = 30; this.ang = ang;
    this.rig = new Quad(1.7, x, y, ang);
    this.rig.t = qpose({ legs: 'lie', crouch: 13, roll: 1.45, headPitch: -0.4, jaw: 0.5, tail: -0.8 });
    this.rig.c = { ...this.rig.t };
    for (let i = 0; i < 30; i++) this.rig.update(STEP);
    this.gone = false; this.eaten = 0;
  }
  update(dt) {
    const R = this.rig;
    R.x = this.x; R.y = this.y; R.z = this.z; R.ang = this.ang; R.vx = R.vy = 0;
    R.update(dt);
  }
  drawGround() {}
  draw(ctx, alpha = 1) {
    if (this.gone) return;
    const J = this.rig.lerpJ(alpha);
    renderQuad(ctx, J, G.settings.style, 'carcass', { rig: this.rig, still: true, size: 1.7, alpha: 1 - this.eaten * 0.6, eyeBright: 0, ...this.lit });
  }
}

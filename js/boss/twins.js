'use strict';
// Hale and Hollow, the Twin Executioners of the Gallows Yard (docs/plan/14; what is staged is in its sealed file).
// Two bodies and one boss: this is the one the game knows (G.boss), and it moves both. Every move is a scene from
// twins-moves.js, twins-solos.js or twins-dirty.js, placed and turned to fit wherever the fight is (twins-rope.js:
// S.mid, S.rot), and every blow lands through its warning: when a warning's time is up, whatever is in its shape is
// hit. The brother who isn't in a move flanks the hunter, and left alone he gets something ready: Hale sharpens his
// axe, Hollow ties the Noose that starts the Sentence.

const TW_FIGHT = {
  hp: 68000, might: 4.2, change: 0.58,
  gap: [[0.35, 0.75], [0.2, 0.5]], tempo: [1, 1.08],
  prep: 6, sharp: 1.35, walk: { hale: 150, hollow: 230 }, setup: 3, lockSetup: 4.5, close: 2.5,
  down: 4, counterDown: 2.8, stagger: 1.25,   // (two stagger bars, each smaller than one boss's: they fill faster)
  check: { n: 15, broken: 10, most: 4.1 }, checkGap: 3,
  // the brother who isn't in the main move fights on his own, with his own moves: the rest between them, each act
  sideGap: [[1.1, 2.0], [0.7, 1.4]], sideCool: 6, teamWait: 3,
};
// each brother's own moves, for when he fights on his own beside the other
const TW_SOLO = {
  hale: ['hdrop', 'hmow', 'hhaft', 'hshoulder', 'hround', 'hbare', 'hdrag'],
  hollow: ['ohook', 'olash', 'oheel', 'oswing', 'oloops', 'ogrit', 'ofeint', 'otrip', 'opossum', 'ocheap', 'otacks'],
};

// What each kind of blow does. who: whose blow it is (where it comes from, and who a counter knocks down).
// share: of the hunter's health. catch: what a hit on the hunter does besides (see caught)
const TW_BLOWS = {
  drop: { who: 'hale', dmg: 30, shove: 600, down: true }, cleave: { who: 'hale', dmg: 26, shove: 560 }, mow: { who: 'hale', dmg: 24, shove: 520 },
  drag: { who: 'hale', dmg: 25, shove: 640, down: true }, haft: { who: 'hale', dmg: 14, shove: 380 }, reap: { who: 'hale', dmg: 25, shove: 560 },
  trench: { who: 'hale', dmg: 27, shove: 600, down: true }, bare: { who: 'hale', dmg: 18, shove: 520, down: true }, axeFly: { who: 'hale', dmg: 24, shove: 560 },
  swing: { who: 'hale', dmg: 28, shove: 700, down: true, every: 0.6 }, sentence: { who: 'hale', share: 0.8, shove: 700, down: true },
  hook: { who: 'hollow', dmg: 10, shove: 0, down: false, catch: 'hook' }, catch: { who: 'hollow', dmg: 1, shove: 0, down: false, catch: 'hook' },
  noose: { who: 'hollow', dmg: 6, shove: 0, down: false, catch: 'noose' }, grab: { who: 'hollow', dmg: 6, shove: 0, down: false, catch: 'grab' },
  lash: { who: 'hollow', dmg: 15, shove: 320, down: false }, ringdrop: { who: 'hollow', dmg: 20, shove: 500, down: true }, heel: { who: 'hollow', dmg: 14, shove: 620 },
  loop: { who: 'hollow', dmg: 4, shove: 0, down: false, catch: 'loop' }, grit: { who: 'hollow', dmg: 5, shove: 160, down: false, catch: 'grit' }, kick: { who: 'hollow', dmg: 14, shove: 560 },
  knife: { who: 'hollow', dmg: 10, shove: 200, down: false }, trip: { who: 'hollow', dmg: 8, shove: 300, down: true }, possum: { who: 'hollow', dmg: 18, shove: 640, down: true },
  rope: { who: 'hollow', dmg: 20, shove: 620, down: true }, lift: { who: 'hollow', dmg: 24, shove: 560, down: true }, tacks: { who: 'hollow', dmg: 3, shove: 0, down: false, every: 0.5 },
};

// The scenes the fight uses: the blow each of its warnings lands (by its place in the scene's marks; null: only a
// warning, like a faint outline of what comes next). at: 'block' (played round the block), 'lock' (round the middle
// of the yard, never turned). script: the scene's own blows on a caught hunter count (twPHit)
const TWM = {
  hdrop: { hits: ['drop'] }, hshoulder: { hits: ['cleave'] }, hmow: { hits: ['mow'] }, hdrag: { hits: ['drag'] }, hhaft: { hits: ['haft', 'haft'] },
  hround: { hits: ['reap'] }, hquarter: { hits: ['trench', 'trench', 'trench'] }, hbare: { hits: ['bare'] },
  ohook: { hits: ['hook'] }, olash: { hits: ['lash', 'lash'] }, oswing: { hits: ['ringdrop'] }, oheel: { hits: ['heel'] }, oloops: { hits: ['loop', 'loop', 'loop'] },
  ogrit: { hits: ['grit', 'kick'] }, ofeint: { hits: [null, 'catch'], script: true }, otrip: { hits: ['trip'] }, otacks: { hits: ['tacks'] }, opossum: { hits: ['possum'] },
  ocheap: { hits: ['knife'] },
  lift: { hits: ['lift'] }, block: { hits: ['hook', 'cleave'], at: 'block' }, line: { hits: ['rope'], at: 'block' }, vault: { hits: ['mow', 'heel', null] },
  cover: { hits: ['lash'] }, tohale: { hits: ['hook', 'drop'] }, hauled: { hits: ['drag'] }, clothes: { hits: ['rope', null] }, gate: { hits: ['rope'] },
  stripes: { hits: ['rope', null, 'rope', null, 'rope', null, 'rope'], at: 'lock' }, backs: { hits: ['mow', null, 'lash'] }, relay: { hits: ['axeFly', null, 'axeFly', 'bare'] },
  longswing: { hits: ['swing', 'swing', 'grab', 'rope', 'drag'], at: 'lock' }, longswingcaught: { hits: ['swing', 'swing', 'grab', 'drag'], at: 'lock', script: true },
  haul: { hits: ['rope'], at: 'haul' }, sentence: { hits: ['noose', 'sentence'], at: 'block' },
  tripdrop: { hits: ['trip', 'drop'] }, blind: { hits: ['grit', 'cleave'] }, lowmow: { hits: ['mow'] }, underarm: { hits: ['drop', 'hook'] },
};
// who is in a scene: 'hale', 'hollow' or 'both'
const twWho = id => { const D = TW_SCENES[id]; return D.hale && D.hollow ? 'both' : D.hale ? 'hale' : 'hollow'; };

// The sets of each act. The first set opens the act; after that the hunter's range from Hale and what is resting pick
const TW_SETS = [
  { slow: 12, sets: [['hdrop'], ['hmow', 'hhaft'], ['ohook'], ['olash', 'oheel'], ['block'], ['hdrag'], ['oswing', 'olash'], ['vault'], ['line'], ['hquarter'], ['oloops'], ['hshoulder', 'hround'], ['cover'], ['ogrit'], ['ofeint'], ['otacks']] },
  { slow: 12, sets: [['tohale'], ['lift'], ['relay'], ['hdrag', 'hmow'], ['clothes'], ['gate'], ['stripes'], ['backs'], ['olash', 'ocheap'], ['hshoulder', 'hround'], ['longswing'], ['otrip'], ['opossum'], ['tripdrop'], ['blind'], ['lowmow'], ['underarm'], ['hauled'], ['ohook', 'hdrop'], ['oheel', 'hhaft']] },
];
// what a brother does with his fast moves while the other is down
const TW_ALONE = { hale: ['hmow', 'hhaft', 'hbare', 'hshoulder'], hollow: ['olash', 'oheel', 'ogrit', 'ohook'] };
RANGES.twins = {
  hdrop: 'mid', hmow: 'close', hhaft: 'close', hshoulder: 'close', hround: 'close', hbare: 'close', hdrag: 'far', hquarter: 'any:20',
  ohook: 'far', olash: 'mid', oheel: 'close', oswing: 'far', oloops: 'mid', ogrit: 'close', ofeint: 'far', otacks: 'close', otrip: 'mid', opossum: 'close', ocheap: 'close',
  block: 'mid', line: 'far', vault: 'close', cover: 'close', tohale: 'far', lift: 'mid', relay: 'mid', clothes: 'far:14', gate: 'mid', stripes: 'far:24', backs: 'close',
  longswing: 'any:22', tripdrop: 'mid', blind: 'mid', lowmow: 'close', underarm: 'mid', hauled: 'far', haul: 'any:16',
};
BLUE_NOW.twins = b => !!b.blueNow;

// Each brother's own acts besides the films: brought to his knees, back up, thrown back, and falling
{
  const D = HLP.dropDown;
  TW_ACTS.hale.down = { name: 'Down', dur: 0.5, breathe: 1, keys: [{ t: 0, p: { ...HALE_IDLE, ...D, crouch: 18, lean: 0.6, head: 0.45, shrug: 0.9, f: -6 } }, { t: 0.5, p: { crouch: 24, lean: 0.64, head: 0.55, shrug: 0.2, f: -8 } }] };
  TW_ACTS.hale.getup = { name: 'Up', dur: 0.6, breathe: 0.6, keys: [{ t: 0, p: { ...HALE_IDLE, ...D, crouch: 22, lean: 0.6, head: 0.5, f: -8 } }, { t: 0.6, p: { ...HALE_IDLE, wlvl: 0, wlv: 0, f: -8 } }] };
  TW_ACTS.hale.reel = { name: 'Reel', dur: 0.7, breathe: 0.6, keys: [{ t: 0, p: { ...HALE_IDLE, lean: -0.32, head: -0.3, shrug: 1.1, f: -10 } }, { t: 0.7, p: { ...HALE_IDLE, f: -12 } }] };
  TW_ACTS.hale.fall = { name: 'Fall', dur: 0.9, keys: [{ t: 0, p: { ...HALE_IDLE, ...D, crouch: 18, lean: 0.6, head: 0.5, f: -4 } }, { t: 0.9, p: { crouch: 30, lean: 0.85, head: 0.7, shrug: -0.3, hL: { f: 6, s: -14, u: -44 }, f: -6 } }] };
  const SQ = { ...HOLLOW_IDLE, crouch: 30, lean: 0.34, head: 0.32, gnd: [[6, 8, 0], [4, -8, 0]], hR: { f: 6, s: 10, u: -44 }, hL: { f: 6, s: -10, u: -44 } };
  TW_ACTS.hollow.down = { name: 'Down', dur: 0.5, sway: 1, keys: [{ t: 0, p: { ...SQ, crouch: 20, head: 0.5, lean: 0.5, f: -6 } }, { t: 0.5, p: { ...SQ, head: 0.62, lean: 0.55, f: -8 } }] };
  TW_ACTS.hollow.getup = { name: 'Up', dur: 0.6, sway: 1, keys: [{ t: 0, p: { ...SQ, head: 0.5, f: -8 } }, { t: 0.6, p: { ...HOLLOW_IDLE, gnd: null, f: -8 } }] };
  TW_ACTS.hollow.reel = { name: 'Reel', dur: 0.7, sway: 1, keys: [{ t: 0, p: { ...HOLLOW_IDLE, lean: -0.3, head: -0.36, tilt: 0.3, f: -10 } }, { t: 0.7, p: { ...HOLLOW_IDLE, f: -12 } }] };
  TW_ACTS.hollow.fall = { name: 'Fall', dur: 1.0, keys: [{ t: 0, p: { ...SQ, crouch: 18, head: 0.6, lean: 0.6 } }, { t: 1.0, p: { ...SQ, crouch: 36, lean: 0.9, head: 0.8, hR: { f: 4, s: 10, u: -46 }, hL: { f: 4, s: -10, u: -46 } } }] };
}

// Held by a rope round the feet (a snare, or the Noose at the block): the game's own hold (Player.wrap), drawn as rope
class TwSnare extends Snare {
  draw(ctx) {
    const L = PixLayer.begin(ctx), e = this.e, X = Math.round(scrX(e.x, e.y) * ART_S), Y = Math.round(scrY(e.x, e.y, 0) * ART_S), D = TW_ROPE.dark.map(PK), W = TW_ROPE.lit.map(PK);
    const n = this.strands || 6, k = Math.min(1, (this.max - this.t) / 0.15);
    for (let j = 0; j < Math.min(3, Math.ceil(n / 2)); j++) {
      const R = 13 - j * 2, y0 = Y - j * 4, m = Math.round(48 * k);
      for (let i = 0; i < m; i++) { const a = i / 48 * TAU, x = Math.round(X + Math.cos(a) * R), y = Math.round(y0 + Math.sin(a) * R * 0.45); L.dot(x, y, (i + j) % 3 ? D[1] : W[1]); L.dot(x, y + 1, D[0]); }
    }
    L.end();
  }
}
function twSnag(p, n, most, at) {
  if (p.wrap || p.dead) return false;
  p.state = 'move'; p.buf = null; p.leap = null; p.stepIn = null; p.z = 0; p.vx = p.vy = p.kx = p.ky = 0;
  const q = new TwSnare(p, most);
  if (at) { q.x = at.x; q.y = at.y; }
  q.cols = TW_FIBRE; q.snd = 'twRope';
  p.wrap = { n, max: n, q };
  G.projectiles.push(q);
  Sfx.play('twLoop');
  return true;
}

// The pieces of the game's own world the scenes need: the stage the films had (twins-body.js reads TwStage.mid)
const TwStage = { mid: { x: PIT.cx, y: PIT.cy }, rot: 0, game: true };

// sounds for what the scenes do (their effects are shared with the films, which are silent)
{
  const on = (fn, snd) => { const f = TwFX[fn]; TwFX[fn] = function (...a) { if (G.boss && G.boss.type === 'twins') { const s = typeof snd === 'function' ? snd(...a) : snd; if (s) Sfx.play(s); } return f.apply(this, a); }; };
  on('impact', 'twAxeStone'); on('bite', 'twHookStone'); on('whip', 'twLash'); on('twang', 'twTwang'); on('roar', T => (T.who === 'hale' ? 'twRoar' : 'twSnarl')); on('breath', 'twBreath');
  const thr = TwR.throw; TwR.throw = function (...a) { if (G.boss && G.boss.type === 'twins') Sfx.play('twThrow'); return thr.apply(this, a); };
}

class Twins {
  constructor(room) {
    Object.assign(this, { isBoss: true, team: 'foe', type: 'twins', name: 'HALE AND HOLLOW', r: 30, z: 0, ang: Math.PI / 2, alpha: 1 });
    this.maxHp = this.hp = TW_FIGHT.hp;
    this.dmg = { hale: 0, hollow: 0 };
    const S = (this.S = TwStage);
    Object.assign(S, { game: true, mid: { x: PIT.cx, y: PIT.cy }, ring: { x: PIT.cx, y: PIT.cy }, rot: 0, rope: new TwRope(), rope2: new TwRope(), caught: false, missAt: null });
    this.hale = S.hale = new TwBody('hale', PIT.cx - 70, PIT.cy - 60);
    this.hollow = S.hollow = new TwBody('hollow', PIT.cx + 30, PIT.cy - 480);
    this.pair = [this.hale, this.hollow];
    for (const T of this.pair) Object.assign(T, { st: 'free', stag: 0, hitAt: G.simTime + 2, flash: 0, sharp: false, row: 0 });
    this.hale.dir = this.hollow.dir = Math.PI / 2; this.hale.enter('rest', Math.PI / 2); this.hollow.enter('rest', Math.PI / 2);
    this.parts = bossParts({ haft: 2100, hood: 1800, hook: 1700 });
    this.parts.haft.name = 'axe haft'; this.parts.hood.name = 'hood'; this.parts.hook.name = 'hook';
    this.state = 'intro'; this.t = 0; this.did = {}; this.act = 1; this.setIdx = 0; this.queue = []; this.loops = 0; this.enrage = 0; this.gapT = 1;
    this.flash = 0; this.stutter = 0; this.dead = false; this.tgt = null; this.log = []; this.marks = []; this.fxT = 0; this.waitT = 0;
    this.noose = false; this.sentAt = -99; this.blueNow = false; this.blueWho = null; this.streak = { who: null, n: 0, at: 0 };
    // Hollow is drawn as a thing of the room, so each brother is in front of or behind whatever he should be
    const me = this;
    this.proxy = { r: 22, isBoss: true, get x() { return me.hollow.x; }, get y() { return me.hollow.y; }, get z() { return me.hollow.z; }, get rig() { return me.hollow.rig; }, draw(ctx) { me.drawBody(ctx, me.hollow, this.lit); }, drawGround() {}, update() {} };
    room.things.push(this.proxy);
    room.goal = { marks: g => this.drawUnder(g), over: g => this.drawOver(g) };
    // the two lanes a scene can run in: the main one (the sets, the team moves) and the side one (the other brother's own
    // moves). Each has its own scene player (twins-rope.js: twLane) and its own S, for where its scene is placed
    const lane = (name, S) => ({ name, T: twLane(), S, sc: null, who: [], st: 'free', gap: 2.5, then: null, t: 0, cool: {}, blue: null, next: null });
    this.main = lane('main', S); this.side = lane('side', Object.create(S));
    this.lanes = [this.main, this.side];
    for (const L of this.lanes) L.S.onMarks = t => this.marksAt(L, t);
    TwFX.start(S);
    this.sync(); this.px = this.x; this.py = this.y;
  }

  sync() {
    const H = this.hale, O = this.hollow;
    this.x = H.x; this.y = H.y; this.z = 0; this.ang = H.ang; this.rig = H.rig;
    this.segs = this.state === 'corpse' || this.state === 'dying' ? null : [{ x: H.x, y: H.y, r: 30, u: 0, who: 'hale' }, { x: O.x, y: O.y, r: 22, u: 0, who: 'hollow' }];
  }
  get staged() { return ['intro', 'turn', 'dying', 'corpse'].includes(this.state); }
  get untimed() { return this.state === 'turn'; }
  get down() { return this.state === 'dying' || this.state === 'corpse'; }
  get stagger() { return Math.max(this.hale.stag, this.hollow.stag); }
  get dmgMult() { return TW_FIGHT.might * (1 + this.enrage * 0.1); }
  get least() { return this.act === 1 ? this.maxHp * TW_FIGHT.change : 0; }
  get barName() { return this.act === 1 ? 'HALE AND HOLLOW' : 'HALE AND HOLLOW, TIED'; }
  get shot() { return this.state === 'intro' ? { z: 1.15, k: 0.8, up: 90 } : this.state === 'turn' ? { z: 1.3, k: 0.9, up: 80 } : this.state === 'dying' ? { z: 1.25, k: 0.9, up: 60 } : null; }
  get gaze() { return this.state === 'turn' || this.state === 'dying'; }
  light() { const c = TW_AURA.hale.lamp; return { r: 230, col: [255, 214, 160].map((v, i) => Math.round(lerp(v, c[i], 0.65))), a: (0.26 + (this.hale.litOn ? 0.1 : 0)) * this.alpha }; }
  get rays() { const c = TW_AURA.hollow.lamp; return this.state === 'corpse' ? [] : [{ x: this.hollow.x, y: this.hollow.y, z: 16, light: [255, 214, 160].map((v, i) => Math.round(lerp(v, c[i], 0.65) * 0.3)) }]; }
  other(T) { return T === this.hale ? this.hollow : this.hale; }
  get scene() { return this.main.sc; }
  // the lane a brother is in (in its scene, or walking in for it)
  laneOf(T) { return this.lanes.find(L => (L.sc || L.st === 'close') && L.who.includes(T)) || null; }
  inSide(T) { return this.side.who.includes(T) && (this.side.st === 'move' || this.side.st === 'close'); }
  // the brother nearer a point
  nearer(q) { return dist(this.hale, q) - 30 <= dist(this.hollow, q) - 22 ? this.hale : this.hollow; }
  hitPt(src) {
    const T = this.nearer(src || G.player), J = T.rig.J, c = J && J.chest;
    if (!c) return { x: T.x, y: T.y, z: 60 };
    const a = angTo(T, src || G.player), r = T.who === 'hale' ? 18 : 12;
    return { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r, z: c.u };
  }

  // ------------------------------------------------------------ walking and standing

  inPit(x, y, m = 90) { const dx = x - PIT.cx, dy = y - PIT.cy, d = Math.hypot(dx, dy), R = PIT.R - m; return d > R ? [PIT.cx + dx / d * R, PIT.cy + dy / d * R] : [x, y]; }
  walk(T, x, y, dt, near = 16) {
    const d = Math.hypot(x - T.x, y - T.y);
    if (d < near) return true;
    if (T.id !== 'walk') { T.dir = T.ang; T.enter('walk', T.ang); }
    T.goSpeed = Math.min(TW_FIGHT.walk[T.who] * (this.act > 1 ? 1.1 : 1), d * 3 + 40);
    T.dir += clamp(angDiff(T.dir, Math.atan2(y - T.y, x - T.x)), -6 * dt * this.blindK(T, Math.atan2(y - T.y, x - T.x)), 6 * dt);
    if (T.who === 'hale' && (T.stepT = (T.stepT || 0) - dt) <= 0) { T.stepT = 0.62; Sfx.play('twStep'); }
    return false;
  }
  stand(T, face, dt, rate = 2.4) {
    if (T.id !== 'rest') { T.dir = T.ang; T.enter('rest', T.ang); }
    if (face !== undefined) T.dir += clamp(angDiff(T.dir, face), -rate * dt * this.blindK(T, face), rate * dt);
  }
  // Hale without his hood turns slower toward his stitched side (his left)
  blindK(T, to) { return T === this.hale && this.parts.hood.broken && angDiff(T.dir, to) < 0 ? 0.5 : 1; }
  keepIn(T) { const [x, y] = this.inPit(T.x, T.y, 34); T.x = x; T.y = y; }
  frame(L = this.main) { const S = L.S; return { ox: S.mid.x, oy: S.mid.y, hx: 0, hy: 0, rot: S.rot, keep: T => this.keepIn(T) }; }

  // A brother on his own: he flanks the hunter, across from his brother; left alone long enough, he gets ready.
  own(T, dt) {
    const P = this.target(), O = this.other(T);
    if (T.st === 'prep') {
      const k = T.prepCue;
      while (k && k.i < k.list.length && T.t >= k.list[k.i][0]) Sfx.play(k.list[k.i++][1]);
      if (T.done) { T.st = 'free'; if (T.who === 'hale') { T.sharp = true; FX.ring(T.x, T.y, 20, 120, '#ffd9a0', 0.4, 5); } else { this.noose = true; FX.ring(T.x, T.y, 20, 110, '#e9e2d4', 0.4, 5); } this.stand(T, angTo(T, P), dt); }
      return;
    }
    if (T.st === 'down') {
      T.downT -= dt;
      if (T.downT <= 0) { T.st = 'getup'; T.enter('getup', T.ang); }
      return;
    }
    if (T.st === 'getup' || T.st === 'reel') { if (T.done) { T.st = 'free'; T.stag = 0; this.stand(T, angTo(T, P), dt); } return; }
    if (T.st !== 'free' || this.staged) return;
    if (this.canPrep(T)) { this.prep(T); return; }
    // across the hunter from his brother, at about his own reach
    const reach = T.who === 'hale' ? 230 : 340, a = O.st === 'scene' || O.st === 'close' || dist(O, P) < 420 ? Math.atan2(P.y - O.y, P.x - O.x) : Math.atan2(T.y - P.y, T.x - P.x);
    const [gx, gy] = this.inPit(P.x + Math.cos(a) * reach, P.y + Math.sin(a) * reach);
    const far = Math.hypot(gx - T.x, gy - T.y);
    if (T.id === 'walk' ? !this.walk(T, gx, gy, dt, 40) : far > 120 && !this.walk(T, gx, gy, dt, 40)) return;
    this.stand(T, angTo(T, P), dt);
  }
  canPrep(T) {
    if (G.lab || this.state === 'intro' || G.simTime - T.hitAt < TW_FIGHT.prep) return false;
    if (T.who === 'hale') return !T.sharp && !this.parts.haft.broken && dist(T, this.target()) > 350;
    return !this.noose && G.simTime - this.sentAt > 14;
  }
  prep(T) {
    const id = T.who === 'hale' ? 'hwhet' : 'oknot', k0 = twFulls(TW_ACTS[T.who][id])[0], rot = T.ang - k0.face, c = Math.cos(rot), n = Math.sin(rot);
    T.st = 'prep';
    T.enter(id, T.ang, { ox: T.x - (k0.x * c - k0.y * n), oy: T.y - (k0.x * n + k0.y * c), hx: 0, hy: 0, rot, keep: q => this.keepIn(q) });
    T.prepCue = { i: 0, list: T.who === 'hale' ? [[1.16, 'twWhet'], [1.81, 'twWhet'], [2.46, 'twWhet']] : [[0.8, 'twKnot'], [1.6, 'twRope'], [2.6, 'twKnot']] };
  }
  // the knot dropped, the stone put away
  stopPrep(T) { if (T.st !== 'prep') return; T.st = 'free'; T.dir = T.ang; T.enter('rest', T.ang); FX.bitBurst(T.x, T.y, 30, 8, { cols: TW_FIBRE, speed: 120, up: 120, life: 0.5 }); }

  // ------------------------------------------------------------ choosing what to do

  // Who a move needs, and whether they can
  needs(id) { const w = twWho(id); return w === 'both' ? this.pair : [this[w]]; }
  able(id) { return this.needs(id).every(T => !['down', 'getup', 'reel'].includes(T.st)); }
  nextSet() { return nextSetOf(this, TW_SETS[this.act - 1], 3); }

  startMove(id) {
    this.choose();
    if (!TW_SCENES[id] || !TWM[id]) return;
    // (one of them is down: the other fights on with his fast moves)
    if (!this.able(id)) { const up = this.pair.find(T => !['down', 'getup', 'reel'].includes(T.st)); if (!up) { this.gapT = 0.3; return; } id = pick(TW_ALONE[up.who]); }
    // (a brother busy on his own is called off it)
    if (this.needs(id).some(T => this.inSide(T))) this.abortLane(this.side);
    this.log.push({ m: id, t: G.run.time });
    if (this.log.length > 10) this.log.shift();
    this.then = id; this.main.who = this.needs(id); this.waitT = 0;
    for (const T of this.needs(id)) { this.stopPrep(T); T.st = 'close'; }
    if (twWho(id) === 'both') { this.plan = this.place(id); this.go('setup'); }
    else this.go('close');
  }
  // the main move given up before it began (a brother it needed was knocked down or called away)
  cancelPlan() {
    for (const T of this.main.who) if (T.st === 'close') { T.st = 'free'; T.dir = T.ang; T.enter('rest', T.ang); }
    this.main.who = []; this.go('idle'); this.gapT = 0.3;
  }
  // One of a brother's own moves, by how far off the hunter is from him, not one he has just used
  sidePick(T) {
    const d = dist(T, this.target()), band = d < 250 ? 'close' : d < 480 ? 'mid' : 'far', L = this.side;
    const ok = TW_SOLO[T.who].filter(id => twWho(id) === T.who && (L.cool[id] || 0) <= G.simTime && this.main.sc?.id !== id);
    const fit = ok.filter(id => { const r = (RANGES.twins[id] || 'any').split(':')[0]; return r === band || r === 'any'; });
    const id = pick(fit.length ? fit : ok);
    if (id) L.cool[id] = G.simTime + TW_FIGHT.sideCool;
    return id;
  }
  // The side lane: whichever brother the main move leaves free goes after the hunter with his own moves
  updateSide(dt) {
    const L = this.side, P = this.target();
    if (L.st === 'free') {
      L.gap -= dt;
      if (L.gap > 0 || this.staged || this.pendingTeam || !['idle', 'close', 'move'].includes(this.state)) return;
      const mainId = this.main.sc ? this.main.sc.id : this.state === 'close' ? this.then : this.queue[0];
      if (!mainId || twWho(mainId) === 'both') return;
      const T = this.other(this[twWho(mainId)]);
      if (T.st !== 'free' || this.canPrep(T)) return;
      const id = L.next || this.sidePick(T);
      L.next = null;
      if (!id) return;
      this.stopPrep(T); T.st = 'close';
      Object.assign(L, { who: [T], then: id, st: 'close', t: 0 });
      return;
    }
    if (L.st === 'close') {
      const T = L.who[0];
      L.t += dt;
      if (T.st !== 'close') { L.who = []; L.st = 'free'; L.gap = 0.6; return; }
      if (dist(T, P) <= this.reachOf(L.then) + 30 || L.t > TW_FIGHT.close) this.begin(L.then, L);
      else this.walk(T, P.x, P.y, dt, 20);
    }
  }
  // How far from the hunter the scene's brother starts, as it was filmed
  reachOf(id) {
    const w = twWho(id), D = TW_SCENES[id], k0 = twFulls(TW_ACTS[w][id])[0], h0 = (D.hunter && D.hunter[0] && D.hunter[0].at) || [k0.x + 200, k0.y];
    return Math.hypot(h0[0] - k0.x, h0[1] - k0.y);
  }

  // Where a scene goes: its middle in the world, and how far it is turned.
  place(id) {
    const D = TW_SCENES[id], M = TWM[id], P = this.target(), w = twWho(id);
    const keys = q => twFulls(TW_ACTS[q][id]);
    const h0 = (D.hunter && D.hunter[0] && D.hunter[0].at) || [0, 0];
    if (M.at === 'lock') return { mid: { x: PIT.cx, y: PIT.cy }, rot: 0 };
    // a move of one brother: from where he stands, turned so the hunter is where the film had him
    if (w !== 'both') {
      const T = this[w], k0 = keys(w)[0], rot = angTo(T, P) - Math.atan2(h0[1] - k0.y, h0[0] - k0.x), c = Math.cos(rot), n = Math.sin(rot);
      return { mid: { x: T.x - (k0.x * c - k0.y * n), y: T.y - (k0.x * n + k0.y * c) }, rot };
    }
    // Haul Off: Hale hauled from where he is toward his brother
    if (M.at === 'haul') {
      const H0 = keys('hale')[0], O0 = keys('hollow')[0], rot = angTo(this.hale, this.hollow) - Math.atan2(O0.y - H0.y, O0.x - H0.x), c = Math.cos(rot), n = Math.sin(rot);
      return { mid: { x: this.hale.x - (H0.x * c - H0.y * n), y: this.hale.y - (H0.x * n + H0.y * c) }, rot };
    }
    // both: each turn tried, round the hunter (or the block), every key kept in the yard, the least walking
    let best = null;
    for (let i = 0; i < 24; i++) {
      const rot = i / 24 * TAU, c = Math.cos(rot), n = Math.sin(rot), R = (x, y) => [x * c - y * n, x * n + y * c];
      let mid, cost = 0;
      if (M.at === 'block') { mid = { x: PIT.cx, y: PIT.cy }; const [a, b] = R(h0[0], h0[1]); cost += Math.hypot(mid.x + a - P.x, mid.y + b - P.y) * 1.5; }
      else { const [a, b] = R(h0[0], h0[1]); mid = { x: P.x - a, y: P.y - b }; }
      for (const q of ['hale', 'hollow']) keys(q).forEach((k, j) => {
        const [a, b] = R(k.x, k.y), x = mid.x + a, y = mid.y + b, out = Math.hypot(x - PIT.cx, y - PIT.cy) - (PIT.R - 60);
        if (out > 0) cost += 400 + out * 8;
        if (!j) cost += Math.hypot(x - this[q].x, y - this[q].y);
      });
      if (!best || cost < best.cost) best = { mid, rot, cost };
    }
    return best;
  }
  // where each brother starts a scene, in the world
  startOf(id, who, pl) { const k = twFulls(TW_ACTS[who][id])[0], c = Math.cos(pl.rot), n = Math.sin(pl.rot); return { x: pl.mid.x + k.x * c - k.y * n, y: pl.mid.y + k.x * n + k.y * c }; }

  begin(id, L = this.main) {
    const D = TW_SCENES[id], M = TWM[id], S = L.S, w = twWho(id);
    let pl = w === 'both' ? this.plan || this.place(id) : this.place(id);
    // (both: slid toward where the brothers really got to, and a little toward the hunter, if it wasn't fixed)
    if (w === 'both' && !M.at) {
      const c = Math.cos(pl.rot), n = Math.sin(pl.rot);
      let mx = 0, my = 0;
      for (const q of ['hale', 'hollow']) { const k = twFulls(TW_ACTS[q][id])[0]; mx += this[q].x - (k.x * c - k.y * n); my += this[q].y - (k.x * n + k.y * c); }
      mx /= 2; my /= 2;
      const h = this.place(id).mid, dx = clamp(h.x - mx, -140, 140), dy = clamp(h.y - my, -140, 140);
      pl = { mid: { x: mx + dx, y: my + dy }, rot: pl.rot };
    }
    S.mid = pl.mid; S.rot = pl.rot; S.missAt = null; S.caught = false; S.scriptHits = !!M.script; S.nooseAt = null;
    S.short = this.parts.haft.broken && (id === 'hdrop' || id === 'hdrag') ? 0.75 : 0;   // (the axe head sits loose on a split haft)
    const F = this.frame(L);
    L.who = this.needs(id);
    for (const T of L.who) { T.st = 'scene'; T.enter(id, T.ang, F); }
    L.sc = { id, M, done: [], cool: new Map(), snag: false, freed: false };
    if (id === 'longswing') twPlanEdge('longswingcaught');
    twIn(L.T, () => L.T.start(S, D));
    if (L === this.main) this.go('move'); else L.st = 'move';
  }

  // What a warning does when its time is up (called by the scene player before the scene's own events: twins-rope.js)
  marksAt(L, t) {
    const sc = L.sc, D = L.T.def;
    if (!sc || !D) return;
    let blue = null;
    (D.marks || []).forEach((m, i) => {
      const blow = sc.M.hits[i];
      if (m.col === 'blue' && m.style !== 'next' && t >= m.t0 && t < m.t1) blue = blow ? TW_BLOWS[blow].who : 'hollow';
      if (!blow || sc.done[i] || L.sc !== sc) return;
      const B = TW_BLOWS[blow];
      if (m.full) { if (t < m.t0) return; if (t >= m.t1) { sc.done[i] = true; return; } this.land(L, m, B, true); return; }
      if (m.style === 'next' || t < m.t1) return;
      sc.done[i] = true;
      this.land(L, m, B, false);
    });
    L.blue = L.sc ? blue : null;
    this.blues();
  }
  blues() { this.blueWho = this.main.blue || this.side.blue || null; this.blueNow = !!this.blueWho; }
  land(L, m, B, full) {
    const S = L.S, sc = L.sc, s = twShape(S, typeof m.s === 'function' ? m.s(S, L.T) : m.s), owner = this[B.who], P = G.player;
    // the fight's own trick: Hale standing in the Hook's lane takes it instead
    if (B.catch === 'hook' && sc.id === 'ohook' && this.hale.st !== 'down' && Shape.hits(s, this.hale)) {
      const along = q => (q.x - s.x) * Math.cos(s.ang) + (q.y - s.y) * Math.sin(s.ang);
      if (!Shape.hits(s, P) || along(this.hale) < along(P)) { this.hookedHale(L); return; }
    }
    let caught = false;
    for (const q of hostilesOf('foe')) {
      if (q.dead) continue;
      if (full && (sc.cool.get(q) || 0) > G.simTime) continue;
      if (!Shape.hits(s, q)) continue;
      if (full) sc.cool.set(q, G.simTime + (B.every || 0.6));
      const r = this.strike(q, B, owner, s);
      if (q === P && r === 'hit' && B.catch) caught = true;
    }
    if (B.catch) this.caught(L, B.catch, caught, s);
  }
  strike(q, B, owner, s) {
    let dmg = B.share ? q.maxHp * B.share : B.dmg * this.dmgMult;
    if (B.who === 'hale' && this.hale.sharp && !B.share) { dmg *= TW_FIGHT.sharp; this.hale.sharpUsed = true; }
    const src = { x: owner.x, y: owner.y, r: 1, isBoss: true, onPerfectDodged: o => this.onPerfectDodged(o, owner) };
    return q.takeHit(dmg, src, { ang: s.k === 'lane' ? s.ang : angTo(owner, q), shove: B.shove || 0, down: B.down, hazard: !!B.share && q === G.player });
  }
  // A catching blow has landed on the hunter (or missed him)
  caught(L, kind, hit, s) {
    const S = L.S, sc = L.sc, P = G.player;
    // (Hangman's Coat: nothing holds him or drags him, and the hook comes back empty)
    if (hit && ['hook', 'noose', 'grab', 'loop'].includes(kind) && P.coatSlip && P.coatSlip()) hit = false;
    if (kind === 'hook') {
      if (!hit) { const a = s.ang || 0, len = s.len || 0; S.missAt = { x: s.x + Math.cos(a) * len, y: s.y + Math.sin(a) * len }; return; }
      S.caught = true;
      G.run.hooked = (G.run.hooked || 0) + 1;
      // the plain Hook reels him in to Hollow's feet, for the Heel
      // (a bent tine bites only halfway)
      if (sc.id === 'ohook') { const O = this.hollow, a = angTo(O, P), h = this.parts.hook.broken ? 0.5 : 1, x1 = O.x + Math.cos(a) * 74, y1 = O.y + Math.sin(a) * 74; sc.pull = { t: 0, dur: 0.55 * (h < 1 ? 0.7 : 1), x0: P.x, y0: P.y, x1: lerp(P.x, x1, h), y1: lerp(P.y, y1, h) }; }
      return;
    }
    if (!hit) return;
    if (kind === 'noose') { S.caught = true; return; }
    if (kind === 'grit') { S.caught = true; return; }
    if (kind === 'loop') { twSnag(P, 4, 1.2); return; }
    if (kind === 'grab' && sc.id === 'longswing') this.swapScene('longswingcaught');
  }
  // The same scene, the way it goes when it has caught him (it keeps its time). Only team moves do this: the main lane
  swapScene(id) {
    const L = this.main, S = L.S, P = L.T, D = TW_SCENES[id], t = P.t, idx = list => { let i = 0; while (list && i < list.length && list[i][0] <= t) i++; return i; };
    if (D.ev && !D.sorted) { D.ev.sort((a, b) => a[0] - b[0]); D.sorted = true; }
    P.def = D; P.ei = idx(D.ev);
    const H = D.hunter || []; P.hi = Math.max(0, H.findIndex(k => k.carry));
    S.caught = true; S.scriptHits = true;
    for (const T of this.pair) { const A = T.acts[id]; if (A.ev && !A.sorted) { A.ev.sort((a, b) => a[0] - b[0]); A.sorted = true; } T.act = A; T.id = id; T.ei = idx(A.ev); }
    L.sc = { ...L.sc, id, M: TWM[id] };
  }
  // Hollow's Hook bit Hale's harness: he is jerked off his feet, and Hollow stands there a moment
  hookedHale(L) {
    G.run.hookedHale = (G.run.hookedHale || 0) + 1;
    const H = this.hale;
    TwFX.bite({ x: H.x, y: H.y, u: 30 }); Sfx.play('twHookHale'); feel(4, H);
    this.abortLane(L);
    this.knockDown(H, TW_FIGHT.counterDown);
    this.hollow.st = 'reel'; this.hollow.enter('reel', this.hollow.ang);
    if (L === this.main) this.gapT = 1.5; else L.gap = 1.5;
  }

  // A lane's scene, a step on: its bodies, then the scene (both read as that lane: twIn)
  updateLane(L, dt) {
    const sc = L.sc, P = G.player;
    if (!sc || !L.T.def) { this.endLane(L); return; }
    twIn(L.T, () => { for (const T of L.who) T.update(dt); L.T.step(dt); });
    if (L.sc !== sc) return;
    const t = L.T.t;
    // reeled in on the Hook, for the Heel
    if (sc.pull) {
      const q = sc.pull; q.t += dt; const k = smooth(clamp(q.t / q.dur, 0, 1));
      P.x = lerp(q.x0, q.x1, k); P.y = lerp(q.y0, q.y1, k); P.kx = P.ky = P.vx = P.vy = 0;
      if (q.t >= q.dur) { if (L === this.main) this.queue.unshift('oheel'); else L.next = 'oheel'; this.endLane(L, true); return; }
    }
    // the Sentence: held at the block once he has been dragged there; broken free, the rope goes slack
    if (sc.id === 'sentence') {
      const S = L.S;
      if (S.caught && !sc.snag && t >= 2.32) {
        sc.snag = true;
        const [x, y] = twXY(S, 34, 18);
        twSnag(P, this.parts.hook.broken ? TW_FIGHT.check.broken : TW_FIGHT.check.n, TW_FIGHT.check.most, { x, y });
      }
      if (sc.snag && !sc.freed && !P.wrap && t < 6.0) {
        sc.freed = true; G.run.cut = (G.run.cut || 0) + 1;
        S.rope.litGo = 0; S.rope.set({ B: TwR.at(S, 40, 22, 1), noose: { r: 13, at: TwR.at(S, 40, 22, 1) }, slack: 0.3 });
        Sfx.play('twCrack'); TwFX.fibres(P.x, P.y, 14, 22); FX.ring(P.x, P.y, 8, 70, '#e9e2d4', 0.35, 3);
        G.player.gainAuth(AUTH.stagger);
      }
    }
    if (t >= L.T.def.dur) this.endLane(L);
  }
  // A lane's scene is over. quiet: no greed answer
  endLane(L, quiet) {
    if (L !== this.main) { this.cleanLane(L); L.st = 'free'; L.gap = L.next ? 0.05 : rand(...TW_FIGHT.sideGap[this.act - 1]); return; }
    const sc = L.sc;
    this.cleanLane(L);
    if (sc && sc.id === 'sentence') this.sentAt = G.simTime;
    const answered = !quiet && !this.queue.length && this.greedy();
    this.gapT = this.queue.length ? 0.06 : rand(...TW_FIGHT.gap[this.act - 1]);
    if (answered) this.gapT = 0.06;
    this.go('idle');
  }
  endScene(quiet) { this.endLane(this.main, quiet); }
  // anything a scene left behind: its ropes, its things, a held hunter
  cleanLane(L) {
    const S = L.S, P = G.player, who = L.who;
    if (L.sc && L.sc.id === 'otacks') delete P.moveMult;
    for (const T of who) if (T.st === 'scene' || T.st === 'close') { T.st = 'free'; T.dir = T.ang; T.enter('rest', T.ang); }
    if (who.includes(this.hollow)) { S.rope.off(); this.hollow.rig.noHook = false; }
    if (who.includes(this.hale)) { this.hale.rig.noAxe = false; if (this.hale.sharpUsed) { this.hale.sharp = false; this.hale.sharpUsed = false; } }
    if (who.length > 1) S.rope2.off();
    G.room.things = G.room.things.filter(q => q.twScene !== L.T);
    if (S.caught) { delete P.computePose; delete P.kdRoll; if (P.z > 0 && P.state !== 'knock') P.z = 0; }
    S.caught = false; S.scriptHits = false; L.blue = null; this.blues();
    L.T.carry = null; L.T.drag = null;
    L.sc = null; L.who = [];
  }
  cleanScene() { for (const L of this.lanes) { this.cleanLane(L); if (L !== this.main) L.st = 'free'; } }
  // a lane's move broken off
  abortLane(L) {
    if (L === this.main) { this.abortScene(); return; }
    this.cleanLane(L); L.st = 'free'; L.gap = 1; L.next = null;
  }
  abortScene() {
    const L = this.main;
    if (L.sc) this.cleanLane(L);
    else if (this.state === 'close' || this.state === 'setup') { this.cancelPlan(); this.queue = []; return; }
    else return;
    this.queue = []; this.go('idle'); this.gapT = 0.4;
  }
  // greed: someone still hitting them as a set ends gets one more
  greedy() {
    const P = G.player;
    if (G.lab || this.answered || P.dead || G.simTime - (this.struckAt || -9) > GREED.fresh || Math.random() > GREED.chance[this.act - 1]) { this.answered = false; return false; }
    const dH = dist(this.hale, P), dO = dist(this.hollow, P), ok = T => !['down', 'getup', 'reel'].includes(T.st);
    let list = [];
    if (dH < 260 && dO < 260 && ok(this.hale) && ok(this.hollow)) list = this.act > 1 ? ['cover', 'backs'] : ['cover'];
    else if (dH < GREED.near && ok(this.hale)) list = ['hbare', 'hhaft'];
    else if (dO < GREED.near && ok(this.hollow)) list = ['oheel'];
    if (!list.length) { this.answered = false; return false; }
    this.queue = [pick(list)]; this.answered = true;
    coolMove(this, this.queue[0], true);
    const T = this.nearer(P);
    Sfx.play(T.who === 'hale' ? 'twSnarl' : 'twCrack'); FX.ring(T.x, T.y, 30, 150, '#ff5a3c', 0.32, 7);
    T.flash = 0.12;
    return true;
  }

  // ------------------------------------------------------------ update

  update(dt) {
    this.flash -= dt;
    for (const T of this.pair) T.flash -= dt;
    if (this.state === 'corpse') { for (const T of this.pair) T.update(dt); this.sync(); return; }
    if (this.stutter > 0) { this.stutter -= dt; return; }
    this.t += dt;
    for (const T of this.pair) if (T.st !== 'down') T.stag = Math.max(0, T.stag - 2.5 * dt);
    if (TwFX.stop > 0) { G.hitstop = Math.max(G.hitstop || 0, Math.min(0.12, TwFX.stop)); TwFX.stop = 0; }
    const P = this.target();
    switch (this.state) {
      case 'intro': this.updateIntro(dt); break;
      case 'idle': {
        this.lookAgain();
        this.gapT -= dt;
        if (this.gapT > 0) break;
        if (this.act === 1 && this.hp <= this.least + 1 && !this.noose) { this.tie(); break; }
        // what comes next: the Sentence if the Noose is ready, else the next of the set
        const sentence = this.noose && this.able('sentence') && !G.player.wrap && (G.simTime - this.sentAt > TW_FIGHT.checkGap || (this.act === 1 && this.hp <= this.least + 1));
        if (!sentence && !this.queue.length) this.queue = this.nextSet();
        const id = sentence ? 'sentence' : this.queue[0];
        if (!id) break;
        // the brother it needs is busy on his own: a team move waits for him (he finishes, or is called off); a move of
        // his alone goes to his brother instead, who is free
        const busy = this.needs(id).filter(T => this.inSide(T));
        if (busy.length) {
          if (twWho(id) === 'both') { this.pendingTeam = true; this.waitT += dt; if (this.waitT < TW_FIGHT.teamWait) break; }
          else { const T = this.other(busy[0]), alt = T.st === 'free' && TW_SOLO[T.who].filter(m => this.able(m)); if (alt && alt.length) { this.startMove(this.sidePick(T) || pick(alt)); break; } this.gapT = 0.15; break; }
        }
        this.pendingTeam = false;
        if (sentence) { this.noose = false; this.queue = []; this.startMove('sentence'); break; }
        this.startMove(this.queue.shift());
        break;
      }
      // the brother whose move it is walks in until the hunter is about as far off as the film had him
      case 'close': {
        const id = this.then, T = this[twWho(id)], want = this.reachOf(id), d = dist(T, P);
        if (T.st !== 'close') { this.cancelPlan(); break; }
        if (d <= want + 30 || this.t > TW_FIGHT.close) { this.begin(id); break; }
        this.walk(T, P.x, P.y, dt, 20);
        break;
      }
      // both walk to where the scene starts them
      case 'setup': {
        const id = this.then, lock = TWM[id].at === 'lock';
        if (this.pair.some(T => T.st !== 'close')) { this.cancelPlan(); break; }
        if (!lock && this.t > 0.6 && Math.floor(this.t * 2) !== Math.floor((this.t - dt) * 2)) this.plan = this.place(id);
        let there = true;
        for (const q of ['hale', 'hollow']) { const g = this.startOf(id, q, this.plan); if (!this.walk(this[q], g.x, g.y, dt, 40)) there = false; }
        if (there || this.t > (lock ? TW_FIGHT.lockSetup : TW_FIGHT.setup)) this.begin(id);
        break;
      }
      case 'turn': this.updateTie(dt); break;
      case 'dying': this.updateDying(dt); break;
    }
    this.updateSide(dt);
    for (const T of this.pair) this.own(T, dt);
    const k = TW_FIGHT.tempo[this.act - 1];
    // (a brother in a scene is moved by it, in its lane; the rest by themselves)
    for (const T of this.pair) if (!this.lanes.some(L => L.sc && L.who.includes(T))) T.update(dt);
    if (this.state === 'move' && this.main.sc) this.updateLane(this.main, dt * k);
    if (this.side.st === 'move' && this.side.sc) this.updateLane(this.side, dt * k);
    TwFX.step(dt, (this.fxT += dt));
    this.sync();
  }

  // ------------------------------------------------------------ being hit

  partFor(src) {
    const T = this.nearer(src || G.player);
    if (T === this.hollow) return 'hook';
    return this.parts.hood.broken || (!this.parts.haft.broken && !onPart(this, 'hood')) ? 'haft' : 'hood';
  }
  partAt(name) {
    const H = this.hale, O = this.hollow, S = this.S;
    if (name === 'hood') { const h = H.rig.J && H.rig.J.head; return h ? { x: h.x, y: h.y, u: h.u, r: 26 } : { x: H.x, y: H.y, u: 120, r: 26 }; }
    if (name === 'haft') { const X = H.rig.J && H.rig.J.axe; if (X && !H.rig.noAxe) { const q = H.rig.axeAt(X.L / AU * 0.6); return { x: q.x, y: q.y, u: q.u, r: 30 }; } return { x: H.x, y: H.y, u: 60, r: 30 }; }
    // the hook: on the end of the rope if it is out, else in his hand
    if (S.rope.on && S.rope.hook && this.lanes.some(L => L.sc && L.who.includes(O))) { const e = S.rope.P[S.rope.N - 1]; return { x: e.x, y: e.y, u: e.u, r: 28 }; }
    const k = O.rig.hook && !O.rig.noHook ? O.rig.hook[O.rig.hook.length - 1] : O.rig.J && O.rig.J.aR[2];
    return k ? { x: k.x, y: k.y, u: k.u, r: 26 } : { x: O.x, y: O.y, u: 40, r: 26 };
  }
  breakPart(name) {
    const part = this.parts[name], at = this.partAt(name);
    part.broken = true; part.hp = 0;
    G.run.parts = (G.run.parts || 0) + 1;
    G.player.gainAuth(AUTH.part);
    Sfx.play('break'); feel(5, this);
    const cols = { haft: ['#55402c', '#2b1e14', '#c9784a'], hood: ['#3a3024', '#140e0a', '#e9e2d4'], hook: ['#5a5666', '#2c2a34', '#e9e2d4'] }[name];
    FX.burst(at.x, at.y, 30, cols[0], { speed: 520, life: 0.9, size: 9, up: 380, grav: 800, z: at.u + 10 });
    FX.bitBurst(at.x, at.y, at.u + 10, 34, { speed: 430, up: 380, life: 0.9, cols });
    if (name === 'haft') this.hale.sharp = false;
  }
  // a broken part cuts off whatever they were doing; the one it was broken off reels
  jar() {
    if (this.staged) return false;
    const T = this.nearer(G.player), L = this.laneOf(T);
    if (L) this.abortLane(L);
    if (L === this.main) { this.queue = []; this.gapT = PARTS.gap; }
    if (['down', 'getup'].includes(T.st)) return false;
    this.stopPrep(T); T.st = 'reel'; T.enter('reel', T.ang);
    Sfx.play(T.who === 'hale' ? 'twSnarl' : 'twCrack');
    return true;
  }
  knockDown(T, sec) {
    const L = this.laneOf(T);
    if (L) this.abortLane(L);
    this.stopPrep(T);
    T.st = 'down'; T.downT = sec; T.enter('down', T.ang);
    Sfx.play('twFall', 0.6); FX.dust(T.x, T.y, 14, null, { speed: 160, size: 10 });
  }
  onPerfectDodged(o, T) { this.addStagger(T || this.nearer(G.player), 20); }
  addStagger(T, v) {
    if (T.st === 'down' || this.staged) return;
    T.stag += v * 0.55 * TW_FIGHT.stagger;
    if (T.stag < PARTS.full) return;
    T.stag = PARTS.full;
    G.run.staggers++; G.player.gainAuth(AUTH.stagger);
    Sfx.play('stagger'); feel(5, T);
    FX.ring(T.x, T.y, 30, 260, '#ffe07a', 0.5, 8);
    this.knockDown(T, TW_FIGHT.down + holdFast());
  }
  takeHit(dmg, src, opts = {}) {
    if (this.staged) return null;
    const P = G.player, mine = src === P, T = this.nearer(src || P);
    // a counter on a blue move: the one whose move it was is knocked flat
    if ((this.blueNow || lateCounter(this, opts)) && mine && opts.counter) {
      const W = this[this.blueWho || 'hollow'];
      G.run.counters = (G.run.counters || 0) + 1;
      Sfx.play('counter'); feel(5, W);
      FX.ring(W.x, W.y, 20, 280, '#6ab8ff', 0.5, 10);
      FX.burst(W.x, W.y, 26, '#9fd0ff', { z: 90, speed: 480, life: 0.6 });
      P.gainAuth(AUTH.counter);
      this.hurt(W, dmg * 1.5);
      if (this.state !== 'dying') this.knockDown(W, TW_FIGHT.counterDown);
      return 'hit';
    }
    if (T.st === 'down') dmg *= 1.3;
    // a bare stitched side: a blow to Hale's head from in front always lands as a crit
    if (mine && T === this.hale && this.parts.hood.broken && !opts.crit && !opts.echo && Math.abs(angDiff(T.ang, angTo(T, P))) < HEAD.arc) {
      dmg *= CRIT; FX.text(T.x, T.y, 'OPEN', '#ffd75a', 12, 150);
    }
    if (mine) {
      this.struckAt = G.simTime;
      chipPart(this, this.partFor(P), dmg * partShare(this), opts.echo);
      // three running on one of them, from close: the other hauls him out of it
      const s = this.streak;
      if (s.who === T.who && G.simTime - s.at < 1.2) s.n++; else { s.who = T.who; s.n = 1; }
      s.at = G.simTime;
      if (s.n >= 3 && T === this.hale && this.act > 1 && dist(P, T) < 170 && this.hollow.st === 'free' && !['down', 'getup'].includes(T.st) && dist(T, this.hollow) > 250 && dist(T, this.hollow) < 700 && moveCooling(this, 'haul') === 0 && (!this.main.sc || twWho(this.main.sc.id) === 'hale')) {
        s.n = 0; coolMove(this, 'haul', true);
        this.abortLane(this.side); this.abortScene(); this.queue = ['haul']; this.gapT = 0;
      }
    } else if (P.wrap && T === this.hollow && this.main.sc && this.main.sc.id === 'sentence') P.struggle();   // (shadows on Hollow loosen the rope)
    T.hitAt = G.simTime;
    this.stopPrep(T);
    this.flash = 0.07; T.flash = 0.07;
    T.rig.flinch(opts.ang || angTo(src || P, T), 18);
    TwFX.hit(T, src || P);
    Sfx.play(T.who === 'hale' ? 'twHitHale' : 'twHitHollow');
    this.hurt(T, dmg);
    if (this.state !== 'dying') this.addStagger(T, mine ? opts.stagger || 1.5 : opts.stagger || 1);
    return 'hit';
  }
  // one bar, burned from Hale's end or from Hollow's
  hurt(T, v) {
    v = Math.min(v, this.hp - this.least);
    if (v <= 0) return;
    this.dmg[T.who] += v; this.hp -= v;
    if (this.hp <= 0) this.die();
  }

  // ------------------------------------------------------------ staged moments (kept simple; see the sealed file)

  updateIntro(dt) {
    if (this.once('setup')) { Stage.letterbox(true); G.lockInput = true; }
    const H = this.hale, O = this.hollow;
    for (const t of [0.6, 1.3, 2.0]) if (this.t >= t && this.once('whet' + t)) Sfx.play('twWhet');
    if (this.t > 2.2 && this.once('lit')) { H.litOn = 1; O.litOn = 1; Sfx.play('twRoar'); }
    this.stand(H, angTo(H, G.player), dt, 1.2); this.stand(O, angTo(O, G.player), dt, 1.2);
    if (this.t < 3.6) return;
    H.litOn = 0; O.litOn = 0;
    Stage.letterbox(false); G.lockInput = false;
    this.go('idle'); this.gapT = 0.6;
  }
  // The Tie: the turn to the second act
  tie() {
    this.queue = []; this.abortLane(this.side); this.abortScene(); this.pendingTeam = false;
    Stage.letterbox(true); Stage.darken(0.12);
    for (const q of G.projectiles) if (q.team === 'foe') q.dead = true;
    for (const T of this.pair) { this.stopPrep(T); if (T.st !== 'free') { T.st = 'free'; T.enter('rest', T.ang); } }
    this.go('turn');
  }
  updateTie(dt) {
    const H = this.hale, O = this.hollow, S = this.S, P = G.player;
    const hx = PIT.cx - 40, hy = PIT.cy + 30, face = angTo({ x: hx, y: hy }, P), bx = hx - Math.cos(face) * 46, by = hy - Math.sin(face) * 46;
    if (this.t < 2.4) { if (this.walk(H, hx, hy, dt, 18)) this.stand(H, face, dt, 3); if (this.walk(O, bx, by, dt, 18)) this.stand(O, face, dt, 3); }
    else { this.stand(H, face, dt, 3); this.stand(O, face, dt, 3); }
    if (this.t > 2.5 && this.once('knot')) { S.rope2.set({ A: TwR.hand(S, 'hollow', 'R'), B: TwR.belt(S), slack: 0.02, hook: false, fresh: true }); Sfx.play('twKnot'); }
    if (this.t > 3.1 && this.once('lit')) { H.litOn = 1; O.litOn = 1; S.rope2.litGo = 1; this.act = 2; Sfx.play('twRoar'); Cam.shake(6, 0.4); FX.ring(H.x, H.y, 30, 300, '#e9e2d4', 0.5, 8); }
    if (this.t < 4.4) return;
    S.rope2.off(); H.litOn = 0; O.litOn = 0;
    Stage.letterbox(false); Stage.darken(0);
    this.nextAct(2);
  }
  nextAct(n) {
    this.act = n; this.setIdx = 0; this.queue = []; this.enrage = Math.floor(this.enrage / 2);
    this.go('idle'); this.gapT = 0.7;
  }
  die() {
    if (this.state === 'dying') return;
    this.hp = 0; this.queue = [];
    this.cleanScene();
    G.lockInput = true; Stage.letterbox(true);
    feel(6, this); Sfx.intensity(false);
    G.hazards = []; G.projectiles = G.projectiles.filter(q => q.team !== 'foe');
    if (G.player.wrap) G.player.freed();
    for (const T of this.pair) { T.st = 'dead'; T.litOn = 0; T.enter('fall', T.ang); }
    Sfx.play('twFall', 1);
    this.go('dying');
  }
  updateDying(dt) {
    if (this.t > 0.9 && this.once('thud')) { Cam.shake(8, 0.4); for (const T of this.pair) FX.dust(T.x, T.y, 18, null, { speed: 180, size: 11 }); }
    if (this.t < 3.6) return;
    this.state = 'corpse';
    Stage.letterbox(false);
    onBossDead();
  }
  labForm(a) { this.act = Math.min(2, a); this.setIdx = 0; }

  // ------------------------------------------------------------ drawing

  drawUnder(g) {
    const S = this.S;
    for (const L of this.lanes) if (L.sc && L.T.def) twIn(L.T, () => L.T.marks(g));
    TwFX.drawUnder(g); S.rope.draw(g, true); S.rope2.draw(g, true);
  }
  drawOver(g) {
    const S = this.S;
    S.rope.draw(g, false); S.rope.drawHook(g); S.rope2.draw(g, false); S.rope2.drawHook(g); TwFX.drawOver(g);
    for (const L of this.lanes) if (L.sc && L.T.def) twIn(L.T, () => L.T.over(g));
  }
  drawBody(ctx, T, lit) {
    T.lit = lit;
    const tint = T.flash > 0 ? { color: '#ffffff', a: Math.min(0.16, T.flash * 3) } : null;
    T.draw(ctx, { tint, jolt: G.hitstop > 0 && T.flash > 0 ? 1.5 : 0 });
  }
  drawGround() {}
  draw(ctx) { this.drawBody(ctx, this.hale, this.lit); }
  // the bar: burned from Hale's end on the left and Hollow's on the right; a stagger bar under each half
  drawBar(bx, by, bw, col) {
    // (what is gone, split the way the two of them have been hurt; even if nobody has hurt either yet)
    const lost = Math.max(0, this.maxHp - this.hp), d = this.dmg.hale + this.dmg.hollow, k = d > 0 ? this.dmg.hale / d : 0.5;
    twBar(bx, by, bw, 14, lost * k / this.maxHp, 1 - lost * (1 - k) / this.maxHp, col);
    const w = bw / 2 - 150;
    for (const [T, x, al] of [[this.hale, bx + 110, 'left'], [this.hollow, bx + bw / 2 + 40, 'right']]) {
      bar(x, by + 22, w, 6, T.stag / PARTS.full, T.st === 'down' ? '#ffffff' : '#ffd75a');
      txt(T.who === 'hale' ? 'HALE' : 'HOLLOW', al === 'left' ? x - 8 : x + w + 8, by + 28, 10, '#d8cbb4', al === 'left' ? 'right' : 'left', 700, 2);
    }
    tipFor(bx, by - 4, bw, 22, () => [['ONE LIFE', 'title'], ['Hurting Hale burns the bar from the left; hurting Hollow burns it from the right.'], [`HALE ${Math.round(this.dmg.hale / this.maxHp * 100)}%   HOLLOW ${Math.round(this.dmg.hollow / this.maxHp * 100)}%`, 'num']]);
  }
}
// the same choices as the other bosses
for (const f of ['go', 'once', 'target', 'lookAgain', 'choose']) Twins.prototype[f] = Ashfang.prototype[f];
Twins.prototype.snarl = function () { Sfx.play('twSnarl'); };

// a bar lit only from k0 to k1 (the same look as pixui's bar)
function twBar(x, y, w, h, k0, k1, color) {
  inPixels(M => {
    const X = Math.round(M.a * x + M.e), Y = Math.round(M.d * y + M.f), W = Math.round(M.a * w), H = Math.max(2, Math.round(M.d * h));
    const R = (rx, ry, rw, rh, c) => { if (rw > 0 && rh > 0) { ctx.fillStyle = c; ctx.fillRect(rx, ry, rw, rh); } };
    const tone = (f, up) => toneOf(color, f, up);
    R(X - 1, Y - 2, W + 2, H + 4, '#04050f'); R(X - 2, Y - 1, W + 4, H + 2, '#04050f');
    R(X - 1, Y - 1, W + 2, 1, '#2c3a64'); R(X - 1, Y + H, W + 2, 1, '#4a5c90'); R(X - 1, Y, 1, H, '#2c3a64'); R(X + W, Y, 1, H, '#2c3a64');
    R(X, Y, W, H, '#0c1126'); R(X, Y, W, 1, '#060814');
    const a = Math.round(W * clamp(k0, 0, 1)), b = Math.round(W * clamp(k1, 0, 1)), f = Math.max(0, b - a);
    if (!f) return;
    R(X + a, Y, f, H, color);
    R(X + a, Y, f, Math.max(1, Math.round(H * 0.3)), tone(0.75, 95));
    if (H > 2) R(X + a, Y + H - Math.max(1, Math.round(H * 0.28)), f, Math.max(1, Math.round(H * 0.28)), tone(0.62));
    if (a > 0) R(X + a, Y, 1, H, tone(0.55, 125));
    if (b < W) R(X + b - 1, Y, 1, H, tone(0.55, 125));
  });
}

BOSSES.twins = {
  name: 'Hale and Hollow', title: 'THE TWIN EXECUTIONERS', bar: 'HALE AND HOLLOW', size: 66, him: 'them',
  tones: ['#e9e2d4', '#ffffff', '#140e0a', '#c9b8a4'],
  act2: ['#ffffff', '#d8cbb4'],
  xp: 1700, will: 9, par: [310, 400], noArise: true,
  trick: run => ['Cut down', Math.min(10, (run.cut || 0) * 5 + (run.hookedHale || 0) * 3 + (run.counters || 0))],
  earned: run => ({ wNopot: run.potions === 0, wFast: run.time < 300, wParts: (run.parts || 0) >= 2, wNohit: run.hits === 0, wHook: (run.hookedHale || 0) >= 2 }),
  record: s => ({ clears: (s.bosses.twins || {}).clears || 0, best: (s.bosses.twins || {}).best || null }),
  won(s, time) { const r = this.record(s); s.bosses.twins = { clears: r.clears + 1, best: r.best === null || time < r.best ? time : r.best }; },
  place(room) {
    TwYard.plant(room);
    return new Twins(room);
  },
  rise() { Sfx.play('twRoar'); },
  status(b) {
    const out = [];
    if (b.hale.sharp) out.push({ id: 'sharp', kind: 'buff', icon: 'slash', col: 'orange', name: 'SHARP', say: "Hale's next blow hits 35% harder. He sharpens his axe when nobody has hit him for a while; any hit stops him." });
    if (b.hale.st === 'prep') out.push({ id: 'whet', kind: 'buff', icon: 'slash', col: 'tan', name: 'SHARPENING', left: Math.max(0, b.hale.act.dur - b.hale.t), say: 'Hale is sharpening his axe. Hit him to stop it.' });
    if (b.noose) out.push({ id: 'noose', kind: 'buff', icon: 'thread', col: 'white', name: 'NOOSE READY', say: "Hollow's next throw is the Noose. Caught, you are held at the block while Hale raises his axe: press any attack, again and again, to break the rope first." });
    if (b.hollow.st === 'prep') out.push({ id: 'knot', kind: 'buff', icon: 'thread', col: 'tan', name: 'TYING A NOOSE', left: Math.max(0, b.hollow.act.dur - b.hollow.t), say: 'Hollow is tying a noose. Hit him to stop it.' });
    return out;
  },
  lab: ['hdrop', 'hmow', 'hhaft', 'hshoulder', 'hround', 'hbare', 'hdrag', 'hquarter', 'ohook', 'olash', 'oheel', 'oswing', 'oloops', 'ogrit', 'ofeint', 'otacks', 'otrip', 'opossum', 'ocheap',
    'block', 'line', 'vault', 'cover', 'tohale', 'lift', 'relay', 'clothes', 'gate', 'stripes', 'backs', 'longswing', 'tripdrop', 'blind', 'lowmow', 'underarm', 'hauled', 'haul', 'sentence'],
  labAct(b, a) { b.labForm(a); },
  labCheck: ['THE SENTENCE', b => { b.queue = []; if (b.state === 'idle') b.startMove('sentence'); }],
};

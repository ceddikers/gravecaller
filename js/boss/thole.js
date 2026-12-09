'use strict';
// Thole, the Unyielding: the last boss of the D rank (tools/corrupted-knight/FIGHT-PLAN.md).
//
// He can't put anyone down, so whatever he lets go of comes back to him or keeps hold of him. As a
// knight, his own blows end dead still and the rot's never do. Once he gives in, every attack has a
// second half.
//
// All his movement is in thole-acts.js and thole-staged.js, and his energy moves are in thole-beam.js
// and thole-energy.js. A move here says which action it plays, how he aims it, where it hits and when
// it is over. Its times are the action's own, so what he does, what is painted and what hits can't
// drift apart. Distances along the floor inside a move are in art pixels, like the actions'.

const TH_MID = { x: PIT.cx, y: PIT.cy };
// What each kind of blow does. shove: how far it throws you. down: true knocks you down, false never does
const TH_BLOWS = {
  cut: { dmg: 15 }, fell: { dmg: 23, shove: 480 }, litter: { dmg: 20, shove: 520 }, arm: { dmg: 24, shove: 520, down: true }, drag: { dmg: 13, shove: 260 },
  pair: { dmg: 17, down: false }, drop: { dmg: 18, shove: 520, down: true },
  bolt: { dmg: 22, shove: 560, down: true }, smash: { dmg: 17, shove: 440 }, whip: { dmg: 24, shove: 520, down: true }, after: { dmg: 13 }, rend: { dmg: 18 }, tear: { dmg: 12, shove: 240 },
  orbs: { dmg: 13, down: false }, home: { dmg: 14, shove: 200, down: false }, roots: { dmg: 18, shove: 420 }, heart: { dmg: 28, shove: 800 }, crash: { dmg: 16, shove: 440, down: true },
  outcry: { dmg: 29, shove: 620 }, hold: { dmg: 34, shove: 900 }, rim: { dmg: 7, shove: 460, down: false }, grasp: { dmg: 10, shove: 170 },
};

// aim: [from, to, radians a second]: when he turns to follow you. The first one also sets how far he
//   goes: raw and near stretch his reach so that, once he has gone raw, you are near units ahead.
//   fit: the least and most it can be stretched
// hits: t (when it lands), w (when it is first painted), next (when its outline first shows), lock (when
//   its mark stops following him; aim's first end if it isn't said), to (it runs along its lane from t
//   until then), g (drawn as one with others of the same g), and at(b): its shape, or several
// blue: until when a Counter stops it. end: when he can do something else. link: when he can go on to the
//   next move of a set, or answer someone greedy (see moveOver)
// spot(b): where he goes first. sfx: [when, sound, ...]
const THM = {
  drill: {
    end: 2.65, link: 2.36, aim: [[0, 0.4, 4], [0.9, 1.6, 2.4]], raw: [27, 60], near: 120, fit: [0.5, 2.8],
    hits: [{ t: 0.66, w: 0, blow: 'cut', at: b => thAtCone(b, 27, -8, 2.5, 190) }, { t: 2, w: 0.7, next: 0, lock: 1.6, blow: 'fell', at: b => thAtLane(b, 60, -10, 250, 100) }],
    sfx: [[0.02, 'thSteel'], [0.6, 'thCut', 0], [1.3, 'thSteel'], [1.93, 'thCut', 1], [2.02, 'thStill']],
  },
  litter: {
    end: 2.2, link: 1.55, aim: [[0, 0.58, 3.6]], raw: [82], near: 40, fit: [0.7, 2.2], blue: 1,
    hits: [{ t: 0.86, to: 1.06, w: 0, blow: 'litter', at: b => thAtLaneTo(b, 0, 0, 82, 64, b.parts.blade.broken ? 72 : 104) }],
    sfx: [[0.02, 'counterTell'], [0.84, 'thCut', 2], [1.62, 'thRot']],
  },
  notmine: {
    end: 3.4, link: 3.15, aim: [[0, 0.46, 4], [0.6, 1.25, 2.2]], raw: [46, 46], near: 118, fit: [0.4, 3.2],
    hits: [{ t: 1.71, w: 0.5, lock: 1.25, blow: 'arm', at: b => thAtCircle(b, 46, 62, -6, b.parts.shoulder.broken ? 96 : 124) }, { t: 2.9, w: 1.75, lock: 1.8, blow: 'drag', at: b => thAtLane(b, 66, -8, b.parts.shoulder.broken ? 150 : 250, 116) }],
    sfx: [[0.02, 'thSteel'], [0.5, 'thRot', 1], [1, 'thVoices'], [1.6, 'thHeave'], [1.71, 'thSlam', 1], [2.5, 'thDrag']],
  },
  pair: {
    end: 3.35, aim: [[0, 0.85, 1.8], [1.65, 2.2, 1.2]],
    // one bolt of each pair comes at you, so you can't just stand where you are
    way: (b, q, a) => a + (b.body.t < 1.5 ? -TH_PAIR.shots[0][1] : -TH_PAIR.shots[1][1]) + Math.atan(TH_PAIR.gap / Math.max(120, dist(b, q))) * b.hand,
    sfx: [[0.4, 'thGather', 1], [1.48, 'thBolts'], [1.8, 'thGather', 2], [2.74, 'thBolts'], [2.86, 'thStill']],
  },
  spasm: { end: 3.3, aim: [], sfx: [[0.25, 'thRot', 1], [0.8, 'thRot'], [1.2, 'thVoices'], [1.82, 'thSlam', 0]] },
  drop: {
    end: 2.2, wild: 1, aim: [[0, 0.6, 2]],
    hits: [{ t: 1.36, w: 0, blow: 'drop', at: b => thAtCircle(b, 0, 43, 0, 150) }],
    sfx: [[0.02, 'thRot', 1], [0.5, 'thVoices'], [1.34, 'thSlam', 1]],
  },
  stand: { end: 1.9, wild: 0, aim: [], sfx: [[0.1, 'thDrag'], [0.5, 'thRot', 1], [1, 'thStill']] },

  bolt: {
    end: 3.05, link: 2.35, aim: [[0, 0.82, 3]], raw: [150], near: 50, fit: [0.5, 2], blue: 1.24,
    hits: [{ t: 1.12, to: 1.58, w: 0, g: 1, blow: 'bolt', at: b => thAtLaneTo(b, 0, 0, 150, 24, b.parts.blade.broken ? 76 : 112) }, { t: 1.58, w: 0, g: 1, blow: 'smash', at: b => thAtCircle(b, 150, 2, 0, 132) }],
    sfx: [[0.02, 'counterTell'], [0.1, 'thHiss'], [1.1, 'thLeap'], [1.58, 'thSlam', 1], [1.8, 'thTumble']],
  },
  whip: {
    end: 2.75, link: 2.36, aim: [[0, 0.95, 3]], raw: [34], near: 84, fit: [0.4, 3],
    hits: [{ t: 1.34, w: 0, blow: 'whip', at: b => thAtCircle(b, 34, 44, 0, 152) }, { t: 1.97, w: 1.22, next: 0.4, blow: 'after', at: b => thAtCircle(b, 108, -12, 0, 104) }],
    sfx: [[0.1, 'thCreak'], [1.2, 'thHeave'], [1.34, 'thSlam', 1], [1.97, 'thSlam', 0]],
  },
  rend: {
    end: 3.75, link: 3.2, aim: [[0, 1.05, 2.4]], raw: [156], near: 60, fit: [0.8, 1.7],
    hits: [{ t: 1.52, w: 0, g: 1, blow: 'rend', at: b => thAtCircle(b, 26, 52, 0, 118) }, ...[1.93, 2.23, 2.51, 2.77].map((t, i) => ({ t, w: 0, g: 1, blow: 'tear', at: b => thAtCircle(b, 50 + i * 26, 38, 0, 104) }))],
    sfx: [[0.05, 'thCreak'], [0.6, 'thHiss'], [1.4, 'thHeave'], [1.52, 'thSlam', 0], [1.92, 'thTear'], [2.22, 'thTear'], [2.5, 'thTear'], [2.76, 'thTear', 1], [3.1, 'thTumble']],
  },
  home: {
    end: 7.05, aim: [],
    sfx: [[0.3, 'thGather', 1], [1.28, 'thThrow'], [2.06, 'thOrb'], [2.5, 'thLeap'], [3, 'thSlam', 0], [3.2, 'thCall'], [6.05, 'thTumble']],
  },
  roots: {
    end: 5.6, aim: [[0, 0.7, 3]], hits: [{ t: 1.1, w: 0, quiet: true, blow: 'smash', at: b => thAtCircle(b, 16, 42, 0, 110) }],
    sfx: [[0.05, 'thCreak'], [0.95, 'thHeave'], [1.1, 'thSlam', 1], [1.1, 'thFloor'], [1.25, 'thTear'], [1.41, 'thTear', 1], [1.5, 'thGather', 2], [2.65, 'thHands'], [3.8, 'thDrag'], [4.18, 'thCreak'], [4.34, 'thTear'], [4.5, 'thTear', 1]],
  },
  heart: { end: 6.05, aim: [[0, 0.5, 3]], sfx: [[0.1, 'thGather', 1], [1.2, 'thGather', 2], [2.35, 'thHush'], [3.05, 'thBlast'], [3.75, 'thSlam', 1]] },
  outcry: {
    end: 6.6, aim: [[0, 0.95, 1.3]],
    // across the arena from you
    spot: b => { const a = angTo(TH_MID, G.player); return Math.hypot(G.player.x - PIT.cx, G.player.y - PIT.cy) < 60 ? { x: PIT.cx - Math.cos(b.ang) * 300, y: PIT.cy - Math.sin(b.ang) * 300 } : { x: PIT.cx - Math.cos(a) * 300, y: PIT.cy - Math.sin(a) * 300 }; },
    sfx: [[0.1, 'thVoices'], [0.55, 'thCharge'], [2.75, 'thHush'], [3.08, 'thBeam'], [5.15, 'thTumble']],
  },
  hold: { end: 10, aim: [[0, 0.5, 3]], spot: () => ({ x: PIT.cx, y: PIT.cy }), sfx: [[0.1, 'thVoices'], [0.8, 'thGather', 1], [2.2, 'thGather', 2], [3.6, 'thGather', 2], [5, 'thGather', 2], [6.2, 'thHush'], [7, 'thBlast'], [7.7, 'thSlam', 1]] },
};
// Shapes in front of him. Each starts from where he will be once he has gone raw
// Which side of Outcry's beam it has already swept
const thPast = Math.sign(thBeamTurn(TH_BEAM.go) - thBeamTurn(TH_BEAM.stop));
function thAtCircle(b, raw, f, s, r) { const p = b.body.ahead(raw, f, s); return Shape.circle(p.x, p.y, r); }
function thAtCone(b, raw, f, span, r) { const p = b.body.ahead(raw, f); return Shape.cone(p.x, p.y, b.body.dir, span, r); }
function thAtLane(b, raw, f, len, w) { const p = b.body.ahead(raw, f); return Shape.lane(p.x, p.y, b.body.dir, len, w); }
// from here to wherever he gets to
function thAtLaneTo(b, raw, f, to, past, w) { const p = b.body.ahead(raw, f), q = b.body.ahead(to, past); return Shape.lane(p.x, p.y, b.body.dir, Math.max(40, dist(p, q)), w); }

const TH_FIGHT = {
  hp: 36000, r: 50, might: 3.8, pace: [140, 470], haste: 820,
  // how much bigger his blows (and their marks) are than his animations first gave them (bigger() in framework.js)
  reach: 1.2,
  acts: [
    { name: 'His', gate: 0.6, slow: 9, sets: [['drill', 'litter'], ['litter', 'drill', 'notmine'], ['pair', 'litter', 'drill'], ['drill', 'drill', 'litter'], ['notmine', 'litter'], ['spasm', 'drill'], ['litter', 'pair', 'litter', 'drill'], ['notmine', 'drill', 'litter']] },
    { name: 'Theirs', gate: 0.2, slow: 10, sets: [['bolt', 'whip'], ['home', 'bolt'], ['rend', 'whip', 'bolt'], ['roots', 'whip', 'rend'], ['outcry'], ['bolt', 'bolt', 'heart'], ['home', 'whip', 'bolt'], ['rend', 'bolt', 'whip']] },
    // both of them, turn about
    { name: 'Nobody Left Behind', gate: 0, slow: 8, sets: [['drill', 'litter', 'pair'], ['drop', 'whip', 'home'], ['outcry'], ['stand', 'notmine', 'litter', 'drill'], ['drop', 'roots', 'heart'], ['bolt', 'whip', 'rend'], ['stand', 'pair', 'litter', 'drill']] },
  ],
  gap: [[0.15, 0.4], [0.1, 0.35], [0.05, 0.25]],
  holdAt: 0.42,
  // how much faster than its action each act's blows are (only the moves in TH_GRASP.with: the rest keep their own time)
  tempo: [1.08, 1.11, 1.14],
  // the hands along the wall: how far in they reach, in each act, and how long you can stand among them
  rim: [0, 62, 88], grip: 0.65,
  // how much longer he stays down after Outcry or Reaching without his spine, and for each thread cut
  spine: 1.3, thread: 0.45,
};
// Once he has given in, hands come up out of the floor under you as well. every: how often, in each act.
// with: the moves they come up during (and between moves). Nothing that fills the arena is one of them
const TH_GRASP = { every: [null, [2.4, 3.4], [1.8, 2.6]], with: ['bolt', 'whip', 'rend', 'drill', 'litter', 'notmine'] };
function thGrasp(b, x, y) {
  Sfx.play('thTear');
  const paint = (g, q) => {
    const L = PixLayer.begin(g), tk = Math.floor(G.time * 14), [X, Y] = thScr(q.x, q.y).map(Math.round), age = q.t - q.wait;
    if (age < 0) {
      // the rot wells up through the floor first, and fingers start to show
      const k = smooth(clamp(q.t / q.wait, 0, 1));
      for (const [grow, c] of [[1, TH_RAY[1]], [0, TH_RAY[0]]]) for (let i = 0; i < 7; i++) { const a = hash2(i, q.id, 3) * TAU, d = 9 * k * hash2(i, q.id, 4), r = (3 + 5 * hash2(i, q.id, 5)) * k + grow; L.oval(X + Math.cos(a) * d, Y + Math.sin(a) * d * 0.55, r, r * 0.55, c); }
      if (k > 0.35) for (let i = 0; i < 3; i++) thArmPx(L, X + (i - 1) * 10, Y + (i === 1 ? 3 : 0), 4 + 4 * k, tk, q.id + i);
    } else {
      const up = easeOut(clamp(age / 0.1, 0, 1)) * (1 - smooth(clamp((age - 0.34) / 0.34, 0, 1)));
      for (const [grow, c] of [[1, TH_RAY[1]], [0, TH_RAY[0]]]) L.oval(X, Y, (14 + grow) * clamp(1.6 - age * 1.6, 0, 1) + grow, (8 + grow) * clamp(1.6 - age * 1.6, 0, 1) + grow, c);
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + q.id, d = i ? 13 : 0; thArmPx(L, Math.round(X + Math.cos(a) * d), Math.round(Y + Math.sin(a) * d * 0.5), (24 + 12 * hash2(i, q.id, 6)) * up, tk, q.id + i); }
    }
    L.end();
  };
  return new Stray(b, x, y, {
    r: 64, wait: 1.15, stay: 0.7, paint,
    land: q => {
      Sfx.play('thHands', 0.6); Cam.shake(6, 0.18);
      FX.bitBurst(q.x, q.y, 6, 8, { cols: TH_ROCK_BITS[q.id % 3], speed: 190, up: 400, life: 0.7 });
      FX.bitBurst(q.x, q.y, 8, 6, { cols: TH_GREEN, speed: 150, up: 320, life: 0.5 });
      FX.dust(q.x, q.y, 4, null, { speed: 150, up: 120, size: 9 });
      q.strike(TH_BLOWS.grasp.dmg * b.dmgMult, TH_BLOWS.grasp.shove);
    },
  });
}
// What he can answer someone greedy with, in each of his forms
const TH_ANSWERS = { man: ['drill', 'litter'], wild: ['whip', 'rend'] };
const TH_PARTS = { shoulder: 1700, blade: 1700, spine: 1500 };

// A low slab set in the floor. The rot can't get through one until he breaks it.
class ThSlab {
  constructor(x, y, seed) { Object.assign(this, { x, y, z: 0, r: 62, flat: true, thing: true, gone: false, broken: false, seed, st: {} }); this.paint(); }
  update() {}
  drawGround() {}
  smash(ang) {
    if (this.broken) return;
    this.broken = true;
    this.paint();
    TholeRed.broke(this);   // (Red: boss/thole-red.js)
    Sfx.play('collapse'); Cam.shake(9, 0.3);
    FX.dust(this.x, this.y, 18, ang, { speed: 260, size: 12 });
    FX.bitBurst(this.x, this.y, 8, 30, { speed: 340, up: 340, life: 0.9, cols: ['#a8b09a', '#66726a', '#283234'] });
  }
  paint() {
    const W = 34, H = 17, C = ['#0e1215', '#1d2528', '#2f3a3c', '#46524f', '#5f6b63', '#828c7a'].map(PK), bad = this.broken, rnd = (x, y) => hash2(x, y, this.seed);
    prBegin(-W - 6, -H - 6, W + 6, H + 8);
    prPart();
    const crack = (x, y) => bad && (Math.abs(y - Math.sin(x * 0.21 + this.seed) * 5 - x * 0.16) < 1.6 || Math.abs(x + 7 - Math.sin(y * 0.4 + this.seed) * 3) < 1.4 || Math.abs(x - 15 + y * 0.5) < 1.2);
    for (let y = -H; y <= H + 3; y++) for (let x = -W; x <= W; x++) {
      // a broken one has sunk, and its corners have come away
      if (bad && ((x < -W + 9 && y > H - 9 - rnd(x >> 1, 3) * 4) || (x > W - 11 && y < -H + 8 + rnd(x >> 1, 4) * 4))) continue;
      if (y > H) { prDot({ x, y }, C[0]); continue; }
      const edge = Math.min(W - Math.abs(x), H - Math.abs(y)), worn = rnd(x >> 2, y >> 1) > 0.8 ? 1 : 0;
      let v = crack(x, y) ? 0 : edge < 2 ? (y < 0 || x < 0 ? 5 : 2) : edge < 4 ? 3 : edge < 5 ? 1 : 3 - worn + (bayer(x, y) < 0.14 ? 1 : 0);
      // cut into it: two poles, and what is slung between them
      if (!crack(x, y) && edge > 7) {
        if (Math.abs(Math.abs(y) - 6) < 1 && Math.abs(x) < 25) v = Math.abs(y) > 6 ? 4 : 1;
        else if (Math.abs(y) < 5 && Math.abs(x) < 18 && modp(x + Math.round(Math.abs(y) * 0.5), 6) === 0) v = 1;
      }
      prDot({ x, y }, C[v]);
    }
    sprKeep(this.st, true, null);
  }
}

// His Arise (see ariseStep): walk: seconds to reach the hunter's side; speed: walking; howl: the sword lifted (the
// word lands).
const TH_RISE = { walk: 1.3, speed: 130, get howl() { return SURGE.top + 0.6 + this.walk + 0.3; } };
// Beside the hunter, a step ahead of him and to the far side from the viewer, so neither hides the other.
function besideSpot(p, H) {
  const d = Math.max(1, dist(p, H)), u = { x: (H.x - p.x) / d, y: (H.y - p.y) / d }, n = u.x > 0 ? { x: u.y, y: -u.x } : { x: -u.y, y: u.x };
  const side = n.y < 0 ? n : { x: -n.x, y: -n.y }, q = { x: p.x + side.x * 60 + u.x * 75, y: p.y + side.y * 60 + u.y * 75, r: 40 };
  keepInRoom(q); return q;
}

class Thole {
  constructor(x, y) {
    this.isBoss = true; this.team = 'foe'; this.type = 'thole'; this.name = 'THOLE'; this.nameAt = 2.5;
    this.r = TH_FIGHT.r; this.z = 0;
    this.maxHp = this.hp = TH_FIGHT.hp;
    this.body = new ThBody(x, y, Math.PI / 2);
    Object.assign(this.body, { real: true, vx: 0, vy: 0, pace: 0, hurt: (blow, got, shapes, ang) => this.land(blow, got, shapes, ang) });
    this.body.play('roam1', Math.PI / 2);
    this.body.x = x; this.body.y = y; this.body.rig.reset(x, y, Math.PI / 2);
    this.body.rig.onStep = (ft, sp) => { if (this.z < 8 && !this.dark) { Sfx.play(this.wild ? 'thClaw' : 'thStep'); if (!this.wild || Math.random() < 0.4) FX.dust(ft.x, ft.y, 1, null, { speed: 50, size: 5, life: 0.3 }); } };
    this.rig = this.body.rig;
    this.state = 'intro'; this.t = 0; this.did = {};
    this.act = 1; this.setIdx = 0; this.queue = []; this.loops = 0; this.enrage = 0; this.gapT = 1;
    this.stagger = 0; this.flash = 0; this.stutter = 0; this.downT = 0; this.hurtT = 0;
    this.parts = bossParts(TH_PARTS);
    this.wild = false; this.move = null; this.marks = []; this.hand = 1; this.held = 1; this.dark = 0; this.cuts = 0; this.seed = 0;
    this.check = null; this.holdDone = false; this.rim = 0; this.rimTo = 0; this.gripT = 0; this.motes = []; this.litT = 0.5;
    this.tgt = null; this.dead = false; this.log = [];
    this.sync();
    if (isRed()) TholeRed.init(this);   // (the Red Watch Hall: boss/thole-red.js)
  }

  sync() { const b = this.body; this.x = b.x; this.y = b.y; this.z = b.z; this.ang = b.ang + (b.late || 0); }
  put(x, y, ang) { const B = this.body; Object.assign(B, { x, y, z: 0, ang, dir: ang, late: 0, vx: 0, vy: 0 }); this.rig.reset(x, y, ang); this.sync(); this.px = x; this.py = y; }
  get slabs() { return G.room && G.room.slabs || []; }
  get rays() { return this.body.rays; }
  get down() { return ['down', 'dying', 'corpse'].includes(this.state); }
  get head() { const J = this.rig.J; return J ? { x: J.head.x, y: J.head.y } : { x: this.x, y: this.y }; }
  get dmgMult() { return TH_FIGHT.might * TholeRed.might(this) * (1 + this.enrage * 0.1); }
  get staged() { return ['intro', 'change', 'rise', 'dying', 'corpse'].includes(this.state); }
  get untimed() { return this.state === 'change' || this.state === 'rise'; }
  light() { const c = this.rig.c; return { col: this.red ? TholeRed.light() : [150, 225, 60], a: (0.2 + c.hot * 0.36 + c.orb * 0.3) * (1 - this.dark), r: 240 + c.hot * 130 + c.orb * 150 }; }

  // ------------------------------------------------------------ choreography

  nextSet() { this.queue = nextSetOf(this, (this.red ? TH_RED_ACTS : TH_FIGHT.acts)[this.act - 1], 4); }

  startMove(m) {
    this.choose();
    this.log.push({ m, t: G.run.time });
    if (this.log.length > 10) this.log.shift();
    const A = TH_ACTS[((this.red && THM_RED[m]) || THM[m]).act || m];
    // already up, or already down
    if (m === (this.wild ? 'drop' : 'stand')) { this.endMove(); return; }
    // in the other form: he changes first
    if (m !== 'drop' && m !== 'stand' && !!A.wild !== this.wild) { this.queue.unshift(m); m = this.wild ? 'stand' : 'drop'; }
    const M = (this.red && THM_RED[m]) || THM[m], to = M.spot && M.spot(this);
    if (to && dist(this, to) > 60) { this.then = m; this.to = to; this.from = dist(this, to); this.roam(); this.go('goto'); Sfx.play('thScuttle'); return; }
    this.begin(m);
  }

  begin(m) {
    const M = (this.red && THM_RED[m]) || THM[m], B = this.body, q = this.target();
    this.move = m; this.M = M; this.si = 0; this.asked = false; this.hand = pick([-1, 1]); this.cuts = 0; this.spared = false; this.run1 = {};
    let dir = angTo(this, q);
    if (M.way) { B.t = 0; dir = M.way(this, q, dir); }
    if (m === 'home') {
      // the five come down round the middle of the arena, or a little your side of it, and he leaps in among them
      const a = angTo(TH_MID, q), k = Math.min(110, Math.hypot(q.x - PIT.cx, q.y - PIT.cy)), at = { x: PIT.cx + Math.cos(a) * k, y: PIT.cy + Math.sin(a) * k };
      if (dist(this, at) > 30) dir = angTo(this, at);
      B.play('home', dir, true);
      B.fit = clamp(dist(this, at) / (112 * AU), 0.1, 3.4);
      const n = this.parts.shoulder.broken ? 3 : 5;
      B.en.orbs = Array.from({ length: n }, (_, i) => { const v = dir + (i + 0.5) / n * TAU, p = { x: at.x + Math.cos(v) * 370, y: at.y + Math.sin(v) * 370, r: 60 }; pitClamp(p); return { ...p, i, hp: 2 }; });
    } else B.play(M.act || m, dir, true);   // (act: a Red move played with one of his actions, boss/thole-red.js)
    B.one = this.parts.blade.broken && m === 'pair' ? -this.hand : 0;
    B.blocks = this.slabs.filter(s => !s.broken);
    B.seed = [31, 47, 83, 12][this.seed++ % 4];
    this.marks = (M.hits || []).map(h => ({ h, got: new Set(), shape: null, done: false }));
    this.go('move');
    this.follow(0);
    this.remark();
  }

  // He keeps turning to face you, and changes how far he will go, until it is too late to.
  follow(dt) {
    const M = this.M, B = this.body, t = B.t;
    M.aim.forEach(([from, to, rate], i) => {
      if (t < from || t > to) return;
      this.lookAgain();
      const q = this.target();
      let a = angTo(this, q);
      if (M.way) a = M.way(this, q, a);
      if (dt) B.aim(turnToward(B.dir, a, rate * dt));
      if (this.move === 'pair' && t < 1.4) B.en.from = { x: B.x, y: B.y };
      const raw = M.raw && M.raw[i];
      if (raw === undefined) return;
      const left = (raw - B.rawAt) * AU, at = B.ahead(B.rawAt), d = Math.hypot(q.x - at.x, q.y - at.y) * Math.max(0, Math.cos(angDiff(B.dir, angTo(at, q)))), room = pitRay(at.x, at.y, B.dir, 60);
      // (never so far that he ends inside whoever he's going at)
      if (left > 20) B.fit = Math.min(clamp((d - M.near) / left, ...M.fit), Math.max(0.1, room / left), M.onto ? 1e9 : Math.max(0.05, Path.keep(this, at, B.dir, q, left)));
    });
  }
  // Works out where each blow will land, until its mark is locked.
  remark() {
    const t = this.body.t, lock = this.M.aim.length ? this.M.aim[0][1] : 0;
    for (const k of this.marks) if (!k.done && (!k.shape || t <= (k.h.lock || lock))) k.shape = bigger(k.h.at(this), this.move === 'outcry' ? 1 : TH_FIGHT.reach);   // (Outcry is as the user approved it)
  }

  // Everything a blow touches, once each.
  land(blow, got, shapes, ang) {
    const D = TH_BLOWS[blow];
    if (!D || this.dead || ['dying', 'corpse', 'down', 'change', 'rise'].includes(this.state)) return;
    for (const t of hostilesOf('foe')) {
      if (t.dead || got.has(t) || !shapes.some(s => Shape.hits(s, t))) continue;
      // (Outcry is wider than what it sweeps: not past the edges of what is painted, or where it has already been)
      const reach = t.r / Math.max(60, dist(this, t)), to = angTo(this, t);
      if (blow === 'outcry' && (Math.abs(angDiff(this.body.dir, to)) > TH_BEAM.span / 2 + reach || angDiff(ang, to) * thPast > reach)) continue;
      const r = t.takeHit(D.dmg * this.dmgMult, this, { ang: ang === undefined ? angTo(this, t) : ang, shove: D.shove, down: D.down, counterable: !!(this.M && this.M.blue) && (blow === 'litter' || blow === 'bolt') });
      if (r) got.add(t);
    }
  }

  // At a seam between sets: health gates turn the act; otherwise the next set.
  seam() {
    const A = TH_FIGHT.acts[this.act - 1], k = this.hp / this.maxHp;
    if (this.act === 1 && k <= A.gate) { this.change(); return; }
    if (this.act === 2 && !this.holdDone && k <= TH_FIGHT.holdAt) { this.holdDone = true; this.queue = ['hold']; return; }
    if (this.act === 2 && k <= A.gate) { this.rise(); return; }
    this.nextSet();
  }
  // Whether his act, or the stagger check, is due at the next seam.
  get turning() { const k = this.hp / this.maxHp; return !!this.toAct || k <= TH_FIGHT.acts[this.act - 1].gate || (this.act === 2 && !this.holdDone && k <= TH_FIGHT.holdAt); }
  snarl() { Sfx.play('thHiss'); Sfx.play('thRot', 1); }
  // Back to moving round you. (Whatever he was doing, his body carries on from there.)
  roam() { const B = this.body; B.play(this.wild ? 'roam2' : 'roam1', B.ang, true); B.z = 0; B.over = 0; B.pace = B.vx = B.vy = 0; }
  endMove() {
    this.marks = []; this.move = null; this.check = null;
    if (this.toAct) { this.act = this.toAct; this.toAct = 0; this.setIdx = 0; this.enrage = Math.floor(this.enrage / 2); this.queue = []; }
    this.gapT = this.queue.length ? 0.06 : rand(...TH_FIGHT.gap[this.act - 1]);
    this.roam();
    this.go('idle');
  }

  // ------------------------------------------------------------ update

  update(dt) {
    this.flash -= dt; this.hurtT -= dt;
    const B = this.body, P = G.player;
    this.stepMotes(dt);
    if (this.state === 'corpse') { B.update(dt); this.sync(); return; }
    if (this.stutter > 0) { this.stutter -= dt; return; }
    this.t += dt;
    if (!this.down) this.stagger = Math.max(0, this.stagger - 2.5 * dt);
    this.rim = chase(this.rim, this.rimTo, 1.6, dt);
    this.stepRim(dt);
    if (this.red) TholeRed.step(this, dt);

    switch (this.state) {
      case 'intro': this.updateIntro(dt); break;

      case 'idle': {
        this.lookAgain();
        const q = this.target(), d = dist(this, q), a = angTo(this, q), far = d > 210 ? 1 : d < 135 ? -0.5 : 0;
        const on = this.wild ? (far > 0 && d > 250 ? (Math.sin(this.rig.time * 2.6) > -0.5 ? 1 : 0.05) : 0.16) : 1, v = TH_FIGHT.pace[+this.wild] * on * (this.act === 3 ? 1.15 : 1), side = Math.sin(this.rig.time * 0.8) * (this.wild ? 0.8 : 0.5);
        this.drive(dt, a, (Math.cos(a) * far - Math.sin(a) * side) * v, (Math.sin(a) * far + Math.cos(a) * side) * v, this.wild ? 5 : 3.6);
        this.gapT -= dt;
        if (this.gapT > 0) break;
        if (!this.queue.length) { this.seam(); if (this.state !== 'idle') break; }
        if (this.queue.length) this.startMove(this.queue.shift());
        break;
      }

      // across the arena to where the move starts, over on to his back and up again on the way
      case 'goto': {
        const d = dist(this, this.to), a = angTo(this, this.to), v = Math.min(TH_FIGHT.haste, d * 6);
        B.over = this.from > 260 ? clamp((this.t - 0.12) / 0.75, 0, 1) : 0;
        this.drive(dt, a, Math.cos(a) * v, Math.sin(a) * v, 14);
        if (d < 34 || this.t > 1.8) { B.over = 0; this.begin(this.then); }
        break;
      }

      case 'move': this.updateMove(dt); break;

      case 'down':
        if (B.t >= B.act.lie && this.once('lie')) B.extra = Math.max(0, this.downT - B.act.dur);
        if (B.done) { this.stagger = 0; this.endMove(); }
        break;

      case 'jar': if (B.done) jarDone(this); break;
      case 'change': this.updateChange(dt); break;
      case 'rise':
        if (B.t > 0.9 && this.once('up')) { Stage.darken(0.12); for (const q of G.room.torches) q.out = false; Sfx.play('thRoar'); this.rimTo = TH_FIGHT.rim[2]; }
        if (B.t > 1.95) { Stage.letterbox(false); this.wild = false; this.toAct = 3; this.endMove(); this.gapT = 0.5; }
        break;
      case 'dying': this.updateDying(dt); break;
    }
    strayStep(this, dt, this.act > 1 && (['idle', 'goto'].includes(this.state) || (this.state === 'move' && (TH_GRASP.with.includes(this.move) || TholeRed.grasps(this, this.move)))), TH_GRASP.every[this.act - 1], (x, y) => thGrasp(this, x, y));
    if (this.state === 'idle' || this.state === 'goto') pitClamp(Object.assign(B, { r: this.r }), 10); else { B.pace = 0; B.vx = B.vy = 0; }
    B.update(this.red && this.state === 'move' && this.M.tempo ? dt * this.M.tempo : this.state === 'move' && TH_GRASP.with.includes(this.move) ? dt * TH_FIGHT.tempo[this.act - 1] : dt);
    this.sync();
  }

  // Moves him himself, between actions.
  drive(dt, face, vx, vy, rate) {
    const B = this.body;
    B.vx = chase(B.vx, vx, 7, dt); B.vy = chase(B.vy, vy, 7, dt); B.pace = Math.hypot(B.vx, B.vy);
    B.x += B.vx * dt; B.y += B.vy * dt;
    B.ang = B.dir = turnToward(B.ang, face, rate * dt);
  }

  updateMove(dt) {
    const B = this.body, M = this.M, t = B.t, m = this.move;
    this.follow(dt);
    this.remark();
    while (M.sfx && this.si < M.sfx.length && t >= M.sfx[this.si][0]) Sfx.play(...M.sfx[this.si++].slice(1));
    if (M.blue && t < M.blue && Math.random() < dt * 34) FX.bit(this.x + rand(-60, 60), this.y + rand(-40, 40), { z: rand(10, 110), vz: 130, cols: ['#ffffff', '#6ab8ff', '#1c4fa0'] });
    for (const k of this.marks) {
      const h = k.h;
      if (k.done || t < h.t) continue;
      if (h.to) {
        // it runs out along its lane
        const s = k.shape[0], q = clamp((t - h.t) / (h.to - h.t), 0, 1);
        this.land(h.blow, k.got, [{ ...s, len: s.len * q }], s.ang);
        if (q >= 1) k.done = true;
      } else { this.land(h.blow, k.got, k.shape); k.done = true; if (this.red) TholeRed.landed(this, h.blow, k.shape); }
      // (and breaks any slab it goes over)
      if (m === 'bolt' || m === 'rend') for (const s of this.slabs) if (!s.broken && k.shape.some(v => Shape.hits(v.k === 'lane' && h.to ? { ...v, len: v.len * clamp((t - h.t) / (h.to - h.t), 0, 1) } : v, { x: s.x, y: s.y, r: 34 }))) s.smash(B.dir);
    }
    if (this.red) TholeRed.during(this, dt);   // (Red: boss/thole-red.js)
    if (m === 'home') this.updateThreads(dt);
    if (m === 'hold') this.updateHold(dt);
    // without his spine, it takes him longer to get up from what he has done to himself
    if (this.parts.spine.broken && this.once2('spine') && ((m === 'outcry' && t > 5.7) || (m === 'roots' && t > 5.1))) B.extra = TH_FIGHT.spine;
    if (this.state !== 'move' || !moveOver(this, b => (b.turning ? [] : TH_ANSWERS[b.wild ? 'wild' : 'man']))) return;
    if (M.wild !== undefined) this.wild = !!M.wild;
    this.endMove();
  }
  // Like once, but only counts once he is far enough through the move to use it.
  once2(k) { const t = this.body.t, late = (this.move === 'outcry' && t > 5.7) || (this.move === 'roots' && t > 5.1); return late && this.once(k); }

  // For the boss lab: as he is in an act.
  labForm(a) { this.rimTo = TH_FIGHT.rim[a - 1]; this.holdDone = true; if (this.state === 'idle') { this.queue = [a === 2 ? 'drop' : 'stand']; this.gapT = 0; } }

  // ---- Homecoming: what joins each orb to him can be cut, anywhere along it.

  threads() { const E = this.body.en; return this.state === 'move' && this.move === 'home' && E.orbs ? E.orbs.filter(o => o.down && !o.home && !o.cut) : []; }
  struck(shape, whole) {
    for (const o of this.threads()) {
      if (this.move !== 'home') return;
      const n = Math.ceil(dist(o, this) / 26);
      for (let i = 0; i <= n; i++) {
        const p = { x: lerp(o.x, this.x, i / n), y: lerp(o.y, this.y, i / n), r: i ? 12 : 34 };
        if (dist(p, this) < 110 && i) break;
        if (Shape.hits(shape, p)) { this.fray(o, whole ? 2 : 1, p); break; }
      }
    }
  }
  fray(o, n, p) {
    o.hp -= n;
    Sfx.play('thTear');
    FX.bitBurst(p.x, p.y, 14, 8, { speed: 220, up: 160, cols: TH_GREEN });
    if (o.hp > 0) return;
    o.cut = true; this.cuts++;
    G.run.threads = (G.run.threads || 0) + 1;
    Sfx.play('thSnap'); Cam.shake(5, 0.15);
    for (let i = 0; i < 7; i++) { const q = i / 6; FX.bitBurst(lerp(o.x, this.x, q), lerp(o.y, this.y, q), 8, 3, { speed: 90, up: 160, cols: ['#f4ffb8', ...TH_GREEN] }); }
    FX.ring(o.x, o.y, 10, 110, '#e2ff74', 0.35, 6);
    const all = this.body.en.orbs;
    if (!all.every(q => q.cut)) this.addStagger(6);   // (this can put him down, and then there are no threads)
    else {
      // he calls, and nothing comes
      if (all.length === 5) G.run.allCut = (G.run.allCut || 0) + 1;
      G.run.staggers++; G.player.gainAuth(AUTH.stagger);
      Sfx.play('stagger'); Sfx.play('thLost'); feel(5, this);
      FX.ring(this.x, this.y, 30, 300, '#ffe07a', 0.5, 8);
      this.knockDown(5.5, 2);
    }
  }
  updateThreads(dt) {
    const t = this.body.t;
    for (const o of this.body.en.orbs) if (o.home && !o.cut && this.once('home' + o.i)) Sfx.play('thHome', o.i);
    // a shadow near one works away at it
    for (const o of this.threads()) for (const a of G.allies) {
      if (a.dead || a.hidden || a.temp) continue;
      const d = dist(o, this) || 1, k = clamp(((a.x - o.x) * (this.x - o.x) + (a.y - o.y) * (this.y - o.y)) / (d * d), 0, 1), p = { x: lerp(o.x, this.x, k), y: lerp(o.y, this.y, k) };
      if (dist(a, p) > a.r + 26) continue;
      o.worn = (o.worn || 0) + dt;
      if (o.worn > 0.7) { o.worn = 0; this.fray(o, 1, p); if (this.state !== 'move') return; }
      break;
    }
    if (t > 6.5 && this.cuts && this.once('slow')) this.body.extra = this.cuts * TH_FIGHT.thread;
  }

  // ---- the stagger check: he holds on to it for as long as he can

  updateHold(dt) {
    const B = this.body, H = TH_HOLD;
    if (B.t > H.grow && B.t < H.full && this.once('check')) this.check = { v: 100, max: 100, time: H.burst - H.grow, left: H.burst - H.grow };
    const C = this.check;
    if (!C) return;
    C.left = Math.max(0, H.burst - B.t);
    if (Math.random() < dt * 34) { const a = rand(TAU), r = rand(160, 420); FX.bit(this.x + Math.cos(a) * r, this.y + Math.sin(a) * r, { z: 6, vx: -Math.cos(a) * r, vy: -Math.sin(a) * r, vz: 90, life: 0.8, cols: TH_GREEN }); }
    if (B.t >= H.burst) { this.check = null; return; }
    if (C.v > 0) return;
    // it goes off in his arms, and the hands along the wall let go
    this.check = null;
    G.run.staggers++; G.player.gainAuth(AUTH.stagger);
    Sfx.play('stagger'); Sfx.play('thLost'); Sfx.play('thBlast', 0.6); feel(5, this);
    this.rimTo = 0;
    this.knockDown(6, 3);
  }

  // ---- the hands along the wall

  stepRim(dt) {
    const P = G.player, w = this.rim;
    const inside = w > 20 && !P.dead && (P.z || 0) < 10 && !this.staged && Math.hypot(P.x - PIT.cx, P.y - PIT.cy) > PIT.R - w && P.state !== 'dash';
    this.gripT = inside ? this.gripT + dt : Math.max(0, this.gripT - dt * 2);
    if (inside && Math.random() < dt * 20) FX.bitBurst(P.x, P.y, 6, 2, { speed: 60, up: 180, cols: TH_GREEN });
    if (this.gripT < TH_FIGHT.grip) return;
    this.gripT = 0;
    Sfx.play('thHands', 0.5);
    const D = TH_BLOWS.rim, a = angTo(P, TH_MID);
    P.takeHit(D.dmg * this.dmgMult, { x: P.x - Math.cos(a) * 40, y: P.y - Math.sin(a) * 40 }, { ang: a, shove: D.shove, down: D.down });
  }

  jar() {
    if (['drop', 'stand'].includes(this.move)) return false;
    const B = this.body;
    this.queue = []; this.marks = []; this.move = null;
    this.wild = this.wild || !!B.act.wild;
    B.play(this.wild ? 'jar2' : 'jar1', B.ang, true);
    B.z = 0;
    this.go('jar');
  }
  knockDown(sec, kind = 0) {
    const B = this.body;
    this.downT = sec; this.queue = []; this.marks = []; this.check = null; this.move = null;
    B.play(kind === 3 ? 'down3' : this.wild || B.act.wild ? 'down2' : 'down1', B.ang, true);
    if (this.wild || B.act.wild) this.wild = true;
    B.z = 0;
    this.go('down');
    Sfx.play('thTumble');
  }

  // ------------------------------------------------------------ being hit

  onPerfectDodged(opts) { this.addStagger(opts.counterable ? 60 : 20); }

  addStagger(v) {
    if (this.down || this.staged || this.check || ['drop', 'stand'].includes(this.move)) return;
    this.stagger += v * 0.55;
    if (this.stagger >= PARTS.full) {
      this.stagger = PARTS.full;
      G.run.staggers++; G.player.gainAuth(AUTH.stagger);
      Sfx.play('stagger'); feel(5, this);
      FX.ring(this.x, this.y, 30, 260, '#ffe07a', 0.5, 8);
      this.knockDown(4 + holdFast());
    }
  }

  // From behind, his spine (once it has come through his back). Otherwise his left side is the burst
  // shoulder, and his right is his sword.
  partFor(src) {
    const rel = angDiff(this.ang, angTo(this, src));
    if (this.wild && Math.abs(rel) > 2) return 'spine';
    return rel > 0 ? 'blade' : 'shoulder';
  }

  takeHit(dmg, src, opts = {}) {
    if (['dying', 'corpse', 'intro', 'change', 'rise'].includes(this.state) || this.z > 70) return null;
    const P = G.player, mine = src === P, front = Math.abs(angDiff(this.ang, angTo(this, src || P))), M = this.M;
    if (((this.state === 'move' && M.blue && this.body.t < M.blue) || lateCounter(this, opts)) && mine && opts.counter && front < COUNTER_ARC) {
      G.run.counters = (G.run.counters || 0) + 1;
      Sfx.play('counter'); Sfx.play('thLost'); feel(5, this);
      FX.ring(this.x, this.y, 20, 280, '#6ab8ff', 0.5, 10);
      FX.burst(this.head.x, this.head.y, 26, '#9fd0ff', { z: 70, speed: 480, life: 0.6 });
      P.gainAuth(AUTH.counter);
      this.hp -= dmg * 1.5;
      if (this.hp <= 0) this.die(); else this.knockDown(2.8);
      return 'hit';
    }
    if (this.down) dmg *= 1.3;
    if (mine) this.struckAt = G.simTime;
    if (this.check && mine) this.check.v -= (opts.stagger || 1.5) * 1.6 + dmg / 42;
    if (mine) chipPart(this, this.partFor(P), dmg * partShare(this), opts.echo);
    this.hp -= dmg; this.flash = 0.07; this.hurtT = 0.16;
    if ((opts.tier || 1) >= 2) FX.bitBurst(this.x - Math.cos(opts.ang || 0) * this.r * 0.7, this.y - Math.sin(opts.ang || 0) * this.r * 0.7, 54, 3 + (opts.tier || 1) * 2, { ang: opts.ang || 0, speed: 260, up: 200, cols: TH_GREEN });
    this.rig.flinch(opts.ang || 0, 24);
    this.addStagger(mine ? opts.stagger || 1.5 : opts.stagger || 1);
    if (this.hp <= 0 && this.state !== 'dying') this.die();
    return 'hit';
  }

  partAt(name) { const J = this.rig.J; return name === 'spine' ? J.belly : name === 'blade' ? J.aR[2] : J.aL[0]; }
  breakPart(name) {
    const part = this.parts[name];
    part.broken = true; part.hp = 0;
    G.run.parts = (G.run.parts || 0) + 1;
    G.player.gainAuth(AUTH.part);
    Sfx.play('break'); Sfx.play('thLost'); feel(5, this);
    const at = this.partAt(name);
    FX.burst(at.x, at.y, 30, name === 'blade' ? '#f4efe4' : '#c8f04a', { speed: 520, life: 0.9, size: 9, up: 380, grav: 800, z: at.u + 10 });
    FX.bitBurst(at.x, at.y, at.u + 10, 30, { speed: 420, up: 380, life: 0.9, cols: name === 'blade' ? ['#fff8e6', '#8d8892', '#34323d'] : TH_GREEN });
    if (name === 'shoulder' && !G.save.tholeSkill && !G.trial) { G.save.tholeSkill = true; learned('outcry', 'LINK SKILL ACQUIRED'); writeSave(); }
  }

  // ------------------------------------------------------------ staged moments

  // The hall is dark. He comes out of the far end of it, and the torches light as he goes by.
  updateIntro(dt) {
    const t = this.t, B = this.body, home = { x: PIT.cx, y: PIT.cy - 110 }, from = PIT.cy - 470, walk = 2.35;
    if (this.once('setup')) { Stage.letterbox(true); Stage.dim = 0.5; Stage.darken(0.42); for (const q of G.room.torches) { q.out = true; q.lit = 0; } B.x = home.x; B.y = from; B.rig.reset(B.x, B.y, B.ang); Sfx.play('thVoices'); }
    if (t < walk) {
      const v = (home.y - from) / walk;
      B.vx = 0; B.vy = v; B.pace = v; B.y += v * dt; B.ang = B.dir = Math.PI / 2;
      // (one at a time, once it has been dark for a moment)
      const q = t > this.litT && G.room.torches.find(q => q.out && q.gy < B.y + 190);
      if (q) { this.litT = t + 0.16; q.out = false; Sfx.play('thTorch'); FX.ring(q.gx, q.gy, 6, 70, '#e2ff74', 0.3, 4); }
      B.x = home.x;
      return;
    }
    if (this.once('seize')) { B.pace = B.vx = B.vy = 0; B.play('spasm', Math.PI / 2, true); Sfx.play('thRot', 1); Stage.darken(0.08); for (const q of G.room.torches) q.out = false; }
    if (B.t > 1.2 && B.act.name === 'Spasm' && this.once('heave')) Sfx.play('thVoices');
    if (B.t > 1.84 && this.once('stab')) { Sfx.play('thSlam', 0); Sfx.play('thRoar'); }
    if (t > walk + 2.9) { Stage.letterbox(false); G.lockInput = false; this.gapT = 0.6; this.nextSet(); this.roam(); this.go('idle'); }
  }

  // He gives in. The first time, he takes longer about it.
  change() {
    const B = this.body, first = !G.save.tholeSeen;
    if (first && !G.trial) { G.save.tholeSeen = true; writeSave(); }
    Stage.letterbox(true); this.queue = []; this.move = null; this.marks = [];
    B.play(first ? 'change' : 'changed', B.ang, true);
    this.go('change');
    Sfx.play(first ? 'thRot' : 'thStill', 1);
  }
  updateChange() {
    const B = this.body, A = B.act, t = B.t - A.burst, first = A === TH_ACTS.change;
    if (first && B.t > 1 && this.once('tall')) { Sfx.play('thStill'); Stage.darken(0.3); }
    if (!first && this.once('tall')) Stage.darken(0.3);
    if (t > 0 && this.once('burst')) {
      // every torch goes out, and hands come out of the wall
      Sfx.play('thRoar'); Sfx.play('thRot', 1); feel(4, this);
      for (const q of G.room.torches) q.out = true;
      Stage.darken(0.34);
      this.rimTo = TH_FIGHT.rim[1];
      for (let i = 0; i < 26; i++) { const p = pitPoint(i / 26 * TAU, 34); FX.bitBurst(p.x, p.y, 8, 6, { speed: 200, up: 300, cols: TH_GREEN }); }
      Sfx.play('thHands');
    }
    if (t > (first ? 0.9 : 0.8) && this.once('slam')) Sfx.play('thSlam', 1);
    if (t > (first ? 3.05 : 2.05) && this.once('roar')) { Sfx.play('thRoar'); Sfx.play('thVoices'); }
    if (B.done) { Stage.letterbox(false); Stage.darken(0.16); this.wild = true; this.toAct = 2; this.endMove(); this.gapT = 0.5; }
  }

  // He gets up.
  rise() {
    const B = this.body;
    Stage.letterbox(true); Stage.darken(0.4); this.queue = []; this.move = null; this.marks = [];
    B.play('stand', B.ang, true);
    this.go('rise');
    Sfx.play('thDrag'); Sfx.play('thStill');
  }

  die() {
    const B = this.body;
    this.hp = 0; this.check = null; this.marks = []; this.move = null; this.queue = [];
    G.lockInput = true;
    feel(6, this); Sfx.play('thRoar');
    FX.ring(this.x, this.y, 40, 600, '#ffffff', 0.8, 12);
    for (const e of G.enemies) if (e !== this && !e.dead) e.die({ tier: 3, ang: angTo(this, e) });
    G.hazards = []; G.projectiles = G.projectiles.filter(q => q.team !== 'foe');
    this.rimTo = 0;
    B.play(this.wild || B.act.wild ? 'stand' : 'lay', B.ang, true);
    B.z = 0;
    this.wild = false;
    this.go('dying');
  }
  // He makes himself stand. One by one they let go of him, and go to lie down. Then he kneels.
  updateDying(dt) {
    const B = this.body;
    if (B.act === TH_ACTS.stand) { if (B.t > 1.2) B.play('lay', B.ang, true); return; }
    const t = B.t;
    if (t > 0.8 && this.once('tall')) { Sfx.play('thStill'); Stage.darken(0.5); for (const q of G.room.torches) q.out = true; }
    const gone = clamp((t - 2.1) / 2.5, 0, 1);
    this.held = 1 - gone;
    this.dark = smooth(clamp((t - 2.6) / 2, 0, 1));
    const n = Math.floor(gone * 40);
    while (this.let_ < n) this.letGo(this.let_++);
    if (t > 5.9 && this.once('down')) Sfx.play('thLay');
    if (t > 7.9) { this.state = 'corpse'; Stage.darken(0.12); for (const q of G.room.torches) q.out = false; onBossDead(); }
  }
  letGo(i) {
    const J = this.rig.J, s = this.slabs[i % this.slabs.length], o = J ? J.chest : { x: this.x, y: this.y, u: 100 };
    const to = s ? { x: s.x + (hash2(i, 1, 9) - 0.5) * 100, y: s.y + (hash2(i, 2, 9) - 0.5) * 46 } : pitPoint(i / 40 * TAU, 160);
    this.motes.push({ x: o.x, y: o.y, u: o.u, sx: o.x, sy: o.y, su: o.u, to, t: -hash2(i, 3) * 0.1, dur: 1.5 + hash2(i, 4) * 0.6, up: 60 + hash2(i, 5) * 90, sway: hash2(i, 6) * TAU });
    if (i % 3 === 0) Sfx.play('thLet', i);
  }
  stepMotes(dt) {
    for (const m of this.motes) {
      m.t += dt;
      const k = smooth(clamp(m.t / m.dur, 0, 1));
      m.x = lerp(m.sx, m.to.x, k) + Math.sin(m.t * 3 + m.sway) * 14 * (1 - k); m.y = lerp(m.sy, m.to.y, k); m.u = lerp(m.su, 6, k) + Math.sin(Math.PI * k) * m.up;
    }
    this.motes = this.motes.filter(m => m.t < m.dur + 1.6);
  }

  // ------------------------------------------------------------ Arise
  // His own (arise.js). Black flame climbs him where he kneels; what gets up out of it stands straight. Close,
  // he will not bend: upright and still, he lets the line take him and gives no step, so each pull grinds him
  // across the stone in a spray of sparks, and when it slips he takes one slow step back. Free: he turns his
  // back on the hunter, stands to his full height and falls forward like a felled statue, unbowed. His: he never
  // kneels. He walks to the hunter's side, turns to face the way the hunter faces, and lifts his sword.

  get ariseOwn() { return true; }
  get ariseKeeps() { return true; }
  get ariseTimes() { return { howl: TH_RISE.howl, end: TH_RISE.howl + 1.8, ash: 1.9 }; }
  ariseY() { return this.shade ? this.shade.y : this.y; }
  ariseAshAt() { return this.shade || this; }
  ariseGrip(c) { const J = this.shade && this.shade.J && c.k > 2.3 && !c.willing ? this.shade.J : this.rig.J; return J ? { ...(J.chest || J.O) } : null; }
  ariseOpen(c) { c.thStood = true; Sfx.play('thStill'); }
  ariseSurge(c, i, what) {
    const S = this.shade;
    if (what === 'land') { Sfx.play('thGrind'); if (S) FX.bitBurst(S.x, S.y, 4, 16, { speed: 260, up: 140, life: 0.4, cols: ['#ffffff', '#ffd68a', '#8a4412'] }); Cam.shake(6 + i * 3, 0.3); }
    if (what === 'held' && S) FX.dust(S.x, S.y, 10, angTo(G.player, S), { speed: 140 });
    if (what === 'slip') Sfx.play('thSlam');
  }
  ariseBreak(c) {
    const p = G.player, a = angTo(this.shade || this, p);
    Sfx.play('ariseBreak'); Cam.shake(12, 0.4);
    FX.flames.forEach(q => { q.life = Math.min(q.life, 0.25); });
    p.kx = Math.cos(a) * 280; p.ky = Math.sin(a) * 280; p.gest = null; p.hurtFwd = false;
    return true;
  }

  ariseStep(t, dt, c) {
    if (!this.rig.J) return;
    if (t > 0.3 && t < 2.4 && !ariseBurnt(c)) {
      const h = clamp((t - 0.3) / 1.8, 0, 1);
      this.lick = (this.lick || 0) + dt * 46;
      for (; this.lick > 1; this.lick--) {
        const a = rand(TAU), R = rand(44, 76), back = Math.sin(a) < 0;
        FX.flame(this.x + Math.cos(a) * R, this.y + Math.sin(a) * R, { h: lerp(26, back ? 150 : 56, h) * rand(0.7, 1.2), w: rand(9, 15), life: rand(0.5, 0.9), rise: 30 + h * (back ? 90 : 30) });
      }
    }
    if (!this.shade) { this.shade = THOLE.rig(this.x, this.y, this.ang); const S = this.shade; S.t = S.pose(thKneel(1)); for (let i = 0; i < 90; i++) { S.t = S.pose(thKneel(1)); S.update(STEP); } this.ariseHome = { x: this.x, y: this.y }; }
    const S = this.shade, p = G.player, H = this.ariseHome, R = TH_RISE, toP = angTo(H, p);
    let pose, go = null, speed = 0, face = toP;
    // upright and still, heels set: he gives the line nothing
    const stand = (o = {}) => S.pose({ ...thKneel(0), head: 0.08, k: 1.2, ...o });
    if (!c || c.willing || c.kind === 'won') {
      const st = c && c.willing ? 0.6 : 0.1, r = t - SURGE.top - st, spot = this.ariseSpot || (this.ariseSpot = besideSpot(p, H));
      if (t < SURGE.top + st && (!c || c.willing)) { const up = smooth(clamp((t - 2.9) / 0.9, 0, 1)); pose = S.pose({ ...thKneel(1 - up), head: lerp(-0.7, 0.05, up), k: 1.5 }); face = this.ang; }
      else if (r < R.walk && dist(S, spot) > 5) { go = spot; speed = R.speed; face = angTo(S, spot); pose = stand(); }
      else {
        // at his side, facing the way the hunter faces; then the sword lifted
        face = angTo(p, H);
        const salute = smooth(clamp((t - R.howl + 0.15) / 0.35, 0, 1));
        pose = stand();
        if (salute > 0.02) { pose.hR = { f: 14, s: 5, u: lerp(-15, 2, salute) }; pose.wp = lerp(1.36, 1.54, salute); pose.wy = 0; }
      }
    } else if (c.kind === 'lost') {
      // his back to the hunter, full height; then down like a felled statue
      const f = c.t - SURGE.turn, turn = smooth(clamp((f - 0.1) / 0.5, 0, 1)), fall = easeIn(clamp((f - 0.9) / 0.45, 0, 1));
      face = toP + Math.PI * turn;
      pose = stand({ head: 0.12, tip: -1.5 * fall, crouch: 1 + fall * 6, k: fall > 0 ? 6 : 1.4 });
      if (fall >= 1 && !this.felled) { this.felled = true; Sfx.play('thud', 2.4); Sfx.play('slam'); Cam.shake(16, 0.4); const a = face; FX.dust(S.x + Math.cos(a) * 60, S.y + Math.sin(a) * 60, 20, null, { speed: 220, size: 12, life: 0.9 }); }
    } else {
      const sg = surgeAt(c.t);
      if (t < 2.3 && !c.thStood) pose = S.pose({ ...thKneel(1), k: 1.5 });
      else if (!sg) pose = stand({ head: 0.12 });
      else if (sg.hit < 0) pose = stand({ head: 0.08 + sg.q * 0.06, lean: -0.04 * sg.q });
      else pose = stand({ head: 0.14, lean: -0.05 });
      // held: dragged across the stone, feet and all; slipped: one slow step back
      const lead = c.surges.reduce((a, q) => a + (q.done === 'held' ? 1 : q.done === 'slip' ? -0.6 : 0), 0);
      if (t > 2.3) { go = { x: H.x + Math.cos(toP) * lead * 16, y: H.y + Math.sin(toP) * lead * 16 }; speed = 45; }
      if (go && dist(S, go) > 2 && lead >= 0 && sg && sg.hit >= 0) { pose.stand = null; if (Math.random() < dt * 30) FX.bit(S.x + rand(-20, 20), S.y + rand(-8, 8), { z: 2, vz: rand(60, 160), life: 0.3, cols: ['#ffffff', '#ffd68a'] }); }
    }
    if (go && speed) {
      const d = dist(S, go), v = Math.min(speed, d / Math.max(dt, 1e-3));
      if (d > 1) { const a = angTo(S, go); S.vx = Math.cos(a) * v; S.vy = Math.sin(a) * v; } else S.vx = S.vy = 0;
    } else S.vx = S.vy = 0;
    // (held and dragged, his feet slide rather than step)
    S.x += S.vx * dt; S.y += S.vy * dt; S.ang = face;
    if (c && c.kind === 'fight') S.vx = S.vy = 0;
    S.t = pose;
    S.update(dt);
  }
  drawArise(ctx, t, c) {
    let a = clamp((t - 2.2) / 0.5, 0, 1);
    const f = c && c.kind === 'lost' ? c.t - SURGE.turn : -9, gone = f > 0 ? smooth(clamp((f - 1.9) / 1, 0, 1)) : 0;
    if (c && !c.willing && c.kind !== 'won') a = Math.max(a, c.t > SURGE.fire ? 0.55 : 0);
    this.corpseFade = (1 - a) * (1 - gone);
    if (this.shade && this.shade.J && a > 0) pixMon(ctx, this.shade.J, G.settings.style, THOLE, { rig: this.shade, m: { held: 0 }, shadow: true, alpha: Math.ceil(a * (1 - gone) * 8) / 8, eyeBright: 1.5 + a, light: this.lit && this.lit.light, fast: true });
  }

  // ------------------------------------------------------------ drawing

  drawGround(ctx) {
    this.drawRim(ctx);
    if (this.red) TholeRed.drawGround(ctx, this);
    const t = this.body.t;
    if (this.state === 'move') {
      // blows that belong together are painted as one
      const groups = {};
      this.marks.forEach((k, i) => {
        const h = k.h;
        if (k.done || !k.shape || (h.quiet && t < 0)) return;
        if (t < h.w) { if (h.next !== undefined && t >= h.next) thWarnNext(ctx, k.shape.map(s => shapePts(s))); return; }
        (groups[h.g || 'x' + i] = groups[h.g || 'x' + i] || []).push(k);
      });
      for (const g of Object.values(groups)) {
        const blue = this.M.blue && t < this.M.blue, first = Math.min(...g.map(k => k.h.t)), k = thRamp(t, Math.max(...g.map(q => q.h.w)), first);
        // (Reaching paints its own first slam)
        if (g.some(q => q.h.quiet)) continue;
        if (blue) for (const q of g) for (const s of q.shape) Shape.draw(ctx, s, k, '90,170,255');
        else thWarnAll(ctx, q => g.flatMap(v => v.shape).map(s => shapePts(s.k === 'lane' ? { ...s, len: Math.max(4, s.len * q) } : { ...s, r: Math.max(2, s.r * q) })), k);
      }
    }
    this.body.drawGround(ctx);
    this.drawMotes(ctx, true);
  }

  // The rot that has come through the wall: a ragged edge of it, marked, and the hands it grows.
  drawRim(ctx) {
    const w = this.rim;
    if (w < 3) return;
    const L = PixLayer.begin(ctx), tk = Math.floor(G.time * 10), R = PIT.R, n = 150, arms = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, p = pitPoint(a, w * (0.2 + 0.28 * hash2(i, 3, 61))), [x, y] = thScr(p.x, p.y);
      if (x < L.ox - 30 || x > L.ox + L.vw + 30 || y < L.oy - 60 || y > L.oy + L.vh + 60) continue;
      const r = w * ART_S * (0.26 + 0.16 * hash2(i, 5, 61)) + Math.sin(tk * 0.2 + i) * 0.6;
      L.oval(x, y, r + 1, (r + 1) * TILT, TH_RAY[1]); arms.push([i, a, x, y, r]);
    }
    for (const [, , x, y, r] of arms) L.oval(x, y, r, r * TILT, TH_RAY[0]);
    // what it reaches
    markDashes(L, shapePts(Shape.circle(PIT.cx, PIT.cy, R - w)), packRGB(255, 70, 50, 170), 5);
    const held = this.gripT / TH_FIGHT.grip;
    for (const [i, a] of arms.sort((p, q) => Math.sin(p[1]) - Math.sin(q[1]))) {
      if (i % 4) continue;
      const p = pitPoint(a + (hash2(i, 7, 61) - 0.5) * 0.03, w * (0.25 + 0.5 * hash2(i, 8, 61))), [x, y] = thScr(p.x, p.y), near = held > 0.05 && dist(p, G.player) < 120;
      L.oval(x, y, 7, 4, TH_RAY[0]);
      thArmPx(L, Math.round(x), Math.round(y), (14 + 12 * hash2(i, 9, 61)) * Math.min(1, w / 50) * (near ? 1 + held * 0.5 : 1), tk, i);
    }
    L.end();
  }

  // the motes in the air are drawn at their own depths among the bodies (Depth.here; jobs.js depthSlices)
  depths(add) { for (const m of this.motes) if (m.t >= 0 && m.t <= m.dur) add(m.y); }
  spread(g) { this.drawMotes(g, false); }
  drawMotes(ctx, under) {
    if (!this.motes.length) return;
    const L = PixLayer.begin(ctx);
    for (const m of this.motes) {
      if (m.t < 0) continue;
      const left = clamp((m.dur + 1.6 - m.t) / 1.2, 0, 1), still = m.t > m.dur, [x, y] = thScr(m.x, m.y, m.u), X = Math.round(x), Y = Math.round(y);
      if (still !== under || (!under && !Depth.here(m.y)) || (left < 1 && bayer(X, Math.floor(m.t * 8)) > left)) continue;
      L.oval(X, Y, 2.4, 2.4, packRGB(150, 190, 110, 150)); L.oval(X, Y, 1.4, 1.4, packRGB(250, 255, 220)); if (!still) { L.dot(X, Y + 3, packRGB(150, 190, 110)); L.dot(X, Y + 5, packRGB(90, 130, 70)); }
    }
    L.end();
  }

  draw(ctx, alpha = 1) {
    const B = this.body, J = this.rig.lerpJ(alpha);
    if (!J) return;
    const blue = this.state === 'move' && this.M.blue && B.t < this.M.blue, p = this.parts;
    let tint = null;
    if (this.flash > 0) tint = { color: this.flash > 0.5 ? '#ffffff' : '#f4ffd0', a: this.flash > 0.5 ? 1 : Math.min(0.2, this.flash * 4) };
    else if (blue) tint = { color: '#2a7ce8', a: 0.14 + Math.abs(Math.sin(B.t * 22)) * 0.34 };
    else tint = TholeRed.tint(this);   // (Red: a red cast over him)
    B.lit = this.lit;
    B.draw(ctx, {
      J, tint, jolt: G.hitstop > 0 && this.flash > 0 ? 1.5 : 0, eye: this.dark > 0 ? (1 - this.dark) * 0.8 : this.down ? 0.5 : undefined,
      alpha: this.state === 'corpse' && this.corpseFade !== undefined ? this.corpseFade : 1,
      m: { shoulder: p.shoulder.broken, blade: p.blade.broken, spine: p.spine.broken, held: this.held },
      cue: [p.shoulder.broken ? 1 : 0, p.blade.broken ? 1 : 0, p.spine.broken ? 1 : 0, Math.ceil(this.held * 9)].join(''),
    });
    this.drawMotes(ctx, false);
    if (this.check) drawCheckBar(ctx, this.check, { ...J.O, u: 150 }, 60);
  }
}
Thole.prototype.let_ = 0;
// the same choices as Ashfang
for (const f of ['go', 'once', 'target', 'lookAgain', 'choose']) Thole.prototype[f] = Ashfang.prototype[f];

// Between kneeling with his sword laid down (1) and standing straight (0).
function thKneel(q) {
  const m = (a, b) => lerp(a, b, q);
  return {
    ...TH_TALL, two: 0, slack: 1, stand: q > 0.5 ? [[-34, 11], [8, -11]] : [[-4, 10], [4, -10]], crouch: m(1, 27), fwd: m(0, -4), pel: m(0, 0.1), lean: m(0.02, 0.55), arch: m(-0.03, 0.24), head: m(0.04, -0.8),
    hR: { f: m(13, 25), s: m(19, 13), u: m(-15, -17) }, hL: { f: m(4, 22), s: m(-20, -12), u: m(-27, -20) }, wy: m(0.5, 0.35), wp: m(1.36, -0.12),
  };
}

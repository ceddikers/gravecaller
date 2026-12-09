'use strict';
// What the Ronin General gives him (docs/plan/19 section 11, step 12): his shadow (kind 'rnGeneral': KITS.ronin is
// his own body's art), its trait, signature and bond, its pair skill, and his Arise. The shadow is his own body
// (ronin-body.js) with the blade out, played through his own movements in violet ink, without anything those
// movements do to the world in his fight. Its ink is his ink, written in violet. Spirits are part of a move, never units.
//
//   Wing Cut, an idle sweep; Crane Dive from level 10 (one crane, climbs and dives on a spot); signature The Single Line.
//   Trait Ink Thorns. Bond Crane from Below: a perfect dodge sends a crane up out of the floor under the attacker.
//   Pair skill Ink and Seal: he writes a character round the mark, and the hunter leaps in and stamps the seal.

SHADOW_DEFS.rnGeneral = { name: 'Ronin General', cost: 5, field: 1, boss: true, big: true, from: 'ronin' };

// (each number in brackets is for one grade, Common to Marshal)
const RN_SH = {
  sweep: { span: 2.6, r: 200, mult: 1.3 },
  crane: { r: 90, after: 0.85, mult: 2.0, stagger: 6 },
  line: { len: 560, wide: 60, cut: 1.0, burst: 2.0, click: 0.6 },
  thorns: { after: 1, k: 0.5, len: 130, wide: 40 },
};
BONDS.rnGeneral = {
  name: 'Crane from Below', cd: [7, 6.5, 6, 5.5, 5], mult: [1.2, 1.5, 1.8, 2.2, 2.6], stagger: 8, delay: 0.25,
  by: (B, g) => `${B.mult[g]} times your attack, every ${B.cd[g]} s`,
  say: (B, g) => `a perfect dodge sends a crane of ink up out of the floor under whoever attacked you, ${B.delay} s later: ${B.mult[g]} times your attack and ${B.stagger} Stagger. At most every ${B.cd[g]} s`,
};
TRAITS.rnGeneral = { name: 'Ink Thorns', after: RN_SH.thorns.after, k: RN_SH.thorns.k,
  say: T => `each blow he lands writes a stroke of ink across what it hit; ${T.after} s later the stroke stands up as thorns, ${T.k} times his damage to whatever is on it` };
SIGS.rnGeneral = { name: 'The Single Line', move: 'line',
  say: () => `one cut along a line ${RN_SH.line.len} long ahead of him: ${SIG_MULT} times his damage, and ${SIG_STAGGER} Stagger to the first enemy. When he clicks the sword home the line bursts for ${SIG_MULT * RN_SH.line.burst} times his damage` };
ASPECTS.rnGeneral = { k: 'mana', v: [20, 25, 30, 40, 50] };

// (his light, in shadow: the red goes violet like the rest)
KITS.ronin.lightS = { red: '#b49cff' };

// ---------------------------------------------------------------- violet ink

// In shadow his face stays hidden under the hat as it always is: the black under the brim, the line of the jaw, in
// violet-black (the face itself is drawn by hand, RN_face, past the shadow's colours)
const RN_FACE_S = { e: PK('#05021a'), E: PK('#05021a'), k: PK('#14083a'), d: PK('#22145a'), H: PK('#0e0a2a') };
{
  const face = RN_face;
  RN_face = function (M, K, H, h, q) {
    if (!K || !K.shadow) return face(M, K, H, h, q);
    const keep = [{ ...RN_FACE }, { ...RN_FACE2 }];
    Object.assign(RN_FACE, RN_FACE_S); Object.assign(RN_FACE2, RN_FACE_S);
    try { face(M, K, H, h, q); } finally { Object.assign(RN_FACE, keep[0]); Object.assign(RN_FACE2, keep[1]); }
  };
}

// His ink (black, grey wash, paper white, vermilion) is drawn into the pixel layer; the shadow's own ink is turned
// violet there as it is put on screen: each grey by how light it is, the vermilion to a bright violet. What is
// already violet stays as it is. Alpha is kept.
const RN_VIO = [[0, [6, 3, 20]], [0.12, [22, 12, 60]], [0.25, [40, 20, 110]], [0.4, [64, 40, 160]], [0.55, [100, 72, 210]], [0.7, [150, 124, 240]], [0.85, [206, 192, 255]], [1, [240, 234, 255]]];
const rnVioRamp = L => { let i = 0; while (i < RN_VIO.length - 2 && L > RN_VIO[i + 1][0]) i++; const [a, A] = RN_VIO[i], [b, B] = RN_VIO[i + 1], k = clamp((L - a) / (b - a), 0, 1); return [0, 1, 2].map(j => Math.round(lerp(A[j], B[j], k))); };
const rnVioMap = new Map();
function rnVio(c) {
  let v = rnVioMap.get(c);
  if (v !== undefined) return v;
  const r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255, a = c >>> 24;
  if (b > r + 20 && b > g + 20) v = c;
  else {
    const L = (0.3 * r + 0.59 * g + 0.11 * b) / 255;
    const [R, G2, B] = r > g + 50 && r > b + 40 ? rnVioRamp(clamp(0.55 + L * 0.6, 0, 0.9)) : rnVioRamp(L);
    v = ((a << 24) | (B << 16) | (G2 << 8) | R) >>> 0;
  }
  if (rnVioMap.size > 8192) rnVioMap.clear();
  rnVioMap.set(c, v);
  return v;
}
{
  const end = PixLayer.end;
  PixLayer.end = function (op) {
    if (this.violet && this.x1 > this.x0 && this.y1 > this.y0) {
      const px = this.px, W = this.w;
      for (let y = this.y0; y < this.y1; y++) for (let i = y * W + this.x0, e = y * W + this.x1; i < e; i++) { const c = px[i]; if (c) px[i] = rnVio(c); }
    }
    return end.call(this, op);
  };
}
// the shadow's ink kit: his, drawn violet
class RnShFx extends RnFx {
  ground(g) { PixLayer.violet = true; try { super.ground(g); } finally { PixLayer.violet = false; } }
  over(g) { PixLayer.violet = true; try { super.over(g); } finally { PixLayer.violet = false; } }
}
// a crane of his, in shadow
class RnShadeCrane extends RnCraneSpirit {
  draw(g) {
    if (this.gone) return;
    RnAura.draw(g, this.S, false);
    pixMon(g, this.R.J, 'A', KITS.crane, { rig: this.R, yaw: this.R.ang, fast: true, shadow: true, alpha: 0.96, m: { born: this.born, burst: this.burst, k: this.k } });
    RnAura.draw(g, this.S, true);
  }
}

// ---------------------------------------------------------------- the body

// the poses his shadow needs that his fight didn't
const RN_SH_UP = { ...RN_CRANE, hR: { f: 14, s: 4, u: 28 }, wy: 0.04, wp: 0.9 };
const rnShDown = (s, wy) => ({ ...RN_CRANE, crouch: 5, lean: 0.2, twist: -s * 0.02, head: 0.16, hR: { f: 24, s: s * 10, u: -10 }, hL: { f: -2, s: -24, u: 8 }, wy, wp: -0.6 });
const rnRiseZ = T => T.riseZ || 0;
const RN_SH_OWN = {
  // The Single Line with the blade out: the long wait at his hip, the cut already over, the click home (from ichi;
  // he stays where he stands)
  xline: { form: 2, dur: 3.6, breathe: 0.15, keys: RN_ACTS.ichi.keys.map(k => ({ t: k.t, p: { ...k.p, f: 0 } })) },
  // four strokes with the blade as a brush, each up and down through the air (Ink and Seal)
  xwrite: { form: 2, dur: 2.8, breathe: 0.1, keys: [
    { t: 0, p: { ...RN_IDLE2 } },
    { t: 0.1, p: { ...RN_SH_UP } }, { t: 0.3, p: rnShDown(1, 0.6) },
    { t: 0.4, p: { ...RN_SH_UP } }, { t: 0.6, p: rnShDown(-1, -0.6) },
    { t: 0.7, p: { ...RN_SH_UP } }, { t: 0.9, p: rnShDown(1, 0.6) },
    { t: 1.0, p: { ...RN_SH_UP } }, { t: 1.2, p: rnShDown(0, 0) },
    { t: 1.6, p: { ...RN_STILL } }, { t: 2.8, p: { ...RN_STILL } },
  ] },
  // ---- his Arise: still, blade low, risen out of the ink as far as he is (T.riseZ)
  xrise: { form: 2, loop: 6, breathe: 0.4, z: rnRiseZ, keys: [{ t: 0, p: { ...RN_STILL } }, { t: 3, p: { ...RN_STILL, head: 0.1, turn: 0.04 } }, { t: 6, p: { ...RN_STILL } }] },
  // one stroke at the hunter: the blade up like a brush, and down
  xstroke: { form: 2, dur: 1.0, breathe: 0.2, z: rnRiseZ, keys: [
    { t: 0, p: { ...RN_STILL } },
    { t: 0.35, p: { ...RN_SH_UP } },
    { t: 0.6, p: { ...RN_STILL, crouch: 4, lean: 0.18, head: 0.12, hR: { f: 26, s: 6, u: -12 }, wy: 0.1, wp: -0.7 } },
    { t: 1.0, p: { ...RN_STILL } },
  ] },
  // down on one knee, the sword held out across both hands with the hilt toward the hunter
  xoffer: { form: 2, dur: 1.6, breathe: 0.3, z: rnRiseZ, keys: [
    { t: 0, p: { ...RN_STILL } },
    { t: 0.6, p: { ...RN_ACTS.down2.keys[2].p, head: -0.1 } },
    { t: 1.3, p: { ...RN_ACTS.down2.keys[2].p, head: -0.28, lean: 0.3, hR: { f: 22, s: 4, u: 2 }, hL: { f: 21, s: -5, u: 0 }, wy: 3.0, wp: -0.3 } },
    { t: 1.6, p: { head: -0.3 } },
  ] },
};
// His movements without their events, stances or shadows on the floor (nothing they set off in his fight happens for a
// shadow, and its movements are only these)
let rnShActs = null;
function rnShadeActs() {
  if (rnShActs) return rnShActs;
  const A = {};
  for (const id of ['rest2', 'walk2', 'jar2', 'wing', 'cranes']) { const { ev, each, stance, shade, coat, ...rest } = RN_ACTS[id]; A[id] = rest; }
  return (rnShActs = Object.assign(A, RN_SH_OWN));
}
function rnShadeBody(x, y, dir) {
  const B = new RnBody(x, y);
  B.acts = rnShadeActs(); B.home = { x, y }; B.isShade = true;
  B.fx = new RnShFx(B);
  B.play('rest2', dir);
  return B;
}

// The rig the monster code drives: his body. The monster says where it stands and which way it faces; the body
// walks, rests, or plays one of his movements at the time the monster's wind-up and strike say.
class RnShadeRig {
  constructor(x, y, ang) {
    Object.assign(this, { x, y, z: 0, vx: 0, vy: 0, face: ang, time: 0, paw: null, onStep: null, t: null });
    this.b = rnShadeBody(x, y, ang);
    this.J = this.b.rig.J;
    this.sp = { pose: {}, r: 30, h: 40, thigh: 12, shin: 12, upper: 12, fore: 12, shW: 7 };
  }
  get ang() { return this.face; }
  set ang(v) { this.face = v; }
  get spr() { return this.b.rig.spr; }
  set spr(v) { this.b.rig.spr = v; }
  pose(p) { return p; }
  reset(x, y, a) { this.x = x; this.y = y; this.face = a; const b = this.b; b.x = x; b.y = y; b.ang = b.dir = a; b.base = { x, y }; b.home = { x, y }; }
  squash() {}
  flinch() {}
  update(dt) {
    const b = this.b;
    this.time += dt;
    if (this.at !== undefined) b.t = Math.max(0, this.at - dt);
    b.base = { x: this.x, y: this.y };
    b.dir += clamp(angDiff(b.dir, this.face), -7 * dt, 7 * dt);
    b.update(dt);
    this.J = b.rig.J;
  }
  lerpJ() { return this.J; }
}

// The part of each move the shadow plays: its movement, and the movement's times at the start of the wind-up, the
// blow, the end of the blow and the end of the recovery.
const RN_SH_ACTS = {
  sweep: ['wing', 0.0, 0.62, 0.95, 1.6],
  crane: ['cranes', 0.0, 1.16, 1.5, 2.4],
  line: ['xline', 0.0, 1.6, 2.2, 3.0],
};

class RnShade extends Monster {
  update(dt) {
    super.update(dt);
    // (a pair skill moves him itself: pair.js, which this class loads after)
    if (this.pairOn && !this.dead) return;
    const R = this.rig, b = R.b, st = this.state, A = this.mv && RN_SH_ACTS[this.mv];
    R.x = this.x; R.y = this.y;
    if (A && ['windup', 'strike', 'recover'].includes(st) && !this.dead) {
      const [id, a0, a1, a2, a3] = A;
      if (b.id !== id || this.actFor !== this.moveN) { this.actFor = this.moveN; b.go(id, this.lungeAng); }
      const W = this.windDur(), D = this.strikeDur || this.move.dur, rec = this.move.rec * (this.team === 'ally' ? 0.6 : 1);
      R.at = st === 'windup' ? lerp(a0, a1, clamp(this.t / W, 0, 1)) : st === 'strike' ? lerp(a1, a2, clamp(this.t / D, 0, 1)) : lerp(a2, a3, clamp(this.t / rec, 0, 1));
    } else {
      R.at = undefined;
      const moving = Math.hypot(this.x - (this.lastX ?? this.x), this.y - (this.lastY ?? this.y)) / Math.max(dt, 1e-4);
      const want = !this.dead && moving > 30 && st === 'chase' ? 'walk2' : 'rest2';
      if (b.id !== want) b.go(want, b.dir);
    }
    this.lastX = this.x; this.lastY = this.y;
  }
  begin(name, tg) { this.moveN = (this.moveN || 0) + 1; this.inked = new Set(); super.begin(name, tg); }
  draw(ctx, alpha = 1) {
    const b = this.rig.b;
    if (!b.rig.J) return;
    let a = this.state === 'spawn' ? clamp(this.t / 0.5, 0, 1) : 1;
    if (this.dead && this.fade !== undefined) a = this.fade;
    a *= tempAlpha(this) * alpha;
    // (stepped, never a smooth fade)
    b.alpha = Math.ceil(a * 8) / 8;
    b.lit = this.lit;
    b.draw(ctx, { shadow: this.team === 'ally', noAura: true, eyeBright: this.state === 'windup' ? 2 : 1.4,
      tint: this.flash > 0 ? { color: '#ffffff', a: Math.min(0.5, this.flash * 7) } : this.shade ? { color: '#05030c', a: this.shade * 0.92 } : null });
  }
}

// a line of n + 1 points from a to b
const rnShLine = (a, b, n = 6) => [...Array(n + 1)].map((_, i) => ({ x: lerp(a.x, b.x, i / n), y: lerp(a.y, b.y, i / n), u: 0 }));
// a blow that lands after its move has ended: as hard as the move was (its boost), and once on each thing it reaches
function rnShLate(m, shape, mult, o, boost = 1) {
  if (m.dead) return 0;
  const b = m.boost, h = m.hits;
  m.boost = boost; m.hits = new Set();
  try { return m.strike(shape, mult, o); } finally { m.boost = b; m.hits = h; }
}
// his hits: with Ink Thorns (level 5), each writes its stroke of ink across what it hit
function rnShStrike(m, shape, mult, o) {
  return m.strike(shape, mult, { ...o, on: t => {
    if (o.on) o.on(t);
    if (!m.sh || m.sh.level < 5 || !m.inked || m.inked.has(t)) return;
    m.inked.add(t);
    rnShThorns(m, t, o.ang === undefined ? angTo(m, t) : o.ang);
  } });
}
function rnShThorns(m, t, ang) {
  const T = RN_SH.thorns, fx = m.rig.b.fx, n = ang + Math.PI / 2, c = { x: t.x, y: t.y };
  const a = { x: c.x - Math.cos(n) * T.len / 2, y: c.y - Math.sin(n) * T.len / 2 }, z = { x: c.x + Math.cos(n) * T.len / 2, y: c.y + Math.sin(n) * T.len / 2 };
  const pts = rnShLine(a, z, 6);
  fx.stroke(pts, { w: 5, write: 0.15, hold: T.after + 0.4, dry: 0.8 });
  fx.after(T.after, () => {
    fx.thorn(pts, { h: 30, w: 3, gap: 12, run: 0.12, life: 0.7 });
    Sfx.play('rnSnap', 0.5);
    rnShLate(m, Shape.lane(a.x, a.y, n, T.len, T.wide), T.k, { kb: 100, stagger: 2, tier: 2, ang: n });
  });
}

KITS.rnGeneral = {
  name: 'Ronin General', cls: RnShade,
  get gate() { return GATES.temple ? GATES.temple.name : ''; },
  body: 'brute', boss: true, spawnT: 1.0, flairT: 1.4,
  gore: SHADE_BITS, hue: ['#8a6cff', '#f0e6ff', '#140a34'],
  def: { hp: 900, r: 28, s: 2.2, speed: 235, dmg: 28, xp: 0, soul: 0, armor: true, heavy: true },
  roam: { near: 140, far: 230, circle: 0.7, back: 0.5, face: true }, turn: 5, turnAim: 9, acc: 6,
  voice: { tell: 'rnDraw', attack: 'rnCut', yelp: 'rnDull', die: 'rnSink' },
  rig: (x, y, ang) => new RnShadeRig(x, y, ang),
  step() {},
  tick(m, dt) { if (Math.random() < dt * 1.2) FX.bit(m.x + rand(-26, 26), m.y + rand(-14, 14), { z: rand(10, 70), vz: 24, life: rand(0.6, 1.1), grav: 0, cols: SHADE_BITS }); },
  // (his ink, on the floor under everything)
  ground(m, ctx) { if (m.rig.b) m.rig.b.drawGround(ctx); },
  pose: () => ({}),
  dead: () => ({}),
  moves: {
    // Wing Cut: one level sweep across the front of him, written into the air
    sweep: {
      range: [0, 200], wind: 0.55, lock: 0.75, dur: 0.3, rec: 0.8, weight: 3, firm: true,
      shape: m => Shape.cone(m.x, m.y, m.lungeAng, RN_SH.sweep.span, RN_SH.sweep.r),
      go(m) { m.did = false; },
      run(m) {
        if (m.did || m.t < 0.05) return;
        m.did = true;
        const S = RN_SH.sweep, fx = m.rig.b.fx, a = m.lungeAng;
        fx.arc(m.x, m.y, 40, a - S.span / 2, a + S.span / 2, 150, { w: 6, write: 0.12, hold: 0.25, dry: 0.5, tilt: 6 });
        fx.feathers({ ...m.rig.b.tip(), u: 30 }, 5);
        rnShStrike(m, Shape.cone(m.x, m.y, a, S.span, S.r), S.mult, { kb: 180, stagger: 5, tier: 3 });
      },
    },
    // Crane Dive (level 10): a flick, and one crane climbs out of the blade, hangs over the spot and dives on it
    crane: {
      range: [120, 520], wind: 1.0, lock: 0.7, dur: 0.2, rec: 0.9, weight: 2, firm: true, lv: 10,
      shape: m => Shape.circle(m.aimAt.x, m.aimAt.y, RN_SH.crane.r),
      go(m, tg) {
        const C = RN_SH.crane, b = m.rig.b, fx = b.fx, spot = { x: m.aimAt.x, y: m.aimAt.y }, tip = b.tip(), boost = m.boost;
        fx.spirit(new RnShadeCrane({ from: { ...tip, u: Math.max(40, tip.u) }, spot, a: m.lungeAng, hit: C.after, climb: 0.35, high: 120, seed: rand(TAU), k: 1.2 }));
        fx.splash(tip, 8, m.lungeAng, 0.8, 0.7);
        Sfx.play('rnFlick', 0.6); Sfx.play('rnCrane', 0.6);
        fx.after(C.after, () => { Sfx.play('rnSplash', 0.6); rnShLate(m, Shape.circle(spot.x, spot.y, C.r), C.mult, { kb: 220, stagger: C.stagger, tier: 3 }, boost); });
      },
      run() {},
    },
    // The Single Line, his signature: the long wait at his hip, one cut along a line ahead of him, then the click home
    // and the line bursts
    line: {
      range: [0, 320], wind: 1.2, lock: 0.85, dur: 0.65, rec: 0.8, weight: 0, firm: true, sig: true,
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, RN_SH.line.len, RN_SH.line.wide),
      go(m) { m.cut = false; m.burst = false; },
      run(m) {
        const L = RN_SH.line, fx = m.rig.b.fx, a = m.lungeAng, end = { x: m.x + Math.cos(a) * L.len, y: m.y + Math.sin(a) * L.len };
        if (!m.cut && m.t >= 0.02) {
          m.cut = true; m.lineA = a; m.lineAt = { x: m.x, y: m.y };
          const pts = rnShLine({ x: m.x + Math.cos(a) * 30, y: m.y + Math.sin(a) * 30 }, end, 16).map((p, i) => ({ ...p, u: 52 + i * 0.6 }));
          fx.stroke(pts, { air: true, w: 6.5, write: 0.06, hold: 0.5, dry: 0.5, wet: 0.6 });
          Sfx.play('rnCutBig', 0.7);
          rnShStrike(m, Shape.lane(m.x, m.y, a, L.len, L.wide), L.cut, { kb: 140, stagger: 4, tier: 3, ang: a });
        }
        if (m.cut && !m.burst && m.t >= L.click) {
          m.burst = true;
          const o = m.lineAt, g = m.lineA;
          for (let i = 1; i <= 12; i++) { const p = { x: o.x + Math.cos(g) * L.len * i / 12, y: o.y + Math.sin(g) * L.len * i / 12, u: 52 }; fx.splash(p, 3, g + Math.PI / 2, 1.2, 0.6); fx.wash(p.x, p.y, rand(12, 18) * AU, { wait: 0.06 + rand(0.1), life: 2.4, grow: 7 }); }
          Sfx.play('rnClack', 0.7); Sfx.play('rnSplash', 0.7);
          m.hits.clear();
          rnShStrike(m, Shape.lane(o.x, o.y, g, L.len, L.wide), L.burst, { kb: 220, stagger: 6, tier: 3, ang: g });
        }
      },
    },
  },
};

// Crane from Below, the bond: ink wells up under whoever attacked, and a crane bursts up out of it
{
  const bd = Player.prototype.bondDodge;
  Player.prototype.bondDodge = function (src) {
    bd.call(this, src);
    const w = bondNow('rnGeneral');
    if (!w || !src || src.dead || !G.enemies.includes(src) || G.simTime < this.bondAt || w.sig) return;
    const B = BONDS.rnGeneral, me = this, g = w.grade, fx = w.rig.b.fx;
    this.bondAt = G.simTime + B.cd[g];
    fx.wash(src.x, src.y, 30 * AU, { life: 2, grow: 9 });
    Sfx.play('rnHush', 0.6);
    fx.after(B.delay, () => {
      if (src.dead || w.dead) return;
      fx.spirit(new RnShadeCrane({ from: { x: src.x, y: src.y, u: 0 }, spot: { x: src.x, y: src.y }, a: angTo(w, src), rise: true, k: 1.2 }));
      Sfx.play('rnCrane', 0.8);
      me.strike(src, me.atkP * B.mult[g], { id: 'CRANE', echo: true, stagger: B.stagger, kb: 120, tier: 3, ang: angTo(me, src) }, true);
    });
  };
}

// ---------------------------------------------------------------- Ink and Seal (his pair skill)
// He goes to the mark's side and writes a character round it on the floor, four strokes, each cutting what it crosses;
// the hunter leaps in and lands on the middle of it with a heavy attack, the seal stamps there, and every stroke
// stands up in thorns at once.
const RN_PAIR = { reach: 460, ahead: 220, side: 150, dur: 2.6,
  stroke: { at: 0.12, every: 0.3, write: 0.18, w: 40, mult: 1.2, stagger: 3, kb: 120, tier: 2 },
  leap: 1.35, land: 1.75, hop: 80, short: 40,
  slam: { id: 'INKSEAL', mult: 7, sh: 3, r: 150, stagger: 20, kb: 420, tier: 4 } };
// the character (a tree: across, down, and the two sweeps), round its middle
const RN_PAIR_CHAR = [[[-120, -50], [120, -50]], [[0, -130], [0, 130]], [[-10, -30], [-120, 90]], [[10, -30], [120, 90]]];
PAIRS.rnGeneral = {
  name: 'Ink and Seal', turn: 14,
  start(p, w, P) {
    const R = RN_PAIR, e = pairPick(p, R.reach);
    const T = P.T = e ? { x: e.x, y: e.y } : { x: p.x + Math.cos(P.ang) * R.ahead, y: p.y + Math.sin(P.ang) * R.ahead };
    keepInRoom(T, 60);
    // he writes from the side of it away from the hunter, a little across
    const out = angTo(p, T) + (Math.sin(angTo(p, T)) > 0 ? -0.9 : 0.9), q = { x: T.x + Math.cos(out) * R.side, y: T.y + Math.sin(out) * R.side, r: w.r };
    keepInRoom(q);
    pairBring(w, q.x, q.y, angTo(q, T));
    w.state = 'pair'; w.t = 0; w.rig.at = undefined;
    w.rig.b.go('xwrite', angTo(q, T));
    P.dur = R.dur; P.from = { x: p.x, y: p.y }; P.strokes = RN_PAIR_CHAR.map(([a, b]) => rnShLine({ x: T.x + a[0], y: T.y + a[1] }, { x: T.x + b[0], y: T.y + b[1] }, 6));
    P.wrote = 0; P.sh = P.strokes.map(() => new Set());
    const d = dist(p, T), a = angTo(p, T);
    P.to = d > R.short ? { x: T.x - Math.cos(a) * R.short, y: T.y - Math.sin(a) * R.short } : { x: p.x, y: p.y };
    p.thU = a;
    Sfx.play('rnDraw', 0.6);
  },
  shadow(w, P) {
    const R = RN_PAIR, S = R.stroke, fx = w.rig.b.fx;
    // each stroke: written in, and it cuts whatever it crosses as it goes
    while (P.wrote < P.strokes.length && P.t >= S.at + P.wrote * S.every) {
      const pts = P.strokes[P.wrote];
      fx.stroke(pts, { w: 9, write: S.write, hold: R.land - P.t + 0.6, dry: 0.9 });
      fx.splash({ ...pts[0], u: 8 }, 4, angTo(pts[0], pts[pts.length - 1]), 0.5, 0.5);
      Sfx.play('rnStroke', 0.6);
      P.wrote++;
    }
    for (let i = 0; i < P.wrote; i++) {
      const pts = P.strokes[i], k = clamp((P.t - S.at - i * S.every) / S.write, 0, 1), a = pts[0], z = pts[pts.length - 1], g = angTo(a, z), L = dist(a, z) * k;
      if (k <= 0) continue;
      for (const e of G.enemies) {
        if (e.dead || e.hidden || P.sh[i].has(e) || ['corpse', 'dying', 'intro'].includes(e.state) || !Shape.hits(Shape.lane(a.x, a.y, g, L, S.w), e)) continue;
        P.sh[i].add(e);
        landBlow(true, e, w.dmg * S.mult * P.k, w, { ang: g, kb: S.kb, stagger: S.stagger, tier: S.tier });
      }
    }
    return angTo(w, P.T);
  },
  step(p, w, P, dt) {
    const R = RN_PAIR, t = P.t;
    let x = P.from.x, y = P.from.y, z = 0;
    if (t >= R.leap) {
      const k = clamp((t - R.leap) / (R.land - R.leap), 0, 1);
      x = lerp(P.from.x, P.to.x, k); y = lerp(P.from.y, P.to.y, k); z = Math.sin(Math.PI * k) * R.hop;
      if (!P.jumped) { P.jumped = true; Sfx.play('dash'); }
    }
    if (t >= R.land && !P.landed) { P.landed = true; this.land(p, w, P); }
    p.fvx = (x - p.x) / dt; p.fvy = (y - p.y) / dt; p.z = z;
    p.thU = turnToward(p.thU, angTo(p, P.T), 20 * dt); p.atkAng = p.thU;
    p.dY = 0;
  },
  land(p, w, P) {
    const R = RN_PAIR, O = R.slam, T = P.T, fx = w.rig.b.fx, S = R.stroke;
    fx.seal(T, { size: 34, life: 2.4 });
    for (const pts of P.strokes) fx.thorn(pts, { h: 40, w: 4, gap: 11, run: 0.12, life: 0.8 });
    fx.splash({ x: T.x, y: T.y, u: 10 }, 16, 0, Math.PI, 1);
    FX.crack(T.x, T.y, 90); FX.dust(T.x, T.y, 10, null, { speed: 220, size: 10 });
    for (const e of G.enemies) {
      if (e.dead || e.hidden || ['corpse', 'dying', 'intro'].includes(e.state)) continue;
      const on = dist(T, e) <= O.r + e.r || P.strokes.some(pts => { const a = pts[0], z = pts[pts.length - 1]; return Shape.hits(Shape.lane(a.x, a.y, angTo(a, z), dist(a, z), S.w), e); });
      if (!on) continue;
      const a = angTo(T, e);
      p.strike(e, p.atkP * O.mult * p.skillP * P.k, { id: O.id, kb: O.kb, stagger: O.stagger, tier: O.tier, ang: a }, true);
      landBlow(true, e, w.dmg * O.sh * P.k, w, { ang: a, kb: O.kb, stagger: O.stagger, tier: O.tier });
    }
    Sfx.play('slashHeavy'); Sfx.play('rnSeal'); Sfx.play('rnCrash', 0.7); Cam.shake(12, 0.4); Cam.punch && Cam.punch(0.04); feel(3);
  },
  end(p, w, P) {
    if (w.dead) return;
    w.rig.at = undefined; w.rig.b.go('rest2', w.ang);
    w.state = 'chase'; w.t = 0; w.move = null;
  },
  pose(p, P, base) {
    const R = RN_PAIR, t = P.t, H = AP.HEAVY;
    if (t < R.leap) return mixPose(base, PAIR_POSES.high, smooth(clamp(t / R.leap, 0, 1)));
    if (t < R.land) return mixPose(PAIR_POSES.high, H.S, smooth((t - R.leap) / (R.land - R.leap)));
    const k = (t - R.land) / (R.dur - R.land);
    return k < 0.3 ? mixPose(H.S, H.F, smooth(k / 0.3)) : mixPose(H.F, H.E || base, smooth((k - 0.3) / 0.7));
  },
};

// ---------------------------------------------------------------- his Arise (arise.js)
//
// Where he went only the hat is left; his ink wells up round it and he is called back up out of it, a little at a
// time. Close, he resists the way he fights: each surge is a stroke written along the floor at the hunter. Held, the
// stroke dries where it lies and he comes up further; slipped, it reaches the hunter's feet. Free: he turns his back
// and goes down into the ink, and it dries. His: he comes all the way up, kneels, and holds out the sword, hilt first.

const RN_ARISE = { depth: 160, pool: 58, look: 0.6, seal: 2.0, end: 3.8, short: 70 };
{
  const RP = RoninGeneral.prototype;
  Object.defineProperty(RP, 'ariseType', { get() { return 'rnGeneral'; }, configurable: true });
  Object.defineProperty(RP, 'ariseOwn', { get() { return true; }, configurable: true });
  Object.defineProperty(RP, 'ariseKeeps', { get() { return true; }, configurable: true });
  Object.defineProperty(RP, 'ariseTimes', { get() {
    return G.cine && G.cine.willing ? { howl: 5.2, end: 7.0, ash: 1.0 } : { howl: SURGE.top + RN_ARISE.seal, end: SURGE.top + RN_ARISE.end, ash: 1.2 };
  }, configurable: true });
  RP.rnHat = function () { return { x: this.body.x, y: this.body.y }; };
  RP.ariseY = function () { return this.rnShade ? this.rnShade.y : this.y; };
  RP.ariseAshAt = function () { return this.rnPool || this.rnHat(); };
  RP.ariseGrip = function () {
    const S = this.rnShade, J = S && S.rig.J;
    return S && (S.up || 0) > 0.3 && J && J.chest ? { ...J.chest } : { x: (this.rnPool || this).x, y: (this.rnPool || this).y, u: 6 };
  };
  // it remembers him: already well up out of the ink, the blade low, waiting, when the hunter gets there
  RP.ariseOpen = function (c) { c.rnKnows = true; Sfx.play('rnRise', 0.4); };
  // each surge: a stroke of ink written along the floor at the hunter
  RP.ariseSurge = function (c, i, what) {
    const S = this.rnShade, p = G.player;
    if (!S) return;
    const fx = S.fx;
    if (what === 'tell') {
      const a = angTo(S, p), d = Math.max(60, dist(S, p) - RN_ARISE.short), side = (i % 2 ? 1 : -1) * 16, n = a + Math.PI / 2, pts = [];
      for (let j = 0; j <= 8; j++) { const f = j / 8, r = lerp(40, d, f), o = Math.sin(f * Math.PI) * side; pts.push({ x: S.x + Math.cos(a) * r + Math.cos(n) * o, y: S.y + Math.sin(a) * r + Math.sin(n) * o, u: 0 }); }
      (this.rnStrokes = this.rnStrokes || [])[i] = fx.stroke(pts, { w: 8, write: SURGE.tell - 0.06, hold: 1.6, dry: 0.9 });
      this.rnEnd = pts[pts.length - 1];
      S.go('xstroke', a);
      Sfx.play('rnBrush', 0.6);
    }
    if (what === 'land') { const q = this.rnEnd; if (q) fx.splash({ ...q, u: 4 }, 8, angTo(S, q), 0.6, 0.7); Sfx.play('rnSplash', 0.5); }
    // held: the stroke dries where it lies
    if (what === 'held') {
      const q = this.rnStrokes && this.rnStrokes[i];
      if (q) { q.T.hold = Math.max(0, q.t - q.write); q.T.dry = 0.5; }
      if (this.rnEnd) fx.wisp({ ...this.rnEnd, u: 4 }, 4);
      Sfx.play('rnDry', 0.7);
    }
    // slipped: it runs on to his feet
    if (what === 'slip') {
      const a = this.rnEnd, b = { x: p.x, y: p.y };
      if (a) { fx.stroke(rnShLine(a, b, 4), { w: 6, write: 0.12, hold: 0.8, dry: 0.8 }); fx.splash({ ...b, u: 4 }, 8, angTo(a, b), 0.8, 0.7); }
      Sfx.play('rnSplash', 0.7);
    }
  };
  // he gets away: he turns his back and goes down into the ink, and it dries
  RP.ariseBreak = function (c) {
    const p = G.player, S = this.rnShade, a = angTo(S || this, p);
    Sfx.play('ariseBreak'); Sfx.play('rnSink'); Cam.shake(8, 0.4);
    this.rnAway = true;
    if (S) for (const q of S.fx.strokes) { q.T.hold = Math.max(0, Math.min(q.T.hold, q.t - q.write)); q.T.dry = 0.7; }
    p.kx = Math.cos(a) * 160; p.ky = Math.sin(a) * 160; p.gest = null; p.hurtFwd = false;
    return true;
  };
  // he rises: all the way out
  RP.ariseWon = function (c) {
    const S = this.rnShade;
    Sfx.play('arise'); Sfx.play('rnRise', 0.7); Cam.shake(12, 0.4);
    if (S) { FX.ring(S.x, S.y, 20, 360, '#b49cff', 0.7, 10); shadeBurst(S.x, S.y, 24, 140, 36); S.fx.wisp({ x: S.x, y: S.y, u: 20 }, 8); }
    return true;
  };

  RP.ariseStep = function (k, dt, c) {
    const p = G.player;
    if (!this.rnShade) {
      const h = this.rnHat(), S = (this.rnShade = rnShadeBody(h.x, h.y, angTo(h, p)));
      S.go('xrise', angTo(h, p)); S.up = c && c.rnKnows ? 0.4 : 0; S.riseZ = -RN_ARISE.depth * (1 - S.up);
      this.rnPool = { x: h.x, y: h.y, r: 0 };
      this.rnAway = false; this.rnSealed = false; this.rnStrokes = [];
    }
    const S = this.rnShade, P = this.rnPool, f = c ? c.t - SURGE.turn : -9, T = this.ariseTimes;
    // his ink wells up round the hat, into a pool
    P.r = chase(P.r, k > 0.3 && !(this.rnAway && f > 1.2) ? RN_ARISE.pool : 0, this.rnAway ? 1.6 : 3, dt);
    // how far up out of it he is
    let up;
    if (!c || c.willing || c.kind === 'won') up = clamp((k - SURGE.from) / (SURGE.top + 0.4 - SURGE.from), 0, 1);
    else if (c.kind === 'lost') up = f < 0.3 ? S.up || 0 : Math.max(0, (S.up || 0) - dt * 1.1);
    else up = c.t < SURGE.fire ? clamp((c.t - 0.6) / 0.8, 0, 1) * 0.35 : clamp(lerp(0.2, 0.9, c.lv), 0, 1);
    if (c && c.rnKnows && c.kind !== 'lost' && (!c.willing || k < SURGE.from)) up = Math.max(up, 0.4);
    S.up = c && c.kind === 'fight' ? chase(S.up || 0, up, 6, dt) : up;
    S.riseZ = -RN_ARISE.depth * (1 - smooth(S.up));
    // free: his back to the hunter; his: he looks at the hunter, then kneels and holds out the sword
    const r = k - SURGE.top;
    const want = this.rnAway ? angTo(p, S) : angTo(S, p);
    if (this.rnAway && f > 0.15 && S.id !== 'xrise') S.go('xrise', S.dir);
    const offer = c && (c.willing ? k > SURGE.top + 1.0 : c.kind === 'won' && r > RN_ARISE.look);
    if (offer && S.id !== 'xoffer') S.go('xoffer', angTo(S, p));
    if (S.id === 'xstroke' && S.t >= S.act.dur) S.go('xrise', S.dir);
    S.dir += clamp(angDiff(S.dir, want), -3 * dt, 3 * dt);
    // the seal, stamped on the floor between them as he is claimed
    if (c && c.kind !== 'lost' && k > T.howl && !this.rnSealed) {
      this.rnSealed = true;
      S.fx.seal({ x: lerp(S.x, p.x, 0.45), y: lerp(S.y, p.y, 0.45) }, { size: 30, life: 3 });
    }
    S.base = { x: P.x, y: P.y }; S.home = { x: P.x, y: P.y };
    S.update(dt);
    // ink drips off him while he is half in it
    if (S.up > 0.05 && S.up < 0.95 && Math.random() < dt * 10) S.fx.wisp({ x: S.x + rand(-14, 14), y: S.y + rand(-6, 6), u: 4 }, 1);
  };

  RP.drawArise = function (ctx, k, c) {
    const S = this.rnShade, P = this.rnPool;
    // the pool he is in: violet-black ink, a paler rim where it meets the gravel
    if (P && P.r > 1) {
      const L = PixLayer.begin(ctx), [X, Y] = thScr(P.x, P.y, 0), R = P.r * ART_S, Ry = R * TILT;
      const dark = packRGB(6, 3, 18), deep = packRGB(26, 14, 70), edge = packRGB(90, 64, 190);
      for (let y = -Math.ceil(Ry); y <= Ry; y++) {
        const w = Math.round(R * Math.sqrt(Math.max(0, 1 - (y / Ry) ** 2)) * (1 + 0.06 * Math.sin(y * 1.7)));
        if (w < 1) continue;
        L.row(Math.round(X - w), Math.round(Y + y), w * 2 + 1, Math.abs(y) > Ry - 2 ? deep : dark);
        L.dot(Math.round(X - w), Math.round(Y + y), edge); L.dot(Math.round(X + w), Math.round(Y + y), edge);
      }
      L.end();
    }
    if (!S || !S.rig.J) return;
    S.drawGround(ctx);
    S.alpha = 1;
    S.draw(ctx, { shadow: true, noAura: true, eyeBright: 1.6 });
  };
}

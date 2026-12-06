'use strict';
// Red Vael: Vael, the Oathless, in the Red Hall (world/red.js; what he gains: docs/plan/SPOILERS-red-gates.md).
// Everything he had, a rank harder, and:
//  - he counters: when he steps aside out of an attack the hunter has thrown at him, the next thing he does is a
//    quick thrust back, with a clear glint first;
//  - once he has read the hunter's finisher (three runes), he answers with the hunter's own most-used skill, his way;
//  - if the hunter lets his vow fall, the swords that come down stay standing in the hall, and from then on he calls
//    them home to his hand one at a time, through whatever is between.
// Vael's own file calls into this one only when this.red is set, so a normal fight is exactly as it was.

// riposte: how near the hunter has to be as he steps aside. kept: the most swords that stay, how often one is called,
// the warning of its flight, when its aim stops following him, and the width and weight of that flight.
const VAEL_RED = {
  riposte: { near: 330 },
  kept: { most: 8, every: [4.5, 6.5], tell: 1.1, lock: 0.4, w: 70, dmg: 20 },
  tint: { color: '#ff2a3a', a: 0.12 },
  // the hunter's skills, as he does them: which of his swings stands in for each
  borrow: { cyclone: ['bSpin', 'bSpin'], lunge: ['bLunge'], shade: ['slip', 'bCut'], rend: ['bHeavy'], vital: ['bCut', 'bHeavy'], toll: ['bHeavy'], trap: ['bHeavy'], outcry: ['bLunge'], grave: ['bHeavy'] },
};

// His swings for those (never in a normal fight). riposte: quick, but never under the 0.45 s every cut keeps.
Object.assign(VAEL.swings, {
  riposte: { look: 'thrust', tell: 0.5, next: 0.5, lock: 0.22, step: 120, rush: 0.1, turn: 1.2, dmg: 24, rec: 0.8, riposte: true, shapes: (v, x, y, a) => [Shape.lane(x, y, a, 260, 90)] },
  // Cyclone: he turns on the spot with Vigil out at full length, twice
  bSpin: { look: 'reap', tell: 1.0, next: 0.8, lock: 0.34, step: 0, rush: 0.1, spin: true, dmg: 22, rec: 1, borrowed: true, shapes: (v, x, y) => [Shape.circle(x, y, 230)] },
  // Lunge (and Outcry): straight through the hunter, the length of the dash
  bLunge: { look: 'draw', tell: 1.05, next: 0.9, lock: 0.34, dash: true, rush: 0.1, dmg: 24, rec: 0.9, borrowed: true, shapes: (v, x, y, a, f) => [{ ...Shape.lane(f.x, f.y, a, dist(f, { x, y }) + 60, 110), path: true }] },
  // Shadow Step and the cutting skills: in close, a cut that ends behind the hunter
  bCut: { look: 'thrust', tell: 0.75, next: 0.6, lock: 0.26, step: 150, rush: 0.12, turn: 1.2, dmg: 22, rec: 0.9, borrowed: true, shapes: (v, x, y, a) => [Shape.lane(x, y, a, 300, 96)] },
  // the heavy ones: one great blow on the hunter's spot
  bHeavy: { look: 'over', tell: 1.0, next: 0.9, lock: 0.34, step: 110, rush: 0.14, turn: 1, dmg: 28, rec: 1.1, borrowed: true, shapes: (v, x, y, a) => [Shape.circle(x + Math.cos(a) * 140, y + Math.sin(a) * 140, 125)] },
});

// ---------------------------------------------------------------- the Red fight's own swings (v0.41.0)
// A hunter who knows the normal fight should be wrong about most of what comes. Every one of these keeps the rules of
// his engine: each is warned of on the floor (tell() keeps 0.45 s for a cut and 1.2 s for anything wide), its aim
// locks, and it hits only what its warning showed. None of them are used outside the Red Hall.
const VR_W = VAEL.swings;
// a chord of the hall through q, square to a: a wall from one side of the pit to the other
function vrChord(q, a, w) {
  const p = a + Math.PI / 2, back = pitRay(q.x, q.y, p + Math.PI, 0), fwd = pitRay(q.x, q.y, p, 0);
  return { ...Shape.lane(q.x - Math.cos(p) * back, q.y - Math.sin(p) * back, p, back + fwd, w), wall: true };
}
Object.assign(VAEL.swings, {
  // -- the old cuts, otherwise
  // low and flat from his right: it passes over the floor close under him, and reaches further
  rLow: { look: 'right', tell: 0.75, next: 0.8, lock: 0.26, step: 90, rush: 0.16, turn: 1, dmg: 18, pip: 1, rec: 0.7, shapes: (v, x, y, a) => [Shape.band(x, y, a, 3.3, 95, 250)] },
  rLowL: { look: 'left', tell: 0.75, next: 0.8, lock: 0.26, step: 90, rush: 0.16, turn: 1, dmg: 18, pip: 1, rec: 0.7, shapes: (v, x, y, a) => [Shape.band(x, y, a, 3.3, 95, 250)] },
  // nearly all the way round in front, but shorter
  rWide: { look: 'right', tell: 0.75, next: 0.9, lock: 0.26, step: 70, rush: 0.16, turn: 1, dmg: 17, pip: 1, rec: 0.7, shapes: (v, x, y, a) => [Shape.cone(x, y, a, 3.4, 195)] },
  // a lunge from twice as far, and a second thrust straight after the first
  rThrustL: { look: 'thrust', tell: 0.85, next: 0.9, lock: 0.28, step: 170, rush: 0.14, turn: 0.9, dmg: 20, pip: 1, rec: 0.8, shapes: (v, x, y, a) => [Shape.lane(x, y, a, 380, 76)] },
  rThrust2: { look: 'thrust', tell: 0.6, next: 0.5, lock: 0.22, step: 60, rush: 0.12, turn: 0.6, dmg: 18, pip: 1, rec: 0.8, shapes: (v, x, y, a) => [Shape.lane(x, y, a, 260, 84)] },
  // the overhead cut, further out; and the quick one that follows a held one
  rOverF: { look: 'over', tell: 0.8, next: 0.95, lock: 0.3, step: 150, rush: 0.16, turn: 1, dmg: 22, pip: 1, rec: 0.9, shapes: (v, x, y, a) => [Shape.circle(x + Math.cos(a) * 210, y + Math.sin(a) * 210, 105)] },
  rOverQ: { look: 'over', tell: 0.5, next: 0.5, lock: 0.22, step: 100, rush: 0.14, turn: 1.2, dmg: 22, pip: 1, rec: 0.9, shapes: (v, x, y, a) => [Shape.circle(x + Math.cos(a) * 130, y + Math.sin(a) * 130, 100)] },
  // the cut he holds, held longer still (and then the quick one comes after it)
  rLate: { look: 'over', tell: 2, next: 2, lock: 0.3, step: 120, rush: 0.14, turn: 1.4, dmg: 25, pip: 1, rec: 0.9, shove: 500, shapes: (v, x, y, a) => [Shape.circle(x + Math.cos(a) * 130, y + Math.sin(a) * 130, 100)] },
  // the reap with a hole in it: hug him and it passes over
  rReapW: { look: 'reap', tell: 1.2, next: 1.2, lock: 0.4, step: 0, rush: 0.1, spin: true, dmg: 26, rec: 1.2, shove: 500, shapes: (v, x, y) => [Shape.band(x, y, 0, TAU, 95, 255)] },
  // Arm's Length, drawn in: straight after the measured cut, one short and wide at whoever stood inside it
  rIn: { look: 'left', tell: 0.55, next: 0.55, lock: 0.22, step: 40, rush: 0.12, turn: 1, dmg: 20, rec: 0.9, shapes: (v, x, y, a) => [Shape.cone(x, y, a, 3.2, 150)] },
  // the Gallows again, turned on whichever side they went to
  rGallowsT: { ...VR_W.gallows, next: 0.8, turn: 1.7 },
  // Broken Word: he stops twice; or the whole of it, and then again from the other side
  rWordF: { look: 'left', tell: 0.5, next: 0.5, lock: 0.2, step: 40, rush: 0.12, turn: 0, dmg: 0, rec: 0.3, feint: true, shapes: () => [], warn: (v, x, y, a) => [Shape.cone(x, y, a + v.wordWay * 0.85, 1.9, 240)] },
  rWordA2: { ...VR_W.wordA, warn: (v, x, y, a) => [Shape.cone(x, y, a - v.wordWay * 0.85, 1.9, 240)] },
  rWordB2: { ...VR_W.wordB, next: 0.5, shapes: (v, x, y, a) => [Shape.cone(x, y, a - v.wordWay * 0.85, 1.9, 240)] },
  // the draws: one quick, one held
  rDashS: { ...VR_W.dash, next: 0.6 },
  rDashL: { ...VR_W.dash, tell: 1.6, next: 1.6 },
  rWave: { ...VR_W.wave, next: 1.2 },
  // six swords out of the floor, evenly round him, with the hunter between two of them
  rSpokes6: { look: 'plant', tell: 1.3, next: 1.2, lock: 0.55, still: true, dmg: 22, rec: 1.1, swords: true, shapes: (v, x, y, a) => [0, 1, 2, 3, 4, 5].map(i => v.spoke(x, y, a + (i + 0.5) * Math.PI / 3, 80)) },
  // what comes after the old answers (Red only, through VaelRed.then)
  rKneelAfter: { look: 'over', tell: 0.6, next: 0.6, lock: 0.24, step: 90, rush: 0.14, turn: 1.2, dmg: 22, rec: 1, shapes: (v, x, y, a) => [Shape.circle(x + Math.cos(a) * 130, y + Math.sin(a) * 130, 100)] },
  rAnswer2: { look: 'left', tell: 0.5, next: 0.5, lock: 0.2, step: 80, rush: 0.14, turn: 1, dmg: 22, rec: 0.8, shapes: (v, x, y, a) => [Shape.cone(x, y, a, 1.9, 235)] },
  rRing: { look: 'plant', tell: 1.2, next: 1.2, lock: 0.5, still: true, dmg: 20, rec: 1.1, red: 'ring', shapes: (v, x, y) => [Shape.band(x, y, 0, TAU, 150, 330)] },

  // -- new in the Red Hall
  // Between Us: Vigil into the floor, and two walls of swords cross the hall, one either side of the hunter; then the
  // ground between them goes up too. Stay between the walls, then step out over where they stood.
  rWallO: { look: 'plant', tell: 1.35, next: 1.2, lock: 0.5, still: true, dmg: 22, rec: 1.2, swords: true, red: 'wall',
    shapes: (v, x, y, a) => { const q = v.target(); v.redWall = { x: q.x, y: q.y, a }; return [-1, 1].map(s => vrChord({ x: q.x + Math.cos(a) * s * 175, y: q.y + Math.sin(a) * s * 175 }, a, 100)).filter(L => L.len > 10); } },
  rWallC: { look: 'plant', tell: 1.2, next: 1.2, lock: 0.5, still: true, dmg: 24, rec: 1.3, swords: true, red: 'wall',
    shapes: (v, x, y, a) => { const W = v.redWall || { ...v.target(), a }; return [vrChord(W, W.a, 200)].filter(L => L.len > 10); } },
  // Broken Halo: he turns once with Vigil at full length, and only the floor close under him is spared; then he drives
  // it down and the halo's swords come down in a ring round him. In, then out.
  rHaloO: { look: 'reap', tell: 1.3, next: 1.3, lock: 0.42, step: 0, rush: 0.1, spin: true, dmg: 24, rec: 1, shapes: (v, x, y) => [Shape.band(x, y, 0, TAU, 130, 290)] },
  rHaloC: { look: 'plant', tell: 1.2, next: 1.2, lock: 0.5, still: true, dmg: 26, rec: 1.3, red: 'haloC', shapes: (v, x, y) => [Shape.circle(x, y, 170)] },
  // Debt Called: three of the hall's swords thrown in a fan. They stand where they land, and then all three are called
  // home to his hand together, through whatever is between.
  rDebt: { look: 'thrust', tell: 1.2, next: 1.2, lock: 0.4, step: 30, rush: 0.12, turn: 1, dmg: 18, rec: 0.7, red: 'debt',
    shapes: (v, x, y, a) => { const L = clamp(dist({ x, y }, v.target()) + 70, 220, 560); return [-0.5, 0, 0.5].map(o => Shape.lane(x, y, a + o, L, 70)); } },
  // The Sentence: the held cut, and as it lands the witnesses' swords burst up one after another along the line
  // beyond it, away from him. Step aside, not back.
  rSent: { look: 'over', tell: 1.5, next: 1.5, lock: 0.32, step: 110, rush: 0.14, turn: 1.2, dmg: 26, rec: 1.1, red: 'sent', shapes: (v, x, y, a) => [Shape.circle(x + Math.cos(a) * 140, y + Math.sin(a) * 140, 100)] },
});

// Debt Called and the Sentence: how long the thrown swords stand, the warning of their flight home and when it stops
// following him, and the line of the Sentence (how many, how far apart, the first and each after, how wide, how hard)
VAEL_RED.debt = { wait: 1.9, tell: 1.25, lock: 0.4, w: 70, dmg: 18 };
VAEL_RED.sent = { n: 4, gap: 125, first: 0.75, every: 0.2, r: 80, dmg: 18 };

// His moves in the Red Hall
VAEL_RED.moves = {
  rChain1: ['rLow', 'rise'], rChain2: ['left', 'right', 'rReapW'], rChain3: ['thrust', 'rThrust2', 'right', 'fall', 'fall'],
  rChain4: ['rWide', 'left', 'rThrustL', 'rOverF', 'rHaloO', 'rHaloC'], rChain5: ['right', 'rLowL', 'thrust', 'rThrust2', 'crossed', 'eclipse', 'rSpokes6'],
  rDraw3: ['dash', 'rDashS', 'last'], rDraw4: ['rDashL', 'dash', 'rDashS', 'last'], rDraw5: ['dash', 'rDashS', 'rDashL', 'dash', 'last'],
  rSlip1: ['slip', 'rLow', 'slip', 'rise'], rSlip2: ['rWide', 'slip', 'rThrust2', 'rReapW'], rSlip3: ['slip', 'rThrustL', 'slip', 'rLowL', 'slip', 'fall'],
  rLate1: ['rLate', 'rOverQ'], rLate2: ['right', 'rLate', 'rReapW'], rLate3: ['rLate', 'left', 'rLate', 'rOverQ'],
  rShears: ['shearC', 'shearO', 'shearC'], rFan: ['gaps', 'rSpokes6', 'fan'], rWave: ['waveX', 'rWave'], rWaveX: ['rWave', 'waveX', 'rWave'],
  rWord: ['wordA', 'rWordF', 'wordB'], rWord2: ['wordA', 'wordB', 'rWordA2', 'rWordB2'],
  rMeasure: ['measure', 'rIn'], rMeasure2: ['rLow', 'measure', 'rIn'],
  rGallows: ['gallows', 'rGallowsT'], rGallows2: ['slip', 'gallows', 'rGallowsT'], rGallows3: ['rThrustL', 'slip', 'gallows'],
  rBorrow: ['borrow', 'rThrustL'], rBorrow2: ['borrow', 'rWide', 'borrow'],
  rWall: ['rWallO', 'rWallC'], rHalo: ['rHaloO', 'rHaloC'], rDebt: ['rDebt'], rDebt2: ['rDebt', 'rLow', 'rise'], rSentence: ['rSent'], rSentence2: ['rThrustL', 'rSent'],
};
// what follows the old answers in the Red Hall: the rise from his knee, the answer from his guard, the eruption
VAEL_RED.then = { kneelRise: ['kneelRise', 'rKneelAfter'], answer: ['answer', 'rAnswer2'], erupt: ['erupt', 'rRing'] };
// His acts in the Red Hall: the same turns (gate) and anger (slow), and sets of their own
VAEL_RED.acts = [
  { ...VAEL.acts[0], sets: [['rChain2'], ['rSlip1', 'rMeasure'], ['rWall'], ['rWord'], ['guard', 'rChain1'], ['rGallows'], ['kneel', 'rMeasure'], ['rBorrow'], ['rLate1', 'rWave'], ['rChain3', 'rGallows2'], ['rFan', 'rSlip1'], ['sink', 'rMeasure2'], ['rDraw3', 'rChain1'], ['rSentence', 'rGallows3'], ['rLate2', 'rHalo'], ['rDebt2'], ['rHalo', 'rWord']] },
  { ...VAEL.acts[1], sets: [['rChain4'], ['circle', 'rWord2'], ['rDebt', 'rDraw4'], ['volley', 'rWall'], ['loose', 'rChain2', 'rMeasure'], ['sink', 'rSlip2'], ['kneel', 'rGallows2'], ['rLate3', 'rHalo'], ['rSentence2', 'rMeasure2'], ['guard', 'rSlip1'], ['loose', 'rFan'], ['rSlip3', 'rGallows3'], ['rWaveX', 'rLate1'], ['rHalo', 'rChain1'], ['loose', 'rDraw3'], ['rChain3', 'rSentence'], ['volley', 'rChain1'], ['rWall', 'rShears'], ['rBorrow2', 'rWord']] },
  { ...VAEL.acts[2], sets: [['rChain5'], ['circle', 'rWord2', 'rShears'], ['rDebt', 'kneel'], ['rWall', 'rHalo'], ['rShears', 'rGallows2'], ['loose', 'rChain3'], ['rDraw5', 'rMeasure'], ['volley', 'sink', 'rSentence'], ['rLate3', 'rSentence'], ['guard', 'rLate1', 'rMeasure2'], ['loose', 'rShears'], ['rSentence2', 'rGallows'], ['rWaveX', 'rSlip1'], ['rFan', 'rLate2'], ['rSlip3', 'sink'], ['loose', 'rDraw3', 'rGallows3'], ['rChain4'], ['rDebt2', 'rWall'], ['volley', 'rChain3', 'rMeasure']] },
];
// what each suits, and how long it rests (framework.js)
Object.assign(RANGES.vael, {
  rChain: 'close', rSlip: 'close', rLate: 'close', rGallows: 'close', rShears: 'close', rWord: 'close:10', rHalo: 'close:14',
  rMeasure: 'mid', rWall: 'mid:14', rSentence: 'mid:12', rDraw: 'far', rFan: 'far', rWave: 'far', rWaveX: 'far', rBorrow: 'far:14', rDebt: 'far:16',
});
// the lab's buttons in the Red Hall
VAEL_RED.lab = [...Object.keys(VAEL_RED.moves), 'guard', 'kneel', 'sink', 'volley', 'loose', 'circle'];
function vaelRedLab() {
  if (typeof BOSSES === 'undefined' || !BOSSES.vael || VaelRed.labbed) return;
  VaelRed.labbed = true;
  const base = BOSSES.vael.lab;
  Object.defineProperty(BOSSES.vael, 'lab', { get: () => (isRed() ? VAEL_RED.lab : base), configurable: true });
}
document.addEventListener('DOMContentLoaded', () => vaelRedLab());

const VaelRed = {
  init(b) {
    vaelRedLab();
    b.red = true;
    b.maxHp = b.hp = Math.round(VAEL.hp * RED.bossHp);
    b.barName = 'VAEL, THE RED OATH';
    b.kept = [];
  },
  might: b => (b.red ? RED.bossDmg : 1),
  tint: b => (b.red ? VAEL_RED.tint : null),
  light: () => [255, 96, 80],

  // A Red move's swings. (Without his halo he can light only three; three thrown swords at most; one debt at a time.)
  move(b, m) {
    let k = m;
    if (b.parts.halo.broken && (k === 'rChain4' || k === 'rChain5')) k = 'rChain3';
    if (k.startsWith('rBorrow') && G.projectiles.filter(q => q.borrowed && !q.dead).length >= VAEL.borrowed.most) k = 'rWord';
    if (k.startsWith('rDebt') && G.projectiles.some(q => q.debt && !q.dead)) k = 'rWall';
    return VAEL_RED.moves[k] || VAEL.moves[k];
  },
  // What his old answers carry on into, in the Red Hall (as they were, otherwise)
  then: (b, list) => (b.red && VAEL_RED.then[list[0]]) || list,
  // His answers to greed in the Red Hall
  greed: b => (b.act === 3 ? ['rChain1', 'rMeasure', 'rGallows', 'rShears', 'rHalo'] : ['rChain1', 'rMeasure', 'rGallows']),
  // A Red swing has landed: what else it leaves
  landed(b, S) {
    const k = S.red, s0 = b.shapes[0];
    if (k === 'haloC' && s0) {
      for (let i = 0; i < 12; i++) { const q = i / 12 * TAU; G.room.things.push(new OathSword(s0.x + Math.cos(q) * s0.r * 0.85, s0.y + Math.sin(q) * s0.r * 0.85, { delay: i * 0.012, life: 0.8 })); }
      FX.ring(s0.x, s0.y, 30, s0.r * 1.1, '#ffd68a', 0.45, 10); Sfx.play('swordsRise');
    } else if (k === 'ring' && s0) {
      for (let i = 0; i < 16; i++) { const q = i / 16 * TAU, r = (s0.r0 + s0.r) / 2; G.room.things.push(new OathSword(s0.x + Math.cos(q) * r, s0.y + Math.sin(q) * r, { delay: i * 0.01, life: 0.8 })); }
      FX.ring(s0.x, s0.y, s0.r0, s0.r, '#ffd68a', 0.45, 10); Sfx.play('swordsRise');
    } else if (k === 'debt') VaelRed.debt(b, b.shapes);
    else if (k === 'sent' && s0) VaelRed.sentence(b, s0, b.aim);
  },
  // Debt Called: the three thrown swords stand, and are called home together
  debt(b, lanes) {
    const D = VAEL_RED.debt, sw = lanes.map(L => { const s = new OathSword(L.x + Math.cos(L.ang) * (L.len - 30), L.y + Math.sin(L.ang) * (L.len - 30), { life: D.wait + D.tell + 0.3 }); G.room.things.push(s); return s; });
    for (const L of lanes) FX.slash({ x: L.x, y: L.y, ang: L.ang, z: 70, thrust: true, w: 18, len: L.len, sweep: 0.06, life: 0.26, cols: DUSK_STAB });
    for (const s of sw) { FX.crack(s.x, s.y, 40); FX.dust(s.x, s.y, 6, null, { speed: 180, size: 8 }); }
    Sfx.play('swordsRise');
    let to = { x: b.x, y: b.y };
    const ways = () => sw.map(s => { const a = angTo(s, to), d = Math.max(60, dist(s, to) + 40); return Shape.lane(s.x, s.y, a, d, D.w); });
    G.projectiles.push(new Stray(b, b.x, b.y, {
      debt: true, swords: sw, wait: D.wait + D.tell, stay: 0.1, team: 'foe',
      alive() { if (this.t < this.wait - D.lock) to = { x: b.x, y: b.y }; if (this.t >= D.wait && !this.lit) { this.lit = true; sw.forEach(s => { s.heat = 1; }); Sfx.play('oathLit', 3); } return true; },
      mark: (g, q) => { if (q.t >= D.wait) for (const L of ways()) Shape.draw(g, L, clamp((q.t - D.wait) / D.tell, 0, 1)); },
      land: () => {
        const Ls = ways();
        for (const t of hostilesOf('foe')) if (!t.dead && Ls.some(L => Shape.hits(L, t))) t.takeHit(D.dmg * b.dmgMult, { x: to.x, y: to.y, r: 1, isBoss: true, onPerfectDodged: o => b.onPerfectDodged(o) }, { ang: angTo(t, to) });
        for (const L of Ls) FX.slash({ x: L.x, y: L.y, ang: L.ang, z: 70, thrust: true, w: 20, len: L.len, sweep: 0.07, life: 0.28, cols: DUSK_STAB });
        FX.bitBurst(to.x, to.y, 10, 14, { speed: 220, up: 260, cols: DUSK_BITS }); Sfx.play('vaelDash'); Sfx.play('oathLit', 3);
        sw.forEach(s => { s.gone = true; }); b.flare = 1;
      },
      gone: () => sw.forEach(s => { s.gone = true; }),
    }));
  },
  // The Sentence: swords burst up one after another along the line beyond the blow
  sentence(b, c, a) {
    const K = VAEL_RED.sent;
    for (let i = 1; i <= K.n; i++) {
      const x = c.x + Math.cos(a) * K.gap * i, y = c.y + Math.sin(a) * K.gap * i;
      if (Math.hypot(x - PIT.cx, y - PIT.cy) > PIT.R - 30) break;
      G.projectiles.push(new Stray(b, x, y, {
        sentence: true, r: K.r, wait: K.first + K.every * (i - 1), stay: 0.2, team: 'foe',
        mark: (g, q) => Shape.draw(g, Shape.circle(q.x, q.y, q.r), clamp(q.t / q.wait, 0, 1)),
        land: q => {
          for (const t of hostilesOf('foe')) if (!t.dead && Shape.hits(Shape.circle(q.x, q.y, q.r), t)) t.takeHit(K.dmg * b.dmgMult, { x: q.x, y: q.y, r: 1, isBoss: true, onPerfectDodged: o => b.onPerfectDodged(o) }, { ang: a });
          G.room.things.push(new OathSword(q.x, q.y, { life: 0.8 }));
          FX.bitBurst(q.x, q.y, 10, 10, { speed: 200, up: 300, cols: DUSK_BITS }); FX.dust(q.x, q.y, 6, null, { speed: 160, size: 8 });
          Sfx.play('swordsRise');
        },
      }));
    }
  },

  // While he steps aside: was something thrown at him?
  slipping(b) {
    const P = G.player;
    if (b.red && P && !P.dead && P.state === 'attack' && dist(b, P) < VAEL_RED.riposte.near) b.saw = true;
  },
  // He is out of the way of it: the next thing he does is the answer
  slipped(b) {
    if (!b.red || !b.saw) return;
    b.saw = false;
    // (a copy: his plan can be one of the move lists themselves)
    b.plan = [...b.plan.slice(0, b.si + 1), 'riposte', ...b.plan.slice(b.si + 1)];
    G.run.ripostes = (G.run.ripostes || 0) + 1;
    const J = b.rig.J, h = J ? J.aR[2] : { x: b.x, y: b.y, u: 90 };
    FX.star(h.x, h.y, h.u + 10, 1.1, b.ang);
    Sfx.play('vaelGlint'); Sfx.play('vaelParry');
  },

  // Between sets: he has read the finisher, so he answers with the skill the hunter leans on most
  seam(b) {
    if (!b.red || b.runes < 3 || !b.learnt || b.borrowFor === b.learnt || b.parts.visor.broken) return false;
    b.borrowFor = b.learnt;
    const n = G.run.skillN || {}, top = Object.keys(n).sort((p, q) => n[q] - n[p])[0], plan = VAEL_RED.borrow[top] || ['bHeavy'];
    G.run.borrowed = (G.run.borrowed || 0) + 1;
    // (his runes burn, and a ring goes out from him in the hunter's own dark before he answers in gold)
    FX.ring(b.x, b.y, 20, 260, '#8a6cff', 0.5, 9); FX.ring(b.x, b.y, 30, 200, '#ffd68a', 0.4, 7);
    FX.bitBurst(b.x, b.y, 120, 18, { speed: 260, up: 220, cols: ['#c8b4ff', '#8a6cff', '#ffd68a'] });
    Sfx.play('rune', 3); Sfx.play('oathLit', 3);
    b.flare = 1;
    b.aim = angTo(b, b.target());
    b.startPlan(plan);
    return true;
  },

  // His vow fell: some of the swords that came down stay standing
  keep(b, row) {
    if (!b.red) return;
    const K = VAEL_RED.kept;
    for (const s of row.shapes) {
      if (b.kept.length >= K.most) return;
      const d = rand(0.25, 0.75) * s.len, sw = new OathSword(s.x + Math.cos(s.ang) * d, s.y + Math.sin(s.ang) * d, { keep: true, up: 1, kept: true });
      G.room.things.push(sw);
      b.kept.push(sw);
    }
  },
  // every frame: from his last act, the kept swords are called home one at a time
  step(b, dt) {
    if (!b.red || !b.kept.length) return;
    b.kept = b.kept.filter(s => !s.gone);
    if (b.act < 3 || b.staged || b.down || b.clash || b.hidden || b.check || G.player.dead) return;
    if (G.projectiles.some(q => q.keptHome && !q.dead)) return;
    b.keptT = (b.keptT === undefined ? 2.5 : b.keptT) - dt;
    if (b.keptT > 0 || !b.kept.length) return;
    b.keptT = rand(...VAEL_RED.kept.every);
    // the one whose way home crosses nearest the hunter
    const P = G.player, off = s => { const a = angTo(s, b), dx = P.x - s.x, dy = P.y - s.y, along = clamp(dx * Math.cos(a) + dy * Math.sin(a), 0, dist(s, b)); return Math.hypot(dx - Math.cos(a) * along, dy - Math.sin(a) * along); };
    const sw = b.kept.sort((p, q) => off(p) - off(q))[0];
    G.projectiles.push(VaelRed.home(b, sw));
  },
  home(b, sw) {
    const K = VAEL_RED.kept, way = q => { const a = angTo(q, q.to), d = Math.max(60, dist(q, q.to) + 40); return Shape.lane(q.x, q.y, a, d, K.w); };
    sw.heat = 1; Sfx.play('oathLit', 2);
    return new Stray(b, sw.x, sw.y, {
      keptHome: true, wait: K.tell, stay: 0.1, team: 'foe', to: { x: b.x, y: b.y },
      alive() { if (this.t < this.wait - K.lock) this.to = { x: b.x, y: b.y }; return !sw.gone; },
      mark: (g, q) => Shape.draw(g, way(q), clamp(q.t / q.wait, 0, 1)),
      land: q => {
        const L = way(q);
        for (const t of hostilesOf('foe')) if (!t.dead && Shape.hits(L, t)) t.takeHit(K.dmg * b.dmgMult, { x: q.x, y: q.y, r: 1, isBoss: true, onPerfectDodged: o => b.onPerfectDodged(o) }, { ang: L.ang });
        FX.slash({ x: q.x, y: q.y, ang: L.ang, z: 70, thrust: true, w: 20, len: L.len, sweep: 0.07, life: 0.28, cols: DUSK_STAB });
        FX.bitBurst(q.x, q.y, 10, 10, { speed: 200, up: 260, cols: DUSK_BITS });
        Sfx.play('vaelDash'); Sfx.play('oathLit', 2);
        sw.gone = true; b.flare = 1;
      },
      gone: () => { sw.heat = 0; },
    });
  },
};

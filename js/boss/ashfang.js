'use strict';
// Ashfang, the Kennel Alpha (E-rank boss). Design: docs/plan/03-bosses.md section 6.1.
//
// The question the fight asks: "where is he about to be?" He always commits in a straight line or a
// single leap, and the wind-up shows where it ends. Three acts in a fixed order; each act is a fixed
// list of sets; who and where a move targets reacts to the hunter.

const ASH = {
  // A 3–4 minute first clear for a hunter who has just come up the road (about level 2).
  // (v0.20.x: might 1.2 → 1.4, bigger blows, shorter gaps, combos, two new moves; health unchanged)
  hp: 10600, might: 1.2, r: 58, size: 3.2, speed: 180,
  // how much bigger his blows (and so their marks) are than they were drawn at first (bigger() in framework.js).
  // Lanes that run to the wall keep their length, so they never paint the wall.
  reach: 1.18,
  // combos: a move with another one still to come in its set keeps only this much of its recovery
  link: 0.45,
  // how much of a hit's stagger reaches his bar
  grit: 0.85,
  // Move briefs. kind sets the minimum warning: melee 0.45–0.7 s, area 1.2 s+, signature 2 s+.
  moves: {
    snap: { kind: 'melee', tell: 0.5, chain: 0.8, third: 1.35, dmg: 18, warn: 'head drops low, shoulders roll; before the third bite (Act II on) he rears his head up and hangs there', impact: 'two cone bites, or three; each after the first re-aims a little', after: 'planted for half a second, or longer after the third' },
    pounce: { kind: 'area', tell: 1.25, next: 0.8, air: 0.5, dmg: 25, r: 135, spray: [5, 215], warn: 'deep crouch, tail goes stiff', impact: 'a circle on your spot', after: 'heavy landing: an opening of 0.7 s. From Act II, embers thrown off his mane come down round him' },
    charge: { kind: 'area', tell: 1.25, next: 0.75, speed: 1150, dmg: 23, warn: 'scrapes a paw twice', impact: 'a lane to the wall', after: 'wall: dazed 1.4 s; a cage door: buried 2.8 s' },
    lunge: { kind: 'melee', tell: 0.65, dur: 0.3, speed: 1400, dmg: 32, counter: true, warn: 'blue flash on the body, low growl', impact: 'a short, fast lane', after: 'countered: knocked down 2.5 s' },
    // New in v0.20.x. Scorn Kick: he turns his back on you and kicks out with both hind legs, like a hound
    // throwing dirt, and the burning straw goes with it. It answers standing behind him (where his hind leg is).
    // aim: when the kick's direction locks, before it lands. rest: the opening after it. lame: with the hind leg broken,
    // only one leg kicks, and he stumbles for longer
    kick: { kind: 'melee', tell: 0.65, aim: 0.3, dmg: 22, span: 1.4, r: 230, lame: { span: 1, r: 175, rest: 0.4 }, rest: 0.75, warn: 'swings his back round to you, chest to the floor, looks back over his shoulder with his tail up', impact: 'both hind legs lash out: a cone behind him', after: 'stays turned away, his hind leg open to you, for 0.75 s' },
    // Hackle Blaze: his hackles stand, the mane catches all down his neck, then it bursts round him. It answers
    // hugging him. In Act I the mane only smoulders: a smaller burst and no fire left behind. With the mane broken
    // there is nothing to burn, so he kicks instead
    blaze: { kind: 'area', tell: 1.4, still: 0.22, dmg: 24, r: [170, 200], fire: 6, rest: 0.9, warn: 'plants his feet and drops his head; his hackles rise and flame climbs his mane; then he goes still', impact: 'a circle of fire all round him', after: 'smoking and spent for 0.9 s' },
    // run: how long he circles (shortest, longest). mark: how long before he stops the lane shows, turning with him
    stalk: { kind: 'area', tell: 1.3, run: [0.9, 1.6], mark: 0.6, lock: 0.42, speed: 660, around: 310, cut: 1500, past: 230, dmg: 24, warn: 'runs rings round you, and a lane from him to you turns with him; then he digs in and it stops', impact: 'he tears straight through you and out the other side', after: 'wheels round at once' },
    wheel: { kind: 'melee', tell: 0.65, next: 0.85, dmg: 18, span: 2.1, r: 235, warn: 'up on his hind legs, turning back to you', impact: 'one great rake of his claws, back where he came from', after: 'an opening of 0.9 s' },
    // cling: how long he hangs there. air: the leap. skid: how far he slides on past where he lands
    rebound: { kind: 'area', tell: 1.6, cling: 1, air: 0.6, lock: 0.55, run: 780, high: 58, dmg: 25, r: 125, skid: 270, slide: 0.42, warn: 'runs up a cage door and hangs off its bars, looking back over his shoulder', impact: 'a leap to your spot, and a long skid on past it', after: 'slides to a stop: an opening of 0.8 s' },
    // rings: when each lot of embers leaves him, how far out they fall, and how many
    shake: { kind: 'area', tell: 1.25, start: 0.45, rings: [[0.5, 180, 6], [1.15, 335, 9], [1.8, 180, 6]], dmg: 14, r: 64, warn: 'plants his feet and shakes his mane like a wet dog', impact: 'rings of embers come down round him, and burn', after: 'dizzy for 0.9 s' },
    // New in v0.34.0 (docs/plan/10): four moves about what he is: the chain he broke, the bars, his pack, his jaws.
    // Choke Chain: the length of kennel chain still on his collar, taken in his jaws and whipped round low. It hits a
    // band at the chain's length (r0 to r); in under him is safe. lame: with the hind leg broken he can't brace, and
    // it reaches less far
    chain: { kind: 'area', tell: 1, aim: 0.3, sweep: 0.36, thick: 30, dmg: 26, span: 4.4, r0: 150, r: 390, lame: 300, rest: 0.95, warn: 'takes the chain on his collar in his jaws and hauls his head round to one side', impact: 'whips it round low: a wide band at the chain\'s length, and nothing close in under him', after: 'the chain drags: an opening of 0.95 s' },
    // Run the Bars: he runs the wall dragging his claws along the cage doors, and the outer ring of the pit burns.
    // w: how deep the ring is. lap: how long a lap takes. burn: how long it burns. A door that has come down on him
    // throws no sparks, so the floor in front of it stays clear
    bars: { kind: 'area', tell: 1.25, run: 820, lap: 2.6, w: 160, dmg: 20, burn: 6, gap: 0.24, rest: 1, warn: 'bolts for the wall, and the whole outer ring of the pit is marked', impact: 'runs a lap with his claws along the bars; sparks pour off them and the ring burns for 6 s', after: 'skids to a stop: an opening of 1 s' },
    // Pack Law: one bark, and every Fangling out goes at once down a lane of its own; then he comes last (the blue
    // lunge). most: how many wolves answer. lock: how long before they go their lanes stop turning
    pack: { kind: 'signature', tell: 1.35, lock: 0.5, dash: 0.24, len: 520, w: 70, dmg: 12, most: 5, warn: 'one short bark; every Fangling stops dead and a lane runs from each of them to you', impact: 'they all go at once, and he comes last, flashing blue', after: 'his lunge, which can be countered' },
    // Jaw Lock: a pounce that pins. He lands on them and holds; any attack pressed n times breaks it, and so does a
    // shadow hitting him. tick: how often it hurts, and how much of their health. Fang broken: he can't hold on
    jaw: { kind: 'area', tell: 1.15, lock: 0.35, air: 0.45, r: 118, dmg: 16, hold: 2.6, n: 4, tick: [0.5, 0.03], rest: 1.2, freed: 1.6, warn: 'belly to the floor, jaws wide, eyes fixed on you', impact: 'lands on your spot and holds you down; press any attack to break out', after: 'thrown off: an opening of 1.6 s' },
    call: { kind: 'signature', tell: 2.1, warn: 'howls at a cage; its door rattles', impact: 'fanglings pour out of that door', after: 'the cage stands open until collapsed' },
    feed: { kind: 'check', tell: 1.6, dur: 6, warn: 'drags the carcass to the centre', impact: 'eats; his health climbs', after: 'broken: flung down for 3 s, the carcass gone' },
  },
  // Acts: health gate, sets in order, and gap: the damage window between sets. snap3 = three bites,
  // pounce3 = three pounces, stalk2 = twice, charge2 = two charges, call2 = two doors, charge5 = the finale.
  // (Outside the Red Kennel not all of these come at once: MOVE_DEAL in framework.js holds some back to later acts, and his
  // four from v0.34.0 until he has been beaten once.)
  acts: [
    // (v0.20.x: gaps were [0.7, 1], [0.5, 0.8] and [0.4, 0.7]; kick and blaze added, and most sets after the first
    // pass are a move longer)
    { name: 'The Alpha', gate: 0.6, slow: 8, gap: [0.5, 0.75], sets: [['snap'], ['pounce'], ['call'], ['kick'], ['chain'], ['stalk'], ['charge'], ['snap', 'lunge'], ['blaze'], ['jaw'], ['bars'], ['rebound', 'snap'], ['pounce', 'snap', 'kick'], ['stalk', 'lunge'], ['charge', 'snap'], ['blaze', 'pounce'], ['rebound', 'kick', 'pounce'], ['snap', 'kick'], ['snap', 'stalk']] },
    { name: 'The Kennel Opens', gate: 0.25, slow: 7, gap: [0.35, 0.6], sets: [['pounce3'], ['shake'], ['pack'], ['chain', 'kick'], ['call2'], ['blaze', 'shake'], ['snap3', 'kick'], ['stalk2'], ['jaw', 'snap3'], ['bars', 'pounce'], ['charge2'], ['rebound', 'lunge'], ['kick', 'blaze', 'pounce'], ['snap3', 'lunge'], ['shake', 'stalk'], ['charge', 'rebound'], ['lunge', 'charge', 'snap'], ['pounce3', 'kick'], ['blaze', 'snap3']] },
    { name: 'Last of the Pack', gate: 0, slow: 5, gap: [0.3, 0.5], sets: [['snap3', 'lunge'], ['rebound', 'stalk'], ['charge5'], ['bars', 'stalk'], ['pack'], ['chain', 'lunge'], ['jaw', 'kick'], ['shake', 'snap3'], ['blaze', 'shake'], ['pounce3', 'lunge'], ['stalk2', 'snap3'], ['kick', 'lunge', 'rebound'], ['lunge', 'rebound', 'pounce'], ['charge2', 'stalk'], ['snap3', 'kick', 'blaze'], ['shake', 'lunge', 'pounce']] },
  ],
};

// The chain on his collar. gap: a link's length along the chain, in art pixels. half, ro, ri: a flat link's shape (half
// its straight part, its outer and inner radius). edge: how thick a link seen edge-on is. lag: how much later the far
// end comes round than his throw ends, in seconds.
const CHAIN = {
  gap: 9, half: 4, ro: 3.6, ri: 1.5, edge: 1.7, lag: 0.14,
  // its physics. fall: gravity. air, rub: what the air and the floor take from its speed. hand: how much of it (from his
  // jaws) he has hold of. stiff: how many times a step the links are pulled true. keep: the speed it keeps when he checks it
  fall: 1900, air: 0.5, rub: 1500, hand: 0.7, stiff: 16, keep: 520,
  cols: { line: packRGB(20, 10, 8), hi: packRGB(196, 190, 184), mid: packRGB(128, 116, 110), low: packRGB(70, 56, 54), rust: [packRGB(222, 142, 74), packRGB(168, 86, 40), packRGB(98, 44, 22)] },
};

// the colours of his slashes (dark to light) and of the sparks he throws
const EMBER = ['#2a0406', '#b8260c', '#ff8a2c', '#fff2b8'], EMBER_BITS = ['#fff2b8', '#ff8a2c', '#8c1a08'];

// An ember shaken out of his mane, on its way down. It leaves the floor burning.
// follow: one flung at wherever the hunter is standing while he runs (from Act II); it goes out if he is stopped
class Cinder {
  constructor(o, x, y, flight, follow = false) {
    const J = o.rig.J, n = J ? V.lerp(J.neckBase, J.sho, Math.random()) : { x: o.x, y: o.y, u: 100 };
    Object.assign(this, { owner: o, team: o.team, x: n.x, y: n.y, z: n.u, sx: n.x, sy: n.y, sz: n.u, tx: x, ty: y, t: 0, dur: flight, r: ASH.moves.shake.r * ASH.reach, follow, dead: false, light: [255, 120, 40] });
  }
  update(dt) {
    const o = this.owner;
    if (this.follow && (o.down || o.staged || o.dead || o.check || o.hp <= 0 || o.state === 'jar')) { this.dead = true; return; }
    this.t += dt;
    const k = Math.min(1, this.t / this.dur);
    this.x = lerp(this.sx, this.tx, k); this.y = lerp(this.sy, this.ty, k); this.z = lerp(this.sz, 0, k) + Math.sin(Math.PI * k) * 190;
    if (Math.random() < dt * 40) FX.bit(this.x, this.y, { z: this.z, vx: rand(-30, 30), vy: rand(-30, 30), vz: rand(-20, 60), cols: EMBER_BITS });
    if (k < 1) return;
    this.dead = true;
    hitCircle(this.owner, this.tx, this.ty, this.r, ASH.moves.shake.dmg * this.owner.dmgMult, { ang: angTo(this.owner, this), down: false });
    FX.ring(this.x, this.y, 8, this.r * 1.15, '#ff7a2a', 0.35, 7);
    FX.bitBurst(this.x, this.y, 6, 14, { speed: 260, up: 320, life: 0.6, cols: EMBER_BITS });
    Sfx.play('ashSlag');
    G.hazards.push({ x: this.x, y: this.y, r: 38, life: 2.4, tick: 0.5 });
  }
  drawMark(ctx) { Shape.draw(ctx, Shape.circle(this.tx, this.ty, this.r), this.t / this.dur); }
  draw(ctx) { Slag.prototype.draw.call(this, ctx); }
}

// How often a boss goes for a shadow
const AT_SHADOWS = 0.1;

// A blow's shape, grown by his reach
const ashBig = s => bigger(s, ASH.reach)[0];

// His Arise (see ariseStep): after the turn, seconds on his clock past 2.85. down: on his belly after a fight. up: getting
// up. walk: to heel. howl: when he howls (and the word lands). speed: walking to heel.
const ASH_RISE = { down: 0.5, up: 0.45, walk: 1.0, speed: 150, get howl() { return SURGE.top + this.down + this.up + this.walk + 0.15; } };
// To heel: at the hunter's side, a step towards where it lay and a little further from the viewer than him, so
// the hunter stands clear in front of it.
function heelSpot(p, H) {
  const d = Math.max(1, dist(p, H)), u = { x: (H.x - p.x) / d, y: (H.y - p.y) / d };
  const q = { x: p.x + u.x * 92, y: p.y - 84 + u.y * 30, r: 40 };
  keepInRoom(q); return q;
}
// The eyes of the hunter's own wolves, out in the dark round them: they circle while the fight goes on, scatter if
// it breaks free, and come in close and look up (howling with it) when it is his.
function drawPackEyes(g, c, H) {
  const n = Math.min(8, (G.save.shadows || []).filter(x => x.deployed && SHADOW_DEFS[x.type] && !SHADOW_DEFS[x.type].boss).reduce((k, x) => k + bodiesOf(x), 0));
  if (!n || c.t < 0.8) return;
  const p = G.player, mx = (H.x + p.x) / 2, my = (H.y + p.y) / 2, f = c.f === undefined ? -9 : c.f, lost = c.kind === 'lost' && f > 0.4, won = c.k > ASH_RISE.howl;
  const L = PixLayer.begin(g), E = PK('#c8b8ff'), D = PK('#5a3cc0');
  for (let i = 0; i < n; i++) {
    const seed = i * 2.39, on = clamp((c.t - 0.8 - i * 0.18) / 0.4, 0, 1) * (lost ? clamp(1 - (f - 0.4 - i * 0.08) / 0.3, 0, 1) : 1);
    if (on <= 0) continue;
    const r = (won ? 300 : 380) + 40 * Math.sin(seed * 3), a = seed + c.t * (c.kind === 'fight' ? 0.22 : 0.08) * (i % 2 ? 1 : -1);
    const x = mx + Math.cos(a) * r * 1.3, y = my + Math.sin(a) * r * 0.55, X = Math.round(scrX(x, y) * ART_S), Y = Math.round(scrY(x, y, won ? 26 : 16) * ART_S);
    // blinking now and then, never all together
    if (hash2(i, Math.floor(c.t * 3), 5) < 0.12 || on < 0.5 && Math.floor(c.t * 20) % 2) continue;
    const col = on > 0.7 ? E : D;
    L.dot(X - 2, Y, col); L.dot(X + 2, Y, col); if (won) { L.dot(X - 2, Y - 1, D); L.dot(X + 2, Y - 1, D); }
  }
  L.end();
  // they answer his howl, one after another
  if (won) for (let i = 0; i < Math.min(3, n); i++) if (c.k > ASH_RISE.howl + 0.35 + i * 0.3 && !c.did['pack' + i]) { c.did['pack' + i] = true; Sfx.play('howl', i); }
}

class Ashfang {
  constructor(x, y) {
    this.isBoss = true; this.team = 'foe'; this.type = 'ashfang'; this.name = 'ASHFANG';
    this.x = x; this.y = y; this.z = 0; this.vz = 0; this.r = ASH.r;
    this.maxHp = this.hp = ASH.hp;
    this.ang = Math.PI / 2; this.lookAng = null;
    this.state = 'intro'; this.t = 0; this.did = {};
    this.act = 1; this.setIdx = 0; this.queue = []; this.loops = 0; this.enrage = 0; this.gapT = 1;
    this.stagger = 0; this.flash = 0; this.stutter = 0; this.downT = 0; this.hurtT = 0;
    this.parts = bossParts({ fang: 300, mane: 340, leg: 300 });
    this.check = null;       // the Feeding's bar
    this.tgt = null; this.dead = false; this.log = [];
    this.rig = new Quad(ASH.size, x, y, this.ang);
    this.rig.onStep = (ft, sp) => { if (sp > 300) FX.dust(ft.x, ft.y, 2, null, { speed: 70, size: 10, life: 0.4 }); };
    this.lx = x; this.ly = y;
    this.hitS = 0; this.landAt = -9; this.snarl = 2;
    this.acts = ASH.acts;
    if (isRed()) AshRed.init(this);   // (the Red Kennel: boss/ashfang-red.js)
  }

  get fang() { return !this.parts.fang.broken; }
  light() {
    // (the mane flares as it catches before a Hackle Blaze)
    const hot = this.state === 'blaze' ? clamp(this.t / ASH.moves.blaze.tell, 0, 1) * 0.5 : 0;
    return { col: this.red ? AshRed.light().col : [255, 130, 50], a: ((this.parts.mane.broken ? 0.3 : 0.6) + hot) * (0.9 + Math.sin(G.time * 11) * 0.1), r: 250 + hot * 200 };
  }
  get down() { return ['down', 'dying', 'corpse'].includes(this.state); }
  get head() { const J = this.rig.J; return J ? { x: J.head.x, y: J.head.y } : { x: this.x, y: this.y }; }
  get dmgMult() { return ASH.might * AshRed.might(this) * (1 + this.enrage * 0.1); }
  go(s) { this.state = s; this.t = 0; this.did = {}; }
  once(k) { if (this.did[k]) return false; this.did[k] = true; return true; }
  // a shade from Shade Step keeps the attack it drew, even after it has burned away
  target() { return this.tgt && (!this.tgt.dead || this.tgt.decoy) ? this.tgt : G.player; }
  lookAgain() { if (this.tgt && this.tgt.decoy && this.tgt.dead) this.tgt = null; }

  // ------------------------------------------------------------ choreography

  // Who a boss goes for: nearly always the hunter. One time in ten it is a shadow, usually the one that
  // leads. A shade fools him every time. (Whoever he goes for, a blow hits everyone it touches.)
  choose() {
    const live = G.allies.filter(a => !a.dead && !a.temp);   // (he pays no mind to the dead Gravecall raises)
    let t = G.player;
    if (G.decoys.length) t = G.decoys[G.decoys.length - 1];
    else if (this.tauntBy && !this.tauntBy.dead && this.tauntT > G.simTime) t = this.tauntBy;
    else if (G.player.dead && live.length) t = pick(live);
    else if (G.player.unseenT > 0) t = G.player.lure();
    else if (live.length) {
      const lead = leadOf(G.save.shadows), van = lead && live.find(a => a.sh === lead);
      if (Math.random() < AT_SHADOWS) t = van && Math.random() < 0.7 ? van : pick(live);
    }
    this.tgt = t;
  }

  // Embers thrown off his mane, to come down in a ring: one is meant for whoever he's after.
  spray(n, r) {
    r *= ASH.reach;   // (the ring grows with its embers, so right beside him stays as safe as it was)
    const a0 = angTo(this, this.target());
    for (let j = 0; j < n; j++) {
      const a = a0 + j / n * TAU, x = this.x + Math.cos(a) * r, y = this.y + Math.sin(a) * r;
      if (Math.hypot(x - PIT.cx, y - PIT.cy) < PIT.R - 20) G.projectiles.push(new Cinder(this, x, y, ASH.moves.shake.tell));
    }
    Sfx.play('ashShake');
  }

  nextSet() {
    // a slow kill: they all come round again, and he hits harder as it goes on. He only calls the pack once.
    this.queue = nextSetOf(this, this.acts[this.act - 1], 3, s => s[0].startsWith('call'));
  }

  startMove(m) {
    this.choose();
    this.log.push({ m, t: G.run.time });
    if (this.log.length > 10) this.log.shift();
    const M = ASH.moves;
    if (m === 'shake' && this.parts.mane.broken) m = 'pounce';      // nothing left to shake out
    if (m === 'blaze' && this.parts.mane.broken) m = 'kick';        // nothing left to burn
    if (m === 'fling' && AshRed.startFling(this)) return;           // (Red: what is left of the carcass)
    if (m === 'fling') m = 'charge';
    if (this.red && AshRed.start(this, m)) return;                    // (Red: his own moves, and how the rest come out)
    if (m === 'pack' && !this.packWolves().length) m = 'lunge';       // nobody to bark at
    if (m === 'chain') {
      this.chainAng = angTo(this, this.target()); this.chainSide = (G.lab && G.lab.side) || (Math.random() < 0.5 ? -1 : 1); this.chainMake(); this.hitSet = new Set(); this.chainRel = 0;
      this.go('chain'); Sfx.play('ashChainOut'); Sfx.play('ashGrowl', ASH.size);
    } else if (m === 'bars') {
      this.barsA = Math.atan2(this.y - PIT.cy, this.x - PIT.cx); this.barsWay = Math.random() < 0.5 ? -1 : 1; this.barsGone = 0; this.barsLit = 0;
      this.perch = pitPoint(this.barsA, this.r + 8); this.hitSet = new Set();
      this.go('barsTo'); Sfx.play('ashRun');
    } else if (m === 'pack') {
      this.packL = this.packWolves().map(w => ({ w, x: w.x, y: w.y, ang: angTo(w, this.target()) }));
      this.go('pack'); Sfx.play('snarl'); Sfx.play('roar');
    } else if (m === 'jaw') {
      this.to = null; this.go('jaw'); Sfx.play('ashGrowl', ASH.size * 0.7);
    } else if (m === 'kick') {
      // he puts his back to them, turning over whichever shoulder is nearer
      this.kickAng = angTo(this, this.target());
      this.go('kick'); Sfx.play('ashGrind', ASH.size * 0.8);
    } else if (m === 'blaze') {
      this.blazeAt = { x: this.x, y: this.y };
      this.go('blaze'); Sfx.play('bellowsIn');
    } else if (m.startsWith('stalk')) {
      this.stalks = m === 'stalk2' && !this.parts.leg.broken ? 2 : 1;
      this.startStalk();
    } else if (m === 'rebound') {
      // the nearest door with bars still on it, as long as it isn't right beside him
      const q = this.target(), all = G.room.cages.map(c => ({ c, ...pitPoint(c.ang, this.r + 2) })), open = all.filter(o => ['shut', 'open', 'bent'].includes(o.c.state));
      this.perch = (open.length ? open : all).sort((a, b) => dist(this, a) + (dist(q, a) < 320 ? 900 : 0) - dist(this, b) - (dist(q, b) < 320 ? 900 : 0))[0];
      this.to = null;
      this.go('wallRun'); Sfx.play('ashRun');
    } else if (m === 'shake') { this.go('shake'); Sfx.play('ashGrowl', ASH.size); }
    else if (m.startsWith('snap')) {
      // when each bite lands (and, once it is aimed, its angle)
      const S = M.snap, two = S.tell + S.chain;
      this.bites = (m === 'snap3' ? [S.tell, two, two + S.third] : [S.tell, two]).map(at => ({ at }));
      if (this.red) AshRed.bites(this, m);
      this.go('snap'); Sfx.play('snarl');
    }
    else if (m.startsWith('pounce')) {
      this.pounces = m === 'pounce3' ? (this.parts.leg.broken ? 2 : 3) : 1;
      this.pwind = M.pounce.tell; this.go('pounce'); Sfx.play('ashGrowl', ASH.size * 0.7);
    } else if (m.startsWith('charge')) {
      this.charges = +m.slice(6) || 1; this.chargeMissed = 0; this.cwind = M.charge.tell;
      this.go('charge');
    } else if (m === 'lunge') { this.go('lunge'); Sfx.play('ashGrowl', ASH.size); Sfx.play('counterTell'); }
    else if (m.startsWith('call')) {
      const open = G.room.cages.filter(c => c.usable);
      if (!open.length) { this.go('idle'); return; }
      const n = m === 'call2' ? 2 : 1;
      this.calling = [];
      while (this.calling.length < n && open.length) this.calling.push(open.splice(Math.floor(Math.random() * open.length), 1)[0]);
      this.go('call');
    }
  }

  // the Fanglings that would answer a bark
  packWolves() { return G.enemies.filter(e => !e.dead && !e.hidden && e.type === 'fangling' && e.state !== 'spawn').slice(0, ASH.moves.pack.most); }

  // (the boss lab's and the test pages' name for it)
  begin(m) { this.startMove(m); }

  // How long he recovers after a move: less when the set has another move to come (a combo). Every blow of
  // the move has landed by then, and the next move has its whole warning.
  rec(v) { return this.queue.length ? v * ASH.link : v; }

  startStalk() {
    const S = ASH.moves.stalk;
    this.stalkT = rand(...S.run); this.way = Math.random() < 0.5 ? -1 : 1; this.turnAt = 0; this.cutAng = this.cutTo = undefined;
    this.go('stalk'); Sfx.play('ashRun');
  }
  // how far he will go when he tears through: past whoever it is, or to the wall
  cutLen(a) { return Math.min(dist(this, this.target()) + ASH.moves.stalk.past, pitRay(this.x, this.y, a, this.r + 6)); }

  // At a seam between sets: health gates turn the act; otherwise the next set.
  seam() {
    const A = this.acts[this.act - 1], k = this.hp / this.maxHp;
    if (this.act < 3 && k <= A.gate) {
      if (this.act === 1) { this.go('feedGo'); return; }
      this.go('turn3'); return;
    }
    this.nextSet();
  }

  // ------------------------------------------------------------ update

  update(dt) {
    this.flash -= dt; this.hurtT -= dt;
    if (this.state === 'corpse') { this.animate(dt, null); return; }
    if (this.red) AshRed.step(this, dt);
    if (this.stutter > 0) { this.stutter -= dt; this.animate(dt, null); return; }   // a hit freezes him for a beat
    const fast = this.act >= 2 ? 1.12 : 1;
    this.t += dt * (['down', 'dying', 'intro', 'feed', 'turn2', 'turn3', 'stun'].includes(this.state) ? 1 : fast);
    if (!this.down) this.stagger = Math.max(0, this.stagger - 2.5 * dt);
    const p = this.target(), M = ASH.moves;
    let face = null;
    this.rig.paw = null;
    if (this.links) { if (['chain', 'recover'].includes(this.state)) this.chainStep(dt); else if (!(this.red && AshRed.holdsChain(this))) this.links = null; }
    if (this.held && this.state !== 'jawHold') { if (G.player.wrap === this.held) this.held.q.dead = true; this.held = null; }   // (knocked out of a Jaw Lock: he lets go)

    // Ember Wake: in Act II on, while the mane stands, embers stream from his back
    if (this.act >= 2 && !this.parts.mane.broken && !this.down && Math.random() < dt * 24) {
      const J = this.rig.J;
      if (J) FX.flame(lerp(J.hip.x, J.sho.x, Math.random()), lerp(J.hip.y, J.sho.y, Math.random()), { z: J.sho.u + 10, h: 34, w: 9, life: 0.5, ember: true, rise: 60 });
    }
    // and while he runs his rings round them or hangs off a door, embers flung from it come down where they
    // stand (each marked 1.2 s), so standing still out of his way isn't enough
    strayStep(this, dt, this.act >= 2 && !this.parts.mane.broken && ['stalk', 'cling'].includes(this.state), [1.05, 1.45], (x, y) => new Cinder(this, x, y, 1.2, true));

    if (this.red && AshRed.owns(this.state)) face = AshRed.update(this, dt, p);   // (Red: his own moves)
    else switch (this.state) {
      case 'intro': this.updateIntro(dt); break;

      case 'idle': {
        // close in, then the next set; the pause between sets is the damage window
        this.lookAgain();
        const q = this.target(), d = dist(this, q);
        face = angTo(this, q);
        if (d > 230) { this.x += Math.cos(face) * ASH.speed * fast * dt; this.y += Math.sin(face) * ASH.speed * fast * dt; }
        this.gapT -= dt;
        if (this.gapT <= 0) {
          if (!this.queue.length) { this.seam(); if (this.state !== 'idle') break; }
          this.startMove(this.queue.shift());
        }
        break;
      }

      case 'snap': {
        // each bite after the first re-aims a little, then locks, so its warning is true
        const B = this.bites, last = B[B.length - 1];
        if (this.t < B[0].at - 0.2 || B[0].ang === undefined) B[0].ang = angTo(this, p);
        B.forEach((b, i) => {
          if (i && this.t >= B[i - 1].at && (b.ang === undefined || this.t < b.at - (i > 1 ? 0.5 : 0.35))) b.ang = B[i - 1].ang + clamp(angDiff(B[i - 1].ang, angTo(this, p)), -0.7, 0.7);
          if (this.t >= b.at && this.once('b' + i)) { if (i) this.ang = b.ang; this.bite(b.ang); }
        });
        // the third is a long time coming, and has its own sound
        const rear = B[2] ? B[1].at + 0.45 : 99;
        if (this.t > rear && this.once('rear')) Sfx.play('rear', ASH.size);
        face = this.t > rear ? B[2].ang : this.t < B[1].at ? B[0].ang : B[1].ang;
        if (this.t > last.at + this.rec(B[2] ? 0.8 : 0.5)) { this.greed(); this.endMove(); }
        break;
      }

      case 'pounce':
        if (this.t < this.pwind * 0.65) { face = angTo(this, p); this.to = { x: p.x, y: p.y }; pitClamp(this.to, 20); }
        else face = angTo(this, this.to);
        if (this.t >= this.pwind) { this.from = { x: this.x, y: this.y }; this.go('leap'); Sfx.play('ashPounce', ASH.size); this.rig.squash(1.12); FX.dust(this.x, this.y, 14, angTo(this, this.to) + Math.PI, { speed: 260, size: 12 }); }
        break;

      case 'leap': {
        const k = clamp(this.t / M.pounce.air, 0, 1);
        this.x = lerp(this.from.x, this.to.x, smooth(k)); this.y = lerp(this.from.y, this.to.y, smooth(k));
        this.z = Math.sin(Math.PI * k) * 200;
        face = angTo(this.from, this.to);
        if (k >= 1) {
          this.z = 0;
          hitShape(this, this.pounceShape(this), M.pounce.dmg * this.dmgMult, { ang: this.ang, down: true, shove: 520 });
          FX.ring(this.x, this.y, 40, 215, '#ff7a3a', 0.5, 16);
          FX.crack(this.x, this.y, 120);
          FX.dust(this.x, this.y, 20, null, { speed: 300, size: 14, life: 0.8, up: 140 });
          Cam.shake(18, 0.4); Sfx.play('slam'); this.rig.squash(0.82);
          this.landAt = this.rig.time;
          FX.bitBurst(this.x, this.y, 6, 34, { speed: 520, up: 420, life: 0.8, cols: EMBER_BITS });
          if (this.red) AshRed.landed(this);
          this.pounces--;
          if (this.pounces > 0) { this.lookAgain(); this.pwind = M.pounce.next; this.go('pounce'); }
          else {
            this.go('recover'); this.recoverT = this.rec(0.7);
            if (this.act > 1 && !this.parts.mane.broken) this.spray(...M.pounce.spray);
          }
        }
        break;
      }

      case 'stalk': {
        // rings round them at a gallop, keeping his distance. Near the wall he doubles back.
        const S = M.stalk, q = this.target(), a = angTo(q, this), d = dist(this, q), v = S.speed * Math.min(1, 0.35 + this.t * 2.6) * (this.parts.leg.broken ? 0.75 : 1);
        this.lookAgain();
        const on = { x: q.x + Math.cos(a + this.way * 0.8) * S.around, y: q.y + Math.sin(a + this.way * 0.8) * S.around };
        if (this.t > this.turnAt && Math.hypot(on.x - PIT.cx, on.y - PIT.cy) > PIT.R - this.r) { this.way *= -1; this.turnAt = this.t + 0.7; }
        const h = a + this.way * (Math.PI / 2 + clamp((d - S.around) / 150, -0.9, 0.9));
        this.runAng = this.runAng === undefined || this.once('runs') ? h : turnToward(this.runAng, h, 9 * dt);
        this.x += Math.cos(this.runAng) * v * dt; this.y += Math.sin(this.runAng) * v * dt;
        face = this.runAng;
        if (Math.random() < dt * 30) FX.dust(this.x, this.y, 1, face + Math.PI, { speed: 150, size: 11 });
        this.cutAng = angTo(this, q);
        if (this.t >= this.stalkT) { this.go('dig'); Sfx.play('ashDig'); FX.dust(this.x, this.y, 14, this.runAng, { speed: 340, size: 12, up: 90 }); }
        break;
      }

      case 'dig': {
        // digs in, side on, and turns to them. The lane follows until it locks.
        const S = M.stalk, left = S.tell - S.mark - this.t;
        if (left > S.lock) this.cutAng = angTo(this, p);
        if (this.cutTo === undefined || left > S.lock) this.cutTo = this.cutLen(this.cutAng);
        face = this.cutAng;
        if (left <= 0) {
          this.hitSet = new Set(); this.went = 0; this.go('cut');
          Sfx.play('ashCut');
          FX.slash({ src: this, ang: this.cutAng, z: 56, thrust: true, w: 34, len: 190, sweep: 0.06, life: 0.15, cols: EMBER });
          FX.dust(this.x, this.y, 14, this.cutAng + Math.PI, { speed: 320, size: 12 });
        }
        break;
      }

      case 'cut': {
        const S = M.stalk, go = Math.min(S.cut * dt, this.cutTo - this.went);
        face = this.cutAng;
        this.went += go; this.x += Math.cos(face) * go; this.y += Math.sin(face) * go;
        if (Math.random() < dt * 70) FX.bit(this.x + rand(-30, 30), this.y + rand(-20, 20), { z: rand(4, 80), vx: -Math.cos(face) * 160, vy: -Math.sin(face) * 160, vz: rand(20, 160), n: 2, grav: 200, cols: EMBER_BITS });
        this.runInto(S.dmg, face, this.cutShape(), { down: true, shove: 520 });
        if (this.went >= this.cutTo - 0.5) { if (this.red && AshRed.recut(this, p)) break; this.cutTo = undefined; this.wheelAng = face + Math.PI; this.go('wheel'); Sfx.play('rear', ASH.size); FX.dust(this.x, this.y, 12, face, { speed: 300, size: 12 }); }
        break;
      }

      case 'wheel': {
        // swings right round on his hind legs, and rakes back the way he came
        const W = M.wheel;
        this.lookAgain();
        if (this.t < W.next - 0.36) this.wheelAng = angTo(this, p);
        face = this.wheelAng;
        if (this.t >= W.next && this.once('rake')) this.rake(this.wheelAng);
        if (this.t >= W.next + 0.12) {
          if (--this.stalks > 0) { this.lookAgain(); this.startStalk(); } else { this.go('recover'); this.recoverT = this.rec(0.8); }
        }
        break;
      }

      case 'wallRun': {
        const q = this.perch, d = dist(this, q);
        face = angTo(this, q);
        const go = Math.min(d, M.rebound.run * Math.min(1, 0.4 + this.t * 3) * dt);
        this.x += Math.cos(face) * go; this.y += Math.sin(face) * go;
        if (d < 16 || this.t > 2) {
          face = this.ang = q.c.ang;
          this.go('cling'); Sfx.play('ashCling'); Cam.shake(7, 0.25);
          q.c.shake = 7;
          FX.dust(this.x, this.y, 10, null, { speed: 200, size: 11, up: 120 });
        }
        break;
      }

      case 'cling': {
        // up on the bars. The mark follows them until he has made up his mind.
        const S = M.rebound;
        this.z = S.high * smooth(clamp(this.t / 0.2, 0, 1));
        this.x = this.perch.x; this.y = this.perch.y;
        this.lookAgain();
        if (!this.to || this.t < S.cling + S.air - S.lock - 0.45) { this.to = { x: p.x, y: p.y, r: this.r }; pitClamp(this.to, 20); this.skidAng = angTo(this, this.to); }
        face = this.perch.c.ang;
        if (this.t > 0.2 && Math.random() < dt * 5) { this.perch.c.shake = 4; Sfx.play('rattle'); }
        if (this.t >= S.cling) {
          this.from = { x: this.x, y: this.y };
          this.perch.c.shake = 9;
          this.ang = this.skidAng;
          this.hitSet = new Set();
          this.go('bound'); Sfx.play('ashBound'); this.rig.squash(1.12);
          FX.bitBurst(this.x, this.y, 110, 14, { speed: 300, up: 100, cols: ['#e8d4b0', '#8a6a54', '#4a3430'] });
        }
        break;
      }

      case 'bound': {
        const S = M.rebound, k = clamp(this.t / S.air, 0, 1);
        this.x = lerp(this.from.x, this.to.x, k); this.y = lerp(this.from.y, this.to.y, k);
        this.z = S.high * (1 - k) + Math.sin(Math.PI * k) * 130;
        face = this.skidAng;
        if (k >= 1) {
          this.z = 0;
          this.strikeAll([this.reboundShape(this)], S.dmg, face, { down: true, shove: 520 });
          this.skidTo = pitRay(this.x, this.y, face, this.r + 6); this.skidTo = Math.min(S.skid, this.skidTo);
          this.from = { x: this.x, y: this.y }; this.emberD = 60;
          this.landAt = this.rig.time;
          FX.ring(this.x, this.y, 30, S.r * ASH.reach * 1.3, '#ff7a3a', 0.4, 12); FX.crack(this.x, this.y, 100);
          FX.dust(this.x, this.y, 18, face, { speed: 360, size: 13, up: 120 });
          Sfx.play('slam'); Cam.shake(15, 0.35); this.rig.squash(0.82);
          this.go('skid'); Sfx.play('ashDig');
        }
        break;
      }

      case 'skid': {
        // slides on, claws out, throwing up the floor
        const S = M.rebound, k = clamp(this.t / S.slide, 0, 1), was = dist(this.from, this), at = this.skidTo * (1 - (1 - k) ** 2);
        face = this.skidAng;
        this.x = this.from.x + Math.cos(face) * at; this.y = this.from.y + Math.sin(face) * at;
        if (Math.random() < dt * 70) FX.dust(this.x + Math.cos(face) * 60, this.y + Math.sin(face) * 60, 2, face + rand(-0.8, 0.8), { speed: 280, size: 11, up: 120 });
        if (k < 0.85) this.runInto(S.dmg, face, this.skidShape(this, this.skidTo - dist(this.from, this)), { shove: 500 });
        if (this.act >= 2 && !this.parts.mane.broken) { this.emberD += at - was; if (this.emberD > 95) { this.emberD = 0; G.hazards.push({ x: this.x, y: this.y, r: 46, life: 5, tick: 0 }); } }
        if (k >= 1) { if (this.red && AshRed.reboundAgain(this)) break; this.go('recover'); this.recoverT = this.rec(0.8); }
        break;
      }

      case 'shake': {
        const S = M.shake, R = (this.red ? ASH_RX.shake : S.rings).slice(0, this.act >= 3 ? 3 : 2);
        if (this.t < 0.3) face = angTo(this, p);
        if (this.t > S.start && this.t < R[R.length - 1][0] + 0.3) {
          if (Math.floor(this.t / 0.16) !== Math.floor((this.t - dt) / 0.16)) Sfx.play('ashShake');
          const J = this.rig.J;
          if (J && Math.random() < dt * 50) { const n = V.lerp(J.hip, J.neckBase, Math.random()); FX.bit(n.x, n.y, { z: n.u + 8, vx: rand(-260, 260), vy: rand(-180, 180), vz: rand(60, 260), grav: 500, cols: EMBER_BITS }); }
        }
        // one in each ring is always meant for them; standing right beside him is safe
        R.forEach(([at, r, n], i) => {
          if (this.t < at || !this.once('r' + i)) return;
          const a0 = angTo(this, p) + (i === 2 ? Math.PI / n : 0);
          for (let j = 0; j < n; j++) {
            // (each ring is further out by as much as its embers grew, so right beside him stays as safe as it was)
            const a = a0 + j / n * TAU, x = this.x + Math.cos(a) * r * ASH.reach, y = this.y + Math.sin(a) * r * ASH.reach;
            if (Math.hypot(x - PIT.cx, y - PIT.cy) < PIT.R - 20) G.projectiles.push(new Cinder(this, x, y, S.tell));
          }
        });
        if (this.t > R[R.length - 1][0] + 0.45) { this.go('recover'); this.recoverT = 0.9; this.dizzy = true; }
        break;
      }

      case 'fling': face = AshRed.fling(this, dt); break;

      case 'charge': {
        // scrapes a paw twice, then commits to the lane
        const k = this.t / this.cwind;
        if (k < 0.55) { face = angTo(this, p); this.chargeAng = face; } else face = this.chargeAng;
        if (this.cwind > 1) {
          const sc = (k % 0.5) / 0.5;
          this.rig.paw = { i: 0, back: Math.sin(sc * Math.PI) * 9, lift: sc < 0.5 ? 2 : 0 };
          if (k > 0.2 && this.once('s1')) { Sfx.play('ashScrape'); FX.dust(this.x + Math.cos(face) * 40, this.y + Math.sin(face) * 40, 5, face + Math.PI, { speed: 120, size: 9 }); }
          if (k > 0.7 && this.once('s2')) { Sfx.play('ashScrape'); FX.dust(this.x + Math.cos(face) * 40, this.y + Math.sin(face) * 40, 5, face + Math.PI, { speed: 120, size: 9 }); }
        }
        if (this.t >= this.cwind) { this.lane = this.chargeShape(null, this.chargeAng); this.hitSet = new Set(); this.emberD = 0; this.hitAny = false; this.go('rush'); Sfx.play('ashCharge'); if (this.red) AshRed.onCharge(this); }
        break;
      }

      case 'rush': {
        const sp = M.charge.speed;
        face = this.chargeAng;
        this.x += Math.cos(face) * sp * dt; this.y += Math.sin(face) * sp * dt;
        if (Math.random() < dt * 60) FX.bit(this.x - Math.cos(face) * 50 + rand(-30, 30), this.y - Math.sin(face) * 50 + rand(-20, 20), { z: rand(4, 70), vz: rand(20, 160), vx: -Math.cos(face) * 120, vy: -Math.sin(face) * 120, n: 2, grav: 200, cols: EMBER_BITS });
        if (Math.random() < dt * 40) FX.dust(this.x - Math.cos(face) * 40, this.y - Math.sin(face) * 40, 1, face + Math.PI, { speed: 160, size: 12 });
        if (this.runInto(M.charge.dmg, face, this.lane, { down: true, shove: 520 })) this.hitAny = true;
        if (this.act >= 2 && !this.parts.mane.broken) {
          this.emberD += sp * dt;
          if (this.emberD > 95) { this.emberD = 0; G.hazards.push({ x: this.x, y: this.y, r: 46, life: 6, tick: 0 }); }
        }
        if (pitClamp(this, 4)) this.hitWall();
        break;
      }

      case 'chain': {
        // hauls his head round with the chain in his teeth; the aim locks; then one low whip all the way round
        const C = M.chain, left = C.tell - this.t;
        this.lookAgain();
        if (left > C.aim) this.chainAng = angTo(this, p);
        face = this.chainAng;
        if (left <= 0 && this.once('whip')) this.whip();
        if (left <= 0) this.chainHits();
        if (this.t >= C.tell + C.sweep + 0.45) { if (this.red && AshRed.backSwing(this)) break; this.go('recover'); this.recoverT = this.rec(C.rest); }
        break;
      }

      case 'barsTo': {
        // to the wall, and there until the ring has had its whole warning
        const q = this.perch, d = dist(this, q), B = M.bars;
        face = d > 10 ? angTo(this, q) : this.barsA + this.barsWay * Math.PI / 2;
        const go = Math.min(d, B.run * Math.min(1, 0.4 + this.t * 3) * dt);
        this.x += Math.cos(angTo(this, q)) * go; this.y += Math.sin(angTo(this, q)) * go;
        if (d < 12 && this.t >= B.tell) { this.go('barsRun'); Sfx.play('ashRun'); Sfx.play('ashClaws', ASH.size); Cam.shake(6, 0.2); }
        break;
      }
      case 'barsRun': {
        // one lap of the wall, claws on the bars: the ring catches behind him as he goes
        const B = M.bars, w = TAU / B.lap * dt;
        this.barsA += w * this.barsWay; this.barsGone += w;
        const q = pitPoint(this.barsA, this.r + 8);
        this.x = q.x; this.y = q.y; face = this.barsA + this.barsWay * Math.PI / 2;
        this.runInto(B.dmg, face, null, { shove: 500 });
        while (this.barsLit < this.barsGone - 0.1) {
          const a = this.barsA - this.barsWay * (this.barsGone - this.barsLit), wall = pitPoint(a, 14);
          this.barsLit += 0.16;
          FX.bitBurst(wall.x, wall.y, 70, 5, { ang: a + Math.PI, spread: 0.9, speed: 320, up: 260, life: 0.7, cols: EMBER_BITS });
          // (a door that came down on him earlier is rubble: nothing there to strike sparks from)
          if (G.room.cages.some(c => !['shut', 'rattle', 'open', 'bent'].includes(c.state) && Math.abs(angDiff(c.ang, a)) < B.gap)) continue;
          const f = pitPoint(a, B.w * 0.5);
          G.hazards.push({ x: f.x, y: f.y, r: B.w * 0.5, life: B.burn, tick: 0.5 });
        }
        if (Math.floor(this.t / 0.2) !== Math.floor((this.t - dt) / 0.2)) Sfx.play('ashClaws', ASH.size * 0.6);
        if (this.barsGone >= TAU) { FX.dust(this.x, this.y, 14, face, { speed: 300, size: 12 }); this.go('recover'); this.recoverT = this.rec(B.rest); if (this.red) AshRed.afterBars(this); }
        break;
      }

      case 'pack': {
        // one bark: each wolf holds where it is while its lane shows, then they all go; he comes last
        const K = M.pack, left = K.tell - this.t;
        face = angTo(this, p);
        for (const L of this.packL) {
          const w = L.w;
          if (w.dead) continue;
          if (left > K.lock) L.ang = angTo(L, p);
          const len = Math.min(K.len, pitRay(L.x, L.y, L.ang, w.r + 6)), k = clamp((this.t - K.tell) / K.dash, 0, 1);
          w.x = L.x + Math.cos(L.ang) * len * k; w.y = L.y + Math.sin(L.ang) * len * k; w.ang = L.ang; w.kx = w.ky = 0;
          if (left <= 0 && !L.went) {
            L.went = true;
            const lane = Shape.lane(L.x, L.y, L.ang, len + w.r, K.w);
            for (const t of hostilesOf('foe')) if (!t.dead && Shape.hits(lane, t)) t.takeHit(K.dmg * this.dmgMult, w, { ang: L.ang });
            FX.slash({ x: L.x, y: L.y, ang: L.ang, z: 30, thrust: true, w: 22, len, sweep: K.dash, life: 0.22, cols: EMBER });
            FX.dust(L.x, L.y, 6, L.ang + Math.PI, { speed: 220, size: 9 });
          }
        }
        if (left <= 0 && this.once('go')) { Sfx.play('ashPounce', 1); Sfx.play('howl'); Cam.shake(6, 0.2); }
        if (this.t >= K.tell + K.dash + 0.1) { this.packL = null; this.go('lunge'); Sfx.play('ashGrowl', ASH.size); Sfx.play('counterTell'); }
        break;
      }

      case 'jaw': {
        // belly to the floor, eyes on them; the spot stops following a moment before he goes
        const Jw = M.jaw, left = Jw.tell - this.t;
        this.lookAgain();
        if (left > Jw.lock || !this.to) this.to = { x: p.x, y: p.y };
        face = angTo(this, this.to);
        if (left <= 0) { this.from = { x: this.x, y: this.y }; this.go('jawLeap'); Sfx.play('ashPounce', ASH.size); FX.dust(this.x, this.y, 10, face + Math.PI, { speed: 240, size: 11 }); }
        break;
      }
      case 'jawLeap': {
        const Jw = M.jaw, k = clamp(this.t / Jw.air, 0, 1);
        this.x = lerp(this.from.x, this.to.x, k); this.y = lerp(this.from.y, this.to.y, k); this.z = Math.sin(Math.PI * k) * 80;
        face = angTo(this.from, this.to);
        if (k >= 1) { this.z = 0; this.jawLand(face); }
        break;
      }
      case 'jawHold': {
        // on top of them, worrying at them, until they break out, a shadow knocks him off, or his grip tires
        const Jw = M.jaw, P = G.player;
        face = this.ang;
        if (P.wrap !== this.held || P.dead) {
          const broke = this.t < Jw.hold - 0.15 && !P.dead;
          this.held = null;
          if (broke) { this.addStagger(25); FX.ring(this.x, this.y, 20, 130, '#ffd08a', 0.3, 6); Sfx.play('thud', ASH.size); this.y -= 40; pitClamp(this); }
          this.go('recover'); this.recoverT = broke ? Jw.freed : this.rec(Jw.rest);
          break;
        }
        this.x = this.pin.x; this.y = this.pin.y - 52;
        if (Math.floor(this.t / Jw.tick[0]) !== Math.floor((this.t - dt) / Jw.tick[0])) {
          P.hp = Math.max(1, P.hp - (G.lab && G.lab.god ? 0 : P.maxHp * Jw.tick[1] * AshRed.might(this)));
          FX.bite(P.x, P.y, 40, 40, '#ffb070'); FX.bitBurst(P.x, P.y, 40, 6, { speed: 200, up: 200, cols: EMBER_BITS }); Sfx.play('ashBite'); Cam.shake(4, 0.12);
        }
        break;
      }

      case 'kick': {
        // swings his back round to them, looking over his shoulder; the aim locks, and both hind legs lash out
        const K = M.kick, left = K.tell - this.t;
        this.lookAgain();
        if (left > K.aim) this.kickAng = angTo(this, p);
        face = this.kickAng + Math.PI;
        // (he looks back over the shoulder nearer the viewer, so his face shows)
        if (left > K.aim || !this.kickSide) this.kickSide = Math.sign(Math.cos(face)) || 1;
        if (left <= 0 && this.once('kick')) this.kickOut();
        if (this.t >= K.tell + 0.3) { if (this.red && AshRed.kickAgain(this)) break; this.go('recover'); this.recoverT = this.rec(K.rest + (this.parts.leg.broken ? K.lame.rest : 0)); this.kicked = true; }
        break;
      }

      case 'blaze': {
        // planted: the mane catches from the shoulders up to the skull, he goes still, and it bursts
        const B = M.blaze, J = this.rig.J, build = clamp(this.t / (B.tell - B.still), 0, 1);
        if (this.t < 0.3) face = angTo(this, p);
        this.x = this.blazeAt.x; this.y = this.blazeAt.y;
        if (this.t < B.tell && J && Math.random() < dt * (10 + 40 * build)) {
          const n = V.lerp(J.sho, J.head, Math.random() * 0.8);
          FX.flame(n.x + rand(-12, 12), n.y + rand(-8, 8), { z: n.u + 6, h: 16 + 30 * build, w: 7 + 4 * build, life: 0.4, ember: true, rise: 50 + 60 * build });
        }
        if (this.t > 0.4 && this.t < B.tell - B.still && Math.floor(this.t / 0.22) !== Math.floor((this.t - dt) / 0.22)) Sfx.play('ashShake');
        if (this.t >= B.tell && this.once('burst')) this.burst();
        if (this.red && AshRed.blazeOn(this)) break;
        if (this.t >= B.tell + 0.35) { this.go('recover'); this.recoverT = this.rec(B.rest); this.spent = true; }
        break;
      }

      case 'stun':
        if (this.t > this.stunT) this.endMove();
        break;

      case 'lunge':   // blue flash: counter it, or perfect-dodge it
        if (this.t < M.lunge.tell - 0.2) face = angTo(this, p); else face = this.lungeAng;
        this.lungeAng = face;
        if (this.t >= M.lunge.tell) {
          this.lane = this.lungeShape(); this.hitSet = new Set(); this.go('lunging'); Sfx.play('ashPounce', ASH.size);
          FX.slash({ src: this, ang: this.lungeAng, z: 60, thrust: true, w: 40, len: 250, sweep: M.lunge.dur * 0.7, life: 0.24, cols: EMBER });
          FX.dust(this.x, this.y, 12, this.lungeAng + Math.PI, { speed: 260, size: 12 });
        }
        break;

      case 'lunging':
        face = this.lungeAng;
        this.x += Math.cos(face) * M.lunge.speed * ASH.reach * dt; this.y += Math.sin(face) * M.lunge.speed * ASH.reach * dt;
        for (const t of hostilesOf('foe')) {
          if (t.dead || this.hitSet.has(t)) continue;
          if (dist(this, t) < (this.r + 10) * ASH.reach + t.r && Shape.hits(this.lane, t) && t.takeHit(M.lunge.dmg * this.dmgMult, this, { ang: face, counterable: true, shove: 500 })) this.hitSet.add(t);
        }
        pitClamp(this, 4);
        if (this.t > M.lunge.dur) {
          const h = this.head;
          FX.bite(h.x, h.y, 62, 42, '#ffb070');
          this.landAt = this.rig.time;
          if (this.red && AshRed.lungeAgain(this)) break;
          this.go('recover'); this.recoverT = this.rec(0.8);
        }
        break;

      case 'call': {
        // turn to the cage and howl at it; its door rattles, then the pack pours out
        const c = this.calling[0];
        face = angTo(this, c);
        if (this.t > 0.35 && this.once('howl')) { Sfx.play('ashHowl'); for (const cg of this.calling) cg.rattle(); }
        if (this.t > 0.35 + 2.0 && this.once('open')) {
          for (const cg of this.calling) {
            if (cg.state !== 'rattle') continue;   // broken before it opened
            cg.state = 'open'; cg.t = 0;
            Sfx.play('collapse');
            for (let i = 0; i < 5; i++) {
              const w = spawnWolf('fangling', cg.x, cg.y, 'foe');
              const a = angTo(cg, { x: PIT.cx, y: PIT.cy }), s = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 14;
              w.x += Math.cos(a) * (20 + i * 22) - Math.sin(a) * s; w.y += Math.sin(a) * (20 + i * 22) + Math.cos(a) * s; w.ang = a;
              w.state = 'chase'; w.t = 0; w.wait = 0.6 + i * 0.25; w.called = true;
            }
          }
        }
        if (this.t > 2.9) this.endMove();
        break;
      }

      case 'recover':
        // (spent after a Hackle Blaze: his mane smokes)
        if (this.spent && this.rig.J && Math.random() < dt * 14) { const n = V.lerp(this.rig.J.sho, this.rig.J.head, Math.random()); FX.smoke(n.x, n.y, '#3a2a2a', { z: n.u + 10, size: 12, up: 70 }); }
        if (this.t > this.recoverT) { this.greed(); this.endMove(); }
        break;

      case 'jar': jarBack(this, dt); if (this.t > PARTS.jar) jarDone(this); break;

      case 'down':
        if (this.t > this.downT) {
          this.stagger = 0;
          if (this.afterDown) { const s = this.afterDown; this.afterDown = null; this.go(s); } else this.endMove();
        }
        break;

      case 'feedGo': this.updateFeed(dt); face = this.feedFace; break;
      case 'feed': this.updateFeed(dt); face = this.feedFace; break;
      case 'turn2': this.updateTurn2(dt); face = angTo(this, G.player); break;
      case 'turn3': this.updateTurn3(dt); face = angTo(this, G.player); break;

      case 'dying': {
        // staggers to the last cage still standing and falls against it
        const c = this.lastCage;
        if (c && this.t < 1.3 && dist(this, c) > 120) {
          face = angTo(this, c);
          this.x += Math.cos(face) * 120 * dt; this.y += Math.sin(face) * 120 * dt;
        }
        if (this.t > 1.3 && this.once('fall')) { Sfx.play('thud', ASH.size); Cam.shake(14, 0.5); FX.dust(this.x, this.y, 16, null, { speed: 200, size: 14, life: 1 }); }
        if (this.t > 2.4) { this.state = 'corpse'; onBossDead(); }
        break;
      }
    }

    if (face !== null) {
      const rate = ['rush', 'lunging', 'leap', 'cut', 'bound', 'skid'].includes(this.state) ? 30 : this.state === 'kick' ? 13 : ['stalk', 'dig', 'wheel', 'wallRun'].includes(this.state) ? 11 : 7;
      this.ang = turnToward(this.ang, face, rate * dt);
    }
    if (!['leap', 'bound', 'cling', 'intro'].includes(this.state) || this.z <= 0) pitClamp(this, 2);
    this.animate(dt, p);
  }

  // Greed: someone still hitting him as the last move of a set ends can get one more, straight away (greedy() in
  // framework.js). Behind him, it is the kick; in front or at his side, his jaws or his mane.
  greed() {
    const P = G.player, behind = Math.abs(angDiff(this.ang, angTo(this, P))) > 2;
    if (greedy(this, behind ? ['kick'] : this.parts.mane.broken ? ['snap'] : ['snap', 'blaze'], this.act < 3 && this.hp / this.maxHp <= this.acts[this.act - 1].gate)) Sfx.play('snarl');
  }

  endMove() {
    this.z = 0; this.dizzy = this.kicked = this.spent = false; this.links = null;
    if (this.queue.length) { this.gapT = 0.12; } else { this.gapT = rand(...this.acts[this.act - 1].gap); }
    this.go('idle');
  }

  // Hits whoever he runs into, once each, as long as they are on the lane he showed. Returns whether it hurt the hunter.
  // more: extra hit opts (shove, down)
  runInto(dmg, ang, lane, more) {
    let hurt = false;
    for (const t of hostilesOf('foe')) {
      if (t.dead || this.hitSet.has(t) || dist(this, t) >= (this.r + 6) * ASH.reach + t.r || (lane && !Shape.hits(lane, t))) continue;
      const r = t.takeHit(dmg * this.dmgMult, this, { ang, ...more });
      if (r) { this.hitSet.add(t); if (r === 'hit' && t === G.player) hurt = true; }
    }
    return hurt;
  }
  strikeAll(shapes, dmg, ang, more) {
    for (const t of hostilesOf('foe')) if (!t.dead && shapes.some(s => Shape.hits(s, t)) && t.takeHit(dmg * this.dmgMult, this, { ang, ...more }) && this.hitSet) this.hitSet.add(t);
  }

  // Three claws across everything in front of him.
  rake(ang) {
    const W = ASH.moves.wheel, s = this.wheelShape(ang), way = this.rakeSide = -(this.rakeSide || 1);
    this.hitSet = null;
    this.landAt = this.rig.time;
    for (const [r, w] of [[0.94, 30], [0.76, 24], [0.58, 18]]) FX.slash({ x: s.x, y: s.y, ang, z: 52, r: s.r * r, a0: way * s.span / 2, a1: -way * s.span / 2, tilt: way * 0.34, w, sweep: 0.08, life: 0.24, big: true, cols: EMBER });
    FX.dust(this.x + Math.cos(ang) * 120, this.y + Math.sin(ang) * 120, 14, ang, { speed: 320, size: 12, up: 130 });
    FX.bitBurst(this.x + Math.cos(ang) * 110, this.y + Math.sin(ang) * 110, 30, 20, { ang, spread: 1.2, speed: 420, up: 260, cols: EMBER_BITS });
    Sfx.play('ashRake'); Cam.shake(11, 0.28);
    this.strikeAll([s], W.dmg, ang, { shove: 500 });
  }

  bite(ang) {
    const S = ASH.moves.snap;
    this.x += Math.cos(ang) * 50; this.y += Math.sin(ang) * 50;
    const s = this.biteShape(ang, 0);
    Sfx.play('ashBite');
    // a raking sweep of embers over everything the bite reaches, and the jaws clapping shut in front
    const way = this.rakeSide = -(this.rakeSide || 1);
    FX.slash({ x: s.x, y: s.y, ang: s.ang, z: 46, r: s.r * 0.94, a0: way * s.span / 2, a1: -way * s.span / 2, tilt: way * 0.14, w: 62, sweep: 0.06, life: 0.2, big: true, cols: EMBER });
    FX.bite(this.x + Math.cos(ang) * 105, this.y + Math.sin(ang) * 105, 62, 46, '#ffb070');
    FX.bitBurst(this.x + Math.cos(ang) * 100, this.y + Math.sin(ang) * 100, 50, 14, { ang, spread: 0.9, speed: 380, up: 240, cols: EMBER_BITS });
    const dmg = S.dmg * (this.fang ? 1 : 0.6) * this.dmgMult;
    for (const t of hostilesOf('foe')) if (!t.dead && Shape.hits(s, t)) t.takeHit(dmg, this, { ang });
  }

  // Both hind legs (or the one he has left) kick out behind him, and the burning straw goes with them.
  kickOut() {
    const K = ASH.moves.kick, s = this.kickShape(), a = s.ang, lame = this.parts.leg.broken;
    const at = d => ({ x: this.x + Math.cos(a) * d, y: this.y + Math.sin(a) * d });
    // two claw rakes and a spray of straw, dirt and embers out over the cone
    for (const q of lame ? [10] : [-22, 22]) { const o = at(95); FX.cut(o.x - Math.sin(a) * q, o.y + Math.cos(a) * q, 34, Math.atan2(Math.sin(a) * TILT, Math.cos(a)), 120, 6, { c: '#ffd0a0', dark: '#3a0a06' }); }
    FX.slash({ x: this.x, y: this.y, ang: a, z: 26, r: s.r * 0.58, a0: -s.span / 2, a1: s.span / 2, tilt: 0.06, w: 52, sweep: 0.05, life: 0.2, big: true, cols: EMBER });
    const o = at(s.r * 0.45);
    FX.dust(o.x, o.y, 22, a, { speed: 420, size: 13, up: 140, life: 0.8 });
    FX.bitBurst(o.x, o.y, 20, 46, { ang: a, spread: s.span / 2, speed: 560, up: 300, life: 0.8, cols: ['#e8d4b0', '#8a6a54', ...EMBER_BITS] });
    Sfx.play('thud', ASH.size); Sfx.play('ashClaws', ASH.size * 0.5); Sfx.play('ashSwing');
    Cam.shake(12, 0.3); this.rig.squash(1.08);
    this.hitSet = null;
    this.strikeAll([s], K.dmg, a, { down: true, shove: 520 });
    // straw caught alight comes down at the far end of it (from Act II, while the mane burns)
    if (this.act >= 2 && !this.parts.mane.broken) for (const d of [-0.3, 0.3]) { const q = { x: this.x + Math.cos(a + d) * s.r * 0.75, y: this.y + Math.sin(a + d) * s.r * 0.75 }; if (Math.hypot(q.x - PIT.cx, q.y - PIT.cy) < PIT.R - 40) G.hazards.push({ x: q.x, y: q.y, r: 40, life: 4, tick: 0.5 }); }
  }

  // The chain goes round: everything at its length, on the side he showed.
  whip() {
    const C = ASH.moves.chain, s = this.chainShape(), a = this.chainAng, way = this.chainSide, mid = (s.r0 + s.r) / 2;
    // (no blade's arc: the chain itself is what is seen, with dust and sparks where it scrapes the floor)
    for (let i = 0; i < 7; i++) { const q = a - way * s.span / 2 + way * s.span * i / 6, x = this.x + Math.cos(q) * mid, y = this.y + Math.sin(q) * mid; FX.dust(x, y, 3, q + way * 1.57, { speed: 200, size: 10, life: 0.5 }); }
    for (let i = 0; i < 9; i++) { const q = a - way * s.span / 2 + way * s.span * i / 8, x = this.x + Math.cos(q) * s.r * 0.95, y = this.y + Math.sin(q) * s.r * 0.95; if (Math.hypot(x - PIT.cx, y - PIT.cy) < PIT.R) FX.bitBurst(x, y, 6, 5, { ang: q + way * 1.57, spread: 0.6, speed: 300, up: 180, life: 0.5, cols: EMBER_BITS }); }
    Sfx.play('ashChainIn'); Sfx.play('ashSwing'); Cam.shake(10, 0.25);
  }
  // The chain is what hits: whoever a link reaches as it comes round, once each, inside the band that was shown.
  chainHits() {
    const C = ASH.moves.chain, s = this.chainShape(), way = this.chainSide || 1, a0 = this.chainAng - way * C.span / 2;
    // how far round the outer part of the chain has come since the throw began (it only ever grows)
    const o = this.links[Math.round((this.links.length - 1) * 0.7)], rel = ((Math.atan2(o.y - this.y, o.x - this.x) - a0) * way % TAU + TAU) % TAU;
    if (rel < C.span + 0.6 && rel > (this.chainRel || 0) && rel - (this.chainRel || 0) < 2) this.chainRel = rel;
    for (const t of hostilesOf('foe')) {
      if (t.dead || this.hitSet.has(t) || !Shape.hits(s, t)) continue;
      // (hit as the chain comes past: once the outer part of it has swept by the way they stand from him)
      if (((angTo(this, t) - a0) * way % TAU + TAU) % TAU > this.chainRel) continue;
      if (t.takeHit(C.dmg * this.dmgMult, this, { ang: angTo(this, t), down: true, shove: 520 })) this.hitSet.add(t);
    }
  }
  chainShape() { const C = ASH.moves.chain; return Shape.band(this.x, this.y, this.chainAng, C.span, C.r0, this.parts.leg.broken ? C.lame : C.r); }
  jawShape() { return ashBig(Shape.circle(this.to.x, this.to.y, ASH.moves.jaw.r)); }

  // He comes down on the spot. Whoever is there is hit; the hunter, if his fangs are whole, is held.
  jawLand(ang) {
    const Jw = ASH.moves.jaw, s = this.jawShape(), P = G.player;
    this.landAt = this.rig.time; this.rig.squash(0.82);
    FX.dust(s.x, s.y, 16, null, { speed: 300, size: 12, up: 110 }); FX.crack(s.x, s.y, 70);
    Sfx.play('slam'); Cam.shake(13, 0.3);
    let got = false;
    for (const t of hostilesOf('foe')) {
      if (t.dead || !Shape.hits(s, t)) continue;
      const r = t.takeHit(Jw.dmg * this.dmgMult, this, { ang, tier: 1, down: false });
      if (t === P && r === 'hit' && this.fang && !P.wrap && !P.dead) got = true;
    }
    if (got) {
      P.snagged(Jw.n, Jw.hold);
      if (P.wrap) { this.held = P.wrap; this.held.q.draw = () => {}; this.pin = { x: P.x, y: P.y }; this.ang = Math.PI / 2; this.go('jawHold');   // (jaws, not silk; and he stands over them from behind, so they are seen)
        Sfx.play('ashBite'); Sfx.play('snarl'); return; }
    }
    if (this.red && AshRed.jawAgain(this)) return;
    this.go('recover'); this.recoverT = this.rec(0.85);
  }

  // The mane bursts into flame all round him.
  burst() {
    const B = ASH.moves.blaze, s = this.blazeShape(), J = this.rig.J;
    // close round him the flames run together into one fire; the ring shows how far it reached
    for (let i = 0; i < 20; i++) {
      const a = i / 20 * TAU + rand(-0.12, 0.12), d = s.r * rand(0.12, 0.6);
      FX.flame(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, { h: rand(30, 56), w: rand(12, 18), life: rand(0.35, 0.6), ember: true, rise: 70 });
    }
    if (J) for (let i = 0; i < 8; i++) { const n = V.lerp(J.hip, J.head, Math.random()); FX.flame(n.x, n.y, { z: n.u, h: 60, w: 14, life: 0.5, ember: true, rise: 120 }); }
    FX.ring(s.x, s.y, 30, s.r * 1.05, '#ff7a2a', 0.45, 16);
    FX.ring(s.x, s.y, 20, s.r * 0.7, '#ffd08a', 0.3, 8);
    FX.bitBurst(s.x, s.y, 60, 50, { speed: 620, up: 420, life: 0.9, cols: EMBER_BITS });
    FX.dust(s.x, s.y, 18, null, { speed: 360, size: 13, up: 120, life: 0.8 });
    Sfx.play('bellowsOut'); Sfx.play('furnace'); Sfx.play('roar');
    Cam.shake(16, 0.45); this.rig.squash(1.1);
    this.hitSet = null;
    this.strikeAll([s], B.dmg, this.ang, { down: true, shove: 520 });
    // from Act II it leaves a ring of fire where the burst ran out
    if (this.act >= 2) for (let i = 0; i < B.fire; i++) { const a = i / B.fire * TAU + this.ang, q = { x: s.x + Math.cos(a) * s.r * 0.72, y: s.y + Math.sin(a) * s.r * 0.72 }; if (Math.hypot(q.x - PIT.cx, q.y - PIT.cy) < PIT.R - 40) G.hazards.push({ x: q.x, y: q.y, r: 38, life: 4, tick: 0.5 }); }
  }

  hitWall() {
    if (this.red && AshRed.bounce(this)) return;   // (Red: off the wall and across again)
    this.rig.squash(0.8);
    Cam.shake(20, 0.45); Sfx.play('slam');
    FX.burst(this.x, this.y, 24, '#ffb080', { speed: 500, up: 260, grav: 600, life: 0.7 });
    FX.bitBurst(this.x, this.y, 60, 24, { ang: this.chargeAng + Math.PI, spread: 1.2, speed: 460, up: 340, life: 0.8, cols: ['#e8d4b0', '#8a6a54', '#4a3430'] });
    FX.dust(this.x, this.y, 14, null, { speed: 220, size: 12, life: 0.9 });
    // did he hit a cage door?
    const wa = Math.atan2(this.y - PIT.cy, this.x - PIT.cx);
    const cage = G.room.cages.find(c => (c.state === 'shut' || c.state === 'rattle' || c.state === 'open') && Math.abs(angDiff(c.ang, wa)) < 0.14);
    this.charges--;
    if (cage) {
      cage.collapse(true);
      this.addStagger(45);
      FX.burst(this.x, this.y, 20, '#c9a27a', { z: 90, speed: 300, grav: 900, up: 200 });
      this.charges = 0;
      this.stunT = 2.8; this.go('stun'); this.stunKind = 'buried';
      return;
    }
    if (!this.hitAny) this.chargeMissed++;
    if (this.charges > 0) { this.lookAgain(); this.cwind = ASH.moves.charge.next; this.go('charge'); return; }
    if (this.chargeMissed >= 5) {   // the finale: five charges, all missed, and he collapses winded
      this.knockDown(4, 'winded');
      return;
    }
    this.addStagger(30);
    if (this.state !== 'down') { this.stunT = 1.4; this.go('stun'); this.stunKind = 'dazed'; }
  }

  // (Red: a potion drunk in front of him is answered)
  onPotion(p) { AshRed.onPotion(this, p); }
  get staged() { return ['intro', 'feedGo', 'feed', 'turn2', 'turn3', 'dying', 'corpse'].includes(this.state); }
  jar() { this.queue = []; this.dizzy = this.kicked = this.spent = false; this.go('jar'); this.rig.squash(0.85); Sfx.play('ashGrowl', ASH.size); }
  knockDown(sec, kind = 'down') {
    this.z = 0; this.downT = sec; this.downKind = kind;
    this.queue = [];
    this.go('down');
    this.rig.squash(0.8);
    Sfx.play('thud', ASH.size);
    FX.dust(this.x, this.y, 18, null, { speed: 220, size: 14, life: 1 });
  }

  // ------------------------------------------------------------ the Feeding (stagger check)

  updateFeed(dt) {
    const car = G.room.carcass;
    if (this.state === 'feedGo') {
      if (this.t < 0.05 && this.once('start')) { Stage.letterbox(true); Sfx.play('ashGrowl', ASH.size); this.queue = []; }
      if (!car || car.gone) { Stage.letterbox(false); this.go('turn2'); return; }
      // go to the carcass, take it in his jaws, drag it to the centre walking backward
      if (!this.dragging) {
        this.feedFace = angTo(this, car);
        const d = dist(this, car);
        if (d > 110) { this.x += Math.cos(this.feedFace) * 330 * dt; this.y += Math.sin(this.feedFace) * 330 * dt; }
        else { this.dragging = true; Sfx.play('ashBite'); }
      } else {
        const back = angTo(this, { x: PIT.cx, y: PIT.cy });
        const d = dist(this, { x: PIT.cx, y: PIT.cy });
        this.feedFace = back + Math.PI;
        if (d > 60) { this.x += Math.cos(back) * 190 * dt; this.y += Math.sin(back) * 190 * dt; }
        const h = this.head;
        car.x = lerp(car.x, h.x + Math.cos(this.ang) * 30, 0.3); car.y = lerp(car.y, h.y + Math.sin(this.ang) * 30, 0.3);
        car.ang = this.ang + Math.PI / 2;
        if (d <= 60 || this.t > 4) {
          this.go('feed'); Stage.letterbox(false);
          this.check = { v: 100, max: 100, time: ASH.moves.feed.dur, left: ASH.moves.feed.dur };
          Sfx.play('feedStart');
        }
      }
      return;
    }
    // feeding: heals; the bar over him drains as he is hit hard; the timer runs down
    const C = this.check;
    this.feedFace = angTo(this, car);
    C.left -= dt;
    this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.02 * dt);
    car.eaten = 1 - C.left / C.time;
    if (Math.random() < dt * 6) { Sfx.play('chew'); FX.burst(car.x, car.y, 2, '#6a1010', { z: 20, speed: 80 }); }
    if (C.v <= 0) {
      // torn off it: flung down, the carcass gone
      this.check = null; if (this.red) AshRed.leave(car); else car.gone = true;
      G.run.staggers++; G.player.gainAuth(AUTH.stagger);
      Sfx.play('stagger'); feel(5, this);
      FX.burst(car.x, car.y, 30, '#6a1010', { z: 30, speed: 360, up: 240, grav: 800, life: 0.9 });
      this.dragging = false;
      this.afterDown = 'turn2';
      this.knockDown(3, 'torn');
      return;
    }
    if (C.left <= 0) {
      this.check = null; if (this.red) AshRed.leave(car); else car.gone = true; this.dragging = false;
      Sfx.play('roar'); Cam.shake(12, 0.5);
      this.go('turn2');
    }
  }

  // Act II begins: he howls, every cage rattles at once, and embers catch in his mane.
  updateTurn2(dt) {
    if (this.once('start')) { Stage.letterbox(true); this.queue = []; G.lockInput = false; }
    if (this.t > 0.6 && this.once('howl')) {
      Sfx.play('roar'); Sfx.play('ashHowl'); Cam.shake(18, 0.7);
      for (const c of G.room.cages) if (c.usable) { c.state = 'rattle'; c.t = 0; }
      if (!this.parts.mane.broken) FX.ring(this.x, this.y, 30, 380, '#ff6a20', 0.8, 10);
    }
    if (this.red && this.t > 1.2 && this.once('twin')) AshRed.twin(this);
    if (this.t > 2.6) {
      for (const c of G.room.cages) if (c.state === 'rattle') c.state = 'shut';
      Stage.letterbox(false);
      this.act = 2; this.setIdx = 0; this.enrage = Math.floor(this.enrage / 2);
      this.gapT = 0.4; this.go('idle');
    }
  }

  // Act III: the torches go out one by one; he fights lit by his own embers.
  updateTurn3(dt) {
    if (this.once('start')) { Stage.letterbox(true); this.queue = []; Sfx.play('ashGrowl', ASH.size); }
    const ts = G.room.torches;
    const n = Math.floor(clamp((this.t - 0.4) / 2.6, 0, 1) * ts.length);
    for (let i = 0; i < n; i++) {
      const t = ts[i];
      if (!t.out) { t.out = true; Sfx.play('torchOut'); FX.smoke(t.gx, t.gy, '#2a2a2a', { z: t.z, size: 10, up: 60 }); }
    }
    Stage.darken(clamp((this.t - 0.4) / 2.6, 0, 1) * 0.82);
    if (this.t > 3.4) {
      Stage.letterbox(false);
      Sfx.play('roar'); Cam.shake(14, 0.5);
      this.act = 3; this.setIdx = 0; this.enrage = Math.floor(this.enrage / 2);
      this.gapT = 0.4; this.go('idle');
    }
  }

  // ------------------------------------------------------------ the entrance

  // He drops from the ledge above the bent cage onto the carcass, then looks up.
  updateIntro(dt) {
    const t = this.t;
    if (t < 0.05 && this.once('setup')) { Stage.letterbox(true); this.z = 260; this.vz = 0; }
    if (this.z > 0) {
      this.vz -= 1500 * dt; this.z = Math.max(0, this.z + this.vz * dt);
      if (this.z <= 0 && this.once('land')) {
        Sfx.play('slam'); Cam.shake(18, 0.5); this.rig.squash(0.75);
        FX.dust(this.x, this.y, 26, null, { speed: 320, size: 14, life: 1.1, up: 140 });
        FX.crack(this.x, this.y, 110);
      }
    }
    if (t > 1.5 && this.once('roar')) { Sfx.play('roar'); Cam.shake(14, 0.6); FX.ring(this.x, this.y, 40, 500, '#ff6a2a', 0.9, 10); }
    if (t > 2.9) { Stage.letterbox(false); G.lockInput = false; this.gapT = 0.5; this.nextSet(); this.go('idle'); }
  }

  // ------------------------------------------------------------ being hit

  // (every blow is grown by his reach. Lanes he runs along are as long as his run, so only their width grows)
  // (each bite carries him 50 along its own angle, so its mark is drawn from there: see bite())
  biteShape(ang, hops) {
    const d = 50 * hops;
    return ashBig(Shape.cone(this.x + Math.cos(ang) * d, this.y + Math.sin(ang) * d, ang, 1.5, 200));
  }
  pounceShape(at) { return ashBig(Shape.circle(at.x, at.y, ASH.moves.pounce.r)); }
  reboundShape(at) { return ashBig(Shape.circle(at.x, at.y, ASH.moves.rebound.r)); }
  laneW(pad) { return (this.r + pad) * 2 * ASH.reach; }
  chargeShape(from, ang) {
    const f = from || this;
    return Shape.lane(f.x, f.y, ang, pitRay(f.x, f.y, ang, this.r + 4) + this.r, this.laneW(6));
  }
  cutShape() { return Shape.lane(this.x, this.y, this.cutAng, (this.cutTo ?? this.cutLen(this.cutAng)) - (this.state === 'cut' ? this.went : 0) + this.r, this.laneW(6)); }
  wheelShape(ang, at = this) { return ashBig(Shape.cone(at.x, at.y, ang, ASH.moves.wheel.span, ASH.moves.wheel.r)); }
  skidShape(at, len) { return Shape.lane(at.x, at.y, this.skidAng, len + this.r, this.laneW(6)); }
  lungeShape() {
    const len = Math.min(ASH.moves.lunge.speed * ASH.moves.lunge.dur * ASH.reach, pitRay(this.x, this.y, this.lungeAng, this.r));
    return Shape.lane(this.x, this.y, this.lungeAng, len + this.r + 10, this.laneW(10));
  }
  kickShape() {
    const K = ASH.moves.kick, L = this.parts.leg.broken ? K.lame : K;
    return ashBig(Shape.cone(this.x, this.y, this.kickAng, L.span, L.r));
  }
  blazeShape() { const B = ASH.moves.blaze, at = this.blazeAt || this; return ashBig(Shape.circle(at.x, at.y, B.r[this.act >= 2 ? 1 : 0])); }

  onPerfectDodged(opts) { this.addStagger(opts.counterable ? 45 : 15); }

  addStagger(v) {
    if (this.down || ['intro', 'feedGo', 'feed', 'turn2', 'turn3'].includes(this.state)) return;
    this.stagger += v;
    if (this.stagger >= PARTS.full) {
      this.stagger = PARTS.full;
      G.run.staggers++; G.player.gainAuth(AUTH.stagger);
      Sfx.play('stagger'); feel(5, this);
      FX.ring(this.x, this.y, 30, 240, '#ffe07a', 0.5, 8);
      this.knockDown(4 + holdFast(), 'stagger');
    }
  }

  // The part a hit lands on depends on where it lands: the jaws from the front, the mane from the
  // sides, the hind leg from behind.
  partFor(src) {
    const rel = Math.abs(angDiff(this.ang, angTo(this, src)));
    return rel < 0.9 ? 'fang' : rel > 2.2 ? 'leg' : 'mane';
  }

  takeHit(dmg, src, opts = {}) {
    if (['dying', 'corpse', 'intro', 'turn2', 'turn3'].includes(this.state) || this.z > 70) return null;
    const P = G.player;
    // (Jaw Lock: a shadow that hits him knocks him off whoever he is holding)
    if (this.state === 'jawHold' && this.held && src && src !== P && src.team === 'ally' && P.wrap === this.held) this.held.q.dead = true;

    // Counter: a hit that can counter, on his front during the blue flash, cancels the lunge and drops him.
    if ((this.state === 'lunge' || lateCounter(this, opts)) && src === P && opts.counter && Math.abs(angDiff(this.ang, angTo(this, P))) < COUNTER_ARC) {
      G.run.counters = (G.run.counters || 0) + 1;
      Sfx.play('counter'); feel(5, this);
      FX.ring(this.x, this.y, 20, 260, '#6ab8ff', 0.5, 10);
      FX.burst(this.head.x, this.head.y, 26, '#9fd0ff', { z: 80, speed: 480, life: 0.6 });
      P.gainAuth(AUTH.counter);
      this.hp -= dmg * 1.5;
      this.knockDown(2.5, 'countered');
      return 'hit';
    }

    if (src === P) this.struckAt = G.simTime;
    if (this.down) dmg *= 1.3;
    if (this.check && src === P) this.check.v -= (opts.stagger || 1.5) * 1.6 + dmg / 30;
    // break damage: a share of every hit aimed at a part, all of it while he is down
    if (src === P) chipPart(this, this.partFor(P), dmg * partShare(this), opts.echo);
    this.hp -= dmg; this.flash = 0.07; this.hurtT = 0.16;
    this.hitS = Math.sin(angDiff(this.ang, opts.ang || 0));
    if ((opts.tier || 1) >= 2) FX.bitBurst(this.x - Math.cos(opts.ang || 0) * this.r * 0.7, this.y - Math.sin(opts.ang || 0) * this.r * 0.7, 55, 4 + (opts.tier || 1) * 2, { ang: opts.ang || 0, speed: 260, up: 200, cols: EMBER_BITS });
    this.rig.flinch(opts.ang || 0, 40);
    this.addStagger((src === P ? (opts.stagger || 1.5) : (opts.stagger || 1)) * ASH.grit);
    if (this.hp <= 0) this.die();
    return 'hit';
  }

  partAt(name) {
    const J = this.rig.J, mid = (a, b, r) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, u: (a.u + b.u) / 2, r });
    return name === 'fang' ? mid(J.head, J.nose, 42) : name === 'mane' ? J.neckBase : mid(J.lg2[0], J.lg2[2], 42);
  }
  breakPart(name) {
    const part = this.parts[name];
    part.broken = true; part.hp = 0;
    G.run.parts = (G.run.parts || 0) + 1;
    G.player.gainAuth(AUTH.part);
    Sfx.play('break'); feel(5, this);
    const at = this.partAt(name);
    FX.burst(at.x, at.y, 30, name === 'mane' ? '#ff8a3a' : '#ffffff', { speed: 520, life: 0.9, size: 9, up: 380, grav: 800, z: at.u });
    if (name === 'mane') for (let i = 0; i < 12; i++) FX.smoke(at.x, at.y, '#3a2a2a', { z: at.u, size: 14, up: 120 });
    if (name === 'fang') {
      G.run.fang = true;
      if (!G.save.linkSkill) {
        G.save.linkSkill = true;
        learned('lunge', 'LINK SKILL ACQUIRED');
        writeSave();
      }
    }
  }

  die() {
    this.hp = 0; this.z = 0; this.check = null;
    G.lockInput = true;
    Sfx.play('roar'); feel(6, this);
    FX.ring(this.x, this.y, 40, 600, '#ffffff', 0.8, 12);
    for (const e of G.enemies) if (e !== this && !e.dead) e.die({ tier: 3, ang: angTo(this, e) });
    G.hazards = []; G.projectiles = G.projectiles.filter(q => q.team !== 'foe');
    const cs = G.room.cages.filter(c => c.state !== 'gone');
    this.lastCage = cs.sort((a, b) => dist(this, a) - dist(this, b))[0] || null;
    this.go('dying');
  }

  // ------------------------------------------------------------ Arise
  // His own (arise.js). Black flame climbs the corpse, then the shadow comes up out of it. Close, he fights
  // the line like a dog with a rope: takes it in his teeth, gathers, yanks back and shakes his head; held, he is
  // dragged a step; slipped, he gains one. Out in the dark round them, the eyes of the hunter's own wolves circle.
  // A refusal: he bites it through, backs off with his hackles up, and howls himself to ash. His: he goes down
  // on his belly, gets up, comes to heel at the hunter's side and howls, and the wolves in the dark answer.

  get ariseOwn() { return true; }
  get ariseKeeps() { return true; }
  get ariseTimes() { return { howl: ASH_RISE.howl, end: ASH_RISE.howl + 1.75, ash: 1.35 }; }
  ariseY() { return this.shade ? this.shade.y : this.y; }
  ariseAshAt() { return this.shade || this; }
  // the line: into his chest while he is still in the body, then held in his teeth
  ariseGrip(c) {
    const S = this.shade;
    if (S && S.J && c.k > 2.3 && !c.willing) return S.J.nose;
    const J = this.rig.J; return J ? { ...V.lerp(J.hip, J.sho, 0.6), u: J.sho.u * 0.7 } : null;
  }
  ariseOpen(c) { c.ashGrowl = true; Sfx.play('ashGrowl'); }
  ariseSurge(c, i, what) {
    if (what === 'tell') Sfx.play(i === 2 ? 'snarl' : 'growl');
    if (what === 'land') { Sfx.play('ashShake'); if (this.shade) this.shade.flinch(angTo(G.player, this.shade), 60); }
    if (what === 'held') Sfx.play('ashBite');
  }
  ariseBreak(c) {
    // he bites it through: the line whips back to the hunter's hand, and he stumbles back a step
    const p = G.player, S = this.shade, n = S && S.J ? S.J.nose : { x: this.x, y: this.y, u: 40 }, a = angTo(this.shade || this, p);
    Sfx.play('ashBite'); Sfx.play('ariseBreak'); Cam.shake(16, 0.5); Cam.punch(-0.05);
    FX.bitBurst(n.x, n.y, n.u, 24, { speed: 300, up: 200, life: 0.6, cols: ['#ffffff', '#b49cff', '#2a1478'] });
    FX.flames.forEach(q => { q.life = Math.min(q.life, 0.25); });
    p.kx = Math.cos(a) * 380; p.ky = Math.sin(a) * 380; p.gest = null; p.hurtFwd = false;
    return true;
  }

  ariseStep(t, dt, c) {
    const J = this.rig.J;
    if (!J) return;
    if (t > 0.3 && t < 2.4 && !ariseBurnt(c)) {
      const h = clamp((t - 0.3) / 1.8, 0, 1);
      for (let i = 0; i < 3; i++) {
        const k = Math.random(), b = V.lerp(J.hip, J.sho, k);
        FX.flame(b.x + rand(-20, 20), b.y + rand(-12, 12), { z: b.u * h * rand(0.4, 1.1), h: rand(30, 60), w: rand(8, 14), life: rand(0.5, 0.8), rise: 40 });
      }
    }
    if (!this.shade) {
      this.shade = new Quad(ASH.size, this.x, this.y, this.ang);
      this.shade.t = qpose(this.rig.t); this.shade.c = { ...this.rig.c };
      for (let i = 0; i < 4; i++) this.shade.feet[i] = { ...this.rig.feet[i] };
      this.ariseHome = { x: this.x, y: this.y };
    }
    const S = this.shade, p = G.player, H = this.ariseHome, R = ASH_RISE;
    let pose, go = null, face = angTo(S, p), speed = 0;
    const emerge = r => r < 0.4
      ? qpose({ legs: 'lie', crouch: 13, roll: 1.45 * (1 - r * 1.5), headPitch: -0.3, ears: 1 })
      : qpose({ legs: 'walk', crouch: 6 * (1 - r), headPitch: 0.1, ears: 0, tail: 0.5, k: 1.3 });
    if (!c || c.willing || c.kind === 'won') {
      // coming to him: he stays down on his belly, gets up, comes to heel at the hunter's side and howls
      const r = t - SURGE.top, low = c && !c.willing ? R.down : 0, heel = this.ariseHeel || (this.ariseHeel = heelSpot(p, H));
      if (t < SURGE.top && (!c || c.willing)) pose = qpose({ legs: 'lie', crouch: 13, roll: 1.45 * (1 - clamp((t - 2.2) / 0.5, 0, 1)), headPitch: -0.3, ears: 1 });
      else if (r < low + R.up) {
        // down on his belly (from the fight), then up
        const q = r < low ? 0 : (r - low) / R.up;
        pose = r < low || q < 0.35
          ? qpose({ legs: 'lie', crouch: 13, headPitch: -0.35, ears: 1, tail: 0.05, k: 1.4 })
          : qpose({ legs: 'walk', crouch: 7 * (1 - q), headPitch: 0, ears: 0.3, tail: 0.3, k: 1.2 });
      } else if (r < low + R.up + R.walk && dist(S, heel) > 6) {
        go = heel; speed = R.speed; face = angTo(S, heel);
        pose = qpose({ legs: 'walk', crouch: 1, headPitch: 0.05, ears: 0.2, tail: 0.4 });
      } else {
        // at heel, facing where he lay; then the howl
        face = angTo(p, H);
        const h = t - R.howl;
        pose = h < 0
          ? qpose({ legs: 'walk', crouch: 0, headPitch: 0.15, ears: 0, tail: 0.5 })
          : qpose({ legs: 'walk', crouch: -1, headPitch: h < 1.3 ? 0.95 : 0.2, jaw: h > 0.08 && h < 1.2 ? 1 : 0.1, neck: 1, ears: 0, bristle: 0.4, tail: 0.6, k: 1.2 });
        if (h > 0 && !this.didHowl) { this.didHowl = true; Sfx.play('ashHowl'); }
      }
    } else if (c.kind === 'lost') {
      // he bites it through, backs off with his hackles up, then howls himself to ash
      const f = t >= 0 ? c.t - SURGE.turn : 0, away = { x: H.x + (S.x - p.x) / Math.max(1, dist(S, p)) * 60, y: H.y + (S.y - p.y) / Math.max(1, dist(S, p)) * 40 };
      if (f < 0.12) pose = qpose({ legs: 'walk', crouch: 9, neck: -5, headYaw: Math.sin(f * 60) * 0.5, jaw: 0, bristle: 1, ears: 1, arch: -0.3, k: 2 });
      else if (f < 0.9) { go = away; speed = 80; pose = qpose({ legs: 'walk', crouch: 7, headPitch: -0.25, neck: -1, jaw: 0.75, bristle: 1, ears: 1, tail: 0, arch: 0.35 }); }
      else {
        pose = qpose({ legs: 'walk', crouch: -1, headPitch: f < 2 ? 0.95 : 0.4, jaw: f > 0.95 && f < 1.9 ? 1 : 0.2, neck: 1, ears: 0, bristle: 0.7, tail: 0.3, k: 1.3 });
        if (!this.didHowl) { this.didHowl = true; Sfx.play('ashHowl'); const n = S.J ? S.J.nose : S; FX.ring(n.x, n.y, 10, 260, '#8a6cff', 0.6, 6); }
      }
    } else {
      // the fight over the line
      const sg = surgeAt(c.t), shake = (a, w) => Math.sin(c.t * w) * a;
      if (t < 2.3) pose = emerge(clamp((t - 2.2) / 0.9, 0, 1));
      else if (!sg) pose = qpose({ legs: 'walk', crouch: 10, neck: -3.5, headYaw: shake(0.12, 31), jaw: 0, bristle: 1, ears: 1, arch: -0.25, tail: 0.05, k: 1.6 });
      else if (sg.hit < 0) {
        // gathering: low, head down to the line, lips back
        const q = sg.q;
        pose = qpose({ legs: 'walk', crouch: 3 + 7 * q, neck: -2.5 * q, headPitch: -0.22, jaw: 0.25 + 0.4 * q, bristle: 1, ears: 1, arch: 0.35 * q, tail: 0.1, k: 1.4 });
      } else {
        // the yank: weight thrown back, head shaken hard side to side, then settling
        const h = sg.hit, d = Math.exp(-h * 4);
        pose = qpose({ legs: 'walk', crouch: 9 * d + 4, neck: -4 * d - 0.5, headYaw: shake(0.55 * d, 38), headPitch: -0.1, jaw: 0, bristle: 1, ears: 1, arch: -0.3 * d, tail: 0.05, k: 2.2 });
      }
      // where the surges have left him: dragged towards the hunter, or a step further off
      const lead = c.surges.reduce((a, q) => a + (q.done === 'held' ? 1 : q.done === 'slip' ? -0.6 : 0), 0);
      const u = { x: (p.x - H.x) / Math.max(1, dist(H, p)), y: (p.y - H.y) / Math.max(1, dist(H, p)) };
      if (t > 2.3) { go = { x: H.x + u.x * lead * 16, y: H.y + u.y * lead * 16 }; speed = 70; }
    }
    // moving: along the ground, the feet stepping
    if (go && speed) {
      const d = dist(S, go), v = Math.min(speed, d / Math.max(dt, 1e-3));
      if (d > 1) { const a = angTo(S, go); S.vx = Math.cos(a) * v; S.vy = Math.sin(a) * v; } else S.vx = S.vy = 0;
    } else S.vx = S.vy = 0;
    S.x += S.vx * dt; S.y += S.vy * dt;
    S.ang = face; S.lookAt = angTo(S, p);
    S.t = pose;
    S.update(dt);
  }

  drawArise(ctx, t, c) {
    let a = clamp((t - 2.2) / 0.5, 0, 1);
    const f = c && c.kind === 'lost' ? c.t - SURGE.turn : -9, gone = f > 0 ? smooth(clamp((f - 1.3) / 1, 0, 1)) : 0;
    if (c && !c.willing && c.kind !== 'won') a = Math.max(a, c.t > SURGE.fire ? 0.55 : 0);
    this.corpseFade = (1 - a) * (1 - gone);
    if (c) drawPackEyes(ctx, c, this.ariseHome || this);
    // (it remembers him: the corpse's eyes are open before the flame reaches them)
    if (c && c.ashGrowl && t < 2.3 && this.rig.J) { const e = this.rig.J.head || this.rig.J.O, L = PixLayer.begin(ctx), X = Math.round(scrX(e.x, e.y) * ART_S), Y = Math.round(scrY(e.x, e.y, e.u) * ART_S); L.row(X - 3, Y, 2, PK('#ff6a4a')); L.row(X + 2, Y, 2, PK('#ff6a4a')); L.end(); }
    if (this.shade && this.shade.J && a > 0) {
      renderQuad(ctx, this.shade.J, G.settings.style, 'shadow', { rig: this.shade, size: ASH.size, bulk: 1.3, spikes: true, fang: true, mane: true, alpha: Math.ceil(a * (1 - gone) * 8) / 8, eyeBright: 1.4 });
    }
  }

  // ------------------------------------------------------------ animation

  animate(dt, tg) {
    const R = this.rig, st = this.state, t = this.t, M = ASH.moves, now = R.time;
    // a bite carries him forward in one step; the body starts that lunge a moment before, so it is
    // seen to strike and arrives exactly as the bite lands
    let vx = 0, vy = 0;
    if (st === 'snap') {
      for (const b of this.bites) {
        if (b.ang === undefined || t < b.at - 0.09 || t >= b.at) continue;
        const q = 50 * easeIn((t - b.at + 0.09) / 0.09);
        vx = Math.cos(b.ang) * q; vy = Math.sin(b.ang) * q;
      }
    }
    const px = this.x + vx, py = this.y + vy, rvx = (px - this.lx) / dt, rvy = (py - this.ly) / dt;
    this.lx = px; this.ly = py;
    R.x = px; R.y = py; R.z = this.z; R.vx = rvx; R.vy = rvy; R.ang = this.ang;
    R.lookAt = tg ? angTo(this, tg) : null;
    const limp = this.parts.leg.broken ? 1 : 0, span = (a, b) => smooth(clamp((t - a) / (b - a), 0, 1));
    const breath = Math.sin(now * 5), shake = (q, dur) => (q > 0 && q < dur ? Math.sin(q * 40) * (1 - q / dur) : 0);
    const land = 1 - smooth(clamp((now - this.landAt) / 0.42, 0, 1));   // just landed: driven into the floor
    // winds down, fills his chest, then rears up and lets it go; from a to b he is roaring
    const roar = (a, b) => {
      const dip = Math.sin(Math.PI * clamp((t - a + 0.5) / 0.5, 0, 1)), h = span(a - 0.12, a + 0.12) * (1 - span(b, b + 0.35)), v = t > a && t < b ? Math.sin(now * 36) * 0.035 : 0;
      return qpose({ crouch: 6 * dip * (1 - h) + 2 * h, pitch: -0.2 * dip * (1 - h) + 0.42 * h + v, headPitch: -0.55 * dip * (1 - h) + 1.05 * h + v, neck: -0.7 * dip * (1 - h) + 0.8 * h, arch: 3 * dip * (1 - h) - 3 * h, bristle: 0.3 + h, jaw: t > a && t < b ? 1 : 0.25, ears: h, tail: 0.3, k: 1.9 });
    };
    const leapPose = q => (q < 0.2 ? qpose({ legs: 'spring', crouch: -1, pitch: 0.42, arch: -3, neck: 0.4, jaw: 0.8, ears: 1, bristle: 0.6, tail: 0.1, k: 4 })
      : q < 0.62 ? qpose({ legs: 'lunge', crouch: -1, pitch: 0.16 - q * 0.25, arch: -3.5, neck: 1, jaw: 1, ears: 1, headPitch: 0.25, tail: 0.1, k: 3 })
        : qpose({ legs: 'reach', crouch: 0, pitch: -0.38, arch: 2, neck: 0.8, jaw: 1, ears: 1, tail: 0.6, k: 3 }));
    let p = this.red ? AshRed.posed(this, st, t, now, leapPose) : null;
    if (!p) switch (st) {
      case 'intro':
        p = this.z > 0 ? qpose({ legs: 'reach', pitch: -0.3, arch: 2.5, jaw: 0.6, ears: 1, tail: 0.8, bristle: 0.8, k: 2 })
          : t < 1.05 ? qpose({ crouch: 11 * (1 - span(0.55, 1.05)), pitch: -0.3 * (1 - span(0.5, 1)), headPitch: -0.6, neck: -0.4, arch: 4 * (1 - span(0.5, 1.05)), bristle: 0.5, ears: 0.6, k: 2 })
            : roar(1.5, 2.5);
        break;
      case 'snap': {
        // draws his head back into his shoulders, then the whole body goes into each bite; he shakes
        // what he has caught, and coils again for the second. Before the third he rears up instead,
        // neck high and jaws wide, and hangs there until it all comes down
        const B = this.bites, i = B.findIndex((b, n) => !B[n + 1] || t < b.at + 0.38), b = B[i], q = t - b.at, c0 = i ? B[i - 1].at + 0.3 : 0, w = smooth(clamp((t - c0) / Math.max(0.01, b.at - 0.09 - c0), 0, 1));
        const up = i === 2 ? smooth(clamp((t - c0) / 0.5, 0, 1)) : 0, hang = Math.sin(now * 44) * 0.02 * up;
        p = up && q < -0.09 ? qpose({ crouch: 5 - 4 * up, pitch: 0.46 * up + hang, headPitch: -0.3 + 0.95 * up + hang, headYaw: -0.22 * up, neck: 1.1 * up, arch: -2.5 * up, jaw: 0.35 + 0.65 * up, bristle: 0.4 + 0.9 * up, ears: 1, tail: 0.1 - 0.3 * up, k: 1.7 })
          : q < -0.09 ? qpose({ crouch: 4 + 5 * w, pitch: -0.16 * w + Math.sin(now * 50) * 0.015 * w, headPitch: -0.3, neck: -1.2 * w, arch: 4 * w, bristle: 0.3 + 0.8 * w, jaw: 0.3 + 0.35 * w + Math.sin(now * 38) * 0.06, ears: 0.9, tail: 0.5, k: 1.8 })
          : q < 0.012 ? qpose({ crouch: 1, pitch: 0.06, headPitch: 0.15, neck: 1.5, arch: -3.5, jaw: 1, ears: 1, bristle: 0.4, tail: 0, k: 5 })
            : q < 0.3 ? qpose({ crouch: 4, pitch: -0.14, headPitch: -0.5, headYaw: Math.sin(q * 48) * 0.5 * (1 - q / 0.3), neck: 1.1, arch: -1, roll: Math.sin(q * 48) * 0.1 * (1 - q / 0.3), jaw: 0, ears: 1, bristle: 0.5, tail: 0.1, k: 4 })
              : qpose({ crouch: 5, pitch: -0.1, headPitch: -0.4, jaw: 0.35, ears: 0.6, bristle: 0.3, k: 1.3 });
        break;
      }
      case 'pounce': {
        // chest to the floor and haunches up, shifting his weight from side to side like a cat; then
        // he locks on and coils
        const k = clamp(t / this.pwind, 0, 1), lock = smooth(clamp((k - 0.72) / 0.22, 0, 1)), sway = Math.sin(now * 17) * clamp((k - 0.25) * 4, 0, 1) * (1 - lock);
        p = qpose({ crouch: 7 * Math.min(1, k * 2) + 5 * lock, pitch: -0.24 * Math.min(1, k * 2.5) + 0.14 * lock, roll: sway * 0.09, headPitch: -0.3, neck: -0.4 - 0.8 * lock, arch: 1.5 + 3.5 * lock, bristle: k, ears: 1, tail: 0.5 + 0.35 * lock + sway * 0.1, jaw: 0.25 + lock * 0.3, k: 1.6 });
        break;
      }
      case 'leap': p = leapPose(clamp(t / M.pounce.air, 0, 1)); break;
      case 'stalk':
        // flat out and low, leaning into the turn, with his eyes on them the whole way round
        p = qpose({ crouch: 3.5, pitch: -0.05, headPitch: -0.1, headYaw: 0, neck: 0.5, roll: -this.way * 0.2 * Math.min(1, t * 3), ears: 0.8, jaw: 0.45 + Math.sin(now * 18) * 0.2, bristle: 0.5, tail: 0.7, k: 2 });
        break;
      case 'dig': {
        // claws in, sliding, with his weight thrown back; then he drops and coils
        const k = clamp(t / (M.stalk.tell - M.stalk.mark), 0, 1), w = smooth(clamp((k - 0.35) / 0.45, 0, 1)), tr = Math.sin(now * 60) * 0.02 * w;
        p = qpose({ crouch: 6 + 5 * w, pitch: 0.22 * (1 - w) - 0.2 * w + tr, roll: -this.way * 0.26 * (1 - w), headPitch: -0.2, neck: -0.2 - w, arch: 1 + 4 * w, bristle: 0.5 + 0.7 * w, jaw: 0.5 + Math.sin(now * 44) * 0.08, ears: 1, tail: 0.2 + 0.5 * w, k: 2.4 });
        break;
      }
      case 'cut': p = leapPose(clamp(this.went / 700, 0, 1)); break;
      case 'wheel': {
        // whips round as he rises, forelegs up and spread; hangs; and comes down across them
        const W = M.wheel, q = t - W.next, up = smooth(clamp(t / 0.4, 0, 1)), still = Math.sin(now * 46) * 0.018 * up, sd = -(this.rakeSide || 1);
        p = q < -0.08 ? qpose({ legs: 'rear', crouch: 1, pitch: 0.82 * up + still, headPitch: -0.62 * up, headYaw: sd * 0.2, neck: -0.5 * up, roll: sd * 0.24 * up, arch: 1.5 * up, jaw: 0.4 + 0.5 * up, bristle: 0.4 + up, ears: 1, tail: -0.1, k: 2.2 })
          : q < 0.04 ? qpose({ legs: 'reach', crouch: 1, pitch: 0.1, roll: -sd * 0.3, headPitch: -0.2, neck: 0.8, arch: -3, jaw: 1, ears: 1, bristle: 0.8, k: 5.5 })
            : qpose({ crouch: 9, pitch: -0.34, roll: -sd * 0.22, headPitch: -0.4, headYaw: -sd * 0.3, neck: 0.4, arch: 2, jaw: 0.6, ears: 1, bristle: 0.5, tail: 0.3, k: 4 });
        break;
      }
      case 'barsTo': case 'barsRun':
      case 'wallRun': p = qpose({ crouch: 2.5, pitch: 0.02, headPitch: 0.1, neck: 0.9, ears: 1, jaw: 0.5 + Math.sin(now * 20) * 0.15, bristle: 0.3, tail: 0.7, k: 2 }); break;
      case 'cling': {
        // all four feet on the bars, hanging from his claws, and his head right round over his shoulder
        const S = M.rebound, on = smooth(clamp(t / 0.16, 0, 1)), w = smooth(clamp((t - S.cling + 0.34) / 0.26, 0, 1)), sway = Math.sin(now * 9) * 0.05 * (1 - w), rel = clamp(angDiff(this.ang, this.skidAng ?? this.ang), -1.5, 1.5) || 1;
        p = qpose({ legs: 'cling', crouch: 2 + 5 * w, pitch: 1.02 * on - 0.16 * w, roll: sway, headPitch: -0.75 + 0.2 * w, headYaw: Math.sign(rel) * 1.25 * on, neck: -0.4 - 0.5 * w, arch: 1 + 4 * w, bristle: 0.4 + 0.8 * w, jaw: 0.45 + Math.sin(now * 40) * 0.07, ears: 1, tail: -0.2 + 0.5 * w, k: 2.6 });
        break;
      }
      case 'bound': p = leapPose(clamp(t / M.rebound.air, 0, 1)); break;
      case 'skid': {
        // sat back on his haunches with his forelegs braced, shoulders pushed up past his head
        const k = clamp(t / M.rebound.slide, 0, 1);
        p = qpose({ crouch: 10 - 3 * k, pitch: -0.3 + 0.16 * k, roll: 0.16 * (1 - k), headPitch: -0.1, headYaw: 0.2 * (1 - k), neck: -0.9 + 0.5 * k, arch: 4 - 2 * k, jaw: 0.9, ears: 1, bristle: 0.8, tail: 0.8, k: 3 });
        break;
      }
      case 'shake': {
        // feet planted wide and head low; then the shake starts at his head and runs down to his tail
        const S = M.shake, on = span(0.05, S.start - 0.05), q = t - S.start, go = clamp(q * 5, 0, 1) * (q > 0 ? 1 : 0), w = Math.sin(now * 33), late = Math.sin(now * 33 - 1.1);
        p = qpose({ crouch: 4 * on + 1.5 * Math.abs(w) * go, pitch: -0.16 * on, headPitch: -0.62 * on, headYaw: w * 0.75 * go, neck: -0.3 * on, roll: late * 0.34 * go, arch: 2 * on + late * 1.6 * go, bristle: 0.4 + 1.1 * on, jaw: 0.35, ears: 1 - Math.abs(w) * 0.5 * go, tail: 0.1 + late * 0.5 * go, k: go ? 4.5 : 1.8 });
        break;
      }
      case 'charge': {
        // his head drops with each scrape of the paw; at the end he sits right back
        const k = clamp(t / this.cwind, 0, 1), lock = smooth(clamp((k - 0.82) / 0.16, 0, 1)), sc = this.cwind > 1 ? Math.max(0, Math.sin((k % 0.5) / 0.5 * Math.PI)) : 0;
        p = qpose({ crouch: 4 + sc * 2 + 5 * lock, pitch: -0.1 - sc * 0.09 + 0.1 * lock, headPitch: -0.35 - sc * 0.3, neck: 0.2 - 1.2 * lock, arch: 1.5 + 3.5 * lock, bristle: 0.4 + 0.6 * k, ears: 1, jaw: 0.4 + 0.2 * Math.sin(now * 30) * k, tail: 0.1 + 0.5 * lock, k: 1.8 });
        break;
      }
      case 'rush':
        p = qpose({ crouch: 3, pitch: -0.03, headPitch: -0.2, neck: 1, ears: 1, jaw: 0.85 + Math.sin(now * 22) * 0.15, bristle: 0.2, tail: 0.75, k: 2 });
        break;
      case 'chain': {
        // head hauled round and low to one side with the chain in his teeth, shaking with the weight of it; then the
        // whole neck goes the other way in one throw, and he is dragged a little after it
        const C = M.chain, q = t - C.tell, sd = this.chainSide || 1, w = span(0, 0.45), sw = smooth(clamp(q / C.sweep, 0, 1)), tr = q < -0.15 ? Math.sin(now * 44) * 0.02 * w : 0;
        p = q < 0 ? qpose({ crouch: 4 * w, pitch: -0.12 * w + tr, roll: -sd * 0.08 * w, headYaw: -sd * 1.15 * w, headPitch: -0.35 * w, neck: -0.5 * w, arch: 2 * w, bristle: 0.5 + 0.5 * w, jaw: 0.35, ears: 1, tail: 0.4, k: 2.2 })
          : qpose({ crouch: 2, pitch: 0.06, roll: sd * 0.12 * sw, headYaw: sd * (-1.15 + 2.4 * sw), headPitch: -0.15, neck: 0.3, arch: -1.5, bristle: 1, jaw: 0.4, ears: 1, tail: 0.9, k: 6 });
        break;
      }
      case 'pack': p = roar(0.3, 0.75); break;
      case 'jaw': {
        // lower than a pounce and longer: belly on the floor, jaws open, a tremor that stops as the spot locks
        const Jw = M.jaw, w = span(0, 0.4), still = t > Jw.tell - Jw.lock, tr = still ? 0 : Math.sin(now * 48) * 0.02 * w;
        p = qpose({ crouch: 9 * w, pitch: -0.28 * w + tr, headPitch: 0.3 * w, neck: 0.5 * w, arch: 3.5 * w, bristle: 0.7 + 0.5 * w, jaw: 0.5 + 0.5 * w, ears: 1, tail: still ? 0 : 0.15, k: 2.2 });
        break;
      }
      case 'jawLeap': p = leapPose(clamp(t / M.jaw.air, 0, 1)); break;
      case 'jawHold': {
        // over them, forefeet planted, head down and worrying from side to side
        const wr = Math.sin(now * 17);
        p = qpose({ crouch: 5, pitch: -0.32, roll: wr * 0.05, headYaw: wr * 0.4, headPitch: -0.75, neck: -0.6, arch: 2.5, bristle: 1.3, jaw: 0.3, ears: 1, tail: 0.9, k: 4 });
        break;
      }
      case 'kick': {
        // the gather: chest to the floor, haunches bunched under him, looking back over his shoulder with his
        // tail up, held with a tremor that stops dead for the last moment. Then both hind legs lash out (one, if
        // the other is broken), held there, and he settles
        const K = M.kick, sd = this.kickSide || 1, q = t - K.tell, w = smooth(clamp(t / 0.3, 0, 1)), tr = q < -0.2 ? Math.sin(now * 52) * 0.02 * w : 0, lame = limp;
        if (q < -0.045) p = qpose({ crouch: 3 + 4 * w, pitch: -0.3 * w + tr, roll: sd * 0.08 * w, headYaw: sd * 1.1 * w, headPitch: 0.05, neck: -0.5 * w, arch: 3.5 * w, bristle: 0.4 + 0.8 * w, ears: 1, jaw: 0.55 + tr * 3, tail: 0.5 + 0.5 * w, k: 2.4 });
        else if (!lame) p = qpose({ legs: 'buck', crouch: q < 0.1 ? -2 : -1, pitch: q < 0.1 ? -0.6 : -0.5, headYaw: sd * 0.6, headPitch: -0.45, neck: -0.2, arch: -3.5, ears: 1, bristle: 1, jaw: 1, tail: 1, k: q < 0.1 ? 6 : 3 });
        else {
          // the good hind leg only, and he lurches on it
          p = qpose({ crouch: 2, pitch: -0.5, roll: -0.12, headYaw: sd * 0.6, headPitch: -0.4, arch: -2.5, ears: 1, bristle: 1, jaw: 1, tail: 1, k: q < 0.1 ? 6 : 3 });
          R.paw = { i: 3, back: 16, lift: 7 };
        }
        break;
      }
      case 'blaze': {
        // feet planted wide, head down, hackles climbing; the coil deepens as the mane catches, then he goes
        // still; and he throws his head up as it bursts
        const B = M.blaze, q = t - B.tell, on = span(0, 0.35), build = span(0.2, B.tell - B.still), tr = q < -B.still ? Math.sin(now * 46) * 0.025 * build : 0;
        p = q < -0.045 ? qpose({ crouch: 3 * on + 4 * build, pitch: -0.12 * on - 0.1 * build + tr, roll: tr, headPitch: -0.5 * on - 0.25 * build, neck: -0.4 * on - 0.6 * build, arch: 2 * on + 3 * build, bristle: 0.5 + 1.2 * build, jaw: 0.3 + 0.4 * build + tr * 4, ears: 1, tail: 0.2 + 0.4 * build, k: 1.8 })
          : qpose({ crouch: q < 0.12 ? 0 : 1.5, pitch: 0.3, headPitch: 0.95, neck: 0.6, arch: -3, bristle: 1.7, jaw: 1, ears: 1, tail: 0.9, roll: q > 0.12 ? Math.sin(now * 40) * 0.02 : 0, k: q < 0.12 ? 6 : 2.5 });
        break;
      }

      case 'stun': {
        const end = t - (this.stunT - 0.5);
        p = t < 0.16 ? qpose({ crouch: 3, pitch: 0.26, headPitch: 0.8, neck: -1.1, arch: 4, roll: 0.15, jaw: 1, ears: 1, k: 4.5 })
          : this.stunKind === 'buried'
            ? qpose({ legs: 'fold', crouch: 10, roll: 0.3 + (Math.sin(t * 2.6) > 0.3 ? Math.sin(t * 30) * 0.12 : 0), arch: Math.sin(t * 2.6) > 0.3 ? 2 : 0, headPitch: -0.6 + Math.max(0, Math.sin(t * 2.6)) * 0.5, jaw: 0.5 + breath * 0.15, ears: 1, tail: -0.5, k: 1.5 })
            : qpose({ crouch: 7 - 2 * span(0.6, 1.2), pitch: -0.12, roll: Math.sin(t * 5.5) * 0.18 * (1 - span(this.stunT - 0.6, this.stunT - 0.4)) + shake(end, 0.5) * 0.28, headPitch: -0.6 + Math.sin(t * 4) * 0.2, headYaw: Math.sin(t * 5.5 + 1) * 0.4 + shake(end, 0.5) * 0.6, arch: 1.5, jaw: 0.5, ears: 1, tail: -0.3, k: 1.4 });
        break;
      }
      case 'lunge': {
        const w = span(0, M.lunge.tell * 0.6), tr = Math.sin(now * 64) * 0.025 * w;
        p = qpose({ crouch: 9 * w, pitch: -0.14 * w + tr, roll: tr, headPitch: -0.3, neck: -1.1 * w, arch: 4.5 * w, bristle: 1.2 * w, jaw: 0.4 + Math.sin(now * 50) * 0.08, ears: 1, tail: 0.3 + 0.4 * w, k: 1.9 });
        break;
      }
      case 'lunging': p = leapPose(clamp(t / M.lunge.dur, 0, 1)); break;
      case 'call': p = t < 1.9 ? roar(0.5, 1.6) : qpose({ crouch: 3, headPitch: -0.2, bristle: 0.4, jaw: 0.3, ears: 0.3 }); break;
      case 'recover':
        p = this.kicked
          // still turned away, looking back at them over his shoulder; on a broken leg he stumbles
          ? qpose({ crouch: 4 + 2 * limp * Math.max(0, Math.sin(t * 9)), pitch: -0.14 * (1 - span(0, this.recoverT)), roll: limp * Math.sin(t * 9) * 0.12, headYaw: (this.kickSide || 1) * 0.7 * (1 - span(0.2, this.recoverT)), headPitch: -0.3, arch: 1, jaw: 0.5 + breath * 0.1, ears: 0.7, tail: 0.6, k: 1.6 })
          : this.spent
            // spent: head hanging, panting, his mane smoking
            ? qpose({ crouch: 5, pitch: -0.1, headPitch: -0.55, neck: -0.2, jaw: 0.7 + breath * 0.2, ears: 0.3, bristle: 0.2, tail: 0.1, arch: 1 + breath * 0.5, k: 1.4 })
            : this.dizzy ? qpose({ crouch: 5, pitch: -0.08, roll: Math.sin(t * 8) * 0.16 * (1 - clamp(t / this.recoverT, 0, 1)), headPitch: -0.5, headYaw: Math.sin(t * 8 + 1) * 0.35 * (1 - clamp(t / this.recoverT, 0, 1)), jaw: 0.6, ears: 0.2, k: 1.4 })
          : qpose({ crouch: 4, pitch: -0.05, headPitch: -0.35, neck: -0.2, jaw: 0.4 + breath * 0.15, ears: 0.5, headYaw: shake(t - 0.35, 0.35) * 0.4, k: 1.4 });
        break;
      case 'jar': {
        // thrown back on to his haunches with his head up, then down low, shaking it off
        const sd = this.hitS > 0 ? 1 : -1, on = span(0.62, PARTS.jar);
        p = t < 0.15 ? qpose({ crouch: 3, pitch: 0.34, roll: sd * 0.16, headPitch: 0.8, headYaw: sd * 0.5, neck: 0.5, arch: -4, jaw: 1, ears: 1, tail: -0.4, k: 4 })
          : t < 0.36 ? qpose({ crouch: 8, pitch: 0.12, roll: -sd * 0.12, headPitch: -0.1, headYaw: -sd * 0.25, neck: -0.2, arch: 3, jaw: 0.7, ears: 1, tail: -0.5, k: 2.2 })
            : qpose({ crouch: 7 - on * 5, pitch: -0.1 + on * 0.1, roll: shake(t - 0.36, 0.5) * 0.07, headPitch: -0.5 + on * 0.5, headYaw: shake(t - 0.36, 0.5) * 0.6, neck: -0.3 + on * 0.3, arch: 1.5 - on, jaw: 0.5, ears: 0.8 - on * 0.3, bristle: on * 0.8, k: 1.6 });
        break;
      }
      case 'down': {
        const up = t - (this.downT - 0.45);
        p = up > 0 ? qpose({ legs: up > 0.2 ? 'fold' : 'lie', crouch: 12, roll: 1.4 - 1.1 * smooth(clamp(up / 0.4, 0, 1)), headPitch: 0.3, jaw: 0.6, ears: 1, bristle: up * 2, arch: -2, tail: -0.2, k: 1.8 })
          : qpose({ legs: 'lie', crouch: 13, roll: 1.4, headPitch: t < 0.12 ? 0.7 : -0.35 + breath * 0.06, jaw: 0.45 + breath * 0.15, arch: t < 0.16 ? -4 : breath * 0.8, ears: 1, tail: -0.5, k: t < 0.5 ? 1.8 : 1.1 });
        break;
      }
      case 'feedGo':
        // hauls it backward in heaves
        p = this.dragging ? qpose({ crouch: 6 + Math.sin(now * 7) * 1.5, pitch: -0.1 + Math.sin(now * 7) * 0.08, headPitch: -0.6, neck: 0.4 - Math.sin(now * 7) * 0.5, arch: 2 + Math.sin(now * 7) * 2, jaw: 0.5, ears: 0.8, bristle: 0.6, tail: -0.2, k: 1.5 })
          : qpose({ ears: 0.5, jaw: 0.4, neck: 0.5, crouch: 2, bristle: 0.3 });
        break;
      case 'feed': {
        // bites down, braces, and tears
        const q = (now * 1.5) % 1, tear = q > 0.45 ? Math.sin((q - 0.45) / 0.55 * Math.PI) : 0;
        p = qpose({ crouch: 8 - tear * 2, pitch: -0.2 + tear * 0.12, headPitch: -1.05 + tear * 0.5, headYaw: tear * Math.sin(now * 26) * 0.45, neck: 0.7 - tear * 0.9, arch: 1 + tear * 3, roll: tear * Math.sin(now * 26) * 0.06, jaw: q < 0.3 ? 1 : 0.15, bristle: 0.4 + tear * 0.5, ears: 0.9, tail: 0.1, k: 2 });
        break;
      }
      case 'turn2': p = roar(0.6, 2.1); break;
      case 'fling': p = AshRed.pose(this, t, now); break;
      case 'turn3':
        p = t < 2.7 ? qpose({ crouch: 5 + span(0, 1) * 3, pitch: -0.14, headPitch: -0.45, neck: -0.3, arch: 2, bristle: span(0, 2.4) * 1.2, jaw: 0.35 + Math.sin(now * 34) * 0.05, ears: 1, tail: 0.2, k: 1.2 }) : roar(3.1, 4.2);
        break;
      case 'dying':
        // staggers, head sinking; falls; lifts it once more, and lets it go
        p = t < 1.3 ? qpose({ crouch: 6 + t * 3.5, pitch: -0.08 + Math.sin(t * 6) * 0.07, headPitch: -0.4 - t * 0.3, neck: -0.3, jaw: 0.6, ears: 1, tail: -0.6, roll: Math.sin(t * 5) * 0.24, arch: 2 + Math.sin(t * 6), k: 1.3 })
          : qpose({ legs: 'lie', crouch: 13, roll: 1.45, headPitch: t > 1.65 && t < 2.1 ? 0.45 : -0.25, jaw: t > 1.65 && t < 2.1 ? 0.6 : 0.3, arch: t < 1.5 ? -3 : 0, ears: 1, tail: -0.7, k: t < 1.7 ? 1.7 : 1 });
        break;
      case 'corpse':
        p = qpose({ legs: 'lie', crouch: 13, roll: 1.45, headPitch: -0.2, jaw: 0.3, ears: 1, tail: -0.7 });
        break;
      default: {
        // stalks with his head low and his shoulders rolling, and bares his teeth now and then
        const sp = Math.hypot(rvx, rvy), go = clamp(sp / 120, 0, 1);
        this.snarl -= dt;
        if (this.snarl < -0.7) this.snarl = rand(1.5, 3.5);
        const bare = this.snarl < 0 ? Math.sin(Math.PI * clamp(-this.snarl / 0.7, 0, 1)) : 0;
        p = qpose({ jaw: 0.15 + Math.max(0, breath) * 0.15 + bare * 0.6, ears: 0.2 + bare * 0.7, tail: 0.35, crouch: 1.5 + go * 2 + bare * 2, pitch: -0.05 * go - bare * 0.06, headPitch: -0.22 * go - bare * 0.2, neck: 0.3 * go + bare * 0.5, arch: 1 + bare * 1.5 + breath * 0.3, bristle: 0.25 + bare * 0.9, roll: go * Math.sin(R.phase * TAU) * 0.06 + limp * Math.sin(now * 6) * 0.07 });
      }
    }
    if (land > 0.01 && ['pounce', 'recover'].includes(st) && !this.dizzy) {
      p.crouch += 8 * land; p.pitch -= 0.26 * land; p.arch += 3 * land; p.headPitch -= 0.3 * land; p.k = Math.max(p.k, 2.2);
    }
    // a hit rocks his head and shoulders without hiding what he is doing
    if (this.hurtT > 0 && !this.down) { const q = this.hurtT / 0.16; p.headYaw += this.hitS * 0.4 * q; p.roll += this.hitS * 0.08 * q; }
    R.t = p;
    R.update(dt);
  }

  // ------------------------------------------------------------ drawing

  drawGround(ctx) {
    const s = this.state, k = d => clamp(this.t / d, 0, 1), M = ASH.moves;
    // a chain shows the next strike solid and the one after as an outline
    if (s === 'snap') {
      const B = this.bites, i = B.findIndex(b => this.t < b.at), from = i > 0 ? B[i - 1].at : 0;
      if (i >= 0) {
        Shape.draw(ctx, this.biteShape(B[i].ang ?? this.ang, 1), (this.t - from) / (B[i].at - from));
        if (B[i + 1]) Shape.draw(ctx, this.biteShape(B[i].ang ?? this.ang, 2), 0, undefined, 'next');
      }
    }
    if (s === 'pounce' && this.to) {
      Shape.draw(ctx, this.pounceShape(this.to), k(this.pwind));
      if (this.pounces > 1) Shape.draw(ctx, this.pounceShape(this.target()), 0, undefined, 'next');
    }
    if (s === 'leap' && this.to) Shape.draw(ctx, this.pounceShape(this.to), 1);
    if (['stalk', 'dig', 'cut'].includes(s) && this.cutAng !== undefined) {
      // the lane turns with him as he runs, and the rake that follows shows as an outline
      const S = M.stalk, on = s === 'stalk' ? this.t - this.stalkT + S.mark : S.mark + this.t;
      if (s === 'cut') Shape.draw(ctx, this.cutShape(), 1); else if (on > 0) Shape.draw(ctx, this.cutShape(), on / S.tell);
      if (s !== 'stalk') { const left = this.cutTo === undefined ? 0 : this.cutTo - (s === 'cut' ? this.went : 0), end = { x: this.x + Math.cos(this.cutAng) * left, y: this.y + Math.sin(this.cutAng) * left }; Shape.draw(ctx, this.wheelShape(angTo(end, this.target()), end), 0, undefined, 'next'); }
    }
    if (s === 'wheel' && this.t < M.wheel.next) Shape.draw(ctx, this.wheelShape(this.wheelAng), this.t / M.wheel.next);
    if ((s === 'cling' || s === 'bound') && this.to) {
      // where he comes down, and how far he slides on from there
      const S = M.rebound, on = (s === 'cling' ? this.t : S.cling + this.t) / (S.cling + S.air);
      const len = Math.min(S.skid, pitRay(this.to.x, this.to.y, this.skidAng, this.r + 6)), off = S.r * ASH.reach * 0.9;
      if (len + this.r > off) Shape.draw(ctx, this.skidShape({ x: this.to.x + Math.cos(this.skidAng) * off, y: this.to.y + Math.sin(this.skidAng) * off }, len - off), on);
      Shape.draw(ctx, this.reboundShape(this.to), on);
    }
    if (s === 'skid' && this.t < M.rebound.slide * 0.85) Shape.draw(ctx, this.skidShape(this, this.skidTo - dist(this.from, this)), 1);
    if (s === 'charge' && this.chargeAng !== undefined) {
      Shape.draw(ctx, this.chargeShape(null, this.chargeAng), k(this.cwind));
      if (this.charges > 1) {
        const end = { x: this.x + Math.cos(this.chargeAng) * pitRay(this.x, this.y, this.chargeAng, this.r + 4), y: this.y + Math.sin(this.chargeAng) * pitRay(this.x, this.y, this.chargeAng, this.r + 4) };
        Shape.draw(ctx, this.chargeShape(end, angTo(end, this.target())), 0, undefined, 'next');
      }
    }
    if (s === 'lunge' && this.lungeAng !== undefined) Shape.draw(ctx, this.lungeShape(), k(M.lunge.tell), '90,170,255');
    // (a run keeps its lane painted until it is over)
    if (s === 'rush' && this.lane) Shape.draw(ctx, this.lane, 1);
    if (s === 'lunging' && this.lane) Shape.draw(ctx, this.lane, 1, '90,170,255');
    if (s === 'kick' && this.t < M.kick.tell) Shape.draw(ctx, this.kickShape(), k(M.kick.tell));
    if (s === 'chain' && this.t < M.chain.tell) Shape.draw(ctx, this.chainShape(), k(M.chain.tell));
    if (s === 'barsTo' || (s === 'barsRun' && this.barsGone < TAU - 0.6)) Shape.draw(ctx, Shape.band(PIT.cx, PIT.cy, 0, TAU, PIT.R - M.bars.w, PIT.R), s === 'barsTo' ? k(M.bars.tell) : 1);
    if (s === 'pack' && this.packL && this.t < M.pack.tell + M.pack.dash) for (const L of this.packL) if (!L.w.dead) Shape.draw(ctx, Shape.lane(L.x, L.y, L.ang, Math.min(M.pack.len, pitRay(L.x, L.y, L.ang, L.w.r + 6)) + L.w.r, M.pack.w), k(M.pack.tell));
    if (s === 'jaw' && this.to) Shape.draw(ctx, this.jawShape(), k(M.jaw.tell));
    if (s === 'jawLeap' && this.to) Shape.draw(ctx, this.jawShape(), 1);
    if (s === 'blaze' && this.t < M.blaze.tell) Shape.draw(ctx, this.blazeShape(), k(M.blaze.tell));
    if (this.red) AshRed.drawGround(ctx, this);
    if (s === 'call') for (const c of this.calling) if (c.state === 'rattle') Shape.draw(ctx, Shape.circle(c.x, c.y, 90), clamp((this.t - 0.35) / 2, 0, 1), '255,140,60');
  }

  // ---- the chain (Choke Chain). It is a real length of chain: a row of joints a link apart that can fold but not
  // stretch, held at his jaws. Hauling it out, each joint is drawn toward its place along the floor at his side; in
  // the whip each joint follows the one before it a moment later, so a bend runs down it to the end; afterwards it
  // keeps what speed it had, drags on the floor, and is pulled along by his head.
  chainMake() {
    const C = ASH.moves.chain, L = this.parts.leg.broken ? C.lame : C.r, seg = CHAIN.gap / ART_S, n = Math.ceil(L / seg), h = this.head, hz = (this.rig.J && this.rig.J.head.u) || 30;
    // it starts in a heap under his jaw and pays out from there
    this.links = Array.from({ length: n + 1 }, (_, i) => { const x = h.x + Math.cos(i * 2.4) * Math.min(i, 6) * 2, y = h.y + Math.sin(i * 2.4) * Math.min(i, 6) * 2, z = Math.max(0, hz - i * 6); return { x, y, z, px: x, py: y, pz: z }; });
    this.linkSeg = seg; this.linkL = L; this.linkN = n + 1;
  }
  // The chain's own physics. Every joint has weight: it keeps the speed it has, falls, and drags on the floor. The links
  // are rigid, so each joint stays exactly a link from the next; that is the only thing that moves the far end. He works
  // it from his end alone: the first third is in the grip of his jaws and neck (hand, below), and what he does there
  // runs down the rest as it would down any chain.
  chainStep(dt) {
    const N = this.links, C = ASH.moves.chain, K = CHAIN, way = this.chainSide || 1, n = N.length - 1, on = this.state === 'chain', q = on ? this.t - C.tell : 9;
    const h = this.head, hz = (this.rig.J && this.rig.J.head.u) || 30, a0 = this.chainAng - way * C.span / 2, swing = on && q >= 0 && q < C.sweep + K.lag;
    for (let i = 1; i <= n; i++) {
      const o = N[i], floor = o.z <= 0.5;
      let vx = o.x - o.px, vy = o.y - o.py, vz = o.z - o.pz;
      // air takes a little; the floor takes a lot, at a steady rate, as iron dragged over stone does
      const sp = Math.hypot(vx, vy) / dt, slow = floor ? Math.max(0, sp - K.rub * dt) / (sp || 1) : Math.exp(-K.air * dt);
      vx *= slow; vy *= slow;
      o.px = o.x; o.py = o.y; o.pz = o.z;
      o.x += vx; o.y += vy; o.z += vz - K.fall * dt * dt;
      // his end of it: hauled out along the floor at his side before the throw, then carried round with his neck
      const u = i / n, grip = Math.max(0, 1 - u / K.hand) ** 0.6;
      if (on && grip > 0) {
        const out = smooth(clamp(this.t / (C.tell - C.aim), 0, 1)), k = q < 0 ? 0 : smooth(clamp(q / C.sweep, 0, 1));
        const a = a0 + way * C.span * k - (q >= 0 ? way * u * 0.5 * Math.sin(Math.PI * clamp(q / C.sweep, 0, 1)) : 0), r = u * this.linkL, f = 1 - Math.exp(-(q < 0 ? 10 : 34) * grip * dt);
        o.x += (this.x + Math.cos(a) * r - o.x) * f; o.y += (this.y + Math.sin(a) * r - o.y) * f;
      } else if (on && q < 0) {
        // (the rest he drags out straight behind that: a steady pull along the floor, not a placing)
        const out = smooth(clamp(this.t / (C.tell - C.aim), 0, 1)), r = u * this.linkL * out, f = 1 - Math.exp(-5 * dt);
        o.x += (this.x + Math.cos(a0) * r - o.x) * f; o.y += (this.y + Math.sin(a0) * r - o.y) * f;
      }
      if (o.z < 0) { o.z = 0; o.pz = 0; }
    }
    // rigid links: each joint exactly a link from the one before, worked from his jaws outward and back
    for (let it = 0; it < K.stiff; it++) {
      N[0].x = h.x; N[0].y = h.y; N[0].z = hz;
      for (let i = 1; i <= n; i++) {
        const A = N[i - 1], B = N[i], dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, d = Math.hypot(dx, dy, dz) || 1, e = (d - this.linkSeg) / d, wa = i === 1 ? 0 : 0.5, wb = 1 - wa;
        A.x += dx * e * wa; A.y += dy * e * wa; A.z += dz * e * wa; B.x -= dx * e * wb; B.y -= dy * e * wb; B.z -= dz * e * wb;
        if (B.z < 0) B.z = 0;
      }
    }
    for (let i = 1; i <= n; i++) { const o = N[i]; pitClamp(o, 4); }
    // as his throw ends he checks it, so it does not go on round the pit: no joint keeps more than a walking speed
    if (on && !swing && q >= 0 && !this.did.checked) { this.did.checked = true; for (const o of N) { const vx = o.x - o.px, vy = o.y - o.py, sp = Math.hypot(vx, vy) / dt; if (sp > K.keep) { o.px = o.x - vx * K.keep / sp; o.py = o.y - vy * K.keep / sp; } } }
    // gathered back in as he comes out of it
    if (this.state === 'recover') this.linkN = Math.max(2, Math.min(this.linkN, Math.ceil((n + 1) * clamp((this.recoverT - this.t) / 0.45, 0, 1))));
  }
  // Each link is drawn as a link: a long ring seen flat with the floor showing through it, then one seen edge-on
  // threaded through it, turned the way the chain runs there. Rusted iron, lit from above.
  drawChain(ctx, J) {
    const N = this.links, L = PixLayer.begin(ctx), hz = J.head.u || 30, S = this.linkSeg;
    const P = i => { const o = N[i]; return [scrX(o.x, o.y) * ART_S, scrY(o.x, o.y, o.z) * ART_S]; };
    const C = CHAIN.cols;
    for (let i = this.linkN - 1; i >= 1; i--) {
      const [x0, y0] = P(i - 1), [x1, y1] = P(i), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, len = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / len, uy = (y1 - y0) / len;
      const flat = i % 2 === 0, half = CHAIN.half, ro = flat ? CHAIN.ro : CHAIN.edge, ri = flat ? CHAIN.ri : -1, B = Math.ceil(half + ro + 2);
      for (let j = -B; j <= B; j++) for (let k = -B; k <= B; k++) {
        const al = k * ux + j * uy, ac = -k * uy + j * ux, d = Math.hypot(Math.max(0, Math.abs(al) - half), ac);
        if (d > ro + 1 || d < ri - 1) continue;
        // (a dark line outside and inside the iron; the iron itself light on its upper side, dark under, pitted with rust)
        let c;
        if (d > ro || d < ri) c = C.line;
        else { const t = (j - 0.4 * Math.abs(k)) / (ro + half * 0.2), pit = hash2(i * 7 + k, j + i, 3); c = t < -0.45 ? (pit > 0.8 ? C.rust[0] : C.hi) : t < 0.05 ? (pit > 0.62 ? C.rust[1] : C.mid) : pit > 0.5 ? C.rust[2] : C.low; }
        L.dot(Math.round(cx) + k, Math.round(cy) + j, c);
      }
    }
    L.end();
  }

  draw(ctx, alpha = 1) {
    const J = this.rig.lerpJ(alpha);
    if (!J) return;
    const s = this.state;
    let tint = null;
    if (this.flash > 0) tint = { color: this.flash > 0.5 ? '#ffffff' : '#ffe2c0', a: this.flash > 0.5 ? 1 : Math.min(0.2, this.flash * 4) };
    else if (s === 'lunge') tint = { color: '#4aa8ff', a: 0.35 + Math.abs(Math.sin(this.t * 22)) * 0.4 };   // the counter flash
    else if (s === 'blaze' && this.t < ASH.moves.blaze.tell) {
      // he glows hotter as the mane catches, and holds it as he goes still
      const B = ASH.moves.blaze, k = clamp(this.t / (B.tell - B.still), 0, 1);
      tint = { color: '#ff7a2a', a: 0.06 + 0.24 * k * (k < 1 ? 0.65 + 0.35 * Math.sin(this.t * 20) : 1) };
    }
    renderQuad(ctx, J, G.settings.style, this.red ? 'bossRed' : 'boss', {
      rig: this.rig, ...this.lit, size: ASH.size, bulk: 1.3, spikes: true, fang: this.fang, mane: !this.parts.mane.broken,
      alpha: s === 'corpse' && this.corpseFade !== undefined ? this.corpseFade : 1, tint,
      eyeBright: this.down ? 0.4 : this.act >= 3 ? 1.8 : 1.2,
      cue: s + (s === 'snap' ? Math.floor((this.t - this.bites[0].at + 0.09) / 0.1) : ['leap', 'lunging', 'cut', 'bound', 'skid', 'shake', 'wheel', 'chain', 'jaw', 'jawLeap', 'jawHold', 'pack', 'barsRun'].includes(s) ? Math.floor(this.t / 0.06)
        : s === 'kick' ? Math.floor((this.t - ASH.moves.kick.tell + 0.045) / 0.1) : s === 'blaze' ? Math.floor((this.t - ASH.moves.blaze.tell + 0.045) / 0.1) : ''),
      fast: ['snap', 'leap', 'lunging', 'rush', 'stalk', 'cut', 'wheel', 'bound', 'skid', 'shake', 'kick', 'barsRun', 'jawLeap', 'jawHold'].includes(s) || (s === 'blaze' && this.t > ASH.moves.blaze.tell - 0.1) || ((s === 'down' || s === 'stun') && this.t < 0.4),
      jolt: G.hitstop > 0 && this.flash > 0 ? 1.5 : 0,
    });
    if (this.links) this.drawChain(ctx, J);
    // the Feeding's bar floats over him with its draining timer
    if (this.check) drawCheckBar(ctx, this.check, J.head, 60);
  }
}

// Stagger and breakable parts, the same for every gate boss.
//
// Only a hit that is aimed at a part wears it down. Two things have to be true when it lands: the hunter
// is on that part's side of the boss (the boss's partFor), and the cursor is on the part. The part can be
// high above the floor, so straight below it counts too: aiming at a head from behind it would
// otherwise mean swinging away from the boss.

// full: how much Stagger puts a boss down. tough: how many times its listed health a part has.
// near: how far from a part the cursor may be, unless the boss says otherwise. seen: how close the hunter
// has to be for the part he is aiming at to be marked.
// light, heavy: how much of a hit a part takes from a light attack or a skill, and from a heavy attack.
// jar: how long a break holds a boss up, and gap: how long after that until its next set.
// first: how many times as fast parts wear down in the tutorial fight (his first Ashfang, before any win), so that a
// new player breaks the fang and finds out that a broken part can teach a skill (the user, 2026-12-05).
const PARTS = { full: 200, tough: 5, near: 36, seen: 230, jar: 1, gap: 0.45, light: 0.4, heavy: 0.8, first: 3 };
PARTS.lightChain = PARTS.light / LIGHT_K;   // (a chain light hits for less since v0.51.0, but wears a part down as much as before)
const tutorialFight = b => !!b && b.type === 'ashfang' && G.save.clears === 0 && !G.again && !G.watch && !G.trial && !G.lab && !G.yard;

const partShare = b => (b.down ? 1 : G.player.kind === 'smash' ? PARTS.heavy : chainLight(G.player.atk) ? PARTS.lightChain : PARTS.light);
const bossParts = list => Object.fromEntries(Object.entries(list).map(([k, hp]) => [k, { hp: hp * PARTS.tough, max: hp * PARTS.tough, broken: false, lit: 0 }]));

// Whether the cursor is on a part, or anywhere between it and the floor under it.
function onPart(b, name) {
  const m = G.player.aimPt, p = b.rig.J && b.partAt(name);
  if (!m || !p) return false;
  const mx = scrX(m.x, m.y), my = scrY(m.x, m.y), x = scrX(p.x, p.y), lo = scrY(p.x, p.y, 0), hi = scrY(p.x, p.y, Math.max(0, p.u || 0));
  return Math.hypot(mx - x, my - clamp(my, hi, lo)) <= (p.r || PARTS.near);
}
// The part the hunter is aiming at and could wear down, or null.
function aimedPart(b) {
  const P = G.player, name = b.parts && b.partFor && !P.dead ? b.partFor(P) : null;
  return name && !b.parts[name].broken && onPart(b, name) ? name : null;
}
// (both ways of wearing a part down add what he has learned in Sunder)
// One of the hunter's hits. name: the part it would wear down. v: by how much. echo: a hit that comes
// from one of his others, so it isn't aimed at anything.
function chipPart(b, name, v, echo) {
  const part = b.parts[name];
  if (!part || part.broken || echo || !onPart(b, name)) return false;
  wearPart(b, name, v);
  return true;
}
function wearPart(b, name, v) {
  const part = b.parts[name], p = b.partAt(name);
  v *= sunderK() * sentenceK(b, name) * (tutorialFight(b) ? PARTS.first : 1) * (hasMem('breaker') ? MEM.breaker.k : 1);   // (Bonebreaker; Sentence)
  part.hp -= v; part.lit = G.simTime + 0.16;
  if (part.hp <= 0) { b.breakPart(name); jarBoss(b); return; }
  // chips fly off it, and it rings
  FX.bitBurst(p.x, p.y, Math.max(8, p.u || 0), v > part.max * 0.02 ? 7 : 3, { speed: 210, up: 230, life: 0.45, cols: PART_CHIPS });
  Sfx.play('chip', 1 - part.hp / part.max);
}
// A part breaking cuts off whatever its boss is doing, and the rest of that set. It isn't a knockdown:
// the boss reels for a moment, and goes on to its next set. Nothing staged can be cut off, and neither can
// anything it does from the air, from out of sight, or while it is already down.
function jarBoss(b) {
  if (b.hp <= 0 || b.dead || b.down || b.staged || b.hidden || b.clash || b.check || (b.z || 0) > 40 || !b.jar) return false;
  if (b.jar() === false) return false;
  FX.ring(b.x, b.y, 24, 180, '#ffffff', 0.3, 6);
  FX.dust(b.x, b.y, 10, b.ang + Math.PI, { speed: 260, size: 11, life: 0.7 });
  return true;
}
// How far it has been thrown back by now, each step: hard at first, and over in a third of a second.
function jarBack(b, dt, far = 60) {
  const q = clamp(1 - b.t / 0.34, 0, 1), v = far * 2 / 0.34 * q;
  b.x -= Math.cos(b.ang) * v * dt; b.y -= Math.sin(b.ang) * v * dt;
  if (b.z > 0) b.z = Math.max(0, b.z - 420 * dt);
}
// And then on to the next set.
function jarDone(b) { b.queue = []; b.endMove(); b.gapT = PARTS.gap; }
// A part that was just hit shakes a little (the user asked for this rather than a flash): how far, in pixels, now.
function partShake(part, px = 2) { const k = clamp((part.lit - G.simTime) / 0.16, 0, 1); return k ? Math.round(Math.sin(G.simTime * 95) * px * k) : 0; }
const PART_CHIPS = ['#fff6d0', '#d8a84a', '#5a3c1a'];

// ---------------------------------------------------------------- counters
// Whether a boss is showing its blue flash now: the same test each boss's own takeHit makes (and the yard's post).
const BLUE_NOW = {
  ashfang: b => b.state === 'lunge',
  bell: b => b.state === 'strike' && !!b.S && !!b.S.blue,
  vael: b => b.state === 'swing' && !!b.S && !!b.S.blue,
  matron: b => b.state === 'lunge' || (b.state === 'dart' && b.t < 0.14),
  thole: b => b.state === 'move' && !!b.M && !!b.M.blue && b.body.t < b.M.blue,
  chiyo: b => !!b.blueNow, eschar: b => !!b.blueNow,
  post: b => !!(b.mv && b.mv.k === 'swing' && b.mv.blue && b.mv.t >= b.mv.tell - YARD.swing.blue && b.mv.t < b.mv.tell),
};
const bossBlue = b => !!(b && !b.dead && BLUE_NOW[b.type] && BLUE_NOW[b.type](b));
// A counter is judged when he starts it (the user, 2026-12-04: "sometimes i use my counter when the boss is charging its
// blue move but it never works"): a move that can counter, started while the flash is on, still counters if it lands
// within COUNTER_LATE seconds, even if the flash has ended by then. Rising Fang takes about 0.2 s to land.
const COUNTER_LATE = 0.35;
// How far round from his front a counter may land, in radians either side (plan 21: it was 1.2-1.3, which decided too
// many counters that were timed right; now anything but his back)
const COUNTER_ARC = 2.0;
// (Read, a Phantom talent: each counter landed in the fight gives longer)
const readK = () => (tal('read') ? Math.min(TN.read.most, TN.read.k * ((G.run && G.run.counters) || 0)) : 0);
const lateCounter = (b, opts) => !!opts.counter && opts.ctrOf === b && G.simTime - opts.ctrAt <= COUNTER_LATE * assistWin() + readK() && !b.down && !b.staged;

// Four small corners round the part he is aiming at.
function drawAimedPart(g) {
  const b = G.boss, P = G.player;
  if (!b || !b.parts || G.sub !== 'play' || G.lockInput || b.dead || b.hidden || b.staged || b.clash || ['intro', 'corpse', 'dying'].includes(b.state) || (b.z || 0) > 70 || dist(P, b) - b.r > PARTS.seen) return;
  const name = aimedPart(b);
  if (!name) return;
  const p = b.partAt(name), L = PixLayer.begin(g), shake = partShake(b.parts[name], 2), X = Math.round(scrX(p.x, p.y) * ART_S) + shake, Y = Math.round(scrY(p.x, p.y, Math.max(0, p.u || 0)) * ART_S), r = 10;
  for (const [d, col] of [[1, packRGB(12, 8, 6)], [0, shake ? packRGB(255, 222, 140) : packRGB(232, 190, 96)]]) for (const i of [-1, 1]) for (const j of [-1, 1]) {
    const x = X + i * r, y = Y + j * r;
    for (let n = 0; n < 4; n++) { L.dot(x - i * n, y + d, col); L.dot(x, y - j * n + d, col); }
  }
  L.end();
}

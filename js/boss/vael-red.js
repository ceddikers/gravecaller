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

const VaelRed = {
  init(b) {
    b.red = true;
    b.maxHp = b.hp = Math.round(VAEL.hp * RED.bossHp);
    b.barName = 'VAEL, THE RED OATH';
    b.kept = [];
  },
  might: b => (b.red ? RED.bossDmg : 1),
  tint: b => (b.red ? VAEL_RED.tint : null),
  light: () => [255, 96, 80],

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

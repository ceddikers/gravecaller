'use strict';
// What Vorn's gear and skills do in a fight, and how they look (the numbers and words are in data/vorn.js). Loaded
// after the jobs, so each hook here wraps the one the game already has.
//   Moonless           heavy attacks hit harder on an enemy's back; its heavy is One Line, through your shadow
//   Moonlit Coat       after a perfect dodge, skills cost no mana for a few seconds
//   Blood Moon Shard   below half health, every hit deals more
//   Moonline           through your shadow toward the cursor, cutting everything between
//   Four Swords        four shadow swords cut all the way round you, twice

const VORN_FX = {
  shade: ['#05030a', '#140a18', '#3a1424', '#ff3a4a'],
  slash: ['#05030a', '#2a0a14', '#ff3a4a', '#ffd8d8'],
};

{
  const P0 = Player.prototype;
  const resetGear0 = P0.resetGear, gearDmg0 = P0.gearDmg, gearDodge0 = P0.gearDodge, gearSkill0 = P0.gearSkill, gearReady0 = P0.gearReady, doHit0 = P0.doHit, useSkill0 = P0.useSkill, start0 = P0.startAttack;

  Object.assign(P0, {
    resetGear() {
      resetGear0.call(this);
      this.vcoatAt = 0; this.vcoatT = 0;
    },
    gearDmg(e) {
      let k = gearDmg0.call(this, e);
      if (wears('moonless') && this.kind === 'smash' && this.sideOf(e) === 'back') k *= GEAR.moonless.k;
      if (wears('bloodmoon') && this.hp < this.maxHp * GEAR.bloodmoon.below) k *= GEAR.bloodmoon.k;
      return k;
    },
    gearDodge(src) {
      gearDodge0.call(this, src);
      if (wears('vcoat') && G.simTime >= (this.vcoatAt || 0)) {
        this.vcoatAt = G.simTime + GEAR.vcoat.cd; this.vcoatT = G.simTime + GEAR.vcoat.time;
        FX.ring(this.x, this.y, 10, 90, VORN_COL, 0.4, 6);
        FX.bitBurst(this.x, this.y, 40, 12, { speed: 200, up: 180, life: 0.7, cols: VORN_FX.shade });
        Sfx.play('dmPop');
      }
    },
    gearSkill(cost) {
      const c = gearSkill0.call(this, cost);
      return wears('vcoat') && G.simTime < (this.vcoatT || 0) ? 0 : c;
    },
    gearReady(id) {
      if (id === 'vcoat') return G.simTime < (this.vcoatT || 0) ? 1 : clamp(1 - ((this.vcoatAt || 0) - G.simTime) / GEAR.vcoat.cd, 0, 1);
      if (id === 'bloodmoon') return this.hp < this.maxHp * GEAR.bloodmoon.below ? 1 : 0;
      return gearReady0.call(this, id);
    },
    // One Line and Moonline: untouchable from the start until a little after he comes out
    startAttack(a, kind, moving) {
      start0.call(this, a, kind, moving);
      if (a.safe) {
        this.iframes = Math.max(this.iframes || 0, (a.wind + (a.hold || 0) + a.active) / (this.aspd || 1) + a.safe);
        this.vornSink();
      }
    },
    doHit(a) {
      doHit0.call(this, a);
      if (a.safe) this.vornRise(a);
      if (a === FOURSW) this.fourSwords(a);
    },
    useSkill(slot, moving) {
      const id = G.save.loadout[slot];
      if (id !== 'moonline' && id !== 'foursword') { useSkill0.call(this, slot, moving); return; }
      const S = SKILLS[id];
      if (!S || !ownsSkill(G.save, id) || this.cd[id] > 0) return;
      if (this.mp < this.gearSkill(S.cost) && !this.sunReady()) { Sfx.play('deny'); return; }
      this.mp -= this.gearSkill(S.cost);
      if (G.run) (G.run.skillN = G.run.skillN || {})[id] = (G.run.skillN[id] || 0) + 1;
      this.cd[id] = S.cd;
      this.bondSkill();
      this.gest = null; this.brakeT = 0; this.skidT = 0;
      if (id === 'moonline') { this.startAttack(MOONLINE, 'skill', true); Sfx.play('dmSink', 0.8); }
      else { this.startAttack(FOURSW, 'skill', moving); Sfx.play('dmDraw', 0.6); }
    },

    // into his shadow: it pools under him and he goes dark
    vornSink() {
      FX.ring(this.x, this.y, 30, 6, '#14060c', 0.3, 10);
      FX.bitBurst(this.x, this.y, 10, 12, { speed: 140, up: 60, life: 0.5, cols: VORN_FX.shade });
      Sfx.play('dmSink', 0.6);
    },
    // and out on the far side: black flame where he comes up, a thin red line back along the way he went
    vornRise(a) {
      const c = Math.cos(this.atkAng), n = Math.sin(this.atkAng), L = (a.move || 300) * 0.9;
      FX.cut(this.x - c * L * 0.5, this.y - n * L * 0.5, 30, Math.atan2(n * TILT, c), L, 3, { c: VORN_FX.slash[2], dark: VORN_FX.slash[0], life: 0.4 });
      FX.ring(this.x, this.y, 8, 70, VORN_COL, 0.35, 6);
      for (let i = 0; i < 6; i++) FX.flame(this.x + rand(-14, 14), this.y + rand(-8, 8), { h: 26, w: 8, life: 0.5, cols: VORN_FX.shade });
      Sfx.play('dmRise', 0.7);
    },
    // Four Swords: the shadow swords' second turn round him, a moment after the first
    fourSwords(a) {
      for (let i = 0; i < 4; i++) { const q = this.atkAng + i * Math.PI / 2; FX.cut(this.x + Math.cos(q) * 90, this.y + Math.sin(q) * 90, 34, Math.atan2(Math.sin(q + 1.57) * TILT, Math.cos(q + 1.57)), 150, 3, { c: VORN_FX.slash[2], dark: VORN_FX.slash[0], life: 0.3 }); }
      Sfx.play('dmSpin', 0.7);
      const me = this, x = this.x, y = this.y;
      G.projectiles.push({
        team: 'none', dead: false, t: 0, x, y, z: 0,
        update(dt) {
          this.t += dt;
          if (this.t < a.again) return;
          this.dead = true;
          if (me.dead) return;
          const shape = Shape.circle(me.x, me.y, a.range), dmg = me.atkP * a.mult * (me.skillP || 1);
          for (const e of [...G.enemies]) if (!e.dead && e.team !== 'ally' && e.takeHit && Shape.hits(shape, e)) me.strike(e, dmg, a, true);
          for (let i = 0; i < 4; i++) { const q = me.atkAng + Math.PI / 4 + i * Math.PI / 2; FX.cut(me.x + Math.cos(q) * 90, me.y + Math.sin(q) * 90, 34, Math.atan2(Math.sin(q + 1.57) * TILT, Math.cos(q + 1.57)), 150, 3, { c: VORN_FX.slash[3], dark: VORN_FX.slash[0], life: 0.3 }); }
          Sfx.play('dmSpin', 0.8);
        },
        draw() {},
      });
    },
  });
}

// ---------------------------------------------------------------- learning the skills

{
  // a snapped tip teaches Moonline, a broken back arm Four Swords (once each, never in a trial)
  const brk0 = Vorn.prototype.breakPart;
  Vorn.prototype.breakPart = function (name) {
    brk0.call(this, name);
    if (G.trial) return;
    if (name === 'tip' && !G.save.vornLine) { G.save.vornLine = true; learned('moonline', 'LINK SKILL ACQUIRED'); writeSave(); }
    if (name === 'arm' && !G.save.vornFour) { G.save.vornFour = true; learned('foursword', 'LINK SKILL ACQUIRED'); writeSave(); }
  };
}

// ---------------------------------------------------------------- looks

// Moonless: his black sword, long and thin with a slight swell before the point, a plain bar guard, and a red edge
BLADES.moonless = {
  half: [[0, 1, 1], [0.04, 1.2, 1.2], [0.06, 4, 4], [0.085, 1.4, 1.4], [0.5, 1.6, 1.3], [0.82, 1.8, 1.2], [0.94, 1.2, 0.7], [1, 0.1, 0.1]], core: [0.1, 0.8],
  tint: { steel: ['#030205', '#0c0a10', '#26222e', '#ff8a8a'], guard: ['#050406', '#1a1820', '#5a5464'], grip: '#14080c', soul: ['#2a0408', '#a01224', '#ff3a4a'], edgeGlow: '#ff3a4a' },
  slash: VORN_FX.slash, smear: ['#3a0a14', '#ff3a4a', '#ffd8d8'],
};
// Moonlit Coat: a long black coat with a red lining, plain dark fittings
COATS.vcoat = {
  iron: ['#030204', '#0a080c', '#16121a', '#262030', '#6a5a74', '#e8dcef'],
  coat: ['#040305', '#0a080c', '#141018', '#201a26', '#3e3448'], lining: ['#3a0610', '#8c1424'],
};
{
  const C = COATS.vcoat, k = C.iron;
  Object.assign(C, { trim: [k[2], k[3]], leather: [k[0], k[2]], belt: k[0], buckle: k[4], legs: [k[0], k[1], k[2]], boots: [k[0], k[2], k[4]], plate: [k[1], k[2], k[3], k[4]] });
}
SETS.mourn.vcoat = { coat: ['#050406', '#0c0a0e', '#18141c', '#262030', '#463c52'], lining: ['#3a0610', '#8c1424'], hood: ['#060508', '#100c12', '#1c1820', '#2e2836'], iron: COATS.vcoat.iron, strap: ['#14080c', '#5a1420'], belt: '#0a0608' };
SETS.gloam.vcoat = { iron: COATS.vcoat.iron, coat: COATS.vcoat.coat, lining: COATS.vcoat.lining };

// the finisher and the skills borrow Severance's through-cut and the spin's pose, in his colours
Object.assign(AP, { ONELINE: AP.SEVER, MOONLINE: AP.SEVER, FOURSW: AP.BWING || AP.REAP });
Object.assign(SLASHES, {
  ONELINE: { ...(SLASHES.SEVER || SLASHES.HEAVY), cols: VORN_FX.slash },
  MOONLINE: { ...(SLASHES.SEVER || SLASHES.HEAVY), cols: VORN_FX.slash },
  FOURSW: { ...SLASHES.BWING, cols: VORN_FX.slash },
});

// ---------------------------------------------------------------- icons
Object.assign(ICON_PAL, { j: '#ff3a4a', J: '#8c1424', z: '#26222e', Z: '#0c0a10' });
Object.assign(ICONS, {
  moonline: [
    '................', '..............j.', '.............jj.', '............jJ..', '...........jJ...', '..........jJ....', '.........jJ.....', '........jJ......',
    '.......jJ.......', '......jJ........', '.....jJ.........', '....jJ..........', '.Z.jJ...........', 'ZZZZ............', '.ZZ.............', '................',
  ],
  foursword: [
    '.......j........', '.......j........', '.......J........', '..j....z....j...', '...J..ZzZ..J....', '....ZZZ.ZZZ.....', '..jJzZ...ZzJj...', '.....Z...Z......',
    '....ZZZ.ZZZ.....', '...J..ZzZ..J....', '..j....z....j...', '.......J........', '.......j........', '.......j........', '................', '................',
  ],
  iMoonless: [
    '...............j', '..............jz', '.............jz.', '............jz..', '...........jz...', '..........jz....', '.........jz.....', '........jz......',
    '.......jz.......', '......jz........', '...Z.jz.........', '....ZZ..........', '....ZZ..........', '...Z..Z.........', '..J.............', '.J..............',
  ],
  iVcoat: [
    '....ZZZ..ZZZ....', '...ZzzzZZzzzZ...', '..ZzzzzJJzzzzZ..', '.ZzzzzzJJzzzzzZ.', '.ZzzzzzJJzzzzzZ.', '.ZzzzzzJJzzzzzZ.', '.ZzzzzzjjzzzzzZ.', '.ZzzzzzJJzzzzzZ.',
    '.ZzzzzzJJzzzzzZ.', '.ZzzzzZ..ZzzzzZ.', '.ZzzzzZ..ZzzzzZ.', 'ZzzzzzZ..ZzzzzzZ', 'ZJzzzZ....ZzzzJZ', 'ZJzzZ......ZzzJZ', 'ZZZZ........ZZZZ', '................',
  ],
  iBloodmoon: [
    '................', '.....JJJJJJ.....', '...JJjjjjjjJJ...', '..JjjjjjjJjjjJ..', '..JjjJjjjjjjjJ..', '.JjjjjjjjjjjjjJ.', '.JjjjjjjjjJjjjJ.', '.JjjjjjjjjjjjjJ.',
    '.JjjJjjjjjjjjjJ.', '.JjjjjjjjjjjjjJ.', '..JjjjjjjjjjjJ..', '..JjjjjJjjjjjJ..', '...JJjjjjjjJJ...', '.....JJJJJJ.....', '................', '................',
  ],
});

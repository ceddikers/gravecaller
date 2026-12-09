'use strict';
// What the Archmage gives (docs/plan/18; the user, 2026-12-07: "gear is fine", and no Arise or shadow, since he is a
// rank-up): his keepsake (the staff's stone), the two parts he can lose, and three pieces made from them.
//   Rimewrit           a pale blade; heavy attacks deal more to an enemy that is down. Its heavy is Written Line:
//                      a long cut straight ahead that freezes the floor along it
//   Reader's Mantle    every few seconds, a ward of ice takes some of the next blow
//   The Seal-Stone     perfect dodges give back mana
// Loaded after the jobs, so each hook here wraps the one the game already has (like jobs/vorn.js).

const MAGE_COL = '#9fd0ff';
const MAGE_FX = { slash: ['#060a14', '#2a5a9a', '#9fd0ff', '#f0faff'], ice: ['#f0faff', '#9fd0ff', '#2a5a9a'] };

Object.assign(GEAR, {
  rimewrit: { k: 1.25 },
  mantle: { k: 0.6, cd: 9 },
  sealstone: { mp: 12 },
});
WFIN.rimewrit = { id: 'WRITLINE', name: 'WRITTEN LINE', wind: 0.2, hold: 0.08, active: 0.1, rec: 0.46, range: 300, span: 0.3, mult: 6.6, stagger: 26, kb: 220, tier: 4, step: 30, wfin: 'rimewrit' };

Object.assign(MATS, {
  mgStone: { name: 'Staff Stone', icon: 'mCrystal', boss: 'mage' },
  mgPage: { name: 'Torn Page', icon: 'mPage', part: ['mage', 'book'], says: 'book' },
  mgShard: { name: 'Crown Shard', icon: 'mShardC', part: ['mage', 'crown'], says: 'crown' },
});
Object.assign(ITEMS, {
  rimewrit: {
    name: 'Rimewrit', slot: 'weapon', col: MAGE_COL, icon: 'iRimewrit', cost: { salt: 380, mgStone: 1, mgShard: 1 },
    say: () => `Heavy attacks deal ${pctOf(GEAR.rimewrit.k - 1)} more damage to an enemy that is down.`,
    fin: () => `A long cut straight ahead, ${meters(WFIN.rimewrit.range)}, that freezes the floor along it.`,
  },
  mantle: {
    name: "Reader's Mantle", slot: 'armour', col: MAGE_COL, icon: 'iMantle', cost: { salt: 380, mgStone: 1, mgPage: 1 },
    say: () => `Every ${GEAR.mantle.cd} s, a ward of ice takes ${pctOf(1 - GEAR.mantle.k)} of the next blow.`,
  },
  sealstone: {
    name: 'The Seal-Stone', slot: 'charm', col: MAGE_COL, icon: 'iSealstone', cost: { salt: 300, mgStone: 1, mgShard: 1 },
    say: () => `A perfect dodge gives back ${GEAR.sealstone.mp} mana.`,
  },
});

// ---------------------------------------------------------------- what they do
{
  const P0 = Player.prototype;
  const resetGear0 = P0.resetGear, gearDmg0 = P0.gearDmg, gearDodge0 = P0.gearDodge, gearGuard0 = P0.gearGuard, gearReady0 = P0.gearReady, doHit0 = P0.doHit;
  Object.assign(P0, {
    resetGear() { resetGear0.call(this); this.mantleAt = 0; },
    gearDmg(e) {
      let k = gearDmg0.call(this, e);
      if (wears('rimewrit') && this.kind === 'smash' && e && e.down) k *= GEAR.rimewrit.k;
      return k;
    },
    gearDodge(src) {
      gearDodge0.call(this, src);
      if (wears('sealstone')) { this.mp = Math.min(this.maxMp, this.mp + GEAR.sealstone.mp); FX.ring(this.x, this.y, 10, 70, MAGE_COL, 0.35, 5); Sfx.play('sealMana'); }
    },
    gearGuard(dmg, src, opts) {
      const out = gearGuard0.call(this, dmg, src, opts);
      if (wears('mantle') && !opts.hazard && out.dmg > 0 && G.simTime >= (this.mantleAt || 0)) {
        this.mantleAt = G.simTime + GEAR.mantle.cd; out.dmg *= GEAR.mantle.k;
        FX.ring(this.x, this.y, 60, 22, MAGE_COL, 0.3, 7); FX.bitBurst(this.x, this.y, 50, 14, { speed: 240, up: 160, cols: MAGE_FX.ice }); Sfx.play('sealShatter');
      }
      return out;
    },
    gearReady(id) {
      if (id === 'mantle') return clamp(1 - ((this.mantleAt || 0) - G.simTime) / GEAR.mantle.cd, 0, 1);
      return gearReady0.call(this, id);
    },
    // Written Line: the floor freezes along the cut
    doHit(a) {
      doHit0.call(this, a);
      if (a.wfin !== 'rimewrit') return;
      const c = Math.cos(this.atkAng), n = Math.sin(this.atkAng);
      for (let i = 1; i <= 8; i++) { const d = i * a.range / 8; FX.bitBurst(this.x + c * d, this.y + n * d, 6, 4, { speed: 90, up: 120, life: 0.6, cols: MAGE_FX.ice }); }
      FX.ring(this.x + c * a.range, this.y + n * a.range, 10, 60, MAGE_COL, 0.4, 6);
      Sfx.play('sealIce');
    },
  });
}

// ---------------------------------------------------------------- looks
// Rimewrit: a long straight blade of pale steel, frost along its fuller, a ring guard set with a chip of the stone
BLADES.rimewrit = {
  half: [[0, 1, 1], [0.04, 1.3, 1.3], [0.06, 3.4, 3.4], [0.09, 1.5, 1.5], [0.6, 1.5, 1.4], [0.9, 1.2, 1], [1, 0.1, 0.1]], core: [0.12, 0.85],
  tint: { steel: ['#1a2230', '#5a6a80', '#b8c8dc', '#f0faff'], guard: ['#0a1020', '#2a3a5a', '#6a86b0'], grip: '#141a26', soul: ['#0a1a34', '#2a6ab0', '#9fd0ff'], edgeGlow: '#9fd0ff' },
  slash: MAGE_FX.slash, smear: ['#0a1a34', '#9fd0ff', '#f0faff'],
};
// Reader's Mantle: a heavy grey-blue scholar's coat, deep blue lining, pale iron clasps
COATS.mantle = {
  iron: ['#05070c', '#101622', '#1c2636', '#2c3a50', '#7a8ca6', '#e6eef8'],
  coat: ['#06080e', '#0e1420', '#182234', '#243248', '#3e5270'], lining: ['#0a1a34', '#2a5a9a'],
};
{
  const C = COATS.mantle, k = C.iron;
  Object.assign(C, { trim: [k[2], k[3]], leather: [k[0], k[2]], belt: k[0], buckle: k[4], legs: [k[0], k[1], k[2]], boots: [k[0], k[2], k[4]], plate: [k[1], k[2], k[3], k[4]] });
}
if (typeof SETS !== 'undefined') {
  if (SETS.mourn) SETS.mourn.mantle = { coat: ['#06080e', '#0c121c', '#16202e', '#223044', '#3a4e6a'], lining: ['#0a1a34', '#2a5a9a'], hood: ['#05070c', '#0c121c', '#16202e', '#26344a'], iron: COATS.mantle.iron, strap: ['#0a1020', '#2a4a7a'], belt: '#06080e' };
  if (SETS.gloam) SETS.gloam.mantle = { iron: COATS.mantle.iron, coat: COATS.mantle.coat, lining: COATS.mantle.lining };
}
// the finisher borrows a heavy thrust's pose and cut, in his colours
if (typeof AP !== 'undefined') AP.WRITLINE = AP.SEVER || AP.HEAVY;
if (typeof SLASHES !== 'undefined') SLASHES.WRITLINE = { ...(SLASHES.SEVER || SLASHES.HEAVY), cols: MAGE_FX.slash };

// ---------------------------------------------------------------- icons (the game's own palette: ui/icons.js)
Object.assign(ICONS, {
  mPage: [
    '................', '...eeeeeeee.....', '...ewwwwwwwe....', '...ewEEEEwwe....', '...ewwwwwwwe....', '...ewEEEEEwe....', '...ewwwwwwwe....', '...ewEEEwwwe....',
    '...ewwwwwwwe....', '...ewEEEEEwe....', '...ewwwwwwwe....', '...ewwwwwe......', '...eeeeeee......', '................', '................', '................',
  ],
  mShardC: [
    '................', '........w.......', '.......wc.......', '.......cc.......', '......wcb.......', '......ccb.......', '.....wccbd......', '.....ccbbd......',
    '.....cbbdd......', '......bbd.......', '......bdd.......', '.......d........', '................', '................', '................', '................',
  ],
  iRimewrit: [
    '...............w', '..............wc', '.............wc.', '............wc..', '...........wc...', '..........wc....', '.........wc.....', '........wc......',
    '.......wc.......', '......wc........', '..b..wc.........', '...bbc..........', '...bb...........', '..b..b..........', '.S..............', 'S...............',
  ],
  iMantle: [
    '....nnn..nnn....', '...nSSSnnSSSn...', '..nSSSSbbSSSSn..', '.nSSSSSbbSSSSSn.', '.nSSSSSbbSSSSSn.', '.nSSSSSssSSSSSn.', '.nSSSSScsSSSSSn.', '.nSSSSSbbSSSSSn.',
    '.nSSSSSbbSSSSSn.', '.nSSSSn..nSSSSn.', '.nSSSSn..nSSSSn.', 'nSSSSSn..nSSSSSn', 'nbSSSn....nSSSbn', 'nbSSn......nSSbn', 'nnnn........nnnn', '................',
  ],
  iSealstone: [
    '................', '......dddd......', '....ddbbbbdd....', '...dbbccccbbd...', '...dbcwwccbbd...', '..dbcwccccbbbd..', '..dbccccccbbbd..', '..dbccccccbbbd..',
    '..dbbccccbbbbd..', '...dbbbbbbbbd...', '...ddbbbbbbdd...', '....ddddddd.....', '......SSS.......', '.....S...S......', '......SSS.......', '................',
  ],
});

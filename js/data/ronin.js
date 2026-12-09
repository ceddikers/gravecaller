'use strict';
// What the Ronin General gives (docs/plan/19 sections 8 and 12): his keepsake and his four parts, the four pieces made
// from them (one part each), the hat worn on the back, and the two skills his broken parts teach. What these do in a
// fight, and how they look, is in jobs/ronin.js (loaded last, so it can wrap the Player's hooks); this file only has the
// numbers and the words, so that a save loads with them known. He is a B-rank boss, so everyone who meets him has a job:
// the brush is the Gloamblade's sword and the ink scythe the Mourncaller's (ITEMS[id].job; data/gear.js jobFits).
//
//   part      material      piece
//   gourd     Ink Gourd     The Wet Brush (Gloamblade weapon)
//   arm       Living Ink    The Ink Scythe (Mourncaller weapon), and teaches Thorn Stroke
//   tails     Coat Silk     The Ink Coat (armour), and the Straw Hat for the back (once)
//   binding   Bound Cloth   The Red Seal (charm), and teaches Seal
// (Coat Silk, not "Black Silk": that is already the name of the Gloamblade's Widow's Needle heavy attack)

// rnbrush: a heavy attack that hits leaves wet ink on the enemy for time seconds; light attacks on an inked enemy deal k.
// rnscythe: the same ink; every hit on an inked enemy (skills too) deals k.
// rncoat: when an enemy hits him, ink bursts off the coat: everything within r takes k x attack and stagger. At most every cd s.
// rnseal: every every-th hit he lands on the same enemy bursts as ink for k x attack more.
Object.assign(GEAR, {
  rnbrush: { time: 4, k: 1.2 },
  rnscythe: { time: 4, k: 1.12 },
  rncoat: { r: 140, k: 1.5, stagger: 6, cd: 6 },
  rnseal: { every: 5, k: 2 },
});
// Each weapon's heavy attack after four light attacks: the cut is written on the floor as wet ink, and wait seconds
// later the stroke stands up as thorns, hitting everything on it for burst x attack and inking it.
//   the Gloamblade's (and the plain hunter's): one long cut straight ahead, the stroke a line
//   the Mourncaller's: a wide low sweep, the stroke a crescent
const RN_STROKE = { wait: 0.5, burst: 2.4, stagger: 12, w: 70 };
WFIN.rnbrush = { id: 'RNLINE', name: 'STANDING STROKE', wind: 0.16, hold: 0.05, active: 0.1, rec: 0.5, span: 0.45, range: 280, mult: 5.6, stagger: 20, kb: 120, tier: 4, step: 30, wfin: 'rnbrush', rnInk: 'line' };
WFIN.rnscythe = { id: 'RNCRES', name: 'INK CRESCENT', wind: 0.2, hold: 0.05, active: 0.1, rec: 0.55, span: 2.6, range: 185, mult: 5, stagger: 18, kb: 160, tier: 4, step: 20, wfin: 'rnscythe', rnInk: 'arc' };

Object.assign(MATS, {
  rnStone: { name: 'Ink Stone', icon: 'mInkstone', boss: 'ronin' },
  rnGourd: { name: 'Ink Gourd', icon: 'mGourd', part: ['ronin', 'gourd'], says: 'ink gourd' },
  rnInk: { name: 'Living Ink', icon: 'mLivink', part: ['ronin', 'arm'], says: 'inked arm' },
  rnSilk: { name: 'Coat Silk', icon: 'mCoatsilk', part: ['ronin', 'tails'], says: 'coat tails' },
  rnCloth: { name: 'Bound Cloth', icon: 'mBound', part: ['ronin', 'binding'], says: 'sword binding',
    how: "Cut all four cords while his seal comes down. While he is down under it, break his sword's binding, then win." },
});
// (the salt one run through his gate can give, like the gates before it; the gate's own file may set it first)
if (RUN_SALT.temple === undefined) RUN_SALT.temple = 260;

const RONIN_COL = '#e0553a';
Object.assign(ITEMS, {
  rnbrush: {
    name: 'The Wet Brush', slot: 'weapon', job: 'gloam', col: RONIN_COL, icon: 'iRnbrush', cost: { salt: 400, rnStone: 1, rnGourd: 1 },
    say: () => `Gloamblade only. A heavy attack that hits leaves wet ink on the enemy for ${GEAR.rnbrush.time} s. Your light attacks deal ${pctOf(GEAR.rnbrush.k - 1)} more damage to an inked enemy.`,
    fin: p => `One long cut straight ahead, ${meters(FIN.gloam.rnbrush.range)}, written on the floor as wet ink. ${RN_STROKE.wait} s later the stroke stands up as thorns: ${p.atkP} attack × ${RN_STROKE.burst} = ${Math.round(p.atkP * RN_STROKE.burst)} to everything on it, and it is inked.`,
  },
  rnscythe: {
    name: 'The Ink Scythe', slot: 'weapon', job: 'mourn', col: RONIN_COL, icon: 'iRnscythe', cost: { salt: 400, rnStone: 1, rnInk: 1 },
    say: () => `Mourncaller only. A heavy attack that hits leaves wet ink on the enemy for ${GEAR.rnscythe.time} s. All your hits deal ${pctOf(GEAR.rnscythe.k - 1)} more damage to an inked enemy, skills too.`,
    fin: p => `A wide low sweep, ${meters(FIN.mourn.rnscythe.range)}, its curve written on the floor as wet ink. ${RN_STROKE.wait} s later the curve stands up as thorns: ${p.atkP} attack × ${RN_STROKE.burst} = ${Math.round(p.atkP * RN_STROKE.burst)} to everything on it, and it is inked.`,
  },
  rncoat: {
    name: 'The Ink Coat', slot: 'armour', col: RONIN_COL, icon: 'iRncoat', cost: { salt: 400, rnStone: 1, rnSilk: 1 },
    say: p => `When an enemy hits you, ink bursts off the coat: everything within ${meters(GEAR.rncoat.r)} takes ${p.atkP} attack × ${GEAR.rncoat.k} = ${Math.round(p.atkP * GEAR.rncoat.k)} damage and ${GEAR.rncoat.stagger} Stagger. At most every ${GEAR.rncoat.cd} s.`,
  },
  rnseal: {
    name: 'The Red Seal', slot: 'charm', col: RONIN_COL, icon: 'iRnseal', cost: { salt: 320, rnCloth: 1 },
    say: p => `Every ${GEAR.rnseal.every}th hit you land on the same enemy bursts as ink: ${p.atkP} attack × ${GEAR.rnseal.k} = ${Math.round(p.atkP * GEAR.rnseal.k)} more damage.`,
  },
});

// ---------------------------------------------------------------- the skills his parts teach

// Seal (break the binding on his sword): a short stamping thrust. The first enemy it hits is sealed for life seconds:
// each of your next marks hits on it bursts as ink for burst x attack x skill power more.
const RNSEAL = { id: 'RNSEAL', wind: 0.12, hold: 0.04, active: 0.08, rec: 0.3, span: 0.6, range: 150, mult: 1.4, stagger: 10, kb: 80, tier: 2, step: 40, moveK: 0.4, cost: 20, cd: 9, marks: 3, burst: 1.6, life: 8 };
// Thorn Stroke (break his inked arm): a low rush toward the cursor, cutting everything on the way and writing a stroke
// along the floor behind you; wait seconds later the stroke stands up as thorns: burst x attack x skill power to
// everything on it (a lane w wide).
const RNTHORN = { id: 'RNTHORN', wind: 0.1, hold: 0.03, active: 0.12, rec: 0.32, range: 130, span: 0.6, mult: 2, stagger: 8, kb: 120, tier: 3, move: 300, hitAt: 1, through: true, lane: 90, moveK: 1, cost: 25, cd: 11, wait: 0.5, burst: 3, burstStagger: 16, w: 80 };

SKILLS.rnseal = {
  name: 'Seal', label: 'SEAL', owned: s => !!s.rnSealSkill, how: "Break the Ronin General's sword binding", cost: RNSEAL.cost, cd: RNSEAL.cd,
  line: `A short thrust that stamps a seal on the first enemy it hits. Your next ${RNSEAL.marks} hits on that enemy each burst as ink for more damage.`,
  say: p => [['DAMAGE', sum1(p, RNSEAL.mult)], ['EACH BURST', sum1(p, RNSEAL.burst)], ['BURSTS', `next ${RNSEAL.marks} hits on it, ${RNSEAL.life} s`], ['REACH', `${meters(RNSEAL.range)}`], ['MOVING', '40% speed']],
};
SKILLS.rnthorn = {
  name: 'Thorn Stroke', label: 'THORN STROKE', owned: s => !!s.rnThornSkill, how: "Break the Ronin General's inked arm", cost: RNTHORN.cost, cd: RNTHORN.cd,
  line: `Rush toward the cursor, cutting everything on the way and writing a stroke of ink behind you. ${RNTHORN.wait} s later the stroke stands up as thorns and hits everything on it.`,
  say: p => [['RUSH', sum1(p, RNTHORN.mult)], ['THORNS', sum1(p, RNTHORN.burst)], ['REACH', `${meters(RNTHORN.move)}`], ['STAGGER', `${RNTHORN.stagger}, then ${RNTHORN.burstStagger}`]],
};

// ---------------------------------------------------------------- the skills' versions (plan 17 section 4.3)
// Two more versions of each, opened by a socket on the Throne's SKILLS tab, like every boss skill's. What they do and
// how they look for each job: jobs/ronin.js.
//   Wide Seal       the seal is stamped on every enemy within r of the first one the thrust hits, each holding marks bursts
//   Held Seal       hits don't burst it; the next heavy attack on it bursts it once for k x attack x skill power and
//                   stagger, within life seconds
//   Crossed Thorns  a second stroke len long is written across the middle of the rush at a right angle; both stand up
//                   as thorns, each for mult x attack x skill power
//   Step Back       no rush: he steps move units straight back from the cursor (nothing can hurt him for safe seconds)
//                   and writes a stroke len long in front of him toward the cursor; wait seconds later it stands up as
//                   thorns for burst x attack x skill power
Object.assign(VER, {
  rnWide: { r: 120, marks: 2 },
  rnHeld: { k: 6, stagger: 14, life: 10 },
  rnCross: { mult: 2.2, len: 240 },
  rnBack: { move: 180, len: 320, burst: 4, wait: 0.4, safe: 0.3 },
});
MUTS.rnseal = [
  { id: 'A', name: 'Wide Seal', line: `The seal is stamped on every enemy within ${meters(VER.rnWide.r)} of the first one the thrust hits. Each seal holds ${VER.rnWide.marks} bursts instead of ${RNSEAL.marks}.`,
    say: () => [['WIDE SEAL', `${meters(VER.rnWide.r)}, ${VER.rnWide.marks} bursts each`]] },
  { id: 'B', name: 'Held Seal', line: `Your hits don't burst the seal. Your next heavy attack on that enemy bursts it once for ${VER.rnHeld.k}× attack and ${VER.rnHeld.stagger} Stagger (the ${RNSEAL.marks} bursts of the plain seal come to ${+(RNSEAL.marks * RNSEAL.burst).toFixed(1)}×). The seal waits ${VER.rnHeld.life} s.`,
    say: p => [['HELD BURST', `${hit1(p, VER.rnHeld.k)} (${VER.rnHeld.k}× attack)`]] },
];
MUTS.rnthorn = [
  { id: 'A', name: 'Crossed Thorns', line: `A second stroke, ${meters(VER.rnCross.len)} long, is written across the middle of the rush. Both strokes stand up as thorns, each for ${VER.rnCross.mult}× attack instead of ${RNTHORN.burst}×.`,
    say: p => [['EACH STROKE', `${hit1(p, VER.rnCross.mult)} (${VER.rnCross.mult}× attack)`]] },
  { id: 'B', name: 'Step Back', line: `No rush. You step ${meters(VER.rnBack.move)} straight back from the cursor, and nothing can hurt you for ${VER.rnBack.safe} s. A stroke ${meters(VER.rnBack.len)} long is written in front of you toward the cursor and stands up as thorns ${VER.rnBack.wait} s later.`,
    say: p => [['STEP BACK', `thorns ${hit1(p, VER.rnBack.burst)} (${VER.rnBack.burst}× attack)`]] },
];
// their sockets, in the skill book's last row (the Throne places them: jobs/ronin.js)
for (const n of [S_('sRnseal', 'rnseal', 'Seal', 0), S_('sRnthorn', 'rnthorn', 'Thorn Stroke', 0)]) {
  n.branch = 'skills'; BRANCHES.skills.nodes.push(n); TALENTS[n.id] = n; SOCKETS[n.skill] = n.id;
}

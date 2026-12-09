'use strict';
// What Vorn gives (docs/plan/15): his three parts and his keepsake, the three pieces made from them, Moonless's heavy
// attack, and the two skills his broken parts teach. What these do in a fight is in jobs/vorn.js (loaded last, so it
// can wrap the Player's hooks); this file only has the numbers and the words, so that a save loads with them known.

// moonless: how much more heavy attacks deal from behind an enemy (as player.js sideOf judges it).
// vcoat: after a perfect dodge his skills cost no mana for time seconds; at most every cd seconds.
// bloodmoon: below this share of his health, his hits deal k times as much.
Object.assign(GEAR, {
  moonless: { k: 1.25 },
  vcoat: { time: 3, cd: 8 },
  bloodmoon: { below: 0.5, k: 1.15 },
});
// One Line: he goes through his shadow and comes out on the far side, cutting everything on the way. Untouchable
// while he crosses.
WFIN.moonless = { id: 'ONELINE', name: 'ONE LINE', wind: 0.16, hold: 0.06, active: 0.12, rec: 0.44, range: 150, span: 0.6, mult: 7, stagger: 24, kb: 300, tier: 4, move: 380, hitAt: 1, through: true, lane: 110, wfin: 'moonless', safe: 0.5 };

Object.assign(MATS, {
  moonshard: { name: 'Moon Shard', icon: 'mCrystal', boss: 'demon' },
  vHorn: { name: 'Broken Horn', icon: 'mHorn', part: ['demon', 'horns'], says: 'horns' },
  vTip: { name: 'Snapped Tip', icon: 'mNotch', part: ['demon', 'tip'], says: 'sword tip' },
  vArm: { name: 'Back-Arm Bone', icon: 'mBone', part: ['demon', 'arm'], says: 'back arm' },
});
// (one part for each piece; the weapon and the coat take the keepsake)
const VORN_COL = '#ff3a4a';
Object.assign(ITEMS, {
  moonless: {
    name: 'Moonless', slot: 'weapon', col: VORN_COL, icon: 'iMoonless', cost: { salt: 340, moonsand: 6, moonshard: 1, vTip: 1 },
    say: () => `Heavy attacks deal ${pctOf(GEAR.moonless.k - 1)} more damage to an enemy's back.`,
    fin: () => `You go through your shadow and come out up to ${meters(WFIN.moonless.move)} ahead, cutting everything on the line. Nothing can hurt you while you cross.`,
  },
  vcoat: {
    name: 'Moonlit Coat', slot: 'armour', col: VORN_COL, icon: 'iVcoat', cost: { salt: 340, moonsand: 6, moonshard: 1, vArm: 1 },
    say: () => `After a perfect dodge, your skills cost no mana for ${GEAR.vcoat.time} s. At most every ${GEAR.vcoat.cd} s.`,
  },
  bloodmoon: {
    name: 'Blood Moon Shard', slot: 'charm', col: VORN_COL, icon: 'iBloodmoon', cost: { salt: 260, moonsand: 8, vHorn: 1 },
    say: () => `While you are below ${pctOf(GEAR.bloodmoon.below)} health, your hits deal ${pctOf(GEAR.bloodmoon.k - 1)} more damage.`,
  },
});

// ---------------------------------------------------------------- the skills his parts teach

// Moonline (break his sword's tip): through your shadow to a point toward the cursor, cutting everything between.
const MOONLINE = { id: 'MOONLINE', wind: 0.1, hold: 0.04, active: 0.12, rec: 0.34, range: 140, span: 0.6, mult: 4.6, stagger: 16, kb: 220, tier: 3, move: 340, hitAt: 1, through: true, lane: 100, moveK: 1, safe: 0.4, cost: 25, cd: 10 };
// Four Swords (break a back arm): four shadow swords come out round you and cut twice all the way round.
const FOURSW = { id: 'FOURSW', wind: 0.16, active: 0.24, rec: 0.34, span: Math.PI * 2, range: 180, mult: 2.8, stagger: 12, kb: 240, tier: 3, spin: true, hitAt: 0.4, moveK: 0.3, again: 0.22, cost: 30, cd: 12 };

SKILLS.moonline = {
  name: 'Moonline', label: 'MOONLINE', owned: s => !!s.vornLine, how: "Break Vorn's sword tip", cost: MOONLINE.cost, cd: MOONLINE.cd,
  line: 'Go through your shadow toward the cursor and come out on the far side, cutting everything on the way. Nothing can hurt you while you cross.',
  say: p => [['DAMAGE', sum1(p, MOONLINE.mult)], ['REACH', `${meters(MOONLINE.move)}`], ['STAGGER', `${MOONLINE.stagger}`], ['UNTOUCHABLE', `${MOONLINE.safe} s`]],
};
SKILLS.foursword = {
  name: 'Four Swords', label: 'FOUR SWORDS', owned: s => !!s.vornFour, how: "Break one of Vorn's back arms", cost: FOURSW.cost, cd: FOURSW.cd,
  line: 'Four shadow swords come out round you and cut all the way round, twice.',
  say: p => [['DAMAGE', `${sum1(p, FOURSW.mult)} twice`], ['REACH', `${meters(FOURSW.range)} all round`], ['STAGGER', `${FOURSW.stagger} each`], ['MOVING', '30% speed']],
};

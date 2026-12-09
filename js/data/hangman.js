'use strict';
// What Hale and Hollow give (docs/plan/14 section A13): their three parts and their coin, the three pieces made from
// them, The Verdict's heavy attack, and the two skills their broken parts teach. What these do in a fight is in
// jobs/hangman.js (loaded last, so it can wrap the Player's hooks and the job's looks); this file only has the numbers
// and the words, so that a save loads with them known.

// verdict: how much more its heavy attacks deal to an enemy that is staggered, down, held or slowed.
// coat: a grab or a drag that fails on him, and how much of its damage he takes instead; at most every cd seconds.
// gaff (Hangman's Hook): a heavy attack that hits a small enemy drags it to him; his next hit on it within time
// seconds deals k times as much. A big enemy takes stagger instead.
Object.assign(GEAR, {
  verdict: { k: 1.25 },
  coat: { k: 0.5, cd: 12 },
  gaff: { pull: 0.34, k: 1.2, time: 3, stagger: 6 },
});
// The Drop: the blade goes straight up, holds a beat, and falls along a long narrow lane. A small enemy under kill of
// its health dies outright; a staggered or downed one takes down times as much.
WFIN.verdict = { id: 'DROP', name: 'THE DROP', wind: 0.22, hold: 0.16, active: 0.08, rec: 0.5, span: 0.34, range: 300, mult: 6.4, stagger: 24, kb: 120, tier: 4, step: 26, wfin: 'verdict', kill: 0.25, down: 1.6 };

Object.assign(MATS, {
  coin: { name: "Headsman's Coin", icon: 'mCoin', boss: 'twins' },
  haftSplit: { name: 'Split Haft', icon: 'mHaft', part: ['twins', 'haft'], says: 'axe haft' },
  hoodStitch: { name: 'Stitched Hood', icon: 'mStitch', part: ['twins', 'hood'], says: 'hood' },
  hookBent: { name: 'Bent Hook', icon: 'mGaff', part: ['twins', 'hook'], says: 'hook' },
});
// (one part for each piece, the v0.48.0 rule; the weapon and the coat take the coin)
const HANG_COL = '#e9e2d4';
Object.assign(ITEMS, {
  verdict: {
    name: 'The Verdict', slot: 'weapon', col: HANG_COL, icon: 'iVerdict', cost: { salt: 320, hemp: 6, coin: 1, haftSplit: 1 },
    say: () => `Heavy attacks deal ${pctOf(GEAR.verdict.k - 1)} more damage to enemies that are staggered, down, held or slowed.`,
    fin: () => `The blade raised straight up, held a beat, and dropped along a long narrow line. A small enemy under ${pctOf(WFIN.verdict.kill)} health dies at once. One that is staggered or down takes ${pctOf(WFIN.verdict.down - 1)} more.`,
  },
  coat: {
    name: "Hangman's Coat", slot: 'armour', col: HANG_COL, icon: 'iCoat', cost: { salt: 320, hemp: 6, coin: 1, hoodStitch: 1 },
    say: () => `You can't be grabbed, held or dragged. When something tries, you take ${pctOf(GEAR.coat.k)} of its damage instead. At most every ${GEAR.coat.cd} s.`,
  },
  gaff: {
    name: "Hangman's Hook", slot: 'charm', col: HANG_COL, icon: 'iGaff', cost: { salt: 240, hemp: 8, hookBent: 1 },
    say: () => `A heavy attack that hits a small enemy drags it to you, and your next hit on it within ${GEAR.gaff.time} s deals ${pctOf(GEAR.gaff.k - 1)} more damage. Big enemies and bosses take ${GEAR.gaff.stagger} Stagger instead.`,
  },
});

// ---------------------------------------------------------------- the skills their parts teach

// Headsman (break the haft): one overhead cleave, held back and charged, down a long narrow line. part: how many
// times as much a part takes from it.
const HEADSMAN = { id: 'HEADSMAN', wind: 0.62, hold: 0.12, active: 0.08, rec: 0.4, span: 0.4, range: 250, mult: 5, stagger: 30, kb: 160, tier: 4, step: 24, moveK: 0.2, part: 2.5, cost: 30, cd: 12 };
// Gallows Hook (break the hook): a hooked line thrown toward the cursor. A small enemy it bites is reeled in to him; a
// big one, or a boss, reels him in to it instead.
const GALLOWS = { id: 'GALLOWS', wind: 0.16, active: 0.06, rec: 0.28, len: 480, speed: 1700, mult: 1.2, stagger: 8, tier: 2, moveK: 0.5, reel: 0.3, gap: 64, safe: 0.3, cost: 20, cd: 9, plant: true };

SKILLS.headsman = {
  name: 'Headsman', label: 'HEADSMAN', owned: s => !!s.haleSkill, how: "Break Hale's axe haft", cost: HEADSMAN.cost, cd: HEADSMAN.cd,
  line: 'Raise the blade high, hold it, and bring it down along a long narrow line. It wears down parts much faster than other skills.',
  say: p => [['DAMAGE', sum1(p, HEADSMAN.mult)], ['REACH', `${meters(HEADSMAN.range)}, a narrow line`], ['STAGGER', `${HEADSMAN.stagger}`], ['PARTS', `${HEADSMAN.part} times as much as other skills`], ['MOVING', '20% speed']],
};
SKILLS.gallows = {
  name: 'Gallows Hook', label: 'GALLOWS', owned: s => !!s.hollowSkill, how: "Break Hollow's hook", cost: GALLOWS.cost, cd: GALLOWS.cd,
  line: 'Throw a hook toward the cursor. It pulls a small enemy to you, or pulls you to a big one.',
  say: p => [['DAMAGE', sum1(p, GALLOWS.mult)], ['REACH', `${meters(GALLOWS.len)}`], ['STAGGER', `${GALLOWS.stagger}`], ['SMALL ENEMIES', 'pulled to you'], ['BIG ONES', `you are pulled to them, untouchable for ${GALLOWS.safe} s`]],
};

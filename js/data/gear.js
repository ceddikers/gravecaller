'use strict';
// Gear, the materials it's made from, and the Forge's rules. The screen is ui/forge.js, what the items
// do in a fight is in player/gear.js, and how they look is in pixel/gear-art.js.
//
// Since v0.22.0 (the user's notes): enemies on the road drop salt and their gate's basic material by chance,
// with a ceiling for each room so nothing can be farmed. Every weapon and armour needs its boss's keepsake,
// which a beaten boss leaves 30% of the time, plus 10% for every win without one (never shown: the user wants
// it to feel like luck). Broken parts are still certain. Since v0.48.0 (the user: one part for each piece) each boss's three
// breakable parts go one to its weapon, one to its armour and one to its charm, and one break is enough for that piece.
//
// Tooltips are built from the same numbers the fight uses, so they can't drift apart.

// What each kind of item does, in numbers. Stats are worth two stat points and stay small: what matters
// is how an item changes the way he fights.
const GEAR = {
  atk: 2, hp: 28, guard: 0.94,
  tooth: { k: 0.15, time: 4, every: 0.5 },
  clapper: { life: 6, most: 3, mult: 1.3, r: 150, stagger: 6, kb: 160, tier: 2 },
  oathless: { cd: 8 },
  needle: { most: 5, life: 6, mult: 0.35, stagger: 2.5 },
  watch: { below: 0.5, k: 1.2 },
  pinion: { heal: 0.04, below: 0.4, k: 1.15 },
  hide: { within: 1.2, k: 0.5, cd: 8 },
  plate: { still: 3, k: 0.7 },
  helm: { time: 8, k: 0.5 },
  leash: { run: 2, speed: 200, hold: 1.2 },
  chain: { far: 0.65, near: 0.4, stagger: 1.5, mana: 3 },
  sun: { swords: 4, k: 1.4 },
  candle: { arise: 10, lure: 0.6 },
  // (v0.26.0) Chiyo's katana, the three new armours and hers, and her charm
  katana: { rest: 1.5, k: 2, sheathe: 0.6 },
  shroud: { time: 2, k: 0.6, boss: 0.8, cd: 6 },
  vigil: {},
  mantle: { heal: 0.04, cd: 4 },
  robe: { calm: 6, k: 0.6 },
  blossom: { time: 6, k: 1.3 },
  // (v0.27.0) the Living Sheath's: venom is small bites of his attack for each dose, twice a second
  fang: { most: 5, life: 4, every: 0.5, per: 0.05 },
  shed: { cd: 10 },
  tongue: { doses: 3 },
  // Silk Hollow's and the Long Stair's charms (v0.46.0)
  trip: { life: 3, slow: 2, k: 0.6, boss: 0.8, w: 16 },
  lantern: { k: 1.2 },
  // Rourke's charm (the user: his breaks can go into a charm, 2026-12-05)
  draw: { range: 420, k: 2.5, stagger: 6, kb: 80, cd: 4 },
};
// Broken Leash: a low cut that covers a lot of ground. It takes the place of one light attack.
const PROWL = { id: 'PROWL', wind: 0.1, active: 0.1, rec: 0.2, span: 2.5, range: 124, mult: 2, tier: 2, step: 0, move: 170 };

// Each weapon's own four-light heavy attack (the plain sword keeps the big Gravebreaker). wfin: what it does
// besides the hit, in player/gear.js
const WFIN = {
  // (v0.48.0, the user: make it more different) a pounce onto the enemy that pins it, three rakes that each open a new
  // bleed, then he springs off it backward and tears every bleed open at once. maul: the rakes and the tear (player/gear.js
  // Maul); back: the spring off, in the recovery
  tooth: { id: 'FERAL', name: 'FERAL POUNCE', wind: 0.12, air: 0.28, active: 0.42, rec: 0.46, aoe: 125, mult: 2.4, stagger: 10, kb: 30, tier: 4, leap: 230, height: 46, wfin: 'tooth',
    maul: { rakes: 3, mult: 1.3, r: 135, arc: 2.4, stagger: 5, tear: 1.6, tearR: 175, tearStagger: 14 }, back: { d: 120, dur: 0.26, h: 30 } },
  clapper: { id: 'GTOLL', name: 'GREAT TOLL', wind: 0.22, hold: 0.06, active: 0.08, rec: 0.42, aoe: 185, mult: 7, stagger: 24, kb: 380, tier: 4, wfin: 'clapper' },
  oathless: { id: 'OATHB', name: 'OATHBREAKER', wind: 0.14, hold: 0.04, active: 0.1, rec: 0.42, span: 2.9, range: 165, mult: 7.2, stagger: 22, kb: 480, tier: 4, step: 50, wfin: 'oathless', after: 2.5, k: 1.5, keep: 2 },
  needle: { id: 'WLINE', name: 'WIDOW\'S LINE', wind: 0.12, hold: 0.05, active: 0.1, rec: 0.38, span: 0.5, range: 245, mult: 6.4, stagger: 20, kb: 60, tier: 3, step: 30, wfin: 'needle', pull: 150 },
  watch: { id: 'LWATCH', name: 'LAST WATCH', wind: 0.2, hold: 0.05, active: 0.09, rec: 0.44, span: 1.7, range: 132, mult: 5, stagger: 16, kb: 360, tier: 4, step: 30, wfin: 'watch', wave: { len: 400, w: 80, speed: 760, mult: 3, stagger: 10 } },
  // (the user's, 2026-12-03) Maelstrom: a short step in, and the katana cuts every way at once round him, too fast
  // to follow. Then he sheathes it, and as it goes home everything it touched bursts open
  katana: { id: 'IAI', name: 'MAELSTROM', wind: 0.14, hold: 0.04, active: 0.5, rec: 0.8, aoe: 165, mult: 1.2, stagger: 4, kb: 10, tier: 2, step: 55, wfin: 'katana',
    storm: { ticks: 4, mult: 0.6, r: 165, stagger: 2, sheathe: 0.34, burst: 3.6, burstStagger: 14, style: 'edge' } },
  // the blade thrown out to its whole length like a striking snake: everything on the line is hit, and its venom bursts
  fangblade: { id: 'LASH', name: "SERPENT'S LASH", wind: 0.16, hold: 0.05, active: 0.1, rec: 0.46, span: 0.5, range: 290, mult: 5.4, stagger: 20, kb: 120, tier: 4, step: 20, wfin: 'fangblade', burst: 0.5 },
  pinion: { id: 'BWING', name: 'BLOODWING', wind: 0.16, active: 0.24, rec: 0.36, span: Math.PI * 2, range: 178, mult: 6.8, stagger: 20, kb: 420, tier: 4, move: 60, hitAt: 0.5, spin: true, wfin: 'pinion', heal: 0.08 },
};
// The heavy attack that comes after n lights, with whatever weapon he has on.
function smashFor(n) {
  const w = G.save && G.save.worn && G.save.worn.weapon;
  return n === 4 && WFIN[w] ? WFIN[w] : LONGSWORD.smashes[n];
}

// What enemies on the road leave. salt: the chance, and how much for each point of XP it's worth. basic:
// the chance of its gate's material. cap: the most one room (or a whole dungeon floor) can give.
const DROPS = { salt: 0.55, perXp: 0.4, basic: 0.2, cap: { salt: 50, basic: 3 }, floorCap: { salt: 200, basic: 10 } };
// The most salt one run through a gate can give, whatever is killed: about the price of one of its own pieces, so
// that making everything takes about 16 runs (docs/plan/05 section 5). A floor gives at most 45% of it, so the whole
// run has to be walked to get it all.
const RUN_SALT = { kennel: 100, chapel: 120, silk: 130, hall: 140, stair: 160, garden: 180, grove: 200, gallows: 220, moon: 240 };
const GATE_BASIC = { kennel: 'pelt', chapel: 'silt', silk: 'thread', hall: 'rust', stair: 'glass', garden: 'petal', grove: 'scale', gallows: 'hemp', moon: 'moonsand' };
// A keepsake: 30% a win, and 10% more for every win without one.
const KEEP = { base: 0.3, miss: 0.1 };

// Every material. part: [boss, which of its parts]. how: where it comes from, for its tooltip.
const MATS = {
  salt: { name: 'Grave Salt', icon: 'mSalt', how: 'Enemies on the road often leave some, and bigger ones leave more.' },
  pelt: { name: 'Ash Pelt', icon: 'mPelt', gate: 'kennel' },
  silt: { name: 'Chapel Silt', icon: 'mSilt', gate: 'chapel' },
  thread: { name: 'Raw Silk', icon: 'mThread', gate: 'silk' },
  rust: { name: 'Oath Rust', icon: 'mRust', gate: 'hall' },
  glass: { name: 'Lamp Glass', icon: 'mGlass', gate: 'stair' },
  petal: { name: 'Swept Petal', icon: 'mPetal', gate: 'garden' },
  scale: { name: 'Mire Scale', icon: 'mScale', gate: 'grove' },
  hemp: { name: 'Tarred Hemp', icon: 'mThread', gate: 'gallows' },
  moonsand: { name: 'Black Glass', icon: 'mGlass', gate: 'moon' },
  ember: { name: 'Kennel Ember', icon: 'mEmber', boss: 'ashfang' },
  bronze: { name: 'Drowned Bronze', icon: 'mBronze', boss: 'bell' },
  oath: { name: 'Broken Oath', icon: 'mOath', boss: 'vael' },
  heartsilk: { name: 'Heartsilk', icon: 'mHeart', boss: 'matron' },
  lamp: { name: 'Cold Lamp', icon: 'mLamp', boss: 'thole' },
  pinionK: { name: 'Red Pinion', icon: 'mPinion', boss: 'eschar' },
  bloom: { name: 'Last Blossom', icon: 'mBloom', boss: 'chiyo' },
  venom: { name: 'Venom Sac', icon: 'mVenom', boss: 'serpent' },
  fang: { name: 'Alpha\'s Fang', icon: 'mFang', part: ['ashfang', 'fang'], says: 'fang' },
  mane: { name: 'Burnt Mane', icon: 'mMane', part: ['ashfang', 'mane'], says: 'mane' },
  shackle: { name: 'Shackle Bone', icon: 'mBone', part: ['ashfang', 'leg'], says: 'leg' },
  bellShard: { name: 'Bell Shard', icon: 'mBell', part: ['bell', 'bell'], says: 'bell' },
  helmPlate: { name: 'Helm Plate', icon: 'mHelm', part: ['bell', 'helm'], says: 'helm' },
  reelLink: { name: 'Reel Link', icon: 'mLink', part: ['bell', 'reel'], says: 'chain reel' },
  gauntlet: { name: 'Oath Gauntlet', icon: 'mGlove', part: ['vael', 'gauntlet'], says: 'gauntlet' },
  visor: { name: 'Split Visor', icon: 'mVisor', part: ['vael', 'visor'], says: 'visor' },
  haloShard: { name: 'Halo Shard', icon: 'mHalo', part: ['vael', 'halo'], says: 'halo' },
  silkLeg: { name: 'Widow Leg', icon: 'mLeg', part: ['matron', 'legR', 'legL'], says: 'legs' },
  spinneret: { name: 'Spinneret', icon: 'mSpin', part: ['matron', 'spin'], says: 'spinneret' },
  notch: { name: 'Notched Edge', icon: 'mNotch', part: ['thole', 'blade'], says: 'blade' },
  pauldron: { name: 'Cracked Pauldron', icon: 'mPauldron', part: ['thole', 'shoulder'], says: 'shoulder' },
  spine: { name: 'Black Spine', icon: 'mSpine', part: ['thole', 'spine'], says: 'spine' },
  horn: { name: 'Black Horn', icon: 'mHorn', part: ['eschar', 'horns'], says: 'horns' },
  crystal: { name: 'Blood Crystal', icon: 'mCrystal', part: ['eschar', 'crystal'], says: 'crystal' },
  bough: { name: 'Cut Bough', icon: 'mBough', part: ['chiyo', 'branch'], says: 'branch' },
  sleeve: { name: 'Torn Sleeve', icon: 'mSleeve', part: ['chiyo', 'sleeve'], says: 'sleeve' },
  tsuba: { name: 'Sword Guard', icon: 'mTsuba', part: ['chiyo', 'guard'], says: 'sword guard' },
  hoodPlate: { name: 'Hood Plate', icon: 'mHoodP', part: ['serpent', 'hood'], says: 'hood' },
  vertebra: { name: 'Coil Vertebra', icon: 'mVert', part: ['serpent', 'coil'], says: 'coil' },
  barb: { name: 'Tail Barb', icon: 'mBarb', part: ['serpent', 'tail'], says: 'tail' },
  // any of his three breaks: so two wins, or one good one, is enough
  brass: { name: 'Spent Brass', icon: 'mBrass', part: ['rourke', 'hat', 'gunR', 'gunL'], says: 'hat or either gun' },
};
// Whether a part of a boss is one of a material's.
const partOf = (M, type, name) => !!M.part && M.part[0] === type && M.part.slice(1).includes(name);
const matHow = id => {
  const M = MATS[id];
  if (M.how) return M.how;
  if (M.gate) return `Enemies in the ${GATES[M.gate].name} sometimes leave it.`;
  return M.part ? `Break ${M.part.length > 2 ? 'any part of ' + BOSSES[M.part[0]].name.replace(/^the /, 'the ') : bossPoss(M.part[0]) + ' ' + M.says}, then win. Each part broken gives one.` : `${BOSSES[M.boss].name.replace(/^the /, 'The ')} sometimes leaves one when beaten.`;
};
const bossPoss = type => { const n = BOSSES[type].name.replace(/^The /, 'the '); return n + '\'s'; };

const pctOf = k => `${Math.round(k * 100)}%`;
const SLOTS = { weapon: 'WEAPON', armour: 'ARMOUR', charm: 'CHARM' };
// cost: what it takes. say(p): what it does, worked out for the hunter p.
const ITEMS = {
  tooth: {
    name: 'Alpha\'s Tooth', slot: 'weapon', col: '#ff6a5a', icon: 'iTooth', cost: { salt: 100, pelt: 6, ember: 1, fang: 1 },
    say: () => `Heavy attacks make enemies bleed for ${pctOf(GEAR.tooth.k)} of their damage over ${GEAR.tooth.time} s. If the enemy is already bleeding, the rest of that bleed hits at once, and a new one begins.`,
    fin: () => 'A leap onto the enemy that pins it, then three raking cuts, each opening a new bleed. Then you spring off it, and every bleed close by tears open at once.',
  },
  clapper: {
    name: 'The Clapper', slot: 'weapon', col: '#6fe8c0', icon: 'iClapper', cost: { salt: 140, silt: 6, bronze: 1, bellShard: 1 },
    say: p => `A heavy attack that lands leaves a silent echo for ${GEAR.clapper.life} s, up to ${GEAR.clapper.most}. A heavy attack that touches echoes rings them all: each deals ${p.atkP} attack × ${GEAR.clapper.mult} = ${Math.round(p.atkP * GEAR.clapper.mult)} damage and ${GEAR.clapper.stagger} Stagger within ${meters(GEAR.clapper.r)}.`,
    fin: () => `The blade hauled down like a bell rope. It rings every echo in the room, and leaves a new one on each enemy it hits (up to ${GEAR.clapper.most}).`,
  },
  oathless: {
    name: 'Oathless', slot: 'weapon', col: '#ffd88a', icon: 'iOathless', cost: { salt: 180, rust: 6, oath: 1, gauntlet: 1 },
    say: () => `A perfect dodge fills all ${chainMax()} of your pips. At most every ${GEAR.oathless.cd} s.`,
    fin: () => `A huge rising backhand. Within ${WFIN.oathless.after} s of a perfect dodge it deals ${pctOf(WFIN.oathless.k - 1)} more and keeps ${WFIN.oathless.keep} pips.`,
  },
  needle: {
    name: "Widow's Needle", slot: 'weapon', col: '#ff8cb4', icon: 'iNeedle', cost: { salt: 160, thread: 6, heartsilk: 1, silkLeg: 1 },
    say: p => `Light attacks that hit wind a thread round the enemy, up to ${GEAR.needle.most}, for ${GEAR.needle.life} s. A heavy attack that hits pulls them tight: each deals ${p.atkP} attack × ${GEAR.needle.mult} = ${Math.round(p.atkP * GEAR.needle.mult)} damage and ${GEAR.needle.stagger} Stagger.`,
    fin: () => `A long thrust that drags smaller enemies in and winds every thread at once on all it hits.`,
  },
  watch: {
    name: 'The Long Watch', slot: 'weapon', col: '#c8f05a', icon: 'iWatch', cost: { salt: 220, glass: 6, lamp: 1, notch: 1 },
    say: () => `Your hits deal ${pctOf(GEAR.watch.k - 1)} more damage to enemies under ${pctOf(GEAR.watch.below)} health.`,
    fin: p => `An overhead cut that sends a wave of lantern light along the floor: ${p.atkP} attack × ${WFIN.watch.wave.mult} = ${Math.round(p.atkP * WFIN.watch.wave.mult)} to everything in its path.`,
  },
  pinion: {
    name: 'Red Pinion', slot: 'weapon', col: '#ff4a5a', icon: 'iPinion', cost: { salt: 260, rust: 4, glass: 4, pinionK: 1, horn: 1 },
    say: () => `Heavy attacks heal you for ${pctOf(GEAR.pinion.heal)} of their damage. Under ${pctOf(GEAR.pinion.below)} health, your hits deal ${pctOf(GEAR.pinion.k - 1)} more.`,
    fin: () => `A wide spin that throws red feathers all round you. It heals you for ${pctOf(WFIN.pinion.heal)} of its damage.`,
  },
  katana: {
    name: 'The Sleeved Katana', slot: 'weapon', col: '#ff8fb4', icon: 'iKatana', cost: { salt: 280, petal: 6, bloom: 1, tsuba: 1 },
    say: () => `After ${GEAR.katana.rest} s without attacking, your next light attack is a draw cut that deals ${GEAR.katana.k} times its damage.`,
    fin: p => `A short step in, and the katana cuts in every direction round you. The cuts stay hanging in the air. When you sheathe it, they all open at once on everything inside: ${p.atkP} attack × ${WFIN.katana.storm.burst} = ${Math.round(p.atkP * WFIN.katana.storm.burst)}.`,
  },
  fangblade: {
    name: 'The Living Edge', slot: 'weapon', col: '#b8e03c', icon: 'iFang', cost: { salt: 300, scale: 6, venom: 1, barb: 1 },
    say: p => `Light attacks that hit leave a dose of venom, up to ${GEAR.fang.most}, for ${GEAR.fang.life} s. Each dose deals ${p.atkP} attack × ${GEAR.fang.per} = ${Math.max(1, Math.round(p.atkP * GEAR.fang.per))} damage every ${GEAR.fang.every} s.`,
    fin: p => `The blade thrown out to its whole length, like a strike. On everything it hits, the venom bursts for ${p.atkP} attack × ${WFIN.fangblade.burst} = ${Math.round(p.atkP * WFIN.fangblade.burst)} a dose, and is left at full strength.`,
  },
  hide: {
    name: 'Kennel Hide', slot: 'armour', col: '#ff9a5a', icon: 'iHide', cost: { salt: 100, pelt: 6, ember: 1, mane: 1 },
    say: () => `If you are hit within ${GEAR.hide.within} s of a dash, the hit deals ${pctOf(1 - GEAR.hide.k)} less damage. At most every ${GEAR.hide.cd} s.`,
  },
  plate: {
    name: 'Warden\'s Plate', slot: 'armour', col: '#6fd8b4', icon: 'iPlate', cost: { salt: 140, silt: 6, bronze: 1, helmPlate: 1 },
    say: () => `If you haven't dashed for ${GEAR.plate.still} s, the next hit can't push you and deals ${pctOf(1 - GEAR.plate.k)} less damage. Then it takes another ${GEAR.plate.still} s without a dash to be ready.`,
  },
  helm: {
    name: 'The Empty Helm', slot: 'armour', col: '#ffd88a', icon: 'iHelm', cost: { salt: 180, rust: 6, oath: 1, visor: 1 },
    say: () => `After a perfect dodge, that enemy's next hit on you within ${GEAR.helm.time} s deals ${pctOf(1 - GEAR.helm.k)} less damage.`,
  },
  shroud: {
    name: "Widow's Shroud", slot: 'armour', col: '#ff8cb4', icon: 'iShroud', cost: { salt: 160, thread: 6, heartsilk: 1, spinneret: 1 },
    say: () => `When an enemy hits you, a thread lashes back and slows it by ${pctOf(1 - GEAR.shroud.k)} for ${GEAR.shroud.time} s (bosses by ${pctOf(1 - GEAR.shroud.boss)}). At most every ${GEAR.shroud.cd} s.`,
  },
  vigil: {
    name: 'The Long Vigil', slot: 'armour', col: '#c8f05a', icon: 'iVigil', cost: { salt: 220, glass: 6, lamp: 1, pauldron: 1 },
    say: () => 'Once in each room, a hit that would kill you leaves you with 1 health instead.',
  },
  mantle: {
    name: 'Bloodwing Mantle', slot: 'armour', col: '#ff4a5a', icon: 'iMantle', cost: { salt: 260, rust: 4, glass: 4, pinionK: 1, crystal: 1 },
    say: p => `A perfect dodge sheds red feathers that heal you for ${pctOf(GEAR.mantle.heal)} of your health (${Math.round(p.maxHp * GEAR.mantle.heal)}). At most every ${GEAR.mantle.cd} s.`,
  },
  robe: {
    name: 'The Unswept Robe', slot: 'armour', col: '#ff8fb4', icon: 'iRobe', cost: { salt: 280, petal: 6, bloom: 1, sleeve: 1 },
    say: () => `If nothing has hit you for ${GEAR.robe.calm} s, the next hit deals ${pctOf(1 - GEAR.robe.k)} less damage.`,
  },
  shed: {
    name: 'Shed Skin', slot: 'armour', col: '#b8e03c', icon: 'iShed', cost: { salt: 300, scale: 6, venom: 1, hoodPlate: 1 },
    say: () => `Your dash leaves your skin standing where you were. Enemies go for it for ${BLINK.life} s. At most every ${GEAR.shed.cd} s.`,
  },
  leash: {
    name: 'Broken Leash', slot: 'charm', col: '#ff9a4a', icon: 'iLeash', cost: { salt: 80, pelt: 8, shackle: 1 },
    say: p => `After you run for ${GEAR.leash.run} s, your next light attack is a low, pouncing cut: ${p.atkP} attack × ${PROWL.mult} = ${Math.round(p.lightDmg(PROWL.mult))}. It still fills a pip.`,
  },
  chain: {
    name: 'Loose Chain', slot: 'charm', col: '#a8e8cc', icon: 'iChain', cost: { salt: 120, silt: 8, reelLink: 1 },
    say: () => `Light and heavy attacks that hit near the end of their reach add ${pctOf(GEAR.chain.stagger - 1)} more Stagger. Ones that hit up close restore ${GEAR.chain.mana} more mana.`,
  },
  sun: {
    name: 'Dead Sun', slot: 'charm', col: '#ffd88a', icon: 'iSun', cost: { salt: 160, rust: 8, haloShard: 1 },
    say: () => `Each different heavy attack you land lights a sword behind you. With all ${GEAR.sun.swords} lit, your next skill costs no mana to start and deals ${pctOf(GEAR.sun.k - 1)} more damage.`,
  },
  candle: {
    name: 'Toller\'s Candle', slot: 'charm', col: '#ffe8b0', icon: 'iCandle', cost: { salt: 180, silt: 6, thread: 4 },
    say: () => `+${GEAR.candle.arise}% chance for a boss to rise. Enemies on the road are drawn to your shadows. Bosses aren't.`,
  },
  tongue: {
    name: 'Forked Tongue', slot: 'charm', col: '#b8e03c', icon: 'iTongue', cost: { salt: 220, scale: 8, vertebra: 1 },
    say: p => `A perfect dodge leaves ${GEAR.tongue.doses} doses of venom in whoever struck at you: ${Math.max(1, Math.round(p.atkP * GEAR.fang.per))} damage a dose every ${GEAR.fang.every} s, for ${GEAR.fang.life} s.`,
  },
  trip: {
    name: 'Tripline', slot: 'charm', col: '#ffb8d4', icon: 'iTrip', cost: { salt: 150, thread: 8, silkLeg: 1 },
    say: () => `Your dash leaves a silk thread behind you for ${GEAR.trip.life} s. Enemies that cross it are slowed by ${pctOf(1 - GEAR.trip.k)} for ${GEAR.trip.slow} s (bosses by ${pctOf(1 - GEAR.trip.boss)}).`,
  },
  lantern: {
    name: 'Stair Lantern', slot: 'charm', col: '#e8ff9a', icon: 'iLantern', cost: { salt: 190, glass: 8, spine: 1 },
    say: () => `While your mana is full, your light and heavy attacks deal ${pctOf(GEAR.lantern.k - 1)} more damage.`,
  },
  draw: {
    name: "Dead Man's Draw", slot: 'charm', col: '#ffc87a', icon: 'iDraw', cost: { salt: 170, rust: 4, brass: 1 },
    say: p => `A perfect dodge draws a ghost's gun and shoots the nearest enemy within ${meters(GEAR.draw.range)}: ${p.atkP} attack × ${GEAR.draw.k} = ${Math.round(p.atkP * GEAR.draw.k)} damage and ${GEAR.draw.stagger} Stagger. At most every ${GEAR.draw.cd} s.`,
  },
  blossom: {
    name: 'Fallen Blossom', slot: 'charm', col: '#ff8fb4', icon: 'iBlossom', cost: { salt: 200, petal: 8, bough: 1 },
    say: () => `A perfect dodge leaves a blossom on your blade for ${GEAR.blossom.time} s. Your next heavy attack deals ${pctOf(GEAR.blossom.k - 1)} more damage.`,
  },
};
const itemStat = it => (it.slot === 'weapon' ? `+${GEAR.atk} attack` : it.slot === 'armour' ? `+${GEAR.hp} health, ${pctOf(1 - GEAR.guard)} less damage` : '');

// ---------------------------------------------------------------- his

const newWorn = () => ({ weapon: null, armour: null, charm: null });
// Whether he is wearing an item. Called many times a step, so it does almost nothing.
const wears = id => { const w = G.save.worn; return !!w && w[ITEMS[id].slot] === id; };
// Plan 21 build 8c: one part per boss. A boss's other part materials became aliases of its first one (onePart, run once
// everything is loaded: data/one-part.js); a save or a line that names an old one reads the boss's part.
const MAT_ALIAS = {};
const matId = id => MAT_ALIAS[id] || id;
const matCount = (s, id) => (s.mats && s.mats[matId(id)]) || 0;
// Whether he may know of a material or an item yet (no spoilers, the user 2026-12-05): a gate's material once its gate
// is open, a boss's keepsake or part once that boss is beaten, an item once he could know every material in it.
const bossBeaten = (s, b) => bossRec(s, b).clears > 0;
const matKnown = (s, id) => { id = matId(id); const M = MATS[id]; return id === 'salt' || matCount(s, id) > 0 || (M.gate ? gateOpen(s, M.gate) : M.boss ? bossBeaten(s, M.boss) : M.part ? bossBeaten(s, M.part[0]) : true); };
// (an item made for one job, ITEMS[id].job, is only shown to and made by that job: the Ronin General's brush and scythe)
const jobFits = (s, id) => !ITEMS[id].job || ITEMS[id].job === s.job;
const itemKnown = (s, id) => ownsItem(s, id) || (jobFits(s, id) && Object.keys(ITEMS[id].cost || {}).every(m => matKnown(s, m)));
const ownsItem = (s, id) => s.items[id] === true;
const canForge = (s, id) => !ownsItem(s, id) && jobFits(s, id) && Object.entries(ITEMS[id].cost).every(([m, n]) => matCount(s, m) >= n);
const anyForge = s => Object.keys(ITEMS).some(id => canForge(s, id));
// Makes an item, and puts it on if that place is empty.
function forgeItem(s, id) {
  if (!canForge(s, id)) return false;
  for (const [m, n] of Object.entries(ITEMS[id].cost)) s.mats[m] -= n;
  s.items[id] = true;
  if (!s.worn[ITEMS[id].slot]) s.worn[ITEMS[id].slot] = id;
  return true;
}
// Puts an item on, or takes it off if he has it on. Only in the hub.
function wearItem(s, id) {
  if (!ownsItem(s, id)) return false;
  const slot = ITEMS[id].slot;
  s.worn[slot] = s.worn[slot] === id ? null : id;
  return true;
}

// Puts a loaded save's gear in order: nothing unknown, and nothing worn that he hasn't made.
// (Parts nothing uses yet are kept. See spoils.)
function fixGear(s) {
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const mats = obj(s.mats), items = obj(s.items), worn = obj(s.worn), keep = obj(s.keep);
  s.mats = {}; s.items = {}; s.worn = newWorn(); s.keep = {};
  for (const id in mats) {
    if (!Number.isFinite(mats[id]) || mats[id] <= 0) continue;
    // a part saved quietly before anything was made from it (boss.part) becomes its material
    const [type, name] = id.split('.'), m = name ? Object.keys(MATS).find(k => partOf(MATS[k], type, name)) : matId(id);
    if (m && MATS[m]) s.mats[m] = matCount(s, m) + Math.floor(mats[id]);
    else if (/^[a-z]+\.[a-zA-Z]+$/.test(id)) s.mats[id] = Math.floor(mats[id]);
  }
  for (const id in keep) if (BOSSES[id] && Number.isInteger(keep[id]) && keep[id] > 0) s.keep[id] = Math.min(keep[id], 10);
  for (const id in ITEMS) if (items[id] === true) s.items[id] = true;
  for (const slot in SLOTS) if (Object.hasOwn(ITEMS, worn[slot]) && s.items[worn[slot]] && ITEMS[worn[slot]].slot === slot) s.worn[slot] = worn[slot];
}

// ---------------------------------------------------------------- what is left behind

const matsCount = () => !G.trial && !G.lab && !G.yard && !G.again && G.state === 'run';
const addMat = (s, id, n) => { s.mats[matId(id)] = matCount(s, id) + n; };

// Something has died on the road: it may leave salt, and its gate's material. Shadows, the dead he raised
// and bosses leave nothing, and each room (or floor) can only give so much.
function dropLoot(e) {
  const r = G.room;
  if (!matsCount() || !r || !e.def || e.isBoss || e.team === 'ally' || e.raised || r.def.boss) return;
  const most = (RUN_SALT[G.gate] || 120) * (isRed() ? RED.pay : 1), cap = r.floor ? { ...DROPS.floorCap, salt: Math.ceil(most * 0.45) } : DROPS.cap, got = r.drops || (r.drops = { salt: 0, basic: 0 });
  const left = Math.min(cap.salt - got.salt, most - (G.run.salt || 0));
  if (left > 0 && Math.random() < DROPS.salt) {
    const n = Math.min(left, Math.max(1, Math.round((e.def.xp || 10) * DROPS.perXp * rand(0.6, 1.4))));
    got.salt += n; G.run.salt = (G.run.salt || 0) + n;
    gainMat('salt', n, e);
  }
  const basic = GATE_BASIC[G.gate];
  if (basic && got.basic < cap.basic && Math.random() < DROPS.basic) { got.basic++; gainMat(basic, 1, e); }
}
function gainMat(id, n, from) {
  if (!RedGate.holds()) addMat(G.save, id, n);   // (in a Red Gate it is held until the boss dies: world/red.js)
  const run = G.run.mats || (G.run.mats = {});
  run[id] = (run[id] || 0) + n;
  G.projectiles.push(new SaltMote(from || G.player, n, id));
}
// What the road gave this run, for the results.
const runMats = () => Object.entries(G.run.mats || {}).filter(([, n]) => n > 0);

// A boss has been beaten. Returns what it left, as [material, how many], for the results: every part he broke,
// and maybe its keepsake (see KEEP). Broken parts that nothing is made from yet are counted too, as boss.part,
// so that later recipes can use them. They aren't shown.
function spoils(s, b) {
  if (!matsCount() || !b) return [];
  const got = [];
  for (const id in MATS) {
    const M = MATS[id];
    if (M.part && M.part[0] === b.type) {
      const n = M.part.slice(1).filter(name => b.parts && b.parts[name] && b.parts[name].broken).length;
      if (n) { addMat(s, id, n); got.push([id, n]); }
    }
    if (M.boss === b.type) {
      const miss = (s.keep && s.keep[b.type]) || 0;
      // (three grave lights, and its shadow already his: a sure one)
      if ((lightsAll() && s.shadows.some(x => x.type === b.type)) || Math.random() < KEEP.base + KEEP.miss * miss) { addMat(s, id, 1); got.unshift([id, 1]); delete s.keep[b.type]; } else s.keep[b.type] = miss + 1;
    }
  }
  for (const name in b.parts || {}) if (b.parts[name].broken && !Object.values(MATS).some(M => partOf(M, b.type, name))) addMat(s, b.type + '.' + name, 1);
  return got;
}

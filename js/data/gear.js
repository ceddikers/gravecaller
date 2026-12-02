'use strict';
// Gear, the materials it's made from, and the Forge's rules. The screen is ui/forge.js, what the items
// do in a fight is in player/gear.js, and how they look is in pixel/gear-art.js.
//
// Nothing here is luck. Every room on the road is worth the same salt, whatever its goal, paid out along
// with its XP, so it can't be farmed. Every boss leaves its keepsake, and any part broken in that fight, as
// long as it is beaten. Salt and keepsakes make the charms. The best pieces
// (weapons and armour) also need broken parts.
//
// Tooltips are built from the same numbers the fight uses, so they can't drift apart.

// What each kind of item does, in numbers. Stats are worth two stat points and stay small: what matters
// is how an item changes the way he fights.
const GEAR = {
  atk: 2, hp: 28,
  tooth: { k: 0.15, time: 4, every: 0.5 },
  clapper: { life: 6, most: 3, mult: 1.3, r: 150, stagger: 6, kb: 160, tier: 2 },
  oathless: { cd: 8 },
  hide: { within: 1.2, k: 0.5, cd: 8 },
  plate: { still: 3, k: 0.7 },
  helm: { time: 8, k: 0.5 },
  leash: { run: 2, speed: 200, hold: 1.2 },
  chain: { far: 0.65, near: 0.4, stagger: 1.5, mana: 3 },
  sun: { swords: 4, k: 1.4 },
  candle: { arise: 10, lure: 0.6 },
};
// Broken Leash: a low cut that covers a lot of ground. It takes the place of one light attack.
const PROWL = { id: 'PROWL', wind: 0.1, active: 0.1, rec: 0.2, span: 2.5, range: 124, mult: 2, tier: 2, step: 0, move: 170 };

const ROOM_SALT = 30;   // what each room on the road is worth

// Every material. part: [boss, which of its parts]. how: where it comes from, for its tooltip.
const MATS = {
  salt: { name: 'Grave Salt', icon: 'mSalt', how: 'Every room on the road is worth the same amount. Clearing it pays it all out.' },
  ember: { name: 'Kennel Ember', icon: 'mEmber', boss: 'ashfang' },
  bronze: { name: 'Drowned Bronze', icon: 'mBronze', boss: 'bell' },
  oath: { name: 'Broken Oath', icon: 'mOath', boss: 'vael' },
  fang: { name: 'Alpha\'s Fang', icon: 'mFang', part: ['ashfang', 'fang'], says: 'fang' },
  mane: { name: 'Burnt Mane', icon: 'mMane', part: ['ashfang', 'mane'], says: 'mane' },
  shackle: { name: 'Shackle Bone', icon: 'mBone', part: ['ashfang', 'leg'], says: 'leg' },
  bellShard: { name: 'Bell Shard', icon: 'mBell', part: ['bell', 'bell'], says: 'bell' },
  helmPlate: { name: 'Helm Plate', icon: 'mHelm', part: ['bell', 'helm'], says: 'helm' },
  reelLink: { name: 'Reel Link', icon: 'mLink', part: ['bell', 'reel'], says: 'chain reel' },
  gauntlet: { name: 'Oath Gauntlet', icon: 'mGlove', part: ['vael', 'gauntlet'], says: 'gauntlet' },
  visor: { name: 'Split Visor', icon: 'mVisor', part: ['vael', 'visor'], says: 'visor' },
  haloShard: { name: 'Halo Shard', icon: 'mHalo', part: ['vael', 'halo'], says: 'halo' },
};
const matHow = id => {
  const M = MATS[id];
  if (M.how) return M.how;
  return M.part ? `Break ${bossPoss(M.part[0])} ${M.says}, then win.` : `Beat ${BOSSES[M.boss].name.replace(/^The /, 'the ')}.`;
};
const bossPoss = type => { const n = BOSSES[type].name.replace(/^The /, 'the '); return n + '\'s'; };

const pctOf = k => `${Math.round(k * 100)}%`;
const SLOTS = { weapon: 'WEAPON', armour: 'ARMOUR', charm: 'CHARM' };
// cost: what it takes. say(p): what it does, worked out for the hunter p.
const ITEMS = {
  tooth: {
    name: 'Alpha\'s Tooth', slot: 'weapon', col: '#ff6a5a', icon: 'iTooth', cost: { salt: 120, ember: 1, fang: 2, shackle: 1 },
    say: () => `Heavy attacks make enemies bleed for ${pctOf(GEAR.tooth.k)} of their damage over ${GEAR.tooth.time} s. If the enemy is already bleeding, the rest of that bleed hits at once, and a new one begins.`,
  },
  clapper: {
    name: 'The Clapper', slot: 'weapon', col: '#6fe8c0', icon: 'iClapper', cost: { salt: 160, bronze: 1, bellShard: 2, reelLink: 1 },
    say: p => `A heavy attack that lands leaves a silent echo there for ${GEAR.clapper.life} s, up to ${GEAR.clapper.most}. A heavy attack that lands and touches echoes rings them all instead of leaving one. Each deals ${p.atkP} attack × ${GEAR.clapper.mult} = ${Math.round(p.atkP * GEAR.clapper.mult)} damage and ${GEAR.clapper.stagger} Stagger within ${GEAR.clapper.r} units.`,
  },
  oathless: {
    name: 'Oathless', slot: 'weapon', col: '#ffd88a', icon: 'iOathless', cost: { salt: 200, oath: 1, gauntlet: 2, haloShard: 1 },
    say: () => `A perfect dodge fills all ${chainMax()} of your pips. At most every ${GEAR.oathless.cd} s.`,
  },
  hide: {
    name: 'Kennel Hide', slot: 'armour', col: '#ff9a5a', icon: 'iHide', cost: { salt: 120, ember: 1, mane: 2, shackle: 1 },
    say: () => `If you are hit within ${GEAR.hide.within} s of a dash, the hit deals ${pctOf(1 - GEAR.hide.k)} less damage. At most every ${GEAR.hide.cd} s.`,
  },
  plate: {
    name: 'Warden\'s Plate', slot: 'armour', col: '#6fd8b4', icon: 'iPlate', cost: { salt: 160, bronze: 1, helmPlate: 2, reelLink: 1 },
    say: () => `If you haven't dashed for ${GEAR.plate.still} s, the next hit can't push you and deals ${pctOf(1 - GEAR.plate.k)} less damage. Then it takes another ${GEAR.plate.still} s without a dash to be ready.`,
  },
  helm: {
    name: 'The Empty Helm', slot: 'armour', col: '#ffd88a', icon: 'iHelm', cost: { salt: 200, oath: 1, visor: 2, haloShard: 1 },
    say: () => `After a perfect dodge, that enemy's next hit on you within ${GEAR.helm.time} s deals ${pctOf(1 - GEAR.helm.k)} less damage.`,
  },
  leash: {
    name: 'Broken Leash', slot: 'charm', col: '#ff9a4a', icon: 'iLeash', cost: { salt: 100, ember: 2 },
    say: p => `After you run for ${GEAR.leash.run} s, your next light attack is a low, pouncing cut: ${p.atkP} attack × ${PROWL.mult}${tal('whet') ? ` × ${TN.whetted}` : ''} = ${Math.round(p.lightDmg(PROWL.mult))}. It still fills a pip.`,
  },
  chain: {
    name: 'Loose Chain', slot: 'charm', col: '#a8e8cc', icon: 'iChain', cost: { salt: 140, bronze: 2 },
    say: () => `Light and heavy attacks that hit near the end of their reach add ${pctOf(GEAR.chain.stagger - 1)} more Stagger. Ones that hit up close restore ${GEAR.chain.mana} more mana.`,
  },
  sun: {
    name: 'Dead Sun', slot: 'charm', col: '#ffd88a', icon: 'iSun', cost: { salt: 180, oath: 2 },
    say: () => `Each different heavy attack you land lights a sword behind you. With all ${GEAR.sun.swords} lit, your next skill costs no mana to start and deals ${pctOf(GEAR.sun.k - 1)} more damage.`,
  },
  candle: {
    name: 'Toller\'s Candle', slot: 'charm', col: '#ffe8b0', icon: 'iCandle', cost: { salt: 200, bronze: 1 },
    say: () => `+${GEAR.candle.arise}% chance for a boss to rise. Enemies on the road are drawn to your shadows. Bosses aren't.`,
  },
};
const itemStat = it => (it.slot === 'weapon' ? `+${GEAR.atk} attack` : it.slot === 'armour' ? `+${GEAR.hp} health` : '');

// ---------------------------------------------------------------- his

const newWorn = () => ({ weapon: null, armour: null, charm: null });
// Whether he is wearing an item. Called many times a step, so it does almost nothing.
const wears = id => { const w = G.save.worn; return !!w && w[ITEMS[id].slot] === id; };
const matCount = (s, id) => (s.mats && s.mats[id]) || 0;
const ownsItem = (s, id) => s.items[id] === true;
const canForge = (s, id) => !ownsItem(s, id) && Object.entries(ITEMS[id].cost).every(([m, n]) => matCount(s, m) >= n);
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
  const mats = obj(s.mats), items = obj(s.items), worn = obj(s.worn);
  s.mats = {}; s.items = {}; s.worn = newWorn();
  for (const id in mats) if ((MATS[id] || /^[a-z]+\.[a-zA-Z]+$/.test(id)) && Number.isFinite(mats[id]) && mats[id] > 0) s.mats[id] = Math.floor(mats[id]);
  for (const id in ITEMS) if (items[id] === true) s.items[id] = true;
  for (const slot in SLOTS) if (Object.hasOwn(ITEMS, worn[slot]) && s.items[worn[slot]] && ITEMS[worn[slot]].slot === slot) s.worn[slot] = worn[slot];
}

// ---------------------------------------------------------------- what is left behind

const matsCount = () => !G.trial && !G.lab && G.state === 'run';
const addMat = (s, id, n) => { s.mats[id] = matCount(s, id) + n; };

// Salt for part of what this room is worth, like its XP (payRoad in world/goals.js). from: whoever it came out of
function paySalt(part, from) {
  const r = G.room;
  if (!matsCount() || !r) return;
  const all = r.floor ? ROOM_SALT * 4 : ROOM_SALT;   // (a dungeon floor pays what the four rooms of the road did)
  r.saltOwed = (r.saltOwed || 0) + all * part;
  const n = Math.min(all, Math.floor(r.saltOwed + 1e-6)) - (r.salt || 0);
  if (n <= 0) return;
  r.salt = (r.salt || 0) + n;
  addMat(G.save, 'salt', n);
  G.run.salt = (G.run.salt || 0) + n;
  G.projectiles.push(new SaltMote(from || G.player, n));
}
// A boss has been beaten. Returns what it left, as [material, how many], for the results. Broken parts that
// nothing is made from yet are counted too, as boss.part, so that later recipes can use them. They aren't shown.
function spoils(s, b) {
  if (!matsCount() || !b) return [];
  const got = [];
  for (const id in MATS) {
    const M = MATS[id];
    if (M.boss === b.type || (M.part && M.part[0] === b.type && b.parts && b.parts[M.part[1]] && b.parts[M.part[1]].broken)) { addMat(s, id, 1); got.push([id, 1]); }
  }
  for (const name in b.parts || {}) if (b.parts[name].broken && !Object.values(MATS).some(M => M.part && M.part[0] === b.type && M.part[1] === name)) addMat(s, b.type + '.' + name, 1);
  return got;
}

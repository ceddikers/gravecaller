'use strict';
// Game state, save data, and the numbers that define progression.

const SAVE_KEY = 'gravecaller_save_v1';
const SAVE_VERSION = 7;
const SETTINGS_KEY = 'gravecaller_settings';

// Shown in the bottom-right corner so playtest notes can say which build they were on.
// Bump the minor number each milestone, the patch number for fixes in between.
const GAME_VERSION = '0.15.3';
const BUILD_NAME = 'New Tricks';

const GRADES = ['Common', 'Elite', 'Knight', 'Commander'];
const GRADE_MULT = [1, 1.3, 1.7, 2.2];
const GRADE_COL = ['#9aa4b8', '#5fd0ff', '#b48cff', '#ffcf5a'];
const GRADE_MIN = [0, 30, 55, 80]; // Dominance score needed for each grade

// Shadows you can own. `max` is how many of that type the roster holds.
// big: a champion, which fights alone. The rest fight in a pack, and cost Command. (See deployShadow)
const SHADOW_DEFS = {
  fangling: { name: 'Fangling', cost: 1, max: 4 },
  ridgeback: { name: 'Ridgeback', cost: 2, max: 1, big: true },
  ashfang: { name: 'Ashfang', cost: 5, max: 1, boss: true, big: true },
  bell: { name: 'Bell Warden', cost: 5, max: 1, boss: true, big: true },
  vael: { name: 'Vael', cost: 5, max: 1, boss: true, big: true },
  oathblade: { name: 'Oathblade', cost: 2, max: 2 },
  oathlance: { name: 'Oathlance', cost: 2, max: 2 },
  thrall: { name: 'Thrall', cost: 1, max: 3 },
  acolyte: { name: 'Acolyte', cost: 2, max: 2 },
  toller: { name: 'Toller', cost: 2, max: 2 },
  // strays on the road, from gates that haven't opened yet
  spiderling: { name: 'Spiderling', cost: 1, max: 6 },
  leaper: { name: 'Leaper', cost: 3, max: 1, big: true },
  warden: { name: 'Warden', cost: 3, max: 1, big: true },
  imp: { name: 'Slag Imp', cost: 1, max: 4 },
  golem: { name: 'Golem', cost: 4, max: 1, big: true },
  stormling: { name: 'Stormling', cost: 2, max: 3 },
  eel: { name: 'Eel', cost: 3, max: 1, big: true },
};

// boss: whose they are (Ashfang's if it isn't said). What earns them is in boss/gates.js.
const FEATS = [
  { id: 'nopot', name: 'Dry Fangs', desc: 'Defeat Ashfang without using a potion' },
  { id: 'fast', name: 'Swift Cull', desc: 'Defeat Ashfang in under 2:30' },
  { id: 'parts', name: 'Trophy Hunter', desc: 'Break his fang, mane and hind leg in one fight' },
  { id: 'nohit', name: 'Untouched', desc: 'Defeat Ashfang without being hit' },
  { id: 'cages', name: 'Kennel Breaker', desc: 'Bait three of his charges into cage doors in one fight' },
  { id: 'bNopot', boss: 'bell', name: 'Dry Throat', desc: 'Defeat the Bell Warden without using a potion' },
  { id: 'bFast', boss: 'bell', name: 'Before the Hour', desc: 'Defeat the Bell Warden in under 3:30' },
  { id: 'bParts', boss: 'bell', name: 'Scrap Metal', desc: 'Break his helm, drum and bell in one fight' },
  { id: 'bNohit', boss: 'bell', name: 'Unrung', desc: 'Defeat the Bell Warden without being hit' },
  { id: 'bPeal', boss: 'bell', name: 'For Whom', desc: 'Counter his Overhead Peal three times in one fight' },
  { id: 'vNopot', boss: 'vael', name: 'Clear Eyes', desc: 'Defeat Vael without using a potion' },
  { id: 'vFast', boss: 'vael', name: 'Short Vigil', desc: 'Defeat Vael in under 4:00' },
  { id: 'vParts', boss: 'vael', name: 'Nothing Left', desc: 'Break his visor, gauntlet and halo in one fight' },
  { id: 'vRead', boss: 'vael', name: 'Unread', desc: 'Defeat Vael without ever letting three runes light' },
  { id: 'vClash', boss: 'vael', name: 'Last Word', desc: 'Win all three beats of his last stand' },
];
const featsOf = type => FEATS.filter(f => (f.boss || 'ashfang') === type);
const FEAT_REWARD = 1; // stat points per feat
const FEAT_SAYS = `+${FEAT_REWARD} POINT${FEAT_REWARD === 1 ? '' : 'S'}`;

const STAT_INFO = [
  { id: 'str', name: 'STRENGTH', desc: '+2 attack' },
  { id: 'agi', name: 'AGILITY', desc: 'attack speed, crit, dash cooldown' },
  { id: 'vit', name: 'VITALITY', desc: '+14 health' },
  { id: 'int', name: 'INTELLECT', desc: '+6 mana, +3% skill damage' },
];

// Room sizes are ground units (see space/ground.js).
// The road to each boss is different every run: picks, mixes and xp are explained in world/layouts.js.
// (In the kennel, the first two rooms are the upper kennels and the next two the lower ones.) A gate's
// own enemies come most often. The rest are strays from gates that haven't opened yet.
const ROOMS = [
  { art: 'kennel', xp: 72, picks: ['yard', 'columns', 'pens'], mixes: [
    [[['fangling', 3]], [['fangling', 3]]],
    [[['fangling', 2]], [['fangling', 4]]],
    [[['spiderling', 4]], [['fangling', 3]]],
    [[['fangling', 2]], [['spiderling', 3], ['fangling', 1]]],
    [[['imp', 1], ['fangling', 1]], [['fangling', 3]]],
  ] },
  { art: 'kennel', xp: 85, picks: ['columns', 'pens', 'run', 'bridges'], mixes: [
    [[['fangling', 3]], [['fangling', 2], ['howler', 1]]],
    [[['fangling', 2], ['howler', 1]], [['fangling', 3]]],
    [[['imp', 2]], [['fangling', 2], ['imp', 1]]],
    [[['spiderling', 4]], [['fangling', 2], ['howler', 1]]],
    [[['fangling', 2], ['imp', 1]], [['spiderling', 4]]],
  ] },
  { art: 'deep', xp: 115, picks: ['broken', 'cross', 'bridges', 'run'], mixes: [
    [[['fangling', 3]], [['fangling', 2], ['ridgeback', 1]]],
    [[['fangling', 1], ['ridgeback', 1]], [['fangling', 4]]],
    [[['imp', 2], ['fangling', 1]], [['ridgeback', 1], ['imp', 1]]],
    [[['spiderling', 4], ['imp', 1]], [['ridgeback', 1], ['fangling', 1]]],
    [[['spiderling', 5]], [['stormling', 1], ['fangling', 2]]],
  ] },
  { art: 'deep', xp: 153, picks: ['den', 'broken', 'cross', 'columns'], mixes: [
    [[['fangling', 2], ['howler', 1]], [['fangling', 2], ['ridgeback', 1], ['howler', 1]]],
    [[['fangling', 2], ['ridgeback', 1]], [['fangling', 2], ['howler', 2]]],
    [[['imp', 2], ['howler', 1]], [['ridgeback', 1], ['spiderling', 4]]],
    [[['fangling', 2], ['imp', 2]], [['ridgeback', 1], ['imp', 1], ['howler', 1]]],
    [[['stormling', 1], ['fangling', 2]], [['ridgeback', 1], ['howler', 1], ['spiderling', 2]]],
  ] },
  { W: 1600, H: 1500, boss: 'ashfang' },
];

function newSave() {
  return {
    level: 1, xp: 0, points: 0,
    stats: { str: 0, agi: 0, vit: 0, int: 0 },
    clears: 0, bestTime: null,
    ariseUnlocked: false, linkSkill: false,
    bosses: {},            // clears and best time of every boss after Ashfang
    feats: {}, shadows: [], command: 3,
    loadout: ['rend', null, null, null],   // the skills on Q, E, R and T (data/skills.js)
    rank: 0,               // 0 for E, 1 for D: raised by exams (boss/exam.js)
    bellSkill: false,
    grudge: {},            // how many times each boss has refused to rise (boss/arise.js)
    owed: [],              // shadows won but not raised yet, kept in case the game is closed first
    talents: {}, muts: {},                 // learned talents, and which version of each skill is used (data/talents.js)
    version: SAVE_VERSION,
  };
}

// One step per save version. Version 1 (the first slice) had no version field; its data carries
// over unchanged. Version 3 added skill slots (what was on Q and E stays there) and shadow levels.
// Version 4 added talents: their points come from levels and feats he already has.
const MIGRATIONS = {
  1: s => { s.version = 2; return s; },
  2: s => {
    s.loadout = ['rend', s.linkSkill ? 'lunge' : null, null, null];
    for (const id in SKILLS) if (ownsSkill(s, id)) equipNew(s, id);
    s.version = 3;
    return s;
  },
  3: s => { s.talents = {}; s.muts = {}; s.version = 4; return s; },
  // Version 5 added ranks. Anyone who could already enter the Hall of Broken Oaths still can.
  4: s => { s.rank = 0; s.early = s.clears > 0; s.version = 5; return s; },
  // Version 6 made levels take twice the XP. Levels, points and feats are kept. Two skills are learned
  // sooner, so anyone who has just gained one finds it on a free key. Arise can now fail, but its power
  // comes with the first Ashfang kill either way.
  5: s => {
    s.grudge = {}; s.owed = [];
    if (s.clears > 0) s.ariseUnlocked = true;
    for (const [id, was] of [['vital', 6], ['cyclone', 9]]) if (s.level >= SKILLS[id].lvl && s.level < was) equipNew(s, id);
    s.version = 6; return s;
  },
  // Version 7: one champion or a pack, where there could be both. Nothing is lost: the rest are sent back,
  // and the hub says so.
  6: s => { if (fixSquad(s)) s.news = 'squad'; s.version = 7; return s; },
};

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      let s = Object.assign(newSave(), { version: 1 }, JSON.parse(raw));
      while (s.version < SAVE_VERSION && MIGRATIONS[s.version]) s = MIGRATIONS[s.version](s);
      fixLoadout(s);
      if (!s.bosses || typeof s.bosses !== 'object') s.bosses = {};
      for (const sh of s.shadows) { sh.level = sh.level || 1; sh.xp = sh.xp || 0; }
      fixArise(s);
      fixSquad(s);
      fixTalents(s);
      return s;
    }
  } catch (e) { /* storage unavailable: play without saving */ }
  return newSave();
}

function writeSave() {
  if (G.trial || G.state === 'bestiary') return;   // nothing done in the bestiary or its trials counts
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(G.save)); } catch (e) { /* ignore */ }
}

function loadSettings() {
  try { return Object.assign({ style: 'A', blur: true }, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch (e) { return { style: 'A' }; }
}

function writeSettings() {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(G.settings)); } catch (e) { /* ignore */ }
}

const xpNeed = level => 2 * (Math.floor(50 * Math.pow(level, 1.6)) + 30);

// Who fights beside him: one champion, alone, or a pack of small shadows within his Command. Never both.
const isChampion = type => !!SHADOW_DEFS[type]?.big;
const championOf = shadows => shadows.find(s => s.deployed && isChampion(s.type)) || null;
const packCost = shadows => shadows.reduce((sum, s) => sum + (s.deployed && !isChampion(s.type) ? SHADOW_DEFS[s.type].cost : 0), 0);
// Whether the pack has room for another.
const packFits = (save, sh) => packCost(save.shadows.filter(s => s !== sh)) + SHADOW_DEFS[sh.type].cost <= save.command;

// Whether it can come out without sending anyone back.
function canDeploy(save, sh) {
  if (isChampion(sh.type)) return !save.shadows.some(s => s !== sh && s.deployed);
  return !championOf(save.shadows) && packFits(save, sh);
}
// Brings it out. A champion sends everyone else back, and one of the pack sends the champion back.
// Returns false if the pack is full.
function deployShadow(save, sh) {
  if (!isChampion(sh.type) && !packFits(save, sh)) return false;
  for (const s of save.shadows) if (s !== sh && (isChampion(sh.type) || isChampion(s.type))) s.deployed = false;
  return (sh.deployed = true);
}
// Makes sure those out can be. If a champion is out with others, the biggest champion stays.
function fixSquad(save) {
  const by = [...save.shadows].filter(s => s.deployed).sort((a, b) => SHADOW_DEFS[b.type].cost - SHADOW_DEFS[a.type].cost || b.grade - a.grade), top = by.find(s => isChampion(s.type));
  let left = save.command, sent = 0;
  for (const s of by) {
    const stays = top ? s === top : SHADOW_DEFS[s.type].cost <= left;
    if (stays) left -= SHADOW_DEFS[s.type].cost; else { s.deployed = false; sent++; }
  }
  return sent;
}

// The one a boss watches most.
function vanguardOf(shadows) {
  let best = null;
  for (const s of shadows) {
    if (s.deployed && (!best || SHADOW_DEFS[s.type].cost > SHADOW_DEFS[best.type].cost)) best = s;
  }
  return best;
}

// Dominance decides the grade of a raised boss. It rewards a clean, aggressive kill.
function calcDominance(run, type = 'ashfang') {
  // docs/plan/03-bosses.md 2.3: dodges 25, counters 15, staggers 15, parts 15, speed 10, no potions 5,
  // few hits 15, and up to 10 for the boss's own trick (see BOSSES in boss/gates.js)
  const parts = [
    ['Perfect dodges', Math.min(run.perfects * 5, 25)],
    ['Counters', Math.min((run.counters || 0) * 7.5, 15)],
    ['Staggers', Math.min(run.staggers * 7.5, 15)],
    ['Parts broken', Math.min((run.parts || 0) * 5, 15)],
    ['Kill speed', run.time < BOSSES[type].par[0] ? 10 : run.time < BOSSES[type].par[1] ? 5 : 0],
    ['No potions', run.potions === 0 ? 5 : 0],
    ['Clean fight', Math.max(0, 15 - run.hits * 3)],
    BOSSES[type].trick(run),
  ];
  const total = Math.min(100, parts.reduce((a, p) => a + p[1], 0));
  let grade = 0;
  for (let i = 0; i < GRADE_MIN.length; i++) if (total >= GRADE_MIN[i]) grade = i;
  return { parts, total, grade };
}

// Everything that changes while playing lives here.
const G = {
  save: null,
  state: 'title',   // title | hub | run
  sub: 'play',      // play | status | arisePrompt | cine | results | dead
  hubTab: 'status',
  time: 0,
  player: null, enemies: [], allies: [], projectiles: [], hazards: [], souls: [], corpses: [],
  decoys: [],                // the shades left by Shade Step
  phantoms: [],              // shades nothing can target: the Afterimage, and the wolf a dash sends out (player/talents.js)
  pools: [],                 // fallen shadows waiting to re-form
  wheel: null, fKey: null,   // the signature wheel, and how long F has been down (shadows/squad.js)
  gate: 'kennel',            // which gate he is in, or will enter (boss/gates.js)
  boss: null, room: null, run: null, results: null,
  settings: { style: 'A' },
  simTime: 0,
  mouseWorld: { x: 0, y: 0 },
  hitstop: 0, slowT: 0, tokens: 0, impact: null,
  lockInput: false, fade: 0, lvlBanner: 0, waveDelay: 0,
  cine: null, hold: 0,
};

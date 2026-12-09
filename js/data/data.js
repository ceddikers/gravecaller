'use strict';
// Game state, save data, and the numbers that define progression.

const SAVE_KEY = 'gravecaller_save_v1';
const SAVE_VERSION = 12;
const SETTINGS_KEY = 'gravecaller_settings';

// Shown in the bottom-right corner so playtest notes can say which build they were on.
// Bump the minor number each milestone, the patch number for fixes in between.
const GAME_VERSION = '0.99.12';
const BUILD_NAME = 'Tougher Bosses';

// Marshal, the fifth, is only won in a Red Gate (world/red.js), and only by a boss's shadow
const GRADES = ['Common', 'Elite', 'Knight', 'Commander', 'Marshal'];
const GRADE_MULT = [1, 1.3, 1.7, 2.2, 2.8];
const GRADE_COL = ['#9aa4b8', '#5fd0ff', '#b48cff', '#ffcf5a', '#ff4a5a'];
const GRADE_MIN = [0, 30, 55, 80, 90]; // Dominance score needed for each grade

// Shadows you can own: one of each type (since v0.32.0, the user's decision). `field` is how many bodies that one entry
// can stand as: a pack type fields several, all sharing its level, grade and XP. Raising a type he has feeds it instead.
// cost: in Command for each body, or 1 for whoever leads (see leadOf). big: a champion, which has a bond
const SHADOW_DEFS = {
  fangling: { name: 'Fangling', cost: 1, field: 4 },
  ridgeback: { name: 'Ridgeback', cost: 2, field: 1, big: true },
  ashfang: { name: 'Ashfang', cost: 5, field: 1, boss: true, big: true },
  bell: { name: 'Bell Warden', cost: 5, field: 1, boss: true, big: true },
  matron: { name: 'Matron Silk', cost: 5, field: 1, boss: true, big: true },
  vael: { name: 'Vael', cost: 5, field: 1, boss: true, big: true },
  thole: { name: 'Thole', cost: 5, field: 1, boss: true, big: true },
  chiyo: { name: 'Chiyo', cost: 5, field: 1, boss: true, big: true },
  serpent: { name: 'The Living Sheath', cost: 5, field: 1, boss: true, big: true },
  oathblade: { name: 'Oathblade', cost: 2, field: 2 },
  oathlance: { name: 'Oathlance', cost: 2, field: 2 },
  thrall: { name: 'Thrall', cost: 1, field: 3 },
  acolyte: { name: 'Acolyte', cost: 2, field: 2 },
  toller: { name: 'Toller', cost: 2, field: 2 },
  weaver: { name: 'Weaver', cost: 2, field: 2 },
  watchman: { name: 'Watchman', cost: 2, field: 2 },
  bearer: { name: 'Bearer', cost: 2, field: 2 },
  clutch: { name: 'Clutch', cost: 2, field: 2 },
  hookman: { name: 'Hookman', cost: 2, field: 2 },
  prentice: { name: 'Prentice', cost: 2, field: 2 },
  // strays on the road, from gates that haven't opened yet
  spiderling: { name: 'Spiderling', cost: 1, field: 6 },
  leaper: { name: 'Leaper', cost: 3, field: 1, big: true },
  warden: { name: 'Warden', cost: 3, field: 1, big: true },
  imp: { name: 'Slag Imp', cost: 1, field: 4 },
  golem: { name: 'Golem', cost: 4, field: 1, big: true },
  stormling: { name: 'Stormling', cost: 2, field: 3 },
  eel: { name: 'Eel', cost: 3, field: 1, big: true },
};

// boss: whose they are (Ashfang's if it isn't said). What earns them is in boss/gates.js.
const FEATS = [
  { id: 'nopot', name: 'Dry Fangs', desc: 'Defeat Ashfang without using a potion' },
  { id: 'fast', name: 'Swift Cull', desc: 'Defeat Ashfang in under 2:30' },
  { id: 'parts', name: 'Trophy Hunter', desc: 'Break two of his fang, mane and hind leg in one fight' },
  { id: 'nohit', name: 'Untouched', desc: 'Defeat Ashfang without being hit' },
  { id: 'cages', name: 'Kennel Breaker', desc: 'Bait three of his charges into cage doors in one fight' },
  { id: 'bNopot', boss: 'bell', name: 'Dry Throat', desc: 'Defeat the Bell Warden without using a potion' },
  { id: 'bFast', boss: 'bell', name: 'Before the Hour', desc: 'Defeat the Bell Warden in under 3:30' },
  { id: 'bParts', boss: 'bell', name: 'Scrap Metal', desc: 'Break two of his helm, drum and bell in one fight' },
  { id: 'bNohit', boss: 'bell', name: 'Unrung', desc: 'Defeat the Bell Warden without being hit' },
  { id: 'bPeal', boss: 'bell', name: 'For Whom', desc: 'Counter his Overhead Peal three times in one fight' },
  { id: 'mNopot', boss: 'matron', name: 'Unfed', desc: 'Defeat Matron Silk without using a potion' },
  { id: 'mFast', boss: 'matron', name: 'Short Thread', desc: 'Defeat Matron Silk in under 4:00' },
  { id: 'mParts', boss: 'matron', name: 'Loose Ends', desc: 'Break two of her front legs and her spinnerets in one fight' },
  { id: 'mNohit', boss: 'matron', name: 'Untouched Lace', desc: 'Defeat Matron Silk without being hit' },
  { id: 'mStone', boss: 'matron', name: 'Cold Floor', desc: 'Make her drop onto bare stone three times in one fight' },
  { id: 'vNopot', boss: 'vael', name: 'Clear Eyes', desc: 'Defeat Vael without using a potion' },
  { id: 'vFast', boss: 'vael', name: 'Short Vigil', desc: 'Defeat Vael in under 4:00' },
  { id: 'vParts', boss: 'vael', name: 'Nothing Left', desc: 'Break two of his visor, gauntlet and halo in one fight' },
  { id: 'vRead', boss: 'vael', name: 'Unread', desc: 'Defeat Vael without ever letting three runes light' },
  { id: 'vClash', boss: 'vael', name: 'Last Word', desc: 'Win all three beats of his last stand' },
  { id: 'tNopot', boss: 'thole', name: 'Unpropped', desc: 'Defeat Thole without using a potion' },
  { id: 'tFast', boss: 'thole', name: 'Early Relief', desc: 'Defeat Thole in under 4:30' },
  { id: 'tParts', boss: 'thole', name: 'Lighter Load', desc: 'Break two of his shoulder, blade and spine in one fight' },
  { id: 'tNohit', boss: 'thole', name: 'Out of Reach', desc: 'Defeat Thole without being hit' },
  { id: 'tCut', boss: 'thole', name: 'Let Go', desc: 'Cut all five of his threads before he calls them back' },
  { id: 'cNopot', boss: 'chiyo', name: 'Dry Cup', desc: 'Defeat Chiyo without using a potion' },
  { id: 'cFast', boss: 'chiyo', name: 'Short Spring', desc: 'Defeat Chiyo in under 4:45' },
  { id: 'cParts', boss: 'chiyo', name: 'Undressed Steel', desc: 'Break two of her branch, sleeve and guard in one fight' },
  { id: 'cNohit', boss: 'chiyo', name: 'Not One Petal', desc: 'Defeat Chiyo without being hit' },
  { id: 'cSlow', boss: 'chiyo', name: 'Impatient', desc: 'Counter her slow sheathe' },
  { id: 'sNopot', boss: 'serpent', name: 'Antivenom', desc: 'Defeat the Living Sheath without using a potion' },
  { id: 'sFast', boss: 'serpent', name: 'Before It Sets', desc: 'Defeat the Living Sheath in under 5:00' },
  { id: 'sParts', boss: 'serpent', name: 'Scales and Spade', desc: 'Break two of its hood, coil and tail in one fight' },
  { id: 'sNohit', boss: 'serpent', name: 'Never Bitten', desc: 'Defeat the Living Sheath without being hit' },
  { id: 'sSkin', boss: 'serpent', name: 'Skinned', desc: 'Stop it shedding its skin' },
  // (v0.57.0: their own ids; the first five shared Thole's by mistake)
  { id: 'wNopot', boss: 'twins', name: 'Steady Hands', desc: 'Defeat Hale and Hollow without using a potion' },
  { id: 'wFast', boss: 'twins', name: 'Short Sentence', desc: 'Defeat Hale and Hollow in under 5:00' },
  { id: 'wParts', boss: 'twins', name: 'Tools of the Trade', desc: 'Break two of the haft, the hood and the hook in one fight' },
  { id: 'wNohit', boss: 'twins', name: 'Untouched', desc: 'Defeat Hale and Hollow without being hit' },
  { id: 'wHook', boss: 'twins', name: 'Hook the Headsman', desc: "Make Hollow's hook catch Hale twice in one fight" },
  { id: 'vNopot', boss: 'demon', name: 'Clean Blade', desc: 'Defeat Vorn without using a potion' },
  { id: 'vFast', boss: 'demon', name: 'Before Moonrise', desc: 'Defeat Vorn in under 5:30' },
  { id: 'vParts', boss: 'demon', name: 'Horn and Edge', desc: 'Break two of his horns, his sword tip and a back arm in one fight' },
  { id: 'vNohit', boss: 'demon', name: 'Untouched', desc: 'Defeat Vorn without being hit' },
  { id: 'vClash', boss: 'demon', name: 'Crossed Swords', desc: 'Win two clashes against Vorn in one fight' },
];
const featsOf = type => FEATS.filter(f => (f.boss || 'ashfang') === type);
const FEAT_REWARD = 1; // stat points per feat
// The first time a boss dies, it is worth this many times its XP. (So a hunter who wins first time keeps up with
// the gates' levels, and fighting a boss again pays no more than it did.)
const FIRST_KILL = 3;
const bossXp = (type, first) => (BOSSES[type].xp || 0) * (first ? FIRST_KILL : 1);
const FEAT_SAYS = `+${FEAT_REWARD} POINT${FEAT_REWARD === 1 ? '' : 'S'}`;

// What he starts with, and what levels and stat points add. Attack grows with each level as well, so
// points in other stats don't leave him far behind (player/player.js, ui/ui.js).
const STATS = {
  points: 3,                                        // stat points per level
  atk: 14, lvlAtk: 2, strAtk: 1,
  hp: 100, vitHp: 14,
  crit: 0.05, agiCrit: 0.01, agiSpd: 0.015, spdMax: 0.4, agiDash: 0.008, dashMin: 0.8,
  mp: 60, intMp: 6, intSkill: 0.1, skillMax: 2.5,
};
const STAT_INFO = [
  { id: 'str', name: 'STRENGTH', desc: `+${STATS.strAtk} attack` },
  { id: 'agi', name: 'AGILITY', desc: 'attack speed, crit, dash cooldown' },
  { id: 'vit', name: 'VITALITY', desc: `+${STATS.vitHp} health` },
  { id: 'int', name: 'INTELLECT', desc: `+${STATS.intMp} mana, +${Math.round(STATS.intSkill * 100)}% skill damage` },
];
// Gives back every stat point he has spent.
function resetStats(s) {
  const n = Object.values(s.stats).reduce((a, v) => a + v, 0);
  for (const st of STAT_INFO) s.stats[st.id] = 0;
  s.points += n;
  return n;
}

// Room sizes are ground units (see space/ground.js).
// The road to each boss is different every run: picks, mixes and xp are explained in world/layouts.js.
// (In the kennel, the first two rooms are the upper kennels and the next two the lower ones.) A gate's
// own enemies come most often. The rest are strays from gates that haven't opened yet. (Not in the first two rooms,
// which are all his first run takes: those are kennel wolves only, docs/plan/21 build 6.)
const ROOMS = [
  { art: 'kennel', xp: 72, picks: ['yard', 'columns', 'pens'], mixes: [
    [[['fangling', 3]], [['fangling', 3]]],
    [[['fangling', 2]], [['fangling', 4]]],
    [[['fangling', 4]], [['fangling', 3]]],
    [[['fangling', 2]], [['fangling', 4]]],
    [[['fangling', 2]], [['fangling', 3]]],
  ] },
  { art: 'kennel', xp: 85, picks: ['columns', 'pens', 'run', 'bridges'], mixes: [
    [[['fangling', 3]], [['fangling', 2], ['howler', 1]]],
    [[['fangling', 2], ['howler', 1]], [['fangling', 3]]],
    [[['fangling', 2]], [['fangling', 3]]],
    [[['fangling', 4]], [['fangling', 2], ['howler', 1]]],
    [[['fangling', 3]], [['fangling', 4]]],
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
    run: null,             // a run in progress, kept between floors and tries (world/run.js)
    mems: [],              // every memory he has ever taken (the unseen are offered first)
    loadout: ['rend', null, null, null],   // the skills on Q, E, R and T (data/skills.js)
    rank: 0,               // 0 for E, 1 for D, 2 for C: raised by exams (boss/exam.js)
    bellSkill: false, silkSkill: false, tholeSkill: false,
    tholeSeen: false,      // he only takes his time over changing once
    serpentSeen: 0,        // 1: it has been met, 2: it has drawn the sword
    chiyoSeen: 0,          // 1: she has been met, 2: she has changed. Each only takes its time once
    escharSeen: 0,         // 1: it has arrived, 2: its wings have come. Each only takes its time once
    grudge: {},            // how many times each boss has refused to rise (boss/arise.js)
    titles: [],            // won with the Red Gates' own feats (world/red.js)
    owed: [],              // shadows won but not raised yet, kept in case the game is closed first
    mats: {}, items: {}, worn: newWorn(),  // what he has gathered, made and is wearing (data/gear.js)
    keep: {},              // how many wins in a row each boss has left no keepsake (never shown)
    job: null,             // 'gloam' or 'mourn': the path chosen after Eschar (jobs/jobs.js)
    talents: {}, muts: {}, throneV: 2,               // learned talents, and which version of each skill is used (data/talents.js)
    said: {}, homes: 0,    // which lines he has heard at home, and how many times he has come home (data/talk.js)
    away: [],              // shadows sent through the Low Gate: [{ gate, types }] (shadows/dispatch.js)
    met: {},               // every kind he has killed, to call into the yard (world/yard.js)
    drills: {}, yard: 0,   // Brannoch's drills done, and how many times he has stepped into the ring
    tut: {},               // tutorial tips he has seen (ui/tutor.js)
    grades: {},            // his best fight grade with each boss, 0 D to 6 SSS (boss/grade.js)
    shown21: 1, cut21: 1, graveGiven: 0, crownKept: 0, treesSeen: [],   // plan 21: Gravecall and the crown open later now; old saves keep them (data/shown.js)
    again: {},             // FIGHT AGAIN's bests: { boss or 'boss.red': { best, dom, n } } (world/again.js)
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
  // Version 7 allowed one champion or a pack, never both. Version 8 went back to a mix, where one leads and
  // costs 1. Version 6 had that already, so only a save from version 7 is told.
  6: s => { s.news = []; return gainGrave(s); },
  // It also added Gravecall, for anyone who can raise the dead.
  7: s => {
    s.news = s.shadows.length > 1 ? ['squad'] : [];
    return gainGrave(s);
  },
  // Version 9 changed what stat points give, and they can be reset. Anyone who has spent some is told.
  8: s => {
    if (Object.values(s.stats).some(v => v > 0)) addNews(s, 'stats');
    s.version = 9; return s;
  },
  // Version 10 added gear and the Forge. Nothing is owed for earlier wins. Anyone who has played is told.
  9: s => {
    if (s.clears > 0 || s.level > 1) addNews(s, 'forge');
    s.version = 10; return s;
  },
  // Version 11 made materials drop by chance (the user's notes). Parts saved quietly become materials (fixGear).
  10: s => {
    if (s.clears > 0 || s.level > 1) addNews(s, 'drops');
    s.version = 11; return s;
  },
  // Version 12 keeps one shadow of each type. For each type with several, the best (grade, then level) is kept, and
  // everything the others earned goes into it, under the rule for repeat arises (up to PAST_CAP levels past his own).
  // As many bodies stand out as were deployed, so his squad is the same.
  11: s => {
    const by = new Map();
    for (const sh of s.shadows) { if (!by.has(sh.type)) by.set(sh.type, []); by.get(sh.type).push(sh); }
    let merged = false;
    s.shadows = [...by.values()].map(L => {
      const keep = [...L].sort((a, b) => b.grade - a.grade || (b.level || 1) - (a.level || 1) || (b.xp || 0) - (a.xp || 0))[0], def = SHADOW_DEFS[keep.type];
      if (L.length < 2 || !def) return keep;
      merged = true;
      let pool = 0;
      for (const o of L) if (o !== keep) { for (let lv = 1; lv < (o.level || 1); lv++) pool += shadowXpNeed(lv); pool += o.xp || 0; }
      const dep = L.filter(o => o.deployed).length;
      keep.deployed = dep > 0; keep.out = clamp(dep || 1, 1, def.field || 1);
      if (L.some(o => o.lead)) keep.lead = true; else delete keep.lead;
      keep.level = keep.level || 1; keep.xp = keep.xp || 0;
      feedXp(s, keep, pool);
      return keep;
    });
    if (merged) addNews(s, 'one');
    s.version = 12; return s;
  },
};

function gainGrave(s) {
  if (s.ariseUnlocked) { equipNew(s, 'grave'); addNews(s, 'grave'); }
  if (!s.news.length) delete s.news;
  s.version = 8;
  return s;
}
// Something to tell him in the hub, one thing a visit (ui/hub.js).
function addNews(s, id) { if (!Array.isArray(s.news)) s.news = []; if (!s.news.includes(id)) s.news.push(id); }

// A save as text, brought up to this build. Throws if it isn't one.
function readSave(raw) {
  const o = JSON.parse(raw);
  if (!o || typeof o !== 'object' || Array.isArray(o) || typeof o.level !== 'number' || !Array.isArray(o.shadows)) throw new Error('not a save');
  if ((o.version || 1) > SAVE_VERSION) throw new Error('newer');
  let s = Object.assign(newSave(), { version: 1 }, o);
  while (s.version < SAVE_VERSION && MIGRATIONS[s.version]) s = MIGRATIONS[s.version](s);
  if (typeof fixShown === 'function') fixShown(s, o);   // (data/shown.js: what an older save had stays)
  if (typeof fixCuts21 === 'function') fixCuts21(s, o);   // (data/shown.js: what plan 21 cut comes back as points)
  fixLoadout(s);
  if (!s.bosses || typeof s.bosses !== 'object') s.bosses = {};
  if (!s.grades || typeof s.grades !== 'object' || Array.isArray(s.grades)) s.grades = {};
  for (const t in s.grades) if (!(Number.isInteger(s.grades[t]) && s.grades[t] >= 0 && s.grades[t] < FGRADE.names.length)) delete s.grades[t];
  for (const sh of s.shadows) { sh.level = sh.level || 1; sh.xp = sh.xp || 0; gradeByLevel(sh); }
  fixAway(s);
  fixArise(s);
  fixSquad(s);
  fixTalents(s);
  fixGear(s);
  return s;
}

// Plan 21 build 9: the last good save from before this session is kept beside it (writeSave). If the save can't be
// read, that one is loaded instead, and the broken one is kept untouched under its own key.
const SAVE_BACKUP_KEY = 'gravecaller_save_backup';
const SAVE_BROKEN_KEY = 'gravecaller_save_broken';
function loadSave() {
  let raw = null;
  try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { return newSave(); }   // (storage unavailable: play without saving)
  if (!raw) return newSave();
  try { return readSave(raw); } catch (e) {
    if (e && e.message === 'newer') throw e;
    try { localStorage.setItem(SAVE_BROKEN_KEY, raw); } catch (e2) { /* full */ }
    try {
      const bak = localStorage.getItem(SAVE_BACKUP_KEY);
      if (bak) { const s = readSave(bak); G.saveNote = 'YOUR SAVE COULD NOT BE READ. THE BACKUP FROM YOUR LAST SESSION WAS LOADED'; return s; }
    } catch (e3) { /* the backup is no better */ }
    G.saveNote = 'YOUR SAVE COULD NOT BE READ. IT IS KEPT; LOAD A SAVE CODE OR FILE IN OPTIONS > SAVE';
    G.noSave = true;   // (nothing is written over it until he loads one or starts again)
    return newSave();
  }
}

// The save as a code to copy somewhere safe (Options, SAVE), and back. The code is the save's text in base 64
// behind a name, so a code pasted from anywhere else is known for what it is.
const SAVE_CODE = 'GRAVECALLER1:';
function saveCode(s) {
  Run.sync();
  const bytes = new TextEncoder().encode(JSON.stringify(s));
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return SAVE_CODE + btoa(bin);
}
// Returns { save } or { why } (said to the player as it is)
function fromSaveCode(text) {
  let t = String(text || '').trim();
  if (t.startsWith('{')) { try { return { save: readSave(t) }; } catch (e) { return { why: e.message === 'newer' ? 'That save is from a newer build of the game.' : 'That file is not a Gravecaller save.' }; } }
  t = t.replace(/\s+/g, '');
  if (!t.startsWith(SAVE_CODE)) return { why: t ? 'That is not a Gravecaller save code. A code starts with ' + SAVE_CODE : 'There was nothing to read.' };
  let raw;
  try { const bin = atob(t.slice(SAVE_CODE.length)); raw = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, c => c.charCodeAt(0))); }
  catch (e) { return { why: 'That code is damaged: part of it is missing or changed.' }; }
  try { return { save: readSave(raw) }; }
  catch (e) { return { why: e.message === 'newer' ? 'That save is from a newer build of the game.' : 'That code is damaged: part of it is missing or changed.' }; }
}

function writeSave() {
  if (G.trial || G.state === 'bestiary') return;   // nothing done in the bestiary or its trials counts
  if (G.lab || G.watch || G.noSave) return;         // nor in a lab fight (?lab), nor over a save that couldn't be read
  if (typeof Run !== 'undefined') Run.sync();       // (a run under way is kept with it: world/run.js)
  try {
    // the first write of a session keeps the save from before it as the backup (loadSave)
    if (!writeSave.backed) {
      writeSave.backed = true;
      const old = localStorage.getItem(SAVE_KEY);
      let good = false; try { good = !!old && !!readSave(old); } catch (e) { good = false; }   // (only one that reads)
      if (good) localStorage.setItem(SAVE_BACKUP_KEY, old);
    }
    localStorage.setItem(SAVE_KEY, JSON.stringify(G.save));
    G.saveFail = false;
  } catch (e) {
    if (!G.saveFail) { G.toast = { text: 'YOUR PROGRESS COULD NOT BE SAVED (THE BROWSER REFUSED). COPY A SAVE CODE IN OPTIONS > SAVE', t: 10 }; console.warn('save failed', e); }
    G.saveFail = true;
  }
}

// Settings, each with its default, so a file from an older build gets the new ones untouched (Options, ui/options.js)
const SETTING_DEFAULTS = () => ({
  style: 'A', blur: true, scenes: 'short',
  binds: {},                                                         // action -> [slot, slot], only where changed (core/binds.js)
  vol: { master: 100, music: 100, fx: 100, voice: 100, amb: 100, ui: 100 }, muteAway: false,
  shake: 100, flashes: 'full', numbers: 'all', fps: false,
  keysWindow: 'open', tutor: 'on', tips: true, holdChain: true, holds: 'hold', sprint: true, warnColours: 'usual',
});
function loadSettings() {
  const D = SETTING_DEFAULTS();
  let S;
  try { S = Object.assign(D, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch (e) { S = D; }
  S.vol = Object.assign(SETTING_DEFAULTS().vol, S.vol || {});
  if (!S.binds || typeof S.binds !== 'object') S.binds = {};
  if (!S.awayV) { S.muteAway = false; S.awayV = 1; }   // (before v0.47.5 it was on by default, and saved that way: the music now plays on while away)
  if (S.keysHidden !== undefined) { if (S.keysHidden) S.keysWindow = 'folded'; delete S.keysHidden; }   // (before v0.30.0: a fold, no more)
  return S;
}
// How much of a boss's scenes the hunter has already watched (its save's ...Seen), as far as playing them goes: with
// the cutscenes option on 'full', none, so every scene plays whole every time. What's saved is never changed by it
const sceneSeen = k => (G.settings && G.settings.scenes === 'full' ? 0 : G.save[k] || 0);

function writeSettings() {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(G.settings)); } catch (e) { /* ignore */ }
}

const xpCurve = level => 2 * (Math.floor(50 * Math.pow(level, 1.6)) + 30);
// Past level 20 every level costs what level 20 did (the user, 2026-12-08), so filling the whole Throne is a goal you can
// reach: about 44 hours of play after the story. (Shadows still use the curve: skills.js)
const XP_FLAT = 20;
const xpNeed = level => xpCurve(Math.min(level, XP_FLAT));

// Who fights beside him: as many as his Command allows. One of them leads. It costs 1, whatever its type
// costs, and if it's a champion its bond is on. The rest cost what they cost, so a second champion is dear.
const LEAD_COST = 1;
const isChampion = type => !!SHADOW_DEFS[type]?.big;
const costOf = sh => SHADOW_DEFS[sh.type].cost;
// How many bodies an entry stands as when it's out (a pack type, 1 to its field), and what it costs that way: the lead's
// first body costs LEAD_COST, every other body what its type costs.
const bodyN = sh => clamp(sh.out || 1, 1, SHADOW_DEFS[sh.type].field || 1);
const bodiesOf = sh => (sh.deployed ? bodyN(sh) : 0);
const costAs = (sh, lead) => (sh === lead ? LEAD_COST + (bodyN(sh) - 1) * costOf(sh) : bodyN(sh) * costOf(sh));
const dearest = list => list.reduce((best, s) => (!best || costOf(s) > costOf(best) || (costOf(s) === costOf(best) && s.grade > best.grade) ? s : best), null);
// The one leading, or null with nobody out. It is also the one a boss watches most.
const leadOf = shadows => shadows.find(s => s.deployed && s.lead) || dearest(shadows.filter(s => s.deployed));
// What those out cost, with this one leading.
const squadCost = (shadows, lead = leadOf(shadows)) => shadows.reduce((sum, s) => sum + (s.deployed ? costAs(s, lead) : 0), 0);
function setLead(save, lead) { for (const s of save.shadows) if (s === lead) s.lead = true; else delete s.lead; }

// His Command: what ranks and runs gave him, and the Sovereign talents (Deep Roster +1, Legion +2).
const cmdOf = s => (s.command || 0) + (s.talents && s.talents.roster1 === true ? 1 : 0) + (s.talents && s.talents.legion === true ? 2 : 0);
// Whether it could lead those out now.
const canLead = (save, sh) => sh.deployed && squadCost(save.shadows, sh) <= cmdOf(save);
// Who would lead if it came out, or null if it can't: whoever leads now, unless it is the first champion
// out, or it only fits if somebody else does.
function leadWith(save, sh) {
  const out = save.shadows.filter(s => s.deployed && s !== sh), now = leadOf(out), all = [...out, sh];
  const fits = l => l && all.reduce((sum, s) => sum + costAs(s, l), 0) <= cmdOf(save);
  return (isChampion(sh.type) && !(now && isChampion(now.type)) ? [sh, now] : [now, sh]).concat(dearest(all)).find(fits) || null;
}
// Whether it's away working (shadows/dispatch.js): then it can't come out until it's back.
const isAway = (save, sh) => (save.away || []).some(q => q.types.includes(sh.type));
const canDeploy = (save, sh) => !isAway(save, sh) && !!leadWith(save, { ...sh, out: 1 });
// Brings it out, with as many of its bodies as fit. Returns false if his Command won't stretch to one.
function deployShadow(save, sh) {
  if (isAway(save, sh)) return false;
  let lead = null;
  for (let n = bodyN(sh); n >= 1 && !lead; n--) { sh.out = n; lead = leadWith(save, sh); }
  if (!lead) return false;
  sh.deployed = true;
  setLead(save, lead);
  return true;
}
// Changes how many bodies a pack entry that's out stands as. Returns false if his Command won't stretch to it.
function setBodies(save, sh, n) {
  const was = sh.out;
  sh.out = clamp(n, 1, SHADOW_DEFS[sh.type].field || 1);
  if (sh.deployed && squadCost(save.shadows) > cmdOf(save)) { sh.out = was; return false; }
  return true;
}
function recallShadow(save, sh) {
  sh.deployed = false;
  setLead(save, leadOf(save.shadows.filter(s => s !== sh)));
}
// Makes sure those out can be, and that one of them leads: this one, if it's given. Small ones stay before
// big ones. Returns how many were sent back.
function fixSquad(save, lead = leadOf(save.shadows)) {
  let sent = 0;
  for (const s of save.shadows) if (s.deployed && isAway(save, s)) { s.deployed = false; sent++; }
  if (lead && !lead.deployed) lead = leadOf(save.shadows);
  if (lead) while (lead.out > 1 && costAs(lead, lead) > cmdOf(save)) lead.out--;
  let left = cmdOf(save) - (lead ? costAs(lead, lead) : 0);
  for (const s of [...save.shadows].filter(q => q.deployed && q !== lead).sort((a, b) => costOf(a) - costOf(b) || b.grade - a.grade)) {
    while (s.out > 1 && costAs(s, lead) > left) s.out--;
    if (costAs(s, lead) <= left) left -= costAs(s, lead); else { s.deployed = false; sent++; }
  }
  setLead(save, lead);
  return sent;
}

// Dominance decides the grade of a raised boss. It rewards a clean, aggressive kill.
function calcDominance(run, type = 'ashfang') {
  // docs/plan/03-bosses.md 2.3: dodges 25, counters 15, staggers 15, parts 15, speed 10, no potions 5,
  // few hits 15, and up to 10 for the boss's own trick (see BOSSES in boss/gates.js)
  const parts = [
    ['Perfect dodges', Math.min(run.perfects * 5, 25)],
    ['Counters', Math.min((run.counters || 0) * 7.5, 15)],
    ['Staggers', Math.min(run.staggers * 7.5, 15)],
    ['Parts broken', Math.min((run.parts || 0) * 7.5, 15)],
    ['Kill speed', run.time < BOSSES[type].par[0] ? 10 : run.time < BOSSES[type].par[1] ? 5 : 0],
    ['No potions', run.potions === 0 ? 5 : 0],
    ['Clean fight', Math.max(0, 15 - run.hits * 3)],
    BOSSES[type].trick(run),
  ];
  const total = Math.min(100, parts.reduce((a, p) => a + p[1], 0));
  let grade = 0;
  for (let i = 0; i < GRADE_MIN.length; i++) if (total >= GRADE_MIN[i]) grade = i;
  if (!run.red) grade = Math.min(grade, 3);   // (Marshal only in a Red Gate)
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

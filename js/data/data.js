'use strict';
// Game state, save data, and the numbers that define progression.

const SAVE_KEY = 'gravecaller_save_v1';
const SAVE_VERSION = 2;
const SETTINGS_KEY = 'gravecaller_settings';

// Shown in the bottom-right corner so playtest notes can say which build they were on.
// Bump the minor number each milestone, the patch number for fixes in between.
const GAME_VERSION = '0.2.0';
const BUILD_NAME = 'Milestone 1: Move and swing';

const GRADES = ['Common', 'Elite', 'Knight', 'Commander'];
const GRADE_MULT = [1, 1.3, 1.7, 2.2];
const GRADE_COL = ['#9aa4b8', '#5fd0ff', '#b48cff', '#ffcf5a'];
const GRADE_MIN = [0, 30, 55, 80]; // Dominance score needed for each grade

// Shadows you can own. `max` is how many of that type the roster holds.
const SHADOW_DEFS = {
  fangling: { name: 'Fangling', cost: 1, max: 4 },
  ridgeback: { name: 'Ridgeback', cost: 2, max: 2 },
  ashfang: { name: 'Ashfang', cost: 5, max: 1 },
};

const FEATS = [
  { id: 'nopot', name: 'Dry Fangs', desc: 'Defeat Ashfang without using a potion' },
  { id: 'fast', name: 'Swift Cull', desc: 'Defeat Ashfang in under 2:00' },
  { id: 'fang', name: 'Trophy Hunter', desc: "Break Ashfang's fang" },
  { id: 'nohit', name: 'Untouched', desc: 'Defeat Ashfang without being hit' },
  { id: 'dodge', name: 'Shadow Dancer', desc: 'Land 5 perfect dodges in one fight' },
];
const FEAT_REWARD = 2; // stat points per feat

const STAT_INFO = [
  { id: 'str', name: 'STRENGTH', desc: '+2 attack' },
  { id: 'agi', name: 'AGILITY', desc: 'attack speed, crit, dash cooldown' },
  { id: 'vit', name: 'VITALITY', desc: '+14 health' },
  { id: 'int', name: 'INTELLECT', desc: '+6 mana, +3% skill damage' },
];

// Room sizes are ground units (see space/ground.js); the floor shows at H × TILT on screen.
const ROOMS = [
  { W: 1400, H: 1300, waves: [[['fangling', 3]], [['fangling', 4]]] },
  { W: 1400, H: 1300, waves: [[['fangling', 3], ['ridgeback', 1]], [['fangling', 4], ['ridgeback', 1]]] },
  { W: 1600, H: 1500, boss: true },
];

function newSave() {
  return {
    level: 1, xp: 0, points: 0,
    stats: { str: 0, agi: 0, vit: 0, int: 0 },
    clears: 0, bestTime: null,
    ariseUnlocked: false, linkSkill: false,
    feats: {}, shadows: [], command: 3,
    version: SAVE_VERSION,
  };
}

// One step per save version. Version 1 (the first slice) had no version field; its data carries
// over unchanged.
const MIGRATIONS = {
  1: s => { s.version = 2; return s; },
};

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      let s = Object.assign(newSave(), { version: 1 }, JSON.parse(raw));
      while (s.version < SAVE_VERSION && MIGRATIONS[s.version]) s = MIGRATIONS[s.version](s);
      return s;
    }
  } catch (e) { /* storage unavailable: play without saving */ }
  return newSave();
}

function writeSave() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(G.save)); } catch (e) { /* ignore */ }
}

function loadSettings() {
  try { return Object.assign({ style: 'A' }, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch (e) { return { style: 'A' }; }
}

function writeSettings() {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(G.settings)); } catch (e) { /* ignore */ }
}

const xpNeed = level => Math.floor(50 * Math.pow(level, 1.6)) + 30;

// Command points in use. The most expensive deployed shadow is the Vanguard and costs 1.
function deployedCost(shadows) {
  const costs = shadows.filter(s => s.deployed).map(s => SHADOW_DEFS[s.type].cost);
  if (!costs.length) return 0;
  return costs.reduce((a, b) => a + b, 0) - Math.max(...costs) + 1;
}

function canDeploy(save, shadow) {
  const was = shadow.deployed;
  shadow.deployed = true;
  const ok = deployedCost(save.shadows) <= save.command;
  shadow.deployed = was;
  return ok;
}

function vanguardOf(shadows) {
  let best = null;
  for (const s of shadows) {
    if (s.deployed && (!best || SHADOW_DEFS[s.type].cost > SHADOW_DEFS[best.type].cost)) best = s;
  }
  return best;
}

// Dominance decides the grade of a raised boss. It rewards a clean, aggressive kill.
function calcDominance(run) {
  const parts = [
    ['Perfect dodges', Math.min(run.perfects * 6, 30)],
    ['Staggers', Math.min(run.staggers * 10, 20)],
    ['Fang broken', run.fang ? 20 : 0],
    ['Kill speed', run.time < 120 ? 15 : run.time < 180 ? 8 : 0],
    ['No potions', run.potions === 0 ? 10 : 0],
    ['Clean fight', Math.max(0, 20 - run.hits * 4)],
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
  player: null, enemies: [], allies: [], projectiles: [], hazards: [], souls: [],
  boss: null, room: null, run: null, results: null,
  settings: { style: 'A' },
  simTime: 0,
  mouseWorld: { x: 0, y: 0 },
  hitstop: 0, slowT: 0, tokens: 0, impact: null,
  lockInput: false, fade: 0, lvlBanner: 0, waveDelay: 0,
  cine: null, hold: 0,
};

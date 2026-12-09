'use strict';
// What a hunter is shown, by what he has done (docs/plan/21, build 2): a tab, a place at home or a row appears only
// once it does something for him. Every rule reads the save alone, so a save far along sees exactly what it saw
// before; only a new hunter sees less. Menus, places at home and tips all ask here, so they can't drift apart.

const Shown = {
  // the System window's tabs (ui/hub.js)
  tab(s, id) {
    switch (id) {
      case 'forge': return Shown.forge(s);
      case 'throne': return throneOpen(s);
      case 'feats': return Shown.mastery(s);
      case 'shadows': return s.shadows.length > 0 || !!s.ariseUnlocked;
      default: return true;   // status, skills, controls
    }
  },
  // the places at home (world/home.js): the gate, the slate and the yard are always there
  place(s, id) {
    switch (id) {
      case 'forge': return Shown.forge(s);
      case 'seat': return throneOpen(s);
      case 'desk': return Shown.mastery(s);
      case 'chest': return s.clears > 0 || Object.values(s.mats || {}).some(n => n > 0);
      case 'low': return s.rank >= 1 && s.shadows.length > 0;
      default: return true;
    }
  },
  // anything he could make, or has made
  forge: s => Object.keys(ITEMS).some(id => itemKnown(s, id)),
  // he has fought a boss, won or lost (s.bossMet is set when he falls to one: world/home.js)
  mastery: s => s.clears > 0 || !!s.bossMet,
  // the shadow lines on the Controls page and the Mastery tab's grade and chance rows
  shadows: s => !!s.ariseUnlocked,
  // ---- build 3: what opens when, spread out instead of all at the first Ashfang kill
  // how many bosses he has beaten (Ashfang is counted in s.clears, the rest in s.bosses)
  bossesBeaten: s => (s.clears > 0 ? 1 : 0) + Object.keys(s.bosses || {}).filter(t => t !== 'ashfang' && (s.bosses[t].clears || 0) > 0).length,
  bellBeaten: s => s.rank >= 1 || ((s.bosses || {}).bell || {}).clears > 0,
  // skills learned from boss parts (not by level, and not Gravecall)
  linkSkills: s => Object.keys(SKILLS).filter(id => id !== 'grave' && SKILLS[id].owned && ownsSkill(s, id)).length,
  // the crown, Authority and signatures (hold the Command key): a second boss beaten, or a shadow grown to level 2
  crown: s => !!s.ariseUnlocked && (!!s.crownKept || Shown.bossesBeaten(s) >= 2 || s.shadows.some(x => (x.level || 1) >= 2)),
  // Gravecall: the Bell Warden beaten (it was the first Ashfang kill before plan 21; a save that had it keeps it)
  grave: s => !!s.ariseUnlocked && (!!s.graveGiven || Shown.bellBeaten(s)),
  // each tree of the Throne, in the order they open; one with points in it is always shown
  tree(s, id) {
    if (!throneOpen(s)) return false;
    if (treeNodes(id).some(n => s.talents[n.id])) return true;
    switch (id) {
      case 'blade': case 'phantom': return true;
      case 'shadows': case 'sovereign': return Shown.crown(s);
      case 'vessel': return Shown.bellBeaten(s);
      case 'tempering': return s.rank >= 1;
      case 'skills': return Shown.linkSkills(s) >= 3 || s.rank >= 2;
      case 'umbra': return s.rank >= 2;
      default: return true;   // a job's Path tree: only there once he walks it (THRONE.tabs)
    }
  },
  // Trees shown now that weren't the last time he was home: for a note, and noted as seen
  newTrees(s) {
    const was = s.treesSeen || (s.treesSeen = []), now = THRONE.tabsFor(s).filter(id => !was.includes(id));
    if (now.length) { s.treesSeen.push(...now); }
    return was.length ? now : [];   // (the first trees, at the first kill, come with the Throne's own tip)
  },

  // the first tab of the System window that is shown, for when the one asked for isn't
  firstTab: s => (HUB_TABS.find(([id]) => Shown.tab(s, id)) || HUB_TABS[0])[0],
};

// On loading a save from before plan 21's build 3 (raw: the save as stored, without newSave's fields): whatever it
// already had, it keeps (Gravecall, the crown). Saves made since carry shown21.
// Plan 21 build 8a: fight grades no longer add to all stats, and Tempering's Tempered (+2 to every stat) is gone. A save
// from before gets the same back once: stat points for each boss's best grade (S 1, SS 2, SSS 3), and Tempered's
// talent point (dropping it from his talents frees the point), and Twin Versions' the same way (build 8d).
const CUT21 = { gradePts: [0, 0, 0, 0, 1, 2, 3] };
function fixCuts21(s, raw) {
  if (raw && raw.cut21) return;
  s.cut21 = 1;
  if (!raw) return;
  const back = { stats: 0, talent: 0 };
  for (const t in s.grades || {}) back.stats += CUT21.gradePts[s.grades[t]] || 0;
  if (s.talents && s.talents.tTempered) { delete s.talents.tTempered; back.talent++; }
  if (s.talents && s.talents.twinVer) { delete s.talents.twinVer; back.talent++; }
  s.twinVer = null;
  s.usedOld = 1;   // (versions of every skill stay shown: talents.js versionsShown)
  if (back.stats) s.points = (s.points || 0) + back.stats;
  if (back.stats || back.talent) s.cutBack = back;   // (said once at home: ui/hub.js)
}

function fixShown(s, raw) {
  if (raw && raw.shown21) return;
  s.graveGiven = s.ariseUnlocked ? 1 : 0;
  s.crownKept = s.ariseUnlocked ? 1 : 0;
  s.shown21 = 1;
}

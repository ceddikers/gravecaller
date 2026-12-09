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
      case 'shadows': return s.shadows.length > 0 || hasCrown(s);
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
  shadows: s => hasCrown(s),
  // the first tab of the System window that is shown, for when the one asked for isn't
  firstTab: s => (HUB_TABS.find(([id]) => Shown.tab(s, id)) || HUB_TABS[0])[0],
};

'use strict';
// HELP, a tab of the System window (plan 21, build 4): the controls, and every tip he has already been shown, to read
// again whenever he likes. Tips he hasn't met aren't listed (no spoilers). The tips are in ui/tutor.js.

const HELP_GROUPS = [['fight', 'FIGHTING'], ['gates', 'GATES'], ['shadows', 'SHADOWS'], ['bosses', 'BOSSES'], ['home', 'HOME']];
const HELP_GATES = new Set(['map', 'anchor', 'hall', 'glight', 'fire', 'fallen', 'mems', 'shop', 'hazard', 'champion', 'red', 'redGate', 'omens', 'gates']);
const HELP_SHADOWS = new Set(['squad', 'soul', 'crown', 'pair', 'wShadows', 'wAspect', 'wSockets', 'wSovereign', 'lowgate']);
// which group a tip goes in
function helpGroup(id) {
  if (HELP_SHADOWS.has(id)) return 'shadows';
  if (HELP_GATES.has(id)) return 'gates';
  if (TUT_HOME[id]) return 'home';
  if (Tut.must(id) && !TUT_MUST.has(id)) return 'bosses';   // (a boss's own rules)
  return 'fight';
}

const Help = { page: 'controls', group: 'fight', pick: null, top: 0 };

function drawHelpPanel(x, y, w, h) {
  if (Help.page === 'controls') drawControlsPanel(x, y, w, h); else drawTipsPage(x, y, w, h);
  // two pages, the keys and the tips: drawn last, so they sit on the panel's top edge
  [['controls', 'CONTROLS'], ['tips', 'TIPS']].forEach(([id, label], i) => {
    if (btn(x + w - 260 + i * 124, y + 14, 120, 30, label, { size: 10, gap: 1, active: Help.page === id }) && Help.page !== id) { Help.page = id; Sfx.play('ui', 0.5); }
  });
}

function drawTipsPage(x, y, w, h) {
  const s = G.save;
  panel(x, y, w, h, 'TIPS');
  const seen = Object.keys(TUTS).filter(id => s.tut && s.tut[id]);
  // the groups that have anything in them
  const groups = HELP_GROUPS.filter(([g]) => seen.some(id => helpGroup(id) === g));
  if (!groups.length) {
    txt('NO TIPS YET', x + w / 2, y + h / 2 - 8, 16, '#ffffff', 'center', 800, 3);
    txt('Each tip you are shown is kept here, to read again.', x + w / 2, y + h / 2 + 16, 12, '#9aa8cc', 'center', 600, 0);
    return;
  }
  if (!groups.some(([g]) => g === Help.group)) Help.group = groups[0][0];
  groups.forEach(([g, label], i) => {
    if (btn(x + 30 + i * 112, y + 64, 108, 28, label, { size: 10, gap: 1, active: Help.group === g }) && Help.group !== g) { Help.group = g; Help.pick = null; Help.top = 0; Sfx.play('ui', 0.5); }
  });
  const list = seen.filter(id => helpGroup(id) === Help.group);
  if (!list.includes(Help.pick)) Help.pick = list[0];
  // the list, scrolled by the wheel
  const ly = y + 106, rowH = 32, rows = Math.floor((h - 130) / rowH), most = Math.max(0, list.length - rows);
  if (Input.mouse.wheel && Input.mouse.x > x && Input.mouse.x < x + 280) { Help.top += Math.sign(Input.mouse.wheel); Input.mouse.wheel = 0; }
  Help.top = clamp(Help.top, 0, most);
  list.slice(Help.top, Help.top + rows).forEach((id, i) => {
    if (btn(x + 30, ly + i * rowH, 240, rowH - 4, TUTS[id].title, { size: 10, gap: 1, active: Help.pick === id })) Help.pick = id;
  });
  if (most > 0) txt(`${Help.top + 1}-${Math.min(list.length, Help.top + rows)} OF ${list.length}`, x + 150, y + h - 14, 10, '#86a8e0', 'center', 700, 1);
  // the one picked, in full
  const T = TUTS[Help.pick];
  if (!T) return;
  txt(T.title, x + 300, ly + 18, 16, '#ffffff', 'left', 800, 2);
  let lines = [];
  try { lines = T.say(); } catch (e) { lines = ['(This one only makes sense in its own fight.)']; }
  let yy = ly + 48;
  for (const l of lines) yy += txtWrap(l, x + 300, yy, w - 330, 13, '#d7e8ff') * 18 + 10;
}

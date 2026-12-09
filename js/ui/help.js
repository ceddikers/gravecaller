'use strict';
// HELP, a tab of the System window (plan 21, build 4): the controls, and every tip he has already been shown, to read
// again whenever he likes. Tips he hasn't met aren't listed (no spoilers). The tips are in ui/tutor.js.

const HELP_GROUPS = [['fight', 'FIGHTING'], ['gates', 'GATES'], ['finds', 'FINDS'], ['shadows', 'SHADOWS'], ['bosses', 'BOSSES'], ['home', 'HOME']];
const HELP_GATES = new Set(['map', 'anchor', 'hall', 'glight', 'fire', 'fallen', 'mems', 'shop', 'hazard', 'champion', 'red', 'redGate', 'omens', 'gates']);
const HELP_SHADOWS = new Set(['squad', 'soul', 'crown', 'pair', 'wShadows', 'wAspect', 'wSockets', 'wSovereign', 'lowgate']);
// which group a tip goes in
function helpGroup(id) {
  if (id.startsWith('find:')) return 'finds';
  if (HELP_SHADOWS.has(id)) return 'shadows';
  if (HELP_GATES.has(id)) return 'gates';
  if (TUT_HOME[id]) return 'home';
  if (Tut.must(id) && !TUT_MUST.has(id)) return 'bosses';   // (a boss's own rules)
  return 'fight';
}

const Help = { page: 'controls', group: 'fight', pick: null, top: 0 };

// FINDS (plan 21): the floor secrets, one idea with one first-time note (tutor.js 'finds'). Each gets a row in HELP
// once he has met it. near: whether he is by one now.
const FIND_HELP = {
  lost: { title: 'A LOST HUNTER', near: () => thingNear(LostHunter, 360), say: () => [`One of a party of four that never came out. Press ${Bind.label('command')} by them to learn who they were.`, "Find two of a party and its memory joins what fallen hunters offer. All four give a title."] },
  wound: { title: 'AN OLD WOUND', near: () => thingNear(OldWound, 360), say: () => ["Something the gate's boss left behind. Break it and one of the boss's parts starts the fight cracked."] },
  root: { title: 'THE OLD ROOT', near: () => thingNear(OldRoot, 360), say: () => ['An empty room with one great boon for this run, chosen from two.'] },
  leak: { title: 'A LEAK', near: () => thingNear(LeakRift, 420), say: () => ["A tear into another gate. Clear what comes out of it for one of that gate's boss keepsakes."] },
  taker: { title: 'THE UNDERTAKER, WANDERING', near: () => thingNear(WanderTaker, 420), say: () => ['He turns up in a hall with two boons, and one of them is free.'] },
  den: { title: 'A DEN', near: () => G.enemies.some(e => e.denChamp && !e.dead && dist(e, G.player) < 520), say: () => ['A hall with one lone marked enemy. Beat it and the next fallen hunter offers three memories instead of two.'] },
};
// called by the tips every frame of a run: the finds he is by now are met
function noteFinds(s) {
  for (const k in FIND_HELP) if (!(s.finds || {})[k] && FIND_HELP[k].near()) (s.finds = s.finds || {})[k] = 1;
}

function drawHelpPanel(x, y, w, h) {
  if (Help.page === 'controls') drawControlsPanel(x, y, w, h); else drawTipsPage(x, y, w, h);
  // two pages, the keys and the tips: drawn last, so they sit on the panel's top edge
  [['controls', 'CONTROLS'], ['tips', 'TIPS']].forEach(([id, label], i) => {
    if (btn(x + w - 260 + i * 124, y + 14, 120, 30, label, { size: 10, gap: 1, active: Help.page === id }) && Help.page !== id) { Help.page = id; Sfx.play('ui', 0.5); }
  });
}

const helpTip = id => (id && id.startsWith('find:') ? FIND_HELP[id.slice(5)] : TUTS[id]);

function drawTipsPage(x, y, w, h) {
  const s = G.save;
  panel(x, y, w, h, 'TIPS');
  const finds = Object.keys(FIND_HELP).filter(k => (s.finds || {})[k]).map(k => 'find:' + k);
  const seen = [...Object.keys(TUTS).filter(id => s.tut && s.tut[id] && id !== 'finds'), ...finds];
  // the groups that have anything in them
  const groups = HELP_GROUPS.filter(([g]) => seen.some(id => helpGroup(id) === g));
  if (!groups.length) {
    txt('NO TIPS YET', x + w / 2, y + h / 2 - 8, 16, '#ffffff', 'center', 800, 3);
    txt('Each tip you are shown is kept here, to read again.', x + w / 2, y + h / 2 + 16, 12, '#9aa8cc', 'center', 600, 0);
    return;
  }
  if (!groups.some(([g]) => g === Help.group)) Help.group = groups[0][0];
  groups.forEach(([g, label], i) => {
    if (btn(x + 30 + i * 104, y + 64, 100, 28, label, { size: 10, gap: 1, active: Help.group === g }) && Help.group !== g) { Help.group = g; Help.pick = null; Help.top = 0; Sfx.play('ui', 0.5); }
  });
  const list = seen.filter(id => helpGroup(id) === Help.group);
  if (!list.includes(Help.pick)) Help.pick = list[0];
  // the list, scrolled by the wheel
  const ly = y + 106, rowH = 32, rows = Math.floor((h - 130) / rowH), most = Math.max(0, list.length - rows);
  if (Input.mouse.wheel && Input.mouse.x > x && Input.mouse.x < x + 280) { Help.top += Math.sign(Input.mouse.wheel); Input.mouse.wheel = 0; }
  Help.top = clamp(Help.top, 0, most);
  list.slice(Help.top, Help.top + rows).forEach((id, i) => {
    if (btn(x + 30, ly + i * rowH, 240, rowH - 4, helpTip(id).title, { size: 10, gap: 1, active: Help.pick === id })) Help.pick = id;
  });
  if (most > 0) txt(`${Help.top + 1}-${Math.min(list.length, Help.top + rows)} OF ${list.length}`, x + 150, y + h - 14, 10, '#86a8e0', 'center', 700, 1);
  // the one picked, in full
  const T = helpTip(Help.pick);
  if (!T) return;
  txt(T.title, x + 300, ly + 18, 16, '#ffffff', 'left', 800, 2);
  let lines = [];
  try { lines = T.say(); } catch (e) { lines = ['(This one only makes sense in its own fight.)']; }
  let yy = ly + 48;
  for (const l of lines) yy += txtWrap(l, x + 300, yy, w - 330, 13, '#d7e8ff') * 18 + 10;
}

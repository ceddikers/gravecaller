'use strict';
// Screens: HUD, results, hub and menus. Screen-space only. Their parts (txt, panel, btn, bar, box)
// are in ui/pixui.js.

function drawBossIntro(b) {
  const t = b.t - (b.nameAt || 0), k = clamp(t / 0.4, 0, 1) * clamp((1.9 - t) / 0.3, 0, 1);
  letterbox(74 * k);
  ctx.globalAlpha = k;
  const B = BOSSES[b.type], [a, hi, dark, sub] = B.tones;
  box(90, 520, 6, 86, a); box(90, 520, 2, 86, hi); box(96, 522, 2, 86, dark);
  txt(B.name.toUpperCase(), 114, 574, B.size, '#ffffff', 'left', 800, 12);
  txt(B.title, 118, 604, 17, sub, 'left', 600, 8);
  // (plan 21: the fight after the first kill brings the moves held back from the first; framework.js MOVE_DEAL)
  if (b.newMoves === undefined) {
    const s = G.save;
    b.newMoves = !!(s && MOVE_DEAL[b.type] && !b.red && !G.again && !G.watch && !G.lab && bossRec(s, b.type).clears === 1 && !(s.newMoves || {})[b.type]);
    if (b.newMoves) (s.newMoves = s.newMoves || {})[b.type] = 1;
  }
  if (b.newMoves) txt(`${B.name.toUpperCase()} HAS NEW MOVES`, 118, 632, 12, '#ffd75a', 'left', 700, 4);
  ctx.globalAlpha = 1;
}

function letterbox(h) {
  box(0, 0, VW, h, '#000'); box(0, VH - h, VW, h, '#000');
}

function drawHud() {
  const p = G.player, s = G.save, b = G.boss, r = G.room;

  // room label and shadow squad
  txt(G.watch ? 'THE BESTIARY' : G.yard ? 'THE YARD' : G.again ? 'FIGHT AGAIN' : G.trial ? 'TRIAL' : G.exam ? EXAMS[G.exam.id].place : gateNow().name.toUpperCase(), 28, 36, 15, '#e4f2ff', 'left', 700, 4, 'line');
  txt(G.watch ? 'NOTHING IS EARNED HERE' : G.yard ? 'NOTHING IS EARNED HERE' : G.again ? Again.label() : G.trial ?`${KITS[G.trial.id].name.toUpperCase()}   WAVE ${Math.max(1, r.wave + 1)} / ${r.def.waves.length}` : G.exam ? EXAMS[G.exam.id].name : `${gateNow().rank}   ${r.floor ? (isRed() ? 'RED GATE' : 'FLOOR ' + (r.n + 1) + ' / 3') : r.def.boss ? 'BOSS' : 'ROOM ' + (r.i + 1) + ' / ' + (gateNow().rooms.length - 1) + (r.def.goal && !r.doors ? '   ' + GOALS[r.def.goal].name : '')}`, 28, 58, 12, '#a4bce4', 'left', 600, 2, 'line');
  // each deployed shadow, and how long until a fallen one is back
  // (the lead first, with its bond under it)
  const leads = leadOf(s.shadows), bondAt = bondNow();
  const squad = [...G.allies.filter(a => !a.temp), ...G.pools].sort((a, b) => (b.sh === leads) - (a.sh === leads));
  // his Command: how much the shadows out cost, of how much he has (as in the Shadows window)
  const cmdOn = (s.ariseUnlocked || s.shadows.length > 0) && !G.exam && !G.watch, top = cmdOn ? 108 : 84;
  if (cmdOn) {
    const used = squadCost(s.shadows), nums = `${used} / ${cmdOf(s)}`, nx = 28 + txtWidth('COMMAND', 11, 2) + 10;
    txt('COMMAND', 28, 88, 11, '#8fb4e8', 'left', 700, 2, 'line');
    txt(nums, nx, 88, 11, used > cmdOf(s) ? '#ff7a6a' : '#ffffff', 'left', 800, 0, 'line');
    for (let i = 0, d = nx + txtWidth(nums, 11) + 14; i < cmdOf(s); i++) diamond(d + i * 14, 84, 3, '#8a6cff', '#04050f', i < used ? 1 : 0, '#1c1448');
  }
  squad.forEach((a, i) => {
    const fallen = !a.maxHp, sh = a.sh, y = top + i * 26 + (bondAt && i ? 16 : 0);
    txt(SHADOW_DEFS[a.type].name.toUpperCase(), 28, y + 4, 11, fallen ? '#7c7898' : GRADE_COL[sh ? sh.grade : a.grade], 'left', 700, 2, 'line');
    if (sh) txt(String(sh.level), 168, y + 4, 11, fallen ? '#7c7898' : '#e4d8ff', 'right', 700, 0, 'line');
    bar(176, y - 5, 90, 6, fallen ? a.t / REFORM.time : a.hp / a.maxHp, fallen ? '#5c6490' : '#7a5cff');
    // the lead's bond, lit while it is ready
    if (!fallen && bondAt === a) {
      const k = bondReady(a), on = k >= 1;
      diamond(34, y + 20, 4, on ? '#c8b4ff' : '#6a5aa8', '#04050f', k, '#1c1448');
      txt(BONDS[a.type].name.toUpperCase(), 50, y + 24, 10, on ? '#c8b4ff' : '#8480a4', 'left', 700, 1, 'line');
    }
  });

  // health, mana, experience
  const hx = 28, hy = VH - 74;
  txt('LV ' + s.level, hx, hy - 12, 16, '#ffffff', 'left', 800, 2);
  drawHunterStatus(p, hx, hy);   // (buffs and debuffs over his health: ui/status.js)
  if (s.points > 0) txt(`${s.points} POINTS  [${Bind.label('status')}]`, hx + 70, hy - 12, 12, '#7fe0ff', 'left', 700, 2);
  bar(hx, hy, 280, 16, p.hp / p.maxHp, '#e0463c', p.hpLag / p.maxHp);
  txt(`${Math.ceil(p.hp)} / ${p.maxHp}`, hx + 274, hy + 14, 12, '#ffffff', 'right', 700);
  // dash charges: the dial by his head (ui/dial.js)
  drawDashDial(p);
  bar(hx, hy + 24, 220, 13, p.mp / p.maxMp, '#3f8cff');
  txt(`${Math.floor(p.mp)} / ${p.maxMp}`, hx + 214, hy + 36, 11, '#ffffff', 'right', 700);
  // what he is wearing, lit while it's ready
  Object.values(s.worn).filter(Boolean).forEach((id, i) => { const k = p.gearReady(id); diamond(hx + 236 + i * 20, hy + 30, 4, k >= 1 ? ITEMS[id].col : '#7886a8', '#04050f', k, '#141a38'); });
  bar(0, VH - 6, VW, 6, s.xp / xpNeed(s.level), '#5fd0ff');
  // and how far into this level he is, under the mana bar (the version is in the bottom-right corner)
  txt(`XP ${Math.floor(s.xp)} / ${xpNeed(s.level)}`, hx, VH - 13, 10, '#9fdcff', 'left', 700, 1, 'line');

  // action bar: LMB and RMB light up while a Riposte is ready; a blue diamond can counter
  const ready = p.stepT > 0, { n: nextN, free } = p.nextSmash(), next = smashFor(nextN), gold = free || p.pips >= 3, most = chainMax();
  const slots = [
    { key: Bind.label('light'), icon: 'chain', hot: ready },
    { key: Bind.label('heavy'), icon: 'smash', hot: ready, counter: next.counter },
    { key: Bind.label('dash'), icon: 'dash', cd: p.dashN > 0 ? 0 : p.dashCd, max: p.dashCdMax, count: p.dashN, tempo: p.tempo },
    ...SLOT_KEYS.map((k, i) => {
      const id = s.loadout[i], S = SKILLS[id], key = slotKey(i);
      const twin = id === 'shade' && twinStep();
      // (free while the sun swords are up, or while Rings is running)
      const cost = S && (p.sunReady() || (hasRoot('rings') && G.simTime < (p.ringsT || 0))) ? 0 : S && S.cost;
      return S ? { key, icon: id, cd: twin && p.shadeN > 0 ? 0 : p.cd[id], max: S.cd, count: twin ? p.shadeN : id === 'grave' && p.cd.grave <= 0 && !G.exam ? Math.max(Grave.least, Grave.ready().length) : undefined, cost, dim: p.mp < cost, counter: S.counter, tip: () => skillTip(id) } : { key, off: true };
    }),
    { key: Bind.label('command'), icon: 'order', cd: p.cd.f, max: 8, off: !s.ariseUnlocked },
    { key: Bind.label('potion'), icon: 'potion', count: p.potions, dim: p.potions === 0 },
    // GET UP from a knockdown (SPACE: pushing off the floor and springing clear), and its cooldown
    { key: 'GET UP', icon: 'uLegs', cd: p.upCd, max: p.upCdMax(), secs: true },
  ];
  const sw = 60, x0 = 334;
  slots.forEach((sl, i) => {
    // a press that couldn't go (player.js: deny): the slot shakes and is ringed red for a moment
    const dn = p.denied && p.denied.i === i ? G.time - p.denied.t : 9, no = dn < 0.3;
    const x = x0 + i * (sw + 6) + (no ? Math.round(Math.sin(dn * 70) * 3 * (1 - dn / 0.3)) : 0), y = VH - 78, off = sl.off || sl.dim;
    stamp(slotArt(sl.hot ? 'hot' : off ? 'off' : 'on'), x, y);
    if (sl.icon && !sl.off) stamp(iconArt(sl.icon, !!sl.dim), x + 12, y + 17);
    txt(sl.key, x + sw / 2, y + 15, txtWidth(sl.key, 11) > sw - 8 ? 9 : 11, off ? '#66748f' : '#ffffff', 'center', 800, 0, 'line');
    if (sl.cd > 0) {
      // the dark drains away one row of pixels at a time
      const rows = Math.ceil(23 * clamp(sl.cd / sl.max, 0, 1)) * 2;
      box(x + 4, y + 50 - rows, sw - 8, rows, 'rgba(2,3,12,0.7)');
      box(x + 4, y + 50 - rows, sw - 8, 2, '#7cc0ff');
    }
    if (sl.counter && !off) diamond(x + sw - 10, y + 44, 3, '#6ab8ff');
    if (no && dn < 0.22) { const c = '#e0404c'; box(x + 2, y + 2, sw - 4, 2, c); box(x + 2, y + 50, sw - 4, 2, c); box(x + 2, y + 2, 2, 50, c); box(x + sw - 4, y + 2, 2, 50, c); }
    if (sl.secs && sl.cd > 0) txt(sl.cd.toFixed(1), x + sw / 2, y + 48, 11, '#e8d8b0', 'center', 800, 0, 'line');
    // mana cost, bottom left: red while there isn't enough, gold while it's free
    if (sl.cost !== undefined) txt(String(sl.cost), x + 6, y + 48, 11, sl.cost === 0 ? '#ffd75a' : sl.dim ? '#ff7a6a' : '#7fb8ff', 'left', 800, 0, 'line');
    if (sl.count !== undefined) txt('x' + sl.count, x + sw - 6, y + 48, 11, '#5cff9a', 'right', 800, 0, 'line');
    // Deadly Tempo: a lit tick for each step of it
    if (sl.tempo) for (let k = 0; k < TN.tempo.most; k++) box(x + 6 + k * 10, y - 8, 8, 4, k < sl.tempo ? '#8ff0ff' : '#1a2444');
    if (sl.tip && G.sub === 'status') tipFor(x, y, sw, 54, sl.tip);
    else if (G.sub === 'play' && !sl.off && G.settings.tips !== false) hoverTip(i, x, y, sw, 54, () => slotTip(sl, s, p, next));
  });
  hoverTip.end();

  // Authority
  if (hasCrown(s)) drawCrown(x0 + slots.length * (sw + 6) + 10, VH - 112, p.auth, p.crownT);
  if (typeof drawPairBar === 'function') drawPairBar(x0 + slots.length * (sw + 6) + 10, VH - 64);   // (the Pair bar: shadows/pair.js)

  // chain pips: shows which finisher the next smash will be
  const cx = x0 + (slots.length * (sw + 6) - 6) / 2, cy = VH - 102;
  for (let i = 0; i < most; i++) {
    const lit = i < p.pips, x = cx - (most - 1) * 13 + i * 26;
    diamond(x, cy, 5, i === 4 && lit ? '#8ff0ff' : p.pips >= 3 ? '#ffd75a' : '#5fb4ff', '#04050f', lit ? 1 : 0, '#1a2444');
    // a glint on each lit one
    if (lit) for (const [gx, gy] of [[0, -16], [0, 14], [-16, 0], [14, 0]]) box(x + gx, cy + gy, 2, 2, p.pips >= 3 ? '#fff0b0' : '#a8dcff');
  }
  // held by something (silk, a chain, jaws): how to get out, and how many presses are left
  if (p.wrap && !p.dead) { txt('PRESS ANY ATTACK TO BREAK OUT', VW / 2, VH - 190, 14, '#ffd75a', 'center', 800, 3, 'line'); for (let i = 0; i < p.wrap.max; i++) diamond(VW / 2 - (p.wrap.max - 1) * 11 + i * 22, VH - 166, 5, '#ffd75a', '#04050f', i < p.wrap.n ? 1 : 0, '#1a2444'); }
  // knocked down: how to get up, or, after a press while it's cooling down, how long until it can
  if (p.state === 'knock' && p.kn && p.kn.down && !p.kn.upAt && !p.dead) {
    const note = G.simTime - p.upNoteT < 1.3;
    if (note) txt(`GET UP COOLDOWN: ${Math.max(0, p.upCd).toFixed(1)}s`, VW / 2, VH - 190, 14, Math.floor(G.time * 8) % 2 ? '#ff8a6a' : '#ffc0a8', 'center', 800, 3, 'line');
    else if (p.kdLying() && p.upCd <= 0) txt('SPACE: GET UP', VW / 2, VH - 190, 14, '#e8d8b0', 'center', 800, 3, 'line');
  }
  // (not while a boss's name is up: a long title runs across it)
  // (and only once a pip is lit: before that there is no heavy attack worth naming. Plan 21)
  if (!(b && b.state === 'intro') && (p.pips > 0 || p.flourish)) {
    if (next.counter) diamond(cx + txtWidth('HEAVY ATTACK: ' + next.name, 12, 3) / 2 + 14, cy - 24, 2, '#6ab8ff');
    txt('HEAVY ATTACK: ' + next.name, cx, cy - 18, 12, gold ? '#ffd75a' : '#cfe2ff', 'center', 700, 3, 'line');
  }
  // Heavy Rhythm: a notch for each different heavy attack landed, all lit while a Flourish is ready
  if (tal('rhythm')) for (let i = 0; i < TN.rhythm; i++) {
    const lit = p.flourish || i < p.rhythm.length, x = cx + (most - 1) * 13 + 30 + i * 12;
    box(x - 1, cy - 9, 8, 18, '#04050f'); box(x + 1, cy - 7, 4, 14, lit ? (p.flourish && Math.floor(G.time * 8) % 2 ? '#ffffff' : '#ffd75a') : '#1a2444');
  }

  // boss frame
  if (b && !['intro', 'corpse'].includes(b.state)) {
    const bw = 620, bx = VW / 2 - bw / 2, by = 44, B = BOSSES[b.type], [name, hp0] = b.act >= 2 ? B.act2 : ['#ffffff', '#d8392f'];
    // (during a mechanic, b.mech, he can't be hurt or staggered: both bars go grey)
    const mech = !!b.mech, hp = mech ? '#6c7084' : hp0;
    // name, health, stagger gauge and three part pips; no words for mechanics
    txt(b.barName || B.bar, VW / 2, by - 10, 15, name, 'center', 700, 5, 'line');
    // (a boss can draw its own bar: Hale and Hollow share one, burned from both ends)
    if (b.drawBar) b.drawBar(bx, by, bw, hp); else bar(bx, by, bw, 14, b.hp / b.maxHp, hp);
    for (const e of [-1, 1]) barEnd(VW / 2 + e * (bw / 2 + 4), by + 7, e, hp);
    if (!b.drawBar) {
      bar(bx + 110, by + 22, bw - 220, 6, b.stagger / PARTS.full, mech ? '#565a6a' : b.down ? '#ffffff' : '#ffd75a');
      tipFor(bx + 110, by + 18, bw - 220, 14, () => mech ? [['MECHANIC', 'title'], ["It can't be hurt or staggered until the mechanic is over. Do what it asks."]] : [['STAGGER', 'title'], ['Your hits fill it, heavy attacks most of all. Full, it knocks the boss down for a while: free hits.'], [b.down ? 'DOWN NOW' : `${Math.round(b.stagger / PARTS.full * 100)}% full`, 'num']]);
    }
    if (b.parts) Object.entries(b.parts).filter(([k]) => !(b.partHidden && b.partHidden(k))).forEach(([k, pt], i, all) => {
      // (the one being hit shakes a little, and its gold drains as it wears down)
      const px = VW / 2 + (i - (all.length - 1) / 2) * 28;
      diamond(px + (pt.broken ? 0 : partShake(pt, 1)), by + 46, 4, '#ffd75a', pt.broken ? '#3c4258' : '#8a6630', pt.broken ? 0 : pt.hp / pt.max, pt.broken ? '#10131f' : '#2a2010');
      tipFor(px - 12, by + 34, 24, 24, () => [[`PART: ${(pt.name || k).toUpperCase()}`, 'title'], [pt.broken ? 'Broken.' : 'Stand on its side of the boss with the cursor on it: your hits wear it down. Broken, it stops what the boss was doing and leaves something to forge.'], ...(pt.broken ? [] : [[`${Math.round(pt.hp / pt.max * 100)}% left`, 'num']])]);
    });
    // buffs and debuffs, and the enrage diamond (ui/status.js)
    drawBossStatus(b, bx, by, bw, by + (b.parts ? 60 : 36));
  }

  if (G.exam && G.exam.foe) drawMeasureBar(G.exam.foe);
  if (r.goal && r.goal.hud && !r.cleared) r.goal.hud();
  if (!b && !(r.goal instanceof HuntGoal && !r.cleared)) drawMarkedBar();   // (a champion that isn't the room's goal: world/goals.js)

  // level-up banner
  if (G.lvlBanner > 0) {
    ctx.globalAlpha = clamp(G.lvlBanner, 0, 1);
    const more = throneOpen(s) && talentsLeft(s) > 0;
    panel(VW / 2 - 210, 196, 420, more ? 86 : 64);
    txt('LEVEL UP', VW / 2, 224, 20, '#7fe0ff', 'center', 800, 8);
    if (more) txt(`${talentsLeft(s)} TALENT ${talentsLeft(s) === 1 ? 'POINT' : 'POINTS'} TO SPEND AT HOME`, VW / 2, 268, 12, '#ffe08a', 'center', 600, 2);
    txt(`LEVEL ${s.level}   -   PRESS [${Bind.label('status')}] TO SPEND ${s.points} POINTS`, VW / 2, 246, 12, '#cfeaff', 'center', 600, 2);
    ctx.globalAlpha = 1;
  }

  // controls reminder in the first room. H, or a click on it, folds it away (and that is remembered)
  // (none of the windows down the right while the status window is up: its own panels go there)
  G.keysBox = null;
  const side = G.sub !== 'status';
  if (r.i === 0 && !G.exam && !G.watch && side) drawKeys(s);
  if (G.yard && side) Yard.hud();   // (under the controls window: world/yard.js)
  const under = top + 4 + squad.length * 26 + (bondAt && squad.length ? 16 : 0);
  if (r.floor && side) Floor.hud(under);
  if (side) RunUI.hud(under);   // (what he carries this run, on floors and at the boss)
}

// The controls window. Attacks aren't listed: the action bar shows them, and says what each does when the
// mouse rests on it.
// CONTROLS WINDOW in Options: open, folded, or not there at all. Every key in it is the player's own.
function drawKeys(s) {
  if (G.settings.keysWindow === 'hidden') return;
  const shut = G.settings.keysWindow === 'folded', L = a => Bind.label(a);
  const lines = shut ? [] : [`${Bind.move()}  move`, `${L('dash')}  dash`, s.loadout.some((q, i) => i && q) ? `${Bind.skills()}  skills` : `${L('skill1')}  ${SKILLS[s.loadout[0]] ? SKILLS[s.loadout[0]].name : 'skill'}`, ...(hasCrown(s) ? [`${L('command')}  order   HOLD ${L('command')}  signatures`] : []), `${L('potion')}  potion   ${L('status')}  status`, ...(G.room && G.room.floor ? [`${Bind.both('map')}  map`] : []), 'ESC  pause'];
  const head = `CONTROLS  [${L('keys')}]  ${shut ? '+' : '-'}`;
  const w = Math.ceil(Math.max(txtWidth(head, 11, 2), ...lines.map(l => txtWidth(l, 12))) / 2) * 2 + 28, x = VW - 24 - w, h = 34 + lines.length * 20;
  slab(x, 22, w, h);
  txt(head, x + 14, 42, 11, '#7fa8d8', 'left', 700, 2);
  lines.forEach((l, i) => txt(l, x + 14, 64 + i * 20, 12, '#cfe2ff'));
  G.keysBox = { x, y: 22, w, h };
}
function toggleKeys() { if (G.settings.keysWindow === 'hidden') return; G.settings.keysWindow = G.settings.keysWindow === 'folded' ? 'open' : 'folded'; writeSettings(); }

// An action's key at the start of a sentence: "Left click", or "Press Q"
const keyWords = a => { const c = Bind.codes(a)[0]; return c === 'Mouse0' ? 'Left click' : c === 'Mouse2' ? 'Right click' : `Press ${Bind.name(c)}`; };

// What one key of the action bar does, kept short (the Status screen has the numbers).
function slotTip(sl, s, p, next) {
  if (SKILLS[sl.icon]) { const S = SKILLS[sl.icon]; return [[S.name, 'title'], [S.line], [`${S.cost} mana  ·  ${S.cd} s cooldown${S.counter ? '  ·  can counter' : ''}`, 'num']]; }
  return {
    chain: [['Light attack', 'title'], [`${keyWords('light')}.${G.settings.holdChain !== false ? ' Hold to keep swinging.' : ''} Each one fills a pip for your heavy attack.`]],
    smash: [['Heavy attack', 'title'], [`${keyWords('heavy')}. Uses all your pips: more pips, a stronger blow.`], [`Next: ${next.name[0] + next.name.slice(1).toLowerCase()}${next.counter ? ', can counter' : ''}`, 'num']],
    dash: [['Dash', 'title'], [`${keyWords('dash')}. Dodge just as a blow lands for a perfect dodge.`]],
    order: [['Command', 'title'], [`Tap ${Bind.label('command')} to send your shadows at what you aim at.${hasCrown(s) ? ` Hold ${Bind.label('command')} to spend Authority on a signature.` : ''}`]],
    potion: [['Potion', 'title'], [`Press ${Bind.label('potion')} to heal. ${p.potions} left.`]],
    uLegs: kdTip(p),
  }[sl.icon] || null;
}

// A tip for whatever the mouse has rested on for a moment (so one doesn't flicker up while aiming past it).
function hoverTip(id, x, y, w, h, make) {
  const m = Input.mouse;
  if (m.x < x || m.x > x + w || m.y < y || m.y > y + h) return;
  hoverTip.now = id;
  if (hoverTip.on !== id) { hoverTip.on = id; hoverTip.since = G.time; }
  if (G.time - hoverTip.since > 0.25) { const L = make(); if (L) Tip.lines = L; }
}
hoverTip.end = () => { if (hoverTip.now === undefined) hoverTip.on = undefined; hoverTip.now = undefined; };


// The plate under each key on the action bar: 'on', 'off' or 'hot'.
const slotArt = look => uiArt('slot' + look, 30, 28, (R, g) => {
  const off = look === 'off', hot = look === 'hot', W = 30;
  R(2, 0, W - 4, 27, '#03040f'); R(0, 2, W, 23, '#03040f'); R(1, 1, W - 2, 25, '#03040f'); R(2, 27, W - 4, 1, 'rgba(0,0,8,0.5)');
  R(2, 1, W - 4, 25, off ? '#2c3650' : hot ? '#e8fbff' : '#4a8cf0'); R(1, 2, W - 2, 23, off ? '#2c3650' : hot ? '#8ff0ff' : '#3470cc');
  shadeArea(g, 2, 2, W - 4, 23, off ? ['#131a30', '#0d1226'] : hot ? ['#2f86d8', '#1a56a8', '#103878'] : ['#1a3478', '#122558', '#0c1840']);
  R(3, 2, W - 6, 1, off ? '#1e2842' : hot ? '#c8f8ff' : '#3a68bc');
});

const fmtTime = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

function drawResults() {
  const res = G.results, s = G.save;
  if (res.rollDone) { drawRollResults(res); return; }   // (the Roll: world/roll.js. Not res.roll: that is the Arise dice)
  if (res.again) { drawAgainResults(res); return; }   // (a boss fought again: world/again.js)
  box(0, 0, VW, VH, 'rgba(0,0,0,0.55)');
  const x = VW / 2 - 330, y = 56, w = 660, h = 610;
  panel(x, y, w, h, res.red ? 'RED GATE CLEARED' : 'GATE CLEARED');
  txt('CLEAR TIME', x + 50, y + 96, 13, 'rgba(180,210,255,0.8)', 'left', 600, 3);
  txt(fmtTime(res.time), x + w - 50, y + 96, 18, '#ffffff', 'right', 800, 2);
  txt(res.firstKill ? `XP   FIRST KILL: BOSS XP × ${FIRST_KILL}` : 'EXPERIENCE', x + 50, y + 124, 13, res.firstKill ? '#ffd75a' : 'rgba(180,210,255,0.8)', 'left', 600, 3);
  txt('+' + res.xp, x + w - 50, y + 124, 18, '#7fe0ff', 'right', 800, 2);

  txt('DOMINANCE', x + 50, y + 168, 14, '#cfeaff', 'left', 700, 4);
  res.dom.parts.forEach((pt, i) => {
    const yy = y + 194 + i * 24;
    txt(pt[0].toUpperCase(), x + 70, yy, 12, 'rgba(200,220,255,0.75)', 'left', 600, 2);
    txt('+' + pt[1], x + w - 50, yy, 13, pt[1] > 0 ? '#ffffff' : 'rgba(160,180,210,0.4)', 'right', 700);
  });
  const ty = y + 194 + res.dom.parts.length * 24 + 12;
  box(x + 50, ty - 20, w - 100, 2, '#2f66cc');
  txt('TOTAL', x + 70, ty + 4, 14, '#cfeaff', 'left', 700, 3);
  txt(`${res.dom.total}   ${GRADES[res.dom.grade].toUpperCase()}`, x + w - 50, ty + 4, 18, GRADE_COL[res.dom.grade], 'right', 800, 2);

  const type = G.boss ? G.boss.type : gateNow().boss, kind = res.kind || type, sh = s.shadows.find(v => v.type === kind), mine = featsOf(type);
  const name = shadeName(kind).toUpperCase(), lost = res.odds && !res.won;
  const line = lost ? `${name} REFUSED.  NEXT TIME: AT LEAST ${ariseOdds(s, kind, 0).total}%`
    : res.odds ? `${name} RAISED AT ${GRADES[res.dom.grade].toUpperCase()} TIER`
      : res.won ? `SHADOW TIER UP: ${GRADES[res.prev].toUpperCase()} > ${GRADES[res.dom.grade].toUpperCase()}`
        : `SHADOW STAYS ${GRADES[sh ? sh.grade : 0].toUpperCase()} - A CLEANER KILL RAISES IT`;
  // a boss he already had: half a level for its shadow, every kill
  if (res.fed) txt(`${name}'S SHADOW  +${Math.round(res.fed.share * 100)}% OF A LEVEL${res.fed.up ? `  ·  NOW LEVEL ${sh.level}` : ''}`, VW / 2, ty + 64, 11, '#c8b4ff', 'center', 700, 1);
  txt(line, VW / 2, ty + 44, 14, lost ? BOSSES[type].tones[1] : res.won ? '#b49cff' : 'rgba(200,220,255,0.7)', 'center', 700, 2);

  const fy = ty + (res.fed ? 90 : 76);
  if (res.newFeats.length) {
    // one under another, or in two columns when there are too many for that
    // (in two columns there is no room to say CHALLENGE on each)
    const two = res.newFeats.length + (res.mastered ? 1 : 0) + (res.titles || []).length > 3;
    const L = res.newFeats.map(f => `${two ? '' : 'CHALLENGE: '}${f.name.toUpperCase()}   ${FEAT_SAYS}`);
    if (res.mastered) L.push('ALL FIVE   +1 TALENT POINT');
    for (const t of res.titles || []) L.push(`TITLE EARNED: ${t.toUpperCase()}`);
    L.forEach((l, i) => txt(l, VW / 2 + (two ? (i % 2 ? 150 : -150) : 0), fy + (two ? Math.floor(i / 2) : i) * 22, two ? 11 : 13, '#ffd75a', 'center', 700, two ? 1 : 2));
  } else {
    txt(`CHALLENGES ${mine.filter(f => s.feats[f.id]).length} / ${mine.length}  -  THE DESK AT HOME SHOWS WHAT IS LEFT`, VW / 2, fy, 12, 'rgba(200,220,255,0.6)', 'center', 600, 2);
  }
  if (btn(x + 60, y + h - 70, 250, 46, 'RETURN HOME')) Hub.enter(res.woke ? 'throne' : s.points > 0 ? 'status' : talentsLeft(s) > 0 ? 'throne' : anyForge(s) ? 'forge' : 'shadows');
  drawSpoils(res.spoils, x + w + 16, y, 270);
  drawGradeCard(res, x - 196, y);   // (boss/grade.js)
  if (btn(x + w - 310, y + h - 70, 250, 46, res.red ? 'RED GATE AGAIN' : 'RUN AGAIN')) Loading.go(Loading.gate(G.gate, res.red), () => { if (res.red) RedGate.start(); else startRun(); });
}

function drawDead() {
  box(0, 0, VW, VH, 'rgba(20,0,0,0.6)');
  txt('YOU DIED', VW / 2, 300, 72, '#ff5a4a', 'center', 800, 20);
  if (G.exam) {
    txt(EXAMS[G.exam.id].boss ? 'YOU CAN TRY AGAIN WHENEVER YOU LIKE' : 'YOU CAN TAKE THE EXAM AGAIN WHENEVER YOU LIKE', VW / 2, 340, 14, 'rgba(255,200,190,0.8)', 'center', 600, 3);
    if (btn(VW / 2 - 270, 400, 250, 46, 'RETURN HOME')) endExam();
    else if (btn(VW / 2 + 20, 400, 250, 46, 'TRY AGAIN')) startExam(G.exam.id);
    return;
  }
  if (G.again) {
    txt(G.roll ? `THE ROLL ENDS AT ${BOSSES[G.roll.list[G.roll.i]].name.toUpperCase()}: ${G.roll.i} OF ${G.roll.list.length} BEATEN` : 'NOTHING IS LOST. IT WAS ONLY PRACTICE', VW / 2, 340, 14, 'rgba(255,200,190,0.8)', 'center', 600, 3);
    if (btn(VW / 2 - 270, 400, 250, 46, Again.back(), { size: Again.back().length > 12 ? 11 : undefined })) Again.leave();
    else if (btn(VW / 2 + 20, 400, 250, 46, G.roll ? 'ROLL AGAIN' : 'TRY AGAIN')) Again.retry();
    return;
  }
  if (G.room.floor) {
    // on a dungeon floor he gets up at his fire, on the same floor
    txt(hasDeal('pall') && !G.room.pallUsed ? 'THE PALL: YOU RISE WHERE YOU FELL. WHAT YOU BROKE STAYS BROKEN' : G.room.fire ? 'YOU RISE AT THE FIRE. WHAT YOU BROKE STAYS BROKEN' : 'YOU RISE WHERE YOU CAME IN. WHAT YOU BROKE STAYS BROKEN', VW / 2, 340, 14, 'rgba(255,200,190,0.8)', 'center', 600, 4);
    if (btn(VW / 2 - 270, 400, 250, 46, 'RETURN HOME')) Hub.enter('status');
    if (btn(VW / 2 + 20, 400, 250, 46, 'RISE')) Floor.rise();
    return;
  }
  const boss = !G.trial && G.room.def.boss;
  // a Red boss: three tries, then the gate throws him out (world/red.js)
  if (boss && isRed() && RedGate.triesLeft() <= 0) {
    txt(`THE GATE THROWS YOU OUT. ${RED.tries} TRIES ARE SPENT`, VW / 2, 340, 14, '#ff8a90', 'center', 600, 4);
    txt('WHAT YOU GATHERED HERE IS LOST. XP AND SHADOWS ARE KEPT', VW / 2, 364, 12, 'rgba(255,200,190,0.8)', 'center', 600, 3);
    if (btn(VW / 2 - 125, 400, 250, 46, 'RETURN HOME')) Hub.enter('status');
    return;
  }
  if (boss && isRed()) txt(`${RedGate.triesLeft()} OF ${RED.tries} TRIES LEFT AT ${bossInfo().name.toUpperCase()}`, VW / 2, 196, 13, '#ff8a90', 'center', 700, 3);
  if (isRed() && !G.trial) txt('LEAVE AND WHAT YOU GATHERED HERE IS LOST', VW / 2, boss ? 220 : 196, 13, '#ff8a90', 'center', 600, 3);
  if (!G.trial) txt((isRed() ? 'XP AND SHADOWS ARE KEPT' : 'XP, SHADOWS AND GRAVE SALT ARE KEPT') + (boss ? `. TRY AGAIN STARTS AT ${bossInfo().name.toUpperCase()}` : ''), VW / 2, 340, 14, 'rgba(255,200,190,0.8)', 'center', 600, 4);
  if (boss && Run.on() && (G.run.mems.length || G.run.deals.length)) txt("AND YOU KEEP THIS RUN'S MEMORIES AND BOONS", VW / 2, 364, 12, '#9fd0ff', 'center', 600, 3);
  if (G.trial) {
    if (btn(VW / 2 - 270, 400, 250, 46, 'LEAVE TRIAL')) endTrial();
    else if (btn(VW / 2 + 20, 400, 250, 46, 'TRY AGAIN')) startTrial(G.trial.id);
    return;
  }
  if (btn(VW / 2 - 270, 400, 250, 46, 'RETURN HOME')) Hub.enter('status');
  // (at the boss, he keeps what the run gave him: memories, boons and grave lights)
  if (btn(VW / 2 + 20, 400, 250, 46, 'TRY AGAIN')) startRun(boss ? G.room.i : 0, boss && Run.on() ? Run.kept() : null);
}

// ------------------------------------------------------------------ Menus

function drawStatusPanel(x, y, w, h) {
  const s = G.save;
  panel(x, y, w, h, s.points > 0 ? 'LEVEL UP' : 'STATUS');
  // derived numbers come from a throwaway player so the hub can show them too
  const p = G.state === 'run' ? G.player : (drawStatusPanel.tmp = drawStatusPanel.tmp || new Player());
  p.recalc();
  txt(`${rankOf(s)}-RANK HUNTER`, x + 50, y + 98, 14, 'rgba(180,210,255,0.8)', 'left', 600, 4);
  txt('LEVEL ' + s.level, x + 50, y + 132, 30, '#ffffff', 'left', 800, 3);
  bar(x + 250, y + 116, w - 300, 8, s.xp / xpNeed(s.level), '#5fd0ff');
  txt(`${s.xp} / ${xpNeed(s.level)} XP`, x + w - 50, y + 106, 12, 'rgba(200,220,255,0.7)', 'right', 600, 1);

  const derived = [['HEALTH', p.maxHp], ['MANA', p.maxMp], ['ATTACK', Math.round(p.atkP)], ['CRIT', Math.round(p.crit * 100) + '%'], ['SPEED', Math.round(p.aspd * 100) + '%']];
  derived.forEach((d, i) => {
    const dx = x + 50 + i * ((w - 100) / 5);
    tipFor(dx - 6, y + 156, (w - 100) / 5, 54, () => derivedTip(d[0], p, s.stats));
    txt(d[0], dx, y + 172, 11, 'rgba(180,210,255,0.7)', 'left', 600, 2);
    txt(String(d[1]), dx, y + 202, 20, '#ffffff', 'left', 800);
  });

  txt(s.points > 0 ? `POINTS AVAILABLE: ${s.points}` : 'NO POINTS TO SPEND', x + 50, y + 250, 14, s.points > 0 ? '#7fe0ff' : 'rgba(180,210,255,0.5)', 'left', 700, 3);
  // only in the hub, so nobody changes build partway through a gate
  if (G.state === 'hub') {
    const spent = Object.values(s.stats).some(v => v > 0), armed = spent && drawStatusPanel.armed > G.time, bx = x + w - 230, by = y + 230;
    tipFor(bx, by, 190, 32, () => [['Reset points', 'title'], ['Get back every stat point you have spent.'], ['Free, and as often as you like.']]);
    if (btn(bx, by, 190, 32, armed ? 'SURE? CLICK AGAIN' : 'RESET POINTS', { size: 11, gap: 1, disabled: !spent })) {
      if (armed) { resetStats(s); p.recalc(); G.player.recalc(); drawStatusPanel.armed = 0; writeSave(); Sfx.play('unlearn'); }
      else drawStatusPanel.armed = G.time + 3;
    }
  }
  // the titles he has earned, at home (the window is shorter in a gate)
  if (G.state === 'hub') {
    drawTitleRow(x + 50, y + 512, w - 100);   // (a title to wear, and a scarf: below)
  }
  STAT_INFO.forEach((st, i) => {
    const yy = y + 280 + i * 58;
    rowPlate(x + 40, yy, w - 80, 48);
    tipFor(x + 40, yy, w - 80, 48, () => statTip(st, p, s.stats));
    txt(st.name, x + 60, yy + 30, 15, '#cfeaff', 'left', 700, 4);
    txt(String(s.stats[st.id]), x + 250, yy + 32, 22, '#ffffff', 'left', 800);
    // (what his shadows add, in violet: shadows/aspects.js)
    const asp = typeof aspectsNow === 'function' ? aspectsNow()[st.id] || 0 : 0, ax = x + 250 + txtWidth(String(s.stats[st.id]), 22, 0) + 6;
    if (asp) txt('+' + asp, ax, yy + 30, 14, '#b49cff', 'left', 800, 1);
    txt(st.desc, Math.max(x + 310, ax + (asp ? txtWidth('+' + asp, 14, 1) + 12 : 0)), yy + 30, 12, 'rgba(200,220,255,0.8)');
    if (btn(x + w - 100, yy + 6, 44, 36, '+', { disabled: s.points <= 0, size: 20 })) {
      s.stats[st.id]++; s.points--;
      if (G.state === 'run') {
        const before = G.player.maxHp;
        G.player.recalc();
        G.player.hp += G.player.maxHp - before;
      }
      writeSave();
    }
  });
}

const pc = v => Math.round(v * 1000) / 10 + '%';

// What a stat gives now, and what one more point would give.
function statTip(st, p, n) {
  const q = Object.create(Player.prototype), real = G.save;
  G.save = { ...real, stats: { ...n, [st.id]: n[st.id] + 1 } };
  q.recalc();
  G.save = real;
  const N = STATS, then = (a, b) => (a === b ? `${a} (as high as it goes)` : `${a}, then ${b}`);
  const asp = typeof aspectsNow === 'function' ? aspectsNow()[st.id] || 0 : 0;
  return [[st.name[0] + st.name.slice(1).toLowerCase(), 'title'], ...(asp ? [[`+${asp} from your shadows' Aspects, counted in the numbers below`, 'num']] : []), ...{
    str: () => [[`Attack: +${N.strAtk} a point`], [then(Math.round(p.atkP), Math.round(q.atkP)), 'num']],
    agi: () => [[`Attack speed: +${pc(N.agiSpd)} a point, up to +${pc(N.spdMax)}`], [then(pc(p.aspd), pc(q.aspd)), 'num'], [`Crit chance: +${pc(N.agiCrit)} a point`], [then(pc(p.crit), pc(q.crit)), 'num'], [`Dash charge back: -${N.agiDash} s a point, down to ${N.dashMin} s`], [then(p.dashCdMax.toFixed(3) + ' s', q.dashCdMax.toFixed(3) + ' s'), 'num']],
    vit: () => [[`Health: +${N.vitHp} a point`], [then(p.maxHp, q.maxHp), 'num']],
    int: () => [[`Mana: +${N.intMp} a point`], [then(p.maxMp, q.maxMp), 'num'], [`Skill damage: +${pc(N.intSkill)} a point, up to +${pc(N.skillMax)}`], [then(pc(p.skillP), pc(q.skillP)), 'num']],
  }[st.id]()];
}
function derivedTip(name, p, n) {
  const N = STATS, L = G.save.level;
  const gr = gradeK() > 1 ? [[`Fight grades: +${gradePct()}% (the best grade with each boss, S or better)`, 'num']] : [];
  return {
    HEALTH: () => [['Health', 'title'], [`${N.hp} + ${n.vit} Vitality × ${N.vitHp}${G.save.worn.armour ? ` + ${GEAR.hp} armour` : ''}${gr.length ? ` + ${gradePct()}%` : ''} = ${p.maxHp}`, 'num'], ...gr],
    MANA: () => [['Mana', 'title'], [`${N.mp} + ${n.int} Intellect × ${N.intMp}${gr.length ? ` + ${gradePct()}%` : ''} = ${p.maxMp}`, 'num'], ...gr, ['Back each second: 2. Light attack hit: 3. Heavy attack hit: 6. Perfect dodge: 10.']],
    ATTACK: () => [['Attack', 'title'], [`${N.atk} + ${(L - 1) * N.lvlAtk} levels + ${n.str * N.strAtk} Strength${G.save.worn.weapon ? ` + ${GEAR.atk} weapon` : ''}${gr.length ? ` + ${gradePct()}%` : ''} = ${Math.round(p.atkP)}`, 'num'], ...gr, [`Each level gives ${N.lvlAtk} attack, whatever you spend points on.`], ['Every hit is attack × the move\'s own number, give or take 7%.']],
    CRIT: () => [['Crit chance', 'title'], [`${pc(N.crit)} + ${n.agi} Agility × ${pc(N.agiCrit)}${gr.length ? ` + ${gradePct()}%` : ''} = ${pc(p.crit)}`, 'num'], ...gr, [`A crit deals × ${CRIT} damage. From behind, the chance is ${BACK.crit * 100}% higher.`]],
    SPEED: () => [['Attack speed', 'title'], [`100% + ${n.agi} Agility × ${pc(N.agiSpd)}, up to ${pc(1 + N.spdMax)} = ${pc(p.aspd)}`, 'num']],
  }[name]();
}

function drawFeatsPanel(x, y, w, h) {
  const s = G.save, open = Object.keys(GATES).filter(id => gateOpen(s, id)).map(id => GATES[id].boss), type = open.includes(Hub.boss) ? Hub.boss : 'ashfang', B = BOSSES[type], R = B.record(s), list = featsOf(type);
  panel(x, y, w, h, `${B.name.toUpperCase()}: CHALLENGES`);
  // a button for each boss, as wide as its name, from the right
  if (open.length > 1) {
    const nameOf = t => BOSSES[t].name.replace('The ', '').toUpperCase(), pad = Math.min(36, (w - 80 - 8 * (open.length - 1) - open.reduce((n, t) => n + txtWidth(nameOf(t), 11, 1), 0)) / open.length - 2);
    let bx = x + w - 40;
    for (const t of [...open].reverse()) {
      const name = nameOf(t), bw = Math.ceil((txtWidth(name, 11, 1) + pad) / 2) * 2;
      bx -= bw;
      if (btn(bx, y + 66, bw, 28, name, { size: 11, gap: 1, active: t === type })) Hub.boss = t;
      bx -= 8;
    }
  }
  { // clears, best time, its shadow and his best fight grade (boss/grade.js), spread along one line
    const sh = s.shadows.find(v => v.type === type), bg = bestGrade(s, type);
    const items = [
      ['CLEARS', String(R.clears), '#ffffff'],
      ['BEST TIME', R.best === null ? '-' : fmtTime(R.best), '#ffffff'],
      ['SHADOW', sh ? GRADES[sh.grade].toUpperCase() : 'NOT RAISED', sh ? GRADE_COL[sh.grade] : 'rgba(200,220,255,0.5)'],
      ['GRADE', bg >= 0 ? FGRADE.names[bg] : '-', bg >= 0 ? FGRADE.col[bg] : 'rgba(200,220,255,0.5)'],
    ].filter(([a]) => a !== 'SHADOW' || Shown.shadows(s)).map(([a, b, c]) => ({ a, b, c, wa: txtWidth(a, 12, 2), wb: txtWidth(b, 13, 2) }));
    const total = items.reduce((n, q) => n + q.wa + 10 + q.wb, 0), gap = Math.floor((w - 100 - total) / (items.length - 1));
    let ix = x + 50;
    for (const q of items) {
      txt(q.a, ix, y + 116, 12, 'rgba(200,220,255,0.7)', 'left', 600, 2);
      txt(q.b, ix + q.wa + 10, y + 116, 13, q.c, 'left', 800, 2);
      if (q.a === 'GRADE') tipFor(ix - 4, y + 100, q.wa + q.wb + 18, 24, () => gradeTip(s, type));
      ix += q.wa + 10 + q.wb + gap;
    }
  }
  const sh = s.shadows.find(v => v.type === type);
  list.forEach((f, i) => {
    const yy = y + 134 + i * 52, done = !!s.feats[f.id];
    rowPlate(x + 40, yy, w - 80, 44, done ? 'gold' : 'blue');
    txt(done ? 'DONE' : 'OPEN', x + 60, yy + 28, 11, done ? '#ffd75a' : 'rgba(160,180,210,0.5)', 'left', 800, 2);
    txt(f.name.toUpperCase(), x + 120, yy + 20, 14, done ? '#ffd75a' : '#ffffff', 'left', 700, 3);
    txt(f.desc, x + 120, yy + 38, 12, 'rgba(200,220,255,0.8)');
    txt(FEAT_SAYS, x + w - 60, yy + 20, 12, done ? 'rgba(255,215,90,0.7)' : '#7fe0ff', 'right', 700, 2);
  });
  const gy = y + 134 + list.length * 52 + 26;
  if (Shown.shadows(s)) {
  txt('SHADOW TIER BY DOMINANCE', x + 50, gy, 12, 'rgba(180,210,255,0.8)', 'left', 600, 3);
  { // each grade right after the last, with the spare room shared out between them
    const L = GRADES.map((g, i) => `${g.toUpperCase()} ${GRADE_MIN[i]}+`), W = L.map(s => txtWidth(s, 13, 1) * 1.1);
    const gap = Math.max(14, Math.floor((w - 100 - W.reduce((a, b) => a + b, 0)) / (L.length - 1)));
    let gx = x + 50;
    L.forEach((s, i) => { txt(s, gx, gy + 26, 13, GRADE_COL[i], 'left', 700, 1); gx += W[i] + gap; });
  }
  if (sh) txt('A cleaner kill raises the shadow\'s tier, and that never fails.', x + 50, gy + 54, 12, 'rgba(200,220,255,0.65)', 'left', 600, 0.5);
  else {
    // the chance: what he has now, and the most Dominance could add
    const O = ariseOdds(s, type, 0), top = ariseOdds(s, type, 100);
    const say = O.total < top.total ? `Chance to rise: ${O.total}% to ${top.total}%, by Dominance` : `Chance to rise: ${O.total}%`, n = s.grudge[type] || 0;
    txt(say, x + 50, gy + 54, 12, '#b49cff', 'left', 700, 0.5);
    // a scar for each time it has refused
    drawScars(type, n, x + 70 + txtWidth(say, 12, 0.5) + n * 10, gy + 34);
    tipFor(x + 46, gy + 34, w - 100, 30, () => [['Chance to rise', 'title'], [`${BOSSES[type].name}'s will: ${O.parts[0][1]}%`, 'num'], [`Challenges: ${O.parts[2][1]}%  (${ARISE.feat}% each)`, 'num'], [`Grudge: ${O.parts[3][1]}%  (${ARISE.grudge}% each time it refuses)`, 'num'], ...(wears('candle') ? [[`Toller's Candle: ${GEAR.candle.arise}%`, 'num']] : []), [`Dominance: up to ${top.parts[1][1]}%  (${ARISE.dom}% a point)`, 'num'], [`Fight grade S or better: +${FGRADE.arise[4]}% to +${FGRADE.arise[6]}%`, 'num'], ['Once it is yours, raising its tier never fails.']]);
  }
  }   // (shadows)
  txt(allFeats(s, type) ? 'All five challenges are done: that earned a talent point.' : 'Finish all five challenges to earn a talent point.', x + 50, Shown.shadows(s) ? gy + 78 : gy, 12, '#ffe08a', 'left', 600, 0.5);
  drawAgainRow(x, y + h - 64, w, type);   // FIGHT AGAIN (world/again.js)
  drawRollRow(x + 40, y + h + 10, w - 80);   // THE ROLL, under the panel (world/roll.js)
}

// What every key does, with the player's own keys. Changing them is in Options (ui/options.js).
function drawControlsPanel(x, y, w, h) {
  panel(x, y, w, h, 'CONTROLS');
  const C = a => Bind.label('command'), second = G.settings.warnColours === 'second';
  const rows = [
    [Bind.move(), 'Move'],
    [Bind.label('light'), `Light attack. ${G.settings.holdChain !== false ? 'Hold' : 'Press again'} to chain up to ${chainMax() === 5 ? 'five' : 'four'}, and each one fills a pip`],
    [Bind.label('heavy'), 'Heavy attack. It uses your pips: more pips make it stronger'],
    [Bind.label('dash'), 'Dash. Dodging at the last moment slows time and keeps your chain'],
    [Bind.skills(), 'Your skills. Choose them at home, under Skills'],
    ...(Shown.shadows(G.save) ? [
      [`${C()}  TAP`, 'Order every shadow to strike the enemy nearest the cursor'],
      ...(hasCrown(G.save) ? [[`${C()}  HOLD`, 'Slow time and pick a shadow. Let go to fire its signature']] : []),
      [`${C()}  NEARBY`, `${Bind.holdWord() === 'HOLD' ? 'Hold' : 'Press'} near a soul to raise it, or near a fallen shadow to re-form it`],
    ] : [[`${C()}`, 'Use what you are standing by, or talk to someone']]),
    [Bind.label('potion'), 'Potion (three per run)'],
    [Bind.label('status'), 'The System window, where you spend points. Escape pauses'],
  ];
  rows.forEach((r, i) => {
    const yy = y + 92 + i * 40;
    txt(r[0], x + 50, yy, txtWidth(r[0], 14) > 130 ? 11 : 14, '#7fe0ff', 'left', 800);
    txtWrap(r[1], x + 190, yy - (txtWidth(r[1], 13) > w - 230 ? 8 : 0), w - 230, 13, '#d7e8ff');
  });
  txtWrap(second ? 'Amber on the floor is about to hurt you. An enemy that flashes in blue stripes can be countered.' : 'Red on the floor is about to hurt you. An enemy that flashes blue can be countered.', x + 50, y + 92 + rows.length * 40 + 14, w - 300, 13, '#ffd75a');
  if (btn(x + w - 230, y + h - 62, 180, 34, 'CHANGE KEYS', { size: 11 })) Options.open('controls');
}

// What GET UP is, beside the dash charges
function kdTip(p) {
  const k = p.kdGuardK();
  return [['Get up', 'title'], ['Knocked down, you get up by yourself after a moment. Press SPACE to push yourself up on your hands, get your feet under you and hop up onto them, the way you hold (or toward your cursor). It then has a cooldown.'],
    [`After you get up you can't be knocked down again for ${(KNOCK.guard * k).toFixed(1)} s (STEADY). Hits still hurt and push you.`],
    [`Cooldown: ${p.upCdMax().toFixed(1)} s${p.upCd > 0 ? `, ${p.upCd.toFixed(1)} s left` : ', ready'}`, 'num']];
}

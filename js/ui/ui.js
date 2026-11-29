'use strict';
// Screens: HUD, results, hub and menus. Screen-space only. Their parts (txt, panel, btn, bar, box)
// are in ui/pixui.js.

function drawBossIntro(b) {
  const k = clamp(b.t / 0.4, 0, 1) * clamp((1.9 - b.t) / 0.3, 0, 1);
  letterbox(74 * k);
  ctx.globalAlpha = k;
  const B = BOSSES[b.type], [a, hi, dark, sub] = B.tones;
  box(90, 520, 6, 86, a); box(90, 520, 2, 86, hi); box(96, 522, 2, 86, dark);
  txt(B.name.toUpperCase(), 114, 574, B.size, '#ffffff', 'left', 800, 12);
  txt(B.title, 118, 604, 17, sub, 'left', 600, 8);
  ctx.globalAlpha = 1;
}

function letterbox(h) {
  box(0, 0, VW, h, '#000'); box(0, VH - h, VW, h, '#000');
}

function drawHud() {
  const p = G.player, s = G.save, b = G.boss, r = G.room;

  // room label and shadow squad
  txt(G.trial ? 'TRIAL' : gateNow().name.toUpperCase(), 28, 36, 15, '#e4f2ff', 'left', 700, 4, 'line');
  txt(G.trial ? `${KITS[G.trial.id].name.toUpperCase()}   WAVE ${Math.max(1, r.wave + 1)} / ${r.def.waves.length}` : `${gateNow().rank}   ${r.def.boss ? 'BOSS' : 'ROOM ' + (r.i + 1) + ' / ' + (gateNow().rooms.length - 1)}`, 28, 58, 12, '#a4bce4', 'left', 600, 2, 'line');
  // each deployed shadow, and how long until a fallen one is back
  [...G.allies, ...G.pools].forEach((a, i) => {
    const y = 84 + i * 26, fallen = !a.maxHp, sh = a.sh;
    txt(SHADOW_DEFS[a.type].name.toUpperCase(), 28, y + 4, 11, fallen ? '#7c7898' : GRADE_COL[sh ? sh.grade : a.grade], 'left', 700, 2, 'line');
    if (sh) txt(String(sh.level), 168, y + 4, 11, fallen ? '#7c7898' : '#e4d8ff', 'right', 700, 0, 'line');
    bar(176, y - 5, 90, 6, fallen ? a.t / REFORM.time : a.hp / a.maxHp, fallen ? '#5c6490' : '#7a5cff');
  });

  // health, mana, experience
  const hx = 28, hy = VH - 74;
  txt('LV ' + s.level, hx, hy - 12, 16, '#ffffff', 'left', 800, 2);
  if (s.points > 0) txt(`${s.points} POINTS  [C]`, hx + 70, hy - 12, 12, '#7fe0ff', 'left', 700, 2);
  bar(hx, hy, 280, 16, p.hp / p.maxHp, '#e0463c', p.hpLag / p.maxHp);
  txt(`${Math.ceil(p.hp)} / ${p.maxHp}`, hx + 274, hy + 14, 12, '#ffffff', 'right', 700);
  bar(hx, hy + 24, 220, 9, p.mp / p.maxMp, '#3f8cff');
  bar(0, VH - 6, VW, 6, s.xp / xpNeed(s.level), '#5fd0ff');

  // action bar: LMB and RMB light up while a Riposte is ready; a blue diamond can counter
  const ready = p.stepT > 0, next = LONGSWORD.smashes[p.pips];
  const slots = [
    { key: 'LMB', icon: 'chain', hot: ready },
    { key: 'RMB', icon: 'smash', hot: ready, counter: next.counter },
    { key: 'SPACE', icon: 'dash', cd: p.dashCd, max: p.dashCdMax },
    ...SLOT_KEYS.map((key, i) => {
      const id = s.loadout[i], S = SKILLS[id];
      return S ? { key, icon: id, cd: p.cd[id], max: S.cd, dim: p.mp < S.cost, counter: S.counter, tip: () => skillTip(id) } : { key, off: true };
    }),
    { key: 'F', icon: 'order', cd: p.cd.f, max: 8, off: !s.ariseUnlocked },
    { key: '1', icon: 'potion', count: p.potions, dim: p.potions === 0 },
  ];
  const sw = 60, x0 = 334;
  slots.forEach((sl, i) => {
    const x = x0 + i * (sw + 6), y = VH - 78, off = sl.off || sl.dim;
    stamp(slotArt(sl.hot ? 'hot' : off ? 'off' : 'on'), x, y);
    if (sl.icon && !sl.off) stamp(iconArt(sl.icon, !!sl.dim), x + 12, y + 17);
    txt(sl.key, x + sw / 2, y + 15, 11, off ? '#66748f' : '#ffffff', 'center', 800, 0, 'line');
    if (sl.cd > 0) {
      // the dark drains away one row of pixels at a time
      const rows = Math.ceil(23 * clamp(sl.cd / sl.max, 0, 1)) * 2;
      box(x + 4, y + 50 - rows, sw - 8, rows, 'rgba(2,3,12,0.7)');
      box(x + 4, y + 50 - rows, sw - 8, 2, '#7cc0ff');
    }
    if (sl.counter && !off) diamond(x + sw - 10, y + 44, 3, '#6ab8ff');
    if (sl.count !== undefined) txt('x' + sl.count, x + sw - 6, y + 48, 11, '#5cff9a', 'right', 800, 0, 'line');
    if (sl.tip && G.sub === 'status') tipFor(x, y, sw, 54, sl.tip);
  });

  // Authority
  if (hasCrown(s)) drawCrown(x0 + slots.length * (sw + 6) + 10, VH - 112, p.auth, p.crownT);

  // chain pips: shows which finisher the next smash will be
  const cx = x0 + (slots.length * (sw + 6) - 6) / 2, cy = VH - 102;
  for (let i = 0; i < 4; i++) {
    const lit = i < p.pips, x = cx - 39 + i * 26;
    diamond(x, cy, 5, p.pips >= 3 ? '#ffd75a' : '#5fb4ff', '#04050f', lit ? 1 : 0, '#1a2444');
    // a glint on each lit one
    if (lit) for (const [gx, gy] of [[0, -16], [0, 14], [-16, 0], [14, 0]]) box(x + gx, cy + gy, 2, 2, p.pips >= 3 ? '#fff0b0' : '#a8dcff');
  }
  if (next.counter) diamond(cx + txtWidth('SMASH: ' + next.name, 12, 3) / 2 + 14, cy - 24, 2, '#6ab8ff');
  txt('SMASH: ' + next.name, cx, cy - 18, 12, p.pips >= 3 ? '#ffd75a' : '#cfe2ff', 'center', 700, 3, 'line');

  // boss frame
  if (b && !['intro', 'corpse'].includes(b.state)) {
    const bw = 620, bx = VW / 2 - bw / 2, by = 44, B = BOSSES[b.type], [name, hp] = b.act >= 2 ? B.act2 : ['#ffffff', '#d8392f'];
    // name, health, stagger gauge and three part pips; no words for mechanics
    txt(B.bar, VW / 2, by - 10, 15, name, 'center', 700, 5, 'line');
    bar(bx, by, bw, 14, b.hp / b.maxHp, hp);
    for (const e of [-1, 1]) barEnd(VW / 2 + e * (bw / 2 + 4), by + 7, e, hp);
    bar(bx + 110, by + 22, bw - 220, 6, b.stagger / 100, b.down ? '#ffffff' : '#ffd75a');
    if (b.parts) Object.values(b.parts).forEach((pt, i) => {
      diamond(VW / 2 + (i - 1) * 28, by + 46, 4, '#ffd75a', pt.broken ? '#3c4258' : '#8a6630', pt.broken ? 0 : pt.hp / pt.max, pt.broken ? '#10131f' : '#2a2010');
    });
  }

  // level-up banner
  if (G.lvlBanner > 0) {
    ctx.globalAlpha = clamp(G.lvlBanner, 0, 1);
    panel(VW / 2 - 210, 196, 420, 64);
    txt('LEVEL UP', VW / 2, 224, 20, '#7fe0ff', 'center', 800, 8);
    txt(`LEVEL ${s.level}   -   PRESS [C] TO SPEND ${s.points} POINTS`, VW / 2, 246, 12, '#cfeaff', 'center', 600, 2);
    ctx.globalAlpha = 1;
  }

  // controls reminder in the first room
  if (r.i === 0) {
    const lines = ['WASD  move', 'LMB  light chain (hold to keep chaining)', 'RMB  smash - changes with chain length', 'SPACE  dash - dodge at the last moment', s.loadout.some((q, i) => i && q) ? 'Q E R T  skills' : 'Q  Umbral Rend', ...(hasCrown(s) ? ['F  tap: order a strike   hold: signatures'] : []), '1  potion     C  status'];
    const w = Math.ceil(Math.max(...lines.map(l => txtWidth(l, 12))) / 2) * 2 + 28, x = VW - 24 - w;
    slab(x, 22, w, 20 + lines.length * 20);
    lines.forEach((l, i) => txt(l, x + 14, 46 + i * 20, 12, '#cfe2ff'));
  }
}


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
  box(0, 0, VW, VH, 'rgba(0,0,0,0.55)');
  const x = VW / 2 - 330, y = 56, w = 660, h = 610;
  panel(x, y, w, h, 'GATE CLEARED');
  txt('CLEAR TIME', x + 50, y + 96, 13, 'rgba(180,210,255,0.8)', 'left', 600, 3);
  txt(fmtTime(res.time), x + w - 50, y + 96, 18, '#ffffff', 'right', 800, 2);
  txt('EXPERIENCE', x + 50, y + 124, 13, 'rgba(180,210,255,0.8)', 'left', 600, 3);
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

  const type = G.boss ? G.boss.type : gateNow().boss, sh = s.shadows.find(v => v.type === type), mine = featsOf(type);
  const line = res.improved
    ? (res.prev < 0 ? `${BOSSES[type].name.toUpperCase()} RAISED AT ${GRADES[res.dom.grade].toUpperCase()} GRADE`
      : `SHADOW GRADE UP: ${GRADES[res.prev].toUpperCase()} > ${GRADES[res.dom.grade].toUpperCase()}`)
    : `SHADOW STAYS ${GRADES[sh ? sh.grade : 0].toUpperCase()} - BEAT THAT GRADE TO IMPROVE IT`;
  txt(line, VW / 2, ty + 44, 14, res.improved ? '#b49cff' : 'rgba(200,220,255,0.7)', 'center', 700, 2);

  let fy = ty + 78;
  if (res.newFeats.length) {
    for (const f of res.newFeats) {
      txt(`FEAT: ${f.name.toUpperCase()}   +${FEAT_REWARD} POINTS`, VW / 2, fy, 13, '#ffd75a', 'center', 700, 2);
      fy += 22;
    }
  } else {
    txt(`FEATS ${mine.filter(f => s.feats[f.id]).length} / ${mine.length}  -  SEE THE HUB FOR WHAT IS LEFT`, VW / 2, fy, 12, 'rgba(200,220,255,0.6)', 'center', 600, 2);
  }
  if (btn(x + 60, y + h - 70, 250, 46, 'RETURN TO HUB')) Hub.enter(s.points > 0 ? 'status' : 'shadows');
  if (btn(x + w - 310, y + h - 70, 250, 46, 'RUN AGAIN')) startRun();
}

function drawDead() {
  box(0, 0, VW, VH, 'rgba(20,0,0,0.6)');
  txt('YOU DIED', VW / 2, 300, 72, '#ff5a4a', 'center', 800, 20);
  if (!G.trial) txt('EXPERIENCE AND SHADOWS ARE KEPT', VW / 2, 340, 14, 'rgba(255,200,190,0.8)', 'center', 600, 4);
  if (G.trial) {
    if (btn(VW / 2 - 270, 400, 250, 46, 'LEAVE TRIAL')) endTrial();
    else if (btn(VW / 2 + 20, 400, 250, 46, 'TRY AGAIN')) startTrial(G.trial.id);
    return;
  }
  if (btn(VW / 2 - 270, 400, 250, 46, 'RETURN TO HUB')) Hub.enter('status');
  if (btn(VW / 2 + 20, 400, 250, 46, 'TRY AGAIN')) startRun();
}

// ------------------------------------------------------------------ Menus

function drawStatusPanel(x, y, w, h) {
  const s = G.save;
  panel(x, y, w, h, s.points > 0 ? 'LEVEL UP' : 'STATUS');
  // derived numbers come from a throwaway player so the hub can show them too
  const p = G.state === 'run' ? G.player : (drawStatusPanel.tmp = drawStatusPanel.tmp || new Player());
  p.recalc();
  txt('E-RANK HUNTER', x + 50, y + 98, 14, 'rgba(180,210,255,0.8)', 'left', 600, 4);
  txt('LEVEL ' + s.level, x + 50, y + 132, 30, '#ffffff', 'left', 800, 3);
  bar(x + 250, y + 116, w - 300, 8, s.xp / xpNeed(s.level), '#5fd0ff');
  txt(`${s.xp} / ${xpNeed(s.level)} XP`, x + w - 50, y + 106, 12, 'rgba(200,220,255,0.7)', 'right', 600, 1);

  const derived = [['HEALTH', p.maxHp], ['MANA', p.maxMp], ['ATTACK', p.atkP], ['CRIT', Math.round(p.crit * 100) + '%'], ['SPEED', Math.round(p.aspd * 100) + '%']];
  derived.forEach((d, i) => {
    const dx = x + 50 + i * ((w - 100) / 5);
    tipFor(dx - 6, y + 156, (w - 100) / 5, 54, () => derivedTip(d[0], p, s.stats));
    txt(d[0], dx, y + 172, 11, 'rgba(180,210,255,0.7)', 'left', 600, 2);
    txt(String(d[1]), dx, y + 202, 20, '#ffffff', 'left', 800);
  });

  txt(s.points > 0 ? `POINTS AVAILABLE: ${s.points}` : 'NO POINTS TO SPEND', x + 50, y + 250, 14, s.points > 0 ? '#7fe0ff' : 'rgba(180,210,255,0.5)', 'left', 700, 3);
  STAT_INFO.forEach((st, i) => {
    const yy = y + 280 + i * 58;
    rowPlate(x + 40, yy, w - 80, 48);
    tipFor(x + 40, yy, w - 80, 48, () => statTip(st, p, s.stats));
    txt(st.name, x + 60, yy + 30, 15, '#cfeaff', 'left', 700, 4);
    txt(String(s.stats[st.id]), x + 250, yy + 32, 22, '#ffffff', 'left', 800);
    txt(st.desc, x + 310, yy + 30, 12, 'rgba(200,220,255,0.8)');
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

// What a stat gives now, and what one more point would give.
function statTip(st, p, n) {
  const q = Object.create(Player.prototype), real = G.save;
  G.save = { ...real, stats: { ...n, [st.id]: n[st.id] + 1 } };
  q.recalc();
  G.save = real;
  const pc = v => Math.round(v * 1000) / 10 + '%', then = (a, b) => (a === b ? `${a} (as high as it goes)` : `${a}, then ${b}`);
  return [[st.name[0] + st.name.slice(1).toLowerCase(), 'title'], ...{
    str: () => [['Attack: 12 + 2 a point'], [then(p.atkP, q.atkP), 'num']],
    agi: () => [['Attack speed: +1.2% a point, up to +40%'], [then(pc(p.aspd), pc(q.aspd)), 'num'], ['Crit chance: 5% + 0.5% a point'], [then(pc(p.crit), pc(q.crit)), 'num'], ['Dash cooldown: 0.6 s - 0.004 s a point, down to 0.4 s'], [then(p.dashCdMax.toFixed(3) + ' s', q.dashCdMax.toFixed(3) + ' s'), 'num']],
    vit: () => [['Health: 100 + 14 a point'], [then(p.maxHp, q.maxHp), 'num']],
    int: () => [['Mana: 60 + 6 a point'], [then(p.maxMp, q.maxMp), 'num'], ['Skill damage: 100% + 3% a point'], [then(pc(p.skillP), pc(q.skillP)), 'num']],
  }[st.id]()];
}
function derivedTip(name, p, n) {
  return {
    HEALTH: () => [['Health', 'title'], [`100 + ${n.vit} Vitality × 14 = ${p.maxHp}`, 'num']],
    MANA: () => [['Mana', 'title'], [`60 + ${n.int} Intellect × 6 = ${p.maxMp}`, 'num'], ['Back each second: 2. Light hit: 3. Finisher hit: 6. Perfect dodge: 10.']],
    ATTACK: () => [['Attack', 'title'], [`12 + ${n.str} Strength × 2 = ${p.atkP}`, 'num'], ['Every hit is attack × the move\'s own number, give or take 7%.']],
    CRIT: () => [['Crit chance', 'title'], [`5% + ${n.agi} Agility × 0.5% = ${Math.round(p.crit * 1000) / 10}%`, 'num'], [`A crit deals × ${CRIT} damage. From behind, the chance is ${BACK.crit * 100}% higher.`]],
    SPEED: () => [['Attack speed', 'title'], [`100% + ${n.agi} Agility × 1.2%, up to 140% = ${Math.round(p.aspd * 1000) / 10}%`, 'num']],
  }[name]();
}

function drawFeatsPanel(x, y, w, h) {
  const s = G.save, open = Object.keys(GATES).filter(id => gateOpen(s, id)).map(id => GATES[id].boss), type = open.includes(Hub.boss) ? Hub.boss : 'ashfang', B = BOSSES[type], R = B.record(s), list = featsOf(type);
  panel(x, y, w, h, `${B.name.toUpperCase()} MASTERY`);
  if (open.length > 1) open.forEach((t, i) => { if (btn(x + w - 40 - (open.length - i) * 116, y + 66, 108, 28, BOSSES[t].name.toUpperCase(), { size: 11, active: t === type })) Hub.boss = t; });
  txt(`CLEARS  ${R.clears}`, x + 50, y + 116, 13, 'rgba(200,220,255,0.8)', 'left', 600, 3);
  txt(`BEST TIME  ${R.best === null ? '-' : fmtTime(R.best)}`, x + 220, y + 116, 13, 'rgba(200,220,255,0.8)', 'left', 600, 3);
  const sh = s.shadows.find(v => v.type === type);
  txt(`SHADOW  ${sh ? GRADES[sh.grade].toUpperCase() : 'NOT RAISED'}`, x + 450, y + 116, 13, sh ? GRADE_COL[sh.grade] : 'rgba(200,220,255,0.5)', 'left', 700, 3);
  list.forEach((f, i) => {
    const yy = y + 134 + i * 52, done = !!s.feats[f.id];
    rowPlate(x + 40, yy, w - 80, 44, done ? 'gold' : 'blue');
    txt(done ? 'DONE' : 'OPEN', x + 60, yy + 28, 11, done ? '#ffd75a' : 'rgba(160,180,210,0.5)', 'left', 800, 2);
    txt(f.name.toUpperCase(), x + 120, yy + 20, 14, done ? '#ffd75a' : '#ffffff', 'left', 700, 3);
    txt(f.desc, x + 120, yy + 38, 12, 'rgba(200,220,255,0.8)');
    txt(`+${FEAT_REWARD} POINTS`, x + w - 60, yy + 20, 12, done ? 'rgba(255,215,90,0.7)' : '#7fe0ff', 'right', 700, 2);
  });
  const gy = y + 134 + list.length * 52 + 26;
  txt('SHADOW GRADE BY DOMINANCE', x + 50, gy, 12, 'rgba(180,210,255,0.8)', 'left', 600, 3);
  GRADES.forEach((g, i) => txt(`${g.toUpperCase()} ${GRADE_MIN[i]}+`, x + 50 + i * 165, gy + 26, 13, GRADE_COL[i], 'left', 700, 2));
  txt(`Beat ${B.name} again with a cleaner kill to raise the shadow's grade.`, x + 50, gy + 54, 12, 'rgba(200,220,255,0.65)', 'left', 600, 0.5);
}

function drawControlsPanel(x, y, w, h) {
  panel(x, y, w, h, 'CONTROLS');
  const rows = [
    ['W A S D', 'Move'],
    ['LEFT CLICK', 'Light attack chain, up to four hits. Hold to keep chaining'],
    ['RIGHT CLICK', 'Smash finisher. More lights before it = a bigger finisher'],
    ['SPACE', 'Dash. Dodging at the last moment slows time and keeps your chain'],
    ['Q E R T', 'Your skills. Choose them in the hub, under Skills'],
    ['F  TAP', 'Order every shadow to strike the enemy nearest the cursor'],
    ['F  HOLD', 'Slow time and pick a shadow. Let go to fire its signature'],
    ['F  NEARBY', 'Hold near a soul to raise it, or near a fallen shadow to re-form it'],
    ['1', 'Potion (three per run)'],
    ['C / ESC', 'Status and level-up screen'],
  ];
  rows.forEach((r, i) => {
    const yy = y + 92 + i * 40;
    txt(r[0], x + 50, yy, 14, '#7fe0ff', 'left', 800);
    txtWrap(r[1], x + 190, yy - (txtWidth(r[1], 13) > w - 230 ? 8 : 0), w - 230, 13, '#d7e8ff');
  });
  txtWrap('Red on the floor is about to hurt you. An enemy that flashes blue can be countered.', x + 50, y + 92 + rows.length * 40 + 14, w - 300, 13, '#ffd75a');
  const armed = drawControlsPanel.armed > G.time;
  if (btn(x + w - 230, y + h - 62, 180, 34, armed ? 'CLICK AGAIN TO ERASE' : 'RESET SAVE', { size: 11 })) {
    if (armed) { G.save = newSave(); writeSave(); drawControlsPanel.armed = 0; }
    else drawControlsPanel.armed = G.time + 3;
  }
}

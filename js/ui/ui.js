'use strict';
// Screens: HUD, results, hub and menus. Screen-space only. Their parts (txt, panel, btn, bar, box)
// are in ui/pixui.js.

function drawBossIntro(b) {
  const k = clamp(b.t / 0.4, 0, 1) * clamp((1.9 - b.t) / 0.3, 0, 1);
  letterbox(74 * k);
  ctx.globalAlpha = k;
  box(90, 520, 6, 86, '#ff5a28'); box(90, 520, 2, 86, '#ffb48a'); box(96, 522, 2, 86, '#2a0808');
  txt('ASHFANG', 114, 574, 66, '#ffffff', 'left', 800, 12);
  txt('THE KENNEL ALPHA', 118, 604, 17, '#ff9a6a', 'left', 600, 8);
  ctx.globalAlpha = 1;
}

function letterbox(h) {
  box(0, 0, VW, h, '#000'); box(0, VH - h, VW, h, '#000');
}

function drawHud() {
  const p = G.player, s = G.save, b = G.boss, r = G.room;

  // room label and shadow squad
  txt(G.trial ? 'TRIAL' : 'ASHEN KENNEL', 28, 36, 15, '#e4f2ff', 'left', 700, 4, 'line');
  txt(G.trial ? `${KITS[G.trial.id].name.toUpperCase()}   WAVE ${Math.max(1, r.wave + 1)} / ${r.def.waves.length}` : `E-RANK GATE   ${r.def.boss ? 'BOSS' : 'ROOM ' + (r.i + 1) + ' / ' + (ROOMS.length - 1)}`, 28, 58, 12, '#a4bce4', 'left', 600, 2, 'line');
  G.allies.forEach((a, i) => {
    const y = 84 + i * 26;
    txt(SHADOW_DEFS[a.type].name.toUpperCase(), 28, y + 4, 11, GRADE_COL[a.grade], 'left', 700, 2, 'line');
    bar(176, y - 5, 90, 6, a.hp / a.maxHp, '#7a5cff');
  });

  // health, mana, experience
  const hx = 28, hy = VH - 74;
  txt('LV ' + s.level, hx, hy - 12, 16, '#ffffff', 'left', 800, 2);
  if (s.points > 0) txt(`${s.points} POINTS  [C]`, hx + 70, hy - 12, 12, '#7fe0ff', 'left', 700, 2);
  bar(hx, hy, 320, 16, p.hp / p.maxHp, '#e0463c', p.hpLag / p.maxHp);
  txt(`${Math.ceil(p.hp)} / ${p.maxHp}`, hx + 314, hy + 14, 12, '#ffffff', 'right', 700);
  bar(hx, hy + 24, 250, 9, p.mp / p.maxMp, '#3f8cff');
  bar(0, VH - 6, VW, 6, s.xp / xpNeed(s.level), '#5fd0ff');

  // action bar
  const slots = [
    { key: 'LMB', label: 'CHAIN' },
    { key: 'RMB', label: 'SMASH' },
    { key: 'SPACE', label: 'DASH', cd: p.dashCd, max: p.dashCdMax },
    { key: 'Q', label: 'REND', cd: p.cd.q, max: REND.cd, dim: p.mp < REND.cost },
    { key: 'E', label: 'LUNGE', cd: p.cd.e, max: LUNGE.cd, locked: !s.linkSkill, dim: p.mp < LUNGE.cost },
    { key: 'F', label: 'STRIKE', cd: p.cd.f, max: 8, locked: !s.ariseUnlocked },
    { key: '1', label: 'POTION', count: p.potions, dim: p.potions === 0 },
  ];
  const sw = 68, x0 = VW / 2 - slots.length * (sw + 8) / 2;
  slots.forEach((sl, i) => {
    const x = x0 + i * (sw + 8), y = VH - 78;
    const off = sl.locked || sl.dim;
    stamp(slotArt(off), x, y);
    txt(sl.key, x + sw / 2, y + 22, 15, off ? '#5c6880' : '#ffffff', 'center', 800);
    txt(sl.locked ? 'LOCKED' : sl.label, x + sw / 2, y + 43, 10, off ? '#4c566c' : '#8fc4ff', 'center', 700);
    if (sl.cd > 0) {
      // the dark drains away one row of pixels at a time
      const rows = Math.ceil(22 * clamp(sl.cd / sl.max, 0, 1)) * 2;
      box(x + 4, y + 48 - rows, sw - 8, rows, 'rgba(2,3,12,0.66)');
      box(x + 4, y + 48 - rows, sw - 8, 2, '#7cc0ff');
    }
    if (sl.count !== undefined) txt('x' + sl.count, x + sw - 6, y + 14, 11, '#5cff9a', 'right', 800, 0, 'line');
  });

  // chain pips: shows which finisher the next smash will be
  const cx = VW / 2, cy = VH - 102;
  for (let i = 0; i < 4; i++) {
    const lit = i < p.pips, x = cx - 39 + i * 26;
    diamond(x, cy, 5, p.pips >= 3 ? '#ffd75a' : '#5fb4ff', '#04050f', lit ? 1 : 0, '#1a2444');
    // a glint on each lit one
    if (lit) for (const [gx, gy] of [[0, -16], [0, 14], [-16, 0], [14, 0]]) box(x + gx, cy + gy, 2, 2, p.pips >= 3 ? '#fff0b0' : '#a8dcff');
  }
  txt('SMASH: ' + LONGSWORD.smashes[p.pips].name, cx, cy - 18, 12, p.pips >= 3 ? '#ffd75a' : '#cfe2ff', 'center', 700, 3, 'line');

  // boss frame
  if (b && !['intro', 'corpse'].includes(b.state)) {
    const bw = 620, bx = VW / 2 - bw / 2, by = 44;
    // name, health, stagger gauge and three part pips; no words for mechanics
    txt('ASHFANG, THE KENNEL ALPHA', VW / 2, by - 10, 15, b.act >= 2 ? '#ffb070' : '#ffffff', 'center', 700, 5, 'line');
    bar(bx, by, bw, 14, b.hp / b.maxHp, b.act >= 2 ? '#ff7a2a' : '#d8392f');
    for (const e of [-1, 1]) barEnd(VW / 2 + e * (bw / 2 + 4), by + 7, e, b.act >= 2 ? '#ff7a2a' : '#d8392f');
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
    const lines = ['WASD  move', 'LMB  light chain (hold to keep chaining)', 'RMB  smash - changes with chain length', 'SPACE  dash - dodge at the last moment', 'Q  Umbral Rend', '1  potion     C  status'];
    const w = Math.ceil(Math.max(...lines.map(l => txtWidth(l, 12))) / 2) * 2 + 28, x = VW - 24 - w;
    slab(x, 22, w, 20 + lines.length * 20);
    lines.forEach((l, i) => txt(l, x + 14, 46 + i * 20, 12, '#cfe2ff'));
  }
}


// The plate under each key on the action bar.
const slotArt = off => uiArt('slot' + off, 34, 27, (R, g) => {
  R(2, 0, 30, 26, '#03040f'); R(0, 2, 34, 22, '#03040f'); R(1, 1, 32, 24, '#03040f'); R(2, 26, 30, 1, 'rgba(0,0,8,0.5)');
  R(2, 1, 30, 24, off ? '#2c3650' : '#4a8cf0'); R(1, 2, 32, 22, off ? '#2c3650' : '#3470cc');
  shadeArea(g, 2, 2, 30, 22, off ? ['#131a30', '#0d1226'] : ['#1a3478', '#122558', '#0c1840']);
  R(3, 2, 28, 1, off ? '#1e2842' : '#3a68bc'); R(3, 14, 28, 1, off ? '#1a2238' : '#26509c'); R(3, 15, 28, 1, '#080e24');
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

  const sh = s.shadows.find(v => v.type === 'ashfang');
  const line = res.improved
    ? (res.prev < 0 ? `ASHFANG RAISED AT ${GRADES[res.dom.grade].toUpperCase()} GRADE`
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
    txt(`FEATS ${Object.keys(s.feats).length} / ${FEATS.length}  -  SEE THE HUB FOR WHAT IS LEFT`, VW / 2, fy, 12, 'rgba(200,220,255,0.6)', 'center', 600, 2);
  }
  if (btn(x + 60, y + h - 70, 250, 46, 'RETURN TO HUB')) { G.state = 'hub'; G.hubTab = s.points > 0 ? 'status' : 'shadows'; }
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
  if (btn(VW / 2 - 270, 400, 250, 46, 'RETURN TO HUB')) { G.state = 'hub'; G.hubTab = 'status'; }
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
    txt(d[0], dx, y + 172, 11, 'rgba(180,210,255,0.7)', 'left', 600, 2);
    txt(String(d[1]), dx, y + 202, 20, '#ffffff', 'left', 800);
  });

  txt(s.points > 0 ? `POINTS AVAILABLE: ${s.points}` : 'NO POINTS TO SPEND', x + 50, y + 250, 14, s.points > 0 ? '#7fe0ff' : 'rgba(180,210,255,0.5)', 'left', 700, 3);
  STAT_INFO.forEach((st, i) => {
    const yy = y + 280 + i * 58;
    rowPlate(x + 40, yy, w - 80, 48);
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

function drawShadowsPanel(x, y, w, h) {
  const s = G.save;
  panel(x, y, w, h, 'SHADOWS');
  const used = deployedCost(s.shadows);
  txt('COMMAND', x + 50, y + 100, 14, 'rgba(180,210,255,0.8)', 'left', 600, 4);
  for (let i = 0; i < s.command; i++) {
    bar(x + 170 + i * 30, y + 88, 22, 10, i < used ? 1 : 0, '#8a6cff');
  }
  txt(`${used} / ${s.command}`, x + 180 + s.command * 30, y + 100, 15, '#ffffff', 'left', 800, 2);
  txt('Your most expensive deployed shadow is the Vanguard and costs only 1.', x + w / 2, y + 130, 12, 'rgba(200,220,255,0.8)', 'center');

  if (!s.shadows.length) {
    txt('NO SHADOWS YET', x + w / 2, y + 250, 18, 'rgba(200,220,255,0.6)', 'center', 700, 5);
    txt('Defeat Ashfang, then hold [F] to raise it.', x + w / 2, y + 282, 13, 'rgba(200,220,255,0.6)', 'center', 600, 1);
    txt('After that, fallen wolves sometimes leave a soul you can raise too.', x + w / 2, y + 304, 13, 'rgba(200,220,255,0.6)', 'center', 600, 1);
    return;
  }
  const van = vanguardOf(s.shadows);
  [...s.shadows].sort((a, b) => SHADOW_DEFS[b.type].cost - SHADOW_DEFS[a.type].cost).forEach((sh, i) => {
    const def = SHADOW_DEFS[sh.type], yy = y + 150 + i * 50;
    if (yy > y + h - 60) return;
    rowPlate(x + 40, yy, w - 80, 42, sh.deployed ? 'violet' : 'blue');
    txt(def.name.toUpperCase(), x + 60, yy + 27, 15, '#ffffff', 'left', 700, 3);
    txt(GRADES[sh.grade].toUpperCase(), x + 210, yy + 27, 12, GRADE_COL[sh.grade], 'left', 700, 3);
    txt(sh === van ? 'COST 1   VANGUARD' : `COST ${def.cost}`, x + 360, yy + (sh === van ? 18 : 27), 12, sh === van ? '#c8b4ff' : 'rgba(200,220,255,0.8)');
    if (sh === van) txt(`NORMALLY ${def.cost}`, x + 360, yy + 36, 12, 'rgba(180,160,255,0.65)');
    if (sh.deployed) {
      if (btn(x + w - 170, yy + 5, 110, 32, 'RECALL', { size: 12 })) { sh.deployed = false; writeSave(); }
    } else if (btn(x + w - 170, yy + 5, 110, 32, 'DEPLOY', { size: 12, disabled: !canDeploy(s, sh) })) {
      sh.deployed = true; writeSave();
    }
  });
}

function drawFeatsPanel(x, y, w, h) {
  const s = G.save;
  panel(x, y, w, h, 'ASHFANG MASTERY');
  txt(`CLEARS  ${s.clears}`, x + 50, y + 98, 13, 'rgba(200,220,255,0.8)', 'left', 600, 3);
  txt(`BEST TIME  ${s.bestTime === null ? '-' : fmtTime(s.bestTime)}`, x + 220, y + 98, 13, 'rgba(200,220,255,0.8)', 'left', 600, 3);
  const sh = s.shadows.find(v => v.type === 'ashfang');
  txt(`SHADOW  ${sh ? GRADES[sh.grade].toUpperCase() : 'NOT RAISED'}`, x + 450, y + 98, 13, sh ? GRADE_COL[sh.grade] : 'rgba(200,220,255,0.5)', 'left', 700, 3);
  FEATS.forEach((f, i) => {
    const yy = y + 122 + i * 52, done = !!s.feats[f.id];
    rowPlate(x + 40, yy, w - 80, 44, done ? 'gold' : 'blue');
    txt(done ? 'DONE' : 'OPEN', x + 60, yy + 28, 11, done ? '#ffd75a' : 'rgba(160,180,210,0.5)', 'left', 800, 2);
    txt(f.name.toUpperCase(), x + 120, yy + 20, 14, done ? '#ffd75a' : '#ffffff', 'left', 700, 3);
    txt(f.desc, x + 120, yy + 38, 12, 'rgba(200,220,255,0.8)');
    txt(`+${FEAT_REWARD} POINTS`, x + w - 60, yy + 20, 12, done ? 'rgba(255,215,90,0.7)' : '#7fe0ff', 'right', 700, 2);
  });
  const gy = y + 122 + FEATS.length * 52 + 26;
  txt('SHADOW GRADE BY DOMINANCE', x + 50, gy, 12, 'rgba(180,210,255,0.8)', 'left', 600, 3);
  GRADES.forEach((g, i) => txt(`${g.toUpperCase()} ${GRADE_MIN[i]}+`, x + 50 + i * 165, gy + 26, 13, GRADE_COL[i], 'left', 700, 2));
  txt('Refight Ashfang with a cleaner kill to raise its shadow to a higher grade.', x + 50, gy + 54, 12, 'rgba(200,220,255,0.65)', 'left', 600, 0.5);
}

function drawControlsPanel(x, y, w, h) {
  panel(x, y, w, h, 'CONTROLS');
  const rows = [
    ['W A S D', 'Move'],
    ['LEFT CLICK', 'Light attack chain, up to four hits. Hold to keep chaining'],
    ['RIGHT CLICK', 'Smash finisher. More lights before it = a bigger finisher'],
    ['SPACE', 'Dash. Dodging at the last moment slows time and keeps your chain'],
    ['Q', 'Umbral Rend: piercing ranged slash'],
    ['E', 'Alpha Lunge (unlocks when you break Ashfang\'s fang)'],
    ['F', 'Hold on a soul to raise it. Tap to order shadows to strike'],
    ['1', 'Potion (three per run)'],
    ['C / ESC', 'Status and level-up screen'],
  ];
  rows.forEach((r, i) => {
    const yy = y + 94 + i * 43;
    txt(r[0], x + 50, yy, 14, '#7fe0ff', 'left', 800);
    txtWrap(r[1], x + 190, yy - (txtWidth(r[1], 13) > w - 230 ? 8 : 0), w - 230, 13, '#d7e8ff');
  });
  txtWrap('Red marks on the floor: get out. Gold glow: dodge it late for a big stagger.', x + 50, y + 94 + rows.length * 43 + 10, w - 300, 13, '#ffd75a');
  const armed = drawControlsPanel.armed > G.time;
  if (btn(x + w - 230, y + h - 62, 180, 34, armed ? 'CLICK AGAIN TO ERASE' : 'RESET SAVE', { size: 11 })) {
    if (armed) { G.save = newSave(); writeSave(); drawControlsPanel.armed = 0; }
    else drawControlsPanel.armed = G.time + 3;
  }
}

function drawHub() {
  const s = G.save, t = G.time;
  uiStart();
  box(0, 0, VW, VH, '#04050c');
  stamp(ditherArt('hub', UI_W, UI_H, '#141b44', (px, py) => py / UI_H * 0.75, 10), 0, 0);
  const motes = [];
  for (let i = 0; i < 46; i++) {
    const x = (i * 137.5 + t * (6 + i % 5 * 3)) % VW, y = VH - ((i * 71.3 + t * (14 + i % 7 * 5)) % VH);
    motes.push([Math.round(x * UI_S), Math.round(y * UI_S), i % 3 ? '#4f7cff' : '#9a7cff', 0.8, i % 4 === 3]);
  }
  drawMotePixels(ctx, motes, 1 / UI_S);
  drawPortal(ctx, 250, 452, 104, '#3f8cff', t, 1 / UI_S);
  edgeFade('#000000', 0.5, 1.45, 1);

  txt('GRAVECALLER', 60, 92, 44, '#ffffff', 'left', 800, 6);
  txt(`E-RANK HUNTER   LV ${s.level}${s.points > 0 ? '   ' + s.points + ' PTS' : ''}`, 62, 120, 13, s.points > 0 ? '#7fe0ff' : 'rgba(180,210,255,0.8)', 'left', 600, 4);

  const tabs = [['status', 'STATUS'], ['shadows', 'SHADOWS'], ['feats', 'MASTERY'], ['controls', 'CONTROLS']];
  tabs.forEach(([id, label], i) => {
    if (btn([60, 148, 246, 344][i], 150, [86, 96, 96, 102][i], 38, label, { size: 11, gap: 0, active: G.hubTab === id })) G.hubTab = id;
  });

  txt('ASHEN KENNEL', 250, 596, 16, '#cfeaff', 'center', 700, 6);
  txt('E-RANK GATE', 250, 616, 11, 'rgba(180,210,255,0.7)', 'center', 600, 4);
  if (btn(100, 634, 300, 52, 'ENTER GATE', { size: 18 })) { startRun(); return; }

  // art direction pilot: switch styles here, or compare them on the showcase page
  const style = STYLES[G.settings.style] || STYLES.A;
  if (btn(60, 206, 268, 30, `STYLE ${G.settings.style}   ${style.name.toUpperCase()}`, { size: 10 })) {
    G.settings.style = G.settings.style === 'A' ? 'B' : 'A'; writeSettings();
  }
  if (btn(334, 206, 112, 30, 'MAIN MENU', { size: 10 })) { Title.enter(); return; }

  const px = 490, py = 70, pw = 740, ph = 590;
  if (G.hubTab === 'status') drawStatusPanel(px, py, pw, ph);
  else if (G.hubTab === 'shadows') drawShadowsPanel(px, py, pw, ph);
  else if (G.hubTab === 'feats') drawFeatsPanel(px, py, pw, ph);
  else drawControlsPanel(px, py, pw, ph);
}


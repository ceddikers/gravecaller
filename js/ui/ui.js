'use strict';
// Interface drawing: System windows, HUD, results, hub and menus. Screen-space only.

// ------------------------------------------------------------------ Drawing helpers

const FONT = '"Segoe UI", "Trebuchet MS", sans-serif';

function txt(s, x, y, size, color = '#dfeaff', align = 'left', weight = 600, spacing = 0) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  if ('letterSpacing' in ctx) ctx.letterSpacing = spacing + 'px';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}

function bar(x, y, w, h, k, color, lagK) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(x, y, w, h);
  if (lagK !== undefined) { ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(x, y, w * clamp(lagK, 0, 1), h); }
  ctx.fillStyle = color; ctx.fillRect(x, y, w * clamp(k, 0, 1), h);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x, y, w * clamp(k, 0, 1), h * 0.35);
}

// The blue "System" window used for every menu.
function panel(x, y, w, h, title) {
  ctx.save();
  ctx.shadowColor = 'rgba(50,140,255,0.55)'; ctx.shadowBlur = 26;
  ctx.fillStyle = 'rgba(4,10,26,0.93)'; ctx.fillRect(x, y, w, h);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#3f9cff'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.strokeStyle = 'rgba(63,156,255,0.25)'; ctx.strokeRect(x + 6.5, y + 6.5, w - 12, h - 12);
  ctx.strokeStyle = '#cfeaff'; ctx.lineWidth = 2.5;
  const L = 16;
  for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(cx + dx * L, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * L); ctx.stroke();
  }
  if (title) {
    txt(title, x + w / 2, y + 40, 21, '#cfeaff', 'center', 700, 5);
    ctx.fillStyle = 'rgba(63,156,255,0.6)'; ctx.fillRect(x + 30, y + 56, w - 60, 1.5);
  }
  ctx.restore();
}

function btn(x, y, w, h, label, o = {}) {
  const m = Input.mouse;
  const hov = !o.disabled && m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h;
  ctx.save();
  ctx.fillStyle = o.active ? 'rgba(60,150,255,0.34)' : hov ? 'rgba(60,150,255,0.24)' : 'rgba(20,45,90,0.35)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = o.disabled ? 'rgba(120,140,170,0.3)' : (hov || o.active) ? '#cfeaff' : '#3f9cff';
  ctx.lineWidth = 1.5; ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  txt(label, x + w / 2, y + h / 2 + (o.size || 15) * 0.36, o.size || 15, o.disabled ? 'rgba(160,180,210,0.4)' : '#e6f3ff', 'center', 700, 2);
  ctx.restore();
  if (hov && m.lp) { m.lp = false; Sfx.play('ui'); return true; }
  return false;
}


function drawBossIntro(b) {
  const k = clamp(b.t / 0.4, 0, 1) * clamp((1.9 - b.t) / 0.3, 0, 1);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, VW, 74 * k); ctx.fillRect(0, VH - 74 * k, VW, 74 * k);
  ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(255,90,40,0.85)'; ctx.fillRect(90, 520, 6, 86);
  txt('ASHFANG', 114, 572, 62, '#ffffff', 'left', 800, 12);
  txt('THE KENNEL ALPHA', 118, 602, 18, '#ff9a6a', 'left', 600, 8);
  ctx.globalAlpha = 1;
}

function drawHud() {
  const p = G.player, s = G.save, b = G.boss, r = G.room;

  // room label and shadow squad
  txt('ASHEN KENNEL', 28, 36, 15, '#cfeaff', 'left', 700, 4);
  txt(`E-RANK GATE   ${r.def.boss ? 'BOSS' : 'ROOM ' + (r.i + 1) + ' / ' + (ROOMS.length - 1)}`, 28, 56, 12, 'rgba(180,210,255,0.7)', 'left', 600, 2);
  G.allies.forEach((a, i) => {
    const y = 84 + i * 26;
    txt(SHADOW_DEFS[a.type].name.toUpperCase(), 28, y + 4, 11, GRADE_COL[a.grade], 'left', 700, 2);
    bar(124, y - 5, 90, 6, a.hp / a.maxHp, '#7a5cff');
  });

  // health, mana, experience
  const hx = 28, hy = VH - 74;
  txt('LV ' + s.level, hx, hy - 12, 16, '#ffffff', 'left', 800, 2);
  if (s.points > 0) txt(`${s.points} POINTS  [C]`, hx + 70, hy - 12, 12, '#7fe0ff', 'left', 700, 2);
  bar(hx, hy, 320, 16, p.hp / p.maxHp, '#e0463c', p.hpLag / p.maxHp);
  txt(`${Math.ceil(p.hp)} / ${p.maxHp}`, hx + 312, hy + 13, 12, '#ffffff', 'right', 700);
  bar(hx, hy + 24, 250, 9, p.mp / p.maxMp, '#3f8cff');
  bar(0, VH - 5, VW, 5, s.xp / xpNeed(s.level), '#5fd0ff');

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
  const sw = 62, x0 = VW / 2 - slots.length * (sw + 8) / 2;
  slots.forEach((sl, i) => {
    const x = x0 + i * (sw + 8), y = VH - 78;
    ctx.fillStyle = 'rgba(4,10,26,0.85)'; ctx.fillRect(x, y, sw, 52);
    ctx.strokeStyle = sl.locked ? 'rgba(120,140,170,0.3)' : '#3f9cff'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 0.5, y + 0.5, sw, 52);
    const col = sl.locked || sl.dim ? 'rgba(160,180,210,0.35)' : '#e6f3ff';
    txt(sl.key, x + sw / 2, y + 22, 15, col, 'center', 800, 1);
    txt(sl.locked ? 'LOCKED' : sl.label, x + sw / 2, y + 41, 10, col, 'center', 700, 1.5);
    if (sl.cd > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      const k = clamp(sl.cd / sl.max, 0, 1);
      ctx.fillRect(x + 1, y + 1 + 50 * (1 - k), sw - 1, 50 * k);
    }
    if (sl.count !== undefined) txt('x' + sl.count, x + sw - 5, y + 13, 11, '#5cff9a', 'right', 800);
  });

  // chain pips: shows which finisher the next smash will be
  const cx = VW / 2, cy = VH - 102;
  for (let i = 0; i < 4; i++) {
    const lit = i < p.pips;
    ctx.save(); ctx.translate(cx - 39 + i * 26, cy); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = lit ? '#7fc4ff' : 'rgba(255,255,255,0.12)';
    ctx.fillRect(-7, -7, 14, 14);
    if (lit) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, 16, '#4a9cff', 0.8); }
    ctx.restore();
  }
  txt('SMASH: ' + LONGSWORD.smashes[p.pips].name, cx, cy - 18, 12, p.pips >= 3 ? '#ffd75a' : 'rgba(200,225,255,0.8)', 'center', 700, 3);

  // boss frame
  if (b && !['intro', 'corpse'].includes(b.state)) {
    const bw = 620, bx = VW / 2 - bw / 2, by = 44;
    txt('ASHFANG, THE KENNEL ALPHA', VW / 2, by - 10, 15, b.phase === 2 ? '#ffb070' : '#ffffff', 'center', 700, 5);
    bar(bx, by, bw, 14, b.hp / b.maxHp, b.phase === 2 ? '#ff7a2a' : '#d8392f');
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(bx + bw * 0.55, by - 3, 2, 20);
    bar(bx + 110, by + 22, bw - 220, 6, b.stagger / 100, b.down ? '#ffffff' : '#ffd75a');
    txt('STAGGER', bx + 100, by + 29, 10, 'rgba(255,220,130,0.8)', 'right', 700, 2);
    const run = G.run;
    txt(`PERFECT ${run.perfects}   STAGGER ${run.staggers}   HITS TAKEN ${run.hits}   ${b.fang ? 'FANG INTACT' : 'FANG BROKEN'}`,
      VW / 2, by + 52, 11, 'rgba(200,225,255,0.65)', 'center', 600, 2);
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
    ctx.fillStyle = 'rgba(4,10,26,0.7)'; ctx.fillRect(VW - 320, 22, 296, 22 + lines.length * 20);
    lines.forEach((l, i) => txt(l, VW - 306, 46 + i * 20, 12, 'rgba(210,230,255,0.85)', 'left', 600, 1));
  }
}


const fmtTime = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

function drawResults() {
  const res = G.results, s = G.save;
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, VW, VH);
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
  ctx.fillStyle = 'rgba(63,156,255,0.4)'; ctx.fillRect(x + 50, ty - 20, w - 100, 1);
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
  ctx.fillStyle = 'rgba(20,0,0,0.6)'; ctx.fillRect(0, 0, VW, VH);
  txt('YOU DIED', VW / 2, 300, 72, '#ff5a4a', 'center', 800, 20);
  txt('EXPERIENCE AND SHADOWS ARE KEPT', VW / 2, 340, 14, 'rgba(255,200,190,0.8)', 'center', 600, 4);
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
    txt(d[0], dx, y + 176, 11, 'rgba(180,210,255,0.7)', 'left', 600, 2);
    txt(String(d[1]), dx, y + 200, 20, '#ffffff', 'left', 800);
  });

  txt(s.points > 0 ? `POINTS AVAILABLE: ${s.points}` : 'NO POINTS TO SPEND', x + 50, y + 250, 14, s.points > 0 ? '#7fe0ff' : 'rgba(180,210,255,0.5)', 'left', 700, 3);
  STAT_INFO.forEach((st, i) => {
    const yy = y + 280 + i * 58;
    ctx.fillStyle = 'rgba(40,90,170,0.16)'; ctx.fillRect(x + 40, yy, w - 80, 48);
    txt(st.name, x + 60, yy + 30, 15, '#cfeaff', 'left', 700, 4);
    txt(String(s.stats[st.id]), x + 250, yy + 32, 22, '#ffffff', 'left', 800);
    txt(st.desc, x + 310, yy + 30, 12, 'rgba(200,220,255,0.7)', 'left', 600, 1);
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
    ctx.fillStyle = i < used ? '#8a6cff' : 'rgba(255,255,255,0.12)';
    ctx.fillRect(x + 170 + i * 30, y + 86, 22, 16);
  }
  txt(`${used} / ${s.command}`, x + 180 + s.command * 30, y + 100, 15, '#ffffff', 'left', 800, 2);
  txt('Your most expensive deployed shadow is the Vanguard and costs only 1.', x + 50, y + 128, 12, 'rgba(200,220,255,0.7)', 'left', 600, 0.5);

  if (!s.shadows.length) {
    txt('NO SHADOWS YET', x + w / 2, y + 250, 18, 'rgba(200,220,255,0.6)', 'center', 700, 5);
    txt('Defeat Ashfang, then hold [F] to raise it.', x + w / 2, y + 282, 13, 'rgba(200,220,255,0.6)', 'center', 600, 1);
    txt('After that, fallen wolves sometimes leave a soul you can raise too.', x + w / 2, y + 304, 13, 'rgba(200,220,255,0.6)', 'center', 600, 1);
    return;
  }
  const van = vanguardOf(s.shadows);
  const order = { ashfang: 0, ridgeback: 1, fangling: 2 };
  [...s.shadows].sort((a, b) => order[a.type] - order[b.type]).forEach((sh, i) => {
    const def = SHADOW_DEFS[sh.type], yy = y + 150 + i * 50;
    if (yy > y + h - 60) return;
    ctx.fillStyle = sh.deployed ? 'rgba(110,80,255,0.18)' : 'rgba(40,90,170,0.14)';
    ctx.fillRect(x + 40, yy, w - 80, 42);
    txt(def.name.toUpperCase(), x + 60, yy + 27, 15, '#ffffff', 'left', 700, 3);
    txt(GRADES[sh.grade].toUpperCase(), x + 210, yy + 27, 12, GRADE_COL[sh.grade], 'left', 700, 3);
    txt(sh === van ? `COST 1  (VANGUARD, NORMALLY ${def.cost})` : `COST ${def.cost}`, x + 340, yy + 27, 12, sh === van ? '#b49cff' : 'rgba(200,220,255,0.75)', 'left', 600, 1);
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
    ctx.fillStyle = done ? 'rgba(255,215,90,0.10)' : 'rgba(40,90,170,0.14)';
    ctx.fillRect(x + 40, yy, w - 80, 44);
    txt(done ? 'DONE' : 'OPEN', x + 60, yy + 28, 11, done ? '#ffd75a' : 'rgba(160,180,210,0.5)', 'left', 800, 2);
    txt(f.name.toUpperCase(), x + 120, yy + 20, 14, done ? '#ffd75a' : '#ffffff', 'left', 700, 3);
    txt(f.desc, x + 120, yy + 37, 12, 'rgba(200,220,255,0.7)', 'left', 600, 0.5);
    txt(`+${FEAT_REWARD} POINTS`, x + w - 60, yy + 28, 12, done ? 'rgba(255,215,90,0.6)' : '#7fe0ff', 'right', 700, 2);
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
    const yy = y + 100 + i * 38;
    txt(r[0], x + 60, yy, 14, '#7fe0ff', 'left', 800, 3);
    txt(r[1], x + 230, yy, 13, 'rgba(215,232,255,0.9)', 'left', 600, 0.5);
  });
  txt('Red marks on the floor: get out. Gold glow: dodge it late for a big stagger.', x + 60, y + 100 + rows.length * 38 + 8, 13, '#ffd75a', 'left', 600, 0.5);
  const armed = drawControlsPanel.armed > G.time;
  if (btn(x + w - 230, y + h - 62, 180, 34, armed ? 'CLICK AGAIN TO ERASE' : 'RESET SAVE', { size: 11 })) {
    if (armed) { G.save = newSave(); writeSave(); drawControlsPanel.armed = 0; }
    else drawControlsPanel.armed = G.time + 3;
  }
}

function drawHub() {
  const s = G.save, t = G.time;
  const bg = ctx.createLinearGradient(0, 0, 0, VH);
  bg.addColorStop(0, '#04050c'); bg.addColorStop(1, '#0a0d1e');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, VW, VH);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) {
    const x = (i * 137.5 + t * (6 + i % 5 * 3)) % VW, y = VH - ((i * 71.3 + t * (14 + i % 7 * 5)) % VH);
    glow(ctx, x, y, 3 + i % 4, i % 3 ? '#3f6cff' : '#8a6cff', 0.5);
  }
  ctx.restore();
  drawPortal(ctx, 250, 452, 104, '#3f8cff', t);
  ctx.drawImage(vignette, 0, 0);

  txt('GRAVECALLER', 60, 92, 44, '#ffffff', 'left', 800, 10);
  txt(`E-RANK HUNTER   LV ${s.level}${s.points > 0 ? '   ' + s.points + ' PTS' : ''}`, 62, 120, 13, s.points > 0 ? '#7fe0ff' : 'rgba(180,210,255,0.8)', 'left', 600, 4);

  const tabs = [['status', 'STATUS'], ['shadows', 'SHADOWS'], ['feats', 'MASTERY'], ['controls', 'CONTROLS']];
  tabs.forEach(([id, label], i) => {
    if (btn(60 + i * 98, 150, 92, 38, label, { size: 11, active: G.hubTab === id })) G.hubTab = id;
  });

  txt('ASHEN KENNEL', 250, 596, 16, '#cfeaff', 'center', 700, 6);
  txt('E-RANK GATE', 250, 616, 11, 'rgba(180,210,255,0.7)', 'center', 600, 4);
  if (btn(100, 634, 300, 52, 'ENTER GATE', { size: 18 })) { startRun(); return; }

  // art direction pilot: switch styles here, or compare them on the showcase page
  const style = STYLES[G.settings.style] || STYLES.A;
  if (btn(60, 206, 286, 30, `ART STYLE  ${G.settings.style}  -  ${style.name.toUpperCase()}`, { size: 10 })) {
    G.settings.style = G.settings.style === 'A' ? 'B' : 'A'; writeSettings();
  }
  if (btn(352, 206, 92, 30, 'SHOWCASE', { size: 10 })) { window.location.href = 'showcase.html'; return; }

  const px = 490, py = 70, pw = 740, ph = 590;
  if (G.hubTab === 'status') drawStatusPanel(px, py, pw, ph);
  else if (G.hubTab === 'shadows') drawShadowsPanel(px, py, pw, ph);
  else if (G.hubTab === 'feats') drawFeatsPanel(px, py, pw, ph);
  else drawControlsPanel(px, py, pw, ph);
}


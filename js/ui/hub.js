'use strict';
// The hub: the hunter waits before the gate with every shadow he has deployed, and the System window
// beside him holds his stats, skills, talents, gear, shadows, mastery and controls. Deploying or recalling a shadow
// happens on the stage as well as in the list.

const HUB_TABS = [['status', 'STATUS'], ['skills', 'SKILLS'], ['throne', 'THRONE'], ['forge', 'FORGE'], ['shadows', 'SHADOWS'], ['feats', 'MASTERY'], ['controls', 'CONTROLS']];
// where each shadow stands: how far to the hunter's side and behind him (-) or in front (+)
// (the first two have room for something big)
const HUB_SPOTS = [[-88, -24], [92, -24], [-62, 50], [64, 52], [-122, 36], [124, 38], [-44, -66], [46, -66], [-118, -80], [120, -80], [0, 84]];

const Hub = {
  room: null, acc: 0, alpha: 0, skill: 'rend', shadow: null, seen: null, boss: 'ashfang',
  item: null, tryOn: null,   // what is picked in the Forge, and what he is trying on

  enter(tab) {
    G.state = 'hub'; G.sub = 'view'; G.exam = null;
    Run.clear();   // he is home: the run is over (world/run.js)
    G.hubTab = tab || G.hubTab || 'status';
    const W = 1400, H = 1300;
    G.run = { xp: 0, time: 0, hits: 0, potions: 0, perfects: 0, staggers: 0 };
    this.room = G.room = { i: 1, W, H, def: { waves: [] }, wave: 0, cleared: true, portal: { x: W / 2, y: 95 }, arena: buildArena(W, H) };
    Object.assign(G, { enemies: [], allies: [], projectiles: [], hazards: [], souls: [], corpses: [], decoys: [], phantoms: [], pools: [], wheel: null, fKey: null, boss: null, cine: null, lab: null, impact: null, toast: null, trans: null, tokens: 0, hitstop: 0, slowT: 0, lvlBanner: 0, hold: 0, fade: 0, lockInput: false });
    FX.clear(); Stage.reset(); Sfx.intensity(false);
    if (Array.isArray(G.save.news) && G.save.news.length) {
      const id = G.save.news.shift();
      if (!G.save.news.length) delete G.save.news;
      const at = slotOf(G.save, 'grave'), key = at >= 0 ? slotKey(at) : '';
      if (id === 'squad') G.toast = { text: 'YOUR LEAD COSTS 1 COMMAND, SO OTHERS CAN JOIN IT. SEE SHADOWS', t: 7 };
      if (id === 'stats') G.toast = { text: 'STATS HAVE CHANGED. RESET YOUR POINTS FREE IN STATUS', t: 7 };
      if (id === 'drops') G.toast = { text: 'ENEMIES NOW DROP MATERIALS. BOSSES ONLY SOMETIMES LEAVE KEEPSAKES', t: 7 };
      if (id === 'forge') G.toast = { text: 'THE FORGE IS OPEN. GATES NOW LEAVE YOU MATERIALS', t: 7 };
      if (id === 'grave') G.toast = { text: `NEW SKILL: GRAVECALL  ${key ? `[${key}]` : '-  PUT IT ON A KEY IN SKILLS'}`, t: 7 };
    }
    const p = G.player = new Player();
    p.place(W / 2, 236, Math.PI / 2);
    this.acc = 0; this.shadow = null; this.tryOn = null;
    this.sync(true);
    const c = this.view();
    Cam.snap(c.x, c.y, c.z);
  },
  get on() { return G.state === 'hub' && !!this.room && G.room === this.room; },
  // Call when starting anything else.
  leave() { if (this.room && G.room === this.room) G.room = null; this.room = null; },

  // The camera keeps him in the middle of the space left of the window.
  view() { const p = G.player, z = BASE_ZOOM * 1.5; return { x: scrX(p.x, p.y) + (VW / 2 - 246) / z, y: scrY(p.x, p.y) - 104 / z, z }; },

  // The shadows on the stage are the ones deployed.
  sync(quiet) {
    const p = G.player, out = G.save.shadows.filter(s => s.deployed);
    for (const a of [...G.allies]) {
      if (out.includes(a.sh)) continue;
      G.allies.splice(G.allies.indexOf(a), 1);
      shadeBurst(a.x, a.y, 14, 60, a.r);
    }
    for (const sh of out.sort((a, b) => SHADOW_DEFS[b.type].cost - SHADOW_DEFS[a.type].cost)) {
      if (G.allies.some(a => a.sh === sh)) continue;
      const used = new Set(G.allies.map(a => a.spot)), big = SHADOW_DEFS[sh.type].big || mobDef(sh.type).r > 34, free = HUB_SPOTS.map((q, i) => i).filter(i => !used.has(i));
      const spot = (big ? free[0] : free.find(i => i > 1)) ?? free[0] ?? 0, [dx, dy] = HUB_SPOTS[spot];
      const w = makeMob(sh.type, p.x + dx, p.y + dy, 'ally', sh.grade);
      bindShadow(w, sh);
      w.spot = spot; w.pickTarget = () => null;
      w.ang = w.rig.ang = w.lastAng = Math.PI / 2; w.rig.reset(w.x, w.y, w.ang);
      if (quiet) { w.state = 'chase'; w.t = 0; } else { shadeBurst(w.x, w.y, 14, 64, w.r); Sfx.play('reform'); }
      w.home = { x: w.x, y: w.y };
      G.allies.push(w);
    }
  },

  update(rdt) {
    if (!this.on) this.enter(G.hubTab);
    if (Bind.menu('back') && !JobPick.wanted(G.save)) { Bind.eatMenu('back'); Pause.open(); return; }
    this.sync(false);
    const p = G.player, m = Input.mouse;
    p.recalc();
    // he turns after the mouse but always keeps his face to the viewer
    const look = Cam.toGround(m.x, m.y), aim = { x: look.x, y: Math.max(p.y + 60, look.y) };
    this.acc = Math.min(this.acc + rdt, 0.1);
    while (this.acc >= STEP) {
      this.acc -= STEP;
      for (const e of [p, ...G.allies]) { e.px = e.x; e.py = e.y; e.pz = e.z || 0; }
      G.simTime += STEP;
      p.readInput({ mx: 0, my: 0, aim });
      p.update(STEP);
      for (const a of G.allies) { a.update(STEP); a.x = chase(a.x, a.home.x, 6, STEP); a.y = chase(a.y, a.home.y, 6, STEP); }
    }
    this.alpha = clamp(this.acc / STEP, 0, 1);
    const c = this.view();
    Cam.update(rdt, c.x, c.y, c.z, null);
  },

  draw() {
    if (!this.on) this.enter(G.hubTab);
    const ents = [G.player, ...G.allies], s = G.save;
    interpOn(ents, this.alpha);
    drawWorld(this.alpha);
    interpOff(ents);
    uiStart();
    sideFade(VW, 400);
    edgeFade('#03030c', 0.62, 1.2, 0.9);
    stamp(ditherArt('hubtop', UI_W, 74, '#03030c', (x, y) => 0.85 * (1 - y / 74), 10), 0, 0);
    stamp(ditherArt('hubfoot', UI_W, 100, '#03030c', (x, y) => 0.9 * Math.min(1, y / 50), 10), 0, VH - 200);

    if (G.hubTab === 'throne') box(0, 0, VW, VH, 'rgba(2,3,12,0.45)');
    HUB_TABS.forEach(([id, label], i) => {
      const x = 490 + i * 106;
      if (btn(x, 22, 104, 38, label, { size: 12, gap: 1, active: G.hubTab === id })) { G.hubTab = id; this.tryOn = null; }
      if ((id === 'status' && s.points > 0) || (id === 'forge' && anyForge(s)) || (id === 'throne' && throneOpen(s) && talentsLeft(s) > 0)) diamond(x + 95, 28, 3, '#ffd75a');
    });
    if (G.hubTab === 'throne') {
      txt(`${rankOf(s)}-RANK HUNTER   LEVEL ${s.level}`, 46, 50, 13, '#c4d8f8', 'left', 600, 3, 'line');
      drawThronePanel();
      return;
    }

    txt('GRAVECALLER', 44, 72, 44, '#ffffff', 'left', 800, 4);
    txt(`${rankOf(s)}-RANK HUNTER   LEVEL ${s.level}`, 46, 98, 13, '#c4d8f8', 'left', 600, 3, 'line');

    // which gate: the arrows go through them once there is more than one
    const ids = Object.keys(GATES), at = Math.max(0, ids.indexOf(G.gate)), gate = GATES[ids[at]], open = gateOpen(s, ids[at]);
    this.room.portal.glow = open ? gate.glow : '#4a5470';
    // (once its boss is beaten, the box to start on its third floor sits between its name and the button)
    // a cleared gate he has outranked has a second, red tab: its Red Gate (world/red.js)
    const reds = G.settings.red || (G.settings.red = {}), hasRed = redOpen(s, ids[at]), red = hasRed && !!reds[ids[at]];
    if (hasRed) [['NORMAL', false], ['RED', true]].forEach(([label, on], i) => {
      if (btn(246 - 104 + i * 106, 526, 102, 26, label, { size: 10, gap: 1, active: red === on })) { reds[ids[at]] = on; writeSettings(); Sfx.play(on ? 'marked' : 'gift', 0.5); }
    });
    if (red) this.room.portal.glow = RED.col;
    const deep = !red && open && deepOpen(s, ids[at]), up = deep ? 22 : 0;
    if (deep && tickBox(246, 594, 'START ON FLOOR 3', !!G.settings.deep)) { G.settings.deep = !G.settings.deep; writeSettings(); }
    const name = (red ? 'RED ' : '') + gate.name.toUpperCase();
    txt(name, 246, 586 - up, txtWidth(name, 19, 4) > 290 ? 15 : 19, red ? '#ff8a90' : open ? '#e4f2ff' : '#7886a8', 'center', 700, 4, 'line');
    txt(red ? `${'EDCB'[gateRank(ids[at]) + 1]}-RANK  -  ONE FLOOR, SEALED` : open ? gate.rank + (gate.level ? `   LEVEL ${gate.level}+` : '') : (s.clears ? gate.how : 'Defeat Ashfang, then pass the exam').toUpperCase(), 246, 606 - up, 11, red ? '#ff5a64' : open ? '#a4bce4' : '#ffd75a', 'center', 600, open ? 4 : 1, 'line');
    if (red) tipFor(96, 574, 300, 40, () => [['Red Gate', 'title'], ['The gate reopened a rank up: its third floor alone, then its boss.'], [`Its enemies have ${Math.round((RED.foeHp - 1) * 100)}% more health and hit ${Math.round((RED.foeDmg - 1) * 100)}% harder. Every hall has a marked one, and every anchor must break.`], [`The boss has ${Math.round((RED.bossHp - 1) * 100)}% more health, hits ${Math.round((RED.bossDmg - 1) * 100)}% harder, and has moves of his own.`], [`What you gather is held until the boss dies. Leave and it is lost.`], [`Pays ${RED.pay}x XP and salt. Only a Red kill can raise a Marshal (${GRADE_MIN[4]} Dominance).`, 'num']]);
    [-1, 1].forEach(d => { if (btn(246 + d * 178 - 18, 624, 36, 36, d < 0 ? '<' : '>', { size: 16 })) G.gate = ids[(at + d + ids.length) % ids.length]; });
    if (btn(96, 618, 300, 48, red ? 'ENTER RED GATE' : 'ENTER GATE', { size: red ? 16 : 18, disabled: !open })) { if (red) RedGate.start(); else startRun(); return; }
    // the exam for the next rank, once he is ready for it
    const exam = examFor(s);
    let menuX = 176;
    if (exam) {
      const past = examPast(s, exam), label = past ? EXAMS[exam].again : EXAMS[exam].name, long = label.length > 12;
      // both buttons, centred under the gate
      const w = long ? 190 : 146, x = 246 - (w + 154) / 2;
      menuX = x + w + 8;
      if (btn(x, 676, w, 28, label, { size: long ? 10 : 11, gap: long ? 1 : undefined, active: !past })) { startExam(exam); return; }
      if (!past) diamond(x + w - 8, 680, 3, Math.floor(G.time * 2) % 2 ? '#fff0b0' : '#ffd75a');
    }
    if (btn(menuX, 676, exam ? 146 : 140, 28, 'MAIN MENU', { size: 10 })) { this.leave(); Title.enter(); return; }

    const px = 490, py = 70, pw = 740, ph = 590;
    ({ status: drawStatusPanel, skills: drawSkillsPanel, forge: drawForgePanel, shadows: drawShadowsPanel, feats: drawFeatsPanel, controls: drawControlsPanel }[G.hubTab] || drawStatusPanel)(px, py, pw, ph);
  },
};

// ---------------------------------------------------------------- skills

// Everything else worth an exact number, listed under the skills.
const TECHS = {
  finishers: {
    name: 'Heavy attacks', label: 'HEAVY', icon: 'smash', line: 'Right click. Each light attack (left click) fills a pip, and a heavy attack uses them all. More pips make it stronger.',
    say: p => LONGSWORD.smashes.slice(0, chainMax() + 1).map((a, i) => [`${i} ${i === 1 ? 'PIP' : 'PIPS'}`, `${a.name[0] + a.name.slice(1).toLowerCase()}: ${p.atkP} attack × ${a.mult} = ${Math.round(p.atkP * a.mult)}, ${a.stagger} Stagger${a.counter ? ', can counter' : ''}`]),
  },
  riposte: {
    name: 'Riposte', icon: 'riposte', owned: hasStep, how: 'Defeat Ashfang once',
    line: 'After a perfect dodge, your next light attack or heavy attack takes you through the dark to the attacker\'s back.',
    say: p => [['READY FOR', `${RIPOSTE.window} s after the dodge`], ['DAMAGE', `${p.atkP} attack × ${RIPOSTE.mult} × ${BACK.dmg} from behind = ${Math.round(p.atkP * RIPOSTE.mult * BACK.dmg)}, then the bonus for a perfect dodge`], ['STAGGER', `${RIPOSTE.stagger}`], ['YOUR CHAIN', 'is kept'], ['UNTOUCHABLE', '0.4 s'], ...(tal('twin') ? [['TWICE', 'one perfect dodge readies two (Twin Riposte)']] : []), ...(tal('rMirror') ? [['SECOND HIT', `${Math.round(TN.mirror.k[gradeOf('vael')] * 100)}% of its damage (Mirror)`]] : [])],
  },
  counter: {
    name: 'Counters', label: 'COUNTER', icon: 'counter', line: 'A blue flash on the body means that attack can be countered from the front.',
    say: () => [['WORKS WITH', 'Rising Fang (one light attack, then a heavy attack) and Vital Thrust. Both show a blue diamond'], ['DAMAGE', `× ${DODGE_BONUS}`], ['KNOCKS DOWN', '2.5 s'], ['AUTHORITY', `+${AUTH.counter}`]],
  },
  position: {
    name: 'Position', label: 'FLANK', icon: 'position', line: 'Where you stand when you hit matters. Most enemies face whoever they are fighting.',
    say: p => [['FROM BEHIND', `× ${BACK.dmg} damage and +${BACK.crit * 100}% crit chance, within 60° of its back. Shown in pale blue${tal('keen') ? `. Keen adds ${Math.round(TN.keen * 100)}% more crit chance` : ''}`], ['FACE TO FACE', `× ${HEAD.stagger} Stagger, within 60° of its front`], ['CRITS', `${Math.round(p.crit * 1000) / 10}% chance, × ${CRIT} damage`], ['PERFECT DODGE', `for 1.8 s every hit crits and deals × ${DODGE_BONUS}. Also +10 mana and +${AUTH.dodge} Authority`], ['A DOWNED BOSS', 'takes × 1.3 damage']],
  },
  parts: {
    name: 'Breaking parts', label: 'PARTS', icon: 'parts', line: 'Every gate boss has three parts you can break. Only hits aimed at a part damage it.',
    say: () => [['HOW TO AIM', 'Stand on the part\'s side of the boss and put the cursor on it. Gold corners show it will take damage'],
      ['LIGHT ATTACKS', `${PARTS.light * 100}% of their damage goes to the part too`], ['HEAVY ATTACKS', `${PARTS.heavy * 100}%`], ['SKILLS', `${PARTS.light * 100}%`], ['A DOWNED BOSS', '100% from any of them'],
      ['SUNDER', `${sunderK() > 1 ? `adds ${Math.round((sunderK() - 1) * 100)}% to all of it` : 'learn it on the Throne to deal more'}`],
      ['WHEN IT BREAKS', `the boss loses its attack and reels for a moment. You gain ${AUTH.part} Authority`]],
  },
  crown: {
    name: 'Authority', label: 'CROWN', icon: 'crown', owned: hasCrown, how: 'Raise your first shadow',
    line: 'The crown beside your skills. Each full piece pays for one shadow\'s signature.',
    say: () => [['ONE PIECE', `${AUTH.seg} Authority. Hold ${Bind.label('command')} to spend it`], ['HEAVY ATTACKS', `+${AUTH.smash.slice(0, chainMax() + 1).join(', ')} with 0 to ${chainMax()} pips, when they hit`], ['PERFECT DODGE', `+${AUTH.dodge}`], ['COUNTER', `+${AUTH.counter}`], ['BREAKING', `+${AUTH.stagger} for a stagger, +${AUTH.part} for a part`], ['SHADOW HITS', `+${AUTH.shadow} each, up to ${AUTH.shadowCap} every ${AUTH.shadowTime} s`]],
  },
};

function drawSkillsPanel(x, y, w, h) {
  const s = G.save, p = G.player;
  panel(x, y, w, h, 'SKILLS');
  // the four keys
  SLOT_KEYS.forEach((k, i) => {
    const sx = x + 30 + i * 172, id = s.loadout[i], S = SKILLS[id];
    rowPlate(sx, y + 72, 164, 48, S ? 'violet' : 'blue');
    txt(slotKey(i), sx + 12, y + 102, txtWidth(slotKey(i), 19) > 26 ? 12 : 19, '#ffffff', 'left', 800);
    if (S) { stamp(iconArt(id), sx + 34, y + 78); txt(S.label, sx + 78, y + 101, 12, '#e4d8ff', 'left', 700, 0); } else txt('EMPTY', sx + 40, y + 101, 12, '#5c6890', 'left', 700, 1);
    tipFor(sx, y + 72, 164, 48, () => (S ? skillTip(id) : [['Empty', 'title'], ['Pick a skill below, then choose this key.']]));
  });

  // what there is to look at
  const tile = (id, def, i, top, owned) => {
    const xx = x + 30 + i % 3 * 89, yy = top + Math.floor(i / 3) * 68, on = Hub.skill === id, dim = on ? '#c4d0ec' : '#7886a8', key = slotOf(s, id);
    if (btn(xx, yy, 84, 63, '', { active: on })) Hub.skill = id;
    stamp(iconArt(def.icon || id, !owned), xx + 24, yy + 5);
    txt((def.label || def.name).toUpperCase(), xx + 42, yy + 56, 10, owned ? '#ffffff' : dim, 'center', 700, 0);
    if (key >= 0) txt(slotKey(key), xx + 77, yy + 17, 12, '#ffe08a', 'right', 800);
    else if (!owned && def.lvl) txt(String(def.lvl), xx + 77, yy + 16, 10, dim, 'right', 700);
  };
  const ids = Object.keys(SKILLS), techs = Object.keys(TECHS), mid = y + 150 + Math.ceil(ids.length / 3) * 68;
  ids.forEach((id, i) => tile(id, SKILLS[id], i, y + 134, ownsSkill(s, id)));
  techs.forEach((id, i) => tile(id, TECHS[id], i, mid, !TECHS[id].owned || TECHS[id].owned(s)));

  // the one picked
  const id = Hub.skill, S = SKILLS[id], D = S || TECHS[id] || SKILLS.rend, cx = x + 308, cw = w - 338, owned = S ? ownsSkill(s, id) : !D.owned || D.owned(s);
  rowPlate(cx, y + 134, cw, h - 164);
  stamp(iconArt(D.icon || id, !owned), cx + 14, y + 146);
  txt(D.name.toUpperCase(), cx + 62, y + 170, 19, '#ffffff', 'left', 800, 2);
  let yy = y + 204;
  yy += txtWrap(D.line, cx + 16, yy, cw - 32, 13, '#d7e8ff') * 18 + 8;
  if (!owned) { txt(D.lvl ? `LEARNED AT LEVEL ${D.lvl}` : (D.how || '').toUpperCase(), cx + 16, yy, 12, '#ffd75a', 'left', 700, 1); yy += 24; }
  const M = S && owned && (MUTS[id] || []).find(q => q.id === mutOf(id));
  const rows = [...(S ? [['COST', `${S.cost} mana`], ['COOLDOWN', `${S.cd} s`]] : []), ...D.say(p), ...(M ? M.say(p).filter(([k]) => k !== 'EACH HIT') : []), ...(S && S.counter ? [['COUNTER', 'can counter a blue flash']] : [])];
  for (const [k, v] of rows) {
    txt(k, cx + 16, yy, 11, '#8fb4e8', 'left', 700, 0);
    yy += txtWrap(v, cx + 156, yy, cw - 170, 12, '#ffffff', 'left', 0, 17) * 17 + (rows.length > 8 ? 2 : 6);
  }
  if (S && owned) {
    const by = y + h - 76;
    if (socketFor(id)) drawVersions(id, cx + 16, by - 40, cw - 32); else if (MUTS[id] && throneOpen(s)) txt('ITS TWO OTHER VERSIONS ARE ON THE THRONE', cx + 16, by - 16, 11, '#8a9cc0', 'left', 700, 0);
    txt('PUT IT ON', cx + 16, by + 23, 11, '#8fb4e8', 'left', 700, 0);
    SLOT_KEYS.forEach((k, i) => { if (btn(cx + 116 + i * 66, by, 58, 34, slotKey(i), { size: slotKey(i).length > 2 ? 10 : 15, active: s.loadout[i] === id }) && s.loadout[i] !== id) { equipSkill(s, id, i); writeSave(); } });
  }
}

// A skill in a few lines, for the tooltip over its slot.
function skillTip(id) {
  const S = SKILLS[id], p = G.player, M = (MUTS[id] || []).find(q => q.id === mutOf(id));
  return [[S.name, 'title'], [S.line], ...(M ? [[`${M.name}: ${M.line}`]] : []), [`${S.cost} mana  ·  ${S.cd} s cooldown`, 'num'], ...S.say(p).map(([k, v]) => [`${k[0] + k.slice(1).toLowerCase()}: ${v}`, 'num']), ...(S.counter ? [['Can counter a blue flash', 'num']] : [])];
}

// ---------------------------------------------------------------- shadows

function drawShadowsPanel(x, y, w, h) {
  const s = G.save;
  panel(x, y, w, h, 'SHADOWS');
  // his Command, and who leads
  const lead = leadOf(s.shadows), used = squadCost(s.shadows), bond = lead && BONDS[lead.type];
  txt('COMMAND', x + 40, y + 88, 13, '#8fb4e8', 'left', 700, 2);
  for (let i = 0; i < s.command; i++) diamond(x + 142 + i * 20, y + 83, 4, '#8a6cff', '#04050f', i < used ? 1 : 0, '#1c1448');
  txt(`${used} / ${s.command}`, x + 144 + s.command * 20, y + 88, 13, '#ffffff', 'left', 800, 1);
  if (lead) txt(`LEAD: ${SHADOW_DEFS[lead.type].name.toUpperCase()}`, x + w - 40, y + 88, 13, '#ffd88a', 'right', 700, 1);
  tipFor(x + 30, y + 70, w - 60, 26, () => [['Your squad', 'title'], [`One shadow leads, and costs ${LEAD_COST} Command whatever its type costs. The rest cost what they cost, so add small ones, or another champion when you have enough.`], [bond ? `Now: ${SHADOW_DEFS[lead.type].name} leads, with ${bond.name}.` : 'If a champion leads, its bond changes how you fight while it stands.'], [`With no champion out, the fallen come back ${PACK_REFORM} times as fast while another stands.`], ['Each rank exam you pass gives 1 more Command.', 'num']]);

  if (!s.shadows.length) {
    txt('NO SHADOWS YET', x + w / 2, y + 270, 18, '#8a9cc0', 'center', 700, 4);
    txt(`Defeat Ashfang, then ${Bind.holdWord().toLowerCase()} ${Bind.label('command')} to raise him.`, x + w / 2, y + 302, 13, '#8a9cc0', 'center');
    txt('After that, fallen wolves sometimes leave a soul you can raise too.', x + w / 2, y + 324, 13, '#8a9cc0', 'center');
    return;
  }
  const list = [...s.shadows].sort((a, b) => isChampion(b.type) - isChampion(a.type) || SHADOW_DEFS[b.type].cost - SHADOW_DEFS[a.type].cost);
  if (!list.includes(Hub.shadow)) Hub.shadow = list[0];
  // nine fit. With more, there are pages, and the one with the chosen shadow is shown
  const many = list.length > 9, per = many ? 8 : 9, page = Math.floor(list.indexOf(Hub.shadow) / per), pages = Math.ceil(list.length / per);
  const step = Math.min(60, Math.floor((h - (many ? 176 : 130)) / (many ? per : list.length) / 2) * 2);
  if (many) {
    const py = y + h - 62;
    if (btn(x + 30, py, 40, 30, '<', { size: 13, disabled: page === 0 })) Hub.shadow = list[(page - 1) * per];
    txt(`${page + 1} / ${pages}`, x + 161, py + 20, 12, '#c8b4ff', 'center', 700, 1);
    if (btn(x + 252, py, 40, 30, '>', { size: 13, disabled: page >= pages - 1 })) Hub.shadow = list[(page + 1) * per];
  }
  list.slice(page * per, (page + 1) * per).forEach((sh, i) => {
    const yy = y + 108 + i * step, def = SHADOW_DEFS[sh.type], on = Hub.shadow === sh;
    if (btn(x + 30, yy, 262, step - 6, '', { active: on })) Hub.shadow = sh;
    const mid = yy + (step - 6) / 2;
    diamond(x + 48, Math.round(mid / 2) * 2, 4, isChampion(sh.type) ? '#ffd88a' : '#b49cff', '#04050f', sh.deployed ? 1 : 0, '#141a38');
    txt(def.name.toUpperCase(), x + 66, mid + (step > 44 ? -2 : 6), 13, isChampion(sh.type) && !on ? '#ffe2a0' : '#ffffff', 'left', 700, 1);
    if (step > 44) txt(`${GRADES[sh.grade].toUpperCase()}${sh === lead ? '  LEADS' : isChampion(sh.type) ? '  CHAMPION' : ''}`, x + 66, mid + 16, 10, on ? '#f4ecff' : GRADE_COL[sh.grade], 'left', 700, 1);
    txt('LV ' + sh.level, x + 280, mid + (step > 44 ? -2 : 6), 12, on ? '#ffffff' : '#c8b4ff', 'right', 800);
  });

  const sh = Hub.shadow, def = SHADOW_DEFS[sh.type], q = shadowStats(sh.type, sh.grade, sh.level), base = mobDef(sh.type), cx = x + 308, cw = w - 338;
  rowPlate(cx, y + 108, cw, h - 138, 'violet');
  drawPortrait(sh.type, cx + 14, y + 120);
  txt(def.name.toUpperCase(), cx + 102, y + 142, 19, '#ffffff', 'left', 800, 2);
  txt(`${GRADES[sh.grade].toUpperCase()}${isChampion(sh.type) ? '   CHAMPION' : ''}`, cx + 102, y + 162, 11, GRADE_COL[sh.grade], 'left', 700, 1);
  const top = sh.level >= s.level, need = shadowXpNeed(sh.level);
  txt('LEVEL ' + sh.level, cx + 102, y + 188, 13, '#e4d8ff', 'left', 800, 1);
  bar(cx + 196, y + 180, cw - 214, 6, sh.xp / need, top ? '#6a6490' : '#b49cff');
  tipFor(cx + 100, y + 172, cw - 110, 24, () => [['Shadow levels', 'title'], [top ? 'As high as your own level. It can\'t go past you.' : `${Math.floor(sh.xp)} / ${need} experience`, top ? 'text' : 'num'], [`Deployed shadows earn everything you do. The rest earn ${STORED_XP * 100}%.`], ['Each level adds 8% of the starting health and damage.', 'num']]);

  const big = isChampion(sh.type), B = BONDS[sh.type];
  const mult = `grade × ${GRADE_MULT[sh.grade]}, level × ${shadowLvlMult(sh.level).toFixed(2)}`, T = TRAITS[sh.type], lv = n => sh.level >= n;
  const rows = [
    ['HEALTH', `${Math.round(q.hp)}`, true, () => [['Health', 'title'], [`${base.hp} × ${SHADOW_HP} as a shadow, ${mult} = ${Math.round(q.hp)}`, 'num'], ['Your own stats never change it.']]],
    ['DAMAGE', `${Math.round(q.dmg * 10) / 10}`, true, () => [['Damage', 'title'], [`${base.dmg}, ${mult} = ${Math.round(q.dmg * 10) / 10}`, 'num'], [`Doubled when you tap ${Bind.label('command')} to order a strike. Your own stats never change it.`]]],
    ...(big ? [['BOND', `${B.name}: ${B.say(B, sh.grade)}`, !sh.deployed || sh === lead, () => [[B.name, 'title'], ['Only the bond of whoever leads is on.'], ...GRADES.map((g, i) => [`${g}: ${B.by(B, i)}`, i === sh.grade ? 'num' : 'text'])]]] : []),
    ['SIGNATURE', `${SIGS[sh.type].name}: ${sigSay(sh.type, lv(15))}`, true],
    ...(T ? [['LEVEL 5', `${T.name}: ${T.say(T)}`, lv(5)]] : []),
    ...(T && WOLF[sh.type] ? [['LEVEL 10', `Second Bite: after a lunge, bites whatever is in reach for × ${GNASH.mult} damage`, lv(10)]] : []),
    ...(SIGS[sh.type].say && sigSay(sh.type, true) !== sigSay(sh.type) ? [['LEVEL 15', SIGS[sh.type].grow ? `${SIGS[sh.type].name} ${SIGS[sh.type].grow(SIGS[sh.type])}` : `${SIGS[sh.type].name} grows: ${sigSay(sh.type, true)}`, lv(15)]] : []),
    ...(def.boss ? [] : [['LEVEL 20', 'rises one grade', lv(20)]]),
  ];
  let yy = y + 226;
  for (const [k, v, on, tip] of rows) {
    txt(k, cx + 16, yy, 11, k === 'BOND' && on ? '#ffd88a' : on ? '#b49cff' : '#6c6690', 'left', 700, 0);
    const n = txtWrap(v, cx + 122, yy, cw - 136, 12, on ? '#ffffff' : '#8480a4', 'left', 0, 17);
    if (tip) tipFor(cx + 10, yy - 14, cw - 20, 22, tip);
    yy += n * 17 + 6;
  }

  const by = y + h - 76;
  if (sh.deployed) {
    const leads = sh === lead, can = canLead(s, sh);
    txt(leads ? `LEADS: COSTS ${LEAD_COST}` : `COSTS ${def.cost} COMMAND`, cx + 16, by + 23, 12, leads ? '#ffd88a' : '#c8b4ff', 'left', 700, 0);
    if (btn(cx + cw - 126, by, 110, 34, 'RECALL', { size: 13 })) { recallShadow(s, sh); writeSave(); }
    if (!leads && btn(cx + cw - 246, by, 112, 34, 'MAKE LEAD', { size: 12, disabled: !can })) { setLead(s, sh); writeSave(); }
    if (!leads && !can) tipFor(cx + cw - 246, by, 112, 34, () => [['Make lead', 'title'], [`With it leading, your squad would cost ${squadCost(s.shadows, sh)}. You have ${s.command}.`]]);
  } else {
    const next = leadWith(s, sh);
    txt(!next ? `COSTS ${def.cost}. NOT ENOUGH COMMAND` : next === sh ? `COSTS ${LEAD_COST}, AS LEAD` : `COSTS ${def.cost} COMMAND`, cx + 16, by + 23, 12, next === sh ? '#ffd88a' : '#c8b4ff', 'left', 700, 0);
    if (btn(cx + cw - 156, by, 140, 34, 'DEPLOY', { size: 13, disabled: !next })) { deployShadow(s, sh); writeSave(); }
  }
}

'use strict';
// The hub is home (docs/plan/09, Part D): the hunters' gatehouse (world/home.js), where he walks. The main gate opens
// the gate picker (ui/gates.js); the forge, the seat, the desk and the Low Gate open the System window at their own
// tab, and the status key opens it anywhere. The people there talk (ui/talk.js). His deployed shadows follow him.
// Escape is the pause menu. He doesn't fight at home: the attack keys do nothing here.

const HUB_TABS = [['status', 'STATUS'], ['skills', 'SKILLS'], ['throne', 'THE SEAT'], ['forge', 'FORGE'], ['shadows', 'SHADOWS'], ['feats', 'THE DESK'], ['controls', 'HELP']];   // (HELP: the controls and every tip seen, ui/help.js)
// where each shadow walks, from the hunter: how far to his side, and behind him (-) or in front (+)
const HUB_SPOTS = [[-88, -24], [92, -24], [-62, 50], [64, 52], [-122, 36], [124, 38], [-44, -66], [46, -66], [-118, -80], [120, -80], [0, 84]];
// what each place opens (world/home.js)
const PLACE_SAYS = { gates: 'CHOOSE A GATE', shadows: 'YOUR SHADOWS', low: 'SEND SHADOWS TO WORK', forge: 'FORGE', throne: 'TALENTS', feats: 'CHALLENGES AND FIGHT AGAIN', slate: 'THE POST, YOUR MOVES, DRILLS', chest: 'EVERYTHING YOU HAVE GATHERED' };

const Hub = {
  room: null, acc: 0, alpha: 0, skill: 'rend', shadow: null, seen: null, boss: 'ashfang',
  item: null, tryOn: null,   // what is picked in the Forge, and what he is trying on
  win: false,                // the System window is open
  near: null,                // what he could use from where he stands
  arrive: 0,                 // he is walking out of the gate
  aim: null, eagerT: 0,

  enter(tab) {
    G.state = 'hub'; G.sub = 'view'; G.exam = null; G.yard = null; G.again = null; G.watch = null;
    Run.clear();   // he is home: the run is over (world/run.js)
    G.hubTab = tab || G.hubTab || 'status';
    const s = G.save;
    s.homes = (s.homes || 0) + 1; writeSave();
    G.run = { xp: 0, time: 0, hits: 0, potions: 0, perfects: 0, staggers: 0 };
    this.room = G.room = Home.make();
    Object.assign(G, { enemies: [], allies: [], projectiles: [], hazards: [], souls: [], corpses: [], decoys: [], phantoms: [], pools: [], wheel: null, fKey: null, boss: null, cine: null, lab: null, impact: null, toast: null, trans: null, tokens: 0, hitstop: 0, slowT: 0, lvlBanner: 0, hold: 0, fade: 1, lockInput: false });
    FX.clear(); Stage.reset(); Sfx.intensity(false);
    // plan 21: Gravecall opens with the Bell Warden now, and the Throne's trees one or two at a time (data/shown.js)
    if (Shown.grave(s) && !s.graveGiven) { s.graveGiven = 1; equipNew(s, 'grave'); addNews(s, 'grave'); writeSave(); }
    const trees = throneOpen(s) ? Shown.newTrees(s) : [];
    if (Array.isArray(s.news) && s.news.length) {
      const id = s.news.shift();
      if (!s.news.length) delete s.news;
      const at = slotOf(s, 'grave'), key = at >= 0 ? slotKey(at) : '';
      if (id === 'squad') G.toast = { text: 'YOUR LEAD COSTS 1 COMMAND, SO OTHERS CAN JOIN IT. SEE SHADOWS', t: 7 };
      if (id === 'stats') G.toast = { text: 'STATS HAVE CHANGED. RESET YOUR POINTS FREE IN STATUS', t: 7 };
      if (id === 'drops') G.toast = { text: 'ENEMIES NOW DROP MATERIALS. BOSSES ONLY SOMETIMES LEAVE KEEPSAKES', t: 7 };
      if (id === 'forge') G.toast = { text: 'THE FORGE IS OPEN. GATES NOW LEAVE YOU MATERIALS', t: 7 };
      if (id === 'grave') G.toast = { text: `NEW SKILL: GRAVECALL  ${key ? `[${key}]` : '-  PUT IT ON A KEY IN SKILLS'}`, t: 7 };
      if (id === 'one') G.toast = { text: 'ONE SHADOW OF EACH TYPE NOW: YOUR REPEATS WERE FOLDED INTO THEM. SEE SHADOWS', t: 8 };
    }
    // (plan 21 build 8a: what an older save got back for the cut stat bonuses, said once)
    if (!G.toast && s.cutBack) { const c = s.cutBack; G.toast = { text: [c.stats ? `+${c.stats} STAT POINTS` : '', c.talent ? `+${c.talent} TALENT ${c.talent > 1 ? 'POINTS' : 'POINT'}` : ''].filter(Boolean).join(' AND ') + " BACK: SOME BONUSES WERE CUT (WHAT'S NEW SAYS WHICH)", t: 9 }; delete s.cutBack; writeSave(); }
    // (plan 21 build 8d: skills whose versions opened in a gate)
    if (!G.toast && s.verNew && s.verNew.length) { G.toast = { text: `NEW AT THE SEAT: VERSIONS OF ${s.verNew.map(id => SKILLS[id].name.toUpperCase()).join(', ')}`, t: 7 }; s.verNew = []; writeSave(); }
    if (!G.toast && trees.length) G.toast = { text: `THE THRONE HAS ${trees.length > 1 ? 'NEW TREES' : 'A NEW TREE'}: ${trees.map(id => (id === 'shadows' ? 'SOCKETS' : treeInfo(id).name.toUpperCase())).join(', ')}`, t: 7 };
    if (!G.toast && s.homes <= 1) G.toast = { text: `${Bind.move()} TO WALK.  ${Bind.label('command')} BY THE GATE TO CHOOSE ONE.  ${Bind.label('status')} FOR THE SYSTEM WINDOW`, t: 8 };
    // he walks out of the gate
    const p = G.player = new Player();
    p.place(HOME.door.x, HOME.door.y, Math.PI / 2);
    this.arrive = 0.42; this.aim = null; this.win = false; this.near = null; this.eagerT = 0;
    this.acc = 0; this.shadow = null; this.tryOn = null;
    Talky.done = {}; Talk.end(); GatePicker.close(); LowGate.close(); Chest.close();
    // shadows sent through the Low Gate come home with him, if he did something in a gate that counts
    this.haul = partiesHome(s);
    this.sync(true);
    if (this.haul.length) this.lowGateBurst(this.haul.reduce((k, q) => k + q.types.length, 0));
    Cam.snap(scrX(p.x, p.y), scrY(p.x, p.y, 45), this.zoom());
  },
  get on() { return G.state === 'hub' && !!this.room && G.room === this.room; },
  // Call when starting anything else.
  leave() { if (this.room && G.room === this.room) G.room = null; this.room = null; Home.news = null; Talk.end(); GatePicker.close(); LowGate.close(); Slate.close(); Chest.close(); this.win = false; this.haul = []; },

  zoom() { return BASE_ZOOM * (Talk.on ? 1.22 : 1.1); },
  // The gate's colour: the one picked, red for a Red Gate, grey while it's shut
  glow() {
    const s = G.save, id = GATES[G.gate] ? G.gate : 'kennel', red = redOpen(s, id) && !!(G.settings.red || {})[id];
    return red ? RED.col : gateOpen(s, id) ? GATES[id].glow || '#4a9cff' : '#4a5470';
  },
  open(tab) { this.win = true; G.hubTab = tab || G.hubTab || 'status'; if (!Shown.tab(G.save, G.hubTab)) G.hubTab = Shown.firstTab(G.save); this.tryOn = null; Sfx.play('ui'); },
  use(q) {
    if (q.kind === 'talk') { Talk.start(q.P); return; }
    if (q.act === 'gates') GatePicker.open();
    else if (q.act === 'low') { if (partiesFor(G.save)) LowGate.open(); else this.open('shadows'); }
    else if (q.act === 'slate') Slate.open();
    else if (q.act === 'chest') Chest.open();
    else this.open(q.act);
  },
  // shade pouring into the Low Gate as a party goes, or out of it as one comes home
  lowGateBurst(n = 3) {
    const L = HOME.places.find(q => q.id === 'low');
    for (let i = 0; i < n; i++) shadeBurst(L.x + (i - (n - 1) / 2) * 34, L.y + 10, 16, 70, 26);
  },
  partyOut() { this.lowGateBurst(); },

  // The shadows with him are the ones deployed, each with as many bodies as it stands as.
  sync(quiet) {
    const p = G.player, want = new Map(G.save.shadows.filter(s => s.deployed).map(s => [s, bodiesOf(s)])), have = new Map();
    for (const a of [...G.allies]) {
      const k = (have.get(a.sh) || 0) + 1;
      if (k <= (want.get(a.sh) || 0)) { have.set(a.sh, k); continue; }
      G.allies.splice(G.allies.indexOf(a), 1);
      shadeBurst(a.x, a.y, 14, 60, a.r);
    }
    for (const sh of [...want.keys()].sort((a, b) => SHADOW_DEFS[b.type].cost - SHADOW_DEFS[a.type].cost)) for (let n = have.get(sh) || 0; n < want.get(sh); n++) {
      const used = new Set(G.allies.map(a => a.spot)), big = SHADOW_DEFS[sh.type].big || mobDef(sh.type).r > 34, free = HUB_SPOTS.map((q, i) => i).filter(i => !used.has(i));
      const spot = (big ? free[0] : free.find(i => i > 1)) ?? free[0] ?? 0, [dx, dy] = HUB_SPOTS[spot];
      const w = makeMob(sh.type, p.x + dx, p.y + dy, 'ally', sh.grade);
      bindShadow(w, sh);
      w.spot = spot; w.pickTarget = () => null;
      Home.collide(w);
      w.ang = w.rig.ang = w.lastAng = Math.PI / 2; w.rig.reset(w.x, w.y, w.ang);
      if (quiet) { w.state = 'chase'; w.t = 0; } else { shadeBurst(w.x, w.y, 14, 64, w.r); Sfx.play('reform'); }
      w.home = { x: w.x, y: w.y };
      G.allies.push(w);
    }
  },
  // What a party brought home, set down in front of him: a small window until he closes it
  drawHaul() {
    const L = this.haul, w = 600, h = 96 + L.length * 54, x = (VW - w) / 2, y = VH - h - 60;
    panel(x, y, w, h, 'BACK THROUGH THE LOW GATE');
    L.forEach((q, i) => {
      const yy = y + 88 + i * 54;
      txt(`FROM ${GATES[q.gate].name.toUpperCase()}: ${q.types.map(t => SHADOW_DEFS[t].name).join(', ')}`, x + 28, yy, 12, '#c8b4ff', 'left', 700, 1);
      txt(`+${q.salt} GRAVE SALT${q.basic ? `    +${q.basic} ${MATS[q.mat].name.toUpperCase()}` : ''}`, x + 28, yy + 22, 14, '#ffd88a', 'left', 700, 1);
    });
    txt(`[${Bind.label('command')}] OK`, x + w - 24, y + h - 16, 11, '#8fb4e8', 'right', 700, 1);
  },

  update(rdt) {
    if (!this.on) this.enter(G.hubTab);
    const s = G.save, picking = JobPick.wanted(s);
    if (!picking) {
      if (this.haul && this.haul.length && this.arrive <= 0) {
        if (Bind.pressed('command') || Bind.menu('ok', true) || Bind.menu('back') || Input.mouse.lp) { Bind.eat('command'); Bind.eatMenu('back'); Input.mouse.lp = false; this.haul = []; Sfx.play('ui', 0.5); }
      }
      else if (GatePicker.on) GatePicker.update();
      else if (LowGate.on) LowGate.update();
      else if (Slate.on) Slate.update();
      else if (Chest.on) Chest.update();
      else if (Talk.on) Talk.update(rdt);
      else if (this.win && HunterCard.update()) { /* (the hunter card is open over the window: ui/card.js) */ }
      else if (this.win) { if (Bind.menu('back') || Bind.pressed('status')) { Bind.eatMenu('back'); Bind.eat('status'); this.win = false; Sfx.play('ui', 0.5); } }
      else {
        if (Bind.menu('back')) { Bind.eatMenu('back'); Pause.open(); return; }
        if (Bind.pressed('status')) { Bind.eat('status'); this.open(G.hubTab); }
        else if (Bind.pressed('command') && this.near && this.arrive <= 0) { Bind.eat('command'); this.use(this.near); }
      }
    }
    // a gate, an exam or the title may have taken him out of the house just now
    if (G.state !== 'hub' || !this.on || !this.room) return;
    this.sync(false);
    const p = G.player, free = !picking && !this.win && !Talk.on && !GatePicker.on && !LowGate.on && !Slate.on && !Chest.on && !(this.haul && this.haul.length), room = this.room;
    p.recalc();
    // he walks with the moving keys, and only them
    let mx = 0, my = 0;
    if (this.arrive > 0) { this.arrive -= rdt; my = 1; }
    else if (free) {
      mx = (Bind.down('right') ? 1 : 0) - (Bind.down('left') ? 1 : 0); my = (Bind.down('down') ? 1 : 0) - (Bind.down('up') ? 1 : 0);
      const k = Math.hypot(mx, my); if (k > 1) { mx /= k; my /= k; }
    }
    // (but not while a window is open: a left click is the light attack, and the window's buttons need it. The gate
    // picker, the Low Gate, the slate and the chest lost their clicks to this until v0.43.1.)
    const windowUp = this.win || picking || GatePicker.on || LowGate.on || Slate.on || Chest.on || Talk.on;
    for (const a of ['light', 'heavy', 'dash', 'potion', ...SKILL_ACTS]) if (!windowUp) Bind.eat(a);
    const who = Talk.on && Talk.on.P;
    if (who) this.aim = { x: who.x, y: who.y };
    else if (mx || my) this.aim = { x: p.x + mx * 300, y: p.y + my * 300 };
    const aim = this.aim || { x: p.x, y: p.y + 300 };
    // the people: someone with something new to say looks up as he comes in
    if ((this.eagerT -= rdt) <= 0) { this.eagerT = 0.5; for (const P of room.people) P.eager = !!Talky.fresh(P.id); }
    room.arena.torches[room.gateLamp].col = hexRGB(this.glow());
    G.fade = Math.max(0, G.fade - rdt * 2.5);
    this.acc = Math.min(this.acc + rdt, 0.1);
    while (this.acc >= STEP) {
      this.acc -= STEP;
      for (const e of [p, ...G.allies]) { e.px = e.x; e.py = e.y; e.pz = e.z || 0; }
      G.simTime += STEP;
      p.readInput({ mx, my, aim });
      p.update(STEP);
      if (this.arrive <= 0) Home.collide(p, 16, true);
      // his shadows walk after him and stand about him when he stops
      G.allies.forEach((a, i) => {
        const [dx, dy] = HUB_SPOTS[a.spot ?? i % HUB_SPOTS.length];
        a.home = { x: p.x + dx * 0.8, y: p.y + dy * 0.8 - 30 };
        a.update(STEP); a.x = chase(a.x, a.home.x, 3, STEP); a.y = chase(a.y, a.home.y, 3, STEP);
        // and give the people room: a shadow never stands on someone or between him and them
        for (const P of room.people) {
          const d = Math.hypot(a.x - P.x, a.y - P.y), min = 64 + (a.r || 20) * 0.9;
          if (d < min && d > 0.01) { a.x = P.x + (a.x - P.x) / d * min; a.y = P.y + (a.y - P.y) / d * min; }
        }
        Home.collide(a);
      });
      for (const P of room.people) P.update(STEP, p);
    }
    this.near = free && this.arrive <= 0 ? Home.near(p) : null;
    this.alpha = clamp(this.acc / STEP, 0, 1);
    // stepping down into the ring draws his weapon (world/yard.js)
    if (free && this.arrive <= 0 && Yard.d(p) < YARD.in) { Yard.enter(); return; }
    // the camera follows him, and leans in a little toward whoever he is talking to
    const fx = who ? (p.x + who.x) / 2 : p.x, fy = who ? (p.y + who.y) / 2 : p.y;
    Cam.update(rdt, scrX(fx, fy), scrY(fx, fy, who ? 60 : 45), this.zoom(), room);
  },

  draw() {
    if (!this.on) this.enter(G.hubTab);
    const ents = [G.player, ...G.allies];
    interpOn(ents, this.alpha);
    drawWorld(this.alpha);
    interpOff(ents);
    uiStart();
    edgeFade('#03030c', 0.62, 1.2, 0.8);
    if (G.fade > 0) box(0, 0, VW, VH, `rgba(0,0,0,${G.fade})`);
    if (GatePicker.on) { GatePicker.draw(); return; }
    if (LowGate.on) { LowGate.draw(); return; }
    if (Slate.on) { Slate.draw(); return; }
    if (Chest.on) { Chest.draw(); return; }
    if (this.win) { this.drawWindow(); return; }
    if (Pause.on || Options.on) return;   // (their windows go over the room alone, nothing peeking round them)
    this.drawHud();
    if (Talk.on) Talk.draw();
    if (this.haul && this.haul.length && this.arrive <= 0) this.drawHaul();
  },

  // Walking about: his rank in a corner, what the keys do, and what is near him
  drawHud() {
    const s = G.save, p = G.player, q = this.near;
    txt(`${rankOf(s)}-RANK HUNTER   LEVEL ${s.level}`, 28, 36, 12, '#c4d8f8', 'left', 600, 3, 'line');
    if (wornTitle()) txt(wornTitle(), 28, 56, 11, '#ffd88a', 'left', 700, 3, 'line');   // (the title he wears: world/roll.js)
    const todo = s.points > 0 || anyForge(s) || (throneOpen(s) && talentsLeft(s) > 0);
    txt(`[${Bind.label('status')}] SYSTEM`, 28, VH - 26, 11, todo ? '#ffd75a' : '#8fa4cc', 'left', 700, 2, 'line');
    if (todo) diamond(14, VH - 31, 3, Math.floor(G.time * 2) % 2 ? '#fff0b0' : '#ffd75a');
    txt(`[ESC] MENU`, 28 + txtWidth(`[${Bind.label('status')}] SYSTEM`, 11, 2) + 28, VH - 26, 11, '#8fa4cc', 'left', 700, 2, 'line');
    if (!q || Talk.on) return;
    // over the place, or the person
    const x = q.kind === 'talk' ? q.P.x : q.x, y = q.kind === 'talk' ? q.P.y : q.y, z = q.kind === 'talk' ? 104 : q.id === 'gate' ? 150 : q.id === 'seat' ? 140 : 90;
    const sx = VW / 2 + (scrX(x, y) - Cam.x) * Cam.zoom, sy = VH / 2 + (scrY(x, y, z) - Cam.y) * Cam.zoom;
    const line = q.kind === 'talk' ? `[${Bind.label('command')}]  TALK TO ${q.name}` : `[${Bind.label('command')}]  ${q.name}`;
    txt(line, sx, sy, 14, '#ffffff', 'center', 700, 2, 'line');
    if (q.kind === 'place') txt(q.act === 'low' && !partiesFor(s) ? PLACE_SAYS.shadows : PLACE_SAYS[q.act], sx, sy + 18, 11, '#a4bce4', 'center', 600, 1, 'line');
    void p;
  },

  // The System window, over the room
  drawWindow() {
    const s = G.save;
    if (HunterCard.on) { HunterCard.draw(); return; }
    box(0, 0, VW, VH, 'rgba(2,3,12,0.5)');
    sideFade(VW, 400);
    stamp(ditherArt('hubtop', UI_W, 74, '#03030c', (x, y) => 0.85 * (1 - y / 74), 10), 0, 0);
    stamp(ditherArt('hubfoot', UI_W, 100, '#03030c', (x, y) => 0.9 * Math.min(1, y / 50), 10), 0, VH - 200);
    if (G.hubTab === 'throne') box(0, 0, VW, VH, 'rgba(2,3,12,0.45)');
    if (!Shown.tab(s, G.hubTab)) G.hubTab = Shown.firstTab(s);
    // only the tabs that do something for him yet (data/shown.js), right-aligned as before
    const tabs = HUB_TABS.filter(([id]) => Shown.tab(s, id));
    tabs.forEach(([id, label], i) => {
      const x = 490 + (HUB_TABS.length - tabs.length + i) * 106;
      if (btn(x, 22, 104, 38, label, { size: 12, gap: 1, active: G.hubTab === id })) { G.hubTab = id; this.tryOn = null; }
      if ((id === 'status' && s.points > 0) || (id === 'forge' && anyForge(s)) || (id === 'throne' && throneOpen(s) && talentsLeft(s) > 0)) diamond(x + 95, 28, 3, '#ffd75a');
    });
    if (btn(26, 22, 120, 38, `CLOSE  [${Bind.label('status')}]`, { size: 11 })) { this.win = false; return; }
    if (G.hubTab === 'throne') {
      txt(`${rankOf(s)}-RANK HUNTER   LEVEL ${s.level}`, 160, 46, 13, '#c4d8f8', 'left', 600, 3, 'line');
      drawThronePanel();
      return;
    }
    txt('GRAVECALLER', 44, 112, 44, '#ffffff', 'left', 800, 4);
    txt(`${rankOf(s)}-RANK HUNTER   LEVEL ${s.level}`, 46, 138, 13, '#c4d8f8', 'left', 600, 3, 'line');
    if (wornTitle()) txt(wornTitle(), 46, 160, 12, '#ffd88a', 'left', 700, 3, 'line');
    if (btn(44, wornTitle() ? 176 : 156, 200, 34, 'HUNTER CARD', { size: 11 })) HunterCard.open();   // (ui/card.js)
    const px = 490, py = 70, pw = 740, ph = 590;
    ({ status: drawStatusPanel, skills: drawSkillsPanel, forge: drawForgePanel, shadows: drawShadowsPanel, feats: drawFeatsPanel, controls: drawHelpPanel }[G.hubTab] || drawStatusPanel)(px, py, pw, ph);
  },
};

// ---------------------------------------------------------------- skills

// Everything else worth an exact number, listed under the skills.
const TECHS = {
  finishers: {
    name: 'Heavy attacks', label: 'HEAVY', icon: 'smash', get line() { return `${Bind.label('heavy')}. Each light attack (${Bind.label('light')}) fills a pip, and a heavy attack uses them all. More pips make it stronger.`; },
    say: p => LONGSWORD.smashes.slice(0, chainMax() + 1).map((a, i) => [`${i} ${i === 1 ? 'PIP' : 'PIPS'}`, `${a.name[0] + a.name.slice(1).toLowerCase()}: ${p.atkP} attack × ${a.mult} = ${Math.round(p.atkP * a.mult)}, ${a.stagger} Stagger${a.counter ? ', can counter' : ''}`]),
  },
  riposte: {
    name: 'Riposte', icon: 'riposte', owned: hasStep, how: 'Defeat Ashfang once',
    line: 'After a perfect dodge, your next light attack or heavy attack takes you through the dark to the attacker\'s back.',
    say: p => [['READY FOR', `${RIPOSTE.window} s after the dodge`], ['DAMAGE', `${p.atkP} attack × ${RIPOSTE.mult} × ${BACK.dmg} from behind = ${Math.round(p.atkP * RIPOSTE.mult * BACK.dmg)}, then the bonus for a perfect dodge`], ['STAGGER', `${RIPOSTE.stagger}`], ['YOUR CHAIN', 'is kept'], ['UNTOUCHABLE', '0.4 s'], ...(tal('twin') ? [['TWICE', 'one perfect dodge readies two (Twin Riposte)']] : []), ...(tal('rMirror') ? [['SECOND HIT', `${Math.round(TN.mirror.k[gradeOf('vael')] * 100)}% of its damage (Mirror)`]] : [])],
  },
  counter: {
    name: 'Counters', label: 'COUNTER', icon: 'counter', line: 'A blue flash on the body means that attack can be countered from the front.',
    say: () => [['WORKS WITH', `${smashFor(1).name.toLowerCase().replace(/\b\w/g, c => c.toUpperCase())} (one light attack, then a heavy attack) and Vital Thrust. Both show a blue diamond`], ['TIMING', 'Start it while the blue shows. It still counts if it lands just after'], ['DAMAGE', `× ${DODGE_BONUS}`], ['KNOCKS DOWN', '2.5 s'], ['AUTHORITY', `+${AUTH.counter}`]],
  },
  position: {
    name: 'Position', label: 'FLANK', icon: 'position', line: 'Where you stand when you hit matters. Most enemies face whoever they are fighting.',
    say: p => [['FROM BEHIND', `× ${BACK.dmg} damage and +${BACK.crit * 100}% crit chance, within 60° of its back. Shown in pale blue${tal('keen') ? `. With Flank, hits from the side get the crit chance too` : ''}`], ['FACE TO FACE', `× ${HEAD.stagger} Stagger, within 60° of its front`], ['CRITS', `${Math.round(p.crit * 1000) / 10}% chance, × ${CRIT} damage`], ['PERFECT DODGE', `for 1.8 s every hit crits and deals × ${DODGE_BONUS}. Also +10 mana and +${AUTH.dodge} Authority`], ['A DOWNED BOSS', 'takes × 1.3 damage']],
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
  const step = Math.min(172, Math.floor((w - 52) / SLOT_KEYS.length / 2) * 2), pw = step - 8;
  SLOT_KEYS.forEach((k, i) => {
    const sx = x + 30 + i * step, id = s.loadout[i], S = SKILLS[id];
    rowPlate(sx, y + 72, pw, 48, S ? 'violet' : 'blue');
    txt(slotKey(i), sx + 12, y + 102, txtWidth(slotKey(i), 19) > 26 ? 12 : 19, '#ffffff', 'left', 800);
    if (S) { stamp(iconArt(id), sx + 34, y + 78); txt(S.label, sx + 78, y + 101, 12, '#e4d8ff', 'left', 700, 0); } else txt('EMPTY', sx + 40, y + 101, 12, '#5c6890', 'left', 700, 1);
    tipFor(sx, y + 72, pw, 48, () => (S ? skillTip(id) : [['Empty', 'title'], ['Pick a skill below, then choose this key.']]));
  });

  // what there is to look at
  // what there is to look at: the skills he knows, then his moves, three to a row. More than fit scroll with the wheel
  // (there are more than twenty), with a bar beside them
  const ids = Object.keys(SKILLS).filter(id => ownsSkill(s, id)), techs = Object.keys(TECHS).filter(id => !TECHS[id].owned || TECHS[id].owned(s));
  if (!ids.includes(Hub.skill) && !techs.includes(Hub.skill)) Hub.skill = ids[0] || techs[0];
  const rowH = 68, top = y + 134, fit = Math.floor((y + h - 14 - top) / rowH), sRows = Math.ceil(ids.length / 3), lines = sRows + Math.ceil(techs.length / 3) + 1;
  const most = Math.max(0, lines - fit);
  if (Input.mouse.wheel && Input.mouse.x > x + 20 && Input.mouse.x < x + 300 && Input.mouse.y > top) { Hub.skTop = (Hub.skTop || 0) + Math.sign(Input.mouse.wheel); Input.mouse.wheel = 0; }
  Hub.skTop = clamp(Hub.skTop || 0, 0, most);
  const tile = (id, def, row, col, owned) => {
    const r = row - Hub.skTop;
    if (r < 0 || r >= fit) return;
    const xx = x + 30 + col * 89, yy = top + r * rowH, on = Hub.skill === id, dim = on ? '#c4d0ec' : '#7886a8', key = slotOf(s, id);
    if (btn(xx, yy, 84, 63, '', { active: on })) Hub.skill = id;
    stamp(iconArt(def.icon || id, !owned), xx + 24, yy + 5);
    txt((def.label || def.name).toUpperCase(), xx + 42, yy + 56, 10, owned ? '#ffffff' : dim, 'center', 700, 0);
    if (key >= 0) txt(slotKey(key), xx + 77, yy + 17, 12, '#ffe08a', 'right', 800);
    else if (!owned && def.lvl) txt(String(def.lvl), xx + 77, yy + 16, 10, dim, 'right', 700);
  };
  ids.forEach((id, i) => tile(id, SKILLS[id], Math.floor(i / 3), i % 3, true));
  // (his moves below, after a gap row with a line across it)
  { const r = sRows - Hub.skTop; if (r >= 0 && r < fit) { box(x + 34, top + r * rowH + 30, 258, 2, '#2c3e78'); txt('MOVES', x + 30 + 133, top + r * rowH + 24, 10, '#7886a8', 'center', 700, 2); } }
  techs.forEach((id, i) => tile(id, TECHS[id], sRows + 1 + Math.floor(i / 3), i % 3, true));
  if (most > 0) {
    const bh = y + h - 14 - top, kh = Math.max(24, bh * fit / lines), ky = top + (bh - kh) * (Hub.skTop / most);
    box(x + 300, top, 3, bh, '#1c2850'); box(x + 299, Math.round(ky), 5, Math.round(kh), '#6a8ad8');
  }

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
    const kg = SLOT_KEYS.length > 4 ? 56 : 66; SLOT_KEYS.forEach((k, i) => { if (btn(cx + 116 + i * kg, by, kg - 8, 34, slotKey(i), { size: slotKey(i).length > 2 ? 10 : 15, active: s.loadout[i] === id }) && s.loadout[i] !== id) { equipSkill(s, id, i); writeSave(); } });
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
  for (let i = 0; i < cmdOf(s); i++) diamond(x + 142 + i * 20, y + 83, 4, '#8a6cff', '#04050f', i < used ? 1 : 0, '#1c1448');
  txt(`${used} / ${cmdOf(s)}`, x + 144 + cmdOf(s) * 20, y + 88, 13, '#ffffff', 'left', 800, 1);
  if (lead) txt(`LEAD: ${SHADOW_DEFS[lead.type].name.toUpperCase()}`, x + w - 40, y + 88, 13, '#ffd88a', 'right', 700, 1);
  tipFor(x + 30, y + 70, w - 60, 26, () => [['Your squad', 'title'], [`One shadow leads, and costs ${LEAD_COST} Command whatever its type costs. The rest cost what they cost, so add small ones, or another boss shadow when you have enough.`], [bond ? `Now: ${SHADOW_DEFS[lead.type].name} leads, with ${bond.name}.` : 'If a boss shadow leads, its bond changes how you fight while it stands.'], [`With no boss shadow out, the fallen come back ${PACK_REFORM} times as fast while another stands.`], ['Each rank exam you pass gives 1 more Command.', 'num']]);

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
    const away = isAway(s, sh), n = bodiesOf(sh);
    txt(def.name.toUpperCase() + (n > 1 ? `  ×${n}` : ''), x + 66, mid + (step > 44 ? -2 : 6), 13, away ? '#8a86a4' : isChampion(sh.type) && !on ? '#ffe2a0' : '#ffffff', 'left', 700, 1);
    if (step > 44) txt(`${GRADES[sh.grade].toUpperCase()}${away ? '  AWAY' : sh === lead ? '  LEADS' : isChampion(sh.type) ? '  BOSS SHADOW' : ''}`, x + 66, mid + 16, 10, on ? '#f4ecff' : away ? '#8a86a4' : GRADE_COL[sh.grade], 'left', 700, 1);
    txt('LV ' + sh.level, x + 280, mid + (step > 44 ? -2 : 6), 12, on ? '#ffffff' : '#c8b4ff', 'right', 800);
  });

  const sh = Hub.shadow, def = SHADOW_DEFS[sh.type], q = shadowStats(sh.type, sh.grade, sh.level), base = mobDef(sh.type), cx = x + 308, cw = w - 338;
  rowPlate(cx, y + 108, cw, h - 138, 'violet');
  drawPortrait(sh.type, cx + 14, y + 120);
  txt(def.name.toUpperCase(), cx + 102, y + 142, 19, '#ffffff', 'left', 800, 2);
  txt(`${GRADES[sh.grade].toUpperCase()}${isChampion(sh.type) ? '   BOSS SHADOW' : ''}`, cx + 102, y + 162, 11, GRADE_COL[sh.grade], 'left', 700, 1);
  const top = sh.level >= s.level, need = shadowXpNeed(sh.level);
  txt('LEVEL ' + sh.level, cx + 102, y + 188, 13, '#e4d8ff', 'left', 800, 1);
  bar(cx + 196, y + 180, cw - 214, 6, sh.xp / need, top ? '#6a6490' : '#b49cff');
  tipFor(cx + 100, y + 172, cw - 110, 24, () => [['Shadow levels', 'title'], [`${Math.floor(sh.xp)} / ${need} XP`, 'num'], [`Deployed shadows earn everything you do, those away working ${AWAY_XP * 100}%, the rest ${STORED_XP * 100}%. What you earn can't take one past your own level.`], [def.boss ? `Killing ${def.name} again gives it ${SOUL_XP.boss * 100}% of a level, and can take it up to ${PAST_CAP} levels past yours.` : `Raising another ${def.name} gives it ${Math.round(soulShare(sh.type) * 100)}% of a level (twice that from a marked one), and can take it up to ${PAST_CAP} levels past yours.`, 'num'], ['Each level adds 8% of the starting health and damage.', 'num']]);

  const big = isChampion(sh.type), B = BONDS[sh.type];
  const mult = `tier × ${gradeMult(sh.type, sh.grade)}, level × ${shadowLvlMult(sh.level).toFixed(2)}`, T = TRAITS[sh.type], lv = n => sh.level >= n;
  // health and damage share one line, so the rest has room
  const half = Math.floor((cw - 32) / 2);
  txt('HEALTH', cx + 16, y + 226, 11, '#b49cff', 'left', 700, 0);
  txt(`${Math.round(q.hp)}`, cx + 122, y + 226, 12, '#ffffff', 'left', 600, 0);
  txt('DAMAGE', cx + 16 + half, y + 226, 11, '#b49cff', 'left', 700, 0);
  txt(`${Math.round(q.dmg * 10) / 10}`, cx + 16 + half + 76, y + 226, 12, '#ffffff', 'left', 600, 0);
  tipFor(cx + 10, y + 212, half, 22, () => [['Health', 'title'], [`${base.hp} × ${SHADOW_HP} as a shadow, ${mult} = ${Math.round(q.hp)}`, 'num'], ['Your own stats never change it.']]);
  tipFor(cx + 10 + half, y + 212, half, 22, () => [['Damage', 'title'], [`${base.dmg}, ${mult} = ${Math.round(q.dmg * 10) / 10}`, 'num'], [`Doubled when you tap ${Bind.label('command')} to order a strike. Your own stats never change it.`]]);
  const rows = [
    ...(big ? [['BOND', `${B.name}: ${B.say(B, sh.grade)}`, !sh.deployed || sh === lead, () => [[B.name, 'title'], ['Only the bond of whoever leads is on.'], ...GRADES.map((g, i) => [`${g}: ${B.by(B, i)}`, i === sh.grade ? 'num' : 'text'])]]] : []),
    // (what it gives him while it is in the squad: shadows/aspects.js)
    ...(typeof aspectRow === 'function' && aspectRow(sh, lead) ? [['TIER BONUS', aspectRow(sh, lead).text, sh.deployed && !G.exam, aspectRow(sh, lead).tip]] : []),
    ['SIGNATURE', `${SIGS[sh.type].name}: ${sigSay(sh.type, lv(15))}`, true],
    ...(T ? [['LEVEL 5', `${T.name}: ${T.say(T)}`, lv(5)]] : []),
    ...(T && WOLF[sh.type] ? [['LEVEL 10', `Second Bite: after a lunge, bites whatever is in reach for × ${GNASH.mult} damage`, lv(10)]] : []),
    ...(SIGS[sh.type].say && sigSay(sh.type, true) !== sigSay(sh.type) ? [['LEVEL 15', SIGS[sh.type].grow ? `${SIGS[sh.type].name} ${SIGS[sh.type].grow(SIGS[sh.type])}` : `${SIGS[sh.type].name} grows: ${sigSay(sh.type, true)}`, lv(15)]] : []),
    // (a Mourncaller's gift from it, only once found: jobs/powers.js)
    ...(KIN[sh.type] && s.kin && s.kin[sh.type] ? [['GRAVE KIN', KIN[sh.type].say, s.job === 'mourn', () => [['Grave Kin', 'title'], ['A Mourncaller gets this while this shadow is in the squad.']]]] : []),
    ...(def.boss ? [] : [['GRADES', `${[8, 14, 20].map((n, i) => `${GRADES[i + 1]} at ${n} (× ${SMALL_GRADE_MULT[i + 1]})`).join(', ')}`, true]]),
  ];
  // the rows must end above the cost line: if they would not, the lines and gaps close up
  const by = y + h - 76, room = by - 12 - (y + 254), lines = rows.reduce((k, r) => k + txtWrap(r[1], -9999, -9999, cw - 136, 12, 'rgba(0,0,0,0)', 'left', 0, 17), 0);
  let lh = 17, gap = rows.length > 5 ? 6 : 10;
  if (lines * lh + rows.length * gap > room) { lh = 15; gap = Math.max(2, Math.floor((room - lines * lh) / rows.length)); }
  let yy = y + 226 + 16 + gap;
  for (const [k, v, on, tip] of rows) {
    txt(k, cx + 16, yy, 11, k === 'BOND' && on ? '#ffd88a' : on ? '#b49cff' : '#6c6690', 'left', 700, 0);
    const n = txtWrap(v, cx + 122, yy, cw - 136, 12, on ? "#ffffff" : "#8480a4", "left", 0, lh);
    if (tip) tipFor(cx + 10, yy - 14, cw - 20, 22, tip);
    yy += n * lh + gap;
  }

  const away = s.away.find(q => q.types.includes(sh.type));
  if (away) { txt(`AWAY IN ${GATES[away.gate].name.toUpperCase()}. BACK AFTER YOUR NEXT GATE RUN`, cx + 16, by + 23, 12, '#8a86a4', 'left', 700, 0); return; }
  // a pack: how many bodies it stands as
  if ((def.field || 1) > 1) {
    const n = bodyN(sh), sx = cx + cw - 124, sy = y + 150;
    if (btn(sx, sy, 30, 28, '-', { size: 14, disabled: n <= 1 })) { setBodies(s, sh, n - 1); writeSave(); }
    txt(`${n}/${def.field}`, sx + 54, sy + 20, 13, '#ffffff', 'center', 800, 1);
    txt('BODIES', sx + 54, sy - 6, 9, '#b49cff', 'center', 700, 0);
    const more = n < def.field && (!sh.deployed || squadCost(s.shadows) + costOf(sh) <= cmdOf(s));
    if (btn(sx + 78, sy, 30, 28, '+', { size: 14, disabled: !more })) { setBodies(s, sh, n + 1); writeSave(); }
    tipFor(sx, sy, 108, 28, () => [['Bodies', 'title'], [`One ${def.name} entry can stand as up to ${def.field} bodies. They share its level, tier and XP.`], [`Each body costs ${def.cost} Command (if it leads, its first body costs ${LEAD_COST}).`, 'num']]);
  }
  if (sh.deployed) {
    const leads = sh === lead, can = canLead(s, sh);
    txt(leads ? `LEADS: COSTS ${costAs(sh, sh)}` : `COSTS ${costAs(sh, lead)}`, cx + 16, by + 23, 12, leads ? '#ffd88a' : '#c8b4ff', 'left', 700, 0);
    if (btn(cx + cw - 126, by, 110, 34, 'RECALL', { size: 13 })) { recallShadow(s, sh); writeSave(); }
    if (!leads && btn(cx + cw - 246, by, 112, 34, 'MAKE LEAD', { size: 12, disabled: !can })) { setLead(s, sh); writeSave(); }
    if (!leads && !can) tipFor(cx + cw - 246, by, 112, 34, () => [['Make lead', 'title'], [`With it leading, your squad would cost ${squadCost(s.shadows, sh)}. You have ${cmdOf(s)}.`]]);
  } else {
    const next = leadWith(s, sh);
    // it must stop short of the button: two lines if it can't
    const say = !next ? `COSTS ${costAs(sh, null)}. NOT ENOUGH COMMAND` : next === sh ? `COSTS ${costAs(sh, sh)}, AS LEAD` : `COSTS ${costAs(sh, null)} COMMAND`, sw = cw - 190;
    if (txtWidth(say, 12, 0) <= sw) txt(say, cx + 16, by + 23, 12, next === sh ? '#ffd88a' : '#c8b4ff', 'left', 700, 0);
    else txtWrap(say, cx + 16, by + 14, sw, 12, next === sh ? '#ffd88a' : '#c8b4ff', 'left', 0, 16);
    if (btn(cx + cw - 156, by, 140, 34, 'DEPLOY', { size: 13, disabled: !canDeploy(s, sh) })) { deployShadow(s, sh); writeSave(); }
  }
}

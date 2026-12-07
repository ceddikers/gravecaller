'use strict';
// The bestiary, opened from the title: every monster up close on a real stage, living or as a shadow,
// doing everything it can do. FIGHT starts a trial against it.
//
// A trial is played with a save made just for it (G.trial.save is the real one): the same hunter for
// everyone, so each fight is as hard as it is meant to be. Nothing done in it, not even the shadows
// raised there, is ever written down.

const BEASTS = [
  { id: 'thrall', line: "A drowned worshipper from the Drowned Chapel. Slow, but it keeps coming.", waves: [[['thrall', 1]], [['thrall', 3]], [['thrall', 2], ['acolyte', 1]]] },
  { id: 'acolyte', line: "A chapel acolyte with a chain. It keeps its distance and swings from range.", waves: [[['acolyte', 1]], [['acolyte', 2]], [['acolyte', 1], ['thrall', 2]]] },
  { id: 'toller', line: "The blind chapel keeper. It rings its bell to find you, then swings the snuffer.", waves: [[['toller', 1]], [['toller', 2]], [['toller', 1], ['thrall', 2]]] },
  { id: 'spiderling', line: "Small spiders from the Silk Hollow. They come in numbers and drop from above.", waves: [[['spiderling', 3]], [['spiderling', 5]], [['spiderling', 3], ['leaper', 1]]] },
  { id: 'leaper', line: "A big spider that jumps onto you from a distance.", waves: [[['leaper', 1]], [['leaper', 1], ['spiderling', 3]], [['leaper', 2]]] },
  { id: 'weaver', line: "Hangs back and throws nets. The webs stay on the floor for the others.", waves: [[['weaver', 1]], [['weaver', 2]], [['weaver', 1], ['spiderling', 4]]] },
  { id: 'warden', line: "A jailer from the Gallows Yard: shield, mace and heavy armour.", waves: [[['warden', 1]], [['warden', 2]]] },
  { id: 'hookman', line: "A yard hand from the Gallows Yard. His hook drags you to the biggest enemy near him.", waves: [[['hookman', 1]], [['hookman', 1], ['warden', 1]], [['hookman', 2], ['prentice', 1]]] },
  { id: 'prentice', line: "The headsman's apprentice. His big chop sticks in the floor; hit him then for extra damage.", waves: [[['prentice', 1]], [['prentice', 2]], [['prentice', 1], ['hookman', 1]]] },
  { id: 'oathblade', line: "Empty armour from Vael's order. Sword and shield, and it blocks a lot.", waves: [[['oathblade', 1]], [['oathblade', 2]], [['oathblade', 2], ['oathlance', 1]]] },
  { id: 'oathlance', line: "Empty armour from Vael's order with a long spear. It hits from further out.", waves: [[['oathlance', 1]], [['oathlance', 2]], [['oathlance', 2], ['oathblade', 1]]] },
  { id: 'watchman', line: "A guard of the Long Stair. Drilled attacks that stop dead after each blow.", waves: [[['watchman', 1]], [['watchman', 2]], [['watchman', 2], ['bearer', 1]]] },
  { id: 'bearer', line: "Works in pairs. What one throws, the other catches.", waves: [[['bearer', 1]], [['bearer', 2]], [['bearer', 2], ['watchman', 1]]] },
  { id: 'clutch', line: "Hands that come up through the floor and grab you.", waves: [[['clutch', 1]], [['clutch', 2]], [['clutch', 1], ['bearer', 2]]] },
  { id: 'imp', line: "A small fire imp from the Sunken Forge. Fast, and comes in groups.", waves: [[['imp', 2]], [['imp', 4]], [['imp', 2], ['golem', 1]]] },
  { id: 'golem', line: "A big forge golem that blows fire through its bellows.", waves: [[['golem', 1]], [['golem', 1], ['imp', 3]]] },
  { id: 'stormling', line: "A young drake from the Aerie that fights with lightning.", waves: [[['stormling', 1]], [['stormling', 3]], [['stormling', 4]]] },
  { id: 'eel', line: "A big eel from the Cistern. It attacks out of the water.", waves: [[['eel', 1]], [['eel', 2]], [['eel', 3]]] },
];
const ACT_NAMES = { idle: 'IDLE', walk: 'MOVE', flair: 'TAUNT', spawn: 'ARRIVE', block: 'BLOCK', stagger: 'HIT', stumble: 'BIG HIT', launch: 'LAUNCHED', crumple: 'DEATH', thrown: 'DEATH, THROWN' };
// The bosses, in the order he meets them (the exams between the gates)
const BOSS_ORDER = ['ashfang', 'rourke', 'bell', 'matron', 'vael', 'thole', 'eschar', 'chiyo', 'serpent', 'twins', 'demon'];
const examOfBoss = t => Object.keys(EXAMS).find(k => EXAMS[k].boss === t);
const bossWhere = t => { const g = gateOfBoss(t), e = examOfBoss(t); return g ? GATES[g].name : e ? EXAMS[e].place : ''; };

// Only what he has met and beaten is shown (the user, 2026-12-04): a monster once he has killed one (or raised it, or
// cleared its gate, for saves from before kills were kept), a boss once he has beaten it.
const beastKnown = id => metTypes(G.save).some(c => c.id === id);
const bossKnown = t => !!BOSSES[t] && bossRec(G.save, t).clears > 0;

const Bestiary = {
  sel: 0, bsel: 0, tab: 'beasts', act: 'idle', shadow: false, slow: false, dir: 1, zoom: 0, mon: null, t: 0, acc: 0, alpha: 0, fade: 1,

  enter() {
    G.state = 'bestiary'; this.fade = 1;
    Hub.leave();
    G.run = { xp: 0, time: 0, hits: 0, potions: 0, perfects: 0, staggers: 0 };
    const W = 1400, H = 1300;
    G.room = { i: 1, W, H, def: { waves: [] }, wave: 0, cleared: true, portal: null, arena: buildArena(W, H) };
    G.boss = null; G.cine = null; G.lab = null; G.watch = null; G.impact = null; G.lvlBanner = 0; G.hold = 0; G.sub = 'view';
    G.player = new Player();
    Stage.reset(); Sfx.intensity(false);
    this.show();
    Cam.snap(scrX(W / 2, H * 0.56), scrY(W / 2, H * 0.56, 50), BASE_ZOOM * 2);
  },

  leave() { G.room = null; G.enemies = []; G.allies = []; G.corpses = []; G.projectiles = []; G.hazards = []; G.souls = []; G.decoys = []; G.pools = []; G.lab = null; FX.clear(); Title.enter(); },

  // the list for the tab, each with whether he may see it
  list() { return this.tab === 'bosses' ? BOSS_ORDER.filter(t => BOSSES[t]).map(t => ({ id: t, known: bossKnown(t) })) : BEASTS.map(b => ({ id: b.id, known: beastKnown(b.id) })); },
  // What the stage holds: the monster picked (the first one he knows, if the one picked is hidden), or nothing
  show() {
    const L = this.list(), k = this.tab === 'bosses' ? 'bsel' : 'sel';
    if (!L[this[k]] || !L[this[k]].known) { const i = L.findIndex(q => q.known); this[k] = Math.max(0, i); }
    if (this.tab === 'beasts' && L[this.sel] && L[this.sel].known) this.play('spawn');
    else this.clearStage();
  },
  clearStage() {
    Object.assign(G, { enemies: [], allies: [], projectiles: [], hazards: [], souls: [], corpses: [], decoys: [], phantoms: [], pools: [], wheel: null, fKey: null });
    FX.clear(); this.mon = null; G.player.absent = true; G.lab = { god: true };
  },
  setTab(tab) { if (tab === this.tab) return; this.tab = tab; Sfx.play('ui'); this.top = 0; this.seenSel = -1; this.show(); },
  // the next one he knows, up or down the list
  step(d) {
    const L = this.list(), k = this.tab === 'bosses' ? 'bsel' : 'sel';
    for (let n = 1, j = this[k]; n <= L.length; n++) { j = (j + d + L.length) % L.length; if (L[j].known) { if (j !== this[k]) { Sfx.play('ui'); if (k === 'sel') this.pickBeast(j); else this.bsel = j; } return; } }
  },

  get id() { return BEASTS[this.sel].id; },

  // What this monster can be shown doing.
  acts() {
    const k = KITS[this.id], d = k.def;
    return ['idle', ...(d.rooted ? [] : ['walk']), 'flair', ...Object.keys(k.moves), ...(k.guard ? ['block'] : []), 'stagger', 'stumble', ...(d.armor || d.rooted ? [] : ['launch']), 'crumple', ...(d.heavy || d.rooted ? [] : ['thrown']), 'spawn'];
  },
  label(a) { return ACT_NAMES[a] || a.toUpperCase(); },

  // Puts a fresh one on the stage and plays one thing it does, over and over.
  play(act) {
    const k = KITS[this.id], W = G.room.W, H = G.room.H, x = W / 2, y = H * 0.56, mv = k.moves[act], ang = this.dir * Math.PI / 4;
    this.act = act; this.t = 0; this.did = false; this.rest = 0;
    Object.assign(G, { enemies: [], allies: [], projectiles: [], hazards: [], souls: [], corpses: [], decoys: [], phantoms: [], pools: [], wheel: null, fKey: null, tokens: 0, hitstop: 0, slowT: 0 });
    FX.clear();
    const m = (this.mon = makeMob(this.id, x, y, this.shadow ? 'ally' : 'foe'));
    m.ang = m.rig.ang = m.lastAng = m.lungeAng = ang; m.rig.reset(x, y, ang);
    if (k.init) k.init(m);
    m.wait = 99; m.flairCd = 99;
    if (act !== 'spawn') { m.state = 'chase'; m.t = 0; m.z = k.hover || 0; m.hidden = false; if (m.pool) { m.pool.k = 1; m.rig.c.rise = m.rig.sp.pose.rise; } m.landed = true; m.burst = m.up = true; }
    // the hunter stands in for a target; a shadow is given something that isn't drawn
    const far = mv ? clamp((mv.range[0] + Math.min(mv.range[1], 400)) / 2, 70, 300) : 3000;
    const at = { x: x + Math.cos(ang) * far, y: y + Math.sin(ang) * far };
    const p = G.player;
    Object.assign(p, { hp: p.maxHp, dead: false, iframes: 0, kx: 0, ky: 0 });
    this.hunter = !!mv && !this.shadow;
    p.place(clamp(at.x, 40, W - 40), clamp(at.y, 60, H - 40), ang + Math.PI);
    p.absent = !this.hunter;
    this.target = this.shadow && mv ? { x: at.x, y: at.y, z: 0, r: 18, dead: false, hidden: true, update() {}, draw() {}, drawGround() {}, takeHit: () => 'hit', rig: null } : p;
    if (this.shadow) { G.allies.push(m); if (mv) G.enemies.push(this.target); } else G.enemies.push(m);
    m.pickTarget = () => (act === 'walk' ? this.lead() : mv ? this.target : null);
    G.lab = { god: true };
  },

  // Walking, it follows a point that goes round in a circle.
  lead() { const m = this.mon, a = this.dir * Math.PI / 4 + this.t * (m.def.speed / 270); return { x: m.x + Math.cos(a) * 900, y: m.y + Math.sin(a) * 900, r: 0, dead: false }; },

  trigger() {
    const m = this.mon, a = this.act, kit = m.kit, ang = this.dir * Math.PI / 4 + Math.PI, src = { x: m.x - Math.cos(ang) * 60, y: m.y - Math.sin(ang) * 60, r: 10 };
    this.did = true;
    if (kit.moves[a]) { m.begin(a, this.target); return; }
    if (a === 'flair') { m.flair(); return; }
    if (a === 'block') { m.takeHit(1, src, { ang, tier: 1 }); return; }
    if (kit.guard) m.m.open = 9;
    m.maxHp = m.hp = 9999;
    const hit = { stagger: { tier: 1, kb: 110 }, stumble: { tier: 3, kb: 300 }, launch: { tier: 3, kb: 420, launch: true }, crumple: { tier: 1 }, thrown: { tier: 3 } }[a];
    if (hit) { m.takeHit(a === 'crumple' || a === 'thrown' ? 1e6 : 1, src, { ang, ...hit }); G.hitstop = 0.06; }
  },

  pickBeast(i) { this.sel = (i + BEASTS.length) % BEASTS.length; this.play('spawn'); },

  update(rdt) {
    this.fade = Math.max(0, this.fade - rdt * 2);
    if (Bind.menu('back')) { this.leave(); return; }
    if (Input.pressed.Tab) { Input.pressed.Tab = false; this.setTab(this.tab === 'bosses' ? 'beasts' : 'bosses'); }
    if (Bind.menu('up')) this.step(-1);
    if (Bind.menu('down')) this.step(1);
    // the bosses' tab, or nothing met yet: no monster on the stage
    if (this.tab === 'bosses' || !this.mon) {
      if (this.tab === 'bosses' && Bind.menu('ok')) { const L = this.list(); if (L[this.bsel] && L[this.bsel].known) { Sfx.play('ui'); startWatch(L[this.bsel].id); } }
      const W = G.room.W, H = G.room.H;
      Cam.update(rdt, scrX(W / 2, H * 0.56), scrY(W / 2, H * 0.56, 50), BASE_ZOOM * 1.6, null);
      return;
    }
    const acts = this.acts();
    if (Bind.menu('left')) this.turn(1);
    if (Bind.menu('right')) this.turn(-1);
    if (Bind.menu('ok')) { Sfx.play('ui'); startTrial(this.id); return; }
    if (!acts.includes(this.act)) this.play('idle');

    const sp = this.slow ? 0.25 : 1, m = this.mon;
    this.acc = Math.min(this.acc + rdt * sp, 0.06);
    while (this.acc >= STEP) {
      this.acc -= STEP;
      for (const e of [G.player, ...G.enemies, ...G.allies, ...G.projectiles, ...G.corpses]) { e.px = e.x; e.py = e.y; e.pz = e.z || 0; }
      if (G.hitstop > 0) { G.hitstop -= STEP; continue; }
      this.t += STEP; G.simTime += STEP;
      m.wait = 99;   // it only does what it is shown doing
      if (this.hunter) { G.player.readInput({ mx: 0, my: 0, aim: { x: m.x, y: m.y } }); G.player.update(STEP); G.player.iframes = Math.min(G.player.iframes, 0.1); }
      for (const l of [G.enemies, G.allies, G.projectiles, G.corpses]) for (const e of [...l]) if (l === G.corpses || !e.dead) e.update(STEP);
      for (const h of G.hazards) { h.life -= STEP; if (Math.random() < STEP * 12) FX.smoke(h.x, h.y, '#ff6a20', { spread: h.r * 0.7, size: 12, life: 0.7 }); }
      G.enemies = G.enemies.filter(e => !e.dead); G.allies = G.allies.filter(e => !e.dead); G.projectiles = G.projectiles.filter(e => !e.dead);
      G.corpses = G.corpses.filter(e => !e.gone); G.hazards = G.hazards.filter(h => h.life > 0);
      if (!this.did && this.t > 0.6 && !['idle', 'walk', 'spawn'].includes(this.act)) this.trigger();
      // once it has finished, wait a moment and go again
      const over = m.dead ? m.gone : m.state === 'chase' && m.flairT <= 0;
      this.rest = over && (this.did || this.act === 'spawn') ? this.rest + STEP : 0;
      if (this.rest > (this.act === 'spawn' ? 1 : 0.9)) { this.play(this.act === 'spawn' ? 'idle' : this.act); break; }
    }
    this.alpha = clamp(this.acc / STEP, 0, 1);
    // what the camera keeps in view: the monster, and whoever it is fighting
    const big = { golem: 1.55, eel: 1.7, leaper: 1.8, weaver: 1.9, bearer: 1.9, clutch: 1.8, stormling: 1.75, spiderling: 2.5, imp: 2.5 }[this.id] || 2.2, mv = KITS[this.id].moves[this.act];
    const tx = this.hunter ? lerp(m.x, G.player.x, 0.42) : this.target.hidden ? lerp(m.x, this.target.x, 0.42) : m.x, ty = this.hunter ? lerp(m.y, G.player.y, 0.42) : m.y;
    const wide = mv ? Math.min(big, 1.9) : big;
    Cam.update(rdt, scrX(tx, ty) - 60, scrY(tx, ty, m.def.s * 20 + (KITS[this.id].hover || 0) * 0.7) + 20, BASE_ZOOM * wide, null);
  },

  turn(d) { this.dir = (this.dir + d + 8) % 8; Sfx.play('ui'); this.play(this.act); },

  draw() {
    const ents = [G.player, ...G.enemies, ...G.allies, ...G.projectiles, ...G.corpses];
    interpOn(ents, this.alpha);
    drawWorld(this.alpha);
    interpOff(ents);

    // darker behind the lists
    uiStart();
    sideFade(0, 400); sideFade(VW, VW - 330);
    if (this.tab === 'bosses' || !this.mon) box(0, 0, VW, VH, 'rgba(3,4,14,0.45)');
    drawWorldText();
    txt('BESTIARY', 40, 62, 28, '#ffffff', 'left', 800, 8);
    box(42, 76, 230, 2, '#5fa8f8'); box(42, 78, 230, 2, '#1c3c88');
    // a tab each: the monsters of the gates, and their bosses
    const L = this.list(), boss = this.tab === 'bosses', k = boss ? 'bsel' : 'sel', seen = L.filter(q => q.known).length;
    if (btn(40, 90, 112, 30, 'MONSTERS', { size: 11, gap: 1, active: !boss })) this.setTab('beasts');
    if (btn(156, 90, 112, 30, 'BOSSES', { size: 11, gap: 1, active: boss })) this.setTab('bosses');
    txt(`${seen} OF ${L.length} SEEN`, 40, 140, 10, '#86a8e0', 'left', 700, 2);
    // the list: as many as fit, scrolled to keep the one picked in view (the wheel scrolls it too), with a bar beside it.
    // What he hasn't met and beaten is a dark row with no name.
    const y0 = 152, gap = 48, tall = 42, mid = tall / 2, rows = Math.min(L.length, Math.floor((582 - y0) / gap)), most = L.length - rows;
    if (this.top === undefined) this.top = 0;
    if (this.seenSel !== this[k]) { this.seenSel = this[k]; if (this[k] < this.top) this.top = this[k]; if (this[k] >= this.top + rows) this.top = this[k] - rows + 1; }
    if (Input.mouse.wheel && Input.mouse.x < 290) { this.top += Math.sign(Input.mouse.wheel); Input.mouse.wheel = 0; }
    this.top = clamp(this.top, 0, Math.max(0, most));
    for (let i = this.top; i < this.top + rows; i++) {
      const q = L[i], y = y0 + (i - this.top) * gap, on = q.known && i === this[k];
      if (!q.known) {
        rowPlate(40, y, 228, tall);
        txt('?  ?  ?', 54, y + mid - 3, 14, '#4a5680', 'left', 700, 2);
        txt(boss ? 'NOT YET BEATEN' : 'NOT YET MET', 54, y + mid + 15, 10, '#3e4a70', 'left', 600, 2);
        continue;
      }
      if (btn(40, y, 228, tall, '', { active: on }) && !on) { Sfx.play('ui'); if (boss) this.bsel = i; else this.pickBeast(i); }
      txt((boss ? BOSSES[q.id].name : KITS[q.id].name).toUpperCase(), 54, y + mid - 3, 14, '#ffffff', 'left', 700, 2);
      txt((boss ? bossWhere(q.id) : KITS[q.id].gate).toUpperCase(), 54, y + mid + 15, 10, on ? '#e4f2ff' : '#86a8e0', 'left', 600, 2);
    }
    if (most > 0) {
      const H = rows * gap - 6, th = Math.max(24, Math.round(H * rows / L.length)), ty = y0 + Math.round((H - th) * this.top / most);
      box(272, y0, 4, H, '#0a1030'); box(272, ty, 4, th, '#5fa8f8'); box(272, ty, 2, th, '#a8d4ff');
    }
    if (btn(40, 650, 236, 34, 'BACK', { size: 12 })) { this.leave(); return; }
    if (boss) { this.drawBoss(); if (this.fade > 0) box(0, 0, VW, VH, `rgba(0,0,0,${this.fade})`); return; }
    if (!this.mon) {
      txt('NOTHING HERE YET', VW / 2 + 10, VH / 2 - 10, 20, '#cfe2ff', 'center', 800, 6);
      txt('Each monster shows here once you have killed one in a gate.', VW / 2 + 10, VH / 2 + 20, 12, 'rgba(200,220,255,0.75)', 'center', 600, 0);
      if (this.fade > 0) box(0, 0, VW, VH, `rgba(0,0,0,${this.fade})`);
      return;
    }
    const b = BEASTS[this.sel], k2 = KITS[b.id];
    if (btn(40, 590, 236, 48, 'FIGHT', { size: 19, active: true })) { startTrial(b.id); return; }

    // its name, and how it looks
    txt(k2.name.toUpperCase(), VW / 2 + 10, 52, 30, this.shadow ? '#c8b4ff' : '#ffffff', 'center', 800, 8);
    txt(b.line, VW / 2 + 10, 78, 13, 'rgba(210,225,255,0.8)', 'center', 600, 0.5);
    const cx = VW / 2 + 10;
    if (btn(cx - 150, 640, 120, 36, 'LIVING', { size: 12, active: !this.shadow }) && this.shadow) { this.shadow = false; this.play(this.act); }
    if (btn(cx - 24, 640, 120, 36, 'SHADOW', { size: 12, active: this.shadow }) && !this.shadow) { this.shadow = true; this.play(this.act); Sfx.play('soul'); for (let i = 0; i < 14; i++) FX.flame(this.mon.x + rand(-40, 40), this.mon.y + rand(-24, 24), { h: rand(30, 60), w: rand(8, 14), life: rand(0.5, 1) }); }
    if (btn(cx + 102, 640, 100, 36, 'SLOW', { size: 12, active: this.slow })) this.slow = !this.slow;
    if (btn(cx - 206, 640, 48, 36, '<', { size: 16 })) this.turn(1);
    if (btn(cx + 210, 640, 48, 36, '>', { size: 16 })) this.turn(-1);

    const acts = this.acts(), bx = VW - 226, h = 32;
    acts.forEach((a, i) => { if (btn(bx, 96 + i * (h + 6), 190, h, this.label(a), { size: 11, active: a === this.act })) this.play(a); });
    txt(`${Bind.label('up')} / ${Bind.label('down')}  MONSTER      ${Bind.label('left')} / ${Bind.label('right')}  TURN      ENTER  FIGHT      TAB  BOSSES      ESC  BACK`, cx, 702, 10, 'rgba(180,205,255,0.7)', 'center', 600, 2);
    if (this.fade > 0) box(0, 0, VW, VH, `rgba(0,0,0,${this.fade})`);
  },

  // A boss he has beaten: who it is, his record against it, what it leaves, and a way to watch it or fight it again
  drawBoss() {
    const s = G.save, L = this.list(), q = L[this.bsel], cx = VW / 2 + 10;
    if (!q || !q.known) {
      txt('NOTHING HERE YET', cx, VH / 2 - 10, 20, '#cfe2ff', 'center', 800, 6);
      txt('Each boss shows here once you have beaten it.', cx, VH / 2 + 20, 12, 'rgba(200,220,255,0.75)', 'center', 600, 0);
      return;
    }
    const t = q.id, B = BOSSES[t], r = bossRec(s, t), col = B.tones[0];
    txt(B.name.toUpperCase(), cx, 52, 30, '#ffffff', 'center', 800, 8);
    txt(B.title, cx, 78, 13, B.tones[3] || '#cfe2ff', 'center', 700, 3);
    if (btn(40, 590, 236, 48, 'WATCH', { size: 19, active: true })) { startWatch(t); return; }

    const x = 300, y = 104, w = 700, h = 500, art = !!SHADOW_DEFS[t] && !!portraitSprite(t);
    panel(x, y, w, h);
    if (art) drawPortrait(t, x + 30, y + 30);
    const tx = x + (art ? 124 : 30);
    txt(bossWhere(t).toUpperCase(), tx, y + 50, 13, col, 'left', 700, 3);
    txt(examOfBoss(t) ? EXAMS[examOfBoss(t)].name : `${GATES[gateOfBoss(t)].rank}`, tx, y + 72, 11, '#a4bce4', 'left', 700, 2);
    // the record, then what it leaves
    const ag = Again.can(s, t) ? Again.best(s, t, false) : null, sh = s.shadows.find(o => o.type === t);
    const parts = Object.values(MATS).filter(M => M.part && M.part[0] === t), keep = Object.values(MATS).find(M => M.boss === t);
    const rows = [
      ['BEATEN', `${r.clears} ${r.clears === 1 ? 'time' : 'times'}`],
      ['BEST TIME', r.best === null || r.best === undefined ? '-' : fmtTime(r.best)],
      ...(ag ? [['FOUGHT AGAIN', `best ${ag.best === null ? '-' : fmtTime(ag.best)}, Dominance ${ag.dom}`]] : []),
      ['YOUR SHADOW', sh ? `${GRADES[sh.grade][0].toUpperCase() + GRADES[sh.grade].slice(1)}, level ${sh.level}` : SHADOW_DEFS[t] ? 'not raised yet' : 'it cannot be raised'],
      ...(parts.length ? [['PARTS TO BREAK', parts.map(M => M.says).join(', ')]] : []),
      ...(parts.length ? [['THEY LEAVE', parts.map(M => M.name).join(', ')]] : []),
      ...(keep ? [['KEEPSAKE', `${keep.name}, sometimes`]] : []),
    ];
    let yy = y + 134;
    rows.forEach(([a, b]) => {
      txt(a, x + 30, yy, 11, '#8fb4e8', 'left', 700, 2);
      yy += txtWrap(b, x + 200, yy, w - 230, 12, '#e4f2ff', 'left', 0, 16) * 16 + 12;
    });
    txt('WATCH takes you to its arena: call any move, as often as you like.', x + 30, y + h - 96, 11, 'rgba(200,220,255,0.7)', 'left', 600, 0);
    txt('It cannot hurt you, and it will not fall.', x + 30, y + h - 78, 11, 'rgba(200,220,255,0.7)', 'left', 600, 0);
    if (Again.can(s, t)) {
      txt('FIGHT AGAIN is the real fight. It pays nothing.', x + w - 250, y + h - 33, 11, 'rgba(200,220,255,0.7)', 'right', 600, 0);
      if (btn(x + w - 230, y + h - 56, 200, 36, 'FIGHT AGAIN', { size: 13 })) { Again.start(t, false, 1, 'bestiary'); return; }
    }
    txt(`${Bind.label('up')} / ${Bind.label('down')}  BOSS      ENTER  WATCH      TAB  MONSTERS      ESC  BACK`, cx, 702, 10, 'rgba(180,205,255,0.7)', 'center', 600, 2);
  },
};

// ---------------------------------------------------------------- trials

function startTrial(id) {
  const b = BEASTS.find(q => q.id === id), real = G.trial ? G.trial.save : G.save;
  G.lab = null;
  G.trial = { id, save: real, def: { W: 1400, H: 1300, waves: b.waves } };
  // able to raise and command a small army of what he fights, with everything he can learn so far
  G.save = { ...newSave(), level: 9, stats: { str: 7, agi: 5, vit: 8, int: 4 }, clears: 1, linkSkill: true, ariseUnlocked: true, command: 10, loadout: ['rend', 'shade', 'vital', 'cyclone'] };
  startRun();
}

function endTrial() {
  if (!G.trial) return;
  G.save = G.trial.save; G.trial = null;
  Bestiary.enter();
}

// ---------------------------------------------------------------- watching a boss
// A boss he has beaten, in its own arena, from the Bestiary's boss tab. It is the boss lab (game.js: drawLab) made for
// him: each of its moves on call from a list, its acts, slow time. It fights as it would, but he can't be hurt and it
// can't fall (its health fills every step), and nothing is earned or kept: no XP, flames, salt or records, and a run
// he left at the title is left alone.
function startWatch(type) {
  if (!bossKnown(type)) return;
  Bestiary.clearStage();
  G.trial = null; G.again = null; G.yard = null; G.redStart = false;
  G.lab = { god: true }; G.watch = { type, slow: false };
  const e = examOfBoss(type);
  if (e) startExam(e);
  else { G.gate = gateOfBoss(type); startRun(gateNow().rooms.length - 1); }
  G.player.potions = potionStart();
}
function endWatch() {
  G.watch = null; G.lab = null; G.exam = null; G.lockInput = false;
  Bestiary.tab = 'bosses'; Bestiary.enter();
}
// Names for the moves of bosses whose own tables have none (docs/plan/10-early-boss-moves.md)
const WATCH_NAMES = {
  demon: { step: 'Shadow Step', behind: 'Behind You', line: 'Passing Line', flick: 'Blood Flick', throw: 'Thrown Blade', bind: 'Bind', catch: 'Bare Hand',
    needle: 'Needle', cleaver: 'Cleaver', crescent: 'Crescent', saw: 'Sawtooth', chain: 'Chainblade', glass: 'Red Glass', fangs: 'Twin Fangs', flame: 'Flamberge', iai: 'Sheathed',
    four: 'Four Cuts', wheel: 'Wheel', pillar: 'Pillar Cut', split: 'Split', bind4: 'Four-Sword Bind', embrace: 'Embrace', rain: 'Shadow Rain',
    spine: 'Spine', headsman: 'Headsman', reaper: 'Reaper', plumage: 'Plumage', lance: 'Longreach', hooks: 'Hooks', thorn: 'Thorn', mirror: 'Mirror', maw: 'Maw', kris: 'Kris Ring', ribbon: 'Ribbon', wake: 'Wake', rush: 'Four Charges',
    stop: 'Time Stop', reflect: 'Reflection', eyes: 'Watching Eyes', moon: 'Moon Slash', every: 'Every Shadow',
    watcher: 'Watcher', coffin: 'Coffin', grasp: 'Grasp', crown: 'Crown of Swords', hollow: 'Hollow', palemoon: 'Pale Moon', unseen: 'Unseen', hundred: 'Hundred Cuts', mirage: 'Mirage', abyss: 'Abyss', slice: 'One Slice',
    hall: 'Red Moon Hall', debt: 'Blood Debt', sever: 'Severed Moon' },
  ashfang: { snap: 'Kennel Bite', snap3: 'Worry', pounce: 'Cinderfall', pounce3: 'Cinderfall ×3', charge: 'Bar-Breaker', charge2: 'Bar-Breaker ×2', charge5: 'The Long Run', lunge: 'Throat Lunge', call: 'Open the Cage', call2: 'Open Two Cages',
    stalk: 'Circling Hunger', stalk2: 'Circling Hunger ×2', rebound: 'Off the Bars', shake: 'Shaking Embers', kick: 'Scorn Kick', blaze: 'Hackle Blaze', chain: 'Choke Chain', bars: 'Run the Bars', pack: 'Pack Law', jaw: 'Jaw Lock' },
  bell: { toll1: 'First Hour', toll3: 'Three Hours', long: 'Long Swing', short: 'Close Swing', ls: 'Long, Then Close', lsl: 'Long, Close, Long', punch: 'Bare Knuckles', rush: 'Shoulder Through', peal: 'The Peal', hurl: 'Into the Rafters', fetch: 'Hauled Down',
    cast: 'The Long Cast', castS: 'Cast and Close', skim: 'Skipping Bell', answer: 'Drowned Answer', rushS: 'Through and Round', out3: 'Paying Out', in3: 'Drawing In', roll: 'Rolling Bell', mace: 'Clapper in Hand', sweep: 'Clapper Sweep', bash: 'Bell Bash',
    dong3: 'Three Dull Hours', midnight: 'Midnight', qhours: 'Quarter Hours', slack: 'Slack Water', choir: 'The Drowned Choir', line: 'Chain Line' },
  matron: { stabs: 'Needlework', spit: 'Guy Line', spit3: 'Three Guy Lines', pull: 'Reel In', bite: "Mother's Kiss", lunge: 'The Dart', drop: 'Out of Sight', pluck: 'Pluck', net: 'Cast Net', barbs: 'Barbs', brood: 'The Brood', cage: 'Needle Cage', venom: 'Venom Rain',
    cradle: 'Cradle', rope: 'Tightrope', loom: 'The Loom', dress: 'Empty Dress' },
  vael: { chain1: 'Oath of One', chain2: 'Oath of Two', chain3: 'Oath of Three', chain4: 'Oath of Four', chain5: 'Oath of Five', guard: 'The Flat of Vigil', draw3: 'Drawn Through ×3', draw5: 'Drawn Through ×5', sink: 'Under the Flagstones',
    fan: 'Witnesses', fan3: 'Witnesses ×3', wave: 'Dusk Wave', waveX: 'Crossed Waves', slip1: 'Step Aside', slip2: 'Step Aside, Twice Cut', slip3: 'Step Aside, Thrice', late1: 'The Held Breath', late2: 'Held Breath, Reap', late3: 'Held Breath, Fall',
    volley: 'Halo Volley', loose: 'Halo Loosed', shears: 'Shears', shears3: 'Shears ×3', measure: "Arm's Length", measure2: "Two Cuts, Arm's Length", gallows: 'Gallows', gallows2: 'Step Aside, Gallows', gallows3: 'Cut, Step, Gallows',
    word: 'Broken Word', word2: 'Cut, Broken Word', kneel: 'Kneel', borrow: 'Borrowed Blade', borrow2: 'Two Borrowed Blades', circle: 'Sworn Circle' },
};
// what a move is called: the boss's own name for it where it has one, or its id made readable
function watchName(type, id) {
  if (WATCH_NAMES[type] && WATCH_NAMES[type][id]) return WATCH_NAMES[type][id].toUpperCase();
  const T = { chiyo: typeof CH_ACTS !== 'undefined' && CH_ACTS, eschar: typeof ES_ACTS !== 'undefined' && ES_ACTS, rourke: typeof RK_ACTS !== 'undefined' && RK_ACTS, serpent: typeof SP_ACTS !== 'undefined' && SP_ACTS, twins: typeof TW_SCENES !== 'undefined' && TW_SCENES, thole: typeof TH_ACTS !== 'undefined' && TH_ACTS }[type];
  let n = T && T[id] && T[id].name;
  n = n ? n.replace(/^\d+\s+/, '').replace(/\s*\(.*\)$/, '') : id.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/(\D)(\d+)$/, '$1 $2');
  return n.toUpperCase();
}
// The panel down the right while watching
function drawWatch() {
  const b = G.boss, W = G.watch;
  if (!b) return;
  const B = BOSSES[b.type], moves = B.lab, x = VW - 346, y = 124, bw = 158, step = moves.length > 22 ? 24 : 27;
  const my = y + 34 + Math.ceil(moves.length / 2) * step, acts = (AGAIN_ACTS[b.type] || [1, 1]).length;
  slab(x - 12, y - 30, 344, my - y + 150);
  txt(`WATCHING ${B.name.toUpperCase()}`, x, y - 8, 11, B.tones[3] || '#cfeaff', 'left', 700, 2);
  txt('ITS MOVES, ON CALL', x, y + 14, 10, '#8fb4e8', 'left', 700, 2);
  const free = ['idle', 'recover'].includes(b.state);
  if (W.next && !b.queue.includes(W.next)) W.next = null;
  moves.forEach((m, i) => {
    let label = watchName(b.type, m);
    while (txtWidth(label, 10, 0) > bw - 12 && label.includes(' ')) { label = label.slice(0, label.lastIndexOf(' ')); label = label.replace(/ (THE|A|OF|AND|TO|AT|IN)$/, ''); }
    // (busy, it does it next; the buttons don't grey out and back while it fights, so nothing flickers)
    if (btn(x + (i % 2) * (bw + 6), y + 26 + Math.floor(i / 2) * step, bw, step - 3, label, { size: 10, gap: 0, active: W.next === m })) {
      Sfx.play('ui', 0.4);
      if (free) { b.queue = []; b.startMove(m); W.next = null; } else { b.queue = [m]; W.next = m; }
    }
  });
  txt('ACT', x, my + 18, 10, '#8fb4e8', 'left', 700, 2);
  for (let a = 1; a <= acts; a++) if (btn(x + 40 + (a - 1) * 64, my + 2, 58, 26, ROMAN[a], { size: 11, active: b.act === a })) { b.act = a; b.setIdx = 0; b.queue = []; B.labAct(b, a); }
  if (btn(x, my + 38, 134, 28, W.slow ? 'SLOW: ON' : 'SLOW: OFF', { size: 10, active: W.slow })) W.slow = !W.slow;
  txt('It cannot hurt you,', x, my + 90, 11, 'rgba(200,220,255,0.7)', 'left', 600, 0);
  txt('and it will not fall.', x, my + 106, 11, 'rgba(200,220,255,0.7)', 'left', 600, 0);
}

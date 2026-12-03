'use strict';
// The bestiary, opened from the title: every monster up close on a real stage, living or as a shadow,
// doing everything it can do. FIGHT starts a trial against it.
//
// A trial is played with a save made just for it (G.trial.save is the real one): the same hunter for
// everyone, so each fight is as hard as it is meant to be. Nothing done in it, not even the shadows
// raised there, is ever written down.

const BEASTS = [
  { id: 'thrall', line: 'It prayed until the water reached its mouth, and then it went on praying.', waves: [[['thrall', 1]], [['thrall', 3]], [['thrall', 2], ['acolyte', 1]]] },
  { id: 'acolyte', line: 'Someone has to ring the bell. There is nobody under the robe.', waves: [[['acolyte', 1]], [['acolyte', 2]], [['acolyte', 1], ['thrall', 2]]] },
  { id: 'toller', line: 'The wax ran over its eyes long ago. It rings, and listens for what you are standing in front of.', waves: [[['toller', 1]], [['toller', 2]], [['toller', 1], ['thrall', 2]]] },
  { id: 'spiderling', line: 'If you can see one, look up.', waves: [[['spiderling', 3]], [['spiderling', 5]], [['spiderling', 3], ['leaper', 1]]] },
  { id: 'leaper', line: 'It builds no web. It waits above you until you stop checking.', waves: [[['leaper', 1]], [['leaper', 1], ['spiderling', 3]], [['leaper', 2]]] },
  { id: 'weaver', line: 'It never finishes one. It only needs somewhere to put you.', waves: [[['weaver', 1]], [['weaver', 2]], [['weaver', 1], ['spiderling', 4]]] },
  { id: 'warden', line: 'Every cell in the yard is empty. He still has the keys.', waves: [[['warden', 1]], [['warden', 2]]] },
  { id: 'oathblade', line: 'He swore to stand here until he was relieved. The one who could relieve him is the one he is guarding.', waves: [[['oathblade', 1]], [['oathblade', 2]], [['oathblade', 2], ['oathlance', 1]]] },
  { id: 'oathlance', line: 'Too proud to kneel. It is the only reason there is still anything inside.', waves: [[['oathlance', 1]], [['oathlance', 2]], [['oathlance', 2], ['oathblade', 1]]] },
  { id: 'watchman', line: 'His orders were to keep the lamp lit until everyone was home. Not everyone is home.', waves: [[['watchman', 1]], [['watchman', 2]], [['watchman', 2], ['bearer', 1]]] },
  { id: 'bearer', line: 'It takes two to carry someone. They never found anywhere to put them down.', waves: [[['bearer', 1]], [['bearer', 2]], [['bearer', 2], ['watchman', 1]]] },
  { id: 'clutch', line: 'It only wants somebody to hold on to.', waves: [[['clutch', 1]], [['clutch', 2]], [['clutch', 1], ['bearer', 2]]] },
  { id: 'imp', line: 'It hatched in the slag heap and thinks everything is funny.', waves: [[['imp', 2]], [['imp', 4]], [['imp', 2], ['golem', 1]]] },
  { id: 'golem', line: 'The forge drowned. Its lungs kept working.', waves: [[['golem', 1]], [['golem', 1], ['imp', 3]]] },
  { id: 'stormling', line: 'Raised on thunder. It has never been afraid of a loud noise.', waves: [[['stormling', 1]], [['stormling', 3]], [['stormling', 4]]] },
  { id: 'eel', line: 'Older than the city above it. Any water will do, if it is dark.', waves: [[['eel', 1]], [['eel', 2]], [['eel', 3]]] },
];
const ACT_NAMES = { idle: 'IDLE', walk: 'MOVE', flair: 'TAUNT', spawn: 'ARRIVE', block: 'BLOCK', stagger: 'HIT', stumble: 'BIG HIT', launch: 'LAUNCHED', crumple: 'DEATH', thrown: 'DEATH, THROWN' };

const Bestiary = {
  sel: 0, act: 'idle', shadow: false, slow: false, dir: 1, zoom: 0, mon: null, t: 0, acc: 0, alpha: 0, fade: 1,

  enter() {
    G.state = 'bestiary'; this.fade = 1;
    Hub.leave();
    G.run = { xp: 0, time: 0, hits: 0, potions: 0, perfects: 0, staggers: 0 };
    const W = 1400, H = 1300;
    G.room = { i: 1, W, H, def: { waves: [] }, wave: 0, cleared: true, portal: null, arena: buildArena(W, H) };
    G.boss = null; G.cine = null; G.lab = null; G.impact = null; G.lvlBanner = 0; G.hold = 0; G.sub = 'view';
    G.player = new Player();
    Stage.reset(); Sfx.intensity(false);
    this.play('spawn');
    Cam.snap(scrX(W / 2, H * 0.56), scrY(W / 2, H * 0.56, 50), BASE_ZOOM * 2);
  },

  leave() { G.room = null; G.enemies = []; G.allies = []; G.corpses = []; G.projectiles = []; G.hazards = []; G.souls = []; G.decoys = []; G.pools = []; G.lab = null; FX.clear(); Title.enter(); },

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
    const pr = Input.pressed, acts = this.acts();
    if (Bind.menu('back')) { this.leave(); return; }
    if (Bind.menu('up')) { Sfx.play('ui'); this.pickBeast(this.sel - 1); }
    if (Bind.menu('down')) { Sfx.play('ui'); this.pickBeast(this.sel + 1); }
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
    const b = BEASTS[this.sel], k = KITS[b.id], m = this.mon;
    const ents = [G.player, ...G.enemies, ...G.allies, ...G.projectiles, ...G.corpses];
    interpOn(ents, this.alpha);
    drawWorld(this.alpha);
    interpOff(ents);

    // darker behind the lists
    uiStart();
    sideFade(0, 400); sideFade(VW, VW - 330);
    drawWorldText();
    txt('BESTIARY', 40, 62, 28, '#ffffff', 'left', 800, 8);
    box(42, 76, 230, 2, '#5fa8f8'); box(42, 78, 230, 2, '#1c3c88');
    const gap = Math.min(52, Math.floor(488 / BEASTS.length / 2) * 2), tall = gap - 6, mid = tall / 2;
    BEASTS.forEach((q, i) => {
      const y = 96 + i * gap;
      if (btn(40, y, 236, tall, '', { active: i === this.sel }) && i !== this.sel) this.pickBeast(i);
      txt(KITS[q.id].name.toUpperCase(), 54, y + mid - 2, 14, '#ffffff', 'left', 700, 2);
      txt(KITS[q.id].gate.toUpperCase(), 54, y + mid + 13, 10, i === this.sel ? '#e4f2ff' : '#86a8e0', 'left', 600, 2);
    });
    if (btn(40, 590, 236, 48, 'FIGHT', { size: 19, active: true })) { startTrial(b.id); return; }
    if (btn(40, 650, 236, 34, 'BACK', { size: 12 })) { this.leave(); return; }

    // its name, and how it looks
    txt(k.name.toUpperCase(), VW / 2 + 10, 52, 30, this.shadow ? '#c8b4ff' : '#ffffff', 'center', 800, 8);
    txt(b.line, VW / 2 + 10, 78, 13, 'rgba(210,225,255,0.8)', 'center', 600, 0.5);
    const cx = VW / 2 + 10;
    if (btn(cx - 150, 640, 120, 36, 'LIVING', { size: 12, active: !this.shadow }) && this.shadow) { this.shadow = false; this.play(this.act); }
    if (btn(cx - 24, 640, 120, 36, 'SHADOW', { size: 12, active: this.shadow }) && !this.shadow) { this.shadow = true; this.play(this.act); Sfx.play('soul'); for (let i = 0; i < 14; i++) FX.flame(this.mon.x + rand(-40, 40), this.mon.y + rand(-24, 24), { h: rand(30, 60), w: rand(8, 14), life: rand(0.5, 1) }); }
    if (btn(cx + 102, 640, 100, 36, 'SLOW', { size: 12, active: this.slow })) this.slow = !this.slow;
    if (btn(cx - 206, 640, 48, 36, '<', { size: 16 })) this.turn(1);
    if (btn(cx + 210, 640, 48, 36, '>', { size: 16 })) this.turn(-1);

    const acts = this.acts(), bx = VW - 226, h = 32;
    acts.forEach((a, i) => { if (btn(bx, 96 + i * (h + 6), 190, h, this.label(a), { size: 11, active: a === this.act })) this.play(a); });
    txt(`${Bind.label('up')} / ${Bind.label('down')}  MONSTER      ${Bind.label('left')} / ${Bind.label('right')}  TURN      ENTER  FIGHT      ESC  BACK`, cx, 702, 10, 'rgba(180,205,255,0.7)', 'center', 600, 2);
    if (this.fade > 0) box(0, 0, VW, VH, `rgba(0,0,0,${this.fade})`);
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

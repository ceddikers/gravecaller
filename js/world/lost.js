'use strict';
// Lost parties and old wounds (docs/plan/09-home-runs-red-gates.md, part A, build 8). Each gate holds a party of four
// hunters who never came out. A full run finds one he hasn't found yet, where the floor deals its 'hunter' find (floor
// one or two). Two found: that party's own memory joins what fallen hunters can offer. All four: a title. At home, the
// party's lantern hangs from Pell's registry, and burns brighter for each one found (world/home.js).
// An old wound is something the gate's boss left behind on a floor (its 'wound' find). Broken, it means one of the
// boss's parts starts the fight cracked.
// Every gate has a party now (v0.44.0), and every gate but the exams has a wound.

// hunters: name and the one line that is left of them. mem: the party's memory (data/memories.js). title: all four.
const LOST = {
  kennel: {
    party: 'THE KESTREL PARTY', mem: 'lantern', title: 'Lamplighter',
    hunters: [
      { name: 'HALE KESTREL', line: 'Keep the lanterns lit. Whatever is in the cages hates the light.' },
      { name: 'MAUD ORRIN', line: 'I heard the chain break before I saw him. Tell my brother I heard it.' },
      { name: 'TOBIN RAKE', line: 'Three of us got past the bars. I counted. I always count.' },
      { name: 'LITTLE WREN', line: 'They said the Kennel was an easy gate. They said it to all of us.' },
    ],
  },
  chapel: {
    party: 'THE BELLRINGERS', mem: 'hours', title: 'Bellringer',
    hunters: [
      { name: 'SISTER ABELLE', line: 'We came to ring for the drowned. Something was already ringing.' },
      { name: 'CORWIN VALE', line: 'The water rose a hand every hour. I marked each one on the wall.' },
      { name: 'OLD PIKE', line: "Don't stand under the bell. That's all I have. Don't stand under it." },
      { name: 'JESSAMY THORNE', line: 'Four went down the stairs. I am writing this so someone knows it was four.' },
    ],
  },
  // (v0.44.0: the other five. Their memories are in world/finds.js)
  silk: { party: 'THE MERROW PARTY', mem: 'spool', title: 'Threadcutter', hunters: [{ name: 'ODA MERROW' }, { name: 'FINCH' }, { name: 'BRAM ASHBY' }, { name: 'NELL CARROW' }] },
  hall: { party: 'THE GREYWARD PARTY', mem: 'vow', title: 'Greyward', hunters: [{ name: 'SER ALDO GREY' }, { name: 'MAREN TULL' }, { name: 'CASS DOWNING' }, { name: 'YORICK HAYE' }] },
  stair: { party: 'THE HOLLIS PARTY', mem: 'relief', title: 'Stairwalker', hunters: [{ name: 'HOLLIS BRENT' }, { name: 'AGNES MOOR' }, { name: 'DUNSTAN RYE' }, { name: 'PIP HOLLIS' }] },
  garden: { party: 'THE KAEDE PARTY', mem: 'petals', title: 'Gardenkeeper', hunters: [{ name: 'KAEDE' }, { name: 'HIRO TANABE' }, { name: 'MIO' }, { name: 'OLD SHUN' }] },
  grove: { party: 'THE REEDWATER PARTY', mem: 'undertow', title: 'Mirewalker', hunters: [{ name: 'TESS REEDWATER' }, { name: 'GULLY' }, { name: 'ORRIN FAY' }, { name: 'BIG HAL' }] },
  // (v0.62.0: Reprieve is in world/finds.js)
  gallows: { party: 'THE TOLLAND PARTY', mem: 'reprieve', title: 'Ropewalker', hunters: [{ name: 'EDRIC TOLLAND' }, { name: 'MAB TOLLAND' }, { name: 'SAUL KEMP' }, { name: 'ROOK' }] },
  // (v0.68.0: No Moon is in world/finds.js)
  moon: { party: 'THE VANCE PARTY', mem: 'nomoon', title: 'Nightwalker', hunters: [{ name: 'ROWAN VANCE' }, { name: 'ILSE MARR' }, { name: 'TEODOR KRAL' }, { name: 'NAN WHITLOCK' }] },
};
// what the boss left behind, and which of his parts it cracks (crack: how much of the part is gone)
const WOUNDS = {
  kennel: { part: 'fang', name: 'A FANG IN THE BARS', say: 'Snapped off in a cage door. Break it loose, and his fang starts the fight cracked' },
  chapel: { part: 'reel', name: 'A SNAPPED LINK', say: 'Off his chain, half through. Break it, and his reel starts the fight cracked' },
  silk: { part: 'spin', name: 'A TORN SPINNERET', say: 'Torn out of her long ago. Break it, and her spinnerets start the fight cracked' },
  hall: { part: 'visor', name: 'A SPLIT VISOR', say: 'A piece of his helm, sworn over. Break it, and his visor starts the fight cracked' },
  stair: { part: 'shoulder', name: 'A CRACKED PAULDRON', say: 'Off his shoulder. Break it, and his shoulder starts the fight cracked' },
  garden: { part: 'sleeve', name: 'A TORN SLEEVE', say: 'Caught on a branch. Break it loose, and her sleeve starts the fight cracked' },
  grove: { part: 'tail', name: 'A SHED BARB', say: 'Left in the mud. Break it, and its tail starts the fight cracked' },
  gallows: { part: 'haft', name: 'A SPLIT HAFT', say: 'A length of his axe handle, chopped off. Break it, and his haft starts the fight cracked' },
  moon: { part: 'horns', name: 'A CHIPPED HORN', say: 'Knocked off on a pillar. Break it, and his horns start the fight cracked' },
};
const WOUND = { crack: 0.5, hp: 5 };

const Lost = {
  found: (s, gate) => ((s.lost || {})[gate] || []),
  // the party's memory can be offered once two of them are found
  memOpen: (s, id) => { const g = Object.keys(LOST).find(k => LOST[k].mem === id); return !g || Lost.found(s, g).length >= 2; },
  // the next of the party he hasn't found, or -1
  next(s, gate) { const L = LOST[gate], f = this.found(s, gate); return L ? L.hunters.findIndex((_, i) => !f.includes(i)) : -1; },
  // He has found one: it is kept, and what it opens is said
  find(gate, i) {
    const s = G.save, L = LOST[gate], list = (s.lost = s.lost || {})[gate] = this.found(s, gate);
    if (list.includes(i)) return null;
    list.push(i);
    const n = list.length, out = { gate, i, n, mem: n === 2 ? L.mem : null, title: n === 4 ? L.title : null };
    if (out.title) { s.titles = s.titles || []; if (!s.titles.includes(L.title)) s.titles.push(L.title); }
    writeSave();
    return out;
  },
};

// ---------------------------------------------------------------- on a floor

// One of a lost party, against the wall of the find's room. Interact to know who they were.
class LostHunter {
  constructor(q, n, gate, i) { Object.assign(this, { x: q.cx, y: q.cy - 40, z: 0, r: 26, thing: true, pick: true, hold: 0, used: false, place: q, n, gate, i, t: 0, col: '#ffd27a', wordsZ: 110 }); }
  ready() { return !this.place.packs.some(k => (k.awake ? k.members.some(m => !m.dead) : k.left.length)); }
  get wait() { return 'ITS GUARDS STILL STAND'; }
  label() { return 'A LOST HUNTER'; }
  say() { return 'A hunter who died in this gate'; }
  take() {
    this.hold = 0; this.used = true;
    G.run.paid['find' + this.n] = true;
    const got = Lost.find(this.gate, this.i);
    Sfx.play('gift'); Sfx.play('soul');
    FX.ring(this.x, this.y, 10, 200, '#ffd27a', 0.6, 9);
    FX.bitBurst(this.x, this.y, 40, 20, { speed: 200, up: 300, life: 1, cols: ['#fff4d8', '#ffd27a', '#7a5a2a'] });
    if (got) RunUI.open({ kind: 'lost', ...got });
  }
  update(dt) {
    this.t += dt;
    for (const e of [G.player, ...G.allies, ...G.enemies]) {
      if (!e || e.dead || e.aloft || (e.z || 0) > 20) continue;
      const d = dist(e, this), min = this.r + e.r * 0.5;
      if (d < min && d > 0.01) { e.x = this.x + (e.x - this.x) / d * min; e.y = this.y + (e.y - this.y) / d * min; }
    }
    if (!this.used && Math.random() < dt * 4) FX.bit(this.x + rand(-30, 30), this.y + rand(-20, 20), { z: rand(4, 30), vz: rand(20, 50), grav: 0, life: rand(0.8, 1.4), cols: ['#fff4d8', '#ffd27a', '#7a5a2a'] });
  }
  // (a warm light, a lantern's, where the fallen hunter's is blue)
  shine(add) { add(this.x, this.y - 10, 60, this.used ? 180 : 300, [255, 196, 120], this.used ? 0.3 : 0.75, true); }
  draw(ctx) {
    const li = this.lit && this.lit.light, sx = scrX(this.x, this.y), sy = scrY(this.x, this.y);
    if (!this.used) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, sx, sy - 26, 80, '#ffb85a', 0.15 + Math.sin(this.t * 1.6) * 0.03); ctx.restore(); }
    sprDraw(ctx, fallenSprite(), sx, sy, li ? { shade: li.shade * 0.6, rimL: li.L, rimR: li.R } : {});
    // the party's lantern on the floor beside them, still alight
    const L = PixLayer.begin(ctx), X = Math.round(sx * ART_S) - 16, Y = Math.round(sy * ART_S) - 1, f = Math.floor(this.t * 6) % 3;
    L.row(X - 2, Y - 9, 5, packRGB(40, 34, 40)); L.row(X - 3, Y, 7, packRGB(40, 34, 40));
    for (let y = Y - 8; y < Y; y++) { L.dot(X - 3, y, packRGB(40, 34, 40)); L.dot(X + 3, y, packRGB(40, 34, 40)); L.row(X - 2, y, 5, packRGB(120, 70, 30)); }
    L.dot(X, Y - 5, packRGB(255, 226, 150)); L.dot(X, Y - 4 - (f === 1 ? 1 : 0), packRGB(255, 250, 220)); L.dot(X - 1 + (f === 2 ? 2 : 0), Y - 3, packRGB(255, 180, 80));
    L.end();
    if (this.hold > 0) { const L2 = PixLayer.begin(ctx); holdRing(L2, Math.round(sx * ART_S), Math.round(sy * ART_S) - 34, this.hold / REFORM.hold); L2.end(); }
  }
}

// An old wound: what the boss left behind, set in a cracked stone. Breaks open like a vault (Floor.struck).
class OldWound {
  constructor(q, n, gate) { Object.assign(this, { x: q.cx, y: q.cy - 30, z: 0, r: 40, thing: true, vault: true, used: false, place: q, n, gate, hp: WOUND.hp, jolt: 0, t: 0 }); }
  hit() {
    if (this.used) return;
    this.hp--; this.jolt = 1;
    Sfx.play('stoneOpen'); Cam.shake(5, 0.2);
    FX.bitBurst(this.x, this.y, 40, 10, { speed: 260, up: 260, life: 0.6, cols: ['#ffd8d0', '#ff6a5a', '#5a3a40', '#2a1820'] });
    if (this.hp <= 0) this.open();
  }
  open() {
    this.used = true; G.run.paid['find' + this.n] = true; G.run.wound = WOUNDS[this.gate].part;
    Sfx.play('stoneBreak'); Sfx.play('break'); Cam.shake(12, 0.4);
    FX.ring(this.x, this.y, 20, 220, '#ff6a5a', 0.6, 12);
    FX.bitBurst(this.x, this.y, 50, 36, { speed: 420, up: 440, life: 0.9, cols: ['#ffffff', '#ff8a7a', '#5a3a40', '#2a1820'] });
    G.toast = { text: `THE OLD WOUND IS OPEN: ${bossInfo().name.toUpperCase()} COMES IN CRACKED`, t: 4.5 };
    writeSave();
  }
  update(dt) {
    this.t += dt; this.jolt = Math.max(0, this.jolt - dt * 3);
    if (this.used) return;
    for (const e of [G.player, ...G.allies, ...G.enemies]) {
      if (!e || e.dead || e.aloft || (e.z || 0) > 20) continue;
      const d = dist(e, this), min = this.r + e.r * 0.6;
      if (d < min && d > 0.01) { e.x = this.x + (e.x - this.x) / d * min; e.y = this.y + (e.y - this.y) / d * min; }
    }
  }
  shine(add) { if (!this.used) add(this.x, this.y, 50, 220, [255, 110, 90], 0.45, true); }
  draw(ctx) {
    const li = this.lit && this.lit.light, stage = this.used ? 4 : this.hp >= 4 ? 0 : this.hp >= 2 ? 1 : 3;
    const st = gatestoneArt('#ff6a5a', stage, this.used ? 0 : Math.floor(this.t * 2) % 4 === 0 ? 1 : 0, false, 5);
    const x = scrX(this.x, this.y) + (this.jolt > 0.2 ? Math.round(Math.sin(this.t * 90)) * 2 : 0);
    if (!this.used) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, scrX(this.x, this.y), scrY(this.x, this.y, 50), 90, '#ff6a5a', 0.14 + Math.sin(this.t * 2) * 0.04); ctx.restore(); }
    sprDraw(ctx, st, x, scrY(this.x, this.y), li ? { shade: li.shade * 0.7, rimL: li.L, rimR: li.R } : {});
  }
}

// The floor's find: a lost hunter or an old wound where the floor deals one and the gate has it, as it comes
const populate0 = Run.populate;
Run.populate = function (r) {
  const run = G.run, P = r.places, fq = P.find(q => q.job === 'find'), n = r.n, s = G.save;
  const lost = fq && fq.find === 'hunter' && !run.red && !run.paid['find' + n] && LOST[G.gate] ? Lost.next(s, G.gate) : -1;
  const wound = fq && fq.find === 'wound' && !run.paid['find' + n] && WOUNDS[G.gate];
  if (lost < 0 && !wound) { populate0.call(this, r); return; }
  // (the rest of the floor as usual, then its find swapped)
  populate0.call(this, r);
  const old = r.things.find(t => (t instanceof Vault || t instanceof BorrowedDead) && t.place === fq);
  if (old) { r.things = r.things.filter(t => t !== old); r.picks = r.picks.filter(t => t !== old); }
  const mark = r.marks.find(m => m.place === fq.i && m.col === '#ffd27a');
  let t;
  if (lost >= 0) {
    t = new LostHunter(fq, n, G.gate, lost);
    Object.assign(mark || {}, { icon: 'mHelm', name: 'A LOST HUNTER', say: `One of ${LOST[G.gate].party.toLowerCase()}, who never came out` });
  } else {
    t = new OldWound(fq, n, G.gate);
    Object.assign(mark || {}, { icon: 'uVault', name: WOUNDS[G.gate].name, say: WOUNDS[G.gate].say, col: '#ff8a7a' });
  }
  r.things.push(t); if (t.pick) r.picks.push(t);
  if (mark) mark.done = () => t.used;
};
RUN_KEEP.push('wound');

// The boss comes in with the old wound on him
const enterRoom0 = enterRoom;
enterRoom = function (i) {
  enterRoom0(i);
  const b = G.boss, w = G.run && G.run.wound;
  if (!b || !w || !b.parts || !b.parts[w] || G.again || G.lab || G.trial || G.exam) return;
  const pt = b.parts[w];
  pt.hp = Math.min(pt.hp, pt.max * (1 - WOUND.crack));
};

// The lost hunter's window: who they were, and what it opens
const runUIDraw0 = RunUI.draw;
RunUI.draw = function () {
  const c = this.c;
  if (!c || c.kind !== 'lost') return runUIDraw0.call(this);
  c.t += 1 / 60;
  const L = LOST[c.gate], h = L.hunters[c.i], x = VW / 2 - 330, y = 170, w = 660, H = 120 + (c.mem ? 26 : 0) + (c.title ? 26 : 0);
  box(0, 0, VW, VH, 'rgba(2,3,12,0.72)');
  txt('A LOST HUNTER', VW / 2, 92, 26, '#ffffff', 'center', 800, 6);
  txt(`${L.party}: ${c.n} OF ${L.hunters.length} FOUND`, VW / 2, 124, 12, '#ffd27a', 'center', 700, 2);
  slab(x, y, w, H);
  txt(h.name, VW / 2, y + 62, 22, '#fff4d8', 'center', 800, 4);
  const more = [];
  if (c.mem) more.push(`THEIR MEMORY, ${MEMS[c.mem].name}, CAN NOW BE OFFERED BY FALLEN HUNTERS`);
  if (c.title) more.push(`THE WHOLE PARTY FOUND. TITLE EARNED: ${c.title.toUpperCase()}`);
  more.push('ONE MORE LANTERN AT PELL\'S DESK IS LIT');
  more.forEach((m, k) => txt(m, VW / 2, y + 130 + k * 26, 11, k === more.length - 1 ? 'rgba(200,220,255,0.65)' : '#ffd75a', 'center', 700, 1));
  if (btn(VW / 2 - 90, y + H + 24, 180, 36, 'GO ON', { size: 12 })) this.close();
};

// The parties' memories, in a fight (beside the gear hooks: player/gear.js)
{
  const dodge0 = Player.prototype.gearDodge, skill0 = Player.prototype.gearSkill;
  // Kept Light: a perfect dodge throws a shadow knife at whoever struck at him
  Player.prototype.gearDodge = function (src) {
    dodge0.call(this, src);
    if (!hasMem('lantern')) return;
    const e = src && G.enemies.includes(src) && !src.dead && dist(this, src) < MEM.lantern.reach ? src : memTarget(this, MEM.lantern.reach);
    if (e) G.projectiles.push(new MemShot(this, e, 'knife'));
  };
  // The Hours: every third skill costs nothing
  Player.prototype.gearSkill = function (cost) {
    const c = skill0.call(this, cost);
    if (!hasMem('hours')) return c;
    this.hours = (this.hours || 0) + 1;
    if (this.hours % MEM.hours.every) return c;
    Sfx.play('bellTap');
    FX.ring(this.x, this.y, 20, 120, '#ffe8b0', 0.4, 7);
    return 0;
  };
}

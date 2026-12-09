'use strict';
// The dungeon's later finds (docs/plan/11, build 3; designed in docs/plan/06):
//  - a champion's den: in about half of floors, one hall holds a lone champion. Beat it and the next fallen hunter
//    offers three memories instead of two.
//  - the old root: in about one run in three, an empty room on floor 1 or 2 holds one great boon for the run, chosen
//    from two.
//  - the Leak: a floor dealt a 'leak' find shows another gate through a tear. Clear what comes out of it for one of
//    that gate's boss keepsakes. Only gates whose boss he has beaten can leak.
//  - the Undertaker, wandering: in about one run in four he also turns up in a hall on floor 1 or 3 with two boons, and
//    one of them is free.
//  - the lost parties' memories for the five gates that didn't have one (the parties are in world/lost.js).
// None of them appear in a Red Gate. Each is decided from the run's seed, so closing the game doesn't reroll it.

const FIND = {
  den: { chance: 0.5, more: 1.4 },        // more: how much stronger than the gate's own marked one
  root: { chance: 1 / 3 },
  wander: { chance: 0.25 },
  leak: { waves: [3, 4], gap: 1.2 },
  deep: { half: 0.5, over: 3 },            // Deep Root: heals to half over 3 seconds
  rings: 4,                                // Growth Rings: seconds of free skills after a perfect dodge
  thorn: { k: 2, most: 3 },                // Thornwood: twice the hit back, at most 3 times his attack
};

// The old root's great boons. Same shape as the Undertaker's (name, icon, say), for the same cards.
const ROOTS = {
  deep: { name: 'DEEP ROOT', icon: 'mBough', say: () => `Once on each floor and once in the boss fight, a blow that would kill you leaves you at 1 health, and you heal to half over ${FIND.deep.over} seconds.` },
  rings: { name: 'GROWTH RINGS', icon: 'mBough', say: () => `After a perfect dodge, your skills cost no mana for ${FIND.rings} seconds.` },
  thorn: { name: 'THORNWOOD', icon: 'mBough', say: () => `Enemies that hit you take ${FIND.thorn.k} times the damage they dealt (at most ${FIND.thorn.most} times your attack).` },
  sap: { name: 'BITTER SAP', icon: 'mBough', say: () => 'Drinking a potion also refills your mana and heals your shadows to full.' },
};
const hasRoot = id => !!(G.run && G.run.root === id);
// A roll from the run's seed: the same every time this run is loaded
const runRoll = k => hash2((G.run && G.run.dseed) | 0, k, 77);

// ---------------------------------------------------------------- the lost parties' memories

Object.assign(MEM, { spool: { every: 5 }, undertow: { every: 2 }, reprieve: { n: 1 }, nomoon: { time: 3 } });
Object.assign(MEMS, {
  spool: { name: 'SPOOL', icon: 'mThread', on: 'light', party: 'silk', who: 'THE MERROW PARTY', line: '',
    say: () => `Every ${['', '', 'second', 'third', 'fourth', 'fifth'][MEM.spool.every]} light attack throws two shadow knives at the nearest enemies: ${pctOf(MEM.grip.mult)} of your attack each.` },
  vow: { name: 'KEPT VOW', icon: 'mOath', on: 'hurt', party: 'hall', who: 'THE GREYWARD PARTY', line: '',
    say: () => 'After you take a hit, your next skill costs no mana.' },
  relief: { name: 'RELIEF', icon: 'potion', on: 'potion', party: 'stair', who: 'THE HOLLIS PARTY', line: '',
    say: () => 'Drinking a potion also refills your mana.' },
  petals: { name: 'FALLING PETALS', icon: 'mPetal', on: 'perfect', party: 'garden', who: 'THE KAEDE PARTY', line: '',
    say: () => `A perfect dodge leaves black flame where you stood: enemies in it burn for ${pctOf(MEM.kindling.k)} of your attack every ${MEM.kindling.every} seconds.` },
  undertow: { name: 'UNDERTOW', icon: 'mScale', on: 'skill', party: 'grove', who: 'THE REEDWATER PARTY', line: '',
    say: () => `Every ${['', '', 'second', 'third'][MEM.undertow.every]} skill you use also throws a shadow knife at the nearest enemy.` },
  reprieve: { name: 'REPRIEVE', icon: 'mThread', on: 'hurt', party: 'gallows', who: 'THE TOLLAND PARTY', line: '',
    say: () => `On each floor, and in each boss fight, the first ${MEM.reprieve.n > 1 ? MEM.reprieve.n + ' grabs, snares or drags on you fail' : 'grab, snare or drag on you fails'}.` },
  nomoon: { name: 'NO MOON', icon: 'mMoon', on: 'kill', party: 'moon', who: 'THE VANCE PARTY', line: '',
    say: () => `After a kill, your next heavy attack within ${MEM.nomoon.time} s is a critical hit.` },
});

// Reprieve: whatever tries to take hold of him (anything the Hangman's Coat lets him slip) fails, the first time on
// each floor. A floor is one room to the game, and so is a boss fight.
function reprieve(p) {
  if (!hasMem('reprieve') || p !== G.player || p.dead || G.state !== 'run' || !G.room) return false;
  if ((G.room.reprieved || 0) >= MEM.reprieve.n) return false;
  G.room.reprieved = (G.room.reprieved || 0) + 1;
  p.iframes = Math.max(p.iframes || 0, 0.3);
  FX.ring(p.x, p.y, 40, 24, '#e9e2d4', 0.35, 6);
  FX.bitBurst(p.x, p.y, 40, 12, { speed: 230, up: 170, life: 0.6, cols: HANG.rope });
  FX.text(p.x, p.y, 'REPRIEVE', '#e9e2d4', 14, 100);
  Sfx.play('twCoat');
  return true;
}
{
  const P = Player.prototype, slip0 = P.coatSlip;
  P.coatSlip = function () { return (slip0 ? slip0.call(this) : false) || reprieve(this); };
  // a monster's grab that drags him in (a thrall's arms, a clutch's hand) can slip the same way
  const pull0 = Monster.prototype.pull;
  Monster.prototype.pull = function (t, gap) {
    if (t === G.player && t.coatSlip()) { this.hits.add(t); return; }
    pull0.call(this, t, gap);
  };
}

{
  const P = Player.prototype, light0 = P.memLight, potion0 = P.memPotion, hurt0 = P.memHurt, dodge0 = P.gearDodge, skill0 = P.gearSkill, stay0 = P.bondStay, hit0 = P.takeHit;
  // Spool: every fifth light attack, two knives
  P.memLight = function () {
    light0.call(this);
    if (!hasMem('spool')) return;
    if ((this.spool = (this.spool || 0) + 1) % MEM.spool.every) return;
    const near = G.enemies.filter(e => !e.dead && !e.hidden && e.team === 'foe' && dist(this, e) < MEM.grip.reach).sort((a, b) => dist(this, a) - dist(this, b)).slice(0, 2);
    for (const e of near) G.projectiles.push(new MemShot(this, e, 'knife'));
  };
  // Relief, and Bitter Sap: a potion
  P.memPotion = function () {
    potion0.call(this);
    if (hasMem('relief') || hasRoot('sap')) { this.mp = this.maxMp; FX.ring(this.x, this.y, 10, 120, '#7fb4ff', 0.4, 6); }
    if (hasRoot('sap')) for (const a of G.allies) if (!a.dead) a.hp = a.maxHp;
  };
  // Kept Vow: a hit taken makes the next skill free
  P.memHurt = function (dmg) {
    hurt0.call(this, dmg);
    if (hasMem('vow') && dmg > 0) this.vowFree = true;
  };
  // Falling Petals and Growth Rings: a perfect dodge
  P.gearDodge = function (src) {
    dodge0.call(this, src);
    if (hasMem('petals')) G.projectiles.push(new BlackFlame(this.x, this.y));
    if (hasRoot('rings')) { this.ringsT = G.simTime + FIND.rings; FX.ring(this.x, this.y, 10, 140, '#c8e070', 0.5, 7); }
  };
  // Kept Vow, Growth Rings and Undertow: a skill
  P.gearSkill = function (cost) {
    let c = skill0.call(this, cost);
    if (hasMem('undertow') && ++this.undertow % MEM.undertow.every === 0) { const e = memTarget(this, MEM.grip.reach); if (e) G.projectiles.push(new MemShot(this, e, 'knife')); }
    if (hasRoot('rings') && G.simTime < (this.ringsT || 0)) c = 0;
    if (hasMem('vow') && this.vowFree && c > 0) { this.vowFree = false; c = 0; FX.ring(this.x, this.y, 10, 120, '#e0c890', 0.4, 6); }
    return c;
  };
  P.undertow = 0;
  // Deep Root: once a room, a killing blow leaves him standing
  P.bondStay = function () {
    if (stay0.call(this)) return true;
    if (!hasRoot('deep') || G.state !== 'run' || !G.room || G.room.rootSaved) return false;
    G.room.rootSaved = true;
    this.hp = 1; this.rootHeal = FIND.deep.over; this.iframes = Math.max(this.iframes, 1);
    Sfx.play('bondStay'); Cam.shake(12, 0.4);
    FX.ring(this.x, this.y, 10, 200, '#c8e070', 0.6, 10);
    FX.text(this.x, this.y, 'DEEP ROOT', '#c8e070', 18, 120);
    return true;
  };
  // Thornwood: what hits him is hit back
  P.takeHit = function (dmg, src, opts) {
    const before = this.hp, r = hit0.apply(this, arguments), lost = before - this.hp;
    if (lost > 0 && hasRoot('thorn') && src && G.enemies.includes(src) && !src.dead) {
      const back = Math.min(lost * FIND.thorn.k, this.atkP * FIND.thorn.most);
      // (a boss only loses the health: it never dies to thorns, and nothing else of his fight is set off)
      if (src.isBoss) src.hp = Math.max(1, src.hp - back); else bleedHit(src, back);
      FX.text(src.x, src.y, Math.round(back), '#c8e070', 13, src.r * 1.8 + 40);
    }
    return r;
  };
}

// ---------------------------------------------------------------- things on a floor

// The old root: a black root come up through the floor, its sap glowing. Hold the command key by it to choose.
class OldRoot {
  constructor(q, n) { Object.assign(this, { x: q.cx, y: q.cy - 20, z: 0, r: 28, thing: true, pick: true, hold: 0, used: false, place: q, n, t: 0, col: '#c8e070', wordsZ: 120 }); }
  ready() { return true; }
  label() { return 'AN OLD ROOT'; }
  say() { return 'One great boon for this run, of two'; }
  take() {
    this.hold = 0;
    const run = G.run;
    if (!run.rootOffer) run.rootOffer = Object.keys(ROOTS).map(id => [runRoll(id.length * 13 + id.charCodeAt(0)), id]).sort((a, b) => a[0] - b[0]).slice(0, 2).map(q => q[1]);
    RunUI.open({ kind: 'root', from: this, ids: run.rootOffer });
  }
  done(id) {
    const run = G.run, p = G.player;
    this.used = true; run.root = id; run.paid.root = true;
    Sfx.play('gift'); Sfx.play('levelup');
    FX.ring(this.x, this.y, 10, 220, '#c8e070', 0.7, 10);
    FX.bitBurst(p.x, p.y, 40, 22, { speed: 240, up: 320, life: 0.9, cols: ['#ffffff', '#e8f4a0', '#7c9a2c'] });
    G.toast = { text: `${ROOTS[id].name} FOR THE REST OF THIS RUN`, t: 4 };
    writeSave();
  }
  update(dt) {
    this.t += dt;
    if (!this.used && Math.random() < dt * 5) FX.bit(this.x + rand(-30, 30), this.y + rand(-20, 20), { z: rand(4, 40), vz: rand(20, 50), grav: 0, life: rand(0.8, 1.4), cols: ['#f4ffc8', '#c8e070', '#4c6a1c'] });
  }
  shine(add) { add(this.x, this.y - 10, 50, this.used ? 140 : 260, [200, 230, 110], this.used ? 0.25 : 0.7, true); }
  draw(ctx) {
    const L = PixLayer.begin(ctx), X = Math.round(scrX(this.x, this.y) * ART_S), Y = Math.round(scrY(this.x, this.y) * ART_S);
    const bark = [packRGB(14, 10, 12), packRGB(34, 24, 22), packRGB(58, 42, 34), packRGB(88, 66, 50)], sap = [packRGB(76, 106, 28), packRGB(200, 224, 112), packRGB(244, 255, 200)];
    const glow = this.used ? 0 : 0.5 + Math.sin(this.t * 2) * 0.5;
    // roots running out over the floor
    for (const [dx, dy, len] of [[-1, 0, -16], [1, 0, 15], [-1, 1, -10], [1, 1, 11], [0, 1, 6]]) {
      for (let k = 0; k < Math.abs(len); k++) { const x = X + Math.sign(len) * k, y = Y + dy + Math.round(Math.sin(k * 0.6 + dx) * 0.8); L.dot(x, y, bark[k % 3 ? 1 : 0]); if (k < Math.abs(len) - 3) L.dot(x, y - 1, bark[2]); }
    }
    // the stump, gnarled and taller than he is wide, lit from the upper left
    for (let y = 0; y < 26; y++) {
      const w = Math.round(5 - y * 0.08 + Math.sin(y * 0.7) * 1.2), lean = Math.round(Math.sin(y * 0.25) * 1.5);
      for (let x = -w; x <= w; x++) L.dot(X + x + lean, Y - y, x === -w ? bark[0] : x < -w / 3 ? bark[3] : x < w / 3 ? bark[2] : x < w ? bark[1] : bark[0]);
      // a seam of sap down its middle
      if (y > 3 && y < 22 && (y % 5) !== 0) L.dot(X + lean + (y % 2), Y - y, glow > 0.2 ? sap[y % 3 === 0 && glow > 0.7 ? 2 : 1] : sap[0]);
    }
    // two broken arms of it
    for (let k = 0; k < 7; k++) { L.dot(X - 4 - k, Y - 20 - Math.round(k * 0.7), bark[k < 4 ? 2 : 1]); L.dot(X + 5 + k, Y - 17 - Math.round(k * 0.5), bark[1]); }
    L.end();
    if (!this.used) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow2r(ctx, this, glow); ctx.restore(); }
    if (this.hold > 0) { const L2 = PixLayer.begin(ctx); holdRing(L2, X, Y - 40, this.hold / REFORM.hold); L2.end(); }
  }
}
function glow2r(ctx, q, g) { glow(ctx, scrX(q.x, q.y), scrY(q.x, q.y, 34), 60, '#c8e070', 0.12 + g * 0.08); }

// A leak: another gate showing through a tear in this one. Open it, and that gate's enemies come out until it closes.
class LeakRift {
  constructor(q, n, gate) {
    const road = ROADS[gate];
    Object.assign(this, { x: q.cx, y: q.cy - 20, z: 0, r: 30, thing: true, pick: true, hold: 0, used: false, place: q, n, gate, t: 0, col: road.glow, wordsZ: 130, wave: -1, foes: [], gapT: 0, closed: false });
  }
  ready() { return !this.place.packs.some(k => (k.awake ? k.members.some(m => !m.dead) : k.left.length)); }
  get wait() { return 'ITS GUARDS STILL STAND'; }
  label() { return 'A LEAK'; }
  keep() { return Object.keys(MATS).find(id => MATS[id].boss === GATES[this.gate].boss); }
  say() { return `${GATES[this.gate].name}: clear what comes through for a ${MATS[this.keep()].name}`; }
  take() {
    this.hold = 0; this.used = true; this.wave = 0; this.gapT = 0.6;
    Sfx.play('doors'); Sfx.intensity(true); Cam.shake(10, 0.4);
    FX.ring(this.x, this.y, 20, 300, this.col, 0.7, 12);
    G.toast = { text: `${GATES[this.gate].name.toUpperCase()} IS COMING THROUGH`, t: 3 };
  }
  // the next wave: the other gate's own enemies, the last one with its strongest
  spawn() {
    // (no eels: they need deep water, which a leak doesn't bring)
    const road = ROADS[this.gate], n = FIND.leak.waves[this.wave], types = road.brood.filter(t => mobDef(t) && t !== 'eel'), big = (road.marked.find(m => m[0] !== 'eel') || road.marked[0])[0];
    this.foes = [];
    for (let i = 0; i < n; i++) {
      const type = this.wave === FIND.leak.waves.length - 1 && i === 0 ? big : types[i % types.length], a = i * TAU / n;
      const w = spawnWolf(type, this.x + Math.cos(a) * 60, this.y + 40 + Math.sin(a) * 40, 'foe');
      w.leak = true; this.foes.push(w);
    }
  }
  update(dt) {
    this.t += dt;
    if (this.wave < 0 || this.closed) return;
    if (this.foes.some(e => !e.dead)) return;
    if ((this.gapT -= dt) > 0) return;
    if (this.wave < FIND.leak.waves.length) { this.spawn(); this.wave++; this.gapT = FIND.leak.gap; return; }
    // all through and all dead: it closes, and leaves the keepsake
    this.closed = true;
    const k = this.keep();
    G.run.paid['find' + this.n] = true;
    gainMat(k, 1, this);
    Sfx.play('gift'); Sfx.play('stoneBreak'); Sfx.intensity(false); Cam.shake(10, 0.4);
    FX.ring(this.x, this.y, 300, 10, this.col, 0.6, 12);
    FX.text(this.x, this.y, `+1 ${MATS[k].name.toUpperCase()}`, '#ffd27a', 18, 120);
    writeSave();
  }
  shine(add) { if (!this.closed) add(this.x, this.y - 20, 50, this.used ? 320 : 220, hexRGB(this.col), this.used ? 0.9 : 0.55, true); }
  draw(ctx) {
    if (this.closed) return;
    const sx = scrX(this.x, this.y), sy = scrY(this.x, this.y, 46), open = this.used ? 1 : 0.55 + Math.sin(this.t * 2) * 0.05;
    drawPortal(ctx, sx, sy, 30 * open, this.col, this.t * (this.used ? 1.2 : 0.4));
    if (this.hold > 0) { const L = PixLayer.begin(ctx); holdRing(L, Math.round(sx * ART_S), Math.round(sy * ART_S) - 40, this.hold / REFORM.hold); L.end(); }
  }
}

// The Undertaker, away from his fire: two boons, and one of them is free
class WanderTaker extends Undertaker {
  constructor(q, n) { super(q.cx + 70, q.cy); Object.assign(this, { place: q, n }); }
  ready() { return !this.place.packs.some(k => (k.awake ? k.members.some(m => !m.dead) : k.left.length)); }
  get wait() { return 'ITS GUARDS STILL STAND'; }
  say() { return G.run.paid.wander ? 'He has nothing more for you' : 'Two boons laid out. Take one'; }
  take() {
    this.hold = 0;
    const run = G.run;
    if (run.paid.wander) return;
    if (!run.wander) run.wander = Object.keys(DEALS).filter(id => !DEALS[id].priced && !run.deals.includes(id) && !(run.shop || []).includes(id)).map(id => [runRoll(id.charCodeAt(1) * 7 + id.length), id]).sort((a, b) => a[0] - b[0]).slice(0, 2).map(q => q[1]);
    if (!run.wander.length) { G.toast = { text: 'HE HAS NOTHING YOU HAVEN\'T SEEN', t: 3 }; return; }
    RunUI.open({ kind: 'wander', from: this, ids: run.wander });
  }
}
// A boon, given (the Undertaker's own way of taking one, without its price: world/run.js)
function giveDeal(id) {
  const run = G.run, p = G.player;
  if (run.deals.includes(id)) return;
  run.deals.push(id); run.paid.wander = true;
  if (id === 'flask') p.potions = Math.min(potionCap(), p.potions + 1);
  if (id === 'oil' && G.room.floor) Floor.chart();
  Sfx.play('gift');
  FX.ring(p.x, p.y, 10, 160, '#ffd27a', 0.6, 8);
  G.toast = { text: `BOON: ${DEALS[id].name}`, t: 3.5 };
  writeSave();
}

// ---------------------------------------------------------------- placing them

const Finds = {
  // The halls a find can take over: fights only, not the way in or out, and not already taken
  halls(r, not = []) { return r.places.filter(q => q.job === 'hall' && !not.includes(q)); },
  // Empty a place: no packs, no waves
  empty(r, q) { q.packs = []; q.flow = null; r.packs = r.packs.filter(k => k.place !== q.i); },

  populate(r) {
    const run = G.run, n = r.n, P = r.places, road = roadNow(), taken = [];
    if (!r.floor || run.red || run.dseed === undefined) return;
    // the champion's den
    if (!run.paid['den' + n] && runRoll(10 + n) < FIND.den.chance) {
      const q = this.halls(r).filter(h => h.packs.length).sort((a, b) => (b.off || 0) - (a.off || 0))[0];
      if (q) {
        const k = q.packs[0], [type, mult, names] = road.marked.filter(m => m[0] !== 'eel').sort((a, b) => mobDef(b[0]).hp * b[1] - mobDef(a[0]).hp * a[1])[0];
        this.empty(r, q);
        Object.assign(k, { left: [type], den: { mult: mult * FIND.den.more, names } });
        q.packs = [k]; r.packs.push(k); taken.push(q);
        r.marks.push({ icon: 'gHunt', name: "MARKED ENEMY", say: 'A lone marked enemy. Beat it and the next fallen hunter offers three memories', x: q.cx, y: q.cy, place: q.i, col: '#ff9a5a', done: () => !!run.paid['den' + n] });
      }
    }
    // the old root: one floor of the first two, in about one run in three
    const rootFloor = runRoll(21) < 0.5 ? 0 : 1;
    if (!run.paid.root && n === rootFloor && runRoll(20) < FIND.root.chance) {
      const q = this.halls(r, taken).sort((a, b) => a.packs.length - b.packs.length || (b.off || 0) - (a.off || 0))[0];
      if (q) {
        this.empty(r, q); taken.push(q);
        const t = new OldRoot(q, n);
        r.things.push(t); r.picks.push(t);
        r.marks.push({ icon: 'mBough', name: 'AN OLD ROOT', say: 'One great boon for this run, of two', x: q.cx, y: q.cy, place: q.i, col: '#c8e070', done: () => t.used });
      }
    }
    // the Undertaker, wandering: floor 1 or 3, in about one run in four
    const wanderFloor = runRoll(31) < 0.5 ? 0 : 2;
    if (!run.paid.wander && n === wanderFloor && runRoll(30) < FIND.wander.chance) {
      const q = this.halls(r, taken).sort((a, b) => (a.off || 0) - (b.off || 0))[0];
      if (q) {
        taken.push(q);
        const t = new WanderTaker(q, n);
        r.things.push(t); r.picks.push(t);
        r.marks.push({ icon: 'uTaker', name: 'THE UNDERTAKER', say: 'Away from his fire: two boons, one free', x: q.cx, y: q.cy, place: q.i, col: '#ffd27a', done: () => !!run.paid.wander });
      }
    }
    // the Leak, where the floor deals one and there is a gate to leak from
    const fq = P.find(q => q.job === 'find'), s = G.save;
    if (fq && fq.find === 'leak' && !run.paid['find' + n]) {
      const from = Object.keys(GATES).filter(g => g !== G.gate && ROADS[g] && bossRec(s, GATES[g].boss).clears > 0 && Object.values(MATS).some(M => M.boss === GATES[g].boss));
      if (from.length) {
        const gate = from[Math.floor(runRoll(40 + n) * from.length)];
        const old = r.things.find(t => t.place === fq && (t instanceof Vault || t instanceof BorrowedDead));
        if (old) { r.things = r.things.filter(t => t !== old); r.picks = r.picks.filter(t => t !== old); }
        const t = new LeakRift(fq, n, gate);
        r.things.push(t); r.picks.push(t);
        const mark = r.marks.find(m => m.place === fq.i && m.col === '#ffd27a');
        Object.assign(mark || {}, { icon: 'uVault', name: 'A LEAK', say: `${GATES[gate].name} shows through. Clear it for a keepsake`, col: ROADS[gate].glow, done: () => t.closed });
      }
    }
  },

  // A pack has woken: if it's a den's, its one champion is marked
  woke(k, members) {
    if (!k.den || !members.length || members[0].denChamp) return;
    const e = members[0], road = roadNow();
    makeMarked(e, Math.max(k.den.mult, RED.least / Math.max(1, e.def.hp)), pick(k.den.names), G.onlyTrait || pick(road.traits));
    e.denChamp = true;
    e.cry && e.cry('tell'); Sfx.play('marked');
    FX.ring(e.x, e.y, 20, 260, e.mark, 0.8, 12);
  },

  step(dt) {
    const run = G.run, p = G.player;
    if (G.state !== 'run' || !run) return;
    for (const e of G.enemies) {
      if (!e.denChamp) continue;
      if (!e.dead) { if (!isRed()) markedTick(e, dt); continue; }
      if (e.denPaid) continue;
      e.denPaid = true;
      const n = G.room.n;
      if (run.paid['den' + n]) continue;
      run.paid['den' + n] = true; run.den = (run.den || 0) + 1;
      Sfx.play('levelup');
      G.toast = { text: 'MARKED ENEMY DOWN. THE NEXT FALLEN HUNTER OFFERS THREE MEMORIES', t: 4.5 };
      writeSave();
    }
    // Deep Root's healing
    if (p && p.rootHeal > 0 && !p.dead) {
      const k = Math.min(dt, p.rootHeal) / FIND.deep.over;
      p.hp = Math.min(p.maxHp * FIND.deep.half, p.hp + p.maxHp * FIND.deep.half * k);
      p.rootHeal -= dt;
    }
  },
  over(ctx) { for (const e of G.enemies) if (e.denChamp && !e.dead && !e.hidden) drawMark(ctx, e); },
};
RUN_KEEP.push('den', 'denFor', 'root', 'rootOffer', 'wander');

// ---------------------------------------------------------------- hooks

{
  const populate0 = Run.populate, deal0 = Run.dealMems, marked0 = RedGate.marked, step0 = RedGate.step, over0 = RedGate.over, done0 = FallenHunter.prototype.done;
  Run.populate = function (r) { populate0.call(this, r); Finds.populate(r); };
  RedGate.marked = function (k, members) { marked0.call(this, k, members); Finds.woke(k, members); };
  RedGate.step = function (dt) { step0.call(this, dt); Finds.step(dt); };
  RedGate.over = function (ctx) { over0.call(this, ctx); Finds.over(ctx); };
  // a den beaten: the next fallen hunter deals three
  Run.dealMems = function (n, many = 2) {
    const run = G.run;
    if (typeof n === 'number' && run.den > 0 && (run.denFor === undefined || run.denFor === n)) {
      many = Math.max(many, 3); run.denFor = n;
      if (run.offer[n] && run.offer[n].length < many) delete run.offer[n];
    }
    return deal0.call(this, n, many);
  };
  FallenHunter.prototype.done = function () {
    done0.call(this);
    const run = G.run;
    if (run.denFor === this.n) { run.den = Math.max(0, run.den - 1); delete run.denFor; }
  };
}

// The old root's and the wandering Undertaker's windows (beside the lost hunter's: world/lost.js)
{
  const draw0 = RunUI.draw;
  RunUI.draw = function () {
    const c = this.c;
    if (!c || (c.kind !== 'root' && c.kind !== 'wander')) return draw0.call(this);
    c.t += 1 / 60;
    const root = c.kind === 'root', ids = c.ids, D = root ? ROOTS : DEALS, w = 380, h = 330, gap = 40, x0 = VW / 2 - (ids.length * w + (ids.length - 1) * gap) / 2, y = 196;
    box(0, 0, VW, VH, 'rgba(2,3,12,0.72)');
    txt(root ? 'AN OLD ROOT' : 'THE UNDERTAKER', VW / 2, 92, 26, '#ffffff', 'center', 800, 6);
    txt(root ? 'TAKE ONE GREAT BOON. IT LASTS UNTIL YOU COME HOME' : 'TAKE ONE BOON, FREE. IT LASTS UNTIL YOU COME HOME', VW / 2, 124, 12, root ? '#c8e070' : '#ffd27a', 'center', 700, 2);
    ids.forEach((id, i) => {
      const x = x0 + i * (w + gap);
      this.card(x, y, w, h, D[id], 'UNTIL YOU COME HOME');
      if (btn(x + w / 2 - 110, y + h - 50, 220, 36, 'TAKE', { size: 12 })) {
        if (root) c.from.done(id); else giveDeal(id);
        this.close();
      }
    });
    // (the root waits if he leaves it; the Undertaker doesn't mind either)
    if (btn(VW / 2 - 90, y + h + 30, 180, 32, 'NOT NOW', { size: 11 })) this.close();
  };
}

// No Moon: a kill leaves his next heavy attack sure to be a critical hit, for a few seconds
{
  const P = Player.prototype, kill0 = P.memKill, sure0 = P.memSure;
  P.memKill = function (e) {
    kill0.call(this, e);
    if (!hasMem('nomoon') || this.dead || G.state !== 'run') return;
    if (!(this.noMoonT > G.simTime)) FX.ring(this.x, this.y, 8, 50, '#9a6cff', 0.25, 4);
    this.noMoonT = G.simTime + MEM.nomoon.time;
  };
  P.memSure = function (a) {
    if (sure0.call(this, a)) return true;
    if (!hasMem('nomoon') || a.echo || this.kind !== 'smash' || !(this.noMoonT > G.simTime)) return false;
    this.noMoonT = 0;
    return true;
  };
}

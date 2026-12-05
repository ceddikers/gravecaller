'use strict';
// A run of a gate: what he carries from floor to floor (memories, the Undertaker's boons, grave lights, what he has
// already been paid), kept in the save so that closing the game or dying to the boss doesn't lose it. And the things
// on a floor that give them: the fallen hunter, the grave light, the Undertaker, and the finds.
// Plan: docs/plan/09-home-runs-red-gates.md, part A. Numbers and words: data/memories.js.

// What of G.run outlives a floor, a TRY AGAIN at the boss, and the game being closed
const RUN_KEEP = ['red', 'redFalls', 'dseed', 'deep', 'mems', 'gild', 'gildCards', 'deals', 'boons', 'lights', 'paid', 'offer', 'shop', 'salt', 'mats', 'guest', 'floorXp'];
const cloneOf = o => JSON.parse(JSON.stringify(o));

const Run = {
  fresh() { return { mems: [], deals: [], boons: [], lights: [], paid: {}, offer: {} }; },
  kept() { const out = {}; for (const k of RUN_KEEP) if (G.run[k] !== undefined) out[k] = G.run[k]; return cloneOf(out); },
  // A run of floors is under way (the old road, trials, exams and the lab keep nothing)
  on() { return G.state === 'run' && !!G.run && G.run.dseed !== undefined && !G.trial && !G.exam && !G.lab && !!G.player; },

  // Written as a floor starts and at the boss's door. at: 0 to 2, or 'boss'
  save(at) {
    if (!this.on()) return;
    const p = G.player;
    G.save.run = { gate: G.gate, at, hp: p.hp, mp: p.mp, potions: p.potions, ...this.kept() };
    writeSave();
  },
  // Every save while a run is under way carries what it holds now (data.js: writeSave)
  sync() { if (G.save && G.save.run && this.on()) Object.assign(G.save.run, this.kept()); },
  // He has come home, or the boss is dead
  clear() {
    const s = G.save;
    if (!s) return;
    if (s.coffin) { delete s.coffin; s.command = Math.max(1, s.command - 1); fixSquad(s); }
    if (s.run) { s.run = null; writeSave(); }
  },
  // The saved run, if it can still be played
  saved() { const R = G.save && G.save.run; return R && GATES[R.gate] && Dungeon.GATES[R.gate] && (R.at === 'boss' || [0, 1, 2].includes(R.at)) && R.dseed !== undefined ? R : null; },
  resume() {
    const R = this.saved();
    if (!R) { this.clear(); return false; }
    G.gate = R.gate; G.trial = null; G.exam = null; G.lab = null;
    const keep = {};
    for (const k of RUN_KEEP) if (R[k] !== undefined) keep[k] = R[k];
    startRun(0, cloneOf(keep), R);
    return true;
  },

  // ---------------------------------------------------------------- dealing

  // Two memories for the fallen hunter on this floor: ones he hasn't taken on any run first, never one he holds,
  // never one whose skill isn't on a key, and never two set off by the same thing.
  dealMems(n, many = 2) {
    const run = G.run, s = G.save;
    if (run.offer[n]) return run.offer[n].filter(id => MEMS[id] && (!run.mems.includes(id) || (Gild.card(id) && !Gild.has(id))));   // (a gilded card of one he holds stays: world/gild.js)
    const known = s.mems || [], ok = id => !run.mems.includes(id) && (!MEMS[id].needs || slotOf(s, MEMS[id].needs) >= 0) && (!MEM_CROWN.includes(id) || hasCrown(s)) && (!MEMS[id].party || Lost.memOpen(s, id)) && (!MEMS[id].pair || MEMS[id].pair.every(q => run.mems.includes(q)));
    // (a pair he has just made open comes first: v0.51.0)
    const pool = Object.keys(MEMS).filter(ok).map(id => [(MEMS[id].pair ? -1 : known.includes(id) ? 1 : 0) + Math.random() * 0.9, id]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
    const out = [];
    for (const id of pool) if (out.length < many && !out.some(o => MEMS[o].on === MEMS[id].on)) out.push(id);
    run.offer[n] = Gild.roll(out, many);   // (now and then one is gilded: world/gild.js)
    return run.offer[n];
  },
  takeMem(id) {
    const run = G.run, s = G.save, p = G.player, gilded = Gild.card(id);
    if (gilded) Gild.take(id);
    if (run.mems.includes(id) && !gilded) return;
    if (!run.mems.includes(id)) run.mems.push(id);
    s.mems = s.mems || [];
    if (!s.mems.includes(id)) s.mems.push(id);
    p.recalc();
    Sfx.play('levelup');
    FX.ring(p.x, p.y, 10, 200, '#9fd0ff', 0.7, 9);
    FX.bitBurst(p.x, p.y, 40, 22, { speed: 240, up: 320, life: 0.9, cols: gilded ? ['#ffffff', '#ffe08a', '#c08a34'] : ['#ffffff', '#9fd0ff', '#3a5c9c'] });
    if (gilded) FX.ring(p.x, p.y, 20, 260, '#ffd75a', 0.8, 10);
  },
  // A hazard room cleared: a choice of memories, more of them the harder the room (the user's choice, 2026-12-05).
  // How hard: the floor it is on, and one more in a Red Gate. If none are left to give, the old mark instead.
  hazardChoice(a) {
    const run = G.run, r = G.room, hard = Math.min(HAZ_PICK.length - 1, (r.n || 0) + (run.red ? 1 : 0)), key = `h${r.n || 0}.${a.place}`;
    const ids = this.dealMems(key, HAZ_PICK[hard]);
    if (!ids.length) { grantBoon(); return; }
    RunUI.open({ kind: 'memory', from: { done() { run.paid['mem' + key] = true; writeSave(); } }, ids, hazard: HAZ_WORD[hard] });
  },
  // An anchor broken (anything but a hazard room, which has its own): a choice of memories (v0.48.0, the user: more
  // memories in a run). If none are left to give, nothing.
  anchorChoice(a) {
    const run = G.run, r = G.room, n = Math.min(ANCHOR_PICK.length - 1, r.n || 0), key = `a${r.n || 0}.${a.place}`;
    if (!Run.on() || run.paid['mem' + key]) return;
    const ids = this.dealMems(key, ANCHOR_PICK[n]);
    if (!ids.length) return;
    RunUI.open({ kind: 'memory', from: { done() { run.paid['mem' + key] = true; writeSave(); } }, ids, hazard: HAZ_WORD[n], anchor: true });
  },
  // The three boons the Undertaker has laid out this run
  dealShop() {
    const run = G.run;
    if (!run.shop) run.shop = Object.keys(DEALS).map(id => [Math.random(), id]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(q => q[1]);
    return run.shop;
  },
  // What a boon costs him now: 0, a price, or null if he can't have it
  priceOf(id) {
    const run = G.run, got = run.deals.filter(d => run.shop.includes(d)).length;
    if (run.deals.includes(id) || got >= 2) return null;
    return DEALS[id].priced || run.paid.free ? DEAL.price : 0;
  },
  takeDeal(id) {
    const run = G.run, s = G.save, p = G.player, cost = this.priceOf(id);
    if (cost === null || matCount(s, 'salt') < cost) { Sfx.play('deny'); return false; }
    if (cost) s.mats.salt -= cost; else run.paid.free = true;
    run.deals.push(id);
    if (id === 'flask') p.potions = Math.min(potionCap(), p.potions + 1);
    if (id === 'oil' && G.room.floor) Floor.chart();
    if (id === 'coffin') {
      s.command++; s.coffin = true;
      // the strongest shadow he left at home that now fits comes up beside him
      for (const sh of s.shadows.filter(q => !q.deployed && !isAway(s, q)).sort((a, b) => b.grade - a.grade || b.level - a.level)) if (deployShadow(s, sh)) { for (let i = 0; i < bodiesOf(sh); i++) spawnWolf(sh.type, p.x + 70 + i * 40, p.y + 30, 'ally', sh.grade, sh); break; }
    }
    Sfx.play('gift');
    FX.ring(p.x, p.y, 10, 160, '#ffd27a', 0.6, 8);
    writeSave();
    return true;
  },

  // ---------------------------------------------------------------- on a floor

  // Called as a floor is made: what this floor holds, less what he has already had from it
  populate(r) {
    const run = G.run, n = r.n, P = r.places, add = t => { r.things.push(t); if (t.pick) r.picks.push(t); return t; };
    r.picks = []; r.marks = []; r.charted = false;
    const mq = P.find(q => q.job === 'memory'), fq = P.find(q => q.job === 'find'), L = r.floor.light;
    if (mq) {
      const t = run.paid['mem' + n] ? null : add(new FallenHunter(mq, n));
      r.marks.push({ icon: 'mHelm', name: 'FALLEN HUNTER', say: 'Leaves you one memory of two', x: mq.cx, y: mq.cy, place: mq.i, col: '#9fd0ff', done: () => !t || t.used });
    }
    if (fq) {
      // (until the other finds are built, a floor dealt one of them gets one of these two)
      // (he cannot raise anything until he has the crown: until then every find is a vault)
      const guest = hasCrown(G.save) ? guestType(n) : null, dealt = fq.find, kind = (dealt === 'vault' || !guest || (dealt !== 'dead' && (run.dseed + n) % 2 === 0)) ? 'vault' : 'dead';
      const t = run.paid['find' + n] ? null : add(kind === 'vault' ? new Vault(fq, n) : new BorrowedDead(fq, n, guest));
      r.marks.push({ icon: kind === 'vault' ? 'uVault' : 'gHunt', name: kind === 'vault' ? 'SEALED VAULT' : 'BORROWED DEAD', say: kind === 'vault' ? 'Break it open for Grave Salt' : 'A strong flame that fights for you this run', x: fq.cx, y: fq.cy, place: fq.i, col: '#ffd27a', done: () => !t || t.used });
    }
    if (L && !run.red) {   // (a Red Gate has none)
      const t = add(new GraveLight(L.x, L.y, n, !!run.lights[n]));
      r.marks.push({ icon: 'uLight', name: 'GRAVE LIGHT', say: `Light all three for +${LIGHTS.arise} to Arise`, x: L.x, y: L.y, place: L.i, col: '#cfe6ff', done: () => t.on });
    }
    // the Undertaker waits by floor 2's fire
    const camp = P.find(q => q.job === 'camp'), fire = camp && camp.blocks.find(b => b.k === 'camp');
    if (n === 1 && fire) r.taker = add(new Undertaker(fire.x + 196, fire.y + 64));
    if (hasDeal('oil')) Floor.chart();
  },

  // Each step, in every room of a run
  step(dt) {
    const run = G.run, r = G.room, p = G.player;
    if (!run || !r || G.state !== 'run') return;
    // the borrowed dead: once it falls, it is gone
    if (run.guest && r.guestUp && !G.allies.some(a => a.guest && !a.dead)) { run.guest = null; r.guestUp = false; G.toast = { text: 'THE BORROWED DEAD HAS FALLEN', t: 3.5 }; }
    // Black Banner: his last shadow has fallen, and a moment later they are all back
    if (run.bannerGo && G.simTime >= run.bannerGo) {
      run.bannerGo = 0;
      for (const q of [...G.pools]) if (!q.done) reform(q, false);
      G.pools = G.pools.filter(q => !q.done);
      if (!p.dead) { FX.ring(p.x, p.y, 20, 260, '#8a6cff', 0.6, 10); Sfx.play('command'); }
    }
    if (!r.floor) return;
    // Grave Tithe: a pack that is all dead leaves salt, once
    for (const k of r.packs) {
      if (k.tithed || !k.awake || !k.members.length || k.members.some(m => !m.dead) || Floor.stirs(r.places[k.place])) continue;
      k.tithed = true;
      if (hasDeal('tithe')) gainMat('salt', DEAL.tithe, k.members[k.members.length - 1]);
    }
  },
  // The borrowed dead comes into a room with him
  guestIn() {
    const run = G.run, p = G.player, r = G.room;
    if (!run || !run.guest || !mobDef(run.guest)) return;
    const q = { x: p.x, y: p.y + 90, r: 30 };
    keepInRoom(q, 10);
    borrow(run.guest, q.x, q.y);
    r.guestUp = true;
  },
  // Black Banner (shadows/squad.js calls this as a shadow of his falls)
  fell(w) {
    const run = G.run;
    if (!hasDeal('banner') || G.simTime < (run.bannerAt || 0)) return;
    if (G.allies.some(a => a !== w && a.sh && !a.dead)) return;
    run.bannerAt = G.simTime + DEAL.banner; run.bannerGo = G.simTime + 1.2;
  },

  // Their light (pixel/light.js)
  shine(add) { for (const t of (G.room && G.room.things) || []) if (t.shine) t.shine(add); },

  // Words over them (inside withCam, after uiStart)
  words() {
    const r = G.room, p = G.player;
    if (G.wheel) return;
    for (const q of r.picks || []) {
      if (q.used || dist(p, q) > 110) continue;
      const ok = q.ready(), z = q.wordsZ || 120;
      txt(ok ? `${Bind.holdWord()} [${Bind.label('command')}]  ${q.label()}` : q.label(), scrX(q.x, q.y), scrY(q.x, q.y, z + 20), 13, ok ? q.col : '#8a94b0', 'center', 700, 2, 'line');
      txt(ok ? q.say() : q.wait || 'ITS GUARDS STILL STAND', scrX(q.x, q.y), scrY(q.x, q.y, z), 11, '#e4ecff', 'center', 600, 0, 'line');
    }
    for (const q of r.things || []) if (q.vault && !q.used && dist(p, q) < 320) {
      txt('A SEALED VAULT', scrX(q.x, q.y), scrY(q.x, q.y, 132), 12, '#ffd27a', 'center', 700, 2, 'line');
      txt('STRIKE IT TO BREAK IT OPEN', scrX(q.x, q.y), scrY(q.x, q.y, 116), 10, '#b8ccec', 'center', 600, 1, 'line');
    }
  },
};

// The strongest thing in this gate that can stand as a shadow: one of this floor's own, or one of the gate's champions
// (for the Borrowed Dead, and for what is sealed in a vault)
function guestType(n) {
  const here = floorRooms(n).flatMap(d => d.mixes).flat(2).map(w => w[0]);
  const types = [...new Set([...here, ...roadNow().marked.map(m => m[0])])].filter(t => SHADOW_DEFS[t] && !SHADOW_DEFS[t].boss && !isHorde(t));
  return types.sort((a, b) => mobDef(b).hp - mobDef(a).hp)[0] || null;
}
// It fights as an Elite two levels under him. It is nobody's shadow: no level, no Command, not saved.
function borrow(type, x, y) {
  const w = spawnWolf(type, x, y, 'ally', 1), q = shadowStats(type, 1, Math.max(1, G.save.level - 2));
  w.guest = true; w.grade = 1;
  w.maxHp = q.hp; w.hp = q.hp; w.dmg = q.dmg;
  return w;
}

// ---------------------------------------------------------------- the fallen hunter

// Somebody who came this way before him (drawn in pixel/run-art.js). Under a pale blue light.
class FallenHunter {
  constructor(q, n) { Object.assign(this, { x: q.cx, y: q.cy - 40, z: 0, r: 26, thing: true, pick: true, hold: 0, used: false, place: q, n, t: 0, col: '#bfe0ff', wordsZ: 110 }); }
  ready() { return !this.place.packs.some(k => (k.awake ? k.members.some(m => !m.dead) : k.left.length)); }
  label() { return 'A FALLEN HUNTER'; }
  say() { return 'Take one of their memories'; }
  take() { this.hold = 0; RunUI.open({ kind: 'memory', from: this, ids: Run.dealMems(this.n), both: hasDeal('candle') }); }
  // (the choice has been made)
  done() { this.used = true; G.run.paid['mem' + this.n] = true; writeSave(); }
  update(dt) {
    this.t += dt;
    for (const e of [G.player, ...G.allies, ...G.enemies]) {
      if (!e || e.dead || e.aloft || (e.z || 0) > 20) continue;
      const d = dist(e, this), min = this.r + e.r * 0.5;
      if (d < min && d > 0.01) { e.x = this.x + (e.x - this.x) / d * min; e.y = this.y + (e.y - this.y) / d * min; }
    }
    // motes rising through the light, while what they remember is still here
    if (!this.used && Math.random() < dt * 5) FX.bit(this.x + rand(-40, 40), this.y + rand(-24, 24), { z: rand(4, 30), vz: rand(26, 60), grav: 0, life: rand(0.8, 1.4), cols: ['#eaf6ff', '#9fd0ff', '#3a5c9c'] });
  }
  shine(add) { add(this.x, this.y - 10, 70, this.used ? 200 : 330, [120, 170, 255], this.used ? 0.3 : 0.8, true); }
  draw(ctx) {
    const li = this.lit && this.lit.light, sx = scrX(this.x, this.y), sy = scrY(this.x, this.y);
    if (!this.used) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, sx, sy - 30, 90, '#5a90ff', 0.16 + Math.sin(this.t * 1.6) * 0.03); ctx.restore(); }
    sprDraw(ctx, fallenSprite(), sx, sy, li ? { shade: li.shade * 0.6, rimL: li.L, rimR: li.R } : {});
    if (this.hold > 0) { const L = PixLayer.begin(ctx); holdRing(L, Math.round(sx * ART_S), Math.round(sy * ART_S) - 34, this.hold / REFORM.hold); L.end(); }
  }
}

// ---------------------------------------------------------------- the grave light

// One on every floor, hidden somewhere out of the way: a pale flame on a few stones. Touching it lights it.
const lightStands = {};
class GraveLight {
  constructor(x, y, n, on) { Object.assign(this, { x, y, z: 0, r: 14, thing: true, n, on, t: 0, flare: 0 }); }
  update(dt) {
    const p = G.player;
    this.t += dt; this.flare = Math.max(0, this.flare - dt);
    if (this.on || p.dead || dist(p, this) > 54) return;
    this.on = true; this.flare = 1;
    const run = G.run;
    for (let i = 0; i < 3; i++) run.lights[i] = i === this.n ? true : !!run.lights[i];
    Sfx.play('gift'); Sfx.play('soul');
    FX.ring(this.x, this.y, 10, 240, '#cfe6ff', 0.8, 9);
    FX.bitBurst(this.x, this.y, 30, 26, { speed: 220, up: 380, life: 1, cols: ['#ffffff', '#cfe6ff', '#6a94d8'] });
    const n = run.lights.filter(Boolean).length;
    G.toast = { text: lightsAll() ? `ALL THREE GRAVE LIGHTS BURN: +${LIGHTS.arise} TO ARISE, OR A SURE KEEPSAKE` : run.deep ? 'A GRAVE LIGHT BURNS' : `A GRAVE LIGHT BURNS  -  ${n} OF 3`, t: 4.5 };
    writeSave();
  }
  shine(add) { add(this.x, this.y, 30, this.on ? 420 : 250, [170, 205, 255], (this.on ? 0.85 : 0.5) * (0.94 + Math.sin(this.t * 7) * 0.05), true); }
  draw(ctx) {
    const A = G.room.art, li = this.lit && this.lit.light, sx = scrX(this.x, this.y), sy = scrY(this.x, this.y), st = lightStands[G.gate] = lightStands[G.gate] || stubSprite(packRamp(A.wall), A, 9, 22, 14, 9);
    sprDraw(ctx, st, sx - 11 / ART_S, sy + 7 / ART_S, li ? { shade: li.shade * 0.5 } : {});
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, sx, sy - 18, this.on ? 70 : 44, '#8fb8ff', (this.on ? 0.34 : 0.2) + this.flare * 0.4); ctx.restore();
    pixFlame(ctx, this.x, this.y, 16, this.on ? 1.15 : 0.7, ['#4a78c8', '#b4d6ff', '#ffffff'], this.n * 3 + 1, this.on);
  }
}

// ---------------------------------------------------------------- the Undertaker

// He buries what the gates leave (drawn in pixel/run-art.js). He stands by floor 2's fire with three things laid out.
class Undertaker {
  constructor(x, y) { Object.assign(this, { x, y, z: 0, r: 24, thing: true, pick: true, hold: 0, used: false, t: rand(9), col: '#ffd27a', wordsZ: 170 }); }
  ready() { return true; }
  label() { return 'THE UNDERTAKER'; }
  say() { const got = G.run.deals.filter(d => (G.run.shop || []).includes(d)).length; return got >= 2 ? 'He has nothing more for you' : got ? `One more, for ${DEAL.price} Grave Salt` : 'Three boons laid out. One is free'; }
  take() { this.hold = 0; Run.dealShop(); RunUI.open({ kind: 'shop', from: this }); }
  update(dt) {
    this.t += dt;
    for (const e of [G.player, ...G.allies, ...G.enemies]) {
      if (!e || e.dead || e.aloft || (e.z || 0) > 20) continue;
      const d = dist(e, this), min = this.r + e.r * 0.5;
      if (d < min && d > 0.01) { e.x = this.x + (e.x - this.x) / d * min; e.y = this.y + (e.y - this.y) / d * min; }
    }
  }
  shine(add) { add(this.x + TAKER_LAMP.x / ART_S, this.y + 6, -TAKER_LAMP.y / ART_S, 210, [255, 196, 110], 0.6 * (0.94 + Math.sin(this.t * 9) * 0.04 + Math.sin(this.t * 23) * 0.03), true); }
  draw(ctx) {
    const li = this.lit && this.lit.light, sx = scrX(this.x, this.y), sy = scrY(this.x, this.y), f = this.t % 3.6 > 2.3 ? 1 : 0;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, sx + TAKER_LAMP.x / ART_S, sy + TAKER_LAMP.y / ART_S, 30, '#ffb85a', 0.3 + Math.sin(this.t * 9) * 0.03); ctx.restore();
    sprDraw(ctx, takerSprite(f), sx, sy, li ? { shade: li.shade * 0.55, rimL: li.L, rimR: li.R } : {});
    if (this.hold > 0) { const L = PixLayer.begin(ctx); holdRing(L, Math.round(sx * ART_S), Math.round(sy * ART_S) - 52, this.hold / REFORM.hold); L.end(); }
  }
}

// ---------------------------------------------------------------- finds

// A sealed vault: a splinter of the gate with gold in its cracks. A few blows break it open. Salt inside, and
// whatever was sealed in with it.
class Vault {
  constructor(q, n) { Object.assign(this, { x: q.cx, y: q.cy - 30, z: 0, r: 44, thing: true, vault: true, used: false, place: q, n, hp: 4, jolt: 0, t: 0 }); }
  hit() {
    if (this.used) return;
    this.hp--; this.jolt = 1;
    Sfx.play('stoneOpen'); Cam.shake(5, 0.2);
    FX.bitBurst(this.x, this.y, 40, 10, { speed: 260, up: 260, life: 0.6, cols: ['#fff0c8', '#ffd27a', '#5a5078', '#2a2440'] });
    if (this.hp <= 0) this.open();
  }
  open() {
    const salt = Math.round((RUN_SALT[G.gate] || 120) / 5), type = guestType(this.n);
    this.used = true; G.run.paid['find' + this.n] = true;
    Sfx.play('stoneBreak'); Sfx.play('gift'); Cam.shake(12, 0.4);
    FX.ring(this.x, this.y, 20, 240, '#ffd27a', 0.6, 12);
    FX.bitBurst(this.x, this.y, 50, 40, { speed: 420, up: 460, life: 0.9, cols: ['#ffffff', '#ffd27a', '#5a5078', '#2a2440'] });
    gainMat('salt', salt, this);
    FX.text(this.x, this.y, `+${salt} GRAVE SALT`, '#ffd27a', 18, 120);
    // and what was sealed in with it climbs out
    if (type) { const w = spawnWolf(type, this.x, this.y + 70, 'foe'); w.sealed = true; }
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
  shine(add) { if (!this.used) add(this.x, this.y, 50, 240, [255, 200, 110], 0.5, true); }
  draw(ctx) {
    const li = this.lit && this.lit.light, stage = this.used ? 4 : this.hp >= 4 ? 0 : this.hp >= 2 ? 1 : 3;
    const st = gatestoneArt('#ffd27a', stage, this.used ? 0 : Math.floor(this.t * 2) % 4 === 0 ? 1 : 0, false, 3);
    const x = scrX(this.x, this.y) + (this.jolt > 0.2 ? Math.round(Math.sin(this.t * 90)) * 2 : 0);
    if (!this.used) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, scrX(this.x, this.y), scrY(this.x, this.y, 50), 100, '#ffd27a', 0.16 + Math.sin(this.t * 2) * 0.04); ctx.restore(); }
    sprDraw(ctx, st, x, scrY(this.x, this.y), li ? { shade: li.shade * 0.7, rimL: li.L, rimR: li.R } : {});
  }
}

// The borrowed dead: a strong enemy's flame, burning over where it fell long ago. Raised, it fights for him until he
// comes home or it falls. It costs no Command and is never kept.
class BorrowedDead {
  constructor(q, n, type) { Object.assign(this, { x: q.cx, y: q.cy - 30, z: 0, r: 20, thing: true, pick: true, hold: 0, used: false, place: q, n, type, t: 0, life: 3, col: '#ffd27a', wordsZ: 90 }); }
  ready() { return !G.run.guest && !this.place.packs.some(k => (k.awake ? k.members.some(m => !m.dead) : k.left.length)); }
  get wait() { return G.run.guest ? 'YOU ALREADY LEAD ONE' : 'ITS GUARDS STILL STAND'; }
  label() { return 'BORROW THE DEAD'; }
  say() { return `${SHADOW_DEFS[this.type].name.toUpperCase()}: fights for you until you come home`; }
  take() {
    this.used = true; this.gone = true;
    G.run.paid['find' + this.n] = true; G.run.guest = this.type;
    G.player.gesture('raise', 0.6);
    borrow(this.type, this.x, this.y);
    G.room.guestUp = true;
    Sfx.play('soul');
    FX.ring(this.x, this.y, 10, 140, '#ffd27a', 0.6, 8);
    for (let i = 0; i < 24; i++) FX.smoke(this.x, this.y, '#7a5cff', { spread: 30, up: 320, life: 1, size: 12 });
    FX.text(this.x, this.y, 'ARISE', '#ffd27a', 26, 80);
    writeSave();
  }
  update(dt) { this.t += dt; }
  shine(add) { add(this.x, this.y, 30, 200, [200, 150, 255], 0.7); }
  draw(ctx) {
    const sx = scrX(this.x, this.y), sy = scrY(this.x, this.y, 30);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, sx, sy, 60, '#ffb85a', 0.22); ctx.restore();
    drawSoul(ctx, this, this.hold > 0 ? this.hold / REFORM.hold : 0);
    // a ring of old gold round it, so it can't be taken for an ordinary flame
    const L = PixLayer.begin(ctx), X = Math.round(scrX(this.x, this.y) * ART_S), Y = Math.round(scrY(this.x, this.y) * ART_S), tk = Math.floor(this.t * 8);
    for (let i = 0; i < 28; i++) if ((i + tk) % 4 < 2) L.dot(X + Math.round(Math.cos(i / 28 * TAU) * 15), Y + Math.round(Math.sin(i / 28 * TAU) * 15 * TILT), i % 7 ? packRGB(200, 150, 70) : packRGB(255, 232, 168));
    L.end();
  }
}

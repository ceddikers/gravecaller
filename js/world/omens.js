'use strict';
// Omens (docs/plan/11, build 4; first named in docs/plan/06 section 10): optional rules for a gate whose boss he has
// beaten, chosen in the gate picker before he goes in, each for more XP and Grave Salt from the run. They make the
// floors or the boss harder in plain ways and never hide a warning. Not in Red Gates, exams, the yard or FIGHT AGAIN.
// What he picked for each gate is kept with the settings, so it stays picked the next time.

// pay: what each adds to the run's XP and Grave Salt
// (numbers raised at the user's word, 2026-12-05: "the effects should be larger")
const OMENS = {
  thick: { name: 'THICK HIDES', say: 'Enemies on the floors have 60% more health.', pay: 0.3, hp: 1.6 },
  heavy: { name: 'HEAVY HANDS', say: 'Enemies on the floors hit 50% harder.', pay: 0.3, dmg: 1.5 },
  crowded: { name: 'CROWDED HALLS', say: 'Every pack has three more enemies, and halls bring twice the waves.', pay: 0.3, more: 3 },
  marked: { name: 'MARKED HALLS', say: 'Every hall has a marked enemy with two powers. It comes back once.', pay: 0.35 },
  alone: { name: 'ALONE', say: 'No fallen hunters and no Undertaker on the floors.', pay: 0.2 },
  wrath: { name: 'WRATH', say: 'The boss has 50% more health.', pay: 0.35, boss: 1.5 },
};
// What a Marked Halls enemy can have: two of these each, on top of its trait (the user asked for monster powers like
// Path of Exile 2's; these are the game's own). It always comes back once, at REVIVE.hp of its health.
const POWERS = {
  swift: { name: 'SWIFT', say: 'attacks far more often', wait: 0.8 },
  mending: { name: 'MENDING', say: 'heals when left alone', rate: 0.04, calm: 3 },
  volatile: { name: 'VOLATILE', say: 'leaves burning ground where it falls', r: 100, life: 4 },
  rallying: { name: 'RALLYING', say: 'enemies near it hit harder', reach: 320, dmg: 1.3 },
  plated: { name: 'PLATED', say: 'only heavy attacks hit it fully', k: 0.6 },
};
const REVIVE = { after: 1.6, hp: 0.6 };

const Omens = {
  // whether this gate can have omens: its boss beaten, and dungeon floors to put them on
  open(s, id) { return !!GATES[id] && typeof deepOpen === 'function' && deepOpen(s, id) && Shown.bellBeaten(s); },   // (plan 21: after the Bell Warden)
  // what he has picked for a gate
  picked(id) { return ((G.settings.omens || {})[id] || []).filter(k => OMENS[k]); },
  toggle(id, k) {
    const all = G.settings.omens || (G.settings.omens = {}), list = this.picked(id);
    all[id] = list.includes(k) ? list.filter(q => q !== k) : [...list, k];
    writeSettings();
  },
  payOf(list) { return list.reduce((a, k) => a + OMENS[k].pay, 0); },
  // the omens of the run under way (none in a Red Gate, a trial, an exam, the lab, the yard or a fight again)
  now() { const r = G.run; return r && r.omens && !r.red && !G.trial && !G.exam && !G.lab && !G.yard && !G.again && !G.watch && G.state === 'run' ? r.omens : null; },
  has(k) { const o = this.now(); return !!o && o.includes(k); },
  mult() { const o = this.now(); return o && o.length ? 1 + this.payOf(o) : 1; },
};
RUN_KEEP.push('omens');

// ---------------------------------------------------------------- the rules

{
  // a new run takes this gate's omens (kept through TRY AGAIN and resume, like the rest of the run)
  const fresh0 = Run.fresh;
  Run.fresh = function () { return { ...fresh0.call(this), omens: Omens.open(G.save, G.gate) ? Omens.picked(G.gate) : [] }; };

  // Thick Hides, Heavy Hands: the floors' enemies
  const spawn0 = spawnWolf;
  spawnWolf = function (type, x, y, team) {
    const w = spawn0.apply(this, arguments);
    if (team === 'foe' && G.room && G.room.floor && Omens.now()) {
      if (Omens.has('thick')) { w.maxHp = Math.round(w.maxHp * OMENS.thick.hp); w.hp = w.maxHp; }
      if (Omens.has('heavy')) w.dmg *= OMENS.heavy.dmg;
    }
    return w;
  };

  // Crowded Halls, Marked Halls, Alone: the floor as it is laid out
  const populate0 = Run.populate;
  Run.populate = function (r) {
    populate0.call(this, r);
    if (!Omens.now() || !r.floor) return;
    if (Omens.has('crowded')) {
      for (const k of r.packs) if (k.left.length && !k.den) for (let i = 0; i < OMENS.crowded.more; i++) k.left.push(k.left[i % k.left.length]);
      for (const q of r.places) if (q.flow && q.flow.more.length) q.flow.more.push(...q.flow.more);
    }
    if (Omens.has('marked')) for (const q of r.places) if (q.job === 'hall' && q.packs[0] && !q.packs[0].den) q.packs[0].omenMark = true;
    if (Omens.has('alone')) {
      const gone = t => t instanceof FallenHunter || t instanceof Undertaker;
      r.things = r.things.filter(t => !gone(t)); r.picks = r.picks.filter(t => !gone(t));
      r.taker = null;
      r.marks = r.marks.filter(m => m.name !== 'FALLEN HUNTER' && m.name !== 'THE UNDERTAKER');
    }
  };
  // a marked hall's pack wakes with its strongest one marked
  const marked0 = RedGate.marked, step0 = RedGate.step, over0 = RedGate.over;
  RedGate.marked = function (k, members) {
    marked0.call(this, k, members);
    if (!k.omenMark || k.omenDone || !members.length || isRed()) return;
    k.omenDone = true;
    const road = roadNow(), e = members.reduce((a, w) => (mobDef(w.type).hp > mobDef(a.type).hp ? w : a), members[0]);
    const k0 = Math.max(RED.mark, RED.least / Math.max(1, e.def.hp)), powers = Object.keys(POWERS).sort(() => Math.random() - 0.5).slice(0, 2);
    omenMark(e, k0, pick(road.marked.flatMap(m => m[2])), G.onlyTrait || pick(road.traits), powers);
    e.cry && e.cry('tell'); Sfx.play('marked');
    FX.ring(e.x, e.y, 20, 260, e.mark, 0.8, 12);
  };
  RedGate.step = function (dt) { step0.call(this, dt); if (G.state === 'run' && !isRed()) omenStep(dt); };
  RedGate.over = function (ctx) { over0.call(this, ctx); if (!isRed()) for (const e of G.enemies) if (e.omenMark && !e.dead && !e.hidden) drawMark(ctx, e); };

  // Rallying: what stands near it hits harder
  const hit0 = Player.prototype.takeHit;
  Player.prototype.takeHit = function (dmg, src, opts) {
    if (src && src.rallied !== undefined && G.simTime - src.rallied < 0.25) dmg *= POWERS.rallying.dmg;
    return hit0.call(this, dmg, src, opts);
  };
  // their names and powers, over them
  const words0 = Run.words;
  Run.words = function () {
    words0.call(this);
    if (isRed()) return;
    for (const e of G.enemies) if (e.omenMark && !e.dead && !e.hidden) {
      const x = scrX(e.x, e.y), y = scrY(e.x, e.y, e.r * 2 + 92);
      txt(e.marked.name.toUpperCase(), x, y, 12, e.mark, 'center', 700, 2, 'line');
      txt([...e.powers.map(k => POWERS[k].name), e.revived ? 'RETURNED' : 'RETURNS ONCE'].join('  -  '), x, y + 15, 9, '#d7e0f4', 'center', 600, 1, 'line');
    }
  };

  // Wrath: the boss comes in with more health
  const enter0 = enterRoom;
  enterRoom = function (i) {
    enter0(i);
    const b = G.boss;
    if (b && Omens.has('wrath') && !b.omenWrath && b.maxHp) { b.omenWrath = true; b.maxHp = Math.round(b.maxHp * OMENS.wrath.boss); b.hp = b.maxHp; }
  };

  // The pay: XP and Grave Salt from the run
  const xp0 = gainXp;
  gainXp = function (n) { return xp0(n && Omens.now() ? Math.round(n * Omens.mult()) : n); };
  const mat0 = gainMat;
  gainMat = function (id, n, from) { return mat0(id, id === 'salt' && Omens.now() ? Math.round(n * Omens.mult()) : n, from); };

  // as the first floor starts: which omens are on
  const start0 = startRun;
  startRun = function (at, keep, from) {
    start0.apply(this, arguments);
    const o = Omens.now();
    if (o && o.length && !keep && !from) G.toast = { text: `OMENS: ${o.map(k => OMENS[k].name).join(', ')}.  +${Math.round(Omens.payOf(o) * 100)}% XP AND GRAVE SALT`, t: 5 };
  };
}

// ---------------------------------------------------------------- Marked Halls

// Make e a Marked Halls enemy: marked (world/goals.js), with its powers
function omenMark(e, k, name, trait, powers) {
  makeMarked(e, k, name, trait);
  Object.assign(e, { omenMark: true, omenK: k, powers, hurtAt: G.simTime });
  const hit = e.takeHit;
  e.takeHit = function (dmg, src, opts = {}) {
    this.hurtAt = G.simTime;
    // Plated: anything but a heavy attack's finisher is cut down
    if (this.powers.includes('plated') && !opts.smash) dmg *= POWERS.plated.k;
    return hit.call(this, dmg, src, opts);
  };
  return e;
}
// Every step: their traits and powers, and the ones that come back
function omenStep(dt) {
  const r = G.room;
  for (const e of G.enemies) {
    if (!e.omenMark) continue;
    if (!e.dead) {
      markedTick(e, dt);
      if (e.powers.includes('swift') && e.state === 'chase') e.wait -= dt * POWERS.swift.wait;
      if (e.powers.includes('mending') && G.simTime - e.hurtAt > POWERS.mending.calm && e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * POWERS.mending.rate * dt);
      if (e.powers.includes('rallying')) for (const f of G.enemies) if (f !== e && !f.dead && f.team === 'foe' && dist(e, f) < POWERS.rallying.reach) f.rallied = G.simTime;
      continue;
    }
    if (e.omenDone) continue;
    e.omenDone = true;
    if (e.powers.includes('volatile')) G.hazards.push({ x: e.x, y: e.y, r: POWERS.volatile.r, life: POWERS.volatile.life, tick: 0.5 });
    // it comes back once, where it fell
    if (!e.revived) (r.omenRise = r.omenRise || []).push({ type: e.type, x: e.x, y: e.y, k: e.omenK, name: e.marked.name, trait: e.marked.trait, powers: e.powers, pack: e.pack, mark: e.mark, t: REVIVE.after });
  }
  for (const q of r.omenRise || []) {
    q.t -= dt;
    if (Math.random() < dt * 30) FX.smoke(q.x, q.y, q.mark, { spread: 30, up: 120, life: 0.6, size: 10 });
    if (q.t > 0) continue;
    const w = spawnWolf(q.type, q.x, q.y, 'foe');
    omenMark(w, q.k, q.name, q.trait, q.powers);
    w.revived = true; w.hp = Math.round(w.maxHp * REVIVE.hp);
    if (q.pack) { w.pack = q.pack; q.pack.members.push(w); }
    Sfx.play('marked'); Cam.shake(8, 0.3);
    FX.ring(q.x, q.y, 10, 220, q.mark, 0.7, 12);
    FX.text(q.x, q.y, 'IT RETURNS', q.mark, 16, 110);
  }
  if (r.omenRise) r.omenRise = r.omenRise.filter(q => q.t > 0);
}

// ---------------------------------------------------------------- the gate picker

{
  const draw0 = GatePicker.draw, update0 = GatePicker.update, close0 = GatePicker.close;
  GatePicker.close = function () { this.omens = false; close0.call(this); };
  GatePicker.update = function () {
    if (this.omens) { if (Bind.menu('back') || Bind.menu('ok', true)) { Bind.eatMenu('back'); this.omens = false; Sfx.play('ui'); } return; }
    update0.call(this);
  };
  GatePicker.draw = function () {
    const s = G.save;
    // (the picker under the omens window doesn't take the mouse)
    if (this.omens) mouseAway(() => draw0.call(this)); else draw0.call(this);
    if (!this.on) return;
    const c = this.sel, can = this.can(c), by = VH - 82;
    if (c.kind !== 'gate' || this.red(c) || !can || !Omens.open(s, c.id)) { this.omens = false; return; }
    const list = Omens.picked(c.id), label = list.length ? `OMENS: ${list.length}   +${Math.round(Omens.payOf(list) * 100)}%` : 'OMENS';
    if (!this.omens && btn(VW / 2 - 100, by - 46, 200, 32, label, { size: 11, active: list.length > 0 })) { this.omens = true; return; }
    if (this.omens) this.drawOmens(c.id);
  };
  GatePicker.drawOmens = function (id) {
    const ks = Object.keys(OMENS), w = 960, h = 190 + ks.length * 50, x = VW / 2 - w / 2, y = Math.round((VH - h) / 2), list = Omens.picked(id);
    box(0, 0, VW, VH, 'rgba(2,3,12,0.6)');
    panel(x, y, w, h, 'OMENS');
    txt(`${GATES[id].name.toUpperCase()}: PICK ANY. EACH MAKES THE RUN HARDER AND PAYS MORE XP AND GRAVE SALT`, VW / 2, y + 80, 11, '#a4bce4', 'center', 700, 1);
    ks.forEach((k, i) => {
      const O = OMENS[k], ry = y + 106 + i * 50, on = list.includes(k);
      // (a tick box is placed by its middle: this lines them up on the left)
      if (tickBox(x + 30 + (26 + txtWidth(O.name, 13, 2)) / 2, ry, O.name, on, 13)) { Omens.toggle(id, k); Sfx.play(on ? 'ui' : 'marked', 0.5); }
      txt(O.say, x + 240, ry + 14, 12, on ? '#ffffff' : '#c4d4ee', 'left', 600, 0);
      txt(`+${Math.round(O.pay * 100)}%`, x + w - 40, ry + 14, 13, on ? '#ffd27a' : '#8a94b0', 'right', 800, 2);
    });
    txt(`TOTAL  +${Math.round(Omens.payOf(list) * 100)}% XP AND GRAVE SALT`, VW / 2, y + h - 70, 13, list.length ? '#ffd27a' : '#8a94b0', 'center', 800, 3);
    if (btn(VW / 2 - 90, y + h - 52, 180, 34, 'DONE', { size: 12 })) { this.omens = false; Sfx.play('ui'); }
  };

  // and the loading card says so
  const gate0 = Loading.gate;
  Loading.gate = function (id, red) {
    const o = gate0.call(this, id, red), list = !red && Omens.open(G.save, id) ? Omens.picked(id) : [];
    if (list.length) o.sub += `  -  OMENS +${Math.round(Omens.payOf(list) * 100)}%`;
    return o;
  };
}

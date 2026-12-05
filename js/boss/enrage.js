'use strict';
// Soft enrage (the user, 2026-12-05: "timers on bosses for enrage ... that way there's an actual threat to being slow";
// then "soft enrage is good"). Never a wipe: past the boss's slow target time (its second par, or the first in a
// Red Gate) it is ENRAGED and moves and hits harder; every `step` seconds it grows, up to `steps` times; and at
// twice that time it is in a FRENZY, harder again and with almost no rest between its attacks.
// The clock only runs while he can fight: never through an entrance, a staged scene, or a window.
// Not in Ashfang's first fight (the tutorial), the lab, the yard, a trial, or watching from the bestiary.
// game.js speeds the boss up (Enrage.k) and calls Enrage.tick; player.js takes Enrage.hurt on every hit in a boss fight.

const ENRAGE = {
  step: 30, steps: 3, k: 0.15,          // each step: 15% faster and harder
  frenzy: 2, frenzyK: 0.2, gap: 0.12,   // at twice the start: 20% more, and at most this rest between attacks
  at: { eschar: 380, rourke: 290 },     // (bosses with no par: when it starts)
};

const Enrage = {
  // When this fight's enrage starts, in seconds of fight, or null if it never does
  start(b) {
    if (!b || !BOSSES[b.type] || G.watch || G.lab || G.yard || G.trial || tutorialFight(b)) return null;
    const B = BOSSES[b.type], slow = B.par ? B.par[1] : ENRAGE.at[b.type] || 360, fast = B.par ? B.par[0] : slow * 0.8;
    return isRed() ? fast : slow;
  },
  // 0 calm, 1..steps enraged, steps + 1 frenzy
  stage(b) {
    if (!b || b.rageAt == null || !b.rageClock) return 0;
    const over = b.rageClock - b.rageAt;
    if (over < 0) return 0;
    if (b.rageClock >= b.rageAt * ENRAGE.frenzy) return ENRAGE.steps + 1;
    return Math.min(ENRAGE.steps, 1 + Math.floor(over / ENRAGE.step));
  },
  // how much faster it moves, and how much harder it hits
  k(b) {
    if (b.staged) return 1;
    const st = this.stage(b);
    return st ? 1 + ENRAGE.k * Math.min(st, ENRAGE.steps) + (st > ENRAGE.steps ? ENRAGE.frenzyK : 0) : 1;
  },
  // what a hit on him is multiplied by: anything of the boss's side, while it is enraged
  hurt(src) {
    const b = G.boss;
    return b && !b.dead && b.rageStage ? this.k(b) : 1;
  },
  // seconds left before it starts (0 once it has), or null
  left(b) { return b && b.rageAt != null ? Math.max(0, b.rageAt - (b.rageClock || 0)) : null; },

  tick(b, dt) {
    if (!b || b.dead || b.hp <= 0) return;
    if (b.rageAt === undefined) { b.rageAt = this.start(b); b.rageClock = 0; b.rageStage = 0; }
    if (b.rageAt == null) return;
    if (G.sub === 'play' && !G.lockInput && !b.staged && b.state !== 'intro' && !Loading.on) b.rageClock += dt;
    const st = this.stage(b);
    if (st > b.rageStage) { b.rageStage = st; this.mark(b, st); }
    if (!st) return;
    if (st > ENRAGE.steps && b.gapT > ENRAGE.gap && !b.staged) b.gapT = ENRAGE.gap;
    // embers rise off it, more with each step
    if (Math.random() < dt * (6 + st * 6)) FX.bit(b.x + rand(-b.r, b.r) * 0.7, b.y + rand(-b.r, b.r) * 0.3, { z: rand(10, b.r * 1.6 + 30), vx: rand(-20, 20), vy: 0, vz: rand(60, 140), grav: -30, life: rand(0.5, 0.9), cols: st > ENRAGE.steps ? ['#fff0c0', '#ff5a3a', '#8c1010'] : ['#ffd0a0', '#ff7a3a', '#6a1808'] });
  },
  // the moment it grows
  mark(b, st) {
    const B = BOSSES[b.type], name = (B.name || 'IT').toUpperCase(), frenzy = st > ENRAGE.steps;
    G.toast = { text: frenzy ? `${name} IS IN A FRENZY` : st === 1 ? `${name} IS ENRAGED` : `${name} GROWS ANGRIER`, t: 2.6 };
    FX.ring(b.x, b.y, b.r, b.r + 160, frenzy ? '#ff3a2a' : '#ff8a4a', 0.5, 9);
    FX.bitBurst(b.x, b.y, b.r * 1.4, frenzy ? 40 : 20, { speed: 320, up: 280, life: 0.8, cols: ['#fff0c0', '#ff7a3a', '#8c1010'] });
    Cam.shake(frenzy ? 14 : 8, 0.4);
    Sfx.play(frenzy ? 'slam' : 'stoneOpen');
  },
};

'use strict';
// Hale's and Hollow's own moves, one brother at a time, each with its warning and the hunter's answer (a concept,
// tools/ only). Scenes as in twins-scene.js; ids start with h (Hale) or o (Hollow) so they never meet the idle acts.

// ---- more of Hale's poses
Object.assign(HLP, {
  // the Drop's hold trembles: the same pose, shoulders working
  dropShake: k => ({ ...HLP.dropUp, crouch: 4 + k, shrug: 1.4 + k * 0.12, head: -0.22 - k * 0.03 }),
  // the axe stuck in the stones: he wrenches at it
  wrench: k => ({ ...HLP.dropDown, crouch: 11 + k * 2, lean: 0.32 + k * 0.1, shrug: k * 0.9 }),
  // the Dragging Cut's rising blow: up from behind and out in front
  rising: { crouch: 6, lean: -0.12, twist: 0.45, head: -0.1, turn: 0, shrug: 0.6, hR: { f: 20, s: 6, u: 16 }, hL: { f: 16, s: -2, u: 12 }, wy: 0.15, wp: 1.0, ey: 0, ep: 1.2, lgrab: 1, lhaft: 0.3 },
  // knocked over backward by his own axe: sat on the stones, the axe fallen behind him
  sat: { crouch: 36, lean: -0.36, head: 0.2, twist: 0.1, shrug: 0.3, gnd: [[26, 11, 0], [30, -9, 0]], hR: { f: -4, s: 16, u: -36 }, hL: { f: -6, s: -16, u: -40 }, wy: Math.PI - 0.3, wp: -0.5, ey: Math.PI, ep: 1.4, lgrab: 0 },
  // the Haft Check: choked up, butt end first ...
  haftCock: { crouch: 7, lean: 0.06, shift: 1, twist: -0.3, head: 0.1, turn: 0.1, hR: { f: 2, s: 10, u: -6 }, hL: { f: 10, s: 2, u: -4 }, wy: Math.PI, wp: 0.12, gk: 0.32, ey: Math.PI / 2, ep: 0, lgrab: 0 },
  // ... and rammed out
  haftJab: { crouch: 8, lean: 0.3, shift: -0.6, twist: 0.2, head: 0.18, turn: 0, hR: { f: 20, s: 6, u: -2 }, hL: { f: 28, s: 0, u: 0 }, wy: Math.PI, wp: 0.1 },
  // ... and backward, over his shoulder, without turning round
  haftBack: { crouch: 8, lean: -0.06, shift: 0.6, twist: -0.4, head: 0.1, turn: 1.1, hR: { f: -12, s: 12, u: -4 }, hL: { f: -4, s: 4, u: -2 }, wy: 0, wp: 0.12, ey: Math.PI / 2, ep: 0 },
  // Reaping Round: one hand on the very end of the haft, the other arm flung wide
  reap: { crouch: 8, lean: 0.1, shift: 0, twist: 0, head: 0.1, turn: 0, shrug: 0.4, hR: { f: 2, s: 26, u: -4 }, hL: { f: -2, s: -24, u: 4 }, wy: Math.PI / 2, wp: 0.05, gk: 0.02, ey: 0, ep: 0, lgrab: 0 },
  reapCoil: { crouch: 10, lean: 0.16, twist: -0.5, head: 0.14, turn: -0.4, shrug: 0.5, hR: { f: -10, s: 22, u: -8 }, hL: { f: 8, s: -22, u: 2 }, wy: Math.PI * 0.75, wp: -0.05, gk: 0.02, ey: 0.5, ep: 0, lgrab: 0 },
  // (was Quarter the Yard's drag: bent over the haft, its spike in the stones; unused now)
  spike: { crouch: 12, lean: 0.46, twist: 0, head: 0.3, turn: 0, shrug: 0.2, hR: { f: 18, s: 4, u: -40 }, hL: { f: 15, s: -4, u: -28 }, wy: Math.PI, wp: 1.25, gk: 0.12, ey: Math.PI, ep: 0, lgrab: 0 },
  // Whet: down on one knee, the head of the axe across the other, stone in his left hand
  kneel: { crouch: 22, lean: 0.24, twist: 0.1, head: 0.42, turn: 0, shrug: 0.2, gnd: [[12, 10, 0], [-18, -10, 14]], hR: { f: 8, s: 12, u: -22 }, hL: { f: 22, s: 2, u: -28 }, wy: 0.35, wp: -0.2, gk: 0.1, ey: -Math.PI / 2, ep: 0, lgrab: 0 },
});

// a static axe lying where it was left (copied from his hands the moment he lets go)
function twLeftAxe(S, X) {
  const L = 84 * TW_LOOK.axe * AU;
  return { x: X.b.x + X.w.x * L * 0.62, y: X.b.y + X.w.y * L * 0.62, u: X.b.u + X.w.u * L * 0.62, w: X.w, e: X.e };
}

// ======================================================================== Hale: Headsman's Drop
{
  const H = [-130, 0], P = [210, 14], AT = 1.25;
  twScene('hdrop', {
    name: 'Headsman\'s Drop', dur: 3.8, cam: [40, -50], zoom: 1.0,
    line: 'Axe straight up, back arched, a long trembling hold: a narrow lane 620 long, and the axe sticks for 1.5 s. Sidestep, then hit him while it is stuck.',
    hale: { breathe: 0.5, keys: [
      { t: 0, p: { ...HALE_IDLE, x: H[0], y: H[1], face: 0, lit: 0 } },
      { t: 0.15, p: { lit: 1 } },
      { t: 0.6, p: HLP.dropShake(0) }, { t: 0.72, p: HLP.dropShake(1) }, { t: 0.84, p: HLP.dropShake(0.4) }, { t: 0.96, p: HLP.dropShake(1.4) },
      { t: 1.06, p: HLP.dropShake(0.6) }, { t: 1.16, p: HLP.dropShake(2) },
      { t: AT, p: { ...HLP.dropDown } },
      { t: 1.9, p: { ...HLP.wrench(1), lit: 0 } }, { t: 2.2, p: HLP.wrench(0) }, { t: 2.5, p: HLP.wrench(1.2) },
      // free: the axe comes up out of the stones and back onto his shoulder
      { t: 2.8, p: { ...HLP.dropDown, crouch: 7, lean: 0.12, hR: { f: 14, s: 8, u: -4 }, hL: { f: 12, s: -4, u: 0 }, wy: 0.2, wp: 1.0, wlvl: 0 } },
      { t: 3.5, p: { ...HALE_IDLE, lgrab: 0 } },
    ] },
    hunter: [{ t: 0, at: P, look: Math.PI }, { t: 1.02, dash: [210, -130] }, { t: 1.42, run: [-40, -64] }, { t: 1.78, hit: 3 }],
    marks: [{ t0: 0.15, t1: AT, s: { k: 'lane', x: H[0], y: H[1], ang: 0, len: 620, w: 50 } }],
    ev: [[AT - 0.05, S => TwFX.onLand(h => { const [x, y, d] = twAlong(S, H[0], H[1], 0, h, 128); TwFX.impact(x, y, 2); TwFX.fissure(x, y, twAn(S, 0), 620 - d, { from: 50, speed: 1400 }); })]],
  });
}

// ======================================================================== Hale: Shoulder Cleave
{
  const H = [-40, -40], P = [100, 110], AT = 1.25;
  twScene('hshoulder', {
    name: 'Shoulder Cleave', dur: 3.4, cam: [0, -20], zoom: 1.0,
    line: 'The axe rests on one shoulder and he sinks onto that leg, head turned that way: a wide cone on that side, 210 out, swept from behind him round to the front. Cross to his other shoulder.',
    hale: { breathe: 0.5, keys: [
      { t: 0, p: { ...HALE_IDLE, x: H[0], y: H[1], face: 0, lit: 0 } },
      { t: 0.2, p: { lit: 1 } },
      { t: 0.7, p: { ...HLP.shoulderUp } },
      // off the shoulder and out behind him, then flat round his whole right side to the front, and into the stones
      ...HLP.cleaveKeys(AT, 0),
      { t: 2.9, p: { ...HALE_IDLE, lgrab: 0, face: -0.1 } },
    ] },
    hunter: [{ t: 0, at: P, look: -Math.PI / 2 }, { t: 0.95, dash: [80, -160] }, { t: 1.5, run: [30, -100] }, { t: 1.8, hit: 3 }],
    marks: [{ t0: 0.2, t1: AT, s: twCleaveCone(H[0], H[1], 0) }],
    ev: [[AT - 0.06, S => { for (let a = 2.4; a > 0.3; a -= 0.3) TwFX.later((2.4 - a) * 0.05, () => FX.dust(...twXY(S, H[0] + Math.cos(a) * 170, H[1] + Math.sin(a) * 170), 4, twAn(S, a - Math.PI / 2), { speed: 120 })); }],
      [AT + 0.2, S => TwFX.onLand(h => { const [x, y] = h ? [h.x, h.y] : twXY(S, H[0] + 170, H[1] - 40); TwFX.impact(x, y, 1.3); })]],
  });
}

// ======================================================================== Hale: Mow
{
  const H = [-40, 0], P = [110, 30], AT = 0.9;
  twScene('hmow', {
    name: 'Mow', dur: 2.8, cam: [0, -20], zoom: 1.0,
    line: 'Axe low and far back like a scythe, body twisted away, front heel up: a flat cone 150 degrees wide and 210 deep in front. Get behind him.',
    hale: { breathe: 0.5, keys: [
      { t: 0, p: { ...HALE_IDLE, x: H[0], y: H[1], face: 0, lit: 0 } },
      { t: 0.2, p: { lit: 1 } },
      // the sweep: right round to the left, flat and at full stretch through the whole cone, striding into it
      ...HLP.mowKeys(AT, { x: H[0], y: H[1] }),
      { t: 1.5, p: { ...HLP.sweep(-1.9, { crouch: 10, lean: 0.3, wlv: -0.6, r: 14 }), lit: 0 } },
      { t: 2.4, p: { ...HALE_IDLE, lgrab: 0 } },
    ] },
    hunter: [{ t: 0, at: P, look: Math.PI }, { t: 0.55, dash: [-60, 120] }, { t: 0.8, run: [-150, 30] }, { t: 1.2, hit: 3 }],
    marks: [{ t0: 0.2, t1: AT, s: { k: 'cone', x: H[0], y: H[1], ang: 0, span: Math.PI * 150 / 180, r: 210 } }],
    ev: [[AT, S => FX.dust(...twXY(S, H[0] + 120, H[1] - 80), 10, twAn(S, -Math.PI / 2))]],
  });
}

// ======================================================================== Hale: Dragging Cut (blue), countered
{
  const H = [-200, 0], P = [250, 8], END = [180, 0], RUN = 0.9, CUT = 1.24;
  twScene('hdrag', {
    name: 'Dragging Cut', dur: 4.2, cam: [-30, -30], zoom: 1.0,
    line: 'He turns side-on and lets the head fall to the stones behind him, with a blue flash: a fast lane 560 long that ends in a rising cut. Counter it from the front and its weight sits him down.',
    hale: { breathe: 0.5, rises: [[CUT - 0.25, CUT + 0.08]], keys: [
      { t: 0, p: { ...HALE_IDLE, x: H[0], y: H[1], face: 0, lit: 0 } },
      { t: 0.15, p: { lit: 1, twist: -0.4, turn: 0.3 } },
      { t: 0.45, p: { ...HLP.runDrag, twist: -0.5, turn: 0.4, crouch: 9 } },
      { t: RUN - 0.3, p: { ...HLP.runDrag, crouch: 10, lean: 0.36, x: H[0] + 10, y: H[1] } },
      // the charge, the head sparking along the stones
      { t: 1.16, p: { ...HLP.runDrag, x: END[0] - 20, y: END[1] } },
      { t: CUT, p: { ...HLP.rising, x: END[0], y: END[1] } },
      // countered: the axe knocked up over his head, and its weight takes him over backward
      { t: 1.4, p: { ...HLP.dropUp, lean: -0.4, crouch: 3, head: -0.4, shrug: 1.6, x: END[0] - 16, y: END[1], lit: 0 } },
      { t: 1.7, p: { ...HLP.sat, x: END[0] - 40, y: END[1] } },
      { t: 1.85, p: { ...HLP.sat, crouch: 35, lean: -0.32 } },
      { t: 3.2, p: { ...HLP.sat, crouch: 34, lean: -0.3, head: 0.3 } },
      { t: 4.2, p: { ...HALE_IDLE, gnd: null, x: END[0] - 40, y: END[1] } },
    ] },
    hunter: [{ t: 0, at: P, look: Math.PI }, { t: CUT - 0.1, hit: 1 }, { t: 1.6, run: [190, 50] }, { t: 1.8, hit: 4 }],
    marks: [{ t0: 0.0, t1: RUN, s: { k: 'lane', x: H[0], y: H[1], ang: 0, len: 560, w: 60 }, col: 'blue', stopped: 'countered' }],
    ev: [
      [0.45, S => { const [x, y] = twXY(S, H[0], H[1]); FX.ring(x, y, 10, 60, '#5aaaff', 0.4, 4); FX.burst(x, y, 10, '#5aaaff', { z: 40, speed: 160 }); S.dragFx = true; }],
      [CUT - 0.02, S => S.dragFx = false],
      [CUT, S => { const x = G.player.x - 20, y = G.player.y; FX.burst(x, y, 18, '#5aaaff', { z: 30, speed: 260 }); FX.ring(x, y, 8, 50, '#5aaaff', 0.35, 4); }],
      [1.72, S => FX.dust(...twXY(S, END[0] - 40, END[1]), 16)],
    ],
    step(S) { if (S.dragFx && Math.random() < 0.8) { const p = S.hale.rig.axeAt(S.hale.rig.J.axe.L / AU); if (p) FX.spark(p.x, p.y, { z: 2, vx: (Math.random() - 0.5) * 80, vy: (Math.random() - 0.5) * 60, vz: 60 + Math.random() * 80, life: 0.3, size: 3, color: '#ffd9a0', grav: 300 }); } },
  });
}

// ======================================================================== Hale: Haft Check (front, then behind)
{
  const H = [-20, 0], A1 = 0.5, A2 = 2.3;
  twScene('hhaft', {
    name: 'Haft Check', dur: 3.4, cam: [0, -20], zoom: 1.0,
    line: 'He chokes up on the haft, butt end first: a short lane straight ahead. Behind him he only looks over his shoulder before it comes back at you. Step off his line.',
    hale: { breathe: 0.5, keys: [
      { t: 0, p: { ...HALE_IDLE, x: H[0], y: H[1], face: 0, lit: 0 } },
      { t: 0.1, p: { lit: 1, ...HLP.haftCock } },
      { t: A1 - 0.06, p: { ...HLP.haftCock, crouch: 8, twist: -0.36 } },
      // (rammed out with a step into it, and held there a moment)
      { t: A1, p: { ...HLP.haftJab, hR: { f: 24, s: 6, u: -2 }, hL: { f: 32, s: 0, u: 0 }, x: H[0] + 26 } },
      { t: A1 + 0.12, p: { ...HLP.haftJab, hR: { f: 23, s: 6, u: -2 }, hL: { f: 31, s: 0, u: 0 }, x: H[0] + 26 } },
      { t: 1.0, p: { ...HLP.haftCock, x: H[0] + 16, lit: 0 } },
      // you went behind him: a look over the shoulder ...
      // (turning the haft round in his hands as he looks, so the butt end points back at you)
      { t: 1.8, p: { ...HLP.haftBack, turn: 1.0, head: 0.04, twist: -0.1, hR: { f: 4, s: 12, u: -4 }, hL: { f: 12, s: 4, u: -2 }, lit: 1 } },
      { t: A2 - 0.06, p: { ...HLP.haftBack, turn: 1.1, twist: 0.1, hR: { f: 6, s: 12, u: -4 }, hL: { f: 14, s: 4, u: -2 } } },
      // ... and the butt rammed back
      { t: A2, p: { ...HLP.haftBack, hR: { f: -17, s: 9, u: -4 }, hL: { f: -9, s: 3, u: -2 }, x: H[0] - 6 } },
      { t: A2 + 0.12, p: { ...HLP.haftBack, hR: { f: -16, s: 9, u: -4 }, hL: { f: -8, s: 3, u: -2 }, x: H[0] - 6 } },
      { t: 2.8, p: { ...HLP.haftBack, lit: 0, x: H[0] } },
      { t: 3.4, p: { ...HALE_IDLE, lgrab: 0 } },
    ] },
    hunter: [{ t: 0, at: [86, 12], look: Math.PI }, { t: 0.32, dash: [80, -110] }, { t: 0.7, run: [40, -60] }, { t: 0.82, hit: 2 },
      { t: 1.3, run: [-40, -120] }, { t: 1.5, run: [-150, -50] }, { t: 1.72, run: [-112, 6] }, { t: 2.08, dash: [-100, 140] }],
    marks: [
      { t0: 0.1, t1: A1, s: { k: 'lane', x: H[0], y: H[1], ang: 0, len: 120, w: 60 } },
      { t0: 1.8, t1: A2, s: { k: 'lane', x: H[0] + 16, y: H[1], ang: Math.PI, len: 100, w: 60 } },
    ],
    // each jab: the butt end punches the air, a short smear of dust along its lane, a rust star where it stops
    ev: [[A1, 0, 90], [A2, Math.PI, 80]].map(([t, a, d]) => [t + 0.02, S => {
      const [x, y] = twXY(S, H[0] + Math.cos(a) * d, H[1]);
      TwFX.star(x, y, 34, 1.0, a); FX.ring(x, y, 30, twV(30, 0.5), '#d8ccb8', 0.24, 2); FX.ring(x, y, 30, twV(22, 0.5), twEmbers('hale')[1], 0.3, 2);
      for (let k = 30; k <= d + 20; k += 18) FX.dust(...twXY(S, H[0] + Math.cos(a) * k, H[1]), 1, twAn(S, a), { speed: 160, size: 7, up: 20, life: 0.45 });
      FX.bitBurst(x, y, 30, twN(6), { cols: twEmbers('hale'), speed: 140, up: 80, life: 0.5, ang: twAn(S, a), spread: 0.6 }); Cam.shake(1.8, 0.14);
    }]),
  });
}

// ======================================================================== Hale: Reaping Round
{
  const H = [0, 0], AT = 1.1, END = 1.5;
  twScene('hround', {
    name: 'Reaping Round', dur: 3.2, cam: [0, -20], zoom: 1.0,
    line: 'One hand on the very end of the haft, the other arm thrown wide: three quarters of a circle, 215 out. The quarter behind where he starts is safe.',
    hale: { breathe: 0.5, keys: [
      { t: 0, p: { ...HALE_IDLE, x: H[0], y: H[1], face: 0, lit: 0 } },
      { t: 0.2, p: { lit: 1 } },
      { t: 0.75, p: { ...HLP.reapCoil, face: Math.PI / 4 } },
      { t: AT, p: { ...HLP.reapCoil, crouch: 11, face: Math.PI / 4 } },
      // the swing: he turns with it, three quarters round
      { t: AT + 0.1, p: { ...HLP.reap, face: 0 } },
      { t: AT + 0.2, p: { ...HLP.reap, face: -Math.PI / 2 } },
      { t: AT + 0.3, p: { ...HLP.reap, face: -Math.PI } },
      { t: END, p: { ...HLP.reap, face: -Math.PI * 1.25, crouch: 10, lean: 0.2 } },
      { t: 1.9, p: { ...HLP.reap, face: -Math.PI * 1.3, crouch: 9, lean: 0.24, hL: { f: 6, s: -14, u: -14 }, lit: 0 } },
      { t: 3.0, p: { ...HALE_IDLE, face: -Math.PI * 1.3 } },
    ] },
    hunter: [{ t: 0, at: [-96, 34], look: 0 }, { t: 1.62, run: [-50, 30] }, { t: 1.78, hit: 3 }],
    marks: [{ t0: 0.2, t1: AT + 0.1, s: { k: 'cone', x: H[0], y: H[1], ang: 0, span: Math.PI * 1.5, r: 215 } }],
    ev: [[AT + 0.15, S => { for (let a = Math.PI * 0.7; a > -Math.PI * 0.75; a -= 0.2) { const [x, y] = twXY(S, H[0] + Math.cos(a) * 170, H[1] + Math.sin(a) * 170); FX.dust(x, y, 3, twAn(S, a), { speed: 150, size: 10, up: 40, life: 0.8 }); if (Math.random() < 0.4) FX.bitBurst(x, y, 3, 2, { cols: twEmbers('hale'), speed: 100, up: 90, life: 0.5 }); } FX.ring(...twXY(S, H[0], H[1]), 20, twV(150, 0.4), '#d8ccb8', 0.3, 3); FX.ring(...twXY(S, H[0], H[1]), 20, twV(120, 0.4), twEmbers('hale')[1], 0.36, 2.5); Cam.shake(3, 0.2); }]],
  });
}

// ======================================================================== Hale: Quarter the Yard
// Three slams, the axe straight up and down like the Drop but without the long hold. The first, facing along the
// yard, splits a wide lane right across it; he wrenches the axe free, turns a quarter turn where he stands and
// brings it down again: a second lane across the first; then an eighth of a turn and a third, on the slant. They
// cross under his feet. The first two lanes show from the start, the slant from just after the first blow. The
// trenches can't be crossed (nor can anything be dragged or thrown across them) until they grind shut, all at
// once, 2.4 s after the last blow: whatever quarter you stood in, you are in a pen. Hollow, left alone meanwhile,
// ties his Knot in one of them.
{
  const H = [-40, -40], A1 = 1.2, A2 = 2.65, A3 = 4.05, SHUT = A3 + 2.4, W = 110, R = 650, O = [-300, 190], HIT = 1.6, SLANT = Math.PI / 4;
  // (Hollow's squat, as in the Knot: his own poses are added further down this file)
  const SQ = { crouch: 30, lean: 0.34, head: 0.32, twist: 0, gnd: [[6, 8, 0], [4, -8, 0]], hR: { f: 16, s: 3, u: -28 }, hL: { f: 16, s: -4, u: -28 } };
  // Hollow's knot work, stopped by the first hit
  const work = [];
  for (let t = 0.55; t < HIT; t += 0.2) { const k = Math.round((t - 0.55) / 0.2) % 2; work.push({ t: +t.toFixed(2), p: { hR: { f: 16 + k * 2, s: 2 + k * 2, u: -28 + k * 3 }, hL: { f: 15 - k, s: -4 - k, u: -27 - k * 2 }, head: 0.32 + k * 0.03 } }); }
  const DOWN = Math.PI / 2, free = f => ({ ...HLP.dropDown, crouch: 7, lean: 0.12, hR: { f: 14, s: 8, u: -4 }, hL: { f: 12, s: -4, u: 0 }, wy: 0.2, wp: 1.0, wlvl: 0, face: f });
  // one blow: the stones split along the whole lane through where the axe came down, both ways; no slabs under him
  // (the landing is held to the lane's line through his feet, so the lanes cross under him; each stays open till SHUT)
  const split = (S, h, a) => {
    const ang = twAn(S, a);
    const [hx, hy] = twXY(S, H[0], H[1]), ca = Math.cos(ang), sa = Math.sin(ang);
    const along = h ? (h.x - hx) * ca + (h.y - hy) * sa : 128, x = hx + ca * along, y = hy + sa * along, back = along;
    TwFX.impact(x, y, 2.4);
    const o = { from: 24, speed: 1500, step: 46, wide: W, life: SHUT - TwScene.t };
    TwFX.fissure(x, y, ang, R, o);
    TwFX.fissure(x, y, ang + Math.PI, R, { ...o, gap: [back - 40, back + 40] });
    Cam.shake(7, 0.4);
  };
  twScene('hquarter', {
    name: 'Quarter the Yard', dur: 7.5, cam: [0, -10], zoom: 0.8,
    line: 'Axe up, down: a wide lane splits right across the yard. A quarter turn and again: a second lane across the first. An eighth of a turn and a third, on the slant. The trenches cannot be crossed until they shut. Meanwhile Hollow ties his Knot in a quarter: pick his and hit him.',
    hale: { breathe: 0.4, keys: [
      { t: 0, p: { ...HALE_IDLE, x: H[0], y: H[1], face: 0, lit: 0 } },
      { t: 0.15, p: { lit: 1 } },
      { t: 0.55, p: HLP.dropShake(0) }, { t: 0.67, p: HLP.dropShake(1) }, { t: 0.79, p: HLP.dropShake(0.4) }, { t: 0.91, p: HLP.dropShake(1.4) },
      { t: 1.02, p: HLP.dropShake(0.6) }, { t: 1.12, p: HLP.dropShake(2) },
      { t: A1, p: { ...HLP.dropDown } },
      { t: 1.45, p: HLP.wrench(1) }, { t: 1.62, p: HLP.wrench(0.3) },
      // free, a quarter turn where he stands with the axe low, then up again
      { t: 1.85, p: free(DOWN) },
      { t: 2.3, p: HLP.dropShake(0) }, { t: 2.4, p: HLP.dropShake(1) }, { t: 2.5, p: HLP.dropShake(0.5) }, { t: 2.59, p: HLP.dropShake(2) },
      { t: A2, p: { ...HLP.dropDown } },
      { t: 2.9, p: HLP.wrench(1) }, { t: 3.08, p: HLP.wrench(0.3) },
      // free again, an eighth of a turn, and up for the slant
      { t: 3.3, p: free(SLANT) },
      { t: 3.7, p: HLP.dropShake(0) }, { t: 3.8, p: HLP.dropShake(1) }, { t: 3.9, p: HLP.dropShake(0.5) }, { t: 3.99, p: HLP.dropShake(2.2) },
      { t: A3, p: { ...HLP.dropDown } },
      { t: 4.4, p: { ...HLP.wrench(1), lit: 0 } }, { t: 4.65, p: HLP.wrench(0.2) },
      { t: 5.0, p: free(SLANT) },
      // on his island, in the middle of the pens, getting his breath
      { t: 5.7, p: { ...HALE_IDLE, lgrab: 0, face: SLANT, crouch: 3, shrug: 0.5 } },
      { t: 7.2, p: { ...HALE_IDLE, lgrab: 0, face: Math.PI * 0.8 } },
    ] },
    // Hollow, left alone meanwhile, does his own thing: squats in a quarter and ties his Knot (Noose ready). The
    // hunter picks that quarter: he can reach Hollow there without crossing a lane, and his first hit stops the knot.
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: -Math.PI * 0.2, lit: 0 } },
      { t: 0.45, p: { ...SQ } },
      ...work,
      // hit: knocked back off his heels, the half-tied loop dropped; up, and away from the hunter
      { t: HIT + 0.08, p: { ...SQ, lean: -0.1, head: -0.12, crouch: 24, hR: { f: 4, s: 16, u: -20 }, hL: { f: 2, s: -16, u: -22 }, lit: 1 } },
      { t: HIT + 0.45, p: { ...HOLLOW_IDLE, gnd: null, crouch: 6, lean: -0.08 } },
      { t: HIT + 0.9, p: { ...HOLLOW_IDLE, x: O[0] - 90, y: O[1] + 30, face: -Math.PI * 0.15 } },
      { t: 3.6, p: { ...HOLLOW_IDLE, lit: 0 } },
      // the hunter penned in with him: he keeps his distance along the far wall of the pen
      { t: 5.2, p: { ...HOLLOW_IDLE, x: O[0] - 150, y: O[1] - 20, face: -Math.PI * 0.1 } },
      { t: 7.5, p: { ...HOLLOW_IDLE } },
    ] },
    // starts on the first lane; out into Hollow's quarter before the first blow, and stays in it (not across a lane)
    hunter: [{ t: 0, at: [-200, -40], look: Math.PI / 2 }, { t: 0.4, run: [O[0] + 55, O[1] - 25] }, { t: 1.2, aim: O }, { t: HIT - 0.12, hit: 2 }, { t: 2.25, aim: [O[0] - 90, O[1] + 30] }, { t: 2.3, hit: 2 }, { t: 2.9, aim: null },
      // after the last blow: makes for Hale, and is stopped at the trench's edge until it shuts; then on
      { t: 4.7, run: [60, 150] }, { t: SHUT + 0.62, run: [10, 60] }],
    marks: [
      { t0: 0.15, t1: A1, s: { k: 'lane', x: -R, y: H[1], ang: 0, len: R * 2, w: W } },
      // (the second shows as soon as the first: it fills slower, so the whole cross reads at once)
      { t0: 0.15, t1: A2, s: { k: 'lane', x: H[0], y: -R, ang: DOWN, len: R * 2, w: W } },
      { t0: A1 + 0.2, t1: A3, s: { k: 'lane', x: H[0] - R * Math.cos(SLANT), y: H[1] - R * Math.sin(SLANT), ang: SLANT, len: R * 2, w: W } },
    ],
    // an open trench is a wall: the hunter stops at its edge (the game: the same for every body, shadows included)
    step(S, T) {
      const p = G.player, at = TwSmash.riftAt(p.x, p.y, 10);
      if (at) {
        const sd = at.q < 0 ? -1 : 1, push = at.hw - Math.abs(at.q) + 0.5;
        p.x += at.nx * sd * push; p.y += at.ny * sd * push;
        if (T.hunterGoal && !T.penned) { T.hunterGoal = null; T.penned = true; FX.dust(p.x, p.y, 3, null, { speed: 40, size: 6 }); }
      }
    },
    start: (S) => { TwScene.penned = false; },
    ev: [
      // (on the measured landing, held to the lane's line so the two lanes cross under him)
      [A1 - 0.05, S => TwFX.onLand(h => split(S, h, 0))],
      [A2 - 0.05, S => TwFX.onLand(h => split(S, h, DOWN))],
      [A3 - 0.05, S => TwFX.onLand(h => split(S, h, SLANT))],
      // shutting: the walls grind together, a long low rumble, dust squeezed up all along every trench
      [SHUT, S => {
        Cam.shake(3, 0.7);
        for (const c of TwSmash.rifts) for (let d = c.from + 20; d < c.len; d += 70) {
          if (c.gap && d > c.gap[0] && d < c.gap[1]) continue;
          const x = c.x + Math.cos(c.ang) * d, y = c.y + Math.sin(c.ang) * d;
          TwFX.later(0.25 + Math.random() * 0.3, () => { FX.dust(x, y, 2, null, { speed: 60, size: 10, up: 50, life: 1.1 }); FX.bitBurst(x, y, 1, 2, { cols: TW_CHIPS, speed: 50, up: 90, life: 0.4 }); });
        }
      }],
      ...[0.85, 1.3].map(t => [t, S => { const h = S.hollow.rig.J.aR[2]; FX.bitBurst(h.x, h.y, h.u, 4, { cols: TW_FIBRE, speed: 40, up: 50, life: 0.5 }); }]),
      // the knot broken off: the loop falls apart in fibres
      [HIT + 0.05, S => { const h = S.hollow.rig.J.aR[2]; TwFX.fibres(h.x, h.y, h.u, 10); }],
    ],
    // the noose taking shape between his hands until he is hit
    over(g, S, T) {
      if (T.t < 0.55 || T.t > HIT + 0.05) return;
      const J = S.hollow.rig.J, a = J.aR[2], b = J.aL[2], L = PixLayer.begin(g), D = TW_ROPE.dark.map(PK);
      const sc = p => [Math.round(scrX(p.x, p.y) * ART_S), Math.round(scrY(p.x, p.y, p.u) * ART_S)];
      const [ax, ay] = sc(a), [bx, by] = sc(b), k = clamp((T.t - 0.55) / 2.0, 0, 1);
      const cx = Math.round((ax + bx) / 2), cy = Math.round((ay + by) / 2) + 2, r = 1.5 + k * 3.5;
      for (let i = 0; i < 18; i++) { const q = i / 18 * TAU; L.dot(Math.round(cx + Math.cos(q) * r), Math.round(cy + Math.sin(q) * r * 1.1), D[i % 3 === 0 ? 0 : 1]); }
      L.line(cx, Math.round(cy - r - 2), ax, ay, D[1]); L.line(cx, Math.round(cy - r), bx, by, D[0]);
      L.end();
    },
  });
}

// ======================================================================== Hale: Whet
{
  const H = [0, -10], ST = [1.0, 1.65, 2.3];
  const strokes = [];
  for (const t of ST) strokes.push({ t: t - 0.12, p: { hL: { f: 20, s: 3, u: -27 } } }, { t: t + 0.18, p: { hL: { f: 31, s: 2, u: -31 } } });
  twScene('hwhet', {
    name: 'Whet', dur: 4.2, cam: [0, -20], zoom: 1.2,
    line: 'Left alone, he kneels and runs the stone down the edge three times. Sharp: his next cleave hits harder and is a fifth bigger. Any hit stops him.',
    hale: { breathe: 0.4, keys: [
      { t: 0, p: { ...HALE_IDLE, x: H[0], y: H[1], face: Math.PI / 2 - 0.5, lit: 0 } },
      { t: 0.6, p: { ...HLP.kneel } },
      ...strokes,
      { t: 2.8, p: { ...HLP.kneel, head: 0.3 } },
      // up, and the edge glints
      { t: 3.4, p: { ...HALE_IDLE, gnd: null, lit: 1 } },
      { t: 4.2, p: { ...HALE_IDLE, lit: 0 } },
    ] },
    // each stroke: stone on iron, a spray of sparks off the edge that grows stroke by stroke; then the edge winks
    ev: [[0.2, () => TwFX.hush(0.6)]].concat(ST.map(t => [t + 0.16, S => {
      { const n = ST.indexOf(t); for (let i = 0; i < 4; i++) TwFX.later(i * 0.035, () => { const q = S.hale.rig.axeAt(S.hale.rig.J.axe.L / AU - 4 - i * 5, 8); if (q) FX.bitBurst(q.x, q.y, q.u, twN(3 + n), { cols: TW_SPARKS, speed: 150, up: 120, life: 0.4, ang: Math.PI / 2 - 0.3, spread: 0.8 }); }); const q = S.hale.rig.axeAt(S.hale.rig.J.axe.L / AU - 6); if (q) { TwFX.star(q.x, q.y, q.u, 0.5 + n * 0.25, 0.4); if (n === 2) FX.ring(q.x, q.y, q.u, 30, twEmbers('hale')[1], 0.35, 2); } } const p = S.hale.rig.axeAt(S.hale.rig.J.axe.L / AU - 6); if (p) { const n = ST.indexOf(t); TwFX.sparks(p.x, p.y, p.u, 6 + n * 4, Math.PI / 2 - 0.3); FX.bitBurst(p.x, p.y, p.u, 3 + n, { cols: TW_CHIPS, speed: 60, up: 60, life: 0.4 }); } }])
      .concat([[3.5, S => { const p = S.hale.rig.axeAt(S.hale.rig.J.axe.L / AU - 4, 8); if (p) { TwFX.star(p.x, p.y, p.u, 0.9, 0.4); TwFX.sparks(p.x, p.y, p.u, 8); FX.ring(p.x, p.y, 2, 22, '#e9e2d4', 0.4, 2); } }]])),
    // the stone in his left hand
    over(g, S, T) {
      if (T.t < 0.5 || T.t > 3.0) return;
      const J = S.hale.rig.J, h = J && J.aL && J.aL[2]; if (!h) return;
      const L = PixLayer.begin(g), X = Math.round(scrX(h.x, h.y) * ART_S), Y = Math.round(scrY(h.x, h.y, h.u) * ART_S);
      L.row(X - 2, Y - 1, 4, PK('#8a8f96')); L.row(X - 2, Y, 4, PK('#5b6068')); L.dot(X - 1, Y - 1, PK('#c9ced4'));
      L.end();
    },
  });
}

// ======================================================================== Hale: Bare Hand (answer to greed)
// The axe is stuck and you are hitting him: a snarl and a red ring; 0.45 s later he lets go of the axe and turns with
// a backhand. Stop hitting when he lets go. Then he wrenches the axe free.
{
  const H = [-20, -20], LET = 0.9;
  let left = null;
  twScene('hbare', {
    name: 'Bare Hand', dur: 3.4, cam: [20, -10], zoom: 1.1,
    line: 'Keep hitting him while the axe is stuck and he snarls, lets go of it and turns with a backhand. Stop hitting when he lets go.',
    things: S => [new TwFlyAxe(() => left)],
    hale: { breathe: 0.6, keys: [
      { t: 0, p: { ...HLP.wrench(0), x: H[0], y: H[1], face: 0, lit: 0 } },
      { t: 0.25, p: HLP.wrench(1) },
      // the snarl
      { t: 0.45, p: { ...HLP.wrench(0.6), head: -0.1, shrug: 1.2, turn: 0.6, lit: 1 } },
      // he lets go and winds the backhand across his body
      { t: LET - 0.1, p: { ...HLP.dropDown, crouch: 8, lean: 0.12, twist: -0.5, turn: 0.8, head: 0.1, shrug: 0.6, hR: { f: 10, s: -12, u: 2 }, hL: { f: 6, s: -14, u: -12 }, lgrab: 0, wlvl: 0 } },
      // (the fist flung out at full stretch as he turns and steps into it)
      { t: LET - 0.02, p: { face: 0.15, twist: 0.1, lean: 0.2, crouch: 9, turn: 0.4, hR: { f: 26, s: 8, u: 2 }, hL: { f: -2, s: -14, u: -12 }, x: H[0] + 6, y: H[1] + 4 } },
      { t: LET + 0.05, p: { face: 0.9, twist: 0.6, lean: 0.24, crouch: 9, turn: 0.2, hR: { f: 20, s: 26, u: 2 }, hL: { f: -4, s: -12, u: -14 }, x: H[0] + 10, y: H[1] + 8 } },
      { t: LET + 0.14, p: { face: 1.1, twist: 0.7, lean: 0.22, crouch: 9, turn: 0.1, hR: { f: 6, s: 30, u: 0 }, hL: { f: -4, s: -12, u: -14 } } },
      { t: 1.4, p: { face: 0.6, twist: 0.2, lean: 0.1, crouch: 7, hR: { f: 12, s: 16, u: -14 }, lit: 0, x: H[0], y: H[1] } },
      // back to the axe, and he wrenches it out
      { t: 1.75, p: { ...HLP.wrench(0), face: 0, lgrab: 0 } },
      { t: 2.05, p: HLP.wrench(1.3) },
      { t: 2.3, p: { ...HLP.dropDown, crouch: 7, lean: 0.12, hR: { f: 14, s: 8, u: -4 }, hL: { f: 12, s: -4, u: 0 }, wy: 0.2, wp: 1.0, wlvl: 0 } },
      { t: 3.0, p: { ...HALE_IDLE, lgrab: 0 } },
    ] },
    hunter: [{ t: 0, at: [30, 66], look: -Math.PI / 2 }, { t: 0.02, hit: 2 }, { t: 0.6, dash: [70, 210] }],
    marks: [{ t0: 0.45, t1: LET + 0.05, s: { k: 'cone', x: H[0], y: H[1], ang: 0.75, span: 2.1, r: 90 } }],
    ev: [
      [0, () => { left = null; }],
      [0.45, S => FX.ring(S.hale.x, S.hale.y, 10, 44, '#ff3a2a', 0.35, 4)],
      [LET - 0.1, S => { const X = S.hale.rig.J.axe; left = X && twLeftAxe(S, X); S.hale.rig.noAxe = true; }],
      // (the backhand itself: a smear of air off the fist, a crack, dust)
      [LET + 0.06, S => { const h = S.hale.rig.J.aR[2]; TwFX.star(h.x, h.y, h.u, 1.0, 0.75); FX.ring(h.x, h.y, h.u, twV(40, 0.5), '#d8ccb8', 0.24, 2.5); FX.dust(h.x, h.y, twN(8), 0.75, { speed: 200, size: 8, up: 20 }); TwAura.burst(S.hale, h.x, h.y, twN(6), { out: 0.8 }); Cam.shake(2.2, 0.15); }],
      [1.6, () => TwFX.hush(0.6)],
      [1.75, S => { const L = 84 * TW_LOOK.axe * AU, q = left; if (q) S.hale.rig.axeFrom = { b: { x: q.x - q.w.x * L * 0.62, y: q.y - q.w.y * L * 0.62, u: q.u - q.w.u * L * 0.62 }, w: q.w, e: q.e, k: 1 }; S.hale.rig.noAxe = false; left = null; }],
    ],
  });
}

// ======================================================================== Hollow
// ---- more of Hollow's poses
Object.assign(HOP, {
  // the Lash: whip arm back, side-on, the rope trailing (forehand) ...
  lashBack: { crouch: 4, twist: -0.5, lean: 0.06, hR: { f: -18, s: 14, u: -10 }, hL: { f: 8, s: -10, u: -22 }, turn: 0.3, head: 0.06 },
  lashFore: { crouch: 6, twist: 0.6, lean: 0.18, hR: { f: 26, s: -6, u: -4 }, hL: { f: -4, s: -12, u: -26 }, turn: -0.1, head: 0.12 },
  // ... and the backhand: wound across his body, then flung out to his right
  lashAcross: { crouch: 5, twist: 0.7, lean: 0.08, hR: { f: 8, s: -16, u: -8 }, hL: { f: -6, s: -10, u: -26 }, turn: -0.4, head: 0.08 },
  lashOut: { crouch: 6, twist: -0.55, lean: 0.18, hR: { f: 22, s: 20, u: -4 }, hL: { f: 2, s: -12, u: -26 }, turn: 0.25, head: 0.12 },
  // Heel: the knee lifted, coat flaring ...
  knee: { crouch: 2, lean: -0.12, twist: 0.1, head: 0.04, hR: { f: -4, s: 14, u: -28 }, hL: { f: 4, s: -14, u: -24 }, gnd: [[10, 5, 20], [-3, -6, 0]] },
  // ... and the heel driven out
  kick: { crouch: 4, lean: -0.26, twist: 0.2, head: 0.1, hR: { f: -8, s: 16, u: -24 }, hL: { f: -2, s: -16, u: -22 }, gnd: [[34, 4, 12], [-8, -6, 0]] },
  // Running Loops: a low flick of the wrist, the loop skimmed out along the stones
  flickBack: { crouch: 7, lean: 0.22, twist: -0.3, head: 0.12, hR: { f: -6, s: 14, u: -34 }, hL: { f: 4, s: -10, u: -26 }, turn: 0.2 },
  flickOut: { crouch: 8, lean: 0.3, twist: 0.25, head: 0.16, hR: { f: 26, s: 6, u: -32 }, hL: { f: 0, s: -10, u: -28 }, turn: -0.1 },
  // Ring Swing: hanging off the rope in both hands, knees drawn up
  hang: { crouch: 2, lean: -0.08, head: -0.14, twist: 0, hR: { f: 4, s: 3, u: 24 }, hL: { f: 4, s: -2, u: 18 }, gnd: [[10, 5, 14], [6, -5, 18]] },
  // Knot: squatting on his heels, hands working the rope in front of his knees
  squat: { crouch: 30, lean: 0.34, head: 0.32, twist: 0, gnd: [[6, 8, 0], [4, -8, 0]], hR: { f: 16, s: 3, u: -28 }, hL: { f: 16, s: -4, u: -28 } },
});

// ======================================================================== Hollow: Hook (blue), a miss
// Two slow underarm loops, the blue flash on the second; a lane 600 long. You sidestep, it flies on and bites deep into
// the stones at the end of its throw, and sticks there 1.2 s: the hook is a part, so you run to it and hit it while he
// hauls to free it.
{
  const O = [-300, 10], P = [160, 10], HP = [296, 10, 3], REL = 1.0, BITE = 1.3, FREE = 2.5;
  twScene('ohook', {
    name: 'Hook', dur: 3.6, cam: [0, -20], zoom: 1.0,
    line: 'Two slow loops beside his knee, a blue flash on the second: a lane 600 long. Dodge it and it bites into the stones and sticks for 1.2 s: hit the hook while he hauls it free.',
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: 0, lit: 0 } },
      { t: 0.15, p: { ...HOP.loopA, lit: 1 } }, { t: 0.4, p: HOP.loopB }, { t: 0.62, p: HOP.loopA }, { t: 0.85, p: HOP.loopB },
      { t: REL, p: HOP.release },
      // stuck: he hauls at it, hand over hand, then yanks it out of the stones
      { t: BITE + 0.1, p: HOP.haul }, { t: 1.7, p: HOP.haul2 }, { t: 2.0, p: HOP.haul }, { t: 2.3, p: HOP.haul2 },
      { t: FREE, p: { ...HOP.haul, crouch: 12, lean: -0.4, hR: { f: -6, s: 12, u: -16 } } },
      { t: 2.95, p: { ...HOLLOW_IDLE, gnd: null, lit: 0 } },
      { t: 3.6, p: { ...HOLLOW_IDLE } },
    ] },
    hunter: [{ t: 0, at: P, look: Math.PI }, { t: 0.86, dash: [170, 150] }, { t: 1.36, run: [236, 80] }, { t: 1.86, aim: [HP[0], HP[1]], face: [HP[0], HP[1]] }, { t: 1.9, hit: 3 }, { t: 2.42, dash: [200, 190] }],
    marks: [{ t0: 0.15, t1: REL, s: { k: 'lane', x: O[0], y: O[1], ang: 0, len: 600, w: 50 }, col: 'blue' }],
    ev: [
      [0.85, S => { const h = TwR.hand(S, 'hollow', 'R')(); FX.ring(h.x, h.y, 6, 34, '#5aaaff', 0.35, 3); TwFX.glint(h); }],
      [REL, S => TwR.throw(S, TwR.fly(S, TwR.hand(S, 'hollow', 'R'), S.game ? TwR.hunter() : TwR.at(S, HP[0], HP[1], HP[2]), REL, BITE - REL, 10), null, 0.05)],
      [BITE, S => {
        // (in the game: in the hunter, if it caught him; else where its throw ran out)
        if (S.game && S.caught) { S.rope.set({ B: () => ({ x: G.player.x, y: G.player.y, u: 22 }), slack: 0.01 }); S.rope.litGo = 1; TwFX.bite({ x: G.player.x, y: G.player.y, u: 22 }); return; }
        const E = S.game && S.missAt ? () => ({ x: S.missAt.x, y: S.missAt.y, u: HP[2] }) : TwR.at(S, HP[0], HP[1], HP[2]);
        S.rope.set({ B: E, slack: 0.01 }); S.rope.litGo = 1;
        const { x, y } = E(); TwFX.bite({ x, y, u: HP[2] }); TwFX.chips(x, y, HP[2], 12, TW_CHIPS); FX.dust(x, y, 10, null, { size: 8 }); TwFX.crack(x, y, 26, 2.6); TwFX.rubble(x, y, 18, 5); Cam.shake(2.5, 0.2); }],
      // the hunter's blows ring on the hook
      ...[1.98, 2.14, 2.3].map((t, i) => [t, S => { if (S.game) return; const [x, y] = twXY(S, HP[0], HP[1]); TwFX.sparks(x, y, 6, 10 + i * 3, twAn(S, -Math.PI / 2)); TwFX.star(x, y, 6, 0.8 + i * 0.2, 0.3); FX.ring(x, y, 6, 26 + i * 6, '#e9e2d4', 0.2, 2); Cam.shake(1.2, 0.1); }]),
      [FREE, S => { const E = S.game && S.missAt ? () => ({ x: S.missAt.x, y: S.missAt.y, u: HP[2] }) : TwR.at(S, HP[0], HP[1], HP[2]); S.rope.litGo = 0; S.rope.set({ B: TwR.fly(S, E, TwR.hand(S, 'hollow', 'R'), FREE, 0.4, 24), slack: 0.1 });
        const { x, y } = E(); TwFX.chips(x, y, HP[2], 14, TW_CHIPS); FX.dust(x, y, 12, twAn(S, Math.PI), { size: 8 }); TwFX.rubble(x, y, 14, 4); if (typeof TwSmash !== 'undefined') TwSmash.hit(x, y, 0.6, 'hollow'); TwFX.sting(x, y, 4, 0.8, { ang: twAn(S, Math.PI) }); }],
      [FREE + 0.42, S => TwR.home(S)],
    ],
  });
}

// ======================================================================== Hollow: Noose, a miss
// Two turns of an open loop overhead; it lands where you stood (locked 0.35 s before). You dash out late; the noose
// slaps the empty stones, and he is empty-handed for 1.5 s while he reels it in.
{
  const O = [-250, 20], P = [140, 30], T0 = 0.2, TT = 1.25, TL = 1.6;
  const spinKeys = [];
  for (let t = T0; t < TT - 0.01; t += 0.1) { const a = (t - T0) / (TT - T0) * TAU * 2; spinKeys.push({ t: +t.toFixed(2), p: { lit: 1, crouch: 3, lean: -0.04, head: -0.12, hR: { f: 4 + Math.cos(a) * 5, s: 6 + Math.sin(a) * 5, u: 24 }, hL: { f: 6, s: -9, u: -22 } } }); }
  const loopAt = S => () => { const h = TwR.hand(S, 'hollow', 'R')(), a = (TwScene.t - T0) / (TT - T0) * TAU * 2 + 0.5; return { x: h.x + Math.cos(a) * 26, y: h.y + Math.sin(a) * 26, u: h.u + 10 }; };
  twScene('onoose', {
    name: 'Noose', dur: 3.6, cam: [-40, -30], zoom: 1.0,
    line: 'Only when his Noose is ready: two turns of an open loop overhead, then it lands where you stood, locked 0.35 s before. Dash out late. A miss leaves him empty-handed for 1.5 s.',
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: 0, lit: 0 } },
      ...spinKeys,
      { t: TT, p: { ...HOP.release } },
      // empty-handed: he reels it in, slowly
      { t: TL + 0.2, p: { ...HOP.haul, lit: 0 } }, { t: 2.1, p: HOP.haul2 }, { t: 2.5, p: HOP.haul }, { t: 2.9, p: HOP.haul2 },
      { t: 3.3, p: { ...HOLLOW_IDLE, gnd: null } }, { t: 3.6, p: { ...HOLLOW_IDLE } },
    ] },
    hunter: [{ t: 0, at: P, look: Math.PI }, { t: TL - 0.3, dash: [150, -110] }, { t: 1.75, run: [-176, -10] }, { t: 2.12, hit: 4 }],
    marks: [{ t0: T0, t1: TL, s: { k: 'circle', x: P[0], y: P[1], r: 55 }, col: 'grab' }],
    ev: [
      [T0, S => { S.hollow.rig.noHook = true; S.rope.set({ A: TwR.hand(S, 'hollow', 'R'), B: loopAt(S), hook: false, noose: { r: 14 }, fresh: true, slack: 0 });
        S.rope.script = k => { const a = S.rope.A(), b = S.rope.B(); return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), u: lerp(a.u, b.u, k) }; }; }],
      [TT, S => { S.rope.script = null; S.rope.set({ A: TwR.hand(S, 'hollow', 'R'), B: TwR.fly(S, loopAt(S), TwR.at(S, P[0], P[1], 2), TT, TL - TT, 40), hook: false, noose: { r: 15 }, slack: 0.1 }); }],
      // it slaps the empty stones
      ...[0.35, 0.6, 0.85, 1.1].map(t => [t, S => { const h = TwR.hand(S, 'hollow', 'R')(); FX.bitBurst(h.x, h.y, h.u + 10, twN(4), { cols: TW_FIBRE, speed: 90, up: 60, life: 0.6 }); }]),
      [TL, S => { const [x, y] = twXY(S, P[0], P[1]); TwFX.sting(x, y, 2, 1.4); if (typeof TwSmash !== 'undefined') TwSmash.hit(x, y, 0.6, 'hollow'); FX.dust(x, y, twN(10), null, { speed: 150, size: 9 }); S.rope.set({ B: TwR.at(S, P[0], P[1], 1), noose: { r: 15, at: TwR.at(S, P[0], P[1], 1) }, slack: 0.25 });
        FX.ring(x, y, 8, 52, '#c9b8a4', 0.32, 3); FX.dust(x, y, 14, null, { size: 8 }); TwFX.chips(x, y, 2, 6, TW_CHIPS); TwFX.star(x, y, 3, 0.6, 0); Cam.shake(2, 0.16); }],
      [TL + 0.2, S => S.rope.set({ B: TwR.fly(S, TwR.at(S, P[0], P[1], 1), TwR.hand(S, 'hollow', 'R'), TL + 0.2, 1.4, 4), noose: { r: 12 }, slack: 0.3 })],
      [TL + 1.62, S => TwR.home(S)],
    ],
  });
}

// ======================================================================== Hollow: Lash (forehand, then backhand)
// Whip arm back, side-on, the rope trailing: a thin lane 420 long; then the backhand, aimed again where you went,
// 0.8 s later. Sidestep each.
{
  const O = [-220, 0], P = [150, 30], P2 = [170, -100], P3 = [190, 90], A1 = 0.55, A2 = 1.35;
  const a1 = twFace(O, P), a2 = twFace(O, P2), end = a => [O[0] + Math.cos(a) * 420, O[1] + Math.sin(a) * 420];
  const E1 = end(a1), E2 = end(a2);
  // the rope's crack: at its far end, a star and a ring, and its length slapping the stones
  const crack = (S, E, a) => {
    const [x, y] = twXY(S, E[0], E[1]);
    TwFX.star(x, y, 16, 1.0, a); TwFX.sting(x, y, 8, 1.2, { ang: twAn(S, a) }); TwFX.whip({ x, y, u: 16 }); FX.dust(x, y, twN(14), twAn(S, a), { speed: 160, size: 9 }); TwFX.chips(x, y, 4, 8, TW_CHIPS);
    // its length slaps the stones from his hand outward: a running line of grit kicked up both sides
    for (let d = 60; d < 420; d += 40) { const [px, py] = twXY(S, O[0] + Math.cos(a) * d, O[1] + Math.sin(a) * d); TwFX.later(d / 2400, () => { FX.dust(px, py, 2, twAn(S, a + Math.PI / 2), { speed: 80, size: 6 }); FX.dust(px, py, 2, twAn(S, a - Math.PI / 2), { speed: 80, size: 6 }); if (Math.random() < 0.5) FX.bitBurst(px, py, 2, 1, { cols: TW_FIBRE, speed: 40, up: 60, life: 0.5 }); }); }
    Cam.shake(2, 0.14);
  };
  twScene('olash', {
    name: 'Lash', dur: 3.0, cam: [0, -20], zoom: 1.0,
    line: 'Whip arm back, side-on: a thin lane 420 long. Then the backhand, aimed again where you went, 0.8 s later. Sidestep each.',
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: a1, lit: 0 } },
      { t: 0.08, p: { ...HOP.lashBack, lit: 1 } },
      { t: A1 - 0.06, p: { ...HOP.lashBack, twist: -0.6, hR: { f: -22, s: 14, u: -6 } } },
      { t: A1 + 0.04, p: HOP.lashFore },
      { t: 0.85, p: { ...HOP.lashAcross, face: a2 } },
      { t: A2 - 0.06, p: { ...HOP.lashAcross, twist: 0.8, hR: { f: 4, s: -18, u: -6 } } },
      { t: A2 + 0.04, p: HOP.lashOut },
      { t: 1.9, p: { ...HOP.lashOut, crouch: 4, lean: 0.1, lit: 0 } },
      { t: 3.0, p: { ...HOLLOW_IDLE } },
    ] },
    hunter: [{ t: 0, at: P, look: Math.PI }, { t: 0.38, dash: P2 }, { t: 1.16, dash: P3 }],
    marks: [
      { t0: 0.08, t1: A1, s: { k: 'lane', x: O[0], y: O[1], ang: a1, len: 420, w: 34 } },
      { t0: 0.85, t1: A2, s: { k: 'lane', x: O[0], y: O[1], ang: a2, len: 420, w: 34 } },
    ],
    ev: [
      [A1 - 0.1, S => TwR.throw(S, TwR.fly(S, TwR.hand(S, 'hollow', 'R'), TwR.at(S, E1[0], E1[1], 16), A1 - 0.1, 0.12, 4), null, 0.04)],
      [A1 + 0.02, S => crack(S, E1, a1)],
      [A1 + 0.06, S => S.rope.set({ B: TwR.fly(S, TwR.at(S, E1[0], E1[1], 16), TwR.hand(S, 'hollow', 'R'), A1 + 0.06, 0.26, 30), slack: 0.2 })],
      [A1 + 0.34, S => TwR.home(S)],
      [A2 - 0.1, S => TwR.throw(S, TwR.fly(S, TwR.hand(S, 'hollow', 'R'), TwR.at(S, E2[0], E2[1], 16), A2 - 0.1, 0.12, 4), null, 0.04)],
      [A2 + 0.02, S => crack(S, E2, a2)],
      [A2 + 0.06, S => S.rope.set({ B: TwR.fly(S, TwR.at(S, E2[0], E2[1], 16), TwR.hand(S, 'hollow', 'R'), A2 + 0.06, 0.3, 30), slack: 0.2 })],
      [A2 + 0.38, S => TwR.home(S)],
    ],
  });
}

// ======================================================================== Hollow: Ring Swing (Act I)
// He throws the hook into a ring high on the wall, runs, and swings out along it: a circle 120 wide where you stand,
// where he comes down feet first. Dash out late; he lands on the far side of where he began.
{
  const WA = -Math.PI / 2, RP = [0, -(TW_YARD_R - 6)], S0 = [-300, -330], R0 = Math.hypot(S0[0] - RP[0], S0[1] - RP[1]);
  const P = [140, RP[1] + Math.sqrt(R0 * R0 - 140 * 140)], a0 = Math.atan2(S0[1] - RP[1], S0[0] - RP[0]), aL = Math.atan2(P[1] - RP[1], P[0] - RP[0]);
  const BITE = 0.55, LIFT = 1.0, LAND = 1.7;
  const on = a => [RP[0] + Math.cos(a) * R0, RP[1] + Math.sin(a) * R0];
  const keys = [{ t: 0, p: { ...HOLLOW_IDLE, x: S0[0], y: S0[1], face: twFace(S0, RP), lit: 0 } },
    { t: 0.2, p: { ...HOP.loopB, lit: 1 } }, { t: 0.42, p: { ...HOP.release, hR: { f: 24, s: 6, u: 14 } } }];
  // running along the circle, then off the ground on the rope
  for (let t = BITE + 0.05; t <= LIFT + 0.001; t += 0.15) { const k = (t - BITE) / (LIFT - BITE), a = a0 - k * 0.22, q = on(a); keys.push({ t: +t.toFixed(2), p: { ...TWP.hollowRun, hR: { f: 8, s: 4, u: 18 }, x: q[0], y: q[1], face: a - Math.PI / 2 } }); }
  for (let i = 1; i <= 7; i++) { const k = i / 7, t = LIFT + k * (LAND - LIFT), a = lerp(a0 - 0.22, aL, k), q = on(a); keys.push({ t: +t.toFixed(2), p: { ...HOP.hang, x: q[0], y: q[1], z: Math.sin(Math.PI * k) * 46, face: a - Math.PI / 2 } }); }
  keys.push({ t: LAND + 0.12, p: { crouch: 18, lean: 0.3, head: 0.2, gnd: null, legs: null, hR: { f: 10, s: 10, u: -30 }, hL: { f: 6, s: -10, u: -30 }, z: 0 } });
  keys.push({ t: 2.5, p: { ...HOLLOW_IDLE, x: P[0], y: P[1], lit: 0 } }, { t: 3.6, p: { ...HOLLOW_IDLE, x: P[0], y: P[1], face: Math.PI / 2 } });
  twScene('oswing', {
    name: 'Ring Swing', dur: 3.6, cam: [-60, -320], zoom: 0.85, rings: [WA],
    line: 'He throws the hook into a ring on the wall (it clacks and the rope lights), runs and swings out: a circle 120 wide where you stand, where he lands feet first. Dash out late.',
    hollow: { keys },
    hunter: [{ t: 0, at: P, look: -Math.PI / 2 }, { t: LAND - 0.3, dash: [10, -130] }, { t: 2.0, run: [90, -170] }, { t: 2.2, hit: 3 }],
    marks: [{ t0: BITE, t1: LAND, s: { k: 'circle', x: P[0], y: P[1], r: 60 } }],
    ev: [
      [0.42, S => TwR.throw(S, TwR.fly(S, TwR.hand(S, 'hollow', 'R'), () => twRingAt(S, WA), 0.42, BITE - 0.42, 30), null, 0.1)],
      [BITE, S => { const r0 = twRingAt(S, WA); TwFX.bite(r0); S.rope.set({ B: () => twRingAt(S, WA), slack: 0.02 }); S.rope.litGo = 1; S.rope.ghost = true; const r = twRingAt(S, WA); TwFX.bite(r); FX.dust(r.x, r.y + 4, 6, Math.PI / 2); }],
      [LIFT, S => { S.rope.set({ slack: 0.0 }); FX.dust(S.hollow.x, S.hollow.y, 10); Cam.shake(1.5, 0.15); }],
      [LAND, S => { const [x, y] = twXY(S, P[0], P[1]); TwFX.impact(x, y, 0.9, { who: 'hollow' }); S.rope.ghost = false;
        S.rope.set({ B: TwR.fly(S, () => twRingAt(S, WA), TwR.hand(S, 'hollow', 'R'), LAND, 0.5, -20), slack: 0.15 }); S.rope.litGo = 0; }],
      [LAND + 0.52, S => TwR.home(S)],
    ],
  });
}

// ======================================================================== Hollow: Heel
// Close and being hit: he lifts a knee, coat flaring, then drives the heel out: a short cone that shoves you back.
// Step round him. Then three long strides away.
{
  const O = [-40, 0], P = [52, 12], KICK = 0.6, AWAY = [190, -170];
  twScene('oheel', {
    name: 'Heel', dur: 3.2, cam: [-90, -30], zoom: 1.1,
    line: 'Close to him: a knee lifts, coat flaring, and the heel drives out in a short cone that shoves you back. Step round him. Then he takes three long strides away.',
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: 0, lit: 0 } },
      { t: 0.15, p: { ...HOP.knee, lit: 1 } },
      // the knee chambered and the body turned away, then the heel whipped round at full stretch, pivoting on the ball
      // of the other foot, right across the cone
      { t: KICK - 0.14, p: { ...HOP.knee, gnd: [[10, 6, 26], [-2, -4, 0]], lean: -0.1, twist: -0.4, face: -0.9 } },
      { t: KICK - 0.06, p: { ...HOP.kick, gnd: [[28, 20, 28], [-2, -4, 0]], face: -1.15, twist: -0.1 } },
      { t: KICK, p: { ...HOP.kick, gnd: [[32, 18, 27], [-2, -4, 0]], face: -0.55, twist: 0.1 } },
      { t: KICK + 0.06, p: { ...HOP.kick, gnd: [[32, 18, 26], [-2, -4, 0]], face: 0.1, twist: 0.2 } },
      { t: KICK + 0.13, p: { ...HOP.kick, gnd: [[28, 16, 22], [-2, -4, 0]], face: 0.4, twist: 0.2 } },
      { t: KICK + 0.3, p: { ...HOP.knee, gnd: [[10, 6, 16], [-2, -4, 0]], face: 0.5, lean: -0.06 } },
      { t: 1.0, p: { ...HOLLOW_IDLE, gnd: null, lit: 0, face: 0.4 } },
      // three long strides away
      { t: 1.25, p: { ...TWP.hollowRun, lean: 0.12, face: twFace(O, AWAY) } },
      { t: 2.6, p: { ...TWP.hollowRun, lean: 0.12, x: AWAY[0], y: AWAY[1] } },
      { t: 3.2, p: { ...HOLLOW_IDLE, x: AWAY[0], y: AWAY[1], face: Math.PI - 0.6 } },
    ] },
    hunter: [{ t: 0, at: P, look: Math.PI }, { t: 0.02, hit: 1 }, { t: 0.3, dash: [-120, 52] }, { t: 0.62, face: [O[0], O[1]] }, { t: 0.66, hit: 2 }],
    marks: [{ t0: 0.15, t1: KICK, s: { k: 'cone', x: O[0], y: O[1], ang: 0, span: 1.4, r: 75 } }],
    ev: [
      [KICK + 0.02, S => { const F = S.hollow.rig.feet.ft[0]; TwFX.sting(F.x + twStep(S, 20, 0)[0], F.y + twStep(S, 20, 0)[1], 16, 1.3, { ang: twAn(S, 0) }); for (let a = -0.6; a <= 0.6; a += 0.3) FX.dust(F.x, F.y, 1, twAn(S, a), { speed: 220, size: 10, up: 20, life: 0.6 }); TwFX.star(F.x, F.y, 14, 0.7, 0); FX.dust(F.x, F.y, 16, twAn(S, 0), { speed: 240, size: 9 }); FX.ring(F.x + twStep(S, 30, 0)[0], F.y + twStep(S, 30, 0)[1], 6, 50, '#c9b8a4', 0.3, 3);
        for (let d = 30; d <= 75; d += 15) FX.dust(...twXY(S, O[0] + d, O[1] + rand(-20, 20)), 3, twAn(S, rand(-0.6, 0.6)), { speed: 160 }); Cam.shake(2.5, 0.16); }],
    ],
  });
}

// ======================================================================== Hollow: Running Loops
// He flicks small loops out along the stones: three marks that slide to where you stand, one after another, each
// closing after 1.2 s (Snared: feet held 1.2 s). Keep moving.
{
  const O = [-320, -30], F = [0.5, 0.95, 1.4], SLIDE = 0.45, CLOSE = 1.2;
  const loops = [];
  const at = (L, t) => { const k = smooth(clamp((t - L.t0) / SLIDE, 0, 1)); return { x: lerp(L.from.x, L.to.x, k), y: lerp(L.from.y, L.to.y, k), k }; };
  const flicks = [];
  F.forEach((t, i) => flicks.push({ t: t - 0.2, p: { ...HOP.flickBack, lit: 1 } }, { t: t + 0.04, p: { ...HOP.flickOut } }));
  twScene('oloops', {
    name: 'Running Loops', dur: 3.8, cam: [-40, -30], zoom: 0.95,
    line: 'He flicks small loops out along the stones: three marks slide to where you stand, one after another, and each closes after 1.2 s. Caught, your feet are held for 1.2 s. Keep moving.',
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: 0, lit: 0 } },
      ...flicks,
      { t: 1.9, p: { ...HOLLOW_IDLE, lit: 0 } }, { t: 3.8, p: { ...HOLLOW_IDLE } },
    ] },
    hunter: [{ t: 0, at: [120, 60], look: Math.PI }, { t: 0.4, run: [210, -100] }, { t: 0.98, run: [60, -210] }, { t: 1.46, run: [-80, 110] }, { t: 2.3, run: [-200, 40] }, { t: 2.75, hit: 3 }],
    marks: F.map((t, i) => ({ t0: t + 0.08, t1: t + 0.08 + CLOSE, col: 'grab', s: () => { const L = loops[i]; return L ? { k: 'circle', ...twBk(TwScene.S, L.to.x, L.to.y), r: 46 } : { k: 'circle', x: 0, y: -2000, r: 1 }; } })),
    // (for the check: where each loop is on the stones)
    hazards: (S, T) => loops.filter(Boolean).map(L => at(L, T.t)),
    start: () => { loops.length = 0; },
    ev: [
      ...F.map((t, i) => [t + 0.08, S => { const h = TwR.hand(S, 'hollow', 'R')(); loops[i] = { t0: t + 0.08, from: { x: h.x + 20, y: h.y }, to: { x: G.player.x, y: G.player.y } }; FX.dust(h.x + 20, h.y, 4, 0, { speed: 90 }); }]),
      // each snaps shut on nothing
      ...F.map((t, i) => [t + 0.08 + CLOSE, S => { const L = loops[i]; TwFX.sting(L.to.x, L.to.y, 3, 0.9); TwFX.fibres(L.to.x, L.to.y, 3, 14); TwFX.twang({ x: L.to.x, y: L.to.y, u: 2 }); FX.dust(L.to.x, L.to.y, 10, null, { size: 8 }); FX.ring(L.to.x, L.to.y, 3, 50, twEmbers('hollow')[1], 0.22, 2); }]),
    ],
    step(S, T) { for (const L of loops) if (L && T.t - L.t0 < SLIDE && Math.random() < 0.7) { const p = at(L, T.t); FX.dust(p.x, p.y, 1, null, { speed: 40, size: 6 }); FX.bitBurst(p.x, p.y, 2, 1, { cols: twEmbers('hollow'), speed: 30, up: 50, life: 0.5 }); } },
    // the loops themselves: rope circles skimming the stones, open, then cinched shut
    under(g, S, T) {
      const L0 = PixLayer.begin(g), D = TW_ROPE.dark.map(PK), W = TW_ROPE.lit.map(PK);
      for (const L of loops) {
        if (!L) continue;
        const age = T.t - L.t0; if (age > CLOSE + 0.12) continue;
        const p = at(L, T.t), r = age < SLIDE ? 12 + p.k * 9 : age < CLOSE ? 21 : 21 * (1 - (age - CLOSE) / 0.12), C = age < SLIDE || age > CLOSE - 0.3 ? W : D;
        const X = scrX(p.x, p.y) * ART_S, Y = scrY(p.x, p.y, 1) * ART_S, R = r * ART_S / 1.905 * 2.2, n = Math.max(8, Math.round(R * 6));
        for (let i = 0; i < n; i++) { const a = i / n * TAU; L0.dot(Math.round(X + Math.cos(a) * R), Math.round(Y + Math.sin(a) * R * TILT), C[i % 3 === 0 ? 0 : 1]); L0.dot(Math.round(X + Math.cos(a) * R), Math.round(Y + Math.sin(a) * R * TILT) + 1, C[i % 3 === 2 ? 2 : 0]); }
        // the running end back toward him, while it slides
        if (age < SLIDE) { const bx = X - Math.cos(Math.atan2(L.to.y - L.from.y, L.to.x - L.from.x)) * R * 2.2, by = Y; L0.line(Math.round(X - R), Math.round(Y), Math.round(bx), Math.round(by), D[1]); }
      }
      L0.end();
    },
  });
}

// ======================================================================== Hollow: Knot
// Left alone, he squats on his heels and ties a noose, about 2.2 s: his next throw is the Noose. Any hit stops him.
{
  const O = [0, 0], DONE = 2.6;
  const work = [];
  for (let t = 0.6; t < DONE - 0.05; t += 0.2) { const k = Math.round((t - 0.6) / 0.2) % 2; work.push({ t: +t.toFixed(2), p: { hR: { f: 16 + k * 2, s: 2 + k * 2, u: -28 + k * 3 }, hL: { f: 15 - k, s: -4 - k, u: -27 - k * 2 }, head: 0.32 + k * 0.03 } }); }
  twScene('oknot', {
    name: 'Knot', dur: 3.6, cam: [0, -30], zoom: 1.3,
    line: 'Left alone, he squats on his heels and ties a noose, about 2.2 s: his next throw is the Noose. Any hit stops him.',
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: Math.PI / 2 - 0.4, lit: 0 } },
      { t: 0.5, p: { ...HOP.squat } },
      ...work,
      { t: DONE, p: { ...HOP.squat, hR: { f: 20, s: 4, u: -20 }, hL: { f: 14, s: -6, u: -30 } } },
      // up, and the noose hangs from his hand
      { t: 3.1, p: { ...HOLLOW_IDLE, gnd: null, hR: { f: 8, s: 10, u: -26 }, lit: 1 } },
      { t: 3.6, p: { ...HOLLOW_IDLE, hR: { f: 6, s: 10, u: -30 }, lit: 0 } },
    ] },
    ev: [
      // every twist sheds fibres, and his colour rises off the knot as it takes shape
      ...[0.8, 1.0, 1.2, 1.4, 1.6, 1.8, 2.0, 2.2, 2.4].map((t, i) => [t, S => { const J = S.hollow.rig.J, h = J.aR[2]; FX.bitBurst(h.x, h.y, h.u, twN(3 + (i >> 1)), { cols: TW_FIBRE, speed: 50, up: 60, life: 0.6 }); FX.bitBurst(h.x, h.y, h.u, twN(1 + (i >> 2)), { cols: twEmbers('hollow'), speed: 15, up: 45, life: 0.9 }); }]),
      // the knot pulled tight
      [DONE, S => { const h = S.hollow.rig.J.aR[2]; TwFX.twang({ x: h.x, y: h.y, u: h.u }); TwFX.fibres(h.x, h.y, h.u, 14); FX.ring(h.x, h.y, h.u, 34, twEmbers('hollow')[1], 0.35, 2); TwAura.burst(S.hollow, h.x, h.y, twN(8), { out: 0.8 }); }],
      [3.1, S => { const h = S.hollow.rig.J.aR[2]; TwFX.glint({ x: h.x, y: h.y, u: h.u - 14 }); }],
    ],
    // the noose taking shape between his hands, then hanging from the right one
    over(g, S, T) {
      if (T.t < 0.6) return;
      const J = S.hollow.rig.J, a = J.aR[2], b = J.aL[2], L = PixLayer.begin(g), D = TW_ROPE.dark.map(PK), W = TW_ROPE.lit.map(PK), C = T.t > 3.0 && T.t < 3.5 ? W : D;
      const sc = p => [Math.round(scrX(p.x, p.y) * ART_S), Math.round(scrY(p.x, p.y, p.u) * ART_S)];
      const [ax, ay] = sc(a), [bx, by] = sc(b);
      const k = clamp((T.t - 0.6) / (DONE - 0.6), 0, 1), hang = T.t > DONE;
      const cx = hang ? ax : Math.round((ax + bx) / 2), cy = hang ? ay + 9 : Math.round((ay + by) / 2) + 2, r = 1.5 + k * 3.5;
      for (let i = 0; i < 18; i++) { const q = i / 18 * TAU; L.dot(Math.round(cx + Math.cos(q) * r), Math.round(cy + Math.sin(q) * r * 1.1), C[i % 3 === 0 ? 0 : 1]); }
      // the knot above the loop, and the running end up to his hand
      L.row(cx - 1, Math.round(cy - r - 2), 3, C[0]); L.row(cx - 1, Math.round(cy - r - 1), 3, C[1]);
      L.line(cx, Math.round(cy - r - 2), ax, ay, C[1]);
      if (!hang) L.line(cx, Math.round(cy - r), bx, by, C[0]);
      L.end();
    },
  });
}

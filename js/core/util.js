'use strict';
// Shared helpers and keyboard/mouse input. Loaded first.

const TAU = Math.PI * 2;
const VW = 1280, VH = 720;   // logical view size; the canvas is scaled to fit the window
const STEP = 1 / 120;        // fixed simulation step

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const easeOut = t => 1 - (1 - t) * (1 - t);
const easeIn = t => t * t;
const smooth = t => t * t * (3 - 2 * t);

function angDiff(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

// Exponential approach toward a target. Frame-rate independent.
const chase = (cur, target, k, dt) => cur + (target - cur) * (1 - Math.exp(-k * dt));
// Turn an angle toward a target by at most maxStep radians.
const turnToward = (cur, target, maxStep) => cur + clamp(angDiff(cur, target), -maxStep, maxStep);

// Shortest distance from point p to segment a-b (screen or ground, any 2D points).
function segDist(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l2, 0, 1);
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
}

// A steady random number, 0 to 1, for a pair of whole numbers: the same pair always gives the same one.
function hash2(x, y, s = 0) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 982451653)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const Input = {
  keys: {},
  pressed: {},
  mouse: { x: VW / 2, y: VH / 2, l: false, r: false, lp: false, rp: false, wheel: 0 },
  view: { scale: 1, ox: 0, oy: 0 },
  typed: '',          // letters typed this frame (for a typed confirm)

  // Keys are read through Bind (core/binds.js); the left and right buttons are also mouse.l / mouse.r, the other
  // three buttons are keys named Mouse1, Mouse3 and Mouse4.
  init(canvas) {
    const wake = () => Sfx.init();
    window.addEventListener('keydown', e => {
      wake();
      if (Bind.listen) { e.preventDefault(); if (!e.repeat) Bind.take(e.code); return; }
      if (!e.repeat) this.pressed[e.code] = true;
      this.keys[e.code] = true;
      if (e.key && e.key.length === 1) this.typed += e.key;
      if (Bind.blocks(e.code)) e.preventDefault();
    });
    window.addEventListener('pointerdown', wake);
    window.addEventListener('touchend', wake);
    window.addEventListener('keyup', e => { this.keys[e.code] = false; });
    window.addEventListener('blur', () => { this.lost = true; this.keys = {}; this.mouse.l = this.mouse.r = false; Bind.latch = {}; Sfx.away(true); });
    window.addEventListener('focus', () => Sfx.away(false));
    document.addEventListener('visibilitychange', () => Sfx.away(document.hidden));
    canvas.addEventListener('mousemove', e => this.track(e));
    canvas.addEventListener('mousedown', e => {
      wake();
      this.track(e);
      e.preventDefault();
      if (Bind.listen) { Bind.take('Mouse' + e.button); return; }
      if (e.button === 0) { this.mouse.l = true; this.mouse.lp = true; }
      else if (e.button === 2) { this.mouse.r = true; this.mouse.rp = true; }
      else { this.keys['Mouse' + e.button] = true; this.pressed['Mouse' + e.button] = true; }
    });
    window.addEventListener('mouseup', e => {
      if (e.button === 0) this.mouse.l = false;
      else if (e.button === 2) this.mouse.r = false;
      else { this.keys['Mouse' + e.button] = false; if (e.button > 2) e.preventDefault(); }   // (the side buttons would go back a page)
    });
    canvas.addEventListener('auxclick', e => e.preventDefault());
    canvas.addEventListener('wheel', e => { this.mouse.wheel += e.deltaY; e.preventDefault(); }, { passive: false });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    Bind.init();
  },

  track(e) {
    this.mouse.x = (e.clientX - this.view.ox) / this.view.scale;
    this.mouse.y = (e.clientY - this.view.oy) / this.view.scale;
  },

  // Presses are cleared only after a simulation step has run, so a click is never lost between steps.
  endFrame() {
    this.pressed = {};
    this.mouse.lp = false;
    this.mouse.rp = false;
    this.mouse.wheel = 0;
    this.typed = '';
  },
};

// A distance for the player, in metres (plan 21): the game's units are about 50 to a metre, a hunter about 2 m tall.
// Half metres up to 10, whole ones past it.
const UNIT_M = 50;
function meters(u) { const m = u / UNIT_M; return `${m < 10 ? Math.max(0.5, Math.round(m * 2) / 2) : Math.round(m)} m`; }

// A cache that would only grow is emptied once it has taken `most` new entries (plan 21 build 10; pixui.js textCache
// does the same). Call it as an entry goes in.
function capCache(o, most) { if ((o.__n = (o.__n || 0) + 1) > most) { for (const k in o) delete o[k]; o.__n = 1; } }

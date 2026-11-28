'use strict';
// Shared helpers and input. Loaded first.

const TAU = Math.PI * 2;
const VW = 1280, VH = 720; // logical view size; the canvas is scaled to fit the window

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const easeOut = t => 1 - (1 - t) * (1 - t);

function angDiff(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

const Input = {
  keys: {},
  pressed: {},
  mouse: { x: VW / 2, y: VH / 2, l: false, r: false, lp: false, rp: false },
  view: { scale: 1, ox: 0, oy: 0 },

  init(canvas) {
    const wake = () => Sfx.init();
    window.addEventListener('keydown', e => {
      wake();
      if (!e.repeat) this.pressed[e.code] = true;
      this.keys[e.code] = true;
      if (['Space', 'Tab', 'KeyQ', 'KeyE', 'KeyF'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', e => { this.keys[e.code] = false; });
    window.addEventListener('blur', () => { this.keys = {}; this.mouse.l = this.mouse.r = false; });
    canvas.addEventListener('mousemove', e => this.track(e));
    canvas.addEventListener('mousedown', e => {
      wake();
      this.track(e);
      if (e.button === 0) { this.mouse.l = true; this.mouse.lp = true; }
      if (e.button === 2) { this.mouse.r = true; this.mouse.rp = true; }
      e.preventDefault();
    });
    window.addEventListener('mouseup', e => {
      if (e.button === 0) this.mouse.l = false;
      if (e.button === 2) this.mouse.r = false;
    });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
  },

  track(e) {
    this.mouse.x = (e.clientX - this.view.ox) / this.view.scale;
    this.mouse.y = (e.clientY - this.view.oy) / this.view.scale;
  },

  endFrame() {
    this.pressed = {};
    this.mouse.lp = false;
    this.mouse.rp = false;
  },
};
